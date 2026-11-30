/**
 * WillowScene-labelled - blk-l05-09-01-s04 (explain). The same bench as the
 * observe scene, with every part named: the numbers van Helmont got, the ledger
 * that closes two hundred years later, the tree sealed in a box with its own
 * air, and the Hill the sugar has to be pushed up, and what does the pushing.
 *
 * Beats (splitSteps() counts 5):
 *   0 Numbers  - the tree gained 74 kg, the soil lost 57 g, and the water he
 *                 gave was 361.6 kg. He was right that the tree does not eat
 *                 soil, and wrong about what it does eat.
 *   1 Ledger   - the balance is made to close. Carbon is the largest single
 *                 element in a tree, and the carbon came in on carbon dioxide:
 *                 4 in 10 thousand of the air, 67.8 kg of it, carrying 18.5 kg of
 *                 carbon.
 *   2 Boxed    - sealed with the air it started with, the tree puts on 4.4 g and
 *                 stops: it has used the carbon dioxide in the case and there is
 *                 no more.
 *   3 Uphill   - the reverse of Book IV's ash lesson. Carbon dioxide and water
 *                 sit at the bottom of the Hill and sugar sits on top, and the
 *                 climb costs exactly what burning the sugar gives back.
 *   4 Nails    - a tree's mass comes from the air, and the push is light.
 *
 * Canvas: the closing ledger filling, the carbon dioxide draining out of the
 * case, the light pushing a marble up the Hill and the same marble rolling back
 * down when the light goes. Labels are chips and bars only; the numbers are
 * held still between updates, so nothing changes its text inside a beat.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawSunbeam, font, alpha, mix, lighten, rr } from '../shared/StoryKit.js';
import { drawMarble } from '../shared/HillKit.js';
import {
  VH, BOX, HILL, kg, GasDots, drawKgScale, drawTub, drawWillow, drawGlassBox, drawWindow,
  drawPanel, drawReadout, drawBar, drawLedger, drawThinAir, drawSugarHill, drawLightPush,
} from './WillowKit.js';

const TUB = { x: 150, top: 296, w: 164, h: 78 };
const SCALE = { x: 150, y: 374 };
const WINDOW = { x: 20, y: 26, w: 106, h: 88 };
const BEAM = { x0: 26, x1: 104, bx0: 112, bx1: 262, yTop: 114, yBot: 286 };
const FENCE = { x0: 84, y0: 146, x1: 216, y1: 282 };
const CASE = { x: 150, y1: 290, w: 140, h: 142 };
const CARD = { x: 336, y: 62, w: 320, h: 216 };
const ROW_Y = [112, 154, 196, 238];
const ROW_H = 40;
const PANEL = { x: 336, y: 292, w: 320, h: 196 };
const HILL_BOX = { x0: 20, x1: 322, yBase: 424, rise: 148 };

const S_NUMBERS = 0, S_LEDGER = 1, S_BOXED = 2, S_UPHILL = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_NUMBERS, dwellMs: null }],
  [{ idx: S_LEDGER, dwellMs: null }],
  [{ idx: S_BOXED, dwellMs: null }],
  [{ idx: S_UPHILL, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The three numbers of s04's first paragraph, and where each one came from. */
const OPEN_ROWS = [
  { label: 'tree gained', value: kg(VH.gainKg), col: 's3', from: null },
  { label: 'soil lost', value: '57 g', col: 'soil', from: 'soil' },
  { label: 'water given', value: kg(VH.waterKg), col: 'water', from: 'water' },
  { label: 'soil he started with', value: kg(VH.soilKg), col: 'soil', from: null },
];
/** The ledger that closes: in, back out, and what stayed. The four numbers are
 *  the balanced photosynthesis equation, and they add to the 74 kg on their own. */
const LEDGER_ROWS = [
  { label: 'from the air', value: kg(VH.co2Kg), col: 'warning', from: 'air' },
  { label: 'from the water', value: kg(VH.waterInKg), col: 'water', from: 'water' },
  { label: 'back as oxygen', value: kg(VH.oOutKg), col: 's1', from: null },
  { label: 'stayed in the tree', value: kg(VH.gainKg), col: 'good', from: 'air' },
];

/** How long each beat takes to land, in seconds. */
const SEQ_S = [1.7, 2.1, 1.9, 1.2, 1.6];

