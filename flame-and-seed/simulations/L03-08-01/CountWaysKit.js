/**
 * CountWaysKit - "Ink never gathers back" (L03-08-01). One family, three
 * scenes: the coins you can count, the jug you cannot, and the counting
 * advantage that beats any small pull.
 *
 * What the kit holds
 *   counting      comb / pow2 / popcount / bigLabel, and the COINS the slide names
 *   coins         drawCoin (a head mark and a wreath), drawCoinRow, a felt tray
 *   the ways       drawCountStage: every arrangement of n coins as a tile, each
 *                 tile coloured by how many heads it holds. For n = 4 the tiles
 *                 are little rows of four real coins ("list every way they can
 *                 land"); for n = 10 the same 1024 tiles as squares, so the
 *                 picture of the spread IS the histogram.
 *   the tallies   drawTally (tappable rows: a count the learner asks for),
 *                 drawBigNumber, drawChart (log bars for n = 100)
 *   the ink       InkJug: 100 molecules doing a random walk in a glass jug,
 *                 with a lean. drawJug, drawCarton (the counting box),
 *                 drawRoom (tidy and messy, for the last beat)
 *   marks         drawTick / drawCross, drawn as strokes: the course font has
 *                 no U+2713 / U+2717 and they render as empty boxes.
 *
 * The model (the scenes' own numbers)
 *   n coins        4, 10, 100. Total arrangements 2^n: 16, 1024, 1.27e30.
 *   tallies        all heads C(n,n) = 1; half and half C(n,n/2) = 6, 252,
 *                  1.0089e29 (the slide's "a hundred billion billion billion").
 *   the jug        100 drawn molecules, so the jug's own count is 2^100, a
 *                  number with 30 digits. A real 250 mL jug holds about 8e24
 *                  molecules (mostly water), which is why the Lens says the
 *                  real jug has more particles than there are stars.
 *   the lean       alpha: the chance a step leans toward the nearest
 *                  neighbour, and the same number read as a cohesion in units
 *                  of kT. A step that would break a contact is accepted only
 *                  with probability exp(-alpha). At alpha = 0 the walk is
 *                  free and the ink spreads; past about 0.2 the ink stops
 *                  spreading and pulls into a lump. Measured spread (the
 *                  radius holding 80 of the 100 molecules, in a 240 x 260
 *                  jug, 8 s run, seeds 11-13): 99-117 px at alpha 0.1, 32-33 px
 *                  at alpha 0.5. The threshold sits between them, with a wide
 *                  margin, so the verdict never depends on the seed.
 *   the gather     r80 < 62 px reads as "one lump"; above it, "spreads".
 *
 * Colour comes from the theme only. Not a scene: no class export.
 */
import {
  mix, lighten, darken, alpha, rr, stadium, ellipse, mulberry32, outBack,
  font, pill, drawCard,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;

// -- Counting -------------------------------------------------------------------

/** Exact binomial coefficient (fine to n = 100 in a double). */
export function comb(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

export const pow2 = (n) => Math.pow(2, n);

/** Heads in arrangement i of n coins: bit j set means coin j shows heads. */
export function popcount(i) {
  let c = 0;
  while (i) { c += i & 1; i >>= 1; }
  return c;
}

/** 1 -> "1 way", 6 -> "6 ways", 1.0089e29 -> "10^29 ways". */
export function bigLabel(v) {
  if (v < 1e6) {
    const n = Math.round(v);
    return `${n} way${n === 1 ? '' : 's'}`;
  }
  return `10^${Math.floor(Math.log10(v))} ways`;
}

/** "1.3 \u00d7 10^30": the count written the way a big one is spoken. */
export function sciLabel(v) {
  const e = Math.floor(Math.log10(v));
  return `${(v / Math.pow(10, e)).toFixed(1)} \u00d7 10^${e}`;
}

/** A bare count: 16 -> "16", 1024 -> "1024", 1.0089e29 -> "1.0 \u00d7 10^29". */
export function countLabel(v) {
  return v < 1e6 ? String(Math.round(v)) : sciLabel(v);
}

/** A plain multiplier: 6 -> "6", 252 -> "252", 1.0089e29 -> "10^29". */
export function multLabel(v) {
  return v < 1e6 ? String(Math.round(v)) : `10^${Math.floor(Math.log10(v))}`;
}

export const COINS = [4, 10, 100];
/** The two counts every beat asks for: all heads, and half and half. */
export const TALLY_K = (n) => [n, n / 2];
export const TALLY_LABEL = (n) => (n === 4 ? ['4 heads', '2 and 2']
  : n === 10 ? ['10 heads', '5 and 5']
  : ['100 heads', '50 and 50']);
/** A coin count worth putting on a chip, for the scene's own header. */
export const coinChip = (n) => (n === 4 ? '4 coins' : n === 10 ? '10 coins' : '100 coins');

// -- Marks (strokes, not glyphs) ------------------------------------------------

/** A tick on a filled disc. The course font has no U+2713, so it is stroked. */
export function drawTick(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, r * 0.28);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y + r * 0.02);
  ctx.lineTo(x - r * 0.1, y + r * 0.36);
  ctx.lineTo(x + r * 0.44, y - r * 0.34);
  ctx.stroke();
  ctx.restore();
}

