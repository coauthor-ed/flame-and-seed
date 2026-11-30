/**
 * WohlerKit - the L04-01-01 bench (Wohler's flask). One place for everything the
 * three scenes in this folder share: the urea molecule drawn as a character,
 * urea needles and the flat plates of "some other salt", Wohler's retort and its
 * burner, the thermometer, the watch glass, the cut-away frame, and the Flask
 * model that heats a white mineral salt and cools it into crystals.
 *
 * The course look (palette, chips, wall, shelf, confetti) lives in
 * ../shared/StoryKit.js. Kabir comes from ../shared/CastKit.js and is re-exported.
 * Not a scene: this file exports no scene class.
 */
import {
  alpha, mix, lighten, darken, font, rr, ellipse, pill, mulberry32,
  drawWall, drawShelf, drawFlame, sparkle, blob,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';

export * from '../shared/StoryKit.js';
export { drawKabir };

// -- The numbers on the bench -------------------------------------------------

/**
 * Urea melts and decomposes at 133 C. Ammonium cyanate, the mineral salt, melts
 * at 144 C, so the melt is held a little above that and then cooled back through
 * 133 C, where the crystals appear. Room temperature 20 C.
 */
export const LAB = { MP: 133, SALT_MP: 144, HOT: 152, ROOM: 20 };

/** How long each step of a run takes on screen (real: minutes). */
export const RUN = { heat: 4.0, cool: 5.0, grow: 2.4, mpDemo: 2.6 };

/** Where everything stands on the 680 x 520 bench. */
export const LAY = {
  shelfY: 424,
  retort: { x: 150, y: 226, R: 62 },
  stand: { x: 74, ringY: 300, baseY: 424 },
  burner: { x: 150, baseY: 424 },
  thermo: { x: 252, top: 168, base: 400, lo: 20, hi: 200 },
  dish: { cx: 372, baseY: 424, rx: 42 },
  card: { x: 420, y: 26, w: 244, h: 192 },
  cut: { x: 420, y: 230, w: 244, h: 232 },
};

/**
 * A chalky solid that reads as a pale crystal in BOTH themes. It cannot be built
 * from bgSurface and label: those flip polarity, so one theme gets a white
 * powder and the other a black one. bgSurface and labelMuted stay on the right
 * side of the background in each theme, so the tone is always readable.
 */
export function chalk(c, k = 0.8) { return mix(c.bgSurface, c.labelMuted, k); }

// -- The urea molecule --------------------------------------------------------

/** Urea, CO(NH2)2, in local px at k = 1: one carbon, one oxygen, two nitrogens, four hydrogens. */
export const UREA = {
  atoms: [
    { el: 'C', x: 0, y: 0, r: 20 },
    { el: 'O', x: 0, y: -52, r: 18 },
    { el: 'N', x: -44, y: 26, r: 18 },
    { el: 'N', x: 44, y: 26, r: 18 },
    { el: 'H', x: -83, y: 16, r: 11 },
    { el: 'H', x: -58, y: 64, r: 11 },
    { el: 'H', x: 83, y: 16, r: 11 },
    { el: 'H', x: 58, y: 64, r: 11 },
  ],
  bonds: [
    { a: 0, b: 1, n: 2 }, { a: 0, b: 2, n: 1 }, { a: 0, b: 3, n: 1 },
    { a: 2, b: 4, n: 1 }, { a: 2, b: 5, n: 1 }, { a: 3, b: 6, n: 1 }, { a: 3, b: 7, n: 1 },
  ],
};

/** Element colours, all from theme series keys. */
export function elColour(c, el) {
  if (el === 'C') return mix(c.waste, c.labelMuted, 0.28);
  if (el === 'O') return c.s6;
  if (el === 'N') return c.s1;
  return lighten(c.labelMuted, 0.62);
}

/**
 * Draw urea centred on (cx, cy) at k times full size. o: { t, faces, wobble,
 * mark } - mark is a Set of element symbols to ring in the accent colour.
 * No text is drawn inside, so scaling is safe.
 */
export function drawUrea(ctx, c, cx, cy, k, o = {}) {
  const t = o.t ?? 0;
  const wob = o.wobble ?? 0;
  const P = UREA.atoms.map((a, i) => ({
    ...a,
    x: cx + (a.x + Math.sin(t * 1.6 + i * 1.1) * wob) * k,
    y: cy + (a.y + Math.cos(t * 1.4 + i * 0.9) * wob) * k,
    r: a.r * k,
  }));
  // Bonds, drawn first so the atoms sit on top of them.
  for (const b of UREA.bonds) {
    const A = P[b.a], B = P[b.b];
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    const nx = -(B.y - A.y) / len, ny = (B.x - A.x) / len;
    for (let j = 0; j < b.n; j++) {
      const off = (j - (b.n - 1) / 2) * 7 * k;
      ctx.beginPath();
      ctx.moveTo(A.x + nx * off, A.y + ny * off);
      ctx.lineTo(B.x + nx * off, B.y + ny * off);
      ctx.strokeStyle = mix(c.bgSurface, c.label, 0.45);
      ctx.lineWidth = Math.max(2, 5 * k);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  for (const p of P) {
    const col = elColour(c, p.el);
    ctx.beginPath(); ctx.arc(p.x, p.y + p.r * 0.14, p.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.32); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, p.x - p.r * 0.34, p.y - p.r * 0.4, p.r * 0.3, p.r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.55); ctx.fill();
    if (o.mark?.has(p.el)) {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 4 * k, 0, Math.PI * 2);
      ctx.strokeStyle = c.accent; ctx.lineWidth = Math.max(2, 3 * k); ctx.stroke();
    }
    if (o.faces && p.el !== 'H' && p.r > 9) drawMoleculeFace(ctx, c, p.x, p.y, p.r, t, p.el);
  }
  return P;
}

/** Two eyes, a shine and a small smile: the atoms of a molecule, as characters. */
function drawMoleculeFace(ctx, c, x, y, r, t, el) {
  const er = r * 0.19, ex = r * 0.3, ey = -r * 0.06;
  const blink = Math.sin(t * 0.9 + el.charCodeAt(0)) > 0.965 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * ex, y + ey, er, er * 1.1 * blink);
    ctx.fillStyle = lighten(elColour(c, el), 0.86);
    ctx.fill();
    ellipse(ctx, x + s * ex + er * 0.22, y + ey + er * 0.16, er * 0.55, er * 0.6 * blink);
    ctx.fillStyle = darken(elColour(c, el), 0.72);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.24, r * 0.22, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.strokeStyle = darken(elColour(c, el), 0.7);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.56, y + r * 0.2, r * 0.14, r * 0.08);
    ctx.fillStyle = alpha(lighten(elColour(c, el), 0.3), 0.5);
    ctx.fill();
  }
}

