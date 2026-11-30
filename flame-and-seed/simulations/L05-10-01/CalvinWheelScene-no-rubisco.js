/**
 * CalvinWheelScene-no-rubisco - blk-l05-10-01-s05 (what-if). Kabir's leaf with
 * RuBisCO taken out: the sun is up, the acceptor and the carbon dioxide are both
 * there, the ATP and NADPH the light reactions filled are sitting full, and
 * nothing happens. Predict first, then give it time, then turn the dial back on
 * to see the one pocket the whole living world runs through.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the leaf in full sun with no pocket in it, Kabir asking, and the
 *             question he is asking. Every control is hidden, so the learner
 *             commits before the dial appears.
 *   1 run   - the "RuBisCO: IN / OUT" dial and Give it time. OUT: the carbon
 *             dioxide drifts past, 0 carbons get in, the hump stands too high,
 *             and ATP and NADPH sit full and unused while the leaf goes sad.
 *             IN: the same pocket, and 5 + 1 = 6 comes apart into two 3C pieces.
 *             Each result is marked against what a real leaf does.
 *   2 nails - the result stays on screen under two takeaways: every carbon in
 *             every living thing came through this one pocket, and without it
 *             there is no food at all. The dial stays live.
 *
 * Canvas: the gas drifting past, the pieces falling and the leaf's face
 * changing are all motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, drawClockIcon, mix, darken, rr } from '../shared/StoryKit.js';
import {
  FixPocket, drawPocketWorld, drawStrip, drawBentChain, FIX, WAIT_S, FORMS,
} from './CalvinFixKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const TOP = 30;
const HUMP_BOX = { x: 36, y: 236, w: 156, h: 92 };

export class CalvinWheelSceneNoRubisco extends StoryScene {
  static CONTINUOUS = false;      // the wait is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s leaf with RuBisCO taken out. Carbon dioxide and the five-carbon acceptor are both present and ' +
    'the sun is up, so predict whether carbon enters the sugar. Turn the dial: with RuBisCO out, the carbon ' +
    'dioxide drifts straight past the acceptor for as long as you wait, the energy hump is too high to cross ' +
    'without a pocket to lower it, the ATP and NADPH sit full and unused, and the leaf makes no sugar. With ' +
    'RuBisCO in, the same pocket takes the carbon dioxide, five plus one makes six, and the six splits into ' +
    'two three-carbon pieces. Nearly every carbon in every living thing entered through this one pocket, and remove ' +
    'it and there is no food for anything that eats what leaves make.';

  static CONTROLS = [
    { type: 'button', id: 'out', label: 'RuBisCO: OUT', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'in', label: 'RuBisCO: IN', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'wait', label: 'Give it time' },
  ];

  constructor(container, config) {
    super(container, config);
    this._fix = new FixPocket({ enzyme: false, guest: 'co2' });
    this.mode = 'out';
    this._given = false;
    this._doneAge = -1;
    this._won = 0;
  }

  lensRows() { return []; }

  enter(stage) {
    if (stage !== S_NAILS || this._fix.trips === 0) {
      this._fix = new FixPocket({ enzyme: this.mode === 'in', guest: 'co2' });
      this._given = false;
      this._doneAge = -1;
    }
    this._won = this._fix.trips;
    this.requestUiUpdate?.();
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'out' || id === 'in') return this.stage === S_SETUP;
    if (id === 'wait') return this.stage === S_SETUP || this._given || !this._fix.canAttach;
    return true;
  }
  isControlDisabled() { return this._fix.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'in' || id === 'out') {
      this.mode = id;
      this._fix.enzyme = id === 'in';
      this._fix.reset();
      this._given = false;
    } else if (id === 'wait') {
      // with the pocket in, one press runs the whole step; with it out, one press
      // is the long wait for nothing that the slide asks for.
      this._given = true;
      if (this._fix.enzyme) this._fix.attach();
      else this._fix.attach();
    }
    this._doneAge = -1;
    this.requestUiUpdate?.();
  }

  // -- frame -------------------------------------------------------------------

  update(d) {
    const m = this._fix;
    // the pocket in: keep going until the step has finished on its own
    if (this._given && m.enzyme && !m.busy && !m.done) {
      if (m.canSplit) m.splitNow();
      else if (m.canAttach) m.attach();
    }
    const ended = m.step(d);
    if (ended === 'drop' && this._won < m.trips) {
      this._won = m.trips;
      this._doneAge = this.age;
      this.celebrate(FIX.face.x, FIX.plank.y - 50, 28);
    }
    if ((ended === 'pass' || ended === 'kick') && this._doneAge < 0) this._doneAge = this.age;
    if (ended) this.requestUiUpdate?.();
  }

  busy() { return this._fix.busy; }

  // -- draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    const m = this._fix;
    const st = this.stage;
    const sad = m.done && !m.pieces;
    drawPocketWorld(ctx, c, t, m, {
      sun: true,
      supplies: st !== S_SETUP,
      faceMood: sad ? 'sad' : (m.pieces ? 'happy' : 'ok'),
      hump: st === S_SETUP ? null : 0,
      humpBox: HUMP_BOX,
      mood: m.ph === 'bind' ? 'work' : 'ok',
    });
    if (st === S_SETUP) this._setup(ctx, c, t);
    else {
      this._names(ctx, c);
      this._supplies(ctx, c);
      this._rail(ctx, c, t);
      this._strip(ctx, c);
    }
  }

  /** Beat 0: Kabir with the leaf, the question, and nothing to press. */
  _setup(ctx, c, t) {
    drawKabir(ctx, c, 150, 404, 0.5, 'think', t);
    const a = pill(ctx, c, 'from the air', 24, 120, { bg: c.labelMuted, size: 14, align: 'left' });
    leader(ctx, a.x1 + 6, 126, 612, 178, c.labelMuted, 0.8);
    const s = pill(ctx, c, 'the sun is up', 656, 118, { bg: c.warning, size: 14, align: 'right' });
    leader(ctx, s.x0 - 6, 108, 420, 46, c.labelMuted, 0.8);
    const b = pill(ctx, c, 'no pocket in this leaf', 656, 246, { bg: c.bad, size: 14, align: 'right' });
    leader(ctx, b.x0 - 6, 244, 434, 202, c.labelMuted, 0.8);
    const p2 = pill(ctx, c, 'the acceptor', 24, 300, { bg: c.s3, size: 14, align: 'left' });
    leader(ctx, p2.x1 + 6, 300, 298, 196, c.labelMuted, 0.8);
    const p = popAt(this.age, 0.4);
    if (p) pill(ctx, c, 'predict: does carbon enter the sugar?', W / 2, TOP, { bg: c.warning, size: 15, ...p });
    pill(ctx, c, 'nothing runs until you turn the dial', W / 2, 470, { bg: c.labelMuted, size: 14 });
  }

  /** The chips that name the parts and the two spends the light reactions filled. */
  _names(ctx, c) {
    if (this._fix.enzyme) {
      const b = pill(ctx, c, 'RuBisCO', 24, 120, { bg: c.s5, size: 14, align: 'left' });
      leader(ctx, b.x1 + 6, 126, 200, 156, c.labelMuted, 0.8);
    } else {
      const b = pill(ctx, c, 'RuBisCO: OUT', 24, 120, { bg: c.bad, size: 14, align: 'left' });
      leader(ctx, b.x1 + 6, 126, 288, 190, c.labelMuted, 0.8);
    }
    if (this._fix.c === 5) {
      const a = pill(ctx, c, 'acceptor', 656, 246, { bg: c.s3, size: 14, align: 'right' });
      leader(ctx, a.x0 - 6, 244, 410, 212, c.labelMuted, 0.8);
    }
    const g = pill(ctx, c, 'from the air', 656, 120, { bg: c.labelMuted, size: 14, align: 'right' });
    leader(ctx, g.x0 - 6, 130, 618, 180, c.labelMuted, 0.8);
  }

  _supplies(ctx, c) {
    const m = this._fix;
    const unused = m.done && !m.pieces;
    pill(ctx, c, unused ? 'ATP: unused' : 'ATP', 24, 404, { bg: unused ? c.bad : c.s1, size: 14, align: 'left' });
    pill(ctx, c, unused ? 'NADPH: unused' : 'NADPH', 656, 404, { bg: unused ? c.bad : c.s4, size: 14, align: 'right' });
  }

  _rail(ctx, c, t) {
    const m = this._fix;
    const state = this._state(c);
    pill(ctx, c, state.text, 24, TOP, {
      bg: state.col, size: 15, align: 'left',
      ...(state.pop ? popAt(this.age, 0.3) : { scale: 1 + 0.05 * Math.sin(t * 5) }),
    });
    const hint = this._hint(c, t);
    if (hint) pill(ctx, c, hint.text, W / 2, TOP, { bg: hint.col, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...(hint.pop || {}) });
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, m.enzyme ? 'hump: lowered' : 'hump: too high', HUMP_BOX.x + HUMP_BOX.w / 2, HUMP_BOX.y - 22, {
      bg: m.enzyme ? c.good : c.bad, size: 14, ...q,
    });
    // the shelf rail carries the second takeaway on the nails beat, and the
    // result of the run on the other two
    if (this.stage === S_NAILS) {
      // the chip has to agree with the pocket that is actually on screen: a
      // pocket alone is not yet carbon, so the turned-in-but-unrun case says so
      const b = popAt(this.age, 0.9);
      if (b) {
        const [txt, col] = m.pieces ? ['a pocket, and carbon', c.good]
          : m.enzyme ? ['the pocket is back', c.labelMuted]
            : ['no pocket, no food', c.bad];
        pill(ctx, c, txt, FIX.face.x, 404, { bg: col, size: 15, ...b });
      }
    } else if (m.pieces) pill(ctx, c, 'two 3C pieces', FIX.face.x, 404, { bg: c.good, size: 14 });
    else pill(ctx, c, 'no sugar', FIX.face.x, 404, { bg: c.labelMuted, size: 14 });
  }

  _state(c) {
    const m = this._fix;
    if (this.stage === S_NAILS && m.pieces) return { text: '1 carbon in', col: c.good, pop: true };
    if (this.stage === S_NAILS) return { text: '0 carbons in', col: c.bad, pop: true };
    if (m.ph === 'pass') return { text: `waited: ${Math.min(WAIT_S, Math.floor(m.waited))} s`, col: c.warning };
    if (m.pieces) return { text: 'two pieces out', col: c.good, pop: true };
    if (m.done) return { text: '0 carbons in', col: c.bad, pop: true };
    if (m.ph === 'bind' || m.ph === 'split' || m.ph === 'drop') return { text: '5 + 1 = 6', col: c.warning };
    return { text: m.enzyme ? 'the pocket is back' : 'no pocket', col: m.enzyme ? c.s5 : c.bad };
  }

  _hint(c, t) {
    const m = this._fix;
    if (this.stage === S_NAILS) {
      const a = popAt(this.age, 0.3);
      return a ? { text: 'every carbon came through here', col: c.s5, pop: a } : null;
    }
    if (m.ph === 'pass') return this._doneAge < 0 ? { text: 'nothing is happening', col: c.warning } : null;
    if (m.busy) return null;
    if (m.pieces) {
      const p = this._doneAge >= 0 ? popAt(this.age - this._doneAge, 0.2) : null;
      return p ? { text: 'a real leaf: always this', col: c.good, pop: p } : null;
    }
    if (m.done) {
      const p = this._doneAge >= 0 ? popAt(this.age - this._doneAge, 0.2) : null;
      return p ? { text: 'a real leaf never does this', col: c.bad, pop: p } : null;
    }
    if (!this._given) return { text: 'turn the dial, then give it time', col: c.accent };
    return { text: 'give it time', col: c.accent };
  }

  _strip(ctx, c) {
    const m = this._fix;
    // the pieces on the plank are 3-phosphoglycerate, not sugar: the sugar is
    // only made after ATP and NADPH have been spent on them, which is a lesson away
    drawStrip(ctx, c, [
      { label: 'carbons in', value: m.entered, col: m.entered ? c.good : c.bad },
      { label: '3C pieces', value: m.pieces, col: m.pieces ? c.good : c.bad },
      { label: 'the sugar', value: m.pieces ? 'not yet' : 'none', col: m.pieces ? c.warning : c.bad },
    ]);
  }
}
