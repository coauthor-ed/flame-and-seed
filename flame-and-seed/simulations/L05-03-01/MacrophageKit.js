/**
 * MacrophageKit - L05-03-01 (Book V.3, "Play the macrophage"): the shared model
 * and drawings for the three MacrophageScene presets. Not a scene: no scene
 * class, no course prose.
 *
 * The one idea the family turns on: a bacterium is far too big for any channel,
 * so the cell does the one thing a bilayer is built to do - it flows. The wall
 * dips in as a cup round the bacterium, the two lips meet, and because a
 * bilayer's edges always close they fuse and pinch off a bubble of wall inside
 * the cell. The bacterium ends up in that bubble, and the bubble's inner face is
 * the wall's outer face, so the bacterium has still never touched the cell's
 * insides. And every swallow turns a piece of the cell's surface into a
 * bubble, and the surface does not grow back.
 *
 * Swallow is that model: a wobbled closed loop for the wall, a U-shaped cup
 * spliced into the loop while it wraps, and a separate closed ring for every
 * bubble born. The cup is painted in the outside colour, and so is the inside
 * of every finished bubble - which is the whole point of beat 3, and costs
 * nothing extra to draw.
 *
 * The wall is drawn in cross-section: two rows of Book V molecules, heads out on
 * both faces, tails meeting in the middle. The same molecule the soap lesson
 * drew (L04-03-04/SoapKit.js, drawSoapMol with kind 'wall'), which the
 * magnified cut-away reuses at full size.
 *
 * Real numbers, drawn at true relative size as the Lens card promises: a tissue
 * macrophage about 20 um across, a bacterium about 1.4 um, each bubble about
 * 2.2 um. 16 px per um, so a bacterium really is a fourteenth of the cell.
 * Colours from theme tokens only.
 */
import {
  W, H, font, mix, alpha, darken, lighten, rr, ellipse, blob, pill, outBack, mulberry32, drawCard,
} from '../shared/StoryKit.js';
import { drawSoapMol, headCol, tailCol } from '../L04-03-04/SoapKit.js';

const TAU = Math.PI * 2;

// -- Numbers -------------------------------------------------------------------------

export const CELL_UM = 20;                        // a tissue macrophage, across
export const BACT_UM = 1.4;                       // a bacterium, across
export const VES_UM = 2.2;                        // the bubble one swallow leaves
export const PX_UM = 16;                          // px per micrometre
export const CELL_R = (CELL_UM / 2) * PX_UM;      // 160
export const BACT_R = (BACT_UM / 2) * PX_UM;      // 11.2
export const VES_R = (VES_UM / 2) * PX_UM;        // 17.6
export const CELL_AREA = 4 * Math.PI * (CELL_UM / 2) ** 2;   // 1257 square um
export const VES_AREA = 4 * Math.PI * (VES_UM / 2) ** 2;    // 15.2 square um
export const TOTAL_BACT = 5;

/** Where the cell sits, and the column of cards down its right side. */
export const CX = 268, CY = 320;
export const COL_X = 492, COL_W = 172;
export const INSET = { x: 566, y: 322, r: 72 };

/** The wall's thickness, and the resting place for a bacterium on its face. */
export const BAND = 21;
export const VES_BAND = 11.5;                     // a bubble's wall is drawn thinner
export const WANT = CELL_R + BAND / 2 + BACT_R;   // 159.7
export const MAX_LEAN = 40;

/** The cup, and how long each beat of a swallow takes. */
export const CU_HALF0 = 34;                 // px: the cup's open mouth
export const CU_DEPTH = CELL_R * 0.44;       // 61 px: how far in the tip goes
export const T_STEER = 0.95, T_GRIP = 0.45, T_WRAP = 1.7, T_PINCH = 0.26, T_DRIFT = 1.05, T_BACK = 0.8;
export const FUSE_GAP = 7;                   // px: the lips that never join
export const FUSE_FLASH = 0.55;
export const T_LEAK = 3.0;                   // the no-fuse world's leak, then it stops
export const LEAK_LIFE = 1.5;

/** Where each swallowed bacterium comes to rest: an arc round the inside of the
 *  wall, 72 px apart, so five bubbles read as five and never merge. */
export const SLOTS = [
  { x: 0.437, y: 0.522 }, { x: -0.060, y: 0.681 }, { x: -0.522, y: 0.435 },
  { x: -0.681, y: -0.060 }, { x: -0.437, y: -0.522 },
];

/**
 * The five bacteria in the scrape: one ring, 190 px out from the cell's middle,
 * so the cell has about 33 px of lean to close for each one. b0 top, b1
 * upper right, b2 upper left, b3 left, b4 below right.
 */
export const BACT_HOME = [
  { x: 285, y: 131 }, { x: 414, y: 198 }, { x: 122, y: 198 }, { x: 79, y: 337 }, { x: 390, y: 466 },
];
/** Short names for the select, so the learner can find each bacterium. */
export const BACT_WHERE = ['top', 'upper right', 'upper left', 'left', 'below right'];

// -- Palette, on theme tokens ----------------------------------------------------------

export const cytoCol = (c) => mix(c.bgSurface, c.s5, 0.52);
export const cytoHi = (c) => lighten(cytoCol(c), 0.34);
export const bactCol = (c) => c.s3;
export const protCol = (c) => c.s4;                                   // shaped surface proteins
export const outsideCol = (c) => mix(c.bgDeep, c.labelMuted, 0.2);   // what a bubble holds
export const spentCol = (c) => c.s2;                                  // wall now inside a bubble
export const bandCol = (c) => darken(headCol(c), 0.46);
export const tailBand = (c) => tailCol(c);

// -- Polyline helpers ---------------------------------------------------------------------

function trace(ctx, pts, close) {
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  if (close) ctx.closePath();
}

function offPts(pts, d, closed) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let tx = b.x - a.x, ty = b.y - a.y;
    const L = Math.hypot(tx, ty) || 1;
    out.push({ x: pts[i].x - (ty / L) * d, y: pts[i].y + (tx / L) * d });
  }
  return out;
}

