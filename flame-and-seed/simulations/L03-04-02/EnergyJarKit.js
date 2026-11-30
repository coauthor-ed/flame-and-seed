/**
 * EnergyJarKit - lesson L03-04-02, "Where the heat goes". The two bins of the
 * slide (jiggle, which the thermometer reads, and grips, which it cannot), the
 * pan on Ajji's flame that the heat is poured into, the crowd of water
 * molecules that live in the pan, and the plumbing that carries the sim's
 * coloured "energy fluid" from the flame out to whichever bin it is assigned
 * to. Not a scene: nothing here extends StoryScene.
 *
 * The model is real, and the numbers are real. A pan holds MASS_G grams of one
 * substance; the flame delivers RATE_J joules a second; the substance has a real
 * specific heat, a real latent heat of fusion and a real latent heat of
 * vapourisation. Heat can only go into jiggle (molecular motion, which the
 * thermometer sees) or into grips (breaking the lattice and pulling molecules
 * apart, which it cannot). So a plateau at 0 degrees and a plateau at 100
 * degrees fall out of the arithmetic instead of being drawn on.
 *
 * The bins are the ledger: binJiggle + binGrips is always exactly the heat the
 * learner has poured in (check it in the unit test at the foot of this file).
 * The bins are the Lens's own picture, not a thing - the Lens card says so.
 *
 * Reuses StoryKit for the look and HillKit's drawRunLog for the record card, so
 * the thermometer, the bins and the log are the course's own.
 */
import {
  alpha, mix, lighten, darken, font, rr, ellipse, pill, popAt, leader, mulberry32, blob,
  drawFlame, drawStink, sparkle, drawClockIcon,
} from '../shared/StoryKit.js';
import { drawRunLog } from '../shared/HillKit.js';
import { drawKabir as castKabir } from '../shared/CastKit.js';

const TAU = Math.PI * 2;

// -- The model numbers (all real, all logged) -----------------------------------

/** Grams in the pan. */
export const MASS_G = 5;
/** Joules the flame delivers a second onto the pan. */
export const RATE_J = 550;
/**
 * A full bin. The biggest number the lesson ever pours in is 55% of the boiling
 * plateau of 5 g of water, 6.2 kJ, so that is what "full" means here. Warming the
 * same water from 0 to 100 degrees is a third of a bin, and melting ice a
 * quarter - which is the point: the plateau bins look much fuller than the
 * warming one.
 */
export const BIN_FULL_J = MASS_G * 2257 * 0.55;   // about 6.2 kJ, 55% of the boiling plateau
/** How much of the boiling plateau the sim shows before it stops the flame. */
export const BOIL_SHOW = 0.55;

/**
 * Specific heats (J/g/K) and latent heats (J/g) are the real ones. Iron's
 * melting point (1538) and boiling point (2862) are the real ones too, so the
 * scene can honestly say a flame under iron never gets near melting it.
 */
export const SUBSTANCES = {
  water: {
    label: 'water', start: 20, phase: 'liquid', c: 4.18, cSolid: 4.18, Lf: 334, Lv: 2257,
    melt: 0, boil: 100, cap: 100, col: 'water',
    capNote: '100 \u00b0C \u00b7 boiling next',
  },
  ice: {
    label: 'ice', meltLabel: 'water', start: 0, phase: 'solid', c: 4.18, cSolid: 2.1, Lf: 334, Lv: 2257,
    melt: 0, boil: 100, cap: 100, col: 'glass',
    capNote: '100 \u00b0C \u00b7 boiling next',
  },
  oil: {
    label: 'oil', start: 20, phase: 'liquid', c: 1.8, cSolid: 1.8, Lf: 0, Lv: 0,
    melt: -20, boil: 300, cap: 200, col: 's2',
    capNote: 'still liquid at 200 \u00b0C',
  },
  iron: {
    label: 'iron', start: 20, phase: 'solid', c: 0.45, cSolid: 0.45, Lf: 247, Lv: 340,
    melt: 1538, boil: 2862, cap: 200, col: 'labelMuted',
    capNote: 'still solid \u00b7 melts at 1538',
  },
};
export const SUBSTANCES_LIST = ['water', 'ice', 'oil', 'iron'];

/** The colour a substance's molecules are drawn in. */
export function substanceCol(c, key) { return c[SUBSTANCES[key].col]; }

/** 1670 -> "1.7 kJ". */
export function kiloJ(j) { return `${(j / 1000).toFixed(1)} kJ`; }

// -- The pan ---------------------------------------------------------------------

/**
 * The pan model. Heat is poured in at RATE_J joules a second and has exactly two
 * places to go: binJiggle (it raises the temperature) and binGrips (it breaks
 * lattice and pulls molecules apart). The pour auto-stops at every event, so one
 * press of the flame button is one stage of the story.
 *
 * oneBin: true is Kabir's world (the what-if). There is no grips bin, so nothing
 * ever melts: the temperature runs straight past 0 and past 100 with the solid
 * still in the pan, and at `breakAt` degrees the crystal falls apart.
 */
export class Pan {
  constructor(key, o = {}) {
    this.oneBin = !!o.oneBin;
    this.breakAt = o.breakAt ?? 60;
    this.reset(key);
  }

  reset(key) {
    const s = SUBSTANCES[key];
    this.key = key;
    this.s = s;
    this.phase = this.oneBin ? 'solid' : s.phase;
    this.T = this.oneBin ? 0 : s.start;
    this.frac = 0;                 // how far through the melt or the boil
    this.binJiggle = 0;            // joules that went into molecular motion
    this.binGrips = 0;             // joules that went into bonds
    this.pouring = false;
    this.elapsed = 0;              // seconds under the flame this run
    this.inRun = 0;                // joules into the current run
    this.inJiggleRun = 0;
    this.broke = false;            // the one-bin crystal has fallen apart
    this.wasJiggle = false;
    this.startT = this.T;
    this._boilSeen = false;
  }

  /** The specific heat of whatever is in the pan right now. */
  get c() { return this.phase === 'solid' ? (this.s.cSolid ?? this.s.c) : this.s.c; }

  /** What to call the stuff in the pan right now. */
  get name() { return this.phase === 'solid' ? this.s.label : (this.s.meltLabel ?? this.s.label); }

