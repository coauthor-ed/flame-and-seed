/**
 * ShellLadderKit - the Flame and the Seed, L01-03-04: the energy ladder an
 * electron climbs, the spectroscope that reads the photons it gives out, and
 * the flame-test bench the lesson does its experiments on. Not a scene: no
 * class that extends StoryScene here, only the model and the drawing that
 * L01-03-04's three scenes share.
 *
 * The numbers are real. A photon's energy in electron-volts and its
 * wavelength in nanometres are tied together by E * lambda = 1240 eV nm, so
 * every rung in the ladder and every line on the strip come out of the same
 * arithmetic: the ladder is drawn to an electron-volt scale, and the line is
 * put where 1240 / (the height of the fall) says it belongs.
 *
 * Colours come from the theme. The spectrum is not invented: it is the seven
 * palette hues a spectrum passes through, mixed in the order light does, so
 * the strip reads violet to red in the dark theme and in the light one.
 */
import {
  rr, ellipse, pill, mix, darken, lighten, alpha, font, mulberry32, outBack, sparkle,
} from '../shared/StoryKit.js';

/** E (eV) times wavelength (nm). Every line on the strip comes from this. */
export const EV_NM = 1240;
/** The ends of the strip a learner can read. Anything outside lands off it. */
export const NM_LO = 380, NM_HI = 740;
/** The energy scale the ladder is drawn to, in eV, the same for every element. */
export const LADDER_MAX_EV = 4.0;

export const nmOf = (dE) => (dE > 0.01 ? Math.round(EV_NM / dE) : 0);
export const uOf = (nm) => (nm - NM_LO) / (NM_HI - NM_LO);
export const inStrip = (nm) => nm >= NM_LO && nm <= NM_HI;
export const whichSide = (nm) => (nm > NM_HI ? 'past red' : 'past violet');

/**
 * The four samples the lesson puts in the flame. `rungs` are energies above
 * the atom's resting rung, in eV; a knock lifts the electron to one of them and
 * the fall to the resting rung gives one photon per rung.
 *
 * Every rung energy here is a real line of that element, apart from sodium's
 * top rung, which is sodium's real 330 nm resonance line: it is past the end of
 * the strip, which is the point of it. Hydrogen's rungs are measured from its
 * n = 2 shell, because that is the lowest shell whose lines the strip can show
 * (n = 2 to n = 1 is ultraviolet). Copper is band emission, not line emission,
 * so its two rungs are drawn as wide bands; the rest are sharp lines.
 */
export const ELEMENTS = {
  sodium: {
    key: 'sodium', name: 'sodium', sym: 'Na', flame: 'warning', flameText: 'yellow',
    rungs: [0, 2.105, 3.755], band: 0,
  },
  hydrogen: {
    key: 'hydrogen', name: 'hydrogen', sym: 'H', flame: 's1', flameText: 'pale blue',
    rungs: [0, 1.890, 2.552, 2.858], band: 0,
  },
  potassium: {
    key: 'potassium', name: 'potassium', sym: 'K', flame: 's5', flameText: 'lilac',
    rungs: [0, 1.617, 3.064], band: 0,
  },
  copper: {
    key: 'copper', name: 'copper', sym: 'Cu', flame: 's3', flameText: 'blue-green',
    rungs: [0, 2.145, 2.410], band: 14,
  },
  // Calcium (additive, for Missing Cards; not in ORDER, so no existing scene shows it):
  // 2.012 eV -> 616 nm (brick red), 2.934 eV -> 423 nm (violet), via EV_NM = 1240.
  calcium: {
    key: 'calcium', name: 'calcium', sym: 'Ca', flame: 's8', flameText: 'brick red',
    rungs: [0, 2.012, 2.934], band: 0,
  },
};
export const ORDER = ['sodium', 'hydrogen', 'potassium', 'copper'];
export const el = (k) => ELEMENTS[k] ?? ELEMENTS.sodium;

/** White enough to mean "all the colours at once", in either theme. */
export const whiteish = (c) => lighten(c.bgDeep, 0.95);
export const elFlameCol = (c, e) => c[e.flame];
/** The colour of a sample's flame: its own, or white in a world with no rungs. */
export const flameColOf = (c, e, smooth) => (smooth ? whiteish(c) : c[e.flame]);
export const flameTextOf = (e, smooth) => (smooth ? 'white' : e.flameText);

// -- the spectrum ------------------------------------------------------------

