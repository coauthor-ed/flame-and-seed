/**
 * BeadLinkerScene-polymer-labelled - blk-l04-04-03-s03 (explain). Replays the
 * five shapes one paragraph at a time and names each: the coil is starch, the
 * flat chain is cellulose, the radiating arms are glycogen, and the last beat
 * puts all three side by side.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Two ways - one bead, and the two ways the bridge can point off it.
 *   1 Starch    - alpha tilts each ring, the chain coils, your cutter fits it.
 *   2 Cellulose - beta turns each ring over, the chain lies flat, stacks into
 *                 fibre, and only a microbe's cutter fits it.
 *   3 Glycogen  - alpha with an arm every ten beads: ten branch ends.
 *   4 One bead  - starch, cellulose, glycogen together; alpha is food, beta is
 *                 a wall.
 *
 * Canvas: the same live chain model as the observe slide, because "lies flat"
 * against "coils up" only lands if both are moving. Chips name the parts; the
 * slide's sentences stay in the markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, alpha } from '../shared/StoryKit.js';
import {
  Polymer, drawBead, drawCloseUp, drawCutter, drawBench, N_BEADS,
} from './BeadLinkerKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_TWO = 0, S_STARCH = 1, S_CELLULOSE = 2, S_GLYCOGEN = 3, S_SUMMARY = 4;
const BEAT_LINK = { 1: 'alpha', 2: 'beta', 3: 'alpha' };

const MAIN = { x: 16, y: 54, w: 648, h: 252 };
const BOX = { x: 40, y: 96, w: 600, h: 196 };
const INFO = { x: 16, y: 318, w: 648, h: 98 };
const FOOT_Y = 442;
const BENCH_Y = 462;

/** What each shape is called, what it is in, and whose cutter fits it. */
const NAMED = {
  coil: {
    name: 'starch', col: 's2', tags: ['roti', 'potato', 'rice', 'moong seed'],
    cutter: 'yours', fit: true, chip: 'your cutter: fits',
  },
  fibre: {
    name: 'cellulose', col: 's7', tags: ['shirt', 'table', 'plant walls'],
    cutter: 'both', fit: false, chip: 'one cutter fits',
  },
  flat: {
    name: 'cellulose', col: 's7', tags: ['shirt', 'table', 'plant walls'],
    cutter: 'both', fit: false, chip: 'one cutter fits',
  },
  branches: {
    name: 'glycogen', col: 's5', tags: ['liver', 'muscle'],
    cutter: null, fit: null, chip: '10 branch ends',
  },
};

