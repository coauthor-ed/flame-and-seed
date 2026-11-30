/**
 * TitrationScene - blk-l03-07-03-s02 (observe). Ajji's titration bench: 20 ml
 * of acid of unknown strength with a few drops of indicator, a burette of base
 * of known strength, and the magnified cut-away of what is really happening in
 * the flask. Add the base ten drops at a time, switch to one drop when the
 * colour flickers, stop on the drop that makes the colour hold, read the
 * burette, and work out how strong the acid was.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens     - the burette, flask and indicator are real; a drawn drop is
 *                five real ones; the cut-away is a hundred million times bigger.
 *   1 Set up   - the bench: the flask's 20 ml of acid (strength ?), the
 *                burette's 0.200 mol/L, and the instruction to add base.
 *   2 Titrate  - the learner pours. The indicator runs red to flickering to
 *                blue-green; the cut-away's hydrogen ions run out; stopping on
 *                the drop that makes the colour hold is the whole skill.
 *   3 Read it  - the burette reading, then the recipe: one hydroxide per
 *                hydrogen, so 0.200 x 24.00 gives the acid's 0.24 mol/L.
 *   4 Three    - do it three times; the readings agree to within a drop and
 *                still give the same two decimals.
 *
 * Canvas: drops falling, the indicator changing, the ion crowd thinning out and
 * water molecules appearing are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, mix, darken, rr, leader } from '../shared/StoryKit.js';
import {
  Mix, LAY, DROP_ML, TEN_ML, ACID_ML, BASE_M, FLICK, TRIAL_HOLD, ACID_KEY, BASE_KEY, meniscusY,
  indColour, indState, dropsToMl, mlStr, acidFrom, drawStand, drawBurette, drawFalling,
  drawFlask, drawCutaway, drawMark, cardText, rule,
} from './TitrationKit.js';

const S_LENS = 0, S_SETUP = 1, S_TITRATE = 2, S_READ = 3, S_THREE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_TITRATE, dwellMs: null }],
  [{ idx: S_READ, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
];

/** Which of the three trials is being run: the late read is the third one. */
const holdFor = (n) => TRIAL_HOLD[Math.min(TRIAL_HOLD.length - 1, n)];

