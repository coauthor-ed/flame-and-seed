/**
 * DialLabScene-boiled-seed - blk-l05-04-03-s06 (what-if). Kabir runs the
 * boiled-seed dial: one moong seed in a pan of water, 25 up to 100 degrees for
 * the Prologue's ten seconds, then back down to 25. Every readout goes to zero
 * at 60 and stays at zero after the cooling, because the fold is a latch and not
 * a temperature. The seed ends at the valley floor with nothing to spend.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the seed, the pan, the thermometer at 25, and the question:
 *     predict first how many of the seed's enzymes are working after cooling.
 *     The learner taps one of three answers; the dial stays hidden until they do.
 *   1 run   - the dial appears. Kabir's dial OFF: the seed is alive. ON: the pan
 *     comes to the boil, holds, and cools; every readout lands on zero and stays
 *     there. The seed's ten seconds are shown in three, and the card says so.
 *   2 nails - the result stays on screen. Three chips: the fold is gone, the ten
 *     seconds were enough, the seed is at the valley floor. The dial stays live.
 *
 * Canvas: the water rising to a boil, the bubbles and the seed sitting dead at
 * the bottom are the whole point, so the scene animates. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  alpha, mix, darken, pill, popAt, rr, font, drawCard, drawWall,
  drawShelf, drawSeed, ENZ, SEEDLAB, SEED_KILL, HOLD_SAYING,
  SeedRun, drawPot, drawDial, drawThermometer, drawCoin, drawEnergyBars,
  valleyCurve, drawValley,
} from './DialLabKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];

/** The three answers the learner may tap on the setup beat. */
const PICKS = [
  { id: 'all', text: 'all of them', sub: 'nothing was harmed' },
  { id: 'some', text: 'some of them', sub: 'the rest recovered' },
  { id: 'none', text: 'none of them', sub: 'every fold is gone' },
];
/** The whole readouts, in the order the slide names them. */
const ROWS = [
  { key: 'cuts', label: 'starch cut', col: 's2', max: 250 },
  { key: 'letters', label: 'DNA read', col: 's1', max: 120 },
  { key: 'coins', label: 'coins charged', col: 'warning', max: 80 },
];

