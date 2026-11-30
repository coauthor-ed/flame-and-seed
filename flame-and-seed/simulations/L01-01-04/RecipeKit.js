/**
 * RecipeKit - the FixedRecipeScene family's shared model and drawing (L01-01-04):
 * a hydrogen jar and an oxygen jar, a spark flask that joins them into water, a
 * beaker of water and a leftover-gas jar, each on Ajji's balance.
 *
 * Model (grains): water is always 1 g hydrogen : 8 g oxygen. In the balls view
 * one white ball is 1/16 g of hydrogen and one red ball is 1 g of oxygen, so each
 * ball stands for the same number of real grains and a water is 2 white + 1 red
 * (1.125 g). The "smooth" what-if world has no grains: any recipe all turns into
 * water and nothing is left over.
 * Not a scene: no class extends a scene base here. Colours from StoryKit.
 */
import {
  alpha, mix, lighten, darken, font, rr, ellipse, blob, sparkle, mulberry32, pill, outBack,
} from '../shared/StoryKit.js';
import { drawBalance, drawJar, jarBox, jarNeck, grams } from '../shared/LabKit.js';
import { atomCol } from '../shared/TugKit.js';

export const H_PER_G = 16;        // white balls per gram of hydrogen
export const O_PER_G = 1;         // red balls per gram of oxygen
export const O_PER_H = 8;         // the recipe, by mass
export const RUN_S = 4.3;         // one combine run, seconds
export const SPARK_AT = 1.75;     // the spark fires
const FLOW_S = 0.7, OUT_AT = 2.45, OUT_S = 0.75;

/** 2 -> "2", 2.5 -> "2.5", 0.125 -> "0.1". */
export function fmt(v) {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

/** What a combine gives. smooth: the no-grains world (everything becomes water). */
export function combine(h, o, smooth = false) {
  if (smooth) return { water: h + o, leftH: 0, leftO: 0, ratio: o / h, mol: 0 };
  const hUsed = Math.min(h, o / O_PER_H);
  const hb = Math.round(h * H_PER_G), ob = Math.round(o * O_PER_G);
  const mol = Math.min(Math.floor(hb / 2), ob);
  return {
    water: hUsed * (1 + O_PER_H), leftH: h - hUsed, leftO: o - hUsed * O_PER_H, ratio: O_PER_H, mol,
    hb, ob, leftHb: hb - 2 * mol, leftOb: ob - mol,
  };
}

// -- Balls and water ---------------------------------------------------------------------

export function ballCol(c, el) {
  return el === 'H' ? atomCol(c, 'H') : c.s6;
}
export function ballR(el, s = 1) {
  return (el === 'H' ? 5 : 8) * s;
}

/** A gas ball: cushion, body, highlight; o.face gives a big one eyes and a smile. */
export function drawBall(ctx, c, el, x, y, r, o = {}) {
  const col = ballCol(c, el);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + Math.max(1.5, r * 0.18), r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 4) {
    ellipse(ctx, x - r * 0.33, y - r * 0.38, r * 0.32, r * 0.19, -0.5);
    ctx.fillStyle = lighten(col, 0.65);
    ctx.fill();
  }
  if (o.face && r >= 12) {
    const ink = darken(col, 0.8);
    const blink = Math.sin((o.t ?? 0) * 1.4 + x * 0.1) > 0.97 ? 0.2 : 1;
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.3, y - r * 0.02, r * 0.11, r * 0.15 * blink);
      ctx.fillStyle = ink;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + s * r * 0.3 + r * 0.04, y - r * 0.08, r * 0.045, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.9);
      ctx.fill();
    }
    ctx.beginPath();
    if (o.mood === 'sad') ctx.arc(x, y + r * 0.45, r * 0.18, 1.15 * Math.PI, 1.85 * Math.PI);
    else ctx.arc(x, y + r * 0.2, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.58, y + r * 0.22, r * 0.14, r * 0.08);
      ctx.fillStyle = mix(col, c.s4, 0.45);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Where a water's two white balls sit around its red one (scale s). */
export function molOffsets(s = 1) {
  const d = 8.6 * s;
  return [[-Math.cos(0.72) * d, Math.sin(0.72) * d], [Math.cos(0.72) * d, Math.sin(0.72) * d]];
}

