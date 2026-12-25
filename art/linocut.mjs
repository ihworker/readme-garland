// Linocut: Halloween carved in black and bone with one ghostly green. A crooked house, bats, a cat that blinks.
import { RAIN, RAIN_MOVES, fallingIn, n, picture, rng, sheet } from "./lib.mjs";

const PALETTE = {
  light: { ink: "#17151f", cut: "#ffffff", glow: "#a9c93a", glow2: "#dfe98a", text: "#17151f", moon: "#e9e4d2", moonCut: "#cfc8ae", mist: "#7f8a96", pump: "#3d3a4c", hill2: "#3a3748" },
  dark: { ink: "#3d4559", cut: "#0d1117", glow: "#c4e04a", glow2: "#f0f7a8", text: "#eee9d8", moon: "#eee9d8", moonCut: "#cdc6ac", mist: "#8d99a8", night: true, pump: "#5a6480", hill2: "#272d3b" },
};
const MOTION = `${RAIN_MOVES}
.bat{animation:bat 19s linear infinite}@keyframes bat{0%{transform:translate(0,0)}25%{transform:translate(46px,-16px)}50%{transform:translate(12px,-26px)}75%{transform:translate(-38px,-8px)}100%{transform:translate(0,0)}}.v1{animation-delay:-6s;animation-duration:23s}.v2{animation-delay:-13s;animation-duration:16s}
.flap{animation:flap .42s ease-in-out infinite alternate}@keyframes flap{from{transform:scaleY(1)}to{transform:scaleY(.35)}}
.web{animation:web 7s ease-in-out infinite}@keyframes web{0%,100%{transform:translateY(0)}50%{transform:translateY(22px)}}.line{animation:line 7s ease-in-out infinite}@keyframes line{0%,100%{transform:scaleY(1)}50%{transform:scaleY(var(--s))}}
.blink{animation:blink 6s steps(1) infinite}.k1{animation-delay:-2.3s}.k2{animation-delay:-4.1s}@keyframes blink{0%,91%{opacity:1}92%,96%{opacity:0}97%{opacity:1}}
.glim{animation:glim 3.4s ease-in-out infinite}.g1{animation-delay:-1.1s}.g2{animation-delay:-2.2s}@keyframes glim{0%,100%{opacity:1}45%{opacity:.62}60%{opacity:.9}}
.fog{animation:fog 26s ease-in-out infinite}.o1{animation-duration:33s;animation-delay:-12s}@keyframes fog{0%,100%{transform:translateX(-18px)}50%{transform:translateX(22px)}}
.tailc{animation:tailc 4.4s ease-in-out infinite;transform-box:fill-box;transform-origin:0% 100%}@keyframes tailc{0%,100%{transform:rotate(0)}50%{transform:rotate(11deg)}}`;

const defs = (p) => `<g id="wing"><path d="M0-1C4-7 8-8 12-7 13-11 18-14 25-14 22-11 21-8 22-4 18-6 15-4 14 0 11-3 7-2 5 3 3 1 1 1 0 3Z"/></g>
<g id="bat"><g class="flap"><use href="#wing"/><use href="#wing" transform="scale(-1 1)"/></g><path d="M-2.600-5-2-1.500V4Q0 8 2 4V-1.500L2.600-5 .9-3H-.9Z"/></g>
<radialGradient id="aura"><stop offset="0" stop-color="${p.glow}" stop-opacity=".5"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>`.replace(/(\.\d)00/g, "$1");
const bat = (x, y, k, i, fill) => `<g transform="translate(${x} ${y})"><g class="bat v${i % 3}"><use href="#bat" transform="scale(${k})rotate(${(i % 3) * 9 - 9})" fill="${fill}"/></g></g>`;