  /** Joules the next phase change still needs before jiggle is allowed again. */
  pending() {
    if (this.oneBin) return 0;
    if (this.phase === 'solid') {
      if (this.T < this.s.melt || this.s.Lf <= 0) return 0;
      return MASS_G * this.s.Lf * (1 - this.frac);
    }
    if (this.phase === 'liquid') {
      if (this.T < this.s.boil || this.s.Lv <= 0) return 0;
      return MASS_G * this.s.Lv * (1 - this.frac);
    }
    return 0;
  }

  /** True when the sim refuses the jiggle bin: a change of state is waiting. */
  blocked() { return this.pending() > 1e-6; }

  /** Say the pan is already sitting at its boiling point (the record was seeded). */
  markBoiling() { this._boilSeen = true; this.T = Math.max(this.T, this.s.boil); }

  /** Phase-change work done so far, 0..1 (the melt, or the boil). */
  get progress() { return this.phase === 'gas' ? 1 : this.frac; }

  /** What the pan is doing right now, for a chip. */
  get stateName() {
    if (this.oneBin) return this.broke ? 'fell apart' : 'still solid';
    if (this.phase === 'gas') return 'steam';
    if (this.blocked()) return this.phase === 'solid' ? 'melting' : 'boiling';
    if (this.phase === 'solid') return this.T < this.s.melt ? 'warming' : 'melting';
    return this.T < this.s.boil ? 'warming' : 'boiling';
  }

  /**
   * One frame of pouring. bin is 'jiggle' or 'grips'; the model overrides it
   * whenever a phase change is waiting, which is the whole point. Returns the
   * name of the event that just ended the run, or null.
   */
  step(d, bin, rate = RATE_J) {
    if (!this.pouring) return null;
    let q = rate * d;
    this.elapsed += d;
    this.inRun += q;
    this.wasJiggle = true;
    const ev = [];
    const pend = this.pending();
    // All of it, or none of it: while a change of state is waiting, every joule
    // the flame delivers goes into bonds, so a plateau reads exactly 0 and
    // exactly 100, and the frame that finishes a melt cannot tip the meltwater
    // over zero either.
    if (pend > 0) {
      this.binGrips += q;
      this._work(q, ev);
    } else {
      // Nothing to grip: jiggle is the only place left for the heat, whichever
      // bin the learner pointed at. The scene puts a chip on it.
      this.binJiggle += q;
      this.inJiggleRun += q;
      this.T += q / (MASS_G * this.c);
      if (!this.oneBin) {
        if (this.phase === 'solid') this.T = Math.min(this.T, this.s.melt);
        else if (this.phase === 'liquid') this.T = Math.max(this.s.melt, Math.min(this.s.boil, this.T));
      }
    }
    // Only these end a run. melt-start and boil-start are progress, not endings,
    // and step() returns a name or null - never a list.
    if (this.oneBin) return this._oneBinEnd();
    if (ev.includes('melted')) return this._stop('melted');
    // The boiling stage shows 55% of the plateau, then the flame cuts out: a
    // quarter of a minute of watching a thermometer that will not move is
    // enough, and the record says plainly how far it got.
    if (this.phase === 'liquid' && this.T >= this.s.boil) {
      if (!this._boilSeen) { this._boilSeen = true; return this._stop('boil-start'); }
      if (this.frac >= BOIL_SHOW) return this._stop('boil-shown');
    }
    if (this.T >= this.s.cap && this.pending() <= 1e-6) return this._stop('cap');
    return null;
  }

  _stop(name) { this.pouring = false; return name; }

  _oneBinEnd() {
    if (!this.broke && this.T >= this.breakAt) { this.broke = true; return this._stop('fell-apart'); }
    if (this.T >= 100) return this._stop('cap');
    return null;
  }

  /** Spend q on the phase change, pushing the state along. */
  _work(q, ev) {
    let guard = 0;
    while (q > 1e-9 && guard++ < 6) {
      if (this.phase === 'solid' && this.T >= this.s.melt && this.frac < 1 && this.s.Lf > 0) {
        if (this.frac <= 1e-9) ev.push('melt-start');
        const u = Math.min(q, MASS_G * this.s.Lf);
        this.frac = Math.min(1, this.frac + u / (MASS_G * this.s.Lf));
        q -= u;
        if (this.frac >= 1) { this.phase = 'liquid'; this.frac = 0; ev.push('melted'); } else return;
      } else if (this.phase === 'liquid' && this.T >= this.s.boil && this.frac < 1 && this.s.Lv > 0) {
        if (this.frac <= 1e-9) ev.push('boil-start');
        const u = Math.min(q, MASS_G * this.s.Lv);
        this.frac = Math.min(1, this.frac + u / (MASS_G * this.s.Lv));
        q -= u;
        if (this.frac >= 1) { this.phase = 'gas'; this.frac = 0; ev.push('boiled'); } else return;
      } else return;
    }
  }
}

// -- Layout ----------------------------------------------------------------------

/** The observe and what-if layout: pan on the left, bins on the right. */
export const LAY = {
  bench: 368,
  pan: { x0: 40, x1: 250, y0: 148, y1: 344 },
  flame: { x: 145, y: 352 },
  crowd: { x0: 48, y0: 172, x1: 214, y1: 337 },
  thermo: { x: 232, yTop: 194, yBot: 326 },
  riser: { x: 272, y0: 142, y1: 76 },
  pipe: { x0: 272, x1: 628, y: 76 },
  bins: {
    jig: { x: 320, y: 96, w: 160, h: 140 },
    grip: { x: 500, y: 96, w: 160, h: 140 },
  },
  temp: { x: 320, y: 254, w: 340, h: 72 },
  gauge: { x: 320, y: 340, w: 340, h: 36 },
  log: { x: 14, y: 396, w: 288 },
  plateaus: { x: 320, y: 396, w: 340 },
  strip: 30,
};

/** The label and the honest little sub-tag inside each bin. */
export const BIN_TAGS = {
  jig: { label: 'jiggle', sub: 'sees it' },
  grip: { label: 'grips', sub: 'cannot see it' },
};

