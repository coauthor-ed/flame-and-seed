/**
 * WordCounterScene-overlapping - blk-l06-03-01-s05 (what-if). Kabir's
 * overlapping code: the same twelve letters read with the frame shifted by one
 * instead of stepping three, and the bin of twenty recipes it can and cannot
 * spell.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup  - Kabir's frame on the message, the empty bin, and the question:
 *              predict first, how much can one letter change? Two chips to tap.
 *   1 run    - the "words overlap" dial. Turning it shifts the frame by one, so
 *              one letter moves three beads, and the bin fills or does not.
 *              "Spell the bin" walks the reader over the twenty recipes.
 *   2 nails  - the result holds, the dial stays live, and the real reading rule
 *              is named: three at a time, no overlap, any bead after any bead.
 *
 * Canvas: the reader's frame sweeps the message, beads jump when a letter
 * changes, and the bin fills slot by slot. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, rr, alpha, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  MSG_N, CHANGE_I, BIN_N, binRecipe, drawLetter, drawBead, drawSlot, drawMark, Overlap,
} from './WordCounterKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const KABIR = { x: 66, y: 152, s: 0.46 };
const STRIP = { x: 124, y: 92, pitch: 40, w: 36, h: 26 };
const STRIP_MID = STRIP.x + 6 * STRIP.pitch;
const BEAD_Y = 164, BEAD_R = 11;
const BIN = { x0: 92, y0: 228, dx: 106, dy: 50, cols: 5, slotW: 96, slotH: 32 };
const NOTE = 'stand-in table';

export class WordCounterSceneOverlapping extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Kabir\'s overlapping code. Twelve letters on the message are read either three at a time, the way the cell reads ' +
    'them, or shifted by one, the way Kabir proposes. Changing the middle letter moves one bead in the real code but ' +
    'three beads in his, because there one letter is part of three codons. Spelling the bin of twenty three-bead ' +
    'recipes: the real reading rule spells all twenty, because any bead can follow any bead, while Kabir\'s shifted ' +
    'frame spells two, and no shifted frame could spell more than one recipe in eight.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Words overlap: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Words overlap: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'spell', label: 'Spell the bin' },
    { type: 'button', id: 'change', label: 'Change one letter' },
  ];

  constructor(container, config) {
    super(container, config);
    this._ov = new Overlap();
    this.mode = 'on';
    this._dialled = false;
    this._pick = null;
    this._pickHits = [];
    this._found = false;
    this._prevStage = -1;
  }

  enter(stage) {
    const prev = this._prevStage;
    this._prevStage = stage;
    if (stage === S_NAILS && prev === S_RUN) return;   // the nails beat keeps the result on screen
    this._ov.setMode(this.mode);
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._ov.busy(); }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._ov.setMode(id);
    } else if (id === 'spell') this._ov.spell();
    else if (id === 'change') this._change(CHANGE_I);
    this.requestUiUpdate?.();
  }

  _change(i) {
    const n = this._ov.changeLetter(i);
    if (this.mode === 'on' && n >= 2 && !this._found) {
      this._found = true;
      this.celebrate(STRIP_MID, BEAD_Y, 30);
    }
  }

  pointerUp(p) {
    if (this._ov.busy()) return;
    for (const h of this._pickHits) {
      if (p.x >= h.x0 && p.x <= h.x0 + h.w && p.y >= h.y0 && p.y <= h.y0 + h.h) { this._pick = h.key; return; }
    }
    if (this.stage === S_SETUP) return;
    const i = Math.floor((p.x - STRIP.x) / STRIP.pitch);
    if (i >= 0 && i < MSG_N && p.y >= STRIP.y - 6 && p.y <= STRIP.y + STRIP.h + 6) this._change(i);
  }

  update(d) { this._ov.step(d); }
  busy() { return this._ov.busy(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawHead(ctx, c, t);
    this._drawStrip(ctx, c, t);
    this._drawBeads(ctx, c, t);
    this._drawBin(ctx, c, t);
    this._drawBeat(ctx, c, t);
  }

  _mood() {
    if (this.stage === S_SETUP) return 'proud';
    if (this._ov.phase === 'done') return this.mode === 'on' ? 'oops' : 'think';
    return 'think';
  }

  _drawHead(ctx, c, t) {
    pill(ctx, c, this.mode === 'on' ? "Kabir's words overlap" : 'the real code', 656, 28,
      { bg: this.mode === 'on' ? c.s5 : c.s3, size: 15, align: 'right' });
    pill(ctx, c, this.mode === 'on' ? 'frame shifts by one' : 'frame: three at a time', 656, 60,
      { bg: c.raised, ink: c.label, size: 14, align: 'right' });
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, this._mood(), t);
  }

  _drawStrip(ctx, c, t) {
    const ov = this._ov;
    const letters = ov.msg.split('');
    rr(ctx, STRIP.x - 10, STRIP.y - 8, MSG_N * STRIP.pitch + 14, STRIP.h + 16, 10);
    ctx.fillStyle = alpha(c.raised, 0.92);
    ctx.fill();
    const start = ov.starts[ov.cursor] ?? 0;
    const fx = STRIP.x + start * STRIP.pitch - 2;
    const fw = ov.readStep === 1 ? STRIP.pitch * 2 + STRIP.w : STRIP.pitch * 3 - 4;
    rr(ctx, fx, STRIP.y - 4, fw, STRIP.h + 8, 8);
    ctx.fillStyle = alpha(c.accent, 0.22);
    ctx.fill();
    for (let i = 0; i < MSG_N; i++) {
      drawLetter(ctx, c, STRIP.x + i * STRIP.pitch, STRIP.y, STRIP.w, STRIP.h, letters[i], { size: 15 });
    }
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    const by = STRIP.y + STRIP.h + 9;
    ctx.beginPath();
    ctx.moveTo(fx + 1, by - 3);
    ctx.lineTo(fx + 1, by);
    ctx.lineTo(fx + fw - 4, by);
    ctx.arc(fx + fw - 4, by + 3, 3, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(fx + 1, by + 3);
    ctx.stroke();
    pill(ctx, c, 'the message', STRIP.x, 76, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  _drawBeads(ctx, c, t) {
    const ov = this._ov;
    const flash = ov.changeT >= 0 ? Math.max(0, 1 - ov.changeT / 1.4) : 0;
    ov.starts.forEach((s, k) => {
      const moved = ov.moved.includes(k);
      drawBead(ctx, c, STRIP.x + s * STRIP.pitch + STRIP.w / 2, BEAD_Y, BEAD_R + (moved ? 2 * flash : 0),
        { ring: moved ? mix(c.warning, c.bgDeep, 0.15 * (1 - flash)) : null });
    });
    const many = ov.readStep === 1;   // in Kabir's frame one letter is part of three codons
    const txt = ov.changeT >= 0
      ? `one letter \u2192 ${ov.changed} bead${ov.changed === 1 ? '' : 's'}`
      : `each letter: ${many ? 3 : 1} codon${many ? 's' : ''}`;
    pill(ctx, c, txt, 410, 200, { bg: ov.changeT >= 0 ? (many ? c.warning : c.good) : c.raised, ink: c.label, size: 15 });
  }

  _drawBin(ctx, c, t) {
    const ov = this._ov;
    pill(ctx, c, `the bin: ${BIN_N} recipes`, BIN.x0, 200, { bg: c.labelMuted, size: 15, align: 'left' });
    for (let i = 0; i < BIN_N; i++) {
      const x = BIN.x0 + (i % BIN.cols) * BIN.dx;
      const y = BIN.y0 + Math.floor(i / BIN.cols) * BIN.dy;
      if (i >= ov.filled) { drawSlot(ctx, c, x, y, BIN.slotW, BIN.slotH, { a: 0.3 }); continue; }
      const r = binRecipe(i);
      const lit = Math.max(1, ov.prefixOf(r));
      for (let b = 0; b < r.length; b++) drawBead(ctx, c, x + 18 + b * 22, y + BIN.slotH / 2, 8, { ghost: b >= lit });
      drawMark(ctx, c, x + 84, y + BIN.slotH / 2, lit === r.length, 9);
    }
  }

  _drawBeat(ctx, c, t) {
    const ov = this._ov;
    this._pickHits = [];
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'predict: how much can one letter change?', 340, 452, { bg: c.warning, size: 15, ...q });
      const a = pill(ctx, c, '1 bead', 268, 496, { bg: this._pick === '1' ? c.accent : c.raised, ink: c.label, size: 15 });
      const b = pill(ctx, c, '3 beads', 412, 496, { bg: this._pick === '3' ? c.accent : c.raised, ink: c.label, size: 15 });
      this._pickHits = [{ ...a, key: '1' }, { ...b, key: '3' }];
      return;
    }
    if (this.stage === S_NAILS) {
      const a = popAt(this.age, 0.3);
      if (a) pill(ctx, c, 'the real code: no overlap', 250, 444, { bg: c.good, size: 15, ...a });
      if (this._pick) {
        const right = this.mode === 'on' ? '3' : '1';
        const k = popAt(this.age, 0.8);
        if (k) pill(ctx, c, `your pick: ${this._pick === right ? 'right' : 'not quite'}`, 540, 444,
          { bg: this._pick === right ? c.good : c.bad, size: 15, ...k });
      }
      if (ov.phase === 'done') {
        const ok = ov.tally().ok;
        pill(ctx, c, `${ok} of ${BIN_N} spelled`, 656, 452, { bg: ok >= BIN_N ? c.good : c.bad, size: 15, align: 'right' });
      }
      const b = popAt(this.age, 0.9);
      if (b) pill(ctx, c, 'any bead after any bead', 272, 490, { bg: c.s1, size: 15, ...b });
      pill(ctx, c, NOTE, 656, 504, { bg: c.labelMuted, size: 14, align: 'right' });
      return;
    }
    if (ov.phase === 'done') {
      const ok = ov.tally().ok;
      pill(ctx, c, `${ok} of ${BIN_N} spelled`, 340, 452, { bg: ok >= BIN_N ? c.good : c.bad, size: 16 });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 452, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (ov.changeT >= 0 && ov.changeT < 2.2) {
      pill(ctx, c, this.mode === 'on' ? 'one letter, three beads' : 'one letter, one bead', 340, 452,
        { bg: this.mode === 'on' ? c.warning : c.good, size: 15 });
    }
    pill(ctx, c, NOTE, 656, 500, { bg: c.labelMuted, size: 14, align: 'right' });
  }
}
