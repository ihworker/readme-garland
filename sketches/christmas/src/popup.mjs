// Sketch 2, "Pop-up": the README becomes the air in a paper theatre, cut-out sky above it, a town below.
// Light theme is a winter day, dark theme is the same town at night with the windows lit.
import { rng, n, outline, tidy } from "./lib.mjs";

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
const sheet = (d, fill, p, depth = 1, edge = "") => `${lift(d, p, depth)}<path d="${d}" fill="${fill}"${edge ? ` stroke="${edge}" stroke-width=".8"` : ""}/>`;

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

const css = (calm) => calm ? "" : `
.z{animation:z 7s ease-in-out infinite;transform-origin:0 0}.z1{animation-duration:8.600s;animation-delay:-3s}.z2{animation-duration:6.200s;animation-delay:-4.500s}.z3{animation-duration:9.400s;animation-delay:-1.500s}
.t{animation:t linear infinite}.r{animation:r 46s linear infinite}.u{animation:u 5s ease-out infinite}.u1{animation-delay:-1.250s}.u2{animation-delay:-2.500s}.u3{animation-delay:-3.750s}
.v{animation:v 23s steps(1) infinite}.v1{animation-delay:-5s}.v2{animation-delay:-11s}.v3{animation-delay:-17s}
@keyframes z{0%,100%{transform:rotate(-2.600deg)}50%{transform:rotate(2.600deg)}}
@keyframes t{to{transform:translate(var(--x),var(--y))}}
@keyframes r{from{transform:translateX(var(--a))}to{transform:translateX(var(--b))}}
@keyframes u{from{transform:translate(0,0)scale(.35);opacity:0}18%{opacity:1}to{transform:translate(26px,-20px)scale(1.250);opacity:0}}
@keyframes v{0%,62%{opacity:1}63%,88%{opacity:.12}89%{opacity:1}}`.replace(/(\.\d)00/g, "$1").replace(/(\.\d\d)0/g, "$1");

