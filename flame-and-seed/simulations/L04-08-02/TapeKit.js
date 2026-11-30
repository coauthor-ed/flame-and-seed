/**
 * TapeKit - lesson IV.8, "One oxygen fewer": the sugar-phosphate tape, the
 * extra hydroxyl on RNA's sugar that makes its backbone cuttable, and the
 * clock that turns hours into years in seconds.
 *
 * Not a scene: no class here is a StoryScene. Shared by WaterAttackScene
 * (observe), WaterAttackScene-labelled (explain) and WaterAttackScene-rna-archive
 * (what-if), so one tape, one cut-away, one colour language and one set of
 * numbers serve all three.
 *
 * The numbers are the sim's own. One strand is LINKS = 1000 phosphodiester
 * links; a tape draws the first DRAWN = 40 of them at the 5' end, and the
 * readout is the expected number of cut links out of 1000. The drawn gaps and
 * the big number therefore agree (one gap per 25 counted cuts), which the Lens
 * card says out loud. The rate doubles every 10 C.
 *
 *   RNA at 37 C: half-life 1 h per link. That is a working cell's rate, not a
 *                bare sugar in a beaker: the cell's own machinery takes the 2'-OH
 *                as a handle and cuts the backbone, so a long message is in
 *                pieces within hours. Left alone in plain water the same cut is
 *                far slower. The hour is the cell's doing, not the hydroxyl's.
 *   DNA at 37 C: half-life 40,000 y per link (350,640,000 h), the accepted
 *                figure for an unrepaired backbone link near neutral pH: the
 *                slide's "dry and cold, tens of thousands of years".
 *
 * A dry seed at room temperature is far slower for RNA (90 d) and much slower
 * for DNA (92,000 y), but the gap between the two is still five orders of
 * magnitude - the what-if's whole point. Both are this file's own parameters,
 * not measurements, and the what-if scene says so on its Lens card.
 */
import {
  rr, ellipse, pill, font, alpha, mix, lighten, darken, mulberry32, sparkle, leader, popAt,
  drawCard,
} from '../shared/StoryKit.js';
import { drawSeed, leafColor } from '../L00-01-03/SeedKit.js';

export { drawSeed, leafColor, drawCard };

// -- The lesson's numbers ---------------------------------------------------------

/** Links in one strand. Every count in the course is per 1000 of these. */
export const LINKS = 1000;
/** How many the tape actually draws: the first 40 at the 5' end. */
export const DRAWN = 40;
/** The three rungs of the Crowd's own temperature ladder this scene uses. */
export const TEMPS = [
  { id: 'fridge', c: 4, chip: 'fridge 4 \u00b0C' },
  { id: 'body', c: 37, chip: 'body 37 \u00b0C' },
  { id: 'hot', c: 85, chip: 'hot 85 \u00b0C' },
];
/** The clock: hours to a century, each one a run of about three seconds. */
export const STEPS = [
  { id: 'hour', hours: 1, chip: '1 hour' },
  { id: 'day', hours: 24, chip: '1 day' },
  { id: 'year', hours: 8766, chip: '1 year' },
  { id: 'century', hours: 876600, chip: '100 years' },
];
/** How long one run of the clock takes on screen, seconds. */
export const RUN_S = 3.0;

/** Half-life of one phosphodiester link at 37 C, hours. */
export const HALF_H = { rna: 1, dna: 350640000 };
/**
 * The what-if seed: dry, at room temperature. Even dry, RNA's link gives out in
 * 90 days and DNA's in 92,000 years. That ratio is the whole what-if.
 */
export const SEED_HALF_H = { rna: 2160, dna: 806000000 };
/** The same two numbers as chips: "90 days" against "92,000 years". */
export const SEED_HALF_CHIP = { rna: '90 days', dna: '92,000 years' };

