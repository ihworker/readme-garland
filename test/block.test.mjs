import assert from "node:assert/strict";
import { test } from "node:test";
import { dress, inspect, isDressed, topOffset, undress } from "../src/block.mjs";

const top = '<p align="center"><picture><source media="(x)" srcset=".github/readme-garland/a.svg"><img src=".github/readme-garland/b.svg" width="100%" alt="Merry Christmas"></picture></p>';
const strips = { top, bottom: top };
const same = (text) => {
  const dressed = dress(text, strips);
  assert.notEqual(dressed, text);
  assert.ok(isDressed(dressed));
  assert.equal(undress(dressed), text);
  return dressed;
};

const cases = {
  "plain file": "# Title\n\nText\n",
  "no newline at the end": "# Title\n\nText",
  "several newlines at the end": "# Title\n\n\n\n",
  "Windows line endings": "# Title\r\n\r\nText\r\n",
  "Windows line endings, no newline at the end": "# Title\r\n\r\nText",
  "mixed line endings": "# Title\r\n\nText\n\r\n",
  "old Mac line endings": "# Title\r\rText\r",
  "byte order mark": "\xef\xbb\xbf# Title\n",
  "front matter": "---\ntitle: x\n---\n# Title\n",
  "leading comments": "<!-- lint off -->\n<!-- MANPAGE: BEGIN -->\n<div>\n\nx\n</div>\n",
  "comment glued to text": "<!-- note --> # Title\n",
  "blank lines first": "\n\n\n# Title\n",
  "spaces at the end": "# Title\n   \n  ",
  "bytes that are not UTF-8": "# Caf\xe9 \xff\xfe\x80\n",
  "ends inside a list": "- a\n  - b\n    ```\n    code\n    ```",
  "ends with a link definition": "[x]\n\n[x]: https://example.com",
  "one word": "x",
};
for (const [name, text] of Object.entries(cases)) test(`comes back byte for byte: ${name}`, () => same(text));

test("random bytes come back too", () => {
  let seed = 7;
  const next = (n) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  const bits = ["\n", "\r\n", "\r", " ", "```", "~~~", "<!--", "-->", "<div>", "</div>", "# a", "- b", "---", "\t", "\xef\xbb\xbf", "word", "\xc3\xa9", "|", "[a]: b", "<pre>", "</pre>"];
  let dressed = 0;
  for (let i = 0; i < 20000; i++) {
    const text = Array.from({ length: next(14) + 1 }, () => bits[next(bits.length)]).join("");
    let out;
    try { out = dress(text, strips); } catch (error) { assert.equal(error.name, "Leave"); continue; }
    assert.equal(undress(out), text, JSON.stringify(text));
    dressed++;
  }
  assert.ok(dressed > 5000);
});

test("the strip keeps the line endings of the file", () => {
  assert.ok(!/[^\r]\n/.test(same("# Title\r\n\r\nText\r\n")));
  assert.ok(!same("# Title\n").includes("\r"));
});

test("byte order mark, front matter and leading comments stay first", () => {
  assert.equal(topOffset("\xef\xbb\xbf# x"), 3);
  assert.equal(topOffset("---\na: b\n---\n# x"), 13);
  assert.equal(topOffset("<!-- a -->\n<!-- b -->\n# x"), 22);
});

test("what the owner writes during the holiday stays, and only ours goes", () => {
  const text = "# Title\n\nText\n", dressed = dress(text, strips);
  assert.equal(undress(dressed.replace("Text", "New text")), "# Title\n\nNew text\n");
  assert.equal(undress(`${dressed}\n## Added after\n`), "# Title\n\nText\n\n## Added after\n");
  assert.equal(undress(`Added before\n\n${dressed}`), `Added before\n\n${text}`);
  const open = dress("abc", strips);
  assert.equal(undress(`${open}\nmore`), "abc\nmore");
});

