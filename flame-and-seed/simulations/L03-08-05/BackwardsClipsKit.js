/**
 * BackwardsClipsKit - L03-08-05 ("The Levelling"): Ajji's twelve short clips, and
 * the free-energy Hill the lesson ends on. Shared by the three scenes in this
 * folder (BackwardsClipsScene, -labelled and -hill-panel). Not a scene: no class
 * here extends a simulation.
 *
 *   CLIPS              the twelve clips in the order the phone stack holds them:
 *                      key, short name, rev (this one is played backwards), both
 *                      (one of the two you cannot tell) and the giveaway chip
 *                      that names the evidence.
 *   clipP(clip, u)     the play progress p. Every vignette is drawn as a pure
 *                      function of p, so "reversed" is only the DIRECTION of
 *                      play, which is exactly what the Lens says: these clips
 *                      are drawn, not filmed.
 *   drawClip(ctx,c,key,box,u,t)   one clip at play progress u (0..1).
 *   HILL, hillY/hillX/hillU        the free-energy Hill: a shelf, a descent, a
 *                      valley floor and a far wall.
 *   Levelling          the levelling model: first-order approach to the floor
 *                      (du/dt = -k(u - uFloor)), so a slide always ends and can
 *                      never climb back up.
 *   drawHill, drawCoupling, drawFalls, drawSeedOn, drawLoose, drawAsh, PADS
 *                      the Hill's drawing and the three things that sit on it.
 *
 * Numbers are the scene's own. The Hill is a bookkeeping diagram, not a measured
 * landscape, so nothing on it is in kJ; the one reading the lesson itself gives
 * is the flame's thousand degrees.
 */
import {
  H, alpha, mix, lighten, darken, rr, stadium, ellipse, blob, pill, mulberry32, drawFlame,
} from '../shared/StoryKit.js';
import { drawCoin, levelLine, drawHillBackdrop } from '../shared/HillKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';

export * from '../shared/StoryKit.js';

const cl01 = (t) => Math.max(0, Math.min(1, t));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => { const u = cl01(t); return u * u * (3 - 2 * u); };

// -- The twelve clips -----------------------------------------------------------------
//
// rev: Ajji ran this one backwards. both: one of the two you cannot tell, because
// nearly nothing spreads out in it. why: the giveaway, as a short chip.

export const CLIPS = [
  { key: 'glass', name: 'glass off the table', rev: true, why: 'the shards leap back up' },
  { key: 'candle', name: 'candle burning down', rev: true, why: 'the wick grows back' },
  { key: 'ink', name: 'ink in water', rev: true, why: 'the ink gathers to a drop' },
  { key: 'smoke', name: 'smoke off a wick', rev: true, why: 'the smoke sucks back in' },
  { key: 'ball', name: 'ball on tiles', rev: false, why: 'each bounce is lower' },
  { key: 'kettle', name: 'kettle on a flame', rev: false, why: 'steam comes off' },
  { key: 'run', name: 'Kabir running', rev: false, why: 'he gets tired' },
  { key: 'sugar', name: 'sugar stirred in', rev: false, why: 'the grains vanish' },
  { key: 'rust', name: 'a nail in damp', rev: false, why: 'the iron goes orange' },
  { key: 'melt', name: 'ice on a plate', rev: false, why: 'the puddle spreads' },
  { key: 'roll', name: 'ball on a smooth floor', rev: false, both: true, why: 'nothing spreads out', note: 'the floor is smooth' },
  { key: 'pendulum', name: 'a pendulum', rev: false, both: true, why: 'nothing spreads out', note: 'nothing rubs at all' },
];

export const BOTH_CLIPS = CLIPS.filter((c) => c.both);

/** Play progress: a reversed clip runs p from 1 down to 0; the two you cannot tell
 *  play p straight up, because they look the same either way. */
export function clipP(clip, u) {
  if (clip.both || !clip.rev) return cl01(u);
  return 1 - cl01(u);
}

// -- Little marks ---------------------------------------------------------------------

/** A tick, drawn as strokes: the font has no tick glyph we can rely on. */
export function drawTick(ctx, x, y, s, col, w = 4) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.lineTo(x - s * 0.25, y + s * 0.7);
  ctx.lineTo(x + s, y - s * 0.75);
  ctx.stroke();
  ctx.restore();
}

/** A cross, drawn as strokes. */
export function drawCross(ctx, x, y, s, col, w = 4) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.8, y - s * 0.8);
  ctx.lineTo(x + s * 0.8, y + s * 0.8);
  ctx.moveTo(x + s * 0.8, y - s * 0.8);
  ctx.lineTo(x - s * 0.8, y + s * 0.8);
  ctx.stroke();
  ctx.restore();
}

// -- Clips ------------------------------------------------------------------------------

