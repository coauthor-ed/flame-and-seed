/**
 * AntTrailScene-labelled - blk-l07-04-01-s03 (explain). Walks the s02 result
 * one paragraph at a time: a magnifier on the ant that lays the drop, both ways
 * measured against each other, evaporation shown as the eraser it is, the
 * shortest path drawing itself, and then the same molecule at work between
 * bodies in moths and bees.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 The drop - a magnifier rides a loaded ant; the card names its three rules.
 *   1 Both ways- the two ways drawn and measured: path length, drops per minute,
 *               how the ants carrying food are split between them, and a chip
 *               saying no ant compared them.
 *   2 The eraser- the floor dims and three laid drops run out of time at slow,
 *               medium and fast evaporation. The dial is live behind them.
 *   3 Draws itself - the whole run, and the chip the paragraph is built on.
 *   4 Bodies    - ant, moth and bee, each a molecule and a receptor.
 *
 * Canvas: the same living floor as the observe scene, because every paragraph
 * is about that floor doing something. The one live control is the evaporation
 * dial, so the learner can vary the key moment on any beat.
 *
 * CONTINUOUS is true: the colony forages for as long as the scene is open.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt } from '../shared/StoryKit.js';
import {
  FLOOR, NEST, GAPS, FADE_T, TIME_X, EVAP, EVAP_WORD,
  Colony, trailCol, drawRoom, drawFloor, drawStep, drawWayTag, drawNest, drawFood,
  drawColony, drawRoute, drawMagnifier, drawDrop, drawFader, drawAnt,
  drawSignalCard, drawPips, panelTop, readRow,
} from './AntTrailKit.js';

const S_DROP = 0, S_WAYS = 1, S_ERASER = 2, S_DRAWS = 3, S_BODIES = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_DROP, dwellMs: null }],
  [{ idx: S_WAYS, dwellMs: null }],
  [{ idx: S_ERASER, dwellMs: null }],
  [{ idx: S_DRAWS, dwellMs: null }],
  [{ idx: S_BODIES, dwellMs: null }],
];

/** What each beat starts the colony at. */
const BEAT_EVAP = { [S_DROP]: 'medium', [S_WAYS]: 'medium', [S_ERASER]: 'medium', [S_DRAWS]: 'medium', [S_BODIES]: 'medium' };
const BEAT_TITLE = {
  [S_DROP]: 'the drop on the ground', [S_WAYS]: 'two ways, one comparison never made',
  [S_ERASER]: 'evaporation is the eraser', [S_DRAWS]: 'the whole run, one way',
  [S_BODIES]: 'molecule meets receptor',
};
/** The one chip each paragraph is built on. */
const BEAT_CHIP = {
  [S_WAYS]: { text: 'no ant compared the two', bg: 's5' },
  [S_DRAWS]: { text: 'the shortest path draws itself', bg: 'good' },
  [S_BODIES]: { text: 'between bodies, not cells', bg: 's5' },
};
const RULES = [
  { text: 'finds food', mark: 'takes it' },
  { text: 'walks home', mark: 'lays it' },
  { text: 'follows a smell', mark: 'turns' },
];
const FADERS = [
  { key: 'slow', word: 'slow' }, { key: 'medium', word: 'medium' }, { key: 'fast', word: 'fast' },
];
const SIGNALS = [
  { kind: 'ant', title: 'ants', chip: 'on the ground', col: 's5' },
  { kind: 'moth', title: 'moths', chip: 'across kilometres', col: 's4' },
  { kind: 'bee', title: 'bees', chip: 'the same spot', col: 's2' },
];

const WARM_S = 5;                     // the colony has been out a little already
const CARD = { x: 434, y: 110, w: 230, h: 240 };
/** The two-ways card carries a third pair of rows, so it is drawn taller. */
const CARD_WAYS = { x: 434, y: 110, w: 230, h: 336 };
const CARDS3 = { y: 120, w: 200, h: 300 };

export class AntTrailSceneLabelled extends StoryScene {
  static CONTINUOUS = true;     // the colony is the model and never stops foraging
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'The ant colony again, one paragraph at a time. A magnifier rides an ant carrying food home and the card ' +
    'names its three rules: it finds food, it walks it home laying a drop on every cell, and an ant out looking ' +
    'turns toward the strongest of the three smells ahead of it. Both ways over the tile step are then drawn and ' +
    'measured against each other: the short way is less than half the walk, and it carries a far stronger trail, ' +
    'and a third pair of bars shows how the ants carrying food are split between the two ways. No ant ever compared ' +
    'the two. Evaporation is then shown as an eraser, with a laid drop running out at ' +
    'slow, medium and fast rates at once. The whole run ends with the colony on the short way. The last beat shows ' +
    'an ant, a moth and a bee, each leaving a molecule that a receptor reads.';

