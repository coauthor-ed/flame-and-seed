/**
 * FileItSceneOneKingdomProkaryotes - blk-l08-06-02-s05 (what-if). Kabir files
 * the hot-spring microbe in with the yoghurt bacterium, and the scene marks the
 * three things that filing gets wrong.
 *
 * Beats (splitSteps counts 3, the STEP ids):
 *   0 setup  - the two of them in one prokaryote drawer, Kabir's filing, and the
 *              prediction chip. Every control is hidden: the learner commits
 *              before the dial unlocks.
 *   1 run    - the "one prokaryote drawer" dial. ON keeps the old filing, and
 *              its three claims come out ticked while each is marked against
 *              what was measured. OFF splits the drawer into Bacteria and
 *              Archaea and the microbe walks into its own.
 *   2 nails  - the result stays up, with the two short takeaway chips.
 *
 * Canvas: the drawer splitting, the microbe walking out of it and the three
 * verdicts landing are motion; the predictions are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawCard, pill, popAt, mix, rr, alpha,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  DOMAINS, drawCreature, drawWideDrawer, LAY,
  rnaDiff, drawTick, drawCross,
} from './FileItKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** Seconds for the drawer to split (and the same for the microbe's walk). */
const SPLIT_S = 1.4;
/**
 * The three things the filing predicts, and what is actually measured. Every one
 * of them is a real difference: archaean walls are not peptidoglycan, archaean
 * copying enzymes are nearer the eukaryotic ones than the bacterial ones, and
 * most common antibiotics do not touch them.
 */
const CLAIMS = [
  { thing: 'cell wall', claim: "a bacterium's", measured: 'a wall of its own' },
  { thing: 'copying enzymes', claim: "a bacterium's", measured: 'nearer to ours' },
  { thing: 'common antibiotics', claim: 'it dies', measured: 'most miss it' },
];
const ROWS = { y: 132, pitch: 88, h: 78 };

