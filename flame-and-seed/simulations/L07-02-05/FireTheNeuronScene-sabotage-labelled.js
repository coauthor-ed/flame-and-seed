/**
 * FireTheNeuronScene-sabotage-labelled - blk-l07-02-05-s04 (explain). The
 * summary slide: three lessons, one by one, then the race, then the point.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Three     - the three parts of the chain, named: gate, lockout, sleeve.
 *   1 The gate  - one sodium channel, big, with the toxin plugged in. Poke: a
 *                 bump and no message. Who else does this: the dentist, snake
 *                 and cone-snail venom.
 *   2 Direction - lockout at zero. Poke the middle: waves both ways, bouncing.
 *   3 Speed     - sleeves on: 0.02 s for a body length. Stripped: 1.00 s, and
 *                 a tortoise cannot live on that.
 *   4 The race  - a fast nerve and a copper wire over a metre, both read.
 *   5 The point - gate, lockout, sleeve, synapse: every link a shape that can be
 *                 blocked, and that is why a nerve is four million times slower
 *                 than a wire.
 *
 * Canvas: the same cable, gate, sleeve and ribcage the observe scene uses, one
 * lesson at a time. Labels are chips only; "Run it again" replays the beat.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, mix, font, pill, ellipse, leader, drawCard } from '../shared/StoryKit.js';
import {
  LAYOUT, Cable, TIMES, drawMark, T_SLEEVED, T_BARE, T_WIRE, SPEED_SLEEVED, SPEED_BARE,
  RATIO, bigNum, fmtS, drawBackdrop, drawAxon, drawLaneCard, drawReadout, drawTortoise,
  drawPartIcon, drawLessonCards, drawPokeMark, drawRibcage, chipRow, NODE_US,
} from './NeuronKit.js';

const S_THREE = 0, S_GATE = 1, S_DIRECTION = 2, S_SPEED = 3, S_RACE = 4, S_POINT = 5;

const BEAT_STEP_MAP = [
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_GATE, dwellMs: null }],
  [{ idx: S_DIRECTION, dwellMs: null }],
  [{ idx: S_SPEED, dwellMs: null }],
  [{ idx: S_RACE, dwellMs: null }],
  [{ idx: S_POINT, dwellMs: null }],
];

const KEYS = ['gates', 'lockout', 'sleeve', 'race'];
/** Milliseconds of nerve time per wall second on each beat's own cable. */
const SCALE = { gate: 20, direction: 50, speed: 1000, race: 1000 };
const RUN_LEN = { gate: 2.4, direction: 4.0, speed: 2.4, race: 1.9 };
const POKE_AT = { gate: 1, direction: 32, speed: 2 };
const LANE_S = [1.0, 0.5];
const LANE_SCALE = [`time: 50${TIMES} slower`, 'time: 100 million' + TIMES + ' slower'];
const CARD = LAYOUT.card;

const LESSONS = [
  { name: 'sodium gate', sub: 'the wave', kind: 'gate', col: null },
  { name: 'lockout', sub: 'the direction', kind: 'lock', col: null },
  { name: 'myelin', sub: 'the speed', kind: 'sleeve', col: null },
];

export class FireTheNeuronSceneSabotageLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Three lessons about the nerve. The sodium gate is the wave itself: plugged with the toxin, a poke makes a ' +
    'bump that fades and nothing travels. The refractory period is the direction: without it a wave runs both ' +
    'ways, bounces off the ends and the cable rings instead of carrying. Myelin is the speed: a sleeved nerve ' +
    'carries a body length in 0.02 seconds, a bare one in a whole second. And the race: a fast nerve takes ' +
    '0.02 seconds for a metre, a copper wire 5 nanoseconds, four million times faster. Every part of the chain ' +
    'is a shape a toxin or a disease can block.';

  static CONTROLS = [
    { type: 'button', id: 'go', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cable = new Cable();
    this._fast = new Cable();
    this._fast.reset({ plugged: false, refractory: true, myelin: true });
    this._mini = new Cable(9);
    this._runT = -1;
    this._startAge = -1;
    this._held = 0;
    this._heldT = 0;
    this._laneU = [0, 0];
    this._laneDone = [false, false];
  }

  // -- the beat that is on screen ---------------------------------------------
  get _beat() {
    return ['three', 'gate', 'direction', 'speed', 'race', 'point'][this._stage] || 'three';
  }
  _pokeSpot() { return POKE_AT[this._beat] ?? 1; }
  _msPerS() { return SCALE[this._beat] ?? 20; }

  enter(stage) {
    this._runT = -1;
    this._startAge = -1;
    this._held = 0;
    this._heldT = 0;
    this._laneU = [0, 0];
    this._laneDone = [false, false];
    if (stage === S_POINT) { this.celebrate(W / 2, 190, 34); this._startAge = 0; }
    // The blown-up gate and the reference cable are only drawn on their own
    // beats, so both are reset on every beat: walking in from the Gate beat
    // must not leave a plugged mini-cable behind for a later beat to read.
    this._mini.reset({ plugged: stage === S_GATE, refractory: true, myelin: false });
    this._fast.reset({ plugged: false, refractory: true, myelin: true });
    if (stage === S_GATE) {
      this._cable.reset({ plugged: true, refractory: true, myelin: true });
    } else if (stage === S_DIRECTION) {
      this._cable.reset({ plugged: false, refractory: false, myelin: true });
    } else if (stage === S_SPEED) {
      this._cable.reset({ plugged: false, refractory: true, myelin: false });
      this._fast.reset({ plugged: false, refractory: true, myelin: true }).poke(this._pokeSpot());
      this._cable.poke(this._pokeSpot());
      this._runT = 0;
      this._startAge = this.age;
    } else if (stage === S_RACE) {
      this._cable.reset({ plugged: false, refractory: true, myelin: true });
      this._go();
    } else {
      this._cable.reset({ plugged: stage === S_POINT, refractory: true, myelin: true });
    }
  }

  _go() {
    const b = this._beat;
    if (b === 'race') { this._runT = 0; this._startAge = this.age; return; }
    if (b !== 'gate' && b !== 'direction' && b !== 'speed') return;
    this._cable.poke(this._pokeSpot());
    if (b === 'speed') this._fast.reset({ plugged: false, refractory: true, myelin: true }).poke(this._pokeSpot());
    this._runT = 0;
    this._startAge = this.age;
    this._heldT = 0;
  }

  isControlHidden() { return this._beat === 'three' || this._beat === 'point'; }
  isControlDisabled() { return this._runT >= 0; }
  onControlChange(id) {
    if (id !== 'go' || this.isControlHidden() || this.isControlDisabled()) return;
    this._go();
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._runT >= 0) {
      this._cable.step(d * this._msPerS());
      if (this._beat === 'speed') this._fast.step(d * this._msPerS());
      this._runT += d;
      if (this._beat === 'race') {
        this._laneU[0] = Math.min(1, this._runT / LANE_S[0]);
        this._laneU[1] = Math.min(1, this._runT / LANE_S[1]);
        this._laneDone[0] = this._laneU[0] >= 1;
        this._laneDone[1] = this._laneU[1] >= 1;
      } else if ((this._heldT += d) > 0.25) {
        // A delta counter, not a clock stamp: the held figure must be the same
        // whether this beat was mounted cold or reached after a long walk.
        this._heldT = 0;
        this._held = this._cable.ms;
      }
      if (this._runT >= (RUN_LEN[this._beat] ?? 2.4)) {
        this._runT = -1;
        if (this._beat === 'direction') this._cable.hush();
      }
    } else if (!this._cable.settled()) {
      this._cable.step(d * this._msPerS());
    }
  }

  busy() { return this._runT >= 0 || !this._cable.settled() || !this._fast.settled(); }

  pointerUp() { /* the one control replays; the canvas has nothing to pick here */ }

  // -- drawing ---------------------------------------------------------------
  draw(ctx, c, t) {
    const b = this._beat;
    drawBackdrop(ctx, c, t, b === 'race' ? LAYOUT.benchLow : LAYOUT.bench);
    if (b === 'three') this._drawThree(ctx, c, t);
    else if (b === 'gate') this._drawGate(ctx, c, t);
    else if (b === 'direction') this._drawDirection(ctx, c, t);
    else if (b === 'speed') this._drawSpeed(ctx, c, t);
    else if (b === 'race') this._drawRace(ctx, c, t);
    else this._drawPoint(ctx, c, t);
  }

  _hint(ctx, c, t, text) {
    pill(ctx, c, text, 664, LAYOUT.chips, { bg: c.accent, size: 14, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _drawThree(ctx, c, t) {
    pill(ctx, c, 'three lessons', 16, LAYOUT.top, { bg: c.s1, size: 15, align: 'left' });
    const s = 1 + 0.03 * Math.sin(t * 2);
    ctx.save();
    ctx.translate(W / 2, 150);
    ctx.scale(s, s);
    ctx.translate(-W / 2, -150);
    drawSomaSmall(ctx, c, 120, 150, 26, t);
    drawAxon(ctx, c, { x0: 170, x1: 520, y: 150, h: 28, cable: this._cable, t, stripT: -1, plugT: 1 });
    drawRibcage(ctx, c, 588, 138, 0.7, { twist: 0.25 + 0.2 * Math.sin(t * 2), face: 'ok', t });
    ctx.restore();
    drawLessonCards(ctx, c, {
      x: 24, y: 250, w: 632, h: 160, age: this.age,
      items: LESSONS.map((l, i) => ({ ...l, col: [c.s5, c.s3, c.s2][i] })),
    });
    chipRow(ctx, c, [
      { text: 'each one a shape', bg: c.labelMuted },
      { text: 'a nerve is a chain', bg: c.labelMuted },
    ], 16, 440);
  }

  _drawGate(ctx, c, t) {
    pill(ctx, c, 'the sodium gate is the wave', 16, LAYOUT.top, { bg: c.s1, size: 15, align: 'left' });
    drawCard(ctx, c, 30, 60, 366, 216);
    pill(ctx, c, 'one gate, 1000' + TIMES + ' big', 46, 82, { bg: c.s5, size: 14, align: 'left' });
    drawAxon(ctx, c, { x0: 48, x1: 378, y: 190, h: 52, cable: this._mini, t, stripT: -1, plugT: 1, gateEvery: 1 });
    drawPokeMark(ctx, c, 78, 238, t, this._runT >= 0);
    chipRow(ctx, c, [{ text: 'poke: a bump', bg: c.warning }, { text: 'travelled: 0 m', bg: c.bad }], 46, 292);
    if (this._runT < 0) this._hint(ctx, c, t, 'poke it');
    // the paragraph's list, as tags
    pill(ctx, c, 'plug it and', 430, 76, { bg: c.warning, size: 15, align: 'left' });
    const who = [['pufferfish toxin', c.bad], ['snake venom', c.s6], ['cone-snail venom', c.s6], ['the dentist', c.s7]];
    who.forEach(([txt, col], i) => pill(ctx, c, txt, 444, 118 + i * 40, { bg: col, size: 15, align: 'left' }));
    this._readout(ctx, c, 'the gate, plugged', [
      { head: 'at the poke', value: '-50 mV', col: c.s1 },
      { head: 'travelled', value: '0 m', col: c.bad },
      { head: 'message', value: 'none', col: c.bad },
    ], 'no message at all', c.bad);
  }

  _drawDirection(ctx, c, t) {
    pill(ctx, c, 'the lockout is the direction', 16, LAYOUT.top, { bg: c.s1, size: 15, align: 'left' });
    drawCard(ctx, c, 30, 60, 620, 216);
    pill(ctx, c, 'lockout: 0', 46, 82, { bg: c.warning, size: 14, align: 'left' });
    drawAxon(ctx, c, { x0: 48, x1: 632, y: 190, h: 40, cable: this._cable, t, stripT: -1, plugT: 1 });
    const sx = 48 + (this._pokeSpot() / (this._cable.n - 1)) * 584;
    drawPokeMark(ctx, c, sx, 244, t, this._runT >= 0);
    leader(ctx, sx, 132, sx, 166, c.warning, 0.7);
    pill(ctx, c, 'both ways', sx, 118, { bg: c.warning, size: 15 });
    chipRow(ctx, c, [{ text: 'bounces off the ends', bg: c.labelMuted }], 46, 292);
    if (this._runT < 0) this._hint(ctx, c, t, 'poke the middle');
    this._readout(ctx, c, 'no lockout', [
      { head: 'the wave', value: 'both ways', col: c.warning },
      { head: 'the cable', value: 'rings', col: c.warning },
      { head: 'carries', value: 'nothing', col: c.bad },
    ], 'rings, not carries', c.warning);
  }

  _drawSpeed(ctx, c, t) {
    pill(ctx, c, 'myelin is the speed', 16, LAYOUT.top, { bg: c.s1, size: 15, align: 'left' });
    drawCard(ctx, c, 30, 62, 430, 314);
    pill(ctx, c, 'one body length', 46, 84, { bg: c.s2, size: 14, align: 'left' });
    const rows = [
      { key: 'sleeved', y: 146, cable: this._fast, col: c.s2, v: fmtS(T_SLEEVED * 1000) },
      { key: 'stripped', y: 246, cable: this._cable, col: c.warning, v: this._cable.arrived ? fmtS(this._cable.arrivalMs) : (this._runT >= 0 ? fmtS(this._held) : fmtS(T_BARE * 1000)) },
    ];
    rows.forEach((r) => {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.key, 62, r.y - 26);
      drawAxon(ctx, c, { x0: 118, x1: 340, y: r.y, h: 26, cable: r.cable, t, stripT: -1, plugT: 1 });
      drawPokeMark(ctx, c, 128, r.y + 22, t, this._runT >= 0);
      ctx.fillStyle = r.col;
      ctx.font = font(c, 800, 22, true);
      ctx.textAlign = 'right';
      ctx.fillText(r.v, 444, r.y);
    });
    pill(ctx, c, SPEED_SLEEVED / SPEED_BARE + TIMES + ' slower', 245, 330, { bg: c.s8, size: 15 });
    drawTortoise(ctx, c, 566, 300, 1.2, t);
    pill(ctx, c, 'too slow to live', 566, 408, { bg: c.bad, size: 15 });
    chipRow(ctx, c, [
      { text: 'sleeved: ' + fmtS(T_SLEEVED * 1000), bg: c.s2 },
      { text: 'stripped: ' + fmtS(T_BARE * 1000), bg: c.warning },
    ], 16, 408);
  }

  _drawRace(ctx, c, t) {
    pill(ctx, c, 'the race, over a metre', 16, LAYOUT.top, { bg: c.s1, size: 15, align: 'left' });
    const [a, b] = LAYOUT.lanes;
    drawLaneCard(ctx, c, {
      x: LAYOUT.laneX, y: a.y, w: LAYOUT.laneW, h: a.h, name: 'a fast sleeved nerve', col: c.s2,
      scale: LANE_SCALE[0], why: `gap to gap: ${NODE_US} \u00b5s`, u: this._laneU[0], done: this._laneDone[0],
    });
    drawLaneCard(ctx, c, {
      x: LAYOUT.laneX, y: b.y, w: LAYOUT.laneW, h: b.h, name: 'copper wire', col: c.s5,
      scale: LANE_SCALE[1], why: 'electrons already in it', u: this._laneU[1], done: this._laneDone[1], streak: true,
    });
    this._readout(ctx, c, 'the race', [
      { head: 'nerve, fast', value: fmtS(T_SLEEVED * 1000), col: c.s2 },
      { head: 'copper wire', value: fmtS(T_WIRE * 1000), col: c.s5 },
      { head: 'faster by', value: bigNum(RATIO) + TIMES, col: c.warning },
    ], bigNum(RATIO) + ' times slower, and enough', c.warning);
  }

  _drawPoint(ctx, c, t) {
    pill(ctx, c, 'a nerve is chemistry in a chain', 16, LAYOUT.top, { bg: c.s1, size: 15, align: 'left' });
    const parts = [['sodium gate', 'gate', c.s5], ['lockout', 'lock', c.s3], ['myelin', 'sleeve', c.s2], ['synapse', 'gate', c.s4]];
    const w = (632 - 3 * 14) / 4;
    parts.forEach(([name, kind, col], i) => {
      const x = 24 + i * (w + 14);
      drawCard(ctx, c, x, 66, w, 156);
      drawPartIcon(ctx, c, kind, x + w / 2, 122, col);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, x + w / 2, 178);
      drawMark(ctx, c, x + w / 2, 202, 14, true);
    });
    drawCard(ctx, c, 30, 236, 620, 70);
    chipRow(ctx, c, [
      { text: 'every part: a shape', bg: c.labelMuted },
      { text: 'a shape a toxin fits', bg: c.warning },
    ], 46, 268);
    this._readout(ctx, c, 'the chain', [
      { head: 'a nerve is', value: 'not a wire', col: c.s1 },
      { head: 'a milligram', value: 'stops it', col: c.bad },
      { head: 'slower because', value: 'folds', col: c.warning },
    ], 'each link: a shape changing', c.accent);
  }

  _readout(ctx, c, head, tiles, verdict, vcol) {
    drawReadout(ctx, c, {
      ...CARD, head, tiles, verdict: { text: verdict, col: vcol },
      age: this._startAge >= 0 ? Math.max(0, this.age - this._startAge) : 0,
    });
  }
}

/** A small cell body, so the cable on the "three lessons" beat has a head. */
function drawSomaSmall(ctx, c, x, y, r, t) {
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 10);
  ctx.quadraticCurveTo(x - 26, y - 20, x - 32, y - 34);
  ctx.moveTo(x + 4, y - 12);
  ctx.quadraticCurveTo(x + 24, y - 22, x + 30, y - 38);
  ctx.strokeStyle = darkenSoma(c);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = c.s4;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = mix(c.s4, c.label, 0.45);
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + sg * r * 0.3 - 2, y - r * 0.1, 3.4, 4.2);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
}
function darkenSoma(c) { return mix(c.s4, c.bgDeep, 0.35); }
