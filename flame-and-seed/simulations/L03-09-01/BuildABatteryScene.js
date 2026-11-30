/**
 * BuildABatteryScene - blk-l03-09-01-s02 (observe). The cell Ajji and Kabir build
 * on the shelf under the stairs: two metal strips in a beaker, a wire over the top
 * through a lamp, and a cut-away that magnifies the strip surfaces a hundred
 * million times so the electrons and the ions can be watched.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens     - the card: real-sized strips, a cut-away a hundred million times
 *                closer, electrons as blue dots, a lamp that grades the push.
 *   1 Build    - the strips stand in the glass and the wire is not connected.
 *                The learner picks the two metals, joins the wire and watches a trial.
 *   2 Cut-away - open the cut-away; the zinc, the copper, the wire and the water,
 *                each named, with the trial on the record.
 *   3 Swap     - magnesium on the left (brighter), then iron, then copper on both
 *                sides, which is nothing at all.
 *   4 Nimbu    - the beaker swapped for a nimbu: less current, a fainter lamp.
 *
 * The three facts the slide is after - a difference of metals makes a current,
 * the same metal twice makes none, and a higher metal on the ladder makes more -
 * are tracked as they are found. All three found is the celebration.
 *
 * Canvas: electrons running the wire, ions drifting to each strip, bubbles off the
 * copper and a lid sliding off the cut-away are all motion, so canvas. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { popAt, mix } from '../shared/StoryKit.js';
import {
  Cell, L, drawCell, drawChipRow, brightWord, brightCol,
  metalSym, liquidShort, liquidCol,
} from './BatteryKit.js';

const S_LENS = 0, S_BUILD = 1, S_CUT = 2, S_SWAP = 3, S_NIMBU = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BUILD, dwellMs: null }],
  [{ idx: S_CUT, dwellMs: null }],
  [{ idx: S_SWAP, dwellMs: null }],
  [{ idx: S_NIMBU, dwellMs: null }],
];

export class BuildABatteryScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Two metal strips stand in a beaker with a wire over the top through a lamp. The lamp is a meter for the size of ' +
    'the gap between the two metals, not a bulb that really lights: a real red LED would need about 2 volts, and a ' +
    'zinc and copper cell pushes only 1.1. Connect a zinc and a copper strip and the lamp lights and electrons run ' +
    'along the wire while ions drift to each strip. Open the cut-away to watch a zinc atom give up two electrons and ' +
    'dissolve, and something at the copper take them and give off gas. Magnesium makes the lamp burn brighter than ' +
    'zinc, iron fainter, and copper on both sides gives nothing at all. A nimbu in place of the beaker gives a fainter ' +
    'light still.';

  static CONTROLS = [
    { type: 'select', id: 'left', label: 'Left strip:', options: [
      { value: 'zinc', label: 'zinc' }, { value: 'magnesium', label: 'magnesium' },
      { value: 'iron', label: 'iron' }, { value: 'copper', label: 'copper' },
    ] },
    { type: 'select', id: 'right', label: 'Right strip:', options: [
      { value: 'copper', label: 'copper' }, { value: 'zinc', label: 'zinc' },
      { value: 'iron', label: 'iron' }, { value: 'magnesium', label: 'magnesium' },
    ] },
    { type: 'select', id: 'liquid', label: 'Liquid:', options: [
      { value: 'salt', label: 'salt water' }, { value: 'vinegar', label: 'vinegar' },
      { value: 'nimbu', label: 'nimbu' },
    ] },
    { type: 'select', id: 'wire', label: 'Wire:', options: [
      { value: 'on', label: 'connected' }, { value: 'cut', label: 'cut' },
    ] },
    { type: 'button', id: 'run', label: 'Watch a trial' },
    { type: 'button', id: 'cut', label: 'Open the cut-away' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new Cell();
    this._trials = [];
    this._found = { lit: false, same: false, steep: false };
    this._verdictAge = -1;
    this._hold = 0;
  }

  // -- The Lens card ---------------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.moveTo(x - 18, y + 8); g.lineTo(x - 18, y - 4);
        g.lineTo(x + 18, y - 4); g.lineTo(x + 18, y + 8);
        g.strokeStyle = c.labelMuted; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
        g.beginPath(); g.moveTo(x - 10, y + 8); g.lineTo(x - 10, y + 2);
        g.moveTo(x, y + 8); g.lineTo(x, y + 2); g.moveTo(x + 10, y + 8); g.lineTo(x + 10, y + 2);
        g.stroke();
      }, text: 'strips and beaker: real size' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2);
        g.fillStyle = mix(c.bgSurface, c.accent, 0.35); g.fill();
        g.beginPath(); g.arc(x, y + 3, 6, 0, Math.PI * 2);
        g.fillStyle = c.s1; g.fill();
      }, text: 'cut-away: 100 million \u00d7 closer' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 6, y, 5, 0, Math.PI * 2);
        g.fillStyle = c.s1; g.fill();
        g.beginPath(); g.arc(x + 7, y + 3, 5, 0, Math.PI * 2);
        g.fillStyle = c.s3; g.fill();
      }, text: 'electrons and ions: dots', sub: 'neither one is a dot' },
    ];
  }

  // -- Stages ------------------------------------------------------------------------------

  enter(stage) {
    const cell = this._cell;
    let hold = 0;
    if (stage === S_LENS || stage === S_BUILD) cell.reset({ wire: 'cut', open: false });
    else if (stage === S_CUT) { cell.reset({ open: true }); hold = 0.7; }
    else if (stage === S_SWAP) { cell.reset({ left: 'magnesium', open: true }); hold = 0.7; }
    else { cell.reset({ liquid: 'nimbu', open: true }); hold = 0.7; }
    this._hold = hold;
    this._trials = [];
    this._found = { lit: false, same: false, steep: false };
    this._verdictAge = -1;
    this._wired = stage !== S_LENS && stage !== S_BUILD;
  }

  // -- Controls ----------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'cut') return this.stage < S_CUT;
    return false;
  }
  // a change restarts the trial, so the bar is never locked: the slide asks for
  // magnesium, then iron, then copper, one after the other
  isControlDisabled() { return false; }
  getControlValue(id) {
    const cell = this._cell;
    if (id === 'left') return cell.left;
    if (id === 'right') return cell.right;
    if (id === 'liquid') return cell.liquid;
    if (id === 'wire') return cell.wire;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const cell = this._cell;
    if (id === 'left') cell.left = value;
    else if (id === 'right') cell.right = value;
    else if (id === 'liquid') { cell.liquid = value; cell.wet = 1; }
    else if (id === 'wire') cell.wire = value;
    else if (id === 'cut') cell.toggleOpen();
    this._hold = 0;
    cell.trial();
    if (id === 'wire') this._wired = value === 'on';
    this.requestUiUpdate?.();
  }

  // -- Taps on the bench ------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._cell.running) return;
    const cell = this._cell;
    if (p.y > L.card.y) { cell.toggleOpen(); cell.trial(); this.requestUiUpdate?.(); return; }
    if (Math.hypot(p.x - L.ledX, p.y - (L.ledY - 6)) < 34) { cell.trial(); return; }
    if (Math.abs(p.x - L.leftX) < 46 && p.y > L.stripTop - 12 && p.y < L.stripBot + 12) {
      const l = cell.left; cell.left = cell.right; cell.right = l; cell.trial(); this.requestUiUpdate?.();
    } else if (Math.abs(p.x - L.rightX) < 46 && p.y > L.stripTop - 12 && p.y < L.stripBot + 12) {
      const l = cell.left; cell.left = cell.right; cell.right = l; cell.trial(); this.requestUiUpdate?.();
    }
  }

  // -- The model --------------------------------------------------------------------------

  update(d) {
    if (this._hold > 0) {
      this._hold -= d;
      if (this._hold <= 0) { this._hold = 0; this._cell.trial(); }
    }
    if (this._cell.step(d) === 'end') this._record();
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  /** A trial has finished: write it on the record, and see whether it settles a question. */
  _record() {
    const cell = this._cell;
    const b = cell.bright;
    this._trials.push({ a: metalSym(cell.left), b: metalSym(cell.right), word: brightWord(b), col: brightCol(this.colors, b) });
    if (this._trials.length > 4) this._trials.shift();
    if (b > 0.15) this._found.lit = true;
    if (cell.left === cell.right) this._found.same = true;
    if (cell.anode === 'magnesium' && b > 0.55) this._found.steep = true;
    if (this._verdictAge < 0 && this._found.lit && this._found.same && this._found.steep) {
      this._verdictAge = 0;
      this._cell.tags = false;
      this.celebrate(L.ledX, 96, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    const o = this._cell.openT;
    return this._cell.running || this._hold > 0 || (o > 0 && o < 1);
  }

  // -- The picture ------------------------------------------------------------------------

  draw(ctx, c, t) {
    const cell = this._cell;
    drawCell(ctx, c, cell, t);
    const st = this.stage;
    const items = [];
    if (this._verdictAge >= 0) {
      const q = popAt(this._verdictAge, 0);
      if (q) items.push({ text: 'a battery is a difference', bg: c.good, size: 15, pop: q });
    } else if (st === S_BUILD && !this._wired) items.push({ text: 'zinc + copper, then the wire', bg: c.accent, pulse: true });
    else if (st === S_CUT && !cell.open) items.push({ text: 'open the cut-away', bg: c.accent, pulse: true });
    else if (st === S_SWAP && cell.left === cell.right) items.push({ text: 'same metal twice: nothing', bg: c.bad });
    else if (st === S_SWAP && this._trials.length < 2) items.push({ text: 'swap the left strip', bg: c.accent, pulse: true });
    else if (st === S_NIMBU && this._trials.length < 1) items.push({ text: 'nimbu in the liquid', bg: c.accent, pulse: true });
    else if (cell.wire === 'cut' && st !== S_LENS) items.push({ text: 'no wire: no path', bg: c.bad });
    for (const tr of this._trials) items.push({ text: `${tr.a}+${tr.b} ${tr.word}`, bg: tr.col });
    drawChipRow(ctx, c, items, L.row1, { text: liquidShort(cell.liquid), bg: liquidCol(c, cell.liquid) }, t);
  }
}
