/**
 * SolubilityDialScene-labelled - blk-l03-05-02-s04 (explain). One beat per
 * paragraph: the solubility curve of one solute on a chart with the learner's
 * own marker riding it, a glass beside it that fills and empties as they move
 * the dial, and the paragraph's own claim as a chip. The last beat puts a solid
 * and a gas on the same chart, each to its own scale, so the two directions can
 * be read against each other in one look.
 *
 * Beats (splitSteps() counts 5):
 *   0 Saturated  - sugar at 5 C and salt at 5 C, both with a pile on the floor.
 *   1 Warmer     - a solid holds more when warmer; cool it and the extra comes
 *                  back out as crystals. "Let it cool" replays the whole fall.
 *   2 The gas    - the curve the other way, and the pond: fish crowd the cold
 *                  end and gasp in the warm, still water.
 *   3 Molarity   - a litre of sea water, 29 g of salt, half a mole, half a molar.
 *   4 Both ways  - solid up, gas down, on one chart, and the two takeaways.
 *
 * Canvas: the curve, the marker, the jiggling glass, the bubbles and the fish
 * are all motion; the claim stays in the slide, so the canvas only names it.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, font, alpha, mix, darken, lighten, ellipse, rr } from '../shared/StoryKit.js';
import {
  SOLUTES, MiniGlass, CHART, COL, CHART_T0, CHART_T1, CHART_STEP, Cutaway,
  capacity, curveRange, curvePoints, fmtNum, shortName, soluteCol, isSolid,
  soluteOptions, drawGlass,
} from './SolubilityKit.js';
import { drawFish, drawPond } from './FizzyKit.js';

const S_SAT = 0, S_WARM = 1, S_GAS = 2, S_MOLAR = 3, S_BOTH = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_SAT, dwellMs: null }],
  [{ idx: S_WARM, dwellMs: null }],
  [{ idx: S_GAS, dwellMs: null }],
  [{ idx: S_MOLAR, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
];
/** What the glass holds and how warm it is when the learner lands on the beat. */
const BEAT_SETUP = {
  [S_SAT]: { k: 'sugar', C: 5, sat: 60 },
  [S_WARM]: { k: 'sugar', C: 60 },
  [S_GAS]: { k: 'co2', C: 5 },
  [S_MOLAR]: { k: 'salt', C: 25 },
  [S_BOTH]: { k: 'sugar', C: 30 },
};
const GLASS = { x0: 490, x1: 610, top: 202, bot: 312, waterY: 266 };
const NAIL_S = 1.6;                 // how long the last beat's chips take to land

