/**
 * FoldItGridScene-labelled - blk-l04-05-03-s03 (explain). One folded chain, and the
 * four pulls that put it there, taken one paragraph at a time: the water squeezing
 * the oily beads into the middle, the charges pairing, the backbone hydrogen bonds
 * that make helices and sheets, and the sulphur bridge that staples the fold.
 *
 * Beats (splitSteps() counts 7):
 *   0 Four pulls - the list, and the chain they add up to.
 *   1 Water     - the oily beads are squeezed into the middle; polar stay outside.
 *   2 Charges   - the plus and the minus pull together and hold.
 *   3 H-bonds   - the backbone ties: a helix four beads along, a sheet side by side.
 *   4 Sulphur   - the two sulphurs bond across the fold and lock it.
 *   5 Sequence  - three copies of the same chain, all folded the same way.
 *   6 Nails     - the whole list, one chip each.
 *
 * Canvas: the pull this beat is about is the thing that moves. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  EXPLAIN_SEQ, EXPLAIN_POSE, EXPLAIN_GRID, PULLS, statsOf, drawBench, drawTank, drawChain,
  drawHelixMini, drawSheetMini, drawLensProp, drawCard, cellAt,
  mix, darken, font, pill, popAt, leader,
} from './FoldItKit.js';
import { drawKabir } from '../shared/CastKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
];

// what each beat says, in chips only
const BEAT_CHIPS = [
  { head: 'the chain folds', sub: 'four pulls, and nothing else', chips: [] },
  { head: 'water squeezes oil', sub: 'the biggest push, and it happens first', chips: ['oily in the middle', 'polar stay outside'] },
  { head: 'charges pair up', sub: 'low on the charge hill', chips: ['plus meets minus', 'and they hold'] },
  { head: 'the backbone ties', sub: 'C=O to N-H, four beads along', chips: ['helix', 'sheet'] },
  { head: 'the sulphur bridge', sub: 'a real link across the fold', chips: ['covalent', 'a staple'] },
  { head: 'the sequence decides', sub: 'same sequence, same fold', chips: ['one shape', 'every time'] },
  { head: 'a protein folds', sub: 'because of all four', chips: ['oily in', 'polar out', 'charges paired', 'helix and sheet', 'sulphur staple', 'the sequence decides'] },
];
const HEAD_COL = ['s4', 's2', 's5', 'accent', 'warning', 's3', 'good'];
const PULL_ID = [null, 'water', 'charge', 'hbond', 'bridge', null, null];
const LIST_Y = 152;
const READ = { x: 500, y: 140, w: 168, h: 152 };

/** Three little tanks, one per copy, at a tenth the size of the main one. */
function thumbGrid(i) { return { cols: 8, rows: 6, cell: 12, x: 178 + i * 168, y: 368 }; }

