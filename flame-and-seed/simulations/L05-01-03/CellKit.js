/**
 * CellKit - lesson V.1.3, "Rooms that are chemistry": the cut-away cell, the
 * six rooms inside it, the probe that reads a room, and the soup you get when
 * the inner walls come off.
 *
 * Not a scene: no class here is a StoryScene, and the check runner must not
 * mistake anything for one. Shared by the three scenes of L05-01-03, so one
 * cell, one membrane drawing, one colour per room and one set of numbers serve
 * the observe tour, the labelled replay and the what-if.
 *
 * THE ART. One drawing idea carries the whole lesson: a membrane is a ring of
 * beads, a head on each face and a tail in the middle - the bilayer from
 * L05-01-01, drawn the same way for the cell's own wall and for every room
 * inside it. Only the INSIDE of a room is false-coloured, which is exactly what
 * the Lens card promises. The cellulose fence outside the wall is drawn as
 * wooden rods, so the wall and the fence never look like the same thing.
 *
 * THE NUMBERS (the sim's own; the slide's are used exactly where it gives one).
 *   open room pH 7.2, acid bag pH 5.0        (both from blk-l05-01-03-s03)
 *   spilled pH 6.0                           (from blk-l05-01-03-s05)
 *   7.2 -> 6.0 is 10^1.2 = 16x more hydrogen ions, the Book III.7 mixing rule.
 *     That multiplier is arithmetic, not the mechanism: the slide says the pH
 *     only moves a little and is not what sets the cutters loose, so nothing
 *     prints the 16x. SPILL_TIMES is kept because it documents where 6.0 comes
 *     from, not because a chip shows it.
 *   open room 25.0 C, power plant 25.6 C     ("slightly above the rest")
 *   light meter: dark everywhere but the green panel, which reads full light
 *   workshop floor: 8 protein chains, one every 0.6 s (4.8 s of work)
 *   the soup: 60 s of cell time in 7.5 s on screen, ATP 6 -> 0
 *   root cell 0.1 mm across, drawn 1000x too big (Lens card)
 */
import {
  rr, ellipse, blob, pill, font, alpha, mix, lighten, darken, mulberry32, sparkle, leader,
  drawCard, drawWall, drawSunbeam, popAt,
} from '../shared/StoryKit.js';
import { drawATP } from '../shared/WaterKit.js';
import { drawTape } from '../L04-08-02/TapeKit.js';

// -- The numbers -----------------------------------------------------------------

export const PH_OPEN = 7.2;
export const PH_ACID = 5.0;
export const PH_SPILL = 6.0;
/** How many times more hydrogen ions the spill leaves in the open room. */
export const SPILL_TIMES = Math.round(Math.pow(10, PH_OPEN - PH_SPILL));
export const T_ROOM = 25.0;
export const T_POWER = 25.6;
/** Protein chains the workshop floor makes in one run, and the gap between them. */
export const CHAINS = 8;
export const CHAIN_S = 0.6;
/** Cell time the soup run stands for, and how long it takes on screen. */
export const SOUP_CLOCK_S = 60;
export const SOUP_RUN_S = 7.5;
/** ATP in the power plant before the soup, and after. */
export const ATP_MAX = 6;

/** The cell's own wall, and the water inside it. */
export const CELL = { x: 18, y: 76, w: 386, h: 420, r: 58 };
export const INNER = { x: CELL.x + 15, y: CELL.y + 15, w: CELL.w - 30, h: CELL.h - 30 };

// -- The six rooms ---------------------------------------------------------------

/**
 * The rooms, in tour order. kind picks the drawing; `at` is the room's own shape
 * (x, y and r, or rx/ry/rot, or the ribbon's box); `chip` is where its name chip
 * sits in the open water (to: where its leader line starts, null for the open
 * room, which has no membrane of its own to point at). `cell: 'leaf'` marks the
 * one room a root cell does not have.
 */
