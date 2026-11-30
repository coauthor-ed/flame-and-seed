/**
 * RestingVoltageScene-labelled - blk-l07-02-01-s03 (explain). The whole nerve,
 * with its parts named, and a magnified patch of the wall beside it: the pump
 * piles potassium in, a little potassium drifts out through the leak channels,
 * the negative inside pulls it back, and at about minus seventy millivolts the
 * two balance. Then the stored charge, a cable with the switch off.
 *
 * Beats (splitSteps counts 4):
 *   0 Parts   - the neuron: a cell body, branches that receive, one long cable
 *               that carries, and the route a message takes.
 *   1 Wall    - the magnified wall runs once: pump out, K leak out, the inside
 *               goes negative, the negative pulls K back, the two balance.
 *   2 Stored  - nothing is moving along the cable yet: a wire with the switch
 *               off, and the stored charge that the message will spend.
 *   3 Takeaway- the reading, big, with a tick: about -70 mV, inside negative,
 *               and it is the fuel.
 *
 * Canvas: ions crossing the magnified wall and the needle settling are motion,
 * so each beat replays on a clock and then rests; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, font, drawWall, drawShelf, alpha, mix, darken, rr } from '../shared/StoryKit.js';
import {
  Rest, NEU, naCol, kCol, drawNeuron, drawInset, drawMV, drawBadge, drawCard, Latch,
} from './RestingKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_PARTS = 0, S_WALL = 1, S_STORED = 2, S_NAIL = 3;

/** How long each beat's own sequence runs before the scene comes to rest. */
const SEQ_S = [3.0, 5.0, 3.4, 2.6];
/** The resting cell the wall sequence is built to show. */
const CELL = { p: 4, k: 24, na: 1 };
const RUN_S = 2.6;          // s the model actually runs inside the sequence

