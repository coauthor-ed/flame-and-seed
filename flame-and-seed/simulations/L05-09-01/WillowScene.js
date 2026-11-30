/**
 * WillowScene - blk-l05-09-01-s03 (observe). Jan Baptist van Helmont's willow:
 * a 2 kg shoot in a tub of 90 kg of dried soil, five years of rainwater, and a
 * scale that reads in kilograms. Run the five years, read the tree, the soil and
 * the water, then seal the tree in a box with the air it started with and run
 * them again.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens card - the tub, tree and scale as he described them; five years in
 *                 eight seconds; the air's carbon dioxide is a readout he could
 *                 not have made, and it is here so you can see what he could not.
 *   1 Run       - press Run five years: the rain comes, the shoot puts on 74 kg
 *                 and the ledger fills. Then tap each line and read it on the plate.
 *   2 Compare   - the water he gave against the tree he got, and the readout he
 *                 did not have: 67.8 kg of carbon dioxide, carrying 18.5 kg of
 *                 carbon. Water has no carbon in it, so the tree was not made of water.
 *   3 Seal      - the glass case comes down over the tree with the air it started
 *                 with. Five cubic metres, and 4.0 g of carbon dioxide in all of
 *                 it. The tree puts on 4.4 g, uses it all, and stops.
 *
 * Canvas: the rain, the growth, the carbon dioxide drifting in out of the
 * sunlight and the glass case coming down are all motion, so this is a canvas
 * scene. Labels are chips and bars only; every reading is held still between
 * updates, so nothing on the canvas changes its text inside a beat.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawSunbeam, font, alpha, mix } from '../shared/StoryKit.js';
import {
  VH, BOX, kg, kg2, kg3, g3, GasDots, drawKgScale, drawTub, drawWillow, drawGlassBox, drawWindow,
  drawPanel, drawReadout, drawBar, drawLedger, pillW,
} from './WillowKit.js';

// -- the bench ---------------------------------------------------------------------------
const TUB = { x: 176, top: 300, w: 180, h: 84 };        // rim y, width, depth
const SCALE = { x: 176, y: 384 };
const AIR = { x0: 92, y0: 140, x1: 330, y1: 292 };     // the air round the canopy
const WINDOW = { x: 22, y: 26, w: 120, h: 100 };
const BEAM = { x0: 30, x1: 116, bx0: 136, bx1: 300, yTop: 126, yBot: 296 };
const CASE = { x: 176, y1: 294, w: 160, h: 152 };       // the sealed case, once it is down
const FENCE = { x0: 102, y0: 150, x1: 250, y1: 288 };
const PLATE = { x: 356, y: 54, w: 300, h: 68 };
const CARD = { x: 356, y: 134, w: 300, h: 212 };
const ROW_Y = [184, 226, 268, 310];
const ROW_H = 40;
const BARS = { x: 370, w: 272, y0: 398 };
const PANEL = { x: 356, y: 352, w: 300, h: 156 };
const SEAL_A = { x: 356, y: 134, w: 300, h: 152 };   // open air against the sealed case
const SEAL_B = { x: 356, y: 296, w: 300, h: 212 };

const S_LENS = 0, S_RUN = 1, S_COMPARE = 2, S_SEAL = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_COMPARE, dwellMs: null }],
  [{ idx: S_SEAL, dwellMs: null }],
];

/** The four readouts, in the order the ledger lists them. */
const READOUTS = [
  { id: 'tree', label: 'tree', col: 's3' },
  { id: 'soil', label: 'soil', col: 'wood' },
  { id: 'water', label: 'water given', col: 'water' },
  { id: 'co2', label: 'from the air', col: 'warning' },
];
const OPEN_N = 34, SEALED_N = 20;
const SEED_G = 0.3;   // the 2 kg shoot, before the five years

/** The model: five years in the open air, then the same tree sealed in its own air. */
class FiveYears {
  constructor(sealed, startTree) {
    this.sealed = !!sealed;
    this.n = this.sealed ? SEALED_N : OPEN_N;
    this.startTree = startTree ?? VH.shootKg;
    this.reset();
  }

  reset() {
    this.t = 0;
    this.go = false;
    this.over = false;
    this.watered = false;
    this.tree = this.startTree;
    this.soil = this.sealed ? VH.soilEndKg : VH.soilKg;
    this.water = this.sealed ? VH.waterKg : 0;
    this.co2 = 0;            // carbon dioxide taken, in kg
    this.oxygen = 0;         // oxygen given back, in kg
    this.ev = {};
    this.co2Dots = new GasDots(7, this.n, this.sealed ? FENCE : AIR);
    this.o2Dots = new GasDots(13, 0, this.sealed ? FENCE : AIR);
  }

