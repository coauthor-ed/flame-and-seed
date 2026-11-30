/**
 * NamingGameScene-sticky-methane - blk-l04-02-01-s05 (what-if). Kabir's world
 * where every alkane has methane's tiny stickiness: turn the dial and the wax,
 * the petrol and the kerosene all turn to gas, so the candle, the diya, the
 * cylinder and the street lamp all stop working.
 *
 * Beats (the slide's three STEP paragraphs, splitSteps() counts 3):
 *   0 setup  - Ajji's kitchen with the candle lit, the diya, the red cylinder
 *              and a street lamp outside the window. "Predict first: candle wax
 *              is ...?" The three states are the only thing on the canvas that
 *              can be tapped, and the one the learner taps is kept and read
 *              back on the results card. Every control is hidden, so the
 *              learner commits first.
 *   1 run    - the OFF/ON dial. OFF: every alkane sticks like methane, and the
 *              lit world falls apart, one result at a time, each marked against
 *              what really happens. The card stays up once the world has
 *              finished breaking. The dial stays live both ways.
 *   2 nails  - the result stays on screen and the dial is still live: turning
 *              it back on puts the world right, and that is the celebration.
 *
 * Canvas: a lit kitchen collapsing and coming back; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawCard, pill, popAt, rr, leader, mix, alpha, darken, drawStink,
} from '../shared/StoryKit.js';
import {
  drawGasCylinder, drawDiya, drawStreetLamp, drawCan, drawMark, Motes,
} from './ChainKit.js';
import { drawCandle } from '../L01-01-01/BurnKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

// Where everything stands: the results card on the left, the kitchen on the right.
// The card is tall enough to carry the learner's own prediction under the four rows,
// and stops clear of Kabir's own caption below it.
const CARD = { x: 16, y: 140, w: 212, h: 284, title: 164, rows: [190, 244, 298, 352], pick: 408 };
const TABLE = { x0: 300, x1: 664, y: 392 };
const RUN_S = 2.2;                 // how long the world takes to fall apart, or come back
const PICKS = ['a solid', 'a liquid', 'a gas'];   // what candle wax is, in this world
const PICK_Y = 262, PICK_STEP = 36;               // the three rows of the prediction card

/** What each fitting does when the growing stickiness is switched off. */
const FATES = [
  { id: 'wax', tag: 'wax: a gas', real: 'really a solid' },
  { id: 'petrol', tag: 'petrol: a gas', real: 'really a liquid' },
  { id: 'kero', tag: 'kerosene: a gas', real: 'really a liquid' },
  { id: 'cyl', tag: 'cylinder: no fill', real: 'really a liquid' },
];

