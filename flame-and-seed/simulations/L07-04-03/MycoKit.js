/**
 * MycoKit - the model and the drawings for L07-04-03, the trade underground:
 * a fungus wrapped into a root, taking the tree's sugar and giving back the
 * phosphate and nitrogen its threads mine from soil no root can reach.
 * Not a scene: no class export.
 *
 * The season model, so both scenes run the same numbers:
 *   90 days are drawn in 9 s (ten days a second). A tree makes 5.0 sugar units a
 *   day and hands over a share of them. The fungus burns 0.5 a day to stay alive;
 *   every unit above that buys 0.5 cm of new thread. It mines only while it is
 *   fed, and hands back a share of what it mines. A tree starts a season with 0.9
 *   units of leaf phosphorus, spends 0.006 a day, and grows 0.20 cm a day once it
 *   has the 1.0 it needs. Two trees can share one net, but the second tree
 *   gets only LINK_SHARE of a served share, because the trace that crosses the
 *   link is the disputed part. Nothing here is on the slide; the slide's one
 *   number, "up to a fifth of everything it makes", is SUGAR_MAX.
 */
import {
  W, H, mix, lighten, darken, alpha, font, rr, blob, ellipse, sparkle, pill,
  mulberry32, drawWall, drawSunbeam,
} from '../shared/StoryKit.js';

// -- The numbers ---------------------------------------------------------------

export const GROUND = 170;        // the grass line
export const PX_CM = 2.2;         // tree pixels per cm of height
export const SEASON_DAYS = 90;    // a season on the slide's clock
export const RUN_S = 9;           // ... drawn in 9 s: ten days a second
export const DAYS_PER_S = SEASON_DAYS / RUN_S;
export const H0 = 30;             // cm tall at the start of a season
export const P0 = 0.9;            // leaf phosphorus, in units of what growth needs
export const P_NEED = 1.0;
export const P_SCALE = 2.0;       // the phosphorus bar's full scale
export const MAKE = 5.0;          // sugar units a tree makes a day
export const KEEP = 0.5;          // what the fungus burns a day to stay alive
export const COST = 2.0;          // sugar units per cm of new thread
export const NET0 = 8;            // cm of thread at the start
export const NET_MAX = 46;        // cm: a full net that reaches a second tree
export const STARVE = 0.15;       // cm a day lost while it is not fed
export const MINE = 0.0008;       // phosphorus units per cm of thread a day
export const DRAIN = 0.006;       // phosphorus units a tree spends a day
export const GROW = 0.20;         // cm a day with phosphorus to spare
export const P_FLOOR = 0.5;       // below this the tree makes no new leaves at all
export const GROW_TOP = 1.2;      // growth stops scaling past here
export const SUGAR_MAX = 0.2;     // a fifth: the most the slide says a tree gives
// What actually crosses the link to a second tree, as a fraction of a served
// share. The mineral trade at one root is settled; how much moves between two
// trees is the part the field cannot agree on, so the model keeps it a trace
// rather than scoring the neighbour as a fully served partner.
export const LINK_SHARE = 0.1;
export const LABEL_RATE = 0.0000043;  // marked carbon crossing a full net, per linked day

/** The sugar dial, as the slide words it. */
export const SUGAR_OPTS = [
  { value: 'none', label: 'none', share: 0 },
  { value: 'tenth', label: 'a tenth', share: 0.1 },
  { value: 'fifth', label: 'a fifth', share: SUGAR_MAX },
];
/** What the fungus hands back, as a fraction of what it mines. */
export const BACK_OPTS = [
  { value: 'none', label: 'none', back: 0 },
  { value: 'some', label: 'some', back: 0.5 },
  { value: 'all', label: 'all', back: 1 },
];
export const shareOf = (v) => SUGAR_OPTS.find((o) => o.value === v)?.share ?? 0;
export const backOf = (v) => BACK_OPTS.find((o) => o.value === v)?.back ?? 0;

/** How the tree feels about its phosphorus: happy, short, or starving. */
export function treeMood(p) {
  if (p >= P_NEED) return 'happy';
  if (p >= 0.6) return 'short';
  return 'hungry';
}

// -- The season ---------------------------------------------------------------

/**
 * One run of a season. reset({ on, share, back, linked, label, two }) sets the
 * bench; step(d) advances d seconds; every field stops moving when the season
 * ends, so the scene comes to rest on its own.
 */
