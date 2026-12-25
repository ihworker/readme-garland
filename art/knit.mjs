// Knit: everything is worked in stitches. Lettering, reindeer and snow live on one stitch grid,
// so the scene moves the way a pattern would: one stitch at a time.
import { RAIN, RAIN_MOVES, clock, n, picture, rng, sheet, swing } from "./lib.mjs";

const { trip, cycle, fallingIn } = clock(0.1);
const PALETTE = {
  light: { r: "#b3202f", d: "#8c1523", w: "#f8f5ef", g: "#1f6148", y: "#e3b23c", b: "#27507a", k: "#3a2a2a", s: "#efc3a4", i: "#cfe0ec", n: "#6d4630", ground: "r", field: "g", tree: { g: "w", w: "r" }, cord: "#9a7b57", cordLit: "#d9c19b", shadow: 0.2 },
  dark: { r: "#c23340", d: "#8f2130", w: "#f1ede4", g: "#2f7d5f", y: "#e8bd52", b: "#23416f", k: "#1b1a22", s: "#efc3a4", i: "#7fa6cf", n: "#7d5439", ground: "b", field: "b", tree: {}, cord: "#a88b66", cordLit: "#e2cda9", shadow: 0.45 },
};

/** Stitch size: width, height, and how deep the V dips. */
const GAUGE = { wide: [5, 4, 2.5], narrow: [4, 3.2, 2] };

/**
 * Colour chart to paths. Every stitch is a chevron, so neighbours close up without seams. The most
 * common colour of a full chart is laid down once as a plain sheet, and equal rows are joined, so
 * the browser draws hundreds of shapes instead of thousands.
 */
function chart(cols, rows, color, [W, H, D], p) {
  const cells = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => color(x, y))), count = {};
  let full = true;
  for (const c of cells.flat()) if (c) count[c] = (count[c] ?? 0) + 1; else full = false;
  const base = full ? Object.keys(count).sort((a, b) => count[b] - count[a])[0] : null;
  const runs = {}, open = new Map();
  for (let y = 0; y < rows; y++) {
    const next = new Map();
    for (let x = 0; x < cols; ) {
      const c = cells[y][x];
      let len = 1;
      while (x + len < cols && cells[y][x + len] === c) len++;
      if (c && c !== base) {
        const key = `${c}:${x}:${len}`, above = open.get(key);
        if (above) { above[3]++; next.set(key, above); } else { const run = [x, y, len, 1]; (runs[c] ??= []).push(run); next.set(key, run); }
      }
      x += len;
    }
    open.clear();
    next.forEach((v, k) => open.set(k, v));
  }
  const down = `l${n(W / 2)} ${n(D)} ${n(W / 2)}-${n(D)}`, up = `l-${n(W / 2)} ${n(D)}-${n(W / 2)}-${n(D)}`;
  return (base ? `<path d="M0 0H${n(cols * W)}V${n(rows * H + D)}H0Z" fill="${p[base]}"/>` : "") + Object.entries(runs).map(([c, list]) =>
    `<path d="${list.map(([x, y, len, tall]) => `M${n(x * W)} ${n(y * H)}${down.repeat(len)}v${n(H * tall)}${up.repeat(len)}z`).join("")}" fill="${p[c]}" stroke="${p[c]}" stroke-width=".35"/>`).join("");
}

const sprite = (art) => { const rows = art.replace(/^\n|\n$/g, "").split("\n"); return { rows, w: Math.max(...rows.map((l) => l.length)), h: rows.length }; };
const at = (sp, x, y) => { const c = sp.rows[y]?.[x]; return c && c !== "." ? c : null; };
const drawSprite = (sp, G, p) => chart(sp.w, sp.h, (x, y) => at(sp, x, y), G, p);

const DEER = [
  ["...ww.....ww....", "....ww...ww.....", "................"],
  [".www........www.", "ww............ww", "................"],
  ["..ww.......ww...", "..w.........w...", ".w...........w.."],
].map((legs) => sprite(`
..........w.w.w.
..........w.www.
...........ww...
...........www..
...........wwwww
w..........wwwwx
.wwwwwwwwwwww...
.wwwrwwwwwww....
.wwwrwwwwww.....
..wwrwwwwww.....
${legs.join("\n")}`));

const SLEIGH = sprite(`
.........rrr........
.......wrrrrr.......
........wwwww.......
........wsks........
........wwwww.......
yy..nn..rwwwrr......
yrrnnnnrrrwrrrww....
.rrnnnnrrrrrrr....y.
.rrrnnnrrkkyrr...yr.
.rrrrrrrrrrrrrrrrrr.
.ryrryrryrryrryrryr.
..rrrrrrrrrrrrrrrr..
...y....y....y...y.y
yyyyyyyyyyyyyyyyyyy.`);

const TREE = sprite(`
.....y.....
.....g.....
....ggg....
...gwggg...
....ggg....
...ggggg...
..gggwggg..
...ggggg...
..ggggggg..
.gwggggwgg.
ggggggggggg
.....n.....`);
const SAPLING = sprite(`
...y...
...g...
..ggg..
.ggwgg.
..ggg..
.ggggg.
ggwgggg
...n...`);
const FLAKE = sprite(`
...w...
.w.w.w.
..www..
wwwwwww
..www..
.w.w.w.
...w...`);
const STAR8 = sprite(`
..w...w..
..ww.ww..
wwwwwwwww
.www.www.
..w...w..
.www.www.
wwwwwwwww
..ww.ww..
..w...w..`);

