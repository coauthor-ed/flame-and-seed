import {
  W, H, pill, popAt, font, rr, ellipse, blob, mix, darken, lighten, alpha,
  drawWall, drawSunbeam, drawShelf, drawCard, drawCharge, sparkle,
} from '../shared/HillKit.js';
import { drawWool, makeWool } from '../L01-01-01/BurnKit.js';
import { drawDial } from '../L01-01-03/TakeApartKit.js';

export { drawDial, drawCharge };

export const LAB_IDS = ['balloon', 'comb', 'rod', 'silk', 'wool', 'plain'];
export const LAB_ITEMS = {
  balloon: { name: 'balloon', sign: -1, charge: 0.95, rubbed: true, col: 's1' },
  comb: { name: 'comb', sign: -1, charge: 0.82, rubbed: true, col: 's5' },
  rod: { name: 'glass rod', sign: 1, charge: 0.9, rubbed: true, col: 's7' },
  silk: { name: 'silk', sign: -1, charge: 0.76, rubbed: true, col: 's4' },
  wool: { name: 'wool', sign: 1, charge: 0.7, rubbed: true, col: 's2' },
  plain: { name: 'unrubbed', sign: 0, charge: 0, rubbed: false, col: 'labelMuted' },
};
export const OUTCOMES = {
  repel: { label: 'push apart', short: 'push', col: 's6' },
  attract: { label: 'pull together', short: 'pull', col: 's3' },
  tug: { label: 'small tug', short: 'tug', col: 'warning' },
  none: { label: 'nothing between them', short: 'nothing', col: 'labelMuted' },
};
const SLOT_X = [62, 172, 282, 392, 502, 612];
const ANCHOR_Y = 82;
const OBJECT_Y = 210;
const RUN_S = 2.5;
const WOOL = makeWool(29);

function signText(sign) {
  return sign > 0 ? '+' : sign < 0 ? '-' : '';
}

function ease(u) {
  const x = Math.max(0, Math.min(1, u));
  return x * x * (3 - 2 * x);
}

function outcomeColor(c, key) {
  return c[OUTCOMES[key].col];
}

export function drawLabBackdrop(ctx, c, t) {
  drawWall(ctx, c);
  drawSunbeam(ctx, c, 10, 148, 170, 430, 0, 330, 0.7);
  ctx.save();
  for (let i = 0; i < 10; i++) {
    const x = 48 + ((i * 71) % 590) + Math.sin(t * 0.35 + i) * 3;
    const y = 42 + ((i * 43) % 260) + Math.cos(t * 0.28 + i) * 4;
    ctx.beginPath();
    ctx.arc(x, y, 2.2 + (i % 3), 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.12 + (i % 2) * 0.04);
    ctx.fill();
  }
  ctx.restore();
}

function roundRectFill(ctx, c, x, y, w, h, r, col) {
  rr(ctx, x, y + 4, w, h, r);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = col;
  ctx.fill();
}

function drawBalloon(ctx, c, x, y, s, neutral) {
  const col = neutral ? mix(c.glass, c.labelMuted, 0.42) : c.s1;
  const rx = 24 * s, ry = 31 * s;
  ellipse(ctx, x, y + 5 * s, rx, ry);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ellipse(ctx, x, y, rx, ry);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 8 * s, y - 11 * s, 5 * s, 8 * s, -0.45);
  ctx.fillStyle = lighten(col, 0.58);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 7 * s, y + 27 * s);
  ctx.lineTo(x + 7 * s, y + 27 * s);
  ctx.lineTo(x, y + 37 * s);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 2 * s, y + 34 * s);
  ctx.lineTo(x + 2 * s, y + 34 * s);
  ctx.lineTo(x, y + 42 * s);
  ctx.closePath();
  ctx.fillStyle = c.s1;
  ctx.fill();
}

