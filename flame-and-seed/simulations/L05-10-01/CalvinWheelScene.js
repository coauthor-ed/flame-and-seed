/**
 * CalvinWheelScene - blk-l05-10-01-s02 (observe). Build RuBisCO's one step:
 * bring a gas to the cleft with the five-carbon acceptor already in it, attach,
 * count the carbons, and watch the six-carbon product come apart. Then take the
 * enzyme away and wait, and put oxygen in the pocket instead.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens     - the open space, the skeletons, the small enzyme, slowed time.
 *   1 Attach   - carbon dioxide into the cleft; the learner presses Attach it and
 *                the chain grows from five beads to six, which is then counted
 *                and left sitting in the mouth.
 *   2 Split    - the six does not last. Watch it split: two three-carbon pieces
 *                with one tag each land on the plank. The celebration is here.
 *   3 No enzyme- RuBisCO is dialed out, the learner attaches and waits, and the
 *                carbon dioxide drifts past. The hump card stands at full height.
 *   4 Oxygen   - RuBisCO is back, and the learner chooses the gas. Carbon dioxide
 *                works; oxygen fits, sits, and is pushed out again.
 *
 * Canvas: the guest flying to the mouth, the chain growing, the two pieces
 * falling to the plank and the carbon dioxide drifting past are all motion;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, drawClockIcon, mix, darken, rr } from '../shared/StoryKit.js';
import {
  FixPocket, drawPocketWorld, drawStrip, FIX, WAIT_S, FORMS,
} from './CalvinFixKit.js';

const S_LENS = 0, S_ATTACH = 1, S_SPLIT = 2, S_NOENZ = 3, S_O2 = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ATTACH, dwellMs: null }],
  [{ idx: S_SPLIT, dwellMs: null }],
  [{ idx: S_NOENZ, dwellMs: null }],
  [{ idx: S_O2, dwellMs: null }],
];
const TOP = 30;

export class CalvinWheelScene extends StoryScene {
  static CONTINUOUS = false;      // every run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Build RuBisCO\'s one step in a leaf. Bring carbon dioxide to the enzyme\'s pocket with the five-carbon ' +
    'acceptor already in it and attach: the chain grows from five carbons to six, and the six does not ' +
    'last, so it splits at once into two three-carbon pieces with one phosphate tag each. Take RuBisCO out ' +
    'and attach again: the carbon dioxide drifts straight past the acceptor, nothing forms, and the energy ' +
    'hump stays too high to cross. Put oxygen in the pocket instead and it fits, sits, and is pushed out ' +
    'again, with a little energy spent on the clean-up.';

  static CONTROLS = [
    { type: 'button', id: 'in', label: 'RuBisCO: IN', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'out', label: 'RuBisCO: OUT', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'gas', label: 'Bring:', options: [
      { value: 'co2', label: 'carbon dioxide' },
      { value: 'o2', label: 'oxygen' },
    ] },
    { type: 'button', id: 'attach', label: 'Attach it' },
    { type: 'button', id: 'watch', label: 'Watch it split' },
  ];

  constructor(container, config) {
    super(container, config);
    this._fix = new FixPocket();
    this.mode = 'in';
    this._guest = 'co2';
    this._doneAge = -1;
    this._won = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'time is slowed', sub: 'about 3 a second in life' },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 15, y); g.lineTo(x + 15, y);
          g.strokeStyle = c.labelMuted; g.lineWidth = 2.5; g.stroke();
          for (let i = -1; i <= 1; i++) {
            g.beginPath();
            g.arc(x + i * 12, y, 6, 0, Math.PI * 2);
            g.fillStyle = c.s2;
            g.fill();
          }
        },
        text: 'sugars drawn as skeletons', sub: 'only the carbons and their tags',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 17, y - 13, 34, 26, 10);
          g.fillStyle = c.s5;
          g.fill();
          rr(g, x - 4, y - 4, 22, 8, 4);
          g.fillStyle = darken(c.s5, 0.45);
          g.fill();
        },
        text: 'the enzyme is drawn small', sub: 'really 8 large + 8 small chains',
      },
    ];
  }

  /** Each beat opens on the world its own paragraph talks about. */
  enter(stage) {
    this._guest = 'co2';
    this.mode = 'in';
    if (stage === S_NOENZ) {
      this._fix = new FixPocket({ enzyme: false, guest: 'co2' });
      this.mode = 'out';
    } else if (stage === S_SPLIT) {
      this._fix = new FixPocket().set({ six: true });
    } else {
      this._fix = new FixPocket({ enzyme: true, guest: 'co2' });
    }
    this._doneAge = -1;
    this._won = this._fix.trips;
    this.requestUiUpdate?.();
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'in' || id === 'out') return this.stage < S_NOENZ;
    if (id === 'gas') return this.stage < S_O2;
    if (id === 'attach') return this.stage < S_ATTACH || !this._fix.canAttach;
    if (id === 'watch') return !this._fix.canSplit;
    return true;
  }
  isControlDisabled() { return this._fix.busy; }
  getControlValue(id) { return id === 'gas' ? this._guest : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'in' || id === 'out') {
      this.mode = id;
      this._fix.enzyme = id === 'in';
      this._fix.reset();
    } else if (id === 'gas') {
      this._guest = value;
      this._fix.guest = value;
      this._fix.reset();
    } else if (id === 'attach') this._fix.attach();
    else if (id === 'watch') this._fix.splitNow();
    this._doneAge = -1;
    this.requestUiUpdate?.();
  }

  /** A tap on the mouth re-attaches, so the step works with a finger as well. */
  pointerUp(p) {
    if (this.stage < S_ATTACH || this._fix.busy || !this._fix.canAttach) return;
    if (Math.abs(p.x - FIX.guest.x) > 100 || Math.abs(p.y - FIX.guest.y) > 90) return;
    this._fix.attach();
    this._doneAge = -1;
  }

  // -- frame -------------------------------------------------------------------

  update(d) {
    const m = this._fix;
    const ended = m.step(d);
    if (ended === 'drop' && this._won < m.trips) {
      this._won = m.trips;
      this._doneAge = this.age;
      this.celebrate(FIX.face.x, FIX.plank.y - 50, 30);
    }
    if ((ended === 'pass' || ended === 'kick') && this._doneAge < 0) this._doneAge = this.age;
    if (ended) this.requestUiUpdate?.();
  }

  busy() { return this._fix.busy; }

  // -- draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    const m = this._fix;
    const st = this.stage;
    drawPocketWorld(ctx, c, t, m, {
      faceMood: this._sad() ? 'sad' : (m.pieces ? 'happy' : 'ok'),
      mood: m.ph === 'sit' ? 'strain' : (m.ph === 'bind' ? 'work' : 'ok'),
      hump: st === S_NOENZ ? (m.enzyme ? 1 : 0) : null,
    });
    if (st === S_LENS) return;
    this._names(ctx, c);
    this._chips(ctx, c, t);
    this._strip(ctx, c);
  }

  /** True once the leaf has been left waiting with nothing to show for it. */
  _sad() {
    const m = this._fix;
    if (!m.done) return false;
    return m.form === FORMS.nothing || m.form === FORMS.oxygen;
  }

  /** The chips that name the parts, held to one per rail so nothing crowds. */
  _names(ctx, c) {
    const m = this._fix;
    if (m.enzyme) {
      const b = pill(ctx, c, 'RuBisCO', 24, 120, { bg: c.s5, size: 14, align: 'left' });
      leader(ctx, b.x1 + 6, 126, 196, 158, c.labelMuted, 0.8);
    } else {
      const b = pill(ctx, c, 'RuBisCO: OUT', 24, 120, { bg: c.bad, size: 14, align: 'left' });
      leader(ctx, b.x1 + 6, 126, 288, 190, c.labelMuted, 0.8);
    }
    const g = m.guest === 'o2' ? 'oxygen' : 'from the air';
    const b = pill(ctx, c, g, 656, 120, { bg: m.guest === 'o2' ? c.glass : c.labelMuted, size: 14, align: 'right' });
    leader(ctx, b.x0 - 6, 130, 624, 180, c.labelMuted, 0.8);
    if (!m.pieces && m.c === 5) {
      const a = pill(ctx, c, 'acceptor', 656, 246, { bg: c.s3, size: 14, align: 'right' });
      leader(ctx, a.x0 - 6, 244, 410, 212, c.labelMuted, 0.8);
    }
  }

  /** The one chip that says what the pocket is doing, and the one that asks. */
  _chips(ctx, c, t) {
    const m = this._fix;
    const state = this._state(c);
    const pop = state.pop ? popAt(this.age, 0.3) : null;
    pill(ctx, c, state.text, 24, TOP, {
      bg: state.col, size: 15, align: 'left',
      ...(pop || { scale: 1 + 0.05 * Math.sin(t * 5) }),
    });
    const hint = this._hint(c);
    if (hint) {
      pill(ctx, c, hint.text, W / 2, TOP, {
        bg: hint.col, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...(hint.pop || {}),
      });
    }
    if (this.stage === S_NOENZ) {
      const q = popAt(this.age, 0.5);
      if (q) {
        pill(ctx, c, m.enzyme ? 'hump: lowered' : 'hump: too high',
          FIX.hump.x + FIX.hump.w / 2, FIX.hump.y - 26,
          { bg: m.enzyme ? c.good : c.bad, size: 14, ...q });
      }
    }
    if (m.pieces) pill(ctx, c, 'two 3C pieces', FIX.face.x, 404, { bg: c.good, size: 14 });
    else pill(ctx, c, 'where products land', FIX.face.x, 404, { bg: c.labelMuted, size: 14 });
  }

  _state(c) {
    const m = this._fix;
    if (m.ph === 'pass') return { text: `waited: ${Math.min(WAIT_S, Math.floor(m.waited))} s`, col: c.warning };
    if (m.guest === 'o2' && (m.ph === 'sit' || m.ph === 'kick')) return { text: 'it will not bond', col: c.warning };
    if (m.pieces) return { text: 'two pieces out', col: c.good, pop: true };
    if (m.form === FORMS.six) return { text: 'six carbons', col: c.warning, pop: true };
    if (m.done) return { text: m.form === FORMS.oxygen ? 'no bond' : 'nothing formed', col: c.bad, pop: true };
    if (m.ph === 'bind' || m.ph === 'split' || m.ph === 'drop') return { text: 'binding', col: c.accent };
    if (!m.enzyme) return { text: 'no pocket', col: c.bad };
    return { text: 'five in the pocket', col: c.s3 };
  }

  _hint(c) {
    const m = this._fix;
    if (m.ph === 'pass') return this._doneAge < 0 ? { text: 'nothing is happening', col: c.warning } : null;
    if (m.guest === 'o2' && (m.ph === 'sit' || m.ph === 'kick')) return { text: 'it fits, and that is the problem', col: c.warning };
    if (m.busy) return null;
    if (m.canSplit) return { text: 'watch it split', col: c.accent };
    if (m.pieces) return this._pop(0.2, '5 + 1 = 6, then 3 + 3', c.good);
    if (m.form === FORMS.six) return { text: 'count the carbons', col: c.accent };
    if (m.form === FORMS.oxygen && m.done) return this._pop(0.2, '1 ATP spent to clear it', c.bad);
    if (m.done) return this._pop(0.2, '0 carbons in', c.bad);
    return { text: 'press Attach it', col: c.accent };
  }

  /** A chip that pops in a fifth of a second after the result landed. */
  _pop(at, text, col) {
    if (this._doneAge < 0) return null;
    const p = popAt(this.age - this._doneAge, at);
    return p ? { text, col, pop: p } : null;
  }

  _strip(ctx, c) {
    const m = this._fix;
    drawStrip(ctx, c, [
      { label: 'carbons', value: m.c, col: m.c === 6 ? c.warning : c.label },
      { label: 'pieces', value: m.pieces, col: m.pieces ? c.good : c.label },
      { label: 'forms', value: m.form, col: m.pieces ? c.good : (m.done ? c.bad : c.label) },
    ]);
  }
}
