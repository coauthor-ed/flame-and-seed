/**
 * CalvinKit - the labelled-carbon rig shared by the three scenes of L05-10-03:
 * Calvin's lollipop flask with the wheel turning inside it, the beaker of
 * boiling alcohol, the paper strip that develops, and the Trace model every
 * scene runs on. Not a scene: no scene class here.
 *
 * The five spots are in the order the label first reaches them. The seconds
 * are the slide's own round sampling times, which the Lens card owns as ours
 * rather than Calvin's; TIMES are the seconds at which the algae are drained
 * into the alcohol.
 * Colours are StoryKit tokens only; the paper is a warm cream built from
 * --sim-warning so it stays pale in both themes.
 */
import {
  rr, ellipse, pill, font, mix, alpha, lighten, darken, sparkle,
  drawWall, drawShelf, drawSunbeam, drawMicrobe, mulberry32,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;

/** Seconds at which the algae are drained, and what the paper then shows. */
export const TIMES = [2, 5, 10, 30, 60];
export const SPOTS = [
  { name: '3C piece', at: 2, note: "RuBisCO's pocket" },
  { name: 'G3P', at: 5, note: 'leaves the wheel' },
  { name: '5C acceptor', at: 10, note: 'round again' },
  { name: 'sugars', at: 30, note: 'sucrose, amino acids' },
  { name: 'starch', at: 60, note: '' },
];
export const N_SPOTS = SPOTS.length;

/** One layout for the two rig scenes, so the apparatus sits in the same place. */
export const LAY = {
  benchY: 336, benchX0: 20, benchX1: 290,
  flask: { x: 122, y: 252, r: 84, ring: 44, neck: 13, neckTop: 112 },
  beaker: { x: 247, w: 70, h: 68 },
  sun: { x: 52, y: 100, r: 20 },
  strip: { x: 306, y: 100, w: 110, h: 286 },
  spotY: [142, 194, 246, 298, 350],
  spotX: 361,
  nameX: 428,
  panel: { x: 520, y: 100, w: 144, h: 290 },
  coins: { x: 92, y: 312 },
  band: { y: 434, h: 62, x0: 16, w: 125, gap: 5 },
  top: 28,
  chipY: 406,
};

/** Pale paper that reads as paper in both themes, and a brown film ink. */
export function paperOf(c) { return lighten(c.warning, 0.8); }
export function inkOf(c) { return darken(c.warning, 0.62); }

const ALGAE = (() => {
  const rnd = mulberry32(4242);
  return Array.from({ length: 10 }, () => ({
    a: rnd() * TAU,
    rad: 24 + rnd() * 40,
    sp: (rnd() < 0.5 ? -1 : 1) * (0.1 + rnd() * 0.26),
    s: 5.5 + rnd() * 4,
    face: rnd() < 0.45,
  }));
})();

// -- Backdrop -----------------------------------------------------------------

/** Warm lab wall, the sunbeam from the window lamp, and the bench. */
export function drawLab(ctx, c, t, o = {}) {
  drawWall(ctx, c);
  if (o.lights !== false) drawSunbeam(ctx, c, 40, 66, 84, 178, 118, 322, 0.9);
  drawShelf(ctx, c, LAY.benchX0, LAY.benchX1, LAY.benchY);
}

/** The window lamp: rays turn while it burns, and it goes out with the lights. */
export function drawSun(ctx, c, t, lit = true, at = null) {
  const s = at ?? LAY.sun;
  const col = lit ? lighten(c.warning, 0.4) : mix(c.bgDeep, c.waste, 0.5);
  ctx.save();
  if (lit) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + 20, 0, TAU);
    ctx.fillStyle = alpha(c.warning, 0.16);
    ctx.fill();
  }
  ctx.strokeStyle = lit ? c.warning : darken(col, 0.2);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + (lit ? t * 0.25 : 0);
    ctx.beginPath();
    ctx.moveTo(s.x + Math.cos(a) * (s.r + 6), s.y + Math.sin(a) * (s.r + 6));
    ctx.lineTo(s.x + Math.cos(a) * (s.r + 13), s.y + Math.sin(a) * (s.r + 13));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(s.x, s.y + 3, s.r, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = lit ? c.warning : darken(col, 0.2);
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, s.x - s.r * 0.3, s.y - s.r * 0.32, s.r * 0.34, s.r * 0.24, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.restore();
}