/** Gouge marks along a line: the tapered cuts that make a print look carved. */
function gouges(r, x, y, w, h, count, angle, fill) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const gx = x + r.range(0, w), gy = y + r.range(0, h), l = r.range(5, 15), a = ((angle + r.range(-9, 9)) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), t = r.range(0.5, 1.1);
    d += `M${n(gx)} ${n(gy)}Q${n(gx + c * l * 0.5 - s * t)} ${n(gy + s * l * 0.5 + c * t)} ${n(gx + c * l)} ${n(gy + s * l)}Q${n(gx + c * l * 0.5 + s * t)} ${n(gy + s * l * 0.5 - c * t)} ${n(gx)} ${n(gy)}Z`;
  }
  return `<path d="${d}" fill="${fill}"/>`;
}

/** A dead branch reaching right from (0, 0), as one carved shape with cut highlights. */
function deadBranch(p) {
  const limb = (pts, w0, w1) => {
    const left = [], right = [];
    pts.forEach(([x, y], i) => {
      const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l, w = w0 + ((w1 - w0) * i) / (pts.length - 1);
      left.push(`${n(x + nx * w)} ${n(y + ny * w)}`);
      right.unshift(`${n(x - nx * w)} ${n(y - ny * w)}`);
    });
    return `M${left.join("L")}L${right.join("L")}Z`;
  };
  const limbs = [
    [[[-12, 26], [22, 18], [48, 30], [86, 24], [118, 38], [150, 34], [186, 46], [222, 42]], 9, 0.8],
    [[[48, 30], [62, 50], [60, 72], [74, 90], [72, 108]], 5, 0.6], [[[60, 72], [46, 84], [44, 98]], 2.4, 0.5],
    [[[86, 24], [98, 8], [118, 2], [128, -10]], 4, 0.5], [[[118, 38], [132, 54], [150, 60], [158, 76]], 3.4, 0.5],
    [[[150, 34], [164, 20], [182, 18], [194, 6]], 2.6, 0.5], [[[150, 60], [168, 62], [180, 72]], 1.6, 0.4], [[[22, 18], [30, 2], [44, -6]], 3.4, 0.5], [[[186, 46], [198, 58], [214, 60]], 1.5, 0.4], [[[74, 90], [88, 96], [94, 108]], 1.5, 0.4],
  ];
  const cuts = "M2 22Q20 15 40 25 58 32 84 21M94 28Q112 34 120 40M54 36Q64 52 63 66M128 41Q146 37 156 38M100 12 116 5M30 14 35 3";
  return `<path d="${limbs.map((l) => limb(...l)).join("")}" fill="${p.ink}" stroke="${p.ink}" stroke-width="1" stroke-linejoin="round"/><path d="${cuts}" fill="none" stroke="${p.cut}" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="9 5 3 6" opacity=".7"/>`;
}

function moon(x, y, R, p, seed) {
  const r = rng(seed);
  let cuts = "";
  for (let i = 0; i < R * 1.5; i++) {
    const yy = r.range(-R * 0.9, R * 0.9), half = Math.sqrt(R * R - yy * yy) * 0.92, from = r.range(-half, half * 0.6), l = r.range(6, R * 0.7);
    const to = Math.min(half, from + l);
    cuts += `M${n(from)} ${n(yy)}Q${n((from + to) / 2)} ${n(yy + 1.3)} ${n(to)} ${n(yy)}Q${n((from + to) / 2)} ${n(yy - 0.7)} ${n(from)} ${n(yy)}Z`;
  }
  return `<g transform="translate(${x} ${y})"><circle r="${n(R * 1.5)}" fill="url(#aura)" opacity=".55"/><circle r="${R}" fill="${p.moon}"/><path d="${cuts}" fill="${p.moonCut}"/><path d="M${n(-R * 0.4)} ${n(-R * 0.3)}a${n(R * 0.17)} ${n(R * 0.14)} 0 1 0 .1 0ZM${n(R * 0.3)} ${n(R * 0.18)}a${n(R * 0.12)} ${n(R * 0.1)} 0 1 0 .1 0ZM${n(R * 0.18)} ${n(-R * 0.55)}a${n(R * 0.08)} ${n(R * 0.07)} 0 1 0 .1 0Z" fill="${p.moonCut}"/></g>`;
}

