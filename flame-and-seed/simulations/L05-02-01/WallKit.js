/**
 * WallKit - the L05-02-01 "Testing the wall" helpers for the three
 * TestTheWall scenes: the eight substances and their real bilayer
 * permeabilities, the round cell floating in its bath, the wall drawn in
 * cross-section, the record card, and the levelling model of the leaky
 * what-if. Helpers only: no scene class lives in this file.
 *
 * The numbers are order-of-magnitude permeabilities of a pure lipid bilayer at
 * about 25 C, in cm/s, from the standard lipid-bilayer table (Diamond and
 * Hatch 1991). They are logged for fact-check. On screen the rate is a
 * log-scaled bar, never the raw number, and the ions read "no crossing"
 * because none of them arrives inside the time the learner waits.
 */
import {
  alpha, mix, darken, lighten, font, rr, ellipse, blob, pill, sparkle,
} from '../shared/StoryKit.js';

// -- The eight substances ---------------------------------------------------------

/** Slide order: what the observe slide asks for, in the order it asks for it. */
export const SUB_IDS = ['oxygen', 'co2', 'water', 'alcohol', 'glucose', 'sodium', 'chloride', 'protein'];

/** The order a correct sort produces, fastest crossing first. */
export const RATE_ORDER = ['oxygen', 'co2', 'alcohol', 'water', 'glucose', 'chloride', 'sodium', 'protein'];

export const SUBS = {
  oxygen: {
    name: 'oxygen', tag: 'O2', r: 7, col: 's7', p: 2e1, pText: '20', run: 1.3, word: 'crossed', fits: true, mark: 'small',
  },
  co2: {
    name: 'carbon dioxide', tag: 'CO2', r: 8, col: 's5', p: 1e1, pText: '10', run: 1.5, word: 'crossed', fits: true, mark: 'small',
  },
  water: {
    name: 'water', tag: 'H2O', r: 7, col: 'water', p: 1e-3, pText: '0.001', run: 3.2, word: 'slowly', fits: true, mark: 'polar',
  },
  alcohol: {
    name: 'alcohol', tag: 'alcohol', r: 9, col: 's2', p: 3e-1, pText: '0.3', run: 2.3, word: 'crossed', fits: true, mark: 'small',
  },
  glucose: {
    name: 'glucose', tag: 'glucose', r: 13, col: 's4', p: 4e-7, pText: '0.0000004', run: 6.0, word: 'hardly', fits: true, mark: 'bigger',
  },
  sodium: {
    name: 'sodium ion', tag: 'Na+', r: 12, col: 's6', p: 1e-12, pText: 'no crossing', run: 2.6, word: 'no crossing', fits: false, mark: 'charged', charge: '+', shell: true,
  },
  chloride: {
    name: 'chloride ion', tag: 'Cl-', r: 11, col: 's3', p: 1e-9, pText: 'no crossing', run: 2.8, word: 'no crossing', fits: false, mark: 'charged', charge: '-', shell: true,
  },
  protein: {
    name: 'a protein', tag: 'protein', r: 28, col: 'grey', p: 0, pText: 'no crossing', run: 3.2, word: 'no chance', fits: false, mark: 'too big',
  },
};

export function subColor(c, id) {
  const k = SUBS[id]?.col;
  if (k === 'grey') return mix(c.labelMuted, c.raised, 0.22);
  return (k && c[k]) || c.s4;
}

/** Log-scaled rate bar: five decades of usable width, 10^-8 at zero. */
export function permFrac(p) {
  if (!p) return 0;
  return Math.max(0, Math.min(1, (Math.log10(p) + 8) / 9.3));
}

/**
 * Where a substance belongs in a fastest-first list, 0..7. The three that
 * never cross share a rank, so they may fill the last three slots in any order.
 */
export function rankOf(id) {
  const f = permFrac(SUBS[id].p);
  return SUB_IDS.filter((k) => permFrac(SUBS[k].p) > f + 1e-9).length;
}

/** The number of slots that rank can sit in (the tie group gets several). */
export const RANK_SLOTS = 5;

/** What the result chip says, and the colour that says it. */
export function resultChip(c, sub) {
  if (!sub.fits) return { text: `${sub.tag}: ${sub.word}`, bg: c.bad };
  return { text: `${sub.tag}: ${sub.word}`, bg: sub.word === 'hardly' ? c.warning : c.good };
}

// -- Geometry ----------------------------------------------------------------------

