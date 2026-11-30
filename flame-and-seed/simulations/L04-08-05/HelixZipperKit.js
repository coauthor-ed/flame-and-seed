/**
 * HelixZipperKit - the shared model and drawing for the "big with big" lesson
 * (L04-08-05). Not a scene: no scene class is exported here.
 *
 * The one number the lesson is about. A and G are the big bases, T and C the
 * small ones, and a rung holds one big and one small. A big base reaches
 * R_BIG_NM in from its own backbone and a small one R_SMALL_NM, and the two
 * together are exactly half the gap between the backbones - so every correct
 * pair leaves the same width behind: the two nanometres in Franklin's
 * photograph. A wrong pair either cannot reach across (two small: the rails
 * pinch) or cannot both fit (two big: the rails bulge), and a wrong pair never
 * makes the Watson-Crick set of bonds - two for A-T, three for G-C - however
 * many bonds of its own it happens to form.
 *
 * The widths in here are the scene's own numbers. A real mispair changes a
 * pair by a few tenths of a nanometre, which is the order of what is drawn
 * here; the direction, and the reason, are the real thing.
 *
 * The base tokens, the four colours and the tick and cross marks are Chargaff's
 * (L04-08-03), so a base looks the same in every DNA scene of the course.
 */
import {
  rr, ellipse, pill, font, darken, lighten, mix, alpha, leader, drawShelf, drawWall,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { isBig, partnerOf, bondsOf, baseCol, drawBaseToken } from '../L04-08-03/ChargaffKit.js';

// -- The numbers -------------------------------------------------------------

/** How far a big base (A, G) reaches in from its own backbone, in nm. */
export const R_BIG_NM = 0.66;
/** The same for a small base (T, C). The two together are half the good width. */
export const R_SMALL_NM = 0.34;
/** Franklin's number: the rail-to-rail width every correct rung leaves. */
export const WIDTH_GOOD = 2.0;
export const WIDTH_BIG = 2.6;      // two big bases: too long, the rails bulge
export const WIDTH_SMALL = 1.4;    // two small bases: too short, the rails pinch
/** One turn of the helix every ten rungs, which is a 3.4 nm pitch. */
export const TURNRUNGS = 10;
export const TWIST = (Math.PI * 2) / TURNRUNGS;

/** The gentle heat: degrees C, and how fast the sim runs them up. */
export const HEAT_START = 40, HEAT_MAX = 96, HEAT_RATE = 17;
/** The temperature at which a rung of each kind lets go. A mispair holds nothing. */
export const OPEN_MIS = 46, OPEN_AT = 66, OPEN_GC = 82;

// -- Pairs ---------------------------------------------------------------------

/** How far in from the backbone a base of this letter reaches, in nm. */
export function reachNm(b) {
  return isBig(b) ? R_BIG_NM : R_SMALL_NM;
}
/** True for the only two pairs the molecule actually makes. */
export function isRightPair(top, bot) {
  return !!top && !!bot && partnerOf(top) === bot;
}
/** The two shapes a rung can be. */
export function pairShape(top, bot) {
  if (isRightPair(top, bot)) return 'right';
  if (!top || !bot) return 'empty';
  return isBig(top) && isBig(bot) ? 'big' : 'small';
}
/** How wide this pair leaves the helix, in nm. */
export function pairWidthNm(top, bot) {
  if (!top || !bot) return WIDTH_GOOD;
  return 2 * (reachNm(top) + reachNm(bot));
}
/** "2.0 nm" - the one readout the whole lesson turns on. */
export function widthLabel(top, bot) {
  return `${pairWidthNm(top, bot).toFixed(1)} nm`;
}
/**
 * Hydrogen bonds across this rung, counting only the Watson-Crick set the
 * lesson is about: 2 for A-T, 3 for G-C, and 0 for anything else. A mispair
 * does form bonds of its own - G.T and A.G wobble pairs form two, T.T, C.T,
 * C.C and A.A one - but never the Watson-Crick set, and those extra bonds are
 * not what holds a helix to its 2.0 nm. `isRightPair` stays the test for "this
 * is one of the two pairs the molecule makes".
 */
export function pairBonds(top, bot) {
  return isRightPair(top, bot) ? bondsOf(top) : 0;
}
/** The bond row a rung really carries, whatever the pair. */
const MISPAIR_BONDS = { 'GT': 2, 'TG': 2, 'AG': 2, 'GA': 2, 'TT': 1, 'CT': 1, 'TC': 1, 'CC': 1, 'AA': 1 };
/** True for the Watson-Crick set only - the bonds this lesson's rule is about. */
export function isWatsonCrick(top, bot) { return isRightPair(top, bot); }
/**
 * A chip for the bond row. `short` gives just the count, for a record card with
 * three narrow columns; the long form spells out which set, for a bench readout
 * with room to say it.
 */
export function bondLabel(top, bot, short = false) {
  if (isRightPair(top, bot)) return `${bondsOf(top)} bonds`;
  const n = MISPAIR_BONDS[[top, bot].sort().join('')] ?? 0;
  if (!n) return 'no bonds';
  return short ? `${n} bonds` : `${n} bonds, wrong set`;
}
/** Just the count: the record card's middle column is narrow. */
export function bondCount(top, bot) {
  if (isRightPair(top, bot)) return `${bondsOf(top)} bonds`;
  return `${MISPAIR_BONDS[[top, bot].sort().join('')] ?? 0} bonds`;
}
/** A short chip label for the shape of a rung. */
/** The long form of the same claim, for a readout with room to say it out. */
export function bondNote(top, bot) {
  if (isRightPair(top, bot)) return `${bondsOf(top)} Watson-Crick bonds`;
  const n = MISPAIR_BONDS[[top, bot].sort().join('')] ?? 0;
  return n ? `${n} bonds, not the Watson-Crick set` : 'no bonds at all';
}
export function shapeLabel(top, bot) {
  return { right: 'one big + one small', big: 'big with big', small: 'small with small' }[pairShape(top, bot)];
}
/** The pairs the learner can force. Both Watson-Crick pairs are on the bench:
 *  a rule with one of its two cases missing cannot be tested. */
export const FORCEABLE = ['A-G', 'A-A', 'G-G', 'C-T', 'T-T', 'C-C', 'A-T', 'G-C'];
/** A short human name for a forced pair, e.g. 'A - G'. */
export function pairText(pair) {
  return pair.split('-').join(' - ');
}
/** The shape tag under a pair, e.g. 'big with big'. */
export function pairTag(pair) {
  const [a, b] = pair.split('-');
  return shapeLabel(a, b);
}

// -- The helix -----------------------------------------------------------------

/**
 * A stretch of double helix with the pairs the learner forced into it, and the
 * gentle-heat run that opens it. The model owns the numbers; the scene owns
 * the layout and draws it.
 */
export class Helix {
  constructor(o = {}) { this.reset(o); }

  reset(o = {}) {
    this.n = o.n ?? 7;
    this.strand = o.strand ?? 'ATGCTAG';
    this.sel = o.sel ?? 3;
    /** rung index -> 'A-G': the pairs the sim's cheat is holding open. */
    this.forced = new Map();
    /** 0..1 per rung: how far that rung has come apart. */
    this.open = new Array(this.n).fill(0);
    this.heat = null;
    /** The running record the learner compares: what was forced, and what it read. */
    this.readings = [];
    if (o.pairs) for (const k of Object.keys(o.pairs)) this.forced.set(+k, o.pairs[k]);
    return this;
  }

  top(i) { const f = this.forced.get(i); return f ? f[0] : this.strand[i]; }
  bot(i) { const f = this.forced.get(i); return f ? f[1] : partnerOf(this.strand[i]); }
  /** The pair at a rung, written the way the control bar writes it: 'A-G'. */
  pairAt(i) {
    const f = this.forced.get(i);
    return f ? `${f[0]}-${f[1]}` : `${this.strand[i]}-${partnerOf(this.strand[i])}`;
  }
  right(i) { return isRightPair(this.top(i), this.bot(i)); }
  shape(i) { return pairShape(this.top(i), this.bot(i)); }
  widthNm(i) { return pairWidthNm(this.top(i), this.bot(i)); }
  bonds(i) { return pairBonds(this.top(i), this.bot(i)); }
  /** How many of this helix are not a real pair. */
  get misCount() {
    let k = 0;
    for (let i = 0; i < this.n; i++) if (!this.right(i)) k++;
    return k;
  }

  /**
   * Half the rail separation at rung i, in px: this rung's own pair, plus the
   * push of every mispair in the helix, spread over the rungs either side of
   * it, plus whatever the heat has already pulled open.
   */
  halfPx(i, g) {
    let px = reachNm(this.top(i)) * g.pxPerNm + reachNm(this.bot(i)) * g.pxPerNm;
    for (let j = 0; j < this.n; j++) {
      if (this.right(j)) continue;
      const push = (reachNm(this.top(j)) + reachNm(this.bot(j)) - WIDTH_GOOD / 2) * g.pxPerNm;
      px += push * Math.max(0, 1 - Math.abs(i - j) / 2.2);
    }
    return px + this.open[i] * 0.3 * g.pxPerNm;
  }

  /** Hold one pair open at one rung, the sim's cheat. */
  force(i, pair) {
    this.forced.set(i, pair.split('-'));
    this.open[i] = 0;
    this.heat = null;
    return this;
  }
  /** Let a rung go back to the pair the molecule would really make. */
  straighten(i) {
    this.forced.delete(i);
    this.open[i] = 0;
    this.heat = null;
    return this;
  }
  straightenAll() {
    this.forced.clear();
    this.open.fill(0);
    this.heat = null;
    return this;
  }

  /** Add one line to the running record. Keeps the last three. */
  note(left, mid, right) {
    this.readings.push({ left, mid, right });
    if (this.readings.length > 3) this.readings.shift();
    return this;
  }

  // -- the gentle heat ------------------------------------------------------------

  /** The temperature at which rung i lets go. A mispair holds nothing at all. */
  openTemp(i) {
    if (!this.right(i)) return OPEN_MIS;
    const t = this.top(i);
    return t === 'A' || t === 'T' ? OPEN_AT : OPEN_GC;
  }

  startHeat() {
    this.heat = { on: true, temp: HEAT_START, done: false, opened: [] };
    this.readings = [];
    this.open.fill(0);
    return this;
  }

  /**
   * Run the heat up. Returns 'heat' on the frame the run ends, so the scene
   * can log and celebrate once.
   */
  stepHeat(d) {
    const h = this.heat;
    if (!h || !h.on) return null;
    h.temp = Math.min(HEAT_MAX, h.temp + HEAT_RATE * d);
    for (let i = 0; i < this.n; i++) {
      const ot = this.openTemp(i);
      if (h.opened.indexOf(i) < 0 && h.temp >= ot) {
        h.opened.push(i);
        this.note(pairText(this.pairAt(i)), 'open', `${Math.round(ot)}\u00b0C`);
      }
      this.open[i] = Math.max(0, Math.min(1, (h.temp - ot) / 5));
    }
    if (h.temp >= HEAT_MAX && this.open.every((v) => v >= 1)) {
      h.on = false;
      h.done = true;
      return 'heat';
    }
    return null;
  }

  /** True when every rung that let go first was a mispair. */
  get misOpenedFirst() {
    const h = this.heat;
    if (!h || h.opened.length < 3) return false;
    for (let k = 0; k < 3; k++) if (this.right(h.opened[k])) return false;
    return true;
  }
  get heatOn() { return !!(this.heat && this.heat.on); }
  get heatDone() { return !!(this.heat && this.heat.done); }
  get tempC() { return this.heat ? Math.round(this.heat.temp) : HEAT_START; }
}

// -- Layout ---------------------------------------------------------------------

/**
 * Where a stretch of helix stands on the canvas. rBig is the radius a big base
 * is drawn at; the small one follows from the same two-thirds / one-third
 * split the model uses, and pxPerNm falls out of the two, so a correct pair
 * always spans exactly WIDTH_GOOD no matter how big the helix is drawn.
 */
export function helixGeo(o) {
  const rBig = o.rBig;
  const rSmall = rBig * (R_SMALL_NM / R_BIG_NM);
  return {
    n: o.n,
    dy: o.dy,
    x: o.x,
    yTop: o.yTop,
    rBig,
    rSmall,
    tilt: o.tilt ?? 8,
    drift: o.drift ?? 0,
    pxPerNm: (rBig + rSmall) / (WIDTH_GOOD / 2),
    yAt: (i) => o.yTop + i * o.dy,
    lastY: o.yTop + (o.n - 1) * o.dy,
  };
}

/** Token radius at this rung: a base is drawn as big or as small. */
export function rungR(h, g, i) {
  return isBig(h.top(i)) ? g.rBig : g.rSmall;
}

/** Everything a scene needs to put a chip or a leader on one rung. */
export function rungAt(h, g, i) {
  const th = i * TWIST + g.drift;
  const p = h.halfPx(i, g);
  const depL = -Math.sin(th);
  return {
    th, p,
    lx: g.x - p, rx: g.x + p,
    ly: g.yAt(i) + depL * g.tilt,
    ry: g.yAt(i) - depL * g.tilt,
    front: depL >= 0 ? 1 : -1,     // which backbone is nearest the viewer here
  };
}

/** The helix rail-to-rail width at a rung, in px, for a caliper or a bar. */
export function widthPx(h, g, i) {
  return h.halfPx(i, g) * 2;
}

// -- The helix --------------------------------------------------------------------

/** One backbone as a smooth path, three rungs at a time. */
function railPath(ctx, h, g, side) {
  const per = 5;
  ctx.beginPath();
  for (let k = 0; k <= (h.n - 1) * per; k++) {
    const f = k / per;
    const i = Math.min(h.n - 1, Math.floor(f));
    const j = Math.min(h.n - 1, i + 1);
    const u = f - i;
    const th = f * TWIST + g.drift;
    const p = h.halfPx(i, g) + (h.halfPx(j, g) - h.halfPx(i, g)) * u;
    const y = g.yAt(i) + (g.yAt(j) - g.yAt(i)) * u;
    const py = y + side * Math.sin(th) * g.tilt;
    if (k === 0) ctx.moveTo(g.x + side * p, py); else ctx.lineTo(g.x + side * p, py);
  }
}

/** The hydrogen bonds across one rung: n small warm dots, or none at all. */
function drawBonds(ctx, c, a, b, nb) {
  if (nb <= 0) return;
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;
  for (let k = 0; k < nb; k++) {
    const d = (k - (nb - 1) / 2) * 8;
    const px = mx - ux * d, py = my - uy * d;
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.warning, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
}

/** Two red stubs facing each other across a rung that cannot pair. */
function drawBrokenBonds(ctx, c, a, b) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  ctx.save();
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const x0 = mx + s * 8, x1 = mx + s * 21;
    ctx.beginPath();
    ctx.moveTo(x0, my);
    ctx.lineTo(x1, my);
    ctx.stroke();
  }
  ctx.restore();
}

