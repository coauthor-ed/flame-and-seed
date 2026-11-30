/**
 * AntTrailScene-no-fade-labelled - blk-l07-04-04-s04 (explain). Every signal in
 * this Book was paired with an eraser, and the eraser runs at the speed the
 * message needs. The five signals are laid along one log time axis, each bar
 * starting at its own little character and ending at its own eraser; a play
 * head sweeps the axis and takes each bar away as it reaches that signal's own
 * time. Turning the eraser dial off stops the head taking anything away.
 *
 * Beats (the slide's three paragraphs, splitSteps() counts 3):
 *   0 Every signal in this Book was paired with an eraser - the five rows with
 *                  their erasers lit; the play head makes its first pass.
 *   1 The rate of erasing is tuned to the message - the same ladder with the
 *                  spread of erase times made obvious, and the dial live.
 *   2 A signal without an eraser cannot be updated - the dial forced to OFF, the
 *                  head sweeps and nothing goes; two takeaway chips pop in.
 *
 * Canvas: a log time axis from a millisecond to an hour, five bars shrinking at
 * five different speeds, and a play head that runs out past the last eraser into
 * the "never" zone. Chips only: the why is in the slide's own markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, mix, darken, drawWall, drawShelf } from '../shared/StoryKit.js';
import {
  EraseLadder, LADDER, AXIS, ROW_Y0, ROW_DY, axisX,
  drawSignalGlyph, drawEraser, chipRow,
} from './AntTrailKit.js';

const S_ALL = 0, S_RATE = 1, S_NOERASER = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_ALL, dwellMs: null }],
  [{ idx: S_RATE, dwellMs: null }],
  [{ idx: S_NOERASER, dwellMs: null }],
];

const TICKS = [
  { sec: 1e-3, label: '1 ms' },
  { sec: 1, label: '1 s' },
  { sec: 3600, label: '1 hour' },
];
const TITLE_Y = 34;
const READ_Y = 70;
const AXIS_Y = 132;
const FOOT_Y = 498;

export class AntTrailSceneNoFadeLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Five signals on one time axis, each with the eraser that removes it: a nerve signal one millisecond, cyclic ' +
    'AMP eight seconds, a plant plume forty seconds, a copy of messenger RNA twenty minutes, and an ant trail one ' +
    'hour. ' +
    'A play head sweeps the axis and each bar is taken away as the head reaches that signal\'s own time, so the ' +
    'gene and then the trail go last. Turn the eraser dial off and the head sweeps the whole axis and takes nothing ' +
    'away: the nerve signal, the cyclic AMP, the plume, the trail and the messenger RNA all stay switched on for ' +
    'ever, which is what a signal without an eraser looks like.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Erasers: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Erasers: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'sweep', label: 'Sweep the axis again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';                 // read by the host to light the active dial button
    this._ladder = new EraseLadder();
  }

  get erasing() { return this.mode === 'on'; }

  enter(stage) {
    this._ladder.erasers = stage !== S_NOERASER && this.erasing;
    this._ladder.run();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden() { return false; }

  isControlDisabled() { return this._ladder.running; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._ladder.erasers = this.erasing;
    } else if (id === 'sweep') {
      // a sweep on the no-eraser beat is the whole point: the head runs the
      // length of the axis and nothing is taken away
    }
    this._ladder.run();
    this.requestUiUpdate?.();
  }

  // -- Model ----------------------------------------------------------------------

  busy() { return this._ladder.running; }

  update(d) { this._ladder.step(d); }

  // -- Draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 24, 656, 458);
    pill(ctx, c, 'how long each signal lasts', 26, TITLE_Y, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, this._ladder.erasers ? 'every signal has an eraser' : 'no eraser at all', 654, TITLE_Y,
      { bg: this._ladder.erasers ? c.s3 : c.bad, size: 15, align: 'right' });
    this._drawAxis(ctx, c, t);
    LADDER.forEach((row, i) => this._drawRow(ctx, c, t, row, i));
    this._drawFoot(ctx, c, t);
  }

  _drawAxis(ctx, c, t) {
    ctx.strokeStyle = alpha(c.labelMuted, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(AXIS.x0, AXIS_Y);
    ctx.lineTo(AXIS.x1, AXIS_Y);
    ctx.stroke();
    for (const tick of TICKS) {
      const x = axisX(tick.sec);
      ctx.beginPath();
      ctx.moveTo(x, AXIS_Y - 6);
      ctx.lineTo(x, AXIS_Y + 6);
      ctx.stroke();
      pill(ctx, c, tick.label, x, AXIS_Y - 22, { bg: c.labelMuted, size: 13 });
    }
    pill(ctx, c, 'and after', 600, AXIS_Y - 22, { bg: c.warning, size: 13 });
  }

  _drawRow(ctx, c, t, row, i) {
    const y = ROW_Y0 + i * ROW_DY;
    const gone = axisX(row.gone);
    const head = this._ladder.passed(row.gone);
    const live = this._ladder.erasers ? !head : true;
    if (i % 2 === 0) {
      rr(ctx, 22, y - 24, 636, 48, 9);
      ctx.fillStyle = alpha(c.bgSurface, 0.55);
      ctx.fill();
    }
    // the name, then the bar from the signal's own character to its own eraser
    const p = popAt(this.age, 0.2 + i * 0.15);
    pill(ctx, c, row.name, 26, y, { bg: c.s1, size: 14, align: 'left', ...(p || {}) });
    drawSignalGlyph(ctx, c, row.glyph, 248, y);
    const end = live ? gone : AXIS.x0 + 6;
    if (end > AXIS.x0 + 8) {
      rr(ctx, AXIS.x0, y - 9, end - AXIS.x0, 18, 9);
      ctx.fillStyle = darken(c.bgDeep, 0.2);
      ctx.fill();
      rr(ctx, AXIS.x0 + 2, y - 7, end - AXIS.x0 - 4, 14, 7);
      ctx.fillStyle = mix(c.bgSurface, live ? c.s2 : c.bad, live ? 0.8 : 0.55);
      ctx.fill();
    }
    if (!live) {
      // the head has been past this signal's eraser and the bar is gone
      ctx.beginPath();
      ctx.arc((AXIS.x0 + end) / 2, y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.labelMuted, 0.6);
      ctx.fill();
    }
    drawEraser(ctx, c, row.eraser, gone, y, this._ladder.erasers);
    if (!this._ladder.erasers) {
      // nothing will ever reach the end of this bar
      ctx.save();
      ctx.strokeStyle = alpha(c.bad, 0.8);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(gone + 18, y);
      ctx.lineTo(540, y);
      ctx.stroke();
      ctx.restore();
    }
    const q = popAt(this.age, 0.5 + i * 0.15);
    pill(ctx, c, row.life, 654, y, { bg: live ? c.s2 : c.labelMuted, size: 14, align: 'right', ...(q || {}) });
  }

  /** The play head, and the bottom row of chips. */
  _drawFoot(ctx, c, t) {
    const l = this._ladder;
    const hx = AXIS.x0 + l.head * (AXIS.x1 - AXIS.x0);
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx, AXIS_Y + 8);
    ctx.lineTo(hx, 440);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx - 8, AXIS_Y + 2);
    ctx.lineTo(hx + 8, AXIS_Y + 2);
    ctx.lineTo(hx, AXIS_Y + 14);
    ctx.closePath();
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.restore();
    pill(ctx, c, 'the head', hx, 452, { bg: c.accent, size: 14 });

    if (!l.erasers) {
      const a = popAt(this.age, 0.3);
      const b = popAt(this.age, 0.9);
      pill(ctx, c, 'a signal that never ends', 214, FOOT_Y, { bg: c.bad, size: 15, ...(a || {}) });
      pill(ctx, c, 'a message that cannot be updated', 480, FOOT_Y, { bg: c.warning, size: 14, ...(b || {}) });
      return;
    }
    if (this.stage === S_RATE) {
      const a = popAt(this.age, 0.3);
      const b = popAt(this.age, 0.9);
      chipRow(ctx, c, [
        { text: 'a nerve: 1 ms, next spike clean', bg: c.s1, size: 14, pop: a },
        { text: 'a trail: an hour to let go', bg: c.s2, size: 14, pop: b },
      ], 26, FOOT_Y);
      return;
    }
    const a = popAt(this.age, 0.4);
    pill(ctx, c, 'five signals, five erasers, five speeds', 340, FOOT_Y, { bg: c.s3, size: 15, ...(a || {}) });
  }
}
