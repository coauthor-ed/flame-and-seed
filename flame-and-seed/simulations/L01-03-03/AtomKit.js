/**
 * AtomKit - the atom builder for L01-03-03: the first twenty elements and the
 * reading card the builder and the explainer share, a nucleus packed with
 * protons and neutrons, electrons in shells, the trays the learner taps, the
 * first-twenty board, and the water cell the label-it what-if takes apart.
 * Not a scene: no class here, only model and drawing.
 *
 * Colours come from the theme (S1.5). The Lens says the colours are ours, not
 * the atom's, so the three particles are told apart by a mark as well as a
 * hue: a cross for the proton, a dash for the electron, an empty ring for the
 * neutron that carries no charge.
 */
import {
  font, rr, ellipse, pill, mix, darken, lighten, alpha, drawCard, mulberry32,
} from '../shared/StoryKit.js';

/** The particle limits this builder draws. The slide only asks for up to 20 protons. */
export const MAX_P = 20, MAX_N = 10, MAX_E = 20;

/** Relative masses. The slide rounds the electron to "about one two-thousandth". */
export const PM = 1836, NM = 1838, EM = 0.91;

const NAMES = [
  'hydrogen', 'helium', 'lithium', 'beryllium', 'boron', 'carbon', 'nitrogen', 'oxygen', 'fluorine', 'neon',
  'sodium', 'magnesium', 'aluminium', 'silicon', 'phosphorus', 'sulphur', 'chlorine', 'argon', 'potassium', 'calcium',
];
const SYMS = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca'];
const EXTRA = { 26: { name: 'iron', sym: 'Fe' } };

/** The five elements the lesson names, and the neutron count of the atom it means. */
export const PICKED = [
  { z: 1, n: 0 }, { z: 6, n: 6 }, { z: 8, n: 8 }, { z: 11, n: 12 }, { z: 26, n: 30 },
];

export function elementOf(p) {
  if (p >= 1 && p <= 20) return { name: NAMES[p - 1], sym: SYMS[p - 1] };
  if (EXTRA[p]) return EXTRA[p];
  return null;
}
export const nameOf = (p) => elementOf(p)?.name ?? 'nothing';
export const symOf = (p) => elementOf(p)?.sym ?? '?';
export const chargeText = (q) => (q === 0 ? '0' : q > 0 ? `+${q}` : `-${q}`);

// -- the model ----------------------------------------------------------------

/** p protons, n neutrons, e electrons, and the squash that plays when one lands. */
export class Atom {
  constructor(p = 0, n = 0, e = 0) {
    this.p = p; this.n = n; this.e = e; this.kick = 0;
  }

  reset(p = 0, n = 0, e = 0) {
    this.p = p; this.n = n; this.e = e; this.kick = 0;
    return this;
  }

  get charge() { return this.p - this.e; }
  get mass() { return this.p + this.n; }
  get name() { return nameOf(this.p); }
  get sym() { return symOf(this.p); }

  /** Add or take one particle. False when a limit is already reached. */
  add(kind, dir = 1) {
    const k = kind === 'p' ? 'p' : kind === 'n' ? 'n' : 'e';
    const cap = k === 'p' ? MAX_P : k === 'n' ? MAX_N : MAX_E;
    const cur = this[k];
    if (dir > 0 ? cur >= cap : cur <= 0) return false;
    this[k] = cur + dir;
    this.kick = 1;
    return true;
  }

  /** Electrons per shell: two in the first, then up to eight. */
  shells() {
    const out = [];
    let left = this.e;
    for (const cap of [2, 8, 8, 8]) {
      if (left <= 0) break;
      const take = Math.min(cap, left);
      out.push(take);
      left -= take;
    }
    return out;
  }

  spin(d) { this.kick = Math.max(0, this.kick - d * 3.5); }
}

// -- nucleus packing ---------------------------------------------------------

/** Slots for n balls: one in the middle, then rings of 6, 12, 18 ... */
function ringSlots(n, gap) {
  const out = [];
  let placed = 0, ring = -1;
  while (placed < n) {
    ring += 1;
    const count = ring === 0 ? 1 : ring * 6;
    const rad = ring === 0 ? 0 : ring * gap;
    for (let i = 0; i < count && placed < n; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.5;
      out.push([Math.cos(a) * rad, Math.sin(a) * rad]);
      placed += 1;
    }
  }
  return out;
}

/** Protons and neutrons take alternate slots, so a mixed nucleus looks mixed. */
function kindsOf(p, n) {
  const kinds = [];
  let pi = 0, ni = 0;
  while (pi < p || ni < n) {
    if (pi < p) { kinds.push('p'); pi += 1; }
    if (ni < n) { kinds.push('n'); ni += 1; }
  }
  return kinds;
}