export class Season {
  constructor(o = {}) { this.reset(o); }

  reset(o = {}) {
    this.on = !!o.on;
    this.share = o.share ?? 0;
    this.back = o.back ?? 1;
    this.linked = !!o.linked;
    this.label = !!o.label;
    this.two = !!o.two;
    this.days = 0;
    this.net = this.on ? NET0 : 0;
    this.fed = false;
    this.a = { h: H0, p: P0 };
    this.b = { h: H0, p: P0 };
    this.cross = 0;          // linked days, weighted by how big the net is
    this.done = false;
    return this;
  }

  get trees() { return this.two ? [this.a, this.b] : [this.a]; }
  get growthA() { return this.a.h - H0; }
  get growthB() { return this.b.h - H0; }
  /** The marked carbon that reached the second tree, as a percentage. */
  get labelPct() { return 100 * LABEL_RATE * this.cross; }
  /** What one more season at these settings would leave on the readouts. */
  static peek(o) {
    const s = new Season(o);
    for (let i = 0; i < 400; i++) s.step(RUN_S / 400);
    return s;
  }

  step(d) {
    if (this.done) return;
    const dt = Math.max(0, d) * DAYS_PER_S;
    const list = this.trees;
    const served = list.filter((tr, i) => this.on && (i === 0 || this.linked));
    const carbon = served.length * MAKE * this.share;
    this.fed = carbon >= KEEP - 1e-9;
    if (this.on) {
      this.net = this.fed
        ? Math.min(NET_MAX, this.net + ((carbon - KEEP) / COST) * dt)
        : Math.max(0, this.net - STARVE * dt);
    } else {
      this.net = 0;
    }
    const mined = this.fed ? this.net * MINE * this.back * dt : 0;
    for (let i = 0; i < list.length; i++) {
      const tr = list[i];
      const fed = this.fed && (i === 0 || this.linked);
      // tree A pays and is served in full. A second tree on the same net gets
      // only what crossed the link, so the two bars never read the same.
      const cut = fed ? (i === 0 ? 1 : LINK_SHARE) / Math.max(1, served.length) : 0;
      tr.p = Math.max(0, tr.p + mined * cut - DRAIN * dt);
      const rate = Math.max(0, Math.min(GROW_TOP, (tr.p - P_FLOOR) / (P_NEED - P_FLOOR)));
      tr.h += GROW * rate * dt;
    }
    if (this.label && this.linked && this.fed) {
      this.cross += (this.net / NET_MAX) * (this.share / SUGAR_MAX) * dt;
    }
    this.days += dt;
    if (this.days >= SEASON_DAYS) { this.days = SEASON_DAYS; this.done = true; }
  }
}

// -- Colours ------------------------------------------------------------------

export const soilTop = (c) => mix(c.wood, c.waste, 0.4);
export const soilDeep = (c) => darken(mix(c.wood, c.waste, 0.6), 0.16);
export const soilRock = (c) => darken(mix(c.wood, c.waste, 0.7), 0.3);
// roots and threads are mixed with the ink, so they stay pale on the dark soil
// and dark on the pale one, and read against the soil in both themes
export const rootCol = (c) => mix(lighten(c.wood, 0.12), c.label, 0.44);
export const hyphaCol = (c) => mix(lighten(c.wood, 0.5), c.label, 0.22);
export const trunkCol = (c) => darken(mix(c.wood, c.waste, 0.36), 0.2);
export const leafCol = (c) => c.mold;
export const leafDeep = (c) => darken(c.mold, 0.32);

/** The four things that cross the walls, and the colour each wears. */
export const LOADS = {
  sugar: { col: (c) => c.s2, shape: 'hex', label: 'sugar' },
  p: { col: (c) => c.s1, shape: 'ball', label: 'phosphate' },
  n: { col: (c) => c.s7, shape: 'ball', label: 'nitrogen' },
  label: { col: (c) => c.good, shape: 'hex', label: 'marked carbon' },
};

// -- The ground ---------------------------------------------------------------

