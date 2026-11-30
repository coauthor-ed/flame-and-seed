/**
 * SpineBuilderScene - blk-l04-07-01-s02 (observe). Ajji's chain bench: take an
 * A and a G, bring the G's phosphate to the free hydroxyl on the A's sugar and
 * join, catching the water. Then add C, U and ten more in any order, read the
 * letters the printer card puts out, turn the chain edge-on to find its two
 * ends, and build a second chain from the same letters in a different order.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - the pieces are 100 million times too big; the chain is drawn
 *               straight; the letters are the bench's, not the molecule's.
 *   1 Join    - an A on the bench and a G still out to the right. The learner
 *               joins them: the phosphate travels to the hydroxyl, one water
 *               leaves and is caught in the dish.
 *   2 Add     - four base tiles to choose from. Add C, U and ten more; the
 *               printer card fills in, one letter tile per nucleotide.
 *   3 Turn    - a dial (or a sideways drag) that turns the chain edge-on. Both
 *               ends are found only once it has really been turned: the free
 *               phosphate end, the free hydroxyl end, and the way it is read.
 *   4 Compare - a second chain from the same fourteen letters in a different
 *               order, printed underneath for comparison.
 *
 * Canvas: the phosphate travelling to the hydroxyl, the water arcing into the
 * dish and the chain turning edge-on are all continuous motion. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, mix, leader } from '../shared/StoryKit.js';
import {
  LETTERS, LAY, MAXN, PITCH, SPINE_Y, drawAimArrow, drawCaught, drawChain, drawEmptySlot,
  drawLooseBase, drawPhosphate, drawReadArrow, drawStrip, drawSugar, drawUnit, drawWater,
  freePhosX, freeX, phosCol, phosX, slotX, sugarCol, cardText,
} from './SpineKit.js';

const S_LENS = 0, S_JOIN = 1, S_ADD = 2, S_TURN = 3, S_COMPARE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_JOIN, dwellMs: null }],
  [{ idx: S_ADD, dwellMs: null }],
  [{ idx: S_TURN, dwellMs: null }],
  [{ idx: S_COMPARE, dwellMs: null }],
];

/** How long the phosphate takes to reach the hydroxyl. */
const JOIN_S = 0.62;
/** How long the water takes to fall into the dish. */
const WATER_S = 0.85;
/** The turn at which the two ends have been found. */
const FOUND_TURN = 26;
const TURN_SPEED = 240;      // degrees a second the chain eases round
/** A pop-in is finished by then; the "seconds since" clocks stop there so the
 *  model really does come to rest (the freeze probe watches for that). */
const POP_S = 1.1;
/**
 * A lesson resumed straight on the turn or the compare beat: the slide order
 * says fourteen nucleotides have been added by then, so the scene shows a
 * fourteen-long chain rather than an empty bench. A learner who really built
 * two keeps their two.
 */
const SEED_CHAIN = 'AGCUACGUAGCUAC';

export class SpineBuilderScene extends StoryScene {
  static CONTINUOUS = false;     // comes to rest: see busy() - only a join, a water or a turn moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;       // the chain is turned by dragging sideways
  static ARIA_LABEL =
    'Ajji\'s chain bench. An A nucleotide sits on the bench with a G waiting to its right; joining them brings ' +
    'the G\'s phosphate to the free hydroxyl on the A\'s sugar and one water leaves, and the dish catches it. ' +
    'Adding nucleotides one at a time grows a chain of fourteen, and the printer card under it reads the ' +
    'sequence as one letter per nucleotide. Turning the chain edge-on shows its two ends: one carries a free ' +
    'phosphate, the other a free hydroxyl, and a chain is read from the first to the second. A second chain ' +
    'built from the same fourteen letters in a different order prints a different sequence from the same set ' +
    'of letters.';

  static CONTROLS = [
    {
      // The ORDER is load-bearing: the player seeds a mounted <select> from its
      // first option and never re-reads getControlValue() on mount, so the
      // first entry has to be the armed tile or the bar names A while the
      // scene adds C. C is this scene's own default (_pick).
      type: 'select', id: 'base', label: 'Next base:', options: [
        { value: 'C', label: 'C' }, { value: 'A', label: 'A' },
        { value: 'G', label: 'G' }, { value: 'U', label: 'U' },
      ],
    },
    { type: 'button', id: 'join', label: 'Join them' },
    { type: 'button', id: 'add', label: 'Add one' },
    { type: 'slider', id: 'turn', label: 'Turn the chain:', min: 0, max: 90, step: 1, value: 0, suffix: '\u00b0' },
    { type: 'button', id: 'shuffle', label: 'Build chain 2' },
  ];

