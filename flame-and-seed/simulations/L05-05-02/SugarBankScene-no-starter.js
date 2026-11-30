/**
 * SugarBankScene-no-starter - blk-l05-05-02-s05 (what-if). Kabir takes the
 * starter out of the cell and his lunch sits in his blood all afternoon. The
 * dial is the starter itself: with it in, glycogenin primes the chain and the
 * whole lunch is banked; with it out, the synthase finds no chain end anywhere,
 * the blood sugar never comes down, and the hour ends with sugar in the urine,
 * blurred eyes and cells that have lost water to the outside.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the starter is out, the store is empty and the prediction is on
 *             the bench. Controls hidden, so the prediction is committed first.
 *   1 run   - the dial. OUT: nothing is banked, the hour passes, and the three
 *             consequences turn up one by one. IN: the whole lunch banks and
 *             the blood sugar comes down; confetti.
 *   2 nails - the world without the starter stays on screen, with the account
 *             that never got opened. The dial is still live.
 *
 * Canvas: the store filling bead by bead, the blood level dropping, an empty
 * cell that never fills and Kabir's face when it goes wrong are all continuous
 * motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, rr, alpha, darken, lighten, ellipse, blob, sparkle } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  L, SIM_MINUTES, BLOOD_HIGH,
  SugarBankRun, drawCellBackdrop, drawTree, drawPurse, drawReadouts, drawBlood,
  drawDial,
} from './SugarBankKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** The hollow hour runs at three sim minutes a second: twenty seconds. */
const HOLLOW_MPS = 3;
/** When each consequence turns up in the world without a starter, in sim seconds. */
const HARM = [
  { at: 6, tag: 'sugar in urine', col: 'warning' },
  { at: 11, tag: 'eyes blur', col: 's6' },
  { at: 16, tag: 'cells lose water', col: 's1' },
];
const HARM_CARD = { y: 398, w: 150, h: 100, x0: 186, gap: 5 };
const DIAL = { x: 50, y: 420, r: 21 };
const CHIP_X = 400;

