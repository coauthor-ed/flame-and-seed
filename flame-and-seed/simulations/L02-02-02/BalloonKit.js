/**
 * BalloonKit - the molecule builder shared by the three scenes of L02-02-02
 * ("Naming the shapes"). One model: a central atom wearing N groups of electron
 * clouds. The clouds are held bunched at the nucleus (the knot), and Release
 * pushes them apart until they sit as far from each other as N allows: 2 groups
 * point opposite ways, 3 spread into a flat triangle, 4 point at the corners of
 * a pyramid. A double bond is one fatter cloud, so it counts as one group.
 *
 * Not a scene: no class export. Atom colours come from shared/TugKit.js; the
 * balls, clouds, shape icons and the table are drawn here.
 */
import { rr, ellipse, pill, alpha, mix, darken, lighten, font, mulberry32, outBack, popAt, drawCard } from '../shared/StoryKit.js';
import { atomCol } from '../shared/TugKit.js';

// -- Sizes on the 680 x 520 design space ---------------------------------------
export const NUC_R = 44;        // the central atom
export const ATOM_R = 24;       // a partner atom
export const CLOUD_L = 54;      // cloud length at full arm length
export const CLOUD_W = 19;      // cloud half-width: one pair
export const DOUBLE = 1.87;     // a double bond: one cloud, about two pairs wide
export const RELEASE_S = 1.25;  // a release, start to rest
export const TET = 109.5;       // the tetrahedral angle

/** Bond layouts, angles in degrees, canvas sense (0 = right, 90 = down). d: 0 in plane, 1 toward you, -1 behind. */
export const SHAPE_ARMS = {
  2: [{ a: 180, len: 1, d: 0 }, { a: 0, len: 1, d: 0 }],
  3: [{ a: -90, len: 1, d: 0 }, { a: 30, len: 1, d: 0 }, { a: 150, len: 1, d: 0 }],
  4: [{ a: -144.75, len: 1, d: 0 }, { a: -35.25, len: 1, d: 0 }, { a: 125, len: 0.72, d: 1 }, { a: 55, len: 0.72, d: -1 }],
};

/** The four shapes, named the way the learner names them before the explain slide does. */
export const SHAPES = {
  line: { id: 'line', pick: 'straight line', short: 'line', name: 'linear', groups: 2, angle: 180 },
  tri: { id: 'tri', pick: 'flat triangle', short: 'triangle', name: 'trigonal', groups: 3, angle: 120 },
  tet: { id: 'tet', pick: 'four-way pyramid', short: 'pyramid', name: 'tetrahedral', groups: 4, angle: TET },
  bent: { id: 'bent', pick: 'bent', short: 'bent', name: 'bent', groups: 3, angle: TET },
};
export const PICK_ORDER = ['line', 'tri', 'tet'];

/** The four molecules this lesson builds. Every number here is the real one. */
export const MOL = {
  co2: {
    id: 'co2', formula: 'CO2', long: 'carbon dioxide', centre: 'C', shape: 'line', angle: 180, groups: 2,
    bonds: [{ el: 'O', order: 2 }, { el: 'O', order: 2 }],
  },
  bf3: {
    id: 'bf3', formula: 'BF3', long: 'boron trifluoride', centre: 'B', shape: 'tri', angle: 120, groups: 3,
    bonds: [{ el: 'F', order: 1 }, { el: 'F', order: 1 }, { el: 'F', order: 1 }],
  },
  ch4: {
    id: 'ch4', formula: 'CH4', long: 'methane', centre: 'C', shape: 'tet', angle: TET, groups: 4,
    bonds: [{ el: 'H', order: 1 }, { el: 'H', order: 1 }, { el: 'H', order: 1 }, { el: 'H', order: 1 }],
  },
  becl2: {
    id: 'becl2', formula: 'BeCl2', long: 'beryllium chloride', centre: 'Be', shape: 'line', angle: 180, groups: 2,
    bonds: [{ el: 'Cl', order: 1 }, { el: 'Cl', order: 1 }],
  },
};
export const MOL_ORDER = ['co2', 'bf3', 'ch4', 'becl2'];

