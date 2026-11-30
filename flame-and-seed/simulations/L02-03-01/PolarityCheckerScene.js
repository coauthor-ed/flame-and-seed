/**
 * PolarityCheckerScene - blk-l02-03-01-s02 (observe). Walk the Polarity Checker's
 * list of nine bonds, sort them into the three piles, then find the pull difference
 * that separates a fair share from a lopsided one.
 *
 * Beats (the slide's four blocks, splitSteps() counts 4):
 *   0 Lens    - the shared cloud is a blurry oval that stretches toward the stronger
 *               puller; the pull scores are the real ones from the table; the deltas
 *               are only labels.
 *   1 List    - for each bond, write down the pull difference and whether the cloud is
 *               centred, leaning or all the way across. Tap a row, or use the Bond
 *               select; the record fills in one row at a time.
 *   2 Sort    - sort the nine bond chips into fair, lopsided and stolen. Tap a chip to
 *               pick it up, then tap a pile. Nothing is marked right or wrong until
 *               all nine are in.
 *   3 Rule    - drag the gate along the pull-difference line. It is right when no bond
 *               is on the wrong side of it.
 *
 * Canvas: the cloud slides and stretches between two reaching atoms, the share bar
 * refills, the gate glides; all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, font, mix, alpha, stadium, drawCardBox, drawMiniTable, drawShelf,
  drawBench, drawCloudBond, drawShareBar, drawRuleLine, gateMisses,
  BONDS, PILES, bondKey, bondOpts, findBond, diff, pileOf, pileCol, polCol, en,
  leanFor, cloudWord,
} from './PolarityKit.js';

const S_LENS = 0, S_LIST = 1, S_SORT = 2, S_RULE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_LIST, dwellMs: null }],
  [{ idx: S_SORT, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
];

const L = {
  ax0: 150, ax1: 530, ay: 118,
  bar: { x: 140, y: 206, w: 280 },
  rec: { x: 288, y: 240, w: 376, h: 264, head: 30, row: 25 },
  table: { x: 16, y: 240, w: 264, h: 206 },
  tray: { y: 244 },
  pile: { y: 318, h: 138, w: 208, xs: [16, 232, 448], head: 340, row: 372, pitch: 28, zone: [356, 86] },
  line: { x: 16, y: 246, w: 648, h: 258, x0: 60, x1: 620, ay: 396 },
};
const GATE_START = 0.95, GATE_STEP = 0.05, PULL_SPAN = 2.6;

export class PolarityCheckerScene extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Nine bonds on the Polarity Checker list. Each bond has two atoms pulling with the scores from the table, ' +
    'and the gap between the scores decides the shared cloud: under about 0.4 apart the cloud sits centred and ' +
    'each atom gets its fair half, between 0.4 and 1.7 it leans toward the stronger puller and the far end gets ' +
    'less than its half, and at 1.7 or more the pair is stolen and ions form. Hydrogen-hydrogen, carbon-hydrogen ' +
    'and carbon-carbon are fair; oxygen-hydrogen, nitrogen-hydrogen, carbon-oxygen and carbon-chlorine are ' +
    'lopsided; sodium-chlorine and lithium-fluorine are stolen.';

  static CONTROLS = [
    { type: 'select', id: 'bond', label: 'Bond:', options: bondOpts() },
    // A Pauling pull difference, not a percentage: suffix '' stops the player
    // printing its default '%' beside the canvas chip that reads "gate at 0.40".
    { type: 'slider', id: 'gate', label: 'fair / lopsided boundary', min: 0.05, max: 1.6, step: GATE_STEP, value: GATE_START, suffix: '' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bond = 'O-H';
    this._seen = {};
    this._piles = { fair: [], lean: [], stole: [] };
    this._held = null;
    this._land = {};
    this._cw = {};
    this._lean = 0;
    this._leanTo = 0;
    this._gate = GATE_START;
    this._gateShown = GATE_START;
    this._found = -1;
    this._recordAt = -1;
    this._allInAt = -1;
    this._fired = { record: false, sort: false };
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          for (const [rx, ry, a] of [[22, 15, 0.3], [15, 10, 0.55], [8, 6, 0.95]]) {
            g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
            g.fillStyle = alpha(c.warning, a); g.fill();
          }
        },
        text: 'the shared cloud: a blurry oval', sub: 'electrons have no edges' },
      { icon: (g, x, y) => { rr(g, x - 19, y - 9, 38, 18, 9); g.fillStyle = c.s2; g.fill(); },
        text: 'pull scores: the real ones, I.5' },
      { icon: (g, x, y) => { pill(g, c, '\u03b4\u2212', x, y, { bg: c.s1, size: 14 }); },
        text: 'partial charges: a label only', sub: 'nothing to touch' },
    ];
  }

  // -- Model ---------------------------------------------------------------------------------

  get _b() { return findBond(this._bond); }
  get _tray() { return BONDS.filter((b) => !this._inAPile(bondKey(b))); }
  get _written() { return BONDS.filter((b) => this._seen[bondKey(b)]).length; }
  get _misses() { return gateMisses(this._gate); }

  _inAPile(key) { return PILES.some((p) => this._piles[p.id].includes(key)); }
  /** A pile is right when every bond that belongs in it is in it. */
  _pileRight(p) { return BONDS.every((b) => pileOf(diff(b)) !== p.id || this._piles[p.id].includes(bondKey(b))); }
  _wrongPiles() { return PILES.filter((p) => !this._pileRight(p)).length; }

  enter() { this._leanTo = leanFor(this._b); }

  pick(key) {
    if (!findBond(key)) return;
    this._bond = key;
    this._leanTo = leanFor(this._b);
    this._seen[key] = true;
    if (this._written === BONDS.length && !this._fired.record) {
      this._fired.record = true;
      this._recordAt = this.clock;
      this.celebrate(L.rec.x + L.rec.w / 2, 300, 22);
    }
  }

  drop(pileId) {
    const key = this._held;
    this._held = null;
    if (!key) return;
    for (const p of PILES) this._piles[p.id] = this._piles[p.id].filter((k) => k !== key);
    this._piles[pileId].push(key);
    this._land[key] = this.clock;
    if (this._tray.length === 0 && this._allInAt < 0) this._allInAt = this.clock;
    if (this._tray.length === 0 && this._wrongPiles() === 0 && !this._fired.sort) {
      this._fired.sort = true;
      this.celebrate(L.pile.xs[1] + L.pile.w / 2, 380, 24);
    }
  }

  setGate(v) {
    this._gate = Math.round(Math.max(0.05, Math.min(1.6, v)) / GATE_STEP) * GATE_STEP;
    // Latch on the data, not on the constant. 0.40 is the conventional line, but
    // no bond sits between 0.35 and 0.61, so a gate anywhere in 0.35 to 0.60
    // sorts the nine just as well and is just as right an answer.
    if (this._misses === 0 && this._found < 0) {
      this._found = 0;
      this.celebrate(L.line.x0 + (this._gate / PULL_SPAN) * (L.line.x1 - L.line.x0), L.line.ay - 40, 26);
    }
  }

  // -- Controls -------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    return id === 'gate' && this.stage !== S_RULE;
  }
  getControlValue(id) {
    if (id === 'bond') return this._bond;
    if (id === 'gate') return this._gate;
    return undefined;
  }
  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'bond') this.pick(value);
    else if (id === 'gate') this.setGate(Number(value));
    this.requestUiUpdate?.();
  }

  // -- Pointer --------------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_SORT) return this._sortTap(p);
    if (this.stage === S_LIST) {
      const r = L.rec;
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y + r.head && p.y <= r.y + r.h) {
        const i = Math.floor((p.y - r.y - r.head) / r.row);
        if (i >= 0 && i < BONDS.length) this.pick(bondKey(BONDS[i]));
      }
      return;
    }
    if (this.stage === S_RULE && p.y > L.line.ay - 96 && p.y < L.line.ay + 40
        && p.x > L.line.x0 - 30 && p.x < L.line.x1 + 30) {
      this.setGate(((p.x - L.line.x0) / (L.line.x1 - L.line.x0)) * PULL_SPAN);
    }
  }

  _sortTap(p) {
    for (let i = 0; i < PILES.length; i++) {
      const x = L.pile.xs[i];
      if (p.x >= x && p.x <= x + L.pile.w && p.y >= L.pile.y && p.y <= L.pile.y + L.pile.h) {
        this.drop(PILES[i].id);
        return;
      }
    }
    for (const [key, s] of Object.entries(this._slots())) {
      if (s.pile) continue;
      if (p.x >= s.x - 4 && p.x <= s.x + s.w + 4 && Math.abs(p.y - s.y) < 20) {
        this._held = this._held === key ? null : key;
        if (this._held) this.pick(key);
        return;
      }
    }
  }

  /** Where every chip on the sorting board sits right now: key -> { x, y, w, pile }. */
  _slots() {
    const out = {};
    let x = 20;
    for (const b of this._tray) {
      const key = bondKey(b), w = this._chipW(key);
      out[key] = { x, y: L.tray.y, w };
      x += w + 7;
    }
    PILES.forEach((p, i) => {
      const cx = L.pile.xs[i];
      let px = cx + 10, row = 0;
      for (const key of this._piles[p.id]) {
        const w = this._chipW(key);
        if (px + w > cx + L.pile.w - 8) { px = cx + 10; row += 1; }
        out[key] = { x: px, y: L.pile.row + row * L.pile.pitch, w, pile: p.id };
        px += w + 5;
      }
    });
    return out;
  }

  /** Chip width, measured once per draw against the real font. */
  _chipW(key) { return this._cw[key] ?? key.length * 8.5 + 24; }

  // -- Frame ----------------------------------------------------------------------------------

  update(d) {
    this._lean += (this._leanTo - this._lean) * Math.min(1, d * 3.2);
    this._gateShown += (this._gate - this._gateShown) * Math.min(1, d * 4);
    if (this._found >= 0) this._found += d;
  }

  busy() {
    return Math.abs(this._leanTo - this._lean) > 0.002 || Math.abs(this._gate - this._gateShown) > 0.004;
  }

  draw(ctx, c, t) {
    drawBench(ctx, c);
    ctx.font = font(c, 800, 15);
    for (const b of BONDS) this._cw[bondKey(b)] = ctx.measureText(bondKey(b)).width + 24;
    const b = this._b;
    const st = this.stage;
    drawCloudBond(ctx, c, b.a, b.b, this._lean, t, { x0: L.ax0, x1: L.ax1, y: L.ay });
    drawShareBar(ctx, c, L.bar.x, L.bar.y, L.bar.w, this._lean, b.a, b.b);
    if (st === S_LENS) return;
    // The two readouts the stub names: the pull difference, and where the cloud sits.
    pill(ctx, c, `pull difference ${diff(b).toFixed(2)}`, 16, 30, { bg: c.s2, size: 15, align: 'left' });
    pill(ctx, c, cloudWord(this._leanTo), 664, 30, { bg: c.warning, size: 15, align: 'right' });
    if (st === S_SORT) {
      pill(ctx, c, this._tray.length === 0 ? 'all nine in' : `${this._tray.length} left to sort`, 340, 30,
        { bg: this._tray.length === 0 ? c.good : c.accent, size: 15 });
      this._drawSort(ctx, c, t);
    } else {
      const pid = pileOf(diff(b));
      pill(ctx, c, PILES.find((q) => q.id === pid).name, 340, 30, { bg: pileCol(c, pid), size: 15 });
      if (st === S_LIST) this._drawList(ctx, c, t);
      else this._drawRule(ctx, c, t);
    }
  }

  /** Beat 1: the table on the wall with the two atoms lit, and the written-down record. */
  _drawList(ctx, c, t) {
    const T = L.table;
    const b = this._b;
    drawCardBox(ctx, c, T.x, T.y, T.w, T.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('the table on the wall', T.x + 12, T.y + 14);
    pill(ctx, c, `${b.a} ${en(b.a).toFixed(2)}`, T.x + 12, T.y + 36, { bg: polCol(c, b.a), size: 14, align: 'left' });
    pill(ctx, c, `${b.b} ${en(b.b).toFixed(2)}`, T.x + 100, T.y + 36, { bg: polCol(c, b.b), size: 14, align: 'left' });
    drawMiniTable(ctx, c, T.x + 12, T.y + 52, { s: 32, sel: [b.a, b.b] });
    drawShelf(ctx, c, T.x - 4, T.x + T.w + 4, T.y + T.h + 4);
    const R = L.rec;
    drawCardBox(ctx, c, R.x, R.y, R.w, R.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('your record', R.x + 14, R.y + 15);
    pill(ctx, c, `${this._written} of ${BONDS.length}`, R.x + R.w - 14, R.y + 15,
      { bg: c.labelMuted, size: 14, align: 'right' });
    BONDS.forEach((bb, i) => {
      const ry = R.y + R.head + i * R.row;
      const key = bondKey(bb);
      if (key === this._bond) {
        rr(ctx, R.x + 6, ry + 2, R.w - 12, R.row - 4, 8);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.22);
        ctx.fill();
      }
      const done = !!this._seen[key];
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(key, R.x + 16, ry + R.row / 2);
      ctx.textAlign = 'right';
      ctx.fillText(done ? diff(bb).toFixed(2) : '-', R.x + 170, ry + R.row / 2);
      ctx.fillText(done ? cloudWord(leanFor(bb)) : '-', R.x + R.w - 16, ry + R.row / 2);
    });
    if (this._written < BONDS.length) {
      pill(ctx, c, 'tap a row, or pick a bond', 148, 498,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const q = popAt(this.clock - this._recordAt, 0);
      if (q) pill(ctx, c, 'all nine written down', 148, 498, { bg: c.good, size: 15, ...q });
    }
  }

  /** Beat 2: the tray of nine bond chips and the three piles. */
  _drawSort(ctx, c, t) {
    const slots = this._slots();
    const allIn = this._tray.length === 0;
    for (const bb of this._tray) {
      const key = bondKey(bb), s = slots[key];
      if (!s) continue;
      const held = this._held === key;
      const box = pill(ctx, c, key, s.x + s.w / 2, s.y, { bg: held ? c.accent : c.labelMuted, size: 15 });
      if (held) {
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        stadium(ctx, box.x0 - 4, box.y0 - 3, box.w + 8, box.h + 6);
        ctx.stroke();
      }
    }
    pill(ctx, c, this._held ? 'now tap a pile' : 'tap a chip, then a pile', 340, 292,
      { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    PILES.forEach((p, i) => {
      const x = L.pile.xs[i];
      const keys = this._piles[p.id];
      const right = this._pileRight(p);
      drawCardBox(ctx, c, x, L.pile.y, L.pile.w, L.pile.h);
      // A dashed landing zone, so an empty pile still shows where chips go.
      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = alpha(c.labelMuted, 0.35);
      rr(ctx, x + 8, L.pile.zone[0], L.pile.w - 16, L.pile.zone[1], 9);
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, p.name, x + 70, L.pile.head, { bg: pileCol(c, p.id), size: 15 });
      pill(ctx, c, String(keys.length), x + 152, L.pile.head, { bg: c.labelMuted, size: 14 });
      if (allIn) this._mark(ctx, c, x + 188, L.pile.head, right);
      for (const key of keys) {
        const s = slots[key];
        if (!s) continue;
        pill(ctx, c, key, s.x + s.w / 2, s.y, { bg: c.labelMuted, size: 15 });
        if (allIn && !right) {
          ctx.strokeStyle = c.bad;
          ctx.lineWidth = 2.5;
          stadium(ctx, s.x - 3, s.y - 16, s.w + 6, 32);
          ctx.stroke();
        }
        const land = this._land[key];
        if (land != null && this.clock - land < 0.35) {
          const u = (this.clock - land) / 0.35;
          ctx.strokeStyle = alpha(c.good, 1 - u);
          ctx.lineWidth = 3;
          stadium(ctx, s.x - 3 - u * 6, s.y - 16 - u * 6, s.w + 6 + u * 12, 32 + u * 12);
          ctx.stroke();
        }
      }
    });
    if (allIn) {
      const n = this._wrongPiles();
      const q = popAt(this.clock - this._allInAt, 0.25);
      if (q) {
        pill(ctx, c, n === 0 ? 'all three piles right' : `${n} pile${n === 1 ? '' : 's'} to fix`,
          340, 482, { bg: n === 0 ? c.good : c.warning, size: 15, ...q });
      }
    }
  }

  /** A tick or a cross on a pile header, once every bond is in. */
  _mark(ctx, c, x, y, right) {
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = right ? c.good : c.bad;
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (right) { ctx.moveTo(x - 5, y); ctx.lineTo(x - 1.5, y + 4); ctx.lineTo(x + 5.5, y - 4); }
    else { ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); }
    ctx.stroke();
  }

  /** Beat 3: the pull-difference line and the gate the learner has to place. */
  _drawRule(ctx, c, t) {
    const G = L.line;
    drawCardBox(ctx, c, G.x, G.y, G.w, G.h);
    pill(ctx, c, 'fair . lopsided', G.x + 12, G.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'stolen at 1.7', G.x + G.w - 12, G.y + 18,
      { bg: c.s6, size: 14, align: 'right' });
    if (this._found < 0) {
      pill(ctx, c, `gate at ${this._gate.toFixed(2)}  .  drag me`, 340, G.y + 18,
        { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const q = popAt(this._found, 0.1);
      if (q) pill(ctx, c, 'fair: under 0.4 apart', 340, G.y + 18, { bg: c.good, size: 14, ...q });
    }
    drawRuleLine(ctx, c, { x0: G.x0, x1: G.x1, y: G.ay, gate: this._gateShown, t });
    // The count stays live after the reveal, so dragging off the answer shows
    // the gate going wrong again instead of freezing on a stale "correct".
    const n = this._misses;
    pill(ctx, c, n === 0 ? 'none on the wrong side' : `${n} bond${n === 1 ? '' : 's'} on the wrong side`,
      340, G.y + G.h - 26, { bg: n === 0 ? c.good : c.warning, size: 15 });
  }
}
