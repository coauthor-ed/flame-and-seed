/**
 * SugarBankKit - the withdraw side of the sugar bank, for L05-05-03
 * ("The sugar bank: withdraw"). One model of a branched glycogen granule, the
 * two enzymes that empty it, and the drawings all three scenes in this folder
 * share, so the observe run, the explain replay and the what-if are plainly
 * the same world.
 *
 * Not a scene: no class here extends StoryScene, so the check runner sees
 * through it. Colours are the theme's only (c.broth is the course's glucose
 * colour, the same one WaterKit's hexokinase uses) plus mix/lighten/darken.
 *
 * The model, and where each number comes from:
 *   s02 names the readouts: blood sugar, glycogen stored, free ends, coins, and
 *   draws a safe band. The slide gives the band: "the real band is about 4 to 8
 *   in the units doctors use", so BAND_LO 4 and BAND_HI 8 are the slide's own.
 *   s02 names the two tools - an end-clipper and a fork-clearer - and says the
 *   clipper "works while there are many ends", so the clip rate is proportional
 *   to the number of live ends. That is the whole lesson, so it is a real
 *   number here, not a decoration.
 *   s03 gives the rule: "only down to four beads from a fork" (STALL 4), and
 *   the fork-clearer "moves the last three beads of a stub onto a neighbouring
 *   chain, then cuts the fourth off" (MOVE_BEADS 3, and the fourth leaves as
 *   free glucose by hydrolysis, with no phosphate on it).
 *   s03 also says phosphorylase "splits the link with a phosphate", so what the
 *   end-clipper pays out is glucose-1-phosphate: pre-tagged, coin-free. The
 *   fork-clearer's fourth bead is free glucose instead, and is drawn in the
 *   other colour, because that is the whole point of the difference.
 *   s03 says the enzyme is throttled by the cell's coin level: "plenty of ATP,
 *   and it slows; spent coins piling up, and it runs". So the clip interval
 *   lengthens with the coin bar, from CLIP_S (coins gone) to CLIP_S /
 *   PLENTY_FACTOR (coins full).
 *
 * The store is a granule, not a cell: yesterday's lesson (L05-05-02) built the
 * deposit, this one only empties it, so nothing here can add a branch.
 *
 * A single long unbranched chain is the same model with one arm and no forks,
 * which is exactly what the what-if needs: ARMS 1, one working end, and the
 * core bead it can never reach left on screen at the end.
 */
import {
  mix, lighten, darken, alpha, rr, stadium, ellipse, font, pill, popAt, leader, outBack,
} from '../shared/StoryKit.js';
import { drawBead, drawLinks, drawKid } from '../L04-04-03/BeadLinkerKit.js';
import { drawBench, drawPanel, drawTick, drawCross, drawMeter } from '../L04-04-04/BeadLinkerKit.js';

export { drawBead, drawLinks, drawKid, drawBench, drawPanel, drawTick, drawCross, drawMeter, pill, popAt, leader, outBack };

// -- glyphs: code points, so every file here stays plain ASCII ----------------
export const ARROW_R = String.fromCharCode(0x2192);
export const TIMES = String.fromCharCode(0x00d7);
export const TICK = String.fromCharCode(0x2713);
export const CROSS_G = String.fromCharCode(0x2717);
export const UP = String.fromCharCode(0x2191);
export const DOWN = String.fromCharCode(0x2193);

// -- the numbers ---------------------------------------------------------------

/** A full granule: ten arms of nine beads on a ten-bead core, 100 beads. */
export const ARMS = 10;
export const ARM_LEN = 9;
export const CORE_LEN = 10;
export const N_BEADS = CORE_LEN + ARMS * ARM_LEN;   // 100, the figure the Lens uses

/** s03: phosphorylase stalls four beads short of a fork. */
export const STALL = 4;
/** s03: the transferase moves the last three beads of the stub across. */
export const MOVE_BEADS = 3;

/** s02's own band, in the units doctors use. */
export const BAND_LO = 4;
export const BAND_HI = 8;
export const BAND_MID = 6;

/** Seconds per bead at one live end, with the coins all spent. */
export const CLIP_S = 0.34;
/** ...and with the coins full, where s03 says it slows. */
export const PLENTY_FACTOR = 2.8;
/** Seconds per bead deposited. Yesterday's lesson charged a coin per bead. */
export const DEPOSIT_S = 0.10;
/** One ATP per bead deposited, and none per bead withdrawn. */
export const COINS_PER_BEAD = 1;
/** How fast the coins themselves drain, so the bar is not a flat line. */
export const COIN_DRAIN_S = 9.0;
/** Seconds the fork-clearer takes over one stalled stub. */
export const CLEAR_S = 0.85;
/** Seconds a freed bead takes to land where it is going. */
export const FLY_S = 0.45;