/** Thread texture laid over the flat colours: dark where strands tuck under, light along each strand. */
function texture(id, [W, H, D]) {
  let gaps = "", shine = "", knots = "";
  for (const y of [-2 * H, -H, 0, H]) {
    gaps += `M0 ${n(y)}L${n(W / 2)} ${n(y + D)} ${W} ${n(y)}`;
    knots += `M${n(W / 2 - W * 0.2)} ${n(y + D - D * 0.4)}L${n(W / 2)} ${n(y + D + H * 0.42)} ${n(W / 2 + W * 0.2)} ${n(y + D - D * 0.4)}ZM0 ${n(y - H * 0.34)}L${n(W * 0.17)} ${n(y + D * 0.34)} 0 ${n(y + H * 0.1)}ZM${W} ${n(y - H * 0.34)}L${n(W * 0.83)} ${n(y + D * 0.34)} ${W} ${n(y + H * 0.1)}Z`;
    shine += `M${n(W * 0.16)} ${n(y + H * 0.42)}L${n(W * 0.4)} ${n(y + D * 0.62 + H * 0.5)}M${n(W * 0.84)} ${n(y + H * 0.42)}L${n(W * 0.6)} ${n(y + D * 0.62 + H * 0.5)}`;
  }
  return `<pattern id="${id}" width="${W}" height="${H}" patternUnits="userSpaceOnUse"><path d="${gaps}" fill="none" stroke="#1a0508" stroke-width="${n(W * 0.1, 2)}" opacity=".3"/><path d="${knots}" fill="#1a0508" opacity=".3"/><path d="M${n(W / 2)} 0V${H}" stroke="#1a0508" stroke-width="${n(W * 0.08, 2)}" opacity=".28"/><path d="${shine}" fill="none" stroke="#fff" stroke-width="${n(W * 0.17, 2)}" stroke-linecap="round" opacity=".24"/></pattern>`;
}
const ribbing = (id, [W, H]) => `<linearGradient id="${id}g" x2="1" y2="0"><stop offset="0" stop-color="#1a0508" stop-opacity=".5"/><stop offset=".3" stop-color="#1a0508" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".25"/><stop offset=".7" stop-color="#1a0508" stop-opacity="0"/><stop offset="1" stop-color="#1a0508" stop-opacity=".5"/></linearGradient><pattern id="${id}" width="${W}" height="${H}" patternUnits="userSpaceOnUse"><path d="M0 0H${W}V${H}H0Z" fill="url(#${id}g)"/><path d="M${n(W * 0.2)} ${n(H * 0.3)}Q${n(W / 2)} ${n(H * 0.95)} ${n(W * 0.8)} ${n(H * 0.3)}" fill="none" stroke="#1a0508" stroke-width=".5" opacity=".35"/></pattern>`;

const drop = (d, p, k = 1) => [2, 4, 6.5].map((o, i) => `<path d="${d}" transform="translate(${n(o * 0.35 * k)} ${n(o * k)})" fill="#04080f" opacity="${n(p.shadow * (0.5 - i * 0.14), 2)}"/>`).join("");
let seq = 0;
/** A knitted piece: smooth outline, charted colours inside, rounded shading at the edge. */
function piece(d, cols, rows, color, G, p, extra = "") {
  const id = `c${seq++}`;
  return `${drop(d, p)}<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${chart(cols, rows, color, G, p)}<path d="${d}" fill="url(#kt)"/>${extra}<path d="${d}" fill="none" stroke="#14060a" stroke-width="7" opacity=".13"/><path d="${d}" fill="none" stroke="#14060a" stroke-width="3" opacity=".16"/></g>`.replace(/(\.\d)00/g, "$1");
}
const cuff = (x, y, w, h, c, p) => `<path d="M${x} ${y + 2}Q${x} ${y} ${x + 2} ${y}H${x + w - 2}Q${x + w} ${y} ${x + w} ${y + 2}V${y + h - 2}Q${x + w} ${y + h} ${x + w - 2} ${y + h}H${x + 2}Q${x} ${y + h} ${x} ${y + h - 2}Z" fill="${p[c]}"/><path d="M${x} ${y}h${w}v${h}h-${w}Z" fill="url(#rb)"/><path d="M${x} ${y + h}h${w}" stroke="#14060a" stroke-width="1.200" opacity=".25"/>`.replace(/(\.\d)00/g, "$1");

function pompom(r, x, y, R, a, b, strands = R * 12) {
  let one = "", two = "";
  for (let i = 0; i < strands; i++) {
    const t = r.range(0, 2 * Math.PI), from = R * r.range(0, 0.55), to = R * r.range(0.78, 1.06);
    const d = `M${n(Math.cos(t) * from)} ${n(Math.sin(t) * from)}L${n(Math.cos(t + r.range(-0.12, 0.12)) * to)} ${n(Math.sin(t + r.range(-0.12, 0.12)) * to)}`;
    if (i % 3) one += d; else two += d;
  }
  return `<g transform="translate(${n(x)} ${n(y)})" stroke-linecap="round" fill="none"><circle r="${n(R * 0.8)}" fill="${a}" stroke="none"/><path d="${two}" stroke="${b}" stroke-width="1.300"/><path d="${one}" stroke="${a}" stroke-width="1.300"/><path d="${two}" stroke="${b}" stroke-width=".6" opacity=".7"/></g>`.replace(/(\.\d)00/g, "$1");
}

