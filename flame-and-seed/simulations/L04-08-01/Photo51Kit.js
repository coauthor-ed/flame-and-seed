/**
 * Photo51Kit - the fibre, the X-ray bench and the film for the Photo 51 lesson
 * (L04-08-01). Not a scene: no class export. Every pattern in this lesson is
 * computed from the shape of the fibre, and the real photograph is computed by
 * the same code from the real dimensions, so "compare to Photo 51" is a real
 * comparison and not a drawing.
 *
 * The model, in one paragraph. A fibre of R nm radius and pitch P nm scatters
 * X-rays into a pattern with two things in it: the X (the two slopes of the
 * spiral seen edge on, ridges at |v| = 2*pi*R/P * |h|) and the layer lines
 * (horizontal bars one turn of pitch apart, so their spacing says how tight the
 * spiral is). How far out the pattern reaches says how wide the helix is. And
 * k chains wound k/k of a turn apart extinguish layer lines near the beam in a
 * pattern of period k: two chains lose every other bar, one chain loses none,
 * three chains lose every third. That last one is the "missing bar" the
 * photograph gave away, and it is what counts the chains.
 *
 * Simplified on purpose, and the Lens card says so: a real fibre gives smeared
 * arcs, not crisp spots, and the spots here sit exactly on the ridges.
 */
