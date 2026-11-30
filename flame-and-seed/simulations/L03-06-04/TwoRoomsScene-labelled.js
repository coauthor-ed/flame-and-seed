/**
 * TwoRoomsScene-labelled - blk-l03-06-04-s04 (explain). The two-room board with
 * the words laid on it: the run from twenty on the left, the two rates meeting,
 * the tagged person who keeps walking while the counts hold still, a sealed
 * bottle for the real case of a reversible reaction, the same split from either
 * starting side, and the sentence the lesson ends on.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 The run   - twenty left, none right: lots left to right and none back, the
 *                 right room filling, the left-to-right rate falling and the
 *                 right-to-left rate rising.
 *   1 They meet - ten and ten, the two rates equal, the counts stop changing.
 *   2 Still     - the tagged person through the door, back, through again: the
 *                 rooms look still because every crossing is matched.
 *   3 Reversible - the board moves aside for a sealed bottle: gas dissolving and
 *                 gas escaping, one reaction both ways, dynamic equilibrium.
 *   4 The split - twenty on the left or twenty on the right, the same split, and
 *                 the split comes from how easy the door is each way.
 *   5 The rule  - the amounts stand still while the molecules do not.
 *
 * Canvas: the crossings never stop once the room is at rest, and that is the
 * slide's own claim, so this one runs for ever (CONTINUOUS = true). Labels are
 * chips only. Helpers in L03-06-04/TwoRoomsKit.js.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, darken, drawWall } from '../shared/StoryKit.js';
import {
  TwoRooms, BottleGas, GEO, GEO_N, SIDE_CARD, STRIP, DOORS, ARROW_R, MIDDOT,
  drawBoard, drawCrowd, drawCountCard, drawBottle, drawSplitCard,
} from './TwoRoomsKit.js';

const S_RUN = 0, S_MEET = 1, S_STILL = 2, S_REV = 3, S_SPLIT = 4, S_RULE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_MEET, dwellMs: null }],
  [{ idx: S_STILL, dwellMs: null }],
  [{ idx: S_REV, dwellMs: null }],
  [{ idx: S_SPLIT, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
];
/** What each beat shows: the board it uses, where the twenty start, and the door. */
const BEAT = {
  [S_RUN]: { geo: GEO, split: 'left20', door: null },
  [S_MEET]: { geo: GEO, split: 'even', door: null },
  [S_STILL]: { geo: GEO, split: 'even', door: null, tag: true },
  [S_REV]: { geo: GEO_N, split: 'even', door: null, bottle: true },
  [S_SPLIT]: { geo: GEO_N, split: 'left20', door: 'wideR', results: true, settled: true },
  [S_RULE]: { geo: GEO, split: 'even', door: null, tag: true },
};
const SHOW_HOLD = 0.45;   // seconds a held readout may sit before it is allowed to change

export class TwoRoomsSceneLabelled extends StoryScene {
  static CONTINUOUS = true;   // at rest the crossings never stop: that IS the slide's claim
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Twenty people in a left room with a door into a right room. Started on the left, the right room fills: crossings left ' +
    'to right fall from eight a minute while crossings right to left rise from none, and the two meet at four each way. ' +
    'The counts then stop at ten and ten, but the tagged person keeps walking through the door, so the room is still, not ' +
    'stopped. A sealed bottle beside it shows the same thing: gas dissolving and gas escaping at equal rates, a reversible ' +
    'reaction at dynamic equilibrium. A wider door to the right moves the settled split to five and fifteen, and both a ' +
    'left-hand start and a right-hand start reach that same split.';