export class BeadLinkerScenePolymerLabelled extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTINUOUS = false;   // comes to rest: see busy()
  static ARIA_LABEL =
    'One glucose ring, and the two ways its bridge can point off it. Rings joined by the alpha link tilt a little ' +
    'and coil into a helix, which is starch. Rings joined by the beta link each turn over, so the chain lies flat ' +
    'and straight and flat chains bond into cellulose fibre. Alpha rings with a branch every ten beads make a ' +
    'branched tree, which is glycogen.';

  static CONTROLS = [
    { type: 'select', id: 'link', label: 'Link:', options: [
      { value: 'alpha', label: 'alpha' }, { value: 'beta', label: 'beta' },
    ] },
    { type: 'button', id: 'again', label: 'Chain again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._poly = new Polymer(BOX, { kind: 'alpha' });
    this._panels = null;
    this._doneAge = -1;
    this._won = -1;
  }

  enter(stage) {
    this._doneAge = -1;
    this._won = -1;
    if (stage === S_SUMMARY) {
      if (!this._panels) {
        this._panels = [
          new Polymer({ x: 30, y: 148, w: 180, h: 134 }, { kind: 'alpha', n: 44, extra: { perTurn: 11 } }),
          new Polymer({ x: 250, y: 148, w: 180, h: 134 }, { kind: 'beta', n: 26, rows: 2 }),
          new Polymer({ x: 470, y: 148, w: 180, h: 134 }, { kind: 'alpha', n: 52, branchEvery: 10, extra: { coreLen: 6 } }),
        ];
      }
      for (const p of this._panels) p.rebuild();
      // The big chain is not drawn on this beat - the three panels are - but it
      // is still part of the scene, so park it in one named state rather than
      // leaving whatever the beat before happened to leave behind.
      this._setChain({ kind: 'alpha', rows: 1, branchEvery: 0 });
      return;
    }
    this._setChain(this._recipe(stage, BEAT_LINK[stage] ?? 'alpha'));
  }

  /** Put the big chain into one recipe and start it building again. */
  _setChain(r) {
    this._poly.kind = r.kind;
    this._poly.rows = r.rows;
    this._poly.branchEvery = r.branchEvery;
    this._poly.n = N_BEADS;
    this._poly.rebuild();
  }

  /** The chain each beat shows, and what the same beat shows for a beta link. */
  _recipe(stage, kind) {
    if (stage === S_CELLULOSE) {
      return { kind, rows: kind === 'beta' ? 2 : 1, branchEvery: 0 };
    }
    if (stage === S_GLYCOGEN) {
      return { kind: 'alpha', rows: 1, branchEvery: 10 };
    }
    return { kind, rows: 1, branchEvery: 0 };
  }

  isControlHidden(id) {
    return this.stage === S_TWO || this.stage === S_SUMMARY;
  }
  getControlValue(id) {
    return id === 'link' ? this._poly.kind : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'link') {
      const r = this._recipe(this.stage, value);
      this._poly.kind = r.kind;
      this._poly.rows = r.rows;
      this._poly.branchEvery = r.branchEvery;
      this._poly.rebuild();
    } else if (id === 'again') this._poly.rebuild();
    this._doneAge = -1;
    this.requestUiUpdate?.();
  }

  update(d) {
    const lists = this.stage === S_SUMMARY ? this._panels : [this._poly];
    for (const p of lists) {
      const before = p.built;
      p.step(d);
      if (before < p.total && p.built >= p.total) this._doneAge = 0;
    }
    if (this._doneAge >= 0) this._doneAge += d;
    if (this.stage === S_SUMMARY && this._doneAge >= 0 && this._doneAge < 0.06 && this._won < 0) {
      this._won = 0;
      this.celebrate(340, 150, 30);
    }
  }

  busy() {
    const lists = this.stage === S_SUMMARY ? this._panels : [this._poly];
    return lists.some((p) => p.busy);
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, BENCH_Y);
    pill(ctx, c, 'same bead, two bridges', 24, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this.stage === S_SUMMARY) this._summary(ctx, c, t);
    else {
      this._mainCard(ctx, c, t);
      this._infoCard(ctx, c, t);
      this._foot(ctx, c, t);
    }
  }

  _mainCard(ctx, c, t) {
    drawCard(ctx, c, MAIN.x, MAIN.y, MAIN.w, MAIN.h);
    if (this.stage === S_TWO) { this._twoBridges(ctx, c, t); return; }
    const s = this._poly.shape;
    const title = { coil: 'alpha: a coil', flat: 'beta: flat', branches: 'alpha: branched', fibre: 'beta: flat, stacked' }[s];
    pill(ctx, c, title, MAIN.x + 18, 76, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._doneAge >= 0) {
      const p = popAt(this._doneAge, 0);
      if (p) pill(ctx, c, '100 rings', MAIN.x + MAIN.w - 18, 76, { bg: c.good, size: 14, align: 'right', ...p });
    }
    this._poly.draw(ctx, c, t);
  }

  /** Beat 0: the one bead, and the two bridges, side by side. */
  _twoBridges(ctx, c, t) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(340, 84); ctx.lineTo(340, 276);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    for (const [k, x, sub] of [['alpha', 178, 'bridge: down'], ['beta', 502, 'bridge: up, down']]) {
      drawCloseUp(ctx, c, k, x, 148, { n: 3, r: 34, face: true });
      pill(ctx, c, k, x, 216, { bg: c.accent, size: 15 });
      pill(ctx, c, sub, x, 248, { bg: c.s5, size: 14 });
    }
  }

  _infoCard(ctx, c, t) {
    drawCard(ctx, c, INFO.x, INFO.y, INFO.w, INFO.h);
    if (this.stage === S_TWO) {
      drawBead(ctx, c, 116, 366, 30, { detail: true, face: true });
      pill(ctx, c, 'one bead: glucose', 330, 366, { bg: c.s2, size: 20, display: true });
      return;
    }
    const n = NAMED[this._poly.shape];
    pill(ctx, c, n.name, 120, 352, { bg: c[n.col], size: 22, display: true });
    let px = 346;
    for (const tag of n.tags) px += pill(ctx, c, tag, px, 346, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
    if (n.cutter === 'yours') {
      drawCutter(ctx, c, 400, 386, 21, true, t, { col: c.s4 });
    } else if (n.cutter === 'both') {
      drawCutter(ctx, c, 372, 386, 19, false, t, { col: c.s4 });
      drawCutter(ctx, c, 430, 386, 19, true, t, { col: c.mold });
    }
    pill(ctx, c, n.chip, 650, 386, { bg: n.fit === false ? c.warning : c.good, size: 14, align: 'right' });
  }

  _foot(ctx, c, t) {
    if (this._doneAge < 0) return;
    // the verdict follows the chain the learner actually made, not the beat:
    // moving the Link control on the starch beat draws a flat chain, and a
    // flat chain must not be labelled "a loose spiral"
    const s = this._poly.shape;
    const p = popAt(this._doneAge, 0.1);
    if (p) {
      pill(ctx, c, s === 'coil' ? 'a loose spiral'
        : (s === 'flat' || s === 'fibre') ? 'flat, then fibre'
        : 'a bushy tree', 340, FOOT_Y, { bg: c.good, size: 15, ...p });
    }
  }

  /** Beat 4: the three chains side by side, from the one bead. */
  _summary(ctx, c, t) {
    const xs = [16, 236, 456];
    const which = [
      { poly: this._panels?.[0], name: 'starch', col: 's2', kind: 'coil', tag: 'food' },
      { poly: this._panels?.[1], name: 'cellulose', col: 's7', kind: 'flat', tag: 'wall' },
      { poly: this._panels?.[2], name: 'glycogen', col: 's5', kind: 'branches', tag: 'food' },
    ];
    for (let i = 0; i < 3; i++) {
      const x = xs[i], w = 208;
      drawCard(ctx, c, x, 84, w, 296);
      pill(ctx, c, which[i].kind, x + w / 2, 108, { bg: c.labelMuted, size: 14 });
      if (this._panels) this._panels[i].draw(ctx, c, t);
      pill(ctx, c, which[i].name, x + w / 2, 320, { bg: c[which[i].col], size: 20, display: true });
      pill(ctx, c, which[i].tag, x + w / 2, 354, { bg: which[i].tag === 'food' ? c.good : c.warning, size: 15 });
    }
    if (this._doneAge >= 0) {
      const p = popAt(this._doneAge, 0.15);
      if (p) pill(ctx, c, 'one bead, three chains', 340, FOOT_Y, { bg: c.accent, size: 16, display: true, ...p });
    }
  }
}
