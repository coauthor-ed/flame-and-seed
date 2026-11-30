/**
 * RiceByWeightScene - blk-l03-02-01-s02 (observe). The shopkeeper's trick on the
 * shop counter: weigh ten, weigh the sack, divide. Then the same bench, the same
 * three presses, with atoms on the pan and the balance's ghost twin.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens   - the Lens's own honesty card: this balance really weighs rice, the
 *              atom one is imaginary, and the atom weights are real all the same.
 *   1 Rice   - ten rice grains onto the pan, the sack on after them, the division.
 *   2 More   - dal and chickpeas, the same three presses, and the check: count a
 *              spoonful and see the two numbers agree to about a per cent.
 *   3 Atoms  - hydrogen sets the yardstick; carbon and oxygen are the learner's,
 *              and the count lands on thirty whatever they weigh.
 *
 * Canvas: grains landing in a dish, a sack lowered onto the pan, atoms sitting in
 * a jar under the ghost rim - continuous motion, so it comes to rest through
 * busy(). Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, alpha, mix, lighten, rr, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAY, GRAINS, GRAIN_IDS, elOf, elColor, drawBalance, drawAtomScale, drawSack, drawDish,
  drawTray, drawGrain, drawAtomDot, drawCoin, drawCoinStack, drawRecordCard, tickMark, crossMark, WeighApp,
  fmt, mass, u, SPOON_G, TOL,
} from './RiceByWeightKit.js';

const S_LENS = 0, S_RICE = 1, S_MORE = 2, S_ATOM = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_RICE, dwellMs: null }],
  [{ idx: S_MORE, dwellMs: null }],
  [{ idx: S_ATOM, dwellMs: null }],
];
/** s02 names only these three, so only these three stand on the bench. */
const ATOM_IDS = ['H', 'C', 'O'];
const AUTO_S = 0.7;    // the shopkeeper's own press, this long after beat 1 begins
const POP = { scale: 1, alpha: 1 };

