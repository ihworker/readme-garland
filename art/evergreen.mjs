// Evergreen: a fir garland hung over the page like over a front door, a snowy evening below it.
import { FALL, RAIN, RAIN_MOVES, alongCubic, falling, fallingIn, n, picture, rng, sheet, tidy } from "./lib.mjs";

const PALETTE = {
  light: {
    back: ["#1c4a38", "#12372a"], mid: ["#2f6d50", "#1b4b37"], front: ["#4b9068", "#28634a"],
    stem: "#5b4632", text: "#8e1525", textEdge: "#5e0b18", flake: "#a9bfd6", snowTop: "#ffffff", snowLow: "#c4d5e8",
    snowDeep: "#9db6d2", shadow: "#39546f", halo: 0.55, night: 0,
  },
  dark: {
    back: ["#1f5140", "#133528"], mid: ["#357a5a", "#1f513c"], front: ["#5ba57b", "#2f7054"],
    stem: "#7a6047", text: "#f6ead2", textEdge: "#c9a765", flake: "#dfe9f5", snowTop: "#eef4fb", snowLow: "#8fa8c8",
    snowDeep: "#4f6a8f", shadow: "#050b14", halo: 0.95, night: 1,
  },
};

/** One flat fir spray: a stem with side shoots, needles on both sides, lit from above. */
function spray(r, len, shoots) {
  let lit = "", dim = "", stem = "";
  const branch = (x, y, angle, length, needle, bend) => {
    const a = (angle * Math.PI) / 180;
    const tip = [x + Math.cos(a) * length, y + Math.sin(a) * length];
    const mid = [x + Math.cos(a) * length * 0.55 - Math.sin(a) * bend, y + Math.sin(a) * length * 0.55 + Math.cos(a) * bend];
    stem += `M${n(x)} ${n(y)}Q${n(mid[0])} ${n(mid[1])} ${n(tip[0])} ${n(tip[1])}`;
    const steps = Math.round(length / 1.75);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const px = u * u * x + 2 * u * t * mid[0] + t * t * tip[0];
      const py = u * u * y + 2 * u * t * mid[1] + t * t * tip[1];
      const dir = Math.atan2(2 * u * (mid[1] - y) + 2 * t * (tip[1] - mid[1]), 2 * u * (mid[0] - x) + 2 * t * (tip[0] - mid[0]));
      for (const side of [-1, 1]) {
        const spread = (56 - 34 * t * t + r.range(-7, 7)) * (Math.PI / 180);
        const l = needle * (0.72 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 0.75 + 0.18))) * r.range(0.86, 1.08) * (1 - 0.35 * t ** 4);
        const d = `M${n(px)} ${n(py)}l${n(Math.cos(dir + side * spread) * l)} ${n(Math.sin(dir + side * spread) * l)}`;
        if (side < 0) lit += d; else dim += d;
      }
    }
    return (t) => { const u = 1 - t; return [u * u * x + 2 * u * t * mid[0] + t * t * tip[0], u * u * y + 2 * u * t * mid[1] + t * t * tip[1]]; };
  };
  const at = branch(0, 0, 0, len, 10.5, r.range(-5, 5));
  shoots.forEach(([t, side, k]) => { const [x, y] = at(t); branch(x, y, side * r.range(36, 46), len * k, 8.6, side * -3); });
  return `<path d="${stem}" stroke="var(--s)" stroke-width="2"/><path d="${dim}" stroke="var(--d)"/><path d="${lit}" stroke="var(--l)"/>`;
}

/** Pine cone seen from the side, scales laid row by row from the tip up. */
function cone() {
  let out = `<path d="M0-19C9-18 13-7 12 3 11 13 5 20 0 21-5 20-11 13-12 3-13-7-9-18 0-19Z" fill="#4a2c1d"/>`;
  const rows = [[17, 1, 5], [12.5, 2, 6.4], [7.5, 3, 7], [2, 3, 7.8], [-3.5, 4, 7], [-9, 3, 7], [-14, 2, 6]];
  rows.forEach(([y, count, w], i) => {
    for (let k = 0; k < count; k++) {
      const x = (k - (count - 1) / 2) * w * 0.98;
      const tone = x < -3 ? "#6d452c" : x > 4 ? "#a9774e" : "#8c5d3b";
      out += `<path d="M${n(x - w / 2)} ${n(y - 4)}Q${n(x - w / 2)} ${n(y + 3)} ${n(x)} ${n(y + 4.4)}Q${n(x + w / 2)} ${n(y + 3)} ${n(x + w / 2)} ${n(y - 4)}Z" fill="${tone}"/><path d="M${n(x - w / 2 + 0.9)} ${n(y + 0.8)}Q${n(x)} ${n(y + 5)} ${n(x + w / 2 - 0.9)} ${n(y + 0.8)}" fill="none" stroke="#d7ab7f" stroke-width=".9" opacity=".8"/>`;
    }
  });
  return out;
}

/** Holly: a pair of spiny leaves with a folded midrib, berries sit on top separately. */
const HOLLY = `<path d="M0 0C3-7 7-6 9-10 12-6 16-9 19-12 21-7 26-8 30-9 29-4 33-2 40 0 33 3 30 5 30 10 26 8 21 8 19 12 16 8 12 7 9 10 7 6 3 6 0 0Z" fill="var(--hd)"/><path d="M0 0C3-7 7-6 9-10 12-6 16-9 19-12 21-7 26-8 30-9 29-4 33-2 40 0 27-2 12-2 0 0Z" fill="var(--hl)"/><path d="M1 0Q20-2 38 0M9-1 11-6M18-1.3 21-7M27-1 30-5M9 0 11 5M18 .2 21 6M27 0 29 5" fill="none" stroke="#dcecc9" stroke-width=".7" opacity=".55"/>`;

