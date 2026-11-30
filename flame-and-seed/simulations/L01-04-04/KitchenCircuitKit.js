/**
 * KitchenCircuitKit - the kitchen circuit of L01-04-04, shared by the three
 * KitchenCircuitScene presets (sabotage, sabotage-results, charged-sugar).
 * Not a scene: no class here extends StoryScene.
 *
 *   RIG      the full layout: battery on a wall shelf, plug, beaker on the
 *            bench, two pencil leads, LED, and a jar of the solid
 *   RIG_T    the compact layout of the what-if: the rig left, a cup of tea right
 *   Circuit  the model: which parts are present, what is dissolved, and the
 *            eased LED brightness. advance(d) returns the name of the trial
 *            that just ended; busy says when something still matters.
 *   drawBench, drawBattery, drawWires, drawPlug, drawPencil, drawBeaker, drawLed,
 *   drawJar, drawCup, drawTaste, drawTrial, drawStream, drawMeter, drawResults,
 *   partHit, ledRead
 *
 * The ion dots and the sugar blobs are drawn from the scene clock, never
 * stored, so the come-to-rest freeze probe only ever sees the model.
 */
import {
  W, H, pill, rr, ellipse, blob, mix, darken, lighten, alpha, mulberry32, outBack, sparkle,
  drawShelf,
} from '../shared/StoryKit.js';

/** One trial (a part pulled, a fix tried) in seconds. */
export const RUN_S = 1.5;

/** The three things a learner can say will happen to the LED, in order. */
export const READS = ['dark', 'faint', 'bright'];

/** Fixed, seeded phases for the drifting dots: same picture every time. */
const PH = (() => {
  const r = mulberry32(4071);
  const a = [];
  for (let i = 0; i < 48; i++) a.push({ u: r(), v: r(), sp: 0.5 + r() * 0.85, ph: r() * 6.283 });
  return a;
})();

/** The seeded phase of drifting particle i, so every scene drifts alike. */
export function phase(i) { return PH[((i % PH.length) + PH.length) % PH.length]; }

/** Sugar saturates: past 1 the extra solid lies at the bottom. */
export const SLUDGE_AT = 1;

// -- Layouts ---------------------------------------------------------------------

/** The full rig. Every number is a drawing coordinate in the 680x520 space. */
export const RIG = {
  compact: false,
  benchY: 396,
  shelf: { x0: 74, x1: 218, y: 200 },
  battery: { x: 96, y: 136, w: 100, h: 60, cy: 166 },
  clipL: [96, 166],
  clipR: [196, 166],
  plug: { x: 214, y: 151, w: 54, h: 30, cy: 166 },
  beaker: { x: 262, y: 244, w: 176, h: 152, wTop: 30, wPad: 9 },
  elec: [318, 382],
  elecTop: 234,
  elecBot: 368,
  led: { x: 500, yTop: 146, base: 190, legY: 214, lx: 484, rx: 516 },
  rightX: 596,
  topY: 108,
  topX: 120,
  jar: { x: 44, y: 300, w: 92, h: 96 },
  stream: { x0: 90, y0: 300, x1: 300, y1: 280, cx: 196, cy: 246 },
  labelY: 430,
  hintY: 56,
  rowY: [478, 504],
};

/** The what-if layout: the rig on the left, a cup of tea on the right. */
export const RIG_T = {
  compact: true,
  benchY: 396,
  shelf: { x0: 24, x1: 156, y: 238 },
  battery: { x: 44, y: 180, w: 88, h: 54, cy: 207 },
  clipL: [44, 207],
  clipR: [132, 207],
  plug: null,
  beaker: { x: 150, y: 256, w: 150, h: 140, wTop: 28, wPad: 8 },
  elec: [196, 254],
  elecTop: 246,
  elecBot: 358,
  led: { x: 356, yTop: 168, base: 210, legY: 234, lx: 340, rx: 372 },
  rightX: 410,
  topY: 120,
  topX: 74,
  jar: null,
  stream: null,
  cup: { x: 496, y: 300, w: 118, h: 96 },
  tongue: { x: 556, y: 236 },
  labelY: 430,
  hintY: 56,
  rowY: [478, 504],
};

const waterBox = (lay) => {
  const b = lay.beaker;
  return { x: b.x + b.wPad, y: b.y + b.wTop, w: b.w - 2 * b.wPad, h: b.h - b.wTop - 8 };
};

// -- Scenery ---------------------------------------------------------------------

