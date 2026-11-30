/**
 * RutherfordKit - the black box, the two models of the atom inside it, the
 * particle physics that separates them, and the detector ring that reads the
 * result. Shared by RutherfordBoxScene (observe), -results (explain) and
 * -slider (what-if). Not a scene: no class export here, only helpers and the
 * Beam model class.
 *
 * The physics (one positive particle, one positive target):
 *   Both models hold the SAME total positive charge Q at the same place (the
 *   target is one gold atom, drawn big). The only difference is how it is
 *   spread, and the model that spreads it decides the field:
 *     nuclear   (all of Q in a tiny core):  a = Q/r^2, softened over SOFT px
 *     pudding   (Q spread over a ball of radius R): a = Q r/R^3 inside, Q/r^2 outside
 *   A uniform ball's field grows from nothing at the centre, so it can only
 *   nudge a fast particle (about 5 degrees at the very most here); a
 *   concentrated core's field is enormous close in, so a near-axis particle is
 *   thrown far off line and a head-on one is turned right round. Both models
 *   hold the same Q at the same place and fire the same particle: the ONLY thing
 *   that changes is the distribution. Against this core a particle turns back
 *   only once about 95% of Q is inside it, which is the what-if's finding.
 *
 * Numbers (the scene's own; the slide gives the 1 in 8000):
 *   particle speed 300 px/s, coupling A = 2.4 v^2, core softening 7 px,
 *   target radius 58 px, beam half-width 96 px, 1000 particles a round,
 *   a full trial is 8 rounds = 8000 particles, one of which the sim aims dead
 *   centre (stated on the Lens card) so a 1-in-8000 event can be seen at all.
 */
import {
  rr, ellipse, blob, sparkle, pill, font, mix, alpha, lighten, darken,
  mulberry32, drawShelf, drawCard,
} from '../shared/StoryKit.js';

// -- Layout -----------------------------------------------------------------------

export const BOX = { x0: 40, y0: 98, x1: 452, y1: 432 };
export const AIM = { x: 288, y: 266, R: 58 };        // the target: centre, and the ball's radius
export const RING_R = 148;                           // the detector ring
export const MUZZLE = { x: 104, y: AIM.y };
export const CARD = { x: 466, y: 140, w: 200 };
export const GUN_W = 34;

export const V0 = 430;                               // px/s, one particle's speed
const COUPLE = 2.4 * V0 * V0;
const SOFT = 7;                                      // px, the core's softening
export const BEAM_HALF = 96;                         // impact parameters run -96..+96
export const PER_ROUND = 1000;
export const ROUNDS_PER_TRIAL = 8;
export const TRIAL = PER_ROUND * ROUNDS_PER_TRIAL;   // 8000
export const AIM_SLOT = TRIAL - 1;                   // the particle aimed dead centre
export const BACK_DEG = 150;                         // exits beyond this either way: straight back
export const BINS = 36;                              // the ring's 10-degree sectors
export const RUN_S = 1.9;                            // one round of 1000, on screen
export const RUN_GAP = 0.85;                         // the stream is spread over this long
export const STREAM_S = 1.8;                         // a small visible stream
export const STREAM_GAP = 0.7;
export const DRAWN = 30;                             // particles drawn out of a round of 1000

export const MODEL_NAME = { pudding: 'plum pudding', nuclear: 'nuclear model' };
export const MODEL_CONC = { pudding: 0, nuclear: 1 };

// -- The field --------------------------------------------------------------------

/** Field strength (acceleration per unit mass) of the target at distance r, for a given concentration. */
export function chargeAt(conc, r) {
  const point = 1 / (r * r + SOFT * SOFT);
  const ball = r < AIM.R ? r / (AIM.R * AIM.R * AIM.R) : 1 / (r * r);
  return conc * point + (1 - conc) * ball;
}

/** Acceleration on a particle at (x, y): away from the target (both charges positive). */
export function accel(conc, x, y, out) {
  const dx = x - AIM.x, dy = y - AIM.y;
  const r = Math.hypot(dx, dy) || 1e-6;
  const a = COUPLE * chargeAt(conc, r);
  out[0] = (a * dx) / r;
  out[1] = (a * dy) / r;
  return out;
}

