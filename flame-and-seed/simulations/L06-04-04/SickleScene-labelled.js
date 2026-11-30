/**
 * SickleScene-labelled - blk-l06-04-04-s04 (explain). The paragraph beside the
 * scene, one beat at a time: the carrier, the one letter, the mechanism that turns
 * a patch into rods and rods into sickles, the millions who carry it, and the two
 * sentences the slide ends on.
 *
 * Beats (splitSteps() counts 4):
 *   0 Carrier - haemoglobin as four chains, each with an iron-holding ring, and
 *               the one letter on codon six: GAG to GUG, glutamate to valine.
 *               Tap either bead in the side panel to put it on.
 *   1 Mechanism - a nine-second chain of events, replayable: the fold holds, the
 *               iron ring carries four oxygens, oxygen goes low, a pocket opens
 *               on the next copy and the patch fits it, the copies inside each
 *               cell chain into rods, the discs bend
 *               into crescents, and the sickled cells jam the narrow point.
 *   2 Millions - the carriers. Press How many and the changed copies light up.
 *   3 Nails   - a disc beside a sickle, and the four tags the slide ends on.
 *
 * Canvas: the chain rearranges, the cells flow, sickle and jam; labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, mix, drawCard, drawWall, drawShelf, popAt, leader, chevron,
  clsCol, drawBeadChar, drawCell, drawChainPanel, drawVesselPanel,
  drawMiniChain, drawCodon, Hemo, Vessel, Seq, beadOf,
  LAY_L, VES_L, SIXTH,
} from './SickleKit.js';

const S_CARRIER = 0, S_MECH = 1, S_MANY = 2, S_NAIL = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_CARRIER, dwellMs: null }],
  [{ idx: S_MECH, dwellMs: null }],
  [{ idx: S_MANY, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
];

/** The chain of events, one step per paragraph clause, in seconds. */
const STEPS = [
  { text: 'folds', col: 's5' },
  { text: 'carries o2', col: 'water' },
  { text: 'o2 low', col: 'warning' },
  { text: 'rods', col: 's2' },
  { text: 'sickle', col: 's6' },
  { text: 'jam', col: 'bad' },
];
const STEP_S = [1.2, 1.2, 1.6, 1.9, 1.9, 1.4];

/** The four tags the slide's last paragraph ends on. */
const NAILS = [
  { text: 'one letter: GAG \u2192 GUG', col: 'warning' },
  { text: 'minus to oily', col: 's2' },
  { text: 'low oxygen: rods', col: 'water' },
  { text: 'rods bend the cells', col: 's6' },
];

/** The carriers in band b2: a grid of flat chains, every fourth one changed. */
const CARRIERS = [];
for (let r = 0; r < 2; r++) {
  for (let i = 0; i < 17; i++) {
    const n = r * 17 + i;
    CARRIERS.push({ x: 42 + i * 35, y: 434 + r * 36, mutant: n % 4 === 1 });
  }
}
const CARRIER_TOTAL = CARRIERS.filter((q) => q.mutant).length;
const COUNT_S = 1.8;

