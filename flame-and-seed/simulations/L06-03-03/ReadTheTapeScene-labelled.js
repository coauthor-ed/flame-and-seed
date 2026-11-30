/**
 * ReadTheTapeScene-labelled - blk-l06-03-03-s03 (explain). The code, one
 * paragraph at a time: the start codon and the frame it sets, the three full
 * stops, the sixty-one codons that name only twenty beads, one table read the
 * same way by nearly everything alive, and the whole of it in one picture.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Start - AUG at the head of almost every message: it names methionine, and one
 *             tape cut three ways gives three chains, only one of them the
 *             message.
 *   1 Stops - UAA, UAG and UGA name no bead. The reader stops and the chain
 *             lets go. The three plates light one at a time.
 *   2 Spare - lysine is AAA or AAG, leucine has six: sixty-one codons for
 *             twenty beads. Pick a bead and watch its codons arrive.
 *   3 Same  - a moong seed, a bacterium, a bee and Kabir, all reading the same
 *             sixty-four, all calling AUG methionine.
 *   4 Whole - read from AUG in threes to a stop, a third-letter typo, and the
 *             chain that comes out unchanged. Confetti.
 *
 * Canvas: the frame sliding, the chain coming loose, the codons of a
 * spare-word family landing one at a time; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, alpha, font, drawCard, drawWall, drawShelf, W,
} from '../shared/StoryKit.js';
import {
  TapeRun, MSG_BY_KEY, START, STOPS, OBS, EXP, AMINO, aaName,
  codonsForBead, chainBead, drawMark, drawTape, drawFrames, drawStops, drawBeadRow,
  drawBeadRack, drawReaders, drawTableMap, TABLE_COUNTS, SPARE_COUNT,
} from './ReadTheTapeKit.js';

const S_START = 0, S_STOPS = 1, S_SPARE = 2, S_SAME = 3, S_WHOLE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_START, dwellMs: null }],
  [{ idx: S_STOPS, dwellMs: null }],
  [{ idx: S_SPARE, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
  [{ idx: S_WHOLE, dwellMs: null }],
];

/** The message every explain beat reads. */
const KEY = 'a';
/** The last beat changes the third letter of the third codon: GGC and GGA are
 *  both glycine, so the chain comes out the same. */
const TYPO_AT = 2;
const TYPO_TO = 'A';

const TAPE_BOX = { x: 44, y: 116, w: 592, h: 68 };
const FRAMES_BOX = { x: 44, y: 300, w: 592, h: 152 };
const STOPS_BOX = { x: 44, y: 58, w: 592, h: 196 };
const BEADROW_BOX = { x: 44, y: 300, w: 592, h: 152 };
const READERS_BOX = { x: 44, y: 116, w: 592, h: 140 };
const MAP_BOX = { x: 44, y: 300, w: 592, h: 152, pitch: 22, sq: 18, gap: 18 };
const FOOT_Y = 490;
/** One bead every this many seconds as a spare-word family arrives. */
const REVEAL_S = 0.22;
/** How long a verdict keeps counting, in seconds. */
const POP_S = 1.8;

