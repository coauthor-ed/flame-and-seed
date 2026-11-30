/**
 * KitchenPhKit - the kitchen pH bench shared by the three L03-07-01 scenes:
 * the shelf of liquids, the three indicators and the colour each one really
 * makes, a tumbler, an indicator dish, a tick or cross mark, a taste face, and
 * the cut-away panel (a hundred water molecules with a few hydrogen ions loose
 * among them). Not a scene: no class export. Colours from StoryKit only.
 *
 * The H+ and OH- counts come in two. hp / oh is how many balls the cut-away
 * DRAWS, a picture and nothing more: the free ions in a real glass are far too
 * few to appear one for one among a hundred water molecules. perM is the real
 * number, free H+ (or OH-) per MILLION water molecules, read off the pH ranges
 * the generation log records: [ion] in mol/L, and 55.5 M of water, so a count per
 * million is [ion] x 18018. Vinegar at pH 2.8 (Ajji's meter in L03-07-02) gives 28; chuna water at pH 11.5
 * gives 58; cold tea at pH 4.5 gives 0.57, which is under one in a million. The
 * Lens card says the balls are drawn for you: read perM, not the picture.
 */
import { alpha, mix, lighten, darken, blob, rr, ellipse, stadium, mulberry32, W } from '../shared/StoryKit.js';

// -- The palette tables ---------------------------------------------------------

/** The three indicators and the colour each one really makes. */
export const INDICATORS = [
  {
    key: 'turmeric', name: 'turmeric', dish: 'wood', plain: 'yellow',
    out: { acid: ['wood', 'yellow'], base: ['s6', 'red'], none: ['wood', 'nothing'] },
  },
  {
    key: 'hibiscus', name: 'hibiscus', dish: 's5', plain: 'purple',
    out: { acid: ['meat', 'pink'], base: ['mold', 'green'], none: ['s5', 'nothing'] },
  },
  {
    key: 'cabbage', name: 'cabbage', dishMix: ['s4', 's5', 0.55], plain: 'purple',
    out: { acid: ['s6', 'red'], base: ['s7', 'blue-green'], none: ['s5', 'nothing'] },
    // Cabbage is the one indicator that walks the whole ladder, so it is keyed
    // by pH rather than by group: the three bases span pH 8.3 to 12 and cannot
    // share one colour. Turmeric and hibiscus genuinely hold theirs across that
    // range, so they stay keyed by group.
    byPH: (ph) => CABBAGE_PH.find(([hi]) => ph < hi)?.[1] ?? CABBAGE_PH[CABBAGE_PH.length - 1][1],
  },
];
export const IND = Object.fromEntries(INDICATORS.map((i) => [i.key, i]));

/** Red cabbage, upper pH bound first: red, pink, violet, blue, blue-green, green, yellow-green. */
const CABBAGE_PH = [
  [3.6, ['s6', 'red']],
  [4.8, ['s4', 'pink']],
  [6.5, ['s5', 'violet']],
  [9.0, ['s1', 'blue']],
  [10.5, ['s7', 'blue-green']],
  [11.5, ['s3', 'green']],
  [Infinity, ['s2', 'yellow-green']],
];

/** The pH a colour group stands for when a scene draws the group, not a liquid. */
export const GROUP_PH = { acid: 3, base: 9, none: 7 };

/**
 * The nine liquids on the shelf, plus the sweet mango juice Kabir's rule dies
 * on (shelf: false, so the observe scene still has exactly nine).
 * group: which of the three colour groups it falls in. ph: the real pH, which
 * is what cabbage's colour is read from. call: what the tongue concludes by
 * Kabir's rule ("sharp is acid, soapy is base"), and the thing the board's
 * taste column prints. hp / oh: how many balls the cut-away DRAWS. perM: the
 * real count of free H+ (or OH-) in a million water molecules.
 */
