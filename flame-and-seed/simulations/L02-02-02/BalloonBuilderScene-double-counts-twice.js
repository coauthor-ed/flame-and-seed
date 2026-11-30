/**
 * BalloonBuilderScene (preset: double-counts-twice) - blk-l02-02-02-s06
 * (what-if). Kabir counts the two pairs inside each double bond as two, so
 * carbon dioxide carries four groups and is pushed into a tetrahedron, bent at
 * 109 degrees. The sim flags it: real carbon dioxide is a straight line at 180,
 * and every measurement says so.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's world, the clouds still tied; predict what happens.
 *   1 run   - the dial. OFF is our world: the double bond is one group, 180.
 *             ON counts the pairs separately: four groups, the oxygens 109.5 apart.
 *   2 nails - the result, marked against the real measurement.
 *
 * Canvas: the clouds push apart, which is the whole argument; labels are chips
 * only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, font, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  MOL, MOL_KABIR, Builder, drawBench, drawMolecule, drawShapeLine,
  drawAngleMark, drawMark, drawPips,
} from './BalloonKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const HX = 290, HY = 250, HK = 0.9;              // the molecule
const CARD = { x: 452, y: 66, w: 214, h: 150 };

export class BalloonBuilderSceneDoubleCountsTwice extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() is the release
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir counts the two pairs inside each double bond as two, so carbon dioxide wears four groups. With that dial ' +
    'on, four separate clouds push apart and the two oxygens end up bent at 109.5 degrees. The sim marks it against ' +
    'the real measurement: carbon dioxide is a straight line at 180 degrees. With the dial off, the double bond is ' +
    'one group and the molecule is straight.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Each pair pushes alone: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Each pair pushes alone: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._b = new Builder(MOL.co2);
    this._dialled = false;
    this._settled = -1;
  }

  _load() {
    this._b = new Builder(this.mode === 'on' ? MOL_KABIR : MOL.co2);
    if (this.stage !== S_SETUP) this._b.release();
    this._settled = -1;
  }

  enter(stage) {
    this.mode = 'off';
    this._dialled = false;
    this._load();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._b.moving; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._load();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._b.step(d);
    if (this._settled >= 0) { this._settled = Math.min(2.2, this._settled + d); return; }
    if (!this._b.settled || this.stage === S_SETUP) return;
    this._settled = 0;
    if (this.mode === 'off') this.celebrate(HX, HY - 20, 24);
  }

  busy() { return this._b.moving; }

  // -- Drawing ------------------------------------------------------------------------------

  draw(ctx, c, t) {
    const st = this.stage, kabir = this.mode === 'on';
    drawWall(ctx, c);
    drawKabir(ctx, c, 76, 500, 0.8, kabir ? 'proud' : st === S_SETUP ? 'think' : 'proud', t);
    drawBench(ctx, c, 470);
    const b = this._b;

    if (b.settled) drawShapeLine(ctx, c, b, HX, HY, alpha(c.labelMuted, 0.9));
    drawMolecule(ctx, c, b, HX, HY, t, { scale: HK, partners: b.settled, pairs: !kabir && st !== S_SETUP });
    if (b.settled && st !== S_SETUP) {
      drawAngleMark(ctx, c, HX, HY, b, 52, `${b.angleNow().toFixed(1)}\u00b0`, kabir ? c.bad : c.good);
    }

    // which world is on screen
    const world = kabir ? 'Kabir: 4 separate pairs' : 'our world: 2 pairs, one group';
    pill(ctx, c, world, 16, 30, { bg: kabir ? c.warning : c.good, size: 15, align: 'left' });
    const g = drawPips(ctx, c, 108, 74, b.groups, kabir ? c.warning : c.accent);
    pill(ctx, c, `${b.groups} groups`, g.x1 + 10, 74, { bg: c.labelMuted, size: 15, align: 'left' });

    this._drawCard(ctx, c, b, kabir, st === S_SETUP);

    if (st === S_SETUP) {
      const p = popAt(this.age, 0.6);
      if (p) pill(ctx, c, 'predict: bent, or straight?', HX, 366, { bg: c.accent, size: 15, ...p });
      pill(ctx, c, 'he says bent', 78, 392, { bg: c.warning, size: 14 });
    }
    if (st === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', HX, 392, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (st === S_NAILS) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'a double bond is one group', HX - 110, 384, { bg: c.s3, size: 15, ...p });
      const q = popAt(this.age, 1.3);
      if (q) pill(ctx, c, 'real: straight, 180', HX + 130, 384, { bg: c.good, size: 15, ...q });
    }
  }

  /** The reading, and the mark that says whether the world on screen is the real one. */
  _drawCard(ctx, c, b, kabir, tied) {
    const { x, y, w, h } = CARD;
    ctx.save();
    ctx.fillStyle = c.bgSurface;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 11); else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.strokeStyle = kabir ? c.bad : alpha(c.stroke, 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, tied ? 'not released yet' : 'the shape now', x + 18, y + 24, { bg: kabir ? c.s4 : c.s5, size: 15, align: 'left' });
    const settled = b.settled && !tied;
    const deg = settled ? b.angleNow() : 0;
    ctx.fillStyle = settled ? (kabir ? c.bad : c.good) : c.labelMuted;
    ctx.font = font(c, 800, 32, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (settled || tied) ctx.fillText(settled ? `${deg.toFixed(1)}\u00b0` : '\u2013\u2013', x + 20, y + 66);
    drawMark(ctx, c, settled ? (kabir ? 'bad' : 'good') : 'pending', x + w - 34, y + 66, 12);
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(tied ? 'the clouds are tied' : kabir ? 'this world' : 'every measurement', x + 20, y + 96);
    ctx.fillStyle = c.label;
    if (!tied) ctx.fillText(kabir ? 'the oxygens: 109.5\u00b0' : 'the oxygens: 180\u00b0', x + 20, y + 118);
    if (!settled) return;
    pill(ctx, c, kabir ? 'real: 180' : 'straight line', x + w / 2, y + h + 22, { bg: kabir ? c.bad : c.good, size: 15 });
  }
}
