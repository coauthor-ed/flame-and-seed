/**
 * OxideSorterScene (preset: all-acid) - blk-l03-07-04-s05 (what-if). Kabir's
 * world, in which there are no basic oxides at all: the carbon dioxide of every
 * fire and every breath has nothing to cancel it, and the soil sours, the sea
 * drifts to pH 5, the shells go, chuna is no longer a base, and Ajji's paan
 * turns sour.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the diya on the bank, the shells beside it, Ajji's meter standing
 *             in the sea at pH 8. The question is on a chip and the dial is
 *             hidden, so the prediction has to be made first.
 *   1 run   - the OFF/ON dial. OFF is our world: the metal oxides in rock and
 *             soil catch the carbon dioxide. ON takes them away and the run
 *             plays - pH 8.0 down to 5.0, the soil sours, the shell dissolves,
 *             the chuna loses its base, the paan goes sour.
 *   2 nails - the record stays up, the meter stays at pH 5, and the dial is
 *             still live so the learner can go back and check.
 *
 * Canvas: the meter falling, the carbon dioxide drifting up, the shell eating
 * away and the sea changing colour are all motion. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  mix, darken, lighten, alpha, font, rr, ellipse, pill, popAt, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawPhMeter, drawChuna, drawSoilPot, drawDiya, drawShell, drawPaan } from './OxideKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const BANK = 292;              // the bank the props stand on
const SEA = 302;               // the top of the sea
const RUN_S = 7.0;
const P0 = 8.0, P1 = 5.0;
/** The reading the meter holds at each step of the run (a number that moves). */
const STEPS = [8.0, 7.2, 6.3, 5.7, 5.0];

/** The metal-oxide bases of rock and soil: what cancels the carbon dioxide. */
const BASES = ['CaO', 'MgO', 'Na2O'];

