// Runs the Action itself against a small stand-in for the GitHub API.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

const sha = (type, b) => createHash("sha1").update(`${type} ${b.length}\0`).update(b).digest("hex");

/** A repository in memory that speaks the parts of the API the Action uses. */
function fake(files, quirks = {}) {
  const blobs = new Map(), trees = new Map(), commits = new Map(), calls = [];
  const blob = (b) => { const id = sha("blob", b); blobs.set(id, b); return id; };
  const build = (flat) => {
    const node = {};
    for (const [p, e] of flat) p.split("/").reduce((n, part, i, all) => (i === all.length - 1 ? (n[part] = e) : (n[part] ??= {})), node);
    const save = (n) => { const list = Object.entries(n).map(([name, e]) => (e.sha ? { path: name, mode: e.mode, type: "blob", sha: e.sha } : { path: name, mode: "040000", type: "tree", sha: save(e) })); const id = sha("tree", Buffer.from(JSON.stringify(list))); trees.set(id, list); return id; };
    const id = save(node);
    trees.get(id).flat = flat;
    return id;
  };
  const start = (flat, parent) => { const id = sha("commit", Buffer.from(JSON.stringify([...flat]) + parent)); commits.set(id, { tree: { sha: build(flat) }, committer: { date: "2026-12-01T00:00:00Z" }, flat }); return id; };
  let head = start(new Map(Object.entries(files).map(([p, b]) => [p, { mode: quirks.modes?.[p] ?? "100644", sha: blob(Buffer.from(b)) }])), "");
  const first = head;
  const answers = {
    "GET ref/heads/main": () => ({ object: { sha: head } }),
    "POST blobs": (b) => ({ sha: blob(Buffer.from(b.content, "base64")) }),
    "POST trees": (b) => { const flat = new Map([...commits.values()].find((c) => c.tree.sha === b.base_tree).flat); for (const e of b.tree) e.sha === null ? flat.delete(e.path) : flat.set(e.path, { mode: e.mode, sha: e.sha ?? blob(Buffer.from(e.content)) }); const id = build(flat); trees.get(id).pending = flat; return { sha: id }; },
    "POST commits": (b) => { assert.deepEqual(b.parents, [head], "the commit continues the branch"); const id = start(trees.get(b.tree).pending, b.parents[0]); commits.get(id).message = b.message; return { sha: id }; },
    "PATCH refs/heads/main": (b) => { if (quirks.refuse) { const [status, message] = quirks.refuse; if (!quirks.once || !quirks.done) { quirks.done = true; return [status, { message }]; } } assert.equal(b.force, false); head = b.sha; return {}; },
  };
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const c of req) body += c;
    const json = body ? JSON.parse(body) : null, route = req.url.replace("/repos/me/it/git/", "");
    calls.push(`${req.method} ${route.replace(/[0-9a-f]{40}/, "*")}`);
    let out;
    const trouble = quirks.trouble?.(req.method, route);
    if (trouble) out = trouble;
    else if (req.url === "/markdown") out = quirks.render ? quirks.render(json.text) : `<div>${json.text.length > 0 ? json.text.replace(/<!--[\s\S]*?-->/g, "") : ""}</div>`;
    else if (/^commits\//.test(route) && req.method === "GET") out = commits.get(route.slice(8));
    else if (/^trees\//.test(route) && req.method === "GET") out = { tree: trees.get(route.slice(6)) };
    else if (/^blobs\//.test(route) && req.method === "GET") out = { content: blobs.get(route.slice(6)).toString("base64") };
    else out = answers[`${req.method} ${route}`]?.(json) ?? [404, { message: "Not Found" }];
    const [status, payload] = Array.isArray(out) ? out : [200, out];
    res.writeHead(status, quirks.headers ?? {});
    res.end(typeof payload === "string" ? payload : JSON.stringify(payload));
  });
  return { server, calls, get head() { return head; }, first, read: (p) => { const e = commits.get(head).flat.get(p); return e ? blobs.get(e.sha).toString("latin1") : null; }, files: () => [...commits.get(head).flat.keys()], mode: (p) => commits.get(head).flat.get(p).mode, message: () => commits.get(head).message };
}

