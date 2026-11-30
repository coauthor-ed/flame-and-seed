/**
 * ReadTheTapeScene-preview-no-spares - blk-l06-03-03-s05 (what-if, a preview).
 * Kabir wants the spare words switched off now. Ajji says that one is worth its
 * own day, and it is one of the ten: the dial on the bench really does turn the
 * code over from sixty-one codons naming twenty beads to sixty-one codons naming
 * sixty-one beads, one codon each. What that does to a typo is tomorrow's, so
 * the run itself stays behind a padlock and the learner keeps their prediction.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the message with one third letter marked, the tally of the code
 *             as it stands, and the question. Every control is hidden: the
 *             prediction comes before the dial.
 *   1 run   - the dial. Off: the strict code, one codon one bead, and the tally
 *             turns over to 61. What it does to the marked typo stays locked.
 *   2 nails - the message, the tally and the padlock all still on screen, the
 *             takeaway chips pop in, and the dial is still live.
 *
 * Canvas: the tally turning over as the code is swapped and the padlock
 * dropping over the result; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, rr, drawCard, drawWall, drawShelf, W } from '../shared/StoryKit.js';
import {
  MSG_BY_KEY, OBS, WH, aaName, beadOfCodon, chainBead, drawLetters,
  drawDial, hitDial, drawPadlock, drawKabir,
} from './ReadTheTapeKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The message the preview reads, and the codon whose third letter is marked.
 *  AAA and AAG are both lysine: the spare word this lesson is about. */
const KEY = 'a';
const MARK_AT = 1;                    // the 2nd codon: AAA
const MARK_TO = 'G';                   // AAG: the same bead, under today's code
const MARK_FROM = 'A';

const MAIN = { x: 24, y: 40, w: 632, h: 124 };
const TAPE = { x: 44, y: 76, w: 592, h: 68 };
const TALLY = { x: 24, y: 176, w: 300, h: 172 };
const LOCK = { x: 340, y: 176, w: 316, h: 172 };
const DIAL = { x: 24, y: 360, w: 496, h: 92 };
const FOOT_Y = 490;
/** How long the padlock and the verdict keep counting, in seconds. */
const POP_S = 1.8;

export class ReadTheTapeScenePreviewNoSpares extends StoryScene {
  static CONTINUOUS = false;   // the tally turning over, the padlock dropping
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A preview of what tomorrow will do. The message on the tape is AUG AAA GGC UAA and the third letter of '
    + 'its second codon is marked. Today the code has sixty-one codons naming only twenty beads, so lysine is '
    + 'spelled AAA or AAG: two words for one bead. Predict first what a third-letter typo does. Turning the '
    + 'dial to OFF swaps in the strict code, sixty-one codons for sixty-one beads, one codon each, with every '
    + 'spare word gone. What that does to the marked typo is not shown: the result is behind a padlock and '
    + 'held for tomorrow.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Spare words: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Spare words: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'lock', label: 'Show the padlock' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._dialled = false;
    this._turn = 1;             // 1 = today's code, 0 = the strict code
    this._want = 1;
    this._lockAt = -1;          // age of the padlock dropping
    this._found = -1;
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    this._lockAt = -1;
    this._found = -1;
    if (stage === S_SETUP) {
      this.mode = 'on';
      this._dialled = false;
      this._turn = 1;
      this._want = 1;
    } else {
      this._lockAt = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden() {
    return this.stage === S_SETUP;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._want = id === 'off' ? 0 : 1;
      this._lockAt = 0;
    } else if (id === 'lock') {
      this._lockAt = 0;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    const id = hitDial(this._dial, p);
    if (id) {
      this.mode = id;
      this._dialled = true;
      this._want = id === 'off' ? 0 : 1;
      this._lockAt = 0;
      this.requestUiUpdate?.();
    }
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._lockAt >= 0 && this._lockAt < 1.8) this._lockAt += d;
    const step = d / 0.5;
    if (this._turn < this._want) this._turn = Math.min(this._want, this._turn + step);
    else if (this._turn > this._want) this._turn = Math.max(this._want, this._turn - step);
    if (this._lockAt >= 0.4 && this._found < 0 && this.stage === S_NAILS) {
      this._found = 0;
      this.celebrate(W / 2, 300, 22);
    }
    if (this._found >= 0 && this._found < POP_S) this._found += d;
  }

