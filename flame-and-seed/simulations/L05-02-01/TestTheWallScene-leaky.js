/**
 * TestTheWallScene-leaky - blk-l05-02-01-s05 (what-if). Kabir's leaky wall:
 * turn the dial and the bilayer lets sodium, potassium and chloride straight
 * through, until inside and outside are the same and the cell is no longer
 * different from the bath it sits in.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - our world: inside and outside hold different ion levels, the wall
 *              is closed, and the question is on the bench.
 *   1 run   - the dial. ON: the three ions flow through until both sides match.
 *   2 nails - closed to ions by default, opened on purpose.
 *
 * Canvas: ions streaming through the wall and a nerve that stops firing are
 * continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, drawShelf, alpha, mix, darken, lighten, rr, font, ellipse,
} from '../shared/StoryKit.js';
import {
  IONS, cellGeo, drawDish, drawCell, drawIon, drawLevel, levelDots, drawNerve,
} from './WallKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const KEYS = ['sodium', 'potassium', 'chloride'];
const G = cellGeo({ cx: 150, cy: 272, scale: 0.78 });
const CARD = { x: 288, y: 104, w: 378, h: 244, rowY: [148, 212, 276] };
const ROWS = [
  { tag: 'Na+', key: 'sodium', col: 's6' },
  { tag: 'K+', key: 'potassium', col: 's5' },
  { tag: 'Cl-', key: 'chloride', col: 's3' },
];

/** Two chips side by side, chained by measured width, popping in one after another. */
function pair(ctx, c, items, y, cx, age, from = 0) {
  ctx.save();
  ctx.font = font(c, 800, 14);
  let w = -8;
  for (const [text] of items) w += ctx.measureText(text).width + 24 + 8;
  ctx.restore();
  let x = cx - w / 2;
  items.forEach(([text, key], i) => {
    const q = popAt(age, from + i * 0.3);
    if (q) pill(ctx, c, text, x, y, { bg: c[key], size: 14, align: 'left', ...q });
    ctx.save();
    ctx.font = font(c, 800, 14);
    x += ctx.measureText(text).width + 24 + 8;
    ctx.restore();
  });
}

/** A small head with a face: Kabir is eight and bouncing, Ajji is calm. */
function drawKid(ctx, c, x, y, r, col, t, o = {}) {
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  // hair tuft
  ctx.beginPath();
  ctx.arc(x, y - r * 0.55, r * 0.72, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.24, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  const blink = Math.sin(t * 1.1 + (o.ph ?? 0)) > 0.97 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.32, y + r * 0.02, r * 0.16, r * 0.2 * blink);
    ctx.fillStyle = lighten(col, 0.92);
    ctx.fill();
    ellipse(ctx, x + s * r * 0.32 + r * 0.05, y + r * 0.05, r * 0.09, r * 0.11 * blink);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  if (o.mood === 'sure') ctx.arc(x, y + r * 0.3, r * 0.26, 0.12 * Math.PI, 0.88 * Math.PI);
  else ctx.arc(x, y + r * 0.5, r * 0.24, 1.18 * Math.PI, 1.82 * Math.PI);
  ctx.strokeStyle = darken(col, 0.75);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  pill(ctx, c, o.name, x, y + r + 16, { bg: col, size: 14 });
}

