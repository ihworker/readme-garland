// Sketch 3, "Knit": everything is worked in stitches. Lettering, reindeer and snow live on one stitch grid,
// so the scene moves the way a pattern would: one stitch at a time.
import { rng, n, outline, tidy } from "./lib.mjs";

const PALETTE = {
  light: { r: "#b3202f", d: "#8c1523", w: "#f8f5ef", g: "#1f6148", y: "#e3b23c", b: "#27507a", k: "#3a2a2a", s: "#efc3a4", i: "#cfe0ec", n: "#6d4630", ground: "r", field: "g", tree: { g: "w", w: "r" }, cord: "#9a7b57", cordLit: "#d9c19b", shadow: 0.2 },
  dark: { r: "#c23340", d: "#8f2130", w: "#f1ede4", g: "#2f7d5f", y: "#e8bd52", b: "#23416f", k: "#1b1a22", s: "#efc3a4", i: "#7fa6cf", n: "#7d5439", ground: "b", field: "b", tree: {}, cord: "#a88b66", cordLit: "#e2cda9", shadow: 0.45 },
};

/** Stitch size: width, height, and how deep the V dips. */
const GAUGE = { wide: [5, 4, 2.5], narrow: [4, 3.2, 2] };

/** Colour chart to paths. Every stitch is a chevron, so neighbours close up without seams. */
function chart(cols, rows, color, [W, H, D], p) {
  const runs = {};
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; ) {
      const c = color(x, y);
      let len = 1;
      while (x + len < cols && color(x + len, y) === c) len++;
      if (c) (runs[c] ??= []).push([x, y, len]);
      x += len;
    }
  const down = `l${n(W / 2)} ${n(D)} ${n(W / 2)}-${n(D)}`, up = `l-${n(W / 2)} ${n(D)}-${n(W / 2)}-${n(D)}`;
  return Object.entries(runs).map(([c, list]) =>
    `<path d="${list.map(([x, y, len]) => `M${n(x * W)} ${n(y * H)}${down.repeat(len)}v${n(H)}${up.repeat(len)}z`).join("")}" fill="${p[c]}" stroke="${p[c]}" stroke-width=".35"/>`).join("");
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

/** Is (px,py) inside the outline? Nonzero winding over flattened contours. */
function raster(d) {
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
        segs.push([x, y, nx, ny]); [x, y] = [nx, ny];
      }
    }
  }
  return (px, py) => {
    let wind = 0;
    for (const [x0, y0, x1, y1] of segs)
      if (y0 <= py !== y1 <= py && px < x0 + ((py - y0) / (y1 - y0)) * (x1 - x0)) wind += y1 > y0 ? 1 : -1;
    return wind !== 0;
  };
}

/** Lettering counted out in stitches. */
function lettering(greeting, font, rows) {
  const o = outline(greeting, font, rows, { decimals: 3 });
  const inside = raster(o.d);
  const x0 = Math.floor(o.box[0]), y0 = Math.floor(o.box[1]), w = Math.ceil(o.box[2]) - x0, h = Math.ceil(o.box[3]) - y0;
  const map = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => inside(x0 + x + 0.5, y0 + y + 0.5)));
  return { w, h, has: (x, y) => Boolean(map[y]?.[x]) };
}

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

const css = (calm) => calm ? "" : `
.z{animation:z 5.500s ease-in-out infinite;transform-origin:0 0}.z1{animation-duration:6.400s;animation-delay:-2s}.z2{animation-duration:5.900s;animation-delay:-3.700s}.z3{animation-duration:6.900s;animation-delay:-1.200s}
.f{animation:f linear infinite}.go{animation:go var(--d) steps(var(--n)) infinite}
.l0{animation:l .54s steps(1) infinite}.l1{animation:l .54s steps(1) -.18s infinite}.l2{animation:l .54s steps(1) -.36s infinite}
.e{animation:e 3.600s ease-in-out infinite}.e1{animation-delay:-1.200s}.e2{animation-delay:-2.400s}.t{animation:t linear infinite}
@keyframes z{0%,100%{transform:rotate(-2.200deg)}50%{transform:rotate(2.200deg)}}
@keyframes f{to{transform:translateY(var(--y))}}
@keyframes go{to{transform:translateX(var(--x))}}
@keyframes l{0%{opacity:1}33.300%,100%{opacity:0}}
@keyframes e{0%,100%{opacity:.4}50%{opacity:.08}}
@keyframes t{to{transform:translate(var(--x),var(--y))}}`.replace(/(\.\d)00/g, "$1");