/** The same molecule as inline SVG, for the DOM scene. Local px, k = 1, viewBox 0 0 240 182. */
export function ureaSvg() {
  const X = (x) => (120 + x).toFixed(1);
  const Y = (y) => (92 + y).toFixed(1);
  const bonds = UREA.bonds.map((b) => {
    const A = UREA.atoms[b.a], B = UREA.atoms[b.b];
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    const nx = -(B.y - A.y) / len, ny = (B.x - A.x) / len;
    let out = '';
    for (let j = 0; j < b.n; j++) {
      const off = (j - (b.n - 1) / 2) * 7;
      out += `<line x1="${(+X(A.x + nx * off)).toFixed(1)}" y1="${(+Y(A.y + ny * off)).toFixed(1)}"`
        + ` x2="${(+X(B.x + nx * off)).toFixed(1)}" y2="${(+Y(B.y + ny * off)).toFixed(1)}"/>`;
    }
    return out;
  }).join('');
  const atoms = UREA.atoms.map((a) => `<g class="wl-at wl-at--${a.el.toLowerCase()}" data-el="${a.el}">`
    + `<circle class="wl-shade" cx="${X(a.x)}" cy="${(+Y(a.y) + a.r * 0.14).toFixed(1)}" r="${a.r}"/>`
    + `<circle class="wl-body" cx="${X(a.x)}" cy="${Y(a.y)}" r="${a.r}"/>`
    + `<ellipse class="wl-shine" cx="${(+X(a.x) - a.r * 0.34).toFixed(1)}" cy="${(+Y(a.y) - a.r * 0.4).toFixed(1)}"`
    + ` rx="${(a.r * 0.3).toFixed(1)}" ry="${(a.r * 0.17).toFixed(1)}" transform="rotate(-28 ${X(a.x - a.r * 0.34)} ${Y(a.y - a.r * 0.4)})"/>`
    + '</g>').join('');
  return `<svg class="wl-urea" viewBox="0 0 240 182" role="img" aria-label="The urea molecule: one carbon, one oxygen, two nitrogens, four hydrogens.">`
    + `<g class="wl-bonds">${bonds}</g>${atoms}</svg>`;
}

// -- Crystals ----------------------------------------------------------------

/** One elongated prism, drawn in local px and rotated (no text inside). */
function prism(ctx, len, wid, rot, col) {
  const h = wid / 2;
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(len * 0.8, -h * 0.78);
    ctx.lineTo(len, 0);
    ctx.lineTo(len * 0.8, h * 0.78);
    ctx.lineTo(0, h);
    ctx.closePath();
  };
  ctx.save();
  ctx.rotate(rot);
  shape();
  ctx.translate(0, 3.5);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  ctx.translate(0, -3.5);
  shape();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.42);
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, -h * 0.45);
  ctx.lineTo(len * 0.66, -h * 0.3);
  ctx.strokeStyle = lighten(col, 0.55);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/**
 * A cluster of crystals growing out of (x, y). kind 'urea' draws the needles urea
 * makes; kind 'other' draws the flat plates of some other salt. o: { grow, r, t,
 * seed, col }.
 */
