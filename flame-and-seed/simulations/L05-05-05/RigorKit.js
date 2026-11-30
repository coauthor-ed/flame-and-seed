/**
 * RigorKit - the two sabotages of L05-05-05, drawn as two panels.
 *
 *   1. The sugar bank. One store of 60 glucose beads (1 bead = 1 glucose unit) that
 *      can be BRANCHED (a tree: 200 free ends in a real granule, 21 of them drawn)
 *      or left UNBRANCHED (a single coil: ONE free end - a linear alpha-glucan has a
 *      non-reducing end that phosphorylase can work from and a reducing end, capped
 *      by glycogenin, that it cannot). The same 60 beads either way, so only the
 *      shape changes and only the payout rate changes. Each free end releases one
 *      glucose unit every TAU seconds, so the bank's capacity is ends / TAU:
 *      100 glucose/s branched, 0.5 glucose/s flat - exactly a two-hundredth, the
 *      number the slide claims. A sprint burns DEMAND = 12 glucose/s, out of the
 *      muscle's own RESERVE first, and the bank tops it up. Branched: the bank
 *      covers the whole 5 s sprint and lands empty. Flat: the bank pays a
 *      twenty-fourth of what is burned, so the reserve is gone in 1.9 s - four
 *      strides - and the runner stops with the bank still essentially full.
 *
 *   2. The myosin fibre. 120 heads (of the thousand the Lens names) on five actin
 *      tracks, each head running the cycle from L05-05-04: hold (bound, waiting for
 *      a coin) -> bind (coin in, it lets go) -> cock (split, strained) -> grab
 *      (touch the track further along) -> pull (phosphate out: the snap that drags
 *      the track) -> hold. The coin line is a finite till of TILL coins at one coin
 *      per head per cycle, so a contraction ends by itself and the scene can come to
 *      rest. Cut the supply, or empty the till, and every head finishes its step and
 *      stops in `hold`, still bound, with no coin to open its hand: the force falls
 *      to nothing and the fibre locks. A hand can push on it. It does not move.
 *      `cutSupply()` records that the supply was stopped on purpose (`cut`), so the
 *      scenes can hold back the labels that state the conclusion until the learner
 *      has actually pulled the lever; a till that empties on its own says only
 *      that the coins ran out.
 *
 * Reuses the shared look (StoryKit via HillKit): coins, cards, log rows, energy bars,
 * the pressing hand, and Kabir's head from CastKit. Not a scene: no class export.
 */
import {
  rr, ellipse, pill, font, alpha, mix, darken, lighten,
  mulberry32, drawCoin, drawRunLog, drawEnergyBars, drawHand,
} from '../shared/HillKit.js';
import { drawKabir } from '../shared/CastKit.js';

// -- The numbers (this scene's own) ------------------------------------------------------

export const SPRINT = {
  BEADS: 60,            // glucose units in the bank; one bead is one unit
  ENDS_BRANCHED: 200,   // free ends in a branched granule
  ENDS_FLAT: 1,         // usable ends in an unbranched chain: one, not two
  TAU: 2.0,             // s per glucose unit released at each free end
  DEMAND: 12,           // glucose/s a sprint burns
  RESERVE: 22,          // glucose units the muscle carries itself (2.0 s of sprint)
  FULL_S: 5.0,          // a whole sprint, seconds
  STRIDE_S: 0.5,        // one stride, seconds
  RATE: 0.2,            // track fraction covered per second at a flat sprint (5 s fills it)
  BEAD_R: 7,            // drawn bead radius
  FLY_S: 0.85,          // s for a paid bead to reach the runner
};

/** Capacity of a bank with `ends` free ends, in glucose per second. */
export function capacityOf(ends) {
  return ends / SPRINT.TAU;
}

/** How many times faster a branched bank pays than an unbranched one. */
export const PAYS_MORE = SPRINT.ENDS_BRANCHED / SPRINT.ENDS_FLAT;

/** The chip a bank wears: '200 free ends' or '1 free end'. */
export function endsLabel(ends) {
  return `${ends} free end${ends === 1 ? '' : 's'}`;
}