/** Sky, grass line and the soil: the cross-section every scene stands on. */
export function drawGround(ctx, c, t, o = {}) {
  const gy = o.groundY ?? GROUND;
  const bot = o.bottom ?? H;
  drawWall(ctx, c);
  drawSunbeam(ctx, c, 74, 132, 208, 300, 0, gy + 30, 0.9);
  // the soil, in three bands, the second boundary a soft wave
  ctx.beginPath();
  ctx.moveTo(0, gy + 4);
  ctx.lineTo(W, gy + 4);
  ctx.lineTo(W, gy + 74);
  for (let x = W; x >= 0; x -= 40) {
    ctx.lineTo(x, gy + 74 + 9 * Math.sin(x * 0.017 + 1.2));
  }
  ctx.closePath();
  ctx.fillStyle = soilTop(c);
  ctx.fill();
  ctx.fillStyle = soilDeep(c);
  ctx.fillRect(0, gy + 74, W, bot - gy - 74);
  ctx.fillStyle = soilRock(c);
  ctx.fillRect(0, gy + 152, W, bot - gy - 152);
  // grit: pale specks and a few stones, all from the soil's own colour
  const rnd = mulberry32(4041);
  ctx.fillStyle = lighten(soilTop(c), 0.3);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W, y = gy + 10 + rnd() * (bot - gy - 14);
    ctx.beginPath();
    ctx.arc(x, y, 1.1 + rnd() * 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = darken(soilDeep(c), 0.22);
  for (let i = 0; i < 12; i++) {
    const x = 20 + rnd() * (W - 40), y = gy + 96 + rnd() * (bot - gy - 110);
    ellipse(ctx, x, y, 4 + rnd() * 4, 3 + rnd() * 2.5, rnd());
    ctx.fill();
  }
  // the fine soil at the bottom, and what is in it: phosphate and nitrogen the
  // roots cannot reach
  if (o.minerals !== false) {
    const r2 = mulberry32(707);
    for (let i = 0; i < 20; i++) {
      const x = 16 + r2() * (W - 32), y = gy + 152 + r2() * (bot - gy - 162);
      const ph = r2() > 0.45;
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = darken(ph ? c.s1 : c.s7, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y - 0.9, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = ph ? c.s1 : c.s7;
      ctx.fill();
    }
  }
  // the grass line
  ctx.strokeStyle = leafDeep(c);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, gy + 3);
  ctx.lineTo(W, gy + 3);
  ctx.stroke();
  const g = mulberry32(99);
  for (let x = 6; x < W; x += 13) {
    const h = 7 + g() * 9;
    ctx.beginPath();
    ctx.moveTo(x, gy + 3);
    ctx.quadraticCurveTo(x + 2, gy + 3 - h * 0.7, x + (g() > 0.5 ? 5 : -4), gy + 3 - h);
    ctx.strokeStyle = g() > 0.5 ? leafCol(c) : leafDeep(c);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

// -- The tree -----------------------------------------------------------------

/**
 * A tree, drawn as a character: trunk, canopy, roots at the flare, and a face
 * that says how the season is going. h is the tree's height in cm.
 * o: { p, t, mood, seed, dim, base }
 */
export function drawTree(ctx, c, x, groundY, hCm, o = {}) {
  const t = o.t ?? 0;
  const p = o.p ?? P_NEED;
  const mood = o.mood ?? treeMood(p);
  const lean = ((o.seed ?? 0) % 7) * 0.9 - 3;
  const px = hCm * PX_CM;
  const trunkH = px * 0.72;
  const baseY = o.base ?? groundY;
  const topY = baseY - trunkH;
  const cr = 12 + px * 0.26;           // canopy radius
  ctx.save();
  if (o.dim) ctx.globalAlpha *= o.dim;
  // canopy: three blobs, back one darkest
  const cy = topY - cr * 0.22;
  const puffs = [[-cr * 0.56, cr * 0.2, cr * 0.76], [cr * 0.54, cr * 0.26, cr * 0.7], [0, -cr * 0.16, cr * 0.92]];
  for (const [dx, dy, rr0] of puffs) {
    blob(ctx, x + lean + dx, cy + dy + 5, rr0, rr0 * 0.86, 6, 0.08, (o.seed ?? 0) + t * 0.8);
    ctx.fillStyle = darken(leafDeep(c), 0.3);
    ctx.fill();
  }
  for (const [dx, dy, rr0] of puffs) {
    blob(ctx, x + lean + dx, cy + dy, rr0, rr0 * 0.86, 6, 0.08, (o.seed ?? 0) + t * 0.8);
    ctx.fillStyle = mix(leafCol(c), leafDeep(c), dx > 0 ? 0.35 : 0.12);
    ctx.fill();
  }
  // trunk: a tapered shape with a cushion and a highlight
  const hw = 4 + px * 0.07;
  const trunk = (ox, oy) => {
    ctx.beginPath();
    ctx.moveTo(x - hw + ox, baseY + oy);
    ctx.quadraticCurveTo(x - hw * 0.6 + lean + ox, topY + oy, x - hw * 0.34 + lean + ox, topY + oy);
    ctx.lineTo(x + hw * 0.34 + lean + ox, topY + oy);
    ctx.quadraticCurveTo(x + hw * 0.6 + lean + ox, topY + oy, x + hw + ox, baseY + oy);
    ctx.closePath();
  };
  trunk(0, 5);
  ctx.fillStyle = darken(trunkCol(c), 0.4);
  ctx.fill();
  trunk(0, 0);
  ctx.fillStyle = trunkCol(c);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - hw * 0.72, baseY - 4);
  ctx.quadraticCurveTo(x - hw * 0.5 + lean, topY + 6, x - hw * 0.2 + lean, topY + 6);
  ctx.lineWidth = 3;
  ctx.strokeStyle = lighten(trunkCol(c), 0.32);
  ctx.lineCap = 'round';
  ctx.stroke();
  // the root flare, so the trunk sits in the ground instead of on it
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * hw * 0.7, baseY - 6);
    ctx.quadraticCurveTo(x + s * (hw + 9), baseY + 1, x + s * (hw + 15), baseY + 7);
    ctx.lineWidth = 5;
    ctx.strokeStyle = darken(trunkCol(c), 0.3);
    ctx.stroke();
  }
  // the face
  const fy = topY + trunkH * 0.42;
  const ex = Math.min(9, hw * 0.62);
  for (const s of [-1, 1]) {
    const cx0 = x + lean + s * ex;
    if (mood === 'hungry') {
      ctx.beginPath();
      ctx.moveTo(cx0 - 4, fy - 3.4);
      ctx.quadraticCurveTo(cx0, fy + 1.6, cx0 + 4, fy - 3.4);
      ctx.strokeStyle = darken(trunkCol(c), 0.55);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, cx0, fy, 3.6, mood === 'happy' ? 4.2 : 3.2);
      ctx.fillStyle = lighten(trunkCol(c), 0.72);
      ctx.fill();
      ellipse(ctx, cx0 + 1, fy + 0.6, 2, 2.2);
      ctx.fillStyle = darken(trunkCol(c), 0.72);
      ctx.fill();
      if (mood === 'happy') sparkle(ctx, cx0 - 1.2, fy - 1.6, 2.2, darken(trunkCol(c), 0.6));
    }
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x + lean, fy + 5, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (mood === 'hungry') {
    ctx.moveTo(x + lean - 6, fy + 8);
    ctx.quadraticCurveTo(x + lean - 3, fy + 4, x + lean, fy + 7);
    ctx.quadraticCurveTo(x + lean + 3, fy + 10, x + lean + 6, fy + 6);
  } else {
    ctx.moveTo(x + lean - 5, fy + 7);
    ctx.quadraticCurveTo(x + lean, fy + 9, x + lean + 5, fy + 7);
  }
  ctx.strokeStyle = darken(trunkCol(c), 0.55);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  return { top: topY - cr * 1.5, cy };
}

