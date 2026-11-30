/**
 * BalloonKit - L02-02-01 "Four balloons at the neck": pairs tied at one knot
 * that push each other apart, and the same numbers drawn as electron clouds.
 * Not a scene: nothing here extends StoryScene.
 *
 * The model is real geometry, not a table of answers. Each pair is a unit vector
 * on a sphere; every two pairs repel (1/d^2, projected onto the tangent plane),
 * and a run relaxes to the arrangement that spreads them furthest apart. Two
 * pairs end at 180 degrees, three at 120, four at 109.5 - the corners of a
 * pyramid - from any start, on any seed (checked over eight seeds each). The
 * balloons and the clouds are the same model drawn two ways, which is the whole
 * point the lesson is making.
 *
 * Pairs (repulsion on) and Drift (repulsion off: Kabir's world) expose the same
 * tiny surface - n, u, spin, step(d), busy - so one set of drawings serves the
 * three scenes in this folder.
 */
import {
  pill, rr, ellipse, blob, sparkle, font, mix, alpha, darken, lighten, mulberry32, outBack, leader, drawCard, drawShelf,
} from '../shared/StoryKit.js';

// -- Geometry and layout ---------------------------------------------------------

/** How far the 3D rig is tipped towards the viewer, so depth reads as depth. */
export const TILT = 0.34;
export const DEPTH = 0.2;           // how much nearer means bigger
export const PAIRS = [2, 3, 4];

/** What the three settled arrangements are, in the words the slide uses. */
export const SHAPE = {
  2: { deg: 180, name: 'opposite ways', look: 'a straight line' },
  3: { deg: 120, name: 'a flat Y', look: 'a flat Y' },
  4: { deg: 109, name: 'a pyramid', look: 'a pyramid' },
};

/** The pose each settled run eases into: a line, a flat Y, a pyramid. */
const CANON = {
  2: [[1, 0, 0], [-1, 0, 0]],
  3: [[0, 1, 0], [0.866, -0.5, 0], [-0.866, -0.5, 0]],
  4: [[0, 1, 0], [0.943, -0.333, 0], [-0.471, -0.333, 0.816], [-0.471, -0.333, -0.816]],
};

export const R_NECK = 48;           // knot to the mouth of a balloon
export const CLOUD_R = 21;          // radius of one drawn cloud
export const LAY = {
  card: { x: 24, y: 58, w: 632, h: 334 },
  knot: { x: 340, y: 252 },
  peg: { x: 340, y: 88 },
  angle: { x: 28, y: 96, w: 176, h: 150 },
  counts: { y: 430, x: 224, gap: 62 },
  hintY: 474,
  log: { x: 486, y: 96, w: 152, h: 214 },
};
/** The three tappable count chips, chained by measured width like every other row. */
export function countChipX(i) { return LAY.counts.x + i * LAY.counts.gap; }

export const PAIR_COL = (c, i) => [c.s1, c.s2, c.s3, c.s4][i % 4];

// -- Small vector maths -----------------------------------------------------------

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function nrm(v) {
  const m = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / m, v[1] / m, v[2] / m];
}
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function scl(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

function rot3(M, v) {
  return [
    M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
    M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
    M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
  ];
}
/** The rotation that carries the frame (e1,e2,e3) onto (f1,f2,f3): M = F E^T. */
function frameMap(e1, e2, e3, f1, f2, f3) {
  const F = [f1, f2, f3], E = [e1, e2, e3];
  const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 3; k++) M[i][j] += F[k][i] * E[k][j];
    }
  }
  return M;
}

/** Angle between two directions, in degrees. */
export function angleDeg(a, b) {
  return (Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * 180) / Math.PI;
}

/** Where a 3D direction lands on the card, and how big it looks from here. */
export function proj(u, spin, cx, cy, R = R_NECK, tilt = TILT) {
  const cs = Math.cos(spin), sn = Math.sin(spin);
  const X = u[0] * cs + u[2] * sn;
  const Z = -u[0] * sn + u[2] * cs;
  const Y2 = u[1] * Math.cos(tilt) - Z * Math.sin(tilt);
  const Z2 = u[1] * Math.sin(tilt) + Z * Math.cos(tilt);
  const s = 1 + DEPTH * Z2;
  return { x: cx + X * R * s, y: cy - Y2 * R * s, s, depth: Z2 };
}