/** The seven palette hues a spectrum runs through, violet at u = 0. */
const STOPS = [
  [0.00, 's5'], [0.16, 's1'], [0.30, 's7'], [0.44, 's3'],
  [0.56, 's2'], [0.72, 's8'], [1.00, 's6'],
];

/** The colour of the spectrum at u (0 = 380 nm violet, 1 = 740 nm red). */
export function spectrumCol(c, u) {
  const p = Math.max(0, Math.min(1, u));
  for (let i = 1; i < STOPS.length; i++) {
    if (p <= STOPS[i][0]) {
      const [ua, ka] = STOPS[i - 1], [ub, kb] = STOPS[i];
      return mix(c[ka], c[kb], (p - ua) / (ub - ua || 1));
    }
  }
  return c[STOPS[STOPS.length - 1][1]];
}

/** Layout of every card in the family. All three scenes draw the same world. */
export const LAY = {
  stateY: 30,
  hintY: 30,
  ladder: { x: 20, y: 56, w: 268, h: 348 },
  pole: { x: 120, x0: 52, x1: 196, y0: 352, top: 100 },
  nuc: { x: 64, y: 380, r: 11 },
  evX: 206,
  spec: { x: 312, y: 56, w: 348, h: 212 },
  bar: { x0: 326, x1: 646, y: 108, h: 40 },
  runlog: { x: 312, y: 272, w: 348, h: 118 },
  shelf: 464,
  pot: { w: 60, h: 40, xs: [86, 208, 330, 452] },
  nameY: 496,
};
/** eV -> y down the pole, the same scale for every element. */
export const pxPerEv = (LAY.pole.y0 - LAY.pole.top) / LADDER_MAX_EV;
export const yOfEv = (ev) => LAY.pole.y0 - Math.max(0, Math.min(LADDER_MAX_EV, ev)) * pxPerEv;
/** How many treads the Hill is cut into, whatever the element. */
export const TREADS = 3;
/**
 * Where the electron stands for a given energy. It follows the energy, so the
 * hop is one continuous move, and every rung of every element lands on the
 * tread its own height belongs to.
 */
export function rungX(ev) {
  const p = LAY.pole;
  const k = Math.max(0, Math.min(1, ev / LADDER_MAX_EV));
  return p.x0 + 12 + k * (p.x1 - p.x0 - 24);
}

/** Where a wavelength sits on the strip. */
export const xOfU = (u) => LAY.bar.x0 + Math.max(0, Math.min(1, u)) * (LAY.bar.x1 - LAY.bar.x0);
export const barMidY = LAY.bar.y + LAY.bar.h / 2;

/**
 * The colour strip: a plate, the spectrum drawn as strokes (never fillRects, so
 * the headless check does not read a stripe as a label's container), the
 * wavelength scale, then the marks the photons have made.
 * o: { marks: [{ u, band }], wash (0..1: a smooth world's full rainbow) }
 */
export function drawStrip(ctx, c, o = {}) {
  const b = o.bar ?? LAY.bar;
  const w = b.x1 - b.x0;
  const n = 30;
  rr(ctx, b.x0, b.y - 4, w, b.h + 8, 8);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.5);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x0, b.y, w, b.h);
  ctx.clip();
  ctx.lineWidth = w / n + 1;
  ctx.lineCap = 'butt';
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.moveTo(b.x0 + (i + 0.5) * (w / n), b.y);
    ctx.lineTo(b.x0 + (i + 0.5) * (w / n), b.y + b.h);
    ctx.strokeStyle = spectrumCol(c, (i + 0.5) / n);
    ctx.stroke();
  }
  if (o.wash) {
    ctx.lineWidth = w / 40 + 1;
    for (let i = 0; i < 40; i++) {
      const u = (i + 0.5) / 40;
      ctx.beginPath();
      ctx.moveTo(xOfU(u - 0.012), b.y);
      ctx.lineTo(xOfU(u - 0.012), b.y + b.h);
      ctx.strokeStyle = alpha(lighten(spectrumCol(c, u), 0.35), 0.55 * o.wash);
      ctx.stroke();
    }
  }
  ctx.restore();
  rr(ctx, b.x0, b.y - 4, w, b.h + 8, 8);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const m of o.marks ?? []) {
    const col = lighten(spectrumCol(c, m.u), 0.25);
    const hw = m.band ? Math.max(3, (m.band / (NM_HI - NM_LO)) * w) : 3;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xOfU(m.u), b.y - 9);
    ctx.lineTo(xOfU(m.u), b.y + b.h + 9);
    ctx.strokeStyle = alpha(col, 0.3);
    ctx.lineWidth = hw + 8;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(xOfU(m.u), b.y - 6);
    ctx.lineTo(xOfU(m.u), b.y + b.h + 6);
    ctx.strokeStyle = col;
    ctx.lineWidth = hw;
    ctx.stroke();
    ctx.restore();
  }
  for (const nm of [400, 500, 600, 700]) {
    const x = xOfU(uOf(nm));
    ctx.beginPath();
    ctx.moveTo(x, b.y + b.h + 5);
    ctx.lineTo(x, b.y + b.h + 11);
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(nm), x, b.y + b.h + 22);
  }
}