/** A cross on a filled disc (no U+2717 in the font). */
export function drawCross(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, r * 0.28);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.36, y - r * 0.36); ctx.lineTo(x + r * 0.36, y + r * 0.36);
  ctx.moveTo(x + r * 0.36, y - r * 0.36); ctx.lineTo(x - r * 0.36, y + r * 0.36);
  ctx.stroke();
  ctx.restore();
}

// -- Coins -----------------------------------------------------------------------

/**
 * A coin. up = heads. Heads are bright gold, tails dull pewter, so a row of
 * them reads at a glance and the mark only has to confirm it.
 * o: { spin 0..1 (mid-flip), col }
 */
export function drawCoin(ctx, c, x, y, r, up, o = {}) {
  const spin = o.spin ?? 0;
  const face = spin > 0.5 ? !up : up;
  const tail = !face;
  const col = o.col ?? (tail ? c.waste : c.warning);
  const k = Math.max(0.07, Math.abs(Math.cos(spin * Math.PI)));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, 1);
  ctx.beginPath(); ctx.arc(0, r * 0.13, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, TAU);
  ctx.strokeStyle = darken(col, 0.4); ctx.lineWidth = 2; ctx.stroke();
  const ink = tail ? lighten(col, 0.55) : darken(col, 0.72);
  if (r >= 7) {
    if (face) {                                   // a head, in profile
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.arc(-r * 0.06, r * 0.04, r * 0.4, 0, TAU); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.1, -r * 0.1); ctx.lineTo(r * 0.44, r * 0.02);
      ctx.lineTo(r * 0.1, r * 0.14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(-r * 0.16, r * 0.04, r * 0.13, 0, TAU);
      ctx.fillStyle = lighten(col, 0.75); ctx.fill();
    } else {                                      // a wreath: three bars
      ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.42, i * r * 0.24);
        ctx.lineTo(r * 0.42, i * r * 0.24);
        ctx.stroke();
      }
    }
  } else {
    ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, TAU);
    if (face) { ctx.fillStyle = ink; ctx.fill(); }
    else {
      ctx.strokeStyle = ink; ctx.lineWidth = 2;
      ctx.moveTo(-r * 0.34, 0); ctx.lineTo(r * 0.34, 0); ctx.stroke();
    }
  }
  if (r >= 5) {
    ellipse(ctx, -r * 0.34, -r * 0.42, r * 0.26, r * 0.14, -0.5);
    ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  }
  ctx.restore();
}

/** n coins in a row; bit j of `mask` set means coin j shows heads. Returns the width. */
export function drawCoinRow(ctx, c, x, y, r, n, mask, o = {}) {
  const gap = r * 2.35;
  for (let j = 0; j < n; j++) {
    const up = o.mask != null ? ((mask >> j) & 1) === 1 : false;
    drawCoin(ctx, c, x + r + j * gap, y, r, up, o);
  }
  return n * gap;
}