/** The explain layout: the pan in the middle, a bin on each side of it. */
export const LAB = {
  bench: 368,
  benchX: [220, 460],
  pan: { x0: 250, x1: 430, y0: 148, y1: 344 },
  flame: { x: 340, y: 352 },
  crowd: { x0: 258, y0: 172, x1: 404, y1: 337 },
  thermo: { x: 418, yTop: 194, yBot: 326 },
  rail: 108,
  bins: {
    jig: { x: 40, y: 132, w: 152, h: 172 },
    grip: { x: 488, y: 132, w: 152, h: 172 },
  },
  readL: { x: 40, y: 312, w: 152, h: 58 },
  readR: { x: 488, y: 312, w: 152, h: 58 },
  strip: 30,
  lower: 392,
};

/** How much of the pan's height a full solid, liquid or gas block fills. */
export const FILL = { solid: 0.9, liquid: 0.72, gas: 1 };

/** The what-if layout: the pan, Kabir, a glass of nimbu pani, and the record. */
export const KAB = {
  glass: { x: 274, y: 362, h: 52 },
  kabir: { x: 62, y: 470 },
  chipX: 205,
  log: { x: 320, y: 410, w: 340, h: 96 },
  drink: { y: 384 },
  nails: { x1: 340, y1: 398, a: 222, b: 458, y2: 440 },
  results: { x: 196, ys: [402, 440, 478] },
};

// -- One molecule ----------------------------------------------------------------

/**
 * A molecule with a face. Baby proportions, big eyes with a sparkle, and a mood:
 * 'ok' smiles, 'strain' squeezes and frowns while it is still held in the
 * lattice, 'hot' has its mouth open, 'dead' has x-eyes once the crystal has
 * fallen apart in Kabir's world.
 */
export function drawMol(ctx, c, x, y, r, col, o = {}) {
  const t = o.t ?? 0;
  const mood = o.mood ?? 'ok';
  const ph = o.ph ?? 0;
  ctx.beginPath(); ctx.arc(x, y + 2.5, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.42); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.33, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  if (r < 8) return;
  const ex = r * 0.32, ey = -r * 0.06, er = r * 0.22;
  ctx.strokeStyle = darken(col, 0.74); ctx.lineWidth = 2; ctx.lineCap = 'round';
  if (mood === 'dead') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * ex - er * 0.6, y + ey - er * 0.6); ctx.lineTo(x + s * ex + er * 0.6, y + ey + er * 0.6);
      ctx.moveTo(x + s * ex + er * 0.6, y + ey - er * 0.6); ctx.lineTo(x + s * ex - er * 0.6, y + ey + er * 0.6);
      ctx.stroke();
    }
    return;
  }
  const blink = Math.sin(t * 1.1 + ph * 5) > 0.962 ? 0.14 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * ex, y + ey, er, er * 1.12 * blink);
    ctx.fillStyle = lighten(col, 0.92); ctx.fill();
    ellipse(ctx, x + s * ex + er * 0.28, y + ey + er * 0.18, er * 0.52, er * 0.58 * blink);
    ctx.fillStyle = darken(col, 0.84); ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'strain') ctx.arc(x, y + r * 0.36, r * 0.24, Math.PI * 1.12, Math.PI * 1.88);
  else if (mood === 'hot') ctx.arc(x, y + r * 0.3, r * 0.16, 0, TAU);
  else ctx.arc(x, y + r * 0.28, r * 0.22, Math.PI * 0.15, Math.PI * 0.85);
  ctx.strokeStyle = darken(col, 0.7); ctx.stroke();
}

/** The grip link between two neighbouring molecules: a cushion bar with a core. */
export function drawBond(ctx, c, x0, y0, x1, y1, k, col) {
  const w = 1.8 + 2.2 * Math.max(0, Math.min(1, k));
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = w + 2; ctx.stroke();
  ctx.strokeStyle = mix(col, c.bgDeep, 1 - 0.75 * k); ctx.lineWidth = w; ctx.stroke();
}

// -- The crowd in the pan ---------------------------------------------------------

/**
 * The molecules: a packed lattice that comes apart bond by bond, then a jostling
 * liquid, then steam filling the pan. One seed per crowd, so the same pour always
 * breaks the same bonds in the same order and the scene is reproducible.
 */
export class Crowd {
  constructor(o) {
    this.box = o.box;
    this.cols = o.cols ?? 6;
    this.rows = o.rows ?? 5;
    this.r = o.r ?? 11;
    this.rnd = mulberry32(o.seed ?? 7);
    this.n = this.cols * this.rows;
    this.m = [];
    const sx = (this.box.x1 - this.box.x0) / this.cols;
    const sy = (this.box.y1 - this.box.y0) / this.rows;
    for (let j = 0; j < this.rows; j++) {
      for (let i = 0; i < this.cols; i++) {
        this.m.push({
          i, j, bonds: [],
          hx: this.box.x0 + (i + 0.5) * sx, hy: this.box.y0 + (j + 0.5) * sy,
          px: 0, py: 0, pooled: false, lastX: 0, lastY: 0,
          x: this.box.x0 + (i + 0.5) * sx, y: this.box.y0 + (j + 0.5) * sy,
          vx: 0, vy: 0, ph: this.rnd() * TAU, fre: 0,
        });
      }
    }
    this.bonds = [];
    for (let j = 0; j < this.rows; j++) {
      for (let i = 0; i < this.cols; i++) {
        const a = j * this.cols + i;
        if (i < this.cols - 1) this.bonds.push({ a, b: a + 1, thr: 0 });
        if (j < this.rows - 1) this.bonds.push({ a, b: a + (this.cols), thr: 0 });
      }
    }
    this.bonds.forEach((bd, k) => { this.m[bd.a].bonds.push(k); this.m[bd.b].bonds.push(k); });
    // Bonds break in a scattered order, not left to right.
    const order = this.bonds.map((_, k) => k);
    for (let k = order.length - 1; k > 0; k--) {
      const r = Math.floor(this.rnd() * (k + 1));
      const tmp = order[k]; order[k] = order[r]; order[r] = tmp;
    }
    order.forEach((k, rank) => { this.bonds[k].thr = (rank + 0.5) / this.bonds.length; });
    this.snaps = [];
    this._frac = 0;
    this._phase = null;
    this.top = this.box.y0;
  }

