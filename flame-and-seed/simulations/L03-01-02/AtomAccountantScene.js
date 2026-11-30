/**
 * AtomAccountantScene - blk-l03-01-02-s02 (observe). The atom accountant: a
 * beam balance with two trays. Tiles of molecules go on the left pan and on
 * the right pan, and the pans weigh ATOMS BY COUNT. Add whole tiles until every
 * element's count is the same on both sides; you cannot cut a tile.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens card  - molecules drawn as tiles; the pans weigh count, not mass;
 *                  one ball is one atom, all of a kind the same size.
 *   1 The setup  - 1 H2 and 1 O2 on the left pan, 1 H2O on the right. The
 *                  oxygen counts disagree, so the beam is tipped and the O row
 *                  carries a cross.
 *   2 Balance it - the learner adds whole tiles from the tray. Pans level,
 *                  ticks appear, the equation in the header gains its 2s.
 *   3 All six   - carbon burning, methane burning, the fizz, iron rusting and
 *                  water split by the wires, one after another, with a row of
 *                  six chips filling in as each one locks.
 *
 * Canvas: the beam eases to a new tilt, tiles fly from the tray onto a pan and
 * the tally fills, so the accounting is motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, popAt, outBack, mix, darken, rr } from '../shared/StoryKit.js';
import {
  EQUATIONS, EQ, RIG, panXOf, elementsOf, countsOf, mismatch, tiltFor,
  panTopAt, drawRig, drawPlate, drawTile, layoutPan,
  drawTally, drawEquation, markTick,
} from './AccountantKit.js';

const S_LENS = 0, S_SETUP = 1, S_PLAY = 2, S_ALL = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_PLAY, dwellMs: null }],
  [{ idx: S_ALL, dwellMs: null }],
];

const FLY = 0.34;          // seconds for a tile to reach its pan
const TILT = 0.42;         // seconds for the beam to reach its new angle
const SPARE_TOP = 398, SPARE_H = 70, SPARE_PANW = 600, PROGRESS_Y = 486;

export class AtomAccountantScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A beam balance with two trays of molecule tiles. Each tile is a molecule drawn as its atom balls, and the pans ' +
    'weigh atoms by count. Hydrogen plus oxygen is unbalanced as written: two oxygens on the left and one on the ' +
    'right, so the beam is tipped and the oxygen row is crossed. Add whole tiles from the tray - one more H2 on the ' +
    'left and one more H2O on the right - and the oxygen counts match at two each, the hydrogens at four each, the ' +
    'beam levels and every row ticks. Then do the same for carbon burning, methane burning, the fizz from last ' +
    'night, iron rusting and water split by the wires.';

  static CONTROLS = [
    {
      type: 'select', id: 'eq', label: 'Reaction:', options: EQUATIONS.map((e) => ({ value: e.id, label: e.short })),
    },
    { type: 'button', id: 'lock', label: 'Lock it in' },
    { type: 'button', id: 'undo', label: 'Take one back' },
  ];

  constructor(container, config) {
    super(container, config);
    this._eqId = 'water';
    this._done = new Set();
    this._hits = [];
    this._sparePos = {};
  }

  // -- Model ---------------------------------------------------------------------------

  get _eq() { return EQ[this._eqId]; }
  get _els() { return elementsOf(this._eq); }
  get _order() { return { L: this._eq.left, R: this._eq.right }; }
  _sideOf(id) { return this._eq.left.includes(id) ? 'left' : 'right'; }
  get _spareIds() {
    const seen = [];
    for (const id of [...this._eq.left, ...this._eq.right]) if (!seen.includes(id)) seen.push(id);
    return seen;
  }
  get _balanced() { return mismatch(countsOf(this._l), countsOf(this._r), this._els) === 0; }

  _load(id) {
    const eq = EQ[id];
    this._eqId = id;
    this._l = { ...eq.startL };
    this._r = { ...eq.startR };
    this._flights = [];
    this._tiltTarget = tiltFor(this._l, this._r, this._els);
    this._tilt = this._tiltTarget;
    this._lockedAge = -1;
    this._advanceAt = -1;
  }

  enter(stage) {
    if (stage !== S_ALL) { this._load('water'); return; }
    const next = EQUATIONS.find((e) => !this._done.has(e.id));
    this._load(next ? next.id : 'water');
  }

  addTile(id) {
    const side = this._sideOf(id);
    if (side === 'left') this._l[id] = (this._l[id] || 0) + 1;
    else this._r[id] = (this._r[id] || 0) + 1;
    const sp = this._sparePos[id] ?? { x: 60, y: 380 };
    this._flights.push({ id, side, born: this.clock, fx: sp.x, fy: sp.y });
    this._tiltTarget = tiltFor(this._l, this._r, this._els);
    this._lockedAge = -1;
  }

  removeTile(id, side) {
    const m = side === 'left' ? this._l : this._r;
    if (!m[id]) return;
    m[id] -= 1;
    if (m[id] <= 0) delete m[id];
    this._tiltTarget = tiltFor(this._l, this._r, this._els);
    this._lockedAge = -1;
  }

  // -- Controls ------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage < S_PLAY) return true;
    return id === 'eq' && this.stage !== S_ALL;
  }
  isControlDisabled(id) {
    if (id === 'lock') return !this._balanced || this._done.has(this._eqId);
    return false;
  }
  getControlValue(id) { return id === 'eq' ? this._eqId : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'eq' && EQ[value]) this._load(value);
    else if (id === 'undo') {
      const s = this._topTile();
      if (s) this.removeTile(s.id, s.side);
    } else if (id === 'lock') this._lockIn();
    this.requestUiUpdate?.();
  }

  /** The most recently added tile still on a pan, for "Take one back". */
  _topTile() {
    for (const side of ['right', 'left']) {
      const m = side === 'left' ? this._l : this._r;
      for (const id of this._order[side === 'left' ? 'L' : 'R']) if (m[id]) return { id, side };
    }
    return null;
  }

  _lockIn() {
    if (!this._balanced || this._done.has(this._eqId)) return;
    this._done.add(this._eqId);
    this._lockedAge = 0;
    const all = this._done.size >= EQUATIONS.length;
    this.celebrate(344, 250, all ? 32 : 14);
    if (!all && this.stage === S_ALL) {
      const next = EQUATIONS.find((e) => !this._done.has(e.id));
      if (next) this._advanceAt = this.clock + 1.0;
    }
  }

  // -- Pointer -------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage < S_PLAY) return;
    for (const h of this._hits) {
      if (p.x >= h.x0 && p.x <= h.x0 + h.w && p.y >= h.y0 && p.y <= h.y0 + h.h) {
        if (h.side === 'spare') this.addTile(h.id);
        else this.removeTile(h.id, h.side);
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Frame ---------------------------------------------------------------------------

  update(d) {
    for (const f of this._flights) if (this.clock - f.born > FLY) f.done = true;
    this._flights = this._flights.filter((f) => !f.done);
    const tgt = this._tiltTarget ?? 0;
    if (Math.abs(tgt - this._tilt) > 0.0004) {
      this._tilt += (tgt - this._tilt) * Math.min(1, (d / TILT) * 2.4);
    } else {
      this._tilt = tgt;
    }
    if (this._lockedAge >= 0) this._lockedAge += d;
    if (this._advanceAt > 0 && this.clock >= this._advanceAt) {
      const next = EQUATIONS.find((e) => !this._done.has(e.id));
      this._advanceAt = -1;
      if (next) { this._load(next.id); this.requestUiUpdate?.(); }
    }
  }

  busy() {
    return this._flights.length > 0
      || Math.abs((this._tiltTarget ?? 0) - this._tilt) > 0.0004
      || (this._advanceAt > 0 && this.clock < this._advanceAt);
  }

  // -- Draw ----------------------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 17, y - 11, 34, 22, 6);
          g.fillStyle = mix(c.bgDeep, c.raised, 0.6);
          g.fill();
          g.strokeStyle = c.s6;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(x - 8, y, 5, 0, Math.PI * 2);
          g.arc(x + 8, y, 5, 0, Math.PI * 2);
          g.stroke();
        },
        text: 'a molecule is a tile of balls',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.accent;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x - 15, y - 8);
          g.lineTo(x + 15, y - 3);
          g.stroke();
          g.fillStyle = c.s1;
          g.beginPath();
          g.arc(x - 15, y + 5, 6, Math.PI, 0, true);
          g.fill();
        },
        text: 'the pans weigh atom COUNT',
        sub: 'they level when every element matches',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x - 7, y, 7, 0, Math.PI * 2);
          g.arc(x + 7, y, 7, 0, Math.PI * 2);
          g.fillStyle = c.s6;
          g.fill();
        },
        text: 'all atoms of a kind look alike',
      },
    ];
  }

  draw(ctx, c, t) {
    const stage = this.stage;
    const eq = this._eq;
    const els = this._els;
    const lc = countsOf(this._l);
    const rc = countsOf(this._r);
    const miss = els.filter((e) => (lc[e] || 0) !== (rc[e] || 0));
    const bal = miss.length === 0;
    this._hits = [];

    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 506);

    // -- header: the equation as it stands, and what the tally says --------------------
    const vText = bal ? 'balanced' : 'unbalanced';
    const vPop = bal && this._lockedAge >= 0 ? popAt(this._lockedAge, 0) : null;
    pill(ctx, c, vText, 20, 20, { bg: bal ? c.good : c.warning, size: 15, align: 'left', scale: vPop?.scale ?? 1 });
    if (stage === S_SETUP) {
      const p = popAt(this.age, 0.3);
      if (p) pill(ctx, c, 'two oxygens on one side only', 660, 20, { bg: c.warning, size: 14, align: 'right', ...p });
    } else if (stage >= S_PLAY && !this._done.has(this._eqId)) {
      pill(ctx, c, bal ? 'lock it in' : 'add tiles until the counts match', 660, 20, {
        bg: bal ? c.good : c.accent, size: 14, align: 'right', scale: 1 + 0.04 * Math.sin(t * 5),
      });
    }
    drawEquation(ctx, c, 344, 46, this._l, this._r, this._order, { size: 19, align: 'center' });

    // -- the rig --------------------------------------------------------------------------
    drawRig(ctx, c, this._tilt, t);
    for (const side of ['left', 'right']) {
      const panX = panXOf(side);
      const panTop = panTopAt(this._tilt, side);
      const map = side === 'left' ? this._l : this._r;
      const order = side === 'left' ? eq.left : eq.right;
      const lay = layoutPan(ctx, c, panX, panTop, RIG.panW, map, order);
      for (const s of lay) {
        const f = this._flights.find((x) => x.side === side && x.id === s.id && this.clock - x.born < FLY);
        if (f) {
          const e = outBack(Math.min(1, (this.clock - f.born) / FLY));
          drawTile(ctx, c, s.id, s.x + (f.fx - s.x) * (1 - e), s.y + (f.fy - s.y) * (1 - e), s.w, t, { pop: 0.55 + 0.45 * e });
        } else {
          drawTile(ctx, c, s.id, s.x, s.y, s.w, t, {});
        }
        this._hits.push({ id: s.id, side, x0: s.x, y0: s.y, w: s.w, h: s.h });
      }
      drawPlate(ctx, c, panX, panTop);
    }

    // -- the tally --------------------------------------------------------------------------
    const tallyH = drawTally(ctx, c, 40, RIG.tallyY, 600, lc, rc, els, { t });
    const noteY = RIG.tallyY + 15;
    const off = els.filter((e) => (lc[e] || 0) !== (rc[e] || 0));
    const diff = off.length === 1
      ? `${off[0]} needs ${Math.abs((lc[off[0]] || 0) - (rc[off[0]] || 0))} more`
      : off.length ? `${off.length} elements off` : '';
    if (diff) {
      pill(ctx, c, diff, 624, noteY, { bg: c.bad, size: 14, align: 'right' });
    } else if (bal && stage >= S_PLAY) {
      const p = this._lockedAge >= 0 ? popAt(this._lockedAge, 0.1) : null;
      pill(ctx, c, 'the pans level', 624, noteY, { bg: c.good, size: 15, align: 'right', ...(p ?? {}) });
    }

    // -- the tray of spare tiles ------------------------------------------------------------
    const one = {};
    for (const id of this._spareIds) one[id] = 1;
    this._sparePos = {};
    const spare = layoutPan(ctx, c, 40, SPARE_TOP + SPARE_H - 4, SPARE_PANW, one, this._spareIds);
    const trayW = Math.max(140, spare.at(-1).x + spare.at(-1).w + RIG.padX - 40);
    rr(ctx, 40, SPARE_TOP + 4, trayW, SPARE_H, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, 40, SPARE_TOP, trayW, SPARE_H, 11);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.45);
    ctx.fill();
    ctx.strokeStyle = mix(c.stroke, c.bgDeep, 0.4);
    ctx.lineWidth = 2;
    ctx.stroke();
    for (const s of spare) {
      drawTile(ctx, c, s.id, s.x, s.y, s.w, t, { dim: 0.94 });
      this._sparePos[s.id] = { x: s.x, y: s.y };
      this._hits.push({ id: s.id, side: 'spare', x0: s.x, y0: s.y, w: s.w, h: s.h });
    }
    pill(ctx, c, 'tap to add one', 40 + trayW + 22, SPARE_TOP + SPARE_H / 2, {
      bg: mix(c.bgDeep, c.raised, 0.4), ink: c.accent, size: 15, align: 'left',
    });

    // -- the six-equation progress row --------------------------------------------------------
    if (stage === S_ALL) {
      let x = 40;
      for (const e of EQUATIONS) {
        const done = this._done.has(e.id);
        const on = e.id === this._eqId;
        const b = pill(ctx, c, e.short, x, PROGRESS_Y, {
          bg: done ? c.good : on ? c.accent : mix(c.bgSurface, c.raised, 0.55),
          ink: done || on ? c.bgDeep : c.labelMuted,
          size: 14, align: 'left',
        });
        if (done) markTick(ctx, c, b.x0 - 11, PROGRESS_Y, 8, c.good);
        x = b.x0 + b.w + (done ? 24 : 10);
      }
    }

    // -- the closing line, once every reaction balances --------------------------------------
    if (this._done.size >= EQUATIONS.length) {
      const p = popAt(this._lockedAge, 0);
      if (p) pill(ctx, c, 'all six balance', 344, PROGRESS_Y, { bg: c.good, size: 16, ...p });
    }
  }
}
