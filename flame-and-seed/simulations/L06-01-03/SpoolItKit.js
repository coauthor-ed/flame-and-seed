/**
 * SpoolItKit - the shared model and drawing for L06-01-03 (Spools): two metres
 * of thread, the protein spools it is wound on, the nucleus it has to fit
 * inside, the genome map panel, and the three models the three scenes drive
 * (Packing, Explain, Tangle). Not a scene: no class export.
 *
 * Every number here is the slide's own unless a comment says otherwise: two
 * metres of thread two nanometres wide, a room five micrometres across, a
 * hundred and fifty letters per spool, six billion letters in a human cell, ten
 * times shorter at each of the first two levels of packing. A hundred and fifty
 * base pairs per spool is a real nucleosome (about 147), so the slide's "letters"
 * are read here as base pairs. The cell is diploid throughout: the two metres and
 * the forty-six pieces of the slide are both the cell's own, so the letters have
 * to be the cell's too. The scene's own additions: the spools-per-thread count,
 * the "40 million" chip and the bead-chain folds.
 */
import {
  W, H, rr, stadium, ellipse, blob, pill, font, popAt, leader,
  mix, lighten, darken, alpha, mulberry32, outBack, drawWall, drawCard,
} from '../shared/StoryKit.js';

// -- The numbers ----------------------------------------------------------------

export const THREAD_M = 2;                 // two metres of thread
export const THREAD_NM = 2;                // two nanometres wide
export const ROOM_UM = 5;                  // a room five micrometres across
export const LETTERS_PER_SPOOL = 150;      // a nucleosome, about 147 base pairs
export const LETTERS_TOTAL = 6000000000;   // about six billion letters in a human cell
export const SPOOL_COUNT = LETTERS_TOTAL / LETTERS_PER_SPOOL;   // 40,000,000
export const SPOOL_CHIP = '40,000,000 spools';
export const ROOM_CHIP = 'the room \u00b7 5 \u00b5m';

/** The four letters, in the course's colours (A blue, T amber, G green, C pink). */
const BASE_KEY = { A: 's1', T: 's2', G: 's3', C: 's4' };
const PARTNER = { A: 'T', T: 'A', G: 'C', C: 'G' };
/** A fixed spelling, so every scene draws the same tape and the same knot. */
export const SPELLING = 'ATGCATTGACGTTACCGGATCCTGACATTGGCATTGACCGGATTCAGTACGTAGCATTGACCGGTAC';
export const SPELL_LEN = SPELLING.length;

export function baseCol(c, b) { return c[BASE_KEY[b]] || c.s1; }
export function partnerOf(b) { return PARTNER[b] || 'A'; }
export function baseAt(i) { return SPELLING[((i % SPELL_LEN) + SPELL_LEN) % SPELL_LEN]; }
/** 2.00 m / 0.20 m / 0.02 m - and the last level is a verdict, not a length. */
export function lenLabel(m) {
  if (m == null) return 'fits';
  if (m >= 0.1) return `${m.toFixed(2)} m`;
  return `${(m * 100).toFixed(0)} cm`;
}

/** The four levels of packing, in order. lenM is the slide's own factor. */
export const LEVELS = [
  { key: 'loose', name: 'loose thread', verb: 'the thread', lenM: 2, chip: '2 m of thread' },
  { key: 'wound', name: 'wound on spools', verb: 'wind on spools', lenM: 0.2, chip: '10\u00d7 shorter' },
  { key: 'coiled', name: 'coiled into a rope', verb: 'coil the rope', lenM: 0.02, chip: '10\u00d7 shorter again' },
  { key: 'folded', name: 'loops in the nucleus', verb: 'fold into loops', lenM: null, chip: '4,000× shorter' },
];
export const LEVEL_OF = Object.fromEntries(LEVELS.map((l, i) => [l.key, i]));

/** The three marks on the map panel: which stretch the learner unwinds. */
export const REGIONS = [
  { key: 'r1', a: 0.05, b: 0.19, name: 'region 1', col: 's1' },
  { key: 'r2', a: 0.35, b: 0.60, name: 'region 2', col: 's3' },
  { key: 'r3', a: 0.76, b: 0.89, name: 'region 3', col: 's5' },
];

