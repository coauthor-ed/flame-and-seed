/**
 * BottleWorldScene-remove-labelled - blk-l08-08-05-s04 (explain). The slow
 * carbon loop, one paragraph at a time: carbon that a leaf lifted out of the
 * air and that was buried before it could rot, the seam it became, the flue
 * that gives it back, and the three scales at which the same thing is true.
 *
 * Beats (the slide's four paragraphs, splitSteps counts 4):
 *   0 Banked     - a swamp, a fern fixing carbon, the layers pressing down and
 *                  the coal seam under them. The clock reads 300 million years.
 *   1 Opened     - the atom reaches the power station, the flue fills the air,
 *                  the air holds the ground's warmth back, the sea holds acid.
 *   2 Three scales - the same statement in the bottle, in a forest and on the
 *                  Earth: remove the returners, remove the top, change the air.
 *   3 Load-bearing - the loop closed, and what the whole thing adds up to.
 *
 * Canvas: one carbon atom walking a closed route, layers of sediment, a lit
 * firebox, a plume, a sea and a shell. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawMarkedAtom } from '../L08-08-01/OneCarbonKit.js';
import {
  mix, alpha, darken, lighten, rr, pill, drawWall, drawClockIcon,
} from '../shared/StoryKit.js';
import { Bottle, drawMiniBottle } from '../L08-08-03/BottleWorldKit.js';
import {
  LEG_S, SAB, clamp, panelCard, chipRow, drawBankWorld, drawRoute, drawLeg,
  routeF, routeAt, drawReturnLoops, drawMiniEarth, drawTree, drawDeer, drawWolfMark,
} from './RemoveKit.js';

// -- Layout ---------------------------------------------------------------------------

const HEAD = { x: 16, y: 12, w: 648, h: 52 };
const WORLD = { x: 16, y: 76, w: 648, h: 300 };
const READ_Y = 391;
const BOT = { x: 16, y: 406, w: 648, h: 102 };
const LANE = { x0: BOT.x + 64, x1: BOT.x + BOT.w - 64, y: BOT.y + 54 };
const CARD_W = 208;
const cardX = (i) => BOT.x + 8 + i * (CARD_W + 8);

// -- Beats ----------------------------------------------------------------------------

const S_BANKED = 0, S_OPENED = 1, S_SCALES = 2, S_LOAD = 3;

const BEAT_STEP_MAP = [
  [{ idx: S_BANKED, dwellMs: null }],
  [{ idx: S_OPENED, dwellMs: null }],
  [{ idx: S_SCALES, dwellMs: null }],
  [{ idx: S_LOAD, dwellMs: null }],
];

const TITLES = [
  { text: 'banked, and buried unrotted', bg: 's3' },
  { text: 'the return valve, opened', bg: 'flame' },
  { text: 'the same thing, three scales', bg: 's4' },
  { text: 'every part of the web holds the rest up', bg: 'good' },
];

const LEG_HOLD = ['a breath', '50 years', '300 million years', 'a day'];
const TAGS = ['the air', 'a fern', 'buried', 'the flue'];

export class BottleWorldSceneRemoveLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'The slow carbon loop. A fern takes carbon dioxide out of the air and makes sugar; the swamp is buried and ' +
    'the carbon becomes coal, unrotted, over three hundred million years. A power station burns it and the flue ' +
    'puts the carbon dioxide back into the air, faster than leaves, sea and rock can take it: the air holds the ' +
    'ground\'s warmth and the sea turns more acid, and shells thin. The same thing is true at three scales - ' +
    'remove the decomposers, remove the top predator, or double the carbon dioxide - and every part of a web, ' +
    'bottom and top, holds the rest up.';

  static CONTROLS = [
    { type: 'button', id: 'walk', label: 'Walk the atom on' },
    { type: 'button', id: 'loop', label: 'Run the whole loop' },
  ];

  constructor(container, config) {
    super(container, config);
    this._leg = 0;
    this._u = 0;
    this._on = false;
    this._legsLeft = 0;
    this._loops = 0;
    this._doneAge = -1;
    this._bottle = new Bottle(11);
    this._bottle.configure({ decomp: 'many', snail: 8, beetle: 2 });
    this._bottle.reset();
  }

  // -- Beats ------------------------------------------------------------------------

  enter(stage) {
    this._doneAge = -1;
    this._on = false;
    this._legsLeft = 0;
    this._loops = 0;
    this._leg = 0;
    this._u = 0;
    if (stage === S_OPENED) { this._leg = 3; this._u = 0.4; }   // the atom is in the flue
    if (stage === S_LOAD) { this._loops = 2; this._doneAge = 0; }
  }

  // -- Controls ----------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SCALES || this.stage === S_LOAD; }

  isControlDisabled() { return this._on; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._on = true;
    this._legsLeft = id === 'loop' ? 4 : 1;
    this._leg = (this._leg + 1) % 4;
    this._u = 0;
    this._doneAge = -1;
    this.requestUiUpdate?.();
  }

  /** How hard the furnace is burning, 0..1: the flue leg, plus what is banked. */
  _fired() {
    return clamp(Math.min(this._loops, 2) * 0.45 + (this._leg === 3 ? this._u * 0.55 : 0), 0, 1);
  }

  pointerUp() {}

  // -- The walk ----------------------------------------------------------------------

  update(d) {
    if (this._doneAge >= 0) this._doneAge += d;
    if (!this._on) return;
    this._u += d / LEG_S[this._leg];
    if (this._u < 1) return;
    this._u = 0;
    this._leg = (this._leg + 1) % 4;
    this._legsLeft -= 1;
    if (this._leg === 0) {
      this._loops += 1;
      if (this._loops === 1 && this._doneAge < 0) {
        this._doneAge = 0;
        this.celebrate(WORLD.x + WORLD.w * 0.68, WORLD.y + 70, 30);
      }
    }
    if (this._legsLeft <= 0) { this._on = false; this._legsLeft = 0; }
    this.requestUiUpdate?.();
  }

  busy() { return this._on || (this._doneAge >= 0 && this._doneAge < 2.2); }

  // -- Draw --------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawHead(ctx, c, t);
    this._drawWorld(ctx, c, t);
    if (this.stage === S_SCALES) this._drawScales(ctx, c, t);
    else this._drawLoop(ctx, c, t);
  }

  /** A chip laid out left to right from x; returns the x just past it. */
  _chip(ctx, c, x, y, text, bg, o = {}) {
    const p = pill(ctx, c, text, x, y, { bg, size: o.size ?? 14, align: 'left', ...o });
    return p.x0 + p.w + (o.gap ?? 10);
  }

  _drawHead(ctx, c, t) {
    panelCard(ctx, c, HEAD, null);
    const ti = TITLES[this.stage];
    let x = HEAD.x + 20;
    x = this._chip(ctx, c, x, HEAD.y + 18, ti.text, c[ti.bg], { size: 15 });
    if (this.stage === S_BANKED || this.stage === S_OPENED) {
      drawClockIcon(ctx, c, x + 8, HEAD.y + 18, t);
      this._chip(ctx, c, x + 20, HEAD.y + 18, LEG_HOLD[this._leg], c.labelMuted);
    }
    let msg = 'walk it round';
    if (this.stage === S_SCALES) msg = 'the same three, in one line';
    else if (this.stage === S_LOAD) msg = 'the loop, opened by hand';
    else if (this._on) msg = 'walking';
    pill(ctx, c, msg, HEAD.x + HEAD.w - 20, HEAD.y + 18, {
      bg: this._on ? c.accent : c.labelMuted, size: 15, align: 'right',
      scale: this._on || this.stage !== S_BANKED ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
    x = HEAD.x + 20;
    if (this.stage === S_BANKED) {
      x = this._chip(ctx, c, x, HEAD.y + 38, 'coal: a swamp forest', c.wood);
      this._chip(ctx, c, x, HEAD.y + 38, 'oil and gas: plankton', c.s6);
    } else if (this.stage === S_OPENED) {
      x = this._chip(ctx, c, x, HEAD.y + 38, 'CO2 to the air', c.s1);
      x = this._chip(ctx, c, x, HEAD.y + 38, 'the air holds heat', c.warning);
      this._chip(ctx, c, x, HEAD.y + 38, 'the sea holds acid', c.s7);
    } else if (this.stage === S_LOAD) {
      x = this._chip(ctx, c, x, HEAD.y + 38, 'banked: 300 million years', c.wood);
      x = this._chip(ctx, c, x, HEAD.y + 38, 'spent: two centuries', c.flame);
      this._chip(ctx, c, x, HEAD.y + 38, 'faster than the loops', c.s6);
    }
  }

  _drawWorld(ctx, c, t) {
    panelCard(ctx, c, WORLD, null);
    const faded = this.stage === S_SCALES;
    const fired = this._fired();
    ctx.save();
    if (faded) ctx.globalAlpha = 0.3;
    drawBankWorld(ctx, c, WORLD, t, { fired, shell: clamp(1 - fired * 0.7, 0.3, 1) });
    if (this.stage === S_OPENED) drawReturnLoops(ctx, c, {});
    drawRoute(ctx, c, { alpha: faded ? 1.6 : 1 });
    if (!faded) {
      drawLeg(ctx, c, this._leg, this._u);
      const p = routeAt(routeF(this._leg, this._u));
      drawMarkedAtom(ctx, c, p.x, p.y, t, { r: 15 });
    } else {
      const p = routeAt(routeF(0, 0));
      drawMarkedAtom(ctx, c, p.x, p.y, t, { r: 15 });
    }
    ctx.restore();
    if (faded) {
      pill(ctx, c, 'one loop, three scales', WORLD.x + WORLD.w / 2, WORLD.y + 28, { bg: c.accent, size: 15 });
      return;
    }
    pill(ctx, c, 'the coal seam', 150, 306, { bg: c.s5 });
    pill(ctx, c, 'a power station', 440, 330, { bg: c.s6 });
    pill(ctx, c, 'the sea', 590, 214, { bg: c.s7 });
  }

  /** The three readouts the paragraph is about, under the world. */
  _drawReadouts(ctx, c) {
    const burned = this._fired() > 0.05;
    chipRow(ctx, c, WORLD.x + WORLD.w / 2, READ_Y, [
      { text: `loops closed: ${this._loops}`, bg: c.s2 },
      { text: burned ? 'the air: warmer' : 'the air: as it was', bg: burned ? c.warning : c.labelMuted },
      { text: burned ? 'the sea: more acid' : 'the sea: as it was', bg: burned ? c.s7 : c.labelMuted },
    ]);
  }

  /** The loop strip: the four places, the time on each leg, and the token. */
  _drawLoop(ctx, c, t) {
    panelCard(ctx, c, BOT, null);
    this._drawReadouts(ctx, c);
    const { x0, x1, y } = LANE;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.strokeStyle = alpha(c.s2, 0.6);
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    // the token, riding the lane to the place the atom is at
    const px = x0 + clamp((this._leg + this._u) / 3, 0, 1) * (x1 - x0);
    ctx.beginPath();
    ctx.arc(px, y + 1, 12, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.warning, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, y - 1, 12, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 3.5, y - 4.5, 3, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.warning, 0.5);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const sx = x0 + (i / 3) * (x1 - x0);
      const on = this._leg === i;
      pill(ctx, c, LEG_HOLD[i], sx, BOT.y + 26, {
        bg: on ? c.warning : mix(c.bgSurface, c.stroke, 0.2),
        ink: on ? c.bgDeep : c.labelMuted, size: 13,
      });
      pill(ctx, c, TAGS[i], sx, BOT.y + 82, { bg: on ? c.s2 : c.labelMuted, size: 14 });
    }
  }

  /** Beat 2: the three scales, each with the part that goes. */
  _drawScales(ctx, c, t) {
    SAB.forEach((s, i) => {
      const x = cardX(i);
      panelCard(ctx, c, { x, y: BOT.y, w: CARD_W, h: BOT.h }, null);
      pill(ctx, c, s.short, x + CARD_W / 2, BOT.y + 18, { bg: c.labelMuted, size: 15 });
      const box = { x: x + 16, y: BOT.y + 32, w: CARD_W - 32, h: 42 };
      if (i === 0) {
        drawMiniBottle(ctx, c, x + CARD_W / 2 - 20, box.y + box.h - 1, 40, this._bottle, t);
        pill(ctx, c, 'the soil', x + CARD_W / 2, box.y + box.h + 18, { bg: c.bad, size: 14 });
      } else if (i === 1) {
        const gy = box.y + box.h;
        rr(ctx, box.x, gy - 4, box.w, 8, 4);
        ctx.fillStyle = mix(c.s3, c.warning, 0.5);
        ctx.fill();
        drawTree(ctx, c, box.x + 24, gy - 4, 26, 0.4, t, 0.4);
        drawTree(ctx, c, box.x + 50, gy - 4, 21, 0.4, t, 2.2);
        drawDeer(ctx, c, box.x + 92, gy - 5, 0.7, t + 0.6, { happy: false });
        drawDeer(ctx, c, box.x + 126, gy - 5, 0.66, t + 1.9, { happy: false });
        drawWolfMark(ctx, c, box.x + 162, gy - 12, 9, true, t);
        pill(ctx, c, 'the plants', x + CARD_W / 2, box.y + box.h + 18, { bg: c.bad, size: 14 });
      } else {
        drawMiniEarth(ctx, c, box, t, { co2k: 0.62, shell: 0.7 });
        pill(ctx, c, 'the sea', x + CARD_W / 2, box.y + box.h + 18, { bg: c.bad, size: 14 });
      }
    });
  }
}
