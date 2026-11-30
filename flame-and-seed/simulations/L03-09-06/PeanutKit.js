/**
 * PeanutKit - L03-09-06 ("Ledger duel III"): Ajji's two peanuts. One is stuck on
 * a pin and burned under a steel cup of water with a thermometer in it; the
 * other is eaten by Kabir and followed through a day. Shared by PeanutScene.
 * Not a scene: no class here extends a simulation.
 *
 * The model (the scene's own numbers, consistent with one another):
 *
 *   peanut        1.0 g, modelled as 0.35 g fat + 0.65 g sugar. A real peanut is
 *                 about half fat, a quarter protein, the rest carbohydrate, and
 *                 hardly any of it sugar, so the split is a declared cartoon.
 *                 Only carbon, hydrogen and oxygen are counted, and a chip on the
 *                 burn beat says so.
 *   energy        24.0 kJ  (0.35 g fat at 37 kJ/g + 0.65 g sugar at 17 kJ/g)
 *   oxygen in     1.7 g, drawn in from the air
 *   carbon dioxide 1.9 g out;  water 0.8 g out
 *   ledger        1.0 g peanut + 1.7 g oxygen = 1.9 g carbon dioxide + 0.8 g water
 *   water bath    1.0 kg at 20.0 C. The 24.0 kJ is what the peanut gave off; if all
 *                 of it reached the bath it would show as +5.7 C, so 25.7 C. A real
 *                 cup catches a fraction, and a chip on the burn beat says so.
 *   body split    the same 24.0 kJ with a fifth caught as work: 5.0 kJ work,
 *                 19.0 kJ heat from the body. The flame catches none.
 *
 * Timings, said out loud on chips: a minute of flame in BURN_S, a whole day in
 * DAY_S. Colours: theme tokens only.
 *
 *   drawPeanut, drawAsh          the peanut, with a face, and what is left of it
 *   drawStand, drawCup, drawThermometer, drawPin, drawTube, tubePoint
 *   drawJar, drawJug, drawDayDial, drawSplit
 *   drawRows, drawLedgerColumn, drawTick, drawCross
 *   BurnRig, DayRig              the two models: reset(), start(), step(d), draw()
 */
import {
  alpha, mix, lighten, darken, rr, stadium, ellipse, blob, font, pill, popAt,
  drawFlame, drawCard, drawStink, leader, mulberry32,
} from '../shared/StoryKit.js';

// -- The numbers ----------------------------------------------------------------

export const PEANUT_G = 1.0;
export const FAT_G = 0.35;
export const SUGAR_G = 0.65;
export const ENERGY_KJ = 24.0;
export const O2_IN_G = 1.7;
export const CO2_G = 1.9;
export const H2O_G = 0.8;
export const BATH_KG = 1.0;
export const CP_KJ = 4.18;              // kJ per kg per K
export const T_START = 20.0;
export const T_END = T_START + ENERGY_KJ / (BATH_KG * CP_KJ);   // 25.7
export const BODY_WORK_KJ = 5.0;
export const BODY_HEAT_KJ = ENERGY_KJ - BODY_WORK_KJ;            // 19.0
export const FLAME_WORK_KJ = 0.0;

export const IGNITE_S = 0.8;
export const BURN_S = 7.0;              // a minute of flame, in 7 s
export const OUT_S = 1.0;
export const BITE_S = 1.2;
export const DAY_S = 10.0;              // a whole day, in 10 s

export const BENCH_Y = 428;

/** Where everything stands, in the 680 x 520 design space. */
export const LAY = {
  stand: { x: 100, y0: 92, y1: 420 },
  cup: { x: 128, y: 150, w: 110, h: 88 },
  thermo: { x: 212, y: 88, h: 92 },
  pin: { y: 306, x0: 82, x1: 216 },
  nut: { x: 150, y: 306, s: 26 },
  jar: { x: 292, y: 292, w: 88, h: 132 },
  record: { x: 404, y: 56, w: 252, rowH: 30 },
  clock: { x: 300, y: 152, r: 54 },
  jug: { x: 210, y: 344, w: 64, h: 80 },
  kabir: { x: 120, y: 424, s: 0.85 },
  hand: { x: 188, y: 400 },
  mouth: { x: 126, y: 392 },
  bar: { x: 404, y: 316, w: 250, h: 30 },
  table: { aw: 306, ax: 24, bx: 350 },
};

