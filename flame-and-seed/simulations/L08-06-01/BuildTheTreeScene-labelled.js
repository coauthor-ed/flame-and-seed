/**
 * BuildTheTreeScene-labelled - blk-l08-06-01-s03 (explain). The same board put
 * to work on the slide's four paragraphs: boxes within boxes and the two-word
 * names, then the boxes opening out into branches, then the three trick cards
 * read one at a time.
 *
 * Beats (splitSteps counts 4):
 *   0 Boxes in boxes - the four group boxes nested one inside the next, the
 *                      broadest group outermost, and the three binomial names
 *                      the slide names, each split into its genus word and its
 *                      species word. "Next name" walks them.
 *   1 Boxes to branches - the same four boxes hinged open into one branching
 *                      tree under a 1735 - 1859 chip. The dial flips the same
 *                      groups back into boxes and out again, which is the one
 *                      moment the paragraph is about.
 *   2 The trick cards - the whale, the bat and the platypus, one at a time: the
 *                      card slides onto the bench with every feature it
 *                      carries, a chip names the way of life it was sorted by,
 *                      and a tick joins it to the branch it belongs on. "Show
 *                      the next card" walks the three.
 *   3 The two names    - the whole tree with the three two-word names hung on
 *                      it, and the three takeaway chips. The dial stays live.
 *
 * Canvas: the boxes hinging open and the card sliding onto the bench are the
 * two motions this paragraph needs. Labels are chips only; the why stays in
 * the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, font, rr, mix, darken, alpha, outBack } from '../shared/StoryKit.js';
import {
  LAYOUT, ANIMAL_GROUPS, CARD_BY_KEY, BINOMIALS,
  drawCard, drawTreeWall, drawPinRail, drawSprout, tickMark,
} from './TreeKit.js';

const S_BOXES = 0, S_BRANCH = 1, S_TRICK = 2, S_NAMES = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_BOXES, dwellMs: null }],
  [{ idx: S_BRANCH, dwellMs: null }],
  [{ idx: S_TRICK, dwellMs: null }],
  [{ idx: S_NAMES, dwellMs: null }],
];

/**
 * The three cards the slide argues with. `way` is what its way of life
 * suggested; `got` is what it actually inherited. Both are the slide's own
 * words, kept to chips.
 */
const TRICK = [
  { key: 'whale', way: 'lives like a fish', got: ['lungs', 'milk', 'hand bones'] },
  { key: 'bat', way: 'flies like a bird', got: ['lungs', 'milk', 'hand bones'] },
  { key: 'platypus', way: 'lays eggs', got: ['lungs', 'milk', 'fur'] },
];
/** Where each group sits once the tree is open, top to bottom. */
const TIP = { mammal: 96, bird: 164, scaled: 232, none: 300 };
const TIP_X = 500, TIP_W = 176, TIP_H = 66;
/**
 * The nested picture, drawn broadest group outermost. The boxes step down the
 * left in the same order the branches do, so opening them out is a hinge and
 * not a shuffle.
 */
const NEST = {
  none: [56, 226, 384, 224], scaled: [78, 200, 340, 184],
  bird: [100, 174, 296, 144], mammal: [122, 148, 252, 104],
};
const TRUNK_X = 62, TRUNK_BOT = 320;
const OPEN_S = 1.5;                 // seconds for the boxes to hinge open
const CARD_IN_S = 1.0;              // one trick card sliding onto the bench
const BENCH = { x: 24, y: 348, w: 200, h: 84 };
const CARD_FROM = { x: -210, y: 348 };