/** The tightest angle in the arrangement, and the pair that makes it. */
export function tightest(u) {
  let deg = 181, pair = [0, 1];
  for (let i = 0; i < u.length; i++) {
    for (let j = i + 1; j < u.length; j++) {
      const a = angleDeg(u[i], u[j]);
      if (a < deg) { deg = a; pair = [i, j]; }
    }
  }
  return { deg, pair };
}

// -- The model: pairs that push apart ---------------------------------------------

const SUB = 2;                       // relaxation substeps per 16.7 ms frame
const STEP = 0.05;
const DAMP = 0.92;
const UPRIGHT_S = 0.8;               // the slide into the tidy pose

export class Pairs {
  constructor(n = 4, seed = 11) {
    this.spin = 0;
    this.spinTo = 0;
    this.setCount(n, seed);
  }

  /** Tie n pairs at the knot: all bunched up, waiting to be released. */
  setCount(n, seed = 11) {
    this.n = n;
    this.rnd = mulberry32(seed);
    this.u = [];
    const base = [0.42, 0.72, 0.55];
    for (let i = 0; i < n; i++) {
      this.u.push(nrm([
        base[0] + (this.rnd() - 0.5) * 0.95,
        base[1] + (this.rnd() - 0.5) * 0.95,
        base[2] + (this.rnd() - 0.5) * 0.95,
      ]));
    }
    this.phase = 'tied';
    this.up = 0;
    this.tgt = null;
    this._spinStep();
  }

  release() { if (this.phase === 'tied') this.phase = 'pushing'; }
  nudge() { this.spinTo += 0.7; }
  get busy() {
    return this.phase === 'pushing' || this.phase === 'settling' || Math.abs(this.spinTo - this.spin) > 0.002;
  }
  get resting() { return this.phase === 'rest'; }
  /** Rounded so the chip holds still: the legibility check hates changing text. */
  get deg() { return Math.round(tightest(this.u).deg); }
  /** A label for "is this the same shape as the one over there?". */
  get shape() { return this.u.map((u) => u.map((v) => Math.round(v * 4) / 4).join(',')).sort().join('|'); }

  _spinStep(d = 0.016) {
    const gap = this.spinTo - this.spin;
    if (Math.abs(gap) < 0.002) { this.spin = this.spinTo; return; }
    this.spin += gap * Math.min(1, d * 12);
  }

  step(d) {
    this._spinStep(d);
    if (this.phase === 'pushing') this._relax(d);
    else if (this.phase === 'settling') this._upright(d);
  }

  _relax(d) {
    const iters = Math.max(1, Math.round(d * 60) * SUB);
    const k = 2.2 / (this.n - 1);
    let motion = 1;
    for (let it = 0; it < iters; it++) {
      const F = this.u.map(() => [0, 0, 0]);
      for (let i = 0; i < this.n; i++) {
        for (let j = i + 1; j < this.n; j++) {
          const dx = this.u[i][0] - this.u[j][0];
          const dy = this.u[i][1] - this.u[j][1];
          const dz = this.u[i][2] - this.u[j][2];
          const dd = Math.hypot(dx, dy, dz);
          if (dd < 1e-5) continue;
          const g = k / (dd * dd + 0.35) / dd;
          F[i][0] += dx * g; F[i][1] += dy * g; F[i][2] += dz * g;
          F[j][0] -= dx * g; F[j][1] -= dy * g; F[j][2] -= dz * g;
        }
      }
      motion = 0;
      for (let i = 0; i < this.n; i++) {
        const u = this.u[i], f = F[i];
        const fd = dot(f, u);
        const n = nrm([u[0] + DAMP * STEP * (f[0] - fd * u[0]),
          u[1] + DAMP * STEP * (f[1] - fd * u[1]),
          u[2] + DAMP * STEP * (f[2] - fd * u[2])]);
        motion = Math.max(motion, Math.hypot(n[0] - u[0], n[1] - u[1], n[2] - u[2]));
        this.u[i] = n;
      }
      if (motion < 8e-5) break;
    }
    if (motion < 8e-5) {
      this.tgt = this._poseTargets();
      this.up = 0;
      this.phase = 'settling';
    }
  }

