/**
 * EnzymeGalleryScene-labelled - blk-l05-04-04-s03 (explain). The same three
 * enzymes, now named, each one replayed one beat at a time: amylase cuts the
 * alpha link in starch, pepsin is born with a tail over its pocket until acid
 * cuts it, hexokinase moves ATP's end phosphate onto glucose and tags it.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 amylase     - the name pops in; starch goes in, the alpha link, it is cut.
 *   1 pepsin      - the tail is folded over the pocket; acid drops fall, the
 *                   tail is cut away, the pocket opens, protein is cut.
 *   2 hexokinase  - glucose first, ATP alongside, the fold shuts, the end
 *                   phosphate flies across and the glucose leaves tagged.
 *   3 all three   - a roll call, then the three names together.
 *
 * Canvas: pockets closing, a bead chain breaking, a tail flying off and a
 * phosphate crossing between two molecules all move; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, font, outBack } from '../shared/StoryKit.js';
import {
  Replay, SCRIPTS, ROLL_CALL, drawEnzyme, drawPlinth, drawSubstrate, drawPairing, drawAcid,
  drawBodyMap, ENZ, enzCol,
} from './EnzymeGalleryKit.js';

const S_AMY = 0, S_PEP = 1, S_HEX = 2, S_ALL = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_AMY, dwellMs: null }],
  [{ idx: S_PEP, dwellMs: null }],
  [{ idx: S_HEX, dwellMs: null }],
  [{ idx: S_ALL, dwellMs: null }],
];
const BEAT_ENZ = { [S_AMY]: 1, [S_PEP]: 2, [S_HEX]: 3 };

const GY = 58, GH = 138, GX = [30, 250, 470], GW = 180;
const ACT = { x: 18, y: 208, w: 644, h: 250 };
const EZ = { x: 150, y: 330, s: 0.95 };
const IN = { x: 232, y: 312 }, HOME = { x: 470, y: 306 };
const FACTS = {
  1: { chips: ['starch', 'pH 7'], home: 'mouth', name: 'amylase' },
  2: { chips: ['protein', 'pH 2'], home: 'stomach', name: 'pepsin' },
  3: { chips: ['glucose', 'ATP', 'pH 7'], home: 'cell', name: 'hexokinase' },
};
const CALLOUT = { cut: 'the alpha link', tail: 'acid cuts the tail', move: 'the end phosphate' };
const MOOD = {
  1: { slide: 'happy', close: 'strain', cut: 'happy', out: 'happy', idle: 'idle' },
  2: { block: 'sleep', acid: 'shock', tail: 'shock', slide: 'happy', close: 'strain', cut: 'happy', out: 'happy', idle: 'sleep' },
  3: { slide: 'happy', atp: 'happy', close: 'strain', move: 'strain', out: 'happy', idle: 'idle' },
};
const ease = (v) => outBack(Math.max(0, Math.min(1, v)));

export class EnzymeGallerySceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The three enzymes, named. Amylase cuts starch at its alpha links, works best near pH 7, and sits in saliva and ' +
    'in the gut: the pocket fits the alpha link, which is why rice feeds you and paper does not. Pepsin cuts ' +
    'protein, works best near pH 2 and does nothing at pH 7; it is born with a tail of beads folded over its ' +
    'pocket, and acid cuts the tail away so the pocket opens. Hexokinase takes glucose and ATP together and moves ' +
    'the end phosphate onto the glucose, tagging it; every cell has it, and it works best near pH 7.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Show it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rep = new Replay(SCRIPTS[1]);
    this._active = 1;
    this._since = 0;
    this._won = false;
  }

  // -- beats ----------------------------------------------------------------------------

  enter(stage) {
    this._won = false;
    this._since = 0;
    if (stage === S_ALL) {
      this._active = 1;
      this._rep.start(ROLL_CALL);
    } else {
      this._active = BEAT_ENZ[stage];
      this._rep.start(SCRIPTS[this._active]);
    }
  }

  isControlHidden() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this.animateFor();
    if (id === 'again') this._rep.start(this.stage === S_ALL ? ROLL_CALL : SCRIPTS[this._active]);
    this.requestUiUpdate?.();
  }

  // -- the loop -------------------------------------------------------------------------

  update(d) {
    const ev = this._rep.advance(d);
    if (ev === 'end') {
      this._since = 99;                       // every pop-in is finished; hold still
      if (this.stage === S_ALL && !this._won) { this._won = true; this.celebrate(340, 300, 34); }
      return;
    }
    if (ev) {
      this._since = 0;
      if (this.stage === S_ALL && ev !== 'one') this._active = { two: 2, three: 3 }[ev] ?? this._active;
    } else if (this._rep.on) this._since += d;
  }

  busy() { return this._rep.on; }

  /** The visual state implied by the replay so far. */
  _anim() {
    const r = this._rep;
    const a = { travel: 0, close: 0, cut: 0, out: 0, tail: ENZ[this._active - 1].tail ? 0 : 1, atp: 0, tag: 0, acid: 0 };
    if (r.i < 0) return a;
    const past = r.script.slice(0, r.i).map((s) => s[0]);
    const n = r.name ?? 'idle';
    const u = r.u;
    if (past.includes('slide') || n === 'slide') a.travel = n === 'slide' ? ease(u) : 1;
    if (n === 'block') a.travel = 0.46 * ease(u);
    if (n === 'close') a.close = ease(u);
    else if (past.includes('close')) a.close = past.includes('out') ? Math.max(0, 1 - u) : 1;
    if (n === 'cut') a.cut = u;
    else if (past.includes('cut')) a.cut = 1;
    if (n === 'out') a.out = u;
    else if (past.includes('out')) a.out = 1;
    if (n === 'acid') a.acid = Math.min(1, u * 1.4);
    if (n === 'tail') a.tail = 1 - u;
    else if (past.includes('tail')) a.tail = 0;
    if (n === 'atp') a.atp = ease(u);
    else if (past.includes('atp')) a.atp = 1;
    if (n === 'move') a.tag = u;
    else if (past.includes('move')) a.tag = 1;
    return a;
  }

  // -- drawing -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, 'the gallery', 16, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    this._drawRail(ctx, c, t);
    this._drawStage(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  _named(n) { return this.stage === S_ALL || (BEAT_ENZ[this.stage] ?? 0) >= n; }

  _drawRail(ctx, c, t) {
    for (let i = 0; i < 3; i++) {
      const n = i + 1;
      const e = ENZ[i];
      const x = GX[i];
      const on = this.stage === S_ALL ? this._active === n : n === this._active;
      drawCard(ctx, c, x, GY, GW, GH, on ? 1 : 0.72);
      pill(ctx, c, `enzyme ${n}`, x + 24, 76, { bg: c.labelMuted, size: 14 });
      drawEnzyme(ctx, c, x + 90, 120, 0.44, {
        col: enzCol(c, e), t, close: 0, tailFly: e.tail && !on ? 0 : 1,
        mood: on && n === this._active ? (MOOD[n][this._rep.name] ?? 'idle') : 'idle',
      });
      drawPlinth(ctx, c, x + 90, 150, 76);
      if (this._named(n)) {
        const q = on ? popAt(this._since, 0.35) : { scale: 1, alpha: 0.85 };
        if (q) pill(ctx, c, FACTS[n].name, x + 90, 176, { bg: enzCol(c, e), size: 15, ...q });
      } else {
        pill(ctx, c, 'a name, later', x + 90, 176, { bg: c.labelMuted, size: 14 });
      }
    }
  }

  _drawStage(ctx, c, t) {
    const n = this.stage === S_ALL ? this._active : this._active;
    const e = ENZ[n - 1];
    const col = enzCol(c, e);
    const a = this.stage === S_ALL ? { travel: 1, close: 0, cut: 0, out: 0, tail: e.tail ? 0 : 1, atp: 1, tag: 1, acid: 0 } : this._anim();
    drawCard(ctx, c, ACT.x, ACT.y, ACT.w, ACT.h);
    pill(ctx, c, this.stage === S_ALL ? 'all three' : `enzyme ${n}`, 30, 226, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this.stage !== S_ALL) {
      if (a.acid > 0) drawAcid(ctx, c, 300, ACT.y + 90, a.acid);
      const hx = e.pair ? 400 : 448;
      const sx = hx + (IN.x - hx) * a.travel;
      const sy = HOME.y + (IN.y - HOME.y) * a.travel;
      const away = a.cut > 0.02 || a.out > 0 ? Math.max(a.cut * 0.5, a.out) : 0;
      ctx.save();
      ctx.globalAlpha *= Math.max(0, 1 - away * 0.6);
      if (e.pair) {
        drawPairing(ctx, c, sx + away * 40, sy - away * 16, sx + 78 + away * 40, sy + 12 - away * 16, a.atp > 0.4 ? a.tag : 0);
      } else {
        drawSubstrate(ctx, c, e.sub, sx + away * 40, sy - away * 16, 1.2, { cut: a.cut });
      }
      ctx.restore();
      drawEnzyme(ctx, c, EZ.x, EZ.y, EZ.s, {
        col, t, close: a.close, tailFly: e.tail ? a.tail : 1, mood: MOOD[n][this._rep.name] ?? 'idle',
      });
      drawBodyMap(ctx, c, { lit: FACTS[n].home, t, ox: 262, oy: 190, k: 0.6 });
      pill(ctx, c, 'its home', 588, 230, { bg: c.labelMuted, size: 14 });
      this._drawFacts(ctx, c, n, col, a);
    } else {
      // the roll call: a summary row, then all three, one lit at a time
      const words = ['cuts starch', 'cuts protein', 'tags sugar'];
      ctx.font = font(c, 800, 15);
      let total = -16;
      for (const s2 of words) total += ctx.measureText(s2).width + 24;
      let hx0 = 340 - total / 2;
      words.forEach((s2, i) => {
        hx0 += pill(ctx, c, s2, hx0, 250, { bg: enzCol(c, ENZ[i]), size: 15, align: 'left' }).w + 8;
      });
      for (let i = 0; i < 3; i++) {
        const k = i + 1;
        const ee = ENZ[i];
        const lit = k === this._active;
        ctx.save();
        ctx.globalAlpha *= lit ? 1 : 0.5;
        drawEnzyme(ctx, c, 150 + i * 200, 336, 0.62, {
          col: enzCol(c, ee), t, close: 0, tailFly: ee.tail ? 0 : 1, mood: lit ? 'happy' : 'idle',
        });
        ctx.restore();
        drawPlinth(ctx, c, 150 + i * 200, 368, 88);
        pill(ctx, c, FACTS[k].name, 150 + i * 200, 400, {
          bg: enzCol(c, ee), size: 15, alpha: lit ? 1 : 0.6,
        });
      }
    }
  }

  _drawFacts(ctx, c, n, col, a) {
    const facts = FACTS[n];
    const rows = [facts.chips.slice()];
    const extra = [];
    if (a.cut > 0.5) extra.push(CALLOUT.cut);
    if (facts.home === 'stomach' && a.tail > 0.5) extra.push(CALLOUT.tail);
    if (a.tag > 0.9) extra.push(CALLOUT.move);
    if (extra.length) rows.push(extra);
    rows.forEach((row, ri) => {
      ctx.font = font(c, 800, 15);
      let total = -8;
      for (const s of row) total += ctx.measureText(s).width + 24;
      let x = ACT.x + ACT.w / 2 - total / 2;
      for (const s of row) {
        const q = ri > 0 ? popAt(this._since, 0.2) : null;
        const r = pill(ctx, c, s, x, 414 + ri * 28, {
          bg: ri > 0 ? c.warning : col, size: 15, align: 'left', ...(q ?? {}),
        });
        x += r.w + 8;
      }
    });
  }

  _drawFoot(ctx, c, t) {
    if (this.stage === S_ALL) {
      const words = ['amylase \u00b7 starch', 'pepsin \u00b7 protein', 'hexokinase \u00b7 sugar'];
      ctx.font = font(c, 800, 15);
      let total = -16;
      for (const s of words) total += ctx.measureText(s).width + 24;
      let x = 340 - total / 2;
      words.forEach((s, i) => {
        if (i > this._rep.i && !this._won) return;      // each name lands with its own turn
        const q = popAt(this._since, 0.05);
        const r = pill(ctx, c, s, x, 488, {
          bg: enzCol(c, ENZ[i]), size: 15, align: 'left', ...(q ?? {}),
        });
        x += r.w + 8;
      });
      return;
    }
    if (this._rep.on) {
      pill(ctx, c, 'watch it, then show it again', 340, 488, {
        bg: c.accent, size: 15, scale: 1 + 0.045 * Math.sin(t * 5),
      });
    } else {
      pill(ctx, c, 'show it again', 340, 488, { bg: c.accent, size: 15 });
    }
  }
}