const A1 = [0, 0];
const DT = 1 / 300;
const STEPS = 1400;

/**
 * Fire one particle at impact parameter b (px above or below the target's centre)
 * and follow it to the ring. Returns { pts, ang, back, len } where ang is the
 * exit direction in degrees from straight ahead, and back means it returned.
 * pts is decimated (every third step) when keep is false.
 */
export function traceOne(conc, b, o = {}) {
  const keep = o.keep !== false;
  let x = MUZZLE.x, y = AIM.y + b, vx = V0, vy = 0;
  const pts = keep ? [[x, y]] : null;
  const lim = RING_R * RING_R;
  let n = 0;
  for (; n < STEPS; n++) {
    accel(conc, x, y, A1);
    vx += A1[0] * DT;
    vy += A1[1] * DT;
    x += vx * DT;
    y += vy * DT;
    if (keep && n % 3 === 2) pts.push([x, y]);
    const dx = x - AIM.x, dy = y - AIM.y;
    if (dx * dx + dy * dy >= lim && vx * dx + vy * dy > 0) break;
  }
  if (keep) pts.push([x, y]);
  const ang = (Math.atan2(vy, vx) * 180) / Math.PI;
  return { pts, ang, back: Math.abs(ang) > BACK_DEG, len: n * DT };
}

// -- The deflection table (so 1000 particles cost 129 traces) ------------------------

const TABLE_N = 129;
const TABLES = new Map();

/** Exit angle for every impact parameter, sampled densely near b = 0. */
export function deflectTable(conc) {
  const key = Math.round(conc * 100);
  let tab = TABLES.get(key);
  if (tab) return tab;
  const bs = new Float64Array(TABLE_N), ang = new Float64Array(TABLE_N);
  for (let i = 0; i < TABLE_N; i++) {
    const b = BEAM_HALF * (i / (TABLE_N - 1)) ** 2;
    bs[i] = b;
    ang[i] = traceOne(key / 100, b, { keep: false }).ang;
  }
  tab = { key, bs, ang };
  TABLES.set(key, tab);
  return tab;
}

/** Exit angle for one impact parameter, from the table. Signed: above the axis tilts up. */
export function lookup(tab, b) {
  const u = Math.sqrt(Math.min(1, Math.abs(b) / BEAM_HALF)) * (TABLE_N - 1);
  const i = Math.min(TABLE_N - 2, Math.floor(u));
  return (tab.ang[i] + (tab.ang[i + 1] - tab.ang[i]) * (u - i)) * Math.sign(b || 1);
}

/**
 * Impact parameter for particle `g` of the whole trial. One in 8000 is aimed
 * dead centre (that is the 1 in 8000 the slide states, and the Lens card says
 * the sim aims it); the rest are spread over the beam with a hole in the middle.
 */
export function impactFor(g) {
  if (g === AIM_SLOT) return 0;
  const rnd = mulberry32((g * 2654435761) ^ 0x5eed);
  const u = rnd();
  const s = rnd() < 0.5 ? -1 : 1;
  return s * (3.4 + (BEAM_HALF - 3.4) * u);
}

/** Which 10-degree ring sector an exit angle lands in. Sector 0 is straight ahead. */
export function binOf(ang) {
  let a = Math.round(ang / 10);
  if (a < 0) a += BINS;
  if (a >= BINS) a -= BINS;
  return a;
}

/** A sector is in the back zone if a particle landed there coming home (150 to 210 degrees). */
export const isBackBin = (i) => i >= 15 && i <= 21;

// -- The beam model -------------------------------------------------------------------

/**
 * Firing rounds at the target, and the ring's tally. One Beam per model: the
 * observe scene holds two, so the two counts can be compared side by side.
 *   fireRound()      a thousand particles, aimed by their slot in the trial
 *   fireStream(n)    n particles you can actually watch, one of them aimed
 *   step(d)          advances playback; returns 'round' or 'stream' at the end
 *   busy             a round or a stream is still playing
 */