const BERRY = `<circle r="5.2" fill="#7d0f1d"/><circle cx="-.5" cy="-.7" r="4.6" fill="#c11f31"/><path d="M-3.4-1.2A3.6 3.6 0 0 1-.2-4.1" fill="none" stroke="#ffb9b3" stroke-width="1.3" stroke-linecap="round"/><path d="M1.2 3.4l.8.5.9-.4" fill="none" stroke="#3a0710" stroke-width=".9" stroke-linecap="round"/>`;

/** Bullfinch, facing left. Drawn on a 0..104 grid, feet at (50, 97). */
const FINCH = `
<path d="M80 70 119 95 116 99 111 103 74 83Z" fill="#14161c"/><path d="M84 76 113 97" stroke="#3b4150" stroke-width="1.4"/>
<path d="M27 32C18 43 15 60 24 75 32 88 50 93 65 88 78 83 84 74 84 65 82 46 66 28 50 22Z" fill="#c33443"/>
<path d="M24 58C25 74 38 88 58 89 72 88 82 78 84 68 74 80 60 82 48 79 36 76 28 68 24 58Z" fill="#8f1f30" opacity=".75"/>
<path d="M27 36C22 46 21 56 25 64 28 54 34 44 42 36Z" fill="#e8636a" opacity=".6"/>
<path d="M56 89C68 88 78 82 84 72L93 80C86 90 70 95 56 89Z" fill="#f3f1ec"/>
<path d="M45 17C62 20 78 34 88 54L94 70C84 72 72 66 62 54 54 44 48 36 45 28Z" fill="#7f8896"/>
<path d="M45 17C60 20 74 32 84 48 70 40 56 34 46 27Z" fill="#a3acb9"/>
<path d="M57 44C70 45 86 58 104 86 90 86 74 80 64 68 58 60 55 52 57 44Z" fill="#171a21"/>
<path d="M60 58C68 58 76 63 82 71 74 72 67 69 62 64Z" fill="#e9ebee"/>
<path d="M70 72C80 78 90 82 99 83M76 70C84 76 91 79 97 80" fill="none" stroke="#4a5162" stroke-width="1.2"/>
<path d="M15 30C15 16 28 8 41 11 51 14 55 22 52 30 45 26 37 28 33 35 29 41 21 41 18 37Z" fill="#14161c"/>
<path d="M19 20C24 13 34 11 41 14 34 14 26 17 22 23Z" fill="#434a5c"/>
<path d="M17 25C10 25 6 30 8 36 13 38 19 37 22 33Z" fill="#2b2e37"/><path d="M8.500 31.500C13 31 17 31 20 31.500" stroke="#5d6373" stroke-width="1" fill="none"/>
<circle cx="31" cy="22.500" r="3" fill="#050608"/><circle cx="30" cy="21.500" r="1" fill="#fff"/>
<path d="M46 89V97M56 90V97M41 98H49M51 98H59" stroke="#5b4640" stroke-width="2" stroke-linecap="round"/>`.replace(/\n/g, "").replace(/\.500/g, ".5");