export const NUC_GAP = 13;

export function nucleusR(p, n) {
  const slots = ringSlots(p + n, NUC_GAP);
  let r = 0;
  for (const s of slots) r = Math.max(r, Math.hypot(s[0], s[1]));
  return r;
}

/** Radius of the electron shell at index i for an atom drawn with r0 / dr. */
export const shellR = (i, r0, dr) => r0 + i * dr;

// -- the particles -----------------------------------------------------------

export function ballCol(c, kind) {
  if (kind === 'p') return c.s6;
  if (kind === 'e') return c.water;
  return mix(c.labelMuted, c.waste, 0.45);
}
export const ballName = (k) => (k === 'p' ? 'proton' : k === 'n' ? 'neutron' : 'electron');

/** Cushion shade, flat fill, highlight, then the charge mark as strokes, not text. */
export function drawBall(ctx, c, x, y, r, kind, o = {}) {
  const col = ballCol(c, kind);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.arc(x, y + r * 0.24, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.34); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.36, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  ctx.strokeStyle = lighten(col, kind === 'n' ? 0.5 : 0.8);
  ctx.lineWidth = Math.max(2, r * 0.17);
  ctx.lineCap = 'round';
  if (kind === 'p') {
    const h = r * 0.5;
    ctx.beginPath();
    ctx.moveTo(x - h, y); ctx.lineTo(x + h, y);
    ctx.moveTo(x, y - h); ctx.lineTo(x, y + h);
    ctx.stroke();
  } else if (kind === 'e') {
    ctx.beginPath(); ctx.moveTo(x - r * 0.5, y); ctx.lineTo(x + r * 0.5, y); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(x, y, r * 0.33, 0, Math.PI * 2); ctx.stroke();
  }
  if (o.face) drawFace(ctx, x, y, r, col, o.mood, o.t ?? 0);
  ctx.restore();
}

function drawFace(ctx, x, y, r, col, mood, t) {
  const ink = darken(col, 0.72);
  const ex = r * 0.3, ey = -r * 0.08, er = r * 0.17;
  const blink = Math.sin(t * 1.4) > 0.985 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * ex, y + ey, er, er * 1.15 * blink);
    ctx.fillStyle = lighten(col, 0.85);
    ctx.fill();
    ellipse(ctx, x + s * ex + er * 0.3, y + ey + er * 0.3, er * 0.55, er * 0.6);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'oops') ctx.arc(x, y + r * 0.42, r * 0.16, Math.PI, Math.PI * 2);
  else if (mood === 'strain') ctx.arc(x, y + r * 0.4, r * 0.18, Math.PI * 1.1, Math.PI * 1.9);
  else ctx.arc(x, y + r * 0.16, r * 0.22, Math.PI * 0.15, Math.PI * 0.85);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The packed nucleus at (x, y), squashed briefly whenever a particle lands. */
export function drawNucleus(ctx, c, x, y, a, o = {}) {
  const kinds = kindsOf(a.p, a.n);
  if (!kinds.length) return 0;
  const slots = ringSlots(kinds.length, NUC_GAP);
  const r = o.r ?? 6.4;
  const s = 1 + a.kick * 0.18;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (let i = 0; i < kinds.length; i++) {
    drawBall(ctx, c, slots[i][0], slots[i][1], r, kinds[i], { alpha: o.alpha });
  }
  ctx.restore();
  return nucleusR(a.p, a.n) * s + r;
}

