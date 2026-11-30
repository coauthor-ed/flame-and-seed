/**
 * BuildTheTreeScene-convergence - blk-l08-06-03-s05 (what-if). Kabir files
 * every animal by the problem its body has to solve: it swims, it flies, it
 * sees. The tape files the same animals by descent. Turn the dial and watch the
 * three false groupings come apart.
 *
 * Beats (splitSteps() counts 3):
 *   0 setup - the three hard cases on the bench, a "predict first" question and
 *             no dial: the learner has to commit before the scene unlocks.
 *   1 run   - the "Kabir's shape tree" dial. ON: the whale lands with the
 *             sharks, the bat with the birds and the moth, the octopus with its
 *             camera eye beside the vertebrates, and every drawer gets a cross.
 *             OFF: the tape's tree opens and all seven fly to their real
 *             branches.
 *   2 nails - the result stays up with the takeaway chip.
 *
 * Canvas: seven tokens flying from one filing to the other is the content of
 * the beat. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, pill, popAt, mix, rr } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  ANIMALS, clade, layoutTree, drawTree, drawLeafLabel, treePanel,
  drawToken, defaultName, tick, cross,
} from './BuildTreeKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const BIN = { x: 14, y: 54, w: 296, h: 344 };
const TAPE = { x: 326, y: 54, w: 340, h: 344 };
const ROW = { x: 14, y: 400, w: 652, h: 114 };
const BIN_H = 102, BIN_X0 = 40, BIN_PITCH = 92;
const BIN_BOX = 98;
const TB = { x0: 344, step: 26, tipX: 500, labelX: 510, trunk: 18, y0: 100, pitch: 28, leaf: 12 };

/** Kabir's filing: which problem the body was shaped for. */
const SHAPE_BINS = [
  { id: 'swim', label: 'it swims', sub: 'streamlined, beside the shark', keys: ['shark', 'whale'] },
  { id: 'fly', label: 'it flies', sub: 'a wing is a wing, with the birds and the moth', keys: ['bird', 'moth', 'bat'] },
  { id: 'eye', label: 'it sees', sub: 'a camera eye, filed beside the vertebrates', keys: ['fish', 'octopus'] },
];

/** The tape's tree: the ten animals the two filings share, where each really sits. */
const ORDER = ['octopus', 'moth', 'shark', 'fish', 'lizard', 'bird', 'hippo', 'whale', 'mouse', 'bat'];
const TAPE_TREE = clade('life', 'living things', ORDER, [
  clade('backbone', 'chordate', ORDER.slice(2), [
    clade('fins', 'gills and fins', ['shark', 'fish']),
    clade('limbs', 'four limbs', ORDER.slice(4), [
      clade('amniote', 'land vertebrate', ORDER.slice(5), [
        clade('mammal', 'mammal', ['hippo', 'whale', 'mouse', 'bat'], [
          clade('hooves', 'even-toed hoofed', ['hippo', 'whale']),
          clade('teeth', 'sharp teeth', ['mouse']),
          clade('teats', 'teats', ['bat']),
        ]),
        clade('reptile', 'reptile, with the birds', ['lizard', 'bird']),
      ]),
    ]),
  ]),
]);

/** The three the slide names, and what the tape says for each. */
const THE_THREE = [
  { key: 'whale', truth: 'whale: by the hippo' },
  { key: 'bat', truth: 'bat: a mammal' },
  { key: 'octopus', truth: 'octopus: no backbone' },
];
const PRED_OPTS = [
  { id: 'swim', label: 'it swims' },
  { id: 'fly', label: 'it flies' },
  { id: 'eye', label: 'it sees' },
];
const OFF = (c) => mix(c.bgSurface, c.labelMuted, 0.78);

/** null for an animal Kabir's filing never had: the hippo, the mouse, the lizard. */
function binSlot(key) {
  const b = SHAPE_BINS.find((bin) => bin.keys.includes(key));
  return b ? { bin: SHAPE_BINS.indexOf(b), slot: b.keys.indexOf(key) } : null;
}
function trueY(key) { return ORDER.indexOf(key); }
const isThree = (key) => THE_THREE.some((q) => q.key === key);

