/**
 * MacrophageScene - blk-l05-03-01-s02 (observe). You are the macrophage in
 * Kabir's scrape: steer at a bacterium, let the wall grip it, watch the wall
 * flow round it and pinch, open the cut-away on the bubble, and swallow five to
 * read what the swallowing cost the wall.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - true relative size; the wall drawn in cross-section; you steer.
 *   1 Hunt   - steer at a bacterium, touch it, watch the proteins grip it.
 *   2 Wrap   - the wall flows round from both sides; the two lips meet and close.
 *   3 Cut    - the cut-away: a bilayer round the bacterium, still outside it.
 *   4 Five   - five in; the wall budget reads what the swallowing cost.
 *
 * Canvas: the cup flowing in, the lips meeting and the bubble drifting to rest
 * are continuous motion, so the scene needs a frame loop. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, mix, alpha } from '../shared/StoryKit.js';
import {
  Swallow, CX, CY, CELL_R, CELL_UM, INSET, TOTAL_BACT, COL_X, BACT_WHERE,
  bactCol, drawRecord, drawBudget, drawCutaway,
} from './MacrophageKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_HUNT = 1, S_WRAP = 2, S_CUT = 3, S_FIVE = 4;

export class MacrophageScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A macrophage in a scrape, with five bacteria outside its wall. Steer the cell at one, touch it, and shaped ' +
    'proteins on the wall grip it. The wall then flows round the bacterium from both sides, the two lips meet and ' +
    'fuse, and a bubble of wall pinches off inside the cell. The cut-away magnifies the bubble: a bilayer round the ' +
    'bacterium, whose inner face was the wall\'s outer face, so the bacterium is still outside it. Swallow five and ' +
    'the wall budget reads 76 square micrometres out of 1257, about 6 per cent of the cell\'s surface.';

  static CONTROLS = [
    {
      type: 'select', id: 'bacterium', label: 'Bacterium:',
      options: BACT_WHERE.map((w, i) => ({ value: String(i), label: w })),
    },
    { type: 'button', id: 'hunt', label: 'Hunt this one' },
    { type: 'button', id: 'again', label: 'Swallow again' },
    { type: 'button', id: 'cut', label: 'Cut-away' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new Swallow();
    this._pick = 0;
    this._lastN = 0;
    this._verdictAge = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x - 6, y, 15, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgSurface, c.s5, 0.34);
          g.fill();
          g.beginPath();
          g.arc(x + 15, y + 5, 3.4, 0, Math.PI * 2);
          g.fillStyle = c.s3;
          g.fill();
        },
        text: 'cell and bacteria: true relative size', sub: 'the wound drawing is 1000\u00d7 too small',
      },
      {
        icon: (g, x, y) => {
          for (let row = 0; row < 2; row++) {
            for (let i = 0; i < 3; i++) {
              g.beginPath();
              g.arc(x - 12 + i * 12, y - 5 + row * 10, 3.4, 0, Math.PI * 2);
              g.fillStyle = c.s1;
              g.fill();
            }
          }
        },
        text: 'the wall is drawn in cross-section', sub: 'heads out on both faces, tails in',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 14, y + 6);
          g.lineTo(x + 12, y - 6);
          g.strokeStyle = c.accent;
          g.lineWidth = 3;
          g.setLineDash([4, 4]);
          g.stroke();
          g.setLineDash([]);
          g.beginPath();
          g.arc(x + 15, y - 8, 4.5, 0, Math.PI * 2);
          g.fillStyle = c.accent;
          g.fill();
        },
        text: 'you steer for the cell', sub: 'it steers by smell, not by eyes',
      },
    ];
  }

  enter(stage) {
    this._pick = 0;
    this._lastN = 0;
    this._verdictAge = -1;
    this.mode = '';
    this._m.reset();
    // Every beat has to read when it is reached without the earlier ones.
    if (stage === S_WRAP) {
      this._pick = this._firstFree();
      this._m.gripNow(this._pick);
    } else if (stage === S_CUT) {
      this._m.seedVesicles(1);
      this._lastN = 1;
      this._m.cutOn = true;
      this.mode = 'cut';
    } else if (stage === S_FIVE) {
      this._m.seedVesicles(TOTAL_BACT);
      this._lastN = TOTAL_BACT;
      this._verdictAge = 0;
    }
  }

  _firstFree() {
    const i = this._m.bact.findIndex((b) => !b.gone);
    return i < 0 ? 0 : i;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'cut') return this.stage < S_CUT;
    if (id === 'again') return this.stage < S_WRAP;
    return false;
  }
  isControlDisabled() { return this._m.busyPhase; }
  getControlValue(id) { return id === 'bacterium' ? String(this._pick) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'bacterium') {
      const k = +value;
      if (this._m.bact[k] && !this._m.bact[k].gone) this._go(k);
    } else if (id === 'hunt') {
      this._go(this._pick);
    } else if (id === 'again') {
      this._go(this._firstFree());
    } else if (id === 'cut') {
      this._m.cutOn = !this._m.cutOn;
      this.mode = this._m.cutOn ? 'cut' : '';
    }
    this.requestUiUpdate?.();
  }

  /** Start a hunt: the cut-away closes up first, so the wall is whole while it runs. */
  _go(k) {
    const n = this._m.bact[k] && !this._m.bact[k].gone ? k : this._firstFree();
    this._pick = n;
    this._m.cutOn = false;
    this.mode = '';
    this._m.hunt(n);
  }

  pointerDown(p) {
    if (this.stage === S_LENS || this._m.busyPhase) return;
    const k = this._m.hit(p);
    if (k >= 0) this._go(k);
  }

  update(d) {
    this._m.step(d);
    if (this._m.n > this._lastN) {
      this._lastN = this._m.n;
      const p = this._m.vesAt(this._m.n - 1);
      this.celebrate(p.x, p.y, this._m.n >= TOTAL_BACT ? 34 : 9);
      if (this._m.n >= TOTAL_BACT) this._verdictAge = 0;
      this.requestUiUpdate?.();
    }
    if (this._verdictAge >= 0 && this._verdictAge < 1.4) this._verdictAge += d;
  }

  busy() { return this._m.busy; }

  draw(ctx, c, t) {
    const m = this._m;
    m.draw(ctx, c, t);
    if (this.stage === S_LENS) return;

    pill(ctx, c, `the cell \u00b7 ${CELL_UM} \u00b5m across`, 16, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    drawRecord(ctx, c, { n: m.n });
    const cut = m.cutOn && m.ves.length && !m.busyPhase;
    if (cut) this._drawCut(ctx, c);
    else drawBudget(ctx, c, { n: m.n });

    if (this.stage === S_HUNT) this._huntChips(ctx, c, t);
    if (this.stage === S_WRAP) this._wrapChips(ctx, c);
    if (this.stage === S_FIVE) this._fiveChips(ctx, c);
    if (this.stage < S_FIVE) this._callout(ctx, c);
  }

  _drawCut(ctx, c) {
    const m = this._m;
    drawCutaway(ctx, c, INSET, { t: this.clock, bact: true });
    const p = m.vesAt(m.ves.length - 1);
    leader(ctx, INSET.x - INSET.r + 4, INSET.y + INSET.r - 8, p.x, p.y, alpha(c.accent, 0.85));
    pill(ctx, c, 'a bubble, magnified', INSET.x, INSET.y - INSET.r - 16, {
      bg: c.accent, size: 14, ...(popAt(this.age, 0.25) || {}),
    });
    let ky = 424;
    for (const [txt, bg] of [['the bacterium', c.s3], ['wall, two faces', c.s1], ['still outside', c.s4]]) {
      pill(ctx, c, txt, COL_X, ky, { bg, size: 14, align: 'left', ...(popAt(this.age, 0.5 + (ky - 424) / 90) || {}) });
      ky += 27;
    }
  }

  _huntChips(ctx, c, t) {
    const m = this._m;
    const k = m.target;
    if (k >= 0 && !m.bact[k].gone) {
      const b = m.bact[k];
      ctx.save();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 12, 0, Math.PI * 2);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.restore();
      const cy = Math.max(104, b.y - 34);
      const r = pill(ctx, c, 'bacterium', b.x, cy, { bg: bactCol(c), size: 14 });
      leader(ctx, b.x, r.y0 + r.h, b.x, b.y - b.r - 6, alpha(c.accent, 0.9));
    }
    if (m.phase === 'idle' && !m.clean) {
      pill(ctx, c, m.n ? 'one is in: hunt another' : 'tap a bacterium, then hunt it', W / 2, 490, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    } else if (m.phase === 'grip' && m.gripU > 0.4) {
      pill(ctx, c, 'gripped', CX, CY - CELL_R - 26, { bg: c.s4, size: 15, ...(popAt(m.phaseT, 0.1) || {}) });
    } else if (m.phase === 'idle' && m.clean) {
      pill(ctx, c, 'the scrape is clean', W / 2, 490, { bg: c.good, size: 15, ...(popAt(this.age, 0.2) || {}) });
    }
  }

  _wrapChips(ctx, c) {
    const m = this._m;
    const txt = m.phase === 'pinch' ? 'pinch: the two lips meet'
      : m.phase === 'idle' || m.phase === 'drift' ? (m.n ? 'a bubble of wall, inside' : 'hunt one, then watch the wall flow')
        : 'wrap: the wall flows round';
    pill(ctx, c, txt, W / 2, 490, { bg: c.accent, size: 15, ...(popAt(this.age, 0.3) || {}) });
  }

  _fiveChips(ctx, c) {
    const p = popAt(this._verdictAge, 0.1);
    if (p) pill(ctx, c, `${TOTAL_BACT} swallowed`, W / 2, 486, { bg: c.good, size: 18, display: true, ...p });
    const q = popAt(this._verdictAge, 0.5);
    if (q) pill(ctx, c, 'wall now inside', COL_X + 86, 486, { bg: c.warning, size: 15, align: 'right', ...q });
  }

  _callout(ctx, c) {
    const q = popAt(this.age, 0.4);
    if (!q) return;
    const txt = { [S_HUNT]: 'steer, then touch', [S_WRAP]: 'the wall flows', [S_CUT]: 'look inside the bubble' }[this.stage];
    if (txt) pill(ctx, c, txt, 16, 78, { bg: c.s5, size: 14, align: 'left', ...q });
  }
}