const peg = (x, y, rot = 0) => `<g transform="translate(${n(x)} ${n(y)})rotate(${rot})"><path d="M-2.800-6H-.4V11H-2.800Z" fill="#d8b27c"/><path d="M.4-6H2.800V11H.4Z" fill="#b98f58"/><path d="M-3.400-.6H3.400" stroke="#7d8790" stroke-width="1.600"/></g>`.replace(/(\.\d)00/g, "$1");

/** Bundles of yarn along an edge; dir is 'down', 'left' or 'right'. */
function fringe(r, x, y, len, count, gap, dir, colors, p) {
  const by = {};
  for (let i = 0; i < count; i++) {
    const c = colors[i % colors.length];
    for (const s of [-1.6, 0, 1.6]) {
      const l = len * r.range(0.82, 1.05), bend = r.range(-2.4, 2.4), a = i * gap + s;
      const d = dir === "down" ? `M${n(x + a)} ${n(y)}q${n(bend)} ${n(l * 0.5)} ${n(s * 0.7 + bend * 0.4)} ${n(l)}` : `M${n(x)} ${n(y + a)}q${n((dir === "left" ? -1 : 1) * l * 0.5)} ${n(bend)} ${n((dir === "left" ? -1 : 1) * l)} ${n(s * 0.7 + bend * 0.4)}`;
      by[c] = (by[c] ?? "") + d;
    }
  }
  return Object.entries(by).map(([c, d]) => `<path d="${d}" fill="none" stroke="#14060a" stroke-width="2.600" opacity=".35" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${p[c]}" stroke-width="1.900" stroke-linecap="round"/>`).join("").replace(/(\.\d)00/g, "$1");
}

const STILL = `${RAIN}.go{transform:translateX(var(--rest))}.l1,.l2,.x0,.x1{opacity:0}`;
const FRAME = (from, to) => (t) => `opacity:${t >= from && t < to ? 1 : 0}`;
const MOTION = [
  cycle("z", 6, 20, (t) => `transform:rotate(${n(2.2 * swing(t), 2)}deg)`, { variants: { z1: 0.25, z2: 0.5, z3: 0.75 } }),
  ".f{animation-name:f}@keyframes f{from{transform:translateY(var(--a))}to{transform:translateY(var(--b))}}.go{animation-name:go}@keyframes go{from{transform:translateX(var(--a))}to{transform:translateX(var(--b))}}",
  ...[0, 1, 2].map((i) => cycle(`l${i}`, 0.6, 3, FRAME(i / 3, (i + 1) / 3), { run: 23 })),
  // A firework: open at rest, then dark, then a spark, a small burst and open again.
  cycle("x0", 4, 20, FRAME(0.6, 0.75)), cycle("x1", 4, 20, FRAME(0.75, 0.9)), cycle("x2", 4, 20, (t) => `opacity:${t < 0.42 || t >= 0.9 ? 1 : 0}`),
  cycle("e", 4, 10, (t) => `opacity:${n(0.22 + 0.17 * swing(t), 2)}`, { variants: { e1: 0.3, e2: 0.6 } }),
  RAIN_MOVES,
].join("\n");

const open = (w, h, G, defs = "") => sheet(w, h, STILL, MOTION, texture("kt", G) + ribbing("rb", G) + defs);

/** Snow that falls inside the fabric: single stitches dropping one row at a time. */
function stitchSnow(r, cols, rows, count, G, p, color = "w") {
  const [W, H, D] = G, steps = rows + 2;
  let s = "";
  for (let i = 0; i < count; i++) {
    const x = r.int(1, cols - 2), y = r.int(0, rows - 1), t = trip((steps * r.int(2, 5)) / 10, (y + 1) / steps, steps);
    s += `<path class="f" style="--a:${n(-(y + 1) * H)}px;--b:${n((steps - y - 1) * H)}px;${t.style}" d="M${n(x * W)} ${n(y * H)}l${n(W / 2)} ${n(D)} ${n(W / 2)}-${n(D)}v${n(H)}l-${n(W / 2)} ${n(D)}-${n(W / 2)}-${n(D)}z"/>`;
  }
  return `<g fill="${p[color]}">${s}</g>`;
}

/** Santa and two reindeer, crossing the band stitch by stitch. The loop starts with them already in view. */
function ride(cols, y, G, p, restAt) {
  const [W, H] = G, gap = 4;
  const total = SLEIGH.w + 2 * (DEER[0].w + gap);
  const paint = { ...p, x: p.field === "g" ? p.y : p.r };
  const place = (sx, sy, body) => `<g transform="translate(${n(sx * W)} ${n(sy * H)})">${body}</g>`;
  const deer = (sx, lag) => place(sx, y - (lag ? 1 : 0), DEER.map((f, i) => `<g class="l${(i + 2 + lag) % 3}">${drawSprite(f, G, paint)}</g>`).join(""));
  const rein = chart(total, 1, (x) => (x >= SLEIGH.w - 1 && x < SLEIGH.w + 2 * gap + DEER[0].w && (x < SLEIGH.w + gap + 1 || x > SLEIGH.w + gap + DEER[0].w - 4) ? "y" : null), G, p);
  const team = place(0, y, drawSprite(SLEIGH, G, p)) + place(0, y + 7, rein) + deer(SLEIGH.w + gap, 0) + deer(SLEIGH.w + 2 * gap + DEER[0].w, 1);
  const travel = cols + total + 8;
  const from = (-total - 2) * W, t = trip(travel / 10, (restAt + total + 2) / travel);
  return `<g class="go" style="--rest:${n(restAt * W)}px;--a:${n(from)}px;--b:${n(from + travel * W)}px;${t.style}">${team}</g>`;
}

