// The repository through the GitHub API. Reading and writing blobs keeps every byte: no checkout,
// no line ending conversion, and the whole change lands as one commit or not at all.
import { createHash } from "node:crypto";
import { download } from "./localdir.mjs";
import { Leave } from "./errors.mjs";

const blobId = (bytes) => createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");

export class ApiError extends Error {
  constructor(status, message, where, limited = false) {
    super(`GitHub answered ${status} to ${where}: ${message}`);
    this.status = status;
    this.where = where;
    this.limited = limited;
    this.reason = message;
  }
}

export function github({ token, repository, branch, api = "https://api.github.com", patience = 120000 }) {
  async function call(method, route, body, accept = "application/vnd.github+json") {
    for (let attempt = 1; ; attempt++) {
      let answer;
      try {
        answer = await fetch(`${api}${route}`, {
          method, signal: AbortSignal.timeout(30000),
          headers: { authorization: `Bearer ${token}`, accept, "x-github-api-version": "2022-11-28", "user-agent": "readme-garland", ...(body ? { "content-type": "application/json" } : {}) },
          body: body ? JSON.stringify(body) : undefined,
        });
      } catch (error) {
        if (attempt < 4) { await new Promise((r) => setTimeout(r, attempt * 2000)); continue; }
        throw new Error(`GitHub could not be reached (${error.cause?.code ?? error.message}), so nothing was changed. The next run tries again.`);
      }
      const limited = answer.status === 429 || (answer.status === 403 && (answer.headers.get("retry-after") || answer.headers.get("x-ratelimit-remaining") === "0"));
      if (limited && attempt < 6) {
        const reset = Number(answer.headers.get("x-ratelimit-reset")) * 1000 - Date.now();
        const wait = Math.max(1000, Number(answer.headers.get("retry-after")) * 1000 || (answer.headers.get("x-ratelimit-remaining") === "0" ? reset : 60000));
        if (wait < patience) { console.log(`GitHub asks to slow down, waiting ${Math.ceil(wait / 1000)} seconds.`); await new Promise((r) => setTimeout(r, wait)); continue; }
      }
      if (answer.status >= 500 && attempt < 4) { await new Promise((r) => setTimeout(r, attempt * 2000)); continue; }
      const text = await answer.text();
      if (answer.ok) return accept.includes("json") && !route.startsWith("/markdown") ? JSON.parse(text || "{}") : text;
      let message = text;
      try { message = JSON.parse(text).message ?? text; } catch {}
      throw new ApiError(answer.status, message, `${method} ${route.split("?")[0]}`, Boolean(limited));
    }
  }
  const git = `/repos/${repository}/git`;
  let head, rootTree, headDate;
  const trees = new Map(), blobs = new Map(), renders = new Map();

  async function start() {
    head = (await call("GET", `${git}/ref/heads/${branch.split("/").map(encodeURIComponent).join("/")}`)).object.sha;
    const commit = await call("GET", `${git}/commits/${head}`);
    rootTree = commit.tree.sha;
    headDate = commit.committer.date;
    trees.clear();
  }
  async function tree(dir) {
    if (dir === "" || dir === ".") dir = "";
    if (!trees.has(dir)) {
      let sha = rootTree;
      if (dir) sha = (await entry(dir))?.type === "tree" ? (await entry(dir)).sha : null;
      trees.set(dir, sha ? (await call("GET", `${git}/trees/${sha}`)).tree : []);
    }
    return trees.get(dir);
  }
  async function entry(p) {
    const cut = p.lastIndexOf("/");
    return (await tree(cut < 0 ? "" : p.slice(0, cut))).find((e) => e.path === p.slice(cut + 1)) ?? null;
  }
  async function blob(sha) {
    if (!blobs.has(sha)) blobs.set(sha, Buffer.from((await call("GET", `${git}/blobs/${sha}`)).content, "base64"));
    return blobs.get(sha);
  }
  const type = (e) => (e.type === "tree" ? "dir" : e.mode === "120000" ? "link" : "file");

  return {
    name: repository,
    start,
    get lastCommit() { return headDate; },
    list: async (dir) => (await tree(dir)).filter((e) => e.type !== "commit").map((e) => ({ name: e.path, path: dir ? `${dir}/${e.path}` : e.path, type: type(e) })),
    read: async (p) => { const e = await entry(p); return e && e.type === "blob" && type(e) === "file" ? blob(e.sha) : null; },
    same: async (p, bytes) => (await entry(p))?.sha === blobId(bytes),
    link: async (p) => { const e = await entry(p); return e && type(e) === "link" ? (await blob(e.sha)).toString("utf8") : null; },
    fetch: download,

    /** Compare how GitHub itself renders the README before and after. Anything but our own strips must be equal. */
    async verify(clean, dressed) {
      const ask = (text) => call("POST", "/markdown", { text: Buffer.from(text, "latin1").toString("utf8"), mode: "markdown", context: repository }, "text/html");
      if (clean.length > 380000) return null; // the endpoint stops at 400 KB; the local checks still apply
      try {
        if (!renders.has(clean)) renders.set(clean, normalise(await ask(clean)));
        const before = renders.get(clean), after = normalise(await ask(dressed));
        if (before === after) return null;
        let i = 0;
        while (before[i] === after[i]) i++;
        console.log(`Rendered differently from here on.\n  before: ${before.slice(Math.max(0, i - 60), i + 160)}\n  after:  ${after.slice(Math.max(0, i - 60), i + 160)}`);
        return "GitHub would show the rest of the file differently with a strip around it";
      } catch (error) {
        if (error instanceof ApiError) throw new Leave(`GitHub could not preview it right now (${error.status}); the next run tries again`, true);
        throw error;
      }
    },

    /** One commit with every change. The branch is only moved forward, never rewritten. */
    async commit(changes, message) {
      const items = [];
      for (const [p, bytes] of changes) {
        const old = await entry(p);
        if (bytes === null) { if (old) items.push({ path: p, mode: old.mode, type: "blob", sha: null }); continue; }
        const mode = old?.mode === "100755" ? "100755" : "100644";
        if (old?.sha === blobId(bytes)) continue;
        // Our own pictures are plain ASCII and can travel inside the tree: one request for all of them.
        // A dressed header carries the owner's picture and can be large, so it goes by itself.
        if (bytes.length < 200000 && /\.(?:svg|json)$/.test(p) && !bytes.some((c) => c > 126)) { items.push({ path: p, mode, type: "blob", content: bytes.toString("latin1") }); continue; }
        const sha = (await call("POST", `${git}/blobs`, { content: bytes.toString("base64"), encoding: "base64" })).sha;
        items.push({ path: p, mode, type: "blob", sha });
      }
      if (!items.length) return null;
      const next = await call("POST", `${git}/trees`, { base_tree: rootTree, tree: items });
      const commit = await call("POST", `${git}/commits`, { message, tree: next.sha, parents: [head] });
      await call("PATCH", `${git}/refs/heads/${branch.split("/").map(encodeURIComponent).join("/")}`, { sha: commit.sha, force: false });
      return commit.sha;
    },
  };
}

