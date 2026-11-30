/**
 * PruneTheTipScene-no-signal - blk-l07-05-04-s05 (what-if). Kabir's world: the
 * tip's hormone is taken away, so nothing in the plant is ever told to wait.
 * Every side bud wakes on the first day instead of the third, and the growth
 * goes into about two dozen short shoots with no leader among them, so the week
 * ends half as tall as the week beside it. That is a plant that spent its week
 * making shoots, not a plant that lost the light. The dial is the hormone: ON
 * is the real plant, OFF is Kabir's.
 *
 * Beats (the slide's STEP ids, splitSteps counts 3):
 *   0 setup - the plant and its neighbour, both day 0, and the question: what
 *              shape does it grow? Nothing runs until the learner commits.
 *   1 run   - the dial. Hormone on: one stem climbs, not one bud wakes. Hormone
 *              off: every bud wakes on day one and the week ends in a thicket.
 *   2 nails - the same two results, with the takeaway chips under the sill.
 *
 * Canvas: a stem climbing, a mass of shoots climbing half as far, and the
 * height a kept tip reaches. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, font, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Plant, drawRoom, drawPot, drawPlant, drawBeads, drawCardAt, drawGauge,
  RUN_DAYS, DAY_S, cm, hornCol,
} from './PruneKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The plant under test, the neighbour that kept its tip, and its height. */
const MINE = { x: 196, k: 8.2, soilY: 408, w: 84 };
const NEIGH = { x: 508, k: 8.2, soilY: 408, w: 84 };
const CARD = { x: 16, y: 58, w: 648, h: 78 };
const BOTTOM = 496;

const OFF_CHIPS = ['one tall stem first', 'branch later', 'told to wait'];
const ON_CHIPS = ['no single leader', 'half as tall', 'branched too early'];

