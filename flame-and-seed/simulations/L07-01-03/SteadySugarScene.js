/**
 * SteadySugarScene - blk-l07-01-03-s02 (observe). Ajji's day as the gland: the
 * learner is handed the two dials a pancreas turns, and has to get a whole day
 * of blood glucose through the safe band - breakfast, a mid-morning fall, two
 * hours of cricket, dinner - and then hand the dials back and watch the gland
 * do the same on its own.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens    - a whole day in two minutes; the band is the real one; the
 *               dials are the gland's, played by hand.
 *   1 Breakfast- the line climbs. Turn B up and watch the liver bank and the
 *               muscle and fat cells take glucose in.
 *   2 Mid-morning - nothing eaten, the line falls. Turn A up and watch the
 *               liver withdraw.
 *   3 Cricket - the line drops fast. Manage it.
 *   4 The day - get through it in the band, then hand the dials to the pancreas
 *               and watch the night hold on its own.
 *
 * Canvas: the line climbing and falling, glucose moving into cells and the
 * liver filling and emptying are all continuous motion, and the dials are
 * turned with a finger. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawClockIcon, rr, mix } from '../shared/StoryKit.js';
import {
  Day, PARTS, BAND_LO, BAND_HI, MUSCLE_CAP,
  drawChart, drawDial, drawMeter, drawLiver, drawTargetCell, drawDayRows, drawBench,
  tickMark, crossMark, clamp01,
} from './SteadySugarKit.js';

const S_LENS = 0, S_BREAKFAST = 1, S_MORNING = 2, S_CRICKET = 3, S_DAY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BREAKFAST, dwellMs: null }],
  [{ idx: S_MORNING, dwellMs: null }],
  [{ idx: S_CRICKET, dwellMs: null }],
  [{ idx: S_DAY, dwellMs: null }],
];
const PART_OF = { 1: 0, 2: 1, 3: 2, 4: 3 };

const DIAL_A = { x: 92, y: 92, r: 32 };
const DIAL_B = { x: 188, y: 92, r: 32 };
const METER = { x: 414, y: 44, w: 228, h: 112 };
const LOG = { x: 252, y: 44, w: 150, h: 104 };
const CHART = { x: 48, y: 170, w: 596, h: 140 };
const BENCH = { x: 18, y: 340, w: 644, h: 150 };
const LIVER = { x: 104, y: 404 };
const MUSCLE = { x: 300, y: 406, r: 40 };
const FAT = { x: 492, y: 406, r: 40 };
const HINT_Y = 500;

/** What the line is doing before the learner has run anything. */
const BEFORE = [
  'the line is climbing',
  'the line is falling',
  'the line is falling fast',
  'dinner, then the night',
];
const HINTS = [
  'turn B up, then run the day',
  'turn A up as it falls',
  'cricket: keep it in the band',
  'then hand the dials over',
];

