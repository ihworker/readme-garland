// Reads just enough of an image to know its type, its size and whether it moves.

/** The chunk that makes a PNG move stands somewhere before the first pixels. */
const apng = (b) => {
  for (let i = 8; i + 8 <= b.length; i += 12 + b.readUInt32BE(i)) {
    const kind = b.toString("latin1", i + 4, i + 8);
    if (kind === "acTL") return true;
    if (kind === "IDAT") return false;
  }
  return false;
};

const jpeg = (b) => {
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) return null;
    const kind = b[i + 1];
    if (kind === 0xff) { i += 1; continue; }
    if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind)) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
};

const webp = (b) => {
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3), moves: Boolean(b[20] & 2) };
  if (kind === "VP8L") { const v = b.readUInt32LE(21); return { width: 1 + (v & 0x3fff), height: 1 + ((v >> 14) & 0x3fff) }; }
  if (kind === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  return null;
};

const svg = (b) => {
  const text = b.toString("utf8"), root = /<svg\b[^>]*>/i.exec(text)?.[0];
  if (!root) return null;
  const attr = (name) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']+)["']`, "i").exec(root)?.[1];
  const px = (v) => (v && /^\s*[\d.]+\s*(?:px)?\s*$/.test(v) ? parseFloat(v) : null);
  const box = attr("viewBox")?.trim().split(/[\s,]+/).map(Number);
  const width = px(attr("width")) ?? box?.[2], height = px(attr("height")) ?? box?.[3];
  return width && height ? { width, height, moves: /<(?:animate|set)\b|<animateTransform|<animateMotion|@keyframes/i.test(text) } : null;
};

/** @returns {{type: string, width: number, height: number, moves: boolean} | null} */
export function readImage(b) {
  const is = (type, size) => (size && size.width > 0 && size.height > 0 ? { moves: false, ...size, type } : null);
  if (b.length < 30) return null;
  if (b.toString("latin1", 1, 4) === "PNG") return is("image/png", { width: b.readUInt32BE(16), height: b.readUInt32BE(20), moves: apng(b) });
  if (b[0] === 0xff && b[1] === 0xd8) return is("image/jpeg", jpeg(b));
  if (b.toString("latin1", 0, 3) === "GIF") return is("image/gif", { width: b.readUInt16LE(6), height: b.readUInt16LE(8), moves: b.toString("latin1").split("\x21\xf9\x04").length > 2 });
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return is("image/webp", webp(b));
  if (/^\s*(?:\xef\xbb\xbf)?\s*<(?:\?xml|!--|!doctype|svg)/i.test(b.toString("latin1", 0, 400))) return is("image/svg+xml", svg(b));
  return null;
}