/** A wooden tray with a felt cushion, for the coins that get tossed. */
export function drawTray(ctx, c, x, y, w, h) {
  const wood = darken(c.wood, 0.42);
  rr(ctx, x, y + 4, w, h + 4, 9);
  ctx.fillStyle = darken(wood, 0.4); ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = wood; ctx.fill();
  rr(ctx, x + 7, y + 6, w - 14, h - 12, 6);
  ctx.fillStyle = mix(c.bgSurface, c.mold, 0.3); ctx.fill();
  ctx.fillStyle = lighten(wood, 0.3);
  ctx.fillRect(x + 10, y + 2, w - 20, 3);
}

// -- The ways: every arrangement of n coins as a tile ---------------------------

export const STAGE = { x: 20, y: 74, w: 392, h: 258 };   // the main panel
export const COL = { x: 428, y: 74, w: 232 };            // the right column
export const BENCH_Y = 430;

/** The colour of a tile holding k heads out of n: a ramp from s1 to s5. */
export function headCol(c, k, n) { return mix(c.s1, c.s5, n ? k / n : 0); }

/** Tiles for n coins: 2^(n/2) a side, coloured by heads, in index order. */
export function latticeBox(n) {
  const side = 1 << (n / 2);
  return { side, total: side * side };
}

/**
 * The ways, drawn. One tile per arrangement, in index order, so the tiles that
 * hold the most heads end up in one corner and the picture of the spread is the
 * histogram. o: { n, cw, ch, gap, x, y, reveal 0..1, hi: [k], coins: n = 4 }
 */
