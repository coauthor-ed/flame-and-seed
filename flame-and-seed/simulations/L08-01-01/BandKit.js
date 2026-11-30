/**
 * BandKit - the shared model and drawing for L08-01-01, the band predictor:
 * Meselson and Stahl's three copying hypotheses and the band pattern each one
 * claims, the density-gradient tube the DNA is read in, the centrifuge that
 * spins it, the two nitrogen flasks, and the weighted double helix the
 * hypotheses are cartoons of. Not a scene: nothing here extends StoryScene.
 *
 * One number runs the whole model: a DNA molecule's heaviness, written as a
 * fraction. 1 is all-heavy (every base carries the extra nitrogen of Book I),
 * 0 is all-light. A molecule of fraction f sits at height 1 - f up the tube,
 * because heavy DNA sinks. So "halfway" is f = 0.5 by definition, and a
 * hypothesis is only ever a claim about fractions and how much of the DNA sits
 * in each one. The drawing, the prediction cards and the real runs all read
 * that one number, so nothing can disagree with anything else.
 *
 * Model numbers (the slides give none, so these are the scene's own):
 *   One helix of six base pairs: the top strand AGTCAT, its partner TCAGTA.
 *   Grown for many generations in heavy nitrogen, every base is heavy, so the
 *   founding helix is f = 1. Switched to light nitrogen, every strand built
 *   afterwards is f = 0.
 *   Two original heavy strands exist for ever and every division doubles the
 *   number of helices, so the half-heavy share after n divisions is 2/2^n:
 *   100% after one, 50% after two, 25% after three. The lesson's own
 *   multiple-choice question counts the same three numbers, and they add up:
 *   heavy strands 2, total strands 2^n.
 *   The three claims after one division: whole-kept says heavy 50% and light
 *   50%; half-and-half and patchwork both say a single band, halfway. After
 *   two: whole-kept's original is still one molecule in four, so it says heavy
 *   25% and light 75%; half-and-half says halfway 50% and light 50%; patchwork
 *   says one band drifting towards light, f = 0.25, the average of a patchwork
 *   strand.
 *   The real runs: one band halfway, then two bands, halfway and light, equal.
 *   So only half-and-half matches both. That is the slide's answer, reached by
 *   arithmetic rather than by assertion.
 *   The spin: hours at 50 000 rpm in the real experiment, 2.6 s on screen.
 */
import {
  rr, ellipse, pill, font, mix, alpha, darken, lighten, drawCard, mulberry32, outBack,
} from '../shared/StoryKit.js';
import { baseCol, bondsOf, drawBaseToken } from '../L04-08-03/ChargaffKit.js';
import { drawRail } from '../L04-08-04/HelixZipperKit.js';

export { baseCol, bondsOf, drawBaseToken, mark } from '../L04-08-03/ChargaffKit.js';
export { drawBalance } from '../shared/LabKit.js';

// -- The strand ------------------------------------------------------------------------------

/** The founding helix, all heavy, six base pairs. */
export const STRAND = 'AGTCAT';
export const UNDER = 'TCAGTA';
export const PAIRS = STRAND.length;

/** A base token carrying a neutron: the ring plus a bright mass dot. */
export function isHeavy(f) { return f >= 0.75; }

// -- The three hypotheses ----------------------------------------------------------------------

/**
 * The three ways of copying that were proposed in 1958. Each one is a claim
 * about the fractions the next batch of DNA will have, which is the only thing
 * the centrifuge can see. `copy` is the cartoon's one-line mechanism, held in
 * the Kit so the three scenes never word it differently.
 */
export const HYPO = [
  {
    key: 'whole', tag: 'whole-kept', copy: 'kept whole', col: 's5',
    one: [{ frac: 1, share: 0.5 }, { frac: 0, share: 0.5 }],
    two: [{ frac: 1, share: 0.25 }, { frac: 0, share: 0.75 }],
    three: [{ frac: 1, share: 0.125 }, { frac: 0, share: 0.875 }],
  },
  {
    key: 'half', tag: 'half-and-half', copy: 'one old, one new', col: 'warning',
    one: [{ frac: 0.5, share: 1 }],
    two: [{ frac: 0.5, share: 0.5 }, { frac: 0, share: 0.5 }],
    three: [{ frac: 0.5, share: 0.25 }, { frac: 0, share: 0.75 }],
  },
  {
    key: 'patch', tag: 'patchwork', copy: 'old and new mixed', col: 's4',
    one: [{ frac: 0.5, share: 1 }],
    two: [{ frac: 0.25, share: 1 }],
    three: [{ frac: 0.125, share: 1 }],
  },
];
export const HYPO_BY_KEY = Object.fromEntries(HYPO.map((h) => [h.key, h]));
export const HYPO_KEYS = HYPO.map((h) => h.key);

/** The only hypothesis that matches both real runs. */
export const SURVIVOR = 'half';

/** What the real centrifuge read: the half-heavy share after n divisions. */
export function realBands(gen) {
  const half = Math.pow(2, 1 - gen);
  if (gen <= 1) return [{ frac: 0.5, share: 1 }];
  return [{ frac: 0.5, share: half }, { frac: 0, share: 1 - half }];
}

