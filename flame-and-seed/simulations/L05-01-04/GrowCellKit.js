/**
 * GrowCellKit - the one growing cell behind every scene of L05-01-04
 * ("Why cells are small"), plus the small parts of the world the three scenes
 * share: the bench, Ajji's bench props, the scale bar, the rotary dial and the
 * mini cells the explain slide compares. No scene class lives here.
 *
 * THE MODEL. Food and oxygen walk in from the skin by random walk (Book III.5)
 * and are burned away everywhere in the cell at a rate the cell sets itself.
 * In the standing state that leaves a supply at every point, and how much is
 * left depends on one thing only: how far the point is from skin. For a
 * sphere of radius r that profile is the exact steady-state solution of
 * D.lap(c) = k.c with the surface held at the outside concentration,
 *
 *     c(rho)/c(surface) = (r/rho) sinh(k.rho) / sinh(k.r),   x = k.r
 *
 * so the centre reads x/sinh(x) and the whole-inside average is
 * 3(x.coth(x) - 1)/x^2. x/sinh(x) = 0.15 (the level below which the cell is
 * called starving) at x = 3.969, and k is fixed at 0.03968 per um, so the cell
 * starves at its centre above a radius of 100 um = a tenth of a millimetre -
 * the number slide s03 states. For a flattened cell the interior is a slab,
 * whose own exact solution is c = 1/cosh(k.d); that is what "flatten" and
 * "fold" are scored with. Every shape here holds the SAME volume, (4/3)pi r^3,
 * which is the whole comparison the slides ask for.
 *
 * Supply that is left is drawn as dots; dots that the local supply cannot
 * sustain are drawn as dim pips. One "run" refills the cell and burns it: a
 * front walks in from the skin and every dot it reaches flashes out, while
 * the pips it passes never light at all. So the picture after a run is the
 * standing state, and the reading on the card is the number behind it.
 */
import {
  mix, darken, lighten, mulberry32, rr, ellipse, blob, sparkle,
  pill, drawWall, drawShelf,
} from '../shared/StoryKit.js';

/** 1/um: the cell's own burn rate, per unit length. Sets where it starves. */
export const K_CONS = 0.03968;
/** The centre supply below which the cell is called starving. */
export const C_STARVE = 0.15;
/** um: the radius at which the centre falls to C_STARVE. Slide s03: 0.1 mm. */
export const R_STAR = 100;
export const R_MAX = 200;
/** The slider's coarse rungs, so "grow it" lands on 1 -> 2 -> 10 and so on. */
export const RUNG = [1, 2, 5, 10, 20, 50, 100, 150, 200];
export const RUN_S = 3.4;      // s: one burn, supply stored to supply spent
export const POP_U = 0.17;     // the front's travel while one dot flashes out
export const N_DOTS = 240;
export const FOLDS = 3;        // ridges across one folded lamella's face
export const LAME = 3;        // lamellae in a folded cell: same volume, r/5 thick each
export const R_MANGO = 40000;  // um: a big mango, 4 cm from the middle
export const R_REAL = 10;      // um: a real cell, for the what-if's first stop

/**
 * The three shapes, all holding the SAME volume, (4/3)pi r^3.
 *   foot - the drawn half-width as a multiple of r
 *   env  - the drawn half-height as a multiple of r
 *   walk - the half-thickness of the INSIDE, as a multiple of r: the longest
 *          walk from skin to the worst-fed point, which is what sets the
 *          supply. A sphere is 1, a flattened cell 1/3, a folded cell 1/5.
 * A folded cell is LAME lamellae of half-thickness r/5, spread over a cylinder
 * of radius sqrt(0.8726) r; 3 x 0.4r x pi x 0.8726 r^2 = the sphere's volume.
 */
export const SHAPES = {
  ball: { key: 'ball', label: 'sphere', foot: 1, env: 1, walk: 1 },
  disc: { key: 'disc', label: 'flat disc', foot: Math.SQRT2, env: 1 / 3, walk: 1 / 3 },
  folded: { key: 'folded', label: 'folded ridges', foot: Math.sqrt(0.8726), env: 0.8, walk: 1 / 5 },
};
export const SHAPE_KEYS = ['ball', 'disc', 'folded'];
export const shapeOptions = () => SHAPE_KEYS.map((k) => ({ value: k, label: SHAPES[k].label }));

