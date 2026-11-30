/**
 * ChargeKit - the ChargeTraffic family (Book II.1, "What moves in the wire"):
 * the bench rig the Lens looks into (a cut-open copper wire, a glass of liquid
 * in the loop, an LED, a battery with a push), the six glasses from the
 * kitchen test in II.0, and the physics that decides what the LED does.
 * Not a scene: no class export.
 *
 * The model is stateless in time: every moving thing is drawn as a function of
 * the clock, so the scene can come to rest (S7) and freeze with nothing stale.
 *
 * Numbers here are the scene's own (logged in GENERATION-LOG.md):
 *   push       0 to 3, the battery's shove, in the sim's volts
 *   wire       thin 1.30, normal 0.62, thick 0.30  (ohms the sim uses)
 *   carriers   0 to 1.40, the charge waiting to move in the liquid
 *   current    the smaller of (push / wire) and (carriers), in sim units
 *   LED        full brightness at a current of 1.50
 *   wire heat  current^2 x wire x 55; under 90 cool, under 140 warm, then red
 *   so a thin wire carrying a big current glows red, and only a thicker one
 *   will take the same current without heating
 */
import {
  W, H, pill, font, rr, ellipse, blob, mix, darken, lighten, alpha,
  mulberry32, drawWall, drawCard,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;

// -- the model numbers ---------------------------------------------------------

export const WIRE_R = { thin: 1.90, normal: 0.62, thick: 0.30 };
export const WIRE_IDS = ['thin', 'normal', 'thick'];
export const SALT_MAX = 4;
export const SALT_CARRIERS = [0, 0.45, 0.80, 1.10, 1.40];
export const BRIGHT_FULL = 1.50;
export const HEAT_COOL = 90;
export const HEAT_RED = 140;
export const PUSH_MAX = 3;
export const GOAL_S = 3.0;
export const GOAL_BRIGHT = 0.6;
export const LED_MIN = 0.02;

/** The six glasses from the kitchen (II.0 s03), in the order they were tested. */
export const GLASSES = {
  distilled: { name: 'distilled water', short: 'distilled', carriers: 0, kind: 'water', really: false },
  tap: { name: 'tap water', short: 'tap', carriers: 0.06, kind: 'water', really: true },
  salt: { name: 'salt water', short: 'salt', kind: 'salt', really: true },
  sugar: { name: 'sugar water', short: 'sugar', carriers: 0, kind: 'sugar', really: false },
  nimbu: { name: 'nimbu pani', short: 'nimbu', carriers: 0.30, kind: 'sour', really: true },
  oil: { name: 'mustard oil', short: 'oil', carriers: 0, kind: 'oil', really: false },
};
export const GLASS_IDS = ['distilled', 'tap', 'salt', 'sugar', 'nimbu', 'oil'];

export function carriersFor(liquid, salt) {
  const g = GLASSES[liquid];
  if (!g) return 0;
  if (g.kind === 'salt') return SALT_CARRIERS[Math.max(0, Math.min(SALT_MAX, salt | 0))];
  return g.carriers;
}

/** Where the rig sits on the 680 x 520 board. One layout, three scenes. */
export const L = {
  benchY: 452,
  chX0: 74, chX1: 470, chY0: 138, chY1: 162,
  batt: { x: 30, y: 340, w: 88, h: 112 },
  glass: { x: 250, y: 330, w: 200, h: 120 },
  elA: 372, elB: 310,
  dropX: 470, runY: 300, retY: 210, retX: 140,
  led: { x: 470, y: 210, r: 22 },
  card: { x: 508, y: 156, w: 160, h: 172 },
  panel: { x: 470, y: 336, w: 198, h: 112 },
};

/** The whole rig's state and physics. Nothing here depends on the clock. */
export class Rig {
  constructor(push = 0, liquid = 'distilled', salt = 0, wire = 'normal') {
    this.push = push;
    this.liquid = liquid;
    this.salt = salt;
    this.wire = wire;
    this.settle();
  }

  get glass() { return GLASSES[this.liquid]; }
  get carriers() { return carriersFor(this.liquid, this.salt); }

  /** Recompute current, brightness and wire heat. Deterministic, so the numbers
   *  on screen only ever change when the learner changes something.
   *  The current is the smaller of what the wire alone would carry and what the
   *  liquid has free charge to carry: with no carriers, no push can help. */
  settle() {
    const r0 = WIRE_R[this.wire] ?? WIRE_R.normal;
    const i = Math.min(this.push / r0, this.carriers);
    const p = i * i * r0 * 55;
    this.R = r0;
    this.I = i;
    this.heat = p;
    this.bright = Math.max(0, Math.min(1, i / BRIGHT_FULL));
    this.lit = this.bright > LED_MIN;
    this.heatKind = p >= HEAT_RED ? 'red' : p >= HEAT_COOL ? 'warm' : 'cool';
  }

  set(push, liquid, salt, wire) {
    if (push != null) this.push = Math.max(0, Math.min(PUSH_MAX, push));
    if (liquid && GLASSES[liquid]) this.liquid = liquid;
    if (salt != null) this.salt = Math.max(0, Math.min(SALT_MAX, salt | 0));
    if (wire && WIRE_R[wire] != null) this.wire = wire;
    this.settle();
    return this;
  }

  addSalt(d = 1) { return this.set(null, null, this.salt + d); }
  cycleWire() {
    const i = WIRE_IDS.indexOf(this.wire);
    return this.set(null, null, null, WIRE_IDS[(i + 1) % WIRE_IDS.length]);
  }

  /** "none" / "few" / "plenty" - what the learner needs to read, not the sim units. */
  get carrierWord() {
    const v = this.carriers;
    return v <= 0 ? 'none' : v < 0.5 ? 'a few' : v < 1.1 ? 'some' : 'plenty';
  }
  get brightWord() {
    return !this.lit ? 'dark' : this.bright < 0.35 ? 'glow' : this.bright < 0.75 ? 'lit' : 'bright';
  }
  get heatWord() { return this.heatKind; }
  get stateChip() {
    const g = this.glass;
    const saltPart = g.kind === 'salt' ? ` + ${this.salt} spoon${this.salt === 1 ? '' : 's'} of salt` : '';
    return `${g.name}${saltPart}`;
  }
}

// -- backdrop and the bench -----------------------------------------------------

export function drawBench(ctx, c) {
  drawWall(ctx, c);
  // A low warm counter: a thick plank, its cushion, and a skirt below it.
  // The counter front, so the bottom of the board is furniture and not a void.
  ctx.fillStyle = darken(c.wood, 0.72);
  ctx.fillRect(0, L.benchY + 20, W, H - L.benchY - 20);
  ctx.beginPath();
  ctx.strokeStyle = alpha(c.wood, 0.45);
  ctx.lineWidth = 2;
  ctx.moveTo(0, L.benchY + 34);
  ctx.lineTo(W, L.benchY + 34);
  for (const x of [170, 510]) {
    ctx.moveTo(x, L.benchY + 34);
    ctx.lineTo(x, H);
  }
  ctx.stroke();
  // Drawer knobs, one per bay.
  for (const x of [85, 340, 595]) {
    ctx.beginPath();
    ctx.arc(x, L.benchY + 26, 4, 0, TAU);
    ctx.fillStyle = alpha(c.wood, 0.55);
    ctx.fill();
  }
  rr(ctx, 0, L.benchY + 6, W, 16, 8);
  ctx.fillStyle = darken(c.wood, 0.6);
  ctx.fill();
  rr(ctx, 0, L.benchY, W, 14, 7);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  ctx.fillStyle = lighten(c.wood, 0.2);
  ctx.fillRect(10, L.benchY + 2, W - 20, 3);
}

// -- the pieces of the rig -------------------------------------------------------

/** Plain copper-grey conducting wire, as a 4 px rounded path. */
export function drawLead(ctx, c, pts, o = {}) {
  ctx.save();
  ctx.strokeStyle = darken(c.labelMuted, 0.45);
  ctx.lineWidth = (o.w ?? 4) + 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  strokePts(ctx, pts);
  ctx.stroke();
  ctx.strokeStyle = o.col ?? mix(c.s8, c.labelMuted, 0.45);
  ctx.lineWidth = o.w ?? 4;
  strokePts(ctx, pts);
  ctx.stroke();
  ctx.restore();
}

function strokePts(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}

/** The battery: a block, a push knob and four pips for the shove. */
export function drawBattery(ctx, c, rig, t, o = {}) {
  const b = L.batt;
  const warm = rig.push / PUSH_MAX;
  rr(ctx, b.x, b.y + 5, b.w, b.h, 9);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.4);
  ctx.fill();
  rr(ctx, b.x + 5, b.y + 5, b.w - 10, 22, 6);
  ctx.fillStyle = darken(c.raised, 0.25);
  ctx.fill();
  // + and - posts on top.
  for (const [dx, col] of [[16, c.s6], [58, c.s1]]) {
    rr(ctx, b.x + dx, b.y - 9, 14, 11, 3);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, b.x + dx, b.y - 11, 14, 11, 3);
    ctx.fillStyle = col;
    ctx.fill();
  }
  // Push knob: a round dial whose needle turns with the shove.
  const kx = b.x + b.w / 2, ky = b.y + 62;
  ctx.beginPath();
  ctx.arc(kx, ky + 3, 26, 0, TAU);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(kx, ky, 26, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
  ctx.fill();
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.75 + (i / 3) * Math.PI * 1.5;
    const on = rig.push > i * 0.75;
    ctx.beginPath();
    ctx.arc(kx + Math.cos(a) * 18, ky + Math.sin(a) * 18, on ? 4 : 3, 0, TAU);
    ctx.fillStyle = on ? c.warning : alpha(c.labelMuted, 0.45);
    ctx.fill();
  }
  const na = Math.PI * 0.75 + warm * Math.PI * 1.5;
  ctx.beginPath();
  ctx.moveTo(kx, ky);
  ctx.lineTo(kx + Math.cos(na) * 16, ky + Math.sin(na) * 16);
  ctx.strokeStyle = warm > 0.02 ? c.flame : c.labelMuted;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(kx, ky, 5, 0, TAU);
  ctx.fillStyle = c.label;
  ctx.fill();
  // A tiny label under the knob, drawn as a chip so nothing is tiny.
  pill(ctx, c, 'battery push', kx, b.y + 100, { bg: c.labelMuted, size: 14 });
  if (o.glow) {
    ctx.save();
    ctx.globalAlpha = 0.35 * warm;
    ctx.beginPath();
    ctx.arc(kx, ky, 34, 0, TAU);
    ctx.fillStyle = c.flame;
    ctx.fill();
    ctx.restore();
  }
}