  /** Repool every molecule inside the free region (called when the phase changes). */
  repool(free) {
    for (const m of this.m) { m.pooled = free; if (free) this._home(m); }
  }

  _home(m) {
    const b = this.box, r = this.r;
    m.px = b.x0 + r + this.rnd() * Math.max(1, b.x1 - b.x0 - 2 * r);
    const hi = b.y1 - r;
    const lo = Math.max(this.top + r, b.y0 + r);
    m.py = lo + this.rnd() * Math.max(2, hi - lo);
  }

  /**
   * o: { temp, phase, frac, oneBin, broke }. `frac` is the melt or boil fraction
   * of the pan, which decides how many bonds have gone.
   */
  update(d, o) {
    const b = this.box, r = this.r;
    const temp = o.temp ?? 0;
    const amp = 1.1 + 8.6 * Math.sqrt(Math.max(0, temp) / 120);
    const phase = o.phase ?? 'liquid';
    const frac = o.frac ?? 0;
    const fill = phase === 'solid' ? FILL.solid : phase === 'liquid' ? FILL.liquid : FILL.gas;
    this.top = b.y1 - fill * (b.y1 - b.y0);
    // The pool is re-rolled once, when the phase changes - never every frame.
    if (phase !== this._phase) { this._phase = phase; this.repool(phase !== 'solid'); }

    for (const m of this.m) {
      if (phase === 'solid') {
        let broken = 0;
        for (const k of m.bonds) if (frac >= this.bonds[k].thr) broken++;
        const nowFre = m.bonds.length ? broken / m.bonds.length : 1;
        if (nowFre >= 0.999 && !m.pooled) { m.pooled = true; this._home(m); }
        m.fre = nowFre;
      } else {
        m.fre = 1; m.pooled = true;
        if (m.py < this.top + r) this._home(m);
      }
      const tx = m.pooled ? m.px : m.hx;
      const ty = m.pooled ? m.py : m.hy;
      const k = 88 - 66 * m.fre;
      const damp = 12 - 6.4 * m.fre;
      const lock = o.oneBin ? 0.6 : 0.22;   // a lattice with nothing holding it shakes harder
      const kick = amp * (lock + (1 - lock) * m.fre) * 105;
      m.vx += (tx - m.x) * k * d + (this.rnd() - 0.5) * kick * d;
      m.vy += (ty - m.y) * k * d + (this.rnd() - 0.5) * kick * d;
      m.vx *= Math.max(0, 1 - damp * d);
      m.vy *= Math.max(0, 1 - damp * d);
      m.lastX = m.x; m.lastY = m.y;
      m.x += m.vx * d; m.y += m.vy * d;
      m.x = Math.max(b.x0 + r, Math.min(b.x1 - r, m.x));
      m.y = Math.max(this.top + r, Math.min(b.y1 - r, m.y));
    }
    // A bond that lets go goes with a small snap.
    if (phase === 'solid' && frac > this._frac) {
      for (let k = 0; k < this.bonds.length; k++) {
        const bd = this.bonds[k];
        if (this._frac < bd.thr && frac >= bd.thr) {
          this.snaps.push({ x: (this.m[bd.a].x + this.m[bd.b].x) / 2, y: (this.m[bd.a].y + this.m[bd.b].y) / 2, life: 0 });
        }
      }
    }
    this._frac = frac;
    for (const s of this.snaps) s.life += d;
    this.snaps = this.snaps.filter((s) => s.life < 0.5);
  }

  draw(ctx, c, t, o) {
    const col = o.col;
    const bondCol = c.s5;
    if ((o.phase ?? 'liquid') === 'solid' && !o.oneBin) {
      for (const bd of this.bonds) {
        const k = 1 - Math.max(0, Math.min(1, (o.frac ?? 0) / bd.thr));
        if (k <= 0.02) continue;
        const a = this.m[bd.a], b = this.m[bd.b];
        drawBond(ctx, c, a.x, a.y, b.x, b.y, k, bondCol);
      }
    }
    for (const s of this.snaps) {
      ctx.save();
      ctx.globalAlpha = 1 - s.life / 0.5;
      sparkle(ctx, s.x, s.y, 7, lighten(bondCol, 0.3));
      ctx.restore();
    }
    const mood = o.mood ?? 'ok';
    for (const m of this.m) {
      const mm = o.oneBin && o.broke ? 'dead' : mood;
      drawMol(ctx, c, m.x, m.y, this.r, col, { t, ph: m.ph, mood: mm });
    }
  }
}

// -- The pan, drawn ---------------------------------------------------------------