export class SteadySugarScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;     // the learner turns the two dials with a finger
  static ARIA_LABEL =
    'A whole day of blood glucose, compressed into two minutes. The line is what a home meter reads, and the safe ' +
    'band is 70 to 140. Two dials stand in for the two hormones: hormone A raises the line and the liver releases ' +
    'into the blood, hormone B lowers it and the muscle and fat cells take glucose in while the liver banks some. ' +
    'Left alone, breakfast takes the line to about 170 and cricket drops it to about 50. With both dials worked the ' +
    'whole day stays in the band, and once the dials are handed back the pancreas holds the night by itself.';

  static CONTROLS = [
    { type: 'slider', id: 'A', label: 'hormone A (raise):', min: 0, max: 100, step: 5, value: 0 },
    { type: 'slider', id: 'B', label: 'hormone B (lower):', min: 0, max: 100, step: 5, value: 0 },
    { type: 'button', id: 'run', label: 'Run the day' },
    { type: 'button', id: 'hand', label: 'Hand over to the pancreas' },
  ];

  constructor(container, config) {
    super(container, config);
    this._day = new Day();
    this._grab = null;
    this._grabY = 0;
    this._grabV = 0;
    this._vAge = -1;        // seconds since the last verdict, -1 when there is none
    this._held = false;     // the learner has held a whole part in the band
    this._oneWay = false;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'a whole day in two minutes' },
      {
        icon: (g, x, y) => {
          rr(g, x - 20, y - 12, 40, 24, 7);
          g.fillStyle = mix(c.bgDeep, c.good, 0.45);
          g.fill();
        },
        text: 'the real band: 70 to 140', sub: 'mg/dL, what a meter reads',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 13, 0, Math.PI * 2);
          g.strokeStyle = c.s5;
          g.lineWidth = 4;
          g.stroke();
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 9, y - 8);
          g.stroke();
        },
        text: 'you turn the dials; the gland does', sub: 'the liver, muscle and fat cells answer',
      },
    ];
  }

  enter(stage) {
    this._day.reset(PART_OF[stage] ?? 0);
    this._grab = null;
    this._vAge = -1;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    // the gland can only take over once the learner has been through the evening
    if (id === 'hand') return this.stage !== S_DAY || !(this._day.done && !this._day.hand);
    return false;
  }

  isControlDisabled() { return this._day.busy; }

  getControlValue(id) {
    if (id === 'A') return Math.round(this._day.A * 20) * 5;
    if (id === 'B') return Math.round(this._day.B * 20) * 5;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'A') this._day.A = clamp01(value / 100);
    else if (id === 'B') this._day.B = clamp01(value / 100);
    else if (id === 'run') {
      // run the part again from its start, with the dials where the learner left them
      const a = this._day.A, b = this._day.B;
      this._day.reset(PART_OF[this.stage] ?? 0);
      this._day.A = a;
      this._day.B = b;
      this._vAge = -1;
      this._day.run();
    } else if (id === 'hand') {
      this._day.handOver();
    }
    this.requestUiUpdate?.();
  }

  // -- the two dials, under a finger -------------------------------------------------

  pointerDown(p) {
    if (this.stage === S_LENS) return;
    for (const [id, d] of [['A', DIAL_A], ['B', DIAL_B]]) {
      if (Math.hypot(p.x - d.x, p.y - d.y) <= d.r + 10) {
        this._grab = id;
        this._grabY = p.y;
        this._grabV = id === 'A' ? this._day.A : this._day.B;
        return;
      }
    }
  }

  pointerMove(p) {
    if (!this._grab) return false;
    const v = clamp01(this._grabV + (this._grabY - p.y) / 110);
    if (this._grab === 'A') this._day.A = v; else this._day.B = v;
    return true;
  }

  pointerUp() {
    if (this._grab) { this._grab = null; this.requestUiUpdate?.(); }
  }

  // -- the day ------------------------------------------------------------------------

  update(d) {
    if (this._vAge >= 0) this._vAge += d;
    const was = this._day.running;
    this._day.step(d);
    if (was && !this._day.running) this._verdict();
  }

  _verdict() {
    this._vAge = 0;
    const d = this._day;
    if (d.hand) {
      if (d.inBand) this.celebrate(METER.x + METER.w / 2, METER.y + 40, 30);
      return;
    }
    if (d.inBand && !this._held) { this._held = true; this.celebrate(METER.x + METER.w / 2, METER.y + 40, 18); }
    this._oneWay = !(d.usedA && d.usedB);
  }

  busy() { return this._day.busy; }

  // -- drawing ------------------------------------------------------------------------

  draw(ctx, c, t) {
    const d = this._day;
    const st = this.stage;
    drawWall(ctx, c);
    drawBench(ctx, c, BENCH.x, BENCH.y, BENCH.w, BENCH.h, c.wood);
    this._top(ctx, c, t);
    drawChart(ctx, c, { x: CHART.x, y: CHART.y, w: CHART.w, h: CHART.h, day: d, g: d.g, part: d.hand ? 4 : (PART_OF[st] ?? 0) });
    this._apparatus(ctx, c, t);
    if (st === S_LENS) return;
    this._log(ctx, c);
    this._foot(ctx, c, t);
  }

  /** The header: which part of the day this is, and how the line is doing. */
  _top(ctx, c, t) {
    const d = this._day;
    const part = d.hand ? PARTS[4] : PARTS[PART_OF[this.stage] ?? 0];
    pill(ctx, c, this.stage === S_LENS ? 'a whole day' : part.name, 22, 22,
      { bg: this.stage === S_LENS ? c.accent : c[part.col], size: 15, align: 'left' });
    const state = this._state(c);
    pill(ctx, c, state.text, 658, 22, { bg: state.col, size: 15, align: 'right' });
    drawDial(ctx, c, DIAL_A.x, DIAL_A.y, DIAL_A.r, { frac: d.A, col: c.s8, hot: this._grab === 'A', t });
    drawDial(ctx, c, DIAL_B.x, DIAL_B.y, DIAL_B.r, { frac: d.B, col: c.s1, hot: this._grab === 'B', t });
    // The Lens card opens over the middle of the frame, so the dial captions
    // wait for the beat after it.
    if (this.stage !== S_LENS) {
      pill(ctx, c, 'hormone A', DIAL_A.x, 134, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'hormone B', DIAL_B.x, 134, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'raises', DIAL_A.x, 156, { bg: c.s8, size: 14 });
      pill(ctx, c, 'lowers', DIAL_B.x, 156, { bg: c.s1, size: 14 });
    }
    drawMeter(ctx, c, METER.x, METER.y, METER.w, METER.h, {
      mgdl: d.g, ok: d.inBand, high: d.high > BAND_HI,
    });
    if (this._oneWay && this._vAge >= 0) {
      const p = popAt(this._vAge, 0.35);
      if (p) pill(ctx, c, 'one way only', 152, 298, { bg: c.warning, size: 14, ...p });
    }
  }

  /** The header chip: what the line is doing. Only ever changes on an event. */
  _state(c) {
    const d = this._day;
    if (d.running) return { text: 'the day runs', col: c.accent };
    if (d.done) {
      if (d.inBand) return { text: d.hand ? 'the night: in the band' : 'in the band', col: c.good };
      return { text: `${d.offBy} ${d.high > BAND_HI ? 'over' : 'under'}`, col: c.bad };
    }
    const i = this._partIdx();
    return { text: BEFORE[i] ?? BEFORE[0], col: c[PARTS[i].col] };
  }

  _partIdx() { return this._day.hand ? 4 : (PART_OF[this.stage] ?? 0); }

  /** The bench: the liver and the two cells that answer the dials. */
  _apparatus(ctx, c, t) {
    const d = this._day;
    const part = PARTS[this._partIdx()];
    const idx = this._partIdx();
    const run = d.running;
    const u = run ? clamp01((d.hour - part.from) / (part.to - part.from)) : (d.done ? 1 : 0);
    const gl = c.s5;
    // insulin opens the walls and banks the liver's share; glucagon empties it
    const taking = clamp01((d.B - 0.04) * 1.5);
    const releasing = clamp01((d.A - 0.04) * 1.5) || (d.g < BAND_LO ? 1 : 0);
    // the liver: a bank gauge, and which way the bank is moving
    drawLiver(ctx, c, LIVER.x, LIVER.y, 1, {
      grams: d.liver,
      flow: taking > 0.05 ? 1 : releasing > 0.05 ? -1 : 0,
      mood: d.liver < 14 ? 'oops' : d.liver < 26 ? 'strain' : 'happy',
    });
    pill(ctx, c, 'liver bank', LIVER.x, 356, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, `${Math.round(d.liver)} g`, LIVER.x, 474, { bg: d.liver < 14 ? c.bad : c.wood, size: 15 });
    // muscle and fat: carriers in the wall, glucose inside
    drawTargetCell(ctx, c, MUSCLE.x, MUSCLE.y, MUSCLE.r, {
      col: c.s4, t, hormone: gl, bound: taking, carriers: taking,
      inside: 0.25 + 0.7 * (d.muscle / MUSCLE_CAP), mood: d.muscle > MUSCLE_CAP - 4 ? 'oops' : 'happy',
    });
    drawTargetCell(ctx, c, FAT.x, FAT.y, FAT.r, {
      col: c.s3, t, hormone: gl, bound: taking * 0.8, carriers: taking * 0.8,
      inside: 0.2 + 0.6 * (d.muscle / MUSCLE_CAP), mood: 'happy',
    });
    pill(ctx, c, 'muscle', MUSCLE.x, 356, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'fat', FAT.x, 356, { bg: c.labelMuted, size: 14 });
    const open = taking > 0.05;
    pill(ctx, c, open ? 'taking in' : 'quiet', MUSCLE.x, 474, { bg: open ? c.good : c.labelMuted, size: 15 });
    pill(ctx, c, open ? 'taking in' : 'quiet', FAT.x, 474, { bg: open ? c.good : c.labelMuted, size: 15 });
    if (run) {
      if (open) {
        this._stream(ctx, c, MUSCLE.x, MUSCLE.y, MUSCLE.r, u, d);
        this._stream(ctx, c, FAT.x, FAT.y, FAT.r, u, d);
      }
      if (idx === 2) pill(ctx, c, 'cricket', 440, 196, { bg: c.s8, size: 15 });
    }
  }

  /** Sugar beads moving in through the carriers while the day runs. */
  _stream(ctx, c, x, y, r, u, d) {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const ph = ((i * 0.37) + d.runT * 0.22) % 1;
      const uu = (u * 2.4 + ph) % 1;
      if (uu > 0.62) continue;
      const a = -0.75 + i * 0.38;
      const k = 1 - uu / 0.62;
      ctx.save();
      ctx.globalAlpha = 0.9 * k;
      const bx = x + Math.cos(a) * r * (1 + 0.9 * (1 - k));
      const by = y + Math.sin(a) * r * (1 + 0.9 * (1 - k));
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = c.broth;
      ctx.fill();
      ctx.restore();
    }
  }

  /** The running record: one row per part of the day. */
  _log(ctx, c) {
    const d = this._day;
    const rows = PARTS.slice(0, 4).map((p, i) => ({
      key: p.key, name: p.name,
      state: d.partOk[i] == null ? (i === (PART_OF[this.stage] ?? 0) ? 'now' : 'todo') : d.partOk[i] ? 'ok' : 'out',
    }));
    drawDayRows(ctx, c, LOG.x, LOG.y, LOG.w, LOG.h, rows);
  }

  /** The beat's own call to action, and the line the day ends on. */
  _foot(ctx, c, t) {
    const d = this._day;
    if (d.done && this._vAge >= 0) {
      const p = popAt(this._vAge, 0.15);
      if (p) {
        if (d.hand) {
          pill(ctx, c, d.inBand ? 'it held the night' : `${d.offBy} out`, 340, HINT_Y, {
            bg: d.inBand ? c.good : c.bad, size: 15, ...p,
          });
        } else if (d.inBand) {
          const g = pill(ctx, c, 'in the band', 300, HINT_Y, { bg: c.good, size: 15, ...p });
          tickMark(ctx, g.x0 - 16, HINT_Y, 8, c.good);
          pill(ctx, c, 'dials to the pancreas', 470, HINT_Y, { bg: c.s5, size: 15, ...p });
        } else {
          const g = pill(ctx, c, `${d.offBy} ${d.high > BAND_HI ? 'too high' : 'too low'}`, 300, HINT_Y, { bg: c.bad, size: 15, ...p });
          crossMark(ctx, g.x0 - 16, HINT_Y, 8, c.bad);
          pill(ctx, c, 'try the other dial', 480, HINT_Y, { bg: c.accent, size: 15, ...p });
        }
      }
      return;
    }
    if (d.hand) {
      pill(ctx, c, 'the pancreas is driving', 340, HINT_Y, { bg: c.s5, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const hint = HINTS[PART_OF[this.stage] ?? 0] ?? HINTS[0];
    pill(ctx, c, hint, 340, HINT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