/** Evenly spaced marks along a polyline, each with its outward normal. */
function walk(pts, pitch, closed) {
  const out = [], n = pts.length;
  const segs = closed ? n : n - 1;
  let acc = pitch * 0.4;
  for (let i = 0; i < segs; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const dx = q.x - p.x, dy = q.y - p.y;
    const L = Math.hypot(dx, dy) || 1;
    let s = acc;
    while (s < L) {
      const u = s / L;
      out.push({ x: p.x + dx * u, y: p.y + dy * u, nx: -dy / L, ny: dx / L });
      s += pitch;
    }
    acc = s - L;
  }
  return out;
}

const easeInOut = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

// -- The bilayer, in cross-section ---------------------------------------------------------

/**
 * A stretch of wall, drawn the way the course draws a wall: a soft band with a
 * row of heads on each face and the tails meeting in the middle. o:
 *   closed   the polyline is a ring (no end caps)
 *   band     thickness in px
 *   spent    true paints it in the "wall now inside a bubble" colour
 *   head     head colour, default the soap lesson's
 *   pitch    px between molecules
 */
export function drawBilayer(ctx, c, pts, o = {}) {
  const n = pts.length;
  if (n < 3) return;
  const closed = o.closed !== false;
  const half = (o.band ?? BAND) / 2;
  const head = o.spent ? spentCol(c) : (o.head ?? headCol(c));
  const bead = o.bead ?? 4;
  const up = offPts(pts, half, closed);
  const dn = offPts(pts, -half, closed);
  ctx.save();
  // the body of the wall: a light strip the two rows of heads sit on
  ctx.beginPath();
  trace(ctx, up, closed);
  trace(ctx, dn.slice().reverse(), false);
  ctx.fillStyle = mix(head, c.bgSurface, 0.24);
  ctx.fill();
  // the tails, two per molecule, meeting in the middle of the band
  const marks = walk(pts, o.pitch ?? 17, closed);
  ctx.lineWidth = Math.max(1.5, half * 0.26);
  ctx.lineCap = 'round';
  ctx.strokeStyle = o.spent ? darken(spentCol(c), 0.4) : tailBand(c);
  for (const m of marks) {
    for (const s2 of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(m.x + m.nx * half * 0.72 * s2, m.y + m.ny * half * 0.72 * s2);
      ctx.lineTo(m.x - m.nx * half * 0.1 * s2, m.y - m.ny * half * 0.1 * s2);
      ctx.stroke();
    }
  }
  // one dark line down each face, so the two rows read as two rows
  ctx.strokeStyle = darken(head, 0.55);
  ctx.lineWidth = 2;
  for (const side of [up, dn]) {
    ctx.beginPath();
    trace(ctx, side, closed);
    ctx.stroke();
  }
  // the heads, each its own ball with its own rim
  for (const s2 of [1, -1]) {
    for (const m of marks) {
      const hx = m.x + m.nx * half * s2, hy = m.y + m.ny * half * s2;
      ctx.beginPath();
      ctx.arc(hx, hy + bead * 0.22, bead, 0, TAU);
      ctx.fillStyle = darken(head, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, hy, bead, 0, TAU);
      ctx.fillStyle = s2 > 0 ? head : darken(head, 0.14);
      ctx.fill();
      ctx.strokeStyle = darken(head, 0.55);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  // one lighter highlight, on the face the light comes from
  for (let i = 0; i < marks.length; i += 2) {
    const m = marks[i];
    const s2 = o.spent ? -1 : 1;
    ellipse(ctx, m.x + m.nx * half * s2 - bead * 0.28, m.y + m.ny * half * s2 - bead * 0.28, bead * 0.52, bead * 0.3, -0.5);
    ctx.fillStyle = alpha(lighten(head, 0.6), 0.9);
    ctx.fill();
  }
  ctx.restore();
}

/** A ring of points, for a closed wall. */
export function ringPts(x, y, r, n = 46) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    out.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
  }
  return out;
}

/** A ring with one slice taken out, for the cut-away. */
export function openArc(x, y, r, half, mid, n = 34) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = mid + half + (i / n) * (TAU - 2 * half);
    out.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
  }
  return out;
}

// -- Characters --------------------------------------------------------------------------------