export class Beam {
  constructor(conc = 0, seed = 3) {
    this.conc = conc;
    this.tab = null;          // built on the first fireStream/fireRound
    this.seed = seed;
    this.tally = { fired: 0, back: 0, rounds: 0, bins: new Array(BINS).fill(0) };
    this.play = null;
    this.u = 0;
  }

  reset() {
    this.conc = 0;
    this.tab = null;
    this.tally = { fired: 0, back: 0, rounds: 0, bins: new Array(BINS).fill(0) };
    this.play = null;
    this.u = 0;
  }

  setConc(conc) {
    this.conc = conc;
    this.tab = deflectTable(conc);
  }

  get busy() { return this.play != null && this.u < this.play.dur; }

  /** A round of a thousand. Only the sampled particles are traced for drawing. */
  fireRound() {
    if (!this.tab) this.setConc(this.conc);
    const base = this.tally.rounds * PER_ROUND;
    const parts = [];
    let back = 0;
    for (let j = 0; j < PER_ROUND; j++) {
      const g = base + j;
      const aimed = g === AIM_SLOT;
      const b = impactFor(g);
      const ang = aimed ? traceOne(this.conc, 0, { keep: false }).ang : lookup(this.tab, b);
      this.tally.bins[binOf(ang)]++;
      if (Math.abs(ang) > BACK_DEG) back++;
      if (j % Math.round(PER_ROUND / DRAWN) === 0 || aimed) {
        parts.push({ b, aimed, at: (j / PER_ROUND) * RUN_GAP, tr: null, ang });
      }
    }
    this.tally.fired += PER_ROUND;
    this.tally.rounds += 1;
    this.tally.back += back;
    this._play(parts, RUN_S, back);
    return back;
  }

  /** A stream small enough to watch particle by particle. */
  fireStream(n = 22, opts = {}) {
    if (!this.tab) this.setConc(this.conc);
    const parts = [];
    const slot = opts.aimedSlot ?? 3;
    for (let j = 0; j < n; j++) {
      const aimed = j === slot;
      const b = aimed ? 0 : impactFor(97 + j * 13);
      parts.push({ b, aimed, at: (j / Math.max(1, n)) * (opts.stagger ?? STREAM_GAP), tr: null, ang: 0 });
    }
    this._play(parts, opts.dur ?? STREAM_S, 0, true);
  }

  _play(parts, dur, back, keepPaths = false) {
    for (const p of parts) if (keepPaths || p.aimed || p.tr == null) p.tr = traceOne(this.conc, p.b, { keep: true });
    this.play = { dur, parts, back, done: false, conc: this.conc };   // which setting fired it
    this.u = 0;
  }

  /** Advance the playback. Returns 'round'/'stream' on the frame it finishes. */
  step(d) {
    if (!this.play) return null;
    if (this.u >= this.play.dur) return null;
    this.u = Math.min(this.play.dur, this.u + d);
    if (this.u >= this.play.dur) {
      this.play.done = true;
      return this.play.parts.length > DRAWN ? 'round' : 'stream';
    }
    return null;
  }
}

// -- Drawing -------------------------------------------------------------------------

const BRASS = (c) => mix(c.wood, c.s2, 0.55);