export function drawBench(ctx, c, lay) {
  drawShelf(ctx, c, 20, 660, lay.benchY);
  if (lay.shelf) drawShelf(ctx, c, lay.shelf.x0, lay.shelf.x1, lay.shelf.y);
}

/** The battery block with its two side clips. o: { on, lift } - lift 0..1 lifts it off. */
export function drawBattery(ctx, c, lay, o = {}) {
  const b = lay.battery;
  const dy = -(o.lift || 0) * 20;
  const body = o.on === false ? mix(c.bgSurface, c.labelMuted, 0.3) : mix(c.s8, c.bgSurface, 0.22);
  const x = b.x, y = b.y + dy, w = b.w, h = b.h;
  ctx.save();
  ctx.globalAlpha *= o.on === false ? 0.75 : 1;
  rr(ctx, x + 2, y + 5, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = body;
  ctx.fill();
  // A printed label and a pole stripe, so it reads as a battery and not a box.
  rr(ctx, x + 11, y + 11, w - 22, 20, 5);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.3);
  ctx.fill();
  for (const [ly, lwid] of [[y + 17, w - 46], [y + 24, w - 60]]) {
    rr(ctx, x + 18, ly, lwid, 3, 2);
    ctx.fillStyle = alpha(lighten(body, 0.55), 0.65);
    ctx.fill();
  }
  rr(ctx, x + 12, y + 36, w - 24, 7, 3);
  ctx.fillStyle = mix(c.bgDeep, c.s8, 0.4);
  ctx.fill();
  rr(ctx, x + 22, y + h - 16, w - 44, 7, 3);
  ctx.fillStyle = alpha(lighten(body, 0.5), 0.7);
  ctx.fill();
  // The two clips, and a + and a - drawn as strokes.
  for (const [cx, cy, sign] of [[lay.clipL[0], b.cy + dy, 1], [lay.clipR[0], b.cy + dy, -1]]) {
    rr(ctx, cx - 7, cy - 8, 14, 16, 4);
    ctx.fillStyle = darken(c.waste, 0.25);
    ctx.fill();
    rr(ctx, cx - 7, cy - 8, 14, 16, 4);
    ctx.fillStyle = c.waste;
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + sign * 11, cy); ctx.lineTo(cx + sign * 17, cy);
    if (sign > 0) { ctx.moveTo(cx + 14, cy - 3); ctx.lineTo(cx + 14, cy + 3); }
    ctx.stroke();
  }
  if (o.on === false) drawCross(ctx, c, x + w / 2, y + h / 2, 13);
  ctx.restore();
}

function drawCross(ctx, c, x, y, r) {
  ctx.save();
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
  ctx.stroke();
  ctx.restore();
}

/** The three wire runs, faded and unplugged when the wire is gone. */
export function drawWires(ctx, c, lay, on) {
  const col = on ? mix(c.waste, c.labelMuted, 0.5) : mix(c.bgSurface, c.labelMuted, 0.28);
  const L = lay.led;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = col;
  if (!on) ctx.setLineDash([9, 7]);
  ctx.beginPath();
  const a = lay.plug ? lay.plug.x + lay.plug.w / 2 : lay.clipR[0];
  ctx.moveTo(lay.clipR[0], lay.clipR[1]);
  ctx.lineTo(a, lay.plug ? lay.plug.cy : lay.clipR[1]);
  ctx.lineTo(lay.elec[0], lay.plug ? lay.plug.cy : lay.clipR[1]);
  ctx.lineTo(lay.elec[0], lay.elecTop);
  ctx.moveTo(lay.elec[1], lay.elecTop);
  ctx.lineTo(lay.elec[1], L.legY);
  ctx.lineTo(L.lx, L.legY);
  ctx.moveTo(L.rx, L.legY);
  ctx.lineTo(lay.rightX, L.legY);
  ctx.lineTo(lay.rightX, lay.topY);
  ctx.lineTo(lay.topX, lay.topY);
  ctx.lineTo(lay.topX, lay.battery.cy);
  ctx.lineTo(lay.clipL[0], lay.battery.cy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** The plug: two halves that pull apart when the wire is removed. */
export function drawPlug(ctx, c, lay, on) {
  const p = lay.plug;
  if (!p) return;
  const gap = on ? 0 : 12;
  const body = on ? mix(c.waste, c.labelMuted, 0.3) : mix(c.bgSurface, c.labelMuted, 0.34);
  for (const [x, s] of [[p.x, -1], [p.x + p.w / 2 + gap, 1]]) {
    rr(ctx, x + 2, p.y + 5, p.w / 2 - 2, p.h, 7);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, x, p.y, p.w / 2 - 2, p.h, 7);
    ctx.fillStyle = body;
    ctx.fill();
    rr(ctx, x + (s < 0 ? 5 : 1), p.y + 7, p.w / 2 - 14, p.h - 14, 3);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x + 4, p.y + 3, p.w / 2 - 12, 4, 2);
    ctx.fillStyle = alpha(lighten(body, 0.55), 0.6);
    ctx.fill();
  }
}

