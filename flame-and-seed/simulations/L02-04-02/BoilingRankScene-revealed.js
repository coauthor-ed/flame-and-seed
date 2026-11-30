/**
 * BoilingRankScene-revealed - blk-l02-04-02-s03 (explain). The reveal, one
 * substance per beat: the structure is drawn big on the left and comes apart
 * when the box is heated past its own boiling point, while the ladder on the
 * right carries the real numbers and a marker climbs it. Heat it yourself with
 * the temperature dial, or press Boil it again and watch the run.
 *
 * Beats (splitSteps() counts 7, one per paragraph):
 *   0 Methane  - minus 162, dispersion forces only, the weakest stickiness.
 *   1 Water    - 100, four hydrogen bonds to a molecule, very high for its size.
 *   2 Salt     - about 1400, a checkerboard, every ion held by six neighbours.
 *   3 Iron     - about 2900, the metallic bond, ions in a sea.
 *   4 Diamond  - about 3500 before it comes apart, one giant covalent web.
 *   5 The rule - grip bars, headed strongest to weakest and read top to bottom,
 *                in the same order as the boiling points.
 *   6 The trap - water and diamond both "share", yet they are 3400 degrees
 *                apart: pulls between small molecules against bonds that run
 *                through the whole crystal.
 *
 * Canvas: the structure separates, the marker climbs, the bars grow. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, font, drawWall, drawShelf, drawCard, mix, lighten, darken } from '../shared/StoryKit.js';
import {
  SUBSTANCES, LAD, RevealModel, drawStructure, drawLadder, ladderMarks,
} from './BoilingRankKit.js';

const S_METHANE = 0, S_WATER = 1, S_SALT = 2, S_IRON = 3, S_DIAMOND = 4, S_RULE = 5, S_TRAP = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_METHANE, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_IRON, dwellMs: null }],
  [{ idx: S_DIAMOND, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_TRAP, dwellMs: null }],
];

const L = { x: 16, y: 56, w: 320, h: 420 };
const BOX = { x: 30, y: 140, w: 292, h: 212 };
const R = { x: 348, y: 56, w: 316, h: 420 };
const CARD = { x: 362, y: 114, w: 288, h: 70 };
const AX = { x: 400, top: 196, bot: 452 };
const PAST_Y = [372, 398];
const STATE_Y = 428;
const BOIL_Y = 460;

const yOf = (t) => AX.bot - (Math.max(LAD.tMin, Math.min(LAD.tMax, t)) - LAD.tMin)
  * (AX.bot - AX.top) / (LAD.tMax - LAD.tMin);

export class BoilingRankSceneRevealed extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The answer, one substance at a time. Methane boils at minus 162 degrees, on dispersion forces alone, so it is a ' +
    'gas everywhere on Earth. Water boils at 100 degrees, held by four hydrogen bonds a molecule. Salt boils at ' +
    'about 1400 degrees, iron at about 2900, and diamond does not boil at all: at about 3500 degrees the whole ' +
    'crystal web comes apart. Boiling point follows how strongly the particles are held together, so pulls between ' +
    'small molecules let them boil first, and bonds that run through the whole crystal boil last.';

  static CONTROLS = [
    { type: 'slider', id: 'temp', label: 'Temperature:', min: -250, max: 3600, step: 10, value: 20, suffix: ' \u00B0C' },
    { type: 'button', id: 'boil', label: 'Boil it again' },
    { type: 'button', id: 'ladder', label: 'Run the ladder again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new RevealModel();
    // Seconds since THIS run boiled, counted from the run, never from the clock:
    // a run belongs to its own launch, so the beat looks the same however long
    // the learner watched the beats before it.
    this._boilAge = -1;
    this._fired = false;
  }

  enter(stage) {
    this._m.reset(Math.min(stage, 4));
    this._boilAge = -1;
    this._fired = false;
    if (stage >= S_RULE) {
      this._m.sweepNames = true;      // the two closing beats read the ladder out
      this._m.temp = 0;
      this._m.goal = 0;
      this._m.running = false;
    } else {
      this._m.boil();                  // each substance's own run, on the beat
    }
  }

  isControlHidden(id) {
    if (id === 'ladder') return this.stage < S_RULE;
    if (id === 'temp' || id === 'boil') return this.stage >= S_RULE;
    return false;
  }
  isControlDisabled() { return this._m.busy(); }
  getControlValue(id) { return id === 'temp' ? Math.round(this._m.temp) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'temp') this._m.setTemp(value);
    else if (id === 'boil') { this._m.boil(); this._boilAge = -1; this._fired = false; }
    else if (id === 'ladder') { this._m.sweep(); this._boilAge = -1; this._fired = false; }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._m.step(d);
    if (this.stage >= S_RULE) return;
    if (!this._fired && this._m.boiled) {
      this._fired = true;
      this._boilAge = 0;
      this.celebrate(176, 250, 26);
    }
    if (this._boilAge >= 0) this._boilAge += d;
  }

  busy() { return this._m.busy(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 488);
    drawCard(ctx, c, L.x, L.y, L.w, L.h);
    if (this.stage <= S_DIAMOND) this.drawSubstance(ctx, c, t);
    else if (this.stage === S_RULE) this.drawGripBars(ctx, c);
    else this.drawTrap(ctx, c, t);
    this.drawLadderPanel(ctx, c);
  }

  // -- beats 0 to 4 ------------------------------------------------------------
  drawSubstance(ctx, c, t) {
    const m = this._m;
    const s = m.sub;
    pill(ctx, c, s.name, L.x + L.w / 2, 84, { bg: c[s.col], size: 18, display: true });
    const gp = popAt(this.age, 0.2);
    if (gp) pill(ctx, c, s.grip, L.x + L.w / 2, 114, { bg: c.raised, ink: c.label, size: 15, ...gp });

    drawCard(ctx, c, BOX.x, BOX.y, BOX.w, BOX.h);
    ctx.save();
    rr(ctx, BOX.x, BOX.y, BOX.w, BOX.h, 11);
    ctx.clip();
    drawStructure(ctx, c, s.id, BOX.x + BOX.w / 2, BOX.y + BOX.h / 2, 3.4, t, {
      k: m.k, faces: true, charges: s.id === 'water',
    });
    ctx.restore();

    // the chips for the lines the marker has already climbed past
    let px = L.x + 14;
    m.crossed.forEach((id, i) => {
      const p = popAt(this._boilAge, 0.15 * i);
      if (!p) return;
      if (i % 2 === 0) px = L.x + 14;
      px += pill(ctx, c, `past ${id}`, px, PAST_Y[Math.floor(i / 2)], { bg: c.s1, size: 14, align: 'left', ...p }).w + 8;
    });

    if (m.boiled) {
      const p = popAt(this._boilAge, 0);
      const word = m.cools ? 'condenses at' : 'comes apart at';
      if (p) pill(ctx, c, `${word} ${s.bp}`, L.x + L.w / 2, BOIL_Y, { bg: c.warning, size: 16, display: true, ...p });
    } else {
      pill(ctx, c, m.state, L.x + L.w / 2, STATE_Y, { bg: c.labelMuted, size: 15 });
    }
  }

  // -- beat 5 -----------------------------------------------------------------
  drawGripBars(ctx, c) {
    pill(ctx, c, 'grip, strongest to weakest', L.x + L.w / 2, 84, { bg: c.s2, size: 16, display: true });
    pill(ctx, c, 'what holds the particles', L.x + L.w / 2, 112, { bg: c.raised, ink: c.label, size: 15 });
    const rows = [...SUBSTANCES].sort((a, b) => a.hold - b.hold);
    rows.forEach((s, i) => {
      const y = 382 - i * 56;                 // weakest at the bottom, as on the ladder
      const p = popAt(this.age, 0.14 * i);
      if (!p) return;
      ctx.save();
      ctx.globalAlpha *= p.alpha;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16, true);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.name, 36, y - 9);
      pill(ctx, c, s.grip, 36, y + 11, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
      rr(ctx, 190, y - 11, 90, 22, 11);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
      ctx.fill();
      rr(ctx, 190, y - 11, Math.max(14, 90 * s.hold * p.scale), 22, 11);
      ctx.fillStyle = c[s.col];
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16, true);
      ctx.textAlign = 'right';
      ctx.fillText(String(s.bp), 326, y - 9);
      ctx.restore();
    });
  }

  // -- beat 6 -----------------------------------------------------------------
  drawTrap(ctx, c, t) {
    pill(ctx, c, 'the trap: share', L.x + L.w / 2, 84, { bg: c.warning, size: 16, display: true });

    // water: small molecules, held to each other but held only between them
    drawCard(ctx, c, 36, 110, 280, 146);
    pill(ctx, c, 'water', 52, 128, { bg: c.water, size: 15, align: 'left' });
    pill(ctx, c, '100', 300, 128, { bg: c.water, size: 15, display: true, align: 'right' });
    for (let i = 0; i < 3; i++) {
      const x = 78 + i * 74, y = 190 + (i % 2) * 10;
      drawStructure(ctx, c, 'water', x, y, 1.05, t, { charges: false });
      if (i < 2) {
        ctx.save();
        ctx.strokeStyle = lighten(c.stroke, 0.35);
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(x + 27, y - 5);
        ctx.lineTo(x + 45, y + 7);
        ctx.stroke();
        ctx.restore();
      }
    }
    pill(ctx, c, 'pulls between them', 176, 238, { bg: c.raised, ink: c.label, size: 14 });

    // diamond: one web the size of the crystal
    drawCard(ctx, c, 36, 272, 280, 152);
    pill(ctx, c, 'diamond', 52, 290, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, '3500', 300, 290, { bg: c.s5, size: 15, display: true, align: 'right' });
    drawStructure(ctx, c, 'diamond', 176, 350, 3.4, t, { faces: false });
    pill(ctx, c, 'one web, no end', 176, 408, { bg: c.raised, ink: c.label, size: 14 });

    const p = popAt(this.age, 0.5);
    if (p) pill(ctx, c, '3400 degrees apart', 176, 450, { bg: c.warning, size: 16, display: true, ...p });
  }

  // -- the ladder, every beat ---------------------------------------------------
  drawLadderPanel(ctx, c) {
    const m = this._m;
    drawCard(ctx, c, R.x, R.y, R.w, R.h);
    pill(ctx, c, 'boiling point, C', R.x + R.w / 2, R.y + 22, { bg: c.s2, size: 15 });

    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    const near = m.sweepNames ? m.nearest() : null;
    const big = near ?? m.sub;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText(near ? 'the next line' : 'boils at', CARD.x + 16, CARD.y + 18);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 30, true);
    ctx.fillText(`${big.bp} C`, CARD.x + 16, CARD.y + 46);
    pill(ctx, c, near ? `${near.name} line` : m.state, CARD.x + CARD.w - 12, CARD.y + CARD.h / 2,
      { bg: near ? c[near.col] : c.labelMuted, size: 15, align: 'right' });

    const marks = ladderMarks(yOf).map((k) => ({ ...k, hot: this.stage <= S_DIAMOND && k.sub.id === m.sub.id }));
    drawLadder(ctx, c, { y0: AX.top, y1: AX.bot, axisX: AX.x, degX: 380, chipX: 418, numX: 648, marks });

    // the mark for the temperature in the box, and its chip
    const my = yOf(m.temp);
    const ink = m.sweepNames ? c.warning : c.accent;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(AX.x, my);
    ctx.lineTo(404, my);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(AX.x, my, 9, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(AX.x, my, 14, 0, Math.PI * 2);
    ctx.strokeStyle = darken(ink, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}