/** One water as balls: a red with two white ears below. */
export function drawWaterMol(ctx, c, x, y, s = 1, o = {}) {
  for (const [dx, dy] of molOffsets(s)) drawBall(ctx, c, 'H', x + dx, y + dy, ballR('H', s), o);
  drawBall(ctx, c, 'O', x, y, ballR('O', s), o);
}

/** A water drop (the grams view). */
export function drawDrop(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.5);
  ctx.quadraticCurveTo(x + r, y - r * 0.2, x + r, y + r * 0.1);
  ctx.arc(x, y + r * 0.1, r, 0, Math.PI);
  ctx.quadraticCurveTo(x - r, y - r * 0.2, x, y - r * 1.5);
  ctx.closePath();
  ctx.fillStyle = c.water;
  ctx.fill();
  ellipse(ctx, x - r * 0.35, y - r * 0.1, r * 0.22, r * 0.34, 0.3);
  ctx.fillStyle = lighten(c.water, 0.6);
  ctx.fill();
}

// -- Glassware -----------------------------------------------------------------------------

/** Round-bottom spark flask: bulb centre (x, y), radius r; two wires and a spark gap. */
export function drawFlask(ctx, c, x, y, r, spark, t) {
  const neckTop = y - r - 42;
  ctx.beginPath();
  ctx.moveTo(x - 14, neckTop);
  ctx.lineTo(x - 14, y - r * 0.92);
  ctx.arc(x, y, r, -Math.PI / 2 - 0.3, Math.PI * 1.5 + 0.3, true);
  ctx.lineTo(x + 14, neckTop);
  ctx.fillStyle = alpha(c.glass, 0.13);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r - 12, Math.PI * 1.1, Math.PI * 1.4);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.8);
  ctx.stroke();
  // Wires in through the neck, a gap at the centre.
  ctx.strokeStyle = mix(c.labelMuted, c.warning, 0.35);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 6, neckTop - 10); ctx.lineTo(x - 6, y - 6); ctx.lineTo(x - 3, y - 2);
  ctx.moveTo(x + 6, neckTop - 10); ctx.lineTo(x + 6, y - 6); ctx.lineTo(x + 3, y - 2);
  ctx.stroke();
  if (spark > 0) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.1);
    g.addColorStop(0, alpha(c.warning, 0.75 * spark));
    g.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.1, 0, Math.PI * 2);
    ctx.fill();
    sparkle(ctx, x, y, 10 + 12 * spark + 2 * Math.sin(t * 40), alpha(lighten(c.warning, 0.5), spark));
  }
  return { neck: { x, y: neckTop }, outlet: { x, y: y + r } };
}

/** A beaker, bottom at y. level 0..1 of water; returns the inside box. */
export function drawBeaker(ctx, c, x, y, w, h, level) {
  const x0 = x - w / 2, y0 = y - h;
  if (level > 0) {
    const lh = (h - 8) * Math.min(1, level);
    rr(ctx, x0 + 4, y - 4 - lh, w - 8, lh, 6);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.75);
    ctx.fill();
    ctx.fillStyle = lighten(c.water, 0.4);
    ctx.fillRect(x0 + 8, y - 4 - lh, w - 16, 3);
  }
  ctx.beginPath();
  ctx.moveTo(x0 - 4, y0);
  ctx.lineTo(x0, y0 + 6);
  ctx.lineTo(x0, y - 8);
  ctx.quadraticCurveTo(x0, y, x0 + 8, y);
  ctx.lineTo(x0 + w - 8, y);
  ctx.quadraticCurveTo(x0 + w, y, x0 + w, y - 8);
  ctx.lineTo(x0 + w, y0);
  ctx.fillStyle = alpha(c.glass, 0.1);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 10, y0 + 12); ctx.lineTo(x0 + 10, y - 14);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.7);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  return { x0: x0 + 6, x1: x0 + w - 6, y0: y0 + 6, y1: y - 6 };
}