export function drawCrystal(ctx, c, x, y, o = {}) {
  const grow = o.grow ?? 1;
  const r = o.r ?? 30;
  const col = o.col ?? chalk(c, 0.82);
  const rnd = mulberry32(o.seed ?? 11);
  if (grow <= 0.02) return;
  if (o.kind === 'other') {
    for (let i = 0; i < 5; i++) {
      const a = -1.9 + i * 0.62 + (rnd() - 0.5) * 0.3;
      const s = (0.55 + rnd() * 0.5) * grow;
      const px = x + Math.cos(a) * r * 0.42, py = y + Math.sin(a) * r * 0.26;
      const w = r * 0.66 * s;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a * 0.4);
      rr(ctx, -w / 2, -w / 2, w, w, w * 0.2);
      ctx.fillStyle = darken(col, 0.45); ctx.fill();
      ctx.translate(0, -3.5);
      rr(ctx, -w / 2, -w / 2, w, w, w * 0.2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = darken(col, 0.5);
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 4, -w / 2 + 4); ctx.lineTo(w / 2 - 4, -w / 2 + 4);
      ctx.strokeStyle = lighten(col, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.restore();
    }
    return;
  }
  const N = 5;
  for (let i = 0; i < N; i++) {
    const a = -2.75 + i * 0.68 + (rnd() - 0.5) * 0.24;
    const s = Math.min(1, Math.max(0, grow * 1.6 - i * 0.1)) * (0.66 + rnd() * 0.5);
    if (s <= 0.02) continue;
    const px = x + Math.cos(a) * r * 0.14, py = y + Math.sin(a) * r * 0.1;
    ctx.save();
    ctx.translate(px, py);
    prism(ctx, r * s * 0.95, Math.max(7, r * 0.4 * s), a, col);
    ctx.restore();
  }
}

// -- Apparatus ---------------------------------------------------------------

/** The iron stand that holds the retort: a rod, a clamped ring and a foot. */
export function drawStand(ctx, c) {
  const s = LAY.stand;
  const metal = mix(c.waste, c.bgSurface, 0.3);
  // Foot.
  ellipse(ctx, s.x, s.baseY + 4, 42, 9);
  ctx.fillStyle = darken(metal, 0.5); ctx.fill();
  ellipse(ctx, s.x, s.baseY, 42, 9);
  ctx.fillStyle = metal; ctx.fill();
  ellipse(ctx, s.x - 10, s.baseY - 2, 16, 3.5, -0.2);
  ctx.fillStyle = lighten(metal, 0.35); ctx.fill();
  // Rod.
  rr(ctx, s.x - 7, s.ringY - 26, 14, s.baseY - s.ringY + 26, 5);
  ctx.fillStyle = darken(metal, 0.45); ctx.fill();
  rr(ctx, s.x - 7, s.ringY - 26, 11, s.baseY - s.ringY + 26, 5);
  ctx.fillStyle = metal; ctx.fill();
  rr(ctx, s.x - 5, s.ringY - 26, 3.5, s.baseY - s.ringY + 26, 2);
  ctx.fillStyle = lighten(metal, 0.4); ctx.fill();
  // The arm out to the ring, and the ring itself.
  ctx.beginPath();
  ctx.moveTo(s.x, s.ringY);
  ctx.lineTo(LAY.retort.x - 30, s.ringY);
  ctx.strokeStyle = darken(metal, 0.4);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = metal;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ellipse(ctx, LAY.retort.x - 6, s.ringY + 5, 44, 13);
  ctx.strokeStyle = darken(metal, 0.45);
  ctx.lineWidth = 6;
  ctx.stroke();
  ellipse(ctx, LAY.retort.x - 6, s.ringY, 44, 13);
  ctx.strokeStyle = metal;
  ctx.lineWidth = 4;
  ctx.stroke();
  ellipse(ctx, LAY.retort.x - 18, s.ringY - 4, 20, 4, -0.15);
  ctx.fillStyle = lighten(metal, 0.4); ctx.fill();
}