const open = (w, h, calm, label, G) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"><style>${css(calm)}</style><defs>${texture("kt", G)}${ribbing("rb", G)}</defs>`;

/** Snow that falls inside the fabric: single stitches dropping one row at a time. */
function stitchSnow(r, cols, rows, count, G, p, calm, color = "w") {
  const [W, H, D] = G;
  let s = "";
  for (let i = 0; i < count; i++) {
    const x = r.int(1, cols - 2), y = calm ? r.int(0, rows - 1) : -1, time = r.range(5.5, 11);
    s += `<path ${calm ? "" : `class="f" style="--y:${n((rows + 2) * H)}px;animation-duration:${n(time)}s;animation-timing-function:steps(${rows + 2});animation-delay:-${n(r.range(0, time))}s" `}d="M${n(x * W)} ${n(y * H)}l${n(W / 2)} ${n(D)} ${n(W / 2)}-${n(D)}v${n(H)}l-${n(W / 2)} ${n(D)}-${n(W / 2)}-${n(D)}z"/>`;
  }
  return `<g fill="${p[color]}">${s}</g>`;
}

/** Santa and two reindeer, crossing the band stitch by stitch. The loop starts with them already in view. */
function ride(cols, y, G, p, calm, restAt) {
  const [W, H] = G, gap = 4;
  const total = SLEIGH.w + 2 * (DEER[0].w + gap);
  const paint = { ...p, x: p.field === "g" ? p.y : p.r };
  const place = (sx, sy, body) => `<g transform="translate(${n(sx * W)} ${n(sy * H)})">${body}</g>`;
  const deer = (sx, lag) => place(sx, y - (lag ? 1 : 0), DEER.map((f, i) => (calm && i !== (lag ? 2 : 1) ? "" : `<g class="l${(i + lag) % 3}">${drawSprite(f, G, paint)}</g>`)).join(""));
  const rein = chart(total, 1, (x) => (x >= SLEIGH.w - 1 && x < SLEIGH.w + 2 * gap + DEER[0].w && (x < SLEIGH.w + gap + 1 || x > SLEIGH.w + gap + DEER[0].w - 4) ? "y" : null), G, p);
  const team = place(0, y, drawSprite(SLEIGH, G, p)) + place(0, y + 7, rein) + deer(SLEIGH.w + gap, 0) + deer(SLEIGH.w + 2 * gap + DEER[0].w, 1);
  const travel = cols + total + 8;
  return `<g transform="translate(${n((calm ? restAt : -total - 2) * W)} 0)"><g class="go" style="--n:${travel};animation-delay:-${n((restAt + total + 2) * 0.09)}s;--d:${n(travel * 0.09)}s;--x:${n(travel * W)}px">${team}</g></g>`;
}