/** A glass delivery tube along a quadratic curve. */
export function drawTube(ctx, c, x0, y0, cx, cy, x1, y1) {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.strokeStyle = alpha(c.glass, 0.55);
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = mix(c.bgDeep, c.glass, 0.18);
  ctx.lineWidth = 4;
  ctx.stroke();
}

/** Smooth gas: a soft cloud filling a box, density k (0..1). */
export function drawFog(ctx, c, box, col, k, t, seed = 1) {
  if (k <= 0) return;
  ctx.save();
  const { x0, x1, y0, y1 } = box;
  const r = (x1 - x0) / 2 - 3;                 // jar shape: a dome over a straight wall
  ctx.beginPath();
  ctx.moveTo(x0 + 3, y1 - 3);
  ctx.lineTo(x0 + 3, y0 + r + 3);
  ctx.arc(x0 + 3 + r, y0 + r + 3, r, Math.PI, 0);
  ctx.lineTo(x1 - 3, y1 - 3);
  ctx.closePath();
  ctx.clip();
  const rnd = mulberry32(seed);
  for (let i = 0; i < 7; i++) {
    const bx = x0 + (x1 - x0) * (0.15 + 0.7 * rnd()), by = y0 + (y1 - y0) * (0.2 + 0.65 * rnd());
    blob(ctx, bx + Math.sin(t * 0.8 + i) * 5, by + Math.cos(t * 0.7 + i * 2) * 4,
      (x1 - x0) * 0.42, (y1 - y0) * 0.3, 7, 0.14, i * 1.7 + t * 0.6);
    ctx.fillStyle = alpha(col, 0.18 * k);
    ctx.fill();
  }
  ctx.restore();
}

// -- The rig -----------------------------------------------------------------------------------

function bez(p0, p1, p2, p3, u) {
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
    v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
  ];
}
const ease = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

/** Grid slots inside a jar box (dome-aware), in a seeded shuffled order. */
function jarSlots(box, gap, seed) {
  const pts = [];
  const cx = (box.x0 + box.x1) / 2, r = (box.x1 - box.x0) / 2;
  for (let y = box.y1 - 16; y > box.y0 + 14; y -= gap) {
    for (let x = box.x0 + 14; x < box.x1 - 12; x += gap) {
      const dy = box.y0 + r - y;
      if (dy > 0 && Math.abs(x - cx) > Math.sqrt(Math.max(0, r * r - dy * dy)) - 14) continue;
      pts.push([x + ((pts.length % 2) ? gap * 0.25 : 0), y]);
    }
  }
  const rnd = mulberry32(seed);
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  return pts;
}

/**
 * The apparatus. L (layout): { hJar: {x, y, w, h}, oJar, flask: {x, y, r},
 * water: {x, y, w, h}, left: {x, y, w, h}, balances: true|false }.
 * view: 'grams' (drops of water) | 'counting' (waters drawn as balls).
 * smooth: the no-grains world (gases are clouds; everything becomes water).
 */
export class RecipeRig {
  constructor(L) {
    this.L = L;
    this.h = 2;
    this.o = 8;
    this.view = 'grams';
    this.smooth = false;
    this.hBox = jarBox(L.hJar.x, L.hJar.y, L.hJar.w, L.hJar.h);
    this.oBox = jarBox(L.oJar.x, L.oJar.y, L.oJar.w, L.oJar.h);
    this.lBox = jarBox(L.left.x, L.left.y, L.left.w, L.left.h);
    this.hSlots = jarSlots(this.hBox, 12, 3);
    this.oSlots = jarSlots(this.oBox, 19, 5);
    this.lSlotsH = jarSlots(this.lBox, 10, 7);
    this.lSlotsO = jarSlots(this.lBox, 17, 9);
    this.set(2, 8);
  }

  set(h, o) {
    this.h = h;
    this.o = o;
    this.reset();
  }

  reset() {
    this.u = -1;
    this.res = combine(this.h, this.o, this.smooth);
    this._build();
  }

  get busy() { return this.u >= 0 && this.u < RUN_S; }
  get done() { return this.u >= RUN_S; }
  get ran() { return this.u >= 0; }

  run() {
    this.reset();
    this.u = 0;
  }

  /** Jump straight to the finished run (a beat reached directly). */
  finish() {
    this.reset();
    this.u = RUN_S;
  }

