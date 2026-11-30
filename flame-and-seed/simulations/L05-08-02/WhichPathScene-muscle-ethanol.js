/**
 * WhichPathScene-muscle-ethanol - blk-l05-08-02-s05 (what-if). Kabir gives the
 * muscle yeast's enzymes: the sprint makes ethanol and carbon dioxide instead
 * of lactate, the gas has to be carried off by blood that is already busy, and
 * the liver cannot put that carbon back.
 *
 * Beats (the slide's three STEP ids):
 *   0 setup - the muscle, the blood pipe, the liver, and three prediction chips
 *              to commit to. The dial stays hidden until the learner commits.
 *   1 run   - the dial: yeast's enzymes in the muscle, OFF or ON. The sprint
 *              plays out in whichever world the dial is set to.
 *   2 nails - the result held, the learner's pick marked right or wrong, and the
 *              one takeaway that beat is about.
 *
 * Canvas: a fibre that squeezes, a queue of gas banking up in the blood pipe
 * and a runner whose face gives the game away are all continuous motion.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, outBack, darken, drawWall,
} from '../shared/StoryKit.js';
import {
  Sprint, drawRunner, drawFibre, drawVesselPipe, drawLiver, drawSugarBar, drawCO2,
} from './WhichPathKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** Where everything stands, in the 680x520 design space. */
const LAY = {
  headY: 26,
  fibre: { x: 296, y: 150, w: 336, h: 84 },
  liver: { x: 556, y: 152, s: 1.3 },
  runner: { x: 92, y: 222, s: 1.15 },
  pipe: { x: 44, y: 292, w: 592, h: 44 },
  pipeTagY: 262,
  askY: 366,
  picks: [
    { y: 410, text: 'sour, no gas, 3 carbons' },
    { y: 452, text: 'gas, alcohol, 2 carbons' },
    { y: 494, text: 'nothing at all' },
  ],
  pickX: 380,
  markY: 388,
  markTagY: 350,
  claimY: 452,
  footY: 502,
  kabir: { x: 626, y: 470, s: 0.68 },
};

