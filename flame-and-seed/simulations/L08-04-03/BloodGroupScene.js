/**
 * BloodGroupScene - blk-l08-04-03-s03 (observe). Ajji's three cases on one
 * bench: a snapdragon cross, an ABO cross read off red cells, and a population
 * of heights with one, three and a hundred genes behind them.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens   - flowers at true size, blood cells a thousand times, height as a
 *              population chart, real group shares for India.
 *   1 Flower - cross red with white, count the hybrids, cross the hybrids, count
 *              the grandchildren, and flip the pink box to see the enzyme.
 *   2 Blood  - set a parent A and a parent B, cross, look at each child's cell,
 *              flip the AB box, then cross two AO parents.
 *   3 Height - one gene, then three, then a hundred. The chart is the answer.
 *              The environment is off on this scene, so there is no twin band
 *              to draw: the what-if scene at s06 is where that is marked.
 *
 * Canvas: flowers opening, gametes flying into a square, red cells bobbing with
 * their sugar antennae, and a population chart redrawing as the gene count
 * changes are all motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, font } from '../shared/StoryKit.js';
import {
  SNAP, BLOOD, CASE_BY_ID, Cross, TIMES,
  drawBench, benchCard, drawSquare, squareLayout, squareHit,
  drawGamete, drawSnapdragon, drawRedCell, flowerColour, drawDosageBar, drawSugarKey,
  HeightModel, drawHeightChart, drawGeneRack, drawGeneTabs, geneTabAt,
  drawLogCard, SUGAR,
} from './BloodGroupKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_FLOWER = 1, S_BLOOD = 2, S_HEIGHT = 3;

/** Where each case's parts sit, in the 680x520 design space. */
const SQ_BOX = { x: 58, y: 112, w: 234 };
const INFO = { x: 330, y: 96, w: 328, h: 184 };
const LOG = { x: 330, y: 292, w: 328, h: 128 };
const STRIP = { tally: 434, verdict: 462, hint: 490 };
const PARENTS_X = [444, 648];

const CHART = { x: 76, y: 132, w: 404, h: 150 };
const TABS = { x: 40, y: 56, w: 200, h: 36, gap: 8 };
const RACK = { x: 58, y: 332, w: 440, h: 150 };

const POP_BLOOD = 100;                   // people behind the India bar
const POP_PEOPLE = 400;                 // people sampled for the height chart
const CELEBRATE_S = 1.6;                 // the verdict stays up, and busy, this long
const FLIP_S = 0.5;                      // how long a box takes to open
const PARENT_OPTIONS = {
  snapdragon: [{ value: 'RR', label: 'RR red' }, { value: 'RW', label: 'RW pink' }, { value: 'WW', label: 'WW white' }],
  blood: [{ value: 'AA', label: 'AA' }, { value: 'AO', label: 'AO' }, { value: 'AB', label: 'AB' },
    { value: 'BO', label: 'BO' }, { value: 'BB', label: 'BB' }, { value: 'OO', label: 'OO' }],
};

/** Greatest common divisor, so a 2 : 2 tally prints as the ratio 1 : 1. */
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** The hint under the blood verdict, when every child carries the same sugars. */
const BLOOD_HINT = {
  both: 'both sugars show, fully',
  none: 'no sugar on any of them',
  A: 'the A sugar, in every child',
  B: 'the B sugar, in every child',
};