/** The banner. Its size is fixed; the greeting is counted out to fit when the lettering is built. */
const BANNER = { wide: { stitch: [4, 3.2, 2], cols: 134, rows: 30 }, narrow: { stitch: [3.8, 3.05, 1.9], cols: 90, rows: 40 } };
function banner(p, narrow, bg = p.ground) {
  const { stitch: G, cols, rows } = BANNER[narrow ? "narrow" : "wide"], [W, H, D] = G;
  const border = (x, y) => {
    const m = ((x - Math.floor(cols / 2)) % 8 + 8) % 8, row = y < 5 ? y : rows - 1 - y;
    if (row === 0) return "w";
    if (row === 1) return bg;
    if (row === 2) return m % 4 === 0 ? "y" : "g";
    if (row === 3) return m % 4 === 0 || m % 4 === 2 ? "g" : "w";
    if (row === 4) return m % 4 === 2 ? "w" : bg;
    return null;
  };
  const w = cols * W, h = rows * H + D, d = `M0 0H${w}V${n(h - D)}H0Z`, letters = (extra) => `<use href="#words" ${extra}/>`;
  return {
    w, h,
    body: `${drop(d, p, 1.1)}${fringe(rng(3), W, h - D - 1, narrow ? 9 : 13, Math.floor(cols / 2), 2 * W, "down", ["w", bg], p)}<clipPath id="bn"><path d="${d}"/></clipPath><clipPath id="bs"><path d="M0 ${n(5 * H)}H${w}V${n((rows - 5) * H)}H0Z"/></clipPath><g clip-path="url(#bn)">${chart(cols, rows, (x, y) => border(x, y) ?? bg, G, p)}<g clip-path="url(#bs)" opacity=".6"><g transform="translate(0 ${n(5 * H)})">${stitchSnow(rng(8), cols, rows - 10, narrow ? 22 : 34, G, p, "i")}</g></g>${letters(`y="${H}" fill="${bg === "r" ? p.d : p.k}"`)}${letters(`fill="${p.w}"`)}<path d="${d}" fill="url(#kb)"/><path d="${d}" fill="none" stroke="#14060a" stroke-width="6" opacity=".12"/></g>`,
  };
}
const WORDS = (narrow) => `<path id="words" d="{{greeting}}"/>${texture("kb", BANNER[narrow ? "narrow" : "wide"].stitch)}`;

/** Charts for the small pieces on the line. */
const mod = (a, b) => ((a % b) + b) % b;
function stocking(G, p) {
  const d = "M1.5 8H43.5V46C43.5 53 47.5 57 53.5 61 62.5 67 61.5 82 50.5 86 37.5 91 17.5 86 8.5 75 1.5 66 1.5 58 1.5 50Z";
  const c = (x, y) => {
    const X = x * G[0], Y = y * G[1];
    if (Math.hypot(X - 55, Y - 76) < 14) return "w";
    if (Math.hypot(X, Y - 66) < 15) return "w";
    if (y >= 6 && y < 15) return at(STAR8, mod(x, 10), y - 6) ? "w" : "g";
    if (y === 5 || y === 15) return "y";
    return mod(x + (y % 4 ? 2 : 0), 4) === 0 && y % 2 === 0 && y > 16 ? "w" : "g";
  };
  return piece(d, 14, 24, c, G, p) + cuff(-2.5, 0, 50, 15, "w", p);
}
function mitten(G, p, base = "b", trim = "w") {
  const d = "M7 14H41V48C41 64 34 72 24 72 14 72 7 64 7 50V46C1 48-7 44-8 36-9 28-4 26 0 31L7 38Z";
  const c = (x, y) => {
    const X = x - 1;
    if (y >= 6 && y < 13) return at(FLAKE, mod(X, 8), y - 6) ? trim : base;
    if (y === 4 || y === 14) return mod(x, 2) ? trim : base;
    return y > 15 && mod(x + y, 4) === 0 && y % 2 === 0 ? trim : base;
  };
  return piece(d, 10, 20, c, G, p, "").replace(/<g clip-path="([^"]+)">/, `<g clip-path="$1"><path d="M-10 0H50V80H-10Z" fill="${p[base]}"/>`) + cuff(4, 2, 40, 14, trim, p);
}
function hat(r, G, p, base = "r", trim = "w") {
  const d = "M2 46C2 18 16 4 34 4S66 18 66 46Z";
  const c = (x, y) => {
    if (y === 10 || y === 3) return mod(x, 2) ? "y" : base;
    if (y >= 5 && y <= 8) { const m = mod(x, 6), t = y - 5; return m === 3 || (t === 1 && m > 1 && m < 5) || (t >= 2 && m > 0 && m < 6 && !(t === 3 && m === 3)) ? "g" : trim; }
    return base;
  };
  return pompom(r, 34, 0, 12, p[trim], base === "r" ? "#d9cfc0" : "#c3cfdb") + piece(d, 14, 13, c, G, p) + cuff(-2, 40, 72, 14, trim, p);
}
function sweater(G, p, base = "g") {
  const d = "M24 4C30 9 42 9 48 4L62 10 80 50 66 57 57 38V72H15V38L6 57-8 50 10 10Z";
  const c = (x, y) => {
    const cx = x + 0.5 - 36 / G[0];
    if (y >= 3 && y <= 6) return mod(x + (y % 2 ? 0 : 2), 4) < 1 ? "y" : y === 6 || y === 3 ? "w" : "r";
    if (y >= 8 && y < 16) { const c0 = at(SAPLING, Math.floor(cx + 3.5), y - 8); if (c0) return c0 === "g" ? "w" : c0 === "w" ? "r" : c0; }
    return base;
  };
  return piece(d, 17, 19, c, G, p, "").replace(/<g clip-path="([^"]+)">/, `<g clip-path="$1"><path d="M-10 0H84V80H-10Z" fill="${p[base]}"/>`) + cuff(15, 66, 42, 9, "w", p) + `<path d="M24 4C30 11 42 11 48 4" fill="none" stroke="${p.r}" stroke-width="4.5"/>` + `<g transform="translate(66 57)rotate(-27)">${cuff(-1, -7, 17, 8, "w", p)}</g><g transform="translate(6 57)rotate(27)">${cuff(-16, -7, 17, 8, "w", p)}</g>`;
}

