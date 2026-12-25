// Shared helpers for the sketch generators: seeded randomness, compact numbers,
// text shaping (HarfBuzz) and curve sampling. No drawing decisions live here.
import { readFileSync } from "node:fs";
import * as hb from "harfbuzzjs";

/** Small seeded generator, so every build of a sketch is byte-identical. */
export function rng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (a, b) => a + (b - a) * next();
  next.int = (a, b) => Math.floor(next.range(a, b + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

/** Number with at most `d` decimals and no trailing zeros. */
export const n = (v, d = 1) => {
  const out = Number(v.toFixed(d));
  return String(Object.is(out, -0) ? 0 : out);
};

const fonts = new Map();
function loadFont(file, variations) {
  const key = file + JSON.stringify(variations ?? {});
  if (!fonts.has(key)) {
    const bytes = readFileSync(file);
    const blob = new hb.Blob(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const face = new hb.Face(blob);
    const font = new hb.Font(face);
    if (variations) font.setVariations(Object.entries(variations).map(([tag, value]) => new hb.Variation(tag, value)));
    fonts.set(key, { font, upem: face.upem });
  }
  return fonts.get(key);
}

/**
 * Shape `text` and return its outline as one path, baseline at y = 0, starting at x = 0.
 * Shaping goes through HarfBuzz, so joined and right-to-left scripts come out right.
 */
export function outline(text, file, size, { variations, tracking = 0, decimals = 1, x: left = 0, y: base = 0 } = {}) {
  const { font, upem } = loadFont(file, variations);
  const buffer = new hb.Buffer();
  buffer.addText(text);
  buffer.guessSegmentProperties();
  hb.shape(font, buffer);
  const infos = buffer.getGlyphInfos();
  const positions = buffer.getGlyphPositions();
  const k = size / upem;
  let x = 0;
  let d = "";
  const glyphs = [];
  let box = [Infinity, Infinity, -Infinity, -Infinity];
  infos.forEach((info, i) => {
    const p = positions[i];
    const ox = x + (p.xOffset ?? 0);
    const oy = p.yOffset ?? 0;
    const raw = font.glyphToPath(info.codepoint);
    const path = raw.replace(/([MLQCZ])([^MLQCZ]*)/g, (_, cmd, args) => {
      const v = args.trim() ? args.trim().split(/[\s,]+/).map(Number) : [];
      let out = cmd;
      for (let j = 0; j < v.length; j += 2) {
        const px = (v[j] + ox) * k + i * tracking + left;
        const py = -(v[j + 1] + oy) * k + base;
        box = [Math.min(box[0], px), Math.min(box[1], py), Math.max(box[2], px), Math.max(box[3], py)];
        out += (j ? " " : "") + n(px, decimals) + " " + n(py, decimals);
      }
      return out;
    });
    glyphs.push({ d: path, x: ox * k + i * tracking });
    d += path;
    x += p.xAdvance;
  });
  return { d, glyphs, width: x * k + tracking * (infos.length - 1), box };
}

/** Does the font lack a letter of this text? */
export function missing(text, file) {
  const { font } = loadFont(file);
  const buffer = new hb.Buffer();
  buffer.addText(text);
  buffer.guessSegmentProperties();
  hb.shape(font, buffer);
  return buffer.getGlyphInfos().some((g) => g.codepoint === 0);
}

/** Points along a cubic curve given as [x0,y0,x1,y1,x2,y2,x3,y3], with tangent angles in degrees. */
export function alongCubic([x0, y0, x1, y1, x2, y2, x3, y3], count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const u = 1 - t;
    const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
    const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
    const dx = 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2);
    const dy = 3 * u * u * (y1 - y0) + 6 * u * t * (y2 - y1) + 3 * t * t * (y3 - y2);
    out.push({ x, y, t, angle: (Math.atan2(dy, dx) * 180) / Math.PI });
  }
  return out;
}

/** Collapse the indentation used in the generators. */
export const tidy = (svg) => svg.replace(/\n\s*/g, "\n").replace(/\n+/g, "\n").trim() + "\n";

/*
 * Motion.
 *
 * A browser repaints a whole SVG picture whenever anything in it changes, so every change costs as
 * much as drawing all of it again. Three rules keep a page with these pictures light:
 *   1. All motion in a picture shares one slow clock. Between two ticks nothing changes.
 *   2. Motion ends by itself after about twenty seconds, in the resting position.
 *   3. The resting position is the drawing without its motion styles, which is also the still version.
 */
export const RUN = 20;

/** The motion helpers for one look. `tick` is the time between two changes, in seconds. */
export function clock(tick) {
  const ticks = (seconds) => Math.max(1, Math.round(seconds / tick)), sec = (count) => n(count * tick, 1);

  /**
   * One trip from `from` to `to`, starting and ending where the thing rests. `rest` is the share of
   * the way (0 to 1) at which it rests; returns the share that falls on a tick.
   */
  function trip(seconds, rest, steps = null) {
    const all = steps ?? ticks(seconds), each = steps ? Math.max(1, Math.round(ticks(seconds) / steps)) : 1, before = Math.round(all * rest);
    return { share: before / all, style: `animation-duration:${sec(all * each)}s;animation-timing-function:steps(${all});animation-delay:-${sec(before * each)}s;animation-iteration-count:${n(1 + before / all, 4)}` };
  }

  /**
   * Something that swings, breathes or blinks. `frame` maps a phase (0 to 1) to a declaration; it is
   * sampled `count` times per round. Phase 0 has to be the resting state.
   * @returns the CSS for `.name`, plus variants that start later in the round
   */
  function cycle(name, seconds, count, frame, { variants = {}, run = RUN } = {}) {
    const step = Math.max(1, Math.round(ticks(seconds) / count)), round = step * count, times = Math.max(1, Math.round(ticks(run) / round));
    let css = `.${name}{animation:${name} ${sec(round)}s step-end ${times}}@keyframes ${name}{`, last = null;
    for (let i = 0; i < count; i++) {
      const f = frame(i / count);
      if (f !== last) css += `${n((i / count) * 100, 3)}%{${f}}`;
      last = f;
    }
    css += `100%{${frame(0)}}}`;
    for (const [variant, share] of Object.entries(variants)) css += `.${variant}{animation-delay:-${sec(Math.round(count * share) * step)}s}`;
    return css;
  }

  /** Falling things rest at (x, y), leave the frame below and come in again from above, once. */
  function falling(r, w, h, time, size = 10) {
    const x = r.range(8, w - 8), at = r.range(4, h - 4), t = trip(Math.min(RUN, r.range(...time)), (at + size) / (h + 2 * size)), drift = r.range(-34, 34);
    const y = t.share * (h + 2 * size) - size;
    return { x, y, attrs: `class="fall" style="--a:${n(-drift * t.share)}px;--b:${n(-(y + size))}px;--c:${n(drift * (1 - t.share))}px;--d:${n(h + size - y)}px;${t.style}"` };
  }

  /** The same inside a header, whose height is only known when it is dressed. Wrap in <g style="--h:{{height}}">. */
  function fallingIn(r, w, time) {
    const at = r.range(0.04, 0.94), t = trip(Math.min(RUN, r.range(...time)), at), drift = r.range(-30, 30);
    return { x: r.range(10, w - 10), attrs: `class="rain" style="--y:${n(t.share, 3)};--x:${n(drift, 0)}px;${t.style}"` };
  }
  return { trip, cycle, falling, fallingIn };
}
/** A soft swing between -1 and 1 that starts in the middle. */
export const swing = (phase) => Math.sin(phase * 2 * Math.PI);
/** A soft dip from 0 to 1 and back. */
export const dip = (phase) => (1 - Math.cos(phase * 2 * Math.PI)) / 2;
/** Value at a phase, read from [phase, value] pairs. */
export function along(points) {
  return (phase) => {
    const i = points.findIndex(([p]) => p > phase);
    if (i < 0) return points.at(-1)[1];
    if (i === 0) return points[0][1];
    const [p0, v0] = points[i - 1], [p1, v1] = points[i];
    return v0 + ((v1 - v0) * (phase - p0)) / (p1 - p0);
  };
}

export const FALL = ".fall{animation-name:fall}@keyframes fall{from{transform:translate(var(--a),var(--b))}to{transform:translate(var(--c),var(--d))}}";
export const RAIN = ".rain{transform:translate(calc(var(--x)*(var(--y) - .5)),calc(var(--h)*var(--y)*1px + 28px*var(--y) - 14px))}";
export const RAIN_MOVES = ".rain{animation-name:rain}@keyframes rain{from{transform:translate(calc(var(--x)*-.5),-14px)}to{transform:translate(calc(var(--x)*.5),calc(var(--h)*1px + 14px))}}";

/** Open a drawing. Motion lives in its own style element, so the still version is the file without it. */
export const sheet = (w, h, still, motion, defs) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">\n<style>${still}</style>\n<style id="motion">${motion}</style>\n<defs>${defs}</defs>\n`;
/** The owner's picture inside a header drawing. */
export const picture = (w, above) => `<image href="{{picture}}" y="${above}" width="${w}" height="{{height}}"/>`;
