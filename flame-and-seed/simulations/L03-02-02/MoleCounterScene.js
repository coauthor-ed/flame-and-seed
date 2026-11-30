/**
 * MoleCounterScene - blk-l03-02-02-s03 (observe). Ajji's counting machine, set
 * counting one mole of hydrogen atoms at four speeds. Run it, read the time, and
 * set each time against the age of the universe on the card below the bench.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens     - the counter is imaginary, the number is real, and it is written
 *                out in full on the machine's drum.
 *   1 One      - run at one per second; the time is 19 million billion years.
 *   2 Million  - run at a million per second; 19 billion years, longer than the
 *                universe so far.
 *   3 Everyone - every person on Earth with a machine counting a billion a
 *                second; everyone together, a little over a day.
 *
 * Canvas: a machine with a drum that lights up, atoms falling into a funnel and
 * a crowd of counters. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, pill, popAt, drawClockIcon } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawJar } from '../shared/LabKit.js';
import {
  AVOGADRO_FULL, SPEEDS, MACHINE, PLATE, FUNNEL, Counter, speedById, runSeconds, moleAtomCol,
  drawCountMachine, drawProgressBar, drawAtomFall, drawTimeCard, drawTimeRow,
  drawCrowd, universeCmp,
} from './MoleKit.js';

const S_LENS = 0, S_ONE = 1, S_MILLION = 2, S_EARTH = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_MILLION, dwellMs: null }],
  [{ idx: S_EARTH, dwellMs: null }],
];
/** The speed each paragraph asks for. */
const BEAT_SPEED = [null, 'one', 'million', 'earth'];

const CARD = { x: 20, y: 328, w: 640, h: 178 };
const ROW_X = 36, ROW_W = 608, ROW_Y0 = 372, ROW_DY = 34;
const CROWD_BOX = { x: 380, y: 96, w: 288, h: 200 };

/** How many atoms are in the air at once at each speed: one really is one. */
const RATE_DOTS = { one: 1, million: 7, billion: 16, earth: 26 };