export class BuildTheTreeSceneConvergence extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's shape tree. Filed by the problem a body has to solve, the whale lands with the sharks, " +
    'the bat with the birds and the moth, and the octopus, which has a camera eye, beside the vertebrates. ' +
    'All three are false groups. Turn the dial to the tape and they scatter back: the whale to the even-toed ' +
    'hoofed mammals beside the hippo, the bat to the mammals and not to the moth, and the octopus ' +
    'to the invertebrates, where it has no backbone at all.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's shape tree: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's shape tree: ON", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._pred = {};
    this._fly = 0;
    this._flyTo = 0;
    this._won = false;
    this._hit = [];
    this._lay = layoutTree(TAPE_TREE, ORDER, TB);
  }

  enter(stage) {
    this._hit = [];
    if (stage === S_RUN) { this._flyTo = this.mode === 'on' ? 0 : 1; this._fly = this._flyTo; }
    if (stage === S_NAILS) { this.mode = 'off'; this._flyTo = 1; }
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage < S_RUN; }
  isControlDisabled() { return this._settling(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this.mode = id;
      this._flyTo = id === 'off' ? 1 : 0;
    }
    this.requestUiUpdate?.();
  }

  _settling() { return Math.abs(this._flyTo - this._fly) > 0.005; }

  update(d) {
    if (!this._settling()) return;
    this._fly += Math.sign(this._flyTo - this._fly) * Math.min(Math.abs(this._flyTo - this._fly), d * 0.6);
    if (this._flyTo === 1 && this._fly >= 0.999) {
      if (!this._won) {
        this._won = true;
        this.celebrate(W / 2, 196, 32);
      }
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._settling(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, this._title(), W / 2, 26, { bg: this.mode === 'on' ? c.s1 : c.s5, size: 16 });
    if (this.stage === S_SETUP) { this._drawSetup(ctx, c, t); return; }
    this._drawBins(ctx, c, t);
    this._drawTape(ctx, c, t);
    this._row(ctx, c, t);
  }

  _title() {
    if (this.stage === S_SETUP) return 'three hard cases';
    if (this._fly > 0.5) return 'filed by the tape';
    return 'filed by the shape a body needs';
  }

  // -- Setup ---------------------------------------------------------------------------------

  _drawSetup(ctx, c, t) {
    drawShelf(ctx, c, 12, 668, 296);
    drawKabir(ctx, c, 86, 300, 0.68, 'proud', t);
    pill(ctx, c, "Kabir's tree of wings", 178, 118, { bg: c.s1, size: 15 });
    pill(ctx, c, 'puts a bat next to a moth', 178, 148, { bg: OFF(c), size: 14 });
    pill(ctx, c, 'the tape puts it with the mammals', 178, 178, { bg: c.s5, size: 14 });
    pill(ctx, c, 'commit first, then the dial opens', 178, 214, { bg: c.accent, size: 14 });

    for (let i = 0; i < THE_THREE.length; i++) {
      const key = THE_THREE[i].key;
      const cx = 306 + i * 150;
      drawToken(ctx, c, key, cx, 266, 30, { t, col: c[ANIMALS[key].col] });
      pill(ctx, c, defaultName(key), cx, 326, { bg: c[ANIMALS[key].col], size: 15 });
      pill(ctx, c, this._pred[key] ? 'picked' : 'predict', cx, 362, {
        bg: this._pred[key] ? c.accent : OFF(c), size: 14,
        scale: this._pred[key] ? 1 : 1 + 0.05 * Math.sin(t * 5),
      });
      for (let k = 0; k < PRED_OPTS.length; k++) {
        const o = PRED_OPTS[k];
        const yy = 396 + k * 32;
        const on = this._pred[key] === o.id;
        const p = pill(ctx, c, o.label, cx, yy, { bg: on ? c.s2 : OFF(c), size: 14 });
        if (on) tick(ctx, c, p.x0 + p.w + 11, yy, c.good, 7);
        this._hit.push({ x0: cx - 66, x1: cx + 66, y0: yy - 16, y1: yy + 16, key, opt: o.id });
      }
    }
    pill(ctx, c, 'predict first: where do the whale, the bat and the octopus land?', W / 2, 502, {
      bg: c.warning, size: 15,
    });
  }

  // -- Kabir's filing ------------------------------------------------------------------------

  _drawBins(ctx, c, t) {
    const a = 1 - this._fly;
    if (a <= 0.02) { this._drawClaims(ctx, c); return; }
    treePanel(ctx, c, BIN, {
      title: "Kabir's filing",
      col: a > 0.5 ? c.s1 : OFF(c),
    });
    for (let i = 0; i < SHAPE_BINS.length; i++) {
      const b = SHAPE_BINS[i];
      const top = BIN.y + 38 + BIN_H * i;
      ctx.save();
      ctx.globalAlpha *= Math.max(0, a);
      rr(ctx, BIN.x + 10, top, BIN.w - 20, BIN_BOX, 10);
      ctx.fillStyle = mix(c.bgSurface, c.s1, 0.15);
      ctx.fill();
      pill(ctx, c, b.label, BIN.x + 20, top + 20, { bg: c.s1, size: 15, align: 'left' });
      pill(ctx, c, 'false group', BIN.x + BIN.w - 24, top + 20, { bg: c.warning, size: 13, align: 'right' });
      for (let k = 0; k < b.keys.length; k++) {
        const key = b.keys[k];
        const cx = BIN.x + 52 + BIN_PITCH * k;
        const p = this._pos(key);
        drawToken(ctx, c, key, p.x, p.y, 14, { t, col: c[ANIMALS[key].col] });
        // The name rides with the token only while it sits in its drawer: a
        // travelling label would fly through the drawer's own text.
        if (this._fly < 0.02) {
          pill(ctx, c, defaultName(key), cx, top + 78, { bg: c[ANIMALS[key].col], size: 13 });
        }
        if (isThree(key)) cross(ctx, c, p.x - 30, p.y, c.warning, 8);
        void cx;
      }
      ctx.restore();
    }
  }

  // -- The tape's tree -----------------------------------------------------------------------

  _drawTape(ctx, c, t) {
    // The tape's tree is always there as a ghost, so the empty half of the
    // board reads as "not opened yet" rather than as a hole.
    const a = 0.32 + 0.68 * this._fly;
    treePanel(ctx, c, TAPE, {
      title: "the tape's tree",
      col: this._fly > 0.5 ? c.s5 : OFF(c),
    });
    drawTree(ctx, c, this._lay, { col: c.s5, a, lw: 2.5 });
    if (this._fly <= 0.02) return;
    for (const key of ORDER) {
      const p = this._pos(key);
      ctx.save();
      ctx.globalAlpha *= Math.max(0, this._fly);
      if (isThree(key)) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, TB.leaf + 5, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = c.good;
        ctx.stroke();
      }
      drawToken(ctx, c, key, p.x, p.y, TB.leaf, { t, col: c[ANIMALS[key].col] });
      if (this._fly > 0.98) {
        drawLeafLabel(ctx, c, key, this._lay, { col: isThree(key) ? c.good : c.labelMuted, size: 13 });
      }
      ctx.restore();
    }
  }

  /** Once the tokens have scattered, the left panel keeps the record of the claims. */
  _drawClaims(ctx, c) {
    treePanel(ctx, c, BIN, { title: 'what the shape tree claimed', col: c.warning });
    const claims = [
      ['whale', 'beside the sharks'],
      ['bat', 'beside the moth'],
      ['octopus', 'with the vertebrates'],
    ];
    for (let i = 0; i < claims.length; i++) {
      const top = BIN.y + 40 + 96 * i;
      const key = claims[i][0];
      rr(ctx, BIN.x + 10, top, BIN.w - 20, 88, 10);
      ctx.fillStyle = mix(c.bgSurface, c.warning, 0.14);
      ctx.fill();
      drawToken(ctx, c, key, BIN.x + 48, top + 42, 15, { col: c[ANIMALS[key].col] });
      pill(ctx, c, defaultName(key), BIN.x + 48, top + 72, { bg: c[ANIMALS[key].col], size: 13 });
      cross(ctx, c, BIN.x + 86, top + 24, c.warning, 9);
      pill(ctx, c, claims[i][1], BIN.x + 106, top + 24, { bg: OFF(c), size: 14, align: 'left' });
      pill(ctx, c, 'wrong', BIN.x + 106, top + 54, { bg: c.warning, size: 14, align: 'left' });
    }
  }

  /** Where a token is at this instant, on its way from one filing to the other. */
  _pos(key) {
    const to = { x: TB.tipX, y: TB.y0 + trueY(key) * TB.pitch };
    const b = binSlot(key);
    if (!b) return to;
    const from = { x: BIN.x + BIN_X0 + BIN_PITCH * b.slot, y: BIN.y + 38 + BIN_H * b.bin + 50 };
    const f = Math.max(0, Math.min(1, this._fly));
    const u = f * f * (3 - 2 * f);
    return {
      x: from.x + (to.x - from.x) * u,
      y: from.y + (to.y - from.y) * u - Math.sin(u * Math.PI) * 26,
    };
  }

  // -- The outcomes row ----------------------------------------------------------------------

  _row(ctx, c, t) {
    const scattered = this._fly > 0.5;
    treePanel(ctx, c, ROW, { title: scattered ? 'where the tape puts them' : 'the tape, still folded', col: c.s5 });
    const y1 = ROW.y + 62;
    const y2 = ROW.y + 98;
    let x = ROW.x + 18;
    for (const q of THE_THREE) {
      const p = pill(ctx, c, defaultName(q.key), x, y1, { bg: scattered ? c.s5 : c.s1, size: 15, align: 'left' });
      if (scattered) tick(ctx, c, p.x0 + p.w + 12, y1, c.good, 8);
      else cross(ctx, c, p.x0 + p.w + 12, y1, c.warning, 8);
      x += p.w + 28;
    }
    const n = THE_THREE.filter((q) => this._pred[q.key]).length;
    if (n) {
      x += pill(ctx, c, `your picks: ${n} of 3`, x, y1, { bg: c.accent, size: 14, align: 'left' }).w + 12;
    }
    if (!scattered) {
      pill(ctx, c, 'a feature shaped by the same problem, in unrelated lines', W / 2, y2, { bg: c.warning, size: 15 });
      if (!this._won) {
        pill(ctx, c, 'turn the dial', W / 2, ROW.y + 24, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      return;
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.5);
      if (q) {
        pill(ctx, c, 'a tree of ways of life, not of descent', W / 2, y2, { bg: c.warning, size: 15, ...q });
      }
    } else {
      pill(ctx, c, 'turn it back to watch them scatter', W / 2, y2, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
    void x;
  }

  pointerUp(p) {
    if (this.stage !== S_SETUP) return;
    for (const h of this._hit) {
      if (p.x < h.x0 || p.x > h.x1 || p.y < h.y0 || p.y > h.y1) continue;
      this._pred[h.key] = this._pred[h.key] === h.opt ? '' : h.opt;
      this.requestUiUpdate?.();
      return;
    }
  }
}