// -- The two shapes of the same 60 beads -------------------------------------------------

const SPACING = 13;
const RAD = (deg) => (deg * Math.PI) / 180;

function armFrom(beads, x0, y0, a, n, markTip) {
  const ids = [];
  for (let k = 1; k <= n; k++) {
    beads.push({ x: x0 + Math.cos(a) * SPACING * k, y: y0 + Math.sin(a) * SPACING * k, tip: false });
    ids.push(beads.length - 1);
  }
  if (markTip) beads[ids[ids.length - 1]].tip = true;
  return ids;
}

function at(beads, id) { return beads[id]; }

/**
 * The branched tree: a two-bead core, ten primary limbs, six secondaries and five
 * tertiaries - 60 beads with 21 free ends drawn. Real glycogen granules have
 * hundreds, which the Lens card says out loud.
 */
export const TREE = (() => {
  const beads = [];
  for (const y of [-7, 7]) beads.push({ x: 0, y, tip: false });
  const primary = [];
  for (let i = 0; i < 10; i++) primary.push(i * 36 + 9);
  const prims = primary.map((d) => armFrom(beads, 0, 0, RAD(d), 3, true));
  for (let i = 0; i < 6; i++) {
    const a = RAD(primary[i]);
    const bx = Math.cos(a) * SPACING * 2, by = Math.sin(a) * SPACING * 2;
    armFrom(beads, bx, by, a + RAD(38), 3, true);
  }
  for (let i = 0; i < 5; i++) {
    const a = RAD(primary[i]) + RAD(38);
    const bx = Math.cos(RAD(primary[i])) * SPACING * 2 + Math.cos(a) * SPACING * 2;
    const by = Math.sin(RAD(primary[i])) * SPACING * 2 + Math.sin(a) * SPACING * 2;
    armFrom(beads, bx, by, a + RAD(44), 2, true);
  }
  void prims;
  const ends = beads.map((b, i) => (b.tip ? i : -1)).filter((i) => i >= 0);
  // Sugar leaves round the doors, so the whole tree goes, not one limb first.
  const release = [];
  const seen = new Set();
  for (let round = 0; release.length < beads.length; round++) {
    for (const e of ends) for (const id of [e - round, e + round]) {
      if (id >= 0 && id < beads.length && !seen.has(id)) { seen.add(id); release.push(id); }
    }
  }
  return { beads, ends, release, r: Math.max(...beads.map((b) => Math.hypot(b.x, b.y))) + SPRINT.BEAD_R + 2 };
})();

/**
 * The unbranched chain: one rope of 60 beads wound into four turns. Only the far
 * end is a door - a linear alpha-glucan has one non-reducing end for phosphorylase
 * and a reducing end that glycogenin caps - so only that tip is marked, and the
 * beads leave the rope from that end alone.
 */
export const COIL = (() => {
  const beads = [];
  const turns = 4, per = SPRINT.BEADS / turns;
  const tip = SPRINT.BEADS - 1;
  for (let i = 0; i < SPRINT.BEADS; i++) {
    const turn = Math.floor(i / per);
    const k = (i % per) / per;
    const a = turn * RAD(340) + k * RAD(340);
    const r = 14 + turn * 11;
    beads.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, tip: i === tip });
  }
  const release = [];
  for (let k = 0; k < SPRINT.BEADS; k++) release.push(tip - k);
  return { beads, ends: [tip], release, r: 47 + SPRINT.BEAD_R + 4 };
})();