const spider = (x, y, drop, k, p) => `<g transform="translate(${x} ${y})"><path class="line" style="--s:${n((drop + 22) / drop, 3)}" d="M0 0V${drop}" stroke="${p.mist}" stroke-width=".9"/><g class="web"><g transform="translate(0 ${drop})scale(${k})"><path d="M-4 5C-12 0-14-4-15-9M-5 8C-13 6-17 3-20-1M-5 10C-13 12-16 15-18 20M-3 13C-8 17-9 21-9 26M4 5C12 0 14-4 15-9M5 8C13 6 17 3 20-1M5 10C13 12 16 15 18 20M3 13C8 17 9 21 9 26" fill="none" stroke="${p.ink}" stroke-width="1.7" stroke-linecap="round"/><ellipse cy="11" rx="6.5" ry="7.5" fill="${p.ink}"/><circle cy="2" r="4.4" fill="${p.ink}"/><path d="M0 6 2.4 10 0 14-2.4 10Z" fill="${p.glow}"/><circle cx="-1.7" cy="1" r="1" fill="${p.glow2}"/><circle cx="1.7" cy="1" r="1" fill="${p.glow2}"/></g></g></g>`;

const GREETING = (p) => `<use href="#words" fill="none" stroke="${p.night ? "#151a25" : p.moon}" stroke-width="${p.night ? 7 : 0}" stroke-linejoin="round"/><use href="#words" x="1.6" y="3" fill="${p.glow}"/><use href="#words" fill="${p.text}"/>`, WORDS = `<path id="words" d="{{greeting}}"/>`;

function top({ theme, narrow }) {
  const p = PALETTE[theme], [w, h] = narrow ? [360, 162] : [880, 200], b = deadBranch(p), k = narrow ? 0.56 : 1.06;
  const bats = narrow ? [[120, 34, 0.6, 0], [238, 26, 0.72, 1], [196, 50, 0.46, 2]] : [[330, 42, 0.95, 0], [566, 34, 1.15, 1], [502, 66, 0.62, 2], [270, 88, 0.56, 1], [638, 82, 0.7, 0]];
  return sheet(w, h, RAIN, MOTION, defs(p) + WORDS) + moon(w / 2, narrow ? 62 : 82, narrow ? 50 : 72, p, 5) + `<g transform="scale(${k})">${b}</g><g transform="translate(${w} 0)scale(${-k} ${k})">${b}</g>` +
    (narrow ? spider(42, 14, 46, 0.6, p) : spider(196, 44, 62, 0.95, p) + spider(806, 34, 84, 0.72, p)) + bats.map(([x, y, s, i]) => bat(x, y, s, i, p.ink)).join("") + GREETING(p) + "</svg>";
}

