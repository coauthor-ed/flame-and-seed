/**
 * BufferKit - the bicarbonate buffer that holds blood near pH 7.4, for the three
 * BufferScene presets of L03-07-05. One model behind every reading, one cut-away
 * of the swap drawn as balls, and the props the scenes need: a conical flask with
 * a face, a pH scale, a glass of nimbu pani, lungs, a sugar cube, the sea.
 *
 * Model (the scene's own numbers, in "parts" of the flask's own reserve):
 *   Henderson-Hasselbalch for the bicarbonate pair,
 *     pH = PKA + log10([bicarbonate] / [carbonic acid with its dissolved CO2])
 *   PKA 6.1 - the apparent pKa of the CO2 + water pair in blood at 37 C (the
 *     clinical 6.1). Pure carbonic acid's own pKa is 3.6; the pair is 99.7% of
 *     the pool, so the course's shorthand "carbonic acid" is this pool.
 *   BASE0 24, ACID0 1.2 - blood's real mmol per litre. The ratio of 20 puts pH
 *     at exactly 7.40, and is also the proportion of the picture: about twenty
 *     bicarbonate ions for every one still whole.
 *   GLASS 0.15 - one glass of nimbu pani (pH 2.4) as free hydrogen parts, 0.6% of
 *     the buffer pool. That is the real proportion: 200 mL of pH 2.4 is 0.8 mmol
 *     of hydrogen ion into 5 L of blood's 120 mmol of bicarbonate, 0.66%.
 *   BREATH 0.8 - the fraction of the acid side one deep breath carries off.
 *
 * The unbuffered world is not a weak buffer - it is no buffer. With the
 * bicarbonate taken out there is no pair to hold anything, so nothing is scaled
 * down: the glass simply stays in the water as free hydrogen ion. SOLO_GLASS
 * 0.16 mmol/L is that 0.8 mmol spread through 5 L, and from 7.40 it reads 3.80.
 * One glass of nimbu pani therefore reads 7.40 -> 7.35 with the buffer and
 * 7.40 -> 3.80 without it, far past the 7.0 coma line and the 6.8 death line -
 * a move of about four thousand times in hydrogen ions, against a twentieth of
 * a unit with the pair in place. A second glass 7.35 -> 7.30; one breath
 * 7.30 -> 7.40, because a breath restores the reading and never overshoots it.
 *
 * Colour comes from the theme only. Not a scene: no scene class export.
 */
import {
  mix, lighten, darken, alpha, rr, stadium, ellipse, font, pill, mulberry32, outBack, sparkle,
  drawCard, drawFlame,
} from '../shared/StoryKit.js';

// -- the numbers -----------------------------------------------------------------
export const PKA = 6.1;
export const BASE0 = 24;
export const ACID0 = 1.2;
export const GLASS = 0.15;
export const SOLO_GLASS = 0.16;  // mmol of free hydrogen per litre, one glass in 5 L
export const PH_FREE0 = 3.98e-5;  // mmol per litre that reads 7.40, with nothing holding it
export const BREATH = 0.8;
export const NIMBU_PH = 2.4;
export const PH_NORM = 7.4;
export const PH_COMA = 7.0;
export const PH_DEAD = 6.8;
export const PH_LO = 5.8;
export const PH_HI = 7.7;
export const PH_SOFT = 7.46;     // the top of the steady band: as far base as over-breathing gets
export const FLOOR = 0.02;      // the acid side never quite reaches zero

/** The acid side that reads the top of the steady band. */
const ACID_SOFT = BASE0 / Math.pow(10, PH_SOFT - PKA);

/** The pH a ratio of bicarbonate to carbonic acid reads. */
export function phOf(base, acid) {
  return PKA + Math.log10(Math.max(1e-6, base) / Math.max(1e-6, acid));
}

/** safe inside the 7.34 - 7.46 band, warning inside 7.0 - 7.8, else bad. */
export function phCol(c, ph) {
  if (Math.abs(ph - PH_NORM) <= 0.06) return c.good;
  if (ph >= PH_COMA && ph <= 7.8) return c.warning;
  return c.bad;
}

/** One short word for where the reading is, for a chip. */
export function phWord(ph) {
  if (ph < PH_DEAD) return 'past 6.8: dead';
  if (ph < PH_COMA) return 'past 7.0: coma';
  if (Math.abs(ph - PH_NORM) <= 0.06) return 'steady';
  return ph < PH_NORM ? 'slipping' : 'rising';
}

/** How far the reading has walked from where it started, as a chip word. */
export function phStep(from, to) {
  const n = Math.abs(to - from) * 100;
  if (n < 1) return 'no move at all';
  return `${to < from ? '-' : '+'}${(n / 100).toFixed(2)}`;
}

// -- the flask model -------------------------------------------------------------
export class Flask {
  constructor(o = {}) { this.reset(o); }

  reset(o = {}) {
    this.buffered = o.buffered !== false;
    // With the bicarbonate in, the pair is the model. With it taken out there is
    // no pair left to be a model of, and the only thing in the flask is the free
    // hydrogen ion - so nothing is scaled down, and a reading is just its pH.
    this.base = this.buffered ? BASE0 : 0;
    this.acid = this.buffered ? ACID0 : 0;
    this.free = this.buffered ? 0 : PH_FREE0;
    this.glasses = 0;
    this.breaths = 0;
    this.atLimit = false;      // the reserve has run out (the explain scene's game)
    return this;
  }

