import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, explain, moved, normalise } from "../src/github.mjs";

const strip = '<p align="center"><a href="https://github.com/ihworker/readme-garland"><themed-picture><picture><source media="x" srcset=".github/readme-garland/christmas-top-en-dark.svg"><img src=".github/readme-garland/christmas-top-en-light.svg" alt="x"></picture></themed-picture></a></p>\n';
const page = '<p align="center">\n  <a href="https://x.y"><img src="a.png"></a>\n</p>\n<h1>T</h1><p>text</p>';

test("our strips do not count as a difference", () => assert.equal(normalise(strip + page + strip), normalise(page)));
test("a dressed header does not count as a difference", () => {
  const dressed = page.replace('<img src="a.png">', '<themed-picture><picture><source srcset=".github/readme-garland/header-christmas-1-dark.svg#was=a.png"><img src=".github/readme-garland/header-christmas-1-light.svg#was=a.png"></picture></themed-picture>');
  assert.equal(normalise(dressed), normalise(page));
});
test("anything else does", () => {
  assert.notEqual(normalise(strip + page.replace("text", "txt")), normalise(page));
  assert.notEqual(normalise(strip + page.replace("<h1>T</h1>", "<p># T</p>")), normalise(page));
});

test("refusals are explained", () => {
  const why = (status, message) => explain(new ApiError(status, message, "PATCH x"), { branch: "main" }).message;
  assert.match(why(422, "Repository rule violations found: Changes must be made through a pull request."), /branch "main" is protected.*nothing was changed/s);
  assert.match(why(403, "Resource not accessible by integration"), /permissions:\n {2}contents: write/);
  assert.ok(moved(new ApiError(422, "Update is not a fast forward", "PATCH x")));
  assert.ok(!moved(new ApiError(422, "Repository rule violations found", "PATCH x")));
});
