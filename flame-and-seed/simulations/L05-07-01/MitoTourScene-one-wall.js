/**
 * MitoTourScene-one-wall - blk-l05-07-01-s05 (what-if). Kabir takes the inner
 * wall away and nothing goes wrong yet. Turn the dial: with one wall there is
 * no gap and no separate matrix, the pyruvate still walks in and still becomes
 * acetyl-CoA, and the machinery of the next two lessons is left standing
 * outside with nowhere to sit.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - one wall, Kabir asking why two; the three spaces are a question
 *              and the dial is hidden until the learner has committed.
 *   1 run   - the dial; the step works either way, and what is left over does not.
 *   2 nails - this step never needed two walls; the rest does, two lessons on.
 *
 * Canvas: a wall that is taken away and put back, and a molecule that works
 * either way; the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, leader, drawCard, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { MitoRig, MITO, MAX_FOLDS, BUCKET_XY, GAS_XY, START, CARBON_R } from './MitoKit.js';

const MID = 340;
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const SPACES = [
  { name: 'outside', lost: false, x: 32 },
  { name: 'the gap', lost: true, x: 240 },
  { name: 'the matrix', lost: true, x: 448 },
];
const CARD = { w: 196, h: 84, y: 404 };
const COA_HERE = { x: 276, y: 276 };

export class MitoTourSceneOneWall extends StoryScene {
  static CONTINUOUS = false;      // the build and the run are bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's world with the inner wall taken away. Only the outer wall is left, so there is no gap between walls and " +
    'no separate matrix: two of the three spaces are gone. A pyruvate still crosses the wall and still becomes ' +
    'acetyl-CoA, so this first step works. The machinery of the next two lessons is left outside with nowhere to ' +
    'sit, and the scene says it needs two walls and to wait.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Two walls: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Inner wall removed: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._mito = this._world(false);
    this._dialled = false;
    this._done = 0;
  }

  _world(two) {
    const m = new MitoRig({ two });
    m.outer = true;
    m.outerA = 1;
    if (two) { m.inner = true; m.foldTo(MAX_FOLDS); }
    return m;
  }

  enter(stage) {
    this.mode = 'on';
    this._mito = this._world(false);
    this._dialled = false;
    this._done = 0;
    if (stage === S_NAILS) { this._dialled = true; this._turn('on'); }
  }

  /** Switch world, rebuild the walls if they are coming back, and run the step. */
  _turn(which) {
    const two = which === 'off';
    const m = this._mito;
    m.two = two;
    m.tally = { pyr: 0, gas: 0, bucket: 0 };
    this._done = 0;
    if (two) {
      if (!m.inner) { m.inner = true; m.innerA = 0; }
      m.foldTo(MAX_FOLDS);
    } else {
      m.inner = false;
      m.innerA = 0;
      m.fa = 0;
      m.target = 0;
    }
    m.run.reset(two);
    m.feed();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }   // turning the dial again replays the step

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._turn(id);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (!this._guard('on')) return;
    this.mode = this.mode === 'on' ? 'off' : 'on';
    this._dialled = true;
    this._turn(this.mode);
  }

  update(d) {
    const ev = this._mito.step(d);
    if (ev === 'done' && this._done === 0) {
      this._done = this.age;
      this.celebrate(MITO.x, MITO.y - 30, 26);
    }
  }

  busy() { return this._mito.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const m = this._mito;
    const st = this.stage;
    const two = this.mode === 'off';
    const done = m.run.ph === 'done';
    m.draw(ctx, c, t, {
      room: 'the cell',
      wheel: true,
      bucket: true,
      wait: true,
      ghosts: done ? (two ? 'in' : 'out') : null,
    });
    if (st === S_SETUP) {
      drawKabir(ctx, c, 92, 398, 0.8, 'think', t);
      pill(ctx, c, 'why two walls?', 190, 300, { bg: c.labelMuted, size: 15 });
    }
    this._boards(ctx, c);
    this._tags(ctx, c);
    this._chips(ctx, c, t);
  }

  /** The three spaces: a question on the setup beat, an answer after the dial. */
  _boards(ctx, c) {
    const asked = this._dialled || this.stage === S_NAILS;
    const two = this.mode === 'off';
    for (const s of SPACES) {
      drawCard(ctx, c, s.x, CARD.y, CARD.w, CARD.h);
      this._text(ctx, c, s.name, s.x + 14, CARD.y + 26, c.labelMuted, 15, 'left');
      const gone = two ? false : s.lost;
      const state = !asked ? '?' : gone ? 'lost' : 'kept';
      const col = !asked ? c.accent : gone ? c.bad : c.good;
      this._text(ctx, c, state, s.x + CARD.w - 14, CARD.y + 56, col, 19, 'right', true);
    }
  }

  /**
   * The result, as one chained row of callouts above the organelle, each with a
   * dashed leader to the thing it names. On the nails beat the row carries the
   * two takeaways instead.
   */
  _tags(ctx, c) {
    const r = this._mito.run;
    const two = this.mode === 'off';
    const done = r.ph === 'done';
    const items = [];
    if (this.stage === S_NAILS) {
      if (done) {
        const a = popAt(this.age - this._done, 0.2);
        const b = popAt(this.age - this._done, 0.9);
        if (a) items.push(['this step works', c.good, null, a]);
        if (b) items.push(['the rest needs two walls', c.warning, null, b]);
      }
    } else {
      if (r.ph === 'idle') items.push(['pyruvate', c.s2, { x: START.x + CARBON_R * 2.3, y: START.y }]);
      if (r.split >= 1) items.push(['gas out', c.warning, GAS_XY]);
      if (r.fill >= 1) items.push(['a bucket filled', c.s3, { x: BUCKET_XY.x - 18, y: BUCKET_XY.y }]);
      if (r.swing >= 1) items.push(['acetyl-CoA', c.s6, { x: COA_HERE.x - 14, y: COA_HERE.y }]);
      if (done && !two) items.push(['needs two walls; wait', c.warning, { x: 250, y: 312 }]);
      if (done && two) items.push(['sits in the inner wall', c.s5, { x: 214, y: 256 }]);
    }
    let x = 30;
    for (const [text, col, at, q] of items) {
      const box = pill(ctx, c, text, x, 100, { bg: col, size: 14, align: 'left', ...(q || {}) });
      x += box.w + 8;
      if (at) leader(ctx, box.x0 + box.w / 2, box.y0 + box.h, at.x, at.y, c.labelMuted, 0.8);
    }
  }

  _chips(ctx, c, t) {
    const m = this._mito;
    const st = this.stage;
    const two = this.mode === 'off';
    const done = m.run.ph === 'done';
    const world = st === S_SETUP ? "Kabir's one wall"
      : two ? 'our world: two walls' : "Kabir's one wall";
    pill(ctx, c, world, 656, 62, { bg: st === S_SETUP || !two ? c.s2 : c.good, size: 15, align: 'right' });
    const ph = m.run.ph;
    if (st === S_SETUP) {
      pill(ctx, c, 'predict: which spaces are lost?', MID, 62, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (st === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', MID, 62, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (ph === 'idle') {
      pill(ctx, c, 'turn the dial to run it', MID, 62, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (ph === 'cross') {
      pill(ctx, c, two ? 'through the leaky outer wall' : 'one wall, and it walks in', MID, 62, { bg: c.accent, size: 15 });
    } else if (ph === 'gate') {
      pill(ctx, c, 'the carrier opens', MID, 62, { bg: c.accent, size: 15 });
    } else if (ph === 'work') {
      pill(ctx, c, 'one carbon comes off', MID, 62, { bg: c.warning, size: 15 });
    } else if (ph === 'out') {
      pill(ctx, c, 'and it leaves as gas', MID, 62, { bg: c.warning, size: 15 });
    } else if (ph === 'fill') {
      pill(ctx, c, 'a pair of electrons', MID, 62, { bg: c.warning, size: 15 });
    } else if (ph === 'attach') {
      pill(ctx, c, 'two carbons on a handle', MID, 62, { bg: c.warning, size: 15 });
    }
    if (st === S_NAILS && done) pill(ctx, c, 'this step works either way', MID, 62, { bg: c.good, size: 15 });
  }

  _text(ctx, c, text, x, y, col, size, align, display) {
    ctx.fillStyle = col;
    ctx.font = font(c, 800, size, display);
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }
}