export class DialLabSceneBoiledSeed extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A moong seed in a pan of water on a flame, with a thermometer beside it. At 25 degrees the seed\u2019s enzymes ' +
    'work: 99 starch cuts a second, 45 DNA letters read a second, 30 ATP coins charged a second, and its fold is ' +
    'intact. Turn the boiled-seed dial on and the pan comes up to 100 degrees, holds there for the Prologue\u2019s ' +
    'ten seconds (shown in three), and cools back to 25. Every readout falls to zero at 60 degrees and is still ' +
    'zero after the cooling: the fold is gone, the starch is intact, the DNA is intact, the coins cannot be ' +
    'recharged, and the seed is at the valley floor with nothing to spend.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Boiled-seed dial: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Boiled-seed dial: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Boil it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new SeedRun();
    this.mode = 'off';          // read by the host to light the active dial button
    this._dialled = false;
    this._resultAt = -1;
  }

  // -- Beats ----------------------------------------------------------------------------

  enter(stage) {
    if (stage === STEP_SETUP) {
      this._run.reset();
      this.mode = 'off';
      this._dialled = false;
      this._resultAt = -1;
    } else if (stage === STEP_NAILS && this._run.phase === 'idle') {
      // a direct mount on the nails beat: the run has already happened
      this._run.phase = 'done';
      this._run.T = 25;
      this._run.dead = true;
      this._resultAt = 0;
    }
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === STEP_SETUP || !this._run.pred; }
  isControlDisabled() { return this._run.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      if (id === 'on') {
        this._run.start();
        this._resultAt = -1;
      } else {
        this._run.reset();
        this._resultAt = -1;
      }
    } else if (id === 'again') {
      this._run.start();
      this.mode = 'on';
      this._resultAt = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== STEP_SETUP) return;
    for (let i = 0; i < PICKS.length; i++) {
      if (Math.abs(p.x - SEEDLAB.predX[i]) < SEEDLAB.predW / 2 && Math.abs(p.y - SEEDLAB.predY) < 30) {
        this._run.pred = PICKS[i].id;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Frame ------------------------------------------------------------------------------

  update(d) {
    const ended = this._run.advance(d);
    if (ended === 'cooled' && this._resultAt < 0) {
      this._resultAt = 0;
      this.celebrate(480, 200, 26);
      this.requestUiUpdate?.();
    }
    if (this._resultAt >= 0) this._resultAt = Math.min(3.4, this._resultAt + d);
  }

  busy() {
    return this._run.busy || (this._resultAt >= 0 && this._resultAt < 2.4);
  }

  // -- Painting ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    const r = this._run;
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 286, SEEDLAB.shelfY);
    this._drawPot(ctx, c, t);
    this._drawBars(ctx, c, t);
    this._drawValley(ctx, c, t);
    this._drawDial(ctx, c, t);

    pill(ctx, c, 'one moong seed', 16, 26, { bg: c.s5, size: 16, align: 'left' });
    const on = this.mode === 'on';
    if (this.stage === STEP_SETUP) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'predict: how many still work?', 664, 26, { bg: c.warning, size: 15, align: 'right', ...q });
    } else if (r.pred) {
      const pick = PICKS.find((p) => p.id === r.pred);
      pill(ctx, c, `your answer: ${pick.text}`, 664, 26, { bg: c.accent, size: 15, align: 'right' });
      // the prediction is marked against what the dial actually did
      if (r.dead && this._resultAt >= 0) {
        const p = popAt(this._resultAt, 0.3);
        if (p) {
          const right = r.pred === 'none';
          pill(ctx, c, right ? 'right: every fold gone' : 'not this time: every fold gone', 490, 62, {
            bg: right ? c.good : c.bad, size: 15, ...p,
          });
        }
      }
    }
    if (on) pill(ctx, c, 'the boiled-seed dial is on', 146, 62, { bg: c.flame, size: 15 });
  }

  _drawPot(ctx, c, t) {
    const r = this._run;
    const box = SEEDLAB.pot;
    const dead = r.dead;
    drawPot(ctx, c, box, {
      t, boil: r.boil, seed: dead ? 'boiled' : 'live',
    });
    // the thermometer, standing beside the pan
    const tx = box.x + box.w + 26;
    drawThermometer(ctx, c, tx, box.y + box.h - 8, box.h * 0.66, r.T, t, { den: SEED_KILL });
    pill(ctx, c, `${Math.round(r.T)}\u00b0C`, tx, box.y + box.h - 26, {
      bg: r.T >= SEED_KILL ? c.bad : c.s2, size: 15,
    });
    // the dial under the shelf
    const d = SEEDLAB.dialT;
    drawDial(ctx, c, {
      cx: d.cx, cy: d.cy, r: d.r, lo: 20, hi: 100, value: Math.round(r.T / 5) * 5,
      unit: '\u00b0C', col: c.s2, ticks: [20, 40, 60, 80, 100], majorEvery: 20,
      band: [SEED_KILL, 100], t, label: 'the pan',
    });
    if (r.phase === 'hold') {
      pill(ctx, c, `${r.left}s of the ten`, d.cx, d.cy + d.r + 20, { bg: c.flame, size: 15 });
      pill(ctx, c, HOLD_SAYING, d.cx, d.cy + d.r + 48, { bg: c.labelMuted, size: 14 });
    }
    // the fold readout, inside the pan where the seed is
    pill(ctx, c, r.dead ? 'fold: gone' : r.live < 1 ? 'fold: loosening' : 'fold: intact', box.x + box.w / 2, box.y + 30, {
      bg: r.dead ? c.bad : r.live < 1 ? c.warning : c.good, size: 15,
    });
  }

  _drawBars(ctx, c, t) {
    const r = this._run;
    const box = SEEDLAB.bars;
    drawCard(ctx, c, box.x, box.y, box.w, 176);
    pill(ctx, c, 'what one seed does in a second', box.x + 14, box.y + 2, { bg: c.labelMuted, size: 14, align: 'left' });
    const rows = ROWS.map((row) => ({
      label: row.label,
      value: r[row.key],
      col: r[row.key] > 0 ? c[row.col] : c.bad,
      text: `${r[row.key]}`,
    }));
    drawEnergyBars(ctx, c, box.x + 8, box.y + 24, box.w - 16, rows, 250, { labelW: 124 });
    void t;
  }

  _drawValley(ctx, c, t) {
    const r = this._run;
    const box = SEEDLAB.valley;
    const cb = SEEDLAB.curve;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, 'and the seed itself', box.x + 14, box.y + 2, { bg: c.labelMuted, size: 14, align: 'left' });
    const curve = valleyCurve({ a: 'left', b: 'done', dH: 0, dS: 0 }, 25, cb);
    drawValley(ctx, c, curve, cb, { a: 'left', b: 'done' }, { col: r.dead ? c.bad : c.s3, names: false, ground: 26, lw: 6 });
    // the seed, sitting on the floor of the valley
    const sx = curve.x(0.5), sy = curve.y(0.5);
    drawSeed(ctx, c, sx, sy - 4, 1.5, t, { boiled: r.dead, squash: r.dead ? 0.5 : 0, ang: -0.1 });
    // the coins, spent when the fold went
    for (let i = 0; i < 5; i++) {
      const cx = cb.x + 24 + i * 24, cy = box.y + box.h - 24;
      drawCoin(ctx, c, cx, cy, 9.5, r.dead);
    }
    pill(ctx, c, r.dead ? 'coins: none left to spend' : 'coins: charged', box.x + box.w - 16, box.y + box.h - 26, {
      bg: r.dead ? c.bad : c.warning, size: 14, align: 'right',
    });
  }

  _drawDial(ctx, c, t) {
    const r = this._run;
    if (this.stage === STEP_SETUP) { this._drawPicks(ctx, c, t); return; }
    // the run's state, as a short chip under the bars
    const word = r.phase === 'heat' ? 'coming up to the boil'
      : r.phase === 'hold' ? 'at 100 for the ten seconds'
        : r.phase === 'cool' ? 'cooling back to 25'
          : r.dead ? 'back at 25: still nothing' : 'alive';
    const col = r.dead ? c.bad : r.busy ? c.flame : c.good;
    if (this.stage !== STEP_NAILS) pill(ctx, c, word, 490, 500, { bg: col, size: 15 });
    if (r.dead && this._resultAt >= 0) {
      const p = popAt(this._resultAt, 0.2);
      if (p && this.stage !== STEP_NAILS) pill(ctx, c, 'every readout: 0', 490, 470, { bg: c.bad, size: 15, ...p });
      if (this.stage === STEP_NAILS) {
        const p2 = popAt(this._resultAt, 0.6);
        if (p2) pill(ctx, c, 'the seed is at the valley floor', 490, 442, { bg: c.accent, size: 15, ...p2 });
        const p3 = popAt(this._resultAt, 1.2);
        if (p3) pill(ctx, c, 'the ten seconds were enough', 490, 470, { bg: c.s5, size: 15, ...p3 });
        const p4 = popAt(this._resultAt, 1.8);
        if (p4) pill(ctx, c, 'every readout: 0', 490, 498, { bg: c.bad, size: 15, ...p4 });
      }
    }
  }

  /** The forced prediction: three tappable answers, drawn as cards. */
  _drawPicks(ctx, c, t) {
    PICKS.forEach((p, i) => {
      const x = SEEDLAB.predX[i], y = SEEDLAB.predY, w = SEEDLAB.predW;
      const hot = this._run.pred === p.id;
      rr(ctx, x - w / 2, y - 26, w, 52, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x - w / 2, y - 30, w, 52, 11);
      ctx.fillStyle = hot ? mix(c.bgSurface, c.accent, 0.22) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = hot ? c.accent : alpha(c.stroke, 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.fillText(p.text, x, y - 12);
      ctx.font = font(c, 800, 14);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(p.sub, x, y + 6);
    });
    if (!this._run.pred) {
      pill(ctx, c, 'tap your answer', 340, 62, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }
}
