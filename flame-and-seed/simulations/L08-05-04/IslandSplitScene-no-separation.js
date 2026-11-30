/**
 * IslandSplitScene-no-separation - blk-l08-05-04-s06 (what-if). No sea rises
 * here: one island, both kinds of seed on it, and a flock that keeps breeding
 * with whoever it likes. Kabir's dial is the one thing that changes the world -
 * when big-beaked birds start choosing big-beaked mates, the two kinds stop
 * mixing, and that is when differences can pile up instead of averaging away.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the one island, a spread of beaks, and Kabir's question: do two
 *             species form? Every control stays hidden until it is answered.
 *   1 run   - the "Kabir's rule: choose your own kind" dial. Off, selection
 *             widens the range of beaks and the flock stays one species; on,
 *             the flock sorts into two groups and the test gives two.
 *   2 nails - the result stays on screen under the two takeaway chips, and the
 *             dial stays live so the other world can be tried.
 *
 * Canvas: twenty birds resettling as they sort, a widening beak range, the ten
 * test slots filling in. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawCard, pill, popAt, rr, font, mix, darken,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  MixedIsland, drawSea, drawIsland, drawSeedPatch, drawFinch, drawPairSlots,
  drawGenCounter, drawFertileBar, BEAK_LO, BEAK_HI, beakMm, PAIRS,
} from './IslandSplitKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const CARD = { x: 14, y: 66, w: 652, h: 236 };
const BENCH = { x: 14, y: 312, w: 652, h: 202 };
/** The wide island inside the card, and the water it stands in. */
const ISLE = { cx: CARD.x + CARD.w / 2, base: 258, w: 364, h: 102, seaTop: 226, seaBot: 278 };
const N_BIRDS = 20;
const COL_A = 's2';
const COL_B = 's7';

/** Each bird's allele, fixed by the seed so the flock is the same every run. */
const FLOCK = (() => {
  const big = [];
  const small = [];
  let s = 12345;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < N_BIRDS; i++) (rnd() < 0.56 ? big : small).push(i);
  return { big, small };
})();
const BIG = FLOCK.big;
const SMALL = FLOCK.small;

