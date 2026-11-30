/**
 * TapeScene-labelled - blk-l04-07-04-s04 (explain), the four paragraphs of the
 * slide, one beat each. AGCU on its backbone with the 255 tapes it could have
 * been fanned out beneath it; the same counting turned around, six written
 * things that all look alike against the ones that do not; one kind beside four
 * kinds a hundred long, and three letters for every bead of a protein; and the
 * two read out loud by the reader, so the sentence lands on both at once.
 *
 * Beats (splitSteps() counts 4):
 *   0 Choice - AGCU, and the 255 other four-letter tapes it could have been.
 *   1 Around - six tapes that look the same against the ones that do not:
 *              one count, turned around. Another tape fills the right-hand grid.
 *   2 Scale  - one kind, one arrangement per length; four kinds a hundred long,
 *              4^100; three letters for every bead.
 *   3 Need   - the reader reads both: one kind can only count, four kinds can
 *              spell anything.
 *
 * Canvas: tapes arrive with outBack, the grids fill, the reader blinks and its
 * mouth opens; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, font, stadium, drawCard, drawWall, drawShelf, mix, alpha, outBack, mulberry32,
  drawTape, drawMiniTape, drawReader, drawTick, drawCross, drawBead,
  countMessages, groupIndian, digitsOf, TapeCount,
} from './TapeKit.js';

const S_CHOICE = 0, S_AROUND = 1, S_SCALE = 2, S_NEED = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_CHOICE, dwellMs: null }],
  [{ idx: S_AROUND, dwellMs: null }],
  [{ idx: S_SCALE, dwellMs: null }],
  [{ idx: S_NEED, dwellMs: null }],
];

const SHELF_Y = 502;
const FOUR_LETTER_TAPES = countMessages(4, 4);   // 256, the slide's own number
const HUNDRED = 100;
const FAN = 12;                                  // the others drawn under the tape
const FOUND_FOR = 6;                             // the right-hand grid, filled
const RUN_S = 2.4;                               // reading both tapes out
const CELEBRATE_AT = 2.15;
const POP_S = 0.5;                               // the verdict chip's pop-in

export class TapeSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A message is a choice among possibilities. The tape AGCU is one of 256 four-letter tapes, and the ' +
    'other 255 are fanned out beneath it. The same counting turned around: six written things that all look ' +
    'the same spell one arrangement, and six that all differ are six. A tape of one kind ' +
    'of letter has one possible arrangement for every length, so it carries no information beyond its ' +
    'length; a tape of four kinds a hundred letters long has 4 to the 100th possible arrangements, 61 ' +
    'digits of them, and three of those letters spell one bead of a protein. Read out by the reader, one kind ' +
    'can only count, and four kinds can spell anything.';

  static CONTROLS = [
    { type: 'button', id: 'another', label: 'Another tape' },
    { type: 'button', id: 'read', label: 'Read both tapes' },
  ];

  constructor(container, config) {
    super(container, config);
    this._count = new TapeCount(11, FOUND_FOR);
    this._run = -1;
    this._fan = fanOf(this._count.tape, FAN);
    this._foundAt = -1;
  }

  lensRows() { return []; }

  enter(stage) {
    this._count.reset();
    this._run = -1;
    this._foundAt = -1;
    if (stage === S_CHOICE) this._count.tape = 'AGCU';   // the tape the slide names
    this._fan = fanOf(this._count.tape, FAN);
  }

  isControlHidden(id) {
    if (id === 'read') return this.stage !== S_NEED;
    return this.stage > S_AROUND;
  }

  isControlDisabled() {
    return this._run >= 0 && this._run < RUN_S;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'another') this._write();
    else if (id === 'read') this._run = 0;
    this.requestUiUpdate?.();
  }

  /** Write another tape and re-fan the alternatives around it. */
  _write() {
    this._count.write();
    this._fan = fanOf(this._count.tape, FAN);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.isControlDisabled()) return;
    if (this.stage === S_NEED) {
      if (p.y > 330) this._run = 0;
    } else if (this.stage === S_CHOICE) {
      if (p.y > 230) this._write();
      return;
    } else if (this.stage === S_AROUND && p.y > 60 && p.y < 420) {
      this._write();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._run >= 0 && this._run < RUN_S) {
      this._run += d;
      if (this._run >= CELEBRATE_AT && this._foundAt < 0) {
        this._foundAt = 0;
        this.celebrate(510, 160, 34);
      }
    }
    if (this._foundAt >= 0 && this._foundAt < POP_S) this._foundAt += d;
  }

  busy() {
    return (this._run >= 0 && this._run < RUN_S) || (this._foundAt >= 0 && this._foundAt < POP_S);
  }

  // -- paint --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, W - 20, SHELF_Y);
    if (this.stage === S_CHOICE) this._drawChoice(ctx, c, t);
    else if (this.stage === S_AROUND) this._drawAround(ctx, c, t);
    else if (this.stage === S_SCALE) this._drawScale(ctx, c, t);
    else this._drawNeed(ctx, c, t);
  }

  /** Beat 0: the written tape, and the 255 it could have been. */
  _drawChoice(ctx, c, t) {
    const m = this._count;
    pill(ctx, c, 'four letters', 170, 36, { bg: c.accent, size: 15 });
    pill(ctx, c, `possible: ${groupIndian(FOUR_LETTER_TAPES)}`, 512, 36, { bg: c.s1, size: 15 });
    const tw = 62, th = 70;
    const x0 = W / 2 - (4 * tw + 3 * 6) / 2;
    drawTape(ctx, c, m.tape, { x: x0, y: 108, tw, th, gap: 6 });
    pill(ctx, c, 'the one written', W / 2, 216, { bg: c.good, size: 15 });
    drawCard(ctx, c, 20, 234, 640, 228);
    pill(ctx, c, 'the others it could have been', W / 2, 258, { bg: c.raised, size: 14, ink: c.label });
    // twelve of the others, four by three: none of them the one on show
    this._fan.forEach((tape, i) => {
      const k = Math.min(1, Math.max(0, (this.age - 0.12 * i) / 0.4));
      if (k <= 0) return;
      const col = i % 4, row = Math.floor(i / 4);
      ctx.save();
      ctx.globalAlpha *= outBack(k);
      drawMiniTape(ctx, c, tape, 52 + col * 150, 292 + row * 52, 24, 25);
      ctx.restore();
    });
    if (this._count.repeats > 0) {
      drawCross(ctx, 640, 484, 18, c.warning);
    }
    pill(ctx, c, `and ${groupIndian(FOUR_LETTER_TAPES - 1 - this._fan.length)} more`, W / 2 - 26, 484, {
      bg: c.labelMuted, size: 15,
    });
  }

  /** Beat 1: the same counting, turned around. */
  _drawAround(ctx, c, t) {
    const m = this._count;
    pill(ctx, c, 'one count, two ways round', W / 2, 36, { bg: c.accent, size: 15 });
    // the left title names what its own number answers, and so does the right
    this._countCard(ctx, c, 20, 'what they spell',
      ['AAAA', 'AAAA', 'AAAA', 'AAAA', 'AAAA', 'AAAA'], '1', 'look the same', c.s2, -1);
    this._countCard(ctx, c, 354, 'how many we have found',
      m.distinct.slice(0, FOUND_FOR), String(m.found),
      m.found > 1 ? 'all different' : 'one so far', c.s3, m.found);
    pill(ctx, c, 'the same counting, turned around', W / 2, 424, { bg: c.raised, size: 15, ink: c.label });
    if (m.found < FOUND_FOR) {
      pill(ctx, c, `tap for another tape (${m.found} of ${FOUND_FOR})`, W / 2, 466, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 4),
      });
    } else {
      pill(ctx, c, m.repeats > 0 ? `${m.repeats} written before` : 'six tapes, six arrangements', W / 2, 466, {
        bg: c.good, size: 15,
      });
    }
  }

  /** One half of beat 1: a title, a 2x3 grid of tapes, the count, and what it means. */
  _countCard(ctx, c, x, title, tapes, big, note, numCol, found) {
    drawCard(ctx, c, x, 70, 306, 316);
    pill(ctx, c, title, x + 153, 96, { bg: c.raised, size: 14, ink: c.label });
    tapes.forEach((tape, i) => {
      const k = Math.min(1, Math.max(0, (this.age - 0.18 * i) / 0.4));
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha *= outBack(k);
      drawMiniTape(ctx, c, tape, x + 70 + (i % 2) * 126, 134 + Math.floor(i / 2) * 44, 24, 26);
      ctx.restore();
    });
    const pop = found > 0 ? 1 + 0.18 * Math.max(0, 1 - Math.max(0, this.age - found * 0.3) / 0.5) : 1;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, Math.round((big.length > 2 ? 30 : 40) * pop), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(big, x + 153, 292);
    pill(ctx, c, note, x + 153, 348, { bg: numCol, size: 15 });
    if (found > 0) {
      if (this._count.lastWasNew) drawTick(ctx, x + 52, 292, 22, c.good);
      else drawCross(ctx, x + 52, 292, 20, c.bad);
    }
  }

  /** Beat 2: one kind against four, and three letters for every bead. */
  _drawScale(ctx, c, t) {
    pill(ctx, c, 'how many could have been written', W / 2, 36, { bg: c.accent, size: 15 });
    // one kind: one arrangement for every length
    drawCard(ctx, c, 20, 60, 640, 108);
    pill(ctx, c, 'one kind of letter', 120, 88, { bg: c.raised, size: 14, ink: c.label });
    drawTape(ctx, c, 'AAAAAAAAAAAA'.split(''), { x: 36, y: 104, tw: 24, th: 27, gap: 3 });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 34, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', 560, 108);
    pill(ctx, c, 'one arrangement, per length', 528, 150, { bg: c.bad, size: 14 });
    // four kinds, a hundred long
    drawCard(ctx, c, 20, 180, 640, 110);
    pill(ctx, c, 'four kinds, 100 letters', 170, 202, { bg: c.raised, size: 14, ink: c.label });
    const x0 = 40, x1 = 460, step = (x1 - x0) / HUNDRED;
    stadium(ctx, x0 - 10, 240, x1 - x0 + 20, 13);
    ctx.fillStyle = mix(c.raised, c.glass, 0.35);
    ctx.fill();
    // a hundred letters, one tick each, a tall one every ten
    ctx.strokeStyle = alpha(c.s5, 0.95);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < HUNDRED; i++) {
      const x = x0 + (i + 0.5) * step;
      const tall = (i + 1) % 10 === 0;
      ctx.moveTo(x, tall ? 230 : 236);
      ctx.lineTo(x, 240);
    }
    ctx.stroke();
    pill(ctx, c, '100 letters', (x0 + x1) / 2, 274, { bg: c.s5, size: 14 });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 30, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('4^100', 570, 216);
    pill(ctx, c, `${digitsOf(4, HUNDRED)} digits`, 570, 256, { bg: c.good, size: 15 });
    // three letters for every bead
    drawCard(ctx, c, 20, 300, 640, 178);
    pill(ctx, c, 'the order of beads in a protein', W / 2, 322, { bg: c.raised, size: 14, ink: c.label });
    const codes = ['S', 'K', 'A', 'D'];
    const letters = ['AGC', 'AAG', 'GCU', 'GAU'];   // real codons for S, K, A, D
    codes.forEach((code, i) => {
      const cx = 150 + i * 128;
      const k = Math.min(1, Math.max(0, (this.age - 0.25 * i) / 0.45));
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha *= outBack(k);
      drawMiniTape(ctx, c, letters[i], cx - 38, 344, 24, 25);
      ctx.strokeStyle = alpha(c.s5, 0.9);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, 384);
      ctx.lineTo(cx, 396);
      ctx.stroke();
      ctx.setLineDash([]);
      drawBead(ctx, c, cx, 424, 26, { t, ph: i, bob: false, flap: 0, face: 'happy', col: c.s4 });
      pill(ctx, c, code, cx, 466, { bg: c.s4, size: 14 });
      ctx.restore();
    });
  }

  /** Beat 3: the reader reads both, and the two answers sit side by side. */
  _drawNeed(ctx, c, t) {
    const running = this._run >= 0;
    const leftDone = running && this._run > 0.5;
    const rightDone = running && this._run > 1.4;
    pill(ctx, c, 'read both tapes', W / 2, 36, { bg: c.accent, size: 15 });
    // left: one kind
    drawCard(ctx, c, 20, 76, 300, 240);
    pill(ctx, c, 'one kind of letter', 170, 100, { bg: c.raised, size: 14, ink: c.label });
    drawTape(ctx, c, 'AAAAAAAAAAAA'.split(''), { x: 45, y: 128, tw: 19, th: 25, gap: 2 });
    this._readNumber(ctx, c, 170, 200, '1', 40, leftDone);
    pill(ctx, c, 'can only count', 170, 250, { bg: c.bad, size: 15 });
    pill(ctx, c, 'one arrangement', 170, 288, { bg: c.raised, size: 14, ink: c.label });
    // right: four kinds
    drawCard(ctx, c, 360, 76, 300, 240);
    pill(ctx, c, 'four kinds of letter', 510, 100, { bg: c.raised, size: 14, ink: c.label });
    drawTape(ctx, c, 'AUGCAUCGGAUU'.split(''), { x: 385, y: 128, tw: 19, th: 25, gap: 2 });
    this._readNumber(ctx, c, 510, 200, groupIndian(countMessages(4, 12)), 24, rightDone);
    pill(ctx, c, 'can spell anything', 510, 250, { bg: c.good, size: 15 });
    pill(ctx, c, 'about 17 million', 510, 288, { bg: c.raised, size: 14, ink: c.label });
    // the reader, and the sentence the two answers together nail
    drawReader(ctx, c, 158, 396, 0.86, t, { mood: rightDone ? 'wow' : running ? 'read' : 'idle' });
    pill(ctx, c, 'the reader', 158, 444, { bg: c.raised, size: 14, ink: c.label });
    if (!running) {
      pill(ctx, c, 'or tap the reader', 468, 396, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 4) });
    } else {
      pill(ctx, c, leftDone ? 'one message, always the same' : 'reading the first tape', 468, 380, {
        bg: leftDone ? c.warning : c.accent, size: 15,
      });
      pill(ctx, c, rightDone ? 'and 1,67,77,216 it could have said' : 'reading the second tape', 468, 424, {
        bg: rightDone ? c.good : c.accent, size: 15,
      });
    }
    const p = popAt(this._foundAt, 0.1);
    if (p) pill(ctx, c, 'information needs difference', W / 2, 480, { bg: c.good, size: 15, ...p });
  }

  /** A count that only appears once the reader has got to it. */
  _readNumber(ctx, c, x, y, text, size, done) {
    ctx.fillStyle = done ? c.label : c.labelMuted;
    ctx.font = font(c, 800, size, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(done ? text : '?', x, y);
  }
}

/**
 * `n` other four-letter tapes, never the one on show and never repeating each
 * other, from a fixed stream so the fan is the same picture on every mount.
 */
function fanOf(written, n) {
  const out = [];
  const seen = new Set([written]);
  const rnd = mulberry32(4);
  let guard = 0;
  while (out.length < n && guard++ < 400) {
    let t = '';
    for (let i = 0; i < 4; i++) t += 'AGCU'[Math.floor(rnd() * 4) % 4];
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}
