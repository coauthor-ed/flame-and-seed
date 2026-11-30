/**
 * AntTrailScene - blk-l07-04-01-s02 (observe). One food, a raised tile step
 * with two ways over it, and a colony of ants that obey the only rule this
 * lesson has: lay a drop if you are carrying food, follow the strongest smell
 * if you are not, and let every drop evaporate. Run it at medium evaporation
 * and watch the short way take the colony without any ant ever comparing the
 * two. Then slow the evaporation and move the food, speed it up and watch no
 * trail form, and finish by keeping the colony fed through three moves.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens    - the Lens card: the clock runs 12x, the trail is a colour and
 *               not a smell, and a trail too faint to smell is not followed.
 *   1 Two ways- one source, both ways drawn under the floor, medium
 *               evaporation. Run it: the colony commits to the short way and
 *               the card's two trail bars say so.
 *   2 Slow    - evaporation slow. Run, then move the food: the old trail is
 *               still a road, so the colony walks to nothing.
 *   3 Fast    - evaporation fast. Run it: no trail survives to be followed.
 *   4 Three   - medium again. Move the food three times and keep the colony fed.
 *
 * Canvas: the floor is a living field - seventy-two ants, a pheromone grid and
 * an eraser running over all of it at once, so the scene is motion. Labels are
 * chips only; the numbers live in bars, pips and the log.
 *
 * CONTINUOUS is true: the colony is the model. Ants forage, follow and lay for
 * as long as the learner leaves the scene open, and the result of a run is a
 * state (which way the colony is on), not an ending.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawClockIcon } from '../shared/StoryKit.js';
import {
  FLOOR, NEST, GAPS, RUN_S, TIME_X, P_MAX, EVAP_WORD, FOOD_WORD,
  Colony, trailCol, drawRoom, drawFloor, drawStep, drawWayTag, drawNest,
  drawFood, drawGone, drawColony, drawRoute, drawBar, drawPips, panelTop, readRow, logRow,
} from './AntTrailKit.js';

const S_LENS = 0, S_TWO = 1, S_SLOW = 2, S_FAST = 3, S_THREE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_SLOW, dwellMs: null }],
  [{ idx: S_FAST, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
];

/** What each beat sets up before the learner touches anything. */
const BEAT_EVAP = { [S_LENS]: 'medium', [S_TWO]: 'medium', [S_SLOW]: 'slow', [S_FAST]: 'fast', [S_THREE]: 'medium' };
const BEAT_TITLE = {
  [S_LENS]: 'the ant trail', [S_TWO]: 'one food, two ways', [S_SLOW]: 'evaporation slow',
  [S_FAST]: 'evaporation fast', [S_THREE]: 'three moves of the food',
};
const BEAT_HINT = { [S_TWO]: 'run the colony', [S_SLOW]: 'run it', [S_FAST]: 'run it', [S_THREE]: 'move the food' };
/** The two ways are drawn under the floor on the beats that are about the ways. */
const SHOW_ROUTES = { [S_TWO]: true, [S_FAST]: true };
const VERDICT = [
  { text: 'the short way wins', bg: 'good' },
  { text: 'walking to nothing', bg: 'warning' },
  { text: 'no trail forms', bg: 'warning' },
  { text: 'fed through three moves', bg: 'good' },
];

const CARD = { x: 434, y: 84, w: 230, h: 226 };
const LOG = { x: 434, y: 318, w: 230, h: 128 };
const CX = FLOOR.x + FLOOR.w / 2;

/** How much trail is on bare floor at one spot: the strongest cell near it. */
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

export class AntTrailScene extends StoryScene {
  static CONTINUOUS = true;     // the colony never stops foraging; a run ends, the ants do not
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A colony of seventy-two ants on a floor with a raised tile step and two ways over it: a short way on the ' +
    'left and a long way on the right. Each ant carrying food back to the nest lays a drop of pheromone on ' +
    'every cell it crosses, and each ant out looking turns toward the strongest of the three smells ahead of ' +
    'it. Every drop evaporates at the same rate everywhere. Run at medium evaporation and the colony ends up ' +
    'on the short way by itself. With slow evaporation, move the food and the old trail keeps the ants walking ' +
    'to the spot where the food used to be. With fast evaporation no trail survives long enough to be followed.';