/** Coloured fairy lights along the line. */
const LIGHTS = ["#e2323f", "#ffc93c", "#2f9e5f", "#3b82c4"];
const bulbs = (xs, sag, p) => xs.map((x, i) => `<g transform="translate(${n(x)} ${n(sag(x))})rotate(${(i % 3) * 7 - 7})"><g opacity="${p.ground === "b" ? 1 : 0.35}"><circle cy="9" r="9" fill="${LIGHTS[i % 4]}" opacity=".22" class="e e${i % 3}"/></g><path d="M-1.700-.5H1.700V3.500H-1.700Z" fill="#35523f"/><path d="M0 3C3.200 3 3.900 6.500 3.100 9 2.400 11.400 1 13 0 13.600-1 13-2.400 11.400-3.100 9-3.900 6.500-3.200 3 0 3Z" fill="${LIGHTS[i % 4]}"/><path d="M-1.500 5.200Q-2.400 7.500-1.300 10" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".75"/></g>`).join("").replace(/(\.\d)00/g, "$1");

const hung = (x, y, dx, body, i, s = 1) => `<g transform="translate(${n(x)} ${n(y)})"><g class="z z${i % 4}"><g transform="translate(${n(-dx * s)} 4)scale(${s})">${body}</g></g>${peg(0, 0)}</g>`;

function christmasTop({ theme, narrow }) {
  seq = 0;
  const p = PALETTE[theme], G = narrow ? GAUGE.narrow : GAUGE.wide, r = rng(17);
  const [w, h] = narrow ? [360, 158] : [880, 160];
  const sag = (x) => (narrow ? 8 : 10) + (narrow ? 12 : 22) * (1 - ((2 * x) / w - 1) ** 2);
  const cord = `M-4 ${n(sag(0))}Q${w / 2} ${n(2 * sag(w / 2) - sag(0))} ${w + 4} ${n(sag(w))}`;
  const line = `<path d="${cord}" fill="none" stroke="${p.cord}" stroke-width="2.200"/><path d="${cord}" fill="none" stroke="${p.cordLit}" stroke-width="1.300" stroke-dasharray="2.500 2.500"/>`.replace(/(\.\d)00/g, "$1");
  const b = banner(p, narrow);
  const fit = Math.min(1, (narrow ? w - 14 : 536) / b.w), bw = b.w * fit;
  const bx = (w - bw) / 2, by = narrow ? 22 : 30;
  const pegs = (narrow ? [0.06, 0.5, 0.94] : [0.04, 0.35, 0.65, 0.96]).map((k) => peg(bx + bw * k, sag(bx + bw * k))).join("");
  const alt = p.ground === "b" ? "r" : "b";
  const side = narrow ? "" :
    hung(42, sag(42), 24, stocking(G, p), 0) + hung(128, sag(128), 24, mitten(G, p, alt), 1) +
    hung(w - 128, sag(w - 128), 24, mitten(G, p, alt), 2) + hung(w - 46, sag(w - 46), 36, sweater(G, p), 3, 0.98);
  return (open(w, h, G, WORDS(narrow)) + line + side + `<g transform="translate(${n(bx)} ${by})scale(${n(fit, 3)})">${b.body}</g>` + pegs + (narrow ? "" : bulbs([85, 166, 714, 795], sag, p)) + "</svg>");
}

