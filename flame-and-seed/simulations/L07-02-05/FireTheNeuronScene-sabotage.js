/**
 * FireTheNeuronScene-sabotage - blk-l07-02-05-s02 (observe) and
 * blk-l07-02-05-s03 (what-if). One rig, three sabotages and a race against a
 * copper wire: the learner pokes a one-metre nerve and watches what each missing
 * part does to the message.
 *
 * Beats (splitSteps counts 5 on s02, 3 on s03, so the scene carries two maps):
 *   0 Lens   - the cable is a cartoon; the toxin is a real molecule; the two race
 *              lanes each run on their own clock.
 *   1 Gates  - the toxin plugs every sodium gate. Poke: a bump, then nothing.
 *   2 Lockout- no lockout. Poke the middle: two waves, they bounce, it rings.
 *   3 Sleeve - the sleeves are stripped off. Poke: the wave crawls. Read 1.00 s.
 *   4 Race   - a fast nerve against a copper wire, over a metre. Read both.
 *   -- the what-if map --
 *   5 Setup  - Kabir has plugged the gates. Predict, for each sabotage, what
 *              fails and how, and how much slower a nerve is than a wire.
 *   6 Run    - the Saboteur dial. The four runs play in turn, each one marked
 *              against the learner's prediction.
 *   7 Nails  - the record with its ticks and crosses, and the takeaways.
 *
 * Canvas: a wave walking a cable, ions crossing a membrane, a diaphragm going up
 * and down and a face that shows what happened. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, mix, darken, pill, rr, leader, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAYOUT, Cable, SABOTAGE, PICKS, RATIO_PICKS, RACE_ANSWER, RATIO, TIMES,
  SHORT, NAILS_CHIPS, T_SLEEVED, T_BARE, T_WIRE, SPEED_SLEEVED, SPEED_BARE,
  bigNum, fmtS, drawBackdrop, drawStand, drawSoma, drawAxon, drawSynapse,
  drawPokeMark, drawRibcage, drawLaneCard, drawReadout, drawMeter, drawRecord,
  drawPredictBoard, chipRow, pillW, NODE_US,
} from './NeuronKit.js';

const S_LENS = 0, S_GATES = 1, S_REFR = 2, S_MYELIN = 3, S_RACE = 4;
const W_SETUP = 5, W_RUN = 6, W_NAILS = 7;

const MAP_OBSERVE = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_GATES, dwellMs: null }],
  [{ idx: S_REFR, dwellMs: null }],
  [{ idx: S_MYELIN, dwellMs: null }],
  [{ idx: S_RACE, dwellMs: null }],
];
const MAP_WHATIF = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

const KEYS = ['gates', 'lockout', 'sleeve', 'race'];
const RESULT = { gates: 'bump only', lockout: 'rings', sleeve: '1.00 s', race: '0.02 s' };
const HEAD = { gates: 'sodium gate', lockout: 'refractory period', sleeve: 'myelin', race: 'the race' };
/** Milliseconds of nerve time per wall second: how slow each run is drawn. */
const SCALE = { gates: 20, lockout: 50, sleeve: 1000, race: 1000 };
const SCALE_HEALTHY = 20;
const RUN_LEN = { gates: 2.2, lockout: 4.0, sleeve: 2.6, race: 1.9 };
const POKE_AT = { gates: 2, lockout: 32, sleeve: 2, race: 0 };
const POKE_AFTER = { gates: 0.9, lockout: 0, sleeve: 1.4, race: 0 };
/** How long the wall clock gives each lane, and the clock it is drawn on. */
const LANE_S = [1.0, 0.5];
const LANE_SCALE = [`time: 50${TIMES} slower`, 'time: 100 million' + TIMES + ' slower'];
const CARDS = LAYOUT.card;
const MET = LAYOUT.meter;
const REC = LAYOUT.record;

