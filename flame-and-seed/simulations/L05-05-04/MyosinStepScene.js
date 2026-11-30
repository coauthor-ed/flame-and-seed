/**
 * MyosinStepScene - blk-l05-05-04-s03 (observe). Ajji's head and neck on a
 * track of actin beads, at a hundred million times the size. The learner steps
 * through one cycle, finds the two steps that matter, runs it continuously to
 * read the distance per coin, and then cuts the coins off and watches the head
 * lock to the track.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - the Lens card: one head, 100 million times bigger, every shape
 *              change slowed a million times, the coins drawn as beads.
 *   1 Step   - step through the cycle one step at a time. Chips name the
 *              head's shape, whether it holds the track, and what is in its
 *              pocket. Control: "Next step", or tap a step in the row.
 *   2 Find   - the same walk with the names taken away: mark the step that lets
 *              go of the track and the step that pulls. Both right fires the
 *              confetti.
 *   3 Run    - the head runs cycle after cycle; the card counts coins,
 *              distance and distance per coin, and the bar shows the pull.
 *   4 Cut    - the run goes on; cut the ATP supply and the head finishes the
 *              coin in its pocket, then locks fast to the track.
 *
 * Canvas: the working stroke, the track sliding under the head and the strain
 * meter filling are all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawCard, pill, popAt, leader, mix } from '../shared/StoryKit.js';
import {
  Myosin, STEPS, drawCellBack, drawRig, drawStepRow, hitStepRow, drawStat, drawForceBar,
  drawCoin, coinCol, ANCHOR,
} from './MyosinKit.js';

const S_LENS = 0, S_STEP = 1, S_FIND = 2, S_RUN = 3, S_CUT = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_STEP, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_CUT, dwellMs: null }],
];

const CARD = { x: 24, y: 424, w: 632, h: 80 };
const ROW_Y = 402;
const CHIPS_Y = 366;
/** The find beat has no step row, so its two mark chips sit lower. */
const FIND_Y = 398;
const BAR = { x: 118, y: 394, w: 470, h: 15 };
/** Where the status chips go: the empty water right of the head. */
const HINT = { x: 512, y: 200 };
/** The find walk is slowed so a mark can land in the window. */
const FIND_RATE = 0.62;
/** A run is this many coins long, then it waits to be run again. Kept short
 *  so the last beat still comes to rest inside the kit's idle budget. */
const RUN_COINS = 2;

export class MyosinStepScene extends StoryScene {
  static CONTINUOUS = false;    // a run, a walk or a settle: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'One myosin head hanging from a filament above a track of actin beads, drawn a hundred million times larger ' +
    'than life. Stepping through the five steps: ATP fits the pocket and the head lets go of the track; the coin ' +
    'splits into ADP and phosphate and the head cocks, storing strain; the cocked head grips the track further ' +
    'along; the phosphate leaves and the strain relaxes, dragging the track about six nanometres in a pull of ' +
    'about four piconewtons; the ADP leaves and the head holds fast until the next coin. The step that lets go ' +
    'of the track is step one, and the step that pulls is step four. Run continuously, the head spends one coin ' +
    'for every six nanometres it walks. Cut the ATP supply to zero and the head finishes the coin in its pocket, ' +
    'then locks fast to the track with an empty pocket, unable to let go.';

