/**
 * BiomeScene-swap - blk-l08-08-04-s05 (what-if). Kabir carries the Thar's
 * community into the Ghats' rain and the Ghats' community into the Thar, and
 * runs one year on both. Neither community is wrong: each is right for its own
 * dials and only its own dials.
 *
 * Beats (splitSteps() counts 3, the STEP ids):
 *   0 setup - both communities at home, the two-headed swap arrow between the
 *             plots, and the learner's prediction asked before anything runs.
 *   1 run   - the dial. OFF: each community in its own climate, healthy. ON:
 *             the two are exchanged and the year plays out month by month.
 *   2 nails - the year is over; both plots hold their result and the two
 *             takeaway chips pop in. The dial stays live.
 *
 * Canvas: the communities arrive, leaves let go and land, the liana comes over
 * the top and the tide moves, so a year of failure is motion. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  drawPlot, drawSwapArrows, failState, monthAt, YEAR_S, FAIL, chain,
} from './BiomeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const ST_SETUP = 0, ST_RUN = 1, ST_NAILS = 2;

const PLOT = { y: 68, h: 290, w: 288, xl: 20, xr: 372 };
const NAME_Y = 52;
const STATE_Y = 374;
const VERD_Y = 404;
const WIN_S = 2.6;

/** When each verdict chip appears, and what it says. */
const VERDICTS = {
  // the Ghats' trees in the Thar
  ghatsInThar: [
    { m: 1, t: 'bare in a month', bg: 'warning' },
    { m: 11, t: 'dead in a year', bg: 's6' },
  ],
  // the Thar's plants in the Ghats
  tharInGhats: [
    { m: 1, t: 'roots rot', bg: 's6' },
    { m: 6, t: 'then overgrown', bg: 'warning' },
  ],
};