export const ROOMS = [
  {
    id: 'open', name: 'open room', tag: 'open room', kind: 'space', col: 's1',
    ph: PH_OPEN, temp: T_ROOM, light: 'dark', full: 'water, proteins, sugars', two: false,
    at: { x: 196, y: 264 }, chip: { x: 300, y: 96, to: { x: 244, y: 118 } },
  },
  {
    id: 'kernel', name: 'kernel', tag: 'kernel', kind: 'ball', col: 's5',
    ph: PH_OPEN, temp: T_ROOM, light: 'dark', full: 'the DNA tape', two: true,
    at: { x: 112, y: 194, r: 52 }, chip: { x: 170, y: 108, to: { x: 152, y: 152 } },
  },
  {
    id: 'acid', name: 'acid bag', tag: 'acid bag', kind: 'ball', col: 's6',
    ph: PH_ACID, temp: T_ROOM, light: 'dark', full: 'cutters, worn-out bits', two: false,
    at: { x: 302, y: 164, r: 42 }, chip: { x: 216, y: 228, to: { x: 280, y: 200 } },
  },
  {
    id: 'floor', name: 'workshop floor', tag: 'workshop', kind: 'ribbon', col: 's4',
    ph: PH_OPEN, temp: T_ROOM, light: 'dark', full: 'new protein chains', two: false,
    at: { x: 130, y: 356, w: 180, h: 84 }, chip: { x: 132, y: 444, to: { x: 150, y: 398 } },
  },
  {
    id: 'power', name: 'power plant', tag: 'power plant', kind: 'bean', col: 'flame',
    ph: PH_OPEN, temp: T_POWER, light: 'dark', full: 'sugar in, ATP out', two: true,
    at: { x: 330, y: 306, rx: 50, ry: 33, rot: -0.22 }, chip: { x: 208, y: 264, to: { x: 282, y: 288 } },
  },
  {
    id: 'green', name: 'green panel', tag: 'green panel', kind: 'disc', col: 's3',
    ph: PH_OPEN, temp: T_ROOM, light: 'full light', full: 'light in, sugar out',
    two: true, cell: 'leaf',
    at: { x: 302, y: 420, rx: 54, ry: 33 }, chip: { x: 162, y: 432, to: { x: 246, y: 424 } },
  },
];

export const ROOM = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

/**
 * A room's chip colour. The open room is the water itself, so its own s1 would
 * disappear against it: its name is written in the accent instead.
 */
export function roomCol(c, r) {
  return c[r.col === 's1' ? 'accent' : r.col];
}
export const TOUR = ['open', 'kernel', 'acid', 'floor', 'power', 'green'];

/** The rooms a cell actually has, in tour order. */
export function roomsOf(cell) {
  return TOUR.map((id) => ROOM[id]).filter((r) => !r.cell || r.cell === cell);
}

/** Inside a room's drawn shape? */
export function inRoom(r, x, y) {
  const a = r.at;
  if (r.kind === 'space') return insideCell(x, y);
  if (r.kind === 'ribbon') {
    return Math.abs(x - a.x) < a.w / 2 + 8 && Math.abs(y - a.y) < a.h / 2 + 8;
  }
  const dx = x - a.x, dy = y - a.y;
  const c = Math.cos(a.rot || 0), s = Math.sin(a.rot || 0);
  const ex = (a.rx ?? a.r) + 2, ey = (a.ry ?? a.r) + 2;   // the drawn body, membrane beads and all
  const u = (dx * c + dy * s) / ex;
  const v = (-dx * s + dy * c) / ey;
  return u * u + v * v <= 1;
}

function insideCell(x, y) {
  return rrInside(CELL, x, y, 4);
}

function rrInside(b, x, y, pad = 0) {
  const x0 = b.x + pad, y0 = b.y + pad, x1 = b.x + b.w - pad, y1 = b.y + b.h - pad;
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const r = Math.min(b.r ?? 0, (x1 - x0) / 2, (y1 - y0) / 2);
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return Math.hypot(x - cx, y - cy) <= r + 0.01;
}

/** Which room is at (x, y)? The open room is everywhere else inside the cell. */
export function roomAt(x, y, cell) {
  if (!insideCell(x, y)) return null;
  for (const id of TOUR) {
    const r = ROOM[id];
    if (r.cell && r.cell !== cell) continue;
    if (r.kind === 'space') continue;
    if (inRoom(r, x, y)) return r;
  }
  return ROOM.open;
}

// -- Membranes: the bilayer as a ring of beads ------------------------------------

function bar(ctx, x0, y0, x1, y1, w) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Closed polyline of the rooms and the cell: circles, ellipses, rounded rects. */
function circlePts(cx, cy, r, n = 40) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return out;
}

function ellipsePts(cx, cy, rx, ry, n = 40, rot = 0) {
  const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const px = Math.cos(a) * rx, py = Math.sin(a) * ry;
    out.push({ x: cx + px * c - py * s, y: cy + px * s + py * c });
  }
  return out;
}

/** A rounded rectangle walked by arc length, so the beads keep even spacing. */
function rrPts(b, step = 6) {
  const { x, y, w, h, r } = b;
  const out = [];
  const line = (x0, y0, x1, y1) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let i = 0; i < n; i++) out.push({ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n });
  };
  const arc = (cx, cy, a0, a1) => {
    const n = Math.max(3, Math.round((Math.abs(a1 - a0) * r) / step));
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
  };
  const H = Math.PI / 2;
  line(x + r, y, x + w - r, y);
  arc(x + w - r, y + r, -H, 0);
  line(x + w, y + r, x + w, y + h - r);
  arc(x + w - r, y + h - r, 0, H);
  line(x + w - r, y + h, x + r, y + h);
  arc(x + r, y + h - r, H, Math.PI);
  line(x, y + h - r, x, y + r);
  arc(x + r, y + r, Math.PI, Math.PI * 1.5);
  return out;
}