export function drawComb(ctx, c, x, y, s) {
  const col = c.s5;
  roundRectFill(ctx, c, x - 27 * s, y - 17 * s, 54 * s, 19 * s, 7 * s, col);
  for (let i = 0; i < 7; i++) {
    const px = x - 23 * s + i * 7.5 * s;
    rr(ctx, px - 2 * s, y, 4 * s, 26 * s, 2 * s);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, px - 2 * s, y - 2 * s, 4 * s, 25 * s, 2 * s);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y - 12 * s);
  ctx.quadraticCurveTo(x - 8 * s, y - 17 * s, x + 5 * s, y - 13 * s);
  ctx.strokeStyle = lighten(col, 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawRod(ctx, c, x, y, s) {
  const col = mix(c.glass, c.label, 0.22);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  ctx.beginPath();
  ctx.roundRect(-46 * s, -8 * s, 92 * s, 16 * s, 8 * s);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-46 * s, -12 * s, 92 * s, 16 * s, 8 * s);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-37 * s, -6 * s);
  ctx.quadraticCurveTo(-18 * s, -11 * s, 0, -7 * s);
  ctx.strokeStyle = lighten(col, 0.55);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawSilk(ctx, c, x, y, s) {
  const col = c.s4;
  ctx.beginPath();
  ctx.moveTo(x - 31 * s, y - 24 * s);
  ctx.quadraticCurveTo(x - 9 * s, y - 31 * s, x + 27 * s, y - 23 * s);
  ctx.quadraticCurveTo(x + 36 * s, y - 2 * s, x + 29 * s, y + 23 * s);
  ctx.quadraticCurveTo(x + 5 * s, y + 30 * s, x - 28 * s, y + 23 * s);
  ctx.quadraticCurveTo(x - 37 * s, y - 2 * s, x - 31 * s, y - 24 * s);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.translate(0, -4 * s);
  ctx.beginPath();
  ctx.moveTo(x - 31 * s, y - 24 * s);
  ctx.quadraticCurveTo(x - 9 * s, y - 31 * s, x + 27 * s, y - 23 * s);
  ctx.quadraticCurveTo(x + 36 * s, y - 2 * s, x + 29 * s, y + 23 * s);
  ctx.quadraticCurveTo(x + 5 * s, y + 30 * s, x - 28 * s, y + 23 * s);
  ctx.quadraticCurveTo(x - 37 * s, y - 2 * s, x - 31 * s, y - 24 * s);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, y - 17 * s);
  ctx.quadraticCurveTo(x - 3 * s, y - 5 * s, x - 18 * s, y + 14 * s);
  ctx.moveTo(x + 2 * s, y - 20 * s);
  ctx.quadraticCurveTo(x + 18 * s, y - 4 * s, x + 5 * s, y + 18 * s);
  ctx.strokeStyle = lighten(col, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.translate(0, 4 * s);
}

function drawWoolPad(ctx, c, x, y, s) {
  drawWool(ctx, c, WOOL, x, y, 29 * s, 22 * s, 0, 0);
}

export function drawLabObject(ctx, c, id, x, y, s = 1, o = {}) {
  const item = LAB_ITEMS[id];
  if (!item) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.angle ?? 0);
  if (id === 'balloon' || id === 'plain') drawBalloon(ctx, c, 0, 0, s, id === 'plain');
  else if (id === 'comb') drawComb(ctx, c, 0, 0, s);
  else if (id === 'rod') drawRod(ctx, c, 0, 0, s);
  else if (id === 'silk') drawSilk(ctx, c, 0, 0, s);
  else if (id === 'wool') drawWoolPad(ctx, c, 0, 0, s);
  if (o.showCharge !== false && item.sign) {
    drawCharge(ctx, c, 27 * s, -34 * s, 9 * s * (o.chargeScale ?? 1), item.sign);
  }
  if (o.showNeutral && id === 'plain') {
    drawCharge(ctx, c, -17 * s, -34 * s, 8 * s, 1);
    drawCharge(ctx, c, 13 * s, -34 * s, 8 * s, -1);
  }
  ctx.restore();
}

function drawThread(ctx, c, x0, y0, x1, y1) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = darken(c.wood, 0.25);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 - 1, y0);
  ctx.lineTo(x1 - 1, y1);
  ctx.strokeStyle = lighten(c.wood, 0.3);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const [px, py] of [[x0, y0], [x1, y1]]) {
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.wood, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 1, py - 1, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.wood, 0.35);
    ctx.fill();
  }
  ctx.restore();
}