/** Crystal flake, unit size about 10. */
const CRYSTAL = [0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0-5V5M-1.6-4.2 0-2.8 1.6-4.2M-1.6 4.2 0 2.8 1.6 4.2M-1.1-2.3 0-1.3 1.100-2.3M-1.1 2.3 0 1.3 1.100 2.3"/>`).join("").replace(/\.100/g, ".1");

const css = (p) => `
.g{--s:${p.stem}}.b{--l:${p.back[0]};--d:${p.back[1]}}.m{--l:${p.mid[0]};--d:${p.mid[1]}}.f{--l:${p.front[0]};--d:${p.front[1]}}
.i{--l:${p.snowTop};--d:${p.snowLow};--s:none}.i path{stroke-width:1.7}
.h{--hl:${p.night ? "#3f8a5c" : "#35784f"};--hd:${p.night ? "#1d5538" : "#174a30"}}
.g path{fill:none;stroke-linecap:round;stroke-width:1.35}${RAIN}.tick{transform:rotate(-30deg)}`;
const MOTION = `
.w{animation:w 4.8s ease-in-out infinite}.w1{animation-delay:-1.3s}.w2{animation-delay:-2.7s}.w3{animation-delay:-3.9s}
${FALL}${RAIN_MOVES}.k{animation:k 9s ease-in-out infinite;transform-box:fill-box;transform-origin:45% 95%}
@keyframes w{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes k{0%,44%,60%,100%{transform:none}47%,50%{transform:rotate(-7deg)}53%,57%{transform:rotate(4deg)}}
.sway{animation:sway 6s ease-in-out infinite}.s1{animation-duration:7.2s;animation-delay:-2s}.s2{animation-duration:5.4s;animation-delay:-3.5s}@keyframes sway{0%,100%{transform:rotate(-2.4deg)}50%{transform:rotate(2.4deg)}}
.tick{animation:tick 60s steps(60) infinite}@keyframes tick{from{transform:rotate(-30deg)}to{transform:rotate(0)}}.sec{animation:sec 60s steps(60) infinite}@keyframes sec{to{transform:rotate(360deg)}}
.boom{animation:boom 5.6s ease-out infinite}.b1{animation-delay:-1.5s}.b2{animation-delay:-2.9s}.b3{animation-delay:-4.2s}@keyframes boom{0%{transform:scale(.08);opacity:0}6%{opacity:1}48%{transform:scale(1);opacity:1}78%,100%{transform:scale(1.1);opacity:0}}`;

const defs = (p, r) => `
<g id="s0">${spray(r, 74, [[0.16, 1, 0.5], [0.3, -1, 0.5], [0.48, 1, 0.4], [0.6, -1, 0.34]])}</g>
<g id="s1">${spray(r, 60, [[0.2, -1, 0.5], [0.38, 1, 0.48], [0.58, -1, 0.34]])}</g>
<g id="s2">${spray(r, 48, [[0.22, 1, 0.5], [0.44, -1, 0.44]])}</g>
<g id="s3">${spray(r, 30, [[0.3, 1, 0.5], [0.5, -1, 0.42]])}</g>
<g id="x" fill="none" stroke-linecap="round" stroke-width=".8">${CRYSTAL}</g>
<g id="c">${cone()}</g><g id="y">${HOLLY}</g><g id="r">${BERRY}</g>
<radialGradient id="o"><stop offset="0" stop-color="#fff3c4" stop-opacity="${p.halo}"/><stop offset=".25" stop-color="#ffd873" stop-opacity="${n(p.halo * 0.55, 2)}"/><stop offset="1" stop-color="#ffc94d" stop-opacity="0"/></radialGradient>
<g id="q"><circle r="17" fill="url(#o)"/><path d="M-1.8-5.500h3.600v2.600h-3.600z" fill="#2c4b3b"/><path d="M0-3.500C3.200-3.500 3.600 0 2.600 2.600 1.900 4.600.8 6 0 6.600-.8 6-1.900 4.600-2.600 2.600-3.600 0-3.200-3.500 0-3.500Z" fill="#ffd66b"/><path d="M-.3-1.800C1-1.800 1.400.6.8 2.200.5 3.200.1 3.800-.2 4.200-.9 2.800-1.500-1.600-.3-1.800Z" fill="#fffbe6"/></g>`.replace(/\.500/g, ".5").replace(/\.600/g, ".6");

/** Lay sprays, lights and ornaments along one cubic. `lush` is how far the greens reach out at t. */
function garland(r, curve, p, { step = 17, lush = () => 1, lights = 1, flip = false, frost = 0.5, avoid = [] }) {
  const length = alongCubic(curve, 60).reduce((sum, q, i, all) => (i ? sum + Math.hypot(q.x - all[i - 1].x, q.y - all[i - 1].y) : 0), 0);
  const layers = { b: "", m: "", f: "", i: "" };
  const put = (layer, q, spread, scale, id) => {
    const back = flip ? 180 : 0;
    const side = r() < 0.5 ? -1 : 1;
    layers[layer] += `<use href="#${id}" transform="translate(${n(q.x)} ${n(q.y)})rotate(${n(q.angle + back + side * spread)})scale(${n(scale, 2)} ${n(r() < 0.5 ? -scale : scale, 2)})"/>`;
  };
  const dense = alongCubic(curve, Math.round(length / step));
  for (const q of dense) {
    const k = lush(q.t);
    put("b", q, r.range(26, 66), k * r.range(0.8, 0.98), r.pick(["s0", "s1"]));
    put("m", q, r.range(10, 48), k * r.range(0.72, 0.92), r.pick(["s0", "s1", "s2"]));
    if (r() < 0.8) put("f", q, r.range(2, 34), k * r.range(0.62, 0.84), r.pick(["s1", "s2"]));
    if (r() < frost) {
      // Snow stays on the upper side: the twig always points up and away from the branch.
      const up = -90 + r.range(-58, 58);
      layers.i += `<use href="#s3" transform="translate(${n(q.x + r.range(-5, 5))} ${n(q.y - 5 * k)})rotate(${n(up)})scale(${n(k * r.range(0.72, 1.05), 2)})"/>`;
    }
  }
  const bulbs = alongCubic(curve, Math.max(2, Math.round((length / 40) * lights)))
    .map((q, i) => ({ x: q.x + r.range(-4, 4), y: q.y + (i % 2 ? 19 : -4) * lush(q.t) + r.range(-3, 3), i }));
  let wire = "";
  bulbs.forEach((q, i) => { wire += i ? `Q${n((q.x + bulbs[i - 1].x) / 2)} ${n(Math.max(q.y, bulbs[i - 1].y) + 9)} ${n(q.x)} ${n(q.y - 5)}` : `M${n(q.x)} ${n(q.y - 5)}`; });
  return {
    greens: `<g class="g b">${layers.b}</g><g class="g m">${layers.m}</g><g class="g f">${layers.f}</g><g class="g i">${layers.i}</g>`,
    wire: `<path d="${wire}" fill="none" stroke="#c89b5a" stroke-width=".9" opacity=".9"/>`,
    bulbs: bulbs.filter((q) => avoid.every(([x, y, d]) => Math.hypot(q.x - x, q.y - y) > d)).map((q) => `<use href="#q" class="w w${q.i % 4}" x="${n(q.x)}" y="${n(q.y)}"/>`).join(""),
  };
}

/** A cluster: cone or two, holly behind it, berries in front. */
function cluster(x, y, rot, scale, { cones = 1, leaves = [-150, -28, 60], berries = 3 } = {}) {
  let s = `<g transform="translate(${n(x)} ${n(y)})rotate(${n(rot)})scale(${n(scale, 2)})"><g class="h">`;
  leaves.forEach((a) => { s += `<use href="#y" transform="rotate(${a})translate(5 0)"/>`; });
  s += "</g>";
  if (cones > 1) s += `<use href="#c" transform="translate(17 10)rotate(-52)scale(.86)"/>`;
  if (cones) s += `<use href="#c" transform="translate(-7 13)rotate(16)"/>`;
  const at = [[0, -3], [9.5, -6], [4.5, 5.5], [13, 3], [-6, -10]];
  at.slice(0, berries).forEach(([bx, by]) => { s += `<use href="#r" x="${bx}" y="${by}"/>`; });
  return s + "</g>";
}

function flakes(r, w, h, count, p, header = false) {
  let dots = "", crystals = "";
  for (let i = 0; i < count; i++) {
    const crystal = i % 4 === 0;
    const size = crystal ? r.range(0.75, 1.35) : r.range(0.8, 2);
    const slow = 0.8 + (crystal ? 0.25 : size / 5), time = [(header ? 22 : 11) / slow, (header ? 34 : 19) / slow];
    const f = header ? { ...fallingIn(r, w, time), y: 0 } : falling(r, w, h, time);
    if (crystal) crystals += `<g ${f.attrs}><use href="#x" transform="translate(${n(f.x)} ${n(f.y)})rotate(${n(r.range(0, 60), 0)})scale(${n(size, 2)})"/></g>`;
    else dots += `<circle ${f.attrs} cx="${n(f.x)}" cy="${n(f.y)}" r="${n(size)}"/>`;
  }
  return `<g fill="${p.flake}">${dots}</g><g stroke="${p.flake}">${crystals}</g>`;
}

const open = (w, h, p, r, extra = "") => sheet(w, h, css(p), MOTION, defs(p, r) + extra);
const GREETING = (p) => `<path d="{{greeting}}" fill="${p.text}"/></svg>`;

function christmasTop({ theme, narrow }) {
  const p = PALETTE[theme], r = rng(narrow ? 77 : 41);
  const [w, h] = narrow ? [360, 146] : [880, 190];
  const mid = w / 2;
  const left = narrow ? [mid + 6, 28, 104, 18, 30, 40, 13, 112] : [mid + 10, 46, 300, 30, 110, 54, 42, 146];
  const right = narrow ? [mid - 6, 28, 256, 18, 330, 40, 347, 112] : [mid - 10, 46, 580, 30, 770, 54, 838, 146];
  // Fullest over the shoulders, thin at the crown and at both tips, so no twig is cut by the frame.
  const lush = narrow ? (t) => 0.34 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.02)) : (t) => 0.5 + 0.34 * Math.sin(Math.PI * Math.min(1, t * 0.98));
  const spots = narrow ? [[mid, 28, 16], [70, 42, 15], [290, 42, 15]] : [[mid, 46, 24], [176, 62, 32], [712, 66, 32], [78, 104, 20], [806, 106, 20]];
  const opts = { step: narrow ? 10 : 13, lush, lights: narrow ? 1.7 : 1.25, avoid: spots };
  const a = garland(r, left, p, opts), b = garland(r, right, p, opts);
  const ornaments = narrow
    ? cluster(mid, 30, 0, 0.6, { cones: 0, leaves: [-168, -12], berries: 3 }) + cluster(70, 35, -24, 0.6, { cones: 1 }) + cluster(290, 35, 24, 0.6, { cones: 1 })
    : cluster(mid - 2, 46, 0, 0.92, { cones: 0, leaves: [-170, -10, 82], berries: 4 }) + cluster(176, 60, -20, 1, { cones: 2, berries: 4 }) + cluster(80, 104, -60, 0.8, { cones: 0, leaves: [-40, 70], berries: 3 }) + cluster(712, 64, 26, 0.96, { cones: 2, berries: 4 }) + cluster(806, 106, 58, 0.8, { cones: 0, leaves: [-130, 110], berries: 3 });
  const bird = narrow ? "" : `<g transform="translate(584 3)scale(.5)"><g class="k">${FINCH}</g></g>`;
  return open(w, h, p, r) + flakes(rng(5), w, h, narrow ? 16 : 38, p) + a.greens + b.greens + bird + a.wire + b.wire + ornaments + a.bulbs + b.bulbs + GREETING(p);
}

