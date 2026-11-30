/**
 * PartnershipKit - the shared model and the shared art for L08-07-02 "Who
 * pays?": eight pairs of partners, the four measurements taken on each one
 * (each partner with the other, and each partner alone), the class a pair's
 * numbers fall into, the two tiny characters for every partner that appears,
 * the malaria cycle in a red blood cell, and the small pieces of furniture the
 * three scenes share.
 *
 * The numbers are an index, 0 to 100, not a real published measurement: the
 * shape of each pair (both up, one up and one flat, one up and one down) is
 * the lesson. FLAT is the width of the "no change" band around zero.
 *
 * Colours come from StoryKit's closed palette only. Not a scene: no class
 * export here except the helper classes the scenes drive.
 */
import {
  rr, pill, ellipse, blob, alpha, mix, lighten, darken,
  drawCard, drawMicrobe, mulberry32,
} from '../shared/StoryKit.js';

/** A change smaller than this many index points is no change at all. */
export const FLAT = 4;

/**
 * Eight pairs. `tag` is the short name used on the sort chip; `a` and `b` are
 * the two partners' names; `ka`/`kb` pick the character; the four numbers are
 * [with the other, alone] for each partner, in that order.
 */
export const PAIRS = [
  { id: 'moong', short: 'moong', tag: 'moong + bacteria', a: 'moong', b: 'root bacteria', ka: 'plant', kb: 'bacteria',
    withA: 88, aloneA: 39, withB: 84, aloneB: 14, yesterday: true },
  { id: 'koel', short: 'koel', tag: 'koel + crow', a: 'koel chick', b: 'crow', ka: 'chick', kb: 'crow',
    withA: 96, aloneA: 2, withB: 14, aloneB: 86 },
  { id: 'remora', short: 'remora', tag: 'remora + shark', a: 'remora', b: 'shark', ka: 'remora', kb: 'shark',
    withA: 92, aloneA: 24, withB: 100, aloneB: 100 },
  { id: 'skin', short: 'skin', tag: 'skin bugs + you', a: 'skin bacteria', b: 'you', ka: 'bacterium', kb: 'kid',
    withA: 90, aloneA: 6, withB: 100, aloneB: 100 },
  { id: 'malaria', short: 'malaria', tag: 'parasite + you', a: 'malaria parasite', b: 'you', ka: 'parasite', kb: 'kid',
    withA: 95, aloneA: 0, withB: 82, aloneB: 100 },
  { id: 'tapeworm', short: 'tapeworm', tag: 'tapeworm + dog', a: 'tapeworm', b: 'dog', ka: 'worm', kb: 'dog',
    withA: 94, aloneA: 0, withB: 90, aloneB: 100 },
  { id: 'orchid', short: 'orchid', tag: 'orchid + tree', a: 'orchid', b: 'tree', ka: 'orchid', kb: 'tree',
    withA: 86, aloneA: 20, withB: 100, aloneB: 100 },
  { id: 'mistletoe', short: 'mistletoe', tag: 'mistletoe + tree', a: 'mistletoe', b: 'tree', ka: 'mistletoe', kb: 'tree',
    withA: 93, aloneA: 4, withB: 84, aloneB: 100 },
];

export const pairById = (id) => PAIRS.find((p) => p.id === id) || PAIRS[0];

/** The two changes a pair's four numbers give: [a's change, b's change]. */
export function deltas(p) {
  return [p.withA - p.aloneA, p.withB - p.aloneB];
}

/** The group a pair's own numbers put it in. Measured, never assumed. */
export function groupOf(p) {
  const [da, db] = deltas(p);
  const up = (v) => v >= FLAT, down = (v) => v <= -FLAT;
  if (up(da) && up(db)) return 'mutual';
  if ((up(da) && down(db)) || (up(db) && down(da))) return 'parasite';
  return 'commensal';
}

/** The three groups, in the order the lesson gives them, with their pattern words. */
export const BINS = [
  { key: 'mutual', word: 'both gain', name: 'mutualism', col: 's3', tag: 'yesterday' },
  { key: 'commensal', word: 'one gains', name: 'commensalism', col: 's1' },
  { key: 'parasite', word: 'one pays', name: 'parasitism', col: 's6' },
];
export const binByKey = (k) => BINS.find((b) => b.key === k) || BINS[0];
export const pairsIn = (k) => PAIRS.filter((p) => groupOf(p) === k);

// -- Small furniture -----------------------------------------------------------------------------