/** A scarf laid across the page with the whole ride knitted into it. */
function scarf(cols, G, p, narrow, restAt) {
  const [W, H, D] = G, rows = narrow ? 34 : 37, w = cols * W, h = rows * H;
  const bg = p.field, snowline = rows - 7;
  const r = rng(narrow ? 5 : 2);
  const stars = new Set();
  for (let i = 0; i < cols / 12; i++) stars.add(`${r.int(2, cols - 3)},${r.int(6, 13)}`);
  const trees = [];
  for (let x = 3, i = 0; x < cols - 12; x += r.int(11, 19), i++) trees.push([r() < 0.55 ? TREE : SAPLING, x]);
  const edge = (x, row) => {
    const m = mod(x - Math.floor(cols / 2), 12);
    if (row === 0) return "w";
    if (row === 1) return mod(x, 2) ? "g" : "w";
    if (row === 2) return "w";
    if (row === 3) return m % 4 === 0 ? "y" : bg;
    return null;
  };
  const back = (x, y) => {
    const e = edge(x, y < 4 ? y : rows - 1 - y);
    if (e) return e;
    if (y >= snowline) return y === snowline && mod(x * 7, 11) < 3 ? bg : y > snowline + 1 && mod(x + 2 * y, 9) === 0 ? "i" : "w";
    for (const [t, tx] of trees) { const c = at(t, x - tx, y - (snowline + 1 - t.h)); if (c) return p.tree[c] ?? c; }
    if (stars.has(`${x},${y}`)) return "y";
    return bg;
  };
  const d = `M0 0H${w}V${n(h)}H0Z`;
  const ends = Math.floor(rows / 2);
  return {
    w, h,
    body: `${drop(d, p, 1.1)}${fringe(rng(4), 1, H, narrow ? 12 : 20, ends, 2 * H, "left", ["w", bg], p)}${fringe(rng(6), w - 1, H, narrow ? 12 : 20, ends, 2 * H, "right", ["w", bg], p)}<clipPath id="sc"><path d="${d}"/></clipPath><clipPath id="sk"><path d="M0 ${4 * H}H${w}V${n(snowline * H)}H0Z"/></clipPath><g clip-path="url(#sc)">${chart(cols, rows, back, G, p)}<g clip-path="url(#sk)" opacity=".85"><g transform="translate(0 ${4 * H})">${stitchSnow(rng(21), cols, snowline - 4, narrow ? 16 : 34, G, p, "w")}</g></g>${ride(cols, 5, G, p, restAt)}<path d="${d}" fill="url(#kt)"/><path d="${d}" fill="none" stroke="#14060a" stroke-width="8" opacity=".1"/></g>`.replace(/(\.\d)00/g, "$1"),
  };
}

function christmasBottom({ theme, narrow }) {
  seq = 0;
  const p = PALETTE[theme], G = narrow ? GAUGE.narrow : GAUGE.wide;
  const [w, h] = narrow ? [360, 126] : [880, 166];
  const s = scarf(narrow ? 82 : 166, G, p, narrow, narrow ? 12 : 52);
  return (open(w, h, G) + `<g transform="translate(${n((w - s.w) / 2)} 6)">${s.body}</g></svg>`);
}

/** The owner's header puts on a line of knits, lights and a scarf. */
function christmasHeader({ theme, narrow, room }) {
  seq = 0;
  const p = PALETTE[theme], G = narrow ? GAUGE.narrow : GAUGE.wide, r = rng(31), w = narrow ? 440 : 880, { above } = room;
  const s = scarf(narrow ? 100 : 166, G, p, narrow, narrow ? 20 : 52), rise = narrow ? 126 : 158;
  let snow = "";
  for (let i = 0; i < (narrow ? 16 : 30); i++) {
    const f = fallingIn(r, w, [22, 36]);
    snow += `<g ${f.attrs}><use href="#kf" transform="translate(${n(f.x)} 0)scale(${n(r.range(0.2, 0.42), 2)})"/></g>`;
  }
  const wool = theme === "light" ? ["#c3d6e6", "#9dbbd4"] : ["#ffffff", "#c9d8e8"], alt = p.ground === "b" ? "r" : "b";
  const sag = (x) => (narrow ? 9 : 12) + (narrow ? 12 : 20) * (1 - ((2 * x) / w - 1) ** 2);
  const cord = `M-4 ${sag(0)}Q${w / 2} ${narrow ? 33 : 52} ${w + 4} ${sag(0)}`;
  const cap = `<g transform="translate(0 8)">${hat(rng(5), G, p)}</g>`;
  const things = (narrow
    ? [[52, 24, mitten(G, p, alt), 0.56], [122, 24, stocking(G, p), 0.56], [220, 34, cap, 0.62], [318, 36, sweater(G, p, alt), 0.56], [388, 24, mitten(G, p, alt), 0.56]]
    : [[96, 24, mitten(G, p, alt), 0.62], [176, 24, stocking(G, p), 0.62], [262, 36, sweater(G, p), 0.62], [440, 34, cap, 0.72], [618, 36, sweater(G, p, alt), 0.62], [704, 24, stocking(G, p), 0.62], [784, 24, mitten(G, p, alt), 0.62]])
    .map(([x, dx, body, k], i) => hung(x, sag(x), dx, body, i, k)).join("");
  const lights = narrow ? [20, 86, 158, 188, 254, 284, 354, 420] : [30, 62, 136, 220, 305, 345, 385, 495, 535, 575, 661, 744, 826, 856];
  return open(w, "{{total}}", G, `<g id="kf">${pompom(rng(77), 0, 0, 9, ...wool)}</g><clipPath id="hc"><path d="M0 0H${w}V{{height}}H0Z"/></clipPath>`) + picture(w, above) +
    `<g transform="translate(0 ${above})" clip-path="url(#hc)"><g style="--h:{{height}}">${snow}</g></g>` +
    `<path d="${cord}" fill="none" stroke="${p.cord}" stroke-width="2.2"/><path d="${cord}" fill="none" stroke="${p.cordLit}" stroke-width="1.3" stroke-dasharray="2.5 2.5"/>` + things + bulbs(lights, sag, p) +
    `<g transform="translate(${n((w - s.w) / 2)} {{total}})"><g transform="translate(0-${rise})">${s.body}</g></g></svg>`;
}

// ---------------------------------------------------------------- New Year

