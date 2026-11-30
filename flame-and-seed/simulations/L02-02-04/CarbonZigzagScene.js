/**
 * CarbonZigzagScene - blk-l02-02-04-s02 (observe). Build methane one hydrogen at
 * a time, swap a hydrogen for a carbon to make ethane, then grow to five carbons
 * in a row and turn the model. Every bond angle reads 109.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens    - balls and sticks, bonds drawn at three-quarter length, the angle
 *               readout is real.
 *   1 Methane - one bare carbon with four free corners; add a hydrogen to each.
 *               The six angles light up and the first tetrahedron is complete.
 *   2 Ethane  - tap a hydrogen, put a carbon there, fill its three free corners.
 *               Twelve angles, all 109.
 *   3 Pentane - put a carbon on the end three times, then turn the model: the
 *               line the five carbons make is a zigzag, never a straight 180.
 *
 * Canvas: a molecule in three dimensions that is turned by hand; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix } from '../shared/StoryKit.js';
import {
  ZMol, viewMol, drawMol, drawBench, drawAngleCard, drawSlot, drawChainLine, drawCross,
  freeSlots, TET_TEXT, faceView,
} from './ZigzagKit.js';

const S_LENS = 0, S_METHANE = 1, S_ETHANE = 2, S_PENTANE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_METHANE, dwellMs: null }],
  [{ idx: S_ETHANE, dwellMs: null }],
  [{ idx: S_PENTANE, dwellMs: null }],
];

const BOX = { cx: 400, cy: 282, hw: 262, hh: 150 };
const CARD = { x: 14, y: 12, w: 200 };
const TABLE_Y = 452;
const REST_YAW = 0.62;
const SETTLE_S = 0.6;          // how long a ball counts as still arriving
const FREE_S = 2.4;            // how long the camera stays where the learner put it
const TURN_S = 1.3;            // one press of Turn it
const ARC_EPS = 0.12;          // how close to face-on before the angle arc is drawn

export class CarbonZigzagScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;      // the learner turns the model with a finger
  static ARIA_LABEL =
    'A carbon with four free corners. Add a hydrogen to each and methane is complete: its six bond angles all ' +
    'read 109 degrees. Swap one hydrogen for a carbon and fill the new carbon\'s corners, and you have ethane, ' +
    'with twelve angles still reading 109. Put a carbon on the end three more times for a five-carbon chain, then ' +
    'turn it: the line the carbons make zigzags, because the angle at every carbon is 109 degrees and not 180.';

  static CONTROLS = [
    { type: 'button', id: 'h', label: 'Put a hydrogen on' },
    { type: 'button', id: 'c', label: 'Put a carbon there' },
    { type: 'button', id: 'grow', label: 'Put a carbon on the end' },
    { type: 'button', id: 'spin', label: 'Turn it' },
    { type: 'select', id: 'readout', label: 'Readout:', options: [
      { value: 'angles', label: 'bond angles' }, { value: 'off', label: 'nothing' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new ZMol();
    this._yaw = REST_YAW;
    this._pitch = 0.36;
    this._tyaw = this._yaw;
    this._tpitch = this._pitch;
    this._freeUntil = 0;
    this._turnT = 0;
    this._readout = 'angles';
    this._moving = false;
    this._v = null;
    this._done = {};
  }

  lensRows(c) {
    const ball = (g, x, y) => {
      g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y);
      g.strokeStyle = c.label; g.lineWidth = 4; g.stroke();
      for (const s of [-1, 1]) {
        g.beginPath(); g.arc(x + s * 13, y, 8, 0, Math.PI * 2);
        g.fillStyle = mix(c.waste, c.labelMuted, 0.2); g.fill();
      }
    };
    return [
      { icon: (g, x, y) => ball(g, x, y), text: 'atoms as balls, bonds as sticks', sub: 'a hundred million times bigger' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = mix(c.bgDeep, c.accent, 0.45); g.fill(); g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fillStyle = c.accent; g.fill(); }, text: 'the sticks are shared clouds', sub: 'not solid rods' },
      { icon: (g, x, y) => { g.strokeStyle = c.good; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 13, 0.4, 2.3); g.stroke(); }, text: 'bonds drawn at 3/4 length', sub: 'the angle readout is real' },
    ];
  }

  enter(stage) {
    // Every time the model is stamped is this beat's own age, never the scene
    // clock: a build launched on one beat has to arrive the same way whether the
    // learner walked here or the lesson resumed straight onto this beat.
    const now = this.age;
    this._m.reset();
    this._m.c[0].born = now;
    this._done = {};
    this._yaw = this._tyaw = REST_YAW;
    this._pitch = this._tpitch = 0.36;
    this._freeUntil = 0;
    this._turnT = 0;
    this._lastBorn = now;
    if (stage >= S_ETHANE) this._buildMethane(now);
    if (stage >= S_PENTANE) this._buildEthane(now);
  }

  /** Methane, already built, balls arriving one after another. */
  _buildMethane(now) {
    for (let k = 0; k < 4; k++) this._m.addH(0, now + 0.12 * k);
  }

  /** Ethane: methane, then one carbon on a corner with its own corners filled. */
  _buildEthane(now) {
    const H = this._m.live()[0];
    const idx = this._m.swapC(this._m.h.indexOf(H), now + 0.5);
    for (let k = 0; k < 3; k++) this._m.addH(idx, now + 0.7 + 0.14 * k);
  }

  /** A build time that keeps the balls arriving one after another. */
  _now() {
    const n = Math.max(this.age, this._lastBorn + 0.12);
    this._lastBorn = n;
    return n;
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'h' || id === 'c') return st >= S_PENTANE;
    if (id === 'grow') return st < S_PENTANE;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'h') return !this._m.free(this._targetCarbon()).length;
    if (id === 'c') return !this._m.live().length;
    if (id === 'grow') return this._m.c.length >= 5 || !this._m.live().some((H) => H.c === this._m.tip());
    return false;
  }

  /** The carbon a hydrogen would go on: the selected one, or the one holding the selected hydrogen. */
  _targetCarbon() {
    const s = this._m.sel;
    if (s.kind === 'c') return s.i < this._m.c.length ? s.i : -1;
    const H = this._m.h[s.i];
    return H && !H.dead ? H.c : this._m.tip();
  }

  getControlValue(id) { return id === 'readout' ? this._readout : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const m = this._m;
    if (id === 'h') {
      const i = this._targetCarbon();
      if (i >= 0 && m.free(i).length) m.addH(i, this._now());
    } else if (id === 'c') {
      const s = m.sel;
      if (s.kind === 'h' && m.h[s.i] && !m.h[s.i].dead) m.swapC(s.i, this._now());
    } else if (id === 'grow') {
      m.grow(this._now());
    } else if (id === 'spin') {
      this._turnT = TURN_S;
      this._freeUntil = this.age + TURN_S + FREE_S;
      this._tyaw = this._yaw + 1.1;
    } else if (id === 'readout') {
      this._readout = String(value);
    }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (this.stage === S_LENS) return;
    this._drag = { x: p.x, y: p.y, yaw: this._yaw, pitch: this._pitch, moved: false };
  }

  pointerMove(p) {
    if (!this._drag) return false;
    const d = this._drag;
    this._yaw = this._tyaw = d.yaw + (p.x - d.x) * 0.012;
    this._pitch = this._tpitch = Math.max(-1.2, Math.min(1.2, d.pitch + (p.y - d.y) * 0.008));
    d.moved = true;
    this._freeUntil = this.age + FREE_S;
    return true;
  }

  pointerUp(p) {
    const d = this._drag;
    this._drag = null;
    if (!d || d.moved || this.stage === S_LENS) return;
    const m = this._m;
    const v = this._view();
    let best = null, bd = 1e9;
    const consider = (sym, idx, it) => {
      const dd = Math.hypot(it.x - p.x, it.y - p.y);
      if (dd < bd) { bd = dd; best = { kind: sym, i: idx }; }
    };
    for (const it of v.items) {
      if (it.sym === 'C') consider('c', it.i, it);
      else consider('h', it.hi, it);
    }
    if (best && bd < v.rC + 18) {
      m.sel = best;
      this._freeUntil = this.age + FREE_S;
      this.requestUiUpdate?.();
    }
  }

  _view() {
    if (!this._v) this._v = viewMol(this._m, { yaw: this._yaw, pitch: this._pitch, box: BOX, now: this.age });
    return this._v;
  }

  /** The carbon whose carbon-to-carbon corner the bench measures. */
  _measured() {
    const m = this._m;
    if (m.c.length < 3) return -1;
    return Math.floor((m.c.length - 1) / 2);
  }

  /** Where the camera wants to be: square on to the corner it measures. */
  _wantView() {
    const m = this._m;
    const i = this._measured();
    const dirs = i >= 0 ? m.ccDirs(i) : [];
    if (dirs.length === 2 && m.settled()) return faceView(dirs[0], dirs[1]);
    return { yaw: REST_YAW + this.stage * 0.24, pitch: 0.36 };
  }

  /** True while the camera really is square on to the corner, which is the only
   *  time a drawn arc or a drawn straight line can be believed. */
  _faceOn() {
    const want = this._wantView();
    let dy = this._yaw - want.yaw;
    while (dy > Math.PI) dy -= 2 * Math.PI;
    while (dy < -Math.PI) dy += 2 * Math.PI;
    return Math.abs(dy) < ARC_EPS && Math.abs(this._pitch - want.pitch) < ARC_EPS;
  }

  update(d) {
    this._v = null;
    if (this._turnT > 0) {
      this._turnT = Math.max(0, this._turnT - d);
      this._tyaw = this._yaw + 1.1;
      this._tpitch = 0.32;
    } else if (this.age > this._freeUntil) {
      const want = this._wantView();
      this._tyaw = want.yaw;
      this._tpitch = want.pitch;
    }
    const k = Math.min(1, d * 2.2);
    let dy = this._tyaw - this._yaw;
    while (dy > Math.PI) dy -= 2 * Math.PI;
    while (dy < -Math.PI) dy += 2 * Math.PI;
    this._yaw += dy * k;
    this._pitch += (this._tpitch - this._pitch) * k;
    // Snap, so the model and the camera really do come to rest.
    if (Math.abs(dy) < 0.01) { this._yaw = this._tyaw; dy = 0; }
    if (Math.abs(this._tpitch - this._pitch) < 0.01) this._pitch = this._tpitch;
    let moving = this.age < this._freeUntil
      || Math.abs(dy) > 0.001 || Math.abs(this._tpitch - this._pitch) > 0.001;
    for (const C of this._m.c) if (this.age - C.born < SETTLE_S) moving = true;
    for (const H of this._m.live()) if (this.age - H.born < SETTLE_S) moving = true;
    this._moving = moving;
    this._checkGoal();
  }

  /** The one celebratory moment of each build beat. */
  _checkGoal() {
    const m = this._m;
    const { c, h } = m.counts();
    if (this.stage === S_METHANE && c === 1 && h === 4 && !this._done.methane) {
      this._done.methane = true;
      this.celebrate(BOX.cx, BOX.cy, 26);
    }
    if (this.stage === S_ETHANE && c === 2 && h === 6 && !this._done.ethane) {
      this._done.ethane = true;
      this.celebrate(BOX.cx, BOX.cy, 26);
    }
    if (this.stage === S_PENTANE && c >= 5 && !this._done.pentane) {
      this._done.pentane = true;
      this.celebrate(BOX.cx, BOX.cy - 20, 32);
    }
  }

  busy() { return this._moving; }

  /** True once the balls have stopped arriving, so a chip beside one holds still. */
  _atRest() {
    return this._m.c.every((C) => this.age - C.born > SETTLE_S)
      && this._m.live().every((H) => this.age - H.born > SETTLE_S);
  }

  draw(ctx, c, t) {
    drawBench(ctx, c, TABLE_Y);
    const m = this._m;
    const v = this._view();
    const showAngles = this._readout === 'angles';
    // The free corners of the carbon being built on.
    const tgt = this._targetCarbon();
    if (this.stage >= S_METHANE && this.stage < S_PENTANE && tgt >= 0) {
      const col = mix(c.bgSurface, c.accent, 0.42 + 0.22 * Math.sin(t * 4));
      for (const p of freeSlots(m, v, tgt)) drawSlot(ctx, c, p.x, p.y, v.rH * 1.15, col);
    }
    // The line the carbons make.
    if (m.c.length >= 2) drawChainLine(ctx, c, v.c.map((q) => ({ x: q.x, y: q.y })), c.accent);
    drawMol(ctx, c, v, {
      isSel: (it) => (m.sel.kind === 'c' ? it.sym === 'C' && it.i === m.sel.i : it.sym === 'H' && it.hi === m.sel.i),
    });
    if (this.stage === S_LENS) return;
    if (showAngles) this._drawAngles(ctx, c, v);
    this._drawChips(ctx, c, t, v);
  }

  /** The bond-angle arcs and the readout card. The arc only appears when the
   *  camera is square on to the corner, so what it draws is what it says. */
  _drawAngles(ctx, c, v) {
    const m = this._m;
    drawAngleCard(ctx, c, CARD.x, CARD.y, CARD.w, m.measure());
    if (!this._faceOn()) return;
    // Methane: all six angles at once, on the one carbon.
    const C0 = v.carbonAt(0);
    if (m.c.length === 1 && m.c[0].nb.length === 4 && C0) {
      const nb = m.c[0].nb;
      const pts = nb.map((e) => v.at(step(m.c[0].p, e.d, v.rC + 2)));
      for (let a = 0; a < nb.length; a++) {
        for (let b = a + 1; b < nb.length; b++) {
          arcBetween(ctx, c, C0.x, C0.y, v.rC + 30, ang(C0, pts[a]), ang(C0, pts[b]), c.good, 2.5);
        }
      }
      return;
    }
    // A chain: the corner the bench measures.
    if (!this._atRest()) return;
    const i = this._measured();
    const dirs = i >= 0 ? m.ccDirs(i) : [];
    if (dirs.length === 2 && m.settled()) {
      const C = v.carbonAt(i);
      if (!C) return;
      const p = v.at(step(m.c[i].p, dirs[0], v.rC + 2));
      const q = v.at(step(m.c[i].p, dirs[1], v.rC + 2));
      const a0 = ang(C, p), a1 = ang(C, q);
      arcBetween(ctx, c, C.x, C.y, v.rC + 24, a0, a1, c.accent);
      pill(ctx, c, `${TET_TEXT}\u00b0`, C.x + Math.cos((a0 + a1) / 2) * (v.rC + 52), C.y + Math.sin((a0 + a1) / 2) * (v.rC + 52), { bg: c.accent, size: 15 });
    }
  }

  _drawChips(ctx, c, t, v) {
    const m = this._m;
    const st = this.stage;
    const { c: nc, h: nh } = m.counts();
    pill(ctx, c, m.settled() ? `${m.formula()}  ${m.name()}` : 'building...', 132, TABLE_Y + 34, { bg: c.labelMuted, size: 15 });
    if (st === S_METHANE) {
      if (this._done.methane) {
        const q = popAt(this.age, 0.2);
        if (q) pill(ctx, c, 'methane: six angles, all 109', BOX.cx, 56, { bg: c.good, size: 15, ...q });
      } else {
        pill(ctx, c, 'put a hydrogen on each corner', BOX.cx, 56, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      }
      return;
    }
    if (st === S_ETHANE) {
      if (nc === 1) {
        pill(ctx, c, 'tap a hydrogen, then put a carbon there', BOX.cx, 56, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      } else if (nh < 6) {
        pill(ctx, c, `fill the new carbon: ${6 - nh} to go`, BOX.cx, 56, { bg: c.accent, size: 15 });
      } else {
        const q = popAt(this.age, 0.2);
        if (q) pill(ctx, c, 'ethane: twelve angles, all 109', BOX.cx, 56, { bg: c.good, size: 15, ...q });
      }
      return;
    }
    // S_PENTANE
    if (nc < 5) {
      pill(ctx, c, `carbons: ${nc} of 5`, BOX.cx, 56, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
      return;
    }
    const age = this.age;
    const q = popAt(age, 0.2);
    if (q) pill(ctx, c, 'five carbons, in a row', BOX.cx, 44, { bg: c.good, size: 15, ...q });
    const q2 = popAt(age, 0.7);
    if (q2) pill(ctx, c, 'the line zigzags', BOX.cx, 78, { bg: c.accent, size: 15, ...q2 });
    // The straight line it is not, shown only while the camera is square on to
    // the corner: from any other spin the two ends can line up by accident.
    const a = v.c[0], b = v.c[v.c.length - 1];
    if (a && b && this._faceOn()) {
      ctx.save();
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
      const spot = freestOnSeg(a, b, v.c, v.rC);
      drawCross(ctx, c, spot.x, spot.y, 13);
      const up = freeness(spot.x, spot.y - 40, v.c) >= freeness(spot.x, spot.y + 40, v.c);
      const q3 = popAt(age, 1.1);
      if (q3) pill(ctx, c, 'not 180', spot.x, spot.y + (up ? -40 : 40), { bg: c.bad, size: 15, ...q3 });
    }
  }
}

/** How far a point is from the nearest carbon. */
function freeness(x, y, carbons) {
  let d = 1e9;
  for (const q of carbons) d = Math.min(d, Math.hypot(q.x - x, q.y - y));
  return d;
}

/** The point on a line where nothing is in the way, for a mark that must not cover the model. */
function freestOnSeg(a, b, carbons, r) {
  let best = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, bd = -1;
  for (let k = 1; k < 12; k++) {
    const u = k / 12;
    const p = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
    const d = freeness(p.x, p.y, carbons);
    if (d > bd) { bd = d; best = p; }
  }
  return best;
}

/** A point a bond's length from a model point. */
function step(p, d, k) {
  return { x: p.x + d.x * k, y: p.y + d.y * k, z: p.z + d.z * k };
}

/** The screen direction from a point to another. */
function ang(from, to) { return Math.atan2(to.y - from.y, to.x - from.x); }

/** The arc between two screen directions, the short way round. */
function arcBetween(ctx, c, x, y, r, a0, a1, col, w = 3) {
  let d = a1 - a0;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, a0, a0 + d, d < 0);
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}
