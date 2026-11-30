/**
 * MolecularPunnettScene-all-blend - blk-l08-04-02-s05 (what-if). Kabir's
 * all-halfway world: force every hybrid to show exactly halfway between the two
 * pure phenotypes, and dominance has nowhere left to live.
 *
 * Beats (splitSteps() counts 3):
 *   0 setup - Kabir's world and the question, with the dial still hidden so the
 *             prediction has to be committed first. Three answers to tap.
 *   1 run   - the "every hybrid halfway" dial. Off is the real world, where a
 *             cross of two hybrids gives three to one and a wrinkled seed
 *             appears that nobody can account for. On is Kabir's: one round,
 *             two halfway, one wrinkled, in F2 and in every gene.
 *   2 nails  - the result stays on screen with the takeaways up, and the
 *             prediction marked against what really came out.
 *
 * Canvas: the parents, F1 and the sixteen grandchildren landing one by one are
 * the argument, so this is a canvas scene. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, drawCard, pill, popAt, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { GENES, TILE, tileX, drawTileFace, drawBlendSeed, drawShareBar, CrossRun, mark } from './PunnettKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** The three answers on the setup beat. The first is what really happens. */
const PREDICTS = [
  { key: 'gone', tag: 'dominance goes', col: 'good' },
  { key: 'stays', tag: 'dominance stays', col: 'labelMuted' },
  { key: 'blend', tag: 'it blends for good', col: 'labelMuted' },
];
const SHORT_NAME = ['pea', 'relay', 'colour', 'blood', 'growth', 'eye'];
const HEAD = 30;
const P_Y = 218, F2_Y = [288, 326], BAR_Y = 356, RES_Y = 414, BAR_X = 20, BAR_W = 336;
const PANEL = 580;

