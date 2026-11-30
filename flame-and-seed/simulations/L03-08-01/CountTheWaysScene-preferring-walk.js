/**
 * CountTheWaysScene-preferring-walk - blk-l03-08-01-s06 (what-if). Kabir gives
 * every ink molecule a lean toward its nearest neighbour, and asks how big that
 * lean has to be before the ink gathers. It never does: the jug holds 100 drawn
 * molecules, so the count of spread arrangements is 2^100, and a lean only wins
 * when it is applied to half of every step.
 *
 * Beats (the slide's three STEP ids):
 *   0 setup - the ink sits in one lump, Kabir is pleased, the question is on
 *              screen and every control is hidden, so the guess comes first.
 *   1 run   - the dial. Turning it, or letting the ink go, releases the ink
 *              again: a small lean spreads, a huge one leaves a lump.
 *   2 nails - the result held, with the two things the run nails down.
 *
 * Canvas: a hundred molecules walking a jug is continuous motion, so canvas.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  pow2, multLabel, JUG, InkJug, LEANS, leanById, drawJug, drawWaysBars, drawProgress,
} from './CountWaysKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const BIG_JUG = { x0: 40, y0: 92, w: 260, h: 300, r: 4, r0: 34, n: 100, run: JUG.run };
const RCOL = { x: 366, y: 74, w: 298 };
const INK = (c) => mix(c.s1, c.s5, 0.62);

export class CountTheWaysScenePreferringWalk extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static CONTINUOUS = false;      // comes to rest: see busy()
  static ARIA_LABEL =
    'Kabir gives every ink molecule a slight preference for company and the ink spreads anyway. A lean of one ' +
    'in a million, one in ten thousand, one in a hundred or even one in ten all leave the ink spread evenly ' +
    'through the jug. Only a lean of half of every step, or more, holds the ink together as one lump. The jug ' +
    'holds 100 drawn molecules, so the count of spread arrangements is 1.3 times 10 to the 30, and a lean ' +
    'of one in two gathers the ink against all of it.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Molecules prefer company: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Molecules prefer company: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'lean', label: 'The lean:', options: LEANS.map((l) => ({ value: l.id, label: l.label })) },
    { type: 'button', id: 'go', label: 'Let the ink go' },
  ];

  constructor(container, config) {
    super(container, config);
    this._jug = new InkJug({ ...BIG_JUG, lean: 0, seed: 11 });
    this._leanId = 'e6';
    this._verdict = null;
    this._dialled = false;
    this._found = false;
    this._foundAge = -1;
    this.mode = 'off';
  }

  // -- Beats ------------------------------------------------------------------

  enter(stage) {
    this._jug.lean = 0;
    this._jug.reset();
    this._verdict = null;
    this._foundAge = -1;
    this._found = false;
    if (stage === S_NAILS) this._run();      // a beat reached directly still shows a result
    this.requestUiUpdate?.();
  }

  /** Release the ink again, with whatever the dial now says. */
  _run() {
    this._jug.lean = this.mode === 'on' ? leanById(this._leanId).alpha : 0;
    this._jug.reset();
    this._verdict = null;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }     // a dial that locks mid-run eats the first press

  getControlValue(id) { return id === 'lean' ? this._leanId : undefined; }

  onControlChange(id, value) {
    if (this.isControlHidden(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._run();
    } else if (id === 'lean') {
      this._leanId = value;
      this._dialled = true;
      this._run();
    } else if (id === 'go') {
      this._run();
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------

  update(d) {
    if (this._foundAge >= 0) this._foundAge += d;
    if (this.stage === S_SETUP) return;
    if (this._jug.walk >= this._jug.run) return;
    this._jug.step(d);
    if (this._jug.walk >= this._jug.run) {
      this._jug.measure();
      this._verdict = this._jug.gathered ? 'lump' : 'spread';
      if (this._verdict === 'spread' && this._jug.lean > 0 && !this._found) {
        this._found = true;
        this._foundAge = 0;
        this.celebrate(BIG_JUG.x0 + BIG_JUG.w / 2, 200);
      }
      this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this.stage === S_SETUP) return false;   // the ink waits for the learner here
    return this._jug.walk < this._jug.run;
  }

  // -- Drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 430);
    const st = this.stage;
    const walking = this.busy();
    drawJug(ctx, c, this._jug, { col: INK(c), squint: walking });
    if (walking) drawProgress(ctx, c, BIG_JUG.x0, 470, BIG_JUG.w, this._jug.walk / this._jug.run, c.accent);
    drawKabir(ctx, c, 52, 428, 0.46, this._mood(), t);
    this._card(ctx, c, t);
    this._header(ctx, c);
  }

  _mood() {
    if (this.stage === S_SETUP) return 'proud';
    if (this.busy()) return 'think';
    return this._verdict === 'lump' ? 'proud' : 'oops';
  }

  /** The count, and how big the lean is. The third row appears on the run. */
  _card(ctx, c, t) {
    const lean = this.mode === 'on' ? leanById(this._leanId) : null;
    const rows = [
      { label: 'ways to be gathered', frac: 0.03, text: '1 way', col: c.s6 },
      { label: 'ways to be spread', frac: 1, text: `10^${Math.floor(Math.log10(pow2(100)))}`, col: c.s3 },
    ];
    if (this.stage !== S_SETUP) {
      rows.push({
        label: 'the pull', frac: lean ? lean.alpha : 0, text: lean ? lean.chip : 'no pull',
        col: lean ? c.warning : c.labelMuted,
      });
    }
    const h = drawWaysBars(ctx, c, RCOL.x, RCOL.y, RCOL.w, rows, { title: 'the count and the pull' });
    const y0 = RCOL.y + h + 30;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict first', RCOL.x + RCOL.w / 2, y0, { bg: c.warning, size: 15 });
      pill(ctx, c, 'how big must the lean be?', RCOL.x + RCOL.w / 2, y0 + 38, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
      return;
    }
    if (this._verdict === 'spread') {
      const q = this._foundAge >= 0 ? popAt(this._foundAge, 0.1) : null;
      pill(ctx, c, 'spreads anyway', RCOL.x + RCOL.w / 2, y0, { bg: c.good, size: 16, ...(q || {}) });
    } else if (this._verdict === 'lump') {
      pill(ctx, c, 'still one lump', RCOL.x + RCOL.w / 2, y0, { bg: c.warning, size: 16 });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial', RCOL.x + RCOL.w / 2, y0, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.2);
      if (q) pill(ctx, c, 'a count with 30 digits', RCOL.x + RCOL.w / 2, y0 + 44, { bg: c.good, size: 15, ...q });
      const q2 = popAt(this.age, 0.7);
      if (q2) pill(ctx, c, 'a lean of 1 in 2 beats it', RCOL.x + RCOL.w / 2, y0 + 82, { bg: c.s5, size: 15, ...q2 });
    }
  }

  /** The top strip: what Kabir did, and how rare one arrangement is. */
  _header(ctx, c) {
    const on = this.mode === 'on';
    const lean = leanById(this._leanId);
    pill(ctx, c, on ? 'Kabir\'s rule: ON' : 'Kabir\'s rule: OFF', 16, 28, {
      bg: on ? c.s5 : c.labelMuted, size: 15, align: 'left',
    });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'he wants it in one lump', 340, 28, { bg: c.warning, size: 15 });
    } else if (this.busy()) {
      pill(ctx, c, 'letting the ink go', 340, 28, { bg: c.labelMuted, size: 15 });
    } else {
      pill(ctx, c, on ? `the pull: ${lean.chip}` : 'no pull at all', 340, 28, { bg: c.accent, size: 15 });
    }
    pill(ctx, c, `1 in ${multLabel(pow2(100))}`, 664, 28, { bg: c.s1, size: 15, align: 'right' });
  }
}