/**
 * Kabir's world: the two pairs of each double bond counted as two, so four
 * groups push and the two oxygens are pushed 109.5 degrees apart instead of 180.
 */
export const MOL_KABIR = {
  id: 'kabir', formula: 'CO2', long: 'carbon dioxide', centre: 'C', shape: 'tet', angle: TET, groups: 4, split: 26,
  bonds: [{ el: 'O', order: 1, arms: [0, 1] }, { el: 'O', order: 1, arms: [2, 3] }],
};

/** Arm list for a molecule: the shape's layout, or the splayed pairs of MOL_KABIR. */
export function buildArms(spec) {
  if (spec.split) {
    const a = SHAPE_ARMS[4][0].a, b = SHAPE_ARMS[4][1].a, s = spec.split;
    return [
      { a: a - s, len: 0.62, d: 1 }, { a: a + s, len: 0.62, d: -1 },
      { a: b - s, len: 0.62, d: 1 }, { a: b + s, len: 0.62, d: -1 },
    ];
  }
  return (SHAPE_ARMS[spec.groups] || SHAPE_ARMS[2]).map((x) => ({ ...x }));
}

/** Spec -> the arm list, the bonds, and how fat each arm's cloud is. */
function resolve(spec) {
  const arms = buildArms(spec);
  const bonds = spec.bonds.map((b, i) => ({ el: b.el, order: b.order ?? 1, arms: b.arms || [i] }));
  const wide = arms.map(() => 1);
  for (const b of bonds) if (b.order > 1 && b.arms.length === 1) wide[b.arms[0]] = DOUBLE;
  return { arms, bonds, wide };
}

// -- The model -------------------------------------------------------------------

export class Builder {
  constructor(spec) { this.load(spec); }

  /** Tie a fresh knot: every cloud bunched near the nucleus, nothing released yet. */
  load(spec) {
    this.spec = spec;
    const r = resolve(spec);
    this.arms = r.arms;
    this.bonds = r.bonds;
    this.wide = r.wide;
    const n = this.arms.length;
    const rnd = mulberry32(97 + n * 31 + Math.round(Math.abs(this.arms[0].a)));
    this.from = this.arms.map((_, i) => -90 + (i - (n - 1) / 2) * 25 + (rnd() - 0.5) * 9);
    this.ang = this.from.slice();
    this.len = this.arms.map(() => 0.3);
    this.u = 0;
    this.go = false;
    return this;
  }

  release() { if (!this.go) { this.go = true; return true; } return false; }
  get held() { return !this.go; }
  get moving() { return this.go && this.u < 1; }
  get settled() { return this.u >= 1; }

  step(d) {
    if (!this.moving) return;
    this.u = Math.min(1, this.u + d / RELEASE_S);
    const e = outBack(this.u);                       // the clouds swing past and settle back
    const s = this.u * this.u * (3 - 2 * this.u);    // the atoms glide out and stop
    for (let i = 0; i < this.arms.length; i++) {
      this.ang[i] = this.from[i] + (this.arms[i].a - this.from[i]) * e;
      this.len[i] = 0.3 + (this.arms[i].len - 0.3) * s;
    }
  }

  /** Where bond i points now, and how far its partner atom sits from the nucleus. */
  bondAt(i) {
    const b = this.bonds[i];
    let sx = 0, sy = 0, l = 0;
    for (const k of b.arms) {
      const r = this.ang[k] * Math.PI / 180;
      sx += Math.cos(r); sy += Math.sin(r);
      l = Math.max(l, this.len[k]);
    }
    return {
      a: (Math.atan2(sy, sx) * 180) / Math.PI,
      rad: NUC_R - 8 + CLOUD_L * l + ATOM_R,
      el: b.el, order: b.order, arms: b.arms,
    };
  }