export class FireTheNeuronSceneSabotage extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_GATES, dwellMs: null }],
    [{ idx: S_REFR, dwellMs: null }],
    [{ idx: S_MYELIN, dwellMs: null }],
    [{ idx: S_RACE, dwellMs: null }],
  ];
  static BEAT_MAPS = { 5: MAP_OBSERVE, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A one-metre nerve with a cell body, sleeves with bare gaps, and a diaphragm on the far end. Plug the sodium ' +
    'gates with the toxin and a poke makes a bump that fades: no wave travels and the muscle never gets a ' +
    'message. Take the lockout away and a poke in the middle sends waves both ways that bounce off the ends and ' +
    'ring, and the muscle seizes. Strip the sleeves and the wave crawls, taking a whole second for a body ' +
    'length against 0.02 s with them. A fast nerve carries a metre in 0.02 s and a copper wire in 5 ' +
    'nanoseconds, four million times faster.';

  static CONTROLS = [
    { type: 'button', id: 'poke', label: 'Poke the cable' },
    { type: 'button', id: 'reset', label: 'Reset the nerve' },
    { type: 'button', id: 'race', label: 'Race the wire' },
    { type: 'button', id: 'off', label: 'Saboteur: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Saboteur: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cable = new Cable();
    this._mini = new Cable(9);
    this._mini.reset({ plugged: true, refractory: true, myelin: false });
    this._whole = new Cable();
    this._whole.reset({ plugged: true, refractory: true, myelin: false });
    this._stepKey = 'gates';
    this._runT = -1;
    this._doneAge = -1;
    this._startAge = -1;
    this._stripAge = 0;
    this._pokeDelay = 0;
    this._needPoke = false;
    this._held = 0;
    this._heldT = 0;     // seconds since the held figure was last read
    this._tw = 0;
    this._seized = false;
    this._hitMark = 0;
    this._poked = false;
    this._res = { gates: null, lockout: null, sleeve: null, race: null };
    this._laneU = [0, 0];
    this._laneDone = [false, false];
    this._go = false;
    this.mode = 'off';
    this._dialled = false;
    this._picks = [null, null, null, null];
    this._marks = [null, null, null, null];
    this._step = 0;
    // Hit boxes for the predict board. They belong to the beat that draws the
    // board, so enter() clears them: a walk through the Setup beat must not
    // leave the previous beat's boxes behind for pointerUp to read.
    this._hits = [];
  }

  // -- the Lens honesty card -------------------------------------------------
  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 13, y - 5, 10, 11, 3); g.fillStyle = c.s5; g.fill();
          rr(g, x + 3, y - 5, 10, 11, 3); g.fillStyle = c.s5; g.fill();
          g.fillStyle = darken(c.s5, 0.3);
          g.fillRect(x - 1.5, y - 7, 3, 15);
        },
        text: 'cable: gates 1000' + TIMES + ' too big', sub: 'the nerve is a cartoon',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x, y + 10); g.lineTo(x - 6, y);
          g.quadraticCurveTo(x, y - 6, x + 6, y);
          g.closePath();
          g.fillStyle = c.bad; g.fill();
          rr(g, x - 9, y - 13, 19, 8, 4); g.fillStyle = c.bad; g.fill();
        },
        text: 'toxin: a real molecule', sub: 'a plug shaped for the gate',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 16, y - 3, 32, 7, 3.5); g.fillStyle = mix(c.bgSurface, c.stroke, 0.4); g.fill();
          g.beginPath(); g.arc(x - 11, y + 0.5, 4, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill();
          rr(g, x + 13, y - 8, 4, 17, 2); g.fillStyle = c.labelMuted; g.fill();
        },
        text: 'race: a real copper wire', sub: 'each lane on its own clock',
      },
    ];
  }

  // -- which run is on screen ------------------------------------------------
  get _whatif() { return this._stage >= W_SETUP; }
  get _on() { return this._whatif ? this.mode === 'on' : true; }
  get _msPerS() { return this._on ? SCALE[this._stepKey] : SCALE_HEALTHY; }
  _plan(k) {
    const s = SABOTAGE[KEYS.indexOf(k)] || { plug: false, refractory: true, myelin: true };
    return {
      plugged: this._on ? !!s.plug : false,
      refractory: this._on ? s.refractory !== false : true,
      myelin: this._on ? !!s.myelin : true,
    };
  }
  _stripping() { return this._stepKey === 'sleeve' && this.age - this._stripAge < 1.3; }
  _pokeSpot() { return POKE_AT[this._stepKey] ?? 2; }

  enter(stage) {
    this._runT = -1;
    this._doneAge = -1;
    this._startAge = -1;
    this._poked = false;
    this._needPoke = false;
    this._tw = 0;
    this._seized = false;
    this._hitMark = 0;
    this._held = 0;
    this._go = false;
    this._hits = [];
    this._stripAge = this.age;
    this._res = { gates: null, lockout: null, sleeve: null, race: null };
    if (this._whatif) {
      this._step = stage === W_NAILS ? 4 : 0;
      this._stepKey = stage === W_NAILS ? 'gates' : KEYS[0];
      this._marks = stage === W_NAILS ? this._marks : [null, null, null, null];
      if (stage === W_NAILS) {
        this._res = { ...RESULT };
        this._doneAge = 0;
      }
      if (stage === W_RUN) this.mode = 'off';
      this._cable.reset(stage === W_NAILS
        ? { plugged: true, refractory: true, myelin: true }
        : stage === W_SETUP ? { plugged: true, refractory: true, myelin: true } : this._plan(this._stepKey));
      return;
    }
    this._stepKey = { 0: 'gates', 1: 'gates', 2: 'lockout', 3: 'sleeve', 4: 'race' }[stage] || 'gates';
    this._cable.reset(stage === S_LENS ? { plugged: false, refractory: true, myelin: true } : this._plan(this._stepKey));
  }

  // -- controls --------------------------------------------------------------
  isControlHidden(id) {
    const st = this._stage;
    if (st === S_LENS || st === W_SETUP) return true;
    if (id === 'off' || id === 'on') return !(st === W_RUN || st === W_NAILS);
    if (id === 'race') return st !== S_RACE;
    if (id === 'poke') return !(st === S_GATES || st === S_REFR || st === S_MYELIN);
    return false;
  }
  isControlDisabled(id) {
    if (id === 'reset' || id === 'off' || id === 'on') return false;
    return this._runT >= 0 || this._stripping();
  }
  onControlChange(id) {
    if (this.isControlHidden(id) || this.isControlDisabled(id)) return;
    if (id === 'poke') this._poke(this._pokeSpot());
    else if (id === 'reset') this._reset();
    else if (id === 'race') this._startRace();
    else if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._marks = [null, null, null, null];
      this._step = 0;
      this._res = { gates: null, lockout: null, sleeve: null, race: null };
      this._clearRun();
      if (this._stage === W_RUN) this._beginStep();
      else this._cable.reset(this._plan(this._stepKey));
    }
    this.requestUiUpdate?.();
  }

  _clearRun() {
    this._runT = -1;
    this._poked = false;
    this._needPoke = false;
    this._doneAge = -1;
    this._tw = 0;
    this._seized = false;
    this._hitMark = 0;
    this._held = 0;
    this._go = false;
    this._laneU = [0, 0];
    this._laneDone = [false, false];
  }

  _reset() {
    this._clearRun();
    this._cable.reset(this._stage === S_LENS ? { plugged: false, refractory: true, myelin: true } : this._plan(this._stepKey));
    this._stripAge = this.age;
    this._res[this._stepKey] = null;
  }

  _poke(i) {
    if (this._runT >= 0 || this._stripping()) return;
    if (this._stepKey === 'gates' && this.age < 1.0) return;
    this._cable.poke(i);
    this._poked = true;
    this._runT = 0;
    this._startAge = this.age;
    this._held = 0;
    this._heldT = 0;
  }

  _startRace() {
    if (this._runT >= 0) return;
    this._stepKey = 'race';
    this._cable.reset({ plugged: false, refractory: true, myelin: true });
    this._go = true;
    this._runT = 0;
    this._startAge = this.age;
  }

  // -- the what-if script ----------------------------------------------------
  _beginStep() {
    const k = KEYS[this._step];
    this._stepKey = k;
    this._stripAge = this.age;
    this._cable.reset(this._plan(k));
    this._clearRun();
    this._go = k === 'race';
    this._stripAge = this.age;
    this._runT = 0;
    this._startAge = this.age;
    if (k !== 'race') { this._needPoke = true; this._pokeDelay = POKE_AFTER[k]; }
  }

  _endRun() {
    this._runT = -1;
    this._doneAge = this.age;
    this._res[this._stepKey] = RESULT[this._stepKey];
    if (this._stepKey === 'lockout' && !this._cable.refractory) {
      this._seized = true;
      this._cable.hush();      // the ringing has run its course; the muscle stays locked
    }
    if (this._whatif) {
      const i = KEYS.indexOf(this._stepKey);
      this._marks[i] = { pick: this._picks[i], real: i < 3 ? SABOTAGE[i].answer : RACE_ANSWER, right: this._picks[i] === (i < 3 ? SABOTAGE[i].answer : RACE_ANSWER) };
      this._step = i + 1;
      if (this._step <= 3) this._beginStep();
      else { this._step = 4; if (this._on) this.celebrate(W / 2, 210, 34); }
    } else if (this._stepKey === 'race') {
      this.celebrate(W / 2, 210, 30);
    }
    this.requestUiUpdate?.();
  }

  // -- the frame -------------------------------------------------------------
  update(d) {
    const k = this._stepKey;
    if (this._stage === W_RUN && !this._dialled) this._idleHint();
    if (this._stage === W_RUN && this._dialled && this._runT < 0 && this._step === 0) this._beginStep();
    if (this._runT >= 0) {
      if (this._needPoke && this._runT >= this._pokeDelay) { this._needPoke = false; this._cable.poke(this._pokeSpot()); this._poked = true; }
      this._cable.step(d * this._msPerS);
      this._runT += d;
      if (k === 'race') {
        this._laneU[0] = Math.min(1, this._runT / LANE_S[0]);
        this._laneU[1] = Math.min(1, this._runT / LANE_S[1]);
        this._laneDone[0] = this._laneU[0] >= 1;
        this._laneDone[1] = this._laneU[1] >= 1;
      } else if ((this._heldT += d) > 0.25) {
        // A delta counter, not a clock stamp: a run must hold the same figure
        // whether the beat was mounted cold or reached after a long walk.
        this._heldT = 0;
        this._held = this._cable.ms;
      }
      if (this._runT >= RUN_LEN[k]) this._endRun();
    } else if (!this._cable.settled()) {
      this._cable.step(d * this._msPerS);
    }
    if (this._cable.endHits > this._hitMark) {
      this._hitMark = this._cable.endHits;
      if (!this._seized) this._tw = Math.min(1, this._tw + 0.5);
    }
    if (this._seized) this._tw = 0.92;
    else {
      this._tw *= Math.exp(-d / 0.45);
      if (this._tw < 0.004) this._tw = 0;
    }
  }

  _idleHint() { /* the run waits for the dial; nothing to advance */ }

  busy() {
    return this._runT >= 0 || this._stripping() || !this._cable.settled();
  }

  // -- pointer ---------------------------------------------------------------
  pointerUp(p) {
    if (this._stage === W_SETUP) {
      for (let i = this._hits.length - 1; i >= 0; i--) {
        const h = this._hits[i];
        if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
          this._picks[h.row] = this._picks[h.row] === h.text ? null : h.text;
          this.requestUiUpdate?.();
          return;
        }
      }
      return;
    }
    if (this._stage === S_RACE || (this._whatif && this._stepKey === 'race')) {
      if (this._runT >= 0) return;
      for (const lane of LAYOUT.lanes) {
        if (p.x >= LAYOUT.laneX && p.x <= LAYOUT.laneX + LAYOUT.laneW
          && p.y >= lane.y && p.y <= lane.y + lane.h && this._stage === S_RACE) this._startRace();
      }
      return;
    }
    const L = LAYOUT.cable;
    if (p.x < L.x0 || p.x > L.x1 || Math.abs(p.y - L.y) > L.h / 2 + 10) return;
    this._poke(((p.x - L.x0) / (L.x1 - L.x0)) * (this._cable.n - 1));
  }

  // -- drawing ---------------------------------------------------------------
  draw(ctx, c, t) {
    const st = this._stage;
    const racing = this._stepKey === 'race' && (st === S_RACE || this._whatif);
    drawBackdrop(ctx, c, t, racing ? LAYOUT.benchLow : LAYOUT.bench);
    if (st === W_NAILS) { this._drawRig(ctx, c, t); this._drawNails(ctx, c, t); return; }
    if (st === W_SETUP) { this._drawSetup(ctx, c, t); return; }
    if (st === S_LENS) { this._drawRig(ctx, c, t); return; }
    if (racing) this._drawRace(ctx, c, t);
    else this._drawRig(ctx, c, t);
    this._drawTop(ctx, c);
    if (!racing) this._drawChips(ctx, c, t);
    drawReadout(ctx, c, this._readout(c));
  }

  _drawRig(ctx, c, t) {
    const L = LAYOUT;
    const k = this._stepKey;
    drawSoma(ctx, c, L.soma.x, L.soma.y, L.soma.r, t);
    drawStand(ctx, c, 214, L.cable.y);
    drawStand(ctx, c, 396, L.cable.y);
    drawAxon(ctx, c, {
      x0: L.cable.x0, x1: L.cable.x1, y: L.cable.y, h: L.cable.h, cable: this._cable, t,
      stripT: k === 'sleeve' ? Math.max(0, this.age - this._stripAge) : -1,
      plugT: Math.min(1, this.age / 0.9),
    });
    const flux = this._tw > 0.12 && (this._runT >= 0 || this._cable.endHits > 0) ? t : 0;
    drawSynapse(ctx, c, L.gap.x0, L.gap.x1, L.gap.y, flux);
    if (k !== 'race') {
      const sx = L.cable.x0 + (this._pokeSpot() / (this._cable.n - 1)) * (L.cable.x1 - L.cable.x0);
      drawPokeMark(ctx, c, sx, L.cable.y - L.cable.h / 2 - 2, t, this._poked);
    }
    drawRibcage(ctx, c, L.person.x, L.person.y, L.person.s, { twist: this._tw, face: this._face(), t });
  }

  _face() {
    // A healthy muscle is breathing before any wave has been sent: only a
    // sabotaged nerve gets the flat red badge on entry.
    if (this._cable.endHits === 0) return this._on ? 'flat' : 'ok';
    return this._tw > 0.8 ? 'strain' : 'ok';
  }

  _drawTop(ctx, c) {
    const racing = this._stepKey === 'race' && (this._stage === S_RACE || this._whatif);
    if (racing || this._stage === W_NAILS) {
      const text = this._stage === W_NAILS ? 'what the poison does'
        : this._whatif ? `saboteur: ${this._on ? 'on' : 'off'}` : 'the race';
      pill(ctx, c, text, 16, LAYOUT.top, { bg: c.s1, size: 15, align: 'left' });
      return;
    }
    pill(ctx, c, 'one metre of nerve', 16, LAYOUT.top, { bg: c.s1, size: 15, align: 'left' });
    drawMeter(ctx, c, { ...MET, mv: this._cable.mv(this._pokeSpot()), at: 'at the poke' });
    drawRecord(ctx, c, {
      ...REC,
      rows: KEYS.map((k) => ({
        label: SHORT[KEYS.indexOf(k)], text: this._res[k], col: c.s3, done: !!this._res[k],
        hot: k === this._stepKey && this._runT >= 0,
      })),
    });
  }

  _drawChips(ctx, c, t) {
    const k = this._stepKey;
    const on = this._on;
    const plugging = k === 'gates' && this.age < 1.0;
    const state = plugging ? 'plugs going in'
      : k === 'gates' ? (on ? 'gates plugged' : 'all clear')
      : k === 'lockout' ? (on ? 'no lockout' : 'lockout on')
      : k === 'sleeve' ? (on ? 'no myelin' : 'myelin on') : 'the race';
    const col = !on ? c.good : k === 'gates' ? c.bad : k === 'lockout' ? c.warning : c.s8;
    const speed = k === 'sleeve' && on ? SPEED_BARE : SPEED_SLEEVED;
    const ms = this._msPerS;
    const timeChip = ms >= 1000 ? 'time: 1' + TIMES + ' real' : `time: ${Math.round(1000 / ms)}` + TIMES + ' slower';
    const rowW = chipRow(ctx, c, [
      { text: state, bg: col },
      { text: `${speed} m/s`, bg: c.labelMuted },
      { text: timeChip, bg: c.labelMuted },
    ], 16, LAYOUT.chips);
    const face = this._face();
    const faceText = face === 'ok' ? 'breathing' : face === 'strain' ? 'seized' : 'not breathing';
    pill(ctx, c, faceText, 664, LAYOUT.chips, { bg: face === 'ok' ? c.good : c.bad, size: 14, align: 'right' });
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const hint = this._stage === W_RUN && !this._dialled ? 'turn the dial'
      : (this._stage >= S_GATES && this._stage <= S_MYELIN && this._runT < 0 && !this._stripping() && !plugging) ? 'tap to poke'
      : null;
    if (hint) {
      pill(ctx, c, hint, 664 - pillW(ctx, c, faceText, 14) - 22, LAYOUT.chips, { bg: c.accent, size: 14, align: 'right', scale: pulse });
    }
  }

  _drawRace(ctx, c, t) {
    const L = LAYOUT;
    const [a, b] = L.lanes;
    drawLaneCard(ctx, c, {
      x: L.laneX, y: a.y, w: L.laneW, h: a.h, name: 'a fast sleeved nerve', col: c.s2,
      scale: LANE_SCALE[0], why: `gap to gap: ${NODE_US} \u00b5s`, u: this._laneU[0], done: this._laneDone[0],
    });
    drawLaneCard(ctx, c, {
      x: L.laneX, y: b.y, w: L.laneW, h: b.h, name: 'copper wire', col: c.s5,
      scale: LANE_SCALE[1], why: 'electrons already in it', u: this._laneU[1], done: this._laneDone[1], streak: true,
    });
    if (this._doneAge < 0) {
      pill(ctx, c, 'press Race the wire', L.laneX + L.laneW / 2, LAYOUT.chips, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      chipRow(ctx, c, [
        { text: 'over 1 m', bg: c.labelMuted },
        { text: `nerve: ${fmtS(T_SLEEVED * 1000)}`, bg: c.s2 },
        { text: `copper: ${fmtS(T_WIRE * 1000)}`, bg: c.s5 },
      ], 16, LAYOUT.chips);
    }
  }

  _drawSetup(ctx, c, t) {
    pill(ctx, c, 'one milligram', 112, LAYOUT.top, { bg: c.warning, size: 15 });
    pill(ctx, c, 'lock and shape', 262, LAYOUT.top, { bg: c.s2, size: 15 });
    pill(ctx, c, 'tap your answer', 452, LAYOUT.top, { bg: c.accent, size: 15 });
    drawKabir(ctx, c, 120, 262, 0.64, 'proud', t);
    drawAxon(ctx, c, { x0: 56, x1: 292, y: 176, h: 24, cable: this._whole, t, stripT: -1, plugT: 1 });
    leader(ctx, 250, 240, 214, 192, c.s5, 0.85);
    pill(ctx, c, 'the whole cable', 250, 226, { bg: c.s5, size: 14 });
    drawCard(ctx, c, 330, 108, 236, 112);
    pill(ctx, c, 'one gate, 1000' + TIMES + ' big', 346, 130, { bg: c.s5, size: 14, align: 'left' });
    drawAxon(ctx, c, { x0: 344, x1: 552, y: 188, h: 40, cable: this._mini, t, stripT: -1, plugT: 1, gateEvery: 1 });
    pill(ctx, c, 'sodium gate', 376, 90, { bg: c.label, size: 14 });
    leader(ctx, 372, 103, 366, 168, c.s5, 0.85);
    pill(ctx, c, 'toxin plug', 516, 90, { bg: c.bad, size: 14 });
    leader(ctx, 502, 103, 456, 170, c.bad, 0.85);
    drawRibcage(ctx, c, 622, 214, 0.8, { twist: 0, face: 'flat', t });
    pill(ctx, c, 'cannot breathe', 612, 286, { bg: c.bad, size: 14 });
    this._hits = [];
    drawPredictBoard(ctx, c, {
      ...CARDS,
      rows: [
        { label: SHORT[0], options: PICKS, pick: this._picks[0] },
        { label: SHORT[1], options: PICKS, pick: this._picks[1] },
        { label: SHORT[2], options: PICKS, pick: this._picks[2] },
        { label: SHORT[3], options: RATIO_PICKS, pick: this._picks[3] },
      ],
      hit: this._hits,
    });
  }

  _drawNails(ctx, c, t) {
    chipRow(ctx, c, NAILS_CHIPS.map((text, i) => ({ text, bg: i === 3 ? c.accent : c.labelMuted })), 16, LAYOUT.chips);
    this._hits = [];
    drawPredictBoard(ctx, c, {
      ...CARDS,
      head: 'your record',
      headCol: c.s1,
      rows: [
        { label: SHORT[0], options: PICKS, pick: this._marks[0]?.real ?? null, mark: this._marks[0]?.pick ? this._marks[0] : null },
        { label: SHORT[1], options: PICKS, pick: this._marks[1]?.real ?? null, mark: this._marks[1]?.pick ? this._marks[1] : null },
        { label: SHORT[2], options: PICKS, pick: this._marks[2]?.real ?? null, mark: this._marks[2]?.pick ? this._marks[2] : null },
        { label: SHORT[3], options: RATIO_PICKS, pick: this._marks[3]?.real ?? null, mark: this._marks[3]?.pick ? this._marks[3] : null },
      ],
      hit: this._hits,
    });

  }

  _readout(c) {
    const k = this._stepKey;
    const on = this._on;
    const whatif = this._whatif;
    const i = KEYS.indexOf(k);
    const mk = (n) => (whatif && this._marks[n] && this._marks[n].pick ? { ok: this._marks[n].right } : null);
    let tiles = [];
    let verdict = null;
    if (k === 'gates') {
      tiles = on ? [
        { head: 'at the poke', value: '-50 mV', col: c.s1 },
        { head: 'travelled', value: '0 m', col: c.bad, mark: mk(0) },
        { head: 'muscle', value: 'still', col: c.bad },
      ] : [
        { head: 'at the poke', value: '-50 mV', col: c.s1 },
        { head: 'travelled', value: '1.00 m', col: c.good, mark: mk(0) },
        { head: 'muscle', value: 'breathing', col: c.good },
      ];
      verdict = on ? { text: 'no message at all', col: c.bad } : { text: 'all clear', col: c.good };
    } else if (k === 'lockout') {
      tiles = on ? [
        { head: 'the wave', value: 'both ways', col: c.warning },
        { head: 'the cable', value: 'rings', col: c.warning, mark: mk(1) },
        { head: 'muscle', value: 'seized', col: c.bad },
      ] : [
        { head: 'the wave', value: 'one way', col: c.s1 },
        { head: 'at the end', value: 'lost', col: c.good, mark: mk(1) },
        { head: 'muscle', value: 'breathing', col: c.good },
      ];
      verdict = on ? { text: 'rings, not carries', col: c.warning } : { text: 'one way, and lost', col: c.good };
    } else if (k === 'sleeve') {
      const v = this._cable.arrived ? fmtS(this._cable.arrivalMs) : (this._runT >= 0 ? fmtS(this._held) : fmtS(T_BARE * 1000));
      tiles = [
        { head: 'with sleeve', value: fmtS(T_SLEEVED * 1000), col: c.s2 },
        { head: 'stripped', value: v, col: c.warning, mark: mk(2) },
        { head: 'slower by', value: (SPEED_SLEEVED / SPEED_BARE) + TIMES, col: c.s8 },
      ];
      verdict = on ? { text: 'a body length: 1 s', col: c.warning } : { text: 'the sleeves: it hops', col: c.good };
    } else {
      tiles = [
        { head: 'nerve, fast', value: fmtS(T_SLEEVED * 1000), col: c.s2 },
        { head: 'copper wire', value: fmtS(T_WIRE * 1000), col: c.s5 },
        { head: 'faster by', value: bigNum(RATIO) + TIMES, col: c.warning, mark: mk(3) },
      ];
      verdict = on ? { text: bigNum(RATIO) + ' times slower', col: c.warning } : { text: 'same numbers', col: c.good };
    }
    return {
      ...CARDS,
      head: whatif ? 'your record' : 'the run shows',
      tiles,
      verdict,
      age: this._doneAge >= 0 ? Math.max(0, this.age - this._doneAge) : 0,
    };
  }
}
