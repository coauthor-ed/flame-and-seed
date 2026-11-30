/**
 * GrowTheColonyScene (preset: cheat-labelled) - blk-l07-03-04-s04 (explain).
 * The three sabotages side by side and named, one per paragraph: a threshold of
 * one, a cheater, a jammer, and the three nails the slide ends on.
 *
 * Beats (splitSteps() counts 4):
 *   0 Threshold - a colony with the threshold at one: every cell lit from the
 *                 first division, its purse draining, the payoff bar stuck at
 *                 nothing, and an untouched colony's count beside it.
 *   1 Cheater   - a cheater reads the signal and skips the cost: its share bar
 *                 climbs through the run, the mat thins and then tears, and the
 *                 flow takes the colony. The second dial is the real trick the
 *                 slide names: the slime pays back the cell nearest its own
 *                 maker, which holds the cheater's share down and the mat up.
 *   2 Jammer    - the jammer in a cell's switch pocket, the deaf cells, and the
 *                 one-letter change that makes a switch it no longer fits.
 *   3 Nails     - all three panels run out at once, with the slide's three nails.
 *
 * Canvas: three panels, each with its own live colony; labels are chips only,
 * and every quantity that moves is a bar rather than a changing number.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, rr, drawCard } from '../shared/StoryKit.js';
import {
  GENS, GEN_S, START, Sabotage, honestCol, cheatCol, mutantCol, coinWord, shareWord,
  drawBench, drawDish, drawColony, drawCell, drawJammer, drawSwitch, drawBar,
} from './ColonyKit.js';

const S_THRESHOLD = 0, S_CHEATER = 1, S_JAMMER = 2, S_NAILS = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_THRESHOLD, dwellMs: null }],
  [{ idx: S_CHEATER, dwellMs: null }],
  [{ idx: S_JAMMER, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The three panels, in a row under the slide's text. */
const PANEL = { x: 20, y: 58, w: 208, h: 350, gap: 18 };
const COL = [PANEL.x, PANEL.x + PANEL.w + PANEL.gap, PANEL.x + 2 * (PANEL.w + PANEL.gap)];
const DISH = { cy: 206, r: 60 };
const ROW = 28;
const MECH = 290;                       // the mechanism row, under the dish
const BAR1 = 340, BAR2 = 366;

/** Which model each panel drives, and the two bars it reports. */
const PANELS = [
  { name: 'a threshold of one', sub: 'each cell pays first', note: 'too few to pay back', col: 's2', kind: 'one' },
  { name: 'a cheater', sub: 'reads it, skips the cost', note: 'the slime pays back', col: 's5', kind: 'cheat' },
  { name: 'a jammer', sub: 'fits, and does not bend', note: 'no bend, no switch', col: 's6', kind: 'jam' },
];

export class GrowTheColonySceneCheatLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: every panel run is inside busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Three panels naming the three sabotages. A colony with the threshold set to one: every cell lights from the ' +
    'first division, before there are enough of them to pay each other back, the colony\'s one shared purse drains to ' +
    'nothing, the payoff bar stays empty and an untouched colony beside ' +
    'it pulls away. A cheater reads the signal and skips the cost: its share of the colony climbs past half, the ' +
    'shared mat thins and tears, and the flow takes the colony, cheaters and all - unless the slime pays back the ' +
    'cell nearest its own maker, which holds the mat. A jammer fits the switch pocket without bending it, so the ' +
    'cells go deaf, build no slime and stay easy to kill; one pocket then changes by a single letter and the ' +
    'jammer no longer fits. A quorum needs a real threshold and honest payers; cheaters win short and lose long; ' +
    'a jammer deafens the switch, and mutation is its opponent.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run it' },
    { type: 'button', id: 'payback', label: 'Slime pays back: OFF', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._apps = [new Sabotage().reset('one', 'squid'), new Sabotage().reset('cheat', 'squid'),
      new Sabotage().reset('jam', 'wound')];
    this._seen = -1;
    this._pop = -1;
  }

  enter(stage) {
    this._reset();
    if (stage === S_NAILS) { this._pop = 0; this._runAll(); }
    this.requestUiUpdate?.();
  }

  _reset() {
    this._apps.forEach((a, i) => a.reset(PANELS[i].kind === 'one' ? 'one' : PANELS[i].kind, PANELS[i].kind === 'jam' ? 'wound' : 'squid'));
    this._apps[1].payback = this.mode === 'on';
    this._seen = -1;
  }

  _runAll() { this._apps.forEach((a) => { a.running = true; }); }

  // -- controls --------------------------------------------------------------------

  getControlValue(id) { return id === 'payback' ? this.mode : undefined; }
  isControlHidden(id) { return (id === 'payback' && this.stage !== S_CHEATER) || (id === 'run' && this.stage === S_NAILS); }
  isControlDisabled() { return this._going(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') { this._reset(); this._runPanel(this.stage); }
    else if (id === 'payback') {
      this.mode = this.mode === 'off' ? 'on' : 'off';
      this._reset();
      this._runPanel(S_CHEATER);
    }
    this.requestUiUpdate?.();
  }

  _runPanel(stage) {
    const i = stage === S_THRESHOLD ? 0 : stage === S_CHEATER ? 1 : stage === S_JAMMER ? 2 : -1;
    if (i >= 0) this._apps[i].running = true;
  }

  _going() { return this._apps.some((a) => a.running); }

  // -- run --------------------------------------------------------------------------

  update(d) {
    for (const k of ['_pop', '_seen']) if (this[k] >= 0) this[k] = Math.min(2, this[k] + d);
    for (const a of this._apps) a.step(d);
    if (this._apps[1].torn && this._seen < 0) {
      this._seen = 0;
      this.celebrate(COL[1] + PANEL.w / 2, DISH.cy + 40, 22);
    }
  }

  busy() {
    return this._going()
      || (this._pop >= 0 && this._pop < 1.8)
      || (this._seen >= 0 && this._seen < 1.8);
  }

  // -- draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    const stage = this.stage;
    const lit = stage === S_NAILS ? [true, true, true]
      : [stage === S_THRESHOLD, stage === S_CHEATER, stage === S_JAMMER];

    this._panel(ctx, c, t, 0, lit[0]);
    this._panel(ctx, c, t, 1, lit[1]);
    this._panel(ctx, c, t, 2, lit[2]);

    pill(ctx, c, 'the three sabotages', 16, 30, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `${GENS} generations in ${Math.round(GENS * GEN_S)} s`, 664, 30,
      { bg: c.bgSurface, size: 13, align: 'right', ink: c.labelMuted });

    if (stage === S_NAILS) this._nails(ctx, c);
    else if (this._going()) pill(ctx, c, 'running', 340, 440, { bg: c.warning, size: 14 });
    else {
      const p = popAt(this.age, 0.5);
      const label = this._seen >= 0 || this._apps.some((a) => a.gen > 0) ? 'run it again' : 'tap a panel to run it';
      if (p) pill(ctx, c, label, 340, 440, { bg: c.accent, size: 15, ...p });
    }
  }

  /** One panel: a card, the mechanism named, a dish with a colony, and two bars. */
  _panel(ctx, c, t, i, on) {
    const P = PANELS[i];
    const app = this._apps[i];
    const x = COL[i];
    const cx = x + PANEL.w / 2;
    const col = c[P.col];

    drawCard(ctx, c, x, PANEL.y, PANEL.w, PANEL.h, on ? 1 : 0.4);
    if (on) {
      ctx.save();
      ctx.strokeStyle = alpha(col, 0.85);
      ctx.lineWidth = 3;
      rr(ctx, x, PANEL.y, PANEL.w, PANEL.h, 11);
      ctx.stroke();
      ctx.restore();
    }
    pill(ctx, c, P.name, cx, PANEL.y + 24, { bg: on ? col : c.bgSurface, size: 15, ink: on ? c.bgDeep : c.labelMuted });
    pill(ctx, c, P.sub, cx, PANEL.y + 48, { bg: c.bgSurface, size: 12, ink: c.labelMuted });
    const note = P.kind === 'cheat' && this.mode === 'on' ? 'nearest pays back' : P.note;
    pill(ctx, c, note, cx, PANEL.y + 70, { bg: on ? c.bgSurface : c.raised, size: 12, ink: c.label });

    const wound = P.kind === 'jam';
    drawDish(ctx, c, cx, DISH.cy, DISH.r, {
      haze: wound ? 0 : Math.min(1, app.signal / 10),
      mat: app.matHolds ? 1 : 0, phase: t,
    });
    drawColony(ctx, c, {
      cells: app.honest, cheater: app.cheater, mutant: app.mutant,
      cx, cy: DISH.cy, rx: DISH.r * 0.56, ry: DISH.r * 0.44, r: 5.5, seed: 3 + i * 4, t,
      glow: app.on ? (app.payoff ? 1 : 0.4) : 0,
      matHolds: app.matHolds, jammed: app.jammerFits, maxH: 16, maxC: 14,
    });
    if (wound) {
      for (let k = 0; k < 3; k++) {
        const a = t * 0.5 + k * 2.1;
        drawJammer(ctx, c, cx + Math.cos(a) * DISH.r * 0.84, DISH.cy + Math.sin(a) * DISH.r * 0.5, 6, t, { ph: k, ang: a });
      }
    }

    // the mechanism, named
    if (P.kind === 'one') {
      drawSwitch(ctx, c, { cx: cx - 54, cy: MECH, s: 32, signal: app.on ? 1 : 0.2, t, chip: false });
      pill(ctx, c, 'pays anyway', cx + 46, MECH - 13, { bg: c.warning, size: 12 });
      pill(ctx, c, 'nothing back', cx + 46, MECH + 13, { bg: c.labelMuted, size: 12, ink: c.bgDeep });
    } else if (P.kind === 'cheat') {
      drawCell(ctx, c, cx - 50, MECH, 9, 'honest', t, { glow: 0.5, ang: -0.2 });
      drawCell(ctx, c, cx + 50, MECH, 9, 'cheat', t, { ang: 0.3 });
      pill(ctx, c, 'pays', cx - 50, MECH + 24, { bg: c.warning, size: 12 });
      pill(ctx, c, 'pays none', cx + 50, MECH + 24, { bg: cheatCol(c), size: 12 });
    } else {
      drawSwitch(ctx, c, { cx: cx - 54, cy: MECH, s: 32, signal: 0, jammed: app.jammerFits, t, chip: false });
      pill(ctx, c, app.jammerFits ? 'no bend' : 'one letter', cx + 46, MECH - 13,
        { bg: app.jammerFits ? c.bad : mutantCol(c), size: 12 });
      pill(ctx, c, 'easy to kill', cx + 46, MECH + 13, { bg: c.labelMuted, size: 12, ink: c.bgDeep });
    }

    // the two bars that say what the panel is about
    if (P.kind === 'one') {
      this._meter(ctx, c, x + 16, BAR1, 'coins left', Math.min(1, app.coins / 24), c.warning, coinWord(app.coins));
      this._meter(ctx, c, x + 16, BAR2, 'the payoff', app.payoff ? 1 : 0.03, c.good, app.payoff ? 'shared' : 'nothing');
    } else if (P.kind === 'cheat') {
      this._meter(ctx, c, x + 16, BAR1, 'cheater share', app.share, cheatCol(c), shareWord(app.share));
      this._meter(ctx, c, x + 16, BAR2, 'the mat', app.matHolds ? 1 : app.torn ? 0.06 : 0.42, c.s3,
        app.matHolds ? 'holds' : app.torn ? 'torn' : 'thin');
    } else {
      this._meter(ctx, c, x + 16, BAR1, 'deaf cells', Math.min(1, app.honest / START), honestCol(c),
        app.honest < 2 ? 'eaten' : 'loners');
      this._meter(ctx, c, x + 16, BAR2, 'the jammer', app.jammerFits ? 1 : 0.05, c.s6,
        app.jammerFits ? 'fits' : 'misses');
    }
  }

  /** A small labelled bar: name on the left, bar under it, value on the right. */
  _meter(ctx, c, x, y, label, frac, col, value) {
    pill(ctx, c, label, x, y, { bg: c.bgSurface, size: 12, align: 'left', ink: c.labelMuted });
    pill(ctx, c, value, x + PANEL.w - 32, y, { bg: col, size: 12, align: 'right' });
    drawBar(ctx, c, x, y + 12, PANEL.w - 32, 8, frac, col);
  }

  /** The slide's last paragraph, as three short nails. */
  _nails(ctx, c) {
    const nails = [
      { text: 'a real threshold', col: c.good },
      { text: 'cheaters win short', col: cheatCol(c) },
      { text: 'mutation is its opponent', col: mutantCol(c) },
    ];
    let x = 26;
    nails.forEach((n, i) => {
      const p = popAt(this._pop, 0.15 + i * 0.25);
      if (!p) return;
      const w = pill(ctx, c, n.text, x, 440, { bg: n.col, size: 15, align: 'left', ...p });
      x += w.w + 12;
    });
  }

  pointerUp(p) {
    if (this.stage === S_NAILS || this._going()) return;
    for (let i = 0; i < 3; i++) {
      if (p.x >= COL[i] - 6 && p.x <= COL[i] + PANEL.w + 6 && p.y >= PANEL.y - 6 && p.y <= PANEL.y + PANEL.h + 6) {
        this._reset();
        this._apps[i].running = true;
        this.requestUiUpdate?.();
        return;
      }
    }
  }
}