import {
  W, H, mix, alpha, lighten, darken, font, rr, ellipse, mulberry32, pill, popAt, leader,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';

// -- The numbers the lesson gives us -----------------------------------------
/** Rise per rung: one base pair steps the helix 0.34 nm along its axis. */
export const RISE = 0.34;
/** What the photograph says: two chains, 2.0 nm across, one turn every ten rungs. */
export const PHOTO = { k: 2, widthNm: 2.0, rungs: 10 };
/** The 1953 triple-helix proposal: three chains, so a fatter fibre, longer pitch. */
export const TRIPLE53 = { k: 3, widthNm: 2.6, rungs: 15 };

export const RUNG_MIN = 6, RUNG_MAX = 14;
export const WIDTH_MIN = 1.2, WIDTH_MAX = 3.2;

/** Pattern field: h and v both in reciprocal nm, +-HMAX across the plate. */
const HMAX = 1.22, VMAX = 1.06, DH = 0.05, RIDGE_W = 0.05, US = 0.68;
const CUT = 0.085;
/** Where a layer line is brightest, as a multiple of the helix radius. */
const LOBES = [[0.61, 1], [1.117, 0.52], [1.619, 0.3], [2.12, 0.18]];
/** How many of the four readings each one is worth, out of 100. */
const WEIGHT = { x: 35, bars: 25, width: 20, gap: 20 };
const NBAR = 9;             // layer lines the missing-bar reading compares

export const SHAPES = [
  { id: 'ladder', label: 'straight ladder', k: 2, kind: 'ladder' },
  { id: 'coil', label: 'random coil', k: 1, kind: 'coil' },
  { id: 'single', label: 'single spiral', k: 1, kind: 'spiral' },
  { id: 'double', label: 'double spiral', k: 2, kind: 'spiral' },
  { id: 'triple', label: 'triple spiral', k: 3, kind: 'spiral' },
];
export const shapeById = (id) => SHAPES.find((s) => s.id === id) ?? SHAPES[3];

// -- Bessel envelope: how far across the pattern the fibre's bars reach -------
const J0TAB = (() => {
  const t = new Float64Array(4097);
  for (let i = 0; i <= 4096; i++) {
    const x = (i / 4096) * 20;
    let s = 0, term = 1;
    for (let m = 0; m < 30; m++) {
      s += (m % 2 ? -1 : 1) * term;
      term *= (x * x / 4) / ((m + 1) * (m + 1));
      if (Math.abs(term) < 1e-16) break;
    }
    t[i] = s;
  }
  return t;
})();
/** |J0| against its first side maximum, so the side lobes are the picture. */
function bessel(h, R) {
  const x = Math.abs(2 * Math.PI * h * R);
  if (x >= 20) return 0;
  const f = (x / 20) * 4096, i = Math.min(4095, Math.floor(f)), u = f - i;
  const v = Math.abs(J0TAB[i]) * (1 - u) + Math.abs(J0TAB[i + 1]) * u;
  return Math.min(1, v / 0.403);
}
/** How strongly layer line n is lost to k chains j/k of a turn apart. */
function barOff(k, n) {
  if (k <= 1) return 0;
  let re = 0, im = 0;
  for (let j = 0; j < k; j++) {
    const a = 2 * Math.PI * (n * j / k);
    re += Math.cos(a); im += Math.sin(a);
  }
  return 1 - (re * re + im * im) / (k * k);
}
/** The loss only bites near the beam; further out along a bar it fades away. */
const meridian = (h, R) => Math.exp(-(((h * R) / 1.1) ** 2));

/**
 * The computed pattern for one candidate fibre. o: { kind, k, widthNm, rungs }.
 * Returns the spots (h, v, I, ridge), the bar pitch, the arm angle and the width
 * reading, so a scene can label what it drew.
 */
export function photoField(o) {
  const kind = o.kind ?? 'spiral';
  const k = o.k ?? 1;
  const R = (o.widthNm ?? PHOTO.widthNm) / 2;
  const pitch = (o.rungs ?? PHOTO.rungs) * RISE;
  const m = (2 * Math.PI * R) / pitch;          // the X's arm slope
  const barPitch = kind === 'ladder' ? US / RISE : US / pitch;
  const out = [];

  if (kind === 'coil') {
    // A disordered coil has no repeat: every order washes into a halo. Seeded, so
    // the same coil gives the same blur every time it is rebuilt.
    const rnd = mulberry32(1953);
    for (let i = 0; i < 110; i++) {
      const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.6);
      const I = 0.1 + rnd() * 0.14;
      out.push({ h: Math.cos(a) * r * HMAX, v: Math.sin(a) * r * VMAX, I, I0: I, mask: 1, ridge: 0, soft: true });
    }
    return { out, kind, k, R, pitch, m, barPitch, widthNm: o.widthNm ?? PHOTO.widthNm, rungs: o.rungs ?? PHOTO.rungs };
  }
  if (kind === 'ladder') {
    // Rungs 0.34 nm apart, standing straight up: the layer lines are ten times
    // too close to count, so they merge into one streak across the middle.
    for (let i = -Math.round(HMAX / DH); i <= Math.round(HMAX / DH); i++) {
      const h = i * DH;
      if (Math.abs(h) > HMAX) continue;
      const I = bessel(h, R) * Math.exp(-0.2 * Math.abs(h)) * 0.9;
      if (I > CUT) out.push({ h, v: 0, I, I0: I, mask: 1, ridge: 0, streak: true });
    }
    return { out, kind, k, R, pitch, m, barPitch, widthNm: o.widthNm ?? PHOTO.widthNm, rungs: o.rungs ?? PHOTO.rungs };
  }

  const dv = US / pitch, nl = Math.ceil(VMAX / dv);
  const cols = Math.round(HMAX / DH);
  for (let n = -nl; n <= nl; n++) {
    const v = n * dv;
    for (let i = -cols; i <= cols; i++) {
      const h = i * DH;
      if (Math.abs(h) > HMAX) continue;
      const d = (Math.abs(v) - m * Math.abs(h)) / RIDGE_W;
      const ridge = Math.exp(-d * d);
      // The X ridge, plus the layer line's own light at the Bessel lobe radii.
      // Bars are discrete, not a wash across the plate, so the X stays the
      // loudest thing in the picture.
      let lobe = 0;
      for (const [cr, amp] of LOBES) {
        const q = (Math.abs(h) * R - cr) / 0.19;
        lobe = Math.max(lobe, amp * Math.exp(-q * q));
      }
      // The arm is the envelope's own ridge, so it keeps a floor instead of being
      // chopped into dashes by the Bessel zeros that sit between the lobes.
      const eR = Math.max(bessel(h, R), 0.55);
      const I0 = eR * (0.07 + 2.6 * ridge) * Math.exp(-0.3 * Math.abs(h))
        + 0.5 * lobe * Math.exp(-0.25 * Math.abs(h));
      const I = I0 * (1 - 0.96 * barOff(k, n) * meridian(h, R));
      if (I > CUT) out.push({ h, v, I, I0, mask: I / (I0 || 1), ridge });
    }
  }
  return { out, kind, k, R, pitch, m, barPitch, widthNm: o.widthNm ?? PHOTO.widthNm, rungs: o.rungs ?? PHOTO.rungs };
}

/** The real photograph, computed once by the same code as every candidate. */
export const photo51 = photoField({ ...PHOTO, kind: 'spiral' });

