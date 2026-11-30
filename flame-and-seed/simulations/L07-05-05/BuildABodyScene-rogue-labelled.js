/**
 * BuildABodyScene (preset: rogue-labelled) - blk-l07-05-05-s04 (explain).
 * The slide's three paragraphs, one panel each. Top: one cell magnified, with
 * the go and stop signals arriving, its stop receptor broken, its daughters
 * inheriting the fault, a macrophage clearing most of the rogues, and the rare
 * one that gets away. Below: the two reserves - a plant's meristems at its tips
 * and an animal's stem cells scattered through its tissues - and what each one
 * can and cannot mend. The dial puts the reserve in the wrong place or the
 * right one, so the panel replays the same damage both ways.
 *
 * Beats (splitSteps() counts 3):
 *   0 Signals - one cell, magnified. GO and STOP molecules arrive; with the
 *               stop receptor whole the cell holds, and with it broken it
 *               divides anyway and its daughters inherit the fault. Most of
 *               the daughters are caught by a macrophage; the rare one evades.
 *   1 Reserve - the plant's reserve at its tips and the animal's, scattered.
 *               Damage each one and watch: with the reserve in the wrong place
 *               nothing mends; spread through the body, both mend.
 *   2 Nails   - all three panels hold their result and the two nails pop in.
 *
 * Canvas: molecules drifting in, a cell dividing, a macrophage hunting, a
 * wound closing. Labels are chips only, and everything that changes is a word
 * or a bar rather than a number that redraws.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, ellipse, alpha, mix, lighten, darken, font, drawCard } from '../shared/StoryKit.js';
import {
  Rogue, reserveCol, stopCol, bodyCol, rogueCol, drawBench, drawPlant, drawCritter,
  drawMeristem, drawDefender, drawGaugeCard, drawPips, PIPS,
} from './BuildABodyKit.js';

const S_SIGNALS = 0, S_RESERVE = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SIGNALS, dwellMs: null }],
  [{ idx: S_RESERVE, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The top panel: one cell, magnified, at the centre of a field. */
const CELL = { cx: 232, cy: 142, r: 58 };
const SIGNAL_Y = 62;              // where the molecules drift in from
const ROW_Y = 262;                // the two reserve panels below
const PW = 300, PH = 150;         // their size
const PLANT_BOX = { x: 34, y: ROW_Y, w: PW, h: PH };
const ANIMAL_BOX = { x: 366, y: ROW_Y, w: PW, h: PH };

/** How the cell's story runs, in seconds, and what each beat of it shows. */
const T_HELD = 1.0;               // receptors whole: the cell holds
const T_DIVIDE = 2.4;             // receptors broken: it divides, twice over
const T_CAUGHT = 4.4;             // the macrophage clears most of them
const T_EVADE = 6.2;              // the rare one comes unstuck and travels
const N_DAUGHTERS = 8;
const N_CAUGHT = 6;
const REPLAY_S = 7.0;             // the story replays from zero

export class BuildABodySceneRogueLabelled extends StoryScene {
  static CONTINUOUS = false;      // the one short sequence is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'One cell of a body, magnified, with go and stop signals arriving from its neighbours. The stop signals are as ' +
    'many as the go ones. Break the cell\'s receptor for the stop signal and it divides anyway; its daughters inherit ' +
    'the fault and divide too, which is the start of a tumour. Most of those daughters are caught - a macrophage ' +
    'eats them one at a time - and cancer is the rare one that evades the checks and later comes unstuck and travels. ' +
    'Below, a plant keeps its reserve of dividing cells at its tips and an animal keeps stem cells scattered through ' +
    'its tissues. With the reserve in the wrong place a wound does not mend; spread through the body, both mend.';