/** A hypothesis's claim after n divisions (1, 2 or 3). */
export function hypoBands(key, gen) {
  const h = HYPO_BY_KEY[key];
  if (!h) return [];
  return (h[['one', 'two', 'three'][Math.max(0, Math.min(2, gen - 1))]] || []).map((b) => ({ ...b }));
}

/**
 * Does a hypothesis's claim match the real reading? Fractions are compared on
 * a quarter step, because a patchwork band can only ever land on a quarter of
 * heavy nitrogen no matter how the old and new pieces fall.
 */
export function matches(key, gen) {
  const a = hypoBands(key, gen).map((b) => `${Math.round(b.frac * 4)}:${Math.round(b.share * 4)}`).sort().join(' ');
  const r = realBands(gen).map((b) => `${Math.round(b.frac * 4)}:${Math.round(b.share * 4)}`).sort().join(' ');
  return a === r;
}

/** The short chip text for one band: its level name and its share. */
export function levelName(frac) {
  if (frac >= 0.75) return 'heavy';
  if (frac >= 0.375) return 'halfway';
  if (frac > 0) return 'drifting';
  return 'light';
}
export const LEVEL_COL = { heavy: 's5', half: 'warning', drift: 's2', light: 's1' };
export function bandCol(c, frac) {
  if (frac >= 0.75) return c.s5;
  if (frac >= 0.375) return c.warning;
  if (frac > 0) return c.s2;
  return c.s1;
}
export function bandText(b) {
  return `${levelName(b.frac)} ${Math.round(b.share * 100)}%`;
}
/**
 * '1 band, halfway' / '2 bands' - a plain count, never a sentence. `short`
 * drops the level, for the narrow scoreboard cells where the stack beside it
 * already shows where the band sits.
 */
export function bandCountText(bands, short = false) {
  if (!bands.length) return short ? 'none' : 'no band yet';
  if (bands.length === 1) return short ? '1 band' : `1 band, ${levelName(bands[0].frac)}`;
  return `${bands.length} bands`;
}

// -- Tube geometry ---------------------------------------------------------------------------

/** A sample tube: a test tube with a round bottom, a cap, and the fluid inside it. */
export function tubeGeom(cx, top, h, w) {
  const foot = w / 2;
  const x0 = cx - w / 2;
  const y1 = top + h;
  const iy0 = top + 13;
  const iy1 = y1 - foot - 13;
  return { cx, x0, x1: cx + w / 2, y0: top, y1, w, h, foot, iw: w - 13, iy0, iy1, ih: iy1 - iy0, r: Math.max(5, w * 0.18) };
}

/** Where a molecule of heaviness `frac` comes to rest. Heavy sinks, so frac 1 is at the bottom. */
export function bandY(g, frac) {
  return g.iy1 - (1 - frac) * g.ih;
}

// -- Drawing: the tube ------------------------------------------------------------------------

/** The glass, the cap, the fluid and the highlight. Drawn first; bands go over it. */
export function drawTubeShell(ctx, c, g, o = {}) {
  const col = mix(c.glass, c.bgSurface, 0.12);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(g.x0, g.y0 + g.r);
    ctx.quadraticCurveTo(g.x0, g.y0, g.x0 + g.r, g.y0);
    ctx.lineTo(g.x1 - g.r, g.y0);
    ctx.quadraticCurveTo(g.x1, g.y0, g.x1, g.y0 + g.r);
    ctx.lineTo(g.x1, g.y1 - g.foot);
    ctx.arc(g.cx, g.y1 - g.foot, g.foot, 0, Math.PI);
    ctx.lineTo(g.x0, g.y0 + g.r);
    ctx.closePath();
  };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the fluid
  ctx.save();
  path();
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.16);
  ctx.fillRect(g.x0, g.iy0 - 8, g.w, g.iy1 - g.iy0 + g.foot + 22);
  if (o.dots) drawSmear(ctx, c, g, o.dots);
  ctx.restore();
  path();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.stroke();
  // the glass highlight, a short arc on the shoulder
  ctx.beginPath();
  ctx.arc(g.x0 + g.foot, g.y0 + g.r, g.foot - 13, Math.PI * 1.12, Math.PI * 1.38);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.75);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  if (o.cap !== false) {
    const cw = g.w * 0.62;
    rr(ctx, g.cx - cw / 2, g.y0 - 11, cw, 13, 5);
    ctx.fillStyle = darken(c.s5, 0.4);
    ctx.fill();
    rr(ctx, g.cx - cw / 2, g.y0 - 13, cw, 11, 5);
    ctx.fillStyle = c.s5;
    ctx.fill();
  }
}

/** The three density marks beside a full-size tube: heavy at the bottom, light at the top. */
export function drawDensityScale(ctx, c, g, o = {}) {
  const x = g.x0 - 12;
  const marks = [
    { frac: 1, name: 'heavy' }, { frac: 0.5, name: 'halfway' }, { frac: 0, name: 'light' },
  ];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, g.iy0 - 2); ctx.lineTo(x, g.iy1 + 2);
  ctx.strokeStyle = alpha(c.labelMuted, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const m of marks) {
    const y = bandY(g, m.frac);
    ctx.beginPath();
    ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y);
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    pill(ctx, c, m.name, x - 10, y, { bg: bandCol(c, m.frac), size: 14, align: 'right' });
  }
  ctx.restore();
  if (o.title) pill(ctx, c, o.title, g.cx, g.y0 - 34, { bg: c.s5, size: 15 });
}