/** A glucose bead, in the look of WaterKit's drawGlucose but small enough to mass. */
export function bead(ctx, c, x, y, col, r = SPRINT.BEAD_R, glow = 0) {
  const hex = () => {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(1.5, 2);
  hex();
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ctx.restore();
  hex();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.28, y - r * 0.3, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(col, 0.7), 0.8);
  ctx.fill();
  if (glow > 0) {
    ctx.beginPath();
    ctx.arc(x, y, r + 3 + glow * 2, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.warning, 0.45 * glow);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

// -- Panel 1: the bank and the sprint ---------------------------------------------------------

/** One attempt at a sprint against a bank. `ends` picks the shape. */
export class Sprint {
  constructor(ends = SPRINT.ENDS_FLAT) {
    this.ends = ends;
    this.shape = ends >= 10 ? TREE : COIL;
    this.reset();
  }

  get branched() { return this.ends >= 10; }
  /** What the bank can pay out, in glucose per second. */
  get capacity() { return capacityOf(this.ends); }
  /** Glucose units still in the bank: one per bead that has not left. */
  get store() { return SPRINT.BEADS - this.spent; }

  reset() {
    this.t = 0;
    this.running = false;
    this.done = false;
    this.spent = 0;                 // glucose units already paid out
    this.fuel = SPRINT.RESERVE;     // glucose units the muscle is carrying
    this.acc = 0;                   // fractional glucose units owed to the beads
    this.alive = this.shape.beads.map(() => 1);
    this.fly = [];                  // paid beads on their way to the runner
    this.speed = 0;                 // 0 standing .. 1 flat out
    this.x = 0;                     // 0..1 along the track
    this.strideT = 0;
    this.sprintS = 0;               // filled in when the attempt ends
  }

  run() { this.reset(); this.running = true; }

  /** One bead leaves the bank and flies to the runner. */
  _release(target) {
    const id = this.shape.release[this.spent];
    if (id == null) return;
    this.spent += 1;
    this.alive[id] = 0;
    const b = at(this.shape.beads, id);
    this.fly.push({ x: b.x, y: b.y, tx: target.x, ty: target.y, u: 0 });
  }

  step(d, target) {
    if (this.running) {
      this.t += d;
      const want = SPRINT.DEMAND * d;                                  // what the sprint asks for
      const supply = Math.min(Math.min(this.capacity, SPRINT.DEMAND) * d, this.store);
      this.fuel = Math.max(0, Math.min(SPRINT.RESERVE, this.fuel + supply - want));
      this.acc += supply;
      while (this.acc >= 1 && this.store > 0) { this.acc -= 1; this._release(target); }
      this.speed = Math.min(1, this.speed + d * 2.4);
      this.x = Math.min(1, this.x + this.speed * SPRINT.RATE * d);
      if (this.fuel <= 0 || this.t >= SPRINT.FULL_S) {
        this.done = true;
        this.running = false;
        this.sprintS = this.t;
      }
    }
    for (const b of this.fly) b.u = Math.min(1, b.u + d / SPRINT.FLY_S);
    this.fly = this.fly.filter((b) => b.u < 1);
    if (this.done && this.speed > 0) {
      // He slows to a walk and then stands: nothing keeps moving for ever.
      this.speed = Math.max(0, this.speed - d * 1.3);
      this.x = Math.min(1, this.x + this.speed * SPRINT.RATE * 0.4 * d);
      this.strideT += d;
    }
  }

  get busy() { return this.running || this.fly.length > 0 || this.speed > 0; }
  /** Strides the sprint lasted: flat, a few; branched, a full sprint. */
  get strides() { return Math.round(this.sprintS / SPRINT.STRIDE_S); }
}

// -- Panel 2: the myosin fibre ------------------------------------------------------------------

/** One head's cycle at the sim's slow-down. `pull` is the only step that adds force. */
export const CYCLE = [
  { ph: 'hold', s: 0.35, bound: true },
  { ph: 'bind', s: 0.20, bound: false },
  { ph: 'cock', s: 0.30, bound: false },
  { ph: 'grab', s: 0.15, bound: true },
  { ph: 'pull', s: 0.20, bound: true },
];
export const CYCLE_S = CYCLE.reduce((a, p) => a + p.s, 0);
const PULL_S = CYCLE.find((p) => p.ph === 'pull').s;
const NEXT = {};
CYCLE.forEach((p, i) => { NEXT[p.ph] = CYCLE[(i + 1) % CYCLE.length].ph; });

export const MUSCLE = {
  HEADS: 120,          // drawn, of the thousand the Lens names
  ROWS: 5,
  TILL: 480,           // coins in the supply: one per head per cycle, so 4.8 s of
                       // contraction. It is also the beat's clock - while the coins
                       // flow the scene is busy - so it is sized to end the beat.
  FALL_S: 1.6,         // s for the force meter to fall once the supply stops
  TRACK_STEP: 7,       // px the fibre is dragged per pull
  HEAD_R: 8,
};

/** A field of heads on actin tracks. Cut the supply, or empty the till, and they lock. */
export class Fibre {
  constructor(rows = MUSCLE.ROWS, per = Math.round(MUSCLE.HEADS / MUSCLE.ROWS)) {
    this.rows = rows;
    this.per = per;
    this.heads = [];
    this.reset();
  }

  reset() {
    const rnd = mulberry32(90210);
    this.heads = [];
    for (let r = 0; r < this.rows; r++) {
      for (let i = 0; i < this.per; i++) {
        this.heads.push({
          row: r, slot: i, ph: 'hold', pt: rnd() * 0.35,
          rate: 0.78 + 0.44 * rnd(),   // heads do not step in lockstep
          waiting: true,
        });
      }
    }
    this.t = 0;
    this.supply = true;
    this.cut = false;         // the supply was stopped on purpose, not by the till
    this.till = MUSCLE.TILL;
    this.track = 0;          // px the fibre has been dragged (wrapped, so it settles)
    this.force = 0;          // 0..1, eased
    this.pullK = 0;          // heads mid-pull, averaged, for the meter
    this.coinT = 0;          // s until the next coin leaves the hopper
    this.coins = [];         // coins in flight from the hopper
    this.push = 0;           // 0..1, the hand pressing
    this.pushKind = 'none';  // 'slack' | 'locked'
  }

  /** Coins the heads spend per second. */
  get burn() { return this.heads.length / CYCLE_S; }
  get flowing() { return this.supply && this.till > 0; }
  /** Heads bound to the track with no coin to release them. */
  get stuck() { return this.heads.filter((h) => h.ph === 'hold' && h.waiting).length; }

  cutSupply() { this.supply = false; this.cut = true; }

  /**
   * The hand presses. With coins still coming the fibre lets go - the heads slow and
   * the force falls, and it picks up again when the hand comes off. With the supply
   * cut nothing happens at all, because letting go is what a coin pays for.
   */
  relax() {
    this.push = 1;
    const moving = this.heads.some((h) => h.ph !== 'hold');
    this.pushKind = moving ? 'slack' : 'locked';
  }

  step(d) {
    this.t += d;
    this.push = Math.max(0, this.push - d / 1.1);
    if (this.push === 0) this.pushKind = 'none';
    const flowing = this.flowing;
    if (flowing) this.till = Math.max(0, this.till - this.burn * d);
    if (this.till === 0) this.supply = false;

    const pressed = this.push > 0.05;   // the hand is on the fibre
    let pulling = 0;
    for (const h of this.heads) {
      if (h.ph === 'hold' && !flowing) { h.waiting = true; continue; }  // bound, no coin: stuck
      h.waiting = false;
      h.pt += d * h.rate * (pressed ? 0.16 : 1);
      const dur = CYCLE.find((p) => p.ph === h.ph).s / h.rate;
      if (h.pt >= dur) { h.pt -= dur; h.ph = NEXT[h.ph]; }
      if (h.ph === 'pull' && !pressed) pulling += 1;
    }
    // The meter reads the field, not one frame of it: heads pulling, averaged. With
    // the line cut it is zero at once, so nothing keeps easing after the fibre locks.
    if (flowing) this.pullK += (pulling - this.pullK) * Math.min(1, d * 3);
    else this.pullK = 0;
    // Heads pulling hand the fibre along: one drag step per pull, at the rate the
    // pulling heads arrive. Wrapped, so the offset always comes to rest.
    if (pulling > 0) this.track = (this.track + (MUSCLE.TRACK_STEP * this.heads.length * d) / CYCLE_S) % (this.per * MUSCLE.TRACK_STEP);
    const maxPull = this.heads.length * (PULL_S / CYCLE_S);
    const target = flowing ? Math.min(1, this.pullK / Math.max(1, maxPull)) : 0;
    const k = target > this.force ? 9 : 9 / MUSCLE.FALL_S;
    this.force += (target - this.force) * Math.min(1, d * k);
    if (Math.abs(target - this.force) < 0.005) this.force = target;

    this.coinT += flowing ? d : 0;
    while (flowing && this.coinT > 1 / 7) { this.coinT -= 1 / 7; this.coins.push({ u: 0 }); }
    if (!flowing) this.coinT = 0;
    for (const c of this.coins) c.u = Math.min(1, c.u + d / 0.7);
    this.coins = this.coins.filter((c) => c.u < 1);
  }

  get busy() {
    if (this.push > 0 || this.coins.length > 0) return true;
    if (this.flowing) return true;
    return this.force > 0.005 || this.stuck < this.heads.length;
  }
}

// -- Drawing: the bank panel ----------------------------------------------------------------------

/** Kabir mid-stride; s = 1 is about 100 px tall and the feet land on the track line. */
export function drawRunner(ctx, c, x, y, s, phase, mood, t) {
  const hipY = y - 38 * s;
  ctx.save();
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const a = phase + (side < 0 ? 0 : Math.PI);
    const kx = x + Math.cos(a) * 14 * s, ky = hipY + 20 * s + Math.sin(a) * 5 * s;
    const fx = kx + Math.cos(a - 0.9) * 18 * s, fy = y - Math.max(0, Math.sin(a)) * 10 * s;
    ctx.strokeStyle = darken(c.s5, 0.28);
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(x, hipY);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
  }
  rr(ctx, x - 10 * s, y - 44 * s, 20 * s, 28 * s, 8 * s);
  ctx.fillStyle = darken(c.s5, 0.3);
  ctx.fill();
  rr(ctx, x - 10 * s, y - 47 * s, 20 * s, 28 * s, 8 * s);
  ctx.fillStyle = c.s5;
  ctx.fill();
  for (const side of [-1, 1]) {
    const a = phase + (side < 0 ? Math.PI : 0);
    ctx.strokeStyle = darken(c.s5, 0.08);
    ctx.lineWidth = 5.5 * s;
    ctx.beginPath();
    ctx.moveTo(x, y - 40 * s);
    ctx.lineTo(x + Math.cos(a) * 15 * s, y - 40 * s + Math.sin(a) * 8 * s + 7 * s);
    ctx.stroke();
  }
  ctx.restore();
  drawKabir(ctx, c, x, y - 47 * s, s * 0.6, mood, t);
}

/** The bank: the tree or the coil, centred on (cx, cy) and scaled to fit `rad`. */
export function drawBank(ctx, c, sprint, cx, cy, rad, t) {
  const shape = sprint.shape;
  const k = rad / shape.r;
  const r = SPRINT.BEAD_R * Math.max(0.72, k);
  for (let i = 0; i < shape.beads.length; i++) {
    const b = shape.beads[i];
    const x = cx + b.x * k, y = cy + b.y * k;
    if (!sprint.alive[i]) {
      // A bead the bank has already paid out: an empty socket, so the shape the
      // bank had is still there to read after it empties.
      ctx.beginPath();
      for (let h = 0; h < 6; h++) {
        const a = (h / 6) * Math.PI * 2;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (h) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = mix(c.bgSurface, c.broth, 0.45);   // opaque, so it reads in both themes
      ctx.lineWidth = 2;
      ctx.stroke();
      continue;
    }
    const isEnd = shape.ends.includes(i);
    bead(ctx, c, x, y, isEnd ? lighten(c.broth, 0.16) : c.broth, r,
      isEnd && sprint.running ? 0.5 + 0.5 * Math.sin(t * 6) : 0);
  }
}

/** Beads the bank has paid, on their way to the runner. */
export function drawFly(ctx, c, sprint, cx, cy, rad, t) {
  const k = rad / sprint.shape.r;
  for (const b of sprint.fly) {
    const e = b.u * b.u * (3 - 2 * b.u);
    const x = cx + b.x * k + (b.tx - cx - b.x * k) * e;
    const y = cy + b.y * k + (b.ty - cy - b.y * k) * e - Math.sin(b.u * Math.PI) * 16;
    bead(ctx, c, x, y, c.broth, SPRINT.BEAD_R * 0.85, 0.35 + 0.3 * Math.sin(t * 9));
  }
}

/** What the bank can pay, and what the sprint burns. */
export function drawRateBars(ctx, c, x, y, w, sprint) {
  return drawEnergyBars(ctx, c, x, y, w, [
    { label: 'can pay', value: sprint.capacity, col: c.s2, text: `${sprint.capacity}/s` },
    { label: 'sprint needs', value: SPRINT.DEMAND, col: c.s1, text: `${SPRINT.DEMAND}/s` },
  ], SPRINT.ENDS_BRANCHED / SPRINT.TAU, { title: 'sugar out', labelW: 112 });
}

/** The bank level, as a slim bar: no number that changes while it falls. */
export function drawStoreBar(ctx, c, x, y, w, sprint, label = 'in the bank') {
  if (label) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y - 13);
  }
  rr(ctx, x + 3, y + 4, w, 16, 8);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, 16, 8);
  ctx.fillStyle = c.raised;
  ctx.fill();
  const k = sprint.store / SPRINT.BEADS;
  if (k > 0.01) {
    rr(ctx, x, y, Math.max(10, w * k), 16, 8);
    ctx.fillStyle = c.broth;
    ctx.fill();
  }
  return 16;
}

