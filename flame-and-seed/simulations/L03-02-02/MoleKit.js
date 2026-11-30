/**
 * MoleKit - the chemist's dozen, drawn once for every scene in L03-02-02: the
 * Avogadro constants, the counting machine with its drum of twenty-four digits,
 * the stream of hydrogen atoms that feeds it, the time card that sets a counting
 * time against the age of the universe, the crowd of people with machines, the
 * piles of atoms, a water molecule, a spoon, the mole stamp and the ladder of
 * counts a balance can read.
 *
 * Not a scene: nothing here extends a base class. Colours come from the theme
 * tokens only, through StoryKit's mix / lighten / darken.
 *
 * Numbers: Avogadro's number 6.022 x 10^23 is the slide's own figure. A year is
 * 3.156e7 s and the universe is taken as 14.0 billion years, also the slide's.
 * Everything else the scenes report is computed from those two.
 */
import { alpha, mix, lighten, darken, font, rr, ellipse, pill, mulberry32, outBack } from '../shared/StoryKit.js';
import { drawBalance, grams } from '../shared/LabKit.js';
export { drawBalance, grams };

// -- The count ------------------------------------------------------------------------

export const AVOGADRO = 6.022e23;
/** Written in full, the slide's own grouping. */
export const AVOGADRO_FULL = '602,200,000,000,000,000,000,000';
/** The same number as twenty-four digits, no commas: two rows of twelve on the drum. */
export const AVOGADRO_ROWS = ['602,200,000,000', '000,000,000,000'];
export const AVOGADRO_SHORT = '6.022 \u00d7 10^23';

export const YEAR_S = 3.156e7;
export const UNIVERSE_YEARS = 1.4e10;
export const UNIVERSE_S = UNIVERSE_YEARS * YEAR_S;          // 4.42e17 s
export const U_G = 1.6605e-24;                             // grams in one atomic mass unit
export const MASS_H = 1.0;                                 // a mole of hydrogen, in grams
export const KABIR_N = 1000;                               // Kabir's small mole: a thousand atoms

/**
 * The mass of n atoms of relative atomic mass rel, written so a balance and a
 * twelve-year-old can both read it: grams while the balance can still see them,
 * scientific form once it cannot.
 */
export function massOf(n, rel) {
  return n * rel * U_G;
}

export function gramsFor(n, rel) {
  const g = massOf(n, rel);
  if (g >= 0.05) return `${g.toFixed(1)} g`;
  return `${sciNum(g)} g`;
}

/** The four counting speeds the observe slide asks for, smallest to largest. */
export const SPEEDS = [
  { id: 'one', label: 'one a second', rate: '1 a second', perSec: 1, machines: 1 },
  { id: 'million', label: 'a million a second', rate: '1 000 000 a second', perSec: 1e6, machines: 1 },
  { id: 'billion', label: 'a billion a second', rate: '1 000 000 000 a second', perSec: 1e9, machines: 1 },
  { id: 'earth', label: 'everyone at a billion', rate: '8 \u00d7 10^18 a second', perSec: 1e9, machines: 8e9 },
];

export function speedById(id) {
  return SPEEDS.find((s) => s.id === id) || SPEEDS[0];
}

/** Seconds to count one mole at this speed. */
export function runSeconds(sp) {
  return AVOGADRO / (sp.perSec * sp.machines);
}

/** Mass of one mole, in grams: the relative atomic mass with grams after it. */
export const ELEMENTS = {
  H: { sym: 'H', name: 'hydrogen', rel: 1 },
  C: { sym: 'C', name: 'carbon', rel: 12 },
  O: { sym: 'O', name: 'oxygen', rel: 16 },
};

/** 1 362 000 -> '1 362 000'; 5.9e15 -> '5.9 \u00d7 10^15'. */
export function shortNum(v) {
  if (v >= 1e9) return sciNum(v);
  if (v >= 1e4) {
    const n = Math.round(Number(v.toPrecision(2)));
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }
  if (v >= 10) return String(Math.round(v));
  return v.toFixed(1);
}

