/**
 * WebBuilderScene - blk-l08-08-02-s02 (observe, builder). Ajji's garden bed,
 * built one arrow at a time. Take a card from the rack to add it as the next
 * step of the chain, run a season, and read the energy that arrives: ten
 * thousand kilojoules stored in the plants, then a tenth of that at every
 * arrow. Keep going and find the step that cannot feed its top.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens   - the Lens card: cards not animals, a tenth is the real figure,
 *              bars on a log scale, seasons in seconds.
 *   1 Plants - the rack offers moong, grass and neem. Place one, run a season,
 *              and the first bar reads 10 000 kJ stored in the plants.
 *   2 Eaters - the rack now offers the plant-eaters, each with its real diet
 *              (aphid eats moong and grass, grasshopper eats grass and neem).
 *              Place one; the arrow from its food appears, and it reads 1 000.
 *   3 Again  - the eaters of the eaters, then the cat. The season card keeps
 *              every reading, and the bars step down by exactly a tenth.
 *   4 Seven - keep placing: caterpillar, sparrow, cat, and then whatever
 *              would come next, until the top of the chain cannot be fed.
 *
 * Canvas: light falling onto the bed, a bead running up each arrow, heat
 * leaving as wisps and the bars filling are all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, mix, alpha, darken, rr, font, drawSunbeam } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  shortName, LAD, RACK, LOG, TENTH, SUN, PRODUCERS, kjText, unfed, MAX_STEP,
  drawGardenBackdrop, drawSun, drawSpeciesCard, drawWisp, drawBead, drawStepBar, panelTitle,
  candidatesFor, Season, RUN,
} from './WebKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_PLANTS = 1, S_EATERS = 2, S_AGAIN = 3, S_SEVEN = 4;

/** The chain a lesson resumed on beat N lands with, so every beat draws whole. */
const RESUMED = { 2: 2, 3: 4, 4: 5 };

