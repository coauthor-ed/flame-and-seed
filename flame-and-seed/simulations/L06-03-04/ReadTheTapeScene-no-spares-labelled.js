/**
 * ReadTheTapeScene-no-spares-labelled - blk-l06-03-04-s04 (explain). The real
 * table is laid out so that neighbouring codons name neighbouring beads: walk
 * the three positions round a block of sixteen and watch what a change does.
 * Then put the strict code's block beside it, where no two codons name the same
 * bead, count the same slips under both, and read what one genome copy costs at
 * the rate Book VIII copies at.
 *
 * Beats (splitSteps() counts 4):
 *   0 Arranged - the real table, the focus codon's neighbourhood tinted by
 *                outcome, all nine neighbours named, and the tally of what a
 *                change in each of the three positions does.
 *   1 No spares- the strict table beside it: no two alike, no cushion, and the
 *                same slips counted under both.
 *   2 Book VIII- one slip in a billion letters, and what a whole genome copy
 *                costs under each code, at four rates.
 *   3 Nails    - both counts, and the two lines the slide ends on.
 *
 * Canvas: two wall charts of sixteen codons and one bar per outcome; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, font, rr, mix, alpha, drawCard } from '../shared/StoryKit.js';
import {
  BASE_RATE, BOOK_VIII_RATE, GENOME_N, R_BROKEN, S_BROKEN, SEED, TABLE_TALLY,
  countAt, drawBench, drawCountCard, drawChartPanel, drawLetters, drawBead, drawNovelBead,
  baseCol, codonNeighbours, K_SAME, K_LIKE, K_UNLIKE, K_STOP,
} from './SlackKit.js';

const S_ARRANGED = 0, S_NOSPARE = 1, S_BOOK = 2, S_NAILS = 3;

const BEAT_STEP_MAP = [
  [{ idx: S_ARRANGED, dwellMs: null }],
  [{ idx: S_NOSPARE, dwellMs: null }],
  [{ idx: S_BOOK, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const CHIPS_Y = 18;
const LEFT = { x: 20, y: 36, w: 316, h: 268 };
const RIGHT = { x: 344, y: 36, w: 316, h: 268 };
const BOTTOM = { x: 20, y: 314, w: 640, h: 180 };
const CARD_H = 156;
const RATIO_Y = 484;

/** The codon the chart walks round: AUA, in the block that starts with A. */
const FOCUS = 'AUA';
/** The four copying rates the explain slide moves between. `times` is how far
 *  each one sits above the rate Book VIII copies at, in words. */
const RATES = [
  { value: 'book', label: '1 slip in a billion', per: BOOK_VIII_RATE, times: '' },
  { value: 'million', label: '1 slip in a million', per: 1e-6, times: 'a thousand times' },
  { value: 'thousand', label: '1 slip in a thousand', per: 1e-3, times: 'a million times' },
  { value: 'hundred', label: '1 slip in a hundred', per: 1e-2, times: 'ten million times' },
];
const POS_LABEL = ['1st letter', '2nd letter', '3rd letter'];
const POS_SHORT = ['1st', '2nd', '3rd'];
const KIND_COL = { [K_SAME]: 'good', [K_LIKE]: 'warning', [K_UNLIKE]: 'bad', [K_STOP]: 'labelMuted' };
const COUNT = [1000, 120, 36];

/** 645,000 reads better as 645k on a chip. Below ten, a part of a protein is
 *  kept, not rounded away: three slips a copy and 0.65 of one broken protein. */