/** An alcohol lamp under the retort. on: light the wick. */
export function drawBurner(ctx, c, on, t) {
  const b = LAY.burner;
  const h = 58, w = 62;
  ellipse(ctx, b.x, b.baseY + 3, w * 0.55, 8);
  ctx.fillStyle = darken(c.bgDeep, 0.3); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(b.x - w / 2, b.baseY);
  ctx.lineTo(b.x - w / 2 + 12, b.baseY - h);
  ctx.lineTo(b.x + w / 2 - 12, b.baseY - h);
  ctx.lineTo(b.x + w / 2, b.baseY);
  ctx.closePath();
  ctx.fillStyle = darken(c.glass, 0.3); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(b.x - w / 2 + 5, b.baseY);
  ctx.lineTo(b.x - w / 2 + 15, b.baseY - h + 5);
  ctx.lineTo(b.x + w / 2 - 15, b.baseY - h + 5);
  ctx.lineTo(b.x + w / 2 - 5, b.baseY);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.2); ctx.fill();
  // The spirit inside, with a level surface.
  const top = b.baseY - h * 0.52;
  ctx.beginPath();
  ctx.moveTo(b.x - w / 2 + 9, b.baseY - 4);
  ctx.lineTo(b.x - w / 2 + 14, top);
  ctx.lineTo(b.x + w / 2 - 14, top);
  ctx.lineTo(b.x + w / 2 - 9, b.baseY - 4);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.5); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(b.x - w / 2 + 9, b.baseY - 4);
  ctx.lineTo(b.x - w / 2 + 14, top);
  ctx.lineTo(b.x + w / 2 - 14, top);
  ctx.lineTo(b.x + w / 2 - 9, b.baseY - 4);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.5); ctx.fill();
  rr(ctx, b.x - 9, b.baseY - h - 12, 18, 14, 4);
  ctx.fillStyle = darken(c.waste, 0.3); ctx.fill();
  rr(ctx, b.x - 9, b.baseY - h - 15, 18, 14, 4);
  ctx.fillStyle = mix(c.waste, c.bgSurface, 0.25); ctx.fill();
  if (on) drawFlame(ctx, c, b.x, b.baseY - h - 20, 0.95, t);
}

/**
 * Wohler's retort: a round body, a straight neck, and what is inside it.
 * o: { melt, boil, crystals, kind, aura, t, grow } - melt and boil are 0..1,
 * crystals is 0..1 and kind is 'urea' or 'other'.
 */
export function drawRetort(ctx, c, o = {}) {
  const R = LAY.retort.R, x = LAY.retort.x, y = LAY.retort.y;
  const a = (-56 * Math.PI) / 180;
  const p0 = { x: x + Math.cos(a) * R * 0.9, y: y + Math.sin(a) * R * 0.9 };
  const p1 = { x: p0.x + Math.cos(a) * R * 1.15, y: p0.y + Math.sin(a) * R * 1.15 };
  const nw = R * 0.22;
  const edge = alpha(c.glass, 0.92);
  const inner = mix(c.bgDeep, c.glass, 0.16);
  const neck = () => {
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineCap = 'round';
    ctx.strokeStyle = edge;
    ctx.lineWidth = nw + 6;
    ctx.stroke();
    ctx.strokeStyle = inner;
    ctx.lineWidth = nw;
    ctx.stroke();
  };
  neck();
  ctx.beginPath(); ctx.arc(x, y, R + 5, 0, Math.PI * 2);
  ctx.fillStyle = edge; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fillStyle = inner; ctx.fill();

  // Contents, clipped to the body.
  const melt = o.melt ?? 0, crystals = o.crystals ?? 0, kind = o.kind ?? 'urea';
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, R - 2, 0, Math.PI * 2); ctx.clip();
  if (melt <= 0.05) {
    // The white mineral salt, a mound of powder.
    ellipse(ctx, x, y + R * 0.72, R * 0.66, R * 0.3);
    ctx.fillStyle = darken(chalk(c, 0.6), 0.25); ctx.fill();
    ellipse(ctx, x, y + R * 0.66, R * 0.66, R * 0.3);
    ctx.fillStyle = chalk(c, 0.66); ctx.fill();
    ellipse(ctx, x - R * 0.2, y + R * 0.52, R * 0.22, R * 0.08, -0.4);
    ctx.fillStyle = lighten(chalk(c, 0.8), 0.4); ctx.fill();
  } else {
    const level = y + R * 0.3 - R * 0.42 * crystals;
    const liq = kind === 'other' ? mix(c.bgDeep, c.s5, 0.5) : mix(c.bgDeep, c.warning, 0.5);
    ctx.fillStyle = liq;
    ctx.fillRect(x - R, level, R * 2, R * 2);
    ctx.fillStyle = lighten(liq, 0.3);
    ctx.fillRect(x - R, level, R * 2, 3);
    if (o.boil > 0.02) {
      ctx.strokeStyle = mix(liq, c.label, 0.5);
      ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const ph = ((o.t ?? 0) * 0.7 + i * 0.143) % 1;
        const by = y + R * 0.94 - ph * (R * 0.94 - level);
        ctx.beginPath();
        ctx.arc(x + Math.sin(i * 2.3) * R * 0.5, by, 1.8 + (i % 3), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (crystals > 0.02) {
      drawCrystal(ctx, c, x, y + R * 0.62, {
        grow: o.grow ?? crystals, r: R * (kind === 'other' ? 0.8 : 0.62), kind, t: o.t,
        seed: 7, col: kind === 'other' ? mix(chalk(c, 0.98), c.s5, 0.16) : chalk(c, 0.95),
      });
    }
  }
  ctx.restore();

  // Glass highlights: one arc on the body, one along the neck.
  ctx.beginPath();
  ctx.arc(x, y, R * 0.76, Math.PI * 1.12, Math.PI * 1.4);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.62), 0.85);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p0.x + 3, p0.y - nw * 0.4);
  ctx.lineTo(p1.x + 3, p1.y - nw * 0.4);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.62), 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  // The lip.
  const lip = a + Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(p1.x - Math.cos(lip) * (nw / 2 + 4), p1.y - Math.sin(lip) * (nw / 2 + 4));
  ctx.lineTo(p1.x + Math.cos(lip) * (nw / 2 + 4), p1.y + Math.sin(lip) * (nw / 2 + 4));
  ctx.strokeStyle = edge;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();

  // The "vital force" aura: a shimmer at the mouth, and nothing else.
  if (o.aura > 0.01) {
    ctx.save();
    ctx.globalAlpha = o.aura;
    for (let i = 0; i < 7; i++) {
      const ph = ((o.t ?? 0) * 0.9 + i * 0.143) % 1;
      const rr2 = R * (0.5 + ph * 0.9);
      const ang = -1.6 + i * 0.5;
      sparkle(ctx, p1.x + Math.cos(ang) * rr2 * 0.8, p1.y + Math.sin(ang) * rr2 * 0.8, 4 + 5 * (1 - ph), c.warning);
    }
    ctx.restore();
  }
  return { mouth: p1, neckWidth: nw };
}