/**
 * Blood sugar in mmol/L, the units the slide's band is drawn in. The numbers,
 * and where each one comes from:
 *   one bead in the store is worth 0.05 mmol/L, so a full hundred-bead store is
 *   worth 5.0 - the whole store is what stands between the band and empty;
 *   a meal takes the reading to 8.6, a little over the top of the slide's 4 to
 *   8, and the deposit walks it back to DEPOSIT_TO 7.9: fourteen beads banked a
 *   meal. Two meals bank twenty-eight, so a store the learner set at breakfast
 *   reaches the match larger than it started, which is why the last beat's dial
 *   is a breakfast store and not a match store;
 *   the match takes MATCH_PULL a second out for MATCH_S 3.0 s, which is 5.7 -
 *   a hundred and fourteen beads, more than the whole granule holds. The
 *   end-clipper is what puts it back, and it can only give what the arms have
 *   left above the four-bead stall: fifty beads from a full granule, twelve
 *   from one the learner set a third full.
 *   Walked at 1/60 s, the match ends at 2.8 from a third-full store, 3.5 from
 *   half, and 4.5 from seven parts in ten, against the band's floor of 4. So
 *   six parts in ten at breakfast is where the day starts being safe, which is
 *   where the mark on the store bar is drawn: the two dial settings under it
 *   end the match below the band, the one over it holds. That is the tension
 *   in the last beat, and it is the lesson's own point: the branches are the
 *   buffer, and a buffer has to be big before it is asked for.
 *
 * The mark is a floor on the breakfast store, NOT the match's demand as a share
 * of the granule. The match draws more than the whole store, so no fraction of
 * the granule answers it on its own; what has to be big enough is the store,
 * because the store is what decides how much of that draw the clipper returns.
 */
export const MMOL_PER_BEAD = 0.05;
export const GLUCOSE_START = 5.0;
export const MEAL_PEAK = 8.6;
export const DEPOSIT_TO = 7.9;
export const MATCH_PULL = 1.9;
export const MATCH_S = 3.0;
/** Seconds the meal's glucose takes to arrive through the gut. */
export const RISE_S = 1.2;
/** The store the match needs at breakfast before the band survives it. */
export const MATCH_NEED = 0.6;
/** The reading below which the band is visibly broken. */
export const GLUCOSE_LOW = 3.6;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** The day the observe scene runs, in the order the slide lists it. */
export const DAY = [
  { key: 'breakfast', label: 'breakfast', at: '08:00', peak: MEAL_PEAK, need: 0 },
  { key: 'lunch', label: 'lunch', at: '13:00', peak: MEAL_PEAK, need: 0 },
  { key: 'match', label: 'the match', at: '17:00', peak: 0, need: MATCH_NEED },
  { key: 'dinner', label: 'dinner', at: '20:00', peak: 8.1, need: 0 },
];
/** How long that day takes on screen: two meals, the match, a light one. */
export const DAY_S = 9.7;

// -- the granule layout --------------------------------------------------------

/**
 * Where arm i's beads sit. The list has n + 1 points: point 0 is the fork, on
 * the core bead, and bead j of the arm (j = 0 nearest the fork) is point j + 1.
 * So shortening the arm visibly pulls the free end back towards the fork, and
 * a full arm has its tip at point n. Ten arms radiate from a core ring; a single
 * arm (the what-if's unbranched chain) is folded into rows so a hundred beads
 * still fit, and the fold is drawn as one continuous rope, so it reads as one
 * chain with one end.
 */
function armPoints(box, i, n, arms, r) {
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  if (arms === 1) return foldRow(box, n + 1, r, cx, cy);
  const coreR = Math.min(box.w, box.h) * 0.115;
  const reach = Math.min(box.w, box.h) / 2 - coreR - r * 2.9;
  const a0 = (i / arms) * Math.PI * 2 - Math.PI / 2;
  const step = reach / n;
  // a small alternating bend, kept well under half the gap between arms so the
  // fan stays open: two arms whose paths crossed would read as one knot
  const bend = (i % 2 === 0 ? 1 : -1) * 0.16;
  const out = [];
  for (let j = 0; j <= n; j++) {
    const a = a0 + bend * (j / n);
    const d = coreR + step * j;
    out.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, a });
  }
  return out;
}

/** One long chain, folded boustrophedon: rows of `per` beads, snaking. */
function foldRow(box, n, r, cx, cy) {
  const per = Math.max(8, Math.min(24, Math.floor(box.w / (r * 2.9))));
  const rows = Math.ceil(n / per);
  const sx = (box.w - r * 4) / (per - 1);
  const sy = rows > 1 ? Math.min(r * 3.2, (box.h - r * 4) / (rows - 1)) : 0;
  const out = [];
  for (let j = 0; j < n; j++) {
    const row = Math.floor(j / per);
    const k = j % per;
    const col = row % 2 === 0 ? k : per - 1 - k;
    out.push({ x: cx - (box.w - r * 4) / 2 + col * sx, y: cy - ((rows - 1) * sy) / 2 + row * sy, a: 0 });
  }
  return out;
}

