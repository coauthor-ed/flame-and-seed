/**
 * MeiosisShuffleScene-mitosis-then-fuse - blk-l08-03-03-s05 (what-if). Kabir
 * makes his sex cells by ordinary mitosis, each carrying the full twenty-two, so
 * every fertilisation doubles the count. Meiosis restored, the count holds.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - two generations drawn and doubling; predict which generation the
 *             cell fails in. No controls: the prediction comes first.
 *   1 run   - the dial. Gametes by mitosis: 22, 44, 88, 176, 352; the third
 *             generation cannot pack the thread, the fourth divides lopsided and
 *             the line dies. Halving first: 22, 22, 22, 22, 22.
 *   2 nails - the two lineages side by side, and the dial stays live.
 *
 * Canvas: a cell splitting and two gametes meeting, generation after
 * generation; the nucleus fills with chromosome sticks until they spill out.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  font, pill, popAt, drawWall, drawShelf, drawCard,
  Lineage, drawGenBox, drawJoin, DOUBLING, HOLDING, GEN_S,
} from './MeiosisShuffleKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const BOX = { w: 114, h: 168, gap: 15, y: 138, x0: 30 };
const LOG = { x: 30, y: 336, w: 620, h: 132 };
const SETUP_FILLED = 2;

export class MeiosisShuffleSceneMitosisThenFuse extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s lineage of five generations. If each sex cell is made by ordinary mitosis and so carries the full '
    + 'twenty-two chromosomes, every fertilisation doubles the count: 22, 44, 88, 176, 352. By the third '
    + 'generation the nucleus cannot pack the thread and by the fourth mitosis cannot line the chromosomes up, so '
    + 'the daughters are lopsided and the line dies. With meiosis first, every sex cell carries eleven, and the '
    + 'count holds at twenty-two for a hundred generations.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Gametes by mitosis: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Gametes by mitosis: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run five generations' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._line = new Lineage();
    this._doneAt = -1;
  }

  /** Only the setup beat starts the world over: the nails beat keeps the run. */
  enter(stage) {
    if (stage !== S_SETUP) return;
    this.mode = 'off';
    this._dialled = false;
    this._line.reset(false);
    this._doneAt = -1;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._line.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._line.reset(this.mode === 'on');
      this._doneAt = -1;
    } else if (id === 'run') this._line.start();
    this.requestUiUpdate?.();
  }

  update(d) {
    const ended = this._line.step(d);
    if (ended === 'done') {
      this._doneAt = 0;
      if (this.mode === 'off') this.celebrate(340, 250, 30);
      this.requestUiUpdate?.();
    }
    if (this._doneAt >= 0 && this._doneAt < 3) this._doneAt += d;
  }

  busy() { return this._line.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 24, 656, BOX.y + BOX.h + 4);
    // The setup beat is about Kabir's lineage, so it shows the doubling world
    // whatever the dial says; the dial only unlocks on the run beat.
    const setup = this.stage === S_SETUP;
    const on = setup || this.mode === 'on';
    const counts = on ? DOUBLING : HOLDING;
    if (this.stage === S_NAILS) this._drawCompare(ctx, c);
    else {
      pill(ctx, c, on ? "Kabir's rule: gametes by mitosis" : 'meiosis first: halved, then joined',
        24, 40, { bg: on ? c.flame : c.good, size: 16, align: 'left' });
      pill(ctx, c, 'a moong cell: 11 pairs', 656, 40, { bg: c.labelMuted, size: 14, align: 'right' });
    }

    // The nails beat keeps the result on screen, whatever the learner has run.
    const done = this.stage === S_NAILS || this._line.done;
    for (let i = 0; i < counts.length; i++) {
      const x = BOX.x0 + i * (BOX.w + BOX.gap);
      const reached = done || i === 0 || (setup ? i < SETUP_FILLED : this._line.gen > i);
      drawGenBox(ctx, c, x, BOX.y, BOX.w, BOX.h, reached ? counts[i] : 0,
        reached ? this._line.stateOf(i) : 'wait', t, { label: 'gen ' + (i + 1) });
      if (i === 0) continue;
      const gametes = on ? counts[i - 1] : Math.round(counts[i] / 2);
      drawJoin(ctx, c, x - BOX.gap / 2, BOX.y + BOX.h * 0.46, this._joinK(i), gametes, t);
    }

    this._drawLog(ctx, c);
    if (setup) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'predict: which generation fails?', 340, 104, { bg: c.warning, size: 15, ...p });
    } else if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial, then run', 340, 104, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this.stage === S_NAILS) this._drawNails(ctx, c);
  }

  /** 0..1 through the join that makes generation i. */
  _joinK(i) {
    if (this._line.gen !== i) return 0;
    return Math.max(0, Math.min(1, (this._line.t - (i - 1) * GEN_S) / GEN_S));
  }

  _drawLog(ctx, c) {
    const setup = this.stage === S_SETUP;
    const on = setup || this.mode === 'on';
    const at = this._doneAt >= 0 ? this._doneAt : this.age;
    drawCard(ctx, c, LOG.x, LOG.y, LOG.w, LOG.h);
    pill(ctx, c, 'the count, generation by generation', LOG.x + 14, LOG.y + 2,
      { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 24, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const known = setup ? SETUP_FILLED : this.stage === S_NAILS || this._line.done ? DOUBLING.length : this._line.gen;
    const counts = on ? DOUBLING : HOLDING;
    const seq = [];
    for (let i = 0; i < counts.length; i++) seq.push(i < known ? String(counts[i]) : '?');
    ctx.fillText(seq.join(' \u2192 '), LOG.x + 18, LOG.y + 40);
    if (known < 3) {
      if (setup) {
        pill(ctx, c, 'each child doubles', LOG.x + 18, LOG.y + 84,
          { bg: c.labelMuted, size: 14, align: 'left' });
      }
      return;
    }
    const lines = on
      ? [['gen 3: cannot pack the thread', c.warning, 0.3, 0],
        ['gen 4: daughters lopsided', c.bad, 0.8, 0],
        ['the line dies', c.bad, 1.3, 1]]
      : [['each sex cell carries 11', c.s3, 0.3, 0],
        ['the count holds at 22', c.good, 0.8, 0],
        ['and for a hundred generations', c.good, 1.3, 1]];
    const rows = [LOG.y + 74, LOG.y + 106];
    let px = LOG.x + 18;
    let row = 0;
    for (const [txt, col, delay, br] of lines) {
      const p = popAt(at, delay);
      if (!p) continue;
      if (br) { px = LOG.x + 18; row = 1; }
      px += pill(ctx, c, txt, px, rows[row], { bg: col, size: 14, align: 'left', ...p }).w + 10;
    }
  }

  _drawCompare(ctx, c) {
    const cards = [
      { x: 30, head: 'gametes by mitosis', val: '22 \u2192 352, then nothing', col: c.flame },
      { x: 350, head: 'meiosis first', val: '22 \u2192 22 \u2192 22 \u2192 22 \u2192 22', col: c.s3 },
    ];
    for (const k of cards) {
      drawCard(ctx, c, k.x, 22, 300, 64);
      pill(ctx, c, k.head, k.x + 14, 36, { bg: k.col, size: 14, align: 'left' });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 19, true);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(k.val, k.x + 14, 66);
    }
  }

  _drawNails(ctx, c) {
    const p = popAt(this.age, 0.3);
    if (!p) return;
    pill(ctx, c, 'halve, then join', 250, 492, { bg: c.good, size: 15, ...p });
    pill(ctx, c, 'meiosis makes sex possible', 470, 492, { bg: c.accent, size: 15, ...p });
  }
}
