/**
 * TwoLiftsKit - the shared world of the TwoLifts family (V.9, the light reactions
 * of a leaf): the thylakoid membrane drawn flat, two chlorophyll towers standing on
 * it, the short chain of pullers between them, the carrier at the end, the disc below
 * where the ions pile up, and the water at the left that gets torn open to fill the
 * hole the first tower leaves behind. No scene class lives here.
 *
 * Coordinates are the shared 680 x 520 design space. Above the membrane band is the
 * stroma, where the ladder and everything on it lives; below it is the disc, where the
 * ions and the water-splitting end sit. LAY holds every position, so a scene only
 * chooses which parts to draw and when.
 *
 * Model numbers (the scene's own, rounded from the real ladder; up the page is a
 * more negative potential, a higher electron energy, as on the V.7 staircase where
 * oxygen sits at the bottom; the drawing keeps the order but is spaced for reading
 * and is not to scale, which the Lens card says out loud):
 *   tower 2 lifted, P700*              -1.3 V   (the top of the page)
 *   tower 1 lifted, P680*              -0.8 V
 *   carrier, NADP+ / NADPH             -0.3 V
 *   tower 2, special pair at rest      +0.4 V   (photon lift: 1.7 V)
 *   water, H2O / O2                    +0.8 V   (a tag on the pool, not a rung)
 *   tower 1, special pair at rest      +1.1 V   (photon lift: 1.9 V); its hole pulls
 *                                                harder than water, so it can tear it
 *   one tower only: a weaker tower, like a sulphur bacterium's, whose pair rests at
 *     +0.5 V (so its hole cannot pull water at +0.8 V); the electron falls to +0.4 V,
 *     0.7 V below the carrier, and stops there
 *   ions: 1 pumped per step of the 3-step staircase (3), and 2 more from one water
 *     split, so 5 into the disc per carrier filled
 *   oxygen: one molecule freed per TWO water splits, which is the slide's one
 *     molecule per 2H2O / 4 electrons; ten carriers set five oxygen molecules free
 *   the win: ten carriers, the hole never left open
 *   one run: photon 0.5 s, a lift 0.35 s, each leg of a fall 0.32 s, water 1.2 s
 */
