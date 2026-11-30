/**
 * PolarityKit - the Polarity Checker's shared model and drawing (lesson L02-03-01,
 * Book II.3): the shared electron cloud between two atoms and how far it leans, the
 * fair-share bar, pull-score bars, the partial-charge marks, the three piles and the
 * pull-difference line. Not a scene: no class export.
 *
 * Built on shared/TugKit.js (ATOMS, atomCol, drawAtomChar, knotTarget, EVEN, STEAL)
 * so the Polarity Checker looks like the Tug-of-War on the kitchen wall it grew out
 * of. One extra atom, iodine, which the what-if needs and the course table does not
 * carry; it takes the halogen colour and the same screen-radius rule as the rest.
 *
 * Labels are chips only. Every colour is a theme token or a mix/alpha of one.
 */
import {
  W, H, pill, popAt, rr, ellipse, font, mix, alpha, darken, lighten,
  drawWall, drawShelf, ATOMS, atomCol, drawAtomCharCol, EVEN, STEAL,
} from '../shared/TugKit.js';

export * from '../shared/TugKit.js';

/** Iodine: the course table stops at bromine, the what-if slide needs one more halogen. */
export const EXTRA = {
  I: { name: 'iodine', en: 2.66, row: 4, col: 17, shells: [2, 8, 18, 7], col8: 's8' },
};

export function atom(sym) { return ATOMS[sym] ?? EXTRA[sym] ?? null; }
export function en(sym) { return atom(sym).en; }

/** Screen radius: TugKit.atomR's own rule, so iodine sizes like a halogen. */
export function polR(sym) {
  const a = atom(sym);
  return 22 + a.row * 7 - (a.col > 2 ? (a.col - 12) * 1.6 : a.col * 0.5);
}

/**
 * Iodine shares the halogen colour. Hydrogen is a mid tone rather than TugKit's
 * very light one: the atom's symbol badge is a chip whose ink is bgDeep, and a pale
 * fill makes that text invisible in the light theme.
 */
export function polCol(c, sym) { return sym === 'I' ? c.s8 : sym === 'H' ? c.labelMuted : atomCol(c, sym); }

// -- The bond list, the piles and the word for a cloud's position ------------------------

/**
 * The nine bonds the observe slide's list names, in the slide's own order.
 * The last one is lithium-fluorine, not hydrogen-fluorine: H-F is a polar
 * covalent bond that happens to score 1.78, so the stolen pile would have been
 * calling a covalent bond ionic. Li-F is 3.00 apart and is honestly ionic, and
 * the pile sizes stay 3 fair / 4 lopsided / 2 stolen.
 */
export const BONDS = [
  { a: 'H', b: 'H' }, { a: 'C', b: 'H' }, { a: 'C', b: 'C' },
  { a: 'O', b: 'H' }, { a: 'N', b: 'H' }, { a: 'C', b: 'O' },
  { a: 'C', b: 'Cl' }, { a: 'Na', b: 'Cl' }, { a: 'Li', b: 'F' },
];

export function bondKey(b) { return `${b.a}-${b.b}`; }
export function bondText(b) { return `${b.a}-${b.b}`; }
export function findBond(key) { return BONDS.find((b) => bondKey(b) === key) ?? BONDS[0]; }
/** Any 'A-B' pair, including one the nine-bond list does not carry. */
export function splitBond(key) {
  const [a, b] = String(key).split('-');
  return { a, b, key };
}
export function diff(b) { return Math.abs(en(b.a) - en(b.b)); }
export function bondOpts() { return BONDS.map((b) => ({ value: bondKey(b), label: bondText(b) })); }

/** The three piles. Fair under 0.4 apart, stolen at 1.7 or more (TugKit's thresholds). */
export const PILES = [
  { id: 'fair', name: 'fair', note: 'cloud centred' },
  { id: 'lean', name: 'lopsided', note: 'cloud leans' },
  { id: 'stole', name: 'stolen', note: 'all the way across' },
];
export function pileOf(d) { return d >= STEAL ? 'stole' : d < EVEN ? 'fair' : 'lean'; }
export function pileCol(c, id) { return id === 'fair' ? c.good : id === 'lean' ? c.warning : c.bad; }
export const BOUNDARY = EVEN;          // 0.4: where fair ends and lopsided begins
export const PULL_MAX = 4;             // the pull-score bar's full scale (fluorine is 3.98)

