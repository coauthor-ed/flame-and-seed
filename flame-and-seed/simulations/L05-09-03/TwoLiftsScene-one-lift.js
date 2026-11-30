/**
 * TwoLiftsScene-one-lift - blk-l05-09-03-s05 (what-if). Kabir's leaf has only the
 * first tower. One photon lifts the electron to the top of it, the electron falls
 * and pumps ions, and then it stops at +0.4 V, 0.7 V below the carrier at -0.3 V, with
 * no oxygen, because a single weaker tower's hole (+0.5 V, like a sulphur bacterium's)
 * pulls less hard than water (+0.8 V) and cannot tear it. Turn
 * the dial to our two-tower leaf and both appear.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - one tower, tower 2 an outline, the prediction the learner has to commit
 *              to first; the dial stays hidden until they have.
 *   1 run   - the dial. One tower: the dam fills, the carrier does not, no oxygen.
 *              Two towers: the carrier fills and the oxygen comes off.
 *   2 nails - the result stays on screen and the two lifts are named.
 *
 * Canvas: a tower that is there and one that is not, an electron that stops short,
 * and oxygen that does or does not rise; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, leader, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAY, POOL, CARRIER, RUNG, DEAD, SHORT_V, VOLTS,
  TwoLiftRig, drawLeaf, drawStrip, voltsText, voltTags,
} from './TwoLiftsKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const ROWS = [
  { key: 'dam', label: 'dam', off: 'fills', on: 'fills', bad: false },
  { key: 'carrier', label: 'carrier', off: 'empty', on: 'full', bad: true },
  { key: 'o2', label: 'oxygen', off: 'none', on: 'free', bad: true },
  { key: 'stops', label: 'stops', off: voltsText(VOLTS.dead), on: voltsText(VOLTS.nadp), bad: false },
];

export class TwoLiftsSceneOneLift extends StoryScene {
  static CONTINUOUS = false;      // every run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's leaf with only one, weaker tower built, higher on the page meaning higher energy. One red photon lifts " +
    'an electron from plus 0.5 to minus 0.8 volts, it falls down the chain and pumps three ions into the disc, and ' +
    'then it stops at plus 0.4 volts, 0.7 volts below the carrier at minus 0.3, so the carrier stays empty. Its hole, ' +
    'at plus 0.5 volts, pulls less hard than water at plus 0.8, so it cannot tear water and no oxygen is set free. ' +
    'In our leaf, with the second tower built and a first tower at plus 1.1 volts, the electron reaches the carrier ' +
    'and the oxygen comes off.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Second tower: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Second tower: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._rig = new TwoLiftRig({ two: false });
    this._dialled = false;
    this._done = -1;
  }

  enter(stage) {
    this.mode = 'off';
    this._rig = new TwoLiftRig({ two: false });
    this._dialled = false;
    this._done = -1;
    if (stage === S_NAILS) { this._dialled = true; this._turn('on'); }
  }

  /** Switch world and run it: the second tower appears or goes, and the run plays. */
  _turn(which) {
    const two = which === 'on';
    this._rig = new TwoLiftRig({ two });
    this._done = -1;
    this._rig.fire(two ? 'twice' : 'one');
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }        // turning the dial again replays the run

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._turn(id);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP || !this._guard('on')) return;
    this.mode = this.mode === 'on' ? 'off' : 'on';
    this._dialled = true;
    this._turn(this.mode);
  }

  update(d) {
    const ev = this._rig.step(d);
    if (ev === 'arrive' && this._rig.two && this._done < 0) {
      this._done = this.age;
      this.celebrate(RUNG.t2.x, RUNG.t2.y - 44, 22);
    }
    if (ev === 'stuck' && this._done < 0) this._done = this.age;
  }

  busy() { return this._rig.busy; }

  // -- draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rig;
    const st = this.stage;
    drawLeaf(ctx, c, r, t, { focus: null });
    if (st === S_SETUP) drawKabir(ctx, c, 290, 292, 0.54, 'think', t);
    this._short(ctx, c, t);
    this._volts(ctx, c, t);
    this._cards(ctx, c);
    this._strip(ctx, c);
    this._chips(ctx, c, t);
  }

  /** The gap the one-tower run cannot cross, once it has actually stopped there. */
  _short(ctx, c, t) {
    if (this.stage === S_SETUP || !this._rig.stopped || this._rig.two) return;
    const a = popAt(this.age - this._done, 0.1);
    pill(ctx, c, `${SHORT_V.toFixed(1)} V below the carrier`, DEAD.x, DEAD.y - 76, { bg: c.bad, size: 14, ...a });
    leader(ctx, DEAD.x, DEAD.y - 62, DEAD.x, DEAD.y - 18, c.bad, 0.9);
    pill(ctx, c, 'the hole cannot pull water', 200, RUNG.t1.y, { bg: c.bad, size: 14, align: 'left', ...popAt(this.age - this._done, 0.5) });
  }

  /** The rungs carry their volts; in a one-tower leaf tower 2's two rungs are not drawn. */
  _volts(ctx, c, t) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    for (const [text, x, y, align] of voltTags(this._rig.two)) {
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
    }
    const tag = (text, cx, cy, at, col, side) => {
      const box = pill(ctx, c, text, cx, cy, { bg: col, size: 14, align: side });
      const from = side === 'left' ? box.x0 : side === 'right' ? box.x0 + box.w : box.x0 + box.w / 2;
      leader(ctx, from, cy, at.x, at.y, c.labelMuted, 0.85);
    };
    tag('water +0.8 V', 24, 298, { x: POOL.x - 20, y: POOL.y - 16 }, c.water, 'left');
  }

  /**
   * The two worlds, side by side as two chained rows of chips inside the disc: what
   * a leaf with one tower does, and what a leaf with two towers does. The values that
   * have not happened yet are grey, so the dial's result lands in the same place.
   */
  _cards(ctx, c) {
    if (this.stage === S_SETUP) return;
    const r = this._rig;
    const nails = this.stage === S_NAILS;
    // each value is only claimed once it has actually happened in this world
    const known = (item, off) => {
      if (off) return r.two ? false : r.stopped;
      if (!r.two) return false;
      if (item.key === 'o2') return r.o2 > 0;
      if (item.key === 'dam') return r.ions > 0;
      return r.carriers > 0;
    };
    const rows = nails
      ? [{ y: 362, name: 'two towers', off: false, on: !r.two }]
      : [
        { y: 362, name: 'one tower', off: true, on: r.two },
        { y: 396, name: 'two towers', off: false, on: !r.two },
      ];
    for (const row of rows) {
      let x = 38;
      x += pill(ctx, c, row.name, x, row.y, {
        bg: row.on ? c.good : c.s2, size: 14, align: 'left',
      }).w + 8;
      for (const item of ROWS) {
        const has = known(item, row.off);
        const col = !has ? c.labelMuted : row.off ? (item.bad ? c.bad : c.warning) : c.good;
        const text = has ? `${item.label}: ${row.off ? item.off : item.on}` : `${item.label}: ?`;
        x += pill(ctx, c, text, x, row.y, { bg: col, size: 14, align: 'left' }).w + 8;
      }
    }
  }

  _strip(ctx, c) {
    const r = this._rig;
    const flying = r.busy && r.at !== 'dead';
    drawStrip(ctx, c, [
      { label: 'the electron', value: flying ? 'falling' : voltsText(r.hold), col: flying ? c.warning : c.s1 },
      { label: 'ions pumped', value: r.ions, col: r.ions ? c.s7 : c.label },
      { label: 'carriers', value: r.carriers, col: r.carriers ? c.good : c.label },
      { label: 'the hole', value: r.hole ? (r.two ? 'open' : 'too weak') : 'filled', col: r.hole ? c.bad : c.good },
      { label: 'oxygen', value: r.o2, col: r.o2 ? c.s6 : c.label },
    ]);
  }

  _chips(ctx, c, t) {
    const r = this._rig;
    const st = this.stage;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const world = r.two ? 'ours: two towers' : 'Kabir: one tower';
    pill(ctx, c, world, 664, LAY.chipY, { bg: r.two ? c.good : c.s2, size: 15, align: 'right' });
    if (st === S_SETUP) {
      pill(ctx, c, 'predict: can it reach the carrier?', 300, LAY.chipY, { bg: c.accent, size: 15, scale: pulse });
      return;
    }
    if (st === S_NAILS) {
      const a = popAt(this.age - this._done, 0.2);
      const b = popAt(this.age - this._done, 1.0);
      if (a) pill(ctx, c, 'one lift: a heater', 258, 396, { bg: c.warning, size: 15, ...a });
      if (b) pill(ctx, c, 'two lifts: a factory', 442, 396, { bg: c.good, size: 15, ...b });
      pill(ctx, c, 'water is the tightest hold', 300, LAY.chipY, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (!this._dialled) pill(ctx, c, 'turn the dial', 300, LAY.chipY, { bg: c.accent, size: 15, scale: pulse });
    else if (r.busy) pill(ctx, c, r.ph === 'fall' ? 'falling, pumping ions' : r.ph === 'dead' ? 'and it stops' : 'the photon lands', 300, LAY.chipY, { bg: c.warning, size: 15 });
    else if (r.stopped && !r.two) pill(ctx, c, `${SHORT_V.toFixed(1)} V too low: the carrier stays empty`, 300, LAY.chipY, { bg: c.bad, size: 15, ...popAt(this.age - this._done, 0.1) });
    else if (!r.busy && r.two && r.carriers > 0) pill(ctx, c, 'high enough: the carrier fills', 300, LAY.chipY, { bg: c.good, size: 15, ...popAt(this.age - this._done, 0.1) });
  }

  _text(ctx, c, text, x, y, col, size, align, display) {
    ctx.fillStyle = col;
    ctx.font = font(c, 800, size, display);
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }
}