export function drawLattice(ctx, c, o) {
  const { n, cw, ch, x, y, reveal } = o;
  const side = 1 << (n / 2);
  const total = side * side;
  const gap = o.gap ?? 0;
  const hi = o.hi || [];
  const win = o.coins ? 0.16 : 0.1;
  for (let i = 0; i < total; i++) {
    const u = i / total;
    const t = (reveal - u) / win;
    if (t <= 0) break;
    const px = x + (i % side) * (cw + gap);
    const py = y + Math.floor(i / side) * (ch + gap);
    const k = popcount(i);
    const lit = hi.includes(k);
    const g = t < 1 ? outBack(t) : 1;
    ctx.save();
    if (t < 1) ctx.globalAlpha *= Math.min(1, t * 2.2);
    if (o.coins) {
      const iw = cw * g, ih = ch * g;
      rr(ctx, px + (cw - iw) / 2, py + (ch - ih) / 2, iw, ih, 7);
      ctx.fillStyle = lit ? mix(c.bgSurface, c.accent, 0.26) : mix(c.bgSurface, c.stroke, 0.1);
      ctx.fill();
      const r = Math.min(cw / (n * 2.35), ch / 2.1);
      const step = r * 2.35;
      const rowW = n * step;
      for (let j = 0; j < n; j++) {
        const up = ((i >> j) & 1) === 1;
        drawCoin(ctx, c, px + cw / 2 - rowW / 2 + r + j * step, py + ch / 2, r, up);
      }
    } else {
      const pad = cw >= 14 ? 2 : 0.5;
      const w = (cw - pad * 2) * g, h = (ch - pad * 2) * g;
      let col = headCol(c, k, n);
      if (hi.length && !lit) col = mix(col, c.bgSurface, 0.66);
      ctx.fillStyle = col;
      if (cw >= 7) {
        rr(ctx, px + pad + (cw - pad * 2 - w) / 2, py + pad + (ch - pad * 2 - h) / 2, Math.max(1, w), Math.max(1, h), 2);
        ctx.fill();
      } else {
        ctx.fillRect(px + pad + (cw - pad * 2 - w) / 2, py + pad + (ch - pad * 2 - h) / 2, Math.max(1, w), Math.max(1, h));
      }
    }
    ctx.restore();
    if (lit) {
      ctx.save();
      if (t < 1) ctx.globalAlpha *= Math.min(1, t * 2.2);
      rr(ctx, px + 1.5, py + 1.5, cw - 3, ch - 3, 5);
      ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
  }
}

/** The tile size for n coins, fitted into the stage panel. */
export function latticeCell(n) {
  if (n === 4) return { cw: 92, ch: 60, gap: 6 };
  const side = 1 << (n / 2);
  const s = Math.floor(Math.min(STAGE.w, STAGE.h - 4) / side);
  return { cw: s, ch: s, gap: 0 };
}

/** Where the lattice sits for n coins, in design coordinates. */
export function latticePos(n) {
  const side = 1 << (n / 2);
  const { cw, ch, gap } = latticeCell(n);
  const w = side * cw + (side - 1) * gap;
  const h = side * ch + (side - 1) * gap;
  return { x: STAGE.x + (STAGE.w - w) / 2, y: STAGE.y + Math.max(0, (STAGE.h - h) / 2), w, h };
}

/** The n coins on the bench, in their tray. o: { heads: [bool], spin, rows } */
export function drawTrayRow(ctx, c, n, o = {}) {
  const r = n === 4 ? 17 : n === 10 ? 12 : 6;
  const gap = r * 2.5;
  const rows = o.rows ?? (n === 100 ? 4 : 1);
  const per = Math.ceil(n / rows);
  const w = per * gap + r + 16;
  const h = rows * (r * 2 + 5) + 10;
  const x = STAGE.x + (STAGE.w - w) / 2;
  const y = BENCH_Y - h - 2;
  drawTray(ctx, c, x, y, w, h);
  const inner = h - 12;
  const step = rows > 1 ? inner / rows : 0;
  for (let j = 0; j < n; j++) {
    const col = j % per, row = Math.floor(j / per);
    const cy = rows > 1 ? y + 6 + step * (row + 0.5) : y + 6 + inner / 2;
    drawCoin(ctx, c, x + 8 + r + col * gap, cy, r, !!o.heads?.[j], { spin: o.spin ?? 0 });
  }
  return { x, y, w, h };
}

/** The colour key under a lattice: no heads, half, all of them. */
export function drawHeadKey(ctx, c, n, y) {
  const mid = Math.round(n / 2);
  let px = STAGE.x + 8;
  for (const [k, text] of [[0, `0 heads`], [mid, `${mid} heads`], [n, `${n} heads`]]) {
    px += pill(ctx, c, text, px, y, { bg: headCol(c, k, n), size: 14, align: 'left' }).w + 8;
  }
  return px;
}

// -- Tallies, big numbers, the chart for a hundred coins -------------------------

/**
 * The learner's count card. rows: [{ label, value, known }]. o: { title, hot }
 * Returns the hit rectangles, so the scene can take a tap on a row.
 */
export function drawTally(ctx, c, x, y, w, rows, o = {}) {
  const rh = 34;
  const h = 24 + rows.length * rh + 10;
  drawCard(ctx, c, x, y, w, h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.title || 'your count', x + 14, y + 17);
  const hit = [];
  rows.forEach((r, i) => {
    const ry = y + 30 + i * rh;
    const known = r.known;
    if (r.hot) {
      rr(ctx, x + 6, ry, w - 12, rh - 4, 7);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.22); ctx.fill();
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.fillText(r.label, x + 14, ry + (rh - 4) / 2);
    ctx.fillStyle = known ? c.good : mix(c.label, c.bgSurface, 0.42);
    ctx.font = font(c, 800, known ? 18 : 16, true);
    ctx.textAlign = 'right';
    ctx.fillText(known ? r.value : '?', x + w - 14, ry + (rh - 4) / 2);
    hit.push({ x: x + 6, y: ry, w: w - 12, h: rh - 4 });
  });
  return hit;
}

/** A card with one big number on it and a small tag under. */
export function drawBigNumber(ctx, c, x, y, w, h, big, small, o = {}) {
  drawCard(ctx, c, x, y, w, h);
  ctx.fillStyle = o.col ?? c.label;
  ctx.font = font(c, 800, o.size ?? 24, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(big, x + w / 2, y + h / 2 - (small ? 10 : 0));
  if (small) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText(small, x + w / 2, y + h / 2 + 17);
  }
}

/**
 * Log-scale bars for a hundred coins, which cannot be drawn one by one.
 * bars: [{ k, v, label }] - label sits under the bar, the value above it.
 */
export function drawChart(ctx, c, x, y, w, h, bars, o = {}) {
  const maxE = o.maxE ?? 30;
  const slot = w / bars.length;
  const base = y + h - 22;
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, base + 0.5); ctx.lineTo(x + w, base + 0.5); ctx.stroke();
  bars.forEach((b, i) => {
    const bw = Math.min(64, slot - 18);
    const bx = x + i * slot + (slot - bw) / 2;
    const e = Math.log10(1 + b.v) / maxE;
    const bh = Math.max(4, e * (h - 62));
    const lit = o.hi && o.hi.includes(b.k);
    const col = lit ? c.accent : headCol(c, b.k, 100);
    rr(ctx, bx, base - bh + 3, bw, bh, 6);
    ctx.fillStyle = darken(col, 0.35); ctx.fill();
    rr(ctx, bx, base - bh, bw, bh, 6);
    ctx.fillStyle = col; ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.showValue === false ? '' : bigLabel(b.v), bx + bw / 2, base - bh - 14);
    ctx.fillStyle = lit ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText(b.label, bx + bw / 2, base + 13);
  });
}

