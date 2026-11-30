/**
 * SpineBuilderScene-base-backbone - blk-l04-07-01-s05 (what-if). Kabir's other
 * chain: the bases joined edge to edge instead of phosphate to sugar, with the
 * phosphates pushed back into the spine. The dial is the join itself.
 *
 * Beats (splitSteps() counts 3, STEP ids setup / run / nails):
 *   0 setup - the real chain, bases hanging off the spine like teeth, with
 *             Kabir's question and no dial at all: the learner must commit to
 *             a prediction first.
 *   1 run   - the dial. OFF is the real chain: bases proud, a free phosphate
 *             end, a free hydroxyl end, letters printed under it. ON is
 *             Kabir's world: the bases drop edge to edge into one stiff flat
 *             ribbon, the groups that should face outward are pinched under
 *             the joins, there is no free edge, both ends are the same, and
 *             the printer has nothing to put out.
 *   2 nails - the ribbon stays; two takeaway chips pop and a cross goes on the
 *             rule.
 *
 * Canvas: the bases falling into the band edge to edge, and the confetti at
 * the moment the world turns out to be unreadable, are the motion. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, popAt, mix, darken, font, leader, rr, W } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  BASES, baseCol, drawChain, drawPhosphate, drawReadArrow, drawStrip, freePhosX, groupCol,
  slotXp, phosXp,
} from './SpineKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** Kabir's chain: eight nucleotides, drawn big and centred, as in the explain. */
const X0 = 150;
const PITCH = 56;
const N = 8;
const Y = 250;
const FORM_S = 1.3;
const POP_S = 1.1;
const STRIP = { x: 100, y: 350, w: 480, h: 66 };
const ORDER = ['A', 'G', 'C', 'U', 'G', 'A', 'U', 'C'];

/* -- Kabir's ribbon, laid out on its own pitch -------------------------------
 * The real chain (mode OFF) sits on an even PITCH, because a sugar-phosphate
 * backbone is the same length at every slot. Kabir's chain is joined base to
 * base instead, and a base is not the same length as its neighbour: a big ring
 * (A, G) is two rings fused and a small one (C, U) is a single ring, so a big
 * one takes more room and the pitch comes out ragged. That raggedness IS the
 * point of the what-if, so the band is laid out on the ragged pitch rather than
 * on a fixed one, and the printer strip under it is given the same positions.
 */
const RIB_JOIN = 8;                       // the wall the join draws across
const halfW = (L) => (BASES[L].big ? 23 : 16);
const ribPhosX = (i) => RIB_XS[i] - halfW(ORDER[i]) - RIB_JOIN / 2;

/** x of each base on the ribbon. A purine is a longer step than a pyrimidine,
 *  so successive letters no longer sit at any even spacing. */
const RIB_XS = (() => {
  const span = ORDER.reduce((a, L) => a + halfW(L) * 2, 0) + RIB_JOIN * (N - 1);
  const out = [];
  let x = (W - span) / 2;
  for (let i = 0; i < N; i++) {
    x += halfW(ORDER[i]);
    out.push(x);
    x += halfW(ORDER[i]) + RIB_JOIN;
  }
  return out;
})();
/** x of the join wall between base i-1 and base i. */
const ribJoinX = (i) => RIB_XS[i] - halfW(ORDER[i]) - RIB_JOIN / 2;