export class ReadTheTapeSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // a reading, a reveal, a celebration: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What the code is. Almost every message begins with AUG, which names methionine and, because the reader '
    + 'starts there, also sets which three letters count as a word: one tape cut three ways gives three '
    + 'different chains, and only the reading from the first letter is the message. Three codons, UAA, UAG '
    + 'and UGA, name no bead; the reader stops at one of them and lets the chain go. The other sixty-one '
    + 'codons name only twenty beads, so most beads have spare words: lysine is AAA or AAG, leucine has six '
    + 'codons, and the codons for one bead usually differ in the third letter. Nearly every living thing '
    + 'reads the same table, so every codon means the same bead in a moong seed, a bacterium, a bee and a '
    + 'person, which is why a human gene put into a bacterium can make a human protein. Read from AUG three '
    + 'letters at a time to a stop, and most third-letter typos change nothing at all.';

  static CONTROLS = [
    {
      type: 'select', id: 'bead', label: 'Bead:',
      options: AMINO.map((a) => ({ value: a.code, label: a.name })),
    },
    { type: 'button', id: 'again', label: 'Read it again' },
    { type: 'button', id: 'stopGo', label: 'Next full stop' },
    { type: 'button', id: 'next', label: 'Next reader' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new TapeRun(KEY);
    this._bead = 'K';            // lysine: the slide names it
    this._stopAt = 0;            // which full stop is lit
    this._reader = 0;            // which of the four readers is lit
    this._reveal = 0;            // codons shown so far
    this._done = -1;             // age of the celebration
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    this._stopAt = 0;
    this._reader = 0;
    this._reveal = codonsForBead(this._bead).length;
    this._done = -1;
    this._run.reset(KEY);
    if (stage === S_START || stage === S_WHOLE) {
      if (stage === S_WHOLE) this._run.typo(TYPO_AT, TYPO_TO);
      else this._run.start();
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    if (id === 'bead') return s !== S_SPARE;
    if (id === 'stopGo') return s !== S_STOPS;
    if (id === 'next') return s !== S_SAME;
    if (id === 'again') return s !== S_START && s !== S_WHOLE;
    return true;
  }

  isControlDisabled() {
    return this._run.going;
  }

  getControlValue(id) {
    return id === 'bead' ? this._bead : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'bead') {
      if (!AMINO.some((a) => a.code === value)) return;
      this._bead = value;
      this._reveal = 0;
    } else if (id === 'again') {
      this._run.reset(KEY);
      if (this.stage === S_WHOLE) this._run.typo(TYPO_AT, TYPO_TO);
      else this._run.start();
    } else if (id === 'stopGo') {
      this._stopAt = (this._stopAt + 1) % STOPS.length;
    } else if (id === 'next') {
      this._reader = (this._reader + 1) % 4;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_SAME) return;
    const b = READERS_BOX;
    const cw = 136;
    const gap = (b.w - 4 * cw) / 3;
    for (let i = 0; i < 4; i++) {
      const x = b.x + i * (cw + gap);
      if (p.x >= x && p.x <= x + cw && p.y >= b.y - 20 && p.y <= b.y + b.h + 20) {
        this._reader = i;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    const ev = this._run.step(d);
    if (ev) this.requestUiUpdate?.();
    if (this._run.finishedAt >= 0 && this._run.finishedAt < POP_S) this._run.finishedAt += d;
    const n = codonsForBead(this._bead).length;
    if (this.stage === S_SPARE && this._reveal < n) {
      this._reveal = Math.min(n, this._reveal + d / REVEAL_S);
    }
    if (this.stage === S_WHOLE && this._run.released && this._done < 0) {
      this._done = 0;
      this.celebrate(W / 2, EXP.sub.y + 80, 30);
    }
    if (this._done >= 0 && this._done < POP_S) this._done += d;
  }

  busy() {
    const n = codonsForBead(this._bead).length;
    return this._run.busy()
      || (this.stage === S_SPARE && this._reveal < n)
      || (this._done >= 0 && this._done < POP_S);
  }

  // -- Drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, EXP.benchY);
    if (this.stage === S_START) this._start(ctx, c, t);
    else if (this.stage === S_STOPS) this._stops(ctx, c, t);
    else if (this.stage === S_SPARE) this._spare(ctx, c, t);
    else if (this.stage === S_SAME) this._same(ctx, c, t);
    else this._whole(ctx, c, t);
    this._chips(ctx, c, t);
  }

  /** Beat 0: the start codon, and the three ways one tape can be cut. */
  _start(ctx, c, t) {
    drawCard(ctx, c, EXP.main.x, EXP.main.y, EXP.main.w, EXP.main.h);
    pill(ctx, c, 'almost every message begins with AUG', EXP.main.x + 12, EXP.main.y + 22,
      { bg: c.accent, size: 15, align: 'left' });
    const tape = drawTape(ctx, c, this._run, { box: TAPE_BOX });
    const cx = tape.x0 + OBS.tile.pitch * 1.5;
    const carry = this._run.going ? this._run.carrying() : null;
    if (carry) chainBead(ctx, c, carry.bead, cx, TAPE_BOX.y + 92, 17, { glow: true, scale: carry.pop });
    // AUG, and the bead it names
    pill(ctx, c, START, cx, TAPE_BOX.y + 130, { bg: c.good, size: 20, display: true });
    ctx.save();
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(cx, TAPE_BOX.y + 120);
    ctx.lineTo(cx, TAPE_BOX.y + 104);
    ctx.stroke();
    ctx.restore();
    chainBead(ctx, c, 'M', cx + 118, TAPE_BOX.y + 130, 20, { glow: !!this._run.going });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(aaName('M'), cx + 118, TAPE_BOX.y + 158);
    pill(ctx, c, 'begin here', EXP.main.x + EXP.main.w - 14, TAPE_BOX.y + 114,
      { bg: c.warning, size: 15, align: 'right' });
    pill(ctx, c, 'and read in threes', EXP.main.x + EXP.main.w - 14, TAPE_BOX.y + 146,
      { bg: c.accent, size: 15, align: 'right' });
    drawFrames(ctx, c, { box: FRAMES_BOX, msg: MSG_BY_KEY[KEY], on: 0, age: 1 });
  }

  /** Beat 1: the three full stops, and the chain letting go. */
  _stops(ctx, c, t) {
    drawStops(ctx, c, { box: STOPS_BOX, on: this._stopAt });
    drawCard(ctx, c, EXP.sub.x, EXP.sub.y, EXP.sub.w, EXP.sub.h);
    pill(ctx, c, 'the chain lets go', EXP.sub.x + 12, EXP.sub.y + 22,
      { bg: c.labelMuted, size: 15, align: 'left' });
    const chain = this._run.origChain;
    chain.forEach((b, i) => {
      const x = 150 + i * 62;
      if (i > 0) {
        ctx.save();
        ctx.strokeStyle = alpha(c.stroke, 0.95);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 62 + 18, 404);
        ctx.lineTo(x - 18, 404);
        ctx.stroke();
        ctx.restore();
      }
      chainBead(ctx, c, b, x, 404, 18, popAt(this.age - i * 0.2, 0) || {});
    });
    const sx = 150 + chain.length * 62 - 4;
    pill(ctx, c, STOPS[this._stopAt], sx, 404, { bg: c.bad, size: 17, display: true });
    pill(ctx, c, 'nothing added', 640, 404, { bg: c.warning, size: 15, align: 'right' });
    pill(ctx, c, `${TABLE_COUNTS.stops} of ${TABLE_COUNTS.total} codons name no bead`,
      EXP.sub.x + EXP.sub.w - 14, EXP.sub.y + 22, { bg: c.accent, size: 15, align: 'right' });
    pill(ctx, c, 'the reader stops and lets the chain go', W / 2, 448,
      { bg: c.labelMuted, size: 16 });
  }

  /** Beat 2: one bead, and every codon that names it. */
  _spare(ctx, c, t) {
    drawCard(ctx, c, EXP.main.x, EXP.main.y, EXP.main.w, EXP.main.h);
    const all = codonsForBead(this._bead);
    pill(ctx, c, `${this._bead}: ${all.length} codon${all.length === 1 ? '' : 's'} name it`,
      EXP.main.x + 12, EXP.main.y + 22, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'ringed: the letter that changes', EXP.main.x + EXP.main.w - 14,
      EXP.main.y + 22, { bg: c.warning, size: 15, align: 'right' });
    const pitch = Math.min(116, 520 / Math.max(1, all.length));
    drawBeadRack(ctx, c, {
      code: this._bead, y: 118, pitch, show: this._reveal,
      hi: all[Math.max(0, Math.round(this._reveal) - 1)],
      beadX: W / 2, beadY: 204, beadR: 26,
    });
    drawBeadRow(ctx, c, { box: BEADROW_BOX, code: this._bead });
  }

  /** Beat 3: nearly everything alive reads the same table. */
  _same(ctx, c, t) {
    drawCard(ctx, c, EXP.main.x, EXP.main.y, EXP.main.w, EXP.main.h);
    pill(ctx, c, 'the same sixty-four, in all four', EXP.main.x + 12, EXP.main.y + 22,
      { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'all four: AUG is methionine', EXP.main.x + EXP.main.w - 12, EXP.main.y + 22,
      { bg: c.good, size: 15, align: 'right' });
    drawReaders(ctx, c, { box: READERS_BOX, on: this._reader, codon: `${START} = M`, t });
    drawTableMap(ctx, c, {
      box: MAP_BOX, hi: START, also: [], tag: 'one table, four readers',
      note: `${TABLE_COUNTS.named} codons, ${TABLE_COUNTS.beads} beads`,
    });
  }

  /** Beat 4: the whole of it, with a third-letter typo in the tape. */
  _whole(ctx, c, t) {
    drawCard(ctx, c, EXP.main.x, EXP.main.y, EXP.main.w, EXP.main.h);
    pill(ctx, c, `AUG AAA ${this._run.codons[TYPO_AT]} UAA`, EXP.main.x + 12, EXP.main.y + 22,
      { bg: c.accent, size: 15, align: 'left' });
    drawTape(ctx, c, this._run, { box: TAPE_BOX });
    const rows = [
      { tag: 'as written', beads: this._run.origChain, col: c.labelMuted },
      { tag: 'after the typo', beads: this._run.chain, col: c.warning },
    ];
    rows.forEach((row, ri) => {
      const y = 224 + ri * 42;
      pill(ctx, c, row.tag, 60, y, { bg: row.col, size: 15, align: 'left' });
      row.beads.forEach((b, i) => {
        const x = 250 + i * 58;
        if (i > 0) {
          ctx.save();
          ctx.strokeStyle = alpha(c.stroke, 0.95);
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x - 58 + 17, y);
          ctx.lineTo(x - 17, y);
          ctx.stroke();
          ctx.restore();
        }
        chainBead(ctx, c, b, x, y, 17, popAt((this.age - 0.5 - ri * 0.7 - i * 0.2) * 1.6, 0) || {});
      });
    });
    const done = this._run.chain.length === this._run.origChain.length
      && this._run.origChain.every((b, i) => b === this._run.chain[i]);
    drawMark(ctx, c, 470, 266, done, 12);
    pill(ctx, c, 'the same chain', 566, 266, { bg: done ? c.good : c.labelMuted, size: 16 });
    drawCard(ctx, c, EXP.sub.x, EXP.sub.y, EXP.sub.w, EXP.sub.h);
    pill(ctx, c, 'the whole of it', EXP.sub.x + 12, EXP.sub.y + 22,
      { bg: c.labelMuted, size: 15, align: 'left' });
    const chips = [
      ['start: AUG', c.good],
      ['read in threes', c.accent],
      ['stop: no bead', c.bad],
      [`${SPARE_COUNT} of 20 beads have spare words`, c.warning],
      ['nearly all life reads this table', c.good],
    ];
    const q = popAt(this._done >= 0 ? this._done : this.age, 0.3);
    let x = EXP.sub.x + 14;
    let y = EXP.sub.y + 68;
    for (const [txt, col] of chips) {
      if (x + txt.length * 15 * 0.55 + 44 > EXP.sub.x + EXP.sub.w - 14) { x = EXP.sub.x + 14; y += 38; }
      const r = pill(ctx, c, txt, x, y, { bg: col, size: 15, align: 'left', ...(q || {}) });
      x = r.x0 + r.w + 10;
    }
  }

  // -- Chips -------------------------------------------------------------------

  _chips(ctx, c, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const head = ['AUG sets the frame', 'three codons name no bead', 'sixty-one words, twenty beads',
      'one table, nearly all life', 'the whole of it'][this.stage];
    pill(ctx, c, `VI.3: ${head}`, 24, EXP.chipsY, { bg: c.labelMuted, size: 15, align: 'left' });
    if (this.stage === S_START) {
      pill(ctx, c, 'only the first reading is the message', W - 24, EXP.chipsY,
        { bg: c.accent, size: 15, align: 'right' });
      pill(ctx, c, this._run.going ? 'reading from AUG' : 'read it again', W / 2, FOOT_Y,
        { bg: this._run.going ? c.accent : c.labelMuted, size: 16, ...(this._run.going ? { scale: pulse } : {}) });
    }
    if (this.stage === S_SPARE) {
      pill(ctx, c, 'pick a bead: 18 of the 20 have spare words', W / 2, FOOT_Y,
        { bg: c.labelMuted, size: 15 });
    }
    if (this.stage === S_SAME) {
      pill(ctx, c, 'tap a reader, or press Next reader', W / 2, FOOT_Y, { bg: c.accent, size: 16, scale: pulse });
    }
    if (this.stage === S_WHOLE) {
      pill(ctx, c, 'a third letter changed: the chain is the same', W / 2, FOOT_Y,
        { bg: c.good, size: 16, scale: pulse });
    }
  }
}