// -- The thread ----------------------------------------------------------------

/** A gentle weave from (x0,y0) to (x1,y1): the two metres, before any packing. */
export function weavePath(x0, y0, x1, y1, n, o = {}) {
  const pts = [];
  const amp = o.amp ?? 26, waves = o.waves ?? 5, ph = o.ph ?? 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    pts.push({
      x: x0 + (x1 - x0) * u,
      y: y0 + (y1 - y0) * u + Math.sin(u * Math.PI * waves + ph) * amp * Math.sin(u * Math.PI),
    });
  }
  return pts;
}

/** The two woven strands and the rungs between them, along any polyline. */
export function drawHelix(ctx, c, pts, o = {}) {
  const n = pts.length;
  if (n < 2) return;
  const half = o.half ?? 9;
  const turn = o.turn ?? 0.5;
  const w = o.w ?? 4;
  const colA = o.colA ?? c.s1, colB = o.colB ?? c.s4;
  const drift = o.drift ?? 0;
  const A = [], B = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b.x - a.x, ty = b.y - a.y;
    const L = Math.hypot(tx, ty) || 1;
    tx /= L; ty /= L;
    const d = half * Math.cos(i * turn + drift);
    A.push({ x: pts[i].x - ty * d, y: pts[i].y + tx * d });
    B.push({ x: pts[i].x + ty * d, y: pts[i].y - tx * d });
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const every = o.rungEvery ?? 3;
  if (every > 0) {
    for (let i = 0; i < n; i += every) {
      ctx.beginPath();
      ctx.moveTo(A[i].x, A[i].y);
      ctx.lineTo(B[i].x, B[i].y);
      ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.6);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  if (o.bases) {
    for (let i = 0; i < n; i += every) {
      const col = baseCol(c, baseAt(i));
      ctx.beginPath();
      ctx.arc(A[i].x, A[i].y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }
  const strand = (arr, col) => {
    ctx.beginPath();
    for (let i = 0; i < arr.length; i++) {
      if (i === 0) ctx.moveTo(arr[i].x, arr[i].y); else ctx.lineTo(arr[i].x, arr[i].y);
    }
    ctx.strokeStyle = darken(col, 0.5);
    ctx.lineWidth = w + 2;
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  strand(B, colB);
  strand(A, colA);
  ctx.restore();
  return { A, B };
}

// -- The spools ----------------------------------------------------------------

/**
 * A protein spool with the thread wound round it. The spools are characters:
 * o.face gives them eyes, o.mood 'oops' gives them crossed eyes. r >= 8 to
 * draw a face, so a chain of small spools stays readable as beads.
 */
export function drawSpool(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s5;
  const ry = r * 0.84;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ellipse(ctx, x, y + 3, r, ry);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ellipse(ctx, x, y, r, ry);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - ry * 0.36, r * 0.38, ry * 0.26, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // the band round the middle of the spool
  stadium(ctx, x - r * 0.86, y - ry * 0.28, r * 1.72, ry * 0.56);
  ctx.fillStyle = darken(col, 0.18);
  ctx.fill();
  // the thread, going round it twice
  ctx.lineCap = 'round';
  for (const [k, off] of [[0, -0.52], [1, 0.5]]) {
    ctx.beginPath();
    ctx.ellipse(x, y + ry * off, r * 0.96, ry * 0.3, 0, 0, Math.PI * 2);
    ctx.strokeStyle = darken(k ? c.s4 : c.s1, 0.35);
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  if (o.face && r >= 8) {
    const ex = r * 0.3, er = r * 0.19;
    for (const s of [-1, 1]) {
      if (o.mood === 'oops') {
        ctx.beginPath();
        ctx.moveTo(x + s * ex - er, y - er); ctx.lineTo(x + s * ex + er, y + er);
        ctx.moveTo(x + s * ex + er, y - er); ctx.lineTo(x + s * ex - er, y + er);
        ctx.strokeStyle = c.bgDeep;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else {
        ellipse(ctx, x + s * ex, y - r * 0.06, er * 1.05, er * 1.2);
        ctx.fillStyle = lighten(col, 0.9);
        ctx.fill();
        ellipse(ctx, x + s * ex + er * 0.3, y - r * 0.02, er * 0.55, er * 0.65);
        ctx.fillStyle = darken(col, 0.8);
        ctx.fill();
      }
    }
    ctx.beginPath();
    if (o.mood === 'oops') ctx.arc(x, y + r * 0.46, r * 0.17, Math.PI * 1.15, Math.PI * 1.85);
    else ctx.arc(x, y + r * 0.3, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(col, 0.65);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** n spools touching in a row, with the thread running along them. */
export function drawSpoolChain(ctx, c, x, y, n, r, t, o = {}) {
  const step = r * 2.02;
  const x0 = x - ((n - 1) * step) / 2;
  for (let i = 0; i < n; i++) {
    const px = x0 + i * step;
    const bob = o.bob ? Math.sin(t * 3 + i * 0.7) * 2 : 0;
    drawSpool(ctx, c, px, y + bob, r, t, { face: i === (n >> 1), mood: o.mood, col: o.col });
  }
  return { x0, x1: x0 + (n - 1) * step };
}

/**
 * The second level: the string of spools wound into a thicker rope. A rounded
 * fibre with the thread showing round it, and turns across the width.
 */
export function drawRope(ctx, c, x, y, w, h, turns, t, o = {}) {
  const col = o.col ?? c.s5;
  const r = Math.min(w / 2, 14);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x - w / 2, y - h / 2 + 4, w, h, r);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, r);
  ctx.fillStyle = mix(c.bgSurface, col, 0.55);
  ctx.fill();
  ctx.lineCap = 'round';
  for (let i = 0; i < turns; i++) {
    const yy = y - h / 2 + ((i + 0.5) * h) / turns;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 2, yy);
    ctx.quadraticCurveTo(x, yy + (i % 2 ? 4 : -4), x + w / 2 - 2, yy);
    ctx.strokeStyle = i % 2 ? c.s1 : c.s4;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  rr(ctx, x - w / 2 + 4, y - h / 2 + 4, w - 8, h - 8, r * 0.7);
  ctx.strokeStyle = alpha(lighten(col, 0.55), 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** A serpentine path through a cols x rows grid, corners rounded: the rope's own route. */
export function serpentine(cx, cy, cols, rows, step) {
  const pts = [];
  const cr = step / 2;
  const left = cx - ((cols - 1) * step) / 2;
  for (let row = 0; row < rows; row++) {
    const y = cy - ((rows - 1) * step) / 2 + row * step;
    const a = row % 2 === 0 ? left : left + (cols - 1) * step;
    const b = row % 2 === 0 ? left + (cols - 1) * step : left;
    for (let k = 0; k <= 8; k++) pts.push({ x: a + ((b - a) * k) / 8, y });
    if (row < rows - 1) {
      const y2 = y + step;
      for (let k = 1; k <= 5; k++) {
        const th = (k / 5) * (Math.PI / 2);
        pts.push({ x: b + cr * Math.sin(th), y: y + cr * (1 - Math.cos(th)) });
      }
      for (let k = 1; k <= 5; k++) {
        const th = (k / 5) * (Math.PI / 2);
        pts.push({ x: b + cr * Math.cos(th), y: y2 - cr + cr * Math.sin(th) });
      }
    }
  }
  return pts;
}

/** The third level: a compact body of loops, spools and all, ready to be read. */
export function drawFoldedBody(ctx, c, x, y, w, h, t, o = {}) {
  const loops = o.loops ?? 5;
  const r = Math.min(18, h / 2.4);
  const sr = Math.min(13, (h / loops) * 0.42);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x - w / 2, y - h / 2 + 4, w, h, r);
  ctx.fillStyle = darken(c.s5, 0.5);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, r);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.3);
  ctx.fill();
  for (let i = 0; i < loops; i++) {
    const yy = y - h / 2 + ((i + 0.5) * h) / loops;
    const k = 1 - 0.06 * Math.sin((i / loops) * Math.PI);
    const x0 = x - (w / 2 - sr - 4) * k, x1 = x + (w / 2 - 4) * k;
    ctx.beginPath();
    ctx.moveTo(x0, yy);
    ctx.quadraticCurveTo(x, yy + (i % 2 ? 5 : -5), x1, yy);
    ctx.strokeStyle = i % 2 ? c.s1 : c.s4;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (sr > 5) drawSpool(ctx, c, x0 + sr, yy, sr, t, { face: i === 2, mood: null });
  }
  ellipse(ctx, x - w * 0.26, y - h * 0.34, w * 0.13, h * 0.07, -0.4);
  ctx.fillStyle = lighten(c.s5, 0.5);
  ctx.fill();
  ctx.restore();
}

// -- The nucleus ---------------------------------------------------------------

/** The room: a soft disc with a nucleolus, drawn under the packed body. */
export function drawNucleusInside(ctx, c, cx, cy, r, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(cx, cy + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.s7, 0.16);
  ctx.fill();
  // the nucleolus, a denser body off to one side
  const nx = cx + r * 0.44, ny = cy - r * 0.42;
  blob(ctx, nx, ny + 3, r * 0.24, r * 0.2, 7, 0.1, o.t || 0);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s5, 0.4), 0.35);
  ctx.fill();
  blob(ctx, nx, ny, r * 0.24, r * 0.2, 7, 0.1, o.t || 0);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.42);
  ctx.fill();
  ctx.restore();
}

/** The nuclear envelope: two membranes and a few pores, over the content. */
export function drawNucleusRim(ctx, c, cx, cy, r, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const glass = mix(c.bgSurface, c.glass, 0.75);
  for (const [rr_, col, wdt] of [[r, glass, 3], [r - 8, darken(glass, 0.3), 2]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, rr_, 0, Math.PI * 2);
    ctx.strokeStyle = col;
    ctx.lineWidth = wdt;
    ctx.setLineDash(o.dashed ? [7, 8] : []);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const a of [0.5, 2.3, 3.9, 5.4]) {
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.s7, 0.16);
    ctx.fill();
    ctx.strokeStyle = glass;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

// -- The map panel -------------------------------------------------------------

/**
 * The genome map: a card with a tape of the thread and its marked regions.
 * o.active is the key being unwound. Returns one hit box per region.
 */
export function drawGenomeMap(ctx, c, x, y, w, h, o = {}) {
  const tapeY = y + 40, tapeH = 30;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'the map', x + 16, y + 22, { bg: c.s1, size: 14, align: 'left' });
  pill(ctx, c, o.sub ?? '6 billion letters', x + w - 16, y + 22, { bg: c.labelMuted, size: 14, align: 'right' });
  const tx0 = x + 18, tw = w - 36;
  rr(ctx, tx0, tapeY, tw, tapeH, 9);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.3);
  ctx.fill();
  // the letters themselves, a run of ticks
  const n = 96;
  for (let i = 0; i < n; i++) {
    const col = baseCol(c, baseAt(i * 3));
    rr(ctx, tx0 + 4 + (i * (tw - 8)) / n, tapeY + 8, (tw - 8) / n - 1.6, 5, 2);
    ctx.fillStyle = alpha(col, 0.85);
    ctx.fill();
  }
  const boxes = [];
  REGIONS.forEach((rg) => {
    const bx0 = tx0 + tw * rg.a, bw = tw * (rg.b - rg.a);
    const on = o.active === rg.key;
    rr(ctx, bx0 - 3, tapeY - 5, bw + 6, tapeH + 10, 10);
    ctx.fillStyle = on ? mix(c.bgSurface, c[rg.col], 0.5) : mix(c.bgSurface, c[rg.col], 0.3);
    ctx.fill();
    ctx.strokeStyle = on ? c[rg.col] : darken(mix(c.bgSurface, c[rg.col], 0.5), 0.3);
    ctx.lineWidth = 3;
    ctx.stroke();
    pill(ctx, c, on ? `${rg.name} \u2191` : rg.name, bx0 + bw / 2, tapeY + tapeH + 20, {
      bg: c[rg.col], size: 14,
    });
    boxes.push({ key: rg.key, x0: bx0 - 3, y0: tapeY - 5, w: bw + 6, h: tapeH + 10 });
  });
  return boxes;
}

export function regionHit(boxes, p) {
  return boxes.find((b) => p.x >= b.x0 && p.x <= b.x0 + b.w && p.y >= b.y0 && p.y <= b.y0 + b.h) || null;
}

// -- The reading card ----------------------------------------------------------

/**
 * The running record, with the current length big on top of it: the length now,
 * the does-it-fit answer, and one row per level of packing, ticked as it is
 * reached. o: { val, fits, rows: [{ t, v, state }] } where state is 'done',
 * 'now', 'working' or 'todo'.
 */
export function drawReadings(ctx, c, x, y, w, h, o) {
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'your readings', x + 16, y + 22, { bg: c.s1, size: 14, align: 'left' });
  ctx.fillStyle = o.fits === true ? c.good : c.label;
  ctx.font = font(c, 800, 30, true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.val, x + 18, y + 66);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'right';
  ctx.fillText('IN 5 \u00b5m?', x + w - 18, y + 42);
  const unknown = o.fits == null;
  pill(ctx, c, unknown ? 'not yet' : o.fits ? 'yes' : 'no', x + w - 18, y + 70, {
    bg: unknown ? c.labelMuted : o.fits ? c.good : c.bad, size: 15, align: 'right',
  });
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 94);
  ctx.lineTo(x + w - 18, y + 94);
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  o.rows.forEach((row, i) => {
    const yy = y + 114 + i * 24;
    const done = row.state === 'done';
    const on = row.state === 'now' || row.state === 'working';
    ctx.beginPath();
    ctx.arc(x + 28, yy, 7, 0, Math.PI * 2);
    ctx.fillStyle = done ? c.good : on ? mix(c.bgSurface, c.accent, 0.45) : mix(c.bgSurface, c.stroke, 0.3);
    ctx.fill();
    if (done) {
      ctx.beginPath();
      ctx.moveTo(x + 24.5, yy); ctx.lineTo(x + 27, yy + 3); ctx.lineTo(x + 32, yy - 3);
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.fillStyle = on || done ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(row.t, x + 42, yy);
    const pop = row.state === 'now' && o.pop ? o.pop : 1;
    ctx.fillStyle = done ? c.good : on ? c.accent : c.labelMuted;
    ctx.font = font(c, 800, Math.round(16 * pop));
    ctx.textAlign = 'right';
    ctx.fillText(!on ? '' : row.state === 'working' ? 'working' : row.v, x + w - 18, yy);
  });
}

// -- A small reader, the thing that looks for one gene --------------------------

/** The cell's reader: a round body, a face, and a magnifier for the search. */
export function drawReader(ctx, c, x, y, s, t, o = {}) {
  const col = o.col ?? c.warning;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 3 * s, 13 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 13 * s, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 4.5 * s, y - 5 * s, 4.6 * s, 2.7 * s, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  const blink = Math.sin(t * 1.4) > 0.96 ? 0.2 : 1;
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + sg * 4.6 * s, y - 1.5 * s, 3.6 * s, 4.1 * s * blink);
    ctx.fillStyle = lighten(col, 0.92);
    ctx.fill();
    ellipse(ctx, x + sg * 4.6 * s + 1.2 * s, y - 0.8 * s, 2.0 * s, 2.2 * s * blink);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  if (o.mood === 'oops') {
    ctx.beginPath();
    ctx.arc(x, y + 6.5 * s, 3 * s, Math.PI * 1.12, Math.PI * 1.88);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2 * s;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y + 4 * s, 3.2 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2 * s;
    ctx.stroke();
  }
  // the magnifier it searches with
  const gx = x + o.gx * s, gy = y + o.gy * s;
  ctx.beginPath();
  ctx.arc(gx, gy, 7 * s, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.55);
  ctx.fill();
  ctx.strokeStyle = darken(c.glass, 0.2);
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(gx + 5 * s, gy + 5 * s);
  ctx.lineTo(gx + 9 * s, gy + 9 * s);
  ctx.lineWidth = 2.5 * s;
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(c.glass, 0.35);
  ctx.stroke();
  ctx.restore();
}