/** A panel card with an optional header chip and a focus ring. */
export function panelCard(ctx, c, x, y, w, h, name, col, o = {}) {
  drawCard(ctx, c, x, y, w, h);
  if (o.focus) {
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 13);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (name) pill(ctx, c, name, x + w / 2, y + 20, { bg: col, size: 15 });
  return { x, y, w, h };
}

/** The fill for a chip that is off: a state the learner has not reached yet. */
export function chipOff(c) { return mix(c.bgSurface, c.labelMuted, 0.75); }
/** The fill for a chip that is on but not the accent: a tint of its own colour. */
export function chipTint(c, col) { return mix(c.bgSurface, col, 0.8); }

/** A tick or a cross in a disc: right or wrong, at 11 px. */
export function mark(ctx, c, x, y, ok, r = 11) {
  const col = ok ? c.good : c.bad;
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.save();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.42, y + r * 0.02);
    ctx.lineTo(x - r * 0.1, y + r * 0.34);
    ctx.lineTo(x + r * 0.46, y - r * 0.34);
  } else {
    ctx.moveTo(x - r * 0.34, y - r * 0.34); ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.moveTo(x + r * 0.34, y - r * 0.34); ctx.lineTo(x - r * 0.34, y + r * 0.34);
  }
  ctx.stroke();
  ctx.restore();
}

/** A measurement bar: a track with a cushion and a fill that grows to `frac`. */
export function drawBar(ctx, c, x, y, w, h, frac, col) {
  const track = mix(c.bgDeep, c.labelMuted, 0.3);
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(track, 0.45); ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = track; ctx.fill();
  const f = Math.max(0, Math.min(1, frac));
  if (f > 0.001) {
    const fw = Math.max(h, w * f);
    rr(ctx, x + 2, y + 2, fw - 4, h - 4, (h - 4) / 2);
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
    rr(ctx, x + 2, y + 1, fw - 4, h - 4, (h - 4) / 2);
    ctx.fillStyle = col; ctx.fill();
  }
}

/** "+49", "-72" or "0": the change one partner makes with the other. */
export function deltaText(d) {
  return d > 0 ? `\u2191 ${d}` : d < 0 ? `\u2193 ${-d}` : '0';
}
export function deltaCol(c, d) {
  return d > 0 ? c.good : d < 0 ? c.bad : mix(c.bgSurface, c.labelMuted, 0.7);
}
/** A delta as a chip: arrow, number, and the colour that says gain / pay / nothing. */
export function deltaChip(ctx, c, d, x, y, o = {}) {
  return pill(ctx, c, deltaText(d), x, y, { bg: deltaCol(c, d), size: o.size ?? 15, ...o });
}

// -- Characters -----------------------------------------------------------------------------------
// Every partner is a flat fill with one darker cushion underneath and one
// lighter gleam, drawn at the origin, so it reads at any size.

/** The cushion: the same path again, 4 px lower and darker. */
function cush(ctx, col, path, dy = 4) {
  ctx.save();
  ctx.translate(0, dy);
  path();
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.restore();
  path();
  ctx.fillStyle = col;
  ctx.fill();
}