/** The black box, cut open: a brass frame, a glass front, a wooden bench. */
export function drawBox(ctx, c, t) {
  const { x0, y0, x1, y1 } = BOX;
  // Bench under it.
  drawShelf(ctx, c, 16, 504, y1 + 2);
  // Glass inside, with the box's own soft light around the target.
  rr(ctx, x0, y0, x1 - x0, y1 - y0, 14);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.07);
  ctx.fill();
  ctx.save();
  rr(ctx, x0, y0, x1 - x0, y1 - y0, 14);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(AIM.x, AIM.y, RING_R, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.s5, 0.05);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(AIM.x, AIM.y, RING_R * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.s4, 0.045);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 18, y1 - 40);
  ctx.lineTo(x0 + 130, y0 + 8);
  ctx.lineTo(x0 + 176, y0 + 8);
  ctx.lineTo(x0 + 64, y1 - 40);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.07);
  ctx.fill();
  ctx.restore();
  // Brass frame.
  const br = BRASS(c);
  rr(ctx, x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10, 17);
  ctx.strokeStyle = darken(br, 0.45);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, x0, y0, x1 - x0, y1 - y0, 14);
  ctx.strokeStyle = br;
  ctx.lineWidth = 8;
  ctx.stroke();
  // Corner plates and bolts.
  for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * 4, cy + sy * 44);
    ctx.lineTo(cx + sx * 4, cy + sy * 4);
    ctx.lineTo(cx + sx * 44, cy + sy * 4);
    ctx.strokeStyle = lighten(br, 0.25);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + sx * 20, cy + sy * 20, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(br, 0.4);
    ctx.fill();
  }
  // The cut: the lid is off, and the cut edge is dashed.
  ctx.save();
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.moveTo(x0 + 12, y0 - 2);
  ctx.lineTo(x1 - 12, y0 - 2);
  ctx.strokeStyle = alpha(c.labelMuted, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** The source: a brass cannon on a stand, with a coil and a lit muzzle. `kick` is its recoil. */
export function drawGun(ctx, c, t, kick = 0, hot = 0) {
  const x = MUZZLE.x - 24 - kick * 10;
  const y = MUZZLE.y;
  const br = BRASS(c);
  ctx.save();
  // Stand and shadow.
  ellipse(ctx, x - 12, y + 62, 46, 10);
  ctx.fillStyle = alpha(c.bgDeep, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 62);
  ctx.lineTo(x - 24, y + 20);
  ctx.lineTo(x - 4, y + 20);
  ctx.lineTo(x + 6, y + 62);
  ctx.closePath();
  ctx.fillStyle = darken(br, 0.3);
  ctx.fill();
  // Barrel: cushion, body, highlight.
  rr(ctx, x - 52, y - 25 + 5, 80, 50, 12);
  ctx.fillStyle = darken(br, 0.45);
  ctx.fill();
  rr(ctx, x - 52, y - 25, 80, 50, 12);
  ctx.fillStyle = br;
  ctx.fill();
  rr(ctx, x - 44, y - 18, 56, 10, 5);
  ctx.fillStyle = alpha(lighten(br, 0.55), 0.75);
  ctx.fill();
  // Breech at the back.
  ellipse(ctx, x - 52, y, 13, 25);
  ctx.fillStyle = lighten(br, 0.2);
  ctx.fill();
  ellipse(ctx, x - 52, y, 6, 12);
  ctx.fillStyle = darken(br, 0.55);
  ctx.fill();
  // Coil rings round the barrel near the muzzle.
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x + 4 + i * 9, y, 5, 27, 0, 0, Math.PI * 2);
    ctx.strokeStyle = i % 2 ? lighten(c.s1, 0.35) : c.s1;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // The muzzle: a dark hole with the beam's light in it.
  ellipse(ctx, x + 26, y, 8, 21);
  ctx.fillStyle = darken(br, 0.6);
  ctx.fill();
  const k = 0.55 + 0.45 * Math.sin(t * 7) + hot;
  ellipse(ctx, x + 26, y, 5.5 * Math.min(1.4, k), 14 * Math.min(1.4, k));
  ctx.fillStyle = c.accent;
  ctx.fill();
  ellipse(ctx, x + 26, y, 16 * Math.min(1.5, k), 26 * Math.min(1.5, k));
  ctx.fillStyle = alpha(c.accent, 0.16 * Math.min(1.4, k));
  ctx.fill();
  ctx.restore();
}

/**
 * The target: the positive charge, spread (conc 0) or concentrated (conc 1), and
 * the electron cloud around it. Electrons are drawn as a likelihood speckle, not
 * as rings, and they stand further out as the core tightens.
 */
