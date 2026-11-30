/**
 * AtomAccountantScene-worked - blk-l03-01-02-s03 (explain). Replays the water
 * equation the learner just balanced, one paragraph at a time: the counts on
 * both pans, the written equation with its two kinds of number, what an
 * unbalanced one claims, methane burning, the verdict, and the recipe the
 * equation hands you.
 *
 * Beats (splitSteps() counts 6):
 *   0 Counted    - 2 H2 and 1 O2 on the left, 2 H2O on the right. Four
 *                  hydrogens each side, two oxygens each side, the beam level.
 *   1 Written    - the same equation written out; the numbers in front are how
 *                  many, the numbers inside say what the molecule is, and those
 *                  never change.
 *   2 Unbalanced - H2 + O2 gives H2O beside the balanced one: the oxygen counts
 *                  disagree, so one oxygen is claimed out of nowhere.
 *   3 Methane    - CH4 + 2 O2 gives CO2 + 2 H2O, one carbon, four hydrogens
 *                  and four oxygens each side.
 *   4 Verdict    - the same count board, stamped: every element the same on both
 *                  sides, count in equals count out.
 *   5 Recipe     - the ratio the equation fixes: two H2 for every O2.
 *
 * Canvas: the beam eases, tiles arrive one by one, bars grow to their counts.
 * Labels are chips only; the sentence is in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, popAt, outBack, mix, darken, rr, leader } from '../shared/StoryKit.js';
import {
  EQ, RIG, panXOf, elementsOf, countsOf, mismatch, tiltFor, panTopAt,
  drawRig, drawPlate, drawTile, layoutPan,
  drawBars, drawEquation, eqWidth, drawBall, markTick, markCross, markStrike,
} from './AccountantKit.js';

const S_COUNT = 0, S_WRITTEN = 1, S_UNBAL = 2, S_METHANE = 3, S_VERDICT = 4, S_RECIPE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_COUNT, dwellMs: null }],
  [{ idx: S_WRITTEN, dwellMs: null }],
  [{ idx: S_UNBAL, dwellMs: null }],
  [{ idx: S_METHANE, dwellMs: null }],
  [{ idx: S_VERDICT, dwellMs: null }],
  [{ idx: S_RECIPE, dwellMs: null }],
];

const CARD = { x: 40, y: 250, w: 600, h: 240, hRecipe: 246 };
const PIVOT_Y = 100;
const ARRIVE = 0.09;
/** The last beat-local animation ends well before this; past it, stop counting. */
const SINCE_CAP = 3.0;

/** What each beat shows on the pans. */
const BEAT_SPEC = {
  [S_COUNT]: { id: 'water', l: { H2: 2, O2: 1 }, r: { H2O: 2 } },
  [S_WRITTEN]: { id: 'water', l: { H2: 2, O2: 1 }, r: { H2O: 2 } },
  [S_UNBAL]: { id: 'water', l: { H2: 1, O2: 1 }, r: { H2O: 1 } },
  [S_METHANE]: { id: 'methane', l: { CH4: 1, O2: 2 }, r: { CO2: 1, H2O: 2 } },
  [S_VERDICT]: { id: 'water', l: { H2: 2, O2: 1 }, r: { H2O: 2 } },
  [S_RECIPE]: { id: 'water', l: { H2: 2, O2: 1 }, r: { H2O: 2 } },
};