/** A bacterium: a little rod with a cushion, a highlight, two flagella and a face. */
export function drawBacterium(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? bactCol(c);
  const ang = o.ang ?? 0;
  const face = o.face ?? 'calm';
  const wob = 0.05 + 0.04 * Math.sin(t * 3 + (o.ph ?? 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.strokeStyle = darken(col, 0.42);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, s * r * 0.3);
    ctx.quadraticCurveTo(-r * 1.7, s * r * 0.5 + Math.sin(t * 4 + s) * 2, -r * 2.4, s * r * 0.15);
    ctx.stroke();
  }
  const bx = r * 1.18, by = r * 0.86;
  blob(ctx, 0, r * 0.22, bx, by, 6, wob, (o.ph ?? 0) + t * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, 0, 0, bx, by, 6, wob, (o.ph ?? 0) + t * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -bx * 0.3, -by * 0.42, bx * 0.32, by * 0.24, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (face !== 'none') {
    const er = r * 0.2, ex = r * 0.32, ey = -r * 0.08;
    for (const s of [-1, 1]) {
      ellipse(ctx, s * ex, ey, er, er * 1.15);
      ctx.fillStyle = lighten(col, 0.88);
      ctx.fill();
      ellipse(ctx, s * ex + er * 0.24, ey + er * 0.16, er * 0.52, er * 0.6);
      ctx.fillStyle = darken(col, 0.82);
      ctx.fill();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(col, 0.7);
    ctx.beginPath();
    if (face === 'happy') ctx.arc(0, r * 0.32, r * 0.22, 0.12 * Math.PI, 0.88 * Math.PI);
    else if (face === 'worry') ctx.arc(0, r * 0.54, r * 0.2, 1.15 * Math.PI, 1.85 * Math.PI);
    else { ctx.moveTo(-r * 0.18, r * 0.34); ctx.lineTo(r * 0.18, r * 0.34); }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The cell's own face, set into its body. mood: hunt | grip | full. Big eyes
 * with a sparkle, a mouth that says what it is doing, and brows only while it
 * is still hunting.
 */
export function drawCellFace(ctx, c, x, y, s, mood, t) {
  const white = lighten(cytoHi(c), 0.85);
  const ink = darken(cytoCol(c), 0.72);
  const blink = Math.sin(t * 1.15) > 0.962 ? 0.12 : 1;
  for (const k of [-1, 1]) {
    const ex = x + k * s * 0.5, ey = y - s * 0.14;
    ellipse(ctx, ex, ey + s * 0.05, s * 0.3, s * 0.32 * blink);
    ctx.fillStyle = darken(cytoHi(c), 0.45);
    ctx.fill();
    ellipse(ctx, ex, ey, s * 0.27, s * 0.29 * blink);
    ctx.fillStyle = white;
    ctx.fill();
    ellipse(ctx, ex + k * s * 0.05, ey + s * 0.02 * blink, s * 0.13, s * 0.14 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
    ellipse(ctx, ex + k * s * 0.05 - s * 0.05, ey - s * 0.05, s * 0.05, s * 0.05 * blink);
    ctx.fillStyle = white;
    ctx.fill();
    if (mood !== 'hunt') {
      ellipse(ctx, x + k * s * 0.76, y + s * 0.28, s * 0.2, s * 0.11);
      ctx.fillStyle = alpha(protCol(c), 0.45);
      ctx.fill();
    }
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(2.5, s * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'grip') {
    ctx.arc(x, y + s * 0.44, s * 0.17, 0, TAU);
  } else if (mood === 'full') {
    ctx.arc(x, y + s * 0.2, s * 0.3, 0.08 * Math.PI, 0.92 * Math.PI);
  } else {
    ctx.moveTo(x - s * 0.24, y + s * 0.4);
    ctx.lineTo(x + s * 0.24, y + s * 0.36);
  }
  ctx.stroke();
  if (mood === 'hunt') {
    ctx.lineWidth = Math.max(2.5, s * 0.1);
    for (const k of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + k * s * 0.18, y - s * 0.6);
      ctx.lineTo(x + k * s * 0.66, y - s * 0.46);
      ctx.stroke();
    }
  }
}

/** A shaped protein standing on the outer face, closing as o.close goes 0..1. */
export function drawProtein(ctx, c, x, y, ang, o = {}) {
  const col = o.col ?? protCol(c);
  const k = o.close ?? 0;
  const w = o.w ?? 7, h = o.h ?? 11;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  rr(ctx, -w * 0.34, -h * 0.1, w * 0.68, h * 0.7, 3);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  rr(ctx, -w * 0.34, -h * 0.28, w * 0.68, h * 0.7, 3);
  ctx.fillStyle = col;
  ctx.fill();
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(0, -h * 0.4);
    ctx.rotate(s * k * 0.85);
    rr(ctx, -w * 0.2, -h * 0.4, w * 0.4, h * 0.46, 3);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, -w * 0.2, -h * 0.54, w * 0.4, h * 0.46, 3);
    ctx.fillStyle = s < 0 ? lighten(col, 0.16) : col;
    ctx.fill();
    ctx.restore();
  }
  ellipse(ctx, -w * 0.12, h * 0.04, w * 0.16, h * 0.16);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.restore();
}

// -- The wound, as a backdrop ------------------------------------------------------------------

function stadiumOf(ctx, x, y, w, h) {
  const r = h / 2;
  ctx.beginPath();
  ctx.arc(x - w / 2 + r, y, r, Math.PI / 2, Math.PI * 1.5);
  ctx.arc(x + w / 2 - r, y, r, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
}

function drawMicrobeLite(ctx, c, x, y, r) {
  const col = mix(c.bgSurface, c.s1, 0.34);
  blob(ctx, x, y + r * 0.2, r, r * 0.9, 6, 0.1, 0);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.9, 6, 0.1, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
}

/** A red blood cell drifting through: a dim red disc with a pale centre. */
function drawRbc(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x + 1, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(mix(c.s6, c.bgDeep, 0.5), 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = mix(c.s6, c.bgDeep, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.44, 0, TAU);
  ctx.fillStyle = mix(c.s6, c.bgDeep, 0.5);
  ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.4, r * 0.26, r * 0.15, -0.5);
  ctx.fillStyle = alpha(lighten(c.s6, 0.5), 0.4);
  ctx.fill();
}

/**
 * The knee: skin and a scrape across the top, warm tissue under it with collagen
 * bundles, drifting red cells and a few other white cells out of focus.
 */
export function drawTissue(ctx, c) {
  ctx.fillStyle = mix(c.bgDeep, c.s6, 0.13);
  ctx.fillRect(0, 0, W, H);
  // depth: broad soft lobes, so the field is not one flat colour
  for (let i = 0; i < 4; i++) {
    ellipse(ctx, 110 + i * 190, 200 + (i % 2) * 170, 250, 150, 0.3);
    ctx.fillStyle = alpha(i % 2 ? c.s4 : c.s2, 0.035);
    ctx.fill();
  }
  // collagen bundles: paired long strokes, the texture of the dermis
  const rnd = mulberry32(21);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    const x = -40 + rnd() * (W + 80), y = 92 + rnd() * (H - 110);
    const a = -0.5 + rnd() * 1.0, L = 130 + rnd() * 190;
    const bow = 26 + rnd() * 30;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * L * 0.5 - Math.sin(a) * bow * s,
        y + Math.sin(a) * L * 0.5 + Math.cos(a) * bow * s,
        x + Math.cos(a) * L, y + Math.sin(a) * L);
      ctx.strokeStyle = alpha(c.labelMuted, 0.13 + rnd() * 0.07);
      ctx.lineWidth = 3 + rnd() * 2.5;
      ctx.stroke();
    }
  }
  ctx.restore();
  // things drifting through the tissue
  for (const v of [[70, 190, 9], [26, 262, 7], [640, 478, 8], [600, 124, 7], [170, 494, 8]]) {
    drawRbc(ctx, c, v[0], v[1], v[2]);
  }
  for (const v of [[146, 300, 11], [640, 300, 9], [58, 430, 10]]) {
    drawMicrobeLite(ctx, c, v[0], v[1], v[2]);
  }
  // the skin band, its lower edge ragged, with the scrape torn open in it
  const skin = mix(c.wood, c.bgDeep, 0.42);
  const ragged = (dy) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, 30 + dy);
    ctx.lineTo(402, 30 + dy);
    ctx.lineTo(384, 46 + dy);
    ctx.lineTo(356, 32 + dy);
    ctx.lineTo(322, 50 + dy);
    ctx.lineTo(288, 32 + dy);
    ctx.lineTo(244, 46 + dy);
    ctx.lineTo(206, 30 + dy);
    ctx.lineTo(0, 36 + dy);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(0, 4);
  ragged(0);
  ctx.fillStyle = darken(skin, 0.32);
  ctx.fill();
  ctx.restore();
  ragged(0);
  ctx.fillStyle = skin;
  ctx.fill();
  // the raw scrape: a dark red gash with a raised bright lip
  ctx.beginPath();
  ctx.moveTo(244, 44);
  ctx.lineTo(402, 40);
  ctx.lineTo(384, 58);
  ctx.lineTo(322, 60);
  ctx.lineTo(288, 46);
  ctx.closePath();
  ctx.fillStyle = mix(c.s6, c.bgDeep, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(252, 45);
  ctx.lineTo(396, 42);
  ctx.strokeStyle = alpha(lighten(c.s6, 0.35), 0.55);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // the two vessels that opened, and the cells squeezing out of them
  for (const vx of [128, 466]) {
    stadiumOf(ctx, vx, 34, 62, 15);
    ctx.fillStyle = darken(mix(c.s6, c.bgDeep, 0.2), 0.28);
    ctx.fill();
    stadiumOf(ctx, vx, 30, 62, 15);
    ctx.fillStyle = mix(c.s6, c.bgDeep, 0.2);
    ctx.fill();
    stadiumOf(ctx, vx, 30, 44, 5);
    ctx.fillStyle = alpha(lighten(c.s6, 0.4), 0.5);
    ctx.fill();
  }
  for (const v of [[148, 66, 9], [108, 82, 7], [486, 64, 8], [448, 80, 6]]) {
    drawMicrobeLite(ctx, c, v[0], v[1], v[2]);
  }
}

// -- Cards ---------------------------------------------------------------------------------------

/** "your record": how many are in, one tick each. */
export function drawRecord(ctx, c, o = {}) {
  const x = COL_X, y = 44, w = COL_W, h = 168;
  const n = o.n ?? 0;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'your record', x + 14, y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 40, true);
  ctx.fillText(String(n), x + 18, y + 70);
  ctx.font = font(c, 800, 15);
  ctx.fillText('swallowed', x + 58, y + 74);
  for (let i = 0; i < TOTAL_BACT; i++) {
    const tx = x + 26 + i * 28, ty = y + 106, done = i < n;
    ctx.beginPath();
    ctx.arc(tx, ty, 11, 0, TAU);
    ctx.fillStyle = done ? mix(c.bgDeep, c.good, 0.3) : mix(c.bgDeep, c.raised, 0.7);
    ctx.fill();
    if (done) {
      ctx.strokeStyle = c.good;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(tx - 5, ty);
      ctx.lineTo(tx - 1.4, ty + 4);
      ctx.lineTo(tx + 5.4, ty - 4.4);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(tx, ty, 4, 0, TAU);
      ctx.fillStyle = alpha(c.labelMuted, 0.6);
      ctx.fill();
    }
  }
  return { x, y, w, h };
}

