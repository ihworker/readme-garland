// Which language is a README in? The file name or its folder says so: README.ru.md, docs/zh-CN/README.md.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/** Read every language file. A new language is a new file, nothing to register. */
export function loadLanguages(dir) {
  return Object.fromEntries(
    readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => {
      const id = f.slice(0, -5);
      return [id, { id, ...JSON.parse(readFileSync(path.join(dir, f), "utf8")) }];
    }),
  );
}

/** Find the language for a tag as people really write it: zh_cn, zh-Hans, CN, pt, ja-JP. */
export function matchLanguage(tag, languages) {
  const key = tag.toLowerCase().replaceAll("_", "-");
  const list = Object.values(languages);
  return (
    list.find((l) => l.id.toLowerCase() === key || l.aliases?.includes(key)) ??
    list.find((l) => l.id.toLowerCase().split("-")[0] === key.split("-")[0] && !l.id.includes("-")) ??
    list.find((l) => l.aliases?.includes(key.split("-")[0])) ??
    null
  );
}

const README = /^readme\.(?:md|markdown)$/i;
const TRANSLATED = /^readme[._-]([a-z]{2,3}(?:[-_][a-z0-9]{2,4})?)\.(?:md|markdown)$/i;
const FOLDER_TAG = /^[a-z]{2,3}(?:[-_][a-z]{2,4})?$/i;

/** The language tag in a path, or null when the path does not name one. */
export function tagOf(file) {
  const parts = file.split("/"), name = parts.pop();
  const own = TRANSLATED.exec(name);
  if (own) return own[1];
  const folder = parts.at(-1);
  return README.test(name) && folder && FOLDER_TAG.test(folder) ? folder : null;
}

export const isReadme = (name) => README.test(name) || TRANSLATED.test(name);
export const isMainReadme = (name) => README.test(name);

/** Relative links from a README to other README files: that is how people link their translations. */
export function linkedReadmes(text, file) {
  const found = new Set();
  const here = path.posix.dirname(file);
  for (const [, url] of text.matchAll(/(?:\]\(\s*<?|\bhref\s*=\s*["']?|^\[[^\]\n]+\]:\s*<?)([^\s)"'>]+)/gim)) {
    const clean = decode(url.replace(/[?#].*$/, "")).replace(/^https?:\/\/github\.com\/[^/]+\/[^/]+\/(?:blob|tree)\/[^/]+\//i, "/");
    if (/^[a-z][a-z+.-]*:/i.test(clean) || !clean) continue;
    const target = clean.startsWith("/") ? path.posix.normalize(clean.slice(1)) : path.posix.normalize(path.posix.join(here, clean));
    if (target.startsWith("..") || !isReadme(path.posix.basename(target)) || !tagOf(target)) continue;
    found.add(target);
  }
  return [...found];
}

function decode(url) {
  try {
    return decodeURIComponent(url);
  } catch {
    return url;
  }
}