export const LIQUIDS = [
  { key: 'nimbu', name: 'nimbu pani', short: 'nimbu', tasteShort: 'sharp', group: 'acid', ph: 3.0, tint: ['wood', 'bgSurface', 0.28], hp: 2, oh: 0, perM: 18, taste: 'sharp', face: 'sour', call: 'acid', shelf: true },
  { key: 'vinegar', name: 'vinegar', short: 'vinegar', tasteShort: 'sharp', group: 'acid', ph: 2.8, tint: ['s2', 'bgSurface', 0.3], hp: 3, oh: 0, perM: 28, taste: 'sharp', face: 'sour', call: 'acid', shelf: true },
  { key: 'dahi', name: 'dahi', short: 'dahi', tasteShort: 'sour', group: 'acid', ph: 4.1, tint: ['label', 'bgSurface', 0.45], hp: 1, oh: 0, perM: 1.4, taste: 'sour', face: 'sour', call: 'acid', shelf: true },
  { key: 'tea', name: 'cold tea', short: 'tea', tasteShort: 'faint', group: 'acid', ph: 4.5, tint: ['wood', 'waste', 0.22], hp: 1, oh: 0, perM: 0.57, taste: 'barely sharp', face: 'flat', call: 'nothing', shelf: true },
  { key: 'soap', name: 'soap water', short: 'soap', tasteShort: 'soapy', group: 'base', ph: 9.5, tint: ['s7', 'bgSurface', 0.35], hp: 0, oh: 2, perM: 0.57, taste: 'soapy', face: 'smiley', call: 'base', shelf: true },
  { key: 'chuna', name: 'chuna water', short: 'chuna', tasteShort: 'bitter', group: 'base', ph: 11.5, tint: ['s3', 'bgSurface', 0.42], hp: 0, oh: 6, perM: 58, taste: 'bitter', face: 'grim', call: 'nothing', shelf: true },
  { key: 'soda', name: 'baking soda', short: 'soda', tasteShort: 'salty', group: 'base', ph: 8.3, tint: ['s1', 'bgSurface', 0.45], hp: 0, oh: 1, perM: 0.036, taste: 'salty-bitter', face: 'grim', call: 'nothing', shelf: true },
  { key: 'milk', name: 'milk', short: 'milk', tasteShort: 'bland', group: 'none', ph: 6.6, tint: ['label', 'bgSurface', 0.5], hp: 0, oh: 0, perM: 0, taste: 'bland', face: 'flat', call: 'none', shelf: true },
  { key: 'tap', name: 'tap water', short: 'tap', tasteShort: 'plain', group: 'none', ph: 7.0, tint: ['glass', 'bgSurface', 0.5], hp: 0, oh: 0, perM: 0, taste: 'nothing', face: 'flat', call: 'none', shelf: true },
  { key: 'mango', name: 'mango juice', short: 'juice', tasteShort: 'sweet', group: 'acid', ph: 3.8, tint: ['s8', 'bgSurface', 0.3], hp: 1, oh: 0, perM: 2.9, taste: 'sweet', face: 'smiley', call: 'nothing', shelf: false },
];

export const LQ = Object.fromEntries(LIQUIDS.map((l) => [l.key, l]));
export const SHELF = LIQUIDS.filter((l) => l.shelf);
export const GROUP_KEYS = ['acid', 'base', 'none'];
/** The six glasses Kabir's rule is tested on, in the slide's order. */
export const KABIR_SET = ['nimbu', 'soap', 'dahi', 'tea', 'soda', 'mango'];
/** The acid names the slide gives (beat 2) and the base names (beat 3). */
export const ACID_NAMES = ['citric', 'acetic', 'lactic'];
export const BASE_NAMES = ['soap', 'chuna', 'baking soda'];

/** The liquid's own colour, from two palette keys and a mix fraction. */
export function liquidCol(c, liq) {
  return mix(c[liq.tint[0]], c[liq.tint[1]], liq.tint[2]);
}
/** The colour a dish of this indicator is before it is used. */
export function dishCol(c, ind) {
  return ind.dishMix ? mix(c[ind.dishMix[0]], c[ind.dishMix[1]], ind.dishMix[2]) : c[ind.dish];
}
/** The result colour for one indicator, plus the word for it. ref: a group name or a liquid. */
export function outcome(c, indKey, ref) {
  const ind = IND[indKey];
  const group = typeof ref === 'string' ? ref : ref.group;
  const o = group === 'none' || !ind.byPH
    ? ind.out[group]
    : ind.byPH(typeof ref === 'string' ? GROUP_PH[ref] : ref.ph);
  return { col: c[o[0]], word: o[1] };
}
/** The three words that name a group, in indicator order. */
export function groupWords(group) {
  return INDICATORS.map((i) => i.out[group][1]).join(', ');
}
/** How many loose ions the cut-away DRAWS for this liquid (a picture, not a count). */
export function ionCount(liq) {
  return liq.group === 'base' ? liq.oh : liq.hp;
}
/** The real number of free H+ (or OH-) in a million water molecules, as a word. */
export function ionLabel(liq) {
  if (!(liq.perM > 0)) return 'none';
  return liq.perM >= 1 ? String(Math.round(liq.perM)) : 'under 1';
}
/** Kabir's rule breaks on this liquid exactly where the tongue and the test disagree. */
export function breaksRule(liq) {
  return liq.call !== liq.group;
}

