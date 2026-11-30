/**
 * ShellLadderScene-smooth-ladder - blk-l01-03-04-s06 (what-if). Kabir's world
 * where an electron may sit at any energy, so falls of every size happen, so
 * every element burns the same white and Bunsen finds nothing. Turn the dial
 * off and the yellow line comes back.
 *
 * Beats (the slide's STEP sentinels):
 *   0 setup - the smooth world already running: a ramp instead of rungs, three
 *             white flames, a rainbow with no lines in it. Every control is
 *             hidden, because the learner has to commit to a prediction first.
 *   1 run   - the dial. OFF is the real ladder: the steps come back, each
 *             flame takes its own colour, and the sample being read draws one
 *             exact line. ON is Kabir's ramp: falls of every size, a white
 *             flame, a smooth strip with no lines at all.
 *   2 nails - the same scene under two labels: rungs make a fingerprint, a
 *             smooth world cannot have one.
 *
 * Canvas: the staircase flattening into a ramp is the one motion that carries
 * the argument, so the dial morphs the Hill over a third of a second. Labels
 * are chips; the why is in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, font } from '../shared/StoryKit.js';
import {
  LAY, Ladder, el, LADDER_MAX_EV, yOfEv, rungX, drawStrip, drawLadder, drawNucleusFoot,
  drawElectron, drawPhoton, drawBurner, flameColOf, photonCol,
} from './ShellLadderKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const MORPH_S = 0.45;
const FLAME_CARD = { x: 312, y: 56, w: 348, h: 200 };
const BUR = { xs: [370, 486, 602], base: 216 };
const STRIP_CARD = { x: 312, y: 268, w: 348, h: 132 };
const BAR = { x0: 326, x1: 646, y: 308, h: 36 };
const BAND = { x: 20, y: 412, w: 640, h: 96 };
/** The three samples the slide puts in the flame together. */
const THREE = ['sodium', 'potassium', 'copper'];
const ANSWERS = [
  { id: 'white', text: 'a white flame' },
  { id: 'yellow', text: 'one yellow line' },
];
/** Where the two answer chips sit, and the box a tap has to land in to pick one. */
const CHIP = { y: 486, xs: ANSWERS.map((_, i) => 250 + i * 220), hw: 78, hh: 18 };