function banner(greeting, fonts, G, p, calm, narrow) {
  const [W, H, D] = G;
  const text = lettering(greeting, fonts.jersey, 16);
  const pad = narrow ? 3 : 6, cols = text.w + pad * 2, rows = text.h + 12;
  const left = pad, top = 6, bg = p.ground;
  const border = (x, y) => {
    const m = ((x - Math.floor(cols / 2)) % 8 + 8) % 8, row = y < 5 ? y : rows - 1 - y;
    if (row === 0) return "w";
    if (row === 1) return bg;
    if (row === 2) return m % 4 === 0 ? "y" : "g";
    if (row === 3) return m % 4 === 0 || m % 4 === 2 ? "g" : "w";
    if (row === 4) return m % 4 === 2 ? "w" : bg;
    return null;
  };
  const w = cols * W, h = rows * H + D;
  const d = `M0 0H${w}V${n(h - D)}H0Z`;
  const back = (x, y) => border(x, y) ?? bg;
  const id = "bn";
  const letters = (c) => chart(cols, rows, (x, y) => (text.has(x - left, y - top) ? c : null), G, p);
  return {
    w, h,
    body: `${drop(d, p, 1.1)}${fringe(rng(3), W, h - D - 1, narrow ? 9 : 13, Math.floor(cols / 2), 2 * W, "down", ["w", bg], p)}<clipPath id="${id}"><path d="${d}"/></clipPath><clipPath id="${id}s"><path d="M0 ${5 * H}H${w}V${n((rows - 5) * H)}H0Z"/></clipPath><g clip-path="url(#${id})">${chart(cols, rows, back, G, p)}<g clip-path="url(#${id}s)" opacity=".6"><g transform="translate(0 ${5 * H})">${stitchSnow(rng(8), cols, rows - 10, narrow ? 16 : 26, G, p, calm, "i")}</g></g><g transform="translate(0 ${H})">${letters(bg === "r" ? "d" : "k")}</g>${letters("w")}<path d="${d}" fill="url(#kt)"/><path d="${d}" fill="none" stroke="#14060a" stroke-width="6" opacity=".12"/></g>`,
  };
}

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

export function top({ theme, narrow, calm, greeting, fonts }) {
  seq = 0;
  const p = PALETTE[theme], G = narrow ? GAUGE.narrow : GAUGE.wide, r = rng(17);
  const [w, h] = narrow ? [360, 98] : [880, 160];
  const sag = (x) => (narrow ? 8 : 10) + (narrow ? 12 : 22) * (1 - ((2 * x) / w - 1) ** 2);
  const cord = `M-4 ${n(sag(0))}Q${w / 2} ${n(2 * sag(w / 2) - sag(0))} ${w + 4} ${n(sag(w))}`;
  const line = `<path d="${cord}" fill="none" stroke="${p.cord}" stroke-width="2.200"/><path d="${cord}" fill="none" stroke="${p.cordLit}" stroke-width="1.300" stroke-dasharray="2.500 2.500"/>`.replace(/(\.\d)00/g, "$1");
  const b = banner(greeting, fonts, G, p, calm, narrow);
  const fit = Math.min(1, (narrow ? w - 14 : 540) / b.w), bw = b.w * fit;
  const bx = (w - bw) / 2, by = narrow ? 22 : 30;
  const pegs = (narrow ? [0.06, 0.5, 0.94] : [0.04, 0.35, 0.65, 0.96]).map((k) => peg(bx + bw * k, sag(bx + bw * k))).join("");
  const alt = p.ground === "b" ? "r" : "b";
  const side = narrow ? "" :
    hung(42, sag(42), 24, stocking(G, p), 0) + hung(128, sag(128), 24, mitten(G, p, alt), 1) +
    hung(w - 128, sag(w - 128), 24, mitten(G, p, alt), 2) + hung(w - 46, sag(w - 46), 36, sweater(G, p), 3, 0.98);
  return tidy(open(w, h, calm, greeting, G) + line + side + `<g transform="translate(${n(bx)} ${by})scale(${n(fit, 3)})">${b.body}</g>` + pegs + (narrow ? "" : bulbs([85, 166, 714, 795], sag, p)) + "</svg>");
}

