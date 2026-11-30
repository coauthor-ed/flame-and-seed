/**
 * TapeEditorScene-no-frame - blk-l06-04-03-s05 (what-if). Kabir's marked tape
 * against the real one: the same message, read with a marker between codons or
 * with no markers at all, and the same one letter deleted in both.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's marked tape, a third longer; the predict-first question,
 *             with every control hidden.
 *   1 run   - the dial. ON: a deleted letter leaves a two-letter group that
 *             pairs with nothing, so the ribosome skips it and reads the rest
 *             correctly. The frame holds, but the skipped pair costs its bead.
 *             The markers cost a quarter of the tape, and a marker that
 *             changes swallows the next codon's letters.
 *   2 nails - reading in threes with no markers is compact and makes
 *             frameshifts possible. The dial stays live.
 *
 * Canvas: the ribosome walks the tape group by group, so the reader skipping a
 * pair and swallowing a codon are both motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawCard, pill, popAt, alpha } from '../shared/StoryKit.js';
import {
  MSG, readChain, MarkedTape, drawTape, drawBrackets, drawRibosome, drawChainRow,
} from './TapeEditorKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const TAPE_CARD = { x: 16, y: 12, w: 648, h: 96 };
const TAPE = { x: 70, y: 52, pitch: 38, w: 28, h: 30 };
const RIBO = { y: 158, w: 196, h: 84 };
const CHAIN_CARD = { x: 16, y: 208, w: 648, h: 124 };
const BEFORE = { x: 62, y: 268, pitch: 44, r: 14 };
const AFTER = { x: 396, y: 268, pitch: 44, r: 14 };
const COST_CARD = { x: 16, y: 340, w: 648, h: 112 };
const HINT_Y = 484;
const NAILS_Y = [468, 502];

export class TapeEditorSceneNoFrame extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Kabir marked tape against the real one. With no markers the ribosome reads in threes, so deleting one letter ' +
    'shifts the frame: every bead after it is different, and the chain runs off the end with no stop. With a marker ' +
    'between codons the same deletion leaves a two-letter group that pairs with nothing, so the ribosome skips it ' +
    'and reads the rest correctly, so there is no frameshift, but the skipped pair still costs its bead and the ' +
    'protein is one amino acid shorter. The markers cost five slots in twenty, a quarter of the tape, and if a ' +
    'marker is lost the reader takes three letters and swallows the next three, so the codon boundary moves.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Markers on the tape: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Markers on the tape: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'del', label: 'Delete one letter' },
    { type: 'button', id: 'marker', label: 'Lose a marker' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._mt = new MarkedTape();
    this._dialled = false;
    this._skipped = false;
  }

  // The bench keeps its work: only the setup beat starts a fresh tape, so the
  // nails beat can hold the result the dial produced.
  enter(stage) {
    if (stage === S_SETUP) {
      this._dialled = false;
      this._skipped = false;
      this._mt.setMarked(this.mode === 'on', false);
    } else if (this._mt.edit !== 'none') this._dialled = true;
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled(id) {
    if (this._mt.busy()) return true;
    if (id === 'marker') return !this._mt.marked || this._mt.edit === 'marker';
    if (id === 'del') return this._mt.edit === 'del';
    return false;
  }

  onControlChange(id) {
    if (this.isControlHidden(id) || this.isControlDisabled(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._mt.setMarked(id === 'on');
    } else if (id === 'del') this._mt.deleteOne();
    else if (id === 'marker') this._mt.loseMarker();
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._mt.step(d) !== 'read') return;
    const r = this._mt.result;
    if (r && r.marked && r.groups.some((g) => g.skipped) && !this._skipped) {
      this._skipped = true;
      this.celebrate(W / 2, 268, 30);
    }
  }

  busy() { return this._mt.busy(); }

  // -- Drawing -------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawTape(ctx, c, t);
    this._drawRibosome(ctx, c, t);
    this._drawChain(ctx, c, t);
    this._drawCost(ctx, c, t);
    this._drawHint(ctx, c, t);
  }

  /** The letters, the markers between them, and what each letter turned out to be. */
  _tape() {
    const mt = this._mt;
    const letters = mt.letters;
    const tone = new Array(letters.length).fill('');
    const r = mt.result;
    if (r && mt.edit !== 'none') {
      for (const g of r.groups) {
        if (g.skipped) {
          for (let k = 0; k < g.letters.length; k++) tone[g.start + k] = 'skip';
        } else if (!mt.marked) {
          if (g.start < 3) continue;            // the first codon is read in frame
          for (let k = 0; k < g.letters.length; k++) tone[g.start + k] = 'wrong';
        } else {
          for (let k = 3; k < g.letters.length; k++) tone[g.start + k] = 'wrong';
        }
      }
    }
    return { letters, marks: mt.marks(), tone };
  }

  _drawTape(ctx, c, t) {
    const mt = this._mt;
    drawCard(ctx, c, TAPE_CARD.x, TAPE_CARD.y, TAPE_CARD.w, TAPE_CARD.h);
    pill(ctx, c, mt.marked ? "Kabir's marked tape" : 'the real tape, no markers', TAPE_CARD.x + 20, TAPE_CARD.y + 14,
      { bg: mt.marked ? c.warning : c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, mt.marked ? '20 slots' : '15 letters', TAPE_CARD.x + TAPE_CARD.w - 18, TAPE_CARD.y + 14,
      { bg: mt.marked ? c.warning : c.accent, size: 15, align: 'right' });
    const tp = this._tape();
    drawTape(ctx, c, {
      x: TAPE.x, y: TAPE.y, pitch: TAPE.pitch, w: TAPE.w, h: TAPE.h,
      letters: tp.letters, marks: tp.marks, tone: tp.tone,
    });
    drawBrackets(ctx, c, { x: TAPE.x, y: TAPE.y, pitch: TAPE.pitch, w: TAPE.w, h: TAPE.h, letters: tp.letters });
  }

  _drawRibosome(ctx, c, t) {
    const mt = this._mt;
    const r = mt.result;
    const groups = r ? r.groups : [];
    const g = groups.length ? groups[Math.min(groups.length - 1, Math.max(0, mt.read - 1))] : null;
    const take = g ? Math.min(3, g.letters.length) : 3;
    const x = TAPE.x + ((g ? g.start : 0) + (take - 1) / 2) * TAPE.pitch;
    ctx.save();
    ctx.strokeStyle = alpha(c.accent, 0.7);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(x, TAPE.y + TAPE.h + 20);
    ctx.lineTo(x, RIBO.y - RIBO.h / 2 + 2);
    ctx.stroke();
    ctx.restore();
    const bead = g && g.taken && g.cls !== 'stop' && g.cls !== 'none' ? g.cls : null;
    drawRibosome(ctx, c, {
      x, y: RIBO.y, w: RIBO.w, h: RIBO.h, t,
      codon: g && g.taken ? g.letters.slice(0, 3).join('') : '',
      bead, face: mt.phase === 'reading',
    });
  }

  /** The chain the ribosome made: beads, the stop bar, and the empty dashed
   *  slot where a group paired with nothing or ran off the end. */
  _made() {
    const r = this._mt.result;
    if (!r) return [];
    const out = [];
    for (const g of r.groups) {
      if (g.skipped) out.push({ name: '', cls: 'none', stop: false, partial: true });
      else if (g.taken) out.push({ name: g.name, cls: g.cls, stop: !!g.stop, partial: false });
      else out.push({ name: '', cls: 'none', stop: false, partial: true });
    }
    return out;
  }

  _drawChain(ctx, c, t) {
    const mt = this._mt;
    drawCard(ctx, c, CHAIN_CARD.x, CHAIN_CARD.y, CHAIN_CARD.w, CHAIN_CARD.h);
    pill(ctx, c, 'as made', CHAIN_CARD.x + 20, CHAIN_CARD.y + 18, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'after the read', CHAIN_CARD.x + 230, CHAIN_CARD.y + 18, { bg: c.s4, size: 15 });
    drawChainRow(ctx, c, { x: BEFORE.x, y: BEFORE.y, pitch: BEFORE.pitch, r: BEFORE.r, chain: readChain(MSG), dim: true, t });
    const made = this._made();
    if (mt.edit === 'del') {
      pill(ctx, c, mt.marked ? 'pairs with nothing' : 'runs off the end',
        CHAIN_CARD.x + CHAIN_CARD.w - 18, CHAIN_CARD.y + 18, { bg: c.warning, size: 15, align: 'right' });
    }
    drawChainRow(ctx, c, {
      x: AFTER.x, y: AFTER.y, pitch: AFTER.pitch, r: AFTER.r, chain: made,
      show: mt.phase === 'idle' ? 0 : made.length, t,
    });
    if (!made.length) pill(ctx, c, 'not read yet', AFTER.x + 90, AFTER.y, { bg: c.labelMuted, size: 15 });
  }

  _drawCost(ctx, c, t) {
    const mt = this._mt;
    const n = mt.tally();
    drawCard(ctx, c, COST_CARD.x, COST_CARD.y, COST_CARD.w, COST_CARD.h);
    pill(ctx, c, 'what it costs', COST_CARD.x + 20, COST_CARD.y + 16, { bg: c.labelMuted, size: 15, align: 'left' });
    const fs = mt.edit === 'none' ? ['no change yet', c.labelMuted]
      : n.scrambled ? ['frameshift: all wrong', c.bad] : ['no frameshift', c.good];
    pill(ctx, c, fs[0], 178, COST_CARD.y + 48, { bg: fs[1], size: 15 });
    // With markers the frame holds, but the skipped pair still costs its bead:
    // the same deletion that avoids a frameshift loses one amino acid.
    if (mt.edit !== 'none' && !n.scrambled) {
      pill(ctx, c, 'one bead lost', 388, COST_CARD.y + 48, { bg: c.warning, size: 15 });
    }
    pill(ctx, c, mt.marked ? 'markers: 1 in 4' : 'markers: none', 560, COST_CARD.y + 48,
      { bg: mt.marked ? c.warning : c.labelMuted, size: 15 });
    const line = mt.edit === 'marker'
      ? [`a marker lost: ${n.swallowed} letters swallowed`, c.bad]
      : mt.marked ? ['a third longer than the real tape', c.labelMuted] : ['compact: three letters, no marker', c.labelMuted];
    const q = mt.edit === 'marker' ? popAt(this.age, 0.2) : null;
    pill(ctx, c, line[0], COST_CARD.x + COST_CARD.w / 2, COST_CARD.y + 86, { bg: line[1], size: 15, ...(q || {}) });
  }

  _drawHint(ctx, c, t) {
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.5);
      pill(ctx, c, 'predict: what does a deletion do now?', W / 2, HINT_Y, { bg: c.warning, size: 16, ...(p || {}) });
      return;
    }
    if (this.stage === S_NAILS) {
      const p = popAt(this.age, 0.2);
      pill(ctx, c, 'compact, and frameshifts are possible', W / 2, NAILS_Y[0], { bg: c.accent, size: 15, ...(p || {}) });
      pill(ctx, c, 'the start codon sets the frame', W / 2, NAILS_Y[1], { bg: c.accent, size: 15, ...(p || {}) });
      return;
    }
    let text = null;
    if (!this._dialled && this._mt.edit === 'none') text = 'turn the dial, then delete a letter';
    else if (this._mt.edit === 'none') text = 'delete one letter';
    else if (this._mt.marked && this._mt.edit === 'del') text = 'now lose a marker';
    if (text) pill(ctx, c, text, W / 2, HINT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