export class TitrationScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only a pour moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A titration on Ajji\'s bench. The flask holds 20 millilitres of acid of unknown strength with cabbage ' +
    'indicator, red; the burette holds base of 0.200 moles per litre. Add the base ten drops at a time: the ' +
    'magnified cut-away shows the hydrogen ions being used up and water molecules appearing, and near the end ' +
    'the indicator flickers between red and blue-green. Switch to one drop at a time and stop on the drop that ' +
    'makes the colour hold. The burette reads 24.00 millilitres. One hydroxide per hydrogen, so 0.200 times ' +
    '24.00 is 4.80 millimoles, and 20.0 millilitres of acid holding 4.80 millimoles is 0.24 moles per litre. ' +
    'Three trials read 24.00, 24.00 and 24.25 millilitres: they agree to within a drop, and all three give ' +
    '0.24 to two decimals.';

  static CONTROLS = [
    { type: 'button', id: 'ten', label: 'Add ten drops' },
    { type: 'button', id: 'one', label: 'Add one drop' },
    { type: 'button', id: 'cut', label: 'Cut-away' },
    { type: 'button', id: 'read', label: 'Read the burette' },
    { type: 'button', id: 'compute', label: 'Use the recipe' },
    { type: 'button', id: 'again', label: 'New trial' },
  ];

  constructor(container, config) {
    super(container, config);
    this._mix = new Mix(holdFor(0));
    this._trials = [];        // good readings, ml
    this._result = null;      // { ml, ok, over } of the trial just finished
    this._shownC = null;      // the concentration the learner worked out
    this._cut = true;
    this._endAt = -1;         // seconds since the trial ended (drives the pops)
    this._readAt = -1;        // seconds since the burette was read
    this._computeAt = -1;
    this._cheered = false;
    this._threeCheered = false;
  }

  // -- The Lens honesty card -----------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 5, y - 18, 10, 36, 5);
          g.fillStyle = mix(c.bgSurface, c.glass, 0.3);
          g.fill();
          rr(g, x - 5, y - 2, 10, 20, 5);
          g.fillStyle = c.s7;
          g.fill();
        },
        text: 'burette, flask, indicator: real',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.ellipse(x, y + 3, 9, 12, 0, 0, Math.PI * 2);
          g.fillStyle = darken(c.s7, 0.3);
          g.fill();
          g.beginPath();
          g.ellipse(x, y, 9, 12, 0, 0, Math.PI * 2);
          g.fillStyle = c.s7;
          g.fill();
        },
        text: 'one drop here: 0.25 ml',
        sub: 'a real burette drop is 0.05 ml',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 17, 0, Math.PI * 2);
          g.fillStyle = mix(c.wood, c.bgSurface, 0.3);
          g.fill();
          g.beginPath();
          g.arc(x, y, 12, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgDeep, c.glass, 0.2);
          g.fill();
          g.beginPath();
          g.arc(x - 3, y + 2, 4, 0, Math.PI * 2);
          g.fillStyle = c.s6;
          g.fill();
        },
        text: 'the cut-away: 100 million x',
        sub: 'ions drawn as bright balls',
      },
    ];
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    // A beat reached directly must show its own titration: a fresh flask
    // whenever the last one has not been finished.
    if (!this._result) this._mix = new Mix(holdFor(this._trials.length));
    this._endAt = this._result ? 0 : -1;
    this._readAt = this._readAt < 0 ? -1 : 0;
    this._computeAt = this._shownC == null ? -1 : 0;
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'ten' || id === 'one') return !(st === S_SETUP || st === S_TITRATE || st === S_THREE);
    if (id === 'cut') return false;
    if (id === 'read') return !this._result || !(st === S_TITRATE || st === S_READ || st === S_THREE);
    if (id === 'compute') return !this._result?.ok || this._shownC != null || !(st === S_READ || st === S_THREE);
    if (id === 'again') return !this._result;
    return false;
  }

  isControlDisabled(id) {
    if (this._mix.pouring) return id !== 'again';
    if (id === 'ten' || id === 'one') return !!this._mix.done;
    return false;
  }

  getControlValue(id) { return id === 'cut' ? this._cut : undefined; }

  onControlChange(id) {
    this.animateFor?.();          // the host grants 8 s too; a pour must not wait for it
    if (!this._guard(id)) return;
    if (id === 'ten') this._add(TEN_ML / DROP_ML);
    else if (id === 'one') this._add(1);
    else if (id === 'cut') this._cut = !this._cut;
    else if (id === 'read') this._readAt = 0;
    else if (id === 'compute') this._compute();
    else if (id === 'again') this._newTrial();
    this.requestUiUpdate?.();
  }

  _add(n) {
    if (!this._mix.addDrops(n)) return;
  }

  _newTrial() {
    this._result = null;
    this._endAt = -1;
    this._readAt = -1;
    this._mix = new Mix(holdFor(this._trials.length));
    this.requestUiUpdate?.();
  }

  _compute() {
    if (this._shownC != null || !this._result?.ok) return;   // a spoiled reading is never reported
    this._shownC = Math.round(acidFrom(this._result.ml) * 100) / 100;
    this._computeAt = 0;
    if (!this._cheered) {
      this._cheered = true;
      this.celebrate(LAY.card.x + LAY.card.w / 2, 300, 30);
    }
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    const ev = this._mix.step(d);
    if (ev === 'done') {
      const m = this._mix;
      this._result = m.done === 'end'
        ? { ml: dropsToMl(m.endDrops), ok: true, over: 0 }
        : { ml: dropsToMl(m.endDrops), ok: false, over: m.overMl };
      if (m.done === 'end' && this._trials.length < 3) this._trials.push(dropsToMl(m.endDrops));
      this._endAt = 0;
      if (this._trials.length === 3 && this._cheered && !this._threeCheered) {
        this._threeCheered = true;
        this.celebrate(LAY.card.x + 60, 150, 18);
      }
      this.requestUiUpdate?.();
    }
    if (this._endAt >= 0) this._endAt += d;
    if (this._readAt >= 0) this._readAt += d;
    if (this._computeAt >= 0) this._computeAt += d;
  }

  busy() { return this._mix.pouring; }

  // -- Pointer: a tap on the flask is one drop, a tap on the window is the lid ---

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (this._hitWindow(p)) { this._cut = !this._cut; this.requestUiUpdate?.(); return; }
    if (this._hitFlask(p)) this._add(1);
  }

  _hitWindow(p) {
    const { cx, cy, r } = LAY.win;
    return Math.hypot(p.x - cx, p.y - cy) <= r + 6;
  }

  _hitFlask(p) {
    return Math.abs(p.x - LAY.rigX) < LAY.halfBase + 8 && p.y > LAY.mouthY - 10 && p.y < LAY.baseY + 10;
  }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 400, LAY.shelfY);
    this._bench(ctx, c, t);
    // The Lens card opens on the bare bench: no other text behind it.
    if (this.stage === S_LENS) return;
    this._flaskCard(ctx, c);
    this._buretteCard(ctx, c);
    this._window(ctx, c, t);
    this._record(ctx, c);
    this._chips(ctx, c, t);
  }

  _bench(ctx, c, t) {
    const m = this._mix;
    const labels = this.stage !== S_LENS;
    drawStand(ctx, c);
    drawBurette(ctx, c, { ml: m.drops ? m.ml : 0, labels, t });
    drawFalling(ctx, c, m, t);
    drawFlask(ctx, c, {
      col: indColour(c, m.excess, t),
      t,
      ripple: m.pouring ? 1 : 0,
    });
  }

  _flaskCard(ctx, c) {
    const k = LAY.flaskCard;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'flask', k.x + 14, k.y, { bg: c.accent, size: 14, align: 'left' });
    cardText(ctx, c, k.x + 16, k.y + 40, `acid ${ACID_ML.toFixed(1)} ml`);
    cardText(ctx, c, k.x + 16, k.y + 62, 'strength: ?', { size: 14, col: c.warning });
  }

  _buretteCard(ctx, c) {
    const k = LAY.buretteCard;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'burette', k.x + 14, k.y, { bg: c.accent, size: 14, align: 'left' });
    cardText(ctx, c, k.x + 16, k.y + 40, `base ${BASE_M.toFixed(3)} mol/L`);
    cardText(ctx, c, k.x + 16, k.y + 62, 'strength: known', { size: 14, col: c.labelMuted });
  }

  _window(ctx, c, t) {
    const counts = this._mix.counts();
    drawCutaway(ctx, c, { ...counts, t, show: this._cut });
    pill(ctx, c, this._cut ? '100 million x' : 'cut-away: shut', LAY.win.cx, LAY.win.cy - LAY.win.r - 2, {
      bg: this._cut ? c.s1 : c.labelMuted, size: 14,
    });
    if (!this._cut) return;
    pill(ctx, c, 'hydrogen ion', 24, LAY.legendY, { bg: c.s6, size: 14, align: 'left' });
    pill(ctx, c, 'hydroxide ion', 152, LAY.legendY, { bg: c.s7, size: 14, align: 'left' });
    if (counts.made > 0) {
      pill(ctx, c, `water: ${counts.made}`, 24, LAY.legendY2, { bg: c.glass, size: 14, align: 'left' });
    }
  }

  /** The right-hand card: three trials, the colour, the reading, the recipe. */
  _record(ctx, c) {
    const k = LAY.card;
    const res = this._result;
    const m = this._mix;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'your readings', k.x + 14, k.y, { bg: c.accent, size: 14, align: 'left' });

    for (let i = 0; i < 3; i++) {
      const y = LAY.rowY[i];
      cardText(ctx, c, k.x + 16, y, `trial ${i + 1}`, { size: 14, col: c.labelMuted });
      if (this._trials[i] != null) {
        cardText(ctx, c, k.x + k.w - 18, y, mlStr(this._trials[i]), { size: 16, align: 'right' });
        drawMark(ctx, c, k.x + k.w - 132, y, true, 7);
      } else {
        cardText(ctx, c, k.x + k.w - 18, y, '- - -', { size: 16, align: 'right', col: c.labelMuted });
      }
    }
    rule(ctx, c, k.x + 16, 174, k.x + k.w - 16);

    // The colour the whole beat is about, big enough to read at a glance.
    cardText(ctx, c, k.x + 16, 196, 'the indicator', { size: 14, col: c.labelMuted });
    cardText(ctx, c, k.x + k.w - 18, 196, indState(m.excess), {
      size: 15, align: 'right',
      col: m.excess <= -FLICK ? c[ACID_KEY] : m.excess >= 0 ? c[BASE_KEY] : c.s5,
    });
    const bw = k.w - 32, bx = k.x + 16, by = 212;
    rr(ctx, bx, by + 4, bw, 28, 8);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, bx, by, bw, 28, 8);
    ctx.fillStyle = indColour(c, m.excess, this.clock);
    ctx.fill();
    rule(ctx, c, k.x + 16, 264, k.x + k.w - 16);

    if (!res) {
      // No end point yet: the burette's own running reading, so the card is
      // never a blank box while the learner works.
      cardText(ctx, c, k.x + 16, 292, m.drops ? `so far ${mlStr(m.ml)}` : 'no end point yet', { size: 16 });
      if (m.drops) {
        cardText(ctx, c, k.x + 16, 322, 'flicker, then hold', { size: 14, col: c.labelMuted });
        leader(ctx, k.x, 292, LAY.rigX + 22, meniscusY(m.ml), c.accent, 0.9);
      }
      this._spread(ctx, c, k);
      return;
    }
    if (this._readAt < 0) {
      cardText(ctx, c, k.x + 16, 292, 'not read yet', { size: 14, col: c.labelMuted });
      this._spread(ctx, c, k);
      return;
    }
    // the reading, then the recipe
    cardText(ctx, c, k.x + 16, 292, `read ${mlStr(res.ml)}`, { size: 18, display: true });
    leader(ctx, k.x, 292, LAY.rigX + 22, meniscusY(res.ml), c.accent, 0.95);
    if (this._shownC == null) {
      cardText(ctx, c, k.x + 16, 322, 'recipe: one hydroxide per hydrogen', { size: 14, col: c.labelMuted });
      this._spread(ctx, c, k);
      return;
    }
    cardText(ctx, c, k.x + 16, 322, `${BASE_M.toFixed(3)} x ${res.ml.toFixed(2)} = ${(BASE_M * res.ml).toFixed(2)} mmol`, { size: 14 });
    cardText(ctx, c, k.x + 16, 350, 'acid', { size: 15 });
    const q = popAt(this._computeAt, 0);
    cardText(ctx, c, k.x + k.w - 18, 350, `${this._shownC.toFixed(2)} mol/L`, {
      size: 24, display: true, align: 'right', col: c.good,
    });
    if (q) pill(ctx, c, 'to two decimals', k.x + k.w - 18, 380, { bg: c.good, size: 14, align: 'right', ...q });
    else if (this.stage === S_THREE && this._trials.length === 3) this._spread(ctx, c, k);
    else if (this._shownC != null) cardText(ctx, c, k.x + 16, 380, 'to two decimals', { size: 14, col: c.good });
  }

  /** Three trials in: how far apart they are, which is one drop. */
  _spread(ctx, c, k) {
    if (this.stage !== S_THREE || this._trials.length !== 3) return;
    const lo = Math.min(...this._trials), hi = Math.max(...this._trials);
    cardText(ctx, c, k.x + 16, 380, `spread ${(hi - lo).toFixed(2)} ml: one drop`, { size: 14, col: c.good });
  }

  /** State chips on the bench, and the one hint the learner needs. */
  _chips(ctx, c, t) {
    const m = this._mix;
    const res = this._result;
    const pulse = 1 + 0.05 * Math.sin(t * 5);

    // what the colour is doing, under the flask
    const state = m.done === 'end' ? 'base' : indState(m.excess);
    const stCol = state === 'acid' ? c.s6 : state === 'base' ? c.s7 : c.s5;
    pill(ctx, c, state, LAY.rigX, LAY.stripY, { bg: stCol, size: 15 });

    if (res) {
      if (res.ok) {
        const q = popAt(this._endAt, 0);
        pill(ctx, c, `end point: ${mlStr(res.ml)}`, LAY.rigX, LAY.verdictY, { bg: c.good, size: 16, ...(q || {}) });
      } else {
        const q = popAt(this._endAt, 0);
        pill(ctx, c, `${res.over.toFixed(2)} ml past the end`, LAY.rigX, LAY.verdictY, { bg: c.bad, size: 15, ...(q || {}) });
      }
    }
    // Three trials done: the spread, and the fact that it does not move the answer.
    if (this.stage === S_THREE && this._trials.length === 3 && !res) {
      const lo = Math.min(...this._trials), hi = Math.max(...this._trials);
      pill(ctx, c, `spread ${(hi - lo).toFixed(2)} ml: one drop`, LAY.rigX, LAY.verdictY, { bg: c.good, size: 15 });
      pill(ctx, c, 'all three: 0.24 mol/L', 656, LAY.stripY, { bg: c.good, size: 15, align: 'right' });
    }

    if ((this.stage === S_SETUP || this.stage === S_TITRATE) && !res && m.drops === 0 && !m.pouring) {
      pill(ctx, c, 'add ten drops', 656, LAY.stripY, { bg: c.accent, size: 15, align: 'right', scale: pulse });
    }
    if (this.stage === S_TITRATE && !res && m.drops > 0 && !m.pouring) {
      pill(ctx, c, 'watch the colour', 656, LAY.stripY, { bg: c.accent, size: 15, align: 'right' });
    }
    if (res && this._readAt < 0 && this.stage !== S_LENS && this.stage !== S_SETUP) {
      pill(ctx, c, res.ok ? 'read the burette' : 'that one is spoiled', 656, LAY.stripY, {
        bg: res.ok ? c.accent : c.warning, size: 15, align: 'right', scale: pulse,
      });
    }
    if (res && this._readAt >= 0 && this._shownC == null && this.stage === S_READ) {
      pill(ctx, c, 'use the recipe', 656, LAY.stripY, { bg: c.accent, size: 15, align: 'right', scale: pulse });
    }
    if (this.stage === S_THREE && this._trials.length < 3) {
      pill(ctx, c, res ? 'new trial' : `trial ${this._trials.length + 1} of 3`, 656, LAY.stripY, {
        bg: c.accent, size: 15, align: 'right', scale: res ? pulse : 1,
      });
    }
  }
}
