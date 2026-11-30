/**
 * SealedJarScene (preset: labelled) - blk-l05-10-04-s03 (explain). The same
 * sealed jar as the observe slide, replayed one paragraph at a time: the gases
 * hold steady, then fall, then saw-tooth, then sit at their lowest at dawn with
 * only the plant inside. The last two beats put the two halves of the loop side
 * by side, as the sugars and gases themselves rather than as sentences.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lamp on    - the plant's making meets both breathings; nothing moves.
 *   1 Lamp off   - oxygen falls, carbon dioxide rises, and the air goes bad.
 *   2 Cycle      - down all night, back up by dusk; the chart saw-tooths.
 *   3 No snail   - the oxygen is at its lowest at dawn, and only the plant is there.
 *   4 Two ways   - sugar and oxygen give carbon dioxide and water, downhill; the
 *                  other way round, uphill on light, in the green ones.
 *   5 One loop   - one is the other reversed, and the jar is the loop in a bottle.
 *
 * Canvas: the jar fills and empties, gas dots cross the open air, and the last
 * two beats draw the two equations as molecules. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard, mix, darken, alpha } from '../shared/StoryKit.js';
import {
  JarModel, GasFlow, JAR, jarCols, O2_MAX,
  drawJarRoom, drawJarShadow, drawLamp, jarLight, drawPlant, drawSnail, drawJarBase,
  drawJarGlass, gasBar, stripChart, speciesToken, fatArrow, drawSlope, chipRow, lifeChips,
} from './SealedJarKit.js';

const S_ON = 0, S_OFF = 1, S_CYCLE = 2, S_NOSNAIL = 3, S_TWO = 4, S_LOOP = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_ON, dwellMs: null }],
  [{ idx: S_OFF, dwellMs: null }],
  [{ idx: S_CYCLE, dwellMs: null }],
  [{ idx: S_NOSNAIL, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_LOOP, dwellMs: null }],
];

/** What each paragraph sets up: the lamp, who is in the jar, how long, how fast. */
const SETUP = {
  [S_ON]: { lamp: 'on', snail: true, days: 10, dayS: 0.62 },
  [S_OFF]: { lamp: 'off', snail: true, days: 26, dayS: 0.26 },
  [S_CYCLE]: { lamp: 'cycle', snail: true, days: 14, dayS: 0.62 },
  [S_NOSNAIL]: { lamp: 'cycle', snail: false, days: 14, dayS: 0.62 },
  [S_TWO]: { lamp: 'cycle', snail: true, days: 14, dayS: 0.62 },
  [S_LOOP]: { lamp: 'cycle', snail: true, days: 14, dayS: 0.62 },
};
const LAMP_SHORT = { on: 'lamp: on', off: 'lamp: off', cycle: 'lamp: 12 h' };

const PLANT_AT = { x: 192, y: 360 };
const BUD = { x: 196, y: 272 };
const SNAIL_IN = { x: 126, y: 396 };
const SNAIL_OUT = { x: 46, y: 398 };
const O2_PATH = { x0: BUD.x, y0: BUD.y, x1: SNAIL_IN.x, y1: SNAIL_IN.y - 12, bow: 92, sway: -14 };
const CO2_PATH = { x0: SNAIL_IN.x, y0: SNAIL_IN.y - 12, x1: BUD.x, y1: BUD.y, bow: 148, sway: 24 };

// The cards down the right-hand column. Beats 0-3 read the air; 4-5 the two halves.
const GAS_CARD = { x: 336, y: 54, w: 320, h: 196 };
const STRIP = { x: 336, y: 262, w: 320, h: 138 };
const PLOT = { x: 350, y: 290, w: 292, h: 92 };
const EQ_A = { x: 336, y: 54, w: 320, h: 196 };
const EQ_B = { x: 336, y: 262, w: 320, h: 196 };

