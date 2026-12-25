// Paper: the README becomes the air in a paper theatre, cut-out sky above it, a town below.
// Light theme is a winter day, dark theme is the same town at night with the windows lit.
import { FALL, RAIN, RAIN_MOVES, falling, fallingIn, n, picture, rng, sheet, tidy } from "./lib.mjs";

const PALETTE = {
  light: {
    sky: ["#3f7ea6", "#6aa5c6", "#9cc8de", "#cfe6f0"], text: "#b01f2e", textLit: "#d8434c",
    hills: ["#c3d8e6", "#dbe8f1", "#eef4f9", "#ffffff"], hillEdge: "#ffffff", ground: "#f7fafd",
    snow: "#ffffff", snowLow: "#d3e1ec", tree: [["#2f6b5e", "#1f5148"], ["#4a8a78", "#33705f"], ["#6fa794", "#548e7b"]],
    walls: ["#b23a35", "#d9a441", "#3f7480", "#e7dcc9", "#8c2f3a", "#6d8f7a", "#c98a7b", "#34506b"],
    window: "#2c4459", glass: "#6f93ab", trim: "#fffaf2", thread: "#6d8aa0", smoke: "#e3edf4", shadow: 0.13, night: false,
    confetti: "#9fbdd2",
  },
  dark: {
    sky: ["#14264f", "#1d3769", "#294c86", "#3a65a3"], text: "#fff1cf", textLit: "#ffffff",
    hills: ["#23406f", "#31558a", "#4570a6", "#6b93c3"], hillEdge: "#a9c6e6", ground: "#5f88ba",
    snow: "#d5e4f5", snowLow: "#93b2d6", tree: [["#1f5059", "#153a45"], ["#2c6a6d", "#1f5159"], ["#3d8580", "#2c686a"]],
    walls: ["#7f2f3c", "#96702f", "#2b5666", "#8d8a94", "#64263a", "#46675f", "#8a5a5c", "#2a3f63"],
    window: "#ffd56a", glass: "#ffe9a8", trim: "#c9d8ea", thread: "#8ea9cc", smoke: "#7d9bc4", shadow: 0.26, night: true,
    confetti: "#dbe8f7",
  },
};

/** Paper lifts off the sheet behind it: the same outline laid down a few times, lower and fainter. */
const lift = (d, p, depth = 1) =>
  [1.5, 3.4, 6].map((o, i) => `<path d="${d}" transform="translate(${n(o * 0.35 * depth)} ${n(o * depth)})" fill="#04101f" opacity="${n(p.shadow * (1 - i * 0.27), 2)}"/>`).join("");
const layer = (d, fill, p, depth = 1, edge = "") => `${lift(d, p, depth)}<path d="${d}" fill="${fill}"${edge ? ` stroke="${edge}" stroke-width=".8"` : ""}/>`;

/** Lower edge of a hanging sheet, cut in cloud-like scallops that follow y(x). */
function curtain(r, w, y, min, max) {
  let x = -8, d = `M-8-8V${n(y(0))}`;
  while (x < w + 8) {
    const step = Math.min(r.range(min, max), w + 9 - x), nx = x + step, ny = y(Math.min(Math.max(nx, 0), w)) + r.range(-3, 3);
    d += `A${n(step * 0.56)} ${n(step * 0.44)} 0 0 0 ${n(nx)} ${n(ny)}`;
    x = nx;
  }
  return d + `V-8Z`;
}

/** Folded paper star: each ray has a bright and a dark half, like a Moravian star. */
function star(points, outer, inner, lit, dim) {
  let a = "", b = "";
  for (let i = 0; i < points; i++) {
    const t = (i / points) * 2 * Math.PI - Math.PI / 2, s = Math.PI / points;
    const len = i % 2 && points > 5 ? outer * 0.62 : outer;
    const tip = `${n(Math.cos(t) * len)} ${n(Math.sin(t) * len)}`;
    a += `M0 0L${n(Math.cos(t - s) * inner)} ${n(Math.sin(t - s) * inner)}L${tip}Z`;
    b += `M0 0L${n(Math.cos(t + s) * inner)} ${n(Math.sin(t + s) * inner)}L${tip}Z`;
  }
  return `<path d="${a}" fill="${lit}"/><path d="${b}" fill="${dim}"/>`;
}

const STILL = `${RAIN}.r{transform:translateX(var(--rest))}`;
const MOTION = `.z{animation:z 7s ease-in-out infinite;transform-origin:0 0}.z1{animation-duration:8.600s;animation-delay:-3s}.z2{animation-duration:6.200s;animation-delay:-4.500s}.z3{animation-duration:9.400s;animation-delay:-1.500s}
${FALL}${RAIN_MOVES}.r{animation:r 46s linear infinite}.u{animation:u 5s ease-out infinite}.u1{animation-delay:-1.250s}.u2{animation-delay:-2.500s}.u3{animation-delay:-3.750s}
.v{animation:v 23s steps(1) infinite}.v1{animation-delay:-5s}.v2{animation-delay:-11s}.v3{animation-delay:-17s}
.pop{animation:pop 6.4s ease-out infinite}.o1{animation-delay:-1.7s}.o2{animation-delay:-3.3s}.o3{animation-delay:-4.9s}@keyframes pop{0%{transform:scale(0)rotate(-40deg);opacity:0}8%{opacity:1}34%,70%{transform:scale(1);opacity:1}90%,100%{transform:scale(1.06);opacity:0}}
.bob{animation:bob 7s ease-in-out infinite}@keyframes bob{0%,100%{transform:translateY(-3px)}50%{transform:translateY(4px)}}
@keyframes z{0%,100%{transform:rotate(-2.600deg)}50%{transform:rotate(2.600deg)}}
@keyframes r{from{transform:translateX(var(--a))}to{transform:translateX(var(--b))}}
@keyframes u{from{transform:translate(0,0)scale(.35);opacity:0}18%{opacity:1}to{transform:translate(26px,-20px)scale(1.250);opacity:0}}
@keyframes v{0%,62%{opacity:1}63%,88%{opacity:.12}89%{opacity:1}}`.replace(/(\.\d)00/g, "$1").replace(/(\.\d\d)0/g, "$1");

const open = (w, h, defs = "") => sheet(w, h, STILL, MOTION, defs);