  get ph() {
    if (!this.buffered) return this.free > 0 ? -Math.log10(this.free / 1000) : 14;
    return phOf(this.base, this.acid);
  }
  /** The big reading, always at two decimals so a small move is still visible. */
  get shown() { return this.ph.toFixed(2); }

  /** Pour a glass of nimbu pani in. */
  addGlass() {
    this.glasses++;
    if (this.buffered) this.acid += GLASS; else this.free += SOLO_GLASS;
    return this;
  }

  /**
   * A minute of breath: the lungs carry off the carbonic acid, and the body's
   * own response stops at normal - so a breath puts back what the glasses took
   * out and walks no further up the scale than 7.40. With no bicarbonate there
   * is no carbon pool to carry off, and an unbuffered flask does not move.
   */
  breathe() {
    this.breaths++;
    if (!this.buffered) return this;
    this.acid = Math.max(ACID0, this.acid * BREATH);
    return this;
  }

  /**
   * Harder breathing than the body asked for - the lungs keep carrying carbon
   * dioxide off, so the reading climbs base, but only to the top of the steady
   * band: past that the body intervenes and the breath is over.
   */
  overbreathe() {
    this.breaths++;
    if (!this.buffered) return this;
    this.acid = Math.max(ACID_SOFT, this.acid * BREATH);
    return this;
  }

  /** A base dose takes hydrogen ions off the acid side. */
  addBase() {
    if (!this.buffered) {
      const next = Math.max(PH_FREE0, this.free - SOLO_GLASS);
      this.atLimit = this.free > PH_FREE0 && next <= PH_FREE0;
      this.free = next;
      return this;
    }
    const next = Math.max(FLOOR, this.acid - GLASS);
    this.atLimit = this.acid > FLOOR && next <= FLOOR + 1e-9;
    this.acid = next;
    return this;
  }

  /** Add more acid, for the explain scene's "within limits" game. */
  addAcid() {
    if (!this.buffered) { this.atLimit = false; this.free += SOLO_GLASS; return this; }
    const next = this.acid + GLASS;
    this.atLimit = this.acid <= FLOOR + 1e-9;
    this.acid = next;
    return this;
  }

  /** Swap in the sabotaged flask. Returns true when the flask really changed. */
  setBuffered(on) {
    if (on === this.buffered) return false;
    this.reset({ buffered: on });
    return true;
  }
}

// -- the balls -------------------------------------------------------------------
const BALL = {
  hp: { r: 14, sym: 'H+', key: 'warning' },
  bicarb: { r: 19, sym: 'HCO3', key: 's1' },
  acid: { r: 21, sym: 'H2CO3', key: 's5' },
  co2: { r: 14, sym: 'CO2', key: 's8' },
  water: { r: 13, sym: 'H2O', key: 's7' },
};
export function ballR(k) { return BALL[k].r; }
export function ballSym(k) { return BALL[k].sym; }
export function ballCol(c, k) { return c[BALL[k].key]; }

/**
 * One ion as a character: a flat ball, a darker cushion under it, a highlight,
 * two eyes and a mouth. The symbol rides on its own opaque plate, so it never
 * has to fight the ball for contrast. mood: 'ok' | 'happy' | 'worry' | 'dead'.
 */
export function drawBall(ctx, c, x, y, k, o = {}) {
  const col = ballCol(c, k);
  const r = o.r ?? ballR(k);
  const t = o.t || 0;
  const mood = o.mood || 'ok';
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.18, -0.55);
  ctx.fillStyle = alpha(lighten(col, 0.65), 0.85);
  ctx.fill();
  if (o.face !== false) {
    const ink = darken(col, 0.55);
    const ey = y - r * 0.06;
    const er = r * 0.17;
    for (const s of [-1, 1]) {
      if (mood === 'dead') {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 0.3 - er, ey - er);
        ctx.lineTo(x + s * r * 0.3 + er, ey + er);
        ctx.moveTo(x + s * r * 0.3 + er, ey - er);
        ctx.lineTo(x + s * r * 0.3 - er, ey + er);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else if (mood === 'happy') {
        ctx.beginPath();
        ctx.arc(x + s * r * 0.3, ey + er * 0.4, er * 1.15, Math.PI * 1.1, Math.PI * 1.9);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ellipse(ctx, x + s * r * 0.3, ey, er, er * (mood === 'worry' ? 1.25 : 1.1));
        ctx.fillStyle = ink;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + s * r * 0.3 + er * 0.3, ey - er * 0.4, er * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = lighten(col, 0.9);
        ctx.fill();
      }
    }
    ctx.beginPath();
    if (mood === 'happy') ctx.arc(x, y + r * 0.24, r * 0.32, 0.1 * Math.PI, 0.9 * Math.PI);
    else if (mood === 'worry') {
      ctx.moveTo(x - r * 0.3, y + r * 0.42);
      ctx.quadraticCurveTo(x - r * 0.1, y + r * 0.24, x, y + r * 0.4);
      ctx.quadraticCurveTo(x + r * 0.1, y + r * 0.56, x + r * 0.3, y + r * 0.38);
    } else ctx.arc(x, y + r * 0.3, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.sym !== false) {
    const sym = BALL[k].sym;
    const size = sym.length > 3 ? 14 : 15;
    ctx.font = font(c, 800, size);
    const tw = ctx.measureText(sym).width;
    // One plate width for every ion. Two forms that trade places draw their
    // plates at different places, and the legibility checker pairs each label
    // with the smallest plate that contains it - so a plate of two different
    // widths is a trap, and one constant width is the fix.
    const pw = 44;
    ctx.fillStyle = darken(col, 0.55);
    rr(ctx, x - pw / 2, y - 11, pw, 22, 6);
    ctx.fill();
    ctx.fillStyle = lighten(col, 0.85);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, x, y + 1);
  }
  if (mood === 'worry' && o.sweat !== false) {
    const dy = ((t * 0.5) % 1);
    ellipse(ctx, x + r * 0.86, y - r * 0.5 + dy * 5, r * 0.13, r * 0.18);
    ctx.fillStyle = alpha(c.s7, 0.9 - dy * 0.4);
    ctx.fill();
  }
  ctx.restore();
}