// -- Reading the pattern ------------------------------------------------------

/** Intensity-weighted moments; the X reading is a V fit: are the spots two lines? */
function moments(list) {
  let w = 0, mh = 0, mv = 0;
  for (const s of list) { w += s.I; mh += s.I * s.h; mv += s.I * s.v; }
  if (w <= 1e-9) return { tall: 0, line: 1, slope: 0 };
  let vh = 0, vv = 0;
  for (const s of list) { vh += s.I * (s.h - mh / w) ** 2; vv += s.I * (s.v - mv / w) ** 2; }
  let sh = 0, shh = 0, sv = 0, shv = 0;
  for (const s of list) {
    const x = Math.abs(s.h), y = Math.abs(s.v);
    sh += s.I * x; shh += s.I * x * x; sv += s.I * y; shv += s.I * x * y;
  }
  const den = w * shh - sh * sh;
  const slope = Math.abs(den) < 1e-12 ? 0 : (w * shv - sh * sv) / den;
  const b = (sv - slope * sh) / w;
  let res = 0;
  for (const s of list) { const e = Math.abs(s.v) - (slope * Math.abs(s.h) + b); res += s.I * e * e; }
  return { tall: Math.sqrt(vv / w) / (Math.sqrt(vh / w) + 1e-9), line: Math.sqrt(res / w), slope };
}

/** Per layer line, how much of the bar the chains took away. */
function maskVec(f, nb) {
  const mi = new Map(), m0 = new Map();
  for (const s of f.out) {
    if (s.ridge < 0.6) continue;
    const n = Math.abs(Math.round(s.v / f.barPitch));
    if (n < 1 || n > nb) continue;
    mi.set(n, Math.max(mi.get(n) ?? 0, s.I));
    m0.set(n, Math.max(m0.get(n) ?? 1e-6, s.I0));
  }
  const v = [];
  for (let n = 1; n <= nb; n++) v.push((mi.get(n) ?? 0) / (m0.get(n) ?? 1));
  return v;
}

/**
 * The four readings off one pattern, and the match score they add up to.
 * Each reading is a measurement of the pattern, not a lookup of the inputs:
 *   x     the spots lie on two lines through the centre, and the X is not flat
 *   bars  how far apart the layer lines are (a turn is rungs x 0.34 nm)
 *   width how far out the bars reach (the first Bessel lobe, 0.610/R)
 *   gap   which layer lines the chains took away
 */
export function readMatch(f) {
  const parts = { x: 0, bars: 0, width: 0, gap: 0 };
  if (!f || f.kind === 'coil') return { match: 0, parts, armDeg: 0, barPitch: f?.barPitch ?? 0 };

  const am = moments(f.out.filter((s) => s.ridge > 0.5));
  const tall = Math.max(0, Math.min(1, (am.tall - 0.3) / 0.3));
  const line = Math.max(0, Math.min(1, 1 - (am.line - 0.45 * RIDGE_W) / RIDGE_W));
  parts.x = tall * line;

  const bars = 1 - Math.abs(f.barPitch - photo51.barPitch) / photo51.barPitch / 0.2;
  parts.bars = Math.max(0, Math.min(1, bars));
  const blob = 0.61 / f.R;
  parts.width = Math.max(0, Math.min(1, 1 - Math.abs(blob - 0.61 / photo51.R) / (0.61 / photo51.R) / 0.2));

  const nb = Math.max(2, Math.min(NBAR, Math.floor(VMAX / f.barPitch)));
  const A = maskVec(photo51, nb), B = maskVec(f, nb);
  let mA = 0, mB = 0;
  for (let i = 0; i < A.length; i++) { mA += A[i]; mB += B[i]; }
  mA /= A.length; mB /= A.length;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < A.length; i++) {
    const a = A[i] - mA, b = B[i] - mB;
    sab += a * b; saa += a * a; sbb += b * b;
  }
  const rc = saa > 1e-9 && sbb > 1e-9 ? Math.max(0, Math.min(1, sab / Math.sqrt(saa * sbb))) : 0;
  parts.gap = Math.max(0, Math.min(1, (rc - 0.55) / 0.35));

  const match = Math.round(
    parts.x * WEIGHT.x + parts.bars * WEIGHT.bars + parts.width * WEIGHT.width + parts.gap * WEIGHT.gap,
  );
  return { match, parts, armDeg: (Math.atan(f.m) * 180) / Math.PI, barPitch: f.barPitch };
}

