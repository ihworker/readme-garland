// Lanterns: plum blossom and silk lanterns for the Lunar New Year, a river with koi and floating lights below.
import { FALL, RAIN, RAIN_MOVES, falling, fallingIn, n, picture, rng, sheet } from "./lib.mjs";

const PALETTE = {
  light: { text: "#a81c22", edge: "#d9a441", wood: ["#4b2c2a", "#7a4a40"], petal: ["#fbe3e6", "#ef9fb0", "#c9475f"], leafless: "#5b3631", gold: ["#d39a34", "#f1cf82"], hills: ["#cfe3e1", "#9cc7c4", "#5f9f9f"], hillTop: ["#7fb3b1", "#3f8587", "#1f5f66"], water: ["#dcecee", "#b7d7dc"], wave: "#5c9ea6", night: false, glow: 0.5 },
  dark: { text: "#ffd98a", edge: "#a8303a", wood: ["#6a4540", "#94685c"], petal: ["#ffdfe4", "#f08ba0", "#c23f59"], leafless: "#6a4540", gold: ["#d9a441", "#ffe0a0"], hills: ["#142b3a", "#1a3d4a", "#22525c"], hillTop: ["#2d5866", "#3b7480", "#4b8f95"], water: ["#0f2430", "#163543"], wave: "#3f7d8a", night: true, glow: 1 },
};
const MOTION = `${FALL}${RAIN_MOVES}
.sw{animation:sw 6.4s ease-in-out infinite}.s1{animation-duration:7.6s;animation-delay:-2.2s}.s2{animation-duration:5.6s;animation-delay:-3.8s}@keyframes sw{0%,100%{transform:rotate(-2.6deg)}50%{transform:rotate(2.6deg)}}
.lit{animation:lit 4.6s ease-in-out infinite}.l1{animation-delay:-1.4s}.l2{animation-delay:-3s}@keyframes lit{0%,100%{opacity:1}50%{opacity:.55}}
.fl{animation:fl 7s ease-in-out infinite}.f1{animation-delay:-2.4s}.f2{animation-delay:-4.7s}@keyframes fl{0%,100%{transform:translate(0,0)rotate(-1.5deg)}50%{transform:translate(7px,-2.5px)rotate(1.5deg)}}
.swim{animation:swim 34s linear infinite}.w1{animation-duration:43s}@keyframes swim{from{transform:translateX(var(--a))}to{transform:translateX(var(--b))}}
.tail{animation:tail 1.5s ease-in-out infinite;transform-origin:-17px 0}@keyframes tail{0%,100%{transform:skewY(-9deg)}50%{transform:skewY(9deg)}}`;
const STILL = `${RAIN}.swim{transform:translateX(var(--rest))}`;

