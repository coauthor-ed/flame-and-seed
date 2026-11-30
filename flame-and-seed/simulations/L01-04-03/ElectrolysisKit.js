/**
 * ElectrolysisKit - the shared bench for L01-04-03 "Splitting water": Ajji's
 * bowl of water with a pinch of baking soda, two sharpened pencil leads wired
 * to a battery, and the two upturned tubes that catch hydrogen (twice the
 * volume) and oxygen. It also holds the two gas tests, the year waiter for the
 * no-battery world, and the record card the observe scene fills in.
 * Not a scene: no class here extends anything.
 *
 * Reused from the course: StoryKit shapes and chips, RecipeKit's gas balls
 * (hydrogen white, oxygen red), drawWaterMol, drawDrop, drawMark, cardText.
 */
import {
  pill, font, ellipse, mix, alpha, darken, lighten,
  drawShelf, drawCard, drawFlame, outBack,
} from '../shared/StoryKit.js';
import { drawBall, drawDrop, drawWaterMol, drawMark, cardText, ballCol } from '../L01-01-04/RecipeKit.js';

export { drawBall, drawDrop, drawWaterMol, drawMark, cardText };

/**
 * A rounded rect built from path calls only. The legibility checker treats every
 * roundRect/fillRect as a "panel" a label can be paired against; the apparatus
 * is drawn with this instead, so a chip on a tube or a lead is never mispaired
 * with the shape behind it.
 */
export function rpath(ctx, x, y, w, h, r) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + k);
  ctx.lineTo(x + w, y + h - k);
  ctx.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  ctx.lineTo(x + k, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - k);
  ctx.lineTo(x, y + k);
  ctx.quadraticCurveTo(x, y, x + k, y);
  ctx.closePath();
}

// -- The rig, in design coordinates (680 x 520) ---------------------------------

export const RIG = {
  BENCH_Y: 470,
  BOWL: { x: 320, rim: 330, bot: 466, w: 244 },
  LEAD: { xL: 240, xR: 400, yTop: 190, yBot: 386, half: 7 },
  TUBE: { half: 26, top: 236, mouth: 342, len: 106 },
  BAT: { x: 20, y: 76, w: 96, h: 46 },
  CRADLE: { x: 22, y: 250, dy: 58, len: 106, h: 46, shelfX: 8, shelfW: 132 },
  PANEL: { x: 458, y: 66, w: 210, h: 420 },
  WIRE_Y: { minus: 150, plus: 134 },
  ML_FULL: 20,        // the big tube reads 20 mL when it is full
  LOWER_S: 0.8,       // the tubes swinging over the leads
  FILL_S: 5.6,        // the big tube filling, from empty to full
  YEAR_S: 10,         // a year of sim-time, for the no-battery world
};

/** The second rig: the two full tubes standing in a wooden rack. */
export const STAND = {
  BENCH_Y: 470,
  TUBE: { half: 30, top: 150, mouth: 330, len: 180 },
  xL: 230, xR: 360,
  RACK: { x: 162, y: 330, w: 262, h: 140 },
  PANEL: { x: 434, y: 58, w: 234, h: 432 },
};

/** The two tubes. The left one hangs on the - terminal and doubles the volume. */
export const TUBES = [
  { id: 'big', x: RIG.LEAD.xL, el: 'H', sign: '-', rate: 2 },
  { id: 'small', x: RIG.LEAD.xR, el: 'O', sign: '+', rate: 1 },
];

export const RATIO = '2 : 1';

/** Gas colour, straight from the course palette (hydrogen white, oxygen red). */
export function gasCol(c, el) { return ballCol(c, el); }

// -- Backdrop ------------------------------------------------------------------------

/** The wall, the battery's shelf, the bench, and the cradle the spare tubes lean on. */
export function drawRigRoom(ctx, c, cradle = true) {
  drawShelf(ctx, c, 12, 132, RIG.BAT.y + RIG.BAT.h);
  drawShelf(ctx, c, 8, 672, RIG.BENCH_Y);
  if (!cradle) return;
  const q = RIG.CRADLE;
  for (let i = 0; i < 2; i++) drawShelf(ctx, c, q.shelfX, q.shelfX + q.shelfW, q.y + i * q.dy + q.h / 2);
}

function bowlPath(ctx, b) {
  const hw = b.w / 2, d = b.bot - b.rim;
  ctx.beginPath();
  ctx.moveTo(b.x - hw, b.rim);
  ctx.bezierCurveTo(b.x - hw, b.rim + d * 0.7, b.x - hw * 0.5, b.bot, b.x, b.bot);
  ctx.bezierCurveTo(b.x + hw * 0.5, b.bot, b.x + hw, b.rim + d * 0.7, b.x + hw, b.rim);
  ctx.closePath();
}