/** Where a tree's canopy starts, so a scene can mark where the season began. */
export function canopyTop(groundY, hCm) {
  const px = hCm * PX_CM;
  const cr = 12 + px * 0.26;
  return groundY - px * 0.72 - cr * 0.22 - cr * 1.08;
}

// -- Roots and threads ---------------------------------------------------------

/** The taproot as sampled points, so the dots can travel down it. */
export function taproot(x, groundY, depth) {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    pts.push([x + Math.sin(u * 2.4) * 7 * u, groundY + depth * u]);
  }
  return pts;
}

/** The laterals off the taproot, as sampled points. */
export function laterals(x, groundY, o = {}) {
  const depth = o.depth ?? 150;
  const out = [];
  const spec = [[0.2, -1, 40], [0.38, 1, 48], [0.56, -1, 54], [0.74, 1, 38], [0.9, -1, 24]];
  for (const [u, side, len] of spec) {
    const y0 = groundY + depth * u;
    const pts = [];
    for (let i = 0; i <= 5; i++) {
      const k = i / 5;
      pts.push([x + side * len * k * (1 - 0.18 * k * k), y0 + 15 * k * k + Math.sin(k * 3.4 + u * 5) * 1.8]);
    }
    out.push(pts);
    // a couple of little rootlets off each lateral, so the fan looks grown
    if (len > 30) {
      const r = [];
      const m = pts[3];
      for (let i = 0; i <= 3; i++) {
        const k = i / 3;
        r.push([m[0] + side * 15 * k, m[1] + 12 * k + k * k * 4]);
      }
      out.push(r);
    }
  }
  return out;
}

