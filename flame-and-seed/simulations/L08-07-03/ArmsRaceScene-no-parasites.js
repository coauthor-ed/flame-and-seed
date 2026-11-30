/**
 * ArmsRaceScene-no-parasites - blk-l08-07-03-s05 (what-if). Kabir's world with
 * no parasites at all is a world of clones. Two host populations share one dish:
 * hosts that shuffle their genes, and a field cut from a single parent. The dial
 * puts the parasite back.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - both fields standing at 26, the parasite struck out between them,
 *             and the prediction question on the canvas. Every control is
 *             hidden, so the learner commits before the dial appears.
 *   1 run   - the parasite dial and Run 400 generations. Turning the dial
 *             re-runs the world on the spot, so both answers are one tap apart.
 *   2 nails - the result stays on screen and the two cost-of-sex chips come in.
 *
 * Canvas: two crowds sharing a bar of 120 places, and a parasite that is either
 * struck out or in the dish. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, stadium, mix, darken, alpha, mulberry32, outBack } from '../shared/StoryKit.js';
import {
  Race, Run, drawBench, drawDish, drawHostCell, drawParasite, drawKabir,
  WF_GENS, WF_SECONDS, WF_CARRY, WF_START, WF_KEYS, WF_BABY, SEED,
} from './ArmsRaceKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const BAR = { x: 108, y: 58, w: 342, h: 28 };
const DIAL = { x: 600, y: 78, r: 24 };
const DISHES = [
  { key: 'sexual', x: 16, y: 128, w: 292, h: 204, col: 's1', name: 'hosts that shuffle', rate: `${WF_BABY.sexual} young each` },
  { key: 'clone', x: 372, y: 128, w: 292, h: 204, col: 's5', name: 'clones', rate: `${WF_BABY.clone} young each` },
];
const FOOT = { x: 16, y: 386, w: 648, h: 114 };
const SLOTS = 22;

export class ArmsRaceSceneNoParasites extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two host populations share one dish of 120 places: hosts that shuffle their genes, making 1.3 young a ' +
    'generation, and a field of clones cut from one parent, making 1.9. With no parasites at all the clones take ' +
    'the dish and the shuffling hosts are out-bred. Turn the parasite dial back on and one key opens every clone, ' +
    'the clone field collapses, and the hosts that shuffle are still there. Sex costs a third of the young and pays ' +
    'only when something is chasing you.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Parasites: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Parasites: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run 400 generations' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';                 // the host lights the button whose id matches
    this._dialled = false;
    this._pred = null;                 // the learner's committed answer
    this._result = null;
    this._verdictAge = -1;
    this._race = null;
    this._run = null;
    this._slots = [new Array(SLOTS).fill(-1), new Array(SLOTS).fill(-1)];
    this._keySlots = new Array(10).fill(-1);
    this._fan = [new Array(SLOTS).fill(9), new Array(SLOTS).fill(9)];
    this._popT = 0;
    this._rnd = mulberry32(SEED + 23);
    this._shown = { a: WF_START, b: WF_START, keys: 0, fill: 0 };
    this._lastSnap = -9;
    this._build();
  }

  // -- Model ---------------------------------------------------------------------
  _species() {
    return [
      { kind: 'sexual', shuffle: true, baby: WF_BABY.sexual, start: WF_START },
      { kind: 'clone', shuffle: false, baby: WF_BABY.clone, start: WF_START },
    ];
  }

  _build() {
    // the drawn crowd is dealt from a fresh stream on every rebuild, so the same
    // beat always deals the same cards however many beats came before it
    this._rnd = mulberry32(SEED + 23);
    this._race = new Race({
      seed: SEED, parasite: this.mode === 'on', shared: true, hunt: 1,
      carry: WF_CARRY, keyStart: WF_KEYS, species: this._species(),
    });
    this._run = new Run(this._race, WF_GENS, WF_SECONDS);
    this._slots.forEach((s) => s.fill(-1));
    this._keySlots.fill(-1);
    this._fan.forEach((f) => f.fill(9));
    this._deal();
    this._lastSnap = -9;
    this._snapshot();
  }

  _deal() {
    this._popT = 0;
    for (let j = 0; j < 2; j++) {
      const pool = this._race.pool(j);
      for (let i = 0; i < SLOTS; i++) {
        if (this._slots[j][i] >= 0 && this._rnd() < 0.62) continue;
        const k = Race.dealFrom(pool, this._rnd);
        if (k >= 0 && k !== this._slots[j][i]) { this._slots[j][i] = k; this._fan[j][i] = 0; }
      }
    }
    const kp = this._race.keyPool();
    for (let i = 0; i < this._keySlots.length; i++) {
      if (this._keySlots[i] >= 0 && this._rnd() < 0.62) continue;
      const k = Race.dealFrom(kp, this._rnd);
      if (k >= 0 && k !== this._keySlots[i]) this._keySlots[i] = k;
    }
  }

  _snapshot() {
    const r = this._race;
    this._shown = { a: r.species[0].pop.length, b: r.species[1].pop.length, keys: r.keys.length, fill: r.totalHosts };
  }

  // -- Beats ------------------------------------------------------------------------
  enter(stage) {
    if (stage === S_SETUP) { this._pred = null; this._dialled = false; this._result = null; }
    if (stage === S_NAILS) { this.requestUiUpdate?.(); return; }   // keep the run the learner watched
    this._build();
    this._verdictAge = -1;
    this.requestUiUpdate?.();
  }

  // -- Controls -----------------------------------------------------------------------
  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'run' && this._run.running; }
  onControlChange(id) {
    if (!this._guard(id) || this._run.running) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._build();
      this._run.go();
    } else if (id === 'run') {
      this._run.go();
    }
    this._verdictAge = -1;
    this._result = null;
    this.requestUiUpdate?.();
  }

  // -- Pointer: the prediction, on the setup beat only ---------------------------------
  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pred) return;
    if (p.y < 424 || p.y > 462) return;
    if (Math.abs(p.x - 250) < 110) this._pred = 'clone';
    else if (Math.abs(p.x - 470) < 110) this._pred = 'sexual';
    else return;
    this.requestUiUpdate?.();
  }

  // -- Model ----------------------------------------------------------------------------
  busy() { return this._run.running; }

  update(d) {
    if (this._run.running) {
      this._run.step(d);
      this._popT += d;
      if (this._popT > 0.5) this._deal();
      for (const f of this._fan) for (let i = 0; i < f.length; i++) f[i] += d;
      if (!this._run.running) this._land();
    }
    // The readouts are re-read once a second, and only while the model moves.
    if (this._run.running && this._run.t - this._lastSnap > 1) { this._snapshot(); this._lastSnap = this._run.t; }
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  _land() {
    const r = this._race;
    const a = r.species[0].pop.length, b = r.species[1].pop.length;
    this._result = { a, b, keys: r.keys.length, clonesWin: b > a * 2, caught: b < WF_START * 0.6 && this.mode === 'on' };
    this._verdictAge = 0;
    this._snapshot();
    if (this.mode === 'on' && this._result.caught) this.celebrate(DISHES[1].x + DISHES[1].w / 2, 190, 26);
    this.requestUiUpdate?.();
  }

  // -- Draw --------------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawBench(ctx, c);
    pill(ctx, c, 'one dish, two kinds of host', 24, 30, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `parasites: ${this.mode === 'on' ? 'ON' : 'OFF'}`, 656, 30,
      { bg: this.mode === 'on' ? c.bad : c.good, size: 14, align: 'right' });
    this._drawBar(ctx, c);
    this._drawDial(ctx, c, t);
    this._drawDish(ctx, c, 0, t);
    this._drawDish(ctx, c, 1, t);
    this._drawParasite(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  _drawBar(ctx, c) {
    const s = this._shown;
    const total = Math.max(1, WF_CARRY);
    const used = Math.min(1, (s.a + s.b) / total);
    stadium(ctx, BAR.x, BAR.y, BAR.w, BAR.h);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.4);
    ctx.fill();
    const w = BAR.w * used;
    const wa = w * (s.a / Math.max(1, s.a + s.b));
    ctx.save();
    rr(ctx, BAR.x + 2, BAR.y + 2, Math.max(0, w - 4), BAR.h - 4, (BAR.h - 4) / 2);
    ctx.clip();
    ctx.fillStyle = c.s5;
    ctx.fillRect(BAR.x, BAR.y, w, BAR.h);
    ctx.fillStyle = c.s1;
    ctx.fillRect(BAR.x, BAR.y, wa, BAR.h);
    ctx.restore();
    pill(ctx, c, `${WF_CARRY} places`, 56, BAR.y + BAR.h / 2, { bg: c.labelMuted, size: 13 });
  }

  /** A real dial on the canvas, so the world the learner is in is visible. */
  _drawDial(ctx, c, t) {
    const on = this.mode === 'on';
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y + 3, DIAL.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.r, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = on ? c.bad : c.stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    const ang = on ? a0 + (a1 - a0) * 0.8 : a0 + (a1 - a0) * 0.2;
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(DIAL.x, DIAL.y);
    ctx.lineTo(DIAL.x + Math.cos(ang) * (DIAL.r - 9), DIAL.y + Math.sin(ang) * (DIAL.r - 9));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.restore();
    pill(ctx, c, on ? 'ON' : 'OFF', DIAL.x, DIAL.y + DIAL.r + 14, { bg: on ? c.bad : c.good, size: 13 });
    pill(ctx, c, on ? 'every clone' : 'nothing to fear', DIAL.x, DIAL.y + DIAL.r + 40,
      { bg: on ? c.bad : c.good, size: 12 });
  }

  _drawDish(ctx, c, j, t) {
    const d = DISHES[j];
    const body = c[d.col];
    const n = j === 0 ? this._shown.a : this._shown.b;
    drawDish(ctx, c, { x: d.x, y: d.y, w: d.w, h: d.h }, { broth: mix(c.bgSurface, body, 0.2) });
    pill(ctx, c, d.name, d.x + d.w / 2, d.y - 16, { bg: body, size: 15 });
    const shown = Math.min(SLOTS, n);
    const cols = Math.min(11, Math.max(1, shown));
    for (let i = 0; i < shown; i++) {
      const k = this._slots[j][i] < 0 ? 0 : this._slots[j][i];
      const f = this._fan[j][i];
      const sc = f < 0.3 ? 1 + 0.32 * outBack(f / 0.3) : 1;
      const x = d.x + 26 + (i % cols) * ((d.w - 52) / Math.max(1, cols - 1));
      const y = d.y + d.h - 52 - Math.floor(i / cols) * 26;
      drawHostCell(ctx, c, x, y, 7.5 * sc, k, { t, col: body });
    }
    if (this.mode === 'on' && this._race.gens > 25) {
      for (let i = 0; i < 3; i++) {
        drawParasite(ctx, c, d.x + 40 + i * 26, d.y + 34 + Math.sin(t * 2 + i * 2) * 3, 8,
          this._keySlots[i] < 0 ? 0 : this._keySlots[i], { t });
      }
    }
    pill(ctx, c, `${n} hosts`, d.x + d.w / 2, d.y + d.h + 20, { bg: body, size: 17, display: true });
    pill(ctx, c, d.rate, d.x + d.w / 2, d.y + d.h + 44, { bg: c.labelMuted, size: 13 });
  }

  _drawParasite(ctx, c, t) {
    if (this.mode === 'on') return;
    drawParasite(ctx, c, 340, 224, 13, 0, { t, alpha: 0.6, tail: 0.5 });
    ctx.save();
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(325, 209);
    ctx.lineTo(355, 239);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'none at all', 340, 266, { bg: c.bad, size: 14 });
  }

  _drawFoot(ctx, c, t) {
    const { x, y, w, h } = FOOT;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    if (this.stage === S_SETUP) return this._footSetup(ctx, c, t);
    return this._footRun(ctx, c, t);
  }

  _footSetup(ctx, c, t) {
    drawKabir(ctx, c, 66, 470, 0.6, 'proud', t);
    pill(ctx, c, 'who wins, with none chasing?', 430, 404, { bg: c.accent, size: 16 });
    pill(ctx, c, 'the clones take the dish', 240, 444, { bg: this._pred === 'clone' ? c.good : c.s5, size: 15 });
    pill(ctx, c, 'the shuffling hosts hold on', 520, 444, { bg: this._pred === 'sexual' ? c.good : c.s1, size: 15 });
    if (this._pred) {
      const a = popAt(this.age, 0.1);
      pill(ctx, c, 'prediction locked', 400, 482, { bg: c.good, size: 14, ...(a || {}) });
    } else {
      pill(ctx, c, 'tap one to commit', 400, 482, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _footRun(ctx, c, t) {
    const r = this._result;
    const a = this._verdictAge >= 0 ? popAt(this._verdictAge, 0.1) : null;
    if (this._run.running) {
      pill(ctx, c, 'four hundred generations...', 340, 404, { bg: c.accent, size: 16 });
      return;
    }
    if (!r) {
      pill(ctx, c, this._dialled ? 'press Run 400 generations' : 'turn the dial, then run', 340, 410,
        { bg: c.accent, size: 17, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, this.mode === 'on' ? 'one key is hunting the clones' : 'nothing is hunting anybody', 340, 448,
        { bg: this.mode === 'on' ? c.bad : c.labelMuted, size: 14 });
      return;
    }
    if (this.mode === 'off') {
      pill(ctx, c, r.clonesWin ? 'the clones take the dish' : 'the clones fall behind', 340, 406,
        { bg: c.warning, size: 17, display: true, ...(a || {}) });
      pill(ctx, c, `${r.a} shuffling, ${r.b} clones`, 340, 436, { bg: c.labelMuted, size: 15, ...(a || {}) });
    } else {
      pill(ctx, c, r.caught ? 'one key opens every clone' : 'the clones hold on', 340, 406,
        { bg: r.caught ? c.good : c.warning, size: 17, display: true, ...(a || {}) });
      pill(ctx, c, `${r.a} shuffling, ${r.b} clones, ${r.keys} keys`, 340, 436, { bg: c.labelMuted, size: 15, ...(a || {}) });
    }
    if (this._pred) {
      const b = popAt(this._verdictAge, 0.6);
      const right = (this.mode === 'off') === (this._pred === 'clone');
      pill(ctx, c, right ? 'your prediction held' : 'the other way round', 340, 464,
        { bg: right ? c.good : c.warning, size: 14, ...(b || {}) });
    }
    if (this.stage === S_NAILS) {
      const c1 = popAt(this.age, 0.2);
      pill(ctx, c, 'sex costs a third of the young', 210, 484, { bg: c.s6, size: 15, ...(c1 || {}) });
      const c2 = popAt(this.age, 0.8);
      pill(ctx, c, 'and pays only when chased', 500, 484, { bg: c.good, size: 15, ...(c2 || {}) });
    }
  }
}