/**
 * The bicarbonate pair as a box of balls. Every slot is one molecule's worth of
 * carbon: `split` 0 is a whole carbonic acid ball, 1 is a hydrogen ion and a
 * bicarbonate ion. `swap(i)` turns one into the other in place, which is what a
 * weak acid at equilibrium does for ever - `churn` keeps doing it by itself.
 */
export class Mix {
  constructor(o) {
    this.slots = o.slots;
    // the crowd's own array: a churn tick must not write into the constant the
    // beat hands in, or the next beat starts from the last one's leftovers
    this.split = (o.split ?? o.slots.map(() => 0)).slice();
    this.churn = !!o.churn;
    this.rnd = mulberry32(o.seed ?? 5);
    this.hold = o.hold ?? 1.1;
    this.dur = 0.75;
    this.wait = this.hold * 0.5;
    this.working = -1;
    this._elapsed = 0;
    this._lastTo = null;
  }

  get busy() { return this.working >= 0; }

  /** Turn one slot into the other form. */
  swap(i) {
    if (this.churn || this.working >= 0) return false;
    if (!(i >= 0 && i < this.split.length)) return false;   // nothing of that kind left
    this.working = i;
    this._to = this.split[i] > 0.5 ? 0 : 1;
    this._elapsed = 0;
    this._from = null;
    return true;
  }

  /**
   * One molecule of a weak acid swaps, and the next one swaps back. The crowd is
   * in constant motion while the make-up of the pool stays where equilibrium
   * holds it - a large majority on the bicarbonate side - so a churn tick flips
   * a slot back the way the last one came. Flipping a random slot either way
   * would walk the population to an even split within half a minute, which is
   * the one thing blood's twenty-to-one is not.
   */
  _churn() {
    const from = this._lastTo === null ? 1 : this._lastTo;
    const to = 1 - from;
    const pool = [];
    for (let i = 0; i < this.split.length; i++) if ((this.split[i] > 0.5 ? 1 : 0) === from) pool.push(i);
    if (!pool.length) { this._lastTo = null; return; }
    this.working = pool[Math.floor(this.rnd() * pool.length) % pool.length];
    this._to = to;
    this._lastTo = to;
    this._elapsed = 0;
    this._from = null;
  }

  update(d) {
    if (this.churn) {
      this.wait -= d;
      if (this.working < 0 && this.wait <= 0) {
        this._churn();
        this.wait = this.hold;
      }
    }
    if (this.working < 0) return;
    const i = this.working;
    if (this._from == null) this._from = this.split[i];
    // the elapsed time has to be carried: reading the eased value off this one
    // frame's d alone parks the slot a sixth of the way over and leaves it there
    this._elapsed += d;
    const u = Math.min(1, this._elapsed / this.dur);
    this.split[i] = this._from + (this._to - this._from) * u;
    if (u >= 1) {
      this.split[i] = this._to;
      this.working = -1;
      this._from = null;
      this._elapsed = 0;
    }
  }

  /** How many slots are on the bicarbonate side right now. */
  get pairs() { return this.split.filter((v) => v > 0.5).length; }

  draw(ctx, c, t) {
    this.slots.forEach((s, i) => this._slot(ctx, c, s.x, s.y, this.split[i], t + i));
  }

  /**
   * One slot of the pair. The crowd carries no symbols: it is always in motion,
   * and a label that travels is a label the legibility checker cannot pair with
   * its own plate. The two forms are named once, by the legend chips on the
   * beat that introduces them, and by their colours.
   */
  _slot(ctx, c, x, y, sp, t) {
    const off = 17 * sp;
    // the whole carbonic acid ball, shrinking and sliding left as it gives up
    const ar = 21 - 6 * sp;
    drawBall(ctx, c, x - off, y, 'acid', {
      r: Math.max(2, ar), t, sym: false, face: sp < 0.5, mood: 'ok',
    });
    if (sp > 0.04) {
      // the bicarbonate ion, growing on the right
      const br = 19 * sp;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, sp * 2.2);
      drawBall(ctx, c, x + off, y, 'bicarb', { r: br, t, sym: false });
      ctx.restore();
    }
    if (sp > 0.3) {
      // the hydrogen ion, lifting clear above the pair it came from
      const k = (sp - 0.3) / 0.7;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, k * 1.6);
      drawBall(ctx, c, x - off, y - 32, 'hp', { r: 13 * k, t, sym: false, face: false });
      ctx.restore();
    }
  }
}

// -- the cut-away: hydrogen ions meeting the bicarbonate pool --------------------
/**
 * The magnified inside of the flask. Four hydrogen ions from the nimbu pani queue
 * up on the left, fly one at a time into the bicarbonate pool, and each one turns
 * a bicarbonate ball into a carbonic-acid ball. `vent` then breaks them up into
 * carbon dioxide and water, and the carbon dioxide leaves.
 * o: { box, lane, slots, vent, n }
 */