// -- Models --------------------------------------------------------------------

/** SpoolItScene: the learner winds, coils, folds, then unwinds one region. */
export class Packing {
  constructor() { this.reset(); }

  /** start: how many levels are already in place when the beat is entered. */
  reset(start = 0) {
    this.level = Math.max(0, Math.min(3, start));
    this.from = 0;
    this.p = 1;
    this.moving = false;
    this.t = 0;
    this.settle = -1;
    this.unwound = null;
    this.prev = null;
    this.uw = 1;
    this.uwMoving = false;
    this.found = false;
  }

  /** Move on to the next level. Returns false if it is not the next one. */
  go() {
    if (this.moving || this.level >= 3) return false;
    this.from = this.level;
    this.p = 0;
    this.moving = true;
    this.t = 0;
    this.settle = -1;
    return true;
  }

  /** Unwind one marked region, leaving the rest packed. */
  unwind(key) {
    if (this.level < 3 || this.moving || this.uwMoving || this.unwound === key) return false;
    this.prev = this.unwound;
    this.unwound = key;
    this.uw = 0;
    this.uwMoving = true;
    this.settle = -1;
    return true;
  }

  rewind() {
    if (!this.unwound || this.uwMoving) return false;
    this.unwound = null;
    this.uwMoving = true;
    this.uw = 0;
    this.settle = -1;
    return true;
  }