export class BuildTheTreeSceneLabelled extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Linnaeus's boxes within boxes turn into branches after Darwin. The four group boxes, the broadest group " +
    'outermost, open out into one tree under a 1735 to 1859 chip, and the three two-word names the slide ' +
    'names are shown split into a genus word and a species word. The whale, the bat and the platypus are ' +
    'then read one at a time, each with the features it carries, each sorted the wrong way by the way it ' +
    'lives, and each joining the branch it belongs to.';

  static CONTROLS = [
    { type: 'button', id: 'next', label: 'Next name' },
    { type: 'button', id: 'dial', label: 'Flip boxes and branches' },
    { type: 'button', id: 'cards', label: 'Show the next card' },
  ];

  constructor(container, config) {
    super(container, config);
    this._shape = 'branches';
    this._nameIx = 0;
    this._openT = OPEN_S;
    this._cardIx = 0;                 // which trick card the learner is on
    this._seen = [];                  // trick cards already ticked onto the tree
    this._slide = 1;                  // 0..1, the card sliding onto the bench
    this._sliding = false;
    this._flipped = false;
  }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    if (stage === S_BOXES) { this._shape = 'boxes'; this._openT = 0; this._nameIx = 0; }
    if (stage === S_BRANCH) { this._shape = 'branches'; this._openT = 0; this._flipped = false; }
    // the trick beat and the names beat both arrive on the opened tree, and
    // each says so here: without it a scene mounted straight onto them holds
    // the boxes the branch beat never opened, while one that walked there
    // holds the branches
    if (stage === S_TRICK || stage === S_NAMES) { this._shape = 'branches'; this._openT = OPEN_S; }
    this._cardIx = 0;
    this._seen = stage === S_TRICK ? [0] : [0, 1, 2];
    this._sliding = stage === S_TRICK;
    this._slide = stage >= S_TRICK ? 0 : 1;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'next') return this.stage !== S_BOXES;
    if (id === 'dial') return this.stage < S_BRANCH;
    if (id === 'cards') return this.stage !== S_TRICK;
    return false;
  }
  isControlDisabled() { return this._sliding; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'next') {
      this._nameIx = (this._nameIx + 1) % BINOMIALS.length;
    } else if (id === 'dial') {
      this._flipped = true;
      this._shape = this._shape === 'branches' ? 'boxes' : 'branches';
      this._openT = 0;
    } else if (id === 'cards') {
      if (this._cardIx < TRICK.length - 1) this._cardIx += 1;
      this._seen = TRICK.map((_, i) => i).filter((i) => i <= this._cardIx);
      this._sliding = true;
      this._sliding = true;
      this._slide = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Model ---------------------------------------------------------------------------

  busy() {
    return this._sliding || (this._shape === 'branches' && this._openT < OPEN_S);
  }

  update(d) {
    if (this._shape === 'branches' && this._openT < OPEN_S) this._openT = Math.min(OPEN_S, this._openT + d);
    if (this._sliding) {
      this._slide = Math.min(1, this._slide + d / CARD_IN_S);
      if (this._slide >= 1) this._sliding = false;
    }
  }

  /** True when the boxes have stopped moving, so their names can sit on them. */
  get _atRest() { return this._shape === 'boxes' || this._openT >= OPEN_S; }

  /** 0 = four boxes nested one in the next, 1 = the same four opened out. */
  get open() {
    return this._shape === 'branches' ? outBack(Math.min(1, this._openT / OPEN_S)) : 0;
  }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawTreeWall(ctx, c);
    drawPinRail(ctx, c, 8);
    const title = {
      [S_BOXES]: 'boxes within boxes',
      [S_BRANCH]: 'the boxes open out',
      [S_TRICK]: 'sort by what is inherited',
      [S_NAMES]: 'one tree, one name each',
    }[this.stage] ?? 'a map of descent';
    pill(ctx, c, title, W / 2, LAYOUT.titleY, { bg: c.s5, size: 16 });

    this._drawTree(ctx, c, t);
    if (this.stage === S_BOXES) this._drawNameCard(ctx, c, t);
    if (this.stage === S_TRICK) this._drawTrickCard(ctx, c, t);
    if (this.stage === S_NAMES) this._drawNames(ctx, c, t);
    this._drawFooter(ctx, c, t);
  }

  /** The trunk and the four group boxes: nested at open = 0, hinged apart into
   *  one branching tree at open = 1. The same shapes, driven by one number. */
  _drawTree(ctx, c, t) {
    const u = this.open;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(TRUNK_X, TRUNK_BOT);
    ctx.lineTo(TRUNK_X, TRUNK_BOT - 250 * u);
    ctx.strokeStyle = darken(c.wood, 0.34);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = c.wood;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // outermost first, so the innermost box sits on top of the others
    for (const g of [...ANIMAL_GROUPS].reverse()) {
      const [nx, ny, nw, nh] = NEST[g.id];
      const bw = nw + (TIP_W - nw) * u;
      const bh = nh + (TIP_H - nh) * u;
      const cx = nx + nw / 2 + (TIP_X - nx - nw / 2) * u;
      const cy = ny + nh / 2 + (TIP[g.id] - ny - nh / 2) * u;
      const x = cx - bw / 2, y = cy - bh / 2;
      if (u > 0.03) {
        ctx.save();
        ctx.globalAlpha = u;
        ctx.beginPath();
        ctx.moveTo(TRUNK_X, TRUNK_BOT);
        ctx.quadraticCurveTo((TRUNK_X + x) / 2 + 24, y + 90, x + bw / 2, y + bh / 2);
        ctx.strokeStyle = darken(c.wood, 0.22);
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = c.wood;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
      rr(ctx, x + 2, y + 5, bw, bh, 10);
      ctx.fillStyle = darken(c.bgSurface, 0.4);
      ctx.fill();
      rr(ctx, x, y, bw, bh, 10);
      ctx.fillStyle = u > 0.5 ? mix(c.bgSurface, c.s5, 0.16) : c.bgSurface;
      ctx.fill();
      rr(ctx, x, y, bw, bh, 10);
      ctx.strokeStyle = u > 0.5 ? c.s5 : alpha(c.stroke, 0.9);
      ctx.lineWidth = 3;
      ctx.stroke();
      g._bx = x; g._by = y; g._bw = bw; g._bh = bh;
    }
    // The names go on after every box, so a box nested inside another can never
    // cover the name of the box it sits in. They land only once the boxes have
    // stopped moving: a label riding a moving box is unreadable anyway.
    if (this._atRest) {
      for (const g of ANIMAL_GROUPS) {
        pill(ctx, c, g.label, g._bx + 14, g._by + 18, { bg: c.s5, size: 14, align: 'left' });
        pill(ctx, c, `${g.feats.length} feature${g.feats.length === 1 ? '' : 's'}`, g._bx + g._bw - 12, g._by + g._bh - 15,
          { bg: c.s7, size: 12, align: 'right' });
      }
    }
    drawSprout(ctx, c, TRUNK_X, TRUNK_BOT + 12, 0.75, 2, 2, t);
  }

  /** The binomial name card: the current name in two words, each over a rank
   *  chip, with the count of names walked so far in the corner. */
  _drawNameCard(ctx, c, t) {
    const b = BINOMIALS[this._nameIx];
    const bx = 448, by = 76, bw = 212, bh = 134;
    rr(ctx, bx, by + 4, bw, bh, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    rr(ctx, bx, by, bw, bh, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    rr(ctx, bx, by, bw, bh, 11);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    const p = popAt(this.age, 0.15);
    pill(ctx, c, b.name, bx + bw / 2, by + 42, {
      bg: c.s2, size: 19, display: true, scale: p ? p.scale : 1, alpha: p ? p.alpha : 1,
    });
    ctx.save();
    ctx.font = font(c, 800, 15, true);
    const w1 = ctx.measureText(b.genus).width;
    const w2 = ctx.measureText(b.species).width;
    ctx.restore();
    const gx = bx + bw / 2 - (w1 + 16 + w2) / 2;
    pill(ctx, c, b.genus, gx + w1 / 2, by + 80, { bg: c.s4, size: 15 });
    pill(ctx, c, b.species, gx + w1 + 16 + w2 / 2, by + 80, { bg: c.s3, size: 15 });
    pill(ctx, c, 'genus', gx + w1 / 2, by + 108, { bg: c.labelMuted, size: 12 });
    pill(ctx, c, 'species', gx + w1 + 16 + w2 / 2, by + 108, { bg: c.labelMuted, size: 12 });
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, `${this._nameIx + 1} of ${BINOMIALS.length}`, bx + bw - 12, by + 14,
      { bg: c.s5, size: 12, align: 'right', ...q });
    pill(ctx, c, 'two words', bx + 12, by + 14, { bg: c.s7, size: 12, align: 'left' });
  }

  /** One trick card at a time, on the bench, with the two claims the slide
   *  makes about it: what its way of life suggested, and what it inherited. */
  _drawTrickCard(ctx, c, t) {
    const tr = TRICK[this._cardIx];
    const card = CARD_BY_KEY[tr.key];
    const e = outBack(this._slide);
    const x = CARD_FROM.x + (BENCH.x - CARD_FROM.x) * e;
    const y = CARD_FROM.y + (BENCH.y - CARD_FROM.y) * e;
    drawCard(ctx, c, card, x, y, BENCH, t, { mode: 'tile', bare: this._slide < 1 });
    // the claims fade in with the card rather than popping, so nothing is ever
    // mid-scale while the picture is still travelling
    const q = { alpha: Math.max(0, Math.min(1, (this._slide - 0.8) / 0.2)) };
    if (this._slide > 0.8) {
      pill(ctx, c, tr.way, 350, 360, { bg: c.s6, size: 15, ...q });
      pill(ctx, c, 'but it has', 350, 398, { bg: c.labelMuted, size: 14, ...q });
      pill(ctx, c, tr.got.join(' \u00b7 '), 350, 436, { bg: c.s3, size: 15, ...q });
      pill(ctx, c, 'so: mammal', 350, 474, { bg: c.good, size: 16, ...q });
    }
    // the cards already read, ticked onto the mammal branch
    let px = 100;   // clear of the trunk, so a tick never sits on the branch
    this._seen.forEach((i) => {
      const tag = pill(ctx, c, CARD_BY_KEY[TRICK[i].key].name, px, 300, { bg: c.good, size: 14, align: 'left', ...q });
      if (this._slide > 0.8) tickMark(ctx, tag.x0 - 10, 300, 5, c.good);
      px = tag.x0 + tag.w + 8;
    });
    if (this._slide < 0.99) {
      pill(ctx, c, 'next card', 604, 448, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._cardIx < TRICK.length - 1) {
      pill(ctx, c, 'two more', 596, 448, { bg: c.accent, size: 14 });
    } else {
      pill(ctx, c, 'all three: mammals', 576, 448, { bg: c.good, size: 15 });
    }
  }

  /** Beat 3: the three two-word names hung on the branches they belong to. */
  _drawNames(ctx, c, t) {
    const names = [
      { name: BINOMIALS[0].name, key: 'mammal', y: 96 },
      { name: BINOMIALS[1].name, key: 'mammal', y: 132 },
      { name: BINOMIALS[2].name, key: 'scaled', y: 244 },
    ];
    names.forEach((n, i) => {
      const q = popAt(this.age, 0.15 + i * 0.25);
      if (!q) return;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      ctx.strokeStyle = alpha(c.s5, 1.2);
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(398, n.y);
      ctx.lineTo(TIP_X - TIP_W / 2 - 2, TIP[n.key]);
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, n.name, 390, n.y, { bg: c.s2, size: 15, align: 'right', ...q });
    });
    // the naming plate: the three two-word names as the course keeps them,
    // each word over the rank it carries
    const p = { x: 20, y: 372, w: 640, h: 118 };
    rr(ctx, p.x, p.y + 4, p.w, p.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    rr(ctx, p.x, p.y, p.w, p.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    rr(ctx, p.x, p.y, p.w, p.h, 11);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'genus, then species', p.x + p.w / 2, p.y + 20, { bg: c.s5, size: 14 });
    const cw = p.w / 3;
    BINOMIALS.forEach((b, i) => {
      const q = popAt(this.age, 0.4 + i * 0.22);
      if (!q) return;
      const cx = p.x + cw * (i + 0.5);
      pill(ctx, c, b.name, cx, p.y + 52, { bg: c.s2, size: 16, display: true, ...q });
      pill(ctx, c, b.genus, cx - 52, p.y + 84, { bg: c.s4, size: 13, ...q });
      pill(ctx, c, b.species, cx + 52, p.y + 84, { bg: c.s3, size: 13, ...q });
    });
  }

  /** The deep-time strip: 1735 at one end, 1859 at the other, and the change
   *  the paragraph is about standing between them. */
  _drawTimeline(ctx, c, t) {
    const y = 430;
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 1.3);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 7]);
    ctx.beginPath();
    ctx.moveTo(120, y);
    ctx.lineTo(560, y);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, '1735', 120, y, { bg: c.s2, size: 15 });
    pill(ctx, c, '1859', 560, y, { bg: c.s3, size: 15 });
    if (this._openT < OPEN_S) {
      pill(ctx, c, this._shape === 'branches' ? 'hinging open...' : 'folding back...', 340, y, { bg: c.accent, size: 15 });
    } else {
      const p = popAt(this._openT, OPEN_S);
      pill(ctx, c, 'the boxes become branches', 340, y, { bg: this._flipped ? c.s5 : c.good, size: 15, ...(p || {}) });
    }
  }

  _drawFooter(ctx, c, t) {
    const row = [];
    if (this.stage === S_BOXES) {
      row.push(['broadest group outermost', c.s1]);
      row.push(['tap next for the next name', c.accent]);
    } else if (this.stage === S_BRANCH) {
      row.push([this._shape === 'branches' ? 'branches' : 'boxes', this._shape === 'branches' ? c.good : c.s5]);
    } else if (this.stage === S_TRICK) {
      row.push(['a way of life', c.s6]);
      row.push(['an inherited part', c.s3]);
    } else {
      row.push(['nested groups', c.s1]);
      row.push(['two words', c.s2]);
      row.push(['one tree', c.s3]);
    }
    let x = 20;
    row.forEach(([txt, col], i) => {
      const p = popAt(this.age, 0.12 + i * 0.2);
      if (!p) return;
      const tag = pill(ctx, c, txt, x, 502, { bg: col, size: 14, align: 'left', ...p });
      x = tag.x0 + tag.w + 10;
    });
    if (this.stage === S_BRANCH) this._drawTimeline(ctx, c, t);
  }
}
