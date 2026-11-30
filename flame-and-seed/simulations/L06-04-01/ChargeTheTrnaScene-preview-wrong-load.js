/**
 * ChargeTheTrnaScene-preview-wrong-load - blk-l06-04-01-s05 (what-if). Kabir
 * forces a wrong bead onto a tRNA. The sim lets him, and the dial decides what
 * the cell does about it: with the load forced, the tRNA sails into the
 * ribosome and the ribosome takes the bead without looking at it.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup - Kabir with the bead in his hand, the pocket on the enzyme, and
 *              the question to answer before anything moves. No controls.
 *   1 run   - the dial. OFF: the real cell, where the wrong bead does not fit
 *              pocket 2 and the enzyme throws it back. ON: the forced load, the
 *              bead goes on the hook anyway, the tRNA docks, and the ribosome
 *              takes the bead without checking it.
 *   2 nails - the result stays; the two short takeaways pop.
 *
 * Canvas: the bead being pushed on, the tRNA sailing into the ribosome and the
 * bead leaving the hook for the chain are the model. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, leader, darken, alpha, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import {
  TRNAS, trnaAt, drawAdaptor, adaptorHook, drawEnzyme, drawRibo, drawPairing,
  codonRow, baseTile, chainBead, drawKabir, drawMark, inBox,
} from './ChargeTrnaKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const STEP_SETUP = 'setup', STEP_RUN = 'run', STEP_NAILS = 'nails';
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The bench: Kabir, the enzyme with its pocket, the tRNA, tomorrow's ribosome. */
const L = {
  kabir: { x: 100, y: 430, s: 0.6 },
  enz: { x: 246, y: 300, s: 0.72 },
  tiles: { x: 392, y: 316, s: 1.15 },
  slot: { x: 566, y: 286 },
  ribo: { x: 566, y: 300, s: 0.92 },
  tapeY: 314,
  chainY: 452,
  chainX0: 330,
  chainPitch: 42,
};
const DUR = { push: 0.7, sail: 0.9, pair: 0.45, join: 0.75, refuse: 1.1 };

const easeIn = (u) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