  step(d) {
    this.t += d;
    if (this.settle >= 0) this.settle = Math.min(0.7, this.settle + d);
    if (this.moving) {
      this.p = Math.min(1, this.p + d / (this.level === 0 ? 2.8 : this.level === 1 ? 2.2 : 2.6));
      if (this.p >= 1) { this.level += 1; this.moving = false; this.settle = 0; return 'level'; }
    } else if (this.uwMoving) {
      this.uw = Math.min(1, this.uw + d / 1.5);
      if (this.uw >= 1) { this.uwMoving = false; this.settle = 0; this.prev = null; return this.unwound ? 'unwound' : 'rewound'; }
    }
    return null;
  }

  get busy() { return this.moving || this.uwMoving || (this.settle >= 0 && this.settle < 0.7); }
  /** 0..1 eased, so a part arrives with a little bounce. */
  get e() { return this.moving ? outBack(this.p) : 1; }
  /** The linear progress, for parts that should not overshoot. */
  get u() { return this.uwMoving ? outBack(this.uw) : 1; }
  get known() { return this.moving ? LEVELS[this.from] : LEVELS[this.level]; }
}

/** SpoolItScene-labelled: the packing replay, the cell dial and the bead fold. */
export class Explain {
  constructor() { this.reset(); }

  /**
   * keepWho: `who` is the learner's own pick on the Cell dial, so a beat change
   * leaves it where they put it. Only a fresh scene starts it back on human.
   */
  reset(keepWho = false) {
    this.p = 1;
    this.playing = false;
    this.t = 0;
    this.settle = -1;
    if (!keepWho) this.who = 'human';
    this.fold = 0;
    this.spin = 1;
    this.spinning = false;
  }