// -- geometry, all exact for a sphere -----------------------------------------

export const volume = (r) => (4 / 3) * Math.PI * r * r * r;

/** Footprint radius (um) for a shape of the given sphere radius. */
export const footprint = (shape, r) => SHAPES[shape].foot * r;
/** Half-thickness of the inside (um): the longest walk from skin to the middle. */
export const half = (shape, r) => r * SHAPES[shape].walk;
/** Drawn half-height (um). Only the folded cell differs from its walk. */
export const envHalf = (shape, r) => r * SHAPES[shape].env;

/**
 * Surface area (um2). Exact for a sphere and for the flat disc (two faces and
 * a rim). For the folded cell the lamellae are thin enough that the relation
 * S = V/d is the honest one: every bit of skin has a bit of inside behind it.
 */
export function areaOf(shape, r) {
  if (shape === 'ball') return 4 * Math.PI * r * r;
  if (shape === 'folded') return volume(r) / half(shape, r);
  const R = footprint(shape, r), d = half(shape, r);
  return 2 * Math.PI * R * R + 2 * Math.PI * R * 2 * d;
}

/** Distance from the point (u, v) of one lamella to the NEAREST SKIN, in um. */
export function skinDist(shape, r, u, v) {
  if (shape === 'ball') return r * (1 - Math.hypot(u, v));
  return Math.min(half(shape, r) * (1 - Math.abs(v)), footprint(shape, r) * (1 - Math.abs(u)));
}

/** Supply standing at the centre, as a fraction of the supply at the skin. */
export function centreSupply(shape, r) {
  if (r <= 0) return 0;
  if (shape === 'ball') {
    const x = K_CONS * r;
    return x > 50 ? 0 : x / Math.sinh(x);   // past this the middle is simply empty
  }
  return 1 / Math.cosh(K_CONS * half(shape, r));
}

/** Supply averaged over the whole inside, same fraction. */
export function meanSupply(shape, r) {
  const x = K_CONS * (shape === 'ball' ? r : half(shape, r));
  if (x < 1e-6) return 1;
  if (shape === 'ball') return (3 * (x / Math.tanh(x) - 1)) / (x * x);
  return Math.tanh(x) / x;
}

/** The bit of the inside the skin cannot reach: 0 = all fed, 1 = none. */
export const unsupplied = (shape, r) => 1 - meanSupply(shape, r);

/**
 * The supply standing at one point of the drawn cell. (u, v) is in the unit
 * disc, so for a sphere the point is rho from the middle and the sphere's own
 * profile applies; for a slab-like cell the point's distance to the nearest
 * face is all that matters.
 */
export function supplyAt(shape, r, u, v) {
  if (shape === 'ball') {
    const h = Math.hypot(u, v);
    const a = K_CONS * r * h, b = K_CONS * r;
    if (a < 1e-4) return centreSupply('ball', r);   // the very middle
    // sinh(a)/sinh(b), written so that a mango-sized cell cannot overflow
    return (b > 50 ? Math.exp(a - b) : Math.sinh(a) / Math.sinh(b)) / h;
  }
  return 1 / Math.cosh(K_CONS * skinDist(shape, r, u, v));
}

// -- numbers ------------------------------------------------------------------

/** Indian grouping: 419879 -> 4,19,879. */
export function num(v, dp = 0) {
  const s = v.toFixed(dp);
  const [i, f] = s.split('.');
  const head = i.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const out = i.length > 3 ? head + ',' + i.slice(-3) : i;
  return f ? `${out}.${f}` : out;
}

export function fmtR(r) {
  if (r < 1000) return `${num(r, r < 10 && r % 1 ? 1 : 0)} \u00b5m`;
  if (r < 10000) return `${num(r / 1000, 1)} mm`;
  return `${num(r / 10000, r % 10000 ? 1 : 0)} cm`;
}

export function fmtArea(v) {
  if (v < 1e5) return `${num(v, v < 100 ? 1 : 0)} \u00b5m2`;
  if (v < 1e9) return `${num(v / 1e6, 3)} mm2`;
  return `${num(v / 1e8, 1)} cm2`;
}

export function fmtVol(v) {
  if (v < 1e7) return `${num(v, v < 100 ? 1 : 0)} \u00b5m3`;
  if (v < 1e12) return `${num(v / 1e9, 3)} mm3`;
  return `${num(v / 1e12, 0)} cm3`;
}