/** "wall used": the honest share of the cell's surface the bubbles have taken. */
export function drawBudget(ctx, c, o = {}) {
  const x = COL_X, y = 230, w = COL_W, h = 130;
  const n = o.n ?? 0;
  const u = Math.max(0, Math.min(1, (n * VES_AREA) / CELL_AREA));
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'wall used', x + 14, y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
  const bx = x + 16, bw = w - 32, by = y + 42, bh = 18;
  rr(ctx, bx, by + 3, bw, bh, 9);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  rr(ctx, bx, by, bw, bh, 9);
  ctx.fillStyle = mix(c.raised, c.stroke, 0.5);
  ctx.fill();
  if (n) {
    const fw = Math.max(7, bw * u);
    rr(ctx, bx, by, fw, bh, 9);
    ctx.fillStyle = spentCol(c);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx + fw, by + bh / 2, 4, 0, TAU);
    ctx.fillStyle = lighten(spentCol(c), 0.5);
    ctx.fill();
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 30, true);
  ctx.fillText(`${(u * 100).toFixed(0)}%`, x + 16, y + 92);
  ctx.font = font(c, 700, 13);
  ctx.fillStyle = c.labelMuted;
  ctx.fillText('of the wall', x + 66, y + 94);
  return { x, y, w, h };
}

/**
 * The magnified cut-away: one stretch of wall at full size, built from the real
 * Book V molecules - the same drawSoapMol the soap lesson used - with the
 * bacterium on the face that is now the bubble's inside.
 */
export function drawCutaway(ctx, c, D, o = {}) {
  const { x, y, r } = D;
  ctx.beginPath();
  ctx.arc(x + 3, y + 5, r, 0, TAU);
  ctx.fillStyle = darken(c.bgSurface, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = mix(outsideCol(c), c.bgDeep, 0.2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r - 2, 0, TAU);
  ctx.clip();
  if (o.bact) drawBacterium(ctx, c, x, y - 38, 11, o.t ?? 0, { ang: 0, ph: 1, face: 'worry' });
  // two rows of the real Book V molecule: heads out to each face, tails in
  for (let row = 0; row < 2; row++) {
    const yy = y - 17 + row * 34;
    const ang = row ? -Math.PI / 2 + 0.16 : Math.PI / 2 - 0.16;
    for (let i = 0; i < 3; i++) {
      drawSoapMol(ctx, c, x + (i - 1) * 47 + (row ? 23.5 : 0), yy, ang, 'wall', 0.74);
    }
  }
  // the two tails meeting in the middle, marked the way the soap lesson marked it
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = alpha(c.accent, 0.85);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - r + 4, y);
  ctx.lineTo(x + r - 4, y);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = alpha(c.glass, 0.92);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = alpha(c.label, 0.32);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r - 7, Math.PI * 0.82, Math.PI * 1.32);
  ctx.stroke();
}

