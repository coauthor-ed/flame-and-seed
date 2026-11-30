/**
 * BalloonBuilderScene (preset: lone-pair) - blk-l02-02-03-s02 (observe). Build
 * ammonia, then water, on two stands; switch the hidden groups on and count them,
 * then release the clouds and measure the angle between the hydrogens.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens     - the Lens card: balloons are a picture, clouds are a probability.
 *   1 Ammonia  - three shared groups tied to the post, one group still hidden.
 *                Switch the hidden groups on and the count goes from 3 to 4.
 *   2 Water    - oxygen with two hydrogens: two shared, the rest hidden. Same
 *                count, four again.
 *   3 Measure  - both stands, both released: ammonia reads 106.7, water 104.5.
 *                The record card fills in as each one settles.
 *
 * Canvas: clouds spreading off a post into a measured angle is continuous
 * motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawCard, leader } from '../shared/StoryKit.js';
import {
  Cloud, MOLES, MOLE_OPTS, OUTER, drawBench, drawMolecule, drawAngleCard, drawMark,
} from './BalloonKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_AMMONIA = 1, S_WATER = 2, S_MEASURE = 3;

const CY = 236;
/** One big stand while there is one molecule; two smaller ones to compare them. */
const LAYOUT = {
  one: { xs: [205], R: 76, tip: 16, core: 22 },
  two: { xs: [122, 310], R: 60, tip: 15, core: 21 },
};
const CARD = { x: 404, y: 70, w: 260, h: 200 };
const REC = { x: 404, y: 286, w: 260, h: 118 };
/** What each beat builds, left stand first. */
function planFor(stage, pick) {
  if (stage === S_AMMONIA) return ['ammonia'];
  if (stage === S_WATER) return ['water'];
  return [pick, pick === 'water' ? 'ammonia' : 'water'];
}
/** The stands each beat uses: two side by side only when there are two molecules. */
function layoutFor(stage) { return stage === S_MEASURE ? LAYOUT.two : LAYOUT.one; }

