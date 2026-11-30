/**
 * WordCounterScene-labelled - blk-l06-03-01-s03 (explain). Replays the counting
 * one rung at a time: four words, sixteen, sixty-four, two hundred and fifty-six,
 * the three-letter answer, the spare forty-four, and the takeaway.
 *
 * Beats (the slide's seven blocks, splitSteps() counts 7):
 *   0 Rung 1 - four words. Sixteen of the twenty beads have no name.
 *   1 Rung 2 - four times four, sixteen words. Four beads still have no name.
 *   2 Rung 3 - four cubed, sixty-four. Enough for twenty, forty-four to spare.
 *   3 Rung 4 - two hundred and fifty-six. Every recipe a third longer.
 *   4 Codon  - three is the shortest word that can name all twenty beads, and a
 *              three-letter word naming one bead is a codon.
 *   5 Spares - the spare forty-four words, which tomorrow is about.
 *   6 Nails  - three is the shortest word that gives more than twenty words.
 *
 * Canvas: the counting bar sweeps up each rung and the beads take their words as
 * the count passes twenty, so every beat is a run, not a still. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, leader, rr, font, mix, alpha } from '../shared/StoryKit.js';
import {
  BEAD_N, RUNGS, words, drawLetter, drawWord, drawBead, drawTag, drawMark, drawBar,
  RungLadder, spareCount,
} from './WordCounterKit.js';

const S_RUNG1 = 0, S_RUNG2 = 1, S_RUNG3 = 2, S_RUNG4 = 3, S_CODON = 4, S_SPARES = 5, S_NAILS = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_RUNG1, dwellMs: null }],
  [{ idx: S_RUNG2, dwellMs: null }],
  [{ idx: S_RUNG3, dwellMs: null }],
  [{ idx: S_RUNG4, dwellMs: null }],
  [{ idx: S_CODON, dwellMs: null }],
  [{ idx: S_SPARES, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** The rung each beat counts, in the slide's order. */
const BEAT_RUNG = [1, 2, 3, 4, 3, 3, 3];

const TOP = { x: 20, y: 14, w: 640, h: 76 };
const CARD_L = { x: 20, y: 100, w: 344, h: 338 };
const CARD_R = { x: 376, y: 100, w: 288, h: 338 };
const RUNGS_Y = 150, RUNG_DY = 74, RUNGS_X = 36, RUNGS_BW = 250;
const BEADS = { x0: 404, y0: 150, dx: 66, dy: 58, r: 12, tagW: 44, tagH: 20 };
const SPARE_TILES = 8;