// -- The wheel ------------------------------------------------------------------

/**
 * The Calvin wheel as a ring of five stage dots with the label riding round.
 * o: { angle, lit[5] 0..1, dim bool, numbers bool, label bool }
 * A dot lights as its spot darkens on the paper, so the ring and the strip
 * always show the same order.
 */
export function drawRing(ctx, c, x, y, r, o = {}) {
  const lit = o.lit ?? [0, 0, 0, 0, 0];
  const dim = !!o.dim;
  const ring = dim ? mix(c.bgDeep, c.waste, 0.4) : mix(c.bgSurface, c.labelMuted, 0.45);
  ctx.save();
  ctx.strokeStyle = ring;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, -1.5, TAU - 1.0);
  ctx.stroke();
  // the way round, as an arrowhead
  const ea = TAU - 1.0;
  const hx = x + Math.cos(ea) * r, hy = y + Math.sin(ea) * r;
  ctx.beginPath();
  ctx.moveTo(hx + Math.cos(ea + 1.9) * 9, hy + Math.sin(ea + 1.9) * 9);
  ctx.lineTo(hx + Math.cos(ea) * 3, hy + Math.sin(ea) * 3);
  ctx.lineTo(hx + Math.cos(ea - 0.5) * 9, hy + Math.sin(ea - 0.5) * 9);
  ctx.strokeStyle = ring;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  const dr = o.numbers ? 10.5 : 8.5;
  for (let i = 0; i < N_SPOTS; i++) {
    const a = -Math.PI / 2 + (i / N_SPOTS) * TAU;
    const dx = x + Math.cos(a) * r, dy = y + Math.sin(a) * r;
    const k = Math.max(0, Math.min(1, lit[i]));
    const col = dim
      ? mix(c.bgDeep, c.waste, 0.55)
      : k > 0.05 ? mix(c.raised, c.warning, 0.25 + 0.75 * k) : mix(c.bgSurface, c.labelMuted, 0.72);
    // a numbered stage is a chip, not a bare disc: the number needs a plate
    if (o.numbers) {
      pill(ctx, c, String(i + 1), dx, dy, { bg: col, size: 14, ink: dim ? c.label : undefined });
      continue;
    }
    ctx.beginPath();
    ctx.arc(dx, dy + 2.5, dr, 0, TAU);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, dx - 3, dy - 3.2, 3, 1.9, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
  }
  // the label itself, riding round the ring
  if (o.label !== false && !dim) {
    const a = o.angle ?? 0;
    const lx = x + Math.cos(a) * r, ly = y + Math.sin(a) * r;
    ctx.beginPath();
    ctx.arc(lx, ly, 11, 0, TAU);
    ctx.fillStyle = alpha(c.s2, 0.28);
    ctx.fill();
    sparkle(ctx, lx, ly, 7.5, c.s2);
  }
  ctx.restore();
}

// -- The lollipop flask -----------------------------------------------------------

