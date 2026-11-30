/**
 * KinkPackerScene-spinning-double - blk-l04-03-03-s06 (what-if). Kabir's rule
 * from IV.2: the double bonds spin freely, so the kinks smear out, every tail
 * goes straight, and the mustard oil sets as a block. The learner turns the dial
 * and watches a whole shelf of plant oil turn to bricks.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup  - Kabir with his rule, a tin of ghee and a bottle of mustard oil,
 *               and the question he is asking. The learner must commit before
 *               the dial appears.
 *   1 run    - the dial. OFF: the kinks stay where they are, the oil pours and
 *               the ghee sets, and the two are different. ON: the bonds spin,
 *               the kinks smear out, the tails straighten, and the oil sets too
 *               - so the two are the same. Every result is marked against what
 *               was really measured.
 *   2 nails  - a double bond cannot turn, so the kink it puts in a tail stays
 *               there; take the kinks away and nothing is left to hold the tails
 *               apart. The same locked corner is what keeps a living wall soft.
 *               The dial stays live.
 *
 * Canvas: the kinks smearing out of the oil's fifteen tails (five fats of three)
 * is continuous motion, and the oil setting is the resolve. Labels are chips
 * only. The model, the fat and the props live in L04-03-03/KinkKit.js.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, font, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Comb, drawBench, drawFatSurface, drawGheeTin, drawOilBottle,
  ROOM_C, DEG, MP, TAIL_LEN, COL_P,
} from './KinkKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

// Two jars of fat, the same size and the same cut-away, side by side.
const SCALE = 0.72;
const MOL_N = 5;
const JAR = [
  { x: 150, y: 112, w: 190, h: 150, col: 's2', name: 'ghee', kinks: 0 },
  { x: 380, y: 112, w: 190, h: 150, col: 's8', name: 'mustard oil', kinks: 3 },
];
const COMB_DX = COL_P * SCALE * (MOL_N - 1);
const FLARE = TAIL_LEN * 0.25;
/** Kabir's rule, at the top left on the setup beat. */
const KABIR = { x: 78, y: 178, s: 1.05 };
/** The prediction chip on the setup beat. */
const PREDICT = { x: 340, y: 316 };
/** The result card: the two states and whether they differ. */
const RESULT = { x: 132, y: 318, w: 456, h: 82 };
/** The real measurement, marked against whatever the dial produced. */
const REAL = { x: 360, y: 424 };
/** The two takeaway chips on the nails beat, side by side and clear of each other. */
const NAILS = [{ x: 220, y: 462 }, { x: 500, y: 462 }];
/** The bench, and where the props stand at its two ends. */
const PROPS = [{ x: 78, y: 498 }, { x: 606, y: 498 }];
/** How long the bonds take to spin, in seconds. */
const SPIN_S = 3.4;