  play() { this.playing = true; this.p = 0; this.t = 0; this.settle = -1; }

  pick(v) { if (v && v !== this.who) { this.who = v; this.settle = 0; } }

  refold() { this.fold += 1; this.spin = 0; this.spinning = true; this.settle = 0; }

  step(d) {
    this.t += d;
    if (this.settle >= 0) this.settle = Math.min(0.7, this.settle + d);
    if (this.playing) {
      this.p = Math.min(1, this.p + d / 4.4);
      if (this.p >= 1) { this.playing = false; this.settle = 0; }
    }
    if (this.spinning) {
      this.spin = Math.min(1, this.spin + d * 1.4);
      this.settle = 0;
      if (this.spin >= 1) this.spinning = false;
    }
  }

  get busy() { return this.playing || this.spinning || (this.settle >= 0 && this.settle < 0.7); }
  /** How far the ladder replay has got, per level, 0..1 each. */
  stage(k) { return Math.max(0, Math.min(1, this.p * 4 - k)); }
}

/** SpoolItScene-no-spools: the same cell with the thread loose or wound. */
export class Tangle {
  constructor() { this.reset(); }

  reset() {
    this.phase = 'idle';
    this.p = 0;
    this.loose = true;
    this.knots = 0;
  }

  run(loose) {
    this.phase = 'pour';
    this.p = 0;
    this.loose = loose;
    this.knots = 0;
  }

