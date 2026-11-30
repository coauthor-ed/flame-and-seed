/**
 * FizzScene - blk-l03-01-01-s03 (observe). Four runs on one bench: nimbu and
 * soda sealed, the same run with the stopper off, sugar in water, and an iron
 * nail in copper sulphate. Each run plays twice, once at real size on Ajji's
 * balance and once in the cut-away, where the atoms let go of some shared pairs
 * and take others.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens    - the bottle and balance are real-sized; the cut-away is 100
 *               million times bigger and a trillion times slower; bonds are
 *               shared pairs, not sticks; the grey gas has no colour.
 *   1 Sealed  - run nimbu and soda sealed. The balance does not move, though a
 *               gas was made. The learner's beat: Run.
 *   2 Open    - take the stopper off and run again. The reading drops by the
 *               mass of the gas that leaves.
 *   3 Sugar   - sugar and water. The molecules drift apart whole: not a
 *               reaction. The cut-away gets the whole bench.
 *   4 Nail    - the nail in copper sulphate. Iron goes into the liquid, copper
 *               comes out onto the nail, and the blue pales to the green of
 *               iron dissolved in it.
 *
 * Canvas: fizzing liquid, a stopper lifting, copper growing on a nail and atoms
 * flying to new grips are all continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, darken } from '../shared/StoryKit.js';
import { grams, drawBalance } from '../shared/LabKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Bottle, ReGrip, MIXES, SEALED_G, CO2_G, SUGAR_G, NAIL_G, NAIL_GAIN, BEAKER_G,
  drawLog, drawBigVessel,
} from './FizzKit.js';

const S_LENS = 0, S_SEALED = 1, S_OPEN = 2, S_SUGAR = 3, S_NAIL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SEALED, dwellMs: null }],
  [{ idx: S_OPEN, dwellMs: null }],
  [{ idx: S_SUGAR, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
];

const CHIP_Y = 20;
const RIG = { cx: 196, top: 50, w: 124, h: 96, shelfY: 200, s: 0.7 };
const KABIR = { x: 56, y: 198, s: 0.42 };
const LOGCARD = { x: 316, y: 36, w: 352 };
const PANEL = { x: 12, y: 208, w: 656, h: 300 };
/** What each beat asks for, and the hint chip that says so. */
const BEATS = {
  [S_SEALED]: { mix: 'nimbu', sealed: true, hint: 'run it, sealed' },
  [S_OPEN]: { mix: 'nimbu', sealed: true, hint: 'open the bottle, then run' },
  [S_SUGAR]: { mix: 'sugar', sealed: true, hint: 'run sugar and water' },
  [S_NAIL]: { mix: 'nail', sealed: true, hint: 'run the nail' },
};