function ringUnits(pts, gap) {
  const out = [];
  let carry = gap * 0.5;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) continue;
    const ux = dx / len, uy = dy / len;
    let s = carry;
    while (s < len) {
      out.push({ x: a.x + ux * s, y: a.y + uy * s, nx: -uy, ny: ux });
      s += gap;
    }
    carry = s - len;
  }
  return out;
}

/**
 * The bilayer: a head bead on each face, tails meeting in the middle. Drawn
 * tails-first so the heads sit on top, the way a phospholipid sheet looks in
 * cross-section. o: { head, tail, gap, hr, th, alpha }
 */
export function drawBeadRing(ctx, c, pts, o = {}) {
  const head = o.head ?? c.s7;      // reads on the water in the light theme too
  const tail = o.tail ?? darken(c.s7, 0.55);
  const units = ringUnits(pts, o.gap ?? 11);
  const th = o.th ?? 4.4;
  const hr = o.hr ?? 2.5;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.strokeStyle = tail;
  for (const u of units) bar(ctx, u.x - u.nx * th, u.y - u.ny * th, u.x + u.nx * th, u.y + u.ny * th, 3);
  for (const u of units) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(u.x + s * u.nx * (th + hr * 0.7), u.y + s * u.ny * (th + hr * 0.7), hr, 0, Math.PI * 2);
      ctx.fillStyle = head;
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The cellulose fence: wooden rods, a cushion band and a highlight. */
export function drawFence(ctx, c, box, o = {}) {
  const pts = rrPts(box, 6);
  const wood = o.col ?? c.wood;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.strokeStyle = darken(wood, 0.45);
  ctx.lineWidth = 13;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = wood;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = lighten(wood, 0.4);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const off = ringUnits(pts, 13);
  for (const u of off) {
    ctx.moveTo(u.x + u.nx * 2.5, u.y + u.ny * 2.5);
    ctx.lineTo(u.x - u.nx * 2.5, u.y - u.ny * 2.5);
  }
  ctx.stroke();
  ctx.restore();
}

// -- Rooms ------------------------------------------------------------------------

/** The outline a room's own membrane follows. */
export function roomOutline(r, grow = 6) {
  const a = r.at;
  if (r.kind === 'ball') return circlePts(a.x, a.y, a.r + grow, 40);
  if (r.kind === 'bean' || r.kind === 'disc') {
    return ellipsePts(a.x, a.y, a.rx + grow, a.ry + grow, 40, a.rot);
  }
  return null;   // the ribbon has its own folded path
}

/** Cushion + fill + highlight for any room shape. */
function roomBody(ctx, c, r, alphaK = 1) {
  const col = c[r.col];
  const a = r.at;
  ctx.save();
  ctx.globalAlpha *= alphaK;
  const fill = mix(c.bgSurface, col, 0.4);
  if (r.kind === 'ball' || r.kind === 'bean' || r.kind === 'disc') {
    const rx = (a.rx ?? a.r) + 2, ry = (a.ry ?? a.r) + 2;
    ellipse(ctx, a.x, a.y + 4, rx, ry, a.rot || 0);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ellipse(ctx, a.x, a.y, rx, ry, a.rot || 0);
    ctx.fillStyle = fill;
    ctx.fill();
    ellipse(ctx, a.x - rx * 0.28, a.y - ry * 0.4, rx * 0.34, ry * 0.24, a.rot || 0);
    ctx.fillStyle = alpha(lighten(col, 0.55), 0.5);
    ctx.fill();
  }
  ctx.restore();
}

/** The workshop floor's folded membrane path, as a list of points. */
export function ribbonPts(r, n = 54) {
  const a = r.at;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    out.push({
      x: a.x - a.w / 2 + a.w * u,
      y: a.y + Math.sin(u * Math.PI * 2) * (a.h / 2 - 10),
    });
  }
  return out;
}

/** A cutter: a pac-man, mouth open. It is Lock and Shape with no extra words. */
export function drawCutter(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s6;
  const open = 0.85 + 0.12 * Math.sin(t * 1.6 + (o.ph ?? 0));
  const a0 = t * 0.5 + (o.ph ?? 0);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, r, a0 + open, a0 - open + Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.34, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.65);
  ctx.fill();
  ctx.restore();
}