/** The root system: a cushion, the taproot, then the laterals. */
export function drawRoots(ctx, c, x, groundY, o = {}) {
  const depth = o.depth ?? 150;
  const main = taproot(x, groundY, depth);
  const lats = laterals(x, groundY, { depth });
  const stroke = (pts, w, col, dy) => {
    ctx.beginPath();
    pts.forEach(([px0, py0], i) => (i ? ctx.lineTo(px0, py0 + dy) : ctx.moveTo(px0, py0 + dy)));
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = col;
    ctx.stroke();
  };
  stroke(main, 11, darken(rootCol(c), 0.4), 4);
  for (const l of lats) stroke(l, 6, darken(rootCol(c), 0.4), 3);
  stroke(main, 7, rootCol(c), 0);
  ctx.beginPath();
  main.forEach(([px0, py0], i) => (i ? ctx.lineTo(px0, py0) : ctx.moveTo(px0, py0)));
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = lighten(rootCol(c), 0.4);
  ctx.stroke();
  for (const l of lats) stroke(l, 3.5, rootCol(c), 0);
  return { main, lats };
}

/**
 * The fungal threads. A thread is a wavy line between two points; makeNet
 * lays out a whole net from one seed, so it never jitters between frames.
 * o: { n, x0, x1, y0, y1, seed, reach }
 */
export function makeNet(seed, o = {}) {
  const rnd = mulberry32(seed);
  const n = o.n ?? 16;
  const x0 = o.x0 ?? 60, x1 = o.x1 ?? 420;
  const y0 = o.y0 ?? 250, y1 = o.y1 ?? 380;
  const reach = o.reach ?? 1;
  const threads = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const ax = x0 + (x1 - x0) * rnd();
    const ay = y0 + (y1 - y0) * rnd() * 0.5;
    const bx = ax + (rnd() - 0.5) * 170 * reach;
    const by = Math.min(384, ay + 26 + rnd() * 96 * reach);
    threads.push({ a: [ax, ay], b: [bx, by], bend: (rnd() - 0.5) * 64, phase: rnd() * 6.28 });
  }
  // the link that joins a second tree to the same net
  threads.push({ a: [o.la ?? x0, o.ly ?? (y0 + y1) / 2], b: [o.lb ?? x1, o.by ?? (y0 + y1) / 2 - 12], bend: -26, phase: 1.1 });
  return threads;
}

/** Sample a thread into points; the same points draw it and carry the dots. */
export function threadPoints(th, n = 12) {
  const [ax, ay] = th.a, [bx, by] = th.b;
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const w = Math.sin(u * Math.PI) * th.bend;
    pts.push([ax + dx * u + nx * w, ay + dy * u + ny * w]);
  }
  return pts;
}

/** A point on a sampled path, u in 0..1. */
export function pointOn(pts, u) {
  const k = Math.max(0, Math.min(0.9999, u)) * (pts.length - 1);
  const i = Math.floor(k), f = k - i;
  const a = pts[i], b = pts[i + 1] || a;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/** One thread, with its cushion. grow 0..1 draws it out from its root. */
export function drawThread(ctx, c, th, o = {}) {
  const pts = threadPoints(th, o.n ?? 12);
  const grow = o.grow ?? 1;
  const stroke = (u, w, col, dy) => {
    ctx.beginPath();
    const lim = Math.max(2, Math.ceil(u * (pts.length - 1)));
    for (let i = 0; i <= lim; i++) ctx[i ? 'lineTo' : 'moveTo'](pts[i][0], pts[i][1] + dy);
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = col;
    ctx.stroke();
  };
  const dim = o.dim ?? 1;
  ctx.save();
  ctx.globalAlpha *= dim;
  stroke(grow, 5, darken(hyphaCol(c), 0.45), 2);
  stroke(grow, 2.5, hyphaCol(c), 0);
  ctx.restore();
  return pts;
}

/** The short arcs where a thread wraps right round a root. */
export function drawWrap(ctx, c, x, y, o = {}) {
  const r = o.r ?? 13;
  ctx.save();
  ctx.globalAlpha *= o.dim ?? 1;
  for (const [a0, a1, w] of [[-2.5, 0.4, 3], [-0.5, 2.5, 2.5]]) {
    ctx.beginPath();
    ctx.arc(x, y + 2, r, a0, a1);
    ctx.lineWidth = w + 1.5;
    ctx.strokeStyle = darken(hyphaCol(c), 0.45);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r, a0, a1);
    ctx.lineWidth = w;
    ctx.strokeStyle = hyphaCol(c);
    ctx.stroke();
  }
  ctx.restore();
}

