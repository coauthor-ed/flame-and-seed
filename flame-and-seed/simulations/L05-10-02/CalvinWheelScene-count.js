/**
 * CalvinWheelScene-count - blk-l05-10-02-s02 (observe). Count the carbons round
 * the wheel: wind the wheel three times and watch one carbon dioxide in and two
 * three-carbon pieces out each time, then send five of the six pieces back to
 * rebuild the acceptors and export exactly what is left.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lens    - the Lens card over the resting wheel: enzymes as wheels, every
 *               carbon a countable bead, the two spend points marked, and the
 *               rebuild drawn as one step.
 *   1 Once    - one carbon dioxide drops into RuBisCO's pocket; five plus one is
 *               six; the six splits into two threes; 3 ATP and 2 NADPH are spent
 *               at the two sockets; the two pieces stand on the plank.
 *   2 Twice   - two more turns of the wheel, the same way; six pieces, eighteen
 *               carbons, nine ATP and six NADPH.
 *   3 Rebuild - five of the six pieces fly back to the acceptors; fifteen
 *               carbons go back and one three-carbon piece is left over.
 *   4 Left    - the rebuild has settled: three acceptors made, fifteen carbons
 *               back, and one three-carbon piece still standing on the plank.
 *   5 Export  - the leftover piece, and no more, leaves in the bowl.
 *
 * Canvas: the ring turning, carbon dioxide falling, tokens flying to the two
 * spend points and pieces travelling to the plank and bowl is all motion;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader } from '../shared/StoryKit.js';
import {
  CalvinWheel, drawWorld, drawStrip, WHEEL, POCKET, BASKET, TOP, slotAt,
  ATP_PER_TURN, NADPH_PER_TURN,
} from './CalvinWheelKit.js';

const TAU = Math.PI * 2;
const S_LENS = 0, S_ONE = 1, S_MORE = 2, S_REBUILD = 3, S_LEFT = 4, S_EXPORT = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_MORE, dwellMs: null }],
  [{ idx: S_REBUILD, dwellMs: null }],
  [{ idx: S_LEFT, dwellMs: null }],
  [{ idx: S_EXPORT, dwellMs: null }],
];
/** How far the wheel has to be wound, in radians, before it takes a turn. */
const WIND = 1.75;

export class CalvinWheelSceneCount extends StoryScene {
  static CONTINUOUS = false;      // every move is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;         // the learner winds the wheel with a finger
  static ARIA_LABEL =
    'Count the carbons round the Calvin wheel. Wind it once: one carbon dioxide drops into the ' +
    "RuBisCO pocket, five carbons plus one make six, the six splits into two three-carbon pieces, and " +
    'three ATP and two NADPH are spent. Two turns more give six pieces holding eighteen carbons, nine ATP ' +
    'and six NADPH. Five of the six pieces go back to rebuild three five-carbon acceptors, and exactly one ' +
    'three-carbon piece is left to be exported, so three carbons in and three carbons out.';

  static CONTROLS = [
    { type: 'button', id: 'turn', label: 'Wind the wheel' },
    { type: 'button', id: 'rebuild', label: 'Rebuild the acceptors' },
    { type: 'button', id: 'export', label: 'Export what is left' },
  ];