  static CONTROLS = [
    { type: 'button', id: 'next', label: 'Next step' },
    { type: 'button', id: 'walk', label: 'Walk one cycle' },
    { type: 'button', id: 'letsgo', label: 'Lets go here' },
    { type: 'button', id: 'pull', label: 'Pull here' },
    { type: 'button', id: 'run', label: 'Run it' },
    { type: 'select', id: 'supply', label: 'ATP supply:', options: [
      { value: 'flowing', label: 'flowing' }, { value: 'cut', label: 'cut off' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new Myosin();
    this._step = 0;             // the step shown on the step-through beat
    this._letgo = -1;           // the learner's marks: -1 unmarked, 1 right, 0 wrong
    this._pull = -1;
    this._foundAge = -1;
    this._lockAge = -1;
    this._peak = 0;
    this._runFrom = 0;
    this._rowBoxes = [];
  }

  lensRows() {
    const c = this.colors;
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y - 5, 9, 0, Math.PI * 2); g.fillStyle = c.s4; g.fill();
          g.beginPath();
          g.moveTo(x, y + 2); g.lineTo(x - 8, y + 16); g.lineTo(x + 8, y + 16);
          g.closePath(); g.fill();
        },
        text: 'one head, 100 million times bigger',
        sub: 'each shape change 1,000,000x slower',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.fillStyle = mix(c.s2, c.bgDeep, 0.45);
          for (let k = 0; k < 3; k++) {
            g.beginPath(); g.arc(x + (k - 1) * 5, y + 5, 2.4, 0, Math.PI * 2); g.fill();
          }
        },
        text: 'ATP, ADP and phosphate drawn',
        sub: 'real molecules are not beads',
      },
      {
        icon: (g, x, y) => {
          g.fillStyle = c.s4;
          g.beginPath(); g.arc(x, y - 6, 5, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x - 9, y + 7, 4, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x + 9, y + 7, 4, 0, Math.PI * 2); g.fill();
        },
        text: 'one head at work',
        sub: 'a real muscle: millions, out of step',
      },
    ];
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    const m = this._m;
    m.reset();
    m.rate = 1;
    this._peak = 0;
    this._foundAge = -1;
    this._lockAge = -1;
    this._runFrom = 0;
    if (stage === S_LENS) {
      m.at(4, 0.6);
    } else if (stage === S_STEP) {
      this._step = 0;
      m.at(0, 0.75);
    } else if (stage === S_FIND) {
      this._letgo = -1;
      this._pull = -1;
      this._walk();
    } else if (stage === S_RUN) {
      m.at(0, 0.4);
    } else if (stage === S_CUT) {
      this._startRun(0.9);
    }
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'next') return st !== S_STEP;
    if (id === 'walk') return st !== S_FIND;
    if (id === 'letsgo' || id === 'pull') return st !== S_FIND;
    if (id === 'run') return st !== S_RUN && st !== S_CUT;
    if (id === 'supply') return st !== S_CUT;
    return true;
  }

  isControlDisabled(id) {
    if (id === 'next' || id === 'run') return this._m.busy;
    return false;
  }

  getControlValue(id) { return id === 'supply' ? (this._m.supply ? 'flowing' : 'cut') : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const m = this._m;
    if (id === 'next') {
      this._step = (this._step + 1) % STEPS.length;
      m.at(this._step, 0.75);
    } else if (id === 'walk') {
      this._walk();
    } else if (id === 'letsgo' || id === 'pull') {
      this._mark(id === 'letsgo' ? 0 : 3);
    } else if (id === 'run') {
      this._startRun(this.stage === S_CUT ? 0.9 : 1);
    } else if (id === 'supply') {
      this._setSupply(value === 'flowing');
    }
    this.requestUiUpdate?.();
  }

  _startRun(rate) {
    const m = this._m;
    m.rate = rate;
    m.supply = true;
    m.run();
    this._runFrom = m.coins;
    this._lockAge = -1;
  }

  _walk() {
    const m = this._m;
    m.rate = FIND_RATE;
    m.supply = true;
    m.run();
    this._runFrom = m.coins;
  }

  _setSupply(on) {
    const m = this._m;
    m.supply = on;
    // A coin is flowing again, so a head that locked fast lets go and walks:
    // run() clears the frozen flag lock() set and redraws it off the track,
    // which a bare `wait = false` left clamped with a green grip ring.
    if (on && m.wait) m.run();
    this.requestUiUpdate?.();
  }

  /** Mark the step the learner says lets go (want 0) or pulls (want 3). */
  _mark(want) {
    const ok = this._m.phase === want;
    if (want === 0) this._letgo = ok ? 1 : 0;
    else this._pull = ok ? 1 : 0;
    if (ok && this._letgo === 1 && this._pull === 1 && this._foundAge < 0) {
      this._foundAge = 0;
      this.celebrate(ANCHOR.x + 60, 210, 30);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    const st = this.stage;
    if (st === S_STEP) {
      const i = hitStepRow(this._rowBoxes, p);
      if (i >= 0) { this._step = i; this._m.at(i, 0.75); this.requestUiUpdate?.(); return; }
    }
    if (st === S_CUT && p.x >= 24 && p.x <= 250 && p.y >= 12 && p.y <= 48) {
      this._setSupply(!this._m.supply);
    }
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    const m = this._m;
    if (m.busy) {
      m.advance(d);
      m.advanceFly(d);
      if (m.force > this._peak) this._peak = m.force;
      if (m.wait && this._lockAge < 0) {
        this._lockAge = 0;
        this.requestUiUpdate?.();
      } else if (this.stage === S_FIND && m.coins > this._runFrom) {
        m.frozen = true;
        this.requestUiUpdate?.();
      } else if ((this.stage === S_RUN || this.stage === S_CUT)
        && m.event === 'hold' && m.coins - this._runFrom >= RUN_COINS) {
        m.frozen = true;
        this.requestUiUpdate?.();
      }
    } else if (this._lockAge >= 0 && this._lockAge < 1.4) {
      this._lockAge += d;
    }
    if (this._foundAge >= 0 && this._foundAge < 1.6) this._foundAge += d;
  }

  busy() {
    return this._m.busy
      || (this._lockAge >= 0 && this._lockAge < 1.4)
      || (this._foundAge >= 0 && this._foundAge < 1.6);
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawCellBack(ctx, c, t);
    drawRig(ctx, c, this._m, { t, drag: true, flow: this._m.railMoving });
    if (this.stage === S_LENS) return;
    this._chips(ctx, c, t);
    this._readouts(ctx, c, t);
  }

  /** The chips that name this beat: the head's state, and the learner's marks. */
  _chips(ctx, c, t) {
    const m = this._m;
    const st = this.stage;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (st === S_STEP) {
      const s = STEPS[this._step];
      const p = m.pose();
      const sp = pill(ctx, c, s.full, 480, 40, { bg: c.accent, size: 15 });
      leader(ctx, sp.x0, 40, p.headX + 26, p.headY - 24, c.accent, 0.55);
      let x = 24;
      const chain = (txt, bg) => { x += pill(ctx, c, txt, x, CHIPS_Y, { bg, size: 15, align: 'left' }).w + 10; };
      chain(s.shape === 'cocked' ? 'shape: cocked' : `shape: ${s.shape}`, s.shape === 'cocked' ? c.warning : c.labelMuted);
      chain(m.gripPose ? 'holding the track' : 'off the track', m.gripPose ? c.good : c.labelMuted);
      chain(pocketLabel(m.pocket), c.s2);
    }
    if (st === S_FIND) {
      pill(ctx, c, `step ${m.phase + 1} of 5`, 480, 40, { bg: c.accent, size: 15 });
      if (!m.busy) pill(ctx, c, 'walk one cycle', HINT.x, HINT.y, { bg: c.accent, size: 15, scale: pulse });
      let x = 24;
      for (const [txt, v] of [['lets go', this._letgo], ['pull', this._pull]]) {
        x += pill(ctx, c, v < 0 ? txt : `${txt}: ${v === 1 ? 'yes' : 'no'}`, x, FIND_Y,
          { bg: v < 0 ? c.labelMuted : v === 1 ? c.good : c.bad, size: 15, align: 'left' }).w + 10;
      }
      if (this._foundAge >= 0) {
        const q = popAt(this._foundAge, 0);
        pill(ctx, c, 'bind lets go, phosphate pulls', HINT.x, HINT.y, { bg: c.good, size: 16, ...(q || {}) });
      }
    }
    if (st === S_RUN && !this._m.busy) {
      pill(ctx, c, 'run the head', HINT.x, HINT.y, { bg: c.accent, size: 16, scale: pulse });
    }
    if (st === S_CUT) {
      this._tap(ctx, c);
      if (this._m.supply) {
        pill(ctx, c, 'cut the supply mid-run', HINT.x, HINT.y, { bg: c.accent, size: 15, scale: pulse });
      } else if (this._lockAge >= 0) {
        pill(ctx, c, 'stuck fast to the track', HINT.x, HINT.y, { bg: c.bad, size: 16 });
      } else {
        pill(ctx, c, 'one more coin, then hold', HINT.x, HINT.y, { bg: c.warning, size: 15, scale: pulse });
      }
    }
  }

  /** The ATP supply, top left: a tap on it, or the select under the scene. */
  _tap(ctx, c) {
    const on = this._m.supply;
    drawCoin(ctx, c, 44, 30, 11, 3, on ? {} : { alpha: 0.45 });
    if (!on) {
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(32, 18); ctx.lineTo(56, 42);
      ctx.moveTo(56, 18); ctx.lineTo(32, 42);
      ctx.stroke();
    }
    pill(ctx, c, on ? 'coins in' : 'supply cut', 68, 30,
      { bg: on ? coinCol(c) : c.bad, size: 15, align: 'left' });
  }

  /** The card: coins, distance, distance per coin, and the pull's force. */
  _readouts(ctx, c, t) {
    const m = this._m;
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    drawStat(ctx, c, 150, CARD.y + 24, 'coins spent', String(m.coins), c.s2, 26);
    drawStat(ctx, c, 340, CARD.y + 24, 'distance', `${m.distNm} nm`, c.accent, 26);
    // The distance per coin is what this beat asks the learner to read, so it
    // stays unearned ('-') until a coin has actually been spent.
    drawStat(ctx, c, 530, CARD.y + 24, 'per coin',
      m.coins ? `${Math.round(m.distNm / m.coins)} nm` : '-', c.good, 26);
    if (this.stage === S_RUN || this.stage === S_CUT) {
      pill(ctx, c, 'the pull', 24, BAR.y + 8, { bg: c.labelMuted, size: 14, align: 'left' });
      drawForceBar(ctx, c, BAR.x, BAR.y, BAR.w, BAR.h, m.force, 4);
      pill(ctx, c, '4 pN', 656, BAR.y + 8, { bg: c.good, size: 14, align: 'right' });
    } else if (this.stage === S_FIND) {
      this._rowBoxes = [];
    } else {
      this._rowBoxes = drawStepRow(ctx, c, ROW_Y, { i: this._step });
    }
  }
}

function pocketLabel(p) {
  if (p === 'ATP') return 'pocket: ATP';
  if (p === 'ADP+Pi') return 'pocket: ADP + phosphate';
  if (p === 'ADP') return 'pocket: ADP';
  return 'pocket: empty';
}