export class Cutaway {
  constructor(o) {
    this.box = o.box;
    this.lane = o.lane;          // { x, y } where a hydrogen ion is born
    this.slots = o.slots;        // the bicarbonate pool
    this.vent = o.vent ?? null;  // { x, y } where carbonic acid goes to leave
    this.n = o.n ?? this.slots.length;
    this.reset();
  }

  reset() {
    this.pool = this.slots.map((s) => ({ k: 'bicarb', x: s.x, y: s.y, r: 1, fx: s.x, fy: s.y, tx: s.x, ty: s.y, u: 1 }));
    this.queue = [];
    this.flyers = [];
    this.grabbed = 0;
    this.popped = 0;             // acid balls already broken up by the lungs
    this.venting = false;
    this.ventU = 0;
    this.spent = 0;              // hydrogen ions waiting in the lane
    return this;
  }

  /** The learner adds a glass: n hydrogen ions arrive at the lane. */
  addAcid() { this.spent += this.n; return this; }

  /** The pool is already full of carbonic acid: what the lungs then finish. */
  primed() { for (const p of this.pool) p.k = 'acid'; this.grabbed = this.pool.length; return this; }

  get ready() {
    return this.spent <= 0 && !this.flyers.length && (!this.venting || this.ventU >= 1);
  }
  get allGrabbed() { return this.grabbed >= this.pool.length; }

  update(d) {
    // a hydrogen ion leaves the lane when the previous one has landed
    if (this.spent > 0 && (!this.flyers.length || this.flyers[0].u >= 1)) {
      const target = this.pool.find((p) => p.k === 'bicarb');
      if (!target) { this.spent = 0; }
      else {
        this.spent--;
        this.flyers.push({
          k: 'hp', x: this.lane.x, y: this.lane.y, r: 0, fx: this.lane.x, fy: this.lane.y,
          tx: target.x - 22, ty: target.y - 6, u: 0, dur: 0.85, target,
        });
      }
    }
    for (const f of this.flyers) {
      if (f.u >= 1) continue;
      f.u = Math.min(1, f.u + d / f.dur);
      const e = f.u;
      f.x = f.fx + (f.tx - f.fx) * e;
      f.y = f.fy + (f.ty - f.fy) * e;
      f.r = 1 - 0.55 * e;
      if (f.u >= 1) { f.dead = true; f.target.k = 'acid'; f.target.r = 0; this.grabbed++; }
    }
    if (this.flyers.length && this.flyers[0].dead) this.flyers.shift();
    for (const p of this.pool) if (p.r < 1) p.r = Math.min(1, p.r + d / 0.3);
    if (this.venting) {
      this.ventU = Math.min(1, this.ventU + d / 2.4);
      const n = Math.floor(this.ventU * this.pool.length);
      while (this.popped < n) {
        const p = this.pool[this.popped];
        p.k = 'co2';
        p.fx = p.x; p.fy = p.y;
        p.tx = this.vent ? this.vent.x : p.x;
        p.ty = this.vent ? this.vent.y : p.y - 60;
        p.u = 0;
        p.popped = true;
        this.popped++;
      }
      for (const p of this.pool) if (p.popped && p.u < 1) {
        p.u = Math.min(1, p.u + d / 1.4);
        p.x = p.fx + (p.tx - p.fx) * outBack(p.u);
        p.y = p.fy + (p.ty - p.fy) * p.u;
        p.r = Math.max(0, 1 - p.u);
      }
    }
  }

  startVent() { if (this.venting) return false; this.venting = true; this.ventU = 0; return true; }

  get busy() {
    return this.spent > 0 || this.flyers.length > 0 || this.pool.some((p) => p.r < 1)
      || (this.venting && this.ventU < 1);
  }

  draw(ctx, c, t) {
    const box = this.box;
    // the equation on the arrow between the lane and the pool
    ctx.save();
    ctx.strokeStyle = alpha(c.s1, 0.85);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const ay = this.lane.y;
    ctx.beginPath();
    ctx.moveTo(this.lane.x + 30, ay);
    ctx.lineTo(this.slots[0].x - 40, ay);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(this.slots[0].x - 44, ay);
    ctx.lineTo(this.slots[0].x - 58, ay - 8);
    ctx.moveTo(this.slots[0].x - 44, ay);
    ctx.lineTo(this.slots[0].x - 58, ay + 8);
    ctx.stroke();
    ctx.restore();
    // the pool's bicarbonate partner, waiting
    for (const p of this.pool) {
      if (p.popped) continue;
      const pop = 1 + 0.16 * Math.sin(Math.min(1, p.r) * Math.PI);
      drawBall(ctx, c, p.x, p.y, p.k, { r: ballR(p.k) * p.r * pop, t, mood: p.k === 'acid' ? 'happy' : 'ok' });
    }
    for (const f of this.flyers) {
      if (f.dead) continue;
      // the symbol only once it has landed: a label in flight cannot be paired
      // with its own plate
      drawBall(ctx, c, f.x, f.y, 'hp', { r: ballR('hp') * f.r, t, face: false, sym: false });
    }
    if (this.venting && this.popped) {
      const p = this.pool[this.popped - 1];
      if (p && p.u < 1) sparkle(ctx, p.x, p.y, 8, lighten(c.s2, 0.3));
    }
    // hydrogen ions still queueing on the left
    for (let i = this.spent - 1; i >= 0; i--) {
      drawBall(ctx, c, this.lane.x, this.lane.y - 6 - i * 30, 'hp', { r: ballR('hp'), t, face: false, sym: false });
    }
  }
}

