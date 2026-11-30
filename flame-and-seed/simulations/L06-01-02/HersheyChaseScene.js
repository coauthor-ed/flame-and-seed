/**
 * HersheyChaseScene - blk-l06-01-02-s02 (observe). Work the 1952 two-label
 * experiment yourself: grow a batch of viruses on radioactive sulphur, grow a
 * second on radioactive phosphorus, then let each one infect a bacterium,
 * blend the coats off, spin the cells down, and read where the glow landed.
 * The last beat bursts an infected cell and looks for the label in the new
 * viruses. Five steps, five lines in the record on the right.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lens    - the virus at a hundred thousand times, the glow is drawn on,
 *               the blender is a kitchen one, the heavy cells go to the bottom.
 *   1 S batch - grow it on radioactive sulphur; the coat is the part that lights.
 *   2 P batch - the same on radioactive phosphorus; the core is.
 *   3 S run   - infect, blend, spin. The glow is in the liquid, with the coats.
 *   4 P run   - the same run on the second batch. The glow is in the pellet.
 *   5 Burst   - the infected cell bursts; the new viruses carry the label.
 *
 * Canvas: a virus landing on a cell, a coat being shaken off and a pellet
 * dropping to the bottom of a tube are all continuous motion; every label is a
 * chip and the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, font, darken, drawCard } from '../shared/StoryKit.js';
import { drawBench } from '../L05-01-04/GrowCellKit.js';
import {
  Chase, LABELS, S_LAB, P_LAB, GROW_MIN, BURST_MIN,
  drawPhage, drawBacterium, drawGrow, drawRun, drawBurst, glow, readRows, labelCol, mark,
} from './HersheyKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_LENS = 0, S_GROW_S = 1, S_GROW_P = 2, S_RUN_S = 3, S_RUN_P = 4, S_BURST = 5;

/** Which batch each beat works on, so every beat reads right when mounted cold. */
const BEAT_LABEL = { 1: S_LAB, 2: P_LAB, 3: S_LAB, 4: P_LAB, 5: P_LAB };

/** The five steps of the record, in the order the slide asks for them. */
const LOG_ROWS = [
  { key: 's', lab: 'sulphur batch', val: 'the coat' },
  { key: 'p', lab: 'phosphorus batch', val: 'the core' },
  { key: 'srun', lab: 'sulphur run', val: 'in the liquid' },
  { key: 'prun', lab: 'phosphorus run', val: 'in the pellet' },
  { key: 'kids', lab: 'new viruses', val: 'labelled' },
];

const STAGE = { x: 18, y: 78, w: 330, h: 352 };
const SHELF = 452;
const LOG_BOX = { x: 364, y: 52, w: 300, h: 200 };
const READ_BOX = { x: 364, y: 264, w: 300, h: 104 };
const POOL = 0.8;