/** The record cards: each row is written when the run that makes it lands. */
export const BURN_ROWS = [
  { key: 'fuel', label: 'fuel', value: 'mostly fat, protein' },
  { key: 'bath', label: 'the water', value: '1.0 kg' },
  { key: 'heat', label: 'heat released', value: '24.0 kJ' },
  { key: 'oxy', label: 'oxygen in', value: '1.7 g' },
  { key: 'co2', label: 'carbon dioxide out', value: '1.9 g' },
  { key: 'h2o', label: 'water out', value: '0.8 g' },
  { key: 'temp', label: 'thermometer', value: '20.0 \u2192 25.7 C' },
];
export const DAY_ROWS = [
  { key: 'co2', label: 'carbon dioxide out', value: '1.9 g' },
  { key: 'h2o', label: 'water out', value: '0.8 g' },
  { key: 'energy', label: 'energy released', value: '24.0 kJ' },
  { key: 'heat', label: 'body heat', value: '19.0 kJ' },
  { key: 'work', label: 'work done', value: '5.0 kJ' },
];

/** The Ledger table on beat 3: the two runs, row for row. same: draw a tick. */
export const TABLE_ROWS = [
  { label: 'oxygen in', a: '1.7 g', b: '1.7 g', same: true },
  { label: 'carbon dioxide out', a: '1.9 g', b: '1.9 g', same: true },
  { label: 'water out', a: '0.8 g', b: '0.8 g', same: true },
  { label: 'energy released', a: '24.0 kJ', b: '24.0 kJ', same: true },
  { label: 'of it: work', a: '0 kJ', b: '5.0 kJ', same: false },
  { label: 'of it: heat', a: '24.0 kJ', b: '19.0 kJ', same: false },
];

// -- The peanut ------------------------------------------------------------------

/**
 * A peanut: one silhouette, one cushion shade, one outline, a waist crease, a
 * highlight, and a face. o: { burn 0..1 (the shell chars and shrinks), gone,
 * tilt }.
 */
function peanutPath(ctx, x, y, s, k) {
  const w = 0.42 * s * k, h = 0.35 * s * k, g = 0.23 * s * k;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.bezierCurveTo(x + g * 0.95, y - h * 1.12, x + g + w, y - h * 0.9, x + g + w, y);
  ctx.bezierCurveTo(x + g + w, y + h * 0.9, x + g * 0.95, y + h * 1.12, x, y + h);
  ctx.bezierCurveTo(x - g * 0.95, y + h * 1.12, x - g - w, y + h * 0.9, x - g - w, y);
  ctx.bezierCurveTo(x - g - w, y - h * 0.9, x - g * 0.95, y - h * 1.12, x, y - h);
  ctx.closePath();
}