/**
 * What a current actually looks like inside a metal, which is not what a line
 * of dots travelling from one end to the other says.
 *
 * The conduction electrons are already moving: they rattle about at something
 * like the speed of sound in the metal, all in different directions, and all the
 * time. The battery's field leans on every one of them the same way, and what
 * that adds is a drift - a hair of extra shift in one direction.
 *
 * So the whole picture is a relay, and this draws it as one:
 *
 *   the push  - a wavefront that runs the length of the wire in well under a
 *                second. Nothing carries it: each electron is woken as the
 *                front reaches it, leans back against the push, and hands on.
 *                This is what switches a light on down the street, and it is
 *                the Mexican wave: the news goes round the stadium, and not
 *                one person crosses it.
 *   the drift - what the waking added up, over the seconds since you started
 *                watching: a creep of a few per cent of the wire. This is the
 *                current, and it runs about a trillion times slower than the
 *                push, which is why a wire can carry one for years without
 *                running out of electrons.
 *
 * Nothing is carried from one end to the other. That is the whole point.
 *
 * o: { x0, x1, rows, rig, t, age, n, r, drift, lanes, band, wake, wash, stand, pulseAt }
 */
/** How long the push takes to run the length of a wire, in seconds. This is
 *  the only fast thing on the wire; everything else creeps. Slow on purpose: a
 *  sweep quick enough to be over in a blink is one the learner misses. */
export const PULSE_S = 1.5;
/** How often the battery sends it again while the circuit is closed. */
export const PULSE_EVERY = 4.0;
/** How many times over after you touch the push, before the scene is allowed
 *  to come to rest. Three is the point: a learner who glances away the first
 *  time still gets two more, and the scene then settles instead of spinning
 *  for ever, which a CONTINUOUS=false scene is not allowed to do. */
export const PULSE_RUN = 3;

