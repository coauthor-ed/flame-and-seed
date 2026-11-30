/**
 * WhoIsTheThiefSceneLabelled - blk-l03-03-04-s03 (explain). The chemist's polite
 * words: an oxidant takes electrons, a reductant gives them, the metal ladder is
 * a list of reductants in order of generosity, every redox has one of each, and
 * the cut apple finally gets its explanation.
 *
 * Beats (splitSteps() counts 5, the slide's five paragraphs):
 *   0 Oxidant  - oxygen, chlorine and copper ions take electrons; the strongest
 *                sit high on the right of the pull table; the air is full of oxygen.
 *   1 Reductant- sodium, iron, zinc, hydrogen and fuel carbon give them; the
 *                strongest sit bottom left.
 *   2 Ladder   - magnesium, zinc, iron, copper, in order of generosity, and a
 *                metal higher up giving to the ions of any metal lower down.
 *   3 Both     - one thief and one giver, and their scores before and after.
 *   4 Apple    - the cut face, and vitamin C giving its electrons to the oxygen
 *                first.
 *
 * Canvas: electrons really travel between the atom characters, the ladder's top
 * rung displaces copper out of solution, and the cut face keeps browning.
 * Labels are chips only; the why stays in the slide markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { mix, alpha, pill, popAt, drawWall } from '../shared/StoryKit.js';
import { drawMiniTable } from '../shared/TugKit.js';
import {
  PAIR_IDS, pairById, LADDER, drawLadder, drawThief, drawGiver, elName, elPull,
  scoreText, drawVignette, ApplePanel, drawAppleStage,
} from './ThiefKit.js';

const S_OXIDANT = 0, S_REDUCTANT = 1, S_LADDER = 2, S_BOTH = 3, S_APPLE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_OXIDANT, dwellMs: null }],
  [{ idx: S_REDUCTANT, dwellMs: null }],
  [{ idx: S_LADDER, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
  [{ idx: S_APPLE, dwellMs: null }],
];

const TUG_S = 2.2;
const DISPLACE = { vig: 'displace' };
/** The oxidants the first paragraph names, and one line of context each. */
const THIEVES = [
  { sym: 'O', note: 'the air is full of it' },
  { sym: 'Cl', note: 'pale green gas' },
  { sym: 'Cu', note: 'blue solution' },
];
/** The reductants the second paragraph names, in the slide's order. */
const GIVERS = ['Na', 'Fe', 'Zn', 'H', 'C'];
const TABLE = { x: 26, y: 96, s: 38 };
const OX = [370, 480, 590];
const GY = 190;
const GXY = [[370, 168], [480, 168], [590, 168], [425, 306], [535, 306]];
const LIFT = { x: 26, y: 88, w: 252 };

