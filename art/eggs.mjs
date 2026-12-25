// Painted eggs: pussy willow and ribbons above, a spring meadow with a hare below. Folk painting, flat and bright.
import { FALL, RAIN, RAIN_MOVES, falling, fallingIn, n, picture, rng, sheet } from "./lib.mjs";

const PALETTE = {
  light: { text: "#2f6b4f", under: "#f4c9d2", twig: "#7a5540", fur: ["#e9e6e4", "#c9c2c0"], grass: ["#4f9a5b", "#73b56a", "#2f7a4a"], ground: ["#8cc47c", "#5da665"], hare: ["#b08d74", "#8e6d57", "#f3e7dc"], line: "#5a4335", night: false },
  dark: { text: "#ffe9b5", under: "#5f3247", twig: "#a07c62", fur: ["#f1eeec", "#bdb4b4"], grass: ["#3f8551", "#5fa164", "#2a6340"], ground: ["#2f6345", "#214b37"], hare: ["#b99a83", "#8e6d57", "#f3e7dc"], line: "#2b201a", night: true },
};
const PAINTS = [["#d5405b", "#ffe3a3", "#ffffff"], ["#2f7f9f", "#ffd76a", "#ffffff"], ["#e8b83f", "#c03a55", "#fff7e0"], ["#5a9a62", "#fff0c2", "#e8637a"], ["#7d5ba6", "#ffd76a", "#ffffff"], ["#e98aa0", "#ffffff", "#2f7f9f"]].map((c, i) => (i === 4 ? ["#30507f", "#f2b6c1", "#ffffff"] : c));
const MOTION = `${FALL}${RAIN_MOVES}
.sw{animation:sw 5.8s ease-in-out infinite}.s1{animation-duration:6.9s;animation-delay:-2s}.s2{animation-duration:5.2s;animation-delay:-3.4s}@keyframes sw{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
.wing{animation:wing .7s ease-in-out infinite alternate}@keyframes wing{from{transform:scaleX(1)}to{transform:scaleX(.35)}}
.fly{animation:fly 13s ease-in-out infinite}.y1{animation-duration:17s;animation-delay:-6s}@keyframes fly{0%,100%{transform:translate(0,0)}25%{transform:translate(26px,-12px)}50%{transform:translate(48px,4px)}75%{transform:translate(20px,12px)}}
.ear{animation:ear 6s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}.e1{animation-delay:-.2s}@keyframes ear{0%,70%,100%{transform:none}76%{transform:rotate(-9deg)}82%{transform:rotate(5deg)}}
.nod{animation:nod 5s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}.n1{animation-delay:-1.8s}.n2{animation-delay:-3.3s}@keyframes nod{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}
.peep{animation:peep 7s ease-in-out infinite}@keyframes peep{0%,55%,100%{transform:translateY(0)}62%,88%{transform:translateY(-4px)}}`;