/** The liquid body and its surface, or the crystal block, inside the glass. */
export function drawContents(ctx, c, box, o) {
  const phase = o.phase ?? 'liquid';
  const fill = phase === 'solid' ? FILL.solid : phase === 'liquid' ? FILL.liquid : FILL.gas;
  const top = o.top ?? (box.y1 - fill * (box.y1 - box.y0));
  const x0 = box.x0 + 7, x1 = box.x1 - 7;
  const col = o.col;
  if (phase === 'solid') {
    // A crystal: blocky body with a zig-zag top and a few facets.
    rr(ctx, x0, top, x1 - x0, box.y1 - top, 6);
    ctx.fillStyle = mix(c.bgDeep, col, 0.34); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x0, top + 5);
    const teeth = 5, tw = (x1 - x0) / teeth;
    for (let i = 0; i < teeth; i++) {
      ctx.lineTo(x0 + (i + 0.5) * tw, top - 3);
      ctx.lineTo(x0 + (i + 1) * tw, top + 5);
    }
    ctx.lineTo(x1, top + 5);
    ctx.strokeStyle = alpha(lighten(col, 0.25), 0.85); ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0 + 8, top + 26); ctx.lineTo(x1 - 14, box.y1 - 16);
    ctx.moveTo(x1 - 8, top + 34); ctx.lineTo(x0 + 16, box.y1 - 10);
    ctx.strokeStyle = alpha(col, 0.28); ctx.lineWidth = 2; ctx.stroke();
    if (o.broke) {
      // it did not melt, it came apart
      ctx.beginPath();
      const seedPts = [[0.24, 0.12], [0.52, 0.3], [0.34, 0.62], [0.72, 0.52], [0.62, 0.86]];
      for (const [fx, fy] of seedPts) {
        const bx = x0 + (x1 - x0) * fx, by = top + (box.y1 - top) * fy;
        ctx.moveTo(bx - 13, by - 9); ctx.lineTo(bx + 2, by + 3); ctx.lineTo(bx - 5, by + 11);
        ctx.moveTo(bx + 2, by + 3); ctx.lineTo(bx + 14, by - 6);
      }
      ctx.strokeStyle = c.bad; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.stroke();
    }
  } else {
    const tt = o.t ?? 0;
    rr(ctx, x0, top, x1 - x0, box.y1 - top, 7);
    ctx.fillStyle = mix(c.bgDeep, col, phase === 'gas' ? 0.24 : 0.42); ctx.fill();
    // A wavy surface with a lighter band under it.
    const ph = o.ph ?? 0;
    ctx.beginPath();
    ctx.moveTo(x0, top + 6);
    const segs = 4, sw = (x1 - x0) / segs;
    for (let i = 0; i < segs; i++) {
      ctx.quadraticCurveTo(x0 + (i + 0.5) * sw, top + 6 + 4 * Math.sin(tt * 2.4 + i * 1.7 + ph), x0 + (i + 1) * sw, top + 6);
    }
    ctx.lineTo(x1, top + 16); ctx.lineTo(x0, top + 16); ctx.closePath();
    ctx.fillStyle = mix(c.bgDeep, col, 0.78); ctx.fill();
    if (phase === 'liquid') {
      ctx.beginPath();
      ctx.moveTo(x0 + 8, box.y1 - 10);
      ctx.quadraticCurveTo((x0 + x1) / 2, box.y1 - 16, x1 - 8, box.y1 - 10);
      ctx.strokeStyle = alpha(lighten(col, 0.5), 0.5); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  if (phase === 'gas' || o.boiling) {
    const bt = o.t ?? 0;
    // bubbles climbing from the floor, and steam off the top
    for (let i = 0; i < 5; i++) {
      const u = ((bt * 0.55 + i / 5) % 1);
      const bx = x0 + 18 + ((i * 53) % (x1 - x0 - 36));
      const by = box.y1 - 10 - u * (box.y1 - 10 - top);
      const rr2 = 3.4 + 2.6 * Math.sin(u * Math.PI);
      ctx.beginPath(); ctx.arc(bx + 3 * Math.sin(u * 9 + i), by, rr2, 0, TAU);
      ctx.fillStyle = darken(lighten(col, 0.6), 0.3); ctx.fill();
      ctx.beginPath(); ctx.arc(bx + 3 * Math.sin(u * 9 + i), by - 1, rr2 - 1, 0, TAU);
      ctx.fillStyle = alpha(lighten(col, 0.75), 0.7); ctx.fill();
    }
    for (let i = 0; i < 4; i++) {
      drawStink(ctx, x0 + 22 + i * ((x1 - x0 - 44) / 3), top - 6, bt * 0.6 + i * 0.3, alpha(lighten(col, 0.55), 0.8), 0.9);
    }
  }
  return top;
}

/** The glass: a flat-walled beaker drawn over the contents. */
export function drawGlass(ctx, c, box) {
  const { x0, x1, y0, y1 } = box;
  const r = 12;
  ctx.beginPath();
  ctx.moveTo(x0, y0 + 4);
  ctx.lineTo(x0, y1 - r);
  ctx.quadraticCurveTo(x0, y1, x0 + r, y1);
  ctx.lineTo(x1 - r, y1);
  ctx.quadraticCurveTo(x1, y1, x1, y1 - r);
  ctx.lineTo(x1, y0 + 4);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.09);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9); ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.stroke();
  // rim and base
  ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, y0 + 4, (x1 - x0) / 2, 7, 0, 0, TAU);
  ctx.fillStyle = alpha(c.glass, 0.16); ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.95); ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(x0 + r * 0.7, y0 + 46, 12, Math.PI * 1.15, Math.PI * 1.5);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.75); ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.stroke();
  // a couple of measurement ticks on the glass
  ctx.beginPath();
  for (let i = 1; i <= 3; i++) {
    const y = box.y1 - (box.y1 - box.y0) * (i / 4);
    ctx.moveTo(x0 + 2, y); ctx.lineTo(x0 + 9, y);
  }
  ctx.strokeStyle = alpha(c.glass, 0.5); ctx.lineWidth = 2; ctx.stroke();
}

/** The wire gauze the pan stands on, and the flame under it. */
export function drawStove(ctx, c, x, y, t, on) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const yy = y + i * 4;
    const half = 62 - Math.abs(i - 2) * 12;
    ctx.moveTo(x - half, yy); ctx.lineTo(x + half, yy);
  }
  ctx.strokeStyle = mix(c.labelMuted, c.bgDeep, 0.35); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.stroke();
  if (on) drawFlame(ctx, c, x, y + 4, 1.05, t);
  else {
    // A cold burner still needs a pilot: a small, quiet blue ring.
    ctx.beginPath(); ctx.arc(x, y + 4, 5, 0, TAU);
    ctx.fillStyle = alpha(c.accent, 0.55); ctx.fill();
  }
}

/** The thermometer standing in the pan, with a real column and real tick marks. */
export function drawThermometer(ctx, c, x, yTop, yBot, T, o = {}) {
  const lo = -20, hi = 120;
  const k = Math.max(0, Math.min(1, (T - lo) / (hi - lo)));
  const body = mix(c.bgDeep, c.glass, 0.16);
  rr(ctx, x - 11, yTop - 8, 22, yBot - yTop + 30, 11);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6); ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85); ctx.lineWidth = 2; ctx.stroke();
  rr(ctx, x - 5, yTop, 10, yBot - yTop, 5);
  ctx.fillStyle = body; ctx.fill();
  const col = c.flame;
  const h = Math.max(2, k * (yBot - yTop));
  rr(ctx, x - 2.5, yBot - h, 5, h, 3);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, yBot + 11, 12, 0, TAU);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, yBot + 8, 12, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - 4, yBot + 4, 3.6, 2.4, -0.6);
  ctx.fillStyle = lighten(col, 0.5); ctx.fill();
  // scale ticks at 0, 50 and 100 degrees, on the left of the tube
  if (o.ticks !== false) {
    ctx.beginPath();
    for (const v of [0, 50, 100]) {
      const yy = yBot - ((v - lo) / (hi - lo)) * (yBot - yTop);
      ctx.moveTo(x - 7, yy); ctx.lineTo(x - 16, yy);
    }
    ctx.strokeStyle = alpha(c.labelMuted, 0.9); ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.stroke();
  }
  pill(ctx, c, '\u00b0C', x + 26, yTop - 6, { bg: c.labelMuted, size: 14 });
}