export class FileItSceneOneKingdomProkaryotes extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if. Kabir files a hot-spring microbe in the same drawer as a bacterium from yoghurt. The ' +
    'one-prokaryote-drawer dial keeps that filing: it predicts the hot-spring microbe has a bacterium\u2019s ' +
    'cell wall, a bacterium\u2019s copying enzymes, and that common antibiotics kill it. All three are wrong. ' +
    'Its wall is unlike any bacterium\u2019s, its copying enzymes are nearer to ours, and most common ' +
    'antibiotics miss it. With the dial off, the drawer splits into Bacteria and Archaea and the ' +
    'hot-spring microbe walks into Archaea. A filing system that ignores the tape mispredicts.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'One prokaryote drawer: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'One prokaryote drawer: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._split = 0;
    this._hitT = -1;
  }

  enter(stage) {
    this._split = 0;
    this._hitT = -1;
    if (stage === S_SETUP) this._dialled = false;
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._split < 1; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._split = 0;
      this._hitT = -1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this.stage === S_SETUP) { this._split = 0; return; }
    if (this._split < 1) {
      this._split = Math.min(1, this._split + d / SPLIT_S);
      if (this._split >= 1) {
        this._hitT = 0;
        this.celebrate(LAY.card.x + LAY.card.w / 2, 200, 26);
      }
    }
    if (this._hitT >= 0) this._hitT += d;
  }

  busy() { return this.stage !== S_SETUP && this._split < 1; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawWorld(ctx, c, t);
    this._drawVerdicts(ctx, c, t);
    this._drawState(ctx, c, t);
    this._drawHint(ctx, c, t);
  }

  // -- the world: one drawer, or two -------------------------------------------

  _drawWorld(ctx, c, t) {
    const b = LAY.cab;
    pill(ctx, c, 'the drawer', b.x + 16, 104, { bg: c.s5, size: 15, align: 'left' });
    const on = this.mode === 'on';
    // the dial is the filing. ON keeps the single prokaryote drawer, whatever the
    // split clock says, so the two positions cannot draw the same picture.
    const split = !on && this._split >= 0.5;
    const e = split ? Math.min(1, (this._split - 0.5) / 0.5) : 0;
    const ee = 1 - (1 - e) * (1 - e);
    const fromY = 250;
    const toBactX = b.x + b.w - 44;
    const toBactY = 254;
    const toArchY = 344;
    if (!split) {
      drawWideDrawer(ctx, c, b.x, 176, b.w, 124, { col: 's1' });
      pill(ctx, c, 'prokaryotes', b.x + 16, 194, { bg: c.s1, size: 15, align: 'left' });
      drawCreature(ctx, c, 'yoghurt', 96, 250, 0.9, t, { mood: 'calm' });
      drawCreature(ctx, c, 'hotspring', 236, 250, 0.9, t, { mood: on ? 'calm' : 'ooh' });
      pill(ctx, c, 'yoghurt bug', 96, 286, { bg: c.s1, size: 14 });
      pill(ctx, c, 'hot-spring', 236, 286, { bg: c.s8, size: 14 });
      pill(ctx, c, 'all bacteria together', 166, 322, { bg: c.labelMuted, size: 14 });
    } else {
      this._domainBar(ctx, c, DOMAINS[0], b.x, 214, 'yoghurt', t, toBactX, fromY, toBactY, ee);
      this._domainBar(ctx, c, DOMAINS[1], b.x, 304, 'hotspring', t, 236, fromY, toArchY, ee);
      drawCross(ctx, c, 44, 400, c.bad);
      pill(ctx, c, 'not one family', 62, 400, { bg: c.bad, size: 14, align: 'left' });
    }
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.4);
      pill(ctx, c, 'predict first', 166, 358, { bg: c.warning, size: 15, ...(p ?? {}) });
      pill(ctx, c, 'what does the filing get wrong?', 166, 390, { bg: c.warning, size: 14 });
    }
    // Kabir, filing
    drawKabir(ctx, c, 86, 486, 0.62, on ? 'proud' : 'oops', t);
    pill(ctx, c, on ? 'Kabir: one drawer' : 'Kabir: oh', 310, 442, { bg: on ? c.warning : c.good, size: 15, align: 'right' });
  }

  _domainBar(ctx, c, d, x, y, specimen, t, fromX, fromY, toY, e) {
    const col = c[d.col];
    rr(ctx, x, y + 5, LAY.cab.w, 78, 11);
    ctx.fillStyle = mix(c.bgSurface, col, 0.32);
    ctx.fill();
    rr(ctx, x, y, LAY.cab.w, 78, 11);
    ctx.fillStyle = mix(c.bgSurface, col, 0.2);
    ctx.fill();
    ctx.strokeStyle = alpha(col, 0.85);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    pill(ctx, c, d.name, x + 16, y + 24, { bg: col, size: 16, align: 'left' });
    // one specimen, walking from the old drawer into the one it belongs to
    drawCreature(ctx, c, specimen, fromX, fromY + (toY - fromY) * e, 0.9, t, { mood: e < 1 ? 'ooh' : 'calm' });
  }

  // -- the three things the filing gets wrong ----------------------------------

  _drawVerdicts(ctx, c, t) {
    const card = LAY.card;
    drawCard(ctx, c, card.x, card.y, card.w, card.h);
    const asked = this.stage === S_SETUP;
    pill(ctx, c, 'three claims', card.x + 16, 100, { bg: c.warning, size: 15, align: 'left' });
    pill(ctx, c, asked ? 'not yet' : 'measured', card.x + card.w - 16, 100,
      { bg: asked ? c.labelMuted : c.accent, size: 15, align: 'right' });
    const on = this.mode === 'on';
    CLAIMS.forEach((c0, i) => {
      const y = ROWS.y + i * ROWS.pitch;
      rr(ctx, card.x + 10, y + 5, card.w - 20, ROWS.h, 11);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
      ctx.fill();
      rr(ctx, card.x + 10, y, card.w - 20, ROWS.h, 11);
      ctx.fillStyle = mix(c.bgSurface, on ? c.warning : c.accent, 0.1);
      ctx.fill();
      ctx.strokeStyle = alpha(on ? c.warning : c.accent, 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
      pill(ctx, c, c0.thing, card.x + 22, y + 22, { bg: c.s5, size: 14, align: 'left' });
      const tag = pill(ctx, c, c0.claim, card.x + card.w - 22, y + 22,
        { bg: asked ? c.warning : on ? c.warning : c.bad, size: 14, align: 'right' });
      if (!asked) drawCross(ctx, c, tag.x0 - 14, y + 22, c.bad);
      if (asked) {
        // nothing measured yet: the learner has to commit before the dial opens
        rr(ctx, card.x + 24, y + 42, card.w - 48, 26, 9);
        ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.22);
        ctx.fill();
        return;
      }
      pill(ctx, c, 'filed', card.x + 22, y + 52, { bg: c.labelMuted, size: 14, align: 'left' });
      const m = pill(ctx, c, c0.measured, card.x + card.w - 22, y + 52, { bg: c.good, size: 14, align: 'right' });
      if (this._split >= 1) drawTick(ctx, c, m.x0 - 14, y + 52, c.good);
    });
    if (asked) return;
    const n = rnaDiff('bact', 'hotspring');
    pill(ctx, c, `${n} of 50 letters apart`, card.x + card.w / 2, 424, { bg: c.s2, size: 15 });
    const old = pill(ctx, c, 'prokaryotes', card.x + 14, 458, { bg: c.labelMuted, size: 14, align: 'left' });
    drawCross(ctx, c, old.x0 + old.w + 12, 458, c.bad);
    pill(ctx, c, on ? 'two lines' : 'two domains', card.x + card.w - 14, 458,
      { bg: on ? c.warning : c.good, size: 14, align: 'right' });
  }

  _drawState(ctx, c, t) {
    const on = this.mode === 'on';
    const asked = this.stage === S_SETUP;
    pill(ctx, c, asked || on ? "Kabir's filing" : 'the tape', 26, LAY.stateY,
      { bg: asked || on ? c.warning : c.s5, size: 15, align: 'left' });
    pill(ctx, c, asked ? 'one drawer' : on ? 'one prokaryote drawer' : 'three domains', 654, LAY.stateY,
      { bg: asked || on ? c.warning : c.good, size: 15, align: 'right' });
  }

  _drawHint(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'turn the dial after you commit', W / 2, LAY.hintY, { bg: c.labelMuted, size: 15 });
      return;
    }
    let text, bg = c.accent, pop = null;
    if (this.stage === S_NAILS) {
      pop = popAt(this._hitT >= 0 ? this._hitT : 0, 0);
      text = 'three wrong predictions';
      bg = c.bad;
    } else if (!this._dialled) {
      text = 'turn the dial';
      bg = c.accent;
    } else if (this._split < 1) {
      text = this.mode === 'on' ? 'Kabir files them together' : 'the drawer splits';
      bg = c.labelMuted;
    } else {
      pop = popAt(this._hitT >= 0 ? this._hitT : 0, 0);
      text = this.mode === 'on' ? 'a filing that ignores the tape' : 'the filing fixed a wrong prediction';
      bg = this.mode === 'on' ? c.bad : c.good;
    }
    pill(ctx, c, text, W / 2, LAY.hintY, { bg, size: 15, ...(pop ?? (bg === c.accent ? pulse : {})) });
  }
}