/** Shells and electrons, rings a touch apart. Electrons are decoration: the Lens says so. */
export function drawShells(ctx, c, x, y, a, t, o = {}) {
  const r0 = o.r0 ?? 60, dr = o.dr ?? 30;
  const sh = a.shells();
  for (let i = 0; i < sh.length; i++) {
    const rad = shellR(i, r0, dr);
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let j = 0; j < sh[i]; j++) {
      const ang = (j / sh[i]) * Math.PI * 2 + t * (0.5 - i * 0.11);
      drawBall(ctx, c, x + Math.cos(ang) * rad, y + Math.sin(ang) * rad, o.er ?? 6, 'e', { alpha: o.alpha });
    }
  }
  // An empty bench shows the shape waiting to be filled, so beat one is not a void.
  const ghost = o.ghost ?? 0;
  ctx.save();
  ctx.setLineDash([5, 8]);
  ctx.strokeStyle = alpha(c.labelMuted, 0.35);
  ctx.lineWidth = 2;
  for (let i = sh.length; i < sh.length + ghost; i++) {
    ctx.beginPath();
    ctx.arc(x, y, shellR(i, r0, dr), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawAtom(ctx, c, x, y, a, t, o = {}) {
  drawShells(ctx, c, x, y, a, t, o);
  return drawNucleus(ctx, c, x, y, a, o);
}

/** Ajji's slate: the panel an atom is built on, framed in wood. */
export function drawSlate(ctx, c, x, y, w, h) {
  const frame = darken(c.wood, 0.28);
  rr(ctx, x, y + 5, w, h, 11);
  ctx.fillStyle = darken(frame, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = frame;
  ctx.fill();
  rr(ctx, x + 7, y + 7, w - 14, h - 14, 8);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.45);
  ctx.fill();
  rr(ctx, x + 13, y + 10, w - 26, 4, 2);
  ctx.fillStyle = alpha(lighten(frame, 0.45), 0.5);
  ctx.fill();
}

// -- the reading card --------------------------------------------------------

/**
 * The instrument both builder scenes read. rows: [{ k, v, col?, size? }].
 * Label left, value right, one row each: no two labels can ever meet a value.
 */
export function drawReadout(ctx, c, x, y, w, rows, o = {}) {
  const rh = o.rh ?? 52;
  const h = 36 + rows.length * rh;
  drawCard(ctx, c, x, y, w, h, o.alpha);
  rows.forEach((r, i) => {
    const cy = y + 36 + i * rh + rh / 2 - 6;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.k, x + 18, cy);
    ctx.fillStyle = r.col || c.label;
    ctx.font = font(c, 800, r.size ?? 22, true);
    ctx.textAlign = 'right';
    ctx.fillText(String(r.v), x + w - 18, cy);
  });
  return h;
}

/** The four readings the builder shows: name, protons, charge, mass number. */
export function builderRows(c, a) {
  const q = a.charge;
  return [
    { k: 'name', v: a.name, size: 21, col: a.p > 0 ? c.label : c.labelMuted },
    { k: 'protons', v: a.p },
    { k: 'charge', v: chargeText(q), col: q === 0 ? c.good : c.warning },
    { k: 'mass number', v: a.mass },
  ];
}

/** The four readings the explainer shows. */
export function countedRows(a) {
  return [
    { k: 'protons', v: a.p },
    { k: 'neutrons', v: a.n },
    { k: 'electrons', v: a.e },
    { k: 'mass number', v: a.mass, size: 26 },
  ];
}

// -- the tray the learner taps ----------------------------------------------

/** A dish on the bench with the particle sitting in it, its name below and a count. */
export function drawTray(ctx, c, x, y, kind, a, t, o = {}) {
  const col = ballCol(c, kind);
  const n = a[kind];
  const dw = 86, dh = 20;
  ellipse(ctx, x, y - 2, dw / 2, dh / 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, x, y - 7, dw / 2, dh / 2);
  ctx.fillStyle = mix(c.bgSurface, col, 0.3);
  ctx.fill();
  drawBall(ctx, c, x, y - 24, 17, kind, { face: true, mood: o.mood, t });
  // A chip's ink is bgDeep, so the fill has to be a full-strength theme colour.
  pill(ctx, c, ballName(kind), x, y + 34, { bg: col, size: 14 });
  pill(ctx, c, String(n), x - 38, y - 28, { bg: n > 0 ? col : c.labelMuted, size: 14 });
}

/** Is a point in a tray's dish or ball? */
export function trayHit(p, x, y) {
  return Math.abs(p.x - x) < 46 && p.y > y - 56 && p.y < y + 18;
}

// -- water, and the cell that takes it apart ---------------------------------

export const CELL = {
  beaker: { x: 130, yBot: 470, w: 190, h: 200, surf: 330 },
  plateL: 90, plateR: 170,
  fulcrum: { x: 430, y: 360, half: 96 },
  jarW: 86, jarH: 100,
};

/** Straight-sided beaker: a faint empty glass above, opaque water below. */
export function drawBeaker(ctx, c, o = {}) {
  const { x, yBot, w, h, surf } = CELL.beaker;
  const x0 = x - w / 2, x1 = x + w / 2, y0 = yBot - h;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x0, yBot);
    ctx.lineTo(x0, y0 + 12);
    ctx.quadraticCurveTo(x0, y0, x0 + 12, y0);
    ctx.lineTo(x1 - 12, y0);
    ctx.quadraticCurveTo(x1, y0, x1, y0 + 12);
    ctx.lineTo(x1, yBot);
    ctx.closePath();
  };
  path();
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.1);
  ctx.fill();
  rr(ctx, x0 + 4, surf, w - 8, yBot - surf - 8, 6);
  ctx.fillStyle = mix(c.bgSurface, c.water, o.full ? 0.52 : 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 + 5, surf + 2);
  ctx.lineTo(x1 - 5, surf + 2);
  ctx.strokeStyle = lighten(c.water, 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  path();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 13, y0 + 26);
  ctx.lineTo(x0 + 13, yBot - 26);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.5);
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, x0 - 6, yBot - 8, w + 12, 10, 5);
  ctx.fillStyle = alpha(c.glass, 0.9);
  ctx.fill();
}

