/**
 * ShellFillerScene-outer-counts - blk-l01-05-02-s03 (explain). The chart on the
 * wall with the outer count printed on every tile, and what that count is for:
 * the three families the slide names, the valence electrons, the fill-and-start
 * -again that makes the table repeat, one electron changing hands, and the
 * neutral atom that ties the counting key to the order.
 *
 * Beats (the slide's six paragraphs, splitSteps counts 6):
 *   0 One column - a lamp walks the columns: down each one the count is the same.
 *   1 Families   - the fizzy metals, the greedy gases, the ones that join nothing.
 *   2 Valence    - the outermost electrons, named; the only ones that take part
 *                  in bonding, and the only ones on the top rung.
 *   3 Again      - the counts as a strip, with a full shell marked each time the
 *                  pattern starts over.
 *   4 Hand       - sodium's one outer electron goes to chlorine; both are charged.
 *   5 Neutral    - protons = electrons, so the sort key is the same order.
 *
 * Canvas: the strip filling left to right, a hand-off in flight and the ions it
 * leaves behind are motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, drawCard, mix, darken, rr, font, leader, outBack,
} from '../shared/StoryKit.js';
import {
  ELEMENTS, GROUPS, elCol, inkOn, elem, outerOf, outerLabel, nameOf, rrect,
  drawModel, drawChart, drawShellRow, drawReadout, ringR,
} from './ShellFillerKit.js';

const S_CLAIM = 0, S_FAMILY = 1, S_VALENCE = 2, S_AGAIN = 3, S_HAND = 4, S_NEUTRAL = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_CLAIM, dwellMs: null }],
  [{ idx: S_FAMILY, dwellMs: null }],
  [{ idx: S_VALENCE, dwellMs: null }],
  [{ idx: S_AGAIN, dwellMs: null }],
  [{ idx: S_HAND, dwellMs: null }],
  [{ idx: S_NEUTRAL, dwellMs: null }],
];
/** The line each beat is about, on the chart's own header strip. */
const HEAD = {
  [S_CLAIM]: 'one column: one outer count',
  [S_FAMILY]: 'the same count, column after column',
  [S_VALENCE]: 'the outermost ones are the valence ones',
  [S_AGAIN]: 'the shells fill, then start again',
  [S_HAND]: 'everything is done with the outer ones',
  [S_NEUTRAL]: 'a neutral atom: electrons = protons',
};
/**
 * How long each beat's little piece of motion runs. Every popAt() delay on a
 * beat has to land inside its own entry: a chip scheduled at or after DUR is
 * clamped away by update() and never draws at all.
 */
const DUR = { [S_CLAIM]: 2.0, [S_FAMILY]: 2.4, [S_VALENCE]: 1.6, [S_AGAIN]: 2.8, [S_HAND]: 2.8, [S_NEUTRAL]: 2.0 };
/** The three families the slide names: a hero atom, a count, a tag. */
const FAM = [
  { g: 1, z: 3, count: '1 each', tag: 'fizzy metals' },
  { g: 17, z: 9, count: '7 each', tag: 'greedy gases' },
  { g: 18, z: 2, count: 'full', tag: 'join nothing' },
];

const CC = { x: 20, y: 36, w: 440, h: 262 };
const CH = { x: 40, y: 76, s: 44, gap: 6 };
const ZB = { x: 470, y: 36, w: 196, h: 262 };
const CARD_Y = 316, CARD_H = 150, CARD_W = 200;
const STRIP = { x: 20, y: 350, w: 28, h: 52, pitch: 32, n: 20 };
/** Where a shell first fills, in proton order: after helium, after neon. */
const FULL_AFTER = [2, 10];

