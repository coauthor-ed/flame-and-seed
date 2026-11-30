/**
 * SealedJarScene (preset: dark-labelled) - blk-l05-10-05-s04 (explain). The
 * same bench, read as a labelled diagram: the two halves of the loop, the two
 * stores and how long each lasts, the four fuels a leaf's sugar becomes, and
 * the world running down.
 *
 * Beats (splitSteps() counts 4, one per paragraph):
 *   0 Loop   - respiration downhill in every cell, photosynthesis uphill in the
 *              green ones, and the three cuts at the top of the loop. "Break
 *              the loop" takes the light, the carbon dioxide and the green
 *              cells away one at a time; what is left is a slow fire eating
 *              the plant's store.
 *   1 Stores - the oxygen as an old bank balance, the food as a daily wage, on
 *              one shared clock. "Spend the balance" empties the wage in two
 *              seconds and the balance is still almost full.
 *   2 Fuels  - the diya's oil, a peanut, coal and petrol, each with how long
 *              ago a leaf made it. Tap a card to light it; light all four.
 *   3 Down   - cut the leaves: the Earth's two stores on a log-year axis. The
 *              food is gone in the fifth year and the air runs on for 4300.
 *
 * Canvas: the loop cards are the same apparatus as the other preset, the fire
 * eats a store as the cut lands, and the fuels and the globe all need drawn
 * bodies rather than tables. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, alpha, mix, darken, lighten, drawWall, drawShelf, rr, ellipse, leader } from '../shared/StoryKit.js';
import {
  EARTH_FOOD_YEARS, EARTH_AIR_YEARS, EARTH_SUGAR_GT, EARTH_O2_GT, CLOCK_JUMP,
  EarthModel, drawPlant, drawGlobe, drawMolGlyph, drawDiya, drawPeanut, drawPowerStation,
  drawFuelPump, drawGauge, drawLogCard, drawYearAxis, drawYearLane, makeAxis, gt, drawEarthPanel,
} from './SealedJarKit.js';

const S_LOOP = 0, S_STORES = 1, S_FUELS = 2, S_DOWN = 3;
const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];

/** The two halves of the loop, drawn the same way on every beat that shows them. */
const CARD_A = { x: 24, y: 88, w: 300, h: 132 };
const CARD_B = { x: 356, y: 88, w: 300, h: 132 };
const EARTH_AXIS = makeAxis(62, 618, 476);
const FUELS = [
  { id: 'diya', name: "the diya's oil", age: 'this season' },
  { id: 'peanut', name: 'a peanut', age: 'this season' },
  { id: 'coal', name: 'a power station', age: '300 million years' },
  { id: 'petrol', name: 'a car', age: '100 million years' },
];

/** How long each machine runs, in seconds. */
const FIRE_S = 6.4, SPEND_S = 8.6, CUT_S = 9.6;
const SPEND_FOOD = 2.6;          // the wage empties early; the bank does not
// the two years the store rows and cards are written in, read off the kit, so a
// card can never say one number while the lane beside it says another
const foodYear = `year ${EARTH_FOOD_YEARS}`;
const airYear = `year ${EARTH_AIR_YEARS}`;