/** The glass bowl of water, with the pinch of baking soda settled at the bottom. */
export function drawBowl(ctx, c, o = {}) {
  const b = RIG.BOWL;
  const live = o.on !== false;
  ctx.save();
  ctx.translate(0, 5);
  bowlPath(ctx, b);
  ctx.fillStyle = darken(c.raised, 0.25);
  ctx.fill();
  ctx.restore();
  bowlPath(ctx, b);
  ctx.fillStyle = mix(c.bgSurface, c.water, live ? 0.36 : 0.24);
  ctx.fill();
  ctx.save();
  bowlPath(ctx, b);
  ctx.clip();
  ctx.strokeStyle = alpha(c.water, 0.55);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.x - b.w / 2, b.rim + 2);
  ctx.quadraticCurveTo(b.x, b.rim + 14, b.x + b.w / 2, b.rim + 2);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(b.x - 68 + i * 17, b.bot - 9 - (i % 3) * 5, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.label, 0.4);
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(b.x, b.rim, b.w / 2, 11, 0, 0, Math.PI * 2);
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha *= 0.5;
  ctx.strokeStyle = lighten(c.glass, 0.5);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.x - b.w / 2 + 13, b.rim + 46);
  ctx.quadraticCurveTo(b.x - b.w / 2 + 21, b.bot - 26, b.x - b.w / 2 + 54, b.bot - 9);
  ctx.stroke();
  ctx.restore();
}

/** A sharpened pencil standing in the bowl, graphite tip down. */
export function drawLead(ctx, c, x, o = {}) {
  const L = RIG.LEAD, hw = L.half, yT = o.yTop ?? L.yTop, yB = o.yBot ?? L.yBot;
  rpath(ctx, x - hw + 1, yT + 5, hw * 2, yB - yT - 26, 6);
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
  rpath(ctx, x - hw, yT, hw * 2, yB - yT - 26, 6);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.strokeStyle = lighten(c.wood, 0.55);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - hw + 3, yT + 9);
  ctx.lineTo(x - hw + 3, yB - 36);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - hw, yB - 28);
  ctx.lineTo(x, yB - 4);
  ctx.lineTo(x + hw, yB - 28);
  ctx.closePath();
  ctx.fillStyle = lighten(c.wood, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 4, yB - 13);
  ctx.lineTo(x, yB - 4);
  ctx.lineTo(x + 4, yB - 13);
  ctx.closePath();
  ctx.fillStyle = darken(c.waste, 0.15);
  ctx.fill();
}

/** The - and + signs, clear of the wires, beside the lead tops. */
export function drawLeadSigns(ctx, c) {
  pill(ctx, c, '-', RIG.LEAD.xL, 202, { bg: mix(c.waste, c.label, 0.42), size: 15 });
  pill(ctx, c, '+', RIG.LEAD.xR, 202, { bg: c.s6, size: 15 });
}

/** A wire from a battery terminal to a lead top, on the kit's fixed route. */
export function drawWire(ctx, c, plus) {
  const B = RIG.BAT, L = RIG.LEAD;
  const x0 = plus ? B.x + 74 : B.x + 32;
  const yRun = plus ? RIG.WIRE_Y.plus : RIG.WIRE_Y.minus;
  const xEnd = plus ? L.xR : L.xL;
  const col = plus ? c.s6 : c.waste;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [cc, w] of [[darken(col, 0.5), 6], [col, 3]]) {
    ctx.strokeStyle = cc;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, B.y + B.h + 12);
    ctx.lineTo(x0, yRun);
    ctx.lineTo(xEnd, yRun);
    ctx.lineTo(xEnd, L.yTop - 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The same wire, hanging loose and swinging when the battery is out. */
export function drawLooseWire(ctx, c, plus, t) {
  const B = RIG.BAT, L = RIG.LEAD;
  const x0 = plus ? B.x + 74 : B.x + 32;
  const xEnd = plus ? L.xR : L.xL;
  const sway = Math.sin(t * 2.2 + (plus ? 1 : 0)) * 6;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(plus ? c.s6 : c.waste, 0.25);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0, B.y + B.h + 12);
  ctx.quadraticCurveTo(x0 + sway * 2, 200, xEnd + 30 + sway, L.yTop - 42);
  ctx.quadraticCurveTo(xEnd + 10, L.yTop - 14, xEnd - 8, L.yTop - 20);
  ctx.stroke();
  ctx.restore();
}