export function fmtPct(x) {
  if (x < 0.0005) return '0%';
  return `${num(x * 100, x >= 0.1 ? 0 : 1)}%`;
}

/** A small multiplier: 1 -> "x1", 10000 -> "x10,000", 0.5 -> "x0.5". */
export function fmtMult(m) {
  const whole = Math.abs(m - Math.round(m)) < 0.05;
  if (m >= 10) return `x${num(m, 0)}`;
  if (m >= 1) return `x${num(whole ? Math.round(m) : m, whole ? 0 : 1)}`;
  return `x${num(m, 2)}`;
}

/** Volume per unit skin, as the slide puts it: how much inside, per bit of skin. */
export function fmtRatio(vs) { return `1 : ${num(vs, vs < 10 ? 2 : 0)}`; }

// -- the cell -----------------------------------------------------------------

/** Seeded supply dots in the unit disc, each with its own burn threshold. */
function makeDots(seed, n) {
  const rnd = mulberry32(seed);
  const disc = () => {
    let a = 2, b = 0;
    while (a * a + b * b > 1) { a = rnd() * 2 - 1; b = rnd() * 2 - 1; }
    return [a, b];
  };
  const out = [];
  for (let i = 0; i < n; i++) {
    const [u, v] = disc();
    const [, w] = disc();       // the same draw again, for the folded cell's own sheet
    out.push({ u, v, vl: w, sheet: i % LAME, th: rnd(), ph: rnd() * 6.2832 });
  }
  return out;
}

/** The medium the cell sits in: food and oxygen, everywhere, all the time. */
function makeOutside(seed, n) {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2 + rnd() * 0.3, f: 1.07 + rnd() * 0.16, ph: rnd() * 6.2832 }));
}

const EDGE_N = 84;   // points around the drawn outline

/**
 * One cell: a radius, a shape, the easing between shapes, the burn front and
 * the seeded dot field. Nothing here is per-frame decorative state, so the
 * standing picture is always the model's own answer.
 */
export class Cell {
  constructor(seed = 20260926) {
    this.dots = makeDots(seed, N_DOTS);
    this.out = makeOutside(seed + 91, 34);
    this.r = R_REAL;
    this.shape = 'ball';
    this.flat = 0;          // 0 = a sphere's outline, 1 = the shape's own
    this.fold = 0;          // 0 = smooth faces, 1 = FOLDS ridges
    this.wantFlat = 0;
    this.wantFold = 0;
    this.runT = -1;         // < 0 supply stored; 0..RUN_S burning; = RUN_S spent
    this.t = 0;
  }

  get busy() {
    return (this.flat !== this.wantFlat || this.fold !== this.wantFold)
      || (this.runT >= 0 && this.runT < RUN_S);
  }

  /** How far the burn front has come in, 0..1; negative when nothing has run. */
  get front() {
    // the sweep runs a little past the middle so the deepest dots finish going
    return this.runT < 0 ? -1 : Math.min(1 + POP_U, this.runT / (RUN_S * (1 - POP_U)));
  }

  setR(r, max = R_MAX) {
    const v = Math.max(1, Math.min(max, Math.round(Number(r) || 1)));
    if (v === this.r) { this.startRun(); return; }
    this.r = v;
    this.startRun();
  }

  /** The next rung up the ladder, for the "grow it" button. */
  grow() {
    const i = RUNG.findIndex((x) => x > this.r);
    this.setR(i < 0 ? R_MAX : RUNG[i]);
  }

  setShape(k) {
    if (!SHAPES[k] || k === this.shape) return;
    this.shape = k;
    this.wantFlat = k === 'ball' ? 0 : 1;
    this.wantFold = k === 'folded' ? 1 : 0;
    this.startRun();
  }

  startRun() { this.runT = 0; }

  step(d) {
    this.t += d;
    const k = 1 - Math.exp(-d * 5.5);
    this.flat += (this.wantFlat - this.flat) * k;
    this.fold += (this.wantFold - this.fold) * k;
    if (Math.abs(this.wantFlat - this.flat) < 0.003) this.flat = this.wantFlat;
    if (Math.abs(this.wantFold - this.fold) < 0.003) this.fold = this.wantFold;
    const was = this.runT;
    if (this.runT >= 0 && this.runT < RUN_S) this.runT = Math.min(RUN_S, this.runT + d);
    return was < RUN_S && this.runT >= RUN_S;   // true on the frame the burn ends
  }

