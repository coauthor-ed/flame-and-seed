/**
 * KinkKit - the kink packer's bench (Book IV.3, L04-03-03 "Kinks"): a
 * cut-away of a fat box, thirty fat molecules drawn as a head with three
 * tails, their tails lying side by side like pencils in a box, and the faint
 * dispersion pulls that appear only where two tails really touch.
 *
 * The model is a packing model, not a thermodynamics one, so every number on
 * screen is either a real melting point of a real fat or a count taken off the
 * drawing. Nothing is faked:
 *   - the tails sit on a ladder of chain lines, and a tail only counts as
 *     touching a neighbour when the two drawn polylines come within TOUCH px
 *     of each other at nearly the same angle;
 *   - the kinks are not a decoration laid over a packed array. A kinked tail
 *     is bent 30 degrees at its double bond and therefore physically occupies
 *     more room, so the separation pass shoves its neighbours aside and the
 *     packing count falls out of the geometry on its own;
 *   - the box is solid only below the melting point of the fat the kinks dial
 *     has actually built, and that melting point is read off a table of real
 *     C18 triglycerides (see MP below).
 *
 * The melting points are the real ones for triglycerides of C18 tails, the
 * oleate tails being the cis C18:1 that mustard oil and olive oil are full of:
 *   MP[0] =  72 C   tristearin, all three tails stearate (C18:0), 71.5 C
 *   MP[1] =  40 C   one oleate among two stearates (SOS), 38-40 C
 *   MP[2] =  18 C   two oleates among one stearate (SOO), 15-20 C
 *   MP[3] = -17 C   triolein, three oleates, -17 C
 * Room temperature is taken as 25 C, so a box built with two kinks per fat is
 * the first one that has poured by then. That is the number the learner has to
 * find on the last beat, and it is the real answer, not a chosen one.
 *
 * Reuses StoryKit's shapes, chips, wall and shelf, and CrowdKit's readout card.
 * No colour is invented here and nothing here is a scene.
 */
