import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { HOLIDAYS, LANGUAGES, LOOKS } from "../src/garland.mjs";
import { matchLanguage, tagOf } from "../src/languages.mjs";
import { lookFor, strips } from "../src/looks.mjs";

const PARTS = ["top", "bottom", "header"].flatMap((p) => ["", "narrow-"].flatMap((n) => ["light", "dark"].map((t) => `${p}-${n}${t}.svg`)));

test("every look has every picture, and every holiday has a home", () => {
  for (const look of Object.values(LOOKS)) for (const holiday of Object.keys(look.holidays)) {
    assert.ok(HOLIDAYS[holiday], `${look.id} names an unknown holiday: ${holiday}`);
    assert.deepEqual(readdirSync(path.join(look.dir, holiday)).sort(), [...PARTS].sort(), `${look.id}/${holiday}`);
  }
  for (const id of Object.keys(HOLIDAYS)) assert.equal(Object.values(LOOKS).filter((l) => l.holidays[id] === "home").length, 1, id);
});

test("pictures load nothing, run nothing, stay light and have a still version", () => {
  for (const look of Object.values(LOOKS)) for (const holiday of Object.keys(look.holidays)) for (const part of PARTS) {
    const name = `${look.id}/${holiday}/${part}`, svg = readFileSync(path.join(look.dir, holiday, part), "utf8");
    assert.ok(!/<script|<foreignObject|\son\w+=|@import|@font-face|https?:\/\/(?!www\.w3\.org)/i.test(svg), name);
    assert.ok([...svg.matchAll(/(?:href="|url\()([^")]+)/g)].every(([, to]) => to.startsWith("#") || to === "{{picture}}"), `${name} links to another file`);
    assert.ok(gzipSync(svg).length < 16500, `${name} weighs ${gzipSync(svg).length} bytes after gzip`);
    const still = svg.replace(/<style id="motion">[\s\S]*?<\/style>/, "");
    assert.ok(!/@keyframes|<animate|animation:/.test(still), `${name} still moves without its motion styles`);
    assert.ok(/^[\x00-\x7e]*$/.test(svg), `${name} is not plain ASCII`);
    const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${name} uses an id twice`);
    for (const [, id] of svg.matchAll(/(?:href="#|url\(#)([^")]+)/g)) assert.ok(ids.includes(id), `${name} points to a missing #${id}`);
  }
});

