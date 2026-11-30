/**
 * PunnettScene - blk-l08-02-02-s02 (observe). The crossing square on a bench:
 * the learner reads the ratio off a 2x2 square, checks it against a
 * thousand-plant cross, and gets one tick for each of the six crosses two of
 * TT, Tt and tt can make.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens     - the Lens card: letters for factors, Punnett's 1905 square, and
 *                the garden drawn with 18 plants for 1000 children.
 *   1 TT x tt  - the square fills with four Tt; every child tall. Tick one.
 *   2 Tt x Tt  - four boxes, count them: 3 to 1. The garden says the same.
 *   3 Tt x tt, then TT x Tt - predict, check, tick, next cross.
 *   4 TT x TT, then tt x tt - the two pure-line crosses: all tall, then all short.
 *   5 The last one - parent A and parent B are the learner's now. Six ticks and
 *                the whole table of pairs lands.
 *
 * Canvas: boxes fill one at a time, a factor flies from each parent into a box
 * the learner taps, and a bed of plants pops up as the garden is counted.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, rr, pill, popAt, leader, mix, darken, font, W } from '../shared/StoryKit.js';
import {
  CrossRun, drawSquare, drawPea, drawFactors, drawGarden, ratioText, ratioId, ratioLabel,
  crossLabel, crossKey, isHybrid, gridMetrics, nFactors, drawMark, PANEL,
} from './PunnettKit.js';

const S_LENS = 0, S_X1 = 1, S_X2 = 2, S_MORE = 3, S_PURE = 4, S_SIX = 5;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_X1, dwellMs: null }],
  [{ idx: S_X2, dwellMs: null }],
  [{ idx: S_MORE, dwellMs: null }],
  [{ idx: S_PURE, dwellMs: null }],
  [{ idx: S_SIX, dwellMs: null }],
];

/** The crosses each beat names; the last beat hands the parents to the learner. */
const SCRIPT = {
  [S_X1]: [['TT', 'tt']],
  [S_X2]: [['Tt', 'Tt']],
  [S_MORE]: [['Tt', 'tt'], ['TT', 'Tt']],
  [S_PURE]: [['TT', 'TT'], ['tt', 'tt']],
};

const SIX = [['TT', 'tt'], ['Tt', 'Tt'], ['Tt', 'tt'], ['TT', 'Tt'], ['TT', 'TT'], ['tt', 'tt']];
/** Behind the Lens card: a bed of tall plants, so the bench is not bare. */
const LENS_BED = new Array(18).fill(true);
const SQ = { x: 76, y: 122, w: 210, h: 158 };
const ROWS = [{ y: 54, tag: 'a' }, { y: 122, tag: 'b' }];
const PARENT_X = { plant: 466, factors: 542, tag: 628 };
const GARD = { x: 346, y: 212, w: 304, h: 100 };
const HANDOFF_S = 0.75;

