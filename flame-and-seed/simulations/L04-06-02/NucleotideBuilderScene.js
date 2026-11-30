/**
 * NucleotideBuilderScene - blk-l04-06-02-s02 (observe). Build a nucleotide on
 * the bench: snap one of the five flat rings onto the sugar, snap a phosphate
 * onto the other side, and read the name the bench gives it. Swap the ring for
 * each of the other four, then chain the tail out to three phosphates. Last,
 * line all five rings up and compare their sizes and their small groups.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - skeletons with letters: flat rings, nitrogens marked, bench names.
 *   1 Build   - the sugar alone; snap a big ring on one side and a phosphate on
 *               the other, then read the name the bench calls it.
 *   2 Swap    - the other four rings, one at a time; five names fill the record.
 *   3 Tail    - a second phosphate, then a third: three crowded negatives.
 *   4 Compare - the five rings in a row, two big and three small, with the small
 *               groups on their edges. Tap one to look closer.
 *
 * Canvas: rings fly onto the sugar and turn as they land, phosphates chain out
 * and their charges come on; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, rr, font, drawCard, mix, darken, alpha, leader,
  BASES, CODES, BASE_BY, baseOf, nameFor, tailLabel, sizeLabel, groupsOf, ringNs,
  drawBase, drawSugar, drawNucleotide, drawBenchBackdrop, drawSocket, drawGhostBase, drawNamePlate,
  drawStateChip, drawTag, Bench, TAIL, baseHome, drawMat,
} from './NucleotideKit.js';

const S_LENS = 0, S_BUILD = 1, S_SWAP = 2, S_TAIL = 3, S_COMPARE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BUILD, dwellMs: null }],
  [{ idx: S_SWAP, dwellMs: null }],
  [{ idx: S_TAIL, dwellMs: null }],
  [{ idx: S_COMPARE, dwellMs: null }],
];

// The build bench: the five rings wait on the upper plank, the sugar stands on
// the bench top in the middle, the record of names runs down the right.
const SUGAR = { x: 232, y: 384, s: 31 };
const TRAY = { y: 160, dx: 72, x0: 100, s: 16, shelf: 192 };
const CARD = { x: 448, y: 78, w: 208, h: 330 };
const PLATE = { x: 424, y: 412, w: 240 };
const ROW = [56, 100, 144, 188, 232];
// Beat 4: the five rings in a row, one slot each.
const LINE = { y: 210, s: 34, x0: 87, dx: 126 };
const MAT = { x: 112, y: 244, w: 320, h: 226 };
const SUBTITLE = {
  [S_BUILD]: 'one from each bin',
  [S_SWAP]: 'swap the ring, read the name',
  [S_TAIL]: 'chain the tail out to three',
};

export class NucleotideBuilderScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A bench with a five-carbon sugar ring, five flat nitrogen rings in two sizes, and phosphate groups. Snap a ' +
    'ring onto one side of the sugar and a phosphate onto the other, and the bench names the unit: adenine, ' +
    'guanine, cytosine, uracil or thymine on its sugar gives adenosine, guanosine, cytidine, uridine or ' +
    'ribothymidine. Add a second and a third phosphate and the bench reads adenosine triphosphate. Line the five ' +
    'rings up: adenine and guanine are two fused rings, cytosine, uracil and thymine are one ring, and the ' +
    'small groups on their edges differ from base to base.';

  static CONTROLS = [
    {
      type: 'select', id: 'base', label: 'Ring:',
      options: BASES.map((b) => ({ value: b.code, label: `${b.code}   ${b.name}` })),
    },
    { type: 'button', id: 'snap', label: 'Snap the ring on' },
    { type: 'button', id: 'phos', label: 'Add a phosphate' },
    { type: 'button', id: 'spot', label: 'Next ring' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new Bench();
    this._ring = 'A';           // which ring is picked in the tray
    this._spot = -1;            // the ring being looked at on the compare beat
    this._pop = 0;              // drives the name plate's pop
    this._celebrated = false;
  }

  async setup() {
    await super.setup();
    this._bench.reset();
    this._ring = 'A';
    this._spot = -1;
    this._pop = 0;
    this._celebrated = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.ellipse(x, y, 18, 6, 0, 0, Math.PI * 2);
          g.fillStyle = darken(c.s5, 0.35);
          g.fill();
          g.beginPath();
          g.ellipse(x, y - 5, 18, 6, 0, 0, Math.PI * 2);
          g.fillStyle = c.s5;
          g.fill();
        },
        text: 'the rings are flat',
        sub: 'one plane, as they really are',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 11, 0, Math.PI * 2);
          g.fillStyle = c.s1;
          g.fill();
          g.fillStyle = c.bgDeep;
          g.font = font(c, 800, 15);
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('N', x, y + 1);
        },
        text: 'nitrogens in blue',
        sub: 'they take a hydrogen ion',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 20, y - 7, 40, 19, 6);
          g.fillStyle = darken(c.raised, 0.35);
          g.fill();
          rr(g, x - 20, y - 10, 40, 19, 6);
          g.fillStyle = mix(c.raised, c.label, 0.28);
          g.fill();
        },
        text: 'the bench prints names',
        sub: 'no letters on the molecule',
      },
    ];
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'spot') return this.stage !== S_COMPARE;
    return this.stage === S_COMPARE;
  }

  isControlDisabled() {
    return this._bench.busy();
  }

  getControlValue(id) {
    return id === 'base' ? this._ring : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'base') this._ring = value;
    else if (id === 'snap') this._snap(this._ring);
    else if (id === 'phos') { this._bench.addPhosphate(); this._pop = 0; }
    else if (id === 'spot') this._spot = (this._spot + 1) % BASES.length;
    this.requestUiUpdate?.();
  }

  _snap(code) {
    this._bench.snap(code);
    this._ring = code;
    this._pop = 0;
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (this.stage === S_COMPARE) {
      for (let i = 0; i < BASES.length; i++) {
        if (Math.abs(p.x - lineX(i)) < LINE.dx / 2 && p.y > 90 && p.y < 400) {
          this._spot = this._spot === i ? -1 : i;
          this.requestUiUpdate?.();
          return;
        }
      }
      return;
    }
    for (let i = 0; i < BASES.length; i++) {
      if (Math.abs(p.x - trayX(i)) < 30 && Math.abs(p.y - TRAY.y) < 34) {
        this._snap(CODES[i]);
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- the model --------------------------------------------------------------

  enter() {
    this._pop = 0;
  }

  update(d) {
    this._bench.step(d);
    this._bench.note();
    this._pop = Math.min(1, this._pop + d / 0.3);
    if (this._bench.allNamed() && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(SUGAR.x, SUGAR.y - 40, 30);
    }
  }

  busy() {
    return this._bench.busy();
  }

  // -- paint ------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBenchBackdrop(ctx, c, { upper: this.stage === S_COMPARE ? null : TRAY.shelf, bench: 470 });
    if (this.stage === S_COMPARE) {
      this._drawCompare(ctx, c, t);
      return;
    }
    if (this.stage === S_LENS) {
      // the Lens card owns the frame: the bare bench shows through behind it
      this._drawBuild(ctx, c, t);
      return;
    }
    const sub = SUBTITLE[this.stage];
    if (sub) pill(ctx, c, sub, 230, 92, { bg: c.raised, ink: c.label, size: 15 });
    drawMat(ctx, c, MAT.x, MAT.y, MAT.w, MAT.h);
    this._drawTray(ctx, c, t);
    this._drawBuild(ctx, c, t);
    this._drawRecord(ctx, c, t);
    this._drawPlate(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** The five rings waiting on the shelf, the one picked standing up. */
  _drawTray(ctx, c, t) {
    for (let i = 0; i < BASES.length; i++) {
      const code = CODES[i];
      const x = trayX(i);
      const picked = this._ring === code;
      const on = this._bench.base === code;
      if (picked) {
        rr(ctx, x - 33, TRAY.y - 36, 66, 72, 13);
        ctx.fillStyle = mix(c.bgSurface, c[baseOf(code).col], 0.3);
        ctx.fill();
        ctx.strokeStyle = alpha(c[baseOf(code).col], 0.95);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawBase(ctx, c, {
        code, x, y: TRAY.y, s: on ? TRAY.s + 2 : TRAY.s, t, k: 1,
        bob: true, ph: i * 1.1, hot: picked,
      });
      const chip = pill(ctx, c, code, x + (on ? -7 : 0), TRAY.shelf + 22, {
        bg: on ? c.good : (picked ? c.accent : c.raised),
        ink: on || picked ? c.bgDeep : c.label, size: 15,
      });
      if (on) {
        // a tick drawn as two strokes: the font has no glyph for one
        const tx = x + chip.w / 2 + 5;
        const ty = TRAY.shelf + 22;
        ctx.strokeStyle = c.good;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + 5, ty + 6);
        ctx.lineTo(tx + 13, ty - 6);
        ctx.stroke();
      }
    }
  }

  /** The sugar on the bench, the sockets waiting beside it, and what is on. */
  _drawBuild(ctx, c, t) {
    const b = this._bench;
    const s = SUGAR.s;
    if (!b.base) {
      const bh = baseHome('A');
      drawGhostBase(ctx, c, 'A', SUGAR.x + bh.x * s, SUGAR.y + bh.y * s, s, { alpha: 0.5 });
      drawTag(ctx, c, 'a ring', SUGAR.x - s * 2.1, SUGAR.y - 1.45 * s, { size: 15, bg: c.accent });
      drawSugar(ctx, c, { x: SUGAR.x, y: SUGAR.y, s, t, k: 1, face: 'happy' });
      drawTag(ctx, c, 'sugar', SUGAR.x - s * 1.85, SUGAR.y + s * 0.95, { size: 15 });
      const px = SUGAR.x + TAIL.p1.x * s, py = SUGAR.y + TAIL.p1.y * s;
      drawSocket(ctx, c, px, py, s * 0.56, {
        col: c.accent,
        bond: [SUGAR.x + TAIL.c5.x * s, SUGAR.y + TAIL.c5.y * s, px - s * 0.56, py],
      });
      drawTag(ctx, c, 'a phosphate', px, py + s * 0.98, { size: 15, bg: c.accent });
      return;
    }
    drawNucleotide(ctx, c, {
      code: b.base, nP: b.nP, x: SUGAR.x, y: SUGAR.y, s, t,
      k: b.k, charge: b.nP > 0, face: 'happy',
    });
    if (b.nP === 0) {
      const px = SUGAR.x + TAIL.p1.x * s, py = SUGAR.y + TAIL.p1.y * s;
      drawSocket(ctx, c, px, py, s * 0.56, {
        col: c.accent,
        bond: [SUGAR.x + TAIL.c5.x * s, SUGAR.y + TAIL.c5.y * s, px - s * 0.56, py],
      });
      drawTag(ctx, c, 'a phosphate', px, py + s * 0.98, { size: 15, bg: c.accent });
    }
  }

  /** The five names, filling up as the learner reads them. */
  _drawRecord(ctx, c) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'your five', CARD.x + 12, CARD.y, { bg: c.labelMuted, size: 14, align: 'left' });
    for (let i = 0; i < BASES.length; i++) {
      const b = BASES[i];
      const y = CARD.y + ROW[i];
      const got = this._bench.named.includes(b.code);
      if (got) {
        rr(ctx, CARD.x + 8, y - 15, CARD.w - 16, 30, 8);
        ctx.fillStyle = mix(c.bgSurface, c.good, 0.18);
        ctx.fill();
      }
      pill(ctx, c, b.code, CARD.x + 24, y, {
        bg: got ? c[b.col] : c.raised, ink: got ? c.bgDeep : c.label, size: 15,
      });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(got ? b.nucleoside : 'not yet', CARD.x + 46, y + 1);
      if (got) {
        ctx.strokeStyle = c.good;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(CARD.x + CARD.w - 32, y);
        ctx.lineTo(CARD.x + CARD.w - 26, y + 6);
        ctx.lineTo(CARD.x + CARD.w - 15, y - 6);
        ctx.stroke();
      }
    }
    const n = this._bench.named.length;
    pill(ctx, c, n >= 5 ? 'five nucleotides' : `${n} of 5 read`, CARD.x + CARD.w / 2, CARD.y + CARD.h - 30, {
      bg: n >= 5 ? c.good : c.raised, ink: n >= 5 ? c.bgDeep : c.label, size: 15,
    });
  }

  /** The bench's name for what is on it. */
  _drawPlate(ctx, c) {
    const b = this._bench;
    const pop = 0.9 + 0.1 * Math.min(1, this._pop);
    if (!b.base) {
      drawNamePlate(ctx, c, PLATE.x, PLATE.y, PLATE.w, 'nothing on it yet', {
        col: c.labelMuted, pop,
      });
      return;
    }
    const ready = b.nP >= 1;
    drawNamePlate(ctx, c, PLATE.x, PLATE.y, PLATE.w, ready ? nameFor(b.base, b.nP) : 'one piece missing', {
      col: ready ? c.good : c.warning, pop,
      sub: ready ? `${sizeLabel(b.base)} \u00b7 ${tailLabel(b.nP)}` : 'a phosphate goes on the other side',
    });
  }

  _drawChips(ctx, c, t) {
    const b = this._bench;
    drawStateChip(ctx, c, b.base
      ? `${BASE_BY[b.base].name} \u00b7 ${tailLabel(b.nP) || 'no phosphate yet'}`
      : 'sugar, five rings, phosphate', b.base ? BASE_BY[b.base].col : null);
    const hint = this._hint(b);
    if (hint && !this._bench.busy()) {
      pill(ctx, c, hint, W - 20, 32, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.04 * Math.sin(t * 5) });
    } else if (this.stage === S_TAIL && b.nP >= 3) {
      pill(ctx, c, 'three negatives, crowded', W - 20, 32, { bg: c.warning, size: 15, align: 'right' });
    }
    if (b.allNamed() && b.done >= 0) {
      const p = popAt(b.done, 0);
      if (p) pill(ctx, c, 'five bases, five nucleotides', W - 20, 32, { bg: c.good, size: 15, align: 'right', ...p });
    }
  }

  _hint(b) {
    if (this.stage === S_BUILD && !b.base) return 'tap a ring, then snap it on';
    if (this.stage === S_BUILD && b.base && b.nP === 0) return 'now a phosphate on the other side';
    if (this.stage === S_SWAP && b.nP > 0) return 'swap in the next ring';
    if (this.stage === S_TAIL && b.nP < 3) return b.nP ? 'chain another phosphate' : 'add three phosphates';
    return null;
  }

  /** Beat 4: the five rings in a row, big enough to compare. */
  _drawCompare(ctx, c, t) {
    drawStateChip(ctx, c, 'the five rings, side by side', c.s5);
    if (this._spot < 0) {
      pill(ctx, c, 'tap a ring to look at its groups', W - 20, 32, {
        bg: c.accent, size: 15, align: 'right', scale: 1 + 0.04 * Math.sin(t * 5),
      });
    } else {
      pill(ctx, c, `ring ${this._spot + 1} of 5`, W - 20, 32, { bg: c.accent, size: 15, align: 'right' });
    }
    pill(ctx, c, 'two big rings, three small', LINE.x0 + 2 * LINE.dx, 62, { bg: c.s5, size: 15 });
    for (let i = 0; i < BASES.length; i++) {
      const b = BASES[i];
      const x = lineX(i);
      const lit = this._spot === i;
      rr(ctx, x - 60, LINE.y - 96, 120, 190, 12);
      ctx.fillStyle = lit ? mix(c.bgSurface, c[b.col], 0.26) : mix(c.bgSurface, c[b.col], 0.1);
      ctx.fill();
      ctx.strokeStyle = lit ? c[b.col] : alpha(c[b.col], 0.55);
      ctx.lineWidth = lit ? 4 : 2.5;
      ctx.stroke();
      drawBase(ctx, c, {
        code: b.code, x, y: LINE.y, s: LINE.s * (lit ? 1.08 : 1), t, k: 1,
        groups: true, hot: lit,
      });
      pill(ctx, c, b.code, x, LINE.y + 116, { bg: c[b.col], size: 16 });
      drawTag(ctx, c, b.name, x, LINE.y + 144, { size: 15 });
      pill(ctx, c, sizeLabel(b.code), x, LINE.y + 174, { bg: c.raised, ink: c.label, size: 14 });
    }
    if (this._spot >= 0) {
      const b = BASES[this._spot];
      // keep the note on the canvas whichever ring is lit
      const x = Math.max(112, Math.min(lineX(this._spot), 568));
      const note = b.code === 'T'
        ? '+ one carbon'
        : `${ringNs(b.code)} nitrogens in the ring`;
      pill(ctx, c, note, x, LINE.y + 202, { bg: c.warning, size: 14 });
      if (b.code === 'T') {
        leader(ctx, lineX(this._spot), LINE.y + 192, lineX(this._spot) + 46, LINE.y - 62, c.warning, 0.9);
        pill(ctx, c, 'thymine is uracil plus one carbon', W / 2, 452, { bg: c.s2, size: 15 });
      }
      if (b.code === 'U' || b.code === 'T') {
        pill(ctx, c, `${groupsOf(b.code).length} small groups`, x, LINE.y - 112, { bg: c.accent, size: 14 });
      }
    }
  }
}

function trayX(i) {
  return TRAY.x0 + i * TRAY.dx;
}

function lineX(i) {
  return LINE.x0 + i * LINE.dx;
}