export function drawPeanut(ctx, c, x, y, s, o = {}) {
  const burn = o.burn ?? 0;
  const k = 1 - 0.24 * burn;
  const shell = mix(c.s2, darken(c.waste, 0.25), 0.06 + 0.42 * burn);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.tilt ?? 0);
  peanutPath(ctx, 0, 0.05 * s, s, k);
  ctx.fillStyle = darken(shell, 0.5);
  ctx.fill();
  peanutPath(ctx, 0, 0, s, k);
  ctx.fillStyle = shell;
  ctx.fill();
  ctx.strokeStyle = darken(shell, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  // the waist crease, and two faint shell marks per lobe
  ctx.strokeStyle = darken(shell, 0.32);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-0.14 * s, 0.02 * s);
  ctx.lineTo(0.14 * s, 0.02 * s);
  ctx.stroke();
  ctx.strokeStyle = alpha(darken(shell, 0.22), 0.7);
  ctx.beginPath();
  ctx.arc(-0.62 * s, -0.1 * s, 0.16 * s, -2.4, 0.6);
  ctx.moveTo(0.44 * s, 0.1 * s);
  ctx.arc(0.68 * s, 0.06 * s, 0.15 * s, 2.6, 5.6);
  ctx.stroke();
  // the highlight, as an arc down the top left
  ctx.strokeStyle = alpha(lighten(shell, 0.5), 0.6);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-0.02 * s, 0, 0.8 * s, Math.PI * 1.18, Math.PI * 1.46);
  ctx.stroke();
  if (!o.gone) {
    const eye = (ex) => {
      if (burn > 0.35) {                       // squinting as it burns
        ctx.strokeStyle = darken(shell, 0.78);
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - 0.07 * s, -0.12 * s);
        ctx.lineTo(ex + 0.06 * s, -0.04 * s);
        ctx.moveTo(ex + 0.06 * s, -0.12 * s);
        ctx.lineTo(ex - 0.07 * s, -0.04 * s);
        ctx.stroke();
        return;
      }
      ellipse(ctx, ex, -0.07 * s, 0.075 * s, 0.095 * s);
      ctx.fillStyle = darken(shell, 0.82);
      ctx.fill();
      ellipse(ctx, ex + 0.03 * s, -0.1 * s, 0.028 * s, 0.03 * s);
      ctx.fillStyle = lighten(shell, 0.9);
      ctx.fill();
    };
    eye(-0.19 * s);
    eye(0.19 * s);
    ctx.strokeStyle = darken(shell, 0.75);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (burn > 0.35) ctx.ellipse(0, 0.19 * s, 0.12 * s, 0.1 * s, 0, 0, Math.PI * 2);
    else ctx.arc(0, 0.08 * s, 0.12 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

/** What is left of the peanut: a scorch mark under a wisp of smoke. */
export function drawAsh(ctx, c, x, y, s, t) {
  ctx.save();
  ellipse(ctx, x, y + 0.2 * s, 0.5 * s, 0.18 * s, 0);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  blob(ctx, x, y + 0.12 * s, 0.44 * s, 0.15 * s, 6, 0.18, t * 1.4);
  ctx.fillStyle = mix(c.bgSurface, c.waste, 0.5);
  ctx.fill();
  ctx.restore();
  drawStink(ctx, x, y - 0.06 * s, t, c.waste, 0.55);
}

// -- Apparatus -------------------------------------------------------------------

/** The ring stand: a base on the bench, an upright, a lit edge down it. */
export function drawStand(ctx, c, st) {
  rr(ctx, st.x - 58, st.y1 - 4, 116, 16, 7);
  ctx.fillStyle = darken(c.raised, 0.4);
  ctx.fill();
  rr(ctx, st.x - 58, st.y1 - 8, 116, 16, 7);
  ctx.fillStyle = c.raised;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, st.x - 5, st.y0, 10, st.y1 - st.y0 - 6, 5);
  ctx.fillStyle = mix(c.raised, c.bgDeep, 0.3);
  ctx.fill();
  ctx.stroke();
  rr(ctx, st.x - 3, st.y0, 3, st.y1 - st.y0 - 6, 2);
  ctx.fillStyle = lighten(c.raised, 0.3);
  ctx.fill();
}

/** The steel cup: flat fill, a cushion, a rim, a handle, water with a level. */
export function drawCup(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const body = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x - 4, y + dy);
    ctx.lineTo(x + w + 4, y + dy);
    ctx.lineTo(x + w - 8, y + h + dy);
    ctx.lineTo(x + 8, y + h + dy);
    ctx.closePath();
  };
  body(5);
  ctx.fillStyle = darken(c.raised, 0.45);
  ctx.fill();
  body(0);
  ctx.fillStyle = mix(c.raised, c.label, 0.3);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  const top = y + 11;
  const level = top + (h - 24) * (1 - (o.water ?? 0.86));
  ctx.save();
  body(0);
  ctx.clip();
  rr(ctx, x - 6, level, w + 12, y + h + 6, 0);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.4);
  ctx.fill();
  ctx.beginPath();
  const wob = o.wobble ?? 0;
  for (let i = 0; i <= 8; i++) {
    const px = x + (w * i) / 8;
    const py = level + (wob ? 2.4 * Math.sin(i * 1.7 + (o.t ?? 0) * 3) * wob : 0);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.3);
  ctx.fill();
  ctx.restore();
  rr(ctx, x - 9, y - 2, w + 18, 12, 6);
  ctx.fillStyle = darken(c.raised, 0.3);
  ctx.fill();
  rr(ctx, x - 9, y - 5, w + 18, 12, 6);
  ctx.fillStyle = mix(c.raised, c.label, 0.28);
  ctx.fill();
  // a highlight down the left of the steel, and a rivet
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 14);
  ctx.lineTo(x + 12, y + h - 10);
  ctx.strokeStyle = alpha(lighten(c.raised, 0.45), 0.7);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w - 12, y - 26, 4, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.raised, 0.25);
  ctx.fill();
}