/** Ten distinguishable fills out of the eight series keys. */
export function armCol(c, i) {
  const base = c[`s${(i % 8) + 1}`];
  return i < 8 ? base : lighten(base, 0.3);
}

// -- the model -----------------------------------------------------------------

/**
 * A glycogen granule being emptied.
 *   arms / armLen / coreLen   10 x 9 on 10, or 1 x 100 on 1 for the what-if
 *   advance(d, { deposit, withdraw, clear })
 * The granule starts full unless `fill` says otherwise (0..1 of N_BEADS).
 */
export class Bank {
  constructor(box, o = {}) {
    this.box = box;
    this.arms = o.arms ?? ARMS;
    this.armLen = o.armLen ?? ARM_LEN;
    this.coreLen = o.coreLen ?? CORE_LEN;
    this.r = o.r ?? (this.arms === 1 ? 4.4 : 5.4);
    this.full = this.coreLen + this.arms * this.armLen;
    this.fill = o.fill ?? 1;
    this.t = 0;
    this.coins = o.coins ?? 4;
    this.coinsMax = o.coinsMax ?? 16;
    this.glucose = o.glucose ?? GLUCOSE_START;
    this.pts = [];
    this.arms_ = [];
    this.build();
    this.setFill(this.fill);
  }

  /** Recompute the geometry. Called on construction and whenever arms change. */
  build() {
    const cx = this.box.x + this.box.w / 2, cy = this.box.y + this.box.h / 2;
    this.pts = [];
    for (let i = 0; i < this.arms; i++) {
      this.pts.push(armPoints(this.box, i, this.armLen, this.arms, this.r));
    }
    // the core: one fork bead per arm, on one ring, so arm i's fork is core i
    const coreR = this.arms === 1 ? 0 : Math.min(this.box.w, this.box.h) * 0.115;
    this.core = [];
    for (let i = 0; i < this.coreLen; i++) {
      const a = (i / this.coreLen) * Math.PI * 2 - Math.PI / 2;
      this.core.push({ x: cx + Math.cos(a) * coreR, y: cy + Math.sin(a) * coreR, a });
    }
    // One arm means no fork anywhere, so the clipper has no four-bead limit:
    // that is the whole difference the what-if turns the dial on.
    this.forked = this.arms > 1;
    if (this.arms === 1) this.core[0] = { x: this.pts[0][0].x, y: this.pts[0][0].y, a: 0 };
    this.arms_ = this.pts.map((p, i) => ({
      i, pts: p, len: this.armLen, fork: this.core[i % this.core.length],
      clearT: -1, fly: [], mood: 'happy', ph: i * 0.7, acc: -i * 0.055,
    }));
  }

  /**
   * Fill the granule to `frac` of N_BEADS, round robin, so a part-full granule
   * shows every arm a bit shorter rather than half the arms bare - which is
   * what a store three parts full actually looks like, and keeps the number of
   * free ends honest.
   */
  setFill(frac) {
    const want = Math.round(clamp01(frac) * this.full);
    const left = Math.max(0, want - this.coreLen);
    this.arms_.forEach((a) => { a.len = 0; });
    for (let k = 0; k < left; k++) this.arms_[k % this.arms_.length].len++;
    for (const a of this.arms_) a.len = Math.min(a.len, this.armLen);
    for (const a of this.arms_) {
      a.clearT = -1;
      a.fly = [];
      a.mood = 'happy';
      a.acc = -a.i * 0.055;
    }
    this.depAcc = 0;
  }

  get total() { return this.coreLen + this.arms_.reduce((n, a) => n + a.len, 0); }
  /** How far an arm can be clipped: four beads short of a fork, or to nothing. */
  get limit() { return this.forked ? STALL : 0; }
  /** The non-reducing ends: an arm with any beads on it has one. */
  get freeEnds() { return this.arms_.reduce((n, a) => n + (a.len > 0 ? 1 : 0), 0); }
  /** The ends phosphorylase can actually work, i.e. not clipped back to a fork. */
  get liveEnds() { return this.arms_.reduce((n, a) => n + (a.len > this.limit ? 1 : 0), 0); }
  /** Arms sitting at a fork with nothing more to give. */
  get stalls() { return this.arms_.reduce((n, a) => n + (a.len > 0 && a.len <= this.limit ? 1 : 0), 0); }
  /** Beads per second, with the coin bar's throttle folded in. */
  get throttle() { return clamp01(this.coins / this.coinsMax) * (PLENTY_FACTOR - 1) + 1; }
  get rate() { return this.liveEnds / (CLIP_S * this.throttle); }
  get done() { return this.arms_.every((a) => a.len === 0); }
  get frac() { return this.total / this.full; }
  /** True when the granule can give no more without the fork-clearer. */
  get stuck() { return this.liveEnds === 0 && !this.done; }

