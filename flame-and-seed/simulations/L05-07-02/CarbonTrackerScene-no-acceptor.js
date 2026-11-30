/**
 * CarbonTrackerScene-no-acceptor - blk-l05-07-02-s05 (what-if). Kabir takes the
 * four-carbon acceptor off the wheel. With nothing to attach to, acetyl-CoA
 * piles up: the wheel does not turn, no carbon dioxide, no buckets. Put the
 * acceptor back and the wheel turns for ever.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup  - the wheel with its acceptor, and the question: what happens to
 *              acetyl-CoA? Every control stays hidden until the learner commits.
 *   1 run    - the acceptor dial. One minute of the cell in about nine seconds:
 *              eight acetyl pieces come in. With the acceptor they are used;
 *              without it they pile up and nothing comes off the wheel.
 *   2 nails  - the result kept, with what it nails: the acceptor is regenerated,
 *              so the wheel always comes back to catch the next acetyl.
 *
 * Canvas: pieces flying onto the ring or into the heap, the wheel turning and
 * the gas leaving are continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, drawWall, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Wheel, WHEEL, PILE, ARRIVALS, ARRIVAL_S,
  drawMatrix, drawWaiting, drawAcetyl, drawPile, pileAt, drawEnzyme, carbonAt,
  drawBreath, drawTally, drawStrip,
} from './KrebsKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const HANDLE = { x: 300, y: 104 };
const RUN_SPEED = 2.8;
const TAU = Math.PI * 2;

export class CarbonTrackerSceneNoAcceptor extends StoryScene {
  static CONTINUOUS = false;      // the run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Take the four-carbon acceptor off the Krebs wheel and show eight of the many acetyl pieces the cell would take ' +
    'in over one minute of cell time. With the acceptor in place the wheel turns for each one: eight pieces in, ' +
    'sixteen carbon dioxides out, twenty-four buckets filled, eight other carriers and eight coins. With the acceptor ' +
    'taken away the wheel stops: the eight acetyl pieces pile up, and no carbon dioxide, no buckets and no coins are ' +
    'made at all.';

  static CONTROLS = [
    { type: 'button', id: 'on', label: 'Four-carbon acceptor: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'off', label: 'Four-carbon acceptor: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._wheel = new Wheel();
    this._dialled = false;
    this._arr = 0;              // acetyl pieces that have come in
    this._wait = 0;             // ... and how many of them are still waiting
    this._arrClock = 0;         // the arrival clock of the pile run
    this._fliers = [];          // pieces on their way into the heap
  }

  enter(stage) {
    const w = new Wheel();
    w.origin = { x: HANDLE.x + 2, y: HANDLE.y - 16 };
    w.speed = RUN_SPEED;
    w.waitRed = false;
    this._wheel = w;
    this._arr = 0;
    this._wait = 0;
    this._arrClock = 0;
    this._fliers = [];
    if (stage === S_NAILS) {
      // the run is already done: show its result, and hold it still
      if (this.mode === 'on') w.fastForward(ARRIVALS);
      else { this._arr = ARRIVALS; this._wait = ARRIVALS; }
      return;
    }
    if (stage === S_RUN && this.mode === 'on') {
      w.play([['feed'], ['step', WHEEL.n * ARRIVALS]]);
    }
  }

  // -- controls -------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  /** The dial is always live: turning it restarts the run. Only the replay waits. */
  isControlDisabled(id) { return id === 'again' && this._moving(); }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this.mode = id;
      this._dialled = true;
      this.enter(this.stage);
    } else if (id === 'again') this.enter(this.stage);
    this.requestUiUpdate?.();
  }

  _moving() { return this._wheel.busy || this._fliers.length > 0; }

  update(d) {
    const w = this._wheel;
    // the arrival clock stops with the last piece, so the model comes to rest
    if (this.mode === 'off' && this.stage === S_RUN && this._arr < ARRIVALS) {
      this._arrClock += d;
      while (this._arrClock >= ARRIVAL_S && this._arr < ARRIVALS) {
        this._arrClock -= ARRIVAL_S;
        this._arr += 1;
        this._wait = this._arr;
        this._fliers.push({
          t: 0,
          from: { x: HANDLE.x + 2, y: HANDLE.y - 16 },
          to: pileAt(Math.min(this._arr - 1, 8)),
        });
      }
    }
    w.advance(d);
    for (const f of this._fliers) f.t += d;
    this._fliers = this._fliers.filter((f) => f.t < 0.85);
  }

  busy() { return this._moving(); }

  // -- draw -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawMatrix(ctx, c, t);
    const w = this._wheel;
    const on = this.mode === 'on';
    const st = this.stage;
    if (on) w.draw(ctx, c, t, { lit: w.at, idleSpin: st === S_SETUP ? t * 0.12 : 0 });
    else this._stoppedWheel(ctx, c, t);
    pill(ctx, c, 'the wheel', WHEEL.x, WHEEL.y, { bg: c.labelMuted, size: 14 });
    drawWaiting(ctx, c, { at: HANDLE, piece: st === S_SETUP || (on && w.onHandle) });
    if (!on) {
      this._fliers.forEach((f) => this._flying(ctx, c, t, f));
      drawPile(ctx, c, Math.max(0, this._wait - this._fliers.length), t);
    }
    drawBreath(ctx, c, t, { full: w.nCo2 > 0 });
    drawTally(ctx, c, {
      nadh: w.turnNadh || w.made.nadh, fad: w.turnFad || w.made.fad, coin: w.turnCoin || w.made.coin, t,
    });
    if (st === S_SETUP) this._setupChips(ctx, c, t);
    else this._runChips(ctx, c, t, on);
    this._numbers(ctx, c, on);
  }

  /** A piece on its way from the handle into the heap. */
  _flying(ctx, c, t, f) {
    const u = Math.min(1, f.t / 0.85);
    const mx = (f.from.x + f.to.x) / 2 - 24;
    const my = Math.min(f.from.y, f.to.y) - 46;
    const p = {
      x: (1 - u) * (1 - u) * f.from.x + 2 * (1 - u) * u * mx + u * u * f.to.x,
      y: (1 - u) * (1 - u) * f.from.y + 2 * (1 - u) * u * my + u * u * f.to.y,
    };
    drawAcetyl(ctx, c, p.x, p.y, 0.8, false, { t });
  }

  /** The wheel with its acceptor taken off: crossed-out enzymes, ghost carbons. */
  _stoppedWheel(ctx, c, t) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(WHEEL.x, WHEEL.y, WHEEL.cogRing, 0, TAU);
    ctx.strokeStyle = alpha(c.s5, 0.28);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 9]);
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < WHEEL.n; i++) {
      const a = -Math.PI / 2 - (i * TAU) / WHEEL.n;
      drawEnzyme(ctx, c, WHEEL.x + Math.cos(a) * WHEEL.cogRing, WHEEL.y + Math.sin(a) * WHEEL.cogRing,
        WHEEL.cog, 0, { ghost: true, t });
    }
    for (let i = 0; i < 4; i++) {
      const p = carbonAt(0, i);
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12, 0, TAU);
      ctx.strokeStyle = alpha(c.labelMuted, 0.7);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  _setupChips(ctx, c, t) {
    const q = popAt(this.age, 0.4);
    pill(ctx, c, 'predict: what happens to acetyl-CoA?', 340, 48, {
      bg: c.warning, size: 15, ...(q || {}), scale: 1 + 0.05 * Math.sin(t * 5),
    });
    drawKabir(ctx, c, 76, 388, 0.8, 'think', t);
    const chip = pill(ctx, c, 'the 4-carbon acceptor', 142, 250, { bg: c.s2, size: 14 });
    const p = carbonAt(0, 3);
    leader(ctx, chip.x0 + chip.w, 250, p.x, p.y, c.labelMuted, 0.85);
  }

  _runChips(ctx, c, t, on) {
    const st = this.stage;
    const w = this._wheel;
    if (st === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 340, 48, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else {
        pill(ctx, c, on ? 'the wheel turns' : 'the wheel stops', 340, 48, {
          bg: on ? c.good : c.bad, size: 15, ...(popAt(this.age, 0.2) || {}),
        });
      }
      if (on) {
        if (w.nCo2 > 0) {
          const b = pill(ctx, c, 'into the breath', 578, 262, { bg: c.glass, size: 14 });
          leader(ctx, b.x0 + b.w / 2, b.y0 + b.h, 580, 302, c.labelMuted, 0.8);
        }
        pill(ctx, c, '60 s of the cell: 8 of many', 540, 380, { bg: c.labelMuted, size: 14 });
      } else {
        pill(ctx, c, '60 s of the cell: 8 of many', 540, 262, { bg: c.labelMuted, size: 14 });
        pill(ctx, c, 'nothing to attach to', 578, 380, { bg: c.bad, size: 14 });
        pill(ctx, c, this._wait ? `waiting: ${this._wait}` : 'nothing waiting', PILE.x, 372, {
          bg: this._wait ? c.warning : c.labelMuted, size: 14,
        });
      }
      return;
    }
    // nails: the result stays on screen, and what it nails says itself
    const p = popAt(this.age, 0.3);
    const q = popAt(this.age, 0.8);
    const r = popAt(this.age, 1.3);
    pill(ctx, c, on ? 'the wheel turns' : 'the wheel stops', 340, 48, {
      bg: on ? c.good : c.bad, size: 15, ...(p || {}),
    });
    if (q) pill(ctx, c, on ? '2 gas, 3 buckets a turn' : 'no gas, no buckets', 578, 262, {
      bg: on ? c.good : c.bad, size: 14, ...q,
    });
    if (r) pill(ctx, c, 'the acceptor is regenerated', 340, 372, { bg: c.s3, size: 14, ...r });
    if (!on) pill(ctx, c, `waiting: ${this._wait}`, PILE.x, 372, { bg: c.warning, size: 14 });
  }

  _numbers(ctx, c, on) {
    const w = this._wheel;
    const arr = on ? w.turn : this._arr;
    drawStrip(ctx, c, [
      { label: 'acetyl-CoA in', value: arr },
      { label: 'CO2 out', value: on ? w.nCo2 : 0, col: on && w.nCo2 ? c.warning : c.label },
      { label: 'buckets filled', value: on ? w.nNadh : 0, col: on && w.nNadh ? c.good : c.label },
      { label: 'other carrier', value: on ? w.nFad : 0 },
      { label: 'coins', value: on ? w.nCoin : 0, col: on && w.nCoin ? c.s1 : c.label },
    ]);
  }
}
