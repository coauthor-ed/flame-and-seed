/**
 * ChainBuilderScene-any-order-same - blk-l04-05-02-s05 (what-if). Kabir's
 * only-the-counts-matter world: a chain is told by how many beads of each kind of
 * side chain it carries, and by nothing else, so twenty beads make only as many
 * chains as there are recipes of those counts, 1,771 of them - about two
 * thousand, not enough to run a single yeast. Previewed: with so few shapes there
 * are not enough different cutters even for the sugars of one seed. He puts the
 * order back.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the twenty beads, the predict question, and the dial hidden so the
 *             learner has to commit to an answer first.
 *   1 run   - the dial. OFF: 20 to the 20th chains, every order its own machine.
 *             ON: 1,771 recipes, and two cutter shapes for six sugars.
 *   2 nails - fold both chains: the order of the beads is what shapes the fold.
 *
 * Canvas: the beads regroup into a fold as you tap, the cutter shelf runs one
 * sugar at a time, the counts pop; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, pill, popAt, font, drawCard, drawWall, drawShelf, mix, darken, lighten,
  ellipse, blob, alpha, rr, outBack, cushion,
  Chain, chainBead, drawChainRow, drawSideChain, drawMark, beadCol, clsOf, classInfo, recipes, thousands, powText,
} from './ChainBuilderKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const SHELF_Y = 460;
const FOOT_Y = 492;
/** The twenty beads, in the mixed order AminoKit hands out. */
const TWENTY = 'ASKVDGMTRIECLHNQPFYW'.split('');
/** The ten beads whose two orders the last beat folds into two machines. */
const TEN = ['V', 'S', 'K', 'D', 'A', 'G', 'N', 'T', 'C', 'E'];
/** The same ten beads, with the two charged ones moved to the far side. */
const TEN_B = ['V', 'S', 'A', 'G', 'N', 'K', 'D', 'T', 'C', 'E'];
/** How far each personality pushes the fold out, or pulls it in. */
const FOLD_R = { oily: 0.68, polar: 0.9, plus: 1.12, minus: 1.34 };
/** The six sugars one seed carries; each has the notch only its own cutter makes.
 *  All six are sugars a seed really does carry: glucose, fructose and sucrose in
 *  every seed, maltose in a germinating cereal seed, galactose and raffinose in
 *  the oligosaccharides of a legume seed. (Lactose is milk sugar, made in the
 *  mammary gland, so it has no place here.) */
const SUGARS = [
  { name: 'glucose', notch: 0 }, { name: 'fructose', notch: 1 },
  { name: 'galactose', notch: 2 }, { name: 'maltose', notch: 3 },
  { name: 'sucrose', notch: 4 }, { name: 'raffinose', notch: 5 },
];
const REAL_CUTTERS = [0, 1, 2, 3, 4, 5];
const KABIR_CUTTERS = [0, 3];

const PANEL = { w: 310, h: 178 };
const CUT = { x: 20, y: 252, w: 640, h: 182 };
const RIB_R = 54;
const LAY = [{ cx: W / 2, y: 112, pitch: 44 }, { cx: W / 2, y: 300, pitch: 44 }];
const FOLD_CY = [190, 378];

