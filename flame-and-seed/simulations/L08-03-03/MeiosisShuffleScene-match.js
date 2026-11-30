/**
 * MeiosisShuffleScene-match - blk-l08-03-03-s02 (observe). Mendel's crosses
 * on the left, the chromosomes that make those numbers on the right: run one
 * parent's meiosis, then the other's, let the gametes meet at random on a
 * Punnett board, and count the children.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - the two halves of the picture, and what each one leaves out.
 *   1 TtTt   - one pair separates; the count comes out 3 : 1.
 *   2 TtRr   - T and R on separate pairs line up on their own; 9 : 3 : 3 : 1.
 *   3 Linked - T and R on one pair: close (bundled, 3 : 1) or far with crossing
 *              over, where the ratio lands between the two.
 *
 * Canvas: the pairs slide together and apart, the gametes pop onto their shelf
 * and the zygotes fill the board one at a time. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawWall, drawCard,
  CASES, LAYOUT, ShuffleRig, drawCrossPanel, drawCellPanel, recombinantNote,
} from './MeiosisShuffleKit.js';

const S_LENS = 0, S_ONE = 1, S_TWO = 2, S_LINK = 3;
const BEAT_CROSS = { [S_ONE]: 'one', [S_TWO]: 'two', [S_LINK]: 'bundled' };
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_LINK, dwellMs: null }],
];

const OPTIONS = [
  { value: 'one', label: 'Tt \u00d7 Tt' },
  { value: 'two', label: 'TtRr: T and R on separate pairs' },
  { value: 'bundled', label: 'TtRr: T and R on one pair, close' },
  { value: 'far', label: 'TtRr: T and R far apart, crossing over' },
];

export class MeiosisShuffleSceneMatch extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'On the left a Punnett board, on the right a cell running meiosis. Run the meiosis of two parents, watch each ' +
    'homologous pair line up at random and separate, then let the gametes meet at random. Tt crossed with Tt gives ' +
    'twelve children with T and four without, three to one. TtRr with T and R on separate pairs gives nine, three, ' +
    'three and one. With T and R on one pair and close together the genes travel together and the ratio is three to ' +
    'one with no recombinants; far apart with crossing over, two of the eight gametes are new and the ratio lands ' +
    'between the two.';

  static CONTROLS = [
    { type: 'select', id: 'cross', label: 'Cross:', options: OPTIONS },
    { type: 'button', id: 'run', label: 'Run meiosis' },
    { type: 'button', id: 'join', label: 'Fertilise at random' },
    { type: 'button', id: 'again', label: 'Start over' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new ShuffleRig();
    this._caseId = 'one';
    this._x = CASES.one;
    this._verdictAt = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 2; i++) {
            g.fillStyle = i ? c.s2 : c.s1;
            g.fillRect(x - 15 + i * 17, y - 11, 9, 22);
          }
        },
        text: 'left: the cross, right: the move',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 8, y, 9, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x + 8, y, 9, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
        },
        text: 'the same letters, at their places',
      },
      {
        // the board filling cell by cell, which is how this scene draws
        // fertilisation: four pips, one per child, not two nuclei fusing
        icon: (g, x, y) => {
          for (const [dx, dy, col] of [[-7, -7, c.s1], [7, -7, c.s1], [-7, 7, c.s2], [7, 7, c.s2]]) {
            g.beginPath(); g.arc(x + dx, y + dy, 5, 0, Math.PI * 2);
            g.fillStyle = col; g.fill();
          }
        },
        text: 'gametes meet at random',
        sub: 'one pip per child on the board',
      },
    ];
  }

  enter(stage) {
    this._caseId = BEAT_CROSS[stage] || this._caseId;
    this._x = CASES[this._caseId];
    this._rig.reset(this._x, 7);
    this._verdictAt = -1;
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._rig.busy; }
  getControlValue(id) { return id === 'cross' ? this._caseId : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'cross') {
      if (CASES[value]) { this._caseId = value; this._x = CASES[value]; }
      this._rig.reset(this._x, 7);
      this._verdictAt = -1;
    } else if (id === 'run') {
      if (this._rig.state !== 'idle') { this._rig.reset(this._x, 7); this._verdictAt = -1; }
      this._rig.start();
    }
    else if (id === 'join') this._rig.fertilise();
    else if (id === 'again') { this._rig.reset(this._x, 7); this._verdictAt = -1; }
    this.requestUiUpdate?.();
  }

  update(d) {
    const ended = this._rig.step(d);
    if (ended === 'counted') {
      this._verdictAt = 0;
      this.celebrate(180, 300, 30);
    }
    if (this._verdictAt >= 0 && this._verdictAt < 3) this._verdictAt += d;
  }

  busy() { return this._rig.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawCard(ctx, c, 14, 8, 326, 372);
    drawCard(ctx, c, 352, 8, 318, 400);
    if (!this._x) return;
    const L = LAYOUT;
    drawCrossPanel(ctx, c, this._x, this._rig, { at: this._verdictAt });
    drawCellPanel(ctx, c, this._rig, t);
    const st = this._rig.state;
    if (st === 'meiosis' || st === 'ready') {
      pill(ctx, c, this._rig.phaseName, L.phase.x, L.phase.y, { bg: c.warning, size: 15 });
    }
    if (st !== 'idle' && st !== 'meiosis') this._note(ctx, c);
    if (st === 'idle') {
      pill(ctx, c, 'run meiosis', 177, 412, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (st === 'ready') {
      pill(ctx, c, 'now fertilise', L.hint.x, L.hint.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _note(ctx, c) {
    const L = LAYOUT;
    const rec = recombinantNote(this._x);
    if (rec) {
      pill(ctx, c, rec.text, L.note.x, L.note.y, { bg: rec.rec ? c.s5 : c.labelMuted, size: 15 });
      return;
    }
    const txt = this._x.id === 'two' ? 'each pair lines up on its own' : 'half the gametes carry T';
    const p = popAt(this.age, 0.4);
    if (p) pill(ctx, c, txt, L.note.x, L.note.y, { bg: c.s3, size: 15, ...p });
  }
}