  /** One bead's worth of blood sugar, signed. */
  _toBlood(n) {
    this.glucose = Math.max(0.2, Math.min(20, this.glucose + n * MMOL_PER_BEAD));
  }

  /**
   * Advance the granule. `deposit` fills arms from their free ends (a coin
   * each), `withdraw` clips a bead off every live end, and `clear` sends the
   * fork-clearer after one stalled stub at a time. Beads in the store and beads
   * in the blood are one number: whatever the total gained or lost, the blood
   * moves the other way, so the two books always add up. Returns the names of
   * the things that happened this frame, so a scene can log them once.
   */
  advance(d, o = {}) {
    this.t += d;
    const before = this.total;
    const ev = [];
    for (const a of this.arms_) {
      if (a.fly.length) {
        for (const f of a.fly) f.u = Math.min(1, f.u + d / FLY_S);
        a.fly = a.fly.filter((f) => f.u < 1);
      }
      if (a.clearT >= 0) a.clearT = Math.min(CLEAR_S, a.clearT + d);
    }
    // coins drain on their own, so "spent coins piling up" is something that happens
    this.coins = Math.max(0, this.coins - (d * this.coinsMax) / COIN_DRAIN_S);

    if (o.deposit) {
      this.depAcc = (this.depAcc ?? 0) + d / DEPOSIT_S;
      let n = Math.floor(this.depAcc);
      this.depAcc -= n;
      while (n > 0) {
        // the shortest arm with room, so the granule grows evenly
        let a = null;
        for (const x of this.arms_) if (x.len < this.armLen && (!a || x.len < a.len)) a = x;
        if (!a) break;
        a.len++;
        a.mood = 'happy';
        n--;
        this.coins = Math.max(0, this.coins - COINS_PER_BEAD);
        ev.push('deposit');
      }
    }

    if (o.withdraw) {
      const per = d / (CLIP_S * this.throttle);
      for (const a of this.arms_) {
        if (a.len <= this.limit) continue;
        a.acc += per;
        while (a.acc >= 1 && a.len > this.limit) { a.acc -= 1; a.len--; ev.push('clip'); }
        a.mood = a.len <= this.limit ? 'oops' : 'happy';
      }
    }

    if (o.clear) {
      // one stub at a time: the transferase is still handing the three beads
      // over while the next one waits
      const waiting = this.arms_.some((x) => x.clearT >= 0 && x.clearT < CLEAR_S);
      const a = waiting ? null : this.arms_.find((x) => x.clearT < 0 && x.len > 0 && x.len <= this.limit);
      const to = a ? this._neighbour(a) : null;
      if (a && to) {
        a.clearT = 0;
        // the last three beads of the stub move across to a neighbouring chain,
        // and the fourth - the one on the fork bond - leaves by hydrolysis, as
        // free glucose with nothing on it
        const moved = [];
        for (let k = 0; k < MOVE_BEADS && a.len > 1; k++) {
          const p = a.pts[a.len];
          a.len--;
          moved.push(p);
        }
        moved.forEach((p, k) => to.fly.push({ fx: p.x, fy: p.y, u: -k * 0.09 }));
        to.len = Math.min(this.armLen, to.len + moved.length);
        to.mood = 'happy';
        const last = a.pts[a.len];
        a.fly.push({ fx: last.x, fy: last.y, u: 0, out: true, tx: o.sink?.x ?? last.x, ty: o.sink?.y ?? last.y });
        a.len--;
        a.mood = 'oops';
        ev.push('clear');
        ev.push('free');
      }
    }

    const delta = this.total - before;
    if (delta) this._toBlood(-delta);
    return ev;
  }

  /**
   * The nearest chain with beads on it AND room for the three, wrapping round
   * the granule. The transferase has nowhere to put a bead on a chain that is
   * already full, which is why a granule down to its last arm simply stops.
   */
  _neighbour(a) {
    const half = Math.floor(this.arms / 2);
    for (let k = 1; k <= half; k++) {
      for (const s of [1, -1]) {
        const j = (a.i + s * k + this.arms) % this.arms;
        const b = this.arms_[j];
        if (b.len > 0 && b.len < this.armLen) return b;
      }
    }
    return null;
  }

  /** Free ends, live ends and stalls, for a chip row. */
  tally() {
    return { free: this.freeEnds, live: this.liveEnds, stalls: this.stalls, beads: this.total, rate: this.rate };
  }
}

// -- the enzymes ----------------------------------------------------------------

