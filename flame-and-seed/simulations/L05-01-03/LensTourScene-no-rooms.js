/**
 * LensTourScene-no-rooms - blk-l05-01-03-s05 (what-if). Kabir takes the inner
 * walls off. Predict what the loose cutters do, then turn the dial and watch the
 * cell come apart in the order the slide says it does: the acid bag's contents
 * spread through the water, the pH of that water moves only a little, from 7.2
 * to 6, the cutters start on whatever they fit once nothing is left in the way,
 * the workshop floor's chains are cut before they fold, the power plant's ATP
 * runs out, and a minute later there is soup.
 *
 * Beats (splitSteps() counts 3):
 *   0 setup  - the cell with all its rooms, the acid bag named, and the two
 *              predictions to choose between. Every control is hidden, because
 *              the prediction has to be made before the dial is offered.
 *   1 run    - the dial. OFF is the control world: rooms up, pH 7.2, ATP
 *              recharging. ON plays the seven-and-a-half second collapse, and
 *              the minute it stands for runs on a chip beside it.
 *   2 nails  - the soup stays on screen, the dial stays live, and three lines
 *              name what separate rooms are for.
 *
 * Canvas: the membranes dissolving, the cutters spreading, molecules coming
 * apart and the ATP running down are continuous motion, and the water never
 * stops drifting. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  ROOM, drawCell, drawCutter, drawMolecule, Drift, Soup,
  SOUP_RUN_S,
  rule, cardText, chipW,
} from './CellKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const LAY = {
  stripY: 40,
  read: { x: 416, y: 76, w: 248, h: 200 },
  say: { x: 416, y: 288, w: 248, h: 132 },
  meter: { x: 416, y: 432, w: 248, h: 64 },
  predA: { x: 211, y: 424, w: 0 },
  predB: { x: 211, y: 462, w: 0 },
};

/** How many cutters spill out, and how many molecules are loose to be cut. */
const LOOSE = 7;
const PREY = 12;