function gleam(ctx, col, x, y, rx, ry, rot = -0.5) {
  ellipse(ctx, x, y, rx, ry, rot);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

/**
 * A face at (x, y) with eyes of radius r, in the body's own colours.
 * mood: 'happy' | 'sad' | 'worried' | 'shock' | 'flat' | 'strain'.
 */
export function face(ctx, c, col, x, y, r, o = {}) {
  const mood = o.mood ?? 'happy';
  const t = o.t ?? 0;
  const eyeW = mood === 'shock' ? r * 0.26 : r * 0.19;
  const eyeH = mood === 'shock' ? r * 0.3 : r * 0.24;
  const squint = mood === 'strain' ? 0.35 : 1;
  if (mood === 'strain') {
    ctx.save();
    ctx.strokeStyle = darken(col, 0.78);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.34 - r * 0.12, y - r * 0.1);
      ctx.lineTo(x + s * r * 0.34 + r * 0.12, y + r * 0.1);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.34, y, eyeW, eyeH * squint);
      ctx.fillStyle = lighten(col, 0.92);
      ctx.fill();
      ellipse(ctx, x + s * r * 0.34 + eyeW * 0.22, y + eyeH * 0.16, eyeW * 0.55, eyeH * 0.6);
      ctx.fillStyle = darken(col, 0.82);
      ctx.fill();
      ellipse(ctx, x + s * r * 0.34 + eyeW * 0.55, y - eyeH * 0.4, eyeW * 0.22, eyeH * 0.22);
      ctx.fillStyle = c.label;
      ctx.fill();
    }
  }
  // mouth
  ctx.save();
  ctx.strokeStyle = darken(col, 0.75);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const my = y + r * 0.46;
  if (mood === 'happy') ctx.arc(x, my - r * 0.14, r * 0.26, 0.16 * Math.PI, 0.84 * Math.PI);
  else if (mood === 'sad' || mood === 'worried') ctx.arc(x, my + r * 0.2, r * 0.26, 1.16 * Math.PI, 1.84 * Math.PI);
  else if (mood === 'shock') ctx.arc(x, my - r * 0.04, r * 0.2, 0, Math.PI * 2);
  else if (mood === 'strain') ctx.arc(x, my - r * 0.1, r * 0.2, 0.1 * Math.PI, 0.9 * Math.PI);
  else { ctx.moveTo(x - r * 0.22, my); ctx.lineTo(x + r * 0.22, my); }
  ctx.stroke();
  ctx.restore();
  // brows: worry and shock both need them
  if (mood === 'worried' || mood === 'shock' || mood === 'sad') {
    ctx.save();
    ctx.strokeStyle = darken(col, 0.72);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.5, y - r * (mood === 'shock' ? 0.5 : 0.34));
      ctx.lineTo(x + s * r * 0.2, y - r * 0.62);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (mood !== 'strain') {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.66, y + r * 0.24, r * 0.16, r * 0.09);
      ctx.fillStyle = alpha(lighten(col, 0.3), 0.55);
      ctx.fill();
    }
  }
  if (mood === 'shock') {
    for (let i = 0; i < 2; i++) {
      ellipse(ctx, x + (i ? 1 : -1) * r * 0.95, y - r * 0.5, r * 0.07, r * 0.16, 0.3);
      ctx.fillStyle = c.s7;
      ctx.fill();
    }
  }
  if (o.crown) {
    ctx.save();
    ctx.translate(x + r * 0.9, y - r * 0.9);
    ctx.rotate(Math.sin(t * 2) * 0.08);
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI * 0.5 + (i - 1) * 0.55;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
      ctx.lineTo(Math.cos(a + 0.28) * 4, Math.sin(a + 0.28) * 4);
    }
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.restore();
  }
}

/**
 * The partner characters. `kind` picks one; every one is centred on (x, y) and
 * drawn at scale s. o: { mood, t, alpha, gut }.
 */
/** A few partners are drawn smaller than the rest, so each gets its own size. */
const KIND_SCALE = { remora: 1.55, worm: 1.25, bacterium: 1.15, mosquito: 1.1, dog: 1.08, crow: 0.95 };

export function drawPartner(ctx, c, kind, x, y, s, t, o = {}) {
  const fn = KIND[kind] || KIND.bacterium;
  const k = s * (KIND_SCALE[kind] ?? 1);
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  ctx.scale(k, k);
  fn(ctx, c, o);
  ctx.restore();
}

const SKIN = (c) => mix(c.warning, c.bgSurface, 0.3);
const HAIR = (c) => darken(mix(c.bgDeep, c.stroke, 0.45), 0.3);   // readable in both themes

