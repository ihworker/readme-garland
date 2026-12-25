// Puts two strips around a README and takes them out again, byte for byte.
//
// Everything here works on "binary" strings, one character per byte. That way no encoding,
// line ending or stray byte of the owner's file can change on the way through.
import { Leave } from "./errors.mjs";

const NOTE = "added for the holiday, goes away by itself; write outside these marks";
const TOP = [`<!-- readme-garland:top (${NOTE}) -->`, "<!-- readme-garland:/top -->"];
const BOTTOM_END = "<!-- readme-garland:/bottom -->";
const bottomStart = (pad, eol) => `<!-- readme-garland:bottom pad=${pad} eol=${eol} (${NOTE}) -->`;

const TOP_START_RE = /<!-- readme-garland:top\b[^>]*-->/g;
const BOTTOM_START_RE = /<!-- readme-garland:bottom\b(?: pad=(\d) eol=(\d) )?[^>]*-->/g;

export const toBinary = (text) => Buffer.from(text, "utf8").toString("latin1");

/** The line ending the file mostly uses. */
export function lineEnding(text) {
  const crlf = text.split("\r\n").length - 1;
  const lf = text.split("\n").length - 1 - crlf;
  return crlf > lf ? "\r\n" : "\n";
}

/** Front matter is only what reads like YAML. Otherwise "---" is a line across the page. */
const YAML_LINE = /^(?:[ \t]*|[ \t]+\S.*|#.*|- .*|[\]}],?[ \t]*|["']?[\w$.@\/\x80-\xff-][^:]*:(?:[ \t].*)?)$/;

/**
 * Where the top strip goes. A byte order mark, front matter and leading comments keep their
 * place at the very start: other tools look for them there.
 */
export function topOffset(text) {
  let at = text.startsWith("\xef\xbb\xbf") ? 3 : 0;
  const front = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text.slice(at));
  if (front && front[1].split(/\r?\n/).every((line) => YAML_LINE.test(line))) at += front[0].length;
  for (;;) {
    const lead = /^(?:[ \t]*\r?\n)*<!--/.exec(text.slice(at));
    if (!lead) return at;
    const end = text.indexOf("-->", at + lead[0].length - 2);
    const rest = end < 0 ? null : /^[ \t]*\r?\n/.exec(text.slice(end + 3));
    if (!rest) return at;
    at = end + 3 + rest[0].length;
  }
}

/** Walk through the lines once: where the closed code blocks are, and what is still open at the end. */
function scan(text) {
  const blocks = [];
  let fence = null, html = null, at = 0;
  for (const raw of text.split("\n")) {
    const start = at, line = raw.replace(/\r$/, "");
    at += raw.length + 1;
    if (html) {
      if (html.end.test(line)) html = null;
      continue;
    }
    if (fence) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (close && close[1][0] === fence.mark[0] && close[1].length >= fence.mark.length) { blocks.push([fence.from, at]); fence = null; }
      continue;
    }
    const open = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (open && !(open[1][0] === "`" && open[2].includes("`"))) {
      fence = { mark: open[1], from: start };
      continue;
    }
    const raws = /^ {0,3}<(pre|script|style|textarea)(?=[\s>]|$)/i.exec(line);
    if (raws) {
      const end = /<\/(?:pre|script|style|textarea)>/i;
      if (!end.test(line)) html = { end, what: `a <${raws[1].toLowerCase()}> tag` };
    } else if (/^ {0,3}<!--/.test(line) && !/<!--[\s\S]*-->/.test(line)) {
      html = { end: /-->/, what: "an HTML comment" };
    }
  }
  return { blocks, fence, html };
}

/**
 * Is the end of the file open, so that anything added there would be swallowed?
 * Returns a reason, or null when the end is safe.
 */
export function openEnd(text) {
  const { fence, html } = scan(text);
  if (fence) return "a code block at the end of the file is never closed";
  if (html) return `${html.what} at the end of the file is never closed`;
  return null;
}

export const blank = (text) => text.replace(/[^\r\n]/g, " ");

/** The text with code blanked out and every offset kept. Our marks quoted in code are somebody's example, not ours. */
export function withoutCode(text) {
  if (!/[`~]/.test(text)) return text;
  let out = "", at = 0;
  const inline = (part) => part.replace(/(?<!`)(`+)(?!`)[^\n]*?[^`\n]\1(?!`)/g, blank);
  for (const [from, to] of scan(text).blocks) {
    out += inline(text.slice(at, from)) + blank(text.slice(from, to));
    at = to;
  }
  return out + inline(text.slice(at));
}

