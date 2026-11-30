/**
 * NucleusTourScene - blk-l06-05-01-s02 (observe). The magnified edge of the
 * nucleus: a molecule is picked from the bench, pushed at a pore wheel, and
 * the record says whether it got through. Then the view goes inside and the
 * copyist tries the two kinds of chromatin.
 *
 * Beats (the slide's five blocks, splitSteps() counts 5):
 *   0 Lens   - the wall at a hundred thousand times; pores drawn as rings,
 *              molecules in order of size, tags drawn as flags.
 *   1 Small  - water, an ion and a small protein are pushed in turn: all pass.
 *   2 Large  - a large protein is stopped; the same one with a tag is
 *              escorted through, and the wheel opens for it.
 *   3 Out    - an mRNA is escorted out; a DNA strand is never let out.
 *   4 Inside - the thread on its spools, packed tight in one stretch and
 *              spread in another; the learner sends the copyist to each.
 *
 * Canvas: molecules crossing a pore, a carrier walking cargo through, spools
 * packing and spreading and a copyist flying to them are all motion. Labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, drawWall, pill, popAt, leader, alpha, mix, darken, ellipse,
} from '../shared/StoryKit.js';
import {
  LAY, MOLS, MOL_KEYS, BEAT_TESTS, PoreBench, Chromatin,
  drawRoom, drawWall as drawPoreWall, drawTray, drawRecord, drawChromatin,
  drawMrna, drawCopyist, drawNucleoplasm, mark,
} from './NucleusTourKit.js';

const S_LENS = 0, S_SMALL = 1, S_BIG = 2, S_OUT = 3, S_INSIDE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SMALL, dwellMs: null }],
  [{ idx: S_BIG, dwellMs: null }],
  [{ idx: S_OUT, dwellMs: null }],
  [{ idx: S_INSIDE, dwellMs: null }],
];

const CYTO = { x: 16, y: 296, w: 444, h: 216 };
/** How long the verdict pop at the pore and the discovery chip live. */
export const FOUND_S = 1.2;
const BEAT_CHIP = ['the edge of the nucleus', 'into the nucleus', 'a large protein', 'outward', 'inside the nucleus'];

/** The full-bleed room for the last beat: a warm wall behind, the nucleoplasm
 *  filling the frame, a nucleolus in the corner and a few free granules. */
function drawInsideRoom(ctx, c, t) {
  drawNucleoplasm(ctx, c, t, {
    x: 0, y: 0, w: W, h: H, r: 10, nx: 600, ny: 72, nr: 46,
    hints: [[40, 470, 190], [470, 500, 170]],
    granules: [[60, 96, 5], [636, 300, 5], [420, 60, 3.4], [110, 452, 4.4], [560, 470, 3.6]],
  });
}

