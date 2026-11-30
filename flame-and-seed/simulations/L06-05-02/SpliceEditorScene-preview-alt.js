/**
 * SpliceEditorScene-preview-alt - blk-l06-05-02-s05 (what-if). Kabir cuts an
 * exon out on purpose and the sim agrees with him: sometimes that is the plan.
 * The learner must commit to a prediction before the dial appears, then turn it
 * and watch the message come out one recipe piece shorter. The sim stops there
 * and says so: held for tomorrow, because whether that is a broken protein or a
 * different one is tomorrow's lesson.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - the copy with Kabir's shears on the middle recipe piece, and the
 *              question: a broken protein, or a different one? No controls at
 *              all; the learner taps one of the two answers instead.
 *   1 run   - the dial. OFF splices all three recipe pieces, fifteen letters,
 *              five words. ON leaves the middle one out: nine letters, three
 *              words, the frame still whole. The sim holds the verdict.
 *   2 nails - the result stays, the dial is still live, and two chips land:
 *              splicing can be a choice, and the answer is held for tomorrow.
 *
 * Canvas: the message losing a recipe piece and re-reading in threes, with the
 * pore waiting. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, rr, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAY, geneOf, keptOf, partsOf, drawCopy, drawMessage, drawRuler, drawMachine,
  drawShears, drawDial, dialAt, drawProtein, mark, TAU,
} from './SpliceKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** What the learner can say a skipped recipe piece does. */
const PICKS = [
  { key: 'broken', text: 'a broken protein' },
  { key: 'other', text: 'a different one' },
];
const CARDS = [
  { x: 130, y: 430, w: 210, h: 62 },
  { x: 360, y: 430, w: 210, h: 62 },
];
const DIAL = { x: 600, y: 330, r: 42 };
const KABIR = { x: 456, y: 372, s: 0.62 };
const MACH = { y: 152 };
/** The middle recipe piece: six letters, indices 6..11 of the message. */
const SKIP_A = 6, SKIP_N = 6;
const DROP_S = 0.7;
const PROTEIN = { x: 140, y: 344, r: 48 };
const ROWS = { copy: 96, msg: 226, ruler: 268 };

/** The recipe piece Kabir takes out, as a stretch of the copy: the second exon
 *  of gene 1, so the ring lands on letters and not on a message index. */
function skippedPart() { return partsOf(geneOf(0)).filter((p) => p.k === 'exon')[1]; }
/** Its centre on the copy row, which is where the ring and the shears go: the
 *  middle of its own letters, a..b - 1, so the ring hugs the piece. */
function skippedX() {
  const e = skippedPart();
  return LAY.copy.x0 + ((e.a + e.b - 1) / 2) * LAY.copy.pitch;
}
/** Half-width of the ring: first letter to last, plus half a tile, so it hugs
 *  the piece instead of spilling onto the junk stretch either side of it. */
function ringR() { const e = skippedPart(); return ((e.b - e.a - 1) * LAY.copy.pitch) / 2 + LAY.copy.w / 2; }

