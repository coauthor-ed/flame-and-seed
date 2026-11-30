/**
 * MyosinKit - lesson L05-05-04, "Myosin": one walking protein head, the actin
 * track it walks on, and the ATP coin it spends.
 *
 * One model, three scenes. The lesson's whole claim is that the coin is not
 * spent on the split: the split stores strain in the fold, and the PULL is the
 * strain relaxing when the phosphate leaves. So the model has exactly five
 * steps, and every drawing in this file exists to make one of them legible:
 *
 *   1 bind     ATP fits the pocket, the fit bends the head, the head lets go
 *   2 split    the coin splits to ADP + phosphate, the head cocks (strain in)
 *   3 grab     the cocked head reaches the track further along and binds
 *   4 pull     the phosphate leaves, the strain relaxes, the track is dragged
 *   5 hold     the ADP leaves, the head is stuck fast until the next coin
 *
 * Frame choice (accuracy): the neck's anchor is fixed and the ACTIN slides, so
 * a long run never walks off the canvas. Per cycle the head's tip sweeps
 * forward through its working stroke and the bead it grips travels with it -
 * that is the drag - and then the whole track slides back past the head while
 * it cocks, leaving the head one bead further along than it started. The
 * relative advance is exactly one bead per coin, which is the scene's "one
 * coin, one step", and a real actin monomer spacing is about 5.5 nm, so one
 * step of 6 nm is very nearly one monomer.
 *
 * Numbers (the scene's own; the batch log carries them):
 *   one step = 6 nm (one bead on the track), the pull peaks at 4 pN - the
 *   slide's "a few nanometres, a few piconewtons";
 *   the working stroke travels 37 px and the track's slide 99 px, together
 *   the 62 px of one step, so the stroke is about three fifths of the step;
 *   the real shape change behind the pull takes about a microsecond, which is
 *   what the Lens card's "slowed a million times" is measured against.
 *
 * Not a scene: no class here extends StoryScene. Colours are theme tokens and
 * mixes of them only.
 */
import {
  rr, ellipse, blob, mix, lighten, darken, alpha, font, pill, mulberry32,
} from '../shared/StoryKit.js';

const DEG = Math.PI / 180;

// -- The rig -------------------------------------------------------------------

/** Where the neck hangs from; the myosin filament runs along y = FIL_Y. */
export const ANCHOR = { x: 300, y: 150 };
export const FIL_Y = 128;
/** The actin's two bead strands, and the bead pitch (which is one step). */
export const RAIL_Y = 302;
export const RAIL2_Y = 336;
export const PITCH = 62;
export const BEAD_R = 17;
export const RAIL_X0 = -70;
const BEADS_PER_PERIOD = 5;               // five distinguishable tints, then repeat
const PERIOD = PITCH * BEADS_PER_PERIOD;
/** Where a bead sits when the track's phase is 0 (copy 1 of the chain). */
const BEAD0 = RAIL_X0 + PERIOD;
const HEAD_R = 36;
const HEAD_BACK = 42;                     // tip to head centre, along the arm

/** The five steps, in order. dur is seconds on screen at rate 1. */
export const STEPS = [
  { n: 1, key: 'bind', chip: 'binds ATP', full: 'ATP binds the head', dur: 1.5, hold: false, shape: 'bent' },
  { n: 2, key: 'split', chip: 'split, cock', full: 'splits, keeps both, cocks', dur: 1.7, hold: false, shape: 'cocked' },
  { n: 3, key: 'grab', chip: 'grabs track', full: 'binds the track further along', dur: 1.3, hold: true, shape: 'cocked' },
  { n: 4, key: 'pull', chip: 'pulls', full: 'phosphate leaves, the head pulls', dur: 0.9, hold: true, shape: 'pulled' },
  { n: 5, key: 'hold', chip: 'holds', full: 'ADP leaves, the head holds', dur: 1.1, hold: true, shape: 'relaxed' },
];

/** The head's tip, in screen coordinates, at each of the four poses. The tip's
 *  home is TIP_X, so the working stroke runs exactly TIP_X -> TIP_X + STROKE. */
