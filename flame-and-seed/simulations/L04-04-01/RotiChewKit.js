/**
 * RotiChewKit - the shared bench for L04-04-01 (Book IV.4, "Chew the roti"):
 * a glucose molecule in both its shapes (open chain and six-sided ring), the roti
 * chain drawn as beads on a string, the unnamed grey cutter, the cartoon mouth
 * cut-away with a tasting tongue, a glass of water, and the chew model that
 * snips pairs of the chain's glucose units off the end and rates them on the
 * tongue. Not a scene: no class extends a simulation here. Re-exports StoryKit.
 */
import { alpha, mix, darken, lighten, font, rr, ellipse } from '../shared/StoryKit.js';

export * from '../shared/StoryKit.js';

// -- Numbers the model uses (see the log bullet) ----------------------------------------

/** Beads of glucose on the roti chain drawn on screen. */
export const BEADS = 20;
/** Beads one snip frees: the enzyme cuts only between units, so a pair. */
export const PAIR = 2;
/** A real roti carries about this many glucose units in one starch chain. */
export const ROTI_UNITS = '3 x 10^23';
/** Tongue scale, 0..10, with sucrose = 10. */
export const SWEET_ROTI = 0.3;
export const SWEET_ONE = 6.5;      // one free glucose
export const SWEET_MAL = 3.3;      // one free maltose: two glucoses joined
export const SWEET_FRU = 12;       // fructose, for the record only
/** Wall-clock seconds of a 20-bead chew, whatever the rate. */
export const SESSION_S = 24;
/**
 * Seconds per released pair at each warmth. Mouth 32 C is the reference. One
 * snip frees two glucose units, so the whole 20-bead chain is ten pairs.
 */
export const WARMTH = {
  cold: { label: 'cold 4 \u00b0C', sPer: 12.0, col: 's1' },
  mouth: { label: 'mouth 32 \u00b0C', sPer: 2.0, col: 'good' },
  warm: { label: 'warm 40 \u00b0C', sPer: 1.1, col: 's8' },
};

// -- Colours on the closed palette --------------------------------------------------------

export function carbCol(c) { return mix(c.waste, c.labelMuted, 0.15); }
export function oxyCol(c) { return c.s6; }
export function hydCol(c) { return lighten(c.labelMuted, 0.72); }
export function greyCol(c) { return mix(c.labelMuted, c.bgSurface, 0.32); }

// -- One glucose molecule -------------------------------------------------------------------

/**
 * Positions of the six carbons and the ring oxygen, in a 30-unit hexagon, laid
 * out as one open chain that can close into a ring by moving two oxygens only:
 * the oxygen on C5 swings in to become the ring oxygen, and the anomeric
 * carbon's own double-bonded oxygen drops to become its hydroxyl. The ring
 * closes on the anomeric carbon itself - C1 in the pyranoses, C2 in fructose.
 */
const CHAIN_POS = [
  { c: [26, -15] },   // C1, the carbonyl end
  { c: [26, 15] },    // C2
  { c: [0, 30] },     // C3
  { c: [-26, 15] },   // C4
  { c: [-26, -15] },  // C5
  { c: [-50, -34] },  // C6, hanging off C5
];
const OR_RING = [0, -30];        // the ring oxygen, between C5 and C1
const OR_CHAIN = [-12, -42];     // the same atom while it is C5's hydroxyl
const OR_RING_HEX = [-30, -30];  // fructose's, on the far side of the C2-C5 gap
const OC_RING = [46, -34];       // C1's own oxygen, now the anomeric hydroxyl
const OC_CHAIN = [46, -40];      // C1's oxygen while it is still a double bond
const OC_HEX = [0, -56];         // fructose's anomeric oxygen, on C2, in both forms

/** Which carbons carry a hydroxyl in chain form: C1 does not, it carries the C=O. */
export const OH_AT = [false, true, true, true, true, true];

/**
 * The molecule's atoms at a given ring fraction (0 = open chain, 1 = ring) and
 * kind. o: { ring, kind } where kind is 'glucose' | 'fructose' | 'galactose' |
 * 'hexane'. Positions come back in the 30-unit hexagon's own coordinates.
 */