export class KinkPackerSceneSpinningDouble extends StoryScene {
  static CONTINUOUS = true;   // the kinks smearing out of every tail is the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two cut-away jars of fat side by side on the bench, a tin of ghee and a bottle of mustard oil, with Kabir asking ' +
    'what happens to the difference between them if the double bonds in a tail spin freely. With the rule off, the ' +
    'kinks stay where they are: the ghee sets solid at 25 degrees and the mustard oil pours, and the two are ' +
    'different. Turn the rule on and every kink smears out, the tails go straight, and the mustard oil sets as a block ' +
    'too, so there is no difference left at all. That is not what really happens: triolein, a fat of three oleate ' +
    'tails, has a measured melting point of minus 17 degrees, and it still pours at room temperature, because a cis ' +
    'double bond cannot turn. A double ' +
    'bond that cannot turn is the whole difference between a fat that sets and a fat that pours: take the kink away and ' +
    'nothing is left holding the tails apart.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Double bonds spin freely: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Double bonds spin freely: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';            // reality, until the learner turns Kabir's rule on
    this._dialled = false;
    this._spin = 0;               // 0 = the bonds are locked, 1 = they spin free
    this._goal = 0;        // where the spin is heading, or has arrived
    this._t = 0;
    this._asked = false;
    this._foundAt = -1;
    this._combs = JAR.map((j, i) => {
      const comb = new Comb({
        n: MOL_N,
        x0: j.x + (j.w - COMB_DX) / 2 + FLARE,
        x1: j.x + j.w - FLARE,
        y: j.y + j.h - 34,
        kinks: j.kinks,
        seed: 11 + i * 5,
      });
      return { jar: j, i, comb };
    });
  }

  // -- beats ---------------------------------------------------------------------

  enter(stage) {
    this._t = 0;
    this._asked = false;
    this._foundAt = -1;
    if (stage === S_SETUP) {
      this.mode = 'off';
      this._dialled = false;
      this._spin = 0;
      this._goal = 0;
      for (const q of this._combs) q.comb.setKinks(q.jar.kinks);
    } else if (!this._dialled) {
      // Arriving on the run or nails beat without having dialled: show the
      // real world, not Kabir's, and ask the question again.
      this.mode = 'off';
      this._spin = 0;
      this._goal = 0;
      for (const q of this._combs) q.comb.setKinks(q.jar.kinks);
    }
    for (const q of this._combs) q.comb.lock = this._lockOf(q);
  }

  // -- controls ------------------------------------------------------------------

  isControlHidden() { return this._stage === S_SETUP; }

  isControlDisabled() { return this._turning; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'off' && id !== 'on') return;
    this.mode = id;
    this._dialled = true;
    this._asked = true;
    this._goal = id === 'on' ? 1 : 0;
    this.requestUiUpdate?.();
  }

  /** True while the bonds are still spinning towards where the dial put them. */
  get _turning() { return this._spin !== this._goal; }

  // -- the run -------------------------------------------------------------------

  update(d) {
    this._t += d;
    if (this._turning) {
      const step = d / SPIN_S * (this._goal > this._spin ? 1 : -1);
      this._spin = Math.abs(this._goal - this._spin) < Math.abs(step) ? this._goal : this._spin + step;
    }
    for (const q of this._combs) {
      // The dial changes the world's physics, not the temperature: a spinning
      // bond has no kink, so the oil is the fat the dial says it is.
      const k = q.i === 0 ? 0 : q.jar.kinks * (1 - this._spin);
      q.comb.setKinks(k);
      q.comb.lock = this._lockOf(q);
      q.comb.step(d, this._t);
    }
    // The resolve: the learner has seen the difference vanish, and the scene
    // has said out loud that this is not what really happens.
    if (this._foundAt < 0 && this._stage !== S_SETUP && this._spin > 0.98 && this._dialled) {
      this._foundAt = 0;
      this.celebrate(360, 250, 30);
    }
    if (this._foundAt >= 0) this._foundAt += d;
  }

  /** How set each jar is, under the dial as it stands. */
  _lockOf(q) {
    if (q.i === 0) return 1;                       // ghee: no kinks, always set
    const k = q.jar.kinks * (1 - this._spin);
    // The melting point goes up as the kinks go away, so the oil sets at room
    // temperature once fewer than about two kinks are left per fat.
    return MP[k] > ROOM_C ? 1 : 0;
  }

  busy() { return this._turning; }

  // -- the picture ---------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, 502);
    if (this._stage === S_SETUP) this._kabir(ctx, c, t);
    for (const q of this._combs) this._jar(ctx, c, q, t);
    this._props(ctx, c, t);
    this._result(ctx, c, t);
    this._beatChip(ctx, c, t);
  }

  /** Kabir, with his rule, on the beat that asks the question. */
  _kabir(ctx, c, t) {
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, 'think', t);
    pill(ctx, c, 'Kabir', KABIR.x, KABIR.y + 16, { bg: c.s2, size: 14 });
    const p = popAt(this._t, 0.3);
    if (p) pill(ctx, c, 'what if the double bonds spin?', 420, 78, { bg: c.warning, size: 15, ...p });
    const q = popAt(this._t, 0.7);
    if (q) pill(ctx, c, 'predict: still a difference?', PREDICT.x, PREDICT.y, { bg: c.accent, size: 15, ...q });
  }

  /** One jar of fat: the comb inside it, and what state it is in. */
  _jar(ctx, c, q, t) {
    const j = q.jar;
    const lock = q.comb.lock;
    drawCard(ctx, c, j.x, j.y, j.w, j.h);
    drawFatSurface(ctx, c, t, lock, { x0: j.x + 10, x1: j.x + j.w - 10, y: j.y + 30, alpha: 0.85 });
    q.comb.draw(ctx, c, { s: SCALE, col: c[j.col], face: 1, mood: lock > 0.5 ? 'calm' : 'strain' });
    pill(ctx, c, j.name, j.x + j.w / 2, j.y - 16, { bg: c[j.col], size: 15 });
    pill(ctx, c, lock > 0.5 ? 'sets solid' : 'pours', j.x + j.w / 2, j.y + j.h + 22,
      { bg: lock > 0.5 ? c.good : c.water, size: 14 });
  }

  /** The two props on the bench, which the two jars are cut from. */
  _props(ctx, c, t) {
    drawGheeTin(ctx, c, PROPS[0].x, PROPS[0].y, 0.86);
    pill(ctx, c, 'ghee', PROPS[0].x, PROPS[0].y - 4, { bg: c.labelMuted, size: 14 });
    const oil = this._combs[1];
    drawOilBottle(ctx, c, PROPS[1].x, PROPS[1].y, 0.9, { t, level: 0.3 + 0.22 * (1 - oil.comb.lock) });
    pill(ctx, c, 'mustard oil', PROPS[1].x, PROPS[1].y - 4,
      { bg: oil.comb.lock > 0.5 ? c.s2 : c.s8, size: 14 });
  }

  /**
   * The result card, and the honest mark against reality. Whatever the dial
   * does to the world, a fully cis fat really does melt far below room
   * temperature - triolein, three oleate tails, at -17 C - so the ON result
   * carries a cross.
   */
  _result(ctx, c, t) {
    if (this._stage === S_SETUP) return;
    const R = RESULT;
    drawCard(ctx, c, R.x, R.y, R.w, R.h);
    const gheeSet = this._combs[0].comb.lock > 0.5;
    const oilSet = this._combs[1].comb.lock > 0.5;
    const same = gheeSet === oilSet;
    // One left-aligned line each, so a long name and a long state can never
    // collide the way a right-aligned pair would.
    const rows = [
      { label: 'ghee', text: gheeSet ? 'sets solid' : 'pours', col: gheeSet ? c.good : c.water },
      { label: 'mustard oil', text: oilSet ? 'sets solid' : 'pours', col: oilSet ? c.good : c.water },
    ];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const y = R.y + 26 + i * 26;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.label, R.x + 16, y);
      ctx.fillStyle = r.col;
      ctx.font = font(c, 800, 15);
      ctx.fillText(r.text, R.x + 152, y);
    }
    // the difference between them, which is the thing the slide asks about
    ctx.beginPath();
    ctx.moveTo(R.x + 250, R.y + 20);
    ctx.lineTo(R.x + 250, R.y + R.h - 20);
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    const q = this._spin > 0.02 && this._spin < 0.98;
    pill(ctx, c, q ? 'bonds spinning' : same ? 'no difference' : 'they differ',
      R.x + 348, R.y + 34, { bg: q ? c.warning : same ? c.bad : c.good, size: 15 });
    if (!q) {
      pill(ctx, c, same ? 'every fat sets' : 'ghee sets, oil pours',
        R.x + 348, R.y + 60, { bg: same ? c.bad : c.good, size: 14 });
    }
    // What was really measured, always on screen once the dial is live.
    const p = popAt(this._t, 0.5);
    if (this._dialled && p) {
      pill(ctx, c, 'measured: triolein (three oleate tails) melts at ' + MP[3] + ' ' + DEG + 'C, and still pours',
        REAL.x, REAL.y, { bg: c.warning, size: 14, ...p });
    }
    if (this._spin > 0.98 && this._dialled) {
      const q2 = popAt(this._foundAt, 0.2);
      if (q2) pill(ctx, c, 'a real double bond cannot turn', 660, 46, { bg: c.bad, size: 15, align: 'right', ...q2 });
    }
  }

  /** The one chip that changes: what the beat is asking, or what it found. */
  _beatChip(ctx, c, t) {
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this._stage === S_SETUP) {
      if (this._asked) pill(ctx, c, 'turn the dial', 340, 356, pulse);
      return;
    }
    if (this._stage === S_NAILS) {
      const p = popAt(this._t, 0.3);
      if (p) {
        pill(ctx, c, 'a bent tail cannot straighten', NAILS[0].x, NAILS[0].y, { bg: c.good, size: 15, ...p });
        pill(ctx, c, 'a living wall stays soft', NAILS[1].x, NAILS[1].y,
          { bg: c.s5, size: 15, ...popAt(this._t, 0.6) });
      }
      return;
    }
    if (!this._dialled) pill(ctx, c, 'turn the dial', 340, 462, pulse);
  }
}