/** Punched-paper snow: round discs and a few cut flakes. */
const FLAKE = `<path id="fl" d="M0-6 1.200-3.200 3.600-4.300 3.100-1.700 6 0 3.100 1.700 3.600 4.300 1.200 3.200 0 6-1.200 3.200-3.600 4.300-3.100 1.700-6 0-3.100-1.700-3.600-4.300-1.200-3.200ZM0-1.700-1.500 0 0 1.700 1.500 0Z" fill-rule="evenodd"/>`.replace(/(\.\d)00/g, "$1");
function snow(r, w, h, count, p, header = false) {
  let s = "";
  for (let i = 0; i < count; i++) {
    const cut = i % 3 === 0, time = header ? [24, 38] : [13, 24];
    const f = header ? { ...fallingIn(r, w, time), y: 0 } : falling(r, w, h, time);
    s += cut ? `<g ${f.attrs}><use href="#fl" transform="translate(${n(f.x)} ${n(f.y)})rotate(${n(r.range(0, 60), 0)})scale(${n(r.range(0.65, 1.1), 2)})"/></g>` : `<circle ${f.attrs} cx="${n(f.x)}" cy="${n(f.y)}" r="${n(r.range(1.1, 2.2))}"/>`;
  }
  return `<g fill="${p.confetti}">${s}</g>`;
}

const hung = (x, from, to, body, p, i) =>
  `<g transform="translate(${n(x)} ${from})"><g class="z z${i % 4}"><path d="M0 0V${n(to - from)}" stroke="${p.thread}" stroke-width=".9"/><g transform="translate(0 ${n(to - from)})">${body}</g></g></g>`;

/** On a dark page the base sheet shows, so its corners are rounded; on white they would only leave specks. */
const frame = (w, h, p) => (p.night ? `M0 0H${w}V${h - 6}Q${w} ${h} ${w - 6} ${h}H6Q0 ${h} 0 ${h - 6}Z` : `M0 0H${w}V${h}H0Z`);

const GOLD = ["#f3cf73", "#c9972f"], RED = ["#d9444d", "#9c1e2c"], PAPER = ["#ffffff", "#cddbe8"];
const shadowed = (body, dx = 1.500, dy = 3.500) => `<g transform="translate(${dx} ${dy})" opacity=".2" style="filter:brightness(0)">${body}</g>${body}`;

function moon(R, p) {
  const d = `M${n(R * 0.35)}-${n(R * 0.94)}A${R} ${R} 0 1 0 ${n(R * 0.94)} ${n(R * 0.36)} ${n(R * 0.8)} ${n(R * 0.8)} 0 1 1 ${n(R * 0.35)}-${n(R * 0.94)}Z`;
  // Hung by its upper horn, so the thread never crosses the gap.
  return `<g transform="rotate(-8)translate(${n(-R * 0.35)} ${n(R * 0.92)})">${lift(d, p, 0.6)}<path d="${d}" fill="#ffe9b0"/><path d="${d}" fill="none" stroke="#fff7dd" stroke-width="1"/></g>`;
}

function skyLayers(r, w, narrow, p, scale = 1) {
  const arch = (base, depth, pow) => (x) => (base + depth * Math.abs((2 * x) / w - 1) ** pow) * scale;
  const shapes = narrow
    ? [[arch(118, 16, 2), 26, 46], [arch(44, 58, 2.2), 24, 42], [arch(24, 48, 2.6), 22, 36], [arch(9, 34, 3), 18, 32]]
    : [[arch(148, 14, 2), 44, 78], [arch(54, 78, 2.6), 38, 70], [arch(30, 66, 3.2), 34, 60], [arch(11, 50, 3.6), 28, 50]];
  return shapes.map(([y, a, b], i) => layer(curtain(r, w, y, a * scale, b * scale), p.sky[3 - i], p, i ? 1 : 0.7));
}

/** Lettering cut from paper, hung on threads. */
const words = (p, narrow) => {
  const depth = narrow ? 0.55 : 0.85, use = (extra) => `<use href="#words" ${extra}/>`;
  return `<path d="{{threads}}" stroke="${p.thread}" stroke-width=".9"/>${[1.5, 3.4, 6].map((o, i) => use(`x="${n(o * 0.35 * depth)}" y="${n(o * depth)}" fill="#04101f" opacity="${n(p.shadow * (1 - i * 0.27), 2)}"`)).join("")}${use(`y="-.8" fill="${p.textLit}"`)}${use(`fill="${p.text}"`)}`;
};
const WORDS = `<path id="words" d="{{greeting}}"/>`;

function christmasTop({ theme, narrow }) {
  const p = PALETTE[theme], r = rng(narrow ? 31 : 12);
  const [w, h] = narrow ? [360, 160] : [880, 190];
  const [back, l2, l1, l0] = skyLayers(r, w, narrow, p);
  const stars = narrow
    ? [[20, 78, 5, 11, GOLD, 0], [341, 82, 5, 11, RED, 1], [62, 136, 8, 9, RED, 2], [298, 140, 8, 9, GOLD, 3]]
    : [[150, 112, 8, 22, GOLD, 1], [206, 60, 5, 10, PAPER, 2], [52, 146, 5, 14, RED, 3], [742, 70, 5, 11, GOLD, 0], [796, 132, 8, 18, RED, 2], [846, 160, 5, 9, PAPER, 1]];
  const hang = stars.map(([x, y, k, R, [a, b], i]) => hung(x, -6, y, shadowed(star(k, R, R * (k === 8 ? 0.34 : 0.45), a, b)), p, i));
  const lamp = p.night && !narrow ? hung(104, -6, 58, moon(24, p), p, 0) : narrow || p.night ? "" : hung(98, -6, 78, shadowed(star(8, 17, 6, ...PAPER)), p, 0);
  return (open(w, h, FLAKE + WORDS) + back + l2 +
    `<g opacity="${p.night ? 0.8 : 0.9}">${snow(rng(4), w, h - 26, narrow ? 12 : 26, { confetti: "#ffffff" })}</g>` +
    hang.filter((_, i) => i % 2).join("") + l1 + lamp + hang.filter((_, i) => !(i % 2)).join("") + words(p, narrow) + l0 + `</svg>`);
}