  static CONTROLS = [
    { type: 'select', id: 'start', label: 'Start:', options: [
      { value: 'left20', label: '20 on the left' },
      { value: 'right20', label: '20 on the right' },
      { value: 'even', label: '10 and 10' },
    ] },
    { type: 'select', id: 'door', label: 'Door:', options: [
      { value: 'even', label: 'equal both ways' },
      { value: 'wideR', label: 'wide to the right' },
      { value: 'narrowR', label: 'narrow to the right' },
    ] },
    { type: 'button', id: 'tag', label: 'Tag the busiest walker' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rooms = new TwoRooms({ seed: 23 });
    this._gas = new BottleGas(9);
    this._split = 'left20';
    this._door = 'even';
    this._shL = 20; this._shR = 0;
    this._shRateL = 8; this._shRateR = 0;
    this._shOut = 0; this._shBack = 0;
    this._readT = 0;
    this._won = false;
  }

  enter(stage) {
    const b = BEAT[stage] ?? BEAT[S_RUN];
    this._split = b.split;
    this._door = b.door ?? 'even';
    this._rooms.geo = b.geo;
    this._rooms.run(this._split, this._door, true);
    if (b.settled) this._rooms.settle();
    if (b.tag) this._rooms.tag(-1);
    this._won = false;
    if (b.bottle) this._gas = new BottleGas(9);
    this._sync(true);
    // The beat owns the split and the door, so the bar has to be re-read from the
    // scene: otherwise the "Door:" dropdown keeps the setting the learner last
    // picked and the next run does not do what the bar says it will.
    this.requestUiUpdate?.();
  }

  // -- controls -------------------------------------------------------------------

  getControlValue(id) {
    if (id === 'start') return this._split;
    if (id === 'door') return this._door;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'start') this._split = value;
    else if (id === 'door') this._door = value;
    else if (id === 'tag') { this._rooms.tag(-1); this._sync(true); this.requestUiUpdate?.(); return; }
    else if (id === 'again') { /* falls through to the restart below */ }
    // "Run it again" always makes the run, even on the beat that opened settled:
    // watching the twenty walk across to five and fifteen is the point of that beat.
    const b = BEAT[this.stage] ?? BEAT[S_RUN];
    this._rooms.geo = b.geo;
    this._rooms.run(this._split, this._door, true);
    if (b.tag) this._rooms.tag(-1);
    this._sync(true);
    this.requestUiUpdate?.();
  }

  // -- the frame --------------------------------------------------------------------

  update(d) {
    const r = this._rooms;
    r.step(d);
    if (this._bottleBeat()) this._gas.step(d);
    this._readT += d;
    this._sync(false);
    // the one celebration: the tagged person, seen to cross, with the counts still
    if (!this._won && (this.stage === S_STILL || this.stage === S_RULE) && (r.tagged?.cross ?? 0) >= 4) {
      this._won = true;
      const g = r.geo;
      this.celebrate((g.wallL + g.wallR) / 2, g.doorTop - 26, 26);
    }
  }

  busy() { return true; }   // CONTINUOUS: the crossings never stop

  _bottleBeat() { return (BEAT[this.stage] ?? BEAT[S_RUN]).bottle === true; }
  _resultsBeat() { return (BEAT[this.stage] ?? BEAT[S_RUN]).results === true; }

  /** Held readouts: a number that changes every frame is unreadable. */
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

  // -- the picture --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rooms;
    const g = r.geo;
    drawBoard(ctx, c, { geo: g, oneWay: false, doorAnim: t, door: r.door });
    if (this._bottleBeat()) this._drawBottleCard(ctx, c, t);
    if (this._resultsBeat()) this._drawResultsCard(ctx, c);

    drawCountCard(ctx, c, g, 0, this._shL, c.s1, 'reactants');
    drawCountCard(ctx, c, g, 1, this._shR, c.s2, 'products');

    drawCrowd(ctx, c, r, t);
    // Picked out by colour, size and the amber pool; a chip over its head would
    // land on the row behind, so the word for it is a chip in the strip instead.
    const p = r.tagged;
    if (p && p.cross > 0) pill(ctx, c, 'tagged', 150, STRIP.chip2, { bg: c.warning, size: 14 });

    // the top strip: what the room is doing, and the run's running totals, which
    // climb for ever while the two counts hold still
    pill(ctx, c, r.phase, 16, 28, { bg: c.accent, size: 15, align: 'left' });
    const dq = popAt(this.age, 0.2);
    if (dq) pill(ctx, c, r.door.label, 340, 28, { bg: c.labelMuted, size: 15, ...dq });
    if (this._shOut + this._shBack > 0) {
      pill(ctx, c, `out ${this._shOut} ${MIDDOT} back ${this._shBack}`, 664, 28,
        { bg: c.s5, size: 14, align: 'right' });
    }