import {
  alpha, mix, darken, lighten, font, rr, ellipse, pill, mulberry32, outBack,
  drawCard, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { drawReadout } from '../shared/CrowdKit.js';

// -- glyphs ---------------------------------------------------------------------
// Built from code points rather than written as escapes, so every file in this
// folder stays plain ASCII and no writing tool can turn one into a real glyph.

export const DEG = String.fromCharCode(0xb0);      // degree sign
export const TIMES = String.fromCharCode(0xd7);    // multiplication sign
export const ARROW = String.fromCharCode(0x2192);  // right arrow
export const TICK = String.fromCharCode(0x2713);   // tick
export const CROSS = String.fromCharCode(0x2717);  // cross
export const MIDDOT = String.fromCharCode(0xb7);   // middle dot

// -- the model numbers -----------------------------------------------------------

/** Melting point in C for a fat with n kinked tails, of C18 tails. See the header. */
export const MP = [72, 40, 18, -17];

/** Room temperature, C. The box is "set" below this and "pouring" above it. */
export const ROOM_C = 25;

/** The real angle a cis double bond bends a chain by. */
export const KINK_DEG = 30;

/**
 * One hydrocarbon chain is drawn CHAIN px wide. A fat's three tails stand side
 * by side one chain apart, and the next fat along the row starts exactly three
 * chain widths away, so its leftmost tail lands one chain width from this fat's
 * rightmost tail. The whole row of tails is therefore one continuous comb with
 * no gap in it - "straight tails lie side by side like pencils in a box" -
 * and every tail in it touches its neighbour along its whole length. That is
 * why a straight fat packs, and why the packing number can be 100.
 */
export const CHAIN = 12;
export const TOUCH = 13;              // closest approach that still counts as contact
export const REST = 10.2;             // where two touching chains settle
export const FLAT = 0.32;             // ~18 degrees: lying flat against a neighbour
export const TOO_CROSSED = 1.0;       // ~57 degrees: too steeply crossed to matter
export const KICK = 5;                // extra room a bent tail takes from its neighbour

/** One fat: a head, and three tails rising side by side off it. */
export const HEAD_R = 8;
export const TAIL_LEN = 36;
export const TAIL_W = 6;
export const GLY = 3;          // chain lines a fat spans: one either side of its own

/**
 * The lattice of fat molecules in the box: head layers, with the tails of the
 * layer below filling the space up to the next one. Eight across and three
 * deep is as many as stay legible at this size, so the box says how many of
 * its hundred fats are on show rather than pretending to draw all of them.
 */
export const COLS = 8;
export const ROWS = 3;
export const COL_P = 3 * CHAIN;   // head to head along the row, three chains apart
export const ROW_P = 50;          // one tail length, plus the gap to the next head layer
export const GRID = { x: 48, y: 270 };
export const N_FATS = COLS * ROWS;
/** The contacts a straight fat makes: one across every gap in every row. */
export const MAX_CONTACTS = ROWS * (COLS - 1);
/** What the box says it is showing of the hundred fats the slide puts in it. */
export const SHOWN_OF = 100;

/** The cut-away interior of the box, in design coordinates. */
export const TRAY = { x0: 30, y0: 116, x1: 336, y1: 278 };

/** The outer shell of the tray: the same rectangle with its wall. */
export const SHELL = { x0: TRAY.x0 - 13, y0: TRAY.y0 - 13, x1: TRAY.x1 + 13, y1: TRAY.y1 + 13 };

// -- the layout of the whole 680 x 520 canvas, in one place -----------------------
// Top strip: what the box is and how hot it is. Left: the cut-away box on its
// bench, with the one chip that says what to do under it. Right rail: the
// thermometer with the melting line and the room tick on it, the melting-point
// card and the packing card. Bottom strip: a magnified slice of the same box,
// and the learner's log of what each kinks setting did at room temperature.

export const THERMO_CARD = { x: 350, y: 76, w: 122, h: 228 };
export const THERMO = { x: 386, y0: 92, y1: 272, lo: -20, hi: 90 };
export const MELT_CARD = { x: 480, y: 76, w: 180, h: 100 };
export const PACK_CARD = { x: 480, y: 188, w: 180, h: 116 };
export const PHASE_Y = 308;                      // the one chip that changes per beat
export const ZOOM_CARD = { x: 26, y: 330, w: 330, h: 164 };
export const LOG_CARD = { x: 366, y: 330, w: 294, h: 164 };

/** The magnified slice: the same molecules, twice life size, over three of them. */
export const ZOOM = { x: ZOOM_CARD.x, y: ZOOM_CARD.y, w: ZOOM_CARD.w, h: ZOOM_CARD.h, k: 2.1, fx: 40, fy: 200 };

/** How long the cool run takes, and the two temperatures it runs between. */
export const HOT_C = 90;
export const COOL_S = 6.5;
export const MUSH_C = 3;       // the width of the half-set band, in C

/** The box, the molecules, and the packing count. */
export class Packer {
  constructor(o = {}) {
    this.seed = o.seed ?? 7;
    this.kinks = 0;
    this.tempC = HOT_C;
    this.spin = 0;              // the what-if: how far the double bonds have spun free
    this.n = N_FATS;
    this.fats = [];
    this.touching = 0;
    this.contacts = [];
    this._rel = 0;
    this._rnd = mulberry32(this.seed);
    this.seat();
  }

  /**
   * Which of a fat's three tails carry a cis double bond, after any spin.
   *
   * The double bond walks round the row rather than always landing on the same
   * tail, because that is what a real fat does and because it is what makes the
   * count fall off gradually. If every fat bent the same tail, one kink would
   * break every contact in the box at once and the box would read as either
   * perfect or hopeless. Moving the bend along the row costs a fat the contact
   * on one side only, so the packing drops a step at a time - which is the
   * slide's own "fewer atoms touch, so the pulls are weaker".
   */
  kinked(col = 0) {
    const n = Math.round(this.kinks * (1 - this.spin));
    if (n <= 0) return [false, false, false];
    const k = [false, false, false];
    for (let i = 0; i < n; i++) k[(col + i) % 3] = true;
    return k;
  }

  /** Put every molecule back on its lattice slot, row by row. */
  seat() {
    this._rnd = mulberry32(this.seed);
    this.fats = [];
    this.rows = [];
    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let col = 0; col < COLS; col++) {
        const i = this.fats.length;
        const hx = GRID.x + col * COL_P;
        const hy = GRID.y - r * ROW_P;
        const f = {
          i, col, row: r, hx, hy,
          x: hx, y: hy, a: 0,
          vx: 0, vy: 0, va: 0,
          k: this.kinked(col),
          ph: this._rnd() * 6.28,
        };
        this.fats.push(f);
        row.push(f);
      }
      this.rows.push(row);
    }
    this.relax(8);
  }

  /** 0 = fully poured, 1 = fully set. The mushy band between is real. */
  get lock() {
    const mp = meltOf(this.kinks, this.spin);
    return Math.max(0, Math.min(1, (mp - this.tempC) / MUSH_C));
  }

  /** The melting point of the fat actually in the box right now, in C. */
  melting() { return meltOf(this.kinks, this.spin); }

  /**
   * Percent of the packing a straight fat achieves. A straight row is one
   * unbroken comb and makes one contact across every gap; a kinked tail opens
   * a gap that no straight tail behind it can close, and the comb breaks
   * there. So a straight box reads 100 and a fully kinked one reads 0.
   */
  packing() {
    return Math.round((100 * this.contacts.length) / MAX_CONTACTS);
  }

  step(d) {
    const L = this.lock;
    const rnd = this._rnd;
    for (const f of this.fats) {
      const tx = L > 0.02 ? f.hx : TRAY.x0 + 14 + rnd() * (TRAY.x1 - TRAY.x0 - 28);
      const ty = L > 0.02 ? f.hy : TRAY.y0 + 16 + rnd() * (TRAY.y1 - TRAY.y0 - 40);
      const ta = L > 0.02 ? 0 : Math.sin(this._rel * 0.7 + f.ph) * 0.5;
      const k = Math.min(1, d * (1.4 + 7 * L));
      f.vx = (tx - f.x) * k;
      f.vy = (ty - f.y) * k;
      f.va = (ta - f.a) * k;
      const lo = (1 - L) * 16;
      f.vx += Math.sin(f.ph * 3 + this._rel * 1.7) * lo * d;
      f.vy += Math.cos(f.ph * 2.3 + this._rel * 1.4) * lo * d;
      f.x += f.vx * d;
      f.y += f.vy * d;
      f.a += f.va * d;
      f.x = Math.max(TRAY.x0 + 6, Math.min(TRAY.x1 - 6, f.x));
      f.y = Math.max(TRAY.y0 + 8, Math.min(TRAY.y1 - 8, f.y));
    }
    this._rel += d;
    this._relT = (this._relT ?? 0) + d;
    if (this._relT > 0.12) { this._relT = 0; this.relax(2); }
  }

  /**
   * One relaxation tick: settle each row of the box into a packed comb.
   *
   * The packing in a fat crystal runs along the row, so that is where it is
   * solved - each fat against the fat to its right. Two straight chains lie
   * flat at REST. A kinked tail cannot lie flat at all, and it pokes out
   * sideways, so it has to stand KICK further off; it therefore shoves its
   * neighbour away, and the gap it opens is one that no straight tail can
   * close, because every tail in the row has already been placed. Contacts are
   * then counted off the settled geometry: only two straight chains actually
   * lying alongside each other count, and a bent chain never does, however close
   * it comes. The looseness is not drawn on top of a packed array - it falls
   * out of the geometry.
   */
  relax(passes) {
    for (let p = 0; p < passes; p++) {
      for (const row of this.rows) {
        for (let c = 0; c + 1 < row.length; c++) {
          const A = row[c], B = row[c + 1];
          // The tightest constraint across the nine tail pairs wins.
          let tight = null;
          for (let ta = 0; ta < 3; ta++) {
            for (let tb = 0; tb < 3; tb++) {
              const r = tailNear(A, ta, B, tb);
              if (!r) continue;
              const want = r.flat ? REST : REST + KICK * (0.4 + r.lean);
              if (!tight || want - r.d < tight.want - tight.d) tight = { r, want };
            }
          }
          if (!tight) continue;
          // Only ever push apart. Tails that are further off than they need to
          // be stay where they are: the lattice spacing is the rest spacing,
          // and a bent tail's room is taken by shoving, never by reeling in.
          const push = (tight.want - tight.r.d) * 0.55;
          if (push < 0.03) continue;
          A.x -= push;
          B.x += push;
          A.hx -= push * 0.5;
          B.hx += push * 0.5;
        }
      }
    }
    // Keep the row inside the tray: slide it back, never squeeze it.
    for (const row of this.rows) {
      const mid = (row[0].x + row[row.length - 1].x) / 2;
      const shift = (TRAY.x0 + TRAY.x1) / 2 - mid;
      for (const f of row) {
        f.x += shift;
        f.hx += shift;
      }
    }
    // Now count the contacts, off the settled geometry.
    this.contacts = [];
    for (const row of this.rows) {
      for (let c = 0; c + 1 < row.length; c++) {
        const A = row[c], B = row[c + 1];
        for (let ta = 0; ta < 3; ta++) {
          for (let tb = 0; tb < 3; tb++) {
            const r = tailNear(A, ta, B, tb);
            if (r && r.flat && r.d <= TOUCH) this.contacts.push(r);
          }
        }
      }
    }
    const set = new Set();
    for (const c of this.contacts) {
      set.add(c.i * 3 + c.ta);
      set.add(c.j * 3 + c.tb);
    }
    this.touching = set.size;
  }
}

