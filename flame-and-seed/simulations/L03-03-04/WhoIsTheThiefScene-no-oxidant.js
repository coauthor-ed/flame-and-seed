/**
 * WhoIsTheThiefSceneNoOxidant - blk-l03-03-04-s05 (what-if). Kabir seals the diya
 * in nitrogen and it goes out; he seals a seed in nitrogen and it stops. Turn the
 * dial to take every oxidant out of the jar, and see the wick char from the
 * match's heat with nowhere for its electrons to go.
 *
 * Beats (splitSteps() counts 3, STEP ids setup / run / nails):
 *   0 setup - both jars sealed in nitrogen and nothing struck: the result chips
 *             read "waiting" and the prediction chip asks whether the oil burns.
 *             Controls hidden.
 *   1 run   - the dial appears; strike the match and watch the same fire either
 *             burn or char, with the electron strip showing where they go.
 *   2 nails - the dial stays live; takeaway chips: a giver needs a taker, and both
 *             the flame and the seed need the same one.
 *
 * Canvas: a flame catching, a wick blackening, a seed germinating and drifting
 * gas in two sealed jars. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { mix, darken, rr, pill, popAt, drawWall, drawShelf, drawStink, drawFlame } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { SealedPair, drawSealedJar, drawElectronStrip, drawDiya, drawSeed } from './ThiefKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const JAR = { w: 160, h: 196, cy: 198, a: 200, b: 480 };
const TAGS_Y = 328;
const SHELF_Y = 306;
const RES_Y = 358;
const STRIP = { x: 40, y: 392, w: 600, h: 46 };

export class WhoIsTheThiefSceneNoOxidant extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two sealed jars, one holding a diya and one holding a moong seed. With oxidants in the jar the diya burns and ' +
    'the seed germinates. Take every oxidant out and strike the match: the wick chars from the match heat and goes ' +
    'out, and the seed stops. The fuel is a giver with no taker, and the electrons have nowhere to go.';

  static CONTROLS = [
    { type: 'button', id: 'on', label: 'Oxidants in the jar: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'off', label: 'Oxidants in the jar: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'strike', label: 'Strike the match' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._pair = new SealedPair();
    this._seen = { air: false, n2: false };
    this._foundAt = -9;
    this._dialled = false;
  }

  enter(stage) {
    this._pair.reset('n2');
    this._dialled = stage !== S_SETUP;
    this._foundAt = -9;
    // the nails beat shows a finished run, as the slide does. The setup beat does
    // not: nothing has been struck yet, so the result chips read "waiting" and the
    // learner is asked to predict before the match is lit.
    if (stage === S_NAILS) this._pair.finish();
  }

  // -- Controls --------------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'strike' && this._pair.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this.mode = id;
      this._dialled = true;
      this._pair.setWorld(id === 'on' ? 'air' : 'n2');
    } else if (id === 'strike') {
      this._pair.strike();
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------------

  update(d) {
    if (this._pair.step(d) === 'end') {
      this._seen[this._pair.world] = true;
      if (this._seen.air && this._seen.n2 && this._foundAt < 0) {
        this._foundAt = this.clock;
        this.celebrate(340, 300);
        this.requestUiUpdate?.();
      }
    }
  }

  busy() { return this._pair.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const p = this._pair;
    pill(ctx, c, p.air ? 'air (with thieves)' : 'pure nitrogen (no thieves)', 14, 24, {
      bg: p.air ? c.s1 : c.s5, size: 15, align: 'left',
    });
    pill(ctx, c, p.air ? 'a thief: oxygen' : 'no taker', 666, 24, {
      bg: p.air ? c.good : c.bad, size: 15, align: 'right',
    });
    drawShelf(ctx, c, 4, 676, SHELF_Y);

    drawKabir(ctx, c, 58, 292, 0.42, this._dialled ? 'think' : 'oops', t);
    this._jar(ctx, c, t, 'diya');
    this._jar(ctx, c, t, 'seed');

    pill(ctx, c, 'the diya', JAR.a, TAGS_Y, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'a moong seed', JAR.b, TAGS_Y, { bg: c.labelMuted, size: 15 });
    this._results(ctx, c, t);
    this._strip(ctx, c, t);
    if (this.stage === S_SETUP) this._setup(ctx, c, t);
    else this._run(ctx, c, t);
  }

  // -- The two sealed jars ------------------------------------------------------------------

  _jar(ctx, c, t, which) {
    const p = this._pair;
    const cx = which === 'diya' ? JAR.a : JAR.b;
    drawSealedJar(ctx, c, cx, JAR.cy, JAR.w, JAR.h, p.air, t, {
      inside: (jx, jy) => {
        if (which === 'diya') {
          drawDiya(ctx, c, jx, jy + 44, t, { scale: 0.62 });
          this._wick(ctx, c, jx, jy + 44, t);
          this._match(ctx, c, jx, jy + 44, t);
        } else {
          ctx.beginPath();
          ctx.ellipse(jx, jy + 56, 34, 9, 0, 0, Math.PI * 2);
          ctx.fillStyle = darken(c.glass, 0.3);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(jx, jy + 52, 34, 9, 0, 0, Math.PI * 2);
          ctx.fillStyle = mix(c.labelMuted, c.glass, 0.5);
          ctx.fill();
          const g = p.growth;
          drawSeed(ctx, c, jx - 4, jy + 42, 1.5, t, {
            swell: 1, root: g * 0.8, shoot: g, ang: 0.25,
          });
        }
      },
    });
    if (which === 'diya' && p.lit) drawFlame(ctx, c, cx, JAR.cy + 12, 0.95, t);
    if (which === 'diya' && p.charred) drawStink(ctx, cx, JAR.cy + 6, t, c.labelMuted, 0.85);
  }

  /** The wick: pale when it will catch, black once nothing can take from it. */
  _wick(ctx, c, x, y, t) {
    const ch = this._pair.char;
    const col = mix(mix(c.broth, c.waste, 0.4), c.bgDeep, ch);
    rr(ctx, x - 4, y - 30, 8, 26, 3);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, x - 4, y - 32, 8, 26, 3);
    ctx.fillStyle = col;
    ctx.fill();
    void t;
  }

  /** A match, head toward the wick, alight for a moment. */
  _match(ctx, c, x, y, t) {
    const p = this._pair;
    const hx = x - 52, hy = y - 44;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(0.5);
    rr(ctx, -4, 0, 8, 34, 4);
    ctx.fillStyle = darken(c.wood, 0.3);
    ctx.fill();
    rr(ctx, -4, -2, 8, 34, 4);
    ctx.fillStyle = mix(c.wood, c.broth, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -3, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s6, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -5, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = c.s6;
    ctx.fill();
    ctx.restore();
    if (p.matchLit) drawFlame(ctx, c, hx - 4, hy - 14, 0.34, t);
  }

  _results(ctx, c) {
    const p = this._pair;
    const res = p.result;
    const a = p.air ? (p.lit ? 'flame: burns' : 'flame: waiting') : (res ? 'flame: out' : 'flame: waiting');
    const b = p.air ? (p.growth > 0.2 ? 'seed: grows' : 'seed: waiting') : (res ? 'seed: stops' : 'seed: waiting');
    pill(ctx, c, a, JAR.a, RES_Y, { bg: p.air && p.lit ? c.good : res ? c.bad : c.labelMuted, size: 15 });
    pill(ctx, c, b, JAR.b, RES_Y, { bg: p.air && p.growth > 0.2 ? c.good : res ? c.bad : c.labelMuted, size: 15 });
  }

  _strip(ctx, c, t) {
    const p = this._pair;
    pill(ctx, c, 'electrons', 338, 378, { bg: c.s5, size: 14 });
    drawElectronStrip(ctx, c, STRIP.x, STRIP.y, STRIP.w, STRIP.h, p.air, t);
    pill(ctx, c, 'the fuel', 104, 415, { bg: c.flame, size: 14 });
    if (p.air) pill(ctx, c, 'a thief', 576, 415, { bg: c.s1, size: 14 });
    else pill(ctx, c, 'no taker', 566, 415, { bg: c.bad, size: 14 });
  }

  // -- Beat furniture -----------------------------------------------------------------------

  _setup(ctx, c, t) {
    pill(ctx, c, 'they both need a thief', 338, 62, { bg: c.s5, size: 15 });
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'predict: does the oil burn?', 338, 478, { bg: c.warning, size: 15, ...q });
    void t;
  }

  _run(ctx, c, t) {
    const p = this._pair;
    if (this.stage === S_NAILS) {
      // chained by measured width, so a long line never collides
      let x = 22;
      const say = (txt, bg, at) => {
        const q = popAt(this.age, at);
        if (!q) return;
        x += pill(ctx, c, txt, x, 480, { bg, size: 15, align: 'left', ...q }).w + 10;
      };
      say('a giver needs a taker', c.warning, 0.3);
      say('the same thief, both times', c.s1, 1.0);
      say('usually oxygen', c.accent, 1.7);
      if (this._foundAt > 0) {
        const q = popAt(this.clock - this._foundAt, 0);
        pill(ctx, c, 'both worlds tried', 338, 442, { bg: c.good, size: 15, ...(q ?? {}) });
      }
      return;
    }
    let msg = 'turn the dial, then strike the match';
    let bg = c.accent;
    if (this._dialled && !p.busy && !p.finished) msg = 'strike the match';
    if (p.busy) { msg = p.air ? 'the wick catches' : 'the wick chars'; bg = p.air ? c.flame : c.warning; }
    if (p.finished) { msg = p.air ? 'a giver met a thief' : 'a giver, and no taker'; bg = p.air ? c.good : c.bad; }
    pill(ctx, c, msg, 338, 478, { bg, size: 15, scale: p.busy ? 1 : 1 + 0.04 * Math.sin(t * 5) });
  }
}
