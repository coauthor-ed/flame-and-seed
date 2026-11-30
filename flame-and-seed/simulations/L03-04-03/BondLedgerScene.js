/**
 * BondLedgerScene - blk-l03-04-03-s02 (observe). The bond ledger bench: price
 * every bond on both sides of a reaction, total the two columns, and watch the
 * Hill fall by the difference. Then run hydrogen burning and water splitting and
 * see which way each one falls.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lens    - bonds as sticks with a price tag, in kJ per mole; the Hill is
 *               drawn from your totals.
 *   1 Pick    - methane burning: CH4 + 2 O2 on the left, CO2 + 2 H2O on the right.
 *   2 Pay     - price four C-H and two O=O. Tap each tag in the pay column.
 *   3 Earn    - price two C=O and four O-H in the earn column.
 *   4 Total   - the two columns total, and the difference plots on the Hill.
 *   5 More    - run hydrogen burning, then water splitting; the run chips keep
 *               the record of which way each one fell. A reaction the ledger
 *               says needs heat going in gets a cell in the burner's place,
 *               never a flame under a rising Hill.
 *
 * Canvas: molecules, priced bonds, a plotted Hill and a running record of runs.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, drawWall, drawFlame, rr, mix, lighten, darken, font } from '../shared/StoryKit.js';
import { atomCol } from '../shared/TugKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  REACTIONS, reaction, sideRows, totals, stackMols, bondMid,
  drawMoleculeAt, drawLedgerCard, drawLedgerHill, dropPx, atomBodyCol,
} from './BondLedgerKit.js';

const S_LENS = 0, S_PICK = 1, S_PAY = 2, S_EARN = 3, S_TOTAL = 4, S_MORE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PICK, dwellMs: null }],
  [{ idx: S_PAY, dwellMs: null }],
  [{ idx: S_EARN, dwellMs: null }],
  [{ idx: S_TOTAL, dwellMs: null }],
  [{ idx: S_MORE, dwellMs: null }],
];

// The bench: two molecule stacks, a gas burner between them, the two ledger
// columns under the bench, and the Hill along the bottom.
const CX_L = 140, CX_R = 500, CY = 140, K = 0.75, GAP = 34;
// The price tags hang on two rails either side of the burner, each with a leader
// to the bond it prices.
const RAIL = { breakX: 232, makeX: 406, y0: 108, dy: 62 };
const CARD_A = { x: 16, y: 252, w: 320, h: 84 };
const CARD_B = { x: 344, y: 252, w: 320, h: 84 };
const HILL = { x0: 24, x1: 656, yBase: 412, bottom: 472 };
const PLOT_S = 0.9;

/**
 * A cell standing in the burner's place when the ledger says heat has to go IN.
 * Drawn in the flame's slot and inside the flame's footprint, so the two
 * energies are visibly different objects rather than a change of caption.
 */
function drawCell(ctx, c, x, y) {
  const body = mix(c.waste, c.labelMuted, 0.3);
  rr(ctx, x - 22, y - 13, 44, 32, 6);
  ctx.fillStyle = darken(body, 0.35);
  ctx.fill();
  rr(ctx, x - 22, y - 17, 44, 32, 6);
  ctx.fillStyle = body;
  ctx.fill();
  // the post on top
  rr(ctx, x - 5, y - 30, 10, 14, 3);
  ctx.fillStyle = darken(body, 0.2);
  ctx.fill();
  // a charge window, so it is a cell and not a box
  rr(ctx, x - 15, y - 11, 17, 15, 3);
  ctx.fillStyle = c.accent;
  ctx.fill();
  rr(ctx, x - 15, y - 11, 17, 6, 3);
  ctx.fillStyle = lighten(c.accent, 0.4);
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.fillRect(x - 12, y - 4, 11, 3);
  ctx.fillRect(x - 12, y + 1, 7, 3);
}

