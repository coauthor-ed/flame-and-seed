/**
 * RibosomeScene-sabotage-labelled - blk-l06-04-05-s04 (explain). The three
 * results of the previous slide, one paragraph at a time, each with the part it
 * talks about picked out: the one check the ribosome makes and the bead it never
 * looks at; a frame lost to one missing letter against a frame kept by three;
 * and the two ribosomes, side by side, with a wedge that fits one and not the
 * other.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Check  - codon against anticodon, and the bead the ribosome never checks.
 *              The charging enzyme beside it ejects a wrong bead first, so the
 *              bead is only ever the enzyme's responsibility.
 *   1 Frame  - the same message cut two ways. One letter gone: the frame shifts
 *              and the chain stops after three beads, two of them wrong. Three
 *              gone: one bead missing, the rest correct, the frame kept.
 *   2 Shape  - two ribosomes, two subunits, three slots each, mostly RNA. The
 *              bacterial one is the smaller of the two and its A slot is folded
 *              differently; the wedge finds that fold and not the human one.
 *   3 Nails  - the three sentences of the slide's bold line, as four chips.
 *
 * Canvas: the pairing snapping shut, the bead thrown out of the enzyme's pocket,
 * the two chains appearing bead by bead and the wedge trying two slots. Labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, outBack, drawCard, W } from '../shared/StoryKit.js';
import {
  CUT_AT, WRONG_CODON, WRONG_BEAD, REAL_ERRORS, BACT_S, HUMAN_S,
  anticodonOf, readChain, MSG, tone, drawBench, drawRibosome, drawChainRow,
  drawCheckCard, drawEnzyme, drawMiniStrip, drawWedge, drawKabir,
  iconWrongBead, iconCut, iconWedge,
} from './SabotageKit.js';

const S_CHECK = 0, S_FRAME = 1, S_SHAPE = 2, S_NAILS = 3;

const BEAT_STEP_MAP = [
  [{ idx: S_CHECK, dwellMs: null }],
  [{ idx: S_FRAME, dwellMs: null }],
  [{ idx: S_SHAPE, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const CHIP_Y = 26;
/** Kabir stands in the corner the panels leave free. */
const KABIR = { x: 620, y: 496, s: 0.44 };
const REPLAY_S = 1.7;

/** The frame beat's two rows: the same message, cut two ways. */
const CUTS = [
  {
    n: 1, title: 'one letter cut', col: 'warning',
    got: readChain(MSG.slice(0, CUT_AT) + MSG.slice(CUT_AT + 1)).filter((r) => r.bead),
    say: 'frame lost', note: '2 beads wrong, chain stops at 3',
  },
  {
    n: 3, title: 'three letters cut', col: 'good',
    got: readChain(MSG.slice(0, CUT_AT) + MSG.slice(CUT_AT + 3)).filter((r) => r.bead),
    say: 'frame kept', note: '1 bead missing, 4 correct',
  },
];

/** The last beat's four chips, one for each clause of the bold line. */
const NAILS = [
  { text: 'the check is codon vs anticodon', col: 'warning' },
  { text: "the bead is the enzyme's job", col: 'warning' },
  { text: '1 letter gone: frame lost. 3: kept', col: 'accent' },
  { text: 'their slot, not ours', col: 'good' },
];

export class RibosomeSceneSabotageLabelled extends StoryScene {
  static CONTINUOUS = false;   // a replay and a popping chip: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The ribosome checks one thing: the codon on the message against the anticodon on the transfer molecule. ' +
    'The bead riding on top is never checked, so the charging enzyme has to get it right, and real ones ' +
    'eject almost every wrong bead before they attach it: about one charge in ten thousand slips past. ' +
    'Cut one letter from the same message and the reading frame shifts: two of the three beads are wrong ' +
    'and the chain stops early. Cut three letters and only one bead is missing: the frame is kept and the ' +
    'rest are correct. A bacterial ribosome and a human one have the same two subunits and three slots, ' +
    'but the bacterial one is smaller and folded differently, and a wedge molecule fits the bacterial slot ' +
    'and not the human one.';

  static CONTROLS = [
    { type: 'button', id: 'check', label: 'Check the pairing again' },
    { type: 'button', id: 'proof', label: 'Eject a wrong bead' },
    {
      type: 'select', id: 'cut', label: 'Cut:',
      options: [
        { value: 'one', label: 'one letter' },
        { value: 'three', label: 'three letters' },
      ],
    },
    { type: 'button', id: 'try', label: 'Try the wedge again' },
    { type: 'button', id: 'again', label: 'Say it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cut = 'one';
    this._play = -1;          // seconds into this beat's replay, -1 when still
    this._found = -1;         // seconds since the chips began to pop
  }

  // -- Beats -----------------------------------------------------------------

  enter(stage) {
    this._play = 0;
    this._found = -1;
    if (stage === S_NAILS) this._found = 0;
  }

  // -- Controls --------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_CHECK) return id !== 'check' && id !== 'proof';
    if (this.stage === S_FRAME) return id !== 'cut';
    if (this.stage === S_SHAPE) return id !== 'try';
    if (this.stage === S_NAILS) return id !== 'again';
    return true;
  }