/** A tall house nobody has fixed in years. Origin at the foot of its left wall. */
const house = (p) => {
  const pane = (d, i) => `<path class="glim g${i % 3}" d="${d}" fill="${i % 4 === 3 ? p.glow2 : p.glow}"/>`;
  return `<path d="M0 0 3-44-5-42 14-74 17-92 26-92 27-79 33-84 41-60 39-58 42-88 36-86 52-124 68-86 63-87 62-60 72-70 92-42 86-43 88 0Z" fill="${p.ink}"/><path d="M52-124V-136M52-134 62-131 52-127" fill="${p.ink}" stroke="${p.ink}" stroke-width="1.5"/>
<path d="M-2-43 14-70 38-58M39-86 52-117 65-86M66-62 72-66 88-43M6-40V-4M44-84V-60M60-84V-62M83-40V-4" fill="none" stroke="${p.cut}" stroke-width="1.2" stroke-dasharray="11 4 5 3" opacity=".75"/>${pane("M47-80Q52-87 57-80V-68H47Z", 0)}${pane("M12-40H22V-27H12Z", 1)}${pane("M66-40H77V-26H66Z", 2)}${pane("M17-60Q21-65 25-60V-52H17Z", 3)}${pane("M66-17H76V-7H66Z", 5)}<path d="M52-86V-68M47-75H57M17-40V-27M12-34H22M71-40V-26M66-33H77M21-63V-52M71-17V-7" stroke="${p.ink}" stroke-width="1.3"/><path d="M36 0V-20Q43-30 50-20V0Z" fill="${p.glow}" class="glim g1"/><path d="M38 0V-19Q43-26 48-19V0Z" fill="${p.ink}"/><circle cx="46" cy="-10" r="1" fill="${p.glow2}"/><path d="M28 0H58V-3H28Z" fill="${p.ink}"/>`;
};
const grave = (x, y, k, kind, p) => `<g transform="translate(${x} ${n(y)})scale(${k})rotate(${kind * 4 - 5})">${[`<path d="M-9 4V-15Q-9-25 0-25T9-15V4Z" fill="${p.ink}"/><path d="M-4-14H4M-5-10H5M-3-6H3" stroke="${p.cut}" stroke-width="1.3"/>`, `<path d="M-3 4V-14H-11V-20H-3V-28H3V-20H11V-14H3V4Z" fill="${p.ink}"/><path d="M0-25V0M-8-17H8" stroke="${p.cut}" stroke-width="1" stroke-dasharray="5 3"/>`, `<path d="M-10 4V-12L0-22 10-12V4Z" fill="${p.ink}"/><circle cy="-10" r="3.4" fill="none" stroke="${p.cut}" stroke-width="1.2"/><path d="M-6-2H6" stroke="${p.cut}" stroke-width="1.3"/>`][kind]}</g>`;
/** A carved pumpkin, about 44 wide. Three faces. */
const pumpkin = (x, y, k, face, p) => `<g transform="translate(${x} ${n(y)})scale(${k})"><circle cy="-15" r="38" fill="url(#aura)" class="glim g${face}"/><path d="M-3-29C-4-36-1-40 6-42L8-38C3-36 2-33 3-29Z" fill="${p.ink}"/><path d="M0-30C6-33 21-31 22-15S11 2 0 1-22 1-22-15-6-33 0-30Z" fill="${p.pump}" stroke="${p.ink}" stroke-width="1.6"/><path d="M0-29C-7-22-7-6 0 0M0-29C7-22 7-6 0 0M-10-30C-19-22-18-5-9 0M10-30C19-22 18-5 9 0" fill="none" stroke="${p.ink}" stroke-width="1.5"/><path d="M-17-24Q-20-18-19-11M13-28Q17-23 17.500-16" fill="none" stroke="${p.cut}" stroke-width="1" opacity=".6"/><g class="glim g${face}" fill="${p.glow2}"><path d="${["M-12-17-7-23-4-15ZM12-17 7-23 4-15ZM-2-12 0-15 2-12ZM-14-10-10-7-7-10-3-6 0-9 3-6 7-10 10-7 14-10C12-2 5-1 0-1S-12-2-14-10Z", "M-13-20-4-17Q-6-13-11-14ZM13-20 4-17Q6-13 11-14ZM-11-8Q0-3 11-8 9-1 0-1T-11-8Z", "M-8-18a3.500 4.500 0 1 0 .1 0ZM8-18a3.500 4.500 0 1 0 .1 0ZM0-8a4 3.500 0 1 0 .1 0Z"][face]}"/></g></g>`.replace(/(\.\d)00/g, "$1");
/** A cat with its back up, facing right, feet at y = 0. */
const cat = (p) => `<path class="tailc" d="M-22-20C-34-28-37-44-29-54-27-57-23-55-25-52-31-43-27-32-17-27Z" fill="${p.ink}"/><path d="M-22 0-20-14C-26-26-16-40 0-40 8-40 12-38 16-36L18-45 23-40H29L34-46 36-34C36-27 30-23 24-23L22-14 24 0H19L16-13 6-15 5 0H0L-2-14-12-15-15 0Z" fill="${p.ink}"/><path d="M-17-31Q-8-38 4-37M-19-20Q-19-10-20-4M21-30Q24-27 28-28" fill="none" stroke="${p.cut}" stroke-width="1" stroke-dasharray="7 3" opacity=".7"/><g class="blink"><path d="M21-36Q24-38 26-35 23-33 21-36ZM29-36Q31-38 34-36 32-33 29-36Z" fill="${p.glow}"/><path d="M23.500-37V-34M31.500-37V-34" stroke="${p.ink}" stroke-width=".9"/></g>`.replace(/(\.\d)00/g, "$1");

