/**
 * CrowdedTailScene-labelled - blk-l04-06-01-s04 (explain). Walks the crowded
 * tail one claim at a time, and names every part: the phosphate, the repulsion,
 * the three on the stick, the end group dropping into the water, the same fall
 * without water, the stored fall, and the guardrail from III.4.
 *
 * Beats (splitSteps() counts 6):
 *   0 Phosphate - a phosphorus with four oxygens, each carrying its own minus.
 *   1 Join      - two repel, then three: more push, more stored.
 *   2 Let go    - the end group flies off, the chain drops 3 to 2, energy out.
 *   3 Fall      - a chain of three is a stored fall: high joined, low apart.
 *   4 Sentence  - the four parts of the claim, as chips.
 *   5 Guardrail - breaking any bond costs energy; the pieces settle lower.
 *
 * Canvas: the group is pushed on, the end one arcs off and the water closes
 * round it. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, pill, popAt, rr, alpha, mix, darken, drawCard, drawWall, drawShelf, leader,
  drawPhosphate, drawStand, drawBeaker, repulsion, gripLinks, drawPanel, mark, fallArrow,
  TailRig, TAIL, LAY, kjY, stored, released, afterFall, chainChips, fmtKJ, O_R, O_D,
} from './CrowdedTailKit.js';

const S_PHOS = 0, S_JOIN = 1, S_LETGO = 2, S_FALL = 3, S_SENTENCE = 4, S_GUARD = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_PHOS, dwellMs: null }],
  [{ idx: S_JOIN, dwellMs: null }],
  [{ idx: S_LETGO, dwellMs: null }],
  [{ idx: S_FALL, dwellMs: null }],
  [{ idx: S_SENTENCE, dwellMs: null }],
  [{ idx: S_GUARD, dwellMs: null }],
];

// The one claim of the lesson, as five short chips rather than a sentence.
const CLAIM = ['a phosphate', 'four oxygens', 'a negative charge', 'crowded on a stick', 'a stored fall'];

export class CrowdedTailSceneLabelled extends StoryScene {
  static CONTINUOUS = false;        // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A phosphate group is a phosphorus ball with four oxygen balls carrying negative charge. Two phosphates ' +
    'joined on a stick push each other apart, 1.4 millinewtons, and store 20 kilojoules per mole; three push ' +
    'harder, 3.1 millinewtons, and store 50. Let the end group go and it arcs into the water, which grips its ' +
    'charges; the chain drops from three to two and 30 kilojoules per mole come out. With no water the same fall ' +
    'gives only 16. So a chain of three phosphates is a stored fall, and the energy is not a special high-energy ' +
    'bond: breaking any bond costs energy, and the pieces settle lower once they are apart in water.';

  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Play the fall again' },
    { type: 'button', id: 'water', label: 'Water (the Crowd): ON' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new TailRig();
    this._outKJ = -1;
    this._outWater = true;
    this._pop = -1;
    this._found = -1;
    this._both = null;      // what the water added, once both falls are in
    this._falls = [];
  }

  enter(stage) {
    const r = this._rig;
    r.reset();
    this._outKJ = -1;
    this._pop = -1;
    this._found = -1;
    this._both = null;
    this._falls = [];
    if (stage === S_PHOS) { r.n = 1; r.target = 1; r.landed = false; }
    if (stage === S_JOIN) { r.n = 1; r.target = 3; r.landed = false; r.push(); }
    if (stage === S_LETGO) { r.n = 3; r.target = 3; r.landed = false; r.letGo(); }
    if (stage === S_FALL) { r.n = 2; r.target = 2; r.phase = 'idle'; r.landed = true; this._outWater = r.water; }
    if (stage === S_SENTENCE) { r.n = 3; r.target = 3; r.landed = false; }
    if (stage === S_GUARD) { r.n = 3; r.target = 3; r.landed = false; }
  }

  isControlHidden() { return false; }

  isControlDisabled(id) {
    if (id === 'replay') return this._rig.busy;
    return false;
  }

  getControlValue(id) {
    if (id === 'water') return this._rig.water ? 'on' : 'off';
    return undefined;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      const r = this._rig;
      if (r.n < 3) { r.target = 3; r.push(); return; }
      r.letGo();
    } else if (id === 'water') {
      this._rig.water = !this._rig.water;
    }
    this.requestUiUpdate?.();
  }

  // -- Model -------------------------------------------------------------------------------------

  busy() {
    if (this._rig.busy) return true;
    // the scripted joins on the beat that introduces the chain
    return this.stage === S_JOIN && this._rig.n < 3;
  }

  update(d) {
    const r = this._rig;
    if (this.stage === S_JOIN && r.n < 3 && r.phase === 'idle') r.push();
    r.step(d);
    if (r.justSettled) {
      r.justSettled = false;
      this._outKJ = released(3, r.water);
      this._outWater = r.water;
      this._pop = 0;
      if (!this._falls.some((f) => f.water === r.water)) this._falls.push({ water: r.water, kj: this._outKJ });
      const wet = this._falls.find((f) => f.water);
      const dry = this._falls.find((f) => !f.water);
      if (wet && dry) {
        this._both = wet.kj - dry.kj;
        if (this._found < 0) {
          this._found = 0;
          this.celebrate(W / 2, 300, 26);
        }
      }
      this.requestUiUpdate?.();
    }
    if (this._pop >= 0 && this._pop < 0.6) this._pop += d;
    if (this._found >= 0 && this._found < 0.6) this._found += d;
  }

  // -- Paint -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, LAY.shelfY);
    const r = this._rig;
    const st = this.stage;

    if (st === S_PHOS) { this._drawPhosphate(ctx, c, t); return; }
    if (st === S_SENTENCE) {
      drawStand(ctx, c, t);
      drawBeaker(ctx, c, t, r.water, false);
      this._drawChain(ctx, c, t);
      this._drawSentence(ctx, c, t);
      return;
    }

    drawStand(ctx, c, t);
    drawBeaker(ctx, c, t, r.water, st >= S_LETGO);
    this._drawChain(ctx, c, t);
    this._drawFree(ctx, c, t);
    this._drawPanel(ctx, c, t);

    if (st === S_JOIN) {
      // One line in that slot, not two: once the third is on, the chain is being
      // pushed harder, so the second label replaces the first rather than
      // landing on top of it.
      const p = popAt(this.age, 0.5);
      if (r.n >= 2) pill(ctx, c, 'three: more push', 240, 62, { bg: c.s6, size: 15, ...(p || {}) });
      else pill(ctx, c, 'two push apart', 240, 62, { bg: c.s6, size: 15 });
      if (r.n >= 3) {
        const p3 = popAt(this.age, 1.0);
        if (p3) pill(ctx, c, 'the stick sits high', 240, 132, { bg: c.warning, size: 15, ...p3 });
      }
    }
    if (st === S_LETGO) {
      pill(ctx, c, 'the end group lets go', 240, 62, { bg: c.accent, size: 15 });
      if (r.landed) {
        const p = popAt(this._pop, 0.1);
        pill(ctx, c, r.water ? 'a water fills its bond' : 'nothing holds it', 240, 470, {
          bg: r.water ? c.water : c.warning, size: 15, ...(p || {}),
        });
      }
    }
    if (st === S_FALL) {
      const p = popAt(this.age, 0.6);
      if (p) pill(ctx, c, 'a stored fall', 240, 62, { bg: c.warning, size: 15, ...p });
      if (r.landed) {
        const p2 = popAt(this._pop, 0.2);
        pill(ctx, c, 'apart: far lower', LAY.land.x, LAY.land.yOn - 62, { bg: c.good, size: 14, ...(p2 || {}) });
      }
    }
    if (st === S_GUARD) this._drawGuard(ctx, c, t);
  }

  /** Beat 0: the group big, its four oxygens named, each with its own minus. */
  _drawPhosphate(ctx, c, t) {
    const x = 250, y = 244, s = 2.15;
    drawCard(ctx, c, 40, 46, W - 80, H - 130);
    // a soft well behind the group, so it reads as the subject
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 104, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.s2, 0.1);
    ctx.fill();
    ctx.restore();
    pill(ctx, c, 'a phosphate group', x, 40, { bg: c.s2, size: 15 });
    // Four minuses on the four oxygens, and the group's own badge out on the
    // rim where it cannot be read as a charge sitting on the phosphorus.
    drawPhosphate(ctx, c, x, y, t, {
      mood: 'happy', scale: s, charges: true, badgeR: O_D + O_R + 6, badgeA: 0,
    });
    // the phosphorus, named from below
    const pp = popAt(this.age, 0.4);
    if (pp) {
      pill(ctx, c, 'phosphorus', x, y + 150, { bg: c.s2, size: 15, ...pp });
      leader(ctx, x, y + 132, x, y + 34, c.s2, 0.8);
    }
    // the four oxygens, named out at the diagonals
    const diags = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    diags.forEach((d, i) => {
      const p = popAt(this.age, 0.7 + i * 0.2);
      if (!p) return;
      const lx = x + d[0] * 132, ly = y + d[1] * 108;
      pill(ctx, c, 'oxygen', lx, ly, { bg: c.s6, size: 15, ...p });
      leader(ctx, lx - d[0] * 40, ly - d[1] * 16, x + d[0] * 34, y + d[1] * 34, c.s6, 0.85);
    });
    // the charge, named once, on one of the four oxygens it sits on
    const cp = popAt(this.age, 1.6);
    if (cp) {
      pill(ctx, c, 'four negatives', x, y - 148, { bg: c.s1, size: 15, ...cp });
      leader(ctx, x - 44, y - 140, x - 51, y - 70, c.s1, 0.85);
    }
  }

  /** The chain on the stick, plus the repulsion arrows. */
  _drawChain(ctx, c, t) {
    const r = this._rig;
    const cs = LAY.centres[r.n];
    for (let i = 0; i < cs.length; i++) {
      const strained = r.phase === 'push' ? r.strain : 0;
      drawPhosphate(ctx, c, cs[i], LAY.rodY, t, {
        strain: strained,
        mood: strained > 0.45 ? 'strain' : 'flat',
      });
    }
    if (r.n > 1) {
      const k = Math.min(1, r.force() / 3.1) * (0.55 + 0.45 * Math.max(r.strain, 0.25));
      for (let i = 0; i < r.n - 1; i++) repulsion(ctx, c, cs[i], cs[i + 1], LAY.rodY, k, t);
    }
  }

  /** The end group, in the air or settled in the water. */
  _drawFree(ctx, c, t) {
    const r = this._rig;
    const flying = r.phase === 'fall';
    if (!flying && !r.landed) return;
    const x = flying ? r.fallX : LAY.land.x;
    const y = flying ? r.fallY : (this._outWater ? LAY.land.yOn : LAY.land.yOff);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(flying ? r.fallRot : 0);
    ctx.translate(-x, -y);
    drawPhosphate(ctx, c, x, y, t, { mood: this._outWater ? 'happy' : 'strain' });
    ctx.restore();
    if (this._outWater && !flying) gripLinks(ctx, c, x, y, O_R + O_D - 4, t);
  }

  /** The energy column, same instrument as the observe scene. */
  _drawPanel(ctx, c, t) {
    const r = this._rig;
    const p = drawPanel(ctx, c, 'energy', { titleBg: c.s3 });
    const ax = LAY.axis.x;
    const half = p.x + p.w - 14;
    const topY = kjY(TAIL.U[3]);
    ctx.save();
    rr(ctx, ax + 4, topY - 16, p.x + p.w - 22 - (ax + 4), LAY.axis.zero - topY + 22, 9);
    ctx.fillStyle = mix(c.bgSurface, c.s3, 0.15);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(ax, LAY.axis.top - 16);
    ctx.lineTo(ax, LAY.axis.zero + 8);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (const kj of [0, TAIL.U[3]]) {
      const y = kjY(kj);
      if (kj !== 0) {
        ctx.beginPath();
        ctx.moveTo(ax - 4, y);
        ctx.lineTo(half, y);
        ctx.strokeStyle = alpha(c.stroke, 0.55);
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      pill(ctx, c, String(kj), ax - 14, y, { bg: kj === 0 ? c.labelMuted : c.s3, size: 14 });
    }
    const mY = kjY(stored(r.n));
    rr(ctx, ax + 4, mY - 7, half - (ax + 4), 14, 7);
    ctx.fillStyle = r.n >= 2 ? c.s3 : c.raised;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ax, mY, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s3, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ax, mY, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.s3;
    ctx.fill();
    pill(ctx, c, `${fmtKJ(stored(r.n))} kJ stored`, p.x + p.w / 2, p.y + p.h - 18, { bg: c.s3, size: 15 });
    if (this._outKJ >= 0) {
      fallArrow(ctx, c, half - 26, TAIL.U[3], afterFall(this._outWater));
      const pop = popAt(this._pop, 0.1) || {};
      pill(ctx, c, `-${this._outKJ} kJ`, p.x + p.w - 12, p.y + 20, { bg: c.good, size: 15, align: 'right', ...pop });
    }
    // what the water added, once both falls have been seen. Below the panel,
    // not inside it: the "N kJ stored" pill owns the bottom of the panel.
    if (this._both != null) {
      const pop = this._found >= 0 ? popAt(this._found, 0) || {} : {};
      pill(ctx, c, `water: +${this._both} kJ`, p.x + p.w / 2, LAY.panel.y + LAY.panel.h + 24,
        { bg: c.good, size: 15, ...pop });
    }
  }

  /** Beat 4: the claim, one chip per part, laid out by measured width. */
  _drawSentence(ctx, c, t) {
    const cols = [c.s2, c.s6, c.s1, c.s5, c.warning];
    const rows = [[0, 1, 2], [3, 4]];
    const ys = [66, 112];
    rows.forEach((idxs, ri) => {
      const items = idxs.map((i) => ({ text: CLAIM[i], bg: cols[i], pop: popAt(this.age, 0.3 + i * 0.24) }));
      chainChips(ctx, c, items, 340, ys[ri], { size: 15, gap: 10 });
    });
  }

  /** Beat 5: the guardrail beside the honest version. */
  _drawGuard(ctx, c, t) {
    const rows = [
      { y: 60, mark: 'tick', text: 'breaking any bond costs energy', col: c.warning },
      { y: 100, mark: 'cross', text: 'the bond was "high-energy"', col: c.bad },
      { y: 140, mark: 'tick', text: 'the pieces settle lower in water', col: c.good },
    ];
    rows.forEach((o, i) => {
      const p = popAt(this.age, 0.3 + i * 0.3);
      if (!p) return;
      const b = pill(ctx, c, o.text, 250, o.y, { bg: o.col, size: 15, ...p });
      mark(ctx, c, o.mark, b.x0 - 20, o.y);
    });
  }
}