/** o: { angle, lit[5], coins 0..1, lights } */
export function drawFlask(ctx, c, t, o = {}) {
  const F = LAY.flask;
  const lit = o.lights !== false;
  const green = mix(c.bgSurface, c.mold, lit ? 0.34 : 0.16);
  // suspension
  ctx.beginPath();
  ctx.arc(F.x, F.y + 5, F.r - 7, 0, TAU);
  ctx.fillStyle = darken(green, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(F.x, F.y, F.r - 7, 0, TAU);
  ctx.fillStyle = green;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(F.x, F.y, F.r - 7, 0, TAU);
  ctx.clip();
  drawRing(ctx, c, F.x, F.y, F.ring, {
    angle: o.angle ?? 0, lit: o.lit ?? [0, 0, 0, 0, 0], dim: !lit, label: lit,
  });
  for (const a of ALGAE) {
    const ang = a.a + t * a.sp;
    const ax = F.x + Math.cos(ang) * a.rad, ay = F.y + Math.sin(ang) * a.rad * 0.92;
    if (a.face) drawMicrobe(ctx, ax, ay, a.s, lit ? c.mold : mix(c.mold, c.bgDeep, 0.45), t, { face: true });
    else {
      ctx.beginPath();
      ctx.arc(ax, ay + 2, a.s, 0, TAU);
      ctx.fillStyle = darken(c.mold, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ax, ay, a.s, 0, TAU);
      ctx.fillStyle = lit ? c.mold : mix(c.mold, c.bgDeep, 0.45);
      ctx.fill();
      ellipse(ctx, ax - a.s * 0.3, ay - a.s * 0.34, a.s * 0.3, a.s * 0.18, -0.5);
      ctx.fillStyle = lighten(c.mold, 0.5);
      ctx.fill();
    }
  }
  if (o.coins != null) drawCoinRow(ctx, c, LAY.coins.x, LAY.coins.y, o.coins, lit);
  ctx.restore();
  // glass: one path, circle with a straight neck, so no seam across the neck
  const a0 = Math.asin(F.neck / F.r);
  const nx = F.neck;
  const topY = F.neckTop;
  ctx.beginPath();
  ctx.arc(F.x, F.y, F.r, -Math.PI / 2 + a0, Math.PI * 1.5 - a0);
  ctx.lineTo(F.x - nx, topY + 6);
  ctx.quadraticCurveTo(F.x - nx, topY, F.x - nx + 6, topY);
  ctx.lineTo(F.x + nx - 6, topY);
  ctx.quadraticCurveTo(F.x + nx, topY, F.x + nx, topY + 6);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, lit ? 0.08 : 0.05);
  ctx.fill();
  ctx.strokeStyle = alpha(lit ? c.glass : mix(c.glass, c.bgDeep, 0.4), 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  // highlight
  ctx.beginPath();
  ctx.arc(F.x, F.y, F.r - 15, Math.PI * 1.08, Math.PI * 1.34);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), lit ? 0.85 : 0.4);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // the rubber cap and its two tubes
  rr(ctx, F.x - nx - 3, topY - 9, (nx + 3) * 2, 11, 5);
  ctx.fillStyle = darken(c.waste, 0.15);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(F.x - 5, topY - 9);
  ctx.quadraticCurveTo(F.x - 26, topY - 20, F.x - 40, topY - 6);
  ctx.strokeStyle = darken(c.waste, 0.3);
  ctx.lineWidth = 4;
  ctx.stroke();
}

/** Six ATP/NADPH coins on the bench inside the flask; n of 6 still there. */
export function drawCoinRow(ctx, c, x, y, n, lit = true) {
  for (let i = 0; i < 6; i++) {
    if (i >= n) {
      ctx.beginPath();
      ctx.arc(x + i * 12, y, 5.5, 0, TAU);
      ctx.strokeStyle = alpha(mix(c.bgDeep, c.waste, 0.5), 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
      continue;
    }
    const col = lit ? c.s2 : mix(c.s2, c.bgDeep, 0.55);
    ctx.beginPath();
    ctx.arc(x + i * 12, y + 2, 5.5, 0, TAU);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + i * 12, y, 5.5, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    sparkle(ctx, x + i * 12 - 1.6, y - 1.6, 2.4, lighten(col, 0.6));
  }
}

/** The syringe of labelled carbon dioxide, waiting above the neck. */
export function drawSyringe(ctx, c, t, o = {}) {
  const gone = !!o.injected;
  const x = 172, y = 70;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5);
  rr(ctx, 0, 0, 38, 15, 7);
  ctx.fillStyle = darken(c.glass, 0.35);
  ctx.fill();
  rr(ctx, 0, 0, 38, 15, 7);
  ctx.fillStyle = alpha(c.glass, gone ? 0.1 : 0.3);
  ctx.fill();
  if (!gone) {
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(5 + i * 7, 7.5, 2.4, 0, TAU);
      ctx.fillStyle = c.s4;
      ctx.fill();
    }
  }
  rr(ctx, 38, 4, 8, 7, 3);
  ctx.fillStyle = mix(c.glass, c.labelMuted, 0.4);
  ctx.fill();
  rr(ctx, -12, 3, 12, 9, 4);
  ctx.fillStyle = darken(c.waste, 0.2);
  ctx.fill();
  ctx.strokeStyle = mix(c.glass, c.label, 0.3);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 7.5);
  ctx.lineTo(64, 7.5);
  ctx.stroke();
  ctx.restore();
  if (!gone) pill(ctx, c, 'labelled CO2', 250, 52, { bg: c.s4, size: 14 });
}

