/**
 * TwoLiftsScene - blk-l05-09-03-s02 (observe). Aim a red photon at the first
 * tower, watch the electron jump and fall down the short chain of pullers, aim a
 * second photon at the second tower, watch it land on the carrier, then read the
 * hole the first tower left and tear open a water molecule to fill it. Then win:
 * ten carriers, and never once a hole left open.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens    - the Lens card over the dimmed leaf section.
 *   1 First   - a photon at tower 1; the electron jumps one rung, falls the three
 *               steps to tower 2, and the ions pumped are read as it goes.
 *   2 Second  - a photon at tower 2; the electron jumps higher and lands on the
 *               carrier, which fills.
 *   3 The hole - the hole in tower 1, the water torn open to fill it, the oxygen
 *               that bubbles off.
 *   4 Win     - ten carriers, the hole never left open.
 *
 * Canvas: an electron hopping up rungs, ions pumping through the membrane, water
 * being torn and oxygen rising are all continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, leader, rr, font } from '../shared/StoryKit.js';
import {
  LAY, T1X, T2X, POOL, CARRIER, RUNG, WIN,
  TwoLiftRig, drawLeaf, drawStrip, discLevel, voltsText, voltTags,
} from './TwoLiftsKit.js';

const S_LENS = 0, S_FIRST = 1, S_SECOND = 2, S_HOLE = 3, S_WIN = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_FIRST, dwellMs: null }],
  [{ idx: S_SECOND, dwellMs: null }],
  [{ idx: S_HOLE, dwellMs: null }],
  [{ idx: S_WIN, dwellMs: null }],
];

const REFUSALS = {
  one: 'the hole is still open',
  two: 'nothing on tower 2 yet',
  water: 'no hole to fill yet',
};

function phaseChip(ph) {
  if (ph === 'photon' || ph === 'photon2') return 'the photon lands';
  if (ph === 'lift' || ph === 'lift2') return 'up one rung';
  if (ph === 'fall' || ph === 'fall2') return 'falling, pumping ions';
  if (ph === 'fill') return 'onto the carrier';
  if (ph === 'water') return 'water torn open';
  if (ph === 'dead') return 'it stops here';
  return 'working';
}

export class TwoLiftsScene extends StoryScene {
  static CONTINUOUS = false;      // every run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'The light reactions in a leaf, drawn on the thylakoid membrane, with higher on the page meaning a higher ' +
    'electron energy. A red photon aimed at the first tower lifts an electron from plus 1.1 to minus 0.8 volts; it ' +
    'then falls down three pullers to the second tower, at plus 0.4 volts, pumping ions into the disc as it goes. A ' +
    'second photon at the second tower lifts the same electron from plus 0.4 to minus 1.3 volts, and it falls onto ' +
    'the carrier at minus 0.3 volts and fills it. The hole left in the first tower, at plus 1.1 volts, pulls harder ' +
    'than water at plus 0.8: it tears an electron out of water, and every second water split sets one oxygen ' +
    'molecule free. Fill ten carriers without ever leaving the hole open.';

  static CONTROLS = [
    { type: 'button', id: 'one', label: 'Aim a red photon at tower 1' },
    { type: 'button', id: 'two', label: 'Aim a red photon at tower 2' },
    { type: 'button', id: 'water', label: 'Tear open a water molecule' },
    { type: 'button', id: 'again', label: 'Start the ten again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new TwoLiftRig();
    this._refuse = -1;
    this._won = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 19, y - 11, 38, 22, 11);
          g.fillStyle = c.raised;
          g.fill();
          g.fillStyle = c.mold;
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.arc(x - 12 + i * 12, y - 5, 3.4, 0, Math.PI * 2);
            g.fill();
            g.beginPath();
            g.arc(x - 6 + i * 12, y + 5, 3.4, 0, Math.PI * 2);
            g.fill();
          }
        },
        text: 'membrane drawn flat', sub: 'really a closed disc',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x, y - 13);
          for (let i = 0; i < 4; i++) g.lineTo(x + (i % 2 ? 5 : -5), y - 13 + ((i + 1) / 4) * 16);
          g.strokeStyle = c.flame;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.stroke();
        },
        text: 'you aim every photon', sub: 'in life: random, billions a second',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 15, y + 10);
          g.lineTo(x - 15, y - 10);
          g.moveTo(x - 15, y + 10);
          g.lineTo(x + 15, y + 10);
          g.strokeStyle = c.s1;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.stroke();
          g.beginPath();
          g.arc(x - 15, y + 2, 4.5, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
        },
        text: 'heights in volts', sub: 'spaced to be read, not to scale',
      },
    ];
  }

  enter(stage) {
    const r = new TwoLiftRig();
    if (stage === S_SECOND) r.primed('first');
    if (stage === S_HOLE) r.primed('hole');
    this._rig = r;
    this._refuse = -1;
    this._won = -1;
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'one') return !(st === S_FIRST || st === S_WIN);
    if (id === 'two') return !(st === S_SECOND || st === S_WIN);
    if (id === 'water') return !(st === S_HOLE || st === S_WIN);
    if (id === 'again') return st !== S_WIN;
    return true;
  }
  isControlDisabled(id) { return id !== 'again' && this._rig.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._rig = new TwoLiftRig();
      this._refuse = -1;
      this._won = -1;
    } else if (!this._rig.fire(id)) {
      this._refuse = this.age;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._rig.busy) return;
    const near = (x, y, r) => (p.x - x) ** 2 + (p.y - y) ** 2 < r * r;
    if (near(T1X, RUNG.t1.y, 48)) this._aim('one');
    else if (near(T2X, RUNG.t2.y, 48)) this._aim('two');
    else if (near(POOL.x, POOL.y, 42)) this._aim('water');
  }

  _aim(which) {
    if (!this._rig.fire(which)) this._refuse = this.age;
    this.requestUiUpdate?.();
  }

  update(d) {
    this._rig.step(d);
    if (this._rig.carriers >= WIN && this._won < 0 && !this._rig.busy) {
      this._won = this.age;
      this.celebrate(CARRIER.x, CARRIER.y - 34, 34);
    }
  }

  busy() { return this._rig.busy; }

  // -- draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rig;
    const st = this.stage;
    const focus = st === S_FIRST ? 'chain' : st === S_SECOND ? 'carrier' : st === S_HOLE ? 'water' : null;
    drawLeaf(ctx, c, r, t, { focus });
    if (st === S_LENS) return;
    this._labels(ctx, c, t);
    this._strip(ctx, c);
    this._chips(ctx, c, t);
  }

  /**
   * The part the slide names, on a chip with a dashed leader to the thing, plus the
   * volts each rung sits at. The rungs are spaced to be read, which the Lens card
   * says out loud, so the numbers are the honest part here.
   */
  _labels(ctx, c, t) {
    const r = this._rig;
    const st = this.stage;
    const tag = (text, cx, cy, at, col, side) => {
      const box = pill(ctx, c, text, cx, cy, { bg: col, size: 14, align: side });
      if (!at) return;
      const from = side === 'left' ? box.x0 : side === 'right' ? box.x0 + box.w : box.x0 + box.w / 2;
      leader(ctx, from, cy, at.x, at.y, c.labelMuted, 0.85);
    };
    const volts = (text, x, y, align) => {
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14);
      ctx.fillText(text, x, y);
    };
    for (const [text, x, y, align] of voltTags(true)) volts(text, x, y, align);
    tag('water +0.8 V', 24, 298, { x: POOL.x - 20, y: POOL.y - 16 }, c.water, 'left');
    if (r.ions > 0) {
      const ly = discLevel(r.ions);
      tag('the dam', 656, Math.max(374, ly - 16), { x: 624, y: ly - 2 }, c.s7, 'right');
    } else tag('the disc', 656, 364, null, c.labelMuted, 'right');
    if (st === S_FIRST) {
      tag('tower 1', 24, 170, { x: T1X - 26, y: RUNG.t1.y - 30 }, c.mold, 'left');
      tag('the pullers', 250, 80, { x: 238, y: 113 }, c.s5, 'left');
    } else if (st === S_SECOND) {
      tag('tower 2', 466, 250, { x: T2X + 31, y: RUNG.t2.y + 36 }, c.mold, 'left');
      tag('the carrier', 656, 190, { x: CARRIER.x + 14, y: CARRIER.y + 18 }, c.glass, 'right');
    } else if (st === S_HOLE) {
      tag('the hole', 200, RUNG.t1.y, { x: T1X + 14, y: RUNG.t1.y }, c.bad, 'left');
      if (r.o2 > 0) tag('2 water \u2192 1 O2', 140, 366, { x: POOL.x + 30, y: POOL.y - 4 }, c.s6, 'left');
      else tag('oxygen off the water?', 140, 366, { x: POOL.x + 30, y: POOL.y - 4 }, c.labelMuted, 'left');
    } else {
      tag('the hole', 200, RUNG.t1.y, { x: T1X + 14, y: RUNG.t1.y }, r.hole ? c.bad : c.good, 'left');
    }
  }

  /** The five read-outs the slide asks for. */
  _strip(ctx, c) {
    const r = this._rig;
    const flying = r.busy && r.at !== 'nacp';
    drawStrip(ctx, c, [
      { label: 'the electron', value: flying ? 'flying' : voltsText(r.hold), col: flying ? c.warning : c.s1 },
      { label: 'ions pumped', value: r.ions, col: r.ions ? c.s7 : c.label },
      { label: 'carriers', value: r.carriers, bar: r.carriers, col: r.carriers >= WIN ? c.good : c.label },
      { label: 'the hole', value: r.hole ? 'open' : 'filled', col: r.hole ? c.bad : c.good },
      { label: 'oxygen', value: r.o2, col: r.o2 ? c.s6 : c.label },
    ]);
  }

  _chips(ctx, c, t) {
    const r = this._rig;
    const st = this.stage;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const a = this.age - this._refuse;
    if (this._won >= 0) {
      pill(ctx, c, 'ten carriers filled', W / 2, LAY.chipY, {
        bg: c.good, size: 16, display: true, ...popAt(this.age - this._won, 0),
      });
    } else if (this._refuse >= 0 && a < 2.2) {
      pill(ctx, c, REFUSALS[r.refused] || 'not yet', W / 2, LAY.chipY, {
        bg: c.bad, size: 15, ...popAt(a, 0), alpha: a > 1.8 ? Math.max(0, 1 - (a - 1.8) / 0.4) : 1,
      });
    } else if (r.busy) {
      pill(ctx, c, phaseChip(r.ph), W / 2, LAY.chipY, { bg: c.warning, size: 15 });
    } else {
      const next = st === S_FIRST ? 'aim a red photon at tower 1'
        : st === S_SECOND ? 'aim a red photon at tower 2'
          : st === S_HOLE ? 'tear open a water molecule'
            : (r.can('one') ? 'aim a red photon at tower 1'
              : r.can('two') ? 'aim a red photon at tower 2'
                : r.can('water') ? 'fill the hole from water' : 'aim a red photon at tower 1');
      pill(ctx, c, next, W / 2, LAY.chipY, { bg: c.accent, size: 15, scale: pulse });
    }
    pill(ctx, c, 'in a leaf', 656, LAY.chipY, { bg: c.labelMuted, size: 14, align: 'right' });
  }
}
