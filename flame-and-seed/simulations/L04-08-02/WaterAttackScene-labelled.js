/**
 * WaterAttackScene-labelled - blk-l04-08-02-s04 (explain). The same cut-away as
 * the observe scene, played one paragraph at a time: RNA's ribose with a
 * hydroxyl that can reach the phosphate link beside it, DNA's deoxyribose with
 * a plain hydrogen where that hydroxyl was, the base swap from U to T, and the
 * two tapes side by side at the end.
 *
 * Beats (splitSteps() counts 4):
 *   0 Ribose   - the 2'-OH swings to the link beside it, the backbone snaps,
 *                and a water molecule finishes the job. That handle is what the
 *                cell's own machinery cuts with, and a message is in pieces
 *                within hours.
 *   1 Deoxy    - the same diagram with a hydrogen in its place. Nothing swings,
 *                nothing is cut, and the strand survives days and years.
 *   2 T for U  - thymine beside uracil: the same ring with one more carbon.
 *   3 Message  - the two tapes: a message and an archive, one oxygen apart.
 *
 * Canvas: the swinging hydroxyl, the flying fragment and the opening gaps are
 * continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, darken, lighten, leader } from '../shared/StoryKit.js';
import {
  Tape, CUT_S, ATTACK_KEY, SAFE_KEY, strandCol, drawTape, drawTray, drawCutaway, drawCutVerdicts,
  drawBaseTile, rule, cardText,
} from './TapeKit.js';

const S_RIBOSE = 0, S_DEOXY = 1, S_TFORU = 2, S_MESSAGE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_RIBOSE, dwellMs: null }],
  [{ idx: S_DEOXY, dwellMs: null }],
  [{ idx: S_TFORU, dwellMs: null }],
  [{ idx: S_MESSAGE, dwellMs: null }],
];

/** How long each beat's own little animation takes, seconds. */
const PLAY_S = [CUT_S.end + 0.6, 2.6, 3.0, 2.6];

/** Clamped smoothstep for the one-carbon cross. */
const smoothstep = (u) => { const k = u < 0 ? 0 : u > 1 ? 1 : u; return k * k * (3 - 2 * k); };

const LAY = {
  cut: { cx: 340, cy: 226, s: 0.70, verdictY: 380 },
  tray: { x: 20, y: 404, w: 640, h: 88 },
  tape: { x: 40, w: 566, dy: 66 },
  shelfY: 496,
  baseA: { x: 24, y: 84, w: 276, h: 316 },
  baseB: { x: 380, y: 84, w: 276, h: 316 },
  tile: { y: 200, s: 116 },
  sum: { x: 20, y: 76, w: 640, h: 376 },
  sumRowY: [148, 250],
  sumTape: { x: 210, w: 402 },
};

