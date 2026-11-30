/**
 * NucleotideBuilderScene-labelled - blk-l04-06-02-s03 (explain). The five flat
 * rings one at a time, close up: what a base is, what a nucleotide is made
 * of, the small groups on the edges that differ from base to base, the
 * three-phosphate tail from yesterday, and the three sentences the lesson
 * ends on. Every beat keeps one live control, so the key moment can be
 * replayed with a different base instead of played as a slideshow.
 *
 * Beats (splitSteps() counts 5):
 *   0 Bases  - the five rings in two sizes, one of them close up: how many ring
 *              nitrogens it has, and that they take a hydrogen ion.
 *   1 Unit   - the three pieces, one unit, a label on each; five of them in a
 *              row underneath. Control: take it apart / build it again.
 *   2 Groups - the same edge on a different base: an amine here, a carbon-oxygen
 *              double bond there, thymine's extra carbon on that one, and the
 *              hydroxyls on the sugar beside it.
 *   3 Tail   - the three-phosphate tail from yesterday; let the end one go and
 *              watch the fall it was carrying.
 *   4 Nails  - the three things the lesson ends on, one card each.
 *
 * Canvas: pieces fly together and fly apart, the end phosphate drops away;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, rr, font, drawCard, mix, darken, alpha, leader, outBack,
  BASES, CODES, baseOf, nameFor, sizeLabel, ringNs, groupsOf,
  drawBase, drawPhosphate, drawNucleotide, drawUnit, drawTag, drawMat,
  drawBenchBackdrop, drawStateChip, drawNamePlate, pHome, TAIL, baseHome,
} from './NucleotideKit.js';

const S_BASES = 0, S_UNIT = 1, S_GROUPS = 2, S_TAIL = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_BASES, dwellMs: null }],
  [{ idx: S_UNIT, dwellMs: null }],
  [{ idx: S_GROUPS, dwellMs: null }],
  [{ idx: S_TAIL, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

// Beat 0: the row of five, and the one ring close up beside its own card.
const ROW = { y: 128, s: 24, x0: 104, dx: 118 };
const BIG = { x: 196, y: 336, s: 42 };
const BCARD = { x: 372, y: 214, w: 236, h: 236 };
// Beat 1: the three pieces, and the five units underneath.
const UNIT = { x: 262, y: 268, s: 28 };
const FIVE = { y: 418, dx: 100, x0: 130, s: 10 };
// Beat 2: one joined unit, close enough to read the groups on its edge.
const GROUPED = { x: 292, y: 336, s: 40 };
const GCARD = { x: 430, y: 200, w: 214, h: 240 };
// Beat 3: the tail, its readout, and the name under it.
const TAILU = { x: 196, y: 300, s: 30 };
const TCARD = { x: 424, y: 196, w: 200, h: 120 };
const PLATE = { x: 424, y: 372, w: 240 };
// Beat 4: the three things the lesson ends on.
const NAIL = [
  { x: 40, w: 180, chip: 'a nucleotide', col: 's5' },
  { x: 250, w: 180, chip: 'five, two sizes', col: 's3' },
  { x: 460, w: 180, chip: 'a stored fall', col: 's2' },
];
const NAIL_Y = 128;
const NAIL_H = 250;

export class NucleotideBuilderSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The five flat rings that are bases. Adenine and guanine are two fused rings, cytosine, uracil and thymine are ' +
    'one ring, and thymine is uracil with one extra carbon on the ring. Four nitrogens in the ring means adenine ' +
    'or guanine; two means cytosine, uracil or thymine. A ring, a sugar and a phosphate are one nucleotide, and ' +
    'five bases give five nucleotides. Each base carries small groups on its edge, an amine, a carbon-oxygen ' +
    'double bond, and the extra carbon on thymine, and where they sit differs from base to base; the hydroxyls are ' +
    'on the sugar. Add two more phosphates and the tail is the stored fall from the last lesson: let the end ' +
    'phosphate go and the tail drops from three phosphates to two.';

  static CONTROLS = [
    {
      type: 'select', id: 'base', label: 'Base:',
      options: BASES.map((b) => ({ value: b.code, label: `${b.code}   ${b.name}` })),
    },
    { type: 'button', id: 'build', label: 'Take it apart' },
    { type: 'button', id: 'spend', label: 'Let the end one go' },
    { type: 'button', id: 'reveal', label: 'Say it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._code = 'A';
    this._k = 1;          // 0 = in pieces, 1 = joined
    this._fly = null;     // the released end phosphate
    this._spark = 0;
    this._done = -1;      // seconds since the three pieces landed
    this._said = 0;
    this._cheered = false;
  }

  async setup() {
    await super.setup();
    this._code = 'A';
    this._k = 1;
    this._fly = null;
    this._spark = 0;
    this._done = -1;
    this._said = 0;
    this._cheered = false;
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'build') return this.stage !== S_UNIT;
    if (id === 'spend') return this.stage !== S_TAIL;
    if (id === 'reveal') return this.stage !== S_NAILS;
    return this.stage === S_NAILS;
  }

  isControlDisabled() {
    return this._k < 1 || (this._fly != null && this._fly < 1);
  }

  getControlValue(id) {
    return id === 'base' ? this._code : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'base') { this._code = value; this._fly = null; this._spark = 0; }
    else if (id === 'build') { this._k = this._k > 0.5 ? 0 : 1; this._done = -1; this._cheered = false; }
    else if (id === 'spend') { if (this._fly == null) this._fly = 0; }
    else if (id === 'reveal') this._said = 0;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_BASES) {
      for (let i = 0; i < BASES.length; i++) {
        if (Math.abs(p.x - rowX(i)) < 52 && Math.abs(p.y - ROW.y) < 62) {
          this._code = CODES[i];
          this.requestUiUpdate?.();
          return;
        }
      }
    }
  }

  // -- the model --------------------------------------------------------------

  enter() {
    this._said = 0;
    // The landing is timed from the moment the unit beat opens, not from
    // whatever the last update() managed to run. A scene mounted straight onto
    // the beat starts at rest, so waiting for update() to notice the pieces are
    // already joined would leave the chip and its burst unplayed.
    this._done = -1;
    this._cheered = false;
    if (this.stage === S_UNIT && this._k >= 1) this._done = 0;
  }

  update(d) {
    if (this._k < 1) this._k = Math.min(1, this._k + d / 1.5);
    if (this._said < 1.3) this._said = Math.min(1.3, this._said + d);   // the closing pop, then it rests
    if (this._k >= 1 && this.stage === S_UNIT && this._done < 0) this._done = 0;
    if (this._done >= 0) this._done = Math.min(1.4, this._done + d);
    if (this._fly != null && this._fly < 1) {
      this._fly = Math.min(1, this._fly + d / 1.2);
      this._spark = Math.min(1, this._spark + d * 1.6);
    }
    if (this._done >= 0 && !this._cheered) {
      this._cheered = true;
      this.celebrate(UNIT.x + 20, UNIT.y - 50, 28);
    }
  }

  busy() {
    return this._k < 1 || (this._fly != null && this._fly < 1) || (this._done >= 0 && this._done < 1.4);
  }

  // -- paint ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBenchBackdrop(ctx, c, { bench: 470 });
    if (this.stage === S_BASES) this._drawBases(ctx, c, t);
    else if (this.stage === S_UNIT) this._drawUnit(ctx, c, t);
    else if (this.stage === S_GROUPS) this._drawGroups(ctx, c, t);
    else if (this.stage === S_TAIL) this._drawTail(ctx, c, t);
    else this._drawNails(ctx, c, t);
  }

  /** Beat 0: five rings, and one of them close enough to count its nitrogens. */
  _drawBases(ctx, c, t) {
    drawMat(ctx, c, 60, 78, 560, 148);
    drawStateChip(ctx, c, 'the five flat rings', c.s5);
    pill(ctx, c, 'tap a ring to look at it', W - 20, 32, {
      bg: c.accent, size: 15, align: 'right', scale: 1 + 0.04 * Math.sin(t * 5),
    });
    for (let i = 0; i < BASES.length; i++) {
      const b = BASES[i];
      const x = rowX(i);
      const lit = this._code === b.code;
      rr(ctx, x - 50, ROW.y - 46, 100, 92, 12);
      ctx.fillStyle = lit ? mix(c.bgSurface, c[b.col], 0.3) : mix(c.bgSurface, c[b.col], 0.1);
      ctx.fill();
      if (lit) {
        ctx.strokeStyle = c[b.col];
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawBase(ctx, c, { code: b.code, x, y: ROW.y, s: ROW.s * (lit ? 1.15 : 1), t, k: 1, hot: lit });
      pill(ctx, c, b.code, x, ROW.y + 62, { bg: c[b.col], size: 15 });
    }
    drawMat(ctx, c, 60, 240, 560, 220);
    const b = baseOf(this._code);
    drawBase(ctx, c, { code: b.code, x: BIG.x, y: BIG.y, s: BIG.s, t, k: 1, hot: true });
    // a leader from the leftmost ring nitrogen to the chip that says what it does
    const nAt = b.ring.atoms.filter((a) => a.el === 'N').sort((p, q) => p.x - q.x)[0];
    const nx = BIG.x + nAt.x * BIG.s, ny = BIG.y + nAt.y * BIG.s;
    const p = popAt(this.age, 0.5);
    if (p) {
      leader(ctx, nx - 6, ny + 16, BIG.x - 46, 418, c.warning, 0.9);
      pill(ctx, c, 'takes a hydrogen ion', BIG.x, 440, { bg: c.warning, size: 15, ...p });
    }
    drawCard(ctx, c, BCARD.x, BCARD.y, BCARD.w, BCARD.h);
    pill(ctx, c, `${b.code}  ${b.name}`, BCARD.x + 12, BCARD.y, { bg: c[b.col], ink: c.bgDeep, size: 15, align: 'left' });
    const rows = [
      [sizeLabel(b.code), c.s3],
      [`${ringNs(b.code)} nitrogens`, c.s1],
      ['flat: one plane', c.s5],
    ];
    rows.forEach(([txt, col], i) => {
      const y = BCARD.y + 118 + i * 44;
      rr(ctx, BCARD.x + 12, y - 16, BCARD.w - 24, 32, 8);
      ctx.fillStyle = mix(c.bgSurface, col, 0.24);
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, BCARD.x + 24, y + 1);
    });
  }

  /** Beat 1: the three pieces, one unit, and five of them in a row. */
  _drawUnit(ctx, c, t) {
    drawMat(ctx, c, 60, 140, 560, 196);
    drawStateChip(ctx, c, 'three pieces', c.s5);
    const p = popAt(this.age, 0.4);
    if (p) pill(ctx, c, 'a base on one side, a phosphate on the other', W / 2, 92, { bg: c.raised, ink: c.label, size: 15, ...p });
    const a = Math.max(0, Math.min(1, (this._k - 0.72) / 0.28));
    drawNucleotide(ctx, c, {
      code: this._code, nP: 1, x: UNIT.x, y: UNIT.y, s: UNIT.s, t,
      k: { base: this._k, sugar: 1, p: [1] }, charge: true, face: 'happy',
    });
    if (a > 0) {
      const bh = baseHome(this._code);
      leader(ctx, UNIT.x + bh.x * UNIT.s - 24, UNIT.y + bh.y * UNIT.s, 128, 178, c.s4, a);
      pill(ctx, c, 'base', 108, 168, { bg: c.s4, size: 15, alpha: a });
      leader(ctx, UNIT.x - UNIT.s, UNIT.y + 4, 130, 306, c.s5, a);
      pill(ctx, c, 'sugar', 112, 316, { bg: c.s5, size: 15, alpha: a });
      leader(ctx, UNIT.x + TAIL.p1.x * UNIT.s, UNIT.y + TAIL.p1.y * UNIT.s, 424, 214, c.s2, a);
      pill(ctx, c, 'phosphate', 486, 206, { bg: c.s2, size: 15, alpha: a });
    }
    if (this._done >= 0) {
      const d = popAt(this._done, 0);
      if (d) pill(ctx, c, 'three pieces, one unit', 340, 128, { bg: c.good, size: 15, ...d });
    }
    // five of them, one per base
    drawMat(ctx, c, 60, 348, 560, 112);
    pill(ctx, c, 'five bases, five nucleotides', 84, 362, { bg: c.raised, ink: c.label, size: 15, align: 'left' });
    for (let i = 0; i < BASES.length; i++) {
      const x = FIVE.x0 + i * FIVE.dx;
      drawUnit(ctx, c, x, FIVE.y, FIVE.s, CODES[i], { t, k: 1, face: 'happy' });
      pill(ctx, c, CODES[i], x, FIVE.y + 34, { bg: c[baseOf(CODES[i]).col], size: 14 });
    }
  }

  /** Beat 2: the small groups on the edge, and where they sit. */
  _drawGroups(ctx, c, t) {
    drawMat(ctx, c, 60, 140, 560, 310);
    drawStateChip(ctx, c, 'the small groups', c.s7);
    const b = baseOf(this._code);
    const p = popAt(this.age, 0.4);
    if (p) pill(ctx, c, 'the same kinds of group, in different places', W / 2, 92, { bg: c.raised, ink: c.label, size: 15, ...p });
    drawNucleotide(ctx, c, {
      code: b.code, nP: 0, x: GROUPED.x, y: GROUPED.y, s: GROUPED.s, t,
      k: { base: 1, sugar: 1, p: [] }, groups: true, face: 'happy',
    });
    pill(ctx, c, `${groupsOf(b.code).length} on this base`, GROUPED.x, 440, { bg: c.warning, size: 15 });
    // what each kind is called, once: the three kinds a base carries, in the
    // colours their tags are drawn in (the sugar's own are below, on the ring)
    drawCard(ctx, c, GCARD.x, GCARD.y, GCARD.w, GCARD.h);
    pill(ctx, c, 'the three kinds', GCARD.x + 12, GCARD.y, { bg: c.labelMuted, size: 14, align: 'left' });
    const kinds = [['NH2', 'amine', 's7'], ['O', 'C=O bond', 's6'], ['CH3', 'methyl', 's3']];
    kinds.forEach(([tag, name, col], i) => {
      const y = GCARD.y + 52 + i * 52;
      drawTag(ctx, c, tag, GCARD.x + 34, y, { size: 14, bg: c[col] });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, GCARD.x + 60, y + 1);
    });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('hydroxyls sit on the sugar', GCARD.x + GCARD.w / 2, GCARD.y + GCARD.h - 26);
  }

  /** Beat 3: the crowded tail, and the fall when the end one lets go. */
  _drawTail(ctx, c, t) {
    drawMat(ctx, c, 60, 140, 340, 300);
    drawStateChip(ctx, c, 'the tail from yesterday', c.s2);
    const p = popAt(this.age, 0.4);
    if (p) pill(ctx, c, 'two more phosphates on the one that was there', W / 2, 92, { bg: c.raised, ink: c.label, size: 15, ...p });
    const flying = this._fly != null && this._fly > 0;
    const n = flying ? 2 : 3;
    drawNucleotide(ctx, c, {
      code: this._code, nP: n, x: TAILU.x, y: TAILU.y, s: TAILU.s, t,
      k: { base: 1, sugar: 1, p: [1, 1, 1] }, charge: true, face: 'happy',
    });
    if (flying) {
      const f = outBack(this._fly);
      const h = pHome(3);
      const px = TAILU.x + h.x * TAILU.s;
      const py = TAILU.y + h.y * TAILU.s - 165 * f;
      drawPhosphate(ctx, c, {
        x: px, y: py, s: TAILU.s, k: 1, left: false, charge: false, alpha: 1 - Math.min(1, this._fly * 1.5),
      });
      for (let i = 0; i < 8; i++) {
        const a = i * 1.7 + f * 2.4;
        const r = 12 + f * 28;
        ctx.beginPath();
        ctx.arc(px + Math.cos(a) * r, py + Math.sin(a) * r, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? c.warning : c.good;
        ctx.fill();
      }
      if (this._fly >= 1) {
        const s2 = popAt(this._spark, 0);
        if (s2) pill(ctx, c, 'a stored fall', 230, 168, { bg: c.good, size: 16, ...s2 });
      }
    } else {
      pill(ctx, c, 'three negatives, crowded', 230, 168, { bg: c.warning, size: 15 });
    }
    drawCard(ctx, c, TCARD.x, TCARD.y, TCARD.w, TCARD.h);
    pill(ctx, c, 'the tail', TCARD.x + 12, TCARD.y, { bg: c.labelMuted, size: 14, align: 'left' });
    const rows = [['phosphates on it', String(n)], ['tail height', flying ? 'dropped' : 'high']];
    rows.forEach(([k, v], i) => {
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(k, TCARD.x + 14, TCARD.y + 62 + i * 34);
      ctx.textAlign = 'right';
      ctx.fillText(v, TCARD.x + TCARD.w - 14, TCARD.y + 62 + i * 34);
    });
    drawNamePlate(ctx, c, PLATE.x, PLATE.y, PLATE.w, nameFor(this._code, n), {
      col: c.good, sub: flying ? 'the end phosphate has gone' : 'three phosphates on it',
    });
  }

  /** Beat 4: the three things the lesson ends on. */
  _drawNails(ctx, c, t) {
    drawMat(ctx, c, 32, 84, 616, 372);
    drawStateChip(ctx, c, 'what the lesson ends on', c.s5);
    if (this._said < 0.9) pill(ctx, c, 'tap to say it again', W - 20, 32, {
      bg: c.accent, size: 15, align: 'right', scale: 1 + 0.04 * Math.sin(t * 5),
    });
    NAIL.forEach((n, i) => {
      const a = this._said > i * 0.3 ? 1 : 0.4;
      rr(ctx, n.x, NAIL_Y + 5, n.w, NAIL_H, 13);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, n.x, NAIL_Y, n.w, NAIL_H, 13);
      ctx.fillStyle = mix(c.bgSurface, c[n.col], 0.1 + 0.16 * a);
      ctx.fill();
      ctx.strokeStyle = alpha(c[n.col], 0.45 + 0.5 * a);
      ctx.lineWidth = 3;
      ctx.stroke();
      const mx = n.x + n.w / 2, my = NAIL_Y + 96;
      if (i === 0) drawUnit(ctx, c, mx - 16, my, 22, this._code, { t, k: 1, alpha: a });
      else if (i === 1) {
        for (let j = 0; j < 5; j++) {
          drawBase(ctx, c, { code: CODES[j], x: mx - 64 + j * 32, y: my, s: 13, t, k: 1, alpha: a });
        }
      } else {
        for (let j = 0; j < 3; j++) {
          drawPhosphate(ctx, c, {
            x: mx - 44 + j * 44, y: my, s: 20, k: 1, left: j === 0, charge: j === 2, alpha: a,
          });
        }
      }
      pill(ctx, c, n.chip, mx, NAIL_Y + 210, { bg: c[n.col], size: 15, alpha: a });
    });
    const p = popAt(this._said, 1);
    if (p) pill(ctx, c, 'base, sugar, phosphate', W / 2, 430, { bg: c.good, size: 16, ...p });
  }
}

function rowX(i) {
  return ROW.x0 + i * ROW.dx;
}
