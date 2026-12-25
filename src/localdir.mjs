// A folder on disk, for the command line and the tests.
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export async function download(url) {
  if (!/^https:\/\//i.test(url)) throw new Error("only https addresses are read");
  const answer = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { "user-agent": "readme-garland" } });
  if (!answer.ok) throw new Error(`the server answered ${answer.status}`);
  return Buffer.from(await answer.arrayBuffer());
}

export function localDir(root) {
  const full = (p) => path.join(root, p);
  const kind = (p) => { const s = lstatSync(full(p)); return s.isSymbolicLink() ? "link" : s.isDirectory() ? "dir" : "file"; };
  return {
    list: async (dir) => (existsSync(full(dir)) ? readdirSync(full(dir)).sort().map((name) => ({ name, path: path.posix.join(dir, name), type: kind(path.posix.join(dir, name)) })) : []),
    read: async (p) => (existsSync(full(p)) && kind(p) === "file" ? readFileSync(full(p)) : null),
    same: async (p, bytes) => existsSync(full(p)) && kind(p) === "file" && readFileSync(full(p)).equals(bytes),
    link: async (p) => { try { return kind(p) === "link" ? readlinkSync(full(p)) : null; } catch { return null; } },
    fetch: download,
    save(changes) {
      for (const [p, bytes] of changes) {
        if (bytes) { mkdirSync(path.dirname(full(p)), { recursive: true }); writeFileSync(full(p), bytes); continue; }
        rmSync(full(p), { force: true });
        for (let dir = path.dirname(p); dir !== "."; dir = path.dirname(dir)) { try { rmdirSync(full(dir)); } catch { break; } }
      }
    },
  };
}