export function drawConduction(ctx, c, o) {
  const { x0, x1, rig, t } = o;
  const w = x1 - x0;
  const rows = o.rows;
  const lanes = o.lanes ?? rows;
  const n = o.n ?? 8;
  const r = o.r ?? 3.4;
  const live = rig.I > 0.001;
  // How fast the drift creeps, in px/s at full current. Crossing the wire takes
  // a couple of minutes, as it would in life - it has to be slow enough that
  // nobody can mistake it for transport, which is the whole mistake.
  // NEGATIVE: the channel's x0 end is the one wired to the battery's + post, and
  // the external circuit pulls electrons INTO that terminal, so the creep runs
  // towards x0 - the same way the front below runs, which is what makes the two
  // read as one relay rather than two things shoving against each other.
  const driftSpd = -((o.drift ?? 3) * rig.I);
  // The drift is measured from when this beat began, not from page load, so
  // "the electrons have crept" is a claim about the seconds you have actually
  // been watching and not about how long the tab has been open.
  const since = o.age ?? t;
  // How far behind a front an electron still counts as "just woken".
  const wake = o.wake ?? w * 0.085;
  const top = o.band ? o.band[1] : rows[0] - (o.pad ?? 6);
  const bot = o.band ? o.band[3] : rows[rows.length - 1] + (o.pad ?? 6);

  // Where the front is. A battery sends the push down the wire again and again
  // for as long as it is connected, so the front repeats on a period rather
  // than firing once: a single 0.6 s sweep is a thing a learner glances at the
  // wrong moment and never sees, and this is the one picture in the lesson that
  // has to land.
  const fronts = [];
  if (live && o.pulseAt >= 0) {
    const u = (((t - o.pulseAt) % PULSE_EVERY) + PULSE_EVERY) % PULSE_EVERY / PULSE_S;
    if (u <= 1) fronts.push(x1 - u * w);
  }

  // 1. the wire, live. Between fronts it is not dead: the circuit is closed and
  // the current is running, so a low standing tint says so, and the electrons
  // carry a faint constant glow. The pulse then shows *how* that is happening.
  if (live) {
    const bw = w * 0.34, peak = o.wash ?? 0.26;
    for (const x of fronts) {
      if (x < x0 - bw || x > x1 + bw) continue;
      const g = ctx.createLinearGradient(x, 0, x + bw, 0);
      g.addColorStop(0, alpha(c.accent, peak));
      g.addColorStop(1, alpha(c.accent, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x, top, bw, bot - top);
    }
    ctx.fillStyle = alpha(c.accent, o.stand ?? 0.07);
    ctx.fillRect(x0, top, w, bot - top);
  }

  // 2. the electrons. The single most-missed idea in this beat is that the
  // battery's push does not *start* the electrons moving - they are never
  // still - it tilts the motion they already have. So the picture draws the
  // same walk twice, which is the causal claim made in one image:
  //
  //   the ghost, in grey  - the same random walk with no push on it. It ends
  //                          up back where it started, which is exactly what
  //                          "no current" looks like.
  //   the real one, in blue - the same walk, plus the bias the push adds. It
  //                          slides steadily off the mark.
  //
  // The two are the *same* path. The only difference between them is the
  // battery, and that is the thing the learner has to see.
  const STEP = 0.42;                      // the walk is coarse-grained: at this
  const h = (a) => {                      // magnification the real thing is
    const s = Math.sin(a * 12.9898) * 43758.5453;   // continuous and enormous
    return s - Math.floor(s);
  };
  const nMax = Math.ceil(since / STEP) + 3;
  const walks = [];
  for (let i = 0; i < n; i++) {
    const dx = [0], dy = [0];
    let ax = 0, ay = 0;
    for (let k = 1; k <= nMax; k++) {
      const a = h(i * 131 + k * 7.1) * Math.PI * 2;
      const m = (0.5 + h(i * 977 + k * 3.3) * 0.9) * r * (o.step ?? 0.24);
      ax += Math.cos(a) * m;
      ay += Math.sin(a) * m;
      dx.push(ax);
      dy.push(Math.max(-1, Math.min(1, ay / (r * 1.5))) * r * 1.5);   // stay in the wire
    }
    walks.push({ dx, dy });
  }
  const at = (i, tt, bias) => {
    const f = Math.max(0, tt) / STEP;
    const k = Math.min(walks[i].dx.length - 1, Math.floor(f));
    const fr = f - k;
    const wk = walks[i];
    const bx = wk.dx[k] + (wk.dx[Math.min(k + 1, wk.dx.length - 1)] - wk.dx[k]) * fr;
    const by = wk.dy[k] + (wk.dy[Math.min(k + 1, wk.dy.length - 1)] - wk.dy[k]) * fr;
    const home = x0 + 13 + ((i * 137.5) % (w - 26));
    const raw = home + bx + bias;
    const sp = w - 8;
    return [x0 + 4 + (((raw - x0 - 4) % sp) + sp) % sp, lanes[i % lanes.length] + by];
  };

  const t0 = t - since;                    // when the push was applied
  // How much charge has gone PAST a point on the wire, for the pushed walk and
  // the un-pushed one. Current is charge crossing a point per second, and the
  // charge crossing is the density times the distance moved - so counting the
  // distance moved IS counting the charge, and it is the only version of that
  // count you can actually watch happen. (Counting crossings of a marked line
  // was tried first and is useless here: at 3.4 px/s an electron does not reach
  // a fixed gate within a beat, so the tally just sat at zero - which is the
  // physics being true and the drawing being pointless.)
  //
  // A tick is one electron's worth of charge shifted by one lattice gap. The
  // un-pushed count is returned too, because the wandering is supposed to
  // cancel, and a tally that wanders up and down about nothing is the only
  // honest way to show that it does.
  const GAP = 16;
  const rawAt = (i, tt, bias) => {
    const f = Math.max(0, tt) / STEP;
    const k = Math.min(walks[i].dx.length - 1, Math.floor(f));
    const fr = f - k;
    const wk = walks[i];
    const bx = wk.dx[k] + (wk.dx[Math.min(k + 1, wk.dx.length - 1)] - wk.dx[k]) * fr;
    return x0 + 13 + ((i * 137.5) % (w - 26)) + bx + bias;
  };
  let realPast = 0, ghostPast = 0;
  for (let i = 0; i < n; i++) {
    const start = rawAt(i, t0, 0);
    realPast += rawAt(i, t, live ? driftSpd * since : 0) - start;
    ghostPast += rawAt(i, t, 0) - start;
  }
  realPast = Math.round(realPast / GAP);
  ghostPast = Math.round(ghostPast / GAP);

  for (let i = 0; i < n; i++) {
    const [x, y] = at(i, t, live ? driftSpd * since : 0);
    const [gx, gy] = at(i, t, 0);            // the same walk, no push
    const [hx, hy] = at(i, t0, 0);           // where both of them started

    // the two paths, drawn as the chain of positions they have been through.
    // The ghost first, so the real one sits on top of it.
    const travels = o.travels !== false;
    for (const [path, col, wid, dash] of (travels
      ? [[[gx, gy], c.labelMuted, 2, true], [[x, y], c.s1, 2, false]]
      : [[[x, y], c.s1, 2, false]])) {
      ctx.beginPath();
      const steps = 7;
      for (let k = steps; k >= 1; k--) {
        const tt = t - (k - 1) * STEP;
        const p = at(i, tt, path === [x, y] ? (live ? driftSpd * (tt - t0) : 0) : 0);
        if (k === steps) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.strokeStyle = alpha(col, dash ? 0.35 : 0.5);
      ctx.lineWidth = wid;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (dash) ctx.setLineDash([2, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      // and the after-images, shrinking, so it reads as a path rather than a scribble
      for (let k = steps; k >= 1; k--) {
        const tt = t - (k - 1) * STEP;
        const p = at(i, tt, path === [x, y] ? (live ? driftSpd * (tt - t0) : 0) : 0);
        const q = k / steps;
        ctx.beginPath();
        ctx.arc(p[0], p[1], r * 0.3 * q, 0, TAU);
        ctx.fillStyle = alpha(col, (dash ? 0.3 : 0.55) * q);
        ctx.fill();
      }
    }

    // The two travels, from the one place they started. This is the claim:
    // same walk, same start, same ordinary wandering - and the blue one has
    // been pulled away from the mark while the grey one has not. Nothing else
    // on the wire says "the push tilted it" in one glance.
    if (live && hx > x0 && hx < x1) {
      ctx.beginPath();
      ctx.moveTo(hx, hy - r * 1.6);
      ctx.lineTo(hx, hy + r * 1.6);
      ctx.strokeStyle = alpha(c.labelMuted, 0.6);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
      // where the un-pushed walk has got to: a short stub back to the mark
      if (travels) {
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(gx, gy);
        ctx.strokeStyle = alpha(c.labelMuted, 0.55);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(gx, gy, r * 0.34, 0, TAU);
        ctx.fillStyle = alpha(c.labelMuted, 0.75);
        ctx.fill();
      }
      // and where the pushed one has got to
      if (Math.abs(x - hx) > 2.5) {
        const g = ctx.createLinearGradient(hx, y, x, y);
        g.addColorStop(0, alpha(c.s1, 0.05));
        g.addColorStop(1, alpha(c.s1, 0.8));
        ctx.strokeStyle = g;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(hx, y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }

    // How hard the push is leaning on this one right now, which wakes it as the
    // front arrives and hands the push on to the next one.
    let k = live ? 0.1 : 0;      // the standing glow of a live wire
    for (const f of fronts) {
      const past = x - f;
      const kk = past >= 0 ? 1 - past / wake : 1 + past / (wake * 0.35);
      if (kk > k) k = kk;
    }
    k = Math.max(0, Math.min(1, k));
    if (k > 0.12) {
      const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3.6);
      g.addColorStop(0, alpha(lighten(c.accent, 0.5), 0.6 * k));
      g.addColorStop(1, alpha(c.accent, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 3.6, 0, TAU);
      ctx.fill();
      const tail = r * (2.2 + 5 * k);
      const tg = ctx.createLinearGradient(x, 0, x + tail, 0);
      tg.addColorStop(0, alpha(lighten(c.accent, 0.45), 0.5 * k));
      tg.addColorStop(1, alpha(c.accent, 0));
      ctx.fillStyle = tg;
      ctx.fillRect(x, y - 1.4, tail, 2.8);
      if (k > 0.72) {
        ctx.beginPath();
        for (let s = 0; s < 4; s++) {
          const a = s * Math.PI / 2 + 0.4;
          ctx.moveTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4);
          ctx.lineTo(x + Math.cos(a) * r * (2.4 + 1.1 * k), y + Math.sin(a) * r * (2.4 + 1.1 * k));
        }
        ctx.strokeStyle = alpha(lighten(c.accent, 0.7), 0.7 * k);
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
    drawElectron(ctx, c, x, y, r, { wake: k });
  }
  return { realPast, ghostPast };
}

/** A chip naming the two speeds, for the beats that show the wire. */
export function conductionChips(ctx, c, rig, o = {}) {
  if (rig.I <= 0.001) return;
  if (o.push) pill(ctx, c, o.push, o.x ?? 552, o.y ?? 30, { bg: c.accent, size: 15 });
  if (o.drift) pill(ctx, c, o.drift, o.x ?? 552, o.y2 ?? 88, { bg: c.s1, size: 14 });
}

/** The cut-open copper wire: a copper sleeve, the lattice inside it, and the
 *  few free electrons among it. The heat tint is the one thing that
 *  can go red. */
export function drawChannel(ctx, c, rig, t, o = {}) {
  const x0 = L.chX0, x1 = L.chX1, y0 = L.chY0, y1 = L.chY1, w = x1 - x0, h = y1 - y0;
  const hot = rig.heat;
  const body = hot >= HEAT_RED ? c.s6 : hot >= HEAT_COOL ? mix(c.wood, c.flame, 0.55) : mix(c.s8, c.s2, 0.45);
  // The sleeve: a cushion, the body, and a bright top edge.
  rr(ctx, x0, y0 + 5, w, h, 8);
  ctx.fillStyle = darken(body, 0.45);
  ctx.fill();
  rr(ctx, x0, y0, w, h, 8);
  ctx.fillStyle = body;
  ctx.fill();
  rr(ctx, x0 + 6, y0 + 2.5, w - 12, 3, 1.5);
  ctx.fillStyle = lighten(body, 0.4);
  ctx.fill();
  // The cut: a dark slot with the copper lattice showing in it.
  rr(ctx, x0 + 3, y0 + 6, w - 6, h - 12, 4);
  ctx.fillStyle = darken(body, 0.62);
  ctx.fill();
  const rows = [y0 + 9.5, y0 + 14, y0 + 18.5];
  const step = 11;
  const n = Math.floor((w - 10) / step);
  for (let r = 0; r < rows.length; r++) {
    for (let i = 0; i <= n; i++) {
      const x = x0 + 7 + i * step + (r % 2 ? step / 2 : 0);
      if (x > x1 - 6) continue;
      ctx.beginPath();
      ctx.arc(x, rows[r] + 0.7, 3.1, 0, TAU);
      ctx.fillStyle = darken(body, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, rows[r], 3.1, 0, TAU);
      ctx.fillStyle = lighten(body, r === 1 ? 0.3 : 0.1);
      ctx.fill();
    }
  }
  ctx.save();
  // Clipped to the sleeve, so a wavefront entering or leaving is cut off at the
  // end of the wire rather than trailing off into the room.
  rr(ctx, x0, y0, w, h, 8);
  ctx.clip();
  drawConduction(ctx, c, {
    x0, x1, rows: [y0 + 10.5, y0 + 15], lanes: [y0 + 10.5, y0 + 15], rig, t, n: 9, r: 3.4,
    band: [x0, y0, x1, y1], age: o.age, pulseAt: o.pulseAt, wash: 0.42, stand: 0.05,
    // at r=3.4 the two-travel story is below the size the strip can carry, and
    // all it buys there is noise; the chips name it instead
    travels: false,
  });
  ctx.restore();
  if (hot >= HEAT_COOL) {
    ctx.save();
    ctx.globalAlpha = 0.20 + 0.14 * Math.sin(t * 9);
    rr(ctx, x0 - 3, y0 - 3, w + 6, h + 6, 10);
    ctx.fillStyle = hot >= HEAT_RED ? c.s6 : c.flame;
    ctx.fill();
    ctx.restore();
  }
  if (o.label !== false) pill(ctx, c, 'copper wire, cut open', 272, y0 - 22, { bg: c.labelMuted, size: 14 });
}

/** A free electron: a blue dot with a soft halo and a highlight. `wake` 0..1 is
 *  how hard the passing push is leaning on it. A woken one swells, throws a
 *  bright ring and burns a hot centre - size and brightness, because the
 *  electron's own colour is nearly the same as the push's and hue cannot carry
 *  it. It does not move. That is the whole point. */
export function drawElectron(ctx, c, x, y, r, o = {}) {
  const k = o.wake ?? 0;
  if (k > 0.02) {
    // the ring it throws as the front reaches it
    ctx.beginPath();
    ctx.arc(x, y, r * (1.5 + 1.5 * k), 0, TAU);
    ctx.strokeStyle = alpha(lighten(c.accent, 0.5), 0.5 * k);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * (2.1 + k * 0.9), 0, TAU);
  ctx.fillStyle = alpha(c.s1, 0.2 + 0.3 * k);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * (1 + k * 0.3), 0, TAU);
  ctx.fillStyle = c.s1;
  ctx.fill();
  if (k > 0.02) {
    ctx.beginPath();
    ctx.arc(x, y, r * (0.3 + 0.34 * k), 0, TAU);
    ctx.fillStyle = alpha(lighten(c.accent, 0.8), 0.5 + 0.5 * k);
    ctx.fill();
  }
  ellipse(ctx, x - r * 0.3, y - r * 0.35, r * 0.32, r * 0.2, -0.5);
  ctx.fillStyle = lighten(c.s1, 0.55);
  ctx.fill();
}

/** The LED: a dome on a base, a halo and rays when it is lit, and a face that
 *  says how bright it is. */
export function drawLed(ctx, c, x, y, r, bright, t, o = {}) {
  if (bright > 0.02) {
    ctx.save();
    ctx.globalAlpha = 0.10 + 0.20 * bright;
    ctx.beginPath();
    ctx.arc(x, y, r * (1.45 + 0.35 * bright), 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
    if (bright > 0.5) {
      ctx.globalAlpha = 0.35 + 0.3 * bright;
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + t * 0.4;
        const r0 = r * 1.5, r1 = r * (1.75 + 0.25 * Math.sin(t * 3 + i));
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
        ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  rr(ctx, x - r * 0.9, y + r * 0.55, r * 1.8, 10, 4);
  ctx.fillStyle = darken(c.waste, 0.4);
  ctx.fill();
  rr(ctx, x - r * 0.9, y + r * 0.52, r * 1.8, 10, 4);
  ctx.fillStyle = c.waste;
  ctx.fill();
  const col = bright > 0.6 ? mix(c.warning, c.label, 0.45) : bright > 0.02 ? mix(c.warning, c.raised, 0.45) : mix(c.raised, c.labelMuted, 0.4);
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.38, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  if (r >= 14) {
    // A small face, so the lamp is a character and not a diagram dot.
    const ink = darken(col, 0.72);
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.3, y - r * 0.05, r * 0.09, r * 0.13);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    if (bright > 0.6) ctx.arc(x, y + r * 0.2, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (bright > 0.2) ctx.ellipse(x, y + r * 0.3, r * 0.16, r * 0.11, 0, 0, TAU);
    else {
      ctx.moveTo(x - r * 0.22, y + r * 0.26);
      ctx.lineTo(x + r * 0.22, y + r * 0.36);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.spin != null) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(o.spin);
    rr(ctx, -r * 1.15, -r * 0.3, r * 2.3, r * 0.6, r * 0.3);
    ctx.fillStyle = alpha(c.bgDeep, 0.35);
    ctx.fill();
    ctx.restore();
  }
}

/** One charged atom in the glass, with a face and a + or - badge. */
export function drawIon(ctx, c, sym, sign, x, y, r, t, o = {}) {
  const col = sym === 'Na' ? c.s5 : c.s3;
  const ink = darken(col, 0.76);
  ctx.beginPath();
  ctx.arc(x, y + r * 0.14, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.28, y - r * 0.02, r * 0.09, r * 0.13);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.28, r * 0.2, o.mood === 'sad' ? 1.15 * Math.PI : 0.15 * Math.PI, o.mood === 'sad' ? 1.85 * Math.PI : 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.badge !== false) chargeMark(ctx, c, sign, x + r * 1.05, y - r * 0.95, r * 0.55);
}

/** A + or - on a small disc, drawn as strokes so a moving ion never carries
 *  text (a label that moves with its thing is what the legibility check reads
 *  as a mismatched container). */
export function chargeMark(ctx, c, sign, x, y, r) {
  const col = sign === '+' ? c.warning : c.s6;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.78);
  ctx.lineWidth = Math.max(2, r * 0.34);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y);
  ctx.lineTo(x + r * 0.45, y);
  ctx.stroke();
  if (sign === '+') {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.45);
    ctx.lineTo(x, y + r * 0.45);
    ctx.stroke();
  }
}

/** A red cross drawn over a thing that has gone dead. Strokes, not text. */
export function crossMark(ctx, c, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(c.s6, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.strokeStyle = darken(c.s6, 0.7);
  ctx.lineWidth = Math.max(2.5, r * 0.32);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y - r * 0.4);
  ctx.lineTo(x + r * 0.4, y + r * 0.4);
  ctx.moveTo(x + r * 0.4, y - r * 0.4);
  ctx.lineTo(x - r * 0.4, y + r * 0.4);
  ctx.stroke();
  ctx.restore();
}

/** A whole sugar molecule: joined pale lumps, uncharged, with a face. */
export function drawMolecule(ctx, c, x, y, s, t, o = {}) {
  const col = lighten(c.glass, 0.45);
  const ink = darken(col, 0.72);
  const bob = Math.sin(t * 1.6 + (o.ph ?? 0)) * 2.2;
  const lumps = [[-0.62, 0.18, 0.62], [0.16, -0.16, 0.72], [0.72, 0.3, 0.5]];
  for (const [dx, dy, k] of lumps) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s + bob + 1.5, k * s, 0, TAU);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
  }
  for (const [dx, dy, k] of lumps) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s + bob, k * s, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ellipse(ctx, x - 0.3 * s, y - 0.5 * s + bob, 0.3 * s, 0.16 * s, -0.5);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x + sgn * 0.22 * s, y + 0.06 * s + bob, 0.08 * s, 0.11 * s);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + 0.36 * s + bob, 0.18 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The whole cell: glass, liquid, electrodes, and whatever is moving inside. */
export function drawCell(ctx, c, rig, t, o = {}) {
  const g = o.box ?? L.glass;   // a smaller box lets the explain scene draw it small
  const x0 = g.x, y0 = g.y, w = g.w, h = g.h;
  const top = y0 + 22;                     // the liquid's surface
  // Liquid first, so the glass walls sit on top of it.
  const lc = liquidCol(c, rig.glass.kind);
  rr(ctx, x0 + 5, top, w - 10, h - 27, 6);
  ctx.fillStyle = darken(lc, 0.35);
  ctx.fill();
  rr(ctx, x0 + 5, top, w - 10, h - 27, 6);
  ctx.fillStyle = lc;
  ctx.fill();
  ctx.save();
  rr(ctx, x0 + 5, top, w - 10, h - 27, 6);
  ctx.clip();
  drawCellContents(ctx, c, rig, t, { x0, top, w, h, o });
  ctx.restore();
  // Glass walls.
  ctx.beginPath();
  ctx.moveTo(x0 + 10, y0 + 4);
  ctx.lineTo(x0 + 2, y0 + 14);
  ctx.lineTo(x0 + 2, y0 + h);
  ctx.lineTo(x0 + w - 2, y0 + h);
  ctx.lineTo(x0 + w - 2, y0 + 14);
  ctx.lineTo(x0 + w - 10, y0 + 4);
  ctx.closePath();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // A highlight streak down the left wall.
  ctx.beginPath();
  ctx.moveTo(x0 + 12, y0 + 22);
  ctx.lineTo(x0 + 12, y0 + h - 14);
  ctx.strokeStyle = alpha(c.label, 0.35);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // The two electrodes, dipping into the liquid from the rim.
  for (const ex of [g.x + 122, g.x + 60]) {
    rr(ctx, ex - 4, y0 - 6, 8, 92, 3);
    ctx.fillStyle = darken(c.waste, 0.45);
    ctx.fill();
    rr(ctx, ex - 4, y0 - 8, 8, 92, 3);
    ctx.fillStyle = mix(c.waste, c.label, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, y0 + 78, 9, 0, TAU);
    ctx.fillStyle = darken(c.waste, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, y0 + 76, 9, 0, TAU);
    ctx.fillStyle = c.waste;
    ctx.fill();
    ellipse(ctx, ex - 3, y0 + 72, 3.4, 2, -0.5);
    ctx.fillStyle = lighten(c.waste, 0.4);
    ctx.fill();
  }
  // The surface line, with a small meniscus.
  ctx.beginPath();
  ctx.moveTo(x0 + 6, top + 1);
  ctx.quadraticCurveTo(x0 + w / 2, top - 4, x0 + w - 6, top + 1);
  ctx.strokeStyle = lighten(lc, 0.45);
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/** What is inside the liquid, clipped to the glass. Pure function of the clock. */
function drawCellContents(ctx, c, rig, t, box) {
  const g = rig.glass;
  const { x0, top, w, h, o } = box;
  const yLo = top + 11, yHi = top + (h - 27) - 11;
  const rowH = (yHi - yLo) / 2;
  const rnd = mulberry32(2024);
  if (g.kind === 'salt' || g.kind === 'sour' || g.kind === 'water') {
    const frac = g.kind === 'salt' ? rig.salt / SALT_MAX : Math.min(1, rig.carriers / 0.6);
    const n = rig.carriers <= 0 ? 0 : Math.round((2 + frac * 8) * (o.density ?? 1));
    const spd = rig.I <= 0.001 ? 0 : 14 + 66 * rig.I;
    const span = w - 46;
    for (let i = 0; i < n; i++) {
      const a = rnd(), b = rnd(), d = rnd();
      const y = yLo + b * rowH * 2;
      const base = x0 + 23 + a * span;
      // Which way each one goes is not a choice: the left electrode is the one
      // wired back to the battery's - post, so it is the cathode and the sodium
      // ions drift to it, and the right electrode is the anode, so the chloride
      // ions drift to that. Both travel; that is what separates the glass from
      // the wire, where only a hair's worth of shift gets anywhere.
      const na = x0 + 23 + (((base - x0 - 23 - t * spd) % span) + span) % span;
      const cl = x0 + 23 + (((base - x0 - 23 + t * spd) % span) + span) % span;
      drawIon(ctx, c, 'Na', '+', na, y, 9, t, { badge: o.badges && d > 0.4 });
      drawIon(ctx, c, 'Cl', '-', cl, y, 9, t, { badge: o.badges && d <= 0.4 });
    }
  } else if (g.kind === 'sugar') {
    // Five fixed slots, so the glass never comes up half empty or crowded.
    const slots = [[0.14, 0.12], [0.44, 0.30], [0.76, 0.10], [0.28, 0.72], [0.64, 0.74]];
    for (let i = 0; i < 5; i++) {
      const a = slots[i][0], b = slots[i][1];
      const x = x0 + 26 + a * (w - 56) + 5 * Math.sin(t * 0.7 + i * 1.3);
      const y = yLo - 6 + b * (yHi - yLo + 10);
      drawMolecule(ctx, c, x, y, 16, t, { ph: i * 1.7 });
    }
  }
}

export function liquidCol(c, kind) {
  if (kind === 'oil') return mix(c.s2, c.s8, 0.5);
  if (kind === 'sour') return mix(c.water, c.s2, 0.25);
  if (kind === 'sugar') return mix(c.water, c.glass, 0.5);
  if (kind === 'salt') return mix(c.water, c.glass, 0.25);
  return c.water;
}

/** The full rig, in board order. Every scene in the family draws this. */
export function drawRig(ctx, c, rig, t, o = {}) {
  const b = L.batt;
  // Leads: battery +, up the left, into the channel; the channel, down the
  // right, past the LED, into electrode A; electrode B back to battery -.
  drawLead(ctx, c, [[b.x + 16 + 7, b.y - 11], [b.x + 16 + 7, 150], [L.chX0, 150]]);
  drawLead(ctx, c, [[L.dropX, L.chY1], [L.dropX, L.runY], [L.elA, L.runY], [L.elA, L.glass.y]]);
  drawLead(ctx, c, [[L.elB, L.glass.y], [L.elB, L.retY], [L.retX, L.retY], [L.retX, L.benchY + 8], [b.x + 58 + 7, L.benchY + 8], [b.x + 58 + 7, b.y - 11]]);
  drawChannel(ctx, c, rig, t, { label: o.channelLabel !== false, age: o.age, pulseAt: o.pulseAt });
  drawCell(ctx, c, rig, t, o);
  drawLed(ctx, c, L.led.x, L.led.y, L.led.r, rig.bright, t, o.led ?? {});
  drawBattery(ctx, c, rig, t, { glow: o.batteryGlow });
}

/** The readout card on the right: what the LED is doing, and why. */
export function drawReadout(ctx, c, rig, t, o = {}) {
  const k = L.card;
  drawCard(ctx, c, k.x, k.y, k.w, k.h);
  pill(ctx, c, 'the LED', k.x + k.w / 2, k.y + 20, { bg: c.labelMuted, size: 14 });
  // A big reading that only changes when the learner changes something.
  const pct = Math.round(rig.bright * 100);
  const pop = o.popAt && o.popAt > 0 ? 1 + 0.18 * Math.min(1, o.popAt) : 1;
  ctx.fillStyle = rig.lit ? c.warning : mix(c.raised, c.labelMuted, 0.4);
  ctx.font = font(c, 800, Math.round(34 * pop), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${pct}%`, k.x + k.w / 2, k.y + 58);
  // A bar for the same number, so it reads at a glance.
  const bx = k.x + 14, bw = k.w - 28, by = k.y + 82, bh = 14;
  rr(ctx, bx, by, bw, bh, 7);
  ctx.fillStyle = darken(c.raised, 0.25);
  ctx.fill();
  if (rig.bright > 0.01) {
    rr(ctx, bx + 2, by + 2, Math.max(8, (bw - 4) * rig.bright), bh - 4, 5);
    ctx.fillStyle = mix(c.raised, c.warning, 0.85);
    ctx.fill();
  }
  pill(ctx, c, rig.lit ? `lit: ${rig.brightWord}` : 'lit: dark', k.x + k.w / 2, k.y + 116, { bg: rig.lit ? c.good : c.labelMuted, size: 14 });
  pill(ctx, c, `wire: ${rig.heatWord}`, k.x + k.w / 2, k.y + 144, {
    bg: rig.heatKind === 'red' ? c.s6 : rig.heatKind === 'warm' ? c.warning : c.s3, size: 14,
  });
}

/** The dial panel: the salt jar and the wire gauge, both tappable. */
export function drawDialPanel(ctx, c, rig, t, o = {}) {
  const k = L.panel;
  drawCard(ctx, c, k.x, k.y, k.w, k.h);
  pill(ctx, c, 'your dials', k.x + k.w - 14, k.y + 15, { bg: c.labelMuted, size: 13, align: 'right' });
  // Salt jar on the left.
  drawSaltJar(ctx, c, k.x + 44, k.y + 54, rig.salt, rig.glass.kind === 'salt', t);
  pill(ctx, c, `salt: ${rig.salt}`, k.x + 44, k.y + 98, { bg: rig.glass.kind === 'salt' ? c.accent : c.labelMuted, size: 14 });
  // Wire gauge on the right: three copper strands, the live one lit and ticked.
  const gx = k.x + 112;
  WIRE_IDS.forEach((id, i) => {
    const y = k.y + 42 + i * 18;
    const th = { thin: 4, normal: 8, thick: 13 }[id];
    const on = rig.wire === id;
    rr(ctx, gx, y - th / 2, 54, th, th / 2);
    ctx.fillStyle = darken(c.s8, 0.45);
    ctx.fill();
    rr(ctx, gx, y - th / 2 - 2, 54, th, th / 2);
    ctx.fillStyle = on ? mix(c.s8, c.warning, 0.4) : mix(c.s8, c.bgSurface, 0.55);
    ctx.fill();
    if (on) {
      ctx.beginPath();
      ctx.arc(gx - 8, y, 4, 0, TAU);
      ctx.fillStyle = c.accent;
      ctx.fill();
    }
  });
  pill(ctx, c, `wire: ${rig.wire}`, gx + 26, k.y + 98, { bg: c.labelMuted, size: 14 });
}

/** A little salt jar with a growing salt heap. */
export function drawSaltJar(ctx, c, x, y, level, active, t) {
  if (active && level < SALT_MAX) {
    ctx.save();
    ctx.globalAlpha = 0.30 + 0.22 * Math.sin(t * 5);
    ctx.beginPath();
    ctx.arc(x, y, 32, 0, TAU);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.restore();
  }
  rr(ctx, x - 21, y - 18 + 3, 42, 38, 7);
  ctx.fillStyle = darken(c.glass, 0.5);
  ctx.fill();
  rr(ctx, x - 21, y - 18, 42, 38, 7);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3);
  ctx.fill();
  const fill = (level / SALT_MAX) * 26;
  if (fill > 1) {
    rr(ctx, x - 17, y + 16 - fill, 34, fill, 4);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.8);
    ctx.fill();
    rr(ctx, x - 17, y + 16 - fill, 34, 3, 1.5);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  // Glass rim and a highlight streak, so the jar reads as glass.
  rr(ctx, x - 23, y - 26, 46, 8, 4);
  ctx.fillStyle = darken(c.glass, 0.35);
  ctx.fill();
  rr(ctx, x - 23, y - 28, 46, 8, 4);
  ctx.fillStyle = mix(c.glass, c.label, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 12);
  ctx.lineTo(x - 13, y + 13);
  ctx.strokeStyle = alpha(c.label, 0.45);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Kabir's "electricity is a liquid": blue fluid that flows through anything wet. */
export function drawFluidBlobs(ctx, c, pts, t, o = {}) {
  const n = o.n ?? 7;
  const rnd = mulberry32(77);
  for (let i = 0; i < n; i++) {
    const a = rnd();
    const u = (a + t * (0.22 + 0.1 * o.rate)) % 1;
    const p = pointOn(pts, u);
    const r = 4.5 + 2 * Math.sin(t * 4 + i);
    ctx.beginPath();
    ctx.arc(p[0], p[1] + 2, r * 1.15, 0, TAU);
    ctx.fillStyle = darken(c.s1, 0.4);
    ctx.fill();
    blob(ctx, p[0], p[1], r, r * 0.9, 6, 0.18, t * 3 + i);
    ctx.fillStyle = alpha(c.s1, 0.9);
    ctx.fill();
    ellipse(ctx, p[0] - r * 0.3, p[1] - r * 0.3, r * 0.28, r * 0.16, -0.5);
    ctx.fillStyle = lighten(c.s1, 0.55);
    ctx.fill();
  }
}

function pointOn(pts, u) {
  let total = 0;
  const segs = [];
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    segs.push(d);
    total += d;
  }
  let left = u * total;
  for (let i = 0; i < segs.length; i++) {
    if (left <= segs[i]) {
      const k = left / segs[i];
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    }
    left -= segs[i];
  }
  return pts[pts.length - 1];
}

export { pointOn };

// -- the six glasses on the kitchen table (for the what-if) ----------------------

/** One small cell of the kitchen test: a glass, a wire, a little LED. In the
 *  model world the wire carries Kabir's blue fluid into anything wet. */
export function drawMiniCell(ctx, c, cx, y, id, lit, model, t, o = {}) {
  const g = GLASSES[id];
  const gw = 76, gh = 74, gx = cx - gw / 2, gy = y;
  const wireY = gy - 30;
  const litCol = lit > 0.5 ? mix(c.warning, c.label, 0.4) : lit > 0.02 ? mix(c.warning, c.raised, 0.5) : mix(c.raised, c.labelMuted, 0.4);
  if (lit > 0.02) {
    ctx.save();
    ctx.globalAlpha = 0.12 + 0.22 * lit;
    ctx.beginPath();
    ctx.arc(cx + 46, wireY, 26, 0, TAU);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.restore();
  }
  // The wire over the top, and the two leads into the glass.
  const wireCol = model ? mix(c.s1, c.labelMuted, 0.25) : mix(c.s8, c.labelMuted, 0.45);
  drawLead(ctx, c, [[cx - 64, wireY], [cx + 46, wireY]], { w: 5, col: wireCol });
  drawLead(ctx, c, [[cx - 20, wireY], [cx - 20, gy + 4]], { w: 3, col: wireCol });
  drawLead(ctx, c, [[cx + 20, wireY], [cx + 20, gy + 4]], { w: 3, col: wireCol });
  if (model) drawFluidBlobs(ctx, c, [[cx - 64, wireY], [cx + 40, wireY], [cx + 20, wireY], [cx + 20, gy + 30], [cx - 20, gy + 30], [cx - 20, wireY]], t, { n: 5, rate: 1.6 });
  drawLed(ctx, c, cx + 46, wireY, 15, lit, t);
  // The liquid.
  const lc = liquidCol(c, g.kind);
  rr(ctx, gx + 3, gy + 12, gw - 6, gh - 14, 5);
  ctx.fillStyle = darken(lc, 0.35);
  ctx.fill();
  rr(ctx, gx + 3, gy + 12, gw - 6, gh - 14, 5);
  ctx.fillStyle = lc;
  ctx.fill();
  ctx.save();
  rr(ctx, gx + 3, gy + 12, gw - 6, gh - 14, 5);
  ctx.clip();
  if (model) {
    // A fluid that simply flows: it does not need carriers, which is the point.
    for (let i = 0; i < 7; i++) {
      const u = (i / 7 + t * 0.26) % 1;
      const px = gx + 10 + (gw - 20) * (0.5 + 0.4 * Math.sin(u * Math.PI * 2 + i));
      const py = gy + gh - 14 - u * (gh - 26);
      ctx.beginPath();
      ctx.arc(px, py + 2, 6.4, 0, TAU);
      ctx.fillStyle = darken(c.s1, 0.4);
      ctx.fill();
      blob(ctx, px, py, 6.2, 5.4, 6, 0.16, t * 3 + i);
      ctx.fillStyle = alpha(c.s1, 0.95);
      ctx.fill();
      ellipse(ctx, px - 2, py - 2, 1.8, 1.1, -0.5);
      ctx.fillStyle = lighten(c.s1, 0.55);
      ctx.fill();
    }
  } else if (carriersFor(id, id === 'salt' ? 2 : 0) > 0) {
    const n = Math.max(2, Math.round(8 * Math.min(1, carriersFor(id, id === 'salt' ? 2 : 0) / 0.6)));
    for (let i = 0; i < n; i++) {
      const a = mulberry32(31 + i)();
      const b = mulberry32(77 + i)();
      const px = gx + 12 + a * (gw - 24) + 5 * Math.sin(t * 1.4 + i);
      const py = gy + 24 + b * (gh - 38);
      drawIon(ctx, c, 'Na', '+', px, py, 6, t, { badge: false });
      if (carriersFor(id, id === 'salt' ? 2 : 0) > 0.1) drawIon(ctx, c, 'Cl', '-', px + 9, py + 7, 6, t, { badge: false });
    }
  }
  ctx.restore();
  // Glass walls.
  ctx.beginPath();
  ctx.moveTo(gx + 8, gy + 4);
  ctx.lineTo(gx + 1, gy + 12);
  ctx.lineTo(gx + 1, gy + gh - 2);
  ctx.lineTo(gx + gw - 1, gy + gh - 2);
  ctx.lineTo(gx + gw - 1, gy + 12);
  ctx.lineTo(gx + gw - 8, gy + 4);
  ctx.closePath();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  if (o.picked) {
    ctx.beginPath();
    ctx.arc(cx, gy + gh / 2 - 4, 52, 0, TAU);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (o.cross) crossMark(ctx, c, cx + 46, wireY, 18);
}

// -- the magnifier view, for the explain scene ----------------------------------

/** A magnified copper lattice: rows of big soft atoms with eyes, for the beats
 *  that need the wire to fill the whole frame. */
export function drawLattice(ctx, c, x, y, w, h, r, t, o = {}) {
  const col = mix(c.s8, c.s2, 0.45);
  const rows = 3;
  const cols = Math.max(3, Math.floor((w - r * 2) / (r * 2.4)) + 1);
  const sx = (w - r * 2) / (cols - 1);
  const sy = (h - r * 2) / (rows - 1);
  for (let ry = 0; ry < rows; ry++) {
    for (let cx2 = 0; cx2 < cols; cx2++) {
      const px = x + r + cx2 * sx + (ry % 2 ? sx * 0.35 : 0);
      const py = y + r + ry * sy;
      ctx.beginPath();
      ctx.arc(px, py + r * 0.14, r, 0, TAU);
      ctx.fillStyle = darken(col, 0.38);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, TAU);
      ctx.fillStyle = lighten(col, ry === 1 ? 0.12 : 0);
      ctx.fill();
      ellipse(ctx, px - r * 0.33, py - r * 0.4, r * 0.3, r * 0.17, -0.5);
      ctx.fillStyle = lighten(col, 0.5);
      ctx.fill();
      if (o.faces !== false) {
        const ink = darken(col, 0.72);
        for (const s of [-1, 1]) {
          ellipse(ctx, px + s * r * 0.26, py - r * 0.02, r * 0.08, r * 0.11);
          ctx.fillStyle = ink;
          ctx.fill();
        }
      }
    }
  }
}

/** A big electrode plate with its sign drawn as strokes. */
export function drawPlate(ctx, c, x, y, w, h, sign, col) {
  rr(ctx, x, y + 4, w, h, 8);
  ctx.fillStyle = darken(c.waste, 0.45);
  ctx.fill();
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fillRect(x + 4, y + 3, w - 8, 3);
  const cx2 = x + w / 2, cy2 = y + h / 2, r = Math.min(w, h) * 0.22;
  ctx.strokeStyle = darken(c.waste, 0.75);
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx2 - r, cy2);
  ctx.lineTo(cx2 + r, cy2);
  if (sign === '+') {
    ctx.moveTo(cx2, cy2 - r);
    ctx.lineTo(cx2, cy2 + r);
  }
  ctx.stroke();
}

/** "No charge": a circle with a bar through it, drawn as strokes. */
export function noChargeMark(ctx, c, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(c.waste, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = mix(c.raised, c.labelMuted, 0.35);
  ctx.fill();
  ctx.strokeStyle = c.s6;
  ctx.lineWidth = Math.max(2.5, r * 0.26);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y - r * 0.5);
  ctx.lineTo(x + r * 0.5, y + r * 0.5);
  ctx.stroke();
  ctx.restore();
}

/** The battery's push, big: a knob with a needle and four pips. */
export function drawKnob(ctx, c, x, y, r, frac, t, o = {}) {
  ctx.beginPath();
  ctx.arc(x, y + 4, r + 4, 0, TAU);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r + 4, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
  ctx.fill();
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.75 + (i / 3) * Math.PI * 1.5;
    const on = frac > i * 0.24;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r * 0.72), y + Math.sin(a) * (r * 0.72), on ? 6 : 4.5, 0, TAU);
    ctx.fillStyle = on ? c.warning : alpha(c.labelMuted, 0.45);
    ctx.fill();
  }
  const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66);
  ctx.strokeStyle = frac > 0.02 ? c.flame : c.labelMuted;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, TAU);
  ctx.fillStyle = c.label;
  ctx.fill();
  if (o.glow) {
    ctx.save();
    ctx.globalAlpha = 0.22 + 0.16 * Math.sin(t * 5);
    ctx.beginPath();
    ctx.arc(x, y, r + 14, 0, TAU);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.restore();
  }
}

/** The Lens window: a brass-rimmed rounded panel the magnified view sits in. */
export function drawWindow(ctx, c, x, y, w, h) {
  rr(ctx, x, y + 5, w, h, 14);
  ctx.fillStyle = darken(c.bgDeep, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = mix(c.warning, c.wood, 0.4);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, 20, 8);
  ctx.fillStyle = darken(c.bgSurface, 0.25);
  ctx.fill();
}
