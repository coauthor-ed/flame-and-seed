/**
 * HammerScene-labelled - blk-l02-01-01-s04 (explain). Why the same hammer
 * splits salt and only dents copper: the salt is a checkerboard of ions, so a
 * row that slides by one place puts like charges face to face; the copper has
 * no ions in a checkerboard, only loose electrons shared by everyone, so
 * nothing repels. Then the octet: sodium's one outer electron, chlorine's
 * seven, the transfer that leaves both with eight, and the valency that counts.
 *
 * Beats (splitSteps counts 7):
 *   0 Salt    - the checkerboard: sodium positive, chlorine negative, every
 *               positive ringed by negatives.
 *   1 Push    - push a row over by one place; the halves fly apart along the
 *               slip line. Push again to replay.
 *   2 Copper  - rows of copper with loose electrons between them; push a row
 *               and nothing repels. Push again to replay.
 *   3 Ask     - the two questions the answer raises; the first is now, the
 *               second waits for lesson four.
 *   4 Octet   - sodium's one electron and chlorine's seven; lend one across and
 *               both reach eight, and the octet ring lights.
 *   5 Valency - what an atom gives, takes or shares to get there: 1, 1, 2, 4.
 *   6 Rule    - no wishes, only energy: a full outer shell of eight is the low
 *               place on the Hill.
 *
 * Canvas: a row of atoms sliding, a charge hopping across a gap and a Hill
 * settling into its dip are continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, darken } from '../shared/StoryKit.js';
import { drawHillBackdrop } from '../shared/HillKit.js';
import { atomCol } from '../shared/TugKit.js';
import {
  PANEL, SLIP_Y, PLUS, MINUS, drawLattice, drawMatrix, drawOctet, drawHill, drawHillBall,
  drawIonLegend, PushRun, easeOut,
} from './HammerKit.js';

const S_SALT = 0, S_PUSH = 1, S_CU = 2, S_ASK = 3, S_OCTET = 4, S_VAL = 5, S_RULE = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_PUSH, dwellMs: null }],
  [{ idx: S_CU, dwellMs: null }],
  [{ idx: S_ASK, dwellMs: null }],
  [{ idx: S_OCTET, dwellMs: null }],
  [{ idx: S_VAL, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
];
const CARD = { x: 84, y: 400, w: 512, h: 108 };
const HILL_IN = { x: 116, y: 284, w: 448, h: 70 };
const HILL_BIG = { x: 116, y: 150, w: 448, h: 210 };
const ATOM_L = { x: 240, y: 170 }, ATOM_R = { x: 440, y: 170 };
const R0 = 18, DR = 26;
const XFER_S = 0.9;
const VALENCY = [
  { sym: 'Na', name: 'sodium', shells: [2, 8, 1], verb: 'gives 1', col: 's5' },
  { sym: 'Cl', name: 'chlorine', shells: [2, 8, 7], verb: 'takes 1', col: 's3' },
  { sym: 'O', name: 'oxygen', shells: [2, 8, 6], verb: 'takes 2', col: 's6' },
  { sym: 'C', name: 'carbon', shells: [2, 8, 4], verb: 'shares 4', col: 's2' },
];
/** Seconds a beat's staged pop-in takes, so busy() can wait for it. */
const POP = { 0: 0.7, 1: 0, 2: 0, 3: 0.9, 4: 0.6, 5: 1.3, 6: 1.0 };

