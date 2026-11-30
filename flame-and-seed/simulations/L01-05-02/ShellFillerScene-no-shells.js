/**
 * ShellFillerScene-no-shells - blk-l01-05-02-s05 (what-if). Kabir's one-shell
 * world: no shell takes a limit, so every electron sits on the outside, the
 * outer count of each element is just its proton number, and the chart on the
 * wall stops being a chart.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the real chart on the wall, Kabir's rule beside it, and the
 *             question to answer before the dial is allowed to move.
 *   1 run   - the dial. Off: the columns as they are. On: lithium has three
 *             outer electrons, sodium eleven, potassium nineteen, and the
 *             tiles slide out of their columns into one long row.
 *   2 nails - the result stays, the dial stays live, and the learner's
 *             prediction is marked against it.
 *
 * Canvas: electrons on one growing ring and twenty tiles sliding into a row are
 * motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, drawCard, drawShelf, darken, rr, font, outBack,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  ELEMENTS, GROUPS, elCol, inkOn, nameOf, outerOf, oneShellR, rrect, drawModel,
} from './ShellFillerKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** Slide s = 0.7 s for the tiles to find their places, with a small stagger. */
const SLIDE_S = 0.7, STAGGER = 0.016;

const CARD = { x: 40, y: 178, w: 600, h: 252 };
const COLS = { x: 140, y: 204, s: 44, gap: 6 };
const ROW = { x: 60, y: 282, w: 24, h: 44, pitch: 28 };
const CAST = [{ z: 3, x: 150 }, { z: 11, x: 340 }, { z: 19, x: 530 }];
/**
 * The atoms stand on the shelf (top edge y = 152) with the name chip above
 * them, so the widest ring, potassium's 44, has the whole band between the
 * chip and the shelf to itself. The chip sits above the ring deliberately: put
 * back under it, the ring cut through it and the shelf, drawn later, hid it.
 */
const ATOM_CY = 90;
const NAME_Y = 18;
const SHELF_Y = 152;
const LANE_A = 448, LANE_B = 492;