// -- Drawing: the muscle panel --------------------------------------------------------------------

/** One myosin head on its track, in the shape its cycle step gives it. */
export function drawHead(ctx, c, h, x, trackY, r, rigor) {
  const off = { hold: 0, bind: -3, cock: 10, grab: 12, pull: -9 }[h.ph] ?? 0;
  const rot = { hold: 0.12, bind: 0.36, cock: 0.54, grab: 0.46, pull: -0.36 }[h.ph] ?? 0;
  const bound = CYCLE.find((p) => p.ph === h.ph).bound;
  const stuck = h.ph === 'hold' && rigor;
  const col = stuck ? c.bad : c.meat;
  const hx = x + off;
  const hy = trackY - r - 4 + (bound ? 0 : -4);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.arc(0, 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.34, -r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.85);
  ctx.fill();
  ctx.fillStyle = darken(col, 0.8);
  if (stuck) {
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.08); ctx.lineTo(-r * 0.12, -r * 0.08);
    ctx.moveTo(r * 0.12, -r * 0.08); ctx.lineTo(r * 0.55, -r * 0.08);
    ctx.stroke();
  } else {
    for (const s of [-1, 1]) {
      ellipse(ctx, s * r * 0.3, -r * 0.06, r * 0.16, r * 0.21);
      ctx.fill();
    }
  }
  ctx.restore();
  if (bound) {
    // The clasp on the track, or the gap where the head let go.
    ctx.strokeStyle = stuck ? c.bad : c.warning;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx, trackY - 3, r * 0.5, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();
  } else {
    // Released: a small chevron over the gap, so "not holding" reads at a glance.
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 5, hy - r - 9);
    ctx.lineTo(hx, hy - r - 4);
    ctx.lineTo(hx + 5, hy - r - 9);
    ctx.stroke();
  }
  if (h.ph === 'bind') drawCoin(ctx, c, hx + r * 0.45, hy + r * 0.6, r * 0.4, false);
  else if (h.ph === 'cock') drawCoin(ctx, c, hx + r * 0.45, hy + r * 0.6, r * 0.4, true);
  else if (h.ph === 'pull') {
    ctx.fillStyle = c.warning;
    ctx.beginPath();
    ctx.arc(hx - r * 0.95, hy - r * 0.75, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The force meter and the coin till. The needle moves; the number does not. */
export function drawForceCard(ctx, c, x, y, w, h, fib) {
  rr(ctx, x + 4, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const bx = x + 14, bw = w - 28;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.fillText('force', bx, y + 16);
  rr(ctx, bx, y + 28, bw, 18, 9);
  ctx.fillStyle = c.raised;
  ctx.fill();
  const k = Math.max(0, Math.min(1, fib.force));
  if (k > 0.01) {
    rr(ctx, bx, y + 28, Math.max(12, bw * k), 18, 9);
    ctx.fillStyle = mix(c.bad, c.s3, k);
    ctx.fill();
  }
  ctx.fillStyle = c.labelMuted;
  ctx.fillText('coin till', bx, y + 62);
  rr(ctx, bx, y + 74, bw, 14, 7);
  ctx.fillStyle = c.raised;
  ctx.fill();
  const tk = fib.till / MUSCLE.TILL;
  if (tk > 0.01) {
    rr(ctx, bx, y + 74, Math.max(8, bw * tk), 14, 7);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
}

/** Coins in flight from the hopper into the field, while the supply holds. */
export function drawCoinStream(ctx, c, x, y, w, fib) {
  for (const c2 of fib.coins) {
    const k = c2.u;
    drawCoin(ctx, c, x + k * w, y - Math.sin(k * Math.PI) * 9, 5, false);
  }
}

/**
 * The field itself: the coin hopper, the actin ropes with the heads walking on them,
 * and the hand pressing down. Meters and chips belong to the scene, so this returns
 * the geometry it used. o: { y0, y1, headR, hopper }.
 */
export function drawFibreField(ctx, c, box, f, o = {}) {
  const big = box.w >= 420;
  const rows = f.rows, per = f.per;
  const y0 = o.y0 ?? box.y + (big ? 228 : 196);
  const y1 = o.y1 ?? box.y + box.h - (big ? 46 : 48);
  const dy = (y1 - y0) / (rows - 1);
  const hr = o.headR ?? (big ? MUSCLE.HEAD_R : 5.5);
  const ar = hr * 0.55;                    // the actin bead, sized to the heads
  const x0 = box.x + (big ? 34 : 22);
  const x1 = box.x + box.w - (big ? 34 : 22);
  const step = (x1 - x0) / (per - 1);

  if (f.flowing && o.hopper !== false) {
    rr(ctx, box.x + 2, y0 - 36, 38, 32, 8);
    ctx.fillStyle = darken(c.bgSurface, 0.25);
    ctx.fill();
    rr(ctx, box.x + 2, y0 - 38, 38, 32, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    rr(ctx, box.x + 8, y0 - 33, 26, 5, 2.5);
    ctx.fillStyle = c.warning;
    ctx.fill();
    drawCoin(ctx, c, box.x + 15, y0 - 19, 8, false);
    drawCoin(ctx, c, box.x + 27, y0 - 19, 8, false);
    drawCoin(ctx, c, box.x + 21, y0 - 9, 8, true);
    drawCoinStream(ctx, c, box.x + 46, y0 - 22, 78, f);
  }

  const off = f.track % (step / 2);       // the rope scrolls; the heads hold their slots
  for (let row = 0; row < rows; row++) {
    const ty = y0 + row * dy;
    for (let i = 0; i <= per * 3; i++) {
      const x = x0 - step + (i * step) / 2 + off;
      if (x < x0 - step || x > x1 + step) continue;
      ctx.beginPath();
      ctx.arc(x, ty + 1, ar, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s5, 0.32);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - ar * 0.2, ty - ar * 0.15, ar * 0.74, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.s5, 0.22);
      ctx.fill();
    }
    for (const h of f.heads) {
      if (h.row % rows !== row) continue;
      drawHead(ctx, c, h, x0 + h.slot * step, ty, hr, !f.flowing);
    }
  }
  drawPush(ctx, c, box.x + box.w / 2, y0 - 2, big ? 0.95 : 0.62, f.push);
  return { y0, y1, dy, hr, x0, x1, step, rows, per };
}

/** A hand pressing down on the fibre. It only moves when the coins are there. */
export function drawPush(ctx, c, x, y, s, k) {
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha *= k;
  drawHand(ctx, c, x, y + (1 - k) * 20, s, c.s1);
  ctx.restore();
}

export { drawRunLog, drawKabir, drawCoin, pill };