  /** Advance; returns 'spark' or 'done' on the frame a phase is crossed. */
  step(d) {
    if (!this.busy) return null;
    const was = this.u;
    this.u = Math.min(RUN_S, this.u + d);
    if (was < SPARK_AT && this.u >= SPARK_AT) return 'spark';
    if (this.u >= RUN_S) return 'done';
    return null;
  }

  _build() {
    const { flask } = this.L;
    const r = this.res;
    const hb = this.smooth ? 0 : r.hb, ob = this.smooth ? 0 : r.ob;
    const balls = [];
    const rnd = mulberry32(11);
    for (let i = 0; i < hb; i++) balls.push({ el: 'H', s: this.hSlots[i % this.hSlots.length], mol: -1 });
    for (let i = 0; i < ob; i++) balls.push({ el: 'O', s: this.oSlots[i % this.oSlots.length], mol: -1 });
    // Molecules: red i takes whites 2i and 2i+1.
    // Waters inside the bulb on a sunflower spiral, shrunk to fit when there are many.
    const mol = this.smooth ? 0 : r.mol;
    const rMax = flask.r * 0.68;
    const gap = mol > 0 ? Math.sqrt((Math.PI * rMax * rMax) / mol) : 24;
    this.flaskScale = Math.max(0.55, Math.min(1, gap / 25));
    this.molPos = [];
    for (let m = 0; m < mol; m++) {
      const rad = mol === 1 ? 0 : rMax * Math.sqrt((m + 0.5) / mol), a = m * 2.39996;
      this.molPos.push([flask.x + Math.cos(a) * rad, flask.y - 3 + Math.sin(a) * rad]);
    }
    let hi = 0, oi = 0, li = 0;
    for (const b of balls) {
      const a = rnd() * Math.PI * 2, rad = Math.sqrt(rnd()) * flask.r * 0.72;
      b.loose = [flask.x + Math.cos(a) * rad, flask.y + Math.sin(a) * rad];
      b.d1 = 0.9 * rnd();
      if (b.el === 'O' && oi < mol) { b.mol = oi; b.k = -1; oi++; }
      else if (b.el === 'H' && hi < mol * 2) { b.mol = hi >> 1; b.k = hi & 1; hi++; }
      else b.li = li++;
    }
    // Where each molecule lands in the beaker, and each leftover in the leftover jar.
    const wb = this.waterBox();
    const mc = 5, ms = 0.72;
    this.molEnd = this.molPos.map((_, m) => [
      wb.x0 + 14 + (m % mc) * ((wb.x1 - wb.x0 - 26) / (mc - 1)),
      wb.y1 - 10 - Math.floor(m / mc) * 15,
    ]);
    this.molScale = ms;
    const leftEl = r.leftHb > 0 ? 'H' : 'O';
    const slots = leftEl === 'H' ? this.lSlotsH : this.lSlotsO;
    for (const b of balls) {
      if (b.li != null) b.e = slots[b.li % slots.length];
      b.d2 = b.mol >= 0 ? 0.7 * (b.mol / Math.max(1, mol)) : 0.7 * rnd();
    }
    this.balls = balls;
  }

  waterBox() {
    const w = this.L.water;
    return { x0: w.x - w.w / 2 + 6, x1: w.x + w.w / 2 - 6, y0: w.y - w.h + 6, y1: w.y - 6 };
  }

  /** Fraction of the water (and of the leftovers) that has arrived. */
  arrived() {
    if (!this.ran) return { w: 0, l: 0 };
    if (this.done) return { w: 1, l: 1 };
    const u = this.u - OUT_AT;
    return { w: ease((u - 0.35) / OUT_S), l: ease((u - 0.35) / OUT_S) };
  }

  /** Readings on the two balances (held at 0 until the run ends, then the result). */
  readings() {
    if (!this.done) return { water: 0, left: 0 };
    return { water: this.res.water, left: this.res.leftH + this.res.leftO };
  }