  /** Match each settled direction to the pose that shows it best, then the rotation. */
  _poseTargets() {
    const canon = CANON[this.n];
    const pairs = this.u.map((u) => {
      let best = canon[0], bd = -2;
      for (const q of canon) {
        const d = dot(u, q);
        if (d > bd) { bd = d; best = q; }
      }
      return [u, best];
    });
    const e1 = nrm(pairs[0][0]);
    let second = pairs[1];
    for (const p of pairs.slice(1)) {
      if (Math.hypot(...cross(e1, p[0])) > Math.hypot(...cross(e1, second[0]))) second = p;
    }
    const e2 = nrm(sub(second[0], scl(e1, dot(second[0], e1))));
    const e3 = cross(e1, e2);
    const f1 = nrm(pairs[0][1]);
    const f2 = nrm(sub(second[1], scl(f1, dot(second[1], f1))));
    const f3 = cross(f1, f2);
    const M = frameMap(e1, e2, e3, f1, f2, f3);
    return this.u.map((u) => nrm(rot3(M, u)));
  }

  _upright(d) {
    this.up = Math.min(1, this.up + d / UPRIGHT_S);
    const e = outBack(this.up);
    this.u = this.u.map((u, i) => nrm(lerp3(u, this.tgt[i], Math.min(1, e))));
    if (this.up >= 1) {
      this.u = this.tgt;
      this.up = 1;
      this.phase = 'rest';
    }
  }
}

// -- The model: pairs that do not push apart (Kabir's world) ----------------------

export class Drift {
  constructor(n = 4, seed = 5) {
    this.spin = 0;
    this.spinTo = 0;
    this.n = n;
    this.rnd = mulberry32(seed);
    this.u = [];
    this.v = [];
    this.goal = [];
    this.crossed = 0;
    this.phase = 'rest';
    this._was = new Array(64).fill(0);
    this._j = 0;
    this.tie(n, seed);
  }

  /** Four pairs bunched at the nucleus, before anything pushes. */
  tie(n = this.n, seed = 5) {
    this.n = n;
    this.rnd = mulberry32(seed + n);
    this.u = [];
    this.v = [];
    this.goal = [];
    this.crossed = 0;
    this._was = new Array(64).fill(0);
    this._j = 0;
    for (let i = 0; i < n; i++) {
      this.u.push(nrm([this.rnd() - 0.5, this.rnd() - 0.4, this.rnd() - 0.5]));
      this.v.push([0, 0, 0]);
      this.goal.push([0, 1, 0]);
    }
    this.phase = 'rest';
    this._spinStep();
  }

  /**
   * A shove. Nothing pushes the pairs apart in this world, so each one is sent
   * off on its own heading: they cross each other on the way, bunch up wherever
   * the last shove left them, and stay there. That jumble is the whole result.
   */
  nudge() {
    for (let i = 0; i < this.n; i++) {
      this.goal[i] = nrm([this.rnd() - 0.5, (this.rnd() - 0.5) * 0.7, this.rnd() - 0.5]);
      this.v[i] = [
        (this.rnd() - 0.5) * 2.6,
        (this.rnd() - 0.5) * 2.2,
        (this.rnd() - 0.5) * 2.6,
      ];
    }
    this._was = new Array(64).fill(0);
    this._j = 1;
    this.phase = 'drifting';
  }

  nudgeSpin() { this.spinTo += 0.7; }
  get busy() {
    return this.phase === 'drifting' || Math.abs(this.spinTo - this.spin) > 0.002;
  }
  get resting() { return this.phase === 'rest'; }
  /** A label for "is this the same shape as the one over there?". */
  get shape() { return this.u.map((u) => u.map((v) => Math.round(v * 4) / 4).join(',')).sort().join('|'); }

  _spinStep(d = 0.016) {
    const gap = this.spinTo - this.spin;
    if (Math.abs(gap) < 0.002) { this.spin = this.spinTo; return; }
    this.spin += gap * Math.min(1, d * 12);
  }