/** A base as a plain two-tone disc: the same token with no letter on it. */
export function drawPlainBase(ctx, c, b, x, y, r) {
  const col = baseCol(c, b);
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.38, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

/** One base, a rung arm's length away from its backbone, opening as it lets go. */
function drawArm(ctx, c, h, g, i, side, o) {
  const r = rungAt(h, g, i);
  const b = side < 0 ? h.top(i) : h.bot(i);
  const isLeft = side < 0;
  const x0 = isLeft ? r.lx : r.rx;
  const y0 = isLeft ? r.ly : r.ry;
  const op = h.open[i];
  const rr0 = rungR(h, g, i) * (r.front === side ? 1 : 0.9);
  // the rung comes apart along its own line, and the base fades as it goes
  const dir = r.front === side ? 1 : -1;
  const push = op * 30 * (isLeft ? -1 : 1);
  const px = x0 + push;
  const py = y0 + op * 5 * (dir > 0 ? 1 : -1);
  ctx.save();
  if (op > 0) ctx.globalAlpha = Math.max(0.08, 1 - op * 0.95);
  if (r.front !== side) ctx.globalAlpha *= 0.72;
  if (o.plain) drawPlainBase(ctx, c, b, px, py, rr0);
  else drawBaseToken(ctx, c, b, px, py, rr0, o.t ?? 0, {});
  if (o.strainRing && !h.right(i)) {
    ctx.beginPath();
    ctx.arc(px, py, rr0 + 4, 0, Math.PI * 2);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
  return { x: px, y: py, r: rr0 };
}

/**
 * A stretch of double helix: two woven backbones, a token at each end of every
 * rung, the bonds between them, and the red strain glow behind a mispair.
 * o: { t, sel, strainRing, showBonds, plain }
 */
export function drawHelixStretch(ctx, c, h, g, o = {}) {
  const t = o.t ?? 0;
  const railCol = o.railCol ?? mix(c.labelMuted, c.glass, 0.45);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // strain first, so it glows from behind the rails
  for (let i = 0; i < h.n; i++) {
    if (h.right(i)) continue;
    const r = rungAt(h, g, i);
    ctx.beginPath();
    ctx.arc(g.x, g.yAt(i), r.p + 20, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.bad, 0.20 + 0.08 * Math.sin(t * 4 + i));
    ctx.fill();
  }

  // the two backbones: a dark cushion, the strand, and a highlight
  const railW = Math.max(6, g.rBig * 0.5);
  for (const pass of [0, 1, 2]) {
    for (const side of [-1, 1]) {
      railPath(ctx, h, g, side);
      if (pass === 0) {
        ctx.strokeStyle = darken(railCol, 0.5);
        ctx.lineWidth = railW + 5;
      } else if (pass === 1) {
        ctx.strokeStyle = side < 0 ? darken(railCol, 0.22) : railCol;
        ctx.lineWidth = railW;
      } else {
        ctx.strokeStyle = alpha(lighten(railCol, 0.6), 0.7);
        ctx.lineWidth = 2.5;
      }
      ctx.stroke();
    }
  }

  // rungs, back to front so the near base sits on top of its own bond
  for (let i = 0; i < h.n; i++) {
    const r = rungAt(h, g, i);
    const back = r.front === 1 ? -1 : 1;
    drawArm(ctx, c, h, g, i, back, { t, strainRing: o.strainRing, plain: o.plain });
    const a = { x: back < 0 ? r.lx : r.rx, y: back < 0 ? r.ly : r.ry };
    const b = { x: back < 0 ? r.rx : r.lx, y: back < 0 ? r.ry : r.ly };
    const op = h.open[i];
    if (op < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - op;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = h.right(i) ? mix(c.bgSurface, c.labelMuted, 0.6) : alpha(c.bad, 0.7);
      ctx.lineWidth = h.right(i) ? 4 : 3;
      if (!h.right(i)) ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.restore();
      if (o.showBonds !== false) {
        if (h.bonds(i) > 0) drawBonds(ctx, c, a, b, h.bonds(i));
        else drawBrokenBonds(ctx, c, a, b);
      }
    }
    drawArm(ctx, c, h, g, i, r.front, { t, strainRing: o.strainRing, plain: o.plain });
  }
  ctx.restore();
}

/** The caliper across one rung: a dashed span with a solid tick at each rail. */
export function drawCaliper(ctx, c, x, y, halfPx, col) {
  const a = halfPx + 18;
  ctx.save();
  ctx.strokeStyle = alpha(col, 0.9);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(x - a, y);
  ctx.lineTo(x + a, y);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const s of [-1, 1]) {
    rr(ctx, x + s * a - 2.5, y - 10, 5, 20, 2.5);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

/** A bracket round the rung the learner is reading. */
export function drawRungMark(ctx, c, h, g, i, col) {
  const r = rungAt(h, g, i);
  const rad = g.rBig + 11;
  ctx.save();
  ctx.strokeStyle = alpha(col, 0.85);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([4, 6]);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(r[s < 0 ? 'lx' : 'rx'], s < 0 ? r.ly : r.ry, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

// -- The close-up: the gap between the backbones -------------------------------------

/** One sugar or phosphate bead, with a cushion shade and a highlight. */
export function drawBead(ctx, c, x, y, r, col, round) {
  ctx.beginPath();
  if (round) ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  else rr(ctx, x - r, y + 3, r * 2, r * 2, r * 0.42);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  if (round) ctx.arc(x, y, r, 0, Math.PI * 2);
  else rr(ctx, x - r, y, r * 2, r * 2, r * 0.42);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.36, r * 0.34, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

/** A backbone drawn as its beads: sugar, phosphate, sugar, phosphate. */
export function drawBeadRail(ctx, c, x, y0, n, step, o = {}) {
  const r = o.r ?? 15;
  for (let k = 0; k < n; k++) {
    const y = y0 + k * step;
    const sugar = k % 2 === 0;
    drawBead(ctx, c, x, y, sugar ? r : r * 0.82, sugar ? c.glass : c.warning, sugar);
    if (k < n - 1) {
      ctx.beginPath();
      ctx.moveTo(x, y + r);
      ctx.lineTo(x, y + step - r);
      ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.6);
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }
}

/**
 * The close-up the explain scene is built on: two bead backbones a fixed gap
 * apart, one pair dropping in, and the caliper that measures the gap the pair
 * leaves. o: { cx, y0, n, step, beadR, top, bot, drop, t, strain, bonds }
 */
export function drawGapBench(ctx, c, o) {
  const pxPerNm = (o.beadR * 2) / (R_BIG_NM + R_SMALL_NM);
  const half = reachNm(o.top) * pxPerNm + reachNm(o.bot) * pxPerNm;
  const lx = o.cx - half, rx = o.cx + half;
  const strained = !isRightPair(o.top, o.bot);

  ctx.save();
  // the strain glow goes behind everything, as it does on the helix
  if (strained) {
    ctx.beginPath();
    ctx.arc(o.cx, o.y0, half + 26, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.bad, 0.16);
    ctx.fill();
  }
  // The pair hangs between two backbone beads, never on one: a base sits beside
  // its sugar, not on top of it. (It also keeps the letter's own plate the only
  // small shape round the letter, which the legibility check needs.)
  for (const bx of [lx, rx]) {
    drawBeadRail(ctx, c, bx, o.y0 - o.step, 1, o.step, { r: o.beadR });
    drawBeadRail(ctx, c, bx, o.y0 + o.step, o.n - 1, o.step, { r: o.beadR });
    ctx.beginPath();
    ctx.moveTo(bx, o.y0 - o.step + o.beadR);
    ctx.lineTo(bx, o.y0 + o.step - o.beadR);
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.6);
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  drawCaliper(ctx, c, o.cx, o.y0 + 30, half, strained ? c.bad : c.accent);

  // the pair, dropping in with a small bounce
  const u = Math.max(0, Math.min(1, o.drop ?? 1));
  const yPair = o.y0 - (1 - u) * 110;
  const rB = reachNm(o.top) * pxPerNm, rS = reachNm(o.bot) * pxPerNm;
  ctx.beginPath();
  ctx.moveTo(lx, yPair);
  ctx.lineTo(rx, yPair);
  ctx.strokeStyle = strained ? alpha(c.bad, 0.7) : mix(c.bgSurface, c.labelMuted, 0.6);
  ctx.lineWidth = strained ? 3 : 5;
  if (strained) ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  const nb = pairBonds(o.top, o.bot);
  if (nb > 0 && u > 0.7) {
    const a = Math.min(1, (u - 0.7) / 0.3);
    ctx.globalAlpha = a;
    drawBonds(ctx, c, { x: lx, y: yPair }, { x: rx, y: yPair }, nb);
    ctx.globalAlpha = 1;
  } else if (strained && u > 0.7) {
    drawBrokenBonds(ctx, c, { x: lx, y: yPair }, { x: rx, y: yPair });
  }
  drawBaseToken(ctx, c, o.top, lx, yPair, rB, o.t ?? 0, { ring: strained ? c.bad : null });
  drawBaseToken(ctx, c, o.bot, rx, yPair, rS, o.t ?? 0, { ring: strained ? c.bad : null });
  ctx.restore();
  return { lx, rx, half, pxPerNm };
}

// -- Readouts ------------------------------------------------------------------------

/** Three bond dots: the count this rung really makes, the rest as empty rings. */
export function drawBondDots(ctx, c, x, y, n) {
  const empty = n === 0 ? c.bad : c.labelMuted;
  for (let k = 0; k < 3; k++) {
    const px = x + k * 17;
    if (k < n) {
      ctx.beginPath();
      ctx.arc(px, y + 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.warning, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(px, y, 6, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(empty, 0.9);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

/**
 * A width readout for every rung at once: one bar per rung, the 2.0 nm line
 * across them, and the mispaired rungs in the strain colour. o: { x, y, w, hgt }
 */
export function drawWidthBars(ctx, c, h, g, o) {
  const n = h.n;
  const gap = 7;
  const bw = (o.w - gap * (n - 1)) / n;
  const maxNm = 2.9;
  const base = o.y + o.hgt;
  const yOf = (nm) => base - (nm / maxNm) * o.hgt;
  const slot = (o.w - gap * (n - 1)) / n;
  const barW = Math.min(30, slot);

  for (let i = 0; i < n; i++) {
    const nm = h.widthNm(i);
    const x = o.x + i * (slot + gap) + (slot - barW) / 2;
    const top = yOf(nm);
    const strained = !h.right(i);
    const col = strained ? c.bad : c.good;
    rr(ctx, x, top + 3, barW, base - top, 5);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, x, top, barW, base - top, 5);
    ctx.fillStyle = strained ? mix(c.bad, c.bgSurface, 0.12) : mix(c.good, c.bgSurface, 0.18);
    ctx.fill();
    if (h.sel === i) {
      ctx.beginPath();
      ctx.arc(x + barW / 2, top - 9, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = c.accent;
      ctx.fill();
    }
  }
  // the constant width, over the bars, so it reads as a line across them
  ctx.save();
  ctx.strokeStyle = c.good;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(o.x - 8, yOf(WIDTH_GOOD));
  ctx.lineTo(o.x + o.w + 8, yOf(WIDTH_GOOD));
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = alpha(c.bgDeep, 0.35);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(o.x - 8, base + 1);
  ctx.lineTo(o.x + o.w + 8, base + 1);
  ctx.stroke();
  ctx.restore();
}

/** A thermometer for the gentle heat. frac 0..1, and the number beside it. */
export function drawThermo(ctx, c, o) {
  const w = o.w, hgt = o.hgt;
  const tubeY = o.y + 9;
  rr(ctx, o.x, tubeY, w, hgt - 9, (hgt - 9) / 2);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  const inner = w - 8;
  const fillW = inner * Math.max(0, Math.min(1, o.frac));
  if (fillW > 2) {
    rr(ctx, o.x + 4, tubeY + 4, fillW, hgt - 17, (hgt - 17) / 2);
    ctx.fillStyle = mix(c.flame, c.warning, 0.35);
    ctx.fill();
  }
  for (let k = 1; k <= 3; k++) {
    const px = o.x + 4 + (inner * k) / 4;
    ctx.beginPath();
    ctx.moveTo(px, tubeY + hgt - 20);
    ctx.lineTo(px, tubeY + hgt - 13);
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** The running record: a card with a title and up to four ruled lines. */
export function drawRecordCard(ctx, c, o) {
  rr(ctx, o.x, o.y + 4, o.w, o.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, o.x, o.y, o.w, o.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const lines = o.lines || [];
  for (let k = 0; k < lines.length; k++) {
    const y = o.y + 58 + k * 26;
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(o.x + 16, y + 12);
    ctx.lineTo(o.x + o.w - 16, y + 12);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = lines[k].col || c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(lines[k].left, o.x + 18, y);
    ctx.fillStyle = lines[k].midCol || c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'center';
    ctx.fillText(lines[k].mid, o.x + o.w * 0.52, y);
    ctx.textAlign = 'right';
    ctx.fillText(lines[k].right, o.x + o.w - 18, y);
  }
}

// -- The pair tray -------------------------------------------------------------------

export const TRAY_W = 76, TRAY_H = 88, TRAY_GAP = 8;

/** Where each pair card sits in the tray, for drawing and for hit-testing. */
export function trayLayout(o) {
  const n = o.pairs.length;
  const total = TRAY_W * n + TRAY_GAP * (n - 1);
  const x0 = o.x + (o.w - total) / 2;
  return o.pairs.map((pair, k) => ({ pair, x: x0 + k * (TRAY_W + TRAY_GAP), y: o.y, w: TRAY_W, h: TRAY_H }));
}

/** A card the learner taps to force that pair at the rung they picked. */
export function drawPairTray(ctx, c, rects, chosen, t) {
  for (const r of rects) {
    const on = r.pair === chosen;
    const [a, b] = r.pair.split('-');
    rr(ctx, r.x, r.y + 4, r.w, r.h, 10);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = on ? mix(c.raised, c.accent, 0.28) : c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = on ? c.accent : alpha(c.stroke, 0.8);
    ctx.lineWidth = on ? 3 : 2;
    ctx.stroke();
    // the two bases just touch, because on a correct pair they do
    const rA = reachNm(a) * 30, rB = reachNm(b) * 30;
    const off = (rA + rB) / 2;
    const midY = r.y + 34;
    drawBaseToken(ctx, c, a, r.x + r.w / 2 - off, midY, rA, t, {});
    drawBaseToken(ctx, c, b, r.x + r.w / 2 + off, midY, rB, t, {});
    ctx.fillStyle = on ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pairText(r.pair), r.x + r.w / 2, r.y + r.h - 22);
  }
}

// -- The bench this lesson stands on ----------------------------------------------------

/**
 * The backdrop for every scene in this folder: the warm wall, a big soft helix
 * printed on it (this is a lesson about a helix, so one is on the wall), and
 * the wooden bench the apparatus stands on.
 */
export function drawDNABackdrop(ctx, c, t) {
  drawWall(ctx, c);
  // the wall's own helix, very faint, so the background is never a bare void
  ctx.save();
  ctx.lineCap = 'round';
  for (const side of [0, 1]) {
    for (let k = 0; k <= 60; k++) {
      const f = k / 60;
      const y = 60 + f * 380;
      const th = f * Math.PI * 3.4 + t * 0.2 + side * Math.PI;
      const px = 545 + Math.sin(th) * 74;
      if (k === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
    }
    ctx.strokeStyle = alpha(side === 0 ? c.s1 : c.s4, 0.055);
    ctx.lineWidth = 15;
    ctx.stroke();
  }
  ctx.restore();
  for (let k = 1; k <= 7; k++) {
    const f = k / 8;
    const y = 60 + f * 380;
    const th = f * Math.PI * 3.4 + t * 0.2;
    ctx.beginPath();
    ctx.moveTo(545 - Math.sin(th) * 74, y);
    ctx.lineTo(545 + Math.sin(th) * 74, y);
    ctx.strokeStyle = alpha(c.labelMuted, 0.07);
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  drawShelf(ctx, c, 16, 664, 480);
}