export function drawTarget(ctx, c, x, y, R, conc, t, o = {}) {
  const k = Math.max(0, Math.min(1, conc));
  const glow = o.glow ?? 1;
  // The spread charge: a soft ball that shrinks and fades as the charge tightens.
  const ballR = R * (0.96 - 0.6 * k);
  if (ballR > 3) {
    const body = mix(c.bgSurface, c.s4, 0.62);
    ctx.save();
    ctx.globalAlpha *= (0.45 + 0.55 * (1 - k)) * glow;
    blob(ctx, x, y + 4, ballR, ballR, 9, 0.05, t * 0.6);
    ctx.fillStyle = darken(body, 0.45);
    ctx.fill();
    blob(ctx, x, y, ballR, ballR, 9, 0.05, t * 0.6);
    ctx.fillStyle = body;
    ctx.fill();
    // Fruit in the pudding: darker specks of the same stuff.
    const rnd = mulberry32(5);
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2, rr2 = Math.sqrt(rnd()) * ballR * 0.82;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2, 3 + 4 * rnd(), 0, Math.PI * 2);
      ctx.fillStyle = alpha(darken(body, 0.5), 0.5);
      ctx.fill();
    }
    ellipse(ctx, x - ballR * 0.34, y - ballR * 0.36, ballR * 0.3, ballR * 0.19, -0.5);
    ctx.fillStyle = alpha(lighten(c.s4, 0.6), 0.65);
    ctx.fill();
    blob(ctx, x, y, ballR, ballR, 9, 0.05, t * 0.6);
    ctx.strokeStyle = alpha(lighten(c.s4, 0.35), 0.7);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  // The concentrated core: tiny, hard, bright.
  const cr = o.coreR ?? R * (0.04 + 0.04 * k);
  ctx.save();
  ctx.globalAlpha *= glow;
  ctx.beginPath();
  ctx.arc(x, y, cr * 2.2, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.s4, 0.13 + 0.12 * k);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, cr * 1.5, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.s4, 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + cr * 0.18, cr, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s4, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, cr, 0, Math.PI * 2);
  ctx.fillStyle = k > 0.25 ? lighten(c.s4, 0.35 * k) : c.s4;
  ctx.fill();
  // The protons inside it, when the core is drawn big enough to hold them.
  // They sit packed and still: protons in a nucleus do not orbit, and this
  // course has already been burned once by drawing electrons on rings.
  if (o.protons && cr > 7) {
    const pr = cr * 0.27;
    for (let i = 0; i < 3; i++) {
      const a = 0.5 + (i / 3) * Math.PI * 2;
      const px = x + Math.cos(a) * cr * 0.5, py = y + Math.sin(a) * cr * 0.5;
      ctx.beginPath();
      ctx.arc(px, py + pr * 0.18, pr, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s4, 0.5);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.s4, c.s2, 0.45);
      ctx.fill();
      ellipse(ctx, px - pr * 0.3, py - pr * 0.34, pr * 0.36, pr * 0.22, -0.6);
      ctx.fillStyle = lighten(c.s2, 0.55);
      ctx.fill();
    }
    // The core's own rim, over the top, so the protons look packed inside it.
    ctx.beginPath();
    ctx.arc(x, y, cr, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(lighten(c.s4, 0.5), 0.75);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (cr > 4) {
    ellipse(ctx, x - cr * 0.3, y - cr * 0.32, cr * 0.3, cr * 0.2, -0.5);
    ctx.fillStyle = lighten(c.s4, 0.7);
    ctx.fill();
  }
  // A face on the core once it is a core: it is the hard little thing that bites.
  if (!o.protons && k > 0.55 && cr > 5) {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * cr * 0.34, y - cr * 0.05, cr * 0.1, cr * 0.15);
      ctx.fillStyle = darken(c.s4, 0.75);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + cr * 0.3, cr * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(c.s4, 0.7);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
  if (o.cloud === false) return;
  // The electron cloud: a speckle of likely places, no rings.
  const cloud = R * (0.45 + 0.5 * k);
  const n = o.speckle ?? 54;
  const rnd = mulberry32(11);
  ctx.save();
  ctx.globalAlpha *= glow;
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    const rr2 = Math.sqrt(rnd()) * cloud;
    const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2;
    const w = 0.25 + 0.5 * (1 - rr2 / cloud);
    ctx.beginPath();
    ctx.arc(px, py, (1.4 + 2.4 * w) * (n > 80 ? 1.15 : 1), 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.18 + 0.5 * w);
    ctx.fill();
  }
  // Three electrons you can see, sitting in the cloud.
  for (let i = 0; i < 3; i++) {
    const [px, py] = electronPos(x, y, R, k, t, i);
    const r = R > 90 ? 9 : 6.5;
    ctx.beginPath();
    ctx.arc(px, py, r * 1.7, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s1, 0.14);
    ctx.fill();
    drawElectron(ctx, c, px, py, r, i === 1);
  }
  ctx.restore();
}