// -- Marks, faces, furniture ----------------------------------------------------

/** A tick or a cross, drawn as strokes on a disc (the course font has no glyph). */
export function mark(ctx, c, x, y, ok, r = 11) {
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(ok ? c.good : c.bad, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - 4.5, y + 0.5);
    ctx.lineTo(x - 1.2, y + 4);
    ctx.lineTo(x + 5, y - 3.5);
  } else {
    ctx.moveTo(x - 3.6, y - 3.6);
    ctx.lineTo(x + 3.6, y + 3.6);
    ctx.moveTo(x + 3.6, y - 3.6);
    ctx.lineTo(x - 3.6, y + 3.6);
  }
  ctx.stroke();
}

const FACE_COL = { sour: 'warning', smiley: 'good', grim: 'labelMuted', flat: 's5' };

/** A little face for what a liquid tastes like. face: sour | smiley | grim | flat. */
export function drawTasteFace(ctx, c, x, y, r, face, t = 0) {
  const col = c[FACE_COL[face] || 'labelMuted'];
  ctx.beginPath();
  ctx.arc(x, y + r * 0.16, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.38, y - r * 0.42, r * 0.26, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  const ey = y - r * 0.08;
  if (face === 'smiley' || face === 'flat') {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.32, ey, r * 0.15, r * 0.19);
      ctx.fillStyle = darken(col, 0.75);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.44, ey - r * 0.12);
      ctx.lineTo(x + s * r * 0.2, ey + r * 0.08);
      ctx.stroke();
    }
  }
  const my = y + r * 0.36;
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (face === 'smiley') ctx.arc(x, my - r * 0.2, r * 0.34, 0.2 * Math.PI, 0.8 * Math.PI);
  else if (face === 'sour') {
    ctx.moveTo(x - r * 0.3, my);
    ctx.quadraticCurveTo(x - r * 0.15, my - r * 0.22, x, my);
    ctx.quadraticCurveTo(x + r * 0.15, my + r * 0.22, x + r * 0.3, my);
  } else if (face === 'grim') {
    ctx.moveTo(x - r * 0.3, my - r * 0.12);
    ctx.lineTo(x + r * 0.3, my - r * 0.12);
  } else {
    ctx.moveTo(x - r * 0.18, my);
    ctx.lineTo(x + r * 0.18, my);
  }
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.62, y + r * 0.3, r * 0.16, r * 0.1);
    ctx.fillStyle = alpha(lighten(col, 0.4), 0.45);
    ctx.fill();
  }
  return t;
}

/**
 * A small colour dot. A liquid's own tint is too dark to carry the chip's dark
 * ink in the dark theme, so the name sits on a neutral chip and the colour rides
 * beside it as a dot.
 */
export function drawDot(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + 1.6, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
}

/** A shallow dish of indicator solution, rim resting on y. */
export function drawDish(ctx, c, x, y, w, col) {
  const d = 16;
  stadium(ctx, x - w / 2, y - d + 4, w, d);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  stadium(ctx, x - w / 2, y - d, w, d);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.25);
  ctx.fill();
  ellipse(ctx, x, y - d + 6, w / 2 - 6, 5);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - w * 0.12, y - d + 5, w * 0.16, 1.8);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
}

/**
 * A tumbler of liquid. Bottom rim at (x, y), w wide and h tall; the liquid
 * colour is passed in, so a scene can blend it while a drop goes in.
 */