  /** The angle between the first two bonds, live (shown once the model has settled). */
  angleNow() {
    const A = this.bondAt(0).a, B = this.bondAt(1).a;
    let d = Math.abs(A - B) % 360;
    if (d > 180) d = 360 - d;
    return d;
  }

  /** The angle the settled molecule settles at, from the spec. */
  get angle() { return this.spec.angle; }
  get groups() { return this.arms.length; }
  get shape() { return this.spec.shape; }

  /** The shape the learner's guess should have been, and the angle that goes with it. */
  truth() {
    const n = this.arms.length;
    return SHAPES[this.spec.shape] ?? SHAPES[n === 3 ? 'tri' : n === 4 ? 'tet' : 'line'];
  }
}

// -- Drawing ---------------------------------------------------------------------

/** An atom as a round character: cushion shade, flat fill, highlight, face. */
export function drawAtomBall(ctx, c, sym, x, y, r, t, o = {}) {
  const col = atomCol(c, sym);
  const face = o.face !== false && r >= 12;
  const strain = o.strain ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.11, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (face) {
    const ink = darken(col, 0.78);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      if (strain > 0.5 || o.mood === 'flat') {
        ctx.moveTo(x + s * r * 0.44, y - r * 0.14);
        ctx.lineTo(x + s * r * 0.22, y - r * 0.02);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ellipse(ctx, x + s * r * 0.3, y - r * 0.05, r * 0.1, r * 0.14);
        ctx.fillStyle = ink;
        ctx.fill();
      }
    }
    ctx.beginPath();
    if (o.mood === 'happy') ctx.arc(x, y + r * 0.24, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (o.mood === 'wobble' || o.mood === 'bent') ctx.ellipse(x, y + r * 0.32, r * 0.16, r * 0.13, 0, 0, Math.PI * 2);
    else ctx.ellipse(x, y + r * 0.3, r * 0.14, r * 0.1 + strain * r * 0.06, 0, 0, Math.PI * 2);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
  return col;
}

/** One group of electron clouds: a soft lobe along ang. wide > 1 for a double bond. */
export function drawCloud(ctx, c, x, y, ang, len, wide = 1, o = {}) {
  const col = o.col ?? c.s1;
  const L = CLOUD_L * len, W = CLOUD_W * wide;
  const r = (ang * Math.PI) / 180;
  const cx = x + Math.cos(r) * (NUC_R - 6 + L / 2);
  const cy = y + Math.sin(r) * (NUC_R - 6 + L / 2);
  const nx = -Math.sin(r), ny = Math.cos(r);
  const lobe = (a, b, k) => {
    ctx.save();
    ctx.translate(cx + nx * k, cy + ny * k);
    ctx.rotate(r);
    ellipse(ctx, 0, 0, L / 2, b);
    ctx.fillStyle = a;
    ctx.fill();
    ctx.restore();
  };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.glow) {
    lobe(alpha(col, 0.16), W * 1.25, 0);
  }
  lobe(darken(col, 0.42), W * 0.98, 4);      // the cushion underneath
  lobe(col, W, 0);                           // the flat fill
  lobe(lighten(col, 0.34), W * 0.3, -W * 0.34);
  if (o.pairs) {                             // the two pairs inside a double bond
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + nx * s * W * 0.26, cy + ny * s * W * 0.26, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.55);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The stick from the central atom to a partner, behind the cloud. */
function drawBond(ctx, c, col, x0, y0, x1, y1, d, order) {
  ctx.save();
  ctx.strokeStyle = d < 0 ? darken(col, 0.2) : col;
  ctx.lineWidth = order > 1 ? 10 : 7;
  ctx.lineCap = 'round';
  if (d < 0) ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/**
 * The whole molecule at (cx, cy). o: { scale, partners (symbol chips), pairs (show the
 * two pairs inside a double bond), mood, glow, atomAlpha, face }
 */
export function drawMolecule(ctx, c, b, cx, cy, t, o = {}) {
  const k = o.scale ?? 1;
  const t0 = b.go ? 0 : Math.sin(t * 2.6) * 2.2;   // the held knot breathes
  const grow = o.atomAlpha ?? Math.max(0, Math.min(1, (b.u - 0.12) / 0.4));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  const centre = atomCol(c, b.spec.centre);
  // sticks and clouds
  for (let i = 0; i < b.bonds.length; i++) {
    const bo = b.bondAt(i);
    const r = (bo.a * Math.PI) / 180 + t0 * Math.PI / 180;
    const ax = Math.cos(r) * bo.rad, ay = Math.sin(r) * bo.rad;
    drawBond(ctx, c, darken(centre, 0.1), Math.cos(r) * (NUC_R - 6), Math.sin(r) * (NUC_R - 6),
      ax - Math.cos(r) * ATOM_R, ay - Math.sin(r) * ATOM_R, b.arms[bo.arms[0]].d, bo.order);
  }
  for (let i = 0; i < b.arms.length; i++) {
    const wide = b.wide[i];
    drawCloud(ctx, c, 0, 0, b.ang[i] + t0, b.len[i], wide, { glow: o.glow, pairs: o.pairs && wide > 1 });
  }
  drawAtomBall(ctx, c, b.spec.centre, 0, 0, NUC_R, t, { mood: o.mood, strain: o.strain });
  // partner atoms
  for (let i = 0; i < b.bonds.length; i++) {
    const bo = b.bondAt(i);
    const r = (bo.a * Math.PI) / 180 + t0 * Math.PI / 180;
    const ax = Math.cos(r) * bo.rad, ay = Math.sin(r) * bo.rad;
    const rr0 = ATOM_R * (0.35 + 0.65 * grow);
    drawAtomBall(ctx, c, bo.el, ax, ay, rr0, t, { alpha: grow, mood: o.mood, strain: o.strain });
    if (o.partners && grow > 0.9) {
      const pr = (bo.a + t0) * Math.PI / 180;
      // The symbol pill is inked with its own bg deepened, not with the page
      // background. Hydrogen is drawn as a pale grey ball (atomCol gives H
      // lighten(labelMuted, 0.7)), and in the light theme a pale pill with the
      // page behind it measured 1.4:1 - an "H" the learner cannot read.
      const bc = atomCol(c, bo.el);
      pill(ctx, c, bo.el, ax + Math.cos(pr) * (ATOM_R + 24), ay + Math.sin(pr) * (ATOM_R + 24),
        { bg: bc, ink: darken(bc, 0.62), size: 14 });
    }
  }
  ctx.restore();
}

/** The faint line joining the partners: the shape, drawn once the clouds have settled. */
export function drawShapeLine(ctx, c, b, cx, cy, col) {
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  for (let i = 0; i < b.bonds.length; i++) {
    const bo = b.bondAt(i);
    const r = (bo.a * Math.PI) / 180;
    const x = cx + Math.cos(r) * (bo.rad - ATOM_R), y = cy + Math.sin(r) * (bo.rad - ATOM_R);
    if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  if (b.bonds.length === 2) {
    const A = b.bondAt(0), B = b.bondAt(1);
    const ra = (A.a * Math.PI) / 180, rb = (B.a * Math.PI) / 180;
    ctx.moveTo(cx + Math.cos(ra) * (A.rad - ATOM_R), cy + Math.sin(ra) * (A.rad - ATOM_R));
    ctx.lineTo(cx + Math.cos(rb) * (B.rad - ATOM_R), cy + Math.sin(rb) * (B.rad - ATOM_R));
  }
  ctx.stroke();
  ctx.restore();
}

/** An angle marker: the arc between the first two bonds, with the number in a chip. */
export function drawAngleMark(ctx, c, cx, cy, b, rad, text, chipBg) {
  const A = b.bondAt(0), B = b.bondAt(1);
  let a0 = (A.a * Math.PI) / 180, a1 = (B.a * Math.PI) / 180;
  let sweep = a1 - a0;
  while (sweep > Math.PI) sweep -= 2 * Math.PI;
  while (sweep < -Math.PI) sweep += 2 * Math.PI;
  const mid = a0 + sweep / 2;
  ctx.save();
  ctx.strokeStyle = chipBg;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, rad, Math.min(a0, a0 + sweep), Math.max(a0, a0 + sweep));
  ctx.stroke();
  ctx.restore();
  pill(ctx, c, text, cx + Math.cos(mid) * (rad + 34), cy + Math.sin(mid) * (rad + 34), { bg: chipBg, size: 15 });
  return mid;
}

/** A little shape glyph: 'line' | 'tri' | 'tet' | 'bent'. Dots are the groups. */
export function drawShapeIcon(ctx, c, kind, cx, cy, rad, col, o = {}) {
  const dot = (x, y, r, a) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = a ?? col;
    ctx.fill();
  };
  const pts = [];
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const line = (x1, y1, x2, y2, dash) => {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.setLineDash(dash ? [5, 5] : []);
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  };
  if (kind === 'line') {
    pts.push([cx - rad, cy], [cx + rad, cy]);
    line(cx - rad, cy, cx + rad, cy, true);
    line(cx, cy, cx - rad + 8, cy);
    line(cx, cy, cx + rad - 8, cy);
  } else if (kind === 'tri') {
    for (let i = 0; i < 3; i++) {
      const a = (-90 + i * 120) * Math.PI / 180;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    line(cx, cy, pts[0][0], pts[0][1]);
    line(cx, cy, pts[1][0], pts[1][1]);
    line(cx, cy, pts[2][0], pts[2][1]);
    for (let i = 0; i < 3; i++) line(pts[i][0], pts[i][1], pts[(i + 1) % 3][0], pts[(i + 1) % 3][1], true);
  } else if (kind === 'bent') {
    const a0 = (-90 - 54.75) * Math.PI / 180, a1 = (-90 + 54.75) * Math.PI / 180;
    pts.push([cx + Math.cos(a0) * rad, cy + Math.sin(a0) * rad], [cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad]);
    line(cx, cy, pts[0][0], pts[0][1]);
    line(cx, cy, pts[1][0], pts[1][1]);
    ctx.beginPath();
    ctx.arc(cx, cy, rad, Math.min(a0, a1), Math.max(a0, a1));
    ctx.strokeStyle = alpha(col, 0.7);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // a pyramid: one group at the apex, three around the base
    const apex = [cx, cy - rad * 0.95];
    const back = [cx, cy + rad * 0.1];
    const lf = [cx - rad * 0.9, cy + rad * 0.72];
    const rt = [cx + rad * 0.9, cy + rad * 0.72];
    pts.push(apex, back, lf, rt);
    line(cx, cy, apex[0], apex[1]); line(cx, cy, lf[0], lf[1]); line(cx, cy, rt[0], rt[1]);
    line(cx, cy, back[0], back[1]);
    line(lf[0], lf[1], rt[0], rt[1], true);
    line(lf[0], lf[1], back[0], back[1], true);
    line(rt[0], rt[1], back[0], back[1], true);
  }
  ctx.restore();
  for (const [x, y] of pts) {
    ctx.beginPath(); ctx.arc(x, y + 2, 5, 0, Math.PI * 2); ctx.fillStyle = darken(col, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
  }
  if (o.hub !== false) dot(cx, cy, 5.5, darken(col, 0.2));
  return pts;
}

/** n pips: the groups of clouds, counted. */
export function drawPips(ctx, c, x, y, n, col, o = {}) {
  const r = o.r ?? 6, gap = o.gap ?? 19;
  for (let i = 0; i < n; i++) {
    const px = x + (i - (n - 1) / 2) * gap;
    ctx.beginPath(); ctx.arc(px, y + 2, r, 0, Math.PI * 2); ctx.fillStyle = darken(col, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(px, y, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
  }
  return { x0: x - ((n - 1) * gap) / 2 - r, x1: x + ((n - 1) * gap) / 2 + r, y };
}

/** A tick, a cross or a waiting dot, for a log row. */
export function drawMark(ctx, c, kind, x, y, r = 9) {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (kind === 'good') {
    ctx.strokeStyle = c.good;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.55, y); ctx.lineTo(x - r * 0.12, y + r * 0.45); ctx.lineTo(x + r * 0.6, y - r * 0.45);
    ctx.stroke();
  } else if (kind === 'bad') {
    ctx.strokeStyle = c.bad;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.45, y - r * 0.45); ctx.lineTo(x + r * 0.45, y + r * 0.45);
    ctx.moveTo(x + r * 0.45, y - r * 0.45); ctx.lineTo(x - r * 0.45, y + r * 0.45);
    ctx.stroke();
  } else if (kind === 'warn') {
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y);
    ctx.lineTo(x + r * 0.6, y);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.labelMuted, 0.8);
    ctx.fill();
  }
  ctx.restore();
}

/** The bench the molecules stand on: a wall, a shelf and a warm cushion. */
export function drawBench(ctx, c, y = 470) {
  const wood = darken(c.wood, 0.42);
  rr(ctx, 18, y + 16, 644, 30, 10);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, 18, y, 644, 22, 9);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.fillStyle = lighten(wood, 0.28);
  ctx.fillRect(30, y + 4, 620, 4);
  ctx.strokeStyle = alpha(wood, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const sx of [140, 300, 460, 600]) { ctx.moveTo(sx, y + 10); ctx.lineTo(sx, y + 20); }
  ctx.stroke();
}