function drawFieldPulse(ctx, c, x0, x1, y, t, toward) {
  const left = Math.min(x0, x1);
  const right = Math.max(x0, x1);
  const span = right - left;
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.28 + i * 0.25) % 1;
    const px = toward ? left + span * u : right - span * u;
    const py = y + Math.sin(t * 4 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.arc(px, py, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.34 + (i % 2) * 0.12);
    ctx.fill();
  }
}

function drawForceArrow(ctx, c, x0, x1, y, toward) {
  const col = toward ? c.s3 : c.s6;
  const xa = toward ? x0 : x1;
  const xb = toward ? x1 : x0;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(xa, y);
  ctx.lineTo(xb, y);
  ctx.stroke();
  const d = toward ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(xb, y);
  ctx.lineTo(xb - 10 * d, y - 7);
  ctx.moveTo(xb, y);
  ctx.lineTo(xb - 10 * d, y + 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc((xa + xb) / 2, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

export class StaticLabModel {
  constructor() {
    this.reset();
  }

  reset() {
    this.selected = [];
    this.run = null;
    this.records = [];
    this.rubPulse = 0;
    this.rubs = {};
    this.found = new Set();
    this.lastOutcome = null;
  }

  setSelection(slot, id) {
    if (this.run) return;
    if (slot === 0) this.selected = this.selected.length ? [id, this.selected[1]] : [id];
    else if (this.selected.length) this.selected = [this.selected[0], id];
    this.selected = this.selected.filter(Boolean);
    this.lastOutcome = null;
  }

  choose(id) {
    if (this.run) return;
    if (this.selected[0] === id) return;
    if (this.selected.length < 2) this.selected.push(id);
    else this.selected = [this.selected[1], id];
    this.lastOutcome = null;
  }

  clearSelection() {
    if (!this.run) this.selected = [];
  }

  rub() {
    if (this.run) return;
    const id = this.selected[0];
    if (!id || !LAB_ITEMS[id].rubbed) return;
    this.rubs[id] = Math.min(2, (this.rubs[id] ?? 0) + 1);
    this.rubPulse = 1;
  }

  rubLevel(id) {
    return this.rubs[id] ?? 0;
  }

  // The bench holds one of each object, so the same rubbed object cannot be tested
  // against itself. Two unrubbed objects are a fair test: nothing happens.
  canBring() {
    const [a, b] = this.selected;
    if (this.selected.length < 2 || !a || !b) return false;
    return a !== b || LAB_ITEMS[a].sign === 0;
  }

  bring() {
    if (this.run || !this.canBring()) return;
    const [a, b] = this.selected;
    this.run = { a, b, u: 0, outcome: this.outcome(a, b), ended: false };
  }

  outcome(a, b) {
    const sa = LAB_ITEMS[a].sign, sb = LAB_ITEMS[b].sign;
    if (!sa && !sb) return 'none';
    if (!sa || !sb) return 'tug';
    return sa === sb ? 'repel' : 'attract';
  }

  advance(d) {
    if (this.rubPulse > 0) this.rubPulse = Math.max(0, this.rubPulse - d * 1.8);
    if (!this.run || this.run.ended) return false;
    this.run.u += d;
    if (this.run.u >= RUN_S) {
      this.run.ended = true;
      this.lastOutcome = this.run.outcome;
      this.records.unshift({ a: this.run.a, b: this.run.b, outcome: this.run.outcome });
      if (this.run.outcome !== 'none') this.found.add(this.run.outcome);
      this.run = null;
      return true;
    }
    return false;
  }

  get busy() {
    return !!this.run || this.rubPulse > 0;
  }

  get complete() {
    return this.found.size === 3;
  }

  offsetFor(id) {
    if (!this.run) return 0;
    const { a, b, u, outcome } = this.run;
    if (outcome === 'none') return 0;
    if (id !== a && id !== b) return 0;
    const side = id === a ? SLOT_X[LAB_IDS.indexOf(a)] <= SLOT_X[LAB_IDS.indexOf(b)] ? -1 : 1 : SLOT_X[LAB_IDS.indexOf(b)] < SLOT_X[LAB_IDS.indexOf(a)] ? -1 : 1;
    // a stronger tug is where "rub more" shows in the swing; the like and unlike
    // swings are already at full travel
    const tugBoost = outcome === 'tug' ? Math.min(1.5, 1 + 0.28 * (this.rubLevel(a) + this.rubLevel(b))) : 1;
    const amp = (outcome === 'tug' ? 22 : 64) * tugBoost;
    const rise = ease(Math.min(1, u / 0.72));
    const settle = u > 0.72 ? Math.sin((u - 0.72) * 7) * Math.max(0, 1 - (u - 0.72) / 1.4) * 6 : 0;
    return (outcome === 'repel' ? side : -side) * amp * rise + settle * (outcome === 'repel' ? side : -side);
  }

  draw(ctx, c, t, o = {}) {
    const showRub = o.showRub ?? true;
    const q = o.revealAge == null ? { scale: 1, alpha: 1 } : popAt(o.revealAge, 0.1);
    if (q) {
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      const beam = mix(c.wood, c.labelMuted, 0.18);
      roundRectFill(ctx, c, 28, ANCHOR_Y - 8, 624, 15, 7, beam);
      for (let i = 0; i < LAB_IDS.length; i++) {
        const id = LAB_IDS[i], x0 = SLOT_X[i] + this.offsetFor(id), y0 = OBJECT_Y;
        drawThread(ctx, c, SLOT_X[i], ANCHOR_Y + 7, x0, y0 - 38);
        const selected = this.selected.includes(id);
        if (selected) {
          ctx.beginPath();
          ctx.arc(x0, y0 - 1, 38, 0, Math.PI * 2);
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        const wob = this.rubPulse > 0 ? Math.sin(t * 18 + i) * this.rubPulse * 2 : 0;
        const level = this.rubLevel(id);
        drawLabObject(ctx, c, id, x0, y0 + wob, 0.88, {
          showCharge: o.showCharge !== false,
          showNeutral: o.showNeutral,
          chargeScale: 1 + 0.3 * level,
        });
        const item = LAB_ITEMS[id];
        pill(ctx, c, item.name, SLOT_X[i], OBJECT_Y + 53, { bg: selected ? c.accent : c.labelMuted, size: 14 });
        if (showRub && item.rubbed) pill(ctx, c, level ? 'rubbed more' : 'rubbed', SLOT_X[i], OBJECT_Y + 78, { bg: c.labelMuted, size: 14 });
      }
      if (this.run && this.run.outcome !== 'none') {
        const a = SLOT_X[LAB_IDS.indexOf(this.run.a)] + this.offsetFor(this.run.a);
        const b = SLOT_X[LAB_IDS.indexOf(this.run.b)] + this.offsetFor(this.run.b);
        drawForceArrow(ctx, c, Math.min(a, b) + 38, Math.max(a, b) - 38, OBJECT_Y - 54, this.run.outcome !== 'repel');
      }
      ctx.restore();
    }
  }

  hit(p) {
    if (p.y < 110 || p.y > OBJECT_Y + 48) return null;
    for (let i = 0; i < LAB_IDS.length; i++) if (Math.abs(p.x - SLOT_X[i]) < 45) return LAB_IDS[i];
    return null;
  }
}

export function drawStaticRecord(ctx, c, model, stage, t) {
  drawCard(ctx, c, 30, 316, 620, 142);
  pill(ctx, c, 'your tests', 48, 326, { bg: c.labelMuted, size: 14, align: 'left' });
  if (stage < 2) {
    pill(ctx, c, 'tap two things', 340, 360, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    pill(ctx, c, 'bring them close', 340, 394, { bg: c.warning, size: 15 });
    return;
  }
  const keys = ['repel', 'attract', 'tug'];
  keys.forEach((key, i) => {
    const x = 126 + i * 196;
    const done = model.found.has(key);
    pill(ctx, c, done ? OUTCOMES[key].short : '?', x, 365, { bg: done ? outcomeColor(c, key) : c.accent, size: 15 });
  });
  if (!model.records.length) {
    pill(ctx, c, 'no pair yet', 340, 415, { bg: c.accent, size: 15 });
    return;
  }
  const r = model.records[0];
  const a = LAB_ITEMS[r.a].name, b = LAB_ITEMS[r.b].name;
  pill(ctx, c, `${a} + ${b}`, 126, 415, { bg: c.accent, size: 14 });
  pill(ctx, c, OUTCOMES[r.outcome].short, 332, 415, { bg: outcomeColor(c, r.outcome), size: 14 });
  pill(ctx, c, `${model.found.size}/3 patterns`, 540, 415, { bg: model.complete ? c.good : c.warning, size: 14 });
  if (model.complete) pill(ctx, c, 'rule found!', 340, 440, { bg: c.good, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
}

export function drawPairPanel(ctx, c, a, b, x, y, outcome, t, o = {}) {
  const activeMotion = ease(o.motion ?? 0);
  const toward = o.toward ?? (outcome === 'attract' || outcome === 'tug');
  const shift = activeMotion * 28 * (outcome === 'tug' ? 0.45 : 1);
  const left = x - 62 + (toward ? shift : -shift);
  const right = x + 62 - (toward ? shift : -shift);
  const lean = outcome === 'attract' ? 1 : outcome === 'tug' ? 0.5 : -1;
  const leftAngle = outcome ? lean * activeMotion * 0.2 : 0;
  const rightAngle = -leftAngle;
  const threadTop = o.threadTop ?? y - 120;
  const arrowY = o.arrowY ?? y - 54;
  drawThread(ctx, c, x - 100, threadTop, left, y - 32);
  drawThread(ctx, c, x + 100, threadTop, right, y - 32);
  ctx.save();
  for (const px of [left, right]) {
    ellipse(ctx, px, y + 23, 40, 8);
    ctx.fillStyle = alpha(darken(c.bgSurface, 0.35), 0.55);
    ctx.fill();
  }
  ctx.restore();
  drawLabObject(ctx, c, a, left, y, 0.72, { showCharge: o.showCharge !== false, showNeutral: o.showNeutral, angle: leftAngle });
  drawLabObject(ctx, c, b, right, y, 0.72, { showCharge: o.showCharge !== false, showNeutral: o.showNeutral, angle: rightAngle });
  const labelLeft = toward ? x - 76 : left;
  const labelRight = toward ? x + 76 : right;
  pill(ctx, c, LAB_ITEMS[a].name, labelLeft, y + 38, { bg: c.labelMuted, size: 14 });
  pill(ctx, c, LAB_ITEMS[b].name, labelRight, y + 38, { bg: c.labelMuted, size: 14 });
  if (outcome) {
    drawForceArrow(ctx, c, left + 32, right - 32, arrowY, toward);
    drawFieldPulse(ctx, c, left + 34, right - 34, arrowY, t, toward);
    if (outcome === 'attract') sparkle(ctx, x, arrowY, 7, c.warning);
    if (o.showResult !== false) pill(ctx, c, OUTCOMES[outcome].short, x, arrowY - 24, { bg: outcomeColor(c, outcome), size: 15 });
  }
}

export function drawChargeBoard(ctx, c, stage, t, age = 3) {
  const cards = [
    { x: 96, label: 'kind A', sign: -1, ids: ['balloon', 'comb', 'silk'] },
    { x: 340, label: 'kind B', sign: 1, ids: ['rod', 'wool'] },
    { x: 584, label: 'neutral', sign: 0, ids: ['plain'] },
  ];
  cards.forEach((card, i) => {
    const y = 154 + (stage > 1 ? 0 : i * 8);
    drawCard(ctx, c, card.x - 84, y, 168, 184, popAt(age, 0.15 + i * 0.18)?.alpha ?? 1);
    const q = popAt(age, 0.15 + i * 0.18);
    if (q) pill(ctx, c, card.label, card.x, y - 5, { bg: card.sign < 0 ? c.s1 : card.sign > 0 ? c.s6 : c.labelMuted, size: 15, ...q });
    drawLabObject(ctx, c, card.sign < 0 ? 'balloon' : card.sign > 0 ? 'rod' : 'plain', card.x - 42, y + 62, 0.34, { showCharge: false });
    if (card.sign) {
      const aura = card.sign < 0 ? c.s1 : c.s6;
      ctx.beginPath();
      ctx.arc(card.x, y + 60, 31 + Math.sin(t * 3 + i) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(aura, 0.28);
      ctx.lineWidth = 3;
      ctx.stroke();
      drawCharge(ctx, c, card.x, y + 60, 23, card.sign);
      pill(ctx, c, card.sign < 0 ? 'negative' : 'positive', card.x, y + 104, { bg: card.sign < 0 ? c.s1 : c.s6, size: 14 });
    } else {
      drawCharge(ctx, c, card.x - 20, y + 60, 17, 1);
      drawCharge(ctx, c, card.x + 20, y + 60, 17, -1);
      ctx.beginPath();
      ctx.arc(card.x, y + 60, 32, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.warning, 0.24);
      ctx.lineWidth = 3;
      ctx.stroke();
      pill(ctx, c, 'balanced', card.x, y + 104, { bg: c.labelMuted, size: 14 });
    }
    pill(ctx, c, card.ids.map((id) => LAB_ITEMS[id].name).join(', '), card.x, y + 145, { bg: c.accent, size: 14 });
  });
}

function thisAge(stage) {
  return stage > 1 ? 3 : 0;
}

export function drawPaperComb(ctx, c, x, y, s, t) {
  drawComb(ctx, c, x, y, s);
  for (let i = 0; i < 6; i++) {
    const px = x - 26 * s + (i % 3) * 22 * s;
    const py = y + 38 + Math.floor(i / 3) * 20 * s;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((i % 2 ? 1 : -1) * (0.3 + 0.08 * Math.sin(t * 2 + i)));
    ctx.beginPath();
    ctx.moveTo(-9 * s, -5 * s);
    ctx.lineTo(8 * s, -7 * s);
    ctx.lineTo(10 * s, 5 * s);
    ctx.lineTo(-7 * s, 7 * s);
    ctx.closePath();
    ctx.fillStyle = darken(c.warning, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-7 * s, -6 * s);
    ctx.lineTo(7 * s, -8 * s);
    ctx.lineTo(8 * s, 2 * s);
    ctx.lineTo(-6 * s, 4 * s);
    ctx.closePath();
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.restore();
  }
}

export function drawPaperBits(ctx, c, x, y, spread, t) {
  for (let i = 0; i < 7; i++) {
    const a = -0.2 + i * 0.26;
    const px = x + Math.cos(a) * spread * (0.7 + i * 0.08);
    const py = y + Math.sin(a) * spread * 0.24 - (i % 2) * 8 - Math.max(0, spread - 30) * 0.15;
    ctx.save();
    if (spread > 38) {
      const dir = px >= x ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(px - dir * Math.min(26, (spread - 38) * 0.28), py + 2);
      ctx.lineTo(px, py);
      ctx.strokeStyle = alpha(i % 2 ? c.warning : c.s2, 0.26);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.translate(px, py);
    ctx.rotate(Math.sin(t * 3 + i) * 0.25);
    ctx.beginPath();
    ctx.moveTo(-7, -4); ctx.lineTo(7, -6); ctx.lineTo(9, 4); ctx.lineTo(-6, 6); ctx.closePath();
    ctx.fillStyle = i % 2 ? c.warning : c.s2;
    ctx.fill();
    ctx.restore();
  }
}

export function drawHairHead(ctx, c, x, y, s, t, up) {
  const skin = mix(c.warning, c.label, 0.45);
  if (up) {
    ctx.beginPath();
    ctx.arc(x, y - 8 * s, 48 * s, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.1 + 0.03 * Math.sin(t * 4));
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * 17 * s;
      const py = y - 63 * s - Math.sin(t * 3 + i) * 4;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.42);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(x + 4, y + 5, 30 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(skin, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 30 * s, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 13 * s, 29 * s, Math.PI, Math.PI * 2);
  ctx.lineTo(x + 27 * s, y + 3 * s);
  ctx.quadraticCurveTo(x + 9 * s, y - 2 * s, x - 28 * s, y + 4 * s);
  ctx.closePath();
  ctx.fillStyle = c.waste;
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * 10 * s, y + 1 * s, 3.2 * s, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + side * 9.5 * s, y - 0.5 * s, 1 * s, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + 10 * s, 10 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const ex = x - 21 * s + i * 10 * s;
    const wave = Math.sin(t * 2.2 + i * 0.8) * (up ? 1.2 : 3.2) * s;
    ctx.beginPath();
    ctx.moveTo(ex + wave * 0.3, y - 28 * s);
    ctx.quadraticCurveTo(ex + wave + (up ? 4 : 14) * s, y - 52 * s, ex + wave * 1.3 + (up ? 0 : 25) * s, y - (up ? 65 : 49) * s);
    ctx.strokeStyle = c.waste;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}