/** A loose molecule: protein (a nub that fits a cutter) or anything else. */
export function drawMolecule(ctx, c, m, o = {}) {
  const col = c[m.col ?? 's2'];
  const r = m.r;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  blob(ctx, m.x, m.y + 2.5, r, r * 0.92, 7, 0.1, m.ph);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  blob(ctx, m.x, m.y, r, r * 0.92, 7, 0.1, m.ph);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(m.x - r * 0.3, m.y - r * 0.34, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.6);
  ctx.fill();
  if (m.fits) {                       // the nub a cutter's mouth closes on
    ctx.beginPath();
    ctx.arc(m.x + r * 0.82, m.y - r * 0.2, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

/** One half of a molecule that has just been taken apart. */
export function drawFragment(ctx, c, f) {
  const col = c[f.col ?? 's2'];
  ctx.save();
  ctx.globalAlpha *= Math.max(0, 1 - f.life / f.max);
  blob(ctx, f.x, f.y, f.r, f.r * 0.9, 6, 0.12, f.ph);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

// -- The cell ---------------------------------------------------------------------

/**
 * The whole cut-away: fence, the cell's own bilayer, the water of the open room,
 * its drifting molecules, then every room this cell has.
 * o: { cell, t, wall (1 = membranes up, 0 = all inner walls gone), hi (room id),
 *      drift, floor, soup }
 */
export function drawCell(ctx, c, o) {
  const cell = o.cell ?? 'root';
  const wall = o.wall ?? 1;
  const t = o.t;
  drawFence(ctx, c, { x: CELL.x - 8, y: CELL.y - 8, w: CELL.w + 16, h: CELL.h + 16, r: CELL.r + 8 }, { alpha: 1 });
  // The water of the open room, and the wall that holds it.
  ctx.save();
  rr(ctx, CELL.x, CELL.y, CELL.w, CELL.h, CELL.r);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.2);
  ctx.fill();
  ctx.restore();
  o.drift?.draw(ctx, c);
  drawBeadRing(ctx, c, rrPts(CELL, 6), { gap: 12, th: 5, hr: 2.8 });
  if (cell === 'leaf') {
    drawSunbeam(ctx, c, 470, 560, 236, 320, 0, 470, 0.9);
  }
  for (const r of ROOMS) {
    if (r.cell && r.cell !== cell) continue;
    if (r.kind === 'space') continue;
    drawRoom(ctx, c, r, { t, wall, hi: o.hi === r.id, floor: o.floor, soup: o.soup });
  }
}

/** One room, membrane and contents. */
export function drawRoom(ctx, c, r, o = {}) {
  const t = o.t ?? 0;
  const k = r.kind === 'space' ? 1 : (o.wall ?? 1);
  if (k <= 0.02) return;
  roomBody(ctx, c, r, k);
  if (r.kind === 'ball') {
    if (r.id === 'acid') drawAcidBag(ctx, c, r, t, k, o);
    if (r.id === 'kernel') drawKernel(ctx, c, r, t, k);
  } else if (r.kind === 'bean') {
    drawBean(ctx, c, r, t, k, o);
  } else if (r.kind === 'disc') {
    drawDisc(ctx, c, r, t, k, o);
  } else if (r.kind === 'ribbon') {
    drawRibbon(ctx, c, r, t, k, o);
    if (o.hi) ribbonGlow(ctx, c, r, t);
  }
  // Every room is a bubble of the same bilayer, and the ones with a second
  // membrane get a second ring: the power plant, the green panel, the kernel.
  if (r.kind !== 'ribbon') {
    drawBeadRing(ctx, c, roomOutline(r, 6), { gap: 9, th: 3.6, hr: 2.1, alpha: k });
    if (r.two) drawBeadRing(ctx, c, roomOutline(r, -3), { gap: 9, th: 3.4, hr: 2, alpha: k });
  }
  if (o.hi && r.kind !== 'ribbon') {
    ctx.save();
    ctx.globalAlpha *= 0.42 + 0.2 * Math.sin(t * 4);
    ctx.strokeStyle = c.accent;
    ctx.lineCap = 'round';
    {
      const a = r.at;
      const rx = (a.rx ?? a.r) + 13, ry = (a.ry ?? a.r) + 13;
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, rx, ry, a.rot || 0, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** The workshop floor's highlight: a dashed line along the fold, not a box round it. */
function ribbonGlow(ctx, c, r, t) {
  const pts = ribbonPts(r);
  ctx.save();
  ctx.globalAlpha *= 0.66 * (0.7 + 0.3 * Math.sin(t * 4));
  ctx.strokeStyle = c.accent;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 7]);
  ctx.stroke();
  ctx.restore();
}

/** The acid bag: cutters loose inside it, and worn-out bits they are working on. */
function drawAcidBag(ctx, c, r, t, k, o) {
  const a = r.at;
  const soup = o.soup;
  const leak = soup ? 1 - (o.wall ?? 1) : 0;
  ctx.save();
  ctx.globalAlpha *= k;
  for (let i = 0; i < 4; i++) {
    const ph = i * 1.7;
    const a1 = t * (0.5 + i * 0.13) + ph;
    const rr2 = a.r * (0.34 + 0.16 * (i % 2));
    const x = a.x + Math.cos(a1) * rr2;
    const y = a.y + Math.sin(a1) * rr2 * 0.85;
    drawCutter(ctx, c, x, y, 8, t, { ph, col: c.warning, alpha: 1 - leak * 0.15 });
  }
  for (let i = 0; i < 5; i++) {
    const a1 = -t * (0.3 + i * 0.07) + i * 1.3;
    drawMolecule(ctx, c, {
      x: a.x + Math.cos(a1) * a.r * 0.6, y: a.y + Math.sin(a1) * a.r * 0.5,
      r: 5, fits: i % 2 === 0, col: i % 2 ? 'waste' : 's2', ph: i,
    }, { alpha: 0.9 });
  }
  ctx.restore();
}

/** The kernel: a loose coil of the DNA tape, wound inside the inner membrane. */
function drawKernel(ctx, c, r, t, k) {
  const a = r.at;
  ctx.save();
  ctx.globalAlpha *= k;
  for (let i = 0; i < 3; i++) {
    const ang = t * 0.16 + (i / 3) * Math.PI * 2;
    const rad = a.r * 0.52;
    const cx = a.x + Math.cos(ang) * rad * 0.5;
    const cy = a.y + Math.sin(ang) * rad * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang + Math.PI / 2 + Math.sin(t * 0.7 + i) * 0.08);
    drawTape(ctx, c, { x: -26, y: 0, w: 52, col: c.accent, cuts: [0, 0, 0, 0, 0, 0, 0], beadH: 9 });
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(a.x, a.y, a.r * 0.86, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.s5, 0.4);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** The power plant: two membranes, folds inside, ATP recharging between them. */
function drawBean(ctx, c, r, t, k, o) {
  const a = r.at;
  const soup = o.soup;
  const atp = soup ? soup.atp : ATP_MAX;
  ctx.save();
  ctx.globalAlpha *= k;
  // the folds of the inner membrane
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const path = (col, wid) => {
      ctx.beginPath();
      for (let s = 0; s <= 10; s++) {
        const u = s / 10;
        const ang = u * Math.PI - Math.PI / 2;
        const lx = Math.cos(ang) * (a.rx - 10);
        const ly = Math.sin(ang) * (a.ry - 8) + i * 10;
        const px = a.x + lx * Math.cos(a.rot) - ly * Math.sin(a.rot);
        const py = a.y + lx * Math.sin(a.rot) + ly * Math.cos(a.rot);
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = wid;
      ctx.stroke();
    };
    path(darken(c.flame, 0.5), 7);
    path(lighten(c.flame, 0.5), 3.5);
  }
  // ATP coins, drifting out of the folds
  const n = Math.round(atp / 2);
  for (let i = 0; i < n; i++) {
    const u = (t * 0.45 + i / Math.max(1, n)) % 1;
    const ang = -1.1 + i * 0.9;
    const x = a.x + Math.cos(ang) * (a.rx + 6) * (0.5 + u * 0.8);
    const y = a.y + Math.sin(ang) * (a.ry + 4) - u * 14;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.7, 0.7);
    drawATP(ctx, c, 0, 0, 3, { alpha: Math.max(0, 1 - u * 1.15) });
    ctx.restore();
  }
  ctx.restore();
}

/** The green panel: two membranes and stacks of green sheets, with light on them. */
function drawDisc(ctx, c, r, t, k, o) {
  const a = r.at;
  const soup = o.soup;
  ctx.save();
  ctx.globalAlpha *= k;
  for (let g = 0; g < 3; g++) {
    const gx = a.x - 26 + g * 26;
    for (let i = 0; i < 4; i++) {
      const gy = a.y - 9 + i * 6;
      const w = 17 - Math.abs(i - 1.5) * 1.6;
      ellipse(ctx, gx, gy + 2, w, 4, 0);
      ctx.fillStyle = darken(c.s3, 0.35);
      ctx.fill();
      ellipse(ctx, gx, gy, w, 4, 0);
      ctx.fillStyle = mix(c.s3, c.good, 0.25 + 0.1 * Math.sin(t * 1.4 + g));
      ctx.fill();
    }
  }
  if (!soup || soup.wall > 0.5) {
    // a sugar leaving the panel
    const u = (t * 0.45) % 1;
    drawMolecule(ctx, c, {
      x: a.x + 22 + u * 26, y: a.y - 16 - u * 12, r: 5, fits: false, col: 'broth', ph: 1.4,
    }, { alpha: 1 - u });
  }
  ctx.restore();
}

/** The workshop floor: a folded membrane with grains on it, chains coming off. */
function drawRibbon(ctx, c, r, t, k, o) {
  const pts = ribbonPts(r);
  const floor = o.floor;
  const soup = o.soup;
  ctx.save();
  ctx.globalAlpha *= k;
  // the membrane: a cushion band, then the bilayer beads along it
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.strokeStyle = darken(c.s4, 0.45);
  ctx.lineWidth = 21;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = mix(c.bgSurface, c.s4, 0.5);
  ctx.lineWidth = 15;
  ctx.stroke();
  drawBeadRing(ctx, c, [...pts, pts[0]], { gap: 14, th: 3.2, hr: 1.9 });
  // the grains: two of them always working, plus whatever this run has made
  const grains = [[0.18, 1], [0.5, -1], [0.82, 1]];
  grains.forEach(([u, s], i) => {
    const p = atU(pts, u);
    const gy = p.y + s * 9;
    ctx.beginPath();
    ctx.arc(p.x, gy + 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s5, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, gy, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.s5;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x - 2, gy - 2, 2, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.s5, 0.5);
    ctx.fill();
    const n = floor?.chainAt(i) ?? 0;
    if (n > 0.02 && !soup) drawChain(ctx, c, p.x, gy - 6, n, lighten(c.s4, 0.35), t + i);
    if (n > 0.02 && soup && soup.snips > i) drawChain(ctx, c, p.x, gy - 6, n, mix(c.s4, c.waste, 0.55), t + i, true);
  });
  ctx.restore();
}

function atU(pts, u) {
  const i = Math.min(pts.length - 1, Math.max(0, Math.round(u * (pts.length - 1))));
  return pts[i];
}

/** A new chain: it grows link by link, then folds. u is 0..1 of the way there. */
export function drawChain(ctx, c, x, y, u, col, t, snipped = false) {
  const links = 5;
  const k = Math.max(0, Math.min(1, u));
  const made = Math.max(1, Math.round(k * links));
  const fold = Math.max(0, Math.min(1, (k - 0.55) / 0.45));
  const pts = [];
  for (let i = 0; i < made; i++) {
    const v = i / (links - 1);
    const f = fold * v * v;
    pts.push({ x: x + (i % 2 ? 5 : -5) * v + f * 11, y: y - i * 4.5 - f * 4 });
  }
  if (snipped && pts.length > 2) pts.splice(2, 0, { x: pts[1].x + 3, y: pts[1].y - 4 });
  ctx.save();
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  pts.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });
  ctx.restore();
}

// -- Models -----------------------------------------------------------------------

/** The loose molecules of the open room. Nobody arranges them. */
export class Drift {
  constructor(o = {}) {
    this.box = o.box ?? INNER;
    this.n = o.n ?? 22;
    this.rnd = mulberry32(o.seed ?? 4242);
    this.mols = [];
    this.reset();
  }

  reset() {
    this.rnd = mulberry32(4242);
    this.mols = [];
    for (let i = 0; i < this.n; i++) {
      this.mols.push({
        x: this.box.x + this.rnd() * this.box.w,
        y: this.box.y + this.rnd() * this.box.h,
        vx: (this.rnd() - 0.5) * 16,
        vy: (this.rnd() - 0.5) * 16,
        r: 3.4 + this.rnd() * 2.6,
        col: this.rnd() < 0.45 ? 's4' : this.rnd() < 0.7 ? 's2' : 'waste',
        fits: this.rnd() < 0.4,
        ph: this.rnd() * 6,
      });
    }
  }

  step(d) {
    for (const m of this.mols) {
      m.ph += d * 0.8;
      m.x += m.vx * d;
      m.y += m.vy * d;
      if (m.x < this.box.x + 4) { m.x = this.box.x + 4; m.vx = Math.abs(m.vx); }
      if (m.x > this.box.x + this.box.w - 4) { m.x = this.box.x + this.box.w - 4; m.vx = -Math.abs(m.vx); }
      if (m.y < this.box.y + 4) { m.y = this.box.y + 4; m.vy = Math.abs(m.vy); }
      if (m.y > this.box.y + this.box.h - 4) { m.y = this.box.y + this.box.h - 4; m.vy = -Math.abs(m.vy); }
    }
  }

  draw(ctx, c, o = {}) {
    for (const m of this.mols) drawMolecule(ctx, c, m, o);
  }
}

/**
 * The workshop floor. It never stops: two of the three grains always have a
 * chain half made. A run counts CHAINS fresh ones, one every CHAIN_S, and the
 * count is what the protein-count meter reads.
 */
export class FloorRun {
  constructor() { this.reset(); }

  reset() {
    this.t = 0;
    this.made = 0;
    this.next = 0;
    this.chains = [0.55, 0.3, 0];
    this.running = false;
  }

  start() {
    this.t = 0;
    this.made = 0;
    this.next = 0;
    this.running = true;
  }

  step(d) {
    if (!this.running) return false;
    this.t += d;
    this.chains = this.chains.map((u) => Math.min(1, u + d * 0.55));
    while (this.t >= this.next && this.made < CHAINS) {
      this.next += CHAIN_S;
      let g = 0;
      for (let i = 1; i < 3; i++) if (this.chains[i] < this.chains[g]) g = i;
      this.chains[g] = 0.04;
      this.made++;
    }
    if (this.made >= CHAINS) this.running = false;
    return true;
  }

  /** How far along the chain hanging off grain i is, 0..1. */
  chainAt(i) { return this.chains[i % 3]; }
}

/**
 * Molecules that drift toward a cutter. One that fits is taken apart there; one
 * that does not fit is turned away and carries on. This is the whole of how a
 * cell is organised, and it is only ever Lock and Shape plus the Crowd.
 * o: { box, gate, gap (seconds between arrivals) }
 */
export class CutRun {
  constructor(o = {}) {
    this.box = o.box ?? INNER;
    this.rnd = mulberry32(o.seed ?? 808);
    this.gate = o.gate ?? { x: this.box.x + this.box.w - 40, y: this.box.y + this.box.h / 2 };
    this.gap = o.gap ?? 0.5;
    this.avoid = o.avoid ?? [];      // rooms the molecules are pushed out of
    this.reset();
  }

  reset() {
    this.rnd = mulberry32(808);
    this.mols = [];
    this.frags = [];
    this.t = -this.gap;
    this.cut = 0;
    this.passed = 0;
  }

  /**
   * Send one molecule in towards the cutter. They start off to the left of it
   * rather than at the far wall, because the beat is about what happens at the
   * cutter, not about the walk across the cell.
   */
  send(fits) {
    this.mols.push({
      x: this.gate.x - 150 - this.rnd() * 40,
      y: this.gate.y + (this.rnd() - 0.5) * 150,
      vx: 40 + this.rnd() * 10, vy: (this.rnd() - 0.5) * 10,
      r: fits ? 7 : 9, fits, col: fits ? 's2' : 's3', ph: this.rnd() * 6, life: 0,
    });
  }

  step(d, o = {}) {
    this.t += d;
    if (this.t > 0) {
      // one of each, so both outcomes are on screen together
      this.t = -this.gap;
      this.send(true);
      this.send(false);
    }
    for (const m of this.mols) {
      m.ph += d;
      m.life += d;
      if (m.taken) {
        m.x += m.vx * d;
        m.y += m.vy * d;
        continue;
      }
      const dx = this.gate.x - m.x, dy = this.gate.y - m.y;
      const near = Math.hypot(dx, dy);
      // a molecule that fits is pulled in; one that does not is barely pulled
      // at all, so it drifts on past instead of stopping at the cutter
      const pull = m.fits ? 2.4 : 0.8;
      const k = 30 / Math.max(24, near);
      m.vx += dx * k * d * pull;
      m.vy += dy * k * d * pull;
      if (!m.fits && near < 46) m.vy += (m.y > this.gate.y ? 1 : -1) * 52 * d;
      m.vx = Math.max(30, m.vx * 0.985);
      m.vy *= 0.985;
      m.x += m.vx * d;
      m.y += m.vy * d;
      if (m.fits && near < 24) {
        m.taken = true;
        this.cut++;
        m.vx = 0;
        m.vy = 0;
        for (const s of [-1, 1]) {
          this.frags.push({
            x: m.x, y: m.y, vx: s * (26 + this.rnd() * 16), vy: -18 - this.rnd() * 14,
            r: m.r * 0.45, col: m.col, ph: m.ph, life: 0, max: 2.6,
          });
        }
      }
      for (const r of this.avoid) {
        if (!inRoom(r, m.x, m.y)) continue;
        const dx = m.x - r.at.x, dy = m.y - r.at.y;
        const k = Math.max(1, Math.hypot(dx, dy));
        m.x += (dx / k) * 70 * d;
        m.y += (dy / k) * 70 * d;
      }
      if (!m.fits && !m.turned && m.x > this.gate.x) { m.turned = true; this.passed++; }
      if (m.x > this.box.x + this.box.w + 20) m.gone = true;
    }
    this.mols = this.mols.filter((m) => !m.gone && !(m.taken && m.life > 0.35));
    if (this.mols.length > 10) this.mols.splice(0, this.mols.length - 10);
    for (const f of this.frags) {
      f.life += d;
      f.x += f.vx * d;
      f.y += f.vy * d;
      f.vy += 22 * d;
    }
    this.frags = this.frags.filter((f) => f.life < f.max);
  }

  draw(ctx, c) {
    for (const m of this.mols) drawMolecule(ctx, c, m, { alpha: m.taken ? Math.max(0, 1 - m.life * 3) : 1 });
    for (const f of this.frags) drawFragment(ctx, c, f);
  }
}

/**
 * The what-if world: turn the dial and the inner walls come off. One timeline,
 * five things the slide promises, in the order it promises them.
 *   spill  - the membranes go, the acid bag's contents spread through the water
 *   acid   - the open room falls from pH 7.2 to 6.0, a little, and not far
 *   cut    - the cutters start on whatever they fit; the floor's chains are
 *            snipped before they fold; the power plant's ATP runs out
 *   soup   - one minute later, the cell is soup
 *
 * The acid phase is a measurement, not the mechanism. The cutters are switched
 * on by the wall being gone, not by the pH moving, so nothing in this timeline
 * says otherwise.
 */
export const SOUP_PHASES = [
  { id: 'spill', end: 1.6, chip: 'inner walls gone' },
  { id: 'acid', end: 3.0, chip: 'the pH falls a little' },
  { id: 'cut', end: 5.6, chip: 'cutters on everything' },
  { id: 'soup', end: SOUP_RUN_S, chip: 'soup in 1 minute' },
];

export class Soup {
  constructor() { this.reset(); }

  reset() {
    this.on = false;
    this.t = 0;
    this.phase = 0;
    this.wall = 1;
    this.ph = PH_OPEN;
    this.atp = ATP_MAX;
    this.cut = 0;
    this.snips = 0;
    this.clock = 0;
  }

  play() {
    this.reset();
    this.on = true;
  }

  /** 0 at the start of the run, 1 when the cell is soup. */
  get u() { return Math.min(1, this.t / SOUP_RUN_S); }

  /** The minute the run stands for, as m:ss. */
  get clockStr() {
    const s = Math.round((this.clock / SOUP_CLOCK_S) * 60);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  /** Advances the run; returns the name of the phase it has just entered. */
  step(d) {
    if (!this.on) return null;
    this.t = Math.min(SOUP_RUN_S, this.t + d);
    this.clock = Math.round((this.t / SOUP_RUN_S) * SOUP_CLOCK_S);
    this.wall = Math.max(0, 1 - this.t / 1.6);
    this.ph = this.t < 1.6 ? PH_OPEN : PH_OPEN + (PH_SPILL - PH_OPEN) * Math.min(1, (this.t - 1.6) / 1.4);
    if (this.t >= 3.0) {
      this.atp = Math.max(0, Math.round(ATP_MAX * (1 - (this.t - 3.0) / 2.0)));
      this.cut = Math.min(9, Math.floor((this.t - 3.0) / 0.28));
      this.snips = Math.min(3, Math.floor((this.t - 3.4) / 0.5));
    }
    const idx = SOUP_PHASES.findIndex((p) => this.t < p.end);
    const now = idx < 0 ? SOUP_PHASES.length - 1 : idx;
    if (now === this.phase) return null;
    this.phase = now;
    return SOUP_PHASES[now].id;
  }

  /** The chip that says what is happening now, or null when nothing is. */
  chip() {
    if (!this.on || this.t < 0.5) return null;
    return SOUP_PHASES[this.phase].chip;
  }
}

// -- Panel helpers (shared by the three scenes' right-hand cards) ------------------

export function rule(ctx, c, x0, x1, y) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.strokeStyle = alpha(c.stroke, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function cardText(ctx, c, x, y, text, o = {}) {
  ctx.save();
  ctx.fillStyle = o.col ?? c.label;
  ctx.font = font(c, o.weight ?? 700, o.size ?? 15, o.display);
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Width a chip will take, so nothing on screen is placed at a guessed offset. */
export function chipW(c, text, size = 15) {
  // Nunito/Fredoka bold runs about 0.66em per character in the real browser, and
  // the headless harness measures 0.55em, so use the larger of the two.
  return text.length * size * 0.66 + 24;
}

export { pill, popAt, leader, drawCard, drawWall, mix, lighten, darken, alpha, font, sparkle, rr, ellipse };