// -- Carriers and loads --------------------------------------------------------

/** The load a carrier is holding: a hex for sugar and carbon, a ball for minerals. */
export function drawLoad(ctx, c, kind, x, y, r, o = {}) {
  const L = LOADS[kind] || LOADS.sugar;
  const col = L.col(c);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  if (L.shape === 'hex') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  } else {
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  if (L.shape === 'hex') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86);
    }
    ctx.closePath();
  } else {
    ctx.arc(x, y - 0.8, r * 0.86, 0, Math.PI * 2);
  }
  ctx.fillStyle = col;
  ctx.fill();
  if (L.shape === 'ball') {
    ctx.fillStyle = darken(col, 0.65);
    ctx.fillRect(x - r * 0.42, y - 1, r * 0.84, 2);
  }
  if (kind === 'label') {
    ctx.beginPath();
    ctx.arc(x, y, r * 1.55, 0, Math.PI * 2);
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A carrier from Book V.2, drawn small: a folded body with a pocket in it, and
 * whatever it is holding. face: -1 opens left, 1 opens right.
 */
export function drawCarrier(ctx, c, x, y, r, o = {}) {
  const face = o.face ?? 1;
  const body = mix(c.raised, c.s5, 0.62);
  const w = r * 1.5, h = r * 2;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x - w / 2, y - h / 2 + 3, w, h, r * 0.7);
  ctx.fillStyle = darken(body, 0.45);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, r * 0.7);
  ctx.fillStyle = body;
  ctx.fill();
  rr(ctx, x - w / 2 + 2, y - h / 2 + 2, w - 4, r * 0.5, r * 0.25);
  ctx.fillStyle = lighten(body, 0.35);
  ctx.fill();
  // the pocket, opening to one side
  const px = x + face * w * 0.22;
  ctx.beginPath();
  ctx.arc(px, y + 2, r * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = darken(body, 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, y, r * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.22);
  ctx.fill();
  if (o.held) drawLoad(ctx, c, o.held, px, y, r * 0.42);
  ctx.restore();
}

/**
 * The two walls, packed with carriers, as the Lens shows them: a thousand times
 * bigger than life. The root's wall is on the left, the fungal one on the
 * right, and the gap between them is where the trade crosses.
 * o: { r, flow, t, heldA, heldB }
 */
export function drawInterface(ctx, c, cx, cy, r, o = {}) {
  const t = o.t ?? 0;
  const flow = o.flow ?? 0;          // 0..1: how hard the trade is running
  const gap = r * 0.42;              // half the space between the two walls
  const wall = r * 0.38;
  const top = cy - r * 0.86, hh = r * 1.72;
  // the root's wall, with its cells, and the fungal wall, smooth
  const band = (x0, col, lines) => {
    rr(ctx, x0, top + 4, wall, hh, 8);
    ctx.fillStyle = darken(col, 0.38);
    ctx.fill();
    rr(ctx, x0, top, wall, hh, 8);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x0 + 3, top + 3, wall - 6, 7, 3.5);
    ctx.fillStyle = lighten(col, 0.32);
    ctx.fill();
    ctx.beginPath();
    for (let i = 1; i <= lines; i++) {
      const y = top + (hh * i) / (lines + 1);
      ctx.moveTo(x0 + 3, y);
      ctx.lineTo(x0 + wall - 3, y);
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(darken(col, 0.4), 0.8);
    ctx.stroke();
  };
  band(cx - gap - wall, mix(rootCol(c), c.wood, 0.5), 4);
  band(cx + gap, mix(hyphaCol(c), c.glass, 0.34), 2);
  // the carriers, packed into both walls
  const rows = [-0.62, -0.24, 0.16, 0.56];
  rows.forEach((u) => {
    const y = cy + r * u;
    drawCarrier(ctx, c, cx - gap - wall * 0.5, y, r * 0.15, { face: 1, held: o.heldA });
    drawCarrier(ctx, c, cx + gap + wall * 0.5, y, r * 0.15, { face: -1, held: o.heldB });
  });
  // the trade: sugar out to the right along the top, minerals in to the left
  // along the bottom, both only while the deal is being kept
  const arrow = (x, y, dir, col) => {
    ctx.beginPath();
    ctx.moveTo(x + dir * 9, y);
    ctx.lineTo(x - dir * 4, y - 7);
    ctx.lineTo(x - dir * 4, y + 7);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  arrow(cx, cy - r * 0.5, 1, flow > 0 ? c.s2 : darken(c.s2, 0.55));
  arrow(cx, cy + r * 0.5, -1, flow > 0 ? c.s1 : darken(c.s1, 0.55));
  if (flow > 0) {
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.6 + i / 3) % 1;
      drawLoad(ctx, c, 'sugar', cx - gap + u * gap * 2, cy - r * 0.5, r * 0.1);
      const v = (t * 0.6 + i / 3 + 0.5) % 1;
      drawLoad(ctx, c, i % 2 ? 'p' : 'n', cx + gap - v * gap * 2, cy + r * 0.5, r * 0.1);
    }
  }
  return { left: cx - gap - wall, right: cx + gap + wall };
}

