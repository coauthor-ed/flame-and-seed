/**
 * IsotopeDetectiveScene-no-dam - blk-l05-09-04-s05 (what-if). Kabir's leaky-disc
 * leaf: the membrane is punched full of holes, as in V.7. The two lifts still
 * run, NADPH still fills and oxygen still bubbles off, but the ions leak out of
 * the disc without turning the wheel, so no ATP is made and the leaf starves.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the leaky disc already running, the wheel still; the prediction
 *              chip; the controls are hidden so the learner commits first.
 *   1 run   - the "leaky membrane" dial: sealed OFF makes the coins, ON punches
 *              the holes and the ions escape without spinning anything.
 *   2 nails - the same dam-and-turbine trick the mitochondrion uses, and what a
 *              leaf without a dam can and cannot do.
 *
 * Canvas: the electron climbing and falling, ions draining through a hole and a
 * wheel that will not turn; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, H, pill, popAt, mix, darken, lighten, alpha, outBack, rr, ellipse } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  DISC, TOWER_A, TOWER_B, TURBINE_A, CARRIER_XY, COINS_XY, PULLERS, TOWER_SCALE,
  H_PER_ATP, H_PER_TURN, COINS_PER_TURN,
  drawStroma, drawDisc, drawChannel, drawStair, drawTower, drawCarrier, drawOut, tag,
  drawWheel, drawCoin, drawOxygen, LightTurn, TURN_NAMES, towerAt, turbinePoint,
} from './IsotopeKit.js';

const TAU = Math.PI * 2;
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** Where the punched holes sit, and where the escaping ions fly. */
const HOLES = [-0.55, 0.42, 2.5];
const ESCAPES = HOLES.map((a) => ({
  a, from: { x: DISC.x + Math.cos(a) * (DISC.r - 14), y: DISC.y + Math.sin(a) * (DISC.r - 14) },
  to: { x: DISC.x + Math.cos(a) * (DISC.r + 74), y: DISC.y + Math.sin(a) * (DISC.r + 74) },
}));
const SETTLE = 0.9;