  centre() { return centreSupply(this.shape, this.r); }
  fed() { return this.centre() >= C_STARVE; }

  /**
   * px per um on screen for this cell: compressed, so decades fit the frame.
   * `gain` is a camera zoom for a scene that wants its cell larger; the scale
   * bar reads off s, so the zoom never lies about the size.
   */
  scale(maxFoot, gain = 1) {
    const want = gain * 148 * Math.pow(this.r / R_MAX, 0.3);
    return Math.min(want / this.r, maxFoot / footprint(this.shape, this.r));
  }

  /** Half-width, drawn half-height and px per um. */
  box(maxFoot, gain = 1, forceR = 0) {
    const r = this.r, sh = SHAPES[this.shape];
    const s = forceR ? forceR / r : this.scale(maxFoot, gain);
    return {
      s,
      hw: forceR || s * r * (1 + (sh.foot - 1) * this.flat),
      hh: forceR || s * r * (1 - (1 - sh.env) * this.flat),
    };
  }

  /**
   * How the body is stacked. A sphere and a flat cell are one lamella; a
   * folded cell is LAME thin ones, and the fold easing opens them up out of
   * the single sheet they collapse to.
   */
  stack(hh, s) {
    const n = this.shape === 'folded' ? LAME : 1;
    const k = n === LAME ? this.fold : 0;
    const thin = 0.2 * s * this.r;
    return {
      n,
      thick: n === LAME ? hh * (1 - k) + thin * k : hh,
      pitch: n === LAME ? 3 * thin * k : 0,
      amp: n === LAME ? thin * k * 0.46 : 0,
    };
  }

  /** One lamella's outline as a path; `amp` ruffles the two faces. */
  path(ctx, cx, cy, hw, hh, amp) {
    ctx.beginPath();
    for (let i = 0; i <= EDGE_N; i++) {
      const a = (i / EDGE_N) * Math.PI * 2;
      const sn = Math.sin(a), cs = Math.cos(a);
      let y = sn * hh;
      if (amp > 0.3) y += amp * Math.sin(FOLDS * a) * Math.sign(sn);
      const x = cs * hw;
      if (i === 0) ctx.moveTo(cx + x, cy + y); else ctx.lineTo(cx + x, cy + y);
    }
    ctx.closePath();
  }

  /** State of one dot: 'gone' | ['pop', 0..1] | 'lit' | 'pip'. */
  dotState(th, c, front, dFrac) {
    if (th >= c) return 'pip';
    if (front < 0) return 'lit';
    const p = front - dFrac;
    if (p < 0) return 'lit';
    return p < POP_U ? ['pop', p / POP_U] : 'gone';
  }

  /** How many dots to draw, so a small cell is not a solid blob of them. */
  shown(area) { return Math.max(12, Math.min(N_DOTS, Math.round(area / 150))); }