/** Cuts per 1000 links after `hours` in a dry seed, at its own room temperature. */
export function seedBreaksPerThousand(kind, hours) {
  const t = SEED_HALF_H[kind];
  if (!(t > 0) || !(hours > 0)) return 0;
  return Math.min(LINKS, Math.round(LINKS * (1 - Math.pow(2, -hours / t))));
}
/** How long a dry season runs on screen, days. */
export const SEASON_DAYS = 120;
export const SEASON_S = 5.0;

export const tempOf = (id) => (TEMPS.find((t) => t.id === id) || TEMPS[1]).c;
export const tempChip = (id) => (TEMPS.find((t) => t.id === id) || TEMPS[1]).chip;
export const stepOf = (id) => STEPS.find((s) => s.id === id) || STEPS[1];
export const stepHours = (id) => stepOf(id).hours;

/** Half-life of one link of `kind` at C degrees, hours. Rate doubles per 10 C. */
export function halfLifeH(kind, C, table = HALF_H) {
  return table[kind] * Math.pow(2, (37 - C) / 10);
}

/** Expected number of cut links out of LINKS, after `hours` at C degrees. */
export function breaksPerThousand(kind, C, hours, table = HALF_H) {
  const t = halfLifeH(kind, C, table);
  if (!(t > 0) || !(hours > 0)) return 0;
  return Math.min(LINKS, Math.round(LINKS * (1 - Math.pow(2, -hours / t))));
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** The clock's own face: "18 min", "2 days", "100 years". */
export function timeStr(h) {
  if (!(h > 0)) return '0 min';
  if (h < 1 / 60) return plural(Math.max(1, Math.round(h * 3600)), 'second', 'seconds');
  if (h < 1) return plural(Math.round(h * 60), 'min', 'min');
  if (h < 48) return `${h < 10 ? h.toFixed(1) : Math.round(h)} h`;
  if (h < 24 * 400) return plural(Math.round(h / 24), 'day', 'days');
  return plural(Math.round(h / (24 * 365.25)), 'year', 'years');
}
/** The what-if's own face: the dry-season clock, in days. */
export function dayStr(hours) { return `day ${Math.max(0, Math.round(hours / 24))}`; }

// -- Colour language ---------------------------------------------------------------

/** RNA is the message (pink), DNA is the archive (cyan), in both themes. */
export function strandCol(c, kind) { return kind === 'rna' ? c.s4 : c.s7; }
/** The attacker: the hydroxyl that makes a message's backbone cuttable. */
export const ATTACK_KEY = 'bad';
/** The plain hydrogen in its place, which can do nothing. */
export const SAFE_KEY = 'good';

const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);
const smooth = (u) => { const k = clamp01(u); return k * k * (3 - 2 * k); };

/** One state word for a counted number of cuts. Labels only, never a sentence. */
export function cutWord(n) {
  if (n <= 0) return 'nothing cut';
  if (n < 10) return 'a few cuts';
  if (n < LINKS) return 'in pieces';
  return 'all 1000 cut';
}

// -- The tape ----------------------------------------------------------------------

/**
 * One strand. The per-link break times are seeded once, so the two strands shown
 * side by side (RNA above DNA) use the same draw and only the dial differs.
 */
export class Tape {
  constructor(kind, seed = 7) {
    this.kind = kind;
    const rnd = mulberry32(seed);
    // Each link's break time is its half-life times a fixed multiplier, so the
    // same drawn links cut in the same places at every temperature.
    this.mult = Array.from({ length: DRAWN }, () => Math.log2(1 / Math.max(1e-6, rnd())));
    this.elapsed = 0;          // model hours
    this.peak = 0;             // the hours reached by the last completed run
  }

  reset() { this.elapsed = 0; this.peak = 0; }

  /** Model hours at which drawn link i is cut, at C degrees. */
  breakAt(i, C, table) { return halfLifeH(this.kind, C, table) * this.mult[i]; }

