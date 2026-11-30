/**
 * BeadLinkerScene-preview-flip - blk-l04-04-03-s05 (what-if, previewed). What
 * would happen if every alpha link in a grain of rice became beta? The dial is
 * wired up and the rice really does turn from a coil into flat fibre, but the
 * consequence is tomorrow's, so the scene stops at the change it can show.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup  - one grain of rice, its alpha coil magnified, and the question
 *              the learner has to answer before the dial unlocks.
 *   1 run    - the "Every link flips" dial. ON turns every link in the chain:
 *              each ring flips over, the coil lies flat. Then it stops.
 *   2 nails  - the fibre holds, and what did not change is named: same bead,
 *              same atoms, same energy.
 *
 * Canvas: the flip is a live morph of a hundred rings, which is the only way
 * to see that a hundred small changes make one big one. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, darken, font } from '../shared/StoryKit.js';
import {
  Polymer, drawRiceGrain, drawKid, drawBench,
} from './BeadLinkerKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const MAIN = { x: 16, y: 54, w: 648, h: 252 };
const BOX = { x: 40, y: 96, w: 600, h: 156 };
const INFO = { x: 16, y: 318, w: 648, h: 98 };
const FOOT_Y = 442;
const BENCH_Y = 462;
const GRAIN = { x: 112, y: 352, w: 150, h: 62 };
const FLIP_S = 0.7;   // how long after the press the "held for tomorrow" pill waits

export class BeadLinkerScenePreviewFlip extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTINUOUS = false;   // comes to rest: see busy()
  static ARIA_LABEL =
    'A preview of tomorrow\'s what-if. A grain of rice is magnified so you can see its coiled glucose chain. Turning '
    + 'the "every link flips" dial turns every alpha link into a beta link: each ring turns over and the coil lies '
    + 'flat, so the rice becomes fibre. What that would do to you is held for tomorrow.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Every link flips: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Every link flips: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._poly = new Polymer(BOX, { kind: 'alpha', extra: { r: 5.6 } });
    this.mode = 'off';
    this._dialled = false;
    this._flipAge = -1;
    this._wonAge = -1;
  }

  /** Reached directly, the beat must show the state the dial is already in. */
  enter() {
    this._wonAge = -1;
    const on = this.mode === 'on';
    this._flipAge = on ? 0.6 : -1;
    this._poly.kind = on ? 'beta' : 'alpha';
    this._poly.rows = 1;
    this._poly.branchEvery = 0;
    this._poly.rebuild();
  }

  isControlHidden() {
    return this.stage === S_SETUP;
  }
  // The morph owns the dial while it runs. Gating on the model's own busy state
  // (not on a wall-clock window) means the base class's busy -> idle latch is
  // the single thing that re-enables the bar, so it happens exactly once and at
  // the frame the chain has actually finished turning over.
  isControlDisabled() {
    return this._poly.busy;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this.mode = id;
      this._dialled = true;
      this._poly.morphTo({ kind: id === 'on' ? 'beta' : 'alpha', rows: 1, branchEvery: 0 });
      this._flipAge = 0;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._poly.step(d);
    if (this._flipAge >= 0) this._flipAge += d;
    if (this._wonAge >= 0) this._wonAge += d;
    // the lesson's discovery is what did NOT change, so the nails beat earns it
    if (this.stage === S_NAILS && this._dialled && this._wonAge < 0) {
      this._wonAge = 0;
      this.celebrate(340, 200, 26);
    }
  }

  busy() {
    return this._poly.busy;
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, BENCH_Y);
    pill(ctx, c, 'one grain of rice', 24, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    this._mainCard(ctx, c, t);
    this._infoCard(ctx, c, t);
    this._foot(ctx, c, t);
  }

  _mainCard(ctx, c, t) {
    drawCard(ctx, c, MAIN.x, MAIN.y, MAIN.w, MAIN.h);
    const flipped = this.mode === 'on';
    pill(ctx, c, flipped ? 'inside the grain: every link flipped' : 'inside the grain: alpha, coiled',
      MAIN.x + 18, 76, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._poly.built <= 0) {
      ctx.save();
      ctx.font = font(c, 800, 15);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('chaining...', BOX.x + BOX.w / 2, BOX.y + BOX.h / 2);
      ctx.restore();
      return;
    }
    this._poly.draw(ctx, c, t);
  }

  _infoCard(ctx, c, t) {
    drawCard(ctx, c, INFO.x, INFO.y, INFO.w, INFO.h);
    const flipped = this.mode === 'on';
    // the grain itself: the same size, the same atoms - only the inside changed
    drawRiceGrain(ctx, c, GRAIN.x, GRAIN.y, GRAIN.w, GRAIN.h, { t });
    if (flipped) {
      ctx.save();
      ctx.translate(GRAIN.x, GRAIN.y);
      ctx.rotate(-0.22);
      ctx.beginPath();
      for (let i = -3; i <= 3; i++) {
        const off = i * 8;
        ctx.moveTo(-GRAIN.w / 2 + 28, off);
        ctx.lineTo(GRAIN.w / 2 - 28, off + 1.5);
      }
      ctx.strokeStyle = darken(c.wood, 0.45);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    pill(ctx, c, flipped ? 'fibre' : 'soft', GRAIN.x, 400, { bg: flipped ? c.warning : c.good, size: 14 });

    const who = this.stage === S_SETUP ? 'kabir' : this.stage === S_NAILS ? 'ajji' : 'kabir';
    const kid = who === 'kabir'
      ? { col: c.s1, mood: this._dialled ? 'oh' : 'happy' }
      : { col: c.s5, mood: 'happy' };
    drawKid(ctx, c, 298, 344, 23, kid);
    pill(ctx, c, who === 'kabir' ? 'Kabir' : 'Ajji', 296, 402, { bg: kid.col, size: 14 });

    let px = 372;
    const chips = this.stage === S_SETUP
      ? [{ text: 'soft or hard?', bg: c.accent }]
      : flipped
        ? [{ text: 'flat chains', bg: c.s7 }, { text: 'hard', bg: c.warning }]
        : [{ text: 'coiled', bg: c.s2 }];
    for (const ch of chips) {
      px += pill(ctx, c, ch.text, px, 344, { bg: ch.bg, size: 14, align: 'left' }).w + 8;
    }
    if (this.stage !== S_SETUP) {
      const held = popAt(this._flipAge, FLIP_S);
      if (held) pill(ctx, c, 'held for tomorrow', 372, 384, { bg: c.accent, size: 14, align: 'left', ...held });
    }
  }

  _foot(ctx, c, t) {
    if (this.stage === S_SETUP) {
      const pulse = 1 + 0.05 * Math.sin(t * 5);
      pill(ctx, c, 'the rice after every link flips: ?', 340, 264, {
        bg: c.warning, size: 15, scale: pulse,
      });
      pill(ctx, c, 'say it before you turn it', 340, 294, { bg: c.accent, size: 15, scale: pulse });
      return;
    }
    if (this.stage === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 340, 278, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      return;
    }
    if (this._wonAge < 0) return;
    const items = ['same bead', 'same atoms', 'same energy'];
    const widths = items.map((text) => text.length * 8.4 + 24);
    let px = 340 - (widths.reduce((a, b) => a + b, 0) + 8 * (items.length - 1)) / 2;
    items.forEach((text, i) => {
      const q = popAt(this._wonAge, 0.25 + i * 0.22);
      if (q) pill(ctx, c, text, px, FOOT_Y, { bg: c.good, size: 15, align: 'left', ...q });
      px += widths[i] + 8;
    });
  }
}