const IN_DEG = [0, 45, 90, 135, 180, 225, 270, 315];
const OUT_DEG = { sodium: 20, chloride: 66, protein: 112 };

export function inAng(id) { return (IN_DEG[Math.max(0, SUB_IDS.indexOf(id))] ?? 0) * Math.PI / 180; }
export function outAng(id) { return (OUT_DEG[id] ?? 90) * Math.PI / 180; }

/** Cell geometry. The default sits on the bench; the sort beat uses a small one. */
export function cellGeo(o = {}) {
  const s = o.scale ?? 1;
  return {
    s,
    cx: o.cx ?? 214,
    cy: o.cy ?? 300,
    rIn: 70 * s,
    rOut: 94 * s,
    slot: 42 * s,
    bathSlot: 112 * s,
    water: 144 * s,
    dish: 156 * s,
  };
}

export function slotPos(g, id) {
  const a = inAng(id);
  return { x: g.cx + Math.cos(a) * g.slot, y: g.cy + Math.sin(a) * g.slot };
}

export function bathPos(g, id) {
  const a = outAng(id);
  return { x: g.cx + Math.cos(a) * g.bathSlot, y: g.cy + Math.sin(a) * g.bathSlot };
}

function ease(u) {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
}

/**
 * Where a substance is part-way through its own crossing, u in 0..1, as seen
 * from above. A crossing ball fades to half while it is in the wall.
 * o: { xOff } shifts the line of travel.
 */
export function crossPos(g, id, u, o = {}) {
  const sub = SUBS[id];
  const r = sub.r * g.s;
  const oa = outAng(id);
  const ia = inAng(id);
  const sgn = o.xOff || 0;
  if (sub.fits) {
    let rad, ang, a = 1;
    if (u < 0.42) {
      rad = g.bathSlot + (g.rOut - g.bathSlot) * ease(u / 0.42);
      ang = oa + sgn * 0.1;
    } else if (u < 0.72) {
      const k = ease((u - 0.42) / 0.30);
      rad = g.rOut + (g.rIn - g.rOut) * k;
      ang = oa + (ia - oa) * k + sgn * 0.1 * (1 - k);
      a = 0.5;
    } else {
      const k = ease((u - 0.72) / 0.28);
      rad = g.rIn + (g.slot - g.rIn) * k;
      ang = ia;
      a = 0.5 + 0.5 * k;
    }
    const wob = Math.sin(u * 15) * 3 * g.s;
    return { x: g.cx + Math.cos(ang) * (rad + wob), y: g.cy + Math.sin(ang) * (rad + wob), a };
  }
  const hit = g.rOut + r + 5;
  let rad, ang = oa, a = 1;
  if (u < 0.5) {
    rad = g.bathSlot + (hit - g.bathSlot) * ease(u / 0.5);
  } else {
    const k = (u - 0.5) / 0.5;
    rad = hit + Math.sin(k * Math.PI) * 16 * g.s;
    ang = oa + k * 0.3;
    a = 1 - 0.28 * Math.sin(k * Math.PI);
  }
  return { x: g.cx + Math.cos(ang) * rad, y: g.cy + Math.sin(ang) * rad, a };
}

// -- Drawing: the bath, the cell, the ball ------------------------------------------

export function bathColor(c) { return mix(c.bgDeep, c.water, 0.10); }
export function insideColor(c) { return mix(c.bgDeep, c.water, 0.34); }
export function lipidHead(c) { return c.s2; }
export function lipidTail(c) { return darken(c.s2, 0.5); }

/** The petri bath: cushion, water, glass rim, a highlight arc. */
export function drawDish(ctx, c, g, t) {
  const R = g.dish;
  ctx.beginPath();
  ctx.arc(g.cx, g.cy + 5, R, 0, Math.PI * 2);
  ctx.fillStyle = darken(mix(c.bgSurface, c.glass, 0.12), 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, R, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.14);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.water, 0, Math.PI * 2);
  ctx.fillStyle = bathColor(c);
  ctx.fill();
  // rim light
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, R - 6, Math.PI * 1.05, Math.PI * 1.55);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.2), 0.5);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // two slow ripples, pure decoration
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const ph = ((t * 0.16 + i * 0.5) % 1);
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, g.water * (0.25 + ph * 0.72), 0, Math.PI * 2);
    ctx.globalAlpha = 0.18 * (1 - ph);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The cell seen from above: a water-filled disc inside a ring of lipid heads
 * with tail strokes between the two rows. o.holes drops a few heads so the
 * leaky what-if can show openings without changing the ring.
 */