    this._rates(ctx, c, r);
    this._beatChips(ctx, c, t, r);
  }

  /** The crossing rates, in one row under the board. */
  _rates(ctx, c, r) {
    if (r.geo === GEO_N) {
      const even = this._shRateL === this._shRateR;
      pill(ctx, c, even ? `${this._shRateL} /min each way` : `${this._shRateL} out, ${this._shRateR} back`,
        218, STRIP.rates, { bg: c.labelMuted, size: 15 });
      if (this._bottleBeat()) pill(ctx, c, '3 /min each way', 540, STRIP.rates, { bg: c.s3, size: 15 });
      return;
    }
    pill(ctx, c, `left ${ARROW_R} right: ${this._shRateL} /min`, 180, STRIP.rates, { bg: c.s1, size: 15 });
    pill(ctx, c, `right ${ARROW_R} left: ${this._shRateR} /min`, 500, STRIP.rates, { bg: c.s2, size: 15 });
  }

  /** The one or two chips that name what this paragraph is about. */
  _beatChips(ctx, c, t, r) {
    const stage = this.stage;
    const cross = r.tagged?.cross ?? 0;
    if (stage === S_RUN) {
      const eq = DOORS[this._door]?.eq ?? 10;
      if (r.settled || r.nL === eq) pill(ctx, c, 'the two rates meet', 340, STRIP.chip, { bg: c.accent, size: 15 });
      else pill(ctx, c, 'the right room fills', 340, STRIP.chip, { bg: c.accent, size: 15 });
      return;
    }
    if (stage === S_MEET) {
      // read off the door, like S_RUN and the results card do: the count cards above
      // are the live model, so a fixed "10 and 10" would contradict them the moment
      // the learner picked a door that settles somewhere else.
      const eq = DOORS[this._door]?.eq ?? 10;
      pill(ctx, c, `${eq} and ${20 - eq}: the counts stop`, 340, STRIP.chip, { bg: c.good, size: 15 });
      pill(ctx, c, 'equal rates, equal numbers', 340, STRIP.chip2, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (stage === S_STILL) {
      pill(ctx, c, `tagged: ${cross} crossing${cross === 1 ? '' : 's'}`, 250, STRIP.chip, { bg: c.warning, size: 15 });
      pill(ctx, c, 'the rooms only look still', 520, STRIP.chip, { bg: c.good, size: 15 });
      return;
    }
    if (stage === S_REV) {
      pill(ctx, c, 'reversible: it runs both ways', 340, STRIP.chip, { bg: c.accent, size: 15 });
      pill(ctx, c, 'dynamic equilibrium', 340, STRIP.chip2, { bg: c.good, size: 14 });
      return;
    }
    if (stage === S_SPLIT) {
      pill(ctx, c, 'the split is the door\'s, not the start\'s', 340, STRIP.chip, { bg: c.good, size: 15 });
      pill(ctx, c, 'try a wider door', 340, STRIP.chip2, { bg: c.warning, size: 14 });
      return;
    }
    if (stage === S_RULE) {
      pill(ctx, c, 'the amounts stand still', 240, STRIP.chip, { bg: c.good, size: 15 });
      pill(ctx, c, 'the molecules do not', 470, STRIP.chip, { bg: c.warning, size: 15 });
    }
  }

  /** The sealed bottle, in the card beside the narrowed board. */
  _drawBottleCard(ctx, c, t) {
    const B = SIDE_CARD;
    rr(ctx, B.x, B.y + 4, B.w, B.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    rr(ctx, B.x, B.y, B.w, B.h, 11);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = mix(c.bgSurface, c.s3, 0.35); ctx.lineWidth = 3; ctx.stroke();
    const bx = 496, by = 132, bw = 88, bh = 164;
    const ly = drawBottle(ctx, c, bx, by, bw, bh);
    this._gas.draw(ctx, c, bx, by, bw, bh, ly, t);
    pill(ctx, c, 'gas above the water', 540, 106, { bg: c.s3, size: 14 });
    pill(ctx, c, 'CO2 dissolved in it', 540, 330, { bg: c.water, size: 14 });
  }

  /** Beat 4's record: the two starts, and the one split they both reach. */
  _drawResultsCard(ctx, c) {
    const B = SIDE_CARD;
    const eq = DOORS[this._door]?.eq ?? 10;
    rr(ctx, B.x, B.y + 4, B.w, B.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    rr(ctx, B.x, B.y, B.w, B.h, 11);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = mix(c.bgSurface, c.warning, 0.4); ctx.lineWidth = 3; ctx.stroke();
    drawSplitCard(ctx, c, B.x + 12, B.y + 18, B.w - 24, 80, 'started 20 on the left', eq, 20 - eq, c.s1, c.s2);
    drawSplitCard(ctx, c, B.x + 12, B.y + 110, B.w - 24, 80, 'started 20 on the right', eq, 20 - eq, c.s1, c.s2);
    pill(ctx, c, 'the same split, both times', 540, 306, { bg: c.good, size: 15 });
    pill(ctx, c, 'set by the door', 540, 344, { bg: c.warning, size: 15 });
  }
}
