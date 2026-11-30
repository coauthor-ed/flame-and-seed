/**
 * WebBuilderScene-labelled - blk-l08-08-02-s03 (explain). Ajji's whole garden
 * at once: eleven species as cards, sixteen arrows from the eaten to the
 * eater, and the energy that reaches each of the four tiers. The scene walks
 * the slide's four paragraphs: who makes food from light, what every arrow
 * burns, why the chains come out short, and why the tangle is a web.
 *
 * Beats (splitSteps() counts 5):
 *   0 Names  - the sun on the plants, and the three consumers' tiers. The two
 *              words pop on: "producers" on the plants, "consumers" on the
 *              rest. Tap any card to name its tier again.
 *   1 Arrow  - one arrow, moong to caterpillar, on repeat. Ten beads go in;
 *              nine leave as heat, one goes on. The rest of the web dims.
 *              Run it again from the bar.
 *   2 Short  - the web folds into the seven-rung ladder, 10 000 kJ down to
 *              0.01, and every rung past 1 kJ gets a cross. Tap a rung to
 *              take the chain further and run the season again.
 *   3 Web    - every one of the sixteen arrows lights in turn, out from the
 *              light, and the chip "the tangle is a food web" pops.
 *   4 Words  - the closing frame: the whole web with its four tiers, and the
 *              chips that name what the picture shows.
 *
 * Canvas: beads running the arrows, heat wisps, a ladder filling rung by rung
 * and the web lighting out from the light are all motion. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, mix, alpha, darken, rr, font, drawSunbeam } from '../shared/StoryKit.js';
import {
  SPECIES, WEB, RAIL, railW, LADDER, SUN, SUN_LAD, PRODUCERS, kjText, minKjLine, unfed, MAX_STEP,
  drawGardenBackdrop, drawSun, drawSpeciesCard, drawWisp, drawBead, drawTenths,
  drawStepBar, drawWebArrow, panelTitle, RUN,
} from './WebKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_NAMES = 0, S_ARROW = 1, S_SHORT = 2, S_WEB = 3, S_WORDS = 4;

/** The arrow the second beat runs, and the run timings. */
const HOT_EDGE = 0;
const EDGE_LEAD = 0.8, EDGE_EACH = 0.4;

/** The chain the ladder beat walks: the real garden, then rungs with no name. */
const LADDER_IDS = ['moong', 'caterpillar', 'sparrow', 'cat', 'eater', 'eater', 'eater'];

