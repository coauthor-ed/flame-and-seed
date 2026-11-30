/**
 * KinkPackerScene - blk-l04-03-03-s03 (observe). The cut-away fat box on
 * Ajji's bench. Set the kinks dial, cool the box, and watch thirty fat
 * molecules either line their tails up side by side or refuse to. Read the
 * melting point off the thermometer, then find, at room temperature, the
 * number of kinks at which the box stops being a solid.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - the fats are drawn a hundred million times life size, kinks are
 *               the real 30 degree bend, and the pulls are only drawn where
 *               two tails really touch.
 *   1 Zero   - kinks 0: a straight-tail fat. Cool the box from 90 to 25 C and
 *               the tails slide into a ladder; the packing count climbs and the
 *               fat locks solid. It melts at 72 C.
 *   2 One    - kinks 1: one bent tail per fat. The same cool run, and the bent
 *               tail holds its neighbours off. Melts at 40 C, still solid.
 *   3 Three  - kinks 3: triolein, every tail bent. The box never locks at all.
 *               Melts at -17 C, a long way below room.
 *   4 Find   - kinks 0 to 3 free, cooled once each, and the log remembers. The
 *               learner's beat: which kinks is the box liquid at room
 *               temperature? (Two. The first one that has poured.)
 *
 * Canvas: thirty tails packing and refusing to pack is continuous motion, and
 * the thermometer is a real apparatus. Labels are chips only. The model, the
 * fat and the props live in L04-03-03/KinkKit.js.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, mix, alpha, darken, lighten, font, ellipse, drawCard, leader,
} from '../shared/StoryKit.js';
import {
  Packer, setKinks, drawBench, drawTray, drawCutMarks, drawBlock, drawThermo, drawRoomTick,
  drawFat, drawFatSurface, drawGheeTin, drawOilBottle, MELT_CARD, PACK_CARD, LOG_CARD, THERMO,
  TRAY, SHELL, ZOOM, PHASE_Y, SHOWN_OF, N_FATS, ROOM_C, HOT_C, COOL_S, DEG, MIDDOT, MP,
} from './KinkKit.js';
import { drawReadout } from '../shared/CrowdKit.js';

const S_LENS = 0, S_ZERO = 1, S_ONE = 2, S_THREE = 3, S_FIND = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ZERO, dwellMs: null }],
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
];
/** What each beat sets the kinks dial to before the learner takes over. */
const BEAT_KINKS = { [S_ZERO]: 0, [S_ONE]: 1, [S_THREE]: 3 };
const SHOW_HOLD = 0.5;      // seconds a held readout may sit before it may change
const W_MID = 182;          // the middle of the tray, where the resolve confetti goes

export class KinkPackerScene extends StoryScene {
  static CONTINUOUS = true;   // a crowd of thirty fat molecules: the jostle IS the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A cut-away box holding thirty fat molecules, each a small head with three tails. With no kinks the tails line up ' +
    'side by side like pencils in a box, faint dispersion pulls appear between the tails that touch, and the box locks ' +
    'solid; the fat melts at 72 degrees. With one kink per fat a bent tail holds its neighbours apart, fewer tails ' +
    'touch, and the melting point falls to 40 degrees, so it is still solid at room temperature. With three kinks every ' +
    'tail is bent and the box never locks at all: it melts at minus 17 degrees. Cooled at room temperature, a box with ' +
    'two kinks per fat is the first one that has poured.';

  static CONTROLS = [
    { type: 'slider', id: 'kinks', label: 'Kinks per fat:', min: 0, max: 3, step: 1, value: 0, suffix: '' },
    { type: 'button', id: 'cool', label: 'Cool the box to 25' },
    { type: 'button', id: 'cut', label: 'Cut away' },
  ];

  constructor(container, config) {
    super(container, config);
    this._box = new Packer({ seed: 7 });
    this.mode = 'cut';
    this._cooling = false;
    this._t = 0;
    this._read = { pack: 0, pulls: 0, temp: HOT_C, lock: 0 };
    this._readT = 0;
    this._seen = new Map();      // kinks -> 'solid' | 'liquid', the log
    this._foundAt = -1;
    this._logPulse = -9;
  }