/** Folded paper fir, zigzag cut, one half in shade. */
function fir(x, y, s, [lit, dim], p) {
  const left = "M0-60C-3-50-8-45-12-42L-7-42C-11-33-15-29-20-25L-12-25C-16-15-21-10-27-5L0-5Z";
  const right = "M0-60C3-50 8-45 12-42L7-42C11-33 15-29 20-25L12-25C16-15 21-10 27-5L0-5Z";
  return `<g transform="translate(${n(x)} ${n(y)})scale(${n(s, 2)})"><path d="M-2.500-6H2.500V1H-2.500Z" fill="#5a4334"/><path d="${left}${right}" transform="translate(2.500 3)" fill="#04101f" opacity="${p.shadow}"/><path d="${left}" fill="${lit}"/><path d="${right}" fill="${dim}"/><path d="M0-60C-3-50-8-45-12-42-8-43-3-47 0-52 3-47 8-43 12-42 8-45 3-50 0-60ZM-7-42C-11-33-15-29-20-25-13-27-8-32-5-37ZM7-42C11-33 15-29 20-25 13-27 8-32 5-37Z" fill="${p.snow}" opacity=".92"/></g>`.replace(/(\.\d)00/g, "$1");
}

/** A house front. Type picks the gable; windows are holes with light behind them. */
function house(r, x, y, w, h, type, wall, p, k) {
  const g = type === "wide" ? h * 0.42 : w * 0.62;
  let front, roof;
  const dark = parseInt(wall.slice(1, 3), 16) * 0.3 + parseInt(wall.slice(3, 5), 16) * 0.6 + parseInt(wall.slice(5, 7), 16) * 0.1 < 105;
  const pane = p.night ? p.window : dark ? "#c3dae6" : p.window;
  if (type === "steps") {
    const s = w / 8, q = g / 4;
    front = `M0 0V${n(-h)}h${n(s)}v${n(-q)}h${n(s)}v${n(-q)}h${n(s)}v${n(-q)}h${n(s * 0.6)}v${n(-q)}h${n(s * 0.8)}v${n(q)}h${n(s * 0.6)}v${n(q)}h${n(s)}v${n(q)}h${n(s)}v${n(q)}h${n(s)}V0Z`;
    roof = [0, 1, 2].map((i) => `M${n(s * i - 0.8)} ${n(-h - q * i)}q${n(s / 2 + 0.6)}-3.500 ${n(s + 0.4)} 0ZM${n(w - s * i + 0.8)} ${n(-h - q * i)}q${n(-s / 2 - 0.6)}-3.500 ${n(-s - 0.4)} 0Z`).join("") + `M${n(w / 2 - s * 0.6)} ${n(-h - g)}q${n(s * 0.6)}-4.500 ${n(s * 1.2)} 0Z`;
  } else if (type === "wide") {
    front = `M0 0V${n(-h)}H${n(w)}V0Z`;
    roof = `M-3.500 ${n(-h + 1)}L${n(w * 0.1)} ${n(-h - g)}Q${n(w / 2)} ${n(-h - g - 2.5)} ${n(w * 0.9)} ${n(-h - g)}L${n(w + 3.5)} ${n(-h + 1)}q-3 3.500-6 .5t-6 .8-7-.6-6 1-6-1-5 .8${n(-(w - 29))}-1.300Q-2 ${n(-h + 4.5)}-3.500 ${n(-h + 1)}Z`;
  } else {
    front = `M0 0V${n(-h)}L${n(w / 2)} ${n(-h - g)} ${n(w)} ${n(-h)}V0Z`;
    roof = `M-3.500 ${n(-h + 2.5)}L${n(w / 2)} ${n(-h - g - 4)} ${n(w + 3.5)} ${n(-h + 2.5)}Q${n(w + 1.5)} ${n(-h + 5)} ${n(w - 1)} ${n(-h + 2)}L${n(w / 2)} ${n(-h - g + 3)} 1 ${n(-h + 2)}Q-1.500 ${n(-h + 5)}-3.500 ${n(-h + 2.5)}Z`;
  }
  const cols = Math.max(2, Math.round(w / 12)), rows = Math.max(1, Math.floor(h / 15));
  const cw = w / cols, ww = Math.min(6.4, cw * 0.52), wh = Math.min(8.6, (h / rows) * 0.56);
  let holes = "", bars = "", blink = "", door = "";
  const doorCol = r.int(0, cols - 1);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const wx = cw * (i + 0.5) - ww / 2, wy = -h + (h / rows) * (j + 0.5) - wh / 2 - (j === rows - 1 ? 0 : 1);
      if (j === rows - 1 && i === doorCol) {
        const dw = ww * 1.05, dh = Math.min(12.5, (h / rows) * 0.86);
        door = `<path d="M${n(wx)} 0V${n(-dh + 2)}q${n(dw / 2)}-3.500 ${n(dw)} 0V0Z" fill="${p.night ? "#2a1a22" : "#4b2d2a"}"/><circle cx="${n(wx + dw / 2)}" cy="${n(-dh * 0.58)}" r="1.700" fill="none" stroke="#3f8a62" stroke-width="1.200"/>`;
        continue;
      }
      const hole = `M${n(wx)} ${n(wy)}h${n(ww)}v${n(wh)}h${n(-ww)}Z`;
      if (p.night && r() < 0.24) blink += `<path class="v v${r.int(0, 3)}" d="${hole}" fill="${pane}"/>`; else holes += hole;
      bars += `M${n(wx + ww / 2)} ${n(wy)}v${n(wh)}M${n(wx)} ${n(wy + wh * 0.42)}h${n(ww)}M${n(wx - 0.8)} ${n(wy + wh + 0.7)}h${n(ww + 1.6)}`;
    }
  const attic = type === "wide" ? "" : `<circle cx="${n(w / 2)}" cy="${n(-h - g * 0.32)}" r="${n(Math.min(3.4, w * 0.09))}" fill="${pane}"/>`;
  const chimney = type === "steps" ? "" : `<path d="M${n(w * 0.7)} ${n(-h - g * (type === "wide" ? 0.7 : 0.35))}V${n(-h - g - 5)}h5.500V${n(-h - g * (type === "wide" ? 0.7 : 0.1))}Z" fill="${p.night ? "#4a2a34" : "#8a4a3e"}"/><path d="M${n(w * 0.7 - 0.8)} ${n(-h - g - 4.5)}q3.500-4 7.100 0Z" fill="${p.snow}"/>`;
  const beams = type === "gable" && r() < 0.5 ? `<path d="M0 ${n(-h + 0.5)}H${n(w)}M${n(w / 2)} ${n(-h)}V${n(-h - g * 0.12)}M${n(w * 0.16)} ${n(-h)}L${n(w / 2)} ${n(-h - g * 0.62)} ${n(w * 0.84)} ${n(-h)}" fill="none" stroke="${p.trim}" stroke-width="1.100" opacity=".75"/>` : "";
  return `<g transform="translate(${n(x)} ${n(y)})scale(${n(k, 2)})">${chimney}<path d="${front}" transform="translate(2.500 1.500)" fill="#04101f" opacity="${n(p.shadow * 1.3, 2)}"/><path d="${front}" fill="${wall}"/><path d="M${n(w * 0.62)} 0V${n(-h)}H${n(w)}V0Z" fill="#04101f" opacity=".1"/>${beams}<path d="${holes}" fill="${pane}"/>${blink}${attic}<path d="${bars}" stroke="${p.trim}" stroke-width=".8" fill="none" opacity="${p.night ? 0.55 : 0.95}"/>${door}<path d="${roof}" fill="${p.snowLow}" transform="translate(0 1.300)"/><path d="${roof}" fill="${p.snow}"${p.night ? "" : ` stroke="#b9cddc" stroke-width=".7"`}/></g>`.replace(/(\.\d)00/g, "$1");
}

