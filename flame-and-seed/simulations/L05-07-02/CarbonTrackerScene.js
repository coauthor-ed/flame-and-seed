/**
 * CarbonTrackerScene - blk-l05-07-02-s02 (observe). Follow one labelled
 * acetyl-CoA round the wheel: feed it in, step the eight enzymes a turn at a
 * time, watch which carbons leave as carbon dioxide, and then predict - before
 * stepping - the turns on which a fresh acetyl-CoA's two red carbons go.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens    - the Lens card; the matrix and the wheel behind it.
 *   1 Feed    - the labelled acetyl-CoA waits on its handle. Feed it, then step.
 *   2 Turns   - keep stepping: second turn, third. The log says how many of the
 *               carbons that left as gas were labelled.
 *   3 Count   - three turns done: count the buckets filled and the coins.
 *   4 Predict - a fresh labelled acetyl-CoA. Commit the turn for each red
 *               carbon, then step and watch whether the wheel agrees.
 *
 * Canvas: the chain riding the ring, carbons leaving for the breath and
 * electrons reaching the buckets are continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, font, drawWall } from '../shared/StoryKit.js';
import {
  Wheel, WHEEL, CHUTE, BREATH, mark,
  drawMatrix, drawWaiting, drawChute, drawBreath, drawLog, drawTally, drawStrip,
} from './KrebsKit.js';

const S_LENS = 0, S_FEED = 1, S_TURNS = 2, S_COUNT = 3, S_PREDICT = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_FEED, dwellMs: null }],
  [{ idx: S_TURNS, dwellMs: null }],
  [{ idx: S_COUNT, dwellMs: null }],
  [{ idx: S_PREDICT, dwellMs: null }],
];
const TURNS_TO_WIN = ['0', '1', '2', '3'];
const TURN_OPTIONS = [
  { value: '0', label: 'choose' },
  { value: '1', label: 'turn 1' },
  { value: '2', label: 'turn 2' },
  { value: '3', label: 'turn 3' },
];

export class CarbonTrackerScene extends StoryScene {
  static CONTINUOUS = false;      // every move is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Follow one labelled acetyl-CoA round the eight-enzyme wheel of the Krebs cycle. Feed it onto the four-carbon ' +
    'acceptor, then step the wheel. Each turn two carbons leave as carbon dioxide, three buckets are filled, one ' +
    'other carrier is filled and one coin is made. The two red carbons of a fresh acetyl-CoA do not leave on the ' +
    'first turn: they leave on the second and third turns, one on each.';

  static CONTROLS = [
    { type: 'button', id: 'feed', label: 'Feed the labelled acetyl-CoA' },
    { type: 'button', id: 'step', label: 'Step the wheel' },
    { type: 'button', id: 'run', label: 'Run the whole turn' },
    { type: 'button', id: 'again', label: 'Label a fresh acetyl-CoA' },
    { type: 'select', id: 'redA', label: 'Red carbon 1 leaves on turn:', options: TURN_OPTIONS },
    { type: 'select', id: 'redB', label: 'Red carbon 2 leaves on turn:', options: TURN_OPTIONS },
  ];

  constructor(container, config) {
    super(container, config);
    this._wheel = new Wheel();
    this._pick = { redA: '0', redB: '0' };
    this._marks = {};
    this._won = false;
    this._wonAt = 0;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            g.moveTo(x + Math.cos(a) * 17 + 5, y + Math.sin(a) * 17);
            g.arc(x + Math.cos(a) * 17, y + Math.sin(a) * 17, 5, 0, Math.PI * 2);
          }
          g.fillStyle = c.s5;
          g.fill();
        },
        text: 'eight enzymes in a ring', sub: 'in life they float and find each other',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 8, y, 8, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
          g.beginPath(); g.arc(x + 8, y, 8, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
        },
        text: 'the two acetyl carbons tagged red', sub: 'real labels are isotopes, not red',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x - 17, y - 8); g.lineTo(x + 17, y - 8);
          g.lineTo(x + 12, y + 10); g.lineTo(x - 12, y + 10); g.closePath();
          g.fillStyle = c.s3; g.fill();
        },
        text: 'buckets and coins are counted', sub: 'both drawn much bigger than life',
      },
    ];
  }

  enter(stage) {
    const w = new Wheel();
    if (stage === S_COUNT) w.fastForward(3);
    this._wheel = w;
    this._pick = { redA: '0', redB: '0' };
    this._marks = {};
    this._won = false;
    this._wonAt = 0;
  }

  // -- controls -------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    const w = this._wheel;
    if (st === S_LENS) return true;
    if (id === 'feed') return !(st === S_FEED || st === S_PREDICT) || !w.onHandle || !w.waitRed;
    if (id === 'step' || id === 'run') {
      if (st !== S_FEED && st !== S_TURNS && st !== S_COUNT && st !== S_PREDICT) return true;
      return !w.fed;
    }
    if (id === 'again') return st !== S_PREDICT || !this._bothOut();
    if (id === 'redA' || id === 'redB') return st !== S_PREDICT;
    return true;
  }
  isControlDisabled(id) {
    const w = this._wheel;
    if (id === 'step' || id === 'run') {
      if (this.stage === S_PREDICT && !(this._pick.redA !== '0' && this._pick.redB !== '0')) return true;
      return w.busy;
    }
    if (id === 'again') return w.busy;
    return false;
  }
  getControlValue(id) { return id === 'redA' || id === 'redB' ? this._pick[id] : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const w = this._wheel;
    if (id === 'feed') w.feed();
    else if (id === 'step') w.stepOnce();
    else if (id === 'run') {
      const left = WHEEL.n - w.at;
      if (left > 0) w.play([['step', left]]);
    } else if (id === 'again') {
      this._marks = {};
      this._won = false;
      this._wheel = new Wheel();
    } else if (id === 'redA' || id === 'redB') this._pick[id] = String(value);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._wheel.busy) return;
    const w = this._wheel;
    if (w.waiting && (this.stage === S_FEED || this.stage === S_PREDICT)) {
      if (Math.hypot(p.x - (CHUTE.x - 20), p.y - CHUTE.y) < 34) { w.feed(); this.requestUiUpdate?.(); return; }
    }
    if (!this.isControlDisabled('step')) {
      const d = Math.hypot(p.x - WHEEL.x, p.y - WHEEL.y);
      if (Math.abs(d - WHEEL.r) < 40) w.stepOnce();
    }
  }

  update(d) {
    const w = this._wheel;
    const before = w.log.length;
    w.advance(d);
    this._judge();
    if (w.log.length > before && this._bothOut() && !this._won && this._allRight()) {
      this._won = true;
      this._wonAt = this.age;
      this.celebrate(WHEEL.x, WHEEL.y - 40, 30);
      this.requestUiUpdate?.();
    }
  }

  _bothOut() { return this._marks[0] != null && this._marks[1] != null; }
  _allRight() { return this.stage !== S_PREDICT || (this._marks[0].right && this._marks[1].right); }

  /** Score each red carbon against the learner's pick, the turn it left on. */
  _judge() {
    const w = this._wheel;
    for (const n of [0, 1]) {
      if (this._marks[n]) continue;
      const turn = w.leftOnTracked(n);
      if (!turn) continue;
      const right = this.stage !== S_PREDICT
        || this._pick[n === 0 ? 'redA' : 'redB'] === String(turn);
      this._marks[n] = { turn, right };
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
    drawTally(ctx, c, { nadh: w.turnNadh, fad: w.turnFad, coin: w.turnCoin, t });
    this._numbers(ctx, c);
    if (this.stage === S_LENS) return;
    drawLog(ctx, c, w.log, { hit: w.log.length ? w.log[w.log.length - 1].turn : 0 });
    this._chips(ctx, c, t);
  }

  _chips(ctx, c, t) {
    const w = this._wheel;
    const st = this.stage;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (st === S_PREDICT) {
      const both = this._pick.redA !== '0' && this._pick.redB !== '0';
      if (this._won) {
        const q = popAt(this.age - this._wonAt, 0.1);
        pill(ctx, c, 'every acetyl: turns 2 and 3', 340, 48, { bg: c.good, size: 15, ...q });
      } else {
        pill(ctx, c, both ? 'now step and see' : 'predict both red carbons', 340, 48, {
          bg: both ? c.accent : c.warning, size: 15, ...(both ? {} : pulse),
        });
      }
      if (w.onHandle) pill(ctx, c, 'labelled acetyl-CoA', 118, 144, { bg: c.s2, size: 14 });
      for (const n of [0, 1]) {
        const m = this._marks[n];
        if (!m) continue;
        const late = m.turn > Number(this._pick[n === 0 ? 'redA' : 'redB']);
        const text = m.right ? `red ${n + 1}: turn ${m.turn}` : `red ${n + 1}: turn ${m.turn} ${late ? 'early' : 'late'}`;
        const y = n === 0 ? 262 : 380;
        // the tick or cross is drawn, and the text steps aside for it
        ctx.font = font(c, 800, 14);
        const w = ctx.measureText(text).width + 42;
        pill(ctx, c, text, 578 - w / 2 + 18, y, { bg: m.right ? c.good : c.bad, size: 14, align: 'left' });
        mark(ctx, c, 578 - w / 2 + 10, y, m.right);
      }
      return;
    }
    let text = 'step round the wheel', bg = c.accent;
    if (w.waiting && st !== S_COUNT) text = 'feed the labelled acetyl-CoA';
    else if (w.at > 0) { text = `step ${w.at} of 8`; bg = c.s5; }
    else if (st === S_COUNT) { text = '3 buckets, 1 other, 1 coin a turn'; bg = c.s3; }
    const p = popAt(this.age, 0.5);
    if (st === S_FEED || st === S_TURNS) pill(ctx, c, text, 340, 48, { bg, size: 15, ...pulse });
    else pill(ctx, c, text, 340, 48, { bg, size: 15 });
    if (w.onHandle) pill(ctx, c, w.waitRed ? 'labelled acetyl-CoA' : 'acetyl-CoA', 118, 144, { bg: c.s2, size: 14 });
    const b = pill(ctx, c, 'the breath', 578, 262, { bg: c.glass, size: 14 });
    leader(ctx, b.x0 + b.w / 2, b.y0 + b.h, BREATH.x, BREATH.y - BREATH.r, c.labelMuted, 0.8);
    const g = pill(ctx, c, '2 leave as gas', 578, 380, { bg: c.warning, size: 14, ...(p || {}) });
    leader(ctx, g.x0, g.y0 + g.h / 2, WHEEL.x, WHEEL.y + WHEEL.cogRing + 28, c.labelMuted, 0.8);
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
}