export class AtomAccountantSceneWorked extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The water equation replayed step by step. Two hydrogen molecules and one oxygen molecule give two water ' +
    'molecules: four hydrogens and two oxygens on each side, so the beam levels. Written out, the numbers in ' +
    'front say how many molecules and the numbers inside say what each molecule is, and the inside ones can never ' +
    'change. Hydrogen plus oxygen written as giving water is unbalanced, because it claims an oxygen appeared. ' +
    'Methane burning balances the same way, with one carbon, four hydrogens and four oxygens on each side. An ' +
    'equation is balanced when every element has the same count on both sides, because atoms are never made or ' +
    'lost, and the equation then fixes the recipe: two hydrogen molecules for every oxygen molecule.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Play it again' },
    {
      type: 'select', id: 'recipe', label: 'Recipe for:',
      options: [
        { value: 'water', label: 'water' }, { value: 'carbon', label: 'carbon' },
        { value: 'methane', label: 'methane' }, { value: 'fizz', label: 'fizz' },
        { value: 'rust', label: 'rust' }, { value: 'current', label: 'current' },
      ],
    },
  ];

  constructor(container, config) {
    super(container, config);
    this._recipeId = 'water';
    this._since = 0;
    this._tilt = 0;
  }

  // -- Model ---------------------------------------------------------------------------

  get _spec() {
    if (this.stage === S_RECIPE && EQ[this._recipeId]) {
      const eq = EQ[this._recipeId];
      return { id: this._recipeId, l: eq.recipe.L, r: eq.recipe.R };
    }
    return BEAT_SPEC[this.stage] ?? BEAT_SPEC[S_COUNT];
  }
  get _eq() { return EQ[this._spec.id]; }
  get _els() { return elementsOf(this._eq); }
  get _order() { return { L: this._eq.left, R: this._eq.right }; }
  get _lc() { return countsOf(this._spec.l); }
  get _rc() { return countsOf(this._spec.r); }
  get _bal() { return mismatch(this._lc, this._rc, this._els) === 0; }
  /** Seconds since this beat (or since the learner pressed Play it again). */
  get _tt() { return this._since; }

  enter() {
    this._since = 0;
    this._tilt = 0;
  }

  // -- Controls ------------------------------------------------------------------------

  isControlHidden(id) { return id === 'recipe' && this.stage !== S_RECIPE; }
  getControlValue(id) { return id === 'recipe' ? this._recipeId : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'recipe' && EQ[value]) this._recipeId = value;
    this._since = 0;
    this._tilt = 0;
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------------

  update(d) {
    // Capped, not a raw running clock: every animation this scene runs is
    // finished by SINCE_CAP, and a value that keeps counting after that would
    // make two visits to the same beat compare different.
    this._since = Math.min(SINCE_CAP, this._since + d);
    const want = tiltFor(this._spec.l, this._spec.r, this._els);
    this._tilt += (want - this._tilt) * Math.min(1, d * 4.5);
    if (Math.abs(want - this._tilt) < 0.0004) this._tilt = want;
  }

  busy() { return this._tt < 1.0 || Math.abs(this._tiltTarget() - this._tilt) > 0.0004; }
  _tiltTarget() { return tiltFor(this._spec.l, this._spec.r, this._els); }

  // -- Draw ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    const spec = this._spec;
    const eq = this._eq;
    const lc = this._lc;
    const rc = this._rc;
    const tt = this._tt;
    const stage = this.stage;

    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 506);

    // -- the written equation at the top, with its two kinds of number on beat 1 ------
    const w = eqWidth(ctx, c, spec.l, spec.r, this._order, 24);
    if (stage === S_WRITTEN) {
      pill(ctx, c, 'how many', 344 - w / 2 - 16, 34, { bg: c.accent, size: 15, align: 'right' });
      pill(ctx, c, 'what it is', 344 + w / 2 + 16, 34, { bg: c.warning, size: 15, align: 'left' });
    }
    drawEquation(ctx, c, 344, 34, spec.l, spec.r, this._order, {
      size: 24, align: 'center', lock: stage === S_WRITTEN,
    });
    pill(ctx, c, eq.short, 20, 34, { bg: mix(c.bgDeep, c.raised, 0.5), ink: c.labelMuted, size: 15, align: 'left' });

    // -- the rig --------------------------------------------------------------------------
    drawRig(ctx, c, this._tilt, t, PIVOT_Y);
    for (const side of ['left', 'right']) {
      const panX = panXOf(side);
      const panTop = panTopAt(this._tilt, side, PIVOT_Y);
      const map = side === 'left' ? spec.l : spec.r;
      const order = side === 'left' ? eq.left : eq.right;
      const lay = layoutPan(ctx, c, panX, panTop, RIG.panW, map, order);
      let i = 0;
      for (const s of lay) {
        const u = Math.max(0, Math.min(1, (tt - 0.2 - i * ARRIVE) / 0.55));
        i += 1;
        const e = u <= 0 ? 0 : outBack(u);
        drawTile(ctx, c, s.id, s.x, s.y + (1 - e) * 26, s.w, t, { pop: 0.5 + 0.5 * e, dim: 0.35 + 0.65 * e });
      }
      drawPlate(ctx, c, panX, panTop);
    }

    // -- the card -------------------------------------------------------------------------
    const cardH = stage === S_RECIPE ? CARD.hRecipe : CARD.h;
    rr(ctx, CARD.x, CARD.y + 4, CARD.w, cardH, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, CARD.x, CARD.y, CARD.w, cardH, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = mix(c.stroke, c.bgDeep, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();

    if (stage === S_UNBAL) this._drawCompare(ctx, c, t);
    else if (stage === S_RECIPE) this._drawRecipe(ctx, c, t);
    else if (stage === S_WRITTEN) this._drawWritten(ctx, c);
    else this._drawCountBoard(ctx, c, t, lc, rc, this._els, stage);
  }

  // -- beat boards -----------------------------------------------------------------------

  _drawCountBoard(ctx, c, t, lc, rc, els, stage) {
    const verdict = stage === S_VERDICT;
    const rowH = verdict ? 60 : 52;
    pill(ctx, c, 'atom count, side by side', CARD.x + 16, CARD.y + 24, {
      bg: mix(c.bgDeep, c.raised, 0.5), ink: c.labelMuted, size: 14, align: 'left',
    });
    const lx = pill(ctx, c, 'left pan', CARD.x + 300, CARD.y + 24, { bg: c.accent, size: 14 });
    pill(ctx, c, 'right pan', lx.x0 + lx.w + 10, CARD.y + 24, { bg: c.s2, size: 14, align: 'left' });
    if (verdict) {
      const p = popAt(this._tt, 0.5);
      pill(ctx, c, 'balanced', CARD.x + CARD.w - 16, CARD.y + 24, { bg: c.good, size: 16, align: 'right', ...(p ?? {}) });
    }
    drawBars(ctx, c, CARD.x + 16, CARD.y + 38, CARD.w - 32, lc, rc, els, { t, rowH });
    const y = CARD.y + 38 + els.length * rowH + 18;
    const chain = (x, text, bg, ink) => {
      const b = pill(ctx, c, text, x, y, { bg, ink: ink ?? c.label, size: 15, align: 'left' });
      return b.x0 + b.w + 12;
    };
    let x = CARD.x + 16;
    if (stage === S_COUNT) {
      x = chain(x, 'the pans level', c.good, c.bgDeep);
      chain(x, 'nothing appeared', mix(c.bgDeep, c.raised, 0.5));
    } else if (stage === S_METHANE) {
      chain(x, 'one carbon, four hydrogens, four oxygens', c.good, c.bgDeep);
    } else {
      x = chain(x, 'count in = count out', c.good, c.bgDeep);
      x = chain(x, 'nothing made', mix(c.bgDeep, c.raised, 0.5));
      chain(x, 'nothing lost', mix(c.bgDeep, c.raised, 0.5));
    }
  }

  _drawWritten(ctx, c) {
    const tt = this._tt;
    const spec = this._spec;
    const y = CARD.y + 72;
    const d = drawEquation(ctx, c, 344, y, spec.l, spec.r, this._order, { size: 30, align: 'center', lock: true });
    const front = d.parts.find((p) => p.kind === 'front');
    const plain = d.parts.filter((p) => p.kind === 'formula' || p.kind === 'front').at(-1);
    if (front) {
      pill(ctx, c, 'how many', front.x0 + 8, y + 56, { bg: c.accent, size: 15 });
      leader(ctx, front.x0 + 8, y + 30, front.x0 + 8, y + 18, c.accent, 0.9);
    }
    if (plain) {
      const mx = (plain.fx0 + plain.fx1) / 2;
      pill(ctx, c, 'what it is', mx, y + 56, { bg: c.warning, size: 15 });
      leader(ctx, mx, y + 30, mx, y + 18, c.warning, 0.9);
    }
    const q1 = popAt(tt, 0.4);
    if (q1) pill(ctx, c, 'the numbers inside are locked', 344, y + 100, { bg: mix(c.bgDeep, c.raised, 0.5), ink: c.warning, size: 15, ...q1 });
    const q2 = popAt(tt, 0.9);
    if (q2) pill(ctx, c, 'no number in front means one', 344, y + 138, { bg: mix(c.bgDeep, c.raised, 0.5), ink: c.label, size: 15, ...q2 });
  }

  _drawCompare(ctx, c) {
    const panels = [
      { x: 56, l: { H2: 2, O2: 1 }, r: { H2O: 2 }, title: 'balanced', col: 'good', ok: true, foot: 'the pans level' },
      { x: 344, l: { H2: 1, O2: 1 }, r: { H2O: 1 }, title: 'not balanced', col: 'bad', ok: false, foot: 'an oxygen appears' },
    ];
    const q = popAt(this._tt, 0.9);
    if (q) pill(ctx, c, 'one oxygen claimed out of nothing', 344, CARD.y + 16, { bg: c.bad, size: 15, ...q });
    for (const p of panels) {
      const w = 280, top = 280;
      rr(ctx, p.x, top + 4, w, 186, 10);
      ctx.fillStyle = darken(mix(c.bgSurface, c[p.col], 0.18), 0.3);
      ctx.fill();
      rr(ctx, p.x, top, w, 186, 10);
      ctx.fillStyle = mix(c.bgSurface, c[p.col], 0.18);
      ctx.fill();
      ctx.strokeStyle = mix(c.bgDeep, c[p.col], 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
      const head = pill(ctx, c, p.title, p.x + 14, top + 22, { bg: c[p.col], size: 15, align: 'left' });
      if (p.ok) markTick(ctx, c, head.x0 + head.w + 20, top + 22, 10, c.good);
      else markCross(ctx, c, head.x0 + head.w + 20, top + 22, 10, c.bad);
      drawEquation(ctx, c, p.x + w / 2, top + 66, p.l, p.r, { L: EQ.water.left, R: EQ.water.right }, { size: 17, align: 'center' });
      const lc = countsOf(p.l);
      const rc = countsOf(p.r);
      const els = elementsOf(EQ.water);
      els.forEach((e, i) => {
        const same = (lc[e] || 0) === (rc[e] || 0);
        pill(ctx, c, `${e}  ${lc[e] || 0} ${same ? '=' : '/'} ${rc[e] || 0}`, p.x + w / 2, top + 110 + i * 30, {
          bg: same ? c.good : c.bad, size: 15,
        });
      });
      if (!p.ok) {
        drawBall(ctx, c, 'O', p.x + w - 32, top + 140, 14, 0, { ghost: true });
        markStrike(ctx, c, p.x + w - 32, top + 140, 12, c.bad);
      }
      pill(ctx, c, p.foot, p.x + w / 2, top + 170, { bg: c[p.col], size: 15 });
    }
  }

  _drawRecipe(ctx, c, t) {
    const eq = EQ[this._recipeId];
    pill(ctx, c, 'what goes in', CARD.x + 16, CARD.y + 20, { bg: mix(c.bgDeep, c.raised, 0.5), ink: c.labelMuted, size: 14, align: 'left' });
    const q2 = popAt(this._tt, 1.1);
    if (q2) pill(ctx, c, 'the ratio never changes', CARD.x + CARD.w - 16, CARD.y + 20, { bg: c.good, size: 15, align: 'right', ...q2 });
    for (const s of layoutPan(ctx, c, CARD.x + 16, CARD.y + 98, CARD.w - 32, eq.recipe.L, eq.left)) {
      drawTile(ctx, c, s.id, s.x, s.y, s.w, t, {});
    }
    const q = popAt(this._tt, 0.5);
    if (q) pill(ctx, c, eq.recipe.words, 344, CARD.y + 130, { bg: c.good, size: 20, display: true, ...q });
    pill(ctx, c, 'what comes out', CARD.x + 16, CARD.y + 164, { bg: mix(c.bgDeep, c.raised, 0.5), ink: c.labelMuted, size: 14, align: 'left' });
    for (const s of layoutPan(ctx, c, CARD.x + 16, CARD.y + 240, CARD.w - 32, eq.recipe.R, eq.right)) {
      drawTile(ctx, c, s.id, s.x, s.y, s.w, t, {});
    }
  }

}