  /** The cell. o: { x, y, maxFoot } - the drawn position, in design px. */
  draw(ctx, c, t, o) {
    const { x: cx, y: cy, maxFoot = 158, gain = 1, forceR = 0 } = o;
    const { hw, hh, s } = this.box(maxFoot, gain, forceR);
    const st = this.stack(hh, s);
    const front = this.front;
    const body = mix(c.bgSurface, c.s5, 0.34);
    const r = this.r, h = half(this.shape, r);
    const sy = [];
    for (let i = 0; i < st.n; i++) sy.push(cy + (i - (st.n - 1) / 2) * st.pitch);

    for (let i = 0; i < st.n; i++) {
      this.path(ctx, cx, sy[i] + 4, hw, st.thick, st.amp);
      ctx.fillStyle = darken(body, 0.42);
      ctx.fill();
    }
    for (let i = 0; i < st.n; i++) {
      this.path(ctx, cx, sy[i], hw, st.thick, st.amp);
      ctx.fillStyle = body;
      ctx.fill();
      ctx.save();
      this.path(ctx, cx, sy[i], hw, st.thick, st.amp);
      ctx.clip();
      // a sheen along the top-left of each membrane, which reads on any shape
      ctx.beginPath();
      ctx.ellipse(cx, sy[i], hw * 0.93, st.thick * 0.93, 0, Math.PI * 0.72, Math.PI * 1.42);
      ctx.strokeStyle = lighten(c.s5, 0.55);
      ctx.lineWidth = Math.max(2, Math.min(6, st.thick * 0.16));
      ctx.stroke();
      if (front >= 0 && front < 1) this._front(ctx, c, cx, sy[i], hw, st.thick, st.amp, front);
      else if (front > 1) this._spent(ctx, c, cx, sy[i], hw, st.thick, st.amp, front - 1);
      this._dots(ctx, c, t, cx, sy[i], hw, st.thick, st.n, i, r, h, front);
      ctx.restore();
      this.path(ctx, cx, sy[i], hw, st.thick, st.amp);
      ctx.strokeStyle = c.s5;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    this._medium(ctx, c, t, cx, cy, hw, st, o.fieldR);
    this._centre(ctx, c, cx, cy, t);
  }

  /** Food and oxygen in the medium all around the cell - "plenty outside". */
  _medium(ctx, c, t, cx, cy, hw, st, fieldR) {
    const hy = st.pitch + st.thick;
    const cap = fieldR ? Math.min(1.24, fieldR / (hw * 1.05)) : 1.24;
    for (const o of this.out) {
      const j = 0.02 * Math.sin(t * 1.1 + o.ph);
      const f = Math.min(cap, o.f + j);
      const px = cx + Math.cos(o.a) * hw * f;
      const py = cy + Math.sin(o.a) * hy * f;
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.water, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = c.water;
      ctx.fill();
    }
  }

  _dots(ctx, c, t, cx, cy, hw, hh, n, i, r, h, front) {
    const show = this.shown(4 * n * hw * hh);
    const stride = N_DOTS / show;
    const rLit = 3.4, rPip = 2.7;
    for (let k = 0; k < show; k++) {
      const dot = this.dots[Math.floor(k * stride)];
      if (n > 1 && dot.sheet !== i) continue;      // each lamella keeps its own dots
      const v = n > 1 ? dot.vl : dot.v;
      const px = cx + dot.u * hw, py = cy + v * hh;
      // the same distance in um the model scored, from the drawn position
      const st = this.dotState(dot.th, supplyAt(this.shape, r, dot.u, v), front, skinDist(this.shape, r, dot.u, v) / h);
      if (st === 'gone') continue;
      if (st === 'pip') {
        ctx.beginPath();
        ctx.arc(px, py, rPip, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgDeep, c.bad, 0.45);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, rPip * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgDeep, c.bad, 0.22);
        ctx.fill();
        continue;
      }
      if (st === 'lit') {
        const j = Math.sin(t * 2.2 + dot.ph) * 0.7;
        ctx.beginPath();
        ctx.arc(px + j, py - j, rLit + 1.5, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.water, 0.4);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px + j, py - j, rLit, 0, Math.PI * 2);
        ctx.fillStyle = c.water;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px + j - 1, py - j - 1, rLit * 0.34, 0, Math.PI * 2);
        ctx.fillStyle = lighten(c.water, 0.7);
        ctx.fill();
        continue;
      }
      const p = st[1];
      ctx.beginPath();
      ctx.arc(px, py, rLit + 7 * p, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 1 - p;
      ctx.stroke();
      ctx.globalAlpha = 1;
      sparkle(ctx, px, py, 5 * (1 - p) + 2, c.warning);
    }
  }

  /** The last moments of the sweep, when only the very middle is still going. */
  _spent(ctx, c, cx, cy, hw, hh, amp, u) {
    if (1 - u > 0.02) return;
    this.path(ctx, cx, cy, hw, hh, amp);
    ctx.fillStyle = mix(c.bgSurface, c.warning, 0.1);
    ctx.fill();
  }

  /** The burn front inside one lamella: everything inside it has burnt out. */
  _front(ctx, c, cx, cy, hw, hh, amp, u) {
    const k = 1 - u;
    if (k < 0.02) return;
    this.path(ctx, cx, cy, hw * k, hh * k, amp * k);
    if (k > 0.06) {
      ctx.fillStyle = mix(c.bgSurface, c.warning, 0.14);
      ctx.fill();
      this.path(ctx, cx, cy, hw * k, hh * k, amp * k);
    }
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  _centre(ctx, c, cx, cy, t) {
    const col = this.fed() ? c.good : c.bad;
    const pulse = 1 + (this.fed() ? 0 : 0.09 * Math.sin(t * 4.2));
    ctx.beginPath();
    ctx.arc(cx, cy, 11 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

// -- the world the three scenes share ------------------------------------------

/**
 * The eyepiece field the cell is seen through: a lit disc with a rim and a
 * little dust, so a small cell is "a small thing in a big field" rather than a
 * dot on a bare wall. field: { x, y, r }.
 */
export function drawField(ctx, c, t, o) {
  const { x, y, r } = o;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.19);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r - 11, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.10);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = mix(c.s5, c.bgDeep, 0.55);
  ctx.lineWidth = 3;
  ctx.stroke();
  // a graticule, so an empty field reads as an instrument and not a void
  ctx.strokeStyle = mix(c.bgDeep, c.s5, 0.42);
  ctx.lineWidth = 2;
  for (const k of [0.42, 0.72]) {
    ctx.beginPath();
    ctx.arc(x, y, r * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([3, 7]);
  ctx.beginPath();
  ctx.moveTo(x - r * 0.9, y); ctx.lineTo(x - r * 0.12, y);
  ctx.moveTo(x + r * 0.12, y); ctx.lineTo(x + r * 0.9, y);
  ctx.moveTo(x, y - r * 0.9); ctx.lineTo(x, y - r * 0.12);
  ctx.moveTo(x, y + r * 0.12); ctx.lineTo(x, y + r * 0.9);
  ctx.stroke();
  ctx.setLineDash([]);
  const rnd = mulberry32(4801);
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2, d = (0.25 + rnd() * 0.66) * r;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.6 + rnd() * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.label, 0.3);
    ctx.fill();
  }
}

/** Warm wall, the bench the cell stands on, and Ajji's two props on it. */
export function drawBench(ctx, c, t, y = 424, field = null, o = {}) {
  drawWall(ctx, c);
  if (field) drawField(ctx, c, t, field);
  drawShelf(ctx, c, 6, 674, y);
  if (o.sprout !== 0) drawSprout(ctx, c, o.sprout ?? 252, y, 0.9, t);
  if (o.book !== 0) drawNotebook(ctx, c, o.book ?? 600, y - 2, 1);
}

/** A pot of moong seedlings: the story clock, small and green. */
export function drawSprout(ctx, c, x, y, s, t) {
  const potW = 46 * s, potH = 30 * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // stems
  for (const [dx, h, ph] of [[-9, 34, 0], [2, 46, 1.1], [12, 28, 2.2]]) {
    const sway = Math.sin(t * 1.5 + ph) * 2.2;
    ctx.beginPath();
    ctx.moveTo(dx * 0.4, -potH + 4);
    ctx.quadraticCurveTo(dx * 0.7 + sway * 0.5, -potH - h * 0.6, dx + sway, -potH - h);
    ctx.strokeStyle = darken(c.mold, 0.25);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (const side of [-1, 1]) {
      const lx = dx + sway + side * 7, ly = -potH - h + (side > 0 ? -3 : 2);
      ellipse(ctx, lx, ly, 7.5, 4.6, side * 0.5);
      ctx.fillStyle = mix(c.mold, c.good, 0.25);
      ctx.fill();
      ellipse(ctx, lx - 1.4, ly - 1.2, 3, 1.7, side * 0.5);
      ctx.fillStyle = lighten(c.mold, 0.5);
      ctx.fill();
    }
  }
  // pot
  rr(ctx, -potW / 2, -potH + 3, potW, potH, 6);
  ctx.fillStyle = darken(c.s6, 0.42);
  ctx.fill();
  rr(ctx, -potW / 2, -potH, potW, potH, 6);
  ctx.fillStyle = c.s6;
  ctx.fill();
  rr(ctx, -potW / 2 - 3, -potH - 5, potW + 6, 8, 4);
  ctx.fillStyle = darken(c.s6, 0.42);
  ctx.fill();
  rr(ctx, -potW / 2 - 3, -potH - 8, potW + 6, 8, 4);
  ctx.fillStyle = mix(c.s6, c.warning, 0.25);
  ctx.fill();
  ctx.restore();
}

/** Ajji's notebook, closed, spine to the left. */
export function drawNotebook(ctx, c, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  rr(ctx, -40, -25, 84, 26, 5);
  ctx.fillStyle = darken(c.raised, 0.5);
  ctx.fill();
  rr(ctx, -44, -30, 84, 26, 5);
  ctx.fillStyle = mix(c.raised, c.warning, 0.18);
  ctx.fill();
  ctx.strokeStyle = mix(c.stroke, c.label, 0.25);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, -32, -26, 66, 4, 2);
  ctx.fillStyle = mix(c.raised, c.label, 0.35);
  ctx.fill();
  rr(ctx, -44, -30, 12, 26, 5);
  ctx.fillStyle = c.s4;
  ctx.fill();
  ctx.restore();
}

