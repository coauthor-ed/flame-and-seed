/**
 * FatBuilderScene-no-water-loss - blk-l04-03-02-s05 (what-if). Kabir's
 * no-water-loss fat: the groups stick, but nothing is squeezed out, so no ester
 * forms. The join is loose, the "fat" falls apart when the bench is jiggled, and
 * there is no water to add back to take it cleanly apart again.
 *
 * Beats (the three STEPs, splitSteps() counts 3):
 *   0 setup - a heap of pieces on the bench that will not hold, Kabir's tiffin
 *              beside it, and the question he cannot answer. The dial is hidden
 *              until the learner has committed.
 *   1 run   - the dial. OFF is the real world: three ester links, three waters
 *              out, and the water takes it apart again. ON is Kabir's world, and
 *              every result is marked against what really happens.
 *   2 nails - the result stays up; two short takeaway chips name what moved.
 *
 * Canvas: a loose join that wobbles, tails sliding off and landing, and water
 * dropping onto three links are all continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, rr, mix, darken, leader, drawShelf } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawMark } from '../L02-03-02/PolarityKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';
import {
  GLY_STEP, fatGraph, placeGraph, drawGraph, drawWater, drawBench,
} from './FatKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const SHELF_Y = 466;
const FAT = { x: 250, y: 196 };
const TAIL = 210;
const JIGGLE_S = 1.8;
const WATER_S = 1.7;
const SEED = { x: 108, y: 392 };
const WATCH = { x: 606, y: 90, s: 0.3 };

export class FatBuilderSceneNoWaterLoss extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    "Kabir's no-water-loss fat. Build the fat with the rule off and it is the real thing: three ester links form and " +
    'three water molecules leave, and adding those three waters back takes it apart cleanly. Switch the rule on and ' +
    'the groups still stick, but no water is squeezed out, so no ester forms: the join is loose, the fat falls apart ' +
    'when the bench is jiggled, and there is no water to add back to undo it. The seed can neither store such a fat ' +
    'nor digest it. Every result is marked against what really happens.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'No water lost: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'No water lost: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'jig', label: 'Jiggle the bench' },
    { type: 'button', id: 'in', label: 'Add the water back' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._acid = { id: 'palmitic', n: 16, kinked: false, name: 'palmitic acid', tag: '16 C' };
    this._jigAge = -1;    // seconds since the bench was jiggled, or -1
    this._fall = 0;       // 0..1 the loose tails sliding off their joins
    this._water = 0;      // 0..1 the water coming back in
    this._split = 0;      // 0..1 the real fat coming apart again
    this._pooled = false; // the added water sitting on a join that is not there
  }

  enter(stage) {
    if (stage !== S_SETUP) return;
    this.mode = 'off';
    this._dialled = false;
    this._jigAge = -1;
    this._fall = 0;
    this._water = 0;
    this._split = 0;
    this._pooled = false;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._jigAge >= 0 || this._water > 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._jigAge = -1;
      this._fall = 0;
      this._water = 0;
      this._split = 0;
      this._pooled = false;
    } else if (id === 'jig') {
      this._dialled = true;      // using the bench counts as committing to a world
      this._jigAge = 0;
    } else if (id === 'in') {
      this._dialled = true;
      this._water = 0.0001;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._jigAge >= 0) {
      this._jigAge += d;
      const u = Math.min(1, this._jigAge / JIGGLE_S);
      if (this.mode === 'on') this._fall = u;
      if (u >= 1) this._jigAge = -1;
    }
    if (this._water > 0) {
      this._water = Math.min(1, this._water + d / WATER_S);
      if (this._water >= 1) {
        this._water = 0;
        if (this.mode === 'on') this._pooled = true;
        else { this._split = 1; this.celebrate(420, 220, 24); }
      }
    }
  }

  busy() { return this._jigAge >= 0 || this._water > 0; }

  draw(ctx, c, t) {
    drawBench(ctx, c, SHELF_Y);
    if (this.stage === S_SETUP) return this._drawSetup(ctx, c, t);
    drawKabir(ctx, c, WATCH.x, WATCH.y, WATCH.s, this.mode === 'on' ? 'proud' : 'think', t);
    drawShelf(ctx, c, WATCH.x - 58, WATCH.x + 58, WATCH.y);
    this._drawSeed(ctx, c, t);
    this._drawBench2(ctx, c, t);
    this._chips(ctx, c, t);
  }

  // -- beat 0: the question, asked before anything can be switched -----------------
  _drawSetup(ctx, c, t) {
    const g = placeGraph(
      fatGraph(200, 250, { acid: this._acid, links: 3, tailLen: TAIL, loose: true }),
      0, 0, 0.72, 200, 250,
    );
    const wob = 0.9 * Math.sin(t * 2.4);
    for (const a of g.atoms) a.x += Math.sin(t * 9 + a.y * 0.1) * wob;
    drawGraph(ctx, c, g);
    pill(ctx, c, 'a loose pile', 200, 148, { bg: c.warning, size: 15 });
    leader(ctx, 200, 162, 214, 186, c.warning, 0.6);
    this._tiffin(ctx, c, 520, 300);
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'predict: build a fat?', W / 2, 40, { bg: c.warning, size: 18, ...q });
    const a = popAt(this.age, 1.2);
    if (a) pill(ctx, c, 'and take it apart?', W / 2, 92, { bg: c.warning, size: 18, ...a });
    const b = popAt(this.age, 2.1);
    if (b) {
      pill(ctx, c, 'glycerol, three acids', 220, 434, { bg: c.labelMuted, size: 15, ...b });
      pill(ctx, c, "Kabir's tiffin", 520, 386, { bg: c.labelMuted, size: 15, ...b });
    }
  }

  /** Kabir's steel tiffin, with his lunch in it: a lump that will not hold. */
  _tiffin(ctx, c, x, y) {
    const w = 140, h = 60;
    ctx.save();
    rr(ctx, x - w / 2, y + 6, w, h, 9);
    ctx.fillStyle = darken(c.bgSurface, 0.35);
    ctx.fill();
    rr(ctx, x - w / 2, y, w, h, 9);
    ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x - w / 2 - 5, y - 12, w + 10, 17, 8);
    ctx.fillStyle = darken(c.wood, 0.45);
    ctx.fill();
    rr(ctx, x - w / 2 - 5, y - 14, w + 10, 17, 8);
    ctx.fillStyle = darken(c.wood, 0.2);
    ctx.fill();
    const lump = mix(c.broth, c.bgSurface, 0.3);
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 36, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(lump, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y, 34, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = lump;
    ctx.fill();
    ctx.restore();
  }

  // -- beats 1 and 2: the bench, and what the dial does to it ------------------------
  _drawBench2(ctx, c, t) {
    const model = this.mode === 'on';
    const shaking = this._jigAge >= 0;
    const wob = shaking ? 2.6 * Math.sin(this._jigAge * 26) : (model ? 0.9 * Math.sin(t * 2.4) : 0.7 * Math.sin(t * 22));
    const g = this._pile(wob);
    drawGraph(ctx, c, g);
    if (model) {
      if (this._fall < 0.5) {
        pill(ctx, c, 'no ester: a loose join', 470, 150, { bg: c.bad, size: 15 });
        leader(ctx, 420, 150, 372, 150, c.bad, 0.6);
      }
    } else if (this._split < 0.5) {
      for (let k = 0; k < 3; k++) drawWater(ctx, c, 400 + k * 64, 80, 0.85, { face: true });
    }
    if (this._water > 0) this._drawWaterBack(ctx, c);
    if (this._pooled) {
      for (let k = 0; k < 3; k++) {
        drawWater(ctx, c, FAT.x - 66, FAT.y + (k - 1) * GLY_STEP, 0.85, { face: true });
      }
      pill(ctx, c, 'no ester: nowhere to go', 196, 64, { bg: c.bad, size: 15 });
      leader(ctx, 196, 78, 186, 106, c.bad, 0.6);
    }
  }

  /**
   * The fat, or Kabir's version of it. Both open up by sliding the tails off
   * their joins, but Kabir's three land fanned out on the bench with nothing
   * holding them, while the real three come apart with their O-Hs back.
   */
  _pile(wob) {
    const model = this.mode === 'on';
    const g = fatGraph(FAT.x, FAT.y, model
      ? { acid: this._acid, links: 3, tailLen: TAIL, loose: true, split: this._fall, splitDX: [0, 34, 68], splitDY: [212, 144, 76] }
      : { acid: this._acid, links: 3, tailLen: TAIL, split: this._split, splitX: 60, splitY: 100 });
    if (wob) {
      for (const a of g.atoms) a.x += Math.sin(a.y * 0.1 + a.x * 0.03) * wob * 0.35;
    }
    return g;
  }

  /** The three waters coming back. In the real world they undo the links. */
  _drawWaterBack(ctx, c) {
    for (let k = 0; k < 3; k++) {
      const from = this.mode === 'on' ? { x: 150 + k * 76, y: 66 } : { x: 400 + k * 64, y: 80 };
      const to = { x: FAT.x - 66, y: FAT.y + (k - 1) * GLY_STEP };
      const v = Math.max(0, Math.min(1, (this._water - k * 0.2) / 0.6));
      drawWater(ctx, c, from.x + (to.x - from.x) * v,
        from.y + (to.y - from.y) * v - Math.sin(v * Math.PI) * 28, 0.85, { face: true });
    }
  }

  /** The moong seed, which can neither store nor digest such a fat. */
  _drawSeed(ctx, c, t) {
    const sad = this.mode === 'on';
    drawSeed(ctx, c, SEED.x, SEED.y, 1.5, t, { squash: sad ? 0.22 : 0 });
    drawMark(ctx, c, SEED.x, SEED.y - 34, 12, !sad);
    pill(ctx, c, sad ? 'no fat stored' : 'fat stored', SEED.x, SEED.y + 44,
      { bg: sad ? c.bad : c.good, size: 14 });
  }

  // -- chips -------------------------------------------------------------------------
  _chips(ctx, c, t) {
    if (this.stage === S_SETUP) return;
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then jiggle it', W / 2, 26,
        { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const age = this._jigAge < 0 ? 1 : this._jigAge;
    const res = this.mode === 'on'
      ? [{ at: 0.2, text: 'real: 3 ester links', bg: c.good },
        { at: 0.7, text: 'this: a loose join', bg: c.bad },
        { at: 1.2, text: 'no bond, no holding', bg: c.bad }]
      : [{ at: 0.2, text: '3 ester links', bg: c.good },
        { at: 0.7, text: '3 waters out', bg: c.water },
        { at: 1.2, text: 'real: it holds', bg: c.good }];
    if (this._jigAge < 0) res.length = 2;
    let px = 16;
    for (const r of res) {
      const q = popAt(age, r.at);
      if (!q) continue;
      px += pill(ctx, c, r.text, px, 26, { bg: r.bg, size: 14, align: 'left', ...q }).w + 8;
    }
    if (this._water > 0) return;
    if (this.stage === S_NAILS) {
      const nails = this.mode === 'on'
        ? [{ at: 0.2, text: 'a real bond costs one water', bg: c.accent },
          { at: 0.9, text: 'no water in, no bond to undo', bg: c.accent }]
        : [{ at: 0.2, text: 'a real bond costs one water', bg: c.good },
          { at: 0.9, text: 'adding water undoes it', bg: c.water }];
      nails.forEach((n, i) => {
        const q = popAt(this.age, n.at);
        if (q) pill(ctx, c, n.text, 340, 396 + i * 42, { bg: n.bg, size: 15, ...q });
      });
      return;
    }
    if (this._split >= 1) {
      pill(ctx, c, 'real: it comes apart cleanly', 340, 438, { bg: c.water, size: 15 });
      return;
    }
    if (this._pooled) {
      pill(ctx, c, 'no water was ever squeezed out', 340, 438, { bg: c.bad, size: 15 });
    }
  }
}