// -- The model ---------------------------------------------------------------------------------------

/**
 * The whole lesson in one model: the cell, five bacteria, the cup it makes, the
 * bubbles born, and the wall budget. A scene drives it with step() and paints it
 * with draw(); step() returns the name of the phase that just ended, so a scene
 * can log, pop a chip and fire confetti at the right moment.
 */
export class Swallow {
  /** o.fuse: false is Kabir's world, where the wall's edges never join. */
  constructor(o = {}) {
    this.fuse = o.fuse !== false;
    this.crowd = !!o.crowd;          // dim macrophages in the tissue behind
    this.reset();
  }

  reset() {
    this.n = 0;
    this.phase = 'idle';
    this.phaseT = 0;
    this.target = -1;
    this.leanX = 0;
    this.leanY = 0;
    this.gripU = 0;
    this.wrapU = 0;
    this.cupD = 0;
    this.cupH = 0;
    this.aimA = 0;
    this.fuseAge = -1;
    this.fusePt = { x: CX, y: CY };
    this.gaps = [];                // seams the edges never closed
    this.tornA = 0;
    this.leaks = [];
    this.leakAcc = 0;
    this.mood = 'hunt';
    this.cutOn = false;
    this.bact = BACT_HOME.map((b, i) => ({ x: b.x, y: b.y, r: BACT_R, ph: i * 1.7, gone: false, hx: b.x, hy: b.y }));
    this.ves = [];
    return this;
  }

  get cx() { return CX + this.leanX; }
  get cy() { return CY + this.leanY; }
  get busyPhase() { return this.phase !== 'idle'; }
  get busy() { return this.busyPhase || this.leaks.length > 0; }
  get usedUm() { return this.n * VES_AREA; }
  get usedFrac() { return Math.max(0, Math.min(1, (this.n * VES_AREA) / CELL_AREA)); }
  get lastVes() { return this.ves.length ? this.ves[this.ves.length - 1] : null; }
  get clean() { return this.n >= TOTAL_BACT; }

