/**
 * GatekeeperScene-labelled - blk-l05-02-03-s03 (explain). One turn of the
 * pump, a step at a time: three sodium bind inside, the ATP's end phosphate
 * comes off onto the protein, it bends and flips and drops the three outside,
 * binds two potassium there, drops the phosphate, flips back and drops the
 * two inside. Then what that turn has built: a gradient; the two separate
 * reasons the inside sits negative - the pump's own few millivolts, and the
 * potassium bleeding out down its own thirty-to-one gradient; a voltage across
 * the wall; a stored fall - and what happens when the coins stop.
 *
 * Beats (splitSteps counts 7, one per paragraph of the slide):
 *   0 Cycle   - the walkthrough. The turn is held and the learner steps it; the
 *               right card shows the coupling, ATP's fall paying the lift.
 *   1 Gradient - the crowd it built, held against the leaks: 10x, 30x.
 *   2 Share   - three charges out for two in. That is the pump's own small
 *               share of the inside-negative reading: a few millivolts.
 *   3 Bleed   - the bigger reason: the potassium keeps drifting out and leaves
 *               its positive charge behind.
 *   4 Wall    - the two together: about -0.07 V across the wall, a difference
 *               and a push.
 *   5 Stored  - the takeaway: a stored fall, a battery across the wall.
 *   6 Levelled - the coins are cut and the gradient runs away in seconds.
 *
 * Canvas: the pump's nine steps, the ion crowds and the leaking wall are all
 * continuous, so the loop never parks; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, rr, font } from '../shared/StoryKit.js';
import {
  L, Gate, Latch, TURN, PUMP_COL, drawBack, drawDish, drawCell,
  drawCoinPile, drawTurnTrack, drawPanel, drawMeterCard, drawWallCard, leader,
} from './GatekeeperKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
];
const S_CYCLE = 0, S_GRAD = 1, S_SHARE = 2, S_BLEED = 3, S_WALL = 4, S_STORED = 5, S_LEVELLED = 6;

/** Each beat opens with the dials its own paragraph describes. */
const START = [
  { pump: 6, atp: 1 },
  { pump: 6, atp: 1 },
  { pump: 6, atp: 1 },
  { pump: 6, atp: 1 },
  { pump: 6, atp: 1 },
  { pump: 6, atp: 1 },
  { pump: 6, atp: 0 },
];

export class GatekeeperSceneLabelled extends StoryScene {
  static CONTINUOUS = true;   // the wall never stops leaking, and the pump never stops turning
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One turn of the sodium-potassium pump, a step at a time: three sodium bind inside, an ATP binds and gives up its ' +
    'end phosphate, the protein bends and flips and drops the three sodium outside, binds two potassium there, drops ' +
    'the phosphate, flips back and drops the two potassium inside. Three out, two in, one coin. What that turn builds ' +
    'is a gradient, held against the leaks. The inside sits negative for two separate reasons: the pump sends one net ' +
    'positive charge out each turn, which is only a few millivolts, and the potassium is thirty times more crowded ' +
    'inside than out and keeps drifting out through its channels, leaving its positive charge behind. Together the ' +
    'two hold the wall at about minus 0.07 volts - a difference, and a push. That gradient is a stored fall, a battery ' +
    'across the wall. Cut the coins and it leaks away in seconds and the cell is levelled.';

  static CONTROLS = [
    { type: 'slider', id: 'atp', label: 'ATP supply:', min: 0, max: 100, step: 5, value: 100 },
    { type: 'button', id: 'step', label: 'One more step' },
    { type: 'button', id: 'play', label: 'Let the turn run' },
  ];

  constructor(container, config) {
    super(container, config);
    this._g = new Gate({ paused: true });
    this._naL = new Latch();
    this._kL = new Latch();
    this._stL = new Latch(0.3);
    this._flatAt = -1;
  }

  enter(stage) {
    const s = START[stage];
    this._g.reset();
    this._g.pump = s.pump; this._g.atp = s.atp; this._g.leak = 0.6;
    this._g.paused = stage === S_CYCLE;
    this._g.turn = 0;
    this._naL.reset(); this._kL.reset(); this._stL.reset();
    this._flatAt = -1;
  }