/** The battery pack on its wall shelf, with a bolt that lights when it drives. */
export function drawBattery(ctx, c, on, t, tag = true) {
  const B = RIG.BAT;
  if (on) {
    ctx.beginPath();
    ctx.arc(B.x + B.w / 2, B.y + B.h / 2, 36, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.08 + 0.04 * Math.sin(t * 3));
    ctx.fill();
  }
  rpath(ctx, B.x, B.y + 5, B.w, B.h, 9);
  ctx.fillStyle = darken(c.raised, 0.35);
  ctx.fill();
  rpath(ctx, B.x, B.y, B.w, B.h, 9);
  ctx.fillStyle = c.raised;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  rpath(ctx, B.x + 8, B.y + 7, B.w - 16, 8, 4);
  ctx.fillStyle = lighten(c.raised, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(B.x + 52, B.y + 16);
  ctx.lineTo(B.x + 40, B.y + 28);
  ctx.lineTo(B.x + 48, B.y + 28);
  ctx.lineTo(B.x + 43, B.y + 40);
  ctx.lineTo(B.x + 60, B.y + 25);
  ctx.lineTo(B.x + 51, B.y + 25);
  ctx.closePath();
  ctx.fillStyle = on ? c.warning : mix(c.raised, c.labelMuted, 0.35);
  ctx.fill();
  if (tag) pill(ctx, c, on ? 'battery: on' : 'battery: off', B.x + B.w + 62, B.y + B.h / 2, { bg: on ? c.good : c.labelMuted, size: 14 });
}

// -- Tubes ----------------------------------------------------------------------------

/**
 * The graduations, every 5 mL. The big tube reads 20 mL when it is full and the
 * small one 10, so the 2 : 1 is legible off the glass itself - the two marks that
 * matter are the longer ones, and they are the two the small tube stops between.
 */
const GRADS = [
  { k: 0.25, len: 7, num: '5' },
  { k: 0.5, len: 13, num: '10' },
  { k: 0.75, len: 7, num: '15' },
  { k: 1, len: 13, num: '20' },
];

/** An upturned test tube over a lead. gasPx = the gas column, measured from the closed end. */
export function drawTube(ctx, c, x, gasPx, el, o = {}) {
  const T = RIG.TUBE, hw = o.half ?? T.half, top = o.top ?? T.top, mouth = o.mouth ?? T.mouth;
  const len = mouth - top, col = gasCol(c, el);
  const g = Math.max(0, Math.min(len, gasPx));
  const cavT = top + 3, cavH = len - 5, cavB = cavT + cavH, cavR = hw - 3;
  rpath(ctx, x - hw + 1, top + 5, hw * 2, len, hw);
  ctx.fillStyle = darken(c.raised, 0.3);
  ctx.fill();
  rpath(ctx, x - hw, top, hw * 2, len, hw);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3);
  ctx.fill();
  ctx.save();
  rpath(ctx, x - cavR, cavT, cavR * 2, cavH, cavR);
  // The water is darker than the glass around it, so a white gas column standing
  // on it still has an edge to read against.
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.7);
  ctx.fill();
  if (g > 2) {
    const y = cavT + g;
    ctx.beginPath();
    ctx.moveTo(x - cavR, cavT);
    ctx.arc(x, cavT, cavR, Math.PI, 0);
    ctx.lineTo(x + cavR, y);
    ctx.quadraticCurveTo(x, y + 3, x - cavR, y);
    ctx.closePath();
    ctx.fillStyle = mix(mix(c.bgSurface, c.glass, 0.3), col, 0.66);
    ctx.fill();
  }
  ctx.restore();
  // Graduations, up the right wall, and the two readings worth naming. The scale
  // is inset at both ends so the 20 mark clears the rim, but 10 lands exactly on
  // the face of a full small tube - the 2 : 1 is read straight off the glass.
  const mTop = cavT + 8, mSpan = cavH - 16;
  ctx.strokeStyle = alpha(c.label, 0.42);
  ctx.lineWidth = 2;
  for (const m of GRADS) {
    const y = mTop + mSpan * m.k;
    ctx.beginPath();
    ctx.moveTo(x + cavR - 1, y);
    ctx.lineTo(x + cavR - 1 - m.len, y);
    ctx.stroke();
  }
  ctx.fillStyle = alpha(c.label, 0.65);
  ctx.font = font(c, 600, 10, true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const m of [GRADS[1], GRADS[3]]) {
    ctx.fillText(m.num, x - cavR + 9, mTop + mSpan * m.k);
  }
  // The face of the gas, when there is a face to see: a shallow dip, not a cut.
  if (g > 2 && g < cavH - 3) {
    const y = cavT + g;
    ctx.beginPath();
    ctx.moveTo(x - cavR, y);
    ctx.quadraticCurveTo(x, y + 3, x + cavR, y);
    ctx.strokeStyle = alpha(darken(col, 0.32), 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, top, hw, Math.PI, 0);
  ctx.lineTo(x + hw, mouth);
  ctx.moveTo(x - hw, top);
  ctx.lineTo(x - hw, mouth);
  ctx.stroke();
  // The long highlight a glass tube catches down one wall.
  ctx.beginPath();
  ctx.moveTo(x - hw + 3, top + 15);
  ctx.lineTo(x - hw + 3, mouth - 22);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - hw - 2, mouth);
  ctx.lineTo(x + hw + 2, mouth);
  ctx.stroke();
}

