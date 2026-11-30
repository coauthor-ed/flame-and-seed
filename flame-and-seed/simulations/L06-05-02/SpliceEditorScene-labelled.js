/**
 * SpliceEditorScene-labelled - blk-l06-05-02-s03 (explain). The rule in four
 * beats, matching the slide's four paragraphs: the pieces that spell recipe are
 * exons and the stretches between them are introns, and a human gene has eight
 * or nine of those and they are often far longer; splicing is done by a machine
 * of small RNAs and proteins that reads the short sequences at the ends, loops
 * the intron out, cuts and joins, and the join has to land exactly or the frame
 * shifts; a cap and a tail of A's go on, and only then does the message leave
 * through a pore; and that is the whole rule in three chips.
 *
 * Beats (splitSteps() counts 4):
 *   0 Parts  - one gene as blocks, to scale: shaded exons, plain introns. The
 *              dial says how many junk stretches this gene has, and at eight
 *              or nine it is a human gene with far more junk than recipe.
 *   1 Cut    - the machine loops each junk stretch out in turn, cuts at both
 *              ends and glues; the frame is read in threes, and the join dial
 *              puts it one letter out so the words after it slip.
 *   2 Edits  - a cap on the front end, a tail of A's on the back, then the pore.
 *   3 Rule   - the whole thing in one picture, in three chips, with confetti.
 *
 * Canvas: blocks, a machine that lifts and joins, a message that streams
 * through a pore; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, rr, mix, alpha } from '../shared/StoryKit.js';
import {
  LAY, GENES, geneOf, keptOf, offByOne, frameOk, words, signsOf, copyLen, partsOf,
  drawBlocks, tagBlock, drawCopy, drawMessage, drawRuler, drawMachine,
  drawEnvelope, cutSpark, TAU,
} from './SpliceKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_PARTS = 0, S_CUT = 1, S_EDITS = 2, S_RULE = 3;

/** How many junk stretches the drawn gene has: 2, 5, 8 or 9. */
const STRETCHES = [2, 5, 8, 9];
/** One chip per count, each at its own x, so no chip changes text in place. */
const COUNT_CHIP = { 2: 176, 5: 250, 8: 324, 9: 398 };

/** The gene on show, gene 1, carries two junk stretches and the cut takes
 *  them in turn: lift one out, lift the next, and only then close the join. */
const N_JUNK = 2;
const CUT_LIFT = 0.6, CUT_JOIN = 0.4;
const CUT_STRIDE = CUT_LIFT + CUT_JOIN;   // one junk stretch, lifted and cleared
const T_JOIN = CUT_STRIDE * N_JUNK;       // the strip is clear of junk
const T_RULER = T_JOIN + CUT_JOIN + 1.0;  // ruler slides under, then rest
const EDIT_RUN = [0.0, 0.6, 1.5, 3.2];    // cap, tail, through the pore, rest

