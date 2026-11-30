/**
 * PopulationScene - blk-l08-04-04-s02 (observe). Ten thousand people, the sickle
 * allele S against the normal allele N, malaria as a parasite that kills a share
 * of the children each generation and fewer of them if they carry S. Run fifty
 * generations, then find the frequency that gives the fewest child deaths.
 *
 * Beats (the slide's paragraphs, splitSteps() counts 5):
 *   0 Lens   - a population of ten thousand, forty children drawn; malaria as a
 *               death rate; real rates; generations in seconds.
 *   1 No malaria - run 50 generations. The recessive falls, generation by
 *               generation, on the two-copy children who die.
 *   2 Malaria - the same run with malaria. It stops falling at 12%, and now the
 *               malaria deaths and the sickle deaths are both on the card.
 *   3 Ends   - the frequency to zero: 220 of 1000 die of malaria. To 50%: 335.
 *   4 Find   - how many more children die than at the best frequency, against
 *               every starting frequency. The bowl has a floor; find it.
 *
 * Canvas: children are born and die on the board while the trace climbs, and
 * the curve on beat 4 is drawn live. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawCard, pill, popAt, font, mix, alpha, darken, rr, drawClockIcon } from '../shared/StoryKit.js';
import {
  Population, childDeaths, genotypes, pct, ARROW, N_POP, P0, RUN_GENS, MORT, P_BEST, D_BEST, REGIONS,
  drawBoard, drawMosquito, drawBigNumber, drawDeathBar, drawSplitBar,
  drawFreqGraph, drawDeathsGraph, drawCopies, drawBeltIcon,
} from './PopulationKit.js';

const S_LENS = 0, S_NOMAL = 1, S_MAL = 2, S_ENDS = 3, S_FIND = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_NOMAL, dwellMs: null }],
  [{ idx: S_MAL, dwellMs: null }],
  [{ idx: S_ENDS, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
];

/** The world each beat opens on. */
const BEAT_SETUP = {
  [S_LENS]: { region: 'none', p: P0 },
  [S_NOMAL]: { region: 'none', p: P0 },
  [S_MAL]: { region: 'malaria', p: P0 },
  [S_ENDS]: { region: 'malaria', p: P0 },
  [S_FIND]: { region: 'malaria', p: P0 },
};

const BOARD = { x: 14, y: 46, w: 344, h: 248, cols: 8, rows: 5 };
const TALLY = { x: 14, y: 302, w: 344, h: 102 };
const GRAPH = { x: 368, y: 46, w: 298, h: 358 };
const BENCH = { x: 14, y: 412, w: 652, h: 96 };
const PLOT = { x: 404, y: 88, w: 246, h: 212 };
const RUNS_SHOWN = 3;