/**
 * The end-clipper: glycogen phosphorylase, drawn as a two-lobed enzyme with a
 * notch that a chain end drops into. It is the one that pays out pre-tagged
 * beads, so the bead it holds wears the phosphate.
 * o: { fits, working, t }
 */
export function drawClipper(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.s4;
  const R = 19 * s;                         // about 38 px across at s = 1
  const bob = o.working ? 1.4 + 1.4 * Math.sin(t * 3.4) : 0;
  const open = 0.5;
  const lobe = (g, r) => {
    g.beginPath();
    g.arc(0, 0, r, -Math.PI / 2 + open, -Math.PI / 2 - open + Math.PI * 2);
    g.closePath();
  };
  ctx.save();
  ctx.translate(x, y + bob);
  lobe(ctx, R * 1.15);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  lobe(ctx, R);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -R * 0.4, R * 0.36, R * 0.3, R * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ellipse(ctx, 0, -R * 0.46, R * 0.32, R * 0.1, 0);
  ctx.fillStyle = lighten(col, 0.42);
  ctx.fill();
  for (const sgn of [-1, 1]) {             // the lips of the cleft the end drops into
    const a = -Math.PI / 2 + sgn * open;
    ellipse(ctx, Math.cos(a) * R * 0.94, Math.sin(a) * R * 0.94, R * 0.18, R * 0.13, a);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
  }
  const ex = R * 0.32, ey = R * 0.52;
  for (const sgn of [-1, 1]) {
    if (o.fits === false) {
      ctx.beginPath();
      ctx.moveTo(sgn * ex - R * 0.14, ey - R * 0.08);
      ctx.lineTo(sgn * ex + R * 0.12, ey + R * 0.11);
      ctx.moveTo(sgn * ex + R * 0.14, ey - R * 0.08);
      ctx.lineTo(sgn * ex - R * 0.12, ey + R * 0.11);
      ctx.strokeStyle = darken(col, 0.75);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, sgn * ex, ey, R * 0.13, R * 0.16);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, sgn * ex + R * 0.04, ey + R * 0.05, R * 0.065, R * 0.075);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (o.fits === false) ctx.arc(0, ey + R * 0.38, R * 0.2, Math.PI, 0);
  else ctx.arc(0, ey + R * 0.3, R * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.75);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.fits !== false) {
    for (const sgn of [-1, 1]) {
      ellipse(ctx, sgn * R * 0.6, ey + R * 0.2, R * 0.16, R * 0.1);
      ctx.fillStyle = alpha(lighten(c.s4, 0.05), 0.4);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * The fork-clearer: drawn as the two-armed enzyme it is - a transferase hand
 * that carries three beads over to a neighbour, and a small hydrolase jaw that
 * takes the fourth off the fork. The two-lobed top and the jaw are what tell
 * the learner this one does two jobs, which is the point s03 makes.
 */
export function drawClearer(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.s3;
  const R = 19 * s;
  const bob = o.working ? 1.2 + 1.2 * Math.sin(t * 2.6 + 1) : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  // the hydrolase jaw, low and to the right: this is the part that frees the
  // fourth bead by ordinary hydrolysis
  ctx.beginPath();
  ctx.ellipse(R * 0.55, R * 0.55, R * 0.42, R * 0.3, 0.35, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(R * 0.55, R * 0.48, R * 0.37, R * 0.26, 0.35, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(R * 0.78, R * 0.22); ctx.lineTo(R * 1.06, R * 0.06);
  ctx.moveTo(R * 0.84, R * 0.66); ctx.lineTo(R * 1.12, R * 0.64);
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the transferase: a body with a three-finger hand, which is the part that
  // carries the stub over to a neighbouring chain
  ctx.beginPath();
  ctx.arc(-R * 0.2, 0, R * 0.92, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-R * 0.2, -R * 0.06, R * 0.82, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -R * 0.5, -R * 0.38, R * 0.3, R * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.2);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.moveTo(R * 0.3, -R * 0.34 + k * R * 0.3);
    ctx.lineTo(R * 0.66, -R * 0.44 + k * R * 0.3);
    ctx.stroke();
  }
  for (const sgn of [-1, 1]) {
    ellipse(ctx, -R * 0.2 + sgn * R * 0.3, -R * 0.06, R * 0.13, R * 0.16);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, -R * 0.2 + sgn * R * 0.33, -R * 0.02, R * 0.065, R * 0.075);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(-R * 0.2, R * 0.26, R * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.75);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/**
 * The synthase from yesterday, back for the deposit half. Same notch, and a
 * bead arriving at its hand - a coin is dropped in with it.
 */
export function drawSynthase(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.s1;
  const R = 19 * s;
  const bob = o.working ? 1.4 + 1.4 * Math.sin(t * 3) : 0;
  const open = 0.55;
  const lobe = (g, r) => {
    g.beginPath();
    g.arc(0, 0, r, Math.PI / 2 - open, Math.PI * 1.5 + open);
    g.closePath();
  };
  ctx.save();
  ctx.translate(x, y + bob);
  lobe(ctx, R * 1.15);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  lobe(ctx, R);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -R * 0.4, -R * 0.36, R * 0.3, R * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    const a = Math.PI / 2 + sgn * open;
    ellipse(ctx, Math.cos(a) * R * 0.94, Math.sin(a) * R * 0.94, R * 0.18, R * 0.13, a);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
  }
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * R * 0.3, -R * 0.5, R * 0.13, R * 0.16);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, sgn * R * 0.3 + R * 0.04, -R * 0.46, R * 0.065, R * 0.075);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, -R * 0.18, R * 0.22, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.strokeStyle = darken(col, 0.75);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

// -- the granule, drawn ---------------------------------------------------------

function hexPath(ctx, x, y, r, ox = 0, oy = 0) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r + ox, py = y + Math.sin(a) * r + oy;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/**
 * A free end, in the arm's own colour instead of the glucose yellow, so ten of
 * them are countable at a glance - which is the thing this lesson is about.
 * Same hexagon the rest of the chain is made of, just bigger and brighter.
 */
export function drawEndBead(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.translate(x, y);
  hexPath(ctx, 0, 0, r + 2, 2, 3);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  hexPath(ctx, 0, 0, r);
  ctx.fillStyle = col;
  ctx.fill();
  hexPath(ctx, 0, 0, r * 0.56);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
  ellipse(ctx, -r * 0.32, -r * 0.4, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.restore();
}

/**
 * The whole granule: core ring, one rope per arm, the beads, and a face on
 * every free end, because "many ends" is the thing the slide is about and it
 * has to be countable at a glance. o: { working, t, freeCol }
 */
export function drawBank(ctx, c, bank, t, o = {}) {
  const r = bank.r;
  const showFace = o.faces !== false;
  // the ropes first, so a dense granule reads as one mass of chain
  ctx.save();
  ctx.strokeStyle = darken(c.broth, 0.42);
  ctx.lineWidth = r * 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const a of bank.arms_) {
    const n = a.len + 1;
    for (let j = 0; j < n; j++) {
      const p = a.pts[j];
      if (j === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();
  ctx.restore();
  // links
  for (const a of bank.arms_) {
    const pts = a.pts.slice(0, a.len + 1);
    if (pts.length < 2) continue;
    drawLinks(ctx, c, pts, 0, r * 0.8, () => 1, { detail: false, col: mix(c.broth, c.accent, 0.3) });
  }
  // the core: one small blob the ten arms come off, so the granule reads as a
  // hub with branches and not as ten separate worms
  if (bank.arms > 1) {
    const cx = bank.core[0].x, cy = bank.core[0].y;
    const cr = Math.min(bank.box.w, bank.box.h) * 0.115 * 0.72;
    ctx.beginPath();
    ctx.arc(cx + 2, cy + 3, cr, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s1, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.s1, c.broth, 0.45);
    ctx.fill();
    ellipse(ctx, cx - cr * 0.34, cy - cr * 0.4, cr * 0.34, cr * 0.2, -0.5);
    ctx.fillStyle = lighten(c.s1, 0.45);
    ctx.fill();
  }
  // beads, core first so the arms sit on top of the forks
  for (let i = 0; i < bank.core.length; i++) {
    const p = bank.core[i];
    const hasArm = bank.arms_[i] && bank.arms_[i].len > 0;
    drawBead(ctx, c, p.x, p.y, r, { rot: 0, detail: false, dim: 0 });
    if (hasArm) {                                   // the fork: a collar round the core bead
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.accent, 0.8);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  for (const a of bank.arms_) {
    const stalled = a.len > 0 && a.len <= bank.limit;
    const col = armCol(c, a.i);
    for (let j = 0; j < a.len; j++) {
      const p = a.pts[j + 1];
      const tip = j === a.len - 1;
      if (tip && showFace) {
        const rr2 = r * (stalled ? 1.5 : 1.72);
        drawEndBead(ctx, c, p.x, p.y, rr2, stalled ? mix(col, c.bad, 0.45) : col);
        drawEndFace(ctx, c, p.x, p.y, rr2, stalled ? mix(col, c.bad, 0.45) : col, stalled ? 'oops' : a.mood, t, a.ph);
        if (stalled) drawCross(ctx, p.x, p.y + r * 3, 5, c.bad);
      } else {
        drawBead(ctx, c, p.x, p.y, r, { rot: 0, detail: false, dim: stalled ? 0.4 : 0, face: false });
      }
    }
    // the fork-clearer's three beads in flight, and the one it frees
    for (const f of a.fly) {
      const u = Math.max(0, f.u);
      const to = f.out ? { x: f.tx, y: f.ty } : a.pts[Math.min(a.len, a.pts.length - 1)];
      const x = f.fx + (to.x - f.fx) * u, y = f.fy + (to.y - f.fy) * u;
      const pop = f.u < 0 ? 1 : outBack(Math.min(1, u * 1.15));
      const rr2 = r * (f.out ? 1.25 : 1) * Math.max(0.2, pop);
      const yy = y - Math.sin(u * Math.PI) * 24;
      // the bead the fork-clearer frees is free glucose: it comes off by
      // hydrolysis, so it carries no phosphate, and it is a different colour
      drawBead(ctx, c, x, yy, rr2, { rot: 0, detail: false, dim: f.out ? 0.45 : 0 });
      if (f.out) {
        ctx.beginPath();
        ctx.arc(x, yy, rr2 * 1.7, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.s6, 0.9 * (1 - u));
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }
}

/** A face on a free end: eyes, a mouth, and a squint when it has stalled. */
export function drawEndFace(ctx, c, x, y, r, col, mood, t, ph = 0) {
  const ink = darken(col, 0.7);
  const blink = Math.sin(t * 1.4 + ph) > 0.96 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    if (mood === 'oops') {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.32 - r * 0.15, y - r * 0.04);
      ctx.lineTo(x + s * r * 0.32 + r * 0.15, y - r * 0.04);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * r * 0.32, y - r * 0.06, r * 0.19, r * 0.23 * blink);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, x + s * r * 0.32, y - r * 0.04, r * 0.11, r * 0.14 * blink);
      ctx.fillStyle = darken(c.bgDeep, 0.1);
      ctx.fill();
      ellipse(ctx, x + s * r * 0.32 - r * 0.05, y - r * 0.11, r * 0.045, r * 0.05);
      ctx.fillStyle = c.label;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'oops') ctx.arc(x, y + r * 0.46, r * 0.2, Math.PI, 0);
  else ctx.arc(x, y + r * 0.3, r * 0.3, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.58, y + r * 0.3, r * 0.17, r * 0.1);
    ctx.fillStyle = alpha(lighten(c.s4, 0.05), 0.4);
    ctx.fill();
  }
}

// -- the readouts ---------------------------------------------------------------

/**
 * The band gauge: a strip with the slide's own 4 to 8 drawn on it, and a
 * marker for the reading. The band is a drawn band, not a sentence.
 */
export function drawBand(ctx, c, o) {
  const { x, y, w, h } = o.box;
  rr(ctx, x, y, w, h, 7);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
  ctx.fill();
  const lo = (BAND_LO - 2) / 8, hi = (BAND_HI - 2) / 8;
  const bx = x + lo * w, bw = (hi - lo) * w;
  rr(ctx, bx, y, bw, h, 5);
  ctx.fillStyle = mix(c.bgSurface, c.good, 0.34);
  ctx.fill();
  for (const v of [BAND_LO, BAND_MID, BAND_HI]) {
    const tx = x + ((v - 2) / 8) * w;
    ctx.beginPath();
    ctx.moveTo(tx, y - 5);
    ctx.lineTo(tx, y + h + 5);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const u = Math.max(0, Math.min(1, (o.value - 2) / 8));
  const mx = x + u * w;
  ctx.beginPath();
  ctx.moveTo(mx, y - 9); ctx.lineTo(mx - 7, y - 20); ctx.lineTo(mx + 7, y - 20);
  ctx.closePath();
  ctx.fillStyle = o.inBand ? c.good : c.bad;
  ctx.fill();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 13);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${BAND_LO}`, x - 4, y + h / 2 + 8);
  ctx.textAlign = 'right';
  ctx.fillText(`${BAND_HI}`, x + w + 4, y + h / 2 + 8);
  return mx;
}

/** The coin bar: spent coins pile up on the right, and the bar throttles. */
export function drawCoinBar(ctx, c, o) {
  const { x, y, w, h } = o.box;
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('coins', x, y + h / 2);
  const bx = x + 44, bw = w - 44;
  rr(ctx, bx, y + 3, bw, h, h / 2);
  ctx.fillStyle = darken(mix(c.bgDeep, c.bgSurface, 0.5), 0.4);
  ctx.fill();
  const f = Math.max(0, Math.min(1, o.frac));
  if (f > 0.01) {
    stadium(ctx, bx, y, Math.max(h, bw * f), h);
    ctx.fillStyle = mix(c.bgSurface, f > 0.6 ? c.warning : c.s2, 0.55);
    ctx.fill();
  }
  return { f };
}

/** The store bar: how full the granule is, and the ends that are still live. */
export function drawStoreBar(ctx, c, o) {
  const { x, y, w, h } = o.box;
  rr(ctx, x, y, w, h, 6);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
  ctx.fill();
  const f = Math.max(0, Math.min(1, o.frac));
  if (f > 0.005) {
    rr(ctx, x, y, w * f, h, 6);
    ctx.fillStyle = mix(c.bgSurface, c.broth, 0.6);
    ctx.fill();
    rr(ctx, x + 3, y + 3, Math.max(0, w * f - 6), 3, 1.5);
    ctx.fillStyle = alpha(lighten(c.broth, 0.5), 0.6);
    ctx.fill();
  }
  if (o.need != null) {
    const nx = x + o.need * w;
    ctx.beginPath();
    ctx.moveTo(nx, y - 6); ctx.lineTo(nx, y + h + 6);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  return f;
}

/** A phosphate tag: what the end-clipper puts on a bead it pays out. */
export function drawPhosphate(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x + r * 0.75, y - r * 0.75, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s5, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.75, y - r * 0.8, r * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = c.s5;
  ctx.fill();
  ctx.fillStyle = darken(c.s5, 0.6);
  ctx.font = font(c, 800, Math.max(9, Math.round(r * 0.95)));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', x + r * 0.75, y - r * 0.78);
}

/** A shed coin, drawn as the course's coin (a flat disc with a rim). */
export function drawCoin(ctx, c, x, y, r, col) {
  const c2 = col ?? c.s2;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c2, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c2;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = darken(c2, 0.3);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = lighten(c2, 0.55);
  ctx.fill();
}

/** A shed bead flying to the blood, and the drop it lands in. */
export class BeadStream {
  constructor() { this.parts = []; }
  spawn(x, y, tx, ty, col) {
    if (this.parts.length > 60) return;
    this.parts.push({ x, y, sx: x, sy: y, tx, ty, col, u: 0, ph: Math.random() });
  }
  advance(d) {
    for (const p of this.parts) p.u += d / (0.5 + p.ph * 0.25);
    this.parts = this.parts.filter((p) => p.u < 1);
  }
  get busy() { return this.parts.length > 0; }
  draw(ctx, c, r) {
    for (const p of this.parts) {
      const u = Math.max(0, p.u);
      const x = p.sx + (p.tx - p.sx) * u, y = p.sy + (p.ty - p.sy) * u - Math.sin(u * Math.PI) * 30;
      drawBead(ctx, c, x, y, r * Math.max(0.3, 1 - u * 0.35), { rot: 0, detail: false });
    }
  }
}

/** The blood drop the freed beads land in: a bag that fills as the store empties. */
export function drawBloodDrop(ctx, c, x, y, s, frac, t) {
  const col = c.s6;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -s * 34);
  ctx.bezierCurveTo(s * 20, -s * 6, s * 24, s * 16, 0, s * 22);
  ctx.bezierCurveTo(-s * 24, s * 16, -s * 20, -s * 6, 0, -s * 34);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.save();
  ctx.translate(1.5, 2.5);
  ctx.beginPath();
  ctx.moveTo(0, -s * 34);
  ctx.bezierCurveTo(s * 20, -s * 6, s * 24, s * 16, 0, s * 22);
  ctx.bezierCurveTo(-s * 24, s * 16, -s * 20, -s * 6, 0, -s * 34);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.clip();
  const top = s * 22 - 2 * s * 26 * Math.max(0, Math.min(1, frac));
  ctx.fillStyle = mix(c.bgSurface, col, 0.45);
  ctx.fillRect(-s * 26, top, s * 52, s * 30);
  ctx.restore();
  ellipse(ctx, -s * 6, -s * 6, s * 4, s * 7, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.restore();
}

// -- the clock ------------------------------------------------------------------

/** A day strip: breakfast, lunch, the match, dinner, with the clock on it. */
export const DAY_X = [110, 262, 418, 570];
export const DAY_Y = 406;

export function drawDayStrip(ctx, c, t, o = {}) {
  const u = Math.max(0, Math.min(1, o.u ?? 0));
  const active = o.active ?? -1;
  ctx.beginPath();
  ctx.moveTo(DAY_X[0], DAY_Y);
  ctx.lineTo(DAY_X[DAY_X.length - 1], DAY_Y);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  const px = DAY_X[0] + (DAY_X[DAY_X.length - 1] - DAY_X[0]) * u;
  if (u > 0.001) {
    ctx.beginPath();
    ctx.moveTo(DAY_X[0], DAY_Y);
    ctx.lineTo(px, DAY_Y);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  DAY.forEach((ev, i) => {
    const on = i <= active;
    ctx.beginPath();
    ctx.arc(DAY_X[i], DAY_Y, on ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = on ? c.accent : mix(c.bgSurface, c.labelMuted, 0.5);
    ctx.fill();
    if (i === active) {
      ctx.beginPath();
      ctx.arc(DAY_X[i], DAY_Y, 12, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.accent, 0.6);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
  return px;
}
