/**
 * BottleWorldScene - blk-l08-08-03-s02 (observe). Ajji's sealed jar on the
 * verandah, run for a hundred days. The learner starts it with no decomposers
 * and watches the dead pile up and the soil's nitrogen fall away, then adds a
 * few fungi and bacteria and runs again, then many, then reads the two loops
 * the whole jar turns on, and finishes by keeping everything alive.
 *
 * Beats (the slide's five paragraphs, splitSteps counts 5):
 *   0 Lens card - the jar at true scale; the soil in cross-section with its
 *                 decomposers a hundred times bigger; gases read as a sensor
 *                 reads them; a hundred days in twelve seconds.
 *   1 No crowd   - plants, snails and a beetle, no decomposers. Run it: the
 *                 dead matter piles, the usable nitrogen falls, the plants
 *                 yellow in the second month.
 *   2 A crowd   - the dial: none, a few, many. Each run is logged. The Lens's
 *                 hundred times can be opened on the soil.
 *   3 The loops - nitrogen going round the five places, the roots taking it
 *                 back out of the soil, and water going up from the leaves and
 *                 dripping back off the glass.
 *   4 A hundred - the full jar, everything in it, and the verdict.
 *
 * Canvas: a soil cross-section, water droplets, a plant that grows, yellows
 * and is eaten, and four sensor cards with moving bars. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  mix, alpha, darken, font, rr, pill, popAt, leader,
  drawWall, drawShelf, drawSunbeam, drawClockIcon,
} from '../shared/StoryKit.js';
import {
  Bottle, DAYS_PER_S, JAR, SOIL, GAUGE, LOGBOX, SUN,
  DECOMP, decompOf, drawBottleBody, drawDeadMatter, drawPlant, drawSnail,
  drawBeetle, drawGrass, drawDecompTrue, drawDecompZoom, drawWaterDrops,
  drawGauges, makeDrops, drawLoopLane, drawLoopNodes, drawLoopArrows,
  drawLoopToken, drawLoopUptake,
} from './BottleWorldKit.js';

const S_LENS = 0, S_NONE = 1, S_CROWD = 2, S_LOOPS = 3, S_HOLD = 4;
const DEMO_S = 11;                 // how long the loops walk themselves
const ZOOM = { x: 40, y: 112, w: 300, h: 318 };

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_NONE, dwellMs: null }],
  [{ idx: S_CROWD, dwellMs: null }],
  [{ idx: S_LOOPS, dwellMs: null }],
  [{ idx: S_HOLD, dwellMs: null }],
];

/** Where the loops card sits in place of the log, on the loops beat. */
const LOOPBOX = { x: GAUGE.x, y: GAUGE.y0, w: GAUGE.w, h: 370 };