const open = (w, h, calm, label, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"><style>${css(calm)}</style><defs>${defs}</defs>`;

/** Punched-paper snow: round discs and a few cut flakes. */
const FLAKE = `<path id="fl" d="M0-6 1.200-3.200 3.600-4.300 3.100-1.700 6 0 3.100 1.700 3.600 4.300 1.200 3.200 0 6-1.200 3.200-3.600 4.300-3.100 1.700-6 0-3.100-1.700-3.600-4.300-1.200-3.200ZM0-1.700-1.500 0 0 1.700 1.500 0Z" fill-rule="evenodd"/>`.replace(/(\.\d)00/g, "$1");
function snow(r, w, h, count, p, calm) {
  let s = "";
  for (let i = 0; i < count; i++) {
    const cut = i % 3 === 0, x = r.range(8, w - 8), y = calm ? r.range(8, h - 8) : -10, time = r.range(13, 24);
    const fall = `class="t" style="--x:${n(r.range(-30, 30), 0)}px;--y:${h + 20}px;animation-duration:${n(time)}s;animation-delay:-${n(r.range(0, time))}s"`;
    s += cut ? `<g ${fall}><use href="#fl" transform="translate(${n(x)} ${n(y)})rotate(${n(r.range(0, 60), 0)})scale(${n(r.range(0.65, 1.1), 2)})"/></g>` : `<circle ${fall} cx="${n(x)}" cy="${n(y)}" r="${n(r.range(1.1, 2.2))}"/>`;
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
  return shapes.map(([y, a, b], i) => sheet(curtain(r, w, y, a * scale, b * scale), p.sky[3 - i], p, i ? 1 : 0.7));
}

export function top({ theme, narrow, calm, greeting, fonts }) {
  const p = PALETTE[theme], r = rng(narrow ? 31 : 12);
  const [w, h] = narrow ? [360, 160] : [880, 190];
  const [back, l2, l1, l0] = skyLayers(r, w, narrow, p);
  const size = narrow ? 33.5 : 60;
  const text = outline(greeting, fonts.elsie, size);
  const tw = text.box[2] - text.box[0], tx = (w - tw) / 2 - text.box[0], ty = narrow ? 103 : 130;
  // The words hang on threads, tied wherever the outline reaches highest, so any script can hang.
  const points = [...text.d.matchAll(/(-?[\d.]+) (-?[\d.]+)(?=[MLQCZ]|$)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const ties = (narrow ? [0.05, 0.96] : [0.04, 0.5, 0.94]).map((k) => {
    const goal = text.box[0] + tw * k;
    const [x, y] = points.filter((q) => Math.abs(q[0] - goal) < tw * 0.05).sort((a, b) => a[1] - b[1])[0];
    return `<path d="M${n(x)}-${ty + 4}V${n(y + 1)}" stroke="${p.thread}" stroke-width=".9"/>`;
  }).join("");
  const words = `<g transform="translate(${n(tx)} ${ty})">${ties}${lift(text.d, p, narrow ? 0.55 : 0.85)}<path d="${text.d}" fill="${p.textLit}" transform="translate(0 -.8)"/><path d="${text.d}" fill="${p.text}"/></g>`;
  const stars = narrow
    ? [[20, 78, 5, 11, GOLD, 0], [341, 82, 5, 11, RED, 1], [62, 136, 8, 9, RED, 2], [298, 140, 8, 9, GOLD, 3]]
    : [[150, 112, 8, 22, GOLD, 1], [206, 60, 5, 10, PAPER, 2], [52, 146, 5, 14, RED, 3], [742, 70, 5, 11, GOLD, 0], [796, 132, 8, 18, RED, 2], [846, 160, 5, 9, PAPER, 1]];
  const hang = stars.map(([x, y, k, R, [a, b], i]) => hung(x, -6, y, shadowed(star(k, R, R * (k === 8 ? 0.34 : 0.45), a, b)), p, i));
  const lamp = p.night && !narrow ? hung(104, -6, 58, moon(24, p), p, 0) : narrow || p.night ? "" : hung(98, -6, 78, shadowed(star(8, 17, 6, ...PAPER)), p, 0);
  return tidy(open(w, h, calm, greeting, FLAKE) + back + l2 +
    `<g opacity="${p.night ? 0.8 : 0.9}">${snow(rng(4), w, h - 26, narrow ? 12 : 26, { confetti: "#ffffff" }, calm)}</g>` +
    hang.filter((_, i) => i % 2).join("") + l1 + lamp + hang.filter((_, i) => !(i % 2)).join("") + words + l0 + `</svg>`);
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
function train(p, calm) {
  const wheels = (xs, R = 2.6) => xs.map((x) => `<circle cx="${x}" cy="${-R}" r="${R}" fill="#20242d"/><circle cx="${x}" cy="${-R}" r="${n(R * 0.4)}" fill="#d8c08a"/>`).join("");
  const car = (x, c, i) => `<path d="M${x}-4.500V-17Q${x}-19 ${x + 2}-19H${x + 34}Q${x + 36}-19 ${x + 36}-17V-4.500Z" fill="${c}"/><path d="M${x}-8H${x + 36}" stroke="#ead7a4" stroke-width=".8"/><path d="${[4, 12, 20, 28].map((o) => `M${x + o}-15.500h5v5h-5Z`).join("")}" fill="${p.window}"/><path d="M${x - 1}-18.500Q${x + 6}-22 ${x + 18}-21T${x + 37}-18.500Z" fill="${p.snow}"/>${wheels([x + 7, x + 13, x + 24, x + 30])}<path d="M${x - 4}-5H${x}" stroke="#20242d" stroke-width="1.400"/>`;
  const puffs = [0, 1, 2, 3].map((i) => `<g transform="translate(8 -26)"><circle class="u u${i}" r="${5 + (i % 2)}" ${calm ? `transform="translate(${3 + i * 7} ${-i * 4})scale(${n(0.5 + i * 0.22, 2)})"` : ""} fill="${p.smoke}"/></g>`).join("");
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
function town(r, w, h, narrow, p, calm) {
  const X = (v) => (v / 880) * w;
  const s = narrow ? 0.86 : 1;
  const far = hill(w, h, [[-6, h - 78], [X(120), h - 104], [X(290), h - 74], [X(470), h - 112], [X(650), h - 80], [X(800), h - 108], [w + 6, h - 84]]);
  const mid = hill(w, h, [[-6, h - 62], [X(160), h - 74], [X(360), h - 56], [X(560), h - 70], [X(760), h - 58], [w + 6, h - 72]]);
  const bank = `M-6 ${h + 8}V${h - 40}H${w + 6}V${h + 8}Z`;
  const near = hill(w, h, [[-6, h - 34], [X(130), h - 24], [X(330), h - 13], [X(560), h - 25], [X(730), h - 15], [w + 6, h - 36]]);
  let out = sheet(far, p.hills[0], p, 0.6);
  const firs = narrow ? [[20, 88, 0.42, 2], [96, 82, 0.36, 2], [210, 104, 0.4, 2], [330, 92, 0.42, 2]] : [[36, 86, 0.5, 2], [66, 92, 0.42, 2], [214, 84, 0.44, 2], [240, 80, 0.36, 2], [446, 108, 0.5, 2], [476, 110, 0.42, 2], [632, 80, 0.4, 2], [822, 104, 0.5, 2], [850, 98, 0.42, 2]];
  firs.forEach(([x, y, k, t]) => { out += fir(x, h - y + 3, k, p.tree[t], p); });
  out += sheet(mid, p.hills[1], p, 0.7);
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
  out += church(narrow ? 148 : 396, h - ground(narrow ? 170 : 420) + 5, narrow ? 0.86 : 1.02, p);
  row.forEach(([type, ww, hh, x], i) => { out += house(r, x, h - ground(x + ww / 2) + 6, ww, hh, type, p.walls[(i * 3 + 1) % p.walls.length], p, narrow ? 0.94 : 1); });
  const lane = narrow ? [[10, 56, 0.6, 1], [132, 58, 0.55, 1], [205, 60, 0.5, 1], [352, 60, 0.62, 1]] : [[28, 58, 0.72, 1], [66, 60, 0.6, 1], [204, 58, 0.5, 1], [376, 52, 0.55, 1], [466, 56, 0.55, 1], [634, 58, 0.5, 1], [776, 54, 0.62, 1], [812, 56, 0.76, 1], [852, 60, 0.62, 1]];
  lane.forEach(([x, y, k, t]) => { out += fir(x, h - y + 12, k, p.tree[t], p); });
  // Railway bank with sleepers, then the train, then the near hill that hides its wheels now and then.
  let sleepers = "";
  for (let x = 4; x < w; x += 9) sleepers += `M${x} ${h - 38}h4`;
  out += sheet(bank, p.hills[2], p, 0.6) + `<path d="${sleepers}" stroke="${p.night ? "#24406c" : "#8a7566"}" stroke-width="2.200"/><path d="M0 ${h - 40}H${w}" stroke="${p.night ? "#c4d6ec" : "#5d6b78"}" stroke-width="1.300"/>`.replace(/(\.\d)00/g, "$1");
  const rest = narrow ? 84 : 232;
  out += `<g class="r" style="--a:${w + 10}px;--b:-190px;animation-delay:-${n((46 * (w + 10 - rest)) / (w + 200))}s"${calm ? ` transform="translate(${rest} 0)"` : ""}><g transform="translate(0 ${h - 40})scale(${s})">${train(p, calm)}</g></g>`;
  out += sheet(near, p.hills[3], p, 0.9, p.hillEdge);
  const front = narrow ? [[34, 24, 0.95, 0], [66, 18, 0.66, 0], [322, 24, 0.9, 0]] : [[40, 24, 1.2, 0], [84, 20, 0.84, 0], [690, 14, 0.74, 0], [806, 20, 1.02, 0], [846, 26, 1.26, 0]];
  front.forEach(([x, y, k, t]) => { out += fir(x, h - y + 8, k, p.tree[t], p); });
  return out + deer(narrow ? 236 : 566, h - (narrow ? 12 : 17), narrow ? 0.72 : 0.84, p);
}

/** A stag and a doe, cut from one dark sheet. */
function deer(x, y, k, p) {
  const c = p.night ? "#16243f" : "#5a3a31";
  const stag = "M0 0 1.500-15C-1-19-1-24 2-27 8-30 18-29 24-30 27-33 29-38 30-43L27-45C24-47 22-51 22-56L23.500-56C24-52 25.500-49.500 28-48.500 27-52 27-55 28-59L29.500-59C29-55 29.500-52 31-49L33-49C34-53 36-56 36-60L37.500-60C38-56 36.500-52 35-48.500 37.500-49.500 39.500-51 40.500-54L42-54C41.500-49 38.500-46.500 35.500-45.500L42-41.500C42.500-40 41.500-39 40-39L35-39C34-33 32-27 29-23L29.500-12 30.500 0H28L26-12 23.500-19C18-17 12-17 8-18L5-13 4 0H1.500Z".replace(/(\.\d)00/g, "$1");
  const doe = "M0 0 1.500-12C-.5-16 0-20 3-22 8-24.500 15-23.500 19-25L17-33C16-34 13-34.500 12-35.500 11.500-37 13-38 15-38.500L18-41 17-44.500 20-42 23-44 21.500-40.500C23-37 24-30 23.500-26 23.500-22 23-20 21.500-18.500L22.500 0H20L18-14C14-13 9-13 6-14L4-9 3 0H1Z".replace(/(\.\d)00/g, "$1");
  return `<g transform="translate(${x} ${y})scale(${k})"><path d="${stag}" transform="translate(2 1.500)" fill="#04101f" opacity="${p.shadow}"/><path d="${stag}" fill="${c}"/><g transform="translate(-34 2)"><path d="${doe}" fill="${c}"/></g></g>`;
}

export function bottom({ theme, narrow, calm }) {
  const p = PALETTE[theme], r = rng(narrow ? 6 : 3);
  const [w, h] = narrow ? [360, 190] : [880, 200];
  return tidy(open(w, h, calm, "", `${FLAKE}<clipPath id="cp"><path d="${frame(w, h, p)}"/></clipPath>`) +
    `<g clip-path="url(#cp)">${snow(rng(9), w, h - 50, narrow ? 12 : 28, p, calm)}${town(r, w, h, narrow, p, calm)}</g></svg>`);
}

/** The owner's header becomes the backdrop on this stage: sky hangs in front of it, the town stands before it. */
export function header({ theme, calm, href, width, height }) {
  const p = PALETTE[theme], r = rng(12);
  const w = 880, h = Math.round((height / width) * 880), pad = 34, foot = 118, total = pad + h + foot;
  const y = (base, depth, pow) => (x) => base + depth * Math.abs((2 * x) / w - 1) ** pow;
  const sky = [[y(30, 22, 3), 40, 70, 2], [y(18, 20, 3.4), 34, 60, 1], [y(6, 18, 4), 28, 48, 0]].map(([f, a, b, c]) => sheet(curtain(r, w, f, a, b), p.sky[c], p, 0.8));
  const stars = [[22, 92, 5, 9, RED, 3], [856, 96, 5, 9, GOLD, 1], [440, 62, 8, 12, GOLD, 2], [404, 48, 5, 6, PAPER, 0], [478, 50, 5, 6, RED, 1]]
    .map(([x, yy, k, R, [a, b], i]) => hung(x, -6, yy, shadowed(star(k, R, R * (k === 8 ? 0.34 : 0.45), a, b)), p, i)).join("");
  return tidy(open(w, total, calm, "", `${FLAKE}<clipPath id="cp"><path d="${frame(w, total, p)}"/></clipPath>`) +
    `<g clip-path="url(#cp)"><image href="${href}" y="${pad}" width="880" height="${h}"/>${snow(rng(9), w, total - 60, 30, p, calm)}${sky[0]}${stars}${sky[1]}${sky[2]}` +
    `<g transform="translate(0 ${total - 170})">${town(rng(3), w, 170, false, p, calm)}</g></g></svg>`);
}