  busy() {
    return this._turn !== this._want
      || (this._lockAt >= 0 && this._lockAt < 1.8)
      || (this._found >= 0 && this._found < POP_S);
  }

  // -- Drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, WH.benchY);
    this._top(ctx, c, t);
    this._tally(ctx, c);
    this._lock(ctx, c);
    if (this.stage === S_SETUP) {
      // the switch is not on the bench yet: the prediction comes first
      this._dial = null;
      ctx.save();
      ctx.strokeStyle = c.stroke;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      rr(ctx, DIAL.x, DIAL.y, DIAL.w, DIAL.h, 12);
      ctx.stroke();
      ctx.restore();
      const q = popAt(this.age, 0.4);
      pill(ctx, c, 'the switch waits for your prediction', DIAL.x + DIAL.w / 2, DIAL.y + 40,
        { bg: c.labelMuted, size: 15, ...(q || {}) });
    } else {
      this._dial = drawDial(ctx, c, { box: DIAL, title: "Kabir's switch: the spare words", mode: this.mode });
    }
    drawShelf(ctx, c, 528, 656, 452);
    drawKabir(ctx, c, 592, 452, 0.62,
      this.stage === S_SETUP ? 'think' : this.mode === 'off' ? 'oops' : 'proud', t);
    this._chips(ctx, c, t);
  }

  /** The message with its third letter marked. */
  _top(ctx, c, t) {
    drawCard(ctx, c, MAIN.x, MAIN.y, MAIN.w, MAIN.h);
    pill(ctx, c, `${MSG_BY_KEY[KEY].tag}: ${MSG_BY_KEY[KEY].codons.join(' ')}`, MAIN.x + 12, MAIN.y + 22,
      { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'one third letter marked', MAIN.x + MAIN.w - 12, MAIN.y + 22,
      { bg: c.warning, size: 15, align: 'right' });
    const msg = MSG_BY_KEY[KEY];
    const n = msg.codons.join('').length;
    const x0 = Math.round(TAPE.x + (TAPE.w - n * OBS.tile.pitch) / 2);
    const marked = MARK_AT * 3 + 2;
    drawLetters(ctx, c, {
      x: x0, y: TAPE.y, letters: msg.codons.join(''), w: OBS.tile.w, h: OBS.tile.h,
      pitch: OBS.tile.pitch,
      state: (j) => (j === marked ? 'typo' : j < marked ? 'read' : 'wait'),
    });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText("5'", MAIN.x + 16, TAPE.y + OBS.tile.h / 2 + 1);
    ctx.textAlign = 'right';
    ctx.fillText("3'", MAIN.x + MAIN.w - 16, TAPE.y + OBS.tile.h / 2 + 1);
  }

  /** The two big numbers: how many codons, and how many beads they name. */
  _tally(ctx, c) {
    const k = this._turn;                  // 1 today, 0 strict
    const beads = Math.round(20 * k + 61 * (1 - k));
    const spares = Math.round(18 * k);
    drawCard(ctx, c, TALLY.x, TALLY.y, TALLY.w, TALLY.h);
    pill(ctx, c, 'the code', TALLY.x + 12, TALLY.y + 22, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, this.mode === 'off' ? 'spares OFF' : 'spares ON', TALLY.x + TALLY.w - 12, TALLY.y + 22,
      { bg: this.mode === 'off' ? c.bad : c.good, size: 15, align: 'right' });
    const num = (v, txt, col, x) => {
      ctx.fillStyle = col;
      ctx.font = font(c, 800, 30, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(v), x, TALLY.y + 80);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.fillText(txt, x, TALLY.y + 116);
    };
    num(61, 'codons', c.accent, TALLY.x + 78);
    pill(ctx, c, '\u2192', TALLY.x + 132, TALLY.y + 80, { bg: c.labelMuted, size: 15 });
    num(beads, 'beads', beads <= 20 ? c.good : c.bad, TALLY.x + 218);
    pill(ctx, c, spares ? `${spares} of 20 beads have spares` : 'no spare words at all',
      TALLY.x + TALLY.w / 2, TALLY.y + 140, { bg: spares ? c.warning : c.bad, size: 15 });
  }

  /** The padlock over the result, and the two beads it would land between. */
  _lock(ctx, c) {
    const age = this._lockAt;
    const locked = age >= 0;
    drawCard(ctx, c, LOCK.x, LOCK.y, LOCK.w, LOCK.h);
    pill(ctx, c, 'the typo', LOCK.x + 12, LOCK.y + 22,
      { bg: c.labelMuted, size: 15, align: 'left' });
    const codon = MSG_BY_KEY[KEY].codons[MARK_AT];
    const y = LOCK.y + 76;
    pill(ctx, c, `${codon.slice(0, 2)}${MARK_FROM} \u2192 ${codon.slice(0, 2)}${MARK_TO}`,
      LOCK.x + 108, y, { bg: c.warning, size: 17, display: true });
    const q = popAt(Math.max(0, age), 0.2);
    // today's code names the bead and says so. With the spares off, what that
    // codon names is exactly what is being withheld, so it stays a question.
    const real = beadOfCodon(codon);
    if (this.mode === 'on' && real) {
      chainBead(ctx, c, real, LOCK.x + 52, LOCK.y + 124, 15, {});
      pill(ctx, c, aaName(real), LOCK.x + 104, LOCK.y + 124, { bg: c.labelMuted, size: 14 });
    } else if (this.mode === 'off') {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(LOCK.x + 52, LOCK.y + 124, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, 'a bead of its own', LOCK.x + 112, LOCK.y + 124, { bg: c.labelMuted, size: 14 });
    }
    pill(ctx, c, locked ? 'held for tomorrow' : 'not yet run', LOCK.x + LOCK.w / 2, LOCK.y + 154,
      { bg: locked ? c.warning : c.labelMuted, size: 15, ...(q || {}) });
    const bob = 1 + 0.05 * Math.sin(Math.max(0, age) * 3);
    drawPadlock(ctx, c, LOCK.x + LOCK.w - 52, y - 2, bob * (locked ? 1 : 0.85));
  }

  // -- Chips -------------------------------------------------------------------

  _chips(ctx, c, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    pill(ctx, c, 'one of the ten most important what-ifs', 24, WH.chipsY,
      { bg: c.labelMuted, size: 15, align: 'left' });
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.3);
      pill(ctx, c, 'predict: what does a third-letter typo do now?', W / 2, FOOT_Y,
        { bg: c.warning, size: 17, scale: pulse, ...(q || {}) });
      return;
    }
    if (this.stage === S_RUN) {
      pill(ctx, c, this._dialled ? 'the result is tomorrow\u2019s' : 'turn the dial', W / 2, FOOT_Y,
        { bg: this._dialled ? c.labelMuted : c.accent, size: this._dialled ? 16 : 17,
          ...(this._dialled ? {} : { scale: pulse }) });
      return;
    }
    // The two codes, each named, and the one the dial is not on held back in
    // grey so this row cannot contradict the tally card above it.
    const on = this.mode === 'on';
    const chips = [
      ['today: 61 codons, 20 beads', on ? c.good : c.labelMuted],
      ['spares off: 61 beads, one each', on ? c.labelMuted : c.bad],
    ];
    let x = 40;
    chips.forEach(([txt, col], i) => {
      const p = popAt(this.age, 0.2 + i * 0.25);
      const r = pill(ctx, c, txt, x, FOOT_Y, { bg: col, size: 15, align: 'left', ...(p || {}) });
      x = r.x0 + r.w + 10;
    });
  }
}