import {
  mulberry32, rr, ellipse, stadium, font, pill, mix, lighten, darken, alpha, drawCard, outBack,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u;
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const back = (u) => outBack(clamp01(u));

// -- Layout -------------------------------------------------------------------

export const LAY = {
  chipY: 24,
  wall: { x: 24, y: 312, w: 632, h: 24 },        // the membrane band, seen flat
  disc: { x: 30, y: 336, w: 620, h: 116 },       // the disc below it
  strip: { x: 16, y: 458, w: 648, h: 56 },
};

export const T1X = 150;
export const T2X = 424;
export const POOL = { x: 90, y: 356, r: 34 };    // water, on the disc side of the membrane
export const CARRIER = { x: 596, y: 133 };     // NADP+ floats in the stroma

/** Rung height from volts: -1.3 V at y 60, +1.1 V at y 235, 73 px a volt. */
const vy = (v) => Math.round(60 + (v + 1.3) * 73);

/** Every rung of the ladder, left to right. v = the volts printed on it. */
export const LADDER = [
  { id: 't1top', x: T1X, y: vy(-0.8), v: -0.8 },
  { id: 't1', x: T1X, y: vy(1.1), v: 1.1 },
  { id: 'p1', x: 238, y: 125 },
  { id: 'p2', x: 296, y: 143 },
  { id: 'p3', x: 354, y: 162 },
  { id: 't2top', x: T2X, y: vy(-1.3), v: -1.3 },
  { id: 't2', x: T2X, y: vy(0.4), v: 0.4 },
  { id: 'p4', x: 482, y: 85 },
  { id: 'p5', x: 540, y: 109 },
  { id: 'nacp', x: CARRIER.x, y: CARRIER.y, v: -0.3 },
];
export const RUNG = Object.fromEntries(LADDER.map((r) => [r.id, r]));
/** Where the electron stops in a one-tower leaf: the rung the second tower would have. */
export const DEAD = { x: T2X, y: vy(0.4), v: 0.4 };

/** The staircase from tower 1 down to tower 2, and the short one from tower 2 on. */
export const DOWN = ['p1', 'p2', 'p3', 't2'];
export const DOWN2 = ['p4', 'p5', 'nacp'];
export const PULLERS = ['p1', 'p2', 'p3'];

export const VOLTS = {
  t1: 1.1, t1top: -0.8, t2: 0.4, t2top: -1.3, water: 0.8, nadp: -0.3, dead: 0.4, t1one: 0.5,
};
export const IONS_STEP = 1;      // per step of the three-step staircase
export const IONS_WATER = 2;     // per water split; two of them are the slide's 4 H+ and its 1 O2
export const IONS_CYCLE = IONS_STEP * PULLERS.length + IONS_WATER;   // 5
export const WIN = 10;           // carriers to fill
export const SHORT_V = VOLTS.dead - VOLTS.nadp;                    // 0.7 V

/**
 * The volts printed beside the rungs, the same in every scene: [text, x, y, align].
 * two = false is the one-tower leaf: its weaker first tower, and no tower 2 rungs.
 */
export function voltTags(two = true) {
  const tags = [
    [voltsText(VOLTS.t1top), T1X - 18, RUNG.t1top.y, 'right'],
    [voltsText(two ? VOLTS.t1 : VOLTS.t1one), T1X - 38, RUNG.t1.y, 'right'],
    [voltsText(VOLTS.nadp), 672, RUNG.nacp.y, 'right'],
  ];
  if (two) {
    tags.push([voltsText(VOLTS.t2top), T2X - 18, RUNG.t2top.y, 'right']);
    tags.push([voltsText(VOLTS.t2), T2X + 38, RUNG.t2.y + 10, 'left']);
  }
  return tags;
}

export function voltsText(v) {
  return `${v >= 0 ? '+' : '-'}${Math.abs(v).toFixed(1)} V`;
}
export function voltsOf(id) {
  if (id === 'dead') return VOLTS.dead;
  return RUNG[id]?.v ?? null;
}
export function rungAt(id) {
  return id === 'dead' ? DEAD : RUNG[id];
}

// -- Small parts ---------------------------------------------------------------

/** A flat disc with a cushion shade and one highlight: the course's atom of a thing. */
function disc(ctx, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.13, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 5) {
    ellipse(ctx, x - r * 0.33, y - r * 0.4, r * 0.28, r * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
}

function face(ctx, c, x, y, r, mood, t) {
  const ink = darken(c.bgDeep, 0.05);
  const blink = Math.sin(t * 1.1 + x) > 0.94 ? 0.18 : 1;
  for (const s of [-1, 1]) {
    if (mood === 'strain') {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.5 - 4, y - r * 0.36);
      ctx.lineTo(x + s * r * 0.5 + 4, y - r * 0.16);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * r * 0.38, y - r * 0.24, r * 0.2, r * 0.24 * blink);
      ctx.fillStyle = c.label;
      ctx.fill();
      ellipse(ctx, x + s * r * 0.38 + r * 0.05, y - r * 0.22, r * 0.1, r * 0.13 * blink);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.06, r * 0.42, 0.12 * Math.PI, 0.88 * Math.PI);
  else if (mood === 'strain') ctx.arc(x, y + r * 0.44, r * 0.36, 1.18 * Math.PI, 1.82 * Math.PI);
  else ctx.arc(x, y + r * 0.2, r * 0.32, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * A chlorophyll tower: a crown of antennae funnelling light down into one special
 * pair at the centre of the body, the body standing in the membrane. o:
 *   { n, held, hole, lit, mood, t, dim, ghost }
 *   n     how many chlorophylls are in the crown, drawn as dots funnelling in
 *   held  the electron is sitting on the special pair right now
 *   hole  the pair has lost its electron: the socket is drawn open and ringed
 *   lit   a photon is on the tower, so the crown flares
 */
export function drawTower(ctx, c, x, y, o = {}) {
  const col = o.ghost ? mix(c.mold, c.bgSurface, 0.62) : c.mold;
  const topY = y - 40, botY = y + 40, hw = 26, bw = 31;
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(x - hw, topY);
    ctx.lineTo(x + hw, topY);
    ctx.lineTo(x + bw, botY);
    ctx.lineTo(x - bw, botY);
    ctx.closePath();
  };
  ctx.save();
  if (o.ghost || o.dim) ctx.globalAlpha *= o.ghost ? 0.22 : 0.45;
  ctx.save();
  ctx.translate(0, 4);
  body();
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.restore();
  body();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  body();
  ctx.clip();
  ellipse(ctx, x - 8, y - 4, 9, 22, 0.18);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.restore();
  const n = Math.max(4, o.n ?? 12);
  // the dish: a shallow bowl on top that light lands in, with the chlorophylls in it
  ctx.beginPath();
  ctx.ellipse(x, topY + 3, 30, 14, 0, 0, TAU);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, topY, 30, 14, 0, 0, TAU);
  ctx.fillStyle = mix(col, c.bgDeep, 0.34);
  ctx.fill();
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : i / (n - 1);
    const a = Math.PI * 1.04 + u * Math.PI * 0.92;
    const ax = x + Math.cos(a) * 25, ay = topY + Math.sin(a) * 11;
    if (o.lit) {
      const k = 0.5 + 0.5 * Math.sin((o.t || 0) * 7 - i * 0.6);
      disc(ctx, ax, ay, 4.6, c.flame);
      if (k > 0.55) {
        ctx.beginPath();
        ctx.arc(ax, ay, 6 + 5 * k, 0, TAU);
        ctx.fillStyle = alpha(c.flame, 0.3 * k);
        ctx.fill();
      }
    } else {
      disc(ctx, ax, ay, 4.2, col);
    }
  }
  ctx.beginPath();                          // the rim of the dish
  ctx.ellipse(x, topY, 30, 14, 0, 0, TAU);
  ctx.strokeStyle = lighten(col, 0.2);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (o.hole) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * 10, y + 2, 8, 0, TAU);
      ctx.fillStyle = darken(c.bgSurface, 0.1);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + s * 10, y, 8, 0, TAU);
      ctx.fillStyle = mix(c.bgSurface, c.bad, 0.4);
      ctx.fill();
    }
    ctx.save();
    ctx.setLineDash([3, 4]);
    ctx.lineDashOffset = -(o.t || 0) * 12;
    ctx.beginPath();
    ctx.arc(x - 10, y, 12, 0, TAU);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  } else {
    disc(ctx, x - 10, y, 8, o.held ? c.warning : mix(c.warning, c.raised, 0.45));
    disc(ctx, x + 10, y, 8, o.held ? c.warning : mix(c.warning, c.raised, 0.45));
  }
  if (!o.ghost) face(ctx, c, x, y + 23, 11, o.mood || 'ok', o.t || 0);
  ctx.restore();
  if (o.ghost) {
    ctx.save();
    ctx.setLineDash([6, 7]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.labelMuted;
    ctx.moveTo(x - hw - 4, topY);
    ctx.lineTo(x + hw + 4, topY);
    ctx.lineTo(x + bw + 4, botY);
    ctx.lineTo(x - bw - 4, botY);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

/** The electron: a small blue bead with a minus on it, and a halo while it moves. */
export function drawElectron(ctx, c, x, y, o = {}) {
  const r = o.r ?? 7;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.glow) {
    ctx.beginPath();
    ctx.arc(x, y, r + 7, 0, TAU);
    ctx.fillStyle = alpha(c.s1, 0.22);
    ctx.fill();
  }
  disc(ctx, x, y, r, c.s1);
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y);
  ctx.lineTo(x + r * 0.42, y);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, r * 0.24);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A red photon coming down onto a tower: a zigzag with an arrowhead. k = 0..1. */