/**
 * Bars of ways on one card. rows: [{ label, short, frac, text, col }], frac 0..1
 * of the card's width; frac 1 means the count is too big to write down, which is
 * the point of the beat. The label and its number share a line, so the bar below
 * can use the whole card - which means the two must be measured first, or a long
 * label runs into its own value and the pair reads as one string. A row that can
 * be squeezed supplies `short`, the label to fall back on.
 */
export function drawWaysBars(ctx, c, x, y, w, rows, o = {}) {
  drawCard(ctx, c, x, y, w, 26 + rows.length * 56);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.title || 'ways', x + 14, y + 17);
  const track = w - 28;
  const textW = (t, bold) => { ctx.font = font(c, 800, 15, bold); return ctx.measureText(t).width; };
  rows.forEach((r, i) => {
    const ry = y + 44 + i * 56;
    const tight = r.short && textW(r.label, false) + textW(r.text, true) > track - 12;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.fillText(tight ? r.short : r.label, x + 14, ry);
    ctx.fillStyle = c.good;
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'right';
    ctx.fillText(r.text, x + w - 14, ry);
    const by = ry + 14;
    rr(ctx, x + 14, by, track, 14, 7);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.95); ctx.fill();
    const bw = Math.max(8, Math.min(track, r.frac * track));
    rr(ctx, x + 14, by, bw, 14, 7);
    ctx.fillStyle = r.col ?? c.accent; ctx.fill();
    if (r.frac >= 1) {
      ctx.beginPath();
      ctx.moveTo(x + 12 + track - 8, by - 4); ctx.lineTo(x + 12 + track + 4, by + 7);
      ctx.lineTo(x + 12 + track - 8, by + 18); ctx.closePath();
      ctx.fillStyle = r.col ?? c.accent; ctx.fill();
    }
  });
  return 26 + rows.length * 56;
}

/** A run's progress: a bar that fills, so no number has to change on screen. */
export function drawProgress(ctx, c, x, y, w, u, col) {
  stadium(ctx, x, y, w, 10);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.9); ctx.fill();
  const fw = Math.max(10, w * Math.max(0, Math.min(1, u)));
  stadium(ctx, x, y, fw, 10);
  ctx.fillStyle = col; ctx.fill();
}

// -- The counting box (four particles, a partition down the middle) ---------------

/** A glass box with a dashed middle. The dash is a counting aid, not a wall. */
export function drawCarton(ctx, c, x, y, w, h, o = {}) {
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 12);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.85); ctx.fill();
  rr(ctx, x, y, w, h, 6);
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.16); ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 3); ctx.lineTo(x, y + h + 3); ctx.lineTo(x + w, y + h + 3); ctx.lineTo(x + w, y - 3);
  ctx.stroke();
  const mx = x + w / 2;
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = mix(c.glass, c.bgDeep, 0.35);
  ctx.beginPath(); ctx.moveTo(mx, y + 4); ctx.lineTo(mx, y + h - 4); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  if (o.middle !== false) pill(ctx, c, 'the middle', mx, y - 22, { bg: c.labelMuted, size: 14 });
}