/**
 * A bench thermometer. temp is the reading in C, drawn as a column; the 133 C
 * line is marked in the accent colour. The chip that shows the number is the
 * scene's business (it holds the value at event boundaries).
 */
export function drawThermo(ctx, c, temp, t, o = {}) {
  const th = LAY.thermo;
  const top = th.top, base = th.base;
  const h = base - top;
  const frac = (v) => Math.max(0, Math.min(1, (v - th.lo) / (th.hi - th.lo)));
  // The case.
  rr(ctx, th.x - 13, top - 16, 26, h + 22, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  rr(ctx, th.x - 13, top - 19, 26, h + 22, 10);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.34); ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  // Scale ticks and numbers on the left of the tube.
  for (let v = 0; v <= 200; v += 20) {
    const y = base - frac(v) * h;
    const major = v % 100 === 0;
    ctx.beginPath();
    ctx.moveTo(th.x - 11, y);
    ctx.lineTo(th.x - (major ? 19 : 15), y);
    ctx.strokeStyle = major ? c.labelMuted : mix(c.labelMuted, c.bgSurface, 0.4);
    ctx.lineWidth = major ? 3 : 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (major) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(v), th.x - 24, y);
    }
  }
  // The 133 C mark, the line this whole lesson turns on.
  const my = base - frac(LAB.MP) * h;
  ctx.beginPath();
  ctx.moveTo(th.x - 21, my);
  ctx.lineTo(th.x + 13, my);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  // The glass tube and the column.
  rr(ctx, th.x - 4, top - 6, 8, h + 6, 4);
  ctx.fillStyle = mix(c.bgDeep, c.label, 0.1); ctx.fill();
  const fy = base - frac(temp) * h;
  ctx.save();
  rr(ctx, th.x - 4, top - 6, 8, h + 6, 4);
  ctx.clip();
  ctx.fillStyle = o.hot ? c.s6 : c.accent;
  ctx.fillRect(th.x - 4, fy, 8, base - fy + 6);
  ctx.restore();
  ctx.beginPath(); ctx.arc(th.x, base, 13, 0, Math.PI * 2);
  ctx.fillStyle = darken(o.hot ? c.s6 : c.accent, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(th.x, base - 3, 13, 0, Math.PI * 2);
  ctx.fillStyle = o.hot ? c.s6 : c.accent; ctx.fill();
  // The stand the thermometer sits in.
  rr(ctx, th.x - 17, base + 10, 34, 12, 5);
  ctx.fillStyle = darken(c.waste, 0.3); ctx.fill();
  rr(ctx, th.x - 17, base + 7, 34, 12, 5);
  ctx.fillStyle = mix(c.waste, c.bgSurface, 0.3); ctx.fill();
  return { markY: my, markX: th.x };
}