/** The soft pool of light an atom stands in, so it is not a shape on a void. */
export function drawAtomAura(ctx, c, x, y, r, tint) {
  for (let i = 8; i >= 1; i--) {
    ctx.beginPath();
    ctx.arc(x, y, (r * i) / 8, 0, Math.PI * 2);
    ctx.fillStyle = alpha(tint, 0.017);
    ctx.fill();
  }
}

/** Where the i-th drawn electron sits at time t, so a label can point at the real one. */
export function electronPos(x, y, R, conc, t, i) {
  const cloud = R * (0.45 + 0.5 * conc);
  const a = t * (0.5 + i * 0.2) * (i % 2 ? -1 : 1) + i * 2.1;
  const rad = cloud * (0.5 + 0.32 * (((i * 7) % 3) / 2));
  return [x + Math.cos(a) * rad, y + Math.sin(a) * rad];
}

/** One negative particle: a light dot with a highlight and, at this size, a face. */
export function drawElectron(ctx, c, x, y, r, face) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.14, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s1, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(c.s1, 0.6);
  ctx.fill();
  if (face) {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.3, y - r * 0.02, r * 0.11, r * 0.15);
      ctx.fillStyle = darken(c.s1, 0.75);
      ctx.fill();
    }
  }
}

/** One fired particle at (x, y): a bright head with a short streak behind it. */
export function drawParticle(ctx, c, x, y, dx, dy, col, r = 5) {
  const n = Math.hypot(dx, dy) || 1;
  const ux = dx / n, uy = dy / n;
  ctx.beginPath();
  ctx.moveTo(x - ux * r * 3.2, y - uy * r * 3.2);
  ctx.lineTo(x, y);
  ctx.strokeStyle = alpha(col, 0.5);
  ctx.lineWidth = r;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
  ctx.fillStyle = alpha(col, 0.18);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.28, y - r * 0.3, r * 0.3, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.65);
  ctx.fill();
}

