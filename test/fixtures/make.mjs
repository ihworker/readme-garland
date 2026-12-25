// Writes a small repository full of awkward READMEs. Usage: node test/fixtures/make.mjs folder
import { deflateSync } from "node:zlib";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.argv[2];
const put = (name, body, encoding = "utf8") => {
  mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
  writeFileSync(path.join(root, name), body, encoding);
};

/** A real PNG, so GitHub has something to show. */
function png(width, height, [r, g, b]) {
  const crcTable = Array.from({ length: 256 }, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type, "latin1"), data]), out = Buffer.alloc(8 + data.length + 4); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), 8 + data.length); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.concat(Array.from({ length: width }, (_, x) => Buffer.from([r + (x % 40 < 20 ? 0 : 12), g, b])))]);
  return Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), chunk("IHDR", head), chunk("IDAT", deflateSync(Buffer.concat(Array(height).fill(row)))), chunk("IEND", Buffer.alloc(0))]);
}

put("assets/banner.png", png(1200, 380, [70, 90, 160]));
put("assets/banner-dark.png", png(1200, 380, [30, 36, 60]));
put("README.md", '<p align="center">\r\n  <a href="https://example.com"><img src="assets/banner.png" width="100%" alt="Banner"></a>\r\n</p>\r\n\r\n# Windows line endings\r\n\r\n> [!WARNING]\r\n> No newline at the end of this file.\r\n\r\n[Deutsch](README.de.md)');
put("README.de.md", "\ufeff# Byte order mark\n\n![Banner](assets/banner.png)\n\nText\n");
put("README.zh-CN.md", '---\ntitle: front matter\n---\n\n<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-dark.png">\n  <img alt="Banner" src="./assets/banner.png">\n</picture>\n\n# 标题\n');
put("README.ar.md", "<!-- MANPAGE: BEGIN EXCLUDED SECTION -->\n<div align=\"center\">\n\n[![][banner]][home]\n\n</div>\n\n- list\n\n  ```sh\n  code\n  ```\n\n[banner]: assets/banner.png\n[home]: https://example.com\n");
put("README.ru.md", "# Календарь другой\n");
put("README.ko.md", "");
put("README.es.md", "# Caf\xe9 not UTF-8\n", "latin1");
put("README.fr.md", "# Never closed\n\n```\ncode\n");
symlinkSync("README.md", path.join(root, "README.ja.md"));