export class SugarBankSceneNoStarter extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The sugar bank with one dial: the starter, glycogenin, in or out of the cell. With the starter in, four ' +
    'beads are primed for free, the synthase extends the chain one bead per coin, the brancher forks it, and ' +
    'the whole 300-bead lunch is banked inside the hour, bringing blood sugar from 12 back to 4.2 millimoles ' +
    'per litre. With the starter out, glycogen synthase finds no chain end anywhere and does nothing: no beads, ' +
    'no coins, the blood sugar stays at 12 for the whole hour, and sugar passes into the urine, the eyes blur ' +
    'and the cells lose water. A chain that can only be extended needs something to begin it.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Glycogenin: removed', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Glycogenin: in place', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'bank', label: 'Bank the lunch' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new SugarBankRun({ starter: false, hollow: true, mps: HOLLOW_MPS });
    this.mode = 'off';
    this._dial = -1;
    this._dialled = false;
    this._shown = { beads: 0, ends: 0, coins: 0, blood: BLOOD_HIGH };
    this._readT = 0;
    this._done = -99;
  }

  enter(stage) {
    // setup and nails open in the world without the starter; run opens with it in
    const out = stage !== S_RUN;
    this.mode = out ? 'off' : 'on';
    this._dial = out ? -1 : 1;
    this._dialled = stage === S_NAILS;
    this._done = -99;
    this._reset();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) {
    if (this._run.busy) return true;
    if (id === 'bank') return this._run.phase !== 'idle';
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._reset();
      this._run.deposit();
    } else if (id === 'bank') this._run.deposit();
    this.requestUiUpdate?.();
  }

  /** The store, and the world, for whichever side of the dial is showing. */
  _reset() {
    this._done = -99;
    const out = this.mode === 'off';
    // only the empty cell compresses the hour; a real deposit gets all sixty minutes
    this._run.reset({ starter: !out, hollow: out, mps: out ? HOLLOW_MPS : 1 });
    if (!out) { this._run.useStarter(); this._run.autoBranch = true; }
  }

  /** Tap the dial or the starter's spot to throw it; tap anywhere else to bank. */
  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    const root = this._run.tree.px(this._run.tree.root);
    if (Math.hypot(p.x - DIAL.x, p.y - DIAL.y) < 40 || Math.hypot(p.x - root.x, p.y - root.y) < 34) {
      this.onControlChange(this.mode === 'on' ? 'off' : 'on');
      return;
    }
    this.onControlChange('bank');
  }

  update(d) {
    const target = this.mode === 'on' ? 1 : -1;
    this._dial += (target - this._dial) * Math.min(1, d * 9);
    if (Math.abs(target - this._dial) < 0.002) this._dial = target;
    this._run.step(d);
    if (this._run.phase === 'done' && this._done < 0) {
      this._done = this.clock;
      if (this.mode === 'on') this.celebrate(L.cell.x + L.cell.w / 2, 214, 30);
      this.requestUiUpdate?.();
    }
    this._hold(false);
  }

  _hold(force) {
    if (!force && this.clock - this._readT < 0.5) return;
    this._readT = this.clock;
    this._shown = { beads: this._run.beads, ends: this._run.ends, coins: this._run.coins, blood: this._run.blood };
  }

  busy() { return this._run.busy || this._dial !== (this.mode === 'on' ? 1 : -1); }

  draw(ctx, c, t) {
    const run = this._run;
    const out = this.mode === 'off';
    drawCellBackdrop(ctx, c, t);
    drawTree(ctx, c, t, run, { started: !out });
    if (out) this._drawEmptySocket(ctx, c, t);
    drawPurse(ctx, c);
    drawReadouts(ctx, c, this._shown);
    drawBlood(ctx, c, t, run.blood, this._shown.blood);
    this._drawClock(ctx, c, run);
    drawKabir(ctx, c, 95, 300, 1, this._mood(), t);
    pill(ctx, c, out ? 'starter: out' : 'starter: in', 95, 336, { bg: out ? c.bad : c.good, size: 14 });
    if (this.stage !== S_SETUP) this._drawDial(ctx, c, t);
    if (out) this._drawHarm(ctx, c, t);
    pill(ctx, c, 'after the lunch', 20, 32, { bg: c.labelMuted, size: 14, align: 'left' });
    this._drawChips(ctx, c, t);
  }

  _mood() {
    if (this.stage === S_SETUP) return 'think';
    return this.mode === 'on' ? 'proud' : 'oops';
  }

  /** The hour, tucked into the corner of the cell the store does not use. */
  _drawClock(ctx, c, run) {
    const running = run.phase === 'work';
    pill(ctx, c, `${Math.max(0, Math.ceil(run.timerLeft))} min`, 424, 104, {
      bg: running ? c.accent : c.warning, size: 15, display: true,
    });
    const x0 = 374, x1 = 474;
    rr(ctx, x0, 120, x1 - x0, 5, 2.5);
    ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.4);
    ctx.fill();
    const w = (x1 - x0) * Math.max(0, Math.min(1, run.timerLeft / SIM_MINUTES));
    if (w > 3) {
      rr(ctx, x0, 120, w, 5, 2.5);
      ctx.fillStyle = running ? c.accent : c.warning;
      ctx.fill();
    }
  }

  /** An empty cell: a dashed socket where the starter should be, and no beads. */
  _drawEmptySocket(ctx, c, t) {
    const root = this._run.tree.px(this._run.tree.root);
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(root.x, root.y, 18, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.bad, 0.9);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(root.x - 7, root.y - 7);
    ctx.lineTo(root.x + 7, root.y + 7);
    ctx.moveTo(root.x + 7, root.y - 7);
    ctx.lineTo(root.x - 7, root.y + 7);
    ctx.stroke();
    ctx.restore();
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'no chain end', root.x, root.y + 38, { bg: c.bad, size: 14, ...q });
  }

  _drawDial(ctx, c, t) {
    const on = this.mode === 'on';
    drawDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, this._dial, on ? c.good : c.bad);
    pill(ctx, c, 'glycogenin', 132, 406, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, on ? 'in place' : 'removed', 132, 440, { bg: on ? c.good : c.bad, size: 16 });
  }

  /** The three things that happen to a body whose blood sugar will not come down. */
  _drawHarm(ctx, c, t) {
    const run = this._run;
    const shown = this.stage === S_NAILS || run.phase === 'done' ? 99 : run.phase === 'work' ? run.t : 0;
    HARM.forEach((h, i) => {
      if (shown < h.at) return;
      const x = HARM_CARD.x0 + i * (HARM_CARD.w + HARM_CARD.gap);
      const box = { x, y: HARM_CARD.y, w: HARM_CARD.w, h: HARM_CARD.h };
      rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.35);
      ctx.fill();
      rr(ctx, box.x, box.y, box.w, box.h, 11);
      ctx.fillStyle = mix(c.bgSurface, c[h.col], 0.16);
      ctx.fill();
      ctx.strokeStyle = alpha(c[h.col], 0.85);
      ctx.lineWidth = 2;
      ctx.stroke();
      this._harmIcon(ctx, c, x + box.w / 2, box.y + 34, i, t);
      pill(ctx, c, h.tag, x + box.w / 2, box.y + box.h - 18, { bg: c[h.col], size: 14 });
    });
  }

  _harmIcon(ctx, c, x, y, kind, t) {
    if (kind === 0) {                    // sugar dropping out through a jar
      rr(ctx, x - 17, y - 15, 34, 34, 7);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
      ctx.fill();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const u = ((t * 0.6 + i / 5) % 1);
        ctx.beginPath();
        ctx.arc(x - 10 + i * 5, y + 14 - u * 22, 3, 0, Math.PI * 2);
        ctx.fillStyle = c.broth;
        ctx.fill();
      }
      return;
    }
    if (kind === 1) {                    // an eye, going soft
      ellipse(ctx, x, y + 2, 23, 13);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
      ctx.fill();
      ctx.strokeStyle = c.s6;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + 2, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = c.s6;
      ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 8; i++) {
          const u = i / 8;
          const dx = x + s * (2 + u * 23), dy = y - 14 - Math.sin(u * 7 + t * 4) * 2.6;
          if (i === 0) ctx.moveTo(dx, dy); else ctx.lineTo(dx, dy);
        }
        ctx.stroke();
      }
      return;
    }
    // a cell, shrinking as the water leaves it
    const k = 0.82 + 0.05 * Math.sin(t * 2.2);
    blob(ctx, x, y, 21 * k, 17 * k, 6, 0.09, t);
    ctx.fillStyle = darken(c.s1, 0.4);
    ctx.fill();
    blob(ctx, x, y - 1, 19 * k, 15 * k, 6, 0.09, t);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ellipse(ctx, x - 6, y - 5, 4, 2.4, -0.5);
    ctx.fillStyle = lighten(c.s1, 0.55);
    ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * 29, y + 8 + Math.sin(t * 3 + s) * 2, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = c.water;
      ctx.fill();
    }
  }

  _drawChips(ctx, c, t) {
    const out = this.mode === 'off';
    const run = this._run;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'glycogenin is out', CHIP_X, 32, { bg: c.bad, size: 16, ...q });
      const q2 = popAt(this.age, 1.1);
      if (q2) pill(ctx, c, 'predict: what does the synthase do?', CHIP_X, 64, { bg: c.warning, size: 15, ...q2 });
      return;
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'a chain needs a start', CHIP_X, 32, { bg: c.accent, size: 16, ...q });
      const q2 = popAt(this.age, 0.9);
      if (q2) pill(ctx, c, 'no starter, no account', CHIP_X, 64, { bg: c.bad, size: 15, ...q2 });
      return;
    }
    if (run.phase === 'done') {
      const age = this.clock - this._done;
      if (out) {
        const q = popAt(age, 0.2);
        if (q) pill(ctx, c, '0 beads banked', CHIP_X, 32, { bg: c.bad, size: 17, ...q });
        const q2 = popAt(age, 0.7);
        if (q2) pill(ctx, c, `blood sugar: still ${BLOOD_HIGH.toFixed(1)}`, CHIP_X, 64, { bg: c.warning, size: 15, ...q2 });
      } else {
        const q = popAt(age, 0.1);
        if (q) pill(ctx, c, 'lunch banked', CHIP_X, 32, { bg: c.good, size: 17, display: true, ...q });
        if (q && q.alpha >= 1) sparkle(ctx, CHIP_X - 76, 32, 7, c.good);
        const q2 = popAt(age, 0.6);
        if (q2) pill(ctx, c, `${run.ends} free ends`, CHIP_X, 64, { bg: c.good, size: 15, ...q2 });
      }
      return;
    }
    if (this._run.timerLeft <= 0 && run.phase === 'idle' && !this._dialled) {
      pill(ctx, c, 'the hour is over', CHIP_X, 32, { bg: c.warning, size: 16 });
      pill(ctx, c, `${run.beads} of 300 banked`, CHIP_X, 64, { bg: c.broth, size: 15 });
      return;
    }
    if (run.phase === 'work') {
      pill(ctx, c, out ? 'nothing goes in' : 'beads going in', CHIP_X, 32, { bg: c.accent, size: 15 });
      pill(ctx, c, out ? 'the hour is passing' : 'the bank fills', CHIP_X, 64, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', CHIP_X, 32, { bg: c.accent, size: 16, scale: pulse });
      pill(ctx, c, 'starter in, or starter out', CHIP_X, 64, { bg: c.labelMuted, size: 14 });
      return;
    }
    pill(ctx, c, out ? 'put it back' : 'take it out', CHIP_X, 32, { bg: c.accent, size: 16, scale: pulse });
    pill(ctx, c, 'then bank the lunch', CHIP_X, 64, { bg: c.labelMuted, size: 14 });
  }
}