const TIP_X = 300;
const TIP_HELD = { x: TIP_X + 37, y: 285 };
const TIP_REACH = { x: TIP_X, y: 285 };
const TIP_UP = { x: 288, y: 262 };
const TIP_COCK = { x: 272, y: 254 };
/** The tip's forward sweep, and the track's slide; together one step. */
const STROKE_PX = TIP_HELD.x - TIP_REACH.x;
const SLIDE_PX = PITCH + STROKE_PX;
/** The track slides back past the head only while the head is off it. */
const REST_S = STEPS[4].dur + STEPS[0].dur + STEPS[1].dur + STEPS[2].dur;

const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);
const ease = (u) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
const mod = (a, n) => ((a % n) + n) % n;
/** The working stroke is fast and then eases: the snap, not a sweep. */
function strokeEase(u) { const x = clamp01(u); return 1 - (1 - x) * (1 - x) * (1 - x) * (0.35 + 0.65 * x); }
/** How far through the "head off the track" part of the cycle we are, 0..1. */
function restTime(i, u) {
  const d = STEPS.map((s) => s.dur);
  if (i === 4) return u * d[4];
  if (i === 0) return d[4] + u * d[0];
  if (i === 1) return d[4] + d[0] + u * d[1];
  if (i === 2) return d[4] + d[0] + d[1] + u * d[2];
  return REST_S;                          // the pull has just ended
}

// -- Colours ------------------------------------------------------------------

/** One actin colour with five distinguishable bead tints (a re-grip is visible). */
const BEAD_TINTS = ['s7', 's1', 's5', 's3', 's2'];
export function beadTint(c, i) {
  const k = BEAD_TINTS[mod(i, 5)];
  const deep = Math.floor(mod(i, 5) / 5) + Math.floor(i / 5);
  return deep ? mix(c[k], c.bgDeep, Math.min(0.22, 0.11 * deep)) : c[k];
}

export const headCol = (c) => c.s4;      // the protein
export const coinCol = (c) => c.s2;      // ATP / ADP
export const piCol = (c) => c.warning;   // the phosphate group

// -- The coins ----------------------------------------------------------------

/** The ATP/ADP coin: a flat disc, a darker rim, one lighter arc, n beads. */
export function drawCoin(ctx, c, x, y, r, n, o = {}) {
  const col = o.adp ? mix(coinCol(c), c.bgDeep, 0.22) : coinCol(c);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = darken(col, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.32, r * 0.2, -0.6);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  for (let k = 0; k < n; k++) {
    ctx.beginPath();
    ctx.arc(x + (k - (n - 1) / 2) * r * 0.52, y + r * 0.34, r * 0.19, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.45); ctx.fill();
  }
  ctx.restore();
}

/** A phosphate ball. */
export function drawPi(ctx, c, x, y, r, o = {}) {
  const col = piCol(c);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.32, r * 0.3, r * 0.2, -0.6);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  ctx.restore();
}

// -- The model ----------------------------------------------------------------

/**
 * One myosin head walking one actin track. A scene sets supply (coins arrive
 * or they do not), rate (1 = the step-through pace) and frozen (a still pose
 * for a beat that explains rather than runs).
 */
export class Myosin {
  constructor(o = {}) {
    this.anchor = o.anchor ?? ANCHOR;
    this.rate = o.rate ?? 1;
    this.reset();
  }

  reset() {
    this.phase = 4;            // start bound and relaxed, waiting for a coin
    this.u = 1;
    this.frozen = false;
    this.supply = true;
    this.wait = false;         // no coin to come: the head is locked fast
    this.pocket = 'none';
    this.grip = 1;
    this.strain = 0.05;
    this.coins = 0;            // coins spent (one per cycle)
    this.distNm = 0;           // distance walked along the track
    this.railBase = -60;       // the track's slide at the start of the last pull
    this.railSet = null;       // a still pose pins the track's phase instead
    this.fly = [];             // pieces that have just left the pocket
    this.event = null;         // name of the step that just ended
    this.refresh();
  }

