// Red Thread: Valentine's Day drawn with a single line. It ties a heart above, two cats play with the ball below.
import { RAIN, RAIN_MOVES, fallingIn, n, picture, rng, sheet } from "./lib.mjs";

const PALETTE = {
  light: { thread: "#d12c3f", soft: "#f7d3d8", ink: "#2b2730", fur: ["#2f2b36", "#ead9cb"], eye: "#f2c14e", moon: "#fbe6e4", roof: "#8c3b46", tile: "#6f2c37", text: "#2b2730", night: false },
  dark: { thread: "#f0556a", soft: "#4a2430", ink: "#efe6e4", fur: ["#4b4658", "#f1e8e2"], eye: "#f7cd62", moon: "#ffe9d8", roof: "#7a3542", tile: "#5a2530", text: "#fbeeea", night: true },
};
const MOTION = `${RAIN_MOVES}
.draw{animation:draw 14s ease-in-out -6s infinite}@keyframes draw{0%{stroke-dashoffset:1}32%,90%{stroke-dashoffset:0}100%{stroke-dashoffset:-1}}
.beat{animation:beat 1.9s ease-in-out infinite;transform-box:fill-box;transform-origin:center}.b1{animation-delay:-.6s}.b2{animation-delay:-1.2s}@keyframes beat{0%,60%,100%{transform:scale(1)}15%{transform:scale(1.12)}30%{transform:scale(1)}42%{transform:scale(1.07)}}
.tl{animation:tl 4.2s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes tl{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(4deg)}}
.paw{animation:paw 2.6s ease-in-out infinite}@keyframes paw{0%,60%,100%{transform:rotate(0)}72%{transform:rotate(-16deg)}84%{transform:rotate(5deg)}}
.ball{animation:ball 2.6s ease-in-out infinite}@keyframes ball{0%,62%,100%{transform:translateX(0)rotate(0)}78%{transform:translateX(7px)rotate(38deg)}}
.up{animation:up 9s ease-in infinite}.u1{animation-delay:-3s}.u2{animation-delay:-6s}@keyframes up{0%{transform:translate(0,10px)scale(.5);opacity:0}15%{opacity:1}80%{opacity:.9}100%{transform:translate(var(--x),-62px)scale(1.05);opacity:0}}
.wink{animation:wink 5.6s steps(1) infinite}.w1{animation-delay:-2.7s}@keyframes wink{0%,93%{opacity:1}94%,98%{opacity:0}}`;

const HEART = "M0 9C-14-1-14-14-6-14-2.500-14-.7-11.500 0-9.500.7-11.500 2.500-14 6-14 14-14 14-1 0 9Z".replace(/\.500/g, ".5");
const defs = (p) => `<path id="ht" d="${HEART}"/><g id="yarn"><circle r="15" fill="${p.thread}"/><path d="M-13-6Q0-16 12-8M-15 1Q-2-11 14-1M-14 6Q0-4 15 5M-10 11Q2 2 12 9M-6-14Q-12 0-3 15M2-15Q-4 0 5 14M9-12Q5 0 11 10" fill="none" stroke="#7d1424" stroke-width="1.1" opacity=".55"/><path d="M-11-8Q-3-14 5-13" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/></g>`;
const heart = (x, y, k, a, fill, cls = "beat") => `<g transform="translate(${n(x)} ${n(y)})rotate(${a})scale(${k})"><use href="#ht" class="${cls}" fill="${fill}"/></g>`;
const string = (d, p, w = 2.4, moving = true) => `<path d="${d}" fill="none" stroke="${p.thread}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${moving ? ' pathLength="1" stroke-dasharray="1 1" class="draw"' : ""}/>`;