export class ShellFillerSceneNoShells extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s one-shell world. With no shell limit, every electron of an atom sits on the outside, so lithium has ' +
    'three outer electrons, sodium eleven and potassium nineteen. The counts 1 to 20 never repeat, so the tiles ' +
    'slide out of their columns and the chart collapses into one long row with no families. With the dial off, ' +
    'the real table stands: lithium, sodium and potassium share a column because each has one outer electron.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'No shell limit: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'No shell limit: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._pred = null;
    this._t = 0;
    this._k = 0;
    this._k0 = 0;
    this._kTo = 0;
    this._moving = false;
    this._keep = 0;
    this._resAge = -1;
    this._cele = false;
  }

  enter(stage) {
    // The nails beat keeps whatever the dial was left at, so the result the
    // learner just watched is still on the wall; a fresh mount there starts in
    // the real world, with the dial free to move.
    if (stage !== S_NAILS) this.mode = 'off';
    // Nobody has turned the dial yet unless they did it on an earlier beat, so
    // the run beat keeps asking until they do.
    this._dialled = stage === S_NAILS ? this._dialled : false;
    this._t = 0;
    this._k = stage === S_NAILS && this.mode === 'on' ? 1 : 0;
    this._k0 = this._k;
    this._kTo = this._k;
    this._moving = false;
    this._keep = 0;
    this._resAge = -1;
    this._cele = false;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._moving; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id !== 'off' && id !== 'on') return;
    if (this.mode !== id) {
      this.mode = id;
      this._t = 0;
      this._k0 = this._k;
      this._kTo = id === 'on' ? 1 : 0;
      this._moving = true;
      this._resAge = -1;
      this._keep = 1.2;
    }
    this._dialled = true;
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP && !this._pred) {
      if (Math.abs(p.x - 240) < 80 && Math.abs(p.y - LANE_B) < 22) this._pred = 'yes';
      else if (Math.abs(p.x - 430) < 80 && Math.abs(p.y - LANE_B) < 22) this._pred = 'no';
      if (this._pred) { this._keep = 0.8; this.requestUiUpdate?.(); }
    }
  }

  update(d) {
    if (this._moving) {
      this._t += d;
      if (this._t > SLIDE_S + STAGGER * ELEMENTS.length) {
        this._moving = false;
        this._t = SLIDE_S + STAGGER * ELEMENTS.length;
        this._k = this._kTo;
        this._resAge = 0;
        if (this.mode === 'on' && !this._cele) {
          this._cele = true;
          this.celebrate(340, 300, 30);
        }
      }
    }
    if (this._resAge >= 0) this._resAge = Math.min(3, this._resAge + d);
    this._keep = Math.max(0, this._keep - d);
  }

  busy() { return this._moving || this._keep > 0; }

  draw(ctx, c, t) {
    const on = this.mode === 'on';
    drawWall(ctx, c);
    this._drawCast(ctx, c, t, on);
    drawShelf(ctx, c, 6, 498, SHELF_Y);
    drawKabir(ctx, c, 62, 502, 0.85, this.stage === S_SETUP ? 'think' : on ? 'proud' : 'oops', t);
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    this._drawTiles(ctx, c);
    this._drawLanes(ctx, c, t);
  }

  /** Lithium, sodium, potassium: in shell rings, or on one ring that keeps growing. */
  _drawCast(ctx, c, t, on) {
    CAST.forEach((k, i) => {
      const z = k.z;
      if (on) {
        const r = oneShellR(z);
        ctx.beginPath();
        ctx.arc(k.x, ATOM_CY, r, 0, Math.PI * 2);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.stroke();
        for (let j = 0; j < z; j++) {
          const a = -Math.PI / 2 + (j / z) * Math.PI * 2;
          dot(ctx, c, k.x + Math.cos(a) * r, ATOM_CY + Math.sin(a) * r, 4.5);
        }
      } else {
        drawModel(ctx, c, k.x, ATOM_CY, z, z, { r0: 14, dr: 11, er: 4, nr: 13, outerHi: true });
      }
      const count = this.stage === S_SETUP ? '?' : (on ? String(z) : String(outerOf(z)));
      pill(ctx, c, `${nameOf(z)} \u00b7 ${count}`, k.x, NAME_Y, { bg: on ? c.warning : elCol(c, z), size: 14 });
    });
  }

  /** Every element as one tile, sliding between its column and its place in the row. */
  _drawTiles(ctx, c) {
    const on = this.mode === 'on';
    for (const a of ELEMENTS) {
      const i = a.z - 1;
      const u = this._moving ? Math.max(0, Math.min(1, (this._t - i * STAGGER) / SLIDE_S)) : 1;
      const k = this._moving ? this._k0 + (this._kTo - this._k0) * outBack(u) : this._k;
      const colx = COLS.x + GROUPS.indexOf(a.group) * (COLS.s + COLS.gap) + COLS.s / 2;
      const coly = COLS.y + (a.period - 1) * (COLS.s + COLS.gap) + COLS.s / 2;
      const rowx = ROW.x + i * ROW.pitch + ROW.w / 2;
      const rowy = ROW.y + ROW.h / 2;
      const x = colx + (rowx - colx) * k;
      const y = coly + (rowy - coly) * k;
      // A tile in flight rides a touch smaller, so it never sits inside its own
      // resting box.
      const squeeze = Math.max(0, Math.min(1, k));
      const shrink = 1 - 0.18 * Math.sin(Math.PI * squeeze);
      const w = (COLS.s + (ROW.w - COLS.s) * k) * shrink;
      const h = (COLS.s + (ROW.h - COLS.s) * k) * shrink;
      const col = elCol(c, a.z);
      rrect(ctx, x - w / 2, y - h / 2 + 3, w, h, 7);
      ctx.fillStyle = darken(col, 0.32);
      ctx.fill();
      rr(ctx, x - w / 2, y - h / 2, w, h, 7);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = inkOn(c, col);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(c, 800, 14, true);
      ctx.fillText(a.sym, x, y - h * 0.2);
      ctx.font = font(c, 800, 15, true);
      ctx.fillText(on ? String(a.z) : String(outerOf(a.z)), x, y + h * 0.26);
    }
  }

  _drawLanes(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'one shell for everything: still columns?', 400, LANE_A, { bg: c.accent, size: 15, ...q });
      const a = popAt(this.age, 0.8);
      if (a) pill(ctx, c, 'yes, columns', 240, LANE_B, {
        bg: this._pred === 'yes' ? c.good : c.bgSurface, ink: this._pred === 'yes' ? c.bgDeep : c.label,
        size: 15, ...(this._pred ? {} : a),
      });
      const b = popAt(this.age, 1.0);
      if (b) pill(ctx, c, 'no, one long list', 430, LANE_B, {
        bg: this._pred === 'no' ? c.good : c.bgSurface, ink: this._pred === 'no' ? c.bgDeep : c.label,
        size: 15, ...(this._pred ? {} : b),
      });
      if (!this._pred) pill(ctx, c, 'predict first', 400, LANE_A - 34, { bg: c.warning, size: 14, ...pulse });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', 400, LANE_A, { bg: c.accent, size: 16, ...pulse });
      pill(ctx, c, this.mode === 'on' ? 'the columns are gone' : 'the columns stand', 400, LANE_B,
        { bg: this.mode === 'on' ? c.warning : c.good, size: 15 });
      return;
    }
    const res = this._resAge >= 0 ? popAt(this._resAge, 0.15) : null;
    const on = this.mode === 'on';
    if (this.stage !== S_NAILS) {
      if (on) {
        pill(ctx, c, 'one long row, no families', 400, LANE_A, { bg: c.warning, size: 15, ...(res ?? {}) });
        pill(ctx, c, 'nothing repeats', 400, LANE_B, { bg: c.bad, size: 15, ...(res ?? {}) });
      } else {
        pill(ctx, c, 'the columns stand', 400, LANE_A, { bg: c.good, size: 15 });
        pill(ctx, c, 'lithium, sodium, potassium: 1 each', 400, LANE_B, { bg: c.labelMuted, size: 15 });
      }
      return;
    }
    if (this._pred) {
      const right = this._pred === 'no';
      const box = pill(ctx, c, right ? 'your pick: one list' : 'your pick: columns', 460, LANE_A - 34, {
        bg: right ? c.good : c.bad, size: 15, ...popAt(this.age, 0.3),
      });
      mark(ctx, c, box.x0 - 20, LANE_A - 34, right, 1);
    } else if (on) {
      pill(ctx, c, 'one long row, no families', 460, LANE_A - 34, { bg: c.warning, size: 15, ...(res ?? {}) });
    }
    pill(ctx, c, 'shells fill', 200, LANE_A, { bg: c.good, size: 15, ...popAt(this.age, 0.6) });
    pill(ctx, c, 'hill rungs = shells', 200, LANE_B, { bg: c.labelMuted, size: 14, ...popAt(this.age, 0.9) });
    pill(ctx, c, on ? 'nothing repeats' : 'the columns stand', 490, LANE_B,
      { bg: on ? c.bad : c.good, size: 15, ...popAt(this.age, 1.2) });
    if (on) pill(ctx, c, 'no families', 570, LANE_A, { bg: c.warning, size: 15, ...popAt(this.age, 1.5) });
  }
}

/** A tick or a cross on a disc, beside a chip that says what was picked. */
function mark(ctx, c, x, y, ok, a) {
  const col = ok ? c.good : c.bad;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.beginPath();
  ctx.arc(x, y + 2, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x - 1.5, y + 5);
    ctx.lineTo(x + 6.5, y - 5.5);
  } else {
    ctx.moveTo(x - 5.5, y - 5.5);
    ctx.lineTo(x + 5.5, y + 5.5);
    ctx.moveTo(x + 5.5, y - 5.5);
    ctx.lineTo(x - 5.5, y + 5.5);
  }
  ctx.stroke();
  ctx.restore();
}

/** An electron dot on the one-shell ring (no nucleus number to place here). */
function dot(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.water, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.water;
  ctx.fill();
}
