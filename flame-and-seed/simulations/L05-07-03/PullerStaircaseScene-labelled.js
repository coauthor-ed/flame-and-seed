/**
 * PullerStaircaseScene-labelled - blk-l05-07-03-s03 (explain). The line of
 * pullers named part by part, and the one run that ties them together: NADH
 * hands over at the weak end, the pair slides down six small falls to oxygen,
 * three of the blocks push hydrogen ions across the wall on the way, oxygen
 * takes the pair and makes water - and what is left over is a heap of ions on
 * one side of a wall, with no coins yet.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Line   - the four pullers in a line, weakest at the left, oxygen at the
 *              right, and the volts of every hand-off on the risers.
 *   1 Machine- the Tug-of-War as a machine: the pair slides down, one small
 *              win at a time. "Run it again" replays the walk.
 *   2 Push   - three of the blocks throw hydrogen ions across the wall, from
 *              the matrix into the gap, ten of them for one NADH.
 *   3 Water  - oxygen takes the pair at the strong end, two ions join it, and
 *              one water is made.
 *   4 Whole  - the whole line at rest, with the two things to keep.
 *   5 Pile   - the ions heaped in the gap, the water's two taken out of it, and
 *              the coins that have not been made yet.
 *
 * Canvas: the same drawn bench as the observe scene, because the thing being
 * explained is a moving pair of electrons on a staircase, not a table. Every
 * beat has a live control that replays the run, so none of them is a still.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, drawWall, mix } from '../shared/StoryKit.js';
import {
  L, G, BLOCKS, BLOCK_BY_ID, ORDER_RIGHT, Run, blockPlaces, drawWall as drawMembrane,
  drawBlock, drawLadder, drawMobile, drawOxygenAt, drawWater, drawIons, drawRec,
  drawBucket, drawElectron, rungY, fmtVolts, IONS_NADH, O2_X, O2_V, NADH_V,
} from './PullerKit.js';

const S_LINE = 0, S_MACHINE = 1, S_PUSH = 2, S_WATER = 3, S_WHOLE = 4, S_PILE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LINE, dwellMs: null }],
  [{ idx: S_MACHINE, dwellMs: null }],
  [{ idx: S_PUSH, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_WHOLE, dwellMs: null }],
  [{ idx: S_PILE, dwellMs: null }],
];
const V_KEY = { b1: 's5', b2: 's2', b3: 's3', b4: 's8' };
// The pair from NADH lands on three of the four blocks and passes the fourth
// without stopping, so the three on its path are named for their place on that
// path - the first, the second, the third - and not for their place in the line.
const ON_PATH = { b1: 'the first', b3: 'the second', b4: 'the third' };
const OFF_PATH = 'not on this path: the other carrier joins here';
const WHOLE = [
  ['a staircase', 's3'],
  ['three pullers pump ions', 's1'],
  ['oxygen at the end', 's6'],
];
// how far each beat lets the run get before the learner takes over
const PLAY = { [S_MACHINE]: 1, [S_PUSH]: 2, [S_WATER]: 3, [S_WHOLE]: 99, [S_PILE]: 99 };

export class PullerStaircaseSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // the run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The electron transport chain as a line of pullers: four protein blocks in the wall of a mitochondrion, each ' +
    'pulling on electrons harder than the one before, from minus 0.22 volts at the weak end to 0.50 at the strong ' +
    'one, with oxygen beyond that at 0.82. A pair of electrons from NADH slides down it in six small falls totalling ' +
    '1.14 volts, landing on three of the four blocks, which are named the first, the second and the third. The fourth ' +
    'block is not on that path: it is the one the pair passes without landing on, and the one the other kind of full ' +
    'carrier joins the line at. Those three blocks push hydrogen ions across the wall as the pair passes, ten ions ' +
    'for one NADH. At the bottom oxygen takes the pair, two ions join it, and one water is made.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new Run({ world: 'real', carrier: 'nadh', order: ORDER_RIGHT });
    this._done = -1;
  }

  enter(stage) {
    this._run = new Run({ world: 'real', carrier: 'nadh', order: ORDER_RIGHT });
    this._done = -1;
    const want = PLAY[stage];
    if (!want) return;
    this._run.start();
    // let the run get to the part this beat is about, then leave it playing
    for (let i = 0; i < 400 && this._run.ph !== 'done' && this._run.leg < want; i++) this._run.step(0.05);
  }

  isControlHidden(id) { return id !== 'again' || this.stage < S_MACHINE; }
  isControlDisabled(id) { return id === 'again' && this._run.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._run = new Run({ world: 'real', carrier: 'nadh', order: ORDER_RIGHT }); this._run.start(); this._done = -1; }
    this.requestUiUpdate?.();
  }

  update(d) {
    const ev = this._run.step(d);
    if (ev === 'water') { this._done = 0; this.celebrate(O2_X - 60, rungY(O2_V) - 40, 26); this.requestUiUpdate?.(); }
    if (this._done >= 0 && this._done < 1) this._done += d;
  }

  busy() { return this._run.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const run = this._run;
    const st = this.stage;
    drawMembrane(ctx, c, t, {
      seats: blockPlaces({ order: ORDER_RIGHT }).map((b) => b.x),
      matrix: true, gap: st >= S_PUSH,
    });
    drawLadder(ctx, c, { stations: run.stations, col: c.s3 });
    for (let i = 1; i < run.stations.length; i++) {
      const a = run.stations[i - 1], b = run.stations[i];
      pill(ctx, c, fmtVolts(b.v - a.v) + ' V', (a.x + b.x) / 2 + (i === 1 ? 20 : 0), rungY(b.v) + 26, {
        bg: b.v <= a.v ? c.bad : c.warning, size: 14,
      });
    }
    for (const b of blockPlaces({ order: ORDER_RIGHT })) {
      const spec = BLOCK_BY_ID[b.id];
      const hot = run.landed && run.landed.id === b.id && run.ph !== 'done';
      drawBlock(ctx, c, b.x, L.blockY, {
        key: V_KEY[b.id], face: spec.face, measured: true, volts: spec.v,
        pumps: st >= S_PUSH ? spec.pumps : 0, pumped: hot && spec.pumps > 0, t,
      });
    }
    drawMobile(ctx, c, L.shutX, L.blockY, 'shut', t, { n: run.leg >= 2 ? 2 : 0 });
    drawMobile(ctx, c, L.smallX, L.blockY, 'small', t, { n: run.leg >= 4 ? 2 : 0 });
    drawOxygenAt(ctx, c, O2_X, rungY(O2_V), t);
    drawBucket(ctx, c, 44, rungY(NADH_V) + 42, 0.78, t, {
      n: run.ph === 'idle' ? 2 : 0, label: false, charge: false, mood: 'happy', bob: run.ph === 'idle',
    });
    pill(ctx, c, 'NADH', 44, rungY(NADH_V) + 96, { bg: c.s4, size: 15 });
    if (run.ph !== 'idle') {
      const p = run.pos();
      for (let i = 0; i < 2; i++) drawElectron(ctx, c, p.x + (i === 0 ? -9 : 9), p.y - 20, 9, t);
    }
    if (run.water) drawWater(ctx, c, O2_X - 44, rungY(O2_V) + 2, 1.15 * (popAt(this._done, 0)?.scale ?? 1), t);
    if (st >= S_PUSH) drawIons(ctx, c, run, t, true);
    this._names(ctx, c, t);
    this._rec(ctx, c);
    this._chips(ctx, c, t);
  }

  /** What each part of the line is, one beat at a time. */
  _names(ctx, c, t) {
    const st = this.stage;
    const places = blockPlaces({ order: ORDER_RIGHT });
    places.forEach((b, i) => {
      const spec = BLOCK_BY_ID[b.id];
      if (st >= S_PUSH) {
        pill(ctx, c, spec.pumps ? `${spec.pumps} ions` : 'no ions', b.x, L.blockY + 44, {
          bg: spec.pumps ? c.s1 : mix(c.bgSurface, c.label, 0.45), size: 14,
        });
        return;
      }
      if (st > S_LINE && !ON_PATH[b.id]) return;   // the note below names it instead
      pill(ctx, c, st === S_LINE ? `puller ${i + 1}` : ON_PATH[b.id], b.x, L.blockY + 44, {
        bg: c[V_KEY[b.id]], size: 14, ...popAt(this.age, 0.2 + i * 0.15),
      });
    });
    if (st > S_LINE && st < S_PUSH) this._offPath(ctx, c);
    pill(ctx, c, 'the shuttle', L.shutX, L.blockY + 72, { bg: c.s6, size: 14, ...popAt(this.age, 0.8) });
    pill(ctx, c, 'a small carrier', L.smallX, L.blockY + 72, { bg: c.glass, size: 14, ...popAt(this.age, 1) });
  }

  /**
   * The fourth block, named for what it is not. It has to go below the wall:
   * the block row is full, and the only clear band is the gap between the
   * heaped ions (which start at L.pileX0) and the record strip. A leader ties
   * the note to its block.
   */
  _offPath(ctx, c) {
    const b = blockPlaces({ order: ORDER_RIGHT }).find((p) => !ON_PATH[p.id]);
    if (!b) return;
    const p = popAt(this.age, 0.5);
    const r = pill(ctx, c, OFF_PATH, L.pileX0 - 20, 430, {
      bg: mix(c.bgSurface, c.label, 0.45), size: 14, align: 'right', ...(p || {}),
    });
    leader(ctx, b.x, r.y0, b.x, L.blockY + 40, c.labelMuted, p ? p.alpha : 1);
  }

  _rec(ctx, c) {
    const run = this._run;
    const hop = run.lastHop;
    drawRec(ctx, c, [
      { label: 'hops made', value: run.hops.length, col: c.label },
      { label: 'the last hop', value: hop ? `${fmtVolts(hop.dv)} V` : G.minus + G.minus, col: c.label },
      { label: 'volts used', value: `${fmtVolts(run.used)} V`, col: run.used > 0 ? c.good : c.label },
      { label: 'ions across', value: run.crossed, col: run.crossed ? c.s1 : c.label },
      { label: 'water made', value: run.water, col: run.water ? c.water : c.label },
    ]);
  }

  _chips(ctx, c, t) {
    const st = this.stage;
    const run = this._run;
    const q = popAt(this.age, 0.3);
    if (st === S_LINE) {
      pill(ctx, c, 'weakest puller at the left', W / 2, L.hintY, { bg: c.accent, size: 15, ...q });
      return;
    }
    if (st === S_WHOLE) {                      // the two things to keep, as a board of chips
      let px = 40;
      for (const [text, key] of WHOLE) {
        const r = pill(ctx, c, text, px, 252, { bg: c[key], size: 15, align: 'left', ...popAt(this.age, 0.2 + px / 900) });
        px = r.x0 + r.w + 12;
      }
      return;
    }
    if (st === S_PILE) {
      pill(ctx, c, 'ions heaped on one side', 280, L.hintY, { bg: c.s1, size: 15, ...q });
      pill(ctx, c, 'no coins yet', 480, L.hintY, { bg: c.warning, size: 15, ...popAt(this.age, 0.6) });
      return;
    }
    const text = st === S_MACHINE ? 'one small win at a time'
      : st === S_PUSH ? (run.crossed >= IONS_NADH ? 'ten ions across the wall' : 'ions cross the wall')
        : 'oxygen takes them, water appears';
    pill(ctx, c, text, W / 2, L.hintY, { bg: c.warning, size: 15, display: true, scale: 1 + 0.03 * Math.sin(t * 4) });
  }
}
