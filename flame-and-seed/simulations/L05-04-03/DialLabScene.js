/**
 * DialLabScene - blk-l05-04-03-s03 (observe). The dial lab: a glass with one
 * enzyme and its substrate in it, a temperature dial, a pH dial and a chart.
 * Run temperature 0 to 80 and read the peak; cool it back and read nothing;
 * run pH 1 to 12 and read the peak; try a gut enzyme and a stomach enzyme on the
 * same pH run; open the inhibitor bin and add a molecule to the pocket.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens     - the enzyme and substrate as in the docking bay; temperature is
 *                the Crowd's jiggle; pH is loose hydrogen ions; the cuts are
 *                slowed so a dozen of them can be watched.
 *   1 Run temp - pH 7, the dial walks 0 to 80 and records a reading at each
 *                rung. The peak is marked; the fold readout flips at 60.
 *   2 Cool     - the dial walks back from 80 to 37. The reading stays at
 *                nothing: the chain is tangled, and cooling does not undo it.
 *   3 Run pH   - 37 degrees, pH walks 1 to 12. The peak pH is marked.
 *   4 Two      - the same pH run with a gut enzyme and a stomach enzyme: two
 *                curves, two peaks, and the stomach one useless at 8.
 *   5 Bin      - the three small molecules. Add one to the pocket and the rate
 *                falls; the record keeps every one that has been tried.
 *
 * Canvas: the water's surface, the ions drifting, the substrate docking and
 * being cut and the run's chart growing are all continuous motion. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, mix, darken, alpha, pill, popAt, leader, rr, ellipse, font, drawCard,
  ENZ, ENZ_IDS, MOLS, MOL_IDS, T_LADDER, P_LADDER, T_BACK, LAB, Lab, cuts,
  drawBench, drawBath, drawEnzyme, drawSubstrate, drawMolecule, drawThermometer,
  drawDial, drawPlot, cutCycle, dialAngle, dialValueAt, phSpan,
} from './DialLabKit.js';

const S_LENS = 0, S_TRUN = 1, S_COOL = 2, S_PHRUN = 3, S_TWO = 4, S_BIN = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TRUN, dwellMs: null }],
  [{ idx: S_COOL, dwellMs: null }],
  [{ idx: S_PHRUN, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_BIN, dwellMs: null }],
];

/** What each beat asks the learner to do, as a short chip. */
const ASK = {
  [S_TRUN]: 'run temperature 0 to 80',
  [S_COOL]: 'now cool it back to 37',
  [S_PHRUN]: 'run pH 1 to 12',
  [S_TWO]: 'try a gut and a stomach enzyme',
  [S_BIN]: 'add each molecule to the bath',
};

