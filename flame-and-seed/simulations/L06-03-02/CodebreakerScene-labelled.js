/**
 * CodebreakerScene-labelled - blk-l06-03-02-s03 (explain). The answers, one
 * paragraph at a time: the four codons Nirenberg read first with their beads and
 * their names, the repeating pair that gives two beads at once, the repeating
 * triplet read from three starting points, and then the full table of sixty-four
 * and the five years it took.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Four  - UUU phenylalanine, AAA lysine, CCC proline, GGG glycine: four
 *             chains of one bead each, each named.
 *   1 Pair  - UCUCUCUCU read three at a time is UCU CUC UCU: two codons
 *             alternating, two beads alternating, and which is which still open.
 *   2 Tri   - UUCUUCUUC read from three starting points: three chains, three
 *             codons, three names, all in one experiment.
 *   3 Table - Khorana's chemistry, Nirenberg's test tube, Nirenberg's trick:
 *             the wall chart, block by block, and the years.
 *   4 Whole - the table read, sixty-four codons in five years, confetti.
 *
 * Canvas: the beads landing on the answer board one codon at a time and the
 * chart filling block by block are the motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard, drawShelf, drawWall, font, mix, W, H } from '../shared/StoryKit.js';
import {
  aaName, chainBead, drawChart, drawMeter, drawCutStrip, BLOCK_BASES,
} from './CodebreakerKit.js';

const S_FOUR = 0, S_PAIR = 1, S_TRI = 2, S_TABLE = 3, S_WHOLE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_FOUR, dwellMs: null }],
  [{ idx: S_PAIR, dwellMs: null }],
  [{ idx: S_TRI, dwellMs: null }],
  [{ idx: S_TABLE, dwellMs: null }],
  [{ idx: S_WHOLE, dwellMs: null }],
];

/** What each paragraph puts on the answer board, and how much of the table it
 *  has read by then. `rows` are the chains as they came out; `names` the codon
 *  and the bead it turned out to name. */
const BEATS = {
  [S_FOUR]: {
    title: 'four codons read', pair: 150,
    rows: [
      { codons: ['UUU', 'UUU', 'UUU'], beads: ['F', 'F', 'F'] },
      { codons: ['AAA', 'AAA', 'AAA'], beads: ['K', 'K', 'K'] },
      { codons: ['CCC', 'CCC', 'CCC'], beads: ['P', 'P', 'P'] },
      { codons: ['GGG', 'GGG', 'GGG'], beads: ['G', 'G', 'G'] },
    ],
    names: [['UUU', 'phenylalanine'], ['AAA', 'lysine'], ['CCC', 'proline'], ['GGG', 'glycine']],
    read: 4,
  },
  [S_PAIR]: {
    title: 'a repeating pair', pair: 138,
    // the codons only. The chain that came out is a chain of its own, and which
    // bead belongs to which codon this experiment cannot say, so no bead is
    // drawn beside a codon on this beat. The panel below carries the two beads.
    rows: [{ codons: ['UCU', 'CUC', 'UCU'] }],
    // and neither codon gets a name of its own: either way round
    names: [['UCU', 'serine or leucine'], ['CUC', 'serine or leucine']],
    note: 'which is which: still open',
    read: 6,
  },
  [S_TRI]: {
    title: 'a repeating triplet', pair: 150,
    // one message, cut three ways. The first start gets three whole codons; the
    // two shifted starts run off the end of a nine-letter message, which is what
    // the tube reads and why their chains are a bead shorter.
    rows: [
      { tag: 1, codons: ['UUC', 'UUC', 'UUC'], beads: ['F', 'F', 'F'] },
      { tag: 2, codons: ['UCU', 'UCU'], beads: ['S', 'S'] },
      { tag: 3, codons: ['CUU', 'CUU'], beads: ['L', 'L'] },
    ],
    names: [['UUC', 'phenylalanine'], ['UCU', 'serine'], ['CUU', 'leucine']],
    note: 'three codons at once',
    read: 8,
  },
  [S_TABLE]: {
    title: 'the full table',
    chart: true,
    names: [['Khorana', 'any pattern to order'], ['Nirenberg', 'a test tube']],
    read: 64,
  },
  [S_WHOLE]: {
    title: 'the code, read',
    chart: true,
    // one row taller than the chart needs, so the green pill under it clears
    // the last row of the block instead of sitting on top of it, and the card
    // still stops short of the meter card at y 352
    cardH: 300,
    read: 64,
  },
};