const LANTERN = (p) => `
<ellipse cx="0" cy="-34" rx="104" ry="66" fill="url(#o)" class="w"/>
<path d="M-7-88a7 7.500 0 0 1 14 0" fill="none" stroke="#2a2d33" stroke-width="2.400"/>
<path d="M-24-62 0-84 24-62Z" fill="#30343b"/><path d="M-24-62 0-84 4-80-12-62Z" fill="#4b515b"/><path d="M-28-63H28V-58H-28Z" fill="#22252a"/>
<path d="M-23-58H23V-6H-23Z" fill="${p.night ? "#ffdf8a" : "#ffeab0"}"/><path d="M-23-58H23V-6H-23Z" fill="url(#o)"/>
<path d="M-6-26H6V-6H-6Z" fill="#fffaf0"/><path d="M-6-26C-3-22-1-24 1-23 3-22 5-25 6-26V-28H-6Z" fill="#fff"/>
<path class="w w2" d="M0-46C5-38 5-33 0-29-5-33-5-38 0-46Z" fill="#ffb629"/><path d="M0-40C2.500-36 2.500-33 0-30-2.500-33-2.500-36 0-40Z" fill="#fff6cf"/>
<path d="M-23-58V-6M-8-58V-6M8-58V-6M23-58V-6" stroke="#2a2d33" stroke-width="2.200"/><path d="M-28-6H28V2H-28Z" fill="#2a2d33"/><path d="M-28-6H28V-3.500H-28Z" fill="#4b515b"/>
<path d="M-27-61C-24-70-12-76 0-86 12-76 25-70 27-61 20-58 14-64 6-62-4-59-10-64-16-61-21-59-24-59-27-61Z" fill="${p.snowLow}"/><path d="M-25-63C-20-71-9-77 0-86 11-76 22-71 25-63 18-62 13-67 5-66-3-64-10-67-15-64-20-62-22-62-25-63Z" fill="${p.snowTop}"/>`.replace(/\n/g, "").replace(/(\.\d)00/g, "$1");

