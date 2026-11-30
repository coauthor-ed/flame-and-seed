/**
 * BalloonBuilderScene (preset: name-it) - blk-l02-02-02-s03 (observe). Tie the
 * clouds on a central atom, say what shape the count of groups will make, then
 * release and let the groups push apart. Four molecules, one per beat, and a log
 * that keeps every guess so the four can be compared.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens     - clouds are lobes; a double bond is one fatter cloud; real angles.
 *   1 CO2      - two groups, predict, release.
 *   2 BF3      - three groups, predict, release.
 *   3 CH4      - four groups, predict, release.
 *   4 BeCl2    - two groups again, predict, release.
 *
 * Canvas: the clouds push apart and the atoms fly out to the corners; labels are
 * chips only. The shape names are not given here - the next slide does that.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, rr, font, alpha, darken, lighten, mix, ellipse } from '../shared/StoryKit.js';
import {
  MOL, MOL_ORDER, SHAPES, PICK_ORDER, Builder, drawBench, drawMolecule, drawShapeLine,
  drawShapeIcon, drawPips, drawMark, drawAngleMark, angleText,
} from './BalloonKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_CO2 = 1, S_BF3 = 2, S_CH4 = 3, S_BECL2 = 4;
const STAGE_MOL = { 1: 'co2', 2: 'bf3', 3: 'ch4', 4: 'becl2' };

const CX = 292, CY = 206;                       // where the molecule is tied
const CHIPS_Y = 348;                            // the hint and the verdict
const BUTTONS = PICK_ORDER.map((id, i) => ({ id, x: 66 + i * 156, y: 396, w: 148, h: 56 }));
const LOG = { x: 488, y: 58, w: 178, h: 240, rowH: 46 };

/**
 * The partner atoms each central atom has a molecule for, in the order the
 * molecules are built. The bar offers only these, so the pair a learner can
 * hold is always a pair the bench can build; without this the two selects
 * offered 3 x 4 = 12 pairs and eight of them had nothing behind them.
 */
const PARTNERS = {
  C: [{ value: 'O', label: 'oxygen' }, { value: 'H', label: 'hydrogen' }],
  B: [{ value: 'F', label: 'fluorine' }],
  Be: [{ value: 'Cl', label: 'chlorine' }],
};

/** The pick a build of this central atom and partner atom lands on, if the lesson has it. */
function findMol(centre, partner) {
  return MOL_ORDER.find((id) => MOL[id].centre === centre && MOL[id].bonds[0].el === partner) || null;
}

