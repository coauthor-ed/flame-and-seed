/**
 * TwoRoomsKit - the two rooms with a door between them, drawn and modelled once
 * for Book III.6 (L03-06-04 introduces them, L03-06-05 pushes them). People are
 * molecules and the door is the reaction: a person crosses each way at a rate set
 * by how many are in that room and how easy the door is that way. The split stands
 * where the two crossing rates match, so the rooms look still while everyone keeps
 * walking - and a push moves the split only until they match again.
 *
 * The reaction drawn is CO2(g) + water <-> carbonic acid(aq): the reactant room
 * holds the gas, the product room holds what has dissolved. That is the fizzy
 * bottle the lesson opens with, and it is what makes the two direction rules true
 * at once - dissolving gives out heat, so warming pushes the gas back out, and only
 * one side is a gas, so squeezing pushes the gas in.
 *
 * The model's own numbers (none of these are on any slide):
 *   people        N0 = 20 to start with, all in the reactant room
 *   door          K0 = 0.18 crossings per second per person, each way, at 25 C
 *   temperature   Arrhenius, Ea(forward) 20 kJ/mol and Ea(reverse) 60 kJ/mol, so the
 *                 forward step gives out 40 kJ/mol. T_ROOM 25, T_HOT 40, T_COLD 4.
 *                 Warming therefore multiplies the reverse rate by more than the
 *                 forward one, and the gas comes back out of the water.
 *   squeeze       the whole building narrows and the forward door opens SQ_F = 1.9x
 *                 (only the reactant side is a gas, so pressure pushes it right)
 *   pushes        ADD 8 people in, TAKE 4 out, plus a drain for continuous removal
 *   the job       the product room above TARGET = 10 people for JOB_S = 20 s, which
 *                 the slide calls two minutes; while it runs the sim takes product
 *                 away at LEAK = 0.91 a second, so holding the line needs a top-up
 *   frozen        the what-if world of L03-06-05: the two rates are pinned at the
 *                 values they had, so nothing a push does can move the split again
 *
 * Colours come from the theme only: c.s1 is the gas room, c.s2 the dissolved room,
 * c.warning the target line, c.accent the standing split. Not a scene: no class.
 */
import {
  rr, ellipse, alpha, mix, lighten, darken, font, pill, mulberry32, drawShelf,
} from '../shared/StoryKit.js';

// -- The building, in design coordinates (the scene's 680 x 520 stage) --------------------
export const L = {
  x0: 56, x1: 624,            // the outer walls
  roofY: 78, ceilY: 96,       // roof slab, then the room ceiling
  floorY: 292,                // the plank the building stands on
  wallL: 316, wallR: 364,     // the wall with the door in it
  doorY0: 150, doorY1: 240,   // the doorway
  crossY: 195,                // the line a crossing walks along
  cols: 5, rowPitch: 31, colPitch: 46, r: 11,
  baseY: 272,                 // the centre of the bottom row of people
  cardY: 348, cardH: 152,     // the two cards under the building
  cardLX: 36, cardRX: 346, cardW: 298,
  rows: 6,
};
/** Top of the second row of people: where TARGET people reach. */
export const TARGET_Y = L.baseY - L.rowPitch - L.r - 4;
L.peopleMax = L.cols * L.rows;
export const ROOM_CAP = L.peopleMax;

/** The inner box of one room, narrowed by the squeeze. side 0 = reactants, 1 = products. */
export function roomBox(side, sq = 0) {
  const inset = 6 + 20 * sq;
  const x0 = side === 0 ? L.x0 + inset : L.wallR + inset;
  const x1 = side === 0 ? L.wallL - inset : L.x1 - inset;
  return { x0, x1, cx: (x0 + x1) / 2, w: x1 - x0 };
}
export function roomPitch(sq = 0) {
  return Math.min(L.colPitch, (roomBox(0, sq).w - 44) / (L.cols - 1));
}
/** Where the i-th person of a room stands (row-major from the floor). */
export function pileAt(i, side, sq = 0, wob = 0) {
  const b = roomBox(side, sq);
  const p = roomPitch(sq);
  const col = i % L.cols;
  const row = Math.floor(i / L.cols);
  return {
    x: b.cx + (col - (L.cols - 1) / 2) * p + Math.sin(wob * 1.7 + i * 2.1) * 1.2,
    y: L.baseY - row * L.rowPitch - Math.cos(wob * 1.3 + i * 1.7) * 1.0,
  };
}