export class ShellFillerSceneOuterCounts extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The periodic table with the number of outer electrons printed on every tile. Down a column the number is the ' +
    'same, or the shell is full: lithium, sodium and potassium have one, fluorine and chlorine have seven, and ' +
    'helium, neon and argon have a full outer shell. The counts run 1, 2, then 1 to 8, then start again at one, ' +
    'which is why the table repeats. Those outer electrons are the valence electrons, and they are the only ones ' +
    'that take part in bonding: when sodium hands its single one to chlorine, both become charged. In a neutral ' +
    'atom the number of electrons always equals the number of protons.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._seq = 0;
    this._seqOn = true;
    this._pick = 11;
    this._gave = false;
  }

  enter() {
    this._seq = 0;
    this._seqOn = true;
    this._pick = 11;
    this._gave = false;
  }

  isControlDisabled() { return this._seqOn && this._seq < 0.2; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._seq = 0; this._seqOn = true; this._gave = false; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._seqOn && this._seq < 0.2) return;
    const z = this._hitChart(p);
    if (z) { this._pick = z; this.requestUiUpdate?.(); }
  }

  _hitChart(p) {
    for (const a of ELEMENTS) {
      const ci = GROUPS.indexOf(a.group);
      const x = CH.x + ci * (CH.s + CH.gap), y = CH.y + (a.period - 1) * (CH.s + CH.gap);
      if (p.x >= x && p.x <= x + CH.s && p.y >= y && p.y <= y + CH.s) return a.z;
    }
    return 0;
  }

  update(d) {
    if (!this._seqOn) return;
    const end = DUR[this.stage] ?? 2;
    this._seq = Math.min(end, this._seq + d);
    if (this._seq >= end) this._seqOn = false;
    if (this.stage === S_HAND && !this._gave && this._seq >= 2) {
      this._gave = true;
      this.celebrate(340, 400, 30);
    }
  }

  busy() { return this._seqOn; }

  draw(ctx, c, t) {
    const u = this._seq;
    drawWall(ctx, c);
    drawCard(ctx, c, CC.x, CC.y, CC.w, CC.h);
    const spot = this.stage === S_CLAIM ? Math.min(GROUPS.length - 1, Math.floor((u / 1.7) * GROUPS.length)) : null;
    drawChart(ctx, c, CH.x, CH.y, CH.s, { gap: CH.gap, colCount: true, cols: this._hi(), sel: this._pick, spot });
    const q = popAt(u, 0.25);
    if (q) pill(ctx, c, HEAD[this.stage], CC.x + CC.w - 12, CC.y + 18, { bg: c.labelMuted, size: 15, align: 'right', ...q });
    this._panel(ctx, c, u);
    this._bottom(ctx, c, u, t);
  }

  /** Which columns this beat is talking about. */
  _hi() {
    if (this.stage === S_FAMILY) return [1, 17, 18];
    if (this.stage === S_HAND) return [1, 17];
    if (this.stage === S_VALENCE || this.stage === S_NEUTRAL) return [elem(this._pick).group];
    return [];
  }

  // -- the right panel, one per beat ------------------------------------------------

  /** Beats 0 and 1: the key, with the three named columns picked out on beat 1. */
  _key(ctx, c, u) {
    drawCard(ctx, c, ZB.x, ZB.y, ZB.w, ZB.h);
    const q = popAt(u, 0.2);
    if (q) pill(ctx, c, 'the key', ZB.x + ZB.w / 2, ZB.y + 20, { bg: c.labelMuted, size: 14, ...q });
    GROUPS.forEach((g, i) => {
      const y = 82 + i * 27;
      const z = ELEMENTS.find((a) => a.group === g).z;
      const on = this.stage === S_FAMILY && (g === 1 || g === 17 || g === 18);
      rrect(ctx, ZB.x + 14, y - 7, 15, 15, 4);
      ctx.fillStyle = elCol(c, z);
      ctx.fill();
      if (on) {
        rr(ctx, ZB.x + 32, y - 13, ZB.w - 42, 27, 8);
        ctx.fillStyle = mix(c.bgSurface, c.warning, 0.22);
        ctx.fill();
      }
      ctx.fillStyle = on ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`group ${g} \u00b7 ${outerLabel(z) === 'full' ? 'full' : `${outerOf(z)} outer`}`, ZB.x + 42, y + 1);
    });
  }

  /** Beat 2: what the outermost electrons are called, and a ladder to show why. */
  _valenceCard(ctx, c, u) {
    drawCard(ctx, c, ZB.x, ZB.y, ZB.w, ZB.h);
    const q = popAt(u, 0.3);
    if (q) pill(ctx, c, 'valence', ZB.x + ZB.w / 2, ZB.y + 22, { bg: c.accent, size: 16, ...q });
    for (let i = 0; i < 3; i++) {
      const w = 92 - i * 18, y = 116 + i * 36;
      rrect(ctx, ZB.x + ZB.w / 2 - w / 2, y - 5, w, 10, 5);
      ctx.fillStyle = i === 0 ? c.warning : mix(c.bgSurface, c.labelMuted, 0.35);
      ctx.fill();
    }
    const a = popAt(u, 0.6);
    if (a) {
      ctx.beginPath();
      ctx.arc(ZB.x + ZB.w / 2, 116, 8, 0, Math.PI * 2);
      ctx.fillStyle = c.water;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ZB.x + ZB.w / 2 - 3, 113, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.water, 0.7);
      ctx.fill();
    }
    const b = popAt(u, 0.9);
    if (b) pill(ctx, c, 'on the outside', ZB.x + ZB.w / 2, 238, { bg: c.warning, size: 14, ...b });
    const d = popAt(u, 1.15);
    if (d) pill(ctx, c, 'furthest out', ZB.x + ZB.w / 2, 272, { bg: c.labelMuted, size: 14, ...d });
  }

  /** Beat 3: what each shell can hold. */
  _shellCard(ctx, c, u) {
    drawCard(ctx, c, ZB.x, ZB.y, ZB.w, ZB.h);
    const q = popAt(u, 0.25);
    if (q) pill(ctx, c, 'in the first twenty', ZB.x + ZB.w / 2, ZB.y + 22, { bg: c.labelMuted, size: 14, ...q });
    const sh = [2, 8, 8];
    for (let i = 0; i < 3; i++) {
      const p = popAt(u, 0.5 + i * 0.3);
      if (!p) continue;
      ctx.save();
      ctx.globalAlpha *= p.alpha;
      drawShellRow(ctx, c, ZB.x + 10, 130 + i * 44, ZB.w - 20, i, sh[i], {
        col: c.water, label: String(i + 1), labelW: 22, textW: 46,
      });
      ctx.restore();
    }
  }

  /** Beat 4: what the two atoms are once the electron has gone. */
  _ionCard(ctx, c, u) {
    const q = popAt(u, 0.2);
    ctx.save();
    if (q) ctx.globalAlpha *= q.alpha;
    drawReadout(ctx, c, ZB.x, ZB.y + 44, ZB.w, [
      { k: nameOf(11), v: this._gave ? '+1' : '11 e', size: 26, col: this._gave ? c.s6 : c.label },
      { k: nameOf(17), v: this._gave ? '-1' : '17 e', size: 26, col: this._gave ? c.s1 : c.label },
    ], { rh: 52 });
    ctx.restore();
    const b = popAt(u, 2.0);
    if (b) pill(ctx, c, 'one electron', ZB.x + ZB.w / 2, ZB.y + 238, { bg: c.good, size: 14, ...b });
    const d = popAt(u, 2.3);
    if (d) pill(ctx, c, 'two families', ZB.x + ZB.w / 2, ZB.y + 270, { bg: c.good, size: 14, ...d });
  }

  /** Beat 5: a neutral atom adds up. */
  _neutralCard(ctx, c, u) {
    const q = popAt(u, 0.2);
    ctx.save();
    if (q) ctx.globalAlpha *= q.alpha;
    drawReadout(ctx, c, ZB.x, ZB.y + 8, ZB.w, [
      { k: 'protons', v: 11 },
      { k: 'electrons', v: 11 },
      { k: 'charge', v: '0', size: 26, col: c.good },
    ], { rh: 58 });
    ctx.restore();
    const b = popAt(u, 0.8);
    if (b) pill(ctx, c, 'neutral', ZB.x + ZB.w / 2, ZB.y + 236, { bg: c.good, size: 16, ...b });
  }

  _panel(ctx, c, u) {
    if (this.stage === S_CLAIM || this.stage === S_FAMILY) this._key(ctx, c, u);
    else if (this.stage === S_VALENCE) this._valenceCard(ctx, c, u);
    else if (this.stage === S_AGAIN) this._shellCard(ctx, c, u);
    else if (this.stage === S_HAND) this._ionCard(ctx, c, u);
    else this._neutralCard(ctx, c, u);
  }

  // -- the bottom panel, one per beat ------------------------------------------------

  _bottom(ctx, c, u, t) {
    if (this.stage === S_CLAIM) this._bottomClaim(ctx, c, u);
    else if (this.stage === S_FAMILY) this._bottomFamily(ctx, c, u);
    else if (this.stage === S_VALENCE) this._bottomReach(ctx, c, u);
    else if (this.stage === S_AGAIN) this._bottomStrip(ctx, c, u);
    else if (this.stage === S_HAND) this._bottomHand(ctx, c, u);
    else this._bottomKey(ctx, c, u);
  }

  /** The three family cards, shared by beats 0 and 1; the tags arrive on beat 1. */
  _cards(ctx, c, u) {
    FAM.forEach((f, i) => {
      const x0 = CC.x + i * 220;
      const cx = x0 + CARD_W / 2;
      drawCard(ctx, c, x0, CARD_Y, CARD_W, CARD_H);
      const a = popAt(u, 0.5 + i * 0.25);
      const colx = CH.x + GROUPS.indexOf(f.g) * (CH.s + CH.gap) + CH.s / 2;
      if (a) leader(ctx, cx, CARD_Y, colx, CH.y + 3 * (CH.s + CH.gap) + CH.s + 6, c.warning, a.alpha);
      drawModel(ctx, c, cx, 362, f.z, f.z, {
        r0: 20, dr: 15, er: 5, nr: 13, outerHi: true,
        alpha: 0.45 + 0.55 * Math.min(1, u / 0.6),
      });
      const b = popAt(u, 0.8 + i * 0.25);
      if (b) pill(ctx, c, f.count, cx, 412, { bg: c.warning, size: 15, ...b });
      if (this.stage !== S_FAMILY) return;
      const d = popAt(u, 1.3 + i * 0.3);
      if (d) pill(ctx, c, f.tag, cx, 448, { bg: c.accent, size: 15, ...d });
    });
  }

  _bottomClaim(ctx, c, u) {
    this._cards(ctx, c, u);
    const a = popAt(u, 1.1);
    if (a) pill(ctx, c, 'look straight down a column', 180, 492, { bg: c.accent, size: 15, ...a });
    const b = popAt(u, 1.6);
    if (b) pill(ctx, c, 'the numbers never change', 500, 492, { bg: c.labelMuted, size: 15, ...b });
  }

  _bottomFamily(ctx, c, u) {
    this._cards(ctx, c, u);
    const b = popAt(u, 2.2);
    if (b) pill(ctx, c, 'same column, same outside', 340, 492, { bg: c.good, size: 16, ...b });
  }

  _bottomReach(ctx, c, u) {
    const na = { x: 200, y: 392 }, cl = { x: 480, y: 392 };
    drawModel(ctx, c, na.x, na.y, 11, 11, { r0: 30, dr: 24, er: 6, nr: 17, outerHi: true });
    drawModel(ctx, c, cl.x, cl.y, 17, 17, { r0: 30, dr: 24, er: 6, nr: 17 });
    const from = [na.x, na.y - ringR(2, 30, 24)];
    const to = [cl.x - ringR(2, 30, 24), cl.y];
    const reach = Math.max(0, Math.min(1, (u - 0.3) / 0.7));
    ctx.save();
    ctx.globalAlpha *= 0.3 + 0.7 * reach;
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(to[0], to[1]);
    ctx.quadraticCurveTo((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - 40, from[0], from[1]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    const a = popAt(u, 0.4);
    if (a) {
      pill(ctx, c, 'valence', 100, 330, { bg: c.warning, size: 15, ...a });
      leader(ctx, 144, 330, from[0] - 2, from[1] - 4, c.warning, a.alpha);
    }
    const b = popAt(u, 0.9);
    if (b) pill(ctx, c, 'the only ones another atom has to reach', 343, 488, { bg: c.accent, size: 15, ...b });
  }

  _bottomStrip(ctx, c, u) {
    const lit = Math.max(0, Math.min(STRIP.n, Math.floor((u / 2.2) * STRIP.n)));
    for (let i = 0; i < STRIP.n; i++) {
      const a = ELEMENTS[i];
      const x = STRIP.x + i * STRIP.pitch;
      const col = elCol(c, a.z);
      ctx.save();
      ctx.globalAlpha *= i < lit ? 1 : 0.3;
      rrect(ctx, x, STRIP.y + 3, STRIP.w, STRIP.h, 7);
      ctx.fillStyle = darken(col, 0.32);
      ctx.fill();
      rr(ctx, x, STRIP.y, STRIP.w, STRIP.h, 7);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = inkOn(c, col);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(c, 800, 14, true);
      ctx.fillText(a.sym, x + STRIP.w / 2, STRIP.y + 13);
      ctx.font = font(c, 800, 15, true);
      // The strip is about the numbers themselves, so the noble gases show their
      // count here: helium 2, neon and argon 8.
      ctx.fillText(String(outerOf(a.z)), x + STRIP.w / 2, STRIP.y + 36);
      ctx.restore();
    }
    FULL_AFTER.forEach((n, k) => {
      const x = STRIP.x + n * STRIP.pitch;
      const a = popAt(u, 1.1 + k * 0.4);
      if (!a) return;
      ctx.save();
      ctx.globalAlpha *= a.alpha;
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(x, STRIP.y - 10);
      ctx.lineTo(x, STRIP.y + STRIP.h + 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      pill(ctx, c, `shell ${k + 1} full`, x, 330, { bg: c.warning, size: 14, ...a });
      pill(ctx, c, 'starts again', x, 440, { bg: c.accent, size: 14, ...a });
    });
    const b = popAt(u, 2.4);
    if (b) pill(ctx, c, 'the next element behaves like the last one that did', 340, 490, { bg: c.good, size: 14, ...b });
  }

  _bottomHand(ctx, c, u) {
    const na = { x: 190, y: 400 }, cl = { x: 490, y: 400 };
    drawModel(ctx, c, na.x, na.y, 11, this._gave ? 10 : 11, { r0: 28, dr: 22, er: 6, nr: 20, face: true, mood: this._gave ? 'happy' : null });
    drawModel(ctx, c, cl.x, cl.y, 17, this._gave ? 18 : 17, { r0: 28, dr: 22, er: 6, nr: 20, face: true, mood: this._gave ? 'happy' : null });
    const from = [na.x, na.y - ringR(2, 28, 22)];
    const to = [cl.x - ringR(2, 28, 22), cl.y];
    const f = Math.max(0, Math.min(1, (u - 0.7) / 0.9));
    if (f > 0 && f < 1) {
      const k = outBack(f);
      ctx.beginPath();
      ctx.arc(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, 7, 0, Math.PI * 2);
      ctx.fillStyle = c.water;
      ctx.fill();
    }
    const a = popAt(u, 0.3);
    if (a) pill(ctx, c, '1 outer', na.x, 336, { bg: c.warning, size: 15, ...a });
    const b = popAt(u, 1.8);
    if (b) {
      pill(ctx, c, '+1', na.x, 488, { bg: c.s6, size: 17, ...b });
      pill(ctx, c, '-1', cl.x, 488, { bg: c.s1, size: 17, ...b });
    }
    const d = popAt(u, 2.2);
    if (d) pill(ctx, c, 'handed on, both charged', 340, 488, { bg: c.good, size: 15, ...d });
  }

  _bottomKey(ctx, c, u) {
    drawModel(ctx, c, 170, 396, 11, 11, { r0: 28, dr: 22, er: 6, nr: 17, outerHi: true });
    const a = popAt(u, 0.4);
    if (a) pill(ctx, c, 'sodium', 170, 486, { bg: c.s5, size: 15, ...a });
    const keys = [
      { t: 'mass', x: 300, col: c.wood },
      { t: 'protons', x: 424, col: c.s6 },
      { t: 'electrons', x: 556, col: c.water },
    ];
    keys.forEach((k, i) => {
      const p = popAt(u, 0.6 + i * 0.25);
      if (p) pill(ctx, c, k.t, k.x, 392, { bg: k.col, size: 16, ...p });
    });
    const marks = [{ t: '\u2248', x: 362 }, { t: '=', x: 490 }];
    marks.forEach((m, i) => {
      const p = popAt(u, 0.95 + i * 0.25);
      if (!p) return;
      ctx.save();
      ctx.globalAlpha *= p.alpha;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 20, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.t, m.x, 392);
      ctx.restore();
    });
    const b = popAt(u, 1.4);
    if (b) pill(ctx, c, 'one lucky stand-in', 340, 452, { bg: c.warning, size: 15, ...b });
  }
}
