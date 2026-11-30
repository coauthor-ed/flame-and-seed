/**
 * MitoTourScene-labelled - blk-l05-07-01-s03 (explain). The three spaces the
 * two walls make, the folds that give the inner wall its surface, and the one
 * pyruvate that walks in and comes out as acetyl-CoA: a carbon out as gas, a
 * bucket filled, two carbons left on a handle. Then the count of carbons.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Spaces  - the three spaces named: outside, the gap, the matrix.
 *   1 Folds   - the machinery of the next two lessons sits in the folded
 *               inner wall; the slider folds it and the surface is read.
 *   2 Step    - pyruvate in, carbon out, bucket filled, acetyl-CoA.
 *   3 Whole   - the things to keep, as a board of chips.
 *   4 Carbons - three in, one out as gas, two on the handle.
 *
 * Canvas: the same apparatus as the tour, with a molecule working in it; the
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, leader, darken } from '../shared/StoryKit.js';
import {
  MitoRig, drawStrip, MITO, MAX_FOLDS, AREA, innerPoint, gapAt, START, CARBON_R, BUCKET_XY, GAS_XY,
} from './MitoKit.js';

const S_SPACES = 0, S_FOLDS = 1, S_STEP = 2, S_WHOLE = 3, S_CARBONS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_SPACES, dwellMs: null }],
  [{ idx: S_FOLDS, dwellMs: null }],
  [{ idx: S_STEP, dwellMs: null }],
  [{ idx: S_WHOLE, dwellMs: null }],
  [{ idx: S_CARBONS, dwellMs: null }],
];
const WHOLE = [
  ['two walls', 's7'], ['one folded inner wall', 's4'], ['the matrix inside', 's2'],
  ['pyruvate in', 's2'], ['a carbon out as gas', 's2'], ['a bucket filled', 's3'],
  ['acetyl-CoA out', 's6'],
];
const CARBON_R2 = 11;

export class MitoTourSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // the fold and the run are bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The two walls of a mitochondrion make three spaces: outside, a thin gap between the walls, and the matrix, ' +
    'where most of the burning happens. The inner wall is folded into shelves, and folding it gives about five ' +
    'times the surface for the machinery that sits in it. A pyruvate crosses the leaky outer wall and a carrier in ' +
    'the inner wall, meets a large enzyme, loses one carbon as carbon dioxide, fills an NAD+ with two electrons, ' +
    'and the two carbons left are attached to coenzyme A, making acetyl-CoA.';

  static CONTROLS = [
    { type: 'slider', id: 'fold', label: 'Folds in the inner wall:', min: 0, max: MAX_FOLDS, step: 1, value: MAX_FOLDS, suffix: '' },
    { type: 'button', id: 'run', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._mito = this._fresh(0);
    this._done = 0;
  }

  _fresh(folds) {
    const m = new MitoRig();
    m.outer = true;
    m.inner = true;
    m.outerA = 1;
    m.innerA = 1;
    m.foldTo(folds);
    return m;
  }

  enter(stage) {
    this._mito = this._fresh(stage === S_SPACES ? 0 : MAX_FOLDS);
    this._done = 0;
  }

  isControlHidden(id) {
    if (id === 'fold') return this.stage < S_FOLDS || this.stage > S_STEP;
    if (id === 'run') return this.stage < S_STEP;   // also live on the last beat, to fill the ledger
    return true;
  }
  isControlDisabled(id) { return id === 'run' && this._mito.run.busy; }
  getControlValue(id) { return id === 'fold' ? this._mito.fold : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'fold') this._mito.foldTo(Number(value));
    else if (id === 'run') { this._mito.tally = { pyr: 0, gas: 0, bucket: 0 }; this._mito.feed(); }
    this.requestUiUpdate?.();
  }

  update(d) {
    const ev = this._mito.step(d);
    if (ev === 'done' && this._done === 0) {
      this._done = this.age;
      this.celebrate(MITO.x, MITO.y - 30, 26);
    }
  }

  busy() { return this._mito.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const m = this._mito;
    const st = this.stage;
    const work = st >= S_STEP && st <= S_CARBONS;
    m.draw(ctx, c, t, {
      room: 'the cytosol',
      glow: st === S_SPACES,
      wheel: work,
      carrier: work,
      bucket: work,
      machinery: st === S_FOLDS,
      wait: st === S_STEP,
      zoom: st === S_WHOLE ? 0.6 : st === S_CARBONS ? 0.76 : 1,
      at: st === S_WHOLE ? { x: 168, y: 262 } : st === S_CARBONS ? { x: 340, y: 234 } : null,
    });
    if (st === S_SPACES) this._spaces(ctx, c, t);
    if (st === S_FOLDS) this._folds(ctx, c);
    if (st === S_STEP) this._step(ctx, c, t);
    if (st === S_WHOLE) this._whole(ctx, c);
    if (st === S_CARBONS) this._carbons(ctx, c, t);
    this._strip(ctx, c);
    this._chips(ctx, c, t);
  }

  /** The read-outs: spaces, folds, then what the run has done. */
  _strip(ctx, c) {
    const m = this._mito;
    const n = m.tally;
    if (this.stage === S_SPACES) {
      drawStrip(ctx, c, [
        { label: 'bilayers', value: '2' },
        { label: 'spaces made', value: '3', col: c.good },
        { label: 'the gap', value: 'thin' },
      ]);
    } else if (this.stage === S_FOLDS) {
      drawStrip(ctx, c, [
        { label: 'folds in the inner wall', value: m.fold },
        { label: 'inner wall surface', value: `${AREA[m.fold].toFixed(1)}x`, col: m.fold ? c.good : c.label },
        { label: 'a smooth wall', value: '1.0x' },
      ]);
    } else if (this.stage === S_STEP) {
      drawStrip(ctx, c, [
        { label: 'carbons in', value: '3' },
        { label: 'carbon dioxide out', value: n.gas },
        { label: 'an NAD+ fills', value: n.bucket },
        { label: 'acetyl-CoA made', value: n.pyr },
      ]);
    }
  }

  /** The three spaces, each named by a chip with a leader into it. */
  _spaces(ctx, c, t) {
    const m = this._mito;
    const spots = [
      { text: 'outside', chip: [86, 178], side: 'left', at: { x: 100, y: 252 } },
      { text: 'the gap', chip: [590, 194], side: 'right', at: gapAt(-0.62, m.fa) },
      { text: 'the matrix', chip: [94, 306], side: 'left', at: innerPoint(Math.PI * 0.94, m.fa) },
    ];
    for (const s of spots) {
      const box = pill(ctx, c, s.text, s.chip[0], s.chip[1], { bg: c.s1, size: 14 });
      leader(ctx, s.side === 'left' ? box.x0 + box.w : box.x0, s.chip[1], s.at.x, s.at.y, c.labelMuted, 0.85);
    }
    pill(ctx, c, 'the burning', 340, 302, { bg: c.warning, size: 14, ...popAt(this.age, 0.9) });
  }

  _folds(ctx, c) {
    const m = this._mito;
    const at = innerPoint(0, m.fa);
    const box = pill(ctx, c, 'the machinery', 656, 348, { bg: c.s5, size: 14, align: 'right' });
    leader(ctx, box.x0, 348, at.x, at.y, c.labelMuted, 0.85);
  }

  _step(ctx, c) {
    const r = this._mito.run;
    if (r.ph === 'idle') {
      pill(ctx, c, 'pyruvate', 78, 190, { bg: c.s2, size: 14 });
      leader(ctx, 78, 176, START.x + CARBON_R * 2.3, START.y, c.s2, 0.9);
      return;
    }
    if (r.split >= 1) {
      const b = pill(ctx, c, 'carbon dioxide out', 252, 92, { bg: c.warning, size: 14 });
      leader(ctx, b.x0 - 2, 104, GAS_XY.x + 6, GAS_XY.y, c.labelMuted, 0.85);
    }
    if (r.fill >= 1) {
      const b = pill(ctx, c, 'an NAD+ fills', 656, 306, { bg: c.s3, size: 14, align: 'right' });
      leader(ctx, b.x0 - 2, 306, BUCKET_XY.x + 20, BUCKET_XY.y, c.labelMuted, 0.85);
    }
    if (r.swing >= 1) {
      pill(ctx, c, 'acetyl-CoA', 272, 228, { bg: c.s6, size: 14, ...popAt(this.age - this._done, 0.1) });
    }
  }

  /** What to keep, as a board of chips beside a small mitochondrion. */
  _whole(ctx, c) {
    let y = 122;
    for (const [text, col] of WHOLE) {
      pill(ctx, c, text, 316, y, { bg: c[col], size: 15, align: 'left', ...popAt(this.age, 0.15 + y / 260) });
      y += 44;
    }
  }

  /** Three carbons in, one out as gas, two on the handle. */
  _carbons(ctx, c) {
    const n = this._mito.tally;
    const cols = [
      { label: '3 in', x: 150, col: c.s2, dots: 3, gone: n.gas > 0 ? 1 : 0 },
      { label: n.gas ? '1 out as gas' : 'none out yet', x: 340, col: c.warning, dots: 1, gone: n.gas ? 0 : 1 },
      { label: '2 on the handle', x: 546, col: c.s6, dots: 2, gone: n.pyr ? 0 : 2 },
    ];
    for (const col of cols) {
      const gone = col.gone;
      // The whole column sits under its label whatever has left: only the fill
      // state changes as the run goes, never the place of the dots.
      const left = (col.dots - 1) / 2;
      for (let i = 0; i < col.dots; i++) this._dot(ctx, c, col.x + (i - left) * 30, 434, col.col, i < gone);
    }
    for (const col of cols) pill(ctx, c, col.label, col.x, 398, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, n.pyr ? '3 in, 1 out, 2 on the handle' : 'run one pyruvate to count', 340, 476, {
      bg: n.pyr ? c.good : c.accent, size: 16, display: true,
      scale: n.pyr ? 1 : 1 + 0.03 * Math.sin(this.clock * 5),
    });
  }

  _dot(ctx, c, x, y, col, hollow) {
    ctx.beginPath();
    ctx.arc(x, y + 2.5, CARBON_R2, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, CARBON_R2, 0, Math.PI * 2);
    ctx.fillStyle = hollow ? c.bgSurface : col;
    ctx.fill();
    if (hollow) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  _chips(ctx, c, t) {
    const st = this.stage;
    const m = this._mito;
    const q = popAt(this.age, 0.25);
    if (st === S_SPACES) pill(ctx, c, 'two walls, three spaces', 340, 62, { bg: c.accent, size: 15, ...q });
    else if (st === S_FOLDS) {
      pill(ctx, c, m.fold >= MAX_FOLDS ? 'fold it, and read the surface' : 'slide to fold it', 340, 62, {
        bg: m.fold >= MAX_FOLDS ? c.good : c.accent, size: 15,
        scale: m.fold >= MAX_FOLDS ? undefined : 1 + 0.05 * Math.sin(t * 5),
      });
    } else if (st === S_STEP) {
      const ph = m.run.ph;
      const text = ph === 'idle' ? 'bring one pyruvate in'
        : ph === 'cross' ? 'through the leaky outer wall'
          : ph === 'gate' ? 'the carrier opens'
            : ph === 'inside' ? 'inside, to the enzyme'
              : ph === 'work' ? 'one carbon comes off'
                : ph === 'out' ? 'and it leaves as gas'
                  : ph === 'fill' ? 'a pair of electrons'
                    : 'two carbons on a handle';
      const bg = ph === 'idle' ? c.accent : ph === 'done' ? c.good : c.warning;
      pill(ctx, c, text, W / 2, 62, { bg, size: 15, scale: ph === 'idle' ? 1 + 0.05 * Math.sin(t * 5) : 1 });
    } else if (st === S_CARBONS) {
      pill(ctx, c, "the peanut's carbon is leaving", W / 2, 62, { bg: c.warning, size: 15, ...q });
    }
    pill(ctx, c, 'cross-section', 656, 62, { bg: c.labelMuted, size: 14, align: 'right' });
  }
}