test("motion is slow, shares one clock and comes to an end", () => {
  for (const look of Object.values(LOOKS)) for (const holiday of Object.keys(look.holidays)) for (const part of PARTS) {
    const name = `${look.id}/${holiday}/${part}`, svg = readFileSync(path.join(look.dir, holiday, part), "utf8");
    assert.ok(!/infinite|forwards|<animate/.test(svg), `${name} never stops`);
    for (const [, time] of svg.matchAll(/animation(?:-duration|-delay)?:[^;}"]*?(-?[\d.]+)s\b/g)) assert.ok(Math.abs(time * 10 - Math.round(time * 10)) < 1e-6, `${name}: ${time}s is not on the clock`);
    assert.ok(!/animation[^;}"]*(?:ease|linear|cubic)/.test(svg), `${name} moves on every frame`);
    for (const [, css] of svg.matchAll(/style="([^"]*animation-duration[^"]*)"/g)) {
      const get = (key) => parseFloat(new RegExp(`${key}:(-?[\\d.]+)`).exec(css)?.[1]);
      assert.match(css, /animation-timing-function:steps\(\d+\)/, name);
      assert.ok(get("animation-duration") * get("animation-iteration-count") + get("animation-delay") <= 30.01, `${name}: ${css}`);
    }
    for (const [, time, rounds] of svg.matchAll(/animation:\w+ ([\d.]+)s \S+ (\d+)/g)) assert.ok(time * rounds <= 30.01, `${name}: ${time}s, ${rounds} times`);
  }
});

test("every language has every greeting, drawn for every look", () => {
  for (const language of Object.values(LANGUAGES)) {
    assert.deepEqual(Object.keys(language.greetings).sort(), Object.keys(HOLIDAYS).sort(), language.id);
    for (const look of Object.values(LOOKS)) for (const holiday of Object.keys(look.holidays)) {
      const words = JSON.parse(readFileSync(path.join(look.letters, `${language.id}.json`), "utf8"))[holiday];
      for (const size of ["wide", "narrow"]) assert.ok(words[size].greeting.length > 100, `${look.id} ${language.id} ${holiday} ${size}`);
    }
  }
});

test("nothing is left to fill in", () => {
  for (const look of Object.values(LOOKS)) for (const holiday of Object.keys(look.holidays))
    for (const [name, svg] of Object.entries(strips({ look, holiday, language: "ar", year: 2031, still: false }))) assert.ok(!/\{\{|undefined|NaN/.test(svg), `${look.id} ${name}`);
});

test("the chosen look is used where it can be, the holiday's own look elsewhere", () => {
  assert.equal(lookFor("christmas", ["paper"], LOOKS).id, "paper");
  assert.equal(lookFor("christmas", ["evergreen"], LOOKS).id, "evergreen");
  assert.equal(lookFor("halloween", ["paper"], LOOKS).id, "linocut");
});

test("language tags as people write them", () => {
  const id = (file) => { const tag = tagOf(file); return tag && (matchLanguage(tag, LANGUAGES)?.id ?? null); };
  for (const [file, want] of Object.entries({
    "README.ru.md": "ru", "README.zh-CN.md": "zh-CN", "README_CN.md": "zh-CN", "README-zh_CN.md": "zh-CN", "README.zh.md": "zh-CN", "README.zh-Hant.md": "zh-TW", "readme.tw.md": "zh-TW",
    "README_JP.md": "ja", "README-ja.md": "ja", "README.pt.md": "pt-BR", "README_PT_BR.md": "pt-BR", "README.es-ES.md": "es", "docs/ko-KR/README.md": "ko", "translations/ar/README.md": "ar",
    "README.md": null, "README.dev.md": null, "docs/README.md": null, "README.xx.md": null,
  })) assert.equal(id(file), want, file);
});

test("the README names real looks, holidays and pictures", () => {
  const root = path.join(import.meta.dirname, "..");
  for (const file of readdirSync(root).filter((f) => /^README.*\.md$/.test(f))) {
    const text = readFileSync(path.join(root, file), "utf8");
    for (const [, look] of text.matchAll(/^\s*look: (\S+)/gm)) assert.ok(LOOKS[look], `${file}: ${look}`);
    for (const holiday of Object.keys(HOLIDAYS)) assert.ok(text.includes(holiday), `${file} does not mention ${holiday}`);
    for (const [, src] of text.matchAll(/(?:src|srcset)="(docs\/[^"]+)"/g)) assert.ok(existsSync(path.join(root, src)), `${file}: ${src}`);
    assert.ok(!/[\u2013\u2014]/.test(text), `${file} has a long dash`);
  }
});

test("the one-line pictures are complete, also for a language with a long tag", () => {
  const root = path.join(import.meta.dirname, ".."), copy = mkdtempSync(path.join(tmpdir(), "pages-")), site = path.join(copy, "site");
  for (const dir of ["src", "scripts", "themes", "lettering", "locales", "holidays"]) cpSync(path.join(root, dir), path.join(copy, dir), { recursive: true });
  for (const id of ["es-419", "fil"]) cpSync(path.join(root, "locales/es.json"), path.join(copy, "locales", `${id}.json`));
  execFileSync(process.execPath, [path.join(copy, "scripts/pages.mjs"), site, "--date", "2026-12-25"]);
  const names = readdirSync(path.join(site, "evergreen/en")).sort();
  assert.equal(names.length, 16);
  for (const id of ["ru", "zh-CN", "es-419", "fil"]) assert.deepEqual(readdirSync(path.join(site, "evergreen", id)).sort(), names, id);
  assert.equal(readFileSync(path.join(site, "evergreen/fil/top-narrow-dark-calm.svg"), "utf8"), readFileSync(path.join(site, "evergreen/en/top-narrow-dark-calm.svg"), "utf8"));
  assert.notEqual(readFileSync(path.join(site, "evergreen/en/top-narrow.svg"), "utf8"), readFileSync(path.join(site, "evergreen/en/top.svg"), "utf8"));
  rmSync(copy, { recursive: true });
});
