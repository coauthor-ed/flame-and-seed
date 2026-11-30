/**
 * SickleScene - blk-l06-04-04-s03 (observe). Change the letter on codon six, run
 * the ribosome, refold, and read the answers; then open the vessel with oxygen
 * high, and turn oxygen low to watch the copies stack and the cells sickle.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the gene, the chain and the vessel at a thousand times; oxygen is
 *               a dial; the real rods are long fibres.
 *   1 Change  - tap a bead (or pick a codon) and run the ribosome. The chain
 *               refolds and three answers land one by one: folds, carries
 *               oxygen, and a new patch on the surface.
 *   2 High    - open the vessel panel. Oxygen high: the cells stay round discs. The
 *               next copy sits beside the patch, smooth, with nothing to fit.
 *   3 Low     - turn oxygen low. The copies change shape, a pocket opens on the next
 *               copy, the patch fits it, the copies inside each cell chain into a rod, the discs bend into crescents, they jam the
 *               narrow point and the front one breaks.
 *
 * Canvas: the ribosome walks the tape, the chain rearranges, the cells flow,
 * sickle and jam; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, rr, drawCard, drawWall, drawShelf, leader, clsCol, drawBeadChar, drawMark,
  drawChainPanel, drawVesselPanel, drawTape, drawO2Meter, Hemo, Vessel,
  LAY, VES, TAPEB, FOLDC, SIXTH, beadOf,
} from './SickleKit.js';

const S_LENS = 0, S_CHANGE = 1, S_HIGH = 2, S_LOW = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_CHANGE, dwellMs: null }],
  [{ idx: S_HIGH, dwellMs: null }],
  [{ idx: S_LOW, dwellMs: null }],
];

/** The two beads the learner can put at position six, and where they are drawn. */
const PICKS = [
  { codon: 'GAG', x: 92, y: 420, r: 14, tag: 'minus' },
  { codon: 'GUG', x: 212, y: 420, r: 17, tag: 'oily' },
];

/** The three questions the change is read against, and the answers each codon gets. */
const READS = [
  { at: 0.2, q: 'folds: ?', yes: 'folds: intact', col: 'good' },
  { at: 0.7, q: 'carries o2: ?', yes: 'carries o2', col: 'good' },
  { at: 1.2, q: 'patch: ?', yes: 'new oily patch', no: 'no new patch', col: 'warning' },
];