export class SealedJarSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives this preset no Lens card
  static ARIA_LABEL =
    'The same sealed jar, replayed. With the lamp always on the gases do not move and both live. With the lamp ' +
    'off, oxygen falls and carbon dioxide rises; the snail goes first, on about day thirteen, and the plant follows ' +
    'on about day twenty-four. On a twelve-hour lamp the oxygen drops all night and comes back by dusk. With the ' +
    'snail taken out, the oxygen is at its lowest at dawn, because the plant is breathing too. Sugar plus oxygen ' +
    'gives carbon dioxide and water, downhill; carbon dioxide and water plus light give sugar and oxygen, uphill. ' +
    'One is the other reversed, and together they close a loop.';

  static CONTROLS = [
    { type: 'select', id: 'lamp', label: 'Lamp:', options: [
      { value: 'on', label: 'always on' },
      { value: 'off', label: 'always off' },
      { value: 'cycle', label: 'on a 12-hour cycle' },
    ] },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new JarModel(SETUP[S_ON]);
    this._flow = new GasFlow(11);
    this._hold = {};
    this._verdictAge = -1;
    this._foundAge = -1;
  }

  // -- setup and controls ------------------------------------------------------------

  enter(stage) {
    const s = SETUP[stage] ?? SETUP[S_ON];
    this._m = new JarModel(s);
    this._flow.reset();
    this._hold = {};
    this._verdictAge = -1;
    this._foundAge = -1;
    this._m.start();          // every paragraph plays once, then the jar rests
  }

  isControlHidden() { return false; }
  isControlDisabled() { return this._m.busy(); }
  getControlValue(id) { return id === 'lamp' ? this._m.lamp : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'lamp') {
      this._m.lamp = value;
      this._m.reset();
      this._m.start();
    } else if (id === 'again') {
      this._m.start();
    }
    this._flow.reset();
    this._hold = {};
    this.requestUiUpdate?.();
  }

  // -- the frame ---------------------------------------------------------------------

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._foundAge >= 0) this._foundAge += d;
    if (this._m.step(d) === 'done') {
      this._verdictAge = 0;
      this.celebrate(48, 250, 18);   // beside the jar, clear of the labels it lands on
    }
    // The one moment the lesson is about: the first dawn with only the plant
    // inside, when the oxygen is at its lowest. Gated on day 4.25 (a dawn by
    // construction) and once only, because 'the clock reads dawn' is a window
    // far too narrow to be caught.
    if (this.stage === S_NOSNAIL && this._foundAge < 0 && this._m.day > 4.25) {
      this._foundAge = 0;
      this.celebrate(300, 300, 24);
    }
    if (this._m.busy() || this._flow.count() > 0) {
      const going = this._m.busy();
      const o2r = going && this._m.lit() ? Math.min(9, this._m.making() * 4.5) : 0;
      const co2r = going ? Math.min(9, this._m.burning() * 4.5) : 0;
      this._flow.step(d, o2r > 0.2 ? o2r : 0, co2r, O2_PATH, CO2_PATH, !this._m.lit());
    }
  }

  busy() { return this._m.busy() || this._flow.count() > 0; }

  _holdText(key, make) {
    const h = this._hold;
    const now = this.clock;
    const cur = h[key];
    if (cur && now - cur.at < 1) return cur.text;
    const text = make();
    if (!cur || cur.text !== text) h[key] = { text, at: now };
    else cur.at = now;
    return text;
  }

  // -- drawing -----------------------------------------------------------------------

  draw(ctx, c, t) {
    const m = this._m, cols = jarCols(c);
    const lit = m.lit();
    const out = !m.snailIn;
    const equations = this.stage >= S_TWO;

    drawJarRoom(ctx, c);
    drawLamp(ctx, c, lit, m.hour());
    drawJarBase(ctx, c, cols);
    this._flow.draw(ctx, c, cols);
    drawPlant(ctx, c, cols, PLANT_AT.x, PLANT_AT.y, m.plantAlive, m.plantStrain(), t, { s: 1.15 });
    if (m.snailAlive) this._bite(ctx, c, cols);
    if (!out) drawSnail(ctx, c, cols, SNAIL_IN.x, SNAIL_IN.y, m.snailAlive, m.strain(), t, { s: 1.2 });
    drawJarGlass(ctx, c, cols);
    if (out) drawSnail(ctx, c, cols, SNAIL_OUT.x, SNAIL_OUT.y, m.snailAlive, m.strain(), t, { s: 1.2 });
    drawJarShadow(ctx, c, 0);
    if (lit) jarLight(ctx, c, 1);

    pill(ctx, c, 'sealed jar', 14, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, LAMP_SHORT[m.lamp], 14, 62, { bg: lit ? c.warning : c.s5, size: 14, align: 'left' });
    if (equations) this._drawEquations(ctx, c, cols, t);
    else { this._drawGases(ctx, c, cols); this._drawStrip(ctx, c, cols); }
    this._drawCallouts(ctx, c, cols, t);
  }

  _bite(ctx, c, cols) {
    const x = 252, y = JAR.soilY - 6;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 13, 7, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = darken(cols.leaf, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y, 13, 7, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = mix(cols.leaf, c.wood, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = cols.soil;
    ctx.fill();
  }

  _drawGases(ctx, c, cols) {
    const m = this._m;
    drawCard(ctx, c, GAS_CARD.x, GAS_CARD.y, GAS_CARD.w, GAS_CARD.h);
    pill(ctx, c, "the jar's air", GAS_CARD.x + 10, GAS_CARD.y + 17, { bg: c.accent, size: 14, align: 'left' });
    const ck = m.clock();
    const day = Math.min(m.days, Math.floor(m.day + 1e-6));
    const when = this._holdText('when', () => (ck ? `day ${day} \u00b7 ${ck}` : `day ${day} of ${m.days}`));
    pill(ctx, c, when, GAS_CARD.x + GAS_CARD.w - 10, GAS_CARD.y + 17,
      { bg: ck === 'dawn' ? c.s5 : cols.o2, size: 14, align: 'right' });
    const gx = GAS_CARD.x + 16, gw = GAS_CARD.w - 32;
    const o2 = this._holdText('o2', () => `${m.o2.toFixed(1)} %`);
    const co2 = this._holdText('co2', () => `${m.co2 < 1 ? m.co2.toFixed(2) : m.co2.toFixed(1)} %`);
    pill(ctx, c, 'oxygen', gx, 104, { bg: cols.o2, size: 14, align: 'left' });
    pill(ctx, c, o2, gx + gw, 104, { bg: mix(c.bgSurface, cols.o2, 0.2), size: 14, align: 'right', ink: c.label });
    gasBar(ctx, c, gx, 120, gw, 20, m.o2 / O2_MAX, cols.o2);
    pill(ctx, c, 'carbon dioxide', gx, 168, { bg: cols.co2, size: 14, align: 'left' });
    pill(ctx, c, co2, gx + gw, 168, { bg: mix(c.bgSurface, cols.co2, 0.2), size: 14, align: 'right', ink: c.label });
    gasBar(ctx, c, gx, 184, gw, 20, m.co2 / O2_MAX, cols.co2);
    // Respiration is the one every cell runs: say so with two chips, not a sentence.
    const who = m.snailIn
      ? [{ text: 'plant breathing', bg: cols.leaf }, { text: 'snail breathing', bg: cols.shell }]
      : [{ text: 'plant breathing', bg: cols.leaf }, { text: 'snail out', bg: c.accent }];
    chipRow(ctx, c, who, gx, 228);
  }

  _drawStrip(ctx, c, cols) {
    const m = this._m;
    drawCard(ctx, c, STRIP.x, STRIP.y, STRIP.w, STRIP.h);
    pill(ctx, c, 'oxygen, 48 h', STRIP.x + 10, STRIP.y + 17, { bg: c.accent, size: 14, align: 'left' });
    stripChart(ctx, c, m.trace, cols, { ...PLOT, litAt: (d) => m.litAt(d) });
  }

  /** The two halves, drawn as the things themselves. */
  _drawEquations(ctx, c, cols, t) {
    const WIDE = { sugar: 36, o2: 42, co2: 64, h2o: 54, plus: 14, arrow: 34, light: 40 };
      const TS = 0.88;
    const eq = (card, title, kinds, rise, tag, tagBg) => {
      drawCard(ctx, c, card.x, card.y, card.w, card.h);
      pill(ctx, c, title, card.x + 10, card.y + 17, { bg: c.labelMuted, size: 14, align: 'left' });
      const total = kinds.reduce((a2, k) => a2 + WIDE[k], 0) - 6;
      let px = card.x + (card.w - total) / 2;
      const my = card.y + 76;
      for (const k of kinds) {
        if (k === 'arrow') {
          fatArrow(ctx, px + 3, my, px + WIDE.arrow - 6, my, rise ? c.accent : c.good, 5, 11);
        } else if (k === 'plus') {
          pill(ctx, c, '+', px + 7, my, { bg: c.bgSurface, size: 17, ink: c.labelMuted });
        } else if (k === 'light') {
          ctx.beginPath();
          ctx.arc(px + 16, my, 11, 0, Math.PI * 2);
          ctx.fillStyle = c.warning;
          ctx.fill();
          for (let i = 0; i < 8; i++) {
            const a2 = (i / 8) * Math.PI * 2 + t * 0.3;
            ctx.beginPath();
            ctx.moveTo(px + 16 + Math.cos(a2) * 15, my + Math.sin(a2) * 15);
            ctx.lineTo(px + 16 + Math.cos(a2) * 21, my + Math.sin(a2) * 21);
            ctx.strokeStyle = alpha(c.warning, 0.75);
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        } else {
          speciesToken(ctx, c, cols, k, px + WIDE[k] / 2, my, TS);
        }
        px += WIDE[k];
      }
      drawSlope(ctx, c, card.x + 46, card.y + 148, card.w - 92, rise, rise ? c.accent : c.good, { drop: 30 });
      pill(ctx, c, tag, card.x + card.w - 12, card.y + 17, { bg: tagBg, size: 15, align: 'right' });
    };
    eq(EQ_A, 'in every cell', ['sugar', 'plus', 'o2', 'arrow', 'co2', 'plus', 'h2o'], false, 'downhill', c.good);
    eq(EQ_B, 'in the green ones', ['co2', 'plus', 'h2o', 'light', 'arrow', 'sugar', 'plus', 'o2'], true, 'uphill', c.accent);
    // One way round is the other way back, so the two cards are one loop.
    const yTop = EQ_A.y + 74, yBot = EQ_B.y + 118, yMid = (yTop + yBot) / 2;
    ctx.beginPath();
    ctx.moveTo(324, yBot);
    ctx.lineTo(304, yMid);
    ctx.lineTo(324, yTop);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(324, yTop - 12);
    ctx.lineTo(316, yTop + 4);
    ctx.lineTo(332, yTop + 4);
    ctx.closePath();
    ctx.fillStyle = c.warning;
    ctx.fill();
  }

  /** The short answer to the paragraph on show, in chips. */
  _drawCallouts(ctx, c, cols, t) {
    const m = this._m;
    if (this.stage >= S_TWO) {
      const tag = this.stage === S_LOOP ? 'what one makes, the other uses' : 'one is the other reversed';
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, tag, 496, 486, { bg: c.warning, size: 15, ...q });
    } else {
      const set = {
        [S_ON]: [{ text: 'the gases hold steady', bg: c.good }, { text: 'both live', bg: c.good }],
        [S_OFF]: [{ text: 'oxygen falls', bg: c.bad }, { text: 'carbon dioxide rises', bg: cols.co2 }],
        [S_CYCLE]: [{ text: 'down all night', bg: c.s5 }, { text: 'back by dusk', bg: cols.o2 }],
        [S_NOSNAIL]: [{ text: 'the plant is breathing', bg: c.accent }, { text: 'at dawn', bg: c.s5 }],
      }[this.stage] ?? [];
      const q = popAt(this.age, 0.35);
      if (q) chipRow(ctx, c, set, 340, 432, { ...q, gap: 8 });
      const dead = [];
      if (m.died.snail >= 0) dead.push({ text: `snail: day ${Math.round(m.died.snail)}`, bg: c.bad });
      if (m.died.plant >= 0) dead.push({ text: `plant: day ${Math.round(m.died.plant)}`, bg: c.bad });
      if (dead.length) chipRow(ctx, c, dead, 340, 470, { gap: 8 });
    }
    lifeChips(ctx, c, m.plantAlive, m.snailAlive, 452, 24, !m.snailIn);
  }
}