// -- The magnifier --------------------------------------------------------------

/** The Lens's own round window: rim, glass, highlight and a handle. */
export function drawWindow(ctx, c, cx, cy, r, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - r * 0.34, cy - r * 0.38, r * 0.5, Math.PI * 0.9, Math.PI * 1.5);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = alpha(c.label, 0.16);
  ctx.stroke();
  // the handle, as a filled shape
  ctx.save();
  ctx.translate(cx + r * 0.72, cy + r * 0.72);
  ctx.rotate(Math.PI / 4);
  rr(ctx, -6, 0, 12, r * 0.3, 6);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  rr(ctx, -6, -4, 12, r * 0.3, 6);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

// -- Panels ---------------------------------------------------------------------

/** A readout bar: a track, a cushion, and the fill. */
export function drawBar(ctx, c, x, y, w, h, frac, col) {
  const k = Math.max(0, Math.min(1, frac));
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.22);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.label, 0.16);
  ctx.fill();
  if (k > 0.001) {
    rr(ctx, x, y, Math.max(h, w * k), h, h / 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    rr(ctx, x, y - 2, Math.max(h, w * k), h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/** One readout on the console: a title, a bar, a number and what is known. */
export function drawReadout(ctx, c, box, o = {}) {
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  // the title, on its own chip
  pill(ctx, c, o.title, box.x + box.w / 2, box.y + 16, { bg: c.accent, size: 14 });
  // the bar and its mark
  const bx = box.x + 16, bw = box.w - 32, by = box.y + 44;
  drawBar(ctx, c, bx, by, bw, 12, o.frac ?? 0, o.col ?? c.s3);
  if (o.mark != null && o.mark > 0) {
    const mx = bx + bw * Math.max(0, Math.min(1, o.mark));
    ctx.beginPath();
    ctx.moveTo(mx, by - 5);
    ctx.lineTo(mx, by + 17);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = c.labelMuted;
    ctx.stroke();
  }
  // the reading
  ctx.fillStyle = o.small ? c.labelMuted : (o.col ?? c.label);
  ctx.font = font(c, 800, o.small ? 15 : o.big ? 26 : 22, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.value ?? '-', box.x + box.w / 2, box.y + (o.small ? 76 : 76));
  // and how well it is known
  if (o.tag) {
    pill(ctx, c, o.tag, box.x + box.w / 2, box.y + box.h - 16, {
      bg: o.tagCol ?? c.good, size: 14, ...(o.tagPop || {}),
    });
  }
}

/** A dashed season track, with a marker where the season has got to. */
export function drawSeasonTrack(ctx, c, x, y, w, days, o = {}) {
  const k = Math.max(0, Math.min(1, days / SEASON_DAYS));
  drawBar(ctx, c, x, y, w, 8, k, o.col ?? c.s4);
  ctx.beginPath();
  ctx.arc(x + w * k, y + 4, 7, 0, Math.PI * 2);
  ctx.fillStyle = darken(o.col ?? c.s4, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w * k, y + 2, 7, 0, Math.PI * 2);
  ctx.fillStyle = o.col ?? c.s4;
  ctx.fill();
}