  step(d) {
    this._spinStep(d);
    if (this.phase !== 'drifting') return;
    this._j *= Math.pow(0.22, d);      // the wander fades, so the drift can end
    let moving = 0;
    for (let i = 0; i < this.n; i++) {
      const u = this.u[i], v = this.v[i];
      // a slow pull towards this pair's own heading: no pair holds the others off
      const g = sub(this.goal[i], u);
      const gd = dot(g, u);
      const pull = [g[0] - gd * u[0], g[1] - gd * u[1], g[2] - gd * u[2]];
      const j = this._j * 0.09;
      const nv = [
        (v[0] + pull[0] * 2.8) * 0.955 + (this.rnd() - 0.5) * j,
        (v[1] + pull[1] * 2.8) * 0.955 + (this.rnd() - 0.5) * j,
        (v[2] + pull[2] * 2.8) * 0.955 + (this.rnd() - 0.5) * j,
      ];
      const n = nrm([u[0] + nv[0] * d, u[1] + nv[1] * d, u[2] + nv[2] * d]);
      this.v[i] = nv;
      this.u[i] = n;
      moving = Math.max(moving, Math.hypot(nv[0], nv[1], nv[2]));
    }
    // with nothing pushing them apart, two of them can cross straight through
    for (let i = 0; i < this.n; i++) {
      for (let j = i + 1; j < this.n; j++) {
        const k = i * 8 + j;
        const now = Math.hypot(...sub(this.u[i], this.u[j]));
        if (this._was[k] > 0.35 && now <= 0.35) this.crossed++;
        this._was[k] = now;
      }
    }
    if (moving < 0.04) {
      this.phase = 'rest';
      this.v = this.v.map(() => [0, 0, 0]);
    }
  }
}

// -- Drawing ----------------------------------------------------------------------

/** The knot: a small tied nub of string, cushion shade and one highlight. */
export function drawKnot(ctx, c, x, y, r = 11, col = c.wood) {
  ellipse(ctx, x, y + r * 0.28, r * 1.05, r * 0.9, 0);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.86, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.32, r * 0.34, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

/** The peg on the wall the knot hangs from, and the string that holds it. */
export function drawPeg(ctx, c, x, y) {
  rr(ctx, x - 13, y - 5, 26, 11, 5);
  ctx.fillStyle = darken(c.wood, 0.4);
  ctx.fill();
  rr(ctx, x - 14, y - 7, 26, 11, 5);
  ctx.fillStyle = c.wood;
  ctx.fill();
  rr(ctx, x - 10, y - 5, 18, 3, 2);
  ctx.fillStyle = lighten(c.wood, 0.5);
  ctx.fill();
}

export function drawString(ctx, c, x, y0, y1, t, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = darken(c.wood, 0.3);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y0);
  for (let i = 1; i <= 6; i++) {
    const k = i / 6;
    ctx.lineTo(x + Math.sin(k * 3.1 + t * 0.6) * 2.2 * (1 - k), y0 + (y1 - y0) * k);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * The shell the pairs all sit on: the equator of the sphere the model lives on,
 * which is why turning the rig moves the ends in and out of it.
 */
export function drawShell(ctx, c, x, y, R = R_NECK, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, R, R * Math.sin(TILT), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** The nucleus: the Lens says a dot, so it is a dot, with a face. */
export function drawNucleus(ctx, c, x, y, r = 13, t = 0) {
  ellipse(ctx, x, y + r * 0.22, r, r, 0);
  ctx.fillStyle = darken(c.s6, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, r, r, 0);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.3, r * 0.2, -0.5);
  ctx.fillStyle = lighten(c.s6, 0.55);
  ctx.fill();
  const blink = Math.sin(t * 1.1) > 0.96 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.34, y - r * 0.05, r * 0.15 * blink, r * 0.2 * blink);
    ctx.fillStyle = darken(c.s6, 0.72);
    ctx.fill();
  }
}

/**
 * One balloon: flat body, one darker cushion underneath, one lighter highlight,
 * and a face, because balloons want to be looked at. Drawn in its own transform;
 * every label on this canvas is drawn outside it, in world coordinates.
 */