export class SpineBuilderSceneBaseBackbone extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only the ribbon forming moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // this slide has no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A what-if with a dial. Off is the real chain: a sugar and phosphate spine with the eight bases hanging ' +
    'off it like teeth, evenly spaced, a free phosphate at one end, a free hydroxyl at the other, and the ' +
    'letters printed underneath. On, Kabir joins the bases edge to edge instead: they drop into one stiff ' +
    'flat ribbon with nothing standing out of it. The bases are no longer an even row, because a big base ' +
    'takes more room than a small one, so the letters sit at no constant spacing and there is no regular ' +
    'frame to read them in. The groups on the bases that should face outward are blocked by the joins, ' +
    'there is no free edge to read, both ends look the same so there is no way to know where a message ' +
    'starts, and the printer has nothing to put out.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Base-to-base join: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Base-to-base join: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'join', label: 'Join them again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._form = 1;          // 0 = bases still up on the comb, 1 = a flat ribbon
    this._forming = false;
    this._verdictAt = -1;
    this._burstAt = -1;      // seconds until the confetti for the ON world
    this._cheered = false;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    if (stage === S_SETUP) {
      this.mode = 'off';
      this._dialled = false;
      this._form = 1;
      this._forming = false;
    }
    if (stage === S_NAILS && this.mode === 'on' && this._form >= 1) this._verdictAt = 0;
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled(id) { return id === 'join' && this._forming; }

  onControlChange(id) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._form = 0;
      this._forming = true;
      this._verdictAt = -1;
      if (id === 'on' && !this._cheered) {
        this._cheered = true;
        this._burstAt = 0;
      }
    } else if (id === 'join') {
      this._form = 0;
      this._forming = true;
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    if (this._forming) {
      this._form = Math.min(1, this._form + d / FORM_S);
      if (this._form >= 1) this._forming = false;
    }
    if (this._burstAt >= 0 && this._burstAt < FORM_S) {
      this._burstAt += d;
      if (this._burstAt >= FORM_S - 0.25) {
        this._burstAt = -1;
        if (this.mode === 'on') this.celebrate(340, Y - 20, 26);
      }
    }
    if (this._verdictAt >= 0 && this._verdictAt < POP_S) this._verdictAt += d;
  }

  busy() { return this._forming; }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 498);
    if (this.mode === 'on') this._ribbon(ctx, c);
    else this._comb(ctx, c);
    // the strip sits under whichever world is on screen: the even comb, or the
    // ragged ribbon
    drawStrip(ctx, c, this.mode === 'on'
      ? { seq: ORDER, xs: RIB_XS, y: 372, card: STRIP, blank: true }
      : { seq: ORDER, x0: X0, pitch: PITCH, y: 372, card: STRIP });
    this._chips(ctx, c, t);
    if (this.stage === S_SETUP) this._kabir(ctx, c, t);
  }

  /** The real world: the comb, with a free end at each side of the spine. */
  _comb(ctx, c) {
    drawChain(ctx, c, {
      seq: ORDER, x0: X0, pitch: PITCH, y: Y, freePhos: true, freeHy: true,
    });
    drawReadArrow(ctx, c, 152, freePhosX(X0, PITCH) - 14, slotXp(X0, PITCH, N - 1) + 22, { col: c.accent });
  }

  /**
   * Kabir's world: the bases drop edge to edge onto one flat band. Each base
   * falls in its own time, so the comb closes up into a ribbon rather than
   * everything moving at once. They land on the RIB_XS pitch, not the even one,
   * because a base is not the same size as its neighbour.
   */
  _ribbon(ctx, c) {
    const f = this._form;
    const bh = 62;
    // the band grows behind the bases as they arrive
    const bx = RIB_XS[0] - halfW(ORDER[0]) - 27;
    const bw = (RIB_XS[N - 1] + halfW(ORDER[N - 1]) + 27) - bx;
    ctx.save();
    ctx.globalAlpha *= Math.max(0, Math.min(1, f * 1.6 - 0.2));
    rr(ctx, bx, Y - bh / 2 + 5, bw, bh, 10);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    rr(ctx, bx, Y - bh / 2, bw, bh, 10);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.2);
    ctx.fill();
    ctx.restore();

    for (let i = 0; i < N; i++) {
      const u = easeOut(clamp((f * (N + 0.7) - i) / 1, 0, 1));
      const L = ORDER[i];
      const top = Y - 54;
      const by = top + (Y - top) * u;
      // the phosphate is pushed back into the spine, behind the band
      drawPhosphate(ctx, c, ribPhosX(i), Y + 20, {
        alpha: 0.5 * Math.max(0.25, f), col: mix(c.waste, c.bgSurface, 0.35),
      });
      if (u < 0.02) continue;
      // the base itself, on the way down, then flat and pinched
      ctx.save();
      ctx.globalAlpha *= Math.min(1, u * 2.2);
      drawBaseFlat(ctx, c, L, RIB_XS[i], by, u);
      ctx.restore();
    }
    // the joins: solid walls between the bases, across the whole band. They are
    // drawn last, so a wall stands in front of the groups it has pinched.
    if (f > 0.5) {
      ctx.save();
      ctx.globalAlpha *= Math.min(1, (f - 0.5) * 3);
      ctx.strokeStyle = mix(c.bgDeep, c.labelMuted, 0.5);
      ctx.lineWidth = RIB_JOIN;
      ctx.beginPath();
      for (let i = 1; i < N; i++) {
        const sx = ribJoinX(i);
        ctx.moveTo(sx, Y - bh / 2 + 4);
        ctx.lineTo(sx, Y + bh / 2 - 4);
      }
      ctx.stroke();
      ctx.restore();
    }
    // no direction: the same mark at both ends
    if (f >= 1) {
      ctx.save();
      ctx.globalAlpha *= Math.min(1, (f - 1) * 4 + 1);
      for (const ex of [bx - 16, bx + bw + 16]) {
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - 9, Y - 7); ctx.lineTo(ex + 9, Y + 7);
        ctx.moveTo(ex + 9, Y - 7); ctx.lineTo(ex - 9, Y + 7);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _chips(ctx, c, t) {
    const st = this.stage;
    const pulse = 1 + 0.05 * Math.sin(t * 5);

    if (this.mode === 'off') {
      if (st === S_SETUP) {
        pill(ctx, c, 'predict: can it be read?', 340, 120, { bg: c.warning, size: 16, scale: pulse });
        return;
      }
      pill(ctx, c, 'the real chain', 24, 34, { bg: c.good, size: 15, align: 'left' });
      const fy = phosXp(X0, PITCH, 0);
      const hy = slotXp(X0, PITCH, N - 1) + 26;
      tagAt(ctx, c, 'free phosphate', 190, 120, fy, Y, c.accent, -1);
      tagAt(ctx, c, 'free hydroxyl', 520, 120, hy, Y + 10, c.accent, 1);
      pill(ctx, c, 'bases as teeth', 340, 306, { bg: c.s1, size: 15 });
      if (st === S_RUN && !this._dialled) pill(ctx, c, 'turn the dial', 340, 442, { bg: c.accent, size: 15, scale: pulse });
      return;
    }

    // Kabir's world
    pill(ctx, c, "Kabir's rule", 24, 34, { bg: c.bad, size: 15, align: 'left' });
    if (this._form < 1) {
      pill(ctx, c, 'joining base to base', 340, 120, { bg: c.accent, size: 15, scale: pulse });
      return;
    }
    tagAt(ctx, c, 'outward groups blocked', 196, 120, ribJoinX(3) - 4, Y - 20, c.accent, -1);
    tagAt(ctx, c, 'no free edge, no start', 520, 120, RIB_XS[N - 1] + 30, Y, c.accent, 1);
    const q = popAt(this._verdictAt < 0 ? this.age : this._verdictAt, 0);
    pill(ctx, c, 'nothing to read', 340, 300, { bg: c.bad, size: 16, ...(q || {}) });
    if (st === S_RUN && !this._dialled) pill(ctx, c, 'turn the dial back', 340, 446, { bg: c.accent, size: 15, scale: pulse });
    if (st === S_NAILS) {
      const a = popAt(this.age, 0.3);
      if (a) pill(ctx, c, 'a spine for the teeth', 232, 446, { bg: c.good, size: 15, ...a });
      const b = popAt(this.age, 0.9);
      if (b) pill(ctx, c, 'uniform, so the order reads', 508, 446, { bg: c.s1, size: 15, ...b });
    }
  }

  _kabir(ctx, c, t) {
    drawKabir(ctx, c, 596, 108, 0.42, 'think', t);
    pill(ctx, c, 'base to base?', 596, 134, { bg: c.warning, size: 14 });
  }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOut = (u) => 1 - (1 - u) * (1 - u);

/** The base as it falls: upright on the comb, flat and pinched on the band.
 *  The groups stay on the edge that faces the reader, at full size, so the
 *  join walls have something to stand in front of. */
function drawBaseFlat(ctx, c, L, x, y, u) {
  const col = mix(baseCol(c, L), c.bgSurface, 0.42 * u);
  const w = (BASES[L].big ? 42 : 30) * (0.72 + 0.28 * u);
  const h = 32 - 8 * u;
  const flat = y;
  rr(ctx, x - w / 2, flat - h / 2 + 4, w, h, 9);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  rr(ctx, x - w / 2, flat - h / 2, w, h, 9);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - 9, flat - 9, 18, 18, 5);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText(L, x, flat + 1);
  // the groups: on the reader's edge, at full size, never scaled away. Their
  // offsets are spread to the base's own width, so the outermost knob sits on
  // the edge the join wall runs along and the wall is drawn across it.
  const spec = BASES[L];
  const gy = flat - h / 2 - 6 * (1 - u);
  const spread = (w / 2 + 1) / Math.max(...spec.groups.map(Math.abs));
  for (const g0 of spec.groups) {
    const gx = g0 * spread;
    ctx.strokeStyle = darken(col, 0.35);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + gx, flat - h / 2 + 2);
    ctx.lineTo(x + gx, gy + 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + gx, gy + 3, 5, 0, Math.PI * 2);
    ctx.fillStyle = u > 0.6 ? mix(c.waste, c.bgSurface, 0.2) : groupCol(c);
    ctx.fill();
  }
}

function tagAt(ctx, c, text, x, y, tx, ty, col, dir) {
  const p = pill(ctx, c, text, x, y, { bg: col, size: 14 });
  leader(ctx, dir > 0 ? p.x0 + p.w + 4 : p.x0 - 4, y, tx, ty, col, 0.9);
}