// -- the ladder --------------------------------------------------------------

/** Rounded-corner pass, so a staircase can become a smooth ramp. */
function roundCorners(pts, r) {
  if (r <= 0.5) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1], [cx, cy] = pts[i], [nx, ny] = pts[i + 1];
    const d1 = Math.hypot(cx - px, cy - py) || 1, d2 = Math.hypot(nx - cx, ny - cy) || 1;
    const r1 = Math.min(r, d1 / 2), r2 = Math.min(r, d2 / 2);
    out.push([cx - ((cx - px) / d1) * r1, cy - ((cy - py) / d1) * r1]);
    out.push([cx + ((nx - cx) / d2) * r2, cy + ((ny - cy) / d2) * r2]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/**
 * The ladder: a Hill drawn as rungs, the electron's character standing on one.
 * o: { smooth 0..1 (1 = any height allowed), col, t, showGhost }
 * Returns yOf(ev) for the electron, and the rung energies in drawing order.
 */
export function drawLadder(ctx, c, e, o = {}) {
  const p = LAY.pole;
  const col = o.col ?? c[e.flame];
  const rungs = e.rungs;
  // A staircase that climbs to the right: riser up, tread along, riser up.
  // Rounding those corners with smooth = 1 turns the whole Hill into a ramp.
  const dx = (p.x1 - p.x0) / TREADS;
  const pts = [[p.x0, p.y0]];
  for (let i = 1; i < rungs.length; i++) {
    const y = yOfEv(rungs[i]);
    pts.push([p.x0 + i * dx, y], [p.x0 + (i + 1) * dx, y]);
  }
  const shape = roundCorners(pts, 70 * (o.smooth ?? 0));
  ctx.beginPath();
  ctx.moveTo(shape[0][0], shape[0][1]);
  for (let i = 1; i < shape.length; i++) ctx.lineTo(shape[i][0], shape[i][1]);
  ctx.lineTo(p.x1, p.y0);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, col, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(shape[0][0], shape[0][1]);
  for (let i = 1; i < shape.length; i++) ctx.lineTo(shape[i][0], shape[i][1]);
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  // A rung mark on each tread, so the flat parts read as steps and not a slope.
  for (let i = 1; i < rungs.length; i++) {
    const y = yOfEv(rungs[i]) + 12;
    ctx.beginPath();
    ctx.moveTo(p.x0 + i * dx + 5, y);
    ctx.lineTo(p.x0 + (i + 1) * dx - 5, y);
    ctx.strokeStyle = alpha(lighten(col, 0.35), 0.5);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (!o.hideLabels) ctx.fillText('eV', LAY.evX, 84);
  // Two rungs can sit close together (copper's bands are 0.27 eV apart), so the
  // numbers step aside instead of sitting on top of each other.
  let lastY = -999;
  for (let i = rungs.length - 1; i >= 1 && !o.hideLabels; i--) {
    const y = Math.max(yOfEv(rungs[i]), lastY + 21);
    lastY = y;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(rungs[i].toFixed(3), LAY.evX, y);
  }
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (!o.hideLabels) ctx.fillText('0', LAY.evX, p.y0);
  if (o.showGhost) {
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = alpha(c.label, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x0 - 14, yOfEv(o.ghost));
    ctx.lineTo(p.x1 + 14, yOfEv(o.ghost));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  return yOfEv;
}

/** The atom at the foot of the pole: a packed nucleus, drawn small. */
export function drawNucleusFoot(ctx, c, o = {}) {
  const x = o.x ?? LAY.nuc.x, y = o.y ?? LAY.nuc.y, r = o.r ?? LAY.nuc.r;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s6, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.34, r * 0.2, -0.5);
  ctx.fillStyle = lighten(c.s6, 0.6);
  ctx.fill();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.31, y + r * 0.05, r * 0.18, r * 0.21);
    ctx.fillStyle = darken(c.s6, 0.75);
    ctx.fill();
  }
}