export class FizzScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Four runs on one bench. Nimbu and soda sealed: the balance does not move at all, even though a gas was made, ' +
    'because the sealed bottle keeps it. Take the stopper off and run again and the reading drops by 2.6 grams, the ' +
    'mass of the carbon dioxide that left. Sugar in water is not a reaction: the molecules drift apart with every ' +
    'bond still in place. An iron nail in copper sulphate is one: iron atoms go into the liquid, copper comes out ' +
    'onto the nail, the nail turns the pink of copper and the blue liquid pales to the green of iron dissolved in it.';

  static CONTROLS = [
    { type: 'select', id: 'mix', label: 'Mix:', options: [
      { value: 'nimbu', label: 'nimbu + soda' },
      { value: 'vinegar', label: 'vinegar + soda' },
      { value: 'nail', label: 'nail + copper sulphate' },
      { value: 'sugar', label: 'sugar + water' },
    ] },
    { type: 'select', id: 'lid', label: 'Bottle:', options: [
      { value: 'sealed', label: 'sealed' },
      { value: 'open', label: 'open' },
    ] },
    { type: 'button', id: 'go', label: 'Run' },
    { type: 'button', id: 'cuton', label: 'Cut-away: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'cutoff', label: 'Cut-away: OFF', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bottle = new Bottle(7);
    this._cut = new ReGrip('nimbu');
    this.mode = 'cuton';
    this._cutOn = true;
    this._ran = false;          // this beat's run has played out
    this._log = [];
    this._verdict = null;
    this._pop = 0;
    this._won = false;
    this._verdictAge = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
        g.fillStyle = darken(c.labelMuted, 0.1); g.fill();
        g.fillStyle = c.glass; g.fillRect(x - 8, y - 2, 16, 8);
      }, text: 'bottle and balance: real size', sub: 'the reading is in grams' },
      { icon: (g, x, y) => {
        g.strokeStyle = c.accent; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(x + 9, y + 9); g.lineTo(x + 15, y + 15); g.stroke();
      }, text: 'cut-away: 100 million \u00d7 bigger', sub: 'and a trillion \u00d7 slower' },
      { icon: (g, x, y) => {
        g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x + 12, y);
        g.strokeStyle = c.wood; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
        g.fillStyle = c.warning;
        g.beginPath(); g.arc(x - 5, y, 4, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(x + 5, y, 4, 0, Math.PI * 2); g.fill();
      }, text: 'a bond is a shared pair', sub: 'not a stick between two balls' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y - 3, 10, 0, Math.PI * 2);
        g.fillStyle = c.labelMuted; g.fill();
      }, text: 'the gas is drawn grey', sub: 'real carbon dioxide has no colour' },
    ];
  }

  enter(stage) {
    const b = BEATS[stage];
    this._log = [];
    this._verdict = null;
    this._ran = false;
    this._pop = 0;
    if (!b) return;
    this._bottle.reset(b.mix, true);
    this._cut.setMix(b.mix);
    this._cut.escapes = false;
    this._log.push(['before', grams(this._bottle.total)]);
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'mix') return this.stage === S_SEALED || this.stage === S_OPEN;
    if (id === 'lid') return this.stage !== S_OPEN;
    return false;
  }

  isControlDisabled() { return this._bottle.running || this._cut.running; }

  getControlValue(id) {
    if (id === 'mix') return this._bottle.mix;
    if (id === 'lid') return this._bottle.sealed ? 'sealed' : 'open';
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'mix') {
      this._bottle.setMix(value);
      this._cut.setMix(value);
      this._log = [['before', grams(this._bottle.total)]];
      this._verdict = null;
      this._ran = false;
      this._pop = 0;
      this._verdictAge = -1;
    } else if (id === 'lid') {
      this._bottle.setSealed(value === 'sealed');
      this._cut.escapes = !this._bottle.sealed;
    } else if (id === 'go') {
      this._run();
    } else if (id === 'cuton' || id === 'cutoff') {
      this.mode = id;
      this._cutOn = id === 'cuton';
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this.isControlDisabled()) return;
    // Tapping the balance reading runs it again, like the control-bar button.
    if (p.y > RIG.top && p.y < RIG.shelfY + 10 && p.x > RIG.cx - 130 && p.x < RIG.cx + 130) this._run();
  }

  _run() {
    if (this._bottle.running || this._cut.running) return;
    this._bottle.run();
    this._cut.escapes = !this._bottle.sealed;
    this._cut.run();
    this._ran = false;
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._pop > 0) this._pop = Math.max(0, this._pop - d * 2.6);
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._bottle.step(d) === 'run') this._pop = 1;
    if (this._cut.step(d) !== 'done') return;
    if (this._ran) return;
    this._ran = true;
    this._logRun();
    this._celebrate();
  }

  /** The record: what the balance said, and what that means for the lesson. */
  _logRun() {
    const b = this._bottle;
    const mix = b.mix;
    if (mix === 'nail') {
      this._log.push(['nail alone, after', `${grams(NAIL_G + NAIL_GAIN * b.settled)}`, b.settled > 0.9 ? 'good' : null]);
      this._log.push(['beaker, after', grams(BEAKER_G - NAIL_GAIN * b.settled)]);
      this._verdict = ['iron for copper: a swap', b.settled > 0.9 ? 'good' : 'labelMuted'];
    } else if (mix === 'sugar') {
      this._log.push(['sugar in', grams(SUGAR_G)]);
      this._log.push(['bottle + water', grams(b.total)]);
      this._verdict = ['no new substance', 'accent'];
    } else if (b.sealed) {
      this._log.push(['sealed, after', grams(b.total), 'good']);
      this._verdict = ['no change: the gas stayed in', 'good'];
    } else {
      this._log.push(['open, after', grams(b.total - CO2_G), 'warning']);
      this._verdict = [`${grams(CO2_G)} of gas left`, 'warning'];
    }
    this._verdictAge = 0;
  }

  _celebrate() {
    const b = this._bottle;
    const mix = b.mix;
    const big = mix === 'nimbu' || mix === 'vinegar' ? b.sealed : false;
    if (big && !this._won) {
      this._won = true;
      this.celebrate(PANEL.x + PANEL.w / 2, 300, 34);
    } else {
      this.celebrate(150, 120, 14);
    }
  }

  busy() { return this._bottle.running || this._cut.running; }

  /** Kabir watches the balance: baffled that it will not move, pleased after. */
  _mood() {
    if (!this._ran) return 'think';
    return this._bottle.sealed && this._bottle.mix !== 'sugar' ? 'oops' : 'proud';
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 300, RIG.shelfY);
    if (this.stage === S_LENS) return;          // the card covers the bench
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, this._mood(), t);
    if (this._cutOn) {
      this._bottle.draw(ctx, c, t, { cx: RIG.cx, top: RIG.top, w: RIG.w, h: RIG.h });
      drawBalance(ctx, c, RIG.cx, RIG.top + RIG.h, this._bottle.reading, { s: RIG.s, pop: this._pop });
    }
    if (this._cutOn) this._cut.draw(ctx, c, t, PANEL);
    else drawBigVessel(ctx, c, t, this._bottle, PANEL, { pop: this._pop });
    this._record(ctx, c);
    this._chips(ctx, c, t);
  }

  /** The running record, so two runs can be compared. */
  _record(ctx, c) {
    drawLog(ctx, c, LOGCARD.x, LOGCARD.y, LOGCARD.w, 'your record', this._log, this._verdict);
  }

  _chips(ctx, c, t) {
    const b = this._bottle;
    let px = 12;
    px += pill(ctx, c, `${MIXES[b.mix].label} \u00b7 ${b.sealed ? 'sealed' : 'open'}`, px, CHIP_Y,
      { bg: b.sealed ? c.labelMuted : c.warning, size: 15, align: 'left' }).w + 8;
    const hint = BEATS[this.stage]?.hint;
    if (hint && !this._ran) {
      const q = popAt(this.age, 0.35);
      pill(ctx, c, hint, px + 4, CHIP_Y,
        { bg: c.accent, size: 15, align: 'left', scale: q ? q.scale : 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this._cutOn && this._ran) {
      const q = popAt(this._verdictAge, 0);
      if (q) pill(ctx, c, this._cut.tally(), PANEL.x + PANEL.w - 12, PANEL.y + 14,
        { bg: c.good, size: 15, align: 'right', ...q });
      // An open bottle empties the cut-away: say so, or the empty panel is a mystery.
      if (q && this._cut.escapes && this._bottle.spec.fizz > 0) {
        pill(ctx, c, 'the gas left', PANEL.x + 12, PANEL.y + PANEL.h - 16,
          { bg: c.warning, size: 15, align: 'left', ...popAt(this._verdictAge, 0.3) });
      }
    }
  }
}
