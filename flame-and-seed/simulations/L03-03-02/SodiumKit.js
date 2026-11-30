/**
 * SodiumKit - the sodium-in-a-jar model's shared drawing and its run (lesson
 * L03-03-02, Book III.2): the gas jar, the soft silvery lump, the yellow sodium
 * flame, the white smoke and the white crust, the magnified cut-away with its
 * Bohr atom characters and the blue electron that leaves one and lands on the
 * other, the product lattice in the right ratio, and the Burn run itself.
 *
 * Built on shared/TugKit.js (ATOMS, atomCol - so sodium and chlorine look like
 * the Tug-of-War atoms the learner already knows) and shared/LabKit.js (the
 * glass jar and the tile it stands on, so the jar is the same jar as everywhere
 * else in the course). Re-exports TugKit, so a scene imports one module.
 *
 * Facts the model holds to, and the numbers the lesson uses:
 *   sodium loses its one outer electron to whatever gas is in the jar;
 *   4 Na + O2 gives 2 Na2O (sodium oxide, white), 2 Na + Cl2 gives 2 NaCl
 *   (salt, white), so the lattice is 2 Na+ : 1 O2- or 1 Na+ : 1 Cl-;
 *   in an empty jar there is nothing to take the electron, so the lump only
 *   melts: no flame, no white smoke, no crust;
 *   sodium's flame is yellow, and the burn is slowed a hundred times here.
 *
 * Labels are chips only. Every colour is a theme token or a mix/alpha of one.
 * The pale crystal tone is derived from labelMuted, so salt reads white in both
 * themes.
 */
import {
  pill, rr, ellipse, blob, font, mix, alpha, darken, lighten, mulberry32,
  drawWall, drawShelf, W, H,
} from '../shared/TugKit.js';
import { jarBox, drawJar, drawTile } from '../shared/LabKit.js';
import { ATOMS, atomCol } from '../shared/TugKit.js';

export * from '../shared/TugKit.js';

/** Iron and copper, for the last beat's examples. The course table stops at bromine. */
export const EXTRA = {
  Fe: { name: 'iron', shells: [2, 8, 14, 2] },
  Cu: { name: 'copper', shells: [2, 8, 18, 1] },
};
/** Body colour for the atoms the course table does not carry. */
export const EXTRA_COL = { Fe: 's4', Cu: 's8' };

/** The three jars the lesson burns sodium in. */
export const GASES = {
  oxygen: {
    key: 'oxygen', sym: 'O', label: 'oxygen', di: 'O2', colourless: true,
    per: 2, product: 'sodium oxide', tag: 'white oxide', ratio: '2 sodium : 1 oxide',
    seq: ['Na', 'Na', 'O', 'Na', 'Na', 'O'], note: 'oxygen takes 2',
  },
  chlorine: {
    key: 'chlorine', sym: 'Cl', label: 'chlorine', di: 'Cl2', colourless: false,
    per: 1, product: 'salt', tag: 'white salt', ratio: '1 sodium : 1 chloride',
    seq: ['Na', 'Cl', 'Na', 'Cl', 'Na', 'Cl'], note: 'chlorine takes 1',
  },
  none: {
    key: 'none', sym: null, label: 'no gas', di: null, colourless: true,
    per: 0, product: 'nothing', tag: 'no flame', ratio: 'nothing forms',
    seq: null, note: 'nothing to take from',
  },
};

/** The slow-motion factor the Lens card names. */
export const SLOWDOWN = 100;

/** Pale crystal white, from a token, so salt and smoke read white in both themes. */
export function saltCol(c) { return lighten(c.label, 0.86); }

/** A chip fill that reads as this gas. Series and state tokens only: a chip's ink is bgDeep. */
export function gasChip(c, key) {
  return key === 'oxygen' ? c.s6 : key === 'chlorine' ? c.mold : c.labelMuted;
}

// -- The lump, the flame, the smoke, the crust -----------------------------------------