  step(d) {
    if (this.phase === 'pour') {
      this.p = Math.min(1, this.p + d / 1.7);
      if (this.p >= 1) { this.phase = 'read'; this.p = 0; }
    } else if (this.phase === 'read') {
      this.p = Math.min(1, this.p + d / 2.4);
      if (this.p >= 1) { this.phase = 'done'; this.knots = this.loose ? 4 : 0; return 'read'; }
    }
    return null;
  }

  get busy() { return this.phase === 'pour' || this.phase === 'read'; }
  get running() { return this.phase !== 'idle'; }
  get found() { return this.phase === 'done' && !this.loose; }
  get lost() { return this.p > 0.62 && this.loose; }
  get readP() { return this.phase === 'pour' ? 0 : this.p; }
}

/** The same seed for both worlds, so only the dial differs. */
export function knotPoints(seed, n, r) {
  const rnd = mulberry32(seed);
  const pts = [];
  let x = 0, y = 0, a = 0;
  const step = (r * 2) / 46;
  for (let i = 0; i < n; i++) {
    pts.push({ x, y });
    a += (rnd() - 0.5) * 1.5;
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    const d = Math.hypot(x, y);
    if (d > r * 0.92) {
      a = Math.atan2(-y, -x) + (rnd() - 0.5) * 0.8;
      x *= 0.88; y *= 0.88;
    }
  }
  return pts;
}

