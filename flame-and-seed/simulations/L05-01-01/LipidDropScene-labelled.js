/**
 * LipidDropScene-labelled - blk-l05-01-01-s04 (explain). The wall, one
 * paragraph at a time: a ball with one tail, a two-layer sheet with two, a
 * sheet with an edge that has nowhere to hide, the molecule itself with its
 * three parts named, and the sentence the whole thing earns.
 *
 * Beats (splitSteps() counts 5):
 *   0 Two tails - side by side. A one-tail molecule packs into a ball; two
 *                 tails are too wide for a point, so they line up in a sheet,
 *                 and a second layer lies against the first, tails to tails.
 *   1 Curl      - the flat sheet still shows oily tails at its edges, so it
 *                 curls until they meet and it is a closed bubble, water in
 *                 and water out. Nothing pushed it.
 *   2 Molecule  - the phospholipid itself, big: phosphate head, fatty acid
 *                 tail, glycerol, and which end likes water.
 *   3 The wall  - a fat with a phosphate head and two tails makes the sheet
 *                 and the bubble by itself. That bubble is the wall.
 *   4 Book V    - the wall built itself. The first sentence of Book V.
 *
 * Canvas: the two rows of the sheet arriving and meeting, and a sheet closing
 * into a ring, are continuous motion. Labels are short part tags only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, leader, ellipse, drawWall, drawCard, rr, alpha, darken, mix, outBack,
} from '../shared/StoryKit.js';
import { LIP, Membrane, drawLipid, drawMembrane, drawBall } from './LipidKit.js';
import { arrow, tailCol } from '../L04-03-04/SoapKit.js';
import { drawKabir } from '../shared/CastKit.js';

const S_TWO = 0, S_CURL = 1, S_MOL = 2, S_WALL = 3, S_BOOK = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_CURL, dwellMs: null }],
  [{ idx: S_MOL, dwellMs: null }],
  [{ idx: S_WALL, dwellMs: null }],
  [{ idx: S_BOOK, dwellMs: null }],
];

const LEFT = { x: 28, y: 70, w: 300, h: 396 };
const RIGHT = { x: 352, y: 70, w: 300, h: 396 };
const WIDE = { x: 28, y: 70, w: 624, h: 396 };
const SHORT = { x: 28, y: 70, w: 300, h: 340 };
const SHORT2 = { x: 352, y: 70, w: 300, h: 340 };
const CAPTION = [
  'two tails, side by side',
  'it closes on its own',
  'the phospholipid',
  'the sheet is the wall',
  'the wall built itself',
];
const BUILD_S = [2.3, 2.6, 1.5, 2.2, 2.2];       // how long each beat takes to draw itself
const STRIP_S = 1.02;                             // the diagram's molecule scale

/** A panel card, with the house lift. */
function panel(ctx, c, box) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
}

export class LipidDropSceneLabelled extends StoryScene {
  static CONTINUOUS = false;  // comes to rest: each beat draws itself, then stops
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A labelled diagram of how a membrane wall builds itself. A molecule with one oily tail packs into a solid ' +
    'ball with nothing inside; a molecule with two tails is too wide for a ball, so it lines up shoulder to ' +
    'shoulder in a sheet, a second layer lies against the first tails to tails, and the result is a bilayer with ' +
    'charged heads out on both faces and an oily middle two tails thick. The flat sheet still shows oily tails at ' +
    'its edges, so it curls until the edges meet and becomes a closed bubble with water inside and outside. The ' +
    'molecule is a fat: a glycerol with two fatty acid tails and a phosphate head that is charged and likes water.';

  static CONTROLS = [
    { type: 'select', id: 'size', label: 'Sheet size:', options: [
      { value: 'small', label: 'small: the edge shows' },
      { value: 'big', label: 'big: it closes' },
    ] },
    { type: 'button', id: 'again', label: 'Build it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._size = 'big';
    this._p = 0;
    this._won = false;
  }

  // -- Beats and controls -----------------------------------------------------------

  enter() {
    this._p = 0;
    this._won = false;
  }

  isControlHidden(id) {
    if (id === 'again') return this.stage === S_TWO;
    if (id === 'size') return this.stage !== S_CURL && this.stage !== S_WALL;
    return false;
  }

  /** Never disabled: both controls restart this beat's build, so pressing one
   *  mid-build is a replay, not a lost press. */
  isControlDisabled() { return false; }

  getControlValue(id) { return id === 'size' ? this._size : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'size') { this._size = value; this._p = 0; this._won = false; }
    else if (id === 'again') { this._p = 0; this._won = false; }
    this.requestUiUpdate?.();
  }