export class MoleCounterScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() covers one 3.6 s run
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A machine that counts atoms, with the number it is counting toward written out in full on its drum: ' +
    '602,200,000,000,000,000,000,000. Run it at one atom a second and it takes 19 million billion years. Run it ' +
    'at a million a second and it takes 19 billion years, a little longer than the universe so far. Give every ' +
    'person on Earth a machine counting a billion a second and everyone together counts the whole mole in ' +
    'about 21 hours.';

  static CONTROLS = [
    { type: 'select', id: 'speed', label: 'Speed:', options: [
      { value: 'one', label: 'one a second' },
      { value: 'million', label: 'a million a second' },
      { value: 'billion', label: 'a billion a second' },
      { value: 'earth', label: 'every person, a billion each' },
    ] },
    { type: 'button', id: 'run', label: 'Run the counter' },
  ];

  constructor(container, config) {
    super(container, config);
    this._counter = new Counter();
    this._celT = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.stroke(); },
        text: 'the counter is imaginary', sub: 'no such machine can be built' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); },
        text: 'the number is real', sub: AVOGADRO_FULL },
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: 'time runs at its own speed', sub: 'the drum shows the target' },
    ];
  }

  enter(stage) {
    this._celT = -1;
    const id = BEAT_SPEED[stage];
    this._counter.reset(id ? speedById(id) : speedById('one'));
  }

  isControlHidden(id) { return this.stage === S_LENS; }
  isControlDisabled(id) { return id === 'run' && this._counter.busy; }
  getControlValue(id) { return id === 'speed' ? this._counter.speed.id : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'speed') {
      this._counter.reset(speedById(value));
      this._celT = -1;
    } else if (id === 'run') {
      this._counter.start();
      this._celT = -1;
    }
    this.requestUiUpdate?.();
  }

  /** Row i of the card, for taps. */
  _rowRect(i) {
    return { x: ROW_X - 12, y: ROW_Y0 + i * ROW_DY - 14, w: ROW_W + 24, h: 30 };
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    for (let i = 0; i < SPEEDS.length; i++) {
      const r = this._rowRect(i);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        this._counter.reset(SPEEDS[i]);
        this._celT = -1;
        this.requestUiUpdate?.();
        return;
      }
    }
    // Anywhere on the machine, or on the plate, starts the run.
    const onMachine = p.x > MACHINE.x - 10 && p.x < MACHINE.x + MACHINE.w + 10
      && p.y > FUNNEL.yTop - 40 && p.y < PLATE.y + PLATE.h;
    if (onMachine) {
      this._counter.start();
      this._celT = -1;
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    this._counter.tickLanded(d);
    const ended = this._counter.step(d);
    if (!ended) return;
    const i = SPEEDS.findIndex((s) => s.id === this._counter.speed.id);
    this._celT = 0;
    if (ended === 'done') {
      this.celebrate(ROW_X + ROW_W - 4, ROW_Y0 + i * ROW_DY + 15, 22);
      if (this._counter.done.size === SPEEDS.length) this.celebrate(MACHINE.x + MACHINE.w / 2, MACHINE.y + 90, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._counter.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const counter = this._counter;
    const sp = counter.speed;
    const secs = runSeconds(sp);

    // The top of the board: which count is running, and at what rate.
    pill(ctx, c, `counter \u00b7 ${sp.label}`, 16, 28, { bg: c.s1, size: 14, align: 'left' });
    pill(ctx, c, sp.rate, W - 16, 28, { bg: c.accent, size: 15, align: 'right' });
    pill(ctx, c, sp.machines === 1 ? '1 machine' : '8 000 000 000 machines', W - 16, 58, {
      bg: c.labelMuted, size: 14, align: 'right',
    });

    pill(ctx, c, 'atoms in', 16, 84, { bg: c.labelMuted, size: 14, align: 'left' });

    // The machine, with the atoms falling into its funnel.
    drawAtomFall(ctx, c, t, RATE_DOTS[sp.id], counter.k);
    drawCountMachine(ctx, c, {
      t, glow: counter.isDone ? 1 : counter.k, spin: counter.t * 7, active: counter.busy,
    });

    // The plate on its face: the run's progress, then the run's own words.
    drawProgressBar(ctx, c, PLATE.x + 14, PLATE.y + 12, PLATE.w - 28, counter.k, c.s2);
    const cx = MACHINE.x + MACHINE.w / 2;
    if (counter.busy) {
      pill(ctx, c, `counting: ${sp.label}`, cx, PLATE.y + 40, { bg: c.s2, size: 15 });
    } else if (counter.isDone) {
      const cmp = universeCmp(secs);
      const q = popAt(counter.finishedAt, 0);
      if (q) pill(ctx, c, cmp.text, cx, PLATE.y + 40, { bg: cmp.longer ? c.good : c.accent, size: 15, ...q });
    } else {
      pill(ctx, c, 'run the counter', cx, PLATE.y + 40, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }

    // Who is doing the counting.
    if (sp.id === 'earth') {
      drawCrowd(ctx, c, CROWD_BOX, t, { busy: counter.busy });
      pill(ctx, c, 'everyone on Earth', CROWD_BOX.x + CROWD_BOX.w / 2, 288, { bg: c.s4, size: 15 });
    } else {
      // One machine, one supply: a jar of hydrogen waiting to be counted.
      const box = { x0: 534, x1: 654, y0: 178, y1: 300 };
      drawJar(ctx, c, box, 0.15, { neck: true });
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + t * 0.6;
        const x = 594 + Math.cos(a) * 44;
        const y = 252 + Math.sin(a * 1.4) * 44;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = i % 3 ? moleAtomCol(c, 'H') : c.s7;
        ctx.fill();
      }
      pill(ctx, c, 'a jar of hydrogen', 594, 124, { bg: c.s7, size: 14 });
      drawKabir(ctx, c, 448, 300, 0.7, counter.isDone ? 'proud' : 'think', t);
    }

    drawShelf(ctx, c, 12, 668, 318);

    // The record: every speed, the time it takes, and the universe on the bar.
    drawTimeCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, counter.done.size);
    SPEEDS.forEach((s, i) => {
      drawTimeRow(ctx, c, {
        x: ROW_X, y: ROW_Y0 + i * ROW_DY, w: ROW_W, sp: s,
        done: counter.done.has(s.id), t, col: i === 1 ? c.s1 : c.s2,
        pop: s.id === sp.id ? counter.finishedAt : 99,
      });
    });

  }
}
