/**
 * WohlerFlaskScene - blk-l04-01-01-s03 (observe). Wohler's bench, 1828: a
 * retort of white mineral salt on an iron stand over an alcohol lamp, and a
 * thermometer beside it. Heat the salt, cool it, watch the crystals start at
 * 133 C; then put a dish of urea from urine beside them and check shape,
 * melting point and, in the cut-away, the molecule itself. Then run it all
 * again with the "vital force" dial turned on, and notice what it does.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens     - flasks and crystals are real-sized; the cut-away is a drawing
 *                nobody could make in 1828; time is sped up.
 *   1 Heat     - the learner lights the lamp. The salt melts at 144 C, the melt
 *                is held at 152 C, and the burner goes out.
 *   2 Cool     - the melt falls through 133 C, where the crystals appear. Then
 *                the dish of urea from urine slides in, and three checks are
 *                taken one at a time: shape, melting point, and the cut-away.
 *   3 Again    - the vital force dial (a joke dial: it does nothing), then the
 *                same run again. Same 133 C, same crystals. Kabir gets the face.
 *
 * Canvas: the melt boiling, the column falling, needles growing out of the pool
 * and two molecules opening up in the cut-away are all continuous motion.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, darken, alpha, rr, font, leader } from '../shared/StoryKit.js';
import {
  LAB, LAY, RUN, Flask, MeltPointCheck, drawBench, drawStand, drawBurner, drawRetort,
  drawThermo, drawDish, drawCutaway, drawTick, drawCross, drawRecordCard, cardRow,
  drawUrea, drawKabir,
} from './WohlerKit.js';

const S_LENS = 0, S_HEAT = 1, S_COOL = 2, S_AGAIN = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_HEAT, dwellMs: null }],
  [{ idx: S_COOL, dwellMs: null }],
  [{ idx: S_AGAIN, dwellMs: null }],
];

/** The three checks, in the order the paragraph takes them. */
const CHECKS = [
  { id: 'shape', label: 'shape', value: 'same shape' },
  { id: 'mpoint', label: 'both melt at', value: `${LAB.MP} \u00b0C` },
  { id: 'mol', label: 'molecule', value: 'same one' },
];

