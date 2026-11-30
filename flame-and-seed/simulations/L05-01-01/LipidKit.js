/**
 * LipidKit - the wall that builds itself, for Book V.1 (L05-01-01, "Lipid drop").
 * Not a scene: no scene class, no course prose.
 *
 * The whole family turns on one shape. A molecule here is a charged head with
 * one or two oily tails:
 *
 *   soap          head + 1 tail    packs into a micelle: a solid ball, tails
 *                                 pointing to a centre, nothing inside.
 *   phospholipid head + 2 tails  packs into a bilayer: two rows shoulder to
 *                                 shoulder, tails to tails, heads out on both
 *                                 faces. A flat strip still shows oily tails at
 *                                 its two edges, so it curls until the edges
 *                                 meet, and the closed ring is a bubble with
 *                                 water inside and water outside.
 *
 *   Membrane      the geometry of that strip: n slots on a circular arc whose
 *                 total angle is 2*pi*close. close = 0 is a flat strip, close = 1
 *                 is a closed ring, and everything between is the curl.
 *   Drop          the tank rig: the Crowd of water dots, molecules falling in
 *                 off the surface and easing into their slots, micelles for the
 *                 one-tailed kind, and the closing of the strip.
 *   drawSection   the magnified slice of wall the observe scene cuts open.
 *
 * Colours come from theme tokens only. The head, the tails, the glass tank and
 * the counter are Book IV.3's soap kit, so the soap looks the same here as it
 * did when Kabir washed the pan.
 *
 * Units: px and seconds. At s = 1 a molecule is a head of r 7 plus a tail of 15,
 * so about 22 px end to end, and neighbouring slots on a wall are 21 px apart.
 * A real phospholipid is 2.5 nm across, so this drawing stands for roughly
 * 25,000 times life size on a 680 px canvas; the slide once claimed "a hundred
 * million times", which would need a 25 cm molecule, and now says "tens of
 * thousands" instead. The figure is left off the Lens card (see the log).
 */
import {
  mix, alpha, lighten, darken, rr, ellipse, blob, font, pill, outBack, mulberry32,
} from '../shared/StoryKit.js';
import { headCol, tailCol, drawHead, drawTank, drawCounter, tick, COUNTER_Y } from '../L04-03-04/SoapKit.js';

const TAU = Math.PI * 2;

export { drawTank, drawCounter, tick, headCol, tailCol, COUNTER_Y };

// -- The molecule ----------------------------------------------------------------

/** Head radius, tail length and tail width at scale s. */
export const LIP = { head: 7, tail: 15, tailW: 5, spread: 0.34, slot: 21 };

/** Shortest signed turn from a to b. */
export function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

/**
 * One amphiphile. `ang` is the direction the tails point, which is always
 * inwards: the head sits `0.6 * tail` behind the fork on that axis.
 * o: { alpha, face }.
 */
export function drawLipid(ctx, c, x, y, ang, tails, s, o = {}) {
  const tc = tailCol(c);
  const L = LIP.tail * s;
  const back = L * 0.6;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.lineCap = 'round';
  for (let i = 0; i < tails; i++) {
    const a = ang + (tails === 1 ? 0 : (i ? LIP.spread : -LIP.spread));
    const tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L;
    // a chain, not a spoke: the control point leans to one side
    const mx = x + Math.cos(a) * L * 0.5 + Math.cos(a + 1.25) * L * 0.15;
    const my = y + Math.sin(a) * L * 0.5 + Math.sin(a + 1.25) * L * 0.15;
    const spine = () => { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx, my, tx, ty); };
    spine();
    ctx.strokeStyle = darken(tc, 0.34);
    ctx.lineWidth = LIP.tailW * s + 2.4;
    ctx.stroke();
    spine();
    ctx.strokeStyle = tc;
    ctx.lineWidth = LIP.tailW * s;
    ctx.stroke();
    // the highlight runs down one side of the tail, not over its middle
    const ox = -Math.sin(a) * LIP.tailW * s * 0.2, oy = Math.cos(a) * LIP.tailW * s * 0.2;
    ctx.beginPath();
    ctx.moveTo(x + (tx - x) * 0.3 + ox, y + (ty - y) * 0.3 + oy);
    ctx.quadraticCurveTo(mx + ox, my + oy, tx + ox, ty + oy);
    ctx.strokeStyle = lighten(tc, 0.45);
    ctx.lineWidth = Math.max(1.2, LIP.tailW * s * 0.3);
    ctx.stroke();
  }
  drawHead(ctx, c, x - Math.cos(ang) * back, y - Math.sin(ang) * back, LIP.head * s, !!o.face);
  ctx.restore();
}