export class LensTourSceneNoRooms extends StoryScene {
  static CONTINUOUS = true;    // the water never stops drifting, and on the run beat the collapse never stops
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives no Lens card for this slide
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A plant cell with a dial that takes the inner walls off. Predict first, then turn the dial: the acid bag\u2019s ' +
    'contents spill into the open room, the pH of the water moves only a little, from 7.2 to 6, and with nothing ' +
    'left in the way the cutters start on everything they fit, the workshop floor\u2019s protein chains are cut ' +
    'before they fold, the power plant\u2019s ATP runs out, and in one minute the cell is soup. With the dial off, ' +
    'the rooms stay up and the cell carries on.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'No inner walls: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'No inner walls: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._drift = new Drift({ seed: 4242, n: 16 });
    this._soup = new Soup();
    this._reset(true);
  }

  _reset(play) {
    const bag = ROOM.acid;
    this._mode = 'off';
    this._pick = null;
    this._verdictAge = -1;
    this._cheered = false;
    this._soup.reset();
    this._cutters = [];
    for (let i = 0; i < LOOSE; i++) {
      const a = (i / LOOSE) * Math.PI * 2;
      const hx = bag.at.x + Math.cos(a) * 17, hy = bag.at.y + Math.sin(a) * 15;
      this._cutters.push({
        hx, hy, x: hx, y: hy,
        tx: 140 + ((i * 61) % 210), ty: 130 + ((i * 89) % 320),
        r: 9, ph: i * 0.9,
      });
    }
    this._prey = [];
    for (let i = 0; i < PREY; i++) {
      this._prey.push({
        x: 66 + ((i * 97) % 280), y: 122 + ((i * 137) % 330),
        vx: 7 + (i % 3) * 4, vy: (i % 2 ? 1 : -1) * 6,
        r: i % 2 ? 6 : 8, fits: i % 2 === 0, col: i % 2 ? 's2' : 's4', ph: i, life: 0, gone: false,
      });
    }
    this._frags = [];
    if (play) this._soup.play();
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._drift.reset();
    // The closing beat is read on its own if the lesson is resumed there, so it
    // plays the run itself: the paragraph beside it is about the soup.
    this._reset(stage === S_NAILS);
    if (stage === S_NAILS) {
      // Land on the soup, not on the spill. The jump has to go through step(0),
      // not just set t: the read card reads the model's own phase and its own
      // pH and ATP, and writing t on its own would leave all three at the values
      // for t = 0 until the first real step, which is one frame of the card
      // reading "7.2" and "spilling out" over a cell already drawn as soup.
      this._soup.t = 4.4;
      this._soup.step(0);
    }
    this.mode = stage === S_NAILS ? 'on' : 'off';
    this._dialled = stage === S_NAILS;
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._reset(id === 'on');
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    const c0 = this.colors;
    if (this.stage !== S_SETUP || this._pick != null) return;
    const hit = (q, text) => Math.abs(p.x - q.x) < chipW(c0, text, 15) / 2 && Math.abs(p.y - q.y) < 20;
    if (hit(LAY.predA, 'it keeps working')) this._pick = 'works';
    else if (hit(LAY.predB, 'it turns to soup')) this._pick = 'soup';
    else return;
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    this._drift.step(d);
    const s = this._soup;
    if (!s.on) { this._idleCutters(d); return; }
    s.step(d);
    if (this._verdictAge >= 0) this._verdictAge = Math.min(3, this._verdictAge + d);
    if (s.t >= 0.4) this._spread(d, s);
    if (s.t >= 3.0) this._hunt(d);
    for (const f of this._frags) {
      f.life += d;
      f.x += f.vx * d;
      f.y += f.vy * d;
      f.vy += 26 * d;
    }
    this._frags = this._frags.filter((f) => f.life < f.max);
    for (const m of this._prey) { m.ph += d; m.life += d; }
    if (this._verdictAge < 0 && s.t >= SOUP_RUN_S) {
      this._verdictAge = 0;
      if (this._pick === 'soup' && !this._cheered) {
        this._cheered = true;
        this.celebrate(211, 300, 28);
      }
    }
  }

  busy() { return this._soup.on && this._soup.t < SOUP_RUN_S; }

  /** With the dial off the cutters stay inside their bag, turning. */
  _idleCutters(d) {
    for (const cu of this._cutters) {
      cu.ph += d * 0.6;
      cu.x = cu.hx + Math.cos(cu.ph) * 5;
      cu.y = cu.hy + Math.sin(cu.ph * 1.3) * 4;
    }
  }

  /** Once the wall is thinning they leak out and spread through the water. */
  _spread(d, s) {
    const spread = 1 - s.wall;
    const k = Math.min(1, d * 3.2);
    for (const cu of this._cutters) {
      cu.ph += d;
      cu.x += (cu.hx + (cu.tx - cu.hx) * spread - cu.x) * k;
      cu.y += (cu.hy + (cu.ty - cu.hy) * spread - cu.y) * k;
    }
  }

  /** The cutters work on whatever fits, and those molecules come apart. */
  _hunt(d) {
    for (const m of this._prey) {
      if (m.gone) continue;
      m.x += m.vx * d;
      m.y += m.vy * d;
      if (m.x < 48) m.vx = Math.abs(m.vx);
      if (m.x > 368) m.vx = -Math.abs(m.vx);
      if (m.y < 106) m.vy = Math.abs(m.vy);
      if (m.y > 470) m.vy = -Math.abs(m.vy);
      if (!m.fits) continue;
      for (const cu of this._cutters) {
        if (Math.hypot(m.x - cu.x, m.y - cu.y) > cu.r + m.r) continue;
        m.gone = true;
        for (const k of [-1, 1]) {
          this._frags.push({
            x: m.x, y: m.y, vx: k * (24 + Math.abs(k) * 8), vy: -20,
            r: m.r * 0.45, col: m.col, ph: m.ph, life: 0, max: 2.2,
          });
        }
        break;
      }
    }
  }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const s = this._soup;
    drawCell(ctx, c, {
      cell: 'root', t, wall: s.on ? s.wall : 1, drift: this._drift, soup: s.on ? s : null,
    });
    if (s.on && s.wall < 0.99) {
      const show = 1 - s.wall;
      for (const cu of this._cutters) drawCutter(ctx, c, cu.x, cu.y, cu.r, t, { ph: cu.ph, alpha: show });
      for (const m of this._prey) if (!m.gone) drawMolecule(ctx, c, m, { alpha: show });
      for (const f of this._frags) this._frag(ctx, c, f);
    }
    this._strip(ctx, c, t);
    this._readCard(ctx, c, t);
    this._say(ctx, c, t);
    this._meter(ctx, c, t);
    if (this.stage === S_SETUP) this._predict(ctx, c, t);
  }

  _frag(ctx, c, f) {
    ctx.save();
    ctx.globalAlpha *= Math.max(0, 1 - f.life / f.max);
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fillStyle = c[f.col];
    ctx.fill();
    ctx.restore();
  }

  _strip(ctx, c, t) {
    const s = this._soup;
    pill(ctx, c, s.on ? 'inner walls off' : 'inner walls on', 18, LAY.stripY, {
      bg: s.on ? c.s6 : c.s1, size: 15, align: 'left',
    });
    if (this.stage !== S_SETUP) {
      pill(ctx, c, '1 minute in 7.5 s', 404, LAY.stripY, { bg: c.labelMuted, size: 14, align: 'right' });
    }
    const chip = s.chip();
    if (chip && this.stage !== S_SETUP) {
      pill(ctx, c, chip, 404, 62, { bg: c.warning, size: 15, align: 'right' });
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 211, 62, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The dial's world, read out: pH, ATP, and how much of the minute is gone. */
  _readCard(ctx, c, t) {
    const k = LAY.read;
    const s = this._soup;
    const x0 = k.x + 14, x1 = k.x + k.w - 14;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'the open room', x0, k.y + 22, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, s.on ? 'no walls' : 'walls up', x1, k.y + 22, { bg: s.on ? c.s6 : c.good, size: 14, align: 'right' });
    rule(ctx, c, x0, x1, k.y + 44);
    // Readings are states, not a running count: a number that redraws itself
    // every frame reads as a pile of overlapping labels. So each row is read off
    // the model's own phase rather than off the clock, and says what the run has
    // actually reached. The pH really does move, but at one decimal it would
    // change nine times a second, so the ramp is named and the number is printed
    // once the model has arrived at it. Nothing here claims the falling pH is
    // what starts the cutters: _hunt only begins at s.t 3.0, the same moment the
    // model's own phase turns to 'cut'.
    const rows = [
      ['pH', s.phase === 0 ? s.ph.toFixed(1) : s.phase < 2 ? 'falling a little' : s.ph.toFixed(1)],
      ['ATP', String(s.atp)],
      ['cutters', !s.on ? 'in the acid bag' : s.phase === 0 ? 'spilling out'
        : s.phase < 2 ? 'none cut yet' : 'on everything'],
    ];
    rows.forEach(([label, val], i) => {
      const y = k.y + 76 + i * 34;
      cardText(ctx, c, x0, y, label, { size: 15, col: c.labelMuted });
      cardText(ctx, c, x1, y, val, { size: 15, align: 'right', col: c.label });
    });
    rule(ctx, c, x0, x1, k.y + 168);
    // the minute runs as a bar, so nothing on screen has to change its text
    cardText(ctx, c, x0, k.y + 186, 'the minute', { size: 14, col: c.labelMuted });
    const bx = x0 + 112, bw = x1 - bx, u = s.on ? s.u : 0;
    ctx.beginPath();
    ctx.moveTo(bx, k.y + 178);
    ctx.lineTo(bx + bw, k.y + 178);
    ctx.lineTo(bx + bw, k.y + 194);
    ctx.lineTo(bx, k.y + 194);
    ctx.closePath();
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
    ctx.fill();
    if (u > 0.01) {
      ctx.beginPath();
      ctx.moveTo(bx, k.y + 178);
      ctx.lineTo(bx + bw * u, k.y + 178);
      ctx.lineTo(bx + bw * u, k.y + 194);
      ctx.lineTo(bx, k.y + 194);
      ctx.closePath();
      ctx.fillStyle = s.on ? c.s6 : c.good;
      ctx.fill();
    }
  }

  /** Kabir's line, and the three lines that close the what-if. */
  _say(ctx, c, t) {
    const k = LAY.say;
    const s = this._soup;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    if (this.stage === S_NAILS) {
      // Inside the card, not at x = 211 across the cell they are describing.
      // The three lines take the card on this beat, so Kabir gives way to them.
      const nails = ['each room its own pH', 'a bacterium: one room', 'walls within walls'];
      nails.forEach((n, i) => {
        const p = popAt(this.age, 0.3 + i * 0.35);
        if (p) pill(ctx, c, n, k.x + k.w / 2, k.y + 26 + i * 40, { bg: c.s5, size: 15, ...p });
      });
      return;
    }
    drawKabir(ctx, c, k.x + k.w / 2, k.y + 60, 0.4, s.on && s.t > 3 ? 'oops' : 'think', t);
    const line = s.on
      ? (s.t < 1.6 ? 'the walls are going' : s.t < 3 ? 'it is going sour' : 'everything is being cut')
      : 'so the cutters stay put';
    cardText(ctx, c, k.x + k.w / 2, k.y + 96, line, { size: 15, align: 'center' });
  }

  /** The verdict, once the minute is up, and the learner's prediction on it. */
  _meter(ctx, c, t) {
    const k = LAY.meter;
    const s = this._soup;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    if (this._verdictAge < 0) {
      cardText(ctx, c, k.x + k.w / 2, k.y + 32, s.on ? 'watch the water' : 'the cell carries on', {
        size: 15, align: 'center', col: c.labelMuted,
      });
      return;
    }
    const p = popAt(this._verdictAge, 0) || {};
    if (this._pick) {
      const right = this._pick === 'soup';
      pill(ctx, c, right ? 'you said: soup' : 'you said: it keeps working', k.x + k.w / 2, k.y + 18, {
        bg: right ? c.good : c.warning, size: 14, ...p,
      });
    }
    pill(ctx, c, 'soup in 1 minute', k.x + k.w / 2, k.y + 46, { bg: c.bad, size: 15, ...p });
  }

  /** Beat 0: the prediction, made before the dial is offered. */
  _predict(ctx, c, t) {
    const bag = ROOM.acid;
    const q = popAt(this.age, 0.25);
    pill(ctx, c, 'predict: what do loose cutters do?', 211, 62, {
      bg: c.warning, size: 15, ...(q || { scale: 1 + 0.04 * Math.sin(t * 5) }),
    });
    pill(ctx, c, 'the acid bag', bag.at.x, bag.at.y - 64, { bg: c.s6, size: 14 });
    const opts = [[LAY.predA, 'it keeps working', 'works'], [LAY.predB, 'it turns to soup', 'soup']];
    for (const [p, text, key] of opts) {
      const on = this._pick === key;
      const g = popAt(this.age, 0.45);
      const w = pill(ctx, c, text, p.x, p.y, {
        bg: on ? (key === 'soup' ? c.good : c.warning) : c.s1,
        size: 15, ...(g || {}), scale: g ? 1 : 1 + 0.04 * Math.sin(t * 5),
      });
      if (!on) continue;
      ctx.save();
      ctx.strokeStyle = c.good;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w.x0 - 24, p.y);
      ctx.lineTo(w.x0 - 18, p.y + 6);
      ctx.lineTo(w.x0 - 8, p.y - 7);
      ctx.stroke();
      ctx.restore();
    }
  }
}