const EGG = "M0-24C9-24 17-8 17 4 17 16 9 23 0 23S-17 16-17 4C-17-8-9-24 0-24Z";
/** A painted egg, 34 by 47, centred on (0, 0). Six patterns. */
function egg(id, kind, [base, a, b]) {
  const row = (y, step, f) => { let s = ""; for (let x = -18; x <= 18; x += step) s += f(n(x), y); return s; };
  const petal = (x, y, k, c, m) => `<g transform="translate(${x} ${y})scale(${k})">${[0, 72, 144, 216, 288].map((t) => `<ellipse cy="-4.4" rx="2.7" ry="4" transform="rotate(${t})" fill="${c}"/>`).join("")}<circle r="2.2" fill="${m}"/></g>`;
  const zig = (y, h, step) => { let d = `M-20 ${y}`; for (let x = -20, k = 0; x < 20; x += step, k++) d += `l${step} ${k % 2 ? h : -h}`; return d; };
  const patterns = [
    `<path d="M-18-8H18V-4H-18ZM-18 9H18V13H-18Z" fill="${a}"/><path d="${zig(5, 6, 5)}" fill="none" stroke="${b}" stroke-width="2.2" stroke-linejoin="round"/>${row(-13, 6, (x, y) => `<circle cx="${x}" cy="${y}" r="1.7" fill="${b}"/>`)}${row(17, 6, (x, y) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${b}"/>`)}`,
    `${petal(0, 1, 1.35, b, a)}<path d="M-14 1C-12-6-7-7-6-2-9 0-12 1-14 1ZM14 1C12-6 7-7 6-2 9 0 12 1 14 1ZM-10 12C-5 9-1 11-1 15-5 16-8 15-10 12ZM10 12C5 9 1 11 1 15 5 16 8 15 10 12Z" fill="${a}"/><path d="M-18-13Q0-8 18-13M-18-15.500Q0-10.500 18-15.500" fill="none" stroke="${a}" stroke-width="1.100"/>`,
    `<path d="${zig(-6, 7, 5)}M-20-1${zig(-1, 7, 5).slice(zig(-1, 7, 5).indexOf("l"))}" fill="none" stroke="${a}" stroke-width="2" stroke-linejoin="round"/><path d="M-18 8H18V15H-18Z" fill="${a}"/>${row(11.5, 6, (x, y) => `<path d="M${x} ${n(y - 2.6)}l2.4 2.6-2.4 2.6-2.4-2.6Z" fill="${b}"/>`)}`,
    `${[[-8, -8], [7, -10], [0, 2], [-10, 10], [10, 9], [0, -18], [1, 16]].map(([x, y], i) => petal(x, y, 0.62, i % 2 ? b : a, i % 2 ? a : b)).join("")}`,
    `<path d="M-18-3H18V8H-18Z" fill="${a}"/>${row(2.5, 9, (x, y) => `<path d="M${x} ${n(y + 4)}C${n(+x - 5)} ${n(y)} ${n(+x - 3)} ${n(y - 4.500)} ${x} ${n(y - 1.6)} ${n(+x + 3)} ${n(y - 4.500)} ${n(+x + 5)} ${n(y)} ${x} ${n(y + 4)}Z" fill="${base}"/>`)}<path d="M-18-6H18M-18 11H18" stroke="${b}" stroke-width="1.600" stroke-dasharray="2.500 2"/><path d="M-18-12Q0-7 18-12M-18 16Q0 21 18 16" fill="none" stroke="${a}" stroke-width="2"/>`,
    `<path d="M0-24V23M-9-20Q-3 0-9 21M9-20Q3 0 9 21M-16-6Q-12 4-15 13M16-6Q12 4 15 13" fill="none" stroke="${a}" stroke-width="2"/>${[[-12, -2], [-5, -9], [5, -9], [12, -2], [-5, 8], [5, 8], [0, 0]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="${b}"/>`).join("")}`,
  ];
  return `<g id="${id}"><clipPath id="${id}c"><path d="${EGG}"/></clipPath><path d="${EGG}" fill="${base}"/><g clip-path="url(#${id}c)">${patterns[kind]}<path d="M17-20C20 0 14 20-10 24H20Z" fill="#20101a" opacity=".16"/><path d="M-9-15C-13-8-14-2-13 4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/></g></g>`.replace(/(\.\d)00/g, "$1");
}
const defs = PAINTS.map((c, i) => egg(`g${i}`, i, c)).join("") + `<g id="bw"><path d="M0 0C-7-9-17-9-16-1-15 6-5 5 0 0ZM0 0C7-9 17-9 16-1 15 6 5 5 0 0Z"/><path d="M-1 0-8 14-4 12.500-2.500 16 1.500 1ZM1 0 8 14 4 12.500 2.500 16-1.500 1Z"/><circle r="3" fill="#fff" opacity=".35"/></g>`.replace(/\.500/g, ".5");

/** A ribbon with an egg on it. */
const hung = (x, y, drop, k, i, tone) => `<g transform="translate(${x} ${y})"><g class="sw s${i % 3}"><path d="M0 0V${n(drop)}" stroke="${tone}" stroke-width="1.8"/><use href="#g${i % 6}" transform="translate(0 ${n(drop + 24 * k)})scale(${k})"/><use href="#bw" fill="${tone}" transform="translate(0 ${n(drop + 1)})scale(${n(k * 0.62, 2)})"/></g></g>`;