// -- layout ---------------------------------------------------------------------
export const LAY = {
  bench: 452,
  flask: { x: 170, y: 452, w: 192, h: 248 },
  glass: { x: 318, y: 452, w: 74, h: 100 },
  lungs: { x: 566, y: 452, w: 56, h: 56 },
  log: { x: 366, y: 44, w: 298, h: 128, rows: [96, 122, 148] },
  gauge: { x: 366, y: 190, w: 298, h: 128 },
  cut: { x: 292, y: 84, w: 372, h: 314 },
  read: { x: 170, y: 492 },
  hint: { x: 340, y: 492 },
};
/** The cut-away's own geometry: the lane on the left, the pool on the right. */
export const CUT_GEO = {
  lane: { x: 352, y: 244 },
  glass: { x: 352, y: 330, w: 60, h: 78 },
  slots: [
    { x: 520, y: 208 }, { x: 596, y: 208 },
    { x: 520, y: 282 }, { x: 596, y: 282 },
  ],
  vent: { x: 620, y: 152 },
};

// -- the flask ------------------------------------------------------------------
/** The liquid is tinted by pH. Real blood does not change colour (the Lens says). */
export function liquidCol(c, ph) {
  const u = Math.max(0, Math.min(1, (PH_NORM - ph) / 1.4));
  return mix(mix(c.meat, c.bgDeep, 0.2), mix(c.waste, c.bgDeep, 0.3), u);
}

function flaskPath(ctx, x, y, w, h) {
  const hw = w / 2;
  const nw = w * 0.17;
  const top = y - h;
  const neck = top + h * 0.26;
  const sh = top + h * 0.47;
  ctx.beginPath();
  ctx.moveTo(x - nw, top);
  ctx.lineTo(x - nw, neck);
  ctx.quadraticCurveTo(x - nw, sh - 10, x - hw + 4, sh);
  ctx.lineTo(x - hw, y - 16);
  ctx.quadraticCurveTo(x - hw, y, x - hw + 16, y);
  ctx.lineTo(x + hw - 16, y);
  ctx.quadraticCurveTo(x + hw, y, x + hw, y - 16);
  ctx.lineTo(x + hw, sh);
  ctx.quadraticCurveTo(x + nw, sh - 10, x + nw, neck);
  ctx.lineTo(x + nw, top);
  ctx.closePath();
}

/** A conical flask of blood-stand-in, with a face that shows how it is doing. */
export function drawFlask(ctx, c, o) {
  const { x, y, w, h } = o;
  const t = o.t || 0;
  const ph = o.ph ?? PH_NORM;
  const mood = o.mood || 'ok';
  const liq = liquidCol(c, ph);
  const top = y - h;
  const nw = w * 0.17;
  const level = y - h * 0.56;
  const shake = o.shake ? Math.sin(t * 26) * 2.4 * o.shake : 0;

  // cushion: the whole silhouette, a shade darker, sat 5 px lower
  ctx.save();
  ctx.translate(shake * 0.4, 5);
  flaskPath(ctx, x, y, w, h);
  ctx.fillStyle = darken(mix(c.bgDeep, c.glass, 0.2), 0.45);
  ctx.fill();
  ctx.restore();

  // the back glass
  ctx.save();
  flaskPath(ctx, x, y, w, h);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.3);
  ctx.fill();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(x - w * 0.34, y - h);
  ctx.lineTo(x - w * 0.2, y - h);
  ctx.lineTo(x - w * 0.42, y);
  ctx.lineTo(x - w * 0.56, y);
  ctx.closePath();
  ctx.fillStyle = alpha(c.label, 0.07);
  ctx.fill();
  // the liquid, with a wobbling surface
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x - w / 2, level);
  for (let px = x - w / 2; px <= x + w / 2 + 10; px += 10) {
    ctx.lineTo(px, level + Math.sin(px * 0.05 + t * 1.6) * 2.2);
  }
  ctx.lineTo(x + w / 2, y);
  ctx.closePath();
  ctx.fillStyle = mix(liq, c.bgDeep, 0.25);
  ctx.fill();
  ctx.fillStyle = liq;
  ctx.fill();
  ctx.fillStyle = darken(liq, 0.28);
  ctx.fillRect(x - w / 2, y - 14, w, 14);
  ctx.beginPath();
  for (let px = x - w / 2; px <= x + w / 2 + 10; px += 10) {
    const py = level + Math.sin(px * 0.05 + t * 1.6) * 2.2;
    if (px === x - w / 2) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = lighten(liq, 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  // a couple of bubbles in the neck
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.3 + i * 0.33) % 1);
    ctx.beginPath();
    ctx.arc(x - nw * 0.4 + i * nw * 0.4, level - 6 - u * (level - top) * 0.5, 2 + 1.6 * u, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.glass, 0.5), 0.55 * (1 - u * 0.7));
    ctx.fill();
  }
  ctx.restore();

  // the face, drawn on the liquid
  if (o.face !== false) drawFace(ctx, c, x + shake, y - h * 0.3, w * 0.2, liq, mood, t);

  // the front glass: a rim, a highlight, a foot
  ctx.save();
  flaskPath(ctx, x + shake * 0.6, y, w, h);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - w * 0.24, y - h * 0.2, w * 0.26, Math.PI * 0.72, Math.PI * 1.06);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.7), 0.8);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  stadium(ctx, x + shake - nw - 5, top - 6, nw * 2 + 10, 11);
  ctx.fillStyle = alpha(lighten(c.glass, 0.35), 0.9);
  ctx.fill();
  ctx.restore();
}