/**
 * The DNA before the spin: a smear of it through the whole fluid, which is what
 * a real tube looks like before it goes on the rotor. Seeded, so it is the
 * same smear every frame and the loop can park on it.
 */
export function drawSmear(ctx, c, g, n = 22) {
  const rnd = mulberry32(5);
  ctx.save();
  ctx.fillStyle = alpha(mix(c.glass, c.bgSurface, 0.45), 0.85);
  for (let i = 0; i < n; i++) {
    const x = g.x0 + 7 + rnd() * (g.iw - 14);
    const y = g.iy0 - 4 + rnd() * (g.iy1 - g.iy0 + g.foot * 0.5);
    ctx.beginPath();
    ctx.ellipse(x, y, 2.1, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Short dashed marks inside a tube at the densities the learner can mark. */
export function drawStops(ctx, c, g, fracs) {
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.4);
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 6]);
  for (const f of fracs) {
    const y = bandY(g, f);
    ctx.beginPath();
    ctx.moveTo(g.cx - g.iw / 2 + 2, y);
    ctx.lineTo(g.cx + g.iw / 2 - 2, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * The bands inside a tube. Each is a bar of the molecule's own colour at the
 * height its fraction gives, a touch brighter the more DNA is in it. Nothing
 * is written on a band: the reading goes on chips beside the tube, so nothing
 * ever covers the evidence.
 */
export function drawBands(ctx, c, g, bands, o = {}) {
  const h = o.h ?? Math.max(12, Math.min(20, g.ih * 0.13));
  for (const b of bands) {
    const a = b.a ?? 1;
    if (a <= 0.01) continue;
    const col = bandCol(c, b.frac);
    const y = bandY(g, b.frac);
    const hh = h * a;
    const w = g.iw * (o.grow ?? 1);
    const x = g.cx - w / 2;
    ctx.save();
    ctx.globalAlpha *= a * (0.5 + 0.5 * b.share);
    rr(ctx, x, y - hh / 2 + 3, w, hh, 5);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, x, y - hh / 2, w, hh, 5);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x + 4, y - hh / 2 + 3, w - 8, Math.max(2, hh * 0.26), 3);
    ctx.fillStyle = alpha(lighten(col, 0.55), 0.85);
    ctx.fill();
    ctx.restore();
  }
}

/** A whole reading: shell, bands, scale, and one chip per band chained by width. */
export function drawTubeRig(ctx, c, g, bands, o = {}) {
  drawTubeShell(ctx, c, g, { cap: o.cap !== false, dots: o.dots });
  drawBands(ctx, c, g, bands, o);
  if (o.scale !== false) drawDensityScale(ctx, c, g, { title: o.title });
  if (o.readout) {
    let y = g.iy0 - 8;
    for (const b of bands) {
      if ((b.a ?? 1) < 0.5) continue;
      pill(ctx, c, bandText(b), g.x1 + 16, bandY(g, b.frac), { bg: bandCol(c, b.frac), size: 15, align: 'left' });
      y += 1;
    }
  }
  return g;
}

/**
 * The record glyph: the bands a tube would show, drawn as short bars at the
 * heights their fractions give, inside a faint outline. A whole mini tube is
 * too tall to sit in a table row; this says the same thing in half the height.
 */
export function drawBandStack(ctx, c, x, y, w, h, bands) {
  rr(ctx, x, y, w, h, Math.min(9, w / 2));
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.12);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.7);
  ctx.lineWidth = 3;
  ctx.stroke();
  const ih = h - 8;
  for (const b of bands) {
    const by = y + 4 + (1 - b.frac) * ih - 3;
    const bw = w - 12;
    rr(ctx, x + 6, by, bw, 6, 3);
    ctx.fillStyle = darken(bandCol(c, b.frac), 0.4);
    ctx.fill();
    rr(ctx, x + 6, by - 2, bw, 6, 3);
    ctx.fillStyle = bandCol(c, b.frac);
    ctx.fill();
  }
}

/** A small tube for a prediction card: no scale, no cap, bands only. */
export function drawMiniTube(ctx, c, cx, top, h, w, bands, o = {}) {
  const g = tubeGeom(cx, top, h, w);
  drawTubeShell(ctx, c, g, { cap: false, dots: o.dots });
  drawBands(ctx, c, g, bands, { h: Math.max(9, w * 0.2), grow: o.grow ?? 1 });
  return g;
}

// -- The centrifuge ---------------------------------------------------------------------------

export const RIG = { w: 250, h: 132 };
export const SPIN_S = 2.6;
export const SETTLE_S = 1.3;
const LOAD_S = 0.5;

/**
 * Ajji's bench centrifuge. The run: the lid shuts (0.5 s), the rotor blurs for
 * SPIN_S, the lid opens and the tube comes back out, then the molecules settle
 * to their density and the bands grow. `step` returns the name of the phase
 * that just ended, so a scene can log the reading and pop its verdict chips.
 */