  /** All the carbon dioxide this tree can ever get at: the open air, or five cubic metres. */
  get supply() { return this.sealed ? BOX.co2G / 1000 : VH.co2Kg; }

  get gained() { return this.tree - this.startTree; }
  get co2Left() { return this.supply - this.co2; }
  /** What is on the platform: the tub, the soil, the tree, and the case's air. */
  onScale(cased) { return this.tree + this.soil + (cased ? BOX.airKg : 0); }

  begin() { this.go = true; }

  /** The growth, eased; every number comes off the same curve, so the books close. */
  advance(d) {
    if (!this.go || this.over) return null;
    this.t += d;
    if (this.t < VH.waterS) {
      if (!this.sealed) this.water = VH.waterKg * (this.t / VH.waterS);
      return null;
    }
    let ev = 'water';
    if (!this.watered) {
      this.watered = true;
      if (!this.sealed) this.water = VH.waterKg;
    }
    const k = Math.min(1, (this.t - VH.waterS) / (VH.runS - VH.waterS));
    const e = k * k * (3 - 2 * k);
    this.co2 = this.supply * e;
    this.tree = this.startTree + this.co2 * VH.gainKg / VH.co2Kg;
    this.oxygen = this.sealed ? 0 : VH.oOutKg * e;
    if (k >= 1 && !this.ev.grown) {
      this.ev.grown = true;
      this.over = true;
      ev = 'grown';
    }
    return ev;
  }

  /** Move the gas. Only while running, so nothing drifts once the scene rests. */
  gas(d, t, sink) {
    const want = Math.max(0, Math.round(this.n * (1 - this.co2 / this.supply)));
    while (this.co2Dots.dots.length > want) this.co2Dots.dots.pop();
    if (!this.go || this.over) return;
    this.co2Dots.step(d, t, { sink, fence: this.sealed ? FENCE : null });
    this.o2Dots.step(d, t, this.sealed ? { fence: FENCE, lift: 7 } : { emit: { x: sink.x, y: sink.y, n: 1 } });
  }
}