/** A watch glass on the bench: a shallow bowl seen from slightly above. */
export function drawDish(ctx, c, cx, baseY, rx, o = {}) {
  const rimY = baseY - 24;
  ellipse(ctx, cx, baseY + 3, rx, 10);
  ctx.fillStyle = darken(c.bgDeep, 0.35); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - rx, rimY);
  ctx.lineTo(cx - rx * 0.7, baseY);
  ctx.lineTo(cx + rx * 0.7, baseY);
  ctx.lineTo(cx + rx, rimY);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.8); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - rx + 5, rimY);
  ctx.lineTo(cx - rx * 0.7 + 6, baseY - 4);
  ctx.lineTo(cx + rx * 0.7 - 6, baseY - 4);
  ctx.lineTo(cx + rx - 5, rimY);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.2); ctx.fill();
  ellipse(ctx, cx, rimY, rx, 13);
  ctx.fillStyle = alpha(c.glass, 0.9); ctx.fill();
  ellipse(ctx, cx, rimY + 2, rx - 5, 11);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.24); ctx.fill();
  if (o.grow > 0.02) {
    drawCrystal(ctx, c, cx, rimY + 1, {
      grow: o.grow, r: rx * 0.78, kind: o.kind ?? 'urea', t: o.t, seed: 21,
      col: o.kind === 'other' ? mix(chalk(c, 0.95), c.s5, 0.3) : chalk(c, 0.95),
    });
  }
  ellipse(ctx, cx - rx * 0.34, rimY - 3, rx * 0.2, 4, -0.3);
  ctx.fillStyle = alpha(lighten(c.glass, 0.6), 0.7); ctx.fill();
}

// -- The cut-away frame ------------------------------------------------------

/**
 * The magnified window the Lens admits is a drawing. o: { age, title, foot }.
 * Drawn as a filled rim (not a thin stroke) around an opaque inner panel.
 */
export function drawCutaway(ctx, c, o = {}) {
  const k = LAY.cut;
  const s = o.age == null ? 1 : Math.max(0.001, Math.min(1, outBackLocal(o.age / 0.4)));
  ctx.save();
  ctx.globalAlpha *= s;
  ctx.translate(k.x + k.w / 2, k.y + k.h / 2);
  ctx.scale(0.82 + 0.18 * s, 0.82 + 0.18 * s);
  ctx.translate(-(k.x + k.w / 2), -(k.y + k.h / 2));
  rr(ctx, k.x, k.y + 5, k.w, k.h, 12);
  ctx.fillStyle = darken(c.bgDeep, 0.35); ctx.fill();
  rr(ctx, k.x, k.y, k.w, k.h, 12);
  ctx.fillStyle = c.accent; ctx.fill();
  rr(ctx, k.x + 4, k.y + 4, k.w - 8, k.h - 8, 9);
  ctx.fillStyle = mix(c.bgDeep, c.accent, 0.08); ctx.fill();
  ctx.restore();
  return { cx: k.x + k.w / 2, top: k.y + 4, bottom: k.y + k.h - 4, left: k.x + 4, right: k.x + k.w - 4 };
}

function outBackLocal(t) {
  const u = Math.max(0, Math.min(1, t));
  const s = 1.70158, x = u - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
}

/** A tick in a filled disc: the mark the checks earn. */
export function drawTick(ctx, c, x, y, r, col) {
  const g = col ?? c.good;
  ctx.beginPath(); ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(g, 0.32); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y + r * 0.02);
  ctx.lineTo(x - r * 0.1, y + r * 0.4);
  ctx.lineTo(x + r * 0.5, y - r * 0.36);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** A cross in a filled disc: what the vital world does to a thing. */
export function drawCross(ctx, c, x, y, r, col) {
  const g = col ?? c.bad;
  ctx.beginPath(); ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(g, 0.32); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.38, y - r * 0.38); ctx.lineTo(x + r * 0.38, y + r * 0.38);
  ctx.moveTo(x + r * 0.38, y - r * 0.38); ctx.lineTo(x - r * 0.38, y + r * 0.38);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// -- The run model -----------------------------------------------------------

/**
 * The bench model: a dish of white mineral salt, a burner under it, and a
 * thermometer. heat() melts it, cool() brings the temperature down through
 * 133 C, where crystals of urea appear. kind 'other' is the vital world, where
 * the same heat gives a different salt.
 *
 * step(d) returns the name of a phase that just ended ('melt', 'hot', 'crystals',
 * 'done'), so the scene can log one number per event. busy is true only while
 * the run is really moving.
 */
export class Flask {
  constructor(kind = 'urea') {
    this.kind = kind;
    this.reset();
  }

  reset() {
    this.phase = 'cold';        // cold | heat | hot | cool | done
    this.p = 0;                 // progress through the current phase, 0..1
    this.temp = LAB.ROOM;
    this.melt = 0;
    this.boil = 0;
    this.crystals = 0;
    this.growAge = null;        // seconds since the first needle appeared
    this._auto = false;         // heat hands straight over to cool
    this.reading = LAB.ROOM;    // the held number the chip shows
    this.burner = false;
  }

  get done() { return this.phase === 'done'; }

  /** True while the heat is running unattended and will cool itself. */
  get auto() { return this._auto; }
  get busy() { return this.phase === 'heat' || this.phase === 'cool'; }
  /** Can the learner start the next step? */
  get canHeat() { return this.phase === 'cold'; }
  get canCool() { return this.phase === 'hot'; }
  get hasCrystals() { return this.crystals > 0.01; }