export class ShellLadderSceneSmoothLadder extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A flame test in a world with no energy levels. With the dial on, the ladder is a smooth ramp instead of rungs, ' +
    'so an electron can fall any distance, photons of every colour come out, and sodium, potassium and copper all ' +
    'burn the same white: the colour strip is a smooth rainbow with no lines in it, and there is nothing for Bunsen ' +
    'to read. With the dial off the rungs come back and each sample gives its own fixed line: sodium yellow at 589 ' +
    'nanometres, potassium violet at 405, copper two wide bands. The flame test only works because the rungs stop the ' +
    'electron part way down.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Any height allowed: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Any height allowed: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'burn', label: 'Heat the samples' },
  ];

  constructor(container, config) {
    super(container, config);
    this._l = new Ladder();
    this.mode = 'on';
    this._k = 1;            // 1 = the ladder is a smooth ramp
    this._pick = 'sodium';
    this._guess = null;
    this._dialled = false;
    this._seenOff = false;
    this._foundAt = -1;
    this._l.reset('sodium', 'hard', true);
  }

  enter(stage) {
    if (stage === S_SETUP) this._guess = null;
    // The nails are the real world's evidence, so a learner who never touched
    // the dial arrives on the real ladder.
    if (stage === S_NAILS && this.mode === 'on' && !this._seenOff) {
      this.mode = 'off';
      this._dialled = true;
      this._l.reset(this._pick, 'hard', false);
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled(id) { return id === 'burn' && this._l.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      if (this.mode === id) return;
      this.mode = id;
      this._dialled = true;
      if (id === 'off') this._seenOff = true;
      this._l.reset(this._pick, 'hard', id === 'on');
    } else {
      this._l.knock(4);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    // The prediction the slide asks for, first: the two chips pulse to be
    // tapped, so a tap on one has to be recorded.
    if (this.stage === S_SETUP) {
      for (let i = 0; i < ANSWERS.length; i++) {
        if (Math.abs(p.x - CHIP.xs[i]) < CHIP.hw && Math.abs(p.y - CHIP.y) < CHIP.hh) {
          this._guess = ANSWERS[i].id;
          this.requestUiUpdate?.();
          break;
        }
      }
    }
    for (let i = 0; i < THREE.length; i++) {
      if (Math.abs(p.x - BUR.xs[i]) < 46 && p.y > 130 && p.y < 258) {
        this._pick = THREE[i];
        this._l.reset(THREE[i], 'hard', this.mode === 'on');
        return;
      }
    }
  }

  update(d) {
    const want = this.mode === 'on' ? 1 : 0;
    if (this._k !== want) {
      const step = d / MORPH_S;
      this._k = Math.abs(want - this._k) <= step ? want : this._k + Math.sign(want - this._k) * step;
    }
    this._l.step(d);
    if (this._foundAt < 0 && this.stage === S_NAILS && this._seenOff) {
      this._foundAt = this.clock;
      this.celebrate(486, BAR.y + 20, 30);
    }
  }

  busy() { return this._l.busy || this._k !== (this.mode === 'on' ? 1 : 0); }

  draw(ctx, c, t) {
    const l = this._l, e = l.e, smooth = this._k > 0.5;
    drawWall(ctx, c);
    this._drawRamp(ctx, c, t, e);
    this._drawFlames(ctx, c, t, e);
    this._drawStripCard(ctx, c, e, smooth);
    this._drawBand(ctx, c, t, e, smooth);
    pill(ctx, c, smooth ? "Kabir's world: any height" : 'the real ladder: rungs', 20, LAY.stateY,
      { bg: smooth ? c.s5 : c[e.flame], size: 15, align: 'left' });
  }

  /** The left card: the Hill, turning from steps into a ramp and back. */
  _drawRamp(ctx, c, t, e) {
    const l = this._l, smooth = this._k > 0.5;
    drawCard(ctx, c, LAY.ladder.x, LAY.ladder.y, LAY.ladder.w, LAY.ladder.h);
    pill(ctx, c, smooth ? 'any height allowed' : 'the ladder', 32, 78,
      { bg: smooth ? c.s5 : c.accent, size: 14, align: 'left' });
    drawLadder(ctx, c, e, {
      col: smooth ? c.s5 : c[e.flame],
      smooth: this._k,
      hideLabels: smooth,
      showGhost: smooth ? LADDER_MAX_EV * (0.35 + 0.28 * Math.sin(t * 0.7)) : 0,
    });
    drawNucleusFoot(ctx, c);
    drawElectron(ctx, c, rungX(l.ev), yOfEv(l.ev), l.mood(), t, { col: c.s7 });
    if (smooth && this._k > 0.8) {
      const q = popAt(this.age, 0.4);
      pill(ctx, c, 'nothing to stop it', 190, 388, { bg: c.s5, size: 14, ...(q ?? {}) });
    }
    const f = l.fly;
    if (!f || f.k <= 0) return;
    const ex = f.u == null ? (f.missed === 'past red' ? BAR.x1 + 24 : BAR.x0 - 24)
      : BAR.x0 + Math.max(0, Math.min(1, f.u)) * (BAR.x1 - BAR.x0);
    drawPhoton(ctx, c, rungX(0), yOfEv(0), ex, BAR.y + BAR.h / 2, photonCol(c, f.nm), f.k, t);
  }

  /** The three burners the slide lights together. */
  _drawFlames(ctx, c, t, e) {
    const smooth = this._k > 0.5;
    drawCard(ctx, c, FLAME_CARD.x, FLAME_CARD.y, FLAME_CARD.w, FLAME_CARD.h);
    pill(ctx, c, 'the three flames', 326, 78, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, smooth ? 'all white' : 'each its own', 646, 78, { bg: c.labelMuted, size: 14, align: 'right' });
    THREE.forEach((k, i) => {
      const x = BUR.xs[i], ke = el(k);
      const col = flameColOf(c, ke, smooth);
      drawBurner(ctx, c, x, BUR.base, col, t, { lit: true });
      const on = k === this._pick;
      pill(ctx, c, ke.name, x, 238, { bg: on ? c[ke.flame] : c.labelMuted, size: 14 });
      pill(ctx, c, smooth ? 'white' : ke.flameText, x, 112, { bg: smooth ? c.s5 : c[ke.flame], size: 14 });
    });
  }

  _drawStripCard(ctx, c, e, smooth) {
    const l = this._l;
    drawCard(ctx, c, STRIP_CARD.x, STRIP_CARD.y, STRIP_CARD.w, STRIP_CARD.h);
    // A smooth world records no lines, so l.marks is already empty and the strip
    // carries only the wash. The pill still has to say so: a line with a
    // measured wavelength on it is the fingerprint, and this world has none.
    drawStrip(ctx, c, { marks: l.marks, wash: smooth ? this._k : 0, bar: BAR });
    // In the smooth world there is one message, not two: the two chips that fit
    // the ladder card side by side together overrun the 348px strip card, and
    // "no fixed colour" only repeats what "every colour, no lines" already says.
    pill(ctx, c, smooth ? 'every colour, no lines' : `${l.lines} line${l.lines === 1 ? '' : 's'} on the strip`, 326, 286,
      { bg: smooth ? c.s5 : c.good, size: 14, align: smooth ? 'center' : 'left' });
    if (smooth) return;
    const nw = l.newest;
    if (nw) pill(ctx, c, `${nw.nm} nm`, 646, 286, { bg: c.good, size: 14, align: 'right' });
    else pill(ctx, c, e.name, 646, 286, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  /** The wide band at the bottom: the prediction, then the answer. */
  _drawBand(ctx, c, t, e, smooth) {
    drawCard(ctx, c, BAND.x, BAND.y, BAND.w, BAND.h);
    if (this.stage === S_SETUP) {
      pill(ctx, c, "in this world, what would the sodium flame look like?", 340, 440,
        { bg: c.warning, size: 15 });
      ANSWERS.forEach((a, i) => {
        const x = CHIP.xs[i];
        const on = this._guess === a.id;
        const right = on && a.id === 'white';
        pill(ctx, c, a.text, x, CHIP.y, {
          bg: on ? (right ? c.good : c.warning) : c.accent,
          size: 15,
          scale: on ? 1.06 : 1,
          ...(on ? {} : { scale: 1 + 0.04 * Math.sin(t * 5) }),
        });
      });
      return;
    }
    if (this.stage === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 340, 458, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      const q = popAt(this.age, 0.3);
      pill(ctx, c, smooth ? 'falls of every size' : 'one fixed height', 250, 442, { bg: c.s5, size: 15, ...(q ?? {}) });
      const q2 = popAt(this.age, 0.8);
      pill(ctx, c, smooth ? 'nothing to read' : 'a line to read', 470, 442, { bg: smooth ? c.bad : c.good, size: 15, ...(q2 ?? {}) });
      pill(ctx, c, smooth ? 'every real flame test: a line' : 'sodium is yellow, every time', 340, 484,
        { bg: smooth ? c.bad : c.warning, size: 15 });
      return;
    }
    const q = popAt(this.age, 0.4), q2 = popAt(this.age, 1.1);
    pill(ctx, c, 'rungs make a fingerprint', 190, 442, { bg: c.accent, size: 16, ...(q ?? {}) });
    pill(ctx, c, 'a smooth world has none', 510, 442, { bg: c.s5, size: 16, ...(q2 ?? {}) });
    pill(ctx, c, 'energy comes in steps', 370, 484, { bg: c.good, size: 15 });
  }
}
