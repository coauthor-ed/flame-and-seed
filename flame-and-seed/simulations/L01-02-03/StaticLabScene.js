import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf } from '../shared/StoryKit.js';
import { LAB_IDS, LAB_ITEMS, StaticLabModel, drawStaticRecord, drawCharge, drawLabBackdrop } from './StaticLabKit.js';

const S_LENS = 0, S_SHELF = 1, S_WORK = 2, S_RULE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SHELF, dwellMs: null }],
  [{ idx: S_WORK, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
];

export class StaticLabScene extends StoryScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Six hanging objects are tested in a static lab. Rubbed balloons, combs and silk push each other away, a rubbed glass rod pulls toward them, an unrubbed object gives only a small tug, and two unrubbed objects do nothing at all. The learner tests pairs and finds the rule.';
  static CONTROLS = [
    { type: 'select', id: 'first', label: 'First:', options: LAB_IDS.map((id) => ({ value: id, label: LAB_ITEMS[id].name })) },
    { type: 'select', id: 'second', label: 'Second:', options: LAB_IDS.map((id) => ({ value: id, label: LAB_ITEMS[id].name })) },
    { type: 'button', id: 'bring', label: 'Bring together' },
    { type: 'button', id: 'rub', label: 'Rub more' },
  ];

  constructor(container, config) {
    super(container, config);
    this._model = new StaticLabModel();
    this._celebrated = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 20, y - 16);
          g.lineTo(x + 20, y - 16);
          g.lineTo(x + 20, y + 16);
          g.lineTo(x - 20, y + 16);
          g.closePath();
          g.strokeStyle = c.wood;
          g.lineWidth = 3;
          g.stroke();
          g.beginPath();
          g.moveTo(x, y - 16);
          g.lineTo(x, y + 7);
          g.stroke();
        },
        text: 'objects: real size',
      },
      {
        icon: (g, x, y) => {
          drawCharge(g, c, x - 10, y, 9, 1);
          drawCharge(g, c, x + 10, y, 9, -1);
        },
        text: 'charges drawn as marks',
        sub: 'you cannot see charge',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 22, y - 20);
          g.lineTo(x, y + 18);
          g.strokeStyle = c.wood;
          g.lineWidth = 4;
          g.stroke();
        },
        text: 'threads: stiffer',
      },
    ];
  }

  enter() {
    this._model.reset();
    this._celebrated = false;
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled(id) {
    if (this._model.busy) return true;
    if (id === 'bring') return !this._model.canBring();
    if (id === 'rub') {
      const first = this._model.selected[0];
      return !first || !LAB_ITEMS[first].rubbed;
    }
    return false;
  }
  getControlValue(id) {
    if (id === 'first') return this._model.selected[0] ?? '';
    if (id === 'second') return this._model.selected[1] ?? '';
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'first') this._model.setSelection(0, value);
    else if (id === 'second') this._model.setSelection(1, value);
    else if (id === 'bring') this._model.bring();
    else if (id === 'rub') this._model.rub();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._model.busy) return;
    const id = this._model.hit(p);
    if (id) this._model.choose(id);
  }

  update(d) {
    const ended = this._model.advance(d);
    if (ended && this._model.complete && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(340, 250, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._model.busy; }

  draw(ctx, c, t) {
    drawLabBackdrop(ctx, c, t);
    drawShelf(ctx, c, 18, 662, 292);
    this._model.draw(ctx, c, t, { revealAge: this.stage === S_LENS ? 0 : this.age, showCharge: true });
    if (this.stage === S_LENS) return;
    const q = popAt(this.age, 0.25);
    if (q) {
      if (this.stage === S_SHELF) pill(ctx, c, 'six things on threads', 340, 30, { bg: c.labelMuted, size: 15, ...q });
      if (this.stage === S_WORK) pill(ctx, c, 'what changes?', 340, 30, { bg: c.warning, size: 15, ...q });
      if (this.stage === S_RULE) pill(ctx, c, 'write your rule', 340, 30, { bg: c.accent, size: 15, ...q });
    }
    drawStaticRecord(ctx, c, this._model, this.stage, t);
  }
}
