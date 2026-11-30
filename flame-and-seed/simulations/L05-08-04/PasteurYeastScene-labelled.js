/**
 * PasteurYeastScene-labelled - blk-l05-08-04-s04 (explain). The two pipelines
 * named and priced, one paragraph at a time: with air the powerhouse turns and
 * pays thirty coins a glucose; sealed, fermentation turns and pays two, so the
 * yeast has to gulp about four times the sugar for the same coins. Then the
 * switch, and the barrel that stays wine only while it is shut.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Air    - the open flask's yeast: a glucose goes in, the powerhouse turns,
 *              thirty coins land in the pouch, gas and water come out.
 *   1 Sealed - the corked flask's yeast: fermentation turns, two coins, and
 *              alcohol and gas instead. The sealed column needs four times the
 *              sugar for the same new yeast.
 *   2 Switch - give that same fermenting yeast oxygen: it stops pouring out
 *              alcohol and sips sugar instead. The wine-maker's barrels beside
 *              it: shut stays wine, open goes sour.
 *   3 Both   - the whole sentence on one line: sips with air, gulps without.
 *
 * Canvas: two lenses each with a machine turning and coins stacking is motion;
 * the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAB, PER_GRAM_AIR, PER_GRAM_SEALED, AIR_X, SEAL_X,
  Pipeline, drawBench, drawFlask, drawBarrel, drawLightPool,
  drawRecord, drawPipeline, drawEarned, g1, g2, one,
} from './PasteurKit.js';

const S_AIR = 0, S_SEAL = 1, S_SWITCH = 2, S_BOTH = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_AIR, dwellMs: null }],
  [{ idx: S_SEAL, dwellMs: null }],
  [{ idx: S_SWITCH, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
];
const R = 92, CY = 200;
const BOX = [{ x: AIR_X, y: CY, r: R }, { x: SEAL_X, y: CY, r: R }];
const BARREL = [{ x: 462, y: 338, s: 0.9 }, { x: 600, y: 338, s: 0.9 }];

export class PasteurYeastSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // every move is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The two pipelines inside one yeast, priced. With air the powerhouse turns: thirty coins for each glucose, ' +
    'and the sugar ends as gas and water, so the yeast grows well on very little sugar and makes almost no ' +
    'alcohol. Sealed, fermentation turns instead: two coins a glucose, so the same coins take about four times ' +
    'the sugar, and the flask fills with alcohol and gas. Give a fermenting yeast oxygen and it stops making ' +
    'alcohol and sips its sugar instead. That is the switch: same yeast, two pipelines.';

  static CONTROLS = [
    { type: 'button', id: 'glucose', label: 'Run one glucose' },
    { type: 'button', id: 'air', label: 'Give it oxygen' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pipes = [new Pipeline(true), new Pipeline(false)];
    this._doneAt = -1;
    this._swapped = false;
  }

  /** Each beat opens on its own paragraph, already turning. */
  enter(stage) {
    this._pipes = stage === S_SWITCH
      ? [new Pipeline(false), new Pipeline(false)]
      : [new Pipeline(true), new Pipeline(false)];
    this._pipes.forEach((p, i) => { if (stage !== S_SWITCH || i === 0) p.run(); });
    this._doneAt = -1;
    this._swapped = false;
    this.requestUiUpdate?.();
  }

  // -- controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'glucose') return this.stage === S_SWITCH || this._pipes.some((p) => p.busy);
    if (id === 'air') return this.stage !== S_SWITCH || this._pipes[0].busy;
    return true;
  }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'glucose') for (const p of this._pipes) p.run();
    else if (id === 'air') { this._pipes[0] = new Pipeline(true); this._pipes[0].run(); }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SWITCH) {
      for (let i = 0; i < BARREL.length; i++) {
        const b = BARREL[i];
        if (Math.abs(p.x - b.x) < 50 && p.y > b.y - b.s * 110 && p.y < b.y + 10) {
          this._swapped = !this._swapped;
          return;
        }
      }
      return;
    }
    for (let i = 0; i < BOX.length; i++) {
      if (Math.hypot(p.x - BOX[i].x, p.y - BOX[i].y) < BOX[i].r + 8) this._pipes[i].run();
    }
  }

  // -- frame ----------------------------------------------------------------------

  update(d) {
    for (const p of this._pipes) p.step(d);
    if (this._doneAt >= 0) return;
    const done = this.stage === S_SWITCH
      ? this._pipes[0].finished
      : this._pipes.every((p) => p.finished);
    if (done) {
      this._doneAt = this.age;
      this.celebrate(this._pipes[0].air ? BOX[0].x : BOX[1].x, CY, 24);
    }
  }

  busy() { return this._pipes.some((p) => p.busy); }

  // -- draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    drawLightPool(ctx, c, this.stage === S_SWITCH ? 531 : SEAL_X, 342, 130, 28);
    if (this.stage === S_SWITCH) this._drawSwitch(ctx, c, t);
    else this._drawLenses(ctx, c, t);
    this._top(ctx, c, t);
    this._record(ctx, c, t);
    this._claim(ctx, c);
    this._chips(ctx, c, t);
  }

  /** Both lenses, with one of them held back on the beats that are about one. */
  _drawLenses(ctx, c, t) {
    const st = this.stage;
    const mute = st === S_AIR ? 1 : st === S_SEAL ? 0 : -1;
    for (let i = 0; i < BOX.length; i++) {
      const air = i === 0;
      const p = this._pipes[i];
      const back = i === mute;
      ctx.save();
      if (back) ctx.globalAlpha *= 0.42;
      drawPipeline(ctx, c, t, p, BOX[i]);
      ctx.restore();
      const pop = this._doneAt >= 0 ? popAt(this.age - this._doneAt, i * 0.25) : null;
      if (!back) drawEarned(ctx, c, BOX[i], air, air ? LAB.coinsAir : LAB.coinsSealed, pop);
      pill(ctx, c, air ? 'with air' : 'sealed', BOX[i].x, BOX[i].y - BOX[i].r + 34, {
        bg: air ? c.s1 : c.s5, size: 15, alpha: back ? 0.5 : 1,
      });
      if (st === S_BOTH) {
        pill(ctx, c, air ? 'sips: 30 coins' : 'gulps: 2 coins', BOX[i].x, BOX[i].y + BOX[i].r + 18, {
          bg: air ? c.good : c.warning, size: 15,
        });
      } else {
        pill(ctx, c, air ? 'powerhouse' : 'fermentation', BOX[i].x, BOX[i].y + BOX[i].r + 18, {
          bg: air ? c.s4 : c.s7, size: 14, alpha: back ? 0.5 : 1,
        });
      }
    }
    // a flask in the margin, so the lens is still inside something
    drawFlask(ctx, c, t, {
      cx: 48, base: 336, hw: 26, h: 82, nw: 9, air: true, juice: 0.8,
      grown: LAB.air.grown, co2: LAB.air.co2,
    });
    drawKabir(ctx, c, 628, 348, 0.5, st === S_BOTH ? 'proud' : 'think', t);
  }

  /** Beat 2: the switch in one yeast, and the barrels it decides. */
  _drawSwitch(ctx, c, t) {
    const p = this._pipes[0];
    const air = p.air;
    drawPipeline(ctx, c, t, p, BOX[0]);
    const pop = this._doneAt >= 0 ? popAt(this.age - this._doneAt, 0.1) : null;
    drawEarned(ctx, c, BOX[0], air, air ? LAB.coinsAir : LAB.coinsSealed, pop);
    pill(ctx, c, air ? 'with air' : 'sealed', BOX[0].x, BOX[0].y - BOX[0].r + 34, { bg: air ? c.s1 : c.s5, size: 15 });
    pill(ctx, c, air ? 'powerhouse' : 'fermentation', BOX[0].x, BOX[0].y + BOX[0].r + 18, { bg: air ? c.s4 : c.s7, size: 14 });
    pill(ctx, c, "the wine-maker's barrels", 540, 130, { bg: c.labelMuted, size: 15 });
    for (let i = 0; i < BARREL.length; i++) {
      const shut = (i === 0) !== this._swapped;     // one shut, one open
      drawBarrel(ctx, c, BARREL[i].x, BARREL[i].y, BARREL[i].s, { sour: !shut, open: !shut, t });
      pill(ctx, c, shut ? 'shut: wine' : 'open: vinegar', BARREL[i].x, BARREL[i].y - 124, {
        bg: shut ? c.good : c.warning, size: 15,
      });
    }
    if (air) pill(ctx, c, 'alcohol stops', 350, 200, { bg: c.good, size: 15 });
  }

  _top(ctx, c) {
    const name = {
      [S_AIR]: 'the same yeast, with air', [S_SEAL]: 'the same yeast, corked',
      [S_SWITCH]: 'give it oxygen', [S_BOTH]: 'one switch, two pipelines',
    }[this.stage];
    pill(ctx, c, name, 18, 42, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, "Pasteur's flasks", 662, 42, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  _record(ctx, c) {
    const st = this.stage;
    const mute = st === S_AIR ? 'sealed' : st === S_SEAL ? 'air' : null;
    drawRecord(ctx, c, [
      { label: 'coins per glucose', air: `${LAB.coinsAir}`, sealed: `${LAB.coinsSealed}`, hi: true },
      { label: 'sugar per gram', air: `${one(PER_GRAM_AIR)} g`, sealed: `${one(PER_GRAM_SEALED)} g` },
      { label: 'yeast grown', air: g2(LAB.air.grown), sealed: g2(LAB.sealed.grown) },
      { label: 'alcohol made', air: g1(0), sealed: g1(LAB.sealed.alcohol) },
    ], { mute });
  }

  /** The one number this lesson is about, beside the columns it compares. */
  _claim(ctx, c) {
    if (this.stage !== S_SEAL || this._doneAt < 0) return;
    const p = popAt(this.age - this._doneAt, 0.2);
    if (p) pill(ctx, c, 'four times the sugar', 340, CY + R + 18, { bg: c.warning, size: 15, ...p });
  }

  /** The one chip that says what this beat wants. */
  _chips(ctx, c, t) {
    const st = this.stage;
    const y = 78;
    if (st === S_AIR) {
      pill(ctx, c, 'sips its sugar', 340, y, { bg: c.good, size: 15 });
    } else if (st === S_SEAL) {
      pill(ctx, c, 'gulps its sugar', 340, y, { bg: c.warning, size: 15 });
    } else if (st === S_BOTH) {
      pill(ctx, c, 'same yeast', 340, y, { bg: c.labelMuted, size: 14 });
    } else {
      const air = this._pipes[0].air;
      const bx = 186;
      if (this._pipes[0].busy) {
        pill(ctx, c, air ? 'the powerhouse turns' : 'fermentation turns', bx, y, { bg: c.accent, size: 15 });
      } else {
        pill(ctx, c, 'run it again', bx, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      pill(ctx, c, 'tap a barrel', 540, y, { bg: c.labelMuted, size: 14 });
    }
  }
}