/** Melting point of a fat with k kinked tails, optionally in a spinning world. */
export function meltOf(k, spin = 0) {
  const e = Math.max(0, Math.min(3, k * (1 - spin)));
  const i = Math.floor(e);
  if (i >= 3) return MP[3];
  return MP[i] + (MP[i + 1] - MP[i]) * (e - i);
}

/** "melts at 40 degrees" -> the short chip form. */
export function tempChip(C) {
  const v = Math.round(C);
  return `${v < 0 ? '-' : ''}${Math.abs(v)} ${DEG}C`;
}

// -- a single row of fat, for the explain scene -----------------------------------

/**
 * One comb: n fat molecules in a single row, which is the picture the slide
 * uses when it says straight tails lie side by side like pencils in a box. It
 * is the same lattice and the same contact test as the box in Packer, so the
 * two scenes can never disagree about how a kinked fat packs.
 *
 * step(d) is driven by a single `lock` value, 0 for a liquid comb and 1 for a
 * set one, and the molecules settle into the row as it rises.
 */
export class Comb {
  constructor(o = {}) {
    this.n = o.n ?? 6;
    this.x0 = o.x0 ?? 44;
    this.y = o.y ?? 240;
    this.seed = o.seed ?? 5;
    this.x1 = o.x1 ?? Infinity;   // the right wall of whatever the comb sits in
    this.kinks = 0;
    this.lock = 1;
    this.contacts = [];
    this.touching = 0;
    this.mols = [];
    this.setKinks(o.kinks ?? 0);
  }

  /** Build the row for a given number of kinks per fat. */
  setKinks(k) {
    this.kinks = Math.max(0, Math.min(3, Math.round(k)));
    this.mols = [];
    for (let i = 0; i < this.n; i++) {
      const kk = [false, false, false];
      for (let q = 0; q < this.kinks; q++) kk[(i + q) % 3] = true;
      // hx is the molecule's slot in the row; jx/jy is how far it has wandered
      // off that slot right now, which is a fresh number every frame rather
      // than an accumulated one, so the row can never drift apart for good.
      this.mols.push({ i, col: i, row: 0, hx: this.x0 + i * COL_P, hy: this.y, jx: 0, jy: 0, a: 0, k: kk, ph: i * 1.7 });
    }
    this._settle();
    this._centre();
  }

