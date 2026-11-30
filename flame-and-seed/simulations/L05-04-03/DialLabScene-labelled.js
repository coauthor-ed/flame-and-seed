/**
 * DialLabScene-labelled - blk-l05-04-03-s04 (explain). Replays what the dial lab
 * measured, one paragraph at a time: the temperature curve and the cliff at
 * 60, what an optimum is (a human enzyme, a hot-spring one), the pH optimum
 * (gut near 8, stomach near 2 and nothing at 8), a molecule sitting in the
 * pocket, and the pocket closing around the substrate. The last beat is the
 * three nails.
 *
 * Beats (splitSteps counts 6):
 *   0 The cliff  - the temperature curve draws itself; the fold flips at 60;
 *                  the cool-back comes down the axis at nothing and stays there.
 *   1 Optimum    - two curves side by side: a human enzyme peaking at body
 *                  temperature, a hot-spring one at 80 degrees on a wider axis,
 *                  so its curve turns over at 92 where the eye can see it.
 *   2 pH         - the same bell on a pH axis: gut near 8, stomach near 2, and
 *                  the stomach curve at nothing where pH is 8.
 *   3 Inhibitor  - a small molecule sits in the pocket. The substrate cannot
 *                  get in and the rate falls; the fold never moved.
 *   4 Induced fit- the pocket closing around the substrate, changing shape as
 *                  the substrate enters.
 *   5 Nails      - three cards: an optimum temperature, an optimum pH, and an
 *                  inhibitor in the pocket.
 *
 * Canvas: the curve growing, the substrate travelling and the pocket closing are
 * all motion, so the scene animates. Chips only. "Play it again" replays the beat.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  alpha, mix, darken, lighten, pill, popAt, rr, ellipse, font, drawCard, drawWall, drawShelf, leader,
  ENZ, MOLS, T_LADDER, HOT_LADDER, P_LADDER, PEAK_CUTS, LAB, TWOPLOT, ZOOM,
  rateAt, foldAt, cuts, cutCycle,
  drawBath, drawEnzyme, drawEnzymeFace, drawSubstrate, drawMolecule, drawPlot, drawSeed,
} from './DialLabKit.js';

const S_CLIFF = 0, S_OPT = 1, S_PH = 2, S_INH = 3, S_FIT = 4, S_NAILS = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_CLIFF, dwellMs: null }],
  [{ idx: S_OPT, dwellMs: null }],
  [{ idx: S_PH, dwellMs: null }],
  [{ idx: S_INH, dwellMs: null }],
  [{ idx: S_FIT, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** How long each beat's little move takes, and what it is called. */
