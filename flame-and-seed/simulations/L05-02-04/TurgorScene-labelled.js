/**
 * TurgorScene-labelled - blk-l05-02-04-s04 (explain). One beat per paragraph
 * of the slide: water crossing the skin, the blood cell with no fence, the
 * plasmolysis in salt water, the pumps that decide which way the water goes,
 * and turgor itself. Every beat has one control that replays or varies the
 * moment the paragraph names, so the beat is a working model and not a
 * slideshow.
 *
 * Beats (splitSteps counts 5):
 *   0 Channels - the same three water molecules twice: through the plain
 *                bilayer, and through one water channel, with an ion that fits
 *                the channel going nowhere.
 *   1 No fence - the blood cell again, swelling in pure water until it tears.
 *   2 Plasmolysis - the plant cell in strong salt water, the skin pulling off
 *                the fence and the inside going slack.
 *   3 Pumps    - a cell in slightly salty water, and the dial: the pumps keep
 *                the inside salty and the water comes in; the pumps rest and
 *                the water goes out, and the leaf answers.
 *   4 Turgor   - firm against the fence, and the same cell through the whole
 *                cycle: drink, go limp, drink again.
 *
 * Canvas: the skin seen edge on, a swelling skin, a limp one and a seedling
 * that rises and falls are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, leader } from '../shared/StoryKit.js';
import {
  Cell, Crossing, SOLUTE, FLAT, SALT, MILD, drawDish, drawCell, drawSeedling, drawPanel,
  drawRow, drawReading, drawBar, drawBand, drawPump, popScale,
} from './TurgorKit.js';

const S_CHANNELS = 0, S_NOFENCE = 1, S_PLASM = 2, S_PUMPS = 3, S_TURGOR = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_CHANNELS, dwellMs: null }],
  [{ idx: S_NOFENCE, dwellMs: null }],
  [{ idx: S_PLASM, dwellMs: null }],
  [{ idx: S_PUMPS, dwellMs: null }],
  [{ idx: S_TURGOR, dwellMs: null }],
];

// Beat 0: the skin seen edge on, twice.
const PATCH_A = { x: 24, y: 92, w: 314, h: 336 };
const PATCH_B = { x: 342, y: 92, w: 314, h: 336 };
// Beats 1-4: the dish layout.
const DISH = { x: 24, y: 92, w: 344, h: 366 };
const AT = { x: 196, y: 264, r: 86 };
const CARD = { x: 384, y: 100, w: 278, h: 192 };
const LEAF = { x: 384, y: 304, w: 278, h: 148 };
const SHELF = 470;
const CYCLE_T = 8.2;

export class TurgorSceneLabelled extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The second pass at osmosis, one beat at a time. Three water molecules cross the plain bilayer in 6 seconds; ' +
    'through a single water channel the same three take 1.5 seconds, and an ion that is too big for the tube goes ' +
    'nowhere. A blood cell has no fence, so in pure water it swells and bursts. In strong salt water the plant ' +
    "cell's skin pulls away from the cellulose fence and the inside collapses into a shrivelled bag. The pumps set " +
    'how salty the inside is: with them working the water comes in and the leaf stands up, with them resting the ' +
    'water goes out and the leaf goes limp. Firm against the fence is turgor.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Do it again' },
    { type: 'button', id: 'on', label: 'Pumps: working', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'off', label: 'Pumps: resting', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._cross = [new Crossing({ n: 3, speed: 0.5 }), new Crossing({ n: 3, speed: 0.5, channels: true })];
    this._cell = new Cell({ kind: 'plant' });
    this._wasDone = false;
    this._cycling = false;
    this._ct = 0;
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    this._wasDone = false;
    this._cycling = false;
    this._ct = 0;
    // rate is stated on every branch, not just the pumps one: Cell.reset only
    // overwrites the keys it is handed, so a beat reached after the pumps beat
    // inherited its doubled rate and timed the turgor run off a compressed
    // clock.
    if (stage === S_CHANNELS) {
      this._cross[0].reset();
      this._cross[1].reset();
      this._cell.reset({ kind: 'plant', channels: true, bath: 0, rate: 1 });
      this.requestUiUpdate?.();
      return;
    }
    if (stage === S_NOFENCE) {
      this._cell.reset({ kind: 'blood', channels: true, bath: 0, rate: 1 });
    } else if (stage === S_PLASM) {
      this._cell.reset({ kind: 'plant', channels: true, bath: SALT, rate: 1 });
    } else if (stage === S_PUMPS) {
      this._cell.reset({ kind: 'plant', channels: true, bath: MILD, rate: 2, solute: this._pumpTarget() });
    } else {
      this._cell.reset({ kind: 'plant', channels: true, bath: 0, rate: 1 });
    }
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'run') return this.stage === S_PUMPS;
    if (id === 'on' || id === 'off') return this.stage !== S_PUMPS;
    return true;
  }
  isControlDisabled() { return this._moving(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') this._run();
    else if (id === 'on' || id === 'off') {
      this.mode = id;
      this._cell.reset({ kind: 'plant', channels: true, bath: MILD, rate: 2, solute: this._pumpTarget() });
      this._cell.go();
    }
    this.requestUiUpdate?.();
  }

  /** The inside's saltiness the pumps hold: full, or nearly nothing. */
  _pumpTarget() { return this.mode === 'on' ? SOLUTE : FLAT; }

  _run() {
    if (this.stage === S_CHANNELS) { this._cross[0].go(); this._cross[1].go(); return; }
    if (this.stage === S_TURGOR) {
      this._cell.reset({ kind: 'plant', channels: true, bath: 0 });
      this._cycling = true;
      this._ct = 0;
      this._cell.go();
      return;
    }
    this._cell.reset();
    this._cell.go();
  }

  // -- Frame ----------------------------------------------------------------------

  _moving() {
    if (this.stage === S_CHANNELS) return this._cross.some((k) => k.busy);
    return this._cycling || this._cell.busy;
  }

  update(d) {
    if (this.stage === S_CHANNELS) {
      for (const k of this._cross) k.step(d);
      if (this._cross.every((k) => k.done) && !this._wasDone) {
        this._wasDone = true;
        this.celebrate(340, 240, 26);
        this.requestUiUpdate?.();
      }
      return;
    }
    if (this.stage === S_TURGOR && this._cycling) this._stepCycle(d);
    const was = this._wasDone;
    this._cell.step(d);
    if (!was && this._cell.done && !this._cycling) {
      this._wasDone = true;
      if (this._cell.burst || this._cell.firm) this.celebrate(AT.x, AT.y - 20, 26);
      this.requestUiUpdate?.();
    }
  }

  /** Beat 4: drink, go limp, drink again - one scripted cycle, with an end. */
  _stepCycle(d) {
    this._ct += d;
    const k = this._cell;
    if (this._ct >= 1.4 && k.bath !== SALT) k.bath = SALT;
    if (this._ct >= 4.6 && k.bath === SALT) { k.bath = 0; k.keepGoing(); }
    if (this._ct >= CYCLE_T) { this._cycling = false; this._ct = 0; }
  }

  busy() { return this._moving(); }

  // -- Draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_CHANNELS) this._drawChannels(ctx, c, t);
    else this._drawDish(ctx, c, t);
  }

  // Beat 0: the same skin twice, with a real clock on each.
  _drawChannels(ctx, c, t) {
    drawShelf(ctx, c, 14, 666, 440);
    // The two gauges are this model's own seconds, not a measurement: say so on
    // the plate, the way TurgorScene's Lens says what its numbers are.
    pill(ctx, c, 'the seconds are the model\'s', 340, 30, { bg: c.labelMuted, size: 14 });
    const cards = [
      { box: PATCH_A, x: PATCH_A.x + 157, title: 'through the bilayer', cross: this._cross[0], col: c.s5, ion: null },
      { box: PATCH_B, x: PATCH_B.x + 157, title: 'through a channel', cross: this._cross[1], col: c.s7, ion: 1 },
    ];
    for (const card of cards) {
      const b = card.box;
      drawPanel(ctx, c, b, card.title, card.col);
      pill(ctx, c, card.ion != null ? 'a water molecule fits' : 'squeezed between the lipids', card.x, 140,
        { bg: card.ion != null ? c.s7 : c.labelMuted, size: 14 });
      drawBand(ctx, c, { x: b.x + 18, y: 162, w: b.w - 36, h: 192 }, {
        channelled: card.ion != null, cross: card.cross, t, ion: card.ion,
      });
      pill(ctx, c, 'the bath', b.x + 30, 196, { bg: c.s1, size: 14, align: 'left' });
      pill(ctx, c, 'the cell', b.x + 30, 316, { bg: c.s5, size: 14, align: 'left' });
      const txt = card.cross.done ? `${card.cross.doneT.toFixed(1)} s` : (card.cross.busy ? 'going' : 'not yet');
      drawReading(ctx, c, b.x + 34, 366, b.w - 68, 44, txt, card.cross.done ? card.col : c.labelMuted, { size: 24 });
    }
    const both = this._cross.every((k) => k.done);
    if (both) {
      const since = this._cross[1].t - this._cross[1].doneT;
      const q = since < 0.5 ? popScale(since) : null;
      pill(ctx, c, 'the channel is the short way', 340, 480, { bg: c.good, size: 15, ...(q ?? {}) });
    } else if (this._moving()) pill(ctx, c, 'water crossing', 340, 480, { bg: c.accent, size: 15 });
    else pill(ctx, c, 'send the water again', 340, 480, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // Beats 1-4: the dish, the record, and (beats 3 and 4) the seedling.
  _drawDish(ctx, c, t) {
    const k = this._cell;
    drawShelf(ctx, c, 14, 666, SHELF);
    drawDish(ctx, c, DISH, { salt: Math.min(k.bath, SALT), surface: 46, t });
    drawCell(ctx, c, { cx: AT.x, cy: AT.y, r: AT.r, cell: k, t });
    if (this.stage === S_PUMPS) {
      drawPump(ctx, c, AT.x + 44, AT.y - AT.r * k.V * 0.94 + 2, 14, this.mode === 'on', t);
    }
    if (k.detached) {
      leader(ctx, 158, 392, 106, 286, c.warning);
      pill(ctx, c, 'the gap', 196, 402, { bg: c.warning, size: 14 });
    }
    if (k.fence && this.stage !== S_PUMPS) pill(ctx, c, 'cellulose fence', 196, 432, { bg: c.mold, size: 14 });
    if (this.stage === S_PUMPS) this._drawPumps(ctx, c, t);
    else this._drawCard(ctx, c);
    this._drawLeaf(ctx, c, t);
    this._drawTop(ctx, c, t);
    this._drawBottom(ctx, c, t, k);
  }

  _drawCard(ctx, c) {
    const k = this._cell;
    drawPanel(ctx, c, CARD, 'the cell', c.accent);
    drawRow(ctx, c, CARD, 162, 'water', k.shownW, k.shownW === '0%' ? c.labelMuted : c.s1);
    drawRow(ctx, c, CARD, 202, 'pressure', `${k.shownP} atm`, k.P > 0.05 ? c.good : c.labelMuted);
    drawRow(ctx, c, CARD, 242, 'shape', k.shownS, k.burst ? c.bad : (k.detached ? c.warning : c.good));
  }

  _drawPumps(ctx, c, t) {
    const k = this._cell;
    drawPanel(ctx, c, CARD, 'the pumps', c.s5);
    drawPump(ctx, c, 523, 172, 30, this.mode === 'on', t);
    pill(ctx, c, this.mode === 'on' ? 'pumps: working' : 'pumps: resting', 523, 232,
      { bg: this.mode === 'on' ? c.s5 : c.labelMuted, size: 15 });
    drawBar(ctx, c, 400, 248, 246, 14, k.solute / SOLUTE, c.s2);
    pill(ctx, c, 'set yesterday', 400, 276, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, `salt ${k.solute.toFixed(1)}`, 646, 276, { bg: c.s2, size: 14, align: 'right' });
  }

  _drawLeaf(ctx, c, t) {
    const k = this._cell;
    drawPanel(ctx, c, LEAF, 'the leaf', c.mold);
    const firm = k.kind === 'blood' ? 0 : Math.max(0, Math.min(1, (k.V - 0.8) / 0.45));
    drawSeedling(ctx, c, 500, 440, firm, t);
    const say = k.kind === 'blood' ? 'no leaf here'
      : firm > 0.8 ? 'standing' : firm > 0.4 ? 'partly up' : 'limp';
    pill(ctx, c, say, LEAF.x + LEAF.w - 16, LEAF.y + 20,
      { bg: firm > 0.8 ? c.good : c.warning, size: 14, align: 'right' });
  }

  _drawTop(ctx, c, t) {
    if (this.stage === S_CHANNELS) return;
    const k = this._cell;
    const bath = this.stage === S_PLASM ? 'strong salt water' : this.stage === S_PUMPS ? 'slightly salty' : 'pure water';
    pill(ctx, c, k.kind === 'plant' ? 'plant cell' : 'blood cell', 24, 30,
      { bg: k.kind === 'plant' ? c.s3 : c.meat, size: 15, align: 'left' });
    pill(ctx, c, this.stage === S_TURGOR ? 'turgor' : 'channels on', 340, 30,
      { bg: this.stage === S_TURGOR ? c.good : c.s7, size: 14 });
    pill(ctx, c, bath, 656, 30, { bg: this.stage === S_PLASM ? c.s2 : c.s1, size: 15, align: 'right' });
  }

  _drawBottom(ctx, c, t, k) {
    if (this.stage === S_CHANNELS) return;
    if (this.stage === S_PUMPS) {
      if (!this._cell.done) {
        pill(ctx, c, this._cell.busy ? 'running' : 'turn the dial', 196, 496,
          { bg: c.accent, size: 15, scale: this._cell.busy ? 1 : 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      const say = this.mode === 'on' ? 'water came in' : 'water went out';
      pill(ctx, c, say, 196, 496, { bg: this.mode === 'on' ? c.good : c.warning, size: 15 });
      return;
    }
    if (this._cycling) {
      const say = this._ct < 1.4 ? 'water coming in' : this._ct < 4.6 ? 'water leaving' : 'water coming in';
      pill(ctx, c, say, 196, 496, { bg: c.accent, size: 15 });
      return;
    }
    if (k.done) {
      const since = k.t - k.finished;
      const q = since < 0.5 ? popScale(since) : null;
      const say = k.burst ? 'no fence: bursts' : k.detached ? 'skin off the fence' : 'firm: turgor';
      const col = k.burst ? c.bad : k.detached ? c.warning : c.good;
      pill(ctx, c, say, 196, 496, { bg: col, size: 15, ...(q ?? {}) });
      if (this.stage === S_TURGOR) {
        pill(ctx, c, 'lose the water: limp', 470, 496, { bg: c.warning, size: 14 });
      }
      return;
    }
    const hint = this.stage === S_NOFENCE ? 'burst another one'
      : this.stage === S_PLASM ? 'take more water away' : 'run the cycle';
    pill(ctx, c, hint, 196, 496, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