function fmt(n) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}k`;
  if (!Number.isInteger(n)) return n.toFixed(1);
  return String(n);
}

export class ReadTheTapeSceneNoSparesLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: the charts and cards are still
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'The real codon table is arranged so that a typo does the least harm. Of the 549 single-letter changes, 126 are '
    + 'third-letter changes that name the very same bead, a quarter of all typos, while a first-letter change names a '
    + 'bead of the same personality 44% of the time and a second-letter change 28% of the time. Beside it the strict '
    + 'code has sixty-one beads and one codon each, so no two neighbouring codons name the same bead: the same one slip '
    + 'per thousand letters leaves 99 proteins broken under the real code and 314 under the strict one, a little over '
    + 'three times as many. At the rate Book VIII copies at, one slip in a billion letters, a genome of three billion '
    + 'letters takes about three slips a copy, and under the real code fewer than one of them breaks a protein. '
    + 'Redundancy is what makes imperfect copying survivable.';

  static CONTROLS = [
    {
      type: 'select', id: 'pos', label: 'The typo is in the:',
      options: POS_LABEL.map((label, i) => ({ value: String(i), label })),
    },
    {
      type: 'select', id: 'rate', label: 'Copying makes:',
      options: RATES.map((r) => ({ value: r.value, label: r.label })),
    },
    { type: 'button', id: 'run', label: 'Run a fresh set of slips' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pos = 2;
    this._rate = 'book';
    this._seed = SEED;
    this._real = countAt('real', BASE_RATE, this._seed);
    this._strict = countAt('strict', BASE_RATE, this._seed);
    this._ranAt = -1;
    this._foundAt = -1;
  }

  /** The first frame lands before the host names the slide; the wall alone goes up. */
  onBeatChange(i, count) {
    this._beatSeen = true;
    super.onBeatChange(i, count);
  }

  // -- Controls ------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_BOOK) return id !== 'rate';
    if (this.stage === S_ARRANGED) return id !== 'pos';
    return id === 'rate';
  }

  getControlValue(id) {
    if (id === 'pos') return String(this._pos);
    if (id === 'rate') return this._rate;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pos') {
      this._pos = Math.max(0, Math.min(2, Number(value) | 0));
    } else if (id === 'rate') {
      this._rate = String(value);
      // the discovery: a sloppy copier is where the strict cell fills up
      if (this._rate !== 'book' && this._foundAt < 0) {
        this._foundAt = this.age;
        this.celebrate(W / 2, 250, 28);
      }
    } else if (id === 'run') {
      // the same thousand messages, a fresh roll of where the slips fall. Both
      // codes take the new seed, so they still see the very same tape.
      this._seed += 1013;
      this._real = countAt('real', BASE_RATE, this._seed);
      this._strict = countAt('strict', BASE_RATE, this._seed);
      this._ranAt = this.age;
    }
    this.requestUiUpdate?.();
  }

  busy() { return false; }

  /** The three codons one letter away in the chosen position, and what each is. */
  _neighbours() {
    const all = codonNeighbours(FOCUS);
    return [0, 1, 2].map((pos) => all.filter((n) => n.pos === pos));
  }

  /** Slips, and broken proteins, in one genome copy at the chosen rate. */
  _genome() {
    const per = RATES.find((r) => r.value === this._rate)?.per ?? BOOK_VIII_RATE;
    const slips = GENOME_N * per;
    return { per, slips, real: slips * R_BROKEN, strict: slips * S_BROKEN };
  }

  // -- Drawing -------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    if (!this._beatSeen) return;
    this._chips(ctx, c, t);
    drawChartPanel(ctx, c, {
      ...LEFT, first: 'A', code: 'real', focus: FOCUS, pos: this._pos, title: 'the real table',
    });
    if (this.stage === S_ARRANGED) this._neighbourPanel(ctx, c, t);
    else {
      drawChartPanel(ctx, c, {
        ...RIGHT, first: 'A', code: 'strict', focus: FOCUS, pos: this._pos,
        title: '61 beads, one codon each',
      });
      this._case(ctx, c, t);
    }
    if (this.stage === S_ARRANGED) this._tally(ctx, c, t);
    else if (this.stage === S_BOOK) this._genomeCard(ctx, c, t);
    else this._counts(ctx, c, t);
  }

  _chips(ctx, c, t) {
    const p = popAt(this.age, 0.3);
    const rate = RATES.find((r) => r.value === this._rate)?.label ?? '';
    if (this.stage === S_BOOK) {
      pill(ctx, c, 'Book VIII: one genome copy', 16, CHIPS_Y, { bg: c.warning, size: 15, align: 'left', ...(p ?? {}) });
      pill(ctx, c, rate, W - 16, CHIPS_Y, { bg: c.accent, size: 14, align: 'right' });
      return;
    }
    const left = {
      [S_ARRANGED]: { text: 'neighbours name neighbours', col: 'accent' },
      [S_NOSPARE]: { text: 'no spares: no cushion', col: 's5' },
      [S_NAILS]: { text: 'redundancy buffers error', col: 'good' },
    }[this.stage];
    pill(ctx, c, left.text, 16, CHIPS_Y, { bg: c[left.col], size: 15, align: 'left', ...(p ?? {}) });
    if (this.stage === S_NAILS) {
      pill(ctx, c, '1 typo per 1000 letters', 340, CHIPS_Y, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'no spares: most break', W - 16, CHIPS_Y, { bg: c.bad, size: 15, align: 'right' });
      return;
    }
    pill(ctx, c, '1 typo per 1000 letters', W - 16, CHIPS_Y, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  /** Beat 0's right panel: all nine neighbours of the focus codon, by position. */
  _neighbourPanel(ctx, c, t) {
    const { x, y, w, h } = RIGHT;
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, `all nine neighbours of ${FOCUS}`, x + 12, y + 20, { bg: c.accent, size: 15, align: 'left' });
    const sets = this._neighbours();
    for (let pos = 0; pos < 3; pos++) {
      const ry = y + 66 + pos * 62;
      const on = pos === this._pos;
      rr(ctx, x + 14, ry - 24, w - 28, 52, 9);
      ctx.fillStyle = on ? mix(c.bgSurface, c.accent, 0.18) : mix(c.bgSurface, c.raised, 0.5);
      ctx.fill();
      pill(ctx, c, POS_SHORT[pos], x + 20, ry, { bg: on ? c.accent : c.labelMuted, size: 14, align: 'left' });
      sets[pos].forEach((nb, j) => {
        const nx = x + 104 + j * 60;
        for (let k = 0; k < 3; k++) {
          ctx.fillStyle = baseCol(c, nb.codon[k]);
          ctx.font = font(c, 800, 14, true);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(nb.codon[k], nx + 4 + k * 10, ry);
        }
        if (nb.bead) drawBead(ctx, c, nb.bead, nx + 44, ry, 12, { alpha: on ? 1 : 0.5 });
        else drawNovelBead(ctx, c, nx + 44, ry, 12, { alpha: on ? 1 : 0.5 });
        // what the change is worth, as a bar under the reading
        rr(ctx, nx + 24, ry + 18, 32, 5, 2.5);
        ctx.fillStyle = c[KIND_COL[nb.kind]];
        ctx.globalAlpha = on ? 1 : 0.45;
        ctx.fill();
        ctx.globalAlpha = 1;
      });
    }
  }

  /** Under the strict chart: the same slip, read by a code with no synonyms. */
  _case(ctx, c, t) {
    const nb = this._neighbours()[this._pos];
    const pick = nb.find((n) => n.kind === K_SAME) ?? nb[0];
    const y = RIGHT.y + 238;
    const x = RIGHT.x + 16;
    pill(ctx, c, 'one slip', x, y - 2, { bg: c.warning, size: 14, align: 'left' });
    drawLetters(ctx, c, {
      x: x + 100, y: y - 19, letters: [FOCUS[0], FOCUS[1], FOCUS[2]],
      mark: this._pos, w: 22, h: 26, gap: 3, size: 15,
    });
    pill(ctx, c, 'a new bead', RIGHT.x + RIGHT.w - 14, y - 6, { bg: c.bad, size: 14, align: 'right' });
  }

  /** Beat 0's bottom: what a change in each position does, over the whole table. */
  _tally(ctx, c, t) {
    const { x, y, w } = BOTTOM;
    pill(ctx, c, 'all 549 single-letter changes', x + 14, y + 20, { bg: c.accent, size: 15, align: 'left' });
    const kinds = [K_SAME, K_LIKE, K_UNLIKE];
    pill(ctx, c, 'same', x + 480, y + 20, { bg: c.good, size: 14 });
    pill(ctx, c, 'like', x + 556, y + 20, { bg: c.warning, size: 14 });
    pill(ctx, c, 'unlike', x + 640, y + 20, { bg: c.bad, size: 14, align: 'right' });
    const barX = x + 132;
    const barW = 494;
    for (let pos = 0; pos < 3; pos++) {
      const ry = y + 60 + pos * 34;
      const on = pos === this._pos;
      const tall = TABLE_TALLY[pos];
      pill(ctx, c, POS_LABEL[pos], x + 14, ry, { bg: on ? c.accent : c.labelMuted, size: 15, align: 'left' });
      const total = tall.n || 1;
      let cx = barX;
      for (const k of kinds) {
        const seg = barW * (tall.kinds[k] / total);
        if (seg < 2) continue;
        rr(ctx, cx, ry - 8, Math.max(2, seg - 3), 16, 5);
        ctx.fillStyle = on ? c[KIND_COL[k]] : alpha(c[KIND_COL[k]], 0.4);
        ctx.fill();
        cx += seg;
      }
    }
    const nb = this._neighbours()[this._pos];
    const same = nb.filter((n) => n.kind === K_SAME).length;
    const like = nb.filter((n) => n.kind === K_LIKE).length;
    const text = same
      ? `${same} of 3 name the same bead`
      : like ? `${like} of 3 name a like bead` : 'none alike';
    const p = popAt(this.age, 0.5);
    pill(ctx, c, `here: ${text}`, x + 14, y + 168, { bg: c.good, size: 15, align: 'left', ...(p ?? {}) });
    pill(ctx, c, `1 in 4 typos names the same bead`, x + w - 14, y + 168, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  /** Beats 1 and 3: the same slips counted under both codes. */
  _counts(ctx, c, t) {
    drawCountCard(ctx, c, {
      x: BOTTOM.x, y: BOTTOM.y, w: 316, h: CARD_H,
      title: 'the real code', titleCol: c.accent, counts: this._real, labelW: 112,
    });
    drawCountCard(ctx, c, {
      x: BOTTOM.x + 324, y: BOTTOM.y, w: 316, h: CARD_H,
      title: 'no spares', titleCol: c.s5, counts: this._strict, labelW: 112,
    });
    const ratio = this._real.broken > 0 ? this._strict.broken / this._real.broken : 0;
    const p = this.stage === S_NAILS
      ? popAt(this.age, 0.3)
      : (this._ranAt >= 0 ? popAt(this.age, this._ranAt) : null);
    pill(ctx, c, `${ratio.toFixed(1)}\u00d7 the broken`, W / 2, RATIO_Y, { bg: c.warning, size: 15, ...(p ?? {}) });
  }

  /** Beat 2: one genome copy, at the chosen copying rate. */
  _genomeCard(ctx, c, t) {
    const g = this._genome();
    const { x, y, w } = BOTTOM;
    pill(ctx, c, 'one genome copy', x + 14, y + 20, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, `${fmt(g.slips)} slips`, x + w - 14, y + 20, { bg: c.labelMuted, size: 15, align: 'right' });
    pill(ctx, c, 'broken proteins a copy', x + 14, y + 46, { bg: c.labelMuted, size: 14, align: 'left' });
    const max = Math.max(g.real, g.strict, 1);
    const rows = [
      { name: 'the real code', n: g.real, col: c.accent },
      { name: 'no spares', n: g.strict, col: c.s5 },
    ];
    rows.forEach((row, i) => {
      const ry = y + 82 + i * 42;
      pill(ctx, c, row.name, x + 14, ry, { bg: row.col, size: 15, align: 'left' });
      const barX = x + 124;
      const barW = 400;
      rr(ctx, barX, ry - 8, barW, 16, 8);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.6);
      ctx.fill();
      if (row.n > 0) {
        rr(ctx, barX, ry - 8, Math.max(10, barW * Math.min(1, row.n / max)), 16, 8);
        ctx.fillStyle = row.col;
        ctx.fill();
      }
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 24, true);
      ctx.textAlign = 'right';
      ctx.fillText(fmt(row.n), x + w - 14, ry + 1);
    });
    const p = popAt(this.age, 0.4);
    const text = this._rate === 'book'
      ? `3 slips a copy, and ${fmt(g.real)} of them break a protein`
      : `a sloppy copier: ${RATES.find((r) => r.value === this._rate)?.times ?? ''} the slips`;
    pill(ctx, c, text, x + 14, y + 168, {
      bg: this._rate === 'book' ? c.good : c.warning, size: 15, align: 'left', ...(p ?? {}),
    });
  }
}
