/**
 * FizzScene-labelled - blk-l03-01-01-s04 (explain). The slide's seven paragraphs,
 * one beat each: the balance holds while the bottle is sealed and drops when the
 * stopper comes off; the cut-away replays the same run as a re-gripping; the two
 * sides get their names; sugar in water is shown NOT to be one; the nail in
 * copper sulphate is; the atoms are the same before and after; and the five signs
 * a reaction shows.
 *
 * Beats (splitSteps counts 7):
 *   0 Mass    - sealed, the balance holds at 435.0 g through the whole fizz;
 *               then the stopper lifts and it falls to 432.4 g: 2.6 g left.
 *   1 Cutaway - nimbu and soda magnified: six atoms carried across, two
 *               hydrogens, a carbon and three oxygens, ending as one water
 *               molecule and one carbon dioxide molecule.
 *   2 Names   - the same run again, with the two sides named: reactants, then
 *               products.
 *   3 Sugar   - two whole glucose rings drift apart, every bond still in place.
 *   4 Nail    - iron into the liquid, copper onto the nail; pink nail, and the
 *               blue pales to the green of iron dissolved in it.
 *   5 Same    - the three runs side by side, each with its own atom tally.
 *   6 Signs   - the five signs you can see, revealed one at a time.
 *
 * Canvas: the stopper lifting, the reading dropping, atoms flying to new grips
 * and five sign animations all need a frame loop; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, rr, font, mix, alpha, W } from '../shared/StoryKit.js';
import { grams, drawBalance } from '../shared/LabKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Bottle, ReGrip, SEALED_G, CO2_G, NAIL_G, NAIL_GAIN, BEAKER_G,
  drawLog, drawSign, signChip, SIGN_KEYS,
} from './FizzKit.js';

const S_MASS = 0, S_CUT = 1, S_NAMES = 2, S_SUGAR = 3, S_NAIL = 4, S_SAME = 5, S_SIGNS = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_MASS, dwellMs: null }],
  [{ idx: S_CUT, dwellMs: null }],
  [{ idx: S_NAMES, dwellMs: null }],
  [{ idx: S_SUGAR, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
  [{ idx: S_SIGNS, dwellMs: null }],
];

const clamp = (v) => Math.max(0, Math.min(1, v));
const CHIP_Y = 20;
const RIG = { cx: 196, top: 50, w: 124, h: 96, shelfY: 200, s: 0.7 };
const KABIR = { x: 56, y: 198, s: 0.42 };
const LOGCARD = { x: 316, y: 36, w: 352 };
const PANEL = { x: 12, y: 208, w: 656, h: 300 };
/** The sealed run, then the open one: the whole of what Kabir saw. */
const MASS_PHASES = [['sealed', 5.4], ['open', 4.8]];
const SIDE_X = [12, 234, 456];
const SIDE = { w: 212, h: 330, y: 90 };
const TILE_W = 118, TILE_GAP = 16.5, TILE_Y = 126, TILE_H = 232;
const SIDES = [
  { mix: 'nimbu', name: 'nimbu + soda', grips: 'new grips', col: 's3' },
  { mix: 'sugar', name: 'sugar in water', grips: 'no new grips', col: 'labelMuted' },
  { mix: 'nail', name: 'the nail', grips: 'new grips', col: 's3' },
];

