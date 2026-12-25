// Draws the built-in looks into themes/. Usage: node art/build.mjs [look ...]
// A look does not have to come from here: any folder with the same SVG files works, see CONTRIBUTING.md.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { headerRoom } from "../src/looks.mjs";
import { tidy } from "./lib.mjs";

const themes = path.join(import.meta.dirname, "../themes");
const all = { evergreen: "./evergreen.mjs", paper: "./paper.mjs", knit: "./knit.mjs", lanterns: "./lanterns.mjs", eggs: "./eggs.mjs", linocut: "./linocut.mjs", thread: "./thread.mjs" };
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(all);

for (const look of wanted) {
  const { draw } = await import(all[look]), manifest = JSON.parse(readFileSync(path.join(themes, look, "theme.json"), "utf8"));
  for (const [holiday, parts] of Object.entries(draw)) {
    const dir = path.join(themes, look, holiday), sizes = [];
    mkdirSync(dir, { recursive: true });
    for (const [part, make] of Object.entries(parts))
      for (const narrow of [false, true])
        for (const theme of ["light", "dark"]) {
          const svg = tidy(make({ theme, narrow, room: headerRoom(manifest, holiday, narrow) }));
          writeFileSync(path.join(dir, `${part}-${narrow ? "narrow-" : ""}${theme}.svg`), svg);
          if (theme === "light") sizes.push(`${part}${narrow ? "-narrow" : ""} ${(gzipSync(svg).length / 1024).toFixed(1)}`);
        }
    console.log(`${look}/${holiday}: ${sizes.join(", ")} KB gzipped`);
  }
}