export class WillowScene extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Van Helmont\'s willow, five years in eight seconds. A 2 kilogram shoot in a tub of 90 kilograms of dried soil, ' +
    'watered with 361.6 kilograms of rainwater, gains 74 kilograms while the soil loses 57 grams. The water given is ' +
    'five times the gain, and 4 in 10 thousand of the air is carbon dioxide: 67.8 kilograms of it came in out of the ' +
    'air, carrying 18.5 kilograms of carbon, which water has none of. Seal the tree in five cubic metres of its own ' +
    'air, which holds 4.0 grams of carbon dioxide, and it puts on 4.4 grams, uses the last of it, and stops.';

  static CONTROLS = [
    { type: 'select', id: 'readout', label: 'Readout:', options: READOUTS.map((r) => ({ value: r.id, label: r.label })) },
    { type: 'button', id: 'run', label: 'Run five years' },
    { type: 'button', id: 'seal', label: 'Seal the case' },
  ];

  constructor(container, config) {
    super(container, config);
    this._open = new FiveYears(false);
    this._sealed = new FiveYears(true, VH.treeEndKg);
    this._model = this._open;
    this._readout = 'tree';
    this._read = new Set();
    this._box = 0;              // 0..1, the glass case coming down
    this._sealAsked = false;    // the learner has asked for the case
    this._landed = 0;           // 0 nothing yet, 1 watered, 2 the numbers landed
    this._landAt = -1;          // when they landed, for the pop
    this._grow = SEED_G;        // 0..1, the tree's growth
    this._rain = 0;             // 0..1, the rain still falling
    this._airAt = -1;           // the age the air's bar first drew, for one burst
  }

  // -- Lens card -------------------------------------------------------------------------
  lensRows(c) {
    return [
      {
        icon: (g, x, y, t) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 6) * 10, y + Math.sin(t * 6) * 10);
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 0.5) * 6, y + Math.sin(t * 0.5) * 6); g.stroke();
        },
        text: 'five years pass in eight seconds',
        sub: 'on one clock',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 4, y, 9, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill();
          g.strokeStyle = c.stroke; g.lineWidth = 2;
          g.beginPath(); g.arc(x + 15, y + 3, 9, 0, Math.PI * 2); g.stroke();
        },
        text: 'the tub, tree and scale are his',
        sub: '2 kg of shoot, 90 kg of dried soil',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x, y + 9); g.lineTo(x, y - 11); g.strokeStyle = c.s3; g.lineWidth = 3; g.stroke();
          g.beginPath(); g.ellipse(x - 6, y - 3, 9, 4, -0.6, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
          g.beginPath(); g.ellipse(x + 6, y - 8, 9, 4, 0.6, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
        },
        text: 'the air: a readout he lacked',
        sub: 'here, so you can see what he could not',
      },
    ];
  }

  // -- beats -----------------------------------------------------------------------------
  enter(stage) {
    this._open.reset();
    this._sealed.reset();
    this._model = stage === S_SEAL ? this._sealed : this._open;
    this._read.clear();
    this._airAt = -1;
    this._box = 0;
    this._sealAsked = false;
    this._landed = 0;
    this._landAt = -1;
    this._grow = SEED_G;
    this._rain = 0;
    if (stage === S_COMPARE) {
      // the five years are already in the book; this beat is about comparing them
      const m = this._open;
      m.begin();
      m.t = VH.runS;
      m.watered = true;
      m.water = VH.waterKg;
      m.co2 = m.supply;
      m.tree = VH.treeEndKg;
      m.oxygen = VH.oOutKg;
      m.over = true;
      m.ev.grown = true;
      this._grow = 1;
    }
    if (stage === S_SEAL) this._grow = 1;
    if (stage === S_LENS) this._grow = 0.62;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'seal') return this.stage !== S_SEAL;
    if (id === 'run') return this.stage === S_COMPARE;
    return false;
  }

  isControlDisabled(id) {
    if (this._moving()) return true;
    if (id === 'seal') return this._sealAsked;
    return false;
  }

  getControlValue(id) { return id === 'readout' ? this._readout : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'readout' && READOUTS.some((r) => r.id === value)) this._pick(value);
    else if (id === 'seal') this._sealAsked = true;
    else if (id === 'run') {
      this._model.reset();
      this._model.begin();
      this._landed = 0;
      this._landAt = -1;
      this._grow = this._model.sealed ? 1 : SEED_G;
      this._rain = 0;
      this._read.clear();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SEAL && !this._sealAsked) {
      if (p.x > CASE.x - CASE.w / 2 - 12 && p.x < CASE.x + CASE.w / 2 + 12 && p.y > 118 && p.y < 330) {
        this._sealAsked = true;
        this.requestUiUpdate?.();
      }
      return;
    }
    const i = this._rowAt(p);
    if (i >= 0) this._pick(READOUTS[i].id);
  }

  _rowAt(p) {
    if (p.x < CARD.x + 10 || p.x > CARD.x + CARD.w - 10) return -1;
    for (let i = 0; i < 4; i++) if (Math.abs(p.y - ROW_Y[i]) < ROW_H / 2) return i;
    return -1;
  }

  _pick(id) {
    this._readout = id;
    this._read.add(id);
    this.requestUiUpdate?.();
  }

  // -- running ----------------------------------------------------------------------------
  _moving() { return this._model.go && !this._model.over; }

  busy() { return this._moving() || (this._sealAsked && this._box < 1); }

  update(d) {
    if (this._sealAsked && this._box < 1) this._box = Math.min(1, this._box + d * 1.5);
    const ev = this._model.advance(d);
    if (ev === 'water') this._landed = Math.max(this._landed, 1);
    if (ev === 'grown') {
      this._landed = 2;
      this._landAt = this.age;
    }
    const m = this._model;
    const k = Math.min(1, Math.max(0, (m.t - VH.waterS) / (VH.runS - VH.waterS)));
    this._grow = m.sealed ? 1 : SEED_G + (1 - SEED_G) * k * k * (3 - 2 * k);
    this._rain = m.t > 0 && m.t < VH.waterS ? Math.min(1, m.t / (VH.waterS * 0.7)) : 0;
    m.gas(d, this.clock, this._sink(m));
    if (this.stage === S_COMPARE && this._airAt < 0 && this.age > 1.2) {
      this._airAt = this.age;
      this.celebrate(TUB.x, 214, 26);
    }
  }

  _sink(m) {
    return m.sealed
      ? { x: TUB.x + 6, y: 226, r: 18, reach: 170, pull: 260 }
      : { x: TUB.x + 4, y: 214, r: 22, reach: 200, pull: 250 };
  }

  // -- draw -------------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._apparatus(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._plate(ctx, c);
    if (this.stage === S_SEAL) this._casePanel(ctx, c);
    else {
      this._ledger(ctx, c);
      if (this.stage === S_COMPARE) this._compare(ctx, c);
    }
    this._hints(ctx, c, t);
  }

  _apparatus(ctx, c, t) {
    const sealed = this.stage === S_SEAL;
    const m = this._model;
    drawWindow(ctx, c, WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h, t);
    drawSunbeam(ctx, c, BEAM.x0, BEAM.x1, BEAM.bx0, BEAM.bx1, BEAM.yTop, BEAM.yBot, 2.2);
    if (!sealed) m.co2Dots.draw(ctx, alpha(c.warning, 0.62), 2.4);
    const tub = drawTub(ctx, c, TUB.x, TUB.top, TUB.w, TUB.h);
    drawWillow(ctx, c, TUB.x, tub.top - 4, 1, {
      g: Math.max(SEED_G, this._grow), t, lean: 0.1, wind: 0.5,
      pale: sealed ? 0.25 + 0.55 * (m.co2 / m.supply) : 0,
    });
    // the rain, for the first second and a half of the run
    if (this._rain > 0) {
      for (let i = 0; i < 14; i++) {
        const u = (t * 1.9 + i * 0.37) % 1;
        const rx = 106 + ((i * 47) % 152) + 6 * Math.sin(t + i);
        const ry = 140 + u * 166;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 2.5, ry + 13);
        ctx.strokeStyle = alpha(c.water, (0.35 + 0.45 * this._rain) * (1 - u));
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
    // the glass case, coming down over the tree
    if (this._box > 0) {
      const dy = (1 - this._box) * 210;
      drawGlassBox(ctx, c, CASE.x, CASE.y1 - dy, CASE.w, CASE.h, { haze: 0.35 });
      const q = popAt(this._box, 0.5);
      if (q) pill(ctx, c, `sealed: ${BOX.m3} m\u00b3 of air`, CASE.x, 480, { bg: c.accent, size: 14, ...q });
    }
    if (sealed && m.go) m.o2Dots.draw(ctx, alpha(c.s1, 0.8), 2.6);
    drawKgScale(ctx, c, SCALE.x, SCALE.y, m.sealed ? kg2(m.onScale(this._box >= 1)) : kg(m.onScale(false)), {
      pop: this._landAt >= 0 ? Math.max(0, 1 - (this.age - this._landAt)) : 0,
    });
    if (this._box < 1) {
      const q2 = popAt(this.age, 0.5);
      if (q2) pill(ctx, c, 'tub + tree', TUB.x, 480, { bg: c.labelMuted, size: 14, ...q2 });
    }
  }

  _plate(ctx, c) {
    const r = READOUTS.find((v) => v.id === this._readout);
    const m = this._model;
    const added = r.id === 'co2';
    drawPanel(ctx, c, PLATE.x, PLATE.y, PLATE.w, PLATE.h, '', {
      ring: added ? c.accent : c.stroke, fill: mix(c.bgSurface, added ? c.accent : c.bgSurface, 0.1),
    });
    let px = PLATE.x + 16;
    px += pill(ctx, c, r.label, px, PLATE.y + 20, { bg: c[r.col], size: 14, align: 'left' }).w + 8;
    if (added) pill(ctx, c, 'not in his notes', px, PLATE.y + 20, { bg: c.accent, size: 14, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 30, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(this._fmt(r, m, this._value(r, m)), PLATE.x + PLATE.w - 16, PLATE.y + 48);
  }

  _value(r, m) {
    if (r.id === 'tree') return m.tree;
    if (r.id === 'soil') return m.soil;
    if (r.id === 'water') return m.water;
    return m.co2;
  }

  /** Sealed, the tree's gain is grams, so the air it took is read in grams too. */
  _fmt(r, m, v) {
    if (r.id === 'soil') return kg3(v);
    if (r.id === 'co2' && m.sealed) return g3(v * 1000);
    return kg(v);
  }

  _ledger(ctx, c) {
    const m = this._model;
    drawLedger(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, 'the ledger');
    for (let i = 0; i < 4; i++) {
      const r = READOUTS[i];
      drawReadout(ctx, c, CARD.x + 14, ROW_Y[i] - ROW_H / 2, CARD.w - 28, ROW_H, {
        label: r.label, col: c[r.col], text: this._fmt(r, m, this._value(r, m)), sel: r.id === this._readout,
      });
    }
  }

  /** The comparison: the water he gave against the tree he got, and the air between. */
  _compare(ctx, c) {
    drawPanel(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 'against each other');
    let y = drawBar(ctx, c, BARS.x, BARS.y0, BARS.w, 'water given', kg(VH.waterKg), 1, c.water);
    y = drawBar(ctx, c, BARS.x, y, BARS.w, 'tree gained', kg(VH.gainKg), VH.gainKg / VH.waterKg, c.s3);
    if (this._airAt < 0) return;
    y = drawBar(ctx, c, BARS.x, y, BARS.w, 'from the air', kg(VH.co2Kg), VH.co2Kg / VH.waterKg, c.warning);
    const q = popAt(this._airAt, 0);
    const one = `carbon: ${kg(VH.carbonKg)}`;
    const two = 'no carbon in water';
    const w1 = pillW(ctx, c, one, 14), w2 = pillW(ctx, c, two, 14);
    let px = CARD.x + (CARD.w - w1 - 8 - w2) / 2;
    pill(ctx, c, one, px, y + 14, { bg: c.warning, size: 14, ...q });
    pill(ctx, c, two, px + w1 + 8, y + 14, { bg: c.bad, size: 14, ...q });
  }

  /**
   * The sealed beat: the same tree, the same five years, and the whole of the
   * carbon dioxide it can reach put side by side.
   */
  _casePanel(ctx, c) {
    const m = this._sealed;
    drawPanel(ctx, c, SEAL_A.x, SEAL_A.y, SEAL_A.w, SEAL_A.h, 'the same carbon dioxide');
    let y = drawBar(ctx, c, BARS.x, SEAL_A.y + 52, BARS.w, 'from the open air', kg(VH.co2Kg), 1, c.warning);
    drawBar(ctx, c, BARS.x, y, BARS.w, 'inside the case', g3(BOX.co2G), BOX.co2G / 1000 / VH.co2Kg, c.warning);

    drawPanel(ctx, c, SEAL_B.x, SEAL_B.y, SEAL_B.w, SEAL_B.h, 'in the case');
    const rows = [
      [`case air: ${BOX.m3} m\u00b3`, `${BOX.airKg.toFixed(1)} kg`],
      ['CO2 in it', m.co2Left > 0 ? g3(m.co2Left * 1000) : 'none left'],
      ['tree gained', `${(m.gained * 1000).toFixed(1)} g`],
    ];
    rows.forEach(([label, value], i) => {
      const ry = SEAL_B.y + 54 + i * 32;
      pill(ctx, c, label, SEAL_B.x + 14, ry, { bg: i === 1 ? c.warning : c.labelMuted, size: 14, align: 'left' });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(value, SEAL_B.x + SEAL_B.w - 14, ry);
    });
    if (this._landed === 2 && this._landAt >= 0) {
      const q = popAt(this.age - this._landAt, 0);
      pill(ctx, c, 'all of it used. it stops.', SEAL_B.x + SEAL_B.w / 2, SEAL_B.y + 182, { bg: c.warning, size: 15, ...q });
    } else {
      pill(ctx, c, `${BOX.growG.toFixed(1)} g, then nothing`, SEAL_B.x + SEAL_B.w / 2, SEAL_B.y + 182, { bg: c.labelMuted, size: 14 });
    }
  }

  _hints(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    const midX = CARD.x + CARD.w / 2;
    if (this.stage === S_RUN) {
      if (!this._model.go) {
        pill(ctx, c, 'run five years', midX, 382, { bg: c.accent, size: 15, ...pulse });
        pill(ctx, c, 'then read each line', midX, 422, { bg: c.accent, size: 15, ...pulse });
        pill(ctx, c, 'van Helmont, 1640', midX, 462, { bg: c.labelMuted, size: 14 });
      } else if (this._model.over && this._read.size < 3) {
        pill(ctx, c, 'tap a line to read it', midX, 382, { bg: c.accent, size: 15, ...pulse });
        pill(ctx, c, `${this._read.size} of 3 read`, midX, 422, { bg: c.labelMuted, size: 14 });
      }
      return;
    }
    if (this.stage === S_SEAL) {
      if (this._box < 1) pill(ctx, c, 'seal the case, then run', midX, 36, { bg: c.accent, size: 15, ...pulse });
      else if (!this._model.go) pill(ctx, c, 'now run five years', midX, 36, { bg: c.accent, size: 15, ...pulse });
    }
  }
}
