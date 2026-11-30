/**
 * BuildABatteryScene (preset: rank-labelled) - blk-l03-09-02-s03 (explain). The
 * five paragraphs of "Steepness" in turn: the six metals take their heights, an
 * electron falls from one rung to the next, the rungs gain the three things a
 * higher metal does, the whole ladder turns into the lesson's one sentence, and
 * three real cells finish it.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 The heights - all six rungs pop in, ladder order, and the fifteen readings
 *                   they add up to fill a ledger on the right.
 *   1 The fall    - an electron slides down a chosen pair; the drop is the volts.
 *                   The pair dial stays live.
 *   2 The rungs   - the chosen metal's three marks, each one a fact about that
 *                   metal and not a standing boast: what it pushes out of its
 *                   compound, whether it burns, what its oxide looks like.
 *   3 The sentence- the biggest drop on the ladder, a gap, and the takeaway.
 *   4 Real cells  - a torch AA, a lemon, a car battery: 1.5 V, 1.0 V, 12 V.
 *
 * Canvas: rungs sliding in, an electron falling, marks growing - motion the
 * paragraphs are about. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, mix, alpha, lighten, darken, rr, ellipse, drawWall, drawShelf, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  METALS, METAL_OPTIONS, PAIRS, pairName, metalById, metalColour, gap, fmtVolts, fmtHeight,
  ladderY, drawLadderFrame, drawRungMark, drawGapMark, drawBeaker, drawStrip,
  drawTorchCell, drawNimbuCell, drawCarBattery, drawLamp, drawBurnMark,
} from './BatteryKit.js';

const S_HEIGHTS = 0, S_FALL = 1, S_RUNGS = 2, S_SENTENCE = 3, S_CELLS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_HEIGHTS, dwellMs: null }],
  [{ idx: S_FALL, dwellMs: null }],
  [{ idx: S_RUNGS, dwellMs: null }],
  [{ idx: S_SENTENCE, dwellMs: null }],
  [{ idx: S_CELLS, dwellMs: null }],
];

const LAD = { x0: 44, x1: 268, yTop: 72, yPerV: 88, labelX: 36, swatchX: 60, nameX: 86, valX: 256, bracketX: 288 };
const PANEL = { x: 320, w: 348 };
const FALL_S = 1.25;
const MAX_GAP = 3.2;          // magnesium over silver: the steepest drop there is

const DROPS = [
  { id: 'magnesium|silver', a: 'magnesium', b: 'silver' },
  { id: 'zinc|copper', a: 'zinc', b: 'copper' },
  { id: 'copper|silver', a: 'copper', b: 'silver' },
];
const RUNGS = ['push', 'burn', 'oxide'];
/**
 * What each of the six actually does, mark by mark: [label, weight 0..1], and
 * for the oxide mark the token its tarnish wears. The labels cannot be
 * constants. Silver sits at the bottom of the ladder, so it pushes nothing out
 * of anything, it does not burn, and it barely tarnishes; copper is copper, so
 * it cannot push copper out, but it does push silver out. Weight 0 means the
 * mark is simply absent, and the picture has to be as conditional as the words.
 */
const RUNG_FACTS = {
  magnesium: {
    push: ['pushes copper out', 1], burn: ['burns fiercely', 1], oxide: ['whitens to a dull film', 0.7, 'labelMuted'],
  },
  zinc: {
    push: ['pushes copper out', 1], burn: ['burns in a hot flame', 0.5], oxide: ['coats itself and stops', 0.5, 'labelMuted'],
  },
  iron: {
    push: ['pushes copper out', 1], burn: ['burns as fine powder', 0.45], oxide: ['rusts readily', 1, 's8'],
  },
  lead: {
    push: ['pushes copper out', 1], burn: ['will not burn', 0], oxide: ['greys over and stops', 0.5, 'labelMuted'],
  },
  copper: {
    push: ['pushes silver out', 1], burn: ['will not burn', 0], oxide: ['greens very slowly', 0.3, 's3'],
  },
  silver: {
    push: ['pushes nothing out', 0], burn: ['will not burn', 0], oxide: ['barely tarnishes', 0.12, 'labelMuted'],
  },
};
const CELLS = [
  { x: 320, y: 96, h: 104, v: '1.5 V', note: 'zinc + manganese dioxide' },
  { x: 320, y: 212, h: 104, v: '1.0 V', note: 'zinc + copper' },
  { x: 320, y: 328, h: 104, v: '12 V', note: '6 lead cells in a row' },
];

