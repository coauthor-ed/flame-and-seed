/**
 * FoldItGridScene-break-it-labelled - blk-l04-05-04-s04 (explain). The slide's five
 * paragraphs, one at a time, each with the part it names picked out on the same
 * bench the observe scene used.
 *
 * Beats (splitSteps() counts 5):
 *   0 Heat   - the three weak pulls that hold the fold, named; heat to 70 C; the
 *              chain unfolds and the neighbouring chains squeeze it into a mat; cool
 *              it and the tangle is stuck.
 *   1 Acid   - the nimbu instead of the heat: the minus beads are cancelled at
 *              37 C, the plus beads are left with no partner, and the chain
 *              tangles all the same.
 *   2 Lost   - what a denatured protein has not lost: the sequence, every bond, every
 *              atom. What it has lost: its shape, and with it the pocket.
 *   3 Models - one pocket offered two shapes: the one it fits and the one it does
 *              not; the fit bends the piece; the fourth model joins the wall.
 *   4 Same   - the same fourteen beads twice: folded and working, unfolded and idle.
 *
 * Canvas: the chain trembles, comes apart, tangles and stays tangled, and the
 * molecule flies into a pocket or is turned away; labels are tags and card rows.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, popChip, drawWall, drawCard, alpha, darken, lighten, font, rr,
  ProteinLab, Script, Flight, drawTank, drawThermometer, drawFold, drawMolecule, drawDish,
  drawCardLines, drawMark, drawFloorPool, drawNimbu, drawModelPlaque, classInfo,
  restLab, looseLab, TANK, PROTEIN, MOUTH, NIMBU, TIES, N, BEADS, BEAD_R, FITS_UNDER,
} from './FoldItKit.js';

const S_HEAT = 0, S_ACID = 1, S_LOST = 2, S_MODELS = 3, S_SAME = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_HEAT, dwellMs: null }],
  [{ idx: S_ACID, dwellMs: null }],
  [{ idx: S_LOST, dwellMs: null }],
  [{ idx: S_MODELS, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
];

const CARD_A = { x: 362, y: 48, w: 300, h: 122 };
const CARD_B = { x: 362, y: 180, w: 300, h: 140 };
const BAND = { x: 18, y: 336, w: 644, h: 162 };
const PAN_L = { x: 18, y: 56, w: 320, h: 268 };
const PAN_R = { x: 348, y: 56, w: 320, h: 268 };
const PL = { x: 170, y: 168 };
const PR = { x: 500, y: 168 };
const P_FLOOR = 268;
const P_START_Y = 104;
// the kitchen things each route actually makes: heat sets the egg white, and
// it is the nimbu, not the heat, that turns milk to paneer
const MAT_TAGS = { [S_HEAT]: ['egg white', 'the boiled seed'], [S_ACID]: ['paneer'] };
const MAT_LAB = { fold: 1, mat: 1, loose: 0, jig: 0.4, grip: 0, chargeK: () => 1, acid: 0 };
const NOTES = {
  [S_HEAT]: 'the mat',
  [S_ACID]: 'the same mat, another way',
  [S_LOST]: 'what is still there',
  [S_MODELS]: 'the models on the wall',
  [S_SAME]: 'the same protein, twice',
};

export class FoldItGridSceneBreakItLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A folded protein on a bench, one paragraph at a time. First the three weak pulls that hold the fold: oily '
    + 'beads squeezed together, a plus bead with a minus bead, and hydrogen bonds along the backbone. Heat to 70 '
    + 'degrees and the pulls shake apart: the chain unfolds and tangles with its neighbours into a mat, and '
    + 'cooling does not undo that tangle. Then a squeeze of nimbu instead: the charges go at body temperature and '
    + 'the same mat forms. Then what a denatured protein has not lost - its sequence, every peptide bond, every '
    + 'atom - and what it has lost, its shape and the pocket in it. Then one pocket offered two shapes, the one it '
    + 'fits and the one it does not, with Lock and Shape joining the Hill, the Tug-of-War and the Crowd on the '
    + 'wall. Last, the same fourteen beads twice: folded and working, unfolded and doing nothing.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run it again' },
    { type: 'button', id: 'heat', label: 'Heat to 70 C' },
    { type: 'button', id: 'nimbu', label: 'Add nimbu' },
    { type: 'button', id: 'try', label: 'Try the fit' },
    { type: 'button', id: 'offer', label: 'Offer the other shape' },
  ];

  constructor(container, config) {
    super(container, config);
    this._lab = new ProteinLab();
    this._rowK = [0, 0, 0];
    this._rowShow = [0, 0, 0];
    this._noteK = [0, 0, 0];
    this._noteShow = [0, 0, 0];
    this._verdict = null;
    this._verdictK = 0;
    this._swap = false;
    this._wallK = 0;
    this._fl = new Flight({ floor: P_FLOOR });
    this._fr = new Flight({ floor: P_FLOOR });
    this._fl.onArrive = () => this._fl.land(this._flFits() ? 'seat' : 'fall');
    this._fr.onArrive = () => this._fr.land(this._frFits() ? 'seat' : 'fall');
    this._script = new Script([]);
  }

  // -- the three rows the right card carries, one set per paragraph -----------

  _rows() {
    const c = this.colors;
    const L = this._lab;
    if (this.stage === S_HEAT) {
      const broken = L.fold > FITS_UNDER;
      return TIES.map((tie) => ({
        text: tie.label, swatch: tie.col, mark: broken ? false : null,
        col: broken ? c.bad : c.label,
      }));
    }
    if (this.stage === S_ACID) {
      const gone = L.acid > 0.4;
      return [
        { text: 'minus beads: cancelled', col: gone ? c.bad : c.label, mark: gone },
        { text: 'plus beads: no partner', col: gone ? c.bad : c.label, mark: gone },
        { text: '37 C: it lets go anyway', col: c.warning, mark: L.fold > FITS_UNDER ? true : null },
      ];
    }
    return [
      { text: 'the sequence', col: c.good, mark: this._rowK[0] > 0.5 ? true : null },
      { text: 'every peptide bond', col: c.good, mark: this._rowK[1] > 0.5 ? true : null },
      { text: 'every atom', col: c.good, mark: this._rowK[2] > 0.5 ? true : null },
    ];
  }

  _stateRows() {
    const c = this.colors;
    const L = this._lab;
    return [
      { text: `fold: ${L.foldWord()}`, col: L.fold > FITS_UNDER ? c.bad : L.loose > 0.2 ? c.warning : c.good },
      { text: `pocket: ${L.fitsNow === null ? 'untried' : L.fitsNow ? 'fits' : 'no fit'}`,
        col: L.fitsNow === null ? c.labelMuted : L.fitsNow ? c.good : c.bad },
      { text: `charges: ${L.acid > 0.4 ? 'gone' : 'paired'}`, col: L.acid > 0.4 ? c.bad : c.good },
    ];
  }

  _bandText() {
    const c = this.colors;
    if (this.stage === S_HEAT) {
      return [
        { text: 'cool it: the tangle is stuck', col: this._noteK[0] > 0.5 ? c.warning : c.labelMuted },
        { text: 'the old fold: not found again', col: this._noteK[1] > 0.5 ? c.bad : c.labelMuted,
          mark: this._noteK[2] > 0.5 ? false : null },
      ];
    }
    return [
      { text: 'at 37 C: no heat needed', col: c.s1 },
      { text: 'the charges: gone', col: this._noteK[0] > 0.5 ? c.bad : c.labelMuted,
        mark: this._noteK[0] > 0.5 ? false : null },
    ];
  }

  // -- beats -------------------------------------------------------------------

  enter(stage) {
    this._lab.reset();
    this._rowK = [0, 0, 0];
    this._rowShow = [0, 0, 0];
    this._noteK = [0, 0, 0];
    this._noteShow = [0, 0, 0];
    this._verdict = null;
    this._verdictK = 0;
    this._wallK = 0;
    this._swap = false;
    if (stage === S_LOST) {
      // the protein is already denatured when this beat is reached: opened out,
      // but not tangled - this beat is about the shape alone
      this._lab.fold = 1;
      this._lab.matAllowed = false;
      this._lab.grip = 0;
      this._lab.mol.put(296, 258, 'rest');
    }
    if (stage === S_MODELS || stage === S_SAME) {
      this._fl.put(PL.x + MOUTH[0], PL.y + MOUTH[1], 'seat');
      this._fr.put(PR.x + 40, P_FLOOR, 'rest');
    }
    const acts = {
      [S_HEAT]: [
        { at: 1.0, do: () => this._lab.setTemp(70) },
        { at: 5.0, do: () => { this._noteShow[0] = 1; this._lab.cool(); } },
        { at: 6.4, do: () => { this._noteShow[1] = 1; this._noteShow[2] = 1; this._lab.tryFit(); } },
      ],
      [S_ACID]: [
        { at: 0.8, do: () => { this._noteShow[0] = 1; this._lab.addNimbu(); } },
        { at: 4.4, do: () => this._lab.tryFit() },
      ],
      [S_LOST]: [
        { at: 0.5, do: () => { this._rowShow[0] = 1; } },
        { at: 1.3, do: () => { this._rowShow[1] = 1; } },
        { at: 2.1, do: () => { this._rowShow[2] = 1; } },
        { at: 3.0, do: () => this._lab.tryFit() },
      ],
      [S_MODELS]: [
        { at: 0.7, do: () => { this._wallK = 0.001; this.celebrate(W / 2, 300); } },
        { at: 1.4, do: () => this._offerBoth() },
      ],
      [S_SAME]: [
        { at: 0.9, do: () => this._offerBoth() },
      ],
    }[stage] || [];
    this._script = new Script(acts, this.age);
  }

  // -- the two molecules of the comparison beats -------------------------------

  _flFits() { return !this._swap; }
  _frFits() { return this._swap; }
  _lobes() { return this._swap ? 4 : 3; }
  _rlobes() { return this._swap ? 3 : 4; }

  _offerBoth() {
    this._fl.begin(PL.x + MOUTH[0], P_START_Y, PL.x + MOUTH[0], PL.y + MOUTH[1]);
    this._fr.begin(PR.x + MOUTH[0], P_START_Y, PR.x + MOUTH[0], PR.y + MOUTH[1]);
  }

  // -- controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_MODELS) return id !== 'offer';
    return id === 'offer';
  }

  isControlDisabled(id) { return id === 'try' && this._lab.mol.st === 'fly'; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this.enter(this.stage);
    else if (id === 'heat') this._lab.setTemp(70);
    else if (id === 'nimbu') this._lab.addNimbu();
    else if (id === 'try') this._lab.tryFit();
    else if (id === 'offer') { this._swap = !this._swap; this._offerBoth(); }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_MODELS) return;
    for (const f of [this._fl, this._fr]) {
      const [x, y] = f.at(this.clock);
      if (Math.hypot(p.x - x, p.y - y) < 32) {
        this._swap = !this._swap;
        this._offerBoth();
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- the tick -----------------------------------------------------------------

  update(d) {
    this._script.step(this.age);
    for (const e of this._lab.step(d)) {
      if (e === 'grip' || e === 'reject') {
        this._verdict = { text: e === 'grip' ? 'fits' : 'no fit', ok: e === 'grip' };
        this._verdictK = 0;
      }
    }
    this._fl.step(d);
    this._fr.step(d);
    for (let i = 0; i < 3; i++) {
      if (this._rowShow[i]) this._rowK[i] = Math.min(1, this._rowK[i] + d / 0.35);
      if (this._noteShow[i]) this._noteK[i] = Math.min(1, this._noteK[i] + d / 0.35);
    }
    if (this._wallK > 0) this._wallK = Math.min(1, this._wallK + d / 0.5);
    this._verdictK = Math.min(1, this._verdictK + d / 0.35);
  }

  busy() {
    return this._lab.moving() || this._fl.moving() || this._fr.moving() || !this._script.done;
  }

  // -- the frame ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_MODELS || this.stage === S_SAME) this._panels(ctx, c, t);
    else {
      this._bench(ctx, c, t);
      drawCardLines(ctx, c, CARD_A, 'the protein', this._stateRows(), { titleBg: c.accent });
      drawCardLines(ctx, c, CARD_B, this._cardTitle(), this._rows(), { titleBg: c.labelMuted });
    }
    this._band(ctx, c, t);
  }

  _cardTitle() {
    if (this.stage === S_HEAT) return 'what held the fold';
    if (this.stage === S_ACID) return 'what the acid changed';
    return 'what is still there';
  }

  _bench(ctx, c, t) {
    const L = this._lab;
    drawTank(ctx, c, TANK, L.hot(), t);
    drawFloorPool(ctx, c, TANK);
    drawThermometer(ctx, c, 46, 96, TANK.y + TANK.h - 34, L.temp, L.colK);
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
    drawFold(ctx, c, {
      x: PROTEIN.x, y: PROTEIN.y, lab: L, t, beadR: BEAD_R,
      ties: this.stage === S_HEAT, neighbours: this.stage === S_HEAT,
    });
    drawDish(ctx, c, { mol: L.mol.st === 'wait' });
    if (L.mol.st !== 'wait') {
      const [mx, my] = L.mol.at(t);
      drawMolecule(ctx, c, mx, my, L.mol.st === 'seat' ? 13 : 11,
        { mood: L.mol.st === 'rest' ? 'squint' : L.mol.st === 'seat' ? 'happy' : 'oh' });
    }
    if (this.stage === S_ACID) {
      const p = popAt(this.age, 1.0);
      if (p) pill(ctx, c, 'the same result', 184, 302, { bg: c.broth, size: 15, ...p });
    }
    if (this.stage === S_LOST) {
      const p = popAt(this.age, 2.6);
      if (p) pill(ctx, c, 'denatured', 184, 302, { bg: c.warning, size: 15, ...p });
    }
    if (this._verdict) {
      drawMark(ctx, c, 262, 214, 11, this._verdict.ok);
      pill(ctx, c, this._verdict.text, 312, 214,
        { bg: this._verdict.ok ? c.good : c.bad, size: 15, ...popChip(this._verdictK) });
    }
  }

  _panels(ctx, c, t) {
    const same = this.stage === S_SAME;
    const rows = [
      { box: PAN_L, at: PL, lab: restLab(), f: this._fl, lobes: this._lobes() },
      { box: PAN_R, at: PR, lab: same ? looseLab() : restLab(), f: this._fr, lobes: this._rlobes() },
    ];
    for (const r of rows) {
      drawCard(ctx, c, r.box.x, r.box.y, r.box.w, r.box.h);
      ellipseFloor(ctx, c, r.box.x + r.box.w / 2, P_FLOOR);
      drawFold(ctx, c, {
        x: r.at.x, y: r.at.y, lab: r.lab, t, beadR: 11, gripK: r.f.st === 'seat' ? 1 : 0,
      });
      const [mx, my] = r.f.at(t);
      drawMolecule(ctx, c, mx, my, r.f.st === 'seat' ? 12 : 10,
        { lobes: r.lobes, mood: r.f.st === 'rest' ? 'squint' : r.f.st === 'seat' ? 'happy' : 'oh' });
    }
    pill(ctx, c, same ? 'folded: it grips' : 'the shape it fits', PAN_L.x + PAN_L.w / 2, 74,
      { bg: c.labelMuted, size: 14 });
    pill(ctx, c, same ? 'unfolded: no pocket' : 'the other shape', PAN_R.x + PAN_R.w / 2, 74,
      { bg: c.labelMuted, size: 14 });
    for (const [box, f] of [[PAN_L, this._fl], [PAN_R, this._fr]]) {
      const seated = f.st === 'seat';
      drawMark(ctx, c, box.x + 40, 300, 11, seated);
      pill(ctx, c, seated ? 'fits' : 'no fit', box.x + 130, 300, { bg: seated ? c.good : c.bad, size: 15 });
    }
  }

  _band(ctx, c, t) {
    if (this.stage === S_HEAT || this.stage === S_ACID) {
      drawCard(ctx, c, BAND.x, BAND.y, BAND.w, BAND.h);
      pill(ctx, c, NOTES[this.stage], BAND.x + 8, BAND.y, { bg: c.accent, size: 14, align: 'left' });
      this._matTag(ctx, c, t);
      this._bandRows(ctx, c, this._bandText());
    } else {
      drawCard(ctx, c, BAND.x, BAND.y, BAND.w, BAND.h);
      pill(ctx, c, NOTES[this.stage], BAND.x + 8, BAND.y, { bg: c.accent, size: 14, align: 'left' });
      if (this.stage === S_LOST) this._beadStrip(ctx, c, t);
      else if (this.stage === S_MODELS) this._wall(ctx, c, t);
      else this._sameRow(ctx, c);
    }
  }

  /** A small mat, and the things in the kitchen that this route makes. */
  _matTag(ctx, c, t) {
    drawFold(ctx, c, { x: 74, y: BAND.y + 64, lab: MAT_LAB, t, beadR: 7, s: 0.44 });
    pill(ctx, c, 'the mat', 74, BAND.y + 126, { bg: c.broth, size: 14 });
    let px = 132;
    for (const tag of MAT_TAGS[this.stage] ?? []) {
      px += pill(ctx, c, tag, px, BAND.y + 40, { bg: c.labelMuted, size: 14, align: 'left' }).w + 10;
    }
  }

  _bandRows(ctx, c, rows) {
    rows.forEach((row, i) => {
      const y = BAND.y + 78 + i * 38;
      ctx.font = font(c, 700, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = row.col;
      ctx.fillText(row.text, 132, y);
      if (row.mark != null) drawMark(ctx, c, BAND.x + BAND.w - 24, y, 9, row.mark);
    });
  }

  /** The sequence, all fourteen of them, with the one-letter codes underneath. */
  _beadStrip(ctx, c, t) {
    if (!popAt(this.age, 0.2)) return;
    const dx = 40, y = BAND.y + 50, x0 = W / 2 - ((N - 1) * dx) / 2;
    for (let i = 0; i < N; i++) {
      const b = BEADS[i];
      const col = c[classInfo(b.cls).col];
      rr(ctx, x0 + i * dx - 13, y - 13 + 3, 26, 26, 8);
      ctx.fillStyle = darken(col, 0.32);
      ctx.fill();
      rr(ctx, x0 + i * dx - 13, y - 13, 26, 26, 8);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x0 + i * dx - 5, y - 6, 4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.5);
      ctx.fill();
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(b.code, x0 + i * dx, y + 26);
    }
    let px = BAND.x + 20;
    for (const txt of ['the sequence: intact', 'every bond: intact']) {
      px += pill(ctx, c, txt, px, BAND.y + 108, { bg: c.good, size: 14, align: 'left' }).w + 10;
    }
    px = BAND.x + 20;
    for (const [txt, col] of [['atoms: all present', c.good], ['shape: lost', c.bad], ['pocket: no fit', c.bad]]) {
      px += pill(ctx, c, txt, px, BAND.y + 140, { bg: col, size: 14, align: 'left' }).w + 10;
    }
    void t;
  }

  /** The four models on the kitchen wall; the fourth arrives on this beat. */
  _wall(ctx, c, t) {
    const names = [
      { kind: 'hill', name: 'the Hill' },
      { kind: 'tug', name: 'the Tug-of-War' },
      { kind: 'crowd', name: 'the Crowd' },
      { kind: 'lock', name: 'Lock and Shape' },
    ];
    const w = 148, h = 74, gap = (BAND.w - 24 - names.length * w) / (names.length - 1);
    names.forEach((n, i) => {
      const x = BAND.x + 12 + i * (w + gap);
      drawModelPlaque(ctx, c, x, BAND.y + 24, w, h, n.kind, n.name, i === 3 ? this._wallK : 1);
    });
    if (this._wallK >= 1) {
      const p = popAt(this.age, 2.0);
      if (p) pill(ctx, c, 'a fit can bend the piece', W / 2, BAND.y + BAND.h - 16,
        { bg: c.accent, size: 15, ...p });
    }
    void t;
  }

  /** The same fourteen beads, twice, and the two verdicts under them. */
  _sameRow(ctx, c) {
    const pairs = [['same atoms', true], ['same bonds', true], ['no shape', false], ['nothing done', false]];
    let px = BAND.x + 24;
    for (const [txt, ok] of pairs) {
      drawMark(ctx, c, px + 10, BAND.y + 52, 10, ok);
      px += 26;
      px += pill(ctx, c, txt, px, BAND.y + 52, { bg: ok ? c.good : c.bad, size: 15, align: 'left' }).w + 26;
    }
    const p = popAt(this.age, 1.2);
    if (p) pill(ctx, c, 'denatured: same atoms, no shape', W / 2, BAND.y + 112,
      { bg: c.warning, size: 15, ...p });
  }
}

/** The pool a rejected molecule lands in, under each comparison panel. */
function ellipseFloor(ctx, c, cx, y) {
  ctx.beginPath();
  ctx.ellipse(cx, y, 76, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.glass, 0.18);
  ctx.fill();
}
