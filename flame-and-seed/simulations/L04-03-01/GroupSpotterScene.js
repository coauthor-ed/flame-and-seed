/**
 * GroupSpotterScene - blk-l04-03-01-s02 (observe). Ajji's six bottles on the
 * bench: pick a molecule, run each of the three tests on it (a drop in water, a
 * drop of indicator, a polarity arrow) and the record fills in. Tap a letter on
 * the skeleton to spot the oxygen - the one thing the spirit has and the
 * kerosene lacks.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - skeletons with letters; the three tests drawn; molecules are not
 *              coloured in life.
 *   1 Pair   - the spirit and the kerosene: one O on one, none on the other.
 *   2 Acid   - vinegar's acid: two O's on the end carbon, and the indicator turns.
 *   3 Long   - the long-chain alcohol and acid: same end groups, longer tail,
 *              no longer mixing.
 *   4 Glycer - glycerol: three carbons, three of the spirit's group.
 *
 * Canvas: drops falling into a glass, a molecule token spreading or floating,
 * indicator changing colour. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  MOLS, MOL_IDS, TESTS, TEST_IDS, RESULT, Bench, drawWall, drawShelf, drawCard, drawBottle,
  drawSkeleton, drawGlass, drawVial, drawPolarityBadge, drawToken, tokenCol, resultLong, pill, popAt,
  rr, font, mix, darken, alpha,
} from './GroupKit.js';

const S_LENS = 0, S_PAIR = 1, S_ACID = 2, S_LONG = 3, S_GLY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PAIR, dwellMs: null }],
  [{ idx: S_ACID, dwellMs: null }],
  [{ idx: S_LONG, dwellMs: null }],
  [{ idx: S_GLY, dwellMs: null }],
];

const SPEC = { x: 12, y: 40, w: 392, h: 258 };
const CARDS = { x: 412, w: 256, h: 88, ys: [40, 136, 232] };
const REC = { x: 12, y: 328, w: 656, rowH: 21, top: 52 };
const COLX = [312, 464, 616];
const SKEL = { cx: SPEC.x + SPEC.w / 2, cy: 170, k: 1.05 };

export class GroupSpotterScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Six molecules on a bench with three tests: a drop in water, a drop of indicator and a polarity arrow. The spirit ' +
    'has one oxygen and mixes with water; the kerosene has none and floats. Vinegar\'s acid has two oxygens on its end ' +
    'carbon, mixes, and turns the indicator sour. The long-chain alcohol and the long-chain acid keep a polar spot, and ' +
    'the acid still turns the indicator faintly, but their long tails stop them mixing. Glycerol has three oxygens and ' +
    'mixes.';

  static CONTROLS = [
    { type: 'select', id: 'mol', label: 'Molecule:', options: MOL_IDS.map((k) => ({ value: k, label: MOLS[k].row })) },
    { type: 'select', id: 'test', label: 'Test:', options: TEST_IDS.map((k) => ({ value: k, label: TESTS[k].name })) },
    { type: 'button', id: 'run', label: 'Run the test' },
    { type: 'button', id: 'cut', label: 'Cut-away skeleton' },
    { type: 'button', id: 'full', label: 'With the hydrogens' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new Bench();
    this.mode = 'cut';
    this._spotted = 0;
    this._msgAt = -9;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x - 16, y + 7); g.lineTo(x - 4, y - 5); g.lineTo(x + 8, y + 7);
          g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = c.labelMuted; g.stroke();
          [[-16, 7, 0], [-4, -5, 1], [8, 7, 2]].forEach(([dx, dy, i]) => {
            g.beginPath(); g.arc(x + dx, y + dy, 9, 0, Math.PI * 2);
            g.fillStyle = i === 2 ? c.s6 : mix(c.waste, c.labelMuted, 0.15);
            g.fill();
          });
        },
        text: 'skeletons, letters on the heavy atoms',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 15, y + 9); g.lineTo(x - 10, y - 7); g.lineTo(x + 10, y - 7); g.lineTo(x + 15, y + 9);
          g.closePath();
          g.fillStyle = mix(c.bgSurface, c.water, 0.55); g.fill();
          g.beginPath(); g.arc(x + 2, y - 14, 4, 0, Math.PI * 2);
          g.fillStyle = c.accent; g.fill();
        },
        text: 'the three tests are drawn',
        sub: 'water, indicator, a polarity arrow',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 16, y - 9, 14, 18, 4); g.fillStyle = c.s4; g.fill();
          rr(g, x + 2, y - 9, 14, 18, 4); g.fillStyle = c.s7; g.fill();
        },
        text: 'molecules have no colour',
        sub: 'the colours here are for your eye only',
      },
    ];
  }

  enter(stage) {
    this._bench.setStage(stage);
    this._bench.run = null;
    this._bench.doneAt = -1;
    this._bench.msg = null;
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._bench.busy; }
  getControlValue(id) {
    if (id === 'mol') return this._bench.mol;
    if (id === 'test') return this._bench.test;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const b = this._bench;
    if (id === 'mol' && MOLS[value]) {
      if (b.avail.includes(value)) b.mol = value;
      // An off-bench bottle must not be swallowed in silence: the bar would keep
      // showing a molecule the canvas never moved to, and "Run the test" would
      // record against the row that is actually selected. Say so instead.
      else { b.msg = { text: 'not on the bench yet', ok: false }; this._msgAt = this.clock; }
    } else if (id === 'test' && TESTS[value]) b.test = value;
    else if (id === 'cut' || id === 'full') this.mode = id;
    else if (id === 'run') b.start(b.test);
    this.requestUiUpdate?.();
  }

  // -- Pointer: a row picks the molecule, a test card runs it, a letter gets spotted ------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const b = this._bench;
    if (!b.busy) {
      const card = CARDS.ys.findIndex((y) => p.x >= CARDS.x && p.x <= CARDS.x + CARDS.w && p.y > y - 8 && p.y < y + CARDS.h + 8);
      if (card >= 0) {
        b.test = TEST_IDS[card];
        b.start(b.test);
        this.requestUiUpdate?.();
        return;
      }
      const row = this._rowAt(p);
      if (row) { b.mol = row; this.requestUiUpdate?.(); return; }
    }
    const hit = this._oAt(p);
    if (hit >= 0) {
      const r = b.spot(b.mol, hit);
      this._msgAt = this.clock;
      if (r === 'new') {
        this._spotted += 1;
        if (this._spotted === 1) this.celebrate(SKEL.cx, SKEL.cy - 26, 30);
      }
      this.requestUiUpdate?.();
    }
  }

  _rowAt(p) {
    if (p.x < REC.x || p.x > REC.x + 340) return null;
    const r = Math.round((p.y - (REC.y + REC.top)) / REC.rowH);
    return r >= 0 && r < this._bench.avail.length ? this._bench.avail[r] : null;
  }

  /** Which oxygen letter is under the finger, or -1. */
  _oAt(p) {
    const g = this._geom;
    if (!g) return -1;
    for (const i of g.os) {
      const a = g.atoms[i];
      if (Math.hypot(a.x - p.x, a.y - p.y) < 22) return i;
    }
    return -1;
  }

  update(d) {
    if (this._bench.step(d) === 'done') {
      this._bench.doneAt = this.clock;
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._bench.busy; }

  // -- Drawing ------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const b = this._bench;
    if (this.stage === S_LENS) { this._drawLensBench(ctx, c, t); return; }
    this._drawSpecimen(ctx, c, t);
    this._drawTestCards(ctx, c, t);
    this._drawRecord(ctx, c);
    const asked = !!b.tested(b.mol, b.test);
    const state = asked ? `${MOLS[b.mol].row} \u00b7 ${TESTS[b.test].name}` : `${MOLS[b.mol].row} \u00b7 pick a test`;
    pill(ctx, c, state, 16, 24, {
      bg: asked ? c.labelMuted : c.accent, size: 15, align: 'left',
      scale: asked ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
    const n = b.testedCount();
    pill(ctx, c, n === b.total() ? `all ${b.total()} tested!` : `${n} of ${b.total()} tested`,
      664, 24, { bg: n === b.total() ? c.good : c.labelMuted, size: 14, align: 'right' });
  }

  /** Behind the open Lens card: the six bottles on the shelf, unlabelled, dimmed. */
  _drawLensBench(ctx, c, t) {
    drawShelf(ctx, c, 10, 670, 140);
    MOL_IDS.forEach((k, i) => {
      const bob = Math.sin(t * 1.6 + i) * 1.2;
      drawBottle(ctx, c, 52 + i * 100, 140 + bob, 46, 66, tokenCol(c, k));
    });
  }

  _drawSpecimen(ctx, c, t) {
    const b = this._bench;
    const m = MOLS[b.mol];
    drawCard(ctx, c, SPEC.x, SPEC.y, SPEC.w, SPEC.h);
    const x = SPEC.x + 16;
    const w1 = pill(ctx, c, m.name, x, SPEC.y + 22, { bg: c.accent, size: 15, align: 'left' }).w;
    pill(ctx, c, m.formula, x + w1 + 8, SPEC.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, `${b.oCount(b.mol)} O`, SPEC.x + SPEC.w - 16, SPEC.y + 22,
      { bg: b.oCount(b.mol) ? c.s6 : c.labelMuted, size: 14, align: 'right' });
    const last = TEST_IDS.filter((k) => b.tested(b.mol, k)).pop();
    if (last) {
      const fresh = last === b.test && b.doneAt >= 0 ? popAt(this.clock - b.doneAt, 0) : null;
      pill(ctx, c, resultLong(last, b.tested(b.mol, last)), SPEC.x + SPEC.w - 16, SPEC.y + 56,
        { bg: RESULT[b.tested(b.mol, last)].ok ? c.good : c.labelMuted, size: 14, align: 'right', ...(fresh || {}) });
    }
    const marked = b.markedFor(b.mol);
    const hint = !this._spotted && b.oCount(b.mol);
    this._geom = drawSkeleton(ctx, c, b.mol, {
      cx: SKEL.cx, cy: SKEL.cy, k: SKEL.k, t, hidH: this.mode === 'cut', fit: true,
      markO: marked.length ? marked : null, markAll: hint && !marked.length, pulse: hint && !marked.length,
      wob: b.busy ? 1.2 : 0,
    });
    // How much of a litre it really dissolves into.
    const sy = 240;
    rr(ctx, x, sy + 4, 150, 50, 9);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    rr(ctx, x, sy, 150, 50, 9);
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.16); ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 18, true);
    ctx.fillText(m.sol, x + 75, sy + 18);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText('in 1 L of water', x + 75, sy + 38);
    // The one thing the spirit has and the kerosene lacks: find the letter.
    // This pill and the message below share one slot, so only one may hold it:
    // the message answers what the learner just did and the hint does not, so
    // the message takes the slot and the hint returns when the message clears.
    const msgUp = b.msg && this.clock - this._msgAt < 3;
    if (hint && !msgUp) {
      pill(ctx, c, 'tap the O', 306, SPEC.y + SPEC.h - 26, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (msgUp) {
      const q = popAt(this.clock - this._msgAt, 0);
      pill(ctx, c, b.msg.text, 306, SPEC.y + SPEC.h - 26, { bg: b.msg.ok ? c.good : c.warning, size: 14, ...(q || {}) });
    }
  }

  _drawTestCards(ctx, c, t) {
    const b = this._bench;
    TEST_IDS.forEach((k, i) => {
      const y = CARDS.ys[i];
      const on = b.test === k;
      const res = b.tested(b.mol, k);
      const live = b.busy && b.run.test === k ? b.run.u : 0;
      drawCard(ctx, c, CARDS.x, y, CARDS.w, CARDS.h);
      if (on) {
        rr(ctx, CARDS.x + 3, y + 3, CARDS.w - 6, CARDS.h - 6, 9);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      pill(ctx, c, TESTS[k].name, CARDS.x + 14, y + 20, { bg: on ? c.accent : c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, res ? RESULT[res].word : '?', CARDS.x + 14, y + 62,
        { bg: res ? (RESULT[res].ok ? c.good : c.labelMuted) : c.labelMuted, size: 14, align: 'left' });
      this._rig(ctx, c, k, CARDS.x + CARDS.w - 48, y + CARDS.h / 2, res, live, t);
    });
  }

  /** The little instrument inside each test card, running while its test runs. */
  _rig(ctx, c, test, x, y, res, u, t) {
    const b = this._bench;
    const col = tokenCol(c, b.mol);
    if (test === 'water') {
      const tint = res === 'mixes' ? mix(c.bgSurface, col, 0.72) : null;
      drawGlass(ctx, c, x, y + 26, 46, 50, { level: 0.62, tint, t });
      const ySurf = y - 4;
      if (u > 0 && u < 0.55) drawToken(ctx, c, x, y - 28 + (ySurf - (y - 28)) * (u / 0.55), 13, col, 1);
      else if (u >= 0.55 && u < 1) drawToken(ctx, c, x, y + 10, 13 * (1 - (u - 0.55) / 0.45), col, 1 - (u - 0.55) / 0.45);
      else if (res === 'floats') drawToken(ctx, c, x, ySurf, 13, col, 1);
      return;
    }
    if (test === 'ind') {
      const sour = res === 'sour' ? 1 : res === 'faint' ? 0.5 : 0;
      const now = u > 0.55 ? Math.min(1, ((u - 0.55) / 0.45) * Math.max(sour, 0.001)) : sour;
      drawVial(ctx, c, x, y + 26, 34, 46, { sour: now, t });
      if (u > 0 && u < 0.4) drawToken(ctx, c, x, y - 26 + (y - 8 - (y - 26)) * (u / 0.4), 6, c.s5, 1);
      return;
    }
    // polarity
    if (!res && u === 0) {
      // not tested yet: the instrument, with nothing said about it
      drawToken(ctx, c, x - 12, y + 10, 9, mix(c.labelMuted, c.glass, 0.5), 0.6);
      drawToken(ctx, c, x + 12, y + 6, 12, mix(c.waste, c.labelMuted, 0.2), 0.6);
      return;
    }
    if (res === 'polar' || u > 0) {
      drawPolarityBadge(ctx, c, x, y, 0.62);
    } else {
      for (const [dx, dy] of [[-12, -4], [12, 8]]) drawToken(ctx, c, x + dx, y + dy, 10, mix(c.waste, c.labelMuted, 0.15), 1);
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 16); ctx.lineTo(x + 20, y + 20);
      ctx.moveTo(x + 20, y - 16); ctx.lineTo(x - 20, y + 20);
      ctx.strokeStyle = c.bad; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  _drawRecord(ctx, c) {
    const b = this._bench;
    const rows = b.avail;
    const h = REC.top + rows.length * REC.rowH + 8;
    rr(ctx, REC.x, REC.y + 4, REC.w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    rr(ctx, REC.x, REC.y, REC.w, h, 11);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
    pill(ctx, c, 'your record', REC.x + 14, REC.y + 2, { bg: c.accent, size: 14, align: 'left' });
    TEST_IDS.forEach((k, i) => pill(ctx, c, TESTS[k].name, COLX[i], REC.y + 26, { bg: c.labelMuted, size: 14 }));
    rows.forEach((m, r) => {
      const ry = REC.y + REC.top + r * REC.rowH;
      const sel = m === b.mol;
      if (sel) {
        rr(ctx, REC.x + 6, ry - 9, REC.w - 12, REC.rowH - 2, 8);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.2); ctx.fill();
      }
      const bx = REC.x + 20;
      drawBottle(ctx, c, bx, ry + 11, 17, 27, tokenCol(c, m));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = sel ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.fillText(MOLS[m].row, bx + 16, ry + 1);
      TEST_IDS.forEach((k, i) => {
        const res = b.tested(m, k);
        const x = COLX[i];
        if (!res) {
          ctx.beginPath(); ctx.arc(x - 36, ry, 4, 0, Math.PI * 2);
          ctx.strokeStyle = alpha(c.labelMuted, 0.6); ctx.lineWidth = 2; ctx.stroke();
          return;
        }
        const col = RESULT[res].ok ? c.good : c.labelMuted;
        ctx.beginPath(); ctx.arc(x - 36, ry + 1, 6, 0, Math.PI * 2);
        ctx.fillStyle = darken(col, 0.3); ctx.fill();
        ctx.beginPath(); ctx.arc(x - 36, ry, 6, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 14);
        ctx.textAlign = 'center';
        ctx.fillText(RESULT[res].word, x + 8, ry + 1);
        ctx.textAlign = 'left';
      });
    });
  }
}