  /** Heat, then cool itself: the beat-3 rerun is one press. */
  heatAndCool() {
    this._auto = true;
    return this.heat();
  }

  heat() {
    if (!this.canHeat) return false;
    this.phase = 'heat';
    this.p = 0;
    this.burner = true;
    this.reading = LAB.ROOM;
    return true;
  }

  cool() {
    if (!this.canCool) return false;
    this.phase = 'cool';
    this.p = 0;
    this.burner = false;
    this.reading = LAB.HOT;
    return true;
  }

  step(d) {
    const rate = this._auto ? 0.7 : 1;   // the unattended rerun is quicker to sit through
    if (this.phase === 'heat') {
      this.p = Math.min(1, this.p + d / (RUN.heat * rate));
      this.temp = LAB.ROOM + (LAB.HOT - LAB.ROOM) * this.p;
      this.melt = Math.max(0, Math.min(1, (this.temp - LAB.ROOM) / 24));
      this.boil = this.temp > LAB.SALT_MP ? Math.min(1, (this.temp - LAB.SALT_MP) / 8) : 0;
      if (this.p >= 1) {
        this.phase = 'hot';
        this.p = 0;
        this.temp = LAB.HOT;
        this.melt = 1;
        this.boil = 0.35;
        this.reading = LAB.HOT;
        if (this._auto) { this.phase = 'cool'; this.p = 0; }
        return 'hot';
      }
      return null;
    }
    if (this.phase === 'cool') {
      this.p = Math.min(1, this.p + d / (RUN.cool * rate));
      this.temp = LAB.HOT + (LAB.ROOM - LAB.HOT) * this.p;
      this.boil = 0;
      const ev = [];
      // Nucleation: the first needle appears as the melt drops through 133 C.
      if (this.growAge == null && this.temp <= LAB.MP) {
        this.growAge = 0;
        this.reading = LAB.MP;
        ev.push('crystals');
      }
      if (this.growAge != null) {
        this.growAge = Math.min(RUN.grow / rate, this.growAge + d);
        this.crystals = this.growAge / RUN.grow;
        this.melt = 0.35 + 0.65 * this.crystals;
      }
      if (this.p >= 1) {
        this.phase = 'done';
        this.p = 1;
        this.temp = LAB.ROOM;
        this.growAge = RUN.grow;
        this.crystals = 1;
        this.melt = 0.35;
        this.reading = LAB.ROOM;
        ev.push('done');
      }
      return ev.length ? ev.join('+') : null;
    }
    return null;
  }

  /** What the crystal cluster should look like right now. */
  drawOptions(t) {
    return {
      melt: this.melt, boil: this.boil, crystals: this.crystals, grow: this.crystals,
      kind: this.kind, t,
    };
  }
}

/**
 * The melting-point check: sweep the thermometer up through 133 C and back while
 * both crystals melt away and grow again. step(d) returns 'done' at the end;
 * melt is 0..1, the fraction of each crystal that has gone.
 */
export class MeltPointCheck {
  constructor() { this.t = 0; this.on = false; this.melt = 0; this.swept = false; this.ended = false; }

  get busy() { return this.on; }

  start() {
    if (this.on) return false;
    this.t = 0; this.on = true; this.swept = false; this.ended = false; this.melt = 0;
    return true;
  }

  step(d) {
    if (!this.on) return null;
    this.t += d;
    const u = Math.min(1, this.t / RUN.mpDemo);
    // Up to 160 C over the first half, back down over the second.
    this.temp = u < 0.5 ? LAB.ROOM + (160 - LAB.ROOM) * (u / 0.5) : 160 - (160 - LAB.ROOM) * ((u - 0.5) / 0.5);
    const over = this.temp > LAB.MP;
    this.melt = over ? Math.min(1, (this.temp - LAB.MP) / 6) : 0;
    if (over && this.t > RUN.mpDemo * 0.5) this.swept = true;
    if (u >= 1) {
      this.on = false; this.melt = 0; this.temp = LAB.ROOM; this.ended = true;
      return 'done';
    }
    return null;
  }
}

// -- Shared furniture --------------------------------------------------------

/** The warm kitchen wall and the bench this lesson's things stand on. */
export function drawBench(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 8, LAY.shelfY + 14, LAY.shelfY);
}

/** One row of the record card: a label on the left, a value on the right. */
export function cardRow(ctx, c, x, y, w, label, value, o = {}) {
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
  ctx.fillStyle = o.col ?? c.label;
  ctx.font = font(c, 800, o.size ?? 15, o.display);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w, y);
}

/** The frame of the record card, with a badge. */
export function drawRecordCard(ctx, c, title) {
  const k = LAY.card;
  rr(ctx, k.x, k.y + 5, k.w, k.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  rr(ctx, k.x, k.y, k.w, k.h, 11);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, title, k.x + 15, k.y + 2, { bg: c.accent, size: 14, align: 'left' });
  return k;
}