export class DialLabScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;      // the learner turns the dials on the canvas
  static ARIA_LABEL =
    'A glass of water with one enzyme and a starch fragment in it, a thermometer, a temperature dial, a pH dial ' +
    'and a chart of cuts per second. Run the temperature from 0 to 80 degrees at pH 7: the rate rises as ' +
    'collisions do to a peak of 250 cuts per second at 37 degrees, then falls off a cliff, and at 60 ' +
    'degrees the fold is gone so the rate is zero. Cool it back to 37 and the rate is still zero: the chain ' +
    'stays tangled. Run pH from 1 to 12 at 37 degrees and this enzyme peaks at pH 7. A gut enzyme peaks near ' +
    'pH 8 and a stomach enzyme near pH 2, useless at 8 because the charges there are wrong. Add a small ' +
    'molecule to the pocket and the rate falls without the fold changing.';

  static CONTROLS = [
    { type: 'button', id: 'tRun', label: 'Run temperature 0 to 80' },
    { type: 'button', id: 'cool', label: 'Cool back to 37' },
    { type: 'button', id: 'pRun', label: 'Run pH 1 to 12' },
    { type: 'select', id: 'enz', label: 'Enzyme:', options: ENZ_IDS.map((id) => ({ value: id, label: ENZ[id].short })) },
    { type: 'select', id: 'mol', label: 'Add to the bath:', options: MOL_IDS.map((id) => ({ value: id, label: MOLS.find((m) => m.id === id).name })) },
    { type: 'button', id: 'clear', label: 'Empty the pocket' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lab = new Lab();
    this._drag = null;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 3, y + 2, 12, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x + 8, y - 1, 7, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
        },
        text: 'enzyme and substrate as in the docking bay',
      },
      {
        icon: (g, x, y, t) => {
          for (let i = 0; i < 3; i++) {
            const a = t * 3 + i * 2.1;
            g.beginPath();
            g.arc(x + Math.cos(a) * 8, y + Math.sin(a * 1.3) * 5, 3, 0, Math.PI * 2);
            g.fillStyle = c.s7; g.fill();
          }
        },
        text: 'temperature is the Crowd\u2019s jiggle',
        sub: 'more jiggle, more collisions',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 3; i++) {
            g.beginPath(); g.arc(x - 8 + i * 8, y, 3.2, 0, Math.PI * 2);
            g.fillStyle = c.accent; g.fill();
          }
        },
        text: 'pH is loose hydrogen ions',
        sub: 'they change the charges on the fold',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2);
          g.strokeStyle = c.s2; g.lineWidth = 4; g.stroke();
        },
        text: 'the cuts run 1000\u00d7 slower than life',
        sub: 'so a dozen of them can be watched',
      },
    ];
  }

  // -- Beats ----------------------------------------------------------------------------

  enter(stage) {
    const lab = this._lab;
    lab.stage = stage;
    if (stage === S_LENS) {
      lab.reset();
    } else if (stage === S_TRUN) {
      lab.mode = 'T';
      lab.molId = null;
      lab.tRun = [];
      lab.peakT = null;
      lab.result = { text: 'run temperature 0 to 80', col: 'accent', t: 0 };
    } else if (stage === S_COOL) {
      lab.mode = 'T';
      lab.molId = null;
      // what beat 1 measured is what this beat cools from; a direct mount to
      // this beat still gets a full temperature curve
      if (lab.tRun.length < 2) lab.tRun = T_LADDER.map((T) => ({ T, cuts: lab.rateAtT(T) }));
      lab.T = 80;
      lab.gone = true;            // the fold does not come back with the heat
      lab.result = { text: 'cool it back to 37', col: 'accent', t: 0 };
    } else if (stage === S_PHRUN) {
      lab.mode = 'pH';
      lab.molId = null;
      lab.T = 37;                 // the pH run is done at 37 degrees
      lab.gone = false;
      lab.resetPRuns();
      lab.result = { text: 'run pH 1 to 12', col: 'accent', t: 0 };
    } else if (stage === S_TWO) {
      lab.mode = 'pH';
      lab.molId = null;
      lab.resetPRuns();
      lab.enzId = 'gut';
      lab.T = 37;
      lab.gone = false;
      lab.result = { text: 'gut enzyme first', col: ENZ.gut.col, t: 0 };
    } else if (stage === S_BIN) {
      lab.mode = 'pH';
      lab.enzId = 'human';
      lab.T = 37;
      lab.pH = 7;
      lab.molId = null;
      lab.gone = false;
      lab.resetPRuns();
      lab.result = { text: 'open the inhibitor bin', col: 'accent', t: 0 };
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    if (s === S_LENS) return true;
    if (id === 'tRun') return s !== S_TRUN;
    if (id === 'cool') return s !== S_COOL;
    if (id === 'pRun') return s !== S_PHRUN && s !== S_TWO;
    if (id === 'enz') return s !== S_TWO;
    if (id === 'mol' || id === 'clear') return s !== S_BIN;
    return false;
  }
  isControlDisabled() { return this._lab.busy; }
  getControlValue(id) {
    if (id === 'enz') return this._lab.enzId;
    if (id === 'mol') return this._lab.molId ?? undefined;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const lab = this._lab;
    if (id === 'tRun') lab.run('T');
    else if (id === 'cool') lab.startCool();
    else if (id === 'pRun') lab.run('pH');
    else if (id === 'enz') lab.setEnz(value);
    else if (id === 'mol') lab.addMol(value);
    else if (id === 'clear') lab.clearMol();
    this.requestUiUpdate?.();
  }

  // -- Pointer: turn a dial, or take a molecule from the bin -------------------------

  pointerDown(p) {
    const t = this._dialAt(p);
    if (t) { this._drag = t; return; }
    const s = this._binHit(p);
    if (s) this._lab.addMol(s);
  }

  pointerMove(p) {
    if (!this._drag) return false;
    const lab = this._lab;
    const d = this._drag;
    const ang = Math.atan2(p.y - d.cy, p.x - d.cx);
    const u = dialValueAt(ang);
    if (u == null) return false;
    if (d.kind === 'T') lab.setT(d.lo + u * (d.hi - d.lo));
    else lab.setPH(d.lo + u * (d.hi - d.lo));
    return true;
  }

  pointerUp() { this._drag = null; }

  /** Which dial a point is on, or null. */
  _dialAt(p) {
    for (const [kind, g, lo, hi] of [['T', LAB.dialT, 0, 80], ['pH', LAB.dialP, 1, 12]]) {
      const r = Math.hypot(p.x - g.cx, p.y - g.cy);
      if (r <= g.r * 1.12) {
        const ang = Math.atan2(p.y - g.cy, p.x - g.cx);
        if (dialValueAt(ang) == null) continue;
        return { kind, cx: g.cx, cy: g.cy, lo, hi };
      }
    }
    return null;
  }

  /** The inhibitor bin's slots, drawn along the bottom of the log card. */
  _binSlots() {
    return MOLS.map((m, i) => ({ m, x: LAB.log.x + 66 + i * 84, y: LAB.log.y + 128 }));
  }
  _binHit(p) {
    if (this.stage !== S_BIN) return null;
    for (const s of this._binSlots()) {
      if (Math.abs(p.x - s.x) < 40 && Math.abs(p.y - s.y) < 40) return s.m.id;
    }
    return null;
  }

  // -- Frame ----------------------------------------------------------------------------

  update(d) {
    const lab = this._lab;
    const ended = lab.step(d);
    if (ended === 'tempDone') {
      lab.pushLog(`run done: peak ${lab.peakCuts} at ${lab.peakT}\u00b0C`, 'good');
      this.celebrate(500, 190, 22);
    } else if (ended === 'phDone') {
      lab.pushLog(`pH run done: peak ${lab.peakPH}`, 'good');
      this.celebrate(500, 190, 20);
    } else if (ended === 'cooled') {
      lab.pushLog(`cooled to 37: still ${lab.rate} cuts`, 'bad');
      this.celebrate(500, 210, 24);
    }
  }

  /** A run, the cool-back, or a result chip still on its way out. */
  busy() {
    const r = this._lab.result;
    return this._lab.busy || (!!r && r.t < 3.4);
  }

  // -- Painting -------------------------------------------------------------------------

  draw(ctx, c, t) {
    const lab = this._lab;
    drawBench(ctx, c);
    this._drawDials(ctx, c, t);
    if (this.stage === S_LENS) {
      this._drawBath(ctx, c, t, true);
      return;
    }
    this._drawBath(ctx, c, t, false);
    this._drawChart(ctx, c, t);
    this._drawLog(ctx, c, t);

    pill(ctx, c, 'the dial lab', 16, 26, { bg: c.s5, size: 16, align: 'left' });
    if (lab.result) {
      const p = popAt(lab.result.t, 0);
      if (p) pill(ctx, c, lab.result.text, 664, 26, { bg: c[lab.result.col] || c.accent, size: 15, align: 'right', ...p });
    } else {
      const q = popAt(this.age, 0.3);
      if (ASK[this.stage] && q && !this._beatDone()) {
        pill(ctx, c, ASK[this.stage], 664, 26, { bg: c.accent, size: 15, align: 'right', ...q, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
    }
  }

  /** True once the learner has done what this beat asked for. */
  _beatDone() {
    const f = this._lab.found;
    if (this.stage === S_TRUN) return f.peak;
    if (this.stage === S_COOL) return f.cool;
    if (this.stage === S_PHRUN) return f.phPeak;
    if (this.stage === S_TWO) return this._lab.pRun.length > 2 && this._lab.pRun2.length > 2;
    if (this.stage === S_BIN) return Object.keys(this._lab.molTested).length >= 2;
    return false;
  }

  _drawBath(ctx, c, t, bare) {
    const lab = this._lab;
    const box = LAB.bath;
    drawBath(ctx, c, box, { t, ph: lab.pH, ripple: lab.T * 0.05 });
    const e = lab.enz;
    const ex = box.x + box.w * 0.42;
    const ey = box.y + box.h * 0.56;
    const r = 46;
    // the enzyme, with the pocket closing as the substrate goes in
    const cy = cutCycle(t, lab.rate, lab.molId);
    const docked = cy.cutting ? 1 : cy.inU;
    drawEnzyme(ctx, c, ex, ey, r, {
      t, col: c[e.col], fold: lab.fold, close: cy.period ? docked : 0,
      jam: lab.molId,
      face: lab.dead ? 'dead' : lab.fold < 0.6 ? 'strain' : 'happy',
    });
    // the substrate, on its way in and out again
    if (cy.period) {
      const sx = ex + r * 1.52 - cy.inU * (r * 0.56);
      const sy = ey + r * 0.04 - Math.sin(cy.inU * Math.PI) * 11;
      drawSubstrate(ctx, c, sx, sy, 9, {
        t, ph: cy.inU * 3, alpha: cy.cutting ? Math.max(0, 1 - (cy.u - 0.78) * 4.5) : 1,
      });
    }
    if (cy.cutting) {
      const p = (cy.u - 0.78) / 0.22;
      ctx.save();
      ctx.globalAlpha *= 1 - p;
      for (let i = 0; i < 5; i++) {
        const a = -0.9 + i * 0.45;
        ctx.beginPath();
        ctx.moveTo(ex + r * 0.7, ey);
        ctx.lineTo(ex + r * (0.9 + p * 0.7), ey + Math.sin(a) * 16);
        ctx.strokeStyle = c.good;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }
    // the thermometer, standing in the glass
    drawThermometer(ctx, c, box.x + box.w - 26, box.y + box.h - 26, box.h * 0.62, lab.T, t, { den: e.denT });
    if (bare) return;
    pill(ctx, c, `${lab.T}\u00b0C`, box.x + box.w - 62, box.y + box.h - 24, { bg: lab.dead ? c.bad : c.s2, size: 14 });
    pill(ctx, c, `pH ${lab.pH}`, box.x + 34, box.y + 24, { bg: c.accent, size: 14 });
    pill(ctx, c, e.short, box.x + box.w - 30, box.y + 24, { bg: c[e.col], size: 14, align: 'right' });
    // the readout card under the glass
    const rb = LAB.read;
    drawCard(ctx, c, rb.x, rb.y, rb.w, rb.h);
    const rate = lab.rate;
    const pop = 1 + 0.12 * (cy.cutting ? 1 - (cy.u - 0.78) * 4 : 0);
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('cuts / s', rb.x + 14, rb.y + 16);
    pill(ctx, c, lab.foldWord, rb.x + rb.w - 12, rb.y + 16, { bg: c[lab.foldCol], size: 14, align: 'right' });
    ctx.font = font(c, 800, Math.round(28 * pop), true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = rate > 0 ? c.good : c.bad;
    ctx.fillText(String(rate), rb.x + 14, rb.y + 46);
    pill(ctx, c, `best at ${e.optT}\u00b0C`, rb.x + rb.w - 12, rb.y + 46, { bg: c[e.col], size: 14, align: 'right' });
  }

  _drawDials(ctx, c, t) {
    const lab = this._lab;
    const e = lab.enz;
    const hotT = this._drag && this._drag.kind === 'T';
    const hotP = this._drag && this._drag.kind === 'pH';
    const [lo, hi] = phSpan(e);
    drawDial(ctx, c, {
      cx: LAB.dialT.cx, cy: LAB.dialT.cy, r: LAB.dialT.r,
      lo: 0, hi: 80, value: lab.T, unit: '\u00b0C', col: c.s2,
      ticks: [0, 10, 20, 30, 40, 50, 60, 70, 80], majorEvery: 20,
      band: [e.denT - 8, 80], hot: hotT, t, label: 'temperature',
    });
    drawDial(ctx, c, {
      cx: LAB.dialP.cx, cy: LAB.dialP.cy, r: LAB.dialP.r,
      lo: 1, hi: 12, value: lab.pH, unit: 'pH', col: c.accent,
      ticks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], majorEvery: 1,
      good: [lo, hi], hot: hotP, t, label: 'acidity',
    });
  }

  _drawChart(ctx, c, t) {
    const lab = this._lab;
    const s = this.stage;
    const onP = s === S_PHRUN || s === S_TWO || s === S_BIN;
    const box = LAB.plot, area = LAB.area;
    const o = {
      box, area, yMax: LAB.yMax,
      xMin: onP ? 1 : 0, xMax: onP ? 12 : 80,
      xTicks: onP ? [1, 4, 7, 10, 12] : [0, 20, 40, 60, 80],
      xLabel: onP ? 'pH' : 'temperature, \u00b0C',
      yTicks: [0, 100, 200],
      yLabel: onP ? 'against pH' : 'against temperature',
      title: 'cuts per second',
      legend: null,
      lines: [],
      marks: [],
      cursor: null,
    };
    let band = false;
    if (!onP) {
      o.lines.push({ pts: T_LADDER.map((T) => [T, lab.rateAtT(T)]), col: c[lab.enz.col], faint: true });
      if (lab.tRun.length > 1) {
        o.lines.push({ pts: lab.tRun.map((m) => [m.T, m.cuts]), col: c[lab.enz.col] });
      }
      o.cursor = { x: lab.T, col: c.s2 };
      if (lab.peakT != null && lab.tRun.length > 3) {
        o.marks.push({ x: lab.peakT, y: lab.peakCuts, text: `peak ${lab.peakCuts}`, col: c.good });
      }
      band = true;
    } else if (s === S_TWO) {
      // each curve in the colour of the enzyme it was measured with
      const gE = ENZ[lab.phSlotEnz.pRun] || ENZ.gut;
      const sE = ENZ[lab.phSlotEnz.pRun2] || ENZ.stomach;
      o.lines.push({ pts: modelPH(gE), col: c[gE.col], faint: true });
      o.lines.push({ pts: modelPH(sE), col: c[sE.col], faint: true });
      if (lab.pRun.length > 1) o.lines.push({ pts: lab.pRun.map((m) => [m.pH, m.cuts]), col: c[gE.col] });
      if (lab.pRun2.length > 1) o.lines.push({ pts: lab.pRun2.map((m) => [m.pH, m.cuts]), col: c[sE.col] });
      o.cursor = { x: lab.pH, col: c.accent };
      o.legend = [
        { text: gE.short, col: c[gE.col] },
        { text: sE.short, col: c[sE.col] },
      ];
      if (lab.pRun.length > 2) {
        const g = lab.pRun.reduce((m, x) => (x.cuts > m.cuts ? x : m), lab.pRun[0]);
        o.marks.push({ x: g.pH, y: g.cuts, text: `pH ${g.pH}`, col: c[gE.col] });
      }
      if (lab.pRun2.length > 2) {
        const s2 = lab.pRun2.reduce((m, x) => (x.cuts > m.cuts ? x : m), lab.pRun2[0]);
        o.marks.push({ x: s2.pH, y: s2.cuts, text: `pH ${s2.pH}`, col: c[sE.col] });
      }
    } else {
      o.lines.push({ pts: modelPH(lab.enz), col: c[lab.enz.col], faint: true });
      if (lab.pRun.length > 1) o.lines.push({ pts: lab.pRun.map((m) => [m.pH, m.cuts]), col: c[lab.enz.col] });
      o.cursor = { x: lab.pH, col: c.accent };
      // the inhibitor beat: the bath's own reading, sitting on the model curve
      if (s === S_BIN) o.point = { x: lab.pH, y: lab.rate, col: lab.mol ? c[lab.mol.col] : c[lab.enz.col] };
      if (lab.peakPH != null && lab.pRun.length > 3) {
        const v = lab.pRun.find((m) => m.pH === lab.peakPH);
        o.marks.push({ x: v.pH, y: v.cuts, text: `peak ${v.cuts}`, col: c.good });
      }
    }
    drawPlot(ctx, c, o);
    // these go on after the card, or the card paints over them
    if (band) ctxSaveBand(ctx, c, plotXLocal(area, 0, 80, lab.enz.denT), area, 'fold: gone');
    // the badge belongs to the stomach curve, and only while that is what pRun2 holds
    if (s === S_TWO && lab.phSlotEnz.pRun2 === 'stomach' && lab.pRun2.length > 2) {
      const p8 = plotXLocal(area, 1, 12, 8);
      pill(ctx, c, 'stomach at 8: nothing', p8, area.y1 - 16, { bg: c.bad, size: 14 });
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = alpha(c.bad, 0.7);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p8, area.y0);
      ctx.lineTo(p8, area.y1);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawLog(ctx, c, t) {
    const lab = this._lab;
    const box = LAB.log;
    const bin = this.stage === S_BIN;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, bin ? 'the inhibitor bin' : 'your readings', box.x + 12, box.y + 2, {
      bg: c.labelMuted, size: 14, align: 'left',
    });
    if (bin) { this._drawBin(ctx, c, t); return; }
    const rows = lab.logRows();
    if (rows.length) {
      rows.forEach((r, i) => {
        const y = box.y + 36 + i * 26;
        ctx.font = font(c, 800, 15);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = c.label;
        ctx.fillText(r.text, box.x + 16, y);
        pill(ctx, c, r.col === 'bad' ? 'nothing' : 'read', box.x + box.w - 14, y, {
          bg: r.col === 'bad' ? c.bad : c.good, size: 14, align: 'right',
        });
      });
    } else {
      pill(ctx, c, 'nothing measured yet', box.x + box.w / 2, box.y + 70, {
        bg: c.labelMuted, size: 15,
      });
    }
  }

  /** The bin: three small molecules, and the one that is in the bath. */
  _drawBin(ctx, c, t) {
    const lab = this._lab;
    const box = LAB.log;
    for (const s of this._binSlots()) {
      const inBath = lab.molId === s.m.id;
      drawMolecule(ctx, c, s.x, s.y, 15, s.m.id, inBath ? 0 : t);
      pill(ctx, c, s.m.name, s.x, s.y + 28, {
        bg: inBath ? c[s.m.col] : c.labelMuted, size: 14,
      });
    }
    if (lab.molId) {
      const m = lab.mol;
      const q = popAt(this.age, 0.2);
      if (q) {
        pill(ctx, c, `${m.name} in the pocket`, box.x + box.w / 2, box.y + 58, { bg: c[m.col], size: 15, ...q });
        pill(ctx, c, `${lab.rate} cuts, from ${lab.rateAtPH(lab.pH) || lab.rateAtT(37)}`, box.x + box.w / 2, box.y + 86, { bg: c.bad, size: 14 });
      }
    } else {
      pill(ctx, c, 'tap a molecule to add it', box.x + box.w / 2, box.y + 58, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }
}

// Local helpers: the two are tiny and only the chart needs them.
function modelPH(e) { return P_LADDER.map((pH) => [pH, cuts(e, 37, pH, null)]); }
function plotXLocal(area, xMin, xMax, v) { return area.x0 + (area.x1 - area.x0) * ((v - xMin) / (xMax - xMin)); }
function ctxSaveBand(ctx, c, gx, area, text) {
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = alpha(c.bad, 0.75);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(gx, area.y0 - 4);
  ctx.lineTo(gx, area.y1);
  ctx.stroke();
  ctx.restore();
  pill(ctx, c, text, gx + 6, area.y1 - 14, { bg: c.bad, size: 14, align: 'left' });
}