const defs = (p) => `
<radialGradient id="silk" cx=".5" cy=".52" r=".62"><stop offset="0" stop-color="#ff9a5c"/><stop offset=".3" stop-color="#ea4a3a"/><stop offset=".72" stop-color="#c3272b"/><stop offset="1" stop-color="#8e1a1e"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#ffb35c" stop-opacity="${0.6 * p.glow}"/><stop offset=".5" stop-color="#ff8a4c" stop-opacity="${0.22 * p.glow}"/><stop offset="1" stop-color="#ff8a4c" stop-opacity="0"/></radialGradient>
<linearGradient id="gilt" x2="1"><stop offset="0" stop-color="#a66f1d"/><stop offset=".35" stop-color="#ffe6a6"/><stop offset=".7" stop-color="#d39a34"/><stop offset="1" stop-color="#8f5d15"/></linearGradient>
<g id="bl">${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a})" d="M0-.6C-4.600-2.600-5.800-7.600-2.800-10.400-1.700-11.300-.7-10.900 0-9.900.7-10.900 1.700-11.300 2.800-10.400 5.800-7.600 4.600-2.600 0-.6Z" fill="${p.petal[0]}"/><path transform="rotate(${a})" d="M0-.6C-2-2-2.600-4.600-1.400-6.200-.6-5.200.6-5.200 1.400-6.200 2.600-4.600 2-2 0-.6Z" fill="${p.petal[1]}"/>`).join("")}<path d="${[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => { const t = (a * Math.PI) / 180, l = a % 80 ? 5 : 6.2; return `M0 0L${n(Math.cos(t) * l)} ${n(Math.sin(t) * l)}`; }).join("")}" stroke="${p.petal[2]}" stroke-width=".5"/>${[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => { const t = (a * Math.PI) / 180, l = a % 80 ? 5 : 6.2; return `<circle cx="${n(Math.cos(t) * l)}" cy="${n(Math.sin(t) * l)}" r=".8" fill="#e8b94a"/>`; }).join("")}<circle r="1.3" fill="${p.petal[2]}"/></g>
<g id="bud"><path d="M0 0C-3.600-1-4.200-5.600 0-7.600 4.200-5.600 3.600-1 0 0Z" fill="${p.petal[1]}"/><path d="M0 0C-1.600-1.600-1.600-5 0-7.600 1.600-5 1.600-1.600 0 0Z" fill="${p.petal[0]}"/><path d="M-2.800-1.600Q0 1.600 2.800-1.600L1.400.8H-1.400Z" fill="${p.petal[2]}"/></g>`.replace(/(\.\d)00/g, "$1");

/** A silk lantern hung from (0, 0). */
function lantern(R, drop, i) {
  const H = R * 0.82, y = drop + H + 5;
  let ribs = "";
  for (const k of [0.82, 0.56, 0.28]) ribs += `M0 ${n(y - H)}C${n(-R * k * 1.33)} ${n(y - H)} ${n(-R * k * 1.33)} ${n(y + H)} 0 ${n(y + H)}M0 ${n(y - H)}C${n(R * k * 1.33)} ${n(y - H)} ${n(R * k * 1.33)} ${n(y + H)} 0 ${n(y + H)}`;
  let strands = "";
  for (let k = -4; k <= 4; k++) strands += `M${n(k * 0.55)} ${n(y + H + 15)}Q${n(k * 0.9)} ${n(y + H + 24)} ${n(k * 0.85)} ${n(y + H + 24 + R * 0.55 - Math.abs(k) * 0.7)}`;
  return `<g class="sw s${i % 3}"><path d="M0-2V${n(y - H - 4)}" stroke="#a81c22" stroke-width="1.2"/><circle cy="${n(y)}" r="${n(R * 1.9)}" fill="url(#halo)" class="lit l${i % 3}"/><ellipse cy="${n(y)}" rx="${R}" ry="${n(H)}" fill="url(#silk)"/><path d="${ribs}M0 ${n(y - H)}V${n(y + H)}" fill="none" stroke="#7d1418" stroke-width=".8" opacity=".55"/><path d="M${n(-R * 0.62)} ${n(y - H * 0.5)}Q${n(-R * 0.9)} ${n(y)} ${n(-R * 0.66)} ${n(y + H * 0.42)}" fill="none" stroke="#ffd2b0" stroke-width="${n(R * 0.07)}" stroke-linecap="round" opacity=".5"/>
