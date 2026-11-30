/**
 * IsotopeDetectiveScene - blk-l05-09-04-s02 (observe). Ruben and Kamen's
 * question, run twice: put the heavy oxygen in the water, run a sealed plant in
 * light, collect the gas and weigh it; then put it in the carbon dioxide and do
 * it again. Then open the turbine panel and watch the same dam V.7 drew fill
 * and spin.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the Lens card over the resting rig.
 *   1 Water   - label the water, run in light, collect the oxygen, weigh it.
 *   2 Gas     - label the carbon dioxide instead; run, collect, weigh; the two
 *               numbers sit side by side and the heavy one is only in the first.
 *   3 Turbine - the panel opens: the thylakoid disc, the two lifts, ions filling
 *               the disc, the same ATP synthase wheel, and the ATP it makes.
 *
 * Canvas: gas rising through water, bubbles travelling the tube, a balance
 * rocking and ions swirling in a disc are all motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, H, pill, popAt, mix, darken, lighten, alpha, outBack, ellipse, rr } from '../shared/StoryKit.js';
import {
  BENCH, JAR, LAMP_XY, SUPPLY, SUPPLY_TAG_Y, SUPPLY_HEAVY_Y, BULB, BAL, TUBE, tubeAt, STRIP,
  DISC, TOWER_A, TOWER_B, TURBINE_A, CARRIER_XY, COINS_XY, PULLERS, TOWER_SCALE,
  H_PER_ATP, H_PER_TURN, COINS_PER_TURN, NADPH_PER_TURN, LABELS, MASS_HEAVY, MASS_ORDINARY,
  drawBench, drawStroma, drawLamp, drawBell, drawTube, drawBulb, drawPlant,
  drawOxygen, drawWater, drawCO2, drawDisc, drawIon, drawTower, drawStair, drawChannel,
  drawCarrier, drawPhoton, drawOut, drawBox, tag, drawWheel, drawCoin,
  drawBalance, grams, drawStand, LightTurn, TURN_NAMES, towerAt, turbinePoint,
} from './IsotopeKit.js';

const TAU = Math.PI * 2;
const S_LENS = 0, S_WATER = 1, S_GAS = 2, S_TURBINE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_GAS, dwellMs: null }],
  [{ idx: S_TURBINE, dwellMs: null }],
];

// the light run's phases, in seconds
const T_LIGHT = 0.9, T_WORK = 1.4, T_TUBE = 1.2, T_WEIGH = 1.4, T_READ = 0.8;

export class IsotopeDetectiveScene extends StoryScene {
  static CONTINUOUS = false;      // every run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Ruben and Kamen\'s labelled-oxygen experiment, run twice. Put heavy oxygen in the water and the oxygen the ' +
    'plant gives off is heavy: 0.1 moles weigh 3.6 grams. Put it in the carbon dioxide instead and the same 0.1 ' +
    'moles weigh 3.2 grams, the ordinary weight, so the oxygen a leaf gives off comes from the water. Opening the ' +
    'turbine panel shows the thylakoid disc filling with hydrogen ions and the same ATP synthase wheel turning ' +
    'them into ATP, four ions to a coin.';

  static CONTROLS = [
    { type: 'button', id: 'water', label: 'Heavy in the water' },
    { type: 'button', id: 'co2', label: 'Heavy in the carbon dioxide' },
    { type: 'button', id: 'run', label: 'Run in light' },
    { type: 'button', id: 'lifts', label: 'Run the two lifts' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'water';
    this._label = 'water';
    this._lamp = 0;             // 0..1 how brightly the lamp burns
    this._light = 0;            // seconds into the light phase
    this._gas = 0;              // 0..1 how much oxygen has been made
    this._tube = 0;             // 0..1 how far the gas has travelled the tube
    this._bulb = 0;             // 0..1 how full the bulb is
    this._weigh = 0;            // 0..1 the balance settling
    this._phase = 'idle';
    this._readings = { water: null, co2: null };
    this._turn = new LightTurn();
    this._panel = 0;            // 0..1 how far the turbine panel has opened
    this._foundAt = -1;
    this._doneAt = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x - 7, y, 9, 0, Math.PI * 2);
          g.arc(x + 7, y, 9, 0, Math.PI * 2);
          g.fillStyle = c.s1;
          g.fill();
          g.beginPath();
          g.arc(x - 7, y, 5, 0, Math.PI * 2);
          g.arc(x + 7, y, 5, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgDeep, c.s1, 0.35);
          g.fill();
        },
        text: 'heavy oxygen is a darker ball',
        sub: 'it has two neutrons more',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 17, y - 11, 34, 22, 6);
          g.fillStyle = mix(c.bgDeep, c.good, 0.2);
          g.fill();
          g.beginPath();
          g.moveTo(x - 6, y - 5); g.lineTo(x - 1, y + 5); g.lineTo(x + 6, y - 5);
          g.strokeStyle = c.good;
          g.lineWidth = 2.5;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.stroke();
        },
        text: 'the gas is analysed for its oxygen',
        sub: 'a balance stands in, to 0.1 g',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 12, 0, Math.PI * 2);
          g.fillStyle = c.s3;
          g.fill();
          for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + Math.cos(a) * 17, y + Math.sin(a) * 17);
            g.strokeStyle = darken(c.s3, 0.3);
            g.lineWidth = 2.5;
            g.stroke();
          }
          g.beginPath();
          g.arc(x, y, 4, 0, Math.PI * 2);
          g.fillStyle = c.bgDeep;
          g.fill();
        },
        text: 'the turbine is the thylakoid',
        sub: 'the mitochondrion\'s ATP synthase',
      },
    ];
  }

  enter(stage) {
    this._panel = stage === S_TURBINE ? 1 : 0;
    if (stage !== S_TURBINE) {
      this._phase = 'idle';
      this._gas = 0;
      this._tube = 0;
      this._bulb = 0;
      this._weigh = 0;
      this._doneAt = -1;
    }
    if (stage === S_GAS) this._label = 'co2';
    if (stage === S_TURBINE) {
      this._label = 'water';
      this._phase = 'idle';
      this._turn.reset();
    }
    this._foundAt = -1;
    this.requestUiUpdate?.();
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'water' || id === 'co2') return this.stage >= S_TURBINE;
    if (id === 'run') return this.stage > S_GAS;
    if (id === 'lifts') return this.stage !== S_TURBINE;
    return true;
  }
  isControlDisabled() { return this._phase !== 'idle' || this._turn.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'water' || id === 'co2') {
      this.mode = id;
      this._label = id;
      this._phase = 'idle';
      this._gas = 0;
      this._tube = 0;
      this._bulb = 0;
      this._weigh = 0;
    } else if (id === 'run') this._startRun();
    else if (id === 'lifts') this._startLifts();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (this.stage === S_TURBINE) {
      if (!this._turn.busy && Math.hypot(p.x - DISC.x, p.y - DISC.y) < DISC.r + 60) this._startLifts();
      return;
    }
    // tap the chosen supply, or the lamp, to run
    if (this._phase !== 'idle') return;
    for (const k of ['water', 'co2']) {
      if (Math.hypot(p.x - SUPPLY[k].x, p.y - SUPPLY[k].y) < 40) {
        this.mode = k;
        this._label = k;
        this._gas = 0;
        this._tube = 0;
        this._bulb = 0;
        this._weigh = 0;
        return;
      }
    }
    if (p.y < 110) this._startRun();
  }

  _startRun() {
    this._phase = 'light';
    this._light = 0;
    this._gas = 0;
    this._tube = 0;
    this._bulb = 0;
    this._weigh = 0;
  }

  _startLifts() {
    this._phase = 'idle';
    this._turn.start();
    this._doneAt = -1;
  }

  update(d) {
    this._lamp += ((this._phase === 'idle' ? 0 : 1) - this._lamp) * Math.min(1, d * 4);
    if (this.stage === S_TURBINE) this._updateLifts(d);
    else this._updateRun(d);
  }

  _updateRun(d) {
    if (this._phase === 'idle') return;
    this._light += d;
    if (this._phase === 'done') {
      if (this._light > T_READ) { this._phase = 'idle'; this._light = 0; }
      return;
    }
    if (this._phase === 'light') {
      if (this._light >= T_LIGHT) { this._phase = 'work'; this._light = 0; }
      return;
    }
    this._gas = Math.min(1, this._light / T_WORK);
    if (this._phase === 'work') {
      if (this._light >= T_WORK) { this._phase = 'tube'; this._light = 0; }
      return;
    }
    this._tube = Math.min(1, this._light / T_TUBE);
    this._bulb = Math.max(0, (this._tube - 0.55) / 0.45);
    if (this._phase === 'tube') {
      if (this._light >= T_TUBE) { this._phase = 'weigh'; this._light = 0; }
      return;
    }
    this._weigh = Math.min(1, this._light / (T_WEIGH * 0.7));
    if (this._phase === 'weigh') {
      if (this._light >= T_WEIGH) {
        this._phase = 'done';
        this._light = 0;
        this._weigh = 1;
        const key = this._label;
        const first = this._readings.water == null && this._readings.co2 == null;
        this._readings[key] = LABELS[key].mass;
        if (this._doneAt < 0) this._doneAt = this.age;
        if (first) this.celebrate(BULB.x, BULB.y - 30, 20);
        const other = key === 'water' ? 'co2' : 'water';
        if (this._readings.water != null && this._readings.co2 != null && this._foundAt < 0) {
          this._foundAt = this.age;
          this.celebrate(DISC.x, 240, 26);
        }
        this.requestUiUpdate?.();
      }
      return;
    }
  }

  _updateLifts(d) {
    this._panel = Math.min(1, this._panel + d / 0.6);
    const ev = this._turn.step(d);
    if (ev === 'lift' || ev === 'lift2') {
      const a = ev === 'lift' ? towerAt(TOWER_A) : towerAt(TOWER_B);
      this.celebrate(a.x, a.y - 60, 8);
    } else if (ev === 'split') {
      // the oxygen tears off the water-splitting tower, so the puff belongs there
      this.celebrate(towerAt(TOWER_A).x, towerAt(TOWER_A).y - 70, 12);
    } else if (ev === 'flow') {
      this._doneAt = this.age;
      this.celebrate(COINS_XY.x, COINS_XY.y - 16, 22);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._phase !== 'idle' || this._turn.busy || (this.stage === S_TURBINE && this._panel < 1); }

  // -- draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    if (this.stage === S_TURBINE) this._drawTurbine(ctx, c, t);
    else this._drawBench(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._strip(ctx, c, t);
    this._chips(ctx, c, t);
  }

  _drawBench(ctx, c, t) {
    drawBench(ctx, c);
    const heavy = this._label === 'water';
    const lit = this._lamp;
    drawStand(ctx, c);
    drawLamp(ctx, c, LAMP_XY.x, LAMP_XY.y, lit > 0.35, t);
    drawBell(ctx, c);
    drawPlant(ctx, c, JAR.x, JAR.y - 26, 1.05, t, { hot: lit > 0.5 });

    // the two supplies, side by side at the left
    for (const k of ['water', 'co2']) {
      const s = SUPPLY[k];
      const on = this._label === k;
      rr(ctx, s.x - 32, s.y - 28, 64, 58, 10);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, s.x - 32, s.y - 32, 64, 58, 10);
      ctx.fillStyle = on ? mix(c.bgSurface, c.s1, 0.22) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = on ? c.accent : alpha(c.stroke, 0.8);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      if (k === 'water') drawWater(ctx, c, s.x, s.y - 3, 0.9, on);
      else drawCO2(ctx, c, s.x, s.y - 3, 0.9, on, { t });
      pill(ctx, c, s.label, s.x, SUPPLY_TAG_Y, { bg: on ? c.accent : c.labelMuted, size: 14 });
      if (on) pill(ctx, c, 'heavy', s.x, SUPPLY_HEAVY_Y, { bg: c.s5, size: 14 });
    }

    // oxygen made by the plant, rising in the jar
    if (this._gas > 0) {
      const n = Math.max(1, Math.round(this._gas * 6));
      for (let i = 0; i < n; i++) {
        const u = (this._gas * 1.4 + i / 6) % 1;
        drawOxygen(ctx, c,
          JAR.x - 38 + ((i * 29) % 68),
          JAR.y - 52 - u * 128,
          8, heavy, { alpha: 0.35 + 0.65 * Math.sin(u * Math.PI) });
      }
    }
    drawTube(ctx, c, this._bulb);
    drawBulb(ctx, c, t, { fill: this._bulb, heavy: this._label === 'water' && this._bulb > 0.5 });
    const reading = this._readings[this._label];
    const shown = this._bulb <= 0 ? 0 : (this._weigh > 0 && reading != null ? reading : MASS_ORDINARY);
    drawBalance(ctx, c, BAL.x, BAL.y, shown, { s: BAL.s, pop: this._weigh });

    tag(ctx, c, 'the plant', 26, 138, { x: JAR.x - 24, y: JAR.y - 104 }, c.s3, 'left');
    tag(ctx, c, 'collected gas', 26, 108, { x: BULB.x - BULB.r + 4, y: BULB.y - 4 }, c.s1, 'left');
    tag(ctx, c, 'the balance', 654, 300, { x: BAL.x + 62, y: BAL.y + 30 }, c.s5, 'right');
  }

  _drawTurbine(ctx, c, t) {
    drawStroma(ctx, c, t);
    ctx.save();
    ctx.globalAlpha *= 0.25 + 0.75 * this._panel;
    const a = towerAt(TOWER_A), b = towerAt(TOWER_B);
    const tp = turbinePoint();
    const g = this._turn;
    drawDisc(ctx, c, t, { ions: g.ions });
    drawChannel(ctx, c);
    drawStair(ctx, c, t, { strain: g.ph === 'fall' ? 0.8 : 0 });
    drawTower(ctx, c, a.x, a.y, TOWER_SCALE, { hot: g.ph === 'lift', mood: 'ok' });
    drawTower(ctx, c, b.x, b.y, TOWER_SCALE, { hot: g.ph === 'lift2', mood: 'ok' });
    g.draw(ctx, c, t);
    // the turbine wheel outside the membrane, turning
    drawWheel(ctx, c, tp.x, tp.y, 22, g.spin, { t });
    // coins out
    for (let i = 0; i < g.ncoins; i++) {
      const k = outBack(Math.min(1, g.flow * 1.6 - i * 0.18));
      const tx = COINS_XY.x + i * 25;
      const ty = COINS_XY.y - (i % 2) * 12;
      drawCoin(ctx, c, tp.x + (tx - tp.x) * k, tp.y + (ty - tp.y) * k + (1 - k) * 22, 13);
    }
    // the carrier, filling
    drawCarrier(ctx, c, CARRIER_XY.x, CARRIER_XY.y, g.naph, t);
    // oxygen bubbling off the water-splitting tower
    if (g.o2 > 0) {
      const n = Math.max(1, Math.round(g.o2 * 4));
      for (let i = 0; i < n; i++) {
        const u = (g.o2 * 1.5 + i / 4) % 1;
        drawOxygen(ctx, c, a.x - 26 - i * 10, a.y - 30 - u * 42, 7, false,
          { alpha: Math.sin(u * Math.PI) });
      }
    }
    ctx.restore();
    tag(ctx, c, 'the disc', 26, 306, { x: DISC.x - DISC.r - 4, y: DISC.y + 40 }, c.s3, 'left');
    tag(ctx, c, 'the two towers', 26, 178, { x: a.x - 26, y: a.y + 18 }, c.s3, 'left');
    tag(ctx, c, 'the pullers', DISC.x, 54, { x: DISC.x, y: PULLERS[0].y - 18 }, c.s5, 'left');
    tag(ctx, c, 'the turbine', 656, 306, { x: tp.x + 22, y: tp.y - 4 }, c.s5, 'right');
    tag(ctx, c, 'NADPH', 656, 130, { x: CARRIER_XY.x + 22, y: CARRIER_XY.y - 22 }, c.s7, 'right');
  }

  _strip(ctx, c, t) {
    if (this.stage === S_TURBINE) {
      const g = this._turn;
      drawOut(ctx, c, [
        { label: 'ions inside', value: Math.round(g.ions * H_PER_TURN) },
        { label: 'per coin', value: H_PER_ATP, col: c.labelMuted },
        { label: 'coins', value: g.ncoins, col: g.ncoins ? c.warning : c.label },
        { label: 'NADPH', value: g.naph, col: g.naph ? c.s7 : c.label },
        { label: 'oxygen', value: g.o2 > 0.5 ? 1 : 0, col: g.o2 > 0.5 ? c.s1 : c.label },
      ]);
      return;
    }
    const w = this._readings.water, g = this._readings.co2;
    drawOut(ctx, c, [
      { label: 'heavy in water', value: w == null ? '-' : grams(w), col: w == null ? c.label : c.good },
      { label: 'heavy in CO2', value: g == null ? '-' : grams(g), col: g == null ? c.label : c.label },
      { label: 'heavy label', value: this._label === 'water' ? 'water' : 'CO2', col: c.accent },
      { label: 'gas collected', value: this._bulb > 0.9 ? '0.100 mol' : '-', col: this._bulb > 0.9 ? c.s1 : c.label },
    ]);
  }

  _chips(ctx, c, t) {
    const st = this.stage;
    if (st === S_TURBINE) {
      if (!this._turn.busy && this._turn.ncoins === 0) {
        pill(ctx, c, 'tap the disc to run the lifts', 24, 30,
          { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (this._turn.busy) {
        pill(ctx, c, TURN_NAMES[this._turn.ph], 24, 30, { bg: c.warning, size: 15, align: 'left' });
      } else {
        const p = popAt(this.age - this._doneAt, 0.15);
        if (p) pill(ctx, c, `${COINS_PER_TURN} coins, ${NADPH_PER_TURN} NADPH, 1 oxygen`, 24, 30,
          { bg: c.good, size: 15, align: 'left', ...p });
      }
      return;
    }
    if (this._phase === 'idle' && this._bulb === 0) {
      const text = st === S_WATER ? 'label the water, then run' : 'now the carbon dioxide';
      pill(ctx, c, text, 24, 30, { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._phase !== 'idle' && this._phase !== 'done') {
      const name = { light: 'the lamp is on', work: 'the plant makes oxygen', tube: 'collecting', weigh: 'weighing' }[this._phase];
      pill(ctx, c, name, 24, 30, { bg: c.warning, size: 15, align: 'left' });
    } else if (this._readings.water != null && this._readings.co2 != null) {
      const p = popAt(this.age - this._foundAt, 0.15);
      if (p) pill(ctx, c, 'the heavy oxygen came from the water', 24, 30,
        { bg: c.good, size: 15, align: 'left', ...p });
    } else {
      const lab = LABELS[this._label];
      const p = popAt(this.age - this._doneAt, 0.15);
      if (p) pill(ctx, c, lab.heavyOut ? 'the gas is heavy' : 'the gas is ordinary', 24, 30,
        { bg: lab.heavyOut ? c.s5 : c.good, size: 15, align: 'left', ...p });
    }
  }
}