export function drawBalloon(ctx, c, x, y, ang, s, col, t = 0, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  const a = o.alpha ?? 1;
  ctx.globalAlpha *= a;
  const body = (g) => {
    g.beginPath();
    g.moveTo(0, -7);
    g.quadraticCurveTo(16, -12, 30, -18.5);
    g.arc(40, 0, 18.5, -Math.PI * 0.52, Math.PI * 0.52);
    g.quadraticCurveTo(16, 12, 0, 7);
    g.closePath();
  };
  ctx.save();
  ctx.translate(3, 4);
  body(ctx);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  ctx.restore();
  body(ctx);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, 30, -9, 8.5, 4.2, -0.42);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  // knot of the balloon's own neck
  rr(ctx, -3, -6.5, 7, 13, 3.5);
  ctx.fillStyle = darken(col, 0.22);
  ctx.fill();
  if (o.face !== false) {
    const sq = o.strain ?? 0;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      if (sq > 0.4) {
        ctx.moveTo(46 + sgn * 5, -6);
        ctx.lineTo(46 + sgn * 1, -1.5);
        ctx.strokeStyle = darken(col, 0.7);
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ellipse(ctx, 46 + sgn * 5, -4, 2.4, 3);
        ctx.fillStyle = darken(col, 0.72);
        ctx.fill();
      }
    }
    ctx.beginPath();
    ctx.arc(51, 3, 5, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * One electron cloud: a blurry region, drawn as stacked translucent lobes with
 * the pair of electrons inside it. Nothing here is a solid outline - that is the
 * whole claim the Lens makes.
 */
export function drawCloud(ctx, c, x, y, ang, s, col, t = 0, o = {}) {
  const a = o.alpha ?? 1;
  const r = CLOUD_R * s;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y);
  ctx.rotate(ang);
  const lobe = (g, k, wob) => {
    blob(g, 0, 0, r * k * 1.15, r * k * 0.92, 7, wob, t * 0.6);
  };
  const layers = [[1.3, 0.06], [1.14, 0.09], [1, 0.13], [0.86, 0.17], [0.72, 0.22], [0.58, 0.28], [0.44, 0.36], [0.3, 0.46], [0.16, 0.66]];
  for (let i = 0; i < layers.length; i++) {
    lobe(ctx, layers[i][0], 0.05);
    ctx.fillStyle = alpha(col, layers[i][1]);
    ctx.fill();
  }
  // the pair itself, sitting where the cloud is densest
  for (const sx of [-1, 1]) {
    const ex = sx * r * 0.26, ey = -r * 0.04 + sx * r * 0.16;
    ellipse(ctx, ex, ey + 0.8, 4.4, 4.4);
    ctx.fillStyle = darken(col, 0.62);
    ctx.fill();
    ellipse(ctx, ex, ey, 3.8, 3.8);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * An s cloud: one round region, no lobes. The pair is set well out from the
 * centre, because the caller paints the nucleus (r = 14) on top of this, and a
 * pair tucked close in would finish under it where no one can see it.
 */
export function drawSCloud(ctx, c, x, y, r, col, t = 0, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  const layers = [[1.12, 0.07], [1, 0.1], [0.88, 0.14], [0.76, 0.18], [0.64, 0.23], [0.5, 0.3], [0.36, 0.4], [0.2, 0.6]];
  for (const [k, al] of layers) {
    blob(ctx, x, y, r * k, r * k * 0.96, 7, 0.08, t * 0.6);
    ctx.fillStyle = alpha(col, al);
    ctx.fill();
  }
  for (let i = 0; i < 2; i++) {
    const ex = x + (i ? 19 : -19), ey = y + (i ? 10 : -10);
    ellipse(ctx, ex, ey + 0.8, 5, 5);
    ctx.fillStyle = darken(col, 0.62);
    ctx.fill();
    ellipse(ctx, ex, ey, 4.4, 4.4);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.restore();
}

/** A p pair: two lobes on opposite sides of the nucleus. */
export function drawPCloud(ctx, c, x, y, r, col, t = 0, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  ctx.rotate(o.ang ?? 0);
  for (const sx of [-1, 1]) {
    const cx = sx * r * 0.6;
    const layers = [[1, 0.09], [0.84, 0.15], [0.68, 0.23], [0.52, 0.32], [0.34, 0.48], [0.18, 0.7]];
    for (const [k, al] of layers) {
      blob(ctx, cx, 0, r * k * 0.7, r * k * 0.92, 7, 0.07, t * 0.6 + sx);
      ctx.fillStyle = alpha(col, al);
      ctx.fill();
    }
    const ex = cx + sx * 3, ey = 2;
    ellipse(ctx, ex, ey + 0.8, 5, 5);
    ctx.fillStyle = darken(col, 0.62);
    ctx.fill();
    ellipse(ctx, ex, ey, 4.4, 4.4);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.restore();
}

/** Book I's rings: the way of counting, drawn as dashed shells with dots on them. */
export function drawRings(ctx, c, x, y, counts, t = 0, o = {}) {
  const rs = o.rs ?? [17, 31, 45];
  const a = o.a ?? 0.8;
  for (let i = 0; i < rs.length; i++) {
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(x, y, rs[i], 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, a);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    const m = Math.min(counts[i] ?? 1, 6);
    for (let j = 0; j < m; j++) {
      const ang = (j / m) * Math.PI * 2 + t * (0.5 - i * 0.12);
      ctx.save();
      ctx.globalAlpha *= a;
      ellipse(ctx, x + Math.cos(ang) * rs[i], y + Math.sin(ang) * rs[i], 4.2, 4.2);
      ctx.fillStyle = i === rs.length - 1 ? c.warning : c.labelMuted;
      ctx.fill();
      ctx.restore();
    }
  }
}

/** The dashed triangle the three lower ends of a pyramid stand on. */
export function drawBaseTriangle(ctx, c, pts, a = 1) {
  if (pts.length < 3) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.setLineDash([6, 7]);
  ctx.strokeStyle = alpha(c.accent, 0.8);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/**
 * The angle mark between two ends: a dashed line out along each of them and the
 * arc that joins the two, so the arc never floats free of the pair it measures.
 */
export function drawAngleArc(ctx, c, a, b, cx, cy, r, col, al = 1) {
  const a0 = Math.atan2(a.y - cy, a.x - cx);
  let a1 = Math.atan2(b.y - cy, b.x - cx);
  let d = a1 - a0;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  ctx.save();
  ctx.globalAlpha *= al;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  for (const ang of [a0, a0 + d]) {
    ctx.moveTo(cx + Math.cos(ang) * (r - 12), cy + Math.sin(ang) * (r - 12));
    ctx.lineTo(cx + Math.cos(ang) * (r + 8), cy + Math.sin(ang) * (r + 8));
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, a0, a0 + d, d < 0);
  ctx.stroke();
  ctx.restore();
}

/** A shove: the two-headed arrow that says "these two push each other". */
export function pushArrow(ctx, c, x1, y1, x2, y2, col, a = 1) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const head = 9;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1 + Math.cos(ang) * head, y1 + Math.sin(ang) * head);
  ctx.lineTo(x2 - Math.cos(ang) * head, y2 - Math.sin(ang) * head);
  ctx.stroke();
  for (const [px, py, s] of [[x1, y1, 1], [x2, y2, -1]]) {
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(ang + 0.5) * head * s, py + Math.sin(ang + 0.5) * head * s);
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(ang - 0.5) * head * s, py + Math.sin(ang - 0.5) * head * s);
    ctx.stroke();
  }
  ctx.restore();
}

/** A tick or a cross, drawn rather than typed, beside a chip. */
export function drawTick(ctx, c, x, y, col, s = 1) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.5 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 5 * s, y);
  ctx.lineTo(x - 1 * s, y + 4.5 * s);
  ctx.lineTo(x + 6 * s, y - 5 * s);
  ctx.stroke();
  ctx.restore();
}