function church(x, y, k, p) {
  const wall = p.night ? "#8794a8" : "#efe6d6", spire = p.night ? "#2b5666" : "#3f7480";
  return `<g transform="translate(${n(x)} ${n(y)})scale(${k})"><path d="M17-34 54-34 54 0 2 0 2-62 17-62Z" transform="translate(2.500 1.500)" fill="#04101f" opacity="${p.shadow}"/><path d="M17 0V-26L36-42 55-26V0Z" fill="${wall}"/><path d="M13-24 36-46 59-24 56-22 36-40 16-22Z" fill="${p.snow}"/><path d="M2 0V-58H18V0Z" fill="${wall}"/><path d="M11 0V-58H18V0Z" fill="#04101f" opacity=".1"/><path d="M0-57 10-98 20-57Z" fill="${spire}"/><path d="M10-98 20-57H12Z" fill="#04101f" opacity=".18"/><path d="M10-98 5.500-79Q8-76 10-79 12-76 14.500-79Z" fill="${p.snow}"/><path d="M-1.500-56Q2-61 6-58 10-61 14-58 18-61 21.500-56Z" fill="${p.snow}"/><g transform="translate(10 -101)">${star(5, 5.5, 2.4, "#ffe08a", "#d9a63a")}</g><circle cx="10" cy="-46" r="4" fill="${p.trim}"/><path d="M10-49V-46L12-45" stroke="#3b2f35" stroke-width=".9" fill="none"/><path d="M7-22V-32q3-5 6 0V-22ZM24-6V-17q3-5 6 0V-6ZM42-6V-17q3-5 6 0V-6Z" fill="${p.window}"/><path d="M33 0V-12q3.500-5 7 0V0Z" fill="${p.night ? "#2a1a22" : "#4b2d2a"}"/><circle cx="36" cy="-28" r="4" fill="${p.window}"/><path d="M36-32V-24M32-28H40" stroke="${wall}" stroke-width="1"/></g>`;
}

/** Steam engine with three carriages, running right to left. About 168 long, wheels at y = 0. */
function train(p) {
  const wheels = (xs, R = 2.6) => xs.map((x) => `<circle cx="${x}" cy="${-R}" r="${R}" fill="#20242d"/><circle cx="${x}" cy="${-R}" r="${n(R * 0.4)}" fill="#d8c08a"/>`).join("");
  const car = (x, c, i) => `<path d="M${x}-4.500V-17Q${x}-19 ${x + 2}-19H${x + 34}Q${x + 36}-19 ${x + 36}-17V-4.500Z" fill="${c}"/><path d="M${x}-8H${x + 36}" stroke="#ead7a4" stroke-width=".8"/><path d="${[4, 12, 20, 28].map((o) => `M${x + o}-15.500h5v5h-5Z`).join("")}" fill="${p.window}"/><path d="M${x - 1}-18.500Q${x + 6}-22 ${x + 18}-21T${x + 37}-18.500Z" fill="${p.snow}"/>${wheels([x + 7, x + 13, x + 24, x + 30])}<path d="M${x - 4}-5H${x}" stroke="#20242d" stroke-width="1.400"/>`;
  const puffs = [0, 1, 2, 3].map((i) => `<g transform="translate(8 -26)"><circle class="u u${i}" r="${5 + (i % 2)}" transform="translate(${3 + i * 7} ${-i * 4})scale(${n(0.5 + i * 0.22, 2)})" fill="${p.smoke}"/></g>`).join("");
  const body = `<path d="M-1-4 5-4 5-8 2-8Z" fill="#8c2230"/><path d="M4-15H25V-6H4Z" fill="#23402f"/><path d="M4-15Q1-10.500 4-6Z" fill="#c9972f"/><path d="M11-15V-6M18-15V-6" stroke="#c9972f" stroke-width="1"/><path d="M6-15V-21H4.500V-23H11.500V-21H10V-15Z" fill="#20242d"/><path d="M14.500-15q2.500-4 5 0Z" fill="#c9972f"/><path d="M25-5V-21H38V-5Z" fill="#8c2230"/><path d="M28-18h7v6h-7Z" fill="${p.window}"/><path d="M23-20.500Q31-25 40-20.500Z" fill="${p.snow}"/><path d="M4-6H38V-4H4Z" fill="#8c2230"/>${wheels([9, 16, 23], 3.4)}${wheels([33], 2.8)}<path d="M9-3.400H23" stroke="#d8c08a" stroke-width="1.100"/><circle cx="3" cy="-14" r="1.600" fill="#fff2c0"/>`;
  return `${puffs}${body}${car(44, p.walls[4], 0)}${car(84, p.night ? "#2b5666" : "#2f6572", 1)}${car(124, p.walls[4], 2)}`.replace(/(\.\d)00/g, "$1");
}