/** A plate standing in the water, and the wire that leaves the top of it. */
export function drawPlate(ctx, c, x, o = {}) {
  const { yBot, surf } = CELL.beaker;
  const metal = mix(c.labelMuted, c.bgDeep, 0.4);
  const top = surf - 44;
  rr(ctx, x - 6, top + 4, 12, yBot - top - 12, 6);
  ctx.fillStyle = darken(metal, 0.32);
  ctx.fill();
  rr(ctx, x - 6, top, 12, yBot - top - 12, 6);
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.quadraticCurveTo(x + (o.bend ?? 0), 196, o.to ?? 112, 172);
  ctx.strokeStyle = metal;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The little block the two wires meet at, above the beaker. */
export function drawTerminal(ctx, c, x, y) {
  const metal = mix(c.labelMuted, c.bgDeep, 0.25);
  rr(ctx, x - 24, y + 4, 48, 26, 7);
  ctx.fillStyle = darken(metal, 0.35);
  ctx.fill();
  rr(ctx, x - 24, y, 48, 26, 7);
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 10, y + 13, 4, 0, Math.PI * 2);
  ctx.arc(x + 10, y + 13, 4, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
}

/** A gas jar: an upright glass with an opaque gas body and a dome of light on top. */
export function drawGasJar(ctx, c, x, baseY, level, col, o = {}) {
  const w = CELL.jarW, h = CELL.jarH;
  const y0 = baseY - h;
  const top = baseY - h * level;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x - w / 2, y0, w, h, 9);
  ctx.fillStyle = mix(c.bgDeep, col, 0.16);
  ctx.fill();
  if (level > 0.01) {
    rr(ctx, x - w / 2 + 3, top, w - 6, baseY - top - 3, 6);
    ctx.fillStyle = mix(c.bgSurface, col, 0.45);
    ctx.fill();
  }
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x - w / 2, y0, w, h, 9) : ctx.rect(x - w / 2, y0, w, h);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 8, y0 + 12);
  ctx.lineTo(x - w / 2 + 8, baseY - 12);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.7);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** The balance the two gas samples sit on. The beam tips; the pans hang level. */
export function drawBalanceRig(ctx, c, tilt, o = {}) {
  const { x, y, half } = CELL.fulcrum;
  const wood = darken(c.wood, 0.15);
  const ang = tilt * 0.16;
  const lx = x - Math.cos(ang) * half, ly = y - Math.sin(ang) * half;
  const rx = x + Math.cos(ang) * half, ry = y + Math.sin(ang) * half;
  // stand
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x + 12, y);
  ctx.lineTo(x + 30, y + 82);
  ctx.lineTo(x - 30, y + 82);
  ctx.closePath();
  ctx.fillStyle = darken(wood, 0.2);
  ctx.fill();
  rr(ctx, x - 44, y + 78, 88, 12, 6);
  ctx.fillStyle = wood;
  ctx.fill();
  // beam and the two hanging pans
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(rx, ry);
  ctx.strokeStyle = mix(c.labelMuted, c.bgSurface, 0.1);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const [px, py] of [[lx, ly], [rx, ry]]) {
    ctx.beginPath();
    ctx.moveTo(px - 18, py + 4);
    ctx.lineTo(px - 18, py + 22);
    ctx.moveTo(px + 18, py + 4);
    ctx.lineTo(px + 18, py + 22);
    ctx.lineWidth = 2;
    ctx.stroke();
    ellipse(ctx, px, py + 26, 22, 6);
    ctx.fillStyle = darken(wood, 0.35);
    ctx.fill();
    ellipse(ctx, px, py + 22, 22, 6);
    ctx.fillStyle = wood;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fillStyle = c.label;
  ctx.fill();
  return { l: [lx, ly + 22], r: [rx, ry + 22] };
}