function night(p, w, h, narrow) {
  const r = rng(narrow ? 3 : 11), X = (v) => (v / 880) * w, k = narrow ? 0.74 : 1;
  const back = `M-4 ${h + 4}V${h - 50 * k}C${n(X(90))} ${n(h - 62 * k)} ${n(X(180))} ${n(h - 78 * k)} ${n(X(290))} ${n(h - 62 * k)}S${n(X(520))} ${n(h - 34 * k)} ${n(X(650))} ${n(h - 52 * k)} ${n(X(800))} ${n(h - 72 * k)} ${w + 4} ${n(h - 54 * k)}V${h + 4}Z`;
  const front = `M-4 ${h + 4}V${n(h - 24 * k)}C${n(X(120))} ${n(h - 34 * k)} ${n(X(260))} ${n(h - 20 * k)} ${n(X(400))} ${n(h - 24 * k)}S${n(X(700))} ${n(h - 36 * k)} ${w + 4} ${n(h - 22 * k)}V${h + 4}Z`;
  const at = (x, y, s, body) => `<g transform="translate(${n(x)} ${n(y)})scale(${n(s, 2)})">${body}</g>`;
  let fence = "", rail = "";
  for (let x = X(narrow ? 700 : 660), i = 0; x < X(narrow ? 890 : 890); x += 11 * k, i++) { const y = h - 40 * k - Math.sin(i * 0.4) * 3; fence += `M${n(x)} ${n(y)}V${n(y - 22 * k)}L${n(x + 1.7)} ${n(y - 27 * k)} ${n(x + 3.4)} ${n(y - 22 * k)}V${n(y)}Z`; rail += `${rail ? "L" : "M"}${n(x + 1.7)} ${n(y - 15 * k)}`; }
  const tree = `<g transform="rotate(-84)scale(.46)">${deadBranch(p)}</g>`;
  const pumps = narrow ? [[34, h - 10, 0.72, 0], [66, h - 6, 0.52, 1], [318, h - 8, 0.7, 2]] : [[70, h - 14, 1, 0], [118, h - 8, 0.72, 1], [634, h - 10, 0.86, 2], [812, h - 12, 1.02, 0], [768, h - 6, 0.66, 2]];
  const graves = narrow ? [[176, h - 38, 0.72, 0], [204, h - 36, 0.7, 1], [150, h - 40, 0.62, 2]] : [[372, h - 46, 0.98, 0], [410, h - 42, 0.96, 1], [448, h - 40, 0.92, 2], [336, h - 52, 0.8, 1]];
  const fog = (y, i, o) => `<path class="fog o${i}" d="M-40 ${n(y)}C${n(X(100))} ${n(y - 7)} ${n(X(220))} ${n(y + 6)} ${n(X(340))} ${n(y)}S${n(X(600))} ${n(y - 8)} ${n(X(740))} ${n(y + 2)} ${w + 40} ${n(y - 2)}V${n(y + 9)}C${n(X(720))} ${n(y + 14)} ${n(X(560))} ${n(y + 4)} ${n(X(420))} ${n(y + 9)}S${n(X(140))} ${n(y + 14)}-40 ${n(y + 8)}Z" fill="${p.mist}" opacity="${o}"/>`;
  return `<path d="${back}" fill="${p.hill2}"/>${gouges(r, 0, h - 52 * k, w, 24 * k, narrow ? 26 : 70, 4, p.cut)}${at(X(narrow ? 250 : 196), h - 58 * k, k * 0.98, house(p))}${at(X(narrow ? 120 : 128), h - 54 * k, k * 0.98, tree)}${at(X(narrow ? 790 : 716), h - 50 * k, k * 1.05, tree)}<path d="${fence}" fill="${p.ink}"/><path d="${rail}" fill="none" stroke="${p.ink}" stroke-width="${n(1.8 * k)}"/>${graves.map((g) => grave(...g, p)).join("")}${fog(h - 42 * k, 0, 0.28)}<path d="${front}" fill="${p.ink}"/>${gouges(r, 0, h - 20 * k, w, 18 * k, narrow ? 34 : 96, -3, p.cut)}${fog(h - 22 * k, 1, 0.2)}${at(X(narrow ? 610 : 556), h - 26 * k, k * 1.08, cat(p))}${pumps.map((q) => pumpkin(...q, p)).join("")}`;
}

