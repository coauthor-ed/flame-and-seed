/**
 * BuildABatteryScene (preset: no-water) - blk-l03-09-01-s05 (what-if). Kabir's
 * cell with the liquid poured out: the wire, the two strips and nothing else. The
 * dial puts the salt water back. OFF the electrons run down the wire and pile up on
 * the copper strip with nothing there to take them, and the zinc does not dissolve;
 * ON the liquid pours in, the ions close the loop and the lamp comes on.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the drained cell, the electrons piling up, and the question to commit
 *              to first. Every control is hidden.
 *   1 run   - the "Salt water: ON" dial. ON pours the liquid in and lights the lamp;
 *              OFF drains it and the pile comes back.
 *   2 nails - the result stays on screen; wire for electrons, liquid for ions.
 *
 * Canvas: the pour, the pile-up and the current are all motion, so canvas. The
 * labels are chips and Kabir's own notebook line, nothing more.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader } from '../shared/StoryKit.js';
import { Cell, L, drawCell, drawChipRow, brightWord, brightCol, liquidShort, liquidCol } from './BatteryKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

export class BuildABatterySceneNoWater extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s cell with the liquid poured out: two strips and a wire through a lamp, and no liquid. The electrons ' +
    'run down the wire and pile up on the copper strip, because nothing in there can take them, and the zinc does ' +
    'not dissolve, so the lamp stays dark. Predicting first, then turning the salt water dial on: the liquid pours ' +
    'in, the ions in it carry the other half of the loop, the pile disperses and the lamp comes on. A battery needs ' +
    'both a wire, for the electrons, and a liquid, for the ions.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Salt water: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Salt water: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new Cell();
    this._hold = 0;
    this._pop = 0;
    this._litAt = -1;
  }

  enter(stage) {
    const nails = stage === S_NAILS;
    this.mode = nails ? 'on' : 'off';
    this._dialled = nails;
    this._cell.reset({ liquid: nails ? 'salt' : 'none', wire: 'on', open: nails, wet: nails ? 1 : 0 });
    this._cell.wetTarget = nails ? 1 : 0;
    this._hold = 0.6;
    this._pop = 0;
    this._litAt = -1;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      const wet = id === 'on' ? 1 : 0;
      this._cell.liquid = 'salt';
      this._cell.wetTarget = wet;
      this._cell.open = true;
      this._cell.trial();
      this._pop = 0;
    }
    this.requestUiUpdate?.();
  }

  _pouring() {
    const cell = this._cell;
    return cell.wetTarget != null && Math.abs(cell.wet - cell.wetTarget) > 0.001;
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (p.y > L.card.y) { this._cell.open = !this._cell.open; this.requestUiUpdate?.(); }
  }

  update(d) {
    if (this._hold > 0) {
      this._hold -= d;
      if (this._hold <= 0) { this._hold = 0; this._cell.trial(); }
    }
    this._cell.step(d);
    if (this._litAt < 0 && this._dialled && this._cell.bright > 0.15) {
      this._litAt = 0;                       // the moment the liquid makes the loop whole
      this.celebrate(L.ledX, 96, 28);
    }
    if (this._pop < 5) this._pop += d;
    if (this._litAt >= 0 && this._litAt < 3) this._litAt += d;
  }

  busy() {
    const o = this._cell.openT;
    return this._cell.running || this._hold > 0 || this._pouring() || (o > 0 && o < 1);
  }

  draw(ctx, c, t) {
    const cell = this._cell;
    const st = this.stage;
    drawCell(ctx, c, cell, t);

    const dry = cell.wet < 0.5;
    const items = [];
    const say = (text, bg, at, pulse) => {
      const q = popAt(this._pop, at);
      if (q) items.push({ text, bg, pop: q, pulse });
    };
    if (st === S_SETUP) {
      say('"batteries are wet inside"', c.raised, 0.5);
      say('predict: does the lamp come on?', c.accent, 1.6, true);
    } else if (st === S_RUN) {
      if (!this._dialled) say('turn the dial', c.accent, 0.2, true);
      else if (this._pouring()) say(cell.wetTarget > cell.wet ? 'pouring' : 'draining', c.accent, 0.1, true);
      else if (cell.bright > 0.15) say('ions close the loop', c.good, 0.3);
      else say('nothing takes them', c.bad, 0.3);
    } else {
      if (this._litAt >= 0) say('a battery needs both', c.good, 0.3);
      say('wire: for electrons', c.warning, 1.2);
      say('liquid: for ions', c.water, 2.0);
    }
    if (st !== S_SETUP && st !== S_NAILS) {
      say(`lamp: ${brightWord(cell.bright)}`, brightCol(c, cell.bright), 0.1);
    }
    drawChipRow(ctx, c, items, L.row1, { text: liquidShort(cell.liquid), bg: liquidCol(c, cell.liquid) }, t);

    // what the pile is, named where it happens
    if (dry && cell.stuckN > 3) {
      const [px, py] = cell.pileAt();
      pill(ctx, c, 'pile-up', 600, 104, { bg: c.bad, size: 14 });
      leader(ctx, 552, 104, px + 12, py, c.bad, 0.8);
    } else if (dry) {
      pill(ctx, c, 'nothing takes them', 340, 288, { bg: c.bad, size: 15 });
    }
    if (st === S_NAILS && this._litAt >= 0) {
      const q = popAt(this._litAt, 0.2);
      if (q) pill(ctx, c, 'salt water, and it lights', 340, 288, { bg: c.good, size: 15, ...q });
    }
    // the half of the loop the liquid is carrying, shown while it pours
    if (!dry && !this._pouring() && cell.bright > 0.15 && st !== S_NAILS) {
      const q = popAt(this._pop, 0.5);
      if (q) pill(ctx, c, 'ions carry the other half', 340, 288, { bg: c.water, size: 15, ...q });
    }
  }
}