  constructor(container, config) {
    super(container, config);
    this._wheel = new CalvinWheel();
    this._drag = null;
    this._wonAge = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU;
            g.arc(x + Math.cos(a) * 15, y + Math.sin(a) * 15, 4.5, 0, TAU);
          }
          g.fillStyle = c.s5;
          g.fill();
          g.beginPath();
          g.arc(x, y, 9, 0, TAU);
          g.fill();
        },
        text: 'enzymes drawn as wheels', sub: 'the real ones float free',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 15, y); g.lineTo(x + 15, y);
          g.strokeStyle = c.labelMuted; g.lineWidth = 2.5; g.stroke();
          for (let i = -1; i <= 1; i++) {
            g.beginPath();
            g.arc(x + i * 15, y, 6, 0, TAU);
            g.fillStyle = c.s2;
            g.fill();
          }
        },
        text: 'every carbon is a bead', sub: 'so every carbon can be counted',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x + 8, y, 11, 0, TAU);
          g.fillStyle = c.s1;
          g.fill();
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.arc(x + 3 + i * 5, y, 2.4, 0, TAU);
            g.fillStyle = c.bgDeep;
            g.fill();
          }
          g.beginPath();
          g.arc(x - 13, y + 6, 7, 0, TAU);
          g.fillStyle = c.s7;
          g.fill();
        },
        text: 'ATP and NADPH spent', sub: 'only at the two marked points',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 14, 0.5, 5.6);
          g.strokeStyle = c.mold;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.stroke();
          g.beginPath();
          g.moveTo(x + 11, y - 10); g.lineTo(x + 15, y - 2); g.lineTo(x + 7, y - 4);
          g.closePath();
          g.fillStyle = c.mold;
          g.fill();
        },
        text: 'rebuilding drawn as one step', sub: 'in life it is several',
      },
    ];
  }

  /** Each beat opens showing the state its own paragraph talks about. */
  enter(stage) {
    const w = new CalvinWheel();
    if (stage === S_MORE) w.set(1);
    else if (stage === S_REBUILD) w.set(3);
    else if (stage === S_LEFT || stage === S_EXPORT) w.set(3, { rebuilt: true });
    this._wheel = w;
    this._drag = null;
    this._wonAge = -1;
    this.requestUiUpdate?.();
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    const w = this._wheel;
    if (id === 'turn') {
      if (this.stage < S_ONE || this.stage > S_MORE) return true;
      return w.turns >= (this.stage === S_ONE ? 1 : 3);
    }
    if (id === 'rebuild') return this.stage !== S_REBUILD || !w.canRebuild;
    if (id === 'export') return this.stage !== S_EXPORT || !w.canExport;
    return true;
  }
  isControlDisabled() { return this._wheel.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'turn') this._wheel.turn();
    else if (id === 'rebuild') this._wheel.rebuild();
    else if (id === 'export') this._wheel.export();
    this.requestUiUpdate?.();
  }

  // -- winding the wheel with a finger -------------------------------------------

  pointerDown(p) {
    this._drag = null;
    if (this.isControlHidden('turn') || this._wheel.busy) return;
    if (Math.hypot(p.x - WHEEL.x, p.y - WHEEL.y) > WHEEL.r + WHEEL.cog + 30) return;
    this._drag = { a: Math.atan2(p.y - WHEEL.y, p.x - WHEEL.x), acc: 0, moved: 0 };
  }

  pointerMove(p) {
    const d = this._drag;
    if (!d) return false;
    const a = Math.atan2(p.y - WHEEL.y, p.x - WHEEL.x);
    let step = a - d.a;
    while (step > Math.PI) step -= TAU;
    while (step < -Math.PI) step += TAU;
    d.a = a;
    d.acc += step;
    d.moved += Math.abs(step);
    if (Math.abs(d.acc) < WIND) return false;
    d.acc = 0;
    this._wheel.turn();
    return true;
  }

  pointerUp() {
    const d = this._drag;
    this._drag = null;
    if (d && d.moved < 0.25) this._wheel.turn();     // a tap on the wheel turns it
  }

  // -- frame ---------------------------------------------------------------------

  update(d) {
    const w = this._wheel;
    w.step(d);
    if (w.exported && this._wonAge < 0) {
      this._wonAge = this.age;
      this.celebrate(BASKET.x, BASKET.y - 30, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._wheel.busy; }

  // -- draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    const w = this._wheel;
    const st = this.stage;
    drawWorld(ctx, c, t, w, { dim: false });
    if (st === S_LENS) return;

    this._tags(ctx, c, t);
    this._strip(ctx, c);
  }
  /** The chips that name the parts, and the one that says what to do. */
  _tags(ctx, c, t) {
    const w = this._wheel;
    const st = this.stage;

    pill(ctx, c, 'RuBisCO', 250, 106, { bg: c.s5, size: 14, align: 'right' });
    leader(ctx, 256, 106, POCKET.x - 40, POCKET.y - 4, c.labelMuted, 0.8);
    pill(ctx, c, 'ATP', 216, 150, { bg: c.s1, size: 14 });
    pill(ctx, c, 'NADPH', 464, 150, { bg: c.s4, size: 14 });
    pill(ctx, c, 'from the air', 600, 96, { bg: c.glass, size: 14, align: 'right' });
    leader(ctx, 470, 92, POCKET.x + 6, 66, c.labelMuted, 0.8);

    pill(ctx, c, w.exported ? 'G3P out' : 'G3P', BASKET.x, BASKET.y + 40, {
      bg: w.exported ? c.good : c.labelMuted, size: 14,
    });
    if (w.pieces > 0) pill(ctx, c, 'on the wheel', 340, 352, { bg: c.s3, size: 14 });
    // the leftover the bold line is about: the one piece still on the plank
    if (st === S_LEFT && w.pieces > 0 && !w.busy) {
      const slot = slotAt(w.pieces - 1);
      pill(ctx, c, '1 left over', 24, 372, { bg: c.good, size: 14, align: 'left' });
      leader(ctx, 100, 366, slot.x - 16, slot.y + 6, c.labelMuted, 0.8);
    }

    // what the wheel is doing now, on the left
    const state = this._stateChip();
    const pop = state.pop ? popAt(this.age, 0.3) : null;
    pill(ctx, c, state.text, 24, TOP, {
      bg: state.col, size: 15, align: 'left',
      ...(pop || { scale: 1 + 0.05 * Math.sin(t * 5) }),
    });

    // and what the learner should do next, in the middle
    const hint = this._hint(c);
    if (hint) {
      pill(ctx, c, hint.text, W / 2, TOP, {
        bg: hint.col, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...(hint.pop || {}),
      });
    }
  }

  _stateChip() {
    const w = this._wheel;
    const st = this.stage;
    const c = this.colors;
    if (w.exported) return { text: '3 in, 3 out', col: c.good };
    if (w.ph === 'spin') return { text: 'the wheel turns', col: c.accent };
    if (w.ph === 'co2') return { text: '1 CO2 in', col: c.glass };
    if (w.ph === 'split') return { text: '6 = 3 + 3', col: c.warning };
    if (w.ph === 'pay') return { text: `${ATP_PER_TURN} ATP, ${NADPH_PER_TURN} NADPH`, col: c.s1 };
    if (w.ph === 'drop') return { text: 'two pieces out', col: c.s3 };
    if (w.ph === 'pick') return { text: 'five of six go back', col: c.s3 };
    if (w.ph === 'shape') return { text: '15 carbons back', col: c.s3 };
    if (w.ph === 'out') return { text: 'the last one leaves', col: c.good };
    if (w.rebuilt) return { text: '3 acceptors, 1 left', col: c.good, pop: true };
    if (st === S_REBUILD) return { text: '6 pieces, 18 carbons', col: c.s3, pop: true };
    if (st === S_EXPORT) return { text: '1 piece left', col: c.good, pop: true };
    if (w.turns >= 3) return { text: 'turn 3 of 3', col: c.good, pop: true };
    if (w.turns >= 1) return { text: `turn ${w.turns + 1} of 3`, col: c.accent };
    return { text: 'turn 1 of 3', col: c.accent };
  }

  _hint(c) {
    const w = this._wheel;
    const st = this.stage;
    if (w.busy) return null;
    if (st === S_ONE && w.turns === 0) return { text: 'wind the wheel', col: c.accent };
    if (st === S_MORE && w.turns < 3) return { text: 'wind it again', col: c.accent };
    if (st === S_REBUILD && w.canRebuild) return { text: 'send five of six back', col: c.accent };
    if (st === S_LEFT) return { text: 'three acceptors, one left', col: c.good, pop: popAt(this.age, 0.3) };
    if (st === S_EXPORT && w.canExport) return { text: 'export what is left', col: c.accent };
    if (w.exported) {
      const p = popAt(this.age - this._wonAge, 0.2);
      return p ? { text: 'exactly what was left', col: c.good, pop: p } : null;
    }
    return null;
  }

  _strip(ctx, c) {
    const w = this._wheel;
    const st = this.stage;
    drawStrip(ctx, c, [
      { label: 'CO2 in', value: w.co2, col: w.co2 ? c.glass : c.label },
      { label: 'carbons', value: w.carbons(), col: c.label },
      { label: '3C pieces', value: w.pieces, col: st === S_MORE && w.turns >= 3 ? c.good : c.label },
      { label: 'ATP spent', value: w.atp, col: w.atp ? c.s1 : c.label },
      { label: 'NADPH spent', value: w.nadph, col: w.nadph ? c.s7 : c.label },
      { label: 'G3P out', value: w.exported, col: w.exported ? c.good : c.label },
    ]);
  }
}