/** An ink molecule with a face: a blob, a cushion shade and two eyes. */
export function drawMolecule(ctx, c, x, y, r, col, o = {}) {
  const mood = o.mood ?? 'calm';
  ctx.beginPath(); ctx.arc(x, y + r * 0.16, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  if (r >= 4) {
    ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.26, r * 0.15, -0.5);
    ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  }
  if (r >= 6) {
    if (mood === 'squint') {
      ctx.strokeStyle = darken(col, 0.7); ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 0.34 - r * 0.12, y - r * 0.02);
        ctx.lineTo(x + s * r * 0.34 + r * 0.12, y - r * 0.02);
        ctx.stroke();
      }
    } else {
      for (const s of [-1, 1]) {
        ellipse(ctx, x + s * r * 0.3, y - r * 0.04, r * 0.11, r * 0.15);
        ctx.fillStyle = lighten(col, 0.85); ctx.fill();
        ellipse(ctx, x + s * r * 0.3 + r * 0.04, y - r * 0.01, r * 0.06, r * 0.08);
        ctx.fillStyle = darken(col, 0.75); ctx.fill();
      }
    }
    ctx.beginPath();
    if (mood === 'calm') ctx.arc(x, y + r * 0.3, r * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
    else ctx.arc(x, y + r * 0.42, r * 0.18, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.stroke();
  }
}

// -- The ink jug -----------------------------------------------------------------

export const JUG = { x: 40, y: 76, w: 300, h: 300, r: 4, run: 8 };
export const LEANS = [
  { id: 'e6', alpha: 1e-6, label: 'one in a million', chip: '1 in 10^6' },
  { id: 'e4', alpha: 1e-4, label: 'one in ten thousand', chip: '1 in 10^4' },
  { id: 'e2', alpha: 1e-2, label: 'one in a hundred', chip: '1 in 10^2' },
  { id: 't10', alpha: 0.1, label: 'one in ten', chip: '1 in 10' },
  { id: 'half', alpha: 0.5, label: 'half the steps', chip: '1 in 2' },
  { id: 'most', alpha: 0.9, label: 'almost every step', chip: '9 in 10' },
];
export const leanById = (id) => LEANS.find((l) => l.id === id) || LEANS[0];
/** r80 (px) below which the ink reads as one lump. Measured margin: 0.1 -> ~100, 0.5 -> ~33. */
export const LUMP_R80 = 62;

/**
 * 100 ink molecules in a jug. Each takes a step every `every` seconds: a random
 * direction, or, with probability `lean`, a lean toward the nearest neighbour.
 * A step that would break a contact is accepted only with probability
 * exp(-lean), so alpha is also the cohesion in units of kT.
 */
export class InkJug {
  constructor(o = {}) {
    this.x0 = o.x0 ?? JUG.x; this.y0 = o.y0 ?? JUG.y;
    this.w = o.w ?? JUG.w; this.h = o.h ?? JUG.h;
    this.n = o.n ?? 100;
    this.r = o.r ?? 4;
    this.every = o.every ?? 0.13;
    this.stepLen = o.stepLen ?? 11;
    this.rep = o.rep ?? 10;
    this.att = o.att ?? 3;
    this.hard = o.hard ?? 6;
    this.range = o.range ?? 10;
    this.lean = o.lean ?? 0;
    this.run = o.run ?? JUG.run;
    this.r0 = o.r0 ?? 34;
    this.seed = o.seed ?? 11;
    this.col = o.col ?? null;
    this.p = [];
    this.walk = 0;
    this.r80 = 0;
    this.reset();
  }