/** A packed ball of tails with a face on it: a micelle seen from outside. */
export function drawBall(ctx, c, x, y, r, t, mood = 'ok', a = 1) {
  const col = darken(tailCol(c), 0.12);
  ctx.save();
  ctx.globalAlpha *= a;
  blob(ctx, x, y + r * 0.14, r, r * 0.94, 8, 0.08, 1.1);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 8, 0.08, 1.1);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.18, -0.45);
  ctx.fillStyle = lighten(col, 0.32);
  ctx.fill();
  if (r > 8) {
    const er = Math.max(3.2, r * 0.175), ey = y - r * 0.15;
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.33, ey, er, er * 1.2);
      ctx.fillStyle = lighten(col, 0.92);
      ctx.fill();
      ellipse(ctx, x + s * r * 0.33 + er * 0.3, ey + er * 0.26, er * 0.55, er * 0.6);
      ctx.fillStyle = darken(col, 0.85);
      ctx.fill();
    }
    ctx.strokeStyle = darken(col, 0.8);
    ctx.lineWidth = Math.max(2.4, r * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y + r * 0.14, r * 0.3, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

// -- The membrane (a bilayer strip on a circular arc) ----------------------------

export class Membrane {
  constructor(o = {}) {
    this.cx = o.cx ?? 340;
    this.cy = o.cy ?? 280;
    this.s = o.s ?? 1;
    this.n = 0;          // slots on the strip
    this.nTo = 0;        // slots it is growing to
    this.close = 0;      // 0 = a flat strip, 1 = a closed ring
  }

  get slot() { return LIP.slot * this.s; }
  get len() { return this.n * this.slot; }
  get theta() { return Math.max(0.025, TAU * this.close); }
  get R() { return this.len / this.theta; }
  get closed() { return this.close >= 0.999; }
  /**
   * Where the middle of a closed ring sits. The centre of curvature is straight
   * below the midline, so a flat strip's midline becomes the near side of the
   * ring: the closed bubble is centred one radius BELOW cy, not on it.
   */
  get ringY() { return this.cy + this.R; }

  /**
   * The midline at arc fraction u, with the outward radial angle. The centre of
   * curvature sits straight below, so a flat strip lies along x with its outer
   * face up, and as close grows the two ends swing down and in to meet at the
   * bottom of the ring.
   */
  mid(u) {
    const v = u - 0.5;
    if (this.close < 0.012) return { x: this.cx + this.len * v, y: this.cy, a: -Math.PI / 2 };
    const phi = this.theta * v, R = this.R;
    return { x: this.cx + R * Math.sin(phi), y: this.cy + R * (1 - Math.cos(phi)), a: phi - Math.PI / 2 };
  }

  /**
   * Where the fork of one molecule sits. side +1 is the outer row (its heads
   * further from the centre), -1 the inner row. The two tails meet on the midline.
   */
  place(i, side) {
    const m = this.mid((Math.min(i, Math.max(0, this.n - 1)) + 0.5) / Math.max(1, this.n));
    const t = LIP.tail * this.s, cx = Math.cos(m.a), cy = Math.sin(m.a);
    return {
      x: m.x + side * t * cx,
      y: m.y + side * t * cy,
      ang: m.a + (side > 0 ? Math.PI : 0),
    };
  }
}

/**
 * Draw the whole wall: both rows, plus the oily band between them.
 * o: { alpha, face, band, rowDY } where rowDY = { 1: outerRowOffsetY, '-1': innerRowOffsetY }
 * lets the two rows arrive from opposite sides before they meet.
 */
export function drawMembrane(ctx, c, mem, o = {}) {
  if (mem.n < 1) return;
  const s = mem.s;
  const dy = (side) => (o.rowDY ? (o.rowDY[side > 0 ? 1 : -1] || 0) : 0);
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (o.band !== false) {
    ctx.lineCap = 'round';
    for (let i = 0; i < mem.n; i++) {
      const a = mem.place(i, -1), b = mem.place(i, 1);
      if (Math.abs(a.y + dy(-1) - b.y - dy(1)) > LIP.tail * s * 1.9) continue;   // rows not met yet
      ctx.beginPath();
      ctx.moveTo(a.x, a.y + dy(-1));
      ctx.lineTo(b.x, b.y + dy(1));
      ctx.strokeStyle = darken(tailCol(c), 0.5);
      ctx.lineWidth = 9 * s + 2.4;
      ctx.stroke();
      ctx.strokeStyle = darken(tailCol(c), 0.22);
      ctx.lineWidth = 9 * s;
      ctx.stroke();
    }
  }
  for (let i = 0; i < mem.n; i++) {
    for (const side of [1, -1]) {
      const p = mem.place(i, side);
      drawLipid(ctx, c, p.x, p.y + dy(side), p.ang, 2, s, { face: o.face && s > 1.4 });
    }
  }
  ctx.restore();
}

// -- The tank rig ----------------------------------------------------------------

const N_DOTS = 96;
const CAP = 14;             // molecules around one micelle
const CLOSE_N = 18;         // slots: from here the strip is long enough to close, and
                            // 18 slots is also the longest strip that still fits the tank flat
const CLOSE_S = 2.6;
const GROW_S = 0.8;

/**
 * The water tank: the Crowd, molecules tipping in off the surface, and where
 * they end up. `kind` per molecule is its tail count. result becomes 'ball'
 * (one-tailed molecules settled into micelles), 'sheet' (a strip too short to
 * close) or 'bubble' (the strip has met its own edges).
 */
export class Drop {
  constructor(tank, o = {}) {
    this.k = tank;                                  // { x0, y0, x1, y1, surf }
    this._seed = o.seed ?? 71;
    this.rnd = mulberry32(this._seed);
    this.s = o.s ?? 0.95;
    this.dots = [];                                 // the Crowd: it never matters
    this.mol = [];
    this.balls = [];
    this.mem = new Membrane({
      cx: (tank.x0 + tank.x1) / 2,
      cy: 252,                 // the closed ring hangs one radius below this
      s: this.s,
    });
    this.result = null;
    this.busy = false;
    this.closing = false;
    this.closed = false;
    this.free = 0;                                  // molecules tipped in so far
    this._growing = false;
    this._growT = 0;
    this._nFrom = 0;
    this._closeT = 0;
    this._wasBusy = false;
    this.seedDots();
  }

  seedDots() {
    const k = this.k;
    this.dots = [];
    for (let i = 0; i < N_DOTS; i++) {
      this.dots.push({
        x: k.x0 + 8 + this.rnd() * (k.x1 - k.x0 - 16),
        y: k.surf + 8 + this.rnd() * (k.y1 - k.surf - 18),
        r: 2.4 + this.rnd() * 1.5,
        ph: this.rnd() * 6,
      });
    }
  }

  /** Clear the tank and the record, for a fresh beat or a fresh dial. */
  reset() {
    // the stream restarts too: a beat entered cold and a beat entered by
    // autoplay must tip the same molecules down the same paths
    this.rnd = mulberry32(this._seed);
    this.seedDots();
    this.mol = [];
    this.balls = [];
    this.free = 0;
    this.mem.n = 0;
    this.mem.nTo = 0;
    this.mem.close = 0;
    this.result = null;
    this.closing = false;
    this.closed = false;
    this._growing = false;
    this._closeT = 0;
    this.busy = false;
  }

  /** How many molecules are on the wall (two rows per slot). */
  get wallCount() { return this.mem.n * 2; }

  _newBall(k) {
    const box = this.k, spots = [[0.30, 0.34], [0.70, 0.60], [0.46, 0.80]];
    const [u, v] = spots[k % spots.length];
    return {
      x: box.x0 + 24 + (box.x1 - box.x0 - 48) * u + (this.rnd() - 0.5) * 12,
      y: box.surf + 26 + (box.y1 - box.surf - 48) * v + (this.rnd() - 0.5) * 10,
      r: (CAP / TAU) * this.mem.slot,
      ph: this.rnd() * TAU,
    };
  }

  /**
   * Tip `n` molecules with `tails` tails off the surface into the water. One
   * two-tailed molecule per row, so n of them add n/2 slots to the strip.
   */
  tip(tails, n) {
    if (this.busy) return;
    const r = this.rnd;
    const fly = (i, extra) => ({
      fx: this.k.x0 + 22 + r() * (this.k.x1 - this.k.x0 - 44),
      fy: this.k.surf - 8 - r() * 16,
      fa: Math.PI * 0.5 + (r() - 0.5) * 2.6,
      u: 0,
      age: 0,
      wait: i * 0.08,
      dur: 1.15 + r() * 0.35,
      ph: r() * 6,
      alpha: 0,
      set: false,
      ...extra,
    });
    if (tails === 1) {
      for (let i = 0; i < n; i++) {
        const k = Math.floor((this.free + i) / CAP);
        while (this.balls.length <= k) this.balls.push(this._newBall(this.balls.length));
        this.mol.push(fly(i, { tails: 1, side: 1, slot: (this.free + i) % CAP, ball: k }));
      }
      this.free += n;
    } else {
      const add = Math.max(1, Math.round(n / 2));
      for (let j = 0; j < add; j++) {
        for (const side of [1, -1]) {
          this.mol.push(fly(j * 2 + (side > 0 ? 0 : 1), { tails: 2, side, slot: this.mem.nTo + j, ball: 0 }));
        }
      }
      this._nFrom = this.mem.n;
      this.mem.nTo += add;
      this._growing = true;
      this._growT = 0;
    }
    this.busy = true;
  }

  /** Where a molecule belongs right now (the slot moves as the sheet moves). */
  home(m) {
    if (m.tails === 1) {
      const b = this.balls[m.ball], a = (m.slot / CAP) * TAU + b.ph;
      return { x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, ang: a + Math.PI };
    }
    return this.mem.place(m.slot, m.side);
  }

  step(d) {
    if (this._growing) {
      this._growT += d;
      const k = Math.min(1, this._growT / GROW_S);
      this.mem.n = Math.round(this._nFrom + (this.mem.nTo - this._nFrom) * k);
      if (k >= 1) { this._growing = false; this.mem.n = this.mem.nTo; }
    }
    if (!this.closing && !this.closed && this.mem.n >= CLOSE_N) { this.closing = true; this._closeT = 0; }
    if (this.closing) {
      this._closeT = Math.min(CLOSE_S, this._closeT + d);
      const u = this._closeT / CLOSE_S;
      this.mem.close = Math.min(1, u * u * (3 - 2 * u));
      if (u >= 1) { this.closing = false; this.closed = true; this.mem.close = 1; }
    }
    let moving = this._growing || this.closing;
    for (const m of this.mol) {
      m.age += d;
      if (m.age < m.wait) { moving = true; continue; }
      if (m.u < 1) { m.u = Math.min(1, m.u + d / m.dur); moving = true; }
      m.alpha = Math.min(1, m.age / 0.3);
      const h = this.home(m);
      const k = outBack(Math.min(1, m.u));
      const wig = (1 - Math.min(1, m.u)) * 3.5;
      m.x = m.fx + (h.x - m.fx) * k + Math.sin(m.age * 4 + m.ph) * wig;
      m.y = m.fy + (h.y - m.fy) * k + Math.cos(m.age * 3.4 + m.ph) * wig;
      m.ang = m.fa + angDiff(m.fa, h.ang) * k;
      m.set = m.u >= 1;
    }
    this.busy = moving;
    if (this._wasBusy && !moving) {
      if (this.closed) this.result = 'bubble';
      else if (this.mem.n > 0) this.result = 'sheet';
      else if (this.mol.length) this.result = 'ball';
    }
    this._wasBusy = moving;
  }

  /** Water dots: they jiggle for ever and never matter. */
  drawDots(ctx, c, t, inside = null) {
    for (const q of this.dots) {
      const x = q.x + Math.sin(t * 2.1 + q.ph) * 1.7;
      const y = q.y + Math.cos(t * 1.8 + q.ph) * 1.7;
      if (inside && (x - inside.x) ** 2 + (y - inside.y) ** 2 > inside.r ** 2) continue;
      ctx.beginPath();
      ctx.arc(x, y, q.r, 0, TAU);
      ctx.fillStyle = alpha(c.water, 0.4);
      ctx.fill();
    }
  }

  draw(ctx, c, t) {
    const k = this.k;
    ctx.save();
    rr(ctx, k.x0 + 6, k.surf, k.x1 - k.x0 - 12, k.y1 - k.surf - 6, 9);
    ctx.clip();
    this.drawDots(ctx, c, t);
    // water inside a closed bubble reads lighter, so the bag is unmistakable
    if (this.mem.closed) {
      ctx.beginPath();
      ctx.arc(this.mem.cx, this.mem.cy, Math.max(4, this.mem.R - 1.7 * LIP.tail * this.mem.s), 0, TAU);
      ctx.fillStyle = mix(c.bgDeep, c.water, 0.62);
      ctx.fill();
      this.drawDots(ctx, c, t, { x: this.mem.cx, y: this.mem.cy, r: this.mem.R - 2.1 * LIP.tail * this.mem.s });
    }
    for (const b of this.balls) drawBall(ctx, c, b.x, b.y, b.r * 0.64, t, 'happy');
    if (this.mem.n) drawMembrane(ctx, c, this.mem, {});
    for (const m of this.mol) drawLipid(ctx, c, m.x, m.y, m.ang, m.tails, this.s, { alpha: m.alpha });
    ctx.restore();
  }
}

// -- The record strip -------------------------------------------------------------

/** The five things the observe scene is looking for, in the order it finds them. */
export const RECORD = [
  { key: 'ball', what: 'one tail', res: 'a solid ball' },
  { key: 'sheet', what: 'a few', res: 'a flat sheet' },
  { key: 'bubble', what: 'many', res: 'a bubble' },
  { key: 'cut', what: 'cut open', res: 'two layers' },
  { key: 'more', what: 'more in', res: 'on the wall' },
];

/** The record card: what was tipped in, and what it turned into. */
export function drawRecord(ctx, c, box, got) {
  rr(ctx, box.x + 2, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.fillText('what formed', box.x + 16, box.y + 20);
  for (let i = 0; i < RECORD.length; i++) {
    const row = RECORD[i], y = box.y + 46 + i * 28;
    const done = !!got[row.key];
    if (done) {
      tick(ctx, box.x + 22, y, 7, c.good);
    } else {
      ctx.beginPath();
      ctx.arc(box.x + 22, y, 6, 0, TAU);
      ctx.strokeStyle = alpha(c.labelMuted, 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.font = font(c, 700, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(row.what, box.x + 38, y);
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = done ? c.label : darken(c.labelMuted, 0.25);
    ctx.fillText(done ? row.res : '-', box.x + 114, y);
  }
}

// -- The two-kinds reference card -------------------------------------------------------

/**
 * The side-by-side that names the two molecules and, under each, what that one
 * made. `one` and `two` are the result words for the two kinds, or '' while the
 * learner has not made them yet.
 */
export function drawKinds(ctx, c, box, one, two) {
  rr(ctx, box.x + 2, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = font(c, 800, 14);
  ctx.fillStyle = c.labelMuted;
  ctx.fillText('the two kinds', box.x + 16, box.y + 20);
  const cells = [
    { cx: box.x + 64, tails: 1, name: 'one tail', word: one, col: c.labelMuted },
    { cx: box.x + 182, tails: 2, name: 'two tails', word: two, col: c.accent },
  ];
  for (const k of cells) {
    if (k.tails === 2) {
      ctx.beginPath();
      ctx.moveTo(box.x + 123, box.y + 52);
      ctx.lineTo(box.x + 123, box.y + 150);
      ctx.strokeStyle = alpha(c.stroke, 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // a water disc behind each molecule, so the head reads as facing the water
    ctx.beginPath();
    ctx.arc(k.cx, box.y + 100, 34, 0, TAU);
    ctx.fillStyle = mix(c.bgDeep, c.water, 0.3);
    ctx.fill();
    drawLipid(ctx, c, k.cx, box.y + 100, Math.PI / 2, k.tails, 1.5, {});
    pill(ctx, c, k.name, k.cx, box.y + 146, { bg: k.col, size: 14 });
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = k.word ? c.good : darken(c.labelMuted, 0.25);
    ctx.textAlign = 'center';
    ctx.fillText(k.word || '-', k.cx, box.y + 174);
    ctx.textAlign = 'left';
  }
}

// -- The cut-open wall --------------------------------------------------------------

/**
 * A magnified slice of the wall, as the observe scene shows it: two head rows
 * with the oily band between them, water on both faces. box is the card.
 * o: { u } where u = 0..1 opens the cut.
 */
export function drawSection(ctx, c, box, o = {}) {
  const u = o.u ?? 1;
  const s = 1.75, t = LIP.tail * s, hr = LIP.head * s;
  const cy = box.y + 108, slot = LIP.slot * s;
  rr(ctx, box.x + 2, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.2);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  // water on both faces
  ctx.save();
  rr(ctx, box.x + 4, box.y + 4, box.w - 8, box.h - 8, 9);
  ctx.clip();
  for (let i = 0; i < 22; i++) {
    const qx = box.x + 12 + ((i * 79) % (box.w - 24));
    const qy = box.y + 14 + ((i * 47) % (box.h - 28));
    ctx.beginPath();
    ctx.arc(qx, qy, 2.4, 0, TAU);
    ctx.fillStyle = alpha(c.water, 0.4);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha *= u;
  const x0 = box.x + 56, n = 4;
  // the oily middle, as one band
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, cy - t);
  ctx.lineTo(x0 + (n - 1) * slot, cy - t);
  ctx.strokeStyle = darken(tailCol(c), 0.5);
  ctx.lineWidth = 9 * s + 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0, cy + t);
  ctx.lineTo(x0 + (n - 1) * slot, cy + t);
  ctx.strokeStyle = darken(tailCol(c), 0.5);
  ctx.lineWidth = 9 * s + 2.4;
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < n; i++) {
    const x = x0 + i * slot;
    for (const side of [-1, 1]) {
      drawLipid(ctx, c, x, cy + side * t, side > 0 ? -Math.PI / 2 : Math.PI / 2, 2, s, { face: true });
    }
  }
  // the bracket that measures the middle
  const bx = box.x + 202, by0 = cy - t - 4, by1 = cy + t + 4;
  ctx.beginPath();
  ctx.moveTo(bx, by0);
  ctx.lineTo(bx + 10, by0);
  ctx.moveTo(bx + 5, by0);
  ctx.lineTo(bx + 5, by1);
  ctx.moveTo(bx, by1);
  ctx.lineTo(bx + 10, by1);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  return { cy, x0, slot, t, hr };
}
