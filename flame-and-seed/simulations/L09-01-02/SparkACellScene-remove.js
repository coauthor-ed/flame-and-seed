/**
 * SparkACellScene-remove - blk-l09-01-02-s02 (observe) and blk-l09-01-02-s03
 * (what-if). Ajji's bench with yesterday's passing cell on it. Change one part
 * of it, run a hundred hours, and read the Prologue card the failure matches.
 *
 * Beats (s02's eight paragraphs, splitSteps() counts 8):
 *   0 Lens           - a hundred hours per removal; the deck lies beside the bench.
 *   1 No turbine     - the till empties in seconds, the pumps stop, the inside levels.
 *   2 No wall        - the parts drift out, and the staircase goes with them.
 *   3 No tape, then no copyist: the machines wear out; one span, no second bubble.
 *   4 No supply      - the fire goes out slowly and the coins are spent down.
 *   5 No water       - the till stays full, because nothing can start.
 *   6 Too much heat  - the fold comes apart and can never come back.
 *   7 No pumps       - the inside levels while the coins pile up unused.
 *
 * The same file plays s03 as a what-if (STEP setup / run / nails), so it declares
 * BEAT_MAPS for both counts: setup asks the learner to match each removal to a
 * card before the bench unlocks, run turns the dial through the removals, and
 * nails keeps the result under two takeaway chips.
 *
 * Canvas: the bubble, its parts and the hundred hours are continuous motion;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  mix, darken, lighten, ellipse, rr, pill, popAt, leader, drawCard, drawFlame,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Run, HOURS, REMOVALS, REMOVAL_IDS, BEAT_REMOVALS, DECK, CARD_COL,
  byId, optLabel, headLabel, drawBench, drawBubble, drawCoins, drawTape, drawRibosome, drawCopyist,
  drawTurbine, drawPump, drawEnzyme, drawSupply, drawCardFace, drawReadout, drawValleyGauge, drawDiya,
} from './SparkCellKit.js';

// The observe map: one stage per paragraph of s02.
const S_LENS = 0, S_NO_TURBINE = 1, S_NO_WALL = 2, S_TAPE_THEN_COPYIST = 3,
  S_NO_SUPPLY = 4, S_NO_WATER = 5, S_TOO_MUCH_HEAT = 6, S_NO_PUMPS = 7;
// The what-if map: s03's three STEPs. Their own ids, so one scene plays both.
const W_SETUP = 8, W_RUN = 9, W_NAILS = 10;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_NO_TURBINE, dwellMs: null }],
  [{ idx: S_NO_WALL, dwellMs: null }],
  [{ idx: S_TAPE_THEN_COPYIST, dwellMs: null }],
  [{ idx: S_NO_SUPPLY, dwellMs: null }],
  [{ idx: S_NO_WATER, dwellMs: null }],
  [{ idx: S_TOO_MUCH_HEAT, dwellMs: null }],
  [{ idx: S_NO_PUMPS, dwellMs: null }],
];
const WHATIF_MAP = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

const REC = { x: 392, y: 30, w: 272, h: 484, rowH: 56, rows: 62 };
// The deck's six faces, held out to be tapped on the setup beat.
/** How long the verdict chip has left to pop in; after that the counter stops. */
const VERDICT_S = 1.6;
// The bubble on the bench, and the ring its parts sit on.
const BX = 226, BY = 246, BR = 112;
// Where each part sits on the ring, in o'clock, so the state chip can point at it.
const PART_CLOCK = {
  tape: 10.2, copyist: 3.4, turbine: 5.4, pumps: 12, supply: 12, water: 6, heat: 7.6,
};
const DECK_X = [100, 212, 324];
const DECK_Y = [360, 442];
const DEALT = ['flame', 'boiled', 'dryseed', 'mule', 'machine', 'none'];

export class SparkACellSceneRemove extends StoryScene {
  static CONTINUOUS = false;      // every run is a bounded hundred hours: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 8: BEAT_STEP_MAP, 3: WHATIF_MAP };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A cell bubble on a lit bench, with the tape, the ribosome, the copyist, the staircase and turbine, the pumps ' +
    'and a saucer of sugar. Under the bubble a bar reads the energy in the till against a dashed valley floor, the ' +
    'level below which nothing stays alive. Change one part of the bench and run a hundred hours: without the ' +
    'turbine the till of coins empties in seconds and the inside levels; without the wall the parts drift out, the ' +
    'staircase goes with them and the sugar burns once and is gone; without the tape the machines wear out and are ' +
    'not replaced; without the copyist one span lives and no second bubble follows; without sugar and light the ' +
    'fire goes out slowly; without water nothing is spent because nothing can start, and the till stays full; with ' +
    'too much heat the fold of the machines comes apart and stays apart; without the pumps the inside levels while ' +
    'the coins pile up unused. Each failure is matched to the Prologue card it most resembles, and a record beside ' +
    'the bench fills in one row at a time.';