/** A tumbler: flat body, one darker cushion, one lighter highlight arc. */
function drawTumbler(ctx, c, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const w = s * 0.86, h = s * 1.2;
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h);
    ctx.lineTo(w / 2, -h);
    ctx.lineTo(w * 0.34, 0);
    ctx.lineTo(-w * 0.34, 0);
    ctx.closePath();
  };
  body();
  ctx.fillStyle = darken(c.glass, 0.42);
  ctx.fill();
  body();
  ctx.fillStyle = c.glass;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, -h * 0.82);
  ctx.lineTo(-w * 0.2, -h * 0.82);
  ctx.lineTo(-w * 0.16, -h * 0.18);
  ctx.lineTo(-w * 0.27, -h * 0.18);
  ctx.closePath();
  ctx.fillStyle = alpha(lighten(c.glass, 0.6), 0.7);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -h, w / 2, w * 0.15, 0, 0, Math.PI * 2);
  ctx.strokeStyle = darken(c.glass, 0.3);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

const SHARDS = [[-0.95, -0.18], [0.62, -0.55], [1.0, 0.12], [-0.4, 0.4], [0.18, -0.95]];

function vGlass(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  // the table it was pushed off of, and the floor
  rr(ctx, X(0.04), Y(0.33), B.w * 0.06, B.h * 0.57, 3);
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
  rr(ctx, X(0.01), Y(0.28), B.w * 0.27, B.h * 0.06, 4);
  ctx.fillStyle = darken(c.wood, 0.34);
  ctx.fill();
  rr(ctx, X(0.01), Y(0.265), B.w * 0.27, B.h * 0.06, 4);
  ctx.fillStyle = c.wood;
  ctx.fill();
  rr(ctx, X(0.0), Y(0.9), B.w, B.h * 0.04, 3);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(X(0.0), Y(0.9));
  ctx.lineTo(X(1.0), Y(0.9));
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  const hit = 0.42;
  if (p < hit) {
    const k = p / hit;                                 // 0 on the table, 1 on the floor
    drawTumbler(ctx, c, X(lerp(0.2, 0.56, k)), Y(lerp(0.265, 0.88, k * k)), m * 0.34, k * 1.7);
  } else {
    const k = (p - hit) / (1 - hit);                    // shards fly apart as p grows
    const sp = m * (0.06 + 0.3 * k);
    for (const [dx, dy] of SHARDS) {
      const sx = X(0.56) + dx * sp, sy = Y(0.87) + dy * sp * 0.7;
      const sz = m * lerp(0.075, 0.04, k);
      ctx.beginPath();
      ctx.moveTo(sx, sy - sz);
      ctx.lineTo(sx + sz * 0.8, sy + sz * 0.7);
      ctx.lineTo(sx - sz * 0.7, sy + sz * 0.6);
      ctx.closePath();
      ctx.fillStyle = k > 0.25 ? c.glass : darken(c.glass, 0.25);
      ctx.fill();
    }
  }
}

function vCandle(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  const top = 0.62 - 0.3 * p;                            // the wax burns down as p grows
  ellipse(ctx, X(0.5), Y(0.84), m * 0.34, m * 0.09);
  ctx.fillStyle = darken(c.glass, 0.25);
  ctx.fill();
  ellipse(ctx, X(0.5), Y(0.82), m * 0.34, m * 0.09);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, X(0.5) - m * 0.19, Y(top), m * 0.38, (0.82 - top) * B.h, 5);
  ctx.fillStyle = darken(c.warning, 0.3);
  ctx.fill();
  rr(ctx, X(0.5) - m * 0.19, Y(top) - 4, m * 0.38, (0.82 - top) * B.h - 4, 5);
  ctx.fillStyle = mix(c.warning, c.bgSurface, 0.22);
  ctx.fill();
  const wx = X(0.5), wy = Y(top) + 3;
  ctx.beginPath();
  ctx.moveTo(wx, wy);
  ctx.lineTo(wx, wy - m * 0.09);
  ctx.strokeStyle = darken(c.waste, 0.3);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  drawFlame(ctx, c, wx, wy - m * 0.02, 0.8 * (1 - 0.4 * p), t);
  // smoke: three wavy lines that climb and spread as p grows, so p falling reads
  // as the smoke being sucked back down into the wick
  for (let i = 0; i < 3; i++) {
    const u = p * 1.15 + i * 0.3;
    if (u > 1) continue;
    const sy = wy - m * 0.16 - u * m * 0.55;
    const sx = wx + (i - 1) * m * (0.06 + 0.22 * p);
    ctx.globalAlpha = 0.75 * (1 - u) * (1 - 0.5 * p);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + 7, sy - 9, sx, sy - 18);
    ctx.quadraticCurveTo(sx - 7, sy - 27, sx, sy - 36);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

