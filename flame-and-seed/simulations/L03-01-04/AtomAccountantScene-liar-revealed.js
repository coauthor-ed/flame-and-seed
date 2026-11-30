/**
 * AtomAccountantScene-liar-revealed - blk-l03-01-04-s03 (explain). The ten
 * equations are opened up one at a time, and the lies fall into two kinds: ones
 * whose atoms do not match, and ones where the pans level and the reaction
 * still does not happen.
 *
 * Beats (splitSteps counts 5):
 *   0 Two kinds - the two signposts, each with the equation the slide quotes.
 *   1 Kind 1    - Fe + O2 gives Fe2O3 on the pans: the counts miss. The learner
 *                 turns it into iron burning in dry oxygen, 4 Fe + 3 O2 gives
 *                 2 Fe2O3, and the pans level.
 *   2 Kind 2    - C + O2 gives CO2 is true. The other one, C + O2 gives CO + O,
 *                 levels too, and puts a lone O on the pan that no fire makes.
 *   3 Kind 2    - H2 + O2 gives H2O2 balances and is a different reaction; the
 *                 one you wanted is 2 H2 + O2 gives 2 H2O.
 *   4 Nails     - balanced is necessary, real molecules are necessary, and
 *                 whether it runs at all is the next question.
 *
 * Canvas: the pans swap one equation for the other, and the tally re-counts.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  alpha, mix, darken, font, rr, pill, popAt, leader, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  EXAMPLES, GROUPS, STAGE_GROUP, LAYOUT, tallyOf, gapsOf, drawPans, drawTally,
  drawEquationCard, drawMark,
} from './AtomKit.js';

const S_KINDS = 0, S_KIND1 = 1, S_KIND2 = 2, S_KIND3 = 3, S_NAILS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_KINDS, dwellMs: null }],
  [{ idx: S_KIND1, dwellMs: null }],
  [{ idx: S_KIND2, dwellMs: null }],
  [{ idx: S_KIND3, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

export class AtomAccountantSceneLiarRevealed extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The lies come in two kinds. The first is an equation whose atoms do not ' +
    'match: iron plus oxygen giving iron oxide claims one iron and two oxygens ' +
    'for two irons and three oxygens, so the pans do not level; balanced, it is ' +
    'four iron plus three oxygen giving two iron oxide, and that ' +
    'does. The second kind is worse, because the pans do level. Carbon plus ' +
    'oxygen giving carbon ' +
    'monoxide plus a lone oxygen counts right, but no fire gives out a lone ' +
    'oxygen. Hydrogen plus oxygen giving hydrogen peroxide also counts right, and ' +
    'is a different reaction from the water you wanted. A balanced equation is ' +
    'necessary, and it is not enough.';

  static CONTROLS = [
    { type: 'select', id: 'ex', label: 'Example:', options: [
      { value: 'iron', label: GROUPS.iron.name },
      { value: 'carbon', label: GROUPS.carbon.name },
      { value: 'peroxide', label: GROUPS.peroxide.name },
    ] },
    { type: 'button', id: 'swap', label: 'Now the other one' },
  ];

  constructor(container, config) {
    super(container, config);
    this._group = 'iron';
    this._side = 'a';
    this._hot = null;
  }

  enter(stage) {
    this._group = STAGE_GROUP[stage] ?? 'iron';
    this._side = 'a';
    this._hot = null;
    this.mode = undefined;
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_KINDS) return true;
    if (id === 'swap' && this.stage === S_NAILS) return true;
    return false;
  }

  getControlValue(id) { return id === 'ex' ? this._group : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'ex' && GROUPS[value]) { this._group = value; this._side = 'a'; this.mode = undefined; }
    else if (id === 'swap') { this._side = this._side === 'a' ? 'b' : 'a'; this.mode = this._side === 'b' ? 'swap' : undefined; }
    this.requestUiUpdate?.();
  }

  // -- Pointer: tap an element row to light its atoms ---------------------------

  pointerUp(p) {
    if (this.stage === S_KINDS) return;
    const T = LAYOUT.tally;
    if (p.x < T.x + 140 || p.y < T.y + 8 || p.y > T.y + T.h - 8) return;
    const bw = (T.w - 150) / Math.max(1, this._rows.length);
    for (let i = 0; i < this._rows.length; i++) {
      if (p.x < T.x + 140 + i * bw || p.x > T.x + 140 + (i + 1) * bw) continue;
      this._hot = this._hot === this._rows[i].el ? null : this._rows[i].el;
      return;
    }
  }

  // -- Frame -------------------------------------------------------------------

  update() { /* every change is the learner's */ }

  busy() { return false; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 6, 674, 496);
    if (this.stage === S_KINDS) { this._drawKinds(ctx, c, t); return; }
    this._drawBench(ctx, c, t);
  }

  /** Beat 0: the two signposts, each with the equation it is about. */
  _drawKinds(ctx, c, t) {
    const cards = [
      { x: 40, col: c.bad, tag: 'kind 1', quote: GROUPS.iron.quote, line: 'the pans do not level', l: 1, r: 2, ok: false },
      { x: 360, col: c.warning, tag: 'kind 2', quote: GROUPS.carbon.quote, line: 'the pans level anyway', l: 2, r: 2, ok: true },
    ];
    pill(ctx, c, 'the lies come in two kinds', 340, 54, { bg: c.s5, size: 16 });
    cards.forEach((k, i) => {
      const p = popAt(this.age, 0.25 + i * 0.25);
      if (!p) return;
      const w = 280, h = 196, y = 96;
      drawCard(ctx, c, k.x, y, w, h, p.alpha);
      pill(ctx, c, k.tag, k.x + w / 2, y + 28, { bg: k.col, size: 16, ...p });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 20, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(k.quote, k.x + w / 2, y + 74);
      // Two little trays of iron atoms: one short, or two that agree.
      for (let j = 0; j < 2; j++) {
        const n = j ? k.r : k.l;
        const cx = k.x + w / 2 - 62 + j * 124;
        for (let m = 0; m < n; m++) {
          const ax = cx - (n - 1) * 13 + m * 26;
          ctx.beginPath();
          ctx.arc(ax, y + 124, 12, 0, Math.PI * 2);
          ctx.fillStyle = darken(c.s8, 0.35);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(ax, y + 121, 12, 0, Math.PI * 2);
          ctx.fillStyle = c.s8;
          ctx.fill();
        }
      }
      drawMark(ctx, c, k.x + w / 2, y + 122, 13, k.ok, k.ok ? c.good : c.bad);
      pill(ctx, c, k.line, k.x + w / 2, y + 172, { bg: k.col, size: 15, ...p });
    });
    pill(ctx, c, 'some I wrote wrong on purpose', 340, 328, { bg: c.labelMuted, size: 14 });
    // Kabir, looking at the board.
    drawKabir(ctx, c, 340, 498, 1.15, 'think', t);
  }

  _drawBench(ctx, c, t) {
    const g = GROUPS[this._group];
    const ex = EXAMPLES[g[this._side]];
    const rows = tallyOf(ex.eq);
    const gaps = gapsOf(rows);
    const level = gaps.length === 0;
    this._rows = rows;

    drawEquationCard(ctx, c, ex.eq, LAYOUT.eqCard, { name: g.name });
    drawPans(ctx, c, ex.eq, LAYOUT.pans, t, {
      level, chipY: LAYOUT.pans.chipY, hot: this._hot ? new Set([this._hot]) : null,
      panNames: ['what you start with', 'what you get'],
    });
    drawTally(ctx, c, rows, LAYOUT.tally.x, LAYOUT.tally.y, LAYOUT.tally.w, t, {
      hot: this._hot, h: LAYOUT.tally.h,
    });

    // Which of the two kinds this beat is on.
    const kind1 = this._group === 'iron';
    pill(ctx, c, kind1 ? 'kind 1' : 'kind 2', 40, LAYOUT.pans.y + 14, {
      bg: kind1 ? c.bad : c.warning, size: 15, align: 'left',
    });
    this._drawLine(ctx, c, t, level, gaps);
  }

  /** The sentence-matching chips under the bench, and the swap prompt. */
  _drawLine(ctx, c, t, level, gaps) {
    const a = LAYOUT.verdictY, b = LAYOUT.hintY;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    const bSide = this._side === 'b';
    let main, col;
    if (this.stage === S_KIND1) {
      main = bSide ? 'iron burning in dry oxygen: 4 Fe, 3 O2, 2 Fe2O3' : 'Fe and O2 do not match';
      col = bSide ? c.good : c.bad;
    } else if (this.stage === S_KIND2) {
      main = bSide ? 'a lone O is not a thing' : 'this one is true';
      col = bSide ? c.warning : c.good;
    } else if (this.stage === S_KIND3) {
      main = bSide ? 'water is the one you wanted' : 'balanced, but a different reaction';
      col = bSide ? c.good : c.warning;
    } else {
      main = 'balanced, and it still may not run';
      col = c.s5;
    }
    const r = pill(ctx, c, main, 340, a, { bg: col, size: 15 });
    if (!bSide && this.stage !== S_NAILS) {
      leader(ctx, 340, a - 20, 340, LAYOUT.tally.y + LAYOUT.tally.h + 6, alpha(c.labelMuted, 0.5));
    }
    if (this.stage === S_NAILS) { this._drawNails(ctx, c, t); return; }
    const q = popAt(this.age, 0.3);
    if (bSide) {
      if (q) pill(ctx, c, this._group === 'iron' ? 'put the lie back' : 'put it back', 340, b, { bg: c.accent, size: 15, ...q });
    } else if (q) {
      pill(ctx, c, this._group === 'iron' ? 'turn it into the real one' : 'now the other one', 340, b, { bg: c.accent, size: 15, ...q });
    }
  }

  _drawNails(ctx, c, t) {
    const y = LAYOUT.hintY + 4;
    const MR = 12;
    const items = [
      { txt: 'balanced', ok: true, col: c.s3, at: 0.4 },
      { txt: 'real molecules', ok: true, col: c.s3, at: 0.7 },
      { txt: 'will it run? not yet', ok: null, col: c.s5, at: 1.0 },
    ];
    ctx.font = font(c, 800, 15);
    const ws = items.map((it) => MR * 2 + 14 + Math.max(ctx.measureText(it.txt).width, it.txt.length * 15 * 0.55) + 20);
    const gap = 14;
    let x = 340 - (ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1)) / 2;
    items.forEach((it, i) => {
      const p = popAt(this.age, it.at);
      if (p) {
        ctx.save();
        ctx.globalAlpha *= p.alpha;
        rr(ctx, x, y - 21, ws[i], 42, 10);
        ctx.fillStyle = mix(c.bgSurface, it.col, 0.26);
        ctx.fill();
        ctx.restore();
        drawMark(ctx, c, x + MR + 6, y, MR, it.ok, it.col);
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, 15);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.txt, x + MR * 2 + 16, y);
      }
      x += ws[i] + gap;
    });
  }
}