export class HersheyChaseScene extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A virus grown on a plate of radioactive medium, then let into a bacterium, blended and spun. On radioactive ' +
    'sulphur the glowing atoms are in the protein coat: after blending and spinning the glow is in the liquid ' +
    'with the knocked-off coats and only a little is in the pellet of cells. On radioactive phosphorus the glowing ' +
    'atoms are in the DNA: the glow is in the pellet, inside the cells, and the new viruses that burst out of an ' +
    'infected cell carry the phosphorus label. The label that stays outside is the coat; the one that goes in and ' +
    'comes out in the children is the DNA, so the instructions are DNA.';

  static CONTROLS = [
    { type: 'button', id: 'grow', label: 'Grow the batch' },
    { type: 'button', id: 'run', label: 'Infect, blend, spin' },
    { type: 'button', id: 'burst', label: 'Burst the cell' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Chase();
    this._log = {};          // the record the learner fills, kept across beats
    this._pop = -1;
    this._seen = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 13, y - 15, 26, 30, 9);
          g.fillStyle = darken(c.meat, 0.3);
          g.fill();
          rr(g, x - 11, y - 13, 22, 26, 8);
          g.fillStyle = c.meat;
          g.fill();
          rr(g, x - 3, y + 12, 6, 18, 3);
          g.fillStyle = mix(c.meat, c.label, 0.2);
          g.fill();
        },
        text: 'the virus, a hundred thousand times', sub: 'a coat with a tail, on a cell',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 7, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          g.beginPath();
          g.arc(x, y, 14, 0, Math.PI * 2);
          g.strokeStyle = c.s2;
          g.lineWidth = 3;
          g.stroke();
        },
        text: 'the labelled atoms glow', sub: 'real radioactive atoms do not',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 15, y - 14, 30, 28, 6);
          g.fillStyle = mix(c.glass, c.bgDeep, 0.4);
          g.fill();
          g.strokeStyle = c.glass;
          g.lineWidth = 3;
          g.stroke();
          rr(g, x - 12, y + 4, 24, 7, 3.5);
          g.fillStyle = mix(c.mold, c.bgDeep, 0.2);
          g.fill();
        },
        text: 'a kitchen blender, a centrifuge', sub: 'the heavy cells go to the bottom',
      },
    ];
  }

  enter(stage) {
    const label = BEAT_LABEL[stage] || S_LAB;
    if (stage === S_BURST) {
      // The cell to burst is already infected with the phosphorus batch.
      this._app.reset({ label, world: 'real', phase: 'idle', result: 'pellet' });
    } else if (stage === S_RUN_S || stage === S_RUN_P) {
      this._app.reset({ label, world: 'real', phase: 'grown' });
    } else {
      this._app.reset({ label, world: 'real', phase: 'grow' });
    }
    this._pop = -1;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'grow') return this.stage !== S_GROW_S && this.stage !== S_GROW_P;
    if (id === 'run') return this.stage !== S_RUN_S && this.stage !== S_RUN_P;
    return this.stage !== S_BURST;
  }

  isControlDisabled() { return this._app.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'grow') this._app.grow();
    else if (id === 'run') { this._app.run(); this._pop = -1; }
    else if (id === 'burst') this._app.burst();
    this.requestUiUpdate?.();
  }

  /** A tap anywhere on the bench does what the beat's button does. */
  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (p.y > SHELF - 8 || p.x > STAGE.x + STAGE.w) return;
    this.onControlChange(this.stage === S_BURST ? 'burst' : this.stage >= S_RUN_S ? 'run' : 'grow');
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._pop >= 0 && this._pop < POOL) this._pop = Math.min(POOL, this._pop + d);
    const ended = this._app.step(d);
    if (ended === 'grow') {
      this._log[this._app.label] = LABELS[this._app.label].part;
      this._pop = 0;
      this.requestUiUpdate?.();
    } else if (ended === 'read') {
      this._log[this._app.label === S_LAB ? 'srun' : 'prun'] = this._app.result;
      this._pop = 0;
      this.requestUiUpdate?.();
    } else if (ended === 'burst') {
      this._log.kids = 'labelled';
      this._pop = 0;
      if (!this._seen) { this._seen = true; this.celebrate(STAGE.x + STAGE.w / 2, 190, 34); }
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._app.busy || (this._pop >= 0 && this._pop < POOL); }

  // -- Draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t, SHELF, null, { sprout: 30, book: 630 });
    if (this.stage === S_LENS) {
      // A coat with a tail, sitting on a bacterium, beside the open card.
      drawBacterium(ctx, c, 606, 344, 0.6, { t, mood: 'calm' });
      drawPhage(ctx, c, 606, 344 - 16 - 43, 0.6, { t, coreK: 1, face: true, mood: 'calm' });
      return;
    }
    if (this.stage === S_GROW_S || this.stage === S_GROW_P) drawGrow(ctx, c, t, this._app, STAGE);
    else if (this.stage === S_BURST) drawBurst(ctx, c, t, this._app, STAGE);
    else drawRun(ctx, c, t, this._app, STAGE);
    this._phase(ctx, c);
    this._verdict(ctx, c, t);
    this._logCard(ctx, c);
    this._readCard(ctx, c);
  }

  /** The batch on the left, and what the apparatus is doing right now. */
  _phase(ctx, c) {
    const a = this._app;
    if (this.stage !== S_LENS) {
      const col = labelCol(c, a.label);
      pill(ctx, c, LABELS[a.label].short, STAGE.x + 6, 100, { bg: col, size: 15, align: 'left' });
    }
    let word = 'ready';
    if (this.stage === S_BURST) {
      word = a.phase === 'bursting' ? `${BURST_MIN} min later` : a.phase === 'burst' ? 'burst' : 'an infected cell';
    } else if (a.phase === 'grow') word = 'not grown yet';
    else if (a.phase === 'growing') word = `growing: ${GROW_MIN} min`;
    else if (a.phase === 'grown') word = `grown: ${GROW_MIN} min`;
    else if (a.phase === 'run') word = { infect: 'infecting', blend: 'blending', spin: 'spinning', read: 'reading' }[a.subName] || 'running';
    else if (a.result) word = 'read';
    pill(ctx, c, word, STAGE.x + STAGE.w - 6, 100, { bg: c.labelMuted, size: 15, align: 'right' });
  }

  /** The batch's own state, and the one thing to do next. */
  _verdict(ctx, c, t) {
    const a = this._app;
    const cx = STAGE.x + STAGE.w / 2;
    let say = null, doIt = null;
    if (this.stage === S_GROW_S || this.stage === S_GROW_P) {
      say = a.grown ? [a.label === S_LAB ? 'the coat glows' : 'the core glows', c.good] : null;
      doIt = a.grown ? null : ['grow the batch', c.accent];
    } else if (this.stage === S_BURST) {
      say = a.burstU > 0.4 ? ['the new viruses carry it', c.good] : null;
      doIt = a.phase === 'burst' ? null : ['burst the cell', c.accent];
    } else {
      say = a.result ? [`the glow is in the ${a.result}`, c.good] : null;
      doIt = a.result ? ['run it again', c.accent] : ['infect, blend, spin', c.accent];
    }
    if (a.busy) doIt = null;                    // the apparatus is working; no prompt
    if (say) {
      const p = popAt(this._pop >= 0 ? this._pop : this.age, 0);
      pill(ctx, c, say[0], cx, 398, { bg: say[1], size: 15, ...(p || {}) });
    }
    if (doIt) pill(ctx, c, doIt[0], cx, 428, { bg: doIt[1], size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  /** Five lines: the record of what has been done so far. */
  _logCard(ctx, c) {
    const b = LOG_BOX;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'your results', b.x + 12, b.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    const n = LOG_ROWS.filter((r) => this._log[r.key] != null).length;
    if (n === LOG_ROWS.length) mark(ctx, c, b.x + b.w - 22, b.y + 22, true, 11);
    LOG_ROWS.forEach((r, i) => {
      const y = b.y + 52 + i * 27;
      const got = this._log[r.key];
      ctx.fillStyle = got ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.lab, b.x + 14, y);
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'right';
      ctx.fillStyle = got ? c.good : c.labelMuted;
      ctx.fillText(got ? r.val : '-', b.x + b.w - 14, y);
    });
  }

  /** The two-row reading: which part of the virus, or which part of the tube. */
  _readCard(ctx, c) {
    const b = READ_BOX;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const parts = this.stage <= S_GROW_P;
    pill(ctx, c, parts ? 'which part glows' : 'where is the glow', b.x + 12, b.y + 22,
      { bg: c.labelMuted, size: 14, align: 'left' });
    const a = this._app;
    const rows = parts
      ? [
        { part: 'the coat', on: a.grown ? a.label === S_LAB : null, col: c.s2 },
        { part: 'the core', on: a.grown ? a.label === P_LAB : null, col: c.s1 },
      ]
      : readRows(a.label, 'real').map((r) => ({
        part: r.part === 'liquid' ? 'the liquid' : 'the pellet',
        on: a.result ? r.bright : null,
        col: labelCol(c, a.label),
      }));
    rows.forEach((r, i) => {
      const y = b.y + 60 + i * 30;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.part, b.x + 14, y);
      const sx = b.x + b.w - 122;
      rr(ctx, sx, y - 9, 28, 18, 6);
      ctx.fillStyle = r.on ? mix(c.bgSurface, r.col, 0.45) : mix(c.bgSurface, c.stroke, 0.45);
      ctx.fill();
      if (r.on) {
        for (let k = 0; k < 3; k++) glow(ctx, sx + 7 + k * 7, y, 2.4, r.col, 1);
      }
      ctx.fillStyle = r.on ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'right';
      ctx.fillText(r.on == null ? 'not yet' : r.on ? 'glows' : 'dark', b.x + b.w - 14, y);
    });
  }
}

