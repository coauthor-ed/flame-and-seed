/**
 * SpliceEditorScene-one-way - blk-l06-05-03-s05 (what-if). Kabir's one-way genome:
 * if every copy of a gene is spliced the same way, one gene can only ever spell
 * one protein. Turn the dial and watch the protein count fall onto the gene count,
 * while the sim's plant loses the difference between its leaf and its root.
 *
 * Beats (splitSteps() counts 3, STEP ids setup / run / nails):
 *   0 setup - the count climbing with splicing free, and the question the learner
 *              has to commit to before the dial appears.
 *   1 run   - the one-way dial. ON is Kabir's world: 20 000 proteins, one version
 *              a gene, leaf and root alike. OFF is this one.
 *   2 nails - the result held on screen, with the two takeaways up.
 *
 * Canvas: the count eases down, the plant's two versions swap, and the dial knob
 * slides, so the change has to be seen to count. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, mix, rr, alpha, font, popAt, darken, drawWall, leader } from '../shared/StoryKit.js';
import {
  Counter, COUNTS, KEEP_ALL, grouped, drawSoil, drawPlant, drawVersion,
  thumbOf, jobOf, proteinOf,
} from './SpliceEditorKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const COUNT = { x: 320, y: 24, w: 340, h: 152 };
const VARIANTS = { x: 320, y: 188, w: 340, h: 126 };
const DIALBOX = { x: 320, y: 326, w: 340, h: 174 };
const SOIL = { x: 20, y: 236, w: 280, h: 264 };
/** The six shapes a free-splicing gene spells, and the one it spells when it cannot.
 *  Every one of them keeps exon one, because a message cannot start without it. */
const SIX = [[1, 2, 3, 4, 5], [1, 2, 4, 5], [1, 3, 4, 5], [1, 4, 5], [1, 2, 5], [1, 2, 3]];