  /** 1 where each drawn link has been cut at the current time, else 0. */
  cuts(C, table) { return this.cutsFor(halfLifeH(this.kind, C, table)); }

  /** The same, at an explicit half-life in hours: the what-if's own conditions. */
  cutsFor(halfH) { return this.mult.map((m) => (this.elapsed >= halfH * m ? 1 : 0)); }

  /** Counted over all LINKS, not just the drawn ones. */
  count(C, table) { return breaksPerThousand(this.kind, C, this.elapsed, table); }
}

/** Model hours a run has reached after u in [0, 1] of its screen time. */
export function runHours(target, u) { return target * Math.pow(clamp01(u), 2.2); }

/**
 * Where every drawn bead and every gap sits, so a scene can hit-test the gaps
 * with exactly the geometry that was drawn. A cut link pushes everything to its
 * right along and down a little, so a strand that has been cut reads as
 * separate pieces at a glance.
 *
 * The push is about half a pitch per cut, so a break opens a gap nearly twice the
 * width of the untouched spacing between two links. The total push is capped, so
 * a strand with all 40 drawn links cut still ends inside its own tray: 38 px is
 * the slack between the observe scene's tape and the right wall of its tray,
 * which is the tightest of the four tapes this kit draws.
 * o: { x, y, w, cuts }
 */
export function tapePoints(o) {
  const n = o.cuts.length;
  const pitch = o.w / n;
  const step = Math.max(4, Math.min(11, pitch * 0.55));
  const dxMax = Math.min(38, o.w * 0.07);
  const beads = [];
  const gaps = [];
  let dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const bx = o.x + pitch * (i + 0.5) + dx;
    beads.push({ x: bx, y: o.y + dy });
    if (i < n - 1 && o.cuts[i]) {
      // The gap is the space the break actually opens, so it is reported at the
      // midpoint of the two beads it now separates rather than at the old
      // unbroken link position. The scene hit-tests and rings this point.
      const nextX = o.x + pitch * (i + 1.5) + dx + step;
      gaps.push({ x: (bx + nextX) / 2, y: o.y + dy, i });
      dx = Math.min(dxMax, dx + step);
      dy = Math.max(-14, dy - 3.2);
    }
  }
  return { beads, gaps, pitch };
}

/**
 * The tape as a rail of drawn link beads: the backbone runs through the beads
 * of one unbroken piece, and a cut link leaves a clean break with two torn ends.
 * o: { x, y, w, col, cuts, beadH, dim, mark }
 */
export function drawTape(ctx, c, o) {
  const { beads, gaps, pitch } = tapePoints(o);
  const bw = Math.min(10, Math.max(3, pitch - 4));
  const bh = o.beadH ?? Math.min(14, Math.max(7, pitch * 1.1));
  const col = o.col;
  const cut = new Set(gaps.map((g) => g.i));
  ctx.save();
  if (o.dim != null) ctx.globalAlpha *= o.dim;

  // The backbone: one rail per unbroken piece.
  let start = 0;
  for (let i = 0; i <= beads.length; i++) {
    if (i === beads.length || cut.has(i)) {
      const a = beads[start], b = beads[Math.min(i, beads.length - 1)];
      bar(ctx, a.x, a.y + 3, b.x, b.y + 3, bh * 0.34 + 2);
      ctx.fillStyle = darken(col, 0.5);
      ctx.fill();
      bar(ctx, a.x, a.y, b.x, b.y, bh * 0.34);
      ctx.fillStyle = darken(col, 0.3);
      ctx.fill();
      start = i;
    }
  }

  beads.forEach((b, i) => {
    const fill = i % 2 ? lighten(col, 0.16) : col;
    rr(ctx, b.x - bw / 2, b.y - bh / 2 + 3, bw, bh, Math.min(4, bw / 2));
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
    rr(ctx, b.x - bw / 2, b.y - bh / 2, bw, bh, Math.min(4, bw / 2));
    ctx.fillStyle = fill;
    ctx.fill();
    if (bh >= 10) {
      rr(ctx, b.x - bw / 2 + 1.5, b.y - bh / 2 + 1.5, Math.max(1, bw - 3), 2, 1);
      ctx.fillStyle = lighten(col, 0.5);
      ctx.fill();
    }
  });

  gaps.forEach((g) => {
    // The cut itself: a bright notch standing in the gap, so a break is a mark
    // a learner can count rather than a few pixels of extra spacing. The two
    // torn ends sit either side of it, inside the gap, where they can be seen
    // at all - drawn at the old offset they landed under the neighbouring beads.
    const nh = Math.max(8, bh * 1.15);
    bar(ctx, g.x, g.y - nh / 2, g.x, g.y + nh / 2, Math.max(2.5, pitch * 0.13));
    ctx.fillStyle = c.warning;
    ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(g.x + s * Math.min(4, pitch * 0.22), g.y + s * 1.5, Math.max(1.6, pitch * 0.13), 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.6);
      ctx.fill();
    }
    if (o.mark === g.i) {
      ctx.beginPath();
      ctx.arc(g.x, g.y, 12, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  });
  ctx.restore();
}

/** A glass incubation tray for one strand. */
export function drawTray(ctx, c, o) {
  const { x, y, w, h } = o;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.1);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 5);
  ctx.lineTo(x + w - 18, y + 5);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.55), 0.45);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// -- The cut-away: one sugar, one phosphate, the one oxygen that moves --------------