export function drawPhoton(ctx, c, x, y0, y1, k, t) {
  const y = lerp(y0, y1, back(k));
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, TAU);
  ctx.fillStyle = alpha(c.flame, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  for (let i = 0; i < 5; i++) {
    const yy = y - 18 + ((i + 1) / 5) * 18;
    ctx.lineTo(x + (i % 2 ? 5 : -5), yy);
  }
  ctx.strokeStyle = c.flame;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y + 4);
  ctx.lineTo(x - 5, y - 6);
  ctx.moveTo(x, y + 4);
  ctx.lineTo(x + 5, y - 6);
  ctx.stroke();
  if (t) {
    ctx.beginPath();
    ctx.arc(x, y, 16 + 2 * Math.sin(t * 9), 0, TAU);
    ctx.strokeStyle = alpha(c.flame, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** One puller on the chain: a ringed disc with a bead in the middle that lights up. */
export function drawPuller(ctx, c, x, y, lit, t, dim) {
  const col = dim ? mix(c.s5, c.bgSurface, 0.5) : c.s5;
  ctx.save();
  if (dim) ctx.globalAlpha *= 0.5;
  disc(ctx, x, y, 12, col);
  ctx.beginPath();
  ctx.arc(x, y, 5.5, 0, TAU);
  ctx.fillStyle = lit ? c.s1 : darken(c.bgSurface, 0.05);
  ctx.fill();
  if (lit) {
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, TAU);
    ctx.fillStyle = alpha(c.s1, 0.2);
    ctx.fill();
  }
  ctx.restore();
}

/** The chain: a rope rung to rung, so the staircase reads as one path. */
export function drawChain(ctx, c, fromId, ids, to) {
  ctx.save();
  ctx.beginPath();
  const a = rungAt(fromId);
  ctx.moveTo(a.x, a.y);
  for (const id of ids) {
    const p = rungAt(id);
    ctx.lineTo(p.x, p.y);
  }
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = darken(c.stroke, 0.12);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The carrier: a pail with a bail handle and three nucleotide beads, NADP+. */
export function drawCarrier(ctx, c, x, y, fill, o = {}) {
  const col = fill > 0.5 ? c.s3 : c.glass;
  const w = 36, h = 32;
  ctx.save();
  if (o.dim) ctx.globalAlpha *= 0.5;
  const rim = y - h / 2;
  ctx.beginPath();
  ctx.arc(x, rim, 19, Math.PI, TAU);
  ctx.strokeStyle = darken(col, 0.32);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (let i = 0; i < 3; i++) {                    // the third bead is the extra phosphate
    disc(ctx, x - 11 + i * 11, rim - 26, 6.5, i === 2 ? c.warning : c.s5);
  }
  const body = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h / 2 + dy);
    ctx.lineTo(x + w / 2, y - h / 2 + dy);
    ctx.lineTo(x + w / 2 - 8, y + h / 2 + dy);
    ctx.lineTo(x - w / 2 + 8, y + h / 2 + dy);
    ctx.closePath();
  };
  body(3.5);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  body(0);
  ctx.fillStyle = col;
  ctx.fill();
  stadium(ctx, x - w / 2 - 3, y - h / 2 - 7, w + 6, 9);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  stadium(ctx, x - w / 2 - 3, y - h / 2 - 10, w + 6, 9);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
  ellipse(ctx, x - 7, y - 6, 7, 3, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (fill > 0.05) {
    for (let i = 0; i < 2; i++) {
      drawElectron(ctx, c, x - 6 + i * 12, y + 3 + fill * 5, { r: 4.5, alpha: fill });
    }
  }
  ctx.restore();
}

/** The dead end in a one-tower leaf: a socket with nothing in it and a cross. */
export function drawDead(ctx, c, x, y, t) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2, 15, 0, TAU);
  ctx.fillStyle = darken(c.bgSurface, 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.2);
  ctx.fill();
  ctx.setLineDash([4, 5]);
  ctx.lineDashOffset = -t * 8;
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, TAU);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 7);
  ctx.lineTo(x + 7, y + 7);
  ctx.moveTo(x + 7, y - 7);
  ctx.lineTo(x - 7, y + 7);
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** Water: an oxygen bead with two small hydrogens on stalks. */
export function drawMolecule(ctx, c, x, y, s = 1, o = {}) {
  const col = o.col || c.s6;
  const r = 8 * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sgn * 12 * s, y - 8 * s);
    ctx.strokeStyle = lighten(col, 0.35);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    disc(ctx, x + sgn * 14 * s, y - 10 * s, 4 * s, c.label);
  }
  disc(ctx, x, y, r, col);
  ctx.restore();
}