/** Pussy willow: a thin twig with silver catkins. */
function willow(p, pts, k) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = pts, at = (t) => { const u = 1 - t; return [u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3]; };
  let buds = "";
  for (let i = 1; i <= 17; i++) {
    const t = 0.05 + i * 0.054, [x, y] = at(t), [a, b] = at(t + 0.01), turn = (Math.atan2(b - y, a - x) * 180) / Math.PI + (i % 2 ? 38 : -38);
    buds += `<g transform="translate(${n(x)} ${n(y)})rotate(${n(turn)})scale(${n(k * (1.42 - t * 0.5), 2)})"><path d="M0 0C3-5.500 13-5.500 16 0 13 5.500 3 5.500 0 0Z" fill="${p.fur[1]}"/><path d="M1-.5C4-5 12.500-5 15.500-.5 12 2.500 4 2.500 1-.5Z" fill="${p.fur[0]}"/><path d="M0 0C1.500-3.500 4.500-4 6-3 5.500 0 5.500 1 6 3 4 4 1.500 3.500 0 0Z" fill="#8c4f3c"/></g>`;
  }
  for (let i = 1; i < 7; i++) {
    const [x, y] = at(i * 0.145), side = i % 2 ? 1 : -1;
    buds = `<path transform="translate(${n(x)} ${n(y)})rotate(${side * 62})scale(${n(k, 2)})" d="M0 0C6-5 14-5 20 0 14 4 6 4 0 0Z" fill="${p.grass[i % 2]}"/>` + buds;
  }
  return `<path d="M${x0} ${y0}C${x1} ${y1} ${x2} ${y2} ${x3} ${y3}" fill="none" stroke="${p.twig}" stroke-width="${n(3 * k)}" stroke-linecap="round"/>${buds}`.replace(/\.500/g, ".5");
}

const butterfly = (x, y, k, c, i) => `<g transform="translate(${x} ${y})scale(${k})"><g class="fly y${i % 2}"><g transform="rotate(18)"><g class="wing"><path d="M0-1C-4-12-15-14-16-7-16.500-1-7 1 0 1ZM0 0C-6 2-12 7-9 11-6 14-1 8 0 2ZM0-1C4-12 15-14 16-7 16.500-1 7 1 0 1ZM0 0C6 2 12 7 9 11 6 14 1 8 0 2Z" fill="${c}"/><circle cx="-10" cy="-6.500" r="2" fill="#fff" opacity=".8"/><circle cx="10" cy="-6.500" r="2" fill="#fff" opacity=".8"/></g><path d="M0-5V7" stroke="#3b2a2a" stroke-width="1.800" stroke-linecap="round"/><path d="M0-5Q-2-9-4-10M0-5Q2-9 4-10" fill="none" stroke="#3b2a2a" stroke-width=".7"/></g></g></g>`.replace(/(\.\d)00/g, "$1");

function petals(r, w, h, count, header = false) {
  let s = "";
  for (let i = 0; i < count; i++) {
    const f = header ? { ...fallingIn(r, w, [24, 40]), y: 0 } : falling(r, w, h, [14, 25]);
    s += `<g ${f.attrs}><ellipse transform="translate(${n(f.x)} ${n(f.y)})rotate(${r.int(0, 180)})" rx="${n(r.range(2.4, 3.6))}" ry="1.8" fill="${i % 3 ? "#f3a7b7" : "#ffd976"}"/></g>`;
  }
  return s;
}
const GREETING = (p) => `<use href="#words" y="2.4" fill="${p.under}"/><use href="#words" fill="${p.text}"/>`, WORDS = `<path id="words" d="{{greeting}}"/>`;

function top({ theme, narrow }) {
  const p = PALETTE[theme], [w, h] = narrow ? [360, 158] : [880, 192], q = (list) => list.map(([x, y]) => [w - x, y]);
  const a = narrow ? [[-6, 14], [50, 30], [110, 8], [176, 24]] : [[-8, 18], [110, 60], [240, 6], [418, 34]], b = narrow ? [[-6, 40], [24, 34], [50, 30], [84, 44]] : [[-8, 70], [50, 60], [110, 52], [180, 76]];
  const eggs = narrow ? [[24, 22, 34, 0.62, 0], [58, 22, 14, 0.52, 2], [336, 22, 34, 0.62, 1], [302, 22, 14, 0.52, 3]] : [[54, 38, 52, 1, 0], [112, 40, 22, 0.84, 2], [170, 34, 58, 0.72, 3], [826, 38, 52, 1, 1], [768, 40, 22, 0.84, 5], [710, 34, 58, 0.72, 4], [300, 24, 10, 0.5, 4], [580, 24, 10, 0.5, 0]];
  const tones = ["#e8637a", "#e8b83f", "#5a9a62"];
  return sheet(w, h, RAIN, MOTION, defs + WORDS) + eggs.map(([x, y, d, k, i], j) => hung(x, y, d, k, i, tones[j % 3])).join("") + willow(p, a, narrow ? 0.62 : 1) + willow(p, q(a), narrow ? 0.62 : 1) + willow(p, b, narrow ? 0.5 : 0.8) + willow(p, q(b), narrow ? 0.5 : 0.8) +
    `<use href="#bw" fill="#e8637a" transform="translate(${w / 2} ${narrow ? 26 : 38})scale(${narrow ? 0.9 : 1.5})"/>` + petals(rng(4), w, h, narrow ? 7 : 16) + GREETING(p) + (narrow ? "" : butterfly(640, 60, 0.9, "#e98aa0", 0) + butterfly(226, 164, 0.7, "#2f9fb5", 1)) + "</svg>";
}