/** Geometry of the cut-away diagram, in its own units about its centre. */
const R = 56, PR = 27;
const SUG = [{ x: -196, y: 62 }, { x: 0, y: 62 }, { x: 196, y: 62 }];
const PHO = [{ x: -98, y: -40 }, { x: 98, y: -40 }];
const STUB = [{ x: -286, y: -40 }, { x: 286, y: -40 }];
const OH_HOME = { x: -150, y: 102 };
const OH_GOAL = { x: -117, y: -21 };
/** When each beat of the mechanism happens, seconds into the replay. */
export const CUT_S = { go: 0.7, hit: 1.9, snap: 2.5, water: 3.3, end: 4.4 };

/** A thick line drawn as a filled shape: no line-width advisory, no panel. */
export function bar(ctx, x0, y0, x1, y1, w) {
  const dx = x1 - x0, dy = y1 - y0;
  const L = Math.hypot(dx, dy) || 1;
  const nx = (-dy / L) * (w / 2), ny = (dx / L) * (w / 2);
  ctx.beginPath();
  ctx.moveTo(x0 + nx, y0 + ny);
  ctx.lineTo(x1 + nx, y1 + ny);
  ctx.lineTo(x1 - nx, y1 - ny);
  ctx.lineTo(x0 - nx, y0 - ny);
  ctx.closePath();
}