/** The pool of water at the left, on the disc side of the membrane. tear = 0..1. */
export function drawPool(ctx, c, t, tear = 0, o = {}) {
  const { x, y, r } = POOL;
  ctx.save();
  if (o.dim) ctx.globalAlpha *= 0.5;
  ellipse(ctx, x, y + 3, r, r * 0.62);
  ctx.fillStyle = darken(c.water, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.62);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.62);
  ctx.fill();
  ellipse(ctx, x - 7, y - 6, r * 0.46, r * 0.17, -0.1);
  ctx.fillStyle = lighten(c.water, 0.4);
  ctx.fill();
  const spots = [[-0.44, -5], [0.3, -9], [-0.15, 8], [0.46, 5]];
  spots.forEach((p, i) => {
    const ang = -1.25 + i * 0.8;
    const away = tear * 30;
    drawMolecule(ctx, c, x + p[0] * r + Math.cos(ang) * away, y + p[1] + Math.sin(ang) * away * 0.45,
      0.88, { alpha: 1 - tear * 0.75 });
  });
  ctx.restore();
}

/** One oxygen molecule on its way out of the leaf: two oxygens, rising and fading. */
export function drawO2(ctx, c, x, y, k) {
  const rise = clamp01(k);
  const yy = y - rise * 170;
  ctx.save();
  ctx.globalAlpha *= 1 - clamp01((rise - 0.5) / 0.5);
  drawMolecule(ctx, c, x + Math.sin(rise * 7) * 7, yy, 0.95);
  ctx.restore();
}

/**
 * A tower's anchor: the body of the complex is planted in the membrane, so a dashed
 * tie-line runs from its base down to a plug in the band. Drawn light, because it is
 * scaffolding, not a third thing to look at.
 */
export function drawStalk(ctx, c, x, y0, y1, dim = false) {
  ctx.save();
  if (dim) ctx.globalAlpha *= 0.45;
  ctx.setLineDash([6, 7]);
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1 - 6);
  ctx.strokeStyle = mix(c.mold, c.bgSurface, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  rr(ctx, x - 19, y1 - 7, 38, 10, 5);
  ctx.fillStyle = darken(c.mold, 0.2);
  ctx.fill();
  rr(ctx, x - 16, y1 - 8, 32, 7, 3.5);
  ctx.fillStyle = lighten(c.mold, 0.15);
  ctx.fill();
  ctx.restore();
}