export class FoldItGridSceneLabelled extends StoryScene {
  static CONTINUOUS = false;          // comes to rest once the pull has played: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'One folded protein chain drawn as a string of coloured beads on a grid, with the four pulls that folded it. ' +
    'Water squeezes the oily beads into the middle and the polar beads stay outside; a plus bead and a minus bead ' +
    'pull together and hold; the backbone ties itself into a helix, where the C=O of each bead reaches the N-H of ' +
    'the bead four along, and into a sheet, where the strips lie side by side; and the two cysteine beads bond ' +
    'their sulphurs across the fold and staple it shut. Three copies of the same sequence fold the same way, '
    + 'every time.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Play the pulls again' },
    { type: 'button', id: 'copies', label: 'Three copies' },
  ];

  constructor(container, config) {
    super(container, config);
    this._copiesAt = -1;
    this._replayAt = -1;
  }

  get stats() { return statsOf(EXPLAIN_POSE, EXPLAIN_SEQ); }

  /**
   * Seconds since this beat's pull began to play. "Play the pulls again" restarts
   * that clock, so the same beat plays a second time; when the replay is over the
   * beat stands still again, exactly as it did the first time.
   */
  get beatAge() { return this._replayAt >= 0 ? this._replayAt : this.age; }

  enter() {
    this._copiesAt = -1;
    this._replayAt = -1;
  }

  isControlHidden(id) { return id === 'copies' && this.stage !== 5; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'copies') this._copiesAt = 0;
    if (id === 'again') this._replayAt = 0;
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._copiesAt >= 0) {
      this._copiesAt += d;
      if (this._copiesAt > 1.8) this._copiesAt = -1;
    }
    if (this._replayAt >= 0) {
      this._replayAt += d;
      if (this._replayAt > 2.4) this._replayAt = -1;
    }
  }

  /** The pull this beat is about keeps moving for a moment, then the scene rests. */
  busy() { return this._replayAt >= 0 || this.age < 2.4; }

  draw(ctx, c, t) {
    const g = EXPLAIN_GRID;
    const stage = this.stage;
    const say = BEAT_CHIPS[stage];
    const st = this.stats;
    drawBench(ctx, c, 500);
    drawTank(ctx, c, g, { t, n: 9 });

    // the chain; on the water beat the oily beads are still on their way in
    const gather = stage === 1 ? Math.max(0, Math.min(1, (this.beatAge - 0.3) / 1.5)) : 1;
    drawChain(ctx, c, g, EXPLAIN_POSE, EXPLAIN_SEQ, {
      t, showLinks: stage >= 2, gather, dim: stage === 0 ? 0.5 : 1,
    });
    if (stage === 1) squeezeArrows(ctx, c, g, EXPLAIN_POSE, EXPLAIN_SEQ, Math.min(1, this.beatAge / 0.5), t);
    if (stage === 2) pullTie(ctx, c, g, EXPLAIN_POSE, st.pairs[0], c.s5, t, 'charge');
    if (stage === 3) this._drawHbonds(ctx, c, g);
    if (stage === 4) pullTie(ctx, c, g, EXPLAIN_POSE, st.link[0], c.warning, t, 'bridge');

    // top: this beat's claim
    const q = popAt(this.beatAge, 0.25);
    if (q) pill(ctx, c, say.head, 340, 30, { bg: c[HEAD_COL[stage]], size: 16, ...q });
    const q2 = popAt(this.beatAge, 0.5);
    if (q2) pill(ctx, c, say.sub, 340, 66, { bg: c.labelMuted, size: 14, ...q2 });

    // left: the four pulls, with this beat's one picked out
    PULLS.forEach((p, i) => {
      const on = p.id === PULL_ID[stage];
      const qy = popAt(this.beatAge, 0.7 + i * 0.2);
      if (!qy) return;
      pill(ctx, c, p.label, 14, LIST_Y + i * 40, {
        bg: on ? c[p.col] : c.labelMuted, size: 14, align: 'left', ...qy,
      });
    });

    // right: what the fold actually earned, so every claim has a number beside it
    drawCard(ctx, c, READ.x, READ.y, READ.w, READ.h);
    pill(ctx, c, 'in this fold', READ.x + READ.w / 2, READ.y + 22, { bg: c.s4, size: 14 });
    [['oily in', `${st.oilyTotal - st.oilyOut} of ${st.oilyTotal}`],
      ['charges', String(st.charges)],
      ['H-bonds', String(st.hbonds)],
      ['bridge', st.bridge > 0 ? 'yes' : 'no'],
    ].forEach(([label, v], i) => {
      const y = READ.y + 60 + i * 26;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, READ.x + 12, y);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16);
      ctx.textAlign = 'right';
      ctx.fillText(v, READ.x + READ.w - 12, y);
    });

    drawKabir(ctx, c, 60, 496, 0.8, stage === 6 ? 'proud' : 'think', t);
    drawLensProp(ctx, c, 58, 100, { t, s: 0.55 });

    // bottom: whatever this beat needs on show
    if (stage === 3) this._helixSheet(ctx, c, t);
    else if (stage === 5) this._copies(ctx, c, t);
    else chipRow(ctx, c, say.chips, 404, this.beatAge, 0.6, 0.35);
  }

  /** The N-H to C=O ties, each with the two little plates that name it. */
  _drawHbonds(ctx, c, g) {
    this.stats.hb.forEach(([i, j], k) => {
      const a = cellAt(g, EXPLAIN_POSE[i].x, EXPLAIN_POSE[i].y);
      const b = cellAt(g, EXPLAIN_POSE[j].x, EXPLAIN_POSE[j].y);
      const p = popAt(this.beatAge, 0.9 + k * 0.4);
      if (!p) return;
      ctx.save();
      ctx.globalAlpha *= p.alpha;
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const lx = 3 + (EXPLAIN_GRID.cols * EXPLAIN_GRID.cell) / 2;
      pill(ctx, c, 'N-H \u00b7\u00b7\u00b7 C=O', lx, my, { bg: c.accent, size: 14, ...p });
      leader(ctx, lx, my, mx, my, c.accent, p.alpha);
      ctx.restore();
    });
  }

  _helixSheet(ctx, c, t) {
    const p1 = popAt(this.beatAge, 1.3);
    const p2 = popAt(this.beatAge, 1.9);
    if (p1) {
      drawHelixMini(ctx, c, 214, 374, 164, 54, t);
      pill(ctx, c, 'helix', 296, 452, { bg: c.accent, size: 15, ...p1 });
      pill(ctx, c, 'four beads along', 296, 482, { bg: c.labelMuted, size: 14, ...p1 });
    }
    if (p2) {
      drawSheetMini(ctx, c, 426, 374, 164, 54, t);
      pill(ctx, c, 'sheet', 508, 452, { bg: c.accent, size: 15, ...p2 });
      pill(ctx, c, 'strips side by side', 508, 482, { bg: c.labelMuted, size: 14, ...p2 });
    }
  }

  _copies(ctx, c, t) {
    for (let k = 0; k < 3; k++) {
      const g = thumbGrid(k);
      const p = popAt(this._copiesAt >= 0 ? 0 : this.beatAge, 0.3 + k * 0.3);
      if (!p) continue;
      drawChain(ctx, c, g, EXPLAIN_POSE, EXPLAIN_SEQ, { t, simple: true, showLinks: false, ...p });
      pill(ctx, c, `copy ${k + 1}`, g.x + 48, g.y + 86, { bg: c.labelMuted, size: 14, ...p });
    }
    const p = popAt(this._copiesAt >= 0 ? 0 : this.beatAge, 0.4);
    if (p) pill(ctx, c, 'three copies, one shape', 420, 490, { bg: c.good, size: 15, ...p });
  }
}