/** Six tufts of grass, reused along the meadow. */
function tufts(p) {
  const r = rng(33);
  return Array.from({ length: 6 }, (_, k) => {
    let s = "";
    for (let i = 0; i < 7; i++) {
      const a = ((i - 3) * 9 + r.range(-5, 5)) * (Math.PI / 180), l = 20 * r.range(0.65, 1.05), x = (i - 3) * 1.8;
      s += `<path d="M${n(x - 1.6)} 0Q${n(x)} ${n(-l * 0.55)} ${n(x + Math.sin(a) * l * 1.3)} ${n(-l)}Q${n(x + 2.4)} ${n(-l * 0.5)} ${n(x + 1.8)} 0Z" fill="${p.grass[(i + k) % 3]}"/>`;
    }
    return `<g id="t${k}">${s}</g>`;
  }).join("");
}
const tuft = (r, x, y, size) => `<use href="#t${r.int(0, 5)}" transform="translate(${n(x)} ${n(y)})scale(${n(size / 20, 2)})"/>`;
const FLOWERS = {
  tulip: (c, d) => `<path d="M0 0V-24" stroke="#3f8551" stroke-width="2.2"/><path d="M0-2C-9-5-11-14-10-20-4-16-1-9 0-2ZM0-5C7-7 10-13 10-18 4-15 1-10 0-5Z" fill="#4f9a5b"/><path d="M-7-24C-10-34-7-39-6-42-3-40-1-38 0-37 1-38 3-40 6-42 7-39 10-34 7-24Q0-20-7-24Z" fill="${c}"/><path d="M-3.500-23C-6-31-3-37 0-41 3-37 6-31 3.500-23Q0-21-3.500-23Z" fill="${d}"/>`,
  crocus: (c, d) => `<path d="M-2 0Q-8-8-7-17M2 0Q8-7 8-15" fill="none" stroke="#4f9a5b" stroke-width="1.700"/><path d="M0 0V-10" stroke="#dfe8d4" stroke-width="2.600"/><path d="M-6-22C-7-16-3-10 0-9 3-10 7-16 6-22 3-19 2-19 0-25-2-19-3-19-6-22Z" fill="${c}"/><path d="M0-9C-3-13-2-19 0-25 2-19 3-13 0-9Z" fill="${d}"/><path d="M-1-20 0-26 1-20Z" fill="#f2b632"/>`,
  daisy: (c, d) => `<path d="M0 0Q2-10 0-20" fill="none" stroke="#4f9a5b" stroke-width="1.700"/><g transform="translate(0 -22)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cy="-5.400" rx="2.100" ry="4" transform="rotate(${a})" fill="${c}"/>`).join("")}<circle r="3" fill="${d}"/></g>`,
};
const flower = (kind, x, y, k, i, c, d) => `<g transform="translate(${n(x)} ${n(y)})scale(${k})"><g class="nod n${i % 3}">${FLOWERS[kind](c, d)}</g></g>`.replace(/(\.\d)00/g, "$1");

/** A hare sitting up, facing right. About 60 wide and 92 tall, feet at y = 0. */
const hare = (p) => { const [a, b, c] = p.hare; return `<path class="ear" d="M10-60C2-72 1-88 6-94 12-90 17-76 17-62Z" fill="${b}"/><path class="ear" d="M10-64C5-74 5-85 7-90 11-86 14-76 14-65Z" fill="#e7b7ae"/><path d="M-26-2C-34-14-30-34-16-42-6-48 2-48 8-46L20-20 18 0H-18Q-24 0-26-2Z" fill="${a}"/><path d="M-20 0C-30-6-26-26-10-26 2-26 8-14 4 0Z" fill="${b}"/><path d="M-16 0C-24-5-20-21-8-21 1-21 5-11 2 0Z" fill="${a}"/><circle cx="-29" cy="-9" r="6.500" fill="${c}"/><path d="M8-44C16-38 20-24 18-6 12-14 6-28 4-40Z" fill="${c}"/><path d="M12 0V-14Q16-20 20-14V0ZM-8 0Q-8-5 0-5H8Q12-5 12 0Z" fill="${a}"/><path d="M4-46C0-56 6-67 18-67 29-67 36-59 36-52 36-45 28-42 20-42 12-42 6-42 4-46Z" fill="${a}"/><path d="M36-52C36-45 28-42 20-42 24-47 30-52 36-52Z" fill="${c}"/><path class="ear e1" d="M18-64C14-78 18-94 25-99 29-92 29-76 26-63Z" fill="${a}"/><path class="ear e1" d="M20-66C18-78 21-90 24.500-94 26.500-88 26.500-76 24.500-66Z" fill="#f2c4bb"/><circle cx="24" cy="-57" r="2.500" fill="#2a1a16"/><circle cx="24.800" cy="-57.900" r=".8" fill="#fff"/><path d="M34.500-55Q37-54.500 36.500-52.500 34-52 34.500-55Z" fill="#c9606c"/><path d="M33-49 43-51M33-48 43-47" stroke="${b}" stroke-width=".6"/><path d="M-2-44Q6-38 16-42L15-37Q6-33-3-39Z" fill="#e8637a"/><use href="#bw" fill="#e8637a" transform="translate(13 -38)scale(.55)"/>`.replace(/(\.\d)00/g, "$1"); };

const chick = `<g class="peep"><path d="M-10 4C-13-8-8-17 0-17S13-8 10 4Z" fill="#ffd34d"/><path d="M-10-2Q-15-4-15-9-10-9-8-5ZM10-2Q15-4 15-9 10-9 8-5Z" fill="#f2b632"/><circle cx="-4" cy="-9" r="1.600" fill="#2a1a16"/><circle cx="4" cy="-9" r="1.600" fill="#2a1a16"/><path d="M-2.500-6.500H2.500L0-3Z" fill="#d98a2b"/><path d="M-1-17Q-3-21-5-21M0-17V-22M1-17Q3-21 5-20" fill="none" stroke="#f2b632" stroke-width="1.300" stroke-linecap="round"/></g>`.replace(/(\.\d)00/g, "$1");
const shell = `<path d="M-17 0L-12-5-8 0-4-5 0 0 4-5 8 0 12-5 17 0C17 12 9 19 0 19S-17 12-17 0Z" fill="#2f7f9f"/><path d="M-16 6Q0 11 16 6" fill="none" stroke="#ffd76a" stroke-width="2"/><path d="M-11 12h.1M-4 14h.1M4 14h.1M11 12h.1" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;

