/**
 * BuildTheTreeScene-preview-habitat - blk-l08-06-01-s05 (what-if). Kabir files
 * every animal by where it lives. Ajji says he will, and the sim shows what
 * that tree predicts for a whale's lungs, beside what a whale actually has.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir at his habitat filing, the three habitat boxes, and the
 *             question the slide asks. Every control is hidden: the learner
 *             commits to a prediction before the dial unlocks.
 *   1 run   - the dial appears. OFF: the real feature tree, and the whale flies
 *             into the mammal box, whose tags ask for fur and milk. ON: the
 *             habitat tree, the whale flies into the water box, and that box
 *             predicts gills - a red cross on the prediction, the real answer
 *             left standing. The panel holding milk and the bones stays locked,
 *             because how far the whole prediction falls is the module's last
 *             lesson.
 *   2 nails - both dial positions stay live, the result stays up, and the chips
 *             say what this beat is holding.
 *
 * Canvas: the whale flying from the bench into the box its world files it in
 * is the one motion this paragraph needs. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, font, rr, mix, darken, alpha, outBack } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  CARD_BY_KEY, featCol, FEAT_TAG, drawCard, drawTreeWall, drawPinRail, crossMark,
} from './TreeKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The two worlds, three boxes each. The real world is the board's own feature
 *  tree; Kabir's world is where the animal lives, and says nothing whatever
 *  about what the animal is. */
const REAL_BOXES = [
  { id: 'mammal', label: 'mammal', feats: ['backbone', 'fourLimbs', 'fur', 'milk'] },
  { id: 'bird', label: 'bird', feats: ['backbone', 'fourLimbs', 'feathers'] },
  { id: 'scaled', label: 'scaled', feats: ['backbone', 'scales'] },
];
const HABITAT_BOXES = [
  { id: 'air', label: 'air', feats: [] },
  { id: 'land', label: 'land', feats: [] },
  { id: 'water', label: 'water', feats: [] },
];
/** Who sits in which box, in each world. The whale is drawn on its own, in
 *  flight, so it is in neither list. */
const BY_HABITAT = { trout: 'water', snake: 'land', lizard: 'land', sparrow: 'air', bat: 'air' };
const BY_REAL = { lion: 'mammal', bat: 'mammal', sparrow: 'bird', lizard: 'scaled', snake: 'scaled' };
/** The trait the slide asks about, and what each world says about it. */
const LUNGS = { real: 'lungs', habitat: 'gills' };

const BIN = { x: 184, y: 88, w: 156, h: 132, gapX: 10 };
const HOME = { x: 14, y: 88, w: 152, h: 84 };
const VERDICT_Y = 246;
const ASK_Y = 320;
const LOCK = { x: 22, y: 372, w: 636, h: 116 };
const FLY_S = 1.2;