export class ChargeTheTrnaScenePreviewWrongLoad extends StoryScene {
  static CONTINUOUS = false;   // the two runs are short phases: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir holds a bead that does not belong to the clover leaf beside him. With the load turned off, the real cell ' +
    'refuses it: the charging enzyme\'s pocket does not fit the wrong bead and throws it back, so the chain stays ' +
    'as it was. With the load turned on, the bead is forced onto the hook, the tRNA sails into a dashed ribosome, ' +
    'its anticodon pairs with the codon, and the ribosome puts the wrong bead on the chain without checking it. The ' +
    'ribosome trusts the hook, and the check happened earlier, at the charging enzyme.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's forced load: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's forced load: ON", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._reset();
  }

  _reset() {
    this._ph = 'idle';
    this._q = [];
    this._t = 0;
    this._chain = [];
    this._onHook = false;
    this._docked = false;
    this._wrong = null;
    this._mark = null;
  }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    this._ph = 'idle';
    this._q = [];
    this._t = 0;
    this._mark = null;
    if (stage === S_SETUP) {
      this._wrong = this._wrongBead();
    }
  }

  /** A bead that is not the one this tRNA's enzyme wants. */
  _wrongBead() {
    const tr = trnaAt(this._k());
    return (TRNAS.find((t) => t.bead !== tr.bead) || TRNAS[1]).bead;
  }

  _k() {
    return 0;
  }

  // -- The dial -------------------------------------------------------------------

  _setMode(m) {
    this.mode = m;
    this._dialled = true;
    this._chain = [];
    this._onHook = false;
    this._docked = false;
    this._mark = null;
    this._begin(m === 'on' ? ['push', 'sail', 'pair', 'join'] : ['refuse']);
  }

  _begin(list) {
    this._q = list.slice();
    this._t = 0;
    this._ph = this._q.shift();
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._ph === 'idle') return;
    this._t += d;
    if (this._t < (DUR[this._ph] || 0.6)) return;
    this._t = 0;
    this._end(this._ph);
    this._ph = this._q.length ? this._q.shift() : 'idle';
    if (this._ph === 'idle') this.requestUiUpdate?.();
  }

  _end(ph) {
    const t = this.clock;
    if (ph === 'push') { this._onHook = true; this._mark = { text: 'forced on', col: this.colors.warning, t }; }
    else if (ph === 'sail') { this._docked = true; }
    else if (ph === 'pair') this._mark = { text: 'anticodon pairs', col: this.colors.good, t };
    else if (ph === 'join') {
      this._onHook = false;
      this._chain.push(this._wrong);
      this.celebrate(L.chainX0 + (this._chain.length - 1) * L.chainPitch, L.chainY, 12);
      this._mark = { text: 'the ribosome takes it', col: this.colors.bad, t };
    } else if (ph === 'refuse') {
      this._mark = { text: 'pocket 2 says no', col: this.colors.good, t };
    }
  }

  // -- Controls --------------------------------------------------------------------

  isControlHidden() {
    return this.stage === S_SETUP;
  }

  isControlDisabled() {
    return this._ph !== 'idle';
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') this._setMode(id);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP || this._ph !== 'idle') return;
    if (inBox(p, L.tiles.x, L.tiles.y - 60, 90, 190)) this._setMode('on');
  }

  busy() {
    return this._ph !== 'idle';
  }

  // -- Drawing ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, 470);
    this._drawBench(ctx, c, t);
    this._drawChips(ctx, c, t);
    drawKabir(ctx, c, L.kabir.x, L.kabir.y, L.kabir.s,
      this._chain.length ? 'oops' : this._dialled ? 'proud' : 'think', t);
  }

  /** Where the tRNA is now: at the enzyme, or sailing into the ribosome. */
  _tiles(t) {
    if (this._ph === 'sail') {
      const u = easeIn(Math.min(1, this._t / DUR.sail));
      return {
        x: L.tiles.x + (L.slot.x - L.tiles.x) * u,
        y: L.tiles.y + (L.slot.y - L.tiles.y) * u,
        s: L.tiles.s + (1.05 - L.tiles.s) * u,
      };
    }
    if (this._docked) return { x: L.slot.x, y: L.slot.y, s: 1.05 };
    return { x: L.tiles.x, y: L.tiles.y, s: L.tiles.s };
  }

  _drawBench(ctx, c, t) {
    const tr = trnaAt(this._k());
    const wrong = this._wrong || this._wrongBead();
    const tiles = this._tiles(t);
    const hook = adaptorHook(tiles.x, tiles.y, tiles.s);
    const p2 = { x: L.enz.x, y: L.enz.y - 46 * L.enz.s, r: 25 * L.enz.s };
    // the enzyme, still gripping the tRNA while it is not sailing
    drawEnzyme(ctx, c, {
      x: L.enz.x, y: L.enz.y, s: L.enz.s, t,
      grip: this._docked || this._ph === 'sail' ? null : { x: L.tiles.x, y: L.tiles.y },
      lift: 1, open: true, pocket: null,
      mood: this._ph === 'refuse' ? 'squint' : 'calm',
      flash: this._ph === 'refuse' && this._t > DUR.refuse * 0.45 ? 1 : 0,
    });
    // the ribosome of tomorrow
    drawRibo(ctx, c, { x: L.ribo.x, y: L.ribo.y, s: L.ribo.s, ghost: true });
    pill(ctx, c, 'tomorrow', L.ribo.x, L.ribo.y - 108, { bg: c.s5, size: 14 });
    // the message, with the codon under the channel
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(424, L.tapeY);
    ctx.lineTo(660, L.tapeY);
    ctx.stroke();
    ctx.restore();
    ['A', 'G'].forEach((b, i) => baseTile(ctx, c, b, 446 + i * 40, L.tapeY, 12, { dim: true }));
    baseTile(ctx, c, 'C', 646, L.tapeY, 12, { dim: true });
    codonRow(ctx, c, tr.codon, L.ribo.x, L.tapeY, 30, 14);
    // the tRNA
    drawAdaptor(ctx, c, {
      x: tiles.x, y: tiles.y, s: tiles.s, t, anticodon: tr.anticodon,
      bead: this._onHook ? wrong : null,
    });
    if (this._docked || this._ph === 'pair' || this._ph === 'join' || this._ph === 'sail') {
      const mid = (L.slot.y + L.tapeY) / 2;
      drawPairing(ctx, c, L.slot.x, mid - 4, mid + 4, 30);
    }
    // the bead: in Kabir's hand, in flight, on the hook, or on the chain
    const from = { x: 132, y: 372 };
    if (this._ph === 'push') {
      const u = easeIn(Math.min(1, this._t / DUR.push));
      chainBead(ctx, c, wrong, from.x + (hook.x - from.x) * u, from.y + (hook.y - from.y) * u - 30 * Math.sin(Math.PI * u), 13);
    } else if (this._ph === 'refuse') {
      const u = Math.min(1, this._t / DUR.refuse);
      const hit = DUR.refuse * 0.55;
      if (u * DUR.refuse <= hit) {
        const e = easeIn((u * DUR.refuse) / hit);
        chainBead(ctx, c, wrong, from.x + (hook.x - from.x) * e, from.y + (hook.y - from.y) * e, 13);
      } else {
        const e = easeIn(((u * DUR.refuse) - hit) / (DUR.refuse - hit));
        chainBead(ctx, c, wrong, hook.x + (60 - hook.x) * e, hook.y + (200 - hook.y) * e, 13, { alpha: 1 - e });
      }
      if (u * DUR.refuse > hit) drawMark(ctx, c, p2.x, p2.y, false, 16);
    } else if (this._ph === 'join') {
      const u = easeIn(Math.min(1, this._t / DUR.join));
      const row = L.chainX0 + (this._chain.length - 1) * L.chainPitch;
      chainBead(ctx, c, wrong,
        hook.x + (row - hook.x) * u, hook.y + (L.chainY - hook.y) * u - 40 * Math.sin(Math.PI * u), 13);
    } else if (!this._onHook && !this._docked) {
      chainBead(ctx, c, wrong, from.x, from.y, 13, { alpha: 0.9 });
    }
    // the chain
    if (this._chain.length) {
      ctx.save();
      ctx.strokeStyle = darken(c.stroke, 0.1);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(L.chainX0 - 18, L.chainY);
      ctx.lineTo(L.chainX0 + (this._chain.length - 1) * L.chainPitch + 18, L.chainY);
      ctx.stroke();
      ctx.restore();
      this._chain.forEach((b, i) => chainBead(ctx, c, b, L.chainX0 + i * L.chainPitch, L.chainY, 15));
    }
  }

  _drawChips(ctx, c, t) {
    const tr = trnaAt(this._k());
    const tag = {
      [S_SETUP]: "Kabir's rule",
      [S_RUN]: this.mode === 'on' ? 'the ribosome: no check' : 'the pocket: no fit',
      [S_NAILS]: 'the check was earlier',
    }[this.stage];
    pill(ctx, c, tag, 24, 24, { bg: c.s3, size: 15, align: 'left' });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict: will it notice?', 340, 96, {
        bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4),
      });
      pill(ctx, c, 'wrong bead', 140, 336, { bg: c.bad, size: 14 });
      leader(ctx, 140, 350, 132, 362, alpha(c.bad, 0.8));
      return;
    }
    pill(ctx, c, `codon ${tr.codon}`, 656, 24, { bg: c.accent, size: 14, align: 'right' });
    // the two worlds, marked against each other
    const p = this.stage === S_NAILS
      ? popAt(this.age, 0.25)
      : popAt(this._mark ? this._mark.t : 0, 0.4);
    if (this.mode === 'on') {
      if (p) pill(ctx, c, 'wrong bead on the chain', 340, 96, { bg: c.bad, size: 15, ...p });
      if (p && this.stage !== S_NAILS) {
        pill(ctx, c, 'the ribosome never asks', 340, 134, { bg: c.warning, size: 14, ...p });
      }
      pill(ctx, c, 'real: the pocket says no', 340, this.stage === S_NAILS ? 134 : 170, { bg: c.good, size: 14 });
    } else {
      if (p) pill(ctx, c, 'the chain never changes', 340, 96, { bg: c.good, size: 15, ...p });
      pill(ctx, c, 'this is what really happens', 340, 134, { bg: c.labelMuted, size: 14 });
    }
    if (this.stage === S_NAILS) {
      const q = popAt(this.age, 0.2);
      if (q) pill(ctx, c, 'the ribosome trusts the hook', 340, 206, { bg: c.s5, size: 15, ...q });
    } else if (this._mark) {
      const q = popAt(this._mark.t, 0);
      if (q) pill(ctx, c, this._mark.text, 340, 396, { bg: this._mark.col, size: 15, ...q });
    }
  }
}
