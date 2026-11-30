/**
 * TwoRoomsScene (preset: no-pushback) - blk-l03-06-05-s05 (what-if). Kabir's
 * world where equilibrium ignores pushes: the two crossing rates are pinned where
 * they stand, so nothing the learner does can move the split again. The dial turns
 * that world on and off, and every result is marked against the real measurement.
 *
 * Beats (splitSteps() counts 3, with STEP ids):
 *   0 setup  - the prediction, and the controls hidden so it has to be committed to.
 *   1 run    - the "Equilibrium ignores pushes" dial, then remove product, add
 *              reactant and squeeze. In the broken world none of them replaces
 *              anything; with the dial off all three do.
 *   2 nails  - a chain of four steps inside a seed, each feeding the next. It runs
 *              to the end in the real world and jams at the first step in this one.
 *
 * Canvas: people cross the door for ever, in either world. Chips only; the why stays
 * in the slide's markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, alpha, mix, darken } from '../shared/StoryKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';
import {
  Rooms, L, ADD, TAKE, drawBuilding, drawPile, drawTraffic, drawOutlet, drawPanel, panelRow,
} from './TwoRoomsKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The three things the learner tries, and what each world does with them. */
const TRIALS = {
  take: { label: 'remove', on: 'nothing replaces it', off: 'some is made again' },
  add: { label: 'add', on: 'it piles up unused', off: 'the split moves' },
  sq: { label: 'squeeze', on: 'no foam at all', off: 'the gas goes in' },
};
const TRIAL_KEYS = ['take', 'add', 'sq'];
const DIAL_LABEL = 'Equilibrium ignores pushes';

export class TwoRoomsSceneNoPushback extends StoryScene {
  static CONTINUOUS = true;   // people cross the door for ever, in either world: that motion IS the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s world, where equilibrium ignores pushes. Switch "equilibrium ignores pushes" on and the two crossing ' +
    'rates are pinned where they stand: take four products out and nothing replaces them, add eight reactants and ' +
    'they just pile up in the left room, squeeze and no gas dissolves at all, so no drink can be fizzy and no seed ' +
    'can run. Switch it off and the same three presses all work: product is made again, the split moves, and ' +
    'squeezing pushes the gas into the water. That is why living chemistry works by pulling products away: a chain ' +
    'of small steps only goes all the way downhill if each one has its product taken out from under it.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: `${DIAL_LABEL}: OFF`, inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: `${DIAL_LABEL}: ON`, inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'take', label: 'Remove product' },
    { type: 'button', id: 'add', label: 'Add reactant' },
    { type: 'button', id: 'sq', label: 'Squeeze the gas in' },
    { type: 'button', id: 'again', label: 'Put the rooms back' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rm = new Rooms({ nL: 10, nR: 10 });
    this.mode = 'off';
    this._dialled = false;
    this._log = [];
    this._read = { nL: 10, nR: 10, sp: 10, at: -99 };
    this._flow = 0;
    this._cheer = -1;
  }