  constructor(container, config) {
    super(container, config);
    this._seq = [];            // the learner's chain, left to right
    this._second = null;       // chain 2: the same letters, another order
    this._pick = 'C';          // the base armed on the tray
    this._fly = null;          // { letter, t } - a nucleotide on its way in
    this._water = [];          // water molecules still in the air
    this._waters = 0;          // water molecules caught so far
    this._joined = false;
    this._joinAt = -1;         // seconds since a join landed
    this._turn = 0;            // the eased turn, degrees
    this._turnTo = 0;
    this._drag = null;
    this._touched = false;     // has the learner actually built anything
    this._found = -1;          // seconds since the two ends were found
    this._verdictAt = -1;      // seconds since chain 2 was built
  }

  // -- The Lens honesty card -----------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x - 5, y, 9, 0, Math.PI * 2);
          g.fillStyle = sugarCol(c);
          g.fill();
          g.beginPath();
          g.arc(x + 9, y, 5, 0, Math.PI * 2);
          g.fillStyle = mix(c.s2, c.bgSurface, 0.42);
          g.fill();
        },
        text: 'one piece here: 100 million x',
        sub: 'the three pieces are drawn far apart',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.accent;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x - 12, y);
          g.lineTo(x + 10, y);
          g.moveTo(x + 10, y);
          g.lineTo(x + 3, y - 6);
          g.moveTo(x + 10, y);
          g.lineTo(x + 3, y + 6);
          g.stroke();
        },
        text: 'the chain is drawn straight',
        sub: 'a real chain is never straight',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 10, 0, Math.PI * 2);
          g.fillStyle = c.s1;
          g.fill();
          g.beginPath();
          g.arc(x, y, 6, 0, Math.PI * 2);
          g.fillStyle = c.bgDeep;
          g.fill();
        },
        text: 'the letters are the bench\'s',
        sub: 'the molecule carries none',
      },
    ];
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    if (stage === S_JOIN) {
      // The A is on the bench and the G is still out on the right: the learner
      // does the joining, so the beat is never a film that plays by itself.
      this._seq = ['A'];
      this._fly = null;
      this._water = [];
      this._waters = 0;
      this._joined = false;
      this._joinAt = -1;
    } else if (stage === S_ADD) {
      // A lesson resumed on the add beat: the two joined nucleotides are there.
      // That join released a water, so the dish already holds one - otherwise
      // a learner arriving straight at this beat ends the lesson a water short.
      if (this._seq.length < 2) {
        this._seq = ['A', 'G'];
        this._joined = true;
        this._joinAt = 0;
        this._waters = 1;
      }
    } else if (stage === S_TURN || stage === S_COMPARE) {
      if (!this._touched) {
        this._seq = SEED_CHAIN.split('');
        this._joined = true;
        this._joinAt = 0;
        this._waters = SEED_CHAIN.length - 1;
      } else if (this._seq.length < 2) {
        this._seq = ['A', 'G'];
        this._joined = true;
        this._joinAt = 0;
        this._waters = 1;
      }
    }
    if (stage === S_TURN) { this._turn = 0; this._turnTo = 0; this._drag = null; }
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (st === S_JOIN) return id !== 'join';
    if (st === S_ADD) return !(id === 'base' || id === 'add');
    if (st === S_TURN) return id !== 'turn';
    if (st === S_COMPARE) return id !== 'shuffle';
    return true;
  }

  isControlDisabled(id) {
    if (id === 'join') return this._joined || !!this._fly;
    if (id === 'add') return this._seq.length >= MAXN || !!this._fly;
    if (id === 'shuffle') return this._second != null;
    return false;
  }

  getControlValue(id) {
    if (id === 'base') return this._pick;
    if (id === 'turn') return Math.round(this._turnTo);
    return undefined;
  }

  onControlChange(id, value) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'base') this._pick = value;
    else if (id === 'join') this._join();
    else if (id === 'add') this._add(this._pick);
    else if (id === 'turn') this._setTurn(value);
    else if (id === 'shuffle') this._buildSecond();
    this._touched = true;
    this.requestUiUpdate?.();
  }

  _join() {
    if (this._joined || this._fly) return;
    this._fly = { letter: 'G', t: 0 };
    this.requestUiUpdate?.();
  }

  _add(letter) {
    if (this._seq.length >= MAXN || this._fly) return;
    this._fly = { letter, t: 0 };
    this.requestUiUpdate?.();
  }

  _setTurn(deg) {
    this._turnTo = Math.max(0, Math.min(90, deg));
    if (this._turnTo >= FOUND_TURN && this._found < 0) this._found = 0;
    this.requestUiUpdate?.();
  }

  /**
   * Chain 2: the same multiset of letters in another order. If the learner used
   * one base and nothing else there is no other order to build, and the scene
   * says so rather than pretending otherwise.
   */
  _buildSecond() {
    if (this._second) return;
    const sorted = [...this._seq].sort();
    let alt = sorted;
    for (let k = 1; k <= sorted.length; k++) {
      const rot = sorted.slice(k).concat(sorted.slice(0, k));
      if (rot.join('') !== this._seq.join('')) { alt = rot; break; }
    }
    this._second = alt;
    this._verdictAt = 0;
    if (this._different()) this.celebrate(340, 400, 26);
    this.requestUiUpdate?.();
  }

  _different() {
    return !!this._second && new Set(this._seq).size > 1 && this._second.join('') !== this._seq.join('');
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    if (this._fly) {
      this._fly.t += d;
      if (this._fly.t >= JOIN_S) {
        this._seq.push(this._fly.letter);
        this._fly = null;
        this._water.push({ t: 0 });
        this._joined = true;
        if (this._joinAt < 0) this._joinAt = 0;
      }
    }
    for (const w of this._water) w.t += d;
    const landed = this._water.filter((w) => w.t >= WATER_S).length;
    if (landed) {
      this._water = this._water.filter((w) => w.t < WATER_S);
      this._waters += landed;
    }
    if (this._joinAt >= 0 && this._joinAt < POP_S) this._joinAt += d;
    if (this._found >= 0 && this._found < POP_S) this._found += d;
    if (this._verdictAt >= 0 && this._verdictAt < POP_S) this._verdictAt += d;
    const step = TURN_SPEED * d;
    if (Math.abs(this._turnTo - this._turn) <= step) this._turn = this._turnTo;
    else this._turn += Math.sign(this._turnTo - this._turn) * step;
  }

  busy() {
    return !!this._fly || this._water.length > 0 || this._turn !== this._turnTo;
  }

  // -- Pointer: a tap on a base tile adds that base; a sideways drag turns -------

  pointerDown(p) {
    if (this.stage === S_TURN) { this._drag = p.x; this._turnTo = 0; }
  }

  pointerMove(p) {
    if (this.stage !== S_TURN || this._drag == null) return false;
    const deg = Math.max(0, Math.min(90, Math.round(((p.x - this._drag) / 320) * 90)));
    this._setTurn(deg);
    return true;
  }

  pointerUp(p) {
    const st = this.stage;
    if (st === S_TURN) { this._drag = null; return; }
    if (st === S_JOIN) {
      if (!this._joined && !this._fly && this._hitTile(p, ['G'])) { this._touched = true; this._join(); }
      return;
    }
    if (st !== S_ADD || this._fly || this._seq.length >= MAXN) return;
    const L = this._hitTile(p, LETTERS);
    if (!L) return;
    this._pick = L;
    this._touched = true;
    this._add(L);
    this.requestUiUpdate?.();
  }

  _hitTile(p, which) {
    if (p.y < LAY.hintY - 34 || p.y > LAY.hintY + 50) return null;
    for (let i = 0; i < LETTERS.length; i++) {
      if (which.includes(LETTERS[i]) && Math.abs(p.x - this._tileX(i)) < 36) return LETTERS[i];
    }
    return null;
  }

  _tileX(i) { return 196 + i * 88; }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 498);
    if (this.stage === S_LENS) return;
    if (this.stage === S_COMPARE) this._compare(ctx, c, t);
    else this._bench(ctx, c, t);
  }

  /** Beats 1-3: one chain, the printer card under it, the dish on the bench. */
  _bench(ctx, c, t) {
    const st = this.stage;
    if (st === S_ADD || st === S_JOIN) this._tray(ctx, c);
    if (st === S_TURN) this._turned(ctx, c);
    else this._flat(ctx, c, t);
    drawStrip(ctx, c, { seq: this._seq });
    this._key(ctx, c);
    drawCaught(ctx, c, this._waters, 5);
    for (const w of this._water) this._waterInAir(ctx, c, w);
    this._chips(ctx, c, t);
  }

  /** The chain face on, and a nucleotide still on its way in. */
  _flat(ctx, c, t) {
    drawChain(ctx, c, { seq: this._seq, freePhos: this._seq.length === 1 });
    if (this._fly) {
      const x = this._flyX();
      drawEmptySlot(ctx, c, slotX(this._seq.length) + PITCH / 2, SPINE_Y, t);
      drawUnit(ctx, c, this._fly.letter, this._seq.length, { x, linked: false });
      return;
    }
    // Beat 1 before the join: the second nucleotide is still waiting on the
    // right, with the slot it is going to take marked out in front of it.
    if (this.stage === S_JOIN && !this._joined) {
      drawEmptySlot(ctx, c, slotX(1) + PITCH / 2, SPINE_Y, t);
      drawUnit(ctx, c, 'G', 1, { x: LAY.stageX, linked: false });
      drawAimArrow(ctx, c, LAY.stageX - PITCH / 2 - 14, SPINE_Y - 22, 122, t);
    }
  }

  /** Beat 3: the chain turned edge-on about the bench. */
  _turned(ctx, c) {
    const sx = sxOf(this._turn);
    ctx.save();
    ctx.translate(340, SPINE_Y);
    ctx.scale(sx, 1);
    ctx.translate(-340, -SPINE_Y);
    drawChain(ctx, c, { seq: this._seq, freePhos: true, freeHy: true, lw: 2.5 / sx, t: this.clock });
    ctx.restore();
    const seen = this._turn >= FOUND_TURN;
    drawReadArrow(ctx, c, LAY.arrowY, 46, 634, { col: seen ? c.accent : c.labelMuted, alpha: seen ? 1 : 0.45 });
  }

  /** A small key for the two backbone parts, on the bench beside the dish. */
  _key(ctx, c) {
    drawSugar(ctx, c, 396, LAY.tray.cy, {});
    pill(ctx, c, 'sugar', 422, LAY.tray.cy, { bg: sugarCol(c), size: 14, align: 'left' });
    drawPhosphate(ctx, c, 512, LAY.tray.cy, {});
    pill(ctx, c, 'phosphate', 536, LAY.tray.cy, { bg: phosCol(c), size: 14, align: 'left' });
  }

  /** The water molecule on its way down to the dish. */
  _waterInAir(ctx, c, w) {
    const u = Math.min(1, w.t / WATER_S);
    const x = (1 - u) * (1 - u) * 96 + 2 * (1 - u) * u * 6 + u * u * 78;
    const y = (1 - u) * (1 - u) * (SPINE_Y + 16) + 2 * (1 - u) * u * 392 + u * u * (LAY.tray.cy - 10);
    drawWater(ctx, c, x, y, 0.9 - 0.2 * u);
  }

  _flyX() {
    const i = this._seq.length;
    const u = Math.min(1, this._fly.t / JOIN_S);
    return slotX(i) + (LAY.stageX - slotX(i)) * (1 - outBack(u));
  }

  /** The tray of four base tiles: all four on beat 2, only the G live on beat 1. */
  _tray(ctx, c) {
    const on = this.stage === S_ADD;
    for (let i = 0; i < LETTERS.length; i++) {
      const L = LETTERS[i];
      drawLooseBase(ctx, c, L, this._tileX(i), LAY.hintY, {
        armed: on && L === this._pick,
        used: on ? false : L !== 'G',
      });
    }
    cardText(ctx, c, 24, LAY.hintY, on ? 'pick one' : 'on the bench', { size: 15, col: c.labelMuted });
  }

  _chips(ctx, c, t) {
    const st = this.stage;
    const pulse = 1 + 0.05 * Math.sin(t * 5);

    if (st === S_JOIN && !this._joined) {
      tagAt(ctx, c, 'free hydroxyl', 212, LAY.readY, slotX(0) + 26, SPINE_Y + 8, c.accent, 1);
      tagAt(ctx, c, 'phosphate', 540, LAY.readY, LAY.stageX - PITCH / 2, SPINE_Y, c.accent, -1);
      pill(ctx, c, 'join them', 340, 100, { bg: c.accent, size: 15, scale: pulse });
    }
    if (st === S_JOIN && this._joined && this._joinAt >= 0) {
      const q = popAt(this._joinAt, 0);
      if (q) pill(ctx, c, 'joined: phosphate to sugar', 340, 34, { bg: c.good, size: 15, ...q });
    }

    if (st === S_ADD) {
      const n = this._seq.length;
      const left = MAXN - n;
      pill(ctx, c, `chain: ${n} of ${MAXN}`, 656, 34, { bg: c.s1, size: 15, align: 'right' });
      if (left > 0) pill(ctx, c, `add ${left} more`, 24, 34, { bg: c.accent, size: 15, align: 'left', scale: pulse });
      else pill(ctx, c, 'all fourteen', 24, 34, { bg: c.good, size: 15, align: 'left' });
    }

    if (st === S_TURN) {
      if (this._turn < FOUND_TURN) {
        pill(ctx, c, 'turn it edge-on', 340, 100, { bg: c.accent, size: 15, scale: pulse });
      } else {
        const sx = sxOf(this._turn);
        const q = popAt(this._found, 0);
        const a = q ? q.alpha : 1;
        tagAt(ctx, c, 'free phosphate', 120, LAY.readY, 340 + (freePhosX() - 340) * sx, SPINE_Y, c.accent, 1, a);
        tagAt(ctx, c, 'free hydroxyl', 566, LAY.readY, 340 + (freeX(this._seq.length) - 340) * sx, SPINE_Y + 12, c.accent, -1, a);
        pill(ctx, c, 'read this way', 340, LAY.readY, { bg: c.good, size: 14, alpha: a });
      }
    }

    if (this._waters > 0) {
      pill(ctx, c, this._waters === 1 ? 'water: 1' : `water: ${this._waters}`, LAY.trayLabel, LAY.tray.cy, {
        bg: c.s7, size: 14, align: 'left',
      });
    }
  }

  /** Beat 4: two chains, column aligned, and the comparison the slide asks for. */
  _compare(ctx, c, t) {
    const A = this._seq;
    const B = this._second || this._seq;
    drawChain(ctx, c, { seq: A, y: LAY.c1Y, freePhos: true, freeHy: true });
    drawChain(ctx, c, { seq: B, y: LAY.c2Y, freePhos: true, freeHy: true });
    pill(ctx, c, 'chain 1: your order', 40, 28, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, 'chain 2: same letters', 40, 296, { bg: c.s3, size: 15, align: 'left' });

    const k = LAY.cmp;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    cardText(ctx, c, k.x + 18, k.y + 24, 'the two prints', { size: 14, col: c.labelMuted });
    cardText(ctx, c, k.x + 18, LAY.cmpRow1, strOf(A), { size: 15 });
    cardText(ctx, c, k.x + 18, LAY.cmpRow2, strOf(B), {
      size: 15, col: this._second ? c.label : c.labelMuted,
    });

    if (!this._second) {
      pill(ctx, c, 'build chain 2', 340, LAY.cmpVerdict, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const q = popAt(this._verdictAt, 0);
    if (this._different()) {
      pill(ctx, c, 'same letters, different order', 340, LAY.cmpVerdict, { bg: c.good, size: 16, ...q });
    } else {
      pill(ctx, c, 'one letter only: nothing to read', 340, LAY.cmpVerdict, { bg: c.warning, size: 15, ...q });
    }
  }
}

const sxOf = (turn) => Math.max(0.14, Math.cos((turn * Math.PI) / 180));
const strOf = (seq) => seq.join(' ');

function outBack(t) {
  const u = Math.max(0, Math.min(1, t));
  const s = 1.70158, x = u - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
}

/** A chip with a dashed leader to the thing it names; dir 1 points right of it. */
function tagAt(ctx, c, text, x, y, tx, ty, col, dir, a = 1) {
  const p = pill(ctx, c, text, x, y, { bg: col, size: 14, alpha: a });
  leader(ctx, dir > 0 ? p.x0 + p.w + 4 : p.x0 - 4, y, tx, ty, col, 0.9 * a);
}
