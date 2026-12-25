// Builds every sketch into ../out. Usage: node src/build.mjs [style ...]
// Fonts come from ./fonts (open-licensed). Only outlines end up in the SVG, never the font itself.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import path from "node:path";

const here = import.meta.dirname;
const F = path.join(here, "../fonts");
const fonts = { fondamento: `${F}/fondamento.ttf`, elsie: `${F}/elsie.ttf`, jersey: `${F}/jersey10.ttf` };
const greeting = "Merry Christmas";
const styles = process.argv.slice(2).length ? process.argv.slice(2) : ["evergreen", "popup", "knit"];

for (const style of styles) {
  const mod = await import(`./${style}.mjs`);
  const dir = path.join(here, "../out", style);
  mkdirSync(dir, { recursive: true });
  const write = (name, svg, to = dir) => {
    mkdirSync(to, { recursive: true });
    writeFileSync(path.join(to, name), svg);
    console.log(style, name.padEnd(28), `${(svg.length / 1024).toFixed(1)} KB`, `gzip ${(gzipSync(svg).length / 1024).toFixed(1)} KB`);
  };
  for (const theme of ["light", "dark"])
    for (const narrow of [false, true])
      for (const calm of [false, true]) {
        const suffix = `${narrow ? "-narrow" : ""}-${theme}${calm ? "-calm" : ""}.svg`;
        write(`top${suffix}`, mod.top({ theme, narrow, calm, greeting, fonts }));
        write(`bottom${suffix}`, mod.bottom({ theme, narrow, calm, greeting, fonts }));
      }
  // Somebody else's header stays out of the repository: it is dressed into $DEMO only.
  if (process.env.DEMO)
    for (const theme of ["light", "dark"])
      for (const calm of [false, true]) {
        const png = readFileSync(`${process.env.DEMO}/banner-${theme}.png`);
        write(`${style}-header-${theme}${calm ? "-calm" : ""}.svg`,
          mod.header({ theme, calm, href: `data:image/png;base64,${png.toString("base64")}`, width: png.readUInt32BE(16), height: png.readUInt32BE(20) }),
          `${process.env.DEMO}/dressed`);
      }
}