export class BondLedgerScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A bond ledger bench. Methane burning: the pay column prices four carbon-hydrogen bonds at 413 each and two ' +
    'oxygen double bonds at 498 each, 2648 in all; the earn column prices two carbon-oxygen double bonds at 799 ' +
    'and four oxygen-hydrogen bonds at 463, 3450 in all. The net 802 makes the Hill fall. Hydrogen burning is a ' +
    'net 482 out and the Hill falls, with the gas burner lit between the stacks. Water splitting is a net 482 in, ' +
    'so there is no flame: a battery stands in the burner place and the Hill rises.';

  static CONTROLS = [
    { type: 'select', id: 'reaction', label: 'Reaction:', options: REACTIONS.map((r) => ({ value: r.id, label: r.name })) },
    { type: 'button', id: 'price', label: 'Price every bond' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rx = 'methane';
    this._shown = { methane: new Set(), hydrogen: new Set(), water: new Set() };
    this._plot = 0;
    this._plotted = {};
    this._allDone = false;
    this._netAge = -1;
    this._cards = [];
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath();
        g.moveTo(x - 14, y - 12); g.lineTo(x + 6, y - 12); g.lineTo(x + 16, y);
        g.lineTo(x + 6, y + 12); g.lineTo(x - 14, y + 12); g.closePath();
        g.fillStyle = c.wood; g.fill();
        g.beginPath(); g.arc(x - 7, y, 3, 0, Math.PI * 2); g.fillStyle = c.bgDeep; g.fill();
      }, text: 'every bond has a price tag', sub: 'in kJ per mole' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 13, y, 8, 0, Math.PI * 2); g.fillStyle = atomCol(c, 'C'); g.fill();
        g.beginPath(); g.arc(x + 13, y, 8, 0, Math.PI * 2); g.fillStyle = atomCol(c, 'H'); g.fill();
        g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y);
        g.lineWidth = 4; g.lineCap = 'round'; g.strokeStyle = c.label; g.stroke();
      }, text: 'bonds drawn as sticks' },
      { icon: (g, x, y) => {
        g.beginPath();
        g.moveTo(x - 17, y - 10); g.lineTo(x - 4, y - 10); g.lineTo(x + 17, y + 10); g.lineTo(x + 4, y + 10);
        g.closePath(); g.fillStyle = mix(c.bgSurface, c.s3, 0.4); g.fill();
        g.beginPath();
        g.moveTo(x - 17, y - 10); g.lineTo(x - 4, y - 10); g.lineTo(x + 17, y + 10);
        g.strokeStyle = c.s3; g.lineWidth = 4; g.stroke();
      }, text: 'the Hill drops by your totals' },
    ];
  }

  // -- the ledger model -------------------------------------------------------------

  _rows() {
    const rx = reaction(this._rx);
    return { br: sideRows(rx, 'break'), mk: sideRows(rx, 'make') };
  }

  /** Bond kinds the learner may price on this beat: the slide introduces one side at a time. */
  _openKeys() {
    const { br, mk } = this._rows();
    const set = this._shown[this._rx];
    if (this.stage === S_PAY) return br.filter((r) => !set.has(r.key)).map((r) => r.key);
    if (this.stage >= S_EARN) return [...br, ...mk].filter((r) => !set.has(r.key)).map((r) => r.key);
    return [];
  }

  _complete(id) {
    const rx = reaction(id);
    const set = this._shown[id];
    return sideRows(rx, 'break').every((r) => set.has(r.key)) && sideRows(rx, 'make').every((r) => set.has(r.key));
  }

  _price(key) {
    if (!this._openKeys().includes(key)) return;
    this._shown[this._rx].add(key);
    this.requestUiUpdate?.();
  }

  _priceAll() {
    for (const k of this._openKeys()) this._shown[this._rx].add(k);
    this.requestUiUpdate?.();
  }

  // -- controls ---------------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled(id) { return id === 'price' && this._openKeys().length === 0; }
  getControlValue(id) { return id === 'reaction' ? this._rx : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'reaction' && reaction(value)) { this._rx = value; this._netAge = -1; }
    else if (id === 'price') this._priceAll();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage < S_PAY) return;
    for (const r of this._cards) {
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { this._price(r.key); return; }
    }
  }

  // -- the frame --------------------------------------------------------------------

  update(d) {
    if (this._complete(this._rx)) {
      this._plot = Math.min(1, this._plot + d / PLOT_S);
      if (this._plot >= 1 && !this._plotted[this._rx]) {
        this._plotted[this._rx] = true;
        this._netAge = 0;
        this.celebrate(340, 382, 26);
        if (REACTIONS.every((r) => this._plotted[r.id]) && !this._allDone) {
          this._allDone = true;
          this.celebrate(340, 236, 34);
        }
      }
    } else {
      this._plot = 0;
    }
    if (this._netAge >= 0) this._netAge += d;
  }

  /** Busy: only while the Hill drop is still plotting out of the two totals. */
  busy() { return this._complete(this._rx) && this._plot < 1; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const rx = reaction(this._rx);
    const { br, mk } = this._rows();
    const shown = this._shown[this._rx];
    const tot = totals(rx);
    const st = this.stage;

    this._drawTop(ctx, c, rx, tot);
    if (st === S_LENS) return;

    const L = stackMols(rx.left, CX_L, CY, K, GAP);
    const R = stackMols(rx.right, CX_R, CY, K, GAP);
    const open = this._openKeys();
    const hot = open.length ? open[0] : null;
    if (st >= S_PAY) drawKabir(ctx, c, 58, 250, 0.45, this._allDone ? 'proud' : 'think', t);
    this._drawBench(ctx, c, t, L, R, shown, hot, st, tot.net < 0);
    this._drawTags(ctx, c, L, R, shown, br, mk);
    this._drawLedger(ctx, c, t, rx, br, mk, shown, open, st);
    drawLedgerHill(ctx, c, { ...HILL, dropPx: dropPx(tot.net) * this._plot, net: tot.net * this._plot, t });
    if (this._plot > 0.15) {
      const p = this._netAge >= 0 ? popAt(this._netAge, 0) : null;
      pill(ctx, c, `${Math.abs(tot.net)} ${tot.net >= 0 ? 'out' : 'in'}`, 340, HILL.bottom - 18,
        { bg: tot.net >= 0 ? c.flame : c.s1, size: 16, ...(p || {}) });
    }
    this._drawRuns(ctx, c);
  }

  _drawTop(ctx, c, rx, tot) {
    pill(ctx, c, rx.name, 16, 24, { bg: c.accent, size: 15, align: 'left' });
    rr(ctx, 180, 4, 270, 34, 10);
    ctx.fillStyle = mix(c.bgSurface, c.raised, 0.5);
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rx.formula, 315, 22);
    // Colour key for the atoms on the bench, in the right margin. The molecule
    // stacks own the top-left corner, and the left stack's methane reaches up
    // into where a key would sit beside the reaction pill.
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('key', 600, 74);
    ['H', 'C', 'O'].forEach((s, i) => {
      const y = 100 + i * 22;
      ctx.beginPath();
      ctx.arc(600, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = atomBodyCol(c, s);
      ctx.fill();
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(s, 610, y);
    });
    if (this._complete(this._rx)) {
      const p = this._netAge >= 0 ? popAt(this._netAge, 0) : null;
      pill(ctx, c, `${Math.abs(tot.net)} ${tot.net >= 0 ? 'out' : 'in'}`, 664, 24,
        { bg: tot.net >= 0 ? c.good : c.accent, size: 16, align: 'right', ...(p || {}) });
    }
  }

  _drawBench(ctx, c, t, L, R, shown, hot, st, heatsIn) {
    L.forEach((p) => drawMoleculeAt(ctx, c, p.id, p.cx, p.cy, p.k, { lit: shown, hotKey: hot, t }));
    R.forEach((p) => drawMoleculeAt(ctx, c, p.id, p.cx, p.cy, p.k, { lit: shown, hotKey: hot, t }));
    if (heatsIn) {
      // Nothing on this bench gives heat out, so a flame here would contradict
      // the Hill rising. Water splitting is paid for from outside the ledger.
      drawCell(ctx, c, 338, 169);
      pill(ctx, c, 'the battery pays', 338, 204, { bg: c.s1, size: 14 });
    } else {
      // The gas burner between the two sides: the thing the slide says the change is.
      ctx.save();
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(300, 145);
      ctx.lineTo(376, 145);
      ctx.moveTo(376, 145);
      ctx.lineTo(362, 136);
      ctx.moveTo(376, 145);
      ctx.lineTo(362, 154);
      ctx.stroke();
      ctx.restore();
      drawFlame(ctx, c, 338, 182, 0.7, t);
      pill(ctx, c, 'burner', 338, 204, { bg: c.flame, size: 14 });
    }
    if (st === S_PICK) {
      pill(ctx, c, 'pick a reaction', 338, 64, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _drawTags(ctx, c, L, R, shown, br, mk) {
    const put = (placed, rows, x) => {
      rows.filter((r) => shown.has(r.key))
        .map((r) => ({ r, g: bondMid(placed, r.key) }))
        .sort((a, b) => (a.g?.y ?? 0) - (b.g?.y ?? 0))
        .forEach((e, i) => {
          const y = RAIL.y0 + i * RAIL.dy;
          if (e.g) leader(ctx, x, y, e.g.x, e.g.y, c.wood, 0.65);
          pill(ctx, c, `${e.r.key} ${e.r.each}`, x, y, { bg: c.wood, size: 14 });
        });
    };
    put(L, br, RAIL.breakX);
    put(R, mk, RAIL.makeX);
  }

  _drawLedger(ctx, c, t, rx, br, mk, shown, open, st) {
    const paySum = br.filter((r) => shown.has(r.key)).reduce((s, r) => s + r.total, 0);
    const mkSum = mk.filter((r) => shown.has(r.key)).reduce((s, r) => s + r.total, 0);
    const a = drawLedgerCard(ctx, c, CARD_A, {
      title: 'pay to break', side: 'pay', sum: paySum, hot: st >= S_PAY, dim: st === S_PICK,
      rows: br.map((r) => ({ ...r, shown: shown.has(r.key) })),
    });
    const b = drawLedgerCard(ctx, c, CARD_B, {
      title: 'earn from making', side: 'make', sum: mkSum, hot: st >= S_EARN, dim: st < S_EARN,
      rows: mk.map((r) => ({ ...r, shown: shown.has(r.key) })),
    });
    this._cards = [...a, ...b];
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (open.length) {
      const hint = st === S_PAY ? 'tap a tag to price it' : st === S_EARN ? 'now the bonds it makes' : 'price the rest';
      pill(ctx, c, hint, 338, 234, { bg: c.accent, size: 15, ...pulse });
    } else if (st === S_MORE) {
      pill(ctx, c, 'run the other two', 338, 234, { bg: c.accent, size: 15, ...pulse });
    } else if (st >= S_EARN && this._plotted[this._rx]) {
      pill(ctx, c, 'both columns totalled', 338, 234, { bg: c.good, size: 15 });
    }
  }

  _drawRuns(ctx, c) {
    const head = pill(ctx, c, 'your runs', 24, 496, { bg: c.labelMuted, size: 14, align: 'left' });
    let x = head.x0 + head.w + 8;
    for (const r of REACTIONS) {
      if (!this._plotted[r.id]) continue;
      const net = totals(r).net;
      const chip = pill(ctx, c, `${r.name} ${net >= 0 ? '\u2193' : '\u2191'} ${Math.abs(net)}`, x, 496,
        { bg: net >= 0 ? c.s3 : c.s1, size: 14, align: 'left' });
      x = chip.x0 + chip.w + 8;
    }
  }
}