export class PruneTheTipSceneNoSignal extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two plants on a sill, and a dial for the tip\'s hormone. With the hormone on, the plant behaves as it really ' +
    'does: the tip makes a hormone that holds every side bud asleep, and after a week it is a single stem about 26 ' +
    'centimetres tall, the same height as the neighbour beside it, with not one bud awake. Turn the hormone off and ' +
    'no bud is ever above the sleep line: bud after bud wakes and starts a shoot, and the week ends in a low thicket ' +
    'of about two dozen short shoots with no single leader among them, standing at about 14 centimetres, half as ' +
    'tall as its neighbour. That is a plant that spent the week making shoots instead of a leader.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Tip's hormone: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Tip's hormone: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run the week again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._p = new Plant(this._mineOpts(true));
    this._dialled = false;
    this._doneAge = -1;
    this._shownAge = 0;
    this._shown = {};
    // how tall a plant that kept its tip gets in a week, the bar the other is read against
    const ref = new Plant(this._neighOpts());
    ref.run();
    let g = 0;
    while (ref.running && g < 4000) {
      ref.step(0.02);
      g += 1;
    }
    this._neighCm = ref.heightCm();
    this._n = new Plant(this._neighOpts());
  }

  _mineOpts(signalled) { return { x: MINE.x, k: MINE.k, soilY: MINE.soilY, signalled }; }
  _neighOpts() { return { x: NEIGH.x, k: NEIGH.k, soilY: NEIGH.soilY, signalled: true }; }

  enter(stage) {
    this._doneAge = -1;
    this._shownAge = 0;
    this._dialled = false;
    this.mode = 'off';
    // The neighbour starts on day 0 with the plant under test, so the pair is
    // confounded by nothing but the dial.
    this._p.reset(this._mineOpts(true));
    this._n.reset(this._neighOpts());
    // The nails beat always shows a settled week, for wherever the dial stands.
    if (stage === S_NAILS) {
      this._dialled = true;
      this._week();
    }
    this._shown = this._read();
    this.requestUiUpdate?.();
  }

  /** Run the week to its end without watching it. */
  _week() {
    this._p.run();
    this._n.run();
    let g = 0;
    while ((this._p.running || this._n.running) && g < 4000) {
      this._p.step(0.02);
      this._n.step(0.02);
      g += 1;
    }
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled(id) {
    if (id === 'again') return this._p.running;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._doneAge = -1;
      this._p.reset(this._mineOpts(id === 'off'));
      this._n.reset(this._neighOpts());
      this._p.run();
      this._n.run();
    } else if (id === 'again') {
      this._p.run();
      this._n.run();
    }
    this.requestUiUpdate?.();
  }

  // -- Model ------------------------------------------------------------------

  busy() { return this._p.running; }

  update(d) {
    const was = this._p.running;
    this._p.step(d / DAY_S);
    this._n.step(d / DAY_S);
    if (this._doneAge >= 0) this._doneAge += d;
    if (was && !this._p.running) {
      this._doneAge = 0;
      this.celebrate(MINE.x, 240, 26);
    }
    if (this.clock - this._shownAge > 0.45) {
      this._shownAge = this.clock;
      this._shown = this._read();
    }
  }

  _read() {
    const p = this._p;
    return {
      day: Math.min(RUN_DAYS, Math.floor(p.day)),
      height: cm(p.heightCm()),
      branches: String(p.branches()),
      signal: p.signalled ? 'sending' : 'none',
      signalFrac: p.signalFrac(),
    };
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    const st = this.stage;
    const on = this.mode === 'on';
    drawRoom(ctx, c, t, { noWindow: true });
    if (st !== S_SETUP) this._refLine(ctx, c);
    pill(ctx, c, 'neighbour: kept its tip', NEIGH.x, 152, { bg: c.s5, size: 14 });
    drawPot(ctx, c, NEIGH.x, { w: NEIGH.w, base: NEIGH.soilY + 62, rim: NEIGH.soilY + 2 });
    drawPlant(ctx, c, this._n, t, { scale: NEIGH.k / 11, dim: on });
    drawPot(ctx, c, MINE.x, { w: MINE.w, base: MINE.soilY + 62, rim: MINE.soilY + 2 });
    drawPlant(ctx, c, this._p, t, { scale: MINE.k / 11, tipPulse: 0.5 + 0.5 * Math.sin(t * 3) });
    drawBeads(ctx, c, this._p, t, { scale: MINE.k / 11 });
    if (st !== S_SETUP) this._card(ctx, c, t);
    if (st === S_SETUP) this._setup(ctx, c, t);
    else this._result(ctx, c, t, on, st);
  }

  /**
   * The height a plant that kept its tip reaches in a week. It is a bar to read
   * the other plant against, not a ceiling: nothing in this world says a plant
   * below it is finished, and the line stays off the setup beat so it cannot
   * give the prediction away.
   */
  _refLine(ctx, c) {
    const y = MINE.soilY - this._neighCm * MINE.k;
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(300, y);
    ctx.lineTo(640, y);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, `tip left alone: ${cm(this._neighCm)}`, 640, y - 16,
      { bg: c.labelMuted, size: 14, align: 'right' });
  }

  _card(ctx, c, t) {
    const s = this._shown;
    drawCardAt(ctx, c, CARD);
    this._label(ctx, c, "this week's plant", CARD.x + 14, CARD.y + 20, 'left', false, 14, c.labelMuted);
    drawGauge(ctx, c, CARD.x + 14, CARD.y + 40, 132, 12, s.signalFrac, hornCol(c));
    const cols = [['height', s.height], ['branches', s.branches], ['tip hormone', s.signal]];
    cols.forEach((r, i) => {
      const x = CARD.x + 208 + i * 150;
      this._label(ctx, c, r[0], x, CARD.y + 22, 'left', false, 14, c.labelMuted);
      this._label(ctx, c, r[1], x, CARD.y + 54, 'left', true);
    });
  }

  _setup(ctx, c, t) {
    drawKabir(ctx, c, 88, 330, 0.62, 'think', t);
    pill(ctx, c, 'Kabir', 88, 206, { bg: c.flame, size: 14 });
    pill(ctx, c, 'no tip hormone', 88, 366, { bg: c.warning, size: 14 });
    pill(ctx, c, 'what shape does it grow?', 330, BOTTOM,
      { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _result(ctx, c, t, on, st) {
    const p = this._p;
    const top = p.topShoot();
    const tipY = top ? p.tipOf(top).y : MINE.soilY - 40;
    const short = p.heightCm() < this._neighCm - 2;
    if (p.running) return;
    if (st === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', MINE.x, BOTTOM, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    pill(ctx, c, on ? 'no single leader' : 'one leader', MINE.x, tipY - 22, { bg: on ? c.warning : c.good, size: 14 });
    pill(ctx, c, on && short ? 'half as tall' : 'as tall as its neighbour', MINE.x, tipY - 54,
      { bg: on && short ? c.bad : c.good, size: 14 });
    if (on && top) leader(ctx, p.tipOf(top).x, p.tipOf(top).y - 6, p.tipOf(top).x, p.tipOf(top).y - 18, c.bad, 0.8);
    // the row under the sill: what the run showed, then the takeaway
    const pop = this._doneAge >= 0 ? popAt(this._doneAge, 0) : null;
    let x = 16;
    if (st === S_NAILS) {
      for (const txt of on ? ON_CHIPS : OFF_CHIPS) {
        x += pill(ctx, c, txt, x, BOTTOM, { bg: on ? c.warning : c.good, size: 15, align: 'left' }).w + 10;
      }
    } else if (pop) {
      pill(ctx, c, on ? 'a low thicket of shoots' : 'one stem, no branches', 16, BOTTOM,
        { bg: on ? c.bad : c.good, size: 15, align: 'left', ...pop });
    } else {
      pill(ctx, c, 'run the week', 16, BOTTOM, { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _label(ctx, c, text, x, y, align, big, size, col) {
    ctx.save();
    ctx.font = font(c, big ? 800 : 700, big ? 19 : (size ?? 15), !!big);
    ctx.fillStyle = col ?? c.label;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}