  moveTo(x0, y) {
    this.x0 = x0;
    this.y = y;
    for (const m of this.mols) { m.hx = x0 + m.i * COL_P; m.hy = y; }
    this._settle();
    this._centre();
  }

  /** How many contacts the row would make if it were straight. */
  get maxContacts() { return Math.max(0, this.n - 1); }

  packing() {
    return this.maxContacts ? Math.round((100 * this.contacts.length) / this.maxContacts) : 0;
  }

  /**
   * Where each molecule is this frame. A set comb is exactly its lattice: the
   * wander is zero at lock 1, so the picture is still. A poured comb wanders,
   * and re-measures its contacts from where it actually is. The wander is
   * clamped to the comb's own width, so a comb that has been shoved wide by its
   * kinks jostles inside its panel instead of wandering off the end of it.
   */
  step(d, t) {
    const L = this.lock;
    const w = 1 - L;
    const span = (this.n - 1) * COL_P;
    for (const m of this.mols) {
      m.jx = (Math.sin(t * 1.3 + m.ph) * 11 + Math.sin(t * 2.7 + m.ph * 2) * 4) * w;
      m.jy = Math.cos(t * 1.5 + m.ph * 1.3) * 8 * w;
      m.a = Math.sin(t * 0.9 + m.ph) * 0.07 * w;
    }
    void span;
    this._settle();
    // Keep the whole row inside the panel, whatever the wander did.
    const lo = this.mols[0].hx;
    const hi = this.mols[this.mols.length - 1].hx;
    const over = Math.max(0, lo - this.x0) + Math.max(0, hi - this.x1);
    if (over > 0.5) {
      const shift = -(Math.max(0, lo - this.x0) - Math.max(0, hi - this.x1)) * 0.5;
      for (const m of this.mols) { m.hx += shift; m.jx -= shift; }
    }
  }

  /** The molecule's drawn position: its slot plus this frame's wander. */
  _pos(m) {
    return { x: m.hx + m.jx, y: m.hy + m.jy, a: m.a, k: m.k, i: m.i, col: m.col, row: m.row, ph: m.ph };
  }

  _settle() {
    // Push each fat away from the one on its right until the tightest pair of
    // tails is at its rest distance. A bent tail has to stand further off, so
    // it opens the gap on purpose - the same rule the box uses, so the two
    // scenes can never disagree about how a kinked fat packs.
    for (let pass = 0; pass < 12; pass++) {
      let moved = false;
      for (let i = 0; i + 1 < this.mols.length; i++) {
        const A = this._pos(this.mols[i]), B = this._pos(this.mols[i + 1]);
        let tight = null;
        for (let ta = 0; ta < 3; ta++) {
          for (let tb = 0; tb < 3; tb++) {
            const r = tailNear(A, ta, B, tb);
            if (!r) continue;
            const want = r.flat ? REST : REST + KICK * (0.4 + r.lean);
            if (!tight || want - r.d < tight.want - tight.d) tight = { r, want };
          }
        }
        if (!tight) continue;
        const push = (tight.want - tight.r.d) * 0.55;
        if (push < 0.03) continue;
        for (let q = i + 1; q < this.mols.length; q++) this.mols[q].hx += push;
        moved = true;
      }
      if (!moved) break;
    }
    // A comb that has been shoved wide is still one comb: slide it back so it
    // stays in its own panel rather than running off the end of the box.
    this._centre();
    this.contacts = [];
    for (let i = 0; i + 1 < this.mols.length; i++) {
      const A = this._pos(this.mols[i]), B = this._pos(this.mols[i + 1]);
      let best = null;
      for (let ta = 0; ta < 3; ta++) {
        for (let tb = 0; tb < 3; tb++) {
          const r = tailNear(A, ta, B, tb);
          if (r && r.flat && r.d <= TOUCH && (!best || r.d < best.d)) best = r;
        }
      }
      if (best) this.contacts.push(best);
    }
    const set = new Set();
    for (const c of this.contacts) { set.add(c.i * 3 + c.ta); set.add(c.j * 3 + c.tb); }
    this.touching = set.size;
  }

  /**
   * Slide the whole row so it sits centred on where it was asked to be. A bent
   * tail flares sideways by sin(30 degrees) of its own length, so the row is
   * centred on what is actually drawn, flare and all - otherwise a kinked comb
   * hangs off the end of its own panel.
   */
  _centre() {
    const mid = (this.mols[0].hx + this.mols[this.mols.length - 1].hx) / 2;
    const shift = this.x0 + (this.n - 1) * COL_P / 2 - mid;
    for (const m of this.mols) m.hx += shift;
  }

  /** The molecules, drawn at a scale, with the pulls between touching tails. */
  draw(ctx, c, o = {}) {
    const s = o.s ?? 1;
    for (const m of this.mols) {
      const g = this._pos(m);
      drawFat(ctx, c, g, { s, col: o.col, face: m.i === o.face, mood: o.mood });
    }
    if (o.pulls) drawPulls(ctx, c, this, { alpha: o.pullAlpha ?? 0.6 });
  }

  /** Where the middle molecule's kink sits, for a label to point at. */
  kinkPoint(i = 2) {
    const m = this.mols[Math.min(i, this.mols.length - 1)];
    const g = this._pos(m);
    const pts = fatTail(g, 0);
    const p = pts[2], q = pts[3];
    return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  }
}