  /** Which bacterium the learner tapped, or -1. */
  hit(p) {
    for (let i = 0; i < this.bact.length; i++) {
      const b = this.bact[i];
      if (b.gone) continue;
      if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 18) return i;
    }
    return -1;
  }

  /** Start hunting bacterium i, or the next one still out. */
  hunt(i) {
    if (this.busyPhase) return false;
    const k = i == null || i < 0 ? this.bact.findIndex((b) => !b.gone) : i;
    if (k < 0 || this.bact[k].gone) return false;
    this.target = k;
    this.phase = 'steer';
    this.phaseT = 0;
    this.mood = 'hunt';
    return true;
  }

  /**
   * Skip the steer and go straight to the grip: for a beat whose paragraph is the
   * wrapping, which must read as the wrapping the moment the beat begins.
   */
  gripNow(i, phaseT = 0.12) {
    if (this.busyPhase) return false;
    const k = i == null || i < 0 ? this.bact.findIndex((b) => !b.gone) : i;
    if (k < 0 || this.bact[k].gone) return false;
    const b = this.bact[k];
    const dx = b.x - this.cx, dy = b.y - this.cy;
    const dist = Math.hypot(dx, dy) || 1;
    const want = Math.max(0, Math.min(MAX_LEAN, dist - WANT));
    this.leanX = (dx / dist) * want;
    this.leanY = (dy / dist) * want;
    this.target = k;
    this.aimA = Math.atan2(dy, dx);
    // and the bacterium is already resting on the wall, as it would be after the steer
    b.x = this.cx + (dx / dist) * WANT;
    b.y = this.cy + (dy / dist) * WANT;
    this.phase = 'grip';
    this.phaseT = phaseT;
    this.mood = 'grip';
    return true;
  }

  /** Put n bubbles in place at once, for a beat reached without playing. */
  seedVesicles(n) {
    const want = Math.max(0, Math.min(TOTAL_BACT, n));
    this.ves = [];
    for (let i = 0; i < want; i++) {
      const s = SLOTS[i];
      this.ves.push({ r: VES_R, u: 1, fx: s.x, fy: s.y });
      this.bact[i].gone = true;
    }
    this.n = want;
    if (want) this.mood = 'full';
  }

  step(d) {
    if (!this.busyPhase) return null;
    this.phaseT += d;
    const from = this.phase;
    if (this.fuseAge >= 0 && this.fuseAge < FUSE_FLASH) this.fuseAge += d;
    const b = this.bact[this.target];
    switch (this.phase) {
      case 'steer': {
        const dx = b.x - this.cx, dy = b.y - this.cy;
        const dist = Math.hypot(dx, dy) || 1;
        const want = Math.max(0, Math.min(MAX_LEAN, dist - WANT));
        const gx = (dx / dist) * want, gy = (dy / dist) * want;
        const k = Math.min(1, d * 4.5);
        this.leanX += (gx - this.leanX) * k;
        this.leanY += (gy - this.leanY) * k;
        if (this.phaseT >= T_STEER || dist <= WANT + 4) {
          this.leanX = gx;
          this.leanY = gy;
          this.aimA = Math.atan2(b.y - this.cy, b.x - this.cx);
          this.phase = 'grip';
          this.phaseT = 0;
          this.mood = 'grip';
        }
        break;
      }
      case 'grip': {
        this.aimA = Math.atan2(b.y - this.cy, b.x - this.cx);
        this.gripU = Math.min(1, this.phaseT / T_GRIP);
        if (this.phaseT >= T_GRIP) { this.phase = 'wrap'; this.phaseT = 0; }
        break;
      }
      case 'wrap': {
        this.wrapU = Math.min(1, this.phaseT / T_WRAP);
        const grow = easeInOut(Math.min(1, this.wrapU / 0.8));
        const shut = Math.max(0, (this.wrapU - 0.8) / 0.2);
        this.cupD = CU_DEPTH * grow;
        this.cupH = this.fuse
          ? CU_HALF0 * (1 - 0.22 * grow) * (1 - shut)
          : Math.max(FUSE_GAP, CU_HALF0 * (1 - 0.22 * grow));
        this._rideCup(b);
        if (this.fuseAge < 0 && this.wrapU > 0.6) this.fuseAge = 0;   // the neck is thinning
        if (this.wrapU >= 1) { this.phase = this.fuse ? 'pinch' : 'back'; this.phaseT = 0; }
        break;
      }
      case 'pinch': {
        this.wrapU = 1;
        this.cupH = 0;
        this._rideCup(b);
        if (this.phaseT >= T_PINCH) {
          const k = Math.min(TOTAL_BACT - 1, this.ves.length);
          const s = SLOTS[k];
          const v = { r: VES_R, u: 0, fx: s.x, fy: s.y };
          this.ves.push(v);
          b.gone = true;
          this.n = this.ves.length;
          this.fusePt = { x: b.x, y: b.y };
          this.mood = 'full';
          this.phase = 'drift';
          this.phaseT = 0;
        }
        break;
      }
      case 'drift': {
        const v = this.lastVes;
        if (v) v.u = Math.min(1, this.phaseT / T_DRIFT);
        if (this.phaseT >= T_DRIFT) {
          if (v) v.u = 1;
          this.phase = 'idle';
          this.phaseT = 0;
          this.target = -1;
          this.gripU = 0;
        }
        break;
      }
      case 'back': {
        // Kabir's wall: the lips stop short, and the bacterium slides back out.
        const ux = Math.cos(this.aimA), uy = Math.sin(this.aimA);
        b.x += ux * 74 * d;
        b.y += uy * 74 * d;
        this.leanX *= Math.max(0, 1 - d * 1.5);
        this.leanY *= Math.max(0, 1 - d * 1.5);
        if (this.phaseT >= T_BACK) {
          this.tornA = this.aimA;
          // A sheet with rips in it: the seam just tried, and one more it never had.
          const h1 = Math.asin(Math.min(0.9, (FUSE_GAP + 20) / this.radAt(this.aimA)));
          const a2 = this.aimA + 2.35;
          this.gaps = [
            { a: this.aimA, half: h1 },
            { a: a2, half: h1 * 0.62 },
          ];
          this.phase = 'leak';
          this.phaseT = 0;
        }
        break;
      }
      case 'leak': {
        this.cupD *= Math.max(0, 1 - d * 3);
        this.cupH = FUSE_GAP;
        for (const L of this.leaks) { L.x += L.vx * d; L.y += L.vy * d; L.life += d; }
        this.leaks = this.leaks.filter((L) => L.life < LEAK_LIFE);
        this.leakAcc += d;
        if (this.phaseT < T_LEAK) {
          while (this.leakAcc > 0.055) {
            this.leakAcc -= 0.055;
            const a = this.tornA + (Math.random() - 0.5) * 0.9;
            this.leaks.push({
              x: this.cx + Math.cos(a) * (CELL_R - 8), y: this.cy + Math.sin(a) * (CELL_R - 8),
              vx: Math.cos(a) * (36 + Math.random() * 42), vy: Math.sin(a) * (36 + Math.random() * 42) - 12,
              life: 0,
            });
          }
        }
        if (this.phaseT >= T_LEAK && !this.leaks.length) {
          this.phase = 'idle';
          this.phaseT = 0;
          this.target = -1;
          this.gripU = 0;
        }
        break;
      }
      default: break;
    }
    return from !== this.phase ? from : null;
  }

  /** Put the bacterium on the floor of the cup, on the ray it is riding. */
  _rideCup(b) {
    const r = this.radAt(this.aimA);
    const half = Math.max(0.2, this.cupH);
    const mr = Math.sqrt(Math.max(1, r * r - half * half));
    const ux = Math.cos(this.aimA), uy = Math.sin(this.aimA);
    const inw = this.cupD - BAND * 0.5;
    b.x = this.cx + ux * (mr - inw);
    b.y = this.cy + uy * (mr - inw);
  }

  /** The cell's wobbled radius. Driven by t only, so it never enters the model. */
  radAt(a) {
    return CELL_R * (1 + 0.017 * Math.sin(3 * a + 1.2) + 0.013 * Math.sin(2 * a - 0.6));
  }

  /**
   * The wall's centre line. o.cut opens a cut-away wedge at that angle;
   * o.cutHalf says how wide. A torn wall is left open at the seam that never closed.
   */
  outline(t, o = {}) {
    const cx = this.cx, cy = this.cy, N = 112;
    const at = (a) => {
      const r = this.radAt(a);
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
    };
    const arc = (a0, span, n) => {
      const out = [];
      for (let i = 0; i <= n; i++) out.push(at(a0 + (i / n) * span));
      return out;
    };
    // A wall that will not close: leave every seam open. The cytoplasm is still
    // inside it - a rip in a sheet does not empty a cell - so the fill stays whole.
    if (this.gaps.length) {
      const gs = this.gaps
        .map((g) => ({ a0: g.a - g.half, a1: g.a + g.half, half: g.half, a: g.a }))
        .sort((p, q) => p.a0 - q.a0);
      const segs = [];
      let cursor = gs[0].a0;
      for (const g of gs) {
        if (g.a0 > cursor + 0.02) segs.push([cursor, g.a0]);
        cursor = Math.max(cursor, g.a1);
      }
      if (cursor < gs[0].a0 + TAU) segs.push([cursor, gs[0].a0 + TAU]);
      const pts = [];
      for (const [s, e] of segs) for (let i = 0; i <= N; i++) pts.push(at(s + (i / N) * (e - s)));
      return { pts, closed: false, cut: null, cup: null, al: gs[0].half, gaps: gs };
    }
    if (o.cut != null) {
      const half = o.cutHalf ?? 1.0;
      return { pts: arc(o.cut + half, TAU - 2 * half, N), closed: false, al: half, cup: null };
    }
    if (this.cupH > 0.6 && this.cupD > 0.5) {
      const r = this.radAt(this.aimA);
      const half = Math.max(0.2, this.cupH);
      const mr = Math.sqrt(Math.max(1, r * r - half * half));
      const al = Math.asin(Math.min(0.995, half / r));
      const ux = Math.cos(this.aimA), uy = Math.sin(this.aimA);
      const vx = -uy, vy = ux;
      const M = 22, cup = [];
      for (let i = 0; i <= M; i++) {
        const s = -0.09 + (i / M) * 1.18;
        const lat = half * (1 - 2 * s);
        const inw = this.cupD * Math.pow(Math.sin(Math.PI * s), 0.78);
        cup.push({ x: cx + ux * (mr - inw) + vx * lat, y: cy + uy * (mr - inw) + vy * lat });
      }
      const out = cup.slice();
      const span = TAU - 2 * al;
      for (let i = 1; i < N; i++) out.push(at(this.aimA + al + (i / N) * span));
      return { pts: out, closed: true, cut: null, cup, al };
    }
    const out = [];
    for (let i = 0; i < N; i++) out.push(at((i / N) * TAU));
    return { pts: out, closed: true, cut: null, cup: null };
  }

  /** Cytoplasm; the cup is painted in the outside colour, as every bubble's inside is. */
  drawCytoplasm(ctx, c, ol) {
    const cx = this.cx, cy = this.cy, N = 96;
    const body = (a) => {
      const r = this.radAt(a) - BAND * 0.5;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
    };
    const ring = () => {
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const p = body((i / N) * TAU);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
    };
    ring();
    ctx.fillStyle = cytoCol(c);
    ctx.fill();
    if (ol.cup) {
      ctx.beginPath();
      trace(ctx, ol.cup, false);
      ctx.fillStyle = outsideCol(c);
      ctx.fill();
    }
    ctx.save();
    ring();
    ctx.clip();
    // a soft inner zone, so the body is not one flat disc
    ellipse(ctx, cx + CELL_R * 0.22, cy + CELL_R * 0.3, CELL_R * 0.66, CELL_R * 0.56, 0.4);
    ctx.fillStyle = alpha(cytoHi(c), 0.28);
    ctx.fill();
    // the wet gloss, hugging the inside of the wall on the lit side
    ctx.beginPath();
    ctx.arc(cx, cy, CELL_R - BAND * 0.5 - 9, 2.5, 4.6);
    ctx.strokeStyle = alpha(lighten(cytoHi(c), 0.35), 0.3);
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, CELL_R - BAND * 0.5 - 22, 2.8, 4.2);
    ctx.strokeStyle = alpha(lighten(cytoHi(c), 0.3), 0.16);
    ctx.lineWidth = 5;
    ctx.stroke();
    this._organelles(ctx, c, ol);
    ctx.restore();
  }

  /** What floats in the cytoplasm: two power plants, a couple of spare bubbles,
   *  and free ribosomes. All fixed, so the cell looks the same at rest. */
  _organelles(ctx, c, ol) {
    const cx = this.cx, cy = this.cy;
    const rnd = mulberry32(5);
    const clear = (x, y) => {
      if (!ol.cup) return true;
      const da = ((Math.atan2(y - cy, x - cx) - this.aimA + Math.PI * 3) % TAU) - Math.PI;
      return !(Math.abs(da) < ol.al + 0.2 && Math.hypot(x - cx, y - cy) > CELL_R - this.cupD - 18);
    };
    for (let i = 0; i < 5; i++) {
      const a = 0.7 + i * 0.62, d = 0.3 + (i % 2) * 0.16;
      const x = cx + Math.cos(a) * d * CELL_R, y = cy + Math.sin(a) * d * CELL_R;
      if (!clear(x, y)) continue;
      const rr = 10 + (i % 3) * 2, rot = a + 0.6;
      ellipse(ctx, x + 1.5, y + 2.5, rr, rr * 0.52, rot);
      ctx.fillStyle = alpha(darken(c.s4, 0.45), 0.85);
      ctx.fill();
      ellipse(ctx, x, y, rr, rr * 0.52, rot);
      ctx.fillStyle = alpha(mix(c.s4, c.bgSurface, 0.44), 0.85);
      ctx.fill();
      ctx.strokeStyle = alpha(darken(c.s4, 0.4), 0.6);
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const ox = Math.cos(rot + 1.57) * (k - 1) * rr * 0.42;
        const oy = Math.sin(rot + 1.57) * (k - 1) * rr * 0.42;
        ctx.moveTo(x + ox - Math.cos(rot) * rr * 0.6, y + oy - Math.sin(rot) * rr * 0.6);
        ctx.lineTo(x + ox + Math.cos(rot) * rr * 0.6, y + oy + Math.sin(rot) * rr * 0.6);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const a = 1.5 + i * 1.1, d = 0.46;
      const x = cx + Math.cos(a) * d * CELL_R, y = cy + Math.sin(a) * d * CELL_R;
      if (!clear(x, y)) continue;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, TAU);
      ctx.fillStyle = alpha(mix(c.s7, c.bgSurface, 0.3), 0.8);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, TAU);
      ctx.strokeStyle = alpha(lighten(c.s7, 0.4), 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (let i = 0; i < 22; i++) {
      const a = rnd() * TAU, d = 0.14 + rnd() * 0.62;
      const x = cx + Math.cos(a) * d * CELL_R, y = cy + Math.sin(a) * d * CELL_R;
      if (!clear(x, y)) continue;
      ctx.beginPath();
      ctx.arc(x, y, 2 + rnd() * 2.2, 0, TAU);
      ctx.fillStyle = alpha(rnd() < 0.5 ? c.s2 : c.labelMuted, 0.45);
      ctx.fill();
    }
  }

  drawBacteria(ctx, c, t) {
    for (let i = 0; i < this.bact.length; i++) {
      const b = this.bact[i];
      if (b.gone) continue;
      const isTarget = i === this.target;
      const inCup = isTarget && (this.phase === 'wrap' || this.phase === 'pinch');
      let x = b.x, y = b.y;
      if (!isTarget) {
        x += Math.sin(t * 0.9 + b.ph) * 5;
        y += Math.cos(t * 0.75 + b.ph * 1.3) * 5;
      }
      drawBacterium(ctx, c, x, y, b.r, t, {
        ang: inCup ? this.aimA + Math.PI : Math.atan2(this.cy - y, this.cx - x) + Math.PI / 2,
        ph: b.ph,
        face: this.gaps.length || (this.gripU > 0.02 && isTarget) ? 'worry' : 'calm',
      });
    }
    if (this.gripU > 0.02 && !this.gaps.length && this.target >= 0) {
      const b = this.bact[this.target];
      for (const s of [-1, 1]) {
        const a = this.aimA + s * 1.45;
        drawProtein(ctx, c, b.x + Math.cos(a) * (BACT_R + 9), b.y + Math.sin(a) * (BACT_R + 9),
          a + Math.PI / 2, { close: this.gripU, w: 8.5, h: 13 });
      }
    }
  }

  drawProteins(ctx, c, t) {
    if (this.gripU > 0.02) return;                 // the gripping pair rides on the bacterium
    const skip = this.cupH > 0.6 ? this.aimA : null;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.2;
      if (skip != null) {
        const da = Math.abs(((a - skip + Math.PI * 3) % TAU) - Math.PI);
        if (da > Math.PI - 0.42) continue;
      }
      const r = this.radAt(a) + BAND * 0.44;
      drawProtein(ctx, c, this.cx + Math.cos(a) * r, this.cy + Math.sin(a) * r, a - Math.PI / 2, {
        close: 0.12 + 0.1 * Math.sin(t * 1.2 + i), w: 7, h: 11,
      });
    }
  }

  /** Where a bubble sits now: easing from where it pinched off to its slot. */
  vesAt(i) {
    const v = this.ves[i];
    const tx = this.cx + v.fx * CELL_R, ty = this.cy + v.fy * CELL_R;
    const e = outBack(Math.min(1, v.u));
    return { x: this.fusePt.x + (tx - this.fusePt.x) * e, y: this.fusePt.y + (ty - this.fusePt.y) * e };
  }

  drawVesicles(ctx, c, t) {
    for (let i = 0; i < this.ves.length; i++) {
      const p = this.vesAt(i);
      ctx.beginPath();
      ctx.arc(p.x, p.y, this.ves[i].r, 0, TAU);
      ctx.fillStyle = outsideCol(c);
      ctx.fill();
      // The cut-away opens the last bubble, not the whole cell: a slice of wall
      // with the bacterium sitting on it, which is what the slide asks to see.
      const open = this.cutOn && i === this.ves.length - 1;
      const pts = open ? openArc(p.x, p.y, this.ves[i].r, 0.8, -0.6) : ringPts(p.x, p.y, this.ves[i].r);
      drawBilayer(ctx, c, pts, {
        closed: !open, band: VES_BAND, spent: true, pitch: 9, bead: 3,
      });
      if (open) this._cutFace(ctx, c, p.x, p.y, this.ves[i].r, 0.8, -0.6);
      drawBacterium(ctx, c, p.x, p.y, BACT_R, t, { ang: 0.6, ph: i * 1.7, face: 'worry' });
    }
  }

  /** The two cut edges of an opened bubble: flat, clean faces, not a rip. */
  _cutFace(ctx, c, x, y, r, half, mid) {
    for (const s of [-1, 1]) {
      const a = mid + s * half;
      const ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r;
      const ix = x + Math.cos(a) * (r - VES_BAND * 0.5), iy = y + Math.sin(a) * (r - VES_BAND * 0.5);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ix, iy);
      ctx.strokeStyle = lighten(spentCol(c), 0.5);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  drawWall(ctx, c, ol) {
    drawBilayer(ctx, c, ol.pts, { closed: ol.closed, band: BAND, pitch: 16, bead: 4 });
    // ragged tips at every seam that never met
    for (const g of ol.gaps || []) {
      for (const s of [-1, 1]) {
        const a = g.a + s * g.half;
        const e = { x: this.cx + Math.cos(a) * this.radAt(a), y: this.cy + Math.sin(a) * this.radAt(a) };
        ctx.save();
        ctx.strokeStyle = spentCol(c);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const a2 = a + s * (0.1 + i * 0.16);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + Math.cos(a2) * 10, e.y + Math.sin(a2) * 10);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  drawLeaks(ctx, c) {
    for (const L of this.leaks) {
      const k = 1 - L.life / LEAK_LIFE;
      ctx.beginPath();
      ctx.arc(L.x, L.y, 2 + 3.2 * (1 - k), 0, TAU);
      ctx.fillStyle = alpha(cytoCol(c), k * 0.85);
      ctx.fill();
    }
  }

  draw(ctx, c, t) {
    drawTissue(ctx, c);
    if (this.crowd) this._ghosts(ctx, c, t);
    const ol = this.outline(t, {});
    this.drawCytoplasm(ctx, c, ol);
    this.drawWall(ctx, c, ol);
    this.drawBacteria(ctx, c, t);
    this.drawProteins(ctx, c, t);
    this.drawVesicles(ctx, c, t);
    this.drawLeaks(ctx, c);
    drawCellFace(ctx, c, this.cx + CELL_R * 0.36, this.cy, 34, this.mood, t);
    return ol;
  }

  _ghosts(ctx, c, t) {
    for (const g of [{ x: 66, y: 424, r: 34, ph: 0.4 }, { x: 600, y: 434, r: 40, ph: 1.9 }]) {
      const bob = Math.sin(t * 0.7 + g.ph) * 4;
      ctx.beginPath();
      ctx.arc(g.x, g.y + bob, g.r, 0, TAU);
      ctx.fillStyle = alpha(cytoCol(c), 0.5);
      ctx.fill();
      drawBilayer(ctx, c, ringPts(g.x, g.y + bob, g.r), {
        closed: true, band: 11, pitch: 15, bead: 2.4, head: mix(c.s1, c.bgDeep, 0.35),
      });
      drawCellFace(ctx, c, g.x - g.r * 0.12, g.y + bob + g.r * 0.18, 12, 'full', t + g.ph);
    }
  }
}