export class SpliceEditorScenePreviewAlt extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;             // no Lens card on this slide
  static DRAGGABLE = true;            // the learner turns the dial with a finger
  static ARIA_LABEL =
    'Kabir cuts one recipe piece out on purpose. Before anything runs you are asked whether the result is a broken ' +
    'protein or a different one. With the dial off, all three recipe pieces are spliced: fifteen letters, five words ' +
    'of three. With the dial on, the machine skips the middle piece and the message comes out nine letters long, ' +
    'three whole words, so the frame still reads. That is all the sim will say: whether the shorter message makes a ' +
    'broken protein or a different one is held for tomorrow, because tomorrow\'s lesson is that splicing can be a ' +
    'choice and not just a clean-up.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's skip: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's skip: ON", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._u = 0;
    this._pick = null;
    this._dialled = false;
    this._drop = -1;        // seconds into the piece being taken out
    this._cheer = -1;
    this._mx = 300;
    this._my = 300;
  }

  enter(stage) {
    this._drop = -1;
    this._cheer = -1;
    this._mx = 300;
    this._my = MACH.y;
    // the nails beat has to open on the result, not on an untouched dial
    this._u = stage === S_NAILS ? 1 : 0;
    this.mode = this._u > 0.5 ? 'on' : 'off';
    this._dialled = stage === S_NAILS;
    this._place(stage);
    this.requestUiUpdate?.();
  }

  _place(stage) {
    // on the setup beat the machine stands on the piece Kabir is cutting, which
    // is the same stretch the ring and the shears are drawn over
    this._tx = stage === S_SETUP
      ? skippedX()
      : this._u > 0.5 ? LAY.msg.x0 + 40 : LAY.msg.x0 + 170;
    this._ty = MACH.y;
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  getControlValue(id) { return id === 'on' ? this._u : undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') this._turn(id === 'on' ? 1 : 0);
    this.requestUiUpdate?.();
  }

  _turn(u) {
    const was = this._u > 0.5;
    this._u = Math.max(0, Math.min(1, u));
    this.mode = this._u > 0.5 ? 'on' : 'off';
    this._dialled = true;
    if (this._u > 0.5 && !was) {
      this._drop = 0;
      if (this._cheer < 0) { this._cheer = 0; this.celebrate(LAY.msg.x0 + 60, LAY.msg.y - 40, 24); }
    }
    if (this._u <= 0.5 && was) this._drop = -1;
    this._place(this.stage);
  }

  pointerDown(p) {
    if (this.stage === S_SETUP) {
      const k = CARDS.findIndex((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
      if (k >= 0) { this._pick = PICKS[k].key; this.requestUiUpdate?.(); }
      return;
    }
    const d = dialAt(p, DIAL.x, DIAL.y, DIAL.r);
    if (d >= 0) { this._dragging = true; this._dragTo(p.x); return; }
  }

  pointerMove(p) {
    if (this._dragging) this._dragTo(p.x);
    return false;
  }

  pointerUp(p) {
    if (this._dragging) { this._dragTo(p.x); this._dragging = false; }
  }

  _dragTo(x) {
    const u = (x - (DIAL.x - DIAL.r - 22)) / (2 * (DIAL.r + 22));
    const want = u > 0.5 ? 1 : 0;
    if (want !== (this._u > 0.5 ? 1 : 0)) { this._turn(want); this.requestUiUpdate?.(); }
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._drop >= 0) { this._drop += d; if (this._drop > DROP_S) this._drop = -1; }
    if (this._cheer >= 0) { this._cheer += d; if (this._cheer > 1.6) this._cheer = -1; }
    const k = 1 - Math.pow(0.002, d);
    this._mx += (this._tx - this._mx) * k;
    this._my += (this._ty - this._my) * k;
  }

  busy() {
    return (this._drop >= 0)
      || (this._cheer >= 0)
      || Math.abs(this._tx - this._mx) > 0.6
      || Math.abs(this._ty - this._my) > 0.6;
  }

  /** The message on show: all three recipe pieces, or the middle one skipped. */
  get _kept() { return keptOf(geneOf(0)); }
  get _skipping() { return this._u > 0.5; }

  // -- Picture -----------------------------------------------------------------

  draw(ctx, c, t) {
    const kept = this._kept;
    const drop = this._drop >= 0 ? Math.min(1, this._drop / DROP_S) : (this._skipping ? 1 : 0);
    drawWall(ctx, c);
    rr(ctx, 12, 52, 600, 300, 34);
    ctx.fillStyle = mix(c.bgDeep, c.s5, 0.11);
    ctx.fill();

    pill(ctx, c, ['Kabir has an idea', 'turn the dial', 'what it nails'][this.stage],
      24, 26, { bg: c.s4, size: 15, align: 'left' });
    pill(ctx, c, 'the copy', 24, 58, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'the message', 24, 194, { bg: c.labelMuted, size: 14, align: 'left' });

    // the copy, with the middle recipe piece ringed while Kabir is on it
    drawCopy(ctx, c, geneOf(0), { y: ROWS.copy, found: [false, false, false, false] });
    if (this.stage === S_SETUP) {
      const mx0 = skippedX();
      ctx.save();
      ctx.strokeStyle = c.flame;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(mx0, ROWS.copy, ringR(), 26, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
      drawShears(ctx, c, mx0 + ringR() + 30, ROWS.copy - 24, 0.25 + 0.2 * Math.sin(t * 3));
    }

    // the message: fifteen letters, or the middle six taken out
    // The middle six letters go, and what is left closes up. It has to happen
    // in three beats - letters out, a blank beat, letters in - because a column
    // that holds one letter and then another in the same few frames is read as
    // two labels on top of each other.
    const sk = this._drop >= 0 ? this._drop : (this._skipping ? DROP_S : -1);
    const OUT = 0.2, BLANK = 0.3;
    const short = kept.slice(0, SKIP_A) + kept.slice(SKIP_A + SKIP_N);
    let shown = kept;
    let fade = null;
    if (sk >= 0 && sk < OUT) {
      const u = 1 - sk / OUT;
      fade = () => u;
    } else if (sk >= OUT && sk < OUT + BLANK) {
      shown = '';
      fade = null;
    } else if (sk >= OUT + BLANK) {
      shown = short;
      const u = Math.min(1, (sk - OUT - BLANK) / 0.2);
      fade = (i) => (i < SKIP_A ? 1 : u);
    }
    drawMessage(ctx, c, shown || ' ', { y: ROWS.msg, n: shown.length, cap: shown.length > 0, capT: shown.length ? 1 : 0, tailN: 0, fade });
    const rest = !(sk >= 0 && sk < DROP_S);
    drawRuler(ctx, c, shown.length || 1, { y: ROWS.ruler, alpha: rest ? 1 : 0 });
    if (sk < 0 || sk >= DROP_S) {
      pill(ctx, c, this._skipping ? '3 words' : '5 words', 490, ROWS.ruler, { bg: c.good, size: 15 });
    }
    if (sk < 0 || sk >= DROP_S) {
      pill(ctx, c, this._skipping ? '9 letters out' : '15 letters', 490, ROWS.msg, {
        bg: this._skipping ? c.accent : c.bgSurface, ink: this._skipping ? undefined : c.label, size: 15,
      });
    }
    if (sk >= OUT + BLANK) {
      const p = popAt(sk - OUT - BLANK, 0);
      if (p) pill(ctx, c, '6 letters out', 390, 196, { bg: c.accent, size: 15, ...p });
    }
    if (this._pick) {
      const o = PICKS.find((q) => q.key === this._pick);
      pill(ctx, c, `your pick: ${o.text}`, 300, 296, { bg: c.bgSurface, ink: c.label, size: 15 });
    }

    // the protein it would make, and the sim's refusal to say
    drawProtein(ctx, c, PROTEIN.x, PROTEIN.y, PROTEIN.r, t, { col: c.s4, phase: 1.2 });
    pill(ctx, c, '?', PROTEIN.x, PROTEIN.y, { bg: c.warning, size: 19, display: true });
    pill(ctx, c, 'held for tomorrow', PROTEIN.x, 404, { bg: c.s5, size: 15 });

    drawMachine(ctx, c, this._mx, this._my, t, {
      mood: this._skipping ? 'happy' : this.stage === S_SETUP ? 'scan' : 'work',
      close: this._drop >= 0 ? Math.max(0, 1 - Math.abs(this._drop - 0.35) * 3) : 0,
      glue: this._drop >= 0 ? Math.max(0, Math.min(1, (this._drop - 0.5) * 3)) : 0,
    });

    if (this.stage === S_SETUP) this._setup(ctx, c, t);
    else this._dial(ctx, c, t);
  }

  /** The setup beat: Kabir, his shears on a recipe piece, and the question. */
  _setup(ctx, c, t) {
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, 'proud', t);
    if (!this._pick) {
      const p = popAt(this.age, 0.3);
      if (p) pill(ctx, c, 'predict first', 300, 296, { bg: c.warning, size: 16, ...p });
    }
    PICKS.forEach((o, k) => {
      const b = CARDS[k];
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      const on = this._pick === o.key;
      if (on) {
        rr(ctx, b.x + 3, b.y + 3, b.w - 6, b.h - 6, 9);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.22);
        ctx.fill();
        mark(ctx, c, b.x + 22, b.y + b.h / 2, true, 10);
      }
      pill(ctx, c, o.text, b.x + b.w / 2 + 10, b.y + b.h / 2, {
        bg: on ? c.accent : c.bgSurface,
        ink: on ? undefined : c.label,
        size: 16,
      });
    });
  }

  /** The run and nails beats: the dial, and what the sim will and will not say. */
  _dial(ctx, c, t) {
    drawDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, this._u, { t });
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', DIAL.x, DIAL.y - 74, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
    if (this.stage === S_NAILS) {
      const p = popAt(this.age, 0.4);
      if (p) pill(ctx, c, 'a choice, not a clean-up', 200, 462, { bg: c.s5, size: 15, ...p });
      const q = popAt(this.age, 1.0);
      if (q) pill(ctx, c, 'which protein: tomorrow', 480, 462, { bg: c.s2, size: 15, ...q });
    }
  }
}
