/**
 * GeneCircuitScene-labelled - blk-l06-06-02-s03 (explain). The same bath, one
 * beat for each paragraph of the slide: the repressor blocking the road, lactose
 * bending the fold off the DNA, the three genes and their site running as one
 * unit, the whole rule in four words, and finally the crowd, where the inducer
 * only bumps into repressors and shape decides.
 *
 * Beats (splitSteps() counts 5):
 *   0 Road   - the repressor clamped on the short site just past the promoter;
 *              the copyist lands and cannot move. Send it yourself.
 *   1 Bend   - the whole paragraph as one run: allolactose finds the second
 *              pocket, the fit bends the fold, the copyist moves, all three
 *              genes are copied on one message, cutters are made, and when the
 *              lactose is gone the repressor straightens and grips again.
 *   2 Operon - a bracket round promoter, site and all three genes: one unit.
 *              Jacob and Monod, Paris 1961. Write the message across it.
 *   3 Rule   - the bold line, in four short chips that land in order, over the
 *              same switch running.
 *   4 Crowd  - lactose drifting and bumping, from the Crowd: shape decides, and
 *              nobody is in charge.
 *
 * Canvas: the fold bends, lactose drifts and docks; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, rr, mulberry32 } from '../shared/StoryKit.js';
import {
  LAY, COL, REP, SITE_X, colX, driftDots,
  drawBath, drawTape, drawMessage, drawWriteLink, drawRepressor, drawLactose, drawMotes,
  drawNumbers, drawPockets, drawCopyist, drawRoadblock, LacRun, clamp,
} from './LacKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_ROAD = 0, S_BEND = 1, S_OPERON = 2, S_RULE = 3, S_CROWD = 4;

/** Where the crowd of lactose wanders, and the two repressors floating in it. */
const CROWD_BOX = { x0: 120, x1: 656, y0: 64, y1: 120 };
const FREE_REPS = [
  { x: 300, y: 92, r: 19, ph: 0 },
  { x: 462, y: 92, r: 19, ph: 2.1 },
];
/** The lane a docking lactose leaves from. */
const DOCK_FROM = { x: SITE_X + 72, y: 92 };

/** Each beat's script: [seconds, what happens]. Beat 1 and beat 3 are the same run. */
const BEND_SCRIPT = [[0, 'in'], [5.2, 'out']];
const SCRIPTS = {
  [S_ROAD]: [],
  [S_BEND]: BEND_SCRIPT,
  [S_OPERON]: [],
  [S_RULE]: BEND_SCRIPT,
  [S_CROWD]: [],
};

