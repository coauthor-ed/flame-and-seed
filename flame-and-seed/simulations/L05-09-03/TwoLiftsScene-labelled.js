/**
 * TwoLiftsScene-labelled - blk-l05-09-03-s03 (explain). The same leaf section as
 * the tour, with the part each paragraph names brought forward and running: the two
 * towers full of chlorophylls funnelling light into one special pair, the first lift
 * and the staircase that pumps ions, the second lift onto the carrier, the hole and
 * the water torn open to fill it, and the count of what one full set of steps does.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Towers - the two towers, the membrane and the carrier, all named; the slider
 *               fills a dish with chlorophylls and they all funnel to one pair.
 *   1 First  - the first lift, then the three steps down to tower 2, ions pumped.
 *   2 Second - the second lift, higher, and where the electron lands.
 *   3 Hole   - the hole in tower 1, the water torn open, oxygen set free.
 *   4 Steps  - two whole cycles and the count of what they did: the light reactions.
 *   5 Take   - the two lifts, the hole filled from water, the oxygen set free.
 *
 * Canvas: the same apparatus as the tour, with the runs playing; labels are chips
 * only, and each beat's paragraph gets the chip for the part it names.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, leader, font } from '../shared/StoryKit.js';
import {
  LAY, T1X, T2X, POOL, CARRIER, RUNG,
  TwoLiftRig, drawLeaf, drawStrip, discLevel, voltsText, voltTags,
} from './TwoLiftsKit.js';

const S_TOWERS = 0, S_FIRST = 1, S_SECOND = 2, S_HOLE = 3, S_STEPS = 4, S_TAKE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_TOWERS, dwellMs: null }],
  [{ idx: S_FIRST, dwellMs: null }],
  [{ idx: S_SECOND, dwellMs: null }],
  [{ idx: S_HOLE, dwellMs: null }],
  [{ idx: S_STEPS, dwellMs: null }],
  [{ idx: S_TAKE, dwellMs: null }],
];

const STEPS = [
  ['photons in', 's2'], ['lifted twice', 's1'], ['water split', 's7'],
  ['NADPH filled', 's3'], ['dam filled', 's5'],
];
const TAKE = [
  ['two lifts', 's1'], ['the hole from water', 's7'], ['oxygen free', 's6'],
];

export class TwoLiftsSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // every run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The light reactions, one step at a time, on the thylakoid membrane. Two chlorophyll towers stand in it, each ' +
    'holding hundreds of chlorophylls that funnel light to one special pair at the centre. A red photon lifts an ' +
    'electron off the first pair from plus 1.1 to minus 0.8 volts (higher on the page is higher energy); it falls ' +
    'down three pullers to the second tower at plus 0.4 and pumps three ions into the disc. A second photon lifts it ' +
    'from plus 0.4 to minus 1.3, and it falls onto the carrier at minus 0.3 volts and fills it. That leaves a hole ' +
    'in the first tower, at plus 1.1 volts the strongest puller in the leaf, stronger than water at plus 0.8, which tears an electron out of water: two hydrogen ions join the disc, and every second water split sets ' +
    'one oxygen molecule free.';

  static CONTROLS = [
    { type: 'slider', id: 'chloro', label: 'Chlorophylls in a tower:', min: 4, max: 48, step: 4, value: 12, suffix: '' },
    { type: 'button', id: 'run', label: 'Run the light reactions' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new TwoLiftRig();
    this._chloro = 12;
    this._done = -1;
  }

  enter(stage) {
    const r = new TwoLiftRig();
    if (stage === S_SECOND) r.primed('first');
    if (stage === S_HOLE) r.fire('twice');
    else if (stage >= S_STEPS) r.fire('full');
    else if (stage === S_FIRST) r.fire('one');
    this._rig = r;
    this._done = -1;
  }

  isControlHidden(id) {
    if (id === 'chloro') return this.stage !== S_TOWERS;
    if (id === 'run') return this.stage < S_FIRST;
    return true;
  }
  isControlDisabled(id) { return id === 'run' && this._rig.busy; }
  getControlValue(id) { return id === 'chloro' ? this._chloro : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'chloro') this._chloro = Number(value);
    else if (id === 'run') {
      const r = new TwoLiftRig();
      r.fire(this.stage === S_HOLE ? 'twice' : 'full');
      this._rig = r;
      this._done = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const ev = this._rig.step(d);
    if (ev === 'arrive' && this.stage === S_FIRST && this._done < 0) {
      this._done = this.age;
      this.celebrate(RUNG.t2.x, RUNG.t2.y - 40, 16);
    }
    if (ev === 'full' && this._done < 0) {
      this._done = this.age;
      this.celebrate(CARRIER.x, CARRIER.y - 40, this.stage >= S_STEPS ? 30 : 20);
    }
    if (ev === 'water' && this._rig.o2 > 0 && this._done < 0) {
      this._done = this.age;
      this.celebrate(POOL.x + 6, POOL.y - 90, 20);
    }
  }

  busy() { return this._rig.busy; }

  // -- draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rig;
    const st = this.stage;
    const focus = st === S_TOWERS ? 'towers' : st === S_FIRST ? 'chain'
      : st === S_SECOND ? 'carrier' : st === S_HOLE ? 'water' : null;
    drawLeaf(ctx, c, r, t, { focus, chloro: this._chloro });
    this._labels(ctx, c, t);
    if (st === S_STEPS || st === S_TAKE) this._board(ctx, c, st === S_TAKE ? TAKE : STEPS);
    this._strip(ctx, c);
    this._chips(ctx, c, t);
  }

  /** A chip with a dashed leader to the thing it names, at a spot nothing else uses. */
  _tag(ctx, c, text, cx, cy, at, col, side, pop) {
    const box = pill(ctx, c, text, cx, cy, { bg: col, size: 14, align: side, ...(pop || {}) });
    if (!at) return;
    const from = side === 'left' ? box.x0 : side === 'right' ? box.x0 + box.w : box.x0 + box.w / 2;
    leader(ctx, from, cy, at.x, at.y, c.labelMuted, 0.85);
  }

  _volts(ctx, c, text, x, y, align) {
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.fillText(text, x, y);
  }

  _labels(ctx, c, t) {
    const r = this._rig;
    const st = this.stage;
    for (const [text, x, y, align] of voltTags(true)) this._volts(ctx, c, text, x, y, align);
    this._tag(ctx, c, 'water +0.8 V', 24, 298, { x: POOL.x - 20, y: POOL.y - 16 }, c.water, 'left');
    if (r.ions > 0) {
      if (st < S_STEPS) {
        const ly = discLevel(r.ions);
        this._tag(ctx, c, 'the dam', 656, 384, { x: 606, y: ly - 2 }, c.s7, 'right');
      }
    } else this._tag(ctx, c, 'the disc', 656, 364, null, c.labelMuted, 'right');

    if (st === S_TOWERS) {
      this._tag(ctx, c, 'tower 1', 24, 170, { x: T1X - 26, y: RUNG.t1.y - 30 }, c.mold, 'left');
      this._tag(ctx, c, 'tower 2', 466, 250, { x: T2X + 31, y: RUNG.t2.y + 36 }, c.mold, 'left');
      this._tag(ctx, c, 'the membrane', 230, 324, { x: 196, y: 324 }, c.s3, 'left');
      this._tag(ctx, c, 'the carrier', 656, 190, { x: CARRIER.x + 14, y: CARRIER.y + 18 }, c.glass, 'right');
      this._tag(ctx, c, `${this._chloro} chlorophylls`, 200, RUNG.t1.y - 30, { x: T1X + 30, y: RUNG.t1.y - 30 }, c.mold, 'left');
      const q = popAt(this.age, 0.3);
      if (q) this._tag(ctx, c, '1 special pair', 200, RUNG.t1.y + 10, { x: T1X + 18, y: RUNG.t1.y + 4 }, c.warning, 'left', q);
    } else if (st === S_FIRST) {
      this._tag(ctx, c, 'the pullers', 250, 80, { x: 238, y: 113 }, c.s5, 'left');
      // above the dam chip, which sits on the same right-hand rail a beat later
      this._tag(ctx, c, 'ions into the disc', 656, 330, { x: 620, y: 350 }, c.s7, 'right');
    } else if (st === S_SECOND) {
      this._tag(ctx, c, 'the carrier', 656, 190, { x: CARRIER.x + 14, y: CARRIER.y + 18 }, c.glass, 'right');
      if (r.fill > 0.5) this._tag(ctx, c, 'NADPH full', 656, 384, null, c.s3, 'right');
    } else if (st === S_HOLE) {
      this._tag(ctx, c, 'the hole', 200, RUNG.t1.y, { x: T1X + 14, y: RUNG.t1.y }, c.bad, 'left');
      if (r.o2 > 0) this._tag(ctx, c, '2 water \u2192 1 O2', 140, 366, { x: POOL.x + 30, y: POOL.y - 4 }, c.s6, 'left');
      else this._tag(ctx, c, 'oxygen off the water?', 140, 366, { x: POOL.x + 30, y: POOL.y - 4 }, c.labelMuted, 'left');
    }
  }

  /** The steps, or the things to keep: a chained row of chips inside the disc. */
  _board(ctx, c, rows) {
    ctx.font = font(c, 800, 15);
    const widths = rows.map(([text]) => ctx.measureText(text).width + 24);
    const total = widths.reduce((a, b) => a + b, 0) + (rows.length - 1) * 8;
    let x = (W - total) / 2;
    rows.forEach(([text, key], i) => {
      const q = popAt(this.age, 0.2 + i * 0.22);
      const box = pill(ctx, c, text, x, 406, { bg: c[key], size: 15, align: 'left', ...(q || {}) });
      x += box.w + 8;
    });
  }

  /** The read-outs, one set per paragraph. */
  _strip(ctx, c) {
    const r = this._rig;
    const st = this.stage;
    const flying = r.busy && r.at !== 'nacp';
    const hole = { label: 'the hole', value: r.hole ? 'open' : 'filled', col: r.hole ? c.bad : c.good };
    if (st === S_TOWERS) {
      drawStrip(ctx, c, [
        { label: 'in a tower', value: this._chloro, col: c.mold },
        { label: 'funnelled to', value: '1 pair', col: c.warning },
        { label: 'towers', value: 2, col: c.mold },
        { label: 'the membrane', value: 'flat' },
      ]);
    } else if (st === S_STEPS || st === S_TAKE) {
      drawStrip(ctx, c, [
        { label: 'photons in', value: r.photons, col: c.flame },
        { label: 'lifts', value: r.lifts, col: c.s1 },
        { label: 'carriers', value: r.carriers, bar: r.carriers, col: r.carriers ? c.good : c.label },
        { label: 'water split', value: r.splits, col: c.water },
        { label: 'ions pumped', value: r.ions, col: c.s7 },
      ]);
    } else {
      drawStrip(ctx, c, [
        { label: 'the electron', value: flying ? 'flying' : voltsText(r.hold), col: flying ? c.warning : c.s1 },
        { label: 'ions pumped', value: r.ions, col: r.ions ? c.s7 : c.label },
        { label: 'carriers', value: r.carriers, col: c.s3 },
        hole,
        { label: 'oxygen', value: r.o2, col: r.o2 ? c.s6 : c.label },
      ]);
    }
  }

  _chips(ctx, c, t) {
    const r = this._rig;
    const st = this.stage;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this._done >= 0 && !r.busy) {
      const text = st === S_FIRST ? 'on the second tower'
        : st === S_SECOND ? 'on the carrier'
          : st === S_HOLE ? (r.o2 ? 'oxygen set free' : 'the hole is filled')
            : st >= S_STEPS ? 'the light reactions' : 'one special pair';
      pill(ctx, c, text, W / 2, LAY.chipY, {
        bg: c.good, size: 15, ...popAt(this.age - this._done, 0.1),
      });
    } else if (r.busy) {
      pill(ctx, c, r.ph === 'water' ? 'water torn open'
        : r.ph === 'fall' || r.ph === 'fall2' ? 'falling, pumping ions'
          : r.ph === 'fill' ? 'onto the carrier'
            : r.ph === 'dead' ? 'it stops here'
              : r.ph === 'photon' || r.ph === 'photon2' ? 'the photon lands' : 'up one rung',
      W / 2, LAY.chipY, { bg: c.warning, size: 15 });
    } else {
      const text = st === S_TOWERS ? 'fill a tower with chlorophylls'
        : st === S_HOLE ? 'run it and watch the oxygen'
          : 'run the light reactions';
      pill(ctx, c, text, W / 2, LAY.chipY, { bg: c.accent, size: 15, scale: pulse });
    }
    pill(ctx, c, 'in a leaf', 656, LAY.chipY, { bg: c.labelMuted, size: 14, align: 'right' });
  }
}