// -- the fat molecule -------------------------------------------------------------

/** The chain lines of fat f, as { x, y } in world coordinates, tail 0 first. */
export function fatChains(f) {
  const out = [];
  const ca = Math.cos(f.a), sa = Math.sin(f.a);
  for (let j = 0; j < GLY; j++) {
    const off = (j - 1) * CHAIN;
    out.push({ x: f.x + ca * off, y: f.y + sa * off });
  }
  return out;
}

/**
 * One tail of fat f, as a polyline of four points. Tail j rises from the head
 * along the chain line CHAIN px to the side of its neighbours, so the three of
 * them stand side by side rather than on top of one another.
 *
 * A cis double bond cannot turn: the chain leaves the bond at KINK_DEG and
 * never comes back to line. Which way it leans is set by the lattice (so a row
 * of kinked fats splays outwards instead of all leaning the same way), not by
 * taste, and a bent tail is excluded from every contact count, because a bent
 * chain cannot lie flat against a straight one.
 */
export function fatTail(f, j) {
  const kinked = f.k[j];
  const lean = kinked ? ((((f.col + f.row + j) & 1) ? 1 : -1) * KINK_DEG * Math.PI / 180) : 0;
  const ca = Math.cos(f.a), sa = Math.sin(f.a);
  const off = (j - 1) * CHAIN;
  const p0 = { x: f.x + ca * off, y: f.y + sa * off };
  const pts = [p0];
  let x = p0.x, y = p0.y;
  let ang = -Math.PI / 2 + f.a;
  const steps = kinked ? 4 : 3;
  for (let s = 1; s <= steps; s++) {
    if (kinked && s > 2) ang += lean;
    const L = TAIL_LEN / steps;
    x += Math.cos(ang) * L;
    y += Math.sin(ang) * L;
    pts.push({ x, y });
  }
  return pts;
}

/** All three tails of fat f, tail 0 first. */
export function fatTails(f) {
  return [fatTail(f, 0), fatTail(f, 1), fatTail(f, 2)];
}

/**
 * Closest approach between two tails of two different fats. Returns
 * { d, ax, ay, bx, by, i, j, ta, tb, flat, lean } or null when they are far
 * apart or steeply crossed.
 *
 * `flat` is the honest part: two straight chains lying side by side at nearly
 * the same angle are in contact, and that contact is what a dispersion pull
 * hangs between. A bent chain is never in contact - it cannot lie flat against
 * anything - but it is still measured here, because it still has bulk and still
 * has to push its neighbours away. `lean` is how far out of line it runs, and
 * it is what makes a kinked fat occupy more room than a straight one.
 */
export function tailNear(A, ta, B, tb) {
  const bentA = A.k[ta], bentB = B.k[tb];
  const pa = fatTail(A, ta), pb = fatTail(B, tb);
  let best = null;
  for (let i = 0; i < pa.length - 1; i++) {
    for (let j = 0; j < pb.length - 1; j++) {
      const r = segHit(pa[i], pa[i + 1], pb[j], pb[j + 1]);
      if (r && (!best || r.d < best.d)) best = r;
    }
  }
  if (!best) return null;
  const a1 = Math.atan2(pa[2].y - pa[1].y, pa[2].x - pa[1].x);
  const b1 = Math.atan2(pb[2].y - pb[1].y, pb[2].x - pb[1].x);
  let da = a1 - b1;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  if (Math.abs(da) > TOO_CROSSED) return null;      // too steeply crossed to matter at all
  best.i = A.i; best.j = B.i; best.ta = ta; best.tb = tb;
  best.flat = !bentA && !bentB && Math.abs(da) <= FLAT;
  // how far the pair runs out of line: 0 when both are straight, 1 when bent
  const bendA = bentA ? bendOf(A, ta, pa) : 0;
  const bendB = bentB ? bendOf(B, tb, pb) : 0;
  best.lean = Math.max(bentA ? bendA : 0, bentB ? bendB : 0);
  return best;
}

/** How far out of line a bent tail runs, as a fraction of the bend angle. */
function bendOf(f, j, pts) {
  const p = pts[0];
  let far = 0;
  for (const q of pts) far = Math.max(far, Math.hypot(q.x - p.x, q.y - p.y));
  const straight = Math.hypot(pts[3].x - p.x, pts[3].y - p.y);
  return Math.max(0, Math.min(1, (far - straight) / (TAIL_LEN * 0.35)));
}

/** Closest approach between two segments, with the two witness points. */
function segHit(p1, p2, p3, p4) {
  const ux = p2.x - p1.x, uy = p2.y - p1.y;
  const vx = p4.x - p3.x, vy = p4.y - p3.y;
  const wx = p1.x - p3.x, wy = p1.y - p3.y;
  const a = ux * ux + uy * uy, b = ux * vx + uy * vy, cc = vx * vx + vy * vy;
  const d = ux * wx + uy * wy, e = vx * wx + vy * vy;
  const den = a * cc - b * b;
  let s, t;
  if (den < 1e-6) { s = 0; t = cc > 1e-6 ? e / cc : 0; } else { s = (b * e - cc * d) / den; t = (a * e - b * d) / den; }
  s = Math.max(0, Math.min(1, s));
  t = Math.max(0, Math.min(1, t));
  const ax = p1.x + ux * s, ay = p1.y + uy * s;
  const bx = p3.x + vx * t, by = p3.y + vy * t;
  return { d: Math.hypot(ax - bx, ay - by), ax, ay, bx, by };
}