/** Snow, firs and a lantern. `scene` adds what stands in the drift. */
function bottom({ theme, narrow }, scene = null) {
  const p = PALETTE[theme], r = rng(narrow ? 19 : 23);
  const [w, h] = narrow ? [360, 140] : [880, 168];
  const k = narrow ? 0.72 : 1;
  const X = (x) => n((x / 880) * w, 0);
  const lx = narrow ? 258 : 640, ly = narrow ? 98 : 120;
  const light = p.night ? 0.95 : 0.8;
  const grads = `
<linearGradient id="d0" x2="0" y2="1"><stop offset="0" stop-color="${p.night ? "#6f8bb0" : "#cfdcea"}"/><stop offset=".7" stop-color="${p.night ? "#3a5376" : "#b9cce0"}" stop-opacity="${p.night ? 0.8 : 1}"/></linearGradient>
<linearGradient id="d1" x2="0" y2="1"><stop offset="0" stop-color="${p.snowTop}"/><stop offset=".28" stop-color="${p.night ? "#b3c7e1" : "#e4edf7"}"/><stop offset="1" stop-color="${p.night ? "#5b779e" : "#a9c1db"}"/></linearGradient>
<linearGradient id="fv" x2="0" y2="1"><stop offset=".87" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="fh"><stop offset="0" stop-color="#000"/><stop offset="${narrow ? 0.07 : 0.08}" stop-color="#000" stop-opacity="0"/><stop offset="${narrow ? 0.93 : 0.92}" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="mk"><path d="M0 0H${w}V${h}H0Z" fill="url(#fv)"/><path d="M0 0H${w}V${h}H0Z" fill="url(#fh)"/></mask>
<radialGradient id="lg"><stop offset="0" stop-color="#ffe09a" stop-opacity="${light}"/><stop offset=".45" stop-color="#ffd673" stop-opacity="${n(light * 0.4, 2)}"/><stop offset="1" stop-color="#ffd673" stop-opacity="0"/></radialGradient>`;
  const put = (id, x, y, rot, s, cls) => `<g class="g ${cls}"><use href="#${id}" transform="translate(${n(x)} ${n(y)})rotate(${rot})scale(${n(s * k, 2)})"/></g>`;
  // A young fir half buried in the drift.
  const fir = (x, y, tall) => {
    let out = "";
    for (let i = 0; i < 6; i++) {
      const t = i / 5, wide = (1 - t) * 0.66 + 0.16, yy = y - t * tall * k;
      const cls = i % 2 ? "m" : "b";
      out += put("s1", x, yy, 22 - 30 * t, wide, cls) + put("s1", x, yy, 158 + 30 * t, wide, cls);
      out += put("s2", x, yy - 4 * k, 62 - 60 * t, wide * 0.9, "f") + put("s2", x, yy - 4 * k, 118 + 60 * t, wide * 0.9, "m");
      if (i > 0) out += put("s3", x - 12 * wide * k, yy - 3 * k, -160 + 14 * t, wide * 1.15, "i") + put("s3", x + 10 * wide * k, yy - 5 * k, -20 - 14 * t, wide * 1.15, "i");
    }
    return out + put("s3", x, y - tall * k + 4, -90, 0.62, "f");
  };
  const print = (x, y) => `M${X(x)} ${y}h${n(5 * k)}m${n(-5 * k)} 0l${n(4 * k)} ${n(-2.6 * k)}m${n(-4 * k)} ${n(2.6 * k)}l${n(4 * k)} ${n(2.6 * k)}m${n(-4 * k)} ${n(-2.6 * k)}h${n(-3 * k)}`;
  const tracks = (narrow ? [[60, 120], [100, 116], [140, 119], [180, 115], [220, 118]] : [[250, 138], [270, 133], [291, 137], [312, 131], [333, 135], [354, 129], [375, 133]]).map(([x, y]) => print(x, y)).join("");
  const back = `M0 ${h}V${h - 50}C${X(90)} ${h - 74} ${X(190)} ${h - 74} ${X(300)} ${h - 58}S${X(480)} ${h - 46} ${X(590)} ${h - 62} ${X(760)} ${h - 82} ${w} ${h - 54}V${h}Z`;
  const front = `M0 ${h}V${h - 34}C${X(80)} ${h - 48} ${X(170)} ${h - 50} ${X(270)} ${h - 40}S${X(440)} ${h - 30} ${X(560)} ${h - 44} ${X(740)} ${h - 58} ${w} ${h - 34}V${h}Z`;
  const bx = narrow ? 112 : 452, by = narrow ? 70 : 76, bs = narrow ? 0.42 : 0.54;
  // The cast shadows run away from the lantern.
  const shade = (x, y, rx, ry) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${p.shadow}" opacity=".2"/>`;
  let glints = "";
  for (let i = 0; i < (narrow ? 9 : 22); i++) glints += `<path class="w w${i % 4}" d="M${n(r.range(0.12 * w, 0.88 * w))} ${n(h - r.range(8, 28))}l.9 2.100 2.100.9-2.100.9-.9 2.100-.9-2.100-2.100-.9 2.100-.9Z"/>`.replace(/\.100/g, ".1");
  if (scene) return open(w, h, p, r, grads) + scene({ p, r, w, h, k, back, front, fir, shade, glints });
  return open(w, h, p, r, grads) + flakes(rng(8), w, h - 26, narrow ? 14 : 34, p) +
    `<g mask="url(#mk)"><path d="${back}" fill="url(#d0)"/></g>` + fir(narrow ? 50 : 142, narrow ? 90 : 109, 88) + fir(narrow ? 84 : 194, narrow ? 91 : 109, 52) + fir(narrow ? 316 : 762, narrow ? 88 : 104, 70) +
    `<g mask="url(#mk)"><path d="${front}" fill="url(#d1)"/><ellipse cx="${lx}" cy="${ly + 4}" rx="${narrow ? 96 : 190}" ry="${narrow ? 26 : 34}" fill="url(#lg)" class="w"/></g>` +
    `<g transform="translate(${lx} ${ly})scale(${narrow ? 0.84 : 1})">${LANTERN(p)}</g>` +
    shade(bx + (narrow ? 14 : 14), by + 99 * bs, narrow ? 17 : 24, narrow ? 2 : 2.6) +
    `<g transform="translate(${bx + (narrow ? 44 : 58)} ${by})scale(${-bs} ${bs})"><g class="k">${FINCH}</g></g>` +
    shade(narrow ? 200 : 556, narrow ? 122 : 144, 30 * k, 4 * k) +
    `<g transform="translate(${narrow ? 206 : 568} ${narrow ? 116 : 136})scale(${n(0.86 * k, 2)})"><use href="#c" transform="rotate(74)"/><use href="#c" transform="translate(-26 4)rotate(-38)scale(.8)"/></g>` +
    cluster(narrow ? 312 : 712, narrow ? 116 : 132, 8, 0.8 * k, { cones: 0, leaves: [-160, -18], berries: 3 }) +
    `<path d="${tracks}" fill="none" stroke="${p.shadow}" stroke-width="${narrow ? 1 : 1.3}" stroke-linecap="round" opacity=".42"/><g fill="#fff">${glints}</g></svg>`;
}