/** The face on the flask's liquid. mood: ok | happy | worry | dead. */
function drawFace(ctx, c, x, y, r, liq, mood, t) {
  const ink = darken(liq, 0.5);
  const ey = y - r * 0.2;
  const er = r * 0.3;
  ctx.save();
  for (const s of [-1, 1]) {
    if (mood === 'dead') {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.42 - er, ey - er);
      ctx.lineTo(x + s * r * 0.42 + er, ey + er);
      ctx.moveTo(x + s * r * 0.42 + er, ey - er);
      ctx.lineTo(x + s * r * 0.42 - er, ey + er);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * r * 0.42, ey, er, er * 1.1);
      ctx.fillStyle = lighten(liq, 0.9);
      ctx.fill();
      ellipse(ctx, x + s * r * 0.42 + er * 0.25, ey + er * 0.12, er * 0.55, er * 0.62);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.2, r * 0.42, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (mood === 'worry' || mood === 'dead') {
    ctx.moveTo(x - r * 0.4, y + r * 0.5);
    ctx.quadraticCurveTo(x - r * 0.16, y + r * 0.28, x, y + r * 0.46);
    ctx.quadraticCurveTo(x + r * 0.16, y + r * 0.64, x + r * 0.4, y + r * 0.42);
  } else ctx.arc(x, y + r * 0.28, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (mood === 'ok' || mood === 'happy') {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.78, y + r * 0.2, r * 0.2, r * 0.12);
      ctx.fillStyle = alpha(lighten(c.s4, 0.1), 0.5);
      ctx.fill();
    }
  }
  if (mood === 'worry') {
    const dy = (t * 0.6) % 1;
    ellipse(ctx, x - r * 0.95, y - r * 0.75 + dy * 6, r * 0.16, r * 0.24);
    ctx.fillStyle = alpha(c.s7, 0.9 - dy * 0.5);
    ctx.fill();
  }
  ctx.restore();
}

// -- the pH scale ----------------------------------------------------------------
/** Where a pH sits along the track, in design coordinates. */
export function phX(ph, x = LAY.gauge.x, w = LAY.gauge.w) {
  const u = Math.max(0, Math.min(1, (ph - PH_LO) / (PH_HI - PH_LO)));
  return x + 26 + u * (w - 52);
}

/** A plate of text with its own opaque background, for scale numerals. */
export function numPlate(ctx, c, text, x, y, size = 14, col) {
  ctx.font = font(c, 800, size);
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.25);
  rr(ctx, x - tw / 2 - 7, y - size * 0.85, tw + 14, size * 1.7, 6);
  ctx.fill();
  ctx.fillStyle = col ?? c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

/**
 * The pH scale: a track of four coloured zones (dead, coma, slipping, steady)
 * with a marker on it. The steady band is deliberately narrow, so "barely
 * moves" and "runs away" cannot be confused.
 */