export class WebBuilderScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Ajji\'s garden bed, built one arrow at a time. Place a plant, run a season, and the plants store 10 000 ' +
    'kilojoules of energy in their leaves. Add a caterpillar, aphid or grasshopper and its arrow brings a ' +
    'tenth, 1 000 kilojoules. Add a sparrow, frog or lizard and it reads 100, then a cat reads 10. Every arrow ' +
    'passes on exactly one tenth, so by the fifth step only 1 kilojoule is left, and the steps after that cannot ' +
    'feed a top predator at all.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run a season' },
    { type: 'button', id: 'undo', label: 'Take the top back' },
    { type: 'button', id: 'clear', label: 'Empty the bed' },
  ];

  constructor(container, config) {
    super(container, config);
    this._chain = [];              // species ids, the first step first
    this._log = [];                // { level, id } the readings the learner compares
    this._at = [];                 // clock when each reading landed (drives the chip pop)
    this._season = new Season();
    this._wonAge = -1;             // when the learner first read an unfed top
    this._run = false;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { rr(g, x - 17, y - 11, 34, 22, 8); g.fillStyle = c.s3; g.fill(); },
        text: 'one card is a whole species', sub: 'with its real diet' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 8, y + 6, 4, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill();
          g.beginPath(); g.moveTo(x - 3, y + 5); g.lineTo(x + 7, y - 7); g.lineTo(x + 2, y - 2); g.closePath();
          g.fillStyle = c.warning; g.fill();
          g.beginPath(); g.arc(x + 11, y - 9, 4, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
        },
        text: 'eaten to eater, one in ten', sub: 'the figure the slide gives' },
      { icon: (g, x, y) => drawSun(g, c, x, y, 9, 0),
        text: 'seasons pass in seconds', sub: 'and the bars step, on a log scale' },
    ];
  }

  enter(stage) {
    this._season.reset();
    this._run = false;
    this._wonAge = -1;
    const want = RESUMED[stage] ?? (stage === S_PLANTS ? 0 : 1);
    this._chain = want ? SEED.slice(0, want) : [];
    this._log = this._chain.map((id, i) => ({ level: i, id }));
    this._at = this._chain.map(() => 0.6);
    this.requestUiUpdate?.();
  }

  // -- The rack: what could come next ----------------------------------------------------

  get _onBoard() { return new Set(this._chain); }

  _offers() {
    if (this._chain.length > MAX_STEP) return [];
    const list = candidatesFor(this._chain.length, this._onBoard);
    if (this.stage >= S_AGAIN && this._chain.length > 0) list.push('eater');
    return list.slice(0, RACK.n);
  }

  _rackSlot(i) {
    return { x: RACK.x, y: RACK.y + i * (RACK.h + RACK.gap), w: RACK.w, h: RACK.h };
  }

  // -- Controls ----------------------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._season.on || !this._chain.length; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') this._runSeason();
    else if (id === 'undo') this._trim(this._chain.length - 1);
    else if (id === 'clear') this._trim(0);
    this.requestUiUpdate?.();
  }

  _runSeason() {
    if (!this._chain.length) return;
    this._log = [];
    this._at = [];
    this._wonAge = -1;
    this._season.run(this._chain.length);
    this._run = true;
    this.requestUiUpdate?.();
  }

  _trim(len) {
    this._chain = this._chain.slice(0, Math.max(0, len));
    this._log = this._log.filter((e) => e.level < this._chain.length);
    this._at = this._at.slice(0, this._chain.length);
    this._season.reset();
    this._run = false;
    this._wonAge = -1;
  }

  // -- Pointer -----------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._season.on) return;
    const offers = this._offers();
    for (let i = 0; i < offers.length; i++) {
      const s = this._rackSlot(i);
      if (p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h) {
        this._chain.push(offers[i]);
        this._log = this._log.filter((e) => e.level < this._chain.length);
        this._at = this._at.slice(0, this._chain.length);
        this._season.reset();
        this._run = false;
        this._wonAge = -1;
        this.requestUiUpdate?.();
        return;
      }
    }
    // Tapping a placed card takes the chain back to just below it.
    for (let i = 0; i < this._chain.length; i++) {
      const y = LAD.rows[i];
      if (p.x >= LAD.x - 12 && p.x <= LAD.x + LAD.w + 12 && p.y >= y - LAD.h / 2 - 8 && p.y <= y + LAD.h / 2 + 8) {
        this._trim(i);
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Model ------------------------------------------------------------------------------

  update(d) {
    const landed = this._season.step(d);
    if (landed != null) {
      this._log.push({ level: landed, id: this._chain[landed] });
      this._at.push(this.clock);
    }
    if (this._run && this._season.done) {
      this._run = false;
      const top = this._chain.length - 1;
      if (top >= 0 && unfed(top) && this._wonAge < 0) {
        this._wonAge = 0;
        this.celebrate(LAD.x + LAD.w / 2, LAD.rows[top] - 42, 26);
      }
      this.requestUiUpdate?.();
    }
    if (this._wonAge >= 0 && this._wonAge < 2) this._wonAge += d;
  }

  busy() { return this._season.on; }

  // -- Draw -------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawGardenBackdrop(ctx, c, t);
    drawSunbeam(ctx, c, SUN.x - 36, SUN.x + 36, LAD.x - 60, LAD.x + LAD.w + 70,
      SUN.y + SUN.r, LAD.rows[0] + 10, this._chain.length ? 0.9 : 0.35);
    drawSun(ctx, c, SUN.x, SUN.y, SUN.r, t);
    panelTitle(ctx, c, LAD.barX, 34, 'energy at each step');
    this._drawTenth(ctx, c);
    this._drawChain(ctx, c, t);
    this._drawRack(ctx, c, t);
    this._drawLog(ctx, c);
    drawKabir(ctx, c, 58, 502, 0.4, this._mood(), t);
    if (this.stage === S_LENS) return;
    this._drawVerdict(ctx, c, t);
  }

  _mood() {
    if (this._season.on) return 'proud';
    return this._chain.length && unfed(this._chain.length - 1) ? 'oops' : 'think';
  }

  _drawChain(ctx, c, t) {
    const n = this._chain.length;
    const hop = this._season.on ? this._season.hop : -1;
    const sx = LAD.x + LAD.w / 2;
    for (let i = 0; i <= MAX_STEP; i++) {
      const y = LAD.rows[i];
      const placed = i < n;
      if (placed) {
        const landed = this._log.some((e) => e.level === i);
        drawSpeciesCard(ctx, c, this._chain[i], LAD.x, y - LAD.h / 2, LAD.w, LAD.h, t, {
          mood: landed && unfed(i) ? 'dead' : 'happy',
          hot: this._season.on && hop === i,
        });
      } else {
        this._drawGhost(ctx, c, LAD.x, y - LAD.h / 2, LAD.w, LAD.h, i === n);
        pill(ctx, c, i === 0 ? 'plants' : `step ${i + 1}`, LAD.x + LAD.w / 2, y,
          { bg: alpha(i === 0 ? c.s3 : c.labelMuted, 0.5), size: 14, alpha: 0.85 });
      }

      if (i > 0) {
        const yb = LAD.rows[i - 1] - LAD.h / 2;
        const ya = y + LAD.h / 2;
        const live = placed && (this._season.on ? hop >= i - 1 : this._log.some((e) => e.level === i));
        const col = live ? c.warning : alpha(c.stroke, 0.65);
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
        if (placed) drawWisp(ctx, c, LAD.x - 14, y + 6, t, i);
        if (this._season.on && hop === i - 1) {
          const u = this._season.u;
          drawBead(ctx, c, sx, yb - (yb - ya) * u, 7, c.warning);
        }
      }

      // The bar is always drawn, so the seven rungs read as one ladder; an
      // unbuilt step keeps its rung in a dim "not yet" shade.
      const landed = placed && this._log.some((e) => e.level === i);
      const fill = placed ? (this._season.on ? (hop >= i ? 1 : 0) : landed ? 1 : 0) : 0;
      drawStepBar(ctx, c, i, LAD.barX, y, t, { fill, x: landed && unfed(i), dim: !placed });
      if (landed) {
        const p = popAt(this.clock - (this._at[i] ?? 0), 0);
        pill(ctx, c, `${kjText(i)} kJ`, LAD.numX, y,
          { bg: unfed(i) ? c.bad : mix(c.warning, c.bgSurface, 0.12), size: 14, align: 'right', ...p });
      }
    }
    if (this._season.on && this._season.t < RUN.lead) {
      const u = Math.max(0, Math.min(1, this._season.t / RUN.lead));
      drawBead(ctx, c, SUN.x + (sx - SUN.x) * u, SUN.y + 24 + (LAD.rows[0] - SUN.y - 30) * u, 8, c.warning);
    }
  }

  _drawGhost(ctx, c, x, y, w, h, next) {
    rr(ctx, x, y + 4, w, h, 9);
    ctx.fillStyle = darken(c.bgSurface, 0.34);
    ctx.fill();
    rr(ctx, x, y, w, h, 9);
    ctx.fillStyle = alpha(c.bgSurface, next ? 0.7 : 0.42);
    ctx.fill();
    ctx.strokeStyle = next ? alpha(c.accent, 0.7) : alpha(c.stroke, 0.5);
    ctx.setLineDash(next ? [] : [6, 6]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  _drawRack(ctx, c, t) {
    panelTitle(ctx, c, RACK.x, RACK.y - 14, 'cards to place');
    const offers = this._offers();
    if (!offers.length) {
      pill(ctx, c, 'the chain is full', RACK.x + RACK.w / 2, RACK.y + 62, { bg: c.bad, size: 15 });
      return;
    }
    const empty = !this._chain.length;
    offers.forEach((id, i) => {
      const s = this._rackSlot(i);
      drawSpeciesCard(ctx, c, id, s.x, s.y, s.w, s.h, t, { hot: empty && i === 0 });
    });
    // The affordance is a pulsing rim, not a chip, so no text changes in place.
    if (empty) {
      const s = this._rackSlot(0);
      const k = 1 + 0.05 * Math.sin(t * 5);
      ctx.save();
      ctx.translate(s.x + s.w / 2, s.y + s.h / 2);
      ctx.scale(k, k);
      ctx.translate(-(s.x + s.w / 2), -(s.y + s.h / 2));
      rr(ctx, s.x - 4, s.y - 4, s.w + 8, s.h + 8, 11);
      ctx.strokeStyle = alpha(c.accent, 0.9);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    if (this._season.on) {
      rr(ctx, RACK.x - 4, RACK.y - 4, RACK.w + 8, offers.length * (RACK.h + RACK.gap) + 4, 11);
      ctx.strokeStyle = alpha(c.warning, 0.6);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  _drawLog(ctx, c) {
    const { x, y, w, h } = LOG;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    panelTitle(ctx, c, x + 12, y + 18, 'this season');
    const pad = 12;
    // The season card holds one row per step, in order, and the reading
    // identifies the step on its own (10 000 is the plants, 1 000 the first
    // eaters), so no number column competes for the width the names need.
    // Each name is right-aligned against its measured reading, so the two ends
    // of a row can never run into each other however long the name is.
    this._log.slice(-3).forEach((e, i) => {
      const ry = y + 42 + i * 18;
      const bad = unfed(e.level);
      const kj = `${kjText(e.level)} kJ`;
      const name = shortName(e.id);
      ctx.textBaseline = 'middle';
      ctx.font = font(c, 800, 14);
      const kjX = x + w - pad - ctx.measureText(kj).width;
      ctx.textAlign = 'left';
      ctx.fillStyle = bad ? c.bad : c.label;
      ctx.fillText(name, kjX - 10 - ctx.measureText(name).width, ry);
      ctx.fillStyle = bad ? c.bad : c.warning;
      ctx.fillText(kj, kjX, ry);
    });
  }

  /** The tenfold rule, drawn once: ten beads in, one bead out, at every arrow. */
  _drawTenth(ctx, c) {
    const { x, y, gap, r } = TENTH;
    panelTitle(ctx, c, x, y - 30, 'every arrow passes on');
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc(x + 6 + i * gap, y, r, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? c.warning : alpha(c.stroke, 0.6);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(x + 120, y - 8);
    ctx.lineTo(x + 136, y);
    ctx.lineTo(x + 120, y + 8);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    drawBead(ctx, c, x + 156, y, 7, c.warning);
    pill(ctx, c, '1 in 10', x + 244, y, { bg: c.accent, size: 14 });
  }

  /** One instruction chip, in one place, whose text is fixed for the whole beat. */
  _drawVerdict(ctx, c, t) {
    if (this._season.on) return;
    const line = this.stage === S_SEVEN ? 'keep placing, then run a season' : 'tap a card, then run a season';
    pill(ctx, c, line, W / 2, 500, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    if (this._wonAge < 0) return;
    const p = popAt(this._wonAge, 0);
    if (p) pill(ctx, c, 'the top cannot be fed', 158, 34, { bg: c.bad, size: 15, ...p });
  }
}

/** The chain as it stands when a lesson lands on a later beat. */
const SEED = [PRODUCERS[0], 'caterpillar', 'sparrow', 'cat', 'eater', 'eater', 'eater'];