/** The standing child, with an optional open tummy circle the gut scene fills. */
function kid(ctx, c, o) {
  const t = o.t ?? 0;
  const skin = SKIN(c);
  const shirt = o.shirt ?? c.s4;
  const bob = Math.sin(t * 1.6) * 0.03;
  ctx.rotate(bob);
  for (const s of [-1, 1]) {
    rr(ctx, s * 6 - 4, 12, 8, 22, 3.5);
    ctx.fillStyle = darken(c.s8, 0.35); ctx.fill();
  }
  cush(ctx, shirt, () => rr(ctx, -13, -9, 26, 27, 9));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = darken(shirt, 0.2);
  ctx.beginPath();
  ctx.moveTo(-11, -4); ctx.lineTo(-19, o.reach ? -14 : 8);
  ctx.moveTo(11, -5); ctx.lineTo(o.reach ? 24 : 19, o.reach ? -22 : 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(o.reach ? 24 : 19, o.reach ? -22 : 7);
  ctx.lineTo(o.reach ? 29 : 24, o.reach ? -29 : 14);
  ctx.strokeStyle = skin;
  ctx.stroke();
  ctx.restore();
  if (o.gut != null) {
    // the open tummy: a pale disc with a dashed rim, waiting for the lodgers
    ctx.beginPath(); ctx.arc(0, 4, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(skin, 0.22); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 3.4, 9.4, 0, Math.PI * 2);
    ctx.fillStyle = lighten(skin, 0.3); ctx.fill();
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(0, 4, 11.5, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(darken(skin, 0.55), 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, -25, 16, 0, Math.PI * 2);
  ctx.fillStyle = darken(skin, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -27, 16, 0, Math.PI * 2);
  ctx.fillStyle = skin; ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -27, 16, Math.PI * 1.04, Math.PI * 1.96);
  ctx.lineTo(15, -25); ctx.lineTo(-15, -25); ctx.closePath();
  ctx.fillStyle = HAIR(c); ctx.fill();
  gleam(ctx, skin, -7, -33, 4, 2.4, -0.5);
  face(ctx, c, skin, 0, -27, 16, { mood: o.mood, t });
}

const KIND = {
  /** A child, the recurring human of the course. */
  kid,

  /** The moong: a stem, two leaves and a pod, and the pod is the one with the face. */
  plant(ctx, c, o) {
    const t = o.t ?? 0;
    const green = c.s3;
    ctx.save();
    ctx.translate(0, 22);
    ellipse(ctx, 0, 6, 27, 8);
    ctx.fillStyle = darken(c.wood, 0.45); ctx.fill();
    ellipse(ctx, 0, 2, 27, 8);
    ctx.fillStyle = darken(c.wood, 0.2); ctx.fill();
    ctx.restore();
    cush(ctx, green, () => rr(ctx, -3.5, -24, 7, 48, 3.5));
    for (const [ly, rot] of [[2, 0.55], [12, -0.5]]) {
      ctx.save();
      ctx.translate(0, ly);
      ctx.rotate(rot);
      cush(ctx, green, () => { ctx.beginPath(); ctx.ellipse(14, 0, 14, 6, 0, 0, Math.PI * 2); });
      gleam(ctx, green, 14, -2.4, 4, 1.8, -0.4);
      ctx.restore();
    }
    // the pod, hanging off the stem
    ctx.save();
    ctx.translate(11, 10);
    ctx.rotate(0.4 + 0.05 * Math.sin(t * 1.4));
    cush(ctx, c.s2, () => { ctx.beginPath(); ctx.ellipse(0, 0, 8, 12, 0, 0, Math.PI * 2); });
    gleam(ctx, c.s2, -3, -5, 2.2, 3, -0.4);
    face(ctx, c, c.s2, 0, -1, 9, { mood: o.mood, t });
    ctx.restore();
    // the bud at the top of the stem
    ctx.save();
    ctx.translate(0, -26);
    cush(ctx, lighten(green, 0.25), () => { ctx.beginPath(); ctx.ellipse(0, 0, 5, 7, 0, 0, Math.PI * 2); });
    ctx.restore();
  },

  /** Root bacteria: a rhizobium with a face, bobbing on its own little hairs. */
  bacteria(ctx, c, o) {
    const t = o.t ?? 0;
    const col = c.s3;
    ctx.save();
    ctx.translate(0, 20);
    for (let i = 0; i < 4; i++) {
      const a = -0.4 + i * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(a) * 10, 9 + i, Math.cos(a) * 15, 15);
      ctx.strokeStyle = darken(col, 0.2);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
    drawMicrobe(ctx, 0, -2, 17, col, t, { ph: 1.2 });
    face(ctx, c, col, 0, -2, 15, { mood: o.mood, t });
  },

  /** A bacterium from the skin: a small microbe on a strip of skin. */
  bacterium(ctx, c, o) {
    const t = o.t ?? 0;
    const col = c.s1;
    cush(ctx, mix(c.s4, c.bgSurface, 0.35), () => rr(ctx, -30, 14, 60, 12, 6));
    drawMicrobe(ctx, -4, 0, 12, col, t, { ph: 0.4 });
    drawMicrobe(ctx, 16, 6, 8, mix(col, c.bgSurface, 0.25), t, { ph: 2.1 });
    face(ctx, c, col, -4, 0, 11, { mood: o.mood, t });
  },

  /** The koel chick: fed by a crow it never met, and always begging. */
  chick(ctx, c, o) {
    const t = o.t ?? 0;
    const col = c.s2;
    const hop = Math.sin(t * 5) * 1.5;
    ctx.save();
    ctx.translate(0, hop);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 4, 16); ctx.lineTo(s * 5, 24);
      ctx.strokeStyle = c.s8; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.stroke();
    }
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 12, -2);
      ctx.rotate(s * (0.5 + 0.12 * Math.sin(t * 5)));
      cush(ctx, col, () => { ctx.beginPath(); ctx.ellipse(s * 6, 0, 9, 5, 0, 0, Math.PI * 2); });
      ctx.restore();
    }
    cush(ctx, col, () => { ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); });
    gleam(ctx, col, -6, -7, 5, 3, -0.5);
    // a wide open begging mouth, the size that gets a host's attention
    ctx.beginPath();
    ctx.moveTo(-5, 2); ctx.lineTo(5, 2); ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fillStyle = c.bgDeep; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4.5, 2); ctx.lineTo(4.5, 2); ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fillStyle = c.s6; ctx.fill();
    face(ctx, c, col, 0, -4, 12, { mood: o.mood ?? 'shock', t });
    ctx.restore();
  },

  /** The crow: a black bird on its nest, and the one that does the feeding. */
  crow(ctx, c, o) {
    const t = o.t ?? 0;
    const col = mix(c.bgDeep, c.stroke, 0.55);
    const nest = darken(c.wood, 0.28);
    ctx.save();
    ctx.translate(0, 16);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 30 - i, 9 - i * 1.2, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = i % 2 ? darken(nest, 0.25) : nest;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 3, 10); ctx.lineTo(s * 4, 17);
      ctx.strokeStyle = c.s8; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(-16, -2);
    ctx.rotate(0.3 + 0.1 * Math.sin(t * 2.2));
    cush(ctx, col, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-20, -4); ctx.lineTo(-4, 5); ctx.closePath(); });
    ctx.restore();
    cush(ctx, col, () => { ctx.beginPath(); ctx.ellipse(0, 0, 19, 14, 0, 0, Math.PI * 2); });
    gleam(ctx, col, -7, -6, 5, 3, -0.5);
    cush(ctx, col, () => { ctx.beginPath(); ctx.arc(-13, -10, 10, 0, Math.PI * 2); });
    ctx.beginPath();
    ctx.moveTo(-21, -10); ctx.lineTo(-33, -7); ctx.lineTo(-21, -4);
    ctx.closePath();
    ctx.fillStyle = c.s8; ctx.fill();
    face(ctx, c, col, -13, -10, 8, { mood: o.mood, t });
  },

  /** The remora: a hitchhiker with a suction disc, riding the shark. */
  remora(ctx, c, o) {
    const t = o.t ?? 0;
    const col = mix(c.labelMuted, c.bgSurface, 0.2);
    const wag = Math.sin(t * 4) * 0.16;
    ctx.save();
    ctx.rotate(wag);
    ctx.beginPath();
    ctx.moveTo(-14, 0); ctx.lineTo(-26, -8); ctx.lineTo(-22, 0); ctx.lineTo(-26, 8);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
    cush(ctx, col, () => { ctx.beginPath(); ctx.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2); });
    gleam(ctx, col, -3, -3, 6, 2.2, -0.4);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 5, 6); ctx.lineTo(s * 11, 10);
      ctx.strokeStyle = darken(col, 0.3); ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(4, -9, 7, 3.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.45); ctx.fill();
    face(ctx, c, col, 7, 0, 8, { mood: o.mood, t });
  },

  /** The shark: the same either way, which is the whole point of the pair. */
  shark(ctx, c, o) {
    const t = o.t ?? 0;
    const col = mix(c.s1, c.bgSurface, 0.42);
    const swim = Math.sin(t * 1.3);
    ctx.save();
    ctx.translate(0, swim * 1.5);
    ctx.rotate(swim * 0.03);
    ctx.beginPath();
    ctx.moveTo(-30, 0); ctx.lineTo(-46, -16); ctx.lineTo(-40, 0); ctx.lineTo(-46, 14);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -6); ctx.lineTo(2, -20); ctx.lineTo(12, -7);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.18); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, 6); ctx.lineTo(6, 18); ctx.lineTo(12, 6);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
    cush(ctx, col, () => { ctx.beginPath(); ctx.ellipse(0, 0, 32, 14, 0, 0, Math.PI * 2); });
    gleam(ctx, col, -4, -7, 13, 3.5, -0.25);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(6 - i * 5, -4); ctx.lineTo(4 - i * 5, 6);
      ctx.strokeStyle = alpha(darken(col, 0.4), 0.8); ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(14, 3); ctx.quadraticCurveTo(24, 8, 32, 2);
    ctx.strokeStyle = darken(col, 0.55); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.stroke();
    face(ctx, c, col, 20, -3, 8, { mood: o.mood, t });
    ctx.restore();
  },

  /** The malaria parasite: a ring form with a face and a wagging tail. */
  parasite(ctx, c, o) {
    const t = o.t ?? 0;
    const col = c.s5;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(10, 2);
    ctx.quadraticCurveTo(22, 4 + Math.sin(t * 6) * 4, 28, -4);
    ctx.strokeStyle = darken(col, 0.2); ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -2, 12, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35); ctx.fill();
    gleam(ctx, col, -6, -8, 3.4, 2, -0.5);
    face(ctx, c, col, 0, -2, 10, { mood: o.mood, t });
  },

  /** The tapeworm: a chain of segments, coiled in the gut it lives in. */
  worm(ctx, c, o) {
    const t = o.t ?? 0;
    const col = c.s4;
    ctx.save();
    ctx.translate(0, 14);
    rr(ctx, -34, -14, 68, 28, 14);
    ctx.fillStyle = alpha(mix(c.s4, c.bgSurface, 0.6), 0.75);
    ctx.fill();
    ctx.restore();
    for (let i = 3; i >= 0; i--) {
      const w = 13 - i * 1.6, h = 10 - i * 1.1;
      const x = -24 + i * 13, y = 4 - i * 2 + Math.sin(t * 2 + i) * 1.2;
      cush(ctx, col, () => rr(ctx, x - w / 2, y - h, w, h * 2, h * 0.8));
      gleam(ctx, col, x - w * 0.2, y - h * 0.5, w * 0.2, h * 0.4, -0.4);
    }
    face(ctx, c, col, -28, -2, 8, { mood: o.mood, t });
  },

  /** The dog: it loses weight and keeps living, which is what a parasite wants. */
  dog(ctx, c, o) {
    const t = o.t ?? 0;
    const col = c.wood;
    const wag = Math.sin(t * 5) * 0.3;
    for (const dx of [-12, 12]) {
      rr(ctx, dx - 3.5, 6, 7, 18, 3.5);
      ctx.fillStyle = darken(col, 0.35); ctx.fill();
    }
    ctx.save();
    ctx.translate(16, -6);
    ctx.rotate(wag);
    cush(ctx, col, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(16, -6, 18, -22); ctx.lineTo(10, -18); ctx.quadraticCurveTo(6, -8, -2, -6); ctx.closePath(); });
    ctx.restore();
    cush(ctx, col, () => rr(ctx, -24, -12, 48, 24, 11));
    gleam(ctx, col, -8, -6, 10, 3.4, -0.3);
    cush(ctx, col, () => { ctx.beginPath(); ctx.arc(-24, -20, 14, 0, Math.PI * 2); });
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(-24 + s * 11, -28);
      ctx.rotate(s * 0.3);
      cush(ctx, darken(col, 0.25), () => rr(ctx, -5, -4, 10, 20, 5));
      ctx.restore();
    }
    ctx.beginPath();
    ctx.ellipse(-30, -12, 7, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
    face(ctx, c, col, -25, -21, 10, { mood: o.mood, t });
  },

  /** A branch: the host, unchanged, whether or not anything rides it. */
  tree(ctx, c, o) {
    const t = o.t ?? 0;
    const bark = mix(c.wood, c.waste, 0.5);
    const leaf = c.s3;
    const sway = Math.sin(t * 1.1) * 0.02;
    ctx.save();
    ctx.rotate(sway);
    cush(ctx, bark, () => rr(ctx, -7, -10, 14, 44, 6));
    ctx.beginPath();
    ctx.moveTo(0, 4); ctx.lineTo(-18, -8);
    ctx.strokeStyle = darken(bark, 0.2); ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.stroke();
    for (const [x, y, r] of [[-12, -22, 17], [8, -28, 20], [22, -14, 15]]) {
      blob(ctx, x, y, r, r * 0.86, 6, 0.09, t * 1.4 + x);
      ctx.fillStyle = darken(leaf, 0.3); ctx.fill();
      blob(ctx, x, y - 4, r, r * 0.86, 6, 0.09, t * 1.4 + x);
      ctx.fillStyle = leaf; ctx.fill();
      gleam(ctx, leaf, x - r * 0.3, y - 4 - r * 0.35, r * 0.28, r * 0.16, -0.5);
    }
    ctx.restore();
    face(ctx, c, bark, 0, 14, 10, { mood: o.mood, t });
  },

  /** The orchid: it takes light and rain, and nothing at all from the branch. */
  orchid(ctx, c, o) {
    const t = o.t ?? 0;
    const bark = mix(c.wood, c.waste, 0.5);
    const petal = c.s4;
    ctx.save();
    ctx.rotate(Math.sin(t * 1.2) * 0.03);
    ctx.beginPath();
    ctx.moveTo(-34, 18); ctx.lineTo(34, 10);
    ctx.strokeStyle = darken(bark, 0.3); ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + t * 0.15;
      ctx.save();
      ctx.translate(-14, 4);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, -12, 7, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = darken(petal, 0.28); ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -14, 7, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = petal; ctx.fill();
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(-14, 4, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.s2; ctx.fill();
    gleam(ctx, c.s2, -16, 2, 2.2, 1.6, -0.4);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(-14 + s * 20, 2 + s * 4, 11, 5, s * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s3, 0.2); ctx.fill();
    }
    ctx.restore();
    face(ctx, c, petal, -14, 4, 7, { mood: o.mood, t });
  },

  /** Mistletoe: roots into the branch's pipes, and the branch pays for it. */
  mistletoe(ctx, c, o) {
    const t = o.t ?? 0;
    const bark = mix(c.wood, c.waste, 0.5);
    const leaf = c.s3;
    const berry = c.s6;
    ctx.save();
    ctx.rotate(Math.sin(t * 1.2) * 0.02);
    ctx.beginPath();
    ctx.moveTo(-34, 16); ctx.lineTo(34, 8);
    ctx.strokeStyle = darken(bark, 0.3); ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.stroke();
    // the haustorium: the part that reaches into the pipes
    ctx.save();
    ctx.strokeStyle = darken(leaf, 0.25);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(dx, 6);
      ctx.quadraticCurveTo(dx * 1.6, 14, dx * 1.3, 21);
      ctx.stroke();
    }
    ctx.restore();
    for (const [x, y, r, rot] of [[-16, -6, 13, 0.5], [4, -12, 12, -0.3], [20, -4, 11, 0.7]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      cush(ctx, leaf, () => { ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r * 0.55, 0, 0, Math.PI * 2); });
      ctx.restore();
    }
    for (const [x, y] of [[-8, -16], [10, -20], [2, -2]]) {
      cush(ctx, berry, () => { ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); });
      gleam(ctx, berry, x - 2, y - 2.5, 2, 1.4, -0.5);
      face(ctx, c, berry, x, y, 5, { mood: o.mood, t });
    }
    ctx.restore();
  },

  /** The mosquito: the carrier the Lens card promises. */
  mosquito(ctx, c, o) {
    const t = o.t ?? 0;
    const col = mix(c.bgDeep, c.stroke, 0.5);
    const buzz = Math.sin(t * 22) * 0.6;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 4, 6);
      ctx.rotate(s * 0.6 + buzz * 0.02);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(s * 10, 16); ctx.lineTo(s * 6, 24);
      ctx.strokeStyle = darken(col, 0.1); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 2, -4);
      ctx.rotate(s * (0.5 + buzz * 0.05));
      ctx.beginPath();
      ctx.ellipse(s * 9, -4, 12, 5, s * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.55); ctx.fill();
      ctx.strokeStyle = alpha(darken(c.glass, 0.2), 0.7); ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
    cush(ctx, col, () => { ctx.beginPath(); ctx.ellipse(0, 2, 13, 7, 0, 0, Math.PI * 2); });
    cush(ctx, col, () => { ctx.beginPath(); ctx.arc(-13, -3, 6, 0, Math.PI * 2); });
    gleam(ctx, col, -15, -5, 2.4, 1.8, -0.5);
    ctx.beginPath();
    ctx.moveTo(-19, -2); ctx.lineTo(-32, 4);
    ctx.strokeStyle = c.s8; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-13, -3, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep; ctx.fill();
  },
};

