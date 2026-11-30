/**
 * CarbonZigzagScene-labelled - blk-l02-02-04-s03 (explain). The four directions
 * of carbon, then the chain they make: four bonds at four corners, a corner of
 * 109 and never 180, and the spare directions that make branches and rings.
 *
 * Beats (splitSteps counts 4):
 *   0 Four    - methane: four shared pairs at four corners; the six angles are
 *               the bond angle, all 109.
 *   1 Chain   - five carbons in a row. Turn the corner dial: 109 is what carbon
 *               makes; 120 and 180 are what two and three groups make, and the
 *               sim marks both.
 *   2 Spare   - the same spare corners making a branch and closing into a ring.
 *   3 Rule    - four bonds at four corners, 109 at every one.
 *
 * Canvas: molecules rebuilt in front of the learner as the corner changes;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, font } from '../shared/StoryKit.js';
import {
  ZMol, viewMol, drawMol, drawBench, drawCard, drawPair, drawSpare, drawChainLine,
  TET_TEXT,
} from './ZigzagKit.js';
import { BOND_KJ } from '../shared/CarbonKit.js';

const S_FOUR = 0, S_CHAIN = 1, S_SPARE = 2, S_RULE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_FOUR, dwellMs: null }],
  [{ idx: S_CHAIN, dwellMs: null }],
  [{ idx: S_SPARE, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
];

const TABLE_Y = 452;
const CARD = { x: 14, y: 12, w: 200 };
// The model sits to the right of the readout card, never under it.
const BOX = { cx: 450, cy: 264, hw: 218, hh: 116 };
const GALLERY = [
  { kind: 'chain', label: 'chain', x: 148 },
  { kind: 'branch', label: 'branch', x: 348 },
  { kind: 'ring', label: 'ring', x: 548 },
];
const CORNERS = [
  { value: '109', label: `${TET_TEXT}, real`, text: 'four groups', good: true },
  { value: '120', label: '120', text: '120: three groups', good: false },
  { value: '180', label: '180', text: '180: two groups', good: false },
];
const SETTLE_S = 0.6;

export class CarbonZigzagSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Carbon makes four shared pairs, one in each direction of a tetrahedron, and the angle between any two of them is ' +
    'the bond angle: 109 degrees. Five carbons in a row do not make a straight line, because the two neighbours of ' +
    'each carbon sit 109 degrees apart and not 180. Turn the corner dial: at 120 or 180 the sim marks the corner as ' +
    'one this carbon does not make: those angles need three groups or two, and it has four. The spare corners make hydrogens, ' +
    'more carbons, branches and rings.';

  static CONTROLS = [
    { type: 'select', id: 'pairs', label: 'Shared pairs:', options: [
      { value: 'on', label: 'shown' }, { value: 'off', label: 'hidden' },
    ] },
    { type: 'select', id: 'corner', label: 'Chain corner:', options: CORNERS.map((c) => ({ value: c.value, label: c.label })) },
    { type: 'select', id: 'show', label: 'Show:', options: GALLERY.map((g) => ({ value: g.kind, label: g.label })) },
  ];

  constructor(container, config) {
    super(container, config);
    this._mol = new ZMol();
    this._skels = GALLERY.map((g) => {
      const m = new ZMol().skeleton(g.kind);
      // The tetrahedral basis is cached the first time a skeleton is drawn. Doing
      // it here means the gallery's model state does not depend on which beats
      // the learner happened to walk through before this one.
      m.c.forEach((_, i) => m.basis(i));
      return m;
    });
    this._pairs = 'on';
    this._corner = 109;
    this._show = 'chain';
    this._moving = false;
    this._v = null;
    this._seen = {};
  }

  enter(stage) {
    // Every time the model is stamped is this beat's own age, never the scene
    // clock: a build launched on one beat has to arrive the same way whether the
    // learner walked here or the lesson resumed straight onto this beat.
    const now = this.age;
    if (stage === S_RULE) this._corner = 109;      // this beat states the rule
    this._mol.reset();
    this._lastBorn = now;
    this._seen = {};
    if (stage === S_FOUR) {
      for (let k = 0; k < 4; k++) this._mol.addH(0, now + 0.1 * k);
    } else {
      this._chain(this._corner, now);
    }
  }

  /** A flat five-carbon chain with corners of theta degrees, easing into place. */
  _chain(theta, now) {
    const old = this._mol.c.map((C) => ({ ...C.p }));
    const first = !this._mol.c.length;
    this._mol.chainFlat(5, theta);
    this._mol.c.forEach((C, i) => {
      if (first) return;
      C.from = old[Math.min(i, old.length - 1)];
      C.born = now + 0.05 * i;
    });
    this._v = null;
  }

  isControlHidden(id) {
    if (id === 'pairs') return this.stage !== S_FOUR;
    if (id === 'corner') return this.stage !== S_CHAIN && this.stage !== S_RULE;
    if (id === 'show') return this.stage !== S_SPARE;
    return true;
  }

  isControlDisabled() { return this.busy(); }

  getControlValue(id) {
    if (id === 'pairs') return this._pairs;
    if (id === 'corner') return String(this._corner);
    if (id === 'show') return this._show;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pairs') this._pairs = String(value);
    else if (id === 'show') {
      this._show = String(value);
      if (!this._seen[this._show]) { this._seen[this._show] = true; this.requestUiUpdate?.(); }
    } else if (id === 'corner') {
      const th = Number(value);
      if (th === this._corner) return;
      this._corner = th;
      this._chain(th, this.age);
      if (th !== 109 && !this._seen[th]) { this._seen[th] = true; this.celebrate(BOX.cx, BOX.cy - 60, 22); }
    }
    this.requestUiUpdate?.();
  }

  _view(m, box) {
    return viewMol(m, { yaw: this.stage === S_FOUR ? 0.62 : 0, pitch: this.stage === S_FOUR ? 0.4 : 0, box, now: this.age });
  }

  update(d) {
    let moving = false;
    for (const C of this._mol.c) if (this.age - C.born < SETTLE_S) moving = true;
    for (const H of this._mol.live()) if (this.age - H.born < SETTLE_S) moving = true;
    this._moving = moving;
  }

  busy() { return this._moving; }

  /** True once the balls have stopped arriving, so a chip beside one holds still. */
  _atRest() { return this._mol.c.every((C) => this.age - C.born > 0.55); }

  draw(ctx, c, t) {
    drawBench(ctx, c, TABLE_Y);
    const st = this.stage;
    if (st === S_SPARE) this._drawGallery(ctx, c, t);
    else this._drawMolecule(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** Methane on the first beat, the flat chain on the others. */
  _drawMolecule(ctx, c, t) {
    const st = this.stage;
    const m = this._mol;
    const v = this._view(m, BOX);
    this._v = v;
    if (m.c.length >= 3) drawChainLine(ctx, c, v.c.map((q) => ({ x: q.x, y: q.y })), c.accent);
    drawMol(ctx, c, v, {});
    if (st === S_FOUR) {
      if (this._pairs === 'on') {
        const C0 = v.carbonAt(0);
        let top = null;
        for (const h of v.h) {
          const p = v.carbonAt(h.src.c);
          if (!p) continue;
          drawPair(ctx, c, p.x, p.y, h.x, h.y, c.warning);
          const mid = { x: (p.x + h.x) / 2, y: (p.y + h.y) / 2 };
          if (!top || mid.y < top.y) top = mid;
        }
        // The chip holds still while the balls arrive; only its leader follows.
        if (top) {
          const lx = 300, ly = 100;
          leaderTo(ctx, c, lx + 60, ly + 12, top.x, top.y, c.warning);
          pill(ctx, c, 'one shared pair', lx, ly, { bg: c.warning, size: 15 });
        }
      }
      // All six angles, and the readout that says what they are.
      const C0 = v.carbonAt(0);
      if (C0 && m.c[0].nb.length === 4) {
        const nb = m.c[0].nb;
        const pts = nb.map((e) => v.at({ x: m.c[0].p.x + e.d.x * (v.rC + 2), y: m.c[0].p.y + e.d.y * (v.rC + 2), z: m.c[0].p.z + e.d.z * (v.rC + 2) }));
        for (let a = 0; a < nb.length; a++) {
          for (let b = a + 1; b < nb.length; b++) {
            arc(ctx, c, C0.x, C0.y, v.rC + 30, dir(C0, pts[a]), dir(C0, pts[b]), c.good, 2.5);
          }
        }
      }
      drawCard2(ctx, c, CARD.x, CARD.y, CARD.w, 'the bond angle', m.measure(), 109, 'angles');
      return;
    }
    // The chain: the corner the carbon makes, drawn true.
    const meas = m.measure();
    drawCard2(ctx, c, CARD.x, CARD.y, CARD.w, 'the corner it makes', meas, this._corner, 'corners');
    const col = this._corner === 109 ? c.good : c.bad;
    const mids = [];
    for (let i = 1; i < m.c.length - 1; i++) {
      const C = v.carbonAt(i);
      if (!C) continue;
      const d = m.ccDirs(i);
      if (d.length !== 2) continue;
      const p = v.at({ x: m.c[i].p.x + d[0].x * (v.rC + 2), y: m.c[i].p.y + d[0].y * (v.rC + 2), z: 0 });
      const q = v.at({ x: m.c[i].p.x + d[1].x * (v.rC + 2), y: m.c[i].p.y + d[1].y * (v.rC + 2), z: 0 });
      const a0 = dir(C, p), a1 = dir(C, q);
      arc(ctx, c, C.x, C.y, v.rC + 22, a0, a1, col, 3);
      mids.push({ a: (a0 + a1) / 2, C });
    }
    if (st === S_RULE) {
      // The claim, on every corner at once.
      pill(ctx, c, `${TET_TEXT}\u00b0 at every corner`, BOX.cx, 104, { bg: col, size: 15 });
    } else if (mids.length && this._atRest()) {
      const { a, C } = mids[0];
      pill(ctx, c, `${Math.round(this._corner)}\u00b0`, C.x + Math.cos(a) * (v.rC + 50), C.y + Math.sin(a) * (v.rC + 50), { bg: col, size: 15 });
    }
  }

  /** The three shapes the spare corners make. */
  _drawGallery(ctx, c, t) {
    GALLERY.forEach((g, k) => {
      const m = this._skels[k];
      const hot = this._show === g.kind;
      const box = { cx: g.x, cy: hot ? 244 : 252, hw: 96, hh: hot ? 92 : 78 };
      const v = this._view(m, box);
      drawSpare(ctx, c, v, m, mix(c.bgSurface, c.accent, hot ? 0.75 : 0.4));
      drawMol(ctx, c, v, {});
      pill(ctx, c, g.label, g.x, 356, { bg: hot ? c.accent : c.labelMuted, size: 15 });
      if (hot) pill(ctx, c, `${m.c.length} carbons`, g.x, 388, { bg: c.labelMuted, size: 14 });
    });
  }

  _drawChips(ctx, c, t) {
    const st = this.stage;
    const m = this._mol;
    if (st === S_FOUR) {
      pill(ctx, c, 'one carbon, four shared pairs', BOX.cx, 66, { bg: c.accent, size: 15 });
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'four directions, in three dimensions', BOX.cx, 404, { bg: c.good, size: 15, ...q });
      return;
    }
    if (st === S_CHAIN) {
      pill(ctx, c, 'carbon, four partners: 109', BOX.cx, 66, { bg: c.good, size: 15 });
      if (this._corner !== 109) {
        const row = CORNERS.find((k) => k.value === String(this._corner));
        const q = popAt(this.age, 0.3);
        if (q) pill(ctx, c, row.text, BOX.cx, 104, { bg: c.bad, size: 15, ...q });
        if (m.c.length >= 2) {
          const a = this._v.c[0], b = this._v.c[this._v.c.length - 1];
          if (a && b) {
            ctx.save();
            ctx.strokeStyle = c.bad;
            ctx.lineWidth = 3;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            ctx.restore();
          }
        }
      } else {
        pill(ctx, c, 'the chain zigzags', BOX.cx, 104, { bg: c.accent, size: 15 });
      }
      pill(ctx, c, 'five carbons', 130, TABLE_Y + 34, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (st === S_SPARE) {
      pill(ctx, c, 'every carbon still has spare corners', 340, 66, { bg: c.accent, size: 15 });
      const q = popAt(this.age, 0.5), q2 = popAt(this.age, 1.0), q3 = popAt(this.age, 1.5);
      // Chained by measured width, so a longer label never crowds its neighbour.
      let x = 26;
      if (q) x += pill(ctx, c, 'hydrogen or carbon', x, 430, { bg: c.labelMuted, size: 14, align: 'left', ...q }).w + 10;
      if (q2) x += pill(ctx, c, `C-C bond: ${BOND_KJ["C-C"]} kJ/mol`, x, 430, { bg: c.good, size: 14, align: 'left', ...q2 }).w + 10;
      if (q3) pill(ctx, c, 'Book IV is built on this', x, 430, { bg: c.warning, size: 14, align: 'left', ...q3 });
      return;
    }
    // S_RULE
    pill(ctx, c, 'four bonds, four corners', BOX.cx, 66, { bg: c.accent, size: 15 });
    const q = popAt(this.age, 0.6);
    if (q) pill(ctx, c, 'the angle at each carbon: 109, not 180', BOX.cx, 404, { bg: c.good, size: 15, ...q });
  }
}

/** How many groups round a carbon have to make the corner the dial is showing. */
function groupsFor(corner) { return corner >= 180 ? 2 : corner >= 120 ? 3 : 4; }

/** The corner readout card: the number, how many corners, and what makes them. */
function drawCard2(ctx, c, x, y, w, title, meas, corner, countLabel) {
  drawCard(ctx, c, x, y, w, 156);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 14, y + 18);
  ctx.fillStyle = Math.abs(corner - 109) < 0.5 ? c.good : c.bad;
  ctx.font = font(c, 800, 32, true);
  ctx.fillText(`${Math.round(corner)}\u00b0`, x + 14, y + 52);
  // The row has to follow the dial: a 120 corner needs three groups and a 180
  // corner two, so leaving it at 4 puts the card against the chip beside it.
  const rows = [[countLabel, String(meas.n)], ['groups at each', String(groupsFor(corner))]];
  // At 180 the chain is not a chain carbon makes at all, so it drops the bond row.
  if (corner < 180) rows.push(['C-C bonds', 'strong']);
  let yy = y + 90;
  for (const [label, text] of rows) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 14, yy);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 14, yy);
    yy += 22;
  }
  return 156;
}

/** A dashed leader from a chip to the thing it names. */
function leaderTo(ctx, c, x1, y1, x2, y2, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(x2, y2, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

/** The arc between two screen directions, the short way round. */
function arc(ctx, c, x, y, r, a0, a1, col, w) {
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

/** The screen direction from one point to another. */
function dir(from, to) { return Math.atan2(to.y - from.y, to.x - from.x); }
