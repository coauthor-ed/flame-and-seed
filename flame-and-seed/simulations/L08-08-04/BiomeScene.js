/**
 * BiomeScene - blk-l08-08-04-s02 (observe). Ajji's four hidden places: read one
 * place's rain and heat, mark what you think grows there, then reveal it and
 * see whether the community you imagined is the one that lives there.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens   - the Lens card: real climate numbers and real plants and animals,
 *              but the leaf speeds are estimates.
 *   1 Place 1- the Thar's numbers: 158 mm a year, 42 C in May, sandy soil.
 *   2 Place 2- the Ghats': 3 m of rain in four months, warm all year, red soil.
 *   3 Place 3- the Himalaya's: 1 220 mm half snow, -12 C on a winter night.
 *   4 Place 4- the Sundarbans': 2 060 mm a year, salt water twice a day.
 *   Each of those four beats is the learner's: mark the three rows, then Reveal.
 *
 * Canvas: the reveal grows a landscape in, the tide moves, rain falls and snow
 * drifts, so the community arriving is motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, mix, darken, rr, drawCard } from '../shared/StoryKit.js';
import { BIOMES, ROWS, readings, drawVignette, drawClimate, Predict, markChip } from './BiomeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_PLACE = 1;

// The board, in the 680 x 520 design space.
const STRIP = { y: 42, h: 98, w: 156, gap: 10, x0: 13 };
const NAME_Y = 154;
const CLIMATE = { x: 13, y: 172, w: 417, h: 172 };
const READING = { x: 442, y: 172, w: 225, h: 172 };
const CARD = { x: 13, y: 356, w: 654, h: 126 };
const HEAD_Y = 370;
const ROW_Y = [406, 434, 462];
const FOOT_Y = 500;
const REVEAL_S = 3.4;
const WIN_S = 2.4;

export class BiomeScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Four hidden places in India. One: almost no rain, 42 degrees in May, sandy soil - 158 millimetres of rain a ' +
    'year. Small spiny producers with deep roots, leaves shed in drought, and litter so dry it barely rots. Two: ' +
    'three metres of rain in four months, warm all year, thin red soil - producers in layers thirty metres tall, ' +
    'leaves kept all year, and a leaf gone in weeks. Three: cold winters below zero, thin soil, short summers - ' +
    '1 220 millimetres a year, half of it snow, producers low on a mat, growth stopping in winter, and litter ' +
    'piling up as peat. Four: salt water twice a day, warm mud - mangroves that stand on stilts and keep the salt ' +
    'out at the root, leaves kept all year, litter gone in months.';

  static CONTROLS = [
    { type: 'select', id: 'place', label: 'Place:',
      options: BIOMES.map((b, i) => ({ value: String(i), label: b.place })) },
    { type: 'button', id: 'reveal', label: 'Reveal' },
    { type: 'button', id: 'again', label: 'Predict again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pred = new Predict(ROWS);
    this._picks = BIOMES.map(() => [-1, -1, -1]);
    this._place = 0;
    this._shown = [-1, -1, -1, -1];       // -1 not yet revealed, else seconds since
    this._score = 0;
    this._won = -1;
    this._pred.pick = this._picks[0];
  }

  enter(stage) {
    if (stage >= S_PLACE) this._setPlace(Math.min(3, stage - S_PLACE));
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        rr(g, x - 17, y - 11, 34, 22, 6);
        g.fillStyle = mix(c.bgDeep, c.s1, 0.65);
        g.fill();
        g.fillStyle = mix(c.bgDeep, c.s1, 0.18);
        g.fillRect(x - 12, y + 1, 4, 8);
        g.fillRect(x - 5, y - 4, 4, 13);
        g.fillRect(x + 2, y + 1, 4, 8);
      }, text: 'rain and heat: real numbers', sub: 'month by month, for the place' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 5, y, 7, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
        g.beginPath(); g.arc(x + 7, y + 3, 5, 0, Math.PI * 2); g.fillStyle = mix(c.s3, c.bgDeep, 0.3); g.fill();
      }, text: 'the plants and animals are real', sub: 'drawn as they really grow' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill();
        g.strokeStyle = c.bgDeep; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x, y + 5); g.stroke();
      }, text: 'leaf speeds are estimates', sub: 'from field studies, not measured here' },
    ];
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden() { return this.stage < S_PLACE; }
  isControlDisabled() { return this._shown[this._place] >= 0 && this._shown[this._place] < REVEAL_S; }
  getControlValue(id) { return id === 'place' ? String(this._place) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'place') this._setPlace(Number(value) | 0);
    else if (id === 'reveal') this._reveal();
    else if (id === 'again') { this._picks[this._place] = [-1, -1, -1]; this._pred.pick = this._picks[this._place]; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage < S_PLACE) return;
    const i = this._hitPlace(p);
    if (i >= 0) { this._setPlace(i); return; }
    if (this._shown[this._place] >= 0) return;
    const hit = this._pred.hitTest(p);
    if (hit) this._pred.choose(hit.row, hit.opt);
  }

  /** Move to a place, keeping any marks the learner already made there. */
  _setPlace(i) {
    const n = Math.max(0, Math.min(3, i | 0));
    this._place = n;
    this._pred.pick = this._picks[n];
    this.requestUiUpdate?.();
  }

  _hitPlace(p) {
    for (let i = 0; i < 4; i++) {
      const bx = STRIP.x0 + i * (STRIP.w + STRIP.gap);
      const lift = i === this._place ? 5 : 0;
      if (p.x >= bx && p.x <= bx + STRIP.w && p.y >= STRIP.y - lift && p.y <= STRIP.y + STRIP.h + 8) return i;
    }
    return -1;
  }

  _reveal() {
    if (this._shown[this._place] >= 0 || !this._pred.complete()) return;
    this._shown[this._place] = 0;
    const b = BIOMES[this._place];
    for (let r = 0; r < ROWS.length; r++) if (this._pred.pick[r] === b.a[r]) this._score++;
    if (this._shown.every((v) => v >= 0) && this._won < 0) this._won = 0;
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    for (let i = 0; i < 4; i++) {
      if (this._shown[i] >= 0) this._shown[i] = Math.min(REVEAL_S, this._shown[i] + d);
    }
    if (this._won === 0) {
      this.celebrate(STRIP.x0 + 1.5 * (STRIP.w + STRIP.gap) + STRIP.w / 2, STRIP.y + 40, 34);
      this._won = 0.001;
      this.requestUiUpdate?.();
    }
    if (this._won > 0) this._won = Math.min(WIN_S, this._won + d);
  }

  busy() {
    if (this._won > 0) return this._won < WIN_S;
    const a = this._shown[this._place];
    return a >= 0 && a < REVEAL_S;
  }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    // Under the open Lens card the board shows its four empty panels and no
    // text at all: a chip behind the card would become the card's own text box.
    if (this.stage === S_LENS) {
      this._drawStrip(ctx, c, t, true);
      return;
    }
    pill(ctx, c, 'four places in India', 16, 24, { bg: c.s2, size: 15, align: 'left' });
    const done = this._shown.filter((v) => v >= 0).length;
    pill(ctx, c, done < 4 ? 'names hidden until you reveal' : 'four places, four dials', 664, 24,
      { bg: done < 4 ? c.s5 : c.good, size: 14, align: 'right', ...(this._won > 0 ? popAt(this._won, 0) : null) });
    this._drawStrip(ctx, c, t, false);
    drawClimate(ctx, c, BIOMES[this._place], CLIMATE, t);
    this._drawReadings(ctx, c);
    this._drawPredict(ctx, c);
    this._drawFoot(ctx, c, t);
  }

  _drawStrip(ctx, c, t, bare) {
    BIOMES.forEach((b, i) => {
      const bx = STRIP.x0 + i * (STRIP.w + STRIP.gap);
      const on = i === this._place;
      const lift = on ? 5 : 0;
      const age = this._shown[i];
      const k = age < 0 ? 0 : Math.min(1, age / (REVEAL_S * 0.7));
      rr(ctx, bx, STRIP.y - lift + 4, STRIP.w, STRIP.h, 9);
      ctx.fillStyle = darken(c.bgSurface, 0.4);
      ctx.fill();
      drawVignette(ctx, c, b, { x: bx, y: STRIP.y - lift, w: STRIP.w, h: STRIP.h }, t, k);
      if (on) {
        rr(ctx, bx, STRIP.y - lift, STRIP.w, STRIP.h, 9);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (bare) return;
      if (age < 0) {
        pill(ctx, c, b.place, bx + STRIP.w / 2, NAME_Y, { bg: c.s5, size: 14 });
        if (on) {
          // a stamp in the corner, so the silhouette below it still reads
          pill(ctx, c, '?', bx + 26, STRIP.y - lift + 22,
            { bg: c.accent, size: 26, scale: 1 + 0.04 * Math.sin(t * 4) });
        }
      } else {
        const p = popAt(age, REVEAL_S * 0.55);
        pill(ctx, c, b.name, bx + STRIP.w / 2, NAME_Y, { bg: c[b.col], size: 14, ...(p || {}) });
      }
    });
  }

  _drawReadings(ctx, c) {
    drawCard(ctx, c, READING.x, READING.y, READING.w, READING.h);
    const q = popAt(this.age, 0.2) || {};
    readings(BIOMES[this._place]).forEach((txt, i) => {
      pill(ctx, c, txt, READING.x + READING.w / 2, READING.y + 28 + i * 44,
        { bg: i === 1 ? c.warning : c.s1, size: 14, ...q });
    });
    const done = this._shown.filter((v) => v >= 0).length;
    const txt = done < 4 ? `revealed ${done} of 4` : `4 of 4  .  ${this._score} of 12 right`;
    pill(ctx, c, txt, READING.x + READING.w / 2, READING.y + 156,
      { bg: done === 4 ? c.good : c.accent, size: 14 });
  }

  _drawPredict(ctx, c) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'your prediction', CARD.x + 16, HEAD_Y, { bg: c.s2, size: 15, align: 'left' });
    this._pred.layout(CARD.x + 16, ROW_Y);
    const b = BIOMES[this._place];
    const done = this._shown[this._place] >= 0;
    for (const row of this._pred.geom) {
      pill(ctx, c, row.r.q, row.lab.x0, row.y, { bg: c.s7, size: 14, align: 'left' });
      row.opts.forEach((o, i) => {
        const picked = this._pred.pick[row.ri] === i;
        const right = b.a[row.ri] === i;
        const bg = done ? (right ? c.good : picked ? c.bad : c.s5) : (picked ? c.warning : c.s5);
        const box = pill(ctx, c, o.text, o.x, o.y, { bg, size: 14, align: 'left' });
        if (done) markChip(ctx, box, { good: c.good, bad: c.bad, tick: right });
      });
    }
  }

  _drawFoot(ctx, c, t) {
    const b = BIOMES[this._place];
    const age = this._shown[this._place];
    if (age < 0) {
      const msg = this._pred.complete() ? 'press Reveal' : 'tap a chip in each row';
      pill(ctx, c, msg, 340, FOOT_Y, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
      return;
    }
    let x = 16;
    b.detail.forEach((txt, i) => {
      const p = popAt(age, REVEAL_S * 0.6 + i * 0.3);
      if (!p) return;
      x += pill(ctx, c, txt, x, FOOT_Y, { bg: c.s3, size: 14, align: 'left', ...p }).w + 8;
    });
  }
}