/** The four reading chips, in the order the lesson reads them off the film. */
export const READINGS = [
  { id: 'x', label: 'no cross', good: 'a cross' },
  { id: 'bars', label: 'bars off', good: 'ten a turn' },
  { id: 'width', label: 'width off', good: '2.0 nm' },
  { id: 'gap', label: 'no gap', good: 'bar gone' },
];

// -- The film plate -----------------------------------------------------------

/** Film plate: dark rectangle, cushion shade, a bright rim and a few specks. */
export function drawFilmFrame(ctx, c, x, y, w, h, o = {}) {
  const a = o.alpha ?? 1;
  ctx.save();
  ctx.globalAlpha *= a;
  rr(ctx, x, y + 5, w, h, 9);
  ctx.fillStyle = darken(c.bgDeep, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, o.rim ?? 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  // emulsion grain: a few faint specks, seeded so they do not crawl
  const rnd = mulberry32(o.seed ?? 7);
  ctx.fillStyle = alpha(c.labelMuted, 0.10);
  for (let i = 0; i < 26; i++) {
    const px = x + 8 + rnd() * (w - 16), py = y + 8 + rnd() * (h - 16);
    ctx.beginPath();
    ctx.arc(px, py, 0.7 + rnd() * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The pattern, painted into a plate. `lit` 0..1 fades the whole exposure in, and
 * `show` 0..1 grows it outward from the beam, so a run looks like the film
 * developing.
 */
export function drawPattern(ctx, c, f, x, y, w, h, o = {}) {
  if (!f) return;
  const lit = o.lit ?? 1, grow = o.grow ?? 1, col = o.col ?? c.label;
  // one scale for both axes, so the X's arm angle is the angle the model computed
  const sc = Math.min((w / 2) / HMAX, (h / 2) / VMAX);
  ctx.save();
  ctx.globalAlpha *= lit;
  const lim = VMAX * Math.max(0, Math.min(1, grow));
  for (const s of f.out) {
    if (Math.abs(s.v) > lim) continue;
    const I = Math.pow(Math.max(0, Math.min(1, s.I)), 0.7);
    if (I < 0.16) continue;
    const px = x + w / 2 + s.h * sc;
    const py = y + h / 2 - s.v * sc;
    const r = s.streak ? 3.4 : s.soft ? 11 : 2.5 + 3.6 * I;
    ctx.beginPath();
    ctx.arc(px, py, r * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(col, 0.10 * I);
    ctx.fill();
    if (s.streak) {
      // the layer lines are too close to count, so the equator is one horizontal
      // streak: each sample paints a dash of its own width, the dashes tile into
      // a single line, and the brightness along it is the sideways profile
      const dash = DH * sc * 1.8;
      rr(ctx, px - dash / 2, py - r, dash, r * 2, r);
      ctx.fillStyle = alpha(col, 0.42 * I);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = mix(col, c.bgDeep, 0.25 * (1 - I));
    ctx.fill();
    if (I > 0.55) {
      ctx.beginPath();
      ctx.arc(px, py - r * 0.22, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(col, 0.6), 0.9);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Where a point in the pattern lands on a plate, for a leader line or a chip. */
export function plateXY(x, y, w, h, hPos, vPos) {
  const sc = Math.min((w / 2) / HMAX, (h / 2) / VMAX);
  return { x: x + w / 2 + hPos * sc, y: y + h / 2 - vPos * sc };
}
/** The plate's own scale, so a scene can place callouts on the pattern. */
export const plateScale = (w, h) => Math.min((w / 2) / HMAX, (h / 2) / VMAX);

// -- The X-ray bench ----------------------------------------------------------

/** The tube: a fat body, a cone, a hot filament. Light is allowed to glow. */
export function drawTube(ctx, c, x, y, s, t, on) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  rr(ctx, -46, -26, 46, 52, 10);
  ctx.fillStyle = darken(c.waste, 0.4);
  ctx.fill();
  rr(ctx, -50, -30, 46, 52, 10);
  ctx.fillStyle = mix(c.waste, c.bgSurface, 0.35);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  // the cone the beam leaves by
  ctx.beginPath();
  ctx.moveTo(-6, -14);
  ctx.lineTo(30, -4);
  ctx.lineTo(30, 4);
  ctx.lineTo(-6, 14);
  ctx.closePath();
  ctx.fillStyle = darken(c.stroke, 0.25);
  ctx.fill();
  // filament
  const hot = on ? 1 : 0.35;
  ctx.beginPath();
  ctx.arc(-28, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.warning, 0.18 * hot);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-28, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.warning, c.bgDeep, 1 - hot * (0.75 + 0.25 * Math.sin(t * 9)));
  ctx.fill();
  ctx.restore();
}

/** The beam, from the tube's cone to the fibre. Literal light, so a gradient. */
export function drawBeam(ctx, c, x0, x1, y, h, t, on) {
  const a = on ? 0.20 + 0.05 * Math.sin(t * 7) : 0.05;
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, alpha(c.warning, a));
  g.addColorStop(1, alpha(c.warning, a * 0.25));
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x0, y - h / 2);
  ctx.lineTo(x1, y - h * 0.20);
  ctx.lineTo(x1, y + h * 0.20);
  ctx.lineTo(x0, y + h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// -- The fibre ----------------------------------------------------------------

const CHAIN_COLS = ['s1', 's4', 's3', 's2'];

/**
 * The candidate fibre, standing up: a straight ladder, a random coil, or one,
 * two or three spirals wound round each other. o: { kind, k, widthNm, rungs, t,
 * pxPerNm }. Each chain is a sinusoid of the same pitch, offset by a k-th of a
 * turn, so the strands really do weave; the line thickens where a strand comes
 * towards the viewer, which is what makes a helix read as a helix.
 */
export function drawFibre(ctx, c, kind, o) {
  const x = o.x, y0 = o.y0, y1 = o.y1, t = o.t ?? 0;
  const px = o.pxPerNm ?? 30;
  const wNm = o.widthNm ?? PHOTO.widthNm, rungs = o.rungs ?? PHOTO.rungs;
  const rise = RISE * px, pitch = rungs * rise, amp = (wNm / 2) * px;
  const chains = kind === 'ladder' ? 2 : kind === 'coil' ? 1 : Math.max(1, o.k ?? 1);
  const H = y1 - y0;
  const steps = Math.max(16, Math.round(H / 5));
  // the strand gets fatter as the fibre is drawn bigger, so a bench fibre and a
  // wall-sized model are the same drawing at two scales
  const sc = Math.max(0.85, Math.min(1.9, px / 22));
  const wCushion = 10 * sc, wStrand = 6.5 * sc, dot = 3.2 * sc;

  // where chain i crosses height y, and how far towards the viewer it is
  const at = (y, i) => {
    if (kind === 'ladder') return { x: x + (i === 0 ? -amp : amp), d: 0 };
    if (kind === 'coil') {
      const u = (y - y0) / H;
      return { x: x + (Math.sin(u * 8.1 + t * 0.5) * 0.6 + Math.sin(u * 3.3 - t * 0.3) * 0.4) * amp * 0.9, d: 0 };
    }
    const th = ((y - y0) / pitch) * Math.PI * 2 + t * 0.7 + (i / chains) * Math.PI * 2;
    return { x: x + Math.sin(th) * amp, d: Math.cos(th) };
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < chains; i++) {
    const col = c[CHAIN_COLS[i % CHAIN_COLS.length]];
    for (const pass of [0, 1]) {
      // pass 0 lays the dark cushion under the whole strand, pass 1 the strand
      ctx.beginPath();
      for (let s2 = 0; s2 <= steps; s2++) {
        const y = y0 + (H * s2) / steps;
        const p = at(y, i);
        if (s2) ctx.lineTo(p.x, y); else ctx.moveTo(p.x, y);
      }
      if (pass === 0) {
        ctx.strokeStyle = darken(col, 0.4);
        ctx.lineWidth = wCushion;
      } else {
        ctx.strokeStyle = col;
        ctx.lineWidth = wStrand;
      }
      ctx.stroke();
    }
    // the highlight, riding the front of the strand
    ctx.beginPath();
    for (let s2 = 0; s2 <= steps; s2++) {
      const y = y0 + (H * s2) / steps;
      const p = at(y, i);
      if (s2) ctx.lineTo(p.x, y); else ctx.moveTo(p.x, y);
    }
    ctx.strokeStyle = alpha(lighten(col, 0.55), 0.75);
    ctx.lineWidth = 2 * sc;
    ctx.stroke();
  }

  // the rungs: one every 0.34 nm of rise, only where the pair is far enough apart
  if (kind !== 'coil') {
    for (let y = y0; y <= y1; y += rise) {
      const pairs = kind === 'ladder' ? [[0, 1]] : chains === 1 ? [] : [[0, Math.floor(chains / 2)]];
      for (const [i, j] of pairs) {
        const a = at(y, i), b = at(y, j);
        if (Math.abs(b.x - a.x) < amp * 0.45) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, y);
        ctx.lineTo(b.x, y);
        ctx.strokeStyle = alpha(darken(c.waste, 0.15), 0.75);
        ctx.lineWidth = 2.5 * sc;
        ctx.stroke();
        for (const p of [a, b]) {
          ctx.beginPath();
          ctx.arc(p.x, y, dot, 0, Math.PI * 2);
          ctx.fillStyle = mix(c.warning, c.bgDeep, 0.2);
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();
}

// -- Rutherford's black box, for the explain scene ---------------------------

/** A closed box with a hidden target inside; particles bounce off it. */
export class BlackBox {
  constructor() { this.reset(); }
  reset() {
    this.parts = [];
    this.fired = 0;
    this.back = 0;
    this.done = false;
    this.on = false;
    this.t = 0;
  }
  fire(rnd) {
    this.reset();
    this.fired = 1;
    this.on = true;
    for (let i = 0; i < 26; i++) {
      const j = (rnd() - 0.5) * 80;
      this.parts.push({ x: 44, y: 96 + j, vx: 150 + rnd() * 90, vy: (rnd() - 0.5) * 34, life: 0, back: false });
    }
  }
  step(d) {
    if (!this.on) return;
    this.t += d;
    for (const p of this.parts) {
      if (p.back) {
        p.x -= p.vx * d;
        p.life += d;
        continue;
      }
      const nx = p.x + p.vx * d;
      // the target: a small dense core. Only a few particles come straight back.
      const dx = nx - 176, dy = p.y - 96;
      // a small dense core: only a few of the twenty-odd come back
      if (dx > 0 && dx * dx + dy * dy < 9 * 9) { p.back = true; this.back += 1; continue; }
      if (nx > 150) { p.vy += (96 - p.y) * 0.9 * d; p.y += p.vy * d; }
      p.x = nx;
      p.life += d;
    }
    if (this.parts.every((p) => p.life > 1.3)) { this.on = false; this.done = true; }
  }
  draw(ctx, c, t, x, y, reveal) {
    const bx = x, by = y, bw = 340, bh = 190;
    drawCard(ctx, c, bx, by, bw, bh);
    // the source, so the box is never an empty panel
    rr(ctx, bx + 12, by + 76, 30, 40, 8);
    ctx.fillStyle = darken(c.waste, 0.35);
    ctx.fill();
    rr(ctx, bx + 9, by + 72, 30, 40, 8);
    ctx.fillStyle = mix(c.waste, c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, bx + 36, by + 84, 14, 16, 5);
    ctx.fillStyle = darken(c.stroke, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx + 24, by + 92, 5, 0, Math.PI * 2);
    ctx.fillStyle = this.on ? c.s7 : mix(c.s7, c.bgSurface, 0.45);
    ctx.fill();
    if (!this.fired) {
      // three particles waiting in the barrel
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(bx + 42 + i * 11, by + 92, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.s7, 0.75);
        ctx.fill();
      }
    }
    // the hidden target, drawn only once the learner has read the bounces
    if (reveal) {
      ctx.beginPath();
      ctx.arc(x + 176, y + 96, 15, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s2, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 176, y + 96, 12, 0, Math.PI * 2);
      ctx.fillStyle = c.s2;
      ctx.fill();
      ellipse(ctx, x + 172, y + 92, 4, 2.6, -0.5);
      ctx.fillStyle = lighten(c.s2, 0.6);
      ctx.fill();
    }
    for (const p of this.parts) {
      if (p.x < 4 || p.x > bw - 4) continue;
      ctx.beginPath();
      ctx.arc(x + p.x, y + p.y, p.back ? 5 : 3.4, 0, Math.PI * 2);
      ctx.fillStyle = p.back ? c.bad : c.s7;
      ctx.fill();
    }
  }
}

/** A plain panel card (the shared one is a function; alias for the box above). */
function drawCard(ctx, c, x, y, w, h) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
}

export { drawKabir, pill, popAt, leader, font, mix, alpha, lighten, darken, rr, ellipse, mulberry32, W, H };
