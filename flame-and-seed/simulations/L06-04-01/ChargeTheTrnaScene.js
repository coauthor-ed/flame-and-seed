/**
 * ChargeTheTrnaScene - blk-l06-04-01-s02 (observe). The charging bench: pick a
 * clover leaf, read its anticodon, find the enzyme whose pocket 1 takes that
 * shape, find the bead its pocket 2 takes, pay a coin, and watch the bead land
 * on the hook. Then charge all ten, and try to force a wrong bead on.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - clover leaves are real folds from IV.7, drawn flat; the enzymes
 *              are proteins with two pockets; coins are ATP; time is slowed.
 *   1 Leaf   - five clover leaves on the tray. Tap one. Its three letters on
 *              the bottom loop are ringed and read out.
 *   2 Pocket1- the leaf is on the pedestal. Try each enzyme until one clamps it.
 *   3 Pocket2- pocket 2 opens. Try each bead until one sits in it, add a coin,
 *              charge: the bead flies to the hook and the leaf joins the record.
 *   4 Ten    - charge the rest, then force a wrong bead on and watch the socket
 *              refuse it.
 *
 * Canvas: the leaf flying off the tray, the enzyme sliding in, the bead going
 * pocket to hook and the leaf flying to the record are the model. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, leader, mix, darken, alpha, outBack, font, rr, drawCard, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import {
  TRNAS, CHARGERS, RACK, beadTray, trnaAt, enzymeFor, fits, takes, inBox,
  LAY, traySlot, drawLeaf, drawEnzyme, chainBead, drawCoin, drawKabir,
  drawRow, cardWithTitle, drawMark, codonRow,
} from './ChargeTrnaKit.js';

const S_LENS = 0, S_LEAF = 1, S_ENZ = 2, S_BEAD = 3, S_MANY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_LEAF, dwellMs: null }],
  [{ idx: S_ENZ, dwellMs: null }],
  [{ idx: S_BEAD, dwellMs: null }],
  [{ idx: S_MANY, dwellMs: null }],
];

/** Seconds each move of a charge takes, before the batch's compression. */
const DUR = {
  leafIn: 0.55, tryEnz: 0.55, dockEnz: 0.5, noEnz: 0.6,
  tryBead: 0.6, seatBead: 0.45, noBead: 0.6,
  coin: 0.5, charge: 0.8, lift: 0.75, force: 1.7,
};
const FAST = 0.32;
const ease = (u) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};
const qbez = (a, b, d, u) => ({
  x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * b.x + u * u * d.x,
  y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * b.y + u * u * d.y,
});                             // the batch runs a charge in a third of the time
const LEAF_S = 0.8;                            // the leaf on the pedestal
const TRAY_LEAF_S = 0.72;
const ENZ_S = 0.5;                             // an enzyme waiting on the tray

/** The part tag in the top-left chip, per beat. */
const TAG = {
  [S_LEAF]: 'the bottom loop',
  [S_ENZ]: 'pocket 1: tRNA shape',
  [S_BEAD]: 'pocket 2: one bead',
  [S_MANY]: 'charge the rest',
};

export class ChargeTheTrnaScene extends StoryScene {
  static CONTINUOUS = false;   // every move is a short phase: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A bench with clover-leaf molecules, charging enzymes with two pockets, a tray of beads and a record board. ' +
    'Pick a clover leaf and read the three letters on its bottom loop, its anticodon. Then try each enzyme until ' +
    'one takes the leaf in its first pocket, and each bead until one sits in its second pocket, pay a coin, and ' +
    'charge: the bead flies onto the leaf\'s hook and the charged leaf joins the record board. The enzyme that ' +
    'fits is the one that carries the bead the anticodon names. Charging all ten leaves fills the board. Forcing ' +
    'a wrong bead on is refused: the bead does not fit the pocket.';