  /** Ball position and whether it is still a free ball at run time u. */
  _ballAt(b, t) {
    const u = this.u;
    const jig = (k) => [Math.sin(t * 1.7 + k * 2.1) * 2, Math.cos(t * 1.3 + k * 1.7) * 2];
    const { flask } = this.L;
    const box = b.el === 'H' ? this.hBox : this.oBox;
    const n = jarNeck(box);
    const neckTop = flask.y - flask.r - 42;
    if (u < 0) { const j = jig(b.s[0] + b.s[1]); return [b.s[0] + j[0], b.s[1] + j[1]]; }
    const f = (u - b.d1) / FLOW_S;
    if (f < 0) { const j = jig(b.s[0] + b.s[1]); return [b.s[0] + j[0], b.s[1] + j[1]]; }
    const bound = b.mol >= 0 ? this._bound(b) : b.loose;
    if (f < 1) return bez(b.s, [n.x, n.y - 50], [flask.x, neckTop - 60], b.loose, ease(f));
    const jn = ease((u - SPARK_AT) / 0.45);
    const inside = [b.loose[0] + (bound[0] - b.loose[0]) * jn, b.loose[1] + (bound[1] - b.loose[1]) * jn];
    const g = (u - OUT_AT - b.d2) / OUT_S;
    if (g <= 0) {
      if (jn > 0 && b.mol >= 0) return inside;
      const j = jig(b.loose[0]);
      return [inside[0] + j[0], inside[1] + j[1]];
    }
    const end = b.mol >= 0 ? this._endBound(b) : b.e;
    const entry = b.mol >= 0 ? [this.L.water.x, this.L.water.y - this.L.water.h - 20] : [this.L.left.x, jarNeck(this.lBox).y - 16];
    if (g < 1) return bez(inside, [flask.x, flask.y + flask.r + 40], [entry[0], entry[1] - 10], end, ease(g));
    if (b.mol >= 0) return end;
    const j = jig(end[0] + end[1]);
    return [end[0] + j[0], end[1] + j[1]];
  }

  _bound(b) {
    const [mx, my] = this.molPos[b.mol];
    if (b.k < 0) return [mx, my];
    const off = molOffsets(this.flaskScale)[b.k];
    return [mx + off[0], my + off[1]];
  }

  _endBound(b) {
    const [mx, my] = this.molEnd[b.mol];
    if (b.k < 0) return [mx, my];
    const off = molOffsets(this.molScale)[b.k];
    return [mx + off[0], my + off[1]];
  }

  /** o: { hideLeft } */
  draw(ctx, c, t, o = {}) {
    const L = this.L;
    const u = this.u;
    const openK = u < 0 ? 0 : 0.42 * Math.min(1, u / 0.3) * (1 - Math.max(0, Math.min(1, (u - 1.9) / 0.3)));
    // Tubes behind the glass.
    const out = { x: L.flask.x, y: L.flask.y + L.flask.r };
    const ln = jarNeck(this.lBox);
    drawTube(ctx, c, out.x - 4, out.y - 2, out.x - 10, L.water.y - L.water.h - 6, L.water.x + 18, L.water.y - L.water.h - 4);
    if (!o.hideLeft) drawTube(ctx, c, out.x + 4, out.y - 2, ln.x - 8, out.y + 6, ln.x, ln.y + 6);
    // Balances first, so the glassware stands on them.
    if (L.balances) {
      const rd = this.readings();
      drawBalance(ctx, c, L.water.x, L.water.y, rd.water, { s: L.bs ?? 0.72 });
      if (!o.hideLeft) drawBalance(ctx, c, L.left.x, L.left.y, rd.left, { s: L.bs ?? 0.72 });
    }
    // Jars: contents, then glass.
    const hk = this.smooth ? this._fogLeft('H') : 0, ok = this.smooth ? this._fogLeft('O') : 0;
    if (this.smooth) {
      drawFog(ctx, c, this.hBox, mix(ballCol(c, 'H'), c.labelMuted, 0.5), hk * Math.min(1, 0.45 + this.h * 0.55), t, 2);
      drawFog(ctx, c, this.oBox, ballCol(c, 'O'), ok * Math.min(1, 0.35 + this.o / 12), t, 4);
    }
    drawJar(ctx, c, this.hBox, 0, { neck: true, open: openK });
    drawJar(ctx, c, this.oBox, 0, { neck: true, open: openK });
    // Flask with its spark.
    const sp = u >= SPARK_AT && u < SPARK_AT + 0.5 ? 1 - (u - SPARK_AT) / 0.5 : 0;
    if (this.smooth && u >= 0) this._drawSmoothFlow(ctx, c, t);
    drawFlask(ctx, c, L.flask.x, L.flask.y, L.flask.r, sp, t);
    // Beaker and leftover jar.
    const ar = this.arrived();
    const counting = this.view === 'counting' && !this.smooth;
    const level = counting ? 0 : (this.res.water / 30) * ar.w;
    drawBeaker(ctx, c, L.water.x, L.water.y, L.water.w, L.water.h, level);
    // Balls.
    if (!this.smooth) this._drawBalls(ctx, c, t, counting);
    if (!o.hideLeft) drawJar(ctx, c, this.lBox, 0, { neck: true, open: u >= OUT_AT && u < RUN_S - 0.3 ? 0.42 : 0 });
  }


