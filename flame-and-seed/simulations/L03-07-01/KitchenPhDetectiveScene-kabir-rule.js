/**
 * KitchenPhDetectiveScene-kabir-rule - blk-l03-07-01-s05 (what-if). Kabir's
 * rule is "acids are things that taste sharp, bases are things that taste like
 * soap". Predict which kitchen liquid breaks it, then turn the dial: with the
 * rule ON the tongue decides and three glasses come out wrong; with it OFF a
 * strip tests every glass and the hydrogen ion count settles it.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - six glasses with their tastes, the rule on the wall, the "predict
 *              first" chip, and the learner's own pick (tap a glass). No controls.
 *   1 run   - the OFF/ON dial and the result board. A strip travels down the
 *              board; the test column fills in behind it, the taste column is
 *              what the rule believed.
 *   2 nails - the board stays with the learner's pick marked, and the three
 *              takeaways pop in. The dial is still live.
 *
 * Canvas: the strip travelling row by row is the motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, drawWall, drawCard, rr, mix, alpha,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LQ, KABIR_SET, liquidCol, drawGlass, drawTasteFace, mark, ionLabel, breaksRule,
} from './KitchenPhKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const COLW = 110, COLX = 66;
const TASTE_X = 240, TEST_X = 380, ION_X = 516, MARK_X = 618, STRIP_X = 306;
const SHELF = { w: 70, h: 90, base: 300 };
const ROW0 = 146, ROWH = 44;
const SWEEP_S = 1.5;

export class KitchenPhDetectiveSceneKabirRule extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s rule says acids taste sharp and bases taste like soap, so the tongue puts nimbu and vinegar in the acid ' +
    'column and soap water in the base column, and says nothing at all about the rest. Of six kitchen liquids, nimbu, ' +
    'soap water and dahi fit the rule, but cold tea is barely sharp and still tests acid, baking soda tastes ' +
    'salty-bitter and still tests base, and sweet mango juice tastes sweet and still tests acid, a gentler acid than ' +
    'the vinegar. Three of the six break the rule, so taste is only a rough indicator. The hydrogen ion count is the ' +
    'real one, and it is tiny: about twenty-eight in a million waters of vinegar and under one in cold tea.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Kabir\'s rule: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s rule: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._pick = null;
    this._sweep = 0;
    this._swept = false;
    this._pickedAt = -1;
    this._popped = false;
  }

  enter(stage) {
    if (stage === S_NAILS) { this._swept = true; this._sweep = SWEEP_S; this._dialled = true; this._popped = false; }
  }

  isControlHidden() { return this.stage === S_SETUP; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._swept = true;
      this._sweep = 0;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_SETUP) return;
    if (p.y < SHELF.base - SHELF.h - 12 || p.y > SHELF.base + 34) return;
    const i = Math.round((p.x - COLX) / COLW);
    if (i < 0 || i >= KABIR_SET.length) return;
    this._pick = KABIR_SET[i];
    this._pickedAt = this.clock;
  }

  update(d) {
    if (this._swept && this._sweep < SWEEP_S) this._sweep = Math.min(SWEEP_S, this._sweep + d);
    // The one celebratory moment: the learner's own pick turns out to be right.
    if (this.stage === S_NAILS && this._pick && breaksRule(LQ[this._pick]) && !this._popped) {
      this._popped = true;
      this.celebrate(340, 300, 26);
    }
  }

  busy() { return this._swept && this._sweep < SWEEP_S; }

  // -- Draw ----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawRuleCard(ctx, c, t);
    if (this.stage === S_SETUP) { this._drawSetup(ctx, c, t); return; }
    this._drawBoard(ctx, c, t);
    this._drawDial(ctx, c, t);
    if (this.stage === S_NAILS) this._drawNails(ctx, c, t);
    else this._drawRunVerdict(ctx, c, t);
  }

  _cx(i) { return COLX + i * COLW; }

  _drawRuleCard(ctx, c, t) {
    drawCard(ctx, c, 14, 20, 652, 70);
    const q = popAt(this.age, 0.1);
    pill(ctx, c, "Kabir's rule", 340, 40, { bg: c.s2, size: 15, ...(q || { scale: 0.8 }) });
    pill(ctx, c, 'sharp = acid', 200, 70, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'soapy = base', 480, 70, { bg: c.labelMuted, size: 14 });
    drawKabir(ctx, c, 606, 94, 0.6, this.stage === S_SETUP ? 'think' : this.mode === 'on' ? 'proud' : 'oops', t);
  }

  _drawSetup(ctx, c, t) {
    for (let i = 0; i < KABIR_SET.length; i++) {
      const liq = LQ[KABIR_SET[i]];
      const cx = this._cx(i);
      const picked = this._pick === liq.key;
      if (picked) {
        rr(ctx, cx - SHELF.w / 2 - 6, SHELF.base - SHELF.h - 12, SHELF.w + 12, SHELF.h + 12, 12);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.3);
        ctx.fill();
      }
      drawGlass(ctx, c, cx, SHELF.base, SHELF.w, SHELF.h, liquidCol(c, liq));
      pill(ctx, c, liq.short, cx, SHELF.base + 30, { bg: picked ? c.accent : c.labelMuted, size: 14 });
      drawTasteFace(ctx, c, cx, SHELF.base + 76, 17, liq.face, t);
      pill(ctx, c, liq.tasteShort, cx, SHELF.base + 116, { bg: c.labelMuted, size: 14 });
    }
    pill(ctx, c, 'what your tongue says', 340, 466, { bg: c.labelMuted, size: 14 });
    const q = popAt(this.age, 0.4);
    pill(ctx, c, 'predict: which breaks the rule?', 340, 132, { bg: c.warning, size: 16, ...(q || { scale: 0.8 }) });
    if (this._pick) {
      const q2 = popAt(this.clock - this._pickedAt, 0.05);
      pill(ctx, c, `Kabir picks: ${LQ[this._pick].name}`, 340, 176, { bg: c.accent, size: 15, ...(q2 || { scale: 0.8 }) });
    } else {
      pill(ctx, c, 'tap a glass to commit', 340, 176, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _drawBoard(ctx, c, t) {
    const shown = Math.floor((this._sweep / SWEEP_S) * KABIR_SET.length);
    const tasteIs = this.mode === 'on';
    pill(ctx, c, 'taste says', TASTE_X, 112, { bg: tasteIs ? c.warning : c.labelMuted, size: 14 });
    pill(ctx, c, 'the test says', TEST_X, 112, { bg: tasteIs ? c.labelMuted : c.accent, size: 14 });
    pill(ctx, c, 'in a million', ION_X, 112, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'match', MARK_X, 112, { bg: c.labelMuted, size: 14 });
    for (let i = 0; i < KABIR_SET.length; i++) {
      const liq = LQ[KABIR_SET[i]];
      const y = ROW0 + ROWH * i;
      const live = this.busy() && shown === i;
      const picked = this.stage === S_NAILS && this._pick === liq.key;
      rr(ctx, 16, y - 19, 648, 38, 9);
      ctx.fillStyle = picked ? mix(c.bgSurface, c.accent, 0.22)
        : live ? mix(c.bgSurface, c.s2, 0.2) : mix(c.bgSurface, c.bgDeep, 0.22);
      ctx.fill();
      pill(ctx, c, liq.name, 26, y, { bg: c.labelMuted, size: 14, align: 'left' });
      drawTasteFace(ctx, c, 170, y, 14, liq.face, t);
      // What the tongue concludes, which is not what the strip finds: the two
      // columns differ exactly on the rows the cross is drawn against.
      pill(ctx, c, liq.call === 'none' ? 'nothing' : liq.call, TASTE_X, y, {
        bg: tasteIs ? c.warning : c.labelMuted, size: 14,
      });
      if (i < shown) {
        pill(ctx, c, liq.group === 'none' ? 'nothing' : liq.group, TEST_X, y, {
          bg: liq.group === 'acid' ? c.meat : liq.group === 'base' ? c.mold : c.labelMuted, size: 14,
        });
        const n = ionLabel(liq);
        pill(ctx, c, n === 'none' ? 'none' : `${n} ${liq.group === 'base' ? 'OH-' : 'H+'}`,
          ION_X, y, { bg: c.s2, size: 14 });
        mark(ctx, c, MARK_X, y, !breaksRule(liq), 12);
      } else {
        pill(ctx, c, '?', TEST_X, y, { bg: c.labelMuted, size: 14 });
        pill(ctx, c, 'untested', ION_X, y, { bg: c.labelMuted, size: 14 });
      }
    }
    if (this.busy()) this._drawStrip(ctx, c, shown);
  }

  _drawStrip(ctx, c, i) {
    const y = ROW0 + ROWH * i;
    const u = (this._sweep / SWEEP_S) * KABIR_SET.length - i;
    const k = 0.5 - 0.5 * Math.cos(Math.min(1, u * 2.6) * Math.PI);
    const liq = LQ[KABIR_SET[i]];
    const col = liq.group === 'base' ? c.mold : liq.group === 'acid' ? c.meat : c.labelMuted;
    const tip = y - 46 + 32 * k;
    rr(ctx, STRIP_X - 15, tip - 34, 30, 38, 5);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.82);
    ctx.fill();
    rr(ctx, STRIP_X - 11, tip - 30, 22, 20, 4);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(STRIP_X, tip + 8, 5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }

  _drawRunVerdict(ctx, c, t) {
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 420, 420, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, 'a strip will test every glass', 420, 460, { bg: c.labelMuted, size: 14 });
      return;
    }
    const n = KABIR_SET.filter((k) => breaksRule(LQ[k])).length;
    if (this.mode === 'on') {
      pill(ctx, c, `the rule calls ${n} of 6 wrong`, 420, 420, { bg: c.bad, size: 15 });
      pill(ctx, c, 'tongue and strip part company there', 420, 460, { bg: c.labelMuted, size: 14 });
    } else {
      pill(ctx, c, 'taste: only rough', 420, 420, { bg: c.warning, size: 15 });
      pill(ctx, c, `the test: ${n} of 6 say no`, 420, 460, { bg: c.accent, size: 14 });
    }
  }

  _drawNails(ctx, c, t) {
    const n = KABIR_SET.filter((k) => breaksRule(LQ[k])).length;
    if (this._pick) {
      const ok = breaksRule(LQ[this._pick]);
      const q = popAt(this.age, 0.1);
      pill(ctx, c, `Kabir picked ${LQ[this._pick].name}`, 340, 394, { bg: c.labelMuted, size: 14, ...(q || { scale: 0.8 }) });
      const q2 = popAt(this.age, 0.45);
      pill(ctx, c, ok ? `yes: ${n} of 6 do` : `no: ${n} of 6 do`, 340, 428, { bg: ok ? c.good : c.bad, size: 15, ...(q2 || { scale: 0.8 }) });
    }
    const rows = [['taste is a rough indicator', c.warning], ['sugar hides the H+', c.s4]];
    rows.forEach(([txt, bg], j) => {
      const q = popAt(this.age, 0.8 + j * 0.35);
      pill(ctx, c, txt, 420, 462 + j * 34, { bg, size: 15, ...(q || { scale: 0.8 }) });
    });
  }

  _drawDial(ctx, c, t) {
    const cx = 106, cy = 452, r = 32;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, r, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.1);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 4;
    ctx.stroke();
    const on = this.mode === 'on';
    const a = on ? Math.PI : 0;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
    ctx.strokeStyle = on ? c.bad : c.good;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
    pill(ctx, c, 'taste', cx - 58, cy, { bg: on ? c.warning : c.labelMuted, size: 14 });
    pill(ctx, c, 'test', cx + 58, cy, { bg: on ? c.labelMuted : c.good, size: 14 });
    pill(ctx, c, on ? 'Kabir decides' : 'the test decides', cx, 506, { bg: on ? c.bad : c.good, size: 14 });
  }
}