export class HammerSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Inside the salt every atom is an ion: sodium has lost its one outer electron and is positive, chlorine has ' +
    'gained one and is negative, and they sit in a checkerboard. Pushing one row over by one place puts positives ' +
    'next to positives, so the two halves fly apart along that line. Inside the copper there are no ions in a ' +
    'checkerboard, only rows of atoms with their outer electrons loose between them and shared by everyone, so a ' +
    'row can slide and the square dents and holds. Sodium has one electron in a shell of its own; losing it leaves ' +
    'a full shell of eight. Chlorine has seven; gaining one makes eight. That full shell of eight is the octet, the ' +
    'pattern of the elements that join with nothing at all, such as neon and argon, and it is a very low place on ' +
    'the Hill. The number of electrons an atom gives, takes or shares to reach it is its valency: sodium one, ' +
    'chlorine one, oxygen two, carbon four. Atoms want nothing; the arrangement with lower energy is the one that ' +
    'lasts.';

  static CONTROLS = [
    { type: 'button', id: 'push', label: 'Push the row' },
    { type: 'button', id: 'lend', label: 'Lend one electron' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new PushRun();
    this._xf = 0;
    this._xfRun = false;
    this._cheered = false;
  }

  enter(stage) {
    this._run.reset();
    this._cheered = false;
    this._xf = stage === S_OCTET ? 0 : 1;
    this._xfRun = false;
    if (stage === S_PUSH) this._run.start(1, 1);
    else if (stage === S_CU) this._run.start(0.62, 0, false);
  }

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'push') return !(st === S_SALT || st === S_PUSH || st === S_CU);
    if (id === 'lend') return st !== S_OCTET;
    return true;
  }

  isControlDisabled() { return !this._run.done; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'push') {
      const cu = this.stage === S_CU;
      this._run.start(cu ? 0.62 : 1, cu ? 0 : 1, !cu);
    } else if (id === 'lend') {
      this._xf = 0;
      this._xfRun = true;
      this._cheered = false;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_OCTET && p.y > 96 && p.y < 280) this.onControlChange('lend');
    else if ((this.stage === S_PUSH || this.stage === S_CU) && p.y > 60 && p.y < 200) this.onControlChange('push');
  }

  update(d) {
    this._run.step(d);
    if (this._xfRun && this._xf < 1) {
      this._xf = Math.min(1, this._xf + d / XFER_S);
      if (this._xf >= 1) {
        this._xfRun = false;
        if (!this._cheered) {
          this._cheered = true;
          this.celebrate((ATOM_L.x + ATOM_R.x) / 2, 116, 28);
        }
        this.requestUiUpdate?.();
      }
    }
  }

  busy() {
    if (!this._run.done || this._xfRun) return true;
    return this.age < (POP[this.stage] ?? 0);
  }

  draw(ctx, c, t) {
    drawHillBackdrop(ctx, c, t);
    const st = this.stage;
    if (st !== S_ASK) this._card(ctx, c, PANEL, true);
    if (st === S_SALT || st === S_PUSH || st === S_CU) this._lattice(ctx, c, t);
    else if (st === S_ASK) this._questions(ctx, c, t);
    else if (st === S_OCTET) this._octet(ctx, c, t);
    else if (st === S_VAL) this._valency(ctx, c, t);
    else this._rule(ctx, c, t);
    this._say(ctx, c);
  }

  _card(ctx, c, box, live) {
    rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, box.x, box.y, box.w, box.h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = live ? c.accent : c.stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // -- beats 0-2: the lattice ---------------------------------------------------------------

  _lattice(ctx, c, t) {
    const st = this.stage;
    const cu = st === S_CU;
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = this._run.gap > 0.01 ? c.warning : c.stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PANEL.x + 16, SLIP_Y);
    ctx.lineTo(PANEL.x + PANEL.w - 16, SLIP_Y);
    ctx.stroke();
    ctx.restore();
    drawLattice(ctx, c, {
      mat: cu ? 'copper' : 'salt', shift: this._run.shift, gap: this._run.gap, clash: this._run.clash, t,
    });
    pill(ctx, c, cu ? 'copper: no checkerboard of charges' : 'salt: ions in a checkerboard',
      PANEL.x + PANEL.w - 16, 86, { bg: cu ? c.s8 : c.s5, size: 14, align: 'right' });
    if (st === S_SALT) drawIonLegend(ctx, c, PANEL.x + 16, 372, 'salt');
    else {
      pill(ctx, c, cu ? 'nothing repels' : 'like charges face to face',
        PANEL.x + 16, 372, { bg: cu ? c.s8 : c.s6, size: 15, align: 'left' });
    }
  }

  // -- beat 3: the two questions -------------------------------------------------------------

  _questions(ctx, c) {
    this._qCard(ctx, c, 116, 108, 448, 96, 0.1, true, [[
      ['question one', c.accent], ['sodium gives away', c.s5], ['exactly one', c.labelMuted],
    ]]);
    this._qCard(ctx, c, 116, 226, 448, 118, 0.4, false, [
      [['question two', c.labelMuted], ['loose electrons', c.labelMuted], ['shared by all', c.labelMuted]],
      [['lesson four', c.warning]],
    ]);
  }

  _qCard(ctx, c, x, y, w, h, at, live, rows) {
    const q = popAt(this.age, at);
    if (!q) return;
    ctx.save();
    ctx.globalAlpha *= q.alpha;
    this._card(ctx, c, { x, y, w, h }, live);
    rows.forEach((chips, i) => {
      const cq = popAt(this.age, at + 0.2);
      if (!cq) return;
      let px = x + 14;
      for (const [txt, bg] of chips) {
        px += pill(ctx, c, txt, px, y + 34 + i * 44, { bg, size: 14, align: 'left', ...cq }).w + 8;
      }
    });
    ctx.restore();
  }

  // -- beat 4: the octet -----------------------------------------------------------------------

  _octet(ctx, c, t) {
    const x = this._xf;
    const done = x >= 1;
    if (popAt(this.age, 0.1)) {
      drawOctet(ctx, c, 'Na', ATOM_L.x, ATOM_L.y, {
        shells: done ? [2, 8] : [2, 8, 1], r0: R0, dr: DR, e: 5, t, ring: done ? 1 : 0,
        lone: !done, label: 'sodium',
      });
      drawOctet(ctx, c, 'Cl', ATOM_R.x, ATOM_R.y, {
        shells: done ? [2, 8, 8] : [2, 8, 7], r0: R0, dr: DR, e: 5, t, phase: done ? 0 : 0.9,
        ring: done ? 1 : 0, label: 'chlorine',
      });
    }
    if (x > 0 && x < 1) {
      const u = easeOut(x);
      const a = ATOM_L.x + R0 + 2 * DR;
      const b = ATOM_R.x - R0 - 2 * DR;
      const ex = a + (b - a) * u;
      const ey = ATOM_L.y - 26 * Math.sin(Math.PI * u);
      ctx.beginPath();
      ctx.arc(ex, ey, 9, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
    const k = easeOut(Math.min(1, this.age / 0.7));
    const y = drawHill(ctx, c, HILL_IN, 56 * k, { col: c.s3, plain: true });
    if (k > 0.8) {
      const mid = HILL_IN.x + HILL_IN.w / 2;
      drawHillBall(ctx, c, mid - 34, y(mid - 34) - 19, 19, atomCol(c, 'Na'), PLUS);
      drawHillBall(ctx, c, mid + 34, y(mid + 34) - 21, 21, atomCol(c, 'Cl'), MINUS);
    }
    pill(ctx, c, 'eight: a very low place', PANEL.x + PANEL.w / 2, 374, { bg: c.s3, size: 15 });
  }

  // -- beat 5: valency -------------------------------------------------------------------------

  _valency(ctx, c, t) {
    pill(ctx, c, 'valency', PANEL.x + 16, 86, { bg: c.accent, size: 14, align: 'left' });
    VALENCY.forEach((a, i) => {
      const x = 162 + i * 126;
      if (!popAt(this.age, 0.2 + i * 0.22)) return;
      drawOctet(ctx, c, a.sym, x, 196, {
        shells: a.shells, r0: 10, dr: 14, e: 4, t, phase: i * 0.5, ring: 1, eight: false, label: a.name,
      });
      pill(ctx, c, a.verb, x, 292, { bg: c[a.col], size: 15 });
    });
    pill(ctx, c, 'to reach eight in the outer shell', PANEL.x + PANEL.w / 2, 374, { bg: c.good, size: 15 });
  }

  // -- beat 6: the rule -----------------------------------------------------------------------

  _rule(ctx, c) {
    const k = easeOut(Math.min(1, this.age / 0.8));
    const y = drawHill(ctx, c, HILL_BIG, 120 * k, { col: c.s3, plain: true });
    if (k > 0.75) {
      const bx = HILL_BIG.x + HILL_BIG.w / 2;
      drawHillBall(ctx, c, bx - 44, y(bx - 44) - 21, 21, atomCol(c, 'Na'), 'sodium');
      drawHillBall(ctx, c, bx + 44, y(bx + 44) - 22, 22, atomCol(c, 'Cl'), 'chlorine');
    }
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, 'a full outer shell of eight', HILL_BIG.x + HILL_BIG.w / 2, 140, { bg: c.good, size: 16, ...q });
  }

  // -- the label rows under the panel ------------------------------------------------------------

  _say(ctx, c) {
    const st = this.stage;
    this._card(ctx, c, CARD, false);
    const rows = {
      [S_SALT]: [[['opposite charges close together', c.accent]],
        [['every positive ringed by negatives', c.s3]]],
      [S_PUSH]: [[['one whole place', c.labelMuted], ['positives meet positives', c.s6]],
        [['the two halves fly apart', c.bad]]],
      [S_CU]: [[['copper: no ions in a checkerboard', c.s8]],
        [['loose electrons, shared by everyone', c.warning]]],
      [S_ASK]: [[['the first question is now', c.accent]],
        [['the second waits for lesson four', c.labelMuted]]],
      [S_OCTET]: [[[this._xf < 1 ? 'sodium has one to give' : 'the shell below is full', c.s5]],
        [[this._xf < 1 ? 'chlorine has seven' : 'eight: the octet', c.s3],
          ['neon and argon: join with nothing', c.labelMuted]]],
      [S_VAL]: [[['gives, takes or shares', c.labelMuted]],
        [['to reach a full outer shell', c.accent]]],
      [S_RULE]: [[['atoms want nothing', c.warning]],
        [['the lower energy arrangement lasts', c.good]]],
    }[st];
    rows.forEach((chips, i) => {
      const q = popAt(this.age, 0.1 + i * 0.25);
      if (!q) return;
      let px = CARD.x + 16;
      for (const [txt, col] of chips) {
        px += pill(ctx, c, txt, px, CARD.y + 34 + i * 44, { bg: col, size: 15, align: 'left', ...q }).w + 8;
      }
    });
  }
}
