/**
 * RiceByWeightScene-mixed-bag - blk-l03-02-01-s05 (what-if). Kabir's sack is
 * four kinds of grain in one bag. The shopkeeper's trick - weigh ten, weigh the
 * sack, divide - is turned on and off here, and the atom sack beside it is the
 * real measurement the world is marked against: it never moves.
 *
 * Beats (splitSteps counts 3, the STEP ids):
 *   0 setup  - the mixed sack and the question, before any dial: does
 *              weigh-and-divide still work? Two chips to commit to, no controls.
 *   1 run    - the dial. One kind of grain in the sack and the count lands near
 *              the truth every time; four kinds in the sack and the last three
 *              tens give three different answers, all of them wrong.
 *   2 nails  - the result stays, the atom sack is ticked beside it, and the two
 *              takeaways pop: equal weights, and atoms that are exactly equal.
 *
 * Canvas: grains landing in a dish, the sack's contents changing with the dial,
 * a ten chosen from the heap. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, mix, darken, font, rr, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAY, GRAINS, MIX_KINDS, MIX_BAG, atomBag, drawSack,
  drawDish, drawGrain, drawAtomDot, drawRecordCard, tickMark, crossMark, MixedApp, fmt, mass, u,
} from './RiceByWeightKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const CARD_COUNT = { x: 24, y: 96, w: 320, h: 168 };
const CARD_PICKS = { x: 368, y: 96, w: 296, h: 112 };
const CARD_ATOMS = { x: 368, y: 252, w: 296, h: 168 };
const PICK_S = 1.3;         // ten landing, sack landing, the answer
const POP = { scale: 1, alpha: 1 };
/** Two fixed scatter values, so nothing jumps about between frames. */
function jx(i) { return ((Math.imul(i + 7, 2654435761) >>> 0) % 997) / 997; }
function jy(i) { return ((Math.imul(i + 19, 40503) >>> 0) % 991) / 991; }

/** A fine reading: the mean of a mixed ten needs four decimals to divide honestly. */
function fine(v) { return `${v.toFixed(v >= 1 ? 1 : v >= 0.1 ? 3 : 4)} g`; }

