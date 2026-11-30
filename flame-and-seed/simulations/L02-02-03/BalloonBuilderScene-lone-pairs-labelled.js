/**
 * BalloonBuilderScene (preset: lone-pairs-labelled) - blk-l02-02-03-s03 (explain).
 * Replays the six paragraphs: nitrogen has four groups and one of them is a lone
 * pair; four groups make a tetrahedron with a pyramid of visible corners; oxygen
 * has two lone pairs and the same tetrahedron, seen as a bend; lone pairs are
 * fatter, so they squeeze the shared pairs from 109 down; count them or the shape
 * is wrong; methane, four shared and none lone, is the true 109.
 *
 * Beats (splitSteps() counts 6):
 *   0 Four groups - ammonia on the stand, the fourth group revealed and named.
 *   1 Tetrahedron - released; the dashed tetrahedron frame appears: pyramidal.
 *   2 Oxygen      - water, the same four groups, two of them lone: bent.
 *   3 Fatter      - the lone pairs swell and squeeze the shared pairs together.
 *   4 Count them  - the tally, and the rule it earns.
 *   5 Methane     - four shared, no lone pair, an exact 109.5 tetrahedron.
 *
 * Canvas: four clouds spreading into a tetrahedron and being squeezed by fatter
 * ones is continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, mix, drawCard, leader } from '../shared/StoryKit.js';
import {
  Cloud, MOLES, MOLE_OPTS, OUTER, TETRA_DEG, drawBench, drawMolecule, drawAngleCard,
} from './BalloonKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_FOUR = 0, S_TET = 1, S_OXY = 2, S_FAT = 3, S_COUNT = 4, S_METHANE = 5;

const CX = 205;
const CY = 250;
const R = 76;
const CARD = { x: 404, y: 70, w: 260, h: 200 };
const NOTE = { x: 404, y: 286, w: 260, h: 118 };
const CHIP_1 = 84;
const CHIP_2 = 116;
/** Which molecule each beat puts on the stand. */
const ON_STAGE = ['ammonia', 'ammonia', 'water', 'water', 'water', 'methane'];

export class BalloonBuilderSceneLonePairsLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Why lone pairs bend molecules. Ammonia has four groups of clouds around its nitrogen, three shared with ' +
    'hydrogens and one lone pair, and four groups push into a tetrahedron with only three visible corners, so the ' +
    'shape is pyramidal. Water has four groups too, two shared and two lone, seen as two corners: bent. The lone ' +
    'pairs are fatter and push harder, so they squeeze ammonia down to 106.7 degrees and water to 104.5 instead of ' +
    'the 109.5 a true tetrahedron gives. Count every group, shared or lone, or the shape comes out wrong. Methane, ' +
    'four shared pairs and no lone pair, stays at 109.5.';

  static CONTROLS = [
    { type: 'select', id: 'mol', label: 'On the stand:', options: MOLE_OPTS },
    { type: 'button', id: 'again', label: 'Push them apart again' },
    { type: 'button', id: 'spin', label: 'Spin' },
  ];

  constructor(container, config) {
    super(container, config);
    this._key = 'ammonia';
    this._cloud = new Cloud('ammonia');
    this._got = -1;
    this._won = -1;
  }

  enter(stage) {
    this._key = ON_STAGE[stage] ?? 'ammonia';
    this._cloud = new Cloud(this._key);
    this._got = -1;
    this._won = -1;
    if (stage >= S_TET) this._cloud.release();
  }

  isControlHidden() { return this.stage === S_FOUR; }

  isControlDisabled() { return !this._cloud.done; }

  getControlValue(id) { return id === 'mol' ? this._key : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'mol' && MOLES[value]) {
      this._key = value;
      this._cloud = new Cloud(value);
      this._got = -1;
      this._won = -1;
      this._cloud.release();
    } else if (id === 'again') {
      this._cloud.retie();
      this._got = -1;
      this._cloud.release();
    } else if (id === 'spin') this._cloud.spin();
    this.requestUiUpdate?.();
  }

  pointerDown() {
    if (!this._cloud.done) return;
    this._cloud.retie();
    this._cloud.release();
    this._got = -1;
  }

  update(d) {
    // this.age, not this.clock: a run launched on one beat must settle the same
    // way whether the learner walked here or the lesson resumed onto this beat.
    this._cloud.advance(d, this.age);
    if (this._cloud.angle > 0 && this._got < 0) {
      this._got = this.age;
      if (this.stage === S_METHANE) { this._won = this.age; this.celebrate(CX, CY - 40, 30); }
      this.requestUiUpdate?.();
    }
  }

  busy() { return !this._cloud.done; }

  draw(ctx, c, t) {
    drawBench(ctx, c, { x0: 22, x1: 388, y: 420 });
    const stage = this.stage;
    const m = this._cloud;
    drawMolecule(ctx, c, m, CX, CY, t, {
      R, tip: 16, core: 22, stand: { base: 396 }, showHidden: true,
      fat: stage === S_FAT ? Math.min(1, this.age / 0.9) : 1,
      guide: stage >= S_TET && stage <= S_FAT ? mix(c.accent, c.bgDeep, 0.22) : null,
      arc: m.angle > 0 ? (stage === S_METHANE ? c.good : c.accent) : null,
      arcText: m.angle > 0 ? `${m.angle.toFixed(1)}\u00b0` : null,
      arcPop: m.settledAt,
    });
    pill(ctx, c, `${m.groupCount} groups \u00b7 ${m.sharedCount} with an atom`, CX, 40, { bg: c.labelMuted, size: 15 });
    if (stage === S_FOUR) {
      const lp = m.loneAt(CX, CY, R);
      const q = popAt(this.age, 0.5);
      if (lp && q) {
        // The chip sits in the clear corner and points at the balloon, so it never
        // covers the thing it names.
        pill(ctx, c, 'lone pair', 84, 168, { bg: c.s5, size: 14, ...q });
        leader(ctx, 128, 168, lp.x, lp.y, c.s5, 0.85);
      }
    }
    this._readout(ctx, c);
    this._note(ctx, c);
    this._chips(ctx, c);
  }

  _readout(ctx, c) {
    const m = this._cloud;
    const d = MOLES[m.key];
    drawAngleCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, {
      title: `${d.name} ${d.formula}`,
      tag: m.loneCount ? `${m.loneCount} lone` : 'no lone',
      tagBg: m.loneCount ? c.s5 : c.good,
      value: m.angle > 0 ? `${m.angle.toFixed(1)}\u00b0` : null,
      valueCol: this.stage === S_METHANE ? c.good : c.label,
      popAt: m.settledAt,
      waiting: 'not spread yet',
      note: m.angle > 0
        ? (this.stage === S_METHANE ? 'the true tetrahedron' : `a tetrahedron: ${TETRA_DEG}`)
        : 'push them apart',
      chips: [
        { text: `${m.groupCount} groups`, bg: c.s2 },
        { text: m.loneCount ? `${m.loneCount} lone` : 'none spare', bg: m.loneCount ? c.s5 : c.good },
      ],
    });
  }

  /** The tally under the reading: the count the shape follows from. */
  _note(ctx, c) {
    const m = this._cloud;
    drawCard(ctx, c, NOTE.x, NOTE.y, NOTE.w, NOTE.h);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText('the tally', NOTE.x + 16, NOTE.y + 20);
    const rows = [
      ['outer electrons', String(OUTER[MOLES[m.key].central])],
      ['groups', String(m.groupCount)],
      ['shared, lone', m.loneCount ? `${m.sharedCount}, ${m.loneCount}` : `${m.sharedCount}, 0`],
      ['angle', m.angle > 0 ? `${m.angle.toFixed(1)}\u00b0` : 'not yet'],
    ];
    rows.forEach(([k, v], i) => {
      const ry = NOTE.y + 44 + i * 19;
      ctx.textAlign = 'left';
      ctx.fillStyle = i === 3 && m.angle > 0 ? c.label : c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText(k, NOTE.x + 16, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = i === 3 && m.angle > 0 ? c.good : c.accent;
      ctx.font = font(c, 800, 14);
      ctx.fillText(v, NOTE.x + NOTE.w - 16, ry);
    });
  }

  /** One chip per beat, popped in as the paragraph lands. */
  _chips(ctx, c) {
    const s = this.stage;
    const say = (text, at, bg, y) => {
      const q = popAt(this.age, at);
      if (q) pill(ctx, c, text, CX, y, { bg, size: 15, ...q });
    };
    // The shape name, once the clouds have actually settled into it.
    const shape = (name) => {
      const q = popAt(this._got, 0.2);
      if (q) pill(ctx, c, name, CX, CHIP_2, { bg: c.good, size: 15, ...q });
    };
    if (s === S_FOUR) {
      say('nitrogen: four groups, not three', 0.3, c.accent, CHIP_1);
      say('the fourth belongs to nitrogen alone', 1.5, c.s5, CHIP_2);
      return;
    }
    if (s === S_TET) {
      say('four groups push into a tetrahedron', 0.3, c.accent, CHIP_1);
      if (this._got >= 0) shape('pyramidal');
      return;
    }
    if (s === S_OXY) {
      say('oxygen: two shared, two lone', 0.3, c.accent, CHIP_1);
      if (this._got >= 0) shape('bent');
      return;
    }
    if (s === S_FAT) {
      say('lone pairs are fatter', 0.2, c.s5, CHIP_1);
      say('nothing pulls them outward', 1.3, c.labelMuted, CHIP_2);
      return;
    }
    if (s === S_COUNT) {
      say('count every group', 0.3, c.warning, CHIP_1);
      say('or the shape comes out wrong', 1.1, c.good, CHIP_2);
      return;
    }
    const q = popAt(this._won, 0);
    if (q) pill(ctx, c, 'no lone pairs: 109.5 exactly', CX, CHIP_1, { bg: c.good, size: 16, ...q });
    const q2 = popAt(this._won, 0.7);
    if (q2) pill(ctx, c, 'four shared, one for every corner', CX, CHIP_2, { bg: c.labelMuted, size: 15, ...q2 });
  }
}