export class TestTheWallSceneLeaky extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A round cell in a bath, with a dial that opens the wall to ions. In our world the inside holds its own ion ' +
    'levels, different from the outside, and a nerve beside it fires. If the wall lets sodium, potassium and ' +
    'chloride through freely, both sides level out, there is no charge across the wall, the nerve goes dark, and the ' +
    'cell is no longer different from the bath. A wall closed to ions is what lets a cell be different inside.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Ions through the wall: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Ions through the wall: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._in = {};
    this._out = {};
    this._balls = {};
    for (const k of KEYS) {
      this._in[k] = IONS[k].inside;
      this._out[k] = IONS[k].outside;
      this._balls[k] = [0, 1].map((i) => this._ionPos(k, IONS[k].inside > IONS[k].outside ? 'in' : 'out', i));
    }
    this._moving = false;
    this._doneT = -1;
  }

  enter() {
    this.mode = 'off';
    this._dialled = false;
    for (const k of KEYS) {
      this._in[k] = IONS[k].inside;
      this._out[k] = IONS[k].outside;
      this._balls[k] = [0, 1].map((i) => this._ionPos(k, IONS[k].inside > IONS[k].outside ? 'in' : 'out', i));
    }
    this._moving = false;
    this._doneT = -1;
  }

  _ionPos(key, side, i) {
    const a = (IONS[key].ang * Math.PI) / 180 + (i ? 0.16 : -0.16);
    const rad = side === 'in' ? G.rIn - 18 : G.rOut + 26;
    return { x: G.cx + Math.cos(a) * rad, y: G.cy + Math.sin(a) * rad, side };
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this.mode = id;
      this._dialled = true;
      this._doneT = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const leaky = this.mode === 'on';
    let moving = false;
    for (const k of KEYS) {
      const mean = (IONS[k].inside + IONS[k].outside) / 2;
      const ti = leaky ? mean : IONS[k].inside;
      const to = leaky ? mean : IONS[k].outside;
      const kk = Math.min(1, d * 1.15);
      this._in[k] += (ti - this._in[k]) * kk;
      this._out[k] += (to - this._out[k]) * kk;
      // land exactly on the target, so the model really comes to rest
      if (Math.abs(ti - this._in[k]) < 0.08) this._in[k] = ti;
      if (Math.abs(to - this._out[k]) < 0.08) this._out[k] = to;
      if (Math.abs(ti - this._in[k]) > 0.25 || Math.abs(to - this._out[k]) > 0.25) moving = true;
      // the ions drift to whichever side is holding more of them
      const side = Math.abs(this._in[k] - this._out[k]) < 2
        ? this._balls[k][0].side
        : this._in[k] > this._out[k] ? 'in' : 'out';
      for (let i = 0; i < 2; i++) {
        const p = this._ionPos(k, side, i);
        const b = this._balls[k][i];
        b.x += (p.x - b.x) * Math.min(1, d * 5);
        b.y += (p.y - b.y) * Math.min(1, d * 5);
        if (Math.hypot(p.x - b.x, p.y - b.y) < 0.8) { b.x = p.x; b.y = p.y; }
        b.side = side;
        if (Math.hypot(p.x - b.x, p.y - b.y) > 0.4) moving = true;
      }
    }
    this._moving = moving;
    const flat = leaky && KEYS.every((k) => Math.abs(this._in[k] - this._out[k]) < 1.2);
    if (flat && this._doneT < 0) { this._doneT = 0; this.celebrate(G.cx, G.cy, 26); }
    if (this._doneT >= 0 && this._doneT < 2.4) this._doneT += d;
  }

  busy() { return this._moving; }

  // -- Painting -------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, 452);
    const st = this.stage;
    const leaky = this.mode === 'on';
    const holes = st === S_NAILS ? [0.6, 2.7, 4.8] : null;

    pill(ctx, c, "Kabir's leaky wall", 24, 30, { bg: leaky ? c.bad : c.s5, size: 15, align: 'left' });
    if (st === S_SETUP) {
      drawKid(ctx, c, 96, 104, 20, c.accent, t, { name: 'Kabir', mood: 'sure', ph: 0 });
      drawKid(ctx, c, 202, 104, 20, c.s5, t, { name: 'Ajji', mood: 'calm', ph: 2 });
    }

    drawDish(ctx, c, G, t);
    for (const k of KEYS) for (const b of this._balls[k]) if (b.side === 'out') drawIon(ctx, c, k, b.x, b.y, { t, a: 0.9 });
    drawCell(ctx, c, G, t, { holes });
    for (const k of KEYS) for (const b of this._balls[k]) if (b.side === 'in') drawIon(ctx, c, k, b.x, b.y, { t, a: 0.95 });

    this._drawDial(ctx, c, t, leaky);
    this._drawCard(ctx, c, t, leaky);
    this._drawNerve(ctx, c, t, leaky);

    // the prompt slot, top right
    if (st === S_SETUP) {
      const q = popAt(this.age, 0.8);
      if (q) pill(ctx, c, 'predict: can a cell stay different?', 477, 56, { bg: c.accent, size: 15, ...q });
    } else if (st === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 477, 56, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (leaky && this._doneT < 0) {
      pill(ctx, c, 'levelling', 477, 56, { bg: c.warning, size: 15 });
    }
  }

  /** The dial, drawn where the eye already is: under the cell. */
  _drawDial(ctx, c, t, leaky) {
    const x0 = 74, x1 = 226, y = 438;
    rr(ctx, x0, y - 8, x1 - x0, 16, 8);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, x0, y - 7, x1 - x0, 14, 7);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
    ctx.fill();
    const kx2 = this.mode === 'on' ? x1 - 18 : x0 + 18;
    ctx.beginPath();
    ctx.arc(kx2, y + 4, 17, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(kx2, y, 17, 0, Math.PI * 2);
    ctx.fillStyle = leaky ? c.bad : c.good;
    ctx.fill();
    ellipse(ctx, kx2 - 6, y - 7, 6, 3.4, -0.5);
    ctx.fillStyle = lighten(leaky ? c.bad : c.good, 0.55);
    ctx.fill();
    pill(ctx, c, 'ions through the wall', 150, 410, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'closed', x0 + 18, 486, { bg: leaky ? c.labelMuted : c.good, size: 14 });
    pill(ctx, c, 'leaky', x1 - 18, 486, { bg: leaky ? c.bad : c.labelMuted, size: 14 });
  }

  /** The readout: how many of each ion sit on each side, right now. */
  _drawCard(ctx, c, t, leaky) {
    const C = CARD;
    rr(ctx, C.x, C.y + 5, C.w, C.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, C.x, C.y, C.w, C.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'inside vs outside', C.x + 16, C.y - 14, { bg: c.accent, size: 15, align: 'left' });
    KEYS.forEach((k, i) => {
      const y = C.rowY[i];
      const col = c[IONS[k].col];
      drawIon(ctx, c, k, C.x + 30, y, { t, s: 1.3, badge: true });
      pill(ctx, c, 'inside', C.x + 112, y + 22, { bg: c.water, size: 14 });
      pill(ctx, c, 'outside', C.x + 242, y + 22, { bg: c.glass, size: 14 });
      drawLevel(ctx, c, C.x + 112, y - 8, levelDots(this._in[k]), col);
      drawLevel(ctx, c, C.x + 242, y - 8, levelDots(this._out[k]), col);
    });
    // the previews, and the nails, in the same slot so the row never crowds
    if (this.stage === S_NAILS) {
      pair(ctx, c, [['closed to ions by default', 'good'], ['opened on purpose', 'accent']], 372, 474, this.age, 0.4);
    } else if (leaky) {
      pair(ctx, c, [['no charge across', 'bad'], ['no salt difference', 'bad']], 372, 477, this.age, 0.3);
    }
  }

  _drawNerve(ctx, c, t, leaky) {
    const lit = leaky ? 0 : 1;
    drawNerve(ctx, c, 320, 660, 412, lit, t);
    pill(ctx, c, 'nerve', 320, 450, { bg: c.labelMuted, size: 14, align: 'left' });
    if (leaky) {
      const q = popAt(this.age, 1.2);
      if (q) pill(ctx, c, 'no nerve signal', 660, 450, { bg: c.bad, size: 14, align: 'right', ...q });
    }
    if (this._doneT >= 0) {
      const q = popAt(this._doneT, 0.1);
      if (q) pill(ctx, c, 'inside = outside', 490, 492, { bg: c.warning, size: 15, ...q });
    }
  }
}