const CARD = { x: 24, y: 44, w: 632 };
const ROW_H = 42;
const HEAD = 40;
const BEAD_R = 15;
const PAIR = 92;                    // one codon chip and one bead, side by side
const METER = { y: 392, dx: 34, dy: 26, s: 26, cardY: 352, cardH: 148 };
const REVEAL_S = 0.2;               // one bead lands every this many seconds

export class CodebreakerSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // a reveal and a chart filling: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What the made-to-order experiments found. A message of one U gives a chain of a single bead, phenylalanine, so UUU ' +
    'names phenylalanine; one A gives lysine, so AAA names lysine; one C gives proline, so CCC names proline; one ' +
    'G gives glycine, so GGG names glycine. A repeating pair UCUCUCUCU read three at a time is UCU CUC UCU, ' +
    'so the chain alternates two beads, serine and leucine, and this one experiment cannot say which codon is which. A ' +
    'repeating triplet UUCUUCUUC can be read from three starting points, giving three chains of a single bead, so ' +
    'three codons are named at once: UUC phenylalanine, UCU serine, CUU leucine. Khorana could build any ' +
    'repeating pattern to order and Nirenberg had the test tube and a trick for single triplets, and by 1966 all ' +
    'sixty-four codons of the genetic code had been read. Khorana and Nirenberg shared the 1968 Nobel Prize with ' +
    'Robert Holley, who had read out the sequence of a transfer RNA.';

  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Read it again' },
    { type: 'button', id: 'block', label: 'Next block of the table' },
  ];

  constructor(container, config) {
    super(container, config);
    this._shown = 0;             // items landed on the board so far
    this._block = 1;             // which block of sixteen the chart shows
    this._chartAt = 0;           // age of the chart's fill
    this._done = -1;             // age of the celebration
  }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    const cfg = BEATS[stage] ?? BEATS[S_FOUR];
    this._shown = 0;
    this._block = 1;
    this._done = -1;
    this._chartAt = 0;
    // the reveal counts what the board actually shows, which is one codon chip
    // per slot. A row may carry no beads at all (the pair beat, where no bead
    // may be drawn beside a codon), so beads are optional and never counted.
    this._nShow = cfg.rows ? cfg.rows.reduce((n, r) => n + r.codons.length, 0) : 0;
    this._cardH = cfg.cardH ?? (HEAD + (cfg.rows ? cfg.rows.length * ROW_H : 4 * 54 + 8) + (cfg.names ? 44 : 0));
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    const cfg = BEATS[this.stage];
    if (id === 'replay') return !cfg || !cfg.rows;
    if (id === 'block') return !cfg || !cfg.chart;
    return true;
  }

  isControlDisabled() {
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      this._shown = 0;
    } else if (id === 'block') {
      this._block = (this._block + 1) % BLOCK_BASES.length;
      this._chartAt = 0;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    // the block name on the chart header cycles it too
    if (p.y > CARD.y + 4 && p.y < CARD.y + 36 && p.x > CARD.x + CARD.w - 150) {
      this.onControlChange('block');
    }
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    const cfg = BEATS[this.stage];
    if (cfg && cfg.rows && this._shown < this._nShow) {
      this._shown = Math.min(this._nShow, this._shown + d / REVEAL_S);
    }
    if (cfg && cfg.chart) this._chartAt = Math.min(1.2, this._chartAt + d);
    if (cfg && cfg.rows && this._shown >= this._nShow && this._done < 0) {
      this._done = 0;
      this.celebrate(W / 2, CARD.y + this._cardH - 30, 24);
    }
    if (this._done >= 0 && this._done < 1.6) this._done += d;
  }

  busy() {
    const cfg = BEATS[this.stage];
    return (!!cfg && !!cfg.rows && this._shown < this._nShow)
      || (!!cfg && !!cfg.chart && this._chartAt < 1.2)
      || (this._done >= 0 && this._done < 1.6);
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, 512);
    const cfg = BEATS[this.stage] ?? BEATS[S_FOUR];
    if (cfg.chart) this._chart(ctx, c, cfg, t);
    else this._board(ctx, c, cfg, t);
    if (this.stage === S_PAIR) this._openQuestion(ctx, c, t);
    if (this.stage === S_TRI) this._cutBand(ctx, c, t);
    this._meter(ctx, c, cfg, t);
    this._chips(ctx, c, cfg, t);
  }

  /** The answer board: one chain per line, then the names. */
  _board(ctx, c, cfg, t) {
    const h = this._cardH;
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, h);
    pill(ctx, c, cfg.title, CARD.x + 12, CARD.y + 24, { bg: c.accent, size: 15, align: 'left' });
    let left = 0;
    for (const [txt, col] of cfg.names) {
      left += pill(ctx, c, `${txt}: ${col}`, left + CARD.x + 14, CARD.y + h - 24,
        { bg: c.labelMuted, size: 15, align: 'left' }).w + 10;
    }
    let seen = 0;
    cfg.rows.forEach((row, ri) => {
      const y = CARD.y + HEAD + ri * ROW_H + ROW_H / 2;
      if (row.tag) {
        pill(ctx, c, `${row.tag}`, CARD.x + 26, y, { bg: c.accent, size: 15 });
      }
      const pair = cfg.pair ?? PAIR;
      const beads = row.beads ?? [];
      row.codons.forEach((codon, i) => {
        const x = CARD.x + 60 + i * pair;
        const on = seen < this._shown;
        seen += 1;
        pill(ctx, c, codon, x, y, {
          bg: on ? c.labelMuted : mix(c.bgSurface, c.stroke, 0.3),
          ink: on ? c.bgDeep : c.label, size: 15,
        });
        if (!on || !beads[i]) return;
        const pop = popAt(this._shown - seen, 0);
        chainBead(ctx, c, beads[i], x + pair / 2 + 6, y, BEAD_R, pop || {});
      });
    });
    if (cfg.note) {
      pill(ctx, c, cfg.note, CARD.x + CARD.w - 14, CARD.y + 24, { bg: c.warning, size: 15, align: 'right' });
    }
  }

  /** The wall chart: one block of sixteen codons at a time. */
  _chart(ctx, c, cfg, t) {
    const h = this._cardH;
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, h);
    pill(ctx, c, cfg.title, CARD.x + 12, CARD.y + 24, { bg: c.accent, size: 15, align: 'left' });
    const first = BLOCK_BASES[this._block];
    pill(ctx, c, `block ${this._block + 1} of 4: ${first}...`, CARD.x + CARD.w - 14, CARD.y + 24,
      { bg: c.labelMuted, size: 15, align: 'right' });
    const all = this.stage === S_WHOLE;
    drawChart(ctx, c, first, {
      x: CARD.x + 26, y: CARD.y + HEAD, cw: 132, ch: 46, t, fill: this._chartAt * 16,
    });
    if (all) {
      const q = popAt(this._done, 0.1);
      pill(ctx, c, 'made-to-order message in, chain out', CARD.x + CARD.w / 2, CARD.y + h - 22,
        { bg: c.good, size: 16, ...(q || {}) });
    }
  }

  /** The table so far: sixty-four ticks, filling as the code is read. */
  _meter(ctx, c, cfg, t) {
    const filled = this.stage >= S_TABLE ? 64 : cfg.read;
    drawCard(ctx, c, CARD.x, METER.cardY, CARD.w, METER.cardH);
    pill(ctx, c, 'the table so far', CARD.x + 12, METER.cardY + 22, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, `${filled} of 64 codons read`, CARD.x + CARD.w - 14, METER.cardY + 22,
      { bg: filled === 64 ? c.good : c.labelMuted, size: 15, align: 'right' });
    drawMeter(ctx, c, filled, { ...METER });
  }

  /** One message and the three places a reading could start. */
  _cutBand(ctx, c, t) {
    const y0 = 266;
    drawCard(ctx, c, CARD.x, y0, CARD.w, 80);
    pill(ctx, c, 'cut three ways', CARD.x + 16, y0 + 26, { bg: c.labelMuted, size: 15, align: 'left' });
    // x centres the nine tiles in the gap between the two flanking labels
    drawCutStrip(ctx, c, 'UUCUUCUUC', { y: y0 + 40, x: 258 });
    pill(ctx, c, 'three chains', CARD.x + CARD.w - 16, y0 + 26, { bg: c.accent, size: 15, align: 'right' });
  }

  /** The open question of the pair: the two codons on one side, the two beads on
   *  the other, and the pairing between them not given. Nothing here may put a
   *  bead beside its codon, because this experiment cannot say which is which and
   *  the next block's question is exactly that. */
  _openQuestion(ctx, c, t) {
    const y0 = 190;
    drawCard(ctx, c, CARD.x, y0, CARD.w, 156);
    pill(ctx, c, 'one experiment, two beads', CARD.x + 12, y0 + 22, { bg: c.labelMuted, size: 15, align: 'left' });
    const y = y0 + 96;
    ['UCU', 'CUC'].forEach((codon, i) => {
      pill(ctx, c, codon, CARD.x + 76 + i * 80, y, { bg: c.labelMuted, size: 16 });
    });
    pill(ctx, c, '?', CARD.x + 261, y, { bg: c.warning, size: 18 });
    [['S', 'serine'], ['L', 'leucine']].forEach(([bead, name], i) => {
      const pop = popAt(this._shown - i * 2, 0);
      chainBead(ctx, c, bead, CARD.x + 326 + i * 150, y, 18, pop || {});
      pill(ctx, c, name, CARD.x + 396 + i * 150, y, { bg: c.accent, size: 16 });
    });
    pill(ctx, c, 'either way round', CARD.x + CARD.w / 2, y0 + 130, { bg: c.warning, size: 15 });
  }

  _chips(ctx, c, cfg, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this.stage === S_PAIR) {
      pill(ctx, c, 'two beads, alternating', CARD.x + 12, 24, { bg: c.labelMuted, size: 15, align: 'left' });
    } else if (this.stage >= S_TABLE) {
      // the whole-code beat's card runs a row taller, so the Nobel chip rides
      // the top row there instead of crowding the takeaway pill under the chart
      const top = this.stage === S_WHOLE ? 'Khorana, Nirenberg and Holley, Nobel Prize 1968' : '1961 - 1966 - 1968';
      pill(ctx, c, top, CARD.x + 12, 24, { bg: c.labelMuted, size: 15, align: 'left' });
    } else {
      pill(ctx, c, 'Nirenberg and Khorana, in a test tube', CARD.x + 12, 24,
        { bg: c.labelMuted, size: 15, align: 'left' });
    }
    if (this.stage === S_TABLE) {
      let x = CARD.x + 14;
      for (const txt of ['Khorana: any pattern', 'Nirenberg: a test tube', 'Nirenberg: one triplet']) {
        x += pill(ctx, c, txt, x, 320, { bg: c.accent, size: 14, align: 'left' }).w + 10;
      }
    }
    if (this.stage === S_WHOLE) {
      pill(ctx, c, 'the genetic code', W - 24, 24, { bg: c.good, size: 16, align: 'right' });
    }
    if (this.stage === S_TRI && this._shown < this._nShow) {
      pill(ctx, c, 'reading', W - 24, 24, { bg: c.accent, size: 15, align: 'right', scale: pulse });
    }
  }
}
