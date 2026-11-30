/**
 * BeadLinkerScene-labelled - blk-l04-04-02-s03 (explain). The move, named: two
 * hydroxyls meet, one oxygen stays as the bridge and a water leaves; that is a
 * condensation and the pair is a disaccharide. The three disaccharides, the
 * hydrolysis that undoes the link, the pattern every rung of the ladder uses.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Close  - the two -OH groups, atom by atom: the partner's O stays as the
 *              bridge; the loose ring's whole O-H and the partner's H leave as
 *              the water. Same move as the ester.
 *   1 Name   - the join plays again, named: condensation; a disaccharide.
 *   2 Three  - the three cards: maltose, sucrose, lactose. Tap one to build it.
 *   3 Cut    - a water goes back in at the link and the pair comes apart.
 *              Hydrolysis. Tick for sucrose, cross for lactose in some guts.
 *   4 Pattern- join: lose one water. Split: add one water. Fats, sugars, chains.
 *   5 Ladder - the same move on every rung.
 *
 * Canvas: the mechanism is motion, so it stays canvas; the labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, font, drawCard, drawWall, drawShelf, darken, lighten, leader } from '../shared/StoryKit.js';
import {
  SUGARS, PRODUCTS, Linker, drawSugar, drawWater, drawBridge, drawO, drawH, drawMark, OH_R, JOIN_DUR,
} from './BeadLinkerKit.js';

// every sub id of a sugar, for the close-up's faint rings
const SUGAR_SUBS = Object.fromEntries(Object.entries(SUGARS).map(([k, v]) => [k, v.subs.map((u) => u.id)]));

const S_CLOSE = 0, S_NAME = 1, S_THREE = 2, S_CUT = 3, S_PATTERN = 4, S_LADDER = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_CLOSE, dwellMs: null }],
  [{ idx: S_NAME, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_CUT, dwellMs: null }],
  [{ idx: S_PATTERN, dwellMs: null }],
  [{ idx: S_LADDER, dwellMs: null }],
];

// The panel the mechanism plays in, and the three cards under it.
const SPOT = {
  homeA: { x: 250, y: 156 }, homeB: { x: 430, y: 156 }, bridgeAt: { x: 340, y: 158 },
  catchAt: { x: 596, y: 214 }, floorAt: { x: 596, y: 214 }, fromAt: { x: 596, y: 214 },
};
const CARD = { y: 278, h: 148, w: 200, xs: [30, 240, 450] };
const ROWS = [
  { a: 'glucose', b: 'glucose', key: 'maltose' },
  { a: 'glucose', b: 'fructose', key: 'sucrose' },
  { a: 'galactose', b: 'glucose', key: 'lactose' },
];
// What each beat opens with, and whether it plays itself.
const STAGE = [
  { a: 'glucose', b: 'glucose', joined: false, play: 'join' },
  { a: 'glucose', b: 'glucose', joined: false, play: 'join' },
  { a: 'glucose', b: 'fructose', joined: true, play: null },
  { a: 'glucose', b: 'fructose', joined: true, play: 'split' },
  { a: 'glucose', b: 'fructose', joined: true, play: null },
  { a: 'glucose', b: 'fructose', joined: true, play: null },
];
const RUNGS = [
  { label: 'fats', w: 170 },
  { label: 'sugars', w: 230, here: true },
  { label: 'chains', w: 290 },
  { label: 'more to come', w: 350 },
];

export class BeadLinkerSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: the replayed run is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'The join, named. Two hydroxyl groups meet: the loose hydroxyl gives up its whole O-H, the other hydroxyl ' +
    'gives up only its H and keeps its oxygen as a bridge between the two rings, and the two pieces leave as a ' +
    'water. Joining by ' +
    'losing a water is a condensation, and it is the name for the join as written on paper: a cell makes the same ' +
    'link by a different road, with a carrier leaving instead of a water, as you will see later. Two sugar rings ' +
    'joined this way are a disaccharide: glucose with glucose is maltose, glucose with fructose is sucrose, ' +
    'glucose with galactose is lactose. Adding one water back at the link splits the pair again, which is ' +
    'hydrolysis. The same move joins and splits every molecule on the ladder.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Play it again' }];

  constructor(container, config) {
    super(container, config);
    this._lk = new Linker();
    this._sel = 1;
    this._madeAt = -1;
    this._canCatch = false;
  }

  lensRows() { return []; }

  isControlHidden() { return false; }
  isControlDisabled() { return this._lk.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this._play();
    this.requestUiUpdate?.();
  }

  /** The join the beat plays, or the hydrolysis, or nothing. */
  _play() {
    const st = STAGE[this.stage] ?? STAGE[0];
    const r = ROWS[this._sel];
    const a = st.play === 'join' && this.stage === S_THREE ? r.a : st.a;
    const b = st.play === 'join' && this.stage === S_THREE ? r.b : st.b;
    this._madeAt = -1;
    if (st.play === 'split') {
      this._lk.reset(a, b, { ...SPOT, joined: true, fromAt: SPOT.floorAt, catchAt: SPOT.floorAt });
      this._lk.split();
    } else {
      this._lk.reset(a, b, SPOT);
      this._lk.join();
    }
  }

  enter(stage) {
    const st = STAGE[stage] ?? STAGE[0];
    this._madeAt = -1;
    if (stage === S_THREE) {
      this._lk.reset(ROWS[this._sel].a, ROWS[this._sel].b, { ...SPOT, joined: true, fromAt: SPOT.floorAt, catchAt: SPOT.floorAt });
    } else {
      this._lk.reset(st.a, st.b, { ...SPOT, joined: st.joined, fromAt: SPOT.floorAt, catchAt: SPOT.floorAt });
      if (st.play === 'join') this._lk.join();
      if (st.play === 'split') this._lk.split();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_THREE) return;
    for (let i = 0; i < CARD.xs.length; i++) {
      if (p.x >= CARD.xs[i] && p.x <= CARD.xs[i] + CARD.w && p.y >= CARD.y && p.y <= CARD.y + CARD.h) {
        this._sel = i;
        this._lk.reset(ROWS[i].a, ROWS[i].b, { ...SPOT, joined: true, fromAt: SPOT.floorAt, catchAt: SPOT.floorAt });
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  update(d) {
    const ev = this._lk.step(d);
    if (ev === 'linked' || ev === 'cut') this._madeAt = this.age;
    if (ev) this.requestUiUpdate?.();
  }

  busy() { return this._lk.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 486);
    drawCard(ctx, c, 30, 58, 620, 200);
    const title = ['the join', 'the join', 'the join', 'the cut', 'the move', 'the move'][this.stage] ?? 'the join';
    pill(ctx, c, title, 52, 82, { bg: c.s4, size: 15, align: 'left' });
    const lk = this._lk;
    const po = lk.pose();
    if (this.stage === S_CLOSE) this._closeUp(ctx, c, po, lk, t);
    else {
      const on = this._groups(po.k);
      const mood = lk.joined ? 'happy' : 'neutral';
      drawSugar(ctx, c, lk.plan.aKey, po.ax, po.ay, lk.plan.rotA, {
        hide: on ? [] : [lk.plan.aSub.id], t, face: true, faceScale: 1.2,
        react: on && lk.phase === 'idle' ? lk.plan.aSub.id : null, mood,
      });
      drawSugar(ctx, c, lk.plan.bKey, po.bx, po.by, lk.plan.rotB, {
        hide: on ? [] : [lk.plan.bSub.id], t, face: true, faceScale: 1.2,
        react: on && lk.phase === 'idle' ? lk.plan.bSub.id : null, mood,
      });
      if (lk.phase === 'link' || (lk.phase === 'meet' && po.k >= 0.72)) {
        const u = lk.phase === 'link' ? lk.t / JOIN_DUR.link : (po.k - 0.72) / 0.28;
        const mx = (po.rx + po.sx) / 2, my = (po.ry + po.sy) / 2;
        drawO(ctx, c, mx + (po.brx - mx) * u, my + (po.bry - my) * u, OH_R, 'OH', 1 - u);
      }
      drawBridge(ctx, c, po.brx, po.bry, po.vA, po.vB, po.bk, t);
      if (lk.water === 'flight' || lk.water === 'landed') {
        drawWater(ctx, c, lk.wx, lk.wy, 0.66, t, { mood: 'happy' });
      }
    }

    if (this.stage === S_CLOSE) this._footClose(ctx, c, t);
    if (this.stage === S_NAME) this._footName(ctx, c, t);
    if (this.stage === S_THREE) this._footThree(ctx, c, t);
    if (this.stage === S_CUT) this._footCut(ctx, c, t);
    if (this.stage === S_PATTERN) this._footPattern(ctx, c, t);
    if (this.stage === S_LADDER) this._footLadder(ctx, c, t);
  }

  /** True while both reacting -OH groups are still on their rings. */
  _groups(k) {
    const lk = this._lk;
    if (lk.dir === 'join') return lk.phase === 'idle' || (lk.phase === 'meet' && k < 0.72);
    // The two -OH plates only come back once the rings have actually pulled
    // apart. While the rings are still on the bridge (k is pinned at 1 through
    // 'in' and 'cut') they land about nine pixels apart and overprint into an
    // unreadable glyph, right on the bond the slide is asking about.
    return (lk.phase === 'apart' && k < 0.72) || lk.phase === 'done';
  }

  /** Beat 0: the two groups, atom by atom, close up. */
  _closeUp(ctx, c, po, lk, t) {
    const u = lk.phase === 'link' ? Math.min(1, lk.t / JOIN_DUR.link)
      : (lk.phase === 'leave' || lk.phase === 'done') ? 1 : 0;
    const k = 1 - u;
    const g = (a, b, v) => a + (b - a) * v;
    // the two rings, faint, for context: only the reacting group is in close up
    for (const [key, cx2, cy2] of [[lk.plan.aKey, po.ax, po.ay], [lk.plan.bKey, po.bx, po.by]]) {
      drawSugar(ctx, c, key, cx2, cy2, key === lk.plan.aKey ? lk.plan.rotA : lk.plan.rotB, {
        hide: SUGAR_SUBS[key], alpha: 0.3,
      });
    }
    for (const v of [po.vA, po.vB]) {
      rr(ctx, v.x - 15, v.y - 13, 30, 30, 9);
      ctx.fillStyle = darken(c.stroke, 0.3); ctx.fill();
      rr(ctx, v.x - 15, v.y - 16, 30, 30, 9);
      ctx.fillStyle = c.stroke; ctx.fill();
      ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(v.x + (v === po.vA ? 20 : -20), v.y);
      ctx.lineWidth = 3; ctx.strokeStyle = c.stroke; ctx.stroke();
    }
    if (k > 0.02) {
      const wx = po.brx, wy = po.bry - 30;
      // the anomeric ring (the donor) gives up its whole O-H; the partner keeps
      // its oxygen as the bridge and gives up only its H
      const aGoes = lk.plan.aDonor;
      const go = aGoes ? { x: po.rx, y: po.ry } : { x: po.sx, y: po.sy };
      const keep = aGoes ? { x: po.sx, y: po.sy, dy: 26 } : { x: po.rx, y: po.ry, dy: -26 };
      if (u < 0.02) drawO(ctx, c, keep.x, keep.y, OH_R, 'O');      // this oxygen stays
      if (u < 0.72) drawO(ctx, c, g(go.x, wx, u), g(go.y, wy, u), OH_R, 'OH', k);
      drawH(ctx, c, g(keep.x, wx, u), g(keep.y + keep.dy, wy, u), OH_R, k);
    }
    if (u > 0.02) {
      for (const v of [po.vA, po.vB]) {
        ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(po.brx, po.bry);
        ctx.lineWidth = 4; ctx.strokeStyle = darken(c.s6, 0.3); ctx.stroke();
      }
      drawO(ctx, c, po.brx, po.bry, OH_R + 1, 'O');
    }
    if (lk.phase === 'leave' || lk.phase === 'done') {
      drawWater(ctx, c, lk.wx, lk.wy, 0.78, t, { mood: 'happy' });
      if (lk.phase === 'done' && lk.water === 'landed') pill(ctx, c, 'H2O', lk.wx, lk.wy - 40, { bg: c.s1, size: 15 });
    }
  }

  _footClose(ctx, c, t) {
    const po = this._lk.pose();
    const q = this._madeAt >= 0 ? popAt(this.age - this._madeAt, 0.15) : null;
    if (q) {
      const a = pill(ctx, c, 'one O left over', 236, 320, { bg: c.warning, size: 15, ...q });
      leader(ctx, a.x0 + a.w * 0.5, 320 - a.h / 2, po.brx - 14, po.bry + 12, c.warning, 0.9);
      const b = pill(ctx, c, 'the rest: H2O', 462, 320, { bg: c.s1, size: 15, ...q });
      leader(ctx, b.x0 + b.w * 0.5, 320 - b.h / 2, this._lk.wx + 20, this._lk.wy - 8, c.s1, 0.9);
    }
    pill(ctx, c, 'same as a fat', 340, 380, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'this is the move', 340, 428, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _footName(ctx, c, t) {
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, 'condensation', 340, 306, { bg: c.warning, size: 18, display: true, ...q });
    if (q) pill(ctx, c, 'a disaccharide', 340, 350, { bg: c.s5, size: 15, ...q });
    if (q) pill(ctx, c, 'lose one water', 340, 392, { bg: c.s1, size: 15, ...q });
    pill(ctx, c, 'two sugars, joined', 340, 434, { bg: c.labelMuted, size: 15 });
  }

  _footThree(ctx, c, t) {
    for (let i = 0; i < ROWS.length; i++) {
      const r = ROWS[i], p = PRODUCTS[r.key], x = CARD.xs[i], y = CARD.y;
      const on = i === this._sel;
      drawCard(ctx, c, x, y, CARD.w, CARD.h);
      rr(ctx, x + 6, y + 6, CARD.w - 12, 30, 9);
      ctx.fillStyle = on ? c.accent : c[p.col]; ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.alt, x + CARD.w / 2, y + 22);
      const pair = `${p.pair[0]} + ${p.pair[1]}`;
      pill(ctx, c, pair, x + CARD.w / 2, y + 62, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, p.name, x + CARD.w / 2, y + 108, { bg: c[p.col], size: 17, display: true });
      if (on) drawMark(ctx, c, x + CARD.w - 26, y + 108, 0.85, 'tick', c.good);
    }
    pill(ctx, c, 'tap a card to build it', 340, 452, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _footCut(ctx, c, t) {
    const q = popAt(this.age, 0.5);
    if (q) {
      const a = pill(ctx, c, 'sucrose \u2192 glucose + fructose', 350, 300, { bg: c.good, size: 15, ...q });
      drawMark(ctx, c, a.x0 - 15, 300, 0.85 * (q.scale ?? 1), 'tick', c.good);
    }
    if (q) {
      const b = pill(ctx, c, 'lactose: not cut', 350, 344, { bg: c.warning, size: 15, ...q });
      drawMark(ctx, c, b.x0 - 15, 344, 0.85 * (q.scale ?? 1), 'cross', c.warning);
    }
    pill(ctx, c, 'hydrolysis', 340, 396, { bg: c.accent, size: 17, display: true });
    pill(ctx, c, 'one water, put back in', 340, 440, { bg: c.s1, size: 15 });
  }

  _footPattern(ctx, c, t) {
    const q = popAt(this.age, 0.3);
    if (q) {
      pill(ctx, c, 'join: lose one water', 340, 300, { bg: c.s1, size: 15, ...q });
      pill(ctx, c, 'split: add one water', 340, 340, { bg: c.s2, size: 15, ...q });
    }
    const tags = ['fats', 'sugars', 'chains'];
    for (let i = 0; i < 3; i++) {
      const x = CARD.xs[i], y = 368;
      drawCard(ctx, c, x, y, CARD.w, 72);
      pill(ctx, c, tags[i], x + CARD.w / 2 - 12, y + 36, { bg: c.s4, size: 15 });
      drawMark(ctx, c, x + CARD.w - 32, y + 36, 0.85, 'tick', c.good);
    }
    pill(ctx, c, 'every long molecule to come', 340, 458, { bg: c.labelMuted, size: 15, scale: 1 + 0.03 * Math.sin(t * 3) });
  }

  _footLadder(ctx, c, t) {
    for (let i = 0; i < RUNGS.length; i++) {
      const r = RUNGS[i], y = 296 + i * 42;
      rr(ctx, 60, y + 4, r.w, 14, 7);
      ctx.fillStyle = darken(c.wood, 0.4); ctx.fill();
      rr(ctx, 60, y, r.w, 14, 7);
      ctx.fillStyle = r.here ? c.accent : darken(c.wood, 0.05); ctx.fill();
      rr(ctx, 68, y + 2.5, r.w - 16, 3, 2);
      ctx.fillStyle = lighten(c.wood, 0.3); ctx.fill();
      pill(ctx, c, r.label, 60 + r.w + 20, y + 7, { bg: r.here ? c.accent : c.labelMuted, size: 15, align: 'left' });
    }
    pill(ctx, c, 'same move, every rung', 340, 464, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
  }
}