  static CONTROLS = [
    {
      type: 'select', id: 'leaf', label: 'Leaf:',
      options: TRNAS.slice(0, 5).map((t) => ({ value: String(t.i), label: t.anticodon })),
    },
    {
      type: 'select', id: 'enz', label: 'Enzyme:',
      options: RACK.map((e) => ({ value: String(e), label: CHARGERS[e].tag })),
    },
    { type: 'button', id: 'atp', label: 'Add ATP' },
    { type: 'button', id: 'charge', label: 'Charge it' },
    { type: 'button', id: 'all', label: 'Charge the rest' },
    { type: 'button', id: 'force', label: 'Force the wrong bead' },
  ];

  constructor(container, config) {
    super(container, config);
    this._charged = new Array(TRNAS.length).fill(null);   // the record board
    this._mistakes = 0;
    this._first = true;
    this._reset();
  }

  _reset() {
    this._leaf = -1;
    this._enz = -1;
    this._docked = false;
    this._rackK = -1;
    this._bead = null;
    this._pocketBead = null;
    this._atp = false;
    this._ph = 'idle';
    this._q = [];
    this._t = 0;
    this._fast = false;
    this._slotK = -1;
    this._trayX = 0;
    this._queue = [];
    this._mark = null;
    this._wrong = 'W';
  }

