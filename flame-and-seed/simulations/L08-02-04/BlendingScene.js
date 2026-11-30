/**
 * BlendingScene - blk-l08-02-04-s02 (observe). Two worlds for one trait, side by
 * side, run from the same start: under paint a child's shade is the average of
 * its parents' and the field drains to one middle grey; under particles a child
 * takes one factor from each parent and the range is still full width after
 * fifty generations. Then both worlds start again with a single dark plant in a
 * field of a thousand light ones, and the dark is watched in both.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - 50 generations in 5 s; 96 plants drawn, the maths on 1,000; a
 *               child takes one factor from each parent.
 *   1 Paint  - run the paint world from a mixed population. The field drains
 *               from both ends and the bracket on the shade scale closes in.
 *   2 Parts  - run the particle world from the same start. The bracket stays
 *               open; every plant is either light or dark, never between.
 *   3 Rare   - 999 light and one dark. The selfed line on each panel shows what
 *               the version does: halved on every rung, or carried whole.
 *
 * Canvas: generations of plants re-colouring themselves and the band on the
 * shade scale closing are the content, so they are drawn every frame. Every
 * label is a chip.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, mix, darken, drawClockIcon } from '../shared/StoryKit.js';
import {
  LAY, N, layAt, World, START_NAME, shadeCol, drawGround, drawSun, drawWorldPanel, drawRecord, dotTag,
} from './BlendingKit.js';

const S_LENS = 0, S_PAINT = 1, S_PART = 2, S_RARE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PAINT, dwellMs: null }],
  [{ idx: S_PART, dwellMs: null }],
  [{ idx: S_RARE, dwellMs: null }],
];

const PAINT_L = LAY.two;
const PART_L = layAt(LAY.two, 328);
const REC = { x: 26, y: 456, w: 628, h: 60 };
const TITLE = 'the trait: light to dark';
const HINTS = { [S_PAINT]: 'run the paint world', [S_PART]: 'run the particle world' };
const ARROW = String.fromCharCode(0x2192);   // a real arrow, kept out of the source as a glyph

export class BlendingScene extends StoryScene {
  static CONTINUOUS = false;                 // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A field of a thousand plants, each drawn as one shade from light to dark. Run the paint world from a mixed ' +
    'population: every child is the average of its parents, so the spread of shades falls by about a third every ' +
    'generation - its variance is exactly halved, so the spread is cut in half every second generation - the ' +
    'lightest and darkest plants run out, and after fifty generations the whole field is one middle grey. Run ' +
    'the particle world from the same start: a child takes one factor from each parent, so light and dark plants ' +
    'are both still there after fifty generations and the range is still full width. Then start again with nine ' +
    'hundred and ninety-nine light plants and one dark: under paint the dark is halved by the light field every ' +
    'generation and is gone by the seventh, while under particles it is never thinned - a dark plant is as dark ' +
    'as the founder or it is not there.';

  static CONTROLS = [
    { type: 'button', id: 'mix', label: 'Start: all shades', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'oneDark', label: 'Start: one dark plant', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'runPaint', label: 'Run the paint world' },
    { type: 'button', id: 'runParticles', label: 'Run the particle world' },
    { type: 'button', id: 'runBoth', label: 'Run both worlds' },
    { type: 'button', id: 'again', label: 'Start again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._paint = new World('paint', 65);
    this._part = new World('particle', 65);
    this._verdict = null;
    this._verdictAge = -1;
    this.mode = 'mix';
  }

  // -- The Lens ---------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t),
        text: '50 generations in 5 s', sub: 'a real pea line takes years' },
      { icon: (g, x, y) => {
          for (let i = 0; i < 3; i++) {
            const hx = x - 14 + i * 14;
            g.beginPath(); g.arc(hx, y + 1, 7, 0, Math.PI * 2);
            g.fillStyle = darken(shadeCol(c, i / 2), 0.4); g.fill();
            g.beginPath(); g.arc(hx, y, 7, 0, Math.PI * 2);
            g.fillStyle = shadeCol(c, i / 2); g.fill();
            g.beginPath(); g.moveTo(hx, y + 7); g.lineTo(hx, y + 15);
            g.strokeStyle = c.mold; g.lineWidth = 2.5; g.lineCap = 'round'; g.stroke();
          }
        },
        text: '70 plants drawn', sub: 'the maths runs on 1,000' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 10, y, 9, 0, Math.PI * 2);
          g.fillStyle = c.s3; g.fill();
          g.beginPath(); g.arc(x + 10, y, 9, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.moveTo(x - 1, y - 5); g.lineTo(x + 1, y + 5);
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.stroke();
        },
        text: 'a child: one factor from each', sub: 'paint: the average of both' },
    ];
  }

  // -- Beats -------------------------------------------------------------------------

  enter(stage) {
    this._verdict = null;
    this._verdictAge = -1;
    if (stage === S_PAINT) {
      this.mode = 'mix';
      this._paint.reset('mixed');
      this._part.reset('mixed');
    } else if (stage === S_PART) {
      this.mode = 'mix';
      this._paint.reset('mixed');
      if (this._paint.gen === 0) this._paint.finish();   // the comparison, even on a direct entry
      this._part.reset('mixed');
    } else if (stage === S_RARE) {
      this.mode = 'oneDark';
      this._paint.reset('oneDark');
      this._part.reset('oneDark');
    }
  }

  // -- Controls ----------------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    if (s === S_PAINT) return id !== 'runPaint';
    if (s === S_PART) return id !== 'runParticles';
    if (s === S_RARE) return id !== 'mix' && id !== 'oneDark' && id !== 'runBoth' && id !== 'again';
    return true;
  }

  isControlDisabled() { return this._paint.busy || this._part.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._verdict = null;
    this._verdictAge = -1;
    if (id === 'mix' || id === 'oneDark') {
      this.mode = id;
      this._paint.reset(id);
      this._part.reset(id);
    } else if (id === 'runPaint') this._paint.run();
    else if (id === 'runParticles') this._part.run();
    else if (id === 'runBoth') { this._paint.run(); this._part.run(); }
    else if (id === 'again') { this._paint.reset(this.mode); this._part.reset(this.mode); }
    this.requestUiUpdate?.();
  }

  // -- Frame -------------------------------------------------------------------------

  update(d) {
    this._paint.step(d);
    this._part.step(d);
    if (this._paint.busy || this._part.busy) return;
    if (this._verdictAge >= 0) { if (this._verdictAge < 2) this._verdictAge += d; return; }
    const s = this.stage;
    if (s === S_PAINT && this._paint.done && this._paint.ran > 0) {
      this._verdictAge = 0;
      this._verdict = { text: 'paint: one grey', col: this.colors.bad };
      this.celebrate(PAINT_L.x + PAINT_L.w / 2, PAINT_L.y + 120, 24);
    } else if (s === S_PART && this._part.done && this._part.ran > 0) {
      this._verdictAge = 0;
      this._verdict = { text: 'particles: range kept', col: this.colors.good };
      this.celebrate(PART_L.x + PART_L.w / 2, PART_L.y + 120, 24);
    } else if (s === S_RARE && this._paint.done && this._part.done && (this._paint.ran > 0 || this._part.ran > 0)) {
      this._verdictAge = 0;
      // the verdicts the record bar used to hard-code: they belong here, where
      // they are earned by a run that has actually finished
      this._verdict = { text: 'erased, never thinned', col: this.colors.accent };
      this.celebrate(W / 2, PAINT_L.y + 120, 32);
    }
  }

  busy() { return this._paint.busy || this._part.busy; }

  // -- Frame paint -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawGround(ctx, c, 452);
    drawSun(ctx, c, 32, 28, t);
    pill(ctx, c, TITLE, 62, 24, { bg: c.s2, size: 15, align: 'left' });
    const rare = this.stage === S_RARE;
    const hint = HINTS[this.stage];
    if (rare) {
      pill(ctx, c, `start: ${START_NAME[this.mode]}`, W - 26, 24, { bg: c.s5, size: 15, align: 'right' });
    } else if (this._beatDone()) {
      pill(ctx, c, this.stage === S_PAINT ? 'paint world, run' : 'particle world, run', W - 26, 24, { bg: c.labelMuted, size: 15, align: 'right', ink: c.bgDeep });
    } else if (hint) {
      pill(ctx, c, hint, W - 26, 24, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    }

    drawWorldPanel(ctx, c, PAINT_L, this._paint, {
      focus: this.stage === S_PAINT || rare,
      name: rare ? 'paint: the rare dark' : 'paint world',
      mech: {},
    });
    drawWorldPanel(ctx, c, PART_L, this._part, {
      focus: this.stage === S_PART || rare,
      name: rare ? 'particles: the rare dark' : 'particle world',
      mech: {},
    });
    if (!rare) {
      dotTag(ctx, c, 'hiding one', PART_L.x + PART_L.w / 2, PART_L.y + PART_L.endsY, c.warning,
        { bg: mix(c.bgSurface, c.labelMuted, 0.55) });
    }

    const r0 = this._paint.readout.range.toFixed(2);
    const r1 = this._part.readout.range.toFixed(2);
    // the record bar records what has happened, not what will: in the rare beat
    // it prints the held numbers the way the mixed beats do, and the verdicts
    // themselves live in the chip that pops when the run ends
    const d0 = this._paint.readout.dark.toFixed(2);
    const d1 = this._part.darkCount();
    drawRecord(ctx, c, REC.x, REC.y, REC.w, REC.h, {
      gen: Math.max(this._paint.gen, this._part.gen),
      rows: rare
        ? [['paint', `1.00 ${ARROW} ${d0}`], ['factors', `1 ${ARROW} ${d1} in ${N}`]]
        : [['paint', `1.00 ${ARROW} ${r0}`], ['factors', `1.00 ${ARROW} ${r1}`]],
      verdict: this._verdict,
      pop: this._verdictAge,
    });
  }

  _beatDone() {
    if (this.stage === S_PAINT) return this._paint.ran > 0;
    if (this.stage === S_PART) return this._part.ran > 0;
    return false;
  }
}