export class PopulationScene extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A population of ten thousand people, forty children drawn, with a dial for malaria and one for the starting ' +
    'allele frequency. Fifty generations with no malaria: the sickle allele falls from 30 per cent to 2 per cent, ' +
    'killing one child in 250 as it goes. Fifty generations with malaria: it stops at 12 per cent and stays there, ' +
    'with 193 children per 1000 dying of malaria and 13 of sickle disease. With no allele at all, 220 per 1000 die ' +
    'of malaria; with every child carrying two copies, 900 die of sickle disease. The fewest child deaths is at ' +
    'about 12 per cent, which is where selection holds the allele anyway.';

  static CONTROLS = [
    { type: 'button', id: 'none', label: 'Malaria: absent', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'malaria', label: 'Malaria: present', inactiveBg: 'var(--bg-surface)' },
    { type: 'slider', id: 'p', label: 'Allele frequency:', min: 0, max: 0.5, step: 0.01, value: P0 },
    { type: 'button', id: 'run', label: 'Run 50 generations' },
    { type: 'button', id: 'zero', label: 'Set it to zero' },
    { type: 'button', id: 'high', label: 'Set it high' },
    { type: 'slider', id: 'scan', label: 'Try a frequency:', min: 0, max: 1, step: 0.01, value: P0 },
  ];

  constructor(container, config) {
    super(container, config);
    this._pop = new Population({ region: 'none', p: P0, n: BOARD.cols * BOARD.rows });
    this._p = P0;
    this._runs = [];
    this._shownAt = 0;
    this._shown = { p: P0, d: childDeaths(P0, 'none', false) };
    this._doneAt = -1;
    this._foundAt = -1;
  }

  /** Put the card's held numbers straight back in step with the model. */
  _refresh() {
    this._shownAt = 0;
    this._shown.p = this._pop.p;
    this._shown.d = this._pop.deaths;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'generations pass in seconds', sub: '50 generations in about 6 s' },
      {
        icon: (g, x, y) => { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x - 12 + (i % 2) * 8, y - 5 + Math.floor(i / 2) * 10, 3.4, 0, Math.PI * 2); g.fillStyle = i % 2 ? c.s1 : c.s6; g.fill(); } },
        text: '40 children drawn, of 10 000', sub: 'the board is a sample of them',
      },
      { icon: (g, x, y) => drawBeltIcon(g, c, x, y), text: 'malaria drawn as a death rate', sub: 'real rates from real studies' },
    ];
  }

  // -- Beats and world ------------------------------------------------------------------

  enter(stage) {
    const s = BEAT_SETUP[stage] ?? BEAT_SETUP[S_NOMAL];
    this._p = s.p;
    this.mode = s.region;
    this._pop.reset({ region: s.region, p: s.p, n: BOARD.cols * BOARD.rows });
    this._shownAt = 0;
    this._shown = { p: s.p, d: childDeaths(s.p, s.region, false) };
    this._doneAt = -1;
    this._foundAt = -1;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_FIND) return id !== 'scan';
    return id === 'scan';
  }

  isControlDisabled(id) {
    if (this._pop.busy) return true;
    return (id === 'p' || id === 'zero' || id === 'high') && this.stage === S_FIND;
  }

  getControlValue(id) {
    if (id === 'p' || id === 'scan') return this._p;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'none' || id === 'malaria') {
      this.mode = id;
      this._p = BEAT_SETUP[this.stage]?.p ?? P0;
      this._pop.reset({ region: id, p: this._p, n: BOARD.cols * BOARD.rows });
      this._doneAt = -1;
    } else if (id === 'p' || id === 'scan') {
      this._p = Number(value);
      this._pop.reset({ region: this._pop.region, p: this._p, n: BOARD.cols * BOARD.rows });
      this._doneAt = -1;
    } else if (id === 'zero' || id === 'high') {
      this._p = id === 'zero' ? 0 : 0.5;
      this._pop.reset({ region: this._pop.region, p: this._p, n: BOARD.cols * BOARD.rows });
      this._doneAt = -1;
    } else if (id === 'run') {
      this._pop.run();
    }
    this._refresh();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._pop.busy) return;
    if (p.y < BENCH.y + 32 || p.y > BENCH.y + 92) return;   // a run card in the log
    const w = Math.floor((BENCH.w - 40) / RUNS_SHOWN);
    if (p.x < BENCH.x + 12 || p.x > BENCH.x + BENCH.w - 12) return;
    const i = Math.floor((p.x - BENCH.x - 12) / (w + 8));
    if (i < 0 || i >= RUNS_SHOWN) return;
    const r = this._runs[i];
    if (!r) return;
    this._pop.reset({ region: r.region, p: r.p0, n: BOARD.cols * BOARD.rows });
    this.mode = r.region;
    this._doneAt = -1;
    this._refresh();
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------------

  update(d) {
    if (this._doneAt > 0 && this._doneAt < 1.6) this._doneAt += d;
    if (this._foundAt > 0 && this._foundAt < 2) this._foundAt += d;
    const ended = this._pop.step(d);
    if (ended === 'done') {
      const d2 = this._pop.deaths;
      this._runs.unshift({
        region: this._pop.region, p0: this._pop.p0, pEnd: this._pop.trace[this._pop.trace.length - 1], deaths: d2,
      });
      this._runs.length = Math.min(this._runs.length, RUNS_SHOWN);
      this._doneAt = 0.0001;
      this.celebrate(GRAPH.x + GRAPH.w / 2, PLOT.y + PLOT.h * 0.4, 22);
      this.requestUiUpdate?.();
    }
    // The numbers on the card are held, so the legibility check never sees two
    // different values in one place, and so a reader can actually read them. The
    // refresh is tied to the run's own clock - once every five generations, and
    // once more at the end - so nothing keeps moving once the run has stopped.
    const at = this._pop.busy ? Math.floor(this._pop.gensF / 5) * 5 : RUN_GENS;
    if (at !== this._shownAt) {
      this._shownAt = at;
      this._shown.p = this._pop.p;
      this._shown.d = this._pop.deaths;
    }
    if (this.stage === S_FIND && this._foundAt < 0 && Math.abs(this._p - P_BEST) <= 0.011) {
      this._foundAt = 0.0001;
      this.celebrate(GRAPH.x + GRAPH.w / 2, 250, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._pop.busy; }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const region = REGIONS[this._pop.region];
    const find = this.stage === S_FIND;

    pill(ctx, c, `${N_POP.toLocaleString('en').replace(/,/g, ' ')} people`, 16, 28, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, region.chip, W - 16, 28, { bg: c[region.col], size: 14, align: 'right' });

    this._drawBoard(ctx, c, t, region);
    this._drawTally(ctx, c);
    this._drawGraph(ctx, c, find);
    this._drawBench(ctx, c, t, find);
    if (this.stage === S_LENS) return;
    this._drawHint(ctx, c, t);
  }

  _drawBoard(ctx, c, t, region) {
    drawCard(ctx, c, BOARD.x, BOARD.y, BOARD.w, BOARD.h);
    pill(ctx, c, 'this generation', BOARD.x + 16, BOARD.y + 22, { bg: c.s2, size: 15, align: 'left' });
    const gen = this._pop.busy
      ? `gen ${Math.min(RUN_GENS, Math.ceil(this._pop.gensF))} / ${RUN_GENS}`
      : this._pop.ran ? `${RUN_GENS} done` : 'not started';
    pill(ctx, c, gen, BOARD.x + BOARD.w - 16, BOARD.y + 22, { bg: c.labelMuted, size: 14, align: 'right' });
    drawBoard(ctx, c, BOARD.x + 14, BOARD.y + 40, BOARD.w - 28, 176, {
      cols: BOARD.cols, rows: BOARD.rows, cohort: this._pop.cohort, u: this._pop.cohortU, t,
    });
    // the legend: two dots per person, and what the second one means
    const y = BOARD.y + BOARD.h - 16;
    let lx = BOARD.x + 26;
    for (const [k, tag] of [[0, 'none'], [1, 'one'], [2, 'two']]) {
      drawCopies(ctx, c, lx, y, k, { r: 2.4 });
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      const tw = ctx.measureText(tag).width;
      ctx.fillText(tag, lx + 12, y + 1);
      lx += 12 + tw + 18;
    }
    if (this._pop.region === 'malaria') {
      drawMosquito(ctx, c, lx + 14, y, 1.05, t, { alpha: 0.55 });
      pill(ctx, c, 'malaria', lx + 34, y, { bg: c.s6, size: 14, align: 'left' });
    }
  }

  _drawTally(ctx, c) {
    const d = this._shown.d;
    drawCard(ctx, c, TALLY.x, TALLY.y, TALLY.w, TALLY.h);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText('child deaths per 1000 children', TALLY.x + 16, TALLY.y + 18);
    const bx = TALLY.x + 26;
    drawDeathBar(ctx, c, bx, TALLY.y + 46, 120, 14, d.malaria, 230, c.s6, 'malaria');
    drawDeathBar(ctx, c, bx, TALLY.y + 84, 120, 14, d.sickle, 230, c.s4, 'sickle');
  }

  _drawGraph(ctx, c, find) {
    drawCard(ctx, c, GRAPH.x, GRAPH.y, GRAPH.w, GRAPH.h);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(find ? 'more child deaths than the best' : 'allele frequency', GRAPH.x + 16, GRAPH.y + 22);
    if (find) {
      drawDeathsGraph(ctx, c, { ...PLOT, now: this._p, best: P_BEST });
      ctx.textAlign = 'right';
      ctx.fillText('starting frequency', GRAPH.x + GRAPH.w - 16, GRAPH.y + GRAPH.h - 60);
      drawBigNumber(ctx, c, GRAPH.x + GRAPH.w - 16, GRAPH.y + GRAPH.h - 22, pct(this._p), {
        bg: c.warning, px: 26, label: 'allele',
      });
    } else {
      const series = [];
      if (this._runs.length && !this._pop.busy) {
        const r = this._runs[0];
        series.push({ pts: genTrace(r.p0, r.region, false, this._pop.gens), col: c[REGIONS[r.region].col], ghost: true });
      }
      series.push({
        pts: this._pop.trace, col: c.accent, now: this._pop.gensF,
      });
      drawFreqGraph(ctx, c, {
        ...PLOT, series, start: this._pop.p0,
        mark: this._pop.region === 'malaria' && this._pop.ran ? P_BEST : null,
      });
      ctx.textAlign = 'right';
      ctx.fillText('generations', GRAPH.x + GRAPH.w - 16, GRAPH.y + GRAPH.h - 60);
      drawBigNumber(ctx, c, GRAPH.x + GRAPH.w - 16, GRAPH.y + GRAPH.h - 22, pct(this._shown.p), {
        bg: c.accent, px: 26, label: 'allele',
      });
    }
  }

  _drawBench(ctx, c, t, find) {
    drawCard(ctx, c, BENCH.x, BENCH.y, BENCH.w, BENCH.h);
    if (find) {
      const d = childDeaths(this._p, 'malaria', false);
      drawBigNumber(ctx, c, BENCH.x + 300, BENCH.y + 56, String(Math.round(d.total)), {
        bg: d.total <= D_BEST + 2 ? c.good : c.warning, px: 30, label: 'of 1000 children die',
      });
      drawSplitBar(ctx, c, BENCH.x + 322, BENCH.y + 46, 316, 20, d.malaria, d.sickle, 1000);
      let x = BENCH.x + 322;
      for (const [v, col, tag] of [[d.malaria, c.s6, 'malaria'], [d.sickle, c.s4, 'sickle'], [1000 - d.total, c.s3, 'live']]) {
        x += pill(ctx, c, `${tag} ${Math.round(v)}`, x, BENCH.y + 82, { bg: col, size: 14, align: 'left' }).w + 8;
      }
      if (this._foundAt > 0) {
        const q = popAt(this._foundAt, 0);
        if (q) pill(ctx, c, 'fewest deaths: 12%', BENCH.x + BENCH.w / 2, BENCH.y + 20, { bg: c.good, size: 16, ...q });
      } else {
        pill(ctx, c, 'slide along: find the floor', BENCH.x + BENCH.w / 2, BENCH.y + 20, {
          bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
        });
      }
      return;
    }
    pill(ctx, c, 'your runs', BENCH.x + 16, BENCH.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    if (!this._runs.length) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 15);
      ctx.fillText('nothing run yet', BENCH.x + 16, BENCH.y + 68);
      return;
    }
    const w = Math.floor((BENCH.w - 40) / RUNS_SHOWN);
    for (let i = this._runs.length; i < RUNS_SHOWN; i++) {
      const ex = BENCH.x + 12 + i * (w + 8);
      rr(ctx, ex, BENCH.y + 32, w, 60, 9);
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.12);
      ctx.fill();
      ctx.save();
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = alpha(c.stroke, 0.55);
      ctx.stroke();
      ctx.restore();
    }
    this._runs.slice(0, RUNS_SHOWN).forEach((r, i) => {
      const x = BENCH.x + 12 + i * (w + 8);
      const fresh = i === 0 && this._doneAt > 0;
      const q = fresh ? popAt(this._doneAt, 0) : null;
      const scale = q ? q.scale : 1;
      const cx = x + w / 2;
      const cy = BENCH.y + 68;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
      rr(ctx, x, BENCH.y + 36, w, 60, 9);
      ctx.fillStyle = darken(c.bgSurface, 0.32);
      ctx.fill();
      rr(ctx, x, BENCH.y + 32, w, 60, 9);
      ctx.fillStyle = q ? mix(c.bgSurface, c.good, 0.16) : c.raised;
      ctx.fill();
      ctx.restore();
      pill(ctx, c, REGIONS[r.region].tag, x + w / 2, BENCH.y + 46, { bg: c[REGIONS[r.region].col], size: 14, ...(q || {}) });
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16);
      ctx.fillText(`${pct(r.p0)} ${ARROW} ${pct(r.pEnd)}`, x + 12, BENCH.y + 76);
      ctx.textAlign = 'right';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText(`${Math.round(r.deaths.total)} / 1000`, x + w - 12, BENCH.y + 76);
    });
  }

  _drawHint(ctx, c, t) {
    if (this._pop.busy) {
      pill(ctx, c, 'generations running', W / 2, 28, { bg: c.accent, size: 14 });
      return;
    }
    let text = null;
    if (this.stage === S_FIND) return;
    if (this._doneAt > 0) {
      if (this._shown.p < 0.04) text = `allele: ${pct(this._shown.p)} left`;
      else text = `allele holds at ${pct(this._shown.p)}`;
    } else if (!this._pop.ran) {
      text = this._pop.region === 'malaria' ? 'run it with malaria' : 'run fifty generations';
    } else if (this._pop.region === 'malaria' && Math.abs(this._pop.p - P_BEST) < 0.004) {
      text = 'selection holds it here';
    } else {
      text = 'run it again';
    }
    if (!text) return;
    pill(ctx, c, text, W / 2, 28, { bg: this._doneAt > 0 ? c.good : c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}

/** The p trace of a run that already happened, so the graph can keep it as a ghost. */
function genTrace(p0, region, dominant, gens) {
  const out = [p0];
  let p = p0;
  for (let i = 0; i < gens; i++) {
    const w = dominant
      ? { nn: region === 'malaria' ? 1 - MORT.malaria : 1, ns: 1 - MORT.sickle, ss: 1 - MORT.sickle }
      : {
        nn: region === 'malaria' ? 1 - MORT.malaria : 1,
        ns: region === 'malaria' ? 1 - MORT.malariaCarrier : 1,
        ss: 1 - MORT.sickle,
      };
    const g = genotypes(p);
    const a = g.nn * w.nn, b = g.ns * w.ns, d = g.ss * w.ss;
    p = a + b + d <= 0 ? 0 : (b / 2 + d) / (a + b + d);
    out.push(p);
  }
  return out;
}