  /** Show one step still (an explain beat), at its most telling moment. */
  at(i, u = 0.7) {
    this.phase = i;
    this.u = u;
    this.frozen = true;
    this.wait = false;
    this.event = null;
    this.fly = [];
    this.grip = i >= 2 ? 1 : 0;
    this.strain = i === 0 ? 0 : i <= 2 ? 1 : 0.05;
    this.pocket = ['ATP', 'ADP+Pi', 'ADP', 'ADP', 'none'][i];
    this.refresh();
    this.railSet = mod(BEAD0 - this.tip.x, PERIOD);   // a bead right under the tip
  }

  /**
   * Start a fresh walk from step one. Every scene that (re)starts a cycle
   * comes through here rather than poking phase/u directly: at() and lock()
   * both leave `railSet` pinning the track's phase and `grip` at 1, and a
   * restart that forgets either freezes the track for the whole run or draws
   * step one - the step that LETS GO - with a green gripping ring. The rail
   * is unpinned from wherever it is currently drawn, so the restart does not
   * jump, and with no supply _enter(0) locks the head instead.
   */
  run() {
    const drawn = this.railShift;                 // read at the current pose
    this.railBase = drawn + STROKE_PX - SLIDE_PX * (STEPS[4].dur / REST_S);
    this.railSet = null;
    this.frozen = false;
    this.wait = false;
    this.fly = [];
    this.event = null;
    this.phase = 0;
    this.u = 0;
    this._enter(0);
    this.refresh();
  }

  /** The no-coin end state: bound fast to the track, pocket empty. */
  lock() {
    this.phase = 4;
    this.u = 1;
    this.frozen = true;
    this.wait = true;
    this.grip = 1;
    this.strain = 0.05;
    this.pocket = 'none';
    this.fly = [];
    this.refresh();
    this.railSet = mod(BEAD0 - this.tip.x, PERIOD);
  }

  get busy() { return !this.frozen && !this.wait; }
  /** True while the track is actually sliding: any live step, not just some. */
  get railMoving() { return this.busy; }
  /**
   * Which way the track is travelling: -1 left (the head is off it and the
   * slide-back is running), +1 right (the pull, where the gripped bead is
   * dragged along with the tip). The flow chevrons mirror on this sign, so
   * they can never point against the motion they sit over.
   */
  get railDir() { return this.phase === 3 ? 1 : -1; }
  get step() { return STEPS[this.phase]; }
  get nmPerCoin() { return 6; }
  get peakForce() { return 4; }
  get force() { return this.pullT > 0.02 ? 4 * Math.sin(Math.PI * this.pullT) : 0; }
  /** How far through the working stroke we are, 0..1 (only during the pull). */
  get pullT() { return this.phase === 3 ? strokeEase(this.u) : 0; }
  get pulling() { return this.phase === 3 && this.u > 0.02; }
  /**
   * How far the track has slid left, in px. During the pull it moves RIGHT
   * with the head's tip, so the gripped bead travels with the tip and no bead
   * spacing is ever stretched; while the head is off the track it slides back
   * past the head by one whole step, leaving the head one bead further along.
   */
  get railShift() {
    if (this.railSet != null) return this.railSet;
    if (this.phase === 3) return this.railBase - STROKE_PX * strokeEase(this.u);
    return this.railBase - STROKE_PX
      + SLIDE_PX * (restTime(this.phase, clamp01(this.u)) / REST_S);
  }

  /** Advance the model. Returns the name of the step that just ended, once. */
  advance(d) {
    this.event = null;
    if (this.frozen || this.wait) return null;
    const dur = STEPS[this.phase].dur;
    this.u += (d * this.rate) / dur;
    if (this.u < 1) { this.refresh(); return null; }
    const done = STEPS[this.phase].key;
    this.u = 0;
    if (this.phase === 3) {
      this.railBase += PITCH;
      this.coins += 1;
      this.distNm = this.coins * this.nmPerCoin;
    }
    this._enter((this.phase + 1) % STEPS.length);
    this.refresh();
    this.event = done;
    return done;
  }

  _enter(i) {
    this.phase = i;
    if (i === 0) {
      if (!this.supply) { this.lock(); return; }
      this.pocket = 'ATP';
      this.grip = 0;
      this.strain = 0;
    } else if (i === 1) {
      this.pocket = 'ADP+Pi';
      this.grip = 0;
    } else if (i === 2) {
      this.strain = 1;
    } else if (i === 3) {
      this.pocket = 'ADP';
      this.grip = 1;
      this.strain = 1;
      this._fly('Pi', 0.1);
    } else if (i === 4) {
      this.pocket = 'none';
      this.grip = 1;
      this.strain = 0.05;
      this._fly('ADP', 0.35);
    }
  }