/** The same thread, wound on a neat bundle of twelve spools instead. */
export const WOUND_N = 12;
export function woundSpools(r) {
  const step = (r * 1.2) / 4;
  const out = [];
  for (let i = 0; i < WOUND_N; i++) {
    const row = Math.floor(i / 4);
    const k = i % 4;
    out.push({
      x: -((4 - 1) * step) / 2 + (row % 2 === 0 ? k : 3 - k) * step,
      y: -((3 - 1) * step) / 2 + row * step,
    });
  }
  return out;
}

/** The route the thread takes: a serpentine through those twelve spools. */
export function woundPath(r) {
  const s = woundSpools(r);
  const pts = [{ x: s[0].x, y: s[0].y }];
  for (let i = 1; i < s.length; i++) {
    for (let k = 1; k <= 3; k++) {
      pts.push({ x: s[i - 1].x + ((s[i].x - s[i - 1].x) * k) / 4, y: s[i - 1].y + ((s[i].y - s[i - 1].y) * k) / 4 });
    }
  }
  return pts;
}

// -- Bead chains, for the recipe beat ------------------------------------------

export const FOLDS = ['a long chain', 'a coil', 'a tight ball'];

/** Four shapes the same chain of beads can take. */
export function beadPath(kind, n, w, h) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    let x, y;
    if (kind === 0) { x = -w / 2 + u * w; y = Math.sin(u * 3.4) * h * 0.22; }
    else if (kind === 1) {
      const th = u * Math.PI * 5;
      x = -w / 2 + u * w;
      y = Math.sin(th) * h * 0.34 + Math.cos(th) * 4;
    } else if (kind === 2) {
      const th = u * Math.PI * 2 - 1.2;
      const k = 0.4 + 0.6 * Math.sin(u * Math.PI);
      x = Math.cos(th) * w * 0.3 * k;
      y = Math.sin(th) * h * 0.34 * k;
    } else {
      x = -w / 2 + u * w * 0.44;
      y = h * 0.3 - u * u * h * 0.62;
    }
    pts.push({ x, y });
  }
  return pts;
}

export function drawBeads(ctx, c, x, y, kind, t, o = {}) {
  const n = o.n ?? 14;
  const w = o.w ?? 210, h = o.h ?? 150;
  const pts = beadPath(kind, n, w, h).map((p) => ({ x: x + p.x, y: y + p.y }));
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y); else ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.6);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const col = baseCol(c, baseAt(i * 5));
    const r = 9 + (i % 3) * 1.5;
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, pts[i].x - r * 0.3, pts[i].y - r * 0.34, r * 0.32, r * 0.2, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  ctx.restore();
  return pts;
}

