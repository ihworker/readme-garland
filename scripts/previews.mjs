// Writes the pictures shown in the project README and docs into docs/previews.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LOOKS } from "../src/garland.mjs";
import { readImage } from "../src/image.mjs";
import { calm, dressPicture, strips } from "../src/looks.mjs";

const docs = path.join(import.meta.dirname, "../docs"), out = path.join(docs, "previews");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const YEAR = 2027;
const put = (name, svg) => { writeFileSync(path.join(out, `${name}.svg`), svg); writeFileSync(path.join(out, `${name}-calm.svg`), calm(svg)); };
for (const look of Object.values(LOOKS))
  for (const holiday of Object.keys(look.holidays)) {
    const set = strips({ look, holiday, language: "en", year: YEAR, still: false });
    for (const part of ["top", "bottom"]) for (const theme of ["light", "dark"]) put(`${look.id}-${holiday}-${part}-${theme}`, set[`${holiday}-${part}${part === "top" ? "-en" : ""}-${theme}.svg`]);
  }
// The same day in other languages, phone size.
for (const [id, language] of [["evergreen", "ar"], ["paper", "ja"], ["knit", "ru"]]) {
  const set = strips({ look: LOOKS[id], holiday: "christmas", language, year: YEAR, still: false });
  for (const theme of ["light", "dark"]) put(`language-${language}-${theme}`, set[`christmas-top-${language}-narrow-${theme}.svg`]);
}
// The header mode, shown on a header of our own.
const bytes = readFileSync(path.join(docs, "sample-header.svg")), image = readImage(bytes);
for (const id of ["evergreen", "paper", "knit"]) for (const theme of ["light", "dark"])
  put(`${id}-header-${theme}`, dressPicture({ look: LOOKS[id], holiday: "christmas", theme, still: false, image, bytes, shown: 838, year: YEAR }));
