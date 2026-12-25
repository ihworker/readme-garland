import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, existsSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { Leave } from "../src/errors.mjs";
import { plan, settings } from "../src/garland.mjs";
import { localDir } from "../src/localdir.mjs";

const PNG = (w, h, extra = "") => {
  const b = Buffer.alloc(64 + extra.length);
  b.write("\x89PNG\r\n\x1a\n", 0, "latin1");
  b.write("IHDR", 12, "latin1");
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  b.write(extra, 40, "latin1");
  return b;
};

function repo(files) {
  const root = mkdtempSync(path.join(tmpdir(), "garland-"));
  for (const [name, body] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    if (typeof body.link === "string") symlinkSync(body.link, path.join(root, name)); else writeFileSync(path.join(root, name), body);
  }
  const dir = localDir(root);
  const snapshot = () => Object.fromEntries(readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => [path.relative(root, path.join(e.parentPath, e.name)), readFileSync(path.join(e.parentPath, e.name), "latin1")]));
  const run = async (date, input = {}) => {
    const result = await plan(dir, settings(input), date);
    dir.save(result.changes);
    return { ...result, of: (f) => result.report.find((r) => r.file === f) };
  };
  return { root, run, snapshot, read: (f) => readFileSync(path.join(root, f), "latin1") };
}

test("a whole winter: dressed, changed, undressed, nothing left behind", async () => {
  const r = repo({ "README.md": "# A\r\n\r\ntext", "README.de.md": "# A\n", "README.zh-CN.md": "# A\n", "docs/x.md": "x" });
  const before = r.snapshot();
  assert.equal((await r.run("2026-12-10")).changes.size, 0);
  await r.run("2026-12-20");
  assert.match(r.read("README.md"), /alt="Merry Christmas"/);
  assert.match(Buffer.from(r.read("README.de.md"), "latin1").toString(), /Frohe Weihnachten/);
  assert.match(Buffer.from(r.read("README.zh-CN.md"), "latin1").toString(), /圣诞快乐/);
  assert.equal((await r.run("2026-12-21")).changes.size, 0, "the next day changes nothing");
  await r.run("2026-12-30");
  assert.match(r.read("README.md"), /alt="Happy New Year"/);
  assert.ok(!readdirSync(path.join(r.root, ".github/readme-garland")).some((f) => f.startsWith("christmas")), "old pictures are gone");
  await r.run("2027-01-20");
  assert.deepEqual(r.snapshot(), before);
  assert.ok(!existsSync(path.join(r.root, ".github")), "no empty folders either");
});

test("edits made during the holiday survive it", async () => {
  const r = repo({ "README.md": "# A\n\ntext\n" });
  await r.run("2026-12-20");
  writeFileSync(path.join(r.root, "README.md"), r.read("README.md").replace("text", "better text"), "latin1");
  await r.run("2027-01-20");
  assert.equal(r.read("README.md"), "# A\n\nbetter text\n");
});

test("changing the settings in the middle of a holiday", async () => {
  const r = repo({ "README.md": "# A\n", "README.fr.md": "# A\n" }), before = r.snapshot();
  await r.run("2026-12-20");
  await r.run("2026-12-20", { look: "knit", files: "README.md" });
  assert.equal(r.read("README.fr.md"), "# A\n", "a file no longer listed is undressed");
  await r.run(null);
  assert.deepEqual(r.snapshot(), before);
});