/** The garland for a header: swags in its own room above the picture, dipping only a little over it. */
function header({ theme, narrow, room }, { extra = () => "", spotsAt = [] } = {}) {
  const p = PALETTE[theme], r = rng(narrow ? 98 : 99), w = narrow ? 440 : 880, { above } = room;
  const curves = narrow
    ? [[20, 30, 90, 58, 150, 58, 222, 32], [218, 32, 290, 58, 350, 58, 420, 30]]
    : [[24, 34, 100, 66, 210, 68, 300, 36], [288, 36, 380, 66, 500, 66, 592, 36], [580, 36, 670, 68, 780, 66, 856, 34]];
  const hubs = narrow ? [[220, 34]] : [[296, 40], [586, 40]], ends = narrow ? [[24, 32], [416, 32]] : [[30, 36], [850, 36]];
  const spots = [...hubs.map(([x, y]) => [x, y, 32]), ...ends.map(([x, y]) => [x, y, 18]), ...spotsAt];
  const lush = narrow ? 0.42 : 0.48;
  const parts = curves.map((c, i) => garland(r, c, p, { step: narrow ? 11 : 13, lush: () => lush, flip: i === curves.length - 1, lights: 1.3, avoid: spots }));
  const drift = narrow
    ? "M0 0V-15C40-30 90-28 130-19S230-8 290-17 400-30 440-14V0Z"
    : "M0 0V-20C60-38 120-36 190-25S330-11 430-19 640-31 730-36 850-32 880-18V0Z";
  const grads = `<linearGradient id="d2" x2="0" y2="1"><stop offset="0" stop-color="${p.snowTop}"/><stop offset="1" stop-color="${p.snowLow}"/></linearGradient><clipPath id="hc"><path d="M0 0H${w}V{{height}}H0Z"/></clipPath>`;
  const k = narrow ? 0.74 : 0.86;
  return open(w, "{{total}}", p, r, grads) + picture(w, above) +
    `<g transform="translate(0 ${above})" clip-path="url(#hc)"><g style="--h:{{height}}">${flakes(rng(12), w, 0, narrow ? 22 : 40, { flake: p.night ? "#fff" : "#9fb8d3" }, true)}</g></g><path transform="translate(0 {{total}})" d="${drift}" fill="url(#d2)"/>` +
    parts.map((q) => q.greens).join("") + parts.map((q) => q.wire).join("") + extra({ p, narrow }) +
    hubs.map(([x, y]) => cluster(x, y, 0, k, { cones: 2, berries: 4 })).join("") + cluster(...ends[0], 0, k * 0.84, { cones: 0, leaves: [-20, 90], berries: 3 }) + cluster(...ends[1], 0, k * 0.84, { cones: 0, leaves: [-160, 90], berries: 3 }) +
    parts.map((q) => q.bulbs).join("") + "</svg>";
}

// ---------------------------------------------------------------- New Year

const GLASS = { berry: ["#b3202f", "#6d0d1b", "#f3c9a0"], gold: ["#d9a62e", "#8a5c0f", "#fff3c9"], teal: ["#1f7f82", "#0c4247", "#cfeee8"], silver: ["#b9c7d6", "#66788c", "#ffffff"], navy: ["#2f5590", "#142a52", "#dfe9f8"] };

const glassDefs = `<radialGradient id="gh" cx=".34" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".22" stop-color="#fff" stop-opacity=".12"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient>
<linearGradient id="br" x2="1" y2="1"><stop offset="0" stop-color="#ffeeb8"/><stop offset=".45" stop-color="#d09a35"/><stop offset="1" stop-color="#84570f"/></linearGradient>
<g id="cap"><path d="M-3.2 0h6.4v4.4h-6.4z" fill="url(#br)"/><path d="M-3.2 1.6h6.4M-3.2 3.2h6.4" stroke="#7a5212" stroke-width=".5"/><circle cy="-1.8" r="2" fill="none" stroke="#b98427" stroke-width="1"/></g>`;

/** Blown glass on a thread: a ball, a drop or an icicle, hung from (0, 0) by `drop` units. */
function glass(kind, tone, drop, k = 1) {
  const [body, deep, trim] = GLASS[tone];
  const shapes = {
    ball: ["M0 4C8 4 13.500 10 13.500 17.500 13.500 25 8 31 0 31-8 31-13.500 25-13.500 17.500-13.500 10-8 4 0 4Z", `<path d="M-13 14.500Q0 20 13 14.500V20.500Q0 26 -13 20.500Z" fill="${deep}" opacity=".55"/><path d="M-13.200 14.500Q0 20 13.200 14.500M-13 20.500Q0 26 13 20.500" fill="none" stroke="${trim}" stroke-width=".9"/><path d="M-9 18.600l2.200-2 2.200 2-2.200 2.200zM-2.200 20.300l2.200-2 2.200 2-2.200 2.200zM4.600 18.600l2.200-2 2.200 2-2.200 2.200z" fill="${trim}"/>`],
    drop: ["M0 4C7 4 11 9 11 15 11 23 4 28 1.800 36L0 45-1.800 36C-4 28-11 23-11 15-11 9-7 4 0 4Z", `<path d="M-10.800 13Q0 17 10.800 13M-10 19Q0 23.500 10 19" fill="none" stroke="${trim}" stroke-width="1"/><path d="M-10.500 14.500Q0 18.500 10.500 14.500L9.800 18Q0 22-9.800 18Z" fill="${trim}" opacity=".35"/><circle cy="32" r="1.300" fill="${trim}"/>`],
    icicle: ["M0 4C4 4 5 8 4.400 14 3.800 26 1.800 40 0 54-1.800 40-3.800 26-4.400 14-5 8-4 4 0 4Z", `<path d="M-4.600 10Q0 14 4.600 8M-4.200 17Q0 21 4.200 15M-3.600 24Q0 28 3.600 22M-2.800 31Q0 35 2.800 29M-2 38Q0 41 2 36" fill="none" stroke="${trim}" stroke-width=".9" opacity=".85"/>`],
  };
  const [d, art] = shapes[kind];
  return `<path d="M0 0V${n(drop)}" stroke="#b98427" stroke-width=".8"/><g transform="translate(0 ${n(drop)})scale(${n(k, 2)})"><path d="${d}" fill="${body}"/>${art}<path d="${d}" fill="url(#gh)"/><use href="#cap"/></g>`.replace(/(\.\d)00/g, "$1");
}
const hanging = (x, y, i, body) => `<g transform="translate(${x} ${y})"><g class="sway s${i % 3}">${body}</g></g>`;