export class SickleSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: the chain of events and the count are inside busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Haemoglobin drawn as four chains, each with an iron-holding ring, and the sixth codon of one chain changed ' +
    'from GAG to GUG so that a glutamate, a minus bead on the surface, becomes a valine, an oily bead. The fold ' +
    'still holds and the ring still carries four oxygens. The new oily patch sits on the surface. When oxygen goes ' +
    'low the ring lets it go, the protein changes shape, a pocket opens on the next copy and the patch fits into ' +
    'it, so the protein copies inside each red cell chain into stiff rods, the ' +
    'discs bend into crescents, and the sickled cells jam the narrow part of the vessel. Millions of people carry ' +
    'the changed spelling; why it has not disappeared is a later question.';

  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay it' },
    { type: 'button', id: 'count', label: 'How many?' },
  ];

  constructor(container, config) {
    super(container, config);
    this._hemo = new Hemo();
    this._vessel = new Vessel({ n: 7 });
    this._seq = new Seq(STEP_S);
    this._countOn = false;
    this._countT = 0;
    this._pop = -1;
  }

  async setup() {
    await super.setup();
    this._reset();
  }

  _reset() {
    this._hemo.reset();
    this._hemo.setCodon('GUG');
    this._vessel.reset();
    this._vessel.shut = 0;
    this._vessel.rods = 5;
    this._vessel.sickN = 7;
    this._vessel.drive(0, 0, 0);
    this._seq.reset();
    this._countOn = false;
    this._countT = 0;
    this._pop = -1;
  }

  // -- beats ----------------------------------------------------------------------------

  enter(stage) {
    this._reset();
    this._hemo.setO2(stage === S_CARRIER ? 'high' : 'low');
    if (stage === S_MECH) this._seq.start();
    if (stage === S_NAIL) this._pop = 0;
    this.requestUiUpdate?.();
  }

  // -- controls -------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'count') return this.stage !== S_MANY;
    return this.stage !== S_MECH && this.stage !== S_NAIL;
  }

  isControlDisabled(id) {
    if (id === 'count') return this._countOn && this._countT < COUNT_S;
    return this._seq.busy;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') this._seq.start();
    else if (id === 'count') { this._countOn = true; this._countT = 0; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_CARRIER) return;
    for (const [i, q] of [[0, { x: 430, y: 226 }], [1, { x: 560, y: 226 }]]) {
      if (Math.hypot(p.x - q.x, p.y - q.y) < 40) this._hemo.setCodon(i === 0 ? 'GAG' : 'GUG');
    }
  }

  // -- the frame -------------------------------------------------------------------------

  update(d) {
    this._hemo.step(d);
    if (this._seq.step(d) && this._pop < 0) this.celebrate(180, 240, 26);
    this._driveBlood();
    if (this._countOn) this._countT = Math.min(COUNT_S, this._countT + d);
    if (this._pop >= 0) this._pop = Math.min(1.6, this._pop + d);
  }

  /** The blood follows the chain of events rather than a clock of its own. */
  _driveBlood() {
    const v = this._vessel;
    if (this.stage === S_MECH) this._hemo.setO2(this._seq.at(2) > 0.5 ? 'low' : 'high');
    const rod = this._seq.at(3);
    const sick = this._seq.at(4);
    const jam = this._seq.at(5);
    v.drive(rod, sick, jam);
    v.pop = 0;
    v.broken = jam >= 1 ? 1 : 0;
  }

  busy() { return this._seq.busy || this._hemo.busy || (this._pop >= 0 && this._pop < 1.6)
    || (this._countOn && this._countT < COUNT_S); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 502);
    const silent = this.clock <= 0;
    if (!silent) {
      pill(ctx, c, TOP[this.stage], 16, 30, { bg: c.s5, size: 15, align: 'left' });
      pill(ctx, c, 'one letter', 664, 30, { bg: c.warning, size: 14, align: 'right' });
    }
    this._drawChain(ctx, c, t, silent);
    this._drawSide(ctx, c, t, silent);
    this._drawBand(ctx, c, t, silent);
  }

  // -- the protein -----------------------------------------------------------------------

  _drawChain(ctx, c, t, silent) {
    const box = LAY_L.chain;
    const h = this._hemo;
    const four = this.stage === S_CARRIER;
    let next = null;
    if (four) {
      drawChainPanel(ctx, c, box, {
        four: [
          { x: 110, y: 176, s: 0.5, mutant: false },
          { x: 250, y: 176, s: 0.5, mutant: true },
          { x: 110, y: 280, s: 0.5, mutant: false },
          { x: 250, y: 280, s: 0.5, mutant: false },
        ],
        loaded: true,
      });
    } else {
      next = drawChainPanel(ctx, c, box, {
        x: 180, y: 246, scale: 1.05, hemo: h, t, sel: SIXTH,
        haem: { x: 76, y: 190, r: 12 }, loaded: h.o2 !== 'low', next: true,
      });
    }
    if (silent) return;
    pill(ctx, c, four ? 'four chains' : 'one chain of four', box.x + 16, box.y + 20,
      { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, four ? 'one iron ring each' : (h.docked ? 'patch: fits' : 'patch: oily'),
      box.x + box.w - 16, box.y + 20,
      { bg: four ? c.water : (h.docked ? c.warning : c.s2), size: 14, align: 'right' });
    if (four) {
      pill(ctx, c, 'the sixth codon', 344, 236, { bg: c.warning, size: 14, align: 'right' });
      leader(ctx, 240, 224, 250, 200, c.warning, 0.9);
    } else {
      pill(ctx, c, 'the sixth bead', 164, 140, { bg: c.warning, size: 14 });
      leader(ctx, 222, 152, 234, 186, c.warning, 0.9);
      if (next) {
        pill(ctx, c, 'next copy', box.x + box.w - 12, 140, { bg: c.labelMuted, size: 14, align: 'right' });
      }
      pill(ctx, c, 'iron ring', box.x + 16, box.y + box.h - 20, { bg: c.water, size: 14, align: 'left' });
      leader(ctx, 66, box.y + box.h - 34, 74, 208, c.water, 0.7);
    }
  }

  // -- the side panel ---------------------------------------------------------------------

  _drawSide(ctx, c, t, silent) {
    const box = LAY_L.right;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    if (this.stage === S_CARRIER) this._sideCarrier(ctx, c, t);
    else if (this.stage === S_MECH) this._sideMech(ctx, c, t);
    else if (this.stage === S_MANY) this._sideMany(ctx, c, t);
    else this._sideNail(ctx, c, t);
    if (silent) return;
    pill(ctx, c, SIDE[this.stage], box.x + 16, box.y + 20, { bg: c.accent, size: 15, align: 'left' });
  }

  /** Beat 0: the two codons and the two beads they put on the chain. */
  _sideCarrier(ctx, c, t) {
    drawCodon(ctx, c, 398, 150, ['G', 'A', 'G'], { mid: 1 });
    drawCodon(ctx, c, 522, 150, ['G', 'U', 'G'], { mid: 1 });
    chevron(ctx, c, 502, 167, c.warning);
    for (const [i, q] of [[0, { x: 430, y: 226, r: 24, codon: 'GAG' }], [1, { x: 560, y: 226, r: 28, codon: 'GUG' }]]) {
      const bead = beadOf(q.codon);
      const on = this._hemo.codon === q.codon;
      drawBeadChar(ctx, c, q.x, q.y, q.r, {
        t, ph: i * 2, col: clsCol(c, bead.cls), face: true,
        charge: bead.cls === 'plus' ? 1 : bead.cls === 'minus' ? -1 : 0,
      });
      if (bead.cls === 'oily') this._patch(ctx, c, q.x + q.r * 0.7, q.y - q.r * 0.5, q.r);
      if (on) {
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.r + 9, 0, Math.PI * 2);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      pill(ctx, c, bead.name, q.x, 274, { bg: c.labelMuted, size: 14 });
    }
    pill(ctx, c, 'minus', 412, 126, { bg: c.s1, size: 14 });
    pill(ctx, c, 'oily', 480, 126, { bg: c.s2, size: 14 });
    pill(ctx, c, 'one letter changes', 518, 320, { bg: c.warning, size: 15 });
  }

  _patch(ctx, c, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y + 2, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.s2, 0.55);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }

  /** Beat 1: the blood, read against the step that is playing. */
  _sideMech(ctx, c, t) {
    const v = this._vessel;
    drawVesselPanel(ctx, c, LAY_L.right, VES_L, v, t, { silent: true });
    const reading = v.jammed ? 'the vessel jams' : v.sickled > 0 ? `cells: ${v.sickled} crescent`
      : v.rodK > 0.4 ? 'rods inside' : `cells: ${v.n} round`;
    pill(ctx, c, reading, VES_L.waist, 282,
      { bg: v.jammed ? c.bad : v.sickled > 0 ? c.warning : v.rodK > 0.4 ? c.s2 : c.good, size: 15 });
    pill(ctx, c, 'stiff cells jam', VES_L.waist, 322, { bg: c.labelMuted, size: 14 });
  }

  /** Beat 2: one changed copy beside one unchanged one. */
  _sideMany(ctx, c, t) {
    drawMiniChain(ctx, c, 450, 186, 0.5, { mutant: false });
    drawMiniChain(ctx, c, 580, 186, 0.5, { mutant: true });
    pill(ctx, c, 'one letter', 446, 240, { bg: c.warning, size: 14 });
    pill(ctx, c, 'millions of them', 584, 240, { bg: c.s5, size: 14 });
    pill(ctx, c, 'the why: comes later', 518, 300, { bg: c.s1, size: 15 });
    pill(ctx, c, 'a surprising answer', 518, 340, { bg: c.labelMuted, size: 14 });
  }

  /** Beat 3: the disc beside the sickle. */
  _sideNail(ctx, c, t) {
    drawCell(ctx, c, 448, 186, 30, { t, ph: 0.2, sickK: 0, rodK: 0 });
    drawCell(ctx, c, 582, 186, 30, { t, ph: 1.1, sickK: 1, rodK: 1, rot: 0.5 });
    pill(ctx, c, 'a disc', 448, 244, { bg: c.s6, size: 15 });
    pill(ctx, c, 'a sickle', 582, 244, { bg: c.s6, size: 15 });
    pill(ctx, c, 'one letter does this', 518, 300, { bg: c.warning, size: 15 });
    pill(ctx, c, 'low oxygen, then rods', 518, 340, { bg: c.water, size: 14 });
  }

  // -- the band ---------------------------------------------------------------------------

  _drawBand(ctx, c, t, silent) {
    const box = LAY_L.band;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    if (this.stage === S_CARRIER) this._bandCarrier(ctx, c, t, silent);
    else if (this.stage === S_MECH) this._bandMech(ctx, c, t, silent);
    else if (this.stage === S_MANY) this._bandMany(ctx, c, t, silent);
    else this._bandNail(ctx, c, t, silent);
  }

  _bandCarrier(ctx, c, t, silent) {
    if (silent) return;
    let x = LAY_L.band.x + 16;
    for (const [text, col] of [['GAG to GUG', c.warning], ['glutamate to valine', c.s5],
      ['minus to oily', c.s1], ['on the surface', c.s2]]) {
      x += pill(ctx, c, text, x, 438, { bg: col, size: 15, align: 'left' }).w + 10;
    }
  }

  _bandMech(ctx, c, t, silent) {
    if (silent) return;
    pill(ctx, c, 'the chain of events', LAY_L.band.x + 16, 404, { bg: c.accent, size: 15, align: 'left' });
    const done = this._seq.t;
    const here = this._seq.busy ? this._seq.i : STEPS.length;
    let x = LAY_L.band.x + 16;
    STEPS.forEach((s, i) => {
      const bg = i < here ? c[s.col] : c.labelMuted;
      x += pill(ctx, c, s.text, x, 450, { bg, size: 14, align: 'left' }).w + 18;
      if (i < STEPS.length - 1) chevron(ctx, c, x - 9, 450, i < here ? c.label : c.stroke);
    });
    if (this._seq.busy) pill(ctx, c, 'replay it', 644, 404, { bg: c.accent, size: 14, align: 'right' });
    else if (done === 0) pill(ctx, c, 'watch the cells', 644, 404, { bg: c.accent, size: 14, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _bandMany(ctx, c, t, silent) {
    const lit = this._countOn ? this._countT / COUNT_S : 0;
    let seen = 0;
    for (const q of CARRIERS) {
      if (q.mutant) {
        seen++;
        const on = lit * CARRIER_TOTAL >= seen;
        drawMiniChain(ctx, c, q.x, q.y, 0.3, { mutant: on, dim: !on });
        if (on) {
          ctx.beginPath();
          ctx.arc(q.x, q.y, 24, 0, Math.PI * 2);
          ctx.strokeStyle = c.warning;
          ctx.lineWidth = lit < 1 ? 2.5 : 3;
          ctx.stroke();
        }
      } else {
        drawMiniChain(ctx, c, q.x, q.y, 0.3, { mutant: false, dim: true });
      }
    }
    if (silent) return;
    pill(ctx, c, 'millions carry it', LAY_L.band.x + 16, 398,
      { bg: lit >= 1 ? c.warning : c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'the why: comes later', LAY_L.band.x + LAY_L.band.w - 16, 398,
      { bg: c.s1, size: 14, align: 'right' });
    if (lit < 1) {
      pill(ctx, c, this._countOn ? 'counting' : 'press how many', 644, 486,
        { bg: c.accent, size: 14, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _bandNail(ctx, c, t, silent) {
    if (silent) return;
    const rows = [[0, 1], [2, 3]];
    for (const [ri, row] of rows.entries()) {
      let total = 0;
      for (const i of row) total += NAILS[i].text.length * 14 * 0.55 + 24 + 10;
      let x = (680 - (total - 10)) / 2;
      const q = popAt(this._pop < 0 ? 0 : this._pop, 0.25 + ri * 0.4);
      if (!q) continue;
      for (const i of row) {
        x += pill(ctx, c, NAILS[i].text, x, 418 + ri * 44, { bg: c[NAILS[i].col], size: 15, align: 'left', ...q }).w + 10;
      }
    }
  }
}

// one header chip per beat, and one per side panel
const TOP = ['haemoglobin', 'one bead, one chain', 'millions carry it', 'the result'];
const SIDE = ['the one letter', 'what happens next', 'millions carry it', 'disc and sickle'];
