/**
 * HammerScene - blk-l02-01-01-s03 (observe). Ajji's hammer, one block of rock
 * salt and one square of copper sheet on the chopping board. The board is small
 * at the bottom; above it the Lens looks inside, where the atoms sit in neat
 * rows. The learner strikes, watches a row slide past its neighbours one frame
 * at a time, and then hunts for the weakest strike that splits salt and asks
 * whether copper ever splits.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens    - atoms drawn 100 million times too big and as balls; charged
 *               atoms coloured; the strike slowed 1000 times.
 *   1 Copper  - strike the copper and step through the strike; the rows slide
 *               past each other and nothing repels.
 *   2 Salt    - strike the salt and step through; once the row has shifted by
 *               one place, like charges sit face to face and the halves fly
 *               apart along that line.
 *   3 Find    - turn the force down and find the smallest strike that splits
 *               the salt, then hit the copper as hard as the drawer allows.
 *               The record fills in; the hunt is what gets celebrated.
 *
 * Canvas: a hammer falling, a lattice of atoms sliding and a crystal coming
 * apart are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, drawWall, drawShelf, drawClockIcon, darken, lighten, W } from '../shared/StoryKit.js';
import {
  PANEL, SLIP_Y, FRAMES, FORCE_MAX, SALT_NEED, T_SWING, Strike,
  drawLattice, drawMatrix, drawHammer, drawBlock, drawForce, drawFramePips, drawStrikeLog, drawIonLegend, easeOut,
} from './HammerKit.js';

const S_LENS = 0, S_COPPER = 1, S_SALT = 2, S_FIND = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_COPPER, dwellMs: null }],
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
];
const HEAD_X = 200;
const HEAD_UP = 46, HEAD_DOWN = 108;
const BAND = 404;                      // the two cards along the bottom
const CARD_L = { x: 24, w: 292 };
const CARD_R = { x: 328, w: 328 };

export class HammerScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A hammer over a block of rock salt and a square of copper sheet, with a magnified view of the atoms inside. ' +
    'Striking the copper slides a row of atoms past its neighbours; nothing repels, so the square dents and stays in ' +
    'one piece at every force. Striking the salt slides a row by one place, so that positive ions sit next to ' +
    'positive ions and the two halves fly apart along that line. The weakest of five forces that splits the salt is ' +
    '3; copper does not split even at 5, it only dents.';

  static CONTROLS = [
    {
      type: 'select', id: 'mat', label: 'On the board:',
      options: [{ value: 'salt', label: 'rock salt' }, { value: 'copper', label: 'copper sheet' }],
    },
    // A rating out of the drawer, not a measurement: suffix '' stops the
    // player printing a % the gauge on the board never uses.
    { type: 'slider', id: 'force', label: 'Hammer force:', min: 1, max: FORCE_MAX, step: 1, value: SALT_NEED, suffix: '' },
    { type: 'button', id: 'swing', label: 'Strike' },
    { type: 'button', id: 'next', label: 'Next frame' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Strike();
    this._cheered = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2);
          g.fillStyle = c.s5; g.fill();
          g.beginPath(); g.arc(x - 5, y - 5, 4, 0, Math.PI * 2);
          g.fillStyle = lighten(c.s5, 0.8); g.fill();
        },
        text: 'atoms: 100 million times too big', sub: 'and drawn as balls, which they are not',
      },
      {
        icon: (g, x, y) => {
          for (const [dx, col] of [[-11, c.s6], [11, c.s1]]) {
            g.beginPath(); g.arc(x + dx, y, 9, 0, Math.PI * 2);
            g.fillStyle = col; g.fill();
          }
        },
        text: 'charged atoms are coloured', sub: 'real sodium and chlorine ions have no colour',
      },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'the strike: 1000\u00d7 slower' },
    ];
  }

  enter(stage) {
    const a = this._app;
    a.reset();
    this._cheered = false;
    a.mat = stage === S_COPPER ? 'copper' : 'salt';
    a.force = SALT_NEED;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'mat' || id === 'force') return this.stage !== S_FIND;
    return false;
  }

  isControlDisabled() { return this._app.busy; }

  getControlValue(id) {
    if (id === 'mat') return this._app.mat;
    if (id === 'force') return this._app.force;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const a = this._app;
    if (id === 'mat') { a.mat = value; a.mode = 'rest'; a.p = 1; }
    else if (id === 'force') a.force = Number(value);
    else if (id === 'swing') a.swing();
    else if (id === 'next') a.step1();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    const a = this._app;
    if (a.busy || this.stage === S_LENS) return;
    if (p.y < 140) { a.swing(); return; }                    // the hammer
    if (this.stage === S_FIND && p.x >= CARD_L.x && p.x < CARD_L.x + CARD_L.w && p.y > 430) {
      a.mat = a.mat === 'salt' ? 'copper' : 'salt';        // the block on the board
      a.mode = 'rest';
      a.p = 1;
    }
  }

  update(d) {
    if (this._app.step(d) === 'settled') this.requestUiUpdate?.();
    if (this._app.found && !this._cheered) {
      this._cheered = true;
      this.celebrate(W / 2, 120, 32);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._app.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 0, W, 394);
    this._panel(ctx, c, t);
    this._board(ctx, c, t);
    this._record(ctx, c);
    const down = this._hammerDown();
    drawHammer(ctx, c, HEAD_X, HEAD_UP + (HEAD_DOWN - HEAD_UP) * down, -0.5 + 0.4 * down);
  }

  // -- the magnified view ---------------------------------------------------------------

  _panel(ctx, c, t) {
    const a = this._app;
    drawMatrix(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 13);
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = a.split ? c.warning : c.stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PANEL.x + 16, SLIP_Y);
    ctx.lineTo(PANEL.x + PANEL.w - 16, SLIP_Y);
    ctx.stroke();
    ctx.restore();
    drawLattice(ctx, c, { mat: a.mat, shift: a.shift, gap: a.gap, clash: a.clash, t });
    this._topRow(ctx, c);
    this._bottomRow(ctx, c, t);
  }

  _topRow(ctx, c) {
    const a = this._app;
    const found = this.stage === S_FIND && a.found;
    pill(ctx, c, found ? 'smallest that splits salt: 3' : 'inside the block',
      PANEL.x + 16, 86, { bg: found ? c.good : c.accent, size: 13, align: 'left' });
    drawFramePips(ctx, c, 332, 86, a.frames);
    pill(ctx, c, a.mode === 'rest' ? 'eight frames' : `frame ${a.frames} of ${FRAMES}`,
      PANEL.x + PANEL.w - 16, 86, {
        bg: a.mode === 'paused' ? c.warning : c.labelMuted, size: 14, align: 'right',
      });
  }

  _bottomRow(ctx, c, t) {
    const a = this._app;
    const st = this.stage;
    const found = st === S_FIND && a.found;
    const out = a.outcome;
    if (out) {
      pill(ctx, c, out, PANEL.x + 16, 372, {
        bg: out === 'splits' ? c.s6 : a.mat === 'copper' ? c.s8 : c.labelMuted, size: 15, align: 'left',
      });
    } else {
      drawIonLegend(ctx, c, PANEL.x + 16, 372, a.mat);
    }
    const q = popAt(this.age, 0.3);
    let txt = null, bg = c.accent, pulse = false;
    if (found) { txt = 'copper does not split here, it dents'; bg = c.good; }
    else if (st === S_COPPER || st === S_SALT) {
      if (a.mode === 'rest') { txt = 'step through the strike'; pulse = true; }
      else if (a.mat === 'copper') { txt = 'nothing repels'; bg = c.s8; }
      else if (a.split) { txt = 'like charges face to face'; bg = c.s6; }
      else txt = 'no crack';
    } else if (st === S_FIND) {
      if (a.best == null) txt = 'turn the force down';
      else if (!a.seen.includes(1) || !a.seen.includes(2)) txt = 'is 3 really the smallest?';
      else if (a.cuMax < FORCE_MAX) txt = 'now copper: try 5';
    }
    if (txt && q) {
      pill(ctx, c, txt, PANEL.x + PANEL.w - 16, 372, {
        bg, size: 15, align: 'right', ...(pulse ? { scale: 1 + 0.05 * Math.sin(t * 5) } : {}), ...q,
      });
    }
  }

  _hammerDown() {
    const a = this._app;
    if (a.mode === 'rest') return 0;
    if (a.p >= 1) return 0;
    if (a.p <= T_SWING) return easeOut(a.p / T_SWING);
    return 1 - easeOut((a.p - T_SWING) / (1 - T_SWING));
  }

  // -- the board, seen from the kitchen side -----------------------------------------------

  _board(ctx, c, t) {
    const a = this._app;
    const { x, w } = CARD_L;
    const h = 92;
    rr(ctx, x, BAND + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.4);
    ctx.fill();
    rr(ctx, x, BAND, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'on the board', x + 12, BAND + 16, { bg: c.labelMuted, size: 13, align: 'left' });
    drawBlock(ctx, c, x + 50, BAND + 60, {
      mat: a.mat, split: a.mat === 'salt' ? a.gap : 0, dent: a.dentNow, t,
    });
    drawForce(ctx, c, x + 100, BAND + 40, a.force, { col: a.mat === 'copper' ? c.s8 : c.accent });
  }

  _record(ctx, c) {
    drawStrikeLog(ctx, c, CARD_R.x, BAND, CARD_R.w, this._app.log);
  }
}
