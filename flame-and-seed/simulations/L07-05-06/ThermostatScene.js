/**
 * ThermostatScene - blk-l07-05-06-s02 (observe). Ajji's duel, on the bench: run
 * the geyser's thermostat, a pancreas cell, a boiled moong seed and a candle
 * flame, and read the same six questions off each one. The tally on the right
 * keeps every score, so the four can be compared.
 *
 * Beats (the slide's five blocks, splitSteps() counts 5):
 *   0 Lens     - the thermostat as it is; the cell at 1000x, its carriers and
 *                vesicles drawn; the geyser run 100x faster than a real one.
 *   1 Run it   - the geyser's thermostat: water climbs to 60 C, the bimetal
 *                strip bends, the contact opens, the element cools. Three yes.
 *   2 Run it   - the pancreas cell: glucose on its own carriers in, insulin out,
 *                a partner cell pushing the other way, a new part built at the
 *                nucleus, a worn one swapped, and a bud. Six yes.
 *   3 Run it   - the boiled seed: the receptors are there and flat, and nothing
 *                happens. Six no.
 *   4 Run it   - the candle flame: it leans with the draught and rights itself.
 *                One yes, and that is all.
 *
 * Canvas: a strip that bends, water that heats, carriers that ferry and vesicles
 * that empty are all continuous motion, so the apparatus is drawn. Labels are
 * chips only; the six questions and the verdict stay in the slide's markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, drawFlame } from '../shared/StoryKit.js';
import {
  BOX, CUE_Y, SAMPLES, ORDER, Probe, drawStage, drawSpot, drawMeter, drawTally, drawReadouts,
} from './ThermostatKit.js';

const S_LENS = 0, S_THERMO = 1, S_CELL = 2, S_BOILED = 3, S_FLAME = 4;
/** How long the "N yes / M no" chip takes to finish popping in after a run. */
const TAIL_S = 1.2;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_THERMO, dwellMs: null }],
  [{ idx: S_CELL, dwellMs: null }],
  [{ idx: S_BOILED, dwellMs: null }],
  [{ idx: S_FLAME, dwellMs: null }],
];
/** Which sample each beat puts on the bench. */
const SAMPLE_OF = { 1: 'thermo', 2: 'cell', 3: 'boiled', 4: 'flame' };
const OPTIONS = ORDER.map((id) => ({ value: id, label: SAMPLES[id].name }));

