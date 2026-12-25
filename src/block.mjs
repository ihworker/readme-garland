// Puts two strips around a README and takes them out again, byte for byte.
//
// Everything here works on "binary" strings, one character per byte. That way no encoding,
// line ending or stray byte of the owner's file can change on the way through.
import { Leave } from "./errors.mjs";

const NOTE = "added for the holiday, goes away by itself; write outside these marks";
const TOP = [`<!-- readme-garland:top (${NOTE}) -->`, "<!-- readme-garland:/top -->"];
const BOTTOM_END = "<!-- readme-garland:/bottom -->";
const bottomStart = (pad, eol) => `<!-- readme-garland:bottom pad=${pad} eol=${eol} (${NOTE}) -->`;

const TOP_START_RE = /<!-- readme-garland:top [^>]*-->/g;
const BOTTOM_START_RE = /<!-- readme-garland:bottom pad=(\d) eol=(\d) [^>]*-->/g;

export const toBinary = (text) => Buffer.from(text, "utf8").toString("latin1");

/** The line ending the file mostly uses. */
export function lineEnding(text) {
  const crlf = text.split("\r\n").length - 1;
  const lf = text.split("\n").length - 1 - crlf;
  return crlf > lf ? "\r\n" : "\n";
}

/**
 * Where the top strip goes. A byte order mark, front matter and leading comments keep their
 * place at the very start: other tools look for them there.
 */
export function topOffset(text) {
  let at = text.startsWith("\xef\xbb\xbf") ? 3 : 0;
  const front = /^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/.exec(text.slice(at));
  if (front) at += front[0].length;
  for (;;) {
    const comment = /^(?:[ \t]*\r?\n)*<!--[\s\S]*?-->[ \t]*\r?\n/.exec(text.slice(at));
    if (!comment) return at;
    at += comment[0].length;
  }
}

/**
 * Is the end of the file open, so that anything added there would be swallowed?
 * Returns a reason, or null when the end is safe.
 */
export function openEnd(text) {
  let fence = null;
  let html = null;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\r$/, "");
    if (html) {
      if (html.end.test(line)) html = null;
      continue;
    }
    if (fence) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null;
      continue;
    }
    const open = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (open && !(open[1][0] === "`" && open[2].includes("`"))) {
      fence = open[1];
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
  if (fence) return "a code block at the end of the file is never closed";
  if (html) return `${html.what} at the end of the file is never closed`;
  return null;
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

export const isDressed = (text) => text.includes("<!-- readme-garland:top ") || text.includes("<!-- readme-garland:bottom ") || text.includes(TOP[1]) || text.includes(BOTTOM_END);

/** What somebody wrote between our marks, if anything. */
function strangers(inside) {
  return inside
    .replace(/<(?:source|img|a)\b[^>]*readme-garland[^>]*>|<\/?(?:p|picture)(?: align="center")?>|<\/a>/gi, "")
    .trim();
}

function one(text, re, end, name) {
  const starts = [...text.matchAll(re)];
  const ends = text.split(end).length - 1;
  if (!starts.length && !ends) return null;
  if (starts.length !== 1 || ends !== 1 || text.indexOf(end) < starts[0].index)
    throw new Leave(`the readme-garland marks around the ${name} strip are damaged; delete that strip by hand and the next run will carry on`);
  return starts[0];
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
    const end = part === "top" ? TOP[1] : BOTTOM_END;
    const mark = one(out, part === "top" ? TOP_START_RE : BOTTOM_START_RE, end, part);
    if (!mark) continue;
    const from = mark.index, open = from + mark[0].length, close = out.indexOf(end);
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