export function sugarLayout(o = {}) {
  const k = Math.max(0, Math.min(1, o.ring ?? 0));
  const hex = o.kind === 'fructose';
  const pos = CHAIN_POS.map((p) => p.c.slice());
  if (hex) {
    // Fructose's ring is five-sided: C2 is the anomeric carbon at the top, and
    // the ring oxygen closes the long C2-C5 gap across the top left.
    pos[1] = [0, -30];
    pos[0] = [30, 4];
    pos[2] = [18, 28];
    pos[3] = [-18, 28];
    pos[4] = [-34, 0];
    pos[5] = [-56, -26];
  }
  const ano = hex ? 1 : 0;                     // the carbon the ring closes on
  const orT = hex ? OR_RING_HEX : OR_RING;
  const ocT = hex ? OC_HEX : OC_RING;
  const ocC = hex ? OC_HEX : OC_CHAIN;
  const or = [OR_CHAIN[0] + (orT[0] - OR_CHAIN[0]) * k, OR_CHAIN[1] + (orT[1] - OR_CHAIN[1]) * k];
  const oc = [ocC[0] + (ocT[0] - ocC[0]) * k, ocC[1] + (ocT[1] - ocC[1]) * k];
  return { pos, or, oc, ring: k, hex, ano };
}

/** Hydroxyl count shown for a kind (a hydrocarbon has none). */
export function ohCount(kind) { return kind === 'hexane' ? 0 : 5; }

/**
 * Draw one sugar. o: { cx, cy, s, rot, ring, kind, alpha, mark } - mark rings one
 * hydroxyl in a dashed accent circle.
 * s is the scale in hexagon units (s = 1 gives a 60-unit-wide molecule).
 * Returns the drawn atom centres, for chips and leaders.
 */
