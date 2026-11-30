/**
 * BuildABodyScene-leaf-labelled - blk-l07-05-02-s03 (explain). The slide's six
 * paragraphs, one beat each, each with the part it names brought up in a
 * magnifier and labelled in a note card. The live control replays the beat's
 * moment, so nothing here is a slideshow.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Tissue   - the whole section with every part tagged: a group of similar
 *                 cells doing one job together.
 *   1 The skin - the face one cell thick, its wax coat, and the wax holding
 *                 the water in; the lower face with the mouth in it.
 *   2 The pipes- xylem: dead cells, walls only, water lifted by evaporation.
 *                 Phloem: alive, loading the leaf's sugar and carrying it out.
 *   3 The tips - a meristem keeps dividing; the daughters take on jobs as they
 *                 are pushed away from it.
 *   4 Wrong page- a green cell in the root: no light, no sugar, chloroplasts
 *                 wasted.
 *   5 To keep  - the sentence, as chips under the whole section.
 *
 * Canvas: the guard cells swelling, the water climbing a tube and the sugar
 * beads travelling are all motion, and the magnifier has to sit on the art.
 * Chips only, no sentences.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawCard, drawShelf, alpha, leader } from '../shared/StoryKit.js';
import {
  LAB, Leaf,
  drawSection, drawLens, drawNoteCard,
} from './BuildABodyKit.js';

const S_TISSUE = 0, S_SKIN = 1, S_PIPES = 2, S_TIPS = 3, S_WRONG = 4, S_KEEP = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_TISSUE, dwellMs: null }],
  [{ idx: S_SKIN, dwellMs: null }],
  [{ idx: S_PIPES, dwellMs: null }],
  [{ idx: S_TIPS, dwellMs: null }],
  [{ idx: S_WRONG, dwellMs: null }],
  [{ idx: S_KEEP, dwellMs: null }],
];

/** What the magnifier shows on each beat, and the note card beside it. */
const BEAT = [
  { what: 'green', col: 's3', head: 'a group of cells, one job' },
  { what: 'skin', col: 's2', head: 'the skin and its wax coat' },
  { what: 'xylem', col: 's1', head: 'two pipes: water up, sugar out' },
  { what: 'tip', col: 's5', head: 'a tip that keeps dividing' },
  { what: 'root', col: 's8', head: 'wrong page for that address' },
  { what: 'green', col: 's3', head: 'a leaf is a group of tissues' },
];
/** The section is fully staffed on every beat: this one is a replay, not a build. */
const STAFFED = {
  top: 'green', face: 'skin', low: 'skin', spongy: 'spongy', pore: 'pore',
  xylem: 'xylem', phloem: 'phloem', stemtip: 'meristem', roottip: 'meristem',
};

/** The note card on each beat: the part's name, its job, two chips and a foot line. */
const NOTE = [
  { name: 'a tissue', job: 'cells sharing one job', chips: ['one job'], foot: 'six kinds of cell in a leaf' },
  { name: 'skin', job: 'keeps water in', chips: ['one cell thick', 'a wax coat'] },
  { name: 'xylem', job: 'water up', chips: ['dead cells', 'walls only'], foot: 'pulled by evaporation' },
  { name: 'meristem', job: 'keeps dividing', chips: ['every cell from one'], foot: 'jobs taken as pushed away' },
  { name: 'in the root', job: 'no light to use', chips: ['no sugar made'], foot: 'chloroplasts wasted' },
  { name: 'a leaf', job: 'six kinds of cell', chips: ['tips make new cells'], foot: 'xylem up, phloem out' },
];
const KEEP = ['skin keeps water in', 'pores let gas in', 'green cells make sugar',
  'xylem: water up', 'phloem: sugar out', 'meristems at the tips'];
/** The band each beat is about, or null for the two beats that show the lot. */
const FOCUS = [null, 'face', 'xylem', 'top', 'low', null];
/** The chip under the glass, for each part the magnifier can be put on. */
const LABEL = {
  green: 'palisade: chloroplasts', skin: 'skin: wax coat', pore: 'pore cells: a pair',
  spongy: 'spongy: air gaps', xylem: 'xylem: dead, walls only', phloem: 'phloem: alive, loads sugar',
  tip: 'meristem: dividing', root: 'a green cell: in the dark',
};