export class WaterAttackSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - one short replay per beat
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives no Lens card for this slide
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'The same magnified sugar-phosphate link, one paragraph at a time. RNA\'s ribose carries a hydroxyl on its ' +
    'second carbon: the hydroxyl swings across to the phosphate link beside it, the backbone snaps, the piece ' +
    'beyond flies away, and a water molecule finishes the job. In a working cell that hydroxyl is the handle ' +
    'the cell\'s own machinery takes hold of, and a message is in pieces within hours. DNA\'s deoxyribose is the ' +
    'same ring with a plain hydrogen there instead. Nothing swings, ' +
    'nothing is cut, and the strand survives days, years, and dry and cold for tens of thousands of years. ' +
    'One more difference: DNA uses thymine where RNA uses uracil, the same ring with one more carbon. A damaged ' +
    'cytosine turns into uracil, and uracil is not a DNA letter, so any U the cell finds in DNA is a damaged C ' +
    'and the repair machinery pulls it out and puts a C back. At the end the two tapes sit side by side: one ' +
    'oxygen is the difference between a message and an archive.';

  static CONTROLS = [
    { type: 'button', id: 'watch', label: 'Watch it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rna = new Tape('rna');
    this._dna = new Tape('dna');
    this._play = 0;             // seconds into this beat's own animation
    this._cheered = false;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._play = 0;
    this._cheered = false;
    this._rna.reset();
    this._dna.reset();
    if (stage === S_RIBOSE || stage === S_DEOXY) {
      // Four hours at body temperature: the paragraph's "within hours". RNA is in
      // pieces by then, DNA has not moved.
      this._rna.elapsed = 4;
      this._dna.elapsed = 4;
    }
    if (stage === S_MESSAGE) {
      // Two hours: about the hour a working message lasts in a leaf.
      this._rna.elapsed = 2;
      this._dna.elapsed = 2;
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden() { return false; }
  isControlDisabled() { return this.busy(); }
  getControlValue() { return undefined; }

  onControlChange(id) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'watch') { this._play = 0; this._cheered = false; }
    this.requestUiUpdate?.();
  }

  // -- Pointer: a tap on the atom that does the work --------------------------------

  pointerUp(p) {
    if (this.stage === S_TFORU) {
      if (this._hitTile(p, LAY.baseB)) { this._play = 0; this._cheered = false; }
      return;
    }
    if (this.stage !== S_RIBOSE) return;
    // The hydroxyl's home, in canvas coordinates, from the cut-away's own geometry.
    const hx = LAY.cut.cx - 150 * LAY.cut.s;
    const hy = LAY.cut.cy + 102 * LAY.cut.s;
    if (Math.hypot(p.x - hx, p.y - hy) < 34) { this._play = 0; this._cheered = false; }
  }

  _hitTile(p, box) {
    const tx = box.x + box.w / 2;
    return Math.abs(p.x - tx) < LAY.tile.s / 2 && Math.abs(p.y - LAY.tile.y) < LAY.tile.s / 2;
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    const end = PLAY_S[Math.min(PLAY_S.length - 1, Math.max(0, this.stage))];
    const before = this._play;
    this._play = Math.min(end, this._play + d);
    if (this.stage === S_RIBOSE && before < CUT_S.snap && this._play >= CUT_S.snap && !this._cheered) {
      this._cheered = true;
      this.celebrate(LAY.cut.cx - 98 * LAY.cut.s, LAY.cut.cy - 40 * LAY.cut.s, 26);
    }
  }

  busy() {
    const end = PLAY_S[Math.min(PLAY_S.length - 1, Math.max(0, this.stage))];
    return this._play < end;
  }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_TFORU) { this._tForU(ctx, c, t); return; }
    if (this.stage === S_MESSAGE) { this._message(ctx, c, t); return; }
    this._sugarBeat(ctx, c, t);
  }

  /** Beats 0 and 1: the magnified link above, the real strand in its tray below. */
  _sugarBeat(ctx, c, t) {
    const deoxy = this.stage === S_DEOXY;
    drawShelf(ctx, c, 8, 672, LAY.shelfY);
    drawCutaway(ctx, c, {
      cx: LAY.cut.cx, cy: LAY.cut.cy, s: LAY.cut.s, age: this._play, deoxy,
    });
    if (!deoxy) drawCutVerdicts(ctx, c, this._play, LAY.cut.verdictY);

    drawTray(ctx, c, LAY.tray);
    const col = strandCol(c, deoxy ? 'dna' : 'rna');
    // Every chip lives in the tray's label row: the tape below it is nothing but
    // tape, so a label can never land on the evidence it names.
    let px = LAY.tray.x + 14;
    px += pill(ctx, c, deoxy ? 'a long DNA strand' : 'a long RNA strand', px, LAY.tray.y + 24, {
      bg: col, size: 15, align: 'left',
    }).w + 10;
    px += pill(ctx, c, deoxy ? 'tens of thousands of years' : 'the cell cuts it: within hours', px, LAY.tray.y + 24, {
      bg: deoxy ? c[SAFE_KEY] : c[ATTACK_KEY], size: 14, align: 'left',
    }).w + 10;
    const tape = deoxy ? this._dna : this._rna;
    drawTape(ctx, c, {
      x: LAY.tape.x, y: LAY.tray.y + LAY.tape.dy, w: LAY.tape.w, col, cuts: tape.cuts(37), beadH: 15,
    });
    pill(ctx, c, deoxy ? 'one piece' : 'in pieces', LAY.tray.x + LAY.tray.w - 14, LAY.tray.y + 24, {
      bg: deoxy ? c[SAFE_KEY] : c[ATTACK_KEY], size: 15, align: 'right',
      ...(popAt(this._play, deoxy ? 1.1 : CUT_S.snap - 0.1) || {}),
    });
    if (!deoxy && this._play < CUT_S.go) {
      pill(ctx, c, 'watch the hydroxyl', 340, 56, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  /** Beat 2: thymine is uracil with one more carbon. */
  _tForU(ctx, c, t) {
    const A = LAY.baseA, B = LAY.baseB;
    drawCard(ctx, c, A.x, A.y, A.w, A.h);
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'RNA', A.x + 14, A.y + 24, { bg: strandCol(c, 'rna'), size: 15, align: 'left' });
    pill(ctx, c, 'DNA', B.x + 14, B.y + 24, { bg: strandCol(c, 'dna'), size: 15, align: 'left' });

    // The extra carbon crosses from uracil's side to thymine's, which is the
    // whole difference this paragraph names: same ring, one carbon more.
    const k = smoothstep((this._play - 0.6) / 1.5);
    const from = { x: A.x + A.w + 26, y: 214 };
    const to = { x: B.x + B.w - 52, y: 214 };
    const kx = from.x + (to.x - from.x) * k;
    const ky = from.y + (to.y - from.y) * k - 6 * Math.sin(k * Math.PI);

    drawBaseTile(ctx, c, A.x + A.w / 2, LAY.tile.y, LAY.tile.s, 'U', c.s7);
    drawBaseTile(ctx, c, B.x + B.w / 2, LAY.tile.y, LAY.tile.s, 'T', c.s7);
    if (k > 0.01 && k < 0.99) {
      leader(ctx, B.x + B.w / 2 + LAY.tile.s / 2, LAY.tile.y, kx - 24, ky, c.warning, 0.85);
    }
    drawBaseTile(ctx, c, kx, ky, 44, 'C', c.broth);
    if (k >= 0.99) leader(ctx, B.x + B.w / 2 + LAY.tile.s / 2, LAY.tile.y, kx - 24, ky, c.warning, 0.9);

    pill(ctx, c, 'uracil', A.x + A.w / 2, A.y + 208, { bg: c.s7, size: 17, ...(popAt(this._play, 0.1) || {}) });
    pill(ctx, c, 'thymine', B.x + B.w / 2, A.y + 208, { bg: c.s7, size: 17, ...(popAt(this._play, 0.1) || {}) });
    pill(ctx, c, 'one carbon more', B.x + B.w / 2, A.y + 272, {
      bg: c.warning, size: 15, ...(popAt(this._play, 1.9) || {}),
    });
    this._arrow(ctx, c, A.x + A.w + 40, LAY.tile.y);

    pill(ctx, c, 'no U in healthy DNA', 340, 452, {
      bg: c.accent, size: 15, ...(popAt(this._play, 2.2) || {}),
    });
    pill(ctx, c, 'so any U is a damaged C', 340, 488, {
      bg: c.labelMuted, size: 14, ink: c.bgDeep, ...(popAt(this._play, 2.5) || {}),
    });
  }

  /** A right-pointing arrow between the two cards, drawn as one filled shape. */
  _arrow(ctx, c, x, y) {
    const h = 22, hx = 30, tip = 40;
    const path = (dy) => {
      ctx.beginPath();
      ctx.moveTo(x - hx, y - h + dy);
      ctx.lineTo(x + 2 + dy * 0.2, y - h + dy);
      ctx.lineTo(x + 2 + dy * 0.2, y - h - 18 + dy);
      ctx.lineTo(x + tip, y + dy);
      ctx.lineTo(x + 2 + dy * 0.2, y + h + 18 + dy);
      ctx.lineTo(x + 2 + dy * 0.2, y + h + dy);
      ctx.lineTo(x - hx, y + h + dy);
      ctx.closePath();
    };
    path(4);
    ctx.fillStyle = darken(c.warning, 0.38);
    ctx.fill();
    path(0);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - hx + 5, y - h + 6);
    ctx.lineTo(x + 1, y - h + 6);
    ctx.lineTo(x + 1, y - h + 11);
    ctx.lineTo(x - hx + 5, y - h + 11);
    ctx.closePath();
    ctx.fillStyle = lighten(c.warning, 0.45);
    ctx.fill();
  }

  /** Beat 3: the two tapes, and the one oxygen between them. */
  _message(ctx, c, t) {
    const k = LAY.sum;
    drawShelf(ctx, c, 8, 672, 460);
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    const rows = [
      { kind: 'rna', tag: 'a message', sub: 'tears up in an hour', col: strandCol(c, 'rna') },
      { kind: 'dna', tag: 'an archive', sub: 'lasts for years', col: strandCol(c, 'dna') },
    ];
    rows.forEach((row, i) => {
      const y = LAY.sumRowY[i];
      const tape = row.kind === 'rna' ? this._rna : this._dna;
      pill(ctx, c, row.kind === 'rna' ? 'RNA' : 'DNA', k.x + 16, y, {
        bg: row.col, size: 15, align: 'left', ...(popAt(this._play, i * 0.35) || {}),
      });
      pill(ctx, c, row.tag, k.x + 76, y, {
        bg: row.col, size: 15, align: 'left', ...(popAt(this._play, 0.2 + i * 0.35) || {}),
      });
      // The gaps open one by one, so the RNA tape visibly comes apart.
      const open = Math.max(0, Math.min(1, (this._play - 0.4 - i * 0.2) / 1.2));
      const cuts = tape.cuts(37).map((v, j) => (v && j / 40 <= open ? 1 : 0));
      drawTape(ctx, c, {
        x: LAY.sumTape.x, y, w: LAY.sumTape.w, col: row.col, cuts, beadH: 13,
      });
      cardText(ctx, c, k.x + 16, y + 40, row.sub, { size: 14, col: c.labelMuted });
    });
    rule(ctx, c, k.x + 16, k.x + k.w - 16, 208);
    rule(ctx, c, k.x + 16, k.x + k.w - 16, 312);
    const q = popAt(this._play, 1.5);
    pill(ctx, c, 'one oxygen', 340, 364, { bg: c.warning, size: 22, ...(q || {}) });
    pill(ctx, c, 'the difference', 340, 404, {
      bg: c.accent, size: 15, ...(popAt(this._play, 1.9) || {}),
    });
    pill(ctx, c, 'only that one atom is different', 340, 434, {
      bg: c.labelMuted, size: 14, ink: c.bgDeep, ...(popAt(this._play, 2.2) || {}),
    });
  }
}