export function drawCell(ctx, c, g, t, o = {}) {
  const head = lipidHead(c);
  ctx.beginPath();
  ctx.arc(g.cx, g.cy + 4, g.rOut, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  // inside
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.rIn, 0, Math.PI * 2);
  ctx.fillStyle = insideColor(c);
  ctx.fill();
  // wall band
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.rOut, 0, Math.PI * 2);
  ctx.arc(g.cx, g.cy, g.rIn, 0, Math.PI * 2, true);
  ctx.fillStyle = mix(c.s2, c.bgDeep, 0.55);
  ctx.fill();
  // tails: one path, many strokes
  const rows = [g.rOut - 4, g.rIn + 4];
  ctx.beginPath();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    ctx.moveTo(g.cx + Math.cos(a) * rows[0], g.cy + Math.sin(a) * rows[0]);
    ctx.lineTo(g.cx + Math.cos(a) * rows[1], g.cy + Math.sin(a) * rows[1]);
  }
  ctx.strokeStyle = lipidTail(c);
  ctx.lineWidth = 2;
  ctx.stroke();
  // a dark seam between the two rows, so the wall reads as two rows of heads
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, (rows[0] + rows[1]) / 2, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(darken(c.s2, 0.62), 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  // heads
  const hr = 5.2 * g.s;
  for (const r of rows) {
    const n = Math.max(18, Math.round((2 * Math.PI * r) / (13 * g.s)));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.02;
      const hx = g.cx + Math.cos(a) * r;
      const hy = g.cy + Math.sin(a) * r;
      if (o.holes && o.holes.includes(a)) continue;
      ctx.beginPath();
      ctx.arc(hx, hy + 1.5, hr, 0, Math.PI * 2);
      ctx.fillStyle = darken(head, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fillStyle = head;
      ctx.fill();
    }
  }
  if (o.holes) {
    for (const a of o.holes) {
      const rm = (g.rIn + g.rOut) / 2;
      ctx.beginPath();
      ctx.arc(g.cx + Math.cos(a) * rm, g.cy + Math.sin(a) * rm, 12 * g.s, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.good, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(g.cx + Math.cos(a) * rm, g.cy + Math.sin(a) * rm, 5 * g.s, 0, Math.PI * 2);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
  }
  // inside highlight
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.rIn - 2, Math.PI * 1.08, Math.PI * 1.42);
  ctx.strokeStyle = alpha(c.glass, 0.5);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * One substance. Ions keep their water shell, the protein is a wobbly
 * character with a face, and a ball overlapping the wall is drawn fainter:
 * that is the "dissolve into the oily middle" moment.
 */
export function drawBall(ctx, c, key, x, y, a = 1, o = {}) {
  const sub = SUBS[key];
  const s = o.s ?? 1;
  const r = sub.r * s;
  const col = subColor(c, key);
  const inWall = o.inWall ? 0.45 : 1;
  ctx.save();
  ctx.globalAlpha *= a * inWall;
  if (sub.shell) {
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + (o.t ?? 0) * 0.4;
      ctx.beginPath();
      ctx.arc(x + Math.cos(ang) * (r + 6.5 * s), y + Math.sin(ang) * (r + 6.5 * s), 2.7 * s, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.water, c.bgDeep, 0.2);
      ctx.fill();
    }
  }
  const wob = sub.mark === 'too big' ? 0.09 : 0;
  const path = () => (wob
    ? blob(ctx, x, y, r, r * 0.92, 7, wob, (o.t ?? 0) * 1.2)
    : (ctx.beginPath(), ctx.arc(x, y, r, 0, Math.PI * 2)));
  // cushion
  ctx.save();
  ctx.translate(0, 3 * s);
  path();
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.restore();
  // body
  path();
  ctx.fillStyle = col;
  ctx.fill();
  // highlight
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (sub.mark === 'too big' && o.face !== false) {
    const ink = darken(col, 0.75);
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * r * 0.32, y - r * 0.05, r * 0.11, r * 0.15);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.34, r * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (sub.charge && r >= 7) {
    pill(ctx, c, sub.charge, x + r * 0.78, y - r * 0.78, { bg: sub.charge === '+' ? c.s6 : c.s1, size: 14 });
  }
  ctx.restore();
  if (o.ring) {
    ctx.beginPath();
    ctx.arc(x, y, r + 7 * s, 0, Math.PI * 2);
    ctx.strokeStyle = o.ring;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

/** A hit test against a substance ball, with a forgiving radius. */
export function hitBall(p, key, x, y, s = 1, pad = 10) {
  const r = SUBS[key].r * s + pad;
  return (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) <= r * r;
}

// -- The record card -----------------------------------------------------------------

export const RECORD = { x: 400, y: 96, w: 266, h: 352, rowH: 36, top: 44 };

/**
 * The running record: one row per substance, a log-scaled rate bar, and the
 * measured result. An untested row draws no text at all, so a value only ever
 * appears once.
 * rows: [{ id, state }] with state '' (untested), 'in' or 'out'.
 */
export function drawRecord(ctx, c, rows, o = {}) {
  const R = RECORD;
  rr(ctx, R.x, R.y + 5, R.w, R.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, R.x, R.y, R.w, R.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, 'your record', R.x + 16, R.y - 14, { bg: c.accent, size: 15, align: 'left' });
  const done = rows.filter((r) => r.state).length;
  pill(ctx, c, `${done} of 8`, R.x + R.w - 16, R.y - 14, { bg: done === 8 ? c.good : c.labelMuted, size: 14, align: 'right' });

  rows.forEach((row, i) => {
    const sub = SUBS[row.id];
    const y = R.y + R.top + i * R.rowH;
    const col = subColor(c, row.id);
    if (o.running === row.id) {
      rr(ctx, R.x + 8, y - 13, R.w - 16, 28, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.22);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(R.x + 20, y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = row.state ? col : darken(col, 0.55);
    ctx.fill();
    ctx.fillStyle = row.state ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(sub.name, R.x + 34, y);
    // rate bar, on a log scale so the fast ones are not all the same length
    const bx = R.x + 34, by = y + 12, bw = 100, bh = 5;
    rr(ctx, bx, by, bw, bh, 2.5);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
    ctx.fill();
    if (row.state) {
      const f = permFrac(sub.p);
      if (f > 0) {
        rr(ctx, bx, by, Math.max(4, bw * f), bh, 2.5);
        ctx.fillStyle = col;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(bx + 4, by + bh - 1);
        ctx.lineTo(bx + 9, by + 1);
        ctx.moveTo(bx + 9, by + bh - 1);
        ctx.lineTo(bx + 4, by + 1);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      pill(ctx, c, sub.pText, R.x + R.w - 12, y, {
        bg: row.state === 'in' ? (sub.word === 'crossed' ? c.good : c.warning) : c.bad,
        size: 14, align: 'right',
      });
    }
  });
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('rate in cm/s', R.x + 34, R.y + R.h - 20);
}

// -- Cross-section -------------------------------------------------------------------

export function sectionGeo(cx = 340, yTop = 196) {
  return { cx, n: 17, gap: 26, hr: 9, yTop, yBot: yTop + 108, mid: yTop + 54, w: 17 * 26 };
}

/** The wall in cross-section: two rows of heads, tails meeting in the middle. */
export function drawSection(ctx, c, g, o = {}) {
  const head = lipidHead(c);
  const x0 = g.cx - g.w / 2;
  // the oily middle band
  if (o.highlight) {
    rr(ctx, x0 - 14, g.mid - 20, g.w + 28, 40, 14);
    ctx.fillStyle = mix(c.s2, c.bgDeep, 0.28);
    ctx.fill();
    ctx.strokeStyle = c.s2;
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    rr(ctx, x0 - 8, g.mid - 10, g.w + 16, 20, 9);
    ctx.fillStyle = mix(c.s2, c.bgDeep, 0.78);
    ctx.fill();
  }
  // tails, one path
  ctx.beginPath();
  for (const yh of [g.yTop, g.yBot]) {
    const dir = yh < g.mid ? 1 : -1;
    const span = (g.mid - yh) * dir;
    for (let i = 0; i < g.n; i++) {
      const hx = g.cx + (i - (g.n - 1) / 2) * g.gap;
      for (const dx of [-4.5, 4.5]) {
        ctx.moveTo(hx + dx, yh + dir * (g.hr - 1));
        ctx.quadraticCurveTo(hx + dx * 2.2, yh + dir * span * 0.45, hx + dx * 1.4, yh + dir * span * 0.86);
      }
    }
  }
  ctx.strokeStyle = lipidTail(c);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  // heads
  for (const yh of [g.yTop, g.yBot]) {
    for (let i = 0; i < g.n; i++) {
      const hx = g.cx + (i - (g.n - 1) / 2) * g.gap;
      ctx.beginPath();
      ctx.arc(hx, yh + 3, g.hr, 0, Math.PI * 2);
      ctx.fillStyle = darken(head, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, yh, g.hr, 0, Math.PI * 2);
      ctx.fillStyle = head;
      ctx.fill();
      ellipse(ctx, hx - 3, yh - 3.4, 3.4, 2, -0.5);
      ctx.fillStyle = lighten(head, 0.5);
      ctx.fill();
    }
  }
}

/**
 * Where a ball is part-way through the cross-section, u in 0..1.
 * o: { xOff, yEnd } for the two balls of beat 0 and the three of beat 4.
 */
export function sectionPos(g, sub, u, o = {}) {
  const yStart = g.yTop - 92;
  const yEnd = o.yEnd ?? g.yBot + 78;
  const xBase = g.cx + (o.xOff ?? 40);
  let y, a = 1;
  if (sub.fits) {
    if (u < 0.34) y = yStart + (g.yTop - 18 - yStart) * ease(u / 0.34);
    else if (u < 0.66) {
      const k = ease((u - 0.34) / 0.32);
      y = (g.yTop - 18) + (g.mid - (g.yTop - 18)) * k;
      a = 1 - 0.55 * k;
    } else {
      const k = ease((u - 0.66) / 0.34);
      y = g.mid + (yEnd - g.mid) * k;
      a = 0.45 + 0.55 * k;
    }
  } else {
    const yHit = g.yTop - sub.r - 7;
    const back = o.back ?? 1;
    if (u < 0.5) y = yStart + (yHit - yStart) * ease(u / 0.5);
    else {
      const k = (u - 0.5) / 0.5;
      y = yHit - ease(k) * 62 * back;
      a = 1 - 0.3 * k;
    }
  }
  return { x: xBase + Math.sin(u * 5.2) * 15, y, a };
}

// -- Ions for the leaky what-if --------------------------------------------------------

export const ION_MAX = 145;      // mmol/L, the largest of the six numbers
export const IONS = {
  sodium: { tag: 'Na+', col: 's6', charge: '+', inside: 10, outside: 145, ang: -74 },
  potassium: { tag: 'K+', col: 's5', charge: '+', inside: 140, outside: 4, ang: -122 },
  chloride: { tag: 'Cl-', col: 's3', charge: '-', inside: 10, outside: 120, ang: -166 },
};

/** One level as a column of dots: n filled out of `total` slots. */
export function drawLevel(ctx, c, x, y, level, col) {
  const total = 12, pitch = 9;
  for (let i = 0; i < total; i++) {
    const dx = x + (i - (total - 1) / 2) * pitch;
    if (i < level) {
      ctx.beginPath();
      ctx.arc(dx, y + 1.5, 3.9, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dx, y, 3.9, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(dx, y, 3.4, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

export function levelDots(level) {
  return Math.max(0, Math.min(12, Math.round((level / ION_MAX) * 12)));
}

/** One ion of the leaky what-if: a disc with its sign badge, water shell and all. */
export function drawIon(ctx, c, key, x, y, o = {}) {
  const ion = IONS[key];
  const r = 9 * (o.s ?? 1);
  const col = c[ion.col];
  ctx.save();
  ctx.globalAlpha *= o.a ?? 1;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + (o.t ?? 0) * 0.3;
    ctx.beginPath();
    ctx.arc(x + Math.cos(ang) * (r + 5), y + Math.sin(ang) * (r + 5), 2.4, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.water, c.bgDeep, 0.2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.badge) pill(ctx, c, ion.charge, x + r * 0.85, y - r * 0.85, { bg: c.label, size: 14 });
  ctx.restore();
}

/** A nerve: a stubby axon, lit while the wall holds a charge across it. */
export function drawNerve(ctx, c, x0, x1, y, lit, t) {
  const h = 22;
  rr(ctx, x0, y - h / 2 + 4, x1 - x0, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x0, y - h / 2, x1 - x0, h, 11);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (lit > 0.02) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y - h / 2, (x1 - x0) * lit, h);
    ctx.clip();
    rr(ctx, x0, y - h / 2, x1 - x0, h, 11);
    ctx.fillStyle = mix(c.warning, c.bgDeep, 0.12);
    ctx.fill();
    ctx.restore();
    const u = (t * 0.45) % 1;
    sparkle(ctx, x0 + 14 + (x1 - x0 - 28) * u, y, 9, c.bgDeep);
  }
}
