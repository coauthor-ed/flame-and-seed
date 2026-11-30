/**
 * TwoRoomsScene-one-way-door - blk-l03-06-04-s06 (what-if). Kabir's one-way
 * door: people can leave the left room and never come back. Predict where the
 * split settles, then turn the dial between the real two-way door and Kabir's,
 * and mark each result against what really happens.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - Kabir's world, with the diya beside it and the prediction forced:
 *             "predict: where does the split settle?"
 *   1 run   - the dial. OFF is the real door and settles at ten and ten; ON is
 *             Kabir's, and the left room empties completely.
 *   2 nails - the finished split both ways, the fizzy drink that would go flat,
 *             and the two takeaway chips.
 *
 * Canvas: the room emptying is continuous motion; labels are chips only.
 * CONTINUOUS = false: each run ends when it ends, and the nails beat rests.
 * Helpers in L03-06-04/TwoRoomsKit.js.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, font, darken, drawWall } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  TwoRooms, BottleGas, GEO, GEO_N, SIDE_CARD, STRIP, ARROW_R, ARROW_L, MIDDOT,
  drawBoard, drawCrowd, drawCountCard, drawBottle, drawDiya,
} from './TwoRoomsKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const SHOW_HOLD = 0.45;   // seconds a held readout may sit before it is allowed to change

export class TwoRoomsSceneOneWayDoor extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: the run ends, then the result sits. See busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A prediction first: with a door that only opens one way, where do the twenty people end up? Turn the dial. With the ' +
    'real two-way door the left room empties to ten and the crossings each way settle at four a minute, the same split ' +
    'every other run of this lesson reaches. With Kabir\'s one-way door everyone ends up in the right room, the reverse ' +
    'crossings are zero for good, and there is no equilibrium, only completion. A sealed fizzy drink in that world pushes ' +
    'all its gas out of the water and is flat at once, where the real one is still fizzing a week later.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Kabir\'s one-way door: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s one-way door: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rooms = new TwoRooms({ seed: 37 });
    this._gas = new BottleGas(4);
    this.mode = 'off';
    this._dialled = false;
    this._shL = 20; this._shR = 0;
    this._shRateL = 12; this._shRateR = 0;
    this._shOut = 0; this._shBack = 0;
    this._readT = 0;
    this._won = false;
  }

  enter(stage) {
    const r = this._rooms;
    this._won = false;
    if (stage === S_SETUP) {
      r.geo = GEO_N;
      r.reset('left20', 'oneWay');
    } else if (stage === S_RUN) {
      // nothing runs until the learner turns the dial: that is the beat's action
      r.geo = GEO;
      r.reset('left20', this.mode === 'on' ? 'oneWay' : 'even');
    } else {
      r.geo = GEO_N;
      r.reset('left20', this.mode === 'on' ? 'oneWay' : 'even').settle();
    }
    this._sync(true);
    this.requestUiUpdate?.();
  }

  // -- controls: the OFF/ON dial, hidden on the setup beat so the guess comes first

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._rooms.running; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    const r = this._rooms;
    // The board is as wide as the current beat allows, exactly as enter() sets it.
    // The setup and nails beats narrow it to make room for the card beside it, and
    // widening the board back there would run it straight over that card.
    r.geo = (this.stage === S_SETUP || this.stage === S_NAILS) ? GEO_N : GEO;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      r.run('left20', id === 'on' ? 'oneWay' : 'even');
    } else if (id === 'again') {
      r.run('left20', this.mode === 'on' ? 'oneWay' : 'even');
    }
    this._won = false;
    this._sync(true);
    this.requestUiUpdate?.();
  }

  // -- the frame --------------------------------------------------------------------

  update(d) {
    const r = this._rooms;
    // The bottle only moves on the beat where it is the evidence for something
    // still running; on the nails beat it is a finished result and stands still.
    const ended = r.step(d);
    this._readT += d;
    this._sync(ended != null);
    if (!this._won && this.stage === S_RUN && ended === 'settled' && this.mode === 'on') {
      this._won = true;
      this.celebrate((GEO.roomR.x0 + GEO.roomR.x1) / 2, GEO.floor - 70, 28);
    }
  }

  busy() { return this._rooms.running; }

  _sync(force) {
    const r = this._rooms;
    const nL = r.nL, nR = r.nR, rL = Math.round(r.rateLR), rR = Math.round(r.rateRL);
    if (nL === this._shL && nR === this._shR && rL === this._shRateL && rR === this._shRateR
      && r.crossLR === this._shOut && r.crossRL === this._shBack) return;
    if (!force && this._readT < SHOW_HOLD) return;
    this._shL = nL; this._shR = nR; this._shRateL = rL; this._shRateR = rR;
    this._shOut = r.crossLR; this._shBack = r.crossRL;
    this._readT = 0;
  }

  _oneWay() { return this.mode === 'on' || this.stage === S_SETUP; }

  // -- the picture --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rooms;
    const g = r.geo;
    drawBoard(ctx, c, { geo: g, oneWay: this._oneWay(), doorAnim: t, door: r.door });
    if (this.stage === S_SETUP) this._drawDiyaCard(ctx, c, t);
    if (this.stage === S_NAILS) this._drawDrinkCard(ctx, c);

    drawCountCard(ctx, c, g, 0, this._shL, c.s1, 'reactants');
    drawCountCard(ctx, c, g, 1, this._shR, c.s2, 'products');

    drawCrowd(ctx, c, r, t);

    // the top strip: what the room is doing, which world is dialled in, the totals
    pill(ctx, c, this.stage === S_SETUP ? 'Kabir\'s world' : r.phase, 16, 28,
      { bg: this.stage === S_SETUP ? c.bad : c.accent, size: 15, align: 'left' });
    if (this.stage !== S_SETUP) {
      const dq = popAt(this.age, 0.2);
      if (dq) pill(ctx, c, this.mode === 'on' ? 'one-way door: ON' : 'real two-way door', 340, 28,
        { bg: this.mode === 'on' ? c.bad : c.good, size: 15, ...dq });
    }
    if (this._shOut + this._shBack > 0) {
      pill(ctx, c, `out ${this._shOut} ${MIDDOT} back ${this._shBack}`, 664, 28,
        { bg: c.s5, size: 14, align: 'right' });
    }

    this._rates(ctx, c);
    this._beatChips(ctx, c, t);
  }

  _rates(ctx, c) {
    const shut = this._oneWay();
    if (this._rooms.geo === GEO_N) {
      pill(ctx, c, shut ? `left ${ARROW_R} right: ${this._shRateL} /min` : `${this._shRateL} /min each way`,
        218, STRIP.rates, { bg: shut ? c.s1 : c.labelMuted, size: 15 });
      if (shut) pill(ctx, c, `right ${ARROW_L} left: shut`, 540, STRIP.rates, { bg: c.bad, size: 15 });
      return;
    }
    pill(ctx, c, shut ? `left ${ARROW_R} right: ${this._shRateL} /min` : `left ${ARROW_R} right: ${this._shRateL} /min`,
      180, STRIP.rates, { bg: c.s1, size: 15 });
    pill(ctx, c, shut ? `right ${ARROW_L} left: shut` : `right ${ARROW_L} left: ${this._shRateR} /min`,
      500, STRIP.rates, { bg: shut ? c.bad : c.s2, size: 15 });
  }

  _beatChips(ctx, c, t) {
    const stage = this.stage;
    const r = this._rooms;
    if (stage === S_SETUP) {
      const q = popAt(this.age, 0.4);
      pill(ctx, c, 'predict: where does it settle?', 340, STRIP.chip,
        { bg: c.warning, size: 15, ...(q ?? {}), scale: 1 + 0.04 * Math.sin(t * 5) });
      return;
    }
    if (stage === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 340, STRIP.chip, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (r.running) {
        pill(ctx, c, this.mode === 'on' ? 'the left room empties' : 'the right room fills', 340, 480,
          { bg: c.accent, size: 15 });
      } else if (this.mode === 'on') {
        pill(ctx, c, '0 and 20: no equilibrium', 340, STRIP.chip, { bg: c.bad, size: 15 });
        pill(ctx, c, 'only completion', 340, STRIP.chip2, { bg: c.labelMuted, size: 14 });
      } else {
        pill(ctx, c, '10 and 10: the same split', 340, STRIP.chip, { bg: c.good, size: 15 });
        pill(ctx, c, 'the real room, every time', 340, STRIP.chip2, { bg: c.labelMuted, size: 14 });
      }
      return;
    }
    // nails: this world's result, marked against what really happens
    const oneWay = this.mode === 'on';
    pill(ctx, c, oneWay ? 'one way: 0 and 20' : 'one way: 0 and 20', 230, STRIP.chip,
      { bg: c.bad, size: 15, alpha: oneWay ? 1 : 0.5 });
    pill(ctx, c, 'the real room: 10 and 10', 500, STRIP.chip,
      { bg: c.good, size: 15, alpha: oneWay ? 0.5 : 1 });
    pill(ctx, c, 'reactions must run backwards too', 340, STRIP.chip2, { bg: c.accent, size: 14 });
  }

  /** Kabir and the diya, in the card beside the narrowed board. */
  _drawDiyaCard(ctx, c, t) {
    const B = SIDE_CARD;
    rr(ctx, B.x, B.y + 4, B.w, B.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    rr(ctx, B.x, B.y, B.w, B.h, 11);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = mix(c.bgSurface, c.bad, 0.35); ctx.lineWidth = 3; ctx.stroke();
    drawKabir(ctx, c, 484, 322, 0.84, 'think', t);
    drawDiya(ctx, c, 592, 322, 1.25, t);
    pill(ctx, c, 'burning looks like this', 540, 108, { bg: c.warning, size: 15 });
    pill(ctx, c, 'hold that thought', 540, 146, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the oil does not come back', 540, 352, { bg: c.flame, size: 15 });
  }

  /** The fizzy drink, sealed a week, in the real world and in Kabir's. */
  _drawDrinkCard(ctx, c) {
    const B = SIDE_CARD;
    const oneWay = this.mode === 'on';
    rr(ctx, B.x, B.y + 4, B.w, B.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    rr(ctx, B.x, B.y, B.w, B.h, 11);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = mix(c.bgSurface, oneWay ? c.bad : c.s3, 0.35); ctx.lineWidth = 3; ctx.stroke();
    const bx = 496, by = 132, bw = 88, bh = 164;
    const ly = drawBottle(ctx, c, bx, by, bw, bh);
    // Both worlds keep all thirty molecules. The one-way world simply has none of
    // them left in the water, so the headspace is the fullest part of the bottle:
    // the gas moved, it did not go away. Skipping the draw altogether would show a
    // loss of matter on a beat whose whole point is that matter is only moved.
    this._gas.draw(ctx, c, bx, by, bw, bh, ly, 0, !oneWay);
    pill(ctx, c, 'a fizzy drink, sealed', 540, 106, { bg: c.s3, size: 15 });
    pill(ctx, c, oneWay ? 'no gas left in the water' : 'the gas stays in the water', 540, 330,
      { bg: oneWay ? c.bad : c.good, size: 14 });
    pill(ctx, c, oneWay ? 'flat at once' : 'still fizzing a week later', 540, 362,
      { bg: oneWay ? c.bad : c.good, size: 14 });
  }
}