export function drawSugar(ctx, c, o = {}) {
  const { pos, or, oc, ring, hex, ano } = sugarLayout(o);
  const s = o.s ?? 1;
  const rot = o.rot ?? 0;
  const kind = o.kind ?? 'glucose';
  const hasOH = kind !== 'hexane';
  const cd = carbCol(c), od = oxyCol(c), hd = hydCol(c);
  ctx.save();
  ctx.translate(o.cx ?? 340, o.cy ?? 250);
  if (rot) ctx.rotate(rot);
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.scale(s, s);
  const P = (p) => [p[0], p[1]];
  const bond = (a, b, n = 1, col = mix(c.label, c.stroke, 0.4), lw = 4) => {
    for (let j = 0; j < n; j++) {
      const off = n > 1 ? (j - (n - 1) / 2) * 6 : 0;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L * off, ny = dx / L * off;
      ctx.beginPath();
      ctx.moveTo(a[0] + nx, a[1] + ny);
      ctx.lineTo(b[0] + nx, b[1] + ny);
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  };
  // Carbon-carbon chain.
  for (let i = 0; i < 5; i++) bond(P(pos[i]), P(pos[i + 1]));
  bond(P(pos[4]), P(pos[5]));                       // C5 to C6
  /**
   * A red O on the end of a short stick, with a pale H beyond it. hA scales that
   * hydrogen: 0 draws the bare oxygen, as on a double bond or a ring oxygen, and
   * anything between fades the hydrogen in and out as the ring opens and closes.
   * r sizes the sphere, so a ring oxygen reads a shade larger than a hydroxyl's.
   */
  const oh = (at, from, hA = 1, r = 4.4) => {
    if (!hasOH) {
      bond(from, at, 1, alpha(c.labelMuted, 0.75), 2.5);
      ctx.beginPath();
      ctx.arc(at[0], at[1], 3.6, 0, Math.PI * 2);
      ctx.fillStyle = hd;
      ctx.fill();
      return;
    }
    bond(from, at, 1, alpha(c.labelMuted, 0.75), 2.5);
    ctx.beginPath();
    ctx.arc(at[0], at[1], r, 0, Math.PI * 2);
    ctx.fillStyle = darken(od, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(at[0], at[1] - 0.6, r, 0, Math.PI * 2);
    ctx.fillStyle = od;
    ctx.fill();
    if (hA <= 0.02) return;
    const dx = at[0] - from[0], dy = at[1] - from[1];
    const L = Math.hypot(dx, dy) || 1;
    const hx = at[0] + (dx / L) * 10, hy = at[1] + (dy / L) * 10;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, hA);
    ctx.beginPath();
    ctx.moveTo(at[0], at[1] - 0.6);
    ctx.lineTo(hx, hy);
    ctx.strokeStyle = alpha(c.labelMuted, 0.75);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, hy, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = hd;
    ctx.fill();
    ctx.restore();
  };
  const away = (p, d) => {
    const L = Math.hypot(d[0], d[1]) || 1;
    return [p[0] + (d[0] / L) * 26, p[1] + (d[1] / L) * 26];
  };
  const cen = (i) => {
    let sx = 0, sy = 0, n = 0;
    for (let j = 0; j < 6; j++) {
      if (j === i) continue;
      const d = Math.hypot(pos[j][0] - pos[i][0], pos[j][1] - pos[i][1]);
      if (d < 34) { sx += pos[j][0]; sy += pos[j][1]; n++; }
    }
    return n ? [pos[i][0] - sx / n, pos[i][1] - sy / n] : [0, -1];
  };
  let marked = null;        // the one hydroxyl the caller circled, in molecule coords
  if (hasOH) {
    for (let i = hex ? 0 : 1; i < 6; i++) {
      // C5's oxygen is the ring oxygen and the anomeric carbon's is the
      // anomeric hydroxyl; both are drawn below, so neither carbon gets a
      // second oxygen out of this loop.
      if (i === 4 || (hex && i === ano)) continue;
      // Galactose is glucose with the C4 hydroxyl pointing the other way - up
      // and to the left, not straight up, or it lands on C5. Fructose's
      // five-ring is tight along the bottom, where the plain "away from the
      // neighbours" direction lands C3's and C4's hydroxyls on the same spot;
      // splay those two out to the sides instead.
      const d = (o.kind === 'fructose' && (i === 2 || i === 3))
        ? [pos[i][0] + 12.5, pos[i][1] + 22.8]
        : (o.kind === 'galactose' && i === 3)
          ? [pos[3][0] - 22.6, pos[3][1] - 12.9]
          : away(pos[i], cen(i));
      oh(d, P(pos[i]));
      if (o.mark === i) {
        marked = d;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(d[0], d[1], 10, 0, Math.PI * 2);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }
    // The anomeric oxygen: a double bond while the chain is open, a hydroxyl
    // once the ring has closed. The sphere is there either way.
    const c1OH = Math.min(1, ring * 2);
    ctx.save();
    ctx.globalAlpha *= Math.max(0, 1 - ring * 2);
    bond(P(pos[ano]), P(oc), 2);
    ctx.restore();
    oh(oc, P(pos[ano]), c1OH);
  } else {
    for (let i = 0; i < 6; i++) oh(away(pos[i], cen(i)), P(pos[i]));
  }
  // The oxygen on C5 - C5's hydroxyl while the chain is open, the ring oxygen
  // once it closes - and the bond from the anomeric carbon that closes the ring.
  if (hasOH) {
    oh(or, P(pos[4]), Math.max(0, 1 - ring * 2), 5);
    if (ring > 0.02) {
      ctx.save();
      ctx.globalAlpha *= Math.min(1, Math.max(0, (ring - 0.35) / 0.4));
      bond(P(pos[ano]), P(or), 1, alpha(c.labelMuted, 0.75), 2.5);
      ctx.restore();
    }
  }
  // The carbons, last, so the bonds tuck under them.
  const out = [];
  for (let i = 0; i < 6; i++) {
    const p = pos[i];
    ctx.beginPath();
    ctx.arc(p[0], p[1] + 1.4, 8.2, 0, Math.PI * 2);
    ctx.fillStyle = darken(cd, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p[0], p[1], 8.2, 0, Math.PI * 2);
    ctx.fillStyle = cd;
    ctx.fill();
    ellipse(ctx, p[0] - 2.8, p[1] - 3.2, 2.6, 1.5, -0.5);
    ctx.fillStyle = lighten(cd, 0.55);
    ctx.fill();
    out.push({ x: (o.cx ?? 340) + (p[0] * Math.cos(rot) - p[1] * Math.sin(rot)) * s,
      y: (o.cy ?? 250) + (p[0] * Math.sin(rot) + p[1] * Math.cos(rot)) * s });
  }
  const toWorld = (p) => ({
    x: (o.cx ?? 340) + (p[0] * Math.cos(rot) - p[1] * Math.sin(rot)) * s,
    y: (o.cy ?? 250) + (p[0] * Math.sin(rot) + p[1] * Math.cos(rot)) * s,
  });
  ctx.restore();
  return { carbons: out, ringO: toWorld(or), anoO: toWorld(oc), marked: marked ? toWorld(marked) : null };
}

// -- The roti chain, the cutter and the mouth ------------------------------------------------

/** One glucose bead: a little ring, flat fill, cushion below, highlight above. */
export function drawBead(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.broth;
  const spin = o.spin ?? 0;
  const live = o.live ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = spin * 0.3 + (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = spin * 0.3 + (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = live > 0.02 ? mix(c.bgDeep, c.good, 0.25 + 0.5 * live) : darken(col, 0.45);
  ctx.fill();
  ellipse(ctx, -r * 0.36, -r * 0.4, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.85);
  ctx.fill();
  ctx.restore();
}

/** The string the beads hang on, as a soft slack line. */
export function drawString(ctx, c, pts, col) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const m = { x: (pts[i - 1].x + pts[i].x) / 2, y: (pts[i - 1].y + pts[i].y) / 2 + 8 };
    ctx.quadraticCurveTo(m.x, m.y, pts[i].x, pts[i].y);
  }
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The unnamed grey cutter: two jaws that open and shut. open 0..1. */
export function drawCutter(ctx, c, x, y, open, t, o = {}) {
  const g = greyCol(c);
  const k = Math.max(0, Math.min(1, open));
  ctx.save();
  ctx.translate(x, y);
  if (o.flip) ctx.scale(-1, 1);
  // body
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(g, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -1.5, 15, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ellipse(ctx, -5, -7, 4.5, 2.6, -0.5);
  ctx.fillStyle = alpha(lighten(g, 0.6), 0.8);
  ctx.fill();
  // jaws
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.rotate(s * (0.12 + 0.5 * k));
    ctx.beginPath();
    ctx.moveTo(-3, s * 6);
    ctx.quadraticCurveTo(10, s * 9, 17, s * 2);
    ctx.quadraticCurveTo(9, s * 15, -3, s * 12);
    ctx.closePath();
    ctx.fillStyle = s < 0 ? lighten(g, 0.12) : g;
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, -1.5, 4, 0, Math.PI * 2);
  ctx.fillStyle = darken(g, 0.55);
  ctx.fill();
  ctx.restore();
}

/** The mouth's slanted lip line: y of the upper lip at x. */
export function lipY(x) { return 128 + 52 * ((x - MOUTH.x0) / (MOUTH.x1 - MOUTH.x0)); }
/** The top of the tongue at x: a dome that peaks just left of centre. */
export function tongueTop(x) { return MOUTH.jaw - 74 * Math.exp(-(((x - 340) / 260) ** 2)); }

export const MOUTH = { x0: 26, x1: 654, jaw: 404, bottom: 446, lips: 20 };

/** One taste bud: alight green, or a dull bump waiting. */
export function drawBud(ctx, c, x, y, on, t, i = 0) {
  const pop = on ? 1 + 0.12 * Math.sin(t * 4 + i * 0.6) : 1;
  ctx.beginPath();
  ctx.arc(x, y + 3, 9.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(on ? c.good : c.meat, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 9.5 * pop, 0, Math.PI * 2);
  ctx.fillStyle = on ? c.good : mix(c.meat, c.bgSurface, 0.42);
  ctx.fill();
  if (on) {
    ellipse(ctx, x - 3, y - 3.4, 3, 1.8, -0.5);
    ctx.fillStyle = alpha(lighten(c.good, 0.6), 0.9);
    ctx.fill();
  }
}

/** Ten taste buds across the tongue; the first n of them are alight. */
export function drawBuds(ctx, c, x0, y, gap, n, t) {
  for (let i = 0; i < 10; i++) drawBud(ctx, c, x0 + i * gap, y, i < n, t, i);
}

/**
 * The cartoon mouth cut-away: a slanted upper lip with a row of teeth, the dark
 * throat behind, and a tongue that carries a face. o: { saliva, happy 0..1, t }
 */
export function drawMouth(ctx, c, t, o = {}) {
  const { x0, x1, jaw, bottom, lips } = MOUTH;
  const deep = darken(mix(c.waste, c.s6, 0.32), 0.38);
  const gum = mix(c.bgSurface, c.s6, 0.42);
  const tooth = lighten(c.label, 0.45);
  // The cavity: from the slanted lip line down to the jaw.
  const cavity = () => {
    ctx.beginPath();
    ctx.moveTo(x0, lipY(x0));
    ctx.lineTo(x1, lipY(x1));
    ctx.lineTo(x1, jaw + 8);
    ctx.quadraticCurveTo(340, bottom + 10, x0, jaw + 8);
    ctx.closePath();
  };
  cavity();
  ctx.fillStyle = deep;
  ctx.fill();
  // The throat at the back of the mouth, kept inside the cavity.
  ctx.save();
  cavity();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(602, jaw - 4, 116, 128, 0, 0, Math.PI * 2);
  ctx.moveTo(486, jaw + 6);
  ctx.quadraticCurveTo(596, jaw - 60, 700, jaw + 6);
  ctx.closePath();
  ctx.fillStyle = darken(deep, 0.3);
  ctx.fill();
  ctx.restore();
  // Upper lip: a cushion band above the lip line, with a highlight on its lower edge.
  ctx.beginPath();
  ctx.moveTo(x0, lipY(x0));
  ctx.lineTo(x1, lipY(x1));
  ctx.lineTo(x1, lipY(x1) - lips);
  ctx.lineTo(x0, lipY(x0) - lips);
  ctx.closePath();
  ctx.fillStyle = darken(gum, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0, lipY(x0));
  ctx.lineTo(x1, lipY(x1));
  ctx.strokeStyle = gum;
  ctx.lineWidth = lips - 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0, lipY(x0) - 5);
  ctx.lineTo(x1, lipY(x1) - 5);
  ctx.strokeStyle = alpha(lighten(gum, 0.4), 0.7);
  ctx.lineWidth = 3;
  ctx.stroke();
  // Upper teeth: eight, hanging off the lip line, each on a gum cushion.
  for (let i = 0; i < 8; i++) {
    const x = x0 + 26 + i * ((x1 - x0 - 52) / 7);
    const y = lipY(x) + lips - 10;
    rr(ctx, x - 18, y, 36, 34, 9);
    ctx.fillStyle = darken(gum, 0.12);
    ctx.fill();
    rr(ctx, x - 13, y + 24, 26, 24, 11);
    ctx.fillStyle = darken(gum, 0.12);
    ctx.fill();
    rr(ctx, x - 16, y, 32, 32, 8);
    ctx.fillStyle = tooth;
    ctx.fill();
    rr(ctx, x - 12, y + 22, 24, 23, 10);
    ctx.fillStyle = tooth;
    ctx.fill();
    ellipse(ctx, x - 7, y + 9, 6, 3.6, -0.5);
    ctx.fillStyle = alpha(c.label, 0.16);
    ctx.fill();
  }
  // The uvula.
  const ux = 503, uy = lipY(ux) + lips;
  ctx.beginPath();
  ctx.ellipse(ux, uy + 20, 13, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(gum, 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(ux, uy + 17, 12, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = gum;
  ctx.fill();
  // The lower jaw the tongue rests on.
  ctx.beginPath();
  ctx.moveTo(x0, jaw + 8);
  ctx.quadraticCurveTo(340, bottom + 10, x1, jaw + 8);
  ctx.lineTo(x1, bottom);
  ctx.lineTo(x0, bottom);
  ctx.closePath();
  ctx.fillStyle = darken(gum, 0.4);
  ctx.fill();
  // The tongue: a cushion, then the body, then a highlight along its crest.
  const tongue = (dy, col) => {
    ctx.beginPath();
    ctx.moveTo(x0 + 18, jaw + 10 + dy);
    for (let x = x0 + 18; x <= x1 - 18; x += 12) ctx.lineTo(x, tongueTop(x) + dy);
    ctx.lineTo(x1 - 18, jaw + 10 + dy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  tongue(6, darken(c.meat, 0.42));
  tongue(0, mix(c.meat, c.bgSurface, 0.12));
  ctx.beginPath();
  for (let x = x0 + 20; x <= x1 - 20; x += 12) {
    const y = tongueTop(x) + 3;
    if (x === x0 + 20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = alpha(lighten(c.meat, 0.42), 0.55);
  ctx.lineWidth = 4;
  ctx.stroke();
  ellipse(ctx, 250, tongueTop(250) + 26, 84, 8, -0.02);
  ctx.fillStyle = alpha(lighten(c.meat, 0.5), 0.28);
  ctx.fill();
  // A crease down the middle of the tongue.
  ctx.beginPath();
  ctx.moveTo(300, tongueTop(300) + 10);
  ctx.quadraticCurveTo(340, tongueTop(340) + 44, 392, tongueTop(392) + 12);
  ctx.strokeStyle = alpha(darken(c.meat, 0.3), 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  // The tongue's face, watching the sugars arrive.
  const happy = o.happy ?? 0;
  const ex = 158, ey = tongueTop(158) + 40;
  const lid = happy > 0.5 ? 0.72 : 1;      // the eyes squeeze shut as it tastes
  for (const s of [-1, 1]) {
    ellipse(ctx, ex + s * 24, ey, 12, 12.5 * lid);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, ex + s * 24 + 2.5, ey + 1, 5.5, 6.5 * lid);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    if (lid > 0.8) {
      ellipse(ctx, ex + s * 24 + 1, ey - 3.5, 2.2, 2.4);
      ctx.fillStyle = alpha(c.label, 0.8);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(ex, ey + 12, 24, 0.12 * Math.PI + (1 - happy) * 0.32 * Math.PI, 0.88 * Math.PI - (1 - happy) * 0.32 * Math.PI);
  ctx.strokeStyle = mix(c.bgDeep, c.label, 0.35);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, ex + s * 40, ey + 15, 9, 5);
    ctx.fillStyle = alpha(c.s4, 0.4 + 0.3 * happy);
    ctx.fill();
  }
  // Saliva: a wet sheen and falling drops, or a dry, dull surface.
  if (o.saliva) {
    ellipse(ctx, 300, tongueTop(300) + 16, 150, 9, -0.02);
    ctx.fillStyle = alpha(c.glass, 0.32);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const u = ((t * 0.55 + i / 5) % 1);
      const x = 250 + i * 78;
      const y = tongueTop(x) + 10 + u * 26;
      ctx.beginPath();
      ctx.arc(x, y, 3.4 + 1.8 * (1 - u), 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.glass, 0.6 * (1 - u));
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const x = 250 + i * 84;
      const y = tongueTop(x) + 22;
      ctx.beginPath();
      ctx.moveTo(x - 5, y - 5);
      ctx.lineTo(x + 5, y + 5);
      ctx.moveTo(x + 5, y - 5);
      ctx.lineTo(x - 5, y + 5);
      ctx.strokeStyle = alpha(darken(c.meat, 0.35), 0.7);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  return { x0, x1, jaw, bottom };
}

/** A drinking glass with water. o: { level 0..1, film 0..1 (a layer on top), tint } */
export function drawGlass(ctx, c, x, y, w, h, o = {}) {
  const level = o.level ?? 0.62;
  const wall = 6;
  const gw = w - wall * 2;
  const top = y - h;
  const waterTop = top + (1 - level) * h;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, top + 18);
  ctx.quadraticCurveTo(x, top, x + w / 2, top);
  ctx.quadraticCurveTo(x + w, top, x + w, top + 18);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.1);
  ctx.fill();
  if (o.level > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + wall, y);
    ctx.lineTo(x + wall, top + 18);
    ctx.quadraticCurveTo(x + wall, top + 6, x + w / 2, top + 6);
    ctx.quadraticCurveTo(x + w - wall, top + 6, x + w - wall, top + 18);
    ctx.lineTo(x + w - wall, y);
    ctx.closePath();
    ctx.clip();
    const body = o.tint ? mix(c.water, o.tint, 0.22) : c.water;
    ctx.fillStyle = body;
    ctx.fillRect(x, waterTop, w, y - waterTop);
    ctx.fillStyle = lighten(body, 0.45);
    ctx.fillRect(x, waterTop, w, 5);
    if (o.film > 0.01) {
      const fh = Math.max(5, h * 0.09 * o.film);
      ctx.fillStyle = o.filmCol ?? c.s2;
      ctx.fillRect(x, waterTop, w, fh);
      ctx.fillStyle = alpha(lighten(o.filmCol ?? c.s2, 0.5), 0.8);
      ctx.fillRect(x, waterTop, w, 2.5);
    }
    for (let i = 0; i < 3; i++) {
      const wy = waterTop + 18 + i * 26;
      if (wy > y - 6) break;
      ctx.beginPath();
      ctx.arc(x + 16 + i * 30, wy, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(body, 0.7), 0.7);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, top + 18);
  ctx.quadraticCurveTo(x, top, x + w / 2, top);
  ctx.quadraticCurveTo(x + w, top, x + w, top + 18);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 12);
  ctx.lineTo(x + 12, top + 30);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.6);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  return { top, waterTop, cx: x + w / 2, w };
}

/** A taste-meter bar 0..10 with a tick at one free glucose. */
export function drawSweetBar(ctx, c, x, y, w, v, o = {}) {
  const h = 18;
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = c.raised;
  ctx.fill();
  const k = Math.max(0, Math.min(1, v / 10));
  if (k > 0.01) {
    rr(ctx, x, y, Math.max(12, w * k), h, 9);
    ctx.fillStyle = k > 0.6 ? c.good : c.warning;
    ctx.fill();
  }
  const tx = x + w * (SWEET_ONE / 10);
  ctx.beginPath();
  ctx.moveTo(tx, y - 4);
  ctx.lineTo(tx, y + h + 4);
  ctx.strokeStyle = c.label;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (o.title) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.title, x, y - 14);
  }
  return h;
}

/** A small record card: title plus rows [{ label, text, col }]. Returns its height. */
export function drawRecord(ctx, c, box, title, rows) {
  const { x, y, w } = box;
  const h = 22 + rows.length * 26;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 12, y + 13);
  rows.forEach((r, i) => {
    const ry = y + 34 + i * 26;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText(r.label, x + 12, ry);
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r.text, x + w - 12, ry);
  });
  return h;
}

// -- The chew model -----------------------------------------------------------------------

/**
 * The mouth rig: a chain of BEADS beads on a string, the cutter at its right end,
 * and the freed pairs that travel to the taste buds. Saliva, warmth and the
 * session clock are the model's state; step(d) does the cutting.
 *
 * The enzyme is an endo one: it can only cut between two glucose units, so a
 * snip frees a PAIR of them, never a single bead. What lands on the tongue is
 * therefore maltose, which is what makes the chewed roti sweet.
 */
export class Chew {
  constructor() { this.reset(); }

  reset() {
    this.saliva = true;
    this.temp = 'mouth';
    this.chewing = false;
    this.t = 0;            // seconds into the session
    this.acc = 0;
    this.cut = BEADS;      // beads still on the string
    this.free = [];        // released pairs in flight
    this.snips = 0;
    this.jaw = 0;          // cutter jaw, 1 right after a snip, easing back to 0
    this.jawT = 0;
    this.over = false;
  }

  /** Begin a fresh session from the whole chain. */
  start() {
    this.t = 0;
    this.acc = 0;
    this.cut = BEADS;
    this.free = [];
    this.snips = 0;
    this.jaw = 0;
    this.jawT = 0;
    this.over = false;
    this.chewing = true;
  }

  get busy() { return this.chewing && this.saliva && this.cut >= PAIR && this.t < SESSION_S; }
  /** Tongue reading, 0..10. */
  get sweet() {
    return Math.min(10, SWEET_ROTI + SWEET_MAL * Math.min(1, this.snips / 6));
  }
  /** Buds alight, 0..10. */
  get buds() { return Math.round((this.sweet / 10) * 10); }
  /** Seconds per released pair right now, or Infinity when nothing is being cut. */
  get sPer() { return this.saliva ? WARMTH[this.temp].sPer : Infinity; }

  step(d, onSnip) {
    if (this.jaw > 0) { this.jawT += d; this.jaw = Math.max(0, 1 - this.jawT * 3.2); }
    if (this.free.length) this.free = this.free.filter((f) => (f.age += d) < 1.05);
    if (!this.chewing || !this.saliva) return;
    if (this.t >= SESSION_S || this.cut < PAIR) { this.over = true; this.chewing = false; return; }
    this.t += d;
    this.acc += d / this.sPer;
    while (this.acc >= 1 && this.cut >= PAIR) {
      this.acc -= 1;
      this.cut -= PAIR;
      this.snips += 1;
      this.jawT = 0;
      this.jaw = 1;
      this.free.push({ age: 0, seed: this.snips });
      onSnip?.(this.snips);
    }
    if (this.t >= SESSION_S || this.cut < PAIR) { this.over = true; this.chewing = false; }
  }

  /** Where bead i (0 at the far left) sits on the string. */
  static beadX(i) { return 130 + i * 25; }
  static beadY(i) { return tongueTop(130 + i * 25) - 14; }
}