export class RiceByWeightScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Counting by weighing on a shop counter. Ten rice grains weigh 0.3 grams, so one grain is 0.03 grams, and ' +
    'the 600 gram sack holds 20,000 grains. Dal: 250 divided by 0.05 is 5,000. Chickpeas: 400 divided by 0.1 is ' +
    '4,000. Counting a spoonful checks each answer to within about one per cent. With atoms the balance is ' +
    'imaginary, but hydrogen is set at 1, carbon at 12 and oxygen at 16, and a sack of thirty atoms always ' +
    'weighs thirty times one atom.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'Sample:', options: GRAIN_IDS.map((id) => ({ value: id, label: GRAINS[id].name })) },
    { type: 'select', id: 'element', label: 'Atom:', options: ATOM_IDS.map((s) => ({ value: s, label: elOf(s).name })) },
    { type: 'button', id: 'weigh', label: 'Weigh and divide' },
    { type: 'button', id: 'check', label: 'Count a spoonful' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new WeighApp();
    this._autoAt = -1;
    this._autoBeat = -1;
    this._runAge = -1;
    this._checkAge = -1;
    this._celebrated = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 20, y - 6, 40, 13, 6);
          g.fillStyle = mix(c.labelMuted, c.bgSurface, 0.15);
          g.fill();
          rr(g, x - 12, y - 15, 24, 8, 4);
          g.fillStyle = lighten(c.labelMuted, 0.3);
          g.fill();
        },
        text: 'this balance is real', sub: 'it really weighs the rice on it',
      },
      {
        icon: (g, x, y) => {
          g.save();
          g.setLineDash([4, 4]);
          g.lineWidth = 2.5;
          g.strokeStyle = c.accent;
          g.beginPath();
          g.arc(x, y, 13, 0, Math.PI * 2);
          g.stroke();
          g.restore();
          g.beginPath();
          g.arc(x, y, 3.4, 0, Math.PI * 2);
          g.fillStyle = c.accent;
          g.fill();
        },
        text: 'the atom balance is imaginary', sub: 'nobody has put one atom on a pan',
      },
      {
        icon: (g, x, y) => {
          for (const [dx, dy, r, col] of [[-11, 2, 5.5, c.s2], [2, -6, 8, c.s6], [12, 7, 6.5, c.s3]]) {
            g.beginPath();
            g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
            g.fillStyle = col;
            g.fill();
          }
        },
        text: 'the atom weights are real', sub: 'measured other ways, in u',
      },
    ];
  }

  // -- Beats ------------------------------------------------------------------

  enter(stage) {
    this._runAge = -1;
    this._checkAge = -1;
    this._celebrated = false;
    this._autoAt = -1;
    this._autoBeat = -1;
    this._app.stop();
    // Every beat owns its own numbers and its own tally: a lesson resumed
    // straight onto this beat must not arrive carrying a weighing - or a row of
    // ticks - from a beat nobody watched.
    this._app.clearTally();
    if (stage === S_ATOM) {
      this._app.kind = 'atom';
      this._app.el = 'H';
      this._app.resetNumbers();
      // the last beat is the learner's: nothing moves on its own
    } else {
      this._app.kind = 'grain';
      this._app.resetNumbers();
      if (stage === S_RICE) {
        this._app.sample = 'rice';
        this._app.resetNumbers();
        this._autoAt = AUTO_S;
        this._autoBeat = stage;   // the press is credited to the beat that set it
      }
    }
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'sample') return this.stage === S_ATOM;
    if (id === 'element') return this.stage !== S_ATOM;
    if (id === 'check') return this.stage === S_ATOM;
    return false;
  }

  isControlDisabled() { return this._app.busy; }

  getControlValue(id) {
    if (id === 'sample') return this._app.sample;
    if (id === 'element') return this._app.el;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample') { this._app.sample = value; this._app.resetNumbers(); }
    else if (id === 'element') { this._app.el = value; this._app.resetNumbers(); }
    else if (id === 'weigh') this._press();
    else if (id === 'check' && this._app.check()) this._checkAge = 0;
    this.requestUiUpdate?.();
  }

  _press() {
    if (this._app.start()) { this._runAge = 0; this._checkAge = -1; }
  }

  // -- Pointer ----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._app.busy) return;
    const atom = this.stage === S_ATOM;
    if (p.y > LAY.counter - 130 && p.y < LAY.counter + 40) {
      const i = LAY.sackX.findIndex((x) => Math.abs(p.x - x) < LAY.sackW / 2 + 10);
      if (i >= 0) {
        if (atom) { this._app.el = ATOM_IDS[i]; this._app.resetNumbers(); }
        else { this._app.sample = GRAIN_IDS[i]; this._app.resetNumbers(); }
        return;
      }
    }
    if (p.x > LAY.scaleX - 140 && p.x < LAY.scaleX + 140 && p.y > LAY.scaleY - 150 && p.y < LAY.counter) this._press();
  }

  // -- Frame ------------------------------------------------------------------

  update(d) {
    if (this._autoAt > 0) {
      this._autoAt -= d;
      if (this._autoAt <= 0) {
        this._autoAt = -1;
        if (this.stage === this._autoBeat) this._press();
        this._autoBeat = -1;
      }
    }
    if (this._app.advance(d) === 'divide') this._runAge = 0;
    if (this._runAge >= 0) this._runAge += d;
    if (this._checkAge >= 0) this._checkAge += d;
    const a = this._app;
    if (this.stage === S_ATOM && !this._celebrated && a.done.C && a.done.O) {
      this._celebrated = true;
      this.celebrate(LAY.scaleX, 250, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() {
    return this._app.busy || this._autoAt > 0 || this._checkAge >= 0;
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 6, 674, LAY.counter);
    this._drawShopWall(ctx, c);
    drawKabir(ctx, c, LAY.kabir.x, LAY.kabir.y, LAY.kabir.s, this._app.busy ? 'think' : 'proud', t);
    const atom = this.stage === S_ATOM;
    this._drawRow(ctx, c, t, atom);
    this._drawScale(ctx, c, t, atom);
    if (this.stage === S_LENS) return;
    this._drawCard(ctx, c, atom);
    this._drawChips(ctx, c, t, atom);
  }

  /** The shopkeeper's own shelf: a stack of coins and two standing beside it. */
  _drawShopWall(ctx, c) {
    drawShelf(ctx, c, 34, 306, 268);
    drawCoinStack(ctx, c, 108, 268, 5);
    drawCoin(ctx, c, 168, 250);
    drawCoin(ctx, c, 214, 250);
    drawCoin(ctx, c, 258, 250);
  }

  /** The row of three samples on the counter: grain sacks, or trays of atoms. */
  _drawRow(ctx, c, t, atom) {
    const a = this._app;
    LAY.sackX.forEach((x, i) => {
      const key = atom ? ATOM_IDS[i] : GRAIN_IDS[i];
      const sel = key === (atom ? a.el : a.sample);
      const done = !!a.done[key];
      if (atom) {
        const e = elOf(key);
        const col = elColor(c, key);
        drawTray(ctx, c, x, LAY.counter, LAY.sackW, 62);
        for (let k = 0; k < 6; k++) {
          drawAtomDot(ctx, c, key, x + ((k % 3) - 1) * 26, LAY.counter - 22 - Math.floor(k / 3) * 28, 10, t,
            { col, mood: 'happy' });
        }
        pill(ctx, c, e.name, x, LAY.counter + 27,
          { bg: sel ? col : c.labelMuted, size: 14, ...(popAt(this.age, 0.15 + i * 0.12) ?? POP) });
        if (done) tickMark(ctx, c, x + 32, LAY.counter - 84, 9, c.good);
      } else {
        const g = GRAINS[key];
        const col = c[g.col];
        drawSack(ctx, c, x, LAY.counter, LAY.sackW, LAY.sackH, {
          col: mix(c.wood, c.bgSurface, sel ? 0.28 : 0.5),
          contents: (g2, cx2, cy2) => {
            for (let k = 0; k < 7; k++) {
              drawGrain(g2, c, cx2 - 30 + jitterA(k + i * 9) * 60, cy2 - 6 - jitterB(k + i * 9) * 12, 6,
                { col, shape: g.shape, rot: (jitterB(k + i) - 0.5) * 1.4 });
            }
          },
        });
        pill(ctx, c, g.name, x, LAY.counter + 27,
          { bg: sel ? col : c.labelMuted, size: 14, ...(popAt(this.age, 0.15 + i * 0.12) ?? POP) });
        if (done) tickMark(ctx, c, x + 30, LAY.counter - LAY.sackH - 2, 9, c.good);
      }
      if (sel) {
        rr(ctx, x - 34, LAY.counter - 5, 68, 7, 4);
        ctx.fillStyle = c.accent;
        ctx.fill();
      }
    });
  }

  /** The balance, and whatever is on its pan. */
  _drawScale(ctx, c, t, atom) {
    const a = this._app;
    const x = LAY.scaleX, y = LAY.scaleY;
    const reading = a.phase === 0 ? a.tenU * a.tenK : a.phase === 1 ? a.bagU * a.bagK : (a.bagU || a.tenU);
    const pop = this._runAge >= 0 && this._runAge < 0.3 ? 1 - this._runAge / 0.3 : 0;
    if (atom) drawAtomScale(ctx, c, x, y, reading, { pop });
    else drawBalance(ctx, c, x, y, reading, { pop });
    pill(ctx, c, atom ? 'imaginary balance' : 'the shop balance', x, LAY.counter + 27,
      { bg: atom ? c.accent : c.labelMuted, size: 14 });
    drawDish(ctx, c, x, y - 2, 122);
    const lift = a.bagK;
    if (lift < 1) {
      for (let i = 0; i < a.landed; i++) {
        const gx = x + ((i % 5) - 2) * 23 + (jitterA(i) - 0.5) * 5;
        const gy = y - 10 - Math.floor(i / 5) * 12;
        if (atom) drawAtomDot(ctx, c, a.el, gx, gy, 7, t, { alpha: 1 - lift, mood: 'happy' });
        else {
          const g = GRAINS[a.sample];
          drawGrain(ctx, c, gx, gy, 5.5, {
            col: c[g.col], shape: g.shape, rot: (jitterB(i) - 0.5) * 1.6, alpha: 1 - lift,
          });
        }
      }
    }
    if (lift <= 0) return;
    const dy = -(1 - lift) * 84;
    if (atom) {
      const box = { x0: x - 56, x1: x + 56, y0: y - 88 + dy, y1: y + dy };
      for (let k = 0; k < 30; k++) {           // thirty, the number the card will report
        drawAtomDot(ctx, c, a.el, x + ((k % 6) - 2.5) * 16, box.y0 + 26 + Math.floor(k / 6) * 13, 6, t, { mood: 'happy' });
      }
      this._drawBellJar(ctx, c, box, lift);
    } else {
      const g = GRAINS[a.sample];
      drawSack(ctx, c, x, y + dy, 104, 84, {
        col: mix(c.wood, c.bgSurface, 0.28),
        contents: (g2, cx2, cy2) => {
          for (let k = 0; k < 6; k++) {
            drawGrain(g2, c, cx2 - 30 + jitterA(k + 3) * 60, cy2 - 4 - jitterB(k + 3) * 10, 6,
              { col: c[g.col], shape: g.shape, rot: (jitterB(k) - 0.5) * 1.4 });
          }
        },
      });
    }
  }

  /** The bell jar the atoms ride in: drawn, never weighed. */
  _drawBellJar(ctx, c, box, k) {
    const w = box.x1 - box.x0, r = w / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.4);
    ctx.beginPath();
    ctx.moveTo(box.x0, box.y1);
    ctx.lineTo(box.x0, box.y0 + r);
    ctx.arc(box.x0 + r, box.y0 + r, r, Math.PI, 0);
    ctx.lineTo(box.x1, box.y1);
    ctx.closePath();
    ctx.fillStyle = alpha(c.glass, 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha(c.glass, 0.85);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(box.x0 + r, box.y0 + r, r - 18, Math.PI * 1.12, Math.PI * 1.4);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.8);
    ctx.stroke();
    ctx.restore();
  }

  /** The record: the ten, one of them, the sack, the division, the answer. */
  _drawCard(ctx, c, atom) {
    const a = this._app;
    const rows = atom
      ? [['ten atoms', u(a.tenU), a.tenU > 0], ['one atom', u(a.oneU), a.oneU > 0], ['the jar', u(a.bagU), a.bagU > 0]]
      : [['the ten', mass(a.tenU), a.tenU > 0], ['one grain', mass(a.oneU), a.oneU > 0], ['the sack', mass(a.bagU), a.bagU > 0]];
    drawRecordCard(ctx, c, LAY.card, {
      rows,
      line: a.oneU > 0 && a.bagU > 0
        ? `${atom ? u(a.bagU) : mass(a.bagU)} \u00f7 ${atom ? u(a.oneU) : mass(a.oneU)}`
        : 'weigh it, then divide',
      big: a.count ? (atom ? String(a.count) : fmt(a.count)) : null,
      note: atom ? 'atoms in the jar' : 'grains in the sack',
      pop: this._runAge >= 0 && this._runAge < 0.35 ? 1.3 - (this._runAge / 0.35) * 0.3 : 1,
    });
  }

  /** The state, the sample, what to do next, and the check on the count. */
  _drawChips(ctx, c, t, atom) {
    const a = this._app;
    const name = atom ? elOf(a.el).name : GRAINS[a.sample].name;
    let state = 'ready: ten, sack, divide';
    let bg = c.warning;
    if (a.busy) {
      state = a.phase === 0 ? 'weighing the ten' : a.phase === 1 ? 'weighing the sack' : 'dividing';
    } else if (a.count) { state = `counted: ${atom ? a.count : fmt(a.count)}`; bg = c.good; }
    pill(ctx, c, state, 24, LAY.chipY, { bg, size: 15, align: 'left' });
    pill(ctx, c, atom ? `${name} atoms` : `${name} grains`, 24, LAY.chip2Y,
      { bg: atom ? elColor(c, a.el) : c[GRAINS[a.sample].col], size: 15, align: 'left' });
    if (!a.busy && !a.count) {
      pill(ctx, c, 'press weigh and divide', 24, LAY.hintY,
        { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.04 * Math.sin(t * 5) });
    }
    if (a.checked && this._checkAge >= 0) {
      const off = a.checkOff();
      const q = popAt(this._checkAge, 0) ?? POP;
      const at = 128 + pill(ctx, c, `spoonful of ${mass(SPOON_G)}: ${a.checked.spoon} grains \u2192 ${fmt(a.checked.scaled)}`,
        128, LAY.footY, { bg: c.raised, ink: c.label, size: 14, align: 'left', ...q }).w + 10;
      if (Math.abs(off) <= TOL) {
        pill(ctx, c, `agrees: ${off >= 0 ? '+' : ''}${off.toFixed(1)} %`, at, LAY.footY,
          { bg: c.good, size: 14, align: 'left', ...q });
      } else {
        crossMark(ctx, c, at + 10, LAY.footY, 9, c.bad);
        pill(ctx, c, `${off >= 0 ? '+' : ''}${off.toFixed(1)} % apart`, at + 28, LAY.footY,
          { bg: c.bad, size: 14, align: 'left', ...q });
      }
      return;
    }
    if (atom) {
      const next = !a.done.H ? 'weigh hydrogen first' : !a.done.C ? 'now carbon' : !a.done.O ? 'now oxygen' : 'thirty, every time';
      pill(ctx, c, next, 128, LAY.footY, { bg: a.done.O ? c.good : c.accent, size: 14, align: 'left' });
    } else if (this.stage === S_MORE && a.done.rice) {
      pill(ctx, c, 'now dal, then chickpeas', 128, LAY.footY,
        { bg: c.accent, size: 14, align: 'left', scale: 1 + 0.04 * Math.sin(t * 5) });
    }
  }
}

// Two fixed scatter values, so a grain never jumps about between frames.
function jitterA(i) { return ((Math.imul(i + 7, 2654435761) >>> 0) % 997) / 997; }
function jitterB(i) { return ((Math.imul(i + 19, 40503) >>> 0) % 991) / 991; }