  isControlDisabled() {
    return this._playing;
  }

  getControlValue(id) {
    return id === 'cut' ? this._cut : undefined;
  }

  get _playing() {
    return this._play >= 0 && this._play < REPLAY_S;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'cut' && (value === 'one' || value === 'three')) this._cut = value;
    // "Eject a wrong bead" promises the ejection on its own, so it starts the
    // replay at the ejection rather than making the learner sit through the
    // pairing first: the ejection ramps in over the second half of the replay
    this._play = id === 'proof' ? REPLAY_S * 0.5 : 0;
    this.requestUiUpdate?.();
  }

  // -- Frame -----------------------------------------------------------------

  update(d) {
    if (this._play >= 0) this._play = Math.min(REPLAY_S, this._play + d);
    if (this._found >= 0 && this._found < 2.8) this._found += d;
  }

  busy() {
    return this._playing || (this._found >= 0 && this._found < 2.8);
  }

  /** How far through the replay we are, 0..1. */
  get _u() {
    return this._play < 0 ? 1 : Math.max(0, Math.min(1, this._play / REPLAY_S));
  }

  // -- Drawing ---------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    if (this.stage === S_CHECK) this._drawCheck(ctx, c, t);
    else if (this.stage === S_FRAME) this._drawFrame(ctx, c, t);
    else if (this.stage === S_SHAPE) this._drawShape(ctx, c, t);
    else this._drawNails(ctx, c, t);
  }

  /** Paragraph 1: the one check, and the enzyme that carries the code. */
  _drawCheck(ctx, c, t) {
    const u = this._u;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const head = pill(ctx, c, 'the check the ribosome makes', 24, CHIP_Y, {
      bg: c.accent, size: 14, align: 'left',
    });
    pill(ctx, c, 'check it again', 24 + head.w + 10, CHIP_Y, {
      bg: c.accent, size: 15, align: 'left', scale: pulse,
    });

    drawCheckCard(ctx, c, {
      box: { x: 24, y: 52, w: 520, h: 112 },
      codon: WRONG_CODON,
      anti: anticodonOf(WRONG_CODON),
      ok: u > 0.45,
      bead: WRONG_BEAD,
      wrong: true,
    });

    // the charging enzyme, and the bead it throws out of the second pocket
    const box = { x: 24, y: 184, w: 320, h: 200 };
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, 'the charging enzyme', box.x + 14, box.y + 16, { bg: c.s3, size: 14, align: 'left' });
    const ej = u < 0.4 ? 0 : outBack(Math.min(1, (u - 0.4) / 0.5));
    drawEnzyme(ctx, c, { x: 112, y: 300, s: 1, anti: 'UUU', bead: WRONG_BEAD, eject: ej, wrong: true });
    if (ej > 0.05) pill(ctx, c, 'wrong bead out', 252, 244, { bg: tone(c, 'warning'), size: 14 });
    // the slide's number is the error that survives proofreading, not how often
    // the enzyme throws one out: it ejects nearly every one it mischarges
    pill(ctx, c, `a wrong bead slips past ${REAL_ERRORS}`, box.x + box.w / 2, box.y + box.h - 18, {
      bg: tone(c, 'good'), size: 14,
    });

    const chips = [
      { text: 'codon pairs with anticodon', col: c.accent },
      { text: 'the bead is never checked', col: tone(c, 'warning') },
      { text: 'the enzyme carries the code', col: tone(c, 'good') },
    ];
    let cx = 24;
    chips.forEach((ch, i) => {
      const q = popAt(this._play < 0 ? 9 : this._play, 0.5 + i * 0.3);
      if (!q) return;
      const last = i === 2;
      const r = pill(ctx, c, ch.text, last ? 24 : cx, last ? 442 : 404, {
        bg: ch.col, size: 15, align: 'left', ...q,
      });
      if (!last) cx += r.w + 10;
    });
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, 'think', t);
  }

  /** Paragraph 2: the same message cut two ways. */
  _drawFrame(ctx, c, t) {
    pill(ctx, c, 'one message, two cuts', 24, CHIP_Y, { bg: c.accent, size: 14, align: 'left' });
    const u = this._u;
    for (let i = 0; i < CUTS.length; i++) {
      const cut = CUTS[i];
      const hot = this._cut === (cut.n === 1 ? 'one' : 'three');
      const y = 130 + i * 142;
      drawCard(ctx, c, 24, y - 34, 632, 138);
      pill(ctx, c, cut.title, 40, y - 14, { bg: tone(c, cut.col), size: 15, align: 'left' });
      drawMiniStrip(ctx, c, { x: 40, y: y + 22, pitch: 16, at: CUT_AT, n: cut.n, hot: hot && u > 0.2 });
      const got = cut.got;
      const n = Math.max(1, Math.round(got.length * Math.min(1, u * 1.4)));
      const beads = [];
      for (let k = 0; k < n; k++) beads.push({ code: got[k].bead, wrong: cut.n === 1 && k > 0 });
      drawChainRow(ctx, c, { x: 44, y: y + 74, r: 15, pitch: 38, beads });
      if (cut.n === 1 && u > 0.8) {
        pill(ctx, c, 'stop', 44 + got.length * 38 + 4, y + 74, { bg: tone(c, 'bad'), size: 14, align: 'left' });
      }
      pill(ctx, c, cut.say, 470, y + 50, { bg: tone(c, cut.col), size: 16 });
      pill(ctx, c, cut.note, 470, y + 84, { bg: c.labelMuted, size: 14 });
    }
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, 'think', t);
  }

  /** Paragraph 3: the two ribosomes, and the wedge that sorts them. */
  _drawShape(ctx, c, t) {
    const u = this._u;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const head = pill(ctx, c, 'two ribosomes, three slots each', 24, CHIP_Y, {
      bg: c.accent, size: 14, align: 'left',
    });
    pill(ctx, c, 'try the wedge again', 24 + head.w + 10, CHIP_Y, {
      bg: c.accent, size: 15, align: 'left', scale: pulse,
    });

    const cells = [
      { x: 174, kind: 'bacterium', s: BACT_S * 0.62, sub: 'the smaller one' },
      { x: 506, kind: 'human', s: HUMAN_S * 0.62, sub: 'a little bigger' },
    ];
    for (const cell of cells) {
      drawCard(ctx, c, cell.x - 150, 60, 300, 290);
      pill(ctx, c, cell.kind === 'bacterium' ? 'bacterium 70S' : 'human 80S', cell.x, 84, {
        bg: cell.kind === 'bacterium' ? tone(c, 'warning') : c.accent, size: 15,
      });
      pill(ctx, c, cell.sub, cell.x, 110, { bg: c.labelMuted, size: 14 });
      drawRibosome(ctx, c, {
        x: cell.x, y: 214, s: cell.s, slots: true, fold: cell.kind, mood: 'ok',
      });
    }
    // the wedge tries the bacterial slot first, then the human one
    if (u > 0.05) {
      const p1 = Math.min(1, u / 0.45);
      const x1 = 174 + 48 * BACT_S * 0.62;
      drawWedge(ctx, c, { x: x1, y: 214 - 14 * (1 - outBack(p1)), s: 0.42, rot: 0 });
      if (p1 >= 1) pill(ctx, c, 'the wedge fits', x1, 140, { bg: tone(c, 'good'), size: 14 });
    }
    if (u > 0.5) {
      const p2 = Math.min(1, (u - 0.5) / 0.5);
      const x2 = 506 + 48 * HUMAN_S * 0.62;
      const bounce = Math.sin(p2 * Math.PI * 2) * 10 * (1 - p2);
      drawWedge(ctx, c, { x: x2 + 18, y: 214 - 30 * (1 - outBack(p2)) - bounce, s: 0.45, rot: -0.5 });
      if (p2 >= 1) pill(ctx, c, 'it does not fit', x2 + 24, 140, { bg: tone(c, 'bad'), size: 14 });
    }
    const notes = [
      { text: 'two subunits, three slots, mostly RNA', col: c.accent, at: 0.7 },
      { text: 'the folds differ by a few atoms', col: tone(c, 'warning'), at: 1.0 },
    ];
    notes.forEach((ch, i) => {
      const q = popAt(this._play < 0 ? 9 : this._play, ch.at);
      if (!q) return;
      pill(ctx, c, ch.text, 24, 384 + i * 36, { bg: ch.col, size: 15, align: 'left', ...q });
    });
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, 'oops', t);
  }

  /** Paragraph 4: the bold line, as chips. */
  _drawNails(ctx, c, t) {
    pill(ctx, c, 'what this nails', 24, CHIP_Y, { bg: c.accent, size: 14, align: 'left' });
    const icons = [iconWrongBead, iconCut, iconWedge];
    for (let i = 0; i < 3; i++) {
      const box = { x: 24 + i * 216, y: 66, w: 200, h: 180 };
      drawCard(ctx, c, box.x, box.y, box.w, box.h);
      icons[i](ctx, c, box.x + box.w / 2, box.y + 88);
    }
    for (let i = 0; i < NAILS.length; i++) {
      const q = popAt(this._found, 0.3 + i * 0.45);
      if (!q) continue;
      const y = 292 + Math.floor(i / 2) * 50;
      const x = 24 + (i % 2) * 328;
      pill(ctx, c, NAILS[i].text, x, y, { bg: tone(c, NAILS[i].col), size: 15, align: 'left', ...q });
    }
    if (this._found < 0.3) {
      pill(ctx, c, 'say it again', W / 2, 420, {
        bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, 'proud', t);
  }
}