/** A round-numbered scale bar for the cell's own px per um. */
export function drawScaleBar(ctx, c, x, y, pxPerUm, r) {
  const steps = [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 40000];
  let um = steps[0], len = pxPerUm * um;
  for (const s of steps) { if (pxPerUm * s <= 104) { um = s; len = pxPerUm * um; } }
  const y0 = y - 3;
  rr(ctx, x, y0 + 3, len, 7, 3.5);
  ctx.fillStyle = darken(c.raised, 0.5);
  ctx.fill();
  rr(ctx, x, y0, len, 7, 3.5);
  ctx.fillStyle = mix(c.raised, c.label, 0.42);
  ctx.fill();
  ctx.strokeStyle = mix(c.stroke, c.bgDeep, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, fmtBar(um), x + len + 12, y, { bg: c.labelMuted, size: 14, align: 'left' });
}

function fmtBar(um) {
  if (um < 1) return `${num(um * 1000, 0)} nm`;
  if (um < 1000) return `${num(um, 0)} \u00b5m`;
  if (um < 10000) return `${num(um / 1000, 1)} mm`;
  return `${num(um / 10000, 1)} cm`;
}

/** A tick or a cross, for a verdict. */
export function mark(ctx, c, x, y, ok, size = 13) {
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - size * 0.4, y + size * 0.04);
    ctx.lineTo(x - size * 0.1, y + size * 0.34);
    ctx.lineTo(x + size * 0.42, y - size * 0.32);
  } else {
    ctx.moveTo(x - size * 0.36, y - size * 0.36);
    ctx.lineTo(x + size * 0.36, y + size * 0.36);
    ctx.moveTo(x + size * 0.36, y - size * 0.36);
    ctx.lineTo(x - size * 0.36, y + size * 0.36);
  }
  ctx.stroke();
}