/** A sodium lump: a soft blob with a cushion shade and a highlight. o: { melt, dull, face } */
export function drawLump(ctx, c, x, y, r, o = {}) {
  const m = o.melt ?? 0;
  const rx = r * (1 + 0.46 * m), ry = r * (1 - 0.4 * m);
  const col = o.dull ? mix(c.labelMuted, c.bgSurface, 0.2) : mix(c.labelMuted, c.glass, 0.5);
  blob(ctx, x, y + 4, rx, ry, 7, 0.06, 0.7);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y, rx, ry, 7, 0.06, 0.7);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - rx * 0.3, y - ry * 0.42, rx * 0.32, ry * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (o.face !== false && r >= 18) {
    const ink = darken(col, 0.6);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * rx * 0.3, y - ry * 0.05, Math.max(1.6, r * 0.07), 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    if (o.dull) ctx.arc(x, y + ry * 0.34, r * 0.16, 1.15 * Math.PI, 1.85 * Math.PI);
    else ctx.arc(x, y + ry * 0.16, r * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** The sodium flame: yellow, two tones plus a faint halo (it really glows). */
export function drawSodiumFlame(ctx, c, x, y, s, t) {
  const f = 1 + 0.09 * Math.sin(t * 21) + 0.05 * Math.sin(t * 33);
  const tear = (w, h) => {
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo(w, -h * 0.35, w * 0.8, -h * 0.1);
    ctx.arc(0, -h * 0.1, w * 0.8, 0, Math.PI);
    ctx.quadraticCurveTo(-w, -h * 0.35, 0, -h);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s * f);
  ctx.beginPath();
  ctx.arc(0, -8, 22, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.warning, 0.15);
  ctx.fill();
  tear(12, 34);
  ctx.fillStyle = c.warning;
  ctx.fill();
  tear(7, 20);
  ctx.fillStyle = lighten(c.s2, 0.3);
  ctx.fill();
  tear(3.4, 11);
  ctx.fillStyle = saltCol(c);
  ctx.fill();
  ctx.restore();
}

/** White smoke, t-driven so it never parks the loop. k fades it out. */
export function drawSmoke(ctx, c, x, y, t, k, spread = 46, rise0 = 122) {
  if (k <= 0.01) return;
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const u = (t * 0.6 + i / 7) % 1;
    const rise = u * rise0;
    const px = x + Math.sin(u * 5 + i * 2.1) * (6 + u * spread * 0.45);
    const py = y - rise;
    const r = 5 + u * 10;
    ctx.globalAlpha = k * (1 - u) * 0.92;
    blob(ctx, px, py, r, r * 0.85, 6, 0.12, i + t * 0.6);
    ctx.fillStyle = lighten(c.labelMuted, 0.88);
    ctx.fill();
  }
  ctx.restore();
}

/** The white crust of product on the jar walls. `spec` is the seeded speckle list. */
export function drawCrust(ctx, c, box, k, spec) {
  if (k <= 0.01) return;
  const col = saltCol(c);
  const x0 = box.x0 + 11, x1 = box.x1 - 11, y1 = box.y1 - 13;
  const disc = (px, py, pr) => {
    ctx.beginPath();
    ctx.arc(px, py + 2, pr, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  };
  // The bed of product on the floor: overlapping lumps, not a flat block.
  for (let i = 0; i < 10; i++) {
    const s = spec[i];
    const pr = 9 + s.r * 2.4;
    const px = x0 + 4 + ((i + 0.5) / 10) * (x1 - x0 - 8);
    const py = y1 - pr * 0.3 - k * (4 + s.y * 26);
    disc(px, py, pr);
  }
  // Crystals speckling the glass, climbing as the coating thickens.
  const n = Math.round((spec.length - 10) * Math.min(1, k * 1.4));
  const top = y1 - 40;
  for (let i = 0; i < n; i++) {
    const s = spec[i + 10];
    const left = s.x < 0.5;
    const px = left ? x0 + 4 + s.y * 8 : x1 - 4 - s.y * 8;
    const py = top - s.y * (top - box.y0 - 26);
    if (py < box.y0 + 24) continue;
    disc(px, py, s.r);
  }
}

/** A gas molecule drawn as a character: two touching spheres and their bond. */
export function drawDiatomic(ctx, c, sym, x, y, s, a = 1) {
  const col = atomCol(c, sym);
  const r = 8 * s;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y);
  ctx.lineTo(x + r * 0.55, y);
  ctx.stroke();
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + sgn * r * 0.62, y + 1.5, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + sgn * r * 0.62, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

// -- Atoms, electrons, the cut-away -------------------------------------------------------

/** A blue electron dot: cushion, flat fill, highlight, and a halo while it travels. */
export function electron(ctx, c, x, y, r = 5, o = {}) {
  if (o.glow) {
    ctx.beginPath();
    ctx.arc(x, y, r * 2.8, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s1, 0.17);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s1, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.32, r * 0.3, r * 0.2, -0.5);
  ctx.fillStyle = lighten(c.s1, 0.6);
  ctx.fill();
}

/** The plus or minus a pill must carry, as a single sign. */
export function signMark(v) { return v > 0 ? '+' : '\u2212'; }

/**
 * A Bohr atom as a character: nucleus with a face, shells, electron dots.
 * o: { r0, dr, outer, held (0..1: the outer electron's distance off its shell),
 *      filled (electrons gained), charge, mood, face, label }
 */
export function drawIonAtom(ctx, c, sym, x, y, t, o = {}) {
  const a = ATOMS[sym] ?? EXTRA[sym];
  if (!a) return;
  const col = o.col ?? (EXTRA_COL[sym] ? c[EXTRA_COL[sym]] : atomCol(c, sym));
  const r0 = o.r0 ?? 20, dr = o.dr ?? 15, nuc = o.nucleus ?? 14;
  const shells = a.shells;
  const n = shells.length;
  const held = o.held ?? 0;
  const ROut = r0 + (n - 1) * dr;
  for (let i = 0; i < n; i++) {
    const R = r0 + i * dr;
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, 0.42);
    ctx.lineWidth = 2;
    ctx.stroke();
    let m = Math.min(shells[i], 8);
    if (i === n - 1 && o.filled) m = Math.min(8, m + o.filled);
    for (let j = 0; j < m; j++) {
      const ang = (j / m) * Math.PI * 2 + t * (0.34 - i * 0.06) + i * 0.8;
      if (i === n - 1 && j === 0 && held > 0) continue;
      const Rj = i === n - 1 && j === 0 ? R + held * 22 : R;
      electron(ctx, c, x + Math.cos(ang) * Rj, y + Math.sin(ang) * Rj, i === n - 1 ? 4.6 : 3.6,
        { });
    }
  }
  // Nucleus: cushion, flat fill, highlight, a small face.
  ctx.beginPath();
  ctx.arc(x, y + 2.5, nuc, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, nuc, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - nuc * 0.34, y - nuc * 0.42, nuc * 0.3, nuc * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (o.sym) {
    const pw = Math.max(20, nuc * 1.6);
    rr(ctx, x - pw / 2, y - pw / 2, pw, pw, pw / 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = darken(col, 0.88);
    ctx.font = font(c, 800, Math.max(14, Math.round(nuc * 0.95)), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, x, y);
  } else if (o.face !== false && nuc >= 12) {
    const ink = darken(col, 0.78);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * nuc * 0.32, y - nuc * 0.06, nuc * 0.1, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    if (o.mood === 'happy') ctx.arc(x, y + nuc * 0.2, nuc * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (o.mood === 'worry') ctx.arc(x, y + nuc * 0.42, nuc * 0.2, 1.2 * Math.PI, 1.8 * Math.PI);
    else ctx.ellipse(x, y + nuc * 0.3, nuc * 0.15, nuc * 0.11, 0, 0, Math.PI * 2);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (o.label) pill(ctx, c, o.label, x, y + ROut + 21, { bg: col, size: 14 });
  if (o.charge) {
    pill(ctx, c, o.charge, x, y - ROut - 12,
      { bg: o.charge.includes('+') ? c.s6 : c.s1, size: 14 });
  }
}

/** The product lattice: a row of alternating ions, in the ratio the reaction needs. */
export function drawLattice(ctx, c, x, y, gasKey, o = {}) {
  const g = GASES[gasKey];
  if (!g.seq) {
    pill(ctx, c, 'no lattice', x, y, { bg: c.labelMuted, size: 15 });
    return;
  }
  const s = o.scale ?? 1, pitch = 34 * s, r = 13 * s;
  const x0 = x - ((g.seq.length - 1) * pitch) / 2;
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < g.seq.length - 1; i++) {
    ctx.moveTo(x0 + i * pitch, y);
    ctx.lineTo(x0 + (i + 1) * pitch, y);
  }
  ctx.stroke();
  g.seq.forEach((sym, i) => {
    const col = atomCol(c, sym);
    const px = x0 + i * pitch;
    ctx.beginPath();
    ctx.arc(px, y + 2.5, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, px - r * 0.32, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    const pw = Math.max(20, Math.min(28, r * 1.8));
    rr(ctx, px - pw / 2, y - pw / 2, pw, pw, pw / 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = darken(col, 0.9);
    ctx.font = font(c, 800, Math.max(14, Math.round(15 * s)), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, px, y);
  });
  ctx.restore();
  pill(ctx, c, g.ratio, x, y + r + 26, { bg: saltCol(c), ink: c.bgDeep, size: 14 });
}

/** The brass rim and glass window of the cut-away. */
export function drawCutawayFrame(ctx, c, cx, cy, r) {
  const brass = mix(c.wood, c.warning, 0.4);
  ctx.beginPath();
  ctx.arc(cx, cy + 6, r + 13, 0, Math.PI * 2);
  ctx.fillStyle = darken(brass, 0.4);
  ctx.fill();
  // Handle, lower right, so it never sits on a caption chip.
  ctx.save();
  ctx.translate(cx + r * 0.72, cy + r * 0.78);
  ctx.rotate(-0.6);
  rr(ctx, -8, -4, 16, 56, 8);
  ctx.fillStyle = darken(brass, 0.3);
  ctx.fill();
  rr(ctx, -8, -8, 16, 56, 8);
  ctx.fillStyle = lighten(brass, 0.2);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 13, 0, Math.PI * 2);
  ctx.fillStyle = brass;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = lighten(brass, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.14);
  ctx.fill();
  ctx.save();
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  ctx.arc(cx, cy, r - 15, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.accent, 0.3);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 11, Math.PI * 1.06, Math.PI * 1.44);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.5);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The blue electron arcing from one atom's shell onto the other. x: 0 on the shell, 1 landed. */
export function drawFlight(ctx, c, naX, naY, gX, gY, r, x) {
  if (x <= 0 || x >= 0.97) return;   // landed: it is one of the shell's own electrons now
  const x0 = naX + r * 0.34, y0 = naY - r * 0.2;
  const x1 = gX - r * 0.34, y1 = gY - r * 0.12;
  const cxp = (x0 + x1) / 2, cyp = Math.min(y0, y1) - r * 0.5;
  const at = (u) => [
    (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cxp + u * u * x1,
    (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cyp + u * u * y1,
  ];
  for (let i = 3; i >= 1; i--) {
    const u = x - i * 0.08;
    if (u <= 0) continue;
    const [px, py] = at(u);
    electron(ctx, c, px, py, 4.2, { glow: i === 1 });
  }
}

/**
 * Two atoms and the one electron that moves between them: the whole idea of the
 * lesson in one drawing. x: -1 nothing has happened yet, 0..1 the transfer.
 * o: { a, b, r0, dr, nucleus, span, sym, labels, aCharge, bCharge, happy }
 */
export function drawPair(ctx, c, cx, cy, span, t, x, o = {}) {
  const aX = cx - span / 2, bX = cx + span / 2;
  const r0 = o.r0 ?? 20, dr = o.dr ?? 15, nuc = o.nucleus ?? 14;
  const held = x > 0 ? Math.max(0, Math.min(1, x * 2)) : 0;
  const filled = x > 0.82 ? 1 : 0;
  const common = { r0, dr, nucleus: nuc, sym: o.sym, happy: x > 0.8 && o.happy ? 'happy' : null };
  const chg = o.charges !== false;
  drawIonAtom(ctx, c, o.a, aX, cy, t, {
    ...common, held, charge: chg && x > 0.3 ? (o.aCharge ?? '+') : null,
    label: o.labels ? (o.aLabel ?? o.a) : null,
  });
  if (o.b) {
    drawIonAtom(ctx, c, o.b, bX, cy, t, {
      ...common, filled, charge: chg && x > 0.82 ? (o.bCharge ?? '\u2212') : null,
      label: o.labels ? (o.bLabel ?? o.b) : null,
    });
    drawFlight(ctx, c, aX, cy, bX, cy, (r0 + dr) * 1.3, x);
  }
  return { aX, bX };
}

/**
 * The magnified cut-away: the gas, one sodium atom, one gas atom, and the blue
 * electron that leaves one and lands on the other.
 * o: { gas, x (0..1 transfer), t, labels: false }
 */
export function drawCutaway(ctx, c, cx, cy, r, o) {
  const t = o.t, g = GASES[o.gas], x = o.x ?? 0;
  // The gas in the window, drawn for the eye (the Lens card says so).
  if (g.sym) {
    for (let i = 0; i < 4; i++) {
      const gx = cx + Math.sin(t * 0.4 + i * 1.9) * r * 0.62;
      const gy = cy - r * 0.62 + ((t * 7 + i * 33) % (r * 1.24));
      drawDiatomic(ctx, c, g.sym, gx, gy, 0.5, 0.15);
    }
  }
  drawPair(ctx, c, cx, cy, r * 0.94, t, x, {
    a: 'Na', b: g.sym, r0: r * 0.23, dr: r * 0.18, nucleus: r * 0.18,
    labels: o.labels !== false, happy: true,
  });
  return { cx, cy, r };
}

// -- The jar ------------------------------------------------------------------------------

/** Jar box for the lesson's bench: bottom on the shelf, glass up to the neck-less shoulder. */
export function sodiumJar(x, shelfY, w = 200, h = 260) { return jarBox(x, shelfY, w, h); }

/**
 * The whole jar: gas, tile, lump, flame, smoke, crust, glass.
 * `burn` is a Burn; a null burn draws the untouched jar.
 */
export function drawJarScene(ctx, c, box, gasKey, burn, t, o = {}) {
  const g = GASES[gasKey];
  const cx = (box.x0 + box.x1) / 2, w = box.x1 - box.x0, r = w / 2;
  const floorY = box.y1 - 16;
  const b = burn ?? { phase: 'idle', silver: 0, bright: 0, crustK: 0, spec: [] };
  // Chlorine really is pale green. Oxygen really has no colour, so it gets no tint.
  if (!g.colourless) {
    rr(ctx, box.x0 + 15, box.y0 + 30, w - 30, box.y1 - box.y0 - 40, 26);
    ctx.fillStyle = alpha(atomCol(c, g.sym), 0.3);
    ctx.fill();
  }
  // The gas molecules, drawn for the eye.
  if (g.sym) {
    for (let i = 0; i < 6; i++) {
      const gx = box.x0 + 28 + ((i * 37 + t * (7 + i * 2)) % (w - 56));
      const gy = box.y0 + 40 + ((i * 53 + t * 5) % (floorY - box.y0 - 90));
      drawDiatomic(ctx, c, g.sym, gx, gy, 0.72, 0.3);
    }
  }
  if (b.crustK < 0.45) {
    drawTile(ctx, c, cx, floorY + 4, 88);
    drawLump(ctx, c, cx, floorY - 12, 30, {
      melt: b.silver, dull: gasKey === 'none' && b.phase !== 'idle',
    });
  }
  const rise = o.rise ?? 122;
  if (b.bright > 0.02) {
    drawSmoke(ctx, c, cx, floorY - 66, t, b.bright, 46, rise);
    drawSodiumFlame(ctx, c, cx, floorY - 24, 0.7 + b.bright * 0.85, t);
  } else if (b.phase === 'cool') {
    drawSmoke(ctx, c, cx, floorY - 52, t, 1 - b.crustK, 46, rise);
  }
  drawCrust(ctx, c, box, b.crustK, b.spec ?? []);
  drawJar(ctx, c, box, gasKey === 'chlorine' ? 0.5 : 0, { });
}

/** What the burn looks like with no magnification: the flame, the smoke, no electrons. */
export function drawThroughGlass(ctx, c, box, gasKey, burn, t) {
  const b = burn ?? { bright: 0 };
  rr(ctx, box.x0, box.y0, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, box.x0, box.y0 - 4, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const cx = box.x0 + box.w / 2, base = box.y0 + box.h - 34;
  drawTile(ctx, c, cx, base + 4, 78);
  drawLump(ctx, c, cx, base - 10, 25, { melt: b.silver ?? 0, dull: gasKey === 'none' });
  if (b.bright > 0.02) {
    drawSodiumFlame(ctx, c, cx, base - 26, 0.5 + b.bright * 0.75, t);
    drawSmoke(ctx, c, cx, base - 58, t, b.bright);
  }
  pill(ctx, c, 'no magnification', box.x0 + box.w / 2, box.y0 + 22, { bg: c.labelMuted, size: 14 });
}

/** The wall, the shelf the jar stands on, and the small brass "THE LENS" note. */
export function drawLabWall(ctx, c, shelfY) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 8, W - 8, shelfY);
}

/** A tick or a cross in a disc, the mark on a marked answer. */
export function drawMark(ctx, c, x, y, ok) {
  ctx.beginPath();
  ctx.arc(x, y + 1.5, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(ok ? c.good : c.bad, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) { ctx.moveTo(x - 5, y); ctx.lineTo(x - 1.5, y + 4); ctx.lineTo(x + 5.5, y - 4); }
  else { ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); }
  ctx.stroke();
}

// -- The record of what each jar did -------------------------------------------------------

/** The four experiments of the lesson, in the order the slide runs them. */
export const EXPERIMENTS = [
  { key: 'oxygen', name: 'oxygen', hint: 'white oxide' },
  { key: 'chlorine', name: 'chlorine', hint: 'white salt' },
  { key: 'swap', name: 'oxygen \u2192 chlorine', hint: 'still burning' },
  { key: 'none', name: 'no gas', hint: 'no flame' },
];

/**
 * The running record: a 2x2 grid of slots under the bench, one per experiment.
 * `results` maps key -> tag (or null). Empty slots say what is still to try.
 */
export function drawRecord(ctx, c, box, results, t, o = {}) {
  const col = o.card ?? c.bgSurface;
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, 'your runs', box.x + 16, box.y + 20, { bg: c.accent, size: 15, align: 'left' });
  const done = EXPERIMENTS.filter((e) => results[e.key]).length;
  pill(ctx, c, `${done} of ${EXPERIMENTS.length}`, box.x + box.w - 16, box.y + 20,
    { bg: done === EXPERIMENTS.length ? c.good : c.labelMuted, size: 14, align: 'right' });
  const cw = (box.w - 44) / 2, ch = 32;
  EXPERIMENTS.forEach((e, i) => {
    const x = box.x + 14 + (i % 2) * (cw + 8);
    const y = box.y + 38 + Math.floor(i / 2) * (ch + 4);
    rr(ctx, x, y, cw, ch, 8);
    ctx.fillStyle = results[e.key] ? mix(col, c.good, 0.16) : mix(col, c.raised, 0.55);
    ctx.fill();
    const tag = results[e.key] ?? `${e.name} \u00b7 not yet`;
    pill(ctx, c, tag, x + 14, y + ch / 2, {
      bg: results[e.key] ? c.good : c.labelMuted, size: 14, align: 'left',
    });
  });
}

// -- The run --------------------------------------------------------------------------------

export const MELT_S = 0.5, BURN_S = 2.8, COOL_S = 1.7, DULL_S = 1.2;

/**
 * One burning lump. step(d) returns the name of the phase that just ended, so a
 * scene can log a number or pop a chip at the right moment.
 */
export class Burn {
  constructor(seed = 7) {
    this.spec = [];
    const rnd = mulberry32(seed);
    for (let i = 0; i < 28; i++) this.spec.push({ x: rnd(), y: rnd(), r: 2 + rnd() * 3.4 });
    this.reset('oxygen');
  }

  /** Start again in `gas`, keeping the seeded speckle positions. */
  reset(gas) {
    this.gas = gas;
    this.startGas = gas;
    this.swapped = false;
    this.phase = 'idle';       // idle | melt | burn | cool | dull | done
    this.pt = 0;
    this.x = 0;                // 0 on the shell, 0.5 in flight, 1 landed
    this.bright = 0;
    this.silver = 0;
    this.crustK = 0;
  }

  get g() { return GASES[this.gas]; }
  get canIgnite() { return this.gas !== 'none'; }
  /** Which of the four experiments this run is. */
  get key() { return this.swapped ? 'swap' : this.startGas; }
  get busy() { return this.phase !== 'idle' && this.phase !== 'done'; }
  /** True once the electron is on its way. */
  get transferring() { return this.phase === 'burn' || this.phase === 'cool'; }
  /** True once the crust is on the walls: what the result chip names. */
  get tag() { return this.canIgnite ? this.g.tag : 'no flame'; }

  drop() {
    if (this.busy) return false;
    this.phase = 'melt';
    this.pt = 0;
    return true;
  }

  /** The mid-burn gas change. Only legal while the lump is actually burning. */
  swapTo(gas) {
    if (this.phase !== 'burn' || this.swapped) return false;
    this.gas = gas;
    this.swapped = true;
    return true;
  }

  step(d) {
    if (!this.busy) return null;
    this.pt += d;
    if (this.phase === 'melt') {
      this.silver = Math.min(1, this.pt / MELT_S);
      if (this.pt >= MELT_S) {
        this.pt -= MELT_S;
        this.phase = this.canIgnite ? 'burn' : 'dull';
        return 'ignite';
      }
    } else if (this.phase === 'burn') {
      const u = this.pt / BURN_S;
      this.x = Math.min(1, u);
      this.bright = Math.min(1, u * 4) * (1 - Math.max(0, u - 0.82) * 5.5);
      if (this.pt >= BURN_S) {
        this.pt -= BURN_S;
        this.phase = 'cool';
        this.bright = 0;
        return 'cool';
      }
    } else if (this.phase === 'cool') {
      const u = this.pt / COOL_S;
      this.crustK = Math.min(1, u * 1.2);
      if (this.pt >= COOL_S) {
        this.pt -= COOL_S;
        this.phase = 'done';
        this.crustK = 1;
        return 'done';
      }
    } else if (this.phase === 'dull') {
      this.silver = Math.min(1, 0.4 + this.pt / DULL_S);
      if (this.pt >= DULL_S) {
        this.phase = 'done';
        return 'done';
      }
    }
    return null;
  }
}

/** The tag a finished run records, per experiment. */
export function runTag(burn) {
  if (burn.key === 'swap') return 'still burning';
  return GASES[burn.startGas].tag;
}
