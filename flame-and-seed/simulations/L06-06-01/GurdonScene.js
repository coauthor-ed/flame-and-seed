/**
 * GurdonScene - blk-l06-06-01-s03 (observe). Gurdon's transplant on the bench:
 * destroy the egg's own nucleus with ultraviolet, push a donor nucleus in with
 * the glass pipette, then let weeks of development run in a minute. Fifty of
 * those, to see how often it worked. Finally the Lens opens on the chromatin
 * and watches the egg let it all go.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens     - egg and pipette at true relative size; weeks in 8 s; the
 *                 nucleus drawn 12x life; most attempts really did fail.
 *   1 Gut      - a gut-cell nucleus: transplant, run, and the six cell types
 *                 light up one by one as the tadpole builds them.
 *   2 Fifty    - run it fifty times; the grid fills one attempt at a time and
 *                 the successes stand out as a tadpole and a frog.
 *   3 Skin     - a skin-cell nucleus instead: the same tape, the same six types.
 *   4 Lens on  - the gut nucleus magnified, six chromatin patches: one open to
 *                 begin with, all six open once the egg has reset them.
 *
 * The fifty are the scene's own illustration of how rarely a transplant
 * worked, not Gurdon's count, which was lower. The pills say so, and the
 * captions are read back off the drawn record, never off a constant.
 *
 * Canvas: the ultraviolet cone, the pipette carrying a nucleus, and the
 * cleavage and growing tadpole are continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, drawCard, pill, popAt, mix, alpha, lighten, leader, drawClockIcon,
} from '../shared/StoryKit.js';
import {
  LAY, EGG_R, NUC_R, NUC_GAIN, TRIES, countsOf,
  DONORS, DONOR_KEYS, donorOptions, CELL_TYPES, patchOf, typeCol, startLoose,
  GurdonRig, drawDish, drawEgg, drawPipette, drawUvLamp, drawTadpole, drawFrog, drawNucleusDot,
  drawTypeList, drawTypeIcon, drawTries, drawNucleusLens, drawCoilBadge, span, chipRow,
} from './GurdonKit.js';

const S_LENS = 0, S_GUT = 1, S_FIFTY = 2, S_SKIN = 3, S_CHROM = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_GUT, dwellMs: null }],
  [{ idx: S_FIFTY, dwellMs: null }],
  [{ idx: S_SKIN, dwellMs: null }],
  [{ idx: S_CHROM, dwellMs: null }],
];

const DONOR_PATCH = patchOf('gut');
const DISC = { x: 216, y: 274, r: 148 };
const ROWS = { x: 424, y0: 152, h: 44 };

export class GurdonScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Gurdon\'s frog transplant, first published in 1962. Destroy the egg\'s own nucleus with ultraviolet light, ' +
    'push in a nucleus taken from a gut cell with a glass pipette, and the egg grows into a tadpole and then a ' +
    'frog, with muscle, nerve, skin, blood, eye and gut cells all built from that one nucleus. Run fifty of them ' +
    'and only two reach a swimming tadpole, one of those a frog, so most attempts failed. The fifty here are the ' +
    'scene\'s own illustration of how rarely it worked, not Gurdon\'s count. A skin-cell nucleus does the same. ' +
    'Under the Lens the gut nucleus, wound tight in five of its six patches, comes loose all round inside the egg.';

  static CONTROLS = [
    { type: 'select', id: 'donor', label: 'Donor:', options: donorOptions() },
    { type: 'button', id: 'run', label: 'Transplant and run' },
    { type: 'button', id: 'batch', label: 'Run it 50 times' },
    { type: 'button', id: 'again', label: 'Look again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new GurdonRig({ donor: 'gut' });
    this._done = false;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'weeks of development, in 8 s' },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 5, y, 12, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath();
          g.moveTo(x + 12, y - 11); g.lineTo(x + 26, y + 7); g.lineTo(x + 8, y + 7);
          g.closePath();
          g.fillStyle = c.glass; g.fill();
        },
        text: 'egg and pipette: true size', sub: 'the pipette really is that thin',
      },
      {
        icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fillStyle = c.s5; g.fill(); },
        text: `nucleus drawn ${NUC_GAIN}\u00d7 life`, sub: 'at true size it is one pixel',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 6; i++) {
            const px = x - 12 + (i % 3) * 11, py = y - 6 + Math.floor(i / 3) * 12;
            g.beginPath(); g.arc(px, py, 3.6, 0, Math.PI * 2);
            g.fillStyle = i < 5 ? c.bad : c.good; g.fill();
          }
        },
        text: 'most attempts really did fail',
      },
    ];
  }

  enter(stage) {
    this._done = false;
    this._rig.reset(stage === S_SKIN ? 'skin' : 'gut');
    this.mode = stage === S_FIFTY ? 'batch' : stage === S_CHROM ? undefined : 'run';
    if (stage === S_CHROM) this._rig.startUnwind();
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_CHROM) return id !== 'again';
    return false;
  }

  isControlDisabled(id) {
    if (id === 'again') return this._rig.unwind >= 0 && this._rig.unwind < 1;
    return this._rig.busy;
  }

  getControlValue(id) { return id === 'donor' ? this._rig.donor : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'donor' && DONOR_KEYS.includes(value)) { this._rig.reset(value); this._done = false; }
    else if (id === 'run') this._rig.run();
    else if (id === 'batch') this._rig.batch();
    else if (id === 'again') this._rig.startUnwind();
    this.requestUiUpdate?.();
  }

  update(d) {
    const ev = this._rig.step(d);
    if (ev === 'grown' && !this._done) {
      this._done = true;
      this.celebrate(LAY.dish.x, LAY.dish.y - 52, 30);
    }
    if (ev === 'unwound' && this.stage === S_CHROM && !this._done) {
      this._done = true;
      this.celebrate(DISC.x + 70, DISC.y, 24);
    }
  }

  busy() { return this._rig.busy || (this._rig.unwind >= 0 && this._rig.unwind < 1); }

  // -- Drawing -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_CHROM) { this._drawChromatin(ctx, c, t); return; }
    this._drawBench(ctx, c, t);
    this._drawCards(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._drawChips(ctx, c, t);
  }

  /** The rig, where the pipette is, and what is growing in the dish. */
  _drawBench(ctx, c, t) {
    const rig = this._rig;
    const dish = LAY.dish;
    drawShelf(ctx, c, 16, 404, LAY.benchY);
    drawDish(ctx, c, dish);
    drawUvLamp(ctx, c, LAY.uv.x, LAY.uv.y, t, rig.uvK);

    const u = rig.u;
    const fade = span(0, 1, (u - 0.02) / 0.14);      // a donor nucleus stops being a dot
    if (u < 0.34) {
      drawEgg(ctx, c, LAY.egg.x, LAY.egg.y, EGG_R + u * 14, t,
        { cells: u > 0 ? span(0, 1, u / 0.34) * 1.3 : 0 });
    }
    if (u >= 0.34) {
      const k = span(0, 1, (u - 0.34) / 0.66);
      if (rig.frog > 0) {
        ctx.save();
        ctx.globalAlpha *= 1 - rig.frog;
        drawTadpole(ctx, c, LAY.egg.x - 26, LAY.egg.y - 10, 0.7 * (1 - rig.frog * 0.5), t,
          { g: 1, col: lighten(mix(c.bgSurface, c.s3, 0.5), 0.18) });
        ctx.restore();
        const q = Math.min(1, rig.frog * 1.15);
        drawFrog(ctx, c, LAY.egg.x, LAY.egg.y, 0.4 + 1.05 * q, t, 'happy');
      } else {
        drawTadpole(ctx, c, LAY.egg.x, LAY.egg.y, 0.6 + k * 2.4, t,
          { g: span(0, 1, (u - 0.34) / 0.3), col: lighten(mix(c.bgSurface, c.s3, 0.5), 0.18) });
      }
    }
    if (rig.ownK > 0.01 && fade < 1) {
      drawNucleusDot(ctx, c, LAY.egg.x, LAY.egg.y - 12, NUC_R,
        { keep: rig.ownK, alpha: 1 - fade, t, ph: 0.7 });
    }
    const tip = {
      x: span(LAY.pipOut.x, LAY.pipIn.x, rig.pipU),
      y: span(LAY.pipOut.y, LAY.pipIn.y, rig.pipU),
    };
    drawPipette(ctx, c, LAY.pipHold.x, LAY.pipHold.y, tip.x, tip.y);
    if (rig.donor === 'own') {
      drawNucleusDot(ctx, c, span(tip.x, LAY.egg.x, 1 - rig.nucU),
        span(tip.y, LAY.egg.y - 12, 1 - rig.nucU), NUC_R, { alpha: 1 - fade, t, ph: 1.4 });
    } else {
      drawNucleusDot(ctx, c, span(tip.x, LAY.egg.x, rig.nucU),
        span(tip.y, LAY.egg.y - 12, rig.nucU), NUC_R, { alpha: 1 - fade, t, ph: 0.2 });
      if (rig.phase === 'ready' || rig.phase === 'uv') {
        leader(ctx, tip.x, tip.y - 13, tip.x - 24, tip.y - 28, c.labelMuted, 0.85);
      }
    }
  }

  _drawCards(ctx, c, t) {
    const rig = this._rig;
    const A = LAY.cardA, B = LAY.cardB;
    drawCard(ctx, c, A.x, A.y, A.w, A.h);
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'what developed', A.x + 14, A.y + 18, { bg: c.accent, size: 14, align: 'left' });
    const fresh = rig.kept[rig.kept.length - 1];
    drawTypeList(ctx, c, { x: A.x, y: A.y + 22, w: A.w, h: A.h - 52 }, {
      cols: 2, made: rig.kept, pulse: fresh ? { id: fresh, t } : null,
    });
    pill(ctx, c, 'all from one nucleus', 537, A.y + 118, { bg: c.labelMuted, size: 14 });

    pill(ctx, c, 'fifty tries', B.x + 14, B.y + 18, { bg: c.accent, size: 14, align: 'left' });
    chipRow(ctx, c, [['stopped', c.labelMuted], ['partway', c.warning]], B.x + 12, B.y + 44, { size: 14 });
    drawTries(ctx, c, LAY.grid, {
      filled: rig.filled, rec: rig.record, t, pulse: rig.phase === 'batch' ? rig.t : 0,
    });
    if (rig.record && rig.phase !== 'batch') {
      // Read off the record that was actually drawn, so the captions can never
      // drift from the grid.
      const n = countsOf(rig.record);
      // A frog is one of the attempts that reached a swimming tadpole and went
      // on, so the two sets add up to the count the grid actually shows.
      const reached = n.tadpole + n.frog;
      if (rig.donor === 'own') {
        pill(ctx, c, `${n.frog} of ${TRIES} frogs`, 490, B.y + 204, { bg: c.s3, size: 15 });
        pill(ctx, c, 'far more often', 584, B.y + 232, { bg: c.good, size: 14 });
      } else {
        pill(ctx, c, `${reached} a tadpole`, 474, B.y + 204, { bg: c.s1, size: 15 });
        pill(ctx, c, n.frog === 1 ? '1 a frog' : `${n.frog} frogs`, 592, B.y + 204, { bg: c.good, size: 15 });
        pill(ctx, c, 'not his own count', 537, B.y + 232, { bg: c.warning, size: 14 });
      }
    } else if (!rig.record) {
      pill(ctx, c, 'how many of the fifty?', 537, B.y + 218, { bg: c.warning, size: 15 });
    }
  }

  _drawChips(ctx, c, t) {
    const rig = this._rig;
    const y = LAY.chip;
    pill(ctx, c, DONORS[rig.donor].chip, 20, 30, { bg: c[DONORS[rig.donor].col], size: 15, align: 'left' });
    pill(ctx, c, 'Oxford, 1962', 288, 30, { bg: c.s4, size: 14 });
    pill(ctx, c, 'ultraviolet', 92, 66, { bg: c.s5, size: 14 });
    const waiting = this.stage === S_GUT || this.stage === S_FIFTY || this.stage === S_SKIN;
    if (waiting && rig.phase === 'ready' && !this._done) {
      const say = this.stage === S_FIFTY ? 'run it fifty times' : 'transplant and run';
      pill(ctx, c, say, LAY.egg.x, y.hint, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (rig.phase === 'uv' || (rig.phase === 'move' && rig.pipU < 0.02)) {
      const q = popAt(this.age, 0);
      if (q) pill(ctx, c, 'the ultraviolet: the egg\u2019s own nucleus goes', LAY.egg.x, y.statA,
        { bg: c.s5, size: 14, ...q });
    } else if (rig.nucU > 0.95 || rig.u > 0) {
      const q = popAt(this.age, 0);
      if (q) {
        const who = rig.donor === 'own' ? 'its own nucleus' : 'donor nucleus';
        pill(ctx, c, `${who} in place`, LAY.egg.x, y.statB, { bg: c.s3, size: 14, ...q });
      }
      if (rig.frog > 0) {
        const p = popAt(this.age, 0.25);
        if (p) pill(ctx, c, 'a lucky one', LAY.egg.x, y.statA, { bg: c.good, size: 15, ...p });
      }
    }
  }

  /** Beat 4: the Lens on one nucleus, and the egg letting the chromatin go. */
  _drawChromatin(ctx, c, t) {
    const rig = this._rig;
    const { x, y, r } = DISC;
    pill(ctx, c, 'the gut cell\u2019s nucleus', 20, 30, { bg: c.s3, size: 15, align: 'left' });
    pill(ctx, c, 'in the egg', x, 96, { bg: c.s3, size: 15 });
    pill(ctx, c, 'six patches, one at a time', 532, 96, { bg: c.accent, size: 15 });
    const live = CELL_TYPES.map((_, k) => rig.looseAt((k + 1) / 6, k));
    const opening = Math.floor(rig.unwind * 6) - 1;
    drawNucleusLens(ctx, c, x, y, r, live, t, { openPulse: opening });

    CELL_TYPES.forEach((k, i) => {
      const ry = ROWS.y0 + i * ROWS.h;
      const col = typeCol(c, k.id);
      const l = live[i];
      ctx.beginPath(); ctx.arc(ROWS.x, ry, 15, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.45);
      ctx.fill();
      drawTypeIcon(ctx, c, k.id, ROWS.x, ry, 9,
        l > 0.5 ? col : mix(c.bgSurface, c.labelMuted, 0.85));
      if (i === DONOR_PATCH) {
        ctx.beginPath(); ctx.arc(ROWS.x, ry, 17, 0, Math.PI * 2);
        ctx.strokeStyle = c.s3; ctx.lineWidth = 2.5; ctx.stroke();
      }
      pill(ctx, c, k.label, ROWS.x + 18, ry, {
        bg: l > 0.5 ? col : mix(c.bgSurface, c.labelMuted, 0.82), size: 14, align: 'left',
      });
      drawCoilBadge(ctx, c, 604, ry, 14, l, col, t, i * 1.7);
    });
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.5 + i / 5) % 1;
      ctx.beginPath();
      ctx.arc(400 - u * 34, 152 + ((i * 57) % 264), 4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s5, 0.45 * (1 - u));
      ctx.fill();
    }
    const open = live.filter((v) => v > 0.5).length;
    pill(ctx, c, 'gut genes: the one already open', x, 470, { bg: c.s3, size: 14 });
    pill(ctx, c, `${open} of 6 open`, 532, 424, { bg: open === 6 ? c.good : c.accent, size: 15 });
    if (open === 6) {
      const p = popAt(this.age, 0.1);
      if (p) pill(ctx, c, 'the whole tape, ready to read', 532, 462, { bg: c.good, size: 15, ...p });
    }
  }
}