export function drawGlass(ctx, c, x, y, w, h, col, o = {}) {
  const g = mix(c.glass, c.bgSurface, 0.22);
  const x0 = x - w / 2, rx = w / 2;
  const body = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x0, y + dy - h);
    ctx.bezierCurveTo(x0 + 1, y + dy - h * 0.45, x0 + 3, y + dy - 8, x0 + 9, y + dy - 1);
    ctx.quadraticCurveTo(x0 + w / 2, y + dy + 6, x0 + w - 9, y + dy - 1);
    ctx.bezierCurveTo(x0 + w - 3, y + dy - 8, x0 + w - 1, y + dy - h * 0.45, x0 + w, y + dy - h);
    ctx.closePath();
  };
  body(4);
  ctx.fillStyle = darken(g, 0.45);
  ctx.fill();
  body(0);
  ctx.fillStyle = g;
  ctx.fill();
  const fh = h * (o.fill ?? 0.6);
  ctx.beginPath();
  ctx.moveTo(x0 + 2, y - fh);
  ctx.lineTo(x0 + w - 2, y - fh);
  ctx.lineTo(x0 + w - 3, y - 7);
  ctx.quadraticCurveTo(x0 + w - 3, y - 1, x0 + w - 12, y - 1);
  ctx.lineTo(x0 + 12, y - 1);
  ctx.quadraticCurveTo(x0 + 3, y - 1, x0 + 3, y - 7);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x, y - fh, (w - 8) / 2, 4.2);
  ctx.fillStyle = lighten(col, 0.32);
  ctx.fill();
  ellipse(ctx, x, y - h, rx, 5.5);
  ctx.fillStyle = darken(g, 0.3);
  ctx.fill();
  ellipse(ctx, x, y - h + 1.4, rx - 2.5, 4.2);
  ctx.fillStyle = mix(c.bgDeep, g, 0.35);
  ctx.fill();
  rr(ctx, x0 + 8, y - h + 13, 4, h - 28, 2);
  ctx.fillStyle = alpha(lighten(g, 0.85), 0.55);
  ctx.fill();
  return { x0, y0: y - h, w, h, cx: x, cy: y };
}

/** A glass dropper hovering over a tumbler, tilted, with a drop on the tip. */
export function drawDropper(ctx, c, x, yTip, ang, col) {
  ctx.save();
  ctx.translate(x, yTip);
  ctx.rotate(ang);
  const L = 78, rod = mix(c.glass, c.bgSurface, 0.2);
  rr(ctx, -4, -L, 8, L - 6, 4);
  ctx.fillStyle = darken(rod, 0.35);
  ctx.fill();
  rr(ctx, -4, -L, 8, L - 6, 4);
  ctx.fillStyle = rod;
  ctx.fill();
  rr(ctx, -1.5, -L + 6, 2.5, L - 26, 1.5);
  ctx.fillStyle = alpha(lighten(rod, 0.8), 0.75);
  ctx.fill();
  rr(ctx, -6, -L - 19, 12, 24, 6);
  ctx.fillStyle = darken(col, 0.28);
  ctx.fill();
  rr(ctx, -6, -L - 19, 12, 24, 6);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-1.3, -1.3, 1.7, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.restore();
}

/** The wooden counter the whole bench stands on. */
export function drawCounter(ctx, c, y) {
  const wood = mix(c.wood, c.bgSurface, 0.4);
  rr(ctx, 0, y, W, 30, 6);
  ctx.fillStyle = darken(wood, 0.45);
  ctx.fill();
  rr(ctx, 0, y, W, 20, 6);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, y + 4);
  ctx.lineTo(W - 8, y + 4);
  ctx.strokeStyle = lighten(wood, 0.32);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, 0, y + 20, W, 10, 4);
  ctx.fillStyle = darken(wood, 0.6);
  ctx.fill();
}

// -- The cut-away panel ----------------------------------------------------------

/** A hundred water molecules laid out on a jittered grid inside box. */
export const PANEL = { cols: 12, rows: 9, n: 100 };
/** The strip of loose ions under the hundred waters. */
export const CUT_LANE = 26;