export class RestingVoltageSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A nerve cell drawn as a cell body with branches that receive on the left and one long cable that carries on ' +
    'the right, with the voltmeter beside it. Beside the cell, a magnified patch of the wall: the pump pushes ' +
    'sodium out and potassium in, and a little potassium drifts back out through the many potassium leak ' +
    'channels, leaving the inside negative, which pulls the potassium back. The sodium channels are few and ' +
    'mostly shut, so only a little sodium gets back in, and that is what holds the balance a little short of ' +
    'the potassium\'s own ninety-five: the two settle at about minus 70 millivolts. Nothing is moving along the ' +
    'cable: the charge is stored, like a battery waiting to be spent.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Play it again' }];

  constructor(container, config) {
    super(container, config);
    this._r = new Rest(CELL.p, CELL.k, CELL.na);
    this._mvL = new Latch(0.5);
    this._sq = 0;
    this._playing = false;
    this._foundAt = -1;
  }

  enter(stage) {
    this._r.reset(CELL.p, CELL.k, CELL.na);
    this._mvL.reset();
    this._sq = 0;
    this._playing = true;
    this._foundAt = -1;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._r.reset(CELL.p, CELL.k, CELL.na);
      this._mvL.reset();
      this._sq = 0;
      this._playing = true;
      this._foundAt = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (!this._playing) return;
    this._sq += d;
    if (this.stage === S_WALL) {
      this._r.on = this._sq < RUN_S;
      this._r.step(d);
    }
    // the resolve moment: the needle settles on minus seventy and the two balance
    if (this.stage === S_WALL && this._sq >= 3.6 && this._foundAt < 0) {
      this._foundAt = 0;
      this.celebrate(NEU.inset.x + NEU.inset.w / 2, NEU.inset.y + NEU.inset.h - 10, 26);
    }
    if (this._foundAt >= 0) this._foundAt = Math.min(this._foundAt + d, 1.5);
    if (this._sq >= SEQ_S[this.stage]) this._playing = false;
  }

  busy() {
    return (this._playing && this._sq < SEQ_S[this.stage]) || (this._foundAt >= 0 && this._foundAt < 1.4);
  }

  draw(ctx, c, t) {
    const r = this._r, sq = this._sq, a = this.age;
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, NEU.shelf);
    const lit = this.stage === S_PARTS ? 0.6 : Math.max(0, -r.v) / 90;
    drawNeuron(ctx, c, { t, lit });
    if (this.stage === S_PARTS) this._parts(ctx, c, t, sq);
    else if (this.stage === S_WALL) this._wallBeat(ctx, c, t, sq, a);
    else if (this.stage === S_STORED) this._storedBeat(ctx, c, t, sq);
    else this._nailBeat(ctx, c, t, sq);
    pill(ctx, c, this._top(), 16, 30, { bg: this._topCol(c), size: 15, align: 'left' });
  }

  _top() {
    if (this.stage === S_PARTS) return 'one nerve cell';
    if (this.stage === S_WALL) return 'the wall, magnified';
    if (this.stage === S_STORED) return 'nothing moving yet';
    return 'the resting cell';
  }
  _topCol(c) { return [c.s5, c.accent, c.warning, c.good][this.stage] ?? c.accent; }

  /** Beat 0: what each part of the neuron is for, and where a message goes. */
  _parts(ctx, c, t, sq) {
    const b = NEU.body;
    const tags = [
      { text: 'branches: receive', x: 104, y: 236, to: [122, 300], at: 0.3, bg: c.s5 },
      { text: 'cell body', x: b.x, y: 424, to: [b.x, b.y + b.r - 4], at: 0.8, bg: c.s5 },
      { text: 'one long cable: carries', x: 430, y: 420, to: [430, 350], at: 1.3, bg: c.accent },
    ];
    for (const g of tags) {
      const p = popAt(sq, g.at);
      if (!p) continue;
      leader(ctx, g.x, g.y + (g.y < b.y ? 16 : -16), g.to[0], g.to[1], c.labelMuted, 0.7);
      pill(ctx, c, g.text, g.x, g.y, { bg: g.bg, size: 15, ...p });
    }
    // the route, chained by measured width so the chips never overlap, and
    // joined by leaders to the two ends of the nerve it belongs to
    const q = popAt(sq, 1.8);
    if (q) {
      const names = ['fingertip', 'spine', 'muscle'];
      let x = 176, first = null, last = null;
      names.forEach((n, i) => {
        x += pill(ctx, c, n, x, 150, { bg: c.labelMuted, size: 14, align: 'left', ...q }).w + 8;
        if (i === 0) first = x - 8;
        last = x;
        if (i < names.length - 1) {
          x += pill(ctx, c, '\u2192', x, 150, { bg: c.good, size: 14, align: 'left', ...q }).w + 8;
        }
      });
      leader(ctx, first - 6, 164, 100, 292, c.labelMuted, 0.6);
      leader(ctx, last + 6, 164, 606, 330, c.labelMuted, 0.6);
    }
  }

  /** Beat 1: the wall runs once, and the two pulls balance. */
  _wallBeat(ctx, c, t, sq, a) {
    const r = this._r;
    drawInset(ctx, c, NEU.inset, { rest: r, t });
    pill(ctx, c, 'outside', 96, NEU.inset.y + 20, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'inside', 284, NEU.inset.y + 20, { bg: c.s5, size: 14 });
    const mv = this._mvL.get(a, () => r.v);
    drawMV(ctx, c, NEU.meter, mv, { text: `${mv.toFixed(0)} mV`, flat: r.flat, leads: false });
    pill(ctx, c, 'the wall holds a charge', NEU.meter.x + NEU.meter.w / 2, NEU.meter.y - 18,
      { bg: c.labelMuted, size: 14 });
    // one idea at a time, in the strip under the inset: the newest one holds
    // the place until the next arrives
    const beats = [
      { at: 0.2, text: 'pump: 3 Na out, 2 K in', bg: c.s4 },
      { at: 1.0, text: 'a little K drifts out', bg: kCol(c) },
      { at: 1.7, text: 'inside goes negative', bg: c.accent },
      { at: 2.4, text: 'the negative pulls K back', bg: c.accent },
      { at: 3.0, text: 'a little Na drifts in', bg: naCol(c) },
      { at: 3.6, text: 'the two balance: -70 mV', bg: c.good },
    ];
    let last = null;
    for (const b of beats) {
      if (sq < b.at) break;
      last = b;
    }
    if (last) {
      const p = popAt(sq, last.at);
      pill(ctx, c, last.text, 340, 228, { bg: last.bg, size: 15, ...(p || { alpha: 1 }) });
    }
    // the sodium side: few channels, and mostly shut, and the count that the
    // -95 to -70 move rests on
    const s = popAt(sq, 0.6);
    if (s) {
      pill(ctx, c, 'few, and mostly shut', 318, 382, { bg: naCol(c), size: 14, ...s });
      const u = popAt(sq, 0.9);
      if (u) pill(ctx, c, '1 sodium to about 24 potassium', 340, 414,
        { bg: c.labelMuted, size: 14, ...u });
    }
  }

  /** Beat 2: the stored charge, and a cable with the switch off. */
  _storedBeat(ctx, c, t, sq) {
    const bat = { x: 128, y: 80, w: 250, h: 112 }, sw = { x: 420, y: 80, w: 250, h: 112 };
    drawCard(ctx, c, bat.x, bat.y, bat.w, bat.h);
    drawCard(ctx, c, sw.x, sw.y, sw.w, sw.h);
    const bx = bat.x + bat.w / 2 + 10, by = bat.y + 74;
    // a battery, with the fill showing how much is stored
    rr(ctx, bx - 46, by - 20, 78, 40, 8);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    rr(ctx, bx - 48, by - 24, 78, 40, 8);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.lineWidth = 2; ctx.stroke();
    rr(ctx, bx + 28, by - 12, 8, 16, 3);
    ctx.fillStyle = alpha(c.stroke, 0.9); ctx.fill();
    rr(ctx, bx - 44, by - 20, 70, 32, 5);
    ctx.fillStyle = mix(c.bgDeep, c.accent, 0.55); ctx.fill();
    ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.stroke();
    const p = popAt(sq, 0.3);
    if (p) pill(ctx, c, 'stored charge', bx - 10, bat.y + 24, { bg: c.accent, size: 15, ...p });
    // the switch, off
    const sx = sw.x + sw.w / 2, sy = sw.y + 74;
    rr(ctx, sx - 34, sy - 13, 68, 26, 13);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    rr(ctx, sx - 36, sy - 15, 68, 26, 13);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(sx - 19, sy - 2, 10, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.warning, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(sx - 19, sy - 4, 10, 0, Math.PI * 2);
    ctx.fillStyle = c.warning; ctx.fill();
    const q = popAt(sq, 0.9);
    if (q) {
      pill(ctx, c, 'the switch is off', sx, sw.y + 24, { bg: c.warning, size: 15, ...q });
      pill(ctx, c, 'nothing moving along the cable', 350, 440, { bg: c.labelMuted, size: 15, ...q });
    }
  }

  /** Beat 3: the reading, big, with a tick. */
  _nailBeat(ctx, c, t, sq) {
    const mv = this._mvL.get(Math.max(sq, 0.2), () => this._r.v);
    drawCard(ctx, c, 150, 96, 300, 92);
    const p = popAt(sq, 0.2);
    ctx.save();
    ctx.globalAlpha *= p ? p.alpha : 1;
    ctx.fillStyle = c.accent;
    ctx.font = font(c, 800, Math.round(38 * (p ? p.scale : 1)), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${mv.toFixed(0)} mV`, 300, 134);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.fillText('inside negative', 300, 168);
    ctx.restore();
    if (sq > 0.8) {
      const q = popAt(sq, 0.8);
      drawBadge(ctx, c, 540, 142, 'tick', 16);
      pill(ctx, c, 'the resting voltage', 540, 190, { bg: c.good, size: 15, ...(q || { alpha: 1 }) });
    }
    if (sq > 1.4) {
      const q = popAt(sq, 1.4);
      pill(ctx, c, 'pumps pile K in', 240, 214, { bg: c.s4, size: 14, ...(q || { alpha: 1 }) });
      pill(ctx, c, 'leaks let a little out', 430, 214, { bg: kCol(c), size: 14, ...(q || { alpha: 1 }) });
    }
    if (sq > 2.0) {
      const q = popAt(sq, 2.0);
      pill(ctx, c, 'stored voltage: the fuel', 350, 440, { bg: c.good, size: 16, ...(q || { alpha: 1 }) });
    }
  }
}