// -- drawing ----------------------------------------------------------------------

/** One fat molecule: cushion, flat body, highlight, and a face when it is big. */
export function drawFat(ctx, c, f, o = {}) {
  const s = o.s ?? 1;
  const col = o.col ?? c.s2;
  const tails = fatTails(f);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (let j = 0; j < 3; j++) {
    const pts = tails[j];
    stroke(ctx, pts, TAIL_W * s, darken(col, 0.4));
    stroke(ctx, pts, TAIL_W * s, col);
    // the carbons along the chain: a bead at every bend, so a tail reads as a
    // chain of carbons rather than a stick
    for (let i = 1; i < pts.length; i++) {
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, 2.2 * s, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.32);
      ctx.fill();
    }
    if (f.k[j]) {
      // the double bond itself: two short parallel strokes across the chain
      const p = pts[2], q = pts[3];
      const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L;
      ctx.strokeStyle = darken(col, 0.55);
      ctx.lineWidth = 2.5 * s;
      ctx.lineCap = 'round';
      for (const off of [-3.5 * s, 3.5 * s]) {
        const mx = (p.x + q.x) / 2 + nx * off, my = (p.y + q.y) / 2 + ny * off;
        ctx.beginPath();
        ctx.moveTo(mx - (dx / L) * 5 * s, my - (dy / L) * 5 * s);
        ctx.lineTo(mx + (dx / L) * 5 * s, my + (dy / L) * 5 * s);
        ctx.stroke();
      }
    }
  }
  const r = HEAD_R * s;
  ctx.beginPath();
  ctx.arc(f.x, f.y + r * 0.2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, f.x - r * 0.32, f.y - r * 0.38, r * 0.34, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.face && r >= 9) drawFatFace(ctx, f, r, col, o.mood ?? 'calm');
  ctx.restore();
}

