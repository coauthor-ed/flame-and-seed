/**
 * IsotopeDetectiveScene-labelled - blk-l05-09-04-s03 (explain). The two runs,
 * side by side and answered: heavy water in, heavy oxygen out; heavy carbon
 * dioxide in, ordinary oxygen out and the heavy atoms left inside. Then the dam
 * the staircase filled, the turbine it drained, and the two things the light
 * reactions hand on.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Pair    - the two runs as two panels, 1941: heavy water gives heavy
 *               oxygen, heavy gas gives ordinary oxygen and keeps its heavy atoms.
 *   2 Dam     - one turn of the light reactions: the staircase pumps ions into
 *               the disc, water adds four more per oxygen, the turbine spins and
 *               presses coins out of the fall.
 *   3 Two     - what the open space ends up holding: NADPH and coins, not sugar.
 *   4 Nails   - the three things the slide says, as chips over the finished rig.
 *
 * Canvas: the electron climbing and falling, ions filling and draining, coins
 * pressed out of the turbine; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, H, pill, popAt, mix, darken, lighten, alpha, outBack, rr, ellipse, drawWall, drawShelf } from '../shared/StoryKit.js';
import { grams } from '../shared/LabKit.js';
import {
  DISC, TOWER_A, TOWER_B, TURBINE_A, CARRIER_XY, COINS_XY, PULLERS, TOWER_SCALE,
  H_PER_ATP, H_PER_TURN, H_FROM_WATER, H_FROM_STAIR, COINS_PER_TURN,
  MASS_HEAVY, MASS_ORDINARY,
  drawStroma, drawDisc, drawChannel, drawStair, drawTower, drawCarrier, drawOut, tag,
  drawWheel, drawCoin, drawOxygen, drawWater, drawCO2, drawPlant, drawCard,
  LightTurn, TURN_NAMES, towerAt, turbinePoint,
} from './IsotopeKit.js';

const TAU = Math.PI * 2;
const S_PAIR = 0, S_DAM = 1, S_TWO = 2, S_NAILS = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_PAIR, dwellMs: null }],
  [{ idx: S_DAM, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const PANEL = { w: 316, h: 300, y: 84 };
const PANEL_A = { x: 20 };
const PANEL_B = { x: 344 };
const T_READ = 0.9;

export class IsotopeDetectiveSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // every turn is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The two labelled-oxygen runs, side by side. Heavy oxygen in the water gives heavy oxygen out: 0.1 moles ' +
    'weigh 3.6 grams. Heavy oxygen in the carbon dioxide gives ordinary oxygen out, 3.2 grams, and the heavy ' +
    'atoms stay inside the plant. Then one turn of the light reactions: an electron climbs, falls down the short ' +
    'staircase pumping ions into the disc, a second photon lifts it higher, it lands on the carrier, water is torn ' +
    'to fill the hole, and the ions flow out through the turbine, four to a coin. One turn gives one oxygen, two ' +
    'NADPH and three coins. What the open space is left holding is NADPH and coins, not sugar.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._turn = new LightTurn();
    this._shown = 0;          // 0..1 the pair's gas travelling out
    this._phase = 'idle';
    this._hold = 0;
    this._doneAt = -1;
    this._chipsAt = -1;
  }

  enter(stage) {
    this._turn.reset();
    this._shown = 0;
    this._phase = 'idle';
    this._hold = 0;
    this._doneAt = -1;
    this._chipsAt = -1;
    if (stage === S_PAIR) { this._start(); this._doneAt = 0; }
    else { this._turn.finish(); this._doneAt = 0; }
    this.requestUiUpdate?.();
  }

  isControlHidden(id) { return id !== 'again' || this.stage === S_PAIR; }
  isControlDisabled(id) { return id === 'again' && (this._turn.busy || this._phase !== 'idle'); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this._start();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_PAIR) {
      if (p.x > PANEL_A.x && p.x < PANEL_A.x + PANEL.w) this._start();
      return;
    }
    if (!this._turn.busy && this._phase === 'idle'
      && Math.hypot(p.x - DISC.x, p.y - DISC.y) < DISC.r + 70) this._start();
  }

  _start() {
    this._phase = 'pair';
    this._hold = 0;
    this._shown = 0;
    this._doneAt = -1;
  }

  update(d) {
    if (this._phase === 'idle' && !this._turn.busy) return;
    if (this._phase === 'idle') {
      const ev = this._turn.step(d);
      if (ev === 'lift' || ev === 'lift2') {
        const a = ev === 'lift' ? towerAt(TOWER_A) : towerAt(TOWER_B);
        this.celebrate(a.x, a.y - 60, 8);
      } else if (ev === 'split') {
        // the oxygen tears off the water-splitting tower, so the puff belongs there
        this.celebrate(towerAt(TOWER_A).x, towerAt(TOWER_A).y - 70, 12);
      } else if (ev === 'flow') {
        this._doneAt = this.age;
        this.celebrate(COINS_XY.x, COINS_XY.y - 16, 24);
        this.requestUiUpdate?.();
      }
      return;
    }
    this._hold += d;
    this._shown = Math.min(1, this._hold / T_READ);
    if (this._shown >= 1) {
      this._phase = 'idle';
      this._hold = 0;
      this._doneAt = this.age;
      if (this.stage !== S_PAIR) this._turn.start();
    }
  }

  busy() { return this._phase !== 'idle' || this._turn.busy; }

  draw(ctx, c, t) {
    if (this.stage === S_PAIR) this._drawPair(ctx, c, t);
    else this._drawRig(ctx, c, t);
  }

  // -- beat 0: the two runs, side by side ---------------------------------------

  _drawPair(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, W - 8, 402);
    pill(ctx, c, '1941', 74, 34, { bg: c.s2, size: 15 });
    pill(ctx, c, 'Ruben and Kamen', 208, 34, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'the labelled-atom tool', 490, 34, { bg: c.s5, size: 15 });
    this._panel(ctx, c, t, PANEL_A, 'heavy in the water', 'water', true);
    this._panel(ctx, c, t, PANEL_B, 'heavy in the CO2', 'co2', false);
    const done = this._phase === 'idle' && this._shown >= 1;
    const p = popAt(this.age - this._doneAt, 0.15);
    if (done && p) {
      pill(ctx, c, 'the oxygen a leaf gives off comes from the water', W / 2, 442, { bg: c.good, size: 15, ...p });
    } else {
      pill(ctx, c, 'run it again to watch the gas travel', W / 2, 442,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** One panel: the label in, the plant, the gas out, and the number. */
  _panel(ctx, c, t, box, title, kind, heavyOut) {
    const x = box.x, y = PANEL.y;
    drawCard(ctx, c, x, y, PANEL.w, PANEL.h);
    pill(ctx, c, title, x + PANEL.w / 2, y + 4, { bg: c.s5, size: 15 });
    const sy = y + 78;
    for (let i = 0; i < 3; i++) {
      const sx = x + 20 + i * 96;
      rr(ctx, sx, sy - 34, 84, 68, 10);
      ctx.fillStyle = darken(c.bgDeep, 0.3);
      ctx.fill();
      rr(ctx, sx, sy - 38, 84, 68, 10);
      ctx.fillStyle = mix(c.bgDeep, c.s1, 0.12);
      ctx.fill();
      if (i === 0) {
        if (kind === 'water') drawWater(ctx, c, sx + 42, sy - 6, 1.1, true);
        else drawCO2(ctx, c, sx + 42, sy - 6, 1.1, true, { t });
      } else if (i === 1) {
        drawPlant(ctx, c, sx + 42, sy + 20, 0.58, t, { hot: this._shown > 0.2 });
      } else {
        const fill = this._shown;
        ctx.save();
        rr(ctx, sx + 6, sy - 30, 72, 54, 8);
        ctx.clip();
        ctx.fillStyle = mix(c.bgDeep, c.s1, 0.28);
        ctx.fillRect(sx + 6, sy + 24 - 54 * fill, 72, 54 * fill);
        ctx.restore();
        if (fill > 0.05) drawOxygen(ctx, c, sx + 42, sy - 6, 10, heavyOut, { alpha: 0.35 + 0.65 * fill });
      }
      if (i < 2) {
        const ax = sx + 86, bx = sx + 94;
        ctx.beginPath();
        ctx.moveTo(ax, sy - 4);
        ctx.lineTo(bx, sy - 4);
        ctx.strokeStyle = alpha(c.labelMuted, 0.8);
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx - 5, sy - 9);
        ctx.lineTo(bx, sy - 4);
        ctx.lineTo(bx - 5, sy + 1);
        ctx.stroke();
      }
    }
    pill(ctx, c, 'label in', x + 62, y + 132, { bg: c.s5, size: 14 });
    pill(ctx, c, 'plant', x + 158, y + 132, { bg: c.s3, size: 14 });
    pill(ctx, c, 'oxygen out', x + 254, y + 132, { bg: heavyOut ? c.s1 : c.labelMuted, size: 14 });
    const lit = this._shown > 0.99;
    pill(ctx, c, lit ? (heavyOut ? 'heavy oxygen out' : 'ordinary oxygen out') : 'weighing', x + PANEL.w / 2, y + 180, {
      bg: lit ? (heavyOut ? c.good : c.warning) : c.labelMuted, size: 15,
    });
    pill(ctx, c, lit ? grams(heavyOut ? MASS_HEAVY : MASS_ORDINARY) : '-', x + PANEL.w / 2, y + 220, {
      bg: lit ? (heavyOut ? c.good : c.warning) : c.labelMuted, size: 15, display: true,
    });
    if (heavyOut) {
      pill(ctx, c, lit ? 'the heavy went with it' : 'the heavy is in the water', x + PANEL.w / 2, y + 266, {
        bg: c.s5, size: 14, alpha: lit ? 1 : 0.55,
      });
    } else {
      this._sugar(ctx, c, x + 88, y + 264, lit);
    }
  }

  /** The heavy atoms left behind: a sugar ring with a dark oxygen in it. */
  _sugar(ctx, c, x, y, lit) {
    ctx.save();
    if (!lit) ctx.globalAlpha *= 0.5;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      const px = x + Math.cos(a) * 21, py = y + Math.sin(a) * 21;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = mix(c.bgSurface, c.broth, 0.35);
    ctx.fill();
    ctx.strokeStyle = darken(c.broth, 0.35);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    drawOxygen(ctx, c, x, y, 9, true, { alpha: lit ? 1 : 0.5 });
    pill(ctx, c, 'the heavy stays in', x + 138, y, { bg: c.s5, size: 14, alpha: lit ? 1 : 0.55 });
  }

  // -- beats 1-3: the disc, and what it hands on ----------------------------------

  _drawRig(ctx, c, t) {
    drawStroma(ctx, c, t);
    const g = this._turn;
    const a = towerAt(TOWER_A), b = towerAt(TOWER_B);
    const tp = turbinePoint();
    drawDisc(ctx, c, t, { ions: g.ions });
    drawChannel(ctx, c);
    drawStair(ctx, c, t, { strain: g.ph === 'fall' ? 0.8 : 0 });
    drawTower(ctx, c, a.x, a.y, TOWER_SCALE, { hot: g.ph === 'lift', mood: 'ok' });
    drawTower(ctx, c, b.x, b.y, TOWER_SCALE, { hot: g.ph === 'lift2', mood: 'ok' });
    g.draw(ctx, c, t);
    drawWheel(ctx, c, tp.x, tp.y, 22, g.spin, { t });
    for (let i = 0; i < g.ncoins; i++) {
      const k = outBack(Math.min(1, g.flow * 1.6 - i * 0.18));
      const tx = COINS_XY.x + i * 25;
      const ty = COINS_XY.y - (i % 2) * 12;
      drawCoin(ctx, c, tp.x + (tx - tp.x) * k, tp.y + (ty - tp.y) * k + (1 - k) * 22, 13);
    }
    drawCarrier(ctx, c, CARRIER_XY.x, CARRIER_XY.y, g.naph, t);
    if (g.o2 > 0) {
      const n = Math.max(1, Math.round(g.o2 * 4));
      for (let i = 0; i < n; i++) {
        const u = (g.o2 * 1.5 + i / 4) % 1;
        drawOxygen(ctx, c, a.x - 26 - i * 10, a.y - 30 - u * 42, 7, false,
          { alpha: Math.sin(u * Math.PI) });
      }
    }
    if (this.stage === S_TWO) this._twoThings(ctx, c, g);
    this._rigChips(ctx, c, t, g);
    drawOut(ctx, c, [
      { label: 'ions in', value: H_PER_TURN, col: c.s6 },
      { label: 'from water', value: H_FROM_WATER, col: c.s6 },
      { label: 'down the stair', value: H_FROM_STAIR, col: c.s6 },
      { label: 'per coin', value: H_PER_ATP, col: c.labelMuted },
      { label: 'coins', value: g.ncoins, col: g.ncoins ? c.warning : c.label },
    ]);
    tag(ctx, c, 'the disc', 26, 306, { x: DISC.x - DISC.r - 4, y: DISC.y + 40 }, c.s3, 'left');
    tag(ctx, c, 'the two towers', 26, 178, { x: a.x - 26, y: a.y + 18 }, c.s3, 'left');
    tag(ctx, c, 'the turbine', 656, 306, { x: tp.x + 22, y: tp.y - 4 }, c.s5, 'right');
    if (this.stage !== S_TWO) {
      tag(ctx, c, 'NADPH', 656, 130, { x: CARRIER_XY.x + 22, y: CARRIER_XY.y - 22 }, c.s7, 'right');
    }
  }

  /** The two things in the open space, and the one that is not there. */
  _twoThings(ctx, c, g) {
    const lit = g.naph > 0.5;
    drawCard(ctx, c, 452, 96, 204, 164, 0.92);
    pill(ctx, c, 'in the open space', 554, 108, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, lit ? 'NADPH' : 'NADPH -', 504, 152, { bg: lit ? c.s7 : c.labelMuted, size: 15 });
    pill(ctx, c, lit ? 'held high' : 'empty', 504, 184, { bg: lit ? c.s7 : c.labelMuted, size: 14 });
    pill(ctx, c, g.ncoins ? 'ATP' : 'ATP -', 612, 152, { bg: g.ncoins ? c.warning : c.labelMuted, size: 15 });
    pill(ctx, c, g.ncoins ? 'coins' : 'empty', 612, 184, { bg: g.ncoins ? c.warning : c.labelMuted, size: 14 });
    const p = popAt(this.age - this._doneAt, 0.3);
    if (p) {
      pill(ctx, c, 'neither is sugar', 554, 236, { bg: c.bad, size: 15, ...p });
    }
  }

  _rigChips(ctx, c, t, g) {
    if (g.busy) {
      pill(ctx, c, TURN_NAMES[g.ph], 24, 30, { bg: c.warning, size: 15, align: 'left' });
      return;
    }
    if (g.ncoins === 0) {
      pill(ctx, c, 'tap the disc to run a turn', 24, 30,
        { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const p = popAt(this.age - this._doneAt, 0.15);
    if (!p) return;
    if (this.stage === S_DAM) {
      pill(ctx, c, `${H_FROM_STAIR} down the staircase, ${H_FROM_WATER} from water`, 24, 30,
        { bg: c.s6, size: 15, align: 'left', ...p });
      pill(ctx, c, `${H_PER_TURN} in, ${H_PER_ATP} per coin, ${COINS_PER_TURN} coins out`, 656, 30,
        { bg: c.good, size: 15, align: 'right', ...popAt(this.age - this._doneAt, 0.5) });
    } else if (this.stage === S_TWO) {
      pill(ctx, c, 'two things, and neither is sugar', 24, 30, { bg: c.s7, size: 15, align: 'left', ...p });
    } else {
      pill(ctx, c, 'oxygen from water', 24, 30, { bg: c.s1, size: 15, align: 'left', ...p });
      pill(ctx, c, 'the mitochondrion\'s turbine', 656, 30, { bg: c.s5, size: 15, align: 'right', ...popAt(this.age - this._doneAt, 0.4) });
      pill(ctx, c, 'NADPH and coins, not sugar', 656, 70, { bg: c.good, size: 15, align: 'right', ...popAt(this.age - this._doneAt, 0.8) });
    }
  }
}