export function drawPhGauge(ctx, c, o) {
  const G = o.box ?? LAY.gauge;
  const ph = o.ph ?? PH_NORM;
  const mark = o.mark ?? ph;
  const ty = G.y + 62;
  ctx.save();
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  rr(ctx, G.x + 3, G.y + 4, G.w, G.h, 11);
  ctx.fill();
  rr(ctx, G.x, G.y, G.w, G.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  pill(ctx, c, 'pH', G.x + 18, G.y + 20, { bg: c.accent, size: 14, align: 'left' });

  // the four zones along the track
  const x0 = G.x + 26, x1 = G.x + G.w - 26;
  const zones = [
    [PH_LO, PH_DEAD, c.bad, 0.85],
    [PH_DEAD, PH_COMA, c.warning, 0.8],
    [PH_COMA, 7.34, c.warning, 0.32],
    [7.34, 7.46, c.good, 0.95],
    [7.46, PH_HI, c.stroke, 0.45],
  ];
  ctx.save();
  stadium(ctx, x0 - 6, ty - 6, x1 - x0 + 12, 12);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
  ctx.fill();
  for (const [a, b, col, k] of zones) {
    const xa = phX(a, G.x, G.w), xb = phX(b, G.x, G.w);
    stadium(ctx, Math.min(xa, xb), ty - 5, Math.max(3, Math.abs(xb - xa)), 10);
    ctx.fillStyle = alpha(col, k);
    ctx.fill();
  }
  // ticks at the two lines the course names, drawn as strokes
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  for (const v of [PH_DEAD, PH_COMA]) {
    const vx = phX(v, G.x, G.w);
    ctx.beginPath();
    ctx.moveTo(vx, ty - 6);
    ctx.lineTo(vx, ty + 6);
    ctx.stroke();
  }
  ctx.restore();

  numPlate(ctx, c, '7.4', phX(PH_NORM, G.x, G.w), G.y + 26, 14, c.label);
  const leg = [['dead', c.bad], ['coma', c.warning], ['steady', c.good]];
  let lx = G.x + 30;
  for (const [word, col] of leg) {
    lx += pill(ctx, c, word, lx, G.y + 100, { bg: col, size: 14, align: 'left' }).w + 8;
  }

  // the marker, held where the reading is rather than eased: a pointer riding
  // above the track, so it reads against every band
  const mx = phX(mark, G.x, G.w);
  const col = phCol(c, mark);
  const point = (g, dy) => {
    g.moveTo(mx, ty - 8 + dy);
    g.lineTo(mx - 10, ty - 26 + dy);
    g.lineTo(mx + 10, ty - 26 + dy);
    g.closePath();
  };
  ctx.save();
  ctx.beginPath();
  point(ctx, 4);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  point(ctx, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx, ty, 8, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx, ty - 2, 6, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

// -- props ----------------------------------------------------------------------
/** A tumbler of nimbu pani, with a lemon wedge and a tag. */
export function drawNimbuGlass(ctx, c, o) {
  const x = o.x, y = o.y, w = o.w ?? 74, h = o.h ?? 100;
  const t = o.t || 0;
  const hw = w / 2;
  const juice = c.s2;
  const fill = o.fill ?? 0.62;
  ctx.save();
  ctx.translate(o.shake ? Math.sin(t * 24) * 2 * o.shake : 0, 0);
  // cushion, then the glass itself, so the empty part is not a hole
  rr(ctx, x - hw + 3, y - h + 5, w, h, 8);
  ctx.fillStyle = darken(mix(c.bgDeep, c.glass, 0.2), 0.45);
  ctx.fill();
  rr(ctx, x - hw, y - h, w, h, 8);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.2);
  ctx.fill();
  // juice
  ctx.save();
  rr(ctx, x - hw, y - h, w, h, 8);
  ctx.clip();
  const top = y - h * fill;
  ctx.beginPath();
  ctx.moveTo(x - hw, y);
  ctx.lineTo(x - hw, top);
  for (let px = x - hw; px <= x + hw + 8; px += 8) ctx.lineTo(px, top + Math.sin(px * 0.09 + t * 2) * 1.6);
  ctx.lineTo(x + hw, y);
  ctx.closePath();
  ctx.fillStyle = mix(juice, c.bgDeep, 0.3);
  ctx.fill();
  ctx.fillStyle = juice;
  ctx.fill();
  ctx.beginPath();
  for (let px = x - hw; px <= x + hw + 8; px += 8) {
    const py = top + Math.sin(px * 0.09 + t * 2) * 1.6;
    if (px === x - hw) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = lighten(juice, 0.5);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  // glass
  rr(ctx, x - hw, y - h, w, h, 8);
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  stadium(ctx, x - hw - 2, y - h - 6, w + 4, 8);
  ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.9);
  ctx.fill();
  // a lemon wedge on the rim
  const lx = x + hw * 0.42, ly = y - h - 2;
  ctx.beginPath();
  ctx.arc(lx, ly, 13, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.strokeStyle = darken(c.s2, 0.35);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * A pair of lungs standing on their base at (x, y), breathing. `vent` pushes
 * carbon dots up the windpipe and out.
 */
export function drawLungs(ctx, c, o) {
  const x = o.x, y = o.y, s = o.s ?? 1;
  const t = o.t || 0;
  const col = c.s4;
  const lobe = (cx) => { ellipse(ctx, x + cx * s, y - 30, 21 * s, 24 * s, cx * 0.12); };
  ctx.save();
  ctx.translate(0, 4);
  for (const cx of [-22, 22]) { lobe(cx); ctx.fillStyle = darken(col, 0.42); ctx.fill(); }
  ctx.restore();
  for (const cx of [-22, 22]) { lobe(cx); ctx.fillStyle = col; ctx.fill(); }
  for (const cx of [-22, 22]) {
    ctx.beginPath();
    ctx.arc(x + cx * s - 7 * s, y - 38, 8 * s, Math.PI * 0.95, Math.PI * 1.55);
    ctx.strokeStyle = alpha(lighten(col, 0.65), 0.9);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // the windpipe and the two bronchi
  ctx.beginPath();
  ctx.moveTo(x, y - 44);
  ctx.lineTo(x, y - 72);
  ctx.strokeStyle = lighten(col, 0.3);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - 46);
  ctx.lineTo(x - 15 * s, y - 36);
  ctx.moveTo(x, y - 46);
  ctx.lineTo(x + 15 * s, y - 36);
  ctx.strokeStyle = lighten(col, 0.12);
  ctx.lineWidth = 4;
  ctx.stroke();
  const n = Math.round((o.vent ?? 0) * 5);
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.55 + i * 0.2) % 1);
    ctx.beginPath();
    ctx.arc(x - 12 + i * 9, y - 78 - u * 30, 3 + 2.5 * u, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s8, 0.9 * (1 - u * 0.8));
    ctx.fill();
  }
}

/** A little fishing boat, so the sea is somebody's sea. */
export function drawBoat(ctx, c, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const bob = Math.sin(t * 1.4) * 2.5;
  ctx.beginPath();
  ctx.moveTo(-34, bob - 12);
  ctx.quadraticCurveTo(0, bob + 12, 34, bob - 12);
  ctx.closePath();
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-36, bob - 16);
  ctx.quadraticCurveTo(0, bob + 8, 36, bob - 16);
  ctx.closePath();
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, bob - 14);
  ctx.lineTo(0, bob - 62);
  ctx.strokeStyle = darken(c.waste, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1, bob - 60);
  ctx.lineTo(26, bob - 46);
  ctx.lineTo(1, bob - 34);
  ctx.closePath();
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.restore();
}

