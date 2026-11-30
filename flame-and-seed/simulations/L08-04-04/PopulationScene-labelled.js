/**
 * PopulationScene-labelled - blk-l08-04-04-s03 (explain). Replays what the
 * observe scene measured, one claim at a time: a harmful recessive hides in
 * carriers while a harmful dominant is exposed in everyone who has it; with no
 * malaria the allele falls to nothing, with malaria it is held at 12 per cent;
 * and the map of the allele is a map of where malaria has been for thousands of
 * years. A generation dial runs both sides, so the contrast is a number the
 * learner moves, not a picture they are shown.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Hides    - recessive against dominant: the carrier is well in one card and
 *               ill in the other, and only one of them has a number to fall.
 *   1 Balance  - no malaria against malaria: the same allele, the same starting
 *               frequency, and only one of them stops falling.
 *   2 Map      - the malaria belt across Africa, the Mediterranean and India,
 *               with the carrier rate the model gives each place.
 *   3 Nails    - the same map, dimmed, under the three labels that hold it up.
 *
 * Canvas: two boards of children side by side, allele bars that slide to the
 * frequency the dial asks for, and a map. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawCard, pill, popAt, font, mix, alpha } from '../shared/StoryKit.js';
import {
  makeCohort, stepP, childDeaths, genotypes, pct, P0,
  drawBoard, drawAlleleBar, drawBigNumber, drawPerson, drawMap, drawMapLegend,
} from './PopulationKit.js';

const S_HIDES = 0, S_BALANCE = 1, S_MAP = 2, S_NAILS = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_HIDES, dwellMs: null }],
  [{ idx: S_BALANCE, dwellMs: null }],
  [{ idx: S_MAP, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The generation dial's three rungs. */
const RUNGS = [10, 100, 1000];

const CARD = { y: 58, h: 316, w: 322, ax: 14, bx: 344 };
const DIAL = { x: 14, y: 384, w: 652, h: 122 };
const MAPW = 414;
const NAILS = [
  { text: '1 copy: nothing shows', col: 's3' },
  { text: '1 copy: it protects', col: 's1' },
  { text: 'common where malaria is', col: 's5' },
];

/** After `gens` generations, starting at P0, in this world. */
function after(gens, region, dominant) {
  let p = P0;
  for (let i = 0; i < gens; i++) p = stepP(p, region, dominant);
  return p;
}