export function panelSlots(seed, box) {
  const rnd = mulberry32(seed);
  const gap = Math.min(24, (box.w - 10) / (PANEL.cols - 1), (box.h - 10) / (PANEL.rows - 1));
  const gw = (PANEL.cols - 1) * gap, gh = (PANEL.rows - 1) * gap;
  const x0 = box.x + box.w / 2 - gw / 2, y0 = box.y + box.h / 2 - gh / 2;
  const total = PANEL.cols * PANEL.rows;
  const out = [];
  for (let i = 0; i < PANEL.n; i++) {
    const k = Math.floor((i * total) / PANEL.n);
    out.push({
      x: x0 + (k % PANEL.cols) * gap + (rnd() - 0.5) * 2.2,
      y: y0 + ((k / PANEL.cols) | 0) * gap + (rnd() - 0.5) * 2.2,
    });
  }
  return out;
}

/** A water molecule at s = 1 is about 14 px wide. missing: it has lost an H. */
export function drawWaterMol(ctx, c, x, y, s = 1, missing = false, tint = null) {
  const o = tint || mix(c.labelMuted, c.bgDeep, 0.12);
  const h = mix(c.label, c.bgDeep, 0.2);
  ctx.beginPath();
  ctx.arc(x, y + 2.2 * s, 3.2 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(o, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 3.2 * s, 0, Math.PI * 2);
  ctx.fillStyle = o;
  ctx.fill();
  ellipse(ctx, x - 1.2 * s, y - 1.2 * s, 1.5 * s, 0.9 * s, -0.6);
  ctx.fillStyle = lighten(o, 0.45);
  ctx.fill();
  const hs = missing ? [[-5.4, 3.4]] : [[-5.4, 3.4], [5.4, -3.4]];
  for (const [dx, dy] of hs) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, 1.9 * s, 0, Math.PI * 2);
    ctx.fillStyle = h;
    ctx.fill();
  }
}

/** A loose hydrogen ion: the small bright ball the Lens is not drawing. */
export function drawHBall(ctx, c, x, y, r, col) {
  const k = col || c.s1;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.75, 0, Math.PI * 2);
  ctx.fillStyle = alpha(k, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + r * 0.18, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(k, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = k;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = lighten(k, 0.75);
  ctx.fill();
}

/**
 * The cut-away panel: a hundred water molecules in a well, and the loose ions in
 * a lane of their own below them. They are kept out of the water grid on purpose:
 * among a hundred real waters you would catch none, so drawing them among the
 * waters would assert a ratio that is not there. The count under the panel is the
 * real one. reveal 0..1 lets a scene bring the ions in one at a time.
 * o: { count, reveal, kind: 'H' | 'OH' | 'none' }
 */
export function drawCutaway(ctx, c, box, liq, o = {}) {
  const well = mix(c.bgSurface, c.bgDeep, 0.45);
  rr(ctx, box.x, box.y, box.w, box.h, 9);
  ctx.fillStyle = well;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  let seed = 11;
  for (let i = 0; i < liq.key.length; i++) seed += liq.key.charCodeAt(i);
  const grid = { x: box.x, y: box.y, w: box.w, h: box.h - CUT_LANE };
  for (const s of panelSlots(seed, grid)) drawWaterMol(ctx, c, s.x, s.y, 1);
  const kind = o.kind ?? (liq.group === 'base' ? 'OH' : 'H');
  const n = kind === 'none' ? 0 : Math.max(0, o.count ?? 1);
  if (n) {
    const ly = box.y + box.h - CUT_LANE / 2 - 3;
    ctx.beginPath();
    ctx.moveTo(box.x + 8, ly - CUT_LANE / 2 + 1);
    ctx.lineTo(box.x + box.w - 8, ly - CUT_LANE / 2 + 1);
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    const shown = Math.round(Math.max(0, Math.min(1, o.reveal ?? 1)) * n);
    for (let k = 0; k < shown; k++) {
      const x = box.x + box.w * (k + 0.5) / n;
      if (kind === 'H') drawHBall(ctx, c, x, ly, 5.5);
      else {
        ctx.beginPath();
        ctx.arc(x, ly, 11, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.warning, 0.2);
        ctx.fill();
        drawWaterMol(ctx, c, x, ly, 0.95, true, c.warning);
      }
    }
  }
  return PANEL.n;
}

// -- Molecules: the acid, the base and the indicator -----------------------------

/** A soft arrow from (x1,y1) to (x2,y2), for the direction of a handover. */
export function arrow(ctx, x1, y1, x2, y2, col, w = 4) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(a) * 12, y2 - Math.sin(a) * 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.45) * 13, y2 - Math.sin(a - 0.45) * 13);
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a + 0.45) * 13, y2 - Math.sin(a + 0.45) * 13);
  ctx.stroke();
  ctx.restore();
}