  update(d) {
    const dur = BUILD_S[this.stage] ?? 2;
    if (this._p < dur) this._p = Math.min(dur, this._p + d);
    if (this._p >= dur && this.stage === S_WALL && !this._won) {
      this._won = true;
      this.celebrate(WIDE.x + WIDE.w / 2, 250, 30);
    }
  }

  busy() { return this._p < (BUILD_S[this.stage] ?? 2); }

  // -- Draw ---------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    if (st === S_TWO) this._beatTwo(ctx, c);
    else if (st === S_CURL) this._beatCurl(ctx, c);
    else if (st === S_MOL) this._beatMolecule(ctx, c);
    else if (st === S_WALL) this._beatWall(ctx, c);
    else this._beatBook(ctx, c, t);
    if (st < 0) return;
    pill(ctx, c, CAPTION[st] ?? '', 36, 40, { bg: c.accent, size: 15, align: 'left', ...(popAt(this._p, 0) || {}) });
  }

  /** A fresh strip of n slots at (cx, cy). */
  _strip(cx, cy, n, close) {
    const m = new Membrane({ cx, cy, s: STRIP_S });
    m.n = n;
    m.nTo = n;
    m.close = close;
    return m;
  }

  /** Water inside and outside a shape, as a soft tint and a few dots. */
  _water(ctx, c, box, dots = 14) {
    ctx.save();
    rr(ctx, box.x + 4, box.y + 4, box.w - 8, box.h - 8, 9);
    ctx.clip();
    ctx.fillStyle = mix(c.bgDeep, c.water, 0.14);
    ctx.fillRect(box.x + 4, box.y + 4, box.w - 8, box.h - 8);
    for (let i = 0; i < dots; i++) {
      ctx.beginPath();
      ctx.arc(box.x + 14 + ((i * 83) % (box.w - 28)), box.y + 16 + ((i * 131) % (box.h - 32)), 2.6, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.water, 0.42);
      ctx.fill();
    }
    ctx.restore();
  }

  /** A one-tail ball: the thing two tails cannot do. */
  _ball(ctx, c, x, y, s, n = 12) {
    const R = (n / (Math.PI * 2)) * LIP.slot * s;
    drawBall(ctx, c, x, y, R * 0.66, 0, 'happy');
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      drawLipid(ctx, c, x + Math.cos(a) * R, y + Math.sin(a) * R, a + Math.PI, 1, s, {});
    }
    return R;
  }

  // -- Beat 0: two tails, side by side ------------------------------------------------

  _beatTwo(ctx, c) {
    const p = this._p;
    panel(ctx, c, LEFT);
    panel(ctx, c, RIGHT);
    this._water(ctx, c, LEFT, 16);
    this._water(ctx, c, RIGHT, 16);
    // left: the one-tail ball, arriving
    const a = outBack(p / 0.7);
    this._ball(ctx, c, LEFT.x + 150, 262, STRIP_S * (0.5 + 0.5 * a) * 1.05, 12);
    const pa = popAt(p, 0.5);
    if (pa) pill(ctx, c, 'one tail', LEFT.x + 150, 150, { bg: c.labelMuted, size: 15, ...pa });
    const pb = popAt(p, 0.8);
    if (pb) pill(ctx, c, 'a ball, no inside', LEFT.x + 150, 380, { bg: c.labelMuted, size: 15, ...pb });
    // right: the two-layer sheet, one row at a time
    const strip = this._strip(RIGHT.x + 150, 268, 8, 0);
    const o = Math.min(1, p / 0.7), u = Math.min(1, (p - 0.6) / 0.7);
    drawMembrane(ctx, c, strip, {
      rowDY: { 1: (1 - o) * -76, '-1': (1 - u) * 76 },
      band: p > 1.35,
    });
    const pc = popAt(p, 0.35);
    if (pc) pill(ctx, c, 'two tails', RIGHT.x + 150, 150, { bg: c.accent, size: 15, ...pc });
    const pd = popAt(p, 1.5);
    if (pd) pill(ctx, c, 'heads out', RIGHT.x + 150, 182, { bg: c.s1, size: 15, ...pd });
    const pe = popAt(p, 1.8);
    if (pe) pill(ctx, c, 'two tails thick', RIGHT.x + 150, 350, { bg: c.warning, size: 15, ...pe });
    if (p > 1.6) {
      leader(ctx, RIGHT.x + 126, 198, strip.place(1, 1).x, strip.place(1, 1).y - 8, c.s1, 0.9);
      const bx = RIGHT.x + 240, by = 268;
      const y0 = by - LIP.tail * STRIP_S, y1 = by + LIP.tail * STRIP_S;
      ctx.beginPath();
      ctx.moveTo(bx, y0 - 4);
      ctx.lineTo(bx + 10, y0 - 4);
      ctx.moveTo(bx + 5, y0 - 4);
      ctx.lineTo(bx + 5, y1 + 4);
      ctx.moveTo(bx, y1 + 4);
      ctx.lineTo(bx + 10, y1 + 4);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      leader(ctx, RIGHT.x + 178, 334, bx + 4, y1 + 10, c.warning, 0.9);
    }
  }

  // -- Beat 1: the sheet curls --------------------------------------------------------

  _beatCurl(ctx, c) {
    const p = this._p;
    const big = this._size === 'big';
    panel(ctx, c, LEFT);
    panel(ctx, c, RIGHT);
    this._water(ctx, c, LEFT, 16);
    this._water(ctx, c, RIGHT, 16);
    // left: the flat strip, still showing an edge
    const flat = this._strip(LEFT.x + 150 - (1 - Math.min(1, p / 0.6)) * 180, 252, 12, 0);
    drawMembrane(ctx, c, flat, {});
    const pa = popAt(p, 0.4);
    if (pa) pill(ctx, c, 'a flat sheet', LEFT.x + 150, 150, { bg: c.accent, size: 15, ...pa });
    const pb = popAt(p, 0.8);
    if (pb) pill(ctx, c, 'a tail shows', LEFT.x + 150, 352, { bg: c.warning, size: 15, ...pb });
    if (p > 0.9) {
      leader(ctx, LEFT.x + 200, 336, flat.cx + flat.len / 2 - 4, 252 - 2, c.warning, 0.9);
    }
    // right: the same sheet, closed
    const ring = this._strip(RIGHT.x + 150, 200, big ? 24 : 12, 0);
    const u = big ? Math.min(1, Math.max(0, (p - 0.5) / 1.6)) : 0;
    ring.close = u * u * (3 - 2 * u);
    if (ring.close > 0.02) {
      this._bubbleWater(ctx, c, ring);
      drawMembrane(ctx, c, ring, {});
    } else {
      drawMembrane(ctx, c, ring, {});          // too small to close: it stays a sheet
    }
    arrow(ctx, LEFT.x + 272, 252, RIGHT.x + 32, 236, c.accent, 3);
    const pc = popAt(p, big ? 1.9 : 0.4);
    if (pc) {
      pill(ctx, c, big ? 'no edge left' : 'an edge shows', RIGHT.x + 150, 130,
        { bg: big ? c.good : c.warning, size: 15, ...pc });
    }
    if (big && p > 2.1) {
      const pd = popAt(p, 2.1);
      if (pd) pill(ctx, c, 'water in and out', RIGHT.x + 150, 414, { bg: c.water, size: 15, ...pd });
    } else if (!big) {
      const pd = popAt(p, 0.6);
      if (pd) pill(ctx, c, 'too small to close', RIGHT.x + 150, 414, { bg: c.labelMuted, size: 15, ...pd });
    }
  }

  _bubbleWater(ctx, c, m) {
    const r = Math.max(4, m.R - 1.6 * LIP.tail * m.s);
    ctx.beginPath();
    ctx.arc(m.cx, m.ringY, r, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.water, 0.6);
    ctx.fill();
  }

  // -- Beat 2: the molecule ------------------------------------------------------------

  _beatMolecule(ctx, c) {
    const p = this._p;
    panel(ctx, c, WIDE);
    this._water(ctx, c, WIDE, 18);
    const s = 5 * Math.min(1, outBack(p / 0.8));
    const fx = 300, fy = 252;
    if (p > 0.05) drawLipid(ctx, c, fx, fy, Math.PI / 2, 2, s, { face: true });
    const head = { x: fx, y: fy - 0.6 * LIP.tail * s };
    // water crowds the head, grease collects on the tails
    for (let i = 0; i < 7; i++) {
      const a = -1.9 + i * 0.62;
      ctx.beginPath();
      ctx.arc(head.x + Math.cos(a) * (LIP.head * s + 26), head.y + Math.sin(a) * (LIP.head * s + 26) - 6, 5, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.water, 0.75);
      ctx.fill();
    }
    for (let i = 0; i < 6; i++) {
      const a = 1.9 + (i % 2 ? 0.3 : -0.3);
      const d = LIP.tail * s * (0.5 + 0.09 * i);
      ctx.beginPath();
      ctx.arc(fx + Math.cos(Math.PI / 2 + a) * d, fy + Math.sin(Math.PI / 2 + a) * d, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = darken(tailCol(c), 0.3);
      ctx.fill();
    }
    const parts = [
      { at: 0.45, text: 'phosphate head', col: c.s1, x: 150, y: 150, to: [head.x - LIP.head * s - 8, head.y - 6] },
      { at: 0.7, text: 'glycerol', col: c.warning, x: 148, y: 336, to: [fx - 20, fy - 4] },
      { at: 0.95, text: 'fatty acid tail', col: c.s8, x: 520, y: 336, to: [fx + 30, fy + 62] },
    ];
    for (const q of parts) {
      const pp = popAt(p, q.at);
      if (!pp) continue;
      const r = pill(ctx, c, q.text, q.x, q.y, { bg: q.col, size: 15, ...pp });
      const from = q.x < fx ? r.x0 + r.w + 6 : r.x0 - 6;
      leader(ctx, from, q.y, q.to[0], q.to[1], q.col, 0.9);
    }
    const pe = popAt(p, 1.2);
    if (pe) pill(ctx, c, 'head loves water', 520, 150, { bg: c.water, size: 15, ...pe });
    const pf = popAt(p, 1.4);
    if (pf) pill(ctx, c, 'the tails do not', 520, 196, { bg: c.s8, size: 15, ...pf });
  }

  // -- Beat 3: the sheet is the wall ----------------------------------------------------

  _beatWall(ctx, c) {
    const p = this._p;
    const big = this._size === 'big';
    panel(ctx, c, SHORT);
    panel(ctx, c, SHORT2);
    this._water(ctx, c, SHORT, 14);
    this._water(ctx, c, SHORT2, 14);
    const flat = this._strip(SHORT.x + 150 - (1 - Math.min(1, p / 0.5)) * 150, 240, 10, 0);
    drawMembrane(ctx, c, flat, {});
    const pa = popAt(p, 0.35);
    if (pa) pill(ctx, c, 'tails in, heads out', SHORT.x + 150, 140, { bg: c.accent, size: 15, ...pa });
    arrow(ctx, SHORT.x + 258, 240, SHORT2.x + 42, 240, c.accent, 3);
    if (big) {
      const ring = this._strip(SHORT2.x + 150, 190, 20, 0);
      const u = Math.min(1, Math.max(0, (p - 0.45) / 1.3));
      ring.close = u * u * (3 - 2 * u);
      if (ring.close > 0.02) {
        this._bubbleWater(ctx, c, ring);
        drawMembrane(ctx, c, ring, {});
      }
      const pb = popAt(p, 1.6);
      if (pb) pill(ctx, c, 'a bubble', SHORT2.x + 150, 140, { bg: c.good, size: 15, ...pb });
    } else {
      const flat2 = this._strip(SHORT2.x + 150, 240, 10, 0);
      drawMembrane(ctx, c, flat2, {});
      const pb = popAt(p, 1.0);
      if (pb) pill(ctx, c, 'still an edge', SHORT2.x + 150, 140, { bg: c.warning, size: 15, ...pb });
    }
    const pc = popAt(p, 1.9);
    if (pc) pill(ctx, c, 'that bubble is the wall', WIDE.x + WIDE.w / 2, 452, { bg: c.s3, size: 17, ...pc });
  }

  // -- Beat 4: Book V, line one ----------------------------------------------------------

  _beatBook(ctx, c, t) {
    const p = this._p;
    const m = new Membrane({ cx: 340, cy: 140, s: 1.25 });
    m.n = m.nTo = 24;
    const u = Math.min(1, Math.max(0, p / 1.8));
    m.close = u * u * (3 - 2 * u);
    if (m.close > 0.02) {
      this._bubbleWater(ctx, c, m);
      drawMembrane(ctx, c, m, {});
      this._face(ctx, c, m);
    }
    drawKabir(ctx, c, 104, 500, 0.8, 'proud', t);
    const pa = popAt(p, 1.6);
    if (pa) pill(ctx, c, 'the wall built itself', 380, 440, { bg: c.s3, size: 16, ...pa });
    const pb = popAt(p, 1.95);
    if (pb) pill(ctx, c, 'the first line', 380, 476, { bg: c.labelMuted, size: 14, ...pb });
    const pc = popAt(p, 2.1);
    if (pc) pill(ctx, c, 'nobody arranged it', 104, 512, { bg: c.accent, size: 14, ...pc });
  }

  _face(ctx, c, m) {
    const ink = darken(c.water, 0.72);
    const cy = m.ringY;
    const r = Math.max(6, m.R - 1.6 * LIP.tail * m.s);
    const ey = cy - r * 0.14, er = Math.max(4, r * 0.12);
    for (const s of [-1, 1]) {
      ellipse(ctx, m.cx + s * r * 0.34, ey, er, er * 1.25);
      ctx.fillStyle = ink;
      ctx.fill();
      ellipse(ctx, m.cx + s * r * 0.34 - er * 0.36, ey - er * 0.4, er * 0.3, er * 0.26, -0.5);
      ctx.fillStyle = lightenWater(c);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(m.cx, cy + r * 0.16, r * 0.3, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(3, r * 0.07);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

function lightenWater(c) {
  return mix(c.water, c.label, 0.7);
}