export class ChainBuilderSceneAnyOrderSame extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A world in which a chain is told only by how many oily, polar, plus and minus beads it carries, so any two ' +
    'chains with the same counts behave the same. With that dial on, twenty beads make only 1,771 different ' +
    'chains, one for each recipe of bead counts, instead of 20 to the 20th: about two thousand shapes in the ' +
    'whole world, not enough to run a single yeast, and only two cutter shapes for the six sugars of one seed, ' +
    'so four of the sugars go uncut. With the dial off, every order is its own machine: fold two chains of the ' +
    'same ten beads in a different order and they take different shapes, because the order of the beads is the ' +
    'information.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Only the counts matter: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Only the counts matter: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'try', label: 'Try the sugars' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._cutT = -1;
    this._cutAt = -1;
    this._chains = [new Chain(TEN), new Chain(TEN_B)];
    this._fold = [0, 0];
    this._verdictAt = -1;
  }

  lensRows() { return []; }

  enter(stage) {
    this._cutT = -1;
    this._fold = [0, 0];
    this._verdictAt = -1;
    if (stage === S_SETUP) this._dialled = false;
    for (let i = 0; i < 2; i++) {
      this._chains[i].flipped = false;
      this._chains[i].goal(LAY[i]);
      this._chains[i].snap();
    }
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    return id === 'try' && this.stage !== S_RUN;
  }

  isControlDisabled() { return this.busy(); }

  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._cutT = 0;
      this._cutAt = 0;
      this._fold = [0, 0];
      this._verdictAt = -1;
    } else if (id === 'try') {
      this._cutT = 0;
      this._cutAt = 0;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (this.stage === S_NAILS) {
      for (let i = 0; i < 2; i++) {
        if (Math.abs(p.y - LAY[i].y) < 52) { this._foldOne(i); return; }
      }
      return;
    }
    if (p.x > CUT.x && p.x < CUT.x + CUT.w && p.y > CUT.y && p.y < CUT.y + CUT.h && this._cutT < 0) {
      this._cutT = 0;
      this._cutAt = 0;
      this.requestUiUpdate?.();
    }
  }

  _foldOne(i) {
    if (this._fold[i] > 0) return;
    this._fold[i] = 0.001;
    this.requestUiUpdate?.();
  }

  // -- model --------------------------------------------------------------------

  update(d) {
    for (let i = 0; i < 2; i++) {
      this._chains[i].goal(LAY[i]);
      this._chains[i].step(d);
      if (this._fold[i] > 0) this._fold[i] = Math.min(1, this._fold[i] + d / 0.9);
    }
    if (this._cutT >= 0 && this._cutT < 1.5) this._cutT = Math.min(1.5, this._cutT + d);
    if (this._cutAt >= 0) this._cutAt = Math.min(1.6, this._cutAt + d);
    // the resolve moment: both chains folded, and in the real world the folds differ
    if (this.stage === S_NAILS && this._fold[0] >= 1 && this._fold[1] >= 1 && this._verdictAt < 0) {
      this._verdictAt = 0;
      if (this.mode === 'off') this.celebrate(W / 2, 250, 36);
    }
    if (this._verdictAt >= 0) this._verdictAt = Math.min(2.4, this._verdictAt + d);
  }

  busy() {
    return (this._cutT >= 0 && this._cutT < 1.5)
      || (this._verdictAt >= 0 && this._verdictAt < 2.4)
      || this._fold.some((f) => f > 0 && f < 1);
  }

  // -- paint --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, SHELF_Y);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else if (this.stage === S_NAILS) this._drawNails(ctx, c, t);
    else this._drawRun(ctx, c, t);
  }

  // -- beat 0: the predict question ---------------------------------------------

  _drawSetup(ctx, c, t) {
    pill(ctx, c, "Kabir's only-the-counts-matter world", W / 2, 40, { bg: c.warning, size: 15 });
    for (let i = 0; i < TWENTY.length; i++) {
      chainBead(ctx, c, TWENTY[i], 50 + i * 29, 100, 13, {});
    }
    pill(ctx, c, 'twenty beads, joined in a row', W / 2, 142, { bg: c.accent, size: 15 });
    this._panel(ctx, c, t, 20, c.accent, 'order matters', false, 1, 160);
    this._panel(ctx, c, t, 350, c.warning, 'only the counts matter', true, 1, 160);
    drawYeast(ctx, c, 604, 388, 0.9, true);
    pill(ctx, c, 'not one yeast', 604, 442, { bg: c.bad, size: 15 });
    // the world recedes while the learner is still making up their mind
    ctx.fillStyle = alpha(c.bgDeep, 0.6);
    ctx.fillRect(0, 0, W, H);
    drawCard(ctx, c, 56, 336, 316, 96);
    // the card poses the question and never answers it: the count itself is the
    // learner's to predict, so only the world's rule is named here
    pill(ctx, c, 'only the counts matter', 214, 362, { bg: c.warning, size: 15 });
    const p = popAt(this.age, 0.5);
    pill(ctx, c, 'predict: how many chains?', 214, 400, {
      bg: c.warning, size: 15, scale: p ? p.scale : 1 + 0.05 * Math.sin(t * 4), alpha: p ? p.alpha : 1,
    });
  }

  // -- beat 1: the dial ---------------------------------------------------------

  _drawRun(ctx, c, t) {
    const kabir = this.mode === 'on';
    pill(ctx, c, kabir ? "Kabir's world: only the counts matter" : 'the real world: every order is a new machine',
      W / 2, 34, { bg: kabir ? c.warning : c.accent, size: 15 });
    this._panel(ctx, c, t, 20, c.accent, 'the real world', false, kabir ? 0 : 1);
    this._panel(ctx, c, t, 350, c.warning, "Kabir's world", true, kabir ? 1 : 0);
    this._drawCutters(ctx, c, t, kabir);
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', W / 2, FOOT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (kabir) {
      pill(ctx, c, `${thousands(recipes(20))} shapes, over and over`, 190, FOOT_Y, { bg: c.bad, size: 15 });
      pill(ctx, c, 'not enough cutters for one seed', 484, FOOT_Y, { bg: c.bgSurface, size: 14, ink: c.label });
    } else {
      pill(ctx, c, `twenty beads: ${powText(20, 20)}`, 200, FOOT_Y, { bg: c.good, size: 15 });
      pill(ctx, c, 'every order a new machine', 480, FOOT_Y, { bg: c.bgSurface, size: 14, ink: c.label });
    }
  }

  /** One world: twenty beads, or the same twenty told off as a recipe of counts. */
  _panel(ctx, c, t, x, col, title, kabir, live, y = 62) {
    const PANEL = { w: 310, h: 178, y };
    ctx.save();
    if (!live) ctx.globalAlpha *= 0.42;
    drawCard(ctx, c, x, PANEL.y, PANEL.w, PANEL.h);
    const head = live ? col : c.raised;
    pill(ctx, c, title, x + PANEL.w / 2, PANEL.y + 24, { bg: head, size: 15, ink: live ? c.bgDeep : c.labelMuted });
    if (kabir) {
      // the same twenty beads, but told off as counts: 8 oily, 7 polar, 3 plus, 2 minus
      const groups = [['oily', 8], ['polar', 7], ['plus', 3], ['minus', 2]];
      let gx = x + 36;
      for (const [id, n] of groups) {
        const gc = c[classInfo(id).col];
        for (let i = 0; i < n; i++) {
          dot(ctx, cx2(gx, i), PANEL.y + 60 + Math.floor(i / 4) * 15, 6, gc);
        }
        pill(ctx, c, `${n} ${id}`, gx + 22, PANEL.y + 108, { bg: gc, size: 14 });
        gx += 70;
      }
    } else {
      for (let i = 0; i < TWENTY.length; i++) {
        dot(ctx, x + 32 + i * 14, PANEL.y + 62, 6, beadCol(c, TWENTY[i]));
      }
    }
    ctx.fillStyle = live ? c.label : c.labelMuted;
    ctx.font = font(c, 800, 24, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const known = this.stage !== S_SETUP;
    ctx.fillText(known ? (kabir ? thousands(recipes(20)) : powText(20, 20)) : '?', x + PANEL.w / 2, PANEL.y + 134);
    pill(ctx, c, kabir ? 'chains: one per recipe' : 'different chains', x + PANEL.w / 2, PANEL.y + 162, {
      bg: head, size: 14, ink: live ? c.bgDeep : c.labelMuted,
    });
    ctx.restore();
  }

  /** The preview: six sugars, and the cutters this world has for them. */
  _drawCutters(ctx, c, t, kabir) {
    drawCard(ctx, c, CUT.x, CUT.y, CUT.w, CUT.h);
    pill(ctx, c, 'preview: the cutters a seed needs', CUT.x + 16, CUT.y + 24, { bg: c.accent, size: 15, align: 'left' });
    const cutters = kabir ? KABIR_CUTTERS : REAL_CUTTERS;
    const run = this._cutT < 0 ? 0 : Math.min(1, this._cutT / 1.1);
    SUGARS.forEach((sg, i) => {
      const cx = CUT.x + 62 + i * 100;
      const k = Math.min(1, Math.max(0, (run - i * 0.09) / 0.5));
      const notch = cutters[i % cutters.length];
      const works = notch === sg.notch;
      ctx.save();
      ctx.globalAlpha *= 0.35 + 0.65 * k;
      drawCutter(ctx, c, cx, CUT.y + 80, notch, t, works && k > 0.9);
      drawSugar(ctx, c, cx, CUT.y + 118, 15);
      if (k > 0.05) drawMark(ctx, c, cx, CUT.y + 146, 0.75, works ? 'tick' : 'cross', works ? c.good : c.bad);
      ctx.restore();
      pill(ctx, c, sg.name, cx, CUT.y + 172, {
        bg: works && k > 0.5 ? c.good : c.raised, size: 14, ink: works && k > 0.5 ? c.bgDeep : c.labelMuted,
      });
    });
    const p = popAt(Math.max(0, this._cutAt), 0.1);
    pill(ctx, c, kabir ? 'two shapes: four sugars go uncut' : 'six shapes: one for each sugar',
      CUT.x + CUT.w - 16, CUT.y + 24, { bg: kabir ? c.bad : c.good, size: 14, align: 'right', ...(p || {}) });
  }

  // -- beat 2: the fold is the sequence -----------------------------------------

  _drawNails(ctx, c, t) {
    const kabir = this.mode === 'on';
    pill(ctx, c, 'the same ten beads, two orders', W / 2, 34, { bg: c.accent, size: 15 });
    for (let i = 0; i < 2; i++) {
      const ch = this._chains[i];
      const f = this._fold[i];
      pill(ctx, c, i === 0 ? 'chain 1' : 'chain 2', W / 2, LAY[i].y - 40, {
        bg: i === 0 ? c.accent : c.good, size: 15,
      });
      if (f <= 0) {
        drawChainRow(ctx, c, ch, LAY[i], { r: 17, side: 12, t, charge: true });
        pill(ctx, c, 'tap to fold it', W / 2, LAY[i].y + 40, {
          bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 4),
        });
        continue;
      }
      this._drawFold(ctx, c, t, ch, f, FOLD_CY[i], kabir);
    }
    if (this._fold[0] >= 1 && this._fold[1] >= 1) {
      const p = popAt(Math.max(0, this._verdictAt), 0);
      if (kabir) {
        pill(ctx, c, 'the same machine: only the counts count', W / 2, 440, { bg: c.bad, size: 15, ...(p || {}) });
      } else {
        pill(ctx, c, 'two different machines', W / 2, 440, { bg: c.good, size: 15, ...(p || {}) });
      }
    } else {
      pill(ctx, c, 'fold both chains, then read them', W / 2, 440, {
        bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4),
      });
    }
    pill(ctx, c, kabir ? "Kabir's world: only the counts matter" : 'the real world: order matters', W / 2, FOOT_Y, {
      bg: kabir ? c.warning : c.good, size: 15,
    });
  }

  /**
   * A folded chain: the beads leave the row and ring a closed loop whose shape
   * each bead's own personality sets, so a different order really does give a
   * different machine. Where the order means nothing, every bead sits at the
   * same radius, and both chains fold to the same loop.
   */
  _drawFold(ctx, c, t, ch, f, cy, kabir) {
    const n = ch.n;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      const r = RIB_R * (kabir ? 1 : FOLD_R[clsOf(ch.codes[i])]);
      const tx = LAY[0].cx + Math.cos(a) * r;
      const ty = cy + Math.sin(a) * r * 0.62;
      const p = ch.pos[i];
      const k = outBack(Math.max(0, Math.min(1, (f - i * 0.03) / 0.7)));
      pts.push({ x: p.x + (tx - p.x) * k, y: p.y + (ty - p.y) * k, code: ch.codes[i], k });
    }
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const mid = (p, q) => [(p.x + q.x) / 2, (p.y + q.y) / 2];
    ctx.beginPath();
    const m0 = mid(pts[n - 1], pts[0]);
    ctx.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const m = mid(p, pts[(i + 1) % n]);
      ctx.quadraticCurveTo(p.x, p.y, m[0], m[1]);
    }
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = darken(c.stroke, 0.35);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = c.stroke;
    ctx.stroke();
    ctx.restore();
    for (const p of pts) {
      if (p.k > 0.2) drawSideChain(ctx, c, p.x, p.y + 15, 8, p.code, { t });
      chainBead(ctx, c, p.code, p.x, p.y, 11 * (0.35 + 0.65 * p.k), { charge: 0 });
    }
  }
}