export class SolubilityDialSceneLabelled extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A chart of how much water holds at each temperature, with a marker the learner moves. Sugar rises from ' +
    '179 grams per 100 grams of water at 0 degrees to 367 at 80, so warm water takes more: a saturated ' +
    'sugar solution holds 188 grams in cold water at 5 degrees, and 211 at room. Salt is the exception: ' +
    '36 grams at every temperature, so it barely changes. Carbon dioxide falls the other way, from 3.3 grams per litre in ice ' +
    'water to 0.4 in boiling water, so a cold drink keeps its fizz and fish gasp in a warm still pond. A ' +
    'litre of sea water holds 29 grams of salt, which is half a mole, so sea water is half a molar. Warm ' +
    'water dissolves more solid and less gas, and a solution that can take no more is saturated.';

  static CONTROLS = [
    { type: 'select', id: 'solute', label: 'Solute:', options: soluteOptions() },
    { type: 'slider', id: 'temp', label: 'Water at', min: CHART_T0, max: CHART_T1, step: CHART_STEP, value: 5, suffix: ' °C' },
    { type: 'button', id: 'cool', label: 'Let it cool' },
  ];

  constructor(container, config) {
    super(container, config);
    this._mg = new MiniGlass();
    this._cw = new Cutaway(GLASS, 23);
    this._shownT = 5;
    this._nail = -1;
    this._fired = false;
  }

  enter(stage) {
    const setup = BEAT_SETUP[stage] ?? BEAT_SETUP[S_SAT];
    this._mg.set(setup.k, setup.C, setup.sat ?? null);
    this._shownT = setup.C;
    this._nail = stage === S_BOTH ? 0 : -1;
    this._fired = false;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlDisabled() { return this._mg.busy; }

  getControlValue(id) {
    if (id === 'solute') return this._mg.solute;
    if (id === 'temp') return this._mg.T;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'solute') this._mg.set(value, this._mg.T, this._mg.satT);
    else if (id === 'temp') this._mg.setT(Math.max(CHART_T0, Math.min(CHART_T1, Number(value) || 0)));
    else if (id === 'cool') this._mg.coolTo(5);
    this.requestUiUpdate?.();
  }

  /** Tap the chart to put the marker there; tap the glass to let it cool. */
  pointerUp(p) {
    if (this._mg.busy) return;
    if (p.x > GLASS.x0 - 24 && p.x < GLASS.x1 + 24 && p.y > GLASS.top - 20 && p.y < GLASS.bot + 12) {
      this._mg.coolTo(5);
      return;
    }
    if (p.x > CHART.px0 && p.x < CHART.px1 && p.y > CHART.py0 && p.y < CHART.py1) {
      const u = (p.x - CHART.px0) / (CHART.px1 - CHART.px0);
      const C = Math.round((CHART_T0 + u * (CHART_T1 - CHART_T0)) / CHART_STEP) * CHART_STEP;
      this._mg.setT(Math.max(CHART_T0, Math.min(CHART_T1, C)));
    }
  }

  // -- Frame ------------------------------------------------------------------

  update(d) {
    this._mg.step(d);
    // Every number on the canvas is read off the settled temperature, never off
    // one that is still easing: a value that redrew each frame is a different
    // label in the same place.
    if (!this._mg.busy) this._shownT = this._mg.T;
    if (this._nail >= 0) {
      this._nail = Math.min(NAIL_S, this._nail + d);
      if (this._nail > 0.5 && !this._fired) { this._fired = true; this.celebrate(220, 250, 32); }
    }
  }

  busy() { return this._mg.busy || (this._nail >= 0 && this._nail < NAIL_S); }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._chart(ctx, c, t);
    this._valueCard(ctx, c);
    if (this.stage === S_MOLAR) this._molarCard(ctx, c, t);
    else if (this.stage === S_GAS) this._pondCard(ctx, c, t);
    else this._glassCard(ctx, c, t);
    this._claimCard(ctx, c);
  }

  // -- The chart --------------------------------------------------------------

  _both() { return this.stage === S_BOTH; }

  _chart(ctx, c, t) {
    const K = CHART;
    const mg = this._mg;
    drawCard(ctx, c, K.x, K.y, K.w, K.h);
    if (this._both()) {
      pill(ctx, c, 'solids', K.x + 14, K.y + 24, { bg: c.s2, size: 14, align: 'left' });
      pill(ctx, c, 'gases', K.x + 108, K.y + 24, { bg: c.s6, size: 14, align: 'left' });
    } else {
      pill(ctx, c, shortName(mg.solute), K.x + 14, K.y + 24, { bg: soluteCol(c, mg.solute), size: 14, align: 'left' });
    }
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(this._both() ? 'each to its own scale' : `up to ${fmtNum(mg.solute, curveRange(mg.solute).hi)} ${SOLUTES[mg.solute].unit}`,
      K.x + K.w - 14, K.y + 24);
    ctx.textAlign = 'left';

    // A soft inset panel, so the empty half of the plot is still a surface.
    rr(ctx, K.px0 - 10, K.py0 - 10, K.px1 - K.px0 + 20, K.py1 - K.py0 + 20, 10);
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.45);
    ctx.fill();
    ctx.beginPath();
    for (let i = 1; i <= 3; i += 1) {
      const y = K.py1 - ((K.py1 - K.py0) * i) / 4;
      ctx.moveTo(K.px0, y); ctx.lineTo(K.px1, y);
    }
    for (let dgt = 0; dgt <= CHART_T1; dgt += 20) {
      const x = K.px0 + (dgt / CHART_T1) * (K.px1 - K.px0);
      ctx.moveTo(x, K.py0); ctx.lineTo(x, K.py1);
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.5);
    ctx.stroke();
    // The panel above left its fill live; the axis ink has to be set again.
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(`${CHART_T0} \u00b0C`, K.px0, K.py1 + 18);
    ctx.textAlign = 'center';
    ctx.fillText('40 \u00b0C', (K.px0 + K.px1) / 2, K.py1 + 18);
    ctx.textAlign = 'right';
    ctx.fillText(`${CHART_T1} \u00b0C`, K.px1, K.py1 + 18);

    if (this._both()) {
      this._curve(ctx, c, 'sugar', true);
      this._curve(ctx, c, 'co2', true);
      this._bead(ctx, c, 'sugar', 'sugar', t);
      this._bead(ctx, c, 'co2', 'CO2', t);
    } else {
      this._curve(ctx, c, mg.solute);
      this._bead(ctx, c, mg.solute, null, t);
    }
    const mx = K.px0 + (this._shownT / CHART_T1) * (K.px1 - K.px0);
    pill(ctx, c, `${Math.round(this._shownT)} \u00b0C`, mx, K.py1 + 42, { bg: c.accent, size: 15 });
  }

  /**
   * One saturation curve, on an axis that starts at zero: that is what makes
   * salt's line look flat and sugar's look as if it climbs, rather than both
   * being stretched to fill the card.
   */
  _curve(ctx, c, k) {
    const K = CHART;
    const hi = curveRange(k).hi;
    const col = soluteCol(c, k);
    const yAt = (v) => K.py1 - (v / hi) * (K.py1 - K.py0);
    const pts = curvePoints(k).map(([deg, v]) => [K.px0 + (deg / CHART_T1) * (K.px1 - K.px0), yAt(v)]);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const [wid, shade, dy] of [[7, darken(col, 0.4), 3], [4, col, 0]]) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)));
      ctx.lineWidth = wid;
      ctx.strokeStyle = shade;
      ctx.stroke();
    }
    const [ex, ey] = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(ex, ey, 5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }

  /** The marker bead on one curve, at the water's own temperature. */
  _bead(ctx, c, k, name, t) {
    const K = CHART;
    const mg = this._mg;
    const hi = curveRange(k).hi;
    const y = K.py1 - (capacity(k, mg.T) / hi) * (K.py1 - K.py0);
    const x = K.px0 + (mg.T / CHART_T1) * (K.px1 - K.px0);
    const col = soluteCol(c, k);
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(col, 0.7);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, K.py1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y + 3, 10, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, x - 3.4, y - 3.6, 3.4, 2, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
    ctx.restore();
    if (name) pill(ctx, c, name, x, y - 22, { bg: col, size: 14 });
  }

  // -- The three cards on the right -------------------------------------------

  _valueCard(ctx, c) {
    const b = COL.val;
    const cx = COL.x + COL.w / 2;
    drawCard(ctx, c, COL.x, b[0], COL.w, b[1] - b[0]);
    if (this._both()) {
      pill(ctx, c, 'more solid when warm', cx, b[0] + 38, { bg: c.good, size: 15 });
      pill(ctx, c, 'less gas when warm', cx, b[0] + 86, { bg: c.s7, size: 15 });
      return;
    }
    const k = this._mg.solute;
    const molar = this.stage === S_MOLAR;
    pill(ctx, c, molar ? 'sea water' : `holds at ${Math.round(this._shownT)} \u00b0C`,
      COL.x + 12, b[0] + 22, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(molar ? '0.5' : fmtNum(k, capacity(k, this._shownT)), cx, b[0] + 62);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText(molar ? 'moles per litre' : SOLUTES[k].per, cx, b[0] + 92);
  }

  _glassCard(ctx, c, t) {
    const b = COL.glass;
    const mg = this._mg;
    drawCard(ctx, c, COL.x, b[0], COL.w, b[1] - b[0]);
    drawGlass(ctx, c, GLASS, this._cw, {
      solute: mg.solute, T: mg.T, dissolved: mg.dissolved,
      undissolved: mg.shownExcess, inAir: mg.shownExcess, bubbles: mg.bubbles, t,
    });
    const piled = mg.shownExcess > 0.4;
    pill(ctx, c, isSolid(mg.solute) ? (piled ? 'crystals on the floor' : 'all dissolved') : (piled ? 'gas in the air' : 'all in the water'),
      COL.x + COL.w / 2, b[1] - 16, { bg: piled ? c.s5 : c.good, size: 14 });
  }

  _pondCard(ctx, c, t) {
    const b = COL.glass;
    const mg = this._mg;
    drawCard(ctx, c, COL.x, b[0], COL.w, b[1] - b[0]);
    const box = { x: COL.x + 12, y: b[0] + 6, w: COL.w - 24, h: 84 };
    drawPond(ctx, c, box);
    // Two fish jostling at the cold end, one hanging at the surface in the
    // warm: the whole of the paragraph's fish in one picture.
    for (let i = 0; i < 2; i += 1) {
      const jx = box.x + box.w - 56 + i * 25 + Math.sin(t * 3.4 + i * 2) * 2.5;
      drawFish(ctx, c, jx, box.y + 58 + (i % 2) * 7, 0.58, c.s5, 'calm', t + i * 1.4);
    }
    drawFish(ctx, c, box.x + 46, box.y + 40, 0.66, c.s5, 'gasping', t);
    // Bubbles at the surface, one for every amount of gas that has left.
    const n = Math.min(8, Math.round(mg.shownExcess / SOLUTES[mg.solute].dot));
    for (let i = 0; i < n; i += 1) {
      const u = (t * 0.9 + i / Math.max(1, n)) % 1;
      ctx.beginPath();
      ctx.arc(box.x + 60 + ((i * 29) % (box.w - 70)), box.y + 30 - u * 7, 2.2 + (i % 2), 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(c.glass, 0.8), 0.9 * Math.sin(u * Math.PI));
      ctx.fill();
    }
    pill(ctx, c, 'warm end', box.x + 40, b[0] + 108, { bg: c.warning, size: 14, ink: c.bgDeep });
    pill(ctx, c, 'cold end', box.x + box.w - 44, b[0] + 108, { bg: c.s1, size: 14 });
    pill(ctx, c, 'gasping', COL.x + 64, b[1] - 18, { bg: c.bad, size: 14 });
    pill(ctx, c, 'crowded', COL.x + COL.w - 62, b[1] - 18, { bg: c.good, size: 14 });
  }

  _molarCard(ctx, c, t) {
    const b = COL.glass;
    drawCard(ctx, c, COL.x, b[0], COL.w, b[1] - b[0]);
    const fx = 492, fy = b[0] + 92;
    const outline = () => {
      ctx.beginPath();
      ctx.moveTo(fx - 20, fy - 78);
      ctx.lineTo(fx - 20, fy - 50);
      ctx.lineTo(fx - 44, fy);
      ctx.quadraticCurveTo(fx - 48, fy + 8, fx - 36, fy + 8);
      ctx.lineTo(fx + 36, fy + 8);
      ctx.quadraticCurveTo(fx + 48, fy + 8, fx + 44, fy);
      ctx.lineTo(fx + 20, fy - 50);
      ctx.lineTo(fx + 20, fy - 78);
      ctx.closePath();
    };
    outline();
    ctx.fillStyle = mix(c.glass, c.bgSurface, 0.35);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(fx - 34, fy - 24);
    ctx.lineTo(fx + 34, fy - 24);
    ctx.lineTo(fx + 44, fy);
    ctx.quadraticCurveTo(fx + 48, fy + 8, fx + 36, fy + 8);
    ctx.lineTo(fx - 36, fy + 8);
    ctx.quadraticCurveTo(fx - 48, fy + 8, fx - 44, fy);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.4);
    ctx.fillRect(fx - 50, fy - 26, 100, 36);
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.arc(fx - 26 + ((i * 29) % 54) + Math.sin(t * 1.6 + i) * 1.5, fy - 15 + ((i * 17) % 18), 3.2, 0, Math.PI * 2);
      ctx.fillStyle = c.s4;
      ctx.fill();
    }
    ctx.restore();
    outline();
    ctx.lineWidth = 3;
    ctx.strokeStyle = alpha(c.glass, 0.9);
    ctx.stroke();
    pill(ctx, c, '1 litre', fx, fy + 24, { bg: c.accent, size: 15 });
    const rx = 552;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText('in a litre:', rx, b[0] + 26);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 20, true);
    ctx.fillText('29 g salt', rx, b[0] + 58);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText('which is', rx, b[0] + 86);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 20, true);
    ctx.fillText('0.5 mol', rx, b[0] + 116);
  }

  _claimCard(ctx, c) {
    const b = COL.claim;
    const cx = COL.x + COL.w / 2;
    drawCard(ctx, c, COL.x, b[0], COL.w, b[1] - b[0]);
    this._chips(c).forEach((ch, i) => {
      const y = b[0] + 24 + i * 30;
      const pop = this._nail >= 0 ? popAt(this._nail, 0.15 + i * 0.25) : null;
      pill(ctx, c, ch.text, cx, y, { bg: ch.bg, size: 14, ...(pop ?? {}) });
    });
  }

  /** The paragraph's own claim, as two short labels. */
  _chips(c) {
    const mg = this._mg;
    const bg = mg.solute === 'sugar' ? c.good : mg.solute === 'salt' ? c.s5 : c.s1;
    const note = { text: mg.note(), bg };
    switch (this.stage) {
      case S_SAT: {
        const other = mg.solute === 'salt' ? 'sugar' : 'salt';
        return [
          { text: `${shortName(other)} ${fmtNum(other, capacity(other, this._shownT))} ${SOLUTES[other].unit}`, bg: soluteCol(c, other) },
          { text: 'saturated', bg: c.labelMuted },
        ];
      }
      case S_WARM: {
        const piled = mg.shownExcess > 0.4;
        return [note, { text: piled ? 'the extra came back' : 'the pile went in', bg: piled ? c.s5 : c.good }];
      }
      case S_GAS:
        return [note, { text: 'cold keeps the fizz', bg: c.s5 }];
      case S_MOLAR:
        return [{ text: 'moles per litre', bg: c.s5 }, { text: 'a concentration', bg: c.labelMuted }];
      default:
        return [{ text: 'saturated', bg: c.labelMuted }, { text: 'molarity', bg: c.labelMuted }];
    }
  }
}
