// Decides what the repository should look like on a given day and returns the difference.
//
// Every run starts from the README as it would be without us, then dresses it if there is a
// holiday. Nothing depends on what earlier runs did, so a missed day or a changed setting is fine.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dress, isDressed, toBinary, undress } from "./block.mjs";
import { holidayOn, loadHolidays, longestQuiet, nextChange, rulesFor } from "./calendar.mjs";
import { Leave } from "./errors.mjs";
import { dressHeader, hasDressedHeader, repoPath, undressHeader } from "./header.mjs";
import { isMainReadme, linkedReadmes, loadLanguages, matchLanguage, tagOf } from "./languages.mjs";
import { FOLDER, loadLooks, lookFor, stripHtml, strips } from "./looks.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const HOLIDAYS = loadHolidays(path.join(ROOT, "holidays"));
export const LANGUAGES = loadLanguages(path.join(ROOT, "locales"));
export const LOOKS = loadLooks(path.join(ROOT, "themes"), path.join(ROOT, "lettering"));

const ASSETS = `.github/${FOLDER}`;
const MANIFEST = `${ASSETS}/manifest.json`;

const words = (value) => String(value ?? "").split(/[\s,]+/).filter(Boolean);
const choice = (name, value, allowed) => {
  if (!allowed.includes(value)) throw new Error(`${name}: "${value}" is not one of ${allowed.join(", ")}.`);
  return value;
};

/** Read the settings and complain about typing mistakes in plain words. */
export function settings(input = {}) {
  const defaults = Object.values(HOLIDAYS).filter((h) => h.default).map((h) => h.id);
  const asked = words(input.holidays), holidays = asked.includes("all") ? Object.keys(HOLIDAYS) : asked.length ? asked : defaults;
  holidays.forEach((h) => choice("holidays", h, [...Object.keys(HOLIDAYS), "all"]));
  const look = words(input.look).length ? words(input.look) : ["evergreen"];
  const wide = Object.values(LOOKS).sort((a, b) => Object.keys(b.holidays).length - Object.keys(a.holidays).length || a.id.localeCompare(b.id)); // the ones worth choosing come first
  look.forEach((l) => choice("look", l, wide.map((x) => x.id)));
  const language = input.language && input.language !== "auto" ? matchLanguage(input.language, LANGUAGES) : null;
  if (input.language && input.language !== "auto" && !language) throw new Error(`language: "${input.language}" is not one of auto, ${Object.keys(LANGUAGES).join(", ")}.`);
  return {
    holidays: [...new Set(holidays)], look, language,
    mode: choice("mode", input.mode || "strips", ["strips", "header"]),
    motion: choice("motion", input.motion || "auto", ["auto", "off"]),
    calendar: choice("calendar", input.calendar || "auto", ["auto", "western", "orthodox"]),
    link: choice("link", String(input.link || "true"), ["true", "false"]) === "true",
    files: words(input.files),
  };
}

/** The dates that hold for one README. */
export function rules(options, language) {
  const calendar = options.calendar === "auto" ? language?.calendar ?? "western" : options.calendar;
  return rulesFor(options.holidays.map((h) => HOLIDAYS[h]), calendar, language);
}

/** The README GitHub shows for the repository, or the reason there is none we can use. */
async function mainReadme(repo) {
  for (const dir of [".github", "", "docs", ...(repo.name?.endsWith("/.github") ? ["profile"] : [])]) {
    const entries = await repo.list(dir);
    const hit = entries.find((e) => e.type !== "dir" && isMainReadme(e.name));
    if (hit) return hit;
    const other = entries.find((e) => e.type !== "dir" && /^readme(?:\.[a-z]+)?$/i.test(e.name));
    if (other) return { ...other, foreign: true };
  }
  return null;
}

/** Which files to look after: the main README, translations beside it and translations it links to. */
async function targets(repo, options) {
  const found = new Map(), notes = [];
  const add = (file, extra = {}) => found.has(file) || found.set(file, { file, ...extra });
  if (options.files.length) {
    for (const f of options.files) add(path.posix.normalize(f), { named: true });
    return { list: [...found.values()], notes };
  }
  const main = await mainReadme(repo);
  if (!main) return { list: [], notes: [{ file: "README.md", status: "left alone", why: "this repository has no README" }] };
  if (main.foreign) return { list: [], notes: [{ file: main.path, status: "left alone", why: "only Markdown READMEs can be dressed" }] };
  add(main.path, { main: true });
  if (main.type === "link") return { list: [...found.values()], notes };
  const beside = await repo.list(path.posix.dirname(main.path) === "." ? "" : path.posix.dirname(main.path));
  for (const e of beside) if (e.type !== "dir" && !isMainReadme(e.name) && tagOf(e.path) && matchLanguage(tagOf(e.path), LANGUAGES)) add(e.path);
  const body = await repo.read(main.path);
  if (body) for (const f of linkedReadmes(body.toString("utf8"), main.path)) if (matchLanguage(tagOf(f), LANGUAGES)) add(f, { linked: true });
  return { list: [...found.values()], notes };
}