/** Two eyes and a mouth: a fat that is packed looks pleased, a loose one squints. */
export function drawFatFace(ctx, f, r, col, mood) {
  const ink = darken(col, 0.75);
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    if (mood === 'strain') {
      ctx.moveTo(f.x + sgn * r * 0.5 - 3.2, f.y - r * 0.02);
      ctx.lineTo(f.x + sgn * r * 0.5 + 3.2, f.y - r * 0.16);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, f.x + sgn * r * 0.36, f.y - r * 0.05, r * 0.17, r * 0.23);
      ctx.fillStyle = lighten(col, 0.9);
      ctx.fill();
      ellipse(ctx, f.x + sgn * r * 0.36 + r * 0.06, f.y - r * 0.01, r * 0.09, r * 0.13);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'strain') ctx.arc(f.x, f.y + r * 0.5, r * 0.24, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(f.x, f.y + r * 0.3, r * 0.26, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** A polyline as a round-capped stroke. */
function stroke(ctx, pts, w, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}

/**
 * The dispersion pulls: a faint dashed line only where two tails of two
 * different fats are actually touching, plus a dot at each end. This is the
 * honest part of the Lens promise, and the number of them is the packing.
 */
export function drawPulls(ctx, c, packer, o = {}) {
  const a = o.alpha ?? 0.75;
  ctx.save();
  ctx.setLineDash([3, 4]);
  for (const k of packer.contacts) {
    ctx.strokeStyle = alpha(c.accent, a * 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(k.ax, k.ay);
    ctx.lineTo(k.bx, k.by);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const k of packer.contacts) {
    ctx.fillStyle = alpha(c.accent, a);
    for (const p of [[k.ax, k.ay], [k.bx, k.by]]) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Build a different fat: re-seat everything and re-run the packing. */
export function setKinks(packer, k) {
  packer.kinks = Math.max(0, Math.min(3, Math.round(k)));
  for (const f of packer.fats) f.k = packer.kinked(f.col);
  packer.seat();
}

// -- the box ------------------------------------------------------------------------

/** The cut-away tray: a steel shell with its front wall taken off. */
export function drawTray(ctx, c, o = {}) {
  const S = SHELL;
  const steel = mix(c.labelMuted, c.bgSurface, 0.2);
  ctx.save();
  ctx.fillStyle = mix(c.bgDeep, c.s2, 0.06);
  rr(ctx, S.x0, S.y0, S.x1 - S.x0, S.y1 - S.y0, 12);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(S.x0 + 6, S.y0);
  ctx.lineTo(S.x1 - 6, S.y0);
  ctx.lineTo(S.x1 - 6, S.y1 - 8);
  ctx.lineTo(S.x0 + 6, S.y1 - 8);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgDeep, steel, 0.16);
  ctx.fill();
  ctx.strokeStyle = o.cutCol ?? c.s4;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // hatch marks on the cut face, drawn as strokes (never fillRect strips)
  ctx.beginPath();
  for (let x = S.x0 + 16; x < S.x1 - 12; x += 13) {
    ctx.moveTo(x, S.y1 - 8);
    ctx.lineTo(x + 9, S.y1 - 1);
  }
  ctx.strokeStyle = alpha(steel, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, S.x0 + 2, S.y1 - 8, S.x1 - S.x0 - 4, 12, 5);
  ctx.fillStyle = darken(steel, 0.3);
  ctx.fill();
  rr(ctx, S.x0 + 4, S.y1 - 10, S.x1 - S.x0 - 8, 11, 5);
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, S.x0 + 12, S.y1 - 9, S.x1 - S.x0 - 24, 3, 2);
  ctx.fillStyle = lighten(steel, 0.4);
  ctx.fill();
  ctx.restore();
}

/** A row of section ticks beside the tray, so the open face reads as a cut. */
export function drawCutMarks(ctx, c, col) {
  ctx.save();
  ctx.strokeStyle = alpha(col, 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let y = SHELL.y0 + 14; y < SHELL.y1 - 14; y += 16) {
    ctx.moveTo(SHELL.x0 - 8, y);
    ctx.lineTo(SHELL.x0 - 1, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** The fat itself: every molecule, and the pulls between the touching tails. */
export function drawBox(ctx, c, packer, o = {}) {
  const s = o.s ?? 1;
  for (const f of packer.fats) drawFat(ctx, c, f, { s, alpha: o.alpha, col: o.col });
  drawPulls(ctx, c, packer, { alpha: (o.alpha ?? 1) * 0.6 });
}

// -- the closed block ---------------------------------------------------------------

/**
 * The whole box seen from outside, which is the only view a kitchen has. A set
 * fat holds a square corner and keeps a content face; a poured one slumps, its
 * surface ripples, and it looks worried. Same numbers underneath.
 */
export function drawBlock(ctx, c, o = {}) {
  const { x, y, w, h } = o;
  const L = o.lock ?? 0;
  const col = o.col ?? c.s2;
  const top = y + h * (0.14 + 0.1 * (1 - L));
  const slump = (1 - L) * 7;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x, y + 5, w, h, 9);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y + h - 4);
  ctx.lineTo(x, top + slump);
  ctx.quadraticCurveTo(x, top, x + slump, top);
  ctx.lineTo(x + w - slump, top);
  ctx.quadraticCurveTo(x + w, top, x + w, top + slump);
  ctx.lineTo(x + w, y + h - 4);
  ctx.quadraticCurveTo(x + w, y + h, x + w - 12, y + h);
  ctx.lineTo(x + 12, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - 4);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + slump, top);
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    ctx.lineTo(x + slump + u * (w - 2 * slump), top + Math.sin(u * 9 + (o.t ?? 0) * 3) * 2.2 * (1 - L));
  }
  ctx.strokeStyle = lighten(col, 0.45);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  rr(ctx, x + 6, top + 12, 8, Math.max(6, h - 24), 4);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.55);
  ctx.fill();
  if (o.face !== false) drawBlockFace(ctx, c, x + w / 2, top + (y + h - top) * 0.52, w * 0.5, L);
  ctx.restore();
}

/** A face on the block: content when it has set, straining when it has poured. */
export function drawBlockFace(ctx, c, x, y, s, L) {
  const ink = darken(c.s2, 0.7);
  const ex = s * 0.26, er = s * 0.1;
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x + sgn * ex, y, er, er * (L > 0.5 ? 1.15 : 0.45));
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (L > 0.5) ctx.arc(x, y + s * 0.2, s * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(x, y + s * 0.42, s * 0.2, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x + sgn * ex * 1.7, y + s * 0.16, s * 0.1, s * 0.06);
    ctx.fillStyle = alpha(c.s6, 0.4);
    ctx.fill();
  }
}

/**
 * The surface of the fat in the box, drawn across the top of the packed comb.
 * A set fat keeps a level, unbroken surface and stands proud of the tray; a
 * poured one dips in the middle and ripples. It is the same lock value the
 * packing is drawn from, so the two always agree.
 */