// -- The model's numbers ------------------------------------------------------------------
export const N0 = 20;
export const K0 = 0.18;              // crossings per second per person, each way, at 25 C
export const EA_F = 20000;           // J per mole, the forward (dissolving) step
export const EA_R = 60000;           // J per mole, the reverse step
export const T_ROOM = 25, T_HOT = 40, T_COLD = 4;
export const SQ_F = 1.9;             // how much harder the forward door is when squeezed
export const ADD = 8, TAKE = 4;
export const TARGET = 10;
export const JOB_S = 20;             // "two minutes", compressed
export const LEAK = 0.91;            // product taken away per second while the job runs
export const CROSS_S = 0.34;         // one crossing, end to end; short, so few are ever in the door
export const OUT_S = 0.9;            // one removal walking off

/** Arrhenius factor for an activation energy at T (C), normalised to 1 at 25 C. */
export function arr(Ea, T) {
  return Math.exp(-(Ea / 8.314) * (1 / (T + 273.15) - 1 / 298.15));
}
export function cLabel(C) { return `${Math.round(C)} \u00b0C`; }
export function clockChip(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// -- The model ----------------------------------------------------------------------------
export class Rooms {
  constructor(o = {}) {
    this.rnd = mulberry32(o.seed ?? 11);
    this.nL = o.nL ?? N0;
    this.nR = o.nR ?? 0;
    this.T = T_ROOM; this.Tgo = T_ROOM;
    this.sq = 0; this.sqGo = 0;
    this.drain = 0; this.drainGo = 0;
    this.frozen = false; this.f0 = 0; this.r0 = 0;
    this.t = 0;
    this.walk = [];          // people in the doorway
    this.out = [];           // people walking off for good
    this.puff = [];          // added people falling in through the roof
    this.accF = 0; this.accR = 0; this.accD = 0;
    this.nBar = this.nL + this.nR;     // the head-count, filtered: the doorway wobbles, this does not
    this.made = 0; this.lost = 0;      // tallies, so the books balance
    this.jitter = Array.from({ length: 48 }, () => ({
      dx: (this.rnd() - 0.5) * 6, dy: (this.rnd() - 0.5) * 4, ph: this.rnd() * 6.283,
    }));
  }

  /** People in a room. */
  get total() { return this.nL + this.nR; }
  /** People in the system: the two rooms plus whoever is in the doorway. */
  get all() { return this.nL + this.nR + this.walk.length; }
  /** People heading for the left room, counting the ones still crossing. */
  get inL() { let n = this.nL; for (const w of this.walk) if (w.dir < 0) n += 1; return n; }
  get inR() { let n = this.nR; for (const w of this.walk) if (w.dir > 0) n += 1; return n; }
  /**
   * The flows to read out: people per second crossing each way, counting the ones
   * already in the doorway, so the two numbers agree while the split stands still.
   */
  get flowF() { return this.frozen ? this.f0 : this.kf * this.inL; }
  get flowR() { return this.frozen ? this.r0 : this.kr * this.inR; }
  /** Forward door constant: bigger when warm (dissolving is exothermic, so it is the reverse that gains most). */
  get kf() { return K0 * arr(EA_F, this.T) * (1 + (SQ_F - 1) * this.sq); }
  get kr() { return K0 * arr(EA_R, this.T); }
  fwd() { return this.frozen ? this.f0 : this.kf * this.nL; }
  rev() { return this.frozen ? this.r0 : this.kr * this.nR; }
  /**
   * True while the split is standing still. The rooms hold whole people, so the
   * two rates can only agree to within a crossing and a half; the counts still
   * wobble by one, which is what a room of people looks like at equilibrium.
   */
  get balanced() { return Math.abs(this.fwd() - this.rev()) < 1.5 * Math.max(this.kf, this.kr); }

  /**
   * The split the rooms will settle at: rates balance, kf*nL = kr*nR (+ the drain).
   * A frozen world has none: it keeps whatever split it was frozen on.
   */
  standingSplit() {
    if (this.frozen) return this.inR;
    const kf = this.kf, kr = this.kr, N = this.nBar;
    return Math.max(0, Math.min(N, (kf * N - this.drain) / (kf + kr)));
  }
  /** The same split, ignoring the drain: what the last push alone did. */
  pushSplit() {
    if (this.frozen) return this.inR;
    const kf = this.kf, kr = this.kr, N = this.nBar;
    return Math.max(0, Math.min(N, (kf * N) / (kf + kr)));
  }

  reset(nL = N0, nR = 0) {
    this.nL = nL; this.nR = nR;
    this.T = T_ROOM; this.Tgo = T_ROOM;
    this.sq = 0; this.sqGo = 0;
    this.drain = 0; this.drainGo = 0;
    this.frozen = false; this.f0 = 0; this.r0 = 0;
    this.walk = []; this.out = []; this.puff = [];
    this.accF = 0; this.accR = 0; this.accD = 0;
    this.nBar = nL + nR;
    this.made = 0; this.lost = 0;
  }

  add(n = ADD) {
    n = Math.max(0, Math.min(n, ROOM_CAP - this.nL));   // a room only holds ROOM_CAP people
    if (!n) return 0;
    const room = Math.max(0, Math.min(1, n / ADD));
    for (let i = 0; i < n; i++) {
      this.nL += 1; this.made += 1;
      this.puff.push({ x: roomBox(0, this.sq).cx + (this.rnd() - 0.5) * 90, y: L.ceilY - 6, vy: 40 + this.rnd() * 30, u: 0 });
    }
    return n;
  }
  take(n = TAKE) {
    let k = 0;
    for (let i = 0; i < n && this.nR > 0; i++) {
      this.nR -= 1; this.lost += 1; k += 1;
      this.out.push({ u: 0, y: L.doorY0 + 12 + this.rnd() * (L.doorY1 - L.doorY0 - 24) });
    }
    return k;
  }
  heat() { this.Tgo = T_HOT; }
  cool() { this.Tgo = T_COLD; }
  squeeze(on) { this.sqGo = on ? 1 : 0; }
  drainOn(rate) { this.drainGo = rate; }
  /** Pin both rates where they stand: the world of L03-06-05, where pushes do nothing. */
  freeze() { this.f0 = this.kf * this.nL; this.r0 = this.kr * this.nR; this.frozen = true; }
  thaw() { this.frozen = false; this.f0 = 0; this.r0 = 0; }

  step(d) {
    this.t += d;
    this.nBar += (this.all - this.nBar) * Math.min(1, d / 1.2);
    this.T += (this.Tgo - this.T) * Math.min(1, d * 3.2);
    this.sq += (this.sqGo - this.sq) * Math.min(1, d * 4.5);
    this.drain += (this.drainGo - this.drain) * Math.min(1, d * 1.8);

    this.accF += this.fwd() * d;
    this.accR += this.rev() * d;
    let nf = Math.floor(this.accF), nr = Math.floor(this.accR);
    this.accF -= nf; this.accR -= nr;
    for (let i = 0; i < nf && this.nL > 0; i++) {
      this.nL -= 1;
      this.walk.push({ u: 0, dir: 1, y: L.crossY - 26 + this.rnd() * 52 });
    }
    for (let i = 0; i < nr && this.nR > 0; i++) {
      this.nR -= 1;
      this.walk.push({ u: 0, dir: -1, y: L.crossY - 26 + this.rnd() * 52 });
    }
    for (const wk of this.walk) wk.u += d / CROSS_S;
    const landed = this.walk.filter((wk) => wk.u >= 1);
    this.walk = this.walk.filter((wk) => wk.u < 1);
    for (const wk of landed) { if (wk.dir > 0) this.nR += 1; else this.nL += 1; }

    if (this.drain > 0.002) {
      this.accD += this.drain * d;
      const k = Math.floor(this.accD);
      this.accD -= k;
      for (let i = 0; i < k && this.nR > 0; i++) {
        this.nR -= 1; this.lost += 1;
        this.out.push({ u: 0, y: L.doorY0 + 12 + this.rnd() * (L.doorY1 - L.doorY0 - 24) });
      }
    }
    for (const o of this.out) o.u += d / OUT_S;
    this.out = this.out.filter((o) => o.u < 1);
    for (const p of this.puff) { p.vy += 900 * d; p.y += p.vy * d; p.u += d; }
    this.puff = this.puff.filter((p) => p.y < L.floorY - 4);
  }
}

// -- Drawing ------------------------------------------------------------------------------

/** One of the little people: flat fill, a darker cushion under it, a highlight, two eyes. */
export function drawPerson(ctx, c, x, y, r, col, o = {}) {
  const squash = o.squash ?? 1;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.18, r * 1.02, r * 0.96, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  const er = Math.max(1.4, r * 0.15);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + s * r * 0.3, y - r * 0.06, er, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  if (r >= 10) {
    ctx.beginPath();
    ctx.arc(x, y + r * 0.1, r * 0.24, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.tag) {
    ctx.beginPath();
    ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

/**
 * The whole building: roof, walls, the two room panels, the door, the target band
 * and the floor plank. o: { left, right, sq, T, target, glow, standAt }.
 */
export function drawBuilding(ctx, c, o) {
  const sq = o.sq || 0;
  const lb = roomBox(0, sq), rb = roomBox(1, sq);

  // Roof slab and the outer shell. A squeeze narrows the whole building, roof and all.
  const rw = (L.x1 - L.x0) + 24 - 20 * sq;
  rr(ctx, L.x0 - 12 + 10 * sq, L.roofY + 5, rw, 18, 8);
  ctx.fillStyle = darken(mix(c.wood, c.bgSurface, 0.45), 0.4);
  ctx.fill();
  rr(ctx, L.x0 - 12 + 10 * sq, L.roofY, rw, 18, 8);
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.45);
  ctx.fill();

  // Room panels. The gas room takes a red glow when the bottle is warm, because that
  // is the side the reaction takes heat in on the way back out.
  for (const [b, col, side] of [[lb, c.s1, 0], [rb, c.s2, 1]]) {
    const hot = side === 0 && o.T > T_ROOM + 0.5 ? (o.T - T_ROOM) / (T_HOT - T_ROOM) : 0;
    rr(ctx, b.x0, L.ceilY, b.w, L.floorY - L.ceilY, 9);
    ctx.fillStyle = hot > 0.02 ? mix(mix(c.bgSurface, c.s1, 0.14), c.flame, 0.3 * hot) : mix(c.bgSurface, col, 0.14);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Heat is drawn as a glow and a shimmer on the side that takes it in, as the Lens says.
  const glow = o.T > T_ROOM + 0.5 ? (o.T - T_ROOM) / (T_HOT - T_ROOM) : 0;
  if (glow > 0.02) {
    ctx.save();
    ctx.globalAlpha *= 0.35 + 0.45 * glow;
    ctx.strokeStyle = c.flame;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const bx = lb.cx - 40 + i * 40;
      const u = ((o.t ?? 0) * 0.5 + i / 3) % 1;
      const by = L.floorY - 12 - u * (L.floorY - L.ceilY - 26);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 7, by - 9, bx, by - 18);
      ctx.quadraticCurveTo(bx - 7, by - 27, bx, by - 36);
      ctx.stroke();
    }
    ctx.restore();
  }

  // The band under the target line: everything under it counts as below the line.
  if (o.target) {
    rr(ctx, rb.x0 + 1, TARGET_Y, rb.w - 2, L.floorY - TARGET_Y - 2, 8);
    ctx.fillStyle = mix(c.bgSurface, c.warning, 0.26);
    ctx.fill();
  }
  // The target line itself, drawn as a stroke so it is never mistaken for a panel.
  if (o.target) {
    ctx.save();
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.setLineDash([11, 7]);
    ctx.beginPath();
    ctx.moveTo(rb.x0 - 6, TARGET_Y);
    ctx.lineTo(rb.x1 + 6, TARGET_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(rb.x1 + 6, TARGET_Y, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.restore();
  }

  // The wall with a doorway recessed into it.
  const wall = mix(c.raised, c.bgSurface, 0.2);
  const ww = L.wallR - L.wallL, wh = L.floorY - L.ceilY;
  rr(ctx, L.wallL, L.ceilY + 4, ww, wh, 6);
  ctx.fillStyle = darken(wall, 0.4);
  ctx.fill();
  rr(ctx, L.wallL, L.ceilY, ww, wh, 6);
  ctx.fillStyle = wall;
  ctx.fill();
  rr(ctx, L.wallL + 4, L.ceilY + 5, ww - 8, wh - 10, 4);
  ctx.fillStyle = lighten(wall, 0.14);
  ctx.fill();
  rr(ctx, L.wallL + 7, L.doorY0, ww - 14, L.doorY1 - L.doorY0, 4);
  ctx.fillStyle = mix(c.bgDeep, wall, 0.45);
  ctx.fill();
  ctx.strokeStyle = darken(wall, 0.55);
  ctx.lineWidth = 3;
  ctx.stroke();

  // The two crossing arrows in the doorway; each stroke is as thick as its rate.
  const f = o.fwd ?? 0, r = o.rev ?? 0;
  arrow(ctx, 306, L.doorY0 + 24, 374, L.doorY0 + 24, 2 + 4 * Math.min(1, f / 5), c.s2);
  arrow(ctx, 374, L.doorY1 - 24, 306, L.doorY1 - 24, 2 + 4 * Math.min(1, r / 5), c.s1);

  drawShelf(ctx, c, 30, 650, L.floorY);
}

/** A chunky arrow from (x1,y1) to (x2,y2); the width is the rate. */
export function arrow(ctx, x1, y1, x2, y2, w, col) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const hl = Math.min(len * 0.4, w * 2.6 + 6);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(a) * hl * 0.7, y2 - Math.sin(a) * hl * 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.5) * hl, y2 - Math.sin(a - 0.5) * hl);
  ctx.lineTo(x2 - Math.cos(a + 0.5) * hl, y2 - Math.sin(a + 0.5) * hl);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Every person standing in a room, newest last so it pops in. */
export function drawPile(ctx, c, n, side, col, sq, t, o = {}) {
  const jit = o.jitter;
  for (let i = 0; i < Math.min(n, L.peopleMax); i++) {
    const p = pileAt(i, side, sq);
    const j = jit[i % jit.length];
    const newest = i === n - 1;
    const pop = newest ? 1 + 0.18 * Math.max(0, 1 - (o.age ?? 9) * 2.4) : 1;
    drawPerson(ctx, c, p.x + j.dx, p.y + j.dy, L.r * pop, col, {
      squash: 1 + 0.03 * Math.sin(t * 2.2 + j.ph),
      tag: o.tagged === i,
    });
  }
}

/** People in the doorway, the ones walking off, and the ones falling in. */
export function drawTraffic(ctx, c, rm, t) {
  for (const wk of rm.walk) {
    const x = wk.dir > 0 ? 300 + 80 * Math.min(1, wk.u) : 380 - 80 * Math.min(1, wk.u);
    drawPerson(ctx, c, x, wk.y + Math.sin(wk.u * Math.PI) * -4, L.r * 0.92, wk.dir > 0 ? c.s2 : c.s1);
  }
  for (const o of rm.out) {
    const x = L.x1 - 20 + o.u * 78;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - o.u * o.u);
    drawPerson(ctx, c, x, o.y, L.r * (1 - o.u * 0.3), c.s2);
    ctx.restore();
  }
  for (const p of rm.puff) {
    drawPerson(ctx, c, p.x, p.y, L.r * 0.9, c.s1);
  }
}

/** The outlet: product pulled out of the product room as fast as it forms. */
export function drawOutlet(ctx, c, x, y, rate, t) {
  if (rate < 0.3) return;
  const n = Math.min(6, Math.max(2, Math.round(rate * 1.1)));
  for (let i = 0; i < n; i++) {
    const u = (t * rate * 0.35 + i / n) % 1;
    const px = x + u * 42, py = y + ((i % 3) - 1) * 15 + Math.sin(u * 7 + i) * 2;
    ctx.beginPath();
    ctx.arc(px, py, 4.5 * (1 - u * 0.55), 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s2, 0.95 * (1 - u));
    ctx.fill();
  }
}

/**
 * A tiny two-room diagram for the four-rule cards. Each card draws its own answer,
 * so the four are four pictures and not one picture four times. The rooms keep the
 * colours of the building above them (c.s1 the gas room, c.s2 the dissolved room),
 * and the mark over the top is the push that card is about. n.k picks which one.
 */
export function drawMini(ctx, c, x, y, w, h, n) {
  const k = n.k;
  // the squeeze card draws a visibly narrower building; the other three fill the card
  const bw = k === 'sq' ? w - 18 : w;
  const bx = x + (w - bw) / 2;
  const half = bw / 2;
  const dot = (px, py, col, a = 1) => {
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.beginPath();
    ctx.arc(px, py + 1.5, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  };
  for (const side of [0, 1]) {
    rr(ctx, bx + side * half + 1, y, half - 3, h, 5);
    // the gas room takes the red glow on the heat card, the way the building does
    ctx.fillStyle = k === 'heat' && side === 0
      ? mix(mix(c.bgSurface, c.s1, 0.16), c.flame, 0.28)
      : mix(c.bgSurface, side === 0 ? c.s1 : c.s2, 0.16);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // 'remove something' is the only card that leaves the product room short
  const nA = 3, nB = k === 'take' ? 1 : 2;
  for (let i = 0; i < nA; i++) dot(bx + half * 0.5, y + 20 + i * 12, c.s1);
  for (let i = 0; i < nB; i++) dot(bx + half * 1.5, y + 20 + i * 12, c.s2);

  if (k === 'add') {
    // a burst of reactant dropping in through the roof, and the reaction running on
    // to use it up
    arrow(ctx, bx + half * 0.5, y - 6, bx + half * 0.5, y + 2, 3, c.s1);
    arrow(ctx, bx + half * 0.7, y + 9, bx + half * 1.3, y + 9, 3, c.s2);
  } else if (k === 'take') {
    // one walking out through the wall, and the reaction making another to replace it
    arrow(ctx, bx + half * 0.7, y + 9, bx + half * 1.3, y + 9, 3, c.s2);
    dot(bx + half + 7, y + 36, c.s2);
    dot(bx + bw + 13, y + 26, c.s2, 0.85);
    dot(bx + bw + 23, y + 26, c.s2, 0.45);
    dot(bx + bw + 31, y + 26, c.s2, 0.2);
  } else if (k === 'heat') {
    // the glow sits on the gas room: the side that takes the heat in on the way back out
    for (const dx of [-9, 9]) {
      const px = bx + half * 0.5 + dx;
      ctx.beginPath();
      ctx.moveTo(px, y + 17);
      ctx.quadraticCurveTo(px + 4, y + 11, px, y + 5);
      ctx.quadraticCurveTo(px - 4, y + 1, px, y - 3);
      ctx.strokeStyle = c.flame;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  } else if (k === 'sq') {
    // the walls coming in on the building
    for (const [wx, dir] of [[bx - 6, -1], [bx + bw + 6, 1]]) {
      arrow(ctx, wx + dir * 7, y + h / 2, wx - dir * 4, y + h / 2, 3, c.warning);
    }
  }
}

/** A panel card with the 3px lift; text on it must be c.label or a bright series colour. */
export function drawPanel(ctx, c, x, y, w, h, title) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (!title) return;
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 14, y + 18);
}

/** A label / value row inside a panel. */
export function panelRow(ctx, c, x, y, w, label, value, col) {
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 14, y);
  ctx.fillStyle = col ?? c.label;
  ctx.font = font(c, 800, 17, true);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 14, y);
}

