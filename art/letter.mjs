// Turns the greetings in locales/ into outlines, one small file per look and language in lettering/.
// Fonts are downloaded once, checked against art/fonts.json and never shipped.
// Usage: node art/letter.mjs [look ...]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { missing, n, outline } from "./lib.mjs";
import { raster, stitches } from "./stitch.mjs";

const root = path.join(import.meta.dirname, ".."), cache = path.join(import.meta.dirname, ".cache");
const json = (f) => JSON.parse(readFileSync(f, "utf8"));
const library = json(path.join(import.meta.dirname, "fonts.json"));

async function font(id) {
  const entry = library.fonts[id], file = path.join(cache, `${id}.ttf`);
  if (!entry) throw new Error(`Font "${id}" is not listed in art/fonts.json.`);
  if (!existsSync(file)) {
    const answer = await fetch(library.source + entry.file.split("/").map(encodeURIComponent).join("/"));
    if (!answer.ok) throw new Error(`Could not download ${entry.file}: ${answer.status}`);
    mkdirSync(cache, { recursive: true });
    writeFileSync(file, Buffer.from(await answer.arrayBuffer()));
  }
  if (!entry.checked) {
    if (createHash("sha256").update(readFileSync(file)).digest("hex") !== entry.sha256) throw new Error(`${file} does not match its checksum in art/fonts.json. Delete it and try again.`);
    entry.checked = true;
  }
  return { file, variations: entry.axes, pixel: entry.pixel };
}

/** The writing system decides the font. Chinese and Japanese share characters, so the language decides there. */
function script(text, language) {
  if (/\p{Script=Arabic}/u.test(text)) return "Arabic";
  if (/\p{Script=Hangul}/u.test(text)) return "Korean";
  if (/\p{Script=Hiragana}|\p{Script=Katakana}/u.test(text) || language === "ja") return "Japanese";
  if (/\p{Script=Han}/u.test(text)) return language === "zh-TW" ? "Hant" : "Hans";
  if (/\p{Script=Cyrillic}/u.test(text)) return "Cyrillic";
  return "Latin";
}

async function pick(text, language, fonts) {
  const kind = script(text, language);
  for (const id of fonts[kind] ?? []) {
    const f = await font(id);
    if (!missing(text, f.file)) return { ...f, kind };
  }
  throw new Error(`No font in this look has every letter of "${text}" (${language}, ${kind}).`);
}

function words(text, f, look, place) {
  text = text.replaceAll("\u200b", "");
  let size = place.size * (look.scale?.[f.kind] ?? 1);
  const width = (o) => o.box[2] - o.box[0];
  let o = outline(text, f.file, size, { variations: f.variations });
  if (width(o) > place.max) o = outline(text, f.file, (size *= place.max / width(o)), { variations: f.variations });
  // Shrunk lettering keeps its middle where full-size lettering has it.
  const y = place.y - ((place.size - Math.min(size, place.size)) * 0.34);
  const x = place.x - (o.box[0] + o.box[2]) / 2;
  const placed = outline(text, f.file, size, { variations: f.variations, x, y });
  const out = { greeting: placed.d };
  const hang = place.threads ?? look.threads;
  if (hang) {
    const points = [...placed.d.matchAll(/(-?[\d.]+) (-?[\d.]+)(?=[MLQCZ]|$)/g)].map((m) => [+m[1], +m[2]]), w = width(placed);
    out.threads = hang.at.map((k) => {
      const goal = placed.box[0] + w * k;
      const near = points.filter((p) => Math.abs(p[0] - goal) < w * 0.06).sort((a, b) => a[1] - b[1])[0];
      return near ? `M${n(near[0])} ${hang.from}V${n(near[1] + 1)}` : "";
    }).join("");
  }
  return out;
}

/** Every way to spread a text over at most `most` lines. A zero-width space marks a break inside a word. */
function layouts(text, most) {
  const parts = text.split(/(?<= )|(?<=\u200b)/), out = [[text]];
  if (most > 1) for (let i = 1; i < parts.length; i++) out.push([parts.slice(0, i).join(""), parts.slice(i).join("")]);
  return out.map((lines) => lines.map((l) => l.replaceAll("\u200b", "").trim()));
}

/** Count the words out in stitches, as large as the banner allows. Pixel fonts only work at whole multiples of their grid. */
function knitted(text, f, place) {
  const [first, last] = place.zone, room = place.cols - 2 * place.pad, high = last - first + 1, gap = 3;
  let best = null;
  for (const lines of layouts(text, place.lines)) {
    const sizes = f.pixel ? [2, 1].map((k) => f.pixel * k) : Array.from({ length: 24 }, (_, i) => 20 - i * 0.5);
    for (const size of sizes) {
      const maps = lines.map((l) => raster(l, f.file, size, f.variations));
      const up = -maps[0].top, step = maps[1] ? -maps[1].top + gap : 0, down = Math.max(0, maps.at(-1).h + maps.at(-1).top);
      if (maps.some((m) => m.w > room) || up + step + Math.min(down, 2) > high) continue;
      const widest = Math.max(...maps.map((m) => m.w));
      if (!best || size > best.size || (size === best.size && widest < best.widest)) best = { maps, size, up, step, widest };
      break;
    }
  }
  if (!best) throw new Error(`"${text}" does not fit on the banner.`);
  const tall = best.up + best.step, base = first + Math.round((high - tall) / 2) + best.up;
  return { greeting: best.maps.map((m, i) => stitches(m, place.stitch, Math.round((place.cols - m.w) / 2), base + i * best.step + m.top)).join("") };
}

const looks = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(path.join(root, "themes"));
const locales = readdirSync(path.join(root, "locales")).filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), json(path.join(root, "locales", f))]);
for (const id of looks) {
  const theme = json(path.join(root, "themes", id, "theme.json")), look = theme.lettering, dir = path.join(root, "lettering", id);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const [language, locale] of locales) {
    const out = {};
    for (const holiday of Object.keys(theme.holidays)) {
      const text = locale.greetings[holiday];
      if (!text) throw new Error(`locales/${language}.json has no greeting for ${holiday}.`);
      const f = await pick(text, language, look.fonts), own = look[holiday] ?? {};
      out[holiday] = Object.fromEntries(["wide", "narrow"].map((w) => {
        const place = { ...look[w], ...(own[w] ?? {}) };
        return [w, look.kind === "stitches" ? knitted(text, f, place) : words(text, f, look, place)];
      }));
    }
    writeFileSync(path.join(dir, `${language}.json`), `${JSON.stringify(out)}\n`);
  }
  if (look.digits) {
    const f = await font(look.digits.font), set = {};
    for (const w of ["wide", "narrow"])
      set[w] = Object.fromEntries([..."0123456789"].map((d) => {
        if (look.kind === "stitches") {
          const map = raster(d, f.file, f.pixel, f.variations);
          return [d, stitches(map, look[w].stitch, Math.round((look.digits.cols - map.w) / 2), look.digits.rows - map.h)];
        }
        const o = outline(d, f.file, look.digits.size, { variations: f.variations });
        return [d, outline(d, f.file, look.digits.size, { variations: f.variations, x: -(o.box[0] + o.box[2]) / 2 }).d];
      }));
    writeFileSync(path.join(dir, "digits.json"), `${JSON.stringify(set)}\n`);
  }
  console.log(`${id}: ${locales.length} languages`);
}