export class OxideSorterSceneAllAcid extends StoryScene {
  static CONTINUOUS = false;    // comes to rest: see busy() - only the run moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s world, with no basic oxides in it. With the dial off, the metal oxides in rock and soil cancel the ' +
    'carbon dioxide of every fire and breath: the sea holds near pH 8, the shells are whole, the chuna is a base ' +
    'and Ajji\'s paan is not sour. With the dial on there is nothing left to cancel it: the soil sours and stays ' +
    'sour, the sea falls from pH 8 to pH 5, the shells dissolve, the chuna is no longer a base and the paan turns ' +
    'sour.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Every oxide is acidic: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Every oxide is acidic: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Let it run' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._t = -1;        // seconds into the run; -1 when the world is at rest
    this._shown = 1;     // which reading the meter is holding: an index into STEPS
    this._done = -1;     // seconds since the run landed, or -1 if it never has
    this._cheer = 0;
  }

  enter(stage) {
    this.mode = stage === S_NAILS ? 'on' : 'off';
    this._dialled = stage === S_NAILS;
    this._t = -1;
    this._shown = stage === S_NAILS ? STEPS.length - 1 : 0;
    this._done = stage === S_NAILS ? 0 : -1;
    this._cheer = 0;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._t >= 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._atRest();
    } else if (id === 'run') this._pour();
    this.requestUiUpdate?.();
  }

  _atRest() {
    this._t = -1;
    this._shown = 0;
    this._done = -1;
    this._cheer = 0;
  }

  _pour() {
    if (this._t >= 0) return;
    this._t = 0;
    this._shown = 0;
    this._done = -1;
    this._cheer = 0;
    this._dialled = true;
  }

  /** 0 in our world, 1 in the all-acid world; smooth while the run plays. */
  get _on() { return this._t >= 0 ? Math.min(1, this._t / RUN_S) : (this.mode === 'on' ? 1 : 0); }

  busy() { return this._t >= 0; }

  update(d) {
    if (this._done >= 0 && this._done < 1.2) this._done += d;
    if (this._t < 0) return;
    this._t += d;
    const k = Math.min(1, this._t / RUN_S);
    this._shown = Math.max(0, Math.min(STEPS.length - 1, Math.floor(k * STEPS.length)));
    if (this._t >= RUN_S) {
      this._t = -1;
      this._shown = STEPS.length - 1;
      this._done = 0;
      if (this.mode === 'on' && this._cheer === 0) {
        this._cheer = 1;
        this.celebrate(570, 250, 30);
      }
      this.requestUiUpdate?.();
    }
  }

  pointerUp(p) {
    if (this._t >= 0) return;
    if (p.x > 200 && p.x < 330 && p.y > 180 && p.y < BANK + 6) this._pour();
  }

  // -- Drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const on = this._on;
    drawSea(ctx, c, P0 + (P1 - P0) * on, t, SEA);
    // CastKit draws Kabir's head only, so he peeks over the bank: drawn before
    // the shelf, which hides his chin.
    if (this.stage === S_SETUP) drawKabir(ctx, c, 630, 300, 0.55, 'think', t);
    drawShelf(ctx, c, 8, 672, BANK);
    const done = this._done >= 0;
    const turned = done && this.mode === 'on';
    // The bank, left to right: the bases that cancel, the pot and its chuna,
    // the diya, the shells, and Ajji's paan.
    this._drawBases(ctx, c, t, on);
    drawSoilPot(ctx, c, 262, BANK - 4, { acid: on, s: 0.9 });
    drawChuna(ctx, c, 262, BANK - 62, 64, t, { sour: turned && on > 0.5 });
    drawDiya(ctx, c, 350, BANK - 4, t, { s: 0.85 });
    drawShell(ctx, c, 415, BANK - 6, t, { eaten: turned ? on : 0, s: 0.8 });
    drawPaan(ctx, c, 495, BANK - 18, { sour: turned ? on : 0 });
    this._drawCo2(ctx, c, t, on);
    this._drawMeter(ctx, c, t, on);
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'soil and sea: what happens?', 208, 58, { bg: c.warning, size: 15, ...q });
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial, then let it run', 208, 58, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    this._drawRecord(ctx, c, t, done);
  }

  /** The rock and soil's bases, and the empty dashed square without them. */
  _drawBases(ctx, c, t, on) {
    const by = BANK - 20;
    if (on < 0.5) {
      let x = 20;
      for (const b of BASES) x += pill(ctx, c, b, x, by, { bg: c.s7, size: 14, align: 'left' }).w + 8;
    } else {
      BASES.forEach((b, i) => {
        const bx = 22 + i * 40;
        ctx.save();
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        rr(ctx, bx, by - 13, 32, 26, 7);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(bx + 10, by - 4); ctx.lineTo(bx + 22, by + 8);
        ctx.moveTo(bx + 22, by - 4); ctx.lineTo(bx + 10, by + 8);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      });
    }
    pill(ctx, c, on < 0.5 ? 'the rock cancels it' : 'nothing to cancel it', 112, by - 32,
      { bg: on < 0.5 ? c.s7 : c.bad, size: 14 });
    if (on >= 0.5) pill(ctx, c, 'no basic oxides', 112, by - 64, { bg: c.bad, size: 15 });
  }

  /** The carbon dioxide from the diya and from Ajji's breath. */
  _drawCo2(ctx, c, t, on) {
    for (let i = 0; i < 10; i++) {
      const u = (t * 0.26 + i * 0.11) % 1;
      const x = 350 + Math.sin(i * 1.7 + u * 4) * (12 + u * 30);
      const y = BANK - 48 - u * 158;
      const r = 5.5 - u * 1.8;
      ctx.beginPath();
      ctx.arc(x, y + 2, r, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s6, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = c.s6;
      ctx.fill();
    }
    pill(ctx, c, 'carbon dioxide', 178, 108, { bg: c.s6, size: 14 });
  }

  /** Ajji's meter, standing in the sea, with a scale under it. */
  _drawMeter(ctx, c, t, on) {
    const ph = STEPS[this._shown];
    const col = ph > 7.5 ? c.good : ph > 6.5 ? c.warning : c.s6;
    pill(ctx, c, on > 0.5 ? "Kabir's world" : 'our world', 570, 52, { bg: on > 0.5 ? c.flame : c.good, size: 15 });
    const bx = 494, bw = 152, by = 92;
    rr(ctx, bx, by + 3, bw, 13, 6);
    ctx.fillStyle = darken(c.raised, 0.3);
    ctx.fill();
    rr(ctx, bx, by, bw, 13, 6);
    ctx.fillStyle = mix(c.raised, c.bgSurface, 0.3);
    ctx.fill();
    const f = Math.max(0.02, Math.min(1, (ph - 3) / 7));
    rr(ctx, bx + 2, by + 2, (bw - 4) * f, 9, 4);
    ctx.fillStyle = mix(c.bgSurface, col, 0.8);
    ctx.fill();
    pill(ctx, c, 'acid', bx, by + 32, { bg: c.s6, size: 13, align: 'left' });
    pill(ctx, c, 'base', bx + bw, by + 32, { bg: c.s7, size: 13, align: 'right' });
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + (bw * 4) / 7, by - 8);
    ctx.lineTo(bx + (bw * 4) / 7, by);
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 13);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('7', bx + (bw * 4) / 7, by - 16);
    drawPhMeter(ctx, c, 570, 196, ph.toFixed(1), { col, w: 150 });
  }

  /** The run's record, chained along the bottom so no two chips can collide. */
  _drawRecord(ctx, c, t, done) {
    if (!done) {
      pill(ctx, c, 'tap the pot to let it run', 20, 490, { bg: c.labelMuted, size: 14, align: 'left' });
      return;
    }
    const on = this.mode === 'on';
    const rows = on
      ? [['soil: sours', c.s6], ['sea: pH 5', c.s6], ['shells: gone', c.s6],
        ['chuna: no base', c.s6], ['paan: sour', c.s6]]
      : [['soil: sweet', c.good], ['sea: pH 8', c.good], ['shells: whole', c.good],
        ['chuna: a base', c.good], ['paan: not sour', c.good]];
    let x = 20;
    rows.forEach((r, i) => {
      const q = popAt(this._done, 0.15 * i);
      if (!q) return;
      x += pill(ctx, c, r[0], x, 490, { bg: r[1], size: 14, align: 'left', ...q }).w + 8;
    });
    if (this.stage === S_NAILS) {
      // The drift stands for a very long time; say so rather than let 7 s read as 7 s.
      const q = popAt(this._done, 0.8);
      if (q) pill(ctx, c, 'a very long time, in one run', 340, 414, { bg: c.labelMuted, size: 14, ...q });
      const q2 = popAt(this._done, 1.1);
      if (q2) pill(ctx, c, 'our sea: pH 8, for a very long time', 340, 452, { bg: c.good, size: 15, ...q2 });
    }
  }
}