function meadow(p, w, h, narrow) {
  const r = rng(narrow ? 6 : 14), k = narrow ? 0.78 : 1, y = h - 34 * k, X = (v) => (v / 880) * w, top = (x) => y - 7 * Math.sin((x / w) * Math.PI * 2.2 + 0.4) - 4 * Math.sin((x / w) * Math.PI * 5);
  let edge = "", grass = "", front = "";
  for (let x = 0; x <= w; x += w / 40) edge += `L${n(x)} ${n(top(x))}`;
  for (let x = 6; x < w; x += r.range(11, 21) * k) grass += tuft(r, x, top(x) + 4, r.range(9, 19) * k, p);
  for (let x = -2; x < w + 4; x += r.range(9, 15) * k) front += tuft(r, x, h + 2, r.range(12, 22) * k, p);
  const kinds = [["tulip", "#d5405b", "#ef7387"], ["crocus", "#5d7fc4", "#8fabdf"], ["daisy", "#fff", "#f2b632"], ["tulip", "#e8b83f", "#ffdb7a"], ["crocus", "#e98aa0", "#f8bfca"], ["daisy", "#fbd3db", "#e8b83f"]];
  const spots = narrow ? [16, 40, 62, 96, 214, 240, 262, 300, 322, 346] : [22, 54, 82, 118, 150, 196, 236, 268, 380, 408, 440, 528, 566, 596, 634, 700, 726, 764, 800, 836, 862];
  const flowers = spots.map((x, i) => { const [kind, c, d] = kinds[(i * 5 + (i >> 2)) % 6]; return flower(kind, x, top(x) + 8, n(k * r.range(0.82, 1.12), 2), i, c, d); }).join("");
  const eggs = (narrow ? [[118, 0, 0.62, -12], [190, 3, 0.6, 14], [282, 4, 0.62, -8]] : [[176, 1, 0.82, -14], [214, 3, 0.78, 10], [470, 5, 0.8, -8], [500, 2, 0.84, 16], [666, 4, 0.86, -10], [742, 0, 0.76, 12]]).map(([x, i, s, a]) => `<use href="#g${i}" transform="translate(${x} ${n(top(x) + 2)})rotate(${a})scale(${s})"/>`).join("");
  const hx = X(narrow ? 370 : 320), cx = X(narrow ? 640 : 616);
  return { defs: `${tufts(p)}<linearGradient id="gd" x2="0" y2="1"><stop offset="0" stop-color="${p.ground[0]}"/><stop offset="1" stop-color="${p.ground[1]}"/></linearGradient>`,
    body: `<path d="M0 ${h}V${n(top(0))}${edge}V${h}Z" fill="url(#gd)"/>${grass}${flowers}<g transform="translate(${n(hx)} ${n(top(hx) + 9)})scale(${n(k * 0.98, 2)})">${hare(p)}</g><g transform="translate(${n(cx)} ${n(top(cx) - 4)})scale(${n(k * 0.98, 2)})">${chick}${shell}</g>${eggs}${front}` };
}