// -- The two bins -------------------------------------------------------------------

/** o: { col, label, sub, value, active, gone, t }. Drawn as a vessel that fills. */
export function drawBin(ctx, c, box, o) {
  const { x, y, w, h } = box;
  const col = o.gone ? c.stroke : o.col;
  rr(ctx, x, y + 5, w, h, 12);
  ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = mix(c.bgDeep, col, o.gone ? 0.05 : 0.1); ctx.fill();

  let over = false;
  if (!o.gone) {
    const k = Math.max(0, Math.min(1, o.value / BIN_FULL_J));
    over = o.value > BIN_FULL_J * 1.02;
    const inner = h - 18;
    const fh = inner * k;
    if (fh > 1) {
      const fy = y + h - 9 - fh;
      rr(ctx, x + 9, fy, w - 18, fh + 4, 8);
      ctx.fillStyle = mix(c.bgSurface, col, 0.46); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 9, fy + 3);
      const segs = 3, sw = (w - 18) / segs;
      for (let i = 0; i < segs; i++) {
        ctx.quadraticCurveTo(x + 9 + (i + 0.5) * sw, fy + 3 - 4 * Math.sin(o.t * 2.6 + i * 2.1), x + 9 + (i + 1) * sw, fy + 3);
      }
      ctx.lineTo(x + w - 9, fy + 9); ctx.lineTo(x + 9, fy + 9); ctx.closePath();
      ctx.fillStyle = mix(c.bgSurface, col, 0.9); ctx.fill();
    }
    // three marks up the left wall, and a dashed line at "full"
    ctx.beginPath();
    for (let i = 1; i <= 3; i++) {
      const yy = y + h - 9 - inner * (i / 4);
      ctx.moveTo(x + 4, yy); ctx.lineTo(x + 14, yy);
    }
    ctx.strokeStyle = alpha(col, 0.55); ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.setLineDash([5, 5]);
    ctx.moveTo(x + 6, y + 9); ctx.lineTo(x + w - 6, y + 9);
    ctx.strokeStyle = over ? c.warning : alpha(col, 0.5);
    ctx.lineWidth = over ? 3 : 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // the mouth: an ellipse across the top, so the bin is a vessel
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 5, w / 2 - 3, 8, 0, 0, TAU);
  ctx.fillStyle = mix(c.bgDeep, col, o.gone ? 0.05 : 0.2); ctx.fill();
  ctx.strokeStyle = o.gone ? alpha(c.bad, 0.7) : alpha(col, 0.9);
  ctx.lineWidth = 3; ctx.stroke();
  rr(ctx, x, y, w, h, 12);
  ctx.strokeStyle = o.gone ? alpha(c.bad, 0.7) : (o.active ? col : mix(c.bgDeep, col, 0.42));
  ctx.lineWidth = o.active && !o.gone ? 4 : 2.5;
  ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 24, y + h - 28, 13, Math.PI * 1.15, Math.PI * 1.55);
  ctx.strokeStyle = o.gone ? alpha(c.bad, 0.5) : alpha(lighten(col, 0.6), 0.6);
  ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();

  if (o.gone) {
    ctx.beginPath();
    const mx = x + w / 2, my = y + h / 2 + 16;
    ctx.moveTo(mx - 18, my - 18); ctx.lineTo(mx + 18, my + 18);
    ctx.moveTo(mx + 18, my - 18); ctx.lineTo(mx - 18, my + 18);
    ctx.strokeStyle = c.bad; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  }
  pill(ctx, c, o.label, x + w / 2, y + 30, { bg: o.gone ? c.labelMuted : col, size: 15 });
  if (o.sub) pill(ctx, c, o.sub, x + w / 2, y + 60, { bg: o.gone ? c.labelMuted : mix(col, c.bgDeep, 0.2), size: 14 });
}

/** The big number in a bin, on its own opaque plate so contrast is safe. */
export function drawBinValue(ctx, c, box, text, col) {
  const cx = box.x + box.w / 2, cy = box.y + box.h - 22;
  rr(ctx, cx - 46, cy - 15, 92, 30, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.42); ctx.fill();
  rr(ctx, cx - 46, cy - 18, 92, 30, 9);
  ctx.fillStyle = mix(c.bgDeep, col, 0.16); ctx.fill();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 19, true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy - 2);
}

// -- The energy plumbing ---------------------------------------------------------------

/** A metal channel: a cushion stroke with a lit core, drawn along a path. */
function channel(ctx, c, pts, col, width = 11) {
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const metal = mix(col, c.bgDeep, 0.45);
  trace(); ctx.strokeStyle = darken(metal, 0.4); ctx.lineWidth = width + 3; ctx.stroke();
  trace(); ctx.strokeStyle = metal; ctx.lineWidth = width; ctx.stroke();
  trace(); ctx.strokeStyle = alpha(lighten(metal, 0.55), 0.7); ctx.lineWidth = 2.5; ctx.stroke();
}

/**
 * The sim's energy fluid: blobs travelling the riser, the rail and the dropper
 * that feed the active bin. u in 0..1 is how far the pour has got; when nothing
 * is pouring the channel is drawn cold and no blobs move.
 */
