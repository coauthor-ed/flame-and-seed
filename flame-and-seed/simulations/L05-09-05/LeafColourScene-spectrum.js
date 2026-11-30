/**
 * LeafColourScene (preset: spectrum) - blk-l05-09-05-s04 (explain). The sun's
 * six bands of light, a leaf held up in them, and chlorophyll's rungs with a
 * gap where the green would be. Tap a band to send one photon at the leaf, or
 * sweep the whole sunlight through at once.
 *
 * Beats (the slide's three paragraphs, splitSteps() counts 3):
 *   0 Poor    - the sun sends most in the green; a black leaf would catch all
 *               of it; this leaf throws the green back. The rungs behind it
 *               light up as photons land.
 *   1 Nobody  - no designer to ask. The three honest answers stay as empty
 *               slots; the experiment keeps running underneath them.
 *   2 Rungs   - the record of what the learner sent, and the verdict: a green
 *               leaf throws green back, a red leaf throws red back, a black
 *               leaf throws nothing back at all.
 *
 * Canvas: photons fall from the spectrum into the leaf and either stop on a
 * rung or turn away, so the argument plays rather than is told. Labels only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, lighten, alpha, font, drawWall, drawShelf, drawCard } from '../shared/StoryKit.js';
import {
  BANDS, LEAVES, SPEC, LEAF, RUNGS, SIDE, bandBox, bandTop, bandCol, leafOf,
  caughtAt, caughtFrac, rungOf, drawSpectrum, drawBigLeaf, drawRungs, drawBar, drawTick, drawBounce,
} from './LeafColourKit.js';

const S_POOR = 0, S_NOBODY = 1, S_RUNGS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_POOR, dwellMs: null }],
  [{ idx: S_NOBODY, dwellMs: null }],
  [{ idx: S_RUNGS, dwellMs: null }],
];

const IN_S = 0.5;        // a photon's fall from the strip into the leaf
const OUT_S = 0.45;      // and its trip on to a rung, or its bounce away
const SWEEP_GAP = 0.42;  // seconds between two bands while the sweep runs
const ROWS = [104, 146, 188, 230, 272, 314];
const REASONS = ['one honest reason', 'another, argued', 'a third, still argued'];
const pct = (v) => `${Math.round(v * 100)} %`;

export class LeafColourSceneSpectrum extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Sunlight is brightest in the green, and chlorophyll has no rung at the green energy, so a leaf catches ' +
    'green least and sends more of it back than any other colour, and catches less than a black leaf would. ' +
    'Send photons at the leaf by tapping a band of the spectrum: violet, blue and red stop on a rung; green, ' +
    "yellow and orange turn away. Across the whole sunlight a green leaf's rungs catch 37 per cent, a red " +
    "leaf's 41 per cent, a black leaf's 95 per cent.";

  static CONTROLS = [
    { type: 'select', id: 'leaf', label: 'Leaf:', options: LEAVES.map((l) => ({ value: l.id, label: l.label })) },
    { type: 'button', id: 'sweep', label: 'Send the whole sunlight' },
  ];

  constructor(container, config) {
    super(container, config);
    this._leaf = 'green';
    this._rec = { green: {}, black: {}, red: {} };   // band id -> 'caught' | 'thrown'
    this._lit = { blue: false, red: false };         // which rung has taken a photon
    this._shots = [];        // photons in flight
    this._sweep = -1;        // next band the sweep will send, -1 when it is not running
    this._sweepT = 0;
    this._last = -1;         // band the last photon resolved on
    this._lastAge = 0;
    this._foundAge = -1;     // this leaf's record is complete
    this._cmpAge = -1;       // two leaves measured against each other
  }

  // -- setup and controls ---------------------------------------------------------

  enter() {
    this._leaf = 'green';
    this._rec = { green: {}, black: {}, red: {} };
    this._lit = { blue: false, red: false };
    this._shots = [];
    this._sweep = -1;
    this._sweepT = 0;
    this._last = -1;
    this._lastAge = 0;
    this._foundAge = -1;
    this._cmpAge = -1;
  }

  getControlValue(id) { return id === 'leaf' ? this._leaf : undefined; }
  isControlDisabled(id) { return id === 'sweep' && this._sweep >= 0; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'leaf' && LEAVES.some((l) => l.id === value)) {
      this._leaf = value;
      this._lit = { blue: false, red: false };
      this._shots = [];
      this._sweep = -1;
      this._last = -1;
      this._foundAge = -1;
    } else if (id === 'sweep') {
      this._sweep = 0;
      this._sweepT = SWEEP_GAP;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (p.y < bandTop(0) - 8 || p.y > SPEC.base + 30) return;
    for (let i = 0; i < BANDS.length; i++) {
      const b = bandBox(i);
      if (p.x >= b.x0 - 3 && p.x <= b.x1 + 3) { this._fire(i); return; }
    }
  }

  // -- photons --------------------------------------------------------------------

  _fire(i) {
    this._shots.push({ band: i, t: 0, done: false });
  }

  _resolve(i) {
    const caught = caughtAt(this._leaf, i);
    this._rec[this._leaf][BANDS[i].id] = caught ? 'caught' : 'thrown';
    if (caught) this._lit[rungOf(i)] = true;
    this._last = i;
    this._lastAge = 0;
    const done = BANDS.filter((b) => this._rec[this._leaf][b.id]).length;
    if (done === BANDS.length && this._foundAge < 0) {
      this._foundAge = 0;
      this.celebrate(LEAF.x, LEAF.y, 24);
    }
    const measured = LEAVES.filter((l) => BANDS.every((b) => this._rec[l.id][b.id])).length;
    if (measured >= 2 && this._cmpAge < 0) this._cmpAge = 0;
  }

  firedCount() { return BANDS.filter((b) => this._rec[this._leaf][b.id]).length; }

  update(d) {
    this._lastAge += d;
    if (this._cmpAge >= 0) this._cmpAge += d;
    for (const s of this._shots) {
      s.t += d;
      if (s.t >= IN_S && !s.done) { s.done = true; this._resolve(s.band); }
    }
    this._shots = this._shots.filter((s) => s.t < IN_S + OUT_S);
    if (this._sweep < 0) return;
    this._sweepT += d;
    if (this._sweepT < SWEEP_GAP) return;
    this._sweepT = 0;
    this._fire(this._sweep);
    this._sweep += 1;
    if (this._sweep >= BANDS.length) this._sweep = -1;
  }

  busy() { return this._shots.length > 0 || this._sweep >= 0; }

  // -- drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 380, 500);
    drawSpectrum(ctx, c);
    this._drawSunHint(ctx, c, t);
    this._drawBeamFor(ctx, c);
    drawBigLeaf(ctx, c, this._leaf, t, { grumpy: caughtFrac(this._leaf) < 0.5 });
    pill(ctx, c, leafOf(this._leaf).label, LEAF.x, 200, { bg: c.accent, size: 15 });
    drawRungs(ctx, c, this._lit, 1);
    this._drawShots(ctx, c, t);
    this._drawSide(ctx, c, t);
  }

  _drawSunHint(ctx, c, t) {
    if (this._last >= 0 || this._shots.length || this._sweep >= 0) return;
    pill(ctx, c, 'tap a band of light', 26, 22, { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  /** A shaft of light from whichever band is in flight down to the leaf. */
  _drawBeamFor(ctx, c) {
    const s = this._shots[0];
    if (!s || s.done) return;
    const b = bandBox(s.band);
    drawBeamFrom(ctx, c, b.cx, SPEC.base, LEAF.x, LEAF.y - LEAF.ry * 0.5, bandCol(c, s.band));
  }

  _drawShots(ctx, c, t) {
    for (const s of this._shots) {
      const col = bandCol(c, s.band);
      if (s.t < IN_S) {
        const u = s.t / IN_S;
        const x0 = bandBox(s.band).cx, y0 = SPEC.base;
        const x1 = LEAF.x, y1 = LEAF.y - LEAF.ry * 0.5;
        dot(ctx, c, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * -14, col, 6);
      } else if (caughtAt(this._leaf, s.band)) {
        const u = Math.min(1, (s.t - IN_S) / OUT_S);
        const R = RUNGS;
        const y1 = rungOf(s.band) === 'red' ? R.bot : R.top;
        dot(ctx, c, LEAF.x + (R.x - LEAF.x) * u, (LEAF.y - LEAF.ry * 0.5) + (y1 - (LEAF.y - LEAF.ry * 0.5)) * u, col, 5.5);
      } else {
        const u = Math.min(1, (s.t - IN_S) / OUT_S);
        const x0 = LEAF.x + LEAF.rx * 0.5, y0 = LEAF.y - LEAF.ry * 0.5;
        dot(ctx, c, x0 + 96 * u, y0 - 104 * u, col, 5.5, 1 - u);
      }
    }
  }

  // -- the right-hand panel ---------------------------------------------------------

  _drawSide(ctx, c, t) {
    const x = SIDE.x, y = SIDE.y0, w = SIDE.w;
    drawCard(ctx, c, x, y, w, SIDE.h);
    if (this.stage === S_NOBODY) this._drawNobody(ctx, c, t);
    else if (this.stage === S_RUNGS) this._drawRecord(ctx, c, t);
    else this._drawVerdict(ctx, c, t);
    this._drawResult(ctx, c);
  }

  /** Beat 0: what this leaf's rungs do with each band, straight off the absorb table. */
  _drawVerdict(ctx, c, t) {
    const x = SIDE.x, w = SIDE.w;
    pill(ctx, c, 'what the rungs do', x + 10, 60, { bg: c.accent, size: 14, align: 'left' });
    BANDS.forEach((b, i) => {
      const y = ROWS[i];
      pill(ctx, c, b.label, x + 12, y, { bg: bandCol(c, i), size: 14, align: 'left' });
      const got = caughtAt(this._leaf, i);
      const frac = leafOf(this._leaf).grab[i];
      drawBar(ctx, c, x + 88, y - 6, 62, 12, frac, got ? c.good : c.warning);
      // A band the rungs turn away still shows the share they miss, so the
      // green row reads as a near miss and not as a whole one.
      pill(ctx, c, got ? `caught ${Math.round(frac * 100)}%` : `missed ${Math.round((1 - frac) * 100)}%`,
        x + w - 12, y, { bg: got ? c.good : c.warning, size: 14, align: 'right' });
    });
    // These two bars are the rungs' share of the sunlight, not a leaf's
    // reflectance: a green leaf is green because the green is caught least,
    // not because most of the green that lands on it comes back.
    const k = caughtFrac(this._leaf);
    line(ctx, c, `the rungs catch ${pct(k)}`, 352, c.good);
    drawBar(ctx, c, x + 10, 362, w - 20, 16, k, c.good);
    line(ctx, c, `the rungs miss ${pct(1 - k)}`, 392, c.warning);
    drawBar(ctx, c, x + 10, 402, w - 20, 16, 1 - k, c.warning);
    const chip = this._leaf === 'black'
      ? 'nothing comes back at all'
      : "a black leaf's rungs: 95 %";
    pill(ctx, c, chip, x + w / 2, 472, { bg: c.s5, size: 14 });
  }

  /** Beat 1: the empty slots the honest answers will go in, one slide later. */
  _drawNobody(ctx, c, t) {
    const x = SIDE.x, w = SIDE.w;
    pill(ctx, c, 'no designer to ask', x + 10, 60, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, 'the light still behaves', x + 10, 88, { bg: c.good, size: 14, align: 'left' });
    REASONS.forEach((label, i) => {
      const y = 118 + i * 92;
      rr(ctx, x + 10, y, w - 20, 76, 10);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = c.stroke;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c.accent;
      ctx.font = font(c, 800, 40);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', x + 40, y + 38);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.fillText(label, x + 72, y + 30);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14);
      ctx.fillText('not settled here', x + 72, y + 52);
    });
    pill(ctx, c, 'still argued', x + w / 2, 472, { bg: c.warning, size: 14 });
  }

  /** Beat 2: the learner's own record, band by band. */
  _drawRecord(ctx, c, t) {
    const x = SIDE.x, w = SIDE.w;
    const n = this.firedCount();
    pill(ctx, c, `your photons  ${n} of 6`, x + 10, 60, { bg: c.accent, size: 14, align: 'left' });
    BANDS.forEach((b, i) => {
      const y = ROWS[i];
      pill(ctx, c, b.label, x + 12, y, { bg: bandCol(c, i), size: 14, align: 'left' });
      const got = this._rec[this._leaf][b.id];
      if (got === 'caught') drawTick(ctx, c, x + 100, y, 9, c.good);
      else if (got === 'thrown') drawBounce(ctx, c, x + 100, y, 9, c.warning);
      else {
        ctx.beginPath();
        ctx.arc(x + 100, y, 8, 0, Math.PI * 2);
        ctx.strokeStyle = c.stroke;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      pill(ctx, c, got === 'caught' ? 'caught' : got === 'thrown' ? 'thrown back' : 'not sent yet',
        x + w - 12, y, {
          bg: got === 'caught' ? c.good : got === 'thrown' ? c.warning : mix(c.bgSurface, c.stroke, 0.3),
          size: 14, align: 'right', ink: got ? c.bgDeep : c.label,
        });
    });
    const measured = LEAVES.filter((l) => BANDS.every((b) => this._rec[l.id][b.id])).length;
    if (measured >= 2 && this._cmpAge >= 0) {
      const p = popAt(this._cmpAge, 0.1);
      if (p) pill(ctx, c, this._compare(), x + w / 2, 472, { bg: c.good, size: 14, ...p });
      return;
    }
    const ask = n < 6 ? 'send all six' : 'now try another leaf';
    pill(ctx, c, ask, x + w / 2, 472, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  /** The one line the leaves the learner has measured together say. */
  _compare() {
    const done = LEAVES.filter((l) => BANDS.every((b) => this._rec[l.id][b.id]));
    if (done.length < 2) return `${pct(caughtFrac(this._leaf))} of the sunlight`;
    return done.slice(0, 2).map((l) => `${pct(caughtFrac(l.id))} ${l.id}`).join(' \u00b7 ');
  }

  /** What the last photon did, on every beat. */
  _drawResult(ctx, c) {
    const x = SIDE.x, w = SIDE.w;
    if (this._last < 0 || this._lastAge > 3) return;
    const got = caughtAt(this._leaf, this._last);
    const p = popAt(this._lastAge, 0);
    pill(ctx, c, got ? `${BANDS[this._last].label}: caught` : `${BANDS[this._last].label}: thrown back`,
      x + w / 2, 440, { bg: got ? c.good : c.warning, size: 14, ...p });
  }
}

// -- small shared marks -------------------------------------------------------------

/** A photon: a bright core in a coloured halo. */
function dot(ctx, c, x, y, col, r, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
  ctx.fillStyle = alpha(col, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.7);
  ctx.fill();
  ctx.restore();
}

/** A shaft from a band down to the leaf. */
function drawBeamFrom(ctx, c, x0, y0, x1, y1, col) {
  ctx.beginPath();
  ctx.moveTo(x0 - 9, y0);
  ctx.lineTo(x0 + 9, y0);
  ctx.lineTo(x1 + 15, y1);
  ctx.lineTo(x1 - 15, y1);
  ctx.closePath();
  ctx.fillStyle = alpha(col, 0.2);
  ctx.fill();
}

/** A short label straight onto the card. */
function line(ctx, c, text, y, col) {
  ctx.fillStyle = col;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, SIDE.x + 10, y);
}