/** A backbone bond between two atoms, trimmed at both ends so it meets the edges. */
function bond(ctx, ax, ay, bx, by, ra, rb, w, col, a = 1) {
  const dx = bx - ax, dy = by - ay;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;
  const x0 = ax + ux * ra, y0 = ay + uy * ra;
  const x1 = bx - ux * rb, y1 = by - uy * rb;
  ctx.save();
  ctx.globalAlpha *= a;
  bar(ctx, x0, y0 + 3, x1, y1 + 3, w + 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  bar(ctx, x0, y0, x1, y1, w);
  ctx.fillStyle = col;
  ctx.fill();
  bar(ctx, x0 + ux * 2 - uy * (w / 4), y0 + uy * 2 + ux * (w / 4),
    x1 + ux * 2 - uy * (w / 4), y1 + uy * 2 + ux * (w / 4), w * 0.28);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  ctx.restore();
}

function face(ctx, x, y, r, col, mood) {
  if (mood === 'strain') {
    ctx.strokeStyle = darken(col, 0.75);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.44, y - r * 0.16); ctx.lineTo(x - r * 0.1, y - r * 0.02);
    ctx.moveTo(x + r * 0.1, y - r * 0.02); ctx.lineTo(x + r * 0.44, y - r * 0.16);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y + r * 0.36, r * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.7);
    ctx.fill();
    return;
  }
  if (mood === 'shock') {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.3, y - r * 0.06, r * 0.16, r * 0.2);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
      ellipse(ctx, x + s * r * 0.3 + r * 0.05, y - r * 0.12, r * 0.06, r * 0.07);
      ctx.fillStyle = lighten(col, 0.7);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.38, r * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.7);
    ctx.fill();
    return;
  }
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.28, y - r * 0.04, r * 0.11, r * 0.15);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.28 + r * 0.03, y - r * 0.08, r * 0.045, r * 0.055);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.28, r * 0.19, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function ngon(ctx, x, y, r, n, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + i * ((Math.PI * 2) / n);
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/** A sugar ring, five sides and a face. Ribose and deoxyribose look the same. */
export function drawSugar(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.broth;
  const mood = o.mood ?? 'calm';
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ngon(ctx, x, y + 4, r, 5);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ngon(ctx, x, y, r, 5);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  face(ctx, x, y, r, col, mood);
  ctx.restore();
}

/** A phosphate, one phosphorus and its oxygens, with a face of its own. */
export function drawPhosphate(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.s5;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ellipse(ctx, x, y + 4, r, r);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ellipse(ctx, x, y, r, r);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.38, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  face(ctx, x, y, r, col, o.mood ?? 'calm');
  ctx.restore();
}

/** A base tile: a rounded square with its letter, Scrabble-style. */
export function drawBaseTile(ctx, c, x, y, s, letter, col, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x - s / 2, y - s / 2 + 5, s, s, 11);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x - s / 2, y - s / 2, s, s, 11);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - s / 2 + 7, y - s / 2 + 6, Math.max(2, s - 14), 6, 3);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, Math.round(s * 0.55), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, x, y + 2);
  ctx.restore();
}

/**
 * The cut-away, magnified: three sugars, two phosphates, and the one group that
 * either attacks the link beside it or does not. The 2'-OH of the leftmost
 * sugar attacks its own 3'-phosphate, so the piece that flies off is the one on
 * the far side of that link.
 * o: { cx, cy, s, age, deoxy, chips, alpha }
 * Returns the link's position, so the scene can put its confetti there.
 */