  /** A piece leaving the pocket, flying off and fading. */
  _fly(kind, when) {
    const p = this.pose();
    this.fly.push({
      kind, t: 0, when, x: p.headX + 4, y: p.headY + 20,
      vx: 80 + Math.random() * 40, vy: -80 - Math.random() * 30,
    });
  }

  advanceFly(d) {
    for (const f of this.fly) {
      f.t += d;
      f.x += f.vx * d;
      f.y += f.vy * d;
      f.vy += 150 * d;
    }
    this.fly = this.fly.filter((f) => f.t < 2);
  }

  /** One place that turns (phase, u) into everything a drawing needs. */
  refresh() {
    const i = this.phase;
    const u = clamp01(this.u);
    let tip;
    if (this.wait) tip = TIP_HELD;
    else if (i === 0) tip = mixPt(TIP_HELD, TIP_UP, ease(clamp01((u - 0.2) / 0.8)));
    else if (i === 1) tip = mixPt(TIP_UP, TIP_COCK, ease(u));
    else if (i === 2) tip = mixPt(TIP_COCK, TIP_REACH, ease(u));
    else if (i === 3) tip = mixPt(TIP_REACH, TIP_HELD, strokeEase(u));
    else tip = TIP_HELD;
    this.tip = tip;
    this.gripPose = i === 2 ? (u < 0.6 ? 0 : 1) : this.grip;
    this.strainPose = i === 1 ? ease(u) : i === 2 ? 1 : i === 3 ? 1 - strokeEase(u) : this.strain;
  }

  /** Tip, head centre, arm angle, and the state flags, in screen coordinates. */
  pose() {
    const a = this.anchor;
    const dx = this.tip.x - a.x, dy = this.tip.y - a.y;
    const S = Math.hypot(dx, dy);
    const ux = S ? dx / S : 0, uy = S ? dy / S : 1;
    return {
      tipX: this.tip.x,
      tipY: this.tip.y,
      headX: this.tip.x - ux * HEAD_BACK,
      headY: this.tip.y - uy * HEAD_BACK,
      ang: Math.atan2(dx, dy) / DEG,
      grip: this.gripPose ?? 1,
      strain: this.strainPose ?? 0,
      holding: this.wait || (this.gripPose ?? 0) > 0.5,
      pocket: this.pocket,
      wait: this.wait,
      pull: this.pullT,
    };
  }

  /** The bead under the head's tip, for the grip ring. */
  beadUnder(tipX) {
    const phase = mod(this.railShift, PERIOD);
    let bestX = RAIL_X0, bd = 1e9;
    for (let k = -1; k <= 2; k++) {
      for (let j = 0; j < BEADS_PER_PERIOD; j++) {
        const x = RAIL_X0 + k * PERIOD + mod(j * PITCH - phase, PERIOD);
        const d = Math.abs(x - tipX);
        if (d < bd) { bd = d; bestX = x; }
      }
    }
    return { i: Math.round((bestX - RAIL_X0) / PITCH), x: bestX };
  }
}

const mixPt = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

// -- Backdrop -----------------------------------------------------------------

/**
 * Inside a muscle cell: a deep field with drifting motes and two out-of-focus
 * organelles. Clock-driven, not integrated, so a scene that has come to rest
 * holds still.
 */