function bottom({ theme, narrow }) {
  const p = PALETTE[theme], [w, h] = narrow ? [360, 138] : [880, 164], m = meadow(p, w, h, narrow);
  return sheet(w, h, RAIN, MOTION, defs + m.defs + `<clipPath id="fr"><path d="M0 0H${w}V${h - 6}Q${w} ${h} ${w - 6} ${h}H6Q0 ${h} 0 ${h - 6}Z"/></clipPath>`) + `<g clip-path="url(#fr)">${petals(rng(7), w, h, narrow ? 6 : 14)}${m.body}${narrow ? butterfly(226, 34, 0.7, "#e98aa0", 0) : butterfly(420, 44, 0.95, "#e98aa0", 0) + butterfly(690, 34, 0.75, "#2f9fb5", 1) + butterfly(120, 48, 0.7, "#e8b83f", 1)}</g></svg>`;
}

function header({ theme, narrow, room }) {
  const p = PALETTE[theme], w = narrow ? 440 : 880, { above, below } = room, m = meadow(p, w, below, narrow), q = (list) => list.map(([x, y]) => [w - x, y]);
  const a = narrow ? [[-6, 12], [60, 26], [130, 4], [214, 18]] : [[-8, 14], [110, 38], [240, 2], [418, 22]];
  const eggs = narrow ? [[34, 16, 4, 0.42, 0], [96, 16, 3, 0.4, 2], [406, 16, 4, 0.42, 1], [344, 16, 3, 0.4, 3]] : [[60, 24, 10, 0.62, 0], [140, 24, 8, 0.56, 2], [226, 18, 12, 0.52, 3], [820, 24, 10, 0.62, 1], [740, 24, 8, 0.56, 5], [654, 18, 12, 0.52, 4]];
  const tones = ["#e8637a", "#e8b83f", "#5a9a62"];
  return sheet(w, "{{total}}", RAIN, MOTION, defs + m.defs + `<clipPath id="hc"><path d="M0 0H${w}V{{height}}H0Z"/></clipPath>`) + picture(w, above) +
    `<g transform="translate(0 ${above})" clip-path="url(#hc)"><g style="--h:{{height}}">${petals(rng(12), w, 0, narrow ? 12 : 22, true)}</g></g>` +
    eggs.map(([x, y, d, k, i], j) => hung(x, y, d, k, i, tones[j % 3])).join("") + willow(p, a, narrow ? 0.5 : 0.8) + willow(p, q(a), narrow ? 0.5 : 0.8) + `<use href="#bw" fill="#e8637a" transform="translate(${w / 2} ${narrow ? 18 : 26})scale(${narrow ? 0.8 : 1.3})"/>` +
    `<svg y="{{foot}}" width="${w}" height="${below}" viewBox="0 0 ${w} ${below}">${m.body}</svg></svg>`;
}

export const draw = { easter: { top, bottom, header } };
