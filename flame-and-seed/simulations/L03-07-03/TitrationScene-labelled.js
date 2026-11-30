/**
 * TitrationScene-labelled - blk-l03-07-03-s03 (explain). One beat for each of
 * the slide's four paragraphs: a hydrogen ion and a hydroxide ion meet and
 * become water and the sourness and the slipperiness go; what is left over is
 * the acid's and the base's other halves, which is a salt, and two kitchen
 * pairs that are salts too; the titration finds the exact drop where they
 * cancel; and the takeaway, with the water and the salt as the cast.
 *
 * Beats (splitSteps() counts 4):
 *   0 Cancel   - one hydrogen ion and one hydroxide ion drift together in the
 *                magnified window and join into a water molecule; sour and
 *                slippery are marked gone.
 *   1 Salt     - the specimen card: water, a sodium ion, a chloride ion, and
 *                the pair that is left over; then nimbu with chuna and vinegar
 *                with baking soda, two more pairs that are salts.
 *   2 Titrate  - the whole bench again, small, replaying: the indicator sweeps
 *                and flips on one drop, 24.00 ml, and the recipe gives 0.24.
 *                Book I's balance stands beside it: a colour, not a pan.
 *   3 Nail     - acid plus base, water plus a salt; the exact drop; how strong
 *                the acid was. Confetti.
 *
 * Canvas: ions meeting and joining, a fizzing glass, a colour sweeping - all
 * continuous motion. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, darken, rr, sparkle, outBack, leader } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAY, GAP, ACID_ML, BASE_M, END_ML, FLICK, ACID_KEY, BASE_KEY,
  indColour, drawRing, drawIon, drawWater, drawTumbler, drawBalanceIcon, drawStand, drawBurette,
  drawFalling, drawFlask, cardText, rule,
} from './TitrationKit.js';

const S_CANCEL = 0, S_SALT = 1, S_TITRATE = 2, S_NAIL = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_CANCEL, dwellMs: null }],
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_TITRATE, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
];

/** How long the meeting on beat 0 takes, and the hold after it. */
const MEET_S = 1.15;
const HOLD_S = 1.3;
/** How long the little bench on beat 2 replays. */
const RUN_S = 3.4;

const L = {
  ring: { cx: 340, cy: 250, r: 104 },
  card: { x: 24, y: 90, w: 292, h: 306 },
  rowA: { x: 330, y: 100, w: 336, h: 128 },
  rowB: { x: 330, y: 246, w: 336, h: 128 },
  mini: { s: 0.78, tx: -59, ty: 92 },
  work: { x: 250, y: 76, w: 410, h: 268 },
};