/** A small cell for the explain slide's comparison rows. */
export function drawMiniCell(ctx, c, x, y, R, o = {}) {
  const wide = o.wide ?? 1;
  const hw = R, hh = R / wide;
  const body = mix(c.bgSurface, c.s5, 0.34);
  ellipse(ctx, x, y + 3, hw, hh);
  ctx.fillStyle = darken(body, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, hw, hh);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = c.s5;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (o.ridges) {
    ctx.strokeStyle = mix(c.s5, c.label, 0.35);
    ctx.lineWidth = 2;
    for (let i = 1; i <= o.ridges; i++) {
      const f = i / (o.ridges + 1);
      ctx.beginPath();
      ctx.moveTo(x - hw * (1 - f), y - hh * 0.55);
      ctx.quadraticCurveTo(x, y - hh * 0.9, x + hw * (1 - f), y - hh * 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - hw * (1 - f), y + hh * 0.55);
      ctx.quadraticCurveTo(x, y + hh * 0.9, x + hw * (1 - f), y + hh * 0.55);
      ctx.stroke();
    }
  }
  // the middle, which is the whole point of the row
  const col = (o.centre ?? 1) >= C_STARVE ? c.good : c.bad;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(3.5, hh * 0.3), 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  for (let i = 0; i < (o.dots ?? 8); i++) {
    const a = (i / (o.dots ?? 8)) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * hw * 0.62, y + Math.sin(a) * hh * 0.62, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = c.water;
    ctx.fill();
  }
}