// -- The vital world ---------------------------------------------------------

/** The five things a world without a vital force could not make. */
export const LOST = [
  { id: 'sugar', name: 'sugar', kind: 'cube', note: '' },
  { id: 'medicine', name: 'medicine', kind: 'tablet', note: 'no paracetamol' },
  { id: 'vitamin', name: 'vitamins', kind: 'capsule', note: 'no synthetic vitamin C' },
  { id: 'plastic', name: 'plastic', kind: 'bottle', note: '' },
  { id: 'dye', name: 'dye', kind: 'drop', note: '' },
];

/** Where each one has to come from instead, when it cannot be made. */
export const HARVEST = ['cane', 'oil seeds', 'herbs'];

/**
 * The five marks, one about every second. started: how many are crossed so far
 * (the one just crossed is the newest, so the caller can pop it); progress: 0..1
 * along the 1828-today line. step(d) returns 'done' at the end.
 */
export class WorldSweep {
  constructor() { this.reset(); }

  reset() { this.t = 0; this.on = false; this.ended = false; }

  get busy() { return this.on; }
  get started() { return this.on || this.ended ? Math.min(LOST.length, Math.floor(this.t / 0.95) + 1) : 0; }
  get progress() { return Math.min(1, this.t / (LOST.length * 0.95)); }

  start() {
    if (this.on || this.ended) return false;
    this.reset();
    this.on = true;
    return true;
  }

  step(d) {
    if (!this.on) return null;
    this.t += d;
    if (this.t >= LOST.length * 0.95) {
      this.on = false;
      this.ended = true;
      return 'done';
    }
    return null;
  }
}

/**
 * One of the five things, as a small piece of apparatus. kind: cube, tablet,
 * capsule, sack, bottle, drop. o: { ghost } 1 = it does not exist in this world,
 * so it is drawn as a dashed outline only.
 */
export function drawThing(ctx, c, kind, x, y, s, o = {}) {
  const ghost = o.ghost ?? 0;
  const col = mix(c.bgSurface, c.labelMuted, 0.72);
  const edge = c.accent;
  const fill = ghost < 0.5 ? col : mix(c.bgSurface, c.stroke, 0.4);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (ghost > 0.5) ctx.setLineDash([4, 4]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = edge;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const cush = (fn) => {
    ctx.save(); ctx.translate(0, 3); fn(); ctx.restore();
  };
  if (kind === 'cube') {
    cush(() => { rr(ctx, -12, -12, 24, 24, 5); ctx.fillStyle = darken(fill, 0.3); ctx.fill(); });
    rr(ctx, -12, -12, 24, 24, 5);
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(12, -4);
    ctx.strokeStyle = darken(fill, 0.25); ctx.stroke();
  } else if (kind === 'tablet') {
    cush(() => { ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fillStyle = darken(fill, 0.3); ctx.fill(); });
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 8);
    ctx.strokeStyle = darken(fill, 0.35); ctx.stroke();
  } else if (kind === 'capsule') {
    // A capsule, not another tablet: it has to read as different from the
    // medicine two rows above it.
    cush(() => { ellipse(ctx, 0, 3, 16, 8, -0.55); ctx.fillStyle = darken(fill, 0.3); ctx.fill(); });
    ellipse(ctx, 0, 0, 16, 8, -0.55);
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, -6.6); ctx.lineTo(-2.5, 6.6);
    ctx.strokeStyle = darken(fill, 0.35); ctx.stroke();
  } else if (kind === 'sack') {
    cush(() => { rr(ctx, -11, -13, 22, 26, 4); ctx.fillStyle = darken(fill, 0.3); ctx.fill(); });
    rr(ctx, -11, -13, 22, 26, 4);
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
    rr(ctx, -6, -17, 12, 6, 2);
    ctx.fillStyle = darken(fill, 0.2); ctx.fill(); ctx.stroke();
    for (const [dx, dy] of [[-4, 2], [4, 6], [-3, 9]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = darken(fill, 0.4); ctx.fill();
    }
  } else if (kind === 'bottle') {
    cush(() => { rr(ctx, -9, -8, 18, 21, 5); ctx.fillStyle = darken(fill, 0.3); ctx.fill(); });
    rr(ctx, -9, -8, 18, 21, 5);
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
    rr(ctx, -4, -17, 8, 10, 2);
    ctx.fillStyle = darken(fill, 0.15); ctx.fill(); ctx.stroke();
  } else {
    cush(() => { blob(ctx, 0, 3, 10, 13, 6, 0.08, 0); ctx.fillStyle = darken(fill, 0.3); ctx.fill(); });
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.bezierCurveTo(9, -3, 11, 2, 11, 6);
    ctx.arc(0, 6, 11, 0, Math.PI);
    ctx.bezierCurveTo(-11, 2, -9, -3, 0, -14);
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}