export class IslandSplitSceneNoSeparation extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'One island with hard seeds and soft seeds both on it, and one flock of twenty finches with a spread of beaks. ' +
    'Kabir\'s rule switched off: the run widens the range of beaks to the whole 6 to 12 millimetres, every bird ' +
    'keeps breeding with every other bird, and all ten pairings give fertile young, so the flock stays one species. ' +
    'His rule switched on: the birds sort into a big-beaked group and a small-beaked group, stop mixing, and only ' +
    'one pairing in ten gives fertile young, so they are two species.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Kabir\'s rule: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s rule: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run a hundred thousand generations' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._isle = new MixedIsland();
    this._dialled = false;
    this._doneAt = -1;
  }

  enter(stage) {
    // Only the setup frame starts a fresh world. The takeaway frame keeps the
    // run the learner built, so the verdict, the sorted flock and the full
    // 6-12 mm range are still on screen, and the dial stays live.
    if (stage === S_SETUP) {
      this.mode = 'off';
      this._dialled = false;
      this._doneAt = -1;
      this._isle.reset(false);
    }
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'run' && this._isle.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._doneAt = -1;
      this._isle.reset(id === 'on');
    } else if (id === 'run') {
      this._doneAt = -1;
      this._isle.run();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const e = this._isle.step(d);
    if (this._doneAt > 0 && this._doneAt < 1.4) this._doneAt += d;
    if (e === 'done' && this._doneAt < 0) {
      this._doneAt = 0.0001;
      this.celebrate(CARD.x + CARD.w - 150, 196, 26);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._isle.busy; }

  // -- Draw ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const on = this.mode === 'on';
    pill(ctx, c, 'one island, no sea', 16, 30, { bg: c.s5, size: 14, align: 'left' });
    drawGenCounter(ctx, c, W - 14, 20, Math.round(this._isle.gens), { pop: this._isle.busy ? 1 : 0 });
    this._drawIslandCard(ctx, c, t, on);
    this._drawBench(ctx, c, t, on);
    this._drawHint(ctx, c, t);
  }

  _drawIslandCard(ctx, c, t, on) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'island A', CARD.x + 16, CARD.y + 22, { bg: c.s5, size: 15, align: 'left' });
    const nBigNow = Math.max(2, Math.min(N_BIRDS - 2, Math.round(this._isle.shown.p * N_BIRDS)));
    pill(ctx, c, `${nBigNow} big-beaked, ${N_BIRDS - nBigNow} small`, CARD.x + CARD.w - 16, CARD.y + 22, {
      bg: c.labelMuted, size: 14, align: 'right',
    });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('hard seeds and soft seeds on the same island', CARD.x + 16, CARD.y + 46);

    drawSea(ctx, c, CARD.x + 6, CARD.x + CARD.w - 6, ISLE.seaTop, ISLE.seaBot, t, 0);
    const isl = drawIsland(ctx, c, ISLE.cx, ISLE.base, ISLE.w, ISLE.h, { seed: 29, n: 6 });
    drawSeedPatch(ctx, c, ISLE.cx - 152, ISLE.base - 62, 'hard', 1.2);
    drawSeedPatch(ctx, c, ISLE.cx + 152, ISLE.base - 62, 'soft', 1.2);

    // the flock: twenty birds, jumbled along the shore while they mix, packed
    // into a big-beaked group on the right and a small-beaked one on the left
    // once they start choosing. Birds of a kind that has been squeezed out fade
    // out rather than pile up.
    const st = this._isle.shown;
    const nBig = Math.max(2, Math.min(N_BIRDS - 2, Math.round(st.p * N_BIRDS)));
    const nSmall = N_BIRDS - nBig;
    const place = (i, rank, n, side) => {
      const jx = ((i * 37) % 15) - 7;
      const rank2 = (i * 7) % 2;                        // near rank or far rank
      const loose = (i / (N_BIRDS - 1)) * 2 - 1;
      const packed = side * (1 - (n <= 1 ? 0 : (rank / (n - 1)) * 2));
      const f = st.sorted;
      const px = ISLE.cx + (loose * (1 - f) + packed * f) * 138 + jx * (1 - f);
      const py = isl.surface(px - ISLE.cx) + ISLE.h * (rank2 ? 0.24 : 0.5) + ((i * 53) % 7 - 3) * (1 - f * 0.5);
      const mm = beakMm(side > 0 ? 0.55 + 0.45 * st.spread : 0.45 - 0.45 * st.spread) + jx * 0.14;
      drawFinch(ctx, c, px, py - 14, 0.86 - rank2 * 0.14, mm, c[side > 0 ? COL_A : COL_B], t, {
        flip: side < 0, mood: 'calm',
      });
    };
    for (let r = 0; r < nBig; r++) place(BIG[r % BIG.length], r, nBig, 1);
    for (let r = 0; r < nSmall; r++) place(SMALL[r % SMALL.length], r, nSmall, -1);
  }

  _drawBench(ctx, c, t, on) {
    drawCard(ctx, c, BENCH.x, BENCH.y, BENCH.w, BENCH.h);
    if (this.stage === S_SETUP) { this._drawPredict(ctx, c, t); return; }
    const v = this._isle.verdict;
    const st = this._isle.shown;
    pill(ctx, c, 'the run', BENCH.x + 16, BENCH.y + 18, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, on ? 'choosy about mates' : 'mates with anyone', BENCH.x + BENCH.w - 16, BENCH.y + 18, {
      bg: on ? c.warning : c.labelMuted, size: 14, align: 'right',
    });

    // the 6-12 mm ruler, with the population's spread lit on it
    const bx = BENCH.x + 22, bw = 262;
    drawRangeBar(ctx, c, bx, BENCH.y + 46, bw, st.spread);
    const lo = BEAK_LO + (1 - st.spread) * 1.5;
    const hi = BEAK_HI - (1 - st.spread) * 1.5;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${lo.toFixed(1)} to ${hi.toFixed(1)} mm`, bx, BENCH.y + 92);

    drawFertileBar(ctx, c, bx, BENCH.y + 118, bw, 15, this._isle.fertShown);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16);
    ctx.fillText(`${Math.round(this._isle.fertShown)} of ${PAIRS} fertile young`, bx, BENCH.y + 150);

    const pop = popAt(Math.max(0, this._doneAt), 0);
    pill(ctx, c, v.tag, bx + bw / 2, BENCH.y + 180, { bg: c[v.col], size: 18, ...(pop || { scale: 0.6 }) });

    drawPairSlots(ctx, c, BENCH.x + 320, BENCH.y + 44, {
      t, mmA: beakMm(0.55 + 0.45 * st.spread), mmB: beakMm(0.45 - 0.45 * st.spread),
      shown: Math.round(this._isle.fertShown), fert: this._isle.fert,
      inTest: this._isle.busy, colA: COL_A, colB: COL_B, gap: 5,
    });
  }

  _drawPredict(ctx, c, t) {
    const x = BENCH.x + 30, y = BENCH.y + 24;
    drawKabir(ctx, c, x + 46, y + 154, 0.86, 'think', t);
    const p = popAt(this.age, 0.4);
    if (!p) return;
    pill(ctx, c, 'Kabir: pick your own kind', x + 240, y + 34, { bg: c.s5, size: 16, ...p });
    pill(ctx, c, 'predict first: do two species form?', x + 240, y + 82, { bg: c.warning, size: 17, ...p });
    pill(ctx, c, 'the dial opens once you have committed', x + 240, y + 128, { bg: c.labelMuted, size: 14, ...p });
  }

  _drawHint(ctx, c, t) {
    if (this._isle.busy) {
      pill(ctx, c, 'a hundred thousand generations', W / 2, 30, { bg: c.accent, size: 14 });
      return;
    }
    let text = null;
    if (!this._dialled) text = 'turn the dial, then run';
    else if (this._isle.gens === 0) text = 'now run the generations';
    else if (this.stage === S_NAILS) text = 'selection alone makes variety, not species';
    if (!text) return;
    pill(ctx, c, text, W / 2, 30, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}

/** The 6-12 mm ruler, with the population's spread lit on it. */
function drawRangeBar(ctx, c, x, y, w, spread) {
  rr(ctx, x, y + 3, w, 14, 7);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s1, 0.4), 0.4);
  ctx.fill();
  rr(ctx, x, y, w, 14, 7);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.4);
  ctx.fill();
  const x0 = x + w * (0.5 - 0.5 * spread);
  const x1 = x + w * (0.5 + 0.5 * spread);
  if (x1 - x0 > 16) {
    ctx.save();
    rr(ctx, x0, y, x1 - x0, 14, 7);
    ctx.clip();
    ctx.fillStyle = c.s1;
    ctx.fillRect(x0, y, x1 - x0, 14);
    ctx.restore();
  }
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('6 mm', x, y + 24);
  ctx.textAlign = 'right';
  ctx.fillText('12 mm', x + w, y + 24);
}