/** A pencil sharpened at both ends, standing in the water as an electrode. */
export function drawPencil(ctx, c, lay, x, lit) {
  const y0 = lay.elecTop - 6, y1 = lay.elecBot;
  const surf = lay.beaker.y + lay.beaker.wTop;
  const wood = mix(c.wood, c.s8, 0.28);
  const wet = darken(mix(wood, c.water, 0.5), 0.22);
  ctx.save();
  // Above the water it is dry wood; below the line the water tints it.
  for (const [a, b, col] of [[y0 + 8, Math.min(surf, y1 - 8), wood], [Math.max(surf, y0 + 8), y1 - 8, wet]]) {
    if (b - a < 2) continue;
    rr(ctx, x - 4, a, 8, b - a, 3);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, x - 4, a, 8, b - a - 3, 3);
    ctx.fillStyle = col;
    ctx.fill();
  }
  // The graphite at both ends.
  for (const [a, b] of [[y0 + 10, y0 - 4], [y1 - 4, y1 + 6]]) {
    rr(ctx, x - 4, Math.min(a, b), 8, Math.abs(b - a), 3);
    ctx.fillStyle = darken(c.bgSurface, 0.55);
    ctx.fill();
  }
  rr(ctx, x - 2, y0 + 16, 2, y1 - y0 - 40, 1);
  ctx.fillStyle = alpha(lighten(surf > y0 + 20 ? wood : wet, 0.5), 0.6);
  ctx.fill();
  if (lit > 0.05) {
    ctx.beginPath();
    ctx.arc(x, y1 + 4, 9, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.18 * lit);
    ctx.fill();
  }
  ctx.restore();
}

/** One charged dot: a flat fill, a cushion, a sign drawn as strokes. */
function drawIon(ctx, c, x, y, r, sign) {
  const col = sign > 0 ? c.s6 : c.s1;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.34, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (sign > 0) {
    ctx.moveTo(x - r * 0.34, y); ctx.lineTo(x + r * 0.34, y);
    ctx.moveTo(x, y - r * 0.34); ctx.lineTo(x, y + r * 0.34);
  } else {
    ctx.moveTo(x - r * 0.34, y); ctx.lineTo(x + r * 0.34, y);
  }
  ctx.stroke();
}

/** One whole, uncharged sugar molecule: a soft blob with a highlight and no sign. */
function drawMol(ctx, c, x, y, r, t, ph) {
  const col = mix(c.bgSurface, c.broth, 0.82);
  blob(ctx, x, y + 2, r, r * 0.86, 6, 0.1, ph + t * 0.6);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.86, 6, 0.1, ph + t * 0.6);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
}

/**
 * The beaker, seen through the Lens: the water is cut open and magnified, so
 * charged dots and whole sugar blobs are drawn inside it, at their own scale.
 * o: { on, lift, lit, ions, mols, sludge, label }
 */