export class TitrationSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - the two replays move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A hydrogen ion and a hydroxide ion drift together in the magnified window and join into a water molecule; ' +
    'the acid\'s sourness and the base\'s slipperiness go at the same moment, and that is neutralisation. What is ' +
    'left in the water is the acid\'s and the base\'s other halves: hydrochloric acid and sodium hydroxide leave ' +
    'sodium ions and chloride ions, which is table salt. Nimbu with chuna makes calcium citrate, a salt, and ' +
    'vinegar with baking soda makes sodium acetate with carbon dioxide fizzing off, also a salt. The titration ' +
    'replays small: the indicator runs red, wavers, and flips on the drop where the hydrogen ions run out, at ' +
    '24.00 millilitres of base, and the recipe one hydroxide per hydrogen gives 0.24 moles per litre of acid - ' +
    'like Ajji\'s balance, with a colour change instead of a pan. Acid plus base gives water plus a salt.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Show it again' }];

  constructor(container, config) {
    super(container, config);
    this._seq = 0;        // seconds into the current replay
    this._runAt = -1;     // seconds since the little bench started
    this._cheered = false;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._seq = 0;                                // the meeting plays on arrival
    this._runAt = stage === S_TITRATE ? 0 : -1;
    this._cheered = false;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return false; }
  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    this.animateFor?.();
    if (id !== 'again' || !this._guard(id)) return;
    if (this.stage === S_CANCEL) this._seq = 0;
    if (this.stage === S_TITRATE) this._runAt = 0;
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    if (this._seq >= 0 && this._seq < MEET_S + HOLD_S) this._seq += d;
    if (this._runAt >= 0 && this._runAt < RUN_S) this._runAt += d;
    if (this.stage === S_NAIL && !this._cheered) {
      this._cheered = true;
      this.celebrate(L.ring.cx, 240, 28);
    }
  }

  busy() {
    if (this.stage === S_CANCEL) return this._seq < MEET_S + HOLD_S;
    if (this.stage === S_TITRATE) return this._runAt < RUN_S;
    return false;
  }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, LAY.shelfY);
    if (this.stage === S_CANCEL) this._cancel(ctx, c, t);
    else if (this.stage === S_SALT) this._salt(ctx, c, t);
    else if (this.stage === S_TITRATE) this._titrate(ctx, c, t);
    else this._nail(ctx, c, t);
  }

  // Beat 0: two ions meet and become water; sour and slippery go.
  _cancel(ctx, c, t) {
    const R = L.ring;
    const s = Math.max(0, this._seq);
    const k = Math.min(1, s / MEET_S);
    const joined = s >= MEET_S;
    const rise = joined ? Math.min(1, (s - MEET_S) / 1.1) : 0;
    const pop = joined ? outBack(Math.min(1, (s - MEET_S) / 0.45)) : 0;
    const wy = R.cy - 40 * rise;
    // they wait, then close the gap and stop exactly touching (a plain ease-out:
    // an overshooting curve would drive them through each other)
    const u = Math.max(0, Math.min(1, (k - 0.2) / 0.8));
    const e = 1 - (1 - u) * (1 - u) * (1 - u);
    const bob = Math.sin(t * 2.4) * 5;
    const hx = 250 + (R.cx - 27 - 250) * e;
    const ox = 430 + (R.cx + 25 - 430) * e;

    drawRing(ctx, c, R.cx, R.cy, R.r);
    ctx.save();
    ctx.beginPath();
    ctx.arc(R.cx, R.cy, R.r - 4, 0, Math.PI * 2);
    ctx.clip();
    // the water they are both in, faint, so the ring reads as a real sample
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.6;
      drawWater(ctx, c, R.cx + Math.cos(a + t * 0.1) * 70, R.cy + Math.sin(a + t * 0.08) * 58, 0.5, t, 'happy');
    }
    ctx.globalAlpha = 1;
    if (!joined) {
      drawIon(ctx, c, hx, R.cy + bob, 'h', 27);
      drawIon(ctx, c, ox, R.cy - bob, 'o', 25);
      if (k > 0.55 && k < 0.98) {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const rr0 = 16 + 7 * Math.sin(t * 9);
          sparkle(ctx, R.cx + Math.cos(a) * rr0, R.cy + Math.sin(a) * rr0, 6, c.warning);
        }
      }
    } else {
      drawWater(ctx, c, R.cx, wy + (1 - pop) * 34, 0.85 + 0.55 * pop, t, 'happy');
      for (let i = 0; i < 6; i++) {
        const u = (t * 0.6 + i / 6) % 1;
        ctx.globalAlpha = 0.55 * (1 - u);
        sparkle(ctx, R.cx + Math.cos(i * 2.1) * 46 * u, wy + Math.sin(i * 1.7) * 30 * u - u * 24, 6 - u * 3, c.glass);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // the labels point at the thing they name
    if (joined) {
      leader(ctx, 186, R.cy, R.cx - 34, wy, c.bad, 0.85);
      leader(ctx, 494, R.cy, R.cx + 34, wy, c.bad, 0.85);
    } else {
      leader(ctx, 186, R.cy, hx - 30, R.cy + bob, c[ACID_KEY], 0.85);
      leader(ctx, 494, R.cy, ox + 28, R.cy - bob, c[BASE_KEY], 0.85);
    }
    pill(ctx, c, 'neutralisation', R.cx, 56, { bg: c.good, size: 16, ...(popAt(s, 0.1) || {}) });
    pill(ctx, c, joined ? 'sour: gone' : 'sour', 150, R.cy, { bg: joined ? c.bad : c.s6, size: 15 });
    pill(ctx, c, joined ? 'slippery: gone' : 'slippery', 530, R.cy, { bg: joined ? c.bad : c.s7, size: 15 });
    // the key names whatever is actually in the ring: the two ions before the
    // meeting, and only the water they made once they have joined
    if (joined) {
      pill(ctx, c, 'water', R.cx, 386, { bg: c.glass, size: 15, ...(popAt(s, MEET_S) || {}) });
    } else {
      pill(ctx, c, 'hydrogen ion', 170, 386, { bg: c.s6, size: 14 });
      pill(ctx, c, 'hydroxide ion', 510, 386, { bg: c.s7, size: 14 });
    }
  }

  // Beat 1: what is left over is a salt, and two kitchen pairs that are salts.
  _salt(ctx, c, t) {
    const k = L.card;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'what is left', k.x + 14, k.y, { bg: c.accent, size: 14, align: 'left' });
    const rows = [
      { kind: 'water', y: 148 },
      { kind: 'na', y: 216 },
      { kind: 'cl', y: 284 },
    ];
    for (const r of rows) {
      if (r.kind === 'water') drawWater(ctx, c, k.x + 50, r.y, 0.72, t, 'happy');
      else drawIon(ctx, c, k.x + 50, r.y, r.kind, 20);
      cardText(ctx, c, k.x + 92, r.y - 9, r.kind === 'water' ? 'water' : r.kind === 'na' ? 'sodium ion' : 'chloride ion', { size: 16 });
      cardText(ctx, c, k.x + 92, r.y + 12, r.kind === 'water' ? 'acid + base' : r.kind === 'na' ? 'from the base' : 'from the acid', { size: 14, col: c.labelMuted });
      rule(ctx, c, k.x + 20, r.y + 34, k.x + k.w - 20);
    }
    pill(ctx, c, 'sodium chloride', k.x + k.w / 2, 358, { bg: c.warning, size: 16, ...(popAt(this.age, 0.4) || {}) });
    pill(ctx, c, 'a salt', k.x + k.w / 2, 406, { bg: c.s5, size: 16, ...(popAt(this.age, 0.7) || {}) });

    // two more pairs, from the kitchen
    this._kitchen(ctx, c, t, L.rowA, 'nimbu + chuna', 'calcium citrate', c.s2, false, null);
    this._kitchen(ctx, c, t, L.rowB, 'vinegar + baking soda', 'sodium acetate', c.glass, true, 'carbon dioxide off');
    pill(ctx, c, 'any acid, any base', 498, 406, { bg: c.labelMuted, size: 14, ...(popAt(this.age, 0.9) || {}) });
  }

  _kitchen(ctx, c, t, box, title, result, col, fizz, extra) {
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, title, box.x + 16, box.y, { bg: c.accent, size: 14, align: 'left' });
    drawTumbler(ctx, c, box.x + box.w - 62, box.y + box.h - 24, {
      w: 76, h: 96, col, fizz, t, cloudy: !fizz,
    });
    pill(ctx, c, result, box.x + 22, box.y + box.h - 40, { bg: c.warning, size: 15, align: 'left' });
    if (extra) pill(ctx, c, extra, box.x + 22, box.y + 48, { bg: c.s1, size: 14, align: 'left' });
  }

  // Beat 2: the whole bench again, small, and the recipe.
  _titrate(ctx, c, t) {
    const s = Math.max(0, this._runAt);
    const frac = Math.min(1, s / (RUN_S - 0.6));
    const excess = -FLICK + frac * (FLICK + 0.4);
    const m = L.mini;
    ctx.save();
    ctx.translate(m.tx, m.ty);
    ctx.scale(m.s, m.s);
    drawStand(ctx, c);
    drawBurette(ctx, c, { ml: frac * END_ML, labels: false });
    drawFalling(ctx, c, { pouring: s < RUN_S - 0.9, pourT: t % GAP, left: 3 });
    drawFlask(ctx, c, { col: indColour(c, excess, t), t, ripple: s < RUN_S - 0.9 ? 1 : 0 });
    ctx.restore();
    pill(ctx, c, '100 million x', LAY.rigX * m.s + m.tx, 116, { bg: c.s1, size: 14 });

    const k = L.work;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'the exact drop', k.x + 14, k.y, { bg: c.accent, size: 14, align: 'left' });
    cardText(ctx, c, k.x + 16, 110, 'the indicator flips', { size: 14, col: c.labelMuted });
    const bx = k.x + 16, bw = 190, by = 124;
    rr(ctx, bx, by + 4, bw, 30, 8);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, bx, by, bw, 30, 8);
    ctx.fillStyle = indColour(c, excess, t);
    ctx.fill();
    if (s > RUN_S - 1.0) {
      const q = popAt(s, RUN_S - 0.9);
      if (q) pill(ctx, c, '24.00 ml', k.x + k.w - 16, by + 15, { bg: c.good, size: 20, display: true, align: 'right', ...q });
    }
    rule(ctx, c, k.x + 16, 172, k.x + k.w - 16);
    cardText(ctx, c, k.x + 16, 194, `${BASE_M.toFixed(3)} x 24.00 = 4.80 mmol`, { size: 14 });
    cardText(ctx, c, k.x + 16, 220, `in ${ACID_ML.toFixed(1)} ml of acid`, { size: 14, col: c.labelMuted });
    cardText(ctx, c, k.x + 16, 258, 'acid', { size: 15 });
    cardText(ctx, c, k.x + k.w - 16, 258, '0.24 mol/L', { size: 24, display: true, align: 'right', col: c.good });
    rule(ctx, c, k.x + 16, 282, k.x + k.w - 16);
    cardText(ctx, c, k.x + 16, 310, 'one hydroxide per hydrogen', { size: 14 });

    // Book I's balance, for the same job
    drawBalanceIcon(ctx, c, 300, 410, 1.5);
    pill(ctx, c, 'like Ajji\'s balance', 400, 372, { bg: c.wood, size: 15, align: 'left' });
    pill(ctx, c, 'a colour, not a pan', 400, 404, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  // Beat 3: the takeaway, with the cast of ions, water and salt.
  _nail(ctx, c, t) {
    const inP = { x: 24, y: 150, w: 270, h: 200 };
    const outP = { x: 306, y: 150, w: 270, h: 200 };
    drawCard(ctx, c, inP.x, inP.y, inP.w, inP.h);
    pill(ctx, c, 'what goes in', inP.x + 14, inP.y, { bg: c.accent, size: 14, align: 'left' });
    drawCard(ctx, c, outP.x, outP.y, outP.w, outP.h);
    pill(ctx, c, 'what is made', outP.x + 14, outP.y, { bg: c.accent, size: 14, align: 'left' });

    drawIon(ctx, c, 100, 250, 'h', 30);
    cardText(ctx, c, 159, 250, '+', { size: 22, display: true });
    drawIon(ctx, c, 218, 250, 'o', 28);
    pill(ctx, c, 'acid', 100, 310, { bg: c.s6, size: 15 });
    pill(ctx, c, 'base', 218, 310, { bg: c.s7, size: 15 });

    drawWater(ctx, c, 410, 246, 0.95, t, 'happy');
    drawIon(ctx, c, 498, 250, 'na', 24);
    drawIon(ctx, c, 548, 250, 'cl', 24);
    pill(ctx, c, 'water', 410, 310, { bg: c.glass, size: 15 });
    pill(ctx, c, 'a salt', 522, 310, { bg: c.s5, size: 15 });

    drawKabir(ctx, c, 628, 414, 0.42, 'proud', t);
    pill(ctx, c, 'Kabir', 628, 350, { bg: c.s4, size: 14 });

    pill(ctx, c, 'acid + base \u2192 water + a salt', 340, 96, {
      bg: c.accent, size: 17, display: true, ...(popAt(this.age, 0.1) || {}),
    });
    pill(ctx, c, 'the exact drop', 180, 462, { bg: c.s5, size: 15, ...(popAt(this.age, 0.5) || {}) });
    pill(ctx, c, 'how strong the acid was', 500, 462, { bg: c.good, size: 15, ...(popAt(this.age, 0.8) || {}) });
  }
}
