/**
 * MolecularPunnettScene-fill-labelled - blk-l08-04-02-s03 (explain). The same
 * six genes, one paragraph at a time: what "dominant" means, the three
 * mechanisms that make it mean different things, and the two things it never
 * means.
 *
 * Beats (splitSteps() counts 6):
 *   0 What it means - the three genotypes of gene one side by side, the hybrid
 *                    ringed: dominant is the allele whose phenotype shows there.
 *   1 One is enough - the ladder: no working copy makes nothing, one working
 *                    copy is already enough, two are spare. Working dominant.
 *   2 A jammer      - the relay receptor: a sender alone signals, a sender
 *                    beside a jammer does not. The broken allele is dominant.
 *   3 Both show     - the sickle hybrid, with oxygen high and low as a live
 *                    dial. Whichever shows depends on the oxygen.
 *   4 Not common    - a dominant allele that is rare, and a recessive allele
 *                    that is common. Kabir's guess, corrected.
 *   5 What it nails - the four takeaways, one per line of the slide's last
 *                    paragraph.
 *
 * Canvas: the cell playing its part, and the proteins folding and jamming, are
 * the argument, so this is a canvas scene. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, drawCard, pill, mix, rr, darken } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { geneOf, truthOf, gtLabel, phenCol, drawPhen, drawCellScene, drawProtein } from './PunnettKit.js';

const S_DEF = 0, S_ONE = 1, S_JAM = 2, S_O2 = 3, S_FREQ = 4, S_NAILS = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_DEF, dwellMs: null }],
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_JAM, dwellMs: null }],
  [{ idx: S_O2, dwellMs: null }],
  [{ idx: S_FREQ, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** The three boxes every mechanism beat is built from. */
const BOX = { w: 196, h: 244, y: 108, xs: [22, 242, 462] };
const HEAD = 30, CHIP1 = 372, CHIP2 = 414, CHIP3 = 456;
const PLAY_S = 2.4;
const MUTE = (c) => mix(c.bgSurface, c.labelMuted, 0.8);
/** A readable ink for a dashed line on a card. */
const alpha2 = (c) => mix(c.bgSurface, c.labelMuted, 0.55);

export class MolecularPunnettSceneFillLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What dominance means, replayed one reason at a time. Dominant only means the allele whose phenotype shows ' +
    'in a hybrid. Most often that is because one working copy of an enzyme is enough, so the working allele is ' +
    'dominant and the broken one hides. Sometimes a broken protein jams a working one that is present, and then ' +
    'the broken allele is dominant. And sometimes neither hides: the sickle hybrid is well in ordinary oxygen ' +
    'and sickles a little in very low oxygen, so both show, in different conditions. Dominant never means ' +
    'common, strong or better.';

  static CONTROLS = [
    { type: 'button', id: 'play', label: 'Play it again' },
    { type: 'button', id: 'hi', label: 'oxygen: high', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'lo', label: 'oxygen: low', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._seq = { t: 0, on: false };
    this._o2 = 'hi';
    this.mode = '';
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    this._seq.t = 0;
    this._seq.on = true;
    this._o2 = 'hi';
    this.mode = stage === S_O2 ? 'hi' : '';
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'play') return false;
    if (id === 'hi' || id === 'lo') return this.stage !== S_O2;
    return true;
  }

  isControlDisabled() { return this._seq.on && this.stage !== S_O2; }

  onControlChange(id) {
    if (this.isControlHidden(id)) return;
    if (id === 'play') { this._seq.t = 0; this._seq.on = true; }
    else if (id === 'hi' || id === 'lo') { this._o2 = id; this.mode = id; }
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    if (!this._seq.on) return;
    this._seq.t += d;
    if (this._seq.t >= PLAY_S) this._seq.on = false;
  }

  busy() { return this._seq.on; }

  /** Pop-in for the nth step of the beat's little sequence, or null if it is not due yet. */
  _p(i, gap = 0.26) {
    const t = this._seq.t - 0.1 - i * gap;
    if (t <= 0) return null;
    return { scale: 0.62 + 0.38 * Math.min(1, t / 0.36), alpha: Math.min(1, t / 0.28) };
  }
  /** How far the cell has played, 0..1, or 1 once it has settled. */
  _run() { return this._seq.on ? Math.max(0, Math.min(1, (this._seq.t - 0.2) / 1.2)) : 1; }
  /** How much of a card's picture is drawn, 0 before its pop-in and 1 after. */
  _k(i) { return this._p(i) ? 1 : 0.01; }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, 500);
    const heads = ['dominant = shows in a hybrid', 'one working copy is enough', 'a jammer beats a sender',
      'both show, in different conditions', 'common is not dominant', 'what it nails'];
    pill(ctx, c, heads[this.stage], 20, HEAD, { bg: c.s5, size: 16, align: 'left' });
    if (this.stage === S_DEF) this._drawDef(ctx, c, t);
    else if (this.stage === S_ONE) this._drawOne(ctx, c, t);
    else if (this.stage === S_JAM) this._drawJam(ctx, c, t);
    else if (this.stage === S_O2) this._drawO2(ctx, c, t);
    else if (this.stage === S_FREQ) this._drawFreq(ctx, c, t);
    else this._drawNails(ctx, c, t);
  }

  /** One of the three boxes a mechanism beat is built from. */
  _box(ctx, c, t, i, gene, gt, o) {
    const b = { x: BOX.xs[i], y: BOX.y, w: BOX.w, h: BOX.h };
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    if (o.ring) {
      rr(ctx, b.x - 3, b.y - 3, b.w + 6, b.h + 6, 13);
      ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke();
    }
    const q = this._p(i);
    // the box is labelled in this gene's own letters (RR/Rr/rr, NN/NS/SS), never
    // the internal AA/Aa/aa key, which the chips underneath contradict
    pill(ctx, c, gtLabel(gene, gt), b.x + b.w / 2, b.y + 20, { bg: o.ring ? c.accent : MUTE(c), size: 18, display: true, ...(q || {}) });
    drawCellScene(ctx, c, gene, gt, b.x + b.w / 2, b.y + 116, o.s ?? 1, {
      t, ph: o.ph, k: this._k(i), sub: o.sub, inK: o.inK, showProt: true,
    });
    if (o.chip) pill(ctx, c, o.chip, b.x + b.w / 2, b.y + b.h - 20, { bg: o.chipBg ?? c.s5, size: 15, ...(q || {}) });
    return b;
  }

  // -- Beat 0: what the word means ---------------------------------------------------------------

  _drawDef(ctx, c, t) {
    const gene = geneOf(0);
    const b = this._box(ctx, c, t, 1, gene, 'Aa', { ph: 'round', ring: true, chip: 'the hybrid' });
    this._box(ctx, c, t, 0, gene, 'AA', { ph: 'round', chip: 'two R' });
    this._box(ctx, c, t, 2, gene, 'aa', { ph: 'wrinkled', chip: 'two r' });
    pill(ctx, c, 'the hybrid is the only one that counts', b.x + b.w / 2, CHIP1, {
      bg: c.warning, size: 16, ...(this._p(3) || {}),
    });
    const a = pill(ctx, c, 'R', 60, CHIP2, { bg: c.s1, size: 17 });
    pill(ctx, c, 'shows in it', a.x0 + a.w + 8, CHIP2, { bg: c.good, size: 16, align: 'left' });
    const d = pill(ctx, c, 'r', 250, CHIP2, { bg: c.s2, size: 17 });
    pill(ctx, c, 'does not', d.x0 + d.w + 8, CHIP2, { bg: MUTE(c), size: 16, align: 'left' });
    pill(ctx, c, 'why it shows varies', 20, CHIP3, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'tap play to watch it again', 660, CHIP3, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // -- Beat 1: the ladder -------------------------------------------------------------------------

  _drawOne(ctx, c, t) {
    const run = this._run();
    const ladder = [
      { n: 0, amt: 0, chip: 'nothing', col: MUTE(c), ph: 'wrinkled' },
      { n: 1, amt: 0.58, chip: 'enough', col: c.good, ph: 'round' },
      { n: 2, amt: 1, chip: 'spare', col: c.good, ph: 'round' },
    ];
    for (let i = 0; i < 3; i++) {
      const L = ladder[i];
      const b = { x: BOX.xs[i], y: BOX.y, w: BOX.w, h: BOX.h };
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      const q = this._p(i);
      pill(ctx, c, L.n === 0 ? '0 copies' : `${L.n} cop${L.n > 1 ? 'ies' : 'y'}`, b.x + b.w / 2, b.y + 20, {
        bg: MUTE(c), size: 16, ...(q || {}),
      });
      if (L.n) {
        for (let k = 0; k < L.n; k++) {
          drawProtein(ctx, c, 'work', b.x + b.w / 2 + (k - (L.n - 1) / 2) * 62, b.y + 78, 0.88, { t, sub: true, inK: run });
        }
      } else {
        // the empty slot the working copy would have filled
        ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + 78, 26, 0, Math.PI * 2);
        ctx.strokeStyle = alpha2(c); ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]); ctx.stroke(); ctx.setLineDash([]);
      }
      drawPhen(ctx, c, L.ph, b.x + b.w / 2, b.y + 142, 28, { t, k: this._k(i) });
      // how much branched starch there is
      const bx = b.x + 30, bw = b.w - 60, by = b.y + 186;
      rr(ctx, bx, by - 13, bw, 30, 15);
      ctx.fillStyle = darken(MUTE(c), 0.28); ctx.fill();
      rr(ctx, bx, by - 15, bw, 30, 15);
      ctx.fillStyle = MUTE(c); ctx.fill();
      const fw = (b.w - 64) * L.amt;
      if (fw > 2) {
        rr(ctx, b.x + 32, by - 13, fw, 26, 13);
        ctx.fillStyle = darken(c.s3, 0.3); ctx.fill();
        rr(ctx, b.x + 32, by - 15, fw, 26, 13);
        ctx.fillStyle = c.s3; ctx.fill();
      }
      pill(ctx, c, L.chip, b.x + b.w / 2, b.y + b.h - 14, { bg: L.col, size: 16, ...(q || {}) });
    }
    const q3 = this._p(3);
    pill(ctx, c, 'one working copy is already enough', 20, CHIP1, { bg: c.warning, size: 16, align: 'left', ...(q3 || {}) });
    pill(ctx, c, 'so R is dominant', 660, CHIP1, { bg: c.s5, size: 15, align: 'right', ...(q3 || {}) });
    const a = pill(ctx, c, 'R', 60, CHIP2, { bg: c.s1, size: 17 });
    pill(ctx, c, 'dominant', a.x0 + a.w + 8, CHIP2, { bg: c.good, size: 16, align: 'left' });
    const d = pill(ctx, c, 'r', 250, CHIP2, { bg: c.s2, size: 17 });
    pill(ctx, c, 'hides behind it', d.x0 + d.w + 8, CHIP2, { bg: MUTE(c), size: 16, align: 'left' });
    drawPhen(ctx, c, 'round', 620, CHIP2, 24, { t });
    pill(ctx, c, 'the round pea', 20, CHIP3, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'tap play to watch it again', 660, CHIP3, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // -- Beat 2: the jammer ------------------------------------------------------------------------

  _drawJam(ctx, c, t) {
    const rows = [
      { a: 'work', b: null, chip: 'signal', col: c.good, sub: 'alone' },
      { a: 'work', b: 'jam', chip: 'no signal', col: c.bad, sub: 'beside a jammer' },
      { a: 'jam', b: 'jam', chip: 'no signal', col: c.bad, sub: 'two jammers' },
    ];
    for (let i = 0; i < 3; i++) {
      const R = rows[i];
      const b = { x: BOX.xs[i], y: BOX.y, w: BOX.w, h: BOX.h };
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      const q = this._p(i);
      pill(ctx, c, R.sub, b.x + b.w / 2, b.y + 20, { bg: MUTE(c), size: 15, ...(q || {}) });
      const cy = b.y + 88;
      if (R.b) {
        drawProtein(ctx, c, R.a, b.x + b.w / 2 - 30, cy, 0.8, { t });
        drawProtein(ctx, c, R.b, b.x + b.w / 2 + 30, cy, 0.8, { t });
        ctx.beginPath();
        ctx.moveTo(b.x + b.w / 2 - 12, cy + 10);
        ctx.lineTo(b.x + b.w / 2 + 12, cy + 10);
        ctx.strokeStyle = c.s6; ctx.lineWidth = 3; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
      } else {
        drawProtein(ctx, c, R.a, b.x + b.w / 2, cy, 0.84, { t });
      }
      drawPhen(ctx, c, R.chip, b.x + b.w / 2, b.y + 152, 36, { t, k: this._k(i) });
      pill(ctx, c, R.chip, b.x + b.w / 2, b.y + b.h - 20, { bg: R.col, size: 16, ...(q || {}) });
    }
    const q3 = this._p(3);
    pill(ctx, c, 'the jammer blocks a working copy', 20, CHIP1, { bg: c.warning, size: 16, align: 'left', ...(q3 || {}) });
    pill(ctx, c, 'so J is dominant', 660, CHIP1, { bg: c.s5, size: 15, align: 'right', ...(q3 || {}) });
    const a = pill(ctx, c, 'J', 60, CHIP2, { bg: c.s2, size: 17 });
    pill(ctx, c, 'dominant', a.x0 + a.w + 8, CHIP2, { bg: c.good, size: 16, align: 'left' });
    const d = pill(ctx, c, 'S', 250, CHIP2, { bg: c.s1, size: 17 });
    pill(ctx, c, 'hides behind it', d.x0 + d.w + 8, CHIP2, { bg: MUTE(c), size: 16, align: 'left' });
    pill(ctx, c, 'a jammer can be the loud one', 20, CHIP3, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'tap play to watch it again', 660, CHIP3, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // -- Beat 3: the sickle hybrid, with oxygen as a live dial --------------------------------------

  _drawO2(ctx, c, t) {
    const gene = geneOf(3);
    const key = this._o2;
    for (let i = 0; i < 3; i++) {
      const gt = ['AA', 'Aa', 'aa'][i];
      const ph = truthOf(gene, gt, key);
      this._box(ctx, c, t, i, gene, gt, { ph, s: 1.02, ring: gt === 'Aa', chip: ph, chipBg: phenCol(c, ph) });
    }
    pill(ctx, c, 'the hybrid', BOX.xs[1] + BOX.w / 2, BOX.y - 22, { bg: c.accent, size: 15 });
    const q3 = this._p(3);
    pill(ctx, c, key === 'hi' ? 'oxygen high: well' : 'oxygen low: sickles a little', 20, CHIP1, {
      bg: key === 'hi' ? c.warning : c.s7, size: 16, align: 'left', ...(q3 || {}),
    });
    pill(ctx, c, 'the same cell, two readings', 660, CHIP1, { bg: c.s5, size: 15, align: 'right', ...(q3 || {}) });
    const a = pill(ctx, c, 'N', 60, CHIP2, { bg: c.s1, size: 17 });
    pill(ctx, c, 'shows on its own', a.x0 + a.w + 8, CHIP2, { bg: c.good, size: 16, align: 'left' });
    const d = pill(ctx, c, 'S', 340, CHIP2, { bg: c.s2, size: 17 });
    pill(ctx, c, 'shows at low oxygen', d.x0 + d.w + 8, CHIP2, { bg: c.warning, size: 16, align: 'left' });
    pill(ctx, c, 'neither is dominant here', 20, CHIP3, { bg: c.warning, size: 16, align: 'left' });
    pill(ctx, c, 'turn the oxygen dial', 660, CHIP3, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  // -- Beat 4: common is not dominant ------------------------------------------------------------

  _drawFreq(ctx, c, t) {
    // One card per half of the claim. Each draws the *dominant's* phenotype, so
    // the picture never contradicts the letter marked dominant the way a blue
    // eye beside "B, dominant" did. The frequency chip names the allele it is
    // about: "rare" on the short allele alone, and "b, common" on the recessive
    // one, so nothing on the right card attaches "common" to the dominant B.
    const cards = [
      { x: 26, g: geneOf(4), ph: 'short', a: 'a short one is dominant', chip: 'rare', chipBg: 's6' },
      { x: 352, g: geneOf(5), ph: 'brown', a: 'blue is the recessive one', chip: 'common', chipBg: 's1', rec: true },
    ];
    for (let i = 0; i < 2; i++) {
      const C = cards[i];
      const g = C.g;
      const domAl = g.dom === 'B' ? g.B : g.A;
      const recAl = g.dom === 'B' ? g.A : g.B;
      const b = { x: C.x, y: 92, w: 302, h: 252 };
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      const q = this._p(i);
      pill(ctx, c, g.name, b.x + b.w / 2, b.y + 20, { bg: c[g.col], size: 15, ...(q || {}) });
      drawPhen(ctx, c, C.ph, b.x + b.w / 2, b.y + 94, 44, { t, k: this._k(i) });
      // the dominant letter, in its own allele's colour, as on the s02 board
      const d = pill(ctx, c, domAl.letter, b.x + 52, b.y + 160, {
        bg: domAl === g.A ? c.s1 : c.s2, size: 18, ...(q || {}),
      });
      pill(ctx, c, 'dominant', d.x0 + d.w + 8, b.y + 160, { bg: c.good, size: 15, align: 'left', ...(q || {}) });
      // and the frequency, labelled with the allele it belongs to
      if (C.rec) {
        const r = pill(ctx, c, recAl.letter, b.x + 52, b.y + 196, {
          bg: recAl === g.A ? c.s1 : c.s2, size: 18, ...(q || {}),
        });
        pill(ctx, c, C.chip, r.x0 + r.w + 8, b.y + 196, { bg: c[C.chipBg], size: 16, align: 'left', ...(q || {}) });
      } else {
        pill(ctx, c, C.chip, b.x + 52, b.y + 196, { bg: c[C.chipBg], size: 16, ...(q || {}) });
      }
      pill(ctx, c, C.a, b.x + b.w / 2, b.y + 232, { bg: MUTE(c), size: 15, ...(q || {}) });
    }
    drawKabir(ctx, c, 566, 462, 0.7, 'think', t);
    pill(ctx, c, 'Kabir', 566, 476, { bg: c.s2, size: 14 });
    pill(ctx, c, 'dominant is not common', 20, CHIP1, { bg: c.warning, size: 16, align: 'left', ...(this._p(2) || {}) });
    pill(ctx, c, 'recessive is not rare', 20, CHIP2, { bg: c.warning, size: 16, align: 'left', ...(this._p(2) || {}) });
    pill(ctx, c, 'a recipe, not a drawing', 20, CHIP3, { bg: c.s5, size: 16, align: 'left', ...(this._p(3) || {}) });
    pill(ctx, c, 'how two recipes behave together in a cell', 20, 492, { bg: c.s5, size: 15, align: 'left', ...(this._p(3) || {}) });
  }

  // -- Beat 5: the takeaway ----------------------------------------------------------------------

  _drawNails(ctx, c, t) {
    const lines = [
      ['dominant = shows in a hybrid', c.warning],
      ['usually: one working copy is enough', c.good],
      ['sometimes: the broken one jams', c.bad],
      ['never: common, strong or better', c.s5],
    ];
    for (let i = 0; i < 4; i++) {
      const q = this._p(i, 0.24);
      if (!q) continue;
      pill(ctx, c, lines[i][0], W / 2, 112 + i * 54, { bg: lines[i][1], size: 19, ...q });
    }
    const mini = [
      { g: geneOf(0), gt: 'Aa', ph: 'round' },
      { g: geneOf(1), gt: 'Aa', ph: 'no signal' },
      { g: geneOf(3), gt: 'Aa', ph: 'sickles' },
    ];
    for (let i = 0; i < 3; i++) {
      const M = mini[i];
      const x = 122 + i * 218;
      const q = this._p(4 + i, 0.18);
      if (!q) continue;
      rr(ctx, x - 90, 344, 180, 126, 11);
      ctx.fillStyle = mix(c.bgSurface, M.g.col, 0.28); ctx.fill();
      drawCellScene(ctx, c, M.g, M.gt, x, 390, 0.8, { t, ph: M.ph, k: 1, showProt: true });
      pill(ctx, c, M.g.name, x, 456, { bg: c[M.g.col], size: 14 });
    }
    pill(ctx, c, 'tap play to read it again', 660, 496, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