  _fogLeft() {
    if (this.u < 0) return 1;
    return 1 - ease(this.u / 1.5);
  }

  _drawSmoothFlow(ctx, c, t) {
    const L = this.L;
    const u = this.u;
    const neckTop = L.flask.y - L.flask.r - 42;
    // Two ribbons of cloud into the flask.
    for (const [el, box] of [['H', this.hBox], ['O', this.oBox]]) {
      const n = jarNeck(box);
      const col = ballCol(c, el);
      for (let i = 0; i < 14; i++) {
        const f = (u - i * 0.07) / 1.1;
        if (f < 0 || f > 1) continue;
        const [x, y] = bez([n.x, n.y + 10], [n.x, n.y - 50], [L.flask.x, neckTop - 60], [L.flask.x, L.flask.y], ease(f));
        blob(ctx, x, y, 12, 10, 6, 0.15, i + t);
        ctx.fillStyle = alpha(col, 0.35);
        ctx.fill();
      }
    }
    // The flask's cloud, then it turns to water that runs to the beaker.
    const fill = ease(u / 1.4) * (1 - ease((u - SPARK_AT) / 0.6));
    if (fill > 0) {
      const b = { x0: L.flask.x - L.flask.r, x1: L.flask.x + L.flask.r, y0: L.flask.y - L.flask.r, y1: L.flask.y + L.flask.r };
      ctx.save();
      ctx.beginPath();
      ctx.arc(L.flask.x, L.flask.y, L.flask.r - 3, 0, Math.PI * 2);
      ctx.clip();
      drawFog(ctx, c, b, mix(ballCol(c, 'H'), ballCol(c, 'O'), 0.5), fill, t, 6);
      ctx.restore();
    }
    const g = (u - OUT_AT) / (OUT_S + 0.7);
    if (g > 0 && g < 1) {
      for (let i = 0; i < 8; i++) {
        const f = g * 1.4 - i * 0.06;
        if (f < 0 || f > 1) continue;
        const [x, y] = bez([L.flask.x, L.flask.y + L.flask.r], [L.flask.x, L.flask.y + L.flask.r + 40],
          [L.water.x, L.water.y - L.water.h - 30], [L.water.x, L.water.y - 20], ease(f));
        drawDrop(ctx, c, x, y, 6);
      }
    }
  }

  _drawBalls(ctx, c, t, counting) {
    const u = this.u;
    const pos = this.balls.map((b) => this._ballAt(b, t));
    // Grams view: after the spark, each water travels as one drop and pools in the beaker.
    const dropped = !counting && u >= SPARK_AT + 0.3;
    const molDrawn = new Set();
    this.balls.forEach((b, i) => {
      const [x, y] = pos[i];
      if (b.mol >= 0 && dropped) {
        if (b.k >= 0 || molDrawn.has(b.mol)) return;
        molDrawn.add(b.mol);
        const g = (u - OUT_AT - b.d2) / OUT_S;
        if (g >= 1) return;                        // pooled into the beaker's water
        const k = ease((u - SPARK_AT - 0.3) / 0.3);
        drawBall(ctx, c, 'O', x, y, ballR('O') * (1 - k));
        drawDrop(ctx, c, x, y, 3 + 4 * k);
        return;
      }
      let s = 1;
      if (b.mol >= 0 && u >= SPARK_AT) {
        const g = Math.max(0, Math.min(1, (u - OUT_AT - b.d2) / OUT_S));
        const joined = 1 + (this.flaskScale - 1) * ease((u - SPARK_AT) / 0.45);
        s = joined + (this.molScale - joined) * g;
      }
      drawBall(ctx, c, b.el, x, y, ballR(b.el, s));
    });
  }
}

