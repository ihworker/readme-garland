// The second mode: the owner's own header picture, dressed.
//
// Only the address of the picture changes. The new address carries the old one after "#was=",
// so putting it back needs nothing but the README itself.
import { createHash } from "node:crypto";
import path from "node:path";
import { Leave } from "./errors.mjs";
import { readImage } from "./image.mjs";
import { blank, inspect, lineEnding, withoutCode } from "./block.mjs";
import { FOLDER, dressPicture } from "./looks.mjs";

const LIMIT = 1024 * 1024; // it ends up in up to four files, so this is already several megabytes for the repository
const COLUMN = 838; // width of the README column on a desktop page
const BADGE = /shields\.io|badge|codecov\.io|coveralls|travis-ci|circleci|fossa\.com|opencollective\.com|contrib\.rocks|trendshift|star-history|producthunt|deepwiki|gitpod|sonarcloud|hits\.|komarev|readme-stats|skillicons|\/actions\/workflows\//i;
const MARK = "<!-- readme-garland:header -->", CLOSE = "</picture><!-- readme-garland:/header -->", QUIET = "<!-- readme-garland:quiet -->";
const reduced = "(prefers-reduced-motion: reduce)", dark = "(prefers-color-scheme: dark)";

const encode = (s) => s.replace(/[^A-Za-z0-9_.~\/:-]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`);
const decode = (s) => s.replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

// Our own file names, so that a link to something similar is never taken for one.
const NAME = `${FOLDER}/header-[a-z-]+-[0-9a-f]{10}-(?:light|dark)(?:-calm)?\\.svg`;
const SOURCE = `<source media="[^"]*" srcset="[^"]*${NAME}"\\s*/?>`;
const OURS_RE = new RegExp(`(?<open><picture>\\s*${MARK}(?:\\s*${SOURCE})*)|(?<close></picture>\\s*<!-- readme-garland:/header -->)|${QUIET}\\s*${SOURCE}|${NAME}#was=(?<was>[A-Za-z0-9_.~%/:-]*)`, "g");
const LEFT_RE = new RegExp(`<!-- readme-garland:(?:/?header|quiet) -->|${NAME}`);

export const hasDressedHeader = (text) => LEFT_RE.test(text) && LEFT_RE.test(withoutCode(text));

/**
 * Put the original addresses back and drop the tags that were added around them.
 * Throws Leave when somebody changed our tags so that a part of them would stay behind.
 */
export function undressHeader(text) {
  if (!hasDressedHeader(text)) return text;
  const plain = withoutCode(text);
  let out = "", at = 0, open = 0;
  for (const m of text.matchAll(OURS_RE)) {
    if (plain.slice(m.index, m.index + m[0].length) !== m[0]) continue;
    let from = m.index;
    // The folder in front of our file name may have been written in any way: go back to where the address starts.
    if (m.groups.was !== undefined) while (from > at && !/[\s"'()<>,]/.test(text[from - 1])) from--;
    out += text.slice(at, from) + decode(m.groups.was ?? "");
    at = m.index + m[0].length;
    open += m.groups.open ? 1 : m.groups.close ? -1 : 0;
  }
  out += text.slice(at);
  if (open || hasDressedHeader(out)) throw new Leave("the readme-garland tags around the header picture are damaged. Put your own picture back by hand (its address stands after #was=), delete the rest of those tags, and the next run will carry on");
  return out;
}

/** The dressed copy of a picture that a README shows right now, or null. */
export function wornHeader(text, url, holiday) {
  for (const [, name, was] of text.matchAll(new RegExp(`${FOLDER}/(header-${holiday}-[0-9a-f]{10}-(?:light|dark)\\.svg)#was=([A-Za-z0-9_.~%/:-]*)`, "g"))) if (address(decode(was)) === url) return name;
  return null;
}
/** The owner's picture out of its dressed copy. */
export const pictureInside = (svg) => { const m = /"data:image\/[a-z+]+;base64,([A-Za-z0-9+/=]+)"/.exec(svg); return m && Buffer.from(m[1], "base64"); };

/** Blank out code and comments, keeping every offset. */
const mask = (text) => withoutCode(text).replace(/<!--[\s\S]*?-->/g, blank);

const attr = (tag, name) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i").exec(tag);
  if (!m) return null;
  const value = m[1] ?? m[2] ?? m[3];
  return { value, at: m.index + m[0].lastIndexOf(value) };
};

/** An HTML tag, with ">" allowed inside quoted values. */
const tags = (names) => new RegExp(`<(${names})\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, "gi");

/** Pictures near the top, in reading order. Each has the addresses to replace with their offsets. */
function pictures(text) {
  const clean = mask(text), list = [];
  const second = [...clean.matchAll(/^ {0,3}##[ \t]/gm)][1]?.index ?? clean.length;
  const zone = clean.slice(0, Math.min(second, 20000));
  const inside = (i) => list.some((p) => i >= p.start && i < p.end);
  for (const m of zone.matchAll(/<picture\b[^>]*>[\s\S]*?<\/picture>/gi)) {
    const urls = [];
    let img = null;
    for (const t of m[0].matchAll(tags("source|img"))) {
      const isImg = t[1].toLowerCase() === "img", src = attr(t[0], isImg ? "src" : "srcset");
      if (!src) continue;
      if (isImg) img = t[0];
      urls.push({ at: m.index + t.index + src.at, url: src.value, media: isImg ? "" : attr(t[0], "media")?.value ?? "", tag: m.index + t.index, set: !isImg });
    }
    if (img) list.push({ start: m.index, end: m.index + m[0].length, kind: "picture", img, urls });
  }
  for (const m of zone.matchAll(tags("img"))) {
    const src = attr(m[0], "src");
    if (src && !inside(m.index)) list.push({ start: m.index, end: m.index + m[0].length, kind: "img", img: m[0], urls: [{ at: m.index + src.at, url: src.value, media: "", tag: m.index }] });
  }
  for (const m of zone.matchAll(/!\[(?:[^\[\]]|\[[^\]]*\])*\](?:\(\s*(<[^>\n]*>|[^\s()<>]+)[^)\n]*\)|\[([^\]\n]*)\])/g)) {
    if (inside(m.index)) continue;
    const base = { start: m.index, end: m.index + m[0].length, kind: "markdown", img: "" };
    if (m[1]) {
      const url = m[1].replace(/^<|>$/g, "");
      list.push({ ...base, urls: [{ at: m.index + m[0].indexOf(m[1], m[0].lastIndexOf("](")) + (m[1].startsWith("<") ? 1 : 0), url, media: "", tag: m.index }] });
    } else {
      const name = m[2].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), def = new RegExp(`^ {0,3}\\[${name}\\]:[ \\t]*<?([^\\s>]+)`, "im").exec(clean);
      const uses = clean.toLowerCase().split(`[${m[2].toLowerCase()}]`).length - 1;
      if (def) list.push({ ...base, shared: uses > 2, urls: [{ at: def.index + def[0].length - def[1].length, url: def[1], media: "", tag: m.index }] });
    }
  }
  return list.sort((a, b) => a.start - b.start);
}

/** How wide the picture appears on a desktop page. */
function shownWidth(img, image) {
  const width = attr(img, "width")?.value, height = attr(img, "height")?.value;
  if (width && /%$/.test(width)) return (COLUMN * parseFloat(width)) / 100;
  if (width) return Math.min(COLUMN, parseFloat(width) || image.width);
  if (height && !/%$/.test(height)) return Math.min(COLUMN, (parseFloat(height) / image.height) * image.width);
  return Math.min(COLUMN, image.width);
}

/** An address as the README means it: bytes read as UTF-8, entities resolved. */
const address = (url) => Buffer.from(url, "latin1").toString("utf8").replace(/&amp;/g, "&");

/**
 * Dress the header: the first large picture near the top. `load(url)` returns the bytes of a
 * picture named in the README.
 * @returns {Promise<{text: string, files: Record<string, string>}>}
 */
export async function dressHeader(text, options) {
  inspect(text);
  let first = null;
  for (const found of pictures(text)) {
    if (BADGE.test(found.urls.at(-1).url)) continue;
    try {
      return await dressOne(text, found, options);
    } catch (error) {
      if (!(error instanceof Leave) || error.later) throw error;
      first ??= error;
    }
  }
  throw first ?? new Leave("there is no header picture near the top. Use mode: strips instead");
}

async function dressOne(text, found, { look, holiday, year, still, base, load }) {
  const url = found.urls.at(-1).url, name = url.length > 80 ? `${url.slice(0, 77)}...` : url;
  const no = (why) => new Leave(`the picture near the top (${name}) ${why}. Use mode: strips instead`);
  if (found.urls.some((u) => /#gh-(?:dark|light)-mode-only/i.test(u.url))) throw no("is switched by GitHub with #gh-dark-mode-only, which only works on the original address");
  if (found.shared) throw no("is used more than once in this file");
  if (attr(found.img, "align")?.value.match(/^(?:left|right)$/i)) throw no("sits beside the text, not above it");
  if (attr(found.img, "height")) throw no("has a fixed height, so there is no room for a garland");
  const files = {}, edits = [];
  for (const u of found.urls) {
    if (u.set && /[\s,]/.test(u.url.trim())) throw no("comes in several sizes at once (srcset)");
    const bytes = await load(address(u.url)).catch((e) => {
      if (e instanceof Leave && !e.later) throw no(`could not be read (${e.message})`);
      throw new Leave(`the picture near the top (${name}) could not be read right now (${e.message}); the next run tries again`, true);
    });
    if (bytes.toString("latin1", 0, 40).startsWith("version https://git-lfs")) throw no("is stored in Git LFS");
    const image = readImage(bytes);
    if (!image) throw no("is not a PNG, JPEG, WebP, GIF or SVG file");
    if (image.moves) throw no("is animated and would stop moving inside another picture");
    if (bytes.length > LIMIT) throw no(`weighs ${(bytes.length / 1048576).toFixed(1)} MB. The dressed copy has to carry it inside, and the limit is 1 MB`);
    const shown = shownWidth(found.img, image);
    if (shown < 300) throw no(`is only ${Math.round(shown)} pixels wide on the page`);
    if (image.width / image.height < 0.8 || image.width / image.height > 9) throw no("has a shape that leaves no room for a garland");
    const make = (theme, quiet) => {
      const svg = dressPicture({ look, holiday, theme, still: quiet, image, bytes, shown, year });
      const file = `header-${holiday}-${createHash("sha256").update(svg).digest("hex").slice(0, 10)}-${theme}${quiet && !still ? "-calm" : ""}.svg`;
      files[file] = svg;
      return base + file;
    };
    const theme = /dark/i.test(u.media) ? "dark" : "light";
    edits.push({ at: u.at, cut: u.url.length, put: `${make(theme, still)}#was=${encode(u.url)}` });
    if (found.kind === "picture") {
      if (!still && !u.media.includes(",")) edits.push({ at: u.tag, cut: 0, put: `${QUIET}<source media="${u.media ? `${u.media} and ` : ""}${reduced}" srcset="${make(theme, true)}">` });
    } else {
      const sources = still
        ? `<source media="${dark}" srcset="${make("dark", true)}">`
        : `<source media="${dark} and ${reduced}" srcset="${make("dark", true)}"><source media="${reduced}" srcset="${make("light", true)}"><source media="${dark}" srcset="${make("dark", false)}">`;
      edits.push({ at: found.start, cut: 0, put: `<picture>${ownLine(text, found) ? lineEnding(text) : ""}${MARK}${sources}` }, { at: found.end, cut: 0, put: CLOSE });
    }
  }
  const out = edits.sort((a, b) => b.at - a.at || b.cut - a.cut).reduce((s, e) => s.slice(0, e.at) + e.put + s.slice(e.at + e.cut), text);
  if (undressHeader(out) !== text) throw no("could not be put back exactly in a dry run");
  return { text: out, files };
}

/** A tag alone on its line starts an HTML block. The wrapper has to start one too, or Markdown adds a paragraph. */
const ownLine = (text, { start, end, kind }) => kind === "img" && /(?:^|\n) {0,3}$/.test(text.slice(0, start)) && /^[ \t]*(?:\r?\n|$)/.test(text.slice(end));

/** Turn an address from a README into a path in the repository, or null for a web address. */
export function repoPath(url, file) {
  if (/^[a-z][a-z+.-]*:|^\/\//i.test(url)) return null;
  let clean = url.replace(/[?#].*$/, "");
  try { clean = decodeURIComponent(clean); } catch {} // a "%" that is part of the name
  return clean.startsWith("/") ? path.posix.normalize(clean.slice(1)) : path.posix.normalize(path.posix.join(path.posix.dirname(file), clean));
}
