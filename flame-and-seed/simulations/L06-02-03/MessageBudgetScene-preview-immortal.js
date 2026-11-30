/**
 * MessageBudgetScene-preview-immortal - blk-l06-02-03-s05 (what-if). Kabir
 * wants one gene's copies to last for ever, so he can break the fade tomorrow.
 * Turn the dial: with the copies held, the cell can never turn protein A down.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Ajji's cell with gene A, and the question: can A ever come down?
 *             Controls stay hidden, so the prediction is committed first.
 *   1 run   - the OFF/ON dial. Held: every copy is padlocked, the demand drops
 *             to nothing, the copyist stops, and the protein still will not come
 *             down. Normal: the copies fade about an hour after the cut, and A
 *             keeps falling for a few hours after that.
 *   2 nails - what this nails: the copies are held for tomorrow, and a copy that
 *             lasts for ever is a tap with no off. The dial stays live.
 *
 * Canvas: copies piling up under padlocks while the protein bar refuses to fall.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { rr, mix, darken, lighten, pill, popAt, drawWall } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Cell, RATE_WORD, RIBO, PROD, DECAY, heldFor, drawPanel, drawPadlock, drawAjji,
} from './MessageBudgetKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];

const HOURS = 5.0;
const BOX = { x: 132, y: 56, w: 416, h: 340 };
const PANEL = { x: BOX.x, y: BOX.y + 36, w: BOX.w, h: BOX.h - 36 };
const FOOT = 430, FOOT2 = 462;
const START_COPIES = 7;
// the demand drops and the cell stops copying: the same in both worlds
const SCHED = {
  hours: HOURS,
  steps: [{ h: 0, t: [70, 0, 0] }, { h: 0.6, t: [0, 0, 0] }],
  cutAt: 0.6,
};

export class MessageBudgetScenePreviewImmortal extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() is the run
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir asks whether protein A can ever be turned down. Turn the dial: with the copies of gene A held so they ' +
    'never fade, the demand for A drops to nothing and the cell stops copying, yet the protein bar will not come ' +
    'down, because every copy already made keeps working for ever. With copies that fade, the last one goes about ' +
    'an hour after the cut and the protein keeps falling for a few hours after that. A copy that lasts for ever is ' +
    'a tap with no off, held for tomorrow.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Ajji: copies fade', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir: copies held for ever", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Drop the demand, run' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._m = null;
    this._dialled = false;
    this._seen = { off: false, on: false };
    this._verdict = null;
    this._verdictAge = -1;
  }

  enter(stage) {
    this.mode = 'off';
    this._dialled = false;
    this._verdict = null;
    this._verdictAge = -1;
    this._m = this._fresh(false);
    // the nails beat always shows the result: run Kabir's held world once
    if (stage === STEP_NAILS) {
      this.mode = 'on';
      this._dialled = true;
      this._m = this._fresh(true);
      this._m.begin();
      this._seen = { off: false, on: true };
    }
    heldFor(this).reset();
  }

  /** A cell at its usual working level: seven copies alive, protein at target. */
  _fresh(held) {
    const m = new Cell(SCHED, {
      rates: ['medium', 'off', 'off'], cap: 20, hold: held ? 0 : null,
      timeline: [{ at: SCHED.cutAt, fn: (c) => c.setRate(0, 'off') }],
    });
    m.reset(SCHED, ['medium', 'off', 'off']);
    const g = m.genes[0];
    g.P = 70;
    for (let k = 0; k < START_COPIES; k++) { m.birth(0); g.made++; }
    return m;
  }

  isControlHidden() { return this.stage === STEP_SETUP; }
  isControlDisabled(id) { return id === 'run' ? !!(this._m && this._m.running) : false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._m = this._fresh(id === 'on');
      this._verdict = null;
      this._verdictAge = -1;
      heldFor(this).reset();
    } else if (id === 'run') {
      // rebuild, do not resume: the clock is already at the end of the last run
      this._m = this._fresh(this.mode === 'on');
      this._verdict = null;
      this._verdictAge = -1;
      heldFor(this).reset();
      this._m.begin();
      this._seen[this.mode] = true;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge += d;
    const m = this._m;
    if (!m) return;
    const ev = m.step(d);
    if (ev && ev.includes('end')) this._resolve();
  }

  /** The resolve moment: what the demand drop did to the protein. */
  _resolve() {
    const held = this.mode === 'on';
    const m = this._m;
    const g = m.genes[0];
    const p = Math.round(g.P);
    if (held) {
      // 100 is the floor's ceiling, not the immortality's doing: the cell goes
      // on transcribing past the demand drop until all ten ribosome slots are
      // busy. Say which it is, or 70 -> 100 reads as immortality paying off.
      const busy = Math.min(m.alive(0), RIBO) * PROD;
      const full = busy - g.P * DECAY < 2.5;
      this._verdict = { text: `A still ${p}: no off${full ? ', the floor is full' : ''}`, good: false };
    } else {
      this._verdict = { text: `A down to ${p} in about an hour`, good: true };
    }
    this._verdictAge = 0;
    if (this._seen.off && this._seen.on) this.celebrate(BOX.x + BOX.w / 2, 250, 24);
  }

  busy() { return !!(this._m && this._m.running); }

  draw(ctx, c, t) {
    const held = heldFor(this);
    const m = this._m;
    const isHeld = this.mode === 'on';
    drawWall(ctx, c);
    // the two of them, then the bench they stand behind
    drawKabir(ctx, c, 66, 436, 0.6, this.stage === STEP_SETUP ? 'proud' : 'think', t);
    drawAjji(ctx, c, 624, 444, 0.7, t);
    drawBench(ctx, c);

    rr(ctx, BOX.x, BOX.y + 5, BOX.w, BOX.h, 14);
    ctx.fillStyle = darken(mix(c.bgSurface, c.s1, 0.12), 0.32);
    ctx.fill();
    rr(ctx, BOX.x, BOX.y, BOX.w, BOX.h, 14);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.12);
    ctx.fill();
    pill(ctx, c, "Ajji's cell, gene A", BOX.x + 16, BOX.y + 22, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, isHeld ? "Kabir's copies: held" : 'copies fade', BOX.x + BOX.w - 16, BOX.y + 22,
      { bg: isHeld ? c.warning : c.labelMuted, size: 14, align: 'right' });

    const g = drawPanel(ctx, c, { x: PANEL.x, y: PANEL.y, w: PANEL.w, h: PANEL.h, m, i: 0, held, key: 'w' });
    pill(ctx, c, held.get('rate', () => `copying: ${RATE_WORD[m.rates[0]]}`), g.cx, g.barY + g.barH + 20,
      { bg: c.labelMuted, size: 14 });
    pill(ctx, c, isHeld ? 'every copy padlocked' : 'nothing is holding them', g.cx, g.barY + g.barH + 46,
      { bg: isHeld ? c.warning : c.raised, ink: isHeld ? undefined : c.label, size: isHeld ? 15 : 14 });
    pill(ctx, c, 'tomorrow: Ajji breaks it', g.cx, g.barY + g.barH + 72, { bg: c.s5, size: 14 });
    pill(ctx, c, 'Kabir', 66, FOOT2, { bg: c.flame, size: 14 });
    pill(ctx, c, 'Ajji', 626, FOOT2, { bg: c.s5, size: 14 });
    this._drawFoot(ctx, c, t);
  }

  _drawFoot(ctx, c, t) {
    const m = this._m;
    const isHeld = this.mode === 'on';
    if (this.stage === STEP_SETUP) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'predict: can A ever come down?', 340, FOOT, { bg: c.warning, size: 16, ...q });
      pill(ctx, c, 'the dial is locked until you commit', 340, FOOT2, { bg: c.raised, ink: c.label, size: 14 });
      return;
    }
    if (this._verdict) {
      const q = popAt(this._verdictAge, 0.15);
      if (q) pill(ctx, c, this._verdict.text, 340, FOOT, { bg: this._verdict.good ? c.good : c.warning, size: 16, ...q });
      pill(ctx, c, this.stage === STEP_NAILS
        ? (isHeld ? 'held for tomorrow: the sabotage' : 'about an hour, then the copies are gone')
        : 'run it again', 340, FOOT2, { bg: c.raised, ink: c.label, size: 14 });
      return;
    }
    if (m.running) {
      // the demand step fires at 0.6 h: before it, the bar is not yet the answer
      const dropped = m.h >= SCHED.steps[1].h;
      const line = dropped
        ? (isHeld ? 'demand dropped: A did not' : 'demand dropped: A is falling')
        : (isHeld ? 'demand still 70: A holds' : 'copies fading: A is falling');
      pill(ctx, c, line, 340, FOOT, { bg: c.accent, size: 15 });
      pill(ctx, c, `hour ${m.h.toFixed(1)} of 5`, 340, FOOT2, { bg: c.raised, ink: c.label, size: 14 });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then run', 340, FOOT, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, this.stage === STEP_NAILS ? 'a copy that lasts has no off' : 'which world?', 340, FOOT2,
        { bg: c.raised, ink: c.label, size: 14 });
      return;
    }
    pill(ctx, c, 'turn the dial the other way and run', 340, FOOT, { bg: c.accent, size: 15 });
  }
}

/** A plain wooden bench the two of them stand behind. */
function drawBench(ctx, c) {
  rr(ctx, 6, 436, 668, 20, 9);
  ctx.fillStyle = darken(c.wood, 0.6);
  ctx.fill();
  rr(ctx, 6, 430, 668, 20, 9);
  ctx.fillStyle = darken(c.wood, 0.32);
  ctx.fill();
  rr(ctx, 18, 433, 644, 4, 2);
  ctx.fillStyle = lighten(c.wood, 0.22);
  ctx.fill();
}
