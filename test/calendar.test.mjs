import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { easter, holidayOn, longestQuiet, nextChange, parse, rulesFor, show, today, windows } from "../src/calendar.mjs";
import { HOLIDAYS, LANGUAGES, rules, settings } from "../src/garland.mjs";

const on = (iso, input = {}, language = LANGUAGES.en) => holidayOn(iso, rules(settings(input), language))?.id ?? null;

test("western winter", () => {
  assert.equal(on("2026-12-14"), null);
  assert.equal(on("2026-12-15"), "christmas");
  assert.equal(on("2026-12-26"), "christmas");
  assert.equal(on("2026-12-27"), "new-year");
  assert.equal(on("2027-01-06"), "new-year");
  assert.equal(on("2027-01-07"), null);
});

test("Christmas on January 7 where the language calls for it", () => {
  const ru = LANGUAGES.ru;
  assert.equal(on("2026-12-25", {}, ru), "new-year");
  assert.equal(on("2027-01-03", {}, ru), "new-year");
  assert.equal(on("2027-01-04", {}, ru), "christmas");
  assert.equal(on("2027-01-08", {}, ru), "christmas");
  assert.equal(on("2027-01-09", {}, ru), null);
  assert.equal(on("2026-12-25", { calendar: "western" }, ru), "christmas");
  assert.equal(on("2027-01-07", { calendar: "orthodox" }), "christmas");
});

test("only winter holidays are on unless asked", () => {
  assert.deepEqual(settings().holidays, ["christmas", "new-year"]);
  assert.equal(on("2026-10-31"), null);
  assert.equal(on("2026-10-31", { holidays: "halloween" }), "halloween");
});

test("Easter, both calendars", () => {
  const western = { 2024: "2024-03-31", 2025: "2025-04-20", 2026: "2026-04-05", 2027: "2027-03-28", 2028: "2028-04-16", 2038: "2038-04-25" };
  const orthodox = { 2024: "2024-05-05", 2025: "2025-04-20", 2026: "2026-04-12", 2027: "2027-05-02", 2028: "2028-04-16", 2029: "2029-04-08" };
  for (const [y, d] of Object.entries(western)) assert.equal(show(easter(+y, false)), d);
  for (const [y, d] of Object.entries(orthodox)) assert.equal(show(easter(+y, true)), d);
});

test("Lunar New Year follows the moon, seen from Beijing", () => {
  const days = (y) => windows(HOLIDAYS["lunar-new-year"], `${y}-02-01`).map((w) => w.day);
  for (const d of ["2026-02-17", "2027-02-06", "2028-01-26", "2029-02-13", "2030-02-03", "2034-02-19"]) assert.ok(days(+d.slice(0, 4)).includes(d), d);
  assert.equal(HOLIDAYS["lunar-new-year"].dates.length, 36);
});

test("a country can move a holiday: Dia dos Namorados is in June", () => {
  assert.equal(on("2027-06-12", { holidays: "valentines" }, LANGUAGES["pt-BR"]), "valentines");
  assert.equal(on("2027-02-14", { holidays: "valentines" }, LANGUAGES["pt-BR"]), null);
  assert.equal(on("2027-02-14", { holidays: "valentines" }, LANGUAGES.fr), "valentines");
});

test("the closer day wins when two holidays overlap", () => {
  const rule = (id, date, before, after) => ({ id, date, before, after });
  const r = rulesFor([rule("a", "03-10", 5, 5), rule("b", "03-14", 5, 5)], "western", null);
  assert.equal(holidayOn("2027-03-11", r).id, "a");
  assert.equal(holidayOn("2027-03-12", r).id, "b"); // a tie goes to the one still ahead
});

test("what comes next, and the longest quiet stretch", () => {
  const r = rules(settings(), LANGUAGES.en);
  assert.deepEqual(nextChange("2026-12-20", r), { date: "2026-12-27", holiday: "new-year" });
  assert.deepEqual(nextChange("2027-01-07", r), { date: "2027-12-15", holiday: "christmas" });
  assert.equal(longestQuiet("2026-12-25", r).days, 343);
});

test("the owner's time zone decides which day it is", () => {
  const moment = new Date("2026-12-14T20:00:00Z");
  assert.equal(today("UTC", moment), "2026-12-14");
  assert.equal(today("Asia/Tokyo", moment), "2026-12-15");
  assert.equal(today("America/Los_Angeles", moment), "2026-12-14");
  assert.throws(() => today("Berlin"), /Europe\/Berlin/);
});

test("mistakes in the settings are explained", () => {
  assert.throws(() => parse("25.12.2026"), /YYYY-MM-DD/);
  assert.throws(() => parse("2026-02-30"), /YYYY-MM-DD/);
  assert.throws(() => settings({ holidays: "xmas" }), /holidays: "xmas" is not one of .*christmas/);
  assert.throws(() => settings({ look: "neon" }), /look: "neon" is not one of/);
  assert.throws(() => settings({ mode: "both" }), /strips, header/);
  assert.throws(() => settings({ language: "xx" }), /language: "xx"/);
});

test("moving dates agree with independent calendars from 2025 to 2060", () => {
  const known = JSON.parse(readFileSync(new URL("./fixtures/dates.json", import.meta.url), "utf8"));
  for (const d of known.western) assert.equal(show(easter(+d.slice(0, 4), false)), d);
  for (const d of known.orthodox) assert.equal(show(easter(+d.slice(0, 4), true)), d);
  assert.deepEqual(HOLIDAYS["lunar-new-year"].dates, known.lunar);
});

test("lists of dates reach at least five years ahead", () => {
  for (const h of Object.values(HOLIDAYS)) if (h.dates) assert.ok(+h.dates.at(-1).slice(0, 4) >= new Date().getUTCFullYear() + 5, `holidays/${h.id}.json is running out of dates`);
});