async function dressOne(file, clean, { repo, options, holiday, language, base }) {
  const look = lookFor(holiday.id, options.look, LOOKS), still = options.motion === "off";
  const year = +holiday.day.slice(0, 4);
  if (options.mode === "header") {
    const load = async (url) => {
      const inside = repoPath(url, file);
      if (inside === null) return repo.fetch(url);
      const bytes = inside.startsWith("..") ? null : await repo.read(inside);
      if (!bytes) throw new Error("there is no such file");
      return bytes;
    };
    return dressHeader(clean, { look, holiday: holiday.id, year, still, base, load });
  }
  const shared = { holiday: holiday.id, language: language.id, still, base, link: options.link };
  return {
    text: dress(clean, {
      top: toBinary(stripHtml({ ...shared, part: "top", alt: language.greetings[holiday.id].replaceAll("\u200b", "") })),
      bottom: toBinary(stripHtml({ ...shared, part: "bottom", alt: "" })),
    }),
    files: strips({ look, holiday: holiday.id, language: language.id, year, still }),
  };
}

/**
 * @param repo what to read from: list(dir), read(path), fetch(url)
 * @param options the result of settings()
 * @param date YYYY-MM-DD, or null to take every decoration down
 * @param verify optional second opinion, called with the clean and the dressed text; returns a reason or null
 */
export async function plan(repo, options, date, verify = async () => null) {
  const { list, notes: report } = await targets(repo, options);
  const old = JSON.parse((await repo.read(MANIFEST))?.toString("utf8") ?? "{}");
  for (const f of old.readmes ?? []) if (!list.some((t) => t.file === f)) list.push({ file: f, retired: true });
  const changes = new Map(), assets = {}, dressed = [], kept = new Set();
  let holidayToday = null;

  for (const target of list) {
    const { file } = target;
    const link = await repo.link(file);
    if (link !== null) {
      report.push({ file, status: "left alone", why: `it is a link to ${link}. That file may be published elsewhere too, so say so if you want it dressed: files: ${path.posix.normalize(path.posix.join(path.posix.dirname(file), link))}` });
      continue;
    }
    const bytes = await repo.read(file);
    if (!bytes) {
      if (!target.retired && !target.linked) report.push({ file, status: "left alone", why: "there is no such file" });
      continue;
    }
    const now = bytes.toString("latin1");
    const language = options.language ?? matchLanguage(tagOf(file) ?? "en", LANGUAGES) ?? LANGUAGES.en;
    const holiday = date && !target.retired ? holidayOn(date, rules(options, language)) : null;
    if (target.main || !holidayToday) holidayToday = holiday ?? holidayToday;
    const wore = isDressed(now) || hasDressedHeader(now);
    let clean, next, status, why;
    try {
      clean = undress(undressHeader(now));
      next = clean;
      status = wore ? "undressed" : "nothing to do";
      if (holiday) {
        const base = path.posix.relative(path.posix.dirname(file), ASSETS) + "/";
        const result = await dressOne(file, clean, { repo, options, holiday, language, base });
        if (undress(undressHeader(result.text)) !== clean) throw new Leave("taking the decoration down again did not give the same bytes in a dry run");
        const doubt = result.text === now ? null : await verify(clean, result.text, file);
        if (doubt) throw new Leave(doubt);
        next = result.text;
        Object.assign(assets, result.files);
        dressed.push(file);
        status = next === now ? "already dressed" : "dressed";
        why = `${HOLIDAYS[holiday.id].name}, ${language.name}`;
      }
    } catch (error) {
      if (!(error instanceof Leave)) throw error;
      next = error.later ? now : clean ?? now;
      [status, why] = ["left alone", error.message];
    }
    // Pictures a file still points to must stay, whatever the reason it was left alone.
    if (status === "left alone") for (const [, name] of next.matchAll(/readme-garland\/([a-z0-9-]+\.svg)/g)) if (old.files?.includes(name)) { kept.add(name); if (!dressed.includes(file)) dressed.push(file); }
    if (next !== now) changes.set(file, Buffer.from(next, "latin1"));
    report.push({ file, status, why });
  }

  const files = [...new Set([...Object.keys(assets), ...kept])].sort();
  if (files.length) assets["manifest.json"] = `${JSON.stringify({ about: "Holiday pictures from readme-garland. They go away after the holiday.", readmes: dressed, files }, null, 2)}\n`;
  for (const [name, svg] of Object.entries(assets)) {
    const after = Buffer.from(svg, "utf8");
    if (!(await repo.same(`${ASSETS}/${name}`, after))) changes.set(`${ASSETS}/${name}`, after);
  }
  for (const name of [...(old.files ?? []), ...(old.files ? ["manifest.json"] : [])]) if (!(name in assets) && !kept.has(name)) changes.set(`${ASSETS}/${name}`, null);
  return { changes, report, holiday: holidayToday };
}

/** Dates worth telling the owner about, taken from the main language. */
export function outlook(options, date, language = options.language ?? LANGUAGES.en) {
  const r = rules(options, language);
  return { next: nextChange(date, r), quiet: longestQuiet(date, r) };
}