async function run(files, inputs, quirks) {
  const repo = fake(files, quirks);
  await new Promise((r) => repo.server.listen(0, "127.0.0.1", r));
  repo.server.unref();
  const dir = mkdtempSync(path.join(tmpdir(), "action-")), summary = path.join(dir, "summary"), output = path.join(dir, "output");
  writeFileSync(summary, "");
  writeFileSync(output, "");
  const go = async (more = {}) => {
    const env = { PATH: process.env.PATH, GITHUB_API_URL: `http://127.0.0.1:${repo.server.address().port}`, GITHUB_REPOSITORY: "me/it", GITHUB_REF_NAME: "main", GITHUB_STEP_SUMMARY: summary, GITHUB_OUTPUT: output, INPUT_TOKEN: "t", ...quirks?.env, ...Object.fromEntries(Object.entries({ ...inputs, ...more }).map(([k, v]) => [`INPUT_${k.toUpperCase()}`, v])) };
    const child = spawn(process.execPath, [path.join(import.meta.dirname, "../src/action.mjs")], { env });
    let log = "";
    child.stdout.on("data", (d) => (log += d));
    child.stderr.on("data", (d) => (log += d));
    const code = await new Promise((r) => child.on("close", r));
    return { code, log, summary: readFileSync(summary, "utf8"), output: readFileSync(output, "utf8") };
  };
  const result = await go();
  return { repo, go, ...result, close: () => repo.server.close() };
}

const README = "# It\r\n\r\ntext", files = { "README.md": README, "src/a.js": "1\n" };

test("dresses with one commit, then puts every byte back", async () => {
  const r = await run(files, { date: "2026-12-20" });
  assert.equal(r.code, 0, r.log);
  assert.match(r.repo.message(), /^docs: dress the README for Christmas \[skip ci\]$/);
  assert.match(r.repo.read("README.md"), /Merry Christmas/);
  assert.match(r.output, /holiday=christmas\nchanged=true/);
  assert.match(r.summary, /Next change: 2026-12-27, New Year\./);
  const again = await r.go();
  assert.match(again.log, /Nothing to commit/);
  const down = await r.go({ "take-down": "true" });
  assert.equal(down.code, 0, down.log);
  assert.equal(r.repo.read("README.md"), README);
  assert.deepEqual(r.repo.files(), Object.keys(files));
  r.close();
});

test("a protected branch: nothing changes and the message says what to do", async () => {
  const r = await run(files, { date: "2026-12-20" }, { refuse: [422, "Repository rule violations found\n\nChanges must be made through a pull request.\n\n"] });
  assert.equal(r.code, 1);
  assert.equal(r.repo.head, r.repo.first);
  assert.match(r.log, /::error title=README garland::the branch "main" is protected and does not accept direct commits, so nothing was changed\. .*one-line version/);
  r.close();
});

test("a token without write access is explained", async () => {
  const r = await run(files, { date: "2026-12-20" }, { refuse: [403, "Resource not accessible by integration"] });
  assert.equal(r.code, 1);
  assert.match(r.log, /permissions:%0A {2}contents: write/);
  r.close();
});

test("somebody pushes at the same moment: it looks again and succeeds", async () => {
  const r = await run(files, { date: "2026-12-20" }, { refuse: [422, "Update is not a fast forward"], once: true });
  assert.equal(r.code, 0, r.log);
  assert.equal(r.repo.calls.filter((c) => c.startsWith("PATCH")).length, 2);
  r.close();
});