/** The sea, coloured by its pH, with a little swell. */
function drawSea(ctx, c, ph, t, top) {
  const col = mix(c.bgSurface, ph > 7.5 ? c.water : ph > 6.5 ? c.warning : c.s6, 0.55);
  const wave = (o) => {
    ctx.beginPath();
    ctx.moveTo(0, top + o);
    for (let i = 0; i <= 10; i++) ctx.lineTo((i / 10) * 680, top + o + Math.sin(t * 1.1 + i * 0.8) * 4);
    ctx.lineTo(680, 520);
    ctx.lineTo(0, 520);
    ctx.closePath();
  };
  wave(5);
  ctx.fillStyle = darken(col, 0.28);
  ctx.fill();
  wave(0);
  ctx.fillStyle = col;
  ctx.fill();
  for (let i = 0; i < 11; i++) {
    const x = 40 + i * 62 + Math.sin(t * 0.7 + i * 1.3) * 12;
    const y = 342 + ((i * 47) % 150);
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.glass, 0.45);
    ctx.fill();
  }
  for (let i = 0; i < 5; i++) {
    const x = 74 + i * 138;
    const y = 402 + ((i * 29) % 70);
    ellipse(ctx, x, y, 16, 4);
    ctx.fillStyle = alpha(lighten(col, 0.3), 0.5);
    ctx.fill();
  }
}