// -- Beaker, paper, film ---------------------------------------------------------

/** The pot the algae are drained into. o: { boiling, full 0..1, t } */
export function drawBeaker(ctx, c, t, o = {}) {
  const B = LAY.beaker;
  const y1 = LAY.benchY, y0 = y1 - B.h, x0 = B.x - B.w / 2, x1 = B.x + B.w / 2;
  const liq = o.boiling === false ? c.water : lighten(c.warning, 0.42);
  const top = y0 + 12 + (1 - Math.max(0, Math.min(1, o.full ?? 1))) * (B.h - 22);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 + 3, top, B.w - 6, y1 - top - 3);
  ctx.clip();
  rr(ctx, x0, top, B.w, y1 - top, 5);
  ctx.fillStyle = liq;
  ctx.fill();
  // the drained algae: still and pale once the pot has frozen them, drifting if not
  const nAlgae = 7 * Math.round(Math.max(0, Math.min(1, o.algae ?? 1)));
  for (let i = 0; i < nAlgae; i++) {
    const wob = o.frozen ? 0 : Math.sin(t * 0.9 + i * 1.7) * 3;
    const ax = x0 + 12 + ((i * 17) % (B.w - 24)) + wob;
    const ay = top + 18 + ((i * 13) % Math.max(6, y1 - top - 26)) + (o.frozen ? 0 : wob * 0.6);
    ctx.beginPath();
    ctx.arc(ax, ay, 3.4, 0, TAU);
    ctx.fillStyle = o.frozen ? mix(c.mold, liq, 0.45) : c.mold;
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  rr(ctx, x0, y0, B.w, B.h, 7);
  ctx.stroke();
  // the lip, and the line the liquid sits at
  ellipse(ctx, B.x, y0, B.w / 2, 6);
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 4, top);
  ctx.lineTo(x1 - 4, top);
  ctx.strokeStyle = lighten(liq, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (o.boiling !== false) {
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.55 + i / 3) % 1;
      const bx = B.x + (i - 1) * 15, by = top - 6 - u * 26;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 6, by - 6, bx, by - 12);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

/**
 * The paper strip. o: { dark[5] 0..1, front 0..1, smear 0..1, names bool, lit[5] }
 * The solvent front climbs the strip while the labelled spots come up dark.
 */
