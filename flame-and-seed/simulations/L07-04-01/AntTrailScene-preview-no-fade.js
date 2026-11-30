/**
 * AntTrailScene-preview-no-fade - blk-l07-04-01-s05 (what-if). Kabir sets
 * evaporation to zero and the sim makes him wait three days. The learner
 * predicts what happens when the food is moved, then turns the dial: with
 * evaporation off the old trail never fades and the colony walks to nothing
 * for good; with it on, the way this course's floor really behaves, the old
 * trail goes and the colony finds the food again.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the no-fade world, a trail already three days old and still lit,
 *             Kabir beside it, every control hidden, and the prediction asked
 *             before anything can be changed.
 *   1 run   - the evaporation dial unlocks with a pulsing turn-the-dial chip.
 *             Wait out the three days, then move the food and watch.
 *   2 nails - the result stays and the two short takeaway chips pop in, marked
 *             against what really happens on a floor that does evaporate.
 *
 * Canvas: the same living floor, and the whole point of the dial is that you
 * watch the difference happen on it. Labels are chips only.
 *
 * CONTINUOUS is true: the colony forages for as long as the scene is open, and
 * in this world its trail never stops growing.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawClockIcon } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  FLOOR, NEST, GAPS, P_MAX, Colony, trailCol, drawRoom, drawFloor, drawStep,
  drawWayTag, drawNest, drawFood, drawGone, drawColony, drawBar, drawPips,
  panelTop, readRow, logRow,
} from './AntTrailKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const DAY_S = 4;                      // one day of the wait, on screen
const DAYS = 3;
const WARM_S = 9;                     // the wait that has already happened
const HOUR_X = 6;                     // 1 s here = 6 h of ant time

const CARD = { x: 434, y: 84, w: 230, h: 226 };
const LOG = { x: 434, y: 318, w: 230, h: 128 };
/** What the two dial positions do to the old trail, in chips. */
const RESULT = {
  off: [
    { text: 'the old trail never fades', bg: 'warning' },
    { text: 'walking to nothing', bg: 'warning' },
    { text: 'the colony cannot erase it', bg: 's5' },
  ],
  on: [
    { text: 'our floor: it fades', bg: 'good' },
    { text: 'the old road wears thin', bg: 'good' },
    { text: 'a trail the colony can forget', bg: 's5' },
  ],
};

/** How much trail is on bare floor at one spot. */
function trailAt(col, x, y) {
  let best = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const v = col.sample(x + dx * 12, y + dy * 12);
      if (v > best) best = v;
    }
  }
  return best / P_MAX;
}