<path d="M${n(-R * 0.42)} ${n(y - H - 3)}H${n(R * 0.42)}V${n(y - H + 3.5)}Q0 ${n(y - H + 6)} ${n(-R * 0.42)} ${n(y - H + 3.5)}ZM${n(-R * 0.42)} ${n(y + H + 3)}H${n(R * 0.42)}V${n(y + H - 3.5)}Q0 ${n(y + H - 6)} ${n(-R * 0.42)} ${n(y + H - 3.5)}Z" fill="url(#gilt)"/><path d="M${n(-R * 0.72)} ${n(y - H * 0.12)}Q0 ${n(y + H * 0.02)} ${n(R * 0.72)} ${n(y - H * 0.12)}V${n(y + H * 0.12)}Q0 ${n(y + H * 0.26)} ${n(-R * 0.72)} ${n(y + H * 0.12)}Z" fill="none" stroke="#f2cf82" stroke-width=".9" opacity=".9"/><path d="${[-0.44, 0, 0.44].map((k) => `M${n(R * k - 3)} ${n(y + H * 0.06)}l3-3 3 3-3 3z`).join("")}" fill="#f2cf82"/>
<path d="M0 ${n(y + H + 3)}V${n(y + H + 9)}" stroke="#d39a34" stroke-width="1.2"/><circle cy="${n(y + H + 11)}" r="2.8" fill="#c3272b"/><path d="M-2.6 ${n(y + H + 13)}H2.6V${n(y + H + 16)}H-2.6Z" fill="url(#gilt)"/><path d="${strands}" fill="none" stroke="#c3272b" stroke-width=".95"/></g>`;
}

/** One plum branch, drawn towards the right from (0, 0): a trunk of strokes that thin out, then twigs. */
function branch(r, p, scale, flip) {
  const main = [["M-14-6C20 6 40 26 78 28S140 18 176 34", 7.5], ["M176 34C204 46 226 40 262 50", 4.6], ["M262 50C286 56 300 54 318 60", 2.6]];
  const twigs = [["M60 27C74 46 72 62 88 78", 3.4], ["M88 78C94 88 92 96 100 106", 1.9], ["M118 22C132 10 146 8 162-2", 2.8], ["M188 38C196 54 210 60 214 78", 2.6], ["M236 45C250 34 262 32 276 22", 2.2], ["M150 26C152 40 146 50 152 62", 1.8]];
  const bark = [...main, ...twigs].map(([d, w]) => `<path d="${d}" stroke-width="${w}"/>`).join(""), light = [...main, ...twigs.slice(0, 1)].map(([d, w]) => `<path d="${d}" stroke-width="${n(w * 0.3)}" transform="translate(-.6 ${n(-w * 0.2)})"/>`).join("");
  const flowers = [[88, 80, 1.15], [101, 106, 0.8], [76, 44, 0.85], [162, -1, 1], [146, 7, 0.75], [214, 78, 1.05], [205, 58, 0.75], [276, 22, 0.95], [256, 33, 0.7], [152, 62, 0.85], [318, 60, 0.9], [298, 55, 0.7], [178, 32, 0.95], [120, 20, 0.85], [40, 18, 1], [22, 10, 0.75], [238, 47, 0.8]];
  const buds = [[95, 94, 160], [170, -6, 50], [219, 88, 170], [284, 17, 60], [326, 63, 100], [155, 72, 180], [131, 11, 10], [62, 62, 200]];
  return `<g transform="scale(${flip ? -scale : scale} ${scale})"><g fill="none" stroke-linecap="round" stroke="${p.wood[0]}">${bark}</g><g fill="none" stroke-linecap="round" stroke="${p.wood[1]}">${light}</g>${buds.map(([x, y, a]) => `<use href="#bud" transform="translate(${x} ${y})rotate(${a})scale(.8)"/>`).join("")}${flowers.map(([x, y, k]) => `<use href="#bl" transform="translate(${x} ${y})rotate(${r.int(0, 71)})scale(${k})"/>`).join("")}</g>`;
}

function petals(r, w, h, count, p, header = false) {
  let s = "";
  for (let i = 0; i < count; i++) {
    const f = header ? { ...fallingIn(r, w, [24, 40]), y: 0 } : falling(r, w, h, [13, 24]);
    s += `<g ${f.attrs}><path transform="translate(${n(f.x)} ${n(f.y)})rotate(${r.int(0, 360)})scale(${n(r.range(0.55, 0.95), 2)})" d="M0 5C-5 2-5-4 0-6 5-4 5 2 0 5Z" fill="${p.petal[i % 2]}" stroke="${p.petal[1]}" stroke-width=".5"/></g>`;
  }
  return s;
}

/** An auspicious cloud in gold line. */
const cloud = (x, y, k, p) => `<g transform="translate(${x} ${y})scale(${k})" fill="none" stroke="${p.gold[0]}" stroke-width="1.6" stroke-linecap="round" opacity="${p.night ? 0.8 : 0.75}"><path d="M-46 12H40C52 12 54-2 44-5 40-6 36-3 37 1M44-5C42-18 24-20 20-9 19-5 22-1 26-2M20-9C12-26-14-24-15-7-15-2-10 1-6-1M-15-7C-26-14-38-6-34 3-33 7-28 8-26 5M-34 3C-44 2-50 8-46 12M-30 18H24M-12 24H36"/></g>`;

const GREETING = (p) => `<path d="{{greeting}}" fill="none" stroke="${p.edge}" stroke-width="3.4" stroke-linejoin="round" opacity="${p.night ? 0.75 : 0.9}"/><path d="{{greeting}}" fill="${p.text}"/>`;

function top({ theme, narrow }) {
  const p = PALETTE[theme], r = rng(18), [w, h] = narrow ? [360, 170] : [880, 206];
  const hang = narrow ? [[44, 16, 13, 26, 0], [318, 14, 13, 30, 1], [84, 26, 9, 8, 2], [280, 24, 9, 8, 0]] : [[62, 22, 25, 46, 0], [128, 26, 17, 12, 1], [206, 38, 13, 16, 2], [818, 22, 25, 46, 2], [752, 26, 17, 12, 0], [674, 38, 13, 16, 1]];
  return sheet(w, h, STILL, MOTION, defs(p)) + (narrow ? cloud(180, 28, 0.62, p) : cloud(330, 34, 0.85, p) + cloud(552, 46, 0.7, p) + cloud(440, 26, 0.55, p)) +
    `<g transform="translate(0 ${narrow ? 6 : 10})">${branch(rng(3), p, narrow ? 0.46 : 0.86, false)}</g><g transform="translate(${w} ${narrow ? 6 : 10})">${branch(rng(8), p, narrow ? 0.46 : 0.86, true)}</g>` +
    hang.map(([x, y, R, drop, i]) => `<g transform="translate(${x} ${y})">${lantern(R, drop, i)}</g>`).join("") + petals(r, w, h, narrow ? 9 : 20, p) + GREETING(p) + "</svg>";
}

/** Koi seen from above, swimming to the right. */
function koi(k, patch) {
  return `<g transform="scale(${k})"><g class="tail"><path d="M-17 0C-26-3-33-10-42-9-37-4-36-2-37 0-36 2-37 4-42 9-33 10-26 3-17 0Z" fill="#fff" stroke="${patch}" stroke-width=".8" opacity=".92"/><path d="M-20 0-36-5M-20 0-36 5M-20 0H-34" stroke="${patch}" stroke-width=".6"/></g><path d="M8-7C4-15-3-18-9-17-7-12-4-8 0-6ZM8 7C4 15-3 18-9 17-7 12-4 8 0 6Z" fill="#fff" stroke="${patch}" stroke-width=".7" opacity=".9"/><path d="M27 0C27-5 20-9 10-9-2-9-13-4-19 0-13 4-2 9 10 9 20 9 27 5 27 0Z" fill="#fff"/><path d="M27 0C27-5 20-9 13-9 11-4 15 1 12 5 16 9 24 5 27 0ZM4-9C-3-8-9-6-13-3-9 2-1 1 3-2 6-5 6-8 4-9ZM-3 8C-8 7-12 5-15 2-11 0-5 3-3 8Z" fill="${patch}"/><path d="M-12 0Q4-2 18 0" fill="none" stroke="#00000022" stroke-width="1"/><circle cx="20" cy="-5" r="1.2" fill="#20181a"/><circle cx="20" cy="5" r="1.2" fill="#20181a"/><path d="M27-1.500q4-2 5-4M27 1.500q4 2 5 4" fill="none" stroke="#fff" stroke-width=".7"/></g>`.replace(/\.500/g, ".5");
}

/** A paper lotus with a candle, floating. */
const lotus = (x, y, k, i) => `<g transform="translate(${x} ${y})scale(${k})"><g class="fl f${i % 3}"><ellipse cy="9" rx="30" ry="5" fill="#ffb35c" opacity=".3" class="lit l${i % 3}"/><circle cy="-8" r="34" fill="url(#halo)" class="lit l${(i + 1) % 3}"/><path d="M-22 4C-30-2-30-9-27-13-20-11-15-5-13 2ZM22 4C30-2 30-9 27-13 20-11 15-5 13 2Z" fill="#c9475f"/><path d="M-15 6C-22-3-21-14-15-20-8-15-4-6-4 5ZM15 6C22-3 21-14 15-20 8-15 4-6 4 5Z" fill="#ef7f95"/><path d="M0-19C1.800-16 1.800-13.500 0-11.500-1.800-13.500-1.800-16 0-19Z" fill="#fff3c4"/><path d="M-9 7C-12-4-7-15 0-22 7-15 12-4 9 7Z" fill="#fbb8c4"/><path d="M-9 7C-12-4-7-15 0-22-3-12-4-2-3 8Z" fill="#fdd7dd"/><path d="M-20 5C-14-1-8 0-4 8ZM20 5C14-1 8 0 4 8Z" fill="#fbe3e6"/><path d="M-24 6Q0 14 24 6 18 12 0 12.500-18 12-24 6Z" fill="#8e1a1e"/></g></g>`.replace(/(\.\d)00/g, "$1");

function river(p, w, h, narrow) {
  const X = (v) => n((v / 880) * w), ridge = (pts, base) => `M-4 ${base}V${pts[0][1]}` + pts.slice(1).map(([x, y], i) => { const [a, b] = pts[i], m = (a + x) / 2; return `C${X(m)} ${b} ${X(m)} ${y} ${X(x)} ${y}`; }).join("") + `V${base}Z`;
  const line = h - 58;
  const back = [[-10, line - 26], [90, line - 62], [170, line - 34], [280, line - 74], [390, line - 30], [500, line - 58], [610, line - 24], [720, line - 68], [810, line - 36], [890, line - 54]];
  const mid = [[-10, line - 10], [140, line - 36], [250, line - 8], [420, line - 34], [560, line - 6], [690, line - 40], [800, line - 10], [890, line - 26]];
  let scales = "";
  const S = narrow ? 11 : 13;
  for (let row = 0, y = line + 8; y < h + 10; row++, y += S * 0.52)
    for (let x = row % 2 ? 0 : -S; x < w + S; x += S * 2) scales += `M${n(x - S)} ${n(y)}A${S} ${S} 0 0 1 ${n(x + S)} ${n(y)}M${n(x - S * 0.62)} ${n(y)}A${n(S * 0.62)} ${n(S * 0.62)} 0 0 1 ${n(x + S * 0.62)} ${n(y)}`;
  const tint = (id, a, b) => `<linearGradient id="${id}" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  return {
    defs: tint("m0", p.hillTop[0], p.hills[0]) + tint("m1", p.hillTop[1], p.hills[1]) + `<linearGradient id="wv" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".15"/><stop offset=".6" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient><mask id="wm"><path d="M0 0H${w}V${h}H0Z" fill="url(#wv)"/></mask>`,
    hills: `<path d="${ridge(back, line + 12)}" fill="url(#m0)" stroke="${p.gold[0]}" stroke-width="1"/><path d="${ridge(mid, line + 12)}" fill="url(#m1)" stroke="${p.gold[0]}" stroke-width="1.2"/>`,
    water: `<path d="M-4 ${line + 6}Q${X(220)} ${line - 2} ${X(440)} ${line + 6}T${w + 4} ${line + 4}V${h + 4}H-4Z" fill="${p.water[0]}"/><path d="M-4 ${line + 6}Q${X(220)} ${line - 2} ${X(440)} ${line + 6}T${w + 4} ${line + 4}" fill="none" stroke="${p.gold[0]}" stroke-width="1.2"/><g mask="url(#wm)"><path d="${scales}" fill="none" stroke="${p.wave}" stroke-width=".9"/></g>`,
    line,
  };
}
const fish = (w, narrow, line, still) => {
  const go = (rest, y, k, patch, cls) => `<g class="swim ${cls}" style="--rest:${rest}px;--a:-60px;--b:${w + 60}px;animation-delay:-${n(((cls ? 43 : 34) * (rest + 60)) / (w + 120))}s"><g transform="translate(0 ${y})">${koi(k, patch)}</g></g>`;
  return go(narrow ? 120 : 330, line + 26, narrow ? 0.72 : 0.92, "#c3272b", "") + go(narrow ? 250 : 520, line + 42, narrow ? 0.58 : 0.74, "#d9583f", "w1");
};