export class WordCounterSceneLabelled extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'The counting ladder. One letter gives four words, so sixteen of the twenty beads have no name. Two letters give ' +
    'sixteen words, still four beads short. Three letters give sixty-four words, enough for all twenty beads with ' +
    'forty-four words to spare. Four letters give two hundred and fifty-six words, far more than needed, and every ' +
    'recipe would be a third longer. So the shortest word that can name all twenty beads is three letters long, and ' +
    'a three-letter word on the mRNA that names one amino acid is a codon.';

  static CONTROLS = [
    { type: 'select', id: 'len', label: 'Word length:', options: [
      { value: '1', label: '1 letter' },
      { value: '2', label: '2 letters' },
      { value: '3', label: '3 letters' },
      { value: '4', label: '4 letters' },
    ] },
    { type: 'button', id: 'again', label: 'Count again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._ladder = new RungLadder();
    this._celeb = false;
  }

  enter(stage) {
    this._ladder.set(BEAT_RUNG[stage] ?? 1);
    this._celeb = false;
  }

  getControlValue(id) { return id === 'len' ? String(this._ladder.n) : undefined; }
  isControlDisabled() { return this._ladder.busy(); }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'len') { this._ladder.set(Number(value) || 1); this._celeb = false; }
    else if (id === 'again') { this._ladder.again(); this._celeb = false; }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._ladder.step(d);
    if (!this._celeb && !this._ladder.busy() && this.stage === S_NAILS) {
      this._celeb = true;
      this.celebrate(340, 300, 34);
    }
  }

  busy() { return this._ladder.busy(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawTop(ctx, c, t);
    this._drawLadder(ctx, c, t);
    this._drawBeads(ctx, c, t);
    this._drawBeat(ctx, c, t);
    pill(ctx, c, 'counting sped up', 656, 504, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  _enough(n) { return RUNGS[n - 1].count >= BEAD_N; }
  /** A count is only printed once it has finished counting, so no live number ever changes. */
  _counted(n) { return n < this._ladder.n || !this._ladder.busy(); }

  _drawTop(ctx, c, t) {
    const l = this._ladder;
    const rung = RUNGS[l.n - 1];
    const enough = this._enough(l.n);
    drawCard(ctx, c, TOP.x, TOP.y, TOP.w, TOP.h);
    pill(ctx, c, 'words', TOP.x + 20, TOP.y + 18, { bg: c.labelMuted, size: 15, align: 'left' });
    if (this._counted(l.n)) {
      ctx.fillStyle = enough ? c.good : c.label;
      ctx.font = font(c, 800, 38, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(rung.count), TOP.x + 130, TOP.y + 46);
    }
    pill(ctx, c, rung.mult, TOP.x + 300, TOP.y + 46, { bg: c.raised, ink: c.label, size: 16, display: true });
    pill(ctx, c, `against ${BEAD_N} beads`, TOP.x + 455, TOP.y + 46, { bg: c.raised, ink: c.label, size: 15 });
    pill(ctx, c, enough ? 'enough' : 'too few', TOP.x + 610, TOP.y + 46, { bg: enough ? c.good : c.bad, size: 15 });
  }

  _drawLadder(ctx, c, t) {
    const l = this._ladder;
    drawCard(ctx, c, CARD_L.x, CARD_L.y, CARD_L.w, CARD_L.h);
    pill(ctx, c, 'the four rungs', CARD_L.x + CARD_L.w / 2, CARD_L.y + 20, { bg: c.labelMuted, size: 15 });
    RUNGS.forEach((r, i) => {
      const y = RUNGS_Y + i * RUNG_DY;
      const on = r.n === l.n;
      const enough = this._enough(r.n);
      if (on) {
        rr(ctx, RUNGS_X - 10, y - 14, CARD_L.w - 44, 66, 10);
        ctx.fillStyle = alpha(c.accent, 0.13);
        ctx.fill();
      }
      pill(ctx, c, `${r.n} letter${r.n === 1 ? '' : 's'}`, RUNGS_X, y, {
        bg: on ? c.accent : c.labelMuted, size: 15, align: 'left',
      });
      if (!on && r.n < l.n) {
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 800, 18, true);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(r.count), RUNGS_X + RUNGS_BW, y);
      }
      // the track every rung is measured on, and the twenty-bead mark on it
      rr(ctx, RUNGS_X, y + 20, RUNGS_BW, 18, 9);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.8);
      ctx.fill();
      if (on) {
        drawBar(ctx, c, RUNGS_X, y + 20, RUNGS_BW * (l.count / 256), 18, enough ? c.good : c.bad, { min: 8 });
        // the verdict mark sits clear of whichever is further right, the bar end or the
        // twenty-bead mark: on the one- and two-letter rungs the two land on the same
        // spot and read as one blob
        const beadX = RUNGS_X + RUNGS_BW * (BEAD_N / 256);
        drawBead(ctx, c, beadX, y + 29, 5, { face: false });
        if (!l.busy()) {
          drawMark(ctx, c, Math.max(RUNGS_X + RUNGS_BW * (r.count / 256), beadX) + 16, y + 29, enough, 8);
        }
      } else if (r.n < l.n) {
        drawBar(ctx, c, RUNGS_X, y + 20, RUNGS_BW * (r.count / 256), 18,
          mix(c.raised, enough ? c.good : c.bad, 0.4), { min: 8 });
      }
    });
  }

  _drawBeads(ctx, c, t) {
    const l = this._ladder;
    const list = words(l.n);
    drawCard(ctx, c, CARD_R.x, CARD_R.y, CARD_R.w, CARD_R.h);
    pill(ctx, c, 'the twenty beads', CARD_R.x + CARD_R.w / 2, CARD_R.y + 20, { bg: c.labelMuted, size: 15 });
    for (let i = 0; i < BEAD_N; i++) {
      const x = BEADS.x0 + (i % 4) * BEADS.dx;
      const y = BEADS.y0 + Math.floor(i / 4) * BEADS.dy;
      const word = i < l.named ? list[i] : '';
      drawBead(ctx, c, x, y, BEADS.r, { ghost: !word });
      drawTag(ctx, c, x - BEADS.tagW / 2, y + 24, BEADS.tagW, BEADS.tagH, word, { pop: l.popFor(i) });
    }
  }

  _drawBeat(ctx, c, t) {
    const l = this._ladder;
    if (this.stage === S_CODON) { this._codon(ctx, c, t); return; }
    if (this.stage === S_SPARES) { this._spares(ctx, c, t); return; }
    if (this.stage === S_NAILS) { this._nails(ctx, c, t); return; }
    const q = popAt(this.age, l.dur + 0.15);
    if (!q) return;
    if (l.named < BEAD_N) {
      pill(ctx, c, `${BEAD_N - l.named} beads with no name`, 340, 476, { bg: c.bad, size: 15, ...q });
    } else if (this.stage === S_RUNG4) {
      pill(ctx, c, 'every recipe a third longer', 340, 476, { bg: c.warning, size: 15, ...q });
    } else {
      pill(ctx, c, `20 named \u00b7 ${l.spares} left over`, 340, 476, { bg: c.good, size: 15, ...q });
    }
  }

  /** Beat 4: three letter tiles under a bracket, called a codon, naming one bead. */
  _codon(ctx, c, t) {
    const q = popAt(this.age, this._ladder.dur + 0.1);
    if (!q) return;
    const x0 = 44, y0 = 452, s = 30, pitch = 34;
    ['A', 'U', 'G'].forEach((ch, i) => drawLetter(ctx, c, x0 + i * pitch, y0, s, s, ch, { size: 16 }));
    ctx.save();
    ctx.globalAlpha *= q.alpha ?? 1;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    const bx0 = x0 - 3, bx1 = x0 + 2 * pitch + s + 3, by = y0 + s + 7;
    ctx.beginPath();
    ctx.moveTo(bx0, by - 3);
    ctx.lineTo(bx0, by);
    ctx.lineTo(bx1 - 3, by);
    ctx.arc(bx1 - 3, by + 3, 3, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(bx0, by + 3);
    ctx.stroke();
    ctx.restore();
    const a = pill(ctx, c, 'a codon', 236, 470, { bg: c.accent, size: 15, ...q });
    const b = pill(ctx, c, 'one bead', 384, 470, { bg: c.raised, ink: c.label, size: 15, ...q });
    leader(ctx, a.x0 + a.w, 470, b.x0 - 6, 470, c.accent, q.alpha ?? 1);
  }

  /** Beat 5: a sample of the words left over, and how many there are. */
  _spares(ctx, c, t) {
    const l = this._ladder;
    const q = popAt(this.age, l.dur + 0.1);
    if (!q) return;
    const n = spareCount(l.n);
    if (n === 0) {
      pill(ctx, c, 'nothing left over', 340, 476, { bg: c.labelMuted, size: 15, ...q });
      return;
    }
    const list = words(l.n).slice(BEAD_N, BEAD_N + SPARE_TILES);
    for (let i = 0; i < list.length; i++) {
      const x = 44 + (i % 4) * 46;
      const y = 452 + Math.floor(i / 4) * 26;
      const p = popAt(this.age, l.dur + 0.25 + i * 0.07);
      if (p) drawWord(ctx, c, x, y, 42, 22, list[i], { pop: p.scale, col: mix(c.raised, c.s1, 0.3) });
    }
    pill(ctx, c, `${n} left over`, 330, 458, { bg: c.good, size: 15, ...q });
    pill(ctx, c, `${SPARE_TILES} of ${n} shown`, 330, 490, { bg: c.labelMuted, size: 14, ...q });
  }

  /** Beat 6: the takeaway as four numbers. */
  _nails(ctx, c, t) {
    const l = this._ladder;
    const q = popAt(this.age, l.dur + 0.1);
    if (!q) return;
    const rows = [
      [`${l.n} letter${l.n === 1 ? '' : 's'}`, c.accent],
      [`${RUNGS[l.n - 1].count} words`, c.s1],
      [`${BEAD_N} beads`, c.s4],
      [`${spareCount(l.n)} spare`, c.good],
    ];
    let x = 40;
    for (const [txt, col] of rows) {
      const r = pill(ctx, c, txt, x, 476, { bg: col, size: 15, align: 'left', ...q });
      x += r.w + 10;
    }
  }
}
