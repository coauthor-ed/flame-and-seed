/**
 * OrsDesignerScene-labelled - blk-l05-02-05-s04 (explain). The one design,
 * replayed one paragraph at a time: the three weak glasses side by side, then
 * the salt-and-sugar carrier cycle in the cell, then the double-sugar glass
 * where the water goes the wrong way, then the line that nails it, then the
 * recipe and what it saved.
 *
 * Beats (splitSteps counts 5):
 *   0 Three    - water only, salt only and sugar only side by side, each with
 *                what it brought. Tap a glass to run it.
 *   1 Carrier  - salt and sugar: the carrier binds one of each, flips, and
 *                glucose rides in on sodium's fall; then out, and water follows.
 *   2 Double   - double sugar: the gut is sweeter than the blood, so the water
 *                goes back out into the gut.
 *   3 Nails    - the chain sodium in, glucose in, water in, and the badge
 *                "both, exact amounts"; confetti.
 *   4 Kolkata  - the recipe, the name, the carrier found later, 50 million lives.
 *
 * Canvas: the carrier flipping, dots crossing, water reversing and the three
 * mini cells filling are continuous motion, so this is canvas and not a DOM
 * board. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawWall, drawShelf, sparkle, leader } from '../shared/StoryKit.js';
import {
  L, DRINKS, DRINK_IDS, VERDICTS, CAR_Y, EXIT_Y, CH_A_Y, drawBench, drawCell, drawChamberTags,
  drawMolChips, drawGlass, drawPour, drawCarrierRun, drawLeak, drawSlowGlucose, drawWater, drawSwell,
  drawReadouts, drawMini, drawCellRow, drawRecipeCard, chainArrow, tick, readX,
  OrsRun, resultFor,
} from './OrsKit.js';

const S_THREE = 0, S_CARRIER = 1, S_DOUBLE = 2, S_NAILS = 3, S_KOLKATA = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_CARRIER, dwellMs: null }],
  [{ idx: S_DOUBLE, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
  [{ idx: S_KOLKATA, dwellMs: null }],
];
const BEAT_DRINK = {
  [S_THREE]: 'both', [S_CARRIER]: 'both', [S_DOUBLE]: 'double', [S_NAILS]: 'both', [S_KOLKATA]: 'both',
};
const MINIS = ['water', 'salt', 'sugar'];
const MINI_X = 30, MINI_W = 176, MINI_H = 198, MINI_Y = 118;
const miniCx = (i) => MINI_X + i * 222 + MINI_W / 2;
const GLASS_X = 70, GLASS_Y = L.chY1 - 8;
const CHAIN = ['sodium falls in', 'glucose rides in', 'water follows'];

export class OrsDesignerSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Three weak glasses side by side: water only brings a 22 millilitre trickle, salt only lets 0.1 grams of ' +
    'salt through, sugar only 1.3 grams of sugar. Then salt and sugar together: the sodium-glucose carrier ' +
    'binds two sodium with each glucose, flips, and 2.9 grams of salt, 9.0 grams of sugar and 953 millilitres of ' +
    'water reach the blood. Double sugar: the same salt and sugar, but 86 millilitres of water go out into the ' +
    'gut instead. The recipe is six teaspoons of sugar and half a teaspoon of salt to a litre of clean water, ' +
    'worked out in Kolkata, and the carrier itself was only found later.';

  static CONTROLS = [
    { type: 'select', id: 'drink', label: 'Glass:', options: DRINK_IDS.map((id) => ({ value: id, label: DRINKS[id].name })) },
    { type: 'button', id: 'drink_it', label: 'Drink it' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new OrsRun({ drink: 'both' });
    this._doneAt = -99;
    this._winnerAt = -99;
    this._mini = -1;
    this._miniAt = -99;
  }

  enter(stage) {
    this._doneAt = -99;
    // _winnerAt gates the confetti on the winning recipe. It has to be cleared
    // here as well, or a learner who watched the both-beat run earlier never
    // sees it celebrated again, while a learner who mounted straight onto this
    // beat does.
    this._winnerAt = -99;
    this._mini = -1;
    this._miniAt = -99;
    this._cell.reset({ drink: BEAT_DRINK[stage] ?? 'both', pumps: true });
    if (stage === S_NAILS) {
      this._cell.pour = 1;
      this._cell.gutLevel = 1;
      this._cell.move = 3;
      this._cell.phase = 'done';
      this._cell.t = 5;
      this._cell.shown = { ...this._cell.result };
    }
    // the beat's reset is what the Glass: select reads, so the bar has to be
    // told. Without this the select keeps the value it was first built with
    // while the canvas runs a different drink.
    this.requestUiUpdate?.();
  }

  isControlHidden(id) { return this.stage < S_CARRIER || this.stage > S_DOUBLE; }
  isControlDisabled() { return this._cell.busy; }
  getControlValue(id) { return id === 'drink' ? this._cell.drink : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'drink') {
      this._cell.reset({ drink: DRINKS[value] ? value : 'both', pumps: true });
      this._doneAt = -99;
    } else if (id === 'drink_it') this._cell.start();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_THREE) {
      for (let i = 0; i < 3; i++) {
        if (p.x > MINI_X + i * 222 - 6 && p.x < MINI_X + i * 222 + MINI_W + 6 && p.y > MINI_Y - 30 && p.y < MINI_Y + MINI_H + 40) {
          this._mini = i;
          this._miniAt = this.clock;
        }
      }
      return;
    }
    if (this.stage === S_CARRIER || this.stage === S_DOUBLE) {
      if (this._cell.busy) return;
      if (Math.hypot(p.x - GLASS_X, p.y - (GLASS_Y - 30)) < 54) this.onControlChange('drink_it', true);
    }
  }

  update(d) {
    this._cell.step(d);
    if (this._cell.done && this._doneAt < 0) {
      // this.age, not this.clock: age restarts on every beat, so the stamp says
      // "how long ago, on this beat" and is the same however the learner got
      // here. this.clock carried however long the earlier beats were watched.
      this._doneAt = this.age;
      if (this._cell.drink === 'both' && this._winnerAt < 0) {
        this._winnerAt = this.age;
        this.celebrate(L.centreX, 210, 34);
      }
    }
  }

  busy() { return this._cell.busy; }

  draw(ctx, c, t) {
    const st = this.stage;
    if (st === S_THREE) return this._drawThree(ctx, c, t);
    if (st === S_KOLKATA) return this._drawKolkata(ctx, c, t);
    drawBench(ctx, c, t);
    const run = this._cell;
    drawCell(ctx, c, t, { run });
    drawChamberTags(ctx, c, t);
    drawMolChips(ctx, c, run.drink, run.pumps);
    drawPour(ctx, c, run, t);
    drawLeak(ctx, c, run, t);
    drawSlowGlucose(ctx, c, run);
    drawCarrierRun(ctx, c, run, t);
    drawWater(ctx, c, run, t);
    drawSwell(ctx, c, run, t);
    if (st !== S_NAILS) this._drawGlass(ctx, c, t, run);
    leader(ctx, 182, CAR_Y - 34, 224, CAR_Y - 10, c.s3);
    pill(ctx, c, 'the carrier', 150, CAR_Y - 34, { bg: c.s3, size: 14 });
    leader(ctx, 508, CAR_Y - 34, 456, CAR_Y - 10, c.s8);
    pill(ctx, c, 'the pump', 540, CAR_Y - 34, { bg: c.s8, size: 14 });
    leader(ctx, 194, 250, 232, CH_A_Y - 8, c.s1);
    pill(ctx, c, 'water channels', 140, 250, { bg: c.s1, size: 14 });
    leader(ctx, 456, 292, 456, EXIT_Y + 14, c.s6);
    pill(ctx, c, 'out to blood', 505, 292, { bg: c.s6, size: 14 });
    if (st === S_NAILS) this._drawNails(ctx, c, t, run);
    else { drawReadouts(ctx, c, { shown: run.shown }); this._drawMechanism(ctx, c, t, run); }
  }

  _drawGlass(ctx, c, t, run) {
    const pouring = run.pour > 0 && run.pour < 1;
    const back = run.phase === 'pour' ? 0 : Math.min(1, Math.max(0, (run.t - 1) / 0.45));
    const tilt = run.gutLevel > 0 ? 1.12 * Math.min(1, run.pour * 3) * (1 - back) : 0;
    const dropTo = L.chY1 - Math.max(0, (L.chY1 - L.chY0 - 8) * run.gutLevel) + 4;
    drawGlass(ctx, c, GLASS_X, GLASS_Y, {
      tilt,
      fill: Math.max(0, 1 - Math.min(1, run.pour * 1.3)),
      stream: pouring ? Math.min(1, run.pour * 2.2) : 0,
      dropTo: Math.max(dropTo, GLASS_Y - 6),
    });
  }

  /** Beat 0: the three weak glasses, side by side. */
  _drawThree(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, 'three glasses, one at a time', 30, 58, { bg: c.s2, size: 15, align: 'left' });
    pill(ctx, c, 'mL of water that reached the blood', 650, 58, { bg: c.labelMuted, size: 14, align: 'right' });
    for (let i = 0; i < 3; i++) {
      const id = MINIS[i];
      const r = resultFor(id, true);
      const x = MINI_X + i * 222;
      const hot = this._mini === i;
      const prog = hot ? Math.min(1, (this.clock - this._miniAt) / 1.1) : 0;
      const q = popAt(this.age, 0.2 + i * 0.28) || { scale: 1, alpha: 1 };
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      drawMini(ctx, c, x, MINI_Y, MINI_W, MINI_H, id, t, { hot, prog });
      ctx.restore();
      pill(ctx, c, DRINKS[id].name, miniCx(i), MINI_Y - 18, { bg: c.s2, size: 14, ...q });
      if (hot) {
        const rq = popAt(this.clock - this._miniAt, 0.9);
        if (rq) {
          const v = VERDICTS[id];
          const rr2 = pill(ctx, c, `${v.text}: ${Math.round(r.water)} mL`, miniCx(i), MINI_Y + MINI_H + 34, { bg: c[v.col], size: 15, ...rq });
          if (rq.alpha >= 1) sparkle(ctx, rr2.x0 - 11, MINI_Y + MINI_H + 34, 6, c[v.col]);
        }
      } else {
        pill(ctx, c, `${Math.round(r.water)} mL`, miniCx(i), MINI_Y + MINI_H + 34, { bg: c.labelMuted, size: 14, ...q });
      }
    }
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    pill(ctx, c, this._mini >= 0 ? 'tap another glass' : 'tap a glass to run it', L.centreX, 388, {
      bg: c.accent, size: 15, ...(this._mini >= 0 ? {} : pulse),
    });
    pill(ctx, c, 'none of them brings the water', L.centreX, 444, { bg: c.warning, size: 17 });
    pill(ctx, c, 'try both together', L.centreX, 482, { bg: c.s3, size: 15 });
    drawShelf(ctx, c, 20, 660, 504);
  }

  /** Beats 1 and 2: the mechanism, one short tag at a time as the run plays. */
  _drawMechanism(ctx, c, t, run) {
    const st = this.stage;
    if (run.done) {
      const age = this.age - this._doneAt;
      const v = VERDICTS[run.drink];
      const q = popAt(age, 0.1);
      if (q) pill(ctx, c, v.text, 250, L.verdictY, { bg: c[v.col], size: 16, ...q });
      const words = st === S_DOUBLE
        ? ['gut sweeter than blood', 'the water turns round', 'out into the gut']
        : ['binds one of each', 'flips: sodium falls', 'water follows both'];
      words.forEach((wd, i) => {
        const q2 = popAt(age, 0.5 + i * 0.6);
        if (q2) pill(ctx, c, wd, 110 + i * 240, 494, { bg: [c.s2, c.s5, c.water][i], size: 15, ...q2 });
      });
      return;
    }
    if (run.busy) {
      const step = Math.min(5, Math.floor(run.move / 0.55));
      const words = st === S_DOUBLE
        ? ['the gut is sweeter', 'the gut is sweeter', 'the water turns', 'the water turns', 'going out', 'going out']
        : ['the carrier waits', 'binds one of each', 'flips: sodium falls', 'glucose rides in', 'out to the blood', 'water follows'];
      const q = popAt(this.age, 0);
      if (q) pill(ctx, c, words[step], L.centreX, L.verdictY, { bg: c.accent, size: 16, ...q });
      return;
    }
    pill(ctx, c, 'tap the glass', GLASS_X + 44, L.verdictY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    pill(ctx, c, DRINKS[run.drink].name, 476, L.verdictY, { bg: c.s2, size: 15 });
  }

  /** Beat 3: the chain, and the badge. */
  _drawNails(ctx, c, t, run) {
    const s = run.result;
    drawReadouts(ctx, c, { shown: { na: s.naG, gl: s.glG, water: s.water } });
    for (let i = 0; i < 3; i++) tick(ctx, c, readX(i) + 182, L.readY + 16, 10);
    const q = popAt(this.age, 0.2);
    if (q) pill(ctx, c, 'both, in exact amounts', L.centreX, L.verdictY, { bg: c.good, size: 17, ...q });
    let x = 74;
    CHAIN.forEach((wd, i) => {
      const q2 = popAt(this.age, 0.7 + i * 0.3);
      if (!q2) return;
      const r = pill(ctx, c, wd, x, 494, { bg: [c.s5, c.s2, c.water][i], size: 15, align: 'left', ...q2 });
      x = r.x0 + r.w;
      if (i < 2) {
        chainArrow(ctx, c, x + 18, 494, c.labelMuted);
        x += 36;
      }
    });
  }

  /** Beat 4: the recipe, the name, the number. */
  _drawKolkata(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, 'the recipe that worked', 30, 58, { bg: c.s2, size: 15, align: 'left' });
    pill(ctx, c, 'Kolkata \u00b7 the carrier came later', 650, 58, { bg: c.labelMuted, size: 14, align: 'right' });
    const q = popAt(this.age, 0.2);
    if (q) pill(ctx, c, 'Dilip Mahalanabis', L.centreX, 104, { bg: c.accent, size: 17, ...q });
    drawCellRow(ctx, c, { y: 130, n: 5, row: [] });
    const q2 = popAt(this.age, 0.7);
    if (q2) pill(ctx, c, 'the gut lining holds', L.centreX, 206, { bg: c.s3, size: 15, ...q2 });
    for (let i = 0; i < 3; i++) drawRecipeCard(ctx, c, 60 + i * 190, 232, 180, 156, i, this.age);
    const q3 = popAt(this.age, 1.2);
    if (q3) {
      ctx.save();
      ctx.globalAlpha *= q3.alpha;
      ctx.fillStyle = c.good;
      ctx.font = font(c, 800, 38, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('50 million+', L.centreX, 424);
      ctx.restore();
    }
    const q4 = popAt(this.age, 1.7);
    if (q4) pill(ctx, c, 'lives', L.centreX, 466, { bg: c.good, size: 16, ...q4 });
    drawShelf(ctx, c, 20, 660, 486);
  }
}