/**
 * Rendered HTML reduced to what must not change: text and structure of the owner's file.
 * Left out are our own strips, pictures and the links GitHub wraps around them (header mode changes
 * their addresses), and code colouring, which GitHub sometimes skips when it is busy.
 */
export function normalise(html) {
  return html
    .replace(/<p align="center"[^>]*>(?:(?!<\/p>)[\s\S])*?readme-garland\/(?!header-)(?:(?!<\/p>)[\s\S])*<\/p>/g, "")
    .replace(/<\/?(?:picture|themed-picture|source|img|pre|code|span)\b[^>]*>/g, "")
    .replace(/<div class="(?:highlight|snippet)[^>]*>|<\/div>/g, "")
    .replace(/<a\b[^>]*\btarget="_blank"[^>]*>|<\/a>/g, "")
    .replace(/\s+/g, " ")
    .replace(/> | </g, (m) => m.trim())
    .trim();
}

/** Turn a refusal into something the owner can act on. */
export function explain(error, { branch }) {
  if (!(error instanceof ApiError)) return error;
  const { status, reason, where, limited } = error;
  if (limited || status === 429) return new Leave(`GitHub asks to slow down, so nothing was changed. The next run tries again. (GitHub said: ${reason})`);
  if (status === 404 && /^GET .*\/git\/ref\/heads\//.test(where ?? "")) return new Leave(`there is no branch "${branch}" that this workflow can read, so nothing was changed. Check the setting "branch". (GitHub said: ${reason})`);
  if (/protected branch|rule violations|cannot update this protected ref|required status|pull request/i.test(reason))
    return new Leave(`the branch "${branch}" is protected and does not accept direct commits, so nothing was changed. Allow GitHub Actions to bypass the rule, or use the one-line version from the readme-garland README: it needs no commits at all. (GitHub said: ${reason})`);
  if (status === 403 || status === 404)
    return new Leave(`the workflow may not write to this repository, so nothing was changed. Add these two lines to the workflow file:\n\npermissions:\n  contents: write\n\n(GitHub said: ${reason})`);
  return error;
}
export const moved = (error) => error instanceof ApiError && (error.status === 409 || (error.status === 422 && /fast forward|reference/i.test(error.reason)));
