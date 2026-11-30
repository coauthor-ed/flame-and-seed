/**
 * RibosomeScene-one-slot - blk-l06-04-02-s05 (what-if). Kabir's one-slot
 * ribosome. He adds slots one at a time, and the tray under the machine shows
 * what each world actually manages to make: single beads, dropped beads, or one
 * chain that grows.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - one well in the machine, Kabir at the bench, and the question.
 *             Every control is hidden: the prediction comes first.
 *   1 run   - the dial. One slot: a tRNA arrives, pairs, and its bead is let go
 *             alone. Two: the pair joins, and one bead has to be dropped so the
 *             spent tRNA can get out. Three: the chain is handed forward and the
 *             spent tRNA leaves in the same motion, so the chain grows.
 *   2 nails  - the three slots named for what each one is for: one to receive,
 *             one to hold the chain, one to let it out.
 *
 * Canvas: the machine takes in a charged tRNA, joins, drops or hands on, and the
 * tray fills with what came out; labels are chips only. The anticodon on the
 * tRNA and the codon on the tape come from the one message the kit exports, so
 * the two always name the same three letters.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  LAY, drawWall, chipBox, popAt, leader, mix,
  drawMachine, drawTape, drawTrna, drawPairing, drawCard, drawReleased,
  drawFlyer, drawKabir, chainBead, mark, SlotWorld,
} from './RibosomeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const TRAY = { x: 136, y: LAY.band.y, w: 524, h: LAY.band.h };
const NAILS = [['one to exit', 240, 130], ['one to hold the chain', 398, 200], ['one to receive', 585, 180]];

export class RibosomeSceneOneSlot extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s one-slot ribosome, with a tray under it for whatever the machine manages to make. With one slot a ' +
    'charged tRNA arrives and pairs with the codon, but there is nowhere to hand a chain from, so every bead is let ' +
    'go alone and no chain ever forms. With two slots the pair joins, but one bead then has to be dropped so the spent ' +
    'tRNA can get out, so still nothing longer than a single bead comes out. With three slots the chain is handed ' +
    'forward and the empty tRNA leaves in the same motion, and a chain of five beads grows. Three slots let a chain ' +
    'grow without ever letting go: one to receive the next bead, one to hold the chain so far, one to let the spent ' +
    'tRNA out.';

  static CONTROLS = [
    { type: 'button', id: 'one', label: 'Slots: 1', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'two', label: 'Slots: 2', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'three', label: 'Slots: 3', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'one';
    this._dialled = false;
    this._world = new SlotWorld(1);
    this._auto = false;
    this._seen = { one: false, two: false, three: false };
    this._tried = 0;
    this._celebrated = false;
    this._mood = 'think';
    this._nailAge = -1;
  }

  enter(stage) {
    if (stage === S_SETUP) {
      this.mode = 'one';
      this._dialled = false;
      this._auto = false;
      this._mood = 'think';
      this._world = new SlotWorld(1);
      this._celebrated = false;
      this._nailAge = -1;
    } else if (stage === S_NAILS) {
      this.mode = 'three';
      this._dialled = true;
      this._auto = true;
      this._world = new SlotWorld(3);
      this._mood = 'proud';
      this._nailAge = 0;
      this._go();
    }
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    return id === 'run' && this._world.finished;
  }

  isControlDisabled(id) { return id === 'run' && this._world.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'one' || id === 'two' || id === 'three') {
      this.mode = id;
      this._dialled = true;
      this._mood = id === 'three' ? 'proud' : 'oops';
      this._world = new SlotWorld(id === 'one' ? 1 : id === 'two' ? 2 : 3);
      this._auto = true;
      this._go();
    } else if (id === 'run') {
      this._world = new SlotWorld(this._world.n);
      this._auto = true;
      this._go();
    }
    this.requestUiUpdate?.();
  }

  /** Start the world's next codon, if it is idle and still has codons to read. */
  _go() {
    if (this._world.busy || this._world.finished) return;
    this._world.advance({ x: 652, y: 150 });
  }

  // -- The model --------------------------------------------------------------------

  update(d) {
    const w = this._world;
    if (this._nailAge >= 0) this._nailAge += d;
    if (!w.busy) {
      if (this._auto && !w.finished) this._go();
      return;
    }
    const ev = w.step(d);
    if (ev === 'finished' || ev === 'chain-out') {
      this._auto = false;
      if (!this._seen[this.mode]) {
        this._seen[this.mode] = true;
        this._tried += 1;
      }
      if (w.best > 1 && !this._celebrated) {
        this._celebrated = true;
        this.celebrate(TRAY.x + 140, TRAY.y + 44, 30);
      }
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._world.busy || (this._auto && !this._world.finished); }

  // -- The picture -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const w = this._world;
    const lastX = LAY.slotX[2];
    const working = w.phase === 'fly' || w.phase === 'join';
    drawMachine(ctx, c, { n: w.n, hidden: true, split: 0, read: working ? 2 : -1, t });
    drawTape(ctx, c, { msg: w.msg, read: w.cycles, slip: 0, n: w.n, readSlot: working ? 2 : -1 });

    const holdX = LAY.slotX[1];
    if (w.n > 1 && w.chain.length) drawChainStraight(ctx, c, w.chain, holdX, 1);
    if (w.phase === 'drop' && w.fell) {
      chainBead(ctx, c, w.fell, holdX, LAY.chainY + w.dropU * 170, 12, {
        alpha: Math.max(0.3, 1 - w.dropU * 0.7),
      });
    }
    if (w.incoming && w.docked) {
      drawTrna(ctx, c, {
        x: lastX, y: LAY.antiY, anti: w.tri.anti,
        bead: w.chain.length ? null : w.incoming, s: 1, t,
        mood: w.phase === 'join' ? 'check' : 'idle',
      });
      for (let j = 0; j < 3; j++) {
        drawPairing(ctx, c, lastX + (j - 1) * LAY.letterPitch, {
          ok: w.phase === 'join' || w.phase === 'dock' ? true : null,
        });
      }
    }
    if (w.phase === 'fly') {
      const e = w.fly.u * w.fly.u * (3 - 2 * w.fly.u);
      drawFlyer(ctx, c, { ...w.tri, bead: w.incoming },
        w.fly.x0 + (lastX - w.fly.x0) * e,
        w.fly.y0 + (LAY.antiY - w.fly.y0) * e, { t, s: 1 });
    }
    if (w.phase === 'shift' && w.chain.length === 0) {
      drawTrna(ctx, c, {
        x: LAY.slotX[1] - 190 * w.leaveU, y: LAY.antiY, anti: w.tri.anti,
        s: 1, t, mood: 'spent', alpha: 1 - w.leaveU, letters: false,
      });
    }

    this._drawTray(ctx, c, t);
    this._drawChips(ctx, c, t);
    drawKabir(ctx, c, 72, 504, 0.6, this._mood, t);
  }

  _drawTray(ctx, c, t) {
    const w = this._world;
    drawCard(ctx, c, TRAY.x, TRAY.y, TRAY.w, TRAY.h);
    chipBox(ctx, c, 'what came out', TRAY.x + 84, TRAY.y + 22, 150, {
      bg: c.bgSurface, ink: c.label, size: 14,
    });
    const chainOut = w.out.find((o) => o.chain);
    if (chainOut && chainOut.codes.length) {
      drawReleased(ctx, c, { x: TRAY.x + 110, y: TRAY.y + 48, r: 26, t, u: 1 });
      chipBox(ctx, c, `a chain of ${chainOut.codes.length}`, TRAY.x + 300, TRAY.y + 48, 220, { bg: c.good });
    } else {
      const singles = w.out.filter((o) => !o.chain);
      for (let i = 0; i < Math.min(singles.length, 6); i++) {
        chainBead(ctx, c, singles[i].codes[singles[i].codes.length - 1] ?? 'A', TRAY.x + 40 + i * 34, TRAY.y + 50, 12, {});
      }
      if (!singles.length) {
        chipBox(ctx, c, 'nothing yet', TRAY.x + 110, TRAY.y + 50, 170, {
          bg: c.bgSurface, ink: c.labelMuted, size: 14,
        });
      } else {
        chipBox(ctx, c, 'only single beads', TRAY.x + 300, TRAY.y + 48, 220, {
          bg: c.bgSurface, ink: c.label, size: 15,
        });
      }
    }
    if (w.dropped) {
      chipBox(ctx, c, `${w.dropped} bead${w.dropped > 1 ? 's' : ''} dropped`, TRAY.x + 452, TRAY.y + 22, 190, {
        bg: c.warning, size: 14,
      });
    } else if (this.stage === S_NAILS) {
      chipBox(ctx, c, 'the cell: 3 slots', 592, TRAY.y + 48, 150, { bg: c.good, size: 14 });
      mark(ctx, c, 592 - 75 - 14, TRAY.y + 48, true, 9);
    }
  }

  _drawChips(ctx, c, t) {
    const w = this._world;
    const s = this.stage;
    if (s === S_SETUP) {
      chipBox(ctx, c, 'one slot only', 106, 28, 200, { bg: c.s5 });
      chipBox(ctx, c, 'predict: can a chain be built?', 340, 58, 330, {
        bg: c.accent, pop: { scale: 1 + 0.05 * Math.sin(t * 5), alpha: 1 },
      });
      return;
    }
    if (s === S_NAILS) {
      NAILS.forEach(([text, x, w2], k) => {
        const p = popAt(this._nailAge, k * 0.5);
        if (!p) return;
        chipBox(ctx, c, text, x, 28, w2, { bg: k === 1 ? c.good : c.accent, pop: p });
        leader(ctx, x, 42, LAY.slotX[k], 100, mix(c.bgSurface, k === 1 ? c.good : c.accent, 0.85));
      });
      return;
    }
    chipBox(ctx, c, `worlds tried: ${this._tried} of 3`, 106, 28, 200, {
      bg: this._tried >= 3 ? c.good : c.bgSurface, ink: this._tried >= 3 ? c.bgDeep : c.label,
    });
    chipBox(ctx, c, 'the cell: 3 slots', 585, 28, 170, { bg: c.good, size: 14 });
    mark(ctx, c, 585 - 85 - 14, 28, true, 9);
    if (w.finished) {
      const ok = w.best > 1;
      chipBox(ctx, c, ok ? 'a chain grows' : 'no chain forms', 400, 58, 280, { bg: ok ? c.good : c.warning });
    } else if (w.busy) {
      chipBox(ctx, c, w.phase === 'join' ? 'the two beads join' : 'a tRNA arrives', 400, 58, 280, { bg: c.s2 });
    } else {
      chipBox(ctx, c, 'turn the dial', 400, 58, 280, {
        bg: c.accent, pop: { scale: 1 + 0.05 * Math.sin(t * 5), alpha: 1 },
      });
    }
  }
}

/** The chain on the machine: a straight strand up from its last well. */
function drawChainStraight(ctx, c, codes, x, a) {
  const n = Math.min(codes.length, 5);
  for (let i = n - 1; i >= 0; i--) {
    chainBead(ctx, c, codes[i], x, LAY.chainY - i * 25, 12, { alpha: a });
  }
}