export class WillowSceneLabelled extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The ledger for van Helmont\'s willow. The tree gained 74 kilograms, the soil lost 57 grams, and he gave 361.6 ' +
    'kilograms of water: the soil was not eaten. Two hundred years later the balance closes: 67.8 kilograms of carbon ' +
    'dioxide came in out of the air and 55.5 kilograms of water came in with it, 49.3 kilograms of oxygen went back, ' +
    'and 74 kilograms stayed. Carbon is the largest single element in a tree, about half of its dry wood, and all of ' +
    'it rides in on carbon dioxide, 4 parts in 10 thousand of the air. Seal the tree in five cubic metres of its own ' +
    'air and it puts on 4.4 grams and stops. Sugar sits at the top of the Hill and carbon dioxide and water at the ' +
    'bottom, so making it costs 2870 kilojoules a mole, exactly what burning it gives back, and the light is what pays.';

  static CONTROLS = [
    {
      type: 'select', id: 'from', label: 'Its mass came from:', options: [
        { value: 'soil', label: 'the soil' },
        { value: 'water', label: 'the water' },
        { value: 'air', label: 'the air' },
      ],
    },
    { type: 'button', id: 'again', label: 'Show it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._from = 'soil';
    this._t = 0;                 // seconds into this beat's sequence
    this._box = 0;               // 0..1, the glass case coming down
    this._co2Dots = new GasDots(7, 22, FENCE);
    this._climb = 0;             // 0..1, the marble's place on the Hill
    this._topAt = -1;            // when it reached the top, for the burst
    this._lit = 1;               // 0..1, the light pushing
    this._landed = -1;           // when the numbers arrived
  }

  // -- beats -----------------------------------------------------------------------------
  enter(stage) {
    this._t = 0;
    this._box = stage === S_BOXED ? 0 : 1;
    this._from = 'soil';
    this._landed = -1;
    this._climb = 0;
    this._topAt = -1;
    this._lit = stage === S_UPHILL || stage === S_NAILS ? 1 : 0;
    this._co2Dots = new GasDots(7, 22, FENCE);
    this.requestUiUpdate?.();
  }

  isControlHidden() { return false; }
  isControlDisabled() { return this._t < SEQ_S[this.stage] * 0.5; }
  getControlValue(id) { return id === 'from' ? this._from : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'from' && ['soil', 'water', 'air'].includes(value)) this._from = value;
    else if (id === 'again') this._replay();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_UPHILL || this.stage === S_NAILS) { this._replay(); return; }
    const i = this._rowAt(p);
    if (i >= 0) this._from = (i === 0 ? 'soil' : i === 1 ? 'water' : 'air');
  }

  _replay() {
    this._t = 0;
    this._landed = -1;
    this._climb = 0;
    this._topAt = -1;
    this.requestUiUpdate?.();
  }

  _rowAt(p) {
    if (p.x < CARD.x + 10 || p.x > CARD.x + CARD.w - 10) return -1;
    for (let i = 0; i < 4; i++) if (Math.abs(p.y - ROW_Y[i]) < ROW_H / 2) return i;
    return -1;
  }

  // -- running ----------------------------------------------------------------------------
  _seq() { return Math.min(1, this._t / SEQ_S[this.stage]); }
  _revealed(n) { return Math.max(0, Math.min(1, (this._seq() - n * 0.22) / 0.3)); }

  busy() {
    if (this._t < SEQ_S[this.stage]) return true;
    if (this.stage === S_BOXED && this._box < 1) return true;
    if (this.stage === S_UPHILL || this.stage === S_NAILS) return this._climb < 1;
    return false;
  }

  update(d) {
    this._t += d;
    if (this._t < SEQ_S[this.stage] && this._landed < 0) this._landed = this._t;
    if (this.stage === S_BOXED && this._box < 1) this._box = Math.min(1, this._box + d * 1.6);
    if (this.stage === S_LEDGER) {
      const want = Math.round(22 * (1 - this._seq()));
      while (this._co2Dots.dots.length > want) this._co2Dots.dots.pop();
      if (this._t < SEQ_S[S_LEDGER]) {
        this._co2Dots.step(d, this.clock, { sink: { x: TUB.x + 4, y: 206, r: 22, reach: 190, pull: 240 } });
      }
    }
    if (this.stage === S_BOXED) {
      const want = Math.round(22 * (1 - this._seq()));
      while (this._co2Dots.dots.length > want) this._co2Dots.dots.pop();
      if (this._t < SEQ_S[S_BOXED]) this._co2Dots.step(d, this.clock, { fence: FENCE, lift: 4 });
    }
    if ((this.stage === S_UPHILL || this.stage === S_NAILS) && this._climb < 1) {
      // the light pushes the sugar up the Hill, once, and it stays at the top
      this._climb = Math.min(1, this._climb + d * 0.3);
      if (this._climb >= 1 && this._topAt < 0) {
        this._topAt = this.age;
        this.celebrate(HILL_BOX.x1 - 104, HILL_BOX.yBase - HILL_BOX.rise - 40, 24);
      }
    }
  }

  // -- draw -------------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_UPHILL || this.stage === S_NAILS) this._hill(ctx, c, t);
    else this._bench(ctx, c, t);
    this._card(ctx, c);
    this._panel(ctx, c, t);
    this._hints(ctx, c, t);
  }

  _bench(ctx, c, t) {
    const boxed = this.stage === S_BOXED;
    drawWindow(ctx, c, WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h, t);
    drawSunbeam(ctx, c, BEAM.x0, BEAM.x1, BEAM.bx0, BEAM.bx1, BEAM.yTop, BEAM.yBot, 2.2);
    if (this.stage === S_LEDGER) this._co2Dots.draw(ctx, alpha(c.warning, 0.62), 2.4);
    const tub = drawTub(ctx, c, TUB.x, TUB.top, TUB.w, TUB.h);
    const g = boxed ? 1 : this.stage === S_LEDGER ? 0.5 + 0.5 * this._seq() : 1;
    drawWillow(ctx, c, TUB.x, tub.top - 4, 0.9, {
      g, t, lean: 0.1, wind: 0.5, pale: boxed ? 0.3 + 0.5 * this._seq() : 0,
    });
    if (boxed && this._box > 0) {
      const dy = (1 - this._box) * 200;
      drawGlassBox(ctx, c, CASE.x, CASE.y1 - dy, CASE.w, CASE.h, { haze: 0.35 });
      if (this._box >= 1) this._co2Dots.draw(ctx, alpha(c.warning, 0.7), 2.4);
    }
    if (this.stage === S_NUMBERS) this._rain(ctx, c, t);
    drawKgScale(ctx, c, SCALE.x, SCALE.y, this.stage === S_NUMBERS ? kg(VH.shootKg + VH.soilKg) : kg(VH.treeEndKg + VH.soilEndKg), {
      pop: this._landed >= 0 && this._t - this._landed < 1 ? 1 - (this._t - this._landed) : 0,
    });
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, 'tub + tree', TUB.x, 470, { bg: c.labelMuted, size: 14, ...q });
  }

  _rain(ctx, c, t) {
    for (let i = 0; i < 12; i++) {
      const u = (t * 1.9 + i * 0.41) % 1;
      const rx = 88 + ((i * 43) % 132) + 5 * Math.sin(t + i);
      const ry = 130 + u * 150;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2.5, ry + 13);
      ctx.strokeStyle = alpha(c.water, 0.7 * (1 - u));
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  _hill(ctx, c, t) {
    const y = drawSugarHill(ctx, c, HILL_BOX.x0, HILL_BOX.x1, HILL_BOX.yBase, HILL_BOX.rise);
    const bx = HILL_BOX.x0 + 74 + (HILL_BOX.x1 - HILL_BOX.x0 - 148) * this._climb;
    drawMarble(ctx, c, bx, y(bx) - 14, 15, c.s3, { face: true, spin: t * (0.7 + 2.6 * (1 - this._climb)) });
    // the light is the only thing doing the pushing
    drawLightPush(ctx, c, bx - 52, y(bx) - 10, 104, 1.1 + 1.0 * this._lit);
    pill(ctx, c, 'the Hill', 170, 52, { bg: c.labelMuted, size: 15 });
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, 'uphill: something must push', 170, 92, { bg: c.accent, size: 15, ...q });
  }

  _card(ctx, c) {
    // c.waste alone is too pale a chip to carry dark ink at 4.5:1
    if (!this._soilCol) this._soilCol = lighten(c.waste, 0.14);
    const rows = this.stage <= S_NUMBERS ? OPEN_ROWS : LEDGER_ROWS;
    const lead = this.stage <= S_NUMBERS ? 'what he weighed' : 'the balance closes';
    drawLedger(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, lead);
    for (let i = 0; i < 4; i++) {
      const r = rows[i];
      const k = this._revealed(i);
      drawReadout(ctx, c, CARD.x + 14, ROW_Y[i] - ROW_H / 2, CARD.w - 28, ROW_H, {
        label: r.label, col: r.col === 'soil' ? this._soilCol : c[r.col],
        text: k > 0.55 ? r.value : '--', sel: r.from === this._from,
      });
    }
  }

  _panel(ctx, c, t) {
    drawPanel(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h, this._panelTitle());
    if (this.stage === S_NUMBERS) this._numbersPanel(ctx, c);
    else if (this.stage === S_LEDGER) this._ledgerPanel(ctx, c);
    else if (this.stage === S_BOXED) this._boxPanel(ctx, c);
    else this._pushPanel(ctx, c, t);
  }

  _panelTitle() {
    return {
      [S_NUMBERS]: 'against each other', [S_LEDGER]: 'from the air',
      [S_BOXED]: 'in the case', [S_UPHILL]: 'the Hill', [S_NAILS]: 'the push',
    }[this.stage];
  }

  _numbersPanel(ctx, c) {
    const x = PANEL.x + 16, w = PANEL.w - 32;
    let y = drawBar(ctx, c, x, PANEL.y + 44, w, 'water given', kg(VH.waterKg), 1, c.water);
    y = drawBar(ctx, c, x, y, w, 'tree gained', kg(VH.gainKg), VH.gainKg / VH.waterKg, c.s3);
    y = drawBar(ctx, c, x, y, w, 'soil lost', '57 g', 0.0008, c.waste);
    const q = popAt(this.age, 1.1);
    if (!q) return;
    pill(ctx, c, 'the soil was not eaten', PANEL.x + PANEL.w / 2, y + 26, { bg: c.good, size: 15, ...q });
  }

  _ledgerPanel(ctx, c) {
    // 4 in 10 thousand: a slab of air with the carbon dioxide in it, at its real share
    drawThinAir(ctx, c, PANEL.x + 16, PANEL.y + 40, PANEL.w - 32, 52, 91);
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, 'carbon dioxide: 4 in 10 000', PANEL.x + PANEL.w / 2, PANEL.y + 120, { bg: c.warning, size: 15, ...q });
    const q2 = popAt(this.age, 1.3);
    if (q2) pill(ctx, c, `the tree's carbon: ${kg(VH.carbonKg)}`, PANEL.x + PANEL.w / 2, PANEL.y + 156, { bg: c.s2, size: 15, ...q2 });
  }

  _boxPanel(ctx, c) {
    // the running numbers are watched as bars; the readings land once, at the end
    const k = this._seq();
    const done = k >= 1;
    const rows = [
      ['case air', `${BOX.m3} m\u00b3 = ${BOX.airKg.toFixed(1)} kg`],
      ['CO2 in it', done ? 'none left' : '--'],
      ['tree gained', done ? `${BOX.growG.toFixed(1)} g` : '--'],
    ];
    rows.forEach(([label, value], i) => {
      const ry = PANEL.y + 52 + i * 30;
      pill(ctx, c, label, PANEL.x + 16, ry, { bg: i === 1 ? c.warning : c.labelMuted, size: 14, align: 'left' });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(value, PANEL.x + PANEL.w - 16, ry);
    });
    // the carbon dioxide left in the case, as a bar: it empties and stays empty
    const bx = PANEL.x + 16, bw = PANEL.w - 32;
    rr(ctx, bx, PANEL.y + 154, bw, 12, 6);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.4);
    ctx.fill();
    const left = Math.max(0, 1 - k);
    if (left > 0.005) {
      rr(ctx, bx, PANEL.y + 154, bw * left, 12, 6);
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
    pill(ctx, c, 'CO2 left in the case', bx, PANEL.y + 140, { bg: c.labelMuted, size: 14, align: 'left' });
    const q = popAt(this.age, 1.4);
    if (q) pill(ctx, c, 'used it all. then it stopped.', PANEL.x + PANEL.w / 2, PANEL.y + 182, { bg: c.warning, size: 15, ...q });
  }

  _pushPanel(ctx, c, t) {
    const x = PANEL.x + 16, w = PANEL.w - 32;
    let y = drawBar(ctx, c, x, PANEL.y + 44, w, 'to make sugar', `+${HILL.upKj} kJ`, 1, c.warning);
    y = drawBar(ctx, c, x, y, w, 'to burn it back', `-${HILL.downKj} kJ`, 1, c.good);
    const q = popAt(this.age, 0.6);
    if (!q) return;
    pill(ctx, c, 'the same energy, both ways', PANEL.x + PANEL.w / 2, y + 22, { bg: c.s5, size: 15, ...q });
    if (this.stage === S_NAILS) {
      const q2 = popAt(this.age, 1.6);
      if (q2) pill(ctx, c, 'the push: light', PANEL.x + PANEL.w / 2, y + 56, { bg: c.accent, size: 15, ...q2 });
    }
  }

  _hints(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    const midX = PANEL.x + PANEL.w / 2;
    if (this.stage === S_NUMBERS && this._t < SEQ_S[S_NUMBERS]) {
      pill(ctx, c, 'van Helmont weighed it all', midX, 502, { bg: c.accent, size: 15, ...pulse });
    } else if (this.stage === S_LEDGER && this._from === 'soil' && this._t > SEQ_S[S_LEDGER]) {
      pill(ctx, c, 'whose store? pick one', midX, 502, { bg: c.accent, size: 15, ...pulse });
    } else if (this.stage === S_BOXED && this._box < 1) {
      pill(ctx, c, 'the case comes down', midX, 502, { bg: c.accent, size: 15, ...pulse });
    }
  }
}