export class NamingGameSceneStickyMethane extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A kitchen with a lit candle, a diya, the red gas cylinder and a street lamp outside the window. It opens on a ' +
    'prediction card: candle wax is a solid, a liquid or a gas? Tap one, and the card of results reads that answer back. ' +
    'With growing stickiness off, every alkane holds together only as hard as methane does, so candle wax, petrol and ' +
    'kerosene all become gases and the cylinder cannot be filled: the candle flame goes out, the diya has no oil, no lamp ' +
    'can be lit. Turning the dial back on puts the world right, because longer chains stick together more.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Growing stickiness: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Growing stickiness: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._pick = null;
    this._motes = new Motes(23, 20);
    this._motes.scatter({ x: 590, y: 320, w: 74, h: 84 });
  }

  enter(stage) {
    this._dialled = false;
    this._fired = -1;
    this._gasT = 0;
    // The prediction is made once, on the setup beat, and is carried to the
    // results card; it must not be wiped when the world falls apart.
    if (stage === S_SETUP) this._pick = null;
    this._t = this.mode === 'off' ? 1 : 0;     // 0 = the real world, 1 = Kabir's
  }

  isControlHidden() { return this.stage === S_SETUP; }

  // -- pointer: the three prediction chips are the tap target on the setup beat

  pointerDown(p) {
    if (this.stage !== S_SETUP) return false;
    if (p.x < CARD.x || p.x > CARD.x + CARD.w) return false;
    for (let i = 0; i < PICKS.length; i++) {
      if (Math.abs(p.y - (PICK_Y + i * PICK_STEP)) < PICK_STEP / 2) {
        this._pick = i;
        this.requestUiUpdate?.();
        return true;
      }
    }
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'off' && id !== 'on') return;
    const puttingRight = id === 'on' && this._t > 0.5 && this.stage === S_NAILS;
    this.mode = id;
    this._dialled = true;
    this._fired = puttingRight ? 0 : -1;
    if (puttingRight) this.celebrate(400, 300, 34);
    this.requestUiUpdate?.();
  }

  busy() {
    return (this._t > 0.001 && this._t < 0.999)
      || (this._gasT > 0.001 && this._gasT < 0.999)
      || (this._fired >= 0 && this._fired < 2.4);
  }

  update(d) {
    const want = this.mode === 'off' ? 1 : 0;
    if (this._t !== want) {
      const step = d / RUN_S;
      this._t = want > this._t ? Math.min(want, this._t + step) : Math.max(want, this._t - step);
    }
    if (this._fired >= 0) this._fired = Math.min(2.4, this._fired + d);
    // The gas leaving the cylinder drifts for a few seconds, then rests.
    if (this._t > 0.02 && this._gasT < 1) {
      this._gasT = Math.min(1, this._gasT + d / 6);
      this._motes.step(d, { x: 590, y: 320, w: 74, h: 84 }, Math.min(1, this._t));
    } else if (this._t <= 0.02) this._gasT = 0;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const broken = this._t;                 // 0 the real world, 1 Kabir's world
    this._drawRoom(ctx, c, t, broken);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    // The setup beat owns the card; the results card takes it over from the
    // run beat on, so the two are never stacked in the same place.
    if (broken > 0.03 && this.stage !== S_SETUP) this._drawResults(ctx, c, broken);
    if (this.stage === S_RUN) this._drawRun(ctx, c, t);
    if (this.stage === S_NAILS) this._drawNails(ctx, c, t, broken);
  }

  // -- the room ----------------------------------------------------------------

  _drawRoom(ctx, c, t, broken) {
    // window, sun and the street lamp outside
    drawCard(ctx, c, 466, 44, 180, 142);
    ctx.save();
    rr(ctx, 478, 56, 156, 118, 8);
    ctx.fillStyle = mix(c.bgDeep, broken > 0.5 ? c.bgSurface : c.glass, broken > 0.5 ? 0.35 : 0.6);
    ctx.fill();
    ctx.clip();
    if (broken < 0.5) {
      ctx.beginPath();
      ctx.arc(608, 84, 14, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(608 + Math.cos(a) * 19, 84 + Math.sin(a) * 19);
        ctx.lineTo(608 + Math.cos(a) * 25, 84 + Math.sin(a) * 25);
        ctx.stroke();
      }
    }
    drawStreetLamp(ctx, c, 540, 172, 0.55, { lit: broken < 0.5, t });
    ctx.restore();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(556, 56); ctx.lineTo(556, 174);
    ctx.moveTo(478, 115); ctx.lineTo(634, 115);
    ctx.stroke();
    pill(ctx, c, broken < 0.5 ? 'the lamp is lit' : 'no lamp can be lit', 556, 202,
      { bg: broken < 0.5 ? c.s2 : c.bad, size: 14 });

    // Kabir, watching from behind the counter
    drawKabir(ctx, c, 272, 404, 0.6, broken > 0.5 ? 'think' : 'proud', t);
    pill(ctx, c, "Kabir's rule", 240, 450, { bg: broken > 0.5 ? c.warning : c.s6, size: 14 });
    // counter top
    rr(ctx, TABLE.x0, TABLE.y, TABLE.x1 - TABLE.x0, 16, 8);
    ctx.fillStyle = darken(c.wood, 0.3);
    ctx.fill();

    // the candle: its flame shrinks as the wax lets go of itself
    const flame = Math.max(0, 1 - broken * 1.15);
    const wax = Math.max(0.06, 1 - broken * 0.94);
    drawCandle(ctx, c, 322, TABLE.y, wax, flame, t, 1);
    if (flame < 0.15) drawStink(ctx, c, 322, 300, t, c.labelMuted, 0.8 * broken);
    // kerosene and petrol, which go the same way as the wax
    drawCan(ctx, c, 412, TABLE.y, 0.8, { w: 32, h: 74, col: c.s8 });
    drawCan(ctx, c, 556, TABLE.y, 0.8, { w: 44, h: 54, col: c.s2 });
    // the diya
    drawDiya(ctx, c, 486, TABLE.y, 1, { oil: 1 - broken, flame: flame * 0.85, t });
    // the red cylinder, on the floor
    drawGasCylinder(ctx, c, 620, 502, 1.05, { full: 1 - broken });
    for (const [x, tag] of [[322, 'candle'], [412, 'kerosene'], [486, 'diya'], [556, 'petrol']]) {
      pill(ctx, c, tag, x, 258, { bg: c.labelMuted, size: 13 });
    }
    pill(ctx, c, 'cylinder', 620, 300, { bg: c.labelMuted, size: 13 });
    leader(ctx, 620, 314, 620, 414, alpha(c.stroke, 0.8));
    if (broken > 0.25) this._motes.draw(ctx, c, 0, alpha(c.glass, 0.8 * broken));
    // the dial's own state
    if (this.stage !== S_SETUP) {
      pill(ctx, c, this.mode === 'off' ? 'every alkane sticks like methane' : 'longer chains stick harder',
        340, 30, { bg: this.mode === 'off' ? c.warning : c.good, size: 15 });
    }
  }

  // -- the card ----------------------------------------------------------------

  _drawSetup(ctx, c, t) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, 224);
    pill(ctx, c, 'predict first', 122, CARD.title, { bg: c.warning, size: 15 });
    const q = popAt(this.age, 0.4);
    pill(ctx, c, 'candle wax is ...', 122, 212, { bg: c.accent, size: 17, ...(q || {}) });
    PICKS.forEach((s, i) => {
      const y = PICK_Y + i * PICK_STEP;
      const chosen = this._pick === i;
      pill(ctx, c, s, 122, y, { bg: chosen ? c.warning : c.labelMuted, size: 15 });
      if (chosen) drawMark(ctx, c, 54, y, true, 11);
    });
    if (!this._dialled) {
      pill(ctx, c, this._pick == null ? 'tap one, then turn the dial' : 'commit, then turn the dial',
        440, 470, { bg: c.labelMuted, size: 14 });
    }
  }

  _drawResults(ctx, c, broken) {
    // The card fades in as the world breaks and out as it is put right, but
    // once the world has finished breaking it stays: it is the run beat's own
    // evidence, and it must still be there to read at rest and on the nails
    // beat. Only the putting-right half of the range fades.
    const fade = broken > 0.72 ? 1 : Math.min(1, Math.max(0, Math.min(broken * 5, (1 - broken) * 4)));
    if (fade <= 0.02) return;
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, fade);
    pill(ctx, c, "in Kabir's world", 122, CARD.title, { bg: c.warning, size: 15, alpha: fade });
    FATES.forEach((f, i) => {
      const y = CARD.rows[i];
      const on = broken > i * 0.22;
      const q = on && broken < i * 0.22 + 0.3 ? { scale: 0.7 + 0.3 * outBackLocal(broken - i * 0.22, 0.3) } : null;
      pill(ctx, c, f.tag, 58, y, { bg: on ? c.bad : c.labelMuted, size: 14, align: 'left', alpha: fade, ...(q || {}) });
      pill(ctx, c, f.real, 58, y + 28, { bg: c.good, size: 13, align: 'left', alpha: fade * (on ? 1 : 0.45) });
    });
    if (this._pick != null) {
      pill(ctx, c, `you said: ${PICKS[this._pick]}`, 58, CARD.pick, { bg: c.accent, size: 13, align: 'left', alpha: fade });
    }
    if (this._dialled && this.mode === 'off') {
      pill(ctx, c, 'every real measurement: the other way', 440, 500, { bg: c.warning, size: 15 });
    }
  }

  _drawRun(ctx, c, t) {
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 440, 470, { bg: c.accent, size: 18, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._t < 0.02) {
      pill(ctx, c, 'turn the dial to OFF', 440, 470, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
    }
  }

  _drawNails(ctx, c, t, broken) {
    if (broken > 0.5) {
      pill(ctx, c, 'longer chains stick harder', 440, 444, { bg: c.warning, size: 16 });
      pill(ctx, c, 'wax stays a solid', 440, 474, { bg: c.warning, size: 15 });
      pill(ctx, c, 'turn the dial back on', 440, 504, { bg: c.accent, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
    } else {
      pill(ctx, c, 'longer chains stick harder', 440, 452, { bg: c.good, size: 16 });
      pill(ctx, c, 'turn the dial off again', 440, 482, { bg: c.accent, size: 15 });
    }
    if (this._fired >= 0 && this._fired < 2.4) {
      const q = popAt(this._fired, 0.15);
      if (q) pill(ctx, c, 'that is what the Prologue needed', 340, 30, { bg: c.good, size: 16, ...q });
    }
  }
}

/** A small local scale so a result chip pops as its own line of the world falls. */
function outBackLocal(u, span) {
  const x = Math.max(0, Math.min(1, u / span));
  return x;
}