export class WhoIsTheThiefSceneLabelled extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The thing that takes electrons is an oxidant: oxygen, chlorine and copper ions, the strongest sitting high ' +
    'on the right of the pull table. The thing that gives electrons is a reductant: sodium, iron, zinc, hydrogen and the ' +
    'carbon in fuels, strongest bottom left. The metal ladder is now a list of reductants in order of generosity: ' +
    'magnesium, zinc, iron, copper. A metal higher up gives its electrons to the ions of any metal lower down. ' +
    'Every redox has one oxidant and one reductant. In a cut apple, vitamin C in nimbu is the better reductant, so ' +
    'it gives its electrons to the oxygen first and the face stays pale.';

  static CONTROLS = [
    { type: 'select', id: 'pair', label: 'Pair:', options: [
      { value: 'O_Na', label: 'oxygen / sodium' },
      { value: 'Cl_H', label: 'chlorine / hydrogen' },
      { value: 'Cu_Fe', label: 'copper / iron' },
      { value: 'O_C', label: 'oxygen / fuel carbon' },
    ] },
    { type: 'button', id: 'tug', label: 'Run the tug' },
    { type: 'button', id: 'cut', label: 'Cut again' },
    { type: 'button', id: 'nimbu', label: 'Squeeze nimbu' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pairId = PAIR_IDS[0];
    this._apple = new ApplePanel();
  }

  enter(stage) {
    this._pairId = PAIR_IDS[0];
    this._tugT = TUG_S;
    this._armNote = -9;
    if (stage === S_APPLE) this._apple.reset();
  }

  get pair() { return pairById(this._pairId); }

  // -- Controls --------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'cut' || id === 'nimbu') return this.stage !== S_APPLE;
    return this.stage === S_APPLE;
  }

  isControlDisabled(id) { return id === 'nimbu' && this._apple.nimbu; }

  getControlValue(id) { return id === 'pair' ? this._pairId : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pair') { this._pairId = value; this._tugT = 0; }
    else if (id === 'tug') this._tugT = 0;
    else if (id === 'cut') this._apple.cut();
    else if (id === 'nimbu') this._apple.squeeze();
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------------

  update(d) {
    this._tugT = Math.min(TUG_S, this._tugT + d);
    if (this.stage !== S_APPLE) return;
    this._apple.step(d);
    if (this._apple.discovered && this._armNote < 0) {
      this._armNote = this.clock;
      this.celebrate(452, 190);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._tugT < TUG_S || (this.stage === S_APPLE && this._apple.busy); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    if (st === S_OXIDANT) this._oxidants(ctx, c, t);
    else if (st === S_REDUCTANT) this._reductants(ctx, c, t);
    else if (st === S_LADDER) this._ladder(ctx, c, t);
    else if (st === S_BOTH) this._both(ctx, c, t);
    else drawAppleStage(ctx, c, this._apple, t, {
      top: 'the apple, cut', topRight: '1 s here is 1 min',
      foot: this._armNote > 0 ? 'nimbu: still pale' : 'let it brown first, then squeeze and cut again',
      footBg: this._armNote > 0 ? c.good : c.accent,
      footPop: this._armNote > 0 ? popAt(this.clock - this._armNote, 0) : null,
    });
  }

  // -- 0. oxidants -------------------------------------------------------------------------

  _oxidants(ctx, c, t) {
    const p = this.pair;
    pill(ctx, c, 'an oxidant takes electrons', 340, 34, { bg: c.bad, size: 15 });
    pill(ctx, c, 'the table of pulls', TABLE.x + 126, 76, { bg: c.labelMuted, size: 14 });
    drawMiniTable(ctx, c, TABLE.x, TABLE.y, { s: TABLE.s, heat: true, sel: ['F', 'O', 'Cl'] });
    pill(ctx, c, 'strongest pull: high on the right', TABLE.x + 126, 292, { bg: c.s5, size: 14 });
    const u = this._ease();
    THIEVES.forEach((th, i) => {
      const on = th.sym === p.taker;
      if (on) {
        ctx.beginPath();
        ctx.arc(OX[i], 172, 40, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.bad, 0.55 + 0.25 * Math.sin(t * 5));
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawThief(ctx, c, th.sym, OX[i], 172, 26, t, { taken: on ? u : 0 });
      pill(ctx, c, `pull ${elPull(th.sym).toFixed(1)}`, OX[i], 246, {
        bg: on ? c.bad : c.raised, ink: on ? c.bgDeep : c.label, size: 14,
      });
    });
    const note = THIEVES.find((th) => th.sym === p.taker)?.note ?? 'the air is full of it';
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, note, 480, 300, { bg: c.accent, size: 15, ...q });
    pill(ctx, c, 'takes electrons', 200, 456, { bg: c.bad, size: 15 });
    pill(ctx, c, 'one thief, one giver', 496, 456, { bg: c.s5, size: 15 });
  }

  // -- 1. reductants -----------------------------------------------------------------------

  _reductants(ctx, c, t) {
    const p = this.pair;
    pill(ctx, c, 'a reductant gives electrons', 340, 34, { bg: c.good, size: 15 });
    pill(ctx, c, 'the table of pulls', TABLE.x + 126, 76, { bg: c.labelMuted, size: 14 });
    drawMiniTable(ctx, c, TABLE.x, TABLE.y, { s: TABLE.s, heat: true, sel: ['Li', 'Na', 'K', 'Ca'] });
    pill(ctx, c, 'strongest: bottom left', TABLE.x + 126, 292, { bg: c.s3, size: 14 });
    const u = this._ease();
    GIVERS.forEach((sym, i) => {
      const on = sym === p.giver;
      const [x, y] = GXY[i];
      if (on) {
        ctx.beginPath();
        ctx.arc(x, y - 8, 36, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.good, 0.55 + 0.25 * Math.sin(t * 5));
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawGiver(ctx, c, sym, x, y, 22, t, { given: on ? u : 0 });
    });
    pill(ctx, c, 'gives electrons', 200, 456, { bg: c.good, size: 15 });
    pill(ctx, c, 'the air is full of the thief', 496, 456, { bg: c.s1, size: 15 });
  }

  // -- 2. the ladder -----------------------------------------------------------------------

  _ladder(ctx, c, t) {
    const p = this.pair;
    pill(ctx, c, 'the ladder is a list of reductants', 340, 34, { bg: c.s5, size: 15 });
    const hot = LADDER.findIndex((r) => r.sym === p.giver);
    drawLadder(ctx, c, 26, 88, 252, t, { hot: 0 });
    pill(ctx, c, LADDER[0].label, 152, 300, { bg: c.accent, size: 14 });
    if (hot > 0) pill(ctx, c, LADDER[hot].label, 152, 330, { bg: c.good, size: 14 });
    else if (hot < 0) pill(ctx, c, 'off this ladder', 152, 330, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'top: most generous', 152, 424, { bg: c.s3, size: 14 });
    pill(ctx, c, 'bottom: least', 152, 454, { bg: c.labelMuted, size: 14 });

    drawVignette(ctx, c, DISPLACE, 500, 196, 1.05, this._tugT >= TUG_S, t);
    const u = this._ease();
    for (let i = 0; i < 5; i++) {
      const k = (u + i / 5) % 1;
      ctx.beginPath();
      ctx.arc(478 + k * 66, 208 + Math.sin(i * 1.6) * 16, 5, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
    pill(ctx, c, 'magnesium gives', 500, 296, { bg: c.s3, size: 15 });
    pill(ctx, c, 'copper ions take', 500, 328, { bg: c.s1, size: 15 });
    pill(ctx, c, 'Mg: 0 \u2192 +2', 500, 384, { bg: c.s6, size: 15 });
    pill(ctx, c, 'Cu: +2 \u2192 0', 500, 418, { bg: c.s1, size: 15 });
    pill(ctx, c, 'displacement', 340, 462, { bg: c.s5, size: 15 });
    pill(ctx, c, 'a metal higher up gives to any metal lower down', 340, 500, {
      bg: c.raised, ink: c.label, size: 15,
    });
  }

  // -- 3. one of each ----------------------------------------------------------------------

  _both(ctx, c, t) {
    const p = this.pair;
    pill(ctx, c, 'a reductant gives them', 190, 76, { bg: c.good, size: 15 });
    pill(ctx, c, 'an oxidant takes them', 500, 76, { bg: c.bad, size: 15 });
    const u = this._ease();
    drawGiver(ctx, c, p.giver, 190, 190, 32, t, { given: u });
    drawThief(ctx, c, p.taker, 500, 190, 32, t, { taken: u });
    // the electron in flight, on a rope of its own
    const ex = 236 + u * 222;
    ctx.beginPath();
    ctx.arc(ex, 190, 9, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(258, 190);
    ctx.quadraticCurveTo(348, 158, 436, 190);
    ctx.strokeStyle = mix(c.wood, c.bgDeep, 0.25);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    const g0 = pill(ctx, c, `${elName(p.giver)}: ${scoreText(p.g0)}`, 190, 300, { bg: c.raised, ink: c.label, size: 15 });
    pill(ctx, c, scoreText(p.g1), 190 + g0.w / 2 + 12, 300, { bg: c.s6, size: 15 });
    const t0 = pill(ctx, c, `${elName(p.taker)}: ${scoreText(p.t0)}`, 500, 300, { bg: c.raised, ink: c.label, size: 15 });
    pill(ctx, c, scoreText(p.t1), 500 - t0.w / 2 - 12, 300, { bg: c.s1, size: 15 });

    pill(ctx, c, 'every redox has one of each', 340, 424, { bg: c.s5, size: 15 });
    const done = this._tugT >= TUG_S;
    const foot = done ? 'the Tug-of-War says which is which' : 'run the tug';
    pill(ctx, c, foot, 340, 474, { bg: done ? c.accent : c.labelMuted, size: 15, ...(done ? {} : { scale: 1 + 0.04 * Math.sin(t * 5) }) });
  }

  /** 0 .. 1 over the first 1.3 s of a tug. */
  _ease() {
    const u = Math.max(0, Math.min(1, this._tugT / 1.3));
    return u * u * (3 - 2 * u);
  }
}
