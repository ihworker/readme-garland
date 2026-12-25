// Counting letters out in stitches.
import { n, outline } from "./lib.mjs";

/** Nonzero winding over flattened contours, one scan line at a time. */
function scan(d) {
  const segs = [];
  let x = 0, y = 0, sx = 0, sy = 0;
  for (const [, cmd, args] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const v = args.trim() ? args.trim().split(/\s+/).map(Number) : [];
    if (cmd === "M") [x, y] = [sx, sy] = v;
    else if (cmd === "L") { segs.push([x, y, v[0], v[1]]); [x, y] = v; }
    else if (cmd === "Z") { segs.push([x, y, sx, sy]); [x, y] = [sx, sy]; }
    else {
      const q = cmd === "Q" ? [x, y, x + (2 / 3) * (v[0] - x), y + (2 / 3) * (v[1] - y), v[2] + (2 / 3) * (v[0] - v[2]), v[3] + (2 / 3) * (v[1] - v[3]), v[2], v[3]] : [x, y, ...v];
      for (let i = 1; i <= 8; i++) {
        const t = i / 8, u = 1 - t;
        const nx = u ** 3 * q[0] + 3 * u * u * t * q[2] + 3 * u * t * t * q[4] + t ** 3 * q[6];
        const ny = u ** 3 * q[1] + 3 * u * u * t * q[3] + 3 * u * t * t * q[5] + t ** 3 * q[7];
        segs.push([x, y, nx, ny]);
        [x, y] = [nx, ny];
      }
    }
  }
  // For one horizontal line: the x ranges that are inside.
  return (py) => {
    const hits = [];
    for (const [x0, y0, x1, y1] of segs) if (y0 <= py !== y1 <= py) hits.push([x0 + ((py - y0) / (y1 - y0)) * (x1 - x0), y1 > y0 ? 1 : -1]);
    hits.sort((a, b) => a[0] - b[0]);
    const spans = [];
    let wind = 0;
    for (const [px, turn] of hits) {
      if (wind === 0) spans.push([px, px]);
      wind += turn;
      if (wind === 0) spans.at(-1)[1] = px;
    }
    return spans;
  };
}

/** Letters as a grid of filled stitches. A stitch is filled when about half of it is covered. */
export function raster(text, file, size, variations) {
  const o = outline(text, file, size, { variations, decimals: 3 }), line = scan(o.d);
  const x0 = Math.floor(o.box[0] + 0.02), y0 = Math.floor(o.box[1] + 0.02), w = Math.ceil(o.box[2] - 0.02) - x0, h = Math.ceil(o.box[3] - 0.02) - y0;
  const spots = [0.17, 0.5, 0.83];
  let map = Array.from({ length: h }, (_, y) => {
    const row = Array(w).fill(0);
    for (const b of spots) {
      const spans = line(y0 + y + b);
      for (let x = 0; x < w; x++) for (const a of spots) if (spans.some(([from, to]) => from <= x0 + x + a && x0 + x + a < to)) row[x]++;
    }
    return row.map((hits) => hits >= 4);
  });
  let top = y0;
  while (map.length && !map[0].some(Boolean)) { map = map.slice(1); top++; }
  while (map.length && !map.at(-1).some(Boolean)) map = map.slice(0, -1);
  return { w, h: map.length, top, map }; // top: rows from the baseline to the first row, negative
}

/** One path of chevrons for the filled stitches, shifted to column `left` and row `top`. */
export function stitches({ map }, [W, H, D], left, top) {
  const down = `l${n(W / 2)} ${n(D)} ${n(W / 2)}-${n(D)}`, up = `l-${n(W / 2)} ${n(D)}-${n(W / 2)}-${n(D)}`;
  let d = "";
  map.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      if (!row[x]) { x++; continue; }
      let len = 1;
      while (row[x + len]) len++;
      d += `M${n((x + left) * W)} ${n((y + top) * H)}${down.repeat(len)}v${n(H)}${up.repeat(len)}z`;
      x += len;
    }
  });
  return d;
}