test("text written between the marks is kept", () => {
  const dressed = dress("# Title\n", strips).replace("<!-- readme-garland:/top -->", "Important news\n<!-- readme-garland:/top -->");
  assert.match(undress(dressed), /^Important news\s+# Title\n$/);
});

test("damaged marks are reported, not guessed at", () => {
  const dressed = dress("# Title\n", strips);
  assert.throws(() => undress(dressed.replace("<!-- readme-garland:/top -->", "")), /damaged/);
  assert.throws(() => undress(dressed + dressed), /damaged/);
});

for (const [name, text, reason] of [
  ["empty file", "", /empty/],
  ["only blank lines", "\n \r\n", /empty/],
  ["only a byte order mark", "\xef\xbb\xbf", /empty/],
  ["only a comment", "<!-- soon -->\n", /empty/],
  ["code block left open", "# a\n```js\ncode\n", /code block/],
  ["code block closed with too few marks", "````\n```\n", /code block/],
  ["comment left open", "# a\n\n<!-- todo\n", /comment/],
  ["pre left open", "a\n\n<pre>\nx\n", /<pre>/],
  ["UTF-16", "\xff\xfe#\0 \0a\0", /UTF-8/],
]) test(`left alone: ${name}`, () => assert.throws(() => inspect(text), reason));

test("an editor that converts the line endings during the holiday changes nothing else", () => {
  const dressed = dress("# Title\n\nText\n", strips).replaceAll("\n", "\r\n");
  assert.equal(undress(dressed), "# Title\r\n\r\nText\r\n");
});

test("a picture the owner puts between the marks is kept", () => {
  const dressed = dress("# Title\n", strips).replace("<!-- readme-garland:/top -->", '<img src="mine.png">\n<!-- readme-garland:/top -->');
  assert.match(undress(dressed), /^<img src="mine\.png">\s+# Title\n$/);
});

test("our marks quoted in code are somebody's example and stay", () => {
  const strip = dress("# A\n", strips);
  for (const text of ["# Docs\n\n```html\n" + strip + "```\n", "# Docs\n\n~~~\n" + strip + "~~~\n\nend", "It ends with `<!-- readme-garland:/top -->`, always.\n", "# Docs\n\n    <!-- readme-garland:/top -->\n"]) {
    assert.equal(isDressed(text), false, text);
    assert.equal(undress(text), text);
    const dressed = dress(text, strips);
    assert.ok(isDressed(dressed));
    assert.equal(undress(dressed), text);
  }
});

test("a code block the owner forgets to close does not hide our marks", () => {
  const dressed = dress("# A\n\ntext\n", strips).replace("text\n", "text\n\n```js\nlet a\n");
  assert.equal(undress(dressed), "# A\n\ntext\n\n```js\nlet a\n");
});

test("the top strip never slips into the middle", () => {
  for (const text of ["<!-- lint off --> <h1>Title</h1>\n\n## Usage\n\n<!-- toc -->\n\ntext\n", "---\n\n# Title\n\ntext\n\n---\n\nmore\n", "---\nJust a sentence.\n---\n"]) assert.equal(topOffset(text), 0, text);
  for (const front of ["---\ntitle: A\ntags:\n  - b\n- c\n# note\n\n\"x y\": z\n---\n", "<!-- a -->\n<!-- b\nc -->\n", "<!-->\n"]) assert.equal(topOffset(`${front}# T\n`), front.length, front);
});

test("what the owner writes between the marks keeps every byte", () => {
  const strip = '<p align="center"><img src="x/readme-garland/a.svg"></p>', mine = Buffer.from('<p align="center">Voil\u00e0</p>\nVoil\u00e0').toString("latin1");
  const dressed = dress("# A\n", { top: strip, bottom: strip }).replace(strip, `${strip}\n${mine}`);
  assert.ok(undress(dressed).startsWith(`${mine}\n`), JSON.stringify(undress(dressed)));
});

test("a mark mentioned in the text does not get in the way of the real one", () => {
  const text = "# A\n\nThe strip ends with <!-- readme-garland:/top --> as you see.\n", dressed = dress("# A\n\n", strips).replace("# A\n\n", text);
  assert.equal(undress(dressed), `${text}`);
});