export function drawCellBack(ctx, c, t) {
  ctx.fillStyle = c.bgDeep;
  ctx.fillRect(0, 0, 680, 520);
  ctx.save();
  ctx.globalAlpha = 0.4;
  // a vesicle, far off
  ctx.beginPath(); ctx.ellipse(104, 214, 58, 38, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.45); ctx.fill();
  ctx.beginPath(); ctx.ellipse(104, 214, 52, 32, -0.3, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.s1, 0.5); ctx.lineWidth = 2; ctx.stroke();
  for (let k = 0; k < 7; k++) {
    const a = k * 1.9;
    ctx.beginPath();
    ctx.arc(104 + Math.cos(a) * 24, 214 + Math.sin(a) * 14, 4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s2, 0.75); ctx.fill();
  }
  // a mitochondrion, far off
  ctx.beginPath(); ctx.ellipse(578, 118, 66, 38, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.s4, 0.45); ctx.fill();
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    ctx.moveTo(526 + k * 9, 100);
    ctx.quadraticCurveTo(543 + k * 9, 118, 526 + k * 9, 136);
  }
  ctx.strokeStyle = alpha(c.s4, 0.55); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  // motes, drifting on the clock
  const rnd = mulberry32(4242);
  for (let k = 0; k < 20; k++) {
    const bx = rnd() * 680, by = rnd() * 540, sp = 0.1 + rnd() * 0.2, ph = rnd() * 6.3;
    const x = mod(bx + Math.sin(t * sp + ph) * 14, 700) - 10;
    const y = mod(by - t * 3 * sp, 540) - 10;
    ctx.beginPath(); ctx.arc(x, y, 2 + (k % 3), 0, Math.PI * 2);
    ctx.fillStyle = alpha([c.s1, c.s5, c.s7, c.s2][k % 4], 0.24); ctx.fill();
  }
}

// -- The apparatus ------------------------------------------------------------

/** The myosin filament the neck hangs from, with a name chip. */
export function drawFilament(ctx, c, o = {}) {
  const x0 = 148, x1 = 454;
  rr(ctx, x0, FIL_Y - 12, x1 - x0, 26, 12);
  ctx.fillStyle = darken(mix(c.s4, c.bgDeep, 0.42), 0.3); ctx.fill();
  rr(ctx, x0, FIL_Y - 15, x1 - x0, 26, 12);
  ctx.fillStyle = mix(c.s4, c.bgDeep, 0.42); ctx.fill();
  ctx.fillStyle = alpha(lighten(mix(c.s4, c.bgDeep, 0.42), 0.55), 0.6);
  ctx.fillRect(x0 + 10, FIL_Y - 12, x1 - x0 - 20, 4);
  for (let k = 0; k < 8; k++) {
    ellipse(ctx, x0 + 24 + k * 38, FIL_Y - 2, 9, 7);
    ctx.fillStyle = alpha(darken(c.s4, 0.25), 0.45); ctx.fill();
  }
  if (o.label !== false) pill(ctx, c, 'myosin', x0 - 6, FIL_Y - 42, { bg: c.s4, size: 15, align: 'left' });
}

/**
 * The actin track: two bead strands a half pitch apart, a tropomyosin rope
 * threading between them, and five bead tints so a re-grip is visible. It
 * slides by (railShift) px, so a long run never runs out of track.
 */