export function drawBeaker(ctx, c, lay, o, t) {
  const b = lay.beaker;
  const box = waterBox(lay);
  const lift = (o.lift || 0) * 26;
  const x = b.x, y = b.y - lift, w = b.w, h = b.h;
  ctx.save();
  ctx.globalAlpha *= o.on === false ? 0.6 : 1;
  // Cushion, glass, then the water inside a clip.
  rr(ctx, x + 2, y + 5, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.14);
  ctx.fill();
  ctx.save();
  rr(ctx, x + 4, y + 4, w - 8, h - 8, 9);
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.3);
  ctx.fillRect(x + 4, box.y - lift, w - 8, box.h + 6);
  // The meniscus.
  ctx.beginPath();
  ctx.ellipse(x + w / 2, box.y - lift, (w - 8) / 2, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.5);
  ctx.fill();
  const ions = Math.max(0, Math.round(o.ions || 0));
  const mols = Math.max(0, Math.round(o.mols || 0));
  // Charged dots: they stream toward the electrodes while the current runs.
  for (let i = 0; i < ions; i++) {
    const p = PH[i];
    const sign = i % 2 ? -1 : 1;
    const dir = sign > 0 ? -1 : 1;
    const u = ((p.u + dir * t * 0.075 * p.sp) % 1 + 1) % 1;
    const ix = box.x + 11 + u * (box.w - 22);
    const iy = box.y - lift + 12 + p.v * (box.h - 26) + Math.sin(t * 1.6 * p.sp + p.ph) * 3;
    drawIon(ctx, c, ix, iy, 6.5, sign);
  }
  // Whole sugar molecules: they wander, and never line up toward anything.
  for (let i = 0; i < mols; i++) {
    const p = PH[i + 20];
    const mx = box.x + 14 + p.u * (box.w - 28) + Math.sin(t * 0.5 * p.sp + p.ph) * 15;
    const my = box.y - lift + 16 + p.v * (box.h - 40) + Math.cos(t * 0.42 * p.sp + p.ph * 1.7) * 8;
    drawMol(ctx, c, mx, my, 8.5, t, p.ph);
  }
  // Undissolved solid, lying in a sludge at the bottom.
  const sl = Math.max(0, (o.sludge || 0) - SLUDGE_AT) * 46;
  if (sl > 0.5) {
    const col = mix(c.bgSurface, c.broth, 0.6);
    ctx.beginPath();
    ctx.moveTo(x + 10, y + h);
    ctx.lineTo(x + 10, y + h - sl);
    ctx.quadraticCurveTo(x + w / 2, y + h - sl - 12, x + w - 10, y + h - sl);
    ctx.lineTo(x + w - 10, y + h);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const p = PH[i + 34];
      const gx = x + 16 + p.u * (w - 34), gy = y + h - sl * 0.55 - p.v * sl * 0.4;
      ctx.beginPath();
      ctx.arc(gx, gy, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.4);
      ctx.fill();
    }
  }
  ctx.restore();
  // Glass outline, rim and a highlight streak.
  rr(ctx, x, y, w, h, 11);
  ctx.strokeStyle = o.on === false ? mix(c.bgSurface, c.stroke, 0.7) : c.glass;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 2);
  ctx.lineTo(x + w - 10, y + 2);
  ctx.stroke();
  ellipse(ctx, x + 16, y + 40, 4.5, 17, 0);
  ctx.fillStyle = alpha(c.glass, 0.5);
  ctx.fill();
  if (o.on === false) drawCross(ctx, c, x + w / 2, y + h / 2, 15);
  ctx.restore();
}

/** The LED: a dome with a face, two legs, and light when the current runs. */
export function drawLed(ctx, c, lay, lit, t) {
  const L = lay.led;
  ctx.save();
  if (lit > 0.02) {
    const k = 0.85 + 0.15 * Math.sin(t * 4);
    ctx.beginPath();
    ctx.arc(L.x, L.yTop + 24, 40 * k, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.26 * lit);
    ctx.fill();
    if (lit > 0.5) {
      ctx.strokeStyle = alpha(c.warning, 0.55 * lit);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.42;
        const r0 = 40, r1 = 52 + 4 * Math.sin(t * 5 + i);
        ctx.beginPath();
        ctx.moveTo(L.x + Math.cos(a) * r0, L.yTop + 24 + Math.sin(a) * r0);
        ctx.lineTo(L.x + Math.cos(a) * r1, L.yTop + 24 + Math.sin(a) * r1);
        ctx.stroke();
      }
    }
  }
  const dome = lit > 0.02 ? mix(c.warning, c.s2, 0.35 * lit) : mix(c.bgSurface, c.stroke, 0.55);
  ctx.beginPath();
  ctx.moveTo(L.x - 23, L.base);
  ctx.quadraticCurveTo(L.x - 25, L.yTop + 18, L.x, L.yTop);
  ctx.quadraticCurveTo(L.x + 25, L.yTop + 18, L.x + 23, L.base);
  ctx.closePath();
  ctx.fillStyle = dome;
  ctx.fill();
  ellipse(ctx, L.x - 8, L.yTop + 18, 6, 9, -0.5);
  ctx.fillStyle = lighten(dome, 0.45);
  ctx.fill();
  // A face, so the LED shows what it is doing.
  for (const s of [-1, 1]) {
    const ex = L.x + s * 9, ey = L.base - 22;
    ctx.beginPath();
    ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = lighten(dome, 0.85);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 0.8, ey + 0.8, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = darken(dome, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  if (lit > 0.02) {
    ctx.moveTo(L.x - 7, L.base - 13);
    ctx.quadraticCurveTo(L.x, L.base - 6, L.x + 7, L.base - 13);
  } else {
    ctx.moveTo(L.x - 6, L.base - 11);
    ctx.lineTo(L.x + 6, L.base - 11);
  }
  ctx.strokeStyle = darken(dome, 0.8);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // The base plate and the two legs the wires land on.
  rr(ctx, L.x - 25, L.base, 50, 9, 4);
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.25);
  ctx.fill();
  for (const lx of [L.lx, L.rx]) {
    rr(ctx, lx - 3, L.base + 8, 6, L.legY - L.base - 8, 2);
    ctx.fillStyle = c.waste;
    ctx.fill();
  }
  ctx.restore();
}