/** The membrane, seen flat: a band with round heads on both faces. */
export function drawMembrane(ctx, c, dim = false) {
  const m = LAY.wall;
  ctx.save();
  if (dim) ctx.globalAlpha *= 0.55;
  rr(ctx, m.x, m.y + 4, m.w, m.h, 12);
  ctx.fillStyle = darken(c.raised, 0.35);
  ctx.fill();
  rr(ctx, m.x, m.y, m.w, m.h, 12);
  ctx.fillStyle = c.raised;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(m.x, m.y, m.w, m.h);
  ctx.clip();
  rr(ctx, m.x, m.y, m.w, 7, 6);
  ctx.fillStyle = lighten(c.raised, 0.25);
  ctx.fill();
  for (let i = 0; i * 18 < m.w; i++) {
    const hx = m.x + 9 + i * 18;
    disc(ctx, hx, m.y + 7, 4.5, mix(c.mold, c.raised, 0.4));
    disc(ctx, hx + 9, m.y + m.h - 7, 4.5, mix(c.mold, c.raised, 0.6));
  }
  ctx.restore();
  ctx.restore();
}

/**
 * The disc below the membrane: the lumen, the ions piling up in it, and the level
 * they make - the dam. cap is the ion count that fills it to the brim.
 */
export const DISC_ROWS = 5, DISC_PER = 16;

/** y of the surface the ions have reached in the disc: the top of the dam. */
export function discLevel(ions) {
  const d = LAY.disc;
  const bot = d.y + d.h - 20;
  const top = d.y + 24;
  const shown = Math.min(ions, DISC_PER * DISC_ROWS);
  const filled = ions > 0 ? Math.max(1, Math.ceil(shown / DISC_PER)) : 0;
  const heapTop = filled ? lerp(bot, top, (filled - 1) / (DISC_ROWS - 1)) : bot;
  return heapTop - 11;
}

export function drawDisc(ctx, c, ions, cap, t, dim = false) {
  const d = LAY.disc;
  const bot = d.y + d.h - 20;
  const top = d.y + 24;
  const per = DISC_PER, rows = DISC_ROWS;
  const shown = Math.min(ions, per * rows);
  const filled = ions > 0 ? Math.max(1, Math.ceil(shown / per)) : 0;
  const heapTop = filled ? lerp(bot, top, (filled - 1) / (rows - 1)) : bot;
  const levelY = discLevel(ions);
  ctx.save();
  if (dim) ctx.globalAlpha *= 0.6;
  rr(ctx, d.x, d.y + 4, d.w, d.h, 26);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, d.x, d.y, d.w, d.h, 26);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  rr(ctx, d.x + 2, d.y + 2, d.w - 4, d.h - 4, 24);
  ctx.clip();
  ctx.beginPath();                            // the level the ions have reached
  ctx.moveTo(d.x + 12, levelY + Math.sin(t * 1.6) * 2);
  for (let x = d.x + 12; x <= d.x + d.w - 12; x += 14) {
    ctx.lineTo(x, levelY + Math.sin(x * 0.05 + t * 1.6) * 2.4);
  }
  ctx.strokeStyle = alpha(c.s7, ions > 0 ? 0.85 : 0.28);
  ctx.lineWidth = 3;
  ctx.stroke();
  const rnd = mulberry32(9);
  const step = (d.w - 76) / (per - 1);
  for (let i = 0; i < shown; i++) {
    const row = Math.floor(i / per), col = i % per;
    const left = shown - row * per;              // centre a part-filled top row
    const jx = (rnd() - 0.5) * 10, jy = (rnd() - 0.5) * 5;
    const py = lerp(bot, heapTop, row / (rows - 1)) + jy;
    disc(ctx, d.x + 34 + (col + (per - left) / 2) * step + jx, py, 5.5, c.s7);
  }
  ctx.restore();
  ctx.restore();
}

/**
 * The rung one photon can reach: a hollow ring above a tower's special pair, so the
 * height of a single lift is a place on the ladder and not a number in a sentence.
 */
export function drawLiftRung(ctx, c, x, y, lit, t) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2, 10, 0, TAU);
  ctx.fillStyle = darken(c.bgDeep, 0.05);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, TAU);
  ctx.fillStyle = lit ? c.flame : mix(c.bgDeep, c.stroke, 0.45);
  ctx.fill();
  if (lit) {
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, TAU);
    ctx.fillStyle = alpha(c.flame, 0.22);
    ctx.fill();
  }
  ctx.restore();
}