/**
 * How far the cloud leans, -1 (all the way to a) .. +1 (all the way to b). The same
 * rule as TugKit's knotTarget, but through en() so iodine (which the course table
 * does not carry) works too.
 */
export function leanOf(a, b) {
  const d = en(b) - en(a);
  const ad = Math.abs(d);
  if (ad < 1e-9) return 0;
  if (ad >= STEAL) return Math.sign(d);
  if (ad < EVEN) return (d / EVEN) * 0.12;
  return Math.sign(d) * (0.2 + 0.55 * (ad - EVEN) / (STEAL - EVEN));
}
export function leanFor(b) { return leanOf(b.a, b.b); }

/** Kabir's rule: the bigger atom takes the pair, however small the pull gap. */
export function sizeLean(a, b) {
  const d = polR(b) - polR(a);
  return Math.abs(d) < 1e-6 ? 0 : Math.sign(d) * 0.92;
}

/** The slide's own three words for where the cloud sits. */
export function cloudWord(k) {
  if (Math.abs(k) < 0.16) return 'centred';
  if (Math.abs(k) > 0.97) return 'all the way across';
  return 'leaning';
}

/** Squint amount per atom: the weaker puller strains, the stronger one watches. */
function strains(ea, eb, k) {
  const a = Math.abs(k) < 0.3 ? 0.12 : Math.max(0.14, 0.25 + Math.abs(k) * 0.6);
  const b = 0.2 + Math.abs(k) * 0.25;
  return ea <= eb ? { a, b } : { a: b, b: a };
}

// -- The shared cloud between two atoms ----------------------------------------------------

/**
 * The hero drawing: two atom characters reaching for one soft shared cloud that
 * stretches toward the stronger puller. o: { x0, x1, y, s, arms }.
 * Returns the cloud's centre and radii, so a scene can hang a bar under it.
 */
/** Where the shared cloud sits for a lean of -1..1, and how big it is. */
export function cloudGeom(a, b, lean, o = {}) {
  const s = o.s ?? 1;
  const x0 = o.x0 ?? 150, x1 = o.x1 ?? 530, y = o.y ?? 140;
  const ra = polR(a) * s, rb = polR(b) * s;
  const k = Math.max(-1, Math.min(1, lean));
  const gl = x0 + ra, gr = x1 - rb;
  const mid = (gl + gr) / 2, half = Math.max(8, (gr - gl) / 2);
  const rx = half * (0.34 + 0.2 * Math.abs(k));
  return { x: mid + half * k * 0.66, y, rx, ry: rx * 0.66, k };
}

/** A dashed outline where the other model would put the cloud: the what-if ghost. */
export function drawCloudGhost(ctx, c, g, col) {
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = col;
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, g.rx, g.ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  return g;
}

