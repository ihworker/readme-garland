// A look is a folder in themes/. Each holiday it covers is a folder inside, with plain SVG files.
// This module only fills in the blanks: the greeting, the year and, for headers, the owner's picture.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export const FOLDER = "readme-garland";
export const HOME = "https://github.com/ihworker/readme-garland";

export function loadLooks(dir, letters) {
  const looks = {};
  for (const id of readdirSync(dir).sort()) {
    const file = path.join(dir, id, "theme.json");
    if (existsSync(file)) looks[id] = { id, dir: path.join(dir, id), letters: path.join(letters, id), ...JSON.parse(readFileSync(file, "utf8")) };
  }
  return looks;
}

/** The look to use for a holiday: the owner's choice if it covers the holiday, else the one that calls it home. */
export function lookFor(holiday, wanted, looks) {
  for (const id of wanted) if (looks[id]?.holidays[holiday]) return looks[id];
  return Object.values(looks).find((l) => l.holidays[holiday] === "home") ?? Object.values(looks).find((l) => l.holidays[holiday]) ?? null;
}

const cache = new Map();
const text = (file) => {
  if (!cache.has(file)) cache.set(file, readFileSync(file, "utf8"));
  return cache.get(file);
};

/** The quiet version of a drawing is the same drawing without its motion styles. */
export const calm = (svg) => svg.replace(/<style id="motion">[\s\S]*?<\/style>\n?/, "");
const fill = (svg, values) => svg.replace(/\{\{([a-z0-9-]+)\}\}/g, (_, key) => values[key] ?? "");
const size = (narrow) => (narrow ? "narrow-" : "");

function lettering(look, holiday, language, narrow, year) {
  const file = path.join(look.letters, `${language}.json`);
  const words = existsSync(file) ? JSON.parse(text(file)) : JSON.parse(text(path.join(look.letters, "en.json")));
  const own = words[holiday]?.[narrow ? "narrow" : "wide"] ?? {};
  return { ...own, ...digits(look, narrow, year) };
}

function digits(look, narrow, year) {
  const file = path.join(look.letters, "digits.json");
  if (!existsSync(file)) return {};
  const set = JSON.parse(text(file))[narrow ? "narrow" : "wide"];
  return Object.fromEntries([...String(year)].map((d, i) => [`digit${i + 1}`, set[d]]));
}

/** The strips for one README as { file name: svg }. */
export function strips({ look, holiday, language, year, still }) {
  const files = {};
  for (const part of ["top", "bottom"])
    for (const narrow of [false, true]) {
      const words = lettering(look, holiday, language, narrow, year);
      for (const theme of ["light", "dark"]) {
        const svg = fill(text(path.join(look.dir, holiday, `${part}-${size(narrow)}${theme}.svg`)), words);
        const name = stripName({ part, holiday, language, narrow, theme });
        if (!still) files[name] = svg;
        files[still ? name : name.replace(".svg", "-calm.svg")] = calm(svg);
      }
    }
  return files;
}

const stripName = ({ part, holiday, language, narrow, theme }) =>
  `${holiday}-${part}${part === "top" ? `-${language.toLowerCase()}` : ""}-${size(narrow)}${theme}.svg`;

const escape = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** One line of HTML that shows the right strip for the reader's colours, screen and motion setting. */
export function stripHtml({ part, holiday, language, base, alt, still, link }) {
  const url = (narrow, theme, quiet) => base + stripName({ part, holiday, language, narrow, theme }).replace(".svg", quiet ? "-calm.svg" : ".svg");
  const NARROW = "(max-width: 640px)", QUIET = "(prefers-reduced-motion: reduce)", DARK = "(prefers-color-scheme: dark)";
  let sources = "";
  for (const narrow of [true, false])
    for (const quiet of still ? [false] : [true, false])
      for (const theme of ["dark", "light"]) {
        if (!narrow && !quiet && theme === "light") continue;
        const media = [narrow && NARROW, quiet && QUIET, theme === "dark" && DARK].filter(Boolean).join(" and ");
        sources += `<source media="${media}" srcset="${url(narrow, theme, quiet)}">`;
      }
  const picture = `<picture>${sources}<img src="${url(false, "light", false)}" width="100%" alt="${escape(alt)}"></picture>`;
  return `<p align="center">${link ? `<a href="${HOME}">${picture}</a>` : picture}</p>`;
}

/** How much room a look needs above and below the owner's picture. Nothing solid ever lies on the picture itself. */
export const headerRoom = (look, holiday, narrow) => look.header[holiday]?.[narrow ? "narrow" : "wide"] ?? look.header[narrow ? "narrow" : "wide"];

/** The owner's picture with the look around it. `shown` is how wide it appears on the page, in pixels. */
export function dressPicture({ look, holiday, theme, still, image, bytes, shown, year }) {
  const narrow = shown < 560, width = narrow ? 440 : 880;
  const { above, below } = headerRoom(look, holiday, narrow);
  const h = Math.round((image.height / image.width) * width);
  const svg = fill(text(path.join(look.dir, holiday, `header-${size(narrow)}${theme}.svg`)), {
    picture: `data:${image.type};base64,${bytes.toString("base64")}`,
    height: h, foot: above + h, total: above + h + below, ...digits(look, narrow, year),
  });
  return still ? calm(svg) : svg;
}
