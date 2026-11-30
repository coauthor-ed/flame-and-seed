/**
 * SpliceEditorScene - blk-l06-05-02-s02 (observe). The lesson's workbench: a
 * fresh copy of one gene with its recipe pieces shaded and its junk stretches
 * plain, four short boundary signs to find, the splicing machine that cuts at
 * both ends of a junk stretch and glues the recipe pieces together, the frame
 * read in threes, a cap on the front end and a tail of A's on the back, and
 * the pore the finished message leaves through. Three genes, one at a time.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens   - the copy is a strip, the machine is scissors and glue, and the
 *              boundary signs are real short sequences.
 *   1 Scan   - tap the four signs: GU at the front of each junk stretch, AG at
 *              the back. The machine's run finds them too.
 *   2 Cut    - shears at both ends of each junk stretch in turn, the recipe
 *              pieces close up, then read the join in threes.
 *   3 Edit   - the same again, then cap the front end and add the tail.
 *   4 Export - edit three genes exactly and send each one through the pore.
 *
 * Canvas: the machine runs the strip, the junk stretch lifts out, the joined
 * message grows letter by letter and then streams through the pore. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, pill, popAt, rr, mix, alpha } from '../shared/StoryKit.js';
import {
  LAY, SLOT, GENES, Bench, PIPE_LABEL, PIPES, CUT_S,
  copyLen, partsOf, frameOk, words,
  drawLetter, drawCopy, drawMessage, drawRuler, drawMachine, drawEnvelope,
  drawRecord, drawReadouts, cutSpark, TAU,
} from './SpliceKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_SCAN = 1, S_CUT = 2, S_EDIT = 3, S_ALL = 4;

/** The beat each control first appears on: one paragraph, one action. */
const FIRST = { scan: S_SCAN, cut: S_CUT, frame: S_CUT, cap: S_EDIT, out: S_ALL };

/** One chip per job, each at its own x, so no chip ever changes text in place. */
const HINT = {
  scan:  { x: 190, text: 'tap the four signs' },
  cut:   { x: 190, text: 'cut at both signs' },
  frame: { x: 400, text: 'read it in threes' },
  cap:   { x: 190, text: 'cap it, tail it' },
  out:   { x: 330, text: 'export' },
  go:    { x: 160, text: 'edit this gene' },
  wait:  { x: 480, text: 'tap a gene to edit' },
};
const BAND_NAME = { 1: 'one gene on the bench', 2: 'cut and join', 3: 'cap and tail', 4: 'three genes' };