/** The line across the page: a wave, a curl, then half of a heart. Mirrored around the centre. */
function line(w, y, k) {
  const c = w / 2, P = (px, py, s) => `${n(c + px * k * s)} ${n(y + py * k)}`;
  const half = (s) => `M${n(c - s * (c + 6))} ${n(y + 10 * k)}C${P(-384, -22, s)} ${P(-352, 34, s)} ${P(-290, 22, s)}C${P(-226, 10, s)} ${P(-190, -34, s)} ${P(-218, -38, s)}C${P(-250, -42, s)} ${P(-236, 20, s)} ${P(-176, 18, s)}C${P(-128, 16, s)} ${P(-92, -6, s)} ${P(-58, 12, s)}C${P(-38, 24, s)} ${P(-20, 32, s)} ${P(0, 30, s)}C${P(26, 14, s)} ${P(58, -6, s)} ${P(52, -28, s)}C${P(46, -48, s)} ${P(10, -48, s)} ${P(0, -20, s)}`;
  return [half(1), half(-1)];
}
/** The same heart, filled. */
const tied = (w, y, k, fill) => { const c = w / 2, P = (px, py) => `${n(c + px * k)} ${n(y + py * k)}`; return `<path d="M${P(0, 30)}C${P(26, 14)} ${P(58, -6)} ${P(52, -28)}C${P(46, -48)} ${P(10, -48)} ${P(0, -20)}C${P(-10, -48)} ${P(-46, -48)} ${P(-52, -28)}C${P(-58, -6)} ${P(-26, 14)} ${P(0, 30)}Z" fill="${fill}"/>`; };
const bow = (x, y, k, p) => `<g transform="translate(${x} ${n(y)})scale(${k})" fill="none" stroke="${p.thread}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0C-10-9-22-9-21 0-20 8-8 7 0 0 8 7 20 8 21 0 22-9 10-9 0 0M0 0C-4 9-10 13-14 21M0 0C4 9 11 12 13 22"/><circle r="2.6" fill="${p.thread}" stroke="none"/></g>`;

const GREETING = (p) => `<path d="{{greeting}}" fill="${p.text}"/>`;

function top({ theme, narrow }) {
  const p = PALETTE[theme], [w, h] = narrow ? [360, 158] : [880, 186], k = narrow ? 0.62 : 1.12, y = narrow ? 34 : 54;
  const small = narrow ? [[34, 74, 0.5, -14, 0], [326, 78, 0.56, 12, 1]] : [[92, 102, 0.9, -16, 0], [150, 140, 0.55, 10, 1], [784, 106, 0.95, 14, 2], [728, 146, 0.5, -10, 0]];
  return sheet(w, h, RAIN, MOTION, defs(p)) + tied(w, y, k, p.soft) + line(w, y, k).map((d) => string(d, p, narrow ? 1.9 : 2.6)).join("") + bow(w / 2, y + 30 * k, narrow ? 0.62 : 1, p) +
    small.map(([x, yy, s, a, i]) => heart(x, yy, s, a, i % 2 ? p.soft : p.thread, `beat b${i}`)).join("") + GREETING(p) + "</svg>";
}

/** A cat from behind, sitting. Feet at y = 0. The tail curls towards `side` and makes half a heart. */
const sitting = (p, body, side) => `<g transform="scale(${side} 1)"><path class="tl" d="M12-6C34-4 44-22 34-38 28-48 14-46 15-35 16-29 23-29 23-34 22-37 19-36 19-34" fill="none" stroke="${body}" stroke-width="6.500" stroke-linecap="round"/><path d="M-22 0C-27-18-18-36-12-44-20-52-20-66-14-73L-13-86-4-77H7L16-86 17-73C22-65 21-52 13-44 20-36 28-18 23 0Z" fill="${body}"/></g>`.replace(/\.500/g, ".5");
/** A kitten on its back paws, batting at the ball, facing right. */
const playing = (p) => { const [a, b] = p.fur; return `<path class="tl" d="M-24-6C-40-8-46-22-38-32-34-37-29-32-33-28" fill="none" stroke="${b}" stroke-width="6" stroke-linecap="round"/><path d="M-26 0C-32-14-26-30-10-32 6-34 14-26 16-14L18 0H10L6-10-6-8-8 0Z" fill="${b}"/><path d="M-20-24C-14-30-6-32 0-31-4-24-12-20-20-24Z" fill="${a}"/><path d="M4-30C2-40 6-49 14-51L15-60 22-53H28L35-60 35-49C41-44 40-32 32-28 22-24 8-24 4-30Z" fill="${b}"/><path d="M14-51 15-60 22-53C20-46 16-42 9-42 10-46 12-49 14-51Z" fill="${a}"/><g class="wink w1"><ellipse cx="20" cy="-40" rx="2.200" ry="2.800" fill="#2b2730"/><ellipse cx="31" cy="-40" rx="2.200" ry="2.800" fill="#2b2730"/></g><path d="M24-35.500H28L26-33.500Z" fill="#e8899a"/><path d="M26-33.500V-32M26-32Q23.500-30 22-32M26-32Q28.500-30 30-32M34-35 43-37M34-33.500 43-33" fill="none" stroke="#8a7a78" stroke-width=".8" stroke-linecap="round"/><g transform="translate(10 -16)"><path class="paw" d="M0 0C8-4 16-4 24 2" fill="none" stroke="${b}" stroke-width="7" stroke-linecap="round"/></g>`.replace(/(\.\d)00/g, "$1"); };