  static CONTROLS = [
    // both halves of each pair carry inactiveBg, so the player supplies the
    // highlight and neither is drawn already-selected before anything is
    // pressed. 'Damage both bodies' and 'Play it again' are actions, not
    // positions, so they take the bar's active background.
    { type: 'button', id: 'intact', label: 'Stop receptor: whole', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'broken', label: 'Stop receptor: broken', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'reserves', label: 'Damage both bodies' },
    { type: 'button', id: 'spread', label: 'Move the reserves', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'play', label: 'Play it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'intact';
    this._t = 0;                  // seconds into the cell's story
    this._run = false;
    this._hurt = false;           // the reserve panels are damaged
    this._spread = false;         // ... and the reserves are where damage happens
    this._plant = new Rogue().reset('plant');
    this._critter = new Rogue().reset('animal');
    this._at = -1;
  }

  enter(stage) {
    this._run = false;                  // a story left running would gate the controls
    if (stage === S_NAILS) {            // the nails are shown against the result
      this.mode = 'broken';
      this._t = T_EVADE + 1.4;    // ... with the rare one already away
      this._hurt = true;
      this._spread = true;
    }
    this._plant.reset('plant');
    this._critter.reset('animal');
    this._plant.day = 10;      // young and whole: the panel's own wound is the damage
    this._critter.day = 20;
    this._at = stage === S_NAILS ? 2 : -1;
    this.requestUiUpdate?.();
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    const stage = this.stage;
    if (id === 'play') return stage === S_NAILS;
    if (id === 'reserves' || id === 'spread') return stage === S_SIGNALS;
    if (id === 'intact' || id === 'broken') return stage === S_RESERVE;
    return false;
  }
  isControlDisabled() { return this._run; }
  getControlValue(id) {
    // The bar asks the scene where each dial is standing, the same shape the
    // select dials across the course use. The Signals pair reports the receptor;
    // the Reserve pair reports where the reserves are.
    if (id === 'intact' || id === 'broken') return this.mode === 'broken' ? 'broken' : 'intact';
    if (id === 'reserves' || id === 'spread') return this._spread ? 'spread' : 'reserves';
    return undefined;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'intact' || id === 'broken') { this.mode = id; this._t = 0; this._run = true; }
    else if (id === 'play') { this._t = 0; this._run = true; }
    else if (id === 'reserves') {
      this._hurt = true;
      this._plant.reset('plant'); this._plant.day = 10;
      this._critter.reset('animal'); this._critter.day = 20;
      this._at = 0;
    } else if (id === 'spread') {
      this._spread = !this._spread;
      this.mode = this._spread ? 'spread' : 'tips';
      this._hurt = true;
      this._at = 0;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._run) return;
    if (this.stage === S_RESERVE) {
      if (Math.hypot(p.x - (PLANT_BOX.x + PW / 2), p.y - (ROW_Y + 96)) < 120
        || Math.hypot(p.x - (ANIMAL_BOX.x + PW / 2), p.y - (ROW_Y + 96)) < 120) {
        this.onControlChange('reserves');
      }
      return;
    }
    if (Math.hypot((p.x - CELL.cx) / (CELL.r + 26), (p.y - CELL.cy) / (CELL.r + 26)) < 1) {
      this._t = 0;
      this._run = true;
      this.requestUiUpdate?.();
    }
  }

  // -- the run -----------------------------------------------------------------

  update(d) {
    if (this._at >= 0) this._at = Math.min(3, this._at + d);
    if (!this._run) return;
    this._t += d;
    if (this._t >= (this.mode === 'intact' ? T_HELD + 0.6 : REPLAY_S)) this._run = false;
  }

  busy() { return this._run || (this._at >= 0 && this._at < 3); }

