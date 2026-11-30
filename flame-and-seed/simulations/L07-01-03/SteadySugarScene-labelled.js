/**
 * SteadySugarScene-labelled - blk-l07-01-03-s03 (explain). The slide's five
 * paragraphs, one beat each: the two clusters in the pancreas and how they
 * sense glucose, insulin lowering the line, glucagon raising it, the two of
 * them working in proportion to the error, and the sentence to keep.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Clusters - the pancreas behind the stomach, two clusters of cells, each
 *               one sensing blood glucose straight through its own carriers.
 *   1 Insulin  - the line is high; the insulin cluster lets some out; it fits
 *               receptors on the muscle and fat cells; the relay sends more
 *               carriers to their walls; the liver banks; the line falls.
 *   2 Glucagon - the line is low; the other cluster lets some out; it fits the
 *               liver's receptors; cyclic AMP starts the same relay adrenaline
 *               uses; the liver withdraws; the line rises.
 *   3 Both     - one high, one low, each in proportion to the error: a heater
 *               and a cooler on one thermostat.
 *   4 Keep     - insulin takes glucose in and banks it, glucagon releases it.
 *
 * Canvas: hormone dots travelling to the cells that answer them, carriers
 * arriving in a wall and glucose streaming through them are all motion, and
 * the labels have to sit on the art. Chips only, no sentences.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, font, mix, alpha, darken } from '../shared/StoryKit.js';

/** A small up (dir 1) or down (dir -1) arrow, drawn as strokes. */
function arrowMark(ctx, x, y, dir, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 8 * dir);
  ctx.lineTo(x, y + 8 * dir);
  ctx.moveTo(x - 5, y + 3 * dir);
  ctx.lineTo(x, y + 8 * dir);
  ctx.lineTo(x + 5, y + 3 * dir);
  ctx.stroke();
  ctx.restore();
}
import {
  Gland, BAND_LO, BAND_HI, V_LO, V_HI,
  drawLiver, drawTargetCell, drawPancreas, drawCluster, drawTravel, drawStream,
  drawBead, drawBench, clamp01, lerp,
} from './SteadySugarKit.js';