/** The electron as a character: cushion, flat fill, highlight, eyes, mouth. */
export function drawElectron(ctx, c, x, y, mood, t, o = {}) {
  const r = o.r ?? 12;
  const col = o.col ?? c.s7;
  const wob = 1 + 0.05 * Math.sin(t * 4);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 3, r * wob, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * wob, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.65);
  ctx.fill();
  const wide = mood === 'ooh' ? 1.5 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.32, y - r * 0.06, r * 0.2 * wide, r * 0.24);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.32 + r * 0.07, y - r * 0.02, r * 0.1, r * 0.13);
    ctx.fillStyle = darken(col, 0.75);
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'ooh') ctx.arc(x, y + r * 0.36, r * 0.16, 0, Math.PI * 2);
  else if (mood === 'wheee') ctx.arc(x, y + r * 0.26, r * 0.24, 0.12 * Math.PI, 0.88 * Math.PI);
  else ctx.arc(x, y + r * 0.3, r * 0.2, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.sad) {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.72, y - r * 0.5);
    ctx.lineTo(x - r * 0.4, y - r * 0.36);
    ctx.moveTo(x + r * 0.4, y - r * 0.36);
    ctx.lineTo(x + r * 0.72, y - r * 0.5);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

// -- one photon --------------------------------------------------------------

/**
 * A packet of light on its way to the strip: a wavy line that tapers at both
 * ends and a head on the front. The Lens is honest about this one - a real
 * photon has no arrow, and this one is drawn with one on purpose.
 */
export function drawPhoton(ctx, c, x0, y0, x1, y1, col, k, t) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const p = Math.max(0, Math.min(1, k));
  if (p <= 0.001) return;
  const n = Math.max(6, Math.round(len / 8));
  const wave = (s) => {
    const win = Math.min(1, s * 7) * Math.min(1, (1 - s) * 7 + 0.25);
    return Math.sin(s * len / 6.5 - t * 12) * 4.5 * win;
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = alpha(lighten(col, 0.4), 0.35);
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const s = (p * i) / n, w = wave(s) + Math.sin(s * len / 6.5 - t * 12) * 4.5;
    const x = x0 + dx * s + nx * w, y = y0 + dy * s + ny * w;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = lighten(col, 0.2);
  ctx.stroke();
  const s = p, w = wave(s) + Math.sin(s * len / 6.5 - t * 12) * 4.5;
  const hx = x0 + dx * s + nx * w, hy = y0 + dy * s + ny * w;
  const a = Math.atan2(dy, dx);
  ctx.translate(hx, hy);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, -6.5);
  ctx.lineTo(-6, 6.5);
  ctx.closePath();
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
  sparkle(ctx, 13, 0, 5, alpha(lighten(col, 0.5), 0.8));
  ctx.restore();
}

// -- the bench ---------------------------------------------------------------

/** A sample pot: a squat glass jar of crystals, with the element's symbol. */
export function drawPot(ctx, c, x, baseY, e, o = {}) {
  const w = o.w ?? 60, h = o.h ?? 40;
  const col = flameColOf(c, e, o.smooth);
  const top = baseY - h;
  ellipse(ctx, x, baseY + 3, w / 2 + 3, 7);
  ctx.fillStyle = darken(c.bgDeep, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, top + 4, w, h - 4, 9);
  ctx.fillStyle = darken(c.glass, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, top, w, h - 4, 9);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.18);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w / 2 + 3, top + 3, w - 6, h - 10);
  ctx.clip();
  ellipse(ctx, x, baseY - 4, w / 2 - 5, 8);
  ctx.fillStyle = alpha(col, o.smooth ? 0.5 : 0.32);
  ctx.fill();
  const crystals = o.tried ? 7 : 4;
  for (let i = 0; i < crystals; i++) {
    const a = -Math.PI / 2 + (i - (crystals - 1) / 2) * 0.42;
    const px = x + Math.cos(a) * (w / 2 - 13), py = baseY - 8 + Math.sin(a) * -11;
    rr(ctx, px - 3.5, py - 3.5, 7, 7, 2);
    ctx.fillStyle = i % 2 ? mix(c.label, c.glass, 0.3) : mix(c.label, c.glass, 0.55);
    ctx.fill();
  }
  ctx.restore();
  rr(ctx, x - w / 2, top, w, h - 4, 9);
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, x - 10, top - 8, 20, 9, 4);
  ctx.fillStyle = darken(c.wood, 0.2);
  ctx.fill();
  rr(ctx, x - 14, baseY - 34, 28, 18, 5);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.5);
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(e.sym, x, baseY - 25);
  return { x, y: baseY, w, h };
}