  // -- draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    this._drawCellPanel(ctx, c, t);
    this._drawReservePanels(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** The top panel: one cell and the signals that decide whether it divides. */
  _drawCellPanel(ctx, c, t) {
    const quiet = this.stage === S_NAILS;
    const broken = this.mode === 'broken' || this.mode === 'spread' || this.mode === 'tips';
    const holding = !broken;
    drawCard(ctx, c, 18, 40, 644, 196);

    // molecules drifting in from above: the go ones blue-green, the stop ones
    // amber. A stop molecule settles on the wall when the receptor is whole,
    // and bounces off it when the receptor is broken.
    const toWall = CELL.cy - CELL.r - 14;
    const docked = [];
    for (let i = 0; i < 20; i += 1) {
      const isStop = i % 2 === 1;
      const u = ((t * 0.13 + i * 0.137) % 1);
      const lane = CELL.cx - 210 + ((i * 83) % 420);
      const px = lane + Math.sin(t * 1.4 + i) * 6;
      if (isStop && !broken && u > 0.72) { docked.push(i); continue; }
      if (isStop && broken && u > 0.78) {
        drawMolecule(ctx, c, px, toWall - (u - 0.78) * 60, stopCol(c));   // bounces off
        continue;
      }
      drawMolecule(ctx, c, px, SIGNAL_Y + u * (toWall - SIGNAL_Y), isStop ? stopCol(c) : mix(bodyCol(c), c.good, 0.45));
    }

    // the cell itself
    const wall = mix(bodyCol(c), c.bgSurface, 0.1);
    const girth = holding ? 0 : 6 * Math.min(1, this._t / T_DIVIDE);
    ctx.beginPath();
    ctx.arc(CELL.cx, CELL.cy + 5, CELL.r + 9 + girth, 0, Math.PI * 2);
    ctx.fillStyle = darken(wall, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(CELL.cx, CELL.cy, CELL.r + 8 + girth, 0, Math.PI * 2);
    ctx.fillStyle = wall;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(CELL.cx, CELL.cy, CELL.r, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, bodyCol(c), 0.35);
    ctx.fill();
    // the nucleus, with a face
    const nx = CELL.cx, ny = CELL.cy;
    ellipse(ctx, nx, ny + 4, 26, 24);
    ctx.fillStyle = darken(mix(c.s5, c.bgSurface, 0.3), 0.3);
    ctx.fill();
    ellipse(ctx, nx, ny, 26, 24);
    ctx.fillStyle = mix(c.s5, c.bgSurface, 0.3);
    ctx.fill();
    ellipse(ctx, nx - 9, ny - 10, 8, 5, -0.5);
    ctx.fillStyle = alpha(lighten(c.s5, 0.5), 0.55);
    ctx.fill();
    for (const sgn of [-1, 1]) {
      ellipse(ctx, nx + sgn * 9, ny - 4, 5.5, 6.5);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
      ellipse(ctx, nx + sgn * 9 + 1.6, ny - 3, 2.4, 2.8);
      ctx.fillStyle = c.label;
      ctx.fill();
    }
    ctx.beginPath();
    if (holding) ctx.arc(nx, ny + 12, 7, 0.1 * Math.PI, 0.9 * Math.PI);
    else ctx.arc(nx, ny + 16, 6, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.strokeStyle = darken(mix(c.s5, c.bgDeep, 0.3), 0.5);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // the stop receptor on the wall: whole, or broken open
    const rx = CELL.cx, ry = CELL.cy - CELL.r - 2;
    ctx.beginPath();
    if (holding) {
      ctx.moveTo(rx - 16, ry + 8);
      ctx.lineTo(rx, ry);
      ctx.lineTo(rx + 16, ry + 8);
      ctx.strokeStyle = darken(wall, 0.4);
      ctx.lineWidth = 4;
    } else {
      ctx.moveTo(rx - 16, ry + 8);
      ctx.lineTo(rx - 4, ry + 1);
      ctx.moveTo(rx + 4, ry + 1);
      ctx.lineTo(rx + 16, ry + 8);
      ctx.strokeStyle = mix(c.bgDeep, rogueCol(c), 0.4);
      ctx.lineWidth = 4;
    }
    ctx.lineCap = 'round';
    ctx.stroke();
    if (!holding) {
      ctx.beginPath();
      ctx.moveTo(rx - 7, ry - 9);
      ctx.lineTo(rx + 7, ry + 5);
      ctx.moveTo(rx + 7, ry - 9);
      ctx.lineTo(rx - 7, ry + 5);
      ctx.strokeStyle = rogueCol(c);
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // stop molecules that have landed on the wall: the signal, delivered
    for (const i of docked) {
      const a = Math.PI * (1.12 + ((i * 37) % 76) / 100);   // the upper arc of the wall
      drawMolecule(ctx, c, CELL.cx + Math.cos(a) * (CELL.r + 10), CELL.cy + Math.sin(a) * (CELL.r + 10), stopCol(c));
    }

    // the daughters, once it has divided; the macrophage clears most of them
    const born = broken ? Math.max(0, Math.min(N_DAUGHTERS, Math.floor((this._t - T_HELD) * 3))) : 0;
    const caught = broken && this._t > T_CAUGHT ? Math.min(N_CAUGHT, Math.floor((this._t - T_CAUGHT) * 3)) : 0;
    const gone = this._t > T_CAUGHT ? caught : 0;
    for (let i = 0; i < born; i += 1) {
      const a = (i / N_DAUGHTERS) * Math.PI * 2 + 0.4;
      const rad = CELL.r + 30 + (gone > i ? 40 : 0);
      const dx = CELL.cx + Math.cos(a) * rad, dy = CELL.cy + Math.sin(a) * rad * 0.72;
      if (dy > 214) continue;
      const goneNow = gone > i;
      drawDaughter(ctx, c, dx, dy, 15, t, i, goneNow, broken);
    }
    if (broken && this._t > T_CAUGHT - 0.4) {
      const a = -0.9 + (this._t - T_CAUGHT) * 0.5;
      drawDefender(ctx, c, CELL.cx + Math.cos(a) * 200, CELL.cy + 34 + Math.sin(a) * 74, 24, 'hunt', t);
    }
    // the rare one that gets away, travelling to the far right
    if (broken && this._t > T_EVADE) {
      const u = Math.min(1, (this._t - T_EVADE) / 1.4);
      drawDaughter(ctx, c, CELL.cx + 60 + u * 300, CELL.cy + 6 - u * 22, 15, t, 0, false, true);
    }

    if (!quiet) {
      pill(ctx, c, holding ? 'it hears stop' : 'stop: not heard', 40, 62, { bg: holding ? c.good : rogueCol(c), size: 14, align: 'left' });
      pill(ctx, c, 'one cell, magnified', 640, 62, { bg: c.labelMuted, size: 13, align: 'right' });
      pill(ctx, c, 'go', 476, 100, { bg: mix(bodyCol(c), c.good, 0.45), size: 13, align: 'left' });
      pill(ctx, c, 'stop', 476, 130, { bg: stopCol(c), size: 13, align: 'left' });
      if (!holding) pill(ctx, c, 'daughters inherit it', 40, 214, { bg: rogueCol(c), size: 14, align: 'left' });
      else pill(ctx, c, 'it holds, and waits', 44, 220, { bg: c.good, size: 14, align: 'left' });
    }
  }

  /** The two reserve panels, and what each one can mend. */
  _drawReservePanels(ctx, c, t) {
    const quiet = this.stage === S_SIGNALS;
    const spread = this._spread;
    for (const [box, kind, name] of [[PLANT_BOX, 'plant', 'the plant'], [ANIMAL_BOX, 'animal', 'the animal']]) {
      const app = kind === 'plant' ? this._plant : this._critter;
      drawCard(ctx, c, box.x, box.y, box.w, box.h);
      const sub = { x: box.x + 10, y: box.y + 16, w: box.w - 20, h: box.h - 22 };
      // The plant is drawn with its meristems still on it: this panel is about
      // where the reserve sits, not whether it has one, so crossing the tip out
      // here would say the plant has no meristems at all - the other sabotage.
      const a = kind === 'plant'
        ? drawPlant(ctx, c, sub, app, t, { reserve: 'intact' })
        : drawCritter(ctx, c, sub, app, t, {});
      if (quiet) continue;
      pill(ctx, c, name, box.x + 10, box.y + 16, { bg: c.accent, size: 13, align: 'left' });
      if (kind === 'plant') {
        // the plant's own meristems, at the tip and the axillary buds, are
        // drawn by drawPlant. Spread adds two more, out on the leaves where
        // the bite lands.
        if (spread) {
          for (const [px, py] of [[a.bite.x + 30, a.bite.y + 20], [a.bite.x - 34, a.bite.y + 40]]) {
            drawMeristem(ctx, c, px, py, 7, t, { ph: px * 0.1, glow: true });
          }
        }
      } else {
        // the animal keeps one meristem at its head, drawn by drawCritter; the
        // scattered reserves through the body are what the dial adds or takes
        const spots = [[a.body.x - 40, a.body.y - 24], [a.body.x + 10, a.body.y + 26], [a.body.x + 52, a.body.y - 6], [a.body.x - 8, a.body.y + 44]];
        for (const [px, py] of spots) {
          if (!spread) drawGoneMark(ctx, c, px, py, 7);
          else drawMeristem(ctx, c, px, py, 7, t, { ph: px * 0.1, glow: true });
        }
      }
      // the damage, and whether it mends
      if (this._hurt) {
        const dx = kind === 'plant' ? a.bite.x : a.body.x + 6;
        const dy = kind === 'plant' ? a.bite.y : a.body.y + 12;
        drawPatch(ctx, c, dx, dy, spread, Math.min(1, Math.max(0, (this._at - 0.3) / 1.2)));
      }
      pill(ctx, c, this._hurt ? (spread ? 'mended' : 'not mended') : 'undamaged',
        box.x + box.w - 10, box.y + box.h - 14, { bg: this._hurt ? (spread ? c.good : rogueCol(c)) : c.labelMuted, size: 13, align: 'right' });
    }
  }

  _drawChips(ctx, c, t) {
    const a = this.age;
    if (this.stage === S_SIGNALS) {
      if (!this._run && this._t <= 0) {
        const q = popAt(a, 0.3);
        if (q) pill(ctx, c, 'break its stop receptor', 340, 452, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...q });
      }
      const held = this.mode === 'intact';
      pill(ctx, c, held ? 'held: the stop signal is heard' : 'divides anyway', 340, 492, {
        bg: held ? c.good : rogueCol(c), size: 14,
      });
      return;
    }
    if (this.stage === S_RESERVE) {
      const p = popAt(a, 0.35);
      if (!this._hurt && p) pill(ctx, c, 'damage both, then turn the dial', 340, 486, { bg: c.accent, size: 15, ...p });
      if (this._hurt) {
        const p2 = popAt(this._at, 0.3);
        if (p2) pill(ctx, c, this._spread ? 'spread: both mend' : 'wrong place: neither mends', 340, 486, {
          bg: this._spread ? c.good : rogueCol(c), size: 15, ...p2,
        });
      }
      return;
    }
    const p = popAt(a, 0.4);
    if (p) pill(ctx, c, 'a lump: a cheater inside a body', 340, 452, { bg: rogueCol(c), size: 15, ...p });
    const p2 = popAt(a, 0.9);
    if (p2) pill(ctx, c, 'reserves wherever damage happens', 340, 486, { bg: c.warning, size: 15, ...p2 });
  }
}

/** A signal molecule: a small notched hexagon, so it reads as a piece. */
function drawMolecule(ctx, c, x, y, col) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * 8, py = y + Math.sin(a) * 8;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * 6.4, py = y + Math.sin(a) * 6.4;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}

/** A daughter cell: small, with a face, and the broken receptor it inherited. */
function drawDaughter(ctx, c, x, y, r, t, i, gone, evading) {
  const col = evading ? rogueCol(c) : mix(rogueCol(c), c.bgSurface, 0.15);
  const rr2 = gone ? r * 0.62 : r;
  ctx.save();
  ctx.globalAlpha *= gone ? 0.42 : 1;
  ctx.beginPath();
  ctx.arc(x, y + rr2 * 0.3, rr2, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + Math.sin(t * 2.4 + i) * 1.2, rr2, 0, Math.PI * 2);
  ctx.fillStyle = gone ? mix(col, c.bgSurface, 0.45) : col;
  ctx.fill();
  ellipse(ctx, x - rr2 * 0.3, y - rr2 * 0.36, rr2 * 0.3, rr2 * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, x + sgn * rr2 * 0.3, y - rr2 * 0.05, rr2 * 0.13, rr2 * 0.15);
    ctx.fillStyle = darken(col, 0.7);
    ctx.fill();
  }
  if (gone) {
    ctx.beginPath();
    ctx.moveTo(x - rr2 * 0.5, y - rr2 * 0.5);
    ctx.lineTo(x - rr2 * 0.12, y);
    ctx.moveTo(x - rr2 * 0.12, y - rr2 * 0.5);
    ctx.lineTo(x - rr2 * 0.5, y);
    ctx.moveTo(x + rr2 * 0.12, y - rr2 * 0.5);
    ctx.lineTo(x + rr2 * 0.5, y);
    ctx.moveTo(x + rr2 * 0.5, y - rr2 * 0.5);
    ctx.lineTo(x + rr2 * 0.12, y);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** A reserve that is not there: a dashed ring with a cross. */
function drawGoneMark(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.labelMuted, 0.5);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([3, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y - r * 0.5);
  ctx.lineTo(x + r * 0.5, y + r * 0.5);
  ctx.moveTo(x + r * 0.5, y - r * 0.5);
  ctx.lineTo(x - r * 0.5, y + r * 0.5);
  ctx.strokeStyle = rogueCol(c);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * A wound, and whether the body's reserves can close it. `u` is how far the
 * closing has got: at 1 the lips have met and a green line says so.
 */
function drawPatch(ctx, c, x, y, mends, u) {
  const k = mends ? Math.max(0.08, 1 - u) : 1;
  const open = 13 * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.18);
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-26, sgn * (open + 7));
    ctx.quadraticCurveTo(0, sgn * (open + 13), 26, sgn * (open + 8));
    ctx.strokeStyle = darken(rogueCol(c), 0.28);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = rogueCol(c);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.quadraticCurveTo(0, open * 0.7, 24, 0);
  ctx.strokeStyle = darken(rogueCol(c), 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (mends && u >= 1) {
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.quadraticCurveTo(0, 4, 22, -1);
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}
