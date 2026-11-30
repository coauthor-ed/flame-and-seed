/**
 * HairpinFolderScene-labelled - blk-l04-07-03-s03 (explain). The five paragraphs
 * of the slide, one picture each: a stretch lies against a stretch that matches
 * it in reverse and the arms zip; a long strand makes several hairpins; a folded
 * strand is a tool; the same strand read along is a message and folded is a
 * machine, and that is the Tape on the wall; and the summary.
 *
 * Beats (splitSteps() counts 5):
 *   0 Hairpin  - GGCA lies against UGCC, the pairs form, the loop appears.
 *   1 Several  - the long strand with all three sites zipped, one after another.
 *   2 Tool     - the clover leaf carrying an amino acid on one arm, with a
 *                molecule held in a pocket. Tap the pocket, or press the button,
 *                to swap what is in it.
 *   3 Tape     - the same strand read as a message and folded as a machine, and
 *                the Tape lighting up on the wall beside the other four models.
 *   4 Summary  - the clover leaf again, with the three takeaway chips.
 *
 * Canvas: the bend, the zipping and the arriving cargo all move, so every beat
 * plays a short scripted reveal that the learner can replay. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, mix, darken, rr, ellipse, leader, outBack,
} from '../shared/StoryKit.js';
import {
  SHORT, LONG, REAL, shortLayout, longStrand, clover, drawStrand, drawModelWall,
  WALL_MODELS, SHORT_BASE_R, LONG_BASE_R, CLOVER_R, drawBoard, drawSlate,
} from './HairpinKit.js';

const S_HAIRPIN = 0, S_SEVERAL = 1, S_TOOL = 2, S_TAPE = 3, S_SUMMARY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_HAIRPIN, dwellMs: null }],
  [{ idx: S_SEVERAL, dwellMs: null }],
  [{ idx: S_TOOL, dwellMs: null }],
  [{ idx: S_TAPE, dwellMs: null }],
  [{ idx: S_SUMMARY, dwellMs: null }],
];

const PHI_OPEN = Math.PI / 2;
const REVEAL_S = 2.6, SOLVED_S = 1.2;
const BOARD = { x: 48, y: 64, w: 584, h: 336 };
const BOARD_LONG = { x: 48, y: 58, w: 584, h: 248 };
const NAMES = { hill: 'Hill', tug: 'Tug-of-War', crowd: 'Crowd', lock: 'Lock and Shape', tape: 'the Tape' };
// what the pocket can be holding
const CARGO = ['round', 'block', 'twin'];
const CUP = { x: 340, y: 404, r: 30 };               // the cup of the anticodon loop
const CARGO_X = 340, CARGO_Y = 386, CARGO_R = 19;
const AA = { x: 404, y: 80, r: 16 };                 // the amino acid on the acceptor arm

export class HairpinFolderSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: each reveal is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Five labelled pictures of one RNA strand. A stretch folded back on itself lies against a stretch that '
    + 'matches it in reverse, the arms zip into a hairpin, and the letters between them are left as a loop. A '
    + 'long strand zips three hairpins at once, and a seventy-six letter strand always folds into the same '
    + 'clover leaf. A folded strand is a tool: it carries an amino acid on one arm and holds a molecule in a '
    + 'pocket. Read along, the same strand is a message; folded, it is a machine. That is the Tape, the fifth '
    + 'model on the wall beside the Hill, the Tug-of-War, the Crowd, and Lock and Shape.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Fold it again' },
    { type: 'button', id: 'next', label: 'Next in the pocket' },
  ];

  constructor(container, config) {
    super(container, config);
    this._k = 0;                 // 0..1, this beat's reveal
    this._from = 0;              // where the reveal was when it was restarted
    this._cargo = 0;
    this._doneAt = null;
    this._folds = 0;             // how many times this beat has been replayed
  }

  // -- beats ----------------------------------------------------------------------

  enter() {
    this._cargo = 0;
    this._folds = 0;
    this._from = 0;
    this._k = 0;
    this._doneAt = null;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) { return id === 'next' && this.stage !== S_TOOL; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._from = this._k; this._k = 0; this._folds++; }
    else if (id === 'next') { this._cargo = (this._cargo + 1) % CARGO.length; }
    this.requestUiUpdate?.();
  }

  // -- pointer: the pocket is the thing to tap on the tool beat --------------------

  pointerDown(p) {
    if (this.stage !== S_TOOL) return false;
    if (Math.hypot(p.x - CARGO_X, p.y - CARGO_Y) < 46) {
      this._cargo = (this._cargo + 1) % CARGO.length;
      this.requestUiUpdate?.();
      return true;
    }
    return false;
  }

  // -- model -----------------------------------------------------------------------

  update(d) {
    if (this._k < 1) {
      this._k = Math.min(1, this._k + d / REVEAL_S);
      if (this._k >= 1 && this._doneAt == null) {
        this._doneAt = 0;
        if (this.stage === S_HAIRPIN) this.celebrate(340, 240, 30);
        if (this.stage === S_TOOL) this.celebrate(340, 250, 32);
      }
    }
    if (this._doneAt != null) this._doneAt = Math.min(SOLVED_S, this._doneAt + d);
  }

  busy() { return this._k < 1 || (this._doneAt != null && this._doneAt < SOLVED_S); }

  // -- paint -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    // The reveal eases as a whole, so restarting mid-way picks up where it got to.
    // The spring is clamped: overshooting past 1 would bend the arms past parallel.
    const k = Math.max(0, Math.min(1, this._from + (this._k - this._from) * outBack(this._k)));
    if (this.stage === S_HAIRPIN) this._drawHairpin(ctx, c, t, k);
    else if (this.stage === S_SEVERAL) this._drawSeveral(ctx, c, t, k);
    else if (this.stage === S_TOOL) this._drawTool(ctx, c, t, k);
    else if (this.stage === S_TAPE) this._drawTape(ctx, c, t, k);
    else this._drawSummary(ctx, c, t, k);
  }

  lensRows() { return []; }

  // -- 0: the hairpin forms --------------------------------------------------------

  _drawHairpin(ctx, c, t, k) {
    drawBoard(ctx, c, BOARD.x, BOARD.y, BOARD.w, BOARD.h);
    const lay = shortLayout(PHI_OPEN * (1 - k));
    const bent = k > 0.6;
    drawStrand(ctx, c, lay, { seq: SHORT.seq, r: SHORT_BASE_R, bonds: bent, w: 7 });
    pill(ctx, c, 'a stretch against a stretch that matches it, in reverse', 340, 38, {
      bg: c.accent, size: 15,
    });
    if (bent) {
      const gc = popAt(this._k * REVEAL_S, 0.7);
      pill(ctx, c, 'G with C', 150, 214, { bg: c.s3, size: 15, ...(gc || {}) });
      leader(ctx, 196, 214, 286, 214, c.s3, 0.9);
      const au = popAt(this._k * REVEAL_S, 1.1);
      pill(ctx, c, 'A with U', 150, 290, { bg: c.s1, size: 15, ...(au || {}) });
      leader(ctx, 196, 290, 286, 290, c.s1, 0.9);
      const zip = popAt(this._k * REVEAL_S, 1.5);
      pill(ctx, c, 'the arms zip', 540, 120, { bg: c.good, size: 16, display: true, ...(zip || {}) });
      const loop = popAt(this._k * REVEAL_S, 1.9);
      pill(ctx, c, 'the loop', 168, 344, { bg: c.s2, size: 15, ...(loop || {}) });
      leader(ctx, 192, 344, 286, 332, c.s2, 0.9);
    } else {
      pill(ctx, c, 'bending the strand back', 340, 380, {
        bg: c.accent, size: 15, scale: 1 + 0.045 * Math.sin(t * 4.5),
      });
    }
  }

  // -- 1: several hairpins at once --------------------------------------------------

  _drawSeveral(ctx, c, t, k) {
    drawBoard(ctx, c, BOARD_LONG.x, BOARD_LONG.y, BOARD_LONG.w, BOARD_LONG.h);
    // the three sites zip one after another, which is how a strand finds them
    const at = (d, span) => Math.max(0, Math.min(1, (k - d) / span));
    const ks = { I: at(0.1, 0.45), II: at(0.35, 0.45), III: at(0.6, 0.4) };
    drawStrand(ctx, c, longStrand(ks), { seq: LONG.seq, r: LONG_BASE_R, bonds: true, w: 5 });
    pill(ctx, c, 'a long strand makes several hairpins', 340, 36, { bg: c.accent, size: 15 });
    let x = 168;
    for (const st of LONG.sites) {
      const on = ks[st.id] > 0.5;
      x += pill(ctx, c, `${st.name}: ${st.best}`, x, 284, {
        bg: on ? c.good : c.raised, size: 14, ink: on ? c.bgDeep : c.labelMuted,
      }).w + 8;
    }
    drawSlate(ctx, c, 148, 322, 384, 140);
    pill(ctx, c, 'its sequence sets the shape', 340, 346, { bg: c.raised, size: 15, ink: c.label });
    const q = popAt(this._k * REVEAL_S, 1.5);
    pill(ctx, c, 'the same shape every time', 340, 386, { bg: c.good, size: 16, display: true, ...(q || {}) });
    pill(ctx, c, `${1 + this._folds} fold${this._folds ? 's' : ''}, one shape`, 340, 418, {
      bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 4.5),
    });
    pill(ctx, c, 'every letter in the same place', 340, 446, { bg: c.raised, size: 14, ink: c.labelMuted });
  }

  // -- 2: a folded strand is a tool -------------------------------------------------

  _drawTool(ctx, c, t, k) {
    drawStrand(ctx, c, clover(1), { seq: REAL.seq, r: CLOVER_R, bonds: true, w: 5 });
    pill(ctx, c, 'a folded strand has a shape, and shape is a job', 340, 26, { bg: c.accent, size: 15 });
    const arrive = Math.max(0, Math.min(1, (k - 0.45) / 0.4));
    this._drawAminoAcid(ctx, c, arrive);
    this._drawPocket(ctx, c, arrive);
    if (arrive > 0.6) {
      const q = popAt(this._k * REVEAL_S, 1.7);
      pill(ctx, c, 'a tool', 96, 116, { bg: c.good, size: 17, display: true, ...(q || {}) });
      pill(ctx, c, 'tap the pocket', 148, 404, { bg: c.raised, size: 15, ink: c.label });
      leader(ctx, 196, 404, 300, 400, c.labelMuted, 0.8);
    }
  }

  /** An amino acid carried on the end of the acceptor arm. */
  _drawAminoAcid(ctx, c, k) {
    if (k <= 0) return;
    const g = outBack(k);
    const y = AA.y + (1 - g) * 60;
    const r = AA.r * g;
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.strokeStyle = mix(c.raised, c.labelMuted, 0.4);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(366, 95);
    ctx.lineTo(AA.x - r * 0.8, y + r * 0.4);
    ctx.stroke();
    ellipse(ctx, AA.x, y + 4, r * 1.06, r * 1.06);
    ctx.fillStyle = darken(c.s6, 0.4);
    ctx.fill();
    ellipse(ctx, AA.x, y, r, r);
    ctx.fillStyle = c.s6;
    ctx.fill();
    ellipse(ctx, AA.x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.16, -0.5);
    ctx.fillStyle = mix(c.s6, c.label, 0.6);
    ctx.fill();
    ctx.restore();
    const q = popAt(this._k * REVEAL_S, 1.3);
    pill(ctx, c, 'an amino acid', 528, 112, { bg: c.s6, size: 15, ...(q || {}) });
    leader(ctx, 480, 108, 418, 92, c.s6, 0.9);
  }

  /** A pocket in the anticodon loop, holding whatever is in CARGO. */
  _drawPocket(ctx, c, k) {
    if (k <= 0) return;
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.beginPath();
    ctx.arc(CUP.x, CUP.y, CUP.r, Math.PI * 0.12, Math.PI * 0.88);
    ctx.closePath();
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
    ctx.fill();
    ctx.restore();
    this._drawCargo(ctx, c, k);
  }

  _drawCargo(ctx, c, k) {
    const s = Math.max(0.25, outBack(k)) * (1 + 0.03 * Math.sin(this.clock * 3));
    const col = c.s3;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, k);
    ctx.translate(CARGO_X, CARGO_Y);
    ctx.scale(s, s);
    const shade = (o) => { ellipse(ctx, o, 4, CARGO_R * 1.05, CARGO_R * 1.05); ctx.fillStyle = darken(col, 0.4); ctx.fill(); };
    if (CARGO[this._cargo] === 'round') {
      shade(0);
      ellipse(ctx, 0, 0, CARGO_R, CARGO_R);
      ctx.fillStyle = col;
      ctx.fill();
      ellipse(ctx, -CARGO_R * 0.3, -CARGO_R * 0.34, CARGO_R * 0.3, CARGO_R * 0.16, -0.5);
      ctx.fillStyle = mix(col, c.label, 0.6);
      ctx.fill();
    } else if (CARGO[this._cargo] === 'block') {
      rr(ctx, -CARGO_R + 4, 0, CARGO_R * 2, CARGO_R * 2, 7);
      ctx.fillStyle = darken(col, 0.4);
      ctx.fill();
      rr(ctx, -CARGO_R, -4, CARGO_R * 2, CARGO_R * 2, 7);
      ctx.fillStyle = col;
      ctx.fill();
      rr(ctx, -CARGO_R * 0.7, -CARGO_R * 0.7, CARGO_R * 0.6, CARGO_R * 0.4, 4);
      ctx.fillStyle = mix(col, c.label, 0.55);
      ctx.fill();
    } else {
      for (const sgn of [-1, 1]) {
        ellipse(ctx, sgn * CARGO_R * 0.5 + 4, 4, CARGO_R * 0.55, CARGO_R * 0.55);
        ctx.fillStyle = darken(col, 0.4);
        ctx.fill();
        ellipse(ctx, sgn * CARGO_R * 0.5, 0, CARGO_R * 0.55, CARGO_R * 0.55);
        ctx.fillStyle = sgn < 0 ? col : mix(col, c.bgDeep, 0.25);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // -- 3: message and machine, and the Tape on the wall -----------------------------

  _drawTape(ctx, c, t, k) {
    drawBoard(ctx, c, BOARD.x, 74, BOARD.w, 200);
    pill(ctx, c, 'read along it', 200, 98, { bg: c.accent, size: 15 });
    pill(ctx, c, 'fold it', 500, 98, { bg: c.good, size: 15 });
    this._drawMessageStrip(ctx, c, k);
    const g = Math.max(0, Math.min(1, (k - 0.3) / 0.5));
    const lay = shortLayout(PHI_OPEN * (1 - g));
    const sc = 0.78, ox = 500, oy = 200;
    const at = (p) => ({
      x: ox + (p.x - 340) * sc, y: oy + (p.y - 296) * sc,
      bx: ox + (p.bx - 340) * sc, by: oy + (p.by - 296) * sc,
    });
    drawStrand(ctx, c, { pts: lay.pts.map(at), pairs: g > 0.6 ? lay.pairs : [] }, {
      seq: SHORT.seq, r: SHORT_BASE_R * sc, bonds: g > 0.6, w: 5,
    });
    pill(ctx, c, 'a message: letters in order', 200, 252, { bg: c.raised, size: 14, ink: c.labelMuted });
    pill(ctx, c, 'a machine: a shape', 500, 252, { bg: c.raised, size: 14, ink: c.labelMuted });
    // the wall of five models, the Tape lighting up last
    const lit = k > 0.7 ? 'tape' : null;
    drawModelWall(ctx, c, 88, 336, { lit, gap: 126, r: 22, dim: lit == null });
    for (let i = 0; i < WALL_MODELS.length; i++) {
      const m = WALL_MODELS[i];
      const on = m.id === 'tape' && lit;
      pill(ctx, c, NAMES[m.id], 88 + i * 126, 380, {
        bg: on ? c.good : c.raised, size: 13, ink: on ? c.bgDeep : c.labelMuted,
      });
    }
    pill(ctx, c, 'a strip of letters that folds into a tool', 340, 432, { bg: c.accent, size: 15 });
    pill(ctx, c, 'the fifth model', 340, 470, { bg: c.raised, size: 15, ink: c.label });
  }

  /** The same strand, read straight along: a strip of letters in order. */
  _drawMessageStrip(ctx, c, k) {
    const n = Math.max(3, Math.round(3 + k * 9));
    const y = 180;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, k * 3);
    rr(ctx, 66, y - 32, 268, 48, 11);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.3);
    ctx.fill();
    const pts = [];
    for (let i = 0; i < n; i++) {
      const x = 90 + i * 22;
      pts.push({ x, y, bx: x, by: y - 14 });
    }
    drawStrand(ctx, c, { pts, pairs: [] }, { seq: SHORT.seq, r: SHORT_BASE_R * 0.66, bonds: false, w: 5 });
    ctx.restore();
  }

  // -- 4: the summary ---------------------------------------------------------------

  _drawSummary(ctx, c, t, k) {
    drawStrand(ctx, c, clover(1), { seq: REAL.seq, r: CLOVER_R, bonds: true, w: 5 });
    pill(ctx, c, 'the same strand, both ways', 340, 26, { bg: c.accent, size: 15 });
    const rows = [
      { at: 0.15, txt: 'it folds where its letters can pair', bg: c.raised, ink: c.label },
      { at: 0.55, txt: 'its sequence sets its shape', bg: c.raised, ink: c.label },
      { at: 0.95, txt: 'a message and a machine: the Tape', bg: c.good, ink: c.bgDeep },
    ];
    rows.forEach((r, i) => {
      const q = popAt(this._k * REVEAL_S, r.at);
      if (q) pill(ctx, c, r.txt, 340, 440 + i * 30, { bg: r.bg, size: 16, ink: r.ink, display: true, ...q });
    });
  }
}
