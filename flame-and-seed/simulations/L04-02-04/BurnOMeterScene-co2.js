/**
 * BurnOMeterScene-co2 - blk-l04-02-04-s02 (observe) and blk-l04-02-04-s03
 * (what-if). The Burn-O-Meter: try to burn carbon dioxide on a spoon clamped
 * over a real spirit lamp, read the atom's score on the III.3 scoreboard, read
 * the sim's refusal; then water, sand and rust; then wax again to check the
 * burner works; then open the push-back panel and put energy into carbon dioxide
 * and water together.
 *
 * Attached to two slides with different beat counts, so both beat maps live side
 * by side: five paragraphs on the observe slide, setup / run / nails on the
 * what-if.
 *
 * Beats, observe map (splitSteps counts 5):
 *   0 Lens   - the burner is real; the scores are the III.3 rule; the energy-in
 *               arrow is deliberately plain, with no mechanism drawn.
 *   1 CO2    - carbon dioxide on the spoon, carbon at +4: the sim refuses.
 *   2 Ash    - water (hydrogen +1), sand (silicon +4), rust (iron +3): all refuse.
 *   3 Wax    - wax again: the burner does work, the carbon climbs -2 to +4.
 *   4 Push   - the push-back panel: carbon dioxide and water, energy in, a sugar.
 *
 * Beats, what-if map (splitSteps counts 3):
 *   0 setup  - four spoons, four ashes, Kabir's predict chip. Controls hidden.
 *   1 run    - the "CO2 is a fuel" dial; OFF is the world as measured.
 *   2 nails  - every spoon refused, so every score sits where it always sat.
 *
 * Canvas: the flame, the rising heat, the panel's running arrow and the score
 * marker climbing are the model, so they move; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, rr, font, mix, drawWall, drawShelf, drawFlame, drawCard,
  SPOONS, SPOON_ORDER, scoreLabel, LADDER,
  BurnOMeter, drawLamp, drawStand, drawSpoon, drawScoreBoard, drawRunCard,
  drawPushPanel, drawScoreStrip, drawHeatLines, drawCross, drawTick, drawThermometer, drawAshHeap, drawSprout,
} from './BurnOMeterKit.js';
import { drawKabir } from '../shared/CastKit.js';

// -- Stages ---------------------------------------------------------------------------
const S_LENS = 0, S_CO2 = 1, S_ASH = 2, S_WAX = 3, S_PUSH = 4;
const W_SETUP = 5, W_RUN = 6, W_NAILS = 7;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_CO2, dwellMs: null }],
  [{ idx: S_ASH, dwellMs: null }],
  [{ idx: S_WAX, dwellMs: null }],
  [{ idx: S_PUSH, dwellMs: null }],
];
const MAP_WHATIF = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

// -- Bench layout ---------------------------------------------------------------------
const BENCH = 470;
const LAMP_X = 110;
const SPOON_X = 120, SPOON_Y = 292, GRIP_X = 256, GRIP_Y = 224;
const ROD_X = 306;
const CARD_X = 380, CARD_W = 284;
const BOARD = { x: CARD_X, y: 52, w: CARD_W, h: 214 };
const RUNS = { x: CARD_X, y: 278, w: CARD_W };
const HINT = { x: 210, y: 118 };
const PANEL = { x: 24, y: 118, w: 632, h: 224 };
const STRIP = { x: 24, y: 352, w: 632, h: 76 };
const TRAY = { x: 56, y: 150, w: 608, h: 230 };
// four spoons that all sit inside TRAY: the fourth used to cross its right edge
const SPOON_XS = [110, 272, 434, 596];
const CASCADE = ['water', 'sand', 'rust'];   // the three the run beat names

export class BurnOMeterSceneCo2 extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: every run is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 5: BEAT_STEP_MAP, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'The Burn-O-Meter. Five spoons on a stand over a real spirit lamp: carbon dioxide, water, sand, rust and candle ' +
    'wax. Pick one and try to burn it. The scoreboard reads the scoreboard rule: carbon in carbon dioxide is plus 4, ' +
    'hydrogen in water plus 1, silicon in sand plus 4, iron in rust plus 3. The burner lights none of those and gives ' +
    'no heat, because each of those atoms has already lost everything to oxygen, iron excepted: plus 3 is where ' +
    'nearly all of it stays, and only something far stronger than air could take iron higher. Wax does light: its ' +
    'carbons read minus 2, climb to plus 4, and it gives 46 kilojoules per gram. The push-back panel then takes ' +
    'carbon dioxide and water with energy in, and a sugar comes out with its carbons at zero and oxygen released.';

  static CONTROLS = [
    { type: 'select', id: 'spoon', label: 'Spoon:', options: SPOON_ORDER.map((k) => ({ value: k, label: SPOONS[k].label })) },
    { type: 'button', id: 'burn', label: 'Try to burn' },
    { type: 'button', id: 'push', label: 'Put energy in' },
    { type: 'button', id: 'off', label: 'CO2 is a fuel: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'CO2 is a fuel: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._meter = new BurnOMeter();
    this._vAge = -1;        // seconds since the last result appeared (drives the pops)
    this._wait = -1;        // what-if cascade gap; -1 when nothing is queued
    this._nextKey = 'co2';
    this._dialled = false;
    this.mode = 'off';
  }

  lensRows(c) {
    return [
      { icon: (g, x, y, t) => drawFlame(g, c, x, y + 10, 0.5, t), text: 'the burner is real' },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x - 4, y + 11); g.lineTo(x - 4, y - 11);
          g.strokeStyle = c.s6; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
          g.beginPath(); g.arc(x - 4, y - 11, 6, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
        },
        text: 'scores use the Tug-of-War rule',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x - 16, y); g.lineTo(x + 10, y);
          g.strokeStyle = c.warning; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
          g.beginPath(); g.moveTo(x + 18, y); g.lineTo(x + 7, y - 7);
          g.lineTo(x + 7, y + 7); g.closePath(); g.fillStyle = c.warning; g.fill();
        },
        text: 'energy in: a plain arrow',
        sub: 'no mechanism drawn, on purpose',
      },
    ];
  }

  // -- Beats -------------------------------------------------------------------------
  enter(stage) {
    this._meter.halt();
    if (stage === S_LENS || stage === S_CO2) { this._meter.reset('co2'); this._vAge = -1; }
    if (stage === S_ASH) {
      // arrive on the first spoon this beat has not shown yet (water, then the rest)
      const next = SPOON_ORDER.find((k) => k !== 'wax' && !this._meter.log[k]);
      if (next) this._meter.pick(next);
    }
    if (stage === S_WAX) this._meter.pick('wax');
    if (stage === W_SETUP || stage === W_RUN) { this._meter.reset('co2'); this._dialled = false; }
    if (stage === S_PUSH) this._meter.pick('co2');
    this._wait = -1;
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'off' || id === 'on') return st !== W_RUN && st !== W_NAILS;
    if (id === 'push') return st !== S_PUSH;
    if (id === 'spoon') return st === S_CO2 || st === S_WAX || st === S_PUSH || st >= W_SETUP;
    // 'burn': the setup beat only draws the four finished spoons and asks for a
    // prediction, so a burn there would start a run nothing on that beat shows.
    return st === S_PUSH || st === W_SETUP;
  }

  isControlDisabled(id) {
    if (id === 'off' || id === 'on') return false;   // the dial is never locked
    return this._meter.busy || this._wait >= 0;
  }

  getControlValue(id) { return id === 'spoon' ? this._meter.key : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'spoon' && SPOONS[value]) { this._meter.pick(value); this._vAge = -1; }
    else if (id === 'burn') { if (this._meter.tryBurn()) this._vAge = 0; }
    else if (id === 'push') { if (this._meter.push()) this._vAge = 0; }
    else if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._meter.reset('co2');      // the spoon the run beat is about
      this._meter.world = id === 'on' ? 'kabir' : 'real';
      this._wait = -1;        // drop any queued cascade: the record just went blank
      this._nextKey = 'co2';
      this._vAge = -1;
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------------
  update(d) {
    if (this._vAge >= 0) this._vAge += d;
    const ended = this._meter.step(d);
    if (ended === 'burn') { this._vAge = 0; this.celebrate(SPOON_X, 250, 30); }
    else if (ended === 'refuse') this._vAge = 0;
    else if (ended === 'push') { this._vAge = 0; this.celebrate(W / 2, 250, 18); }
    this._cascade(d);
  }

  /**
   * What-if run: after the learner's own attempt the sim shows the same refusal
   * for water, sand and rust, one at a time, and the record fills up. The queue
   * is exactly those three, so it always drains and the loop can park.
   */
  _cascade(d) {
    const st = this.stage;
    if (st !== W_RUN && st !== W_NAILS) return;
    if (this._meter.busy) return;
    if (this._wait < 0 && this._meter.log.co2) {
      const next = CASCADE.find((k) => !this._meter.log[k]);
      if (next) {
        this._nextKey = next;
        this._wait = 0;
      } else if (this._meter.key !== 'co2') {
        this._meter.pick('co2');      // the queue has drained: put the carbon back on the spoon
      }
    }
    if (this._wait < 0) return;
    this._wait += d;
    if (this._wait >= 0.6) {
      this._wait = -1;
      this._meter.pick(this._nextKey);
      this._meter.tryBurn();
    }
  }

  busy() { return this._meter.busy || this._wait >= 0; }

  pointerUp(p) {
    const st = this.stage;
    if (st === S_LENS || st === W_SETUP || this._meter.busy) return;
    if (st === S_PUSH) { if (this._meter.push()) this._vAge = 0; return; }
    // the burner
    if (p.x > LAMP_X - 70 && p.x < LAMP_X + 70 && p.y > 380 && p.y < BENCH) {
      if (this._meter.tryBurn()) this._vAge = 0;
      return;
    }
    // the spoon: jump to the next spoon not tried yet
    if (Math.hypot(p.x - SPOON_X, p.y - SPOON_Y) < 74) {
      const next = SPOON_ORDER.find((k) => !this._meter.log[k])
        ?? SPOON_ORDER[(SPOON_ORDER.indexOf(this._meter.key) + 1) % SPOON_ORDER.length];
      this._meter.pick(next);
      this._vAge = -1;
    }
  }

  // -- Draw -------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, W - 8, BENCH);
    if (this.stage === S_PUSH) this._drawPush(ctx, c, t);
    else if (this.stage === W_SETUP) this._drawSetup(ctx, c, t);
    else this._drawRig(ctx, c, t);
  }

  /** The rig beats: the lamp, the clamped spoon, the scoreboard and the record. */
  _drawRig(ctx, c, t) {
    const m = this._meter;
    const s = m.read;

    drawStand(ctx, c, ROD_X, BENCH, 140, 214, GRIP_X);
    drawSpoon(ctx, c, SPOON_X, SPOON_Y, GRIP_X, GRIP_Y, m.key, m.load, t);
    drawLamp(ctx, c, LAMP_X, BENCH, m.lit, t);
    drawHeatLines(ctx, c, LAMP_X, BENCH - 84, m.heat, t);
    if (m.heat > 0.02) {
      const q = this._vAge < 0 ? null : popAt(this._vAge, 0.1);
      pill(ctx, c, `${s.kj} kJ/g`, LAMP_X, BENCH - 126, { bg: c.good, size: 17, display: true, ...(q || {}) });
    }
    if (m.res && !m.busy) {
      if (m.res === 'burn') drawTick(ctx, c, 44, 238, 18, c.good);
      else drawCross(ctx, c, 44, 238, 18, c.bad);
    }
    // the thermometer: does any heat reach the water?
    drawThermometer(ctx, c, 206, BENCH + 2, m.heat, m.heat > 0.02 ? c.flame : c.labelMuted);

    this._drawTopChips(ctx, c, t);
    if (this.stage !== S_LENS) {
      drawScoreBoard(ctx, c, BOARD.x, BOARD.y, BOARD.w, BOARD.h, {
        title: s.readName, atom: s.read, value: m.mark, text: m.shown, held: m.busy,
        top: s.top, cap: !s.soft,
      });
      drawRunCard(ctx, c, RUNS.x, RUNS.y, RUNS.w, m.log, m.key);
    }
    this._drawHint(ctx, c, t);
  }

  _drawTopChips(ctx, c, t) {
    const m = this._meter;
    const s = m.read;
    let x = 24;
    x += pill(ctx, c, s.label, x, 32, { bg: c.s5, size: 15, align: 'left' }).w + 10;
    x += pill(ctx, c, s.formula, x, 32, { bg: c.s7, size: 15, align: 'left' }).w + 10;
    pill(ctx, c, s.state, x, 32, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, s.fuel ? 'a long way to fall' : 'already burned', 24, 70, {
      bg: s.fuel ? c.good : c.s6, size: 15, align: 'left',
    });
    // a burn already shows its number on the bench; only a refusal needs a chip here
    const r = m.log[m.key];
    if (r && !m.busy && !r.ok) {
      pill(ctx, c, r.fake ? 'flame, no heat' : 'no heat', 368, 70, { bg: c.bad, size: 15, align: 'right' });
    }
  }

  /** The one chip that says what to do, or what just happened. */
  _drawHint(ctx, c, t) {
    const m = this._meter;
    const st = this.stage;
    const r = m.log[m.key];
    const q = this._vAge >= 0 ? popAt(this._vAge, 0.12) : null;
    let text = null, bg = c.accent, scale = 1;
    if (m.busy) {
      text = m.phase === 'refuse' ? 'trying to light it'
        : m.phase === 'burn' && !m.read.fuel ? 'a flame catches' : 'burning';
      bg = c.warning;
    }
    else if (m.res === 'burn' && r?.ok) { text = 'it burns: the score climbs'; bg = c.good; scale = q ? q.scale : 1; }
    else if (m.res === 'refuse' && m.world === 'kabir') { text = 'a flame, and no heat at all'; bg = c.bad; scale = q ? q.scale : 1; }
    else if (m.res === 'refuse' && !m.read.fuel) { text = 'no heat: nothing left to give'; bg = c.bad; scale = q ? q.scale : 1; }
    else if (st === S_CO2 || st === S_WAX) {
      text = st === S_WAX ? 'burn the wax: check the burner' : 'try to burn it';
      scale = 1 + 0.05 * Math.sin(t * 5);
    } else if (st === W_RUN) {
      text = this._dialled ? 'try to burn it' : 'turn the dial, then burn';
      scale = 1 + 0.05 * Math.sin(t * 5);
    } else if (st === W_NAILS) {
      const done = m.log.sand && m.log.rust && m.log.water;
      text = !done ? 'keep going' : m.log.wax?.ok ? 'only the wax burns' : 'all ash';
      bg = !done ? c.accent : m.log.wax?.ok ? c.warning : c.good;
      scale = q ? q.scale : 1;
    } else if (st === S_ASH) {
      text = r ? 'pick another spoon' : 'pick a spoon, then burn';
      scale = 1 + 0.05 * Math.sin(t * 5);
    }
    if (text) pill(ctx, c, text, HINT.x, HINT.y, { bg, size: 15, scale });
    if (st === W_NAILS && m.log.sand && m.log.rust && m.log.water && !m.busy) {
      const a = popAt(this._vAge < 0 ? 9 : this._vAge, 0.1);
      pill(ctx, c, '+4: nothing left to give', 170, HINT.y + 48, { bg: c.s6, size: 15, ...(a || {}) });
      pill(ctx, c, 'the valley floor', 170, HINT.y + 88, { bg: c.s5, size: 15, ...(a || {}) });
    }
  }

  /** The what-if setup: four spoons already tried, four heaps of ash, one question. */
  _drawSetup(ctx, c, t) {
    const keys = ['co2', 'water', 'sand', 'rust'];
    drawCard(ctx, c, TRAY.x, TRAY.y, TRAY.w, TRAY.h);
    keys.forEach((k, i) => {
      const s = SPOONS[k];
      const x = SPOON_XS[i];
      const bob = Math.sin(t * 2 + i * 1.3) * 1.5;
      // a small spoon, tipped, with nothing on it but ash
      ctx.save();
      ctx.translate(x, 250 + bob);
      ctx.rotate(-0.12);
      ctx.fillStyle = mix(c.label, c.labelMuted, 0.45);
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -3, 42, 24, 0, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.label, c.labelMuted, 0.25);
      ctx.fill();
      ctx.strokeStyle = mix(c.label, c.labelMuted, 0.45);
      ctx.lineCap = 'round';
      ctx.save();
      ctx.translate(36, -14);
      ctx.rotate(-0.72);
      rr(ctx, 0, -5, 32, 10, 5);
      ctx.fillStyle = mix(c.label, c.labelMuted, 0.45);
      ctx.fill();
      ctx.restore();
      ctx.restore();
      drawAshHeap(ctx, c, x, 244 + bob, 0.85, t);
      pill(ctx, c, 'ash', x, 186, { bg: c.s6, size: 15 });
      pill(ctx, c, s.formula, x, 352, { bg: c.s7, size: 15 });
    });
    pill(ctx, c, 'four spoons, four heaps of ash', W / 2, 414, { bg: c.bad, size: 16, display: true });
    drawKabir(ctx, c, 74, 512, 0.46, 'think', t);
    pill(ctx, c, 'Kabir', 74, 404, { bg: c.s5, size: 14 });
    drawSprout(ctx, c, 600, BENCH - 6, 1.15, t);
    pill(ctx, c, 'the seed', 600, 404, { bg: c.s3, size: 14 });
    pill(ctx, c, 'predict: can CO2 join more oxygen?', W / 2, 66, { bg: c.warning, size: 16, display: true });
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'commit before the dial turns', W / 2, 452, { bg: c.accent, size: 15, ...q });
  }

  /** The push-back panel beat: energy in, a sugar out, the carbons back to zero. */
  _drawPush(ctx, c, t) {
    const m = this._meter;
    const done = m.phase === 'push' || m.res === 'push';
    const k = m.phase === 'push' ? m.pushK : done ? 1 : 0;
    pill(ctx, c, 'push it back up', 24, 32, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'CO2 + H2O', 24, 70, { bg: c.s7, size: 15, align: 'left' });
    pill(ctx, c, done ? 'sugar and oxygen' : 'nothing yet', 656, 32, {
      bg: done ? c.good : c.labelMuted, size: 15, align: 'right',
    });
    drawPushPanel(ctx, c, PANEL, k, t, {});
    drawScoreStrip(ctx, c, STRIP.x, STRIP.y, STRIP.w, LADDER.hi, 0, done ? 1 : 0, t);
    if (!done) pill(ctx, c, 'put energy in', W / 2, 452, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    else {
      const q = popAt(this._vAge, 0.1);
      if (q) pill(ctx, c, 'carbons back at 0: and it costs', W / 2, 452, { bg: c.warning, size: 16, ...q });
    }
  }
}