export function drawEnergyRun(ctx, c, o) {
  const { riser, pipe, bins, panTop } = o;
  for (const which of ['jiggle', 'grips']) {
    const box = which === 'grips' ? bins.grip : bins.jig;
    const cx = box.x + box.w / 2;
    const live = o.active === which;
    const metal = live ? (which === 'grips' ? c.s5 : c.s1) : mix(c.stroke, c.bgDeep, 0.25);
    const up = [[riser.x, panTop], [riser.x, pipe.y + 4], [pipe.x0 + 4, pipe.y + 4]];
    const along = [];
    const steps = 5;
    for (let i = 0; i <= steps; i++) {
      along.push([riser.x + ((cx - riser.x) * i) / steps, pipe.y + 4]);
    }
    const down = [[cx, pipe.y + 6], [cx, o.binTop + 4]];
    channel(ctx, c, up, metal);
    channel(ctx, c, along, metal);
    channel(ctx, c, down, metal);
    if (live && o.lit) drawRunBlobs(ctx, c, o.t, which === 'grips' ? c.flame : c.warning, [up, along, down]);
  }
}

function drawRunBlobs(ctx, c, t, col, legs) {
  const plan = [
    { pts: legs[0], n: 3, sp: 0.42, off: 0 },
    { pts: legs[1], n: 7, sp: 0.30, off: 0.2 },
    { pts: legs[2], n: 4, sp: 0.34, off: 0.55 },
  ];
  for (const leg of plan) {
    for (let i = 0; i < leg.n; i++) {
      const u = (t * leg.sp + leg.off + i / leg.n) % 1;
      const p = alongPoint(leg.pts, u);
      ctx.beginPath(); ctx.arc(p[0], p[1], 5.5, 0, TAU);
      ctx.fillStyle = darken(col, 0.4); ctx.fill();
      ctx.beginPath(); ctx.arc(p[0], p[1], 4.5, 0, TAU);
      ctx.fillStyle = i % 3 === 0 ? lighten(col, 0.4) : col; ctx.fill();
    }
  }
}

function alongPoint(pts, u) {
  if (pts.length === 2) return [pts[0][0] + (pts[1][0] - pts[0][0]) * u, pts[0][1] + (pts[1][1] - pts[0][1]) * u];
  let total = 0;
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segs.push(d); total += d;
  }
  let want = u * total;
  for (let i = 0; i < segs.length; i++) {
    if (want <= segs[i] || i === segs.length - 1) {
      const k = segs[i] > 0 ? want / segs[i] : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    }
    want -= segs[i];
  }
  return pts[pts.length - 1];
}

/** The lab layout's twin runs: one rail each side, dropping into its own bin. */
export function drawLabRuns(ctx, c, o) {
  for (const which of ['jig', 'grip']) {
    const whichBin = which === 'jig' ? 'jiggle' : 'grips';
    const box = o.bins[which];
    const cx = box.x + box.w / 2;
    const side = which === 'jig' ? -1 : 1;
    const panSide = side < 0 ? o.pan.x0 - 2 : o.pan.x1 + 2;
    const rail = o.rail;
    const metal = o.active === whichBin ? (which === 'grip' ? c.s5 : c.s1) : mix(c.stroke, c.bgDeep, 0.25);
    const up = [[panSide, o.panTop], [panSide, rail + 4]];
    const along = [];
    for (let i = 0; i <= 4; i++) along.push([panSide + ((cx - panSide) * i) / 4, rail + 4]);
    const down = [[cx, rail + 6], [cx, box.y + 4]];
    channel(ctx, c, up, metal);
    channel(ctx, c, along, metal);
    channel(ctx, c, down, metal);
    if (o.lit && o.active === whichBin) drawRunBlobs(ctx, c, o.t, which === 'grip' ? c.flame : c.warning, [up, along, down]);
  }
}

// -- Readouts ------------------------------------------------------------------------

/** The thermometer's number, big, on its own plate. */
export function drawTempCard(ctx, c, box, T, o = {}) {
  rr(ctx, box.x, box.y + 5, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('thermometer', box.x + 16, box.y + 20);
  const pop = o.pop ?? 1;
  ctx.font = font(c, 800, Math.round(28 * pop), true);
  ctx.fillStyle = c.flame;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(T)} \u00b0C`, box.x + box.w - 18, box.y + box.h / 2 + 3);
  if (o.note) pill(ctx, c, o.note, box.x + 20, box.y + box.h - 16, { bg: c.labelMuted, size: 14, align: 'left' });
}

/** A bar that shows how far the pan is through melting or boiling. */
export function drawGauge(ctx, c, box, o) {
  rr(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.75); ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.7); ctx.lineWidth = 2; ctx.stroke();
  pill(ctx, c, o.label, box.x + 14, box.y + box.h / 2, { bg: o.col, size: 14, align: 'left' });
  const bx = box.x + 128, bw = box.w - 186;
  rr(ctx, bx, box.y + box.h / 2 - 8, bw, 16, 8);
  ctx.fillStyle = c.raised; ctx.fill();
  const k = Math.max(0, Math.min(1, o.frac));
  if (k > 0.005) {
    rr(ctx, bx, box.y + box.h / 2 - 8, Math.max(14, bw * k), 16, 8);
    ctx.fillStyle = o.col; ctx.fill();
  }
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.round(k * 100)}%`, box.x + box.w - 12, box.y + box.h / 2);
}

/** The record card: what each pour did, in numbers the learner can compare. */
export function drawLog(ctx, c, box, rows) {
  return drawRunLog(ctx, c, box.x, box.y, box.w, 'your pours',
    rows.length ? rows : [{ text: 'pour heat to start a run', n: '-', col: c.labelMuted }]);
}

/**
 * The two places heat goes in without moving the thermometer, ticked off as the
 * learner finds them. The ticks are drawn, not typed: the course font has no
 * U+2713 and the browser draws a tofu box.
 */
export function drawPlateaus(ctx, c, box, found) {
  const h = 30 + 2 * 26;
  const { x, y, w } = box;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('plateaus found', x + 12, y + 16);
  const rows = [
    { text: '0 \u00b0C \u00b7 ice melts', on: found.melt },
    { text: '100 \u00b0C \u00b7 water boils', on: found.boil },
  ];
  const mx = x + w - 22;
  rows.forEach((r, i) => {
    const ry = y + 42 + i * 26;
    ctx.strokeStyle = r.on ? c.good : alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (r.on) { ctx.moveTo(mx - 8, ry); ctx.lineTo(mx - 2, ry + 6); ctx.lineTo(mx + 8, ry - 7); }
    else { ctx.moveTo(mx - 7, ry); ctx.lineTo(mx + 7, ry); }
    ctx.stroke();
    ctx.fillStyle = r.on ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.fillText(r.text, x + 12, ry);
  });
  return h;
}