test("GitHub would render the rest differently: the file is left alone", async () => {
  const r = await run(files, { date: "2026-12-20" }, { render: (t) => (t.includes("readme-garland") ? "<p>broken</p>" : "<h1>It</h1>") });
  assert.equal(r.code, 0);
  assert.equal(r.repo.head, r.repo.first);
  assert.match(r.log, /README\.md: left alone \(GitHub would show the rest of the file differently/);
  r.close();
});

test("a typing mistake in the settings stops before anything is read", async () => {
  const r = await run(files, { look: "evergren" });
  assert.equal(r.code, 1);
  assert.equal(r.repo.calls.length, 0);
  assert.match(r.log, /look: "evergren" is not one of evergreen/);
  r.close();
});

test("a file that may be run stays that way", async () => {
  const r = await run(files, { date: "2026-12-20" }, { modes: { "README.md": "100755" } });
  assert.match(r.repo.read("README.md"), /Merry Christmas/);
  assert.equal(r.repo.mode("README.md"), "100755");
  r.close();
});

test("GitHub cannot preview today: nothing changes, and it says so", async () => {
  const quirks = {}, r = await run(files, {}, quirks);
  assert.equal((await r.go({ date: "2026-12-20" })).code, 0);
  const head = r.repo.head;
  quirks.render = () => [400, { message: "Problems" }];
  const next = await r.go({ date: "2026-12-28" });
  assert.equal(next.code, 0);
  assert.equal(r.repo.head, head, "still dressed for Christmas");
  assert.match(next.log, /could not preview it right now \(400\); the next run tries again/);
  r.close();
});

test("a server error that goes away is waited out", async () => {
  let left = 1;
  const r = await run(files, { date: "2026-12-20" }, { trouble: (method, route) => (route.startsWith("commits/") && left-- > 0 ? [502, { message: "Bad gateway" }] : null) });
  assert.equal(r.code, 0, r.log);
  assert.match(r.repo.read("README.md"), /Merry Christmas/);
  r.close();
});

test("a branch that does not exist and a busy GitHub have their own messages", async () => {
  const none = await run(files, { date: "2026-12-20", branch: "nope" });
  assert.equal(none.code, 1);
  assert.match(none.log, /there is no branch "nope"/);
  none.close();
  const busy = await run(files, { date: "2026-12-20" }, { trouble: () => [403, { message: "API rate limit exceeded" }], headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(Math.round(Date.now() / 1000) + 3000) } });
  assert.equal(busy.code, 1);
  assert.match(busy.log, /asks to slow down, so nothing was changed/);
  assert.doesNotMatch(busy.log, /contents: write/);
  busy.close();
});

test("take-down understands true and false, nothing else", async () => {
  const r = await run(files, { date: "2026-12-20", "take-down": "yes" });
  assert.equal(r.code, 1);
  assert.match(r.log, /take-down: "yes" is not one of true, false/);
  assert.equal(r.repo.calls.length, 0);
  r.close();
});

test("decorations that outlive the holiday turn the run red", async () => {
  const dressed = await run(files, { date: "2026-12-20" });
  const broken = dressed.repo.read("README.md").replace("<!-- readme-garland:/top -->", "");
  dressed.close();
  const r = await run({ "README.md": broken }, { date: "2027-06-01" });
  assert.equal(r.code, 1);
  assert.match(r.log, /::error title=README\.md is still dressed::the readme-garland marks around the top strip are damaged/);
  assert.equal(r.repo.read("README.md"), broken);
  r.close();
});

test("a sleepy repository is told before GitHub pauses the schedule", async () => {
  const r = await run(files, { date: "2027-01-25" }, { env: { GITHUB_EVENT_NAME: "schedule" } }); // the last commit is from December 1
  assert.equal(r.code, 0, r.log);
  assert.match(r.log, /::warning title=This schedule is about to be paused::.*2027-01-30.*2027-12-15/);
  assert.match(r.summary, /Quiet repository\?/);
  r.close();
});