/** A particle's whole path, faint, so the wobble and the bend are visible. */
export function drawPath(ctx, c, pts, col, a = 0.5) {
  if (!pts || pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = alpha(col, a);
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Position along a path at distance-parameter u in [0, 1] of the flight. */
export function along(pts, u) {
  const n = pts.length - 1;
  if (n <= 0) return [pts[0][0], pts[0][1], 0, 0];
  const f = Math.max(0, Math.min(0.9999, u)) * n;
  const i = Math.floor(f), g = f - i;
  const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
  return [ax + (bx - ax) * g, ay + (by - ay) * g, bx - ax, by - ay];
}

/**
 * The detector ring: a circle of 36 sectors, each a mark that grows with the
 * count that landed there, and the back arc (straight back) dashed in warning.
 */
export function drawRing(ctx, c, bins) {
  const { x, y } = AIM;
  let backLit = 0;
  if (bins) for (let i = 0; i < BINS; i++) if (isBackBin(i)) backLit += bins[i];
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, RING_R, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.stroke, 0.75);
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  // The back zone, where a returning particle lands: 150 to 210 degrees.
  ctx.beginPath();
  ctx.arc(x, y, RING_R, (BACK_DEG * Math.PI) / 180, ((360 - BACK_DEG) * Math.PI) / 180);
  ctx.strokeStyle = backLit ? c.warning : alpha(c.warning, 0.45);
  ctx.lineWidth = backLit ? 5 : 3;
  ctx.setLineDash([10, 8]);
  ctx.stroke();
  ctx.restore();
  if (!bins) return;
  const max = Math.max(1, ...bins);
  for (let i = 0; i < BINS; i++) {
    const n = bins[i];
    if (!n) continue;
    const a = (i * 10 * Math.PI) / 180;
    const back = isBackBin(i);
    const len = 6 + 26 * Math.sqrt(n / max);
    const ux = Math.cos(a), uy = Math.sin(a);
    const r0 = RING_R - 8, r1 = r0 - len;
    ctx.beginPath();
    ctx.moveTo(x + ux * r0, y + uy * r0);
    ctx.lineTo(x + ux * r1, y + uy * r1);
    ctx.strokeStyle = back ? c.warning : c.accent;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A flash on the back zone of the ring, where a returning particle landed. */
export function drawBackFlash(ctx, c, k) {
  if (k <= 0) return;
  const px = AIM.x - RING_R, py = AIM.y;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, k);
  ctx.beginPath();
  ctx.arc(px, py, 8 + 22 * (1 - k), 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.warning, 0.35);
  ctx.fill();
  sparkle(ctx, px, py, 10 + 14 * (1 - k), c.warning);
  ctx.restore();
}

/** The pale cone of the beam from the muzzle to the target. hot 0..1. */
export function drawBeamCone(ctx, c, hot = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(MUZZLE.x + 22, MUZZLE.y - 8);
  ctx.lineTo(AIM.x, AIM.y - BEAM_HALF * 0.52);
  ctx.lineTo(AIM.x, AIM.y + BEAM_HALF * 0.52);
  ctx.lineTo(MUZZLE.x + 22, MUZZLE.y + 8);
  ctx.closePath();
  ctx.fillStyle = alpha(c.accent, 0.045 + 0.05 * hot);
  ctx.fill();
  ctx.restore();
}

/**
 * Playback: the flying particles of a Beam, with the aimed one in warning
 * yellow so the eye can follow it. `u` is seconds into the play.
 */
export function drawPlay(ctx, c, beam) {
  const play = beam.play;
  if (!play) return;
  for (const p of play.parts) {
    const u = (beam.u - p.at) / (play.dur - p.at);
    if (u < 0 || u > 1 || !p.tr) continue;
    const [x, y, dx, dy] = along(p.tr.pts, u);
    const col = p.aimed ? c.warning : c.accent;
    if (u < 0.96) drawPath(ctx, c, p.tr.pts, col, p.aimed ? 0.55 : 0.28);
    drawParticle(ctx, c, x, y, dx, dy, col, p.aimed ? 6.5 : 4.6);
    if (p.aimed) {
      // A small face on the one being aimed dead centre.
      for (const s of [-1, 1]) {
        ellipse(ctx, x + s * 2.2, y - 0.6, 1.1, 1.5);
        ctx.fillStyle = darken(c.warning, 0.7);
        ctx.fill();
      }
    }
  }
  if (play.done) {
    for (const p of play.parts) {
      if (!p.aimed || !p.tr) continue;
      const last = p.tr.pts[p.tr.pts.length - 1];
      sparkle(ctx, last[0], last[1], 9, c.warning);
    }
  }
}

/** The record card: what the ring says. rows: [{ name, fired, back, pips }] */
export function drawRecord(ctx, c, rows, o = {}) {
  const x = CARD.x, y = CARD.y, w = CARD.w;
  const h = 56 + rows.length * 92 + 14;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title ?? 'the ring says', x + 14, y + 24, { bg: c.s5, size: 14, align: 'left' });
  let ry = y + 54;
  for (const r of rows) {
    const on = r.back > 0;
    // A tiny ring with its mark, so the card says what the ring says.
    ctx.beginPath();
    ctx.arc(x + 30, ry, 13, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x + 30 + (on ? -9 : 9), ry, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = on ? c.warning : c.accent;
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.name, x + 52, ry);
    // The count that matters, big, with what it counts. A reading from a
    // setting the dial is no longer on says so rather than going stale.
    ctx.fillStyle = r.pending ? c.labelMuted : on ? c.warning : c.label;
    ctx.font = font(c, 800, 22, true);
    ctx.textAlign = 'right';
    ctx.fillText(r.pending ? 'flying' : `${r.back} back`, x + w - 14, ry + 30);
    // The pips: one per round of a thousand, the last one in warning if that round is the one that came back.
    for (let i = 0; i < ROUNDS_PER_TRIAL; i++) {
      const px = x + 52 + i * 15;
      const lit = i < (r.pips ?? 0);
      ctx.beginPath();
      ctx.arc(px, ry + 50, 5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? (on && i === r.pips - 1 ? c.warning : c.s3) : alpha(c.labelMuted, 0.2);
      ctx.fill();
    }
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText(`${num(r.fired)} fired`, x + 52, ry + 70);
    ry += 92;
  }
  return h;
}

/** 8 000 with a thin space, so the count is readable at a glance. */
export function num(v) {
  return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** The what-if's dial: a track with a knob, its two end names, and a guess flag. */
export function drawDial(ctx, c, x, y, w, k, o = {}) {
  const track = mix(c.bgSurface, c.stroke, 0.9);
  rr(ctx, x, y - 5, w, 10, 5);
  ctx.fillStyle = darken(track, 0.35);
  ctx.fill();
  rr(ctx, x, y - 7, w, 10, 5);
  ctx.fillStyle = track;
  ctx.fill();
  // How far along the charge has tightened.
  rr(ctx, x, y - 7, Math.max(10, w * k), 10, 5);
  ctx.fillStyle = mix(c.s4, c.s2, 0.5);
  ctx.fill();
  // The knob.
  const kx = x + w * k;
  ctx.beginPath();
  ctx.arc(kx, y + 4, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s4, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(kx, y, 15, 0, Math.PI * 2);
  ctx.fillStyle = c.s4;
  ctx.fill();
  ellipse(ctx, kx - 5, y - 5, 5.5, 3.5, -0.5);
  ctx.fillStyle = lighten(c.s4, 0.6);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, kx + s * 5, y - 1, 1.6, 2.1);
    ctx.fillStyle = darken(c.s4, 0.75);
    ctx.fill();
  }
  // The learner's guess, planted on the track.
  if (o.guess != null) {
    const gx = x + w * o.guess;
    ctx.beginPath();
    ctx.moveTo(gx, y - 22);
    ctx.lineTo(gx, y - 12);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, y - 22);
    ctx.lineTo(gx - 6, y - 28);
    ctx.lineTo(gx + 6, y - 28);
    ctx.closePath();
    ctx.fillStyle = c.accent;
    ctx.fill();
  }
}

/** Where a slider value k (0..1) sits on the dial, in design coordinates. */
export function dialHit(x, y, w, k) {
  return { x: x + w * k, y };
}

/** The same dial, upright: the track runs from y0 (spread out) to y1 (tiny core). */
export function drawDialV(ctx, c, x, y0, y1, k, o = {}) {
  const track = mix(c.bgSurface, c.stroke, 0.9);
  rr(ctx, x - 6, y0 - 3, 12, y1 - y0 + 6, 6);
  ctx.fillStyle = darken(track, 0.35);
  ctx.fill();
  rr(ctx, x - 6, y0 - 6, 12, y1 - y0 + 6, 6);
  ctx.fillStyle = track;
  ctx.fill();
  const ky = y0 + (y1 - y0) * k;
  ctx.save();
  rr(ctx, x - 6, y0 - 6, 12, Math.max(12, ky - y0 + 6), 6);
  ctx.fillStyle = mix(c.s4, c.s2, 0.5);
  ctx.fill();
  ctx.restore();
  // The learner's guess, planted on the track.
  if (o.guess != null) {
    const gy = y0 + (y1 - y0) * o.guess;
    ctx.beginPath();
    ctx.moveTo(x - 12, gy);
    ctx.lineTo(x - 22, gy - 7);
    ctx.lineTo(x - 22, gy + 7);
    ctx.closePath();
    ctx.fillStyle = c.accent;
    ctx.fill();
  }
  // The knob.
  ctx.beginPath();
  ctx.arc(x, ky + 3, 17, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s4, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, ky, 17, 0, Math.PI * 2);
  ctx.fillStyle = c.s4;
  ctx.fill();
  ellipse(ctx, x - 6, ky - 6, 6, 3.6, -0.6);
  ctx.fillStyle = lighten(c.s4, 0.6);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * 5.5, ky - 1, 1.7, 2.2);
    ctx.fillStyle = darken(c.s4, 0.75);
    ctx.fill();
  }
}