/** A small pennant with one digit of the year counted into it. */
function pennant(G, p, i, base, trim) {
  const [W, H] = G, cols = 12, rows = 21, w = cols * W, h = rows * H;
  const d = `M0 0H${n(w)}V${n(h * 0.78)}L${n(w / 2)} ${n(h)} 0 ${n(h * 0.78)}Z`;
  const c = (x, y) => (y === 1 || y === 3 ? trim : y === 2 ? (x % 2 ? "y" : base) : y > 15 && Math.abs(x - 5.5) < 1 + (20 - y) * 0.2 && y % 2 ? "y" : base);
  return piece(d, cols, rows, c, G, p).replace(/<path d="[^"]*" fill="url\(#kt\)"\/>/, (tex) => `<g transform="translate(${2 * W} ${5 * H})"><path d="{{digit${i}}}" transform="translate(0 ${H})" fill="${p.k}" opacity=".55"/><path d="{{digit${i}}}" fill="${p.w}"/></g>${tex}`);
}

const SPARKS = [
  sprite(`
.....
..#..
.###.
..#..
.....`),
  sprite(`
....#....
.#..#..#.
..#...#..
....#....
##.###.##
....#....
..#...#..
.#..#..#.
....#....`),
  sprite(`
......#......
..#...#...#..
...#.....#...
.#....#....#.
...#..#..#...
.............
###.##.##.###
.............
...#..#..#...
.#....#....#.
...#.....#...
..#...#...#..
......#......`),
];
/** A firework in three frames; the still version shows it open. */
const spark = (x, y, c, G, p, lag) => `<g>${SPARKS.map((f, i) => `<g class="x${i}" style="animation-delay:-${lag}s" transform="translate(${n((x - (f.w - 1) / 2) * G[0])} ${n((y - (f.h - 1) / 2) * G[1])})">${chart(f.w, f.h, (cx, cy) => (at(f, cx, cy) ? c : null), G, p)}</g>`).join("")}</g>`;

const HOUSES = [
  sprite(`
.....w.....
....www....
...wwwww...
..wwwwwww..
.wwRRRRRww.
.RRRRRRRRR.
.RyyRRRyyR.
.RyyRRRyyR.
.RRRRkRRRR.
.RRRRkRRRR.`),
  sprite(`
...ww....
..wwww...
.wwwwww..
wwwwwwww.
.GGGGGG..
.GyGGyG..
.GGGGGG..
.GyGGyG..
.GGGGGG..
.GyGGkG..
.GGGGkG..`),
  sprite(`
.wwwwwwwwwww.
wwwwwwwwwwwww
.YYYYYYYYYYY.
.YkkYYYYYkkY.
.YkkYYkYYkkY.
.YYYYYkYYYYY.`),
];

/** Midnight on a scarf: a street with lit windows and fireworks above it. */
function midnight(cols, G, p, narrow) {
  const [W, H] = G, rows = narrow ? 46 : 37, w = cols * W, h = rows * H, bg = p.party, line = rows - 7, r = rng(narrow ? 5 : 9);
  const tone = { R: bg === "r" ? "b" : "r", G: "g", Y: "i" };
  const street = [];
  for (let x = 2, i = 0; x < cols - 13; i++) { const s = HOUSES[(i * 2 + 1) % 3]; street.push([s, x]); x += s.w + r.int(1, narrow ? 3 : 6); }
  const edge = (x, row) => (row === 0 || row === 2 ? "w" : row === 1 ? (mod(x, 4) < 2 ? "y" : bg) : null);
  const back = (x, y) => {
    const e = edge(x, y < 3 ? y : rows - 1 - y);
    if (e) return e;
    if (y >= line) return y === line && mod(x * 5, 9) < 2 ? bg : "w";
    for (const [s, sx] of street) { const c = at(s, x - sx, y - (line - s.h)); if (c) return tone[c] ?? c; }
    return bg;
  };
  const d = `M0 0H${w}V${n(h)}H0Z`, sky = narrow
    ? [[14, 24, "y", 0.4], [40, 22, "w", 1.8], [66, 24, "i", 2.8]]
    : [[14, 12, "y", 0.4], [38, 13, "i", 1.6], [62, 11, "w", 2.4], [86, 13, "y", 3], [108, 11, "i", 1.2], [130, 13, "w", 2.2], [152, 12, "y", 0.8]];
  const year = narrow ? [0, 1, 2, 3].map((i) => `<g transform="translate(${n((Math.floor(cols / 2) - 20 + i * 10) * W)} ${n(6 * H)})"><path d="{{digit${i + 1}}}" fill="${p.y}"/></g>`).join("") : "";
  const ends = Math.floor(rows / 2), knots = ["w", bg];
  return {
    w, h,
    body: `${drop(d, p, 1.1)}${fringe(rng(4), 1, H, narrow ? 12 : 20, ends, 2 * H, "left", knots, p)}${fringe(rng(6), w - 1, H, narrow ? 12 : 20, ends, 2 * H, "right", knots, p)}<clipPath id="sc"><path d="${d}"/></clipPath><clipPath id="sk"><path d="M0 ${n(3 * H)}H${w}V${n(line * H)}H0Z"/></clipPath><g clip-path="url(#sc)">${chart(cols, rows, back, G, p)}<g clip-path="url(#sk)"><g transform="translate(0 ${n(3 * H)})" opacity=".7">${stitchSnow(rng(21), cols, line - 3, narrow ? 12 : 26, G, p, "w")}</g>${sky.map(([x, y, c, lag]) => spark(x, y, c, G, p, lag)).join("")}</g>${year}<path d="${d}" fill="url(#kt)"/><path d="${d}" fill="none" stroke="#14060a" stroke-width="8" opacity=".1"/></g>`,
  };
}

const PARTY = { light: { ground: "b", party: "b" }, dark: { ground: "r", party: "r" } };

function newYearTop({ theme, narrow }) {
  seq = 0;
  const p = { ...PALETTE[theme], ...PARTY[theme] }, G = GAUGE.wide, [w, h] = narrow ? [360, 158] : [880, 160];
  const sag = (x) => (narrow ? 8 : 10) + (narrow ? 12 : 22) * (1 - ((2 * x) / w - 1) ** 2);
  const cord = `M-4 ${n(sag(0))}Q${w / 2} ${n(2 * sag(w / 2) - sag(0))} ${w + 4} ${n(sag(w))}`;
  const b = banner(p, narrow), fit = Math.min(1, (narrow ? w - 14 : 536) / b.w), bw = b.w * fit, bx = (w - bw) / 2, by = narrow ? 22 : 30;
  const pegs = (narrow ? [0.06, 0.5, 0.94] : [0.04, 0.35, 0.65, 0.96]).map((k) => peg(bx + bw * k, sag(bx + bw * k))).join("");
  const other = p.ground === "b" ? "r" : "b";
  const flags = narrow ? "" : [[46, 1, other, "w"], [122, 2, "g", "w"], [w - 122, 3, "g", "w"], [w - 46, 4, other, "w"]].map(([x, i, base, trim]) => hung(x, sag(x), 30, pennant(G, p, i, base, trim), i)).join("");
  return open(w, h, G, WORDS(narrow)) + `<path d="${cord}" fill="none" stroke="${p.cord}" stroke-width="2.2"/><path d="${cord}" fill="none" stroke="${p.cordLit}" stroke-width="1.3" stroke-dasharray="2.5 2.5"/>` + flags + `<g transform="translate(${n(bx)} ${by})scale(${n(fit, 3)})">${b.body}</g>` + pegs + (narrow ? "" : bulbs([84, 164, 716, 796], sag, p)) + "</svg>";
}

function newYearBottom({ theme, narrow }) {
  seq = 0;
  const p = { ...PALETTE[theme], ...PARTY[theme] }, G = narrow ? GAUGE.narrow : GAUGE.wide, [w, h] = narrow ? [360, 164] : [880, 166];
  const s = midnight(narrow ? 82 : 166, G, p, narrow);
  return open(w, h, G) + `<g transform="translate(${n((w - s.w) / 2)} 6)">${s.body}</g></svg>`;
}

function newYearHeader({ theme, narrow, room }) {
  seq = 0;
  const p = { ...PALETTE[theme], ...PARTY[theme] }, G = narrow ? GAUGE.narrow : GAUGE.wide, r = rng(31), w = narrow ? 440 : 880, { above } = room;
  const s = midnight(narrow ? 100 : 166, G, { ...p }, false), rise = narrow ? 126 : 158, other = p.ground === "b" ? "r" : "b";
  const wool = theme === "light" ? ["#c3d6e6", "#9dbbd4"] : ["#ffffff", "#c9d8e8"];
  let snow = "";
  for (let i = 0; i < (narrow ? 16 : 30); i++) {
    const f = fallingIn(r, w, [22, 36]);
    snow += `<g ${f.attrs}><use href="#kf" transform="translate(${n(f.x)} 0)scale(${n(r.range(0.2, 0.42), 2)})"/></g>`;
  }
  const sag = (x) => (narrow ? 9 : 12) + (narrow ? 12 : 20) * (1 - ((2 * x) / w - 1) ** 2);
  const cord = `M-4 ${sag(0)}Q${w / 2} ${narrow ? 33 : 52} ${w + 4} ${sag(0)}`, k = narrow ? 0.5 : 0.62;
  const things = (narrow ? [[82, 1], [172, 2], [268, 3], [358, 4]] : [[176, 1], [352, 2], [528, 3], [704, 4]]).map(([x, i]) => hung(x, sag(x), 12 * G[0] / 2, pennant(G, p, i, i % 2 ? other : "g", "w"), i, k)).join("");
  const lights = narrow ? [30, 126, 220, 314, 410] : [40, 84, 128, 226, 264, 302, 402, 440, 478, 578, 616, 654, 752, 796, 840];
  return open(w, "{{total}}", G, `<g id="kf">${pompom(rng(77), 0, 0, 9, ...wool)}</g><clipPath id="hc"><path d="M0 0H${w}V{{height}}H0Z"/></clipPath>`) + picture(w, above) +
    `<g transform="translate(0 ${above})" clip-path="url(#hc)"><g style="--h:{{height}}">${snow}</g></g><path d="${cord}" fill="none" stroke="${p.cord}" stroke-width="2.2"/><path d="${cord}" fill="none" stroke="${p.cordLit}" stroke-width="1.3" stroke-dasharray="2.5 2.5"/>` + things + bulbs(lights, sag, p) +
    `<g transform="translate(${n((w - s.w) / 2)} {{total}})"><g transform="translate(0-${rise})">${s.body}</g></g></svg>`;
}

export const draw = {
  christmas: { top: christmasTop, bottom: christmasBottom, header: christmasHeader },
  "new-year": { top: newYearTop, bottom: newYearBottom, header: newYearHeader },
};