/** A red blood cell, drawn as a biconcave disc: the host's own cell, 1000x. */
export function drawRedCell(ctx, c, x, y, r, o = {}) {
  const k = o.kind ?? 'pale';
  const col = k === 'dead' ? mix(c.s6, c.bgSurface, 0.55) : c.s6;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  ctx.beginPath();
  ctx.arc(0, 5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  // the pale middle: a red cell is a disc with a dent in each face
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.28);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, Math.PI * 1.08, Math.PI * 1.52);
  ctx.strokeStyle = lighten(col, 0.55);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// -- The malaria cycle in the blood -------------------------------------------------------------------------

export const CYCLE_S = 4.4;          // one parasite cycle, on screen
export const CYCLE_LIFE = '48 h';   // the same cycle in a real body
/** Where each cell's cycle starts, so the three cells burst in waves. */
export const PHASES = [0, 1.45, 2.9];

/**
 * One red cell running the parasite's cycle. `u` is where it is in the cycle,
 * 0 to 1: the parasite arrives, takes a ring form, divides, bursts, and the
 * eight merozoites go looking for the next cell.
 */
export class ParasiteCycle {
  constructor(seed = 5) {
    this.rnd = mulberry32(seed);
    this.reset();
  }

  reset() {
    this.rnd = mulberry32(5);
    this.u = 0;
    this.motes = Array.from({ length: 8 }, (_, i) => ({
      a: (i / 8) * Math.PI * 2 + this.rnd() * 0.3,
      d: 0,
      s: 60 + this.rnd() * 70,
    }));
    this.bursts = 0;
  }