const INK_DIRS = (() => {
  const rnd = mulberry32(11);
  return Array.from({ length: 14 }, () => ({ a: rnd() * Math.PI * 2, d: 0.55 + rnd() * 0.45, r: 0.6 + rnd() * 0.7 }));
})();

function vInk(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  const cx = X(0.5), cy = Y(0.58), rw = m * 0.2, rh = m * 0.3;
  rr(ctx, cx - rw, cy - rh + 5, rw * 2, rh * 2, 10);
  ctx.fillStyle = darken(c.glass, 0.42);
  ctx.fill();
  rr(ctx, cx - rw, cy - rh, rw * 2, rh * 2, 10);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.38);
  ctx.fill();
  ellipse(ctx, cx, cy - rh, rw, rw * 0.26);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.62);
  ctx.fill();
  const sp = m * lerp(0.02, 0.19, p);
  ctx.globalAlpha = 0.28 * p + 0.26;
  blob(ctx, cx, cy + 4, sp * 1.2, sp * 1.05, 7, 0.16, t * 1.4);
  ctx.fillStyle = c.s5;
  ctx.fill();
  ctx.globalAlpha = 1;
  for (const d of INK_DIRS) {
    const dx = Math.cos(d.a) * sp * d.d * 0.8, dy = Math.sin(d.a) * sp * d.d * 0.8;
    ellipse(ctx, cx + dx, cy + dy, m * 0.03 * d.r + 1.2, m * 0.03 * d.r + 1);
    ctx.fillStyle = c.s5;
    ctx.fill();
  }
  rr(ctx, cx - rw * 0.8, cy - rh * 0.55, rw * 0.16, rh * 0.9, 4);
  ctx.fillStyle = alpha(lighten(c.glass, 0.7), 0.45);
  ctx.fill();
}