function roof(p, w, h, k) {
  const y = h - 30 * k, S = 17 * k;
  let tiles = "", edge = "";
  for (let row = 0; row < 4; row++) for (let x = row % 2 ? -S : -S / 2; x < w + S; x += S) tiles += `M${n(x)} ${n(y + 7 * k + row * 9 * k)}q${n(S / 2)} ${n(9 * k)} ${n(S)} 0`;
  for (let x = -S / 2; x < w + S; x += S) edge += `M${n(x)} ${n(y + 5 * k)}V${n(y + 1 * k)}Q${n(x + S / 2)} ${n(y - 6 * k)} ${n(x + S)} ${n(y + k)}V${n(y + 5 * k)}Z`;
  return { y, body: `<path d="M0 ${n(y + 2 * k)}H${w}V${h}H0Z" fill="${p.roof}"/><path d="${tiles}" fill="none" stroke="${p.tile}" stroke-width="${n(1.8 * k)}"/><path d="${edge}" fill="${p.tile}"/>` };
}
const chimney = (x, y, k, p) => `<g transform="translate(${n(x)} ${n(y)})scale(${k})"><path d="M-17 6V-42H17V6Z" fill="${p.roof}"/><path d="M-17-28H17M-17-14H17M-6-42V-28M7-28V-14M-6-14V4" stroke="${p.tile}" stroke-width="1.6"/><path d="M-21-50H21V-41H-21Z" fill="${p.tile}"/></g><g transform="translate(${n(x)} ${n(y - 58 * k)})">${[0, 1, 2].map((i) => `<g class="up u${i}" style="--x:${[14, -8, 20][i]}px" opacity="${[1, 0.8, 0.55][i]}"><use href="#ht" transform="translate(${[2, -5, 9][i] * k} ${n((-6 - i * 20) * k)})rotate(${[8, -12, 14][i]})scale(${n((0.6 + i * 0.12) * k, 2)})" fill="${i === 1 ? p.thread : p.thread}"/></g>`).join("")}</g>`;