export class WohlerFlaskScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only a run moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    "Wohler's bench in 1828. A retort of white mineral salt sits on an iron stand over an alcohol lamp. Heat the " +
    'salt: it melts at 144 degrees and the melt is held at 152. Cool it: the melt falls through 133 degrees, and ' +
    'where the urea crystals start to grow. A dish of urea from urine is brought in beside it. The two crystals ' +
    'have the same shape, they melt at the same 133 degrees, and in the magnified cut-away they are the same ' +
    'molecule: one carbon, one oxygen, two nitrogens and four hydrogens. Turn the vital force dial on and heat ' +
    'the salt again: nothing changes. The crystals still start at 133 degrees, and the vital force had no effect.';

  static CONTROLS = [
    { type: 'button', id: 'heat', label: 'Heat the salt' },
    { type: 'button', id: 'cool', label: 'Cool it' },
    { type: 'button', id: 'shape', label: 'Compare shape' },
    { type: 'button', id: 'mpoint', label: 'Compare melting point' },
    { type: 'button', id: 'cut', label: 'Open the cut-away' },
    { type: 'button', id: 'off', label: 'Vital force: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Vital force: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Heat it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';              // the host highlights the dial button with this id
    this._flask = new Flask('urea');
    this._mp = new MeltPointCheck();
    this._did = {};                 // checks the learner has taken
    this._dialled = false;
    this._cheered = false;
    this._log = [];                 // one line per run, for the notebook strip
    this._cutAge = -1;
    this._shapeAge = -1;
    this._mpAge = -1;
    this._verdictAge = -1;
    this._dishIn = 0;               // 0..1, the dish of urine sliding onto the bench
  }

  // -- The Lens honesty card ---------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 15, y - 13, 30, 26, 7);
          g.fillStyle = darken(c.glass, 0.3); g.fill();
          rr(g, x - 15, y - 16, 30, 26, 7);
          g.fillStyle = mix(c.bgDeep, c.glass, 0.2); g.fill();
          g.beginPath(); g.arc(x + 16, y - 12, 9, 0, Math.PI * 2);
          g.fillStyle = c.glass; g.fill();
        },
        text: 'flasks and crystals: real size',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 4, y - 4, 8, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x + 8, y + 5, 5, 0, Math.PI * 2);
          g.fillStyle = c.s6; g.fill();
          g.beginPath(); g.moveTo(x - 10, y + 2); g.lineTo(x + 12, y - 8);
          g.strokeStyle = c.label; g.lineWidth = 2.5; g.stroke();
        },
        text: 'the cut-away is a drawing',
        sub: 'no one saw a molecule in 1828',
      },
      {
        icon: (g, x, y, t) => {
          g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 6) * 9, y + Math.sin(t * 6) * 9);
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 0.5) * 6, y + Math.sin(t * 0.5) * 6);
          g.stroke();
        },
        text: 'heating and cooling: 20\u00d7 faster',
        sub: 'the real run took minutes',
      },
    ];
  }

  // -- Beats --------------------------------------------------------------------

  enter(stage) {
    if (stage >= S_COOL) {
      // A beat reached directly must show its own crystals, so the model is
      // brought to the state the beat talks about.
      this._flask.reset();
      this._flask.phase = 'done';
      this._flask.temp = LAB.ROOM;
      this._flask.melt = 0.35;
      this._flask.crystals = 1;
      this._flask.reading = LAB.ROOM;
      this._flask.burner = false;
      this._flask.p = 1;
    } else {
      this._flask.reset();
    }
    this._mp = new MeltPointCheck();
    this._cutAge = this._did.mol ? 0 : -1;
    this._shapeAge = this._did.shape ? 0 : -1;
    this._mpAge = this._did.mpoint ? 0 : -1;
    this._verdictAge = -1;
    this._dishIn = stage >= S_COOL ? 1 : 0;
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'heat') return st !== S_HEAT || !this._flask.canHeat;
    if (id === 'cool') return st !== S_HEAT || !this._flask.canCool;
    if (id === 'shape' || id === 'mpoint' || id === 'cut') return st !== S_COOL;
    if (id === 'off' || id === 'on') return st !== S_AGAIN;
    if (id === 'again') return st !== S_AGAIN;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'off' || id === 'on') return false;
    if (this._flask.busy || this._mp.busy) return true;
    if (id === 'shape') return !!this._did.shape;
    if (id === 'mpoint') return !!this._did.mpoint;
    if (id === 'cut') return !!this._did.mol;
    if (id === 'again') return !this._dialled || this._flask.phase !== 'done';
    return false;
  }

  getControlValue() { return undefined; }

  onControlChange(id) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'heat') this._flask.heat();
    else if (id === 'cool') this._flask.cool();
    else if (id === 'shape') { this._did.shape = true; this._shapeAge = 0; }
    else if (id === 'mpoint') { this._did.mpoint = true; this._mpAge = 0; this._mp.start(); }
    else if (id === 'cut') this._openCutaway();
    else if (id === 'off' || id === 'on') { this.mode = id; this._dialled = true; }
    else if (id === 'again') this._rerun();
    this.requestUiUpdate?.();
  }

  _openCutaway() {
    if (this._did.mol) return;
    this._did.mol = true;
    this._cutAge = 0;
    this._flask.reset();
    this._flask.phase = 'done';
    this._flask.melt = 0.35;
    this._flask.crystals = 1;
    this._flask.reading = LAB.ROOM;
    this._flask.p = 1;
    if (!this._cheered) {
      this._cheered = true;
      this.celebrate(LAY.cut.x + LAY.cut.w / 2, LAY.cut.y + 116, 30);
    }
    this.requestUiUpdate?.();
  }

  _rerun() {
    this._verdictAge = 0;
    this._flask.reset();
    this._flask.heatAndCool();
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------------

  update(d) {
    const ev = this._flask.step(d);
    if (ev) {
      for (const e of ev.split('+')) {
        if (e === 'hot') this._log.push(`melt held at ${LAB.HOT} \u00b0C`);
        if (e === 'crystals') this._log.push(`crystals start: ${LAB.MP} \u00b0C`);
        if (e === 'done') this._log.push('cooled to room temperature');
      }
      this.requestUiUpdate?.();
    }
    if (this._mp.step(d) === 'done') this.requestUiUpdate?.();
    if (this._cutAge >= 0) this._cutAge += d;
    if (this._shapeAge >= 0) this._shapeAge += d;
    if (this._mpAge >= 0) this._mpAge += d;
    if (this._verdictAge >= 0) this._verdictAge += d;
    const want = this.stage >= S_COOL ? 1 : 0;
    this._dishIn += Math.max(-1, Math.min(1, want - this._dishIn)) * Math.min(1, d * 3.4);
  }

  busy() {
    return this._flask.busy || this._mp.busy
      || (this._cutAge >= 0 && this._cutAge < 0.9)
      || (this._shapeAge >= 0 && this._shapeAge < 0.9)
      || (this._mpAge >= 0 && this._mpAge < RUN.mpDemo)
      || (this._verdictAge >= 0 && this._verdictAge < 1.2)
      || (this._dishIn > 0.01 && this._dishIn < 0.99);
  }

  // -- Pointer: a tap on the retort throws the vital force switch ------------------

  pointerUp(p) {
    if (this.stage !== S_AGAIN) return;
    if (Math.hypot(p.x - LAY.retort.x, p.y - LAY.retort.y) < LAY.retort.R + 14) {
      this.mode = this.mode === 'on' ? 'off' : 'on';
      this._dialled = true;
      this.requestUiUpdate?.();
    }
  }

  // -- Drawing -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    drawStand(ctx, c);
    this._apparatus(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._thermo(ctx, c, t);
    this._dish(ctx, c, t);
    this._record(ctx, c);
    this._cutaway(ctx, c, t);
    this._chips(ctx, c, t);
    if (this.stage === S_AGAIN) {
      drawKabir(ctx, c, 610, 518, 0.46, this._mood(), t);
    }
  }

  /** The retort, the lamp, and the state chip that names what it is doing. */
  _apparatus(ctx, c, t) {
    const f = this._flask;
    const aura = this.mode === 'on' && this.stage === S_AGAIN ? 0.55 + 0.45 * Math.sin(t * 4) : 0;
    // The melting-point sweep takes both clusters, so the retort's share of it
    // is the sweep's melt fraction too.
    const gone = this._mp.busy ? this._mp.melt : 0;
    const o = f.drawOptions(t);
    drawBurner(ctx, c, f.burner, t);
    drawRetort(ctx, c, { ...o, grow: o.grow * (1 - gone), aura });
  }

  _thermo(ctx, c, t) {
    const f = this._flask;
    const sweeping = this._mp.busy;
    const temp = sweeping ? this._mp.temp : f.temp;
    const mark = drawThermo(ctx, c, temp, t, { hot: !sweeping && f.temp > LAB.MP });
    // The 133 C line is the point of the whole bench, but it is a claim about
    // the two crystals together, so it waits for the melting-point check the
    // learner takes and pops when that sweep finishes.
    if (this.stage >= S_COOL && this._did.mpoint && !this._mp.busy) {
      const q = popAt(this._mpAge - RUN.mpDemo, 0.25);
      pill(ctx, c, `both: ${LAB.MP} \u00b0C`, LAY.thermo.x + 78, mark.markY - 24, {
        bg: c.accent, size: 14, ...(q || {}),
      });
    }
  }

  /** The dish of urea from urine, which slides in on the beat that asks for it. */
  _dish(ctx, c, t) {
    const u = this._dishIn;
    if (u <= 0.01) return;
    const f = this._flask;
    const gone = this._mp.melt;
    const d = LAY.dish;
    ctx.save();
    ctx.globalAlpha = Math.min(1, u * 1.6);
    drawDish(ctx, c, d.cx, d.baseY, d.rx, { grow: (1 - gone) * u, t });
    ctx.restore();
    pill(ctx, c, 'from urine', d.cx, 468, { bg: u > 0.98 ? c.s3 : c.labelMuted, size: 14 });
    if (this._flask.crystals > 0.02 && f.phase !== 'cool') {
      pill(ctx, c, 'from the mineral', LAY.retort.x, 468, { bg: c.s3, size: 14 });
    }
  }

  /** The three checks, one row each, filling in as the learner takes them. */
  _record(ctx, c) {
    const k = drawRecordCard(ctx, c, 'your checks');
    const x = k.x + 16, w = k.w - 32;
    CHECKS.forEach((row, i) => {
      const y = k.y + 52 + i * 26;
      const done = this._did[row.id];
      cardRow(ctx, c, x, y, w - 34, row.label, done ? row.value : '- - -', {
        col: done ? c.good : c.labelMuted,
      });
      if (done) drawTick(ctx, c, k.x + k.w - 16, y, 8, c.good);
    });
    rule(ctx, c, x, x + w, k.y + 140);
    const runs = this._log.length;
    cardRow(ctx, c, x, k.y + 158, w, 'run log', runs ? `${runs} step${runs === 1 ? '' : 's'}` : 'none yet', {
      col: runs ? c.label : c.labelMuted, size: 14,
    });
    if (this.stage === S_AGAIN && this._did.mol) {
      cardRow(ctx, c, x, k.y + 178, w, 'vital force', this._verdictAge >= 0 ? 'no effect' : 'not tried', {
        col: this._verdictAge >= 0 ? c.warning : c.labelMuted, size: 14,
      });
    }
  }

  /** The magnified window: the same molecule twice. */
  _cutaway(ctx, c, t) {
    if (this._cutAge < 0) return;
    const k = drawCutaway(ctx, c, { age: this._cutAge });
    pill(ctx, c, 'the cut-away', k.cx, k.top + 16, { bg: c.accent, size: 14 });
    const reveal = Math.max(0, Math.min(1, (this._cutAge - 0.25) / 0.5));
    if (reveal > 0.02) {
      ctx.save();
      ctx.globalAlpha = reveal;
      const kk = 0.44 * reveal;
      drawUrea(ctx, c, LAY.cut.x + 58, k.top + 100, kk, { t, faces: true, wobble: 0.5 });
      drawUrea(ctx, c, LAY.cut.x + 186, k.top + 100, kk, { t, faces: true, wobble: 0.5 });
      ctx.restore();
      pill(ctx, c, 'mineral', LAY.cut.x + 58, k.top + 152, { bg: c.s3, size: 14 });
      pill(ctx, c, 'urine', LAY.cut.x + 186, k.top + 152, { bg: c.s3, size: 14 });
      pill(ctx, c, '=', LAY.cut.x + 122, k.top + 100, { bg: c.labelMuted, size: 16 });
    }
    // The count the paragraph gives: one carbon, one oxygen, two nitrogens, four hydrogens.
    const q = popAt(this._cutAge, 0.9);
    let cx = k.left + 8;
    for (const [txt, col] of [['1 C', mix(c.waste, c.label, 0.6)], ['1 O', c.s6], ['2 N', c.s1], ['4 H', c.labelMuted]]) {
      cx += pill(ctx, c, txt, cx, k.bottom - 44, { bg: col, size: 14, align: 'left', ...(q || {}) }).w + 5;
    }
    pill(ctx, c, 'nobody saw one in 1828', k.cx, k.bottom - 12, { bg: c.labelMuted, size: 14, ...(q || {}) });
  }

  /** The one thing the learner should do next, and what the bench is doing now. */
  _chips(ctx, c, t) {
    const f = this._flask;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const st = this.stage;

    // What the flask is doing, top left, with the held temperature beside it.
    const state = f.phase === 'heat' ? 'melting' : f.phase === 'hot' ? 'hot'
      : f.phase === 'cool' ? (f.crystals > 0.02 ? 'growing' : 'cooling')
        : f.crystals > 0.02 ? 'crystals' : 'cold';
    const stCol = f.phase === 'heat' ? c.flame : f.phase === 'hot' ? c.s6
      : f.phase === 'cool' ? c.accent : f.crystals > 0.02 ? c.good : c.labelMuted;
    let px = 20;
    const chip = (text, o) => { px += pill(ctx, c, text, px, 34, { size: 14, align: 'left', ...o }).w + 8; };
    chip(state, { bg: stCol, size: 15 });
    if (st === S_HEAT) chip(`${f.reading} \u00b0C`, { bg: c.labelMuted, size: 15 });
    else if (st >= S_COOL && f.phase === 'done') {
      const q = popAt(this._cutAge >= 0 ? this._cutAge : 1e6, 0.9);
      if (q) chip(`crystals: ${LAB.MP} \u00b0C`, { bg: c.good, size: 15, ...q });
    }

    if (st === S_LENS) return;
    chip('W\u00f6hler, 1828', { bg: c.s5 });

    // The shape check: ring both clusters and join them, on the beat that takes it.
    if (this._shapeAge >= 0 && st === S_COOL) {
      const q = popAt(this._shapeAge, 0.1);
      const a = 0.55 + 0.45 * Math.sin(t * 3);
      if (q) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(LAY.retort.x, LAY.retort.y + LAY.retort.R * 0.62, LAY.retort.R * 0.66, 0, Math.PI * 2);
        ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(LAY.dish.cx, LAY.dish.baseY - 23, LAY.dish.rx * 0.82, 26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    // The melting-point check: both crystals go as the column passes 133 C.
    if (this._mpAge >= 0 && this._mp.busy) {
      const q = popAt(this._mpAge, 0);
      pill(ctx, c, `melting point: ${LAB.MP} \u00b0C`, LAY.thermo.x + 48, LAY.thermo.top - 42, {
        bg: c.warning, size: 15, ...(q || {}),
      });
    }

    if (st === S_HEAT && f.canHeat) pill(ctx, c, 'light the lamp', 196, 502, { bg: c.accent, size: 15, scale: pulse });
    if (st === S_HEAT && f.canCool) pill(ctx, c, 'now cool it', 196, 502, { bg: c.accent, size: 15, scale: pulse });
    if (st === S_COOL) {
      if (!this._did.mol) {
        const next = !this._did.shape ? 'compare shape' : !this._did.mpoint ? 'compare melting point'
          : 'open the cut-away';
        pill(ctx, c, next, 300, 100, { bg: c.accent, size: 15, scale: pulse });
      } else {
        const q = popAt(this._cutAge, 1.3);
        leader(ctx, LAY.dish.cx, 316, LAY.dish.cx, 372, c.good, 0.85);
        pill(ctx, c, 'all three: the same', LAY.dish.cx, 300, { bg: c.good, size: 15, ...(q || {}) });
      }
    }
    if (st === S_AGAIN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the vital force dial', 196, 502, { bg: c.accent, size: 15, scale: pulse });
      } else if (this._flask.busy) {
        pill(ctx, c, this.mode === 'on' ? 'running with vital force' : 'running plain', 196, 502, {
          bg: this.mode === 'on' ? c.warning : c.labelMuted, size: 15,
        });
      } else if (this._verdictAge < 0) {
        pill(ctx, c, 'heat it again', 196, 502, { bg: c.accent, size: 15, scale: pulse });
      }
      if (this._verdictAge >= 0) {
        const q = popAt(this._verdictAge, 0.5);
        pill(ctx, c, 'vital force: no effect', 196, 300, { bg: c.warning, size: 15, ...(q || {}) });
        drawCross(ctx, c, 314, 300, 11, c.warning);
      }
    }
  }

  _mood() {
    if (this.mode !== 'on' || !this._dialled) return 'think';
    return this._verdictAge >= 0 || this._flask.busy ? 'oops' : 'proud';
  }
}

/** A hairline rule inside the record card, drawn as a stroke so the cards under it stay legible. */
function rule(ctx, c, x0, x1, y) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
}