/** The height one photon lifts: a faint dashed line from a tower's top up to its lift rung. */
export function drawLiftGuide(ctx, c, x, y0, y1) {
  ctx.save();
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.strokeStyle = alpha(c.flame, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** A dashed arrow from a puller down through the membrane into the disc. */
export function drawPump(ctx, c, x, y0, k, col) {
  const y1 = LAY.disc.y + 24;
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.lineDashOffset = -k * 24;
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.strokeStyle = alpha(col, 0.65);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x, y1 + 8);
  ctx.lineTo(x - 5, y1 - 1);
  ctx.moveTo(x, y1 + 8);
  ctx.lineTo(x + 5, y1 - 1);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The read-out strip: a row of big numbers on a card. cols: [{ label, value, col, bar }] */
export function drawStrip(ctx, c, cols) {
  const s = LAY.strip;
  drawCard(ctx, c, s.x, s.y, s.w, s.h);
  const cw = s.w / cols.length;
  cols.forEach((col, i) => {
    const cx = s.x + cw * (i + 0.5);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(col.label, cx, s.y + 17);
    ctx.fillStyle = col.col || c.label;
    ctx.font = font(c, 800, 22, true);
    ctx.fillText(String(col.value), cx, s.y + 39);
    if (col.bar != null) {
      const n = col.barMax ?? WIN;
      const w = 9, gap = 4;
      const x0 = cx - (n * (w + gap) - gap) / 2;
      for (let k = 0; k < n; k++) {
        rr(ctx, x0 + k * (w + gap), s.y + s.h - 8, w, 5, 2.5);
        ctx.fillStyle = k < col.bar ? c.s3 : c.raised;
        ctx.fill();
      }
    }
  });
}

// -- The whole leaf section ------------------------------------------------------

/**
 * The apparatus every scene in the family draws: the membrane and the disc, the two
 * towers planted in it, the chain of pullers, the lift rungs, the carrier, and
 * whatever the run is doing right now. o: { focus, ghostTwo, pumps }
 *   focus    'chain' | 'carrier' | 'water' | null: which part the slide names, the
 *            rest drawn back so the eye goes to it
 *   ghostTwo draw tower 2 as an outline only, for a leaf that has only one tower
 */
export function drawLeaf(ctx, c, rig, t, o = {}) {
  const focus = o.focus ?? null;
  const back = focus === 'water' ? 0.5 : 0.55;
  const two = rig.two;

  drawMembrane(ctx, c);
  drawDisc(ctx, c, rig.ions, rig.damCap, t);

  drawStalk(ctx, c, T1X, RUNG.t1.y + 40, LAY.wall.y + 2, focus === 'water');
  if (two) drawStalk(ctx, c, T2X, RUNG.t2.y + 40, LAY.wall.y + 2, focus === 'water');
  drawChain(ctx, c, 't1top', PULLERS, RUNG.t2);
  if (two) drawChain(ctx, c, 't2top', DOWN2.slice(0, 2), RUNG.nacp);
  drawLiftGuide(ctx, c, T1X, RUNG.t1top.y + 12, RUNG.t1.y - 42);
  if (two) drawLiftGuide(ctx, c, T2X, RUNG.t2top.y + 12, RUNG.t2.y - 42);
  for (const id of PULLERS) drawPuller(ctx, c, RUNG[id].x, RUNG[id].y, rig.lit === id, t, false);
  if (two) {
    for (const id of DOWN2.slice(0, 2)) drawPuller(ctx, c, RUNG[id].x, RUNG[id].y, rig.lit === id, t, false);
  }
  drawLiftRung(ctx, c, RUNG.t1top.x, RUNG.t1top.y, rig.at === 't1top' || rig.ph === 'lift', t);
  if (two) drawLiftRung(ctx, c, RUNG.t2top.x, RUNG.t2top.y, rig.at === 't2top' || rig.ph === 'lift2', t);

  drawTower(ctx, c, T1X, RUNG.t1.y, {
    n: o.chloro ?? 12, hole: rig.hole, held: !rig.hole, lit: rig.ph === 'photon' || rig.ph === 'lift',
    mood: rig.hole ? 'strain' : rig.ph === 'lift' ? 'happy' : 'ok', t, dim: focus === 'carrier',
  });
  if (two) {
    drawTower(ctx, c, T2X, RUNG.t2.y, {
      n: o.chloro ?? 12, hole: false, held: rig.at === 't2', lit: rig.ph === 'photon2' || rig.ph === 'lift2',
      mood: rig.ph === 'lift2' ? 'happy' : 'ok', t, dim: focus === 'water',
    });
  } else {
    drawTower(ctx, c, T2X, RUNG.t2.y, { ghost: true, t });
    drawDead(ctx, c, DEAD.x, DEAD.y, t);
  }
  drawCarrier(ctx, c, CARRIER.x, CARRIER.y, rig.fill, { dim: focus === 'water' });

  if (rig.ph === 'fall') {
    const id = PULLERS[Math.min(rig.leg, PULLERS.length - 1)];
    drawPump(ctx, c, RUNG[id].x, RUNG[id].y + 14, rig.pumpK, c.s7);
  }
  // the photon comes down beside the lift guide and lands on the tower's top
  if (rig.ph === 'photon') drawPhoton(ctx, c, T1X - 22, RUNG.t1.y - 146, RUNG.t1.y - 40, rig.photonK, t);
  if (rig.ph === 'photon2') drawPhoton(ctx, c, T2X - 22, RUNG.t2.y - 146, RUNG.t2.y - 40, rig.photonK, t);
  if (!(rig.at === 'nacp' && rig.ph === 'idle')) {
    drawElectron(ctx, c, rig.ex, rig.ey, { glow: true, r: 7.5 });
  }

  drawPool(ctx, c, t, rig.tear, { dim: focus === 'carrier' || focus === 'chain' });
  if (rig.ph === 'water') {
    const k = rig.tear;
    if (k > 0.3) {
      const u = (k - 0.3) / 0.7;
      drawElectron(ctx, c, POOL.x + 40, lerp(POOL.y - 10, RUNG.t1.y + 8, u), { r: 6, glow: true });
      for (const s of [-1, 1]) {
        drawElectron(ctx, c, POOL.x + 26, POOL.y - 6 + s * 10, { r: 5, alpha: 1 - u });
      }
    }
    if (rig.freeO2 && rig.o2k > 0) drawO2(ctx, c, POOL.x - 6, POOL.y - 24, rig.o2k);
  }
  ctx.globalAlpha = 1;
}

// -- The run --------------------------------------------------------------------

const T_PHOTON = 0.5, T_LIFT = 0.35, T_LEG = 0.32, T_FILL = 0.45, T_WATER = 1.2, T_DEAD = 1.1;

/**
 * The light reaction as a small state machine. fire('one' | 'two' | 'water' | 'full')
 * starts it; step(d) advances it and returns the name of the phase that just ended.
 * Everything the model holds has stopped moving by the time busy() is false.
 */
export class TwoLiftRig {
  constructor(o = {}) {
    this.two = o.two ?? true;
    this.queue = [];
    this.reset();
  }

  reset() {
    this.ph = 'idle';
    this.t = 0;
    this.leg = 0;
    this.hole = false;       // tower 1's special pair has lost its electron
    this.at = 't1';          // where the electron is sitting
    this.ex = RUNG.t1.x;
    this.ey = RUNG.t1.y;
    this.lit = '';
    this.fill = 0;           // 0..1, how full the carrier is
    this.carriers = 0;
    this.ions = 0;
    this.o2 = 0;
    this.splits = 0;         // water splits so far: one oxygen per two of them
    this.o2This = false;     // this split is one of the two that free an oxygen molecule
    this.photons = 0;        // red photons that have landed
    this.lifts = 0;          // lifts made
    this.stopped = false;    // a one-tower run has landed on the dead rung
    this.hold = this.restV;  // the volts on the read-out, held between phases
    this.refused = '';       // the move the learner cannot make right now
    this._counted = false;   // the water's ions have been added for this split
  }

  /** Tower 1's resting volts: the one-tower leaf has a weaker first tower. */
  get restV() { return this.two ? VOLTS.t1 : VOLTS.t1one; }
  get busy() { return this.ph !== 'idle' || this.queue.length > 0; }
  get damCap() { return Math.max(6, IONS_CYCLE * Math.max(1, this.carriers)); }
  get tear() { return this.ph === 'water' ? clamp01(this.t / T_WATER) : 0; }
  get liftK() { return this.ph === 'lift' || this.ph === 'lift2' ? clamp01(this.t / T_LIFT) : 0; }
  get photonK() { return this.ph === 'photon' || this.ph === 'photon2' ? clamp01(this.t / T_PHOTON) : 0; }
  get pumpK() { return this.ph === 'fall' ? clamp01(this.t / T_LEG) : 0; }
  get o2k() { return this.ph === 'water' ? clamp01((this.t - T_WATER * 0.5) / (T_WATER * 0.5)) : 0; }
  get freeO2() { return this.ph === 'water' && this.o2This; }

  /** What the learner is allowed to do right now; also what the control bar shows. */
  can(which) {
    if (this.busy) return false;
    if (which === 'one') return !this.hole;
    if (which === 'two') return this.at === 't2' && this.two;
    if (which === 'water') return this.hole && this.two;
    return false;
  }

  /**
   * Put the model where it would be if a lift had already been made, so a beat can
   * open on the moment it is about without replaying the one before it. A resumed
   * lesson that lands on that beat sees the same picture.
   */
  primed(which) {
    if (which === 'first') {
      this.hole = true;
      this._go('t2');
      this.lit = 'p3';
      this.ions += IONS_STEP * PULLERS.length;
    } else if (which === 'hole') {
      this.primed('first');
      this.fill = 1;
      this.carriers = 1;
      this.splits = 1;         // so the split the learner is about to make is an oxygen one
      this.at = 'nacp';
      this.ex = RUNG.nacp.x;
      this.ey = RUNG.nacp.y;
      this.hold = VOLTS.nadp;
      this.lit = '';
    }
    return this;
  }

  /** Start something. Returns false when the world is not ready for it. */
  fire(which) {
    if (this.busy) return false;
    return this._start(which);
  }

  /** The same, without the busy guard: the queue starts the next leg itself. */
  _start(which) {
    if (which === 'one') {
      if (this.hole) { this.refused = 'one'; return false; }
      this.ph = 'photon';
    } else if (which === 'two') {
      if (this.at !== 't2' || !this.two) { this.refused = 'two'; return false; }
      this.ph = 'photon2';
    } else if (which === 'water') {
      if (!this.hole || !this.two) { this.refused = 'water'; return false; }
      this.ph = 'water';
    } else if (which === 'full') {
      this.queue = this.two ? ['one', 'two', 'water'] : ['one'];
      return true;
    } else if (which === 'twice') {
      this.queue = this.two ? ['one', 'two', 'water', 'one', 'two', 'water'] : ['one'];
      return true;
    } else return false;
    this.t = 0;
    this.leg = 0;
    this.refused = '';
    return true;
  }

  _go(id) {
    const p = rungAt(id);
    this.at = id;
    this.ex = p.x;
    this.ey = p.y;
    if (!id.startsWith('p')) this.lit = '';
    const v = id === 't1' ? this.restV : voltsOf(id);
    if (v != null) this.hold = v;
  }

  _hop(fromId, toId, k) {
    const a = rungAt(fromId);
    const b = rungAt(toId);
    this.ex = lerp(a.x, b.x, back(k));
    this.ey = lerp(a.y, b.y, back(k));
  }

  step(d) {
    if (this.ph === 'idle') {
      const next = this.queue.shift();
      if (!next) return '';
      if (!this._start(next)) return '';
      return 'start';
    }
    this.t += d;
    const end = (dur, next) => {
      if (this.t < dur) return false;
      this.t -= dur;
      this.ph = next;
      return true;
    };
    switch (this.ph) {
      case 'photon':
        this.hold = this.restV;
        if (end(T_PHOTON, 'lift')) { this.photons++; return 'photon'; }
        break;
      case 'lift':
        this._hop('t1', 't1top', this.t / T_LIFT);
        if (end(T_LIFT, 'fall')) { this.hole = true; this.leg = 0; this.lit = 'p1'; this.lifts++; return 'lift'; }
        break;
      case 'fall': {
        const path = this.two ? DOWN : ['p1', 'p2', 'p3', 'dead'];
        const prev = this.leg === 0 ? 't1top' : path[this.leg - 1];
        const nextId = path[this.leg];
        this._hop(prev, nextId, this.t / T_LEG);
        this.lit = nextId;
        if (end(T_LEG, this.leg + 1 < path.length ? 'fall' : (this.two ? 'here' : 'dead'))) {
          this._go(nextId);
          if (PULLERS.includes(nextId)) this.ions += IONS_STEP;
          this.leg++;
          return 'leg';
        }
        break;
      }
      case 'here':
        if (end(0.3, 'idle')) return 'arrive';
        break;
      case 'dead':
        this._go('dead');
        if (end(T_DEAD, 'idle')) { this.stopped = true; return 'stuck'; }
        break;
      case 'photon2':
        this.hold = VOLTS.t2;
        if (end(T_PHOTON, 'lift2')) { this.photons++; return 'photon'; }
        break;
      case 'lift2':
        this._hop('t2', 't2top', this.t / T_LIFT);
        if (end(T_LIFT, 'fall2')) { this.leg = 0; this.lit = 'p4'; this.lifts++; return 'lift'; }
        break;
      case 'fall2': {
        const prev = this.leg === 0 ? 't2top' : DOWN2[this.leg - 1];
        const nextId = DOWN2[this.leg];
        this._hop(prev, nextId, this.t / T_LEG);
        this.lit = nextId;
        if (end(T_LEG, this.leg + 1 < DOWN2.length ? 'fall2' : 'fill')) {
          this._go(nextId);
          this.leg++;
          return 'leg';
        }
        break;
      }
      case 'fill':
        this.fill = clamp01(this.t / T_FILL);
        if (end(T_FILL, 'idle')) {
          this.fill = 1;
          this.carriers++;
          this.hold = VOLTS.nadp;
          return 'full';
        }
        break;
      case 'water':
        if (this.t >= T_WATER * 0.45 && !this._counted) {
          this._counted = true;
          this.ions += IONS_WATER;
          this.splits++;
          this.o2This = this.splits % 2 === 0;
          if (this.o2This) this.o2++;
        }
        if (end(T_WATER, 'idle')) {
          this.hole = false;
          this._counted = false;
          this._go('t1');
          return 'water';
        }
        break;
      default:
        this.ph = 'idle';
        break;
    }
    return '';
  }
}