  reset() {
    const rnd = mulberry32(this.seed);
    this.rnd = mulberry32(this.seed + 977);
    const cx = this.x0 + this.w / 2, cy = this.y0 + this.h / 2;
    this.p = [];
    for (let i = 0; i < this.n; i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * this.r0;
      this.p.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, tt: rnd() * this.every });
    }
    this.walk = 0;
    this.r80 = 0;
    // The centroid measure() writes, seeded here so a jug that has never been
    // measured still has one: otherwise a beat that mounts straight onto this
    // jug inherits the last centroid of whichever beat ran before it.
    this.cx = cx; this.cy = cy;
  }

  /** Repulsion (positive) and cohesion (negative) of one pair at distance d. */
  _pair(d) {
    if (d < this.hard) return [this.rep * this.hard * Math.pow((this.hard - d) / this.hard, 3), 0];
    if (d < this.range) return [0, -this.att];
    return [0, 0];
  }

  _field(i, x, y) {
    let rep = 0, att = 0;
    for (let j = 0; j < this.p.length; j++) {
      if (j === i) continue;
      const q = this.p[j];
      const e = this._pair(Math.hypot(q.x - x, q.y - y));
      rep += e[0]; att += e[1];
    }
    return rep + this.lean * att;
  }

  step(d) {
    const rnd = this.rnd;
    this.walk += d;
    for (let i = 0; i < this.p.length; i++) {
      const q = this.p[i];
      q.tt -= d;
      if (q.tt > 0) continue;
      q.tt = this.every * (0.7 + 0.6 * rnd());
      const a = rnd() * TAU;
      const nx = Math.max(this.x0 + this.r, Math.min(this.x0 + this.w - this.r, q.x + Math.cos(a) * this.stepLen));
      const ny = Math.max(this.y0 + this.r, Math.min(this.y0 + this.h - this.r, q.y + Math.sin(a) * this.stepLen));
      const dE = this._field(i, nx, ny) - this._field(i, q.x, q.y);
      if (dE > 0 && rnd() > Math.exp(-dE)) continue;
      q.x = nx; q.y = ny;
    }
  }

  /** The radius that holds 80 of the molecules: spread when large, a lump when small. */
  measure() {
    let gx = 0, gy = 0;
    for (const q of this.p) { gx += q.x; gy += q.y; }
    gx /= this.p.length; gy /= this.p.length;
    const d = this.p.map((q) => Math.hypot(q.x - gx, q.y - gy)).sort((a, b) => a - b);
    this.r80 = d[Math.floor(0.8 * this.p.length)];
    this.cx = gx; this.cy = gy;
    return this.r80;
  }

  get gathered() { return this.r80 > 0 && this.r80 < LUMP_R80; }
  get done() { return this.walk >= this.run; }
}

/** How spread the ink looks, 0 (a lump) to 1 (filling the jug). */
export function spreadness(jug) {
  const half = Math.hypot(jug.w, jug.h) / 2;
  return Math.max(0, Math.min(1, (jug.r80 / half - 0.1) / 0.6));
}

/**
 * The glass jug: neck and handle, back glass, the water, every molecule, then
 * the front rim and a highlight. o: { col, squint, water }
 */
export function drawJug(ctx, c, jug, o = {}) {
  const x = jug.x0, y = jug.y0, w = jug.w, h = jug.h;
  const water = o.water ?? mix(c.bgSurface, c.water, 0.2);
  const glass = mix(c.bgDeep, c.bgSurface, 0.94);
  // the neck, behind the body
  rr(ctx, x + 2, y - 20, 58, 34, 8);
  ctx.fillStyle = darken(glass, 0.3); ctx.fill();
  rr(ctx, x + 5, y - 24, 52, 32, 8);
  ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.55);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 22); ctx.lineTo(x + 6, y + 2);
  ctx.moveTo(x + 56, y - 22); ctx.lineTo(x + 56, y + 2);
  ctx.stroke();
  // the body
  rr(ctx, x - 10, y, w + 20, h + 14, 16);
  ctx.fillStyle = darken(glass, 0.3); ctx.fill();
  rr(ctx, x - 8, y - 4, w + 16, h + 12, 16);
  ctx.fillStyle = glass; ctx.fill();
  // the water, then every molecule inside it
  rr(ctx, x, y + 2, w, h, 10);
  ctx.fillStyle = water; ctx.fill();
  const col = o.col ?? jug.col ?? mix(c.s1, c.s5, 0.62);
  const squint = o.squint;
  for (const q of jug.p) {
    drawMolecule(ctx, c, q.x, q.y, jug.r, col, { mood: squint ? 'squint' : 'calm' });
  }
  // the front of the glass: rim, neck rim, handle, one highlight
  ctx.save();
  ctx.lineCap = 'round';
  rr(ctx, x - 8, y - 4, w + 16, h + 12, 16);
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, x - 3, y - 30, 68, 13, 6);
  ctx.fillStyle = darken(glass, 0.3); ctx.fill();
  rr(ctx, x - 1, y - 33, 64, 13, 6);
  ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w + 6, y + h * 0.14);
  ctx.quadraticCurveTo(x + w + 44, y + h * 0.42, x + w + 6, y + h * 0.66);
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, x + 18, y + 22, 8, 24, -0.35);
  ctx.fillStyle = alpha(c.glass, 0.45); ctx.fill();
}