export class GeneCircuitSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'How the lac switch works. A repressor grips a short site just past the promoter and the copyist cannot get ' +
    'past it: no copy, no enzyme. When allolactose, lactose with its atoms rejoined a different way, fits the ' +
    'repressor\'s second pocket, the fit bends the fold, the repressor lets go of the DNA, and the copyist copies ' +
    'all three genes together as one message, which makes the cutters; take the lactose away and the repressor ' +
    'straightens and grips the site again. Promoter, site and the three genes run as one unit, the operon, worked ' +
    'out by Jacob and Monod in Paris in 1961. In the end allolactose only bumps into repressors and shape decides ' +
    'which one it fits.';

  static CONTROLS = [
    { type: 'button', id: 'send', label: 'Send the copyist' },
    { type: 'button', id: 'bend', label: 'Run the switch again' },
    { type: 'button', id: 'msg', label: 'Write the message again' },
    { type: 'button', id: 'rule', label: 'Play the switch again' },
    { type: 'button', id: 'drift', label: 'Let the lactose drift' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new LacRun();
    this._hold = {};
    this._t = 0;             // this beat's own script clock
    this._i = 0;             // how much of the script has run
    this._cheered = false;
    this._crowd = makeCrowd(14);
    this._drifted = false;
  }

  // -- the stage the slide is on -------------------------------------------------

  enter(stage) {
    this._hold = {};
    this._t = 0;
    this._i = 0;
    this._cheered = false;
    this._drifted = stage === S_CROWD;
    this._crowd = makeCrowd(14);
    if (stage === S_ROAD) { this._run.reset({ placed: true, span: 2.2 }); return; }
    if (stage === S_BEND || stage === S_RULE) { this._run.reset({ placed: true, span: 7.6 }); return; }
    if (stage === S_OPERON) {
      this._run.reset({ placed: true, lactose: true, span: 3.1 });
      this._run.run();
      return;
    }
    this._run.reset({ placed: true, lactose: true, span: 30 });   // the crowd bump beat
  }

  isControlHidden(id) {
    return { send: S_ROAD, bend: S_BEND, msg: S_OPERON, rule: S_RULE, drift: S_CROWD }[id] !== this.stage;
  }

  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._t = 0;
    this._i = 0;
    this._cheered = false;
    if (id === 'send') { this._run.reset({ placed: true, span: 2.2 }); this._run.run(); }
    else if (id === 'bend' || id === 'rule') { this._run.reset({ placed: true, span: 7.6 }); }
    else if (id === 'msg') { this._run.reset({ placed: true, lactose: true, span: 3.1 }); this._run.run(); }
    else if (id === 'drift') {
      this._crowd = makeCrowd(14);
      this._drifted = true;
      this._run.reset({ placed: true, lactose: true, span: 6 });
      this._run.run();
    }
    this.requestUiUpdate?.();
  }

  // -- the model ------------------------------------------------------------------

  update(d) {
    const script = SCRIPTS[this.stage] || [];
    this._t += d;
    while (this._i < script.length && this._t >= script[this._i][0]) {
      if (script[this._i][1] === 'in') this._run.setLactose(true);
      else this._run.setLactose(false);
      this._i++;
    }
    const ev = this._run.step(d);
    driftDots(this._run, d, this.clock);
    if (this.stage === S_CROWD) driftCrowd(this._crowd, d, this.clock);
    // beats 1 and 3 are one run: it starts as soon as the fold has let go
    if ((this.stage === S_BEND || this.stage === S_RULE) && this._run.open
      && !this._run.running && !this._run.done) this._run.run();
    if (ev === 'on' && this.stage === S_BEND && !this._cheered) {
      this._cheered = true;
      this.celebrate(SITE_X, REP.y - 20, 30);
    }
  }

  busy() {
    const script = SCRIPTS[this.stage] || [];
    return this._i < script.length || this._run.busy;
  }

  _chip(key, want) {
    const w = typeof want === 'string' ? { text: want } : want;
    const prev = this._hold[key];
    if (prev && prev.text === w.text) return prev;
    if (prev && this.clock - prev.at < 0.7) return prev;
    const next = { text: w.text, col: w.col, at: this.clock };
    this._hold[key] = next;
    return next;
  }

  // -- the picture ------------------------------------------------------------------

  draw(ctx, c, t) {
    const r = this._run;
    drawBath(ctx, c);
    const operon = this.stage === S_OPERON;
    const crowd = this.stage === S_CROWD;
    drawTape(ctx, c, { tags: !operon && !crowd, marked: true, genes: !operon });
    if (operon) this._operon(ctx, c);
    if (r.t > 0 || r.cutters > 0) drawMessage(ctx, c, r.n);
    else pill(ctx, c, 'one message', (colX(COL.g1[0]) + colX(COL.g3[1] - 1)) / 2, LAY.msgY, {
      bg: c.bgSurface, ink: c.labelMuted, size: 15,
    });

    if (this.stage === S_CROWD) { this._crowdBeat(ctx, c, t); this._crowdLabels(ctx, c); }
    else drawMotes(ctx, c, r);
    this._repressor(ctx, c, t);
    this._copyist(ctx, c, t);
    drawNumbers(ctx, c, { coins: r.coins, cutters: r.cutters });
    if (this.stage !== S_CROWD) {
      drawPockets(ctx, c, {
        gripOn: r.placed && r.grip > 0.5,
        lacOn: r.fill > 0.5,
        status: r.grip > 0.5 ? 'gripping the site' : 'bent off the site',
        statusCol: r.grip > 0.5 ? c.s4 : c.good,
      });
    }
    this._chipRow(ctx, c, t);
  }

  /** The bracket round promoter, site and all three genes: one unit. */
  _operon(ctx, c) {
    const x0 = colX(COL.pro[0]) - 26, x1 = colX(COL.g3[1] - 1) + 26;
    const y0 = LAY.band.y0 - 8, y1 = LAY.msgY + 28;
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 7]);
    rr(ctx, x0, y0, x1 - x0, y1 - y0, 14);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'the operon: one unit', (x0 + x1) / 2, LAY.tagY, { bg: c.accent, size: 15 });
  }

  _chipRow(ctx, c, t) {
    const r = this._run;
    const bath = this._chip('bath', r.lactose ? 'lactose: in the bath' : 'lactose: none');
    pill(ctx, c, bath.text, 16, LAY.chipY, {
      bg: r.lactose ? c.s6 : c.bgSurface, ink: r.lactose ? c.bgDeep : c.label, size: 15, align: 'left',
    });
    const call = this._chip('call', this._callout(c));
    pill(ctx, c, call.text, 340, LAY.chipY, { bg: call.col, size: 15, scale: call.pulse ? 1 + 0.05 * Math.sin(t * 5) : 1 });
    const gene = this._chip('gene', this.stage === S_CROWD ? 'shape decides' : r.geneState);
    pill(ctx, c, gene.text, 664, LAY.chipY, {
      bg: this.stage === S_CROWD ? c.s6 : !r.placed ? c.warning : r.open ? c.good : c.bad,
      size: 15, align: 'right',
    });
  }

  _repressor(ctx, c, t) {
    const r = this._run;
    drawRepressor(ctx, c, SITE_X, REP.y, REP.r, t, {
      grip: r.grip,
      bend: r.fill,
      docked: r.docked,
      mood: r.grip > 0.5 ? (r.running && r.phase === 'blocked' ? 'strain' : 'hold') : 'happy',
    });
    // the lactose on its way into the notch, so the docking is a journey
    if (r.dock >= 0) {
      const u = clamp(r.dock, 0, 1);
      const pocketX = SITE_X - REP.r * 0.6, pocketY = REP.y - REP.r * 0.64 - 17 * r.fill;
      drawLactose(ctx, c, DOCK_FROM.x + (pocketX - DOCK_FROM.x) * u, DOCK_FROM.y + (pocketY - DOCK_FROM.y) * u,
        LAY.molR * (1.2 - 0.3 * u), {});
    }
  }

  _copyist(ctx, c, t) {
    const r = this._run;
    const blocked = r.placed && !r.open;
    drawCopyist(ctx, c, r.cx, LAY.copyY, LAY.copyR, t, {
      working: r.phase === 'write' ? 1 : 0,
      grip: r.open ? 0.15 : 1,
      mood: blocked && r.running ? 'sad' : null,
    });
    if (r.phase === 'write') drawWriteLink(ctx, c, r.cx, Math.min(11, Math.floor(r.n)));
    if (this.stage !== S_CROWD && r.placed && !r.open) drawRoadblock(ctx, c);
  }

  /** The crowd beat: lactose drifting, two free repressors, and the roadblock. */
  _crowdBeat(ctx, c, t) {
    const r = this._run;
    if (!r.placed) return;
    for (const p of FREE_REPS) {
      const w = Math.sin(t * 2.2 + p.ph) * 0.09;
      drawRepressor(ctx, c, p.x, p.y, p.r, t, { grip: 0, bend: 0, mood: 'hold', spin: w });
    }
    for (const m of this._crowd.dots) drawLactose(ctx, c, m.x, m.y, 7, {});
  }

  _crowdLabels(ctx, c) {
    const x = (FREE_REPS[0].x + FREE_REPS[1].x) / 2;
    pill(ctx, c, 'free repressors', x, LAY.tagY, { bg: c.s4, size: 15 });
  }

  /** The one line that says what this beat is about. */
  _callout(c) {
    const r = this._run;
    const s = this.stage;
    if (s === S_ROAD) {
      if (r.running) return { text: 'the copyist lands', col: c.s5 };
      return { text: 'the road is blocked', col: c.bad, pulse: true };
    }
    if (s === S_BEND) {
      if (this._t < 1.9) return { text: 'allolactose finds the pocket', col: c.s6 };
      if (this._t < 4.8) return { text: 'the fold bends, it lets go', col: c.s6 };
      if (this._t < 5.3) return { text: 'one message, three cutters', col: c.good };
      if (r.grip < 0.9) return { text: 'the repressor straightens', col: c.s4 };
      return { text: 'the gene goes quiet', col: c.bad };
    }
    if (s === S_OPERON) {
      if (r.running && r.n < 12) return { text: 'one message, all three genes', col: c.s5 };
      return { text: 'Jacob and Monod, 1961', col: c.warning };
    }
    if (s === S_RULE) {
      if (this._t < 1.9) return { text: 'fits the second pocket', col: c.s6 };
      if (this._t < 4.8) return { text: 'bends it off the DNA', col: c.s4 };
      if (this._t < 5.3) return { text: 'the gene switches on', col: c.good };
      if (r.grip < 0.9) return { text: 'and straightens back', col: c.s4 };
      return { text: 'grips, bends, switches', col: c.accent };
    }
    return { text: this._drifted ? 'allolactose bumps into it' : 'let the lactose drift', col: c.s6, pulse: !this._drifted };
  }
}