export class RiceByWeightSceneMixedBag extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s sack is four kinds of grain in one bag, and the shopkeeper weighs ten of them, weighs the 214.5 gram ' +
    'sack, and divides. With one kind in the sack the count lands within a few per cent of the truth every time: ' +
    '7,352 against 7,150, then 7,266, then 7,208. With the mixed bag the first three tens give 4,125, 7,772 ' +
    'and 3,972 against a true 5,000, so the trick fails. A sack of thirty carbon atoms beside it always divides ' +
    'to exactly thirty, whatever the dial says.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Kabir\'s mixed bag: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s mixed bag: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'ten', label: 'Pick another ten' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new MixedApp();
    this.mode = 'off';
    this._pickAge = 9;
    this._dialled = false;
    this._predict = null;
    this._celebrated = false;
  }

  // -- Beats ------------------------------------------------------------------

  enter(stage) {
    this._pickAge = 9;
    this._celebrated = false;
    this._predict = null;
    this._dialled = false;
    this._app.reset();
    // Both later beats open with the world already weighed once, so neither is
    // a blank card. Owning the pick here also means a lesson resumed straight
    // onto the nails beat starts from the same ten a walked one does.
    if (stage !== S_SETUP) { this._app.pick(); this._pickAge = 9; }
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._pickAge < PICK_S; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._app.mode = id;      // the model reads its own mode for the truth
      this._dialled = true;
      this._app.pick();
      this._pickAge = 0;
    } else if (id === 'ten') {
      this._app.pick();
      this._pickAge = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer ----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_SETUP) {
      if (p.y > 220 && p.y < 284) {
        if (p.x < 340) this._predict = true;
        else this._predict = false;
        this.requestUiUpdate?.();
      }
      return;
    }
    if (this._pickAge < PICK_S) return;
    if (p.y > 470 && p.x > 24 && p.x < 660) {
      this._app.pick();
      this._pickAge = 0;
    }
  }

  // -- Frame ------------------------------------------------------------------

  update(d) {
    this._pickAge += d;
    if (this.stage === S_NAILS && !this._celebrated && this._dialled && this._app.picks.length >= 3) {
      this._celebrated = true;
      this.celebrate(CARD_COUNT.x + CARD_COUNT.w / 2, 200, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._pickAge < PICK_S; }

  /** How far the last answer is from the sack's real count. */
  _off() {
    const l = this._app.latest;
    return l ? l.est - this._app.truth : 0;
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 6, 674, LAY.counter);
    drawKabir(ctx, c, LAY.kabir.x, LAY.kabir.y, LAY.kabir.s, this.mode === 'on' ? 'oops' : 'proud', t);
    const world = this.stage === S_SETUP ? 'on' : this.mode;
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t, world);
    else {
      pill(ctx, c, world === 'on' ? 'four kinds in one sack' : 'one kind in the sack', 24, LAY.chipY,
        { bg: world === 'on' ? c.s8 : c.good, size: 15, align: 'left' });
      this._drawSack(ctx, c, t, world, 190);
      this._drawTen(ctx, c, t, world);
      this._drawCount(ctx, c, t, world);
      this._drawPicks(ctx, c, t);
      this._drawAtoms(ctx, c, t);
      this._drawFoot(ctx, c, t, world);
    }
  }

  /** Beat 0: the mixed sack, and the prediction the learner has to commit to. */
  _drawSetup(ctx, c, t, world) {
    pill(ctx, c, "Kabir's sack", 24, LAY.chipY, { bg: c.warning, size: 15, align: 'left' });
    pill(ctx, c, 'four kinds of grain in one bag', 24, LAY.chip2Y, { bg: c.s8, size: 15, align: 'left' });
    pill(ctx, c, 'predict: does weigh-and-divide still work?', 24, LAY.hintY,
      { bg: c.warning, size: 15, align: 'left', scale: 1 + 0.04 * Math.sin(t * 5) });
    this._drawSack(ctx, c, t, world, 340, 150, 150);
    pill(ctx, c, 'the sack', 340, 286, { bg: c.warning, size: 14 });
    this._drawTen(ctx, c, t, world, 560);
    pill(ctx, c, 'the ten', 560, 376, { bg: c.labelMuted, size: 14 });
    const a = this._predict;
    pill(ctx, c, 'yes, it still works', 170, 250, { bg: a === true ? c.good : c.raised, ink: a === true ? c.bgDeep : c.label, size: 15 });
    pill(ctx, c, 'no, it fails', 510, 250, { bg: a === false ? c.bad : c.raised, ink: a === false ? c.bgDeep : c.label, size: 15 });
    if (a != null) {
      if (a) crossMark(ctx, c, 510 + 74, 250, 9, c.bad);
      else tickMark(ctx, c, 170 + 82, 250, 9, c.good);
      pill(ctx, c, 'your pick is on record', 340, 320, { bg: c.accent, size: 15 });
    }
  }

  /** Kabir's sack. One kind of grain, or four. */
  _drawSack(ctx, c, t, world, x, w = 130, h = 130) {
    const mixed = world === 'on';
    drawSack(ctx, c, x, LAY.counter, w, h, {
      col: mix(c.wood, c.bgSurface, 0.26),
      contents: (g2, cx2, cy2) => {
        if (!mixed) {
          const g = GRAINS.rice;
          for (let k = 0; k < 11; k++) {
            drawGrain(g2, c, cx2 - w * 0.26 + w * 0.52 * jx(k), cy2 - 4 - 34 * jy(k + 5), 6.5,
              { col: c[g.col], shape: g.shape, rot: jy(k + 11) * 1.6 - 0.8 });
          }
          return;
        }
        for (let k = 0; k < 15; k++) {
          const kind = MIX_KINDS[(k * 7) % MIX_KINDS.length];
          const big = kind.base > 0.08;
          drawGrain(g2, c, cx2 - w * 0.26 + w * 0.52 * jx(k + 40), cy2 - 4 - 44 * jy(k + 3), big ? 9 : 6,
            { col: c[kind.col], shape: kind.shape, rot: jy(k + 17) * 2 - 1 });
        }
      },
    });
  }

  /** The ten, landing in its dish. */
  _drawTen(ctx, c, t, world, at = 310) {
    const l = this._app.latest;
    const n = this._pickAge < 0.55 ? Math.max(1, Math.round((this._pickAge / 0.55) * 10)) : 10;
    const x = at, y = LAY.counter - 12;
    rr(ctx, x - 48, y - 26, 96, 26, 6);
    ctx.fillStyle = darken(c.wood, 0.4);
    ctx.fill();
    rr(ctx, x - 48, y - 30, 96, 26, 6);
    ctx.fillStyle = mix(c.wood, c.bgSurface, 0.25);
    ctx.fill();
    drawDish(ctx, c, x, y - 32, 100);
    for (let i = 0; i < n; i++) {
      const kind = world === 'on' ? MIX_KINDS[i % MIX_KINDS.length] : null;
      const gg = kind ? null : GRAINS.rice;
      drawGrain(ctx, c, x + ((i % 5) - 2) * 19, y - 38 - Math.floor(i / 5) * 9, kind && kind.base > 0.08 ? 6 : 5,
        kind
          ? { col: c[kind.col], shape: kind.shape, rot: (i % 3) - 1 }
          : { col: c.s2, shape: gg.shape, rot: (i % 3) - 1 });
    }
    if (at === 310) pill(ctx, c, l ? fine(l.one) : '--', x, y - 44, { bg: c.raised, ink: c.label, size: 14 });
  }

  /** The shopkeeper's answer, and how far it is from the truth. */
  _drawCount(ctx, c, t, world) {
    const l = this._app.latest;
    const rev = this._pickAge < PICK_S ? Math.min(3, Math.floor(this._pickAge / (PICK_S / 3)) + 1) : 3;
    const off = this._off();
    drawRecordCard(ctx, c, CARD_COUNT, {
      rows: [
        ['one of the ten', l ? fine(l.one) : '--', rev >= 1],
        ['the sack', mass(MIX_BAG), rev >= 2],
        ['really in it', fmt(this._app.truth), rev >= 3],
      ],
      line: rev >= 2 && l ? `${mass(MIX_BAG)} \u00f7 ${fine(l.one)}` : 'weigh, then divide',
      big: rev >= 3 && l ? fmt(l.est) : null,
      note: 'the shopkeeper',
      pop: rev >= 3 && this._pickAge - PICK_S < 0.35 ? 1.3 - ((this._pickAge - PICK_S) / 0.35) * 0.3 : 1,
    });
    // The green tick means "the trick works". In Kabir's four-kinds sack it
    // never does, so a ten that happens to land near the mean still gets the
    // cross: the count is wrong, and the slide says so. That near-miss gets a
    // third chip, in warning ink, so a lucky ten is not read as a real result.
    const off0 = Math.abs(off) <= 0.05 * this._app.truth;
    const near = world === 'off' && off0;
    const lucky = world === 'on' && off0;
    const since = Math.max(0, this._pickAge - PICK_S);
    const q = popAt(since, 0) ?? POP;
    if (rev < 3) return;
    if (near) {
      tickMark(ctx, c, 186, 250, 9, c.good);
      pill(ctx, c, `within ${Math.abs(off / this._app.truth * 100).toFixed(1)} %`, 330, 250,
        { bg: c.good, size: 15, align: 'right', ...q });
    } else if (lucky) {
      crossMark(ctx, c, 186, 250, 9, c.warning);
      pill(ctx, c, `a lucky ten: ${off > 0 ? '+' : '-'}${fmt(Math.abs(off))} grains`, 330, 250,
        { bg: c.warning, ink: c.bgDeep, size: 15, align: 'right', ...q });
    } else {
      crossMark(ctx, c, 186, 250, 9, c.bad);
      pill(ctx, c, `${off > 0 ? '+' : '-'}${fmt(Math.abs(off))} grains`, 330, 250,
        { bg: c.bad, size: 15, align: 'right', ...q });
    }
  }

  /** The last three tens, side by side: the evidence that they differ. */
  _drawPicks(ctx, c, t) {
    drawCard(ctx, c, CARD_PICKS.x, CARD_PICKS.y, CARD_PICKS.w, CARD_PICKS.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('the last three tens', CARD_PICKS.x + 16, CARD_PICKS.y + 26);
    const v = this._app.picks.slice(-3).map((p) => fmt(p.est));
    ctx.fillStyle = v.length ? c.label : mix(c.bgSurface, c.labelMuted, 0.82);
    ctx.font = font(c, 800, 18, true);
    ctx.fillText(v.length ? v.join('  \u00b7  ') : '--', CARD_PICKS.x + 16, CARD_PICKS.y + 60);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'right';
    ctx.fillText('a different answer each time', CARD_PICKS.x + CARD_PICKS.w - 16, CARD_PICKS.y + 90);
  }

  /** The real measurement, which the dial cannot touch: five carbon atoms under
   *  card A with a tick, and the record of what thirty of them weigh in card C. */
  _drawAtoms(ctx, c, t) {
    const bag = atomBag('C');
    for (let k = 0; k < 4; k++) {
      drawAtomDot(ctx, c, 'C', 52 + (k % 2) * 43, 300 + Math.floor(k / 2) * 40, 14, t, { mood: 'happy' });
    }
    tickMark(ctx, c, 135, 340, 9, c.good);
    pill(ctx, c, this.mode === 'on' ? 'the dial does not touch this' : 'exact, every time', 344, 300,
      { bg: this.mode === 'on' ? c.raised : c.good, ink: this.mode === 'on' ? c.label : c.bgDeep, size: 14, align: 'right' });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('thirty carbon atoms', 376, 230);
    drawRecordCard(ctx, c, CARD_ATOMS, {
      rows: [['ten atoms', u(bag.tenU), true], ['one atom', u(bag.m), true], ['the jar', u(bag.bagU), true]],
      line: `${u(bag.bagU)} \u00f7 ${u(bag.m)}`,
      big: String(bag.atoms),
      note: 'atoms in the jar',
      pop: 1,
    });
  }

  /** What to do next, and the two takeaways on the last beat. */
  _drawFoot(ctx, c, t, world) {
    const q = popAt(Math.max(0, this._pickAge - PICK_S), 0) ?? POP;
    let x = 128;
    if (this.stage === S_NAILS) {
      x += pill(ctx, c, 'weigh-and-divide needs equal weights', x, LAY.footY, { bg: c.warning, size: 14, align: 'left', ...q }).w + 10;
      pill(ctx, c, 'atoms: exact every time', x, LAY.footY, { bg: c.good, size: 14, align: 'left', ...q });
      return;
    }
    if (this.busy()) {
      pill(ctx, c, 'weighing the ten', 128, LAY.footY, { bg: c.warning, size: 14, align: 'left' });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then pick another ten', 128, LAY.footY,
        { bg: c.accent, size: 14, align: 'left', scale: 1 + 0.04 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, 'pick another ten: does it change?', 128, LAY.footY,
        { bg: c.accent, size: 14, align: 'left', scale: 1 + 0.04 * Math.sin(t * 5) });
    }
  }
}
