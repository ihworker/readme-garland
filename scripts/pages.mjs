// Builds the pictures for the one-line version: the right ones for today, under addresses that never change.
//   node scripts/pages.mjs folder [--date YYYY-MM-DD]
//
//   /evergreen/en/top.svg            Christmas and New Year; blank for the rest of the year
//   /all/evergreen/en/top.svg        every holiday
//   ...top-dark.svg, top-calm.svg, top-dark-calm.svg, the same with top-narrow, and bottom instead of top
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { holidayOn, parse, today } from "../src/calendar.mjs";
import { LANGUAGES, LOOKS, rules, settings } from "../src/garland.mjs";
import { HOME, lookFor, strips } from "../src/looks.mjs";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { date: { type: "string" } } });
const out = positionals[0] ?? "_site", date = values.date || today("UTC");
parse(date);

const BLANK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 1" width="880" height="1"></svg>\n';
let files = 0, bytes = 0;
const put = (name, text) => { const to = path.join(out, name); mkdirSync(path.dirname(to), { recursive: true }); writeFileSync(to, text); files++; bytes += text.length; };
const names = ["top", "bottom"].flatMap((part) => ["", "-narrow"].flatMap((n) => ["", "-dark"].flatMap((d) => ["", "-calm"].map((c) => `${part}${n}${d}${c}.svg`))));

for (const [prefix, holidays] of [["", ""], ["all/", "all"]])
  for (const look of Object.values(LOOKS).filter((l) => l.holidays.christmas))
    for (const language of Object.values(LANGUAGES)) {
      const options = settings({ holidays, look: look.id }), holiday = holidayOn(date, rules(options, language)), folder = `${prefix}${look.id}/${language.id}/`;
      if (!holiday) { names.forEach((n) => put(folder + n, BLANK)); continue; }
      const set = strips({ look: lookFor(holiday.id, [look.id], LOOKS), holiday: holiday.id, language: language.id, year: +holiday.day.slice(0, 4), still: false });
      for (const [name, svg] of Object.entries(set)) {
        const [, part, narrow, theme, quiet] = /-(top|bottom)-(narrow-)?(light|dark)(-calm)?\.svg$/.exec(name.replace(`-top-${language.id.toLowerCase()}-`, "-top-"));
        put(`${folder}${part}${narrow ? "-narrow" : ""}${theme === "dark" ? "-dark" : ""}${quiet ?? ""}.svg`, svg);
      }
    }
put("index.html", `<!doctype html><meta charset="utf-8"><title>README garland</title><meta http-equiv="refresh" content="0; url=${HOME}"><a href="${HOME}">README garland</a>\n`);
put(".nojekyll", "");
console.log(`${date}: ${files} files, ${(bytes / 1048576).toFixed(1)} MB in ${out}`);