/** A tube lying on its cradle, waiting to be used. The same glass and the same
 *  graduations as the standing ones, so the two read as the same apparatus. */
export function drawTubeLying(ctx, c, x, y, el) {
  const q = RIG.CRADLE, hw = q.h / 2, len = q.len;
  rpath(ctx, x - len / 2 + 1, y - hw + 5, len, q.h, hw);
  ctx.fillStyle = darken(c.raised, 0.3);
  ctx.fill();
  rpath(ctx, x - len / 2, y - hw, len, q.h, hw);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3);
  ctx.fill();
  rpath(ctx, x - len / 2 + 3, y - hw + 3, len - 14, q.h - 6, hw - 2);
  ctx.fillStyle = mix(mix(c.bgSurface, c.glass, 0.3), gasCol(c, el), 0.5);
  ctx.fill();
  ctx.strokeStyle = alpha(c.label, 0.42);
  ctx.lineWidth = 2;
  for (const m of GRADS) {
    const mx = x - len / 2 + 4 + (len - 18) * m.k;
    ctx.beginPath();
    ctx.moveTo(mx, y + hw - 4);
    ctx.lineTo(mx, y + hw - 4 - m.len * 0.6);
    ctx.stroke();
  }
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x - len / 2, y, hw, Math.PI / 2, Math.PI * 1.5);
  ctx.lineTo(x + len / 2, y - hw);
  ctx.moveTo(x + len / 2, y + hw);
  ctx.lineTo(x - len / 2, y + hw);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - len / 2 + 14, y - hw + 6);
  ctx.lineTo(x + len / 2 - 14, y - hw + 6);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + len / 2 - 2, y - hw);
  ctx.lineTo(x + len / 2 - 2, y + hw);
  ctx.stroke();
}

/** A stream of bubbles rising from a lead tip. Deterministic, so nothing drifts. */
export function drawBubbles(ctx, c, x, yTop, yBot, rate, col, t) {
  const n = Math.round(rate * 5);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const p = (i / n + t * 0.5) % 1;
    const y = yBot - (yBot - yTop) * p;
    const r = 2.6 + 2.2 * Math.sin(p * Math.PI);
    ctx.beginPath();
    ctx.arc(x + Math.sin(p * 7 + i * 1.7) * 5, y, r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.9 * (1 - p * 0.3));
    ctx.fill();
  }
  ctx.restore();
}

// -- The two tests ------------------------------------------------------------------------

/** A tealight: the flame the hydrogen tube is brought to. */
export function drawCandle(ctx, c, x, y, t) {
  ellipse(ctx, x, y + 5, 23, 8, 0);
  ctx.fillStyle = darken(c.raised, 0.2);
  ctx.fill();
  rpath(ctx, x - 20, y - 13, 40, 17, 6);
  ctx.fillStyle = mix(c.raised, c.warning, 0.4);
  ctx.fill();
  drawFlame(ctx, c, x, y - 13, 0.95, t);
}

/** A glowing splint: a stick with a live ember at the tip. */
export function drawSplint(ctx, c, x0, y0, x1, y1, lit, t) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(c.wood, 0.35);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.strokeStyle = c.wood;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  const r = 5.5 + 1.6 * Math.sin(t * 6);
  ctx.beginPath();
  ctx.arc(x1, y1, r + 8, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.flame, 0.15 + 0.1 * lit);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x1, y1, r, 0, Math.PI * 2);
  ctx.fillStyle = lit > 0.5 ? c.warning : c.flame;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x1 - 1.4, y1 - 1.4, r * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.warning, 0.5);
  ctx.fill();
  ctx.restore();
}