export class BottleWorldScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A sealed glass jar with soil, water, three moong seedlings, grass, snails and a beetle, run for a hundred ' +
    'days in twelve seconds. With no decomposers the dead matter piles up to about five grams, the soil\'s usable ' +
    'nitrogen falls from 260 to zero, and the plants yellow in the second month. With a few decomposers the pile ' +
    'clears but the nitrogen still runs down; with many it stays above 500 and the plants stay green. The fifth ' +
    'beat shows nitrogen going round air, plants, animals, the dead and soil, with the roots taking it back out of ' +
    'the soil, and water going up and back.';

  static CONTROLS = [
    {
      type: 'select', id: 'decomp', label: 'Decomposers:', options: [
        { value: 'none', label: 'none' }, { value: 'few', label: 'a few' }, { value: 'many', label: 'many' },
      ],
    },
    { type: 'button', id: 'run', label: 'Run 100 days' },
    { type: 'button', id: 'zoom', label: 'Zoom the soil', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'round', label: 'Send an atom round' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bot = new Bottle(11);
    this._bot.dots = makeDrops(9, 5);
    this._decomp = 'none';
    this._zoomed = false;
    this._log = [];
    this._verdictAge = -1;
    this._demoAge = -1;
    this._heldDay = -1;
    this._fmt = { o2: '20.900', co2: '400', n: '260', dead: '0.2' };
    this._shownDay = '0';
    this._ran = false;
  }

  // -- The Lens honesty card ----------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: '100 days in 12 seconds' },
      {
        icon: (g, x, y) => {
          rr(g, x - 8, y - 13, 16, 26, 5);
          g.fillStyle = alpha(c.glass, 0.35);
          g.fill();
          g.strokeStyle = c.glass;
          g.lineWidth = 2.5;
          g.stroke();
          g.beginPath();
          g.arc(x, y + 6, 2.6, 0, Math.PI * 2);
          g.fillStyle = c.mold;
          g.fill();
        },
        text: 'the jar at true scale',
        sub: 'the crowd is drawn 100 times bigger',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x - 6, y, 5, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          g.beginPath();
          g.arc(x + 6, y, 5, 0, Math.PI * 2);
          g.fillStyle = c.s3;
          g.fill();
        },
        text: 'gases: sensor readings',
        sub: 'the air itself has no colour',
      },
    ];
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    this._verdictAge = -1;
    this._demoAge = stage === S_LOOPS ? 0 : -1;
    this._zoomed = false;
    if (stage === S_LENS) { this._hold(); return; }
    if (stage === S_NONE) {
      this._decomp = 'none';
      this._bot.configure({ decomp: 'none' });
      this._bot.reset();
      this._ran = false;
      this._hold();
      return;
    }
    if (stage === S_CROWD) {
      this._bot.configure({ decomp: this._decomp });
      this._bot.reset();
      this._ran = false;
      this._hold();
      return;
    }
    if (stage === S_LOOPS) {
      if (this._decomp === 'none') this._decomp = 'many';
      this._bot.configure({ decomp: this._decomp });
      this._bot.reset();
      this._hold();
      return;
    }
    // the last beat: the whole jar, everything in it
    this._decomp = 'many';
    this._bot.configure({ decomp: 'many' });
    this._bot.reset();
    this._ran = false;
    this._hold();
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'round') return this.stage !== S_LOOPS;
    return false;
  }

  isControlDisabled() { return this._bot.running; }

  getControlValue(id) { return id === 'decomp' ? this._decomp : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'decomp') {
      this._decomp = DECOMP.some((d) => d.key === value) ? value : 'none';
      this._bot.configure({ decomp: this._decomp });
      this._bot.reset();
      this._ran = false;
      this._verdictAge = -1;
      this._zoomed = false;
      this._hold();
    } else if (id === 'run') {
      this._bot.start();
      this._ran = true;
      this._verdictAge = -1;
    } else if (id === 'zoom') {
      this._zoomed = !this._zoomed;
    } else if (id === 'round') {
      this._demoAge = 0;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._bot.running) return;
    if (this.stage === S_LOOPS) { this._demoAge = 0; return; }
    this._bot.start();
    this._ran = true;
    this._verdictAge = -1;
    this.requestUiUpdate?.();
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._demoAge >= 0) this._demoAge += d;
    const bot = this._bot;
    if (bot.running) {
      const ev = bot.advance(d * DAYS_PER_S);
      if (ev === 'yellow') this.requestUiUpdate?.();
      if (!bot.running) this._finish();
    }
    if (bot.day - this._heldDay >= 8 || this._heldDay < 0) this._hold();
  }

  busy() {
    return this._bot.running || (this._verdictAge >= 0 && this._verdictAge < 2.4)
      || (this._demoAge >= 0 && this._demoAge < DEMO_S);
  }

  /** The sensor cards hold their value between refreshes. */
  _hold() {
    const b = this._bot;
    this._heldDay = b.day;
    this._shownDay = String(Math.floor(b.day));
    this._fmt = {
      o2: b.o2.toFixed(3),          // the model moves the oxygen by thousandths
      co2: String(Math.round(b.co2)),
      n: String(Math.round(b.nFree)),
      dead: b.dead.toFixed(1),
    };
  }

  _finish() {
    const b = this._bot;
    const v = b.verdict();
    this._verdictAge = 0;
    this._heldDay = -1;
    this._hold();
    this._log = this._log.filter((r) => r.key !== this._decomp);
    this._log.unshift({ key: this._decomp, n: v.n, dead: v.dead, yellow: b.yellowDay, green: v.green });
    if (this._log.length > 3) this._log.pop();
    if (v.alive) this.celebrate(184, 250);
    this.requestUiUpdate?.();
  }

  // -- Draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const bot = this._bot;
    const zoomed = this._zoomed && this.stage !== S_LENS;
    this._drawSky(ctx, c, t);
    drawShelf(ctx, c, 30, 336, JAR.y1);
    if (zoomed) {
      drawDecompZoom(ctx, c, ZOOM, bot, t, {});
    } else {
      drawBottleBody(ctx, c, { water: bot.water, haze: 0.18 });
      drawDecompTrue(ctx, c, bot, t);
      drawWaterDrops(ctx, c, bot.dots, t);
      this._drawLife(ctx, c, t);
    }
    if (this.stage === S_LENS) return;                 // the Lens card covers the rest
    drawGauges(ctx, c, this._fmt, { skip: this.stage === S_LOOPS });
    if (this.stage === S_LOOPS) this._drawLoops(ctx, c, t);
    else this._drawLog(ctx, c);
    this._drawChips(ctx, c, t);
  }

  /** The sun (or the moon) and the beam it throws into the jar. */
  _drawSky(ctx, c, t) {
    const l = this._bot.light;
    const night = l < 0.5;
    drawSunbeam(ctx, c, 18, 108, 176, 322, 0, 470, night ? 0.12 : 0.55 + 0.45 * l);
    ctx.beginPath();
    ctx.arc(SUN.x, SUN.y + 3, SUN.r + 2, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgDeep, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(SUN.x, SUN.y, SUN.r, 0, Math.PI * 2);
    ctx.fillStyle = night ? mix(c.labelMuted, c.bgSurface, 0.4) : c.s2;
    ctx.fill();
    if (night) {
      ctx.beginPath();
      ctx.arc(SUN.x + 6, SUN.y - 4, SUN.r - 1, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.25);
      ctx.fill();
    } else {
      ctx.strokeStyle = c.s2;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.2;
        ctx.beginPath();
        ctx.moveTo(SUN.x + Math.cos(a) * (SUN.r + 4), SUN.y + Math.sin(a) * (SUN.r + 4));
        ctx.lineTo(SUN.x + Math.cos(a) * (SUN.r + 10), SUN.y + Math.sin(a) * (SUN.r + 10));
        ctx.stroke();
      }
    }
    pill(ctx, c, `day ${this._shownDay}`, 150, SUN.y, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, night ? 'night' : 'daylight', 246, SUN.y, { bg: night ? c.s5 : c.warning, size: 14 });
  }

  /** The plants, the snails and the beetle, at the size the model says. */
  _drawLife(ctx, c, t) {
    const bot = this._bot;
    const vig = bot.vigor;
    const h = 30 + 54 * (bot.plant / 100) * (0.5 + 0.5 * (vig / 100));
    drawGrass(ctx, c, 86, SOIL.y0 - 1, h * 0.55, vig, t, 0);
    drawPlant(ctx, c, 122, SOIL.y0 - 1, h, vig, t, 0.4);
    drawPlant(ctx, c, 262, SOIL.y0 - 1, h * 0.82, vig, t, 3.3);
    drawGrass(ctx, c, 244, SOIL.y0 - 1, h * 0.4, vig, t, 1.7);
    const sn = Math.min(3, Math.round(bot.snail));
    for (let i = 0; i < sn; i++) drawSnail(ctx, c, 186 + i * 32, SOIL.y0 - 6, 1, t + i);
    const be = Math.min(2, Math.round(bot.beetle));
    for (let i = 0; i < be; i++) drawBeetle(ctx, c, 148 + i * 48, SOIL.y0 + 8 + i * 5, 0.9, t + i * 2);
    drawDeadMatter(ctx, c, bot.dead, t);
  }

  /** The nitrogen lane, in place of the run log, on the loops beat. */
  _drawLoops(ctx, c, t) {
    rr(ctx, LOOPBOX.x, LOOPBOX.y + 4, LOOPBOX.w, LOOPBOX.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, LOOPBOX.x, LOOPBOX.y, LOOPBOX.w, LOOPBOX.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'the nitrogen loop', LOOPBOX.x + 12, LOOPBOX.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
    const box = { x: LOOPBOX.x, y: LOOPBOX.y + 24, w: LOOPBOX.w, h: LOOPBOX.h - 34 };
    drawLoopLane(ctx, c, box, c.s3, { width: 3, dash: [9, 8] });
    drawLoopNodes(ctx, c, box, {});
    drawLoopUptake(ctx, c, box);             // the sixth leg, soil back to plants
    const u = this._demoAge >= 0 ? (this._demoAge / DEMO_S) * 3 % 1 : 0.2;
    drawLoopArrows(ctx, c, box, c.s3, 6, 0);
    drawLoopToken(ctx, c, box, u, c.s3, null);
    pill(ctx, c, 'one atom', LOOPBOX.x + LOOPBOX.w - 14, LOOPBOX.y + 16, { bg: c.s3, size: 13, align: 'right' });
    pill(ctx, c, 'air to plants: rhizobia, lightning', LOOPBOX.x + LOOPBOX.w / 2, LOOPBOX.y + LOOPBOX.h - 14, { bg: c.s7, size: 13 });
    // the water loop, named on the jar
    pill(ctx, c, 'up from the leaves', 236, 146, { bg: c.water, size: 13 });
    leader(ctx, 210, 152, 176, 208, alpha(c.water, 0.85), 0.9);
    pill(ctx, c, 'drips back', 104, 250, { bg: c.water, size: 13 });
    leader(ctx, 130, 256, 168, 276, alpha(c.water, 0.85), 0.9);
    pill(ctx, c, 'energy in', 62, 118, { bg: c.warning, size: 13 });
    leader(ctx, 96, 122, 138, 178, alpha(c.warning, 0.85), 0.9);
    pill(ctx, c, 'heat out', 232, 424, { bg: c.s6, size: 13 });
    leader(ctx, 268, 424, 292, 412, alpha(c.s6, 0.85), 0.9);
  }

  /** The runs the learner has made, newest first. */
  _drawLog(ctx, c) {
    rr(ctx, LOGBOX.x, LOGBOX.y + 4, LOGBOX.w, LOGBOX.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.32);
    ctx.fill();
    rr(ctx, LOGBOX.x, LOGBOX.y, LOGBOX.w, LOGBOX.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, LOGBOX.c ?? c, 'your runs', LOGBOX.x + 12, LOGBOX.y + 15, { bg: c.labelMuted, size: 14, align: 'left' });
    if (!this._log.length) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('none yet', LOGBOX.x + 14, LOGBOX.y + 44);
      return;
    }
    this._log.forEach((r, i) => {
      const y = LOGBOX.y + 38 + i * 21;
      const name = decompOf(r.key).label;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${name}`, LOGBOX.x + 14, y);
      pill(ctx, c, r.green ? 'still green' : `yellow at day ${r.yellow}`, LOGBOX.x + 96, y, {
        bg: r.green ? c.good : c.warning, size: 13, align: 'left',
      });
      pill(ctx, c, `${r.dead.toFixed(1)} g`, LOGBOX.x + LOGBOX.w - 14, y, { bg: c.s5, size: 13, align: 'right' });
    });
  }

  _drawChips(ctx, c, t) {
    const bot = this._bot;
    const verdictOn = this._verdictAge >= 0 && this._verdictAge < 2.4;
    let x = 30;
    const row = (text, bg) => {
      x += pill(ctx, c, text, x, 492, { bg, size: 14, align: 'left' }).w + 8;
    };
    if (this.stage === S_CROWD || this.stage === S_HOLD) {
      row('decomposers: ' + decompOf(this._decomp).label, c.s7);
    }
    if (verdictOn) {
      const p = popAt(this._verdictAge, 0.15);
      const v = bot.verdict();
      if (p) {
        row(v.alive ? 'everything alive at day 100' : 'the jar has run down', v.alive ? c.good : c.warning);
        if (bot.yellowDay >= 0) row(`yellow at day ${bot.yellowDay}`, c.warning);
        else row(`${bot.dead.toFixed(1)} g of dead matter`, c.s5);
      }
    } else if (bot.running) {
      row('running the days', c.accent);
      row(`day ${this._shownDay} of 100`, c.labelMuted);
    } else if (this._ran) {
      row('a hundred days', c.labelMuted);
      row(bot.yellowDay >= 0 ? `plants yellow: day ${bot.yellowDay}` : 'plants still green', bot.yellowDay >= 0 ? c.warning : c.good);
    } else if (this.stage === S_LOOPS) {
      row('nitrogen and water go round', c.s3);
    } else if (this.stage !== S_CROWD && this.stage !== S_HOLD) {
      row('decomposers: ' + decompOf(this._decomp).label, c.s7);
    }
    if (!verdictOn && !bot.running && bot.day === 0 && this.stage !== S_LOOPS) {
      const p = 1 + 0.05 * Math.sin(t * 5);
      pill(ctx, c, 'run it a hundred days', 650, 492, { bg: c.accent, size: 15, align: 'right', scale: p });
    }
    if (this.stage === S_CROWD || this.stage === S_HOLD) {
      pill(ctx, c, this._zoomed ? 'back to the jar' : 'zoom the soil', 656, 40, {
        bg: this._zoomed ? c.accent : c.labelMuted, size: 13, align: 'right',
      });
    }
  }
}