const SCRIPT = {
  [S_CLIFF]: { name: 'the cliff', secs: 4.4 },
  [S_OPT]: { name: 'the optimum', secs: 3.0 },
  [S_PH]: { name: 'the pH optimum', secs: 3.4 },
  [S_INH]: { name: 'the inhibitor', secs: 3.6 },
  [S_FIT]: { name: 'induced fit', secs: 3.6 },
  [S_NAILS]: { name: 'what this nails', secs: 2.4 },
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** 0..1 through this beat's move. */
const run = (age, secs, at = 0.35) => clamp01((age - at) / secs);

export class DialLabSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The dial lab, replayed. Cuts per second rise with temperature as collisions do, to a peak of 250 cuts per ' +
    'second at 37 degrees, then fall off a cliff: at 60 degrees the fold has gone, and cooling back to 37 ' +
    'leaves the rate at nothing. The temperature at which an enzyme works fastest is its optimum: about body ' +
    'temperature for a human enzyme, 80 degrees for one from a hot-spring bacterium, which folds apart at 92. ' +
    'pH has an optimum too: a gut enzyme peaks near pH 8 and a stomach enzyme near pH 2, useless at 8 because ' +
    'the charges there are wrong. A small molecule that fits the pocket and sits there without reacting is an ' +
    'inhibitor: the substrate cannot enter and cuts per second fall, with the fold unchanged; many poisons and ' +
    'many medicines are inhibitors. The pocket closing around the substrate, changing its own shape as it ' +
    'enters, is induced fit.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Play it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._t0 = 0;      // when this beat's move started, so "again" can replay it
  }

  enter(stage) { this._t0 = 0; }

  isControlHidden() { return this.stage === S_NAILS; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this._t0 = this.age;
    this.requestUiUpdate?.();
  }

  update() {}

  busy() { return this.age - this._t0 < (SCRIPT[this.stage]?.secs ?? 0) + 0.6; }

  draw(ctx, c, t) {
    const s = this.stage;
    const u = run(this.age - this._t0, SCRIPT[s]?.secs ?? 2, 0.3);
    drawWall(ctx, c);
    if (s === S_CLIFF) this._drawCliff(ctx, c, t, u);
    else if (s === S_OPT) this._drawOpt(ctx, c, t, u);
    else if (s === S_PH) this._drawPh(ctx, c, t, u);
    else if (s === S_INH) this._drawInhibitor(ctx, c, t, u);
    else if (s === S_FIT) this._drawFit(ctx, c, t, u);
    else this._drawNails(ctx, c, t, u);
    // the title chip, top left, and the move's own name, top right
    pill(ctx, c, 'the dial lab', 16, 26, { bg: c.s5, size: 16, align: 'left' });
    const q = popAt(this.age - this._t0, 0.2);
    if (q) pill(ctx, c, SCRIPT[s].name, 664, 26, { bg: c.accent, size: 15, align: 'right', ...q });
  }

  // -- Beat 0: the cliff -------------------------------------------------------------

  _drawCliff(ctx, c, t, u) {
    const e = ENZ.human;
    const box = LAB.plot, area = LAB.area;
    const pts = T_LADDER.map((T) => [T, cuts(e, T, 7, null)]);
    const shown = u * (pts.length - 1) + 1;
    const cut = pts.slice(0, Math.ceil(shown));
    const o = {
      box, area, yMax: LAB.yMax, xMin: 0, xMax: 80,
      xTicks: [0, 20, 40, 60, 80], xLabel: 'temperature, \u00b0C',
      yTicks: [0, 100, 200], yLabel: 'against temperature',
      title: 'cuts per second',
      lines: [{ pts: cut, col: c[e.col] }],
      marks: [],
    };
    drawPlot(ctx, c, o);
    // the band where the fold is gone
    const gx = plotXAt(area, 0, 80, e.denT);
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = alpha(c.bad, 0.8);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(gx, area.y0);
    ctx.lineTo(gx, area.y1);
    ctx.stroke();
    ctx.restore();
    if (u > 0.55) {
      const p = popAt(this.age - this._t0, 0.3 + 0.55 * SCRIPT[S_CLIFF].secs);
      if (p) pill(ctx, c, 'fold: gone', gx + 6, area.y1 - 14, { bg: c.bad, size: 14, align: 'left', ...p });
    }
    // the peak, once the curve has reached it
    if (u > 0.42) {
      const pk = pts.reduce((m, x) => (x[1] > m[1] ? x : m), pts[0]);
      const p = popAt(this.age - this._t0, 0.3 + 0.42 * SCRIPT[S_CLIFF].secs);
      if (p) {
        o.marks.push({ x: pk[0], y: pk[1], text: `peak ${pk[1]}`, col: c.warning });
        drawPlot(ctx, c, o);
      }
    }
    // the cool-back: from 80 down to 37, along nothing
    if (u > 0.82) {
      const p = popAt(this.age - this._t0, 0.3 + 0.82 * SCRIPT[S_CLIFF].secs);
      const back = 80 - (80 - 37) * clamp01((u - 0.82) / 0.18);
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(plotXAt(area, 0, 80, 80), area.y1);
      ctx.lineTo(plotXAt(area, 0, 80, back), area.y1);
      ctx.stroke();
      ctx.restore();
      if (p) pill(ctx, c, 'cooled to 37: still 0', 566, area.y1 - 60, { bg: c.bad, size: 15, ...p });
    }
    // the bath beside it, dead at 60 and dead again after cooling
    const T = u > 0.82 ? 37 : Math.min(80, Math.round(u * 8) * 10);
    this._drawSmallBath(ctx, c, t, T, 7, 0, u, ENZ.human, u > 0.2);
    pill(ctx, c, u > 0.82 ? 'back at 37\u00b0C' : `${T}\u00b0C`, 150, 62, { bg: u > 0.82 ? c.bad : c.s2, size: 14 });
    this._drawStrip(ctx, c, u, [
      { text: 'peak 250 at 37\u00b0C', col: c.good },
      { text: 'fold gone at 60\u00b0C', col: c.bad },
      { text: 'back at 37: still 0', col: c.warning },
    ]);
  }

  /** Three reading chips along the bottom, chained by measured width. */
  _drawStrip(ctx, c, u, chips) {
    const box = { x: 24, y: 372, w: 632, h: 78 };
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, 'what the run showed', box.x + 14, box.y + 2, { bg: c.labelMuted, size: 14, align: 'left' });
    let px = box.x + 24;
    chips.forEach((k, i) => {
      const p = popAt(u, 0.15 + i * 0.12);
      if (!p) return;
      const r = pill(ctx, c, k.text, px, box.y + 50, { bg: k.col, size: 15, align: 'left', ...p });
      px = r.x0 + r.w + 10;
    });
  }

  // -- Beat 1: the optimum -----------------------------------------------------------

  _drawOpt(ctx, c, t, u) {
    // the hot-spring panel runs out to 100, past its 80-degree optimum, so its
    // curve turns over inside the plot and the label marks a maximum you can see
    const pair = [
      { g: TWOPLOT.a, e: ENZ.human, yMax: 260, word: 'body temperature', col: c[ENZ.human.col], ladder: T_LADDER, xMax: 80 },
      { g: TWOPLOT.b, e: ENZ.hot, yMax: 1600, word: 'a hot spring', col: c[ENZ.hot.col], ladder: HOT_LADDER, xMax: 100 },
    ];
    pair.forEach((p, i) => {
      const pts = p.ladder.map((T) => [T, cuts(p.e, T, 7, null)]);
      const shown = clamp01((u - i * 0.16) / 0.84) * (pts.length - 1) + 1;
      drawPlot(ctx, c, {
        box: p.g.box, area: p.g.area, yMax: p.yMax, xMin: 0, xMax: p.xMax,
        xTicks: p.xMax === 100 ? [0, 20, 40, 60, 80, 100] : [0, 20, 40, 60, 80],
        xLabel: 'temperature, \u00b0C',
        yTicks: p.yMax === 260 ? [0, 100, 200] : [0, 400, 800],
        yLabel: 'cuts / s',
        title: p.e.short,
        lines: [{ pts: pts.slice(0, Math.ceil(shown)), col: p.col }],
        marks: [],
      });
      if (u > 0.55 + i * 0.16) {
        const pk = pts.reduce((m, x) => (x[1] > m[1] ? x : m), pts[0]);
        const q = popAt(this.age - this._t0, 0.3 + (0.55 + i * 0.16) * SCRIPT[S_OPT].secs);
        if (q) {
          const px = plotXAt(p.g.area, 0, p.xMax, pk[0]);
          const py = plotYAt(p.g.area, p.yMax, pk[1]);
          const w = 12 * 7.7 + 24;
          pill(ctx, c, `${pk[0]}\u00b0C: ${pk[1]}`, px + 22 + w > p.g.area.x1 ? px - 22 : px + 22, py, {
            bg: c.good, size: 14, align: px + 22 + w > p.g.area.x1 ? 'right' : 'left', ...q,
          });
        }
      }
    });
    pill(ctx, c, 'the optimum: where it works fastest', 452, 424, { bg: c.accent, size: 15 });
    pill(ctx, c, 'the best shape the fold can hold', 452, 462, { bg: c.labelMuted, size: 15 });
    this._drawMiniBath(ctx, c, t, ENZ.human, 36, 382, 186, 108, 30);
  }

  // -- Beat 2: the pH optimum ---------------------------------------------------------

  _drawPh(ctx, c, t, u) {
    const box = LAB.plot, area = LAB.area;
    const gut = P_LADDER.map((pH) => [pH, cuts(ENZ.gut, 37, pH, null)]);
    const stom = P_LADDER.map((pH) => [pH, cuts(ENZ.stomach, 37, pH, null)]);
    const n1 = Math.ceil(clamp01(u / 0.5) * (gut.length - 1) + 1);
    const n2 = Math.ceil(clamp01((u - 0.4) / 0.6) * (stom.length - 1) + 1);
    drawPlot(ctx, c, {
      box, area, yMax: LAB.yMax, xMin: 1, xMax: 12,
      xTicks: [1, 4, 7, 10, 12], xLabel: 'pH',
      yTicks: [0, 100, 200], yLabel: 'against pH',
      title: 'two enzymes, 37\u00b0C',
      legend: [
        { text: 'gut', col: c[ENZ.gut.col] },
        { text: 'stomach', col: c[ENZ.stomach.col] },
      ],
      lines: [
        { pts: gut.slice(0, n1), col: c[ENZ.gut.col] },
        { pts: stom.slice(0, n2), col: c[ENZ.stomach.col] },
      ],
      marks: [],
    });
    if (u > 0.42) {
      const q = popAt(this.age - this._t0, 0.3 + 0.42 * SCRIPT[S_PH].secs);
      const g = gut.reduce((m, x) => (x[1] > m[1] ? x : m), gut[0]);
      if (q) {
        const px = plotXAt(area, 1, 12, g[0]);
        const py = plotYAt(area, LAB.yMax, g[1]);
        const w = 5 * 8.2 + 26;
        pill(ctx, c, `pH ${g[0]}`, px + 22 + w > area.x1 ? px - 22 : px + 22, py, {
          bg: c[ENZ.gut.col], size: 14, align: px + 22 + w > area.x1 ? 'right' : 'left', ...q,
        });
      }
    }
    if (u > 0.72) {
      const q = popAt(this.age - this._t0, 0.3 + 0.72 * SCRIPT[S_PH].secs);
      if (q) {
        const sx = plotXAt(area, 1, 12, 2);
        pill(ctx, c, `pH ${ENZ.stomach.optPH}`, sx + 22, plotYAt(area, LAB.yMax, PEAK_CUTS), { bg: c[ENZ.stomach.col], size: 14, align: 'left', ...q });
      }
    }
    this._drawSmallBath(ctx, c, t, 37, ENZ.stomach.optPH, rateAt(ENZ.stomach, 37, ENZ.stomach.optPH), u, ENZ.stomach);
    pill(ctx, c, 'stomach enzyme, pH 2', 150, 62, { bg: c[ENZ.stomach.col], size: 14 });
    this._drawStrip(ctx, c, u, [
      { text: 'gut: pH 8', col: c[ENZ.gut.col] },
      { text: 'stomach: pH 2', col: c[ENZ.stomach.col] },
      { text: 'nothing at pH 8', col: c.bad },
    ]);
  }

  // -- Beat 3: the inhibitor ----------------------------------------------------------

  _drawInhibitor(ctx, c, t, u) {
    const e = ENZ.human;
    const full = rateAt(e, 37, 7, null);
    const mol = MOLS[1];
    const got = clamp01(u / 0.35);
    const jammed = got > 0.5;
    const now = full * (1 - mol.jam * (jammed ? 1 : 0));
    this._drawZoomBath(ctx, c, t, ZOOM, 78, {
      fold: 1, jam: jammed ? mol.id : null, blocked: jammed, t, inU: jammed ? 0 : u * 1.2,
    });
    if (jammed) {
      const q = popAt(this.age - this._t0, 0.3 + 0.62 * SCRIPT[S_INH].secs);
      if (q) {
        pill(ctx, c, 'inhibitor', 170, 122, { bg: c.warning, size: 18, ...q });
        pill(ctx, c, 'the fold never moved', 400, 122, { bg: c.accent, size: 15, ...q });
        pill(ctx, c, 'many medicines too', 400, 156, { bg: c.s5, size: 15, ...q });
      }
    }
    // the rate card
    const card = { x: 44, y: 402, w: 592, h: 94 };
    drawCard(ctx, c, card.x, card.y, card.w, card.h);
    pill(ctx, c, 'cuts per second at 37\u00b0C, pH 7', card.x + 14, card.y + 2, { bg: c.labelMuted, size: 14, align: 'left' });
    const bx = card.x + 20, bw = 244;
    ctx.fillStyle = c.raised;
    rr(ctx, bx, card.y + 40, bw, 16, 8); ctx.fill();
    ctx.fillStyle = c[e.col];
    rr(ctx, bx, card.y + 40, bw, 16, 8); ctx.fill();
    ctx.fillStyle = c.raised;
    rr(ctx, bx, card.y + 64, bw, 16, 8); ctx.fill();
    if (jammed) {
      const q = popAt(this.age - this._t0, 0.3 + 0.5 * SCRIPT[S_INH].secs);
      ctx.fillStyle = c[mol.col];
      rr(ctx, bx, card.y + 64, Math.max(8, bw * (1 - mol.jam)), 16, 8); ctx.fill();
      if (q) {
        pill(ctx, c, `${full}`, bx + bw + 44, card.y + 48, { bg: c[e.col], size: 15, ...q });
        pill(ctx, c, `${Math.round(now)}`, bx + bw + 44, card.y + 72, { bg: c.bad, size: 15, ...q });
      }
    }
    pill(ctx, c, jammed ? `${mol.name} in the pocket` : 'the pocket is clear', card.x + card.w - 16, card.y + 30, {
      bg: jammed ? c[mol.col] : c.labelMuted, size: 15, align: 'right',
    });
  }

  // -- Beat 4: induced fit -----------------------------------------------------------

  _drawFit(ctx, c, t, u) {
    const e = ENZ.human;
    const inU = clamp01((u - 0.15) / 0.6);
    const out = clamp01((u - 0.75) / 0.25);
    this._drawZoomBath(ctx, c, t, ZOOM, 80, {
      fold: 1, jam: null, blocked: false, t, inU, closing: inU,
    });
    if (u > 0.3) {
      const q = popAt(this.age - this._t0, 0.3 + 0.3 * SCRIPT[S_FIT].secs);
      if (q) {
        pill(ctx, c, 'induced fit', 160, 122, { bg: c.accent, size: 18, ...q });
        pill(ctx, c, 'the pocket changes shape', 400, 122, { bg: c.labelMuted, size: 15, ...q });
        pill(ctx, c, 'the fit is made, not found', 400, 156, { bg: c.s5, size: 15, ...q });
      }
    }
    const card = { x: 44, y: 402, w: 592, h: 94 };
    drawCard(ctx, c, card.x, card.y, card.w, card.h);
    pill(ctx, c, 'the pocket and the substrate, close up', card.x + 14, card.y + 2, { bg: c.labelMuted, size: 14, align: 'left' });
    const full = rateAt(e, 37, 7, null);
    const now = Math.round(full * (1 - 0.35 * inU));
    const bx = card.x + 20, bw = 380;
    ctx.fillStyle = c.raised;
    rr(ctx, bx, card.y + 44, bw, 20, 10); ctx.fill();
    ctx.fillStyle = c.s1;
    rr(ctx, bx, card.y + 44, Math.max(10, bw * (now / full)), 20, 10); ctx.fill();
    pill(ctx, c, `pocket closed: ${now}`, bx + bw + 24, card.y + 54, { bg: c.good, size: 16 });
    pill(ctx, c, 'the substrate made it fit', card.x + card.w - 16, card.y + 84, { bg: c.s5, size: 15, align: 'right' });
    void out;
  }

  // -- Beat 5: the nails -------------------------------------------------------------

  _drawNails(ctx, c, t, u) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, 462);
    const cards = [
      { head: 'optimum temperature', foot: 'too hot: the fold goes', col: c.s1, icon: 'thermo' },
      { head: 'optimum pH', foot: 'too far: the fold goes', col: c.s3, icon: 'ph' },
      { head: 'inhibitor', foot: 'sits in the pocket', col: c.s2, icon: 'jam' },
    ];
    cards.forEach((k, i) => {
      const q = popAt(this.age - this._t0, 0.2 + i * 0.35);
      if (!q) return;
      const x = 30 + i * 212, y = 96, w = 200, h = 214;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      drawCard(ctx, c, x, y, w, h);
      const cx = x + w / 2, cy = y + 78;
      if (k.icon === 'thermo') {
        rr(ctx, cx - 7, cy - 56, 14, 52, 7);
        ctx.fillStyle = darken(c.s2, 0.3); ctx.fill();
        rr(ctx, cx - 7, cy - 56, 14, 52, 7);
        ctx.fillStyle = c.s2; ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy + 14, 18, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.s2, 0.3); ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy + 10, 18, 0, Math.PI * 2);
        ctx.fillStyle = c.s2; ctx.fill();
        ellipse(ctx, cx - 6, cy + 3, 5, 3, -0.6);
        ctx.fillStyle = lighten(c.s2, 0.5); ctx.fill();
        rr(ctx, cx - 4, cy - 50, 8, 58, 4);
        ctx.fillStyle = c.warning; ctx.fill();
      } else if (k.icon === 'ph') {
        for (let k2 = 0; k2 < 5; k2++) {
          const big = k2 === 2;
          const dx = cx - 60 + k2 * 30;
          const dy = cy - 18 + (big ? 0 : (k2 < 2 ? 18 : -10));
          ctx.beginPath();
          ctx.arc(dx, dy + 2, big ? 17 : 9, 0, Math.PI * 2);
          ctx.fillStyle = darken(c.accent, 0.3); ctx.fill();
          ctx.beginPath();
          ctx.arc(dx, dy, big ? 17 : 9, 0, Math.PI * 2);
          ctx.fillStyle = big ? c.accent : mix(c.accent, c.bgSurface, 0.4); ctx.fill();
        }
      } else {
        // a pocket with something sitting in it
        ctx.beginPath();
        ctx.arc(cx - 16, cy, 34, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.s1, 0.35); ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - 16, cy - 4, 34, 0, Math.PI * 2);
        ctx.fillStyle = c.s1; ctx.fill();
        ellipse(ctx, cx - 28, cy - 16, 10, 6, -0.5);
        ctx.fillStyle = lighten(c.s1, 0.5); ctx.fill();
        drawEnzymeFace(ctx, c, cx - 30, cy - 4, 30, 'happy', t);
        drawMolecule(ctx, c, cx + 26, cy, 16, 'wedge', t);
      }
      ctx.font = font(c, 800, 16);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.fillText(k.head, cx, y + 152);
      ctx.font = font(c, 800, 14);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(k.foot, cx, y + 180);
      ctx.restore();
    });
    // the seed the whole course has been asking about, on the shelf
    const q2 = popAt(this.age - this._t0, 1.2);
    if (q2) {
      ctx.save();
      ctx.globalAlpha *= q2.alpha;
      drawSeed(ctx, c, 340, 448, 2.4, t, { boiled: true, squash: 0.5, ang: -0.08 });
      ctx.restore();
      pill(ctx, c, 'every fold in it: gone', 340, 500, { bg: c.bad, size: 15, ...q2 });
    }
    void u;
  }

  // -- Shared bath drawings ----------------------------------------------------------

  /** The little glass on the left of the chart. */
  _drawSmallBath(ctx, c, t, T, pH, rate, u, e = ENZ.human, dead = false) {
    const box = { x: 26, y: 76, w: 240, h: 190 };
    drawBath(ctx, c, box, { t, ph: pH, ripple: T * 0.04 });
    const fold = dead ? 0 : foldAt(e, T);
    const cy = cutCycle(t, rate, null);
    drawEnzyme(ctx, c, box.x + box.w * 0.44, box.y + box.h * 0.55, 42, {
      t, col: c[e.col], fold, close: cy.period ? (cy.cutting ? 1 : cy.inU) : 0,
      face: fold <= 0 ? 'dead' : fold < 0.6 ? 'strain' : 'happy',
    });
    if (cy.period) {
      const ex = box.x + box.w * 0.44;
      drawSubstrate(ctx, c, ex + 42 * 1.52 - cy.inU * 30, box.y + box.h * 0.55 - Math.sin(cy.inU * Math.PI) * 10, 8, {
        t, ph: cy.inU * 3, alpha: cy.cutting ? Math.max(0, 1 - (cy.u - 0.78) * 4.5) : 1,
      });
    }
    pill(ctx, c, 'fold: ' + (fold <= 0 ? 'gone' : fold < 1 ? 'loosening' : 'intact'),
      box.x + box.w - 20, box.y + 22, { bg: fold <= 0 ? c.bad : c.good, size: 14, align: 'right' });
    void u;
  }

  /** A small glass in the bottom band, for the optimum beat. */
  _drawMiniBath(ctx, c, t, e, x, y, w, h, r) {
    drawBath(ctx, c, { x, y, w, h }, { t, ph: 7, ripple: 0.2, ions: 7 });
    const cy = cutCycle(t, rateAt(e, 37, 7, null), null);
    drawEnzyme(ctx, c, x + w * 0.42, y + h * 0.52, r, {
      t, col: c[e.col], fold: 1, close: cy.period ? (cy.cutting ? 1 : cy.inU) : 0,
    });
    if (cy.period) {
      drawSubstrate(ctx, c, x + w * 0.42 + r * 1.5 - cy.inU * r * 0.5, y + h * 0.52 - Math.sin(cy.inU * Math.PI) * 8, r * 0.2, {
        t, ph: 2, alpha: cy.cutting ? Math.max(0, 1 - (cy.u - 0.78) * 4.5) : 1,
      });
    }
    pill(ctx, c, e.short, x + w - 14, y + 16, { bg: c[e.col], size: 14, align: 'right' });
  }

  /** A big glass, for the two beats that are about the pocket itself. */
  _drawZoomBath(ctx, c, t, box, r, o) {
    drawBath(ctx, c, box, { t, ph: 7, ripple: 0.3, ions: 9 });
    const ex = box.x + box.w * 0.4, ey = box.y + box.h * 0.56;
    drawEnzyme(ctx, c, ex, ey, r, {
      t, col: c.s1, fold: o.fold, close: o.closing ?? 0, jam: o.jam,
      face: o.fold <= 0 ? 'dead' : o.fold < 0.6 ? 'strain' : 'happy',
    });
    if (o.blocked) {
      // the substrate cannot get in: it comes up to the lip and bounces off
      const ph = (t * 0.8) % 1;
      const back = ph > 0.5 ? (ph - 0.5) * 2 : ph * 2;
      drawSubstrate(ctx, c, ex + r * 1.5 + r * 0.55 * back, ey + r * 0.04 - Math.sin(back * Math.PI) * 18, r * 0.2, { t, ph: 2 });
    } else {
      drawSubstrate(ctx, c, ex + r * 1.5 - (o.inU ?? 0) * r * 0.5, ey + r * 0.04 - Math.sin((o.inU ?? 0) * Math.PI) * 12, r * 0.2, { t, ph: 2 });
    }
    leader(ctx, ex, ey + r + 22, ex, box.y + box.h - 16, alpha(c.glass, 0.7), 0.7);
    pill(ctx, c, 'one enzyme, 37\u00b0C', ex, box.y + box.h + 12, { bg: c.s5, size: 14 });
  }
}

// -- small local helpers ------------------------------------------------------------

function plotXAt(area, xMin, xMax, v) { return area.x0 + (area.x1 - area.x0) * ((v - xMin) / (xMax - xMin)); }
function plotYAt(area, yMax, v) { return area.y1 - (area.y1 - area.y0) * Math.max(0, Math.min(1, v / yMax)); }