const cx2 = (gx, i) => gx + (i % 4) * 15;

/** A plain class-coloured dot, for the many-bead rows where a letter will not fit. */
function dot(ctx, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r - 0.6, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
}

/** A yeast: a little cell with a bud, so "not one yeast" has something to look at. */
function drawYeast(ctx, c, x, y, s, dead) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  blob(ctx, 0, 4, 25, 23, 7, 0.1, 1.2);
  ctx.fillStyle = darken(c.broth, 0.35);
  ctx.fill();
  blob(ctx, 0, 0, 25, 23, 7, 0.1, 1.2);
  ctx.fillStyle = c.broth;
  ctx.fill();
  ellipse(ctx, -9, -9, 8, 4.5, -0.5);
  ctx.fillStyle = lighten(c.broth, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(25, 7, 9, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.broth, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(25, 5, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = c.broth;
  ctx.fill();
  const ink = darken(c.broth, 0.6);
  if (dead) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const s2 of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s2 * 4 - 3, -6);
      ctx.lineTo(s2 * 4 + 3, 0);
      ctx.moveTo(s2 * 4 + 3, -6);
      ctx.lineTo(s2 * 4 - 3, 0);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-6, 11);
    ctx.lineTo(6, 11);
    ctx.stroke();
  } else {
    for (const s2 of [-1, 1]) {
      ellipse(ctx, s2 * 7, -3, 3.4, 4.4);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 2, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** A cutter: a blade with one notch, and only the matching sugar fits it. */
function drawCutter(ctx, c, x, y, notch, t, works) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5 + (works ? 0.05 : 0.12) * Math.sin(t * 5));
  rr(ctx, -7, 2, 14, 32, 6);
  ctx.fillStyle = darken(c.wood, 0.4);
  ctx.fill();
  rr(ctx, -8, -1, 14, 32, 6);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-5, -5);
  ctx.lineTo(28, -18);
  ctx.lineTo(30, -7);
  ctx.lineTo(-5, 2);
  ctx.closePath();
  ctx.fillStyle = darken(c.stroke, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-5, -7);
  ctx.lineTo(28, -20);
  ctx.lineTo(29, -13);
  ctx.lineTo(-5, -1);
  ctx.closePath();
  ctx.fillStyle = mix(c.glass, c.label, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1, -4);
  ctx.lineTo(8, -12 + notch * 2.2);
  ctx.lineTo(15, -4);
  ctx.lineWidth = 3;
  ctx.strokeStyle = works ? c.good : c.bad;
  ctx.stroke();
  ctx.restore();
}

/** A sugar: a ring with a face; only the cutter with its notch opens it. */
function drawSugar(ctx, c, x, y, r) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = darken(c.s1, 0.3);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = c.s1;
  ctx.stroke();
  ellipse(ctx, x - r * 0.3, y - r * 0.42, r * 0.26, r * 0.14, -0.5);
  ctx.fillStyle = lighten(c.s1, 0.55);
  ctx.fill();
  const ink = darken(c.s1, 0.6);
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.32, y - r * 0.06, 2.5, 3.1);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + r * 0.32, r * 0.26, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}