export class SpliceEditorSceneLabelled extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;             // this scene has no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'What a eukaryotic gene is made of. The pieces of a gene that spell recipe are exons, because they are ' +
    'expressed; the stretches between them, copied and then thrown away, are introns, because they sit in between. ' +
    'A typical human gene has eight or nine introns and they are often far longer than the exons, and the dial on ' +
    'this scene shows the gene getting longer in junk as the count goes up. Cutting the introns out and joining ' +
    'the exons is splicing, done by a machine of small RNAs and proteins that reads the short sequences at each ' +
    'intron\'s ends and one more mark further inside, loops the intron out, cuts and joins. The join has to land ' +
    'exactly, because a join one letter out shifts the frame and every word after it is read wrong. Then a cap ' +
    'goes on the front end and a tail of a ' +
    'couple of hundred A\'s on the back, and only a capped, tailed, spliced message is escorted out through a pore.';

  static CONTROLS = [
    { type: 'select', id: 'n', label: 'Junk stretches in this gene:', options: STRETCHES.map((v) => ({ value: String(v), label: String(v) })) },
    { type: 'button', id: 'play', label: 'Run it again' },
    { type: 'button', id: 'off', label: 'Join one letter off' },
  ];

  constructor(container, config) {
    super(container, config);
    this._n = 2;
    this._runT = 0;
    this._off = false;
    this._cheer = -1;
    this._cheered = false;
    this._mx = 300;
    this._my = 210;
  }

  enter() {
    this._runT = 0;
    this._cheer = -1;
    this._cheered = false;
    this._off = false;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (id === 'n') return this.stage !== S_PARTS;
    if (id === 'off') return this.stage !== S_CUT;
    return false;
  }

  getControlValue(id) {
    if (id === 'n') return String(this._n);
    if (id === 'off') return this._off;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'n') this._n = Math.max(1, Number(value) | 0);
    else if (id === 'play') { this._runT = 0; this._cheer = -1; this._cheered = false; }
    else if (id === 'off') this._off = !this._off;
    this.requestUiUpdate?.();
  }

  update(d) {
    const end = this._end();
    if (this._runT < end) this._runT += d;
    if (this.stage === S_RULE && this._runT >= end && !this._cheered) {
      this._cheered = true;
      this._cheer = 0;
      this.celebrate(LAY.pore.x, LAY.pore.y - 40, 30);
    }
    if (this._cheer >= 0) {
      this._cheer += d;
      if (this._cheer > 1.6) this._cheer = -1;
    }
    const [tx, ty] = this._stand();
    const k = 1 - Math.pow(0.002, d);
    this._mx += (tx - this._mx) * k;
    this._my += (ty - this._my) * k;
  }

  /** Where the machine stands: on the junk stretch it is working on, if any. */
  _stand() {
    if (this.stage !== S_CUT) return [300, this.stage === S_PARTS ? 300 : 214];
    const p = this._junk()[this._cutJ()];
    return [LAY.copy.x0 + ((p.a + p.b) / 2) * LAY.copy.pitch, 214];
  }

  /** The gene's junk stretches, and the one the cut is on at this moment. */
  _junk() { return partsOf(geneOf(0)).filter((p) => p.k === 'intron'); }
  _cutJ() { return Math.min(N_JUNK - 1, Math.max(0, Math.floor(this._runT / CUT_STRIDE))); }

  _end() {
    if (this.stage === S_CUT) return T_RULER;
    if (this.stage === S_EDITS || this.stage === S_RULE) return EDIT_RUN[3];
    return 1.6;
  }

  busy() {
    if (this._runT < this._end()) return true;
    if (this._cheer >= 0) return true;
    const [tx, ty] = this._stand();
    return Math.abs(this._mx - tx) > 0.6 || Math.abs(this._my - ty) > 0.6;
  }

  // -- Picture -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    rr(ctx, 12, 52, 600, 300, 34);
    ctx.fillStyle = mix(c.bgDeep, c.s5, 0.11);
    ctx.fill();

    if (this.stage === S_PARTS) this._parts(ctx, c, t);
    else this._machine(ctx, c, t);
  }

  /** Beat 0: one gene as blocks, to scale, with the two names on it. */
  _parts(ctx, c, t) {
    pill(ctx, c, 'exons and introns', 24, 26, { bg: c.s4, size: 15, align: 'left' });
    const parts = drawBlocks(ctx, c, { x: 44, y: 128, w: 536, h: 66, n: this._n });
    // a gene opens on a recipe piece, so the exon tag sits over the first block
    // and the junk-stretch tag over the one after it: the leaders do not cross
    const firstExon = parts.find((p) => p.k === 'exon');
    const firstJunk = parts.find((p) => p.k === 'intron');
    tagBlock(ctx, c, 150, 96, { x0: firstExon.x, x1: firstExon.x + firstExon.w, y0: 128 }, 'exon', c.s1);
    tagBlock(ctx, c, 336, 96, { x0: firstJunk.x, x1: firstJunk.x + firstJunk.w, y0: 128 }, 'intron', c.s6);

    const x = COUNT_CHIP[this._n] ?? 176;
    pill(ctx, c, `${this._n} junk stretches`, x, 244, { bg: c.accent, size: 15 });
    pill(ctx, c, 'a human gene: 8 or 9', 200, 300, { bg: c.s5, size: 15 });
    pill(ctx, c, 'exons: 15 letters', 448, 300, { bg: c.bgSurface, ink: c.label, size: 15 });
    if (this._n >= 8) {
      const p = popAt(this._runT, 0.3);
      if (p) pill(ctx, c, 'far more junk than recipe', 320, 356, { bg: c.warning, size: 15, ...p });
    }
    pill(ctx, c, 'every stretch is copied, then cut out', 320, 412, {
      bg: c.bgSurface, ink: c.labelMuted, size: 14,
    });
  }

  /** Beats 1-3: the copy, the machine, the message and the pore. */
  _machine(ctx, c, t) {
    const g = geneOf(0);
    const kept = keptOf(g);
    const cut = this.stage === S_CUT;
    const rt = this._runT;
    const end = this._end();
    const done = rt >= end;
    // the cut works down the junk stretches; the ones already lifted out stay
    // out, so the pre-mRNA never un-splices itself on a later beat
    const jNow = cut ? this._cutJ() : -1;
    const seg = cut ? rt - jNow * CUT_STRIDE : 0;
    const lift = cut ? Math.max(0, Math.min(1, seg / CUT_LIFT)) : (done ? 1 : 0);
    const join = cut ? Math.max(0, Math.min(1, (rt - T_JOIN) / CUT_JOIN)) : (done ? 1 : 0);
    const gone = [];
    for (let j = 0; j < N_JUNK; j++) gone.push(!cut || j < jNow);
    const msg = this._off ? offByOne(kept, 1) : kept;
    const shown = cut ? Math.round(msg.length * join) : msg.length;
    const capT = this.stage === S_CUT ? 0 : Math.max(0, Math.min(1, (rt - EDIT_RUN[0]) / (EDIT_RUN[1] - EDIT_RUN[0])));
    const tailT = this.stage === S_CUT ? 0 : Math.max(0, Math.min(1, (rt - EDIT_RUN[1]) / (EDIT_RUN[2] - EDIT_RUN[1])));
    const dx = this.stage === S_CUT ? 0
      : Math.max(0, (rt - EDIT_RUN[2]) / (EDIT_RUN[3] - EDIT_RUN[2])) * (LAY.wall.x0 - 2 - LAY.msg.x0 - 14);

    pill(ctx, c, ['the machine', 'two more edits', 'the whole rule'][this.stage - 1], 24, 26, { bg: c.s4, size: 15, align: 'left' });

    drawCopy(ctx, c, g, { y: 118, cut: jNow, lift, gone, found: [true, true, true, true] });
    if (cut && seg < CUT_LIFT) cutSpark(ctx, c, this._mx, 154, seg / CUT_LIFT);

    // the joined message, exact or one letter out
    drawMessage(ctx, c, msg, {
      y: 286, n: this.stage === S_CUT ? shown : msg.length,
      cap: capT > 0, capT, tail: tailT > 0, tailT, tailN: LAY.tail.n, dx,
    });
    if (this.stage === S_CUT) {
      const u = Math.max(0, Math.min(1, (rt - T_JOIN - CUT_JOIN) / (T_RULER - T_JOIN - CUT_JOIN)));
      if (u > 0) drawRuler(ctx, c, msg.length, { y: 326, alpha: u, shift: this._off ? 1 : 0, dx: 0 });
    } else {
      drawRuler(ctx, c, msg.length, { y: 326, shift: this._off ? 1 : 0, dx });
    }
    drawEnvelope(ctx, c, { t, open: Math.min(1, dx / 40) });

    drawMachine(ctx, c, this._mx, this._my, t, {
      mood: cut && !done ? 'work' : 'happy',
      close: cut ? Math.max(0, 1 - Math.abs(rt - 0.55) * 3) : 0,
      glue: cut ? Math.max(0, Math.min(1, (rt - 0.8) * 2.2)) : 1,
    });

    if (dx > 40) {
      const p = popAt(Math.min(1, (dx - 40) / 60), 0);
      if (p) pill(ctx, c, 'out', LAY.pore.x, LAY.pore.y + 54, { bg: c.good, size: 14, ...p });
    }

    this._say(ctx, c);
  }

  /** The one line of chips this beat is about, each at its own x. */
  _say(ctx, c) {
    if (this.stage === S_CUT) {
      if (this._off) {
        pill(ctx, c, 'join one letter off', 178, 366, { bg: c.bad, size: 15 });
        pill(ctx, c, 'frame broken', 424, 366, { bg: c.warning, size: 15 });
      } else {
        pill(ctx, c, `frame: ${words(keptOf(geneOf(0)).length)} words`, 200, 366, { bg: c.good, size: 15 });
      }
      return;
    }
    if (this.stage === S_EDITS) {
      pill(ctx, c, 'cap: one modified G', 200, 366, { bg: c.s3, size: 15 });
      pill(ctx, c, "tail: ~200 A's", 400, 366, { bg: c.s2, size: 15 });
      return;
    }
    const done = this._runT >= this._end();
    const p = done ? popAt(this._runT, this._end()) : null;
    if (!p) return;
    pill(ctx, c, 'introns out, exons joined', 190, 366, { bg: c.s1, size: 15, ...p });
    pill(ctx, c, 'capped and tailed', 400, 366, { bg: c.s3, size: 15, ...p });
    pill(ctx, c, 'out through the pore', 470, 404, { bg: c.good, size: 15, ...p });
  }
}