/** A compact temperature readout for the narrow lab layout. */
export function drawMiniTemp(ctx, c, box, T) {
  rr(ctx, box.x, box.y + 4, box.w, box.h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('thermometer', box.x + 12, box.y + 15);
  ctx.fillStyle = c.flame;
  ctx.font = font(c, 800, 22, true);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(T)} \u00b0C`, box.x + box.w - 12, box.y + 42);
}

/** A compact phase readout for the narrow lab layout. */
export function drawMiniGauge(ctx, c, box, o) {
  rr(ctx, box.x, box.y + 4, box.w, box.h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
  pill(ctx, c, o.label, box.x + 12, box.y + 15, { bg: o.col, size: 14, align: 'left' });
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.round(Math.max(0, Math.min(1, o.frac)) * 100)}%`, box.x + box.w - 12, box.y + 15);
  const bx = box.x + 12, bw = box.w - 24;
  rr(ctx, bx, box.y + 30, bw, 12, 6);
  ctx.fillStyle = c.raised; ctx.fill();
  const k = Math.max(0, Math.min(1, o.frac));
  if (k > 0.005) { rr(ctx, bx, box.y + 30, Math.max(8, bw * k), 12, 6); ctx.fillStyle = o.col; ctx.fill(); }
}

/** A bracket that ties the two bins together under one name. */
export function drawBracket(ctx, c, x0, x1, y, col) {
  ctx.beginPath();
  ctx.moveTo(x0, y - 8); ctx.lineTo(x0, y); ctx.lineTo(x1, y); ctx.lineTo(x1, y - 8);
  ctx.strokeStyle = alpha(col, 0.8); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke();
}

// -- Characters -----------------------------------------------------------------------

/** The kit's moods on CastKit's art (the owner's heads): no 'cross' head exists, so a broken
 *  crystal gets the surprised one. */
const KABIR_MOOD = { smug: 'proud', worried: 'oops', cross: 'surprised' };

/**
 * Kabir, 8, through CastKit (the owner's art). Same call as the kit's old drawing: (x, y) was
 * the old figure's chest, its head 52 px x s tall with the chin 13 px x s above y. CastKit
 * takes the neck bottom and draws a 118 px x s head, so both are converted here.
 */
export function drawKabir(ctx, c, x, y, s, t, o = {}) {
  castKabir(ctx, c, x, y - 10 * s, s * (52 / 118), KABIR_MOOD[o.mood ?? 'smug'] ?? 'default', t);
}

/** A tall glass of nimbu pani with a thermometer in it. */
export function drawGlassOfWater(ctx, c, x, y, h, tempC, o = {}) {
  const w = 54, juice = o.juice ?? c.s2;
  const k = Math.max(0.1, Math.min(1, tempC / 40));
  ellipse(ctx, x, y + 2, w / 2 + 7, 6);
  ctx.fillStyle = darken(c.bgSurface, 0.45); ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 8);
  ctx.fillStyle = mix(c.bgDeep, juice, 0.5); ctx.fill();
  ellipse(ctx, x, y - h, w / 2 - 3, 6);
  ctx.fillStyle = mix(c.bgDeep, juice, 0.88); ctx.fill();
  // a lemon wedge floating on top
  ctx.beginPath();
  ctx.moveTo(x + 8, y - h - 1); ctx.lineTo(x + 22, y - h - 8); ctx.lineTo(x + 20, y - h + 7);
  ctx.closePath();
  ctx.fillStyle = c.warning; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 11, y - h); ctx.lineTo(x + 19, y - h - 5); ctx.lineTo(x + 18, y - h + 4);
  ctx.closePath();
  ctx.fillStyle = mix(c.warning, c.label, 0.45); ctx.fill();
  rr(ctx, x - w / 2 - 4, y - h - 3, w + 8, h + 3, 9);
  ctx.strokeStyle = alpha(c.glass, 0.9); ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y - h - 3, w / 2 + 2, 6, 0, 0, TAU);
  ctx.strokeStyle = alpha(c.glass, 0.95); ctx.lineWidth = 3; ctx.stroke();
  // the thermometer standing in the drink
  rr(ctx, x - 5, y - h * 0.92, 10, h * 0.74, 5);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.3); ctx.fill();
  rr(ctx, x - 2.5, y - h * 0.2 - h * 0.72 * k, 5, h * 0.72 * k, 3);
  ctx.fillStyle = c.flame; ctx.fill();
}

/** Enthalpy: the heat content of a substance at ordinary, constant pressure. */
export function drawEnthalpyCard(ctx, c, x, y, w, age, h = 104) {
  const u = Math.max(0, Math.min(1, age / 0.4));
  if (u <= 0) return;
  ctx.save();
  ctx.globalAlpha *= u;
  rr(ctx, x, y + 5, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 20, true);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('enthalpy  H', x + 18, y + 22);
  pill(ctx, c, 'at ordinary pressure', x + w - 18, y + 22, { bg: c.labelMuted, size: 14, align: 'right' });
  const rows = [
    { tag: 'gives out heat', what: 'H down', arrow: 'H\u2193', col: c.good },
    { tag: 'takes in heat', what: 'H up', arrow: 'H\u2191', col: c.warning },
  ];
  rows.forEach((r, i) => {
    const ry = y + 40 + i * 30;
    rr(ctx, x + 16, ry, w - 32, 26, 8);
    ctx.fillStyle = mix(c.bgDeep, r.col, 0.14); ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.fillText(r.tag, x + 30, ry + 13);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(r.what, x + 170, ry + 13);
    ctx.fillStyle = r.col;
    ctx.font = font(c, 800, 20, true);
    ctx.textAlign = 'right';
    ctx.fillText(r.arrow, x + w - 30, ry + 13);
  });
  ctx.restore();
}

export { leader, pill, popAt, font, alpha, mix, lighten, darken, rr, ellipse, blob, drawClockIcon };