export class IsotopeDetectiveSceneNoDam extends StoryScene {
  static CONTINUOUS = false;      // every turn is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s leaky-disc leaf. The two towers still lift electrons, the carrier still fills with NADPH and oxygen ' +
    'still bubbles off, but the holes in the thylakoid membrane let the hydrogen ions out without turning the ' +
    'ATP synthase, so no coins are made and the leaf has nothing to spend on sugar. With the membrane sealed the ' +
    'ions flow back through the turbine instead, four to a coin, and the same wheel the mitochondrion uses does ' +
    'the job here.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Leaky membrane: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Leaky membrane: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._turn = new LightTurn();
    this._leak = 0;           // 0..1 how open the holes are
    this._esc = 0;            // 0..1 ions gone out through the holes
    this._dialled = false;
    this._doneAt = -1;
  }

  enter(stage) {
    this._turn.reset();
    this._esc = 0;
    this._dialled = false;
    this._doneAt = -1;
    if (stage === S_SETUP) {
      // the slide opens on Kabir's leaky leaf, so the holes are already there
      this.mode = 'on';
      this._leak = 1;
      this._run();
    } else if (stage === S_RUN) {
      // the dial is live on this beat: the rig waits, sealed, until it is turned
      this.mode = 'off';
      this._leak = 0;
      this._turn.finish();
    } else {
      this.mode = 'on';
      this._leak = 1;
      this._turn.finish();
    }
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._turn.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._leak = 0;
      this._esc = 0;
      this._doneAt = -1;
      this._run();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (this._turn.busy) return;
    if (Math.hypot(p.x - DISC.x, p.y - DISC.y) < DISC.r + 80) {
      this._dialled = true;
      this._doneAt = -1;
      this._run();
    }
  }

  _run() { this._turn.start(); this._leak = 0; this._esc = 0; }

  update(d) {
    const want = this.mode === 'on' ? 1 : 0;
    this._leak += (want - this._leak) * Math.min(1, d / 0.45);
    const ev = this._turn.step(d);
    if (this._leak > 0.4 && this._turn.ph === 'flow') this._esc = Math.min(1, this._esc + d / 1.1);
    if (ev === 'lift' || ev === 'lift2') {
      const a = ev === 'lift' ? towerAt(TOWER_A) : towerAt(TOWER_B);
      this.celebrate(a.x, a.y - 60, 8);
    } else if (ev === 'split') {
      // the oxygen tears off the water-splitting tower, so the puff belongs there
      this.celebrate(towerAt(TOWER_A).x, towerAt(TOWER_A).y - 70, 12);
    } else if (ev === 'flow') {
      this._doneAt = this.age;
      if (this.mode === 'on') this.celebrate(ESCAPES[0].to.x, ESCAPES[0].to.y, 18);
      else this.celebrate(COINS_XY.x, COINS_XY.y - 16, 24);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._turn.busy || Math.abs((this.mode === 'on' ? 1 : 0) - this._leak) > 0.01; }

  draw(ctx, c, t) {
    drawStroma(ctx, c, t);
    const g = this._turn;
    const a = towerAt(TOWER_A), b = towerAt(TOWER_B);
    const tp = turbinePoint();
    const leaky = this._leak;
    const holed = leaky > 0.5;
    // with the holes open the disc really empties, so what it holds falls with _esc
    const held = holed ? g.ions * (1 - this._esc) : g.ions;
    drawDisc(ctx, c, t, { ions: held, leakHole: holed, charge: held });
    drawChannel(ctx, c);
    drawStair(ctx, c, t, { strain: g.ph === 'fall' ? 0.8 : 0 });
    drawTower(ctx, c, a.x, a.y, TOWER_SCALE, { hot: g.ph === 'lift', mood: 'ok' });
    drawTower(ctx, c, b.x, b.y, TOWER_SCALE, { hot: g.ph === 'lift2', mood: 'ok' });
    g.draw(ctx, c, t);
    // the wheel: turning when the membrane holds, dead when it leaks
    drawWheel(ctx, c, tp.x, tp.y, 22, leaky > 0.5 ? 0.4 : g.spin, { t, dim: leaky > 0.5 });
    // coins, only when the membrane holds
    if (leaky < 0.5) {
      for (let i = 0; i < g.ncoins; i++) {
        const k = outBack(Math.min(1, g.flow * 1.6 - i * 0.18));
        const tx = COINS_XY.x + i * 25;
        const ty = COINS_XY.y - (i % 2) * 12;
        drawCoin(ctx, c, tp.x + (tx - tp.x) * k, tp.y + (ty - tp.y) * k + (1 - k) * 22, 13);
      }
    }
    // the ions going out through the holes instead
    if (leaky > 0.35 && this._esc > 0) {
      for (let h = 0; h < ESCAPES.length; h++) {
        for (let i = 0; i < 3; i++) {
          const u = Math.max(0, Math.min(1, this._esc * 1.5 - i * 0.22 - h * 0.12));
          if (u <= 0) continue;
          const e = ESCAPES[h];
          drawIonAt(ctx, c,
            e.from.x + (e.to.x - e.from.x) * u,
            e.from.y + (e.to.y - e.from.y) * u,
            8, c.s6, Math.sin(u * Math.PI));
        }
      }
      pill(ctx, c, 'ions out, no spin', 150, 400, { bg: c.bad, size: 15 });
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
    if (leaky > 0.35) {
      for (let h = 0; h < HOLES.length; h++) {
        const p = ringAt(HOLES[h]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, TAU);
        ctx.fillStyle = c.bgDeep;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, TAU);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    this._chips(ctx, c, t, g);
    drawOut(ctx, c, [
      // sealed, 12 is what the turn put in; holed, it is what is still held
      { label: holed ? 'ions left' : 'ions put in', value: holed ? Math.round(held * H_PER_TURN) : H_PER_TURN, col: holed ? c.bad : c.s6 },
      { label: 'NADPH', value: g.naph, col: g.naph ? c.s7 : c.label },
      { label: 'oxygen', value: g.o2 > 0.5 ? 1 : 0, col: g.o2 > 0.5 ? c.s1 : c.label },
      { label: 'coins', value: holed ? 0 : g.ncoins, col: holed ? c.bad : c.warning },
      { label: 'wheel', value: holed ? 'stuck' : 'turns', col: holed ? c.bad : c.good },
    ]);
  }

  _chips(ctx, c, t, g) {
    const st = this.stage;
    if (st === S_SETUP) {
      drawKabir(ctx, c, 74, 386, 0.78, 'think', t);
      pill(ctx, c, "Kabir's leaf", 74, 268, { bg: c.s2, size: 15 });
      const p = popAt(this.age, 0.5);
      // the same question the slide asks, so there is one prediction on screen
      if (p) pill(ctx, c, 'predict: what does the leaf make in the light?', 306, 30, { bg: c.accent, size: 15, ...p });
      return;
    }
    if (g.busy) {
      pill(ctx, c, TURN_NAMES[g.ph], 24, 30, { bg: c.warning, size: 15, align: 'left' });
      return;
    }
    const leaky = this._leak > 0.5;
    if (st === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 24, 30,
        { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const p = popAt(this.age - this._doneAt, 0.15);
    if (!p) return;
    if (st === S_RUN) {
      if (leaky) {
        pill(ctx, c, 'oxygen still out, NADPH still fills', 24, 30, { bg: c.warning, size: 15, align: 'left', ...p });
        pill(ctx, c, 'no coins: the wheel never turned', 656, 70, { bg: c.bad, size: 15, align: 'right', ...popAt(this.age - this._doneAt, 0.4) });
      } else {
        pill(ctx, c, 'the ions came back through the turbine', 24, 30, { bg: c.s6, size: 15, align: 'left', ...p });
        pill(ctx, c, `${COINS_PER_TURN} coins, and sugar can be made`, 656, 70, { bg: c.good, size: 15, align: 'right', ...popAt(this.age - this._doneAt, 0.4) });
      }
      return;
    }
    // nails
    pill(ctx, c, 'the same dam, the same turbine', 24, 30, { bg: c.s5, size: 15, align: 'left', ...p });
    pill(ctx, c, 'a fall needs a wall on both sides', 656, 70, { bg: c.s6, size: 15, align: 'right', ...popAt(this.age - this._doneAt, 0.4) });
    pill(ctx, c, 'no dam: oxygen out, no food', 656, 30, { bg: c.bad, size: 15, align: 'right', ...popAt(this.age - this._doneAt, 0.8) });
  }
}

function ringAt(a) {
  return { x: DISC.x + Math.cos(a) * DISC.r, y: DISC.y + Math.sin(a) * DISC.r };
}

/** A hydrogen ion on its way out of the disc. */
function drawIonAt(ctx, c, x, y, r, col, alphaK) {
  ctx.save();
  ctx.globalAlpha *= alphaK;
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.32, r * 0.28, r * 0.14, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y); ctx.lineTo(x + r * 0.45, y);
  ctx.moveTo(x, y - r * 0.45); ctx.lineTo(x, y + r * 0.45);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}
