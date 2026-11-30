/**
 * TapeScene-one-letter - blk-l04-07-04-s02 (observe) and blk-l04-07-04-s03
 * (what-if), one file on two beat maps. A bench where the learner writes a
 * twelve-letter tape out of a chosen number of kinds, hands it to a cartoon
 * reader, and reads two things back: the number of tapes that could have been
 * written, and the reader's own beads. With one kind every tape is the same
 * tape; with two there are 4096; with four, 1,67,77,216.
 *
 * Beats (splitSteps() counts 4 on s02, 3 STEP beats on s03):
 *   observe  0 Lens  - the tape is a strip on a backbone; the reader is a cartoon.
 *   observe  1 one   - write a tape, hand it over, then write a different one: you cannot.
 *   observe  2 two   - write two different tapes, hand each over, read the count.
 *   observe  3 four  - read the count.
 *   what-if  0 setup - Kabir's two tapes of A and the question; every control hidden.
 *   what-if  1 run   - the one/two/four dial; the count, the reader, and the seed preview.
 *   what-if  2 nails - the result stays; letters must differ, one kind carries only length.
 *
 * Canvas: the reader blinks and opens its mouth, beads come out of it one at a
 * time, the count pops; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  W, pill, popAt, rr, font, drawCard, drawWall, drawShelf, drawLensCard, darken,
  BASES, lettersFor, kindWord, countNote, countFont, groupIndian,
  drawTape, drawTile, drawReader, drawBeadRow, drawCross,
  TapeBench, TAPE_LENGTHS, DEFAULT_LEN, SEED_LETTERS,
} from './TapeKit.js';

// Six stages. The observe map uses 0..3 and the what-if map 4..6, so the two
// slides never share a stage and each renders correctly when reached directly.
const S_LENS = 0, S_ONE = 1, S_TWO = 2, S_FOUR = 3;
const S_SETUP = 4, S_RUN = 5, S_NAILS = 6;

const MAP_WHATIF = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const KIND_OF = { one: 1, two: 2, four: 4 };
const STAGE_KIND = { [S_ONE]: 1, [S_TWO]: 2, [S_FOUR]: 4 };
const SHELF_Y = 486;

// The bench: four cards, the reader between the two on the right.
const LAY = {
  tape: { x: 20, y: 62, w: 408, h: 136 },
  count: { x: 448, y: 56, w: 216, h: 126 },
  tray: { x: 20, y: 222, w: 408, h: 248 },
  out: { x: 448, y: 318, w: 216, h: 154 },
  reader: { x: 556, y: 250, s: 1 },
  readerTag: 298,
  tile: { y: 102, gap: 3, maxW: 34 },
  trayTiles: { cy: 312, size: 52, dx: 76, x0: 84 },
};
const NUDGE_S = 0.6;

export class TapeSceneOneLetter extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_ONE, dwellMs: null }],
    [{ idx: S_TWO, dwellMs: null }],
    [{ idx: S_FOUR, dwellMs: null }],
  ];
  static BEAT_MAPS = { 4: TapeSceneOneLetter.BEAT_STEP_MAP, 3: MAP_WHATIF };
  // The card is drawn by hand, on the four-beat map only: the base class would
  // draw it in setup()'s own frame too, and that frame is grouped with beat 0
  // of the three-beat map, where there is no card and the two would collide.
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'A bench with a strip of letters on a backbone, four letter tiles, and a cartoon reader that turns ' +
    'letters into beads. With one kind of letter, every twelve-letter tape is the same tape: the possible-' +
    'messages count reads 1, the reader gives the same beads every time, and a second tape cannot be ' +
    'written at all. With two kinds there are 4096 possible tapes and two of them can be told apart. With ' +
    'four kinds a twelve-letter tape has 1,67,77,216 possible arrangements, and even a piece of seed tape three million ' +
    'letters has four to the power three million, far more tapes than the seven times ten to the ' +
    'twenty-seven atoms in you. A tape carries a message only if its letters can differ.';

  static CONTROLS = [
    { type: 'button', id: 'one', label: 'One kind: A', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'two', label: 'Two kinds: A G', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'four', label: 'Four kinds: A G C U', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'write', label: 'Write a tape' },
    { type: 'button', id: 'again', label: 'Write a different tape' },
    { type: 'button', id: 'hand', label: 'Hand it to the reader' },
    {
      type: 'select', id: 'len', label: 'Tape length:',
      options: TAPE_LENGTHS.map((n) => ({ value: String(n), label: `${n} letters` })),
    },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new TapeBench(7);
    this.mode = 'one';
    this._tries = 0;
    this._nudge = -1;
    this._numAge = 9;
    this._shownCount = -1;
    this._found = -1;
    this._dialled = false;
  }

  // -- the Lens card ------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          drawTape(g, c, 'AGCU'.split(''), { x: x - 26, y: y - 12, tw: 11, th: 13, gap: 2 });
        },
        text: 'a strip of letters on a backbone',
      },
      {
        icon: (g, x, y) => {
          drawReader(g, c, x, y + 2, 0.24, 0, { mood: 'wow' });
        },
        text: 'the reader is a cartoon',
        sub: 'it turns letters into beads',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 24, y - 12, 48, 26, 7);
          g.fillStyle = darken(c.s2, 0.35);
          g.fill();
          rr(g, x - 24, y - 16, 48, 26, 7);
          g.fillStyle = c.s2;
          g.fill();
          g.fillStyle = c.bgDeep;
          g.font = font(c, 800, 15, true);
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('4096', x, y - 3);
        },
        text: 'the counts are real arithmetic',
      },
    ];
  }

  // -- beats --------------------------------------------------------------------

  enter(stage) {
    const b = this._bench;
    const before = b.possible;
    b.reset();
    this._tries = 0;
    this._nudge = -1;
    this._found = -1;
    this._dialled = false;
    const k = STAGE_KIND[stage] ?? 1;
    this.mode = k === 1 ? 'one' : k === 2 ? 'two' : 'four';
    b.kinds = k;
    b.len = DEFAULT_LEN;
    if (stage !== S_LENS) b.write();
    this._shownCount = before;
    this._numAge = 9;
  }

  isControlHidden(id) {
    return this.stage === S_LENS || this.stage === S_SETUP;
  }

  isControlDisabled() {
    return this._bench.busy;
  }

  getControlValue(id) {
    return id === 'len' ? String(this._bench.len) : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const b = this._bench;
    if (KIND_OF[id] != null) {
      this.mode = id;
      b.setKinds(KIND_OF[id]);
      if (this._whatIf) {
        // the what-if's sentence is "turn the dial ... the counter reads", so the
        // tape is written and handed over in the same turn of the dial
        this._dialled = true;
        b.write();
        b.hand();
      }
    } else if (id === 'len') {
      b.setLen(value);
    } else if (id === 'write' || id === 'again') {
      b.write();
      if (b.reads > 0) this._tries += 1;
    } else if (id === 'hand') {
      b.hand();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this.stage === S_SETUP || this._bench.busy) return;
    const hit = this._trayHit(p);
    if (hit == null) return;
    const pool = lettersFor(this._bench.kinds);
    if (!pool.includes(BASES[hit])) {
      this._nudge = 0;                      // the tray shakes: that letter is not on it
      this.requestUiUpdate?.();
      return;
    }
    this._bench.push(BASES[hit]);
    if (this._bench.reads > 0) this._tries += 1;
    if (this._bench.atEnd) this._bench.hand();
    this.requestUiUpdate?.();
  }

  /** Which tray tile a point lands on, or null. */
  _trayHit(p) {
    const { cy, size, dx, x0 } = LAY.trayTiles;
    if (Math.abs(p.y - cy) > size / 2 + 6) return null;
    const i = Math.round((p.x - x0 - size / 2) / dx);
    return i >= 0 && i < BASES.length ? i : null;
  }

  // -- the frame ----------------------------------------------------------------

  update(d) {
    const b = this._bench;
    if (b.step(d) === 'read') {
      this.requestUiUpdate?.();
      // the discovery worth confetti: an output that is not the one before
      if (!b.sameAsLast && this._found < 0 && b.kinds > 1) {
        this._found = 0;
        this.celebrate(LAY.out.x + LAY.out.w / 2, LAY.out.y + 70, 30);
      }
    }
    if (b.possible !== this._shownCount) {
      this._shownCount = b.possible;
      this._numAge = 0;
    }
    this._numAge += d;
    if (this._nudge >= 0) this._nudge += d;
  }

  busy() {
    return this._bench.busy || (this._nudge >= 0 && this._nudge < NUDGE_S);
  }

  get _whatIf() {
    return this.stage === S_RUN || this.stage === S_NAILS;
  }

  // -- paint --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SETUP) {
      this._drawSetup(ctx, c, t);
      return;
    }
    drawShelf(ctx, c, 20, W - 20, SHELF_Y);
    if (this.stage === S_LENS) {
      // Only the four-beat map reaches this stage, and only once the host has
      // said so: the base class paints one frame in setup(), at whatever stage
      // BEAT_STEP_MAP names, and that frame is grouped with beat 0 of the
      // three-beat map. Painting a tape of letters there would leave a stale
      // panel under the what-if's own tapes.
      if (this.beatCount === 4) {
        // the bench waiting under the card: a tape and the reader, and no other
        // text, because anything with a label on it would sit inside the card
        drawTape(ctx, c, 'AAAAAAAAAAAA'.split(''), { x: 60, y: 400, tw: 30, th: 34 });
        drawReader(ctx, c, 588, 424, 1.1, t, { mood: 'idle' });
        drawLensCard(ctx, c, { age: this.age, t, dim: true, rows: this.lensRows(c) });
      }
      return;
    }
    this._drawTop(ctx, c, t);
    this._drawTapeCard(ctx, c, t);
    this._drawCountCard(ctx, c, t);
    this._drawReader(ctx, c, t);
    this._drawOutCard(ctx, c, t);
    if (this._preview) this._drawPreview(ctx, c, t);
    else this._drawTrayCard(ctx, c, t);
  }

  /** The one line across the top: the beat's own name, or the what-if's hints. */
  _drawTop(ctx, c, t) {
    if (this.stage === S_ONE || this.stage === S_TWO || this.stage === S_FOUR) {
      const k = this._bench.kinds;
      pill(ctx, c, `${kindWord(k)} of letter`, W / 2, 36, {
        bg: k === 1 ? c.bad : c.good, size: 15,
      });
      return;
    }
    if (this.stage === S_NAILS) {
      // the nails beat is the two takeaways, whatever the dial is doing
      const p1 = popAt(this.age, 0.35);
      if (p1) pill(ctx, c, 'letters must differ', 170, 36, { bg: c.good, size: 15, ...p1 });
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 512, 36, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else {
        const p2 = popAt(this.age, 0.95);
        if (p2) pill(ctx, c, 'one kind carries only length', 512, 36, { bg: c.labelMuted, size: 15, ...p2 });
      }
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', W / 2, 36, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  /** The strip of letters on its backbone, and what is written on it now. */
  _drawTapeCard(ctx, c, t) {
    const b = this._bench;
    const L = LAY.tape;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    pill(ctx, c, 'your tape', L.x + L.w / 2, L.y + 24, { bg: c.raised, size: 14, ink: c.label });
    const n = b.len;
    const avail = L.w - 40;
    const tw = Math.min(LAY.tile.maxW, (avail - (n - 1) * LAY.tile.gap) / n);
    const th = tw * 1.15;
    const x0 = L.x + (L.w - (n * tw + (n - 1) * LAY.tile.gap)) / 2;
    if (b.tape.length === 0) {
      pill(ctx, c, 'nothing written yet', L.x + L.w / 2, L.y + 74, { bg: c.labelMuted, size: 15 });
    } else {
      drawTape(ctx, c, b.tape, {
        x: x0, y: LAY.tile.y, tw, th, gap: LAY.tile.gap,
        dimFrom: b.phase === 'reading' ? b.shown : -1,
      });
    }
    const tag = b.reads === 0 ? `${n} letters` : b.phase === 'reading' ? 'reading' : 'read';
    pill(ctx, c, tag, L.x + L.w / 2, L.y + L.h - 20, {
      bg: b.phase === 'reading' ? c.accent : c.raised, size: 14, ink: b.phase === 'reading' ? c.bgDeep : c.label,
    });
  }

  /** The count of tapes that could have been written, in big numbers. */
  _drawCountCard(ctx, c, t) {
    const b = this._bench;
    const L = LAY.count;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    pill(ctx, c, 'possible messages', L.x + L.w / 2, L.y + 24, { bg: c.raised, size: 14, ink: c.label });
    const n = b.possible;
    // the reading pops by its font size, never by a transform on the text
    const pop = 1 + 0.22 * Math.max(0, 1 - this._numAge / 0.45);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, Math.round(countFont(n) * pop), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(groupIndian(n), L.x + L.w / 2, L.y + 66);
    pill(ctx, c, countNote(b.kinds, b.len), L.x + L.w / 2, L.y + L.h - 22, {
      bg: b.kinds === 1 ? c.bad : c.good, size: 14,
    });
  }

  /** The reader, and the tag that says what its face means. */
  _drawReader(ctx, c, t) {
    const b = this._bench;
    const R = LAY.reader;
    let mood = 'idle';
    if (b.phase === 'reading') mood = 'read';
    else if (b.reads > 0) mood = b.sameAsLast ? 'same' : 'wow';
    drawReader(ctx, c, R.x, R.y, R.s, t, { mood });
    pill(ctx, c, 'the reader', R.x, LAY.readerTag, { bg: c.raised, size: 14, ink: c.label });
  }

  /** What came out of the reader: one bead per letter, and the verdict. */
  _drawOutCard(ctx, c, t) {
    const b = this._bench;
    const L = LAY.out;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    pill(ctx, c, 'the reader says', L.x + L.w / 2, L.y + 22, { bg: c.raised, size: 14, ink: c.label });
    const reading = b.phase === 'reading';
    const letters = reading ? b.tape.slice(0, b.shown) : b.out;
    drawBeadRow(ctx, c, b.out.length ? letters : new Array(b.len).fill('A'), L.x + 14, L.y + 58,
      L.w - 28, 6, 10, { t, empty: !b.out.length, face: b.sameAsLast && b.reads > 0 ? 'squint' : 'happy' });
    let chip = null;
    if (b.reads === 0) chip = { text: 'nothing read yet', bg: c.labelMuted };
    else if (reading) chip = { text: 'reading', bg: c.accent };
    else if (b.sameAsLast) chip = { text: 'the same as last time', bg: c.bad };
    else chip = { text: 'a new message', bg: c.good };
    pill(ctx, c, chip.text, L.x + L.w / 2, L.y + L.h - 26, { bg: chip.bg, size: 14 });
  }

  /** The tray of letters, what is on it, and what the learner should do next. */
  _drawTrayCard(ctx, c, t) {
    const b = this._bench;
    const L = LAY.tray;
    const T = LAY.trayTiles;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    pill(ctx, c, 'letters on the tray', L.x + L.w / 2, L.y + 26, { bg: c.raised, size: 14, ink: c.label });
    const shake = this._nudge >= 0 && this._nudge < NUDGE_S ? Math.sin(this._nudge * 46) * 4 : 0;
    const pool = lettersFor(b.kinds);
    for (let i = 0; i < BASES.length; i++) {
      const x = T.x0 + i * T.dx;
      const on = pool.includes(BASES[i]);
      drawTile(ctx, c, BASES[i], x + shake, T.cy - T.size / 2, T.size, T.size, {
        dim: !on, pop: on && b.tape.length % b.len === i + 1 ? 1.06 : 1,
      });
    }
    // the tap that has no letter behind it: one line, then the tray holds still
    if (shake !== 0) pill(ctx, c, `only ${b.kinds} letter${b.kinds === 1 ? '' : 's'} on the tray`, L.x + L.w / 2, L.y + 96, {
      bg: c.warning, size: 14,
    });
    pill(ctx, c, 'tap a letter to write it', L.x + L.w / 2, L.y + 150, { bg: c.accent, size: 14 });
    pill(ctx, c, `different outputs: ${b.heard.size}`, L.x + L.w / 2, L.y + 190, {
      bg: b.heard.size > 1 ? c.good : c.raised, size: 14, ink: b.heard.size > 1 ? c.bgDeep : c.label,
    });
    const v = b.verdict;
    let chip = null;
    if (b.reads === 0) chip = { text: b.tape.length ? 'hand it to the reader' : 'write a tape first', bg: c.accent };
    else if (b.phase === 'reading') chip = { text: 'the reader is reading', bg: c.accent };
    else if (this._tries === 0) chip = { text: 'now write a different tape', bg: c.accent };
    else chip = v === 'same'
      ? { text: 'the same tape: you cannot differ', bg: c.bad }
      : { text: 'a different tape', bg: c.good };
    pill(ctx, c, chip.text, L.x + L.w / 2, L.y + L.h - 18, {
      bg: chip.bg, size: 15, scale: chip.bg === c.accent ? 1 + 0.04 * Math.sin(t * 4) : 1,
    });
  }

  /** The what-if's preview: a seed's tape, and the two counts it is set against. */
  get _preview() {
    return this._whatIf && this.mode === 'four';
  }

  _drawPreview(ctx, c, t) {
    const L = LAY.tray;
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    pill(ctx, c, "a piece of a seed's tape", L.x + 14, L.y + 26, { bg: c.raised, size: 14, ink: c.label, align: 'left' });
    pill(ctx, c, 'previewed', L.x + L.w - 16, L.y + 26, { bg: c.warning, size: 14, align: 'right' });
    pill(ctx, c, `${groupIndian(SEED_LETTERS)} letters, four kinds`, L.x + L.w / 2, L.y + 58, {
      bg: c.labelMuted, size: 14,
    });
    // The two counts are named, not drawn to size. They are more than a million
    // orders of magnitude apart, so a bar between them would need a log scale the
    // learner could not read, and on a log scale the atoms are still a hair.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    pill(ctx, c, 'tapes that could spell you', L.x + L.w / 2, L.y + 94, { bg: c.raised, size: 14, ink: c.label });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 28, true);
    ctx.fillText('4 ^ 3,000,000', L.x + L.w / 2, L.y + 128);
    pill(ctx, c, 'atoms in you', L.x + L.w / 2, L.y + 164, { bg: c.raised, size: 14, ink: c.label });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 28, true);
    ctx.fillText('7 × 10^27', L.x + L.w / 2, L.y + 198);
    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, 'more tapes than atoms', L.x + L.w / 2, L.y + 230, { bg: c.good, size: 15, ...p });
  }

  /** The what-if's setup: Kabir's two tapes of A, and the question. */
  _drawSetup(ctx, c, t) {
    drawCard(ctx, c, 60, 60, 508, 132);
    pill(ctx, c, "Kabir wrote twelve A's, twice", W / 2, 88, { bg: c.raised, size: 15, ink: c.label });
    const q = popAt(this.age, 0.4);
    pill(ctx, c, 'predict: how many twelve-letter messages?', W / 2, 128, {
      bg: c.warning, size: 15, scale: q ? q.scale : 1, ...(q ? { alpha: q.alpha } : {}),
    });
    pill(ctx, c, 'one kind of letter', W / 2, 168, { bg: c.labelMuted, size: 14 });
    drawReader(ctx, c, 560, 262, 0.8, t, { mood: 'idle' });
    pill(ctx, c, 'the reader is waiting', 560, 306, { bg: c.raised, size: 14, ink: c.label });
    drawKabir(ctx, c, 104, 470, 0.66, 'oops', t);
    drawShelf(ctx, c, 20, W - 20, 452);          // in front of him, as a counter is
    pill(ctx, c, 'it can only count', 250, 330, { bg: c.warning, size: 15 });
    pill(ctx, c, 'the same tape twice', 432, 372, { bg: c.raised, size: 15, ink: c.label });
    drawTape(ctx, c, 'AAAAAAAAAAAA'.split(''), { x: 300, y: 390, tw: 22, th: 25, gap: 2 });
    drawTape(ctx, c, 'AAAAAAAAAAAA'.split(''), { x: 282, y: 412, tw: 22, th: 25, gap: 2 });
    drawCross(ctx, 614, 420, 30, c.bad);
    pill(ctx, c, 'one letter, twelve positions', W / 2, 492, { bg: c.accent, size: 15 });
  }
}
