/**
 * TapeEditorScene - blk-l06-04-03-s02 (observe). The tape editor's bench: the
 * mRNA as a strip, one letter changed at a time, the ribosome run over it, the
 * chain it makes, and the fold that chain takes up. Four kinds of change to
 * find on demand.
 *
 * Beats (the slide's six blocks, splitSteps() counts 6):
 *   0 Lens   - the mRNA as a strip, the ribosome from yesterday, the fold-it
 *              grid from IV.5; real changes happen on the DNA.
 *   1 Third  - change the third letter of a codon. Run. Refold. Compare.
 *   2 Middle - change a middle letter so the codon names a different bead.
 *              Run. Refold. Check the fold with IV.5's rule.
 *   3 Stop   - change a letter so the codon becomes UAA. Run.
 *   4 Frames - delete one letter and read the chain from that point; delete
 *              three in a row and the frame is kept, though only three that
 *              make one whole codon cost exactly one bead.
 *   5 Win    - a change that does nothing, one that changes one bead, one that
 *              ends the chain early, one that scrambles everything after.
 *
 * Canvas: the ribosome walks the tape and the beads land one at a time, and
 * the chain glides into the fold when it refolds. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawCard, pill, popAt, font, mix, alpha, darken, rr } from '../shared/StoryKit.js';
import { drawMark } from '../L06-03-01/WordCounterKit.js';
import {
  MSG, KINDS, RECORD_KINDS, TapeEditor,
  drawTape, drawBrackets, drawRibosome, drawChainRow, drawMiniFold, loosePos,
} from './TapeEditorKit.js';

const S_LENS = 0, S_THIRD = 1, S_MIDDLE = 2, S_STOP = 3, S_FRAMES = 4, S_WIN = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_THIRD, dwellMs: null }],
  [{ idx: S_MIDDLE, dwellMs: null }],
  [{ idx: S_STOP, dwellMs: null }],
  [{ idx: S_FRAMES, dwellMs: null }],
  [{ idx: S_WIN, dwellMs: null }],
];

const TAPE_CARD = { x: 16, y: 12, w: 648, h: 96 };
const TAPE = { x: 66, y: 52, pitch: 36, w: 31, h: 30 };
const RIBO = { y: 158, w: 196, h: 84 };
const CHAIN_CARD = { x: 16, y: 208, w: 648, h: 124 };
const BEFORE = { x: 62, y: 268, pitch: 44, r: 14 };
const AFTER = { x: 396, y: 268, pitch: 44, r: 14 };
const FOLD_CARD = { x: 16, y: 340, w: 300, h: 104 };
const FOLD_AT = { x: 168, y: 402 };
const READ_CARD = { x: 326, y: 340, w: 338, h: 104 };
const RECORD = { y: 450, h: 40, w: 150, gap: 12, x0: 22 };
const HINT_Y = 506;

export class TapeEditorScene extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;
  static ARIA_LABEL =
    'The tape editor. The message on the strip reads AUG GCU UAC GGA UAA, which makes methionine, alanine, tyrosine, ' +
    'glycine and then a stop. Tap a letter to choose it, set it to another letter, delete or insert one, then run the ' +
    'ribosome and refold. A third-letter change such as GCU to GCC is silent and the chain is unchanged. A ' +
    'middle-letter change such as GCU to CAU swaps alanine for histidine, one bead, and the fold then depends on ' +
    'where that bead sits. A change that makes UAA ends the chain early. Deleting the G of the second codon shifts ' +
    'the frame, so every bead after it is different and no stop is reached. Deleting three letters keeps the frame, ' +
    'but only three that make one whole codon cost exactly one bead: three that straddle a codon boundary rebuild ' +
    'the codons either side, so a bead can be swapped, a stop brought forward, or the stop lost altogether.';

  static CONTROLS = [
    { type: 'select', id: 'pos', label: 'Edit letter:', options: Array.from({ length: MSG.length }, (_, i) => ({
      value: String(i), label: `letter ${i + 1}`,
    })) },
    { type: 'select', id: 'to', label: 'Set it to:', options: [
      { value: 'A', label: 'A' }, { value: 'U', label: 'U' },
      { value: 'G', label: 'G' }, { value: 'C', label: 'C' },
    ] },
    { type: 'button', id: 'del', label: 'Delete a letter' },
    { type: 'button', id: 'ins', label: 'Insert a letter' },
    { type: 'button', id: 'run', label: 'Run the ribosome' },
    { type: 'button', id: 'fold', label: 'Refold' },
    { type: 'button', id: 'reset', label: 'Reset the tape' },
  ];

  constructor(container, config) {
    super(container, config);
    this._ed = new TapeEditor();
    this._to = 'A';            // the letter the Set it to control is showing
    this._won = false;
    this._verdictAt = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        ['A', 'G', 'C'].forEach((ch, k) => {
          g.fillStyle = k === 1 ? c.s2 : k === 0 ? c.s1 : c.s3;
          rr(g, x - 24 + k * 17, y - 10, 15, 20, 5);
          g.fill();
        });
      }, text: 'the mRNA is a strip', sub: 'fifteen letters, five codons' },
      { icon: (g, x, y) => {
        rr(g, x - 22, y - 12, 44, 24, 8);
        g.fillStyle = mix(c.s5, c.bgSurface, 0.2);
        g.fill();
        for (let s = -1; s <= 1; s++) {
          rr(g, x + s * 15 - 7, y - 3, 14, 10, 3);
          g.fillStyle = mix(c.bgSurface, c.labelMuted, 0.15);
          g.fill();
        }
      }, text: 'the ribosome reads in threes' },
      { icon: (g, x, y) => {
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          g.arc(x - 14 + k * 14, y + (k === 1 ? 3 : -3), k === 1 ? 7 : 9, 0, Math.PI * 2);
          g.fillStyle = k === 1 ? mix(c.s3, c.bgDeep, 0.3) : c.s3;
          g.fill();
        }
      }, text: 'four beads, then the fold', sub: 'changes happen on the DNA' },
    ];
  }

  enter() {
    // The bench keeps its work: a beat change never wipes an edit.
  }

  getControlValue(id) {
    if (id === 'pos') return this._ed.sel >= 0 ? String(this._ed.sel) : undefined;
    if (id === 'to') return this._to;
    return undefined;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if ((id === 'del' || id === 'ins') && this.stage < S_FRAMES) return true;
    return false;
  }

  isControlDisabled(id) {
    if (this._ed.busy()) return true;
    if (id === 'pos') return false;               // the position picker is how you choose one
    if (id === 'fold') return this._ed.phase !== 'done' && this._ed.phase !== 'folded';
    if (this._ed.sel < 0) return true;
    return false;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const ed = this._ed;
    if (id === 'pos') ed.sel = Math.max(0, Math.min(MSG.length - 1, Number(value) | 0));
    else if (id === 'to') { this._to = String(value); if (ed.setLetter(ed.sel, this._to)) this._verdictAt = -1; }
    else if (id === 'del') { if (ed.delAt(ed.sel)) this._verdictAt = -1; }
    else if (id === 'ins') { if (ed.insAt(ed.sel, this._to)) this._verdictAt = -1; }
    else if (id === 'run') { if (ed.run()) this._verdictAt = -1; }
    else if (id === 'fold') ed.refold();
    else if (id === 'reset') { ed.resetTape(); this._verdictAt = -1; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._ed.busy()) return;
    if (p.y >= TAPE.y - 16 && p.y <= TAPE.y + TAPE.h + 20
        && p.x >= TAPE.x - 14 && p.x <= TAPE.x + (MSG.length - 1) * TAPE.pitch + TAPE.w + 14) {
      const i = Math.round((p.x - TAPE.x - TAPE.w / 2) / TAPE.pitch);
      this._ed.sel = Math.max(0, Math.min(this._ed.letters.length - 1, i));
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    const ev = this._ed.step(d);
    if (ev === 'read') {
      this._verdictAt = this.age;
      if (this._ed.foundCount === RECORD_KINDS.length && !this._won) {
        this._won = true;
        this.celebrate(W / 2, 470, 36);
      }
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._ed.busy(); }

  // -- Drawing -------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawTape(ctx, c, t);
    this._drawRibosome(ctx, c, t);
    this._drawChain(ctx, c, t);
    this._drawFold(ctx, c, t);
    this._drawRead(ctx, c, t);
    this._drawRecord(ctx, c, t);
    this._drawHint(ctx, c, t);
  }

  /** Which letters are edited, inserted, or now read in the wrong frame. */
  _tone() {
    const a = MSG.split(''), b = this._ed.letters, out = new Array(b.length).fill('');
    if (a.length === b.length) {
      for (let i = 0; i < b.length; i++) if (a[i] !== b[i]) out[i] = 'edit';
      return out;
    }
    let p = 0;
    while (p < a.length && p < b.length && a[p] === b[p]) p++;
    const keeps = (a.length - b.length) % 3 === 0;
    if (keeps) { if (p < b.length) out[p] = b.length > a.length ? 'new' : 'edit'; }
    else for (let i = p; i < b.length; i++) out[i] = 'wrong';
    return out;
  }

  _drawTape(ctx, c, t) {
    const ed = this._ed;
    drawCard(ctx, c, TAPE_CARD.x, TAPE_CARD.y, TAPE_CARD.w, TAPE_CARD.h);
    pill(ctx, c, 'the mRNA tape', TAPE_CARD.x + 20, TAPE_CARD.y + 14, { bg: c.labelMuted, size: 15, align: 'left' });
    const cur = ed.cursor;
    const selText = ed.phase === 'reading'
      ? `codon ${cur + 1} of ${ed.codonCount}`
      : ed.sel >= 0 ? `letter ${ed.sel + 1} of ${ed.letters.length}` : 'tap a letter';
    pill(ctx, c, selText, TAPE_CARD.x + TAPE_CARD.w - 18, TAPE_CARD.y + 14,
      { bg: ed.phase === 'reading' ? c.accent : ed.sel >= 0 ? c.warning : c.accent, size: 15, align: 'right' });
    drawTape(ctx, c, { x: TAPE.x, y: TAPE.y, pitch: TAPE.pitch, w: TAPE.w, h: TAPE.h, letters: ed.letters, sel: ed.sel, tone: this._tone() });
    const landed = ed.phase === 'done' || ed.phase === 'folded';
    const bad = {};
    if (landed && (ed.kind === 'frameshift' || ed.kind === 'inframe')) {
      let p = 0;
      const a = MSG.split('');
      while (p < a.length && p < ed.letters.length && a[p] === ed.letters[p]) p++;
      for (let g = Math.floor(p / 3); g * 3 < ed.letters.length; g++) bad[g] = ed.kind !== 'inframe';
    }
    drawBrackets(ctx, c, { x: TAPE.x, y: TAPE.y, pitch: TAPE.pitch, w: TAPE.w, h: TAPE.h, letters: ed.letters, bad });
  }

  _drawRibosome(ctx, c, t) {
    const ed = this._ed;
    const cur = ed.cursor;
    const n = Math.max(1, ed.codonCount);
    const k = cur < 0 ? 0 : Math.max(0, Math.min(n - 1, cur));
    const x = TAPE.x + (k * 3 + 1.5) * TAPE.pitch;
    const chain = ed.chain;
    const bead = k >= 0 && chain[k] && !chain[k].stop ? chain[k].cls : null;
    if (cur >= 0) {
      ctx.save();
      ctx.strokeStyle = alpha(c.accent, 0.7);
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(x, TAPE.y + TAPE.h + 18);
      ctx.lineTo(x, RIBO.y - RIBO.h / 2 + 2);
      ctx.stroke();
      ctx.restore();
    }
    drawRibosome(ctx, c, {
      x, y: RIBO.y, w: RIBO.w, h: RIBO.h, t,
      codon: cur >= 0 && chain[k] && !chain[k].partial ? chain[k].codon : '',
      bead, face: ed.phase === 'reading',
    });
  }

  _drawChain(ctx, c, t) {
    const ed = this._ed;
    drawCard(ctx, c, CHAIN_CARD.x, CHAIN_CARD.y, CHAIN_CARD.w, CHAIN_CARD.h);
    pill(ctx, c, 'the chain as made', CHAIN_CARD.x + 20, CHAIN_CARD.y + 18, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'after your change', CHAIN_CARD.x + 300, CHAIN_CARD.y + 18, { bg: c.s4, size: 15 });
    drawChainRow(ctx, c, { x: BEFORE.x, y: BEFORE.y, pitch: BEFORE.pitch, r: BEFORE.r, chain: ed.baseChain, dim: true, t });
    const shown = ed.phase === 'idle' ? 0 : ed.read;
    const fade = 1 - 0.65 * ed.foldK;
    drawChainRow(ctx, c, {
      x: AFTER.x, y: AFTER.y, pitch: AFTER.pitch, r: AFTER.r, chain: ed.chain,
      show: shown, ring: ed.phase === 'idle' ? -1 : ed.changed, t,
    });
    if (ed.phase === 'idle') {
      pill(ctx, c, ed.edited ? 'run the ribosome' : 'nothing changed yet', AFTER.x + 90, AFTER.y,
        { bg: ed.edited ? c.accent : c.labelMuted, size: 15, alpha: fade });
    } else if (ed.chain.some((b) => b.partial)) {
      pill(ctx, c, 'runs off the end', CHAIN_CARD.x + CHAIN_CARD.w - 18, CHAIN_CARD.y + 18,
        { bg: c.warning, size: 15, align: 'right' });
    }
  }

  _drawFold(ctx, c, t) {
    const ed = this._ed;
    drawCard(ctx, c, FOLD_CARD.x, FOLD_CARD.y, FOLD_CARD.w, FOLD_CARD.h);
    pill(ctx, c, 'the fold', FOLD_CARD.x + 18, FOLD_CARD.y + 16, { bg: c.labelMuted, size: 15, align: 'left' });
    const q = this._verdictAt >= 0 && ed.foldK > 0 ? popAt(this.age, this._verdictAt + 0.1) : null;
    pill(ctx, c, ed.fold.chip, FOLD_CARD.x + FOLD_CARD.w - 16, FOLD_CARD.y + 16,
      { bg: c[ed.fold.col], size: 15, align: 'right', ...(q || {}) });
    const k = ed.foldK;
    const shown = ed.phase === 'idle' ? ed.baseChain : ed.chain;
    const beads = shown.filter((b) => !b.stop && !b.partial);
    const n = Math.max(1, beads.length);
    const from = beads.map((b, i) => loosePos(i, n));
    drawMiniFold(ctx, c, {
      x: FOLD_AT.x, y: FOLD_AT.y, chain: beads, k, from, t,
      verdict: ed.fold, patch: ed.fold.chip === 'a sticky patch' ? ed.changed : -1,
    });
  }

  _drawRead(ctx, c, t) {
    const ed = this._ed;
    drawCard(ctx, c, READ_CARD.x, READ_CARD.y, READ_CARD.w, READ_CARD.h);
    pill(ctx, c, 'the run', READ_CARD.x + 20, READ_CARD.y + 16, { bg: c.labelMuted, size: 15, align: 'left' });
    const kind = KINDS[ed.kind] || KINDS.none;
    const q = this._verdictAt >= 0 ? popAt(this.age, this._verdictAt) : null;
    pill(ctx, c, kind.chip, READ_CARD.x + READ_CARD.w / 2, READ_CARD.y + 50, { bg: c[kind.col], size: 17, ...(q || {}) });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ed.summary(), READ_CARD.x + READ_CARD.w / 2, READ_CARD.y + 82);
  }

  _drawRecord(ctx, c, t) {
    const ed = this._ed;
    for (let i = 0; i < RECORD_KINDS.length; i++) {
      const id = RECORD_KINDS[i], k = KINDS[id];
      const x = RECORD.x0 + i * (RECORD.w + RECORD.gap);
      const got = ed.found[id];
      rr(ctx, x, RECORD.y + 3, RECORD.w, RECORD.h, 9);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x, RECORD.y, RECORD.w, RECORD.h, 9);
      ctx.fillStyle = got ? mix(c.bgSurface, c[k.col], 0.18) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = got ? c[k.col] : alpha(c.stroke, 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = got ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(k.chip, x + 10, RECORD.y + 13);
      if (got) {
        ctx.fillStyle = c[k.col];
        ctx.fillText(got, x + 10, RECORD.y + 29);
        drawMark(ctx, c, x + RECORD.w - 18, RECORD.y + RECORD.h / 2, true, 9);
      }
    }
  }

  /** The one thing this beat is still missing, as a pulsing chip. */
  _hint() {
    const ed = this._ed;
    if (ed.foundCount === RECORD_KINDS.length) return 'all four found';
    const idle = ed.phase === 'idle';
    switch (this.stage) {
      case S_THIRD:
        if (!ed.found.silent) {
          if (idle && !ed.edited) return 'tap a letter on the tape';
          if (idle) return 'run the ribosome';
          return 'make it change nothing';
        }
        return null;
      case S_MIDDLE:
        if (!ed.found.missense) {
          if (idle && !ed.edited) return 'change a middle letter';
          if (idle) return 'run the ribosome';
          return 'swap one bead';
        }
        if (ed.phase !== 'idle' && ed.foldK < 1) return 'refold it';
        return null;
      case S_STOP:
        if (!ed.found.nonsense) {
          if (idle && !ed.edited) return 'make a codon UAA';
          return 'run the ribosome';
        }
        return null;
      case S_FRAMES:
        if (!ed.found.frameshift) {
          if (idle && !ed.edited) return 'delete one letter';
          return 'run the ribosome';
        }
        if (!ed.found.inframe) return 'now delete a whole codon';
        return null;
      case S_WIN:
        return `${RECORD_KINDS.length - ed.foundCount} kinds to find`;
      default:
        return null;
    }
  }

  _drawHint(ctx, c, t) {
    if (this.stage === S_LENS) return;
    const ed = this._ed;
    const text = this._hint();
    if (!text) return;
    const won = ed.foundCount === RECORD_KINDS.length;
    const q = won ? popAt(this.age, 0.3) : null;
    pill(ctx, c, text, W / 2, HINT_Y,
      { bg: won ? c.good : c.accent, size: won ? 16 : 15, ...(q || { scale: 1 + 0.05 * Math.sin(t * 5) }) });
  }
}