export class BiomeSceneSwap extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir swaps two communities. With the dial off, the Thar plants stand in the Thar and the Western Ghats trees ' +
    'in the Ghats, and both are healthy. With the dial on, the Thar plants are in the Ghats rain: their roots rot, ' +
    'their leaves yellow and drop, and by month six anything that arrives has overgrown them. The Ghats trees are ' +
    'in the Thar: they drop every leaf inside a month and are dead of thirst by the end of the year. Neither ' +
    'community is wrong. Each is right for its own dials and only its own dials.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's swap: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's swap: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run the year again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._t = 0;
    this._dialled = false;
    this._won = -1;
  }

  enter(stage) {
    if (stage === ST_SETUP) {
      this.mode = 'off';
      this._dialled = false;
      this._t = 0;
      this._won = -1;
    } else if (stage === ST_RUN) {
      this._t = 0;
      this._won = -1;
    } else if (this.mode === 'on' && this._t < YEAR_S) {
      // the nails beat holds the finished year rather than replaying it
      this._t = YEAR_S;
    }
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === ST_SETUP) return true;
    if (id === 'again') return this.mode !== 'on';
    return false;
  }
  isControlDisabled() { return this.mode === 'on' && this._t < YEAR_S; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._t = 0;
      this._won = -1;
    } else if (id === 'again') {
      this._t = 0;
      this._won = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === ST_SETUP) return;
    if (p.x > 300 && p.x < 380 && p.y > 150 && p.y < 280) {
      this.mode = this.mode === 'on' ? 'off' : 'on';
      this._dialled = true;
      this._t = 0;
      this._won = -1;
      this.requestUiUpdate?.();
    }
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    if (this.mode !== 'on') return;
    this._t = Math.min(YEAR_S, this._t + d);
    if (this._won < 0 && this._t >= YEAR_S) {
      this._won = 0;
      this.celebrate(340, 210, 30);
      this.requestUiUpdate?.();
    }
    if (this._won >= 0) this._won = Math.min(WIN_S, this._won + d);
  }

  busy() {
    if (this.mode !== 'on') return false;
    if (this._won >= 0) return this._won < WIN_S;
    return this._t < YEAR_S;
  }

  get month() { return this.mode === 'on' ? monthAt(this._t) : 0; }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, "Kabir's swap", 16, 24, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `one year in ${Math.round(YEAR_S)} s`, 664, 24, { bg: c.s7, size: 14, align: 'right' });

    const m = this.month;
    const swapped = this.mode === 'on';
    const left = { x: PLOT.xl, y: PLOT.y, w: PLOT.w, h: PLOT.h };
    const right = { x: PLOT.xr, y: PLOT.y, w: PLOT.w, h: PLOT.h };
    pill(ctx, c, 'the Thar', PLOT.xl + PLOT.w / 2, NAME_Y, { bg: c.s2, size: 15 });
    pill(ctx, c, 'the Western Ghats', PLOT.xr + PLOT.w / 2, NAME_Y, { bg: c.s3, size: 15 });

    // left plot: the Thar's climate. right plot: the Ghats' climate.
    drawPlot(ctx, c, left, 'thar', swapped ? 'ghats' : 'thar', t, swapped ? failState(FAIL.ghatsInThar, m) : null);
    drawPlot(ctx, c, right, 'ghats', swapped ? 'thar' : 'ghats', t, swapped ? failState(FAIL.tharInGhats, m) : null);

    const arrowA = this.stage === ST_SETUP ? 0.55 + 0.35 * Math.sin(t * 3) : swapped ? 0.5 : 0.85;
    drawSwapArrows(ctx, c, 340, 200, 84, arrowA);
    if (swapped) {
      pill(ctx, c, 'swapped', 340, 52, { bg: c.s6, size: 14 });
    }

    this._drawState(ctx, c, swapped, m, t);
    this._drawVerdicts(ctx, c, swapped, m);
    this._drawFoot(ctx, c, t);
  }

  /** The running state of each plot: the loudest thing that has happened to it. */
  _drawState(ctx, c, swapped, m, t) {
    const lx = PLOT.xl + PLOT.w / 2;
    const rx = PLOT.xr + PLOT.w / 2;
    if (!swapped) {
      pill(ctx, c, 'Thar plants at home', lx, STATE_Y, { bg: c.s2, size: 15 });
      pill(ctx, c, 'Ghats trees at home', rx, STATE_Y, { bg: c.s3, size: 15 });
      return;
    }
    const a = failState(FAIL.ghatsInThar, m);
    const b = failState(FAIL.tharInGhats, m);
    pill(ctx, c, a.chip || 'in the wrong dials', lx, STATE_Y,
      { bg: m > 0 ? c.warning : c.accent, size: 15, scale: m > 0 ? 1 : 1 + 0.04 * Math.sin(t * 4) });
    pill(ctx, c, b.chip || 'in the wrong dials', rx, STATE_Y,
      { bg: m > 0 ? c.warning : c.accent, size: 15, scale: m > 0 ? 1 : 1 + 0.04 * Math.sin(t * 4) });
  }

  _drawVerdicts(ctx, c, swapped, m) {
    if (!swapped) return;
    const items = (list) => list.filter((v) => m >= v.m)
      .map((v) => ({ t: v.t, bg: c[v.bg], p: popAt(this._t, (v.m / 12) * YEAR_S) }));
    chain(ctx, c, items(VERDICTS.ghatsInThar), PLOT.xl + 10, VERD_Y);
    chain(ctx, c, items(VERDICTS.tharInGhats), PLOT.xr + 10, VERD_Y);
  }

  _drawFoot(ctx, c, t) {
    if (this.stage === ST_SETUP) {
      drawKabir(ctx, c, 64, 512, 0.42, 'proud', t);
      pill(ctx, c, 'these two get swapped', 380, 452, { bg: c.s7, size: 15 });
      pill(ctx, c, 'predict: the first year', 380, 490,
        { bg: c.warning, size: 16, scale: 1 + 0.04 * Math.sin(t * 4) });
      return;
    }
    if (this.stage === ST_RUN) {
      if (this.mode === 'on') {
        pill(ctx, c, this._t >= YEAR_S ? 'the year is up' : `month ${this.month} of 12`, 340, 452,
          { bg: this._t >= YEAR_S ? c.good : c.accent, size: 16 });
        if (!this._dialled) {
          pill(ctx, c, 'turn the dial', 340, 490, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        } else if (this._t < YEAR_S) {
          pill(ctx, c, 'watch the year run', 340, 490, { bg: c.s7, size: 15 });
        }
      } else {
        pill(ctx, c, 'both at home', 340, 452, { bg: c.s3, size: 16 });
        pill(ctx, c, 'turn the dial to swap them', 340, 490,
          { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      return;
    }
    // nails
    const q = this._won >= 0 ? popAt(this._won, 0) : popAt(this.age, 0.2);
    if (!q) return;
    pill(ctx, c, 'neither one is wrong', 340, 448, { bg: c.s2, size: 16, ...q });
    let x = 16;
    x += pill(ctx, c, 'fitted here, unfitted there', x, 488, { bg: c.s3, size: 15, align: 'left', ...q }).w + 8;
    pill(ctx, c, 'a changed climate, a changed sieve', x, 488, { bg: c.s5, size: 15, align: 'left', ...q });
  }
}
