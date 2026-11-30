/**
 * CarbonTrackerScene-labelled - blk-l05-07-02-s03 (explain). The Krebs cycle,
 * one beat at a time: the acetyl piece is handed onto the four-carbon acceptor,
 * the wheel turns and strips two carbons off as gas, the electrons go into
 * carriers, the labelled carbons go on the second and third turns, and the
 * count so far per glucose.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Join    - 2 carbons onto a 4-carbon on the wheel, making six.
 *   1 Turn    - a whole turn: two carbons off as gas, back to four, and the
 *               name: Hans Krebs, 1937, minced pigeon muscle.
 *   2 Electrons - three buckets, one other carrier, one coin, and the carbon
 *               that leaves as gas fully oxidised, at plus four.
 *   3 Labels  - three turns: the first turn's gas is not red, the red carbons
 *               leave on turns two and three.
 *   4 Count   - per glucose: four coins made of about thirty, and ten buckets
 *               and two other carriers standing full, worth about 28.
 *
 * Canvas: the chain riding the ring, carbons leaving for the breath and
 * electrons reaching the buckets are continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, drawWall } from '../shared/StoryKit.js';
import {
  Wheel, WHEEL, BREATH,
  drawMatrix, drawWaiting, drawChute, drawBreath, drawLog, drawTally, drawGlucoseCount, drawStrip,
} from './KrebsKit.js';

const S_JOIN = 0, S_TURN = 1, S_ELECTRONS = 2, S_LABELS = 3, S_COUNT = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_JOIN, dwellMs: null }],
  [{ idx: S_TURN, dwellMs: null }],
  [{ idx: S_ELECTRONS, dwellMs: null }],
  [{ idx: S_LABELS, dwellMs: null }],
  [{ idx: S_COUNT, dwellMs: null }],
];
const ONE_TURN = [['feed'], ['step', 8]];
export class CarbonTrackerSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // every beat plays a bounded script: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The Krebs cycle as a wheel of eight enzymes. A two-carbon acetyl piece is handed onto a four-carbon acceptor on ' +
    'the wheel, making six; the wheel then strips two carbons off as carbon dioxide and rebuilds the four-carbon ' +
    'acceptor. Each turn fills three buckets, one other carrier and makes one coin. The two labelled carbons do ' +
    'not leave on the first turn: they leave on the second and third turns, one on each. Per glucose the wheel adds ' +
    'two coins to the two from glycolysis, four of thirty, and ten buckets stand full.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Play it again' },
    { type: 'select', id: 'turn', label: 'Run up to turn:', options: [
      { value: '1', label: 'turn 1' },
      { value: '2', label: 'turn 2' },
      { value: '3', label: 'turn 3' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._wheel = new Wheel();
    this._turn = '3';
    this._cheered = false;
    this._cheerAt = 0;
  }

  enter(stage) {
    const w = new Wheel();
    this._cheered = false;
    this._cheerAt = 0;        // the chip's pop clock belongs to this beat, not the last one
    this._wheel = w;
    if (stage === S_COUNT) {
      w.fastForward(2);
      return;
    }
    if (stage === S_JOIN) w.play([['feed']]);
    else if (stage === S_TURN || stage === S_ELECTRONS) w.play(ONE_TURN.map((x) => [...x]));
    else if (stage === S_LABELS) this._playUpTo(Number(this._turn));
  }

  _playUpTo(turns) {
    const script = [['feed']];
    for (let i = 0; i < turns; i++) script.push(['step', 8]);
    this._wheel = new Wheel();
    this._cheered = false;
    this._cheerAt = 0;
    this._wheel.play(script);
  }

  isControlHidden(id) {
    if (id === 'again') return this.stage === S_COUNT;
    if (id === 'turn') return this.stage !== S_LABELS;
    return true;
  }
  isControlDisabled(id) { return this._wheel.busy; }
  getControlValue(id) { return id === 'turn' ? this._turn : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'again') this.enter(this.stage);
    else if (id === 'turn') {
      this._turn = String(value);
      this._playUpTo(Number(value));
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const w = this._wheel;
    const before = w.log.length;
    w.advance(d);
    if (w.log.length > before && this.stage === S_LABELS && w.redsOut === 2 && !this._cheered) {
      this._cheered = true;
      this._cheerAt = this.age;
      this.celebrate(WHEEL.x, WHEEL.y - 30, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._wheel.busy; }

  // -- draw -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawMatrix(ctx, c, t);
    const w = this._wheel;
    w.draw(ctx, c, t, { lit: w.at });
    pill(ctx, c, 'the wheel', WHEEL.x, WHEEL.y, { bg: c.labelMuted, size: 14 });
    drawChute(ctx, c, t);
    if (w.onHandle) drawWaiting(ctx, c, { red: w.waitRed, t });
    drawBreath(ctx, c, t, { full: w.nCo2 > 0 });
    // during a turn the card fills up as the wheel works; between turns it
    // keeps showing what the last finished turn made
    drawTally(ctx, c, {
      nadh: w.turnNadh || w.made.nadh,
      fad: w.turnFad || w.made.fad,
      coin: w.turnCoin || w.made.coin,
      t,
    });
    drawLog(ctx, c, w.log, { hit: w.log.length ? w.log[w.log.length - 1].turn : 0 });
    if (this.stage === S_COUNT) {
      drawGlucoseCount(ctx, c);
      this._countChips(ctx, c);
      return;
    }
    this._chips(ctx, c, t);
    this._numbers(ctx, c);
  }

  _numbers(ctx, c) {
    const w = this._wheel;
    drawStrip(ctx, c, [
      { label: 'turn', value: w.turn },
      { label: 'CO2 out', value: w.nCo2 },
      { label: 'buckets filled', value: w.nNadh },
      { label: 'coins', value: w.nCoin, col: w.nCoin ? c.s1 : c.label },
    ]);
  }

  _chips(ctx, c, t) {
    const st = this.stage;
    const w = this._wheel;
    const p = popAt(this.age, 0.4);
    if (st === S_JOIN) {
      pill(ctx, c, '2 + 4 = 6', 340, 48, { bg: c.s5, size: 15, ...(p || {}) });
      if (p) leader(ctx, 340, 62, WHEEL.x, WHEEL.y - WHEEL.r - 14, c.labelMuted, 0.8);
    } else if (st === S_TURN) {
      pill(ctx, c, 'one turn round the wheel', 340, 48, { bg: c.s5, size: 15, ...(p || {}) });
      const a = popAt(this.age, 1.2);
      if (a) pill(ctx, c, 'Krebs, 1937', 252, 380, { bg: c.labelMuted, size: 14, ...a });
      if (a) pill(ctx, c, 'minced pigeon muscle', 412, 380, { bg: c.labelMuted, size: 14, ...a });
    } else if (st === S_ELECTRONS) {
      pill(ctx, c, '3 buckets, 1 other, 1 coin', 340, 48, { bg: c.s3, size: 15, ...(p || {}) });
      if (w.nCo2 > 0) {
        const b = pill(ctx, c, 'C +4', 254, 356, { bg: c.warning, size: 14 });
        leader(ctx, b.x0 + b.w / 2, b.y0, WHEEL.x - 20, WHEEL.y + WHEEL.r + 6, c.labelMuted, 0.8);
      }
    } else if (st === S_LABELS) {
      if (this._cheered) {
        const q = popAt(this.age - this._cheerAt, 0.1);
        pill(ctx, c, 'the same end, every turn', 340, 48, { bg: c.good, size: 15, ...q });
      } else {
        pill(ctx, c, 'the same end, every turn', 340, 48, { bg: c.warning, size: 15, ...pulse(t) });
      }
    }
    if (st === S_JOIN || st === S_LABELS) this._labourChips(ctx, c, t);
    else {
      const b = pill(ctx, c, 'into the breath', 578, 262, { bg: c.glass, size: 14 });
      leader(ctx, b.x0 + b.w / 2, b.y0 + b.h, BREATH.x, BREATH.y - BREATH.r, c.labelMuted, 0.8);
    }
  }

  _labourChips(ctx, c, t) {
    const b = pill(ctx, c, 'the breath', 578, 262, { bg: c.glass, size: 14 });
    leader(ctx, b.x0 + b.w / 2, b.y0 + b.h, BREATH.x, BREATH.y - BREATH.r, c.labelMuted, 0.8);
  }

  _countChips(ctx, c) {
    const p = popAt(this.age, 0.4);
    const q = popAt(this.age, 0.9);
    const r = popAt(this.age, 1.4);
    if (p) pill(ctx, c, '3 buckets, 1 other, 1 coin a turn', 340, 48, { bg: c.s3, size: 15, ...p });
    if (q) pill(ctx, c, '2 from glycolysis + 2 from the wheel', 340, 376, { bg: c.labelMuted, size: 14, ...q });
  }
}

const pulse = (t) => ({ scale: 1 + 0.05 * Math.sin(t * 5) });