function bottom({ theme, narrow }) {
  const p = PALETTE[theme], [w, h] = narrow ? [360, 160] : [880, 176], v = river(p, w, h, narrow), sun = narrow ? [262, 44, 24] : [628, 46, 34];
  const lights = narrow ? [[60, v.line + 14, 0.62, 0], [196, v.line + 6, 0.42, 1], [318, v.line + 22, 0.7, 2]] : [[92, v.line + 22, 0.96, 0], [214, v.line + 8, 0.56, 1], [448, v.line + 10, 0.62, 2], [676, v.line + 8, 0.54, 0], [784, v.line + 26, 1, 1]];
  return sheet(w, h, STILL, MOTION, defs(p) + v.defs + `<clipPath id="fr"><path d="M0 0H${w}V${h - 8}Q${w} ${h} ${w - 8} ${h}H8Q0 ${h} 0 ${h - 8}Z"/></clipPath>`) + `<g clip-path="url(#fr)"><circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2]}" fill="${p.night ? "#ffe9b8" : "#d2342f"}"/>${p.night ? `<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2] * 1.9}" fill="url(#halo)"/>` : ""}` +
    (narrow ? cloud(90, 30, 0.5, p) : cloud(150, 34, 0.8, p) + cloud(420, 26, 0.6, p) + cloud(770, 40, 0.66, p)) + v.hills + v.water + fish(w, narrow, v.line) + lights.map((l) => lotus(...l)).join("") + petals(rng(5), w, h, narrow ? 6 : 14, p) + "</g></svg>";
}