/** A thermometer standing in the cup: bulb, column, scale. */
export function drawThermometer(ctx, c, th, frac, o = {}) {
  const { x, y, h } = th;
  rr(ctx, x - 7, y, 14, h - 12, 7);
  ctx.fillStyle = darken(c.raised, 0.35);
  ctx.fill();
  rr(ctx, x - 7, y, 14, h - 12, 7);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.8);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y + h - 6, 13, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.raised, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + h - 6, 10, 0, Math.PI * 2);
  ctx.fillStyle = o.col ?? c.bad;
  ctx.fill();
  const colH = 4 + (h - 34) * Math.max(0.02, Math.min(1, frac));
  rr(ctx, x - 3, y + h - 14 - colH, 6, colH + 8, 3);
  ctx.fillStyle = o.col ?? c.bad;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const ty = y + 8 + ((h - 34) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(x + 4, ty);
    ctx.lineTo(x + 9, ty);
    ctx.stroke();
  }
}

/** The steel pin the peanut is stuck on. */
export function drawPin(ctx, c, p) {
  ctx.beginPath();
  ctx.moveTo(p.x0, p.y + 3);
  ctx.lineTo(p.x1, p.y + 3);
  ctx.strokeStyle = darken(c.raised, 0.4);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x0, p.y);
  ctx.lineTo(p.x1, p.y);
  ctx.strokeStyle = lighten(c.raised, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, p.x0 + 6, p.y - 8, 14, 16, 4);
  ctx.fillStyle = c.raised;
  ctx.fill();
}

// -- Collectors -------------------------------------------------------------------

/** A wide-mouth glass jar: a flat fill, a cushion, a lip, two levels inside. */
export function drawJar(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const lip = 10;
  rr(ctx, x + 4, y + 6, w, h, 9);
  ctx.fillStyle = darken(c.glass, 0.55);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.18);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  const wh = h * 0.14 * Math.max(0, Math.min(1, o.h2o ?? 0));
  if (wh > 1) {
    rr(ctx, x + 3, y + h - 3 - wh, w - 6, wh + 2, 4);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.45);
    ctx.fill();
  }
  const co2h = h * 0.6 * Math.max(0, Math.min(1, o.co2 ?? 0));
  if (co2h > 1) {
    rr(ctx, x + 3, y + h - 3 - wh - co2h, w - 6, co2h, 7);
    ctx.fillStyle = mix(c.bgSurface, c.s2, 0.4);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 12);
  ctx.lineTo(x + 8, y + h - 16);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.8);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  rr(ctx, x - lip, y - 7, w + lip * 2, 12, 6);
  ctx.fillStyle = darken(c.raised, 0.3);
  ctx.fill();
  rr(ctx, x - lip, y - 10, w + lip * 2, 12, 6);
  ctx.fillStyle = mix(c.raised, c.label, 0.15);
  ctx.fill();
}

/** A small jug for the water that leaves the body. */
export function drawJug(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const body = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x, y + dy + 10);
    ctx.quadraticCurveTo(x, y + dy, x + 12, y + dy);
    ctx.lineTo(x + w - 12, y + dy);
    ctx.quadraticCurveTo(x + w, y + dy, x + w, y + dy + 10);
    ctx.lineTo(x + w - 7, y + dy + h);
    ctx.lineTo(x + 7, y + dy + h);
    ctx.closePath();
  };
  body(5);
  ctx.fillStyle = darken(c.raised, 0.45);
  ctx.fill();
  body(0);
  ctx.fillStyle = mix(c.raised, c.label, 0.26);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  const f = Math.max(0, Math.min(1, o.fill ?? 0));
  if (f > 0.02) {
    ctx.save();
    body(0);
    ctx.clip();
    rr(ctx, x, y + h - 4 - (h - 14) * f, w, h, 0);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.42);
    ctx.fill();
    ctx.restore();
  }
}