export class BuildABatterySceneRankLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - one fall per pair chosen
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;      // the stub gives this preset no Lens card
  static ARIA_LABEL =
    'The reactivity ladder, top to bottom: magnesium at 2.7 volts, zinc 1.1, iron 0.8, lead 0.5, copper 0 ' +
    'and silver minus 0.5. An electron falls from the higher metal to the lower and the drop in volts is the ' +
    'gap between the two rungs, so magnesium against silver is the steepest at 3.2 volts and copper against ' +
    'silver the shallowest at half a volt. Choosing a metal names what that metal does: the four above copper ' +
    'push copper out of its compound, copper pushes silver out, silver pushes nothing out; the top of the ' +
    'ladder burns, the bottom will not, and iron rusts while silver barely tarnishes. A torch AA cell is 1.5 ' +
    'volts, and its partner is a manganese dioxide electrode rather than a rung on this ladder. A lemon cell ' +
    'about 1 volt is too little to light a lamp, and a car battery is six lead cells, 12 volts.';

  static CONTROLS = [
    {
      type: 'select', id: 'drop', label: 'The drop:',
      options: DROPS.map((d) => ({ value: d.id, label: `${d.a} over ${d.b}` })),
    },
    { type: 'select', id: 'metal', label: 'The metal:', options: METAL_OPTIONS },
    { type: 'button', id: 'again', label: 'Fall it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._drop = DROPS[0].id;
    this._metal = 'magnesium';
    this._fallT = 0;
  }

  // -- Beats -------------------------------------------------------------------
  enter(stage) {
    this._fallT = 0;
    // the chosen pair belongs to the fall beats only: reset it on every beat, so a
    // fast walk cannot arrive with the last fall's pair still selected
    this._drop = DROPS[0].id;
    if (stage === S_FALL) this._drop = DROPS[1].id;
    if (stage === S_RUNGS) this._metal = 'magnesium';
    if (stage === S_SENTENCE) this.celebrate(300, 200, 30);
  }

  // -- Controls ----------------------------------------------------------------
  isControlHidden(id) {
    if (id === 'drop') return this.stage !== S_FALL && this.stage !== S_SENTENCE;
    if (id === 'metal') return this.stage !== S_RUNGS;
    if (id === 'again') return this.stage !== S_FALL && this.stage !== S_SENTENCE;
    return true;
  }

  isControlDisabled() { return this.busy(); }

  getControlValue(id) {
    if (id === 'drop') return this._drop;
    if (id === 'metal') return this._metal;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'drop') { this._drop = value; this._fallT = 0; }
    else if (id === 'metal') this._metal = value;
    else if (id === 'again') this._fallT = 0;
    this.requestUiUpdate?.();
  }

  /** The chosen pair, the steeper metal first. */
  _dropPair() {
    const d = DROPS.find((x) => x.id === this._drop) || DROPS[0];
    const ha = metalById(d.a).h, hb = metalById(d.b).h;
    return ha >= hb ? d : { id: d.id, a: d.b, b: d.a };
  }

  // -- Frame --------------------------------------------------------------------
  update(d) {
    if (this._fallT < FALL_S) this._fallT += d;
  }

  busy() {
    return (this.stage === S_FALL || this.stage === S_SENTENCE) && this._fallT < FALL_S;
  }

  // -- Drawing ------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 30, 282, 500);
    this._ladder(ctx, c, t);
    this._panel(ctx, c, t);
    drawKabir(ctx, c, 108, 500, 0.72, this._mood(), t);
  }

  _mood() {
    if (this.stage === S_CELLS) return 'think';
    if (this.stage === S_SENTENCE) return 'proud';
    return 'think';
  }

  _ladder(ctx, c, t) {
    drawLadderFrame(ctx, c, {
      x0: LAD.x0, x1: LAD.x1, yTop: LAD.yTop, yPerV: LAD.yPerV, labelX: LAD.labelX,
    });
    const hi = this.stage === S_RUNGS ? this._metal : null;
    // the rungs only stagger in on the beat that builds them; after that they are
    // simply the ladder, already standing.
    METALS.forEach((m, i) => {
      const q = this.stage === S_HEIGHTS ? popAt(this.age, 0.15 + i * 0.16) : { alpha: 1 };
      if (!q) return;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      drawRungMark(ctx, c, {
        y: ladderY(m.h, LAD.yTop, LAD.yPerV), id: m.id, swatchX: LAD.swatchX,
        nameX: LAD.nameX, valX: LAD.valX, hi: m.id === hi,
      });
      ctx.restore();
    });
    if (this.stage === S_FALL || this.stage === S_SENTENCE) this._fall(ctx, c, t);
  }

  /** An electron sliding down the chosen drop, with the drop bracketed. */
  _fall(ctx, c, t) {
    const d = this._dropPair();
    const ya = ladderY(metalById(d.a).h, LAD.yTop, LAD.yPerV);
    const yb = ladderY(metalById(d.b).h, LAD.yTop, LAD.yPerV);
    const u = Math.max(0, Math.min(1, this._fallT / FALL_S));
    const ease = u * u * (3 - 2 * u);
    const y = ya + (yb - ya) * ease;
    const ex = 180 + Math.sin(ease * 3.1) * 5;
    // the path it takes
    ctx.beginPath();
    ctx.moveTo(ex, ya);
    ctx.lineTo(ex, yb);
    ctx.strokeStyle = alpha(c.accent, 0.35);
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    drawGapMark(ctx, c, { x: LAD.bracketX, yA: ya, yB: yb, yPerV: LAD.yPerV });
    // the electron itself, with a short trail
    for (let i = 1; i <= 3; i++) {
      const uu = Math.max(0, ease - i * 0.045);
      const ty = ya + (yb - ya) * (uu * uu * (3 - 2 * uu));
      ellipse(ctx, ex, ty, 7 - i, 7 - i);
      ctx.fillStyle = alpha(c.s1, 0.16 * (4 - i));
      ctx.fill();
    }
    ellipse(ctx, ex, y + 2.5, 8, 8);
    ctx.fillStyle = darken(c.s1, 0.4);
    ctx.fill();
    ellipse(ctx, ex, y, 8, 8);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ellipse(ctx, ex - 2.5, y - 2.5, 2.6, 2.2, -0.5);
    ctx.fillStyle = lighten(c.s1, 0.7);
    ctx.fill();
  }

  /** The right-hand panel: what this paragraph is about. */
  _panel(ctx, c, t) {
    if (this.stage === S_HEIGHTS) this._panelHeights(ctx, c);
    else if (this.stage === S_FALL) this._panelFall(ctx, c, t);
    else if (this.stage === S_RUNGS) this._panelRungs(ctx, c, t);
    else if (this.stage === S_SENTENCE) this._panelSentence(ctx, c, t);
    else this._panelCells(ctx, c, t);
  }

  /** Fifteen readings, one per pair, arriving in ladder order. */
  _panelHeights(ctx, c) {
    pill(ctx, c, 'all fifteen readings', 344, 62, { bg: c.accent, size: 15, align: 'left' });
    for (let i = 0; i < PAIRS.length; i++) {
      const a = Math.max(0, Math.min(1, (this.age - 0.4 - i * 0.13) / 0.3));
      if (a <= 0) continue;
      const [hi, lo] = PAIRS[i];
      const y = 96 + i * 26;
      ctx.save();
      ctx.globalAlpha *= a;
      rr(ctx, PANEL.x, y, PANEL.w, 22, 7);
      ctx.fillStyle = i % 2 ? mix(c.bgSurface, c.stroke, 0.16) : mix(c.bgSurface, c.stroke, 0.08);
      ctx.fill();
      ellipse(ctx, PANEL.x + 14, y + 11, 6, 6);
      ctx.fillStyle = metalColour(c, metalById(hi));
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(pairName(hi, lo), PANEL.x + 26, y + 12);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15, true);
      ctx.textAlign = 'right';
      ctx.fillText(`${fmtVolts(gap(hi, lo))} V`, PANEL.x + PANEL.w - 10, y + 12);
      ctx.restore();
    }
  }

  /** The drop, the volts it is worth, and how steep it is beside the steepest. */
  _panelFall(ctx, c, t) {
    const d = this._dropPair();
    const v = gap(d.a, d.b);
    drawCard(ctx, c, PANEL.x, 84, PANEL.w, 236);
    pill(ctx, c, 'the fall', PANEL.x + 20, 104, { bg: c.labelMuted, size: 14, align: 'left' });
    // every fillText re-asserts its own align: the headless draw check has no
    // save/restore, so a chip's centred alignment would otherwise leak forwards.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.fillText(pairName(d.a, d.b), PANEL.x + 20, 140);
    ctx.font = font(c, 800, 44, true);
    ctx.fillText(`${fmtVolts(v)}`, PANEL.x + 20, 184);
    const nw = ctx.measureText(`${fmtVolts(v)}`).width;
    ctx.font = font(c, 800, 18);
    ctx.fillText('V', PANEL.x + 26 + nw, 188);
    pill(ctx, c, 'steepness', PANEL.x + 20, 234, { bg: c.s2, size: 14, align: 'left' });
    const bx = PANEL.x + 20, bw = PANEL.w - 40, by = 262;
    rr(ctx, bx, by, bw, 14, 7);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3);
    ctx.fill();
    rr(ctx, bx, by, Math.max(16, bw * (v / MAX_GAP)), 14, 7);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText(`steepest: ${fmtVolts(MAX_GAP)} V`, bx, 300);
    pill(ctx, c, this._dropHint(c), PANEL.x + PANEL.w / 2, 352, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
  }

  _dropHint(c) {
    const d = this._dropPair();
    const v = gap(d.a, d.b);
    if (v >= 3) return 'the steepest drop';
    if (v >= 1) return 'a middling drop';
    return 'the shallowest drop';
  }

  /** The three things a higher metal does, each one a fact about this metal. */
  _panelRungs(ctx, c, t) {
    const m = metalById(this._metal);
    const strength = (m.h + 0.5) / MAX_GAP;
    const rank = METALS.findIndex((x) => x.id === m.id) + 1;
    const facts = RUNG_FACTS[m.id];
    pill(ctx, c, `${m.name}: rung ${rank} of 6`, PANEL.x + PANEL.w / 2, 62, { bg: c.accent, size: 15 });
    for (let i = 0; i < RUNGS.length; i++) {
      const [label, w, ox] = facts[RUNGS[i]];
      const y = 86 + i * 128;
      const q = popAt(this.age, 0.1 + i * 0.22);
      if (!q) continue;
      drawCard(ctx, c, PANEL.x, y, PANEL.w, 116, q.alpha);
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      this._mark(ctx, c, RUNGS[i], PANEL.x + 76, y + 58, strength * w, w, ox, t);
      ctx.restore();
      pill(ctx, c, label, PANEL.x + 236, y + 58, { bg: w > 0 ? c.good : c.labelMuted, size: 15, ...q });
    }
  }

  /**
   * One mark, drawn bigger the higher its metal sits and only drawn at all when
   * that metal does it: s is the mark's size, w the metal's weight for it.
   */
  _mark(ctx, c, key, x, y, s, w, ox, t) {
    const col = metalColour(c, metalById(this._metal));
    if (key === 'push') {
      drawBeaker(ctx, c, { x, y: y + 34, w: 68, h: 54, tint: c.water });
      drawStrip(ctx, c, x - 8, y - 30, y + 26, this._metal, { w: 16, face: false, wet: y + 2 });
      if (w <= 0) return;              // nothing below it on the ladder to push out
      for (let i = 0; i < Math.round(1 + s * 5); i++) {
        const a = (i / 5) * Math.PI * 2 + t * 0.5;
        ellipse(ctx, x + 9 + Math.cos(a) * 19, y + 12 + Math.sin(a) * 11, 3.6, 3.6);
        ctx.fillStyle = c.s4;
        ctx.fill();
      }
      return;
    }
    rr(ctx, x - 9, y - 22, 18, 52, 6);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, x - 9, y - 22, 18, 49, 6);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x - 5, y - 18, 4, 34, 2);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
    if (key === 'burn') {
      if (w > 0) drawBurnMark(ctx, c, x, y - 24, 0.28 + 0.7 * s, t);
      return;
    }
    const oxCol = c[ox] || c.s8;
    for (let i = 0; i < Math.round(s * 7); i++) {
      const a = (i * 2.4) % 6.283;
      const r = 2.4 + (i % 2) * 1.2;
      ellipse(ctx, x + Math.cos(a) * 6, y - 16 + ((i * 13) % 38), r, r);
      ctx.fillStyle = oxCol;
      ctx.fill();
    }
  }

  /** The lesson's one sentence, as a picture. */
  _panelSentence(ctx, c, t) {
    const d = this._dropPair();
    const v = gap(d.a, d.b);
    const q = popAt(this.age, 0.2);
    drawCard(ctx, c, PANEL.x, 96, PANEL.w, 176, q ? q.alpha : 1);
    pill(ctx, c, 'the gap between two rungs', PANEL.x + PANEL.w / 2, 124, { bg: c.accent, size: 15, ...(q || {}) });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 40, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${fmtVolts(gap(d.a, d.b))} V`, PANEL.x + PANEL.w / 2, 178);
    ctx.font = font(c, 800, 16);
    ctx.fillText(`${fmtHeight(metalById(d.a).h)}  \u2192  ${fmtHeight(metalById(d.b).h)}`, PANEL.x + PANEL.w / 2, 222);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.fillText('the ladder it falls down', PANEL.x + PANEL.w / 2, 250);
    const nails = ['the ladder', 'the fall', 'the gap'];
    let px = PANEL.x + 24;
    for (let i = 0; i < nails.length; i++) {
      const r = popAt(this.age, 0.5 + i * 0.28);
      if (r) px += pill(ctx, c, nails[i], px, 316, { bg: c.good, size: 15, align: 'left', ...r }).w + 8;
    }
  }

  /** Three real cells: the torch, the lemon, the car. */
  _panelCells(ctx, c, t) {
    for (let i = 0; i < CELLS.length; i++) {
      const cell = CELLS[i];
      const q = popAt(this.age, 0.15 + i * 0.3);
      if (!q) continue;
      drawCard(ctx, c, cell.x, cell.y, cell.w, cell.h, q.alpha);
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      if (i === 0) {
        drawTorchCell(ctx, c, cell.x + 62, cell.y + 88, 0.86);
        this._cellText(ctx, c, cell, 'torch AA', t);
      } else if (i === 1) {
        drawNimbuCell(ctx, c, cell.x + 66, cell.y + 60, 0.8);
        // the chip and the lamp are written together, so they cannot drift apart
        drawLamp(ctx, c, cell.x + 120, cell.y + 52, 0, t);
        this._cellText(ctx, c, cell, 'lemon', t, 'lamp: dark');
      } else {
        drawCarBattery(ctx, c, cell.x + 76, cell.y + 80, 0.82);
        this._cellText(ctx, c, cell, 'car', t);
      }
      ctx.restore();
    }
  }

  _cellText(ctx, c, cell, name, t, extra) {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 16);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, cell.x + 132, cell.y + 30);
    ctx.font = font(c, 800, 28, true);
    ctx.fillText(cell.v, cell.x + 132, cell.y + 62);
    pill(ctx, c, cell.note, cell.x + 132, cell.y + 92, { bg: c.labelMuted, size: 13, align: 'left' });
    if (extra) pill(ctx, c, extra, cell.x + PANEL.w - 26, cell.y + 30, { bg: c.bad, size: 14, align: 'right' });
  }
}