/** Three pips under the LED: a reading the learner can compare at a glance. */
export function drawMeter(ctx, c, lay, lit) {
  const L = lay.led;
  const n = lit > 0.65 ? 3 : lit > 0.12 ? 1 : 0;
  for (let i = 0; i < 3; i++) {
    const x = L.x - 16 + i * 16, y = L.legY + 26;
    ctx.beginPath();
    ctx.arc(x, y + 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < n ? c.warning : mix(c.bgSurface, c.stroke, 0.5);
    ctx.fill();
  }
}

/** The jar of solid on the bench. kind: 'salt' or 'sugar'. o: { on, lift, filled } */
export function drawJar(ctx, c, lay, kind, o = {}, t = 0) {
  const j = lay.jar;
  if (!j) return;
  const dy = -(o.lift || 0) * 22;
  const x = j.x, y = j.y + dy, w = j.w, h = j.h;
  const tint = kind === 'sugar' ? c.broth : c.glass;
  ctx.save();
  ctx.globalAlpha *= o.on === false ? 0.55 : 1;
  rr(ctx, x + 2, y + 5, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.12);
  ctx.fill();
  // The solid inside, filled to the level the jar has left.
  const fill = (o.filled ?? 1) * (h - 22);
  const col = mix(c.bgSurface, tint, 0.74);
  rr(ctx, x + 7, y + h - 8 - fill, w - 14, fill, 6);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  rr(ctx, x + 7, y + h - 8 - fill, w - 14, fill, 6);
  ctx.clip();
  for (let i = 0; i < 12; i++) {
    const p = PH[i];
    const gx = x + 12 + p.u * (w - 26), gy = y + h - 12 - p.v * (fill - 6);
    if (kind === 'sugar') drawMol(ctx, c, gx, gy, 5, t, p.ph);
    else {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(p.ph);
      rr(ctx, -4, -3, 8, 8, 2);
      ctx.fillStyle = darken(tint, 0.45);
      ctx.fill();
      rr(ctx, -4, -5, 8, 8, 2);
      ctx.fillStyle = tint;
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
  // The cork, the glass outline and a highlight.
  rr(ctx, x + 8, y - 7, w - 16, 11, 4);
  ctx.fillStyle = mix(c.wood, c.s8, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.strokeStyle = o.on === false ? mix(c.bgSurface, c.stroke, 0.7) : c.glass;
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, x + 15, y + 26, 3.5, 12, 0);
  ctx.fillStyle = alpha(c.glass, 0.45);
  ctx.fill();
  if (o.on === false) drawCross(ctx, c, x + w / 2, y + h / 2, 12);
  ctx.restore();
}

/** The dashed fall of solid from the jar into the water. u: 0..1 progress. */
export function drawStream(ctx, c, lay, t, u = 1) {
  const s = lay.stream;
  if (!s) return;
  const col = mix(c.bgSurface, c.broth, 0.5);
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = alpha(col, 0.8);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(s.x0, s.y0);
  ctx.quadraticCurveTo(s.cx, s.cy, s.x1, s.y1);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 7; i++) {
    const p = ((t * 0.35 + i / 7) % 1);
    if (p > u) continue;
    const a = p * p * (3 - 2 * p);
    const gx = (1 - a) * (1 - a) * s.x0 + 2 * (1 - a) * a * s.cx + a * a * s.x1;
    const gy = (1 - a) * (1 - a) * s.y0 + 2 * (1 - a) * a * s.cy + a * a * s.y1;
    ctx.beginPath();
    ctx.arc(gx, gy, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

/** A cup of tea with a spoon, for the what-if. o: { charged, t } */
export function drawCup(ctx, c, lay, o, t) {
  const u = lay.cup;
  if (!u) return;
  const x = u.x, y = u.y, w = u.w, h = u.h;
  const tea = mix(c.bgSurface, c.wood, 0.62);
  // Steam.
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.6);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const ph = (t * 0.4 + i * 0.5) % 1;
    const sx = x + 26 + i * 62, sy = y - 8 - ph * 34;
    ctx.globalAlpha = 0.7 * Math.sin(ph * Math.PI);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + 7, sy - 8, sx, sy - 16);
    ctx.quadraticCurveTo(sx - 7, sy - 24, sx, sy - 30);
    ctx.stroke();
  }
  ctx.restore();
  // The cup: cushion, body, handle.
  rr(ctx, x + 3, y + 5, w, h, 12);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w - 4, y + h * 0.5, 20, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.lineWidth = 7;
  ctx.strokeStyle = mix(c.bgSurface, c.glass, 0.3);
  ctx.stroke();
  // The tea, and a bright meniscus.
  rr(ctx, x + 7, y + 12, w - 14, h - 20, 8);
  ctx.fillStyle = tea;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 14);
  ctx.quadraticCurveTo(x + w / 2, y + 20, x + w - 8, y + 14);
  ctx.strokeStyle = lighten(tea, 0.4);
  ctx.lineWidth = 3;
  ctx.stroke();
  // The spoon, standing in it.
  ctx.save();
  ctx.translate(x + w - 30, y + 30);
  ctx.rotate(0.5);
  rr(ctx, -3, -34, 6, 52, 3);
  ctx.fillStyle = mix(c.waste, c.labelMuted, 0.35);
  ctx.fill();
  ellipse(ctx, 0, -40, 10, 14, 0);
  ctx.fillStyle = mix(c.waste, c.labelMuted, 0.55);
  ctx.fill();
  ctx.restore();
  if (o?.charged > 0.02) {
    // Charged pieces off the spoon, drifting up toward the tongue.
    for (let i = 0; i < 5; i++) {
      const p = PH[i + 12];
      const u2 = ((t * 0.3 + p.u) % 1);
      const gx = x + w - 34 + Math.sin(u2 * 5 + p.ph) * 16;
      const gy = y + 6 - u2 * 78;
      ctx.beginPath();
      ctx.arc(gx, gy, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? c.s6 : c.s1;
      ctx.fill();
    }
  }
}

/** The taste, as a little character: a tongue that smiles, or is shocked. */
export function drawTaste(ctx, c, x, y, salty, t) {
  const r = 34;
  const col = salty ? mix(c.meat, c.s6, 0.4) : c.meat;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 11, y - 12, 9, 6, -0.5);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  for (const s of [-1, 1]) {
    const ex = x + s * 11, ey = y - 4;
    ctx.beginPath();
    ctx.arc(ex, ey, salty ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + (salty ? 0 : 1.4), ey + (salty ? 0 : 1), salty ? 3.4 : 2.4, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  if (salty) {
    // Wide-eyed and open-mouthed: too much salt.
    ellipse(ctx, x, y + 18, 7, 8.5, 0);
    ctx.fillStyle = darken(col, 0.75);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 14);
    ctx.quadraticCurveTo(x, y + 24, x + 9, y + 14);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (salty) {
    for (let i = 0; i < 4; i++) {
      const a = t * 2.2 + (i / 4) * Math.PI * 2;
      sparkle(ctx, x + Math.cos(a) * 46, y + Math.sin(a) * 34, 6, c.warning);
    }
  }
  ctx.restore();
}

/** A small labelled trial glass, for the fixes side by side. o: { kind, lit, t } */
export function drawTrial(ctx, c, x, y, w, h, o, t) {
  // The little LED above it.
  if (!o.noLed) {
    const lx = x + w / 2, ly = y - 30;
    ctx.beginPath();
    ctx.arc(lx, ly, 14, 0, Math.PI * 2);
    ctx.fillStyle = o.lit > 0.02 ? mix(c.warning, c.s2, 0.3) : mix(c.bgSurface, c.stroke, 0.55);
    ctx.fill();
    if (o.lit > 0.02) {
      ctx.beginPath();
      ctx.arc(lx, ly, 22, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.24 * o.lit);
      ctx.fill();
    }
    ellipse(ctx, lx - 5, ly - 5, 4, 3, -0.5);
    ctx.fillStyle = lighten(mix(c.bgSurface, c.stroke, 0.55), 0.4);
    ctx.fill();
  }
  // The glass.
  rr(ctx, x + 2, y + 4, w, h, 8);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.16);
  ctx.fill();
  ctx.save();
  rr(ctx, x + 4, y + 4, w - 8, h - 8, 6);
  ctx.clip();
  const wy = y + 16;
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.3);
  ctx.fillRect(x + 4, wy, w - 8, h - 14);
  const box = { x: x + 6, y: wy, w: w - 12, h: h - 20 };
  if (o.kind === 'ions') {
    for (let i = 0; i < 8; i++) {
      const p = PH[i];
      const sign = i % 2 ? -1 : 1;
      const u = ((p.u + (sign > 0 ? -1 : 1) * t * 0.07 * p.sp) % 1 + 1) % 1;
      drawIon(ctx, c, box.x + 6 + u * (box.w - 12), box.y + 8 + p.v * (box.h - 12), 4.4, sign);
    }
  } else if (o.kind === 'mols') {
    for (let i = 0; i < 5; i++) {
      const p = PH[i + 20];
      drawMol(ctx, c, box.x + 10 + p.u * (box.w - 20) + Math.sin(t * 0.5 * p.sp + p.ph) * 8,
        box.y + 10 + p.v * (box.h - 20) + Math.cos(t * 0.42 * p.sp + p.ph) * 5, 6, t, p.ph);
    }
  } else if (o.kind === 'sludge') {
    for (let i = 0; i < 5; i++) {
      const p = phase(i + 20);
      drawMol(ctx, c, box.x + 10 + p.u * (box.w - 20), box.y + 8 + p.v * (box.h - 44), 5.4, t, p.ph);
    }
    ctx.fillStyle = mix(c.bgSurface, c.broth, 0.72);
    ctx.beginPath();
    ctx.moveTo(x + 5, y + h - 4);
    ctx.lineTo(x + 5, y + h - 22);
    ctx.quadraticCurveTo(x + w / 2, y + h - 32, x + w - 5, y + h - 22);
    ctx.lineTo(x + w - 5, y + h - 4);
    ctx.closePath();
    ctx.fill();
  } else if (o.kind === 'heat') {
    // Warm water: bubbles coming off the bottom, like a beaker on a hot plate.
    for (let i = 0; i < 5; i++) {
      const p = phase(i);
      const ph = (t * 0.55 + p.u) % 1;
      const bx = x + 18 + p.v * (w - 36);
      const by = y + h - 12 - ph * (h - 34);
      ctx.globalAlpha = 0.9 * Math.sin(ph * Math.PI);
      ctx.beginPath();
      ctx.arc(bx + Math.sin(ph * 7 + p.ph) * 4, by, 2.2 + 2.6 * ph, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Sugar, all the same, and the bubbles of warm water around it.
    for (let i = 0; i < 4; i++) {
      const p = phase(i + 20);
      drawMol(ctx, c, box.x + 10 + p.u * (box.w - 20), box.y + 14 + p.v * (box.h - 34), 5.4, t, p.ph);
    }
  }
  ctx.restore();
  // The rim, so it reads as a glass and not a box.
  ctx.beginPath();
  ctx.moveTo(x - 3, y + 2);
  ctx.lineTo(x + w + 3, y + 2);
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  rr(ctx, x, y, w, h, 8);
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ellipse(ctx, x + 11, y + 30, 3, 9, 0);
  ctx.fillStyle = alpha(c.glass, 0.5);
  ctx.fill();
}

/**
 * A chain of result chips, measured so they never overlap. r: { text, tone,
 * mark } with mark 'good' or 'bad' for a tick or a cross. The mark is drawn as
 * a shape, not a glyph: the course font has no tick or cross, and a canvas
 * fillText of one comes out as a tofu box.
 */
/**
 * The result strip. A row may carry `row: 1` to go on the second line, which is how
 * a measured result and the learner's grade on it are kept in separate chips: a
 * tick or a cross welded onto the reading itself reads as a comment on the reading.
 */
export function drawResults(ctx, c, rows, y0, y1 = y0) {
  const xs = [22, 22];
  for (const r of rows) {
    const i = r.row || 0;
    const y = i ? y1 : y0;
    const bg = r.tone === 'good' ? c.good : r.tone === 'bad' ? c.bad : c.labelMuted;
    // The leading spaces make room for the badge inside the chip.
    const box = pill(ctx, c, r.mark ? `   ${r.text}` : r.text, xs[i] + (r.mark ? 16 : 0), y,
      { bg, size: 14, align: 'left' });
    if (r.mark) drawMark(ctx, c, box.x0 + 14, y, r.mark === 'good', bg);
    xs[i] = box.x0 + box.w + 8;
  }
}

/** A tick or a cross in a small ink badge. */
export function drawMark(ctx, c, x, y, ok, ink) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 1, 8, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - 3.6, y + 0.4);
    ctx.lineTo(x - 1, y + 3);
    ctx.lineTo(x + 3.6, y - 3);
  } else {
    ctx.moveTo(x - 3, y - 3);
    ctx.lineTo(x + 3, y + 3);
    ctx.moveTo(x + 3, y - 3);
    ctx.lineTo(x - 3, y + 3);
  }
  ctx.stroke();
  ctx.restore();
}