function rooftop(p, w, h, narrow) {
  const k = narrow ? 0.82 : 1, r = roof(p, w, h, k), cx = w * (narrow ? 0.4 : 0.44), m = narrow ? 52 : 66, px = w * (narrow ? 0.77 : 0.735), y = r.y + 1;
  const at = (x, s, body) => `<g transform="translate(${n(x)} ${n(y)})scale(${n(s, 2)})">${body}</g>`;
  const ball = px + 56 * k, end = w + 6;
  const loose = `M${n(ball - 8 * k)} ${n(y - 3)}C${n(ball + 26 * k)} ${n(y + 7 * k)} ${n(ball + 40 * k)} ${n(y - 26 * k)} ${n(ball + 58 * k)} ${n(y - 12 * k)}S${n(ball + 74 * k)} ${n(y + 9 * k)} ${end} ${n(y - 5 * k)}`;
  const tie = `M-6 ${n(y - 6 * k)}C${n(w * 0.06)} ${n(y - 30 * k)} ${n(w * 0.1)} ${n(y + 4 * k)} ${n(w * 0.15)} ${n(y - 10 * k)}S${n(w * 0.13)} ${n(y - 38 * k)} ${n(w * 0.17)} ${n(y - 22 * k)} ${n(cx - 90 * k)} ${n(y + 2)} ${n(cx - 40 * k)} ${n(y - 1)}`;
  const stars = Array.from({ length: narrow ? 8 : 20 }, (_, i) => { const q = rng(50 + i); return `<circle cx="${n(q.range(10, w - 10))}" cy="${n(q.range(8, h * 0.45))}" r="${n(q.range(0.7, 1.5))}"/>`; }).join("");
  return `<circle cx="${n(cx)}" cy="${n(y - 62 * k)}" r="${m}" fill="${p.moon}"/>${p.night ? `<g fill="${p.moon}" opacity=".7">${stars}</g>` : ""}${chimney(w * (narrow ? 0.1 : 0.205), r.y + 4, k, p)}${r.body}${string(tie, p, narrow ? 1.9 : 2.4, false)}${at(cx - 25 * k, k, sitting(p, p.fur[0], -1))}${at(cx + 25 * k, k * 0.94, sitting(p, p.night ? "#8f8498" : "#a9786a", 1))}<path d="M${n(cx - 40 * k)} ${n(y - 1)}Q${n(cx)} ${n(y + 6 * k)} ${n(cx + 40 * k)} ${n(y - 1)}C${n(cx + 90 * k)} ${n(y - 18 * k)} ${n(px - 90 * k)} ${n(y + 6 * k)} ${n(px - 30 * k)} ${n(y - 2)}" fill="none" stroke="${p.thread}" stroke-width="${narrow ? 1.9 : 2.4}" stroke-linecap="round"/>${at(px, k, playing(p))}${string(loose, p, narrow ? 1.9 : 2.4, false)}<g transform="translate(${n(ball)} ${n(y - 13 * k)})scale(${k})"><g class="ball"><use href="#yarn"/></g></g>${heart(cx, y - 122 * k, 0.8 * k, 0, p.thread)}`;
}

function bottom({ theme, narrow }) {
  const p = PALETTE[theme], [w, h] = narrow ? [360, 152] : [880, 178];
  return sheet(w, h, RAIN, MOTION, defs(p) + `<clipPath id="fr"><path d="M0 0H${w}V${h - 6}Q${w} ${h} ${w - 6} ${h}H6Q0 ${h} 0 ${h - 6}Z"/></clipPath>`) + `<g clip-path="url(#fr)">${rooftop(p, w, h, narrow)}</g></svg>`;
}

function header({ theme, narrow, room }) {
  const p = PALETTE[theme], w = narrow ? 440 : 880, { above, below } = room, r = rng(12), k = narrow ? 0.6 : 0.92, y = narrow ? 30 : 46;
  let hearts = "";
  for (let i = 0; i < (narrow ? 10 : 18); i++) { const f = fallingIn(r, w, [24, 40]); hearts += `<g ${f.attrs}><use href="#ht" transform="translate(${n(f.x)} 0)rotate(${r.int(-25, 25)})scale(${n(r.range(0.24, 0.42), 2)})" fill="${i % 3 ? p.thread : "#f3a7b4"}"/></g>`; }
  return sheet(w, "{{total}}", RAIN, MOTION, defs(p) + `<clipPath id="hc"><path d="M0 0H${w}V{{height}}H0Z"/></clipPath>`) + picture(w, above) + `<g transform="translate(0 ${above})" clip-path="url(#hc)"><g style="--h:{{height}}">${hearts}</g></g>` +
    tied(w, y, k, p.soft) + line(w, y, k).map((d) => string(d, p, narrow ? 1.9 : 2.4)).join("") + bow(w / 2, y + 30 * k, narrow ? 0.55 : 0.8, p) +
    `<svg y="{{foot}}" width="${w}" height="${below}" viewBox="0 0 ${w} ${below}">${rooftop(p, w, below, narrow)}</svg></svg>`;
}

export const draw = { valentines: { top, bottom, header } };