  /**
   * Fever height, 0 (none) to 1 (the top of a wave). Each cell adds a slow
   * rise while it divides, a sharp peak as it bursts, then nothing at all:
   * tertian malaria comes as discrete attacks with the patient near normal
   * between them, and the three cells burst one third of a cycle apart. The
   * whole shape is deliberately narrower than that third (0.15 of rise, 0.06
   * of fall), so the trace the three cells lay down has flat troughs to read
   * rather than one continuous swell.
   */
  static fever(u) {
    const d = ((u - 0.72 + 1.5) % 1) - 0.5;    // signed distance to the burst, in u
    if (d < -0.15 || d > 0.06) return 0;
    if (d <= 0) return 0.3 + 0.7 * Math.pow((d + 0.15) / 0.15, 2);
    return 1 - Math.pow(d / 0.06, 2);
  }

  /** u in 0..1 from a wall-clock age, for a cell whose cycle starts at `off`. */
  static at(age, off) {
    const u = ((age - off) % CYCLE_S + CYCLE_S) % CYCLE_S / CYCLE_S;
    return u;
  }

  /** The five stages of one cycle, in order, and the series colour of each. */
  static STAGES = ['entering', 'ring form', 'dividing', 'bursting', 'eight, looking'];
  static STAGE_COLS = ['s1', 's5', 's4', 's6', 's2'];
  /** Which stage a cell at u is in, 0..4. */
  static stageAt(u) {
    if (u < 0.2) return 0;
    if (u < 0.4) return 1;
    if (u < 0.68) return 2;
    if (u < 0.78) return 3;
    return 4;
  }
}