  isControlHidden(id) { return this.stage !== S_CYCLE && (id === 'step' || id === 'play'); }
  isControlDisabled() { return false; }

  getControlValue(id) { return id === 'atp' ? this._g.atp * 100 : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'atp') this._g.atp = Number(value) / 100;
    else if (id === 'step') { if (this._g.paused) this._g.stepTurn(); else this._g.turn = 0; }
    else if (id === 'play') { this._g.paused = false; this._g.turn = 0; }
    this._naL.reset(); this._kL.reset();
    this.requestUiUpdate?.();
  }

  update(d) {
    this._g.step(d);
    if (this.stage === S_LEVELLED && this._g.flat && this._flatAt < 0) {
      this._flatAt = 0;
      this.celebrate(L.cellIn.x + L.cellIn.w / 2, L.pumpY, 30);
    }
    if (this._flatAt >= 0) this._flatAt += d;
  }

  busy() { return this._flatAt >= 0 && this._flatAt < 1.4; }

  draw(ctx, c, t) {
    const g = this._g;
    const a = this.age;
    drawBack(ctx, c);
    drawDish(ctx, c);
    drawCell(ctx, c, { gate: g, t, glow: g.charge });
    drawCoinPile(ctx, c, g.awake ? g.rate * 1.8 : 0);
    drawMeterCard(ctx, c, g, a);
    drawWallCard(ctx, c);
    if (this.stage === S_CYCLE) this._coupling(ctx, c, t);
    else drawPanel(ctx, c, L.card, 'the cell says', this._rows(c, a));
    pill(ctx, c, 'outside', 78, 156, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the cell', 330, 156, { bg: c.s4, size: 14 });
    pill(ctx, c, 'ATP', 256, 344, { bg: c.warning, size: 14 });
    if (this.stage === S_CYCLE) {
      // the walkthrough: what the pump is doing now, and where it is in the turn
      leader(ctx, 300, 330, 262, 302, c.accent, 0.7);
      pill(ctx, c, (TURN[g.phase] || TURN[0]).chip, 348, 344, { bg: c.accent, size: 14 });
      drawTurnTrack(ctx, c, 296, 392, g.phase, c.s4);
    }
    this._banner(ctx, c, t, a);
  }

  /** The right card, one set of rows per paragraph so the card never lags
   *  behind the banner. The three charge beats each get their own rows. */
  _rows(c, a) {
    const g = this._g;
    if (this.stage === S_SHARE) {
      return [
        ['per turn, out', '3 Na', c.s1],
        ['per turn, in', '2 K', c.s3],
        ['net charge', '+1', c.accent],
        ['the pump', 'a few mV', c.good],
      ];
    }
    if (this.stage === S_BLEED) {
      return [
        ['crowding', this._kL.get(a, () => `${g.kRatio.toFixed(0)}\u00d7`), c.s3],
        ['the channels', 'open', c.label],
        ['leaves', '+ each', c.s3],
        ['stays', '\u2212 inside', c.good],
      ];
    }
    if (this.stage === S_WALL) {
      return [
        ['the pump', 'a few mV', c.label],
        ['the K leak', 'the rest', c.label],
        ['across it', `${g.volts.toFixed(2)} V`, c.good],
        ['a difference', 'a push', c.accent],
      ];
    }
    return [
      ['sodium', this._naL.get(a, () => `${g.naRatio.toFixed(1)}\u00d7 out`), c.s1],
      ['potassium', this._kL.get(a, () => `${g.kRatio.toFixed(1)}\u00d7 in`), c.s3],
      ['ATP spent', `${g.coinsPerSec.toFixed(1)} /s`, c.warning],
      ['of your food', `${g.foodPct}%`, c.accent],
    ];
  }

  /** The right card on beat 0: Book III.8's coupling, with the pump as the wheel. */
  _coupling(ctx, c, t) {
    const box = L.card;
    drawPanel(ctx, c, box, 'coupling', []);
    const rows = [
      { text: 'ATP falls', col: c.warning, icon: (x, y) => {
        ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fillStyle = c.warning; ctx.fill();
        ctx.strokeStyle = c.warning; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y + 5); ctx.lineTo(x, y + 13);
        ctx.moveTo(x - 3, y + 10); ctx.lineTo(x, y + 13); ctx.lineTo(x + 3, y + 10); ctx.stroke();
      } },
      { text: 'pump turns', col: c[PUMP_COL], icon: (x, y) => {
        const a = this._g.phase * 0.4;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          ctx.moveTo(Math.cos(ang) * 5, Math.sin(ang) * 5);
          ctx.lineTo(Math.cos(ang) * 10, Math.sin(ang) * 10);
        }
        ctx.strokeStyle = c[PUMP_COL]; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, Math.PI * 2); ctx.fillStyle = c[PUMP_COL]; ctx.fill();
        ctx.restore();
      } },
      { text: 'ions up', col: c.s1, icon: (x, y) => {
        ctx.beginPath(); ctx.arc(x, y - 4, 5.5, 0, Math.PI * 2); ctx.fillStyle = c.s1; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y + 5, 5.5, 0, Math.PI * 2); ctx.fillStyle = c.s3; ctx.fill();
        ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y - 13); ctx.lineTo(x, y - 20);
        ctx.moveTo(x - 3, y - 17); ctx.lineTo(x, y - 20); ctx.lineTo(x + 3, y - 17); ctx.stroke();
      } },
    ];
    rows.forEach((r, i) => {
      const y = box.y + 54 + i * 36;
      r.icon(box.x + 26, y);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(r.text, box.x + 50, y);
    });
  }

  /** One row of chips at the top, one idea per beat. */
  _banner(ctx, c, t, a) {
    const put = (x, text, bg) => {
      const r = pill(ctx, c, text, x, 30, { bg, size: 14, align: 'left' });
      return x + r.w + 8;
    };
    const pop = (at) => popAt(a, at);
    if (this.stage === S_CYCLE) {
      if (this._g.paused) {
        pill(ctx, c, 'step it, one turn at a time', 250, 30,
          { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      } else {
        put(140, 'one turn, nine steps', c.labelMuted);
      }
      return;
    }
    if (this.stage === S_GRAD) {
      let x = 140;
      if (pop(0.3)) x = put(x, 'a difference in concentration', c.s3);
      if (pop(0.7)) put(x, 'held against the leaks', c.accent);
      return;
    }
    if (this.stage === S_SHARE) {
      let x = 140;
      if (pop(0.3)) x = put(x, 'three out, two in', c.accent);
      if (pop(0.8)) put(x, 'the pump\u2019s small share', c.labelMuted);
      return;
    }
    if (this.stage === S_BLEED) {
      let x = 140;
      if (pop(0.3)) x = put(x, 'potassium drifts out', c.s3);
      if (pop(0.8)) put(x, 'its charge stays behind', c.good);
      this._glowMeter(ctx, c, t);
      return;
    }
    if (this.stage === S_WALL) {
      let x = 140;
      if (pop(0.3)) x = put(x, 'together, about -0.07 V', c.accent);
      if (pop(0.9)) put(x, 'a difference, and a push', c.good);
      // the meter is the point of this beat, so light it up
      this._glowMeter(ctx, c, t);
      return;
    }
    if (this.stage === S_STORED) {
      let x = 140;
      if (pop(0.3)) x = put(x, 'a stored fall', c.good);
      if (pop(0.9)) put(x, 'a battery across the wall', c.warning);
      return;
    }
    if (this._flatAt >= 0) {
      const p = popAt(this._flatAt, 0.2);
      if (p) pill(ctx, c, 'levelled: no battery left', 250, 30, { bg: c.good, size: 15, ...p });
      return;
    }
    if (this.stage === S_LEVELLED) {
      pill(ctx, c, 'coins off', 140, 30, { bg: c.warning, size: 15, align: 'left' });
    }
  }

  /** A ring round the voltmeter, for the beats whose point is its reading. */
  _glowMeter(ctx, c, t) {
    const gl = 0.25 + 0.15 * Math.sin(t * 3);
    rr(ctx, L.panel.x - 4, L.panel.y - 4, L.panel.w + 8, L.panel.h + 8, 14);
    ctx.strokeStyle = alpha(c.good, gl); ctx.lineWidth = 3; ctx.stroke();
  }
}