export class NucleusTourScene extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'The edge of a cell nucleus, magnified. A water molecule, an ion and a small protein are pushed at a pore and ' +
    'all three pass through into the nucleus. A large protein is stopped at the same pore, but the same protein ' +
    'carrying a short tag is gripped by a carrier and escorted through, and the pore wheel opens for it. An mRNA ' +
    'is escorted out of the nucleus; a strand of DNA is never let out. Inside the nucleus the DNA is wound on ' +
    'spools: where the spools are spread out a copyist can land on a promoter and start writing, and where they ' +
    'are packed tight spool on spool no copyist can reach them.';

  static CONTROLS = [
    { type: 'select', id: 'mol', label: 'Molecule:', options: MOL_KEYS.map((k) => ({ value: k, label: MOLS[k].name })) },
    { type: 'button', id: 'push', label: 'Push it at the pore' },
    { type: 'select', id: 'region', label: 'The copyist tries:', options: [{ value: 'loose', label: 'the loose stretch' }, { value: 'tight', label: 'the tight stretch' }] },
    { type: 'button', id: 'send', label: 'Send the copyist' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new PoreBench();
    this._chrom = new Chromatin();
    this._sel = 'water';
    this._region = 'loose';
    this._fullAt = -1;
    this._foundAt = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2);
          g.strokeStyle = c.s7; g.lineWidth = 3; g.stroke();
          g.beginPath(); g.arc(x, y, 3.4, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
        },
        text: 'the wall at 100,000\u00d7', sub: 'the pore is a ring here, a wheel in life',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 6, y, 4, 0, Math.PI * 2); g.fillStyle = c.s4; g.fill();
          g.beginPath(); g.arc(x + 6, y, 8, 0, Math.PI * 2); g.fillStyle = c.s4; g.fill();
        },
        text: 'molecules in size order', sub: 'not to one scale; not to the wheel',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x - 8, y + 8); g.lineTo(x - 8, y - 8);
          g.strokeStyle = c.labelMuted; g.lineWidth = 3; g.stroke();
          for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x - 3 + i * 7, y - 8, 4, 0, Math.PI * 2); g.fillStyle = [c.s2, c.s3, c.s4][i]; g.fill(); }
        },
        text: 'tags drawn as flags', sub: 'a bead sequence on the protein',
      },
    ];
  }

  enter(stage) {
    this._fullAt = -1;
    this._foundAt = -1;
    if (stage === S_INSIDE) {
      this._bench.reset([]);
      this._chrom.reset();
    } else {
      this._bench.reset(BEAT_TESTS[stage] ?? []);
      this._chrom.reset();
    }
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'mol' || id === 'push') return this.stage === S_INSIDE;
    return this.stage !== S_INSIDE;
  }

  isControlDisabled() { return this._bench.moving || (this.stage === S_INSIDE && this._chrom.busy); }

  getControlValue(id) {
    if (id === 'mol') return this._sel;
    if (id === 'region') return this._region;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'mol') this._sel = value;
    else if (id === 'push') this._bench.push(this._sel);
    else if (id === 'region') this._region = value;
    else if (id === 'send') this._chrom.open(this._region);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_INSIDE) {
      if (this._chrom.busy) return;
      if (p.x < 400) { this._region = 'loose'; this._chrom.open('loose'); }
      else { this._region = 'tight'; this._chrom.open('tight'); }
      return;
    }
    if (this.stage === S_LENS || this._bench.moving) return;
    const hit = this._bench.hit(p);
    if (hit === 'PORE') this._bench.push(this._sel);
    else if (hit) { this._sel = hit; this._bench.push(hit); }
  }

  update(d) {
    if (this.stage === S_INSIDE) {
      this._chrom.step(d);
      if (this._chrom.read.loose === 'landed' && this._foundAt < 0 && this._chrom.busy === false) {
        this._foundAt = 0;
        this.celebrate(300, 150, 28);
      }
      if (this._foundAt >= 0 && this._foundAt < FOUND_S) this._foundAt += d;
      return;
    }
    const ended = this._bench.step(d);
    if (ended === 'done') {
      if (this._bench.rows.length === MOL_KEYS.length && this._fullAt < 0) this._fullAt = 0;
      this.requestUiUpdate?.();
    }
    if (this._fullAt >= 0) this._fullAt += d;
  }

  busy() {
    if (this.stage === S_INSIDE) {
      return this._chrom.busy || (this._foundAt >= 0 && this._foundAt < FOUND_S);
    }
    return this._bench.moving || this._bench.markVisible;
  }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    if (this.stage === S_INSIDE) { this._drawInside(ctx, c, t); return; }
    drawWall(ctx, c);
    pill(ctx, c, BEAT_CHIP[this.stage], 22, 26, { bg: c.s5, size: 15, align: 'left' });
    // the two rooms
    drawRoom(ctx, c, { t });
    this._drawCyto(ctx, c, t);
    drawPoreWall(ctx, c, { t, open: this._bench.dilate });
    this._bench.draw(ctx, c, t);
    if (this._bench.markVisible) {
      const b = this._bench;
      mark(ctx, c, b.markX, b.markY, false, 14);
      const q = popAt(b.markAt, 0.1);
      if (q) pill(ctx, c, b.markKind === 'never' ? 'never' : 'blocked', b.markX, b.markY - 26, { bg: c.bad, size: 14, ...q });
    }
    drawTray(ctx, c, t, { sel: this._sel, away: (k) => this._bench.away(k) });
    drawRecord(ctx, c, this._bench.rows, {
      hint: this._bench.rows.length ? null : 'push one',
      pulse: this.stage === S_LENS ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
    this._drawLabels(ctx, c, t);
    if (this.stage === S_LENS) return;
    if (this._fullAt >= 0) {
      const p = popAt(this._fullAt, 0.2);
      if (p) pill(ctx, c, 'all seven tried', LAY.card.x + LAY.card.w / 2, LAY.card.y + LAY.card.h + 30, { bg: c.good, size: 15, ...p });
    }
  }

  /** The cytoplasm below the wall, with its own panel and a few granules. */
  _drawCyto(ctx, c, t) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(CYTO.x, LAY.memO + 12);
    ctx.lineTo(CYTO.x + CYTO.w, LAY.memO + 12);
    ctx.lineTo(CYTO.x + CYTO.w, CYTO.y + CYTO.h - 14);
    ctx.quadraticCurveTo(CYTO.x + CYTO.w, CYTO.y + CYTO.h, CYTO.x + CYTO.w - 14, CYTO.y + CYTO.h);
    ctx.lineTo(CYTO.x + 14, CYTO.y + CYTO.h);
    ctx.quadraticCurveTo(CYTO.x, CYTO.y + CYTO.h, CYTO.x, CYTO.y + CYTO.h - 14);
    ctx.closePath();
    ctx.fillStyle = mix(c.bgSurface, c.s6, 0.1);
    ctx.fill();
    ctx.clip();
    const seed = [[70, 356, 5], [150, 400, 3.4], [232, 380, 4], [400, 372, 3.6], [420, 430, 4.4], [96, 440, 3.2]];
    for (const [gx, gy, gr] of seed) {
      ellipse(ctx, gx, gy, gr, gr * 0.86);
      ctx.fillStyle = alpha(c.s6, 0.5);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Part tags: the two rooms, the one pore that matters, and the one hint. */
  _drawLabels(ctx, c, t) {
    pill(ctx, c, 'in the nucleus', 30, 66, { bg: mix(c.s5, c.bgSurface, 0.2), size: 14, align: 'left' });
    pill(ctx, c, 'cytoplasm', 24, 320, { bg: mix(c.s6, c.bgSurface, 0.2), size: 14, align: 'left' });
    const pore = pill(ctx, c, 'pore', 410, 320, { bg: c.s7, size: 14 });
    leader(ctx, pore.x0 + 4, 306, LAY.poreX + 30, 296, alpha(c.s7, 0.9), 0.9);
    const p = popAt(this.age, 0.5);
    if (p && this.stage === S_SMALL) {
      pill(ctx, c, 'tap, then push', 190, 320, { bg: c.accent, size: 14, ...p, scale: (p.scale ?? 1) * (1 + 0.05 * Math.sin(t * 5)) });
    }
  }

  /** The last beat: the full-bleed room, both stretches, and the copyist. */
  _drawInside(ctx, c, t) {
    const ch = this._chrom;
    drawInsideRoom(ctx, c, t);
    drawChromatin(ctx, c, t, ch.u, { promoter: 'loose' });
    const at = ch.copyistAt();
    drawCopyist(ctx, c, at.x, at.y, 18, t, {
      spin: at.working ? t * 3.4 : t * 0.5,
      working: at.working ? 1 : 0,
      mood: at.mood ?? 'happy',
    });
    if (at.working && ch.wrote > 0) {
      drawMrna(ctx, c, at.x + 30, at.y - 34, t, { plain: true, alpha: Math.min(1, ch.wrote * 3) });
    }
    // the two stretches, each named and each with what came of it
    const lb = pill(ctx, c, 'loose', 24, 62, { bg: c.s3, size: 15, align: 'left' });
    if (ch.read.loose) {
      const p = popAt(this._foundAt, 0);
      if (p) pill(ctx, c, 'a copyist lands', 24 + lb.w + 10, 62, { bg: c.good, size: 14, align: 'left', ...p });
    }
    leader(ctx, 40, 80, 118, 146, alpha(c.s3, 0.8), 0.8);
    pill(ctx, c, 'packed tight', 416, 218, { bg: c.labelMuted, size: 15, align: 'left' });
    if (ch.read.tight) {
      const p = popAt(this.age, 0.3);
      if (p) pill(ctx, c, 'no copyist reaches', 520, 420, { bg: c.bad, size: 14, ...p });
    }
    leader(ctx, 446, 232, 470, 276, alpha(c.labelMuted, 0.8), 0.8);
    const cb = pill(ctx, c, 'chromatin', 24, 30, { bg: c.s3, size: 15, align: 'left' });
    pill(ctx, c, 'the thread on its spools', 24 + cb.w + 10, 30, { bg: c.s5, size: 14, align: 'left' });
    if (!ch.read.loose && !ch.read.tight) {
      pill(ctx, c, 'tap a stretch', W / 2, 486, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (!ch.read.tight) {
      pill(ctx, c, 'now the tight one', W / 2, 486, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (!ch.read.loose) {
      pill(ctx, c, 'now the loose one', W / 2, 486, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }
}
