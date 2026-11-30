/**
 * MacrophageScene-labelled - blk-l05-03-01-s03 (explain). The same swallow,
 * replayed one paragraph at a time: the bacterium is too big for any channel,
 * so the wall flows round it and its edges fuse; the bubble's inner face is the
 * wall's outer face, so the bacterium is still outside it; this cell is a
 * macrophage; that is endocytosis; and every one of those bubbles is wall the
 * cell does not get back.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Flow    - the whole swallow runs itself; each step gets its own chip.
 *   1 Room    - the cut-away: the bacterium is in a room, not inside the cell.
 *   2 Name    - a macrophage, "big eater", and the rest of the scrape.
 *   3 Name+   - the summary, as a flow: too big, wrap, pinch, endocytosis.
 *   4 Cost    - five in, and the honest share of the wall they cost.
 *
 * Canvas: the cup flowing and the lips meeting are the thing being explained, so
 * the board is the cell in cross-section rather than a table of cards. The
 * "Play the swallow" control replays the key moment on any beat.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, alpha } from '../shared/StoryKit.js';
import {
  Swallow, CX, CELL_UM, INSET, TOTAL_BACT, COL_X, BACT_WHERE,
  drawRecord, drawBudget, drawCutaway,
} from './MacrophageKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_FLOW = 0, S_ROOM = 1, S_NAME = 2, S_SUM = 3, S_COST = 4;

export class MacrophageSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The same swallowing cell, one step at a time. A bacterium is far too big for any channel, so shaped proteins ' +
    'on the wall grip it and the wall flows round it; where the two edges meet they fuse, and a bubble of wall is ' +
    'pinched off inside the cell. The magnified bubble shows the bacterium with a bilayer round it, on the outside ' +
    'of that bilayer: the inner face was the wall\'s outer face, so it has never touched the cell\'s insides. The ' +
    'cell is a macrophage, a big eater, and there are more of them in the scrape. Five swallowed bacteria have ' +
    'turned 76 square micrometres of surface into bubbles, about 6 per cent of the wall.';

  static CONTROLS = [
    {
      type: 'select', id: 'bacterium', label: 'Bacterium:',
      options: BACT_WHERE.map((w, i) => ({ value: String(i), label: w })),
    },
    { type: 'button', id: 'play', label: 'Play the swallow' },
    { type: 'button', id: 'cut', label: 'Cut-away' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new Swallow({ crowd: true });
    this._pick = 0;
    this._lastN = 0;
    this._verdictAge = -1;
  }

  enter(stage) {
    this._pick = 0;
    this._lastN = 0;
    this._verdictAge = -1;
    this.mode = '';
    this._m.reset();
    this._m.crowd = true;
    if (stage === S_FLOW) {
      this._m.hunt(0);
    } else if (stage === S_ROOM) {
      this._m.seedVesicles(1);
      this._lastN = 1;
      this._m.cutOn = true;
      this.mode = 'cut';
    } else if (stage === S_COST) {
      this._m.seedVesicles(TOTAL_BACT);
      this._lastN = TOTAL_BACT;
      this._verdictAge = 0;
    }
  }

  isControlHidden(id) {
    if (id === 'cut') return this.stage === S_FLOW;
    return false;
  }
  isControlDisabled() { return this._m.busyPhase; }
  getControlValue(id) { return id === 'bacterium' ? String(this._pick) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'bacterium') {
      const k = +value;
      if (this._m.bact[k] && !this._m.bact[k].gone) this._pick = k;
    } else if (id === 'play') {
      this._m.cutOn = false;
      this.mode = '';
      const n = this._m.bact[this._pick] && !this._m.bact[this._pick].gone ? this._pick : this._firstFree();
      this._pick = n;
      this._m.hunt(n);
    } else if (id === 'cut') {
      this._m.cutOn = !this._m.cutOn;
      this.mode = this._m.cutOn ? 'cut' : '';
    }
    this.requestUiUpdate?.();
  }

  _firstFree() {
    const i = this._m.bact.findIndex((b) => !b.gone);
    return i < 0 ? 0 : i;
  }

  update(d) {
    this._m.step(d);
    if (this._m.n > this._lastN) {
      this._lastN = this._m.n;
      const p = this._m.vesAt(this._m.n - 1);
      this.celebrate(p.x, p.y, this._m.n >= TOTAL_BACT ? 34 : 12);
      if (this._m.n >= TOTAL_BACT) this._verdictAge = 0;
      this.requestUiUpdate?.();
    }
    if (this._verdictAge >= 0 && this._verdictAge < 1.4) this._verdictAge += d;
  }

  busy() { return this._m.busy; }

  draw(ctx, c, t) {
    const m = this._m;
    m.draw(ctx, c, t);
    pill(ctx, c, `the cell \u00b7 ${CELL_UM} \u00b5m across`, 16, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    drawRecord(ctx, c, { n: m.n });
    const cut = m.cutOn && m.ves.length && !m.busyPhase;
    if (cut) this._drawCut(ctx, c);
    else if (this.stage === S_COST) drawBudget(ctx, c, { n: m.n });

    if (this.stage === S_FLOW) this._flowChips(ctx, c);
    if (this.stage === S_ROOM) this._roomChips(ctx, c);
    if (this.stage === S_NAME) this._nameChips(ctx, c);
    if (this.stage === S_SUM) this._sumChips(ctx, c);
    if (this.stage === S_COST) this._costChips(ctx, c);
  }

  _drawCut(ctx, c) {
    const m = this._m;
    drawCutaway(ctx, c, INSET, { t: this.clock, bact: true });
    const p = m.vesAt(m.ves.length - 1);
    leader(ctx, INSET.x - INSET.r + 4, INSET.y + INSET.r - 8, p.x, p.y, alpha(c.accent, 0.85));
    pill(ctx, c, 'a bubble, magnified', INSET.x, INSET.y - INSET.r - 16, {
      bg: c.accent, size: 14, ...(popAt(this.age, 0.25) || {}),
    });
    const rows = [
      ['the bacterium', c.s3, INSET.x, INSET.y - 42],
      ['bubble of wall', c.s1, INSET.x - 30, INSET.y + 2],
    ];
    rows.forEach(([txt, bg, lx, ly], i) => {
      const r = pill(ctx, c, txt, COL_X, 424 + i * 28, { bg, size: 14, align: 'left', ...(popAt(this.age, 0.5 + i * 0.22) || {}) });
      leader(ctx, r.x0 + r.w, 424 + i * 28, lx, ly, alpha(bg, 0.8), 0.8);
    });
  }

  _flowChips(ctx, c) {
    const m = this._m;
    const step = m.phase === 'steer' ? 'too big for any channel'
      : m.phase === 'grip' ? 'the wall grips it'
        : m.phase === 'wrap' ? 'the wall flows round'
          : m.phase === 'pinch' ? 'the two edges fuse'
            : m.phase === 'idle' ? (m.n ? 'a bubble of wall, inside' : 'play the swallow')
              : 'the bubble drifts in';
    pill(ctx, c, step, 16, 78, { bg: c.s5, size: 14, align: 'left', ...(popAt(this.age, 0.3) || {}) });
    if (m.phase === 'idle' && m.n) {
      const q = popAt(this.age, 0.6);
      if (q) pill(ctx, c, 'endocytosis', CX, 96, { bg: c.good, size: 20, display: true, ...q });
    }
  }

  _roomChips(ctx, c) {
    const q = popAt(this.age, 0.35);
    if (q) pill(ctx, c, 'still outside', COL_X, 480, { bg: c.s4, size: 14, align: 'left', ...q });
    const r2 = popAt(this.age, 0.7);
    if (r2) pill(ctx, c, 'a room, not inside', W / 2, 490, { bg: c.accent, size: 15, ...r2 });
  }

  _nameChips(ctx, c) {
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, 'macrophage', 16, 78, { bg: c.s5, size: 15, align: 'left', ...q });
    const r2 = popAt(this.age, 0.7);
    if (r2) pill(ctx, c, 'big eater', 16, 112, { bg: c.s2, size: 15, align: 'left', ...r2 });
  }

  _sumChips(ctx, c) {
    const q = popAt(this.age, 0.25);
    if (q) pill(ctx, c, 'endocytosis', W / 2, 82, { bg: c.good, size: 22, display: true, ...q });
    const steps = ['too big for a channel', 'the wall wraps', 'a bubble pinches off'];
    let x = 20;
    steps.forEach((txt, i) => {
      const p = popAt(this.age, 0.6 + i * 0.3);
      if (p) {
        const r = pill(ctx, c, txt, x, 490, { bg: [c.labelMuted, c.s5, c.s1][i], size: 14, align: 'left', ...p });
        x = r.x0 + r.w + 8;
        if (i < 2) {
          this._chevron(ctx, x + 6, 490, c.accent);
          x += 20;
        }
      }
    });
  }

  _costChips(ctx, c) {
    drawBudget(ctx, c, { n: this._m.n });
    const p = popAt(this._verdictAge, 0.1);
    if (p) pill(ctx, c, `${TOTAL_BACT} swallowed`, W / 2, 486, { bg: c.good, size: 18, display: true, ...p });
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, 'wall now inside', COL_X + 86, 486, { bg: c.warning, size: 15, align: 'right', ...q });
  }

  _chevron(ctx, x, y, col) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 6);
    ctx.lineTo(x + 3, y);
    ctx.lineTo(x - 5, y + 6);
    ctx.stroke();
    ctx.restore();
  }
}