export class PopulationSceneLabelled extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two populations side by side, with a dial for how many generations to run. A harmful recessive allele is ' +
    'hidden in carriers, who show nothing, so after a thousand generations one copy is still around; made ' +
    'dominant, every carrier is ill, so the allele is gone in a handful of generations. Without malaria the ' +
    'sickle allele keeps falling, generation on generation; with malaria it stops at about 12 per cent, where ' +
    'the malaria deaths and the sickle deaths balance. A map shows that belt across Africa, the Mediterranean ' +
    'and India, which is where the allele is common.';

  static CONTROLS = [
    {
      type: 'select', id: 'gen', label: 'Generations:', value: '100',
      options: RUNGS.map((g) => ({ value: String(g), label: g === 1000 ? '1 000' : String(g) })),
    },
  ];

  constructor(container, config) {
    super(container, config);
    this._gens = 100;
    this._dialled = false;
    this._shown = [P0, P0];
    this._cohorts = [makeCohort(P0, 'none', false, 20, 3), makeCohort(P0, 'none', false, 20, 4)];
  }

  get _pair() {
    return this.stage === S_HIDES
      ? [
        { tag: 'recessive', sub: 'hides in carriers', col: 's1', p: after(this._gens, 'none', false), dominant: false, region: 'none' },
        { tag: 'dominant', sub: 'exposed at once', col: 's6', p: after(this._gens, 'none', true), dominant: true, region: 'none' },
      ]
      : [
        { tag: 'no malaria', sub: 'nowhere to hide', col: 's1', p: after(this._gens, 'none', false), dominant: false, region: 'none' },
        { tag: 'malaria here', sub: 'the deaths balance', col: 's5', p: after(this._gens, 'malaria', false), dominant: false, region: 'malaria' },
      ];
  }

  // -- Beats and controls ----------------------------------------------------------------

  enter(stage) {
    this._dialled = false;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage >= S_MAP; }
  getControlValue(id) { return id === 'gen' ? String(this._gens) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'gen') {
      this._gens = Number(value);
      this._dialled = true;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage >= S_MAP) return;
    if (p.y < DIAL.y + 26 || p.y > DIAL.y + 74) return;
    for (let i = 0; i < RUNGS.length; i++) {
      const cx = DIAL.x + 78 + i * 108;
      // through onControlChange, not straight at the field, so the player's select
      // follows the chip in this direction too and not only the other way
      if (Math.abs(p.x - cx) < 50) {
        this.onControlChange('gen', String(RUNGS[i]));
        return;
      }
    }
  }

  // -- Frame ----------------------------------------------------------------------------

  update(d) {
    const pair = this._pair;
    let moving = false;
    for (let i = 0; i < 2; i++) {
      const gap = pair[i].p - this._shown[i];
      if (Math.abs(gap) > 0.0008) {
        this._shown[i] += gap * Math.min(1, d * 5.5);
        moving = true;
      } else this._shown[i] = pair[i].p;
    }
    this._moving = moving;
    if (!moving) this._syncCohorts();
  }

  _syncCohorts() {
    const pair = this._pair;
    for (let i = 0; i < 2; i++) {
      const want = Math.round(this._shown[i] * 1000);
      if (this._cohortKey?.[i] === want) continue;
      this._cohortKey = this._cohortKey || [0, 0];
      this._cohortKey[i] = want;
      this._cohorts[i] = makeCohort(this._shown[i], pair[i].region, pair[i].dominant, 20, 3 + i);
    }
  }

  busy() { return !!this._moving; }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage >= S_MAP) return this._drawMapBeats(ctx, c, t);
    const pair = this._pair;
    pill(ctx, c, pair[0].sub, 16, 28, { bg: c.s1, size: 14, align: 'left' });
    pill(ctx, c, `one allele, ${this._gens} generations`, W / 2, 28, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, pair[1].sub, W - 16, 28, { bg: c[pair[1].col], size: 14, align: 'right' });
    this._drawCard(ctx, c, t, CARD.ax, pair[0], 0);
    this._drawCard(ctx, c, t, CARD.bx, pair[1], 1);
    this._drawDial(ctx, c, t);
  }

  _drawCard(ctx, c, t, x, side, i) {
    drawCard(ctx, c, x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, side.tag, x + 16, CARD.y + 22, { bg: c[side.col], size: 15, align: 'left' });
    // the number is the answer, so it shows where the dial is going and holds
    // still there; only the bar slides
    const p = side.p;
    const shown = this._shown[i];
    const dp = p < 0.01 ? 2 : 1;
    const txt = p < 0.0005 ? '0%' : pct(p, dp);
    drawBigNumber(ctx, c, x + CARD.w - 16, CARD.y + 22, txt, {
      bg: p < 0.005 ? c.s3 : c.accent, px: 24,
    });
    if (this.stage === S_HIDES) {
      // the three genotypes, and which of them selection can see
      const kids = [0, 1, 2].map((k) => ({ k, ill: side.dominant ? k >= 1 : k === 2 }));
      kids.forEach((kid, j) => {
        const cx = x + 61 + j * 100;
        drawPerson(ctx, c, cx, CARD.y + 128, 2, { k: kid.k, ill: kid.ill, dead: false, t, ph: j + i * 3 });
        pill(ctx, c, kid.ill ? 'ill' : 'well', cx, CARD.y + 182, { bg: kid.ill ? c.s6 : c.s3, size: 14 });
      });
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText('one copy', x + 161, CARD.y + 208);
      ctx.fillText('two copies', x + 261, CARD.y + 208);
      this._rule(ctx, c, x, CARD.y + 220);
    } else {
      // no malaria against malaria: the same run, seen as a cohort of children
      drawBoard(ctx, c, x + 16, CARD.y + 44, CARD.w - 32, 136, {
        cols: 5, rows: 4, cohort: this._cohorts[i], u: 0.35, t,
      });
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText(`20 children, ${Math.round(20 * genotypes(p).ns)} carriers`, x + CARD.w / 2, CARD.y + 200);
      this._rule(ctx, c, x, CARD.y + 220);
    }
    // the allele bar, and what came of it
    const tag = `after ${this._gens === 1000 ? '1 000' : this._gens} generations`;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText(tag, x + 16, CARD.y + 248);
    ctx.textAlign = 'right';
    ctx.fillText('from 30%', x + CARD.w - 16, CARD.y + 248);
    drawAlleleBar(ctx, c, x + 16, CARD.y + 260, CARD.w - 32, 16, shown / P0, c.s6);
    if (this.stage === S_HIDES) {
      pill(ctx, c, side.dominant ? 'carriers: 900 of 1000 die' : 'carriers: none die', x + CARD.w / 2, CARD.y + 302, {
        bg: side.dominant ? c.s6 : c.s3, size: 14,
      });
    } else {
      const d = childDeaths(p, side.region, side.dominant);
      let cx = x + 16;
      for (const [v, col, name] of [[Math.round(d.malaria), c.s6, 'malaria'], [Math.round(d.sickle), c.s4, 'sickle']]) {
        cx += pill(ctx, c, `${name} ${v}`, cx, CARD.y + 302, { bg: col, size: 14, align: 'left' }).w + 8;
      }
    }
  }

  _rule(ctx, c, x, y) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + 16, y);
    ctx.lineTo(x + CARD.w - 16, y);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();
    ctx.restore();
  }

  _drawDial(ctx, c, t) {
    drawCard(ctx, c, DIAL.x, DIAL.y, DIAL.w, DIAL.h);
    pill(ctx, c, 'how many generations', DIAL.x + 16, DIAL.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText('both sides start at 30 per cent', DIAL.x + DIAL.w - 16, DIAL.y + 20);
    RUNGS.forEach((g, i) => {
      const cx = DIAL.x + 78 + i * 108;
      const on = this._gens === g;
      const q = on ? popAt(this.age, 0) : null;
      pill(ctx, c, g === 1000 ? '1 000' : String(g), cx, DIAL.y + 58, on
        ? { bg: c.accent, size: 17, ...(q || {}) }
        : { bg: mix(c.bgSurface, c.label, 0.18), ink: c.label, size: 17 });
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.fillText('generations', DIAL.x + 366, DIAL.y + 58);
    const pair = this._pair;
    if (!this._dialled) {
      pill(ctx, c, 'tap a number of generations', DIAL.x + DIAL.w / 2, DIAL.y + 98, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    } else {
      const g = pair[0].p;
      const msg = this.stage === S_HIDES
        ? (g < 0.005 ? 'recessive: gone in a thousand too' : `recessive: still ${pct(g, 1)} here`)
        : (g < 0.005 ? 'no malaria: gone' : `no malaria: down to ${pct(g, 1)}`);
      pill(ctx, c, msg, DIAL.x + DIAL.w / 2, DIAL.y + 98, { bg: c.s1, size: 15 });
    }
  }

  // -- Beats 2 and 3: the map -------------------------------------------------------------

  _drawMapBeats(ctx, c, t) {
    const nails = this.stage === S_NAILS;
    pill(ctx, c, 'where malaria has been', 16, 28, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, nails ? 'the sickle allele is common here' : 'the range malaria held', W - 16, 28, {
      bg: nails ? c.good : c.labelMuted, size: 14, align: 'right',
    });
    const { h } = drawMap(ctx, c, 14, 58, MAPW, { beltA: nails ? 0.2 : 0.32 });
    drawMapLegend(ctx, c, 14 + MAPW + 14, 58, W - 14 - (14 + MAPW + 14), h, { title: 'where it is common' });
    // the three nails, one at a time
    const y = 58 + h + 18;
    let x = 16;
    NAILS.forEach((n, i) => {
      const age = nails ? i * 0.3 : -1;
      if (!nails) {
        pill(ctx, c, 'a harmful allele, common because one copy helps', x, y, { bg: c.s1, size: 15, align: 'left' });
        return;
      }
      const q = popAt(this.age, age);
      x += pill(ctx, c, n.text, x, y, { bg: c[n.col], size: 14, align: 'left', ...(q || { scale: 0.6 }) }).w + 10;
    });
  }
}
