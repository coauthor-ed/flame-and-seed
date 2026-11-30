/**
 * BurnOMeterScene (preset: preview-co2) - blk-l04-02-03-s06 (what-if). Kabir wants
 * to burn the carbon dioxide now. Ajji says that one gets its own day. Turn the
 * dial to put the carbon dioxide on the spoon, then try to light it: the burner
 * declines, the water does not move, and the carbon's score never leaves +4.
 *
 * Beats (three STEP blocks, splitSteps() counts 3):
 *   0 setup  - the shelf and the cold, fogging spoon. Controls hidden: the
 *              prediction has to be committed first. A chip asks for it.
 *   1 run    - the dial: carbon dioxide on the spoon OFF / ON. OFF puts an ordinary
 *              gram of wax on the spoon and the burner lights it; ON swaps in the
 *              carbon dioxide and "Light it" strikes a match that dies on the fuel.
 *   2 nails  - the reading stays on screen with the takeaway chips. The dial stays
 *              live, and the chips stay a prompt until a burn has actually landed.
 *
 * Canvas: the match flare, the warming water and the dead spark are motion; the
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawFlame, font, mix, rr } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  CO2, fuelById, fallOf, riseOf, endTemp, scoreText, drawCup, drawFuel, drawLadder, drawCO2Spoon,
  drawCardBox, drawTherm, pop, kjText, T0, SCORE_TOP,
} from './BurnOKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const CUP = { x: 116, y: 66, w: 160, h: 122 };
const HOLDER = { x: 196, y: 240 };
const SHELF_Y = 286;
const CARD = { x: 336, y: 30, w: 328, h: 232 };
const LAD = { x0: 356, x1: 636, y: 112, h: 14 };

const P_IDLE = 'idle', P_STRIKE = 'strike', P_BURN = 'burn', P_DEAD = 'dead', P_OUT = 'out';
const STRIKE_S = 0.45, BURN_S = 2.6, DEAD_S = 0.8, OUT_S = 0.7;

export class BurnOMeterScenePreviewCo2 extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTINUOUS = false;   // comes to rest: see busy()
  static ARIA_LABEL =
    'A burner, a cup of water and a spoon, with a dial that puts carbon dioxide on the spoon. With the dial off there ' +
    'is a gram of wax: the match lights it, the water warms from 20 to 64 degrees and the reading is 46 kilojoules per ' +
    'gram. With the dial on there is carbon dioxide instead: the match flares, the spark dies on the fuel, the water ' +
    'never warms and the reading is 0. Its carbon already sits at plus 4, the top of the scoreboard, so there are no ' +
    'points left to fall.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Carbon dioxide on the spoon: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Carbon dioxide on the spoon: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'light', label: 'Light it' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._co2 = false;
    this._phase = P_IDLE;
    this._rt = 0;
    this._spark = 0;
    this._lit = 0;
    this._walk = 0;
    this._temp = T0;
    this._shown = T0;
    this._hold = 0;
    this._verdictAge = -1;
  }

  enter(stage) {
    if (stage !== S_SETUP) return;          // the attempt carries into the nails beat
    this.mode = 'off';
    this._dialled = false;
    this._co2 = false;
    this._reset();
    this.requestUiUpdate?.();
  }

  _reset() {
    this._phase = P_IDLE;
    this._rt = 0;
    this._spark = 0;
    this._lit = 0;
    this._walk = 0;
    this._temp = T0;
    this._shown = T0;
    this._hold = 0;
    this._verdictAge = -1;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._attempting(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._co2 = id === 'on';
      this._reset();
    } else if (id === 'light') {
      this._phase = P_STRIKE;
      this._rt = 0;
      this._spark = 0;
    }
    this.requestUiUpdate?.();
  }

  _attempting() { return this._phase !== P_IDLE && this._phase !== P_OUT; }
  _busyNow() { return this._phase !== P_IDLE; }

  _f() { return this._co2 ? CO2 : fuelById('wax'); }

  update(d) {
    this._lit = Math.max(0, this._lit - d * 2.2);
    if (this._phase === P_IDLE) return;
    this._rt += d;
    if (this._phase === P_STRIKE) {
      this._spark = Math.min(1, this._rt / STRIKE_S);
      if (this._rt >= STRIKE_S) { this._rt -= STRIKE_S; this._phase = this._co2 ? P_DEAD : P_BURN; }
    } else if (this._phase === P_BURN) {
      const u = Math.min(1, this._rt / BURN_S);
      this._walk = u;
      this._temp = T0 + riseOf(fuelById('wax')) * (u * u * (3 - 2 * u));
      if (this._rt >= BURN_S) {
        this._rt -= BURN_S;
        this._temp = endTemp(fuelById('wax'));
        this._phase = P_OUT;
        this._verdictAge = this.age;
      }
    } else if (this._phase === P_DEAD) {
      this._spark = Math.max(0, 1 - this._rt / DEAD_S);
      if (this._rt >= DEAD_S) {
        this._rt -= DEAD_S;
        this._phase = P_OUT;
        this._verdictAge = this.age;
        // The discovery, not the button press: its carbon has nothing left to give.
        if (this._co2) this.celebrate(HOLDER.x, HOLDER.y - 40, 24);
      }
    } else if (this._phase === P_OUT && this._rt >= OUT_S) {
      this._rt -= OUT_S;
      this._phase = P_IDLE;
    }
    this._hold -= d;
    if (this._hold <= 0) { this._shown = Math.round(this._temp); this._hold = 0.5; }
  }

  busy() { return this._busyNow(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._bench(ctx, c, t);
    drawShelf(ctx, c, 16, 664, SHELF_Y);
    this._card(ctx, c);
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.45);
      if (q) pill(ctx, c, 'predict: kJ per gram?', 340, 486, { bg: c.warning, size: 16, ...q });
      return;
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 486, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The bench: the cup, the holder, Kabir, and the match. */
  _bench(ctx, c, t) {
    const f = this._f();
    const hot = Math.max(0, Math.min(1, (this._temp - T0) / 55));
    drawCup(ctx, c, CUP.x, CUP.y, CUP.w, CUP.h, 0.62, hot, t);
    drawTherm(ctx, c, 302, 68, 112, Math.max(0, Math.min(1, (this._shown - T0) / 55)), mix(c.water, c.bad, hot));
    pill(ctx, c, `${this._shown} \u00b0C`, 302, 216, { bg: c.broth, size: 15 });
    if (this._co2) {
      drawCO2Spoon(ctx, c, HOLDER.x, HOLDER.y, t);
      pill(ctx, c, '1.0 g of gas', HOLDER.x, 266, { bg: c.labelMuted, size: 14 });
    } else {
      drawFuel(ctx, c, f, HOLDER.x, HOLDER.y, t, { lit: this._lit });
      pill(ctx, c, '1.0 g of wax', HOLDER.x, 266, { bg: c.labelMuted, size: 14 });
    }
    // The match, striking: a flare, then either a flame that lives or a spark that dies.
    if (this._phase === P_STRIKE || this._phase === P_BURN || this._phase === P_DEAD) {
      const mx = HOLDER.x + 56, my = HOLDER.y - 44;
      const u = this._phase === P_STRIKE ? Math.min(1, this._rt / STRIKE_S) : 1;
      drawFlame(ctx, c, mx, my, 0.5 + 0.3 * u, t);
      if (this._phase === P_DEAD) {
        const v = Math.max(0, 1 - this._rt / DEAD_S);
        ctx.save();
        ctx.globalAlpha = v;
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(HOLDER.x - 6 + i * 4, HOLDER.y - 12 - i * 5);
          ctx.lineTo(HOLDER.x + 14 - i * 9, HOLDER.y - 26 - i * 4);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    // Kabir, waiting for tomorrow.
    const mood = this._co2 && this._verdictAge >= 0 ? 'oops' : this._dialled ? 'think' : 'proud';
    drawKabir(ctx, c, 66, 300, 0.72, mood, t);
    pill(ctx, c, this._co2 ? 'burn it now!' : 'my turn', 66, 322, { bg: c.s2, size: 14 });
  }

  _card(ctx, c) {
    const f = this._f();
    const u = this._walk;
    const done = this._verdictAge >= 0;
    drawCardBox(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, this._co2 ? 'carbon dioxide' : f.label, CARD.x + 14, 48,
      { bg: this._co2 ? c.labelMuted : mix(c.labelMuted, c.s2, 0.45), size: 15, align: 'left' });
    pill(ctx, c, f.formula, 650, 48, { bg: c.labelMuted, size: 14, align: 'right' });
    drawLadder(ctx, c, {
      x0: LAD.x0, x1: LAD.x1, y: LAD.y, h: LAD.h, from: f.score, k: u, tickY: 146,
      now: done ? SCORE_TOP : f.score, nowSize: 18,
    });
    const bx = LAD.x0 + 4, bw = LAD.x1 - LAD.x0 - 8;
    rr(ctx, bx, 166, bw, 26, 9);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
    ctx.fill();
    const w2 = Math.max(0, bw * u);
    if (w2 > 4) {
      rr(ctx, bx, 166, w2, 26, 9);
      ctx.fillStyle = c.flame;
      ctx.fill();
    }
    if (done) {
      pop(ctx, c, `falls ${fallOf(f).toFixed(1)} points`, bx + Math.max(46, w2 / 2), 179, c.flame, this._verdictAge, 0, { size: 15 });
      pop(ctx, c, this._co2 ? '0 kJ per gram' : `${kjText(f.kj)} kJ per gram`, CARD.x + 14, 214,
        this._co2 ? c.bad : c.good, this._verdictAge, 0.15, { size: 16, align: 'left' });
    } else {
      const q = popAt(this.age, 0.3);
      if (q) {
        pill(ctx, c, `score ${scoreText(f.score)}`, CARD.x + 14, 214, { bg: c.accent, size: 15, align: 'left', ...q });
      }
      if (this._co2) {
        const q2 = popAt(this.age, 0.7);
        if (q2) {
          ctx.fillStyle = c.labelMuted;
          ctx.font = font(c, 800, 14);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('already at the top: it never moves', CARD.x + 14, 242);
        }
      }
    }
    if (this.stage === S_NAILS) {
      // A result may only be printed by a burn that actually happened. A learner who
      // walked past the dial gets the prompt, not the wax branch's numbers, which
      // would sit on screen contradicted by a thermometer still reading 20 degrees.
      if (this._verdictAge >= 0) {
        const co2 = this._co2;
        pop(ctx, c, co2 ? 'nothing left to fall' : '6.1 points to fall', 340, 342, co2 ? c.bad : c.flame, this.age, 0.3, { size: 16 });
        pop(ctx, c, co2 ? 'the water never warmed' : 'the water warmed to 64', 340, 388,
          c.labelMuted, this.age, 0.9, { size: 15 });
      } else {
        pop(ctx, c, this._dialled ? 'light it' : 'turn the dial, then light it', 340, 342, c.accent, this.age, 0.3, { size: 16 });
      }
      pop(ctx, c, 'tomorrow: this spoon again', 340, 434, c.accent, this.age, 1.5, { size: 15 });
    }
  }
}
