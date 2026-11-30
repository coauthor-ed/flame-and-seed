/**
 * HookeLeeuwenhoekScene - blk-l05-01-02-s02 (observe). Ajji's bench: Hooke's
 * tube of lenses, Leeuwenhoek's single bead, then the brass Lens. Pick the
 * instrument and the sample, look through it, and sketch what you see.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the two microscopes as they were; what they saw came from
 *                their own sketches; the brass Lens is what shows the moong
 *                root today.
 *   1 Cork    - Hooke's tube on a slice of cork: rows of empty boxes. Look,
 *                then sketch. The record tiles fill as you go.
 *   2 Pond    - Leeuwenhoek's bead on pond water (swimming, spinning,
 *                dividing) and on tooth scrapings.
 *   3 Root    - the brass Lens on the moong root tip: the same boxes, alive.
 *                Zoom on one, then a drop of Kabir's blood: the discs.
 *
 * Canvas: swimmers wriggling, a bacterium dividing, discs drifting, the
 * pencil lines of a sketch; labels are short chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, ellipse, alpha, mix, lighten, darken } from '../shared/StoryKit.js';
import {
  G, INSTRUMENTS, SAMPLES, ORDER, resolves, drawBench, drawInstrument, drawField, drawFieldRim,
  drawFieldRing, drawRecordTile, drawCorkSlice, drawRootTip, drawDisc, drawTooth, drawBacterium,
  dropPath, iconScope, tickMark, crossMark, bloodColor,
} from './CellKit.js';

const S_LENS = 0, S_CORK = 1, S_POND = 2, S_ROOT = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_CORK, dwellMs: null }],
  [{ idx: S_POND, dwellMs: null }],
  [{ idx: S_ROOT, dwellMs: null }],
];

// The panel on the right; the instrument and the sample stand on the bench.
const CARD = { x: 350, y: 40, w: 310, h: 460 };
const FIELD = { x: 505, y: 198, r: 92 };
const INSTR_X = 118;
const SAMPLE_X = 256;
const BENCH_Y = 400;
const TILE = { w: 50, h: 28, gap: 6 };

const BEAT_STAGE = {
  [S_CORK]: { inst: 'hooke', sample: 'cork' },
  [S_POND]: { inst: 'leeuwenhoek', sample: 'pond' },
  [S_ROOT]: { inst: 'lens', sample: 'root' },
};

export class HookeLeeuwenhoekScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;
  static ARIA_LABEL =
    'Ajji\'s bench with the two old microscopes and the brass Lens. Through Hooke\'s tube a slice of cork shows ' +
    'rows of empty boxes. Through Leeuwenhoek\'s bead, pond water shows small swimmers that swim, spin and ' +
    'divide, and tooth scrapings show more of them. Through the brass Lens the moong root tip shows the same ' +
    'boxes, alive, and a drop of Kabir\'s blood shows pale discs. A lens can only make out what is big enough ' +
    'for it, so a sample can be too small. Every sample you look at is ticked into your record.';

  static CONTROLS = [
    { type: 'select', id: 'instrument', label: 'Instrument:', options: [
      { value: 'hooke', label: "Hooke's tube, 1665" },
      { value: 'leeuwenhoek', label: "Leeuwenhoek's bead, 1670s–80s" },
      { value: 'lens', label: 'the brass Lens, today' },
    ] },
    { type: 'select', id: 'sample', label: 'Sample:', options: ORDER.map((k) => ({ value: k, label: SAMPLES[k].name })) },
    { type: 'button', id: 'look', label: 'Look again' },
    { type: 'button', id: 'sketch', label: 'Sketch it' },
    { type: 'button', id: 'zoom', label: 'Zoom in' },
  ];

  constructor(container, config) {
    super(container, config);
    this._inst = 'hooke';
    this._sample = 'cork';
    this._watch = -1;          // seconds into the current look; -1 = not looking
    this._looked = false;      // this pair has been looked at
    this._sketch = false;
    this._zoom = false;
    this._seen = {};           // sample id -> ticked in the record
    this._found = false;       // the learner has connected cork to the root
    this._foundAge = -1;
  }

  // -- Beats ---------------------------------------------------------------

  enter(stage) {
    const b = BEAT_STAGE[stage];
    this._watch = -1;
    this._looked = false;
    this._sketch = false;
    this._zoom = false;
    this._inst = b ? b.inst : 'hooke';
    this._sample = b ? b.sample : 'cork';
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => iconScope(g, c, x, y), text: 'two microscopes, as they were', sub: 'drawn to fit, not to scale' },
      { icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x - 2, y - 2, 4, 0, Math.PI * 2); g.fillStyle = c.bgDeep; g.fill();
        }, text: 'what they saw: their sketches', sub: 'no photograph existed yet' },
      { icon: (g, x, y) => {
          rr(g, x - 18, y - 12, 36, 24, 7); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fillStyle = c.bgDeep; g.fill();
        }, text: 'the moong root: today\'s Lens' },
    ];
  }

  // -- Controls ------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'zoom') return this._sample !== 'root';
    return false;
  }

  isControlDisabled(id) {
    if (id === 'look') return this.busy();   // only while a look is still playing
    if (id === 'sketch' || id === 'zoom') return !this._looked;
    return false;
  }

  getControlValue(id) {
    if (id === 'instrument') return this._inst;
    if (id === 'sample') return this._sample;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'instrument') this._setPair(value, this._sample);
    else if (id === 'sample') this._setPair(this._inst, value);
    else if (id === 'look') this.look();
    else if (id === 'sketch') { this._sketch = !this._sketch; this._zoom = false; }
    else if (id === 'zoom') { this._zoom = !this._zoom; this._sketch = false; }
    this.requestUiUpdate?.();
  }

  _setPair(inst, sample) {
    if (!INSTRUMENTS[inst] || !SAMPLES[sample]) return;
    this._inst = inst;
    this._sample = sample;
    this._watch = -1;
    this._looked = false;
    this._sketch = false;
    this._zoom = false;
  }

  look() {
    if (this.stage === S_LENS) return;
    this._watch = 0;
    this._looked = true;
    this._sketch = false;
  }

  // -- Taps ----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (Math.hypot(p.x - FIELD.x, p.y - FIELD.y) <= FIELD.r + 12) this.look();
    else if (Math.hypot(p.x - SAMPLE_X, p.y - 330) < 64) this.look();
  }

  // -- Model ---------------------------------------------------------------

  update(d) {
    if (this._watch >= 0) {
      const len = SAMPLES[this._sample].watch;
      this._watch = Math.min(len, this._watch + d);
      if (this._watch >= len && resolves(this._inst, this._sample)) this._seen[this._sample] = true;
    }
    if (!this._found && this._seen.cork && this._seen.root && this.stage >= S_ROOT) {
      this._found = true;
      this._foundAge = 0;
      this.celebrate(FIELD.x, FIELD.y, 30);
    }
    if (this._foundAge >= 0) this._foundAge += d;
  }

  busy() {
    return this._watch >= 0 && this._watch < SAMPLES[this._sample].watch;
  }

  // -- Draw ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, BENCH_Y);
    drawInstrument(ctx, c, this._inst, INSTR_X, BENCH_Y - 4, t);
    const ins = INSTRUMENTS[this._inst];
    let px = 20;
    px += pill(ctx, c, ins.name, px, 30, { bg: c[ins.col], size: 15, align: 'left' }).w + 8;
    pill(ctx, c, `${ins.mag}${G.times}`, px, 30, { bg: c.labelMuted, size: 15, align: 'left' });
    if (this.stage === S_LENS) return;   // the Lens card covers the rest
    this._drawBenchSide(ctx, c, t);
    this._drawCard(ctx, c, t);
  }

  _drawBenchSide(ctx, c, t) {
    this._drawSample(ctx, c, t);
    const smp = SAMPLES[this._sample];
    pill(ctx, c, smp.short, SAMPLE_X, 438, { bg: c.s2, size: 15 });
    pill(ctx, c, smp.sizeLabel, SAMPLE_X, 474, { bg: c.labelMuted, size: 14 });
  }

  _drawSample(ctx, c, t) {
    const y = 330;
    ellipse(ctx, SAMPLE_X, y + 62, 54, 13, 0);
    ctx.fillStyle = darken(c.labelMuted, 0.55);
    ctx.fill();
    ellipse(ctx, SAMPLE_X, y + 56, 54, 13, 0);
    ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
    ctx.fill();
    ellipse(ctx, SAMPLE_X - 16, y + 52, 16, 4, -0.2);
    ctx.fillStyle = lighten(c.labelMuted, 0.4);
    ctx.fill();
    const s = this._sample;
    if (s === 'cork') {
      drawCorkSlice(ctx, c, SAMPLE_X, y + 20, 78, 34);
    } else if (s === 'pond') {
      dropPath(ctx, SAMPLE_X, y + 8, 46, 38);
      ctx.fillStyle = darken(mix(c.water, c.mold, 0.4), 0.4);
      ctx.fill();
      dropPath(ctx, SAMPLE_X, y + 2, 46, 38);
      ctx.fillStyle = mix(c.water, c.mold, 0.4);
      ctx.fill();
      ellipse(ctx, SAMPLE_X - 16, y - 16, 12, 6, -0.6);
      ctx.fillStyle = lighten(c.water, 0.55);
      ctx.fill();
      drawBacterium(ctx, c, SAMPLE_X + 14, y + 14, 10, Math.sin(t * 1.6) * 0.6 - 0.3, t, { face: true });
    } else if (s === 'teeth') {
      drawTooth(ctx, c, SAMPLE_X, y + 4, 0.9, t);
      drawBacterium(ctx, c, SAMPLE_X - 40, y + 24, 8, -0.5, t + 1, {});
      drawBacterium(ctx, c, SAMPLE_X + 40, y + 20, 9, 0.4, t + 2, {});
    } else if (s === 'root') {
      for (let i = 0; i < 2; i++) {
        const bx = SAMPLE_X - 34 + i * 38;
        rr(ctx, bx, y - 86, 32, 30, 7);
        ctx.fillStyle = darken(mix(c.mold, c.bgDeep, 0.25), 0.35);
        ctx.fill();
        rr(ctx, bx - 3, y - 90, 32, 30, 7);
        ctx.fillStyle = mix(c.mold, c.bgDeep, 0.25);
        ctx.fill();
        rr(ctx, bx, y - 87, 26, 24, 5);
        ctx.fillStyle = mix(c.mold, c.warning, 0.35);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + 14, y - 75, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = c.s4;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + 12, y - 77, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = lighten(c.s4, 0.5);
        ctx.fill();
      }
      rr(ctx, SAMPLE_X - 9, y - 66, 18, 56, 8);
      ctx.fillStyle = darken(mix(c.warning, c.mold, 0.3), 0.3);
      ctx.fill();
      rr(ctx, SAMPLE_X - 9, y - 70, 18, 56, 8);
      ctx.fillStyle = mix(c.warning, c.mold, 0.3);
      ctx.fill();
      rr(ctx, SAMPLE_X - 5, y - 66, 5, 44, 3);
      ctx.fillStyle = lighten(mix(c.warning, c.mold, 0.3), 0.4);
      ctx.fill();
      drawRootTip(ctx, c, SAMPLE_X, y + 40, 0.78, t, {});
    } else {
      ctx.beginPath();
      ctx.arc(SAMPLE_X, y + 8, 52, 0, Math.PI * 2);
      ctx.fillStyle = darken(bloodColor(c), 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(SAMPLE_X, y + 2, 52, 0, Math.PI * 2);
      ctx.fillStyle = bloodColor(c);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(SAMPLE_X, y + 2, 52, Math.PI * 1.1, Math.PI * 1.45);
      ctx.strokeStyle = alpha(lighten(c.s6, 0.4), 0.55);
      ctx.lineWidth = 4;
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        drawDisc(ctx, c, SAMPLE_X - 24 + (i % 2) * 44, y - 12 + Math.floor(i / 2) * 30, 14,
          { ang: i * 0.6, face: i === 1 });
      }
    }
  }

  _drawCard(ctx, c, t) {
    rr(ctx, CARD.x, CARD.y + 5, CARD.w, CARD.h, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, CARD.x, CARD.y, CARD.w, CARD.h, 12);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();

    const live = resolves(this._inst, this._sample);
    const smp = SAMPLES[this._sample];
    const ins = INSTRUMENTS[this._inst];
    const midX = CARD.x + CARD.w / 2;

    pill(ctx, c, this._sketch ? 'your sketch' : 'what you see', midX, CARD.y + 28,
      { bg: this._sketch ? c.warning : c.accent, size: 15 });

    drawFieldRim(ctx, c, FIELD.x, FIELD.y, FIELD.r, this._sketch);
    drawField(ctx, c, FIELD.x, FIELD.y, FIELD.r, this._sample, {
      pencil: this._sketch, zoom: this._zoom, watch: Math.max(0, this._watch),
      live: this._looked ? live : true, clock: this.clock,
    });
    drawFieldRing(ctx, c, FIELD.x, FIELD.y, FIELD.r, this._sketch);
    if (!this._looked && !this._sketch) {
      pill(ctx, c, 'look through it', FIELD.x, CARD.y + 278,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(this.clock * 5) });
    }
    if (this._zoom) {
      const q = popAt(this.age, 0.25);
      if (q) pill(ctx, c, 'one cell', FIELD.x - 40, FIELD.y - FIELD.r + 20, { bg: c.accent, size: 14, ...q });
    }

    pill(ctx, c, `${smp.short}: ${smp.sizeLabel}`, midX, CARD.y + 308, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, `this lens: ${ins.res} mm`, midX, CARD.y + 338, { bg: c.labelMuted, size: 14 });
    if (!this._looked) {
      pill(ctx, c, 'not looked at yet', midX, CARD.y + 370, { bg: c.labelMuted, size: 15 });
    } else if (live) {
      const b = pill(ctx, c, this._sketch ? 'sketched' : 'seen', midX + 12, CARD.y + 370, { bg: c.good, size: 15 });
      tickMark(ctx, c, b.x0 - 20, CARD.y + 370, 10);
    } else {
      const b = pill(ctx, c, 'too small for this lens', midX + 12, CARD.y + 370, { bg: c.bad, size: 15 });
      crossMark(ctx, c, b.x0 - 20, CARD.y + 370, 10);
    }

    const x0 = midX - (ORDER.length * TILE.w + (ORDER.length - 1) * TILE.gap) / 2;
    ORDER.forEach((id, i) => {
      drawRecordTile(ctx, c, x0 + i * (TILE.w + TILE.gap), CARD.y + 428, TILE.w, TILE.h,
        SAMPLES[id].short, !!this._seen[id]);
    });
    if (this._foundAge >= 0) {
      const q = popAt(this._foundAge, 0.1);
      if (q) pill(ctx, c, 'the same boxes, alive', midX + 12, CARD.y + 404, { bg: c.good, size: 15, ...q });
    } else {
      pill(ctx, c, 'your record', midX, CARD.y + 404, { bg: c.labelMuted, size: 14 });
    }
  }
}