export class SpliceEditorScene extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'The splice editor. A fresh copy of a gene is a strip of letters: the recipe pieces are shaded and the junk ' +
    'stretches between them are plain. Each junk stretch wears a short sequence at each end, GU at the front and ' +
    'AG at the back, so there are four signs to find. Cut at both ends and the machine glues the recipe pieces ' +
    'together: fifteen letters left, five words of three, so the frame is intact, and a join one letter out would ' +
    'leave fourteen or sixteen and break it. Then a cap goes on the front end and a tail of a couple of hundred ' +
    "A's on the back, and only then does the message go out through the pore. Three genes are edited this way, " +
    'and each one is recorded as it leaves.';

  static CONTROLS = [
    { type: 'select', id: 'gene', label: 'Gene:', options: GENES.map((g, k) => ({ value: String(k), label: g.id })) },
    { type: 'button', id: 'scan', label: PIPE_LABEL.scan },
    { type: 'button', id: 'cut', label: PIPE_LABEL.cut },
    { type: 'button', id: 'frame', label: PIPE_LABEL.frame },
    { type: 'button', id: 'cap', label: PIPE_LABEL.cap },
    { type: 'button', id: 'out', label: PIPE_LABEL.out },
    { type: 'button', id: 'run', label: 'Edit this gene' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new Bench();
    this._mx = 300;
    this._my = LAY.mach.y;
    this._tx = 300;
    this._ty = LAY.mach.y;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        rr(g, x - 20, y - 9, 40, 18, 5); g.fillStyle = mix(c.bgSurface, c.s1, 0.34); g.fill();
        rr(g, x + 3, y - 9, 17, 18, 5); g.fillStyle = c.bgSurface; g.fill();
        rr(g, x - 18, y - 7, 36, 4, 2); g.fillStyle = alpha(c.s1, 0.7); g.fill();
      }, text: 'the copy is a strip', sub: 'recipe pieces shaded, junk stretches plain' },
      { icon: (g, x, y) => {
        for (const s of [-1, 1]) {
          g.save(); g.translate(x, y); g.rotate(s * 0.35);
          rr(g, s > 0 ? 0 : -18, -2, 18, 5, 2); g.fillStyle = c.s7; g.fill();
          g.restore();
        }
        g.beginPath(); g.arc(x, y, 3.4, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
      }, text: 'the machine: scissors and glue', sub: 'really RNAs and proteins, a huge complex' },
      { icon: (g, x, y) => {
        drawLetter(g, c, 'G', x - 13, y, { w: 15, h: 20, size: 12 });
        drawLetter(g, c, 'U', x + 3, y, { w: 15, h: 20, size: 12 });
      }, text: 'short signs mark the ends', sub: 'GU at the front, AG at the back' },
    ];
  }

  enter() {
    // the workbench keeps its state across beats: scan, cut, frame, cap and
    // export are five steps of one job, not five separate pictures. A mount
    // that lands straight on a later beat simply starts at step one.
    this._place();
    this.requestUiUpdate?.();
  }

  // -- Where the machine stands, for the step on show --------------------------

  _place() {
    const b = this._bench;
    const g = b.g;
    const junks = partsOf(g).filter((p) => p.k === 'intron');
    const junk = junks[Math.max(0, Math.min(junks.length - 1, b.cutJ))];
    const onCopy = b.phase === 'scan'
      ? LAY.copy.x0 + b.sweep * (copyLen(g) - 1) * LAY.copy.pitch
      : b.phase === 'cut'
        ? LAY.copy.x0 + (junk.a + junk.b) / 2 * LAY.copy.pitch
        : b.step === 'scan' ? LAY.copy.x0 + 60 : 300;
    const onMsg = b.phase === 'frame' || b.phase === 'cap'
      || b.step === 'frame' || b.step === 'cap';
    const atPore = b.phase === 'out' || b.step === 'out' || b.step === 'done';
    this._tx = onCopy;
    this._ty = onMsg ? LAY.msg.y - 66 : atPore ? LAY.msg.y - 50 : LAY.copy.y + 80;
    if (atPore) this._tx = LAY.wall.x0 - 90;
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    if (s === S_LENS) return true;
    if (id === 'gene') return false;
    if (id === 'run') return s !== S_ALL;
    return s < FIRST[id];
  }

  isControlDisabled(id) {
    if (this._bench.moving) return true;
    if (id === 'run') return this._bench.step === 'done';
    return !this._bench.can(id);
  }

  getControlValue(id) { return id === 'gene' ? String(this._bench.gi) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'gene') {
      const k = Number(value) | 0;
      if (k !== this._bench.gi) { this._bench.gi = k; this._bench._resume(); }
    } else if (id === 'run') this._bench.start('run');
    else this._bench.start(id);
    this._place();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    const b = this._bench;
    const r = LAY.rec;
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
      const k = Math.floor((p.y - r.y - 36) / 20);
      if (k >= 0 && k < GENES.length && !b.moving) {
        if (k !== b.gi) { b.gi = k; b._resume(); }
        b.start('run');
        this._place();
        this.requestUiUpdate?.();
      }
      return;
    }
    if (b.tap(p.x, p.y)) { this._place(); this.requestUiUpdate?.(); }
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    const ended = this._bench.step_(d);
    if (ended === 'all') this.celebrate(LAY.pore.x, LAY.pore.y, 34);
    if (ended) { this._place(); this.requestUiUpdate?.(); }
    const k = 1 - Math.pow(0.002, d);
    this._mx += (this._tx - this._mx) * k;
    this._my += (this._ty - this._my) * k;
  }

  busy() {
    return this._bench.moving
      || Math.abs(this._tx - this._mx) > 0.6
      || Math.abs(this._ty - this._my) > 0.6;
  }

  // -- Picture -----------------------------------------------------------------

  draw(ctx, c, t) {
    const b = this._bench;
    const g = b.g;
    drawWall(ctx, c);
    this._nucleoplasm(ctx, c);

    if (this.stage === S_LENS) {
      pill(ctx, c, 'the copy', LAY.copyTag.x, LAY.copyTag.y, { bg: c.labelMuted, size: 14, align: 'left' });
      this._legend(ctx, c);
      drawCopy(ctx, c, g, { found: b.found, gone: b.cutOut });
      pill(ctx, c, 'the joined message', LAY.msgTag.x, LAY.msgTag.y, { bg: c.labelMuted, size: 14, align: 'left' });
      drawEnvelope(ctx, c, { t, open: 0 });
      return;
    }

    pill(ctx, c, BAND_NAME[this.stage], 24, LAY.head.y, { bg: c.s4, size: 15, align: 'left' });
    this._legend(ctx, c);
    pill(ctx, c, 'the copy', LAY.copyTag.x, LAY.copyTag.y, { bg: c.labelMuted, size: 14, align: 'left' });

    drawCopy(ctx, c, g, { found: b.found, cut: b.phase === 'cut' ? b.cutJ : -1, lift: b.lift, gone: b.cutOut });
    if (b.phase === 'scan') {
      const head = LAY.copy.x0 + b.sweep * (copyLen(g) - 1) * LAY.copy.pitch;
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(head, LAY.copy.y, 19, 0, TAU); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(head + 13, LAY.copy.y + 13); ctx.lineTo(head + 24, LAY.copy.y + 24);
      ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();
    }
    // the spark, once per junk stretch, on whichever one the cut is on
    if (b.phase === 'cut') {
      const seg = b._pt - CUT_S * Math.max(0, b.cutJ);
      if (seg < CUT_S) cutSpark(ctx, c, this._mx, LAY.copy.y + 36, seg / CUT_S);
    }

    pill(ctx, c, 'the joined message', LAY.msgTag.x, LAY.msgTag.y, { bg: c.labelMuted, size: 14, align: 'left' });
    if (b.n <= 0) {
      ctx.save();
      ctx.strokeStyle = alpha(c.labelMuted, 0.55);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 7]);
      rr(ctx, SLOT.x, LAY.msg.y - SLOT.h / 2, SLOT.w, SLOT.h, 11);
      ctx.stroke();
      ctx.restore();
    }
    drawMessage(ctx, c, b.kept, {
      dx: b.dx, n: b.n,
      cap: b.capT > 0, capT: b.capT,
      tail: b.tailT > 0, tailT: b.tailT, tailN: LAY.tail.n,
    });
    if (b.frameT > 0) {
      const u = Math.min(1, b.frameT * 1.4);
      drawRuler(ctx, c, b.kept.length, { dx: b.dx, y: LAY.ruler.y + (1 - u) * 14, alpha: u });
    }

    drawEnvelope(ctx, c, { t, open: b.dx > 0 ? Math.min(1, b.dx / 40) : 0 });
    if (b.dx > 40) {
      const p = popAt(Math.min(1, (b.dx - 40) / 60), 0);
      if (p) pill(ctx, c, 'out', LAY.pore.x, LAY.pore.y + 54, { bg: c.good, size: 14, ...p });
    }

    const cutting = b.phase === 'cut';
    const seg = cutting ? b._pt - CUT_S * Math.max(0, b.cutJ) : -1;
    const joinT = cutting ? b._pt - CUT_S * partsOf(g).filter((p) => p.k === 'intron').length : -1;
    drawMachine(ctx, c, this._mx, this._my, t, {
      mood: cutting ? 'work' : b.step === 'out' || b.step === 'done' ? 'happy' : 'scan',
      close: seg >= 0 ? Math.max(0, 1 - Math.abs(seg - 0.5) * 3) : 0,
      glue: joinT >= 0 ? Math.max(0, Math.min(1, joinT * 2.4)) : b.capped ? 1 : 0,
    });

    drawRecord(ctx, c, b.done, b.gi, {});
    drawReadouts(ctx, c, {
      kept: b.kept.length,
      gone: b.gone,
      frame: b.framed ? `${words(b.kept.length)} words` : '',
      frameOk: frameOk(b.kept.length),
    });

    this._hint(ctx, c, t);
    if (b.cheer >= 0) {
      const p = popAt(b.cheer, 0.15);
      if (p) pill(ctx, c, 'all three out', 300, LAY.head.y, { bg: c.good, size: 15, ...p });
    }
  }

  _nucleoplasm(ctx, c) {
    rr(ctx, 12, 62, 600, 296, 34);
    ctx.fillStyle = mix(c.bgDeep, c.s5, 0.13);
    ctx.fill();
    rr(ctx, 18, 68, 588, 284, 30);
    ctx.fillStyle = mix(c.bgDeep, c.s5, 0.09);
    ctx.fill();
  }

  _legend(ctx, c) {
    const y = LAY.copyTag.y;
    // the swatch goes down first and the text starts clear of it, so the label
    // never reads as "cipe piece"
    rr(ctx, 292, y - 7, 15, 14, 3);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.7);
    ctx.fill();
    pill(ctx, c, 'recipe piece', 312, y, { bg: c.bgSurface, ink: c.label, size: 14, align: 'left' });
    rr(ctx, 448, y - 7, 15, 14, 3);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.5);
    ctx.fill();
    pill(ctx, c, 'junk stretch', 468, y, { bg: c.bgSurface, ink: c.label, size: 14, align: 'left' });
  }

  _hint(ctx, c, t) {
    const b = this._bench;
    if (this.stage === S_ALL && b.step === 'done') {
      const h = HINT.wait;
      pill(ctx, c, h.text, h.x, LAY.hint.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (b.moving) return;
    // the chip names the first step this beat still offers: the control bar
    // only grows as the lesson's paragraphs arrive, so the two must agree
    const key = this.stage === S_ALL
      ? (['scan', 'cut', 'frame', 'cap'].includes(b.step) ? 'go' : b.step)
      : Object.keys(FIRST).find((id) => this.stage >= FIRST[id] && PIPES.indexOf(id) >= b.next);
    if (!key) return;
    const h = HINT[key] || HINT.go;
    pill(ctx, c, h.text, h.x, LAY.hint.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    if (b.missT >= 0 && b.missT < 1.1) {
      pill(ctx, c, 'no sign there', 520, LAY.hint.y, {
        bg: c.bgSurface, ink: c.label, size: 14, alpha: 1 - b.missT / 1.1,
      });
    }
  }
}