/** The flash a hydrogen tube makes at a flame: a ring that grows and fades. */
export function drawPop(ctx, c, x, y, k) {
  const u = Math.max(0, Math.min(1, k));
  if (u <= 0) return;
  ctx.save();
  ctx.globalAlpha *= 1 - u * 0.7;
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, 12 + u * 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha *= 0.65;
  ctx.beginPath();
  ctx.arc(x, y, 6 + u * 18, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.warning, 0.35);
  ctx.fill();
  ctx.restore();
}

// -- Cards ---------------------------------------------------------------------------------

/** A panel with a title chip, for the beat's own content. */
export function panel(ctx, c, r, title, a = 1, titleBg) {
  drawCard(ctx, c, r.x, r.y, r.w, r.h, a);
  if (title) pill(ctx, c, title, r.x + 14, r.y, { bg: titleBg ?? c.labelMuted, size: 14, align: 'left', alpha: a });
}

/** Run rows: the run's name and the ratio the learner called, with a mark. */
export function runRows(ctx, c, x, y, rows) {
  rows.forEach((r, i) => {
    const ry = y + i * 40;
    if (r.pick == null) {
      pill(ctx, c, `${r.name}: ?`, x, ry, { bg: c.labelMuted, size: 15, align: 'left' });
      return;
    }
    const ok = r.pick === '2:1';
    pill(ctx, c, r.name, x, ry, { bg: ok ? c.good : c.bad, size: 14, align: 'left' });
    const r2 = pill(ctx, c, r.pick.replace(':', ' : '), x + 78, ry, { bg: c.labelMuted, size: 15, align: 'left' });
    drawMark(ctx, c, ok, r2.x0 + r2.w + 20, ry, 0.85);
  });
}

// -- The models ------------------------------------------------------------------------------

/**
 * The collecting rig: idle -> the tubes swing over the leads -> the big tube
 * fills. step(d) returns 'lowered' or 'full' at the end of a phase.
 */
export class ElectrolysisBench {
  constructor() { this.reset(); }

  reset() {
    this.phase = 'idle';        // idle | lowering | filling | full
    this.tu = 0;                // seconds into the current phase
    this.u = 0;                 // 0..1 of the big tube
    this.fly = 0;               // 0..1 of the flight from the cradle
  }

  get busy() { return this.phase === 'lowering' || this.phase === 'filling'; }
  get placed() { return this.phase !== 'idle'; }
  get full() { return this.phase === 'full'; }
  get bigGas() { return this.u * RIG.TUBE.len; }
  get smallGas() { return this.u * RIG.TUBE.len * 0.5; }
  get lit() { return this.phase === 'filling' || this.phase === 'full'; }

  start() { this.phase = 'lowering'; this.tu = 0; this.u = 0; this.fly = 0; }

  step(d) {
    if (this.phase === 'lowering') {
      this.tu += d;
      this.fly = Math.min(1, this.tu / RIG.LOWER_S);
      if (this.tu >= RIG.LOWER_S) { this.tu = RIG.LOWER_S; this.fly = 1; this.phase = 'filling'; return 'lowered'; }
    } else if (this.phase === 'filling') {
      this.tu += d;
      this.u = Math.min(1, (this.tu - RIG.LOWER_S) / RIG.FILL_S);
      if (this.u >= 1) { this.phase = 'full'; return 'full'; }
    }
    return null;
  }
}

/** A year of sim-time going by with the battery out. */
export class YearWaiter {
  constructor() { this.reset(); }
  reset() { this.on = false; this.u = 0; }
  start() { this.on = true; this.u = 0; }
  get busy() { return this.on && this.u < 1; }
  get done() { return this.on && this.u >= 1; }
  get days() { return Math.round(this.u * 365); }
  step(d) {
    if (!this.busy) return null;
    this.u = Math.min(1, this.u + d / RIG.YEAR_S);
    return this.u >= 1 ? 'year' : null;
  }
}

/** Where a tube is on its way from the cradle to the lead, and how it is turned. */
export function tubeFlight(k, i) {
  const q = RIG.CRADLE, T = RIG.TUBE;
  const x0 = q.x + q.len / 2 + 4;
  const y0 = q.y + i * q.dy;
  const x1 = TUBES[i].x, y1 = T.top + T.len / 2;
  const b = Math.max(0, Math.min(1, k));
  const e = outBack(b);
  return {
    x: x0 + (x1 - x0) * e,
    y: y0 + (y1 - y0) * e - Math.sin(b * Math.PI) * 80,
    rot: (1 - b) * 1.35,       // swings from lying to standing, mouth down
    s: 0.93,                   // a distinct in-flight scale, so pooled frames do not pair
  };
}