const hill = (w, h, pts) => {
  let d = `M-6 ${h + 8}V${n(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (x0 + x1) / 2;
    d += `C${n(m)} ${n(y0)} ${n(m)} ${n(y1)} ${n(x1)} ${n(y1)}`;
  }
  return d + `V${h + 8}Z`;
};

/** The whole town, drawn on a strip `h` tall. Used under the README and along the foot of a header. */
function town(r, w, h, narrow, p, party = false) {
  const X = (v) => (v / 880) * w;
  const s = narrow ? 0.86 : 1;
  const far = hill(w, h, [[-6, h - 78], [X(120), h - 104], [X(290), h - 74], [X(470), h - 112], [X(650), h - 80], [X(800), h - 108], [w + 6, h - 84]]);
  const mid = hill(w, h, [[-6, h - 62], [X(160), h - 74], [X(360), h - 56], [X(560), h - 70], [X(760), h - 58], [w + 6, h - 72]]);
  const bank = `M-6 ${h + 8}V${h - 40}H${w + 6}V${h + 8}Z`;
  const near = hill(w, h, [[-6, h - 34], [X(130), h - 24], [X(330), h - 13], [X(560), h - 25], [X(730), h - 15], [w + 6, h - 36]]);
  let out = layer(far, p.hills[0], p, 0.6);
  const firs = narrow ? [[20, 88, 0.42, 2], [96, 82, 0.36, 2], [210, 104, 0.4, 2], [330, 92, 0.42, 2]] : [[36, 86, 0.5, 2], [66, 92, 0.42, 2], [214, 84, 0.44, 2], [240, 80, 0.36, 2], [446, 108, 0.5, 2], [476, 110, 0.42, 2], [632, 80, 0.4, 2], [822, 104, 0.5, 2], [850, 98, 0.42, 2]];
  firs.forEach(([x, y, k, t]) => { out += fir(x, h - y + 3, k, p.tree[t], p); });
  out += layer(mid, p.hills[1], p, 0.7);
  // Two streets: the back row stands on the hill, the front row on the railway bank.
  const row = narrow
    ? [["gable", 24, 24, 24], ["steps", 26, 32, 58], ["wide", 38, 20, 92], ["gable", 24, 28, 214], ["steps", 26, 34, 246], ["gable", 25, 22, 282], ["wide", 34, 20, 316]]
    : [["gable", 26, 26, 92], ["steps", 28, 38, 124], ["wide", 44, 22, 160], ["gable", 26, 32, 212], ["gable", 28, 22, 246], ["steps", 30, 42, 280], ["wide", 48, 24, 318], ["gable", 26, 30, 476], ["steps", 28, 38, 508], ["gable", 30, 24, 544], ["wide", 46, 24, 584], ["steps", 28, 34, 640], ["gable", 28, 30, 676], ["wide", 42, 20, 714]];
  const ground = (x) => {
    const pts = [[-6, 62], [X(160), 74], [X(360), 56], [X(560), 70], [X(760), 58], [w + 6, 72]];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
      const t = (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]), e = t * t * (3 - 2 * t);
      return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * e;
    }
    return 60;
  };
  if (party === true) out = fireworks(w, h, narrow, p) + out;
  out += (party ? clocktower : church)(narrow ? 148 : 396, h - ground(narrow ? 170 : 420) + 5, narrow ? 0.86 : 1.02, p);
  row.forEach(([type, ww, hh, x], i) => { out += house(r, x, h - ground(x + ww / 2) + 6, ww, hh, type, p.walls[(i * 3 + 1) % p.walls.length], p, narrow ? 0.94 : 1); });
  const lane = narrow ? [[10, 56, 0.6, 1], [132, 58, 0.55, 1], [205, 60, 0.5, 1], [352, 60, 0.62, 1]] : [[28, 58, 0.72, 1], [66, 60, 0.6, 1], [204, 58, 0.5, 1], [376, 52, 0.55, 1], [466, 56, 0.55, 1], [634, 58, 0.5, 1], [776, 54, 0.62, 1], [812, 56, 0.76, 1], [852, 60, 0.62, 1]];
  lane.forEach(([x, y, k, t]) => { out += fir(x, h - y + 12, k, p.tree[t], p); });
  // Railway bank with sleepers, then the train, then the near hill that hides its wheels now and then.
  let sleepers = "";
  for (let x = 4; x < w; x += 9) sleepers += `M${x} ${h - 38}h4`;
  out += layer(bank, p.hills[2], p, 0.6) + `<path d="${sleepers}" stroke="${p.night ? "#24406c" : "#8a7566"}" stroke-width="2.200"/><path d="M0 ${h - 40}H${w}" stroke="${p.night ? "#c4d6ec" : "#5d6b78"}" stroke-width="1.300"/>`.replace(/(\.\d)00/g, "$1");
  const rest = narrow ? 84 : 232;
  if (!party) out += `<g class="r" style="--rest:${rest}px;--a:${w + 10}px;--b:-190px;animation-delay:-${n((46 * (w + 10 - rest)) / (w + 200))}s"><g transform="translate(0 ${h - 40})scale(${s})">${train(p)}</g></g>`;
  out += layer(near, p.hills[3], p, 0.9, p.hillEdge);
  const front = narrow ? [[34, 24, 0.95, 0], [66, 18, 0.66, 0], [322, 24, 0.9, 0]] : [[40, 24, 1.2, 0], [84, 20, 0.84, 0], [690, 14, 0.74, 0], [806, 20, 1.02, 0], [846, 26, 1.26, 0]];
  front.forEach(([x, y, k, t]) => { out += fir(x, h - y + 8, k, p.tree[t], p); });
  if (party) return out + lamps(w, h, narrow, p);
  return out + deer(narrow ? 236 : 566, h - (narrow ? 12 : 17), narrow ? 0.72 : 0.84, p);
}

/** A stag and a doe, cut from one dark sheet. */
function deer(x, y, k, p) {
  const c = p.night ? "#16243f" : "#5a3a31";
  const stag = "M0 0 1.500-15C-1-19-1-24 2-27 8-30 18-29 24-30 27-33 29-38 30-43L27-45C24-47 22-51 22-56L23.500-56C24-52 25.500-49.500 28-48.500 27-52 27-55 28-59L29.500-59C29-55 29.500-52 31-49L33-49C34-53 36-56 36-60L37.500-60C38-56 36.500-52 35-48.500 37.500-49.500 39.500-51 40.500-54L42-54C41.500-49 38.500-46.500 35.500-45.500L42-41.500C42.500-40 41.500-39 40-39L35-39C34-33 32-27 29-23L29.500-12 30.500 0H28L26-12 23.500-19C18-17 12-17 8-18L5-13 4 0H1.500Z".replace(/(\.\d)00/g, "$1");
  const doe = "M0 0 1.500-12C-.5-16 0-20 3-22 8-24.500 15-23.500 19-25L17-33C16-34 13-34.500 12-35.500 11.500-37 13-38 15-38.500L18-41 17-44.500 20-42 23-44 21.500-40.500C23-37 24-30 23.500-26 23.500-22 23-20 21.500-18.500L22.500 0H20L18-14C14-13 9-13 6-14L4-9 3 0H1Z".replace(/(\.\d)00/g, "$1");
  return `<g transform="translate(${x} ${y})scale(${k})"><path d="${stag}" transform="translate(2 1.500)" fill="#04101f" opacity="${p.shadow}"/><path d="${stag}" fill="${c}"/><g transform="translate(-34 2)"><path d="${doe}" fill="${c}"/></g></g>`;
}