const S_CLUSTERS = 0, S_INSULIN = 1, S_GLUCAGON = 2, S_BOTH = 3, S_KEEP = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_CLUSTERS, dwellMs: null }],
  [{ idx: S_INSULIN, dwellMs: null }],
  [{ idx: S_GLUCAGON, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
  [{ idx: S_KEEP, dwellMs: null }],
];
const TITLES = [
  'two clusters, one gland',
  'insulin: the line down',
  'glucagon: the line up',
  'a heater and a cooler',
  'two hormones hold the line',
];

const CHART = { x: 64, y: 36, w: 580, h: 108 };
const PANC = { x: 118, y: 300, s: 1 };
const LIVER = { x: 306, y: 300, s: 0.95 };
const MUSCLE = { x: 498, y: 244, r: 40 };
const FAT = { x: 498, y: 392, r: 40 };
const INS = 's5', GLU = 's8';

export class SteadySugarSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives no Lens card for this slide
  static ARIA_LABEL =
    'Blood glucose is held in a band of 70 to 140 by two hormones from two clusters of cells in the pancreas. When ' +
    'the line is high the insulin cluster releases insulin: it fits receptors on muscle and fat cells, a relay sends ' +
    'more glucose carriers to their walls, the cells take glucose in, the liver banks some, and the line falls. When ' +
    'the line is low the other cluster releases glucagon, which fits receptors on the liver and, through cyclic AMP, ' +
    'makes the liver release its store, so the line rises. Each hormone is released in proportion to how far the line ' +
    'is from the middle: a heater and a cooler on the same thermostat.';

  static CONTROLS = [
    {
      type: 'select', id: 'who', label: 'Which one:',
      options: [{ value: 'insulin', label: 'insulin' }, { value: 'glucagon', label: 'glucagon' }],
    },
    { type: 'button', id: 'again', label: 'Release again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._gland = new Gland();
    this._seenIns = false;
    this._seenGlu = false;
    this._foundAge = -1;
  }

  enter(stage) {
    this._gland.reset(stage, stage === 2 ? 'glucagon' : 'insulin');
    // a learner who has already played both keeps the chip, whichever beat they land on
    this._foundAge = this._seenIns && this._seenGlu ? 0 : -1;
  }

  isControlHidden(id) {
    // beats 1 and 2 name their own hormone, so the pick is for the two-sided beats
    if (id === 'who') return !(this.stage === S_BOTH || this.stage === S_KEEP);
    return false;
  }

  isControlDisabled() { return this._gland.busy; }

  getControlValue(id) { return id === 'who' ? this._gland.which : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'who') this._gland.which = value;
    this._gland.play();
    if (this._gland.hormone === 'insulin') this._seenIns = true; else this._seenGlu = true;
    this._checkFound();
    this.requestUiUpdate?.();
  }

  /** The celebration is for finding the two-sided idea, not for pressing play. */
  _checkFound() {
    if (this._foundAge < 0 && this._seenIns && this._seenGlu) {
      this._foundAge = 0;
      this.celebrate(PANC.x, PANC.y - 80, 24);
    }
  }

  update(d) {
    if (this._foundAge >= 0) this._foundAge += d;
    this._gland.step(d);
  }

  busy() { return this._gland.busy; }

  // -- drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    const g = this._gland;
    drawWall(ctx, c);
    pill(ctx, c, TITLES[this.stage], 22, 22, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, this._band(), 658, 22, { bg: g.g >= BAND_LO && g.g <= BAND_HI ? c.good : c.bad, size: 15, align: 'right' });
    this._line(ctx, c);
    this._body(ctx, c, t);
    this._foot(ctx, c, t);
  }

  _band() {
    const g = this._gland.g;
    if (g > BAND_HI) return `${Math.round(g)}: too high`;
    if (g < BAND_LO) return `${Math.round(g)}: too low`;
    return 'in the band';
  }

  /** The line, over the few hours one release takes. */
  _line(ctx, c) {
    const g = this._gland;
    const { x, y, w, h } = CHART;
    const yOf = (v) => y + h - ((Math.max(V_LO, Math.min(V_HI, v)) - V_LO) / (V_HI - V_LO)) * h;
    ctx.fillStyle = mix(c.bgSurface, c.good, 0.15);
    ctx.fillRect(x, yOf(BAND_HI), w, yOf(BAND_LO) - yOf(BAND_HI));
    ctx.strokeStyle = alpha(c.good, 0.55);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x, yOf(BAND_HI)); ctx.lineTo(x + w, yOf(BAND_HI));
    ctx.moveTo(x, yOf(BAND_LO)); ctx.lineTo(x + w, yOf(BAND_LO));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(BAND_HI), x - 8, yOf(BAND_HI));
    ctx.fillText(String(BAND_LO), x - 8, yOf(BAND_LO));
    ctx.fillText('mg/dL', x - 8, yOf(BAND_LO) + 24);
    // the curve the release has drawn so far: it grows as the release runs
    const n = 44;
    const done = Math.max(1, Math.round(n * g.p));
    ctx.beginPath();
    for (let i = 0; i <= done; i++) {
      const px = x + (i / n) * w, py = yOf(g.lineAt((i / n) * g.p));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    if (g.p <= 0) pill(ctx, c, 'nothing released yet', x + w / 2, y + h - 22, { bg: c.labelMuted, size: 14 });
    const hx = x + g.p * w, hy = yOf(g.g);
    ctx.beginPath();
    ctx.arc(hx, hy + 3, 9, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.warning, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, hy, 9, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    pill(ctx, c, 'the line', x + 8, y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  /** The gland, the liver and the two cells that answer. */
  _body(ctx, c, t) {
    const g = this._gland;
    const p = g.p;
    drawBench(ctx, c, 24, 176, 632, 300, c.s4);
    // the pancreas and its two clusters
    const spots = drawPancreas(ctx, c, PANC.x, PANC.y, PANC.s, { t, insulin: g.insulin, glucagon: g.glucagon });
    drawCluster(ctx, c, spots.top.x, spots.top.y, 13, { amount: g.insulin, col: c[INS], t });
    drawCluster(ctx, c, spots.bottom.x, spots.bottom.y, 13, { amount: g.glucagon, col: c[GLU], t });
    pill(ctx, c, 'insulin', spots.top.x, 240, { bg: c[INS], size: 15 });
    pill(ctx, c, 'glucagon', spots.bottom.x, 364, { bg: c[GLU], size: 15 });
    pill(ctx, c, 'the pancreas', PANC.x, 388, { bg: c.labelMuted, size: 14 });
    // glucose walking into the clusters on the first beat: they sense it themselves
    if (this.stage === S_CLUSTERS) {
      for (let i = 0; i < 3; i++) {
        const u = clamp01(p * 1.6 - i * 0.12);
        if (u <= 0 || u >= 1) continue;
        drawBead(ctx, c, lerp(34, spots.top.x, u), lerp(206 + i * 9, spots.top.y, u), 4.6, { alpha: Math.sin(u * Math.PI) });
        drawBead(ctx, c, lerp(206, spots.bottom.x, u), lerp(368 - i * 9, spots.bottom.y, u), 4.6, { alpha: Math.sin(u * Math.PI) });
      }
    }
    // the hormone on the move
    const travel = (from, to, i, col, bend) => {
      const u = clamp01((p - (0.06 + i * 0.07)) / 0.42);
      if (u <= 0) return;
      drawTravel(ctx, c, from.x, from.y, to.x, to.y, u, col, 8, bend);
    };
    if (g.insulin > 0.05) {
      travel(spots.top, { x: MUSCLE.x - MUSCLE.r, y: MUSCLE.y }, 0, c[INS], 46);
      travel(spots.top, { x: FAT.x - FAT.r, y: FAT.y }, 1, c[INS], 10);
      travel(spots.top, { x: LIVER.x, y: LIVER.y - 30 }, 2, c[INS], 26);
    }
    if (g.glucagon > 0.05) {
      travel(spots.bottom, { x: LIVER.x + 34, y: LIVER.y - 12 }, 0, c[GLU], 34);
    }
    // the liver
    drawLiver(ctx, c, LIVER.x, LIVER.y, LIVER.s, {
      grams: g.liver, flow: this.stage === S_INSULIN ? 1 : this.stage === S_GLUCAGON ? -1 : 0,
      mood: this.stage === S_GLUCAGON ? 'strain' : 'happy',
    });
    pill(ctx, c, 'the liver', LIVER.x, 364, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, this.stage === S_GLUCAGON ? 'releasing' : this.stage === S_INSULIN ? 'banking' : 'holding',
      LIVER.x, 388, { bg: this.stage === S_GLUCAGON ? c.warning : this.stage === S_INSULIN ? c.good : c.labelMuted, size: 15 });
    if (this.stage === S_GLUCAGON) {
      const q = popAt(p, 0.36);
      if (q) pill(ctx, c, 'cyclic AMP', LIVER.x + 46, 250, { bg: c.s4, size: 15, ...q });
    }
    // These two walls answer insulin and nothing else, so nothing is bound to
    // them unless the gland has insulin out: the glucagon beat, and the glucagon
    // half of the two-sided beats, leave both rims bare. Scaled rather than
    // switched, so the beans shrink away instead of popping.
    const bound = g.bound * clamp01(g.insulin / 0.3);
    drawTargetCell(ctx, c, MUSCLE.x, MUSCLE.y, MUSCLE.r, {
      col: c.s4, t, hormone: c[INS], bound, carriers: g.carriers,
      inside: this.stage === S_INSULIN ? g.inside : 0.3, mood: 'happy',
    });
    drawTargetCell(ctx, c, FAT.x, FAT.y, FAT.r, {
      col: c.s3, t, hormone: c[INS], bound: bound * 0.9, carriers: g.carriers * 0.9,
      inside: this.stage === S_INSULIN ? g.inside * 0.92 : 0.25, mood: 'happy',
    });
    pill(ctx, c, 'muscle cell', MUSCLE.x, 190, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'fat cell', FAT.x, 450, { bg: c.labelMuted, size: 14 });
    if (this.stage === S_INSULIN) {
      drawStream(ctx, c, MUSCLE.x, MUSCLE.y - 6, MUSCLE.r, clamp01((p - 0.62) / 0.38), 1, 4, g.jitter);
      drawStream(ctx, c, FAT.x, FAT.y - 6, FAT.r, clamp01((p - 0.68) / 0.32), 1, 3, g.jitter);
      const q = popAt(p, 0.5);
      if (q) pill(ctx, c, 'more carriers', 596, 300, { bg: c.good, size: 15, ...q });
    }
    if (this.stage === S_KEEP) {
      pill(ctx, c, 'receptors', 596, 300, { bg: c.accent, size: 15 });
    }
  }

  /** The sentence each beat is making, as chips. */
  _foot(ctx, c, t) {
    const g = this._gland;
    const st = this.stage;
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    if (st === S_CLUSTERS) {
      // both on the bench (its lower edge is y=476), so the pair reads as one callout
      pill(ctx, c, 'senses glucose itself', 340, 464, { bg: c.s1, size: 15 });
      if (!g.running) pill(ctx, c, 'let the glucose in', 340, 430, pulse);
      return;
    }
    if (st === S_INSULIN || st === S_GLUCAGON) {
      const name = st === S_INSULIN ? 'insulin' : 'glucagon';
      const acts = st === S_INSULIN ? 'cells take it in' : 'the liver lets it out';
      pill(ctx, c, acts, 250, 488, { bg: c[st === S_INSULIN ? INS : GLU], size: 15 });
      if (!g.running) pill(ctx, c, `release ${name} again`, 470, 488, pulse);
      return;
    }
    if (st === S_BOTH) {
      pill(ctx, c, 'in proportion to the error', 250, 488, { bg: c.accent, size: 15 });
      if (!g.running) pill(ctx, c, 'watch both', 470, 488, pulse);
      return;
    }
    // the sentence to keep: what each one does to the line
    const a = pill(ctx, c, 'insulin takes it in', 250, 452, { bg: c[INS], size: 15 });
    arrowMark(ctx, a.x0 - 18, 452, -1, c[INS]);
    const b = pill(ctx, c, 'glucagon lets it out', 250, 488, { bg: c[GLU], size: 15 });
    arrowMark(ctx, b.x0 - 18, 488, 1, c[GLU]);
    pill(ctx, c, 'two hormones, one line', 508, 470, { bg: c.good, size: 15 });
    if (this._foundAge >= 0) {
      const q = popAt(this._foundAge, 0.1);
      if (q) pill(ctx, c, 'a heater and a cooler', 500, 512, { bg: c.warning, size: 14, ...q });
    } else if (!g.running) {
      pill(ctx, c, 'play both to find it', 500, 512, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
