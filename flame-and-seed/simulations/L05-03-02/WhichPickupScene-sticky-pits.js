/**
 * WhichPickupScene-sticky-pits - blk-l05-03-02-s05 (what-if). Kabir's rule:
 * receptors that bind anything. The dial is his, not the cell's. With it OFF
 * the pits are sharp pockets and the cell's heap fills with cholesterol
 * packets; with it ON every pocket is a wide mouth that takes whatever bumps
 * into it, the vesicles carry the bath's mix, and the heap fills with rubbish
 * while the cell starves of the one thing it needed.
 *
 * Beats (splitSteps() counts 3):
 *   0 setup  - the wall, the pits, and the one packet in a hundred out in the
 *              bath. Controls hidden: the learner must commit to a prediction
 *              first ("predict: what is in the pit bubbles?").
 *   1 run    - the OFF/ON dial appears and a real dial is drawn in the wall.
 *              Turning it re-runs eight vesicles; the heap and the two tallies
 *              are the result.
 *   2 nails  - the result stays up, the dial stays live, and the takeaway
 *              chips land.
 *
 * Canvas: bubbles budding, vesicles sinking into the cell and the heap filling
 * are all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, mix, darken, alpha, rr, mulberry32 } from '../shared/StoryKit.js';
import {
  LAY_WHATIF, Surface, drawThing, drawReceptor, drawCellFace, cardText, makeBath,
} from './WhichPickKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** Vesicles in one run of the cell. */
const RUN_N = 8;
/** Things in one vesicle. */
const PER_VES = 9;
/** Heap layout: how the swallowed things pile up inside the cell. */
const HEAP = LAY_WHATIF.heap;
const heapPos = (k) => {
  const col = k % HEAP.cols, row = Math.floor(k / HEAP.cols);
  const jx = ((k * 37) % 11) - 5, jy = ((k * 53) % 9) - 4;
  return {
    x: HEAP.x + (col + 0.5) * (HEAP.w / HEAP.cols) + jx,
    y: HEAP.y + 12 + row * 30 + jy,
  };
};

export class WhichPickupSceneStickyPits extends StoryScene {
  static CONTINUOUS = false;    // a run of vesicles, then it rests: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s rule: receptors that bind anything. With the dial off, the pits are sharp pockets and eight vesicles ' +
    'bring in sixty-four cholesterol packets and eight other things, and the cell is content. With the dial on, ' +
    'every pocket is wide enough for anything: the vesicles carry the bath\'s own mix, the cell takes in no packets ' +
    'at all and seventy-two things it did not need, and its face goes to crosses. A receptor is worth what it ' +
    'refuses.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Kabir\'s rule: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s rule: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    const L = LAY_WHATIF;
    this._surf = new Surface(mulberry32(9091), {
      wall: L.wall,
      bath: L.bath,
      bathItems: makeBath(mulberry32(2468), L.bath, 20, 5, { packetAt: 64 }),
      pits: L.pits,
      dimpleW: 50,
      dimpleD: 26,
      restY: L.restY,
      goneY: L.goneY,
      inside: L.cell,
      face: { ...L.face, mood: 'watch' },
      vesR: 17,
    });
    this._surf.live = false;
    this._surf.hold = false;
    this.mode = 'off';
    this._dialled = false;
    this._store = [];            // what the cell has swallowed, in order
    this._verdict = -1;          // seconds since the run finished
    this._dialledAt = -1;
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    if (stage === S_SETUP) {
      this._surf.reset({ pits: LAY_WHATIF.pits });
      this._store = [];
      this._surf.packets = true;
      this._surf.blunt = false;
      this._surf.face.mood = 'watch';
    } else if (stage === S_RUN || stage === S_NAILS) {
      if (!this._dialled) {
        // a lesson resumed on the run beat: show the real world, run and all
        this.mode = 'off';
        this._dialled = true;
        this._surf.blunt = false;
        this._start();
      } else if (this._store.length === 0 && !this._surf.busy) this._start(stage === S_NAILS);
    }
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden() {
    return this.stage === S_SETUP;
  }

  isControlDisabled(id) {
    if (id === 'again') return this._surf.scriptLeft > 0 || this._surf.busy;
    return false;
  }

  onControlChange(id) {
    this.animateFor?.();
    if (this._guard(id)) {
      if (id === 'off' || id === 'on') {
        this.mode = id;
        this._dialled = true;
        this._dialledAt = 0;
        this._surf.blunt = id === 'on';
        this._start();
      } else if (id === 'again') this._start();
    }
    this.requestUiUpdate?.();
  }

