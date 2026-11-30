/**
 * ForestDetectiveScene - blk-l07-04-02-s02 (observe). The bench: two maize
 * plants in pots, a caterpillar on A, a wasp, and the tools that block one
 * channel at a time. The learner wounds A, watches two bench hours go by in
 * about eight seconds, and reads plant B's defence and the wasp's arrival off
 * the card. The log fills one row per experiment; the air is the one that
 * decides.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens     - pots at true scale, the plume drawn in colour, hours in seconds.
 *   1 Nothing blocked - wound A; B arms; the wasp finds the caterpillar.
 *   2 Air sealed     - a glass wall between the pots, soil and roots still shared.
 *   3 Pots apart     - air shared, the pots completely separate.
 *   4 The wasp's cage- released downwind, so the plume reaches it.
 *   5 Thread cut     - the fungal thread between their roots, and nothing changes.
 *
 * Canvas: the plume drifting, the wasp flying, the caterpillar chewing are all
 * continuous motion. Labels are chips and readings only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, alpha, mix, darken } from '../shared/StoryKit.js';
import {
  GEO, TWO, TRIALS, TRIAL_KEYS, BEAT_TRIAL, RUN_H, hms, pct, woundPoint,
  drawGarden, drawPot, drawMaize, drawCaterpillar, drawWasp, drawMolecule,
  drawGlassWall, drawPotBarrier, drawCage, drawRoots, drawWind,
  Bench, drawReadout, drawMeter, tag,
} from './ForestKit.js';

const S_LENS = 0, S_OPEN = 1, S_SEALED = 2, S_SPLIT = 3, S_WASP = 4, S_THREAD = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_OPEN, dwellMs: null }],
  [{ idx: S_SEALED, dwellMs: null }],
  [{ idx: S_SPLIT, dwellMs: null }],
  [{ idx: S_WASP, dwellMs: null }],
  [{ idx: S_THREAD, dwellMs: null }],
];

const SHORT = {
  none: 'no blocker', air: 'glass wall', pots: 'pot barrier',
  thread: 'thread cut', upwind: 'cage up', downwind: 'cage down',
};
const LOG_X = 420, LOG_W = 244;
const CARD1 = { y: 140, h: 116 };
const CARD2 = { y: 268, h: 184 };

export class ForestDetectiveScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Two maize plants in pots on a bench, with a caterpillar on plant A. Wound A and watch two hours: the air ' +
    'carries a coloured plume from A to B, B switches on its bitter defence chemicals about half an hour later and ' +
    'reaches the full 100 percent, and a parasitoid wasp flies in from downwind and lays its eggs in the ' +
    'caterpillar. Put a glass wall between the pots and B stays at zero although the soil and roots are still ' +
    'shared. Separate the pots completely and B still reaches the full reading. Cut the thread between the roots ' +
    'and B still reaches it. Release the wasp upwind of A and it never arrives, because the plume blows away from ' +
    'it; release it downwind and it arrives in about half an hour. The channel is the air.';

  static CONTROLS = [
    { type: 'select', id: 'trial', label: 'Setup:', options: TRIAL_KEYS.map((k) => ({ value: k, label: TRIALS[k].label })) },
    { type: 'button', id: 'go', label: 'Wound A' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new Bench({ key: 'none', a: TWO.A, b: TWO.B });
    this._log = [];              // { key, arm, wasp } one row per finished run
    this._doneAge = -1;
    this._verdict = null;
    this._shown = { h: '0 h 00 m', arm: '0%' };
    this._held = 0;
    this._found = false;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath();
        g.moveTo(x - 13, y - 9); g.lineTo(x + 13, y - 9);
        g.lineTo(x + 9, y + 10); g.lineTo(x - 9, y + 10);
        g.closePath(); g.fillStyle = mix(c.wood, c.s8, 0.55); g.fill();
        g.beginPath(); g.moveTo(x - 3, y - 9); g.lineTo(x - 3, y - 26);
        g.strokeStyle = c.mold; g.lineWidth = 3; g.stroke();
      }, text: 'pots at true scale', sub: 'maize seedlings, 20 cm' },
      { icon: (g, x, y) => { drawMolecule(g, c, x, y, 8, 0); }, text: 'the plume is drawn in colour', sub: 'no one can see it' },
      { icon: (g, x, y, t) => {
        g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2);
        g.fillStyle = c.s2; g.fill();
        g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 6) * 8, y + Math.sin(t * 6) * 8); g.stroke();
      }, text: 'two bench hours in about 8 s' },
    ];
  }

  enter(stage) {
    const key = BEAT_TRIAL[stage] ?? 'none';
    this._bench = new Bench({ key, a: TWO.A, b: TWO.B });
    this._doneAge = -1;
    this._verdict = null;
    this._shown = { h: '0 h 00 m', arm: '0%' };
    this._held = 0;
  }

  // -- Controls --------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._bench.running; }
  getControlValue(id) { return id === 'trial' ? this._bench.key : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'trial' && TRIALS[value]) {
      this._bench = new Bench({ key: value, a: TWO.A, b: TWO.B });
      this._doneAge = -1;
      this._verdict = null;
      this._shown = { h: '0 h 00 m', arm: '0%' };
      this._held = 0;
    } else if (id === 'go') {
      this._bench.wound();
      this._doneAge = -1;
      this._verdict = null;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._bench.running) return;
    const w = woundPoint(TWO.A);
    if (Math.hypot(p.x - w.x, p.y - w.y) < 60) this.onControlChange('go', true);
  }

  // -- Model -----------------------------------------------------------------

  busy() { return this._bench.running; }

  update(d) {
    if (this._bench.step(d) === 'done') this._finish();
    if (this._doneAge >= 0) this._doneAge += d;
    // hold the shown readings, then refresh them about once a second: a number
    // that re-renders every frame reads as two labels stacked on each other
    if (this._bench.running) {
      this._held += d;
      if (this._held > 1) {
        this._held = 0;
        this._shown.h = hms(this._bench.h);
        this._shown.arm = pct(this._bench.armed);
      }
    }
  }

  _finish() {
    const b = this._bench;
    const tr = TRIALS[b.key];
    // the reading is what the model actually reached, not a typed-in constant
    const arm = Math.round(b.armed * 100);
    this._verdict = { arm: tr.arm, wasp: tr.wasp, reading: arm };
    this._doneAge = 0;
    const row = { key: b.key, arm: tr.arm, wasp: tr.wasp, reading: arm };
    const at = this._log.findIndex((r) => r.key === b.key);
    if (at >= 0) this._log[at] = row; else this._log.push(row);
    if (this._log.length >= 4 && !this._found) {
      this._found = true;
      this.celebrate(TWO.B + 40, 250, 30);
    }
    this.requestUiUpdate?.();
  }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    const b = this._bench;
    drawGarden(ctx, c, t);
    if (b.cageSide) drawCage(ctx, c, b.cageX, 150);
    drawPot(ctx, c, TWO.A);
    drawPot(ctx, c, TWO.B);
    drawMaize(ctx, c, TWO.A, t, { wound: true, bite: b.bite, seed: 0 });
    drawMaize(ctx, c, TWO.B, t, { armed: b.armed, seed: 2, deaf: b.key === 'thread' ? false : false });
    b.drawPuff(ctx, c, t);
    drawCaterpillar(ctx, c, woundPoint(TWO.A).x - 2, woundPoint(TWO.A).y + 2, t, { chew: b.chew, s: 0.95 });
    if (b.waspArrived || b.waspU > 0) {
      const w = b.waspAt();
      drawWasp(ctx, c, w.x, w.y, Math.atan2(woundPoint(TWO.A).y - w.y, woundPoint(TWO.A).x - w.x), t,
        { fly: b.waspU < 1, s: 0.95 });
    }
    if (b.eggs > 0) {
      const w = woundPoint(TWO.A);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(w.x + 12 - i * 6, w.y + 14, 2.6 * b.eggs, 0, Math.PI * 2);
        ctx.fillStyle = c.label;
        ctx.fill();
      }
    }
    if (b.blocked) drawGlassWall(ctx, c, GEO.mid, t);
    // Each root system stays under its own pot whatever the blocker is, so the
    // barrier can be the thing that divides them. The fungal thread only runs
    // while the two still share soil: pots apart, there is nothing to run in.
    drawRoots(ctx, c, { a: TWO.A, b: TWO.B, threadCut: b.threadCut, noThread: b.barrier });
    if (b.barrier) drawPotBarrier(ctx, c, GEO.mid);
    drawWind(ctx, c, 170, 400, GEO.windY, t);
    // the Lens beat shows the bench only: a half-covered card behind the Lens
    // reads as leftover furniture, so nothing is drawn there
    if (this.stage === S_LENS) return;
    this._drawStageChips(ctx, c, t);
    this._drawCards(ctx, c, t);
    this._drawPrompt(ctx, c, t);
  }

  _drawStageChips(ctx, c, t) {
    const b = this._bench;
    const label = TRIALS[b.key].label;
    pill(ctx, c, label, 24, 40, { bg: b.blocked ? c.warning : c.s5, size: 15, align: 'left' });
    if (b.blocked) tag(ctx, c, 'air sealed', 110, 216, GEO.mid, 230, c.warning, this.age, 0.2);
    if (b.barrier) tag(ctx, c, 'pots apart', 110, 216, GEO.mid, 256, c.accent, this.age, 0.2);
    if (b.threadCut) tag(ctx, c, 'thread cut', 110, 216, GEO.mid, GEO.rootTop + 16, c.warning, this.age, 0.2);
    if (b.cageSide) {
      pill(ctx, c, b.cageSide === 'up' ? 'upwind of A' : 'downwind of A', b.cageX, 76,
        { bg: b.cageSide === 'up' ? c.bad : c.good, size: 14 });
      if (b.cageSide === 'up') pill(ctx, c, 'no plume here', b.cageX, 202, { bg: c.labelMuted, size: 14 });
    }
    if (b.cageSide === 'down' && !b.waspArrived && b.waspU > 0) {
      pill(ctx, c, 'up the gradient', 236, 252, { bg: c.s1, size: 14 });
    }
    if (b.firstHit != null && b.armed > 0 && b.armed < 1) {
      pill(ctx, c, 'genes on', 200, 100, { bg: c.s3, size: 14, scale: 1 + 0.03 * Math.sin(t * 4) });
    }
  }

  _drawCards(ctx, c, t) {
    const b = this._bench;
    drawReadout(ctx, c, LOG_X, CARD1.y, LOG_W, CARD1.h, 'measuring', [
      { label: 'time', value: this._shown.h, col: c.labelMuted },
      { label: "B's defence", value: this._shown.arm, col: b.armed > 0.5 ? c.good : c.label },
      { label: 'wasp', value: this._waspShown(), col: this._waspCol(c) },
    ]);
    drawMeter(ctx, c, LOG_X + 14, CARD1.y + 96, LOG_W - 28, b.armed, b.armed > 0.02 ? c.good : c.stroke);
    this._drawLog(ctx, c);
  }

  _waspShown() {
    const b = this._bench;
    if (this._verdict) {
      return this._verdict.wasp == null ? 'never' : `${this._verdict.wasp.toFixed(1)} h`;
    }
    if (b.key === 'upwind') return 'waiting';
    if (!b.waspArrived) return b.waspU > 0 ? 'in flight' : '-';
    return `${TRIALS[b.key].wasp.toFixed(1)} h`;
  }

  _waspCol(c) {
    const b = this._bench;
    if (this._verdict) return this._verdict.wasp == null ? c.bad : c.good;
    return b.key === 'upwind' ? c.warning : c.label;
  }

  _drawLog(ctx, c) {
    const rows = this._log;
    drawReadout(ctx, c, LOG_X, CARD2.y, LOG_W, CARD2.h, 'your runs', []);
    // The card is 184 tall and there are six trials, so the rows run on a 23 px
    // pitch: every one of them stays inside the card, which a 30 px pitch put
    // only true of the first four.
    const hy = CARD2.y + 30;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 13);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('experiment', LOG_X + 14, hy);
    ctx.textAlign = 'right';
    ctx.fillText('B', LOG_X + 176, hy);
    ctx.fillText('wasp', LOG_X + 230, hy);
    rows.forEach((r, i) => {
      const y = CARD2.y + 54 + i * 23;
      ctx.strokeStyle = alpha(c.stroke, 0.35);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(LOG_X + 12, y - 12);
      ctx.lineTo(LOG_X + LOG_W - 12, y - 12);
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.fillText(SHORT[r.key] ?? r.key, LOG_X + 14, y);
      ctx.fillStyle = r.arm ? c.good : c.bad;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'right';
      ctx.fillText(`${r.reading}%`, LOG_X + 176, y);
      ctx.fillStyle = r.wasp == null ? c.bad : c.label;
      ctx.fillText(r.wasp == null ? 'never' : `${r.wasp.toFixed(1)} h`, LOG_X + 230, y);
    });
    if (!rows.length) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.fillText('wound A to start one', LOG_X + 14, CARD2.y + 62);
    }
    if (this._found && this._doneAge >= 0) {
      const p = popAt(this._doneAge, 0.3);
      // the lane the "run the next setup" chip vacates, which is free by the
      // time the fourth run lands; over the card it would sit on the readings
      if (p) pill(ctx, c, 'the channel is the air', 280, 200, { bg: c.s3, size: 15, ...p });
    }
  }

  _drawPrompt(ctx, c, t) {
    const b = this._bench;
    // Fixed lanes above the plants (which top out near y = 234) and clear of the
    // readout card (x >= 424, y >= 140), so a chip never lands on a face, a
    // leaf, the card or another chip.
    if (this._doneAge >= 0) {
      const p = popAt(this._doneAge, 0.15);
      if (p) {
        pill(ctx, c, this._verdict.arm ? 'B armed itself' : 'B did nothing',
          200, 112, { bg: this._verdict.arm ? c.good : c.bad, size: 16, ...p });
        const never = this._verdict.wasp == null;
        pill(ctx, c, never ? 'the wasp never came' : 'the wasp found it',
          470, 112, { bg: never ? c.bad : c.s1, size: 15, ...p });
      }
      if (this._log.length < 5) {
        const q = popAt(this._doneAge, 0.8);
        if (q) pill(ctx, c, 'run the next setup', 280, 200,
          { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4), ...q });
      }
      return;
    }
    if (b.running) {
      const p = popAt(this.age, 0.1);
      pill(ctx, c, `hour ${this._shown.h}`, 280, 200, { bg: c.accent, size: 16, ...(p || {}) });
      return;
    }
    const hint = {
      1: 'wound A', 2: 'wound A, air sealed', 3: 'wound A, pots apart',
      4: 'release the wasp downwind', 5: 'wound A, thread cut',
    }[this.stage];
    pill(ctx, c, hint, 280, 200, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
