/**
 * TraceTheMessageScene-no-shutoff - blk-l07-01-02-s05 (what-if). Kabir takes the
 * cutter out of his sim-body: the enzyme that breaks cyclic AMP down. The
 * adrenaline still leaves the blood within minutes and the receptor still lets
 * go, but the cyclic AMP already made is never taken back down, so the relay
 * stays on and the liver keeps paying out sugar for three hours.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the body with the cutter in it and the learner's prediction. Every
 *             control is hidden: the prediction comes before the control.
 *   1 run   - the two-state cutter control (IN PLACE / REMOVED). The run plays
 *             on one broken time axis: the first minute, where cyclic AMP is cut
 *             within seconds, and then the three hours after it, where the bank
 *             is still paying out.
 *   2 nails - the result stays; the relay needs an off at every step.
 *
 * Canvas: a cutter snapping rings, a bank emptying, a heart beating, and a
 * playhead crossing a broken time axis. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard, drawWall, drawShelf, font, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAY_SHUT, Shutoff, relayAt, sugOut, BANK_MAX, CUT_ON_S, RUN_H,
  drawShutCell, drawArea, drawStripFrame, drawHeart, drawCup,
} from './SignalKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const HR_S = RUN_H * 3600;
const ROW = [
  { y: 114, label: 92, read: 162, cut: true, name: 'cutter in place', out: `${CUT_ON_S} s` },
  { y: 208, label: 186, read: 256, cut: false, name: 'cutter removed', out: '3 h 00 m' },
];

export class TraceTheMessageSceneNoShutoff extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A sim-body with the cutter that breaks cyclic AMP down. With the cutter in place, one startle makes cyclic ' +
    'AMP, the cutter takes it down within seconds and the relay is off again in 15 seconds; the liver pays out and ' +
    'the heart calms. With the cutter removed, the same startle leaves the cyclic AMP made and nothing takes it ' +
    'down: the relay is still on 3 hours later, with 12 of 15 units of the sugar bank gone, and the heart still ' +
    'racing. A relay needs an off at every step. Caffeine in tea slows that cutter a little, but the main reason '
    + 'tea wakes you is that caffeine blocks adenosine, the molecule that was telling you to feel sleepy.';

  static CONTROLS = [
    { type: 'button', id: 'in', label: 'The cutter: IN PLACE', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'out', label: 'The cutter: REMOVED', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Startle again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sh = new Shutoff();
    this.mode = 'in';
    this._dialled = false;
    this._verdictAge = -1;
  }

  enter(stage) {
    // The nails beat keeps whatever the last run left on screen.
    if (stage !== S_NAILS) {
      this._sh.reset(stage === S_SETUP ? true : this._sh.cut);
      this._verdictAge = -1;
    }
    if (stage === S_SETUP) { this.mode = 'in'; this._dialled = false; }
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled(id) { return id === 'again' && this._sh.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'in' || id === 'out') {
      this.mode = id;
      this._dialled = true;
      this._sh.reset(id === 'in');
      this._verdictAge = -1;
      this._sh.start();
    } else if (id === 'again') {
      this._verdictAge = -1;
      this._sh.start();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._sh.step(d);
    if (this._sh.over && this._verdictAge < 0) this._verdictAge = 0;
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  busy() {
    return this._sh.busy || (this._verdictAge >= 0 && this._verdictAge < 1.1);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 470);
    this._drawCell(ctx, c, t);
    this._drawChart(ctx, c);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else if (this.stage === S_NAILS) this._drawNails(ctx, c);
    else this._drawRun(ctx, c);
  }

  // -- the sim-body ----------------------------------------------------------------------------------

  _drawCell(ctx, c, t) {
    const L = LAY_SHUT;
    const live = this._sh.going || this._sh.over;
    const rel = live ? this._sh.rel : 0;
    drawCard(ctx, c, L.cell.x, L.cell.y, L.cell.w, L.cell.h);
    pill(ctx, c, this._sh.cut ? 'the cutter is in' : 'the cutter is out', L.cell.x + 12, L.cell.y, {
      bg: this._sh.cut ? c.good : c.bad, size: 14, align: 'left',
    });
    drawHeart(ctx, c, L.heart.x, L.heart.y, L.heart.r, rel > 0.05 ? 3 : 1, t);
    pill(ctx, c, rel > 0.05 ? 'racing' : 'calm', L.heart.x, L.heart.y + 52, {
      bg: rel > 0.05 ? c.bad : c.good, size: 14,
    });
    drawShutCell(ctx, c, t, { rel, cut: this._sh.cut, frac: this._sh.bankFrac });
    pill(ctx, c, 'the sugar bank', L.wall.x, 410, { bg: c.broth, size: 14 });
    const paid = Math.round(sugOut(this._sh.bodyT, this._sh.cut));
    pill(ctx, c, paid > 0 ? `${paid} of ${BANK_MAX} gone` : 'full', L.wall.x, 442, {
      bg: paid > 0 ? c.warning : c.labelMuted, size: 14,
    });
    if (this.stage !== S_SETUP) {
      const pulse = 1 + 0.05 * Math.sin(t * 5);
      if (!this._dialled) pill(ctx, c, 'take the cutter out', 150, 470, { bg: c.accent, size: 15, scale: pulse });
      else if (!live) pill(ctx, c, 'startle again', 150, 470, { bg: c.accent, size: 15, scale: pulse });
    }
  }

  // -- the broken time axis -------------------------------------------------------------------------

  _drawChart(ctx, c) {
    const L = LAY_SHUT;
    drawCard(ctx, c, L.chart.x, L.chart.y, L.chart.w, L.chart.h);
    pill(ctx, c, 'the relay, 3 hours', L.chart.x + 12, L.chart.y, { bg: c.labelMuted, size: 14, align: 'left' });
    const live = this._sh.going || this._sh.over;
    for (const row of ROW) {
      const on = row.cut === this._sh.cut;
      const show = this.stage === S_NAILS || (this._dialled && (on || live));
      drawStripFrame(ctx, c, row.y);
      if (show) {
        const col = on ? (row.cut ? c.good : c.bad) : mix(c.bgSurface, c.labelMuted, 0.5);
        const minLevel = (u) => relayAt(60 * u, row.cut);
        const hrLevel = (u) => relayAt(60 + (HR_S - 60) * u, row.cut);
        if (on) {
          if (this._sh.leg === 0) drawArea(ctx, c, L.minX, row.y, L.minW, L.stripH, this._sh.minU, minLevel, col);
          else {
            drawArea(ctx, c, L.minX, row.y, L.minW, L.stripH, 1, minLevel, col);
            drawArea(ctx, c, L.hrX, row.y, L.hrW, L.stripH, this._sh.hrU, hrLevel, col);
          }
        } else {
          drawArea(ctx, c, L.minX, row.y, L.minW, L.stripH, 1, minLevel, col);
          drawArea(ctx, c, L.hrX, row.y, L.hrW, L.stripH, 1, hrLevel, col);
        }
      }
      pill(ctx, c, row.name, 490, row.label, { bg: on ? c.accent : c.labelMuted, size: 14 });
      if (this._dialled) {
        ctx.fillStyle = on ? c.label : c.labelMuted;
        ctx.font = font(c, 800, 20, true);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(row.out, 652, row.read);
      }
    }
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('0', L.minX, 284);
    ctx.textAlign = 'right';
    ctx.fillText('1 min', L.minX + L.minW, 284);
    ctx.textAlign = 'left';
    ctx.fillText('0', L.hrX, 284);
    ctx.textAlign = 'right';
    ctx.fillText('3 h', L.hrX + L.hrW, 284);
  }

  // -- beats ----------------------------------------------------------------------------------------

  _drawSetup(ctx, c, t) {
    drawKabir(ctx, c, 248, 196, 0.55, 'proud', t);
    pill(ctx, c, 'Kabir', 250, 214, { bg: c.flame, size: 14 });
    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, 'predict: how long does it stay on?', 490, 330, { bg: c.warning, size: 16, ...p });
    pill(ctx, c, 'the cutter takes cyclic AMP down', 490, 396, { bg: c.good, size: 15 });
    pill(ctx, c, 'so a fright fades', 490, 436, { bg: c.labelMuted, size: 15 });
  }

  _drawRun(ctx, c) {
    if (this._dialled && (this._sh.going || this._sh.over)) {
      pill(ctx, c, this._sh.leg === 0 ? 'the first minute' : 'the next 3 hours', 490, 330, {
        bg: this._sh.leg === 0 ? c.warning : c.accent, size: 16,
      });
    }
    if (this._sh.over) {
      const p = popAt(this._verdictAge, 0.15);
      if (p) pill(ctx, c, this._sh.cut ? 'calm returns' : 'still on at 3 h', 490, 396, {
        bg: this._sh.cut ? c.good : c.bad, size: 18, ...p,
      });
    }
  }

  _drawNails(ctx, c) {
    pill(ctx, c, this._sh.cut ? 'with the cutter: the fright fades' : 'without it: it never stops', 490, 330, {
      bg: this._sh.cut ? c.good : c.bad, size: 16,
    });
    const cards = [
      { y: 382, text: 'an off at every step', col: c.accent, at: 0.3 },
      { y: 420, text: 'cyclic AMP: gone in seconds', col: c.good, at: 0.9 },
      { y: 458, text: 'caffeine slows the cutter', col: c.warning, at: 1.5 },
    ];
    for (const k of cards) {
      const p = popAt(this.age, k.at);
      if (p) pill(ctx, c, k.text, 490, k.y, { bg: k.col, size: 15, ...p });
    }
    if (this.age > 1.5) {
      drawCup(ctx, c, 252, 296, 0.95);
      pill(ctx, c, 'tea', 252, 336, { bg: c.s1, size: 14 });
    }
  }
}