  _start(fast) {
    this._store = [];
    this._verdict = -1;
    this._surf.clear();
    this._surf.blunt = this.mode === 'on';
    this._surf.cadence = fast ? 0.5 : 1.35;
    this._surf.start(RUN_N, true);
    this._surf.face.mood = 'watch';
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    for (const e of this._surf.advance(d)) {
      if (e.type === 'absorb') for (const k of e.contents) this._store.push(k);
    }
    if (this._dialledAt >= 0 && this._dialledAt < 1.2) this._dialledAt += d;
    if (this._verdict >= 0 && this._verdict < 1.4) this._verdict += d;
    const packets = this._store.filter((k) => k === 'packet').length;
    const left = this._surf.scriptLeft;
    if (this._verdict < 0 && left === 0 && this._store.length >= RUN_N * PER_VES) {
      this._verdict = 0;
      this._surf.face.mood = this.mode === 'on' || packets < RUN_N ? 'sick' : 'happy';
      this.celebrate(LAY_WHATIF.face.x, LAY_WHATIF.face.y - 40, 26);
    }
  }

  busy() {
    return this._surf.busy || this._runLeft > 0;
  }

  // -- Pointer: the dial drawn in the wall is a real control ------------------------

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    const d = LAY_WHATIF.dial;
    if (Math.hypot(p.x - d.x, p.y - d.y) > 40) return;
    this.onControlChange(this.mode === 'on' ? 'off' : 'on', true);
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 500);
    this._bathPanel(ctx, c, t);
    this._cell(ctx, c, t);
    this._heap(ctx, c, t);
    this._surf.drawWall(ctx, c);
    this._surf.drawPits(ctx, c, t);
    this._dial(ctx, c, t);
    this._surf.drawVesicles(ctx, c, t);
    this._cards(ctx, c, t);
    this._faceNote(ctx, c, t);
    this._chips(ctx, c, t);
  }

  _bathPanel(ctx, c, t) {
    const b = LAY_WHATIF.bath;
    const col = mix(c.bgSurface, c.water, 0.1);
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.save();
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.clip();
    for (const it of this._surf.bathItems) {
      const x = it.x + Math.sin(t * it.sp + it.ph) * it.ax;
      const y = it.y + Math.cos(t * it.sp * 0.8 + it.ph) * it.ay;
      drawThing(ctx, c, it.k, x, y, it.s, { phase: it.ph + t });
    }
    const p = this._surf.bathItems.find((it) => it.k === 'packet');
    if (p) {
      const x = p.x + Math.sin(t * p.sp + p.ph) * p.ax;
      const y = p.y + Math.cos(t * p.sp * 0.8 + p.ph) * p.ay;
      ctx.save();
      ctx.strokeStyle = c.s2;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = alpha(c.water, 0.55);
    ctx.lineWidth = 2;
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.stroke();
  }

  /** The cell: a lit pocket under the wall, the heap, and the face. */
  _cell(ctx, c, t) {
    const L = LAY_WHATIF;
    const col = mix(c.bgSurface, c.s5, 0.3);
    rr(ctx, L.cell.x, L.cell.y, L.cell.w, L.cell.h, 26);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, L.cell.x, L.cell.y, L.cell.w, L.cell.h, 26);
    ctx.fillStyle = col;
    ctx.fill();
    const g = ctx.createLinearGradient(0, L.cell.y, 0, L.cell.y + 80);
    g.addColorStop(0, alpha(darken(col, 0.55), 0.85));
    g.addColorStop(1, alpha(darken(col, 0.55), 0));
    ctx.fillStyle = g;
    ctx.fillRect(L.cell.x, L.cell.y, L.cell.w, 80);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2.5;
    rr(ctx, L.cell.x, L.cell.y, L.cell.w, L.cell.h, 26);
    ctx.stroke();
    drawCellFace(ctx, c, L.face.x, L.face.y, L.face.r, this._surf.face.mood, t);
  }

  /** What the cell has swallowed, piled up. */
  _heap(ctx, c, t) {
    for (let i = 0; i < this._store.length; i++) {
      const p = heapPos(i);
      const grow = Math.max(0, Math.min(1, (i - (this._store.length - 12)) / 12));
      drawThing(ctx, c, this._store[i], p.x, p.y, 0.95, { alpha: 0.55 + 0.45 * grow, phase: t + i });
    }
  }

  /** Kabir's dial, drawn in the wall: a sharp pocket or a wide one. */
  _dial(ctx, c, t) {
    const d = LAY_WHATIF.dial;
    const on = this.mode === 'on';
    const col = on ? mix(c.s6, c.s2, 0.45) : c.s5;
    ctx.save();
    ctx.beginPath();
    ctx.arc(d.x, d.y, 36, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgDeep, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(d.x, d.y, 33, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, col, 0.22);
    ctx.fill();
    ctx.strokeStyle = on ? c.warning : c.stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    drawReceptor(ctx, c, d.x, d.y + 6, on ? 24 : 15, 20, { blunt: on, filled: !on, phase: t });
    // the pointer, so it reads as a dial the learner can turn
    const a = on ? -0.5 : -2.5;
    ctx.save();
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x + Math.cos(a) * 30, d.y + Math.sin(a) * 30);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(d.x + Math.cos(a) * 30, d.y + Math.sin(a) * 30, 5, 0, Math.PI * 2);
    ctx.fillStyle = on ? c.warning : c.accent;
    ctx.fill();
    ctx.restore();
    cardText(ctx, c, d.x, d.y + 56, on ? 'binds anything' : 'fits one', {
      size: 14, align: 'center', col: on ? c.warning : c.labelMuted,
    });
  }

  /** What is inside the cell, in words, under the face. */
  _faceNote(ctx, c, t) {
    const n = this._store.length;
    if (n === 0) {
      pill(ctx, c, 'nothing swallowed yet', 340, 366, { bg: c.labelMuted, size: 14 });
    } else {
      const junk = n - this._store.filter((k) => k === 'packet').length;
      pill(ctx, c, `inside the cell: ${junk} things it did not need`, 340, 366, {
        bg: junk > n / 2 ? c.warning : c.labelMuted, size: 14,
      });
    }
  }

  /** The two tallies: packets in, and everything else in. */
  _cards(ctx, c, t) {
    const L = LAY_WHATIF;
    const packets = this._store.filter((k) => k === 'packet').length;
    const other = this._store.length - packets;
    const rows = [
      { k: L.card, label: 'packets in', n: packets, col: c.s2 },
      { k: L.card2, label: 'other things in', n: other, col: c.s1 },
    ];
    for (const r of rows) {
      drawCard(ctx, c, r.k.x, r.k.y, r.k.w, r.k.h);
      cardText(ctx, c, r.k.x + 16, r.k.y + 24, r.label, { size: 14, col: c.labelMuted });
      cardText(ctx, c, r.k.x + 16, r.k.y + 52, String(r.n), { size: 30, weight: 800, display: true, col: r.col });
      drawThing(ctx, c, 'packet', r.k.x + r.k.w - 26, r.k.y + 50, 1.1, { alpha: r.n > 0 ? 1 : 0.3 });
    }
  }

  _chips(ctx, c, t) {
    const L = LAY_WHATIF;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const packets = this._store.filter((k) => k === 'packet').length;
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'outside: the bath', L.bath.x, 20, { bg: c.s1, size: 15, align: 'left' });
      pill(ctx, c, 'one packet in every hundred', L.bath.x + L.bath.w, 20, { bg: c.s2, size: 15, align: 'right' });
      pill(ctx, c, 'pits line the wall', L.pits[1], 170, { bg: c.s5, size: 15 });
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'predict: what is inside?', 430, 252, { bg: c.warning, size: 16, ...q });
      return;
    }
    if (this.stage === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', L.bath.x, 20, { bg: c.accent, size: 15, align: 'left', scale: pulse });
      } else if (this._verdict < 0) {
        pill(ctx, c, 'the cell is swallowing', L.bath.x + L.bath.w, 20, { bg: c.s5, size: 15, align: 'right' });
      } else {
        this._verdictChip(ctx, c, packets);
      }
    }
    if (this.stage === S_NAILS) {
      if (this._verdict >= 0) this._verdictChip(ctx, c, packets);
      // the takeaways sit up in the bath, where nothing is happening by now
      const q = this._verdict >= 0 ? popAt(this._verdict + 0.5, 0) : null;
      pill(ctx, c, 'a receptor is worth what it refuses', 340, 104, { bg: c.s5, size: 16, ...(q || {}) });
      pill(ctx, c, 'the same pockets listen, later', 340, 144, { bg: c.labelMuted, size: 14, ...(q || {}) });
    }
  }

  _verdictChip(ctx, c, packets) {
    const q = this._verdict >= 0 ? popAt(this._verdict, 0) : null;
    if (packets >= RUN_N * 8) {
      pill(ctx, c, 'every vesicle was packets', 660, 20, { bg: c.good, size: 16, align: 'right', ...(q || {}) });
    } else if (packets === 0) {
      pill(ctx, c, 'no packets at all: starving', 660, 20, { bg: c.bad, size: 16, align: 'right', ...(q || {}) });
    } else {
      pill(ctx, c, 'a trickle of packets', 660, 20, { bg: c.warning, size: 16, align: 'right', ...(q || {}) });
    }
  }
}