/** The parts the magnifier can be put on, in the order the select lists them. */
const PARTS = [
  { value: 'green', label: 'palisade' }, { value: 'skin', label: 'skin' },
  { value: 'pore', label: 'pore' }, { value: 'spongy', label: 'spongy' },
  { value: 'xylem', label: 'xylem' }, { value: 'phloem', label: 'phloem' },
  { value: 'tip', label: 'meristem' }, { value: 'root', label: 'root' },
];
const PLAY_S = 2.2;      // seconds the magnified moment plays after a beat or a tap

export class BuildABodySceneLeafLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives no Lens card for this slide
  static ARIA_LABEL =
    'A leaf cut across, with each part brought up in turn in a magnifier. A tissue is a group of similar cells ' +
    'sharing one job. The skin is one cell thick with a wax coat and keeps water in, and its pore cells work in ' +
    'pairs, swelling and shrinking by turgor to open a hole for carbon dioxide in and oxygen out. The palisade ' +
    'cells are packed with chloroplasts and make sugar; the spongy cells leave air gaps so the gas can reach them. ' +
    'The vein is two pipes: xylem is dead cells with only walls, stacked into a tube that carries water and ' +
    'minerals up from the root by the pull of evaporation from the leaves, and phloem is living cells that load ' +
    'the sugar and carry it to the root, the flowers and the growing tips. A meristem at each tip keeps dividing, ' +
    'and the cells it makes take on jobs as they are pushed away. A green cell put in the root has no light, so it ' +
    'makes no sugar and wastes its chloroplasts.';

  static CONTROLS = [
    { type: 'select', id: 'part', label: 'Part:', options: PARTS },
    { type: 'button', id: 'again', label: 'Show it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sec = LAB.sec;
    this._leaf = new Leaf();
    this._which = 'green';
    this._rep = PLAY_S;      // seconds since the magnified moment last started
    this._look = new Set();  // the parts the learner has put on the glass
    this._repAge = -1;       // seconds since the last part was first seen
  }

  enter(stage) {
    this._leaf.reset(0);
    this._leaf.at = { ...STAFFED };
    if (stage === S_WRONG) { this._leaf.at.root = 'green'; this._leaf.moved = true; }
    this._which = BEAT[stage].what;
    this._rep = 0;
    // The parts-seen tally is seeded from the beat, not from the walk: a beat
    // reached directly must show the same count as a beat walked to slowly, and
    // what the earlier paragraphs named is what the learner has seen. Choosing a
    // part inside this beat still adds to it.
    this._look = new Set(BEAT.slice(0, stage + 1).map((b) => b.what));
  }

  isControlHidden() { return this.stage === S_KEEP; }
  getControlValue(id) { return id === 'part' ? this._which : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'part') this._which = value;
    this._rep = 0;
    this._look.add(this._which);
    this.requestUiUpdate?.();
  }

  pointerDown() {
    this._rep = 0;
    this._look.add(this._which);
  }

  update(d) {
    if (this._rep < PLAY_S) this._rep += d;
  }

  /** The magnified moment plays for a couple of seconds, then the scene rests. */
  busy() { return this._rep < PLAY_S; }

  // -- drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, 428);
    this._head(ctx, c);
    this._section(ctx, c, t);
    this._lens(ctx, c, t);
    this._note(ctx, c);
    this._foot(ctx, c, t);
  }

  _head(ctx, c) {
    const b = BEAT[this.stage];
    const q = popAt(this.age, 0.1);
    if (q) pill(ctx, c, b.head, 22, 22, { bg: c[b.col], size: 15, align: 'left', ...q });
    // the journey along the six paragraphs, so the learner can see where they are
    let x = 452;
    for (let i = 0; i < 6; i++) {
      const on = i === this.stage;
      x += pill(ctx, c, String(i + 1), x, 22, {
        bg: on ? c.accent : i < this.stage ? c.good : c.labelMuted, size: 14,
      }).w + 6;
    }
  }

  /** The section, fully staffed, with only this beat's part lit. */
  _section(ctx, c, t) {
    const b = BEAT[this.stage];
    const box = LAB.card;
    drawCard(ctx, c, box.x, box.y, box.w, box.h, 0.96);
    pill(ctx, c, 'a leaf, cut across', box.x + box.w / 2, box.y + 15, { bg: c.labelMuted, size: 14 });
    drawSection(ctx, c, this._sec, {
      leaf: this._leaf, t,
      run: this._rep < PLAY_S && this.stage !== S_TISSUE && this.stage !== S_KEEP,
      lit: true, focus: FOCUS[this.stage], tags: true,
    });
    if (this.stage !== S_TISSUE && this.stage !== S_KEEP) {
      pill(ctx, c, 'this beat is about this part', this._sec.inX + this._sec.inW / 2, box.y + box.h - 16,
        { bg: c[b.col], size: 14 });
    } else if (this.stage === S_TISSUE) {
      // The whole leaf, tagged: one chip per kind of cell in the blade. Six
      // chips do not fit on one row inside the card, so they sit on two, in
      // the order they come down the section, and the count rides below them.
      let x = box.x + 14;
      [['skin', 's2'], ['palisade', 's3'], ['spongy', 's8'],
        ['xylem', 's1'], ['phloem', 's4'], ['pore', 's7']].forEach(([text, key], i) => {
        x += pill(ctx, c, text, x, box.y + box.h - 78 + (i > 2 ? 30 : 0),
          { bg: c[key], size: 14, align: 'left' }).w + 8;
        if (i === 2) x = box.x + 14;      // the second row starts again at the left
      });
      pill(ctx, c, 'six kinds of cell, one job each', box.x + box.w / 2, box.y + box.h - 18, { bg: c.s5, size: 14 });
    } else {
      pill(ctx, c, 'a leaf is a group of tissues', box.x + box.w / 2, box.y + box.h - 50, { bg: c.s3, size: 15 });
      pill(ctx, c, 'the tips make every new cell', box.x + box.w / 2, box.y + box.h - 16, { bg: c.s5, size: 15 });
    }
  }

  /** The magnifier over the part, on a leader back to the band it shows. */
  _lens(ctx, c, t) {
    const b = BEAT[this.stage];
    const box = LAB.inset;
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    if (FOCUS[this.stage]) {
      const z = this._sec.zones[FOCUS[this.stage]];
      leader(ctx, z.x + z.w / 2, z.y + z.h / 2, cx - 92, cy, alpha(c[b.col], 0.85));
    }
    drawLens(ctx, c, cx, cy, 94, this._which, {
      t: t + this._rep, col: c[b.col], label: LABEL[this._which],
      evap: this._which === 'xylem', faded: this.stage === S_WRONG,
    });
  }

  _note(ctx, c) {
    drawNoteCard(ctx, c, LAB.notes, { ...NOTE[this.stage], col: c[BEAT[this.stage].col] });
  }

  /** The sentence the last beat keeps, as chips chained by their measured width. */
  _foot(ctx, c, t) {
    const y = LAB.hint;
    if (this.stage !== S_KEEP) {
      if (this._rep >= PLAY_S) {
        pill(ctx, c, 'show it again', 150, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else {
        pill(ctx, c, 'watch the part', 150, y, { bg: c.labelMuted, size: 15 });
      }
      // the celebration is for having looked at every part, not for pressing play
      if (this._look.size >= PARTS.length && this._repAge < 0) {
        this._repAge = 0;
        this.celebrate(LAB.inset.x + LAB.inset.w / 2, LAB.inset.y + LAB.inset.h / 2, 26);
      }
      if (this._repAge >= 0) {
        const q = popAt(this._repAge, 0.1);
        if (q) pill(ctx, c, 'all eight parts seen', 500, y, { bg: c.good, size: 15, ...q });
      }
      pill(ctx, c, `${this._look.size} of ${PARTS.length} parts`, 664, 448, { bg: c.s5, size: 15, align: 'right' });
      return;
    }
    // The six chips are chained by their measured width and wrapped onto a
    // second row, so nothing runs off the frame whatever the wording.
    const cols = ['s2', 's7', 's3', 's1', 's4', 's5'];
    let x = 22, row = 0;
    KEEP.forEach((text, i) => {
      const q = popAt(this.age, 0.12 + i * 0.09);
      if (!q) return;
      if (x > 22 && x + text.length * 14 * 0.55 + 32 > 660) { x = 22; row = 1; }
      x += pill(ctx, c, text, x, y + row * 38, { bg: c[cols[i]], size: 14, align: 'left', ...q }).w + 8;
    });
  }
}