/** A little pointer showing the dial's position. */
export function drawDial(ctx, c, x, y, r, on, t) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.2);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  const a = on ? Math.PI / 4 : (Math.PI * 3) / 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
  ctx.strokeStyle = c.label;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.restore();
  pill(ctx, c, 'sugar', x, y + r + 20, { bg: c.broth, size: 14 });
  pill(ctx, c, 'OFF', x - r - 34, y, { bg: on ? c.labelMuted : c.s5, size: 14 });
  pill(ctx, c, 'ON', x + r + 34, y, { bg: on ? c.good : c.labelMuted, size: 14 });
}

/** The box each removable part occupies, for the dashed selection ring. */
export function partRect(lay, part) {
  const b = lay.battery, bk = lay.beaker;
  if (part === 'battery') return { x: b.x - 10, y: b.y - 8, w: b.w + 20, h: b.h + 16 };
  if (part === 'wire' && lay.plug) return { x: lay.plug.x - 6, y: lay.plug.y - 8, w: lay.plug.w + 12, h: lay.plug.h + 16 };
  if (part === 'water') return { x: bk.x - 4, y: bk.y - 6, w: bk.w + 8, h: bk.h + 12 };
  if (part === 'solid' && lay.jar) return { x: lay.jar.x - 6, y: lay.jar.y - 10, w: lay.jar.w + 12, h: lay.jar.h + 16 };
  return null;
}

