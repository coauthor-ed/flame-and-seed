/**
 * EnzymeGalleryScene-no-tag - blk-l05-04-04-s05 (what-if). A cell with the
 * dial-lab hexokinase removed watches glucose walk in through its carrier and,
 * untagged, straight back out again. Turn the dial and the glucose is clamped
 * with a phosphate from ATP, so it cannot leave.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - the bath, the carrier and the ledger. Controls hidden, because the
 *             prediction has to be committed first: "predict: does it stay?"
 *   1 run   - the Hexokinase OFF/ON dial. OFF: glucose walks in and out and the
 *             ledger's "went out" climbs. ON: it is tagged, it stays, and the
 *             store fills. A "turn the dial" chip pulses until it is used.
 *   2 nails - the result stays on screen; the two takeaway chips pop in.
 *
 * Canvas: the motion IS the model - glucose never stops walking in and out of
 * the cell - so the loop runs for ever. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, darken, lighten, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  StarvingCell, drawCell, drawCarrier, drawStore, drawBath, drawEnzyme, CELL, FULL, TALLY,
} from './EnzymeGalleryKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const LEDGER = { x: 18, y: 58, w: 250, h: 128 };
const CCARD = { x: 290, y: 58, w: 372, h: 420 };
const VERD = { x: 18, y: 374, w: 250, h: 132 };
const HEXO = CELL.hexo;
const HOLD_S = 1;                     // the ledger only re-reads once a second

export class EnzymeGallerySceneNoTag extends StoryScene {
  static CONTINUOUS = true;   // glucose walks in and out for ever: that is the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A cell whose hexokinase has been taken out. Glucose enters through the carrier in its wall, but untagged it ' +
    'diffuses straight back out again, so the ledger fills with glucose that came in and went out and nothing is ' +
    'kept, and the cell starves in a bath of sugar. With hexokinase on, every glucose that enters is tagged with ' +
    'a phosphate and stays: the ledger stops filling, the store fills, and the cell is fed. Clamp first, and pay ' +
    'before you earn.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Hexokinase: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Hexokinase: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Start again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new StarvingCell();
    this.mode = 'off';
    this._dialled = false;
    this._wonAt = -1;
    this._disp = { in: 0, out: 0, kept: 0 };
    this._dispAt = -9;
  }

  enter(stage) {
    // The nails beat keeps whatever the run showed; a fresh mount starts empty.
    const empty = this._cell.kept === 0 && this._cell.inTotal === 0 && this._cell.outTotal === 0;
    if (stage !== S_NAILS || empty) {
      this._cell.reset();
      this._wonAt = -1;
    }
    this._disp = { in: this._cell.inTotal, out: this._cell.outTotal, kept: this._cell.kept };
    this._dispAt = -9;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this.animateFor();
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._cell.reset();
      this._wonAt = -1;
      this._disp = { in: 0, out: 0, kept: 0 };
      this._dispAt = -9;
    } else if (id === 'again') {
      this._cell.reset();
      this._wonAt = -1;
      this._disp = { in: 0, out: 0, kept: 0 };
      this._dispAt = -9;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._cell.step(d, this.mode === 'on');
    // The ledger holds each reading for a second, so the number never flickers.
    if (this.clock - this._dispAt > HOLD_S) {
      this._dispAt = this.clock;
      this._disp = { in: this._cell.inTotal, out: this._cell.outTotal, kept: this._cell.kept };
    }
    if (this._cell.filled && this._wonAt < 0) {
      this._wonAt = 0;
      this.celebrate(HEXO.x, HEXO.y + 20, 32);
    }
    if (this._wonAt >= 0) this._wonAt += d;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const hexo = this.mode === 'on';
    this._drawHeader(ctx, c, t, hexo);
    this._drawLedger(ctx, c, t);
    this._drawBath(ctx, c, t, hexo);
    this._drawCellCard(ctx, c, t, hexo);
    this._drawVerdict(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  _drawHeader(ctx, c, t, hexo) {
    void t;
    const label = this.stage === S_SETUP ? 'no hexokinase' : `hexokinase: ${hexo ? 'ON' : 'OFF'}`;
    pill(ctx, c, label, 16, 30, { bg: hexo ? c.good : c.bad, size: 14, align: 'left' });
  }

  _drawLedger(ctx, c, t) {
    void t;
    drawCard(ctx, c, LEDGER.x, LEDGER.y, LEDGER.w, LEDGER.h);
    pill(ctx, c, 'the ledger', 26, 76, { bg: c.labelMuted, size: 14, align: 'left' });
    TALLY.forEach((row, i) => {
      const y = 108 + i * 30;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText(row.label, 34, y);
      ctx.textAlign = 'right';
      ctx.font = font(c, 800, 22, true);
      ctx.fillStyle = this._disp[row.key] > 0 ? c[row.col] : c.labelMuted;
      ctx.fillText(`${this._disp[row.key]}`, 252, y);
    });
  }

  _drawBath(ctx, c, t, hexo) {
    drawBath(ctx, c, t, hexo);
    pill(ctx, c, 'a bath of sugar', 143, 350, { bg: c.labelMuted, size: 14 });
  }

  _drawCellCard(ctx, c, t, hexo) {
    void t;
    drawCard(ctx, c, CCARD.x, CCARD.y, CCARD.w, CCARD.h);
    pill(ctx, c, 'inside the cell', 302, 76, { bg: c.labelMuted, size: 14, align: 'left' });
    const cell = this._cell;
    drawCell(ctx, c, { t: this.clock, mood: cell.mood });
    drawStore(ctx, c, cell.kept);
    if (hexo) {
      drawEnzyme(ctx, c, HEXO.x, HEXO.y, 0.4, {
        col: c.s3, t: this.clock, close: 0.55, tailFly: 1, mood: cell.kept > 2 ? 'happy' : 'idle',
      });
    } else {
      ctx.save();
      ctx.strokeStyle = c.stroke;
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(HEXO.x, HEXO.y, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, 'no enzyme', HEXO.x, HEXO.y + 48, { bg: c.labelMuted, size: 14 });
    }
    // the glucose: walking, kept, or walking back out
    cell.walk.forEach((w, i) => {
      const [x, y] = cell.place(w, i);
      const a = w.st === 'kept' ? 1 : w.st === 'bath' ? 0.95 : 1;
      ctx.save();
      ctx.globalAlpha *= a;
      drawGlucoseOne(ctx, c, x, y, w.st === 'kept');
      ctx.restore();
    });
    drawCarrier(ctx, c, CELL.gate.x, CELL.gate.y, cell.flip, this.clock, cell.holding);
    pill(ctx, c, `sugar: ${this._disp.kept} of ${FULL}`, 486, 452, {
      bg: this._disp.kept > 0 ? c.good : c.labelMuted, size: 15,
    });
  }

  _drawVerdict(ctx, c, t) {
    void t;
    drawCard(ctx, c, VERD.x, VERD.y, VERD.w, VERD.h);
    if (this.stage === S_SETUP) {
      drawKabir(ctx, c, 56, 500, 0.33, 'think', this.clock);
      pill(ctx, c, 'spend a coin', 176, 418, { bg: c.labelMuted, size: 15 });
      return;
    }
    const hexo = this.mode === 'on';
    const d = this._disp;
    const line = hexo
      ? (d.kept > 0 ? `kept: ${d.kept} of ${FULL}` : 'tagging each one')
      : (d.out > 0 ? `back out: ${d.out}` : 'nothing holds it');
    pill(ctx, c, line, 143, 418, { bg: hexo ? c.good : c.bad, size: 15 });
    pill(ctx, c, hexo ? 'the first step happens' : 'the first step never runs', 143, 470, {
      bg: hexo ? c.good : c.bad, size: 15,
    });
  }

  _drawFoot(ctx, c, t) {
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: does it stay?', 476, 498, {
        bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
      return;
    }
    if (this.stage === S_NAILS) {
      const words = ['clamp it first', 'paid at the very end'];
      ctx.font = font(c, 800, 15);
      let total = -8;
      for (const s of words) total += ctx.measureText(s).width + 24;
      let x = 476 - total / 2;
      words.forEach((s, i) => {
        const q = popAt(this.age, i === 0 ? 0.25 : 0.65);
        if (!q) return;
        x += pill(ctx, c, s, x, 498, { bg: i === 0 ? c.good : c.warning, size: 15, align: 'left', ...q }).w + 8;
      });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 476, 498, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    } else {
      pill(ctx, c, this.mode === 'on' ? 'charged, so it stays' : 'untagged, so it leaves', 476, 498, {
        bg: this.mode === 'on' ? c.good : c.bad, size: 15,
      });
    }
  }
}

/** One glucose hexagon, small, optionally carrying its phosphate. */
function drawGlucoseOne(ctx, c, x, y, tagged) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.52, 0.52);
  hexagon(ctx, c, 0, 0, 16, c.broth);
  if (tagged) {
    ctx.beginPath();
    ctx.arc(22, -14, 10, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.broth, 0.55);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(22, -14, 8, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ellipseG(ctx, 19, -18, 2.6, 1.7, -0.5);
    ctx.fillStyle = lighten(c.warning, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

function hexagon(ctx, c, x, y, r, col) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipseG(ctx, x - r * 0.32, y - r * 0.36, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
}

function ellipseG(ctx, x, y, rx, ry, rot) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}