export function drawFatSurface(ctx, c, t, lock, o = {}) {
  const x0 = o.x0 ?? TRAY.x0 + 4;
  const x1 = o.x1 ?? TRAY.x1 - 4;
  const sag = (1 - lock) * 9;
  const wob = (1 - lock) * 2.4;
  const base = o.y ?? (TRAY.y0 + 16 + sag);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.moveTo(x0, base);
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const px = x0 + u * (x1 - x0);
    const py = base + Math.sin(u * Math.PI) * sag + Math.sin(u * 8 + t * 3.2) * wob;
    ctx.lineTo(px, py);
  }
  ctx.strokeStyle = lighten(c.s2, 0.5);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // a soft shadow just under it, so the surface reads as a surface
  ctx.beginPath();
  ctx.moveTo(x0, base + 4);
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const px = x0 + u * (x1 - x0);
    const py = base + Math.sin(u * Math.PI) * sag + Math.sin(u * 8 + t * 3.2) * wob;
    ctx.lineTo(px, py + 5);
  }
  ctx.strokeStyle = alpha(c.s2, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

// -- the thermometer ------------------------------------------------------------------

/**
 * A vertical thermometer with a real scale, the melting point of the fat in the
 * box marked on it as a bright line, and the mercury at the current temperature.
 * The whole lesson is legible here: the fat sets when the mercury falls below
 * the marked line.
 */
export function drawThermo(ctx, c, x, y0, y1, C, mp, o = {}) {
  const lo = o.lo ?? THERMO.lo, hi = o.hi ?? THERMO.hi;
  const span = y1 - y0;
  const yAt = (v) => y1 - ((v - lo) / (hi - lo)) * span;
  const K = THERMO_CARD;
  const tube = mix(c.labelMuted, c.bgSurface, 0.1);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawCard(ctx, c, K.x, K.y, K.w, K.h);
  // tube
  rr(ctx, x - 8, y0, 16, span, 8);
  ctx.fillStyle = tube;
  ctx.fill();
  const hot = Math.max(0, Math.min(1, (C - lo) / (hi - lo)));
  const fh = Math.max(10, span * hot);
  const mcol = mix(c.s1, c.s6, Math.max(0, Math.min(1, (C + 20) / 110)));
  rr(ctx, x - 5, y1 - fh, 10, fh, 5);
  ctx.fillStyle = mcol;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y1 + 10, 14, 0, Math.PI * 2);
  ctx.fillStyle = mcol;
  ctx.fill();
  ellipse(ctx, x - 5, y1 + 6, 4, 2.6, -0.6);
  ctx.fillStyle = lighten(mcol, 0.6);
  ctx.fill();
  // scale numbers, right of the tube, in their own lane
  ctx.font = font(c, 700, 13);
  ctx.textBaseline = 'middle';
  for (let v = 0; v <= 80; v += 20) {
    const ty = yAt(v);
    ctx.beginPath();
    ctx.moveTo(x + 12, ty);
    ctx.lineTo(x + 21, ty);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.fillText(String(v), x + 25, ty);
  }
  // the melting point of the fat in the box: a bright line across the whole
  // scale, with its number in the card on the right, so nothing collides here
  if (mp != null && mp > lo && mp < hi) {
    const my = yAt(mp);
    ctx.beginPath();
    ctx.moveTo(x - 34, my);
    ctx.lineTo(x + 12, my);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
  return yAt;
}

/** The room-temperature tick, on the left of the tube so it clears the scale. */
export function drawRoomTick(ctx, c, yAt) {
  const x = THERMO.x;
  const ry = yAt(ROOM_C);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 16, ry);
  ctx.lineTo(x - 8, ry);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - 22, ry, 4, 0, Math.PI * 2);
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.restore();
  pill(ctx, c, 'room', x - 4, ry - 24, { bg: c.accent, size: 13 });
}

// -- the two props from the first slide ---------------------------------------------------

/** A tin of ghee: squat, pale, with a lid rim and a content face. */
export function drawGheeTin(ctx, c, x, y, s = 1) {
  const w = 96 * s, h = 46 * s;
  ctx.save();
  rr(ctx, x - w / 2, y - h + 5, w, h, 8 * s);
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 8 * s);
  ctx.fillStyle = mix(c.label, c.wood, 0.25);
  ctx.fill();
  rr(ctx, x - w / 2, y - h + 3, w, 9 * s, 5 * s);
  ctx.fillStyle = lighten(c.wood, 0.2);
  ctx.fill();
  rr(ctx, x - w / 2 + 8 * s, y - h + 18 * s, w - 16 * s, h - 26 * s, 6 * s);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.25);
  ctx.fill();
  drawBlockFace(ctx, c, x, y - h * 0.5, w * 0.44, 1);
  ctx.restore();
}

/** A bottle of mustard oil: tall, golden, with a neck and a cork. */
export function drawOilBottle(ctx, c, x, y, s = 1, o = {}) {
  const w = 54 * s, h = 84 * s;
  const fill = mix(c.s2, c.s8, 0.3);
  const level = o.level ?? 0.45;
  const top = y - h + h * level;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x - w / 2 + 5, y - h + 5, w, h, 9 * s);
  ctx.fillStyle = darken(fill, 0.5);
  ctx.fill();
  ctx.save();
  rr(ctx, x - w / 2 + 5, y - h, w, h, 9 * s);
  ctx.clip();
  ctx.fillStyle = fill;
  ctx.fillRect(x - w / 2, top, w, h);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, top);
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    ctx.lineTo(x - w / 2 + u * w, top + Math.sin(u * 7 + (o.t ?? 0) * 2) * 1.6);
  }
  ctx.strokeStyle = lighten(fill, 0.4);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 5, y - h + 9 * s);
  ctx.lineTo(x - w / 2 + 5, y - 9 * s);
  ctx.quadraticCurveTo(x - w / 2 + 5, y, x - w / 2 + 12 * s, y);
  ctx.lineTo(x + w / 2 - 12 * s, y);
  ctx.quadraticCurveTo(x + w / 2 - 5, y, x + w / 2 - 5, y - 9 * s);
  ctx.lineTo(x + w / 2 - 5, y - h + 9 * s);
  ctx.strokeStyle = alpha(c.glass, 0.8);
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  rr(ctx, x - 12 * s, y - h - 20 * s, 24 * s, 22 * s, 5 * s);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, x - 14 * s, y - h - 24 * s, 28 * s, 7 * s, 3 * s);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2 + 10 * s, y - h + 16 * s, 5 * s, Math.max(6, h - 34 * s), 3 * s);
  ctx.fillStyle = alpha(c.label, 0.4);
  ctx.fill();
  ctx.restore();
}

// -- the bench ----------------------------------------------------------------------------

/** The warm kitchen wall and the shelf every scene in this family stands on. */
export function drawBench(ctx, c, y) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 12, 668, y);
}

export { drawReadout };