function header({ theme, narrow, room }) {
  const p = PALETTE[theme], w = narrow ? 440 : 880, { above, below } = room, v = river(p, w, below, narrow);
  const hang = narrow ? [[30, 10, 8, 4, 0], [410, 10, 8, 4, 1]] : [[46, 16, 14, 8, 0], [118, 24, 9, 4, 1], [834, 16, 14, 8, 2], [762, 24, 9, 4, 0]];
  const lights = narrow ? [[60, v.line + 16, 0.5, 0], [380, v.line + 18, 0.52, 2]] : [[92, v.line + 20, 0.72, 0], [450, v.line + 12, 0.5, 2], [792, v.line + 22, 0.74, 1]];
  return sheet(w, "{{total}}", STILL, MOTION, defs(p) + v.defs + `<clipPath id="fr"><path d="M0 0H${w}V${below}H0Z"/></clipPath><clipPath id="hc"><path d="M0 0H${w}V{{height}}H0Z"/></clipPath>`) + picture(w, above) +
    `<g transform="translate(0 ${above})" clip-path="url(#hc)"><g style="--h:{{height}}">${petals(rng(12), w, 0, narrow ? 12 : 24, p, true)}</g></g>` +
    `<g transform="translate(0 6)">${branch(rng(3), p, narrow ? 0.36 : 0.6, false)}</g><g transform="translate(${w} 6)">${branch(rng(8), p, narrow ? 0.36 : 0.6, true)}</g>${narrow ? cloud(220, 22, 0.5, p) : cloud(440, 34, 0.7, p) + cloud(330, 26, 0.45, p) + cloud(550, 26, 0.45, p)}` +
    hang.map(([x, y, R, drop, i]) => `<g transform="translate(${x} ${y})">${lantern(R, drop, i)}</g>`).join("") +
    `<svg y="{{foot}}" width="${w}" height="${below}" viewBox="0 0 ${w} ${below}"><g clip-path="url(#fr)">${v.hills}${v.water}${fish(w, narrow, v.line)}${lights.map((l) => lotus(...l)).join("")}</g></svg></svg>`;
}

export const draw = { "lunar-new-year": { top, bottom, header } };