/** A brass clock, five minutes to midnight. Its minute hand really moves. */
function clock(R) {
  let ticks = "";
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 2 * Math.PI, long = i % 5 === 0, from = R * (long ? 0.68 : 0.76), to = R * 0.82;
    ticks += `M${n(Math.sin(a) * from)} ${n(-Math.cos(a) * from)}L${n(Math.sin(a) * to)} ${n(-Math.cos(a) * to)}`;
  }
  const hand = (l, w) => `M${n(-w)} ${n(l * 0.16)}L${n(-w * 0.7)} ${n(-l * 0.72)} 0 ${n(-l)} ${n(w * 0.7)} ${n(-l * 0.72)} ${n(w)} ${n(l * 0.16)}Z`;
  return `<circle cy="3" r="${n(R * 1.02)}" fill="#04101f" opacity=".25"/><circle r="${R}" fill="url(#br)"/><circle r="${n(R * 0.9)}" fill="#7a5212"/><circle r="${n(R * 0.87)}" fill="#fbf4e2"/><circle r="${n(R * 0.87)}" fill="url(#gh)" opacity=".35"/><path d="${ticks}" stroke="#3b2a16" stroke-width="${n(R * 0.035, 2)}"/><circle r="${n(R * 0.56)}" fill="none" stroke="#c89b46" stroke-width=".7"/><path d="${hand(R * 0.46, R * 0.055)}" transform="rotate(-3)" fill="#22303f"/><g class="tick"><path d="${hand(R * 0.72, R * 0.04)}" fill="#22303f"/></g><g class="sec"><path d="M0 ${n(R * 0.18)}V${n(-R * 0.74)}" stroke="#b3202f" stroke-width="${n(R * 0.028, 2)}"/></g><circle r="${n(R * 0.07)}" fill="#b3202f"/><path d="M${n(-R * 0.5)} ${n(-R * 0.6)}Q0 ${n(-R * 0.98)} ${n(R * 0.3)} ${n(-R * 0.74)}" fill="none" stroke="#fff" stroke-width="${n(R * 0.05)}" stroke-linecap="round" opacity=".55"/>`;
}

/** Gold dust among the snow. */
function dust(r, w, h, count, header = false) {
  let s = "";
  for (let i = 0; i < count; i++) {
    const f = header ? { ...fallingIn(r, w, [20, 34]), y: 0 } : falling(r, w, h, [10, 18]);
    s += `<g ${f.attrs}><path transform="translate(${n(f.x)} ${n(f.y)})rotate(${r.int(0, 80)})scale(${n(r.range(0.7, 1.3), 2)})" d="M0-3 .8-.8 3 0 .8.8 0 3-.8.8-3 0-.8-.8Z"/></g>`;
  }
  return `<g fill="#dba63a">${s}</g>`;
}

function newYearTop({ theme, narrow }) {
  const p = PALETTE[theme], r = rng(narrow ? 70 : 52), [w, h] = narrow ? [360, 152] : [880, 200], mid = w / 2;
  const R = narrow ? 24 : 35, cy = narrow ? 30 : 43;
  const curve = narrow ? [mid - 22, 36, mid - 70, 58, 80, 52, 20, 22] : [mid - 32, 50, mid - 130, 88, 170, 82, 36, 32];
  const mirror = curve.map((v, i) => (i % 2 ? v : w - v));
  const lush = (t) => (narrow ? 0.34 : 0.5) + (narrow ? 0.12 : 0.18) * Math.sin(Math.PI * t);
  const spots = [[mid, cy, R + 8]];
  const a = garland(r, curve, p, { step: narrow ? 10 : 13, lush, lights: 1.5, avoid: spots }), c = garland(r, mirror, p, { step: narrow ? 10 : 13, lush, lights: 1.5, avoid: spots });
  const toys = narrow
    ? [[26, 26, "drop", "berry", 34, 0.62], [54, 40, "ball", "gold", 14, 0.6], [334, 26, "drop", "teal", 34, 0.62], [306, 40, "ball", "berry", 14, 0.6]]
    : [[58, 44, "ball", "berry", 36, 1.02], [104, 58, "drop", "gold", 46, 1], [150, 68, "icicle", "silver", 14, 0.95], [196, 76, "ball", "teal", 40, 0.72], [276, 78, "ball", "gold", 5, 0.5], [604, 78, "ball", "berry", 5, 0.5], [684, 76, "ball", "gold", 40, 0.72], [730, 68, "icicle", "silver", 14, 0.95], [776, 58, "drop", "teal", 46, 1], [822, 44, "ball", "navy", 36, 1.02]];
  return open(w, h, p, r, glassDefs) + flakes(rng(5), w, h, narrow ? 10 : 22, p) + dust(rng(6), w, h, narrow ? 8 : 20) +
    toys.map(([x, y, kind, tone, drop, k], i) => hanging(x, y, i, glass(kind, tone, drop, k))).join("") + a.greens + c.greens + a.wire + c.wire + a.bulbs + c.bulbs +
    `<g transform="translate(${mid} ${cy})">${clock(R)}</g>` + cluster(mid - R * 0.92, cy + R * 0.5, 30, narrow ? 0.44 : 0.66, { cones: 0, leaves: [-160, 100], berries: 3 }) + cluster(mid + R * 0.92, cy + R * 0.5, -30, narrow ? 0.44 : 0.66, { cones: 0, leaves: [-20, 80], berries: 3 }) + GREETING(p);
}