export class Centrifuge {
  constructor(seed = 7) {
    this.seed = seed;
    this.target = [];
    this.shown = [];
    this.phase = 'idle';
    this.pt = 0;
    this.lid = 0;            // 0 open, 1 shut
    this.spin = 0;           // 0..1 rotor blur
    this.motes = [];
    this.ran = 0;
  }

  reset() {
    this.target = [];
    this.shown = [];
    this.phase = 'idle';
    this.pt = 0;
    this.lid = 0;
    this.spin = 0;
    this.motes = [];
    // the run counter only seeds the mote scatter; a reset puts it back so a
    // scene that resets on every beat always draws the same first run
    this.ran = 0;
  }

  /** Start a run to this band pattern. `bands` is copied, so a scene can keep its own. */
  run(bands) {
    this.target = (bands || []).map((b) => ({ frac: b.frac, share: b.share, a: 0 }));
    this.shown = this.target.map((b) => ({ ...b, a: 0 }));
    this.phase = 'load';
    this.pt = 0;
    this.spin = 0;
    this.ran += 1;
    const rnd = mulberry32(this.seed + this.ran);
    this.motes = [];
    for (let i = 0; i < 18; i++) {
      const b = this.target[Math.floor(rnd() * this.target.length)] || this.target[0];
      if (!b) break;
      this.motes.push({ frac: b.frac, x0: rnd(), y0: rnd(), d: rnd() * 0.4, u: 0 });
    }
  }

  get moving() {
    return this.phase !== 'idle' && this.phase !== 'done';
  }
  get atStand() { return this.phase === 'idle' || this.phase === 'settle' || this.phase === 'done'; }
  /** How far the run has got, 0..1, for the progress pips under the machine. */
  get progress() {
    if (this.phase === 'idle') return 0;
    if (this.phase === 'done') return 1;
    const total = LOAD_S * 2 + SPIN_S + SETTLE_S;
    if (this.phase === 'load') return (this.pt / LOAD_S) * 0.12;
    if (this.phase === 'spin') return 0.12 + 0.66 * (this.pt / SPIN_S);
    if (this.phase === 'open') return 0.78 + 0.08 * (this.pt / LOAD_S);
    return 0.86 + 0.14 * Math.min(1, this.pt / SETTLE_S);
  }

  /** Returns 'spin', 'settle' or 'done' as each phase ends. */
  step(d) {
    if (!this.moving) return null;
    this.pt += d;
    let event = null;
    if (this.phase === 'load') {
      this.lid = Math.min(1, this.pt / LOAD_S);
      if (this.pt >= LOAD_S) { this.phase = 'spin'; this.pt = 0; this.lid = 1; }
    } else if (this.phase === 'spin') {
      this.spin = Math.min(1, this.pt / 0.4);
      if (this.pt >= SPIN_S) { this.phase = 'open'; this.pt = 0; event = 'spin'; }
    } else if (this.phase === 'open') {
      this.spin = Math.max(0, 1 - this.pt / 0.3);
      this.lid = Math.max(0, 1 - this.pt / LOAD_S);
      if (this.pt >= LOAD_S) { this.phase = 'settle'; this.pt = 0; this.lid = 0; event = 'settle'; }
    } else if (this.phase === 'settle') {
      const u = Math.min(1, this.pt / SETTLE_S);
      for (const m of this.motes) {
        const k = Math.max(0, Math.min(1, (this.pt - m.d) / (SETTLE_S * 0.55)));
        m.u = k * k * (3 - 2 * k);
      }
      for (const b of this.shown) b.a = Math.max(0, Math.min(1, (this.pt - SETTLE_S * 0.4) / (SETTLE_S * 0.5)));
      if (u >= 1) { this.phase = 'done'; this.pt = 0; this.spin = 0; this.motes = []; event = 'done'; }
    }
    return event;
  }
}