test("translations are found where projects keep them", async () => {
  const r = repo({
    "README.md": "[Deutsch](docs/README.de.md) [中文](docs/zh-CN/README.md) [x](packages/core/README.md) [日本語](https://github.com/a/b/blob/main/i18n/ja-JP/README.md) [guide](docs/guide.md)\n",
    "README_CN.md": "# A\n", "README-pt_BR.md": "# A\n", "README.dev.md": "# not a language\n", "docs/README.de.md": "# A\n", "docs/zh-CN/README.md": "# A\n",
    "docs/ko/README.md": "# not linked\n", "i18n/ja-JP/README.md": "# A\n", "packages/core/README.md": "# A\n",
  });
  const { report } = await r.run("2026-12-20");
  assert.deepEqual(report.filter((x) => x.status === "dressed").map((x) => `${x.file} ${x.why}`).sort(), [
    "README-pt_BR.md Christmas, Português", "README.md Christmas, English", "README_CN.md Christmas, 简体中文",
    "docs/README.de.md Christmas, Deutsch", "docs/zh-CN/README.md Christmas, 简体中文", "i18n/ja-JP/README.md Christmas, 日本語",
  ]);
  assert.match(r.read("docs/zh-CN/README.md"), /src="\.\.\/\.\.\/\.github\/readme-garland\//);
});

test("Russian follows its own calendar inside the same repository", async () => {
  const r = repo({ "README.md": "# A\n", "README.ru.md": "# A\n" });
  const { of } = await r.run("2027-01-07");
  assert.equal(of("README.md").status, "nothing to do");
  assert.equal(of("README.ru.md").why, "Christmas, Русский");
});

test("files that cannot be dressed are left alone, with a reason", async () => {
  const link = await repo({ "README.md": { link: "packages/a/README.md" }, "packages/a/README.md": "# A\n" }).run("2026-12-20");
  assert.match(link.of("README.md").why, /is a link to packages\/a\/README\.md.*files: packages\/a\/README\.md/);
  assert.equal(link.changes.size, 0);
  assert.match((await repo({ "README.md": "" }).run("2026-12-20")).of("README.md").why, /empty/);
  assert.match((await repo({ "README.rst": "A\n=\n" }).run("2026-12-20")).of("README.rst").why, /only Markdown/);
  assert.match((await repo({ "a.txt": "" }).run("2026-12-20")).of("README.md").why, /no README/);
  const mixed = await repo({ "README.md": "# A\n```\n", "README.de.md": "# A\n" }).run("2026-12-20");
  assert.match(mixed.of("README.md").why, /never closed/);
  assert.equal(mixed.of("README.de.md").status, "dressed");
});

const HEADERS = {
  "img tag": '<p align="center">\n  <img src="art/banner.png" width="100%" alt="x">\n</p>\n\n# A\n',
  "markdown": '![x](art/banner.png "title")\n\n# A\n',
  "markdown inside a link": "[![x](art/banner.png)](https://example.com)\n",
  "reference": "[![][banner]][home]\n\n[banner]: art/banner.png\n[home]: https://example.com\n",
  "picture": '<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="art/dark.png">\n  <img src="art/banner.png">\n</picture>\n',
  "odd characters in the address": "![x](art/my%20banner,1.png?raw=true&x=1)\r\n",
  "badges first": "[![b](https://img.shields.io/x.svg)](y)\n\n![x](/art/banner.png)\n",
  "a tag alone on its line": '<img src="art/banner.png">\r\n\r\n# A\r\n',
  "single quotes": "<img alt='a > b' src='art/banner.png'>\n",
};
for (const [name, text] of Object.entries(HEADERS))
  test(`header mode comes back byte for byte: ${name}`, async () => {
    const r = repo({ "README.md": text, "art/banner.png": PNG(1600, 500), "art/dark.png": PNG(1600, 500), "art/my banner,1.png": PNG(1600, 500) });
    const before = r.snapshot(), { of } = await r.run("2026-12-20", { mode: "header" });
    assert.equal(of("README.md").status, "dressed", of("README.md").why);
    assert.match(r.read("README.md"), /readme-garland\/header-christmas-[0-9a-f]{10}-light\.svg#was=/);
    assert.match(r.read("README.md"), /prefers-reduced-motion/);
    for (const [, file] of r.read("README.md").matchAll(/readme-garland\/(header-[a-z0-9-]+\.svg)/g)) assert.ok(existsSync(path.join(r.root, ".github/readme-garland", file)), file);
    await r.run("2027-03-01", { mode: "header" });
    assert.deepEqual(r.snapshot(), before);
  });

for (const [name, text, files, reason] of [
  ["no picture", "# A\n", {}, /no header picture/],
  ["a picture beside the text", '<img align="right" src="a.png" width="400">\n', { "a.png": PNG(800, 400) }, /beside the text/],
  ["a fixed height", '<img src="a.png" height="150px">\n', { "a.png": PNG(800, 400) }, /fixed height/],
  ["an animated picture", "![x](a.png)\n", { "a.png": PNG(800, 400, "acTL") }, /animated/],
  ["a very heavy picture", "![x](a.png)\n", { "a.png": Buffer.concat([PNG(800, 400), Buffer.alloc(5 * 1048576)]) }, /weighs 5\.0 MB/],
  ["a small logo", "![x](a.png)\n", { "a.png": PNG(120, 120) }, /only 120 pixels/],
  ["a missing file", "![x](a.png)\n", {}, /no such file/],
  ["a Git LFS pointer", "![x](a.png)\n", { "a.png": "version https://git-lfs.github.com/spec/v1\noid sha256:1\nsize 1\n" }, /LFS/],
]) test(`header mode leaves alone: ${name}`, async () => {
  const r = repo({ "README.md": text, ...files }), { of, changes } = await r.run("2026-12-20", { mode: "header" });
  assert.equal(of("README.md").status, "left alone");
  assert.match(of("README.md").why, reason);
  assert.equal(changes.size, 0);
});

test("switching from strips to header and back", async () => {
  const r = repo({ "README.md": "![x](a.png)\n", "a.png": PNG(1600, 500) }), before = r.snapshot();
  await r.run("2026-12-20");
  await r.run("2026-12-21", { mode: "header" });
  assert.ok(!r.read("README.md").includes("readme-garland:top"));
  await r.run("2026-12-22", { look: "paper" });
  await r.run(null);
  assert.deepEqual(r.snapshot(), before);
});

test("motion: off leaves no animation anywhere", async () => {
  const r = repo({ "README.md": "# A\n" });
  await r.run("2026-12-20", { motion: "off" });
  const dir = path.join(r.root, ".github/readme-garland");
  for (const f of readdirSync(dir)) assert.ok(!/@keyframes|animation:/.test(readFileSync(path.join(dir, f), "utf8")), f);
  assert.ok(!r.read("README.md").includes("reduced-motion"));
});

test("a mark deleted by accident: the pictures stay as long as the file points to them", async () => {
  const r = repo({ "README.md": "# A\n", "README.de.md": "# A\n" });
  await r.run("2026-12-20");
  const broken = r.read("README.md").replace("<!-- readme-garland:/top -->", "");
  writeFileSync(path.join(r.root, "README.md"), broken, "latin1");
  const { of } = await r.run("2027-03-01");
  assert.match(of("README.md").why, /damaged/);
  assert.equal(r.read("README.md"), broken);
  assert.equal(r.read("README.de.md"), "# A\n");
  for (const [, name] of broken.matchAll(/readme-garland\/([a-z0-9-]+\.svg)/g)) assert.ok(existsSync(path.join(r.root, ".github/readme-garland", name)), name);
  assert.ok(!existsSync(path.join(r.root, ".github/readme-garland/christmas-top-de-light.svg")));
  writeFileSync(path.join(r.root, "README.md"), "# A\n");
  await r.run("2027-03-02");
  assert.ok(!existsSync(path.join(r.root, ".github")), "once the file is repaired, the rest goes too");
});

test("trouble for one day changes nothing", async () => {
  const r = repo({ "README.md": "# A\n" });
  await r.run("2026-12-20");
  const before = r.snapshot(), { changes, report } = await plan(localDir(r.root), settings(), "2026-12-30", async () => { throw new Leave("GitHub could not preview it right now (503); the next run tries again", true); });
  assert.equal(changes.size, 0);
  assert.equal(report[0].status, "left alone");
  assert.deepEqual(r.snapshot(), before);
});
