/**
 * MitoTourScene - blk-l05-07-01-s02 (observe). Build the mitochondrion the way
 * Ajji does: the outer wall as a closed bubble, the inner wall as a second
 * bubble inside it, fold the inner wall again and again, then walk one
 * pyruvate in and watch what it becomes.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the Lens card; the empty cell behind it.
 *   1 Spaces  - build the outer wall, then the inner one; count the spaces.
 *   2 Folds   - fold the inner wall again and again; read its surface each time.
 *   3 Feed    - bring one pyruvate in and watch it work: 3 carbons, 1 out as
 *               gas, 2 left, 1 bucket filled.
 *
 * Canvas: a wall drawing itself, folds opening and a molecule walking through
 * two walls is continuous motion; the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, leader } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  MitoRig, drawStrip, drawGhost, MITO, MAX_FOLDS, AREA, wallPoint, innerPoint, START, CARBON_R,
  BUCKET_XY, GAS_XY,
} from './MitoKit.js';

const S_LENS = 0, S_SPACES = 1, S_FOLDS = 2, S_FEED = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SPACES, dwellMs: null }],
  [{ idx: S_FOLDS, dwellMs: null }],
  [{ idx: S_FEED, dwellMs: null }],
];

export class MitoTourScene extends StoryScene {
  static CONTINUOUS = false;      // every move is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Build a mitochondrion in cross-section. The outer wall is one closed bubble and the inner wall a second one ' +
    'inside it, which makes three spaces. Folding the inner wall three times makes its surface about five times that ' +
    'of a smooth wall. One pyruvate then walks in through the leaky outer wall and a carrier in the inner wall, meets ' +
    'a large enzyme, loses one carbon as gas, fills one bucket with two electrons, and leaves two carbons on a handle.';

  static CONTROLS = [
    { type: 'button', id: 'outer', label: 'Build the outer wall' },
    { type: 'button', id: 'inner', label: 'Build the inner wall' },
    { type: 'button', id: 'fold', label: 'Fold the inner wall' },
    { type: 'button', id: 'feed', label: 'Bring one pyruvate in' },
  ];

  constructor(container, config) {
    super(container, config);
    this._mito = new MitoRig();
    this._made = -1;      // when the third space appeared
    this._maxfold = false;
    this._last = 0;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => { g.beginPath(); g.ellipse(x, y, 17, 11, 0, 0, Math.PI * 2); g.fillStyle = c.s7; g.fill(); },
        text: '10,000 times life size', sub: 'in cross-section, one half',
      },
      {
        icon: (g, x, y) => {
          g.lineWidth = 3;
          g.strokeStyle = c.s7;
          g.beginPath(); g.moveTo(x - 17, y - 5); g.lineTo(x + 17, y - 5); g.stroke();
          g.strokeStyle = c.s4;
          g.beginPath(); g.moveTo(x - 10, y + 6); g.lineTo(x + 10, y + 6); g.stroke();
        },
        text: 'two bilayers, two lines', sub: 'a real one folds many more times',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.s5; g.fill();
          g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fillStyle = c.bgSurface; g.fill();
        },
        text: 'the enzyme is one wheel', sub: 'really a huge complex of parts',
      },
      {
        icon: (g, x, y) => {
          g.lineWidth = 3;
          g.strokeStyle = c.s4;
          for (let i = -1; i <= 1; i++) {
            g.beginPath();
            g.moveTo(x - 16, y + i * 7);
            g.quadraticCurveTo(x, y + i * 7 - 7, x + 16, y + i * 7);
            g.stroke();
          }
        },
        text: 'the surface it reads is a count', sub: 'of these folds, not of a real one',
      },
    ];
  }

  enter(stage) {
    const m = new MitoRig();
    m.outer = stage >= S_FOLDS;
    m.inner = stage >= S_FOLDS;
    m.outerA = m.outer ? 1 : 0;
    m.innerA = m.inner ? 1 : 0;
    if (stage === S_FEED) m.foldTo(MAX_FOLDS);
    this._mito = m;
    this._made = -1;
    this._maxfold = false;
    this._last = 0;
  }

  // -- controls -------------------------------------------------------------

  isControlHidden(id) {
    const m = this._mito;
    if (id === 'outer') return this.stage !== S_SPACES || m.outer;
    if (id === 'inner') return this.stage !== S_SPACES || !m.outer || m.inner;
    if (id === 'fold') return this.stage !== S_FOLDS || m.fold >= MAX_FOLDS;
    if (id === 'feed') return this.stage !== S_FEED;
    return true;
  }
  isControlDisabled(id) { return id === 'feed' && this._mito.run.busy; }
  getControlValue(id) { return id === 'fold' ? String(this._mito.fold) : undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'outer' || id === 'inner') this._mito.build(id);
    else if (id === 'fold') this._mito.foldTo(this._mito.fold + 1);
    else if (id === 'feed') { this._mito.feed(); this._last = 0; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const inMito = ((p.x - MITO.x) / (MITO.rx + 14)) ** 2 + ((p.y - MITO.y) / (MITO.ry + 14)) ** 2 < 1;
    if (this.stage === S_SPACES && inMito) {
      this._mito.build(this._mito.outer && !this._mito.inner ? 'inner' : 'outer');
    } else if (this.stage === S_FOLDS && inMito) {
      this._mito.foldTo(this._mito.fold + 1);
    } else if (this.stage === S_FEED && this._guard('feed')) {
      this._mito.feed();
      this._last = 0;
    }
  }

  update(d) {
    const ev = this._mito.step(d);
    const m = this._mito;
    if (m.inner && this._made < 0) {
      this._made = 0;
      this.celebrate(MITO.x, MITO.y, 26);
    }
    if (m.fold === MAX_FOLDS && !this._maxfold) {
      this._maxfold = true;
      this.celebrate(MITO.x, MITO.y + 40, 24);
    }
    if (ev === 'done') { this._last = this.age; this.celebrate(MITO.x, MITO.y - 40, 26); }
  }

  busy() { return this._mito.busy; }

  // -- draw -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const m = this._mito;
    const st = this.stage;
    m.draw(ctx, c, t, {
      room: 'the cell',
      wheel: st === S_FEED,
      carrier: st === S_FEED,
      bucket: st === S_FEED,
      wait: st === S_FEED,
    });
    if (st === S_LENS) return;

    // the walls, named where the learner can see them
    if (st === S_SPACES) {
      drawGhost(ctx, c, m.inner ? null : m.outer ? 'inner' : 'outer', t);
      drawKabir(ctx, c, 92, 404, 0.84, m.outer ? 'proud' : null, t);
      if (m.outer) this._tag(ctx, c, 'outer wall', 98, 188, wallPoint(-2.44, MITO.rx, MITO.ry, 1), c.s7, 'left');
      if (m.inner) this._tag(ctx, c, 'inner wall', 584, 188, innerPoint(-0.68, m.fa), c.s4, 'right');
    } else if (st === S_FOLDS) {
      this._tag(ctx, c, 'outer wall', 98, 188, wallPoint(-2.44, MITO.rx, MITO.ry, 1), c.s7, 'left');
      this._tag(ctx, c, 'inner wall', 584, 188, innerPoint(-0.68, m.fa), c.s4, 'right');
    } else {
      const r = m.run;
      if (r.ph === 'idle') {
        pill(ctx, c, 'pyruvate', 78, 190, { bg: c.s2, size: 14 });
        leader(ctx, 78, 176, START.x + CARBON_R * 2.3, START.y, c.s2, 0.9);
      }
      if (r.split >= 1) {
        const b = pill(ctx, c, 'a carbon out as gas', 240, 94, { bg: c.warning, size: 14 });
        leader(ctx, b.x0 - 2, 104, GAS_XY.x + 6, GAS_XY.y, c.labelMuted, 0.85);
      }
      if (r.fill >= 1) {
        const b = pill(ctx, c, 'a bucket filled', 656, 306, { bg: c.s3, size: 14, align: 'right' });
        leader(ctx, b.x0 - 2, 306, BUCKET_XY.x + 20, BUCKET_XY.y, c.labelMuted, 0.85);
      }
    }
    this._strip(ctx, c);
    this._chips(ctx, c, t);
  }

  /** A chip in the margin, with a dashed leader to the wall it names. */
  _tag(ctx, c, text, cx, cy, at, col, side) {
    const box = pill(ctx, c, text, cx, cy, { bg: col, size: 14 });
    const from = side === 'left' ? box.x0 : box.x0 + box.w;
    leader(ctx, from, cy, at.x, at.y, c.labelMuted, 0.85);
  }

  _strip(ctx, c) {
    const m = this._mito;
    if (this.stage === S_SPACES) {
      drawStrip(ctx, c, [
        { label: 'walls built', value: `${(m.outer ? 1 : 0) + (m.inner ? 1 : 0)} of 2` },
        { label: 'spaces made', value: m.spaces, col: m.spaces === 3 ? c.good : c.label },
      ]);
    } else if (this.stage === S_FOLDS) {
      drawStrip(ctx, c, [
        { label: 'folds in the inner wall', value: m.fold },
        { label: 'inner wall surface', value: `${AREA[m.fold].toFixed(1)}x`, col: m.fold === MAX_FOLDS ? c.good : c.label },
        { label: 'a smooth wall', value: '1.0x' },
      ]);
    } else {
      const n = m.tally;
      drawStrip(ctx, c, [
        { label: 'carbons in', value: '3' },
        // nothing has been counted until a pyruvate has actually been fed: the
        // strip must not claim three carbons are on the handle while the gas
        // column beside it still reads zero
        { label: 'carbons out', value: n.gas ? '2' : n.pyr ? '3' : '\u2014', col: n.gas ? c.warning : c.label },
        { label: 'gas out', value: n.gas },
        { label: 'buckets filled', value: n.bucket },
      ]);
    }
  }

  _chips(ctx, c, t) {
    const m = this._mito;
    const st = this.stage;
    const q = popAt(this.age, 0.25);
    if (st === S_SPACES) {
      const text = !m.outer ? 'build the outer wall' : !m.inner ? 'now the inner wall' : 'three spaces';
      pill(ctx, c, text, 340, 62, {
        bg: m.inner ? c.good : c.accent, size: 15, ...(m.inner ? q : {}),
        scale: m.inner ? undefined : 1 + 0.05 * Math.sin(t * 5),
      });
    } else if (st === S_FOLDS) {
      const done = m.fold >= MAX_FOLDS;
      pill(ctx, c, done ? 'a real one folds more' : 'fold it again', 340, 62, {
        bg: done ? c.good : c.accent, size: 15, ...(done ? q : {}),
        scale: done ? undefined : 1 + 0.05 * Math.sin(t * 5),
      });
    } else {
      if (m.run.ph === 'idle') {
        pill(ctx, c, 'bring one pyruvate in', 340, 62, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (m.run.ph === 'cross') {
        pill(ctx, c, m.inner ? 'the outer wall is leaky' : 'in it comes', W / 2, 62, { bg: c.accent, size: 15 });
      } else if (m.run.ph === 'gate') {
        pill(ctx, c, 'the carrier opens', W / 2, 62, { bg: c.accent, size: 15 });
      } else if (m.run.ph === 'work') {
        pill(ctx, c, 'one carbon comes off', W / 2, 62, { bg: c.warning, size: 15 });
      } else if (m.run.ph === 'fill') {
        pill(ctx, c, 'a pair of electrons', W / 2, 62, { bg: c.warning, size: 15 });
      } else if (m.run.ph === 'done') {
        pill(ctx, c, '2 left on the handle', W / 2, 62, { bg: c.good, size: 15, ...popAt(this.age - this._last, 0.1) });
      }
    }
    pill(ctx, c, 'cross-section', 656, 62, { bg: c.labelMuted, size: 14, align: 'right' });
  }
}