  lensRows() {
    const c = this.colors;
    return [
      {
        icon: (g, x, y) => {
          for (const [dx, dy, r] of [[-7, 0, 6], [7, 0, 6], [0, -7, 6], [0, 7, 6]]) {
            g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
            g.fillStyle = c.s7; g.fill();
          }
        },
        text: 'clover leaves are real folds',
        sub: 'the 76-letter strand you folded',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = c.meat; g.fill();
          g.beginPath(); g.arc(x - 5, y - 3, 4, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgDeep, c.meat, 0.3); g.fill();
          g.beginPath(); g.arc(x + 5, y + 4, 3, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgDeep, c.meat, 0.3); g.fill();
        },
        text: 'enzymes are proteins, two pockets',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 2, 10, 0, Math.PI * 2);
          g.fillStyle = darken(c.s2, 0.3); g.fill();
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.fillStyle = darken(c.s2, 0.4);
          for (let k = -1; k <= 1; k++) { g.beginPath(); g.arc(x + k * 5, y + 3.5, 1.8, 0, Math.PI * 2); g.fill(); }
        },
        text: 'a coin is one ATP',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x, y - 11); g.lineTo(x + 9, y); g.lineTo(x, y + 11); g.lineTo(x - 9, y);
          g.closePath();
          g.fillStyle = c.accent; g.fill();
        },
        text: 'time is slowed',
        sub: 'a charge is milliseconds in life',
      },
    ];
  }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    this._ph = 'idle';
    this._q = [];
    this._fast = false;
    this._t = 0;
    this._mark = null;
    this._atp = false;
    this._pocketBead = null;
    this._bead = null;
    this._queue = [];
    if (stage === S_LEAF) {
      this._leaf = -1;
      this._enz = -1;
      this._docked = false;
      this._rackK = -1;
    }
    if (stage >= S_ENZ && this._leaf < 0) this._leaf = this._nextLeaf();
    if (stage >= S_BEAD && !this._docked) {
      this._enz = enzymeFor(this._leaf).i;
      this._docked = true;
      this._rackK = RACK.indexOf(this._enz);
    }
    if (stage === S_MANY && this._enz < 0) this._enz = enzymeFor(this._leaf).i;
  }

  /** The first leaf still waiting for its bead. */
  _nextLeaf() {
    for (let i = 0; i < TRNAS.length; i++) if (!this._charged[i]) return i;
    return 0;
  }

  // -- The charge sequence ---------------------------------------------------------

  _begin(list, fast) {
    this._q = list.slice();
    this._fast = !!fast;
    this._t = 0;
    this._ph = this._q.shift();
    this._mark = null;
    this.requestUiUpdate?.();
  }

  _dur(p) {
    return DUR[p] * (this._fast ? FAST : 1);
  }

  update(d) {
    if (this._ph === 'idle') return;
    this._t += d;
    if (this._t < this._dur(this._ph)) return;
    this._t = 0;
    this._end(this._ph);
    this._ph = this._q.length ? this._q.shift() : 'idle';
    if (this._ph === 'idle') this.requestUiUpdate?.();
  }

  /** What each move leaves behind when it finishes. */
  _end(ph) {
    const t = this.clock;
    if (ph === 'noEnz') {
      this._mistakes++;
      this._docked = false;
      this._mark = { text: 'no fit in pocket 1', col: this.colors.bad, t };
    } else if (ph === 'dockEnz') {
      this._docked = true;
      this._mark = { text: 'pocket 1 takes it', col: this.colors.good, t };
    } else if (ph === 'noBead') {
      this._mistakes++;
      this._mark = { text: 'no fit in pocket 2', col: this.colors.bad, t };
    } else if (ph === 'seatBead') {
      this._pocketBead = this._bead;
      this._mark = { text: 'pocket 2 takes it', col: this.colors.good, t };
    } else if (ph === 'coin') {
      this._atp = true;
      this._mark = { text: 'one coin spent', col: this.colors.warning, t };
    } else if (ph === 'charge') {
      this._atp = false;
    } else if (ph === 'lift') {
      this._charged[this._leaf] = enzymeFor(this._leaf).bead;
      this._mark = { text: 'charged', col: this.colors.good, t };
      if (this._first) {
        this._first = false;
        this.celebrate(LAY.hook.x, LAY.hook.y, 10);
      }
      const done = this._charged.filter(Boolean).length;
      if (done === TRNAS.length) this.celebrate(573, 250, 30);
      if (this._queue.length) { this._nextInQueue(); return; }
      this._leaf = -1;                              // the leaf has joined the board
      this._enz = -1;
      this._docked = false;
      this._rackK = -1;
      this._pocketBead = null;
      this._bead = null;
      this._atp = false;
      this.requestUiUpdate?.();
    } else if (ph === 'force') {
      this._mistakes++;
      this._mark = { text: 'by force: no fit', col: this.colors.bad, t };
    }
  }

  // -- What the learner does -------------------------------------------------------

  _pickLeaf(idx, slotK) {
    if (this.stage < S_LEAF || this._ph !== 'idle') return;
    if (this._leaf === idx) return;
    if (this._leaf < 0 && this.stage >= S_BEAD && !this._charged[idx]) {
      this._autoCharge(idx);
      return;
    }
    this._leaf = idx;
    this._slotK = slotK ?? 0;
    this._enz = -1;
    this._docked = false;
    this._rackK = -1;
    this._pocketBead = null;
    this._bead = null;
    this._trayX = traySlot(this._slotK, 5, 68).x;
    this._begin(['leafIn']);
  }

  _tryEnz(enzIdx) {
    if (this.stage < S_ENZ || this._ph !== 'idle' || this._leaf < 0) return;
    this._enz = enzIdx;
    this._rackK = RACK.indexOf(enzIdx);
    this._trayX = this._rackK >= 0 ? traySlot(this._rackK, 5, 78).x : LAY.enz.x;
    this._pocketBead = null;
    this._bead = null;
    this._atp = false;
    this._begin(fits(this._leaf, enzIdx) ? ['tryEnz', 'dockEnz'] : ['tryEnz', 'noEnz']);
  }

  _tryBead(bead) {
    if (this.stage < S_BEAD || this._ph !== 'idle' || !this._docked) return;
    this._bead = bead;
    this._begin(takes(this._enz, bead) ? ['tryBead', 'seatBead'] : ['tryBead', 'noBead']);
  }

  _addAtp() {
    if (this.stage < S_BEAD || this._ph !== 'idle' || this._atp) return;
    this._begin(['coin']);
  }

  _charge() {
    if (this.stage < S_BEAD || this._ph !== 'idle' || !this._atp || !this._pocketBead) return;
    this._begin(['charge', 'lift']);
  }

  _batch() {
    if (this.stage !== S_MANY || this._ph !== 'idle') return;
    this._queue = [];
    for (let i = 0; i < TRNAS.length; i++) if (!this._charged[i]) this._queue.push(i);
    if (!this._queue.length) return;
    this._nextInQueue();
  }

  _nextInQueue() {
    const li = this._queue.shift();
    if (li == null) return;
    this._autoCharge(li);
  }

  /** The whole charge for one leaf, with the pocket that fits it: the repeat. */
  _autoCharge(li) {
    this._leaf = li;
    this._enz = enzymeFor(li).i;
    this._docked = true;
    this._rackK = -1;
    this._pocketBead = enzymeFor(li).bead;
    this._bead = this._pocketBead;
    this._atp = false;
    this._begin(['tryEnz', 'dockEnz', 'tryBead', 'seatBead', 'coin', 'charge', 'lift'], true);
  }

  _force() {
    if (this.stage !== S_MANY || this._ph !== 'idle') return;
    if (this._leaf < 0) this._leaf = this._nextLeaf();
    if (!this._docked) { this._enz = enzymeFor(this._leaf).i; this._docked = true; }
    this._pocketBead = null;
    this._bead = null;
    this._wrong = (TRNAS.find((t) => t.bead !== enzymeFor(this._leaf).bead) || TRNAS[0]).bead;
    this._begin(['force']);
  }

  // -- Controls --------------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st < S_LEAF) return true;
    if (id === 'leaf') return st !== S_LEAF;
    if (id === 'enz') return st !== S_ENZ;
    if (id === 'atp' || id === 'charge') return st !== S_BEAD;
    if (id === 'all' || id === 'force') return st !== S_MANY;
    return false;
  }

  isControlDisabled(id) {
    if (this._ph !== 'idle') return true;
    if (id === 'atp') return this._atp;
    if (id === 'charge') return !this._atp || !this._pocketBead;
    if (id === 'all') return this._charged.filter(Boolean).length >= TRNAS.length;
    return false;
  }

  getControlValue(id) {
    if (id === 'leaf') return this._leaf >= 0 && this._leaf < 5 ? String(this._leaf) : undefined;
    if (id === 'enz') return this._enz >= 0 ? String(this._enz) : undefined;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'leaf') this._pickLeaf(Number(value), Number(value));
    else if (id === 'enz') this._tryEnz(Number(value));
    else if (id === 'atp') this._addAtp();
    else if (id === 'charge') this._charge();
    else if (id === 'all') this._batch();
    else if (id === 'force') this._force();
    this.requestUiUpdate?.();
  }

  // -- Taps ------------------------------------------------------------------------

  pointerUp(p) {
    if (this._ph !== 'idle') return;
    if (this.stage >= S_LEAF && this._hitCoin(p)) { this._addAtp(); return; }
    // the enzyme itself is the button that charges
    if (this.stage === S_BEAD && this._atp && this._pocketBead
        && inBox(p, LAY.enz.x, LAY.enz.y - 20, 190, 200)) { this._charge(); return; }
    if (this.stage === S_LEAF || this.stage === S_MANY) {
      const items = this._trayItems();
      for (let k = 0; k < items.length; k++) {
        if (!inBox(p, items[k].x, items[k].y, 62, 108)) continue;
        this._pickLeaf(items[k].idx, k);
        return;
      }
    }
    if (this.stage === S_ENZ) {
      RACK.forEach((e, k) => {
        const s = traySlot(k, 5, 78);
        if (inBox(p, s.x, s.y, 82, 92)) this._tryEnz(e);
      });
    }
    if (this.stage === S_BEAD) {
      for (const it of this._trayItems()) {
        if (inBox(p, it.x, it.y, 48, 48)) { this._tryBead(it.idx); return; }
      }
    }
  }

  _hitCoin(p) {
    return inBox(p, LAY.coin.x, LAY.coin.y, 46, 46);
  }

  // -- Come to rest ----------------------------------------------------------------

  busy() {
    return this._ph !== 'idle';
  }

  // -- The tray, per beat ----------------------------------------------------------

  _leafItems() {
    const out = [];
    for (let i = 0; i < TRNAS.length && out.length < 5; i++) {
      if (this._charged[i] || i === this._leaf) continue;
      out.push({ x: traySlot(out.length, 5, 68).x, y: LAY.trayY, idx: i, kind: 'leaf' });
    }
    return out;
  }

  _trayItems() {
    if (this.stage === S_ENZ) {
      return RACK.map((e, k) => ({ x: traySlot(k, 5, 78).x, y: LAY.trayY, idx: e, kind: 'enz' }));
    }
    if (this.stage === S_BEAD && this._docked) {
      // _enz is an ENZYME index, not a leaf index: read the enzyme, do not map
      const want = this._docked ? CHARGERS[this._enz]?.bead : trnaAt(0).bead;
      return beadTray(want).map((b, k) => ({ x: traySlot(k, 5, 54).x, y: LAY.trayY, idx: b, kind: 'bead' }));
    }
    return this._leafItems();
  }

  _trayTitle() {
    if (this.stage === S_ENZ) return 'charging enzymes';
    if (this.stage === S_BEAD && this._docked) return 'beads';
    return this.stage === S_MANY ? 'leaves to charge' : 'clover leaves';
  }

  // -- Drawing ---------------------------------------------------------------------

  _leafView(t) {
    const s = LEAF_S;
    let x = LAY.leaf.x, y = LAY.leaf.y, ss = s;
    const u = Math.min(1, this._t / this._dur(this._ph || 'leafIn'));
    if (this._ph === 'leafIn') {
      const e = outBack(u);
      x = this._trayX + (LAY.leaf.x - this._trayX) * e;
      y = LAY.trayY + (LAY.leaf.y - LAY.trayY) * e;
    } else if (this._ph === 'lift') {
      const row = LAY.rec.x + 10 + (LAY.rec.w - 20) / 2;
      const ry = LAY.recRowY + this._leaf * LAY.recRowDy + 16;
      const e = u * u * (3 - 2 * u);
      x = LAY.leaf.x + (row - LAY.leaf.x) * e;
      y = LAY.leaf.y + (ry - LAY.leaf.y) * e;
      ss = s * (1 - 0.55 * e);
    }
    return { x, y, s: ss };
  }

  _enzView(t) {
    if (this._enz < 0) return null;
    const s = 1;
    let u = this._docked ? 1 : 0;
    if (this._ph === 'tryEnz') u = outBack(Math.min(1, this._t / this._dur('tryEnz')));
    else if (this._ph === 'noEnz') u = 1 - Math.min(1, this._t / this._dur('noEnz'));
    else if (this._ph === 'force') u = 1;
    const from = { x: this._trayX, y: LAY.trayY };
    const e = u * u * (3 - 2 * u);
    return {
      x: from.x + (LAY.enz.x - from.x) * e,
      y: from.y + (LAY.enz.y - from.y) * e,
      s: 1 + (0.5 - 1) * e,
      u,
    };
  }

  /** A dashed ring where a tray item used to be. */
  _emptySlot(ctx, c, x, y, r) {
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  /** True once the chosen enzyme has left its tray slot for the bench. */
  _lifted() {
    return this._enz >= 0 && (this._docked || this._ph === 'tryEnz' || this._ph === 'dockEnz');
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, LAY.shelfY);
    this._drawBench(ctx, c, t);
    this._drawTray(ctx, c, t);
    this._drawRecord(ctx, c, t);
    this._drawChips(ctx, c, t);
    drawKabir(ctx, c, 74, 72, 0.5, this._mood(), t);
    if (this._ph !== 'idle') this.requestUiUpdate?.();
  }

  _mood() {
    if (this._ph === 'noEnz' || this._ph === 'noBead' || this._ph === 'force') return 'oops';
    if (this._charged.filter(Boolean).length >= TRNAS.length) return 'proud';
    return 'think';
  }

  _drawBench(ctx, c, t) {
    const left = TRNAS.length - this._charged.filter(Boolean).length;
    drawCard(ctx, c, LAY.work.x, LAY.work.y, LAY.work.w, LAY.work.h);
    if (this.stage === S_LEAF || this._ph === 'leafIn') this._drawReadout(ctx, c, t);
    if (this._leaf < 0 && this._ph === 'idle' && this.stage >= S_LEAF) {
      if (left === 0) this._drawChain(ctx, c, t);
      else this._emptySlot(ctx, c, LAY.leaf.x, LAY.leaf.y, 44);
    }
    // the leaf on the pedestal
    if (this._leaf >= 0 && this._ph !== 'lift') {
      const v = this._leafView(t);
      const tr = trnaAt(this._leaf);
      const charged = !!this._charged[this._leaf];
      const shaking = this._ph === 'noEnz' || this._ph === 'noBead' || this._ph === 'force';
      const beadOn = this._ph === 'charge'
        ? null
        : (charged || this._ph === 'lift' ? tr.bead : null);
      drawLeaf(ctx, c, {
        x: v.x, y: v.y, s: v.s, t, anticodon: tr.anticodon, bead: beadOn,
        shake: shaking ? 2.5 : 0,
        mood: charged ? 'happy' : shaking ? 'worry' : 'calm',
        dim: this._ph === 'leafIn' && this._t < this._dur('leafIn') * 0.3,
      });
      if (this._ph === 'charge') {
        const e = Math.min(1, this._t / this._dur('charge'));
        const p2 = { x: LAY.enz.x, y: LAY.enz.y - 46 };
        const hk = { x: v.x + 40 * v.s, y: v.y - 68 * v.s };
        const q = 1 - (1 - e) * (1 - e);
        chainBead(ctx, c, tr.bead, p2.x + (hk.x - p2.x) * q, p2.y + (hk.y - p2.y) * q - 22 * Math.sin(Math.PI * q), 12);
      }
    }
    // the anticodon ring, while that is the part being read
    if (this.stage >= S_LEAF && this._leaf >= 0 && this._ph !== 'lift' && this.stage <= S_ENZ) {
      const v = this._leafView(t);
      const ly = v.y + 52 * v.s;
      ctx.save();
      ctx.beginPath();
      ctx.arc(v.x, ly, 40 * v.s, 0, Math.PI * 2);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    // the enzyme
    const ev = this._enzView(t);
    if (ev && ev.u > 0.02) {
      const flash = this._ph === 'force'
        ? Math.max(0, 1 - Math.abs(this._t / this._dur('force') - 0.45) * 4) : 0;
      drawEnzyme(ctx, c, {
        x: ev.x, y: ev.y, s: ev.s, t, grip: { x: LAY.loop.x, y: LAY.loop.y },
        lift: ev.u,
        open: this._docked && this.stage >= S_BEAD,
        pocket: this._pocketBead,
        flash,
        mood: this._ph === 'noEnz' || this._ph === 'noBead' || this._ph === 'force'
          ? 'squint' : this._docked ? 'happy' : 'calm',
      });
      // pocket 2 is lit while it is the part being worked on
      if (this.stage === S_BEAD && !this._pocketBead && this._ph === 'idle') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(LAY.enz.x, LAY.enz.y - 46, 30 + 1.5 * Math.sin(t * 5), 0, Math.PI * 2);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }
    // the coin
    if (this.stage >= S_BEAD && left > 0) {
      if (this._atp || this._ph === 'coin' || this._ph === 'charge') {
        const e = this._ph === 'coin' ? Math.min(1, this._t / this._dur('coin')) : 1;
        drawCoin(ctx, c, LAY.coin.x, LAY.coin.y - 30 + 30 * e, LAY.coin.r, this._ph === 'charge' ? 2 : 3,
          { adp: this._ph === 'charge' });
      } else {
        this._emptySlot(ctx, c, LAY.coin.x, LAY.coin.y, 20);
        if (this._ph === 'idle' && this._docked) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(LAY.coin.x, LAY.coin.y, 27 + 2 * Math.sin(t * 5), 0, Math.PI * 2);
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
      }
      pill(ctx, c, 'ATP', 446, 130, { bg: c.s2, size: 14 });
    }
    // the forced bead: pushed at the socket, refused, and thrown back
    if (this._ph === 'force') {
      const u = Math.min(1, this._t / this._dur('force'));
      const p0 = { x: 78, y: 322 }, p1 = { x: 236, y: 306 }, p2 = { x: LAY.enz.x, y: LAY.enz.y - 46 };
      const out = u < 0.45 ? ease(u / 0.45) : 1;
      const bx = qbez(p0, p1, p2, out).x, by = qbez(p0, p1, p2, out).y;
      if (u < 0.62) {
        chainBead(ctx, c, this._wrong, bx, by, 13);
      } else {
        const k = (u - 0.62) / 0.38;
        const back = qbez(p2, p1, { x: 40, y: 300 }, ease(k));
        chainBead(ctx, c, this._wrong, back.x, back.y, 13, { alpha: 1 - k });
      }
      if (u > 0.45 && u < 0.8) drawMark(ctx, c, LAY.enz.x, LAY.enz.y - 46, false, 15);
    }
    // the mark from the last move
    if (this._mark) {
      const p = popAt(this._mark.t, 0);
      if (p) pill(ctx, c, this._mark.text, LAY.work.x + LAY.work.w / 2, LAY.work.y + 22, { bg: this._mark.col, size: 14, ...p });
    }
  }

  /**
   * Beat 1's work card: the Lens held over the bottom loop. Three big tiles,
   * three question marks until a leaf is picked, then the letters it showed.
   */
  _drawReadout(ctx, c, t) {
    const cx = 344, cy = 172, r = 20;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.s7, 0.1);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    if (this._leaf >= 0) {
      codonRow(ctx, c, trnaAt(this._leaf).anticodon, cx, cy, 46, r);
    } else {
      ctx.save();
      for (let k = -1; k <= 1; k++) {
        rr(ctx, cx + k * 46 - r, cy - r, r * 2, r * 2, 9);
        ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.55);
        ctx.fill();
      }
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 22);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let k = -1; k <= 1; k++) ctx.fillText('?', cx + k * 46, cy);
      ctx.restore();
    }
    pill(ctx, c, 'anticodon', cx, 78, { bg: c.accent, size: 15 });
    pill(ctx, c, 'three letters', cx, 272, { bg: c.s5, size: 14 });
    if (this._leaf >= 0 && this._ph === 'idle') {
      const v = this._leafView(t);
      leader(ctx, cx - 68, cy + 52, v.x, v.y + 46 * v.s, alpha(c.accent, 0.85));
    }
  }

  /** All ten charged: the board's beads, joined up as the chain they spell. */
  _drawChain(ctx, c, t) {
    const codes = this._charged.filter(Boolean);
    const pitch = 40, y = 190, r = 15;
    const x0 = LAY.work.x + LAY.work.w / 2 - ((codes.length - 1) * pitch) / 2;
    ctx.save();
    ctx.strokeStyle = darken(c.stroke, 0.1);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0 - 14, y);
    ctx.lineTo(x0 + (codes.length - 1) * pitch + 14, y);
    ctx.stroke();
    ctx.restore();
    codes.forEach((b, i) => chainBead(ctx, c, b, x0 + i * pitch, y, r));
    const p = popAt(this.age, 0.3);
    if (p) pill(ctx, c, 'one chain, ten beads', LAY.work.x + LAY.work.w / 2, 120, { bg: c.good, size: 15, ...p });
    const q = popAt(this.age, 0.7);
    if (q) pill(ctx, c, 'the translators', LAY.work.x + LAY.work.w / 2, 250, { bg: c.s5, size: 15, ...q });
  }

  _drawTray(ctx, c, t) {
    cardWithTitle(ctx, c, LAY.tray, this._trayTitle(), { bg: c.s5 });
    const items = this._trayItems();
    const hold = this._ph === 'noEnz' || this._ph === 'noBead' || this._ph === 'force';
    for (const it of items) {
      if (it.kind === 'leaf') {
        if (it.idx === this._leaf && this._ph !== 'lift') { this._emptySlot(ctx, c, it.x, it.y, 26); continue; }
        const tr = trnaAt(it.idx);
        drawLeaf(ctx, c, {
          x: it.x, y: it.y, s: TRAY_LEAF_S, t, anticodon: tr.anticodon,
          bead: this._charged[it.idx], hook: false,
          mood: this._charged[it.idx] ? 'happy' : 'calm',
          shake: it.idx === this._leaf && hold ? 2.5 : 0,
          alpha: this._charged[it.idx] ? 0.75 : 1,
        });
        if (this._charged[it.idx]) drawMark(ctx, c, it.x + 30, it.y - 34, true, 8);
      } else if (it.kind === 'enz') {
        if (it.idx === this._enz && this._lifted()) { this._emptySlot(ctx, c, it.x, it.y, 26); continue; }
        drawEnzyme(ctx, c, {
          x: it.x, y: it.y, s: ENZ_S, t, mood: it.idx === this._enz ? 'happy' : 'calm',
          pocket: it.idx === this._enz ? this._pocketBead : null,
          open: it.idx === this._enz && this._docked && this.stage >= S_BEAD,
        });
        pill(ctx, c, CHARGERS[it.idx].tag, it.x, it.y + 56, {
          bg: it.idx === this._enz && this._docked ? c.good : c.labelMuted, size: 14,
        });
      } else {
        if (it.idx === this._pocketBead) { this._emptySlot(ctx, c, it.x, it.y, 16); continue; }
        chainBead(ctx, c, it.idx, it.x, it.y, 15);
      }
    }
    // the hint, until the beat's first move
    if (this._ph === 'idle' && !this._mark) {
      const msg = this._hint();
      if (msg) {
        pill(ctx, c, msg, LAY.tray.x + LAY.tray.w - 96, LAY.tray.y + 20, {
          bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5),
        });
      }
    }
  }

  _hint() {
    if (this.stage === S_LEAF) return this._leaf < 0 ? 'tap a clover leaf' : 'read the three letters';
    if (this.stage === S_ENZ) return !this._docked ? 'try an enzyme' : 'that one takes it';
    const left = TRNAS.length - this._charged.filter(Boolean).length;
    if (this.stage === S_BEAD) {
      if (this._leaf < 0) return left ? `tap a leaf: ${left} to go` : 'all ten charged';
      if (!this._pocketBead) return 'try a bead';
      if (!this._atp) return 'add a coin';
      return 'tap the enzyme';
    }
    return left ? `tap a leaf: ${left} to go` : 'all ten charged';
  }

  _drawRecord(ctx, c, t) {
    cardWithTitle(ctx, c, LAY.rec, 'the ten');
    for (let i = 0; i < TRNAS.length; i++) {
      const tr = TRNAS[i];
      const y = LAY.recRowY + i * LAY.recRowDy;
      drawRow(ctx, c, LAY.rec.x + 10, y, LAY.rec.w - 20, 32, {
        filled: !!this._charged[i], codon: tr.codon, bead: tr.bead, right: true,
      });
    }
  }

  _drawChips(ctx, c, t) {
    let x = 660;
    const done = this._charged.filter(Boolean).length;
    const m = pill(ctx, c, `mistakes ${this._mistakes}`, x, LAY.chipsY, {
      bg: this._mistakes ? c.bad : c.labelMuted, size: 14, align: 'right',
    });
    x -= m.w + 8;
    pill(ctx, c, `charged ${done} of ${TRNAS.length}`, x, LAY.chipsY, {
      bg: done ? c.good : c.labelMuted, size: 14, align: 'right',
    });
    const tag = this.stage >= S_LEAF
      ? (this._docked && this._pocketBead ? 'hook: the bead' : TAG[this.stage])
      : 'the translators';
    pill(ctx, c, tag, 112, LAY.chipsY, { bg: c.s3, size: 15, align: 'left' });
  }
}
