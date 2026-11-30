/**
 * BeadLinkerScene-polymer - blk-l04-04-03-s02 (observe). Chain a hundred glucose
 * rings and watch what the two link types make: alpha coils into a helix, beta
 * lies dead flat, alpha with branches makes a bushy tree, and four flat chains
 * side by side bond into fibre.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens     - a hundred rings are shown; real ones are thousands; the two
 *                links are real chemistry, not a drawing convention.
 *   1 Alpha    - chain a hundred with the alpha link: a coil.
 *   2 Beta     - chain a hundred with the beta link: flat, every ring turned over.
 *   3 Branches - a branch every twenty beads, then every ten.
 *   4 Fibre    - four beta chains side by side: hydrogen bonds between them.
 *
 * Canvas: a hundred rings grow one at a time and the chain they make has to be
 * watched to be believed, so the shape is live. Labels are chips only - the
 * names starch and cellulose belong to the next slide, so they are not here.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawCard, pill, popAt, alpha } from '../shared/StoryKit.js';
import {
  Polymer, STAGES, SHAPE_NAME, drawBead, drawCloseUp, drawBench, buildDots, N_BEADS,
} from './BeadLinkerKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_ALPHA = 1, S_BETA = 2, S_BRANCH = 3, S_FIBRE = 4;

// the chain card, the bridge card, and the box the rings are laid out in
const CHAIN_CARD = { x: 228, y: 58, w: 436, h: 330 };
const CHAIN_BOX = { x: 252, y: 100, w: 388, h: 228 };
const BRIDGE_CARD = { x: 16, y: 58, w: 196, h: 196 };
const NUM_CARD = { x: 16, y: 266, w: 196, h: 122 };
const SHAPE_TITLE = {
  coil: 'alpha: a coil', flat: 'beta: lies flat',
  branches: 'alpha: branched', fibre: 'beta: flat, side by side',
};
const BENCH_Y = 440;
const FOOT_Y = 366;

export class BeadLinkerScenePolymer extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static CONTINUOUS = false;   // comes to rest: see busy()
  static ARIA_LABEL =
    'A bench where a hundred glucose rings are chained together. The alpha link leaves the bridging oxygen below ' +
    'every ring and the chain coils into a helix. The beta link turns every other ring over and the chain lies flat ' +
    'and straight, so flat chains side by side can bond into fibre. Alpha links with a branch every ten beads make a ' +
    'bushy tree.';

  static CONTROLS = [
    { type: 'select', id: 'link', label: 'Link:', options: [
      { value: 'alpha', label: 'alpha' }, { value: 'beta', label: 'beta' },
    ] },
    { type: 'select', id: 'branch', label: 'Branch:', options: [
      { value: '0', label: 'none' }, { value: '20', label: 'every 20' }, { value: '10', label: 'every 10' },
    ] },
    { type: 'select', id: 'side', label: 'Chains:', options: [
      { value: '1', label: 'one' }, { value: '4', label: 'four side by side' },
    ] },
    { type: 'button', id: 'chain', label: 'Chain a hundred' },
  ];

  constructor(container, config) {
    super(container, config);
    this._poly = new Polymer(CHAIN_BOX, { kind: 'alpha' });
    this._doneAge = -1;
    this._foundBush = false;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => drawBead(g, c, x, y, 13, { detail: false }), text: 'a hundred rings', sub: 'real ones are thousands' },
      { icon: (g, x, y) => {
        drawBead(g, c, x - 5, y, 12, { detail: true });
        g.strokeStyle = c.accent; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.arc(x + 9, y, 10, -2.5, 1.1); g.stroke();
        g.beginPath();
        g.moveTo(x + 9 + Math.cos(1.1) * 10, y + Math.sin(1.1) * 10);
        g.lineTo(x + 9 + Math.cos(1.1) * 10 + 6, y + Math.sin(1.1) * 10 - 5);
        g.moveTo(x + 9 + Math.cos(1.1) * 10, y + Math.sin(1.1) * 10);
        g.lineTo(x + 9 + Math.cos(1.1) * 10 - 2, y + Math.sin(1.1) * 10 - 6);
        g.stroke();
      }, text: 'alpha and beta are real', sub: 'the same ring, two ways round' },
      { icon: (g, x, y) => {
        g.strokeStyle = c.accent; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath();
        for (let i = 0; i <= 24; i++) {
          const u = i / 24, px = x - 16 + u * 32, py = y + Math.sin(u * Math.PI * 3) * 7;
          if (i) g.lineTo(px, py); else g.moveTo(px, py);
        }
        g.stroke();
      }, text: 'the coil is drawn to fit', sub: 'a real helix is far longer' },
    ];
  }

  enter(stage) {
    const s = STAGES[stage] ?? STAGES[1];
    this._doneAge = -1;
    this._foundBush = false;
    this._poly.kind = s.link;
    this._poly.branchEvery = s.branch;
    this._poly.rows = s.rows;
    this._poly.rebuild();
    this._armed = false;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    // Once four chains are stacked, layoutFor takes the row path and ignores
    // both the link and the branch. Those two selects would then be live
    // controls that cannot change anything, which is worse than not offering
    // them: the bar would promise a shape the canvas never draws.
    if (this._poly.rows > 1) return id === 'link' || id === 'branch';
    return false;
  }
  // "Chain a hundred" stays live once it has run: pressing it again is the
  // replay, which is how the learner checks a shape twice.
  getControlValue(id) {
    if (id === 'link') return this._poly.kind;
    if (id === 'branch') return String(this._poly.branchEvery);
    if (id === 'side') return String(this._poly.rows);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'link') this._chain({ kind: value });
    else if (id === 'branch') this._chain({ branchEvery: +value });
    else if (id === 'side') this._chain({ rows: +value });
    else if (id === 'chain') this._chain({});
    this.requestUiUpdate?.();
  }

  /** Change the recipe and start a fresh hundred. */
  _chain(patch) {
    if (patch.kind) this._poly.kind = patch.kind;
    if (patch.branchEvery != null) this._poly.branchEvery = patch.branchEvery;
    if (patch.rows != null) this._poly.rows = patch.rows;
    this._poly.rebuild();
    this._armed = true;
    this._doneAge = -1;
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._poly.built > 0) return;
    if (p.x < CHAIN_CARD.x || p.x > CHAIN_CARD.x + CHAIN_CARD.w) return;
    if (p.y < CHAIN_CARD.y || p.y > CHAIN_CARD.y + CHAIN_CARD.h) return;
    this._chain({});
  }

  update(d) {
    if (!this._armed) return;
    const before = this._poly.built;
    this._poly.step(d);
    if (before < N_BEADS && this._poly.built >= N_BEADS) {
      this._doneAge = 0;
      this.celebrate(CHAIN_BOX.x + CHAIN_BOX.w / 2, CHAIN_BOX.y + 40, 24);
    }
    if (this._doneAge >= 0) this._doneAge += d;
    // finding the bushy chain is the discovery on the branches beat
    if (this._armed && this.stage === S_BRANCH && !this._foundBush && this._poly.branchEvery === 10 && this._poly.built >= 60) {
      this._foundBush = true;
      this.celebrate(CHAIN_BOX.x + CHAIN_BOX.w / 2, CHAIN_BOX.y + 60, 26);
    }
  }

  busy() {
    return this._armed && this._poly.busy;
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, BENCH_Y);
    pill(ctx, c, 'one bead, 100 links', 24, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    this._bridgeCard(ctx, c, t);
    this._chainCard(ctx, c, t);
    this._foot(ctx, c, t);
  }

  /** The close-up that answers "which way does the bridge point?". */
  _bridgeCard(ctx, c, t) {
    const k = this._poly.kind;
    drawCard(ctx, c, BRIDGE_CARD.x, BRIDGE_CARD.y, BRIDGE_CARD.w, BRIDGE_CARD.h);
    const cx = BRIDGE_CARD.x + BRIDGE_CARD.w / 2;
    pill(ctx, c, 'the bridge', cx, 82, { bg: c.labelMuted, size: 14 });
    drawCloseUp(ctx, c, k, cx, 142, { n: 3, r: 25, face: true });
    pill(ctx, c, k, cx, 200, { bg: c.accent, size: 15 });
    pill(ctx, c, k === 'alpha' ? 'bridge: down' : 'bridge: up, down', cx, 230, { bg: c.s5, size: 14 });
  }

  _chainCard(ctx, c, t) {
    const { x, y, w } = CHAIN_CARD;
    drawCard(ctx, c, x, y, w, CHAIN_CARD.h);
    pill(ctx, c, SHAPE_TITLE[this._poly.shape], x + 18, 80, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._doneAge >= 0) {
      const p = popAt(this._doneAge, 0);
      if (p) pill(ctx, c, '100 beads', x + w - 18, 80, { bg: c.good, size: 14, align: 'right', ...p });
    }
    if (this._poly.built <= 0) this._ghost(ctx, c);
    else this._poly.draw(ctx, c, t);
  }

  /** The shape that is about to be made, drawn faint until the learner starts. */
  _ghost(ctx, c) {
    const beads = this._poly.target;
    if (!beads || !beads.length) return;
    const step = Math.max(1, Math.floor(beads.length / 90));
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < beads.length; i += step) {
      const b = beads[i];
      if (i === 0) ctx.moveTo(b.x, b.y); else ctx.lineTo(b.x, b.y);
    }
    ctx.strokeStyle = alpha(c.labelMuted, 0.5);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < beads.length; i += step * 4) {
      const b = beads[i];
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.labelMuted, 0.35);
      ctx.fill();
    }
    ctx.restore();
  }

  _numCard(ctx, c) {
    const { x, w } = NUM_CARD;
    drawCard(ctx, c, x, NUM_CARD.y, w, NUM_CARD.h);
    const cx = x + w / 2;
    const bonds = this._poly.hbonds;
    pill(ctx, c, 'your numbers', cx, 288, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, `shape: ${SHAPE_NAME[this._poly.shape]}`, cx, 318, { bg: c.accent, size: 14 });
    // a count of the bonds this scene draws, one mark every five residues, and
    // not a count of real interchain hydrogen bonds: labelled so it reads as a
    // property of the drawing
    pill(ctx, c, bonds ? `bonds drawn: ${bonds}` : 'bonds drawn: 0', cx, 348, { bg: bonds ? c.good : c.labelMuted, size: 14 });
    buildDots(ctx, c, x + 32, 374, this._poly.built / N_BEADS, this._poly.built >= N_BEADS ? c.good : c.warning);
  }

  _foot(ctx, c, t) {
    this._numCard(ctx, c);
    if (this.stage === S_LENS) return;
    const cx = W / 2;
    if (this._poly.built <= 0) {
      pill(ctx, c, (STAGES[this.stage] ?? STAGES[1]).hint, cx, FOOT_Y, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
      return;
    }
    if (this._doneAge < 0) return;
    // the verdict follows the chain the learner actually made, not the beat
    const p = this._poly.shape;
    const text = p === 'fibre' ? `bonds drawn: ${this._poly.hbonds}`
      : p === 'branches' ? `branches: ${this._poly.branchEvery === 10 ? 10 : 5}`
      : p === 'flat' ? 'lies flat' : 'coils up';
    const q = popAt(this._doneAge, 0.1);
    if (q) pill(ctx, c, text, cx, FOOT_Y, { bg: c.good, size: 15, ...q });
  }
}