/** A horizontal progress bar inside a panel. */
export function panelBar(ctx, c, x, y, w, k, col) {
  rr(ctx, x, y, w, 12, 6);
  ctx.fillStyle = c.raised;
  ctx.fill();
  const f = Math.max(0, Math.min(1, k)) * w;
  if (f > 3) {
    rr(ctx, x, y, f, 12, 6);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/** The job card under the building: the clock, the level, and the verdict. */
export function drawJob(ctx, c, x, y, w, h, o) {
  drawPanel(ctx, c, x, y, w, h, 'your job: 2 min in 20 s');
  panelBar(ctx, c, x + 14, y + 30, w - 28, o.k, o.done ? c.good : c.accent);
  panelRow(ctx, c, x + 14, y + 62, w - 28, 'held', `${clockChip(o.held)} / ${clockChip(JOB_S)}`, c.label);
  panelRow(ctx, c, x + 14, y + 90, w - 28, 'level it settles at', `${o.level}`, o.level > TARGET ? c.good : c.warning);
  const bg = o.done ? c.good : o.level > TARGET ? c.s1 : c.warning;
  const word = o.done ? 'held for two minutes'
    : o.level > TARGET ? 'above the line'
      : o.level > TARGET - 0.8 ? 'right on the line' : 'below the line';
  pill(ctx, c, word, x + w / 2, y + 122, { bg, size: 15 });
}