export class FizzSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A sealed bottle of nimbu and soda is weighed at 435.0 grams, the fizz is run, and the balance does not move at ' +
    'all: the gas has mass and it is still inside. Take the stopper off and the reading falls to 432.4 grams, because ' +
    '2.6 grams of carbon dioxide has left - mass leaving, not mass vanishing. In the cut-away the same run carries six ' +
    'atoms across, two hydrogens, a carbon and three oxygens, and they end up as one water molecule and one carbon ' +
    'dioxide molecule; the two sides are the reactants and the products. Sugar in water is not a reaction: the ' +
    'glucose molecules drift apart whole with every bond in place. The nail in copper sulphate is one: iron leaves the ' +
    'nail for the liquid, copper leaves the liquid for the nail, the nail turns the pink of copper and the blue liquid ' +
    'pales to the green of iron dissolved in it. The atoms are the same before and after every time; only who holds ' +
    'whom changes.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Play it again' },
    { type: 'button', id: 'signs', label: 'Show the signs' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bottle = new Bottle(7);
    this._cut = new ReGrip('nimbu');
    this._sides = SIDES.map((s) => new ReGrip(s.mix));
    this._sides[0].escapes = false;
    this._phase = 0;
    this._phaseT = 0;
    this._shown = SEALED_G;
    this._signs = 0;
    this._signGo = false;
    this._won = -1;
  }

  enter(stage) {
    this._phase = 0;
    this._phaseT = 0;
    this._shown = SEALED_G;
    this._won = -1;
    const mix = stage === S_SUGAR ? 'sugar' : stage === S_NAIL ? 'nail' : 'nimbu';
    this._bottle.reset(mix, true);
    this._bottle.run();
    // Both cut-aways belong to the beat on screen, so reset all of them on
    // every beat. Resetting only the ones a stage draws leaves the others
    // holding whatever an earlier beat put in them, and a resumed lesson then
    // lands on a panel showing the mix and progress of a run two beats back.
    this._cut.setMix(mix);
    this._cut.escapes = stage === S_CUT || stage === S_NAMES;
    this._cut.run();
    this._sides.forEach((r, i) => { r.setMix(r.mix); r.escapes = i !== 0; });
    if (stage === S_SAME) this._sides.forEach((r) => r.run());
    if (stage === S_SIGNS) { this._signs = 0; this._signGo = false; }
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (id === 'signs') return this.stage !== S_SIGNS;
    return this.stage === S_SIGNS;
  }

  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'signs') { this._signs = 0; this._signGo = true; this.requestUiUpdate?.(); return; }
    this.enter(this.stage);
  }

  update(d) {
    if (this._cut.step(d) === 'done' && this._won < 0 && this.stage !== S_SIGNS) this._win();
    for (const r of this._sides) r.step(d);
    if (this.stage === S_SAME && this._won < 0 && !this._sides.some((r) => r.running)) this._win();
    // The chips have all popped by 1.2 s and the confetti is gone by then, so
    // the clock stops there: a counter that never stops is a scene that never rests.
    if (this._won >= 0 && this._won < 1.2) this._won += d;
    if (this.stage === S_SIGNS) {
      if (this._signGo) this._signs = Math.min(SIGN_KEYS.length, this._signs + d / 0.6);
      return;
    }
    this._bottle.step(d);
    if (this.stage !== S_MASS) return;
    // The one scripted sequence in the lesson: sealed, then open. The clock
    // lands exactly on each phase's length, so the scene rests the same way
    // twice and the same probe sees the same numbers.
    const cap = MASS_PHASES[this._phase][1];
    if (this._phaseT < cap) this._phaseT = Math.min(cap, this._phaseT + d);
    if (this._phase === 0 && this._phaseT >= MASS_PHASES[0][1]) {
      this._phase = 1;
      this._phaseT = 0;
      this._bottle.setSealed(false);
      this._bottle.run();
    }
    const u = this._phase === 0 ? 0 : clamp(this._phaseT / MASS_PHASES[1][1]);
    // The number on the display steps down like a real 0.1 g balance, and is
    // held between steps: a readout that changes every frame is unreadable.
    this._shown = SEALED_G - CO2_G * Math.round(u * 10) / 10;
  }

  _win() {
    this._won = 0;
    this.celebrate(this.stage === S_SAME ? W / 2 : PANEL.x + PANEL.w / 2, 320, 30);
  }

  busy() {
    if (this.stage === S_SIGNS) return this._signGo && this._signs < SIGN_KEYS.length;
    if (this.stage === S_SAME) return this._sides.some((r) => r.running);
    if (this.stage === S_MASS) return this._phase === 0 || this._phaseT < MASS_PHASES[1][1];
    return this._cut.running || this._bottle.running;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SAME) return this._drawSame(ctx, c, t);
    if (this.stage === S_SIGNS) return this._drawSigns(ctx, c, t);
    drawShelf(ctx, c, 12, 300, RIG.shelfY);
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, this._mood(), t);
    this._bottle.draw(ctx, c, t, { cx: RIG.cx, top: RIG.top, w: RIG.w, h: RIG.h });
    drawBalance(ctx, c, RIG.cx, RIG.top + RIG.h, this._reading(), { s: RIG.s, pop: this._phase === 1 ? 1 : 0 });
    if (this.stage === S_MASS) this._readings(ctx, c);
    else {
      this._cut.draw(ctx, c, t, PANEL);
      if (this.stage === S_NAMES) this._names(ctx, c, t);
    }
    drawLog(ctx, c, LOGCARD.x, LOGCARD.y, LOGCARD.w, 'your record', this._rows(), this._verdict());
    this._chips(ctx, c);
  }

  _mood() {
    if (this._won >= 0) return 'proud';
    return this._phase || this._cut.running ? 'oops' : 'think';
  }

  _reading() { return this.stage === S_MASS ? this._shown : this._bottle.reading; }

  // -- beat 0: the two readings, and the 2.6 g that walked out --------------------
  _readings(ctx, c) {
    const x = PANEL.x, y = PANEL.y, w = PANEL.w, h = PANEL.h;
    drawCard(ctx, c, x + 8, y + 8, w - 16, h - 16);
    pill(ctx, c, 'the balance, twice', x + 28, y + 30, { bg: c.labelMuted, size: 15, align: 'left' });
    const row = (ry, label, val, col) => {
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 18);
      ctx.fillText(label, x + 34, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = col;
      ctx.font = font(c, 800, 38, true);
      ctx.fillText(grams(val), x + w - 40, ry);
      ctx.textAlign = 'left';
    };
    row(y + 92, 'sealed, through the fizz', SEALED_G, c.good);
    const open = this._phase ? popAt(this._phaseT, 0.3) : null;
    if (open) pill(ctx, c, `\u2212 ${grams(CO2_G)}: the gas left`, x + w / 2, y + 148, { bg: c.warning, size: 16, ...open });
    row(y + 206, 'stopper off', this._shown, this._phase ? c.warning : c.labelMuted);
    const done = popAt(this._won, 0);
    if (done) pill(ctx, c, 'left the bottle, did not vanish', x + w / 2, y + 264, { bg: c.good, size: 16, ...done });
  }

  // -- beat 2: the two sides, named ---------------------------------------------
  _names(ctx, c, t) {
    const p = this._cut.p;
    const a = popAt(p, 0.06);
    if (a) pill(ctx, c, 'reactants', PANEL.x + 78, PANEL.y + 44, { bg: c.s5, size: 15, ...a });
    if (p < 0.62) return;
    const b = popAt(p, 0.66);
    if (b) pill(ctx, c, 'products', PANEL.x + PANEL.w - 84, PANEL.y + 44, { bg: c.s3, size: 15, ...b });
    const q = popAt(p, 0.9);
    if (q) pill(ctx, c, 'the same 6 atoms', PANEL.x + PANEL.w - 14, PANEL.y + 14, { bg: c.good, size: 15, align: 'right', ...q });
  }

  // -- beat 5: the three runs, side by side -------------------------------------
  _drawSame(ctx, c, t) {
    pill(ctx, c, 'the same three runs, side by side', W / 2, 52, { bg: c.labelMuted, size: 16 });
    SIDES.forEach((s, i) => {
      const r = this._sides[i];
      const box = { x: SIDE_X[i], y: SIDE.y, w: SIDE.w, h: SIDE.h };
      r.draw(ctx, c, t, box, { title: s.name, legend: false, tags: false });
      const at = this._won < 0 ? -1 : this._won;
      const g = popAt(at, 0.2 + i * 0.16);
      if (g) pill(ctx, c, s.grips, box.x + box.w / 2, SIDE.y + SIDE.h - 22, { bg: c[s.col], size: 15, ...g });
      const q = popAt(at, 0.05 + i * 0.16);
      if (q) pill(ctx, c, r.tally(true), box.x + box.w - 12, box.y + 44, { bg: c.good, size: 14, align: 'right', ...q });
    });
    const w = popAt(this._won, 0.1);
    if (w) pill(ctx, c, 'same atoms, new grips', W / 2, 462, { bg: c.accent, size: 17, ...w });
  }

  // -- beat 6: the five signs -----------------------------------------------------
  _drawSigns(ctx, c, t) {
    const n = SIGN_KEYS.length;
    pill(ctx, c, 'five signs, one meaning', W / 2, 68, { bg: c.labelMuted, size: 16 });
    SIGN_KEYS.forEach((k, i) => {
      const x = 12 + i * (TILE_W + TILE_GAP);
      const on = this._signs >= i + 1;
      const q = popAt(this._signs - i, 0);
      const s = q ? Math.min(1.06, q.scale) : 1;
      const a = q ? Math.max(0, Math.min(1, (this._signs - i) * 2.5)) : 0;
      ctx.save();
      ctx.globalAlpha *= a;
      rr(ctx, x + 4, TILE_Y + 6, TILE_W, TILE_H, 11);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.35);
      ctx.fill();
      rr(ctx, x, TILE_Y + 2, TILE_W, TILE_H, 11);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.6);
      ctx.fill();
      ctx.strokeStyle = on ? alpha(c.accent, 0.5) : mix(c.bgDeep, c.raised, 0.6);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      if (!on) {
        pill(ctx, c, '?', x + TILE_W / 2, TILE_Y + TILE_H / 2, { bg: c.labelMuted, size: 22 });
        return;
      }
      drawSign(ctx, c, k, x + TILE_W / 2, TILE_Y + 74, s, t, Math.min(1, (this._signs - i) * 1.4));
      const parts = signChip(k).split('|');
      parts.forEach((txt, li) => {
        pill(ctx, c, txt, x + TILE_W / 2, TILE_Y + TILE_H - 40 + li * 26, { bg: c.accent, size: 15 });
      });
    });
    if (this._signs < n) {
      const q = popAt(this._signs, 0);
      pill(ctx, c, 'press show the signs', W / 2, 420, { bg: c.accent, size: 17, scale: 1 + 0.05 * Math.sin(t * 5), ...(q || {}) });
    } else {
      const w = popAt(this._signs, 0.3);
      if (w) pill(ctx, c, 'any of these: grips have changed', W / 2, 420, { bg: c.good, size: 16, ...w });
    }
  }

  _rows() {
    const s = this.stage;
    if (s === S_CUT || s === S_NAMES) return [['atoms before', '6'], ['atoms after', '6'], ['the gas', grams(CO2_G), 'good']];
    if (s === S_SUGAR) return [['sugar in', grams(10.0)], ['water', grams(250.0), 'good']];
    if (s === S_NAIL) return [['nail, after', grams(NAIL_G + NAIL_GAIN), 'good'], ['beaker, after', grams(BEAKER_G - NAIL_GAIN)]];
    if (s === S_SAME) return [['fizz', '6 atoms, both sides'], ['sugar', 'no new grips'], ['nail', '5 atoms, both sides']];
    return [['sealed', grams(SEALED_G), 'good'], ['open', grams(this._shown), this._phase ? 'warning' : null]];
  }

  _verdict() {
    const s = this.stage;
    if (s === S_CUT || s === S_NAMES) return ['made, not hidden', 'accent'];
    if (s === S_SUGAR) return ['no new substance', 'accent'];
    if (s === S_NAIL) return ['iron for copper', 'good'];
    if (s === S_SAME) return ['same atoms, every time', 'good'];
    if (s === S_MASS) return this._phase ? ['left the bottle, not vanished', 'good'] : ['sealed: nothing leaves', 'good'];
    return null;
  }

  _chips(ctx, c) {
    const head = {
      [S_MASS]: 'sealed, then open', [S_CUT]: 'one run, magnified', [S_NAMES]: 'the two sides',
      [S_SUGAR]: 'sugar in water', [S_NAIL]: 'the nail', [S_SAME]: 'all three', [S_SIGNS]: 'what you can see',
    }[this.stage];
    let px = 12;
    px += pill(ctx, c, head, px, CHIP_Y, { bg: c.labelMuted, size: 15, align: 'left' }).w + 8;
    if (this.stage === S_CUT) {
      px += pill(ctx, c, 'the gas is made, not released', px, CHIP_Y, { bg: c.s1, size: 15, align: 'left' }).w + 8;
    }
    if (this.stage === S_SUGAR) {
      pill(ctx, c, 'every bond still in place', px + 4, CHIP_Y, { bg: c.s1, size: 15, align: 'left' });
    }
    if (this.stage === S_NAIL) {
      pill(ctx, c, 'pink nail, green liquid', px + 4, CHIP_Y, { bg: c.s1, size: 15, align: 'left' });
    }
  }
}