export function drawCutaway(ctx, c, o) {
  const s = o.s ?? 1;
  const cx = o.cx, cy = o.cy;
  const age = Math.max(0, o.age ?? 0);
  const deoxy = !!o.deoxy;
  const P = (u) => ({ x: cx + u.x * s, y: cy + u.y * s });
  const home = P(OH_HOME);
  const goal = P(OH_GOAL);
  const flown = deoxy ? 0 : smooth((age - CUT_S.go) / 1.2);
  const snapped = !deoxy && age >= CUT_S.snap;
  const waterU = deoxy ? 0 : smooth((age - 2.7) / 0.9);
  const gone = snapped ? { dx: 38 * s, dy: -12 * s } : { dx: 0, dy: 0 };
  const at = { x: home.x + (goal.x - home.x) * flown, y: home.y + (goal.y - home.y) * flown };
  const bone = mix(c.labelMuted, c.bgSurface, 0.25);
  const bw = 9 * s;

  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;

  // The 5' and 3' ends: short bars, so both tapes read as longer than they are.
  bond(ctx, P(SUG[0]).x, P(SUG[0]).y, P(STUB[0]).x, P(STUB[0]).y, R * 0.78 * s, 0, bw, bone);
  bond(ctx, P(STUB[1]).x + gone.dx, P(STUB[1]).y + gone.dy,
    P(SUG[2]).x + gone.dx, P(SUG[2]).y + gone.dy, 0, R * 0.78 * s, bw, bone);

  // Sugar 1 to phosphate A, and phosphate A to sugar 2: the second one is the
  // link that lets go when the hydroxyl lands.
  bond(ctx, P(SUG[0]).x, P(SUG[0]).y, P(PHO[0]).x, P(PHO[0]).y, R * 0.78 * s, PR * 0.8 * s, bw, bone);
  bond(ctx, P(PHO[0]).x, P(PHO[0]).y, P(SUG[1]).x + gone.dx, P(SUG[1]).y + gone.dy,
    PR * 0.8 * s, R * 0.78 * s, bw, bone, snapped ? 0.22 : 1);
  // Sugar 2 to phosphate B, and phosphate B to sugar 3: these travel away whole.
  bond(ctx, P(SUG[1]).x + gone.dx, P(SUG[1]).y + gone.dy,
    P(PHO[1]).x + gone.dx, P(PHO[1]).y + gone.dy, R * 0.78 * s, PR * 0.8 * s, bw, bone);
  bond(ctx, P(PHO[1]).x + gone.dx, P(PHO[1]).y + gone.dy,
    P(SUG[2]).x + gone.dx, P(SUG[2]).y + gone.dy, PR * 0.8 * s, R * 0.78 * s, bw, bone);

  const mood = deoxy ? 'calm' : snapped ? 'shock' : flown > 0.15 ? 'strain' : 'calm';
  drawSugar(ctx, c, P(SUG[0]).x, P(SUG[0]).y, R * s, { mood });
  drawSugar(ctx, c, P(SUG[1]).x + gone.dx, P(SUG[1]).y + gone.dy, R * s, { mood: 'calm' });
  drawSugar(ctx, c, P(SUG[2]).x + gone.dx, P(SUG[2]).y + gone.dy, R * s, { mood: 'calm' });
  drawPhosphate(ctx, c, P(PHO[0]).x, P(PHO[0]).y, PR * s, { mood });
  drawPhosphate(ctx, c, P(PHO[1]).x + gone.dx, P(PHO[1]).y + gone.dy, PR * s);

  // The one oxygen. A plain hydrogen where the hydroxyl was, and it never moves.
  if (deoxy) {
    pill(ctx, c, 'H', home.x, home.y, { bg: c[SAFE_KEY], size: 15 });
  } else {
    if (flown > 0.05) leader(ctx, home.x, home.y, at.x, at.y, c[ATTACK_KEY], 0.9);
    pill(ctx, c, 'OH', at.x, at.y, { bg: c[ATTACK_KEY], size: 15 });
  }

  // Water: the finisher, drifting in once the cyclic phosphate has formed. Its
  // position is computed rather than translated, so the chip is where the
  // checker thinks it is.
  if (waterU > 0) {
    const sx = cx + 150 * s, sy = cy - 110 * s;
    const tx = cx - 28 * s, ty = cy - 40 * s;
    ctx.save();
    ctx.globalAlpha *= 0.25 + 0.75 * waterU;
    pill(ctx, c, 'H2O', sx + (tx - sx) * waterU, sy + (ty - sy) * waterU, { bg: c.water, size: 15 });
    ctx.restore();
  }

  // The moment itself: a flash on the link, then a spark at the break.
  if (!deoxy && age >= CUT_S.hit && age < CUT_S.snap + 0.4) {
    const f = snapped ? (age - CUT_S.snap) / 0.4 : 0;
    ctx.save();
    ctx.globalAlpha *= snapped ? Math.max(0, 1 - f) : 0.5 + 0.5 * Math.sin(age * 26);
    sparkle(ctx, P(PHO[0]).x, P(PHO[0]).y, 30 * s * (snapped ? 1 + f * 1.4 : 0.8), c[ATTACK_KEY]);
    ctx.restore();
  }
  ctx.restore();

  // The names, kept clear of the flight lanes: under the diagram and above it.
  if (o.chips !== false) {
    const tagY = cy + 160 * s;
    let tx = cx - 250 * s;
    tx += pill(ctx, c, deoxy ? 'deoxyribose' : 'ribose', tx, tagY, {
      bg: c.broth, size: 15, align: 'left', ...(popAt(age, 0) || {}),
    }).w + 10;
    tx += pill(ctx, c, deoxy ? "2'-H" : "2'-OH", tx, tagY, {
      bg: deoxy ? c[SAFE_KEY] : c[ATTACK_KEY], size: 15, align: 'left', ...(popAt(age, 0.2) || {}),
    }).w + 10;
    pill(ctx, c, deoxy ? 'nothing to attack' : 'the attacker', tx, tagY, {
      bg: deoxy ? c[SAFE_KEY] : c[ATTACK_KEY], size: 15, align: 'left', ...(popAt(age, 0.5) || {}),
    });
    pill(ctx, c, 'phosphate link', cx - 98 * s, cy - 122 * s, {
      bg: c.s5, size: 15, ...(popAt(age, 0.35) || {}),
    });
    leader(ctx, cx - 98 * s, cy - 106 * s, cx - 98 * s, P(PHO[0]).y - PR * s - 3, c.s5, 0.9);
  }
  return { x: P(PHO[0]).x, y: P(PHO[0]).y, snapped };
}