// -- Rooms (the last beat: entropy is not a mess) --------------------------------

const ROOM_THINGS = [
  { col: 's1', kind: 'book' }, { col: 's2', kind: 'ball' }, { col: 's5', kind: 'block' },
  { col: 's3', kind: 'ball' }, { col: 's4', kind: 'book' }, { col: 's7', kind: 'block' },
];

/** A room with six things in it. tidy puts them on a grid; messy does not. */
export function drawRoom(ctx, c, x, y, w, h, tidy) {
  rr(ctx, x + 3, y + 5, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
  const rnd = mulberry32(5);
  const slot = (w - 28) / 3;
  ROOM_THINGS.forEach((th, i) => {
    const col = c[th.col];
    let px, py;
    if (tidy) {
      px = x + 14 + (i % 3) * slot + slot / 2;
      py = y + h / 2 - 26 + Math.floor(i / 3) * 52;
    } else {
      px = x + 16 + rnd() * (w - 46);
      py = y + 16 + rnd() * (h - 48);
    }
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tidy ? 0 : (rnd() - 0.5) * 1.6);
    if (th.kind === 'book') {
      rr(ctx, -13, -9, 26, 18, 3);
      ctx.fillStyle = darken(col, 0.35); ctx.fill();
      rr(ctx, -13, -11, 26, 18, 3);
      ctx.fillStyle = col; ctx.fill();
      ctx.fillStyle = mix(col, c.label, 0.5);
      ctx.fillRect(-9, -8, 18, 3);
    } else if (th.kind === 'ball') {
      ctx.beginPath(); ctx.arc(0, 2, 11, 0, TAU);
      ctx.fillStyle = darken(col, 0.35); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU);
      ctx.fillStyle = col; ctx.fill();
      ellipse(ctx, -3.5, -4, 4, 2.4, -0.5);
      ctx.fillStyle = lighten(col, 0.55); ctx.fill();
    } else {
      rr(ctx, -10, -8, 20, 18, 4);
      ctx.fillStyle = darken(col, 0.35); ctx.fill();
      rr(ctx, -10, -10, 20, 18, 4);
      ctx.fillStyle = col; ctx.fill();
    }
    ctx.restore();
  });
}

// -- The dial that says how big a lean is (log scale) ----------------------------

/**
 * A bar of powers of ten with markers on it.
 * o: { x, y, w, lo, hi, marks: [{ at, label, col, up }], cur }
 */
export function drawPowerBar(ctx, c, o) {
  const { x, y, w, lo, hi } = o;
  const at = (e) => x + ((e - lo) / (hi - lo)) * w;
  rr(ctx, x, y + 3, w, 12, 6);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, x, y, w, 12, 6);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3); ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.lineWidth = 2; ctx.stroke();
  for (const m of o.marks) {
    const mx = at(m.at);
    ctx.beginPath();
    ctx.moveTo(mx, y - 6); ctx.lineTo(mx, y + 18);
    ctx.strokeStyle = m.col; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath(); ctx.arc(mx, m.up ? y - 10 : y + 22, 4, 0, TAU);
    ctx.fillStyle = m.col; ctx.fill();
  }
  if (o.cur != null) {
    const cx = at(o.cur);
    ctx.beginPath();
    ctx.moveTo(cx, y - 12); ctx.lineTo(cx - 6, y - 24); ctx.lineTo(cx + 6, y - 24);
    ctx.closePath();
    ctx.fillStyle = c.accent; ctx.fill();
  }
  return at;
}

/** A row of chips chained by measured width, so nothing can overlap. */
export function chipRow(ctx, c, items, x, y, o = {}) {
  let px = x;
  for (const it of items) {
    if (!it) continue;
    const q = o.pop ? o.pop(it.i) : null;
    px += pill(ctx, c, it.text, px, y, {
      bg: it.bg, size: it.size ?? 15, align: 'left', ...(q || {}),
    }).w + (o.gap ?? 8);
  }
  return px;
}
