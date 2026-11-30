/**
 * SterileSoilScene-labelled - blk-l08-07-04-s04 (explain). The whole of the
 * slide, beat by beat: the swallowing two billion years ago and the two
 * membranes it left; the same deal again in a plant cell; the word
 * endosymbiosis, Margulis in 1967, and the tape settling it; and the four
 * pieces of evidence named one at a time.
 *
 * Beats (splitSteps() counts 4):
 *   0 Mito    - a host cell with a bacterium inside it, two membranes named
 *               (inner the bacterium own, outer the host wall), coins passed
 *               back, and the genes that moved to the nucleus: 37 left.
 *   1 Plant   - the same cell, with a plant wall and a guest that makes sugar.
 *               Every plant carries one.
 *   2 Name    - endosymbiosis: living together inside. Margulis, 1967. Then
 *               both tapes run down a tree of bacterial families, drawn here.
 *   3 Evidence- two membranes, own DNA, bacterial ribosomes, place on the
 *               tree: four chips, one at a time, and a tick each.
 *
 * Canvas: the membranes opening, the coins travelling out, the gene beads
 * walking to the nucleus and the tapes riding branches are all motion;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, mix, alpha, darken, leader, ellipse } from '../shared/StoryKit.js';
import {
  GENES_KEPT, GENES_TOTAL, MARGULIS_YEAR, BIL_YEARS, TIPS, LANDS,
  drawMito, drawChloro, drawMark, drawTree, drawHost, drawNucleus,
  drawPlantCell, drawSunOn, drawSpecks, drawCoin,
} from './SterileSoilKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_MITO = 0, S_PLANT = 1, S_NAME = 2, S_EVIDENCE = 3;

// -- Layout ---------------------------------------------------------------------------

const HOST = { x: 286, y: 250, rx: 202, ry: 164 };
const NUC = { x: 158, y: 320, r: 46 };
const GUEST = { x: 368, y: 236 };        // the guest in the animal cell
const GUEST_PLANT = { x: 452, y: 258 };  // and the one in the plant cell
const FACE = { x: 182, y: 152 };
const TREE = { x0: 88, x1: 296, yTop: 176, yBase: 430 };
const COIN_S = 1.5;              // s: one coin crossing from guest to host
const GENE_S = 2.4;              // s: the genes walking to the nucleus
const TAPE_S = 2.0;              // s: one tape down one branch

const EVIDENCE = [
  { id: 'mem', text: 'two membranes' },
  { id: 'dna', text: 'own DNA' },
  { id: 'ribo', text: 'bacterial ribosomes' },
  { id: 'tree', text: 'place on the tree' },
];

export class SterileSoilSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A large cell from two billion years ago with a bacterium living inside it, and the two membranes it left: the inner ' +
    'one the bacterium brought, the outer one the host wall that wrapped it. Coins travel out of the guest to the host, ' +
    'and most of the genes the bacterium brought have walked to the nucleus, leaving 37 on its own small loop. Then the ' +
    'same thing in a plant cell, whose guest makes sugar in the light, so every plant carries one. Then the name: ' +
    'endosymbiosis, living together inside, argued by Lynn Margulis in 1967, and the tape settling it, with the ' +
    'mitochondrial sequence inside one family of free-living bacteria and the chloroplast sequence inside another. Then ' +
    'the four pieces of evidence, one at a time: two membranes, DNA of its own, ribosomes like a bacterium, and a place ' +
    'on the tree among the bacteria.';

  static CONTROLS = [
    { type: 'button', id: 'deal', label: 'Play the deal again' },
    { type: 'button', id: 'coins', label: 'Pass the coins again' },
    { type: 'button', id: 'tapes', label: 'Run both tapes' },
    { type: 'button', id: 'evidence', label: 'Name the evidence again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._coins = 0;        // 0..1 the coins crossing
    this._genes = 0;        // 0..1 the genes walking to the nucleus
    this._wrap = 0;         // 0..1 the host wall closing
    this._runs = 0;         // how many tapes have landed
    this._beatT = 0;       // seconds spent on this beat, not wall clock
    this._lastRun = -9;     // when the last tape started, in scene seconds
    this._run = null;       // { who, u, t }
    this._shown = [0, 0, 0, 0];   // the evidence chips
    this._fired = false;
  }

  enter(stage) {
    this._coins = stage === S_MITO || stage === S_PLANT ? 0 : 1;
    this._genes = stage === S_MITO || stage === S_PLANT ? 0 : 1;
    this._wrap = stage === S_MITO || stage === S_PLANT ? 0 : 1;
    this._runs = stage === S_NAME ? 0 : 2;
    this._run = null;
    this._shown = [0, 0, 0, 0];
    this._fired = false;
    // ages are counted from this beat's own entry, not from wall clock, so a
    // beat reads the same however many beats the learner sat through to reach it
    this._beatT = 0;
    this._lastRun = -9;
    if (stage === S_NAME) { this._coins = 1; this._genes = 1; this._wrap = 1; }
    if (stage === S_EVIDENCE) this._playEvidence();
  }

  // -- controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'deal') return this.stage !== S_MITO && this.stage !== S_PLANT;
    if (id === 'coins') return this.stage !== S_MITO && this.stage !== S_PLANT;
    if (id === 'tapes') return this.stage !== S_NAME;
    if (id === 'evidence') return this.stage !== S_EVIDENCE;
    return false;
  }
  isControlDisabled() { return !!this._run; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'deal') { this._wrap = 0; this._coins = 0; this._genes = 0; }
    else if (id === 'coins') { this._coins = 0; this._genes = 0; }
    else if (id === 'tapes') { this._runs = 0; this._run = null; }
    else if (id === 'evidence') { this._shown = [0, 0, 0, 0]; this._fired = false; this._playEvidence(); }
    this.requestUiUpdate?.();
  }

  _playEvidence() { this._beatT = 0; }

  update(d) {
    this._beatT += d;
    if (this.stage === S_MITO || this.stage === S_PLANT) {
      if (this._wrap < 1) {
        this._wrap = Math.min(1, this._wrap + d / 1.2);
        if (this._wrap >= 1) this._coins = 0;
      }
      if (this._coins < 1) this._coins = Math.min(1, this._coins + d / COIN_S);
      if (this._coins >= 1 && this._genes < 1) this._genes = Math.min(1, this._genes + d / GENE_S);
    }
    if (this.stage === S_NAME) {
      if (this._runs < 2 && !this._run && this._beatT - this._lastRun > 0.7) {
        const who = this._runs === 0 ? 'mito' : 'chloro';
        this._run = { who, u: 0, t: 0 };
        this._lastRun = this._beatT;
      }
      if (this._run) {
        this._run.t += d;
        this._run.u = Math.min(1, this._run.t / TAPE_S);
        if (this._run.u >= 1) {
          this._runs += 1;
          this._run = null;
          if (this._runs >= 2 && !this._fired) {
            this._fired = true;
            this.celebrate(560, 300, 30);
          }
          this.requestUiUpdate?.();
        }
      }
    }
    if (this.stage === S_EVIDENCE) {
      const n = Math.min(EVIDENCE.length, Math.floor(this._beatT / 0.55) + 1);
      for (let i = 0; i < n; i++) this._shown[i] = 1;
      if (this._shown.every(Boolean) && !this._fired) {
        this._fired = true;
        this.celebrate(340, 200, 30);
      }
    }
  }

  busy() {
    if (this.stage === S_MITO || this.stage === S_PLANT) {
      return this._wrap < 1 || this._coins < 1 || this._genes < 1;
    }
    if (this.stage === S_NAME) return this._runs < 2;
    if (this.stage === S_EVIDENCE) return !this._shown.every(Boolean);
    return false;
  }

  // -- drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 462);
    if (this.stage === S_MITO) this._drawMito(ctx, c, t);
    else if (this.stage === S_PLANT) this._drawPlant(ctx, c, t);
    else if (this.stage === S_NAME) this._drawName(ctx, c, t);
    else this._drawEvidence(ctx, c, t);
  }

  _drawMito(ctx, c, t) {
    drawSpecks(ctx, c, HOST.x, HOST.y, HOST.rx - 20, HOST.ry - 20, 20, t, 7);
    drawHost(ctx, c, HOST.x, HOST.y, HOST.rx, HOST.ry, t, { face: 'full', faceAt: FACE });
    drawNucleus(ctx, c, NUC.x, NUC.y, NUC.r, t, {});
    pill(ctx, c, 'the nucleus', NUC.x, NUC.y + NUC.r + 26, { bg: c.s5, size: 14 });
    this._guest(ctx, c, t, 'mito', GUEST);
    this._membranes(ctx, c, t, 'mito', GUEST);
    this._coinFlow(ctx, c, t, GUEST);
    this._geneFlow(ctx, c, t, GUEST);
    // The chip sits beside the guest with a leader to its own loop, never over
    // the nucleus: the whole point is that these genes did NOT go to the nucleus.
    pill(ctx, c, `${GENES_KEPT} genes left on its loop`, 664, GUEST.y + 150, { bg: c.s2, size: 14, align: 'right' });
    leader(ctx, 664, GUEST.y + 138, GUEST.x + 58, GUEST.y + 30, alpha(c.s2, 0.9));
    pill(ctx, c, `${BIL_YEARS} billion years ago`, 24, 32, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'a large cell swallows a bacterium', 300, 470, { bg: c.s5, size: 15 });
  }

  _drawPlant(ctx, c, t) {
    drawSunOn(ctx, c, 118, 64, t);
    drawPlantCell(ctx, c, 56, 116, 570, 306, t, {});
    drawNucleus(ctx, c, 210, 210, 38, t, {});
    pill(ctx, c, 'the nucleus', 210, 262, { bg: c.s5, size: 14 });
    pill(ctx, c, 'a plant cell', 150, 404, { bg: c.s5, size: 15 });
    this._guest(ctx, c, t, 'chloro', GUEST_PLANT);
    this._membranes(ctx, c, t, 'chloro', GUEST_PLANT);
    this._coinFlow(ctx, c, t, GUEST_PLANT);
    for (let i = 0; i < 4; i++) {
      const u = Math.max(0, Math.min(1, this._coins * 1.5 - i * 0.16));
      if (u <= 0) continue;
      const gx = GUEST_PLANT.x - 34 - u * 96, gy = GUEST_PLANT.y + 20 + u * 62;
      drawSugar(ctx, c, gx, gy, 13, 1 - u * 0.45);
    }
    pill(ctx, c, 'light in, sugar out', 300, 56, { bg: c.warning, size: 15 });
    pill(ctx, c, 'every plant carries one', 300, 470, { bg: c.mold, size: 15 });
    pill(ctx, c, 'the same deal again', 340, 92, { bg: c.labelMuted, size: 14 });
  }

  _drawName(ctx, c, t) {
    // the word
    pill(ctx, c, 'endosymbiosis', 340, 62, { bg: c.accent, size: 22, display: true });
    pill(ctx, c, 'living together inside', 340, 100, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, `Margulis, ${MARGULIS_YEAR}`, 24, 32, { bg: c.labelMuted, size: 14, align: 'left' });
    // the tree with both tapes
    drawTree(ctx, c, {
      box: TREE, t,
      landed: { [LANDS.mito]: this._runs > 0 ? 'mito' : null, [LANDS.chloro]: this._runs > 1 ? 'chloro' : null },
      running: this._run ? LANDS[this._run.who] : null, u: this._run?.u ?? 0, tipX: 24,
    });
    TIPS.forEach((tp) => {
      const dy = TREE.yTop + (TREE.yBase - TREE.yTop) * tp.fy;
      const on = (tp.id === LANDS.mito && this._runs > 0) || (tp.id === LANDS.chloro && this._runs > 1);
      pill(ctx, c, tp.label, TREE.x1 + 66, dy, { bg: on ? c[tp.col] : c.labelMuted, size: 14 });
    });
    pill(ctx, c, 'free-living bacteria', TREE.x0 - 8, TREE.yBase + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    // the two readings
    const rows = [
      { who: 'mito', short: 'mitochondrial DNA', n: 1 },
      { who: 'chloro', short: 'chloroplast DNA', n: 2 },
    ];
    rows.forEach((r, i) => {
      const y = 200 + i * 96;
      const tp = TIPS.find((q) => q.id === LANDS[r.who]);
      const got = this._runs >= r.n;
      drawCard(ctx, c, 452, y, 208, 78, 1);
      pill(ctx, c, r.short, 468, y + 22, { bg: c.labelMuted, size: 13, align: 'left' });
      pill(ctx, c, got ? tp.label : 'reading the tape...', 468, y + 54,
        { bg: got ? c[tp.col] : c.s5, size: 14, align: 'left' });
    });
    if (this._runs >= 2) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'bacteria, both of them', 556, 424, { bg: c.good, size: 15, ...q });
    } else {
      pill(ctx, c, 'the tape decides', 556, 424, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _drawEvidence(ctx, c, t) {
    drawHost(ctx, c, 300, 226, 200, 148, t, { face: 'full' });
    drawMito(ctx, c, 236, 212, 76, t, { ang: -0.2 });
    drawChloro(ctx, c, 396, 252, 60, t, {});
    pill(ctx, c, 'mitochondrion', 236, 300, { bg: c.s5, size: 14 });
    pill(ctx, c, 'chloroplast', 396, 326, { bg: c.mold, size: 14 });
    pill(ctx, c, 'inside every cell of you', 300, 60, { bg: c.labelMuted, size: 15 });
    // the four chips, one at a time, each with a tick
    EVIDENCE.forEach((e, i) => {
      const y = 398 + Math.floor(i / 2) * 46;
      const x = 40 + (i % 2) * 300;
      if (this._shown[i]) {
        const q = popAt(this._beatT - i * 0.55, 0);
        drawMark(ctx, c, x + 14, y, 'tick', 10);
        pill(ctx, c, e.text, x + 34, y, { bg: c.good, size: 15, align: 'left', ...(q || {}) });
      } else {
        pill(ctx, c, 'not yet', x + 34, y, { bg: c.labelMuted, size: 15, align: 'left' });
      }
    });
    pill(ctx, c, 'the evidence', 24, 32, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  // -- the shared pieces ------------------------------------------------------------

  /** The guest inside the host. The bubble of the host wall goes UNDER the
   *  guest, never over it, or the one thing the beat is about is hidden. */
  _guest(ctx, c, t, kind, G) {
    const u = this._wrap;
    const gx = G.x, gy = G.y;
    if (u < 1) {
      const k = Math.max(0, (u - 0.4) / 0.6);
      const br = (kind === 'mito' ? 76 : 66) * (0.5 + 0.5 * k);
      ellipse(ctx, gx, gy + 5, br, br * 0.76);
      ctx.fillStyle = alpha(c.bgDeep, 0.4);
      ctx.fill();
      ellipse(ctx, gx, gy, br, br * 0.76);
      ctx.fillStyle = mix(c.bgDeep, c.s5, 0.3);
      ctx.fill();
      ctx.beginPath();
      ellipse(ctx, gx, gy, br, br * 0.76);
      ctx.strokeStyle = alpha(c.s5, 0.95 * k);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (kind === 'mito') drawMito(ctx, c, gx, gy, 58, t, { ang: -0.22, alpha: 0.2 + 0.8 * u });
    else drawChloro(ctx, c, gx, gy, 50, t, { ang: 0.16, alpha: 0.2 + 0.8 * u });
  }

  /** The two membranes, each named, on the right where nothing else is. */
  _membranes(ctx, c, t, kind, G) {
    if (this._wrap < 1) return;
    const gx = G.x, gy = G.y;
    const outer = kind === 'mito' ? 58 : 50;
    pill(ctx, c, 'the wall of the host', 570, gy - 96, { bg: c.s5, size: 14 });
    leader(ctx, 492, gy - 96, gx + outer * 0.9, gy - 14, alpha(c.s5, 0.85));
    pill(ctx, c, 'its own, the inner', 570, gy + 2, { bg: c.s3, size: 14 });
    leader(ctx, 492, gy + 2, gx + outer * 0.24, gy + 12, alpha(c.s3, 0.85));
    pill(ctx, c, 'a bacterium, kept', gx, gy - 68, { bg: c.s3, size: 15 });
  }

  /** Coins out of the guest and into the host's cytoplasm. */
  _coinFlow(ctx, c, t, G) {
    pill(ctx, c, 'coins to the cell', 300, 428, { bg: c.warning, size: 15 });
    for (let i = 0; i < 5; i++) {
      const u = this._coins * 1.5 - i * 0.14;
      if (u <= 0 || u > 1) continue;
      const e = 1 - Math.pow(1 - u, 3);
      const x = G.x - 34 - e * 120, y = G.y + 22 + Math.sin(e * Math.PI) * 36;
      drawCoin(ctx, c, x, y, 11, false);
    }
  }

  /** The genes walking out to the nucleus, leaving a few dozen on the loop. */
  _geneFlow(ctx, c, t, G) {
    if (this._genes <= 0) return;
    const from = { x: G.x, y: G.y };
    const to = { x: NUC.x, y: NUC.y };
    const gone = Math.floor(this._genes * 22);
    for (let i = 0; i < gone; i++) {
      const u = Math.max(0, Math.min(1, this._genes * 1.3 - i * 0.03));
      const a = -0.9 + i * 0.34;
      const x = from.x + (to.x - from.x) * u + Math.cos(a) * (1 - u) * 34;
      const y = from.y + (to.y - from.y) * u + Math.sin(a) * (1 - u) * 34;
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s2, 0.9);
      ctx.fill();
    }
    // 22 beads is a SAMPLE of the genes on screen, so the chip says so
    pill(ctx, c, `most of its ${GENES_TOTAL} genes went to the nucleus`, G.x, G.y + 92, { bg: c.labelMuted, size: 14 });
    void t;
  }
}

/** A sugar hexagon, the plant cell's output. */
function drawSugar(ctx, c, x, y, r, a) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2;
    const px = x + Math.cos(ang) * r, py = y + Math.sin(ang) * r;
    if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = c.broth;
  ctx.fill();
  ctx.strokeStyle = darken(c.broth, 0.35);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}
