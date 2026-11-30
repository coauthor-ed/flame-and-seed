/**
 * FoldItGridScene-swap - blk-l04-05-05-s02 (observe) and blk-l04-05-05-s03
 * (what-if). One bead of three hundred is swapped, and the fold either holds,
 * breaks, or grows a sticky patch that finds itself in a crowd.
 *
 * Beats (splitSteps() counts 5 on s02, 3 on s03, so BEAT_MAPS picks the map):
 *   0 Lens   - the fold as before; ninety copies in the jar; the real
 *              stacking is a fibre, not a stack.
 *   1 Swap   - the outside minus bead goes oily. Refold: the fold holds, the
 *              pocket still fits, and a sticky patch appears.
 *   2 Crowd  - the learner opens the crowd panel; the copies find each other
 *              and chain end to end into stiff rods.
 *   3 Break  - reset. The buried oily bead goes to a plus. Refold: the fold
 *              comes apart, the pocket is lost, and the protein does nothing.
 *   4 Same   - reset. The far outside polar bead goes to another polar bead.
 *              Refold: the same fold, and the crowd panel stays clear.
 *   what-if 0 Setup - controls hidden. Kabir's bead is already swapped, the rods
 *              are up, the blood is still covered: does anything go wrong?
 *              what-if 1 Run - the dial. OFF (what was measured): the patch finds
 *              the next patch, the rods form, the rods bend the blood discs into
 *              sickles and they jam the narrow point. ON (Kabir's rule): nothing
 *              ever sticks, and the blood is fine.
 *              what-if 2 Nails - the result stays; fold, pocket, and the crowd.
 *
 * Canvas: the chain folds and comes apart, the copies swim and chain into rods,
 * the discs flow and sickle; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  W, pill, popAt, rr, font, drawCard, drawWall, drawShelf, mix, alpha,
  ProteinFold, Crowd, Blood, SITES, siteById, CHAIN, CLS, CLS_ORDER, SWAP_IN, OUTCOMES, OUTCOME_ORDER,
  LAY, drawFoldPanel, drawCrowdPanel, drawBloodPanel, drawChainDots, beadPos, drawMark,
} from './FoldItSwapKit.js';

const S_LENS = 0, S_SWAP = 1, S_CROWD = 2, S_BREAK = 3, S_SAME = 4;
const S_WSETUP = 5, S_WRUN = 6, S_WNAILS = 7;

// The observe map is the default (the beat-check tool reads this one). s03 has
// three STEP beats, so the host gets the what-if map from BEAT_MAPS.
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SWAP, dwellMs: null }],
  [{ idx: S_CROWD, dwellMs: null }],
  [{ idx: S_BREAK, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
];
const MAP_WHATIF = [
  [{ idx: S_WSETUP, dwellMs: null }],
  [{ idx: S_WRUN, dwellMs: null }],
  [{ idx: S_WNAILS, dwellMs: null }],
];

/** What each observe beat asks the learner to do, and the controls it sets up. */
const BEAT_TASK = {
  [S_SWAP]: { site: 'out-a', to: 'oily' },
  [S_CROWD]: { task: 'crowd' },
  [S_BREAK]: { site: 'in', to: 'plus' },
  [S_SAME]: { site: 'out-b', to: 'polar' },
};
const HINT = {
  [S_SWAP]: 'swap it, then refold',
  [S_BREAK]: 'swap the inside bead, then refold',
  [S_SAME]: 'swap it for another polar, then refold',
};