/** "Many small cells" - the other escape, Book VII. */
export function drawMiniCluster(ctx, c, x, y, R) {
  // a heap of small cells: every one of them is comfortably fed
  const spots = [[-1.5, -0.6], [-0.4, -1.3], [0.8, -0.5], [1.6, 0.1], [-1.2, 0.7], [0.1, 0.4], [1.1, 1.1], [-0.3, 1.5]];
  spots.forEach(([dx, dy], i) => {
    const px = x + dx * R * 0.5, py = y + dy * R * 0.5;
    ellipse(ctx, px, py + 2, R * 0.3, R * 0.3);
    ctx.fillStyle = darken(c.s5, 0.45);
    ctx.fill();
    ellipse(ctx, px, py, R * 0.3, R * 0.3);
    ctx.fillStyle = mix(c.bgSurface, c.s5, 0.34);
    ctx.fill();
    ctx.strokeStyle = c.s5;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, R * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = c.good;
    ctx.fill();
    if (i === 3) {
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fillStyle = c.s4;
      ctx.fill();
    }
  });
}

/** The mitochondrion from yesterday: a bean with deep folds inside it. */
export function drawMito(ctx, c, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  blob(ctx, 0, 0, 22, 13, 7, 0.06, t * 0.5);
  ctx.fillStyle = darken(c.s4, 0.42);
  ctx.fill();
  blob(ctx, 0, -2, 22, 13, 7, 0.06, t * 0.5);
  ctx.fillStyle = mix(c.s4, c.bgSurface, 0.35);
  ctx.fill();
  ctx.strokeStyle = darken(c.s4, 0.35);
  ctx.lineWidth = 2.5;
  blob(ctx, 0, -2, 22, 13, 7, 0.06, t * 0.5);
  ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 7.5 - 3, -12);
    ctx.quadraticCurveTo(i * 7.5 + 3, -6 + Math.sin(t * 1.6 + i) * 1.2, i * 7.5 - 1, -1);
    ctx.quadraticCurveTo(i * 7.5 - 5, 3, i * 7.5 - 6, 7);
    ctx.strokeStyle = darken(c.s4, 0.55);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ellipse(ctx, -11, -8, 6, 3, -0.4);
  ctx.fillStyle = lighten(c.s4, 0.5);
  ctx.fill();
  ctx.restore();
}

/** A mango, drawn to whatever size the cell has reached, so the two compare. */
export function drawMango(ctx, c, x, y, R, t) {
  const rx = R * 0.82, ry = R * 1.06;
  ellipse(ctx, x + 3, y + 4, rx, ry, -0.2);
  ctx.fillStyle = darken(c.s8, 0.45);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.2);
  ellipse(ctx, 0, 0, rx, ry);
  ctx.fillStyle = mix(c.s2, c.s8, 0.35);
  ctx.fill();
  ellipse(ctx, -rx * 0.34, -ry * 0.3, rx * 0.34, ry * 0.4, -0.4);
  ctx.fillStyle = lighten(c.s2, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.quadraticCurveTo(4, -ry - R * 0.24, R * 0.1, -ry - R * 0.3);
  ctx.strokeStyle = darken(c.waste, 0.3);
  ctx.lineWidth = Math.max(2, R * 0.06);
  ctx.lineCap = 'round';
  ctx.stroke();
  ellipse(ctx, R * 0.3, -ry - R * 0.16, R * 0.2, R * 0.1, -0.5);
  ctx.fillStyle = c.mold;
  ctx.fill();
  ctx.restore();
}

/**
 * The rotary radius dial. u is 0..1 around it. o: { locked, markAt, hold }
 * marks a named stop and greys the knob while the dial is locked.
 */
export function drawDial(ctx, c, x, y, r, u, o = {}) {
  const ang = Math.PI * 0.78 + u * Math.PI * 1.44;
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = o.locked ? mix(c.bgSurface, c.labelMuted, 0.16) : mix(c.bgSurface, c.label, 0.08);
  ctx.fill();
  ctx.strokeStyle = o.locked ? mix(c.stroke, c.bgDeep, 0.3) : c.accent;
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * 0.78 + (i / 6) * Math.PI * 1.44;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 11), y + Math.sin(a) * (r - 11));
    ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (o.markAt != null) {
    const a = Math.PI * 0.78 + Math.max(0, Math.min(1, o.markAt)) * Math.PI * 1.44;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7), 4, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  ctx.save();
  ctx.globalAlpha = o.locked ? 0.45 : 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang) * (r - 12), y + Math.sin(ang) * (r - 12));
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fillStyle = c.label;
  ctx.fill();
  if (o.locked) {
    rr(ctx, x - 9, y - 3, 18, 13, 3);
    ctx.fillStyle = c.labelMuted;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 3, 6, Math.PI, 0);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  return { ang };
}