/** A brass standard weight: a knob on a squat body, the kind a balance carries. */
export function drawWeight(ctx, c, x, baseY, o = {}) {
  const brass = darken(c.warning, 0.15);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.moveTo(x - 19, baseY);
  ctx.lineTo(x - 14, baseY - 26);
  ctx.lineTo(x + 14, baseY - 26);
  ctx.lineTo(x + 19, baseY);
  ctx.closePath();
  ctx.fillStyle = darken(brass, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 17, baseY - 3);
  ctx.lineTo(x - 12, baseY - 28);
  ctx.lineTo(x + 12, baseY - 28);
  ctx.lineTo(x + 17, baseY - 3);
  ctx.closePath();
  ctx.fillStyle = brass;
  ctx.fill();
  rr(ctx, x - 5, baseY - 38, 10, 12, 4);
  ctx.fillStyle = brass;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 10, baseY - 22);
  ctx.lineTo(x + 6, baseY - 22);
  ctx.strokeStyle = lighten(brass, 0.5);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** grams with one decimal, the way the course's balances read. */
export const grams = (v) => `${v.toFixed(1)} g`;

/**
 * The tagged heavy hydrogen: one proton with one neutron, the same pair the
 * explain scene called hydrogen-2, ringed so the eye can follow it home.
 */
export function drawTracer(ctx, c, x, y, r, o = {}) {
  const n = mix(c.labelMuted, c.waste, 0.45);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y, r * 2, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.warning, 0.18);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 1.6, 0, Math.PI * 2);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.stroke();
  drawBall(ctx, c, x - r * 0.62, y, r, 'p', { t: o.t });
  drawBall(ctx, c, x + r * 0.62, y, r, 'n', { t: o.t });
  ellipse(ctx, x - r * 0.82, y - r * 0.36, r * 0.2, r * 0.12, -0.5);
  ctx.fillStyle = lighten(c.warning, 0.6);
  ctx.fill();
  ctx.restore();
}

// -- the cell that takes water apart ----------------------------------------

/** Seconds the split takes, and the two phases inside it. */
export const SPLIT_S = 5.4, MADE_AT = 4.2, TIP_S = 1.2;
/**
 * 18.0 g of water makes 2.0 g of hydrogen and 16.0 g of oxygen. Heavy water
 * (D2O) is 20.0 g to the mole: the same 16.0 g of oxygen, and 4.0 g of heavy
 * hydrogen, which is exactly twice the light hydrogen for the same water.
 */
export const GRAMS = { water: 18.0, heavyWater: 20.0, light: 2.0, heavy: 4.0, oxygen: 16.0, standard: 2.0 };

/**
 * Water taken apart in a cell. The model knows nothing about electricity: the
 * lesson has not met that word yet, so the plates just stand in the water and
 * the gas appears. `heavy` means the water's hydrogen is the heavy kind, and
 * the gas that comes out heavy is the hydrogen.
 */
export class Cell {
  constructor() { this.reset(false); }

  reset(heavy) {
    this.heavy = !!heavy;
    this.t = 0;
    this.on = false;
    this.made = false;
    this.bubbles = [];
    this.spawn = 0;
    this.rnd = mulberry32(20250925);
    this.levelH = 0;
    this.levelO = 0;
    this.tip = 0;
    this.path = 0;
  }

  get busy() { return this.on; }
  /** True once the tagged atom has climbed into the oxygen jar. */
  get arrived() { return this.heavy && this.path >= 1; }

  run(heavy) { this.reset(heavy); this.on = true; }

  step(d) {
    if (!this.on) return null;
    this.t += d;
    if (this.t > 0.3 && this.t < MADE_AT) {
      this.spawn += d;
      while (this.spawn > 0.05) {
        this.spawn -= 0.05;
        const h = this.rnd() < 0.62;
        this.bubbles.push({
          h,
          x: (h ? CELL.plateL : CELL.plateR) + (this.rnd() - 0.5) * 10,
          y: CELL.beaker.surf + 52,
          r: h ? 3.5 + this.rnd() * 1.5 : 5 + this.rnd() * 2.5,
          v: 30 + this.rnd() * 22,
          drift: (this.rnd() - 0.5) * 14,
        });
      }
    }
    for (const b of this.bubbles) { b.y -= b.v * d; b.x += b.drift * d; }
    this.bubbles = this.bubbles.filter((b) => b.y > CELL.beaker.surf - 4);
    const k = Math.max(0, Math.min(1, (this.t - 0.4) / (MADE_AT - 0.9)));
    this.levelH = k;
    this.levelO = k * 0.5;
    this.tip = Math.max(0, Math.min(1, (this.t - MADE_AT) / TIP_S));
    this.path = Math.max(0, Math.min(1, (this.t - 1.2) / 3.2));
    if (this.t >= SPLIT_S) {
      this.on = false;
      this.made = true;
      return 'done';
    }
    return null;
  }
}

