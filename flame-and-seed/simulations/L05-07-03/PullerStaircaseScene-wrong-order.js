/**
 * PullerStaircaseScene-wrong-order - blk-l05-07-03-s05 (what-if). Kabir puts
 * the pullers in the wrong order, strongest first, and the chain that worked a
 * moment ago stops after one step. The learner must commit to an answer before
 * the dial appears, then turn it and watch the pair fall onto the strongest
 * puller and fail to climb off it.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the wall with the pullers the wrong way round and nothing moving;
 *              the question on a chip. Every control is hidden, so the answer
 *              is committed before the world can be turned.
 *   1 run   - the dial. OFF runs the real line, weak to strong: six hops, ten
 *             ions, one water. ON reverses it: the pair lands on the strongest
 *             puller in one 0.82 V fall, it pushes its ions once, and the next
 *             puller is weaker, so the pair cannot climb and the chain dies.
 *   2 nails - the result stays on screen with the rule it nails: the line has to
 *             run weak to strong, because the stronger puller wins every step.
 *
 * Canvas: the same drawn bench, because the thing that has to be seen is a pair
 * of electrons trying to climb a step and sliding back. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, mix, lighten } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  L, G, BLOCK_BY_ID, ORDER_RIGHT, ORDER_WRONG, Run, blockPlaces, drawWall as drawMembrane,
  drawBlock, drawLadder, drawOxygenAt, drawWater, drawIons, drawRec, drawBucket,
  drawElectron, rungY, fmtVolts, O2_X, O2_V, NADH_V,
} from './PullerKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const V_KEY = { b1: 's5', b2: 's2', b3: 's3', b4: 's8' };

export class PullerStaircaseSceneWrongOrder extends StoryScene {
  static CONTINUOUS = false;      // one bounded run at a time: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The same line of pullers in the wall of a mitochondrion, with a dial that puts the strongest puller first. ' +
    'With the real order, weak to strong, a pair of electrons from NADH slides down six small falls to oxygen, ' +
    'three pullers push ten hydrogen ions across the wall and one water is made. With the order reversed the pair ' +
    'falls in one 0.82 volt step onto the strongest puller, which pushes its ions once, and the next puller is ' +
    'weaker than where the electrons now sit, so they cannot climb: the chain is dead after one step.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Strongest puller first: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Strongest puller first: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the chain' },
  ];

  constructor(container, config) {
    super(container, config);
    this._fresh('off');
  }

  _fresh(mode) {
    this.mode = mode;
    this._dialled = false;
    this._done = -1;
    this._run = new Run({ world: mode === 'on' ? 'wrong' : 'real', carrier: 'nadh', order: this._order });
  }

  get _order() { return this.mode === 'on' ? ORDER_WRONG : ORDER_RIGHT; }

  lensRows() { return []; }

  enter(stage) {
    // A beat reached directly has to read on its own: the run and nails beats
    // open with the dial already turned and the run over.
    this._fresh(stage === S_SETUP ? 'off' : 'on');
    if (stage >= S_RUN) {
      this._dialled = true;
      this._run.start();
      for (let i = 0; i < 400 && this._run.ph !== 'done' && !this._run.stuck; i++) this._run.step(0.05);
    }
  }

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;              // the prediction comes first
    if (id === 'run') return false;
    return this.stage !== S_RUN && this.stage !== S_NAILS;
  }
  isControlDisabled(id) { return this._run.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this._fresh(id);
      this._run.start();
    } else if (id === 'run') {
      this._run = new Run({ world: this.mode === 'on' ? 'wrong' : 'real', carrier: 'nadh', order: this._order });
      this._run.start();
      this._done = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const ev = this._run.step(d);
    if (this._run.stuck && this._done < 0) {
      this._done = 0;
      this.celebrate(W / 2, 240, 26);          // the find: the chain dies after one step
      this.requestUiUpdate?.();
    }
    if (ev === 'water') { this._done = 0; this.celebrate(O2_X - 60, rungY(O2_V) - 40, 22); }
    if (this._done >= 0 && this._done < 1) this._done += d;
  }

  busy() { return this._run.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const run = this._run;
    const st = this.stage;
    const on = this.mode === 'on';
    drawMembrane(ctx, c, t, { seats: blockPlaces({ order: this._order }).map((b) => b.x), matrix: true, gap: st >= S_RUN });
    drawLadder(ctx, c, { stations: run.stations, col: on ? c.bad : c.s3 });
    for (let i = 1; i < run.stations.length; i++) {
      const a = run.stations[i - 1], b = run.stations[i];
      pill(ctx, c, fmtVolts(b.v - a.v) + ' V', (a.x + b.x) / 2 + (i === 1 ? 20 : 0), rungY(b.v) + 26, {
        bg: b.v <= a.v ? c.bad : c.warning, size: 14,
      });
    }
    for (const b of blockPlaces({ order: this._order })) {
      const spec = BLOCK_BY_ID[b.id];
      const hot = run.landed && run.landed.id === b.id && !run.done;
      drawBlock(ctx, c, b.x, L.blockY, {
        key: V_KEY[b.id], face: spec.face, measured: true, volts: spec.v,
        pumps: st >= S_RUN ? spec.pumps : 0, pumped: hot && spec.pumps > 0, t,
      });
    }
    drawOxygenAt(ctx, c, O2_X, rungY(O2_V), t);
    drawBucket(ctx, c, 44, rungY(NADH_V) + 42, 0.78, t, {
      n: run.ph === 'idle' ? 2 : 0, label: false, charge: false, mood: 'happy', bob: run.ph === 'idle',
    });
    pill(ctx, c, 'NADH', 44, rungY(NADH_V) + 96, { bg: c.s4, size: 15 });
    if (run.ph !== 'idle') {
      const p = run.pos();
      for (let i = 0; i < 2; i++) drawElectron(ctx, c, p.x + (i === 0 ? -9 : 9), p.y - 20, 9, t);
    }
    if (run.stuck) this._blocked(ctx, c);
    if (run.water) drawWater(ctx, c, O2_X - 44, rungY(O2_V) + 2, 1.15, t);
    if (st >= S_RUN) drawIons(ctx, c, run, t, true);
    this._strongest(ctx, c, t);
    this._rec(ctx, c);
    this._chips(ctx, c, t);
  }

  /** The cross on the step the pair could not climb. */
  _blocked(ctx, c) {
    const a = this._run.at, b = this._run.next;
    if (!b) return;
    const x = (a.x + b.x) / 2, y = rungY((a.v + b.v) / 2);
    ctx.save();
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 11); ctx.lineTo(x + 11, y + 11);
    ctx.moveTo(x + 11, y - 11); ctx.lineTo(x - 11, y + 11);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'they cannot climb', x, y - 62, { bg: c.bad, size: 14, ...popAt(this._done, 0.1) });
  }

  /** Which puller is the strongest, so the order on screen can be read at a glance. */
  _strongest(ctx, c, t) {
    const places = blockPlaces({ order: this._order });
    const strong = places.find((b) => b.id === 'b4');
    if (!strong) return;
    pill(ctx, c, 'the strongest', strong.x, L.blockY + 44, { bg: c.s8, size: 14, ...popAt(this.age, 0.3) });
    for (const b of places) {
      if (b.id === 'b4') continue;                 // it already carries the 'strongest' tag
      const spec = BLOCK_BY_ID[b.id];
      if (this.stage < S_RUN) continue;
      pill(ctx, c, spec.pumps ? `${spec.pumps} ions` : 'no ions', b.x, L.blockY + 44, {
        bg: spec.pumps ? c.s1 : lighten(c.labelMuted, 0.3), size: 14,
      });
    }
  }

  _rec(ctx, c) {
    const run = this._run;
    const hop = run.lastHop;
    drawRec(ctx, c, [
      { label: 'hops made', value: run.hops.length, col: c.label },
      { label: 'the first hop', value: hop ? `${fmtVolts(hop.dv)} V` : G.minus + G.minus, col: c.label },
      { label: 'volts used', value: `${fmtVolts(run.used)} V`, col: run.used > 0 ? c.good : c.label },
      { label: 'ions across', value: run.crossed, col: run.crossed ? c.s1 : c.label },
      { label: 'water made', value: run.water, col: run.water ? c.water : c.label },
    ]);
  }

  _chips(ctx, c, t) {
    const st = this.stage;
    const run = this._run;
    const q = popAt(this.age, 0.3);
    if (st === S_SETUP) {
      // the label, not the question: the slide poses the full prediction, and
      // a longer chip here collides with the matrix tag in the top right
      pill(ctx, c, 'predict: how far do the electrons get?', W / 2, L.hintY, {
        bg: c.accent, size: 16, display: true, scale: 1 + 0.04 * Math.sin(t * 5),
      });
      drawKabir(ctx, c, 600, 430, 0.62, 'think', t);
      pill(ctx, c, 'Kabir', 600, 380, { bg: c.s6, size: 14 });
      return;
    }
    if (st === S_NAILS) {
      pill(ctx, c, 'the line must run weak to strong', 340, 34, { bg: c.good, size: 15, ...q });
      pill(ctx, c, 'the stronger puller wins, every step', 340, 66, { bg: c.warning, size: 14, ...popAt(this.age, 0.7) });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then run', W / 2, L.hintY, { bg: c.accent, size: 16, display: true, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const text = run.busy ? (this.mode === 'on' ? 'one big fall, onto the strongest' : 'down the line, one small step at a time')
      : run.stuck ? 'dead after one step'
        : run.done ? 'all the way to oxygen' : 'waiting';
    pill(ctx, c, text, W / 2, L.hintY, {
      bg: run.stuck ? c.bad : run.done ? c.good : c.warning, size: 15, display: true,
      scale: run.busy ? 1 + 0.03 * Math.sin(t * 4) : 1,
    });
    if (this.stage === S_RUN && this.mode === 'on' && !run.busy && run.stuck) {
      const p = popAt(this._done, 0.3);
      pill(ctx, c, 'one push, then nothing', 300, 396, { bg: c.bad, size: 15, ...(p || {}) });
      pill(ctx, c, 'no water made', 508, 396, { bg: c.warning, size: 15, ...popAt(this._done, 0.5) });
    }
  }
}
