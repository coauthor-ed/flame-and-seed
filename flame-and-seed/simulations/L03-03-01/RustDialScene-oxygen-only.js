/**
 * RustDialScene-oxygen-only - blk-l03-03-01-s06 (what-if). Kabir's rule that
 * rust is just oxygen: it says the dry nail, with the most air and nothing in
 * the way, must rust fastest. Switch the rule on and the four nails are ranked
 * its way - and the month the model runs says the dry nail barely rusts at all,
 * so the rule fails on its very first pick.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir and his rule, the four nails, and the question: what does
 *             the rule predict for the nail in dry air? Every control is shut.
 *   1 run   - the OFF/ON dial. ON ranks the nails the rule's way and the real
 *             month runs underneath: three crosses and one tick. OFF shows the
 *             order the measurements really give, four ticks.
 *   2 nails - the result stays up; two chips say what the rule got wrong.
 *
 * Canvas: the month creeping up the four shafts and the ranks filling in.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, rr, font, darken } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { NAILS, TRUE_RANK, RULE_RANK, Readout, RustRun, drawStation, drawBar, drawTick, plate } from './RustKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const L = {
  headY: 148,
  shelfY: 300,
  xs: [100, 262, 424, 586],
  tagY: 326,
  barY: 352,
  rankY: 392,
};

export class RustDialSceneOxygenOnly extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's rule that rust is just oxygen, beside the four nails. Switched on, the rule ranks the dry nail first, " +
    'because it has the most air and nothing in the way, then the half-wet nail, then salt water, then the nail under ' +
    'water. The month the scene runs gives the dry nail 2% rust, still water 9%, the half-wet nail 55% and salt water ' +
    '80%, so three of the rule four ranks are wrong and it fails on its first pick. Switched off, the real order is ' +
    'salt water, half in and half out, still water, dry air, and all four ranks are right.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's rule: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rule: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the month' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._run = new RustRun(NAILS);
    this._q = [0, 1, 2, 3].map(() => new Readout(0.01, 0.5));
    this._dialled = false;
    this._verdictAge = -1;
    this._fired = false;
  }

  enter(stage) {
    if (stage === S_NAILS) {
      // the nails beat keeps the result on screen: jump the month to its end
      if (!this._dialled) { this.mode = 'on'; this._dialled = true; }
      this._run.u = 1;
      this._run.running = false;
      this._run.done = true;
      for (let i = 0; i < 4; i++) this._q[i].set(this._run.frac(i));
      this._verdictAge = -1;
      return;
    }
    this._run.reset(NAILS);
    this._dialled = false;
    this._verdictAge = -1;
    this._fired = false;
    this._q.forEach((q) => q.set(0));
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._run.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._run.start();
      this._q.forEach((q) => q.set(0));
      this._verdictAge = -1;
      this._fired = false;
    } else if (id === 'run') {
      this._run.start();
      this._q.forEach((q) => q.set(0));
      this._verdictAge = -1;
      this._fired = false;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._verdictAge >= 0 && this._verdictAge < 3) this._verdictAge += d;
    for (let i = 0; i < 4; i++) this._q[i].push(this._run.frac(i), d);
    if (this._run.step(d) === 'done' && !this._fired) {
      this._fired = true;
      this._verdictAge = 0;
      const worst = this._shown === 'rule' ? 0 : 3;
      this.celebrate(L.xs[worst], 250, 30);
    }
  }

  get _shown() { return this.mode === 'on' ? 'rule' : 'real'; }

  busy() { return this._run.busy(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    // Kabir and his rule
    drawCard(ctx, c, 20, 20, 540, 80);
    pill(ctx, c, "Kabir's rule", 120, 46, { bg: c.warning, size: 15, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 19);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('rust is just oxygen', 46, 80);
    drawKabir(ctx, c, 606, 104, 0.62, this.stage === S_SETUP ? 'think' : 'oops', t);

    // the bars carry the running month; the caption only claims to be the
    // thirty-day figure once the run is done and the numbers have stopped moving
    pill(ctx, c, this._run.done ? 'rust after 30 days' : 'rust so far', 100, L.headY,
      { bg: c.labelMuted, size: 14 });
    pill(ctx, c, this.mode === 'on' ? "Kabir's rule: ON" : 'the real world', 524, 46,
      { bg: this.mode === 'on' ? c.bad : c.good, size: 14, align: 'right' });

    drawShelf(ctx, c, 20, 660, L.shelfY);
    for (let i = 0; i < 4; i++) {
      const n = NAILS[i];
      const x = L.xs[i];
      const pct = Math.round(this._q[i].v * 100);
      drawStation(ctx, c, x, L.shelfY, { nail: n, rust: this._q[i].v, t, jw: 92, jh: 124, nailH: 98, nw: 10, seed: 3 + i * 4 });
      pill(ctx, c, n.tag, x, L.tagY, { bg: c.labelMuted, size: 14 });
      drawBar(ctx, c, x - 52, L.barY, 104, 20, this._q[i].v);
      // the figure rides ON the bar it measures: 2% against 80% is the whole
      // refutation, and it reaches a sighted reader only here. It cannot go in
      // the tag above - "half in, half out  55%" is wider than the 162 px the
      // four stations share - so it sits on the bar, on its own plate, which
      // stays readable over both the empty track and the rust fill.
      plate(ctx, c, `${pct}%`, x, L.barY + 10, { size: 13 });
      if (this._dialled) this._rank(ctx, c, i, x);
    }
    this._beat(ctx, c, t);
  }

  /** The rank this world gives the nail, and whether the month agrees. */
  _rank(ctx, c, i, x) {
    const id = NAILS[i].id;
    const shown = this._shown === 'rule' ? RULE_RANK : TRUE_RANK;
    const place = shown.indexOf(id) + 1;
    const real = TRUE_RANK.indexOf(id) + 1;
    const ok = place === real;
    rr(ctx, x - 34, L.rankY - 13, 32, 32, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, x - 32, L.rankY - 14, 28, 28, 9);
    ctx.fillStyle = ok ? c.good : c.bad;
    ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(place), x - 16, L.rankY + 1);
    drawTick(ctx, c, x + 18, L.rankY, ok, 11);
  }

  _beat(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'predict: dry air rusts fastest?', 400, L.headY, { bg: c.accent, size: 15, ...p });
      pill(ctx, c, 'the month has not run yet', 340, 452, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (this.stage === S_NAILS) {
      const a = popAt(this.age, 0.4);
      if (a) pill(ctx, c, 'more than oxygen touching a thing', 340, 452, { bg: c.accent, size: 15, ...a });
      const b = popAt(this.age, 1.2);
      if (b) pill(ctx, c, 'something has to move: water lets it', 340, 492, { bg: c.water, size: 15, ...b });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 400, L.headY, { bg: c.accent, size: 15, ...pulse });
      return;
    }
    const p = this._verdictAge >= 0 ? popAt(this._verdictAge, 0.15) : null;
    if (!p) return;
    if (this._shown === 'rule') {
      pill(ctx, c, 'the rule fails on the first nail', 340, 452, { bg: c.bad, size: 16, ...p });
      // the rank chips above show three crosses and a tick, so this must not
      // claim the rule got every one of them backwards - only the half-wet
      // nail's place happens to survive
      pill(ctx, c, 'three of its four ranks are the other way', 340, 492, { bg: c.warning, size: 14, ...p });
    } else {
      pill(ctx, c, 'the order the month gives', 340, 452, { bg: c.good, size: 16, ...p });
    }
  }
}