export class BuildTheTreeScenePreviewHabitat extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir files every animal by where it lives, in boxes for air, land and water, and Ajji agrees to try " +
    'it. On the run beat a dial switches between his habitat filing and the real feature tree. Habitat ' +
    'filing flies the whale into the water box, and that box predicts gills: a red cross lands on the ' +
    'prediction while the real answer, lungs, stands beside it. The feature tree files the whale with the ' +
    "mammals, and the box it lands in asks for fur and milk. The panel holding the whale's milk and its " +
    "bones stays locked, because how far the whole prediction falls is the module's last lesson.";

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Kabir\'s habitat filing: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s habitat filing: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._fly = 1;
    this._flying = false;
    this._dialled = false;
    this._verdict = -1;
  }

  // -- Beats -----------------------------------------------------------------------

  /**
   * The nails beat opens with the result already up - the whale in the water
   * box, the wrong prediction crossed - because that beat's text is about the
   * result, and a fresh mount has to show it. The dial stays live throughout.
   */
  enter() {
    const nails = this.stage === S_NAILS;
    this.mode = nails ? 'on' : 'off';
    this._dialled = nails;
    this._flying = false;
    this._fly = 1;
    this._verdict = nails ? 0 : -1;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._flying; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'off' && id !== 'on') return;
    const wasOn = this.mode === 'on';
    this.mode = id;
    this._dialled = true;
    this._verdict = -1;
    this._flying = wasOn !== (id === 'on');
    this._fly = this._flying ? 0 : 1;
    this.requestUiUpdate?.();
  }

  // -- Model ---------------------------------------------------------------------------

  busy() { return this._flying; }

  /**
   * Which world is on screen. The setup beat shows Kabir's proposal (his
   * habitat boxes) without the dial, because the slide's first beat is him
   * saying he will sort that way; the dial then decides which world runs.
   */
  get world() { return this.stage === S_SETUP || this.mode === 'on' ? 'habitat' : 'real'; }
  get boxes() { return this.world === 'habitat' ? HABITAT_BOXES : REAL_BOXES; }
  /** Which box this world files the whale in, by index; -1 while it waits. */
  get whaleIx() {
    if (this.stage === S_SETUP || this._flying) return -1;
    return this.world === 'habitat' ? 2 : 0;
  }
  get whaleBox() { return this._boxRect(this.whaleIx); }

  update(d) {
    if (this._verdict >= 0 && this._verdict < 1.6) this._verdict += d;
    if (!this._flying) return;
    this._fly = Math.min(1, this._fly + d / FLY_S);
    if (this._fly >= 1) {
      this._flying = false;
      if (this.mode === 'on') {
        this._verdict = 0;
        const b = this.whaleBox;
        this.celebrate(b.x + BIN.w / 2, b.y + 20, 26);
      }
    }
  }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawTreeWall(ctx, c);
    drawPinRail(ctx, c, 8);
    const on = this.mode === 'on';
    pill(ctx, c, {
      [S_SETUP]: 'Kabir sorts by habitat',
      [S_RUN]: on ? 'Kabir\'s habitat tree' : 'the real feature tree',
      [S_NAILS]: 'what this nails',
    }[this.stage] ?? 'the habitat what-if', W / 2, 30, { bg: on ? c.s6 : c.s5, size: 16 });

    this._drawBoxes(ctx, c, t);
    this._drawWhale(ctx, c, t);
    this._drawVerdict(ctx, c, t);
    if (this.stage === S_SETUP) this._drawKabir(ctx, c, t);
    this._drawLock(ctx, c, t);
    this._drawAsk(ctx, c, t);
  }

  _boxRect(i) {
    if (i < 0) return { x: HOME.x, y: HOME.y, w: HOME.w, h: HOME.h };
    return { x: BIN.x + i * (BIN.w + BIN.gapX), y: BIN.y, w: BIN.w, h: BIN.h };
  }

  _drawBoxes(ctx, c, t) {
    const on = this.world === 'habitat';
    pill(ctx, c, on ? 'where it lives' : 'what it inherited', BIN.x + BIN.w + 5, BIN.y - 18,
      { bg: on ? c.s6 : c.s3, size: 14 });
    this.boxes.forEach((b, i) => {
      const r = this._boxRect(i);
      const hot = i === this.whaleIx;
      rr(ctx, r.x + 2, r.y + 5, r.w, r.h, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.4);
      ctx.fill();
      rr(ctx, r.x, r.y, r.w, r.h, 11);
      ctx.fillStyle = hot ? mix(c.bgSurface, on ? c.s6 : c.s3, 0.18) : c.bgSurface;
      ctx.fill();
      rr(ctx, r.x, r.y, r.w, r.h, 11);
      ctx.strokeStyle = hot ? (on ? c.s6 : c.s3) : alpha(c.stroke, 0.9);
      ctx.lineWidth = hot ? 3 : 2;
      ctx.stroke();
      pill(ctx, c, b.label, r.x + r.w / 2, r.y + 19, { bg: on ? c.s6 : c.s5, size: 15 });
      if (!hot) {
        if (on) {
          // a habitat box says where, and nothing about what the animal is
          pill(ctx, c, 'where, not what', r.x + r.w / 2, r.y + 56, { bg: c.s7, size: 12 });
        } else {
          // the features this box asks for, wrapped onto two rows by measured width
          const rows = [[], []];
          ctx.save();
          ctx.font = font(c, 800, 11);
          for (const f of b.feats) {
            const tw = ctx.measureText(FEAT_TAG[f]).width + 22;
            const r2 = rows.findIndex((q) => !q.length || (q.used || 0) + 3 + tw <= r.w - 14);
            if (r2 < 0) continue;
            rows[r2].push(f);
            rows[r2].used = (rows[r2].used || 0) + tw + 3;
          }
          ctx.restore();
          rows.forEach((list, ri) => {
            let px = r.x + 7;
            for (const f of list) {
              const tag = pill(ctx, c, FEAT_TAG[f], px, r.y + 48 + ri * 26, { bg: featCol(c, f), size: 11, align: 'left' });
              px = tag.x0 + tag.w + 3;
            }
          });
        }
      }
      // the other animals filed here, under the whale's own box too, because
      // the lesson needs the whale seen among the fish
      this._mates(ctx, r, b.id, c);
    });
  }

  /** The animals a box holds, as name chips chained by measured width. */
  _mates(ctx, r, id, c) {
    const table = this.world === 'habitat' ? BY_HABITAT : BY_REAL;
    let mx = r.x + 10;
    for (const k of Object.keys(table)) {
      if (table[k] !== id || !CARD_BY_KEY[k]) continue;
      const tag = pill(ctx, c, CARD_BY_KEY[k].name, mx, r.y + r.h - 18, { bg: c.s5, size: 12, align: 'left' });
      mx = tag.x0 + tag.w + 8;
    }
  }

  /** The whale: on its own tile, or in flight into the box its world files it in. */
  _drawWhale(ctx, c, t) {
    const e = outBack(this._fly);
    const b = this.whaleBox;
    const dest = b.w === HOME.w
      ? { x: b.x, y: b.y, w: b.w, h: b.h }
      : { x: b.x + 9, y: b.y + 34, w: BIN.w - 18, h: 60 };
    const x = HOME.x + (dest.x - HOME.x) * e;
    const y = HOME.y + (dest.y - HOME.y) * e - Math.sin(Math.PI * Math.min(1, this._fly)) * 26;
    const w = HOME.w + (dest.w - HOME.w) * e;
    const h = HOME.h + (dest.h - HOME.h) * e;
    if (e < 0.99) {
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = alpha(c.accent, 1.4);
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.moveTo(HOME.x + HOME.w - 6, HOME.y + 14);
      ctx.lineTo(dest.x + 10, dest.y + 12);
      ctx.stroke();
      ctx.restore();
    }
    drawCard(ctx, c, CARD_BY_KEY.whale, x, y, { x, y, w, h }, t, { mode: 'tile', picked: true, bare: this._flying });
  }

  /** The prediction the current world makes, and the real answer beside it. */
  _drawVerdict(ctx, c, t) {
    const cx = W / 2;
    if (this._flying || this.stage === S_SETUP) return;
    if (this.world === 'real') {
      pill(ctx, c, 'the box asks: fur, milk', cx, VERDICT_Y, { bg: c.s3, size: 15 });
      pill(ctx, c, 'whale in with the mammals', cx, VERDICT_Y + 32, { bg: c.good, size: 14 });
      return;
    }
    if (this._verdict < 0) return;
    const q = { alpha: Math.max(0, Math.min(1, this._verdict * 2)) };
    const tag = pill(ctx, c, 'habitat tree says: gills', cx, VERDICT_Y, { bg: c.bad, size: 16, ...q });
    crossMark(ctx, tag.x0 - 14, VERDICT_Y, 7, c.bad);
    const r = popAt(this._verdict, 0.2);
    if (r) pill(ctx, c, 'the whale breathes air: lungs', cx, VERDICT_Y + 34, { bg: c.good, size: 15, ...r });
  }

  _drawKabir(ctx, c, t) {
    drawKabir(ctx, c, 66, 268, 0.9, 'proud', t);
    pill(ctx, c, 'sort by where', 172, 240, { bg: c.s6, size: 14 });
    pill(ctx, c, 'it lives!', 172, 270, { bg: c.s6, size: 14 });
  }

  /** The panel of traits this what-if holds back for the module's last lesson. */
  _drawLock(ctx, c, t) {
    rr(ctx, LOCK.x, LOCK.y + 4, LOCK.w, LOCK.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    rr(ctx, LOCK.x, LOCK.y, LOCK.w, LOCK.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    rr(ctx, LOCK.x, LOCK.y, LOCK.w, LOCK.h, 11);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'held for the last lesson', LOCK.x + LOCK.w / 2, LOCK.y + 24, { bg: c.s5, size: 15 });
    ['milk', 'a hand in the flipper'].forEach((h, i) => {
      const cx = LOCK.x + 200 + i * 250;
      const q = popAt(Math.max(0, this._verdict), 0.2 + i * 0.2);
      pill(ctx, c, h, cx, LOCK.y + 70, { bg: c.labelMuted, size: 15, ...(q || {}) });
      // a padlock, so a held panel reads as held and not as empty
      const lx = cx, ly = LOCK.y + 82;
      ctx.beginPath();
      ctx.arc(lx, ly + 6, 8, Math.PI, 0);
      ctx.strokeStyle = c.s7;
      ctx.lineWidth = 3;
      ctx.stroke();
      rr(ctx, lx - 11, ly + 6, 22, 16, 3);
      ctx.fillStyle = c.s7;
      ctx.fill();
    });
  }

  _drawAsk(ctx, c, t) {
    const cx = 330;
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'predict: whale\'s lungs?', cx, ASK_Y, { bg: c.warning, size: 16, ...q });
      pill(ctx, c, 'commit first, then the dial', cx, ASK_Y + 32, { bg: c.labelMuted, size: 13 });
      return;
    }
    if (this.mode === 'on' && this._verdict >= 0) {
      const q = popAt(this._verdict, 0.4);
      if (q) pill(ctx, c, this.stage === S_NAILS ? 'sorts by where, not by what' : 'a way of life is not a feature',
        cx, ASK_Y, { bg: c.s6, size: 15, ...q });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial', cx, ASK_Y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, 'turn it on to see the prediction', cx, ASK_Y,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this.stage === S_NAILS) {
      pill(ctx, c, 'the dial stays live', 560, ASK_Y + 30, { bg: c.s7, size: 13 });
    }
  }
}
