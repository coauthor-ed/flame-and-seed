/**
 * DropsOnACoinScene-three-forces - blk-l02-03-03-s04 (explain). The three pulls
 * between molecules, one beat at a time, in the cut-away the previous slide
 * built: water held by hydrogen bonds, nail-polish remover by dipole forces,
 * mustard oil by dispersion alone, and then the ghee on the dal that water
 * squeezes out.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 The marks   - water in the cut-away: a negative corner beside a positive
 *                   hydrogen, every molecule held by several neighbours.
 *   1 The name    - it is a hydrogen bond; two hydrogens and two lone pairs make
 *                   four of them, and together they hold thirty-one drops.
 *   2 Dipole      - the remover still lines up positive to negative, more weakly.
 *   3 Dispersion  - oil has no charged sides; only the weakest tug holds it.
 *   4 The three   - all three side by side, strongest to weakest.
 *   5 The dal     - water crowds in and the ghee is squeezed out into a bead.
 *
 * Canvas: molecules finding their neighbours and a bead of ghee rising. Every
 * beat replays its own move with "run it again", and a tap picks a molecule out.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, font, ellipse, mix, leader, alpha } from '../shared/StoryKit.js';
import {
  LIQUIDS, THREE, MoleculeField, drawMol, drawCoin, drawDome, capFor, drawMark,
  drawLinkSquares, drawPullBar, drawDalPot, drawTug, drawChargeMark, liqCol, forceName, pairPullOf,
} from './DropletKit.js';

const S_MARKS = 0, S_NAME = 1, S_DIPOLE = 2, S_DISP = 3, S_THREE = 4, S_DAL = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_MARKS, dwellMs: null }],
  [{ idx: S_NAME, dwellMs: null }],
  [{ idx: S_DIPOLE, dwellMs: null }],
  [{ idx: S_DISP, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_DAL, dwellMs: null }],
];

const LAY = {
  stage: { x: 16, y: 52, w: 400, h: 412 },
  side: { x: 432, y: 52, w: 232, h: 412 },
  grid: { x0: 96, y0: 130, dx: 100, dy: 74, cols: 3, rows: 3 },
  ev: { x: 16, y: 300, w: 400, h: 164 },      // the beat's evidence, under the molecules
};
const STAGE_LIQUID = { 0: 'water', 1: 'water', 2: 'remover', 3: 'oil', 4: 'water' };
const TITLES = ['the marks', 'the pull', 'the pull', 'the pull', 'the three pulls', 'the dal'];
const SEQ = 1.5;              // how long a beat's own move plays for

export class DropsOnACoinSceneThreeForces extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: each beat's move and the ghee rise
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The molecular cut-away, one step at a time. Water molecules each reach four neighbours: two of their ' +
    'hydrogens are slightly positive and the oxygen corner slightly negative, and those opposite partial ' +
    'charges close together are hydrogen bonds, the strongest of the three pulls. Nail-polish remover is ' +
    'polar but makes only one weaker dipole link per molecule. Mustard oil has no charged sides at all and ' +
    'is held only by the weakest dispersion tugs. Beside a pot of dal, water molecules crowd in and squeeze ' +
    'the ghee out into a bead on top.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Run it again' }];

  constructor(container, config) {
    super(container, config);
    this._field = new MoleculeField({
      box: { x: LAY.stage.x + 30, y: LAY.stage.y + 40, w: 321, h: 190 },
      cols: 4, rows: 3, pad: 18, scale: 0.92, stagger: 0.5, reach: 100,
    });
    this._picked = -1;
    this._seq = 0;
    this._u = 0;                 // the beat's own move, 0..1
    this._dal = 0;
  }

  enter(stage) {
    this._key = STAGE_LIQUID[stage] ?? 'water';
    this._field.set(this._key, 1);
    this._picked = -1;
    this._u = 0;
    this._seq = 0;
    this._dal = stage === S_DAL ? 0 : 0;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this._u = 0;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_MARKS; }

  pointerUp(p) {
    if (this.stage === S_DAL) return;
    let best = -1, bd = 1e9;
    this._field.mols.forEach((m, i) => {
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d < bd) { bd = d; best = i; }
    });
    this._picked = bd < 34 ? (this._picked === best ? -1 : best) : -1;
  }

  update(d) {
    this._field.step(d);
    if (this._u < 1) this._u = Math.min(1, this._u + d / SEQ);
    if (this.stage === S_DAL) this._dal = Math.min(1, this._dal + d / 1.8);
  }

  busy() {
    if (this._u < 1) return true;
    if (this._field.moving) return true;
    return this.stage === S_DAL && this._dal < 1;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawCard(ctx, c, LAY.stage.x, LAY.stage.y, LAY.stage.w, LAY.stage.h);
    pill(ctx, c, 'cut-away', LAY.stage.x + 12, LAY.stage.y + 20, { bg: c.s5, size: 14, align: 'left' });
    if (this.stage === S_DAL) this._drawPot(ctx, c, t);
    else this._drawField(ctx, c, t);
    drawCard(ctx, c, LAY.side.x, LAY.side.y, LAY.side.w, LAY.side.h);
    this._drawSide(ctx, c, t);
  }

  // -- the cut-away -----------------------------------------------------------------

  _drawField(ctx, c, t) {
    const st = this.stage;
    // One pair is pulled out and lit, on the beats that name a link.
    if (st === S_MARKS || st === S_NAME) {
      const m = this._field.mols[0];
      const n = this._field.mols[1];
      const p = this._field.siteAt(0, 0);
      const q = this._field.siteAt(1, 1);
      const k = Math.max(0, Math.min(1, (this._u - 0.15) / 0.4));
      drawTug(ctx, c, p.x, p.y, q.x, q.y, { k, t, fade: 1 });
      if (k > 0.4) {
        const a = popAt(this._u * SEQ, 0.2);
        if (a) pill(ctx, c, 'held', q.x + 46, q.y - 30, { bg: c.accent, size: 14, ...a });
      }
    }
    this._field.draw(ctx, c, t);
    if (this._picked >= 0 && this._picked < this._field.mols.length) {
      const m = this._field.mols[this._picked];
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (LIQUIDS[this._key].links) {
        const k = LIQUIDS[this._key].links;
        for (let i = 0; i < k; i++) {
          const a = this._field.siteAt(this._picked, i);
          const b = this._field.siteAt((this._picked + i + 1) % this._field.mols.length, 0);
          drawTug(ctx, c, a.x, a.y, b.x, b.y, { k: 0.8, t });
        }
      }
    }
    this._drawEvidence(ctx, c, t);
  }

  // -- the beat's evidence under the cut-away ----------------------------------------

  _drawEvidence(ctx, c, t) {
    const e = LAY.ev;
    const liq = LIQUIDS[this._key];
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(e.x + 16, e.y - 6);
    ctx.lineTo(e.x + e.w - 16, e.y - 6);
    ctx.stroke();
    ctx.restore();

    if (this.stage === S_MARKS) {
      // What the two marks mean.
      drawChargeMark(ctx, c, e.x + 34, e.y + 30, 1, 7);
      pill(ctx, c, 'partly positive', e.x + 60, e.y + 30, { bg: c.s2, size: 14, align: 'left' });
      drawChargeMark(ctx, c, e.x + 34, e.y + 76, -1, 7);
      pill(ctx, c, 'partly negative', e.x + 60, e.y + 76, { bg: c.s1, size: 14, align: 'left' });
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'every molecule: several neighbours', e.x + e.w / 2, e.y + 130, { bg: c.accent, size: 15, ...q });
      return;
    }
    if (this.stage === S_NAME) {
      // Two hydrogens, two lone pairs, four links - and the coin they hold up.
      drawLinkSquares(ctx, c, e.x + 20, e.y + 18, 4, liqCol(c, this._key), 14, 8);
      pill(ctx, c, '2 hydrogens + 2 lone pairs', e.x + 20, e.y + 62, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, '4 links each', e.x + 20, e.y + 100, { bg: liqCol(c, this._key), size: 15, align: 'left' });
      // The coin, with the dome those four links hold up.
      const cx = e.x + 300, cy = e.y + 66, r = 40;
      drawCoin(ctx, c, cx, cy, r);
      const cap = capFor(31, 31, r, LIQUIDS.water.tall, LIQUIDS.water.spread);
      drawDome(ctx, c, { x: cx, yBase: cy, a: cap.a, h: cap.h, col: liqCol(c, 'water'), rCoin: r });
      pill(ctx, c, '31 drops', cx, e.y + 130, { bg: c.accent, size: 16 });
      return;
    }
    if (this.stage === S_DIPOLE) {
      pill(ctx, c, 'water', e.x + 20, e.y + 30, { bg: liqCol(c, 'water'), size: 15, align: 'left' });
      drawLinkSquares(ctx, c, e.x + 150, e.y + 23, 4, liqCol(c, 'water'), 12, 6);
      pill(ctx, c, 'remover', e.x + 20, e.y + 74, { bg: liqCol(c, 'remover'), size: 15, align: 'left' });
      drawLinkSquares(ctx, c, e.x + 150, e.y + 67, 1, liqCol(c, 'remover'), 12, 6);
      pill(ctx, c, 'links each', e.x + 232, e.y + 74, { bg: c.labelMuted, size: 14, align: 'left' });
      drawPullBar(ctx, c, e.x + 20, e.y + 104, 200, 14, pairPullOf('remover'), liqCol(c, 'remover'));
      pill(ctx, c, 'weaker', e.x + 232, e.y + 111, { bg: c.labelMuted, size: 14, align: 'left' });
      return;
    }
    if (this.stage === S_DISP) {
      pill(ctx, c, 'no charged sides', e.x + 20, e.y + 28, { bg: c.labelMuted, size: 15, align: 'left' });
      pill(ctx, c, 'the weakest of the three', e.x + 20, e.y + 70, { bg: c.warning, size: 15, align: 'left' });
      // One pair, close up: the tug is there, and it is barely there.
      const py = e.y + 112;
      drawMol(ctx, c, 'oil', e.x + 254, py, 0.85, 0.12, { t, lock: 1, charges: false });
      drawMol(ctx, c, 'oil', e.x + 366, py, 0.85, 0.12, { t, lock: 1, charges: false });
      drawTug(ctx, c, e.x + 292, py, e.x + 328, py, { k: 0.6, t, disp: true, ph: 1.1 });
      pill(ctx, c, 'an instant tug', e.x + 310, py + 34, { bg: c.labelMuted, size: 13 });
      return;
    }
    // S_THREE: the three liquids side by side, each with its own pull.
    THREE.forEach((k, i) => {
      const x = e.x + 74 + i * 126;
      const pop = popAt(this._u * SEQ, i * 0.18);
      const y = e.y + 48;
      const disp = LIQUIDS[k].force === 'disp';
      drawMol(ctx, c, LIQUIDS[k].shape, x - 34, y, 0.62, 0.15, { t, lock: 1, charges: !disp });
      drawMol(ctx, c, LIQUIDS[k].shape, x + 34, y, 0.62, 0.15, { t, lock: 1, charges: !disp });
      drawTug(ctx, c, x - 14, y, x + 14, y, { k: [1, 0.55, 0.35][i], t, disp, ph: 1.4 });
      if (pop) pill(ctx, c, LIQUIDS[k].chip, x, e.y + 92, { bg: liqCol(c, k), size: 14, ...pop });
      drawPullBar(ctx, c, x - 46, e.y + 116, 92, 10, pairPullOf(k), liqCol(c, k));
    });
  }

  // -- the pot of dal ------------------------------------------------------------------

  _drawPot(ctx, c, t) {
    const u = Math.max(0, Math.min(1, this._dal));
    const cx = LAY.stage.x + 200, base = LAY.stage.y + 400;
    const got = drawDalPot(ctx, c, cx, base, 250, 190, t, u);
    const q = popAt(this._u * SEQ, 0.4);
    if (q) pill(ctx, c, 'the ghee cannot get in', cx, LAY.stage.y + 118, { bg: c.accent, size: 15, ...q });
    if (u > 0.8) {
      const r = popAt(u * 1.8, 1.45);
      if (r) pill(ctx, c, 'ghee beads on top', cx, LAY.stage.y + 166, { bg: c.warning, size: 15, ...r });
    }
    pill(ctx, c, 'dal', cx - 96, got.dal + 30, { bg: c.s2, size: 14 });
    pill(ctx, c, 'ghee', cx + 108, got.ghee.y - 6, { bg: c.warning, size: 14 });
    leader(ctx, cx + 96, got.ghee.y - 6, got.ghee.x + got.ghee.r * 0.7, got.ghee.y - 4, c.warning, 0.8);
  }

  // -- the right-hand panel ---------------------------------------------------------------

  _drawSide(ctx, c, t) {
    const s = LAY.side;
    const st = this.stage;
    pill(ctx, c, TITLES[st], s.x + 14, s.y + 20, { bg: c.s5, size: 14, align: 'left' });

    if (st === S_MARKS) {
      pill(ctx, c, 'a hydrogen reaches out', s.x + s.w / 2, s.y + 78, { bg: c.s2, size: 14 });
      pill(ctx, c, 'an oxygen corner answers', s.x + s.w / 2, s.y + 116, { bg: c.s1, size: 14 });
      const q = popAt(this._u * SEQ, 0.3);
      if (q) pill(ctx, c, 'opposite, and close', s.x + s.w / 2, s.y + 172, { bg: c.accent, size: 15, ...q });
      return;
    }
    if (st === S_NAME) {
      pill(ctx, c, 'hydrogen bond', s.x + s.w / 2, s.y + 76, { bg: liqCol(c, 'water'), size: 16 });
      pill(ctx, c, 'not a grip', s.x + s.w / 2, s.y + 120, { bg: c.labelMuted, size: 14 });
      drawLinkSquares(ctx, c, s.x + 52, s.y + 160, 4, liqCol(c, 'water'), 16, 8);
      pill(ctx, c, '4 per molecule', s.x + s.w / 2, s.y + 214, { bg: c.accent, size: 15 });
      return;
    }
    if (st === S_DIPOLE) {
      pill(ctx, c, 'dipole force', s.x + s.w / 2, s.y + 76, { bg: liqCol(c, 'remover'), size: 16 });
      pill(ctx, c, 'still polar', s.x + s.w / 2, s.y + 120, { bg: c.labelMuted, size: 14 });
      drawLinkSquares(ctx, c, s.x + 92, s.y + 160, 1, liqCol(c, 'remover'), 16, 8);
      pill(ctx, c, 'weaker', s.x + s.w / 2, s.y + 214, { bg: c.warning, size: 15 });
      return;
    }
    if (st === S_DISP) {
      pill(ctx, c, 'dispersion force', s.x + s.w / 2, s.y + 76, { bg: liqCol(c, 'oil'), size: 15 });
      pill(ctx, c, 'an instant lopsidedness', s.x + s.w / 2, s.y + 120, { bg: c.labelMuted, size: 13 });
      pill(ctx, c, 'the weakest', s.x + s.w / 2, s.y + 164, { bg: c.warning, size: 15 });
      pill(ctx, c, 'all oil has', s.x + s.w / 2, s.y + 200, { bg: c.labelMuted, size: 14 });
      return;
    }
    if (st === S_THREE) {
      THREE.forEach((k, i) => {
        const y = s.y + 78 + i * 74;
        const pop = popAt(this._u * SEQ, 0.2 + i * 0.2);
        if (pop) pill(ctx, c, `${i + 1}`, s.x + 30, y, { bg: c.accent, size: 14 });
        pill(ctx, c, LIQUIDS[k].chip, s.x + 52, y, { bg: liqCol(c, k), size: 14, align: 'left' });
        drawPullBar(ctx, c, s.x + 52, y + 22, 140, 12, pairPullOf(k), liqCol(c, k));
      });
      const q = popAt(this._u * SEQ, 0.9);
      if (q) pill(ctx, c, 'strong to weak', s.x + s.w / 2, s.y + 330, { bg: c.accent, size: 15, ...q });
      return;
    }
    // S_DAL
    pill(ctx, c, 'dal: water', s.x + 16, s.y + 84, { bg: liqCol(c, 'water'), size: 15, align: 'left' });
    pill(ctx, c, 'holds itself tight', s.x + 16, s.y + 118, { bg: c.labelMuted, size: 13, align: 'left' });
    pill(ctx, c, 'ghee: oil', s.x + 16, s.y + 176, { bg: liqCol(c, 'oil'), size: 15, align: 'left' });
    pill(ctx, c, 'no way between', s.x + 16, s.y + 210, { bg: c.labelMuted, size: 13, align: 'left' });
    drawMark(ctx, c, s.x + s.w - 34, s.y + 176, 11, false);
    const q = popAt(this._u * SEQ, 0.6);
    if (q) pill(ctx, c, 'squeezed out', s.x + s.w / 2, s.y + 300, { bg: c.warning, size: 15, ...q });
  }
}