/** Which part of the rig a tap at p hit. */
export function partHit(p, lay) {
  for (const part of ['battery', 'wire', 'water', 'solid']) {
    const r = partRect(lay, part);
    if (r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return part;
  }
  return null;
}

// -- The model -------------------------------------------------------------------

/** What the four removals leave, and what a fix changes. */
export class Circuit {
  constructor() { this.setup({}); }

  /** o: { solute, water, has, solidAmt, charged } */
  setup(o) {
    this.solute = o.solute ?? 'salt';
    this.water = o.water ?? 'distilled';
    this.solidAmt = o.solidAmt ?? 1;
    this.charged = o.charged ?? false;
    this.heat = 0;
    this.stir = 0;
    this.has = { battery: true, wire: true, water: true, solid: true, ...(o.has || {}) };
    this.split = this.splitTarget();
    this.led = this.target();
    this.runU = -1;
    this.run = null;
    this.ph = 0;
  }

  /** How much charged, moveable stuff is in the water, 0..1. */
  ionFrac() {
    if (!this.has.water) return 0;
    const minerals = this.water === 'tap' ? 0.16 : 0;
    if (!this.has.solid) return minerals;
    if (this.solute === 'sugar') return this.charged ? this.split : minerals;
    return 0.55 + 0.45 * Math.min(1, this.solidAmt);
  }

  target() {
    return (this.has.battery && this.has.wire ? 1 : 0) * this.ionFrac();
  }

  /** The word for the LED right now. */
  read() {
    const v = this.target();
    return v <= 0.005 ? 'dark' : v < 0.45 ? 'faint' : 'bright';
  }

  splitTarget() { return this.solute === 'sugar' && this.charged ? 1 : 0; }

  get busy() {
    return this.runU >= 0
      || Math.abs(this.led - this.target()) > 0.002
      || Math.abs(this.split - this.splitTarget()) > 0.004;
  }

  /** Start a named trial; advance() hands the name back when it ends. */
  start(name) { this.run = name; this.runU = 0; this.ph = 0; }

  /** Returns the name of the trial that just finished, or null. */
  advance(d) {
    const ease = (key, to, rate) => {
      const v = this[key] + (to - this[key]) * Math.min(1, rate * d);
      this[key] = Math.abs(to - v) < 0.004 ? to : v;
    };
    ease('led', this.target(), 6);
    ease('split', this.splitTarget(), 4);
    if (this.runU >= 0) {
      this.ph += d;
      this.runU = Math.min(1, this.runU + d / RUN_S);
      if (this.runU >= 1) {
        const n = this.run;
        this.run = null;
        this.runU = -1;
        return n;
      }
    }
    return null;
  }

  /** How many charged dots the beaker should show. */
  ionN() { return Math.min(26, Math.round(26 * this.ionFrac())); }
  /** How many whole sugar molecules it should show. */
  molN() {
    if (this.solute !== 'sugar' || !this.has.solid) return 0;
    return Math.round(9 * (1 - this.split) * Math.min(1, this.solidAmt));
  }
}