export class WebBuilderSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Ajji\'s whole garden as a food web. Moong, grass and neem are producers: they catch light and make ' +
    'sugar. Everything else is a consumer, because it gets its food by eating. At every arrow about nine ' +
    'tenths of the energy is burned and leaves as heat, so only one tenth passes on: the tiers read 10 000, ' +
    'then 1 000, then 100, then 10 kilojoules. Run as a chain, the steps go 10 000, 1 000, 100, 10, 1 and ' +
    'then 0.1, and nothing can live on those. The arrows cross and rejoin, so the tangle of them is a food ' +
    'web, and energy flows one way along them and is gone.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run it again' },
    { type: 'button', id: 'web', label: 'Light the whole web' },
  ];

  constructor(container, config) {
    super(container, config);
    this._t = -1;              // the run clock; -1 when nothing is running
    this._kind = 'edge';       // 'edge' for one arrow, 'web' for all of them
    this._hot = -1;            // the arrow or rung carrying the bead now
    this._u = 0;               // 0..1 along it
    this._count = 0;           // how many have reported so far
    this._named = -1;          // age of the last card the learner tapped
    this._steps = 5;           // how far the ladder has been taken
    this._foundAge = -1;       // when the learner first crossed a dead rung
  }

  // -- Beats -----------------------------------------------------------------------------

  enter(stage) {
    this._t = -1;
    this._hot = -1;
    this._u = 0;
    this._count = 0;
    this._foundAge = -1;
    // _kind is what the learner sees the next run replay, so it is set from
    // the beat alone: a lesson resumed here must show what a lesson that
    // walked in from the start would show.
    this._kind = stage === S_SHORT ? 'ladder'
      : stage === S_WEB || stage === S_WORDS ? 'web' : 'edge';
    if (stage === S_SHORT) { this._steps = 5; this._run('ladder'); }
    else if (stage === S_ARROW) this._run('edge');
    else if (stage === S_WEB) this._run('web');
    this.requestUiUpdate?.();
  }

  isControlDisabled() { return this._t >= 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._run(id === 'web' ? 'web' : this._kind);
    this.requestUiUpdate?.();
  }

  _run(kind) {
    this._kind = kind;
    this._t = 0;
    this._hot = -1;
    this._u = 0;
    this._count = 0;
  }

  /** Timings for whatever is running. */
  get _timing() {
    if (this._kind === 'ladder') return { lead: RUN.lead, each: RUN.hop };
    if (this._kind === 'web') return { lead: EDGE_LEAD, each: EDGE_EACH };
    return { lead: EDGE_LEAD, each: EDGE_EACH };
  }

  get _count_() {
    if (this._kind === 'ladder') return this._steps;
    return this._kind === 'web' ? WEB.edges.length : 1;
  }

  get _total() {
    const { lead, each } = this._timing;
    return lead + each * this._count_ + 0.45;
  }

  // -- Pointer --------------------------------------------------------------------------

  pointerUp(p) {
    if (this._t >= 0) return;
    if (this.stage === S_SHORT) {
      // A tap on a rung takes the chain one step further and runs it again.
      for (let i = 0; i <= MAX_STEP; i++) {
        const y = LADDER.rows[i];
        if (p.x >= LADDER.barX - 30 && p.x <= W - 10 && p.y >= y - 20 && p.y <= y + 20) {
          this._steps = Math.max(this._steps, Math.min(MAX_STEP + 1, i + 1));
          this._run('ladder');
          this.requestUiUpdate?.();
          return;
        }
      }
      return;
    }
    // A tap on a card re-lights the web, and pops that card's tier chip.
    for (const id of Object.keys(SPECIES)) {
      const at = WEB.at[id];
      if (!at) continue;
      const cy = at[1] - WEB.cardH / 2;
      if (p.x >= at[0] - WEB.cardW / 2 && p.x <= at[0] + WEB.cardW / 2 && p.y >= cy && p.y <= cy + WEB.cardH) {
        this._named = 0;
        this._namedId = id;
        if (this.stage === S_WEB || this.stage === S_WORDS) this._run('web');
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Model ----------------------------------------------------------------------------

  update(d) {
    if (this._named >= 0 && this._named < 1.4) this._named += d;
    if (this._t < 0) return;
    this._t += d;
    const { lead, each } = this._timing;
    const n = this._count_;
    const i = this._t < lead ? -1 : Math.min(n, Math.floor((this._t - lead) / each));
    this._hot = i;
    this._u = i < 0 ? 0 : Math.max(0, Math.min(1, (this._t - lead - i * each) / each));
    this._count = Math.max(0, i);
    if (this._t >= this._total) {
      this._t = -1;
      this._hot = -1;
      this._u = 0;
      if (this._kind === 'ladder' && this._steps > 5 && this._foundAge < 0) {
        this._foundAge = 0;
        this.celebrate(LADDER.barX + 90, LADDER.rows[5] - 40, 26);
      }
      this.requestUiUpdate?.();
    }
    if (this._foundAge >= 0 && this._foundAge < 2) this._foundAge += d;
  }

  busy() { return this._t >= 0; }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawGardenBackdrop(ctx, c, t);
    if (this.stage !== S_SHORT) {
      drawSunbeam(ctx, c, SUN.x - 22, SUN.x + 22, 120, 460, SUN.y + SUN.r, 440, 0.6);
    }
    if (this.stage === S_SHORT) {
      this._drawLadderBeat(ctx, c, t);
      drawSun(ctx, c, SUN_LAD.x, SUN_LAD.y, SUN_LAD.r, t);
    } else {
      drawSun(ctx, c, SUN.x, SUN.y, 20, t);
      this._drawWeb(ctx, c, t);
      this._drawRail(ctx, c, t);
    }
    this._drawTakeaway(ctx, c, t);
  }

  /** Every arrow of the tangle, with the bead on the one that is running. */
  _drawWeb(ctx, c, t) {
    const st = this.stage;
    const focus = st === S_ARROW;
    const running = this._t >= 0;
    const runAll = this._kind === 'web';
    const n = this._count_;
    for (let k = 0; k < WEB.edges.length; k++) {
      const e = WEB.edges[k];
      const a = WEB.at[e[0]], b = WEB.at[e[1]];
      const index = focus ? k : k;
      const live = running && (runAll ? index === this._hot : k === HOT_EDGE);
      const lit = running ? (runAll ? index < this._hot : k <= HOT_EDGE) : st !== S_NAMES;
      const muted = focus && !live && k !== HOT_EDGE;
      const col = live ? c.warning : lit ? c.s1 : alpha(c.stroke, 0.5);
      ctx.save();
      ctx.globalAlpha *= muted ? 0.22 : 1;
      const p = drawWebArrow(ctx, c,
        [a[0], a[1] - WEB.cardH / 2], [b[0], b[1] + WEB.cardH / 2], col, { bend: this._bend(k) });
      if (live) {
        const q = curveAt(p, this._u);
        drawBead(ctx, c, q[0], q[1], 8, c.warning);
        if (this._u > 0.3) drawWisp(ctx, c, q[0] + 18, q[1] + 4, t, k);
      }
      ctx.restore();
      void n;
    }

    for (const id of Object.keys(SPECIES)) {
      const at = WEB.at[id];
      if (!at) continue;
      const isP = PRODUCERS.includes(id);
      const dim = focus && !isP && id !== 'caterpillar';
      drawSpeciesCard(ctx, c, id, at[0] - WEB.cardW / 2, at[1] - WEB.cardH / 2,
        WEB.cardW, WEB.cardH, t, { dim, nameSize: 14, hot: this._namedId === id && this._named >= 0 });
    }

    if (st === S_NAMES) this._drawNameChips(ctx, c);
    if (st === S_ARROW) this._drawArrowChips(ctx, c);
    if (st === S_WEB || st === S_WORDS) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'the tangle is a food web', 330, 34, { bg: c.accent, size: 15, ...p });
    }
  }

  _bend(k) { return ((k % 5) - 2) * 24; }

  /** Paragraph one: the two words, on the two kinds of card. */
  _drawNameChips(ctx, c) {
    const p1 = popAt(this.age, 0.35), p2 = popAt(this.age, 0.9);
    if (p1) pill(ctx, c, 'producers: they catch light', 280, 492, { bg: c.good, size: 15, ...p1 });
    if (p2) pill(ctx, c, 'consumers: they eat', 280, 80, { bg: c.s4, size: 15, ...p2 });
  }

  /** Paragraph two: ten beads in, nine gone as heat, one on, in one card. */
  _drawArrowChips(ctx, c) {
    const x = 188, y = 16, w = 356, h = 88;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    const cy = y + 30;
    panelTitle(ctx, c, x + 14, cy, 'ten beads in');
    drawTenths(ctx, c, x + 128, cy, 7, 11, 1, c.warning);
    ctx.beginPath();
    ctx.moveTo(x + 246, cy - 9);
    ctx.lineTo(x + 266, cy);
    ctx.lineTo(x + 246, cy + 9);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    panelTitle(ctx, c, x + 280, cy, 'one out');
    drawBead(ctx, c, x + 348, cy, 7, c.warning);
    const p = popAt(this.age, 0.4);
    if (p) pill(ctx, c, 'nine of ten leave as heat', x + w / 2, y + 68, { bg: c.flame, size: 15, ...p });
  }

  /** The four tiers' readings, on the right, so the tangle and the numbers sit together. */
  _drawRail(ctx, c, t) {
    const running = this._t >= 0;
    const show = this.stage === S_NAMES ? 0 : this.stage === S_ARROW ? 1 : 3;
    // The arrow beat fills this corner with its own ten-beads panel, so the
    // rail's threshold line stands down there rather than landing on top of it.
    if (this.stage !== S_ARROW) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(minKjLine(), 668, 68);
    }
    for (let tier = 0; tier < 4; tier++) {
      const y = RAIL.rows[tier];
      const lit = running ? tier <= this._count : tier <= show;
      const w = railW(tier);
      rr(ctx, RAIL.x, y - 9, RAIL.w, 18, 9);
      ctx.fillStyle = c.raised;
      ctx.fill();
      if (lit) {
        rr(ctx, RAIL.x, y - 9, w, 18, 9);
        ctx.fillStyle = mix(c.warning, c.bgSurface, tier * 0.14);
        ctx.fill();
        rr(ctx, RAIL.x + 4, y - 6, Math.max(4, w - 8), 4, 2);
        ctx.fillStyle = mix(c.warning, c.label, 0.55);
        ctx.fill();
      }
      pill(ctx, c, `${kjText(tier)} kJ`, RAIL.x + RAIL.w / 2, y - 26,
        { bg: mix(c.warning, c.bgSurface, 0.12), size: 14, ...(lit ? {} : { alpha: 0.4 }) });
    }
    void t;
  }

  /** Paragraph three: the web folded into the seven-rung ladder. */
  _drawLadderBeat(ctx, c, t) {
    drawSunbeam(ctx, c, SUN_LAD.x - 30, SUN_LAD.x + 30, LADDER.x - 24, LADDER.x + LADDER.w + 24,
      SUN_LAD.y + SUN_LAD.r, LADDER.rows[0] + 12, 0.85);
    const running = this._t >= 0;
    const sx = LADDER.x + LADDER.w / 2;
    for (let i = 0; i <= MAX_STEP; i++) {
      const y = LADDER.rows[i];
      const filled = i < this._steps;
      if (filled) {
        const landed = !running || i <= this._count;
        drawSpeciesCard(ctx, c, LADDER_IDS[i], LADDER.x, y - LADDER.h / 2, LADDER.w, LADDER.h, t, {
          mood: landed && unfed(i) ? 'dead' : 'happy',
          hot: running && this._hot === i,
        });
      } else {
        rr(ctx, LADDER.x, y - LADDER.h / 2 + 4, LADDER.w, LADDER.h, 9);
        ctx.fillStyle = darken(c.bgSurface, 0.34);
        ctx.fill();
        rr(ctx, LADDER.x, y - LADDER.h / 2, LADDER.w, LADDER.h, 9);
        ctx.fillStyle = alpha(c.bgSurface, 0.45);
        ctx.fill();
        ctx.strokeStyle = alpha(c.accent, 0.65);
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
        pill(ctx, c, `step ${i + 1}`, LADDER.x + LADDER.w / 2, y, { bg: alpha(c.labelMuted, 0.45), size: 14, alpha: 0.85 });
      }
      if (i > 0) {
        const yb = LADDER.rows[i - 1] - LADDER.h / 2, ya = y + LADDER.h / 2;
        const live = filled && (running ? i <= this._count + 1 : true);
        const col = live ? c.warning : alpha(c.stroke, 0.6);
        ctx.beginPath();
        ctx.moveTo(sx, yb);
        ctx.lineTo(sx, ya);
        ctx.strokeStyle = col;
        ctx.lineWidth = live ? 4 : 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx, ya);
        ctx.lineTo(sx - 6, ya - 9);
        ctx.lineTo(sx + 6, ya - 9);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
        if (filled) drawWisp(ctx, c, LADDER.x + LADDER.w + 14, y + 6, t, i);
        if (running && this._hot === i - 1) drawBead(ctx, c, sx, yb - (yb - ya) * this._u, 7, c.warning);
      }
      if (filled) {
        const landed = !running || i <= this._count;
        drawStepBar(ctx, c, i, LADDER.barX, y, t, { fill: landed ? 1 : 0, x: landed && unfed(i) });
        if (landed) {
          const p = popAt(this._foundAge >= 0 ? this._foundAge + i * 0.1 : this.age, i * 0.14);
          pill(ctx, c, `${kjText(i)} kJ`, LADDER.numX, y,
            { bg: unfed(i) ? c.bad : mix(c.warning, c.bgSurface, 0.12), size: 14, align: 'right', ...(p || {}) });
        }
      }
    }
    panelTitle(ctx, c, LADDER.barX, LADDER.headY, 'energy at each step');
    const q = popAt(this.age, 0.7);
    if (q) pill(ctx, c, minKjLine(), LADDER.numX, LADDER.headY + 26,
      { bg: c.accent, size: 14, align: 'right', ...q });
    if (!running) {
      pill(ctx, c, this._foundAge >= 0 ? 'the top cannot be fed' : 'tap a rung to take the chain further',
        W / 2, 500, { bg: this._foundAge >= 0 ? c.bad : c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
  }

  /** The chips that name what the picture shows, on the closing beat. */
  _drawTakeaway(ctx, c, t) {
    if (this.stage !== S_WORDS) return;
    const lines = [
      ['producers catch light', c.good],
      ['consumers eat', c.s4],
      ['nine tenths leave as heat', c.flame],
      ['one tenth passes on', c.accent],
    ];
    // Chained by measured width, wrapping onto a second row: no fixed offsets,
    // so a longer label can never run off the canvas.
    let px = 22, row = 0;
    lines.forEach(([txt, col], i) => {
      const p = popAt(this.age, 0.4 + i * 0.35);
      if (!p) return;
      const w = txt.length * 15 * 0.55 + 34;
      if (px + w > W - 14 && px > 22) { px = 22; row += 1; }
      const r = pill(ctx, c, txt, px, 474 + row * 28, { bg: col, size: 15, align: 'left', ...p });
      px = r.x0 + r.w + 8;
    });
    void t;
  }
}

/** A point on the arrow curve `p` at u 0..1, for the bead travelling it. */
function curveAt(p, u) {
  const i = Math.max(0, Math.min(24, Math.round(Math.max(0, Math.min(1, u)) * 24)));
  return p(i / 24);
}
