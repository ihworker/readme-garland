// Decides what the repository should look like on a given day and returns the difference.
//
// Every run starts from the README as it would be without us, then dresses it if there is a
// holiday. Nothing depends on what earlier runs did, so a missed day or a changed setting is fine.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dress, isDressed, toBinary, undress, withoutCode } from "./block.mjs";
import { holidayOn, loadHolidays, longestQuiet, nextChange, rulesFor } from "./calendar.mjs";
import { Leave } from "./errors.mjs";
import { dressHeader, hasDressedHeader, pictureInside, repoPath, undressHeader, wornHeader } from "./header.mjs";
import { isMainReadme, linkedReadmes, loadLanguages, matchLanguage, tagOf } from "./languages.mjs";
import { FOLDER, loadLooks, lookFor, stripHtml, strips } from "./looks.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const HOLIDAYS = loadHolidays(path.join(ROOT, "holidays"));
export const LANGUAGES = loadLanguages(path.join(ROOT, "locales"));
export const LOOKS = loadLooks(path.join(ROOT, "themes"), path.join(ROOT, "lettering"));

const ASSETS = `.github/${FOLDER}`;
const MANIFEST = `${ASSETS}/manifest.json`;

const MARKDOWN = /\.(?:md|markdown)$/i;
/** A path inside the repository, or null when it leads out of it. */
const within = (file) => { const clean = path.posix.normalize(String(file)).replace(/^\/+/, ""); return clean.startsWith("..") ? null : clean; };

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
  const files = words(input.files).map((f) => {
    if (!within(f)) throw new Error(`files: "${f}" is outside of this repository.`);
    if (!MARKDOWN.test(f)) throw new Error(`files: "${f}" is not a Markdown file (.md or .markdown), and only those can be dressed.`);
    return within(f);
  });
  return {
    holidays: [...new Set(holidays)], look, language, files,
    mode: choice("mode", input.mode || "strips", ["strips", "header"]),
    motion: choice("motion", input.motion || "auto", ["auto", "off"]),
    calendar: choice("calendar", input.calendar || "auto", ["auto", "western", "orthodox"]),
    link: choice("link", String(input.link || "true"), ["true", "false"]) === "true",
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
    for (const f of options.files) add(f, { named: true });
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

/**
 * What the last run left behind. The list is only a file in the repository: anybody can edit it or
 * leave a merge conflict in it. So only our own kind of names count, and when it cannot be read,
 * the folder itself says which pictures are ours.
 */
async function lastRun(repo) {
  const bytes = await repo.read(MANIFEST);
  if (!bytes) return { readmes: [], files: [], listed: false };
  const names = (list) => (Array.isArray(list) ? list.filter((x) => typeof x === "string") : []);
  try {
    const { readmes, files } = JSON.parse(bytes.toString("utf8"));
    return { readmes: names(readmes).filter((f) => MARKDOWN.test(f) && within(f) === f), files: names(files).filter((f) => /^[a-z0-9-]+\.svg$/.test(f)), listed: true };
  } catch {
    const ours = new RegExp(`^(?:header-)?(?:${Object.keys(HOLIDAYS).join("|")})-[a-z0-9-]*(?:light|dark)(?:-calm)?\\.svg$`);
    return { readmes: [], files: (await repo.list(ASSETS)).filter((e) => e.type === "file" && ours.test(e.name)).map((e) => e.name), listed: true };
  }
}

async function dressOne(file, now, clean, { repo, options, holiday, language, base }) {
  const look = lookFor(holiday.id, options.look, LOOKS), still = options.motion === "off";
  const year = +holiday.day.slice(0, 4);
  if (options.mode === "header") {
    const load = async (url) => {
      const inside = repoPath(url, file);
      if (inside === null) {
        // Some outside pictures are drawn anew on every visit. The copy we took stays for the whole holiday.
        const worn = wornHeader(now, url, holiday.id), copy = worn && (await repo.read(`${ASSETS}/${worn}`));
        return (copy && pictureInside(copy.toString("latin1"))) || repo.fetch(url);
      }
      const bytes = inside.startsWith("..") ? null : await repo.read(inside);
      if (!bytes) throw new Leave("there is no such file");
      return bytes;
    };
    return dressHeader(clean, { look, holiday: holiday.id, year, still, base, load });
  }
  const shared = { holiday: holiday.id, language: language.id, still, base, link: options.link };
  return {
    text: dress(clean, {
      top: toBinary(stripHtml({ ...shared, part: "top", alt: language.greetings[holiday.id].replaceAll("\u200b", "") })),
      bottom: toBinary(stripHtml({ ...shared, part: "bottom", alt: options.link ? "README garland" : "" })),
    }),
    files: strips({ look, holiday: holiday.id, language: language.id, year, still }),
  };
}

/** Those of our pictures that a file shows. Examples in code do not count. */
const pointsTo = (text, files) => (files.length ? [...new Set([...withoutCode(text).matchAll(/readme-garland\/([a-z0-9-]+\.svg)/g)].map((m) => m[1]))].filter((name) => files.includes(name)) : []);

/**
 * @param repo what to read from: list(dir), read(path), fetch(url)
 * @param options the result of settings()
 * @param date YYYY-MM-DD, or null to take every decoration down
 * @param verify optional second opinion, called with the clean and the dressed text; returns a reason or null
 */
export async function plan(repo, options, date, verify = async () => null) {
  const { list, notes: report } = await targets(repo, options);
  const old = await lastRun(repo);
  for (const f of old.readmes) if (!list.some((t) => t.file === f)) list.push({ file: f, retired: true });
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
    // The file name knows best. The setting is for files that do not say, like a README.md in Chinese.
    const language = matchLanguage(tagOf(file) ?? "", LANGUAGES) ?? options.language ?? LANGUAGES.en;
    const holiday = date && !target.retired ? holidayOn(date, rules(options, language)) : null;
    if (target.main || !holidayToday) holidayToday = holiday ?? holidayToday;
    const wore = isDressed(now) || hasDressedHeader(now);
    let clean, next, status, why, stuck = false;
    try {
      const bare = undress(undressHeader(now));
      if (pointsTo(bare, old.files).length) throw new Leave("it still shows holiday pictures, but the readme-garland marks around them are gone; delete those pictures from the file by hand and the next run will carry on");
      next = clean = bare;
      status = wore ? "undressed" : "nothing to do";
      if (holiday) {
        const base = path.posix.relative(path.posix.dirname(file), ASSETS) + "/";
        const result = await dressOne(file, now, clean, { repo, options, holiday, language, base });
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
      stuck = clean === undefined && !holiday; // decorations that should be down and cannot be taken down
    }
    // Pictures a file still points to must stay, whatever the reason it was left alone.
    if (status === "left alone") for (const name of pointsTo(next, old.files)) { kept.add(name); if (!dressed.includes(file)) dressed.push(file); }
    if (next !== now) changes.set(file, Buffer.from(next, "latin1"));
    report.push({ file, status, why, ...(stuck && { stuck }) });
  }

  const files = [...new Set([...Object.keys(assets), ...kept])].sort();
  if (files.length) assets["manifest.json"] = `${JSON.stringify({ about: "Holiday pictures from readme-garland. They go away after the holiday.", readmes: dressed, files }, null, 2)}\n`;
  for (const [name, svg] of Object.entries(assets)) {
    const after = Buffer.from(svg, "utf8");
    if (!(await repo.same(`${ASSETS}/${name}`, after))) changes.set(`${ASSETS}/${name}`, after);
  }
  for (const name of [...old.files, ...(old.listed ? ["manifest.json"] : [])]) if (!(name in assets) && !kept.has(name)) changes.set(`${ASSETS}/${name}`, null);
  return { changes, report, holiday: holidayToday };
}

/** Dates worth telling the owner about, taken from the main language. */
export function outlook(options, date, language = options.language ?? LANGUAGES.en) {
  const r = rules(options, language);
  return { next: nextChange(date, r), quiet: longestQuiet(date, r) };
}