function christmasBottom({ theme, narrow }) {
  const p = PALETTE[theme], r = rng(narrow ? 6 : 3);
  const [w, h] = narrow ? [360, 190] : [880, 200];
  return (open(w, h, `${FLAKE}<clipPath id="cp"><path d="${frame(w, h, p)}"/></clipPath>`) +
    `<g clip-path="url(#cp)">${snow(rng(9), w, h - 50, narrow ? 12 : 28, p)}${town(r, w, h, narrow, p)}</g></svg>`);
}

/** The owner's header becomes the backdrop on this stage: sky hangs in front of it, the town stands before it. */
function christmasHeader({ theme, narrow }) {
  const p = PALETTE[theme], r = rng(12), w = narrow ? 440 : 880, above = narrow ? 30 : 34, tall = narrow ? 150 : 170, sink = narrow ? 44 : 52;
  const y = (base, depth, pow) => (x) => base + depth * Math.abs((2 * x) / w - 1) ** pow, q = narrow ? 0.78 : 1;
  const sky = [[y(30 * q, 22 * q, 3), 40 * q, 70 * q, 2], [y(18 * q, 20 * q, 3.4), 34 * q, 60 * q, 1], [y(6 * q, 18 * q, 4), 28 * q, 48 * q, 0]].map(([f, a, b, c]) => layer(curtain(r, w, f, a, b), p.sky[c], p, 0.8));
  const at = narrow ? [[13, 68, 5, 7, RED, 3], [427, 72, 5, 7, GOLD, 1], [220, 48, 8, 9, GOLD, 2]] : [[22, 92, 5, 9, RED, 3], [856, 96, 5, 9, GOLD, 1], [440, 62, 8, 12, GOLD, 2], [404, 48, 5, 6, PAPER, 0], [478, 50, 5, 6, RED, 1]];
  const stars = at.map(([x, yy, k, R, [a, b], i]) => hung(x, -6, yy, shadowed(star(k, R, R * (k === 8 ? 0.34 : 0.45), a, b)), p, i)).join("");
  return open(w, "{{total}}", `${FLAKE}<clipPath id="cp"><path d="M0-${tall}H${w}V${p.night ? `-6Q${w} 0 ${w - 6} 0H6Q0 0 0-6` : "0H0"}Z"/></clipPath><clipPath id="hc"><path d="M0 0H${w}V{{height}}H0Z"/></clipPath>`) + picture(w, above) +
    `<g transform="translate(0 ${above})" clip-path="url(#hc)"><g style="--h:{{height}}">${snow(rng(9), w, 0, narrow ? 16 : 30, p, true)}</g></g>${sky[0]}${stars}${sky[1]}${sky[2]}` +
    `<g transform="translate(0 {{total}})" clip-path="url(#cp)"><g transform="translate(0-${tall})">${town(rng(3), w, tall, narrow, p)}</g></g></svg>`;
}

// ---------------------------------------------------------------- New Year

const PARTY = {
  light: { wall: "#e4eef5", fans: [["#1f3f74", "#2f5a9c"], ["#d9a62e", "#f0cb68"], ["#b01f2e", "#d14a52"], ["#2b7f86", "#4aa7a8"], ["#f4f7fa", "#cfdde9"]], text: "#1b3767", textLit: "#3a63a5", string: "#8296aa" },
  dark: { wall: "#101d3d", fans: [["#28508f", "#3d72bd"], ["#c4922a", "#edc765"], ["#a32634", "#cf4a55"], ["#23757d", "#43a3a3"], ["#c5d3e6", "#8ea5c4"]], text: "#ffe2a0", textLit: "#fff6dc", string: "#8ea5c4" },
};

/** A pleated paper fan. `from` and `to` in degrees; a full turn makes a rosette. */
function fan(R, [dark, lit], from, to, pleats, p, ring = null) {
  let a = "", b = "", rim = "";
  const at = (deg, rad) => `${n(Math.cos((deg * Math.PI) / 180) * rad)} ${n(Math.sin((deg * Math.PI) / 180) * rad)}`;
  const step = (to - from) / pleats;
  for (let i = 0; i < pleats; i++) {
    const s = from + i * step, m = s + step / 2;
    a += `M0 0L${at(s, R * 0.94)} ${at(m, R)}Z`;
    b += `M0 0L${at(m, R)} ${at(s + step, R * 0.94)}Z`;
    if (ring) rim += `M${at(s, R * 0.66)}L${at(m, R * 0.7)} ${at(s + step, R * 0.66)} ${at(s + step, R * 0.56)} ${at(m, R * 0.6)} ${at(s, R * 0.56)}Z`;
  }
  const shape = `<path d="${a}${b}"/>`;
  return `<g transform="translate(1 2.5)" opacity="${n(p.shadow * 0.9, 2)}">${shape}</g><g transform="translate(2 5.5)" opacity="${n(p.shadow * 0.55, 2)}">${shape}</g><path d="${b}" fill="${lit}"/><path d="${a}" fill="${dark}"/>${ring ? `<path d="${rim}" fill="${ring}" opacity=".9"/>` : ""}<circle r="${n(R * 0.13)}" fill="${ring ?? lit}"/><circle r="${n(R * 0.13)}" fill="none" stroke="#04101f" stroke-opacity=".2"/>`;
}

/** A curled paper ribbon. */
function ribbon(x, y, len, color, i) {
  let d = "M0 0", back = "";
  for (let k = 0; k < len; k++) {
    d += `q${k % 2 ? -9 : 9} 5 0 10`;
    if (k % 2) back += `M0 ${k * 10}q-9 5 0 10`;
  }
  return `<g transform="translate(${x} ${y})"><g class="z z${i % 4}"><path d="${d}" fill="none" stroke="${color}" stroke-width="3.4"/><path d="${back}" fill="none" stroke="#04101f" stroke-width="3.4" opacity=".28"/></g></g>`;
}