  static CONTROLS = [
    { type: 'select', id: 'evap', label: 'Evaporation:', options: [
      { value: 'slow', label: 'slow' }, { value: 'medium', label: 'medium' }, { value: 'fast', label: 'fast' },
    ] },
    { type: 'button', id: 'run', label: 'Run the colony again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Colony({ seed: 7, evapKey: 'medium' });
    this._verdictAge = -1;
    this._shown = -1;
  }

  enter(stage) {
    this._app.evapKey = BEAT_EVAP[stage] ?? 'medium';
    this._app.setFood(0, false);
    this._app.reset();
    this._app.paused = false;
    this._verdictAge = -1;
    this._warm(WARM_S);
  }

  /** Fast-forward the model, so a beat reached directly already has a story. */
  _warm(seconds) {
    const d = 1 / 30;
    for (let i = 0; i < Math.round(seconds / d); i++) this._app.step(d);
  }

  isControlHidden() { return this.stage === S_BODIES; }
  getControlValue(id) { return id === 'evap' ? this._app.evapKey : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'evap') { this._app.evapKey = value; this._shown = -1; }
    else if (id === 'run') { this._app.reset(); this._app.paused = false; this._verdictAge = -1; this._shown = -1; }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._app.step(d);
    if (this._verdictAge >= 0) { this._verdictAge += d; return; }
    const col = this._app;
    if (this.stage === S_DRAWS && col.delivered > 10 && col.trailShort > 0.45 && col.trailShort > 1.35 * col.trailLong) {
      this._verdictAge = 0;
      this.celebrate(FLOOR.x + FLOOR.w / 2, 190, 34);
    }
  }