export function drawCross(ctx, c, x, y, col, s = 1) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 5 * s, y - 5 * s);
  ctx.lineTo(x + 5 * s, y + 5 * s);
  ctx.moveTo(x + 5 * s, y - 5 * s);
  ctx.lineTo(x - 5 * s, y + 5 * s);
  ctx.stroke();
  ctx.restore();
}

/**
 * The whole rig at the knot: balloons or clouds (or one fading into the other),
 * and back the projected points so a scene can arc or triangle them.
 * The balloon is drawn mouth-first from its projected point, so it reaches a
 * little further out than a cloud of the same direction; R differs to match.
 */
export function drawRig(ctx, c, model, o = {}) {
  const {
    x, y, t = 0, spin = model.spin, balloonAlpha = 1, cloudAlpha = 1,
    Rb = R_NECK - 28, Rc = R_NECK + 16, bs = 0.88,
  } = o;
  const P = model.u.map((u) => proj(u, spin, x, y, Rb));
  P.forEach((p, i) => {
    const ang = Math.atan2(p.y - y, p.x - x);
    const col = PAIR_COL(c, i);
    if (balloonAlpha > 0.01) {
      drawBalloon(ctx, c, p.x, p.y, ang, p.s * bs, col, t,
        { alpha: balloonAlpha, strain: model.phase === 'pushing' ? 1 : 0 });
    }
    if (cloudAlpha > 0.01) {
      const q = proj(model.u[i], spin, x, y, Rc);
      drawCloud(ctx, c, q.x, q.y, Math.atan2(q.y - y, q.x - x), q.s, col, t, { alpha: cloudAlpha });
    }
  });
  return P;
}

export { rr, ellipse, blob, sparkle, pill, font, mix, alpha, darken, lighten, outBack, leader, drawCard, drawShelf };