export class SealedJarSceneDarkLabelled extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Respiration runs downhill in every cell, using sugar and oxygen to make carbon dioxide and water, and ' +
    'photosynthesis runs the other way, in the light and only in green cells. Cut the light, or the ' +
    'carbon dioxide, or the green cells, and what is left is a slow fire burning down through the stores. The ' +
    'oxygen in the air is a bank balance of 1 190 000 gigatonnes, about 4300 years of breathing; the carbon in ' +
    'living things, counted as sugar, is a daily wage of 1250 gigatonnes, about five years, and it stops the day ' +
    'the leaves stop. A diya\'s oil, a peanut, coal in a power station and petrol in a car are all sugar a leaf ' +
    'made and something stored, some of it 300 million years ago. On a log-year axis, the food runs out in the ' +
    'fifth year and the air runs on for four thousand three hundred.';

  static CONTROLS = [
    { type: 'button', id: 'fire', label: 'Break the loop' },
    { type: 'button', id: 'spend', label: 'Spend the balance' },
    { type: 'button', id: 'diya', label: 'Light them all' },
    { type: 'button', id: 'cut', label: 'Cut the leaves' },
  ];

  constructor(container, config) {
    super(container, config);
    this._t = 0;              // seconds into the machine on this beat
    this._go = false;         // this beat's machine is going
    this._store = 100;        // the plant's store on beat 0, in per cent
    this._cut = -1;           // which of the three cuts has landed
    this._food = 1;           // beat 1: both stores, as fractions
    this._air = 1;
    this._lit = {};           // beat 2: which fuels are alight
    this._earth = new EarthModel();
    this._rows = [];
    this._found = -1;         // beat 1: when the learner saw the wage run out
    this._cheered = false;
  }

  // -- beats ------------------------------------------------------------------------
  enter(stage) {
    this._go = false;
    this._t = 0;
    this._cut = -1;
    this._store = 100;
    this._food = 1;
    this._air = 1;
    this._rows = [];
    this._found = -1;
    this._cheered = false;
    this._lit = {};
    this._earth.reset();
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    const want = { fire: S_LOOP, spend: S_STORES, diya: S_FUELS, cut: S_DOWN }[id];
    return want != null && this.stage !== want;
  }
  isControlDisabled() {
    return this._go;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'fire') { this._go = true; this._t = 0; this._cheered = false; }
    else if (id === 'spend') { this._go = true; this._t = 0; this._found = -1; this._cheered = false; }
    else if (id === 'diya') { this._lightAll(); this._go = false; }
    else if (id === 'cut') { this._go = true; this._t = 0; this._cheered = false; this._earth.reset(); }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_FUELS) {
      if (p.y < 84 || p.y > 392) return;
      const i = p.y > 236 ? 1 : 0;
      const j = p.x < 330 ? 0 : 1;
      this._light(FUELS[i * 2 + j].id);
      return;
    }
    if (this.stage === S_LOOP) { this._go = true; this._t = 0; this._cheered = false; }
    else if (this.stage === S_STORES) { this._go = true; this._t = 0; this._found = -1; this._cheered = false; }
    else if (this.stage === S_DOWN) { this._go = true; this._t = 0; this._cheered = false; this._earth.reset(); }
    this.requestUiUpdate?.();
  }

  _light(id) {
    if (this._lit[id]) return;
    this._lit[id] = true;
    this._go = false;
    const n = FUELS.filter((f) => this._lit[f.id]).length;
    this._rows = [{ text: 'lit so far', n: `${n} of 4`, col: this.colors?.s2 }];
    if (n === 4 && !this._cheered) {
      this._cheered = true;
      this._go = true;
      this._t = 0.0001;
      this.celebrate(340, 210, 30);
    }
    this.requestUiUpdate?.();
  }

  _lightAll() { for (const f of FUELS) this._lit[f.id] = true; }

  update(d) {
    if (!this._go) return;
    this._t += d;
    if (this.stage === S_LOOP) this._fireStep();
    else if (this.stage === S_STORES) this._spendStep(d);
    else if (this.stage === S_DOWN) this._cutStep(d);
  }

  _fireStep() {
    const cuts = [FIRE_S * 0.16, FIRE_S * 0.44, FIRE_S * 0.72];
    this._cut = -1;
    for (let i = 0; i < 3; i++) if (this._t >= cuts[i]) this._cut = i;
    // each cut takes a third of what is left: a slow fire, not a bang
    const done = this._cut + 1;
    this._store = 100 * Math.pow(0.72, done);
    this._go = this._t < FIRE_S;
    if (this._go) return;
    this._rows = [
      { text: 'light, CO2, green cells', n: 'cut', col: this.colors.warning },
      { text: 'store left', n: `${Math.round(this._store)}%`, col: this.colors.bad },
    ];
  }

  _spendStep(d) {
    const t = this._t;
    this._food = Math.max(0, 1 - t / SPEND_FOOD);
    this._air = Math.max(0, 1 - Math.max(0, t - SPEND_FOOD) / (SPEND_S - SPEND_FOOD));
    if (this._found < 0 && this._food <= 0) {
      this._found = this.age;
      this._rows = [{ text: 'the food is gone', n: foodYear, col: this.colors.warning }];
      this.celebrate(174, 200, 26);
    }
    if (this._found >= 0 && this._air > 0) {
      this._rows = [
        { text: 'the food is gone', n: foodYear, col: this.colors.warning },
        { text: 'oxygen left in the air', n: '99%', col: this.colors.s1 },
      ];
    }
    this._go = t < SPEND_S;
    if (this._go) return;
    this._rows = [
      { text: 'the food is gone', n: foodYear, col: this.colors.warning },
      { text: 'the oxygen is gone', n: airYear, col: this.colors.bad },
    ];
  }

  _cutStep(d) {
    const ev = this._earth.step(d);
    if (ev === 'food' && this._cheered) {
      this._cheered = false;
      this.celebrate(340, 210, 28);
    }
    if (ev === 'food') { this._cheered = true; }
    this._go = !this._earth.over;
  }

  busy() {
    return this._go;
  }

  // -- draw -------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LOOP) this._drawLoop(ctx, c, t);
    else if (this.stage === S_STORES) this._drawStores(ctx, c, t);
    else if (this.stage === S_FUELS) this._drawFuels(ctx, c, t);
    else this._drawDown(ctx, c, t);
  }

  /** The two halves of the loop: the same two cards, the same row of molecules. */
  _drawEquations(ctx, c, t) {
    const rows = [
      {
        card: CARD_A, chip: 'every cell', chipCol: c.s6, y: 150,
        left: ['sugar', 'o2'], arrow: 'down', right: ['co2', 'h2o'],
      },
      {
        card: CARD_B, chip: 'green cells, in light', chipCol: c.good, y: 150,
        left: ['co2', 'h2o'], arrow: 'up', right: ['sugar', 'o2'],
      },
    ];
    for (const r of rows) {
      rr(ctx, r.card.x, r.card.y + 4, r.card.w, r.card.h, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, r.card.x, r.card.y, r.card.w, r.card.h, 11);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      pill(ctx, c, r.chip, r.card.x + r.card.w / 2, r.card.y + 24, { bg: r.chipCol, size: 15 });
      const mid = r.card.x + r.card.w / 2;
      drawMolGlyph(ctx, c, r.left[0], r.card.x + 66, r.y, 1.05);
      ctx.beginPath();
      ctx.moveTo(r.card.x + 88, r.y);
      ctx.lineTo(r.card.x + 96, r.y);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.labelMuted;
      ctx.stroke();
      drawMolGlyph(ctx, c, r.left[1], r.card.x + 114, r.y, 0.9);
      // the arrow between the halves
      ctx.beginPath();
      if (r.arrow === 'down') {
        ctx.moveTo(mid + 16, r.y - 26);
        ctx.lineTo(mid + 16, r.y + 20);
      } else {
        ctx.moveTo(mid + 16, r.y + 26);
        ctx.lineTo(mid + 16, r.y - 20);
      }
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.strokeStyle = r.arrow === 'down' ? c.bad : c.good;
      ctx.stroke();
      ctx.beginPath();
      const ay = r.arrow === 'down' ? r.y + 26 : r.y - 26;
      ctx.moveTo(mid + 10, ay - 8);
      ctx.lineTo(mid + 16, ay);
      ctx.lineTo(mid + 22, ay - 8);
      ctx.lineWidth = 3;
      ctx.strokeStyle = r.arrow === 'down' ? c.bad : c.good;
      ctx.stroke();
      drawMolGlyph(ctx, c, r.right[0], r.card.x + r.card.w - 114, r.y, 0.9);
      ctx.beginPath();
      ctx.moveTo(r.card.x + r.card.w - 96, r.y);
      ctx.lineTo(r.card.x + r.card.w - 88, r.y);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.labelMuted;
      ctx.stroke();
      drawMolGlyph(ctx, c, r.right[1], r.card.x + r.card.w - 66, r.y, 0.9);
    }
  }

  /** Beat 0: the loop, the three cuts, and the slow fire left eating the store. */
  _drawLoop(ctx, c, t) {
    this._drawEquations(ctx, c, t);
    const closed = this._cut < 0;
    pill(ctx, c, closed ? 'a closed loop' : 'the loop is cut', 340, 244,
      { bg: closed ? c.good : c.bad, size: 15 });
    if (closed) {
      // the two-way arrow between the cards
      leader(ctx, 330, 216, 350, 216, alpha(c.good, 0.9));
      leader(ctx, 350, 232, 330, 232, alpha(c.good, 0.9));
    }
    drawShelf(ctx, c, 26, 294, 402);
    drawPlant(ctx, c, 140, 380, 1.15, {
      leaves: this._cut >= 2 ? 0.5 : 1,
      store: this._store / 100,
      dead: false,
      t,
    });
    // the slow fire eating the store, once a cut has landed
    if (this._cut >= 0) {
      const f = 0.5 + 0.5 * Math.sin(t * 7);
      pill(ctx, c, 'a slow fire', 250, 296, { bg: c.flame, size: 14, scale: 1 + 0.03 * f });
    }
    const cuts = ['no light', 'no carbon dioxide', 'no green cells'];
    for (let i = 0; i < 3; i++) {
      const on = this._cut >= i;
      const y = 288 + i * 38;
      const box = pill(ctx, c, cuts[i], 320, y, { bg: on ? c.bad : c.labelMuted, size: 14, align: 'left' });
      if (on) {
        // a cross straight through the label: the input is gone
        const x0 = box.x0 + 12, x1 = box.x0 + box.w - 12;
        ctx.beginPath();
        ctx.moveTo(x0, y - 6);
        ctx.lineTo(x1, y + 6);
        ctx.moveTo(x1, y - 6);
        ctx.lineTo(x0, y + 6);
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = c.bgDeep;
        ctx.stroke();
      }
    }
    drawGauge(ctx, c, 20, 430, 260, { label: 'plant store', k: this._store / 100, col: c.s3 });
    drawLogCard(ctx, c, 300, 400, 356, 'what was taken away', this._rows);
    if (!this._go && this._cut < 0) {
      pill(ctx, c, 'break the loop', 170, 476, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beat 1: the same clock, two stores, wildly different times. */
  _drawStores(ctx, c, t) {
    const cols = [
      { x: 24, title: 'the food', sub: 'a daily wage', k: this._food, col: c.s3, big: gt(EARTH_SUGAR_GT), end: foodYear },
      { x: 356, title: 'the air', sub: 'a bank balance', k: this._air, col: c.s1, big: gt(EARTH_O2_GT), end: airYear },
    ];
    for (const col of cols) {
      rr(ctx, col.x, 92 + 4, 300, 208, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, col.x, 88, 300, 208, 11);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      pill(ctx, c, col.title, col.x + 150, 112, { bg: col.col, size: 15 });
      pill(ctx, c, col.sub, col.x + 150, 142, { bg: c.labelMuted, size: 14 });
      // the big number, drawn untransformed so it stays legible to the checks
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 30, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(col.big, col.x + 150, 196);
      const barW = 240, barX = col.x + 30;
      rr(ctx, barX, 226, barW, 22, 11);
      ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.35);
      ctx.fill();
      if (col.k > 0.004) {
        const fw = Math.max(12, barW * col.k);
        rr(ctx, barX, 224, fw, 22, 11);
        ctx.fillStyle = darken(col.col, 0.3);
        ctx.fill();
        rr(ctx, barX, 222, fw, 22, 11);
        ctx.fillStyle = col.col;
        ctx.fill();
      }
      const done = col.k <= 0.004;
      pill(ctx, c, done ? col.end : 'same clock', col.x + 150, 272, { bg: done ? c.bad : c.labelMuted, size: 14 });
    }
    drawLogCard(ctx, c, 162, 336, 356, 'one clock', this._rows);
    if (!this._go && this._found < 0) {
      pill(ctx, c, 'spend the balance', 340, 470, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._found >= 0) {
      const p = popAt(this.age - this._found, 0);
      if (p) pill(ctx, c, 'the wage stops; the bank does not', 340, 470, { bg: c.warning, size: 15, ...p });
    }
  }

  /** Beat 2: four stores of leaf-sugar, each one lit by the learner. */
  _drawFuels(ctx, c, t) {
    for (let i = 0; i < 4; i++) {
      const f = FUELS[i];
      const x = i % 2 === 0 ? 20 : 340, y = i < 2 ? 88 : 244;
      const lit = !!this._lit[f.id];
      rr(ctx, x, y + 4, 320, 144, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x, y, 320, 144, 11);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = lit ? c.warning : alpha(c.stroke, 0.8);
      ctx.lineWidth = lit ? 3 : 2;
      ctx.stroke();
      const cx = x + 62, cy = y + 72;
      if (f.id === 'diya') drawDiya(ctx, c, cx, cy + 10, 0.9, lit, t);
      else if (f.id === 'peanut') drawPeanut(ctx, c, cx, cy, 0.9);
      else if (f.id === 'coal') drawPowerStation(ctx, c, cx, cy - 4, 0.72, lit, t);
      else drawFuelPump(ctx, c, cx, cy, 0.78, lit, t);
      pill(ctx, c, f.name, x + 122, y + 52, { bg: lit ? c.flame : c.s3, size: 15, align: 'left' });
      pill(ctx, c, f.age, x + 122, y + 96, { bg: c.labelMuted, size: 14, align: 'left' });
      if (lit) pill(ctx, c, 'burning', x + 264, y + 124, { bg: c.flame, size: 14 });
    }
    const n = FUELS.filter((f) => this._lit[f.id]).length;
    drawLogCard(ctx, c, 162, 420, 356, 'leaf-sugar, stored', this._rows);
    if (n < 4) {
      pill(ctx, c, 'tap a card to light it', 340, 486, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const p = popAt(this.age, 0);
      if (p) pill(ctx, c, 'all four: sugar a leaf made', 340, 486, { bg: c.warning, size: 15, ...p });
    }
  }

  /** Beat 3: cut the leaves, and watch the two stores on a log-year axis. */
  _drawDown(ctx, c, t) {
    this._drawEquations(ctx, c, t);
    const m = this._earth;
    const green = m.green;
    drawEarthPanel(ctx, c, t, { x: 168, y: 296, r: 56, green, dead: m.dead, sun: -1, plinth: true });
    pill(ctx, c, green > 0.5 ? 'leaves working' : 'leaves cut', 168, 386, {
      bg: green > 0.5 ? c.good : c.bad, size: 14,
    });
    const chips = [
      { text: 'carbon: through a leaf', bg: c.s3, y: 276 },
      { text: 'oxygen: from water', bg: c.s1, y: 316 },
      { text: 'food first', bg: c.warning, y: 356 },
      { text: 'air last', bg: c.accent, y: 396 },
    ];
    chips.forEach((ch, i) => {
      const p = popAt(this.age, 0.3 + i * 0.15);
      if (p) pill(ctx, c, ch.text, 470, ch.y, { bg: ch.bg, size: 15, ...p });
    });
    drawYearLane(ctx, c, 420, EARTH_FOOD_YEARS, m.year, c.s3, 'food', EARTH_AXIS);
    drawYearLane(ctx, c, 448, EARTH_AIR_YEARS, m.year, c.s1, 'air', EARTH_AXIS);
    drawYearAxis(ctx, c, m.year, { ax: EARTH_AXIS, cursorCol: c.accent });
    if (!this._go && !m.ev.food) {
      pill(ctx, c, 'cut the leaves', 470, 240, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (m.fast) {
      pill(ctx, c, `clock \u00d7${CLOCK_JUMP} faster`, 470, 240, { bg: c.warning, size: 14 });
    }
  }
}