function confetti(r, w, h, count, q, header = false) {
  let s = "";
  for (let i = 0; i < count; i++) {
    const f = header ? { ...fallingIn(r, w, [22, 36]), y: 0 } : falling(r, w, h, [10, 19]);
    s += `<g ${f.attrs}><path transform="translate(${n(f.x)} ${n(f.y)})rotate(${r.int(0, 170)})" d="M-2.6-1.5H2.6V1.5H-2.6Z" fill="${r.pick(q.fans.slice(0, 4))[1]}"/></g>`;
  }
  return s;
}

/** Fans along the upper edge: [x, y, radius, colours, whole?]. */
function fans(list, q, p) {
  return list.map(([x, y, R, c, whole], i) => `<g transform="translate(${x} ${y})">${whole ? `<g class="z z${i % 4}"><path d="M0 0V${whole}" stroke="${q.string}" stroke-width=".9"/><g transform="translate(0 ${whole})">${fan(R, q.fans[c], 0, 360, 26, p, q.fans[(c + 1) % 4][1])}</g></g>` : fan(R, q.fans[c], -4, 184, 17, p, q.fans[(c + 1) % 5][1])}</g>`).join("");
}

function newYearTop({ theme, narrow }) {
  const p = { ...PALETTE[theme], ...PARTY[theme] }, q = PARTY[theme], [w, h] = narrow ? [360, 164] : [880, 196];
  p.thread = q.string;
  // The wall behind the party, its lower edge cut into pennants.
  const teeth = narrow ? 15 : 22, step = w / teeth;
  let wall = `M0-8V${h - 34}`;
  for (let i = 0; i < teeth; i++) wall += `L${n((i + 0.5) * step)} ${h - 14} ${n((i + 1) * step)} ${h - 34}`;
  const list = narrow
    ? [[0, 0, 62, 0], [360, 0, 62, 2], [58, -6, 40, 1], [302, -6, 40, 3], [108, -10, 44, 2], [252, -10, 44, 0], [180, -12, 46, 1], [28, -8, 13, 4, 128], [334, -8, 12, 1, 132]]
    : [[0, 0, 96, 0], [880, 0, 96, 3], [108, -8, 74, 2], [772, -8, 74, 0], [206, -14, 62, 1], [674, -14, 62, 2], [296, -18, 60, 3], [584, -18, 60, 1], [440, -22, 74, 0], [370, -14, 44, 4], [510, -14, 44, 4], [64, -8, 25, 1, 134], [150, -8, 17, 3, 146], [816, -8, 25, 2, 132], [730, -8, 17, 1, 148]];
  const ribbons = narrow ? [] : [[196, 36, 9, 2, 0], [684, 36, 9, 0, 1], [24, 80, 8, 3, 2], [858, 82, 8, 1, 3]];
  return open(w, h, WORDS) + layer(`${wall}V-8Z`, q.wall, p, 0.8) + ribbons.map(([x, y, l, c, i]) => ribbon(x, y, l, q.fans[c][1], i)).join("") + confetti(rng(9), w, h - 20, narrow ? 14 : 34, q) +
    fans(list, q, p) + words(p, narrow) + "</svg>";
}

/** Rosettes that open in the sky over the town. */
function fireworks(w, h, narrow, p) {
  const q = PARTY[p.night ? "dark" : "light"];
  const at = narrow ? [[60, h - 140, 22, 1], [290, h - 146, 25, 2], [120, h - 158, 15, 3]] : [[88, h - 146, 30, 1], [206, h - 158, 22, 3], [566, h - 150, 26, 2], [690, h - 160, 20, 0], [798, h - 144, 30, 1]];
  return at.map(([x, y, R, c], i) => `<g transform="translate(${x} ${y})"><g class="pop o${i % 4}">${fan(R, q.fans[c], 0, 360, 18, { shadow: p.shadow * 0.5 })}${star(12, R * 0.62, R * 0.2, "#fff", q.fans[c][1])}</g></g>`).join("");
}

function clocktower(x, y, k, p) {
  const wall = p.night ? "#8794a8" : "#efe6d6", roof = p.night ? "#2b5666" : "#3f7480";
  return `<g transform="translate(${n(x)} ${n(y)})scale(${k})"><path d="M8 0V-82H46V0Z" transform="translate(2.500 1.500)" fill="#04101f" opacity="${p.shadow}"/><path d="M8 0V-82H46V0Z" fill="${wall}"/><path d="M32 0V-82H46V0Z" fill="#04101f" opacity=".1"/><path d="M4-82H50V-77H4Z" fill="${roof}"/><path d="M7-82 27-116 47-82Z" fill="${roof}"/><path d="M27-116 47-82H31Z" fill="#04101f" opacity=".18"/><path d="M27-116 17.500-99Q22-96 27-99 32-96 36.500-99Z" fill="${p.snow}"/><path d="M2-81Q9-88 16-83 22-88 27-83 33-88 38-83 45-88 52-81Z" fill="${p.snow}"/><path d="M27-116V-126" stroke="${p.trim}" stroke-width="1.200"/><path d="M27-126 38-122.500 27-119Z" fill="#c33443"/><circle cx="27" cy="-60" r="14.500" fill="${roof}"/><circle cx="27" cy="-60" r="12.500" fill="${p.night ? "#ffeeb8" : "#fffaf0"}"/><path d="M27-71V-68.500M27-51.500V-49M16-60H18.500M35.500-60H38" stroke="#3b2f35" stroke-width="1.200"/><path d="M27-60V-69.500M27-60 25.500-66.500" stroke="#3b2f35" stroke-width="1.600" stroke-linecap="round"/><path d="M15-34v-7q3-4.500 6 0v7ZM33-34v-7q3-4.500 6 0v7ZM15-14v-8q3-4.500 6 0v8ZM33-14v-8q3-4.500 6 0v8Z" fill="${p.window}"/><path d="M22.500 0V-10q4.500-5 9 0V0Z" fill="${p.night ? "#2a1a22" : "#4b2d2a"}"/></g>`.replace(/(\.\d)00/g, "$1");
}

