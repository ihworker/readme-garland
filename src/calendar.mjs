// Which holiday is it today? Dates are plain YYYY-MM-DD strings, already in the owner's time zone.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const DAY = 86400000;
const stamp = (y, m, d) => Date.UTC(y, m - 1, d);
export const parse = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const t = m && stamp(+m[1], +m[2], +m[3]);
  if (!m || show(t) !== iso) throw new Error(`"${iso}" is not a date. Write it as YYYY-MM-DD, for example 2026-12-25.`);
  return t;
};
export const show = (t) => new Date(t).toISOString().slice(0, 10);

/** Today in a time zone such as "Europe/Berlin". */
export function today(timezone = "UTC", now = new Date()) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  } catch {
    throw new Error(`"${timezone}" is not a time zone name. Use one from the IANA list, for example Europe/Berlin or America/New_York.`);
  }
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Easter Sunday: Gregorian (Meeus) or Julian, both returned as Gregorian dates. */
export function easter(year, orthodox) {
  if (orthodox) {
    const d = (19 * (year % 19) + 15) % 30;
    const e = (2 * (year % 4) + 4 * (year % 7) - d + 34) % 7;
    const julian = d + e + 114;
    const shift = Math.floor(year / 100) - Math.floor(year / 400) - 2;
    return stamp(year, Math.floor(julian / 31), (julian % 31) + 1) + shift * DAY;
  }
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return stamp(year, Math.floor(n / 31), (n % 31) + 1);
}

/** Read every holiday file. A new holiday is a new file, nothing to register. */
export function loadHolidays(dir) {
  return Object.fromEntries(
    readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => {
      const id = f.slice(0, -5);
      return [id, { id, ...JSON.parse(readFileSync(path.join(dir, f), "utf8")) }];
    }),
  );
}

/**
 * The rules that apply to one README: the holiday file, then its "western" or "orthodox" part,
 * then whatever the language file says about its own country.
 */
export const rulesFor = (holidays, calendar, language) =>
  holidays.map((h) => ({ ...h, ...(h.calendars?.[calendar] ?? {}), ...(language?.holidays?.[h.id] ?? {}) }));

function dayIn(year, r) {
  if (r.dates) {
    const hit = r.dates.find((d) => d.startsWith(`${year}-`));
    return hit ? parse(hit) : null;
  }
  if (r.easter) return easter(year, r.easter === "orthodox") + (r.offset ?? 0) * DAY;
  const [m, d] = r.date.split("-").map(Number);
  return stamp(year, m, d);
}

/** Every window of a holiday that touches the years around `iso`. */
export function windows(rule, iso) {
  const year = +iso.slice(0, 4), out = [];
  for (let y = year - 1; y <= year + 2; y++) {
    const day = dayIn(y, rule);
    if (day !== null) out.push({ id: rule.id, day: show(day), from: show(day - rule.before * DAY), to: show(day + rule.after * DAY) });
  }
  return out;
}

/** The holiday to dress for, or null. When two overlap, the closer day wins; on a tie, the one still ahead. */
export function holidayOn(iso, rules) {
  const t = parse(iso);
  const open = rules.flatMap((r) => windows(r, iso)).filter((w) => w.from <= iso && iso <= w.to);
  const distance = (w) => Math.abs(parse(w.day) - t) - (w.day > iso ? DAY / 2 : 0);
  return open.sort((a, b) => distance(a) - distance(b))[0] ?? null;
}

/** The next day on which something changes: a holiday starts, ends or gives way to another. */
export function nextChange(iso, rules) {
  const now = holidayOn(iso, rules)?.id ?? null;
  for (let t = parse(iso) + DAY, i = 0; i < 800; i++, t += DAY) {
    const then = holidayOn(show(t), rules)?.id ?? null;
    if (then !== now) return { date: show(t), holiday: then };
  }
  return null;
}

/** The longest stretch without a commit from us over the coming years, in days. */
export function longestQuiet(iso, rules, years = 6) {
  let best = { days: 0 }, last = null;
  const end = parse(iso) + years * 366 * DAY;
  let state = holidayOn(iso, rules)?.id ?? null;
  for (let t = parse(iso); t < end; t += DAY) {
    const id = holidayOn(show(t), rules)?.id ?? null;
    if (id === state) continue;
    if (last !== null && (t - last) / DAY > best.days) best = { days: (t - last) / DAY, from: show(last), to: show(t) };
    [last, state] = [t, id];
  }
  return best;
}
