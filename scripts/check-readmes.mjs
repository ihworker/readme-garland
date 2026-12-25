// Dresses and undresses the READMEs of real projects and compares every byte.
//
//   node scripts/check-readmes.mjs [--only name] [--save folder] [--report file.md] [--github]
//
// Repositories are cloned without file contents into a temporary folder, read-only. Nothing is
// ever sent back to them. With --github and GITHUB_TOKEN, GitHub's own renderer is asked whether
// the rest of each README looks the same.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs, promisify } from "node:util";
import { undress } from "../src/block.mjs";
import { undressHeader } from "../src/header.mjs";
import { plan, settings } from "../src/garland.mjs";
import { github } from "../src/github.mjs";
import { download } from "../src/localdir.mjs";

const { values } = parseArgs({ options: { only: { type: "string" }, save: { type: "string" }, report: { type: "string" }, github: { type: "boolean" }, clones: { type: "string" } } });
const run = promisify(execFile), list = JSON.parse(readFileSync(new URL("../test/readmes.json", import.meta.url), "utf8")).repositories;
const clones = values.clones ?? mkdtempSync(path.join(tmpdir(), "readmes-"));
const git = async (dir, args) => (await run("git", ["-C", dir, ...args], { encoding: "buffer", maxBuffer: 1 << 28 })).stdout;

/** A repository at one commit, read through git. */
async function open(name, commit) {
  const dir = path.join(clones, name.replace("/", "__"));
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    await git(dir, ["init", "-q", "--bare"]);
    await git(dir, ["remote", "add", "origin", `https://github.com/${name}`]);
    await git(dir, ["fetch", "-q", "--depth", "1", "--filter=blob:none", "origin", commit]);
  }
  const trees = new Map(), overlay = new Map();
  const tree = async (folder) => {
    if (!trees.has(folder)) {
      const out = await git(dir, ["ls-tree", "-z", `${commit}${folder ? `:${folder}` : ""}`]).catch(() => Buffer.alloc(0));
      trees.set(folder, out.toString("utf8").split("\0").filter(Boolean).map((l) => { const [, mode, type, sha, file] = /^(\d+) (\w+) (\w+)\t(.*)$/s.exec(l); return { mode, type, sha, name: file }; }));
    }
    return trees.get(folder);
  };
  const entry = async (p) => (await tree(path.posix.dirname(p) === "." ? "" : path.posix.dirname(p))).find((e) => e.name === path.posix.basename(p));
  const kind = (e) => (e.type === "tree" ? "dir" : e.mode === "120000" ? "link" : "file");
  return {
    name, overlay,
    list: async (folder) => (await tree(folder)).filter((e) => e.type !== "commit").map((e) => ({ name: e.name, path: folder ? `${folder}/${e.name}` : e.name, type: kind(e) })),
    read: async (p) => { if (overlay.has(p)) return overlay.get(p); const e = await entry(p); return e && kind(e) === "file" ? git(dir, ["cat-file", "blob", e.sha]) : null; },
    link: async (p) => { const e = await entry(p); return e && kind(e) === "link" ? (await git(dir, ["cat-file", "blob", e.sha])).toString("utf8") : null; },
    same: async (p, bytes) => Boolean(overlay.get(p)?.equals(bytes)),
    fetch: download,
  };
}

const keep = (name, step, file, bytes) => {
  if (!values.save) return;
  const to = path.join(values.save, name.replace("/", "__"), step, file);
  mkdirSync(path.dirname(to), { recursive: true });
  writeFileSync(to, bytes);
};

async function check(name, commit) {
  const repo = await open(name, commit), second = values.github ? github({ token: process.env.GITHUB_TOKEN, repository: name, branch: "", patience: 3700000 }).verify : undefined;
  const rows = {}, original = new Map();
  for (const mode of ["strips", "header"]) {
    repo.overlay.clear();
    const { changes, report } = await plan(repo, settings({ mode }), "2026-12-20", second);
    for (const r of report) (rows[r.file] ??= {})[mode] = r.status === "dressed" ? "dressed" : r.why;
    for (const [file, bytes] of changes) {
      keep(name, mode, file, bytes);
      if (/^\.github\/readme-garland\//.test(file)) { if (bytes) repo.overlay.set(file, bytes); continue; }
      const before = await repo.read(file);
      original.set(file, before);
      keep(name, "before", file, before);
      repo.overlay.set(file, bytes);
      if (!Buffer.from(undress(undressHeader(bytes.toString("latin1"))), "latin1").equals(before)) throw new Error(`${file}: bytes differ after ${mode}`);
    }
    // And through the whole program, the way it happens after the holiday.
    const after = await plan(repo, settings({ mode }), "2027-03-01");
    for (const [file, bytes] of original) if (repo.overlay.has(file) && !after.changes.get(file)?.equals(bytes)) throw new Error(`${file}: not restored after ${mode}`);
  }
  return rows;
}

const names = Object.keys(list).filter((n) => !values.only || n.toLowerCase().includes(values.only.toLowerCase())), results = {}, failures = [];
let next = 0;
await Promise.all(Array.from({ length: values.github ? 3 : 8 }, async () => {
  while (next < names.length) {
    const name = names[next++];
    try { results[name] = await check(name, list[name]); } catch (error) { failures.push(`${name}: ${error.message}`); }
  }
}));
if (!values.clones) rmSync(clones, { recursive: true, force: true });

let table = "| README | Strips | Header picture |\n| --- | --- | --- |\n", counts = { files: 0, strips: 0, header: 0 };
for (const name of names) for (const [file, row] of Object.entries(results[name] ?? {})) {
  counts.files++;
  for (const mode of ["strips", "header"]) if (row[mode] === "dressed") counts[mode]++;
    else if (/GitHub could/.test(row[mode] ?? "") || (mode === "strips" && /GitHub would/.test(row[mode] ?? ""))) failures.push(`${name}/${file}: ${row[mode]}`);
  const cell = (v) => (v === "dressed" ? "dressed, then back byte for byte" : `left alone: ${v ?? ""}`).replaceAll("|", "\\|");
  table += `| [${name}/${file}](https://github.com/${name}/blob/${list[name]}/${file.split("/").map(encodeURIComponent).join("/")}) | ${cell(row.strips)} | ${cell(row.header)} |\n`;
}
const line = `${names.length} repositories, ${counts.files} READMEs. Strips: ${counts.strips} dressed and back byte for byte, ${counts.files - counts.strips} left alone. Header: ${counts.header} dressed and back, ${counts.files - counts.header} left alone. Failures: ${failures.length}.`;
if (values.report) writeFileSync(values.report, `# Checked READMEs\n\nEvery README below was dressed and undressed again with \`npm run check-readmes\`. The files belong to their projects and are not stored here, the links point to the exact commits. Nothing was sent to any of these repositories.\n\n${line}${values.github ? " GitHub's own renderer confirmed that the rest of each dressed README looks the same." : ""}\n\n${table}`);
else console.log(table);
console.log(line);
failures.forEach((f) => console.log(`FAILED ${f}`));
process.exitCode = failures.length ? 1 : 0;