// -- Cards and chips ---------------------------------------------------------------------------

/** "hydrogen 2 g" chip with its ball, left-anchored at x; returns the chip rect. */
export function gasChip(ctx, c, el, g, x, y, o = {}) {
  const name = el === 'H' ? 'hydrogen' : 'oxygen';
  const text = `${name} ${fmt(g)} g`;
  return pill(ctx, c, text, x, y, { bg: el === 'H' ? c.labelMuted : c.s6, size: 15, ...o });
}

/** The run log card: header plus the last rows [{h, o, water, leftH, leftO}]. */
export function drawLog(ctx, c, x, y, w, rows, o = {}) {
  const rowH = 34, n = o.max ?? 6;
  const h = 58 + n * rowH + 8;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, o.title ?? 'your runs', x + 14, y, { bg: c.labelMuted, size: 14, align: 'left' });
  // Column heads: H + O in, water out, left over.
  const hy = y + 32;
  drawBall(ctx, c, 'H', x + 24, hy, 6);
  drawBall(ctx, c, 'O', x + 44, hy, 8);
  drawDrop(ctx, c, x + 132, hy + 2, 7);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('in (g)', x + 58, hy + 1);
  ctx.fillText('left', x + 176, hy + 1);
  const shown = rows.slice(-n);
  shown.forEach((r, i) => {
    const ry = y + 66 + i * rowH;
    const last = i === shown.length - 1;
    if (last && o.highlight) {
      rr(ctx, x + 6, ry - rowH / 2 + 2, w - 12, rowH - 4, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.16);
      ctx.fill();
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.fillText(`${fmt(r.h)} + ${fmt(r.o)}`, x + 16, ry + 1);
    ctx.fillText(fmt(r.water), x + 124, ry + 1);
    const none = r.leftH < 0.01 && r.leftO < 0.01;
    const txt = none ? 'none' : r.leftH > 0.01 ? `H ${fmt(r.leftH)}` : `O ${fmt(r.leftO)}`;
    const bg = none ? c.good : r.leftH > 0.01 ? c.labelMuted : c.s6;
    pill(ctx, c, txt, x + 172, ry + 1, { bg, size: 14, align: 'left' });
  });
  if (!rows.length) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'center';
    ctx.fillText('runs land here', x + w / 2, y + 66 + rowH);
  }
  return { h };
}

/** A small panel card with a title chip (for the explain beats). */
export function drawBoard(ctx, c, x, y, w, h, title, a = 1, titleBg) {
  ctx.save();
  ctx.globalAlpha *= a;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) pill(ctx, c, title, x + 14, y, { bg: titleBg ?? c.labelMuted, size: 14, align: 'left' });
  ctx.restore();
}

/** Plain label text on a card (left aligned). */
export function cardText(ctx, c, text, x, y, o = {}) {
  ctx.fillStyle = o.muted ? c.labelMuted : c.label;
  ctx.font = font(c, o.weight ?? 800, o.size ?? 15, o.display);
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

/** Big tick or cross mark. */
export function drawMark(ctx, c, ok, x, y, s = 1) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [col, dy] of [[darken(ok ? c.good : c.bad, 0.35), 3], [ok ? c.good : c.bad, 0]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (ok) {
      ctx.moveTo(x - 12 * s, y + dy); ctx.lineTo(x - 3 * s, y + 9 * s + dy); ctx.lineTo(x + 14 * s, y - 10 * s + dy);
    } else {
      ctx.moveTo(x - 11 * s, y - 11 * s + dy); ctx.lineTo(x + 11 * s, y + 11 * s + dy);
      ctx.moveTo(x + 11 * s, y - 11 * s + dy); ctx.lineTo(x - 11 * s, y + 11 * s + dy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export { grams, outBack };
