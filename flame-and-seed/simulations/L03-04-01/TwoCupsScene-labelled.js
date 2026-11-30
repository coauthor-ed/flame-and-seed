/**
 * TwoCupsScene-labelled - blk-l03-04-01-s04 (explain). The same two cups, one
 * paragraph at a time: heat arriving, the same heat in both cups, what ten
 * degrees costs, the three claims the slide bolds, and the three consequences
 * the last paragraph names.
 *
 * Beats (splitSteps counts 6):
 *   0 Heat      - the run plays once by itself; orange chevrons ride into the
 *                 cups and the card names the two things the paragraph separates.
 *   1 Same heat - the same 8.4 kJ in both, two temperature rises drawn to scale,
 *                 and the cut-aways jiggling at their own rates for ever.
 *   2 Define    - one gram by one degree, per substance: the specific heat.
 *                 The card names the two names, specific and whole-sample.
 *   3 Capacity  - what ten degrees costs, as four bars. Compare water with one
 *                 of the other three and the ratio pops.
 *   4 The claim - heat on the move, temperature the jiggle, water a lot of heat.
 *   5 Why       - the hot-water bag, the sea against the sand, Chennai by the
 *                 sea. The time-of-day control flips the last two together.
 *
 * Canvas: the two cut-aways never stop jiggling at their own temperatures, and
 * that is the paragraph's own point, so this one is CONTINUOUS. Labels only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawCard, drawShelf, drawWall, font, alpha, mix, darken, lighten, rr, ellipse, leader,
} from '../shared/StoryKit.js';
import {
  T0, CUP_G, FLUIDS, LAY, TwoCups, Cutaway, tenDegKJ, fluidCol,
  drawCup, drawBurner, drawHeatArrows, drawThermo, drawCutaway, drawBar,
} from './TwoCupsKit.js';

const S_HEAT = 0, S_SAME = 1, S_DEFINE = 2, S_RATIO = 3, S_CLAIM = 4, S_WHY = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_HEAT, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
  [{ idx: S_DEFINE, dwellMs: null }],
  [{ idx: S_RATIO, dwellMs: null }],
  [{ idx: S_CLAIM, dwellMs: null }],
  [{ idx: S_WHY, dwellMs: null }],
];

const DEG = '\u00b0';
const BARS = ['water', 'alcohol', 'oil', 'sand'];
const MAX_KJ = tenDegKJ('water', CUP_G);
const CMPS = [
  { value: 'none', label: 'nobody' },
  { value: 'oil', label: 'oil' },
  { value: 'alcohol', label: 'alcohol' },
  { value: 'sand', label: 'sand' },
];
const WHENS = [{ value: 'noon', label: 'noon' }, { value: 'midnight', label: 'midnight' }];
// Sea and sand at noon and at midnight: sand swings hard, the sea barely moves.
const DAY = {
  noon: { sand: 52, sea: 29, delhi: 42, chennai: 33 },
  midnight: { sand: 24, sea: 28, delhi: 20, chennai: 27 },
};

export class TwoCupsSceneLabelled extends StoryScene {
  static CONTINUOUS = true;    // the two cut-aways jiggle at their own temperatures for ever: that IS the claim
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two cups, one paragraph at a time. Heat is energy on the move into the cup; temperature is how hard the ' +
    'particles jiggle once it arrives, and the two are not the same thing. Both cups get the same 8.4 kilojoules, ' +
    'and the oil rises 44 degrees while the water rises 20. Warming 100 grams by ten degrees costs water 4.2 ' +
    'kilojoules, alcohol 2.4, oil 1.9 and sand 0.8. That is why a hot-water bag holds its heat for an hour, why ' +
    'the sea is cooler than the sand at noon and warmer at midnight, and why Chennai stays milder than Delhi.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run both cups' },
    { type: 'select', id: 'cmp', label: 'Water against:', options: CMPS },
    { type: 'select', id: 'when', label: 'Time of day:', options: WHENS },
  ];

  constructor(container, config) {
    super(container, config);
    this._cups = new TwoCups();
    this._leftCut = new Cutaway({ x0: LAY.slots[0].cutX0, y0: LAY.cutTop, x1: LAY.slots[0].cutX1, y1: LAY.cutBot, seed: 11 });
    this._rightCut = new Cutaway({ x0: LAY.slots[1].cutX0, y0: LAY.cutTop, x1: LAY.slots[1].cutX1, y1: LAY.cutBot, seed: 29 });
    this._cmp = 'none';
    this._when = 'noon';
    this._seen = new Set();
    this._found = false;
  }

  enter(stage) {
    const cups = this._cups;
    cups.reset('water', 'oil', CUP_G, 1);
    this._auto = -1;
    this._endAge = -1;
    if (stage === S_HEAT) {
      this._auto = 1.1;                    // beat 0 shows the run the paragraph describes
    } else {
      // Reached directly (a resumed lesson): show the finished comparison.
      cups.energy = cups.target;
      cups.started = true;
      cups.done = true;
      this._endAge = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'run') return !(st === S_HEAT || st === S_SAME || st === S_CLAIM);
    if (id === 'cmp') return st !== S_RATIO;
    if (id === 'when') return st !== S_WHY;
    return true;
  }

  isControlDisabled(id) { return id === 'run' && this._cups.running; }

  getControlValue(id) {
    if (id === 'cmp') return this._cmp;
    if (id === 'when') return this._when;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'run') { this._cups.start(); this._endAge = -1; }
    else if (id === 'cmp') {
      this._cmp = value;
      if (value !== 'none') this._seen.add(value);
      if (this._seen.size >= 3 && !this._found) { this._found = true; this.celebrate(340, 470); }
    } else if (id === 'when') this._when = value;
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._auto >= 0) {
      this._auto -= d;
      if (this._auto <= 0) { this._auto = -1; this._cups.start(); this._endAge = -1; }
    }
    if (this._cups.step(d) === 'done') this._endAge = 0;
    if (this._endAge >= 0) this._endAge += d;
  }

  busy() { return this._auto >= 0 || this._cups.running; }

  // -- Draw ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_RATIO) { this._drawBars(ctx, c, t); return; }
    if (this.stage === S_WHY) { this._drawWhy(ctx, c, t); return; }
    this._drawCups(ctx, c, t);
  }

  /** The frame the three cup beats share. */
  _drawCups(ctx, c, t) {
    const st = this.stage;
    const cups = this._cups;
    const heat = cups.running;
    drawShelf(ctx, c, 16, 452, LAY.shelfY);
    for (let i = 0; i < 2; i++) {
      const slot = LAY.slots[i];
      const f = i === 0 ? cups.left : cups.right;
      const T = i === 0 ? cups.tL() : cups.tR();
      drawBurner(ctx, c, slot.cx, LAY.shelfY - 4, 1, t);
      drawCup(ctx, c, { cx: slot.cx, top: LAY.cupTop, bot: LAY.cupBot, w: LAY.cupW, g: CUP_G, f, T, t });
      drawHeatArrows(ctx, c, slot.cx, LAY.shelfY - 10, LAY.cupBot - 26, t + i * 1.7, heat || st !== S_HEAT);
      drawThermo(ctx, c, slot.thermoX, LAY.thermoTop, LAY.thermoBot, T);
      const cut = i === 0 ? this._leftCut : this._rightCut;
      drawCutaway(ctx, c, { x0: slot.cutX0, y0: LAY.cutTop, x1: slot.cutX1, y1: LAY.cutBot }, cut, T, f, t);
      pill(ctx, c, FLUIDS[f].label, slot.cx, 458, { bg: fluidCol(c, f), size: 14 });
      if (this._endAge >= 0) {
        const q = popAt(this._endAge, 0.1 + i * 0.12);
        if (q) pill(ctx, c, `${Math.round(T / 5) * 5} ${DEG}C`, slot.thermoX, 60, { bg: c.accent, size: 15, ...q });
      }
    }
    pill(ctx, c, this._phase(), 30, 28, { bg: heat ? c.flame : c.s5, size: 14, align: 'left' });
    if (st === S_HEAT) this._heatChips(ctx, c);
    if (st === S_SAME) this._sameChips(ctx, c);
    if (st === S_DEFINE) this._defineChips(ctx, c);
    if (st === S_CLAIM) this._claimChips(ctx, c);
    this._sideCard(ctx, c);
  }

  // -- beat 2: what a gram and a degree cost ----------------------------------

  _defineChips(ctx, c) {
    const h = popAt(this.age, 0.5);
    if (!h) return;
    pill(ctx, c, 'one gram', 132, 500, { bg: c.water, size: 14, ...h });
    pill(ctx, c, 'one degree', 366, 500, { bg: c.s2, size: 14, ...h });
  }

  _phase() {
    if (this._auto >= 0) return 'setting up';
    if (this._cups.running) return 'flame on';
    return this._endAge >= 0 ? 'run finished' : 'ready';
  }

  // -- beat 0: heat is not temperature ---------------------------------------

  _heatChips(ctx, c) {
    const h = popAt(this.age, 0.9);
    if (!h) return;
    const a = pill(ctx, c, 'heat', 249, 258, { bg: c.flame, size: 15, ...h });
    leader(ctx, 249, a.y0 - 2, 249, LAY.cupBot + 4, c.flame, 0.8);
    const b = pill(ctx, c, 'temperature', 132, 500, { bg: c.s1, size: 15, ...h });
    leader(ctx, 132, b.y0 - 2, 132, LAY.cutBot + 4, c.s1, 0.8);
  }

  // -- beat 1: the same heat, two different rises ----------------------------

  _sameChips(ctx, c) {
    const h = popAt(this.age, 0.5);
    if (!h) return;
    pill(ctx, c, 'same heat', 249, 258, { bg: c.s2, size: 15, ...h });
    pill(ctx, c, 'jiggles less', 132, 500, { bg: c.s1, size: 14, ...h });
    pill(ctx, c, 'jiggles more', 366, 500, { bg: c.s2, size: 14, ...h });
  }

  // -- beat 4: the three claims ----------------------------------------------

  _claimChips(ctx, c) {
    const h = popAt(this.age, 0.6);
    if (!h) return;
    pill(ctx, c, 'water: needs a lot', 132, 500, { bg: c.water, size: 14, ...h });
    pill(ctx, c, 'the oil went up', 366, 500, { bg: c.s2, size: 14, ...h });
  }

  // -- the right-hand card, one per beat -------------------------------------

  _sideCard(ctx, c) {
    const h = LAY.rec;
    if (this.stage === S_HEAT) {
      this._cardShell(ctx, c, h, 'two names');
      const q = popAt(this.age, 1.1);
      const a = pill(ctx, c, 'heat', h.x + h.w / 2, h.y + 76, { bg: c.flame, size: 15, ...(q || {}) });
      this._notEqual(ctx, c, h.x + h.w / 2, h.y + 118);
      if (q) pill(ctx, c, 'temperature', h.x + h.w / 2, h.y + 162, { bg: c.s1, size: 15, ...q });
      leader(ctx, a.x0 - 4, h.y + 76, 249, 258, c.flame, 0.55);
      pill(ctx, c, 'on the way in', h.x + h.w / 2, h.y + 208, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'the jiggle', h.x + h.w / 2, h.y + 236, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (this.stage === S_SAME) {
      this._cardShell(ctx, c, h, 'both got 8.4 kJ');
      const dl = this._cups.tL() - T0, dr = this._cups.tR() - T0;
      const max = Math.max(dl, dr) || 1;
      [['water', dl], ['oil', dr]].forEach((row, i) => {
        const y = h.y + 76 + i * 56;
        pill(ctx, c, row[0], h.x + 12, y, { bg: fluidCol(c, row[0]), size: 14, align: 'left' });
        drawBar(ctx, c, h.x + 12, y + 18, h.w - 24, 12, row[1] / max, fluidCol(c, row[0]));
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 15);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(`+${Math.round(row[1] / 5) * 5} ${DEG}C`, h.x + h.w - 12, y);
      });
      const q = popAt(this._endAge >= 0 ? this._endAge : this.age, 0.5);
      if (q) pill(ctx, c, `oil: ${(FLUIDS.water.c / FLUIDS.oil.c).toFixed(1)}\u00d7 the rise`, h.x + h.w / 2, h.y + 206, { bg: c.good, size: 14, ...q });
      pill(ctx, c, 'same heat, same grams', h.x + h.w / 2, h.y + 248, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (this.stage === S_DEFINE) {
      this._cardShell(ctx, c, h, 'one gram, one degree');
      const rows = [
        ['water', `${FLUIDS.water.c.toFixed(2)} J`, c.water],
        ['oil', `${FLUIDS.oil.c.toFixed(2)} J`, c.s2],
      ];
      rows.forEach((row, i) => {
        const q = popAt(this.age, 0.4 + i * 0.4);
        if (!q) return;
        pill(ctx, c, row[0], h.x + 12, h.y + 78 + i * 58, { bg: row[2], size: 14, align: 'left' });
        pill(ctx, c, row[1], h.x + h.w - 12, h.y + 78 + i * 58, { bg: row[2], size: 14, align: 'right', ...q });
      });
      pill(ctx, c, 'up one degree', h.x + h.w / 2, h.y + 202, { bg: c.good, size: 14 });
      const q2 = popAt(this.age, 1.1);
      if (q2) pill(ctx, c, 'the whole cup: capacity', h.x + h.w / 2, h.y + 252, { bg: c.labelMuted, size: 14, ...q2 });
      return;
    }
    // S_CLAIM
    this._cardShell(ctx, c, h, 'the claim');
    const claims = [
      ['heat: on the move', c.flame],
      ['temperature: jiggle', c.s1],
      ['water: needs a lot', c.water],
    ];
    claims.forEach((row, i) => {
      const q = popAt(this.age, 0.5 + i * 0.45);
      if (q) pill(ctx, c, row[0], h.x + h.w / 2, h.y + 80 + i * 58, { bg: row[1], size: 14, ...q });
    });
    pill(ctx, c, 'same 8.4 kJ in both', h.x + h.w / 2, h.y + 268, { bg: c.labelMuted, size: 14 });
    const q = popAt(this.age, 2.1);
    if (q) pill(ctx, c, `100 g, ten ${DEG}C`, h.x + h.w / 2, h.y + 316, { bg: c.labelMuted, size: 14, ...q });
  }

  _cardShell(ctx, c, b, title) {
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, title, b.x + 12, b.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  /** A hand-drawn "these are not the same", because the font has no not-equal glyph. */
  _notEqual(ctx, c, x, y) {
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 7); ctx.lineTo(x + 15, y - 7);
    ctx.moveTo(x - 15, y + 7); ctx.lineTo(x + 15, y + 7);
    ctx.moveTo(x + 10, y - 14); ctx.lineTo(x - 10, y + 14);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.warning;
    ctx.stroke();
  }

  // -- beat 3: what ten degrees costs ----------------------------------------

  _drawBars(ctx, c, t) {
    const b = LAY.counter;
    drawCard(ctx, c, b.x, 14, b.w, 92);
    pill(ctx, c, 'water against', b.x + 12, 34, { bg: c.accent, size: 14, align: 'left' });
    const cmp = this._cmp;
    if (cmp === 'none') {
      pill(ctx, c, 'pick one below', b.x + b.w / 2, 74, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const ratio = MAX_KJ / tenDegKJ(cmp, CUP_G);
      const q = popAt(this.age, 0.2);
      pill(ctx, c, `water: ${ratio.toFixed(1)}\u00d7 ${cmp}`, b.x + b.w / 2, 74, { bg: c.good, size: 15, ...(q || {}) });
    }
    pill(ctx, c, `energy to warm 100 g by 10 ${DEG}C`, 30, 44, { bg: c.s5, size: 15, align: 'left' });
    drawCard(ctx, c, 20, 108, 628, 388);
    const x0 = 150, bw = 390;
    BARS.forEach((f, i) => {
      const y = 132 + i * 76;
      const on = cmp === 'none' || cmp === f;
      const q = popAt(this.age, 0.25 + i * 0.2);
      const w = bw * (tenDegKJ(f, CUP_G) / MAX_KJ);
      pill(ctx, c, FLUIDS[f].label, x0 - 16, y + 4, { bg: fluidCol(c, f), size: 15, align: 'right', alpha: on ? 1 : 0.4 });
      rr(ctx, x0, y + 4, bw, 34, 9);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x0, y, bw, 34, 9);
      ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.18);
      ctx.fill();
      if (q) {
        ctx.save();
        ctx.globalAlpha *= on ? 1 : 0.3;
        rr(ctx, x0 + 3, y + 4, Math.max(10, w), 26, 7);
        ctx.fillStyle = darken(fluidCol(c, f), 0.3);
        ctx.fill();
        rr(ctx, x0 + 3, y, Math.max(10, w), 26, 7);
        ctx.fillStyle = fluidCol(c, f);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = on ? c.label : alpha(c.labelMuted, 0.55);
      ctx.font = font(c, 800, 16);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${tenDegKJ(f, CUP_G).toFixed(1)} kJ`, x0 + w + 14, y + 17);
    });
    const q = popAt(this.age, 1.3);
    if (q) pill(ctx, c, 'water: highest of these', 320, 462, { bg: c.water, size: 15, ...q });
    if (cmp !== 'none' && this._seen.size >= 3) {
      const r = popAt(this.age, 0.6);
      if (r) pill(ctx, c, 'and it barely shows', 320, 462, { bg: c.good, size: 15, ...r });
    }
  }

  // -- beat 5: the three consequences ----------------------------------------

  _drawWhy(ctx, c, t) {
    const d = DAY[this._when];
    pill(ctx, c, 'why it matters', 30, 34, { bg: c.s5, size: 15, align: 'left' });
    [20, 240, 460].forEach((x) => drawCard(ctx, c, x, 62, 200, 384));

    // 1. the hot-water bag
    this._bag(ctx, c, 120, 208);
    pill(ctx, c, '1 hour', 120, 306, { bg: c.s6, size: 15 });
    pill(ctx, c, '70 \u2192 50 \u00b0C', 120, 338, { bg: c.warning, size: 14 });
    pill(ctx, c, 'a lot of water', 120, 370, { bg: c.water, size: 14 });
    pill(ctx, c, 'very little change', 120, 402, { bg: c.good, size: 14 });

    // 2. the sea against the sand
    this._coast(ctx, c, 252, 82, 176, 176, d.sand, d.sea, t, this._when === 'midnight');
    pill(ctx, c, this._when, 340, 306, { bg: c.s2, size: 15 });
    pill(ctx, c, 'sand swings', 340, 340, { bg: c.s2, size: 14 });
    pill(ctx, c, 'sea barely moves', 340, 372, { bg: c.water, size: 14 });

    // 3. Chennai by the sea
    pill(ctx, c, 'Delhi', 527, 104, { bg: c.s6, size: 14 });
    pill(ctx, c, 'Chennai', 613, 104, { bg: c.water, size: 14 });
    const bx = 512, bw = 30;
    const dh = (d.delhi - 15) * 5.2, ch = (d.chennai - 15) * 5.2;
    rr(ctx, bx, 292 - dh + 4, bw, dh, 8);
    ctx.fillStyle = darken(c.s6, 0.3);
    ctx.fill();
    rr(ctx, bx, 292 - dh, bw, dh, 8);
    ctx.fillStyle = c.s6;
    ctx.fill();
    rr(ctx, bx + 76, 292 - ch + 4, bw, ch, 8);
    ctx.fillStyle = darken(c.water, 0.3);
    ctx.fill();
    rr(ctx, bx + 76, 292 - ch, bw, ch, 8);
    ctx.fillStyle = c.water;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(492, 296); ctx.lineTo(660, 296);
    ctx.lineWidth = 3;
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.stroke();
    pill(ctx, c, `${d.delhi} ${DEG}C`, bx + 15, 322, { bg: c.s6, size: 14 });
    pill(ctx, c, `${d.chennai} ${DEG}C`, bx + 101, 322, { bg: c.water, size: 14 });
    pill(ctx, c, 'inland', bx + 15, 368, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'coast', bx + 101, 368, { bg: c.labelMuted, size: 14 });
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'milder by the sea', 560, 406, { bg: c.good, size: 14, ...q });
  }

  _bag(ctx, c, x, y) {
    const col = mix(c.s6, c.bgSurface, 0.25);
    rr(ctx, x - 50, y - 60 + 4, 100, 118, 25);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, x - 50, y - 60, 100, 118, 25);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - 24, y - 20, 11, 28, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    rr(ctx, x - 15, y - 76, 30, 20, 7);
    ctx.fillStyle = darken(c.waste, 0.3);
    ctx.fill();
    rr(ctx, x - 15, y - 80, 30, 20, 7);
    ctx.fillStyle = c.waste;
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const bx = x - 22 + i * 22, by = y + 8 + (i % 2) * 16;
      ctx.beginPath();
      ctx.arc(bx, by + 3, 10, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.bgDeep, 0.2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, c.water, 0.55);
      ctx.fill();
      ellipse(ctx, bx - 3, by - 3, 3.5, 2, -0.5);
      ctx.fillStyle = lighten(c.water, 0.45);
      ctx.fill();
    }
  }

  _coast(ctx, c, x, y, w, h, sand, sea, t, night = false) {
    const sandY = y + 62;
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = mix(c.bgDeep, c.glass, 0.16);
    ctx.fill();
    ctx.save();
    rr(ctx, x, y, w, h, 10);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(x, sandY);
    for (let i = 0; i <= 4; i++) ctx.lineTo(x + w * (i / 4), sandY + 3 * Math.sin(t * 2 + i));
    ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
    ctx.fillStyle = c.water;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y + 46);
    ctx.lineTo(x + w, y + 46);
    ctx.lineTo(x + w, sandY + 2);
    ctx.lineTo(x, sandY + 2);
    ctx.closePath();
    ctx.fillStyle = c.s2;
    ctx.fill();
    // A sun with its rays out by day; a bare moon at midnight, same disc, no rays.
    const sx = x + w - 34;
    ctx.beginPath();
    ctx.arc(sx, y + 22, 12, 0, Math.PI * 2);
    ctx.fillStyle = night ? lighten(c.glass, 0.45) : c.warning;
    ctx.fill();
    if (night) {
      // A crescent bitten out of the disc, so it cannot read as a small sun.
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, y + 22, 12, 0, Math.PI * 2);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(sx + 8, y + 16, 11, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.glass, 0.16);
      ctx.fill();
      ctx.restore();
    } else {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(sx + (i - 2.5) * 5, y + 36);
        ctx.lineTo(sx + (i - 2.5) * 5, y + 40 + (i % 2) * 3);
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = c.warning;
        ctx.stroke();
      }
    }
    ctx.restore();
    // two little thermometers standing on the sand
    [[sand, x + 40, c.s2], [sea, x + 132, c.water]].forEach((r) => {
      const top = y + 62, bot = y + 102;
      rr(ctx, r[1] - 6, top + 3, 12, bot - top + 4, 6);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, r[1] - 6, top, 12, bot - top + 4, 6);
      ctx.fillStyle = mix(c.bgSurface, c.glass, 0.2);
      ctx.fill();
      const ty = bot - ((r[0] - 10) / 50) * (bot - top);
      rr(ctx, r[1] - 3, ty, 6, bot - ty, 3);
      ctx.fillStyle = r[2];
      ctx.fill();
      pill(ctx, c, `${r[0]} ${DEG}C`, r[1], bot + 20, { bg: r[2], size: 14 });
    });
  }
}