/**
 * The drifting crowd. The molecules are held in a field called `dots`, which the
 * freeze probe reads as idle decoration: they are the Crowd beat's backdrop, and
 * the beat's content - a lactose finding a pocket by shape - is the docking the
 * model runs, not the drift.
 *
 * The jostle is driven by where each molecule is, not by the scene clock. The
 * clock has run for a different length of time depending on how the learner got
 * to this beat, so a clock-driven jostle leaves the same beat looking different
 * after a resume. The third argument is kept for older callers and unused.
 */
function makeCrowd(n) {
  const rnd = mulberry32(7);
  return {
    dots: Array.from({ length: n }, () => ({
      x: CROWD_BOX.x0 + rnd() * (CROWD_BOX.x1 - CROWD_BOX.x0),
      y: CROWD_BOX.y0 + rnd() * (CROWD_BOX.y1 - CROWD_BOX.y0),
      vx: (rnd() - 0.5) * 26,
      vy: (rnd() - 0.5) * 16,
    })),
  };
}

function driftCrowd(crowd, d) {
  for (const m of crowd.dots) {
    m.vx += Math.cos(m.y * 0.06) * 26 * d;
    m.vy += Math.sin(m.x * 0.05) * 22 * d;
    m.vx = clamp(m.vx, -46, 46);
    m.vy = clamp(m.vy, -30, 30);
    m.x += m.vx * d;
    m.y += m.vy * d;
    if (m.x < CROWD_BOX.x0) { m.x = CROWD_BOX.x0; m.vx = Math.abs(m.vx); }
    if (m.x > CROWD_BOX.x1) { m.x = CROWD_BOX.x1; m.vx = -Math.abs(m.vx); }
    if (m.y < CROWD_BOX.y0) { m.y = CROWD_BOX.y0; m.vy = Math.abs(m.vy); }
    if (m.y > CROWD_BOX.y1) { m.y = CROWD_BOX.y1; m.vy = -Math.abs(m.vy); }
  }
}