export class AntTrailScenePreviewNoFade extends StoryScene {
  static CONTINUOUS = true;     // the colony forages for ever, and here its trail never lets go
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A preview world in which pheromone never evaporates. The colony has been running for three days and its ' +
    'trail to the food is still as strong as the day it was laid. Predict what happens when the food is moved, ' +
    'then turn the dial. With evaporation off the old trail never fades: the ants keep walking the old road to ' +
    'the spot where the food used to be and standing there over empty floor, and the colony cannot erase the ' +
    'memory. Turn evaporation on and the trail behaves as it really does: it fades, the ants give it up, and ' +
    'they find the food at its new place.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Evaporation: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Evaporation: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'move', label: 'Move the food' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._app = new Colony({ seed: 7, evapKey: 'off' });
    this._dialled = false;
    this._dayT = 0;
    this._moved = false;
    this._gone = null;
    this._verdictAge = -1;
  }

  // -- setup --------------------------------------------------------------------

  enter(stage) {
    this._app.evapKey = this.mode === 'on' ? 'medium' : 'off';
    this._app.setFood(0, false);
    this._app.reset();
    this._app.paused = false;
    this._dayT = 0;
    this._moved = false;
    this._gone = null;
    this._verdictAge = -1;
    this._warm(WARM_S);
    if (stage === S_NAILS) { this._moveFood(); this._dayT = DAY_S * DAYS; this._verdictAge = 0; }
  }

  /** Fast-forward the model, so a beat reached directly already has a story. */
  _warm(seconds) {
    const d = 1 / 30;
    for (let i = 0; i < Math.round(seconds / d); i++) this._app.step(d);
  }

  _moveFood() {
    const from = this._app.primary;
    this._gone = { x: from.x, y: from.y };
    this._app.setFood(this._app.spot + 1, false);
    this._moved = true;
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'move' && (this.stage === S_SETUP || !this._dialled); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this.enter(this.stage === S_SETUP ? S_RUN : this.stage);
    } else if (id === 'move') {
      this._moveFood();
      this._dayT = 0;
      this._verdictAge = -1;
    }
    this.requestUiUpdate?.();
  }

  // -- the wait ------------------------------------------------------------------

  update(d) {
    this._app.step(d);
    if (this.stage === S_RUN && this._dayT < DAY_S * DAYS) this._dayT += d;
    if (this._verdictAge >= 0) { this._verdictAge += d; return; }
    if (this.stage !== S_RUN || !this._moved) return;
    if (this.mode === 'off' && this._dayT < 3) return;
    if (this.mode === 'on' && this._dayT < 7) return;
    const old = this._gone ? trailAt(this._app, this._gone.x, this._gone.y) : 0;
    if (this.mode === 'off' && old > 0.7) this._verdictAge = 0;
    else if (this.mode === 'on' && this._dayT > 7 && old < 0.5) this._verdictAge = 0;
    else return;
    this.celebrate(this.mode === 'off' ? this._gone.x : this._app.primary.x,
      this.mode === 'off' ? this._gone.y - 26 : this._app.primary.y - 26, 26);
  }

  // -- draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    const col = this._app;
    drawRoom(ctx, c);
    drawFloor(ctx, c);
    col.drawField(ctx, c);
    drawStep(ctx, c, col.obstacles);
    drawWayTag(ctx, c, GAPS[0], 'the short way', c.good);
    drawWayTag(ctx, c, GAPS[1], 'the long way', c.warning);
    drawNest(ctx, c);
    pill(ctx, c, 'nest', NEST.x + 38, NEST.y - 50, { bg: c.labelMuted, size: 14, align: 'left' });
    drawFood(ctx, c, col.primary.x, col.primary.y, t, 0);
    pill(ctx, c, 'food', col.primary.x, col.primary.y - 42, { bg: c.broth, size: 14 });
    if (this._gone) {
      drawGone(ctx, c, this._gone.x, this._gone.y);
      pill(ctx, c, 'food was here', this._gone.x, this._gone.y + 50, { bg: c.warning, size: 14 });
    }
    drawColony(ctx, c, col);

    if (this.stage === S_SETUP) this._drawKabir(ctx, c, t);
    this._drawCard(ctx, c);
    this._drawLog(ctx, c);
    this._drawTop(ctx, c, t);
  }

  _drawTop(ctx, c, t) {
    pill(ctx, c, 'a trail that never fades', 36, 34, { bg: c.s5, size: 15, align: 'left' });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict first: the food moves, then ?', W - 20, 34, { bg: c.warning, size: 15, align: 'right' });
      drawClockIcon(ctx, c, 496, 66, t);
      pill(ctx, c, `1 s here = ${HOUR_X} h`, W - 20, 66, { bg: c.labelMuted, size: 14, align: 'right' });
      return;
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', W - 20, 34, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._dialled) {
      pill(ctx, c, this.mode === 'off' ? 'evaporation: zero' : 'evaporation: on', W - 20, 34,
        { bg: c.accent, size: 15, align: 'right' });
    }
    const chips = RESULT[this.mode];
    if (this._moved) {
      const slot = this.stage === S_NAILS || this._dialled ? 64 : 34;
      if (this.stage === S_NAILS) {
        const pn = popAt(this._verdictAge, 0);
        if (pn) pill(ctx, c, chips[2].text, W - 20, 34, { bg: c[chips[2].bg], size: 15, align: 'right', ...pn });
      }
      const p0 = popAt(this._verdictAge, 0.25);
      if (p0) pill(ctx, c, chips[0].text, W - 20, slot, { bg: c[chips[0].bg], size: 15, align: 'right', ...p0 });
      const p1 = popAt(this._verdictAge, 0.6);
      if (p1) pill(ctx, c, chips[1].text, FLOOR.x + FLOOR.w / 2, FLOOR.y + FLOOR.h - 16, { bg: c[chips[1].bg], size: 15, ...p1 });
    }
  }

  _drawKabir(ctx, c, t) {
    drawKabir(ctx, c, 56, 370, 0.7, 'happy', t);
    pill(ctx, c, 'no fade', 56, 270, { bg: c.warning, size: 14 });
  }

  _drawCard(ctx, c) {
    const col = this._app;
    const top = panelTop(ctx, c, CARD, 'the wait', c.s5);
    const lab = pill(ctx, c, 'days waited', CARD.x + 11, top, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    drawPips(ctx, c, CARD.x + 11 + lab.w + 14, top, DAYS, Math.min(DAYS, Math.floor(this._dayT / DAY_S)), c.accent);
    pill(ctx, c, 'trail', CARD.x + 11, top + 30, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    readRow(ctx, c, CARD.x + 11, top + 58, CARD.w - 22, 'short', col.trailShort, trailCol(c));
    readRow(ctx, c, CARD.x + 11, top + 84, CARD.w - 22, 'long', col.trailLong, c.s2);
    pill(ctx, c, 'at the food', CARD.x + 11, top + 118, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    drawPips(ctx, c, CARD.x + 11 + 110, top + 118, 6, Math.min(6, Math.round(col.atFood / 2)), c.broth);
  }

  _drawLog(ctx, c) {
    panelTop(ctx, c, LOG, 'your run', c.s5);
    logRow(ctx, c, LOG.x + 11, LOG.y + 50, LOG.w - 22, 'evaporation',
      this.mode === 'off' ? 'zero' : 'like life', this.mode === 'off' ? c.s2 : c.s3);
    logRow(ctx, c, LOG.x + 11, LOG.y + 78, LOG.w - 22, 'food moved', this._moved ? 'yes' : 'not yet', c.s1);
    const old = pill(ctx, c, 'old trail', LOG.x + 11, LOG.y + 106, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    const v = this._gone ? trailAt(this._app, this._gone.x, this._gone.y) : 0;
    drawBar(ctx, c, LOG.x + 11 + old.w + 12, LOG.y + 99, LOG.w - 34 - old.w, 14, v,
      v > 0.3 ? c.warning : c.good);
  }
}