  enter() {
    this._rm.reset(10, 10);
    // reset() thaws the world, so the dial has to be re-applied here. Without this a
    // beat change silently undoes a what-if the learner is still looking at: the control
    // bar still reads ON while the rooms start answering pushes again.
    if (this.mode === 'on') this._rm.freeze();
    this._log = [];
    this._flow = 0;
    this._cheer = -1;
    this._hold(true);
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    const rm = this._rm;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._log = [];
      rm.reset(10, 10);
      if (id === 'on') rm.freeze();
    } else if (id === 'again') {
      rm.reset(10, 10);
      if (this.mode === 'on') rm.freeze();
      this._log = [];
    } else if (TRIALS[id]) {
      this._dialled = true;              // engaging with the world counts as using the dial
      const before = rm.pushSplit();
      if (id === 'take') rm.take(TAKE);
      else if (id === 'add') rm.add(ADD);
      else if (id === 'sq') rm.squeeze(true);
      const moved = this.mode === 'on' ? 0 : Math.abs(rm.pushSplit() - before) > 0.3;
      this._log.unshift({ key: id, on: this.mode === 'on', text: this.mode === 'on' ? TRIALS[id].on : TRIALS[id].off, moved });
    }
    this._hold(true);
    this.requestUiUpdate?.();
  }

  _hold(force = false) {
    const rm = this._rm, r = this._read;
    if (force || this.clock - r.at > 0.8) {
      r.nL = rm.inL; r.nR = rm.inR; r.sp = Math.round(rm.standingSplit()); r.at = this.clock;
    }
  }

  update(d) {
    this._rm.step(d);
    // The seed's chain only turns while the world lets products be taken away.
    const running = !(this.stage === S_NAILS && this.mode === 'on');
    this._flow = running ? Math.min(1, this._flow + d / 2.4) : Math.max(0, this._flow - d / 1.2);
    if (this.stage === S_NAILS && running && this._flow >= 1 && this._cheer < 0) {
      this._cheer = 0;
      this.celebrate(430, 250);
    }
    if (this._cheer >= 0) this._cheer += d;
  }

  busy() { return this._flow > 0 && this._flow < 1; }

  draw(ctx, c, t) {
    this._hold();
    const rm = this._rm, r = this._read;
    const on = this.mode === 'on';
    const broken = this.stage === S_NAILS && on;

    drawWall(ctx, c);
    drawBuilding(ctx, c, { sq: rm.sq, T: rm.T, t, target: false, fwd: rm.fwd(), rev: rm.rev() });
    drawPile(ctx, c, rm.nL, 0, c.s1, rm.sq, t, { jitter: rm.jitter, age: this.age });
    drawPile(ctx, c, rm.nR, 1, c.s2, rm.sq, t, { jitter: rm.jitter, age: this.age });
    drawTraffic(ctx, c, rm, t);
    drawOutlet(ctx, c, L.x1 - 6, 196, rm.drain, t);

    pill(ctx, c, 'gas, not dissolved', 64, 58, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, 'dissolved in the water', 356, 58, { bg: c.s2, size: 15, align: 'left' });

    if (this.stage !== S_NAILS && this.stage !== S_SETUP) {
      pill(ctx, c, on ? `${DIAL_LABEL}: ON` : `${DIAL_LABEL}: OFF`, 16, 28, { bg: on ? c.bad : c.good, size: 15, align: 'left' });
      pill(ctx, c, on ? 'the split is frozen' : 'the split moves back', W - 16, 28, { bg: on ? c.bad : c.good, size: 15, align: 'right' });
    }

    if (this.stage === S_SETUP) {
      pill(ctx, c, "Kabir's fixed-split world", 16, 28, { bg: c.bad, size: 15, align: 'left' });
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'predict first', W / 2, 330, { bg: c.accent, size: 15, ...q });
      this._setup(ctx, c);
      return;
    }

    if (this.stage === S_NAILS) { this._chain(ctx, c, t); return; }

    // -- the run beat: the three tries, and what each world did with them
    drawPanel(ctx, c, L.cardLX, L.cardY, L.cardW, L.cardH, 'the two rooms');
    panelRow(ctx, c, L.cardLX, L.cardY + 44, L.cardW, 'reactants', `${r.nL}`, c.s1);
    panelRow(ctx, c, L.cardLX, L.cardY + 72, L.cardW, 'products', `${r.nR}`, c.s2);
    panelRow(ctx, c, L.cardLX, L.cardY + 104, L.cardW, 'split it settles at', `${r.sp} of ${Math.round(rm.nBar)}`, on ? c.bad : c.accent);
    panelRow(ctx, c, L.cardLX, L.cardY + 130, L.cardW, 'gas to water', `${rm.flowF.toFixed(1)} a second`, c.s2);

    const rx = L.cardRX;
    const done = TRIAL_KEYS.filter((k) => this._log.some((e) => e.key === k));
    drawPanel(ctx, c, rx, L.cardY, L.cardW, L.cardH, 'what each press did');
    if (!this._log.length) {
      pill(ctx, c, 'tries appear here', rx + L.cardW / 2, L.cardY + 76, { bg: c.labelMuted, size: 14 });
    }
    this._log.slice(0, 3).forEach((e, i) => {
      const y = L.cardY + 56 + i * 34;
      panelRow(ctx, c, rx, y, L.cardW, TRIALS[e.key].label, '', c.label);
      pill(ctx, c, e.text, rx + L.cardW - 16, y, { bg: e.on ? c.bad : c.good, size: 14, align: 'right' });
    });
    if (done.length < 3) pill(ctx, c, `${done.length} of 3 tried`, rx + L.cardW / 2, L.cardY + 140, { bg: c.labelMuted, size: 14 });

    let note;
    if (!this._dialled && !this._log.length) note = ['turn the dial first', c.accent, true];
    else if (done.length === 3) note = [on ? 'the real world moves every time' : 'every real measurement agrees', c.accent, false];
    else if (on) note = ['nothing replaces it', c.bad, false];
    else note = ['the reaction answers every push', c.good, false];
    const q = done.length === 3 ? popAt(this._cheer >= 0 ? this._cheer : this.age, 0) : null;
    pill(ctx, c, note[0], W / 2, 330, {
      bg: note[1], size: 15,
      scale: note[2] ? 1 + 0.05 * Math.sin(t * 5) : q ? q.scale : 1,
      alpha: q ? q.alpha : 1,
    });
  }

  /** Beat 0: the rooms as they are, and the question the learner has to commit to. */
  _setup(ctx, c) {
    const r = this._read, rm = this._rm;
    drawPanel(ctx, c, L.cardLX, L.cardY, L.cardW, L.cardH, 'the two rooms, as they are');
    panelRow(ctx, c, L.cardLX, L.cardY + 48, L.cardW, 'reactants', `${r.nL}`, c.s1);
    panelRow(ctx, c, L.cardLX, L.cardY + 80, L.cardW, 'products', `${r.nR}`, c.s2);
    panelRow(ctx, c, L.cardLX, L.cardY + 112, L.cardW, 'split it settles at', `${r.sp}`, c.accent);
    pill(ctx, c, 'both rates match now', L.cardLX + L.cardW / 2, L.cardY + 136, { bg: c.labelMuted, size: 14 });

    drawPanel(ctx, c, L.cardRX, L.cardY, L.cardW, L.cardH, 'your prediction');
    const q = popAt(this.age, 0.9);
    pill(ctx, c, '?', L.cardRX + L.cardW / 2, L.cardY + 58, { bg: c.accent, size: 34, display: true, ...(q || {}) });
    pill(ctx, c, 'can it ever finish?', L.cardRX + L.cardW / 2, L.cardY + 100, { bg: c.warning, size: 15 });
    pill(ctx, c, 'the dial is under the scene', L.cardRX + L.cardW / 2, L.cardY + 134, { bg: c.labelMuted, size: 14 });
  }

  // -- the nails beat: a chain of four steps inside a seed
  _chain(ctx, c, t) {
    const broken = this.mode === 'on';
    const y = L.cardY + 64;
    drawPanel(ctx, c, L.cardLX, L.cardY, L.cardW, L.cardH, 'a chain inside a seed');
    pill(ctx, c, 'each step feeds the next', W / 2, 330, { bg: c.labelMuted, size: 15 });

    const x0 = 132, x1 = 304;
    for (let i = 0; i < 4; i++) {
      const cx = x0 + ((x1 - x0) * i) / 3;
      ctx.beginPath();
      ctx.arc(cx, y, 18, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.raised, 0.25);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, y, 15, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, c.s1, 0.2);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();
      if (i < 3) {
        const ax = cx + 20, bx = x0 + ((x1 - x0) * (i + 1)) / 3 - 20;
        ctx.beginPath();
        ctx.moveTo(ax, y);
        ctx.lineTo(bx, y);
        ctx.strokeStyle = alpha(c.labelMuted, 0.8);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx + 7, y);
        ctx.lineTo(bx - 4, y - 6);
        ctx.lineTo(bx - 4, y + 6);
        ctx.closePath();
        ctx.fillStyle = alpha(c.labelMuted, 0.8);
        ctx.fill();
      }
    }
    // the seed it all happens in, with a shoot: the story's own clock
    drawSeed(ctx, c, 74, L.cardY + 136, 1.6, t, { root: 0.8, shoot: this._flow, crack: 1, ang: -0.1 });

    // the flow: dots run the chain in the real world, and stop after step one here
    const head = this._flow * 3.15;
    for (let i = 0; i <= head; i += 0.36) {
      const cx = x0 + (x1 - x0) * (i / 3.15);
      ctx.beginPath();
      ctx.arc(cx, y - 30 + Math.sin(i * 2.2) * 2, 4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.good, 0.95);
      ctx.fill();
    }
    if (broken) {
      const jam = x0;
      ctx.beginPath();
      ctx.arc(jam, y, 25, 0, Math.PI * 2);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(jam - 11, y - 11);
      ctx.lineTo(jam + 11, y + 11);
      ctx.moveTo(jam + 11, y - 11);
      ctx.lineTo(jam - 11, y + 11);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    const rx = L.cardRX;
    drawPanel(ctx, c, rx, L.cardY, L.cardW, L.cardH, 'what this nails');
    pill(ctx, c, broken ? 'it jams at the first step' : 'every step keeps running', rx + L.cardW / 2, L.cardY + 48,
      { bg: broken ? c.bad : c.good, size: 16 });
    pill(ctx, c, 'nothing pulls it along', rx + L.cardW / 2, L.cardY + 88, { bg: c.warning, size: 15 });
    pill(ctx, c, 'products pulled away', rx + L.cardW / 2, L.cardY + 120, { bg: c.good, size: 15 });
    if (this._cheer >= 0 && this._cheer < 2.4) {
      const q = popAt(this._cheer, 0.1);
      if (q) pill(ctx, c, 'each step runs to the end', rx + L.cardW / 2, L.cardY + 150, { bg: c.good, size: 15, ...q });
    }
  }
}