/** A scarf laid across the page with the whole ride knitted into it. */
function scarf(cols, G, p, calm, narrow, restAt) {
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
    body: `${drop(d, p, 1.1)}${fringe(rng(4), 1, H, narrow ? 12 : 20, ends, 2 * H, "left", ["w", bg], p)}${fringe(rng(6), w - 1, H, narrow ? 12 : 20, ends, 2 * H, "right", ["w", bg], p)}<clipPath id="sc"><path d="${d}"/></clipPath><clipPath id="sk"><path d="M0 ${4 * H}H${w}V${n(snowline * H)}H0Z"/></clipPath><g clip-path="url(#sc)">${chart(cols, rows, back, G, p)}<g clip-path="url(#sk)" opacity=".85"><g transform="translate(0 ${4 * H})">${stitchSnow(rng(21), cols, snowline - 4, narrow ? 16 : 34, G, p, calm, "w")}</g></g>${ride(cols, 5, G, p, calm, restAt)}<path d="${d}" fill="url(#kt)"/><path d="${d}" fill="none" stroke="#14060a" stroke-width="8" opacity=".1"/></g>`.replace(/(\.\d)00/g, "$1"),
  };
}

export function bottom({ theme, narrow, calm }) {
  seq = 0;
  const p = PALETTE[theme], G = narrow ? GAUGE.narrow : GAUGE.wide;
  const [w, h] = narrow ? [360, 126] : [880, 166];
  const s = scarf(narrow ? 82 : 166, G, p, calm, narrow, narrow ? 12 : 52);
  return tidy(open(w, h, calm, "", G) + `<g transform="translate(${n((w - s.w) / 2)} 6)">${s.body}</g></svg>`);
}

/** The owner's header puts on a hat and a scarf. */
export function header({ theme, calm, href, width, height }) {
  seq = 0;
  const p = PALETTE[theme], G = GAUGE.wide, r = rng(31);
  const w = 880, h = Math.round((height / width) * 880), pad = 62, foot = 128, total = pad + h + foot;
  const s = scarf(166, G, p, calm, false, 52);
  let snow = "";
  for (let i = 0; i < 30; i++) {
    const x = r.range(16, w - 16), y = calm ? r.range(pad + 20, pad + h - 60) : 20, k = r.range(0.2, 0.42), time = r.range(15, 27);
    snow += `<g ${calm ? "" : `class="t" style="--x:${n(r.range(-24, 24), 0)}px;--y:${pad + h}px;animation-duration:${n(time)}s;animation-delay:-${n(r.range(0, time))}s"`}><use href="#kf" transform="translate(${n(x)} ${n(y)})scale(${n(k, 2)})"/></g>`;
  }
  const wool = theme === "light" ? ["#c3d6e6", "#9dbbd4"] : ["#ffffff", "#c9d8e8"];
  const sag = (x) => 12 + 20 * (1 - ((2 * x) / w - 1) ** 2);
  const cord = `M-4 12Q${w / 2} 52 ${w + 4} 12`;
  const alt = p.ground === "b" ? "r" : "b";
  const things = [[96, 24, mitten(G, p, alt), 0.62], [176, 24, stocking(G, p), 0.62], [262, 36, sweater(G, p), 0.62], [440, 34, `<g transform="translate(0 8)">${hat(rng(5), G, p)}</g>`, 0.72], [618, 36, sweater(G, p, alt), 0.62], [704, 24, stocking(G, p), 0.62], [784, 24, mitten(G, p, alt), 0.62]]
    .map(([x, dx, body, k], i) => hung(x, sag(x), dx, body, i, k)).join("");
  return tidy(open(w, total, calm, "", G).replace("</defs>", `<g id="kf">${pompom(rng(77), 0, 0, 9, ...wool)}</g><clipPath id="hc"><path d="M0 ${pad}H${w}V${pad + h}H0Z"/></clipPath></defs>`) +
    `<image href="${href}" y="${pad}" width="880" height="${h}"/><g clip-path="url(#hc)">${snow}</g>` +
    `<path d="${cord}" fill="none" stroke="${p.cord}" stroke-width="2.200"/><path d="${cord}" fill="none" stroke="${p.cordLit}" stroke-width="1.300" stroke-dasharray="2.500 2.500"/>`.replace(/(\.\d)00/g, "$1") + things + bulbs([30, 62, 136, 220, 305, 345, 385, 495, 535, 575, 661, 744, 826, 856], sag, p) +
    `<g transform="translate(${n((w - s.w) / 2)} ${total - 158})">${s.body}</g></svg>`);
}