export function drawCloudBond(ctx, c, a, b, lean, t, o = {}) {
  const s = o.s ?? 1;
  const x0 = o.x0 ?? 150, x1 = o.x1 ?? 530, y = o.y ?? 140;
  const ra = polR(a) * s, rb = polR(b) * s;
  const ea = en(a), eb = en(b);
  const { x: gx, rx, ry, k } = cloudGeom(a, b, lean, o);
  const glow = c.warning;
  // Three soft layers: the Lens card says the cloud is drawn as a blurry oval.
  for (const [f, al] of [[1, 0.18], [0.76, 0.34], [0.52, 0.58]]) {
    ellipse(ctx, gx, y, rx * f, ry * f);
    ctx.fillStyle = alpha(glow, al);
    ctx.fill();
  }
  if (Math.abs(k) > 0.06) {
    // The bulge: the oval leans out toward whichever end pulls harder.
    ellipse(ctx, gx + Math.sign(k) * rx * 0.44, y, rx * 0.48, ry * 0.8);
    ctx.fillStyle = mix(c.warning, c.flame, 0.45);
    ctx.fill();
  }
  // The shared pair, drifting inside the cloud.
  const spread = 0.34 + 0.5 * Math.abs(k);
  for (const sgn of [-1, 1]) {
    const ang = t * 1.7 + sgn * 2.2;
    const px = gx + Math.cos(ang) * rx * 0.3 * spread;
    const py = y + Math.sin(ang) * ry * 0.42;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(3, 6 * s), 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const st = strains(ea, eb, k);
  const arm = (v) => (2.5 + v * 2.4) * Math.max(0.55, s);
  // The cloud goes down first, so each atom's arm and body sit on top of it: the
  // pair reads as being held between two reaching arms.
  drawAtomCharCol(ctx, c, a, x0, y, ra, t, {
    armTo: o.arms === false ? null : [gx - rx * 0.62, y + 4], armW: arm(ea), strain: st.a,
    mood: k < -0.97 ? 'sad' : null,
  }, polCol(c, a));
  drawAtomCharCol(ctx, c, b, x1, y, rb, t, {
    armTo: o.arms === false ? null : [gx + rx * 0.62, y + 4], armW: arm(eb), strain: st.b,
    mood: k > 0.97 ? 'happy' : null,
  }, polCol(c, b));
  return { gx, rx, ry, k };
}

/**
 * The fair-share bar: one stadium split between the two atoms' colours, with a
 * dashed tick at the exact middle. A lean pushes the colour boundary off centre, so
 * "more than its fair half" and "less than its fair half" are one glance.
 */
export function drawShareBar(ctx, c, x, y, w, lean, a, b, o = {}) {
  const h = o.h ?? 16;
  const fa = Math.max(0.03, Math.min(0.97, 0.5 - Math.max(-1, Math.min(1, lean)) * 0.47));
  const p = x + w * fa;
  rr(ctx, x, y - h / 2 + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y - h / 2, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
  ctx.fill();
  const sa = Math.max(h, w * fa), sb = Math.max(h, w * (1 - fa));
  rr(ctx, x, y - h / 2, sa, h, h / 2);
  ctx.fillStyle = polCol(c, a);
  ctx.fill();
  rr(ctx, p, y - h / 2, sb, h, h / 2);
  ctx.fillStyle = polCol(c, b);
  ctx.fill();
  const mid = x + w / 2;
  ctx.strokeStyle = c.label;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(mid, y - h / 2 - 7);
  ctx.lineTo(mid, y + h / 2 + 7);
  ctx.stroke();
  ctx.setLineDash([]);
  if (o.note !== false) {
    // Names the dashed tick, not the bar: the bar is only one half each when
    // the cloud is centred, and on a leaning bond it is nothing like.
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textBaseline = 'middle';
    ctx.textAlign = o.noteRight ? 'right' : 'left';
    ctx.fillText('the halfway mark', o.noteRight ? x - 10 : x + w + 10, y + 1);
  }
  return p;
}

/** One atom's pull score as a bar on a 0 .. 4 scale, with a dashed line at `ref`'s bar. */
export function drawPullBar(ctx, c, x, y, w, sym, o = {}) {
  const h = o.h ?? 16;
  const f = Math.max(0.02, en(sym) / PULL_MAX);
  rr(ctx, x, y - h / 2 + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y - h / 2, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
  ctx.fill();
  rr(ctx, x, y - h / 2, Math.max(h, w * f), h, h / 2);
  ctx.fillStyle = polCol(c, sym);
  ctx.fill();
  if (o.ref) {
    const rf = en(o.ref) / PULL_MAX;
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x + w * rf, y - h / 2 - 7);
    ctx.lineTo(x + w * rf, y + h / 2 + 7);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (o.score !== false) {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(en(sym).toFixed(2), x + w + 10, y);
  }
  return x + w * f;
}

/** The partial-charge mark: a small Greek delta with the sign, on a chip. */
export function drawDelta(ctx, c, x, y, neg, o = {}) {
  return pill(ctx, c, neg ? '\u03b4\u2212' : '\u03b4+', x, y, {
    bg: neg ? c.s1 : c.s6, size: o.size ?? 15, scale: o.scale ?? 1, alpha: o.alpha ?? 1,
  });
}

/**
 * A bar magnet with its two poles, for the beat that says polar means two poles.
 * negLeft puts the S pole under the end that carries the negative partial charge.
 */
export function drawMagnet(ctx, c, x, y, s = 1, negLeft = false) {
  const w = 78 * s, h = 28 * s, r = 7 * s;
  rr(ctx, x - w / 2, y - h / 2 + 3, w, h, r);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  ctx.save();
  rr(ctx, x - w / 2, y - h / 2, w, h, r);
  ctx.fillStyle = c.raised;
  ctx.fill();
  ctx.clip();
  ctx.beginPath();
  ctx.rect(x - w / 2, y - h / 2, w / 2, h);
  ctx.fillStyle = negLeft ? c.s1 : c.s6;
  ctx.fill();
  ctx.beginPath();
  ctx.rect(x, y - h / 2, w / 2, h);
  ctx.fillStyle = negLeft ? c.s6 : c.s1;
  ctx.fill();
  ctx.restore();
  rr(ctx, x - w / 2, y - h / 2, w, h, r);
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, Math.round(15 * s), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(negLeft ? 'S' : 'N', x - w / 4, y + 1);
  ctx.fillText(negLeft ? 'N' : 'S', x + w / 4, y + 1);
}

// -- The pull-difference line, for the beat that finds the boundary ------------------------

/** Where a difference sits on a 0 .. 2.6 line drawn between x0 and x1. */
export function diffX(d, x0, x1) { return x0 + (Math.max(0, Math.min(2.6, d)) / 2.6) * (x1 - x0); }

/**
 * The line the learner drags a gate along. o: {
 *   x0, x1, y, bonds (the bonds to mark), gate (the gate's value), found
 * }
 * Rows stagger so no two labels ever sit on top of each other.
 */
export function drawRuleLine(ctx, c, o) {
  const { x0, x1, y } = o;
  const t = o.t ?? 0;
  const sorted = [...(o.bonds ?? BONDS)].sort((p, q) => diff(p) - diff(q));
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  // Half-unit ticks: the answer is not written on the axis.
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let v = 0; v <= 2.5; v += 0.5) {
    const tx = diffX(v, x0, x1);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx, y - 7);
    ctx.lineTo(tx, y + 7);
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(v.toFixed(1), tx, y + 12);
  }
  // The gate the learner is dragging, and the stolen threshold already taught in II.1.
  const lock = diffX(STEAL, x0, x1);
  ctx.strokeStyle = alpha(c.bad, 0.7);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(lock, y - 12);
  ctx.lineTo(lock, y + 26);
  ctx.stroke();
  ctx.setLineDash([]);
  const gx = diffX(o.gate, x0, x1);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx, y - 16);
  ctx.lineTo(gx, y + 30);
  ctx.stroke();
  const hop = 1 + 0.12 * Math.sin(t * 5);
  ctx.beginPath();
  ctx.moveTo(gx - 9 * hop, y - 24);
  ctx.lineTo(gx + 9 * hop, y - 24);
  ctx.lineTo(gx, y - 11);
  ctx.closePath();
  ctx.fillStyle = c.accent;
  ctx.fill();
  // One dot per bond, on a staggered row, with its own label.
  ctx.font = font(c, 800, 14);
  ctx.textBaseline = 'bottom';
  sorted.forEach((b, i) => {
    const px = diffX(diff(b), x0, x1);
    const row = i % 3;
    const dy = 22 + row * 24;
    ctx.strokeStyle = alpha(c.labelMuted, 0.45);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(px, y - dy);
    ctx.lineTo(px, y - 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(px, y - dy, 8, 0, Math.PI * 2);
    ctx.fillStyle = pileCol(c, pileOf(diff(b)));
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.fillText(bondText(b), px, y - dy - 13);
  });
  return gx;
}

/** How many of the bonds the learner's gate puts on the wrong side of the boundary. */
export function gateMisses(gate, bonds = BONDS) {
  return bonds.filter((b) => (diff(b) < gate) !== (diff(b) < BOUNDARY)).length;
}

// -- The wall ------------------------------------------------------------------------------

/** The kitchen wall, plus the wall shelf the table on the wall stands on. */
export function drawBench(ctx, c, o = {}) {
  drawWall(ctx, c);
  if (o.shelf) drawShelf(ctx, c, o.shelf[0], o.shelf[1], o.shelf[2]);
}