export class MolecularPunnettSceneAllBlend extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir imagines a world in which every hybrid shows exactly halfway between the two pure phenotypes, and ' +
    'you cross two such hybrids. With the dial off, the real world gives four round seeds in the first ' +
    'generation and three round to one wrinkled in the second, so the wrinkled seed arrives from nowhere and ' +
    'becomes a hidden factor. With the dial on, every hybrid is half one thing and half the other, so the first ' +
    'generation is all halfway and the second is one round, two halfway and one wrinkled: three genotypes, ' +
    'three phenotypes, one to two to one, in every gene, with no dominant and no recessive anywhere. It is not ' +
    'blending, because the two extremes come back in the grandchildren. Dominance is a fact about proteins '
    'meeting in a cell.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Every hybrid halfway: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Every hybrid halfway: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'go', label: 'Run the cross' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new CrossRun();
    this._pick = null;
    this._foundAge = -1;
    this._hit = [];
    // a flag, not a counter: hit boxes are stale until the next draw redraws them
    this._hitsStale = true;
    this.mode = 'off';
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    // the nails beat keeps the finished cross on screen; only a beat that has
    // nothing to show yet plays it again
    if (!(stage === S_NAILS && this._run.done)) this._run.reset(this.mode === 'on');
    this._foundAge = -1;
    this._touch();
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled(id) { return id === 'go' && this._run.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      if (this.mode !== id) { this.mode = id; this._run.set(id === 'on'); }
    } else if (id === 'go') {
      this._run.reset(this.mode === 'on');
    }
    this._touch();
    this.requestUiUpdate?.();
  }

  _pickAnswer(i) {
    this._pick = this._pick === i ? null : i;
    this._touch();
    this.requestUiUpdate?.();
  }

  // -- Pointer ----------------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._hitsStale) return;
    for (const h of this._hit) {
      if (p.x < h.x || p.x > h.x + h.w || p.y < h.y - h.h / 2 || p.y > h.y + h.h / 2) continue;
      this._pickAnswer(h.i);
      return;
    }
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    const e = this._run.step(d);
    if (e === 'count' && this.mode === 'on' && this._foundAge < 0) {
      this._foundAge = 0;
      this.celebrate(300, 250, 30);
    }
    if (this._foundAge >= 0) this._foundAge += d;
  }

  busy() { return this._run.busy; }

  _touch() { this._hitsStale = true; }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    this._hit = [];
    this._hitsStale = false;
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, 500);
    const on = this.mode === 'on';
    pill(ctx, c, "Kabir's all-halfway world", 20, HEAD, { bg: c.s5, size: 16, align: 'left' });
    pill(ctx, c, on ? 'every hybrid halfway: ON' : 'every hybrid halfway: OFF', 660, HEAD, {
      bg: on ? c.warning : c.s5, size: 15, align: 'right',
    });
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else this._drawCross(ctx, c, t);
  }

  // -- Beat 0: Kabir's world and the question ----------------------------------------------------

  _drawSetup(ctx, c, t) {
    drawShelf(ctx, c, 30, 490, 176);
    drawBlendSeed(ctx, c, 'round', 150, 104, 30, { t });
    drawBlendSeed(ctx, c, 'wrinkled', 250, 104, 30, { t });
    pill(ctx, c, 'R', 150, 152, { bg: c.s1, size: 17 });
    pill(ctx, c, 'r', 250, 152, { bg: c.s2, size: 17 });
    pill(ctx, c, 'two parents, far apart', 200, 202, { bg: c.s5, size: 15 });
    // the hybrid the rule is about
    pill(ctx, c, 'every hybrid', 400, 58, { bg: c.warning, size: 15 });
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(400, 104, 40, 0, Math.PI * 2);
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.6); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'halfway', 400, 104, { bg: c.warning, size: 16 });
    pill(ctx, c, 'between the two', 400, 152, { bg: c.warning, size: 15 });
    drawKabir(ctx, c, PANEL, 200, 0.85, 'proud', t);
    pill(ctx, c, 'Kabir', PANEL, 218, { bg: c.s2, size: 14 });
    pill(ctx, c, 'he sorts them', PANEL, 254, { bg: c.s5, size: 15 });
    pill(ctx, c, 'predict first', W / 2, 290, { bg: c.warning, size: 17, scale: 1 + 0.04 * Math.sin(t * 4) });
    pill(ctx, c, 'cross two of his hybrids: what happens to dominance?', W / 2, 330, { bg: c.s5, size: 16 });
    let x = 20;
    for (let i = 0; i < PREDICTS.length; i++) {
      const P = PREDICTS[i];
      const p = pill(ctx, c, P.tag, x + 14, 386, {
        bg: this._pick === i ? c[P.col] : mix(c.bgSurface, c.labelMuted, 0.8), size: 16, align: 'left',
      });
      x += p.w + 8;
      this._hit.push({ k: 'pred', i, x: p.x0, y: 386, w: p.w, h: p.h });
    }
    pill(ctx, c, this._pick == null ? 'tap one to commit' : 'locked in', 660, 428, {
      bg: c.accent, size: 15, align: 'right', scale: this._pick == null ? 1 + 0.05 * Math.sin(t * 5) : 1,
    });
    pill(ctx, c, 'the same rule for all six genes', 340, 452, { bg: c.s5, size: 15 });
  }

  // -- Beats 1 and 2: the cross ------------------------------------------------------------------

  _drawCross(ctx, c, t) {
    const on = this.mode === 'on';
    const f1 = this._run.ph('f1');
    const f2 = this._run.ph('f2');
    const count = this._run.ph('count');
    drawShelf(ctx, c, 30, 480, 164);
    drawBlendSeed(ctx, c, 'round', 170, 100, 30, { t });
    drawBlendSeed(ctx, c, 'wrinkled', 270, 100, 30, { t });
    pill(ctx, c, 'R', 170, 148, { bg: c.s1, size: 17 });
    pill(ctx, c, 'r', 270, 148, { bg: c.s2, size: 17 });
    pill(ctx, c, 'R x r', 220, 186, { bg: c.s5, size: 15 });

    // F1: four seeds, every one of them the same thing
    pill(ctx, c, 'F1', 58, P_Y, { bg: c.s5, size: 16 });
    for (let i = 0; i < 4; i++) {
      const k = Math.max(0, Math.min(1, (f1 * 4.6 - i) / 1.5));
      if (k <= 0) continue;
      drawBlendSeed(ctx, c, on ? 'half' : 'round', 150 + i * 68, P_Y, 20 * (0.5 + 0.5 * k), { t, ph: i });
    }
    pill(ctx, c, on ? 'four halfway' : 'four round', 256, 256, { bg: on ? c.warning : c.s3, size: 15 });

    // F2: the grandchildren, one to two to one in Kabir's world
    pill(ctx, c, 'F2', 58, (F2_Y[0] + F2_Y[1]) / 2, { bg: c.s5, size: 16 });
    const kinds = on ? ['round', 'half', 'half', 'wrinkled'] : ['round', 'round', 'round', 'wrinkled'];
    for (let i = 0; i < 16; i++) {
      const k = Math.max(0, Math.min(1, (f2 * 19 - i) / 2.2));
      if (k <= 0) continue;
      const x = 140 + (i % 8) * 44;
      drawBlendSeed(ctx, c, kinds[i % 4], x, F2_Y[i < 8 ? 0 : 1], 13 * (0.45 + 0.55 * k), { t, ph: i });
    }
    drawKabir(ctx, c, PANEL, 200, 0.85, on ? 'oops' : 'proud', t);
    pill(ctx, c, 'Kabir', PANEL, 218, { bg: c.s2, size: 14 });
    pill(ctx, c, on ? 'he sorts them' : 'he counts them', PANEL, 256, { bg: c.s5, size: 15 });
    pill(ctx, c, on ? '1 : 2 : 1' : '3 : 1', PANEL, 300, {
      bg: on ? c.warning : c.good, size: 20, display: true, ...(popAt(this._run.t, 3.5) || {}),
    });

    // the count
    const segs = on
      ? [{ frac: 0.25, col: c.s3, label: '1' }, { frac: 0.5, col: c.warning, label: '2' }, { frac: 0.25, col: mix(c.s3, c.s2, 0.55), label: '1' }]
      : [{ frac: 0.75, col: c.s3, label: '3' }, { frac: 0.25, col: mix(c.s3, c.s2, 0.55), label: '1' }];
    drawShareBar(ctx, c, BAR_X, BAR_Y, BAR_W, 34, segs, { k: count });
    pill(ctx, c, 'what a hybrid shows, every gene', 660, BAR_Y + 17, { bg: c.s5, size: 15, align: 'right' });
    this._drawResults(ctx, c, t);
    this._drawTiles(ctx, c, on);
  }

  _drawResults(ctx, c, t) {
    const on = this.mode === 'on';
    if (!this._run.done) {
      pill(ctx, c, on ? 'counting the grandchildren' : 'counting the seeds', 340, RES_Y, {
        bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5),
      });
      return;
    }
    const lines = on
      ? [['no dominant', c.good], ['3 phenotypes', c.warning], ['extremes return', c.s6]]
      : [['one hidden factor', c.good], ['wrinkled appears', c.warning], ['3 : 1', c.s5]];
    let x = 20;
    for (let i = 0; i < lines.length; i++) {
      const q = popAt(this._run.t, 3.4 + i * 0.12) || { scale: 0.7 };
      const p = pill(ctx, c, lines[i][0], x + 14, RES_Y, { bg: lines[i][1], size: 16, align: 'left', ...q });
      x += p.w + 8;
    }
    if (this._pick == null) {
      pill(ctx, c, 'no prediction yet', 660, RES_Y, { bg: c.s5, size: 15, align: 'right' });
      return;
    }
    const right = PREDICTS[this._pick].key === 'gone';
    mark(ctx, c, x + 14, RES_Y, right, 10);
    pill(ctx, c, right ? 'pick: right' : 'pick: not quite', x + 30, RES_Y, {
      bg: right ? c.good : c.bad, size: 15, align: 'left',
    });
  }

  _drawTiles(ctx, c, on) {
    for (let i = 0; i < 6; i++) {
      const x = tileX(i), y = TILE.y;
      drawCard(ctx, c, x, y, TILE.w, TILE.h);
      pill(ctx, c, SHORT_NAME[i], x + TILE.w / 2, y + 15, { bg: c[GENES[i].col], size: 14 });
      drawTileFace(ctx, c, x + 10, y + 26, 24, on);
      pill(ctx, c, on ? '1:2:1' : '3:1', x + 72, y + 38, { bg: on ? c.warning : c.good, size: 15 });
    }
  }
}
