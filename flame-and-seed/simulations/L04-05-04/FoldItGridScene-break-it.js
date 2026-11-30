/**
 * FoldItGridScene-break-it - blk-l04-05-04-s03 (observe). One folded protein in a
 * tank of water, its shaped pocket, and the small molecule that fits it. The
 * learner heats it, cools it and adds nimbu, and offers the molecule every time.
 * The result they are here to find is the one the slide's own predict block asks
 * for: once the fold has gone, cooling does not bring it back.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - the fold as before, now with a pocket; the unfold sped up; hydrogen
 *               ions drawn blue; the pan and the pot at real size.
 *   1 Body    - 37 C. Offer the molecule and it fits.
 *   2 Heat    - heat to 50, then 70, trying the fit at each; cool back to body and
 *               try again. Nothing is lost until the fold goes, and then it is lost
 *               for good.
 *   3 Nimbu   - add the nimbu: the charges on the plus and minus beads go, and the
 *               fold lets go at body temperature.
 *   4 Real    - the egg pan and the paneer pot beside the tank: the same protein at
 *               real size, turning white and curdling.
 *
 * Canvas: the chain trembles, the charged beads lose their marks, the molecule flies
 * into the pocket or is turned away, the egg white sets; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, popChip, leader, drawWall, drawShelf, alpha, mix, darken, rr,
  ProteinLab, Script, drawTank, drawThermometer, drawFold, drawMolecule, drawDish, drawPan,
  drawPot, milkIn, drawCardLines, drawMark, drawFloorPool, drawNimbu, Curdle,
  TANK, PROTEIN, MOUTH, CARD_STATE, CARD_LOG, SHELF_Y, PAN, POT_AT, NIMBU,
  FITS_UNDER, TEMPS,
} from './FoldItKit.js';

const S_LENS = 0, S_BODY = 1, S_HEAT = 2, S_NIMBU = 3, S_REAL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BODY, dwellMs: null }],
  [{ idx: S_HEAT, dwellMs: null }],
  [{ idx: S_NIMBU, dwellMs: null }],
  [{ idx: S_REAL, dwellMs: null }],
];

const HINT = {
  [S_BODY]: 'offer it to the pocket',
  [S_HEAT]: 'heat it, then offer the molecule',
  [S_NIMBU]: 'add the nimbu, then offer it',
  [S_REAL]: 'try the fit again',
};

export class FoldItGridSceneBreakIt extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A folded protein in a tank of water, with a pocket shaped to fit one small molecule. At 37 degrees the '
    + 'molecule fits. At 50 degrees the fold wobbles but still holds it. At 70 degrees the fold comes apart and '
    + 'the molecule is turned away, and cooling back to 37 does not put the fold back. A squeeze of nimbu takes '
    + 'the charges off the plus and minus beads and the fold lets go at room temperature. Beside the tank an egg '
    + 'white sets in a hot pan and milk turns to paneer in a pot.';

  static CONTROLS = [
    {
      type: 'select', id: 'heat', label: 'Heat:',
      options: [
        { value: '37', label: 'body 37 C' },
        { value: '50', label: '50 C' },
        { value: '70', label: '70 C' },
        { value: '100', label: '100 C' },
      ],
    },
    { type: 'button', id: 'cool', label: 'Cool to body' },
    { type: 'button', id: 'nimbu', label: 'Add nimbu' },
    { type: 'button', id: 'try', label: 'Offer the molecule' },
    { type: 'button', id: 'reset', label: 'Reset' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lab = new ProteinLab();
    this._curdle = new Curdle({ seed: 19 });
    this._curdle.started = true;
    this._log = [];
    this._state = [];
    this._verdict = null;
    this._found = false;
    this._foundK = 0;
    this._everHot = false;
    this._dialled = false;
    this._script = new Script([]);
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y, tt) => {
          g.beginPath();
          g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          g.strokeStyle = c.bgDeep;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(tt * 6) * 10, y + Math.sin(tt * 6) * 10);
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(tt * 0.5) * 6, y + Math.sin(tt * 0.5) * 6);
          g.stroke();
        },
        text: '1 minute of heat = 3 s',
        sub: 'the unfold is sped up',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 9, 0, Math.PI * 2);
          g.fillStyle = c.s1;
          g.fill();
          g.beginPath();
          g.arc(x - 3, y - 3, 3, 0, Math.PI * 2);
          g.fillStyle = c.bgDeep;
          g.fill();
        },
        text: 'hydrogen ions drawn blue',
        sub: 'the nimbu has no colour',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 17, y - 4, 34, 9, 4);
          g.fillStyle = darken(c.raised, 0.3);
          g.fill();
          rr(g, x - 19, y - 9, 34, 9, 4);
          g.fillStyle = c.raised;
          g.fill();
          g.beginPath();
          g.arc(x - 2, y - 5, 5, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgSurface, c.label, 0.8);
          g.fill();
        },
        text: 'the pan and pot are real-sized',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            g.beginPath();
            g.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 5, 0, Math.PI * 2);
            g.fillStyle = i % 2 ? c.s2 : c.s3;
            g.fill();
          }
        },
        text: 'the fold is drawn flat',
        sub: 'real folds are three-dimensional',
      },
    ];
  }

  enter(stage) {
    this._lab.reset();
    this._curdle = new Curdle({ seed: 19 });
    this._curdle.started = true;
    this._log = [];
    this._verdict = null;
    this._found = false;
    this._foundK = 0;
    this._everHot = false;
    this._dialled = false;
    this._script = new Script(stage === S_BODY ? [{ at: 1.2, do: () => this._offer() }] : []);
    this._sync();
  }

  // -- the three lines the tank reports ---------------------------------------

  _sync() {
    const L = this._lab;
    const c = this.colors;
    const foldCol = L.fold > FITS_UNDER ? c.bad : L.loose > 0.2 ? c.warning : c.good;
    const pocket = L.fitsNow === null ? 'untried' : L.fitsNow ? 'fits' : 'no fit';
    const pocketCol = L.fitsNow === null ? c.labelMuted : L.fitsNow ? c.good : c.bad;
    this._state = [
      { text: `fold: ${L.foldWord()}`, col: foldCol },
      { text: `pocket: ${pocket}`, col: pocketCol },
      { text: `charges: ${L.acid > 0.4 ? 'gone' : 'paired'}`, col: L.acid > 0.4 ? c.bad : c.good },
      { text: L.mat > 0.5 ? 'chains: tangled in a mat' : 'chains: one chain, folded',
        col: L.mat > 0.5 ? c.warning : c.labelMuted },
    ];
  }

  _logTag() { return this._lab.acidOn ? 'nimbu' : `${this._lab.temp} C`; }

  _offer() {
    if (!this._lab.tryFit()) return false;
    this._dialled = true;
    this.requestUiUpdate?.();
    return true;
  }

  _onEvent(e) {
    const L = this._lab;
    if (e === 'grip' || e === 'reject') {
      const ok = e === 'grip';
      this._log.push({ text: `${this._logTag()}: ${ok ? 'fits' : 'no fit'}`, ok });
      this._verdict = { text: ok ? 'fits' : 'no fit', ok, k: 0 };
      if (!ok && !this._found && this._everHot && L.temp === 37 && L.fold >= FITS_UNDER) {
        // the finding this lesson is for: cold again, and the fold is still gone
        this._found = true;
        this._foundK = 0;
        this.celebrate(PROTEIN.x + MOUTH[0], PROTEIN.y + MOUTH[1]);
      }
    }
    if (e === 'eject') this._log.push({ text: 'pocket: emptied', ok: false });
    this._sync();
    this.requestUiUpdate?.();
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_BODY && id !== 'try') return true;
    return false;
  }

  isControlDisabled(id) { return id === 'try' && this._lab.mol.st === 'fly'; }

  getControlValue(id) { return id === 'heat' ? String(this._lab.temp) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'heat') this._setHeat(Number(value));
    else if (id === 'cool') this._setHeat(37);
    else if (id === 'nimbu') { this._lab.addNimbu(); this._dialled = true; this._sync(); }
    else if (id === 'try') this._offer();
    else if (id === 'reset') {
      this._lab.reset();
      this._log = [];
      this._verdict = null;
      this._found = false;
      this._everHot = false;
      this._dialled = false;
      this._sync();
    }
    this.requestUiUpdate?.();
  }

  _setHeat(deg) {
    if (!TEMPS.includes(deg)) return;
    if (deg >= 50) this._everHot = true;
    this._lab.setTemp(deg);
    this._dialled = true;
    this._sync();
  }

  // -- pointer: the molecule and the pocket are both tappable -------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const [mx, my] = this._lab.mol.at(this.clock);
    if (Math.hypot(p.x - mx, p.y - my) < 30) { this._offer(); return; }
    if (Math.hypot(p.x - (PROTEIN.x + MOUTH[0]), p.y - (PROTEIN.y + MOUTH[1])) < 34) this._offer();
  }

  // -- the tick -------------------------------------------------------------------

  update(d) {
    this._script.step(this.age);
    for (const e of this._lab.step(d)) this._onEvent(e);
    this._curdle.t = this._lab.milkK();
    if (this._verdict) this._verdict.k = Math.min(1, this._verdict.k + d / 0.35);
    if (this._found) this._foundK = Math.min(1, this._foundK + d / 0.35);
  }

  busy() { return this._lab.moving() || !this._script.done; }

  // -- the frame -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._tank(ctx, c, t);
    this._cards(ctx, c);
    this._props(ctx, c, t);
  }

  _tank(ctx, c, t) {
    const L = this._lab;
    drawTank(ctx, c, TANK, L.hot(), t);
    drawFloorPool(ctx, c, TANK);
    drawThermometer(ctx, c, 46, 96, TANK.y + TANK.h - 34, L.temp, L.colK);

    // the hydrogen ions, on their way to the charged beads
    for (const n of L.ions) {
      const k = 1 - n.life / n.max;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s1, 0.3 + 0.55 * k);
      ctx.fill();
    }
    if (L.acidOn) {
      drawNimbu(ctx, c, NIMBU.x, NIMBU.y - 10 * (1 - Math.min(1, L.acid)), NIMBU.r, { t, tilt: -0.2 });
      pill(ctx, c, 'nimbu', NIMBU.x, NIMBU.y + 32, { bg: c.s2, size: 14 });
    }

    drawFold(ctx, c, { x: PROTEIN.x, y: PROTEIN.y, lab: L, t, neighbours: true, beadR: 12 });
    drawDish(ctx, c, { mol: L.mol.st === 'wait' });
    if (L.mol.st !== 'wait') {
      const [mx, my] = L.mol.at(t);
      drawMolecule(ctx, c, mx, my, L.mol.st === 'seat' ? 13 : 11,
        { mood: L.mol.st === 'rest' ? 'squint' : L.mol.st === 'seat' ? 'happy' : 'oh' });
    }

    // the pocket, named
    const pk = Math.max(0, 1 - L.fold * 1.6);
    if (pk > 0.02) {
      pill(ctx, c, 'pocket', 298, 150, { bg: c.labelMuted, size: 14, alpha: pk });
      leader(ctx, 286, 162, PROTEIN.x + MOUTH[0] + 22, PROTEIN.y + MOUTH[1] - 12, c.labelMuted, 0.8 * pk);
    }

    // the result of the last try
    if (this._verdict && this._verdict.k > 0) {
      const p = popChip(this._verdict.k);
      drawMark(ctx, c, 262, 214, 11, this._verdict.ok);
      pill(ctx, c, this._verdict.text, 312, 214, { bg: this._verdict.ok ? c.good : c.bad, size: 15, ...p });
    }
    if (this._found && this._foundK > 0) {
      pill(ctx, c, 'cold again: no refold', 184, 344, { bg: c.accent, size: 15, ...popChip(this._foundK) });
    }
    // the thing to do next, until the learner has done it
    if (!this._dialled && HINT[this.stage]) {
      pill(ctx, c, HINT[this.stage], 184, 300, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _cards(ctx, c) {
    drawCardLines(ctx, c, CARD_STATE, 'the protein', this._state, { titleBg: c.accent });
    const rows = this._log.length
      ? this._log.slice(-4).map((l) => ({ text: l.text, col: l.ok ? c.good : c.bad }))
      : [{ text: 'no tries yet', col: c.labelMuted }];
    drawCardLines(ctx, c, CARD_LOG, 'your tries', rows, { titleBg: c.labelMuted });
  }

  _props(ctx, c, t) {
    drawShelf(ctx, c, 14, W - 14, SHELF_Y);
    const L = this._lab;
    drawPan(ctx, c, PAN.x, PAN.y, PAN.r, { set: L.eggK(), hot: L.hot(), t });
    ctx.save();
    ctx.translate(POT_AT.tx, POT_AT.ty);
    ctx.scale(POT_AT.s, POT_AT.s);
    drawPot(ctx, c, { curdle: milkIn(this._curdle), t });
    ctx.restore();

    const eggSet = L.eggK() > 0.45;
    const milkSet = L.milkK() > 0.55;
    const a = pill(ctx, c, eggSet ? 'egg white: set' : 'egg white: clear', 40, 500,
      { bg: eggSet ? c.good : c.labelMuted, size: 15, align: 'left' });
    const b = pill(ctx, c, milkSet ? 'paneer' : 'milk: clear', W - 40, 500,
      { bg: milkSet ? c.good : c.labelMuted, size: 15, align: 'right' });
    if (this.stage === S_REAL) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'the same protein, real size', (a.x0 + a.w + b.x0) / 2, 500,
        { bg: c.warning, size: 15, ...p });
    }
  }
}