export class PunnettScene extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'The crossing square. Say what ratio you expect, then draw the square and check it against a thousand '
    + 'plants. Pure tall crossed with pure short gives four tall children and no short ones. Two hybrids give '
    + 'three tall to one short, and the garden gives 752 to 248. A hybrid crossed with a pure short gives one '
    + 'tall to one short. Win all six crosses and you have the whole table: every pair two of TT, Tt and tt can '
    + 'make, and the ratio each one gives.';

  static CONTROLS = [
    {
      type: 'select', id: 'a', label: 'Parent A:', options: [
        { value: 'TT', label: 'TT' }, { value: 'Tt', label: 'Tt' }, { value: 'tt', label: 'tt' },
      ],
    },
    {
      type: 'select', id: 'b', label: 'Parent B:', options: [
        { value: 'TT', label: 'TT' }, { value: 'Tt', label: 'Tt' }, { value: 'tt', label: 'tt' },
      ],
    },
    { type: 'button', id: 'p-tall', label: 'all tall' },
    { type: 'button', id: 'p-three', label: '3 to 1' },
    { type: 'button', id: 'p-one', label: '1 to 1' },
    { type: 'button', id: 'p-short', label: 'all short' },
    { type: 'button', id: 'draw', label: 'Draw the square' },
    { type: 'button', id: 'next', label: 'Next cross' },
  ];

  constructor(container, config) {
    super(container, config);
    this._won = new Set();
    this._run = new CrossRun('TT', 'tt');
    this._pa = 'TT';
    this._pb = 'tt';
    this._pick = null;
    this._q = 0;
    this._judged = null;
    this._verdictAge = -1;
    this._hand = -1;
    this._handT = 0;
  }

  // -- Lens ---------------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 9, y, 10, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
          g.beginPath(); g.arc(x + 9, y, 10, 0, Math.PI * 2); g.fillStyle = c.s5; g.fill();
        },
        text: 'factors drawn as letters',
        sub: 'two per plant: a T and a t',
      },
      {
        icon: (g, x, y) => {
          g.fillStyle = c.s2;
          g.fillRect(x - 11, y - 11, 10, 10);
          g.fillRect(x + 1, y - 11, 10, 10);
          g.fillRect(x - 11, y + 1, 10, 10);
          g.fillRect(x + 1, y + 1, 10, 10);
        },
        text: 'the square is a 1905 tool',
        sub: "Punnett's, drawn for Mendel",
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.s3; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x - 9, y + 10); g.lineTo(x - 9, y - 8);
          g.moveTo(x, y + 10); g.lineTo(x, y + 1);
          g.moveTo(x + 9, y + 10); g.lineTo(x + 9, y - 5);
          g.stroke();
        },
        text: 'the garden: 18 of 1000',
        sub: 'one plant stands for about 55',
      },
    ];
  }

  // -- Beats ---------------------------------------------------------------------

  /** The crosses this beat walks through; the last beat has none. */
  get _script() { return SCRIPT[this.stage] || []; }

  get _cur() {
    const s = this._script;
    return s.length ? s[Math.min(this._q, s.length - 1)].slice() : [this._pa, this._pb];
  }

  enter(stage) {
    this._q = 0;
    this._pick = null;
    this._judged = null;
    this._verdictAge = -1;
    this._hand = -1;
    this._handT = 0;
    if (stage === S_SIX) { this._pa = 'TT'; this._pb = 'TT'; }
    this._run.reset(...this._cur);
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'a' || id === 'b') return this.stage !== S_SIX;
    if (id === 'next') return !this._nextReady();
    return false;
  }

  isControlDisabled(id) {
    if (this._run.busy) return true;
    if (id === 'draw') return this._pick == null;
    if (id === 'next') return !this._nextReady();
    return false;
  }

  getControlValue(id) {
    if (id === 'a') return this._pa;
    if (id === 'b') return this._pb;
    return undefined;
  }

  /** The next-cross button appears once this cross is read and another is queued. */
  _nextReady() {
    if (this.stage === S_SIX || this.stage === S_LENS) return false;
    return this._run.done && this._q < this._script.length - 1;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'a' || id === 'b') {
      if (id === 'a') this._pa = value; else this._pb = value;
      this._clear();
      this._run.reset(this._pa, this._pb);
    } else if (id === 'draw') {
      this._run.start(...this._cur);
      this._judged = null;
      this._hand = -1;
    } else if (id === 'next') {
      this._q++;
      this._clear();
      this._run.reset(...this._cur);
    } else if (id.startsWith('p-')) {
      this._pick = id.slice(2);
    }
    this.requestUiUpdate?.();
  }

  _clear() {
    this._pick = null;
    this._judged = null;
    this._verdictAge = -1;
    this._hand = -1;
    this._handT = 0;
  }

  // -- Pointer: cycle a parent on the last beat, or hand a factor into a box ------

  pointerUp(p) {
    if (this.stage === S_SIX) {
      for (let i = 0; i < ROWS.length; i++) {
        if (p.y < ROWS[i].y || p.y > ROWS[i].y + 48) continue;
        if (p.x < 330 || p.x > 666) continue;
        this.onControlChange(ROWS[i].tag, this._cycle(ROWS[i].tag === 'a' ? this._pa : this._pb));
        return;
      }
    }
    if (!this._run.done) return;
    const m = gridMetrics(this._run.nf, SQ.x, SQ.y, SQ.w, SQ.h);
    for (let i = 0; i < this._run.boxes.length; i++) {
      const b = this._run.boxes[i];
      const [bx, by] = m.cellAt(b.row, b.col);
      if (p.x >= bx && p.x <= bx + m.cw && p.y >= by && p.y <= by + m.ch) {
        this._hand = i;
        this._handT = 0;
        return;
      }
    }
  }

  _cycle(p) {
    const order = ['TT', 'Tt', 'tt'];
    return order[(order.indexOf(p) + 1) % order.length];
  }

  // -- The run -------------------------------------------------------------------

  update(d) {
    const ended = this._run.step(d);
    if (ended === 'garden') {
      const key = crossKey(...this._cur);
      const g = this._run.garden;
      const right = this._pick === ratioId(...this._cur);
      this._judged = { key, right, dup: this._won.has(key), tall: g.tall, short: g.short };
      this._verdictAge = 0;
      if (right && !this._judged.dup) {
        this._won.add(key);
        this.celebrate(SQ.x + SQ.w / 2, SQ.y + SQ.h / 2, this._won.size === 6 ? 36 : 10);
      }
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._hand >= 0) {
      this._handT += d;
      if (this._handT > HANDOFF_S + 0.4) this._hand = -1;
    }
  }

  busy() {
    return this._run.busy || this._hand >= 0;
  }

  // -- Drawing ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const lens = this.stage === S_LENS;
    this._drawSquare(ctx, c, t, lens);
    this._drawParents(ctx, c, t, lens);
    this._drawGarden(ctx, c, t, lens);
    if (lens) return;
    this._drawSlots(ctx, c, t);
    this._drawAnswer(ctx, c, t);
    this._drawFooter(ctx, c, t);
  }

  _drawSquare(ctx, c, t, lens) {
    const [a, b] = this._cur;
    if (!lens) {
      pill(ctx, c, crossLabel(a, b), 24, 24, { bg: c.accent, size: 16, align: 'left' });
      pill(ctx, c, `${this._won.size} of 6 right`, 656, 24, {
        bg: this._won.size === 6 ? c.good : c.labelMuted,
        size: 15, align: 'right',
      });
    }
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    if (!lens) pill(ctx, c, 'the square', 32, 66, { bg: c.labelMuted, size: 14, align: 'left' });
    drawSquare(ctx, c, {
      a, b, x: SQ.x, y: SQ.y, w: SQ.w, h: SQ.h,
      boxes: lens ? [] : this._run.boxes,
      shown: this._run.shown, pops: this._run.phase === 'idle' ? null : this._run.pops, t,
    });
    this._drawHandoff(ctx, c, t);
    if (lens) return;
    let lx = 34;
    for (const [label, key] of [['tall', 's3'], ['short', 's5']]) {
      lx += pill(ctx, c, label, lx, 302, { bg: c[key], size: 14, align: 'left' }).w + 8;
    }
    // The two pure-line crosses have nothing to teach; say so, plainly.
    if (this.stage === S_PURE && this._run.done) {
      pill(ctx, c, this._cur[0] === 'TT' ? 'the pure lines: all tall'
        : 'the pure lines: all short', 340, 302, { bg: c.labelMuted, size: 14, align: 'left' });
    }
  }

  /** One factor from parent A and one from parent B, flying into the tapped box. */
  _drawHandoff(ctx, c, t) {
    if (this._hand < 0) return;
    const box = this._run.boxes[this._hand];
    if (!box) return;
    const m = gridMetrics(this._run.nf, SQ.x, SQ.y, SQ.w, SQ.h);
    const [bx, by] = m.cellAt(box.row, box.col);
    const tx = bx + m.cw / 2, ty = by + m.ch * 0.3;
    const u = Math.min(1, this._handT / HANDOFF_S);
    const done = u >= 1;
    for (let i = 0; i < 2; i++) {
      const nf = nFactors(this._cur[i]);
      const step = nf > 1 ? 34 * ((nf - 1) / 2) * (i ? 1 : -1) : 0;
      const fx = PARENT_X.factors + step, fy = ROWS[i].y + 26;
      const k = done ? 1 : Math.max(0, Math.min(1, (u - i * 0.12) / 0.76));
      const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
      const x = fx + (tx - fx) * e;
      const y = fy + (ty - fy) * e - Math.sin(e * Math.PI) * 34;
      if (!done) leader(ctx, fx, fy, x, y, c.accent, 0.5 * (1 - e));
      ctx.beginPath();
      ctx.arc(x, y + 4, 15, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.accent, 0.4);
      ctx.fill();
      rr(ctx, x - 15, y - 15, 30, 30, 15);
      ctx.fillStyle = c.accent;
      ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, 18);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(box.from[i], x, y + 1);
    }
    if (done) pill(ctx, c, 'one from each parent', tx, by + m.ch - 16, { bg: c.warning, size: 13 });
  }

  _drawParents(ctx, c, t, lens) {
    const pairs = [this._cur[0], this._cur[1]];
    for (let i = 0; i < ROWS.length; i++) {
      const r = ROWS[i], p = pairs[i];
      rr(ctx, 330, r.y, 336, 48, 11);
      ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
      ctx.fill();
      drawPea(ctx, c, PARENT_X.plant, r.y + 46, 0.8, p.includes('T'), { t, ph: i * 2 });
      drawFactors(ctx, c, PARENT_X.factors, r.y + 24, p, { r: 14 });
      if (lens) continue;
      pill(ctx, c, r.tag === 'a' ? 'parent A' : 'parent B', 340, r.y + 24, {
        bg: c.labelMuted, size: 14, align: 'left',
      });
      pill(ctx, c, isHybrid(p) ? 'hybrid' : 'pure', PARENT_X.tag, r.y + 24, {
        bg: isHybrid(p) ? c.warning : c.labelMuted, size: 14,
      });
    }
    if (lens) return;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(345, 107); ctx.lineTo(357, 119);
    ctx.moveTo(357, 107); ctx.lineTo(345, 119);
    ctx.stroke();
  }

  _drawGarden(ctx, c, t, lens) {
    if (!lens) {
      pill(ctx, c, 'the garden', 338, 194, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, '1000 plants', 658, 194, { bg: c.labelMuted, size: 14, align: 'right' });
    }
    const g = this._run.garden;
    drawGarden(ctx, c, GARD.x, GARD.y, GARD.w, GARD.h, {
      sample: g ? g.sample : (lens ? LENS_BED : null),
      t: g ? 99 : this._run.gardenT,
    });
  }

  _drawSlots(ctx, c, t) {
    let x = 24;
    for (const k of SIX) {
      const won = this._won.has(crossKey(k[0], k[1]));
      x += pill(ctx, c, won ? crossLabel(k[0], k[1]) : '?', x, 344, {
        bg: won ? c.good : c.labelMuted,
        size: 14, align: 'left',
      }).w + 8;
    }
  }

  _drawAnswer(ctx, c, t) {
    const done = this._run.done;
    const e = this._run.exact;
    drawCard(ctx, c, 16, 364, 302, 58);
    pill(ctx, c, 'the square', 32, 393, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, done ? ratioText(e.tall, e.short) : '?', 302, 393, {
      bg: done ? c.accent : c.labelMuted, size: 22, display: true, align: 'right',
    });
    drawCard(ctx, c, 330, 364, 336, 58);
    let gx = 346;
    gx += pill(ctx, c, 'the garden', gx, 393, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
    if (done) {
      const g = this._run.garden;
      gx += pill(ctx, c, `${g.tall} tall`, gx, 393, { bg: c.s3, size: 15, align: 'left' }).w + 8;
      pill(ctx, c, `${g.short} short`, gx, 393, { bg: c.s5, size: 15, align: 'left' });
    } else {
      pill(ctx, c, '?', 650, 393, { bg: c.labelMuted, size: 22, display: true, align: 'right' });
    }
  }

  _drawFooter(ctx, c, t) {
    const j = this._judged;
    if (j) {
      let x = 24;
      x += pill(ctx, c, `your pick: ${ratioLabel(this._pick)}`, x, 440, {
        bg: c.labelMuted, size: 15, align: 'left',
      }).w + 8;
      drawMark(ctx, c, x + 12, 440, 13, j.right);
      if (j.dup) {
        pill(ctx, c, 'already counted', x + 34, 440, { bg: c.labelMuted, size: 15, align: 'left' });
      } else if (!j.right) {
        const e = this._run.exact;
        pill(ctx, c, `the square: ${ratioText(e.tall, e.short)}`, x + 34, 440, {
          bg: c.warning, size: 15, align: 'left',
        });
      }
    }
    if (this._won.size === 6) {
      const v = popAt(this._verdictAge, 0);
      if (v) pill(ctx, c, 'the whole table: six crosses', W / 2, 480, { bg: c.good, size: 17, ...v });
      return;
    }
    const p = popAt(this.age, 0.35);
    if (!p) return;
    let msg = null, bg = c.accent;
    if (this._pick == null) msg = 'say what ratio comes out';
    else if (!this._run.done) { msg = 'now draw the square'; bg = c.warning; }
    else if (!this._judged.right) msg = 'try another ratio';
    else if (this._judged.dup) msg = 'pick another cross';
    else if (this._nextReady()) msg = 'next cross';
    else if (this.stage === S_SIX) msg = 'two crosses still open';
    if (msg) pill(ctx, c, msg, W / 2, 480, { bg, size: 16, scale: 1 + 0.05 * Math.sin(t * 5), ...p });
  }
}