export function drawActin(ctx, c, railShift, o = {}) {
  const phase = mod(railShift, PERIOD);
  // The track is a repeating chain: one period of five tinted beads, copied
  // across the canvas. Copy k sits exactly PERIOD along from copy 0, so the
  // slide is seamless for any shift.
  const xs = [];
  for (let k = -1; k <= 2; k++) {
    for (let j = 0; j < BEADS_PER_PERIOD; j++) {
      const x = RAIL_X0 + k * PERIOD + mod(j * PITCH - phase, PERIOD);
      if (x < -90 || x > 770) continue;
      xs.push({ i: j, x, k });
    }
  }
  xs.sort((a, b) => a.x - b.x);
  // the rope, under the beads: it shows in the grooves between them
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  xs.forEach((b, n) => {
    const down = n % 2 === 1;
    const px = down ? b.x + PITCH / 2 : b.x;
    const py = down ? RAIL2_Y : RAIL_Y;
    if (n === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();
  for (const b of xs) {
    const col = beadTint(c, b.i);
    for (const [x, y, dark] of [[b.x, RAIL_Y, 0], [b.x + PITCH / 2, RAIL2_Y, 0.3]]) {
      if (x < -90 || x > 770) continue;
      const cc = dark ? mix(col, c.bgDeep, dark) : col;
      ctx.beginPath(); ctx.arc(x, y + 3, BEAD_R, 0, Math.PI * 2);
      ctx.fillStyle = darken(cc, 0.35); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, BEAD_R, 0, Math.PI * 2);
      ctx.fillStyle = cc; ctx.fill();
      ellipse(ctx, x - BEAD_R * 0.3, y - BEAD_R * 0.34, BEAD_R * 0.3, BEAD_R * 0.2, -0.6);
      ctx.fillStyle = lighten(cc, 0.55); ctx.fill();
    }
  }
  if (o.label !== false) pill(ctx, c, 'actin', 620, RAIL_Y - 44, { bg: c.s7, size: 15, align: 'right' });
  if (o.flow) {
    // The chevrons point the way the track is going: left while the head is
    // off it and the slide-back runs, right through the pull.
    const d = o.dir ?? -1;
    ctx.save();
    ctx.globalAlpha = 0.55;
    for (let k = 0; k < 3; k++) {
      const x = 470 - k * 24;
      ctx.beginPath();
      ctx.moveTo(x - 15 * d, RAIL_Y - 8); ctx.lineTo(x, RAIL_Y - 14); ctx.lineTo(x - 15 * d, RAIL_Y - 20);
      ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * The head: a mitten-shaped body with a pocket, two claw arms at the tip, and
 * a face that shows the state (squinting while cocked, wide-eyed off the
 * track, flat and shut while locked fast).
 */
export function drawHead(ctx, c, p, o = {}) {
  const col = headCol(c);
  const t = o.t ?? 0;
  const a = o.anchor ?? ANCHOR;
  const st = p.strain;
  const wob = 0.05 + 0.02 * Math.sin(t * 3.4);
  // the neck: a tapered lever arm from the filament to the body
  const ux = (p.tipX - a.x), uy = (p.tipY - a.y);
  const S = Math.hypot(ux, uy) || 1;
  const nx = ux / S, ny = uy / S;
  const px = -ny, py = nx;                       // perpendicular
  const base = { x: a.x + nx * 16, y: a.y + ny * 16 };
  const top = { x: p.headX + nx * 6, y: p.headY + ny * 6 };
  ctx.beginPath();
  ctx.moveTo(base.x + px * 16, base.y + py * 16);
  ctx.lineTo(top.x + px * 21, top.y + py * 21);
  ctx.quadraticCurveTo(
    (base.x + top.x) / 2 + px * (7 + st * 12), (base.y + top.y) / 2 + py * (7 + st * 12),
    top.x - px * 17, top.y - py * 17);
  ctx.lineTo(base.x - px * 16, base.y - py * 16);
  ctx.quadraticCurveTo(
    (base.x + top.x) / 2 - px * (7 + st * 12), (base.y + top.y) / 2 - py * (7 + st * 12),
    base.x + px * 16, base.y + py * 16);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3); ctx.fill();
  ctx.save();
  ctx.translate(0, -2);
  ctx.beginPath();
  ctx.moveTo(base.x + px * 15, base.y + py * 15);
  ctx.lineTo(top.x + px * 20, top.y + py * 20);
  ctx.quadraticCurveTo(
    (base.x + top.x) / 2 + px * (6 + st * 11), (base.y + top.y) / 2 + py * (6 + st * 11),
    top.x - px * 16, top.y - py * 16);
  ctx.lineTo(base.x - px * 15, base.y - py * 15);
  ctx.quadraticCurveTo(
    (base.x + top.x) / 2 - px * (6 + st * 11), (base.y + top.y) / 2 - py * (6 + st * 11),
    base.x + px * 12, base.y + py * 12);
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.restore();
  // the shoulder it hangs from
  ellipse(ctx, a.x, a.y, 21, 15);
  ctx.fillStyle = darken(col, 0.32); ctx.fill();
  ellipse(ctx, a.x, a.y - 3, 19, 13);
  ctx.fillStyle = col; ctx.fill();
  // the body
  ctx.save();
  ctx.translate(p.headX, p.headY);
  ctx.rotate(p.ang * DEG * 0.8);
  blob(ctx, 0, 0, HEAD_R, HEAD_R - 5, 7, wob, t * 1.6);
  ctx.fillStyle = darken(col, 0.32); ctx.fill();
  blob(ctx, 0, -4, HEAD_R - 2, HEAD_R - 7, 7, wob, t * 1.6);
  ctx.fillStyle = col; ctx.fill();
  // the snout, aimed at the tip
  ctx.beginPath(); ctx.ellipse(21, 6, 20, 15, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  // the jaw the claws grow out of
  ctx.beginPath(); ctx.ellipse(15, 20, 15, 9, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.16); ctx.fill();
  ellipse(ctx, 5, -18, 13, 6, -0.5);
  ctx.fillStyle = lighten(col, 0.5); ctx.fill();
  // the pocket
  ctx.beginPath(); ctx.ellipse(-9, 11, 15, 11, 0.1, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.55); ctx.fill();
  ctx.restore();
  // the pieces in the pocket, in world space, so they never read upside down
  const kx = p.headX - 9 + Math.sin(p.ang * DEG) * 11;
  const ky = p.headY + 11 + Math.cos(p.ang * DEG) * 11;
  if (p.pocket === 'ATP') drawCoin(ctx, c, kx, ky, 10.5, 3);
  else if (p.pocket === 'ADP+Pi') {
    drawCoin(ctx, c, kx - 3, ky, 9.5, 2, { adp: true });
    drawPi(ctx, c, kx + 11, ky - 7, 5.5);
  } else if (p.pocket === 'ADP') drawCoin(ctx, c, kx, ky, 9.5, 2, { adp: true });
  // the claws, at the tip
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(p.tipX - 5, p.tipY - 3);
    ctx.rotate(s * (0.3 + (1 - p.grip) * 0.8) + p.ang * DEG * 0.4);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(11, 7 * s, 6, 21 * s);
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(11, 7 * s, 6, 21 * s);
    ctx.strokeStyle = col;
    ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
  }
  // the face
  const fx = p.headX - 2, fy = p.headY - 17;
  const blink = t % 3.4 > 3.2 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    if (st > 0.5) {
      ctx.beginPath();
      ctx.moveTo(fx + s * 4 - 5, fy - 2); ctx.lineTo(fx + s * 4 + 5, fy + 2);
      ctx.strokeStyle = darken(col, 0.72); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
    } else {
      ellipse(ctx, fx + s * 10, fy, 5.5, 6 * blink);
      ctx.fillStyle = lighten(col, 0.92); ctx.fill();
      ellipse(ctx, fx + s * 10 + 1.6, fy + 1, 2.8, 3.1 * blink);
      ctx.fillStyle = darken(col, 0.78); ctx.fill();
    }
  }
  if (p.wait) {
    ctx.beginPath();
    ctx.moveTo(fx - 8, fy + 18); ctx.quadraticCurveTo(fx, fy + 11, fx + 8, fy + 18);
    ctx.strokeStyle = darken(col, 0.72); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
  } else if (st > 0.5) {
    ctx.beginPath();
    ctx.arc(fx, fy + 14, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(col, 0.72); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(fx, fy + 12, 7, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.strokeStyle = darken(col, 0.72); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
  }
  // strain: the slide's drawn bow, with its arrow already nocked, beside a
  // cocked head - the one metaphor the prose uses, and the one that reads.
  if (st > 0.35) {
    const bx = p.headX - 64, by = p.headY - 30, kk = (st - 0.35) / 0.65;
    ctx.save();
    ctx.globalAlpha = 0.4 + 0.6 * kk;
    ctx.strokeStyle = c.warning;
    ctx.fillStyle = c.warning;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, by - 20);
    ctx.quadraticCurveTo(bx + 22, by, bx, by + 20);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, by - 20);
    ctx.lineTo(bx - 17 * kk, by);
    ctx.lineTo(bx, by + 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 17 * kk, by);
    ctx.lineTo(bx + 14, by);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx + 21, by);
    ctx.lineTo(bx + 12, by - 6);
    ctx.lineTo(bx + 12, by + 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** The whole rig: filament, track, head, and the pieces in flight. */
export function drawRig(ctx, c, m, o = {}) {
  const p = m.pose();
  const grip = m.beadUnder(p.tipX);
  drawFilament(ctx, c, o);
  drawActin(ctx, c, m.railShift, { ...o, dir: m.railDir });
  if (o.ring !== false) {
    ctx.beginPath(); ctx.arc(grip.x, RAIL_Y, BEAD_R + 6, 0, Math.PI * 2);
    ctx.strokeStyle = m.wait ? c.bad : p.grip > 0.5 ? c.good : alpha(c.accent, 0.8);
    ctx.lineWidth = 3; ctx.stroke();
  }
  if (o.drag && p.pull > 0.02) {
    ctx.save();
    ctx.globalAlpha = p.pull;
    for (let k = 0; k < 3; k++) {
      const x = grip.x - 30 - k * 13;
      ctx.beginPath();
      ctx.moveTo(x, RAIL_Y - 13 + k * 5); ctx.lineTo(x - 15, RAIL_Y - 13 + k * 5);
      ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.restore();
  }
  drawHead(ctx, c, p, { t: o.t, anchor: o.anchor });
  for (const f of m.fly) {
    if (f.t < f.when) continue;
    const a = f.t < 0.25 ? (f.t - f.when) / 0.25 : 1;
    const al = Math.max(0, 1.2 - f.t);
    if (f.kind === 'Pi') drawPi(ctx, c, f.x, f.y, 5.5 * a + 1, { alpha: al });
    else drawCoin(ctx, c, f.x, f.y, 8 * a + 1, 2, { adp: true, alpha: al });
  }
}

// -- Readouts -----------------------------------------------------------------

/** A big number in a card cell: a small label above, the value below. */
export function drawStat(ctx, c, x, y, label, value, col, big = 24) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.fillText(label, x, y);
  ctx.fillStyle = col;
  ctx.font = font(c, 800, big, true);
  ctx.fillText(value, x, y + 25);
  ctx.restore();
}

/** The pull's force, as a bar with a peak mark at the right. */
export function drawForceBar(ctx, c, x, y, w, h, force, peak) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.7); ctx.fill();
  const k = peak > 0 ? clamp01(force / peak) : 0;
  if (k > 0.01) {
    rr(ctx, x, y, Math.max(h, w * k), h, h / 2);
    ctx.fillStyle = k > 0.85 ? c.good : c.accent; ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x + w, y - 3); ctx.lineTo(x + w, y + h + 3);
  ctx.strokeStyle = c.labelMuted; ctx.lineWidth = 2; ctx.stroke();
}

// -- The step row -------------------------------------------------------------

const ROW = { w: 118, h: 34, gap: 10 };
const ROW_X0 = (680 - (STEPS.length * ROW.w + (STEPS.length - 1) * ROW.gap)) / 2;

/**
 * The five steps as a row of numbered chips. o: { mark, markOk, i (the live
 * step), dim }. Returns the hit boxes, in screen coordinates.
 */
export function drawStepRow(ctx, c, y, o = {}) {
  const boxes = [];
  for (let i = 0; i < STEPS.length; i++) {
    const s = STEPS[i];
    const x = ROW_X0 + i * (ROW.w + ROW.gap);
    let bg = mix(c.bgSurface, c.raised, 0.7);
    let ink = c.label;
    if (o.mark === i) { bg = o.markOk ? c.good : c.bad; ink = c.bgDeep; }
    else if (o.dim) { bg = mix(c.bgSurface, c.raised, 0.5); ink = c.labelMuted; }
    else if (o.i === i) { bg = c.accent; ink = c.bgDeep; }
    ctx.save();
    if (o.dim && o.mark !== i) ctx.globalAlpha = 0.8;
    rr(ctx, x, y - ROW.h / 2 + 3, ROW.w, ROW.h, 9);
    ctx.fillStyle = darken(bg, 0.35); ctx.fill();
    rr(ctx, x, y - ROW.h / 2, ROW.w, ROW.h, 9);
    ctx.fillStyle = bg; ctx.fill();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 15);
    ctx.fillText(`${s.n} ${s.chip}`, x + ROW.w / 2, y + 1);
    ctx.restore();
    boxes.push({ i, x0: x, x1: x + ROW.w, y0: y - ROW.h / 2, y1: y + ROW.h / 2, cx: x + ROW.w / 2, cy: y });
  }
  return boxes;
}

/** Which step chip (if any) a tap landed on. */
export function hitStepRow(boxes, p) {
  for (const b of boxes || []) {
    if (p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1) return b.i;
  }
  return -1;
}