function bottom({ theme, narrow }) {
  const p = PALETTE[theme], [w, h] = narrow ? [360, 160] : [880, 204];
  const bats = narrow ? [[210, 34, 0.56, 0], [292, 48, 0.42, 1]] : [[352, 44, 0.8, 0], [470, 72, 0.56, 1], [610, 38, 0.7, 2], [120, 40, 0.5, 1]];
  return sheet(w, h, RAIN, MOTION, defs(p) + `<clipPath id="fr"><path d="M0 0H${w}V${h - 6}Q${w} ${h} ${w - 6} ${h}H6Q0 ${h} 0 ${h - 6}Z"/></clipPath>`) + `<g clip-path="url(#fr)">${moon(narrow ? 296 : 744, narrow ? 44 : 58, narrow ? 28 : 40, p, 8)}${bats.map(([x, y, s, i]) => bat(x, y, s, i, p.ink)).join("")}${night(p, w, h, narrow)}</g></svg>`;
}

function header({ theme, narrow, room }) {
  const p = PALETTE[theme], w = narrow ? 440 : 880, { above, below } = room, b = deadBranch(p), k = narrow ? 0.42 : 0.72, r = rng(12);
  let leaves = "";
  for (let i = 0; i < (narrow ? 9 : 16); i++) { const f = fallingIn(r, w, [26, 44]); leaves += `<g ${f.attrs}><use href="#bat" transform="translate(${n(f.x)} 0)scale(${n(r.range(0.24, 0.4), 2)})rotate(${r.int(-30, 30)})" fill="${theme === "light" ? "#6b7080" : "#97a0b4"}"/></g>`; }
  return sheet(w, "{{total}}", RAIN, MOTION, defs(p) + `<clipPath id="hc"><path d="M0 0H${w}V{{height}}H0Z"/></clipPath>`) + picture(w, above) + `<g transform="translate(0 ${above})" clip-path="url(#hc)"><g style="--h:{{height}}">${leaves}</g></g>` +
    moon(w / 2, above * 0.5, above * 0.42, p, 5) + `<g transform="translate(0 4)scale(${k})">${b}</g><g transform="translate(${w} 4)scale(${-k} ${k})">${b}</g>` +
    (narrow ? bat(150, 26, 0.5, 0, p.ink) + bat(296, 22, 0.58, 1, p.ink) : bat(300, 36, 0.8, 0, p.ink) + bat(566, 30, 0.95, 1, p.ink) + bat(372, 58, 0.5, 2, p.ink)) +
    `<svg y="{{foot}}" width="${w}" height="${below}" viewBox="0 0 ${w} ${below}">${night(p, w, below, narrow)}</svg></svg>`;
}

export const draw = { halloween: { top, bottom, header } };