export class WhichPathSceneMuscleEthanol extends StoryScene {
  static CONTINUOUS = false;    // one sprint, and it has an end; busy() covers it
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'Kabir gives the muscle yeast enzymes. Predict first what a sprint would make, then turn the dial. With the ' +
    'dial off, the real world: the pyruvate keeps all three carbons, three lactates go into the blood, the liver ' +
    'takes them and with oxygen and coins builds glucose back, so nothing is lost. With the dial on, the muscle ' +
    'loses one carbon as carbon dioxide first, the gas banks up in blood that is already busy, the ethanol enters ' +
    'the blood and the player is drunk after the match, and the liver cannot use it: the carbon that left as gas ' +
    'cannot come back.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Yeast enzymes: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Yeast enzymes: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the sprint' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._sprint = new Sprint();
    this._pick = -1;        // which prediction the learner committed to
    this._dialled = false;
    this._doneAt = -1;      // seconds since the sprint finished
    this._markAt = -1;      // seconds since the pick was marked right or wrong
    this._popAt = -1;       // seconds until the nails confetti
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    this._doneAt = -1;
    this._markAt = -1;
    this._popAt = -1;
    if (stage === S_SETUP) {
      this._pick = -1;
      this._dialled = false;
      this._sprint.reset(false);
      return;
    }
    this._sprint.reset(this.mode === 'on');
    if (stage === S_RUN && this._dialled) this._sprint.begin();
    if (stage === S_NAILS) {
      this._sprint.runToEnd();
      this._popAt = 0.7;
    }
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    return !(id === 'off' || id === 'on' || id === 'run');
  }

  isControlDisabled() { return this._sprint.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._sprint.reset(id === 'on');
      this._sprint.begin();
      this._doneAt = -1;
    } else if (id === 'run') {
      this._dialled = true;
      this._sprint.begin();
      this._doneAt = -1;
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: the three prediction chips on the setup beat ---------------------------

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pick >= 0) return;
    for (let i = 0; i < LAY.picks.length; i++) {
      if (Math.abs(p.y - LAY.picks[i].y) <= 18 && Math.abs(p.x - LAY.pickX) <= 140) {
        this._pick = i;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    if (this._sprint.busy) this._sprint.step(d);
    else if (this._sprint.done && this._doneAt < 0) this._doneAt = 0;
    if (this._popAt >= 0) {
      this._popAt -= d;
      if (this._popAt < 0) this.celebrate(340, 236, 30);
    }
    for (const k of ['_doneAt', '_markAt']) if (this[k] >= 0 && this[k] < 3) this[k] += d;
  }

  busy() {
    if (this._sprint.busy) return true;
    if (this._popAt >= 0) return true;
    for (const k of ['_doneAt', '_markAt']) if (this[k] >= 0 && this[k] < 1.2) return true;
    return false;
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, "kabir's yeast-muscle world", 18, LAY.headY, { bg: c.s5, size: 15, align: 'left' });
    const on = this.mode === 'on';
    pill(ctx, c, 'one 100 m sprint', 340, 70, { bg: c.accent, size: 15 });
    this._drawRunner(ctx, c, t, on);
    this._drawFibre(ctx, c, t, on);
    this._drawLiver(ctx, c, t, on);
    this._drawPipe(ctx, c, t, on);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else this._drawResult(ctx, c, t, on);
  }

  // -- The three things the sprint acts on ------------------------------------------------

  _drawFibre(ctx, c, t, on) {
    const f = LAY.fibre;
    const sp = this._sprint;
    drawFibre(ctx, c, f.x, f.y, f.w, f.h, Math.sin(sp.ship * Math.PI) * 0.9, c.meat);
    pill(ctx, c, 'calf muscle', f.x, f.y + 64, { bg: c.meat, size: 15 });
    if (sp.inn < 1) {
      // waiting in the muscle before the run, sliding in once it starts
      const x = sp.ph === 'idle' ? f.x : f.x - f.w / 2 - 70 + outBack(sp.inn) * 96;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + 2.5, f.y + 3, 11, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.broth, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, f.y, 11, 0, Math.PI * 2);
      ctx.fillStyle = c.broth;
      ctx.fill();
      ctx.restore();
      pill(ctx, c, 'pyruvate', x, f.y - 30, { bg: c.broth, size: 14 });
    }
    if (sp.inn >= 1) {
      const kept = sp.kept;
      for (let i = 0; i < kept; i++) {
        const x = f.x - ((kept - 1) * 18) / 2 + i * 18;
        const y = f.y - 2;
        const col = on ? c.s2 : c.s3;
        ctx.save();
        ctx.beginPath();
        ctx.arc(x + 2, y + 2.5, 9, 0, Math.PI * 2);
        ctx.fillStyle = darken(col, 0.4);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.restore();
      }
      pill(ctx, c, on ? 'ethanol' : 'lactate', f.x, f.y - 32, { bg: on ? c.s2 : c.s3, size: 15 });
    }
    if (on && sp.split > 0) {
      const u = outBack(sp.split);
      const a = { x: f.x - f.w / 2 + 6, y: f.y + 4 };
      const b = { x: f.x - f.w / 2 + 40, y: 96 };
      drawCO2(ctx, c, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 0.95,
        { t, alpha: Math.min(1, sp.split * 2.2) });
      if (sp.split >= 1) pill(ctx, c, 'left as gas', b.x, b.y - 34, { bg: c.s1, size: 14 });
    }
  }

  _drawLiver(ctx, c, t, on) {
    const L = LAY.liver;
    const sp = this._sprint;
    const worked = !on && sp.liver > 0;
    drawLiver(ctx, c, L.x, L.y, L.s, { dim: on || sp.liver <= 0 });
    pill(ctx, c, 'liver', L.x, L.y - 62, { bg: on ? c.bad : c.s4, size: 15 });
    if (on) {
      ctx.save();
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const k = L.s * 26;
      ctx.beginPath();
      ctx.moveTo(L.x - k, L.y - k);
      ctx.lineTo(L.x + k, L.y + k);
      ctx.moveTo(L.x + k, L.y - k);
      ctx.lineTo(L.x - k, L.y + k);
      ctx.stroke();
      ctx.restore();
      if (sp.done) pill(ctx, c, 'cannot use it', L.x, L.y + 62, { bg: c.bad, size: 15 });
    } else if (worked) {
      drawSugarBar(ctx, c, L.x, L.y + 62, 1.15, { alpha: sp.glucose });
      if (sp.glucose >= 1) pill(ctx, c, 'glucose', L.x, L.y + 96, { bg: c.broth, size: 15 });
    }
  }

  _drawPipe(ctx, c, t, on) {
    const p = LAY.pipe;
    const sp = this._sprint;
    drawVesselPipe(ctx, c, p.x, p.y, p.w, p.h, {
      gas: on ? Math.round(sp.gas * 8) : 0,
      fuel: on ? Math.round(sp.fuel * 2) : 0,
    });
    pill(ctx, c, 'blood, already busy', p.x + p.w / 2, LAY.pipeTagY, { bg: c.s6, size: 15 });
    if (on && sp.gas > 0.15 && !sp.done) {
      pill(ctx, c, 'gas backing up', p.x + 88, p.y + 68,
        { bg: c.s1, size: 14, scale: 1 + 0.03 * Math.sin(t * 6) });
    }
  }

  _drawRunner(ctx, c, t, on) {
    const sp = this._sprint;
    drawRunner(ctx, c, LAY.runner.x, LAY.runner.y, LAY.runner.s, t, on ? sp.drunk : 0);
    pill(ctx, c, 'after the match', LAY.runner.x, LAY.runner.y + 44, { bg: c.labelMuted, size: 14 });
    if (on && sp.drunk > 0.5) pill(ctx, c, 'drunk', LAY.runner.x, LAY.runner.y - 42, { bg: c.bad, size: 15 });
  }

  // -- Beat 0: commit to a prediction ---------------------------------------------------

  _drawSetup(ctx, c, t) {
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'predict: what would a sprint make?', LAY.pickX, LAY.askY,
      { bg: c.warning, size: 16, ...q });
    for (let i = 0; i < LAY.picks.length; i++) {
      const pk = LAY.picks[i];
      if (this._pick >= 0 && this._pick !== i) continue;
      pill(ctx, c, pk.text, LAY.pickX, pk.y, {
        bg: this._pick === i ? c.accent : c.s5,
        size: 16,
        scale: this._pick < 0 ? 1 + 0.03 * Math.sin(t * 4 + i) : 1,
      });
    }
    if (this._pick >= 0) {
      pill(ctx, c, 'turn the dial', LAY.pickX, LAY.footY, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
    drawKabir(ctx, c, LAY.kabir.x, LAY.kabir.y, LAY.kabir.s, 'think', t);
  }

  // -- Beats 1 and 2: the result, marked against the learner's pick -----------------------

  _drawResult(ctx, c, t, on) {
    const sp = this._sprint;
    if (this._pick >= 0 && this._markAt < 0) {
      pill(ctx, c, LAY.picks[this._pick].text, LAY.pickX, LAY.markY, { bg: c.s5, size: 16 });
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 340, LAY.footY, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (!sp.done) {
      pill(ctx, c, 'watch', 340, LAY.footY, { bg: c.s5, size: 15 });
      return;
    }
    if (this._pick >= 0 && this._markAt < 0) this._markAt = 0;
    if (this._pick >= 0) {
      const right = (this._pick === 0) === !on;
      pill(ctx, c, LAY.picks[this._pick].text, LAY.pickX, LAY.markY, { bg: right ? c.good : c.bad, size: 16 });
      if (this._markAt >= 0) {
        const q = popAt(this._markAt, 0);
        pill(ctx, c, right ? 'right' : 'not this one', LAY.pickX, LAY.markTagY, { bg: right ? c.good : c.bad, size: 14, ...q });
      }
    }
    const q = this._doneAt >= 0 ? popAt(this._doneAt, 0) : null;
    if (on) {
      pill(ctx, c, '1 carbon gone as gas', 340, LAY.claimY, { bg: c.s1, size: 16, ...(q || {}) });
      if (this.stage === S_NAILS) {
        const r = popAt(this.age, 0.4);
        pill(ctx, c, 'lactate keeps all three', 340, LAY.footY, { bg: c.s3, size: 15, ...(r || {}) });
      }
    } else {
      pill(ctx, c, '3 carbons kept', 340, LAY.claimY, { bg: c.good, size: 16, ...(q || {}) });
      if (this.stage === S_NAILS) {
        const r = popAt(this.age, 0.4);
        pill(ctx, c, 'glucose rebuilt', 340, LAY.footY, { bg: c.good, size: 15, ...(r || {}) });
      }
    }
  }
}