export class SpliceEditorSceneOneWay extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;             // this slide has no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    "Kabir's one-way genome. With splicing free, twenty thousand genes make a hundred and twenty thousand "
    + 'proteins, about six for each gene, and the plant can build the membrane version of a protein in its leaf '
    + 'and the free-floating version in its root. Turn the dial to the one-way genome and the count falls to '
    + 'twenty thousand, one protein for every gene: every cell makes the same version, the leaf and the root come '
    + 'out alike, and the plant lives, but poorer.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'One-way genome: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'One-way genome: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';                  // this world: splicing is free
    this._count = new Counter(COUNTS.proteins);
    this._dialled = false;
    this._landed = -1;                  // seconds since the count last came to rest
    this._popped = false;
  }

  enter() { this._landed = -1; }

  get oneWay() { return this.mode === 'on'; }

  /** The protein each tissue gets: different when splicing is free, one when it is not. */
  versions() {
    return this.oneWay
      ? { leaf: KEEP_ALL, root: KEEP_ALL, same: true }
      : { leaf: KEEP_ALL, root: [1, 4, 5], same: false };
  }

  isControlHidden() { return this.stage === S_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this._setMode(id);
  }

  _setMode(id) {
    if (id !== 'on' && id !== 'off') return;
    this.mode = id;
    this._dialled = true;
    this._count.set(this.oneWay ? COUNTS.oneWay : COUNTS.proteins);
    this._landed = 0;
    this._popped = false;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (p.x >= DIALBOX.x && p.x <= DIALBOX.x + DIALBOX.w && p.y >= DIALBOX.y && p.y <= DIALBOX.y + 78) {
      this._setMode(this.oneWay ? 'off' : 'on');
    }
  }

  update(d) {
    const wasMoving = this._count.moving;
    this._count.advance(d);
    // the timer only runs while its pop is on screen, so the loop can park
    if (this._landed >= 0 && this._landed < 2.5) this._landed += d;
    if (wasMoving && !this._count.moving && this._landed >= 0 && this._landed < 0.2) {
      this.celebrate(COUNT.x + COUNT.w / 2, COUNT.y + 96, 24);
    }
  }

  busy() { return this._count.moving; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawSoil(ctx, c, SOIL);
    const v = this.versions();
    drawPlant(ctx, c, { x: SOIL.x + 50, y: SOIL.y, w: SOIL.w - 50, h: SOIL.h }, {
      t, mood: this.oneWay ? 'flat' : 'happy',
    });
    drawVersion(ctx, c, v.leaf, 86, 100, 'leaf', t, false, this.stage === S_SETUP);
    drawVersion(ctx, c, v.root, 86, 330, 'root', t, v.same, this.stage === S_SETUP);
    // a dashed tie from each card to the tissue it belongs to
    leader(ctx, 132, 150, 146, 172, c.s3, 0.7);
    leader(ctx, 132, 380, 158, 316, v.same ? c.labelMuted : c.s3, 0.7);

    this._drawCount(ctx, c, t);
    this._drawVariants(ctx, c, t);
    this._drawDial(ctx, c, t);
  }

  /** The raised card every panel on this bench sits in. */
  _drawShell(ctx, c, b) {
    rr(ctx, b.x + 2, b.y + 4, b.w, b.h, 11);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4);
    ctx.fill();
    rr(ctx, b.x, b.y, b.w, b.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  /** The count card: genes in, proteins out, and what fell. */
  _drawCount(ctx, c, t) {
    const b = COUNT;
    this._drawShell(ctx, c, b);
    pill(ctx, c, 'the genome', b.x + b.w / 2, b.y + 22, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, `${grouped(COUNTS.genes)} genes`, b.x + b.w / 2, b.y + 54, { bg: c.labelMuted, size: 15 });
    // the setup beat asks how many, so the number itself waits for the dial
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.4);
      pill(ctx, c, '?', b.x + b.w / 2, b.y + 100, { bg: c.warning, size: 46, display: true, ...(q || {}) });
      pill(ctx, c, 'proteins, once you have said how many', b.x + b.w / 2, b.y + 134, {
        bg: c.labelMuted, size: 15,
      });
      void t;
      return;
    }
    // the number the dial moves, big, and popping as it lands
    const age = this._landed < 0 ? 9 : this._landed;
    const pop = Math.max(0, 1 - age / 0.6);
    const shown = Math.round(this._count.value / 1000) * 1000;
    ctx.save();
    ctx.font = font(c, 800, Math.round(42 * (1 + 0.12 * pop)), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.oneWay ? c.bad : c.good;
    ctx.fillText(grouped(shown), b.x + b.w / 2, b.y + 100);
    ctx.restore();
    pill(ctx, c, 'proteins', b.x + b.w / 2, b.y + 134, { bg: this.oneWay ? c.bad : c.good, size: 16 });
    void t;
  }

  /** One gene, and the shapes it is allowed to spell. */
  _drawVariants(ctx, c, t) {
    const b = VARIANTS;
    this._drawShell(ctx, c, b);
    // the setup beat asks how many shapes, so the repertoire waits for the dial
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'one gene', b.x + b.w / 2, b.y + 22, { bg: c.s4, size: 15 });
      const q = popAt(this.age, 0.5);
      pill(ctx, c, '?', b.x + b.w / 2, b.y + 74, { bg: c.warning, size: 40, display: true, ...(q || {}) });
      pill(ctx, c, 'shapes, once you have said how many', b.x + b.w / 2, b.y + b.h - 16, {
        bg: c.labelMuted, size: 14,
      });
      void t;
      return;
    }
    if (this.oneWay) {
      pill(ctx, c, 'one gene, one shape', b.x + b.w / 2, b.y + 22, { bg: c.s4, size: 15 });
      const p = proteinOf(KEEP_ALL);
      thumbOf(ctx, c, p.cells, { x: b.x + 96, y: b.y + 34, w: 150, h: 52 }, c[p.job.col]);
      pill(ctx, c, 'every cell gets this one', b.x + b.w / 2, b.y + b.h - 16, { bg: c.bad, size: 14 });
      return;
    }
    pill(ctx, c, 'one gene, 6 shapes', b.x + b.w / 2, b.y + 22, { bg: c.s4, size: 15 });
    const tw = (b.w - 34) / 3;
    SIX.forEach((keep, i) => {
      const job = jobOf(keep);
      const box = { x: b.x + 14 + (i % 3) * (tw + 3), y: b.y + 36 + Math.floor(i / 3) * 46, w: tw, h: 42 };
      thumbOf(ctx, c, proteinOf(keep).cells, { x: box.x + 4, y: box.y + 2, w: box.w - 8, h: box.h - 4 }, c[job.col]);
    });
    void t;
  }

  /** The dial, drawn: a plate with a knob that slides, and the world it makes. */
  _drawDial(ctx, c, t) {
    const b = DIALBOX;
    rr(ctx, b.x + 2, b.y + 4, b.w, b.h, 11);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4);
    ctx.fill();
    rr(ctx, b.x, b.y, b.w, b.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();

    // the track
    const tx = b.x + 26, tw = b.w - 52, ty = b.y + 40;
    rr(ctx, tx, ty - 9, tw, 18, 9);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, tx, ty - 9, tw, 18, 9);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.55);
    ctx.fill();
    // the knob
    const kx = this.oneWay ? tx + tw - 15 : tx + 15;
    ctx.beginPath();
    ctx.arc(kx + 3, ty + 3, 15, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(kx, ty, 15, 0, Math.PI * 2);
    ctx.fillStyle = this.oneWay ? c.bad : c.good;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(kx - 4, ty - 4, 5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.bgDeep, 0.35);
    ctx.fill();
    pill(ctx, c, 'OFF', tx - 2, ty, { bg: this.oneWay ? c.labelMuted : c.good, size: 14, align: 'left' });
    pill(ctx, c, 'ON', tx + tw + 2, ty, { bg: this.oneWay ? c.bad : c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, 'one-way genome', b.x + b.w / 2, b.y + 18, { bg: c.labelMuted, size: 14 });

    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.4);
      pill(ctx, c, 'predict: one gene, how many proteins?', b.x + b.w / 2, b.y + 88, {
        bg: c.warning, size: 15, ...(p || {}),
      });
      pill(ctx, c, 'and what does the cell lose?', b.x + b.w / 2, b.y + 122, { bg: c.warning, size: 15 });
      pill(ctx, c, 'the dial is Kabir\'s: turn it after you answer', b.x + b.w / 2, b.y + 154, {
        bg: c.labelMuted, size: 14,
      });
      return;
    }
    // the hint takes the dial card's place until the learner has turned it
    if (this.stage === S_RUN && !this._dialled) {
      const s = 1 + 0.05 * Math.sin(t * 5);
      pill(ctx, c, 'turn the dial', b.x + b.w / 2, b.y + 110, { bg: c.accent, size: 16, scale: s });
      return;
    }
    if (this.oneWay) {
      const p = popAt(this._landed, 0.2);
      pill(ctx, c, '20 000 proteins, one a gene', b.x + b.w / 2, b.y + 92, { bg: c.bad, size: 15, ...(p || {}) });
      pill(ctx, c, 'the same version in every cell', b.x + b.w / 2, b.y + 124, { bg: c.warning, size: 15 });
      pill(ctx, c, 'it lives, and it is poorer', b.x + b.w / 2, b.y + 154, { bg: c.bad, size: 15 });
    } else {
      const p = popAt(this._landed, 0.2);
      pill(ctx, c, '120 000 proteins, 6 a gene', b.x + b.w / 2, b.y + 92, { bg: c.good, size: 15, ...(p || {}) });
      pill(ctx, c, 'leaf and root can differ', b.x + b.w / 2, b.y + 124, { bg: c.good, size: 15 });
      if (this.stage === S_NAILS) {
        const q = popAt(this.age, 0.3);
        pill(ctx, c, 'one tape, more recipes', b.x + b.w / 2, b.y + 154, { bg: c.accent, size: 15, ...(q || {}) });
      } else {
        pill(ctx, c, 'more recipes, no more tape', b.x + b.w / 2, b.y + 154, { bg: c.labelMuted, size: 15 });
      }
    }
  }
}
