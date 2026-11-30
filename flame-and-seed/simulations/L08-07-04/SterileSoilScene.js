/**
 * SterileSoilScene - blk-l08-07-04-s03 (observe). Ajji's lens bench: examine
 * the mitochondrion feature by feature against a free bacterium, run each
 * organelle's tape down the family tree of free-living bacteria, then replay V.3's
 * macrophage swallowing a bacterium and stop it before the lysosome.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens    - 100000x life, a bacterium at the same size, real sequences.
 *   1 Examine - four numbered pins on the mitochondrion, the same four on the
 *               bacterium beside it. "Next feature" walks them one at a time;
 *               each lights on both and puts a tick in the record.
 *   2 Tree    - the bacterial family tree. Run the mitochondrial tape and read
 *               where it lands, then run the chloroplast's: a different family.
 *   3 Swallow - the macrophage from V.3 takes a bacterium into a bubble of its own
 *               wall and stops there. Then the guest's line, generation on
 *               generation, each one still carrying it.
 *
 * Canvas: the parts lighting up, the tape bead riding a branch, and a
 * macrophage wrapping a bacterium are all motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, mix, alpha, font, rr, leader, ellipse } from '../shared/StoryKit.js';
import {
  TIMES, FEATURES, TIPS, LANDS, drawField, drawMito, drawGuestBacterium, drawPin,
  drawTree, pinPoint, partPoint, bactPinPoint, drawHost, drawNucleus, drawSpecks,
} from './SterileSoilKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_EXAMINE = 1, S_TREE = 2, S_SWALLOW = 3;

// -- Layout ---------------------------------------------------------------------------

const FIELD = { x: 186, y: 244, r: 148 };
const MITO = { x: 186, y: 244, r: 88 };
const BACT = { x: 512, y: 142, r: 40 };
const BACT_CARD = { x: 366, y: 40, w: 294, h: 204 };
const REC = { x: 366, y: 258, w: 294, h: 190 };
const ROW_Y = [312, 348, 384, 420];
const TREE = { x0: 60, x1: 300, yTop: 110, yBase: 440 };
const READ = { x: 470, w: 190, y0: 88, dy: 96 };
const TAPE_S = 2.1;              // s: one tape riding one branch
const GEN_S = 1.5;               // s: between generations
const GENS = 4;

export class SterileSoilScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A mitochondrion drawn a hundred thousand times life, with four numbered pins on it: its two membranes, its own ' +
    'small loop of DNA, ribosomes shaped like a bacterium has, and the way it splits in two by itself. A free ' +
    'bacterium is drawn at the same size beside it with the same four pins, and each feature lights on both. Then the ' +
    'tree of bacterial families: the mitochondrial tape rides down and lands inside the purple line of free-living ' +
    'bacteria, and the chloroplast tape lands inside the blue-green line, a different family. Then the macrophage from ' +
    'an earlier lesson wraps a bacterium in a cup of its own wall and pinches the bubble off, and stops: the bacterium ' +
    'is still whole, undigested, because the swallowing was never finished.';

  static CONTROLS = [
    { type: 'button', id: 'next', label: 'Next feature' },
    { type: 'button', id: 'mito', label: 'Run the mitochondrial tape' },
    { type: 'button', id: 'chloro', label: 'Run the chloroplast tape' },
    { type: 'button', id: 'swallow', label: 'Replay the swallow' },
  ];

  constructor(container, config) {
    super(container, config);
    this._feat = 0;               // which pin is being examined
    this._ticks = [0, 0, 0, 0];   // the record: one tick per feature
    this._landed = {};            // tip id -> 'mito' | 'chloro'
    this._run = null;             // { who, u, t } while a tape rides
    this._wrap = 0;               // 0..1: the cup closing round the guest
    this._gen = 0;                // generations of the guest's line shown
    this._genAge = 0;
    this._fired = false;
  }

  lensRows(c) {
    const sameSize = (g, x, y) => {
      g.beginPath(); g.arc(x - 10, y, 9, 0, Math.PI * 2);
      g.fillStyle = c.s3; g.fill();
      g.beginPath(); g.arc(x + 10, y, 9, 0, Math.PI * 2);
      g.strokeStyle = c.s4; g.lineWidth = 3; g.stroke();
    };
    const twoWalls = (g, x, y) => {
      rr(g, x - 15, y - 12, 30, 24, 7);
      g.strokeStyle = c.s7; g.lineWidth = 3; g.stroke();
      rr(g, x - 9, y - 7, 18, 14, 4);
      g.strokeStyle = c.s3; g.lineWidth = 2.5; g.stroke();
    };
    const realSeq = (g, x, y) => {
      rr(g, x - 15, y - 10, 30, 20, 5);
      g.fillStyle = c.accent; g.fill();
      g.strokeStyle = c.bgDeep; g.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x - 9 + i * 9, y - 10); g.lineTo(x - 9 + i * 9, y + 10); g.stroke(); }
    };
    return [
      { icon: sameSize, text: `both drawn 100000${TIMES} life`, sub: 'a real mitochondrion is about one micrometre' },
      { icon: twoWalls, text: 'a bacterium beside each, same size' },
      { icon: realSeq, text: 'the tape uses real sequences' },
    ];
  }

  enter(stage) {
    this._feat = 0;
    this._ticks = [0, 0, 0, 0];
    this._landed = {};
    this._run = null;
    this._wrap = 0;
    this._gen = 0;
    this._genAge = 0;
    this._fired = false;
    if (stage === S_SWALLOW) this._wrap = 0;
  }

  // -- controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'next') return this.stage !== S_EXAMINE;
    if (id === 'mito' || id === 'chloro') return this.stage !== S_TREE;
    if (id === 'swallow') return this.stage !== S_SWALLOW;
    return false;
  }
  isControlDisabled() { return !!this._run || (this._gen > 0 && this._gen < GENS); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'next') this._mark(this._feat);
    else if (id === 'mito' || id === 'chloro') this._ride(id);
    else if (id === 'swallow') { this._wrap = 0; this._gen = 0; this._genAge = 0; this._fired = false; }
    this.requestUiUpdate?.();
  }

  /** Tick one feature in the record and walk the highlight on. */
  _mark(i) {
    this._ticks[i] = 1;
    this._feat = (i + 1) % FEATURES.length;
    this.requestUiUpdate?.();
  }

  _ride(who) {
    if (this._run) return;
    if (this._landed[LANDS[who]] === who) return;
    this._run = { who, u: 0, t: 0 };
  }

  pointerUp(p) {
    if (this.stage === S_EXAMINE) {
      for (let i = 0; i < FEATURES.length; i++) {
        const q = pinPoint(MITO.x, MITO.y, MITO.r, FEATURES[i].id);
        if (Math.hypot(p.x - q.x, p.y - q.y) < 24) { this._mark(i); return; }
        const b = bactPinPoint(BACT.x, BACT.y, BACT.r, FEATURES[i].id);
        if (Math.hypot(p.x - b.x, p.y - b.y) < 22) { this._mark(i); return; }
      }
    } else if (this.stage === S_TREE) {
      for (const tp of TIPS) {
        const dy = TREE.yTop + (TREE.yBase - TREE.yTop) * tp.fy;
        // the tip chips are drawn centred at TREE.x1 + 88, so that is what is hit
        if (Math.hypot(p.x - (TREE.x1 + 88), p.y - dy) < 26) {
          this._ride(LANDS.mito === tp.id ? 'mito' : 'chloro');
          this.requestUiUpdate?.();
          return;
        }
      }
    } else if (this.stage === S_SWALLOW && this._gen === 0) {
      this._wrap = 0; this._gen = 0; this._genAge = 0; this._fired = false;
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    if (this._run) {
      this._run.t += d;
      this._run.u = Math.min(1, this._run.t / TAPE_S);
      if (this._run.u >= 1) {
        this._landed[LANDS[this._run.who]] = this._run.who;
        this._run = null;
        this.requestUiUpdate?.();
      }
    }
    // the swallow runs on its own beat only
    if (this.stage !== S_SWALLOW) return;
    if (this._wrap < 1) {
      this._wrap = Math.min(1, this._wrap + d / 2.4);
      if (this._wrap >= 1) { this._gen = 1; this._genAge = 0; }
    } else if (this._gen > 0 && this._gen < GENS && ++this._genAge > GEN_S) {
      this._genAge = 0;
      this._gen += 1;
      if (this._gen >= GENS && !this._fired) {
        this._fired = true;
        this.celebrate(566, 250, 30);
      }
    }
  }

  busy() {
    if (this._run) return true;
    if (this.stage !== S_SWALLOW) return false;   // the swallow has its own beat only
    if (this._wrap < 1) return true;
    if (this._gen > 0 && this._gen < GENS) return true;
    return false;
  }

  // -- drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 452);
    if (this.stage === S_LENS) {
      drawField(ctx, c, FIELD.x, FIELD.y, FIELD.r, t);
      drawMito(ctx, c, MITO.x, MITO.y, MITO.r, t, {});
      drawGuestBacterium(ctx, c, BACT.x, BACT.y, BACT.r, t, {});
      return;
    }
    if (this.stage === S_EXAMINE) this._drawExamine(ctx, c, t);
    else if (this.stage === S_TREE) this._drawTree(ctx, c, t);
    else this._drawSwallow(ctx, c, t);
  }

  _drawExamine(ctx, c, t) {
    drawField(ctx, c, FIELD.x, FIELD.y, FIELD.r, t);
    const f = FEATURES[this._feat];
    drawMito(ctx, c, MITO.x, MITO.y, MITO.r, t, { hi: f.id, split: f.id === 'split' ? 0.4 : 0 });
    // the pins sit outside the body, each with a leader to the part it names
    FEATURES.forEach((ft, i) => {
      const pin = pinPoint(MITO.x, MITO.y, MITO.r, ft.id);
      const at = partPoint(MITO.x, MITO.y, MITO.r, ft.id);
      if (i === this._feat) leader(ctx, pin.x, pin.y, at.x, at.y, alpha(c.accent, 0.85));
      drawPin(ctx, c, pin.x, pin.y, i + 1, i === this._feat, t);
    });
    pill(ctx, c, `100000${TIMES} life`, FIELD.x, FIELD.y - FIELD.r - 24, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'your power plant', FIELD.x, FIELD.y + FIELD.r + 28, { bg: c.s5, size: 15 });

    // the free bacterium beside it, on its own card
    drawCard(ctx, c, BACT_CARD.x, BACT_CARD.y, BACT_CARD.w, BACT_CARD.h, 1);
    drawGuestBacterium(ctx, c, BACT.x, BACT.y, BACT.r, t, { hi: f.id });
    pill(ctx, c, 'a bacterium, free', BACT.x, BACT_CARD.y + 24, { bg: c.s3, size: 15 });
    pill(ctx, c, 'the same feature lights here too', BACT.x, BACT_CARD.y + BACT_CARD.h - 22, { bg: c.labelMuted, size: 13 });

    // the record: one row per test, a numbered plate and a name
    drawCard(ctx, c, REC.x, REC.y, REC.w, REC.h, 1);
    pill(ctx, c, 'the four tests', REC.x + REC.w / 2, REC.y + 24, { bg: c.labelMuted, size: 14 });
    FEATURES.forEach((ft, i) => {
      const y = ROW_Y[i];
      rr(ctx, REC.x + 20, y - 16, 32, 32, 9);
      ctx.fillStyle = this._ticks[i] ? c.accent : c.labelMuted;
      ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, 17, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), REC.x + 36, y + 1);
      pill(ctx, c, ft.short, REC.x + 64, y, { bg: this._ticks[i] ? c.good : c.labelMuted, size: 15, align: 'left' });
    });
    const done = this._ticks.filter(Boolean).length;
    if (done === FEATURES.length) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'all four: a bacterium', 186, 478, { bg: c.good, size: 15, ...q });
    } else {
      pill(ctx, c, 'next feature', 186, 478, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _drawTree(ctx, c, t) {
    drawTree(ctx, c, {
      box: TREE, t, landed: this._landed,
      running: this._run ? LANDS[this._run.who] : null, u: this._run?.u ?? 0, tipX: 26,
    });
    TIPS.forEach((tp) => {
      const dy = TREE.yTop + (TREE.yBase - TREE.yTop) * tp.fy;
      const who = this._landed[tp.id];
      pill(ctx, c, tp.label, TREE.x1 + 88, dy, { bg: who ? c[tp.col] : c.labelMuted, size: 14 });
    });
    pill(ctx, c, 'free-living bacteria', 24, 32, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'the tree of bacterial families', 656, 32, { bg: c.labelMuted, size: 14, align: 'right' });

    // the two readings
    const rows = [
      { who: 'mito', short: 'mitochondrial DNA' },
      { who: 'chloro', short: 'chloroplast DNA' },
    ];
    rows.forEach((r, i) => {
      const y = READ.y0 + i * READ.dy;
      const tp = TIPS.find((q) => q.id === LANDS[r.who]);
      const got = this._landed[LANDS[r.who]] === r.who;
      drawCard(ctx, c, READ.x, y, READ.w, 80, 1);
      pill(ctx, c, r.short, READ.x + 16, y + 22, { bg: c.labelMuted, size: 13, align: 'left' });
      if (got) {
        pill(ctx, c, tp.label, READ.x + 16, y + 56, { bg: c[tp.col], size: 14, align: 'left' });
      } else {
        pill(ctx, c, 'not run yet', READ.x + 16, y + 56, { bg: c.s5, size: 14, align: 'left' });
      }
    });
    if (this._landed[LANDS.mito] && this._landed[LANDS.chloro]) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'two families, not one', 565, 300, { bg: c.good, size: 15, ...q });
    } else {
      pill(ctx, c, 'run a tape', 565, 300, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    pill(ctx, c, 'real sequences', 24, 480, { bg: c.s2, size: 14, align: 'left' });
  }

  _drawSwallow(ctx, c, t) {
    const u = this._wrap;
    // the host cell, with its own furniture, so it reads as a cell
    drawSpecks(ctx, c, 268, 250, 190, 150, 30, t, 11);
    drawHost(ctx, c, 268, 250, 196, 160, t, {
      face: u >= 1 ? 'full' : 'hunt', faceAt: { x: 150, y: 344 }, faceScale: 44,
    });
    drawNucleus(ctx, c, 128, 200, 38, t, {});
    pill(ctx, c, 'the nucleus', 128, 250, { bg: c.s5, size: 13 });
    drawMito(ctx, c, 262, 356, 34, t, { ang: 0.24 });
    drawMito(ctx, c, 392, 330, 30, t, { ang: -0.4 });
    pill(ctx, c, 'the host cell', 268, 424, { bg: c.s5, size: 15 });
    pill(ctx, c, 'a macrophage from V.3', 268, 52, { bg: c.labelMuted, size: 14 });

    // the guest, drifting in, and the host wall closing into a bubble round it
    const gx = 268 + (1 - u) * 196;
    const gy = 250 - (1 - u) * 58;
    if (u > 0.25) {
      const k = Math.min(1, (u - 0.25) / 0.75);
      const br = 40 + 16 * k;
      ellipse(ctx, gx, gy + 5, br, br * 0.86);
      ctx.fillStyle = alpha(c.bgDeep, 0.5);
      ctx.fill();
      ctx.beginPath();
      ellipse(ctx, gx, gy, br, br * 0.86);
      ctx.fillStyle = mix(c.bgDeep, c.s5, 0.3);
      ctx.fill();
      ctx.beginPath();
      ellipse(ctx, gx, gy, br, br * 0.86);
      ctx.strokeStyle = c.s5;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    drawGuestBacterium(ctx, c, gx, gy, 30, t, { face: u >= 1 ? 'happy' : 'worry', ang: 0.5 });
    pill(ctx, c, 'a bubble of the host wall', 330, 136, { bg: c.s5, size: 14 });
    if (u > 0.25) leader(ctx, 330, 150, gx, gy - 46, alpha(c.s5, 0.75));
    if (u >= 1) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'stopped: not digested', 268, 462, { bg: c.good, size: 15, ...q });
    } else {
      pill(ctx, c, 'the cup is closing', 268, 462, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }

    // the guest's line, one generation per slot
    const gx0 = 566;
    pill(ctx, c, 'its line', gx0, 78, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'one guest, every cell', gx0, 108, { bg: c.labelMuted, size: 13 });
    for (let g = 0; g < GENS; g++) {
      const y = 158 + g * 82;
      const got = g < this._gen;
      const fresh = got && g === this._gen - 1 ? Math.max(0, 1 - this._genAge / 0.4) : 0;
      const s = 1 - 0.2 * fresh;
      ellipse(ctx, gx0, y + 4, 30 * s, 30 * s);
      ctx.fillStyle = mix(c.bgSurface, c.s3, got ? 0.3 : 0.12);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx0, y, 30 * s, 0, Math.PI * 2);
      ctx.strokeStyle = got ? c.s3 : alpha(c.labelMuted, 0.5);
      ctx.lineWidth = 3;
      ctx.stroke();
      if (got) {
        drawGuestBacterium(ctx, c, gx0, y, 17 * s, t, { face: 'happy', ang: 0.5, ph: g * 1.3 });
      } else {
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 800, 16, true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(g + 1), gx0, y + 1);
      }
      pill(ctx, c, `gen ${g + 1}`, gx0 + 44, y, { bg: got ? c.s3 : c.labelMuted, size: 14, align: 'left' });
      if (g > 0 && got) {
        ctx.save();
        ctx.strokeStyle = alpha(c.labelMuted, 0.55);
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gx0, y - 82 + 30);
        ctx.lineTo(gx0, y - 30);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (this._gen >= GENS) {
      const q = popAt(this.clock, 0.1);
      if (q) pill(ctx, c, 'still there after 4', gx0, 484, { bg: c.good, size: 14, ...q });
    }
  }
}