  static CONTROLS = [
    { type: 'select', id: 'evap', label: 'Evaporation:', options: [
      { value: 'slow', label: 'slow' }, { value: 'medium', label: 'medium' }, { value: 'fast', label: 'fast' },
    ] },
    { type: 'select', id: 'food', label: 'Food:', options: [
      { value: 'near', label: 'one, near' }, { value: 'far', label: 'one, far' }, { value: 'two', label: 'two sources' },
    ] },
    { type: 'select', id: 'step', label: 'Tile step:', options: [
      { value: 'step', label: 'two ways over' }, { value: 'open', label: 'no step' },
    ] },
    { type: 'button', id: 'run', label: 'Run the colony' },
    { type: 'button', id: 'move', label: 'Move the food' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Colony({ seed: 7, evapKey: 'medium' });
    this._foodOpt = 'near';
    this._stepOpt = 'step';
    this._moves = 0;
    this._gone = null;
    this._going = false;
    this._runT = 0;
    this._verdict = -1;
    this._verdictAge = -1;
  }

  // -- the Lens -----------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: `the clock runs ${TIME_X}x faster than life` },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = trailCol(c); g.fill();
        g.beginPath(); g.arc(x - 2, y - 2, 4, 0, Math.PI * 2); g.fillStyle = c.bgDeep; g.fill();
      }, text: 'the trail is a colour', sub: 'the molecule has no colour in life' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fillStyle = c.labelMuted; g.fill();
        g.beginPath(); g.arc(x, y, 3.5, 0, Math.PI * 2); g.fillStyle = c.bgDeep; g.fill();
      }, text: 'a faint trail is not smelled', sub: 'a quarter strength, and an ant walks past it' },
    ];
  }

  // -- setup ---------------------------------------------------------------------

  enter(stage) {
    this._app.evapKey = BEAT_EVAP[stage] ?? 'medium';
    this._app.obstacles = this._stepOpt;
    this._app.setFood(this._foodOpt === 'far' ? 1 : 0, this._foodOpt === 'two');
    this._app.reset();
    // the learner drives the first three beats: the colony waits at the nest
    // until Run. The last beat starts going, because its order is to move food.
    this._app.paused = stage !== S_THREE;
    this._going = stage === S_THREE;
    this._runT = 0;
    this._moves = 0;
    this._gone = null;
    this._verdict = -1;
    this._verdictAge = -1;
  }

  // -- controls ------------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS; }
  getControlValue(id) {
    if (id === 'evap') return this._app.evapKey;
    if (id === 'food') return this._foodOpt;
    if (id === 'step') return this._stepOpt;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'evap') this._app.evapKey = value;
    else if (id === 'food') {
      this._foodOpt = value;
      this._app.setFood(value === 'far' ? 1 : 0, value === 'two');
      this._resetRun(true);
    } else if (id === 'step') { this._stepOpt = value; this._app.obstacles = value; this._resetRun(true); }
    else if (id === 'run') this._resetRun(true);
    else if (id === 'move') this._moveFood();
    this.requestUiUpdate?.();
  }

  /** A new run on the same seed, so only the dial differs between two runs. */
  _resetRun(clearField) {
    if (clearField) this._app.reset();
    this._app.paused = false;
    this._going = true;
    this._runT = 0;
    this._moves = 0;
    this._gone = null;
    this._verdict = -1;
    this._verdictAge = -1;
  }

  _moveFood() {
    const from = this._app.primary;
    this._gone = { x: from.x, y: from.y };
    this._app.setFood(this._app.spot + 1, this._app.two);
    this._moves++;
    this._runT = 0;
    if (this.stage !== S_THREE) { this._verdict = -1; this._verdictAge = -1; }
  }

  // -- the run -------------------------------------------------------------------

  update(d) {
    this._app.step(d);
    if (this._going) this._runT += d;
    if (this._verdict >= 0) { this._verdictAge += d; return; }
    const col = this._app;
    if (this.stage === S_TWO && col.delivered > 10 && col.trailShort > 0.45 && col.trailShort > 1.35 * col.trailLong) {
      this._verdict = 0;
    } else if (this.stage === S_SLOW && this._gone && this._runT > 3.5 && trailAt(col, this._gone.x, this._gone.y) > 0.25) {
      this._verdict = 1;
    } else if (this.stage === S_FAST && this._runT > 8 && col.trailShort < 0.08) {
      this._verdict = 2;
    } else if (this.stage === S_THREE && this._moves >= 3 && col.atFood > 0) {
      this._verdict = 3;
    } else return;
    this._verdictAge = 0;
    if (this._verdict === 3) this.celebrate(CX, 190, 34);
    else this.celebrate(col.primary.x, col.primary.y - 22, 26);
  }

  // -- draw ----------------------------------------------------------------------

  draw(ctx, c, t) {
    const col = this._app;
    const b = this.stage;
    drawRoom(ctx, c);
    drawFloor(ctx, c);
    if (SHOW_ROUTES[b] && col.obstacles === 'step') {
      drawRoute(ctx, c, col.routes.short, c.good, { t, alpha: 0.22, wide: true });
      drawRoute(ctx, c, col.routes.long, c.warning, { t, alpha: 0.22, wide: true });
    }
    col.drawField(ctx, c);
    drawStep(ctx, c, col.obstacles);
    if (col.obstacles === 'step') {
      drawWayTag(ctx, c, GAPS[0], 'the short way', c.good);
      drawWayTag(ctx, c, GAPS[1], 'the long way', c.warning);
    }
    drawNest(ctx, c);
    pill(ctx, c, 'nest', NEST.x, NEST.y - 58, { bg: c.labelMuted, size: 14 });
    col.sources.forEach((s, i) => {
      drawFood(ctx, c, s.x, s.y, t, i);
      pill(ctx, c, i === 0 ? 'food' : 'food 2', s.x, s.y - 42, { bg: c.broth, size: 14 });
    });
    if (this._gone) {
      drawGone(ctx, c, this._gone.x, this._gone.y);
      pill(ctx, c, 'food was here', this._gone.x, this._gone.y + 50, { bg: c.warning, size: 14 });
    }
    drawColony(ctx, c, col);

    this._drawCard(ctx, c);
    this._drawLog(ctx, c);
    this._drawTop(ctx, c, t);
    if (b === S_LENS) return;                    // the Lens card covers the room

    if (this._verdict < 0) {
      const msg = b === S_SLOW && this._going && !this._gone ? 'move the food' : BEAT_HINT[b];
      if (msg) pill(ctx, c, msg, W - 20, 34, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const p = popAt(this._verdictAge, 0);
    if (p) pill(ctx, c, VERDICT[this._verdict].text, W - 20, 34, { bg: c[VERDICT[this._verdict].bg], size: 15, align: 'right', ...p });
  }

  _drawTop(ctx, c) {
    pill(ctx, c, BEAT_TITLE[this.stage] ?? '', 36, 34, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'run', 36, 66, { bg: c.labelMuted, size: 14, align: 'left' });
    drawBar(ctx, c, 74, 59, 150, 14, this._runT / RUN_S, c.accent);
    pill(ctx, c, `${TIME_X}x faster than life`, W - 20, 66, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  _drawCard(ctx, c) {
    const col = this._app;
    const routes = col.routes;
    const top = panelTop(ctx, c, CARD, 'the colony', c.s5);
    pill(ctx, c, 'at the food', CARD.x + 11, top, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    drawPips(ctx, c, CARD.x + 126, top, 6, Math.min(6, Math.round(col.atFood / 2)), c.broth);
    pill(ctx, c, 'trail', CARD.x + 11, top + 28, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    readRow(ctx, c, CARD.x + 11, top + 56, CARD.w - 22, 'short', col.trailShort, trailCol(c));
    readRow(ctx, c, CARD.x + 11, top + 82, CARD.w - 22, 'long', col.trailLong, c.s2);
    pill(ctx, c, 'path', CARD.x + 11, top + 112, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    const longest = Math.max(routes.shortLen, routes.longLen);
    readRow(ctx, c, CARD.x + 11, top + 140, CARD.w - 22, 'short', routes.shortLen / longest, c.good);
    readRow(ctx, c, CARD.x + 11, top + 166, CARD.w - 22, 'long', routes.longLen / longest, c.warning);
  }

  _drawLog(ctx, c) {
    const col = this._app;
    panelTop(ctx, c, LOG, 'your run', c.s5);
    logRow(ctx, c, LOG.x + 11, LOG.y + 50, LOG.w - 22, 'evaporation', EVAP_WORD[col.evapKey], c.s1);
    logRow(ctx, c, LOG.x + 11, LOG.y + 78, LOG.w - 22, 'food', FOOD_WORD[this._foodOpt], c.s1);
    const ml = pill(ctx, c, 'moved', LOG.x + 11, LOG.y + 106, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    drawPips(ctx, c, LOG.x + 11 + ml.w + 16, LOG.y + 106, 3, this._moves, c.s2);
  }
}