/** The machine on the bench. o: { cx, y, lid, spin, t, shake } */
export function drawCentrifuge(ctx, c, o) {
  const w = RIG.w;
  const h = RIG.h;
  const x = o.cx - w / 2;
  const y = o.y;
  const spin = o.spin ?? 0;
  const shake = spin > 0.05 ? Math.sin(o.t * 41) * 2.2 * spin : 0;
  const body = mix(c.labelMuted, c.bgSurface, 0.22);
  ctx.save();
  ctx.translate(shake, 0);
  // the bowl the rotor sits in
  ctx.beginPath();
  ctx.ellipse(o.cx, y + 12, w * 0.42, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(o.cx, y + 8, w * 0.42, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.22);
  ctx.fill();
  // the rotor, a blurred disc while it turns
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(o.cx, y + 8, w * 0.34, 17, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.3);
  ctx.fillRect(x, y - 20, w, 60);
  const turns = spin > 0.05 ? o.t * 22 * spin : 0.4;
  for (let i = 0; i < 4; i++) {
    const a = turns + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.ellipse(o.cx, y + 8, w * 0.34, 17, 0, a, a + 0.5);
    ctx.strokeStyle = spin > 0.05 ? alpha(c.accent, 0.85) : alpha(c.stroke, 0.8);
    ctx.lineWidth = spin > 0.05 ? 4 : 2.5;
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(o.cx, y + 8, w * 0.34, 17, 0, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // the body
  rr(ctx, x, y + 14, w, h - 14, 12);
  ctx.fillStyle = darken(body, 0.38);
  ctx.fill();
  rr(ctx, x, y + 10, w, h - 10, 12);
  ctx.fillStyle = body;
  ctx.fill();
  rr(ctx, x + 12, y + 22, w - 24, 12, 6);
  ctx.fillStyle = lighten(body, 0.3);
  ctx.fill();
  // vent slots and the power lamp
  ctx.save();
  ctx.strokeStyle = alpha(darken(body, 0.35), 0.9);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const vy = y + 44 + i * 9;
    ctx.beginPath();
    ctx.moveTo(x + 76, vy); ctx.lineTo(x + w - 26, vy);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x + 30, y + 98, 10, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 30, y + 98, 7, 0, Math.PI * 2);
  ctx.fillStyle = spin > 0.05 ? c.warning : mix(c.bgSurface, c.labelMuted, 0.4);
  ctx.fill();
  // the machine's own name plate
  rr(ctx, x + 76, y + 87, 100, 30, 7);
  ctx.fillStyle = darken(c.bgSurface, 0.2);
  ctx.fill();
  rr(ctx, x + 76, y + 84, 100, 30, 7);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.12);
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('50 000 rpm', x + 126, y + 100);
  // the lid, hinging open at the back
  ctx.save();
  ctx.translate(o.cx, y + 8);
  const ang = -1.0 * (1 - (o.lid ?? 0));
  ctx.scale(1, Math.max(0.14, Math.cos(ang)));
  rr(ctx, -w * 0.46, -14, w * 0.92, 20, 8);
  ctx.fillStyle = darken(c.s5, 0.3);
  ctx.fill();
  rr(ctx, -w * 0.46, -17, w * 0.92, 18, 8);
  ctx.fillStyle = c.s5;
  ctx.fill();
  rr(ctx, -w * 0.12, -24, w * 0.24, 10, 5);
  ctx.fillStyle = lighten(c.s5, 0.35);
  ctx.fill();
  ctx.restore();
  // the dial and its needle
  ctx.beginPath();
  ctx.arc(x + 34, y + 78, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 34, y + 78, 12, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.16);
  ctx.fill();
  const na = -2.2 + (0.6 + 2.4 * spin);
  ctx.beginPath();
  ctx.moveTo(x + 34, y + 78);
  ctx.lineTo(x + 34 + Math.cos(na) * 9, y + 78 + Math.sin(na) * 9);
  ctx.strokeStyle = c.flame;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/**
 * How far the run has got, as a track on the machine's own face. `read` turns
 * the track green once the bands are in and the reading is there to be had.
 */
export function drawSpinTrack(ctx, c, rig, x, y, w, read = false) {
  rr(ctx, x, y, w, 10, 5);
  ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.22);
  ctx.fill();
  if (rig.progress > 0.01) {
    rr(ctx, x + 2, y + 2, Math.max(4, (w - 4) * rig.progress), 6, 3);
    ctx.fillStyle = read ? c.good : c.accent;
    ctx.fill();
  }
}

// -- Molecules settling in a tube -------------------------------------------------------------

/**
 * The DNA in the tube while it settles: a small token per molecule, easing to
 * the height its fraction gives, then going quiet as the band grows over it.
 * The tokens are what make the run read as a run and not a fade.
 */
export function drawMotes(ctx, c, g, rig, t) {
  if (!rig.motes.length) return;
  ctx.save();
  for (const m of rig.motes) {
    const u = m.u;
    const y = g.iy0 + m.y0 * g.ih + (bandY(g, m.frac) - (g.iy0 + m.y0 * g.ih)) * outBack(u);
    const x = g.cx + (m.x0 - 0.5) * g.iw * (1 - outBack(u));
    const a = 1 - Math.max(0, (u - 0.55) / 0.45);
    if (a <= 0.02) continue;
    const col = bandCol(c, m.frac);
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(x, y + 2, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

// -- The nitrogen flasks ----------------------------------------------------------------------

/**
 * A nitrogen atom as the Lens draws it: the same atom with or without the one
 * extra neutron, so a heavy flask and a light flask differ by exactly one dot.
 * `heavy` adds the neutron in warning colour and gives the whole atom a ring.
 */
export function drawNitrogen(ctx, c, x, y, r, heavy) {
  const col = heavy ? c.s5 : c.s1;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.38, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  rr(ctx, x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7, r * 0.3);
  ctx.fillStyle = col; ctx.fill();
  ctx.fillStyle = darken(col, 0.78);
  ctx.font = font(c, 800, Math.round(r * 1.05), true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', x, y + 1);
  if (heavy) {
    ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
}

/**
 * A growth flask, the one Meselson and Stahl used: a conical flask with a
 * stopper and a cotton plug, broth tinted by which nitrogen it holds. o:
 * { cx, y, w, h, heavy, broth, t, bubbles }
 */
export function drawFlask(ctx, c, o) {
  const w = o.w ?? 84;
  const h = o.h ?? 96;
  const neck = w * 0.3;
  const x0 = o.cx - w / 2;
  const y1 = o.y;
  const yTop = y1 - h;
  const broth = o.broth ?? 0.52;
  const col = o.heavy ? c.s5 : c.s1;
  const glass = mix(c.glass, c.bgSurface, 0.1);
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(o.cx - neck / 2, yTop + 10);
    ctx.lineTo(o.cx - neck / 2, yTop + 26);
    ctx.quadraticCurveTo(o.cx - w / 2, yTop + h * 0.5, x0 + 3, y1 - 4);
    ctx.quadraticCurveTo(o.cx, y1 + 4, x0 + w - 3, y1 - 4);
    ctx.quadraticCurveTo(o.cx + w / 2, yTop + h * 0.5, o.cx + neck / 2, yTop + 26);
    ctx.lineTo(o.cx + neck / 2, yTop + 10);
    ctx.closePath();
  };
  ctx.save();
  ctx.save();
  body();
  ctx.clip();
  const by = y1 - h * broth;
  ctx.fillStyle = mix(c.bgSurface, col, 0.42);
  ctx.fillRect(x0, by, w, h);
  ctx.fillStyle = alpha(lighten(col, 0.35), 0.5);
  ctx.fillRect(x0, by, w, 7);
  // the broth wobbles a touch when the flask is being grown in
  if (o.bubbles) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const ph = (o.t * 0.28 + i / n) % 1;
      const bx = x0 + 10 + ((i * 37) % (w - 20));
      const byy = y1 - 6 - ph * (h * broth - 12);
      ctx.beginPath();
      ctx.arc(bx, byy, 2.4 + 1.4 * Math.sin(ph * 6), 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.glass, 0.6);
      ctx.fill();
    }
  }
  ctx.restore();
  body();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 10, y1 - h * 0.35);
  ctx.quadraticCurveTo(x0 + 16, y1 - h * 0.6, o.cx - neck / 2 + 3, yTop + 30);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.7);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  // the stopper
  rr(ctx, o.cx - neck / 2 - 4, yTop, neck + 8, 14, 5);
  ctx.fillStyle = darken(c.wood, 0.35);
  ctx.fill();
  rr(ctx, o.cx - neck / 2 - 4, yTop - 2, neck + 8, 12, 5);
  ctx.fillStyle = c.wood;
  ctx.fill();
  return { x0, x1: x0 + w, y0: yTop, y1 };
}

// -- The weighted double helix ----------------------------------------------------------------

/** A strand's rail colour: heavy strands read dense, light strands read bright. */
export function railCol(c, heavy) {
  return heavy ? mix(c.s5, c.bgDeep, 0.42) : lighten(c.s1, 0.32);
}

/**
 * A base on a weighted strand. The disc is the strand's WEIGHT, not the base:
 * a deep violet for a strand built in heavy nitrogen, a bright sky for one
 * built in light nitrogen, with the letter in dark ink on a plate of the disc's
 * own colour. A heavy base also carries a small mass dot for its extra neutron,
 * so the old strands and the new ones can be told apart at a glance and not
 * only by counting.
 */
export function drawWeightedBase(ctx, c, b, x, y, r, t, heavy, letters = true) {
  if (!b) return;
  const col = heavy ? mix(c.s5, c.bgDeep, 0.12) : lighten(c.s1, 0.26);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55); ctx.fill();
  if (letters) {
    // the plate: the same circle, so the letter has a container of its own colour
    const pw = Math.max(24, r * 2);
    rr(ctx, x - pw / 2, y - pw / 2, pw, pw, pw / 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = darken(col, 0.8);
    ctx.font = font(c, 800, Math.max(14, Math.round(r)), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b, x, y + 1);
  }
  if (heavy) {
    ctx.beginPath(); ctx.arc(x + r * 0.6, y + r * 0.58, Math.max(2.6, r * 0.22), 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.6, y + r * 0.58, Math.max(2.6, r * 0.22), 0, Math.PI * 2);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A rung of a weighted helix: the hydrogen bonds as short dashed strokes, then
 * the two bases with their own weights. Bonds are strokes, never fills, so the
 * checker never reads one as a label's box.
 */
export function drawWeightedRung(ctx, c, a, b, x, yA, yB, o = {}) {
  const r = o.r ?? 12;
  const open = o.open ?? 0;
  const bond = o.bonds ?? 1;
  if (a && b && open < 0.98 && bond > 0.02) {
    const nb = bondsOf(a);
    const yTa = yA - r * 0.8;
    const yTb = yB + r * 0.8;
    ctx.save();
    ctx.globalAlpha *= (1 - open) * bond;
    ctx.beginPath();
    for (let k = 0; k < nb; k++) {
      const ox = x + (k - (nb - 1) / 2) * 8;
      ctx.moveTo(ox, yTa);
      ctx.lineTo(ox, yTb);
    }
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 5]);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
  drawWeightedBase(ctx, c, a, x, yA, r, o.t || 0, o.heavyA !== false, o.letters !== false);
  drawWeightedBase(ctx, c, b, x, yB, r, o.t || 0, !!o.heavyB, o.letters !== false);
}

/**
 * A stretch of double helix where each strand has its own weight. o:
 *   x0, pitch, yc, half, amp, phi   geometry
 *   top, bot                        the two strands' letters
 *   heavyTop, heavyBot              is that strand heavy
 *   open: number[]                  how far that rung has let go (heat / a zip)
 *   shownTop, shownBot              letters written so far
 *   ampDraw                          0 flattens the twist into a ladder
 */
export function drawWeightedHelix(ctx, c, o) {
  const n = o.top.length;
  const half = o.half ?? 26;
  const amp = o.amp ?? 7;
  const phi = o.phi ?? 0.62;
  const rise = 22;
  const r = o.r ?? 12;
  const rows = [[], []];
  for (let i = 0; i < n; i++) {
    const s = Math.sin(i * phi) * amp;
    const f = o.open ? o.open[i] : 0;
    const x = o.x0 + i * o.pitch;
    const yA = o.yc - half + s - rise * f;
    const yB = o.yc + half - s + rise * f;
    const a = i < (o.shownTop ?? n) ? o.top[i] : null;
    const b = o.bot && i < (o.shownBot ?? n) ? o.bot[i] : null;
    rows[0].push({ x, y: yA, r, a });
    rows[1].push({ x, y: yB, r, a: b });
  }
  drawRail(ctx, c, rows[0].filter((p, i) => i < (o.shownTop ?? n)), railCol(c, o.heavyTop !== false));
  if (o.bot) drawRail(ctx, c, rows[1].filter((p, i) => i < (o.shownBot ?? n)), railCol(c, !!o.heavyBot));
  for (let i = 0; i < n; i++) {
    const p = rows[0][i];
    const q = rows[1][i];
    if (!p.a && !q.a) continue;
    if (p.a && q.a) {
      drawWeightedRung(ctx, c, p.a, q.a, p.x, p.y, q.y, {
        r, t: o.t, open: o.open ? o.open[i] : 0, bonds: o.bonds ? o.bonds[i] : 1,
        heavyA: o.heavyTop !== false, heavyB: !!o.heavyBot, letters: o.letters !== false,
      });
    } else {
      drawWeightedBase(ctx, c, p.a, p.x, p.y, r, o.t || 0, o.heavyTop !== false, o.letters !== false);
    }
  }
  return rows;
}

/** The legend the whole family shares: heavy nitrogen beside light nitrogen. */
export function drawNitrogenLegend(ctx, c, x, y, r = 13) {
  drawNitrogen(ctx, c, x, y, r, true);
  pill(ctx, c, 'heavy N', x, y + r + 20, { bg: c.s5, size: 14 });
  drawNitrogen(ctx, c, x + 96, y, r, false);
  pill(ctx, c, 'light N', x + 96, y + r + 20, { bg: c.s1, size: 14 });
}

/** A small card with a name chip on top and a body area, for a prediction or a record row. */
export function panelCard(ctx, c, x, y, w, h, name, col, o = {}) {
  drawCard(ctx, c, x, y, w, h);
  if (o.focus) {
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 13);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (name) pill(ctx, c, name, x + w / 2, y + 20, { bg: col, size: 15 });
  return { x, y, w, h };
}

/**
 * The fill for a chip that is off: a state the learner has not chosen yet. It
 * has to stay light enough that the dark chip ink clears 4.5:1, so it is a
 * muted tint of labelMuted rather than a dark tint of the surface.
 */
export function chipOff(c) { return mix(c.bgSurface, c.labelMuted, 0.75); }
/** The fill for a chip that is on but not the accent: a tint of its own colour. */
export function chipTint(c, col) { return mix(c.bgSurface, col, 0.8); }

// -- The copier, and what a world of whole-kept copies would do -------------------------------

/**
 * The copier: a small character with a lens, drawn from primitives, that has to
 * read a helix to copy it. mood: 'stuck' (frowning at a closed helix) or 'busy'
 * (working, mouth open in a small o). It is the thing the whole-kept world
 * needs and the pairing world does not.
 */
export function drawCopier(ctx, c, x, y, s, mood, t, face = 1) {
  const k = s;
  const body = c.s6;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face, 1);
  // the arm and the lens it holds
  ctx.save();
  ctx.strokeStyle = darken(body, 0.3);
  ctx.lineWidth = 7 * k;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8 * k, 2 * k);
  ctx.lineTo(24 * k, -8 * k);
  ctx.stroke();
  ctx.strokeStyle = body;
  ctx.lineWidth = 4.5 * k;
  ctx.stroke();
  ctx.beginPath(); ctx.arc(31 * k, -12 * k, 9 * k, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.glass, 0.4); ctx.fill();
  ctx.strokeStyle = c.s2; ctx.lineWidth = 3 * k; ctx.stroke();
  ctx.restore();
  // the body
  rr(ctx, -16 * k, -14 * k + 4, 32 * k, 40 * k, 13 * k);
  ctx.fillStyle = darken(body, 0.4); ctx.fill();
  rr(ctx, -16 * k, -18 * k, 32 * k, 40 * k, 13 * k);
  ctx.fillStyle = body; ctx.fill();
  ellipse(ctx, -8 * k, -11 * k, 5 * k, 2.6 * k, -0.5);
  ctx.fillStyle = lighten(body, 0.55); ctx.fill();
  // eyes
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * 6 * k, -4 * k, 4.4 * k, 5 * k);
    ctx.fillStyle = lighten(body, 0.9); ctx.fill();
    ellipse(ctx, sgn * 6 * k + (mood === 'stuck' ? 1.4 * k : 0), -3 * k, 2.2 * k, 2.6 * k);
    ctx.fillStyle = darken(body, 0.82); ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'stuck') ctx.arc(0, 12 * k, 5 * k, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(0, 8 * k, 4 * k, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(body, 0.7);
  ctx.lineWidth = 2.4 * k;
  ctx.lineCap = 'round';
  ctx.stroke();
  // a little cap
  rr(ctx, -13 * k, -24 * k, 26 * k, 9 * k, 4 * k);
  ctx.fillStyle = darken(c.s5, 0.35); ctx.fill();
  rr(ctx, -13 * k, -26 * k, 26 * k, 9 * k, 4 * k);
  ctx.fillStyle = c.s5; ctx.fill();
  ctx.restore();
}

/**
 * The shell a whole-kept world puts round its helix: the duplex is closed up, so
 * a copier would have to read both strands of a sealed helix to copy it. Drawn
 * as a real object the copier cannot get into, with a clasp.
 */
export function drawClosedShell(ctx, c, x0, x1, yc, half, o = {}) {
  const w = x1 - x0 + 44;
  const h = half * 2 + 28;
  const x = x0 - 22;
  const y = yc - h / 2;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x, y + 5, w, h, 20);
  ctx.fillStyle = darken(c.labelMuted, 0.62);
  ctx.fill();
  rr(ctx, x, y, w, h, 20);
  ctx.fillStyle = alpha(mix(c.labelMuted, c.bgSurface, 0.1), 0.72);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.95);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the rim's own highlight, so the case reads as a solid object
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 15);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.45), 0.6);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the clasp at the back
  rr(ctx, x - 7, yc - 13, 16, 26, 6);
  ctx.fillStyle = darken(c.s2, 0.3); ctx.fill();
  rr(ctx, x - 7, yc - 15, 16, 26, 6);
  ctx.fillStyle = c.s2; ctx.fill();
  ctx.restore();
  return { x, y, w, h };
}