function sciNum(v) {
  const e = Math.floor(Math.log10(v));
  const m = v / 10 ** e;
  return `${m >= 9.95 ? Math.round(m) : Math.round(m * 10) / 10} \u00d7 10^${e}`;
}

/** The time to count a mole, in words a twelve-year-old reads at a glance. */
export function niceTime(s) {
  if (s < 90) return `${Math.round(s)} s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  if (s < 172800) return `${Math.round(s / 3600)} h`;
  if (s < YEAR_S) return `${Math.round(s / 86400)} days`;
  const y = s / YEAR_S;
  for (const [v, name] of [[1e15, 'million billion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) {
    if (y >= v) return `${shortNum(y / v)} ${name} years`;
  }
  return `${shortNum(y)} years`;
}

/**
 * How the counting time stands against the age of the universe: a chip for the
 * machine's face, and whether the run outlasts the universe.
 */
export function universeCmp(s) {
  const r = s / UNIVERSE_S;
  if (r >= 1) return { longer: true, text: `${shortNum(r)} \u00d7 the universe` };
  const inv = UNIVERSE_S / s;
  return { longer: false, text: `universe: ${inv >= 1e5 ? sciNum(inv) : shortNum(inv)} \u00d7 longer` };
}

// -- Small marks ----------------------------------------------------------------------

/** A tick drawn as two strokes, never as a glyph. */
export function drawTick(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col ?? c.good;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y + r * 0.05);
  ctx.lineTo(x - r * 0.12, y + r * 0.5);
  ctx.lineTo(x + r * 0.6, y - r * 0.5);
  ctx.stroke();
  ctx.restore();
}

/** A cross drawn as two strokes, never as a glyph. */
export function drawCross(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col ?? c.bad;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y - r * 0.5);
  ctx.lineTo(x + r * 0.5, y + r * 0.5);
  ctx.moveTo(x + r * 0.5, y - r * 0.5);
  ctx.lineTo(x - r * 0.5, y + r * 0.5);
  ctx.stroke();
  ctx.restore();
}

// -- The counting machine --------------------------------------------------------------

export const MACHINE = { x: 60, y: 150, w: 300, h: 168, dx: 24, dy: 20, dw: 196, dh: 34, rowGap: 8 };
/** Where the plate and its chip sit, so a scene can hit-test the plate. */
export const PLATE = { x: MACHINE.x + 12, y: MACHINE.y + 100, w: MACHINE.w - 24, h: 56 };
export const FUNNEL = { x0: 96, x1: 204, yTop: 96, yThroat: MACHINE.y - 18 };

/**
 * The brass counter: a funnel, a drum carrying the target number in twenty-four
 * digits, a flywheel, and a face plate for the run's own words.
 * o: { glow 0..1 (how far the count has swept across the drum), spin (radians), t, active }
 */
export function drawCountMachine(ctx, c, o = {}) {
  const { x, y, w, h, dx, dy, dw, dh, rowGap } = MACHINE;
  const steel = mix(c.labelMuted, c.bgSurface, 0.15);
  const t = o.t ?? 0;
  const glow = o.glow ?? 0;
  const shudder = o.active ? Math.sin(t * 46) * 1.2 : 0;

  // Funnel the atoms fall into.
  ctx.beginPath();
  ctx.moveTo(FUNNEL.x0, FUNNEL.yTop);
  ctx.lineTo(FUNNEL.x1, FUNNEL.yTop);
  ctx.lineTo(x + 118, FUNNEL.yThroat);
  ctx.lineTo(x + 102, FUNNEL.yThroat);
  ctx.closePath();
  ctx.fillStyle = darken(steel, 0.3);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Body, top plate, face plate.
  rr(ctx, x, y + 6 + shudder, w, h, 14);
  ctx.fillStyle = darken(steel, 0.45);
  ctx.fill();
  rr(ctx, x, y + shudder, w, h, 14);
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, x - 6, y - 18 + shudder, w + 12, 20, 8);
  ctx.fillStyle = darken(steel, 0.2);
  ctx.fill();
  rr(ctx, x - 6, y - 20 + shudder, w + 12, 5, 3);
  ctx.fillStyle = lighten(steel, 0.3);
  ctx.fill();
  rr(ctx, PLATE.x, PLATE.y + shudder, PLATE.w, PLATE.h, 10);
  ctx.fillStyle = darken(steel, 0.32);
  ctx.fill();

  // The drum: the target number, twenty-four digits, in two rows of twelve.
  AVOGADRO_ROWS.forEach((rowText, r) => {
    const ry = y + dy + r * (dh + rowGap) + shudder;
    rr(ctx, x + dx, ry, dw, dh, 7);
    ctx.fillStyle = mix(c.bgDeep, c.s2, 0.1);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    // Digit separators every three, as strokes so they read as drum ribs.
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.5);
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      const sx = x + dx + (dw * i) / 4;
      ctx.beginPath();
      ctx.moveTo(sx, ry + 3);
      ctx.lineTo(sx, ry + dh - 3);
      ctx.stroke();
    }
    ctx.restore();
    // The lit part of the sweep.
    const lit = Math.max(0, Math.min(1, glow * 2 - r));
    if (lit > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + dx + 2, ry + 2, (dw - 4) * lit, dh - 4);
      ctx.clip();
      rr(ctx, x + dx, ry, dw, dh, 7);
      ctx.fillStyle = mix(c.bgDeep, c.warning, 0.3);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = lit > 0.55 ? c.bgDeep : c.label;
    ctx.font = font(c, 800, 22, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rowText, x + dx + dw / 2, ry + dh / 2);
  });

  // Flywheel on the side: a ring with four spokes, turning only while counting.
  const fx = x + w - 40, fy = y + 70 + shudder, fr = 26;
  ctx.save();
  ctx.beginPath();
  ctx.arc(fx, fy, fr, 0, Math.PI * 2);
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(fx, fy, fr - 5, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.25);
  ctx.fill();
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(o.spin ?? 0);
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (fr - 8), Math.sin(a) * (fr - 8));
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(fx, fy, 5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(steel, 0.4);
  ctx.fill();
  ctx.restore();
}

/** The lit fraction of the drum's progress, for the plate's own bar. */
export function drawProgressBar(ctx, c, x, y, w, k, col) {
  rr(ctx, x, y, w, 8, 4);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6);
  ctx.fill();
  if (k > 0.01) {
    rr(ctx, x, y, Math.max(8, w * k), 8, 4);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/**
 * Hydrogen atoms falling from the sky into the funnel. Drawn from t alone, so it
 * is decoration: the loop may park and these simply stop mid-fall.
 * rate: how many are in the air at once (1 really is one at a time).
 */
export function drawAtomFall(ctx, c, t, rate, runK) {
  const cx = (FUNNEL.x0 + FUNNEL.x1) / 2;
  const yTop = FUNNEL.yTop - 44;
  const n = Math.max(1, Math.round(rate));
  for (let i = 0; i < n; i++) {
    const u = ((t * (0.25 + rate * 0.05) + i / n) % 1);
    const y = yTop + u * (FUNNEL.yThroat - yTop + 6);
    const x = cx + Math.sin(u * 7 + i) * (10 + (1 - u) * 26);
    const a = runK > 0 && u > 0.72 ? 1 - (u - 0.72) / 0.28 : 1;
    const col = moleAtomCol(c, 'H');
    const r = n === 1 ? 12 : 5.5;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.beginPath();
    ctx.arc(x, y + r * 0.36, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    if (n === 1) {
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(x + sgn * r * 0.32, y - r * 0.08, r * 0.13, 0, Math.PI * 2);
        ctx.fillStyle = darken(col, 0.8);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

// -- The run --------------------------------------------------------------------------

export const RUN_S = 3.6;

/**
 * One counting run. start() begins it; step() advances it and returns 'done'
 * once. done is the record of which speeds have been read, kept across beats.
 */
export class Counter {
  constructor() {
    this.reset(SPEEDS[0]);
    this.done = new Set();
  }

  reset(sp) {
    this.speed = sp;
    this.running = false;
    this.t = 0;
    this.finishedAt = -1;
  }

  start() {
    this.t = 0;
    this.running = true;
    this.finishedAt = -1;
  }

  get busy() { return this.running; }
  /** 0..1 across the run. */
  get k() { return Math.min(1, this.t / RUN_S); }
  get seconds() { return runSeconds(this.speed); }
  get isDone() { return this.done.has(this.speed.id); }

  /** Returns 'done' on the frame the run lands, then null. */
  step(d) {
    if (!this.running) return null;
    this.t = Math.min(RUN_S, this.t + d);
    if (this.t < RUN_S) return null;
    this.running = false;
    const first = !this.done.has(this.speed.id);
    this.done.add(this.speed.id);
    this.finishedAt = 0;
    return first ? 'done' : 'again';
  }

  /** Seconds since the run landed, for the pop-in of the reading. Capped, so a
   *  parked loop and a running one hold the same value. */
  tickLanded(d) {
    if (this.finishedAt >= 0) this.finishedAt = Math.min(2.5, this.finishedAt + d);
  }
}

// -- The time card ----------------------------------------------------------------------

/** Where the run's flag stands on a bar that runs 0 .. seconds. */
export function timeBarK(x, w, seconds) {
  const u = UNIVERSE_S / seconds;
  return { run: 1, uni: u >= 1 ? 1 : u };
}

/**
 * One row: the speed, the time that run takes, and a bar from 0 to that time
 * with the age of the universe drawn on it. A flag marks the run; the shaded
 * band is how much of the bar the universe so far fills.
 */
export function drawTimeRow(ctx, c, o) {
  const { x, y, w, sp, done, pop = 0, t = 0, col = c.s2 } = o;
  const secs = runSeconds(sp);
  const rowH = 26;
  if (done) drawTick(ctx, c, x + 8, y - 1, 8);
  pill(ctx, c, sp.label, x + 22, y - 1, { bg: done ? col : c.labelMuted, size: 14, align: 'left' });
  if (done) {
    const s = 1 + 0.18 * Math.max(0, 1 - pop * 3);
    pill(ctx, c, niceTime(secs), x + w, y - 1, { bg: c.accent, size: 15, align: 'right', scale: s });
  } else {
    pill(ctx, c, 'not counted yet', x + w, y - 1, { bg: c.s5, size: 14, align: 'right' });
  }
  // The bar: 0 to the run's time, with the universe's 14 billion years on it.
  const by = y + 14, bh = 10;
  rr(ctx, x + 2, by, w - 4, bh, 5);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.55);
  ctx.fill();
  const u = timeBarK(x, w, secs).uni;
  if (!done) {
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(x + 2, by + bh / 2);
    ctx.lineTo(x + w - 2, by + bh / 2);
    ctx.stroke();
    ctx.restore();
  } else if (u >= 1) {
    rr(ctx, x + 2, by, w - 4, bh, 5);
    ctx.fillStyle = mix(c.bgSurface, c.s5, 0.45);
    ctx.fill();
    // The universe runs off the end of this bar: a chevron says so.
    ctx.strokeStyle = c.s5;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w - 16, by - 3);
    ctx.lineTo(x + w - 8, by + bh / 2);
    ctx.lineTo(x + w - 16, by + bh + 3);
    ctx.stroke();
  } else {
    rr(ctx, x + 2, by, Math.max(6, (w - 4) * u), bh, 5);
    ctx.fillStyle = mix(c.bgSurface, c.s5, 0.45);
    ctx.fill();
  }
  if (done) {
    // A bright post at the end of the bar: this is where the run finishes.
    rr(ctx, x + w - 7, by - 4, 5, bh + 8, 2.5);
    ctx.fillStyle = col;
    ctx.fill();
  }
  return { x, y, w, h: rowH };
}

/** The card that holds the four rows, with a title and a record chip. */
export function drawTimeCard(ctx, c, x, y, w, h, count) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, 'your times \u00b7 band = the universe', x + 14, y + 14, { bg: c.labelMuted, size: 14, align: 'left' });
  pill(ctx, c, `${count} of ${SPEEDS.length} counted`, x + w - 14, y + 14, { bg: c.accent, size: 14, align: 'right' });
  return { x, y, w, h };
}

// -- The crowd -------------------------------------------------------------------------

/**
 * Everyone on Earth, drawn as far as a canvas can: rows of little people, each
 * with a machine of their own. A symbol, not a number - the chip above says how
 * many are really there.
 */
export function drawCrowd(ctx, c, box, t, o = {}) {
  const cols = 8, rows = 5, gx = 30, gy = 32;
  const x0 = box.x + 16;
  const y0 = box.y + 26;
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < cols; i++) {
      const idx = r * cols + i;
      const jx = Math.sin(idx * 2.3) * 2.2;
      const x = x0 + i * gx + (r % 2 ? gx / 2 : 0) + jx;
      if (x > box.x + box.w - 14) continue;
      const bob = Math.sin(t * 2.2 + idx) * 1.6 * (o.busy ? 1 : 0.2);
      const y = y0 + r * gy + bob;
      const col = mix(c.s2, c.s4, ((idx * 7) % 5) / 4);
      // machine
      rr(ctx, x + 6, y + 3, 13, 10, 3);
      ctx.fillStyle = darken(col, 0.4);
      ctx.fill();
      rr(ctx, x + 6, y + 1, 13, 10, 3);
      ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
      ctx.fill();
      // body
      rr(ctx, x - 3, y - 1, 8, 12, 3);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      rr(ctx, x - 3, y - 3, 8, 12, 3);
      ctx.fillStyle = col;
      ctx.fill();
      // head
      ctx.beginPath();
      ctx.arc(x + 1, y - 9, 5.4, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 1, y - 10, 5.4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.25);
      ctx.fill();
      ctx.fillStyle = darken(col, 0.8);
      ctx.beginPath();
      ctx.arc(x - 0.6, y - 10.6, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 2.6, y - 10.6, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// -- Atoms, water, a spoon -------------------------------------------------------------

/**
 * One atom, drawn as a character: a flat body, a cushion shade, a highlight, big
 * eyes and a smile. No symbol badge - a pile of these is a stand-in for a mole,
 * and nine badges would be noise (and unreadable at this size).
 */
/**
 * The three atoms this lesson weighs, in colours that read on the wall in both
 * themes. TugKit's own hydrogen is a very light tint, which is right for a story
 * atom on the dark wall and nearly invisible on the light one.
 */
export function moleAtomCol(c, sym) {
  return { H: mix(c.glass, c.bgSurface, 0.12), C: mix(c.waste, c.labelMuted, 0.22), O: c.s6 }[sym] ?? c.s4;
}

export function drawAtomFace(ctx, c, sym, x, y, r, t, o = {}) {
  const col = o.col ?? moleAtomCol(c, sym);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + r * 0.3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.34, y - r * 0.38, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  const happy = (o.mood ?? 'happy') === 'happy';
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.3, y - r * 0.05, r * 0.13, r * 0.18);
    ctx.fillStyle = darken(col, 0.78);
    ctx.fill();
  }
  ctx.beginPath();
  if (happy) ctx.arc(x, y + r * 0.28, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(x, y + r * 0.45, r * 0.2, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  void t;
}

/** A pile of n atoms standing for a mole (or, in the what-if, for a thousand). */
export function drawStack(ctx, c, cx, baseY, sym, n, r, t, o = {}) {
  const spread = o.spread ?? r * 2.4;
  const rnd = mulberry32(o.seed ?? 7);
  const per = o.per ?? 3;
  for (let i = 0; i < n; i++) {
    const col = i % per, row = (i / per) | 0;
    const x = cx + (col - ((Math.ceil(n / per) - 1) / 2)) * spread + (rnd() - 0.5) * 3;
    const y = baseY - row * (r * 1.6) - r + Math.sin(t * 2 + i) * 1.2;
    drawAtomFace(ctx, c, sym, x, y, r, t, o);
  }
}

/** One water molecule: a bent oxygen with its two hydrogens, 104.5 degrees. */
export function drawWaterMol(ctx, c, x, y, r, t, o = {}) {
  const half = (104.5 * Math.PI) / 360;
  const d = r * 2.6;
  const co = moleAtomCol(c, 'O');
  const ch = moleAtomCol(c, 'H');
  const hx = [x - Math.sin(half) * d, x + Math.sin(half) * d];
  const hy = y - Math.cos(half) * d + r * 0.5;
  ctx.save();
  ctx.strokeStyle = darken(co, 0.2);
  ctx.lineWidth = Math.max(2, r * 0.42);
  ctx.lineCap = 'round';
  for (const h of hx) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(h, hy);
    ctx.stroke();
  }
  for (const h of hx) {
    ctx.beginPath();
    ctx.arc(h, hy + r * 0.3, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(ch, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(h, hy, r, 0, Math.PI * 2);
    ctx.fillStyle = ch;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.32, r * 1.25, 0, Math.PI * 2);
  ctx.fillStyle = darken(co, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
  ctx.fillStyle = co;
  ctx.fill();
  ellipse(ctx, x - r * 0.45, y - r * 0.5, r * 0.4, r * 0.22, -0.5);
  ctx.fillStyle = lighten(co, 0.6);
  ctx.fill();
  if (o.face) {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.4, y - r * 0.1, r * 0.16, r * 0.22);
      ctx.fillStyle = darken(co, 0.8);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.4, r * 0.26, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(co, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A tablespoon of water, poured to a level: a spoon with molecules in it. */
export function drawSpoon(ctx, c, x, y, k, t, o = {}) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.05);
  const rx = 78 * k, ry = 52 * k;
  // handle
  ctx.save();
  ctx.translate(x + rx * 0.8, y);
  ctx.rotate(0.22);
  rr(ctx, 0, -7 * k, 120 * k, 14 * k, 7 * k);
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  rr(ctx, 0, -9 * k, 120 * k, 14 * k, 7 * k);
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.restore();
  // bowl
  ellipse(ctx, x, y + 5 * k, rx, ry);
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, rx, ry);
  ctx.fillStyle = steel;
  ctx.fill();
  ellipse(ctx, x, y, rx - 6 * k, ry - 5 * k);
  ctx.fillStyle = darken(steel, 0.18);
  ctx.fill();
  // the water in it
  if ((o.fill ?? 1) > 0.02) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, rx - 7 * k, (ry - 6 * k) * (o.fill ?? 1), 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = mix(c.water, c.bgSurface, 0.25);
    ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
    // molecules drifting in the water
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = i * 1.7 + t * 0.5;
      const dx = Math.cos(a) * rx * 0.5;
      const dy = Math.sin(a * 1.3) * ry * 0.35;
      drawWaterMol(ctx, c, x + dx, y + dy, 4.4 * k, t);
    }
    ctx.restore();
  }
  // rim highlight
  ctx.beginPath();
  ctx.ellipse(x, y, rx - 6 * k, ry - 5 * k, 0, Math.PI * 1.05, Math.PI * 1.5);
  ctx.strokeStyle = alpha(lighten(steel, 0.6), 0.9);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// -- The mole stamp -------------------------------------------------------------------

/**
 * A rubber stamp, thumping MOLE onto a card. drop 0 = up out of frame, 1 = down
 * on the card. The thump is a small overshoot, so the ink lands with the bounce.
 */
export function drawStamp(ctx, c, x, yBottom, drop) {
  // yBottom is where the block's face meets the paper, so the ink it leaves is
  // drawn below and stays visible.
  const k = 1 - outBack(Math.max(0, Math.min(1, drop)));
  ctx.save();
  ctx.translate(x, yBottom - 230 * k);
  ctx.rotate(-0.05 * k);
  // handle
  rr(ctx, -13, -62, 26, 34, 10);
  ctx.fillStyle = darken(c.wood, 0.45);
  ctx.fill();
  rr(ctx, -15, -66, 30, 36, 12);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ellipse(ctx, 0, -76, 20, 12, 0);
  ctx.fillStyle = lighten(c.wood, 0.35);
  ctx.fill();
  // neck
  rr(ctx, -9, -32, 18, 14, 4);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  // the block that carries the ink
  rr(ctx, -58, -17, 116, 20, 5);
  ctx.fillStyle = darken(c.waste, 0.4);
  ctx.fill();
  rr(ctx, -58, -20, 116, 20, 5);
  ctx.fillStyle = mix(c.waste, c.labelMuted, 0.25);
  ctx.fill();
  // a moulded ring on the block's face
  ctx.beginPath();
  ctx.arc(0, -10, 7, 0, Math.PI * 2);
  ctx.strokeStyle = darken(c.waste, 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** The red MOLE the stamp leaves behind. */
export function stampInk(ctx, c, x, y, k) {
  // Pop by font size, never by a transform, so the word stays checkable where
  // it is drawn.
  const s = 1 + 0.14 * Math.max(0, 1 - k * 3);
  ctx.save();
  rr(ctx, x - 66, y - 24, 132, 48, 8);
  ctx.fillStyle = mix(c.bgSurface, c.bad, 0.1);
  ctx.fill();
  ctx.strokeStyle = alpha(c.bad, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = c.bad;
  ctx.font = font(c, 800, Math.round(26 * s), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MOLE', x, y);
  ctx.restore();
}

// -- The dial ----------------------------------------------------------------------------

/**
 * The mole dial, drawn on the canvas so its position reads in a still: a ring, an
 * arc that is a quarter turn for the real mole and three quarters for Kabir's,
 * and a needle. The label under it says which world is in force.
 */
export function drawDial(ctx, c, x, y, on, t) {
  const col = on ? c.bad : c.good;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * (on ? 1.5 : 0.5));
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.stroke();
  const a = (on ? 0.75 : 0.25) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
  ctx.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  void t;
  pill(ctx, c, on ? 'small mole' : 'real mole', x, y + 44, { bg: col, size: 14 });
}

// -- The ladder of counts a balance can read -------------------------------------------

/**
 * rows: [{ count, label, col, big }] - the what-if's nails beat. Each rung shows
 * what the kitchen balance reads for that count of hydrogen atoms.
 */
export function drawCountLadder(ctx, c, box, rows, o = {}) {
  // o: { t } - the clock, for the little piles standing on the rungs.
  const railX = box.x + 22;
  const rungH = (box.h - 40) / rows.length;
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(railX, box.y + 20);
  ctx.lineTo(railX, box.y + box.h - 20);
  ctx.stroke();
  ctx.restore();
  const out = [];
  rows.forEach((r, i) => {
    const y = box.y + 26 + i * rungH + rungH / 2;
    const g = grams(r.grams);
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(railX, y);
    ctx.lineTo(box.x + box.w - 150, y);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, r.label, railX + 12, y - 13, { bg: r.col, size: 14, align: 'left' });
    drawStack(ctx, c, o.pileX ?? 370, y + 4, 'H', 6, 7, o.t ?? 0, { seed: 3 + i, per: 6, spread: 18 });
    // the reading, on a little display plate of its own
    const px = box.x + box.w - 132, pw = 116, ph = 28;
    rr(ctx, px, y - ph / 2 + 3, pw, ph, 7);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, px, y - ph / 2, pw, ph, 7);
    ctx.fillStyle = mix(c.bgDeep, r.big ? c.good : c.stroke, 0.18);
    ctx.fill();
    ctx.fillStyle = r.big ? c.good : c.labelMuted;
    ctx.font = font(c, 800, r.big ? 19 : 16, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(g, px + pw / 2, y + 1);
    if (r.big) drawTick(ctx, c, px - 20, y, 10, c.good);
    out.push({ x: railX, y, label: r.label, g });
  });
  return out;
}