/** A single chromosome: two arms crossed, with a centromere. */
export function drawChromosome(ctx, c, x, y, s, o = {}) {
  const col = o.col ?? c.s5;
  const w = 8 * s, l = 13 * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.ang) { ctx.translate(x, y); ctx.rotate(o.ang); ctx.translate(-x, -y); }
  ctx.lineCap = 'round';
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - w * sg, y - l);
    ctx.lineTo(x + w * sg, y - l * 0.28);
    ctx.moveTo(x - w * sg, y + l);
    ctx.lineTo(x + w * sg, y + l * 0.28);
    ctx.strokeStyle = darken(col, 0.34);
    ctx.lineWidth = w * 1.22;
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, w * 1.25, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - w * 0.4, y - w * 0.5, w * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.restore();
}

/** n chromosome positions: a jittered grid, nearest to the centre first, so the cluster is round. */
export function chromGrid(n, r) {
  const rnd = mulberry32(1000 + n);
  const cols = Math.ceil(Math.sqrt(n)) + 1;
  const rows = cols;
  const sx = (r * 1.5) / cols, sy = (r * 1.5) / rows;
  const all = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = -((cols - 1) * sx) / 2 + col * sx + (rnd() - 0.5) * sx * 0.5;
      const y = -((rows - 1) * sy) / 2 + row * sy + (rnd() - 0.5) * sy * 0.5;
      all.push({ x, y, ang: (rnd() - 0.5) * 0.6, d: x * x + y * y });
    }
  }
  return all.sort((p, q) => p.d - q.d).slice(0, n);
}

/** A cell seen from above, with a membrane and a shine. */
export function drawCellCircle(ctx, c, x, y, r, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.s7, o.tint ?? 0.12);
  ctx.fill();
  ctx.strokeStyle = o.ring ?? mix(c.bgSurface, c.glass, 0.7);
  ctx.lineWidth = o.ringW ?? 3;
  if (o.dashed) ctx.setLineDash([7, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.26, r * 0.15, -0.5);
  ctx.fillStyle = lighten(mix(c.bgSurface, c.s7, o.tint ?? 0.12), 0.3);
  ctx.fill();
  ctx.restore();
}

/** A stretch of the tape, with the letters drawn as ticks. */
export function drawTapeStrip(ctx, c, x, y, w, h, o = {}) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.3);
  ctx.fill();
  const n = o.ticks ?? Math.max(12, Math.round(w / 7));
  const pad = 5;
  for (let i = 0; i < n; i++) {
    rr(ctx, x + pad + (i * (w - pad * 2)) / n, y + h / 2 - 2.5, (w - pad * 2) / n - 1.4, 5, 2);
    ctx.fillStyle = alpha(baseCol(c, baseAt(i * 3)), 0.9);
    ctx.fill();
  }
}

/** A gene block sitting on a tape: a stretch that carries one recipe. */
export function drawGeneBlock(ctx, c, x, y, w, h, o = {}) {
  rr(ctx, x, y + 3, w, h, 7);
  ctx.fillStyle = darken(c.s3, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 7);
  ctx.fillStyle = mix(c.bgSurface, c.s3, 0.45);
  ctx.fill();
  ctx.strokeStyle = c.s3;
  ctx.lineWidth = 3;
  ctx.stroke();
  const n = Math.max(3, Math.round(w / 13));
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.arc(x + ((i + 0.5) * w) / n, y + h / 2, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = baseCol(c, baseAt(i * 2));
    ctx.fill();
  }
}

/** A fat arrow from x0 to x1, with a rounded head. */
export function drawArrow(ctx, c, x0, x1, y, o = {}) {
  const col = o.col ?? c.labelMuted;
  const head = 13;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.moveTo(x0, y - 4);
  ctx.lineTo(x1 - head, y - 4);
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x1 - head, y - 9);
  ctx.lineTo(x1 - head, y + 9);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

/** A drawn cross, for the thing that is wrong. */
export function crossMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y - r * 0.42); ctx.lineTo(x + r * 0.42, y + r * 0.42);
  ctx.moveTo(x + r * 0.42, y - r * 0.42); ctx.lineTo(x - r * 0.42, y + r * 0.42);
  ctx.stroke();
  ctx.restore();
}

/** A tick, for the thing that is right. */
export function tickMark(ctx, x, y, r, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y);
  ctx.lineTo(x - r * 0.1, y + r * 0.38);
  ctx.lineTo(x + r * 0.5, y - r * 0.4);
  ctx.stroke();
  ctx.restore();
}