export class ThermostatScene extends StoryScene {
  static CONTINUOUS = false;        // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Four samples run one at a time, each read against the same six questions: senses, responds, holds a line, ' +
    'made its own sensor, replaces it when worn, and copies itself. The geyser thermostat answers yes, yes, yes, ' +
    'no, no, no: the water reaches 60 degrees, the bimetal strip bends and the element switches off. The pancreas ' +
    'cell answers yes to all six: glucose rides in on carriers the cell built, insulin goes out, a partner cell ' +
    'pushes back, and the cell copies itself. The boiled seed answers no to all six. The candle flame answers only ' +
    'responds, and only to a draught.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'Sample:', options: OPTIONS },
    { type: 'button', id: 'run', label: 'Run it' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new Probe();
    // Seconds since the run in hand was launched, counted in update(). Not the
    // scene clock: a beat reached directly must look the same as a beat walked
    // to slowly, and the scene clock has been running for different lengths by
    // then. enter() zeroes it.
    this._elapsed = 0;
    this._endAt = -1;      // seconds since that start, when the run finished
    this._tail = 0;        // seconds of chip-pop left after the run ended
    this._solved = false;  // the six-yes run has been seen
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 20, y - 13, 9, 26, 3);
          g.fillStyle = c.labelMuted;
          g.fill();
          g.beginPath();
          g.moveTo(x - 9, y - 5);
          g.quadraticCurveTo(x + 4, y + 8, x + 17, y - 5);
          g.lineCap = 'round';
          g.strokeStyle = c.s6;
          g.lineWidth = 4;
          g.stroke();
          g.strokeStyle = c.s2;
          g.lineWidth = 4;
          g.stroke();
        },
        text: 'the thermostat: as it is',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 13, 0, Math.PI * 2);
          g.fillStyle = c.s4;
          g.fill();
          g.beginPath();
          g.arc(x - 3, y - 2, 6, 0, Math.PI * 2);
          g.fillStyle = c.bgDeep;
          g.fill();
        },
        text: 'the cell: 1000\u00d7 too big',
        sub: 'carriers and vesicles drawn',
      },
      {
        icon: (g, x, y, t) => drawFlame(g, c, x - 2, y + 10, 0.4, t),
        text: 'the geyser: 100\u00d7 faster',
        sub: 'a real one cycles in minutes',
      },
    ];
  }

  enter(stage) {
    this._rig.pick(SAMPLE_OF[stage] || 'thermo');
    this._elapsed = 0;
    this._endAt = -1;
    this._tail = 0;
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._rig.busy; }

  getControlValue(id) { return id === 'sample' ? this._rig.sample : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample' && SAMPLES[value]) {
      this._rig.pick(value);
      this._elapsed = 0;
      this._endAt = -1;
      this._tail = 0;
    } else if (id === 'run') this._run();
    this.requestUiUpdate?.();
  }

  _run() {
    this._rig.start();
    this._elapsed = 0;
    this._endAt = -1;
    this._tail = 0;
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._rig.busy) return;
    const inStage = p.x >= BOX.x && p.x <= BOX.x + BOX.w && p.y >= BOX.y && p.y <= BOX.y + BOX.h;
    if (inStage || (p.y > CUE_Y - 26 && p.y < CUE_Y + 26 && p.x < 424)) this._run();
  }

  update(d) {
    const rig = this._rig;
    // The run-in-hand clock runs for as long as the scene is awake, and awake
    // means busy(): the run itself, then the TAIL_S the result chip takes to
    // finish popping in. After that both stop together, so a scene that has come
    // to rest is a scene whose model has come to rest too.
    if (this.busy()) this._elapsed += d;
    if (rig.step(d) === 'end') {
      this._endAt = this._elapsed;
      this._tail = TAIL_S;
      // the celebration is for the finding, not for pressing Run: the one
      // sample in the four that answers all six.
      if (rig.score === 6 && !this._solved) {
        this._solved = true;
        this.celebrate(218, 280, 32);
      }
      this.requestUiUpdate?.();
    }
    if (this._tail > 0) this._tail = Math.max(0, this._tail - d);
  }

  busy() { return this._rig.busy || this._tail > 0; }

  draw(ctx, c, t) {
    const rig = this._rig;
    const now = this._elapsed;
    drawStage(ctx, c, rig, t);
    drawSpot(ctx, c, rig, now);
    pill(ctx, c, SAMPLES[rig.sample].name, 16, 44, {
      bg: c[SAMPLES[rig.sample].col], size: 14, align: 'left',
    });
    drawMeter(ctx, c, rig);
    drawTally(ctx, c, rig);
    drawReadouts(ctx, c, rig, now);
    if (this.stage === S_LENS) return;          // the card covers the rest
    if (rig.running || rig.done) {
      const p = popAt(now - rig.chipAt, 0);
      if (p) pill(ctx, c, rig.chip, 218, CUE_Y, { bg: c.accent, size: 15, ...p });
    } else {
      pill(ctx, c, 'press Run', 218, CUE_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this._endAt >= 0) {
      const p = popAt(now - this._endAt, 0);
      if (p) {
        const yes = rig.score;
        pill(ctx, c, `${yes} yes \u00b7 ${6 - yes} no`, 218, 496, {
          bg: yes >= 3 ? c.good : c.warning, size: 15, ...p,
        });
      }
    }
  }
}