/** The delivery tube from the cup's rim down to the collector, entering the
 *  jar from the right so the labels on the jar's left stay clear. */
export const TUBE_PATH = [[240, 154], [302, 186], [354, 232], [388, 284]];
export function drawTube(ctx, c) {
  ctx.beginPath();
  ctx.moveTo(TUBE_PATH[0][0], TUBE_PATH[0][1]);
  for (let i = 1; i < TUBE_PATH.length; i++) {
    const [ax, ay] = TUBE_PATH[i - 1];
    const [bx, by] = TUBE_PATH[i];
    ctx.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
  }
  const end = TUBE_PATH[TUBE_PATH.length - 1];
  ctx.lineTo(end[0], end[1]);
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(c.raised, 0.35);
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = mix(c.raised, c.labelMuted, 0.1);
  ctx.lineWidth = 4;
  ctx.stroke();
}
/** A point at u along the delivery tube, for the gas dots. */
export function tubePoint(u) {
  const n = TUBE_PATH.length - 1;
  const f = Math.max(0, Math.min(1, u)) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const k = f - i;
  const a = TUBE_PATH[i], b = TUBE_PATH[i + 1];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

// -- The day dial ------------------------------------------------------------------

/** A wall clock with a hand sweeping the 24 hours; u 0..1 is the day. */
export function drawDayDial(ctx, c, cx, cy, r, u) {
  ctx.beginPath();
  ctx.arc(cx, cy + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.raised, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.raised, c.label, 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.accent, 0.12);
  ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const long = i % 3 === 0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
    ctx.lineTo(cx + Math.cos(a) * (r - (long ? 21 : 17)), cy + Math.sin(a) * (r - (long ? 21 : 17)));
    ctx.strokeStyle = long ? c.labelMuted : alpha(c.labelMuted, 0.55);
    ctx.lineWidth = long ? 3 : 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  const sa = u * Math.PI * 2 - Math.PI / 2;
  const sx = cx + Math.cos(sa) * (r - 26);
  const sy = cy + Math.sin(sa) * (r - 26);
  const night = Math.sin(sa) > 0.05;
  if (night) {
    ctx.beginPath();
    ctx.arc(sx + 5, sy - 4, 9, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.s5, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fillStyle = c.s5;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(sx, sy, 19, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.16);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy, 12, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sa) * (r - 32), cy + Math.sin(sa) * (r - 32));
  ctx.strokeStyle = c.label;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = c.label;
  ctx.fill();
  // the hook it hangs on
  ctx.beginPath();
  ctx.moveTo(cx, cy - r - 10);
  ctx.lineTo(cx, cy - r);
  ctx.strokeStyle = alpha(c.raised, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
}

// -- Cards, bars, tables -------------------------------------------------------------

/**
 * A record card: title, then label / value rows with hairline separators.
 * o.minRows keeps the card the same height while the rows arrive, and o.empty
 * is the state shown until the first one.
 */
export function drawRows(ctx, c, box, title, rows, o = {}) {
  const { x, y, w } = box;
  const rowH = o.rowH ?? 30;
  const h = 42 + Math.max(rows.length, o.minRows ?? 0) * rowH;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, title, x + 12, y + 17, { bg: o.titleBg ?? c.labelMuted, size: 14, align: 'left' });
  ctx.textBaseline = 'middle';
  rows.forEach((r, i) => {
    const ry = y + 48 + i * rowH;
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(r.label, x + 14, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 15);
    ctx.fillText(r.value, x + w - 14, ry);
    ctx.textAlign = 'left';
    if (i < rows.length - 1) {
      ctx.beginPath();
      ctx.moveTo(x + 14, ry + rowH / 2 - 1);
      ctx.lineTo(x + w - 14, ry + rowH / 2 - 1);
      ctx.strokeStyle = alpha(c.stroke, 0.4);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
  if (!rows.length && o.empty) {
    ctx.textAlign = 'center';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.fillText(o.empty, x + w / 2, y + h / 2 + 6);
    ctx.textAlign = 'left';
  }
  return h;
}

/** The energy bar: the body's fall, the fifth of it caught as work. */
export function drawSplit(ctx, c, bar, workFrac) {
  rr(ctx, bar.x, bar.y + 4, bar.w, bar.h, bar.h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, bar.x, bar.y, bar.w, bar.h, bar.h / 2);
  ctx.fillStyle = c.raised;
  ctx.fill();
  const w = Math.max(0, Math.min(1, workFrac)) * (bar.w - 4);
  if (w > 1) {
    ctx.save();
    rr(ctx, bar.x, bar.y, bar.w, bar.h, bar.h / 2);
    ctx.clip();
    stadium(ctx, bar.x + 2, bar.y + 2, bar.w - 4, bar.h - 4);
    ctx.fillStyle = mix(c.bgSurface, c.flame, 0.5);
    ctx.fill();
    stadium(ctx, bar.x + 2, bar.y + 2, w, bar.h - 4);
    ctx.fillStyle = c.good;
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  rr(ctx, bar.x, bar.y, bar.w, bar.h, bar.h / 2);
  ctx.stroke();
}

/** A tick and a cross, drawn as strokes (the font has no reliable glyphs). */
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

/** The side-by-side columns on beat 3: geometry the scene also needs. */
export const SIDE = {
  headH: 40,          // the title / tag strip
  plateH: 96,         // the vignette plate
  plateGap: 18,       // plate to first row
  rowH: 32,
  footH: 14,          // below the last row
};
export const SIDE_H = SIDE.headH + SIDE.plateH + SIDE.plateGap + TABLE_ROWS.length * SIDE.rowH + SIDE.footH;
/** The y of row i's centre inside a column box. */
export function sideRowY(box, i) {
  return box.y + SIDE.headH + SIDE.plateH + SIDE.plateGap + i * SIDE.rowH;
}

/**
 * One column of the side-by-side: a vignette plate, the run's name, and the six
 * numbers, each with a tick where the two runs agree and a cross where they do
 * not. o: { title, titleBg, tag, tagBg, values, known, age, revealAt, revealStep,
 * vignette }. Row i pops at revealAt + i * revealStep; known:false draws '?'.
 */
export function drawLedgerColumn(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const step = o.revealStep ?? 0.3;
  const at = o.revealAt ?? 0.6;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title, x + 14, y + 19, { bg: o.titleBg, size: 15, align: 'left' });
  pill(ctx, c, o.tag, x + w - 14, y + 19, { bg: o.tagBg ?? c.accent, size: 13, align: 'right' });
  const vy = y + SIDE.headH, vh = SIDE.plateH;
  rr(ctx, x + 16, vy, w - 32, vh, 9);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.5);
  ctx.fill();
  o.vignette?.(ctx, c, { x: x + 16, y: vy, w: w - 32, h: vh });
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  TABLE_ROWS.forEach((r, i) => {
    const p = popAt(o.age ?? 1, at + i * step);
    if (!p) return;
    const ry = sideRowY(box, i);
    ctx.globalAlpha = p.alpha;
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(r.label, x + 18, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = o.known === false ? c.labelMuted : c.label;
    ctx.font = font(c, 800, 16);
    ctx.fillText(o.known === false ? '?' : o.values[i], x + w - 42, ry);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(x + w - 24, ry);
    ctx.scale(p.scale, p.scale);
    if (r.same) drawTick(ctx, 0, 0, 8, c.good);
    else drawCross(ctx, 0, 0, 7, c.warning, 3.5);
    ctx.restore();
    if (i < TABLE_ROWS.length - 1) {
      ctx.beginPath();
      ctx.moveTo(x + 18, ry + SIDE.rowH / 2 - 1);
      ctx.lineTo(x + w - 18, ry + SIDE.rowH / 2 - 1);
      ctx.strokeStyle = alpha(c.stroke, 0.4);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
  return h;
}

// -- The two models -------------------------------------------------------------------

/**
 * The burn: a match, then a minute of flame, then the cup settling. step(d)
 * returns the name of the phase that just ended, or ''.
 */
export class BurnRig {
  constructor() { this.reset(); }

  reset() {
    this.phase = 'idle';
    this.t = 0;
    this.rand = mulberry32(11);
    this.peanut = PEANUT_G;
    this.tempC = T_START;
    this.heatKJ = 0;
    this.co2 = 0;
    this.h2o = 0;
    this.oxy = 0;
    this.oxyPuffs = [];
    this.gasPuffs = [];
    this.done = false;
    this.gone = 0;
    return this;
  }

  start() { this.reset(); this.phase = 'ignite'; this.t = 0; return this; }

  get busy() { return this.phase === 'ignite' || this.phase === 'burn' || this.phase === 'out'; }
  get burnFrac() { return Math.max(0, Math.min(1, (PEANUT_G - this.peanut) / PEANUT_G)); }
  get co2Frac() { return this.co2 / CO2_G; }
  get h2oFrac() { return this.h2o / H2O_G; }
  get waterRise() { return 0.88; }

  step(d) {
    if (this.phase === 'idle' || this.phase === 'done') return '';
    this.t += d;
    if (this.phase === 'ignite') {
      if (this.t >= IGNITE_S) { this.phase = 'burn'; this.t = 0; return 'ignite'; }
      return '';
    }
    if (this.phase === 'burn') {
      const u = Math.min(1, this.t / (BURN_S - IGNITE_S - OUT_S));
      this.peanut = PEANUT_G * (1 - u);
      this.heatKJ = ENERGY_KJ * u;
      this.tempC = T_START + (T_END - T_START) * u;
      this.oxy = O2_IN_G * u;
      this.co2 = CO2_G * u;
      this.h2o = H2O_G * u;
      this._emit(d);
      if (u >= 1) { this.phase = 'out'; this.t = 0; return 'burn'; }
      return '';
    }
    this.gone = Math.min(1, this.t / OUT_S);
    if (this.t >= OUT_S) {
      this.phase = 'done';
      this.peanut = 0;
      this.gone = 1;
      this._clear();
      return 'out';
    }
    return '';
  }

  _emit(d) {
    if (this.rand() < d * 10) {
      this.oxyPuffs.push({ x: 112 + this.rand() * 108, y: 272, vy: 18 + this.rand() * 14, life: 0, max: 1.1 });
    }
    if (this.rand() < d * 8) {
      this.gasPuffs.push({ u: 0, drop: this.rand() < 0.35, life: 0, max: 1.9 });
    }
    for (const p of this.oxyPuffs) { p.life += d; p.y += p.vy * d; }
    this.oxyPuffs = this.oxyPuffs.filter((p) => p.life < p.max && p.y < 300);
    for (const p of this.gasPuffs) { p.life += d; p.u += d * 0.62; }
    this.gasPuffs = this.gasPuffs.filter((p) => p.life < p.max);
  }

  _clear() { this.oxyPuffs.length = 0; this.gasPuffs.length = 0; }

  draw(ctx, c, t) {
    const L = LAY, n = L.nut;
    const burning = this.phase === 'burn';
    drawCup(ctx, c, L.cup, { water: this.waterRise, t, wobble: burning ? 1 : 0.25 });
    drawThermometer(ctx, c, L.thermo, (this.tempC - T_START) / (T_END - T_START), { col: c.bad });
    drawPin(ctx, c, L.pin);
    if (this.phase === 'ignite') drawFlame(ctx, c, n.x - 34, n.y + 16, 0.5, t * 2);
    if (burning) drawFlame(ctx, c, n.x, n.y + 32, 0.95 + 0.1 * Math.sin(t * 9), t);
    if (this.gone < 1) drawPeanut(ctx, c, n.x, n.y, n.s, { burn: this.burnFrac, tilt: 0.05 });
    else drawAsh(ctx, c, n.x, n.y + 4, n.s, t);
    for (const p of this.oxyPuffs) {
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(p.life * 6) * 3, p.y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s7, 0.85 * (1 - p.life / p.max));
      ctx.fill();
    }
    drawTube(ctx, c);
    // vapour off the burning peanut
    if (burning) drawStink(ctx, n.x - 12, n.y - 8, t, alpha(c.waste, 1), 0.4);
    for (const p of this.gasPuffs) {
      const [tx, ty] = tubePoint(p.u);
      ctx.beginPath();
      ctx.arc(tx, ty, p.drop ? 3.6 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = alpha(p.drop ? c.water : c.s2, 0.92 * (1 - p.life / p.max));
      ctx.fill();
    }
    drawJar(ctx, c, L.jar, { co2: this.co2Frac, h2o: this.h2oFrac });
  }
}

/**
 * The day: Kabir eats the peanut, then 24 hours go by in DAY_S. Breath goes to
 * the jar, water to the jug, and the split bar fills as he lives on the fall.
 */
export class DayRig {
  constructor() { this.reset(); }

  reset() {
    this.phase = 'idle';
    this.t = 0;
    this.rand = mulberry32(23);
    this.dayU = 0;
    this.co2 = 0;
    this.h2o = 0;
    this.energy = 0;
    this.work = 0;
    this.heat = 0;
    this.eaten = 0;
    this.puffs = [];
    this.drops = [];
    this.done = false;
    return this;
  }

  start() { this.reset(); this.phase = 'bite'; this.t = 0; return this; }

  get busy() { return this.phase === 'bite' || this.phase === 'day'; }
  get co2Frac() { return this.co2 / CO2_G; }
  get h2oFrac() { return this.h2o / H2O_G; }
  get workFrac() { return this.work / ENERGY_KJ; }

  step(d) {
    if (this.phase === 'idle' || this.phase === 'done') return '';
    this.t += d;
    if (this.phase === 'bite') {
      this.eaten = Math.min(1, this.t / BITE_S);
      if (this.t >= BITE_S) { this.phase = 'day'; this.t = 0; this.eaten = 1; return 'bite'; }
      return '';
    }
    this.dayU = Math.min(1, this.t / (DAY_S - BITE_S));
    this.energy = ENERGY_KJ * this.dayU;
    this.work = BODY_WORK_KJ * this.dayU;
    this.heat = BODY_HEAT_KJ * this.dayU;
    this.co2 = CO2_G * this.dayU;
    this.h2o = H2O_G * this.dayU;
    this._emit(d);
    if (this.dayU >= 1) {
      this.phase = 'done';
      this.energy = ENERGY_KJ;
      this.work = BODY_WORK_KJ;
      this.heat = BODY_HEAT_KJ;
      this.co2 = CO2_G;
      this.h2o = H2O_G;
      this._clear();
      return 'day';
    }
    return '';
  }

  _emit(d) {
    if (this.rand() < d * 5) this.puffs.push({ u: 0, life: 0, max: 2.0, r: 7 + this.rand() * 6 });
    if (this.rand() < d * 2.2) this.drops.push({ x: 206 + this.rand() * 44, y: 336, vy: 18, life: 0, max: 1.4 });
    for (const p of this.puffs) { p.life += d; p.u += d * 0.5; }
    this.puffs = this.puffs.filter((p) => p.life < p.max);
    for (const p of this.drops) { p.life += d; p.vy += 64 * d; p.y += p.vy * d; }
    this.drops = this.drops.filter((p) => p.life < p.max && p.y < 420);
  }

  _clear() { this.puffs.length = 0; this.drops.length = 0; }

  /** Where a puff of breath is, u 0..1 from Kabir's mouth to the jar mouth. */
  puffAt(u) {
    const k = Math.max(0, Math.min(1, u));
    const e = k * k * (3 - 2 * k);
    const [jx, jy] = [LAY.jar.x + LAY.jar.w / 2, LAY.jar.y - 6];
    return [LAY.kabir.x + 42 + (jx - LAY.kabir.x - 42) * e, LAY.kabir.y - 44 + (jy - (LAY.kabir.y - 44)) * e];
  }

  draw(ctx, c, t) {
    const L = LAY;
    drawDayDial(ctx, c, L.clock.x, L.clock.y, L.clock.r, this.dayU);
    drawJar(ctx, c, L.jar, { co2: this.co2Frac, h2o: 0 });
    drawJug(ctx, c, L.jug, { fill: this.h2oFrac });
    for (const p of this.puffs) {
      const [px, py] = this.puffAt(p.u);
      const a = 1 - p.life / p.max;
      const r = p.r * (1 + 0.5 * p.u);
      blob(ctx, px, py + 3, r, r, 6, 0.2, p.life * 3);
      ctx.fillStyle = alpha(darken(c.s2, 0.4), 0.5 * a);
      ctx.fill();
      blob(ctx, px, py, r, r, 6, 0.2, p.life * 3);
      ctx.fillStyle = alpha(c.s2, 0.6 * a);
      ctx.fill();
    }
    for (const p of this.drops) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 3.2, 4.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.water, 0.9);
      ctx.fill();
    }
  }
}