/** A tick drawn with strokes: the font has no tick glyph. */
export function drawTick(ctx, c, x, y, col, s = 1) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y);
  ctx.lineTo(x - 1.5 * s, y + 5 * s);
  ctx.lineTo(x + 7 * s, y - 6 * s);
  ctx.stroke();
  ctx.restore();
}

export function potHit(p, x, baseY, w = 60, h = 40) {
  return p.x > x - w / 2 - 4 && p.x < x + w / 2 + 4 && p.y > baseY - h - 10 && p.y < baseY + 8;
}

/** A Bunsen flame: a blue cone under a metal wire, with the sample's colour. */
export function drawBurner(ctx, c, x, baseY, col, t, o = {}) {
  const s = o.s ?? 1;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ellipse(ctx, 0, 3, 26, 7);
  ctx.fillStyle = darken(c.waste, 0.3);
  ctx.fill();
  rr(ctx, -9, -46, 18, 48, 6);
  ctx.fillStyle = mix(c.labelMuted, c.bgDeep, 0.35);
  ctx.fill();
  rr(ctx, -13, -52, 26, 10, 4);
  ctx.fillStyle = mix(c.labelMuted, c.bgDeep, 0.2);
  ctx.fill();
  const f = 1 + 0.07 * Math.sin(t * 21) + 0.04 * Math.sin(t * 33);
  ctx.beginPath();
  ctx.moveTo(0, -50 * f);
  ctx.quadraticCurveTo(13, -34, 9, -50);
  ctx.arc(0, -50, 9, 0, Math.PI);
  ctx.quadraticCurveTo(-13, -34, 0, -50 * f);
  ctx.closePath();
  ctx.fillStyle = c.s1;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -40 * f);
  ctx.quadraticCurveTo(6, -32, 4, -40);
  ctx.arc(0, -40, 4, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = lighten(c.s1, 0.55);
  ctx.fill();
  // the wire loop, and the sample glowing at its tip
  ctx.beginPath();
  ctx.moveTo(16, -96);
  ctx.lineTo(16, -60);
  ctx.arc(16, -66, 9, 0, Math.PI);
  ctx.strokeStyle = mix(c.labelMuted, c.bgDeep, 0.3);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.lit) {
    const r = 13 + 1.5 * Math.sin(t * 6);
    ctx.beginPath();
    ctx.arc(16, -66, r + 7, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(16, -66, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    sparkle(ctx, 16 - 5, -70, 5, alpha(lighten(col, 0.6), 0.9));
    sparkle(ctx, 16 + 6, -62, 3.5, alpha(lighten(col, 0.6), 0.8));
  } else {
    ctx.beginPath();
    ctx.arc(16, -66, 6, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.labelMuted, c.bgDeep, 0.5);
    ctx.fill();
  }
  ctx.restore();
}

// -- the model ---------------------------------------------------------------

export const RISE_S = 0.34, FALL_S = 0.5, FLY_S = 0.62, HOLD_S = 0.16;
export const KNOCK_S = RISE_S + FALL_S + FLY_S + HOLD_S;

/** The colour a packet of the given energy comes out, for chips and glows. */
export const photonCol = (c, nm) => spectrumCol(c, uOf(nm));

/**
 * One electron on one ladder. knock() starts a run of knocks; step(d) returns
 * 'hit' on the frame a photon reaches the strip. The log keeps every sample
 * the learner has tried, so the fingerprint of each one can be compared.
 */
export class Ladder {
  constructor() {
    this.log = {};
    this.reset('sodium', 'gentle', false);
  }

  reset(key, heat, smooth = false) {
    this.key = key;
    this.heat = heat;
    this.smooth = smooth;
    this.ev = 0;
    this.fromEv = 0;
    this.toEv = 0;
    this.phase = 'idle';
    this.t = 0;
    this.queue = 0;
    this.fly = null;
    this.marks = [];
    this.packets = 0;
    this.off = 0;
    this.lastMiss = null;
    this._cycle = 0;
    this.rnd = mulberry32(7);
    if (!this.log[key]) this.log[key] = { knocks: 0, packets: 0, lines: [], off: 0 };
    return this;
  }

  get e() { return el(this.key); }
  get busy() { return this.phase !== 'idle' || this.queue > 0; }
  get entry() { return this.log[this.key]; }
  /** Knocks the learner has landed on this sample, at any heat. */
  get knocks() { return this.entry.knocks; }
  get lines() { return this.entry.lines.length; }
  /** How many of a sample's rungs a heat of this strength can reach. */
  get reach() {
    const n = this.e.rungs.length - 1;
    return this.smooth ? n : (this.heat === 'hard' ? n : Math.min(1, n));
  }
  mood() {
    if (this.phase === 'rise') return 'ooh';
    if (this.phase === 'fall') return 'wheee';
    return this.ev > 0.2 ? 'wheee' : 'calm';
  }
  /** The line the newest packet left on the strip, or null. */
  get newest() { return this.marks.length ? this.marks[this.marks.length - 1] : null; }

  knock(many = 1) { this.queue += many; }

  /** A different heat reaches different rungs; the strip keeps its marks. */
  setHeat(heat) {
    this.heat = heat;
    this.phase = 'idle';
    this.queue = 0;
    this.fly = null;
    this.ev = 0;
    this.packets = 0;
    this.off = 0;
    this.lastMiss = null;
    return this;
  }

  step(d) {
    if (this.phase === 'idle') {
      if (this.queue <= 0) return null;
      this._begin();
    }
    this.t += d;
    if (this.phase === 'rise') {
      const u = Math.min(1, this.t / RISE_S);
      this.ev = this.fromEv + (this.toEv - this.fromEv) * outBack(u);
      if (u >= 1) { this.ev = this.toEv; this.phase = 'fall'; this.t = 0; }
      return null;
    }
    if (this.phase === 'fall') {
      const u = Math.min(1, this.t / FALL_S);
      this.ev = this.toEv * (1 - u * u);
      if (u >= 1) { this.ev = 0; this.phase = 'fly'; this.t = 0; this.fly = { k: 0 }; }
      return null;
    }
    if (this.phase === 'fly') {
      const u = Math.min(1, this.t / FLY_S);
      this.fly.k = u * u * (3 - 2 * u);
      if (u < 1) return null;
      this.phase = 'hold';
      this.t = 0;
      this.fly.k = 1;
      return this._land();
    }
    if (this.t >= HOLD_S) {
      this.phase = 'idle';
      this.fly = null;
      this.t = 0;
      if (this.queue > 0) this.queue -= 1;
    }
    return null;
  }

  /** The energy the next knock will lift the electron to. */
  _target() {
    // A smooth world can hand the electron any height, so any fall, so any
    // colour: the energy is drawn from the range that lands inside the strip.
    if (this.smooth) return EV_NM / NM_HI + this.rnd() * (EV_NM / NM_LO - EV_NM / NM_HI);
    const r = this.e.rungs;
    return r[1 + (this._cycle++ % this.reach)];
  }

  _begin() {
    this.fromEv = this.ev;
    this.toEv = this._target();
    this.phase = 'rise';
    this.t = 0;
    this.fly = null;
  }

  _land() {
    const dE = this.toEv;
    const nm = nmOf(dE);
    const ent = this.entry;
    ent.knocks += 1;
    ent.packets += 1;
    this.packets += 1;
    this.fly.nm = nm;
    this.fly.dE = dE;
    if (inStrip(nm)) {
      const u = uOf(nm);
      this.fly.u = u;
      // A smooth world hands out falls of every size, so the packet still flies
      // to the strip and still has a colour. It is not a line: it must leave no
      // mark on the strip and no line in the record, or the real ladder would
      // later be credited with a fingerprint this world never had.
      if (this.smooth) return 'hit';
      const hit = { u, band: this.e.band, nm };
      this.marks.push(hit);
      if (ent.packets === 1 || !ent.lines.some((l) => Math.abs(l - u) < 0.03)) ent.lines.push(u);
    } else {
      this.fly.u = null;
      this.fly.missed = whichSide(nm);
      this.lastMiss = whichSide(nm);
      ent.off += 1;
      this.off += 1;
    }
    return 'hit';
  }
}

/** The four rows of a sample's record, ready for drawRunLog. */
export function logRows(c, log, keys) {
  return keys
    .filter((k) => log[k] && log[k].knocks > 0)
    .map((k) => ({
      text: el(k).name,
      n: log[k].lines.length === 1 ? '1 line' : `${log[k].lines.length} lines`,
      col: c[el(k).flame],
    }));
}