/** Fireworks: rays that end in sparks. */
function burst(r, x, y, R, color, i) {
  let rays = "", sparks = "";
  const count = r.int(13, 17), turn = r.range(0, 1);
  for (let k = 0; k < count * 2; k++) {
    const a = ((k + turn) / (count * 2)) * 2 * Math.PI, far = k % 2 ? R * r.range(0.9, 1) : R * r.range(0.5, 0.62), c = Math.cos(a), s = Math.sin(a);
    rays += `M${n(c * far * 0.34)} ${n(s * far * 0.34)}Q${n(c * far * 0.75)} ${n(s * far * 0.75 - 1)} ${n(c * far)} ${n(s * far + far * 0.07)}`;
    sparks += `<circle cx="${n(c * far)}" cy="${n(s * far + far * 0.07)}" r="${k % 2 ? 1.7 : 1.2}"/>`;
  }
  return `<g transform="translate(${n(x)} ${n(y)})"><g class="boom b${i % 4}"><path d="${rays}" fill="none" stroke="${color}" stroke-width="1.3" stroke-linecap="round" opacity=".85"/><g fill="${color}">${sparks}</g></g></g>`;
}

function newYearBottom({ theme, narrow }) {
  return bottom({ theme, narrow }, ({ p, r, w, h, k, back, front, fir, shade, glints }) => {
    const tones = p.night ? ["#ffd668", "#ff7f86", "#6fd6cf", "#a9c8ff"] : ["#d79a1e", "#c0283a", "#1f8a86", "#3b66a8"];
    const sky = narrow ? [[70, 38, 32, 0], [180, 26, 22, 1], [292, 40, 34, 2]] : [[96, 44, 38, 0], [226, 38, 30, 1], [440, 26, 22, 3], [664, 40, 33, 2], [792, 46, 40, 0]];
    const base = h - (narrow ? 34 : 38), size = narrow ? 0.82 : 1.12, step = narrow ? 50 : 74, x0 = w / 2 - step * 1.5;
    const digit = (i, extra) => `<path d="{{digit${i + 1}}}" ${extra}/>`;
    const digits = [0, 1, 2, 3].map((i) => {
      const deep = [5, 4, 3, 2, 1].map((o) => digit(i, `transform="translate(${n(o * 0.9)} ${n(o * 0.9)})" fill="#7a4f0e"`)).join("");
      return `<g transform="translate(${n(x0 + i * step)} ${base})rotate(${[-3, 2, -1.5, 3][i]})scale(${size})"><g fill="${p.snowTop}" stroke="${p.night ? "none" : "#c3d3e4"}" stroke-width=".5">${digit(i, 'transform="translate(1 -5)"')}</g>${deep}${digit(i, 'fill="url(#br)"')}<g clip-path="none">${digit(i, 'fill="none" stroke="#fff3cf" stroke-width="1" opacity=".7"')}</g></g>`;
    }).join("");
    const toy = (x, y, tone, s, turn) => `<g transform="translate(${n(x)} ${n(y)})rotate(${turn})scale(${s})"><g transform="translate(0-17.5)">${glass("ball", tone, 0)}</g></g>`;
    const lying = narrow ? toy(56, h - 24, "berry", 0.62, 70) + toy(312, h - 26, "teal", 0.6, -64) : toy(236, h - 32, "berry", 0.86, 66) + toy(268, h - 25, "silver", 0.62, -100) + toy(640, h - 30, "teal", 0.84, -58);
    const bs = narrow ? 0.34 : 0.44, bx = x0 + step * 3 + (narrow ? 4 : 6), by = base - 70 * size;
    return `<defs>${glassDefs}</defs>` + sky.map(([x, y, R, c], i) => burst(r, x, y, R, tones[c], i)).join("") + flakes(rng(8), w, h - 26, narrow ? 10 : 22, p) +
      `<g mask="url(#mk)"><path d="${back}" fill="url(#d0)"/></g>` + (narrow ? fir(24, h - 48, 66) + fir(336, h - 50, 74) : fir(66, h - 54, 86) + fir(118, h - 52, 54) + fir(756, h - 60, 62) + fir(812, h - 56, 88)) +
      digits + `<g transform="translate(${n(bx + 26 * k)} ${n(by - 97 * bs)})scale(${-bs} ${bs})"><g class="k">${FINCH}</g></g>` +
      `<g mask="url(#mk)"><path d="${front}" fill="url(#d1)"/></g>` + shade(w / 2, h - 20, narrow ? 100 : 150, 4) + lying + `<g fill="#fff">${glints}</g></svg>`;
  });
}

const newYearHeader = ({ theme, narrow, room }) => {
  const at = narrow ? [[62, 40, "ball", "berry", 3, 0.42], [132, 44, "ball", "gold", 3, 0.4], [308, 44, "ball", "teal", 3, 0.4], [378, 40, "ball", "navy", 3, 0.42]]
    : [[90, 54, "ball", "berry", 8, 0.66], [160, 62, "drop", "gold", 6, 0.62], [226, 58, "ball", "teal", 6, 0.52], [654, 58, "ball", "gold", 6, 0.52], [720, 62, "drop", "teal", 6, 0.62], [790, 54, "ball", "navy", 8, 0.66]];
  return header({ theme, narrow, room }, {
    spotsAt: [[narrow ? 220 : 440, narrow ? 34 : 44, 34]],
    extra: () => `<defs>${glassDefs}</defs>` + at.map(([x, y, kind, tone, drop, k], i) => hanging(x, y, i, glass(kind, tone, drop, k))).join("") + (narrow ? "" : `<g transform="translate(440 42)">${clock(30)}</g>`),
  });
};

export const draw = {
  christmas: { top: christmasTop, bottom, header },
  "new-year": { top: newYearTop, bottom: newYearBottom, header: newYearHeader },
};