/** The chips the cut-away ends on: what the hydroxyl did, and what water did. */
export function drawCutVerdicts(ctx, c, age, y) {
  const a = popAt(age, CUT_S.snap - 0.1);
  if (a) pill(ctx, c, 'backbone cut', 250, y, { bg: c[ATTACK_KEY], size: 16, ...a });
  const b = popAt(age, CUT_S.water - 0.1);
  if (b) pill(ctx, c, 'water finishes', 430, y, { bg: c.water, size: 16, ...b });
}

// -- The dry season (the what-if) ----------------------------------------------------

/** Ajji's steel dabba, seen from above, with room for seeds inside. */
export function drawDabba(ctx, c, x, y, r) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.3);
  ellipse(ctx, x, y + 5, r, r * 0.9);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.9);
  ctx.fillStyle = steel;
  ctx.fill();
  ellipse(ctx, x, y + 3, r - 9, r * 0.9 - 9);
  ctx.fillStyle = darken(steel, 0.28);
  ctx.fill();
  ellipse(ctx, x, y + 1, r - 9, r * 0.9 - 9);
  ctx.fillStyle = mix(steel, c.bgDeep, 0.55);
  ctx.fill();
  ellipse(ctx, x, y + 4, r - 13, r * 0.9 - 13);
  ctx.fillStyle = mix(steel, c.bgDeep, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.9, r * 0.72, 0, Math.PI * 1.08, Math.PI * 1.72);
  ctx.strokeStyle = lighten(steel, 0.5);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** X eyes and a down-turned mouth, on a seed that will never sprout. */
export function drawDeadEyes(ctx, c, x, y, r) {
  ctx.save();
  ctx.strokeStyle = darken(c.bgDeep, 0.1);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * r * 0.45 - 3, y - 3);
    ctx.lineTo(x + s * r * 0.45 + 3, y + 3);
    ctx.moveTo(x + s * r * 0.45 + 3, y - 3);
    ctx.lineTo(x + s * r * 0.45 - 3, y + 3);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.62, r * 0.32, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

// -- Small text helpers used on the cards --------------------------------------------

/** A 2px rule inside a card, drawn as a stroke so it never becomes a panel. */
export function rule(ctx, c, x0, x1, y) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.strokeStyle = alpha(c.stroke, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** One line of text inside a card, always on the card and never on a chip. */
export function cardText(ctx, c, x, y, text, o = {}) {
  ctx.save();
  ctx.fillStyle = o.col ?? c.label;
  ctx.font = font(c, o.weight ?? 700, o.size ?? 15, o.display);
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}