/** A string of paper lanterns in front of the town instead of the deer. */
function lamps(w, h, narrow, p) {
  const q = PARTY[p.night ? "dark" : "light"], posts = narrow ? [100, 190, 280] : [170, 330, 490, 650], y = h - (narrow ? 50 : 56);
  let s = "", line = "";
  posts.forEach((x, i) => {
    s += `<path d="M${x} ${h - 12}V${y}" stroke="${p.night ? "#16243f" : "#5a3a31"}" stroke-width="2.4"/><circle cx="${x}" cy="${y - 1.5}" r="2.6" fill="${q.fans[1][0]}"/>`;
    if (i) {
      const x0 = posts[i - 1], mid = (x0 + x) / 2;
      line += `M${x0} ${y}Q${mid} ${y + 26} ${x} ${y}`;
      [0.2, 0.5, 0.8].forEach((t, j) => {
        const lx = x0 + (x - x0) * t, ly = y + 52 * t * (1 - t), c = q.fans[(i + j) % 4];
        s += `<g transform="translate(${n(lx)} ${n(ly)})"><path d="M-1.500 0h3v2h-3z" fill="${q.fans[1][0]}"/><path d="M0 1.500C5.500 1.500 6.500 5 6.500 7.500S5.500 13.500 0 13.500-6.500 10-6.500 7.500-5.500 1.500 0 1.500Z" fill="${p.night ? "#ffd56a" : c[1]}"/><path d="M0 1.500C2.500 4 2.500 11 0 13.500-2.500 11-2.500 4 0 1.500M-5 3.500Q-3.500 7.500-5 11.500M5 3.500Q3.500 7.500 5 11.500" fill="none" stroke="${c[0]}" stroke-width=".9"/></g>`.replace(/(\.\d)00/g, "$1");
      });
    }
  });
  return `<path d="${line}" fill="none" stroke="${p.night ? "#c4d6ec" : "#5d6b78"}" stroke-width="1.1"/>${s}`;
}

/** The airship that brings the year. The digits come from the lettering, one path each. */
function airship(p, k) {
  const q = PARTY[p.night ? "dark" : "light"], hull = "M-92 0C-92-22-52-33 0-33S86-22 96 0C86 22 52 33 0 33S-92 22-92 0Z";
  const digits = [0, 1, 2, 3].map((i) => `<path d="{{digit${i + 1}}}" transform="translate(${-45 + i * 30} 14.500)scale(.42)"/>`).join("").replace(/\.500/g, ".5");
  return `<g transform="scale(${k})"><path d="M66-6 104-34 112-30 100 0 112 30 104 34 66 6Z" fill="${q.fans[2][0]}"/><path d="M66-6 104-34 112-30 100 0Z" fill="${q.fans[2][1]}"/>${lift(hull, p, 0.8)}<path d="${hull}" fill="${p.night ? "#e9dcbd" : "#fffaf0"}"/><clipPath id="hu"><path d="${hull}"/></clipPath><g clip-path="url(#hu)"><path d="M-100 12Q0 40 104 12V40H-100Z" fill="#04101f" opacity=".12"/><path d="M-100-20Q0-46 104-20V-13Q0-38-100-13Z" fill="${q.fans[1][0]}"/><path d="M-100 20Q0 46 104 20V13Q0 38-100 13Z" fill="${q.fans[1][0]}"/><path d="M-96-34V34H-74Q-84 0-74-34Z" fill="${q.fans[2][0]}"/></g><g fill="#04101f" opacity=".18" transform="translate(1 1.6)">${digits}</g><g fill="${p.night ? "#a32634" : "#b01f2e"}">${digits}</g><path d="M-22 32-18 40M22 32 18 40" stroke="${p.thread}" stroke-width="1.2"/><path d="M-26 40H26L20 52H-18Z" fill="${q.fans[0][0]}"/><path d="M-18 43h6v4h-6zM-8 43h6v4h-6zM2 43h6v4h-6zM12 43h6v4h-6z" fill="${p.window}"/><path d="M-26 40H26" stroke="${q.fans[1][1]}" stroke-width="1.6"/></g>`;
}

function newYearBottom({ theme, narrow }) {
  const p = PALETTE[theme], q = PARTY[theme], r = rng(narrow ? 6 : 3), [w, h] = narrow ? [360, 214] : [880, 226], k = narrow ? 0.74 : 0.86, rest = narrow ? 196 : 640;
  return open(w, h, `<clipPath id="cp"><path d="${frame(w, h, p)}"/></clipPath>`) + `<g clip-path="url(#cp)">${confetti(rng(9), w, h - 60, narrow ? 12 : 30, q)}${town(r, w, h, narrow, p, true)}` +
    `<g class="r" style="--rest:${rest}px;--a:${w + 110}px;--b:-110px;animation-delay:-${n((46 * (w + 110 - rest)) / (w + 220))}s"><g class="bob"><g transform="translate(0 ${narrow ? 34 : 40})">${airship(p, k)}</g></g></g></g></svg>`;
}

function newYearHeader({ theme, narrow }) {
  const p = PALETTE[theme], q = PARTY[theme], w = narrow ? 440 : 880, above = narrow ? 30 : 34, tall = narrow ? 150 : 170;
  const list = narrow
    ? [[0, -6, 48, 0], [440, -6, 48, 3], [66, -12, 40, 2], [374, -12, 40, 0], [130, -16, 40, 1], [310, -16, 40, 2], [184, -20, 40, 3], [256, -20, 40, 1], [220, -20, 46, 0]]
    : [[0, -4, 62, 0], [880, -4, 62, 3], [84, -12, 54, 2], [796, -12, 54, 0], [168, -18, 54, 1], [712, -18, 54, 2], [250, -20, 52, 3], [630, -20, 52, 1], [330, -20, 50, 0], [550, -20, 50, 3], [440, -24, 64, 2], [386, -14, 34, 4], [494, -14, 34, 4]];
  return open(w, "{{total}}", `<clipPath id="cp"><path d="M0-${tall + 60}H${w}V${p.night ? `-6Q${w} 0 ${w - 6} 0H6Q0 0 0-6` : "0H0"}Z"/></clipPath><clipPath id="hc"><path d="M0 0H${w}V{{height}}H0Z"/></clipPath>`) + picture(w, above) +
    `<g transform="translate(0 ${above})" clip-path="url(#hc)"><g style="--h:{{height}}">${confetti(rng(9), w, 0, narrow ? 16 : 32, q, true)}</g></g>${fans(list, q, p)}` +
    `<g transform="translate(0 {{total}})" clip-path="url(#cp)"><g transform="translate(0-${tall})">${town(rng(3), w, tall, narrow, p, "quiet")}</g></g></svg>`;
}

export const draw = {
  christmas: { top: christmasTop, bottom: christmasBottom, header: christmasHeader },
  "new-year": { top: newYearTop, bottom: newYearBottom, header: newYearHeader },
};