  draw(ctx, c, t) {
    const b = this.stage;
    drawRoom(ctx, c);
    pill(ctx, c, BEAT_TITLE[b] ?? '', 36, 34, { bg: c.s5, size: 15, align: 'left' });
    if (b === S_ERASER) {
      pill(ctx, c, 'the colony behind: ' + EVAP_WORD[this._app.evapKey], W - 20, 34,
        { bg: c.accent, size: 15, align: 'right' });
    }
    const chip = BEAT_CHIP[b];
    if (chip) {
      if (b === S_DRAWS && this._verdictAge < 0) {
        pill(ctx, c, 'watch the colony choose', W - 20, 34, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
      } else {
        const p = b === S_DRAWS ? popAt(this._verdictAge, 0) : popAt(this.age, 0.4);
        if (p) pill(ctx, c, chip.text, W - 20, 34, { bg: c[chip.bg], size: 15, align: 'right', ...p });
      }
    }
    if (b === S_BODIES) { this._drawBodies(ctx, c, t); return; }

    const dim = b === S_ERASER;
    ctx.save();
    if (dim) ctx.globalAlpha = 0.42;
    this._drawFloor(ctx, c, t, b);
    ctx.restore();
    if (b === S_DROP) this._drawDropBeat(ctx, c, t);
    else if (b === S_ERASER) this._drawEraserBeat(ctx, c);
    else this._drawWaysBeat(ctx, c);
  }

  _drawFloor(ctx, c, t, b) {
    const col = this._app;
    drawFloor(ctx, c);
    if (b === S_WAYS || b === S_DRAWS) {
      drawRoute(ctx, c, col.routes.short, c.good, { t, alpha: 0.35, wide: true });
      drawRoute(ctx, c, col.routes.long, c.warning, { t, alpha: 0.35, wide: true });
    }
    col.drawField(ctx, c);
    drawStep(ctx, c, col.obstacles);
    drawWayTag(ctx, c, GAPS[0], 'the short way', c.good);
    drawWayTag(ctx, c, GAPS[1], 'the long way', c.warning);
    drawNest(ctx, c);
    pill(ctx, c, 'nest', NEST.x, NEST.y - 58, { bg: c.labelMuted, size: 14 });
    drawFood(ctx, c, col.primary.x, col.primary.y, t, 0);
    pill(ctx, c, 'food', col.primary.x, col.primary.y - 42, { bg: c.broth, size: 14 });
    drawColony(ctx, c, col);
    pill(ctx, c, `${TIME_X}x faster than life`, W - 20, 66, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  /** b0: a magnifier rides whichever loaded ant is clearest, on its way home. */
  _drawDropBeat(ctx, c, t) {
    const an = this._app.pickCarrier();
    if (an) {
      drawMagnifier(ctx, c, an.x, an.y, 22, c.s5, t);
      drawAnt(ctx, c, an.x, an.y, an.a, { s: 2.1, carry: an.carry });
      drawDrop(ctx, c, an.x + Math.cos(an.a) * 30, an.y + Math.sin(an.a) * 30, 7, 1);
    }
    panelTop(ctx, c, CARD, 'one ant', c.s5);
    drawAnt(ctx, c, CARD.x + CARD.w / 2 - 36, CARD.y + 106, 0.4, { s: 3.6 });
    for (let i = 0; i < 5; i++) {
      const u = i / 4;
      drawDrop(ctx, c, CARD.x + CARD.w / 2 + 18 + u * 40, CARD.y + 122 - u * 28, 6.5 - u * 1.5, 0.3 + 0.7 * (1 - u));
    }
    drawDrop(ctx, c, CARD.x + CARD.w / 2 + 6, CARD.y + 110, 7.5, 1);
    RULES.forEach((r, i) => {
      const y = CARD.y + 172 + i * 28;
      pill(ctx, c, r.text, CARD.x + 11, y, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
      pill(ctx, c, r.mark, CARD.x + CARD.w - 11, y, { bg: c.s5, size: 14, align: 'right' });
    });
  }

  /** b1 and b3: the two ways, measured. */
  _drawWaysBeat(ctx, c) {
    const col = this._app;
    const card = CARD_WAYS;
    panelTop(ctx, c, card, 'the two ways', c.s5);
    const top = card.y + 40;
    const x = card.x + 11;
    const w = card.w - 22;
    pill(ctx, c, 'walk', x, top, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    const longest = Math.max(col.routes.shortLen, col.routes.longLen);
    readRow(ctx, c, x, top + 28, w, 'short', col.routes.shortLen / longest, c.good);
    readRow(ctx, c, x, top + 56, w, 'long', col.routes.longLen / longest, c.warning);
    pill(ctx, c, 'trail now', x, top + 92, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    readRow(ctx, c, x, top + 120, w, 'short', col.trailShort, trailCol(c));
    readRow(ctx, c, x, top + 148, w, 'long', col.trailLong, c.s2);
    // The colony itself, not a proxy for it: how the ants carrying food are
    // split between the two ways at this moment.
    pill(ctx, c, 'carrying home', x, top + 180, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    const held = col.onShort + col.onLong;
    readRow(ctx, c, x, top + 208, w, 'short', held ? col.onShort / held : 0, c.good);
    readRow(ctx, c, x, top + 236, w, 'long', held ? col.onLong / held : 0, c.s2);
    pill(ctx, c, 'at the food', x, top + 272, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
    drawPips(ctx, c, x + 110, top + 272, 6, Math.min(6, Math.round(col.atFood / 2)), c.broth);
  }

  /** b2: the same drop, running out of time at three rates at once. */
  _drawEraserBeat(ctx, c) {
    panelTop(ctx, c, CARD, 'the eraser', c.s5);
    FADERS.forEach((f, i) => {
      const y = CARD.y + 76 + i * 52;
      pill(ctx, c, f.word, CARD.x + 11, y, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
      drawFader(ctx, c, CARD.x + 66, y, CARD.w - 88, EVAP[f.key], trailCol(c));
    });
    pill(ctx, c, 'laid', CARD.x + 62, CARD.y + 38, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, `${FADE_T} s of ant time`, CARD.x + CARD.w / 2, CARD.y + CARD.h - 22, { bg: c.labelMuted, size: 14 });
  }

  /** b4: the same molecule between bodies. */
  _drawBodies(ctx, c, t) {
    SIGNALS.forEach((s, i) => {
      drawSignalCard(ctx, c, { x: 20 + i * 220, y: CARDS3.y, w: CARDS3.w, h: CARDS3.h },
        { title: s.title, kind: s.kind, chip: s.chip, col: c[s.col], t });
    });
    pill(ctx, c, 'all three: one molecule, one receptor', W / 2, CARDS3.y + CARDS3.h + 30,
      { bg: c.labelMuted, size: 15, scale: 1 + 0.02 * Math.sin(t * 2) });
  }
}
