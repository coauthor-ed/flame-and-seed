/**
 * BuildABodyScene (preset: rogue) - blk-l07-05-05-s02 (observe) and
 * blk-l07-05-05-s03 (what-if), one file on two beat maps. Ajji's three
 * sabotages, each run in the body it belongs to: a deaf cell in the gut wall, a
 * plant with every meristem taken off it, and an animal with one meristem at
 * its head and none anywhere else. Read the same three questions of each - how
 * many new cells, what happens to the structure, what is left of the body.
 *
 * Beats, observe map (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the Lens card: the gut wall at a hundred times, the stop signal
 *               drawn as a haze, the plant and the tip-animal cartoons, and
 *               months passing in seconds.
 *   1 Gut     - one gut cell's receptors for its neighbours' stop signal are
 *               broken. Run a month: it divides anyway, its daughters are deaf
 *               too, and a lump grows in the lining, pushing it aside and taking
 *               the blood's sugar. Press "unstuck" for the further change and
 *               watch the cells travel to the liver.
 *   2 Plant   - every meristem removed. Run a season: the leaves it has are used
 *               up one by one, a caterpillar's bite is never replaced, no flower
 *               opens, and it dies on the last leaf.
 *   3 Animal  - one meristem, at the head, and none elsewhere. Run a year: it
 *               grows only at the head, and a wound in the tail never closes.
 *
 * Beats, what-if map (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the three sabotages as three sealed cards, controls hidden, the
 *             "predict first" chip up.
 *   1 run   - the sabotage dial goes live. Choosing one runs it and marks the
 *             result against what really happens.
 *   2 nails - the result stays; the two nails pop in.
 *
 * The two maps use their own stage ids, so the what-if's setup beat never picks
 * up the observe map's Lens card.
 *
 * Canvas: cells divide, a lump grows and bulges the lining, leaves yellow and
 * fall, a wound stays open - all continuous motion. Labels are chips only, and
 * every quantity that moves is a bar or a word, never a changing number.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, drawCard, drawClockIcon } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  KINDS, KIND_NAME, KIND_SAB, KIND_OK, PIPS, GUT_BOX, BOARD, UNSTICK_DAY, CHEW_DAY,
  Rogue, drawBench, drawGut, drawPlant, drawCritter, drawPips, drawGaugeCard, drawLog, drawTag,
} from './BuildABodyKit.js';

const S_LENS = 0, S_GUT = 1, S_PLANT = 2, S_ANIMAL = 3;    // the observe map
const S_SETUP = 4, S_RUN = 5, S_NAILS = 6;                 // the what-if map

/** The body each observe beat sets up, and the run it names. */
const BEAT_KIND = { [S_GUT]: 'gut', [S_PLANT]: 'plant', [S_ANIMAL]: 'animal' };
const BEAT_RUN = { gut: 'a month', plant: 'a season', animal: 'a year' };
/** The two extra actions the slide asks for, one per body. */
const BEAT_EXTRA = { gut: 'unstuck', plant: 'bite', animal: 'wound' };

const PANEL = { x: 440, w: 224 };
const PIPS_Y = 62;
const READ_Y = 88;
const LOG_Y = 250;
const LOG_H = 150;
const HINT_Y = 436;          // the panel's spare strip, under the log
const HINT_X = 552;