// -- the small parts ----------------------------------------------------------

/**
 * Chips in measured rows, at most three to a row, each popping in `delay` seconds
 * apart. Widths are chained so nothing collides however long the label is.
 */
function chipRow(ctx, c, chips, y, age, delay, step) {
  const per = 3, w = (s) => s.length * 15 * 0.55 + 24;
  for (let r = 0; r * per < chips.length; r++) {
    const row = chips.slice(r * per, r * per + per);
    let total = 0;
    for (const s of row) total += w(s) + 10;
    let x = 400 - (total - 10) / 2;
    row.forEach((txt, i) => {
      const p = popAt(age, delay + (r * per + i) * step);
      if (!p) return;
      x += pill(ctx, c, txt, x, y + r * 38, { bg: i === 0 && r === 0 ? c.accent : c.labelMuted, size: 15, ...p }).w + 10;
    });
  }
}

/** Arrows pressing in on every oily bead, while they are still on their way in. */
function squeezeArrows(ctx, c, g, cells, seq, k, t) {
  if (k <= 0.02) return;
  const r = g.cell * 0.4;
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  const beat = 0.5 + 0.5 * Math.sin(t * 5);
  const outs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  cells.forEach((cell, i) => {
    if (!isOilySeq(seq[i])) return;
    const q = cellAt(g, cell.x, cell.y);
    const len = (r + 9) * (0.8 + 0.2 * beat);
    for (const [dx, dy] of outs) {
      const ax = q.x + dx * len, ay = q.y + dy * len;
      const bx = q.x + dx * (r + 2), by = q.y + dy * (r + 2);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      const hx = bx - dx * 7, hy = by - dy * 7;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(hx - dy * 4, hy + dx * 4);
      ctx.moveTo(bx, by);
      ctx.lineTo(hx + dy * 4, hy - dx * 4);
      ctx.stroke();
    }
  });
  ctx.restore();
}

function isOilySeq(code) { return 'AVLIMFWP'.includes(code); }

/**
 * Two beads pulling together and being tied: the charge pair, or the sulphur
 * bridge. o: arrows in while they close, then the link itself.
 */
function pullTie(ctx, c, g, cells, pair, col, t, kind) {
  if (!pair) return;
  const [i, j] = pair;
  const a = cellAt(g, cells[i].x, cells[i].y);
  const b = cellAt(g, cells[j].x, cells[j].y);
  const ux = (b.x - a.x) / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
  const uy = (b.y - a.y) / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  const gap = g.cell * 0.28 * (0.7 + 0.3 * pulse);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const [from, to, s] of [[a, b, 1], [b, a, -1]]) {
    const sx = from.x + ux * (g.cell * 0.42 + gap) * s;
    const sy = from.y + uy * (g.cell * 0.42 + gap) * s;
    const ex = from.x + ux * (g.cell * 0.42 - 2) * s;
    const ey = from.y + uy * (g.cell * 0.42 - 2) * s;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    const hx = ex - ux * 7 * s, hy = ey - uy * 7 * s;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(hx - uy * 4, hy + ux * 4);
    ctx.moveTo(ex, ey);
    ctx.lineTo(hx + uy * 4, hy - ux * 4);
    ctx.stroke();
  }
  const w = kind === 'bridge' ? 5 : 3;
  ctx.lineWidth = w + 3;
  ctx.strokeStyle = darken(col, 0.35);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.lineWidth = w;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.restore();
}

void mix;
