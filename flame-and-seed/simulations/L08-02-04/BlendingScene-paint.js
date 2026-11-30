/**
 * BlendingScene-paint - blk-l08-02-04-s03 (what-if). Darwin's paint: the world
 * in which a child's shade is the average of its parents'. The learner commits
 * to a prediction, turns the inheritance dial, and runs the same thousand plants
 * for fifty generations in whichever world the dial names.
 *
 * Beats (the slide's three STEPs):
 *   0 setup - a thousand mixed plants in the paint world, Kabir watching, and
 *              the question the slide asks before anything is allowed to move:
 *              what is left of the range after fifty generations?
 *   1 run   - the Inheritance dial (BLEND / PARTICLES) and Run. BLEND ends in one
 *              middle grey, range 0.00, one shade. PARTICLES ends with the range
 *              still full width, 1.00, and only two shades in the whole field.
 *   2 nails - the run stays on screen and the two takeaways pop: blending
 *              destroys variation, particles keep it. The dial stays live.
 *
 * Canvas: the field re-colouring generation by generation and the band on the
 * shade scale closing is the whole content. Every label is a chip.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawCard } from '../shared/StoryKit.js';
import { LAY, GENS, World, drawGround, drawKabir, drawWorldPanel, drawRamp, speech } from './BlendingKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const CARD = { x: 140, y: 336, w: 514, h: 178 };   // +4 for drawCard's drop shadow, so it clears H
const KABIR = { x: 70, y: 502, s: 0.82 };
const NAMES = { blend: 'paint world', particles: 'particle world' };

export class BlendingScenePaint extends StoryScene {
  static CONTINUOUS = false;                 // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Darwin\'s paint: a thousand plants whose shade is the average of their parents\'. On the first beat you see ' +
    'a mixed population and the question: what is left of the range of shades after fifty generations? Turn the ' +
    'inheritance dial. Under blending every child is the average of its parents, so the spread of shades falls by ' +
    'about a third every generation - its variance is exactly halved, so the spread is cut in half every second ' +
    'generation - and by generation fifty the whole field is one middle grey: range zero, one shade. Under ' +
    'particles a child takes one factor from each parent, so after the same fifty generations the field still ' +
    'holds light plants and dark plants: the range is still the full 1.00 and there are still exactly two ' +
    'shades. Blending destroys variation; particles preserve it.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Inheritance: BLEND', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Inheritance: PARTICLES', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run 50 generations' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._paint = new World('paint', 65);
    this._part = new World('particle', 65);
    this._dialled = false;
    this._verdict = null;
    this._verdictAge = -1;
    this._railed = false;
    this.mode = 'off';
  }

  get world() { return this.mode === 'on' ? this._part : this._paint; }

  // -- Beats -------------------------------------------------------------------------

  enter(stage) {
    this._verdict = null;
    this._verdictAge = -1;
    this._paint.reset('mixed');
    this._part.reset('mixed');
    if (stage === S_NAILS) {
      // the nails beat keeps the run's result on screen, even if it is entered directly
      this._dialled = true;
      this.world.finish();
    }
  }

  // -- Controls ----------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    if (this.stage === S_NAILS) return id !== 'on' && id !== 'off' && id !== 'again';
    return id !== 'off' && id !== 'on' && id !== 'run';
  }

  isControlDisabled() { return this.world.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._verdict = null;
      this._verdictAge = -1;
    } else if (id === 'run' || id === 'again') {
      this._verdict = null;
      this._verdictAge = -1;
      this.world.run();
    }
    this.requestUiUpdate?.();
  }

  // -- Frame -------------------------------------------------------------------------

  update(d) {
    this._paint.step(d);
    this._part.step(d);
    if (this.world.busy || this._verdictAge >= 0) {
      if (this._verdictAge >= 0 && this._verdictAge < 2) this._verdictAge += d;
      return;
    }
    if (!this._dialled || this.world.ran === 0) return;
    this._verdictAge = 0;
    const on = this.mode === 'on';
    this._verdict = on
      ? { text: 'the range stayed full', col: this.colors.good }
      : { text: 'the range closed up', col: this.colors.bad };
    this.celebrate(LAY.wide.x + LAY.wide.w / 2, LAY.wide.y + 100, 26);
  }

  busy() { return this._paint.busy || this._part.busy; }

  // -- Frame paint -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawGround(ctx, c, LAY.wide.y + LAY.wide.h);
    const w = this.world;
    drawWorldPanel(ctx, c, LAY.wide, w, { focus: true, name: NAMES[this.mode], mech: {} });
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, this.stage === S_NAILS ? 'oops' : 'proud', t);

    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.4);
      speech(ctx, c, 26, 32, 'everything averages out', c.warning, { size: 15 });
      pill(ctx, c, 'predict: the range after 50 generations?', W - 26, 32,
        { bg: c.warning, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5), ...(p || {}) });
    } else if (!this._dialled) {
      speech(ctx, c, 26, 32, 'everything averages out', c.warning, { size: 15 });
      pill(ctx, c, 'turn the dial, then run', W - 26, 32, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this.stage === S_NAILS) {
      const b = popAt(this.age, 0.7);
      if (b) {
        const px = W - 26;
        const r = pill(ctx, c, 'particles: variation stays', px, 32, { bg: c.good, size: 15, align: 'right', ...b });
        const a = popAt(this.age, 0.3);
        if (a) pill(ctx, c, 'blend: variation gone', r.x0 - 8, 32, { bg: c.bad, size: 15, align: 'right', ...a });
        // Short: the two takeaway chips already own the right of this row, and a
        // longer line here runs into them.
        speech(ctx, c, 26, 32, this.mode === 'on' ? 'never thinner' : 'all grey',
          this.mode === 'on' ? c.good : c.bad, { size: 15 });
      }
    }

    this._drawBet(ctx, c, t, w);
  }

  /**
   * The bet: the range the field started with, and the range it ended with,
   * drawn as the same strip the panel uses, so the answer is the picture and
   * not a sentence. The start is always shown - it is a fact, not a guess.
   * Only the end is hidden, and it reads '?' until the world has actually moved
   * off generation 0. The reveal is gated on the RUN, never on the stage: the
   * run beat opens with the world already reset, so a stage-gated reveal would
   * print "generation 50 - range 1.00" before the learner had pressed anything.
   * The label tracks the held readout, so it can never outrun the strip it names.
   */
  _drawBet(ctx, c, t, w) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    const revealed = w.readout.gen > 0;
    pill(ctx, c, revealed ? 'the result' : 'the question', CARD.x + 18, CARD.y + 22, { bg: c.s5, size: 14, align: 'left' });
    const start = w.statsAt(0);
    const now = revealed ? w.readout : { lo: 0, hi: 0, range: 0, distinct: 0 };
    // the start is a fact the learner can read; only the end is the bet, and
    // nothing is ever drawn on top of a strip
    const rows = [
      { label: 'generation 0', st: start, ry: 72, known: true },
      { label: `generation ${revealed ? w.readout.gen : GENS}`, st: now, ry: 128, known: revealed },
    ];
    for (const row of rows) {
      pill(ctx, c, row.label, CARD.x + 26, CARD.y + row.ry - 16, { bg: c.s5, size: 14, align: 'left' });
      drawRamp(ctx, c, CARD.x + 30, CARD.y + row.ry, 218, 20, 21, row.st.lo, row.st.hi, { empty: !row.known });
      if (row.known) pill(ctx, c, `range ${row.st.range.toFixed(2)}`, CARD.x + 262, CARD.y + row.ry + 10, { bg: c.accent, size: 15, align: 'left' });
      else pill(ctx, c, '?', CARD.x + 262, CARD.y + row.ry + 10, { bg: c.warning, size: 15, align: 'left' });
    }
    if (revealed) {
      pill(ctx, c, `${now.distinct} shade${now.distinct === 1 ? '' : 's'} in the field`, CARD.x + 26, CARD.y + 160, {
        bg: now.distinct > 1 ? c.good : c.bad, size: 15, align: 'left',
      });
    }
    if (this._verdict) {
      const p = popAt(this._verdictAge, 0);
      if (p) pill(ctx, c, this._verdict.text, CARD.x + 268, CARD.y + 158, { bg: this._verdict.col, size: 15, align: 'left', ...p });
    }
  }
}