/**
 * One cell of the world panel: two short helices, each strand in the colour of
 * its own age, with `errors` rungs marked by a cross. Used for both worlds - in
 * Kabir's one helix is the untouched original, in the real one every helix
 * keeps one strand of the helix it was copied from.
 */
export function drawCellPair(ctx, c, x, y, o = {}) {
  const pitch = 15;
  const r = 7;
  const half = 13;
  for (let k = 0; k < 2; k++) {
    const hx = x + (k ? 4 : -40);
    const errs = new Set(o.errors?.[k] || []);
    drawWeightedHelix(ctx, c, {
      x0: hx, pitch, yc: y, half, amp: 2, r, t: o.t || 0,
      top: k ? UNDER : STRAND, bot: k ? STRAND : UNDER,
      heavyTop: k ? o.secondTop !== false : o.firstTop !== false,
      heavyBot: k ? o.secondBot !== false : o.firstBot !== false,
      open: new Array(STRAND.length).fill(0),
      shownTop: 3, shownBot: 3, letters: false,
    });
    for (const i of errs) {
      const px = hx + i * pitch;
      const py = y - half + Math.sin(i * 0.62) * 2;
      ctx.save();
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - 6, py - 6); ctx.lineTo(px + 6, py + 6);
      ctx.moveTo(px + 6, py - 6); ctx.lineTo(px - 6, py + 6);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/**
 * The DNA in the tube while the rotor is turning: a smear of it going round
 * and round rather than sitting still. `speed` scales the turn, and the smear
 * is only drawn while there is a spin to show.
 */
export function drawSwirl(ctx, c, g, t, speed = 1) {
  const rnd = mulberry32(11);
  ctx.save();
  ctx.fillStyle = alpha(mix(c.glass, c.bgSurface, 0.4), 0.9);
  for (let i = 0; i < 26; i++) {
    const rx = 4 + rnd() * (g.iw * 0.42);
    const ry = 3 + rnd() * (g.ih * 0.4);
    const a0 = t * 3.4 * speed + i * 1.7;
    const cx = g.cx + Math.cos(a0) * rx;
    const cy = g.iy0 + g.ih * 0.5 + Math.sin(a0) * ry;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 2.1, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // two motion arcs, so the turn reads even in a still frame
  ctx.strokeStyle = alpha(c.accent, 0.55);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const k of [0, 1]) {
    ctx.beginPath();
    ctx.ellipse(g.cx, g.iy0 + g.ih * 0.5, g.iw * (0.34 + k * 0.12), g.ih * (0.2 + k * 0.1), 0, t * 3.4 * speed + k, t * 3.4 * speed + k + 1.1);
    ctx.stroke();
  }
  ctx.restore();
}