export class BloodGroupScene extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Three cases on one bench. A red snapdragon crossed with a white one gives four pink hybrids, each with one ' +
    'copy of the pigment enzyme and so half the colour; crossing two of those hybrids gives one red, two pink and ' +
    'one white, so neither allele hides. In the blood group case, allele A puts one sugar on the red cell and ' +
    'allele B another, so a group A parent crossed with a group B parent gives children whose cells carry both ' +
    'sugars, group AB, both showing fully; two AO parents give three group A children and one group O child. In ' +
    'the height case one gene gives three possible heights, three genes give seven, and a hundred genes give a ' +
    'smooth hill.';

  static CONTROLS = [
    { type: 'select', id: 'case', label: 'Case:', options: [
      { value: 'snapdragon', label: 'snapdragon' },
      { value: 'blood', label: 'blood group' },
      { value: 'height', label: 'height' },
    ] },
    { type: 'select', id: 'sa', label: 'Parent 1:', options: PARENT_OPTIONS.snapdragon },
    { type: 'select', id: 'sb', label: 'Parent 2:', options: PARENT_OPTIONS.snapdragon },
    { type: 'select', id: 'ba', label: 'Parent 1:', options: PARENT_OPTIONS.blood },
    { type: 'select', id: 'bb', label: 'Parent 2:', options: PARENT_OPTIONS.blood },
    { type: 'button', id: 'cross', label: 'Cross them' },
    { type: 'button', id: 'flip', label: 'Flip the box' },
    { type: 'select', id: 'genes', label: 'Height genes:', options: [
      { value: 1, label: '1 gene' }, { value: 3, label: '3 genes' }, { value: 100, label: '100 genes' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this.caseId = 'snapdragon';
    this.pa = 'RR';
    this.pb = 'WW';
    this.genes = 1;
    this._cross = new Cross(SNAP, 'RR', 'WW');
    this._height = new HeightModel(1, false);
    this._log = [];
    this._fired = false;
    this._doneAge = -1;
    this._flipAge = -1;
  }

  lensRows(c) {
    const flower = (g, x, y) => drawSnapdragon(g, c, x, y, 11, flowerColour(c, 'RW'), 0, { face: false });
    const cell = (g, x, y) => {
      g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
      g.beginPath(); g.arc(x, y, 5.5, 0, Math.PI * 2); g.fillStyle = mix(c.s6, c.label, 0.35); g.fill();
      drawSugarKey(g, c, x, y - 3, 'A');
      drawSugarKey(g, c, x, y + 3, 'B');
    };
    const hill = (g, x, y) => {
      for (const [dx, hh] of [[-12, 6], [-4, 13], [4, 10], [12, 4]]) {
        g.beginPath();
        g.arc(x + dx, y + 7 - hh, 3.4, Math.PI, 0);
        g.lineTo(x + dx + 3.4, y + 7);
        g.lineTo(x + dx - 3.4, y + 7);
        g.closePath();
        g.fillStyle = c.s3;
        g.fill();
      }
    };
    // A 2x2 Punnett board, for the squares the flower and blood cases cross in.
    const grid = (g, x, y) => {
      g.strokeStyle = c.label;
      g.lineWidth = 2;
      rr(g, x - 13, y - 13, 26, 26, 4);
      g.stroke();
      g.beginPath();
      g.moveTo(x, y - 13); g.lineTo(x, y + 13);
      g.moveTo(x - 13, y); g.lineTo(x + 13, y);
      g.stroke();
      g.fillStyle = c.s5;
      for (const [dx, dy] of [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]]) {
        g.beginPath(); g.arc(x + dx, y + dy, 3, 0, Math.PI * 2); g.fill();
      }
    };
    // The India bar, in the four shares the blood beat draws at full size.
    const india = (g, x, y) => {
      let bx = x - 18;
      for (const s of BLOOD.india) {
        const w = 36 * s.share;
        rr(g, bx, y - 5, w - 1.5, 10, 2);
        g.fillStyle = c[s.col];
        g.fill();
        bx += w;
      }
    };
    return [
      { icon: flower, text: 'flowers at true size', sub: 'a snapdragon is about 3 cm' },
      { icon: cell, text: `blood cells 1000${TIMES} life`, sub: 'the surface sugars are drawn on' },
      { icon: grid, text: "squares are Punnett's", sub: 'one gene, two parents' },
      { icon: hill, text: 'height: a population chart', sub: 'many genes, not one' },
      { icon: india, text: 'blood groups in India', sub: 'the real share of each group' },
    ];
  }

  enter(stage) {
    this._log = [];
    this._fired = false;
    this._doneAge = -1;
    if (stage === S_FLOWER) { this._apply('snapdragon', 'RR', 'WW'); this._cross.go(); }
    else if (stage === S_BLOOD) { this._apply('blood', 'AA', 'BB'); this._cross.go(); }
    else if (stage === S_HEIGHT) { this._apply('height', 'Tt', 'Tt'); this.genes = 1; this._height.set(1, false); }
    else { this._cross.set(this.pa, this.pb); this._doneAge = -1; }
    this.requestUiUpdate?.();
  }

  // -- Case and parents ------------------------------------------------------------------

  _spec() { return CASE_BY_ID[this.caseId]; }

  _apply(caseId, pa, pb) {
    this.caseId = caseId;
    this.pa = pa;
    this.pb = pb;
    this._cross = new Cross(CASE_BY_ID[caseId], pa, pb);
    this._log = [];
    this._fired = false;
    this._doneAge = -1;
  }

  _setParents(pa, pb) {
    this.pa = pa;
    this.pb = pb;
    this._cross.set(pa, pb);
    this._log = [];
    this._fired = false;
    this._doneAge = -1;
  }

  _setGenes(n) {
    this.genes = n;
    this._height.set(n, false);
    this._log = [];
    this._fired = false;
    this._doneAge = -1;
  }

  // -- Controls ---------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'case') return false;
    if (id === 'genes') return this.caseId !== 'height';
    if (id === 'sa' || id === 'sb') return this.caseId !== 'snapdragon';
    if (id === 'ba' || id === 'bb') return this.caseId !== 'blood';
    if (id === 'flip') return this.caseId === 'height';
    return false;
  }

  // Nothing is disabled: setting a new parent resets the cross, and a 1.7 s
  // greyed-out bar after every beat change blocks the flip the slide asks for.
  getControlValue(id) {
    if (id === 'case') return this.caseId;
    if (id === 'genes') return this.genes;
    if (id === 'sa' || id === 'ba') return this.pa;
    if (id === 'sb' || id === 'bb') return this.pb;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'case') {
      const starter = { snapdragon: ['RR', 'WW'], blood: ['AA', 'BB'], height: ['Tt', 'Tt'] }[value];
      this._apply(value, starter[0], starter[1]);
    } else if (id === 'genes') this._setGenes(Number(value));
    else if (id === 'sa' || id === 'ba') this._setParents(value, this.pb);
    else if (id === 'sb' || id === 'bb') this._setParents(this.pa, value);
    else if (id === 'cross') this._cross.go();
    else if (id === 'flip') this._flipBox(-1);
    this.requestUiUpdate?.();
  }

  /** Open one box; -1 means whichever is selected, or the first. */
  _flipBox(only) {
    const n = this._cross.cells.length;
    const i = only >= 0 ? only : (this._cross.sel >= 0 ? this._cross.sel : n - 1);
    this._cross.flipped = this._cross.flipped === i ? -1 : i;
    this._cross.sel = i;
    this._flipAge = 0;
    // Codominance is the finding here: a box that shows both sugars at once.
    if (this.caseId === 'blood' && this._cross.flipped >= 0
        && (BLOOD.genotypes[this._cross.cells[i]]?.sugars.length ?? 0) > 1 && !this._fired) {
      this._fired = true;
      this.celebrate(INFO.x + INFO.w / 2, INFO.y + 90, 30);
    }
    this.requestUiUpdate?.();
  }

  // -- Model -------------------------------------------------------------------------------

  update(d) {
    if (this.caseId === 'height' && this.genes === 100 && !this._fired) {
      this._fired = true;
      this.celebrate(CHART.x + CHART.w / 2, 200, 34);
    }
    const ended = this._cross.step(d);
    if (ended === 'landed') this._land();
    // Both of these count up and then switch off (-1), so busy() below can go
    // false on its own: a counter that is merely capped from above stays >= 0
    // for ever and the loop never parks.
    if (this._doneAge >= 0 && this._doneAge < CELEBRATE_S) {
      this._doneAge += d;
      if (this._doneAge >= CELEBRATE_S) this._doneAge = -1;
    }
    if (this._flipAge >= 0 && this._flipAge < FLIP_S) {
      this._flipAge += d;
      if (this._flipAge >= FLIP_S) this._flipAge = -1;
    }
  }

  /** True while a cross is popping in, a box is opening, or a verdict is up. */
  busy() { return this._cross.busy || this._doneAge >= 0 || this._flipAge >= 0; }

  /** The resolve moment: the result of the case's own key cross, once. */
  _land() {
    const x = this._cross;
    if (this.caseId === 'height') {
      this._log.unshift({ left: `${this.genes} gene${this.genes === 1 ? '' : 's'}`, right: 'a hill', col: 'good' });
      if (this._log.length > 3) this._log.length = 3;
      this._doneAge = 0;
      this.requestUiUpdate?.();
      return;
    }
    this._log.unshift({ left: x.title, right: x.reading, col: x.tallies.length > 1 ? 'warning' : 'good' });
    if (this._log.length > 3) this._log.length = 3;
    this._doneAge = 0;
    // Celebrate the finding, not the button: the snapdragon 1:2:1 in the
    // grandchildren. The blood case celebrates on the flip instead, which is
    // where codominance actually shows up.
    const found = this.caseId === 'snapdragon'
      && this.pa === 'RW' && this.pb === 'RW' && x.tallies.length === 3;
    if (found && !this._fired) {
      this._fired = true;
      this.celebrate(SQ_BOX.x + SQ_BOX.w / 2, 210, 32);
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: pick a child box, and the gene chips ----------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (this.caseId === 'height') {
      const g = geneTabAt(p, TABS);
      if (g && g !== this.genes) { this._setGenes(g); this._cross.go(); }
      return;
    }
    const i = squareHit(p, squareLayout(SQ_BOX, 1));
    if (i < 0) return;
    this._cross.sel = i;
    this._flipBox(i);
  }

  // -- Draw -----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    if (this.stage === S_LENS) return;
    if (this.caseId === 'height') this._drawHeight(ctx, c, t);
    else if (this.caseId === 'blood') this._drawBlood(ctx, c, t);
    else this._drawFlower(ctx, c, t);
  }

  /** The header strip: which case, and the two parents standing on it. */
  _drawTitle(ctx, c, t, name, note, col) {
    pill(ctx, c, name, 22, 26, { bg: col, size: 15, align: 'left' });
    pill(ctx, c, note, 128, 26, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this.stage === S_LENS) return;
    if (this.caseId === 'height') {
      pill(ctx, c, 'both parents are Tt, at every gene', 640, 26, { bg: c.s3, size: 15, align: 'right' });
      return;
    }
    const spec = this._spec();
    [this.pa, this.pb].forEach((g, i) => {
      const gcol = c[spec.genotypes[g].col];
      if (spec.id === 'snapdragon') drawSnapdragon(ctx, c, PARENTS_X[i], 50, 15, flowerColour(c, g), t, { ph: i * 1.3, face: false });
      else drawRedCell(ctx, c, PARENTS_X[i], 50, 12, spec.genotypes[g].sugars, t, { ph: i * 1.3, face: false });
      pill(ctx, c, `parent ${i + 1}: ${g}`, PARENTS_X[i], 76, { bg: gcol, size: 14, align: 'right' });
    });
  }

  /** Snapdragon: the square on the left, the flipped box and the log on the right. */
  _drawFlower(ctx, c, t) {
    this._drawTitle(ctx, c, t, 'snapdragon', 'one gene, two alleles', c.s6);
    const x = this._cross;
    drawSquare(ctx, c, {
      spec: SNAP, pa: this.pa, pb: this.pb, cells: x.cells, sel: x.sel, revealT: x.reveal,
      L: squareLayout(SQ_BOX, 1), t,
    });
    pill(ctx, c, 'the four children', SQ_BOX.x + SQ_BOX.w / 2, 398, { bg: c.s5, size: 15 });
    this._drawTally(ctx, c, t, x);
    this._drawFlowerVerdict(ctx, c, x);
    this._drawFlippedBox(ctx, c, t, x);
    drawLogCard(ctx, c, LOG, 'your crosses', this._log, { tint: c.s6 });
  }

  /** The dosage panel: one copy of the enzyme, half the pigment. */
  _drawFlippedBox(ctx, c, t, x) {
    benchCard(ctx, c, INFO, c.s4, 'inside the box');
    const flipped = x.flipped >= 0;
    if (!flipped) {
      drawSnapdragon(ctx, c, INFO.x + 46, INFO.y + 106, 26, flowerColour(c, 'RW'), t, { ph: 0.4 });
      pill(ctx, c, 'tap a box, or press Flip', INFO.x + 198, INFO.y + 92, { bg: c.accent, size: 15 });
      pill(ctx, c, 'to see the enzyme', INFO.x + 198, INFO.y + 120, { bg: c.accent, size: 15 });
      return;
    }
    const q = popAt(this._flipAge >= 0 ? this._flipAge : this.age, 0) || {};
    const geno = x.cells[x.flipped];
    const info = SNAP.genotypes[geno];
    const bx = INFO.x + 198;
    pill(ctx, c, geno, INFO.x + 46, INFO.y + 50, { bg: c.s4, size: 18, ...q });
    drawSnapdragon(ctx, c, INFO.x + 46, INFO.y + 106, 26, flowerColour(c, geno), t, { ph: 0.4 });
    pill(ctx, c, info.flower, INFO.x + 46, INFO.y + 140, { bg: c.s4, size: 15, ...q });
    // The two copies, and how many of them make the enzyme.
    pill(ctx, c, 'the two copies', bx, INFO.y + 50, { bg: c.labelMuted, size: 14 });
    drawGamete(ctx, c, bx - 26, INFO.y + 84, geno[0], SNAP, 46);
    drawGamete(ctx, c, bx + 26, INFO.y + 84, geno[1], SNAP, 46);
    pill(ctx, c, 'enzyme made', bx, INFO.y + 118, { bg: c.labelMuted, size: 14 });
    drawDosageBar(ctx, c, bx - 60, INFO.y + 134, 120, info.copies, 2, c.good);
    const n = info.copies;
    const text = n === 2 ? 'two copies: all the pigment' : n === 1 ? 'one copy: half the pigment' : 'no copy: no pigment';
    pill(ctx, c, text, bx, INFO.y + 172, { bg: n ? c.good : c.labelMuted, size: 14 });
  }

  _drawTally(ctx, c, t, x) {
    if (!x.crossed) {
      pill(ctx, c, 'press Cross them', 24, STRIP.tally, { bg: c.accent, size: 16, align: 'left', scale: 1 + 0.03 * Math.sin(t * 4) });
      return;
    }
    pill(ctx, c, 'the count', 24, STRIP.tally, { bg: c.labelMuted, size: 14, align: 'left' });
    let px = 112;
    for (const tt of x.tallies) {
      const r = pill(ctx, c, `${tt.geno} ${TIMES}${tt.n}`, px, STRIP.tally, { bg: c[tt.info.col], size: 15, align: 'left' });
      px += r.w + 8;
    }
  }

  _drawFlowerVerdict(ctx, c, x) {
    if (!x.crossed) {
      if (x.cells.every((g) => g === x.cells[0])) {
        pill(ctx, c, 'four alike', SQ_BOX.x + SQ_BOX.w / 2, STRIP.verdict, { bg: c.warning, size: 15 });
      }
      pill(ctx, c, 'then cross two of the hybrids', 24, STRIP.hint, { bg: c.labelMuted, size: 14, align: 'left' });
      return;
    }
    const n = x.tallies.length;
    const col = n === 1 ? c.warning : c.good;
    const text = n === 1 ? `four ${SNAP.genotypes[x.cells[0]].flower}` : n === 3 ? 'one red, two pink, one white' : '1 : 2 : 1';
    const p = popAt(this._doneAge >= 0 ? this._doneAge : this.age, 0.1);
    pill(ctx, c, text, SQ_BOX.x + SQ_BOX.w / 2, STRIP.verdict, { bg: col, size: 16, ...(p || {}) });
    if (n === 3) pill(ctx, c, 'the reds and whites come back whole', 24, STRIP.hint, { bg: c.s5, size: 15, align: 'left' });
    else if (n === 1) pill(ctx, c, 'this is not blending', 24, STRIP.hint, { bg: c.labelMuted, size: 14, align: 'left' });
    else pill(ctx, c, 'one allele was hiding', 24, STRIP.hint, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  /** ABO: the square, a child's cell and its sugars, and the India key. */
  _drawBlood(ctx, c, t) {
    this._drawTitle(ctx, c, t, 'blood group', 'one gene, three alleles', c.s2);
    const x = this._cross;
    drawSquare(ctx, c, {
      spec: BLOOD, pa: this.pa, pb: this.pb, cells: x.cells, sel: x.sel, revealT: x.reveal,
      L: squareLayout(SQ_BOX, 1), t,
    });
    pill(ctx, c, 'the four children', SQ_BOX.x + SQ_BOX.w / 2, 398, { bg: c.s5, size: 15 });
    this._drawTally(ctx, c, t, x);
    this._drawBloodVerdict(ctx, c, x);
    this._drawBloodCell(ctx, c, t, x);
    this._drawIndiaKey(ctx, c);
  }

  _drawBloodVerdict(ctx, c, x) {
    if (!x.crossed) return;
    const p = popAt(this._doneAge >= 0 ? this._doneAge : this.age, 0.1);
    const t = x.tallies;
    const oo = t.some((tt) => tt.geno === 'OO');
    const fromA = this.pa === 'AO' && this.pb === 'AO' && oo;
    // The ratio is read off the tally, never assumed: AA x BB is four AB, and
    // AO x BO is four different children, so neither is 1 : 2 : 1. The counts
    // run in the case's own allele order (AA, AB, AO, BB, BO, OO), the order
    // the flower verdict above uses, so AB x AB reads 1 : 2 : 1 the way the
    // snapdrags read one red, two pink, one white. They drop to lowest terms:
    // AA x AO is two of each, which is 1 : 1.
    const order = Object.keys(BLOOD.genotypes);
    const counts = [...t].sort((a, b) => order.indexOf(a.geno) - order.indexOf(b.geno)).map((tt) => tt.n);
    const g = counts.reduce((a, b) => gcd(a, b));
    const text = fromA ? 'a group O child'
      : t.length === 1 ? `four ${BLOOD.genotypes[t[0].geno].group}`
        : counts.map((n) => n / g).join(' : ');
    pill(ctx, c, text, SQ_BOX.x + SQ_BOX.w / 2, STRIP.verdict, { bg: c.good, size: 16, ...(p || {}) });
    // And the sugars on the children, the same way: "both sugars show, fully"
    // is printed only when every child really does carry both.
    const labels = [...new Set(t.map((tt) => {
      const su = BLOOD.genotypes[tt.geno].sugars;
      return su.length === 0 ? 'none' : su.length === 2 ? 'both' : su.join('');
    }))];
    const hint = fromA ? 'from two group A parents'
      : labels.length === 1 ? BLOOD_HINT[labels[0]]
        : `sugars: ${labels.join(', ')}`;
    pill(ctx, c, hint, 24, STRIP.hint, { bg: fromA ? c.s5 : c.labelMuted, size: 15, align: 'left' });
  }

  /** A child's cell, and the sugar each allele put on it. */
  _drawBloodCell(ctx, c, t, x) {
    benchCard(ctx, c, INFO, c.s5, 'one child, at 1000x');
    const flipped = x.flipped >= 0;
    const geno = flipped ? x.cells[x.flipped] : 'AB';
    const info = BLOOD.genotypes[geno];
    const q = popAt(this._flipAge >= 0 ? this._flipAge : this.age, 0) || {};
    const bx = INFO.x + 198;
    pill(ctx, c, flipped ? geno : 'group AB', INFO.x + 50, INFO.y + 50, { bg: c.s5, size: 18, ...q });
    drawRedCell(ctx, c, INFO.x + 50, INFO.y + 108, 26, info.sugars, t, { ph: 0.3 });
    if (!flipped) {
      pill(ctx, c, 'tap a box, or press Flip', bx, INFO.y + 92, { bg: c.accent, size: 15 });
      pill(ctx, c, 'to see the sugars', bx, INFO.y + 120, { bg: c.accent, size: 15 });
      return;
    }
    if (!info.sugars.length) {
      pill(ctx, c, 'no sugar on it', bx, INFO.y + 60, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, 'group O', bx, INFO.y + 94, { bg: c.s5, size: 15 });
      pill(ctx, c, 'nothing for the body to attack', bx, INFO.y + 128, { bg: c.good, size: 13 });
      return;
    }
    info.sugars.forEach((k, i) => {
      drawSugarKey(ctx, c, bx - 84, INFO.y + 60 + i * 34, k);
      pill(ctx, c, `sugar ${k}`, bx - 70, INFO.y + 60 + i * 34, { bg: c[SUGAR[k].col], size: 15, align: 'left' });
    });
    const both = info.sugars.length > 1;
    pill(ctx, c, both ? 'both show, fully' : `group ${info.group}`, bx, INFO.y + 134,
      { bg: both ? c.good : c.s5, size: 15, ...q });
    pill(ctx, c, both ? 'codominance' : 'the other one hides', bx, INFO.y + 172,
      { bg: both ? c.good : c.labelMuted, size: 14 });
  }

  /** The real group shares for India, the one set of numbers the slide gives. */
  _drawIndiaKey(ctx, c) {
    benchCard(ctx, c, LOG, c.s2, `groups in India, of ${POP_BLOOD}`);
    const barY = LOG.y + 40, barH = 22;
    const inner = LOG.w - 32;
    let px = LOG.x + 16;
    for (const g of BLOOD.india) {
      const seg = inner * g.share;
      rr(ctx, px, barY, seg - 4, barH, 5);
      ctx.fillStyle = c[g.col];
      ctx.fill();
      const n = Math.round(g.share * POP_BLOOD);
      if (seg > 46) {
        ctx.fillStyle = c.bgDeep;
        ctx.font = font(c, 800, 14);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${g.group} ${n}`, px + (seg - 4) / 2, barY + barH / 2 + 1);
      }
      px += seg;
    }
    let lx = LOG.x + 16;
    for (const g of BLOOD.india) {
      const r = pill(ctx, c, `${g.group} ${Math.round(g.share * 100)}%`, lx, barY + 44,
        { bg: c[g.col], size: 14, align: 'left' });
      lx += r.w + 6;
    }
    pill(ctx, c, 'a transfusion must match', LOG.x + LOG.w - 16, barY + 74, { bg: c.good, size: 14, align: 'right' });
  }

  /** Height: the population chart, the gene picker, and the genes behind it. */
  _drawHeight(ctx, c, t) {
    this._drawTitle(ctx, c, t, 'height', 'many genes', c.s3);
    const m = this._height;
    drawHeightChart(ctx, c, m, CHART, {});
    pill(ctx, c, `${m.genes} gene${m.genes === 1 ? '' : 's'}`, CHART.x - 4, CHART.y - 18,
      { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `${m.genes * 2 + 1} possible heights`, CHART.x + CHART.w + 4, CHART.y - 18,
      { bg: c.good, size: 15, align: 'right' });
    drawGeneTabs(ctx, c, this.genes, t, TABS);

    // The genes behind the chart: two coins a gene, drawn as pairs.
    benchCard(ctx, c, { x: RACK.x - 6, y: RACK.y - 8, w: RACK.w + 12, h: RACK.h }, c.s5, null);
    pill(ctx, c, 'the genes behind it', RACK.x - 2, RACK.y + 12, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, `${POP_PEOPLE} people on the chart`, RACK.x + RACK.w + 2, RACK.y + 12,
      { bg: c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, 'from parent 1', RACK.x - 2, RACK.y + 56, { bg: c.labelMuted, size: 13, align: 'left' });
    pill(ctx, c, 'from parent 2', RACK.x - 2, RACK.y + 88, { bg: c.labelMuted, size: 13, align: 'left' });
    drawGeneRack(ctx, c, { x: RACK.x + 118, y: RACK.y + 58 }, m,
      { age: this.age, right: RACK.x + RACK.w + 2, align: 'right' });
    pill(ctx, c, '2 coins a gene', RACK.x + 118, RACK.y + 130, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'each T adds a little', RACK.x + RACK.w + 2, RACK.y + 130, { bg: c.s5, size: 14, align: 'right' });

    if (this._cross.crossed) {
      const p = popAt(this._doneAge >= 0 ? this._doneAge : this.age, 0.1);
      const text = m.genes === 1 ? 'three heights, one gene' : m.genes === 3 ? 'seven heights, three genes' : 'a hill, a hundred genes';
      pill(ctx, c, text, 24, STRIP.hint, { bg: m.genes === 100 ? c.good : c.s3, size: 16, ...p });
    } else {
      pill(ctx, c, 'cross two hybrids, then set 100 genes', 24, STRIP.hint,
        { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.03 * Math.sin(t * 4) });
    }
  }
}