  static CONTROLS = [
    {
      type: 'select', id: 'part', label: 'On the bench:',
      options: [{ value: 'none', label: 'nothing' }, ...REMOVALS.map((r) => ({ value: r.id, label: optLabel(r) }))],
    },
    { type: 'button', id: 'run', label: 'Run 100 hours' },
    { type: 'button', id: 'clear', label: 'Put it all back' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new Run();
    this._part = null;              // the removal armed on the bench
    this._done = {};                // removal id -> what its run showed
    this._guess = {};               // removal id -> the card the learner predicted
    this._arm = null;               // the removal this beat asks for
    this._held = null;              // the card face the learner is holding
    this._verdict = -1;             // seconds since the last run landed
    this._readout = this._run.snapshot();
    this._readoutTick = -1;
    this._turned = false;
  }

  // -- Lens ------------------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 7); g.moveTo(x, y); g.lineTo(x + 6, y + 3); g.stroke();
        },
        text: 'a hundred hours per removal', sub: 'nine seconds on screen',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 15, y - 12, 30, 24, 5); g.fillStyle = darken(c.warning, 0.3); g.fill();
          rr(g, x - 15, y - 15, 30, 24, 5); g.fillStyle = c.warning; g.fill();
          rr(g, x - 10, y - 11, 20, 13, 3); g.fillStyle = c.bgDeep; g.fill();
        },
        text: "the Prologue's deck beside the bench", sub: 'every card at one size',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.strokeStyle = c.s1; g.lineWidth = 3; g.stroke();
          g.beginPath(); g.arc(x + 2, y - 1, 6, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
        },
        text: 'the card it most resembles', sub: 'a judgement, not a rule',
      },
    ];
  }

  // -- Beats -------------------------------------------------------------------------

  enter(stage) {
    const whatif = stage >= W_SETUP;
    this._verdict = -1;
    this._held = null;
    this._turned = false;
    if (whatif) {
      this._arm = null;
      if (stage === W_SETUP) { this._done = {}; this._guess = {}; this._part = null; }
    } else {
      this._arm = BEAT_REMOVALS[stage]?.[0] ?? null;
      this._part = this._arm;
      if (stage === S_LENS) { this._done = {}; this._part = null; }
    }
    this._run.reset(this._part);
    this._readout = this._run.snapshot();
    this._readoutTick = Math.floor(this._run.t);
    this.requestUiUpdate?.();
  }

  // -- Controls -----------------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS || this.stage === W_SETUP; }
  isControlDisabled(id) { return this._run.running && id !== 'clear'; }

  getControlValue(id) { return id === 'part' ? (this._part ?? 'none') : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'part') {
      this._part = value === 'none' ? null : value;
      this._arm = this._part;
      this._turned = true;
    } else if (id === 'run') {
      this._run.start(this._part);
      this._verdict = -1;
    } else if (id === 'clear') {
      this._done = {};
      this._guess = {};
      this._part = null;
      this._arm = null;
      this._run.reset(null);
      this._verdict = -1;
    }
    this._verdict = -1;
    this.requestUiUpdate?.();
  }

  // -- Pointer: a card in the deck, then a row of the record --------------------------

  pointerUp(p) {
    if (this._run.running) return;
    if (this.stage === W_SETUP) {
      const card = this._deckHit(p);
      if (card) { this._held = this._held === card ? null : card; return; }
    }
    const row = this._rowHit(p);
    if (row < 0) return;
    const id = REMOVAL_IDS[row];
    if (this.stage === W_SETUP) {
      if (this._held) { this._guess[id] = this._held; this._held = null; }
      else { this._part = this._part === id ? null : id; this._turned = true; }
    } else {
      this._part = this._part === id ? null : id;
      this._arm = this._part;
      this._turned = true;
    }
    this._run.reset(this._part);
    this._verdict = -1;
    this.requestUiUpdate?.();
  }

  _deckHit(p) {
    if (p.y < 316 || p.y > 486) return null;
    for (let r = 0; r < DECK_Y.length; r++) {
      if (Math.abs(p.y - DECK_Y[r]) > 34) continue;
      for (let i = 0; i < DECK_X.length; i++) {
        if (Math.abs(p.x - DECK_X[i]) < 52) return DEALT[r * 3 + i];
      }
    }
    return null;
  }

  _rowHit(p) {
    if (p.x < REC.x - 6 || p.x > REC.x + REC.w + 6) return -1;
    const i = Math.floor((p.y - REC.rows) / REC.rowH);
    return i >= 0 && i < REMOVAL_IDS.length ? i : -1;
  }

  // -- Frame ---------------------------------------------------------------------------

  update(d) {
    if (this._verdict >= 0 && this._verdict < VERDICT_S) this._verdict += d;
    // the readout is held, and only re-read while the run is moving
    const tick = Math.floor(this._run.t);
    if (this._run.running && tick !== this._readoutTick) {
      this._readoutTick = tick;
      this._readout = this._run.snapshot();
    }
    if (!this._run.step(d)) return;
    this._readoutTick = Math.floor(this._run.t);
    this._readout = this._run.snapshot();      // the last reading is the exact one
    const id = this._part;
    if (id) {
      this._done[id] = { hour: HOURS, first: this._run.firstFail() };
      this._verdict = 0;
      this.celebrate(210, 200, 24);
    }
    // the tape beat reads two cards: after the tape, the copyist
    if (this.stage === S_TAPE_THEN_COPYIST && id === 'tape') {
      this._verdict = -1;                    // the tape's verdict has already been shown
      this._part = 'copyist';
      this._arm = 'copyist';
      this._run.reset('copyist');
      this._readout = this._run.snapshot();  // the bench at rest, not the tape's last frame
      this._readoutTick = 0;
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._run.running || (this._verdict >= 0 && this._verdict < VERDICT_S); }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    if (this.stage === S_LENS) { this._drawQuiet(ctx, c, t); return; }
    if (this.stage === W_SETUP) this._drawSetup(ctx, c, t);
    else { this._drawBench(ctx, c, t); this._drawHint(ctx, c, t); }
    this._drawRecord(ctx, c, t);
  }

  /** Behind the Lens card: the passing set on a quiet bench, and nothing else. */
  _drawQuiet(ctx, c, t) {
    drawBubble(ctx, c, BX, BY, BR, {});
    this._drawParts(ctx, c, t, { coins: 0.72, inside: 0.95, mach: 0.9 }, null);
  }

  /** The bubble and its parts, mid-run or at rest. */
  _drawBench(ctx, c, t) {
    const r = this._run;
    const s = this._readout;
    const live = r.running || !r.part ? 1 : 0.35;
    drawBubble(ctx, c, BX, BY, BR, { missing: r.part === 'wall', gone: r.gone() });
    const pumpLive = r.part === 'pumps' ? 0 : s.inside;
    ctx.save();
    if (r.part === 'pumps') ctx.globalAlpha = 0.26;
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 0.95;
      drawPump(ctx, c, BX + Math.cos(a) * BR, BY + Math.sin(a) * BR, a + Math.PI / 2, { live: pumpLive });
    }
    ctx.restore();
    this._drawParts(ctx, c, t, s, r.part, r.gone());
    // the sugar and the lamp stand outside the wall, where the supply is
    ctx.save();
    if (r.part === 'supply') ctx.globalAlpha = 0.2;
    drawSupply(ctx, c, 66, 262, 0.92, t, { live: r.part === 'supply' ? 0 : live });
    ctx.restore();
    pill(ctx, c, 'supply', 66, 330, { bg: r.part === 'supply' ? c.warning : c.labelMuted, size: 14 });
    if (r.flare() > 0.02) {
      ctx.save();
      ctx.globalAlpha = r.flare();
      ctx.beginPath();
      ctx.arc(BX, BY, BR * 0.94, 0, Math.PI * 2);
      ctx.fillStyle = c.flame;
      ctx.fill();
      ctx.restore();
      drawFlame(ctx, c, BX, BY - 12, 2.6, t);
    }
    this._drawFace(ctx, c, BX, BY, r, s);
    // what the bench is doing, and how far through the hundred hours it is
    pill(ctx, c, headLabel(r.part ? byId(r.part) : null), BX, 44, { bg: r.part ? c.warning : c.good, size: 15 });
    pill(ctx, c, r.done ? 'a hundred hours' : r.running ? `hour ${Math.floor(r.h)} of 100` : 'not run yet',
      BX, 74, { bg: r.done ? c.good : c.labelMuted, size: 14 });
    if (r.part && PART_CLOCK[r.part]) {
      const a = (PART_CLOCK[r.part] / 12) * Math.PI * 2 - Math.PI / 2;
      const rr2 = r.part === 'wall' || r.part === 'pumps' ? BR : 84;
      leader(ctx, BX, 92, BX + Math.cos(a) * rr2, BY + Math.sin(a) * rr2, c.warning, 0.7);
    }
    // the bench's own instrument, top left: how much is in the till, against
    // the valley floor below which nothing on the Hill stays alive
    drawValleyGauge(ctx, c, {
      x: 14, y: 18, w: 140, h: 70,
      title: `till ${Math.round(s.coins * 100)}%`,
      u: s.coins, col: s.coins > 0.15 ? c.warning : c.labelMuted,
    });
    drawReadout(ctx, c, {
      x: 60, y: 388, w: 300, rh: 28,
      rows: [
        { label: 'inside', value: s.inside > 0.6 ? 'held' : s.inside > 0.15 ? 'going flat' : 'level', bg: s.inside > 0.6 ? c.s1 : c.s6, ink: c.label },
        { label: 'second copy', value: s.second ? 'alive' : 'none', bg: s.second ? c.good : c.labelMuted, ink: c.label },
      ],
    });
  }

  /**
   * The parts, laid round the inside of the wall on a ring so the middle of the
   * bubble is left for its face. Each part fades out when it is the one taken
   * away - and the staircase goes too when the wall does, since the flame is
   * the loop with neither. `geo` moves the ring for a bubble that is not the
   * bench's own: the what-if's setup beat draws a smaller one of its own.
   */
  _drawParts(ctx, c, t, s, part, drift = 0, geo = null) {
    const cx = geo?.cx ?? BX, cy = geo?.cy ?? BY, k = geo?.k ?? 1;
    const at = (clock, rad) => {
      const a = (clock / 12) * Math.PI * 2 - Math.PI / 2;
      return { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad };
    };
    const out = (id) => part === id || (part === 'wall' && id === 'turbine');
    const dim = (id) => { if (out(id)) ctx.globalAlpha = 0.26; };
    const R = (geo?.r ?? 66) + drift * 44;
    const p1 = at(10.2, R), p2 = at(1.4, R), p3 = at(3.4, R - 6);
    const p4 = at(5.4, R - 4), p5 = at(7.6, R - 6), p6 = at(8.8, R);
    const un = s.unfold ?? 0;
    ctx.save(); dim('tape'); drawTape(ctx, c, p1.x, p1.y, 0.9 * k, t, { beads: 16 }); ctx.restore();
    ctx.save(); dim('tape'); drawRibosome(ctx, c, p2.x, p2.y, 0.92 * k, t, {}); ctx.restore();
    ctx.save(); dim('copyist'); drawCopyist(ctx, c, p3.x, p3.y, 0.95 * k, t, {}); ctx.restore();
    ctx.save(); dim('turbine');
    drawTurbine(ctx, c, p4.x, p4.y, 0.84 * k, t, { live: part === 'turbine' || part === 'wall' ? 0 : 1 });
    ctx.restore();
    drawEnzyme(ctx, c, p5.x, p5.y, 0.8 * k, t, { live: s.coins > 0.05 ? 1 : 0.15, ph: 1, unfold: un });
    drawEnzyme(ctx, c, p6.x, p6.y, 0.8 * k, t, { live: s.coins > 0.05 ? 1 : 0.15, ph: 3, unfold: un });
    drawCoins(ctx, c, cx - 4, cy + (geo?.ty ?? 74), s.coins, { s: 0.95, till: true });
  }

  _drawFace(ctx, c, bx, by, r, s) {
    const up = !r.part || (s.inside > 0.4 && s.coins > 0.1);
    const col = up ? c.s5 : c.labelMuted;
    const y = by - 4;
    for (const k of [-1, 1]) {
      ellipse(ctx, bx + k * 21, y, 9, up ? 10 : 6);
      ctx.fillStyle = lighten(col, 0.8);
      ctx.fill();
      ellipse(ctx, bx + k * 21 + 2, y + 1.5, 4.5, up ? 5 : 3);
      ctx.fillStyle = darken(col, 0.75);
      ctx.fill();
    }
    ctx.beginPath();
    if (r.flare() > 0.2) ctx.arc(bx, y + 18, 11, Math.PI, 0);
    else if (up) ctx.arc(bx, y + 6, 11, 0.15 * Math.PI, 0.85 * Math.PI);
    else { ctx.moveTo(bx - 9, y + 18); ctx.lineTo(bx + 9, y + 15); }
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  /** The record: one row per removal, filling in as the learner runs them. */
  _drawRecord(ctx, c, t) {
    drawCard(ctx, c, REC.x, REC.y, REC.w, REC.h);
    pill(ctx, c, "Ajji's record", REC.x + 14, REC.y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
    REMOVALS.forEach((rem, i) => {
      const y = REC.rows + i * REC.rowH;
      const done = !!this._done[rem.id];
      const armed = this._part === rem.id;
      rr(ctx, REC.x + 10, y, REC.w - 20, REC.rowH - 8, 9);
      ctx.fillStyle = armed ? mix(c.bgDeep, c.warning, 0.18) : mix(c.bgDeep, c.raised, 0.5);
      ctx.fill();
      pill(ctx, c, rem.short, REC.x + 26, y + 15, { bg: armed ? c.warning : c.labelMuted, size: 14, align: 'left' });
      if (done) {
        const id = rem.card ?? 'none';
        drawCardFace(ctx, c, id, REC.x + 40, y + 34, 0.42, t);
        pill(ctx, c, DECK[id].tag, REC.x + 58, y + 34, { bg: CARD_COL(c, id), size: 14, align: 'left' });
      } else if (this._guess[rem.id]) {
        pill(ctx, c, `you: ${DECK[this._guess[rem.id]].tag}`, REC.x + 24, y + 35, { bg: c.accent, size: 14, align: 'left' });
      } else if (armed) {
        pill(ctx, c, 'press Run', REC.x + 24, y + 35, { bg: c.warning, size: 14, align: 'left' });
      }
    });
  }

  /** The what-if's setup: Kabir's flame, the deck held out, the record still empty. */
  _drawSetup(ctx, c, t) {
    drawKabir(ctx, c, 84, 132, 0.8, 'proud', t);
    drawDiya(ctx, c, 150, 150, 0.9, t, 1);
    pill(ctx, c, 'that is the flame', 102, 206, { bg: c.flame, size: 14 });
    drawBubble(ctx, c, 266, 232, 80, {});
    // this bubble is its own: its parts ride its ring, not the bench's
    this._drawParts(ctx, c, t, { coins: 0.85, inside: 0.95, mach: 0.9 }, null, 0,
      { cx: 266, cy: 232, r: 44, k: 0.72, ty: 52 });
    this._drawFace(ctx, c, 266, 232, { part: null, flare: () => 0 }, { inside: 0.95, coins: 0.85 });
    const p = popAt(this.age, 0.4);
    if (p) pill(ctx, c, 'predict: which card?', 268, 46, { bg: c.accent, size: 15, ...p });
    // the deck, two rows of three, each face tappable
    pill(ctx, c, "the Prologue's deck", 212, 312, { bg: c.labelMuted, size: 14 });
    const hint = popAt(this.age, 0.8);
    if (hint) pill(ctx, c, 'tap a card, then a row', 212, 500, { bg: c.accent, size: 15, ...hint });
    DEALT.forEach((id, i) => {
      const x = DECK_X[i % 3], y = DECK_Y[i < 3 ? 0 : 1];
      const held = this._held === id;
      drawCard(ctx, c, x - 48, y - 32, 96, 64, held ? 1 : 0.92);
      drawCardFace(ctx, c, id, x, y - 6, 0.56, t);
      pill(ctx, c, DECK[id].tag, x, y + 22, { bg: held ? c.accent : CARD_COL(c, id), size: 14, scale: held ? 1.1 : 1 });
    });
  }

  _drawHint(ctx, c, t) {
    if (this._run.running) return;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this._verdict >= 0) {
      const rem = byId(this._part);
      if (rem) {
        const p = popAt(this._verdict, 0);
        const guess = this._guess[rem.id];
        if (p) pill(ctx, c, rem.card ? `${DECK[rem.card].tag}: ${rem.fails}` : `no card fits: ${rem.fails}`,
          208, 500, { bg: rem.card ? CARD_COL(c, rem.card) : c.warning, size: 14, ...p });
        if (p && guess !== undefined) {
          const right = guess === (rem.card ?? 'none');
          pill(ctx, c, right ? 'your pick was right' : `you said ${DECK[guess].tag}`,
            208, 476, { bg: right ? c.good : c.warning, size: 14, ...p });
        }
      }
      return;
    }
    if (this.stage === W_NAILS) {
      pill(ctx, c, 'every card: the loop, one piece missing', 208, 500, { bg: c.accent, size: 14 });
      return;
    }
    if (this._arm && !this._part) return;             // the beat names it already
    if (this.stage === W_RUN && !this._turned) {
      pill(ctx, c, 'turn the dial, then run', 208, 500, { bg: c.accent, size: 15, scale: pulse });
    } else {
      pill(ctx, c, this._part ? 'press Run 100 hours' : 'tap a row, then Run', 208, 500,
        { bg: c.accent, size: 15, scale: pulse });
    }
  }
}