export class BalloonBuilderSceneNameIt extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() is the release
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Four molecules on a bench, each built on a central atom with electron clouds tied in a knot. Say what shape the ' +
    'number of groups will make, then release the clouds and they push apart. Two groups point opposite ways at 180 ' +
    'degrees, three spread into a flat triangle at 120, four point at the corners of a pyramid at about 109. A log ' +
    'keeps every guess.';

  static CONTROLS = [
    { type: 'select', id: 'centre', label: 'Central atom:', options: [
      { value: 'C', label: 'carbon' }, { value: 'B', label: 'boron' }, { value: 'Be', label: 'beryllium' },
    ] },
    { type: 'select', id: 'partner', label: 'Partner atom:', options: [
      { value: 'O', label: 'oxygen' }, { value: 'H', label: 'hydrogen' },
    ] },
    { type: 'select', id: 'guess', label: 'I predict:', options: [
      { value: 'none', label: 'pick a shape' },
      ...PICK_ORDER.map((id) => ({ value: id, label: SHAPES[id].pick })),
    ] },
    { type: 'button', id: 'release', label: 'Release the clouds' },
    { type: 'button', id: 'again', label: 'Tie them again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._mol = 'co2';
    this._b = new Builder(MOL.co2);
    this._guess = 'none';
    this._done = -1;             // seconds since the clouds settled, -1 while they move
    this._log = {};              // mol id -> { guess, right }
    this._won = {};              // mol id -> true once celebrated
    this._syncPartners();
  }

  /**
   * Narrow the partner select to the central atom on the bench, so the bar
   * never offers a pair the lesson has no molecule for. CONTROLS is static and
   * the bar is rendered from it, so the option list is rewritten in place;
   * every mount calls this from the constructor, which restores carbon's list.
   */
  _syncPartners() {
    const ctrl = this.constructor.CONTROLS.find((c) => c.id === 'partner');
    if (ctrl) ctrl.options = (PARTNERS[MOL[this._mol].centre] ?? []).map((o) => ({ ...o }));
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.save(); g.translate(x, y); g.rotate(-0.5); ellipse(g, 0, 0, 15, 9); g.fillStyle = alpha(c.accent, 0.75); g.fill(); g.restore(); },
        text: 'clouds drawn as lobes', sub: 'blurry, not solid' },
      { icon: (g, x, y) => { ellipse(g, x - 8, y, 13, 9); g.fillStyle = c.accent; g.fill(); ellipse(g, x + 8, y, 13, 9); g.fillStyle = lighten(c.accent, 0.3); g.fill(); },
        text: 'a double bond: one fat cloud', sub: 'two pairs, one group' },
      { icon: (g, x, y) => { g.strokeStyle = c.s2; g.lineWidth = 3; g.beginPath(); g.arc(x, y + 10, 15, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(x, y + 10, 3, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); },
        text: 'the angles are the real ones', sub: '180, 120, about 109' },
    ];
  }

  enter(stage) {
    const id = STAGE_MOL[stage];
    if (id) this._mol = id;
    this._b = new Builder(MOL[this._mol]);
    this._guess = 'none';
    this._done = -1;
    this._syncPartners();
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._b.moving; }

  getControlValue(id) {
    const spec = MOL[this._mol];
    if (id === 'centre') return spec.centre;
    if (id === 'partner') return spec.bonds[0].el;
    if (id === 'guess') return this._guess;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'centre' || id === 'partner') {
      const spec = MOL[this._mol];
      const c0 = id === 'centre' ? value : spec.centre;
      const p0 = id === 'partner' ? value : spec.bonds[0].el;
      // A partner is always one this central atom has, so it resolves. A new
      // central atom may not have the partner now on the bench (carbon's
      // oxygen is not boron's), so fall back to the first pair it does have.
      // Either way the partner that ends up on the bench is the first option
      // of that central atom's list, so the rebuilt select offers it.
      const want = findMol(c0, p0) ?? findMol(c0, PARTNERS[c0]?.[0]?.value);
      if (want) {
        this._mol = want;
        this._b = new Builder(MOL[want]);
        this._guess = 'none';
        this._done = -1;
      }
      this._syncPartners();
    } else if (id === 'guess') {
      this._guess = value;
      this._done = -1;                     // a new guess reopens the question
      this._b = new Builder(MOL[this._mol]);
    } else if (id === 'release') {
      this._b.release();
    } else if (id === 'again') {
      this._b = new Builder(MOL[this._mol]);
      this._guess = 'none';
      this._done = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._b.moving) return;
    for (const btn of BUTTONS) {
      if (p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
        this._guess = btn.id;
        this._done = -1;
        this._b = new Builder(MOL[this._mol]);
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  update(d) {
    this._b.step(d);
    if (this._done >= 0) { this._done = Math.min(2.2, this._done + d); return; }
    if (!this._b.settled) return;
    this._done = 0;
    const truth = this._b.truth();
    const right = this._guess === truth.id;
    this._log[this._mol] = { guess: this._guess, right };
    if (right && !this._won[this._mol]) {
      this._won[this._mol] = true;
      this.celebrate(CX, CY - 20, 26);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._b.moving; }

  // -- Drawing ------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, 452);
    const b = this._b, spec = MOL[this._mol], st = this.stage;
    const truth = b.truth();
    const right = this._guess === truth.id;
    const settled = b.settled;
    const placed = settled || b.moving;

    // the shape the learner is guessing, before the clouds go anywhere
    if (placed) drawShapeLine(ctx, c, b, CX, CY, alpha(c.labelMuted, 0.9));
    drawMolecule(ctx, c, b, CX, CY, t, { partners: settled, pairs: true, glow: !settled });
    if (settled) drawAngleMark(ctx, c, CX, CY, b, 54, angleText(b.angleNow()), right ? c.good : c.warning);

    if (st === S_LENS) return;

    // bench card: which molecule, and how many groups it wears
    const m = MOL[this._mol];
    pill(ctx, c, `${m.formula}  \u00b7  ${m.long}`, 16, 30, { bg: c.s4, size: 15, align: 'left' });
    const p = popAt(this.age, 0.35);
    if (p) {
      const g = drawPips(ctx, c, 96, 74, b.groups, c.accent);
      pill(ctx, c, `${b.groups} group${b.groups === 1 ? '' : 's'}`, g.x1 + 8, 74, { bg: c.labelMuted, size: 15, align: 'left', ...p });
    }
    this._drawLog(ctx, c);
    this._drawButtons(ctx, c, truth, settled);

    if (!settled && !b.moving) {
      pill(ctx, c, this._guess === 'none' ? 'pick a shape, then release' : 'release the clouds',
        CX, CHIPS_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (settled && this._guess !== 'none') {
      const q = popAt(this._done, 0.15);
      if (q) {
        if (right) pill(ctx, c, `yes: ${truth.pick}, ${angleText(b.angleNow())}`, CX, CHIPS_Y, { bg: c.good, size: 15, ...q });
        else {
          pill(ctx, c, `you said ${SHAPES[this._guess].short}`, CX - 92, CHIPS_Y, { bg: c.warning, size: 15, ...q });
          pill(ctx, c, `it is ${truth.short}`, CX + 92, CHIPS_Y, { bg: c.labelMuted, size: 15, ...q });
        }
      }
    }
    if (settled && this._guess === 'none') {
      pill(ctx, c, 'no prediction this time', CX, CHIPS_Y, { bg: c.labelMuted, size: 15 });
    }
    const all = MOL_ORDER.every((id) => this._won[id]);
    if (all) {
      const q = popAt(this.age, 0.6);
      if (q) pill(ctx, c, 'all four named', CX, CHIPS_Y, { bg: c.s3, size: 15, ...q });
    }
  }

  /** The running record: every molecule, what was guessed, and whether it was right. */
  _drawLog(ctx, c) {
    const { x, y, w, h, rowH } = LOG;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'your log', x + 16, y + 24, { bg: c.s5, size: 15, align: 'left' });
    MOL_ORDER.forEach((id, i) => {
      const ry = y + 40 + i * rowH + rowH / 2;
      const row = this._log[id];
      const here = id === this._mol;
      pill(ctx, c, MOL[id].formula, x + 14, ry, { bg: here ? c.accent : c.labelMuted, size: 13, align: 'left' });
      if (row) {
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 13);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(row.guess === 'none' ? 'no guess' : SHAPES[row.guess].short, x + 88, ry);
      } else {
        ctx.strokeStyle = alpha(c.labelMuted, 0.7);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 90, ry);
        ctx.lineTo(x + 106, ry);
        ctx.stroke();
      }
      drawMark(ctx, c, row ? (row.right ? 'good' : row.guess === 'none' ? 'warn' : 'bad') : 'pending', x + w - 22, ry, 9);
    });
  }

  /** The three shapes the learner can call, and how their guess landed. */
  _drawButtons(ctx, c, truth, settled) {
    const right = this._guess === truth.id;
    BUTTONS.forEach((btn) => {
      const chosen = this._guess === btn.id;
      const isTrue = settled && truth.id === btn.id;
      rr(ctx, btn.x, btn.y + 4, btn.w, btn.h, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 11);
      ctx.fillStyle = isTrue ? mix(c.bgSurface, c.good, 0.28) : chosen ? mix(c.bgSurface, c.accent, 0.3) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = isTrue ? c.good : chosen ? c.accent : alpha(c.stroke, 0.9);
      ctx.lineWidth = isTrue || chosen ? 3 : 2;
      ctx.stroke();
      drawShapeIcon(ctx, c, btn.id, btn.x + 28, btn.y + btn.h / 2, 16, isTrue ? c.good : chosen ? c.accent : c.labelMuted);
      ctx.fillStyle = isTrue ? c.good : chosen ? c.accent : c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      ctx.fillText(SHAPES[btn.id].short, btn.x + btn.w - 32, btn.y + btn.h / 2);
      if (settled && isTrue) drawMark(ctx, c, chosen ? 'good' : 'warn', btn.x + btn.w - 14, btn.y + btn.h / 2, 9);
      else if (settled && chosen) drawMark(ctx, c, 'bad', btn.x + btn.w - 14, btn.y + btn.h / 2, 9);
    });
  }
}