/**
 * A little molecule character with three arms and one hydrogen to the east.
 * lost = 1 leaves the hydrogen's socket empty (a dashed ring), so the scene
 * can show what is left when the hydrogen has gone into the water.
 * Returns the point the hydrogen sits at, so a scene can fly a ball from it.
 */
export function drawMolChar(ctx, c, x, y, s, col, lost = 0, face = true) {
  const R = 16 * s, a = R * 1.34;
  ctx.lineCap = 'round';
  for (const [dx, dy] of [[0.92, -0.52], [-0.92, -0.52], [0, 1]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * R * 0.6, y + dy * R * 0.6);
    ctx.lineTo(x + dx * a, y + dy * a);
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 3.2 * s;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + R * 0.6, y);
  ctx.lineTo(x + a, y);
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 3.2 * s;
  ctx.stroke();
  const hx = x + a + 4.5 * s;
  if (lost) {
    ctx.beginPath();
    ctx.arc(hx, y, 4.6 * s, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, 0.75);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.beginPath();
    ctx.arc(hx, y, 4.8 * s, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.label, c.bgDeep, 0.12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx - 1.6 * s, y - 1.6 * s, 1.7 * s, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.75);
    ctx.fill();
  }
  blob(ctx, x, y + R * 0.22, R * 1.18, R * 1.06, 6, 0.05, 0);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  blob(ctx, x, y, R * 1.18, R * 1.06, 6, 0.05, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - R * 0.4, y - R * 0.44, R * 0.3, R * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (face) {
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * R * 0.34, y - R * 0.04, R * 0.13, R * 0.18);
      ctx.fillStyle = darken(col, 0.8);
      ctx.fill();
    }
  }
  return { x: hx, y, r: 4.8 * s };
}

const I_PLAIN = [[-13, 5], [0, -7], [13, 5]];
const I_GAINED = [[-19, 0], [0, 0], [19, 0]];
const I_LOST = [[-13, 5], [0, 10], [13, 5]];

/**
 * The indicator molecule, morphing as it gains or loses a hydrogen.
 * u: -1 lost one, 0 as it is, +1 gained one. col is the colour at that state.
 */
export function drawIndicatorMol(ctx, c, x, y, u, col) {
  const k = Math.max(0, Math.min(1, Math.abs(u)));
  const to = u >= 0 ? I_GAINED : I_LOST;
  const P = I_PLAIN.map((p, i) => [
    x + p[0] + (to[i][0] - p[0]) * k,
    y + p[1] + (to[i][1] - p[1]) * k,
  ]);
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.moveTo(P[i][0], P[i][1]);
    ctx.lineTo(P[i + 1][0], P[i + 1][1]);
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 3.4;
    ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const r = 8.6 - i * 0.6;
    ctx.beginPath();
    ctx.arc(P[i][0], P[i][1] + 2.6, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(P[i][0], P[i][1], r, 0, Math.PI * 2);
    ctx.fillStyle = i === 1 ? lighten(col, 0.22) : col;
    ctx.fill();
    ellipse(ctx, P[i][0] - r * 0.34, P[i][1] - r * 0.4, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  // The shared electrons: a halo that reaches wider the further the molecule has
  // moved from its own state. This is the part that is doing the work; the shape
  // is only what the eye catches.
  const mx = (P[0][0] + P[2][0]) / 2, my = (P[0][1] + P[1][1] + P[2][1]) / 3;
  ctx.beginPath();
  ctx.ellipse(mx, my + 1, 25 + 9 * k, 15 + 5 * k, 0, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.label, 0.5);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (k > 0.03) {
    const edge = u >= 0 ? P[2] : P[0];
    const sgn = u >= 0 ? 1 : -1;
    const hx = edge[0] + sgn * (9 + 3 * k);
    if (u >= 0) {
      ctx.beginPath();
      ctx.arc(hx, edge[1], 4.6, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.label, c.bgDeep, 0.1);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx - 1.5, edge[1] - 1.5, 1.7, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.75);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(hx, edge[1], 4.6, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.labelMuted, 0.7);
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  return P;
}