function vSmoke(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  const base = 0.9;
  ellipse(ctx, X(0.32), Y(base), m * 0.2, m * 0.05);
  ctx.fillStyle = darken(c.glass, 0.3);
  ctx.fill();
  rr(ctx, X(0.32) - m * 0.1, Y(0.6), m * 0.2, (base - 0.6) * B.h, 4);
  ctx.fillStyle = mix(c.warning, c.bgSurface, 0.3);
  ctx.fill();
  const wx = X(0.32), wy = Y(0.6);
  drawFlame(ctx, c, wx, wy, 0.5, t);
  for (let i = 0; i < 3; i++) {
    const spread = m * (0.02 + 0.3 * p) * (i - 1) * 0.9;
    const rise = m * 0.2 + p * m * 0.62;
    const a = (1 - p * 0.72) * 0.9;
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.moveTo(wx + spread * 0.15, wy - 6);
    ctx.quadraticCurveTo(wx + spread * 0.6, wy - rise * 0.5, wx + spread, wy - rise);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function vBall(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  const fy = 0.86;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(X(0.02), Y(fy));
    ctx.lineTo(X(0.98), Y(fy));
    ctx.strokeStyle = i ? alpha(c.stroke, 0.4) : alpha(c.stroke, 0.85);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  const amp = m * lerp(0.4, 0.06, p);                    // each bounce lower as p grows
  const b = 4;
  const k = p * b;
  const i0 = Math.floor(k);
  const f = k - i0;
  const h = Math.sin(Math.PI * f) * amp * Math.pow(0.78, i0);
  const x = X(0.12 + 0.76 * p);
  const y = Y(fy) - m * 0.12 - h;
  const r = m * 0.12;
  ellipse(ctx, x, y + r * 0.18, r, r);
  ctx.fillStyle = darken(c.s6, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, r, r);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ellipse(ctx, x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(c.s6, 0.55);
  ctx.fill();
}

function vKettle(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  const fy = 0.88;
  drawFlame(ctx, c, X(0.5), Y(fy) - 4, 0.9, t);
  rr(ctx, X(0.06), Y(fy), B.w * 0.88, B.h * 0.05, 4);
  ctx.fillStyle = darken(c.waste, 0.25);
  ctx.fill();
  rr(ctx, X(0.06), Y(fy) - 4, B.w * 0.88, B.h * 0.05, 4);
  ctx.fillStyle = c.waste;
  ctx.fill();
  const cx = X(0.48), cy = Y(0.56), rw = m * 0.3, rh = m * 0.26;
  stadium(ctx, cx - rw, cy - rh, rw * 2, rh * 2);
  ctx.fillStyle = darken(c.glass, 0.4);
  ctx.fill();
  stadium(ctx, cx - rw + 4, cy - rh + 4, rw * 2 - 8, rh * 2 - 8);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, cx - rw * 0.78, cy + rh * 0.05, rw * 1.56, rh * 0.68, 5);
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.35);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const u = (p * 3.4 + i * 0.31) % 1;
    ctx.globalAlpha = Math.sin(Math.PI * u) * 0.85;
    ellipse(ctx, cx - rw * 0.6 + (i % 3) * rw * 0.6, cy + rh * 0.66 - u * rh * 0.55, m * 0.022, m * 0.022);
    ctx.fillStyle = lighten(c.glass, 0.5);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.beginPath();                                          // spout, as a filled shape
  ctx.moveTo(cx + rw * 0.84, cy - rh * 0.55);
  ctx.lineTo(cx + rw * 1.34, cy - rh * 0.95);
  ctx.lineTo(cx + rw * 1.3, cy - rh * 0.62);
  ctx.lineTo(cx + rw * 0.86, cy - rh * 0.22);
  ctx.closePath();
  ctx.fillStyle = darken(c.glass, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy - rh * 1.05, m * 0.06, Math.PI, 0);
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const u = p * 1.3 + i * 0.32;
    if (u > 1) continue;
    ctx.globalAlpha = 0.8 * (1 - u) * Math.min(1, p * 3);
    ctx.beginPath();
    ctx.moveTo(cx - m * 0.1 + (i - 1) * m * 0.14, cy - rh - 4 - u * m * 0.05);
    ctx.quadraticCurveTo(cx - m * 0.1 + (i - 1) * m * 0.2, cy - rh - 22 - u * m * 0.3, cx - m * 0.1 + (i - 1) * m * 0.14, cy - rh - 40 - u * m * 0.6);
    ctx.strokeStyle = c.glass;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function vRun(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h;
  const gy = Y(0.9);
  ctx.beginPath();
  ctx.moveTo(X(0.0), gy);
  ctx.lineTo(X(1.0), gy);
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  // The stride slows as he tires: the phase is the integral of a falling rate, so
  // the legs still at the end instead of merely leaning.
  const ph = Math.PI * 3.2 * (p - 0.42 * p * p);
  const swing = 0.5 * Math.sin(ph);
  for (let i = 0; i < 3; i++) {                          // speed lines fade as he tires
    ctx.globalAlpha = 0.65 * (1 - p);
    const ly = gy - 34 - i * 13;
    ctx.beginPath();
    ctx.moveTo(X(0.04 + i * 0.05), ly);
    ctx.lineTo(X(0.14 + i * 0.05 + 0.06 * (1 - p)), ly);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const x = X(lerp(0.72, 0.3, p));
  const s = (B.h / 300) * 0.72;
  const neck = gy - 78;
  const shirt = mix(c.flame, c.warning, 0.35);
  for (const side of [-1, 1]) {                          // legs, swinging
    ctx.beginPath();
    ctx.moveTo(x + side * 6, neck + 40);
    ctx.lineTo(x + side * 6 + swing * 30 * side, gy - 2);
    ctx.strokeStyle = darken(c.stroke, 0.1);
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  rr(ctx, x - 17, neck + 4 + 17, 34, 30, 10);
  ctx.fillStyle = darken(shirt, 0.35);
  ctx.fill();
  rr(ctx, x - 17, neck, 34, 30, 10);
  ctx.fillStyle = shirt;
  ctx.fill();
  rr(ctx, x - 12, neck + 4, 9, 16, 4);
  ctx.fillStyle = lighten(shirt, 0.4);
  ctx.fill();
  drawKabir(ctx, c, x, neck, s, p > 0.8 ? 'oops' : 'proud', t);
}

const SUGAR = (() => {
  const rnd = mulberry32(23);
  return Array.from({ length: 8 }, () => ({ a: rnd() * Math.PI * 2, d: 0.5 + rnd() * 0.5, s: 0.7 + rnd() * 0.6 }));
})();

function vSugar(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  const gy = 0.9, cx = X(0.46), ty = Y(0.46);
  ctx.beginPath();
  ctx.moveTo(X(0.04), gy);
  ctx.lineTo(X(0.96), gy);
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - m * 0.26, ty);
  ctx.lineTo(cx - m * 0.17, Y(0.78));
  ctx.lineTo(cx + m * 0.17, Y(0.78));
  ctx.lineTo(cx + m * 0.26, ty);
  ctx.closePath();
  ctx.fillStyle = darken(c.glass, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - m * 0.23, ty + 4);
  ctx.lineTo(cx - m * 0.15, Y(0.77));
  ctx.lineTo(cx + m * 0.15, Y(0.77));
  ctx.lineTo(cx + m * 0.23, ty + 4);
  ctx.closePath();
  ctx.fillStyle = mix(c.broth, c.bgSurface, 0.4);
  ctx.fill();
  const sp = m * lerp(0.04, 0.2, p);
  for (const g of SUGAR) {
    ctx.globalAlpha = 1 - p * 0.88;
    rr(ctx, cx + Math.cos(g.a) * sp * g.d - m * 0.017 * g.s, Y(0.62) + Math.sin(g.a) * sp * g.d * 0.5 - m * 0.017 * g.s, m * 0.034 * g.s, m * 0.034 * g.s, 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const sa = p * Math.PI * 4;                            // the spoon stirs, then stops
  const sx = cx + Math.cos(sa) * m * 0.1, sy = Y(0.62) + Math.sin(sa) * m * 0.05;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(sa + 0.6);
  rr(ctx, -m * 0.02, 0, m * 0.04, m * 0.34, 3);
  ctx.fillStyle = darken(c.glass, 0.2);
  ctx.fill();
  ellipse(ctx, 0, -m * 0.03, m * 0.06, m * 0.045);
  ctx.fillStyle = c.glass;
  ctx.fill();
  ctx.restore();
}

function vRust(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  const gy = 0.86;
  blob(ctx, X(0.5), Y(gy) + m * 0.04, m * 0.44, m * 0.08, 9, 0.1, t * 0.6);
  ctx.fillStyle = darken(c.waste, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(X(0.04), Y(gy) + m * 0.04);
  ctx.lineTo(X(0.96), Y(gy) + m * 0.04);
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 3;
  ctx.stroke();
  const nx = X(0.5), ny = Y(gy) - m * 0.03;
  const len = m * lerp(0.44, 0.3, p);
  rr(ctx, nx - len / 2, ny - m * 0.026, len, m * 0.052, 4);
  ctx.fillStyle = darken(c.stroke, 0.15);
  ctx.fill();
  rr(ctx, nx - len / 2, ny - m * 0.026, len, m * 0.052 - 3, 4);
  ctx.fillStyle = mix(c.stroke, c.glass, 0.45);
  ctx.fill();
  ellipse(ctx, nx - len / 2 + m * 0.01, ny, m * 0.05, m * 0.05);
  ctx.fillStyle = mix(c.stroke, c.glass, 0.3);
  ctx.fill();
  const sp = m * lerp(0.02, 0.3, p);                     // the rust eats outward
  blob(ctx, nx - len * 0.18, ny, sp, sp * 0.62, 8, 0.18, t * 0.8);
  ctx.fillStyle = c.s8;
  ctx.fill();
  ctx.globalAlpha = 0.85 * Math.min(1, p * 2);
  for (let i = 0; i < 5; i++) {
    const a = -0.4 + i * 0.5;
    ellipse(ctx, nx - len * 0.18 + Math.cos(a) * sp * 1.25, ny + Math.sin(a) * sp * 0.9, m * 0.016, m * 0.014);
    ctx.fillStyle = c.s6;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function vMelt(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  const py = 0.8;
  ellipse(ctx, X(0.5), Y(py) + 4, m * 0.42, m * 0.1);
  ctx.fillStyle = darken(c.glass, 0.3);
  ctx.fill();
  ellipse(ctx, X(0.5), Y(py), m * 0.42, m * 0.1);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.35);
  ctx.fill();
  const pr = m * lerp(0.08, 0.32, p);
  ellipse(ctx, X(0.5), Y(py) - 2, pr, pr * 0.3);
  ctx.fillStyle = c.water;
  ctx.fill();
  const cs = m * lerp(0.2, 0.015, p);
  ctx.globalAlpha = 1 - p * 0.65;
  rr(ctx, X(0.5) - cs, Y(py) - cs * 2, cs * 2, cs * 2, 5);
  ctx.fillStyle = lighten(c.glass, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(X(0.5) - cs, Y(py) - cs * 2);
  ctx.lineTo(X(0.5) - cs, Y(py));
  ctx.lineTo(X(0.5) - cs * 0.5, Y(py));
  ctx.lineTo(X(0.5) - cs * 0.5, Y(py) - cs * 2);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.75);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function vRoll(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  const fy = 0.82;
  ctx.beginPath();
  ctx.moveTo(X(0.0), Y(fy));
  ctx.lineTo(X(1.0), Y(fy));
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(X(0.02), Y(fy) + m * 0.05);
  ctx.lineTo(X(0.98), Y(fy) + m * 0.05);
  ctx.strokeStyle = alpha(c.stroke, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {                           // streaks: never slower
    ctx.beginPath();
    ctx.moveTo(X(0.04 + i * 0.06), Y(fy) - m * (0.1 + 0.06 * i));
    ctx.lineTo(X(0.16 + i * 0.06), Y(fy) - m * (0.1 + 0.06 * i));
    ctx.strokeStyle = alpha(c.labelMuted, 0.6);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  const x = X(lerp(0.2, 0.8, p)), y = Y(fy) - m * 0.14, r = m * 0.14;
  ellipse(ctx, x, y + r * 0.18, r, r);
  ctx.fillStyle = darken(c.s1, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, r, r);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ctx.save();                                              // a stripe, so the spin reads
  ctx.translate(x, y);
  ctx.rotate(p * 11);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.62, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.s1, 0.55);
  ctx.fill();
  ctx.restore();
  ellipse(ctx, x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(c.s1, 0.7);
  ctx.fill();
}

function vPendulum(ctx, c, B, p, t) {
  const X = (u) => B.x + u * B.w, Y = (v) => B.y + v * B.h, m = Math.min(B.w, B.h);
  const px = X(0.5), py = Y(0.18), L = m * 0.62;
  rr(ctx, X(0.24), py - m * 0.05, B.w * 0.52, m * 0.06, 5);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  rr(ctx, X(0.24), py - m * 0.05, B.w * 0.52, m * 0.06 - 3, 5);
  ctx.fillStyle = c.wood;
  ctx.fill();
  const a = 0.52 * Math.sin(Math.PI * 2 * 2 * p);          // symmetric: same both ways
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + Math.sin(a) * L, py + Math.cos(a) * L);
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 3;
  ctx.stroke();
  const bx = px + Math.sin(a) * L, by = py + Math.cos(a) * L, r = m * 0.12;
  ellipse(ctx, bx, by + r * 0.18, r, r);
  ctx.fillStyle = darken(c.s3, 0.35);
  ctx.fill();
  ellipse(ctx, bx, by, r, r);
  ctx.fillStyle = c.s3;
  ctx.fill();
  ellipse(ctx, bx - r * 0.35, by - r * 0.4, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(c.s3, 0.55);
  ctx.fill();
  ctx.beginPath();                                         // the arc it keeps sweeping
  ctx.arc(px, py, L, Math.PI / 2 - 0.52, Math.PI / 2 + 0.52);
  ctx.strokeStyle = alpha(c.s3, 0.28);
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
}

const VIGNETTES = {
  glass: vGlass, candle: vCandle, ink: vInk, smoke: vSmoke, ball: vBall, kettle: vKettle,
  run: vRun, sugar: vSugar, rust: vRust, melt: vMelt, roll: vRoll, pendulum: vPendulum,
};

/** One clip drawn in its box at play progress u (0..1). `floor` paints a plain
 *  backdrop panel behind it, for the big player; small strips skip it. */
export function drawClip(ctx, c, key, box, u, t, o = {}) {
  const fn = VIGNETTES[key];
  if (!fn) return;
  if (o.floor) {
    rr(ctx, box.x, box.y, box.w, box.h, 11);
    ctx.fillStyle = o.floor;
    ctx.fill();
  }
  fn(ctx, c, box, cl01(u), t);
}

export const CLIP_BY_KEY = Object.fromEntries(CLIPS.map((k) => [k.key, k]));

// -- The free-energy Hill ----------------------------------------------------------------

export const HILL = {
  x0: 24, x1: 656,
  yTop: 198, yFloor: 432,
  uShelf: 0.15, uMid: 0.44, uFloor: 0.70,
  // where the 'valley floor' label hangs: on the level line, at the left end of
  // the flat, so the chip and its leader clear the boiled seed's pad
  uTag: 0.645,
};

export function hillY(u) {
  if (u <= 0.18) return HILL.yTop;
  if (u < 0.62) return HILL.yTop + (HILL.yFloor - HILL.yTop) * smooth01((u - 0.18) / 0.44);
  if (u <= 0.78) return HILL.yFloor;
  return HILL.yFloor + (HILL.yTop - 30 - HILL.yFloor) * smooth01((u - 0.78) / 0.22);
}

export const hillU = (x) => (x - HILL.x0) / (HILL.x1 - HILL.x0);
export const hillX = (u) => HILL.x0 + u * (HILL.x1 - HILL.x0);

/** Sky, ridges, the earth body with its strata, and the floor line. */
export function drawHill(ctx, c, t, o = {}) {
  drawHillBackdrop(ctx, c, t);
  const col = o.col ?? c.s3;
  const body = mix(c.bgSurface, col, 0.3);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(HILL.x0, HILL.yTop);
    for (let i = 1; i <= 130; i++) {
      const u = (i / 130) * 1.0;
      ctx.lineTo(hillX(u), hillY(u));
    }
    ctx.lineTo(HILL.x1, H);
    ctx.lineTo(HILL.x0, H);
    ctx.closePath();
  };
  path();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  for (const off of [26, 58, 96]) {                       // strata as strokes, not strips
    ctx.beginPath();
    for (let i = 0; i <= 130; i++) {
      const u = i / 130;
      const x = hillX(u), y = hillY(u) + off;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = alpha(darken(body, 0.28), 0.7);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 130; i++) {
    const u = i / 130, x = hillX(u), y = hillY(u) + 4;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i <= 130; i++) {
    const u = i / 130, x = hillX(u), y = hillY(u);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = col;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i <= 130; i++) {
    const u = i / 130, x = hillX(u), y = hillY(u) - 2;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = alpha(lighten(col, 0.5), 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (o.floor !== false) levelLine(ctx, c, HILL.x0 + 4, HILL.x1 - 4, HILL.yFloor, c.warning, 0.55);
}

/** A chip that names a place on the Hill, with a dashed leader to it. */
export function hillTag(ctx, c, text, u, dy, bg, a = 1) {
  const x = hillX(u), y = hillY(u) + dy;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + (u < 0.5 ? 34 : -34), y - 26);
  ctx.strokeStyle = alpha(c.labelMuted, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  pill(ctx, c, text, x + (u < 0.5 ? 74 : -74), y - 34, { bg, size: 14, alpha: a });
}

/** The three spots the observe slide asks the learner to fill. */
export const PADS = [
  { key: 'live', label: 'live seed', u: HILL.uShelf, bg: 'good' },
  { key: 'flame', label: 'flame', u: HILL.uMid, bg: 'flame' },
  { key: 'boiled', label: 'boiled seed', u: HILL.uFloor, bg: 'labelMuted' },
];

// -- The levelling model ------------------------------------------------------------------

/**
 * First-order approach to the valley floor: du/dt = -k(u - uFloor). Monotone by
 * construction, so nothing ever slides back uphill, and it always ends.
 * lev: 0 as it was placed, 1 flat on the floor.
 */
export class Levelling {
  constructor() { this.startU = HILL.uShelf; this.tau = 0.8; this.released = false; this.done = false; this.lev = 0; }

  /** Place it and rearm. A thing already at the floor is finished at once. */
  place(startU, tau = 0.8) {
    this.startU = startU;
    this.tau = tau;
    this.released = false;
    this.lev = 0;
    this.done = startU >= HILL.uFloor - 0.01;
    if (this.done) this.lev = 1;
    return this;
  }

  release() { if (!this.done) this.released = true; return this; }

  /** True on the frame the thing reaches the floor. */
  step(d) {
    if (!this.released || this.done) return false;
    this.lev += (1 - this.lev) * (1 - Math.exp(-d / this.tau));
    if (this.lev > 0.985) { this.lev = 1; this.done = true; return true; }
    return false;
  }

  get u() { return lerp(this.startU, HILL.uFloor, this.lev); }
  get x() { return hillX(this.u); }
  get y() { return hillY(this.u); }
  /** Which day of the slide, 0..days. */
  day(days) { return Math.min(days, Math.floor(this.lev * days + 1e-6)); }
}

// -- Things on the Hill -------------------------------------------------------------------

const LOOSE = (() => {
  const rnd = mulberry32(41);
  return Array.from({ length: 10 }, () => ({ a: rnd() * Math.PI * 2, d: 0.4 + rnd() * 0.75 }));
})();

/** The molecules sliding into the most-ways arrangement: a tangle that opens out. */
export function drawLoose(ctx, c, x, y, s, lev, t) {
  const half = 13 * s;                                  // the seed's own half width
  const r = half * lerp(0.8, 2.1, lev);
  const dot = half * 0.17;
  for (let i = 0; i < LOOSE.length; i++) {
    const d = LOOSE[i];
    const w = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.3);
    ellipse(ctx, x + Math.cos(d.a) * r * d.d, y + Math.sin(d.a) * r * d.d * 0.72 + w * 2, dot, dot * 0.85);
    ctx.fillStyle = alpha(c.s5, Math.min(1, 0.3 + lev * 0.65));
    ctx.fill();
  }
}

/** A darker patch of ground, so a pale boiled seed reads on the pale light-theme
 *  hillside as well as on the dark one. */
export function drawSeedShade(ctx, c, x, y, s) {
  ellipse(ctx, x, y + 8, 15 * s, 5.5 * s);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
  ctx.fill();
}

/** A moong seed on the Hill. Boiling denatures the protein; it does not burn the
 *  seed's sugars, so the boiled seed keeps its unburned fuel and the air beside it
 *  and has lost the machine. Only the live seed's dots go as it levels. */
export function drawSeedOn(ctx, c, x, y, s, t, kind, o = {}) {
  const lev = o.lev ?? 0;
  if (kind === 'boiled' || lev < 0.75) {
    for (let i = 0; i < 3; i++) {                          // sugar unburned, inside
      const a = -0.9 + i * 2.1;
      ellipse(ctx, x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.34, s * 0.11, s * 0.1);
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
    for (let i = 0; i < 4; i++) {                          // oxygen waiting outside
      const a = 0.3 + i * 1.5;
      const rr2 = s * (0.95 + 0.12 * Math.sin(t * 2 + i));
      ellipse(ctx, x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 * 0.7, s * 0.13, s * 0.12);
      ctx.fillStyle = alpha(c.s7, 0.85);
      ctx.fill();
    }
  }
  drawSeed(ctx, c, x, y, s, t, kind === 'boiled'
    ? { boiled: true, squash: 0.7, swell: 0.6 + 0.35 * lev }
    : { root: 0.6 * (1 - lev), shoot: 0.6 * (1 - lev), ang: -0.22 });
  if (lev > 0.02) drawLoose(ctx, c, x, y, s, lev, t);
}

/** The supply of falls: coins running down two rails into the seed. */
export function drawFalls(ctx, c, x, y, t, on, k = 0) {
  const top = y - 118, bot = y - 16;
  ctx.save();
  ctx.globalAlpha = 1 - k * 0.75;
  // the hopper the falls come out of, so the two rails read as a supply
  ctx.beginPath();
  ctx.moveTo(x - 46, top - 22);
  ctx.lineTo(x + 46, top - 22);
  ctx.lineTo(x + 30, top);
  ctx.lineTo(x - 30, top);
  ctx.closePath();
  ctx.fillStyle = on ? darken(c.warning, 0.15) : mix(c.bgSurface, c.warning, 0.3);
  ctx.fill();
  ctx.strokeStyle = on ? c.warning : mix(c.bgSurface, c.warning, 0.55);
  ctx.lineWidth = 3;
  ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 26, top);
    ctx.lineTo(x + s * 26, bot);
    ctx.strokeStyle = on ? c.warning : mix(c.bgSurface, c.warning, 0.5);
    ctx.lineWidth = 3;
    if (k > 0.02) ctx.setLineDash([5, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (on) {
    for (let i = 0; i < 4; i++) {
      const u = (t * 0.55 + i / 4) % 1;
      if (u > 0.9) continue;
      for (const s of [-1, 1]) {
        drawCoin(ctx, c, x + s * 26, lerp(top, bot, u), 8, false);
      }
    }
  }
  ctx.restore();
}

/** The coupling: the bracket that holds a living thing up while the falls pay. */
export function drawCoupling(ctx, c, x, y, k, t) {
  const on = 1 - k;
  const col = k > 0.5 ? c.bad : c.good;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (k > 0.02) ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(x - 52, y + 42);
  ctx.quadraticCurveTo(x, y + 8, x + 52, y + 42);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  if (k > 0.35) {                                          // the cut, marked
    ctx.save();
    ctx.globalAlpha = Math.min(1, (k - 0.35) / 0.4);
    drawCross(ctx, x, y + 30, 15, c.bad, 4);
    ctx.restore();
  } else {
    ctx.save();
    ctx.globalAlpha = 0.9 * on;
    drawTick(ctx, x, y + 30, 12, c.good, 4);
    ctx.restore();
  }
}

/** What a flame leaves when it reaches the floor: a little ash, and gas. */
export function drawAsh(ctx, c, x, y, t, k) {
  if (k <= 0.02) return;
  blob(ctx, x, y + 6, 34 * k, 12 * k, 8, 0.2, t * 0.5);
  ctx.fillStyle = darken(c.waste, 0.15);
  ctx.fill();
  blob(ctx, x, y + 2, 30 * k, 9 * k, 8, 0.2, t * 0.5);
  ctx.fillStyle = mix(c.waste, c.bgSurface, 0.25);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.4 + i / 4) % 1;
    ctx.globalAlpha = 0.7 * (1 - u) * k;
    ellipse(ctx, x + (i - 1.5) * 15, y - 8 - u * 46, 5 * k + 1, 5 * k + 1);
    ctx.fillStyle = c.labelMuted;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** A standing flame on the Hill, with its heat trail while it slides. */
export function drawHillFlame(ctx, c, x, y, t, k = 1) {
  ctx.save();
  ctx.globalAlpha = 0.5 * k;
  ellipse(ctx, x, y + 4, 26, 10);
  ctx.fillStyle = alpha(c.flame, 0.35);
  ctx.fill();
  ctx.restore();
  drawFlame(ctx, c, x, y - 12, 1.7 * k, t);
}

/** An empty dashed pad to drop a thing onto. */
export function drawPad(ctx, c, x, y, w, h, o = {}) {
  rr(ctx, x - w / 2, y - h, w, h, 10);
  ctx.fillStyle = mix(c.bgSurface, o.tint ?? c.accent, 0.22);
  ctx.fill();
  ctx.save();
  ctx.setLineDash(o.dash ?? [8, 7]);
  ctx.strokeStyle = o.line ?? c.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}