export class SickleScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: the run, the flow and the jam are inside busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Haemoglobin folded into a chain with an iron ring, and a blood vessel full of round red cells. Change the ' +
    'middle letter of the sixth codon from A to U and run the ribosome: the chain still folds, it still carries ' +
    'oxygen, and a new oily patch appears on its surface. Open the vessel with oxygen high and the cells stay ' +
    'round discs; the next copy of the protein sits beside the patch with nothing for it to fit. Turn oxygen low ' +
    'and the copies change shape: a pocket opens on the next copy, the patch fits into it, the protein copies ' +
    'inside each cell chain into a stiff rod, the discs bend into crescents, the sickled cells jam the narrow ' +
    'part of the vessel and the front one breaks.';

  static CONTROLS = [
    {
      type: 'select', id: 'letter', label: 'Codon six:',
      options: [
        { value: 'GAG', label: 'GAG glutamate' },
        { value: 'GUG', label: 'GUG valine' },
      ],
    },
    { type: 'button', id: 'run', label: 'Run the ribosome' },
    { type: 'button', id: 'open', label: 'Open the vessel' },
    { type: 'button', id: 'high', label: 'Oxygen: HIGH', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'low', label: 'Oxygen: LOW', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._hemo = new Hemo();
    this._vessel = new Vessel();
    this._want = 'GAG';
    this._landed = null;
    this._found = false;
    this._readAt = -1;
    this._jamAt = -1;
    this.mode = 'high';
  }

  async setup() {
    await super.setup();
    this._reset();
  }

  _reset() {
    this._hemo.reset();
    this._vessel.reset();
    this._want = 'GAG';
    this._landed = null;
    this._found = false;
    this._readAt = -1;
    this._jamAt = -1;
    this.mode = 'high';
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 4, y - 2, 7, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x + 5, y + 3, 7, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x - 2, y - 6, 5, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
        },
        text: 'the gene, the chain, the vessel',
        sub: 'all three drawn a thousand times',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 12, y - 4, 24, 4, 2); g.fillStyle = c.warning; g.fill();
          rr(g, x - 12, y + 1, 24, 4, 2); g.fillStyle = c.warning; g.fill();
        },
        text: 'oxygen is a dial',
        sub: 'high in the lung, low in a working muscle',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
          g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
        },
        text: 'rods drawn as short stacks',
        sub: 'the real one is a long fibre',
      },
    ];
  }

  // -- beats ----------------------------------------------------------------------------

  enter(stage) {
    if (stage === S_LENS || stage === S_CHANGE) {
      this._hemo.reset();
      this._vessel.reset();
      this._want = 'GAG';
      this._landed = null;
      this._found = false;
      this._readAt = -1;
      this._jamAt = -1;
      this.mode = 'high';
    } else if (stage === S_HIGH) {
      // the mutation is a fact by now: the chain is the mutant one
      this._hemo.setO2('high');
      if (this._hemo.codon === 'GAG') this._hemo.setCodon('GUG');
      this._want = this._hemo.codon;
      this._landed = this._hemo.codon;
      this._readAt = 1.4;
      this._found = this._hemo.patch >= 0;
      this._vessel.reset();
      this.mode = 'high';
    } else {
      // the panel is already open and running: the only thing left is the dial.
      // The mutation is a fact by this beat too, so a lesson mounted straight
      // here must show the same chain a learner who walked here would see.
      if (this._hemo.codon === 'GAG') this._hemo.setCodon('GUG');
      this._hemo.setO2('high');
      this._want = this._hemo.codon;
      this._landed = this._hemo.codon;
      this._readAt = 1.4;
      this._found = this._hemo.patch >= 0;
      this._vessel.shut = 0;
      this._vessel.open(0, 0);
      this.mode = 'high';
    }
    this.requestUiUpdate?.();
  }

  // -- controls -------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'high' || id === 'low') return this._vessel.shut > 0;
    if (id === 'open') return this.stage !== S_HIGH || this._vessel.shut <= 0;
    if (id === 'letter') return this.stage >= S_HIGH;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'high' || id === 'low') return false;
    return this._hemo.busy || this._vessel.busy;
  }

  getControlValue(id) {
    return id === 'letter' ? this._want : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'letter') this._want = String(value);
    else if (id === 'run') this._hemo.run(this._want);
    else if (id === 'open') this._openVessel();
    else if (id === 'high') this._setO2('high');
    else if (id === 'low') this._setO2('low');
    this.requestUiUpdate?.();
  }

  _openVessel() {
    this._vessel.shut = 0;
    this._hemo.setO2('high');
    this.mode = 'high';
    this._vessel.open(0, 0);
  }

  _setO2(level) {
    this.mode = level;
    this._hemo.setO2(level);
    if (level === 'high') this._vessel.open(0, 0);
    else this._vessel.open(5, 7);
  }

  // -- pointer ---------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this.stage === S_HIGH) return;
    for (const q of PICKS) {
      if (this.stage !== S_LOW && Math.hypot(p.x - q.x, p.y - q.y) < q.r + 12) {
        this._want = q.codon;
        this.requestUiUpdate?.();
        return;
      }
    }
    const v = LAY.vessel;
    if (this.stage === S_HIGH && this._vessel.shut > 0
        && p.x >= v.x && p.x <= v.x + v.w && p.y >= v.y && p.y <= v.y + v.h) {
      this._openVessel();
    }
  }

  // -- the frame -------------------------------------------------------------------------

  update(d) {
    const ev = this._hemo.step(d);
    if (ev === 'landed') this._onLanded();
    const bv = this._vessel.step(d);
    if (bv === 'jam' && this._jamAt < 0) {
      this._jamAt = 0;
      this.celebrate(VES.waist, (VES.y0 + VES.y1) / 2, 30);
    }
    // the two timed holds, clamped so both a parked run and a running one end alike
    if (this._readAt >= 0) this._readAt = Math.min(1.4, this._readAt + d);
    if (this._jamAt >= 0) this._jamAt = Math.min(1.2, this._jamAt + d);
  }

  /** The chain has landed: hold the answers and count the three. */
  _onLanded() {
    this._landed = this._hemo.codon;
    this._readAt = 0;
    if (this._hemo.codon === 'GUG' && !this._found) {
      this._found = true;
      this.celebrate(FOLDC.x, FOLDC.y, 26);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    return this._hemo.busy || this._vessel.busy || (this._readAt >= 0 && this._readAt < 1.4)
      || (this._jamAt >= 0 && this._jamAt < 1.2);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 502);
    // the very first frame, drawn before the host has said which beat this is:
    // panels only, so no two frames of a beat contradict each other
    const silent = this.clock <= 0;
    if (!silent) {
      pill(ctx, c, this._runText(), 16, 30, { bg: c.s1, size: 15, align: 'left' });
      pill(ctx, c, 'one letter', 664, 30, { bg: c.s5, size: 14, align: 'right' });
    }
    this._drawFold(ctx, c, t, silent);
    this._drawVessel(ctx, c, t, silent);
    this._drawTape(ctx, c, t, silent);
    this._drawRead(ctx, c, t, silent);
    if (!silent) this._drawHint(ctx, c, t);
  }

  _runText() {
    const h = this._hemo;
    if (h.busy) {
      if (h.stageName === 'walk') return 'the ribosome walks';
      if (h.stageName === 'swap') return 'the letter turns over';
      return 'the chain refolds';
    }
    if (!this._landed) return 'the ribosome waits';
    return this._landed === 'GUG' ? 'GUG read: new patch' : 'GAG read: no patch';
  }

  // -- the chain -------------------------------------------------------------------------

  _drawFold(ctx, c, t, silent) {
    const box = LAY.fold;
    const h = this._hemo;
    const low = h.o2 === 'low';
    const next = drawChainPanel(ctx, c, box, {
      x: FOLDC.x, y: FOLDC.y, scale: FOLDC.s, hemo: h, t, sel: h.patch >= 0 ? SIXTH : -1,
      haem: { x: 50, y: 112, r: 12 }, loaded: !low, next: this.stage >= S_HIGH,
    });
    if (silent) return;
    if (next) {
      pill(ctx, c, 'next copy', box.x + box.w - 12, next.y + next.ry + 20,
        { bg: c.labelMuted, size: 14, align: 'right' });
    }
    pill(ctx, c, 'beta chain', box.x + 16, box.y + 20, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `${beadOf(h.codon).name}, ${beadOf(h.codon).code}`, box.x + box.w - 16, box.y + 20,
      { bg: clsCol(c, h.bead.cls), size: 14, align: 'right' });
    pill(ctx, c, 'fold: intact', box.x + 16, box.y + box.h - 20, { bg: c.good, size: 15, align: 'left' });
    pill(ctx, c, h.patch >= 0 ? (h.docked ? 'patch: fits' : 'patch: oily') : 'patch: none',
      box.x + box.w - 16, box.y + box.h - 20,
      { bg: h.patch >= 0 ? (h.docked ? c.warning : c.s2) : c.labelMuted, size: 15, align: 'right' });
  }

  // -- the blood -------------------------------------------------------------------------

  _drawVessel(ctx, c, t, silent) {
    const box = LAY.vessel;
    const v = this._vessel;
    const open = drawVesselPanel(ctx, c, box, VES, v, t, { silent });
    if (silent) return;
    pill(ctx, c, 'a blood vessel', box.x + 16, box.y + 20, { bg: c.s6, size: 15, align: 'left' });
    pill(ctx, c, this._hemo.o2 === 'low' ? 'o2: low' : 'o2: high',
      box.x + box.w - 16, box.y + 20,
      { bg: this._hemo.o2 === 'low' ? c.warning : c.good, size: 14, align: 'right' });
    drawO2Meter(ctx, c, box.x + 16, box.x + box.w - 16, box.y + 48, this._hemo.o2);
    if (!open) {
      pill(ctx, c, this.stage === S_HIGH ? 'open the vessel' : 'shut', box.x + box.w / 2, box.y + box.h / 2,
        { bg: this.stage === S_HIGH ? c.accent : c.labelMuted, size: 15,
          scale: this.stage === S_HIGH ? 1 + 0.05 * Math.sin(t * 5) : 1 });
      return;
    }
    pill(ctx, c, this._bloodText(), box.x + box.w / 2, box.y + box.h - 16, { bg: this._bloodCol(c), size: 15 });
  }

  _bloodText() {
    const v = this._vessel;
    if (v.jammed && v.broken) return 'jams, and one breaks';
    if (v.jammed) return `jams: ${v.jam} cells`;
    if (v.sickled > 0) return `cells: ${v.sickled} crescent`;
    return `cells: ${v.n} round`;
  }

  _bloodCol(c) {
    const v = this._vessel;
    if (v.jammed) return c.bad;
    if (v.sickled > 0) return this._hemo.patch >= 0 ? c.warning : c.labelMuted;
    return c.good;
  }

  // -- the gene --------------------------------------------------------------------------

  _drawTape(ctx, c, t, silent) {
    const box = LAY.tape;
    const h = this._hemo;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    drawTape(ctx, c, {
      ...TAPEB, ribo: h.phase === 'run' || h.ribo < 1 ? h.ribo : null,
    });
    for (const q of PICKS) {
      const bead = beadOf(q.codon);
      const chosen = this._want === q.codon;
      drawBeadPick(ctx, c, q, bead, chosen, t);
    }
    if (silent) return;
    pill(ctx, c, 'the gene', box.x + 16, box.y + 20, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, `codon 6: ${h.codon}`, box.x + box.w - 16, box.y + 20,
      { bg: c.warning, size: 14, align: 'right' });
    pill(ctx, c, 'the middle letter', 170, box.y + 46, { bg: c.s5, size: 14 });
    leader(ctx, 170, box.y + 60, 170, TAPEB.y0 - 8, c.s5, 0.8);
  }

  // -- the three answers -----------------------------------------------------------------

  _drawRead(ctx, c, t, silent) {
    const box = LAY.read;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    if (silent) return;
    const answered = this._readAt >= 0;
    const n = answered ? READS.filter((r) => this._readAt >= r.at).length : 0;
    // one chip, not two: the panel is 324 wide and two header pills in it touch
    pill(ctx, c, `your three answers: ${n} of 3`, box.x + box.w / 2, box.y + 20,
      { bg: n === 3 ? c.good : c.accent, size: 15 });
    const hasPatch = answered && this._hemo.patch >= 0;
    READS.forEach((r, i) => {
      const y = box.y + 62 + i * 40;
      const shown = answered && this._readAt >= r.at;
      const no = !!(r.no && !hasPatch);
      const text = !shown ? r.q : (no ? r.no : r.yes);
      const col = (!shown || no) ? c.labelMuted : c[r.col];
      pill(ctx, c, text, box.x + 36, y, { bg: col, size: 15, align: 'left' });
      if (shown) drawMark(ctx, c, box.x + 20, y, 0.85, no ? 'cross' : 'tick', col);
      else {
        ctx.beginPath();
        ctx.arc(box.x + 20, y, 6, 0, Math.PI * 2);
        ctx.strokeStyle = c.labelMuted;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    });
    pill(ctx, c, this._found ? 'a missense, and it sticks' : 'a missense can be quiet',
      box.x + box.w / 2, box.y + box.h - 18,
      { bg: this._found ? c.warning : c.labelMuted, size: 15 });
  }

  _drawHint(ctx, c, t) {
    let text = null;
    if (this.stage === S_CHANGE && !this._landed && !this._hemo.busy) text = 'change the letter, then run';
    else if (this.stage === S_LOW && this._hemo.o2 === 'high' && !this._vessel.busy) text = 'turn oxygen low';
    if (!text) return;
    pill(ctx, c, text, 340, 30, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}

// -- helpers -----------------------------------------------------------------------------

/** One of the two beads the learner can put at position six, with its tags. */
function drawBeadPick(ctx, c, q, bead, chosen, t) {
  drawBeadChar(ctx, c, q.x, q.y, q.r, {
    t, ph: 2, col: clsCol(c, bead.cls), face: true, mood: chosen ? 'happy' : 'happy',
    charge: bead.cls === 'plus' ? 1 : bead.cls === 'minus' ? -1 : 0, bob: true,
  });
  if (chosen) {
    ctx.beginPath();
    ctx.arc(q.x, q.y, q.r + 8, 0, Math.PI * 2);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  pill(ctx, c, q.tag, q.x + q.r + 46, q.y - 16, { bg: clsCol(c, bead.cls), size: 14 });
  pill(ctx, c, bead.name, q.x, q.y + 44, { bg: c.labelMuted, size: 14 });
}