export class BuildABodySceneRogue extends StoryScene {
  static CONTINUOUS = false;      // every run is covered by busy()
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_GUT, dwellMs: null }],
    [{ idx: S_PLANT, dwellMs: null }],
    [{ idx: S_ANIMAL, dwellMs: null }],
  ];
  static BEAT_MAPS = {
    3: [
      [{ idx: S_SETUP, dwellMs: null }],
      [{ idx: S_RUN, dwellMs: null }],
      [{ idx: S_NAILS, dwellMs: null }],
    ],
    4: [
      [{ idx: S_LENS, dwellMs: null }],
      [{ idx: S_GUT, dwellMs: null }],
      [{ idx: S_PLANT, dwellMs: null }],
      [{ idx: S_ANIMAL, dwellMs: null }],
    ],
  };
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Three sabotages of a body, each judged on the same three questions: how many new cells, what happens to the ' +
    'structure, and what is left of the body. One still-dividing cell of the gut lining is deaf to its neighbours\' ' +
    'stop signal and divides anyway; its ' +
    'daughters are deaf too, so in a month it is a lump of sixteen cells pushing the lining aside and taking a ' +
    'quarter of the blood\'s sugar at that patch - the sim names it a tumour - and if a further change lets them come unstuck they ' +
    'travel to the liver and the body is left strained. A plant with every meristem removed makes no new cells, ' +
    'cannot replace a caterpillar\'s bite, never flowers, and dies when its last leaf is used up. An animal ' +
    'with one meristem, at its head, grows only there, and a wound in its tail never closes while the rest of ' +
    'it ages.';

  static CONTROLS = [
    { type: 'select', id: 'sab', label: 'Sabotage:', options: [
      { value: 'gut', label: 'a deaf gut cell' },
      { value: 'plant', label: 'plant: no meristems' },
      { value: 'animal', label: 'animal: one tip' },
    ] },
    { type: 'button', id: 'run', label: 'Run it' },
    { type: 'button', id: 'unstuck', label: 'Cells come unstuck' },
    { type: 'button', id: 'bite', label: 'A caterpillar bites' },
    { type: 'button', id: 'wound', label: 'Wound its tail' },
  ];

  constructor(container, config) {
    super(container, config);
    this.sab = 'gut';
    this._unstuck = false;
    this._log = [];
    this._at = -1;
    this._verdictAge = -1;
    this._dialled = false;
    this._extraAge = -1;
    this._t = 0;
    this._app = new Rogue().reset('gut');
  }

  // -- setup ----------------------------------------------------------------

  _setupStage(stage) {
    this.sab = BEAT_KIND[stage] ?? 'gut';
    this._unstuck = false;
    this._app = new Rogue().reset(this.sab);
    this._log = [];
    this._at = -1;
    this._verdictAge = -1;
    this._extraAge = -1;
    this.requestUiUpdate?.();
  }

  enter(stage) {
    // The nails beat keeps whatever was last run, so the result stays on screen
    // beside the takeaway chips. Reached directly, it runs that sabotage out.
    if (stage === S_NAILS) {
      if (this._app.day < this._app.days) this._fastForward();
      this._verdictAge = 0;
      this.requestUiUpdate?.();
      return;
    }
    if (stage === S_RUN || stage === S_SETUP) {
      this.sab = 'gut';
      this._unstuck = false;
      this._app = new Rogue().reset('gut');
      this._log = [];
      this._at = -1;
      this._verdictAge = -1;
      this._extraAge = -1;
      this._dialled = false;
      this.requestUiUpdate?.();
      return;
    }
    this._setupStage(stage);
  }

  /** Play the current run out without animating it, for a beat reached directly. */
  _fastForward() {
    this._app.run();
    for (let i = 0; i < 400 && this._app.running; i += 1) {
      const ev = this._app.step(this._app.dayS);
      if (ev) this._note(ev);
    }
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        for (let i = 0; i < 3; i += 1) {
          rr(g, x - 20 + i * 14, y - 12, 12, 24, 5);
          g.fillStyle = i === 1 ? c.bad : c.s1;
          g.fill();
        }
      }, text: 'the gut wall at 100 times', sub: 'one dividing cell marked; no villi' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 3; i += 1) {
          g.beginPath();
          g.arc(x - 9 + i * 9, y, 11, 0, Math.PI * 2);
          g.fillStyle = alpha(c.s2, 0.2 + i * 0.25);
          g.fill();
        }
      }, text: 'the stop signal is a haze', sub: 'real molecules, drawn as a wash' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'months pass in seconds', sub: 'the plant and the tip-animal are cartoons' },
    ];
  }

  // -- controls -------------------------------------------------------------

  getControlValue(id) { return id === 'sab' ? this.sab : undefined; }

  isControlHidden(id) {
    const stage = this.stage;
    if (stage === S_LENS || stage === S_SETUP) return true;
    if (id === 'sab' || id === 'run') return false;
    // the three extra actions, one per body: the gut's further change, the
    // caterpillar's bite, the tail wound
    return id !== BEAT_EXTRA[this.sab];
  }

  isControlDisabled() { return this._app.running; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sab' && KINDS.includes(value)) {
      this.sab = value;
      this._dialled = true;
      this._unstuck = false;
      this._app = new Rogue().reset(value);
      this._log = [];
      this._at = -1;
      this._verdictAge = -1;
      this._extraAge = -1;
    } else if (id === 'run') {
      this._app.run();
      this._at = 0;
      this._verdictAge = -1;
      this._extraAge = -1;
    } else if (id === 'unstuck') {
      // the further change: if the month has already run, replay the last ten
      // days so the cells are seen to come loose and travel
      this._unstuck = true;
      this._app.unstick = true;
      if (!this._app.running) this._replayFrom(UNSTICK_DAY - 1);
      this._extraAge = 0;
    } else if (id === 'bite') {
      if (!this._app.running) this._replayFrom(CHEW_DAY - 0.5);
      this._extraAge = 0;
    } else if (id === 'wound') {
      this._app.wounded = true;
      this._extraAge = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- run ------------------------------------------------------------------

  update(d) {
    if (this._at >= 0) this._at = Math.min(4, this._at + d);
    for (const k of ['_verdictAge', '_extraAge']) {
      if (this[k] >= 0) this[k] = Math.min(2.2, this[k] + d);
    }
    const ev = this._app.step(d);
    if (ev) this._note(ev);
    this._t += d;
  }

  busy() { return this._app.running || (this._at >= 0 && this._at < 4); }

  pointerUp(p) {
    if (this.stage === S_LENS || this.stage === S_SETUP) return;
    if (this._app.running) return;
    if (p.y < 120) return;                       // the clock and the readings are not targets
    this._app.run();
    this._at = 0;
    this._verdictAge = -1;
    this._extraAge = -1;
    this.requestUiUpdate?.();
  }

  // -- the log --------------------------------------------------------------

  /** Turn a model event into a log line and, at the end, the verdict. */
  _note(what) {
    const app = this._app;
    const c = this.colors;
    if (!c) return;
    const stage = this.stage;
    this._at = 0;
    if (what === 'end') {
      const v = app.verdict(c);
      this._push(app.dayWord, v.tag, v.col);
      this._verdictAge = 0;
      if (stage === S_GUT || stage === S_PLANT || stage === S_ANIMAL || stage === S_RUN) {
        this.celebrate(230, 300, stage === S_RUN ? 28 : 22);
      }
      return;
    }
    if (what === 'unstuck') { this._push('unstuck', 'travelling', c.bad); return; }
    if (what === 'arrived') { this._push('liver', 'supply down', c.bad); this._verdictAge = 0; return; }
    if (what === 'chew') { this._push('a caterpillar', 'climbing', c.s3); return; }
    if (what === 'bite') {
      this._push('a bite', this.sab === 'animal' ? 'tail hurt' : 'no new leaf', c.warning);
      return;
    }
    if (what.startsWith('d')) {
      const day = +what.slice(1);
      if (app.kind === 'gut') this._push(`day ${day}`, `${app.rogue} cells`, c.bad);
      else if (app.kind === 'plant') this._push(`day ${day}`, 'a leaf drops', c.warning);
      else this._push(`day ${day}`, 'older again', c.warning);
    }
  }

  _push(text, tag, col) {
    this._log.push({ text, tag, col });
    if (this._log.length > 5) this._log.shift();
  }

  /**
   * Wind the clock back to `day` and run on, so an extra change can be seen
   * happen. The log is trimmed to the lines before that day and a replay line
   * is written in their place: a run that shows the same day twice, once
   * before the change and once after, reads backwards and cannot be compared.
   */
  _replayFrom(day) {
    const c = this.colors;
    this._app.day = day;
    this._app.running = true;
    if (c) {
      this._log = this._log.filter((e) => {
        const m = /^day (\d+)$/.exec(e.text);
        return m == null || Number(m[1]) < day;
      });
      this._push('replay', `from day ${Math.floor(day)}`, c.s2);
    }
  }

  // -- draw -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    if (this.stage === S_SETUP) { this._drawSetup(ctx, c, t); return; }
    this._drawStage(ctx, c, t, this.stage === S_LENS);
    if (this.stage === S_LENS) return;
    this._drawReadouts(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** The body under test, with the tags naming the parts the slide names. */
  _drawStage(ctx, c, t, quiet = false) {
    const app = this._app;
    let a;
    if (app.kind === 'gut') a = drawGut(ctx, c, GUT_BOX, app, t, { quiet });
    else if (app.kind === 'plant') a = drawPlant(ctx, c, BOARD, app, t, { quiet });
    else a = drawCritter(ctx, c, BOARD, app, t, { quiet });
    if (quiet) return;
    const age = this.age;
    if (app.kind === 'gut') {
      drawTag(ctx, c, 'deaf, and still dividing', 34, 412, a.rogue.x, a.rogue.y, c.bad, age, 0.2);
      drawTag(ctx, c, 'stop signal', 410, 108, a.haze.x, a.haze.y, c.s2, age, 0.5, 'right');
      drawTag(ctx, c, 'blood: sugar', 34, 448, a.vessel.x, a.vessel.y, c.s6, age, 0.8);
      if (app.inVessel) drawTag(ctx, c, 'in the liver', 410, 250, a.liver.x, a.liver.y, c.bad, age, 1.1, 'right');
    } else if (app.kind === 'plant') {
      drawTag(ctx, c, 'meristems removed', 34, 128, a.tip.x, a.tip.y, c.bad, age, 0.2);
      drawTag(ctx, c, 'a bud, never open', 410, 140, a.bud.x, a.bud.y, c.warning, age, 0.6, 'right');
      if (app.bitten) drawTag(ctx, c, 'bitten, no new leaf', 410, 300, a.bite.x, a.bite.y, c.warning, age, 0.9, 'right');
    } else {
      drawTag(ctx, c, 'the one tip', 34, 140, a.head.x, a.head.y, c.s7, age, 0.2);
      drawTag(ctx, c, app.wound ? 'never closes' : 'nothing here', 410, 150, a.tail.x, a.tail.y, app.wound ? c.bad : c.labelMuted, age, 0.6, 'right');
    }
  }

  /** The clock, the three readings, and the log. */
  _drawReadouts(ctx, c, t) {
    const app = this._app;
    const pw = drawPips(ctx, c, PANEL.x + 8, PIPS_Y, PIPS, app.pips, app.kind === 'gut' ? c.bad : c.accent);
    pill(ctx, c, KIND_NAME[app.kind], PANEL.x, 30, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, app.running ? 'running' : (app.day > 0 ? 'done' : 'ready'), 664, 30, {
      bg: app.running ? c.warning : app.day > 0 ? c.good : c.accent, size: 13, align: 'right',
    });
    pill(ctx, c, 'the run', PANEL.x + pw + 22, PIPS_Y, { bg: c.labelMuted, size: 13, align: 'left' });
    drawGaugeCard(ctx, c, PANEL.x, READ_Y, PANEL.w, 'what fails', app.reads(c));
    drawLog(ctx, c, PANEL.x, LOG_Y, PANEL.w, LOG_H, 'your run', this._log);
  }

  /** The chips that say what the beat is for. */
  _drawChips(ctx, c, t) {
    const app = this._app;
    const stage = this.stage;
    const a = this.age;
    const v = app.verdict(c);
    const done = app.day > 0;

    if (stage === S_GUT || stage === S_PLANT || stage === S_ANIMAL) {
      if (!done) {
        const q = popAt(a, 0.35);
        if (q) pill(ctx, c, `run ${BEAT_RUN[app.kind]}`, HINT_X, HINT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...q });
      } else if (app.running) {
        pill(ctx, c, `${KIND_SAB[app.kind]}: watching`, HINT_X, HINT_Y, { bg: c.warning, size: 14 });
      } else {
        const p = popAt(Math.max(0, this._verdictAge), 0.15);
        if (p) pill(ctx, c, v.tag, HINT_X, HINT_Y, { bg: v.col, size: 16, ...p });
      }
      // the extra action, once the learner has used it
      if (this._extraAge >= 0 && !app.running) {
        const p2 = popAt(this._extraAge, 0.1);
        const txt = app.kind === 'gut' ? 'a further change: unstuck' : app.kind === 'plant' ? 'bitten, and no new leaf' : 'wounded, and no mending';
        if (p2) pill(ctx, c, txt, HINT_X, 470, { bg: c.bad, size: 14, ...p2 });
      }
    }

    if (stage === S_SETUP) return;

    if (stage === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial, then run', HINT_X, HINT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (!done) {
        const p = popAt(a, 0.3);
        if (p) pill(ctx, c, 'now run it', HINT_X, HINT_Y, { bg: c.accent, size: 15, ...p });
      } else if (!app.running) {
        const mark = this._realMark();
        const p = popAt(Math.max(0, this._verdictAge), 0.25);
        if (p) pill(ctx, c, mark, HINT_X, HINT_Y, { bg: c.good, size: 14, ...p });
      }
    }

    if (stage === S_NAILS) {
      const p = popAt(a, 0.4);
      if (p) pill(ctx, c, 'stop matters too', HINT_X, 424, { bg: c.accent, size: 15, ...p });
      const p2 = popAt(a, 0.9);
      if (p2) pill(ctx, c, 'reserves, spread out', HINT_X, 456, { bg: c.warning, size: 15, ...p2 });
      const p3 = popAt(a, 1.3);
      if (p3) pill(ctx, c, KIND_OK[this.sab], HINT_X, 488, { bg: c.good, size: 15, ...p3 });
    }
  }

  /** What the real measurements say about this sabotage, in six words. */
  _realMark() {
    if (this.sab === 'gut') return 'real: a tumour, and most are caught';
    if (this.sab === 'plant') return 'real: no meristems, no new leaves';
    return 'real: a reserve has to be everywhere';
  }

  /** The what-if's setup beat: three sealed sabotage cards and the question. */
  _drawSetup(ctx, c, t) {
    const app = this._app;
    drawGut(ctx, c, GUT_BOX, app, t, { quiet: false });
    pill(ctx, c, 'the gut wall, unbroken', 250, 402, { bg: c.s1, size: 15 });
    drawKabir(ctx, c, 100, 448, 0.44, 'think', t);

    const cards = [
      { kind: 'gut', col: c.bad, word: 'a deaf cell' },
      { kind: 'plant', col: c.warning, word: 'no meristems' },
      { kind: 'animal', col: c.s5, word: 'one tip only' },
    ];
    cards.forEach((k, i) => {
      const y = 118 + i * 84;
      drawCard(ctx, c, PANEL.x, y, PANEL.w, 72);
      pill(ctx, c, k.word, PANEL.x + 16, y + 24, { bg: c.bgSurface, size: 15, align: 'left', ink: c.label });
      pill(ctx, c, 'sealed', PANEL.x + 16, y + 50, { bg: k.col, size: 13, align: 'left' });
      pill(ctx, c, '?', PANEL.x + PANEL.w - 26, y + 36, { bg: c.labelMuted, size: 22 });
    });
    const q = popAt(this.age, 0.35);
    if (q) pill(ctx, c, 'predict: what fails?', PANEL.x + PANEL.w / 2, 398, { bg: c.warning, size: 16, ...q });
    const h = popAt(this.age, 0.8);
    if (h) pill(ctx, c, 'for each of the three', PANEL.x + PANEL.w / 2, 434, { bg: c.accent, size: 14, ...h });
  }
}
