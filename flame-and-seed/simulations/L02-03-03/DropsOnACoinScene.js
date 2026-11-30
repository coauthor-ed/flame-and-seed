/**
 * DropsOnACoinScene - blk-l02-03-03-s03 (observe). Stand drops of water, then
 * oil, then alcohol and nail-polish remover on the one-rupee coin, and watch
 * the molecular cut-away beside it: how many tugs each molecule shows, and what
 * holds the dome up. Four liquids, four counts, then the record ranks itself.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - the drops are real size; the cut-away is a hundred million times
 *              bigger and a trillion times slower; charges are drawn as marks.
 *   1 Water  - tap the dropper until the dome spills. 31 drops, four tugs each.
 *   2 Oil    - the same coin, the same drops: fourteen, a low flat lens, and no
 *              charged sides at all.
 *   3 Rank   - alcohol and remover still to do, then the record orders itself
 *              most drops first: water, oil, alcohol, remover (surface tension
 *              order). The dial for polarity stays locked until II.3.6.
 *
 * Canvas: a drop falling, a dome spreading then climbing, molecules finding
 * their neighbours, and four record rows sliding into rank. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, drawClockIcon, pill, popAt, font, rr, ellipse, leader, mix, alpha } from '../shared/StoryKit.js';
import {
  LIQUIDS, LIQ_ORDER, LAY, MoleculeField, drawCoin, drawDome, capFor, drawDropper,
  drawDial, drawMark, drawLinkSquares, drawPullBar, drawClosePair, drawMol,
  liqCol, forceName, pullOf,
} from './DropletKit.js';

const S_LENS = 0, S_WATER = 1, S_OIL = 2, S_RANK = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_OIL, dwellMs: null }],
  [{ idx: S_RANK, dwellMs: null }],
];
const FALL = 0.32;            // a bead's trip from the dropper to the dome
const ROLL = 0.9;             // the spilled bead rolling off the coin
const RIPPLE = 0.8;
const BEAT_LIQUID = { 1: 'water', 2: 'oil' };

export class DropsOnACoinScene extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: every drop, spill and slide is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Drops of four liquids stood on a one-rupee coin beside a magnified cut-away of their molecules. ' +
    'Water stands 31 drops high and each molecule is held by four hydrogen bonds. Mustard oil stands 14 in a low, ' +
    'flat dome; its molecules have no charged sides at all, but they are long, so many weak dispersion tugs add up. ' +
    'Alcohol stands 12 with three links each and nail-polish remover 9 with one. The record then ranks the four by ' +
    'their drop counts, most drops first: water, mustard oil, alcohol, remover.';

  static CONTROLS = [
    {
      type: 'select', id: 'liquid', label: 'Liquid:', options: [
        { value: 'water', label: 'water' }, { value: 'oil', label: 'mustard oil' },
        { value: 'alcohol', label: 'alcohol' }, { value: 'remover', label: 'remover' },
      ],
    },
    { type: 'button', id: 'drop', label: 'Add a drop' },
    { type: 'button', id: 'wide', label: 'Cut-away: wide', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'close', label: 'Cut-away: one pair', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'wide';
    this._rec = {};                   // the slide's record: liquid -> drops measured
    this._key = 'water';
    this._field = new MoleculeField({
      box: { x: LAY.cut.x + 6, y: LAY.cut.y + 34, w: LAY.cut.w - 12, h: LAY.cut.h - 66 },
      cols: 4, rows: 3, pad: 24, scale: 0.95, stagger: 0.5,
    });
    this._resetDome('water');
    this._rowY = LIQ_ORDER.map((_, i) => LAY.recRows.y0 + i * LAY.recRows.dy);
  }

  // -- the dome on the coin ------------------------------------------------------------

  get _cap() { return LIQUIDS[this._key].drops; }

  _resetDome(key) {
    this._key = key;
    const done = this._rec[key] != null;
    this._n = done ? LIQUIDS[key].drops : 0;
    this._spilled = done;
    this._bead = null;
    this._queue = 0;
    this._roll = null;
    this._rip = -1;
    this._popAt = -9;
    this._field.set(key, 1);
  }

  /** A bead is only released one at a time, but a fast tapper queues a few. */
  addDrop() {
    if (this._spilled || this._queue >= 6) return;
    this._queue += 1;
  }

  _land() {
    this._n += 1;
    this._popAt = this.age;
    this._rip = 0;
    this._field.ping();
    if (this._n > this._cap) {
      this._n = this._cap;
      this._spilled = true;
      this._rec[this._key] = this._cap;
      this._roll = { t: 0 };
      if (LIQ_ORDER.every((k) => this._rec[k] != null) && !this._done) {
        this._done = true;
        this._ranked = true;      // the record now orders itself, strongest first
        this.requestUiUpdate?.();
      }
    }
  }

  // -- beats -----------------------------------------------------------------------------

  enter(stage) {
    if (stage === S_LENS) this._resetDome('water');
    else if (stage === S_WATER || stage === S_OIL) this._resetDome(BEAT_LIQUID[stage]);
    else {
      const next = LIQ_ORDER.find((k) => this._rec[k] == null);
      this._resetDome(next ?? this._key);
    }
    const done = LIQ_ORDER.every((k) => this._rec[k] != null);
    this._ranked = done;
    this._rowY = LIQ_ORDER.map((k, i) => LAY.recRows.y0 + (done ? this._rankOf(k) : i) * LAY.recRows.dy);
  }

  _rankOf(key) {
    return [...LIQ_ORDER].sort((a, b) => this._rec[b] - this._rec[a]).indexOf(key);
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => drawCoin(g, c, x, y, 13),
        text: 'drops: real size', sub: 'the coin is life size too',
      },
      {
        icon: (g, x, y) => drawClockIcon(g, c, x, y, 0),
        text: 'cut-away: 100 million x', sub: 'and slowed a trillion x',
      },
      {
        icon: (g, x, y) => {
          g.save(); g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = c.s2;
          g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + 2, y); g.moveTo(x - 4, y - 6); g.lineTo(x - 4, y + 6); g.stroke();
          g.strokeStyle = c.s1;
          g.beginPath(); g.moveTo(x - 4, y + 12); g.lineTo(x + 10, y + 12); g.moveTo(x + 3, y + 6); g.lineTo(x + 3, y + 18); g.stroke();
          g.restore();
        },
        text: 'charges drawn as + and -', sub: 'the charges are only partial',
      },
      {
        icon: (g, x, y) => {
          drawMol(g, c, 'water', x - 13, y, 0.5, 0.15, { t: 0, lock: 1 });
          drawMol(g, c, 'oil', x + 18, y, 0.5, 0.1, { t: 0, lock: 1, charges: false });
        },
        text: 'water bent, oil zigzag', sub: 'both drawn as the Lens sees them',
      },
    ];
  }

  // -- controls ---------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'liquid' && this.stage !== S_RANK) return true;
    return false;
  }

  isControlDisabled(id) { return id === 'drop' && this._spilled; }

  getControlValue(id) { return id === 'liquid' ? this._key : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'liquid' && LIQUIDS[value]) this._resetDome(value);
    else if (id === 'drop') this.addDrop();
    else if (id === 'wide' || id === 'close') this.mode = id;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const dx = Math.abs(p.x - LAY.dropper.x);
    if (p.y < 66 && dx < 30) { this.addDrop(); return; }
    const c = LAY.coinC;
    if (Math.hypot(p.x - c.x, p.y - c.y) < c.r + 10) this.addDrop();
  }

  // -- the frame ---------------------------------------------------------------------------

  update(d) {
    if (!this._bead && !this._roll && this._queue > 0) { this._queue -= 1; this._bead = { t: 0 }; }
    if (this._bead) {
      this._bead.t += d;
      if (this._bead.t >= FALL) { this._bead = null; this._land(); }
    }
    if (this._roll) {
      this._roll.t += d;
      if (this._roll.t >= ROLL) this._roll = null;
    }
    if (this._rip >= 0) {
      this._rip += d;
      if (this._rip > RIPPLE) this._rip = -1;
    }
    this._field.step(d);
    for (let i = 0; i < this._rowY.length; i++) {
      const k = LIQ_ORDER[i];
      const to = LAY.recRows.y0 + (this._ranked ? this._rankOf(k) : i) * LAY.recRows.dy;
      this._rowY[i] += (to - this._rowY[i]) * Math.min(1, d * 5);
    }
    if (this._done && !this._cheered) {
      this._cheered = true;
      this.celebrate(LAY.rec.x + LAY.rec.w / 2, LAY.rec.y + 60, 30);
    }
  }

  busy() {
    if (this._bead || this._queue > 0 || this._roll || this._rip >= 0 || this._field.moving) return true;
    return this._rowY.some((y, i) => Math.abs(y - (LAY.recRows.y0 + (this._ranked ? this._rankOf(LIQ_ORDER[i]) : i) * LAY.recRows.dy)) > 0.4);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawCut(ctx, c, t);
    this._drawCoin(ctx, c, t);
    this._drawForce(ctx, c);
    this._drawRecord(ctx, c, t);
    this._drawChips(ctx, c, t);
    // A busy cut-away shows straight through the Lens card's own dim, so the
    // bench is dimmed a second time before the card goes on top.
    if (this.stage === S_LENS) {
      ctx.fillStyle = alpha(c.bgDeep, 0.72);
      ctx.fillRect(0, 0, 680, 520);
    }
  }

  // -- the cut-away ---------------------------------------------------------------------

  _drawCut(ctx, c, t) {
    const b = LAY.cut;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const liq = LIQUIDS[this._key];
    if (this.mode === 'close') {
      const got = drawClosePair(ctx, c, liq.shape, b.x + b.w / 2, b.y + 130, t, { s: 1.9 });
      if (got) {
        pill(ctx, c, 'partial +', b.x + 90, b.y + 48, { bg: c.s2, size: 14 });
        leader(ctx, b.x + 90, b.y + 62, got.plus.x, got.plus.y, c.s2, 0.8);
        pill(ctx, c, 'partial -', b.x + 212, b.y + 48, { bg: c.s1, size: 14 });
        leader(ctx, b.x + 212, b.y + 62, got.minus.x, got.minus.y, c.s1, 0.8);
      } else {
        pill(ctx, c, 'no charged sides', b.x + b.w / 2, b.y + 48, { bg: c.labelMuted, size: 15 });
      }
      pill(ctx, c, forceName(this._key), b.x + b.w / 2, b.y + 216, { bg: liqCol(c, this._key), size: 15 });
    } else {
      this._field.draw(ctx, c, t);
    }
    pill(ctx, c, 'cut-away', b.x + 12, b.y + 20, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, liq.chip, b.x + 12, b.y + b.h - 20, { bg: liqCol(c, this._key), size: 15, align: 'left' });
    pill(ctx, c, 'magnified', b.x + b.w - 12, b.y + b.h - 20, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  // -- the coin and the dome ------------------------------------------------------------

  _drawCoin(ctx, c, t) {
    const b = LAY.coin;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const cc = LAY.coinC;
    const liq = LIQUIDS[this._key];
    const col = liqCol(c, this._key);
    drawCoin(ctx, c, cc.x, cc.y, cc.r);
    const { a, h } = capFor(this._n, this._cap, cc.r, liq.tall, liq.spread);
    drawDome(ctx, c, {
      x: cc.x, yBase: cc.y, a, h, col, rCoin: cc.r,
      ripple: this._rip >= 0 ? this._rip / RIPPLE : null,
    });
    if (this._roll) {
      const u = this._roll.t / ROLL;
      const rx = cc.x + a + 10 + u * 70;
      const ry = cc.y + 6 - Math.sin(u * Math.PI) * 10;
      ctx.save();
      ctx.globalAlpha = 1 - u * u;
      ellipse(ctx, rx, ry, 7, 6);
      ctx.fillStyle = col; ctx.fill();
      ctx.restore();
    }
    if (this._bead) {
      const u = this._bead.t / FALL;
      const by = LAY.dropper.tip + 6 + (cc.y - h - LAY.dropper.tip - 6) * (u * u);
      ellipse(ctx, LAY.dropper.x, by, 5.5, 6.5);
      ctx.fillStyle = col; ctx.fill();
    }
    drawDropper(ctx, c, LAY.dropper.x, LAY.dropper.tip, { t, col, fill: 0.45, bead: !this._bead });
    pill(ctx, c, 'one rupee', b.x + 12, b.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    const shown = this._spilled ? 'spilled' : 'fits';
    pill(ctx, c, shown, b.x + b.w - 12, b.y + 20, { bg: this._spilled ? c.warning : c.good, size: 14, align: 'right' });
    const n = Math.min(this._n, this._cap);
    const pop = this.age - this._popAt < 0.4 ? 1 + 0.2 * Math.sin(((this.age - this._popAt) / 0.4) * Math.PI) : 1;
    pill(ctx, c, `${n} ${n === 1 ? 'drop' : 'drops'}`, b.x + b.w / 2, b.y + b.h - 20, {
      bg: this._spilled ? c.labelMuted : col, size: Math.round(22 * pop),
    });
  }

  // -- what holds it --------------------------------------------------------------------

  _drawForce(ctx, c) {
    const b = LAY.force;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    const col = liqCol(c, this._key);
    const liq = LIQUIDS[this._key];
    pill(ctx, c, 'the pull', b.x + 12, b.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, forceName(this._key), b.x + b.w - 12, b.y + 22, { bg: col, size: 15, align: 'right' });
    drawPullBar(ctx, c, b.x + 12, b.y + 52, 120, 14, pullOf(this._key), col);
    drawLinkSquares(ctx, c, b.x + 140, b.y + 53, liq.links, col, 10, 5);
    const links = liq.links === 0 ? 'no links' : `${liq.links} link${liq.links === 1 ? '' : 's'}`;
    pill(ctx, c, links, b.x + b.w - 12, b.y + 60, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  // -- the record -----------------------------------------------------------------------

  _drawRecord(ctx, c, t) {
    const b = LAY.rec;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'your record', b.x + 16, b.y + 20, { bg: c.s5, size: 14, align: 'left' });
    drawDial(ctx, c, b.x + 200, b.y + 20, 17, 1, { locked: true, t });
    pill(ctx, c, 'polarity', b.x + b.w - 14, b.y + 20, { bg: c.labelMuted, size: 14, align: 'right' });

    const r = LAY.recRows;
    LIQ_ORDER.forEach((k, i) => {
      const y = this._rowY[i];
      const got = this._rec[k] != null;
      if (got && this._ranked) {
        pill(ctx, c, String(this._rankOf(k) + 1), b.x + 32, y, { bg: c.accent, size: 14 });
      } else if (got) {
        drawMark(ctx, c, b.x + 32, y, 9, true);
      }
      pill(ctx, c, LIQUIDS[k].chip, b.x + 50, y, {
        bg: got ? liqCol(c, k) : mix(c.bgSurface, c.stroke, 0.14),
        ink: got ? undefined : c.labelMuted, size: 14, align: 'left',
      });
      if (got) {
        ctx.save();
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 24, true);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(this._rec[k]), b.x + b.w - 16, y);
        ctx.restore();
      } else {
        ctx.save();
        ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.55);
        ctx.lineWidth = 2.5;
        rr(ctx, b.x + b.w - 66, y - 12, 50, 24, 12);
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  // -- chips ----------------------------------------------------------------------------

  _drawChips(ctx, c, t) {
    if (this.stage === S_LENS) return;
    if (this._ranked) {
      pill(ctx, c, 'most drops first', 664, 26, { bg: c.accent, size: 15, align: 'right' });
      return;
    }
    if (this._spilled) {
      pill(ctx, c, 'on the record', 664, 26, { bg: c.good, size: 15, align: 'right' });
      return;
    }
    const p = popAt(this.age, 0.4);
    pill(ctx, c, this._n ? 'tap for a drop' : 'tap the dropper', 664, 26, {
      bg: c.accent, size: 15, align: 'right', scale: p ? p.scale : 1 + 0.05 * Math.sin(t * 5),
      alpha: p ? p.alpha : 1,
    });
  }
}
