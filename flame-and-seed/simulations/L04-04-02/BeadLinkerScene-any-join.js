/**
 * BeadLinkerScene-any-join - blk-l04-04-02-s05 (what-if). Kabir's any-join
 * world: rings stick together at random spots in random orientations, and no
 * water ever leaves. Three lumps come out that are all called sucrose and no
 * two alike, nothing can be cut cleanly, and the tongue reads none of them sweet.
 *
 * Beats (three STEP paragraphs, splitSteps() counts 3):
 *   0 Setup   - controls hidden. The real sucrose on the left, Kabir's rule on
 *               the right, ants walking past a lump they will not touch, and the
 *               question the learner must commit to: a specific sugar?
 *   1 Run     - the dial. OFF: one real condensation, the same sucrose every
 *               time, the tongue says sweet. ON: three random lumps that no
 *               cutter has a shaped pocket for, the tongue says not sweet.
 *   2 Nails   - the result stays, the dial stays live, and three takeaway chips
 *               pop: join at hydroxyls, join by losing water, one sucrose.
 *
 * Canvas: the lumps are made and re-made as the dial turns, and the tongue and
 * the cutter move on them. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawCard, drawWall, drawShelf, mulberry32 } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Linker, drawSugar, drawWater, drawBridge, drawCutter, drawTongue, drawAnt, drawMark,
  drawPair, drawLump,
} from './BeadLinkerKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const WORLD = { a: 'glucose', b: 'fructose' };
// where the one real condensation happens, on the run and nails beats
const SPOT = {
  homeA: { x: 88, y: 216 }, homeB: { x: 172, y: 216 }, bridgeAt: { x: 130, y: 220 },
  catchAt: { x: 58, y: 132 }, floorAt: { x: 58, y: 132 }, fromAt: { x: 58, y: 132 },
};
const COPY = [{ x: 340, y: 216 }, { x: 550, y: 216 }];
const GLYPH_X = 130, GLYPH_Y = 216;
const GLYPH_R = 28, GLYPH_STUB = 0.75, GLYPH_SPREAD = 4;
const SMALL_R = 22, SMALL_STUB = 0.75, SMALL_SPREAD = 4;
// three wrong lumps, fixed by seed so the same three come back every time
const LUMPS = [11, 47, 83].map((seed) => {
  const rnd = mulberry32(seed);
  const keys = ['glucose', 'fructose', 'galactose'];
  return {
    a: keys[Math.floor(rnd() * 3)],
    b: keys[Math.floor(rnd() * 3)],
    rotA: Math.round(rnd() * 24) * 15,
    rotB: Math.round(rnd() * 24) * 15,
    dx: (rnd() - 0.5) * 0.3,
    dy: (rnd() - 0.5) * 18,
  };
});

export class BeadLinkerSceneAnyJoin extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: the one real join is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'A what-if on how sugars are joined. With the real rule, the dial is off: glucose and fructose always make ' +
    'the same sucrose, a water leaves at the link, the cutter takes it apart the same way every time, and the ' +
    'tongue reads it as sweet. With Kabir\'s any-join rule on, the rings stick at random spots in random ' +
    'orientations, so three lumps come out that are all called sucrose and no two are alike; no cutter in the gut ' +
    'has a shaped pocket for any of them, so none can be taken apart and the tongue cannot read them as sweet. ' +
    'Joining only at hydroxyls, in the same place on every ring, is what makes every sucrose the same sucrose.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Any two atoms can join: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Any two atoms can join: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lk = new Linker();
    this.mode = 'off';
    this._dialled = false;
    this._t0 = -1;
    this._tongued = false;
  }

  lensRows() { return []; }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._lk.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._build();
    }
    this.requestUiUpdate?.();
  }

  /** Build the world the dial asks for, with a short run so the lumps arrive. */
  _build() {
    this._t0 = this.age;
    this._tongued = false;
    this._lk.reset(WORLD.a, WORLD.b, { ...SPOT, r: GLYPH_R, spread: GLYPH_SPREAD });
    if (this.mode === 'off') this._lk.join();
    else { this._lk.phase = 'done'; this._lk.joined = false; }
  }

  enter(stage) {
    if (stage === S_SETUP) {
      this._lk.reset(WORLD.a, WORLD.b, { ...SPOT, r: GLYPH_R, spread: GLYPH_SPREAD });
      this._lk.phase = 'done';
      this._t0 = -1;
    } else {
      this._build();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const ev = this._lk.step(d);
    if (ev === 'linked' && this.mode === 'off' && !this._tongued) {
      this._tongued = true;
      this.celebrate(GLYPH_X, 172);
    }
    if (ev) this.requestUiUpdate?.();
  }

  busy() { return this._lk.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 486);
    if (this.stage === S_SETUP) { this._setup(ctx, c, t); return; }
    const wrong = this.mode === 'on';
    pill(ctx, c, wrong ? 'any two atoms can join: ON' : 'any two atoms can join: OFF', 16, 30,
      { bg: wrong ? c.bad : c.good, size: 15, align: 'left' });
    pill(ctx, c, 'the real world: all the same', 664, 30, { bg: c.good, size: 14, align: 'right' });
    this._row(ctx, c, t, wrong);
    if (this.stage === S_RUN) this._runFoot(ctx, c, t, wrong);
    else this._nailFoot(ctx, c, t, wrong);
  }

  /** How far the world has built itself, 0..1. */
  _appear() {
    if (this._t0 < 0) return 1;
    return Math.max(0, Math.min(1, (this.age - this._t0) / 0.9));
  }

  // -- setup ------------------------------------------------------------------------------

  _setup(ctx, c, t) {
    pill(ctx, c, 'Kabir\'s rule', 16, 30, { bg: c.warning, size: 15, align: 'left' });
    drawKabir(ctx, c, 84, 150, 0.72, 'think', t);

    drawCard(ctx, c, 146, 74, 234, 210);
    pill(ctx, c, 'the real world', 263, 96, { bg: c.good, size: 15 });
    drawPair(ctx, c, WORLD.a, WORLD.b, 263, 168, SMALL_R, { t, stubK: SMALL_STUB, spread: SMALL_SPREAD });
    pill(ctx, c, 'every one the same', 263, 258, { bg: c.good, size: 15 });

    drawCard(ctx, c, 412, 74, 234, 210);
    pill(ctx, c, 'any two atoms can join', 529, 96, { bg: c.warning, size: 14 });
    drawLump(ctx, c, LUMPS[0].a, LUMPS[0].b, 529, 168, SMALL_R, LUMPS[0], { t, stubK: SMALL_STUB });
    pill(ctx, c, 'a different lump each time', 529, 258, { bg: c.warning, size: 14 });
    for (const [ax, ay, fl] of [[448, 214, false], [614, 208, true]]) drawAnt(ctx, c, ax, ay, 1.15, t, fl);

    pill(ctx, c, 'a specific sugar: ?', 320, 366, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    drawTongue(ctx, c, 574, 358, 0.92, t, 'sad');
    pill(ctx, c, 'the tongue', 570, 404, { bg: c.meat, size: 15 });
    pill(ctx, c, 'turn the dial to find out', 320, 424, { bg: c.labelMuted, size: 15 });
  }

  // -- run and nails ----------------------------------------------------------------------

  /** The one real pair at the left, then the two results it is compared with. */
  _row(ctx, c, t, wrong) {
    const ap = this._appear();
    ctx.save();
    ctx.globalAlpha *= 0.2 + 0.8 * ap;
    if (wrong) {
      for (const [i, x] of [GLYPH_X, ...COPY.map((q) => q.x)].entries()) {
        drawLump(ctx, c, LUMPS[i].a, LUMPS[i].b, x, GLYPH_Y, GLYPH_R, LUMPS[i], { t, stubK: GLYPH_STUB, face: true, faceScale: 0.9 });
      }
    } else {
      const lk = this._lk, p = lk.plan, po = lk.pose();
      const on = lk.phase === 'idle' || (lk.phase === 'meet' && po.k < 0.72) || lk.phase === 'link' || lk.phase === 'leave' || lk.phase === 'done';
      const mood = 'happy';
      drawSugar(ctx, c, p.aKey, po.ax, po.ay, p.rotA, {
        r: GLYPH_R, stubK: GLYPH_STUB, t, face: true, faceScale: 1, hide: on ? [] : [p.aSub.id], mood,
      });
      drawSugar(ctx, c, p.bKey, po.bx, po.by, p.rotB, {
        r: GLYPH_R, stubK: GLYPH_STUB, t, face: true, faceScale: 1, hide: on ? [] : [p.bSub.id], mood,
      });
      drawBridge(ctx, c, po.brx, po.bry, po.vA, po.vB, po.bk, t, 10);
      for (const q2 of COPY) {
        drawPair(ctx, c, p.aKey, p.bKey, q2.x, q2.y, GLYPH_R, { t, stubK: GLYPH_STUB, spread: GLYPH_SPREAD, face: true, faceScale: 1 });
      }
      if (lk.water === 'flight' || lk.water === 'landed') {
        drawWater(ctx, c, lk.wx, lk.wy, 0.85, t, { mood: 'happy' });
      }
    }
    ctx.restore();
  }

  _runFoot(ctx, c, t, wrong) {
    pill(ctx, c, wrong ? 'three, all called sucrose' : 'one sugar, three times', 340, 88,
      { bg: wrong ? c.warning : c.good, size: 15 });
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 340, 128, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    const q = this._t0 >= 0 ? popAt(this.age - this._t0, 0.25) : popAt(this.age, 0.3);
    if (q) {
      if (wrong) {
        pill(ctx, c, 'no two the same', 340, 330, { bg: c.bad, size: 16, display: true, ...q });
        pill(ctx, c, 'no cutter has a pocket for it', 340, 370, { bg: c.warning, size: 15, ...q });
      } else {
        pill(ctx, c, 'the same sucrose', 340, 330, { bg: c.good, size: 16, display: true, ...q });
        pill(ctx, c, 'a water leaves the link', 340, 370, { bg: c.s1, size: 15, ...q });
      }
    }
    this._judges(ctx, c, t, wrong);
  }

  _nailFoot(ctx, c, t, wrong) {
    const rows = [
      { text: 'join at hydroxyls', col: c.accent, at: 0.2 },
      { text: 'join by losing water', col: c.s1, at: 0.55 },
      { text: wrong ? 'no sucrose at all' : 'the same sucrose every time', col: wrong ? c.bad : c.good, at: 0.9 },
    ];
    rows.forEach((r, i) => {
      const qq = popAt(this.age, r.at);
      if (qq) {
        const b = pill(ctx, c, r.text, 350, 300 + i * 52, { bg: r.col, size: 16, ...qq });
        drawMark(ctx, c, b.x0 - 16, 300 + i * 52, 0.9 * (qq.scale ?? 1), i === 2 && wrong ? 'cross' : 'tick', r.col);
      }
    });
    this._judges(ctx, c, t, wrong);
  }

  /** The tongue reads the row, and the cutter tries to open one of them. */
  _judges(ctx, c, t, wrong) {
    drawTongue(ctx, c, 118, 396, 0.9, t, wrong ? 'sad' : 'happy');
    pill(ctx, c, wrong ? 'not sweet' : 'sweet', 118, 462, { bg: wrong ? c.warning : c.good, size: 15 });
    drawCutter(ctx, c, 560, 394, 1.05, t, !wrong);
    pill(ctx, c, wrong ? 'nothing to cut at' : 'cuts the same way', 560, 462, { bg: wrong ? c.bad : c.good, size: 15 });
  }
}