export class FoldItGridSceneSwap extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: every refold, chain and jam is inside busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 5: BEAT_STEP_MAP, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A protein folded into a clump, with oily beads buried inside and polar and charged beads on the outside, and a ' +
    'pocket on the surface that a small molecule fits. Swap one bead of three hundred. Put a surface bead inside the ' +
    'fold or swap a buried oily bead for a charge and the fold comes apart, the pocket is lost and the protein does ' +
    'nothing. Swap a surface polar bead for a different polar bead and nothing at all happens, which is what most ' +
    'swaps do. Swap the minus bead on the outside for an oily one and the fold holds and the pocket still fits, but the ' +
    'protein has grown an oily patch on the outside; in a jar of ninety copies those patches find each other and the ' +
    'copies chain end to end into stiff rods, and in the blood those rods bend the red discs into sickles that jam a ' +
    'narrow vessel.';

  static CONTROLS = [
    {
      type: 'select', id: 'site', label: 'Bead:',
      options: [
        { value: 'out-a', label: 'minus, top outside' },
        { value: 'out-b', label: 'polar, far outside' },
        { value: 'in', label: 'oily, inside' },
      ],
    },
    {
      type: 'select', id: 'to', label: 'Swap for a:',
      options: CLS_ORDER.map((k) => ({ value: k, label: CLS[k].label })),
    },
    { type: 'button', id: 'refold', label: 'Refold' },
    { type: 'button', id: 'crowd', label: 'Open the crowd panel' },
    { type: 'button', id: 'off', label: "Kabir's rule: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rule: ON", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._fold = new ProteinFold();
    this._crowd = new Crowd();
    this._blood = new Blood();
    this._site = 'out-a';
    this._to = 'oily';
    this._rec = [null, null, null];
    this._recDone = false;
    this._did = false;
    this._whatIf = false;
    this._dialled = false;
    this._jammed = false;
    this._runDone = false;
    this._builtFor = null;
    this.mode = 'off';
  }

  async setup() {
    await super.setup();
    this._fold.reset();
    this._crowd.reset();
    this._blood.reset();
    this._rec = [null, null, null];
    this._recDone = false;
    this._did = false;
    this._whatIf = false;
    this._dialled = false;
    this._jammed = false;
    this._runDone = false;
    this._builtFor = null;
    this.mode = 'off';
    this._site = 'out-a';
    this._to = 'oily';
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 4, y - 2, 7, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x + 5, y + 3, 7, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x - 2, y - 6, 5, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill();
        },
        text: 'the fold as before',
        sub: 'a window: 26 beads of 300',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.water; g.fill();
          g.fillStyle = c.label;
          g.fillRect(x - 6, y - 6, 2.4, 2.4); g.fillRect(x + 4, y - 4, 2.4, 2.4); g.fillRect(x - 1, y + 4, 2.4, 2.4);
        },
        text: 'crowd: ninety copies',
        sub: 'a real drop of blood: a hundred quadrillion',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 11, y - 8, 22, 4, 2); g.fillStyle = c.warning; g.fill();
          rr(g, x - 11, y - 2, 22, 4, 2); g.fillStyle = c.warning; g.fill();
          rr(g, x - 11, y + 4, 22, 4, 2); g.fillStyle = c.warning; g.fill();
        },
        text: 'clumping drawn as stacks',
        sub: 'the real one is a fibre',
      },
    ];
  }

  onBeatChange(i, count) {
    this._whatIf = count === 3;
    super.onBeatChange(i, count);
  }

  // -- beats ------------------------------------------------------------------------------

  enter(stage) {
    if (stage >= S_WSETUP) {
      this._whatIf = true;
      // the result stays on screen across the run and nails beats; the world is
      // only rebuilt when the dial asks for a different one
      if (stage === S_WSETUP || this._builtFor !== this.mode) this._buildWorld();
      this._did = true;
    } else {
      this._whatIf = false;
      if (stage === S_LENS) {
        this._rec = [null, null, null];
        this._recDone = false;
        this._fold.reset();
        this._crowd.reset();
      } else if (stage === S_CROWD) {
        // the fold and the jar are kept: this beat only asks for the panel
        this._crowd.setSticky(this._fold.outcome === 'sticky');
      } else {
        const task = BEAT_TASK[stage];
        if (task?.site) {
          this._site = task.site;
          this._to = task.to;
        }
        this._fold.reset();
        this._crowd.setSticky(false);
      }
      this._did = false;
    }
    this.requestUiUpdate?.();
  }

  /** The what-if world: the outside minus bead already swapped for an oily one. */
  _buildWorld() {
    const real = this.mode !== 'on';
    this._fold.reset();
    this._fold.apply('out-a', 'oily');
    this._crowd.reset();
    this._crowd.open();
    this._crowd.setSticky(real);
    this._blood.reset();
    this._blood.start(real ? 'sickling' : 'calm');
    this._jammed = false;
    this._runDone = false;
    this._builtFor = this.mode;
  }

  // -- controls ---------------------------------------------------------------------------

  isControlHidden(id) {
    const dial = id === 'off' || id === 'on';
    if (this._whatIf) return this.stage === S_WSETUP || !dial;
    if (dial || this.stage === S_LENS) return true;
    if (id === 'crowd' && this._crowd.opened) return true;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'off' || id === 'on') return false;
    return this._fold.busy || this._crowd.busy;
  }

  getControlValue(id) {
    if (id === 'site') return this._site;
    if (id === 'to') return this._to;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'site') this._site = String(value);
    else if (id === 'to') this._to = String(value);
    else if (id === 'refold') this._fold.apply(this._site, this._to);
    else if (id === 'crowd') this._crowd.open();
    else if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._buildWorld();
    }
    this.requestUiUpdate?.();
  }

  // -- pointer ---------------------------------------------------------------------------

  pointerUp(p) {
    if (this._whatIf || this.stage === S_LENS) return;
    if (inside(p, LAY.crowd)) {
      if (this._crowd.open()) this.requestUiUpdate?.();
      return;
    }
    const i = this._hitBead(p);
    if (i < 0) return;
    const site = SITES.find((q) => q.idx === i);
    if (site) {
      this._site = site.id;
      this.requestUiUpdate?.();
    }
  }

  /** Which bead is under the finger, in the same coordinates the fold is drawn in. */
  _hitBead(p) {
    const box = LAY.fold;
    if (p.x < box.x || p.x > box.x + box.w || p.y < box.y || p.y > box.y + box.h) return -1;
    let best = -1, bestD = 1e9;
    for (let i = 0; i < CHAIN.length; i++) {
      const q = beadPos(this._fold, i, box.cx, box.cy, 1, 0);
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < q.r + 6 && d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  // -- the frame -------------------------------------------------------------------------

  update(d) {
    if (this._fold.step(d) === 'landed') this._onLanded();
    this._crowd.step(d);
    const ev = this._blood.step(d);
    if (ev === 'jam' && !this._jammed) {
      this._jammed = true;
      this.celebrate(495, 420);
    }
    if (ev) this._runDone = true;
  }

  /** The fold has landed: tell the jar, and write one line in the record. */
  _onLanded() {
    if (this._whatIf) return;
    const oc = this._fold.outcome;
    this._crowd.setSticky(oc === 'sticky');
    const i = OUTCOME_ORDER.indexOf(oc);
    if (i >= 0 && !this._rec[i]) {
      const site = this._fold.swap.site;
      this._rec[i] = { where: site.where, to: CLS[this._fold.swap.to].label };
      if (this._rec.every(Boolean) && !this._recDone) {
        this._recDone = true;
        this.celebrate(168, 424, 30);
      }
    }
    this._did = true;
    this.requestUiUpdate?.();
  }

  busy() {
    return this._fold.busy || this._crowd.busy || this._blood.busy;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 20, 660, 500);
    // the very first frame, drawn before the host has said which beat this is:
    // panels only, no chips, so no two frames of a beat contradict each other
    const silent = this.clock <= 0;
    if (this._whatIf) this._drawWhatIf(ctx, c, t, silent);
    else this._drawObserve(ctx, c, t, silent);
  }

  // -- the observe side -------------------------------------------------------------------

  _drawObserve(ctx, c, t, silent) {
    const done = this._rec.filter(Boolean).length;
    if (!silent) {
      pill(ctx, c, this._caseText(), 16, 30, { bg: c.s1, size: 15, align: 'left' });
      pill(ctx, c, done === 3 ? 'three outcomes, one bead' : '1 bead of 300', 664, 30,
        { bg: done === 3 ? c.good : c.labelMuted, size: 14, align: 'right' });
    }
    drawFoldPanel(ctx, c, {
      box: LAY.fold, fold: this._fold, t, silent, sel: this._fold.busy ? -1 : siteById(this._site).idx,
    });
    drawCrowdPanel(ctx, c, {
      box: LAY.crowd, crowd: this._crowd, t, silent,
      // beat 4 ends "Crowd panel", so the panel is asked for again there
      showHint: !this._crowd.opened && !!this._fold.outcome
        && (this.stage === S_CROWD || this.stage === S_SAME),
    });
    this._drawRecord(ctx, c, done, silent);
    drawChainDots(ctx, c, LAY.dots, this._fold.swap ? this._fold.swap.site.idx : -1);

    if (silent) return;
    const hint = HINT[this.stage];
    if (hint && !this._did) {
      pill(ctx, c, hint, LAY.fold.cx, LAY.fold.cy + 88,
        { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The three cases the learner has found, one line each. */
  _drawRecord(ctx, c, done, silent) {
    const box = LAY.log;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    if (silent) return;
    pill(ctx, c, `your record: ${done} of 3`, box.x + 16, box.y + 24,
      { bg: done === 3 ? c.good : c.labelMuted, size: 14, align: 'left' });
    OUTCOME_ORDER.forEach((id, i) => {
      const oc = OUTCOMES[id];
      const rec = this._rec[i];
      const y = box.y + 62 + i * 32;
      if (rec) {
        pill(ctx, c, `${oc.short}: ${rec.where} \u2192 ${rec.to}`, box.x + 40, y,
          { bg: c[oc.col], size: 14, align: 'left' });
        drawMark(ctx, c, box.x + 26, y, 0.8, 'tick', c[oc.col]);
        return;
      }
      // not found yet: a plain dim line, so nothing shouts before it is earned
      ctx.beginPath();
      ctx.arc(box.x + 26, y, 6, 0, Math.PI * 2);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${oc.short}: ?`, box.x + 40, y + 1);
    });
  }

  /** The state chip: which bead is swapped for which, or that none is. */
  _caseText() {
    const swap = this._fold.swap;
    if (!swap) return 'no bead changed yet';
    return `${swap.site.where} ${CHAIN[swap.site.idx].code} \u2192 ${SWAP_IN[swap.to]}`;
  }

  // -- the what-if side -------------------------------------------------------------------

  _drawWhatIf(ctx, c, t, silent) {
    const real = this.mode !== 'on';
    const setup = this.stage === S_WSETUP;
    if (!silent) {
      pill(ctx, c, real ? "Kabir's rule: OFF" : "Kabir's rule: ON", 16, 30,
        { bg: real ? c.good : c.warning, size: 15, align: 'left' });
      pill(ctx, c, 'outside minus \u2192 oily', 664, 30, { bg: c.s1, size: 14, align: 'right' });
    }
    drawFoldPanel(ctx, c, { box: LAY.fold, fold: this._fold, t, silent });
    drawKabir(ctx, c, 62, 274, 0.3, setup ? 'think' : real ? 'oops' : 'proud', t);
    drawCrowdPanel(ctx, c, {
      box: LAY.crowd, crowd: this._crowd, t, silent,
      miss: real ? null : 'really: rods form',
    });
    drawBloodPanel(ctx, c, { box: LAY.dots, blood: this._blood, shut: setup, silent });

    if (silent) return;
    this._drawVerdict(ctx, c, real, this.stage === S_WNAILS);
    if (setup) {
      const cx = LAY.dots.x + LAY.dots.w / 2;
      pill(ctx, c, 'predict first', cx, LAY.dots.y + 44, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'does anything go wrong?', cx, LAY.dots.y + 88,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    this._drawBloodVerdict(ctx, c, real);
    if (this.stage === S_WRUN && !this._dialled && !this._runDone) {
      pill(ctx, c, 'turn the dial', 340, 30, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** What the blood panel reads once the run has landed. */
  _drawBloodVerdict(ctx, c, real) {
    const box = LAY.dots;
    let text, bg;
    if (!real) { text = 'the blood: fine'; bg = c.labelMuted; }
    else if (this._blood.jam >= 1) { text = `sickles: ${this._blood.jam} jam the vessel`; bg = c.bad; }
    else { text = 'the rod is still sweeping'; bg = c.s2; }
    const p = popAt(this._blood.t, 0.2);
    pill(ctx, c, text, box.x + box.w / 2, box.y + box.h - 18, { bg, size: 14, ...(p || {}) });
  }

  /**
   * The corner card: on the run beat it is the state of the swap, and on the
   * nails beat the same three short takeaways with a mark against each.
   */
  _drawVerdict(ctx, c, real, nails) {
    const box = LAY.log;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, nails ? 'what this nails' : 'the swap', box.x + 16, box.y + 24,
      { bg: c.accent, size: 14, align: 'left' });
    const rows = [
      { text: 'fold: intact', col: c.good, at: 0.2, mark: 'tick' },
      { text: 'pocket: fits', col: c.s3, at: 0.55, mark: 'tick' },
      real
        ? { text: 'fails in a crowd', col: c.warning, at: 0.9, mark: 'tick', wait: 'run' }
        : { text: "Kabir's rule is wrong", col: c.bad, at: 0.9, mark: 'cross', wait: 'run' },
    ];
    rows.forEach((r, i) => {
      let at = nails ? r.at : 0;
      if (r.wait === 'run' && !this._runDone) at = null;
      const q = at == null ? null : popAt(this.age, at);
      if (!q) return;
      const y = box.y + 66 + i * 32;
      pill(ctx, c, r.text, box.x + 40, y, { bg: r.col, size: 14, align: 'left', ...q });
      drawMark(ctx, c, box.x + 26, y, 0.8 * (q.scale ?? 1), r.mark, r.col);
    });
  }
}

function inside(p, box) {
  return p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
}
