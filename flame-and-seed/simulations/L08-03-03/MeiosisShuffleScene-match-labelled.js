/**
 * MeiosisShuffleScene-match-labelled - blk-l08-03-03-s03 (explain). The same
 * move as the observe slide, replayed one paragraph at a time with part tags on
 * what each paragraph names, and then the story finished: a pollen tube, an
 * egg, the two nuclei joining, and mitosis building the embryo.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Three to one - one pair separates; four combinations; three showing T.
 *   1 Nine, three, three, one - two pairs line up on their own; sixteen
 *     combinations.
 *   2 On one pair - close: bundled, nothing recombines. Far apart with crossing
 *     over: a swapped stretch, and a ratio between the two.
 *   3 Fertilisation - the tube grows down, the nuclei join, eleven pairs again,
 *     and mitosis makes the embryo.
 *   4 The three ratios together, and the joining that finishes the story.
 *
 * Canvas: the pairs move and the board fills exactly as on the observe slide;
 * beats 3 and 4 draw the pollen tube and the seed rail. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  font, pill, popAt, drawWall, drawCard,
  CASES, ShuffleRig, drawCrossPanel, drawCellPanel, drawFlower, drawSeedRail,
  summaryRows, classCol,
} from './MeiosisShuffleKit.js';

const S_ONE = 0, S_TWO = 1, S_LINK = 2, S_FERT = 3, S_ALL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_LINK, dwellMs: null }],
  [{ idx: S_FERT, dwellMs: null }],
  [{ idx: S_ALL, dwellMs: null }],
];
const BEAT_CASE = { [S_ONE]: 'one', [S_TWO]: 'two', [S_LINK]: 'bundled' };
const FERT_S = 9.5;

const OPTIONS = [
  { value: 'one', label: 'Tt \u00d7 Tt' },
  { value: 'two', label: 'TtRr: T and R on separate pairs' },
  { value: 'bundled', label: 'TtRr: T and R on one pair, close' },
  { value: 'far', label: 'TtRr: T and R far apart, crossing over' },
];

/** Where the cell's pairs and poles are, for the part tag's rings. */
function cellGeo(run) {
  if (!run || !run.x) return null;
  const nPairs = run.x.homsets.length;
  const gap = nPairs > 1 ? 14 : 0;
  const chH = (172 - 20 - gap * (nPairs - 1)) / nPairs;
  return {
    chW: 16, chH,
    poleL: 364 + 300 * 0.18, poleR: 364 + 300 * 0.82,
    pairY: run.x.homsets.map((_, i) => 78 + 10 + chH * (i + 0.5) + gap * i),
  };
}

export class MeiosisShuffleSceneMatchLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Mendel\'s three ratios, each one replayed as a chromosome move. Tt crossed with Tt: the pair separates, the '
    + 'gametes meet at random and twelve of the sixteen children carry T, three to one. TtRr with T and R on '
    + 'separate pairs: each pair lines up on its own, so the sixteen children fall nine, three, three and one. '
    + 'With T and R on one pair and close together they travel together and nothing recombines, still three to one; '
    + 'far apart with crossing over, two of the eight gametes carry a swapped stretch and the ratio lands between '
    + 'the two. Then a pollen tube grows down to the egg, the two nuclei join, the cell has eleven pairs again, '
    + 'and mitosis builds the embryo, from which every cell of the seedling comes.';

  static CONTROLS = [
    { type: 'select', id: 'cross', label: 'Cross:', options: OPTIONS },
    { type: 'button', id: 'replay', label: 'Replay the move' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new ShuffleRig();
    this._caseId = 'one';
    this._x = CASES.one;
    this._verdictAt = -1;
    this._fertAt = -0.5;
    this._rows = summaryRows();
  }

  enter(stage) {
    this._fertAt = -0.5;
    this._verdictAt = -1;
    // Every beat names its case, including the two that only draw the
    // fertilisation and the summary: arriving at one directly must not leave
    // the rig holding whichever cross the learner was on a moment ago.
    this._caseId = BEAT_CASE[stage] || BEAT_CASE[S_ONE];
    this._x = CASES[this._caseId];
    this._rig.reset(this._x, 7);
    if (stage < S_FERT) this._rig.start();
  }

  isControlHidden(id) { return this.stage >= S_FERT && id === 'cross'; }
  isControlDisabled() { return this._rig.busy; }
  getControlValue(id) { return id === 'cross' ? this._caseId : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (this.stage >= S_FERT) { this._fertAt = -0.5; this.requestUiUpdate?.(); return; }
    if (id === 'cross' && CASES[value]) {
      this._caseId = value;
      this._x = CASES[value];
    }
    this._rig.reset(this._x, 7);
    this._verdictAt = -1;
    this._rig.start();
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._fertAt < FERT_S) this._fertAt += d;
    if (this.stage >= S_FERT) return;
    const ended = this._rig.step(d);
    if (this._rig.state === 'ready') this._rig.fertilise();
    if (ended === 'counted') {
      this._verdictAt = 0;
      this.celebrate(180, 300, 30);
    }
    if (this._verdictAt >= 0 && this._verdictAt < 3) this._verdictAt += d;
  }

  busy() {
    if (this.stage >= S_FERT) return this._fertAt < FERT_S;
    return this._rig.busy;
  }

  /** Rings on the two poles, where the pairs ended up: what the paragraph names. */
  _marks() {
    if (this._rig.state !== 'counted') return [];
    if (this._x.id !== 'one' && this._x.id !== 'two') return [];
    const geo = cellGeo(this._rig.showing().run);
    if (!geo) return [];
    const r = 12;
    const ys = geo.pairY.map((y) => y + geo.chH * 0.22);
    return ys.map((y) => ({ x: geo.poleL, y, r })).concat(ys.map((y) => ({ x: geo.poleR, y, r })));
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_FERT) return this._drawFert(ctx, c, t);
    if (this.stage === S_ALL) return this._drawAll(ctx, c, t);
    drawCard(ctx, c, 14, 8, 326, 372);
    drawCard(ctx, c, 352, 8, 318, 400);
    drawCrossPanel(ctx, c, this._x, this._rig, { at: this._verdictAt });
    drawCellPanel(ctx, c, this._rig, t, { marks: this._marks() });
    const st = this._rig.state;
    if (st === 'ready' || st === 'fertilising') {
      pill(ctx, c, 'the gametes meet', 512, 452, { bg: c.warning, size: 15 });
    } else if (st === 'counted') {
      pill(ctx, c, this._x.part, 512, 452, { bg: c.s3, size: 15 });
    }
  }

  _drawFert(ctx, c, t) {
    const p = Math.max(0, Math.min(1, this._fertAt / FERT_S));
    drawCard(ctx, c, 24, 84, 236, 340);
    drawCard(ctx, c, 272, 84, 384, 340);
    drawFlower(ctx, c, { x: 40, y: 100, w: 204, h: 300 }, t, Math.min(1, p / 0.62));
    drawSeedRail(ctx, c, { x: 300, y: 150, w: 328, h: 210 }, Math.max(0, (p - 0.55) / 0.45), t);
    const tags = [
      ['pollen grain', 88, 74, 0.4],
      ['the tube', 212, 238, 1.7],
      ['the egg', 142, 420, 3.0],
      ['11 pairs again', 342, 128, 4.4],
      ['mitosis', 508, 160, 5.9],
      ['the seedling', 576, 352, 7.3],
    ];
    for (const [txt, x, y, at] of tags) {
      const q = popAt(this._fertAt, at);
      if (q) pill(ctx, c, txt, x, y, { bg: c.labelMuted, size: 14, ...q });
    }
    pill(ctx, c, 'fertilisation', 340, 60, { bg: c.accent, size: 16 });
  }

  _drawAll(ctx, c, t) {
    pill(ctx, c, 'where the three ratios live', 340, 44, { bg: c.accent, size: 16 });
    this._rows.forEach((row, i) => {
      const y = 76 + i * 146;
      drawCard(ctx, c, 20, y, 292, 130);
      pill(ctx, c, row.x.where, 34, y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 26, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.ratio, 166, y + 58);
      const q = popAt(this.age, 0.3 + i * 0.5);
      if (!q) return;
      const total = row.totals.reduce((s, v) => s + v, 0);
      let px = 34;
      row.totals.forEach((v, k) => {
        if (v <= 0) return;
        const sw = (v / total) * 264;
        ctx.fillStyle = classCol(c, k);
        ctx.fillRect(px, y + 86, Math.max(3, sw - 3), 18);
        px += sw;
      });
      pill(ctx, c, row.x.target === 'between' ? 'between the other two' : 'Mendel: ' + row.x.target,
        166, y + 118, { bg: row.x.target === 'between' ? c.accent : c.good, size: 14, ...q });
    });
    drawCard(ctx, c, 322, 76, 334, 348);
    drawSeedRail(ctx, c, { x: 334, y: 150, w: 300, h: 200 }, 1, t);
    pill(ctx, c, '11 pairs again', 386, 128, { bg: c.s5, size: 14 });
    pill(ctx, c, 'fertilisation joins two halves', 489, 452, { bg: c.s3, size: 15 });
  }
}