/** Check that a README can be dressed at all. Throws Leave with the reason when it cannot. */
export function inspect(text) {
  if (/^(?:\xff\xfe|\xfe\xff)/.test(text) || text.includes("\0")) throw new Leave("the file is not UTF-8 text");
  if (!text.slice(topOffset(text)).trim()) throw new Leave("the file is empty, there is nothing to dress");
  const open = openEnd(text);
  if (open) throw new Leave(`${open}, so a strip there would show up as text`);
}

/** Add the strips. `top` and `bottom` are single lines of HTML. */
export function dress(text, { top, bottom }) {
  inspect(text);
  const nl = lineEnding(text);
  const at = topOffset(text);
  const ended = /\n$/.test(text);
  const pad = ended ? 1 : 2;
  return (
    text.slice(0, at) + TOP[0] + nl + top + nl + TOP[1] + nl + nl +
    text.slice(at) + nl.repeat(pad) + bottomStart(pad, ended ? 1 : 0) + nl + bottom + nl + BOTTOM_END + (ended ? nl : "")
  );
}

/**
 * Every mark of ours that is not part of an example in code. We write each mark on a line of its
 * own, so when exactly one stands like that, others are only mentioned in the text.
 */
function marks(text) {
  if (!text.includes("readme-garland:")) return { top: [[], []], bottom: [[], []] };
  const plain = withoutCode(text);
  const real = (re) => {
    const found = [...plain.matchAll(re)].filter((m) => !/^(?: {4}| {0,3}\t)/.test(plain.slice(plain.lastIndexOf("\n", m.index) + 1, m.index)));
    const alone = found.filter((m) => (m.index === 0 || plain[m.index - 1] === "\n") && /^(?:\r?\n|$)/.test(plain.slice(m.index + m[0].length, m.index + m[0].length + 2)));
    return alone.length === 1 ? alone : found;
  };
  return { top: [real(TOP_START_RE), real(new RegExp(TOP[1], "g"))], bottom: [real(BOTTOM_START_RE), real(new RegExp(BOTTOM_END, "g"))] };
}

export const isDressed = (text) => Object.values(marks(text)).flat(2).length > 0;

/** What somebody wrote between our marks, if anything. */
function strangers(inside) {
  const rest = inside.replace(/<p align="center">(?:(?!<\/p>)[\s\S])*?readme-garland(?:(?!<\/p>)[\s\S])*<\/p>/, "");
  return (/readme-garland/.test(rest) || rest === inside ? rest.replace(/<(?:source|img|a)\b[^>]*readme-garland[^>]*>|<\/?(?:p|picture)(?: align="center")?>|<\/a>/gi, "") : rest)
    .replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "");
}

/** Remove up to `count` line endings of exactly the kind we wrote. A lone "\r" next to ours belongs to the owner. */
function trimStart(text, nl, count) {
  while (count-- > 0 && text.startsWith(nl)) text = text.slice(nl.length);
  return text;
}
function trimEnd(text, nl, count) {
  while (count-- > 0 && text.endsWith(nl)) text = text.slice(0, -nl.length);
  return text;
}

/** Take the strips out. Text the owner wrote anywhere else stays exactly as it is. */
export function undress(text) {
  let out = text;
  for (const part of ["top", "bottom"]) {
    const [starts, ends] = marks(out)[part];
    if (!starts.length && !ends.length) continue;
    const mark = starts[0], end = ends[0]?.[0];
    if (starts.length !== 1 || ends.length !== 1 || ends[0].index < mark.index || (part === "bottom" && mark[1] === undefined))
      throw new Leave(`the readme-garland marks around the ${part} strip are damaged; delete that strip by hand and the next run will carry on`);
    const from = mark.index, open = from + mark[0].length, close = ends[0].index;
    // The line ending after our own mark is the one in use now, even if an editor converted the file.
    const nl = out.startsWith("\r\n", open) ? "\r\n" : "\n";
    const before = out.slice(0, from), after = out.slice(close + end.length);
    const kept = strangers(out.slice(open, close));
    if (kept) out = before + kept + after;
    else if (part === "top") out = before + trimStart(after, nl, 2);
    else out = trimEnd(before, nl, Number(mark[1])) + trimStart(after, nl, Number(mark[2]));
  }
  return out;
}
