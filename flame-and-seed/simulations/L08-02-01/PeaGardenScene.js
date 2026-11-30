/**
 * PeaGardenScene - blk-l08-02-01-s02 (observe). Ajji's pea patch: two pure
 * lines, one hand cross with a brush, the children counted, then the children
 * crossed with each other and the grandchildren counted. Finally the same
 * cross run with ten plants and with a thousand.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - seven traits drawn, four of them crossed; hand crosses with a
 *               brush; a season in seconds; counts scatter, ratios hold.
 *   1 Parents - a tall line and a short line, each breeding true. Cross them
 *               with the brush and count the children.
 *   2 Children- cross two of the children with each other and count the
 *               grandchildren. The short version comes back.
 *   3 Traits  - the same cross again, for round against wrinkled seeds, yellow
 *               against green, purple against white flowers.
 *   4 Scale   - the same cross with ten plants, then with a thousand, and both
 *               ratios written down. The learner drives this beat; nothing runs
 *               until they do.
 *
 * Canvas: pollen arcing between two flowers, a pod swelling and a row of seeds
 * sprouting are the model, and they only play on a beat that is still moving.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawClockIcon, drawCard, pill, popAt, font, mix, alpha, lighten, darken, rr } from '../shared/StoryKit.js';
import {
  CROSSABLE, T_HEIGHT, T_SEED_SHAPE, traitById, pheno, ratioText, nearThreeToOne,
  GardenRun, LAY, CARD, rowX, drawGarden, drawBed, drawPot, drawPea, drawTraitIcon,
  drawBrush, drawPollen, flowerPos,
} from './PeaGardenKit.js';

const S_LENS = 0, S_PARENTS = 1, S_CHILDREN = 2, S_TRAITS = 3, S_SCALE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PARENTS, dwellMs: null }],
  [{ idx: S_CHILDREN, dwellMs: null }],
  [{ idx: S_TRAITS, dwellMs: null }],
  [{ idx: S_SCALE, dwellMs: null }],
];

const PARENT_S = 1.05;          // the two pure lines, in their pots
const CHILD_S = 0.66;           // the rows of offspring
const POT_W = 48;
const VERDICT_S = 2.6;          // s: the verdict chips stay up, and busy, this long
const INSTRUCTION = {
  [S_PARENTS]: 'cross the two parents',
  [S_CHILDREN]: 'cross the children',
  [S_TRAITS]: 'the same, trait by trait',
  [S_SCALE]: 'ten, then a thousand',
};
const PHASE_CHIP = { brush: 'the brush', pollen: 'pollen moves', pod: 'pods swell', grow: 'seeds sprout' };

export class PeaGardenScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A pea garden with two pure lines, a tall one and a short one. Crossing them with a brush gives children who '
    + 'are all tall: the short version is not among them. Crossing two of those children with each other gives '
    + 'grandchildren, and about one in four is short, so three to one. The same near three to one comes back for '
    + 'round against wrinkled seeds and purple against white flowers, and for all seven traits. With ten plants per '
    + 'cross the ratio is whatever the draw gives, from five to five to nine to one. With a thousand plants it is '
    + 'always close to three to one.';

  static CONTROLS = [
    { type: 'select', id: 'trait', label: 'Cross:', options: CROSSABLE.map((t) => ({ value: String(t.id), label: t.name })) },
    { type: 'select', id: 'n', label: 'Plants per cross:', options: [
      { value: '10', label: '10' }, { value: '1000', label: '1000' },
    ] },
    { type: 'button', id: 'cross', label: 'Cross the parents' },
    { type: 'button', id: 'again', label: 'Cross the children' },
    { type: 'button', id: 'draw', label: 'Draw again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new GardenRun();
    this._trait = T_HEIGHT;
    this._n = 10;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        for (let i = 0; i < 7; i++) {
          g.beginPath();
          g.arc(x - 15 + (i % 4) * 10, y - 7 + Math.floor(i / 4) * 13, 4, 0, Math.PI * 2);
          g.fillStyle = i % 2 ? c.s1 : c.mold;
          g.fill();
        }
      }, text: 'seven traits, all drawn', sub: 'this slide crosses four of them' },
      { icon: (g, x, y) => {
        g.save();
        g.translate(x, y);
        g.rotate(-0.5);
        rr(g, 0, -2, 13, 4, 2);
        g.fillStyle = c.wood; g.fill();
        g.beginPath();
        g.moveTo(0, -2); g.lineTo(-8, -5); g.lineTo(-10, 0); g.lineTo(-8, 5); g.lineTo(0, 2);
        g.closePath();
        g.fillStyle = c.s2; g.fill();
        g.restore();
      }, text: 'crossed by hand, with a brush', sub: 'no bees doing it' },
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'a season in seconds', sub: 'counts scatter, ratios hold' },
    ];
  }

  enter(stage) {
    // The patch is only cleared when something the learner is counting changes:
    // a new trait, a new plants-per-cross, or a fresh mount on an early beat.
    let fresh = this._run.f1 == null;
    if (stage === S_TRAITS) { this._trait = T_SEED_SHAPE; fresh = true; }
    if (stage === S_SCALE) { this._trait = T_HEIGHT; this._n = 10; fresh = true; }
    if (stage === S_LENS || stage === S_PARENTS) fresh = true;
    if (fresh) {
      this._run.reset();
      this._log = [];
      this._seen = new Set();
      this._lastKind = null;
      this._fired = false;
    }
    this._queue = [];
    this._wait = 0.4;
    this._verdictAt = -1;
    this._numPop = 0;
    this._plan(stage);
  }

  /** What this beat runs by itself. The learner can re-run any of it. */
  _plan(stage) {
    if (stage === S_LENS) return;
    if (stage === S_PARENTS) this._queue = ['f1'];
    else this._queue = this._run.f1 ? ['f2'] : ['f1', 'f2'];
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    if (s === S_LENS) return true;
    if (id === 'trait') return s < S_TRAITS;
    if (id === 'n' || id === 'draw') return s < S_SCALE;
    if (id === 'again') return s < S_CHILDREN;
    return false;
  }
  isControlDisabled() { return this._run.busy; }
  getControlValue(id) {
    if (id === 'trait') return String(this._trait);
    if (id === 'n') return String(this._n);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'trait') {
      this._trait = Number(value);
      this._log = [];
      this._seen = new Set();
      this._fired = false;
      this._restart(['f1', 'f2'], true);
    } else if (id === 'n') {
      this._n = Number(value);
      this._restart(['f1', 'f2'], true);
    } else if (id === 'cross') {
      this._restart(['f1'], true);
    } else if (id === 'draw') {
      this._run.draw++;
      this._restart(this._run.f1 ? ['f2'] : ['f1', 'f2'], false);
    } else if (id === 'again') {
      this._restart(this._run.f1 ? ['f2'] : ['f1', 'f2'], false);
    }
    this.requestUiUpdate?.();
  }

  /**
   * Queue the next cross. `clear` throws the beds away first, which is what a
   * new trait or a new plants-per-cross means; a re-draw of the same cross
   * leaves the plants standing until the new seeds are ready to sprout.
   */
  _restart(kinds, clear) {
    if (clear) this._run.reset(); else this._run.stop();
    this._queue = kinds.slice();
    this._wait = 0.25;
    this._verdictAt = -1;
    this._numPop = 0;
  }

  // -- the model --------------------------------------------------------------

  update(d) {
    if (this._numPop > 0) this._numPop = Math.max(0, this._numPop - d * 1.7);
    if (this._run.busy) {
      const ended = this._run.step(d);
      if (ended === 'done') this._landed();
    } else if (this._queue.length) {
      this._wait -= d;
      if (this._wait <= 0) {
        this._run.start(this._queue.shift(), this._trait, this._n, false);
        this._wait = 0.5;
      }
    }
    if (this._verdictAt >= 0) this._verdictAt = Math.min(VERDICT_S, this._verdictAt + d);
  }

  busy() {
    return this._run.busy || this._queue.length > 0
      || (this._verdictAt >= 0 && this._verdictAt < VERDICT_S);
  }

  _landed() {
    const g = this._run.gen;
    this._lastKind = this._run.kind;
    this._log.push({
      name: this._run.kind === 'f1' ? 'children' : 'grandchildren',
      n: g.n, a: g.a, b: g.b,
    });
    this._seen.add(g.n);
    this._verdictAt = 0;
    this._numPop = 1;
    if (this.stage === S_SCALE && !this._fired
      && this._seen.has(10) && this._seen.has(1000) && nearThreeToOne(g)) {
      this._fired = true;
      this.celebrate(210, 468, 34);
    }
    this.requestUiUpdate?.();
  }

  _growFor(bed, i) {
    const r = this._run;
    if (!r[bed]) return 0;
    if (r.busy && r.kind === bed) return r.growOf(i);
    return 1;
  }

  // -- pointer ----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._run.busy || this._queue.length) return;
    if (p.x > CARD.x) return;
    if (p.y < 226) this._restart(['f1'], true);
    else this._restart(this._run.f1 ? ['f2'] : ['f1', 'f2'], false);
  }

  // -- draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawGarden(ctx, c);
    drawBed(ctx, c, LAY.gx0, LAY.gx1, LAY.bedY.p);
    drawBed(ctx, c, LAY.gx0, LAY.gx1, LAY.bedY.f1);
    drawBed(ctx, c, LAY.gx0, LAY.gx1, LAY.bedY.f2);
    this._drawRow(ctx, c, 'f1', t);
    this._drawRow(ctx, c, 'f2', t);
    this._drawParents(ctx, c, t);
    this._drawBrushRun(ctx, c);
    this._drawSign(ctx, c);
    this._drawBedLabels(ctx, c, t);
    this._drawChips(ctx, c, t);
    this._drawCard(ctx, c);
  }

  /** A plank nailed to the wall: where and when this patch is. */
  _drawSign(ctx, c) {
    const x = 478, y = 12, w = 186, h = 30;
    const plank = darken(c.wood, 0.3);
    rr(ctx, x, y + 4, w, h, 7);
    ctx.fillStyle = darken(plank, 0.4);
    ctx.fill();
    rr(ctx, x, y, w, h, 7);
    ctx.fillStyle = plank;
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = lighten(plank, 0.35);
    ctx.fillRect(x + 10, y + 3, w - 20, 3);
    ctx.restore();
    pill(ctx, c, 'the patch, 1856', x + w / 2, y + h / 2, { bg: c.wood, size: 14 });
  }

  /** Each bed says what it is, in the gutter to the left of the plants. */
  _drawBedLabels(ctx, c, t) {
    const tr = traitById(this._trait);
    const q = popAt(this.age, 0.5);
    if (!q) return;
    pill(ctx, c, 'both breed true', 16, LAY.bedY.p - 46, { bg: c.s5, size: 14, align: 'left', ...q });
    const rows = [
      ['p', 'parents', null],
      ['f1', 'children', this._run.f1],
      ['f2', 'grandchildren', this._run.f2],
    ];
    for (const [bed, word, g] of rows) {
      const shown = !!g;
      const y = LAY.bedY[bed] - 16;
      pill(ctx, c, word, 16, y, { bg: shown ? c.mold : c.labelMuted, size: 14, align: 'left', alpha: shown ? 1 : 0.7 });
      if (bed === 'f2' && g && g.n > LAY.drawn) {
        pill(ctx, c, `${LAY.drawn} of ${g.n}`, 16, LAY.bedY.f2 + 12, { bg: c.labelMuted, size: 13, align: 'left' });
      }
    }
    void tr; void t;
  }

  _plantBaseY() { return LAY.bedY.p - 2 - POT_W * 0.62 - 5; }
  _childBaseY(bed) { return LAY.bedY[bed] - 3; }

  _drawParents(ctx, c, t) {
    const by = this._plantBaseY();
    const run = this._run;
    for (let i = 0; i < 2; i++) {
      const x = LAY.pots[i];
      const grow = run.busy && run.kind === 'f1' && run.phaseKey === 'grow' ? run.growOf(0) : 1;
      const swell = run.busy && run.kind === 'f1' && i === 1 && run.phaseKey === 'pod' ? run.phaseT : 0;
      drawPot(ctx, c, x, LAY.bedY.p - 2, POT_W, { face: true, mood: 'happy', tint: i ? c.s2 : c.s8 });
      drawPea(ctx, c, x, by, pheno(this._trait, i), {
        grow, scale: PARENT_S, t, ph: i * 2.1, swell, showSeeds: true,
      });
      const q = popAt(this.age, 0.5);
      if (q) {
        pill(ctx, c, traitById(this._trait)[i ? 'vb' : 'va'], x, LAY.bedY.p + 38, {
          bg: c.s5, size: 14, ...q,
        });
      }
    }
  }

  _drawRow(ctx, c, bed, t) {
    const g = this._run[bed];
    if (!g) return;
    const by = this._childBaseY(bed);
    const run = this._run;
    for (let i = 0; i < LAY.drawn; i++) {
      const grow = this._growFor(bed, i);
      if (grow <= 0.002) continue;
      const swell = run.busy && run.kind === bed && run.phaseKey === 'pod' && i < 2 ? run.phaseT : 0;
      drawPea(ctx, c, rowX(i), by, pheno(this._trait, g.list[i]), {
        grow, scale: CHILD_S, t, ph: i * 1.7, swell, showSeeds: true,
      });
    }
  }

  /** The brush and the pollen: the only beat-by-beat motion in the patch. */
  _drawBrushRun(ctx, c) {
    const r = this._run;
    if (!r.busy) return;
    const f1 = r.kind === 'f1';
    const from = f1
      ? flowerPos(LAY.pots[0], this._plantBaseY(), pheno(this._trait, 0), 1, { scale: PARENT_S })
      : flowerPos(rowX(0), this._childBaseY('f1'), pheno(this._trait, 0), 1, { scale: CHILD_S });
    const to = f1
      ? flowerPos(LAY.pots[1], this._plantBaseY(), pheno(this._trait, 1), 1, { scale: PARENT_S })
      : flowerPos(rowX(1), this._childBaseY('f1'), pheno(this._trait, 0), 1, { scale: CHILD_S });
    if (r.phaseKey === 'brush') {
      const u = Math.min(1, r.phaseT * 1.3);
      drawBrush(ctx, c, from.x - 56 + u * 36, from.y + 44 - u * 32, -0.95 + u * 0.5);
    } else if (r.phaseKey === 'pollen') {
      for (let i = 0; i < r.pollenCount; i++) {
        const u = r.pollen(i);
        if (u != null) drawPollen(ctx, c, from, to, u);
      }
    }
  }

  _drawChips(ctx, c, t) {
    const q = this.stage === S_LENS ? null : popAt(this.age, 0.3);
    if (q) {
      pill(ctx, c, "Ajji's patch", 16, 28, { bg: c.labelMuted, size: 14, align: 'left', ...q });
      const word = INSTRUCTION[this.stage];
      if (word) {
        const ready = this.stage !== S_SCALE || (this._seen.has(10) && this._seen.has(1000));
        pill(ctx, c, word, 334, 28, {
          bg: ready ? c.labelMuted : c.accent,
          size: 15,
          scale: ready ? 1 : 1 + 0.05 * Math.sin(t * 5),
          ...q,
        });
      }
    }
    if (this._run.busy) {
      pill(ctx, c, PHASE_CHIP[this._run.phaseKey], 210, 500, { bg: c.warning, size: 15 });
    }
    // the last beat's finding: ten gives anything, a thousand gives three to one
    if (this.stage === S_SCALE && this._verdictAt >= 0 && this._seen.has(10) && this._seen.has(1000)) {
      const p = popAt(this._verdictAt, 0.1);
      if (p) {
        const a = pill(ctx, c, 'ten: any ratio', 144, 468, { bg: c.warning, size: 15, ...p });
        pill(ctx, c, 'a thousand: 3 to 1', a.x0 + a.w + 8, 468, { bg: c.good, size: 15, align: 'left', ...p });
      }
    }
  }

  // -- the count card ---------------------------------------------------------

  _drawCard(ctx, c) {
    const { x, y, w } = CARD;
    drawCard(ctx, c, x, y, w, CARD.h);
    const tr = traitById(this._trait);
    pill(ctx, c, tr.name, x + w / 2, y + 26, { bg: c.accent, size: 16 });
    pill(ctx, c, `${this._n} per cross`, x + w / 2, y + 52, { bg: c.labelMuted, size: 14 });

    const g = this._lastKind ? this._run[this._lastKind] : null;
    if (!g) {
      pill(ctx, c, 'no count yet', x + w / 2, y + 200, { bg: c.labelMuted, size: 15 });
      this._drawLedger(ctx, c, x, y, w);
      return;
    }
    const pop = this._numPop;
    const box = (i, ver, word, n) => {
      const bx = x + 9 + i * 120;
      const by = y + 66;
      const tint = ver ? c.s2 : c.s1;
      rr(ctx, bx, by + 4, 110, 104, 10);
      ctx.fillStyle = mix(c.bgDeep, tint, 0.34);
      ctx.fill();
      rr(ctx, bx, by, 110, 104, 10);
      ctx.fillStyle = mix(c.bgSurface, tint, 0.18);
      ctx.fill();
      drawTraitIcon(ctx, c, bx + 55, by + 34, 22, this._trait, ver);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, Math.round(30 * (1 + pop * 0.16)), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(n), bx + 55, by + 78);
      ctx.font = font(c, 700, 14);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(word, bx + 55, by + 96);
    };
    box(0, 0, tr.va, g.a);
    box(1, 1, tr.vb, g.b);

    // the ratio bar
    const bw = 228, bx = x + 10, by = y + 178;
    rr(ctx, bx, by + 3, bw, 30, 8);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
    ctx.fill();
    rr(ctx, bx, by, bw, 30, 8);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
    ctx.fill();
    const wa = Math.round(bw * (g.a / g.n));
    if (wa > 2) {
      ctx.save();
      rr(ctx, bx, by, bw, 30, 8);
      ctx.clip();
      ctx.fillStyle = c.s1;
      ctx.fillRect(bx, by, wa, 30);
      ctx.fillStyle = lighten(c.s1, 0.3);
      ctx.fillRect(bx, by, wa, 5);
      ctx.restore();
    }
    const near = nearThreeToOne(g);
    const q = this._verdictAt >= 0 ? popAt(this._verdictAt, 0) : null;
    if (q) pill(ctx, c, ratioText(this._trait, g), x + w / 2, by + 54, { bg: near ? c.good : c.s2, size: 18, ...q });
    const f1 = this._lastKind === 'f1';
    const say = f1 ? 'every child one version' : g.n < 100 ? 'ten plants: any ratio' : 'a thousand: three to one';
    if (q) pill(ctx, c, say, x + w / 2, by + 84, { bg: f1 ? c.labelMuted : g.n < 100 ? c.warning : c.good, size: 14, ...q });
    this._drawLedger(ctx, c, x, y, w);
  }

  /** Ajji's notebook: the counts written down, oldest first. */
  _drawLedger(ctx, c, x, y, w) {
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 272);
    ctx.lineTo(x + w - 16, y + 272);
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'your counts', x + 16, y + 290, { bg: c.labelMuted, size: 14, align: 'left' });
    const rows = this._log.slice(-3);
    if (!rows.length) {
      pill(ctx, c, 'nothing crossed yet', x + 16, y + 318, { bg: c.labelMuted, size: 14, align: 'left' });
      return;
    }
    rows.forEach((r, i) => {
      const head = `${r.n >= 100 ? '1k' : r.n} ${r.name}`;
      pill(ctx, c, `${head}  ${r.a}:${r.b}`, x + 16, y + 318 + i * 28, {
        bg: r.n >= 100 ? c.good : c.labelMuted, size: 14, align: 'left',
      });
    });
  }
}