/** The fever trace: a rolling curve under the blood vessel, built from three cells. */
export function drawFeverTrace(ctx, c, x, y, w, h, age) {
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, 'fever', x + 18, y + 20, { bg: c.s6, size: 14, align: 'left' });
  pill(ctx, c, 'none', x + w - 16, y + h - 16, { bg: chipOff(c), size: 14, align: 'right' });
  pill(ctx, c, 'wave', x + w - 16, y + 40, { bg: mix(c.bgSurface, c.s6, 0.8), size: 14, align: 'right' });
  const x0 = x + 20, x1 = x + w - 70, y0 = y + h - 26, y1 = y + 40;
  // the x axis is seconds of real clock, so the three cells' cycles lay their
  // bursts one after another along it
  const SPAN = CYCLE_S * 1.35;
  const heat = (u) => {
    let f = 0;
    for (const off of PHASES) f = Math.max(f, ParasiteCycle.fever(ParasiteCycle.at(u, off)));
    return f;
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y1 - 4, x1 - x0, y0 - y1 + 8);
  ctx.clip();
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const px = x0 + (x1 - x0) * u;
    const py = y0 - (y0 - y1) * Math.min(1, heat(u * SPAN));
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.lineTo(x1, y0);
  ctx.lineTo(x0, y0);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.s6, 0.5);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const px = x0 + (x1 - x0) * u;
    const py = y0 - (y0 - y1) * Math.min(1, heat(u * SPAN));
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = c.s6;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  // the now-dot, riding the last sample
  const hNow = Math.min(1, heat(SPAN));
  ctx.beginPath();
  ctx.arc(x1, y0 - (y0 - y1) * hNow, 5, 0, Math.PI * 2);
  ctx.fillStyle = c.s6;
  ctx.fill();
}