export function drawStrip(ctx, c, t, o = {}) {
  const S = o.box ?? LAY.strip;
  const spotY = o.spotY ?? LAY.spotY;
  const spotX = o.spotX ?? LAY.spotX;
  const paper = paperOf(c), ink = inkOf(c);
  rr(ctx, S.x, S.y + 4, S.w, S.h, 8);
  ctx.fillStyle = darken(paper, 0.3);
  ctx.fill();
  rr(ctx, S.x, S.y, S.w, S.h, 8);
  ctx.fillStyle = paper;
  ctx.fill();
  // the pencil line the samples were run from
  ctx.beginPath();
  ctx.moveTo(S.x + 8, S.y + S.h - 14);
  ctx.lineTo(S.x + S.w - 8, S.y + S.h - 14);
  ctx.strokeStyle = mix(paper, ink, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  // the solvent front, as the line it is on real paper
  const front = o.front ?? 0;
  if (front > 0.02) {
    const fy = Math.max(S.y + 12, S.y + S.h - front * S.h);
    rr(ctx, S.x + 3, fy - 9, S.w - 6, 11, 4);
    ctx.fillStyle = mix(paper, c.water, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(S.x + 4, fy);
    ctx.lineTo(S.x + S.w - 4, fy);
    ctx.strokeStyle = mix(paper, c.water, 0.62);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // the smear: label spread past everything the wheel holds
  if ((o.smear ?? 0) > 0.01) {
    const k = o.smear;
    ellipse(ctx, spotX, S.y + S.h - 24, 38, 11, 0);
    ctx.fillStyle = mix(paper, ink, 0.55 * k);
    ctx.fill();
  }
  for (let i = 0; i < N_SPOTS; i++) {
    const k = Math.max(0, Math.min(1, (o.dark ?? [])[i] ?? 0));
    const cy = spotY[i], cx = spotX;
    if (k < 0.04) {
      // pencil rings where each compound is known to land
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, TAU);
      ctx.strokeStyle = mix(paper, ink, 0.3);
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    const r = 5 + 8 * k;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, r, 0, TAU);
    ctx.fillStyle = mix(paper, ink, 0.2 * k);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fillStyle = mix(paper, ink, 0.18 + 0.78 * k);
    ctx.fill();
  }
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  rr(ctx, S.x, S.y, S.w, S.h, 8);
  ctx.stroke();
}

/** Which spot a pointer is over (design coordinates), or -1. */
export function stripHit(p) {
  for (let i = 0; i < N_SPOTS; i++) {
    if (Math.hypot(p.x - LAY.spotX, p.y - LAY.spotY[i]) < 24) return i;
  }
  return -1;
}

/** A thumbnail of the paper as it looked at one sample time. */
export function drawMiniFilm(ctx, c, x, y, w, h, n) {
  const paper = paperOf(c), ink = inkOf(c);
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = darken(paper, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = paper;
  ctx.fill();
  for (let i = 0; i < N_SPOTS; i++) {
    const dx = x + 10 + i * ((w - 20) / (N_SPOTS - 1));
    if (i < n) {
      ctx.beginPath();
      ctx.arc(dx, y + h / 2, 3.4, 0, TAU);
      ctx.fillStyle = ink;
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(dx, y + h / 2, 3.4, 0, TAU);
      ctx.strokeStyle = mix(paper, ink, 0.25);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

// -- The model --------------------------------------------------------------------

const POUR_S = 1.1, RUN_S = 1.9;

/**
 * The run itself. sec counts real seconds of labelled carbon in the flask;
 * a sample drains the algae into the pot and develops the paper.
 * o.hold: the enzymes kept running while the sample was prepared, so the label
 * reaches every spot at once and the order is lost.
 */
export class Trace {
  constructor(o = {}) { this.reset(o); }

  reset(o = {}) {
    this.injected = !!o.injected;
    this.sec = o.sec ?? 0;
    this.fixed = o.fixed ?? null;        // hold the clock still, for a set sample time
    this.lights = o.lights !== false;
    this.hold = !!o.hold;
    this.taken = o.spots ?? o.taken ?? 0;   // samples drained, 0..5
    this.dark = SPOTS.map((s, i) => (i < this.taken ? 1 : 0));
    this.goal = this.dark.slice();
    this.smear = 0;
    this.smearGoal = 0;
    this.front = 0;
    this.phase = 'idle';                 // idle | pour | develop
    this.phaseT = 0;
    this.pour = 0;
    this.coins = 1;
    this.spin = 1;
    this.angle = 0;
    this.frozen = o.frozen ?? 0;        // the drained sample, unfolded
    this.still = !!o.still;              // the wheel is not running (the run is over)
    // The wheel keeps turning past the last sample instead of coasting down, so
    // that turning the lights off on the ordering beat has a wheel to stop.
    this.wheelLive = !!o.wheelLive;
    this.sampledAt = o.sampledAt ?? 0;   // the second the last sample was taken
    this._want = 0;                      // the spin step() is easing towards
  }

  get next() { return Math.min(this.taken, N_SPOTS); }
  get nextAt() { return this.next < N_SPOTS ? TIMES[this.next] : null; }
  /**
   * A sample is due once the clock has reached the next spot's second. Past
   * the last one there is nothing left to catch, unless the dark has stopped
   * the wheel: then the flask can be drained again, and the paper comes up
   * with the same five spots on it.
   */
  get ready() {
    if (!this.injected) return false;
    if (this.next < N_SPOTS) return this.sec >= TIMES[this.next];
    return !this.lights && this.stopped;
  }
  get allTaken() { return this.taken >= N_SPOTS; }
  /** The wheel speeding up or coasting down, as opposed to running steady. */
  get easing() { return Math.abs(this._want - this.spin) > 0.02; }
  /** Highest stage the label has reached: 0..5, or -1 before the injection. */
  get stage() {
    if (!this.injected) return 0;
    let n = 0;
    for (let i = 0; i < N_SPOTS; i++) if (this.dark[i] > 0.3) n = i + 1;
    return n;
  }
  get stopped() { return this.spin < 0.03; }
  get turning() { return this.spin > 0.03; }

  inject() { this.injected = true; }

  /** Light back on: the light reactions refill the coins and the wheel turns. */
  revive() { this.frozen = 0; this.spin = 1; this.coins = 1; }

  /** Drain the algae and develop the paper. hold: cold water, enzymes running. */
  take(hold = this.hold) {
    if (this.phase !== 'idle' || !this.injected) return false;
    this.hold = hold;
    this.phase = 'pour';
    this.phaseT = 0;
    this.sampledAt = this.sec;
    return true;
  }

  step(d) {
    if (this.phase === 'pour') {
      this.phaseT += d;
      this.pour = Math.min(1, this.phaseT / POUR_S);
      if (this.phaseT >= POUR_S) {
        this.phase = 'develop';
        this.phaseT = 0;
        this.taken = Math.min(N_SPOTS, this.taken + 1);
        // what the paper can show is what had the label at the moment it was drained
        for (let i = 0; i < N_SPOTS; i++) {
          this.goal[i] = this.hold || SPOTS[i].at <= this.sampledAt ? 1 : 0;
        }
        this.smearGoal = this.hold ? 1 : 0;
      }
    } else if (this.phase === 'develop') {
      this.phaseT += d;
      this.front = Math.min(1, this.phaseT / RUN_S);
      if (this.phaseT >= RUN_S) {
        this.phase = 'idle';
        this.front = 0;
      }
    }
    for (let i = 0; i < N_SPOTS; i++) {
      const diff = this.goal[i] - this.dark[i];
      if (Math.abs(diff) < 0.02) this.dark[i] = this.goal[i];
      else this.dark[i] += diff * Math.min(1, d * 3.4);
    }
    this.smear += (this.smearGoal - this.smear) * Math.min(1, d * 3.4);
    if (Math.abs(this.smearGoal - this.smear) < 0.02) this.smear = this.smearGoal;
    // the light reactions fill ATP and NADPH; in the dark the coins run out
    if (this.lights) this.coins = Math.min(1, this.coins + d / 8);
    else this.coins = Math.max(0, this.coins - d / 4);
    const empty = !this.lights && this.coins <= 0.02;      // nothing left to spend
    // boiling alcohol unfolds every enzyme in the pot; cold water does not
    if (!this.hold && this.phase !== 'idle') this.frozen = Math.min(1, this.frozen + d * 3);
    // once the sample is on the paper the run is over and the wheel coasts down,
    // unless wheelLive keeps it turning for the lights-off demonstration
    const coasting = !this.hold && !this.wheelLive && this.taken > 0 && this.phase === 'idle' && (this.fixed != null || this.allTaken);
    const want = this.injected && !this.still && !empty && !coasting ? 1 : 0;
    this._want = want;
    this.spin += (want - this.spin) * Math.min(1, d * (want ? 4 : 2.2));
    this.spin = Math.max(0, Math.min(1, this.spin));
    this.angle += d * 0.8 * this.spin;
    // the minute runs true, on the wall clock, whether or not the wheel is
    // frozen. It stops at the next sampling second and waits there: that is the
    // second the slide asks for, and the learner is the one who decides when to
    // drain the flask. Left to run on it would carry past every rung while the
    // learner reads, and record each sample late.
    if (this.injected && this.fixed == null && this.sec < TIMES[N_SPOTS - 1]) {
      const due = this.next < N_SPOTS ? TIMES[this.next] : TIMES[N_SPOTS - 1];
      this.sec = Math.min(due, this.sec + d);
    }
  }
}