/**
 * The shape table, one row per group count, as a stack of sub-cards.
 * o: { title, rows (how many), reveal (age-based pop for the values), hot (row index) }
 * Every row carries the same three columns the slide's table does: the pips that
 * count the groups, the name, the angle.
 */
export function drawShapeTable(ctx, c, x, y, w, o = {}) {
  const rows = o.rows ?? 0;
  const rh = o.rowH ?? 84;
  const h = 56 + rows * rh;
  drawCard(ctx, c, x, y, w, h);
  pill(ctx, c, o.title ?? 'the rule', x + 18, y + 24, { bg: c.s5, size: 15, align: 'left' });
  for (let i = 0; i < rows; i++) {
    const ry = y + 56 + i * rh;
    const hot = o.hot === i;
    rr(ctx, x + 12, ry + 6, w - 24, rh - 14, 10);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x + 12, ry + 2, w - 24, rh - 14, 10);
    ctx.fillStyle = hot ? mix(c.bgSurface, c.accent, 0.3) : c.raised;
    ctx.fill();
    const r = TABLE_ROWS[i];
    const y1 = ry + 24, y2 = ry + 52;
    drawPips(ctx, c, x + 44, y1, r.groups, hot ? c.accent : c.labelMuted, { r: 5, gap: 15 });
    const q = o.reveal != null ? popAt(o.reveal, 0.25 + i * 0.3) : null;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.shape, x + 78, y1);
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'right';
    if (q) ctx.fillText(r.angle, x + w - 26, y2);
  }
  return h;
}

/** The three rows of the table, exactly as the slide gives them. */
export const TABLE_ROWS = [
  { groups: 2, shape: 'linear', angle: '180' },
  { groups: 3, shape: 'trigonal', angle: '120' },
  { groups: 4, shape: 'tetrahedral', angle: 'about 109' },
];

/** "about 109" in a readout, or the exact value when the model has settled. */
export function angleText(deg) {
  if (Math.abs(deg - TET) < 0.6) return 'about 109\u00b0';
  return `${Math.round(deg)}\u00b0`;
}
