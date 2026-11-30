/**
 * NeuronKit - L07-02-05. The nerve cable with its voltage-gated sodium gates,
 * its myelin sleeves, the pufferfish toxin plugs, the breathing ribcage and the
 * copper-wire race. Shared by FireTheNeuronScene-sabotage and
 * FireTheNeuronScene-sabotage-labelled. Not a scene: no scene class here.
 *
 * The model is a one-metre cable cut into SEGS spots. Each spot holds a lockout
 * timer, a local depolarisation (the poke bump) and the age of its spike. A wave
 * is a front that walks the spots, firing them; with sleeves on it only fires
 * the bare spots (the nodes of Ranvier), so it hops.
 *
 * Colours come from the theme only (StoryKit), never a hex.
 */
import {
  W, H, mix, alpha, lighten, darken, font, rr, ellipse, stadium, blob, sparkle,
  pill, popAt, leader, outBack, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';

// -- the model's own numbers -------------------------------------------------
export const REST_MV = -70;        // resting voltage, from L07-02-01
export const THRESH_MV = -55;       // sodium gates snap open at this
export const PEAK_MV = 40;          // the flip at one spot
export const POKE_MV = 20;          // a firm poke lifts a spot to -50 mV
export const AP_MS = 2.0;           // drawn width of one spot's spike
export const REFR_MS = 1.6;         // the lockout at a spot that just fired
export const BUMP_TAU_MS = 9;       // how long the poke bump lingers
export const NODE_US = 20;          // µs from gap to gap: a thousand of them make the 0.02 s

export const SEGS = 65;             // spots along the drawn cable
export const NODE_EVERY = 8;        // with sleeves, only every 8th spot is bare
export const GATE_EVERY = 8;        // one drawn channel per node of Ranvier
export const CABLE_M = 1;           // the drawn cable stands for one body length
export const SPEED_BARE = 1;        // m/s, no sleeve
export const SPEED_SLEEVED = 50;    // m/s, a fast human nerve (the ceiling is nearer 120)
export const COPPER_MPS = 2.0e8;    // m/s, a signal in copper

export const T_SLEEVED = CABLE_M / SPEED_SLEEVED;   // 0.02 s for one body length
export const T_BARE = CABLE_M / SPEED_BARE;         // 1.00 s
export const T_WIRE = CABLE_M / COPPER_MPS;        // 5 ns
export const RATIO = T_SLEEVED / T_WIRE;           // 4 million
export const TICK = '\u2713';
export const CROSS = '\u2717';
export const TIMES = '\u00d7';

/** Compact time label: 20 ms and up read in seconds, so 20 ms is 0.02 s. */
export function fmtS(ms) {
  if (ms >= 20) return `${(ms / 1000).toFixed(2)} s`;
  return fmtMs(ms);
}
export function fmtMs(ms) {
  if (ms >= 1) return `${ms.toFixed(2)} ms`;
  if (ms >= 0.001) return `${ms.toFixed(4)} ms`;
  const us = ms * 1000;
  if (us >= 1) return `${us.toFixed(2)} \u00b5s`;
  return `${(us * 1000).toFixed(0)} ns`;
}
/** 4000000 -> '4 million' */
export function bigNum(n) {
  if (n >= 1e6) return `${Math.round(n / 1e6)} million`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} thousand`;
  return String(Math.round(n));
}

// -- the three sabotages, and the healthy nerve -------------------------------
export const SABOTAGE = [
  { id: 'gates', label: 'gates', part: 'sodium gate', plug: true, refractory: true, myelin: true,
    answer: 'no message', fail: 'the gates cannot open', speed: SPEED_SLEEVED, scale: '50' },
  { id: 'lockout', label: 'lockout', part: 'refractory period', plug: false, refractory: false, myelin: true,
    answer: 'rings', fail: 'the wave runs both ways', speed: SPEED_SLEEVED, scale: '20' },
  { id: 'sleeve', label: 'sleeve', part: 'myelin', plug: false, refractory: true, myelin: false,
    answer: 'slower', fail: 'the wave crawls', speed: SPEED_BARE, scale: '1' },
];
/** The what-if key, derived so it can never drift from RATIO. */
export const RACE_ANSWER = bigNum(RATIO) + TIMES;
export const PICKS = ['no message', 'rings', 'slower'];
export const SHORT = ['sodium gate', 'lockout', 'myelin', 'vs a wire'];
export const NAILS_CHIPS = ['each part: a shape', 'every part: blockable', 'a chain of folds', 'not a wire'];
export const RATIO_PICKS = ['1 million' + TIMES, RACE_ANSWER, '100 million' + TIMES];

// -- the cable model ---------------------------------------------------------

/** One spot's spike: upstroke, fall, then the after-potential dip. */
export function apShape(ms) {
  if (ms < 0) return 0;
  const u = ms / AP_MS;
  if (u < 0.12) return Math.sin((u / 0.12) * Math.PI * 0.5);
  return Math.exp(-4.6 * (u - 0.12)) * Math.cos(3.4 * (u - 0.12));
}

export class Cable {
  constructor(n = SEGS) {
    this.n = n;
    this.fired = new Float32Array(n).fill(-1);
    this.lock = new Float32Array(n);
    this.bump = new Float32Array(n);
    this.reset();
  }

  reset(cfg = {}) {
    this.plugged = !!cfg.plugged;
    this.refractory = cfg.refractory !== false;
    this.myelin = !!cfg.myelin;
    this.fired.fill(-1);
    this.lock.fill(0);
    this.bump.fill(0);
    this.fronts = [];
    this.ms = 0;              // nerve time since the poke, frozen once the run ends
    this.fires = 0;
    this.endHits = 0;
    this.arrived = false;
    this.arrivalMs = 0;
    this.pokeAt = 0;
    return this;
  }

  /** A firm poke at spot i: a local bump, and a wave each way if the gates are free. */
  poke(i) {
    const j = Math.max(1, Math.min(this.n - 2, Math.round(i)));
    this.pokeAt = j;
    this.ms = 0;
    this.arrived = false;
    this.arrivalMs = 0;
    for (let k = -2; k <= 2; k++) {
      const q = j + k;
      if (q < 0 || q >= this.n) continue;
      this.bump[q] = Math.max(this.bump[q], POKE_MV * Math.exp(-Math.abs(k) * 0.8));
    }
    if (!this.plugged) {
      this.fronts.push({ p: j, dir: 1 });
      this.fronts.push({ p: j, dir: -1 });
    }
    return this;
  }

  fire(i) {
    if (this.myelin && i % NODE_EVERY !== 0) return;   // covered: the charge only creeps
    if (this.fired[i] >= 0) return;                     // already spiking
    this.fired[i] = 0;
    this.lock[i] = REFR_MS;
    this.fires += 1;
    if (i === this.n - 1) {
      this.endHits += 1;
      if (!this.arrived) { this.arrived = true; this.arrivalMs = this.ms; }
    }
  }

  step(dMs) {
    if (dMs <= 0) return;
    if (this.fronts.length) this.ms += dMs;
    const n = this.n;
    for (let i = 0; i < n; i++) {
      if (this.fired[i] >= 0) {
        this.fired[i] += dMs;
        if (this.fired[i] >= AP_MS * 1.8) this.fired[i] = -1;
      }
      if (this.lock[i] > 0) this.lock[i] = Math.max(0, this.lock[i] - dMs);
      if (this.bump[i] > 0) {
        this.bump[i] *= Math.exp(-dMs / BUMP_TAU_MS);
        if (this.bump[i] < 0.05) this.bump[i] = 0;
      }
    }
    if (!this.fronts.length) return;
    const mps = (((this.myelin ? SPEED_SLEEVED : SPEED_BARE) / CABLE_M) * n) / 1000;  // spots per ms
    const keep = [];
    for (const f of this.fronts) {
      const p1 = f.p + f.dir * mps * dMs;
      const a = Math.ceil(Math.min(f.p, p1) - 1e-9);
      const b = Math.floor(Math.max(f.p, p1) + 1e-9);
      let dead = false;
      for (let i = a; i <= b; i++) {
        if (i < 0 || i >= n) continue;
        if (this.myelin && i % NODE_EVERY !== 0) continue;
        if (this.refractory && this.lock[i] > 0) { dead = true; break; }
        this.fire(i);
      }
      if (this.refractory) {
        if (p1 < -0.6 || p1 > n - 1 + 0.6) dead = true;   // runs off the end and is lost
        else f.p = p1;
      } else if (p1 < -0.6) { f.p = 0; f.dir = 1; }       // no lockout: the end bounces it back
      else if (p1 > n - 0.6) { f.p = n - 1; f.dir = -1; }
      else f.p = p1;
      if (!dead) keep.push(f);
    }
    this.fronts = keep;
  }

  /** Voltage at a spot, in mV. */
  mv(i) {
    const f = this.fired[i] < 0 ? 0 : apShape(this.fired[i]);
    return REST_MV + this.bump[i] + (PEAK_MV - REST_MV) * f;
  }
  /** 0 at rest, 1 at the peak of the flip. */
  norm(i) {
    const v = (this.mv(i) - REST_MV) / (PEAK_MV - REST_MV);
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  /** Nothing left that changes: no front, no spike, no bump, no lockout. */
  settled() {
    if (this.fronts.length) return false;
    for (let i = 0; i < this.n; i++) {
      if (this.fired[i] >= 0 || this.bump[i] > 0 || this.lock[i] > 0) return false;
    }
    return true;
  }
  /** Stop the run: the fronts go, the cable falls quiet, the muscle keeps its state. */
  hush() { this.fronts.length = 0; }
  /** Spots the drawn cable marks as bare: a node, plus a little either side. */
  isBare(i) {
    return !this.myelin || i % NODE_EVERY < 3;
  }
}

// -- where everything sits ---------------------------------------------------
export const LAYOUT = {
  top: 16,
  meter: { x: 24, y: 40, w: 250, h: 126 },
  record: { x: 286, y: 40, w: 254, h: 126 },
  hintY: 186,
  soma: { x: 72, y: 220, r: 28 },
  cable: { x0: 112, x1: 470, y: 220, h: 30 },
  gap: { x0: 470, x1: 566, y: 220 },
  person: { x: 604, y: 209, s: 0.9 },
  bench: 254,
  benchLow: 490,
  chips: 292,
  card: { x: 26, y: 310, w: 628, h: 170 },
  lanes: [{ y: 66, h: 92 }, { y: 170, h: 92 }],
  laneX: 56, laneW: 568,
};


// -- backdrop and apparatus --------------------------------------------------

export function drawBackdrop(ctx, c, t, benchY = LAYOUT.bench) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 16, 664, benchY);
}

/** A lab stand: a post from the bench up to the cable, with a clamp. */
export function drawStand(ctx, c, x, yTop) {
  const y0 = LAYOUT.bench - 4, y1 = yTop;
  rr(ctx, x - 7, y0, 16, y1 - y0, 7);
  ctx.fillStyle = darken(c.stroke, 0.45);
  ctx.fill();
  rr(ctx, x - 6, y0, 12, y1 - y0, 6);
  ctx.fillStyle = c.stroke;
  ctx.fill();
  rr(ctx, x - 4, y0 + 4, 3.5, y1 - y0 - 8, 2);
  ctx.fillStyle = lighten(c.stroke, 0.4);
  ctx.fill();
  // the clamp that grips the cable
  rr(ctx, x - 15, y1 - 8, 30, 20, 6);
  ctx.fillStyle = darken(c.s5, 0.35);
  ctx.fill();
  rr(ctx, x - 14, y1 - 12, 28, 18, 6);
  ctx.fillStyle = c.s5;
  ctx.fill();
  rr(ctx, x - 10, y1 - 8, 6, 4, 2);
  ctx.fillStyle = lighten(c.s5, 0.45);
  ctx.fill();
}

/** The cell body: a blob with branches, a nucleus, and a friendly face. */
export function drawSoma(ctx, c, x, y, r, t) {
  const arm = (ax, ay, bx, by) => {
    ctx.beginPath();
    ctx.moveTo(x + ax, y + ay);
    ctx.quadraticCurveTo(x + (ax + bx) / 2, y + (ay + by) / 2 - 7, x + bx, y + by);
    ctx.strokeStyle = darken(c.s4, 0.3);
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = c.s4;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + bx, y + by, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = c.s4;
    ctx.fill();
  };
  arm(-10, -14, -34, -40);
  arm(-2, -20, -6, -52);
  arm(10, -14, 32, -42);
  arm(2, -20, 20, -56);
  blob(ctx, x, y + 3, r, r * 0.92, 7, 0.05, t * 1.4);
  ctx.fillStyle = darken(c.s4, 0.35);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.92, 7, 0.05, t * 1.4);
  ctx.fillStyle = c.s4;
  ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(c.s4, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 2, y - 1, r * 0.38, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s4, c.bgSurface, 0.35);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.32 - 3, y - r * 0.5, 4.4, 5.4);
    ctx.fillStyle = darken(c.s4, 0.85);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.32 - 4.4, y - r * 0.5 - 1.8, 1.5, 1.7);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.36, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(c.s4, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The toxin, drawn as a plug shaped for the channel's mouth. */
export function drawToxinPlug(ctx, c, x, y, s, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (glow) {
    ctx.beginPath();
    ctx.arc(0, -6, 20, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.bad, 0.18);
    ctx.fill();
  }
  rr(ctx, -4, -4, 9, 20, 4);              // the stem that goes in the mouth
  ctx.fillStyle = darken(c.bad, 0.35);
  ctx.fill();
  rr(ctx, -3, -5, 7, 18, 3);
  ctx.fillStyle = c.bad;
  ctx.fill();
  rr(ctx, -13, -18, 27, 15, 7);           // the head
  ctx.fillStyle = darken(c.bad, 0.35);
  ctx.fill();
  rr(ctx, -12, -21, 25, 14, 7);
  ctx.fillStyle = c.bad;
  ctx.fill();
  rr(ctx, -8, -19, 8, 4, 2);
  ctx.fillStyle = lighten(c.bad, 0.5);
  ctx.fill();
  sparkle(ctx, 9, -24, 4, lighten(c.bad, 0.4));
  ctx.restore();
}

function drawGate(ctx, c, x, wy, open, plug, plugT) {
  const flap = open ? 3 : 5.5;
  const lift = open ? 4 : 0;
  ctx.fillStyle = darken(c.s5, 0.35);
  rr(ctx, x - flap - 1, wy - 2 + 3, flap * 2 + 2, 5, 2);
  ctx.fill();
  ctx.fillStyle = c.s5;
  rr(ctx, x - flap, wy - 4 - lift, flap, 7 + lift, 2);
  ctx.fill();
  rr(ctx, x, wy - 4 - lift, flap, 7 + lift, 2);
  ctx.fill();
  ctx.fillStyle = lighten(c.s5, 0.45);
  rr(ctx, x - flap + 0.5, wy - 3 - lift, 2, 4 + lift, 1);
  ctx.fill();
  if (open) {
    ctx.fillStyle = c.warning;
    rr(ctx, x - 1.5, wy - 6, 3, 11, 1.5);
    ctx.fill();
  }
  if (plug > 0) {
    const s = 0.5 + 0.5 * plugT;
    ctx.save();
    ctx.translate(x, wy - 13 - (1 - plugT) * 22);
    ctx.scale(s, s);
    rr(ctx, -6.5, -7, 13, 8, 3.5);
    ctx.fillStyle = c.bad;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(-5, -1);
    ctx.quadraticCurveTo(0, -5, 5, -1);
    ctx.closePath();
    ctx.fillStyle = darken(c.bad, 0.3);
    ctx.fill();
    rr(ctx, -5, -6, 4, 5, 2);
    ctx.fillStyle = lighten(c.bad, 0.45);
    ctx.fill();
    ctx.restore();
  }
}

function drawSleeve(ctx, c, xa, xb, y, h, lift) {
  const w = xb - xa;
  const dy = -lift * 46;
  ctx.save();
  ctx.globalAlpha *= 1 - lift * 0.62;
  const top = y - h / 2 - 9 + dy, hh = h + 18;
  rr(ctx, xa, top + 4, w, hh, 8);
  ctx.fillStyle = darken(c.s2, 0.45);
  ctx.fill();
  rr(ctx, xa, top, w, hh, 8);
  ctx.fillStyle = lift > 0 ? lighten(c.s2, 0.2) : c.s2;
  ctx.fill();
  rr(ctx, xa + 4, top + 4, w - 8, 5, 2.5);
  ctx.fillStyle = lighten(c.s2, 0.35);
  ctx.fill();
  ctx.beginPath();
  for (let i = 1; i <= 2; i++) {
    const yy = top + 8 + i * 9;
    ctx.moveTo(xa + 6, yy);
    ctx.lineTo(xa + w - 6, yy);
  }
  ctx.strokeStyle = darken(c.s2, 0.22);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * The nerve cable. o: { x0, x1, y, h, cable, t, stripT, plugT, gateEvery }
 * stripT < 0 keeps every sleeve on; otherwise the sleeves are lifted off, one
 * after another, stripT seconds after the beat began.
 */
export function drawAxon(ctx, c, o) {
  const { x0, x1, y, h, cable } = o;
  const n = cable.n;
  const spot = (x1 - x0) / (n - 1);
  const xOf = (i) => x0 + i * spot;
  const top = y - h / 2, bot = y + h / 2;
  const inside = mix(c.raised, c.s2, 0.16);
  // the tube
  rr(ctx, x0 - 6, top + 4, x1 - x0 + 12, h, h / 2);
  ctx.fillStyle = darken(inside, 0.4);
  ctx.fill();
  rr(ctx, x0 - 6, top, x1 - x0 + 12, h, h / 2);
  ctx.fillStyle = inside;
  ctx.fill();
  // the flip: each lit spot fills with heat
  for (let i = 0; i < n; i++) {
    const v = cable.norm(i);
    if (v < 0.02) continue;
    const w = spot * 1.7;
    ctx.save();
    ctx.globalAlpha = 0.3 + 0.7 * v;
    ctx.fillStyle = c.warning;
    ctx.fillRect(xOf(i) - w / 2, top + 2, w, h - 4);
    if (v > 0.4) {
      ctx.fillStyle = c.flame;      // reads on a dark tube and on a pale one
      ctx.fillRect(xOf(i) - w / 2, y - 3, w, 6);
    }
    ctx.restore();
  }
  for (const f of cable.fronts) {
    const fx = xOf(Math.max(0, Math.min(n - 1, f.p)));
    for (const r of [17, 11]) {
      ctx.beginPath();
      ctx.arc(fx, y, r, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, r > 14 ? 0.2 : 0.34);
      ctx.fill();
    }
  }
  // the walls
  ctx.beginPath();
  ctx.moveTo(x0 - 4, top + 1.5);
  ctx.lineTo(x1 + 4, top + 1.5);
  ctx.moveTo(x0 - 4, bot - 1.5);
  ctx.lineTo(x1 + 4, bot - 1.5);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // ions: sodium in on the upstroke, potassium out on the fall
  for (let i = 0; i < n; i++) {
    const age = cable.fired[i];
    if (age < 0 || age > 1.1) continue;
    const x = xOf(i);
    if (age < 0.5) {
      const u = age / 0.5;
      for (let k = 0; k < 3; k++) {
        const ph = (u * 1.5 + k * 0.34) % 1;
        ellipse(ctx, x + (k - 1) * 6, top - 3 - (1 - ph) * 15, 2.2, 2.2);
        ctx.fillStyle = c.s1;
        ctx.fill();
      }
    } else {
      const u = (age - 0.5) / 0.6;
      for (let k = 0; k < 3; k++) {
        const ph = (u * 1.5 + k * 0.34) % 1;
        ellipse(ctx, x + (k - 1) * 6, bot + 3 + (1 - ph) * 13, 2, 2);
        ctx.fillStyle = c.s3;
        ctx.fill();
      }
    }
  }
  // gates in the bare stretches
  const every = o.gateEvery ?? GATE_EVERY;
  for (let i = 0; i < n; i += every) {
    if (!cable.isBare(i)) continue;
    const open = cable.fired[i] >= 0 && cable.norm(i) > 0.05;
    drawGate(ctx, c, xOf(i), top, open, cable.plugged ? (o.plugT ?? 1) : 0, o.plugT ?? 1);
  }
  // sleeves over the covered stretches
  if (cable.myelin) {
    for (let k = 0; k * NODE_EVERY + 7 < n; k++) {
      const a = xOf(k * NODE_EVERY + 3) - spot * 0.5;
      const b = xOf(k * NODE_EVERY + 7) + spot * 0.5;
      const lift = o.stripT < 0 ? 0 : Math.max(0, Math.min(1, (o.stripT - 0.18 - k * 0.07) / 0.4));
      if (lift >= 1) continue;
      drawSleeve(ctx, c, a, b, y, h, lift);
    }
  }
}

/** The gap the wave cannot jump: transmitter dots cross it when one arrives. */
export function drawSynapse(ctx, c, x0, x1, y, flux) {
  ctx.beginPath();
  ctx.moveTo(x0 + 4, y);
  ctx.lineTo(x1 - 4, y);
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let k = 0; k < 3; k++) {
    const ph = (flux * 1.2 + k * 0.34) % 1;
    if (ph < 0.02) continue;
    ellipse(ctx, x0 + 6 + ph * (x1 - x0 - 12), y, 3, 3);
    ctx.fillStyle = c.s4;
    ctx.fill();
  }
}

/** The little arrow that says: the poke goes here. */
export function drawPokeMark(ctx, c, x, y, t, hot) {
  const bob = Math.sin(t * 4) * 2;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 16 + bob);
  ctx.lineTo(x + 9, y - 16 + bob);
  ctx.lineTo(x, y - 2 + bob);
  ctx.closePath();
  ctx.fillStyle = hot ? c.warning : c.labelMuted;
  ctx.fill();
}

/**
 * The sim's person: a head over a ribcage with a diaphragm that rises when the
 * muscle gets a message. o: { twist 0..1, face 'ok'|'flat'|'strain', t }
 */
export function drawRibcage(ctx, c, x, y, s, o) {
  const sk = lighten(mix(c.s2, c.warning, 0.5), 0.24);
  const ink = darken(sk, 0.55);
  const hx = x, hy = y - 66 * s, hr = 26 * s;
  // torso
  rr(ctx, x - 38 * s, y - 38 * s + 4, 76 * s, 90 * s, 26 * s);
  ctx.fillStyle = darken(sk, 0.32);
  ctx.fill();
  rr(ctx, x - 38 * s, y - 38 * s, 76 * s, 90 * s, 26 * s);
  ctx.fillStyle = sk;
  ctx.fill();
  rr(ctx, x - 31 * s, y - 32 * s, 24 * s, 8 * s, 4 * s);
  ctx.fillStyle = lighten(sk, 0.35);
  ctx.fill();
  // ribs
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const yy = y - 16 * s + i * 12 * s;
    ctx.moveTo(x - 27 * s, yy);
    ctx.quadraticCurveTo(x, yy + 10 * s, x + 27 * s, yy);
  }
  ctx.strokeStyle = alpha(ink, 0.5);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the diaphragm: a dome that rises when the muscle gets a message
  const top = y + 8 * s - 24 * s * o.twist;
  ctx.beginPath();
  ctx.moveTo(x - 31 * s, y + 44 * s);
  ctx.quadraticCurveTo(x, top, x + 31 * s, y + 44 * s);
  ctx.closePath();
  ctx.fillStyle = darken(c.s1, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 31 * s, y + 44 * s);
  ctx.quadraticCurveTo(x, top, x + 31 * s, y + 44 * s);
  ctx.closePath();
  ctx.fillStyle = mix(c.s1, c.s7, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 30 * s, y + 43 * s);
  ctx.quadraticCurveTo(x, top + 1, x + 30 * s, y + 43 * s);
  ctx.strokeStyle = lighten(c.s1, 0.4);
  ctx.lineWidth = 3;
  ctx.stroke();
  // neck and head
  rr(ctx, x - 9 * s, hy + hr - 8 * s, 18 * s, 22 * s, 7 * s);
  ctx.fillStyle = darken(sk, 0.16);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx, hy + 4 * s, hr, 0, Math.PI * 2);
  ctx.fillStyle = darken(sk, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx, hy + 2 * s, hr, 0, Math.PI * 2);
  ctx.fillStyle = sk;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx, hy - 3 * s, hr, Math.PI * 1.04, Math.PI * 1.96);
  ctx.quadraticCurveTo(hx - 4 * s, hy - 24 * s, hx + 20 * s, hy - 12 * s);
  ctx.closePath();
  ctx.fillStyle = darken(ink, 0.05);
  ctx.fill();
  rr(ctx, hx - 17 * s, hy - 19 * s, 12 * s, 5 * s, 2.5 * s);
  ctx.fillStyle = lighten(sk, 0.4);
  ctx.fill();
  // face
  const ey = hy + 1 * s;
  for (const sg of [-1, 1]) {
    const ex = hx + sg * 10 * s;
    if (o.face === 'strain') {
      ctx.beginPath();
      ctx.moveTo(ex - 6 * s, ey - 4 * s);
      ctx.lineTo(ex + 6 * s, ey + 4 * s);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, 6 * s, 6.8 * s);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, ex + 1.6 * s, ey + 1 * s, 3.2 * s, 3.5 * s);
      ctx.fillStyle = darken(ink, 0.5);
      ctx.fill();
      ellipse(ctx, ex - 1.6 * s, ey - 2.4 * s, 1.5 * s, 1.5 * s);
      ctx.fillStyle = c.label;
      ctx.fill();
    }
  }
  for (const sg of [-1, 1]) {
    ellipse(ctx, hx + sg * 17 * s, ey + 8 * s, 5 * s, 3 * s);
    ctx.fillStyle = alpha(darken(sk, 0.2), 0.4);
    ctx.fill();
  }
  const my = hy + 16 * s;
  if (o.face === 'strain') {
    rr(ctx, hx - 9 * s, my - 6 * s, 18 * s, 12 * s, 4 * s);
    ctx.fillStyle = darken(ink, 0.35);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i <= 2; i++) {
      const xx = hx - 4 * s + i * 4 * s;
      ctx.moveTo(xx, my - 5 * s);
      ctx.lineTo(xx, my + 5 * s);
    }
    ctx.strokeStyle = sk;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (o.face === 'flat') {
    ctx.beginPath();
    ctx.moveTo(hx - 8 * s, my);
    ctx.lineTo(hx + 8 * s, my);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(hx, my - 5 * s, 8 * s, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** One race lane on a panel. o: { x, y, w, h, name, col, scale, why, u, done, streak } */
export function drawLaneCard(ctx, c, o) {
  drawCard(ctx, c, o.x, o.y, o.w, o.h);
  pill(ctx, c, o.name, o.x + 16, o.y + 20, { bg: o.col, size: 15, align: 'left' });
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.scale, o.x + o.w - 16, o.y + 20);
  pill(ctx, c, o.why, o.x + 16, o.y + 76, { bg: c.labelMuted, size: 14, align: 'left' });
  const tx = o.x + 16, tw = o.w - 32, ty = o.y + 44, th = 14;
  rr(ctx, tx, ty, tw, th, th / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
  ctx.fill();
  const ux = tx + 6 + (tw - 12) * Math.max(0, Math.min(1, o.u));
  if (o.streak) {
    for (let k = 1; k <= 3; k++) {
      const bx = ux - k * 13;
      if (bx <= tx + 4) break;
      ellipse(ctx, bx, ty + th / 2, 3.4, 3.4);
      ctx.fillStyle = k === 1 ? c.warning : alpha(c.warning, 0.55);
      ctx.fill();
    }
  }
  if (o.done) {
    rr(ctx, ux - 7, ty - 6, 14, th + 12, 7);
    ctx.fillStyle = darken(c.good, 0.3);
    ctx.fill();
    rr(ctx, ux - 6, ty - 8, 12, th + 12, 6);
    ctx.fillStyle = c.good;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(ux, ty + th / 2, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(o.col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ux, ty - 1, 7, 0, Math.PI * 2);
    ctx.fillStyle = o.col;
    ctx.fill();
  }
  // the finish post
  rr(ctx, tx + tw - 3, ty - 7, 6, th + 14, 3);
  ctx.fillStyle = c.labelMuted;
  ctx.fill();
}

/** A tick or a cross badge, drawn with strokes so no font has to supply a glyph. */
export function drawMark(ctx, c, x, y, r, ok) {
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(ok ? c.good : c.bad, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y + r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.4);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.4, y - r * 0.4);
    ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4);
    ctx.lineTo(x - r * 0.4, y + r * 0.4);
  }
  ctx.stroke();
}

/** A tile in the readout card: a muted head and one big value. */
export function readoutTile(ctx, c, x, y, w, h, head, value, col, mark) {
  drawCard(ctx, c, x, y, w, h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(head, x + 16, y + 22);
  ctx.fillStyle = col;
  ctx.font = font(c, 800, 26, true);
  ctx.fillText(value, x + 16, y + h - 26);
  if (mark) drawMark(ctx, c, x + w - 24, y + h - 26, 11, mark.ok);
}

/**
 * The readout card. o: { x, y, w, h, head, tiles: [{head, value, col, mark}],
 * verdict: { text, col } | null, age }
 */
export function drawReadout(ctx, c, o) {
  const b = o;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, b.head, b.x + 14, b.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
  const n = b.tiles.length;
  const gap = 16, pad = 16;
  const tw = (b.w - pad * 2 - gap * (n - 1)) / n;
  b.tiles.forEach((tl, i) => {
    const x = b.x + pad + i * (tw + gap);
    const p = i === 0 ? null : popAt(b.age ?? 0, 0.25 * i);
    ctx.save();
    if (p) ctx.globalAlpha *= p.alpha;
    readoutTile(ctx, c, x, b.y + 50, tw, 80, tl.head, tl.value, tl.col, tl.mark);
    ctx.restore();
  });
  if (b.verdict) {
    const p = popAt(b.age ?? 0, 0.45);
    if (p) pill(ctx, c, b.verdict.text, b.x + b.w / 2, b.y + b.h - 24, { bg: b.verdict.col, size: 15, ...p });
  }
}

/** The width a pill() will take for this text, measured with the real font. */
export function pillW(ctx, c, text, size = 14) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 24;
  ctx.restore();
  return w;
}

/** A row of chips chained by measured width, so nothing can overlap. */
export function chipRow(ctx, c, items, x, y, align = 'left') {
  ctx.save();
  ctx.font = font(c, 800, 14);
  let total = 0;
  for (const it of items) total += ctx.measureText(it.text).width + 24 + 8;
  total = Math.max(0, total - 8);
  let cx = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  for (const it of items) {
    const p = pill(ctx, c, it.text, cx, y, { bg: it.bg, size: 14, align: 'left' });
    cx += p.w + 8;
  }
  ctx.restore();
  return total;
}

/** The voltmeter the lesson already gave us, with its probe on the poke spot. */
export function drawMeter(ctx, c, o) {
  const { x, y, w, h } = o;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'voltmeter', x + 14, y + 18, { bg: c.s7, size: 14, align: 'left' });
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 24, true);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${o.mv > 0 ? '+' : ''}${Math.round(o.mv)} mV`, x + w - 16, y + 38);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.fillText(o.at, x + 16, y + 38);
  const lo = -85, hi = 50;
  const bx = x + 20, bw = w - 40, by = y + 66, bh = 20;
  const at = (mv) => bx + ((Math.max(lo, Math.min(hi, mv)) - lo) / (hi - lo)) * bw;
  rr(ctx, bx, by, bw, bh, bh / 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
  ctx.fill();
  const nx = at(o.mv);
  rr(ctx, Math.min(bx, nx), by, Math.abs(nx - bx) + 0.5, bh, bh / 2);
  ctx.fillStyle = mix(c.bgSurface, o.mv > THRESH_MV ? c.warning : c.s1, 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(at(THRESH_MV), by - 7);
  ctx.lineTo(at(THRESH_MV), by + bh + 7);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(nx, by + bh / 2, 8, 0, Math.PI * 2);
  ctx.fillStyle = o.mv > THRESH_MV ? c.warning : c.s1;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(nx, by + bh / 2, 2.8, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('-70', bx, by + bh + 14);
  ctx.textAlign = 'center';
  ctx.fillText(`gate at ${THRESH_MV}`, bx + bw / 2, by + bh + 14);
  ctx.textAlign = 'right';
  ctx.fillText('+40', bx + bw, by + bh + 14);
}

/** A slow tortoise, for the beat about a body length taking a whole second. */
export function drawTortoise(ctx, c, x, y, s, t) {
  const sk = mix(c.s3, c.wood, 0.35);
  for (const dx of [-26, -6, 12, 28]) {           // legs
    rr(ctx, x + dx * s, y + 12 * s, 9 * s, 16 * s, 4 * s);
    ctx.fillStyle = darken(sk, 0.3);
    ctx.fill();
    rr(ctx, x + dx * s - 1, y + 10 * s, 9 * s, 16 * s, 4 * s);
    ctx.fillStyle = sk;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x + 2 * s, y + 2 * s, 36 * s, 24 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 2 * s, y, 34 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = c.wood;
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(x - 18 * s + i * 14 * s, y - 2 * s, 8 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.wood, 0.2);
    ctx.fill();
  }
  rr(ctx, x - 2 * s, y - 2 * s, 22 * s, 9 * s, 4 * s);
  ctx.fillStyle = lighten(c.wood, 0.3);
  ctx.fill();
  // head
  ctx.beginPath();
  ctx.arc(x + 40 * s, y - 8 * s, 12 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(sk, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 40 * s, y - 10 * s, 11 * s, 0, Math.PI * 2);
  ctx.fillStyle = sk;
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + 44 * s, y - 13 * s, 3.4 * s, 3.8 * s);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, x + 45 * s, y - 12.4 * s, 1.8 * s, 2 * s);
    ctx.fillStyle = darken(sk, 0.6);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x + 46 * s, y - 5 * s, 4 * s, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.strokeStyle = darken(sk, 0.55);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  // a sweat drop: it cannot get away
  ctx.beginPath();
  ctx.moveTo(x + 30 * s, y - 26 * s + Math.sin(t * 3) * 2);
  ctx.quadraticCurveTo(x + 35 * s, y - 18 * s, x + 30 * s, y - 16 * s);
  ctx.quadraticCurveTo(x + 25 * s, y - 18 * s, x + 30 * s, y - 26 * s);
  ctx.fillStyle = lighten(c.s1, 0.3);
  ctx.fill();
}

/**
 * The running record card. o: { x, y, w, h, rows: [{ label, text, col, done }] }
 * A row with a result gets a tick; the row being run glows.
 */
export function drawRecord(ctx, c, o) {
  drawCard(ctx, c, o.x, o.y, o.w, o.h);
  pill(ctx, c, 'your runs', o.x + 14, o.y + 18, { bg: c.s1, size: 14, align: 'left' });
  o.rows.forEach((r, i) => {
    const ry = o.y + 48 + i * 20;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = r.done ? c.label : c.labelMuted;
    ctx.font = font(c, r.done ? 800 : 700, 15);
    ctx.fillText(r.label, o.x + 18, ry);
    ctx.textAlign = 'right';
    if (r.text) {
      ctx.fillStyle = r.col;
      ctx.font = font(c, 800, 15);
      ctx.fillText(r.text, o.x + o.w - 26, ry);
      ctx.beginPath();
      ctx.moveTo(o.x + o.w - 18, ry);
      ctx.lineTo(o.x + o.w - 14, ry + 4);
      ctx.lineTo(o.x + o.w - 8, ry - 5);
      ctx.strokeStyle = c.good;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    } else {
      ctx.fillStyle = r.hot ? c.accent : c.labelMuted;
      ctx.font = font(c, r.hot ? 800 : 700, 14);
      ctx.fillText(r.hot ? 'running' : 'not yet', o.x + o.w - 18, ry);
    }
  });
}

/**
 * The forced-prediction board of a what-if setup beat. Each row is one question
 * with three short options; the learner taps one, so every row can be committed
 * before the dial unlocks. o: { x, y, w, h, rows: [{ label, options, pick }], hit }
 * `hit` is filled with the design-space rects of every option chip.
 */
export function drawPredictBoard(ctx, c, o) {
  drawCard(ctx, c, o.x, o.y, o.w, o.h);
  pill(ctx, c, o.head || 'predict first', o.x + 14, o.y + 20, { bg: c.headCol || c.warning, size: 14, align: 'left' });
  o.rows.forEach((r, i) => {
    const ry = o.y + 54 + i * 30;
    pill(ctx, c, r.label, o.x + 18, ry, { bg: c.label, size: 14, align: 'left' });
    let cx = o.x + 160;
    r.options.forEach((opt) => {
      const on = r.pick === opt;
      const p = pill(ctx, c, opt, cx, ry, { bg: on ? c.accent : c.labelMuted, size: 14, align: 'left' });
      if (o.hit) o.hit.push({ x: p.x0, y: p.y0, w: p.w, h: p.h, row: i, text: opt });
      cx = p.x0 + p.w + 8;
    });
    if (r.mark) drawMark(ctx, c, o.x + o.w - 24, ry, 11, !!r.mark.ok);
    else if (r.pick == null) {
      ctx.fillStyle = c.label;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', o.x + o.w - 18, ry);
    }
  });
}

/** A small icon for one part of the nerve: the gate, the lockout, the sleeve. */
export function drawPartIcon(ctx, c, kind, x, y, col) {
  if (kind === 'gate') {
    rr(ctx, x - 27, y - 5, 54, 10, 5);                    // the wall
    ctx.fillStyle = mix(c.bgSurface, c.s5, 0.3);
    ctx.fill();
    rr(ctx, x - 12, y - 18, 8, 28, 4);                    // the two channel flaps
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x + 4, y - 18, 8, 28, 4);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x - 9, y - 15, 3, 22, 1.5);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
    ctx.beginPath();                                      // the toxin, plugged in
    ctx.moveTo(x, y + 12);
    ctx.lineTo(x - 8, y - 1);
    ctx.quadraticCurveTo(x, y - 8, x + 8, y - 1);
    ctx.closePath();
    ctx.fillStyle = c.bad;
    ctx.fill();
    rr(ctx, x - 11, y - 11, 22, 11, 5);
    ctx.fillStyle = c.bad;
    ctx.fill();
  } else if (kind === 'lock') {
    ctx.beginPath();
    ctx.arc(x, y - 4, 13, Math.PI, 0);
    ctx.strokeStyle = col;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
    rr(ctx, x - 17, y - 4, 34, 25, 8);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, x - 16, y - 8, 32, 25, 8);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x - 10, y - 4, 8, 5, 2.5);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y + 4, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  } else {
    rr(ctx, x - 27, y - 4, 54, 10, 5);                    // the bare cable
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
    ctx.fill();
    rr(ctx, x - 25, y - 18, 30, 38, 8);                  // the sleeve, with a bare gap after it
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, x - 24, y - 21, 28, 38, 8);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x - 20, y - 17, 20, 6, 3);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 14, y + 1, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
}

/** The three-lessons board. o: { x, y, w, h, items: [{ name, sub, kind, col }], age } */
export function drawLessonCards(ctx, c, o) {
  const n = o.items.length;
  const gap = 16;
  const w = (o.w - gap * (n - 1)) / n;
  o.items.forEach((it, i) => {
    const p = popAt(o.age ?? 0, 0.3 + i * 0.25);
    if (!p) return;
    const x = o.x + i * (w + gap);
    ctx.save();
    ctx.globalAlpha *= p.alpha;
    drawCard(ctx, c, x, o.y, w, o.h);
    drawPartIcon(ctx, c, it.kind, x + w / 2, o.y + o.h * 0.36, it.col);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.name, x + w / 2, o.y + o.h * 0.66);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(it.sub, x + w / 2, o.y + o.h * 0.85);
    ctx.restore();
  });
}