export class BalloonBuilderSceneLonePair extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A cloud builder on two stands. Ammonia is nitrogen with three hydrogens tied to the post; switching the hidden ' +
    'groups on reveals a fourth group that belongs to nitrogen alone, a lone pair, so the count goes from three to ' +
    'four. Water is oxygen with two hydrogens and two lone pairs. Release the clouds and they spread as far apart ' +
    'as they can: ammonia settles at 106.7 degrees between its hydrogens and water at 104.5, both bent, while ' +
    'methane, with no lone pairs at all, stays at the full 109.5.';

  static CONTROLS = [
    { type: 'select', id: 'mol', label: 'On the left stand:', options: MOLE_OPTS },
    { type: 'select', id: 'hidden', label: 'Hidden groups:', options: [{ value: 'no', label: 'hidden' }, { value: 'yes', label: 'shown' }] },
    { type: 'button', id: 'release', label: 'Release the clouds' },
    { type: 'button', id: 'spin', label: 'Spin' },
  ];

  constructor(container, config) {
    super(container, config);
    this._shown = false;
    this._pick = 'ammonia';
    this._clouds = [null, null];
    this._read = {};
    this._both = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.ellipse(x, y, 15, 10, 0, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); }, text: 'shared pair: a balloon', sub: 'an atom rides at the tip' },
      { icon: (g, x, y) => { g.beginPath(); g.ellipse(x, y, 19, 12, 0, 0, Math.PI * 2); g.fillStyle = c.s5; g.fill(); }, text: 'lone pair: fatter, no atom' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fillStyle = c.accent; g.fill(); g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fillStyle = c.bgDeep; g.fill(); }, text: 'spreading: 1.5 s, time-lapsed', sub: 'the reading is the real 3D angle' },
    ];
  }

  enter(stage) {
    if (stage <= S_AMMONIA) this._shown = false;
    if (stage === S_MEASURE) this._shown = true;
    this._read = {};
    this._both = -1;
    this._build();
  }

  _build() {
    this._clouds = planFor(this.stage, this._pick).map((key) => new Cloud(key));
  }

  _moving() { return this._clouds.some((m) => m && !m.done); }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'mol' || id === 'release' || id === 'spin') return this.stage !== S_MEASURE;
    return false;
  }

  isControlDisabled() { return this._moving(); }

  getControlValue(id) {
    if (id === 'mol') return this._pick;
    if (id === 'hidden') return this._shown ? 'yes' : 'no';
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'mol' && MOLES[value]) { this._pick = value; this._build(); }
    else if (id === 'hidden') this._shown = value === 'yes';
    else if (id === 'release') this._clouds.forEach((m) => m && m.release());
    else if (id === 'spin') this._clouds.forEach((m) => m && m.spin());
    if (id === 'mol' || id === 'release') { this._read = {}; this._both = -1; }
    this.requestUiUpdate?.();
  }

  /** Tapping a stand releases its clouds, on the beat where releasing is the job. */
  pointerDown(p) {
    if (this.stage !== S_MEASURE || p.x > 380 || p.y > 330) return;
    const m = this._clouds[p.x < 216 ? 0 : 1];
    if (m) m.release();
  }

  update(d) {
    // A rebuilt cloud starts already at its tied rest, so it stops moving inside
    // the very first frame. StoryScene's busy->idle latch only fires when a tick
    // saw the scene busy, and no tick here does, so without this the bar keeps
    // "Release the clouds" and "Spin" greyed out after the learner picks a
    // molecule from the dropdown, and the measure beat cannot be measured.
    // The clouds are advanced on this beat's own age, not the scene clock: a run
    // launched on one beat must settle the same way whether the learner walked
    // here or the lesson resumed straight onto this beat.
    const wasMoving = this._moving();
    for (const m of this._clouds) {
      if (!m) continue;
      m.advance(d, this.age);
      if (m.angle > 0 && this._read[m.key] == null) {
        this._read[m.key] = m.angle;
        if (this.stage === S_MEASURE && this._read.ammonia != null && this._read.water != null) {
          this._both = this.age;
          this.celebrate(205, 200, 30);
        }
        this.requestUiUpdate?.();
      }
    }
    if (wasMoving && !this._moving()) this.requestUiUpdate?.();
  }

  busy() { return this._moving(); }

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const lay = layoutFor(this.stage);
    this._clouds.forEach((m, i) => {
      const pop = popAt(this.age, i === 0 ? 0.15 : 0.35);
      drawMolecule(ctx, c, m, lay.xs[i], CY, t, {
        R: lay.R, tip: lay.tip, core: lay.core, stand: true, showHidden: this._shown,
        arc: this.stage === S_MEASURE && m.angle > 0 ? c.accent : null,
        arcText: m.angle > 0 ? `${m.angle.toFixed(1)}\u00b0` : null,
        arcPop: m.settledAt,
      });
      if (pop) pill(ctx, c, `${MOLES[m.key].name} \u00b7 ${MOLES[m.key].formula}`, lay.xs[i], 56, { bg: c.labelMuted, size: 15, ...pop });
    });
    if (this.stage === S_LENS) return;
    this._readout(ctx, c);
    this._record(ctx, c);
    this._chips(ctx, c, t);
  }

  _readout(ctx, c) {
    if (this.stage === S_MEASURE) {
      const both = this._both >= 0;
      drawAngleCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, {
        title: 'H-X-H angle',
        tag: both ? 'both measured' : null,
        tagBg: c.good,
        value: this._read[this._pick] != null ? this._read[this._pick].toFixed(1) : null,
        popAt: both ? 0 : -1,
        waiting: 'not measured yet',
        note: both ? `${MOLES[this._pick].name} on the left stand` : 'release the clouds to read it',
        chips: [
          { text: `NH3 ${this._read.ammonia ? this._read.ammonia.toFixed(1) : '--'}`, bg: this._read.ammonia ? c.s2 : c.labelMuted },
          { text: `H2O ${this._read.water ? this._read.water.toFixed(1) : '--'}`, bg: this._read.water ? c.s1 : c.labelMuted },
        ],
      });
      return;
    }
    const key = this.stage === S_AMMONIA ? 'ammonia' : 'water';
    const d = MOLES[key];
    const m = this._clouds[0] || this._clouds[1];
    const shown = this._shown && m;
    drawAngleCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, {
      title: `${d.name} ${d.formula}`,
      tag: shown ? '4 groups' : '3 shown',
      tagBg: shown ? c.s5 : c.labelMuted,
      value: shown ? '4' : '3',
      valueCol: shown ? c.s5 : c.label,
      note: `${OUTER[d.central]} outer electrons`,
      chips: [
        { text: `${m ? m.sharedCount : 3} shared`, bg: c.s2 },
        { text: shown ? `${m.loneCount} lone` : 'one hidden', bg: shown ? c.s5 : c.labelMuted },
      ],
    });
  }

  /** The record: one line per molecule, ticked as it settles. */
  _record(ctx, c) {
    drawCard(ctx, c, REC.x, REC.y, REC.w, REC.h);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText('your readings', REC.x + 16, REC.y + 24);
    [['ammonia', 'NH3'], ['water', 'H2O']].forEach(([k, f], i) => {
      const ry = REC.y + 58 + i * 32;
      const got = this._read[k];
      ctx.textAlign = 'left';
      ctx.fillStyle = got ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.fillText(`${k} ${f}`, REC.x + 16, ry);
      if (got != null) {
        ctx.textAlign = 'right';
        ctx.fillStyle = c.good;
        ctx.fillText(`${got.toFixed(1)}\u00b0`, REC.x + REC.w - 46, ry);
        drawMark(ctx, c, REC.x + REC.w - 26, ry, 9, true);
      } else {
        ctx.textAlign = 'right';
        ctx.fillStyle = c.labelMuted;
        ctx.fillText('not yet', REC.x + REC.w - 16, ry);
      }
    });
  }

  /** The hint chip, the lone-pair callout, and the one celebratory takeaway. */
  _chips(ctx, c, t) {
    const stage = this.stage;
    if (stage === S_AMMONIA || stage === S_WATER) {
      if (!this._shown) {
        pill(ctx, c, 'switch the hidden groups on', 205, 452, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      const lay = layoutFor(stage);
      const x = lay.xs[0];
      const lp = this._clouds[0] ? this._clouds[0].loneAt(x, CY, lay.R) : null;
      if (lp) {
        // The chip sits in the clear corner and points at the balloon, so it never
        // covers the thing it names.
        pill(ctx, c, 'lone pair', 86, 158, { bg: c.s5, size: 14 });
        leader(ctx, 130, 158, lp.x, lp.y, c.s5, 0.85);
      }
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, '4 groups, 3 with atoms', 205, 452, { bg: c.labelMuted, size: 15, ...q });
      if (stage === S_WATER) {
        const q2 = popAt(this.age, 1.1);
        if (q2) pill(ctx, c, '2 of them share with hydrogen', 205, 492, { bg: c.s5, size: 15, ...q2 });
      }
      return;
    }
    const measured = this._read.ammonia != null && this._read.water != null;
    if (!measured) {
      pill(ctx, c, 'release the clouds on both stands', 205, 452, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const q = popAt(this._both, 0);
    if (q) pill(ctx, c, 'bent, not straight', 205, 452, { bg: c.good, size: 16, ...q });
    const q2 = popAt(this._both, 0.6);
    if (q2) pill(ctx, c, 'four groups each', 205, 492, { bg: c.labelMuted, size: 15, ...q2 });
  }
}