  // -- the Lens -------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y + 2, 5, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          g.lineCap = 'round';
          g.lineWidth = 3;
          for (const dx of [-4, 4]) {
            g.beginPath();
            g.moveTo(x + dx, y - 2);
            g.lineTo(x + dx + 1, y - 15);
            g.strokeStyle = c.s2;
            g.stroke();
          }
        }, text: 'fats: 100 million times life size', sub: 'each is a head and three tails' },
      { icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 12, y + 8);
          g.lineTo(x + 2, y + 8);
          g.lineTo(x + 9, y - 6);
          g.strokeStyle = c.s8;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.stroke();
          g.beginPath();
          g.moveTo(x + 5, y - 4);
          g.arc(x, y + 8, 12, -0.9, 0.35);
          g.strokeStyle = c.s8;
          g.lineWidth = 2;
          g.stroke();
        }, text: 'kinks: the real 30' + DEG + ' bend', sub: 'a double bond cannot turn' },
      { icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 11, y + 8);
          g.lineTo(x - 11, y - 8);
          g.moveTo(x + 11, y + 8);
          g.lineTo(x + 11, y - 8);
          g.strokeStyle = c.s2;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.setLineDash([3, 4]);
          g.beginPath();
          g.moveTo(x - 8, y - 2);
          g.lineTo(x + 8, y - 2);
          g.strokeStyle = c.accent;
          g.lineWidth = 2;
          g.stroke();
          g.setLineDash([]);
        }, text: 'pulls only where tails touch', sub: 'counted off the drawing' },
    ];
  }

  // -- beats ---------------------------------------------------------------------

  enter(stage) {
    this._cooling = false;
    this._t = 0;
    this._foundAt = -1;
    this._logPulse = -9;
    if (stage === S_LENS) return;
    setKinks(this._box, BEAT_KINKS[stage] ?? 0);
    this._box.tempC = HOT_C;         // every beat opens hot, so the cool run is the beat
    this._box.relax(4);
    this._seen.clear();
    this._sync(true);
  }

  // -- controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    return false;
  }

  isControlDisabled() {
    return this._cooling;
  }

  getControlValue(id) {
    return id === 'kinks' ? this._box.kinks : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'kinks') {
      setKinks(this._box, value);
      this._box.tempC = HOT_C;
      this._cooling = false;
      this._t = 0;
      this._box.relax(4);
    } else if (id === 'cool') {
      this._cooling = true;
      this._t = 0;
    } else if (id === 'cut') {
      this.mode = this.mode === 'cut' ? '' : 'cut';
    }
    this._sync(true);
    this.requestUiUpdate?.();
  }

  /** Tap a molecule to name the one thing the slide asks about: its kinks. */
  pointerUp(p) {
    if (this.stage === S_LENS || this._cooling) return;
    let best = null;
    for (const f of this._box.fats) {
      const d = Math.hypot(f.x - p.x, f.y - p.y);
      if (d < 26 && (!best || d < best.d)) best = { d, f };
    }
    if (!best) return;
    this._picked = best.f.i;
    this._pickedAt = 0;
    this._sync(true);
  }

  // -- the run -------------------------------------------------------------------

  update(d) {
    if (this._pickedAt >= 0) this._pickedAt += d;
    if (this._cooling) {
      this._t += d;
      const u = Math.min(1, this._t / COOL_S);
      this._box.tempC = HOT_C + (ROOM_C - HOT_C) * u;
      this._box.step(d);
      if (u >= 1) {
        this._cooling = false;
        this._box.tempC = ROOM_C;
        this._box.relax(6);
        this._logPulse = 0;
        this._record();
        this.requestUiUpdate?.();
      }
    } else {
      this._box.step(d);
    }
    // the resolve: the fat has found the number at which it stops being solid
    if (this._foundAt < 0 && this.stage === S_FIND) {
      const n = this._box.kinks;
      if (this._seen.get(n) === 'liquid' && n === 2) {
        this._foundAt = 0;
        this.celebrate(W_MID, 250, 30);
      }
    }
    if (this._foundAt >= 0) this._foundAt += d;
    if (this._logPulse >= 0) this._logPulse += d;
    this._readT += d;
    this._sync(false);
  }

  /** Note what the box did at room temperature, once per kinks setting. */
  _record() {
    const k = this._box.kinks;
    if (this._seen.get(k)) return;
    this._seen.set(k, this._box.lock > 0.5 ? 'solid' : 'liquid');
  }

  busy() {
    return this._cooling;
  }

  /** Readouts hold their value: a number that crawls every frame is unreadable. */
  _sync(force) {
    const L = this._box.lock;
    const pack = this._box.packing();
    const pulls = this._box.contacts.length;
    const temp = Math.round(this._box.tempC);
    if (!force && this._readT < SHOW_HOLD) return;
    if (pack === this._read.pack && pulls === this._read.pulls && temp === this._read.temp
        && Math.abs(L - this._read.lock) < 0.04) return;
    this._read = { pack, pulls, temp, lock: L };
    this._readT = 0;
  }

  // -- the picture ---------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, 500);
    const b = this._box;
    const lock = this._read.lock;
    const open = this.mode === 'cut';

    // -- the box, whole or cut away
    drawTray(ctx, c, {});
    if (open) {
      drawCutMarks(ctx, c, c.s4);
      drawFatSurface(ctx, c, t, lock);
      for (const f of b.fats) {
        drawFat(ctx, c, f, { col: c.s2, face: f.i === this._picked, mood: lock > 0.5 ? 'calm' : 'strain' });
      }
      // the pulls, drawn only between tails that are really touching
      ctx.save();
      ctx.setLineDash([3, 4]);
      for (const k of b.contacts) {
        ctx.strokeStyle = alpha(c.accent, 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(k.ax, k.ay);
        ctx.lineTo(k.bx, k.by);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    } else {
      drawBlock(ctx, c, { x: TRAY.x0 + 8, y: TRAY.y0 + 6, w: TRAY.x1 - TRAY.x0 - 16, h: TRAY.y1 - TRAY.y0 - 14, lock, col: c.s2, t });
    }
    if (open) {
      pill(ctx, c, 'cut away', 26, 52, { bg: c.s4, size: 14, align: 'left' });
      pill(ctx, c, N_FATS + ' of ' + SHOWN_OF + ' fats shown', 340, 52, { bg: c.labelMuted, size: 13, align: 'right' });
    } else {
      pill(ctx, c, 'whole box: what you see', 26, 52, { bg: c.labelMuted, size: 14, align: 'left' });
    }

    if (this.stage === S_LENS) return;

    // -- the magnified slice: the same box, twice life size
    this._zoom(ctx, c, t);

    // -- the thermometer and the two reading cards
    const yAt = drawThermo(ctx, c, THERMO.x, THERMO.y0, THERMO.y1, this._read.temp, b.melting());
    drawRoomTick(ctx, c, yAt);
    pill(ctx, c, this._read.temp + ' ' + DEG + 'C', THERMO.x, 58,
      { bg: this._cooling ? c.warning : c.accent, size: 15 });
    this._meltCard(ctx, c, b);
    this._packCard(ctx, c);

    // -- the log: the learner's own record, one row per kinks setting
    this._log(ctx, c);

    // -- the one chip that changes: what to do, or what just happened
    this._beatChip(ctx, c, t);
  }

  /** The magnified slice, drawn from the same molecules at twice the size. */
  _zoom(ctx, c, t) {
    const Z = ZOOM;
    const b = this._box;
    const lock = this._read.lock;
    drawCard(ctx, c, Z.x, Z.y, Z.w, Z.h);
    ctx.save();
    rr(ctx, Z.x + 7, Z.y + 7, Z.w - 14, Z.h - 44, 8);
    ctx.clip();
    ctx.translate(Z.x + 7, Z.y + 7);
    ctx.scale(Z.k, Z.k);
    ctx.translate(-Z.fx, -Z.fy);
    for (const f of b.fats) drawFat(ctx, c, f, { col: c.s2, face: f.i === this._picked, mood: lock > 0.5 ? 'calm' : 'strain' });
    ctx.setLineDash([3, 4]);
    for (const k of b.contacts) {
      ctx.strokeStyle = alpha(c.accent, 0.6);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(k.ax, k.ay);
      ctx.lineTo(k.bx, k.by);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    let x = Z.x + 8;
    x += pill(ctx, c, 'twice life size', x, Z.y + Z.h - 17, { bg: c.labelMuted, size: 13, align: 'left' }).w + 6;
    pill(ctx, c, 'pulls: ' + this._read.pulls, Z.x + Z.w - 8, Z.y + Z.h - 17,
      { bg: this._read.pulls > 14 ? c.good : c.warning, size: 13, align: 'right' });
  }

  /** The melting point of the fat in the box, big, and where it sits. */
  _meltCard(ctx, c, b) {
    const M = MELT_CARD;
    const mp = b.melting();
    drawCard(ctx, c, M.x, M.y, M.w, M.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('melts at', M.x + 14, M.y + 22);
    ctx.fillStyle = c.warning;
    ctx.font = font(c, 800, 34, true);
    ctx.fillText(Math.round(mp) + ' ' + DEG + 'C', M.x + 14, M.y + 60);
  }

  /** The packing count, with a bar, and what it is telling you. */
  _packCard(ctx, c) {
    const P = PACK_CARD;
    drawCard(ctx, c, P.x, P.y, P.w, P.h);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('tails touching', P.x + 14, P.y + 20);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 30, true);
    ctx.fillText(this._read.pack + '%', P.x + 14, P.y + 50);
    const bw = P.w - 28;
    rr(ctx, P.x + 14, P.y + 72, bw, 15, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    const k = this._read.pack / 100;
    if (k > 0.01) {
      rr(ctx, P.x + 14, P.y + 72, Math.max(12, bw * k), 15, 8);
      ctx.fillStyle = this._read.pack > 60 ? c.good : c.warning;
      ctx.fill();
    }
    const packed = this._read.pack > 60;
    ctx.fillStyle = packed ? c.good : c.warning;
    ctx.font = font(c, 800, 15);
    ctx.fillText(packed ? 'packed close' : 'held apart', P.x + 14, P.y + 100);
  }

  /** The learner's record: one row per kinks setting they have cooled and read. */
  _log(ctx, c) {
    const L = LOG_CARD;
    const rows = [];
    for (const k of [0, 1, 2, 3]) {
      const seen = this._seen.get(k);
      if (seen === undefined) continue;
      rows.push({
        label: k + ' kink' + (k === 1 ? '' : 's'),
        text: seen === null ? 'not cooled yet' : seen + ' ' + MIDDOT + ' ' + MP[k] + ' ' + DEG + 'C',
        col: seen === 'solid' ? c.good : seen === 'liquid' ? c.water : c.labelMuted,
      });
    }
    drawReadout(ctx, c, L.x, L.y, L.w, rows, 'at room, ' + ROOM_C + ' ' + DEG + 'C');
    if (!rows.length) {
      pill(ctx, c, 'cool the box, then read', L.x + L.w / 2, L.y + L.h - 18, { bg: c.labelMuted, size: 14 });
    }
    const p = this._logPulse >= 0 ? popAt(this._logPulse, 0) : null;
    if (p) pill(ctx, c, 'logged', L.x + L.w - 46, L.y + 16, { bg: c.good, size: 13, ...p });
    if (this._foundAt >= 0) {
      const q = popAt(this._foundAt, 0.15);
      if (q) pill(ctx, c, '2 kinks: the first that pours', L.x + L.w / 2, L.y + L.h - 18, { bg: c.good, size: 14, ...q });
    }
  }

  /** The one chip that changes per beat: what is happening, or what to do. */
  _beatChip(ctx, c, t) {
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    const stage = this.stage;
    if (this._cooling) {
      pill(ctx, c, 'cooling to ' + ROOM_C + ' ' + DEG + 'C', 182, PHASE_Y, { bg: c.warning, size: 15 });
      return;
    }
    if (stage === S_ZERO || stage === S_ONE || stage === S_THREE) {
      const done = this._seen.get(this._box.kinks);
      if (done) {
        pill(ctx, c, done === 'solid' ? 'the box has set' : 'the box has poured', 182, PHASE_Y,
          { bg: done === 'solid' ? c.good : c.water, size: 15 });
      } else {
        pill(ctx, c, 'cool the box to ' + ROOM_C + ' ' + DEG + 'C', 182, PHASE_Y, pulse);
      }
      return;
    }
    if (stage === S_FIND) {
      const seen = [...this._seen.entries()].filter(([, v]) => v);
      if (this._foundAt >= 0) {
        pill(ctx, c, 'found it: 2 kinks', 182, PHASE_Y, { bg: c.good, size: 15 });
      } else if (seen.length >= 3) {
        pill(ctx, c, 'one setting left to try', 182, PHASE_Y, pulse);
      } else {
        pill(ctx, c, 'set the kinks, then cool', 182, PHASE_Y, pulse);
      }
    }
  }
}