/** A sugar cube on a small flame: where the blood's carbon dioxide comes from. */
export function drawSugarCube(ctx, c, x, y, s, t) {
  const w = 44 * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  rr(ctx, -w / 2 + 3, -w + 5, w, w, 6);
  ctx.fillStyle = darken(c.raised, 0.3);
  ctx.fill();
  rr(ctx, -w / 2, -w, w, w, 6);
  ctx.fillStyle = mix(c.raised, c.label, 0.22);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const [dx, dy] of [[-8, -30], [8, -22], [0, -12]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.labelMuted, 0.8);
    ctx.fill();
  }
  ctx.restore();
  drawFlame(ctx, c, x, y + 4, s * (0.8 + 0.12 * Math.sin(t * 9)), t);
}

/** The sea, in three wave layers, with a volcano and a line of chimneys. */
export function drawSea(ctx, c, o) {
  const x = o.x, y = o.y, w = o.w, h = o.h, t = o.t || 0;
  const layers = [
    { dy: 0, k: 0.42, amp: 7, sp: 0.5 },
    { dy: 14, k: 0.24, amp: 9, sp: 0.34 },
    { dy: 30, k: 0.1, amp: 11, sp: 0.22 },
  ];
  for (const [i, L] of layers.entries()) {
    ctx.beginPath();
    ctx.moveTo(x, y + L.dy);
    for (let px = 0; px <= w; px += 10) {
      ctx.lineTo(x + px, y + L.dy + Math.sin(px * 0.035 + t * L.sp + i) * L.amp);
    }
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = mix(c.water, c.bgDeep, L.k);
    ctx.fill();
  }
}

export function drawVolcano(ctx, c, x, base, s, t) {
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-54, 0);
  ctx.quadraticCurveTo(-30, -40, -16, -62);
  ctx.lineTo(16, -62);
  ctx.quadraticCurveTo(30, -40, 54, 0);
  ctx.closePath();
  ctx.fillStyle = darken(mix(c.waste, c.bgDeep, 0.35), 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-50, -4);
  ctx.quadraticCurveTo(-28, -40, -15, -60);
  ctx.lineTo(15, -60);
  ctx.quadraticCurveTo(28, -40, 50, -4);
  ctx.closePath();
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -60);
  ctx.lineTo(16, -60);
  ctx.lineTo(11, -53);
  ctx.lineTo(-11, -53);
  ctx.closePath();
  ctx.fillStyle = lighten(c.s2, 0.1);
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const u = ((t * 0.22 + i * 0.25) % 1);
    ctx.beginPath();
    ctx.arc(x + 6 + u * 26, base - 62 * s - u * 92 * s, 6 + 10 * u, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.labelMuted, 0.4 * (1 - u * 0.85));
    ctx.fill();
  }
}

/** A low far shore, for the chimneys to stand on. */
export function drawShore(ctx, c, x0, x1, y) {
  ctx.beginPath();
  ctx.moveTo(x0, y + 22);
  ctx.lineTo(x0 + 18, y + 6);
  ctx.lineTo(x1 - 24, y + 2);
  ctx.lineTo(x1, y + 14);
  ctx.lineTo(x1, y + 30);
  ctx.lineTo(x0, y + 30);
  ctx.closePath();
  ctx.fillStyle = darken(mix(c.waste, c.bgDeep, 0.45), 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0, y + 18);
  ctx.lineTo(x0 + 18, y + 2);
  ctx.lineTo(x1 - 24, y - 2);
  ctx.lineTo(x1, y + 10);
  ctx.lineTo(x1, y + 26);
  ctx.lineTo(x0, y + 26);
  ctx.closePath();
  ctx.fillStyle = mix(c.waste, c.bgDeep, 0.55);
  ctx.fill();
}

/** A row of small chimneys, each with a puff of carbon dioxide. */
export function drawChimneys(ctx, c, x, base, n, t) {
  for (let i = 0; i < n; i++) {
    const cx = x + i * 26;
    const hh = 30 + (i % 3) * 9;
    rr(ctx, cx - 8, base - hh, 16, hh, 4);
    ctx.fillStyle = darken(mix(c.waste, c.bgDeep, 0.45), 0.3);
    ctx.fill();
    rr(ctx, cx - 10, base - hh, 16, hh, 4);
    ctx.fillStyle = mix(c.waste, c.bgDeep, 0.55);
    ctx.fill();
    const u = ((t * 0.4 + i * 0.31) % 1);
    ctx.beginPath();
    ctx.arc(cx - 2 + u * 10, base - hh - 6 - u * 30, 3 + 5 * u, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s8, 0.75 * (1 - u * 0.9));
    ctx.fill();
  }
}

// -- the log card ---------------------------------------------------------------
/** A running record of the doses and what each one did to the reading. */
export function drawLog(ctx, c, rows, box) {
  const L = box ?? LAY.log;
  drawCard(ctx, c, L.x, L.y, L.w, L.h);
  pill(ctx, c, 'your doses', L.x + 14, L.y + 20, { bg: c.accent, size: 14, align: 'left' });
  if (!rows.length) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('nothing added yet', L.x + 16, L.rows[1]);
    return;
  }
  rows.slice(0, 3).forEach((r, i) => {
    const y = L.rows[i];
    if (y == null) return;
    ctx.fillStyle = i === 0 ? c.label : c.labelMuted;
    ctx.font = font(c, i === 0 ? 800 : 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.text, L.x + 16, y);
    pill(ctx, c, r.value, L.x + L.w - 16, y, { bg: r.bg, size: 14, align: 'right' });
  });
}
