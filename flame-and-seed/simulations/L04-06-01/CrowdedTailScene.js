/**
 * CrowdedTailScene - blk-l04-06-01-s03 (observe). Push phosphates onto a stick
 * one at a time, feel the push-back, read the energy going in. With three
 * joined, let go and watch the end group drop into the water; then turn the
 * water off and do it again, and the same fall gives out far less.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens   - phosphate drawn as a phosphorus ball with four oxygens, charges
 *              marked; the push-back is charge repulsion, scaled up; water is the
 *              Crowd, switched on or off.
 *   1 Second - one group on the stick. Push the second on: repulsion arrows,
 *              the force it takes, 20 kJ per mole stored.
 *   2 Third  - push the third on: a bigger push, 50 kJ per mole stored.
 *   3 Let go - let the end go with the water on, then off. A log keeps both
 *              falls, and the two are compared.
 *
 * Canvas: the group squashes as it is pushed, arrows push back, the end group
 * arcs off the stick and the water closes round it. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, rr, alpha, mix, darken, drawWall, drawShelf,
  drawPhosphate, drawStand, drawBeaker, repulsion, gripLinks, drawPanel, drawRunLog, fallArrow,
  TailRig, TAIL, LAY, kjY, stored, afterFall, fmtKJ, O_R, O_D,
} from './CrowdedTailKit.js';

const S_LENS = 0, S_SECOND = 1, S_THIRD = 2, S_LETGO = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SECOND, dwellMs: null }],
  [{ idx: S_THIRD, dwellMs: null }],
  [{ idx: S_LETGO, dwellMs: null }],
];

export class CrowdedTailScene extends StoryScene {
  static CONTINUOUS = false;        // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A phosphate group is a phosphorus ball with four oxygen balls, carrying a negative charge. Push a second ' +
    'phosphate onto the stick and the two negatives push back: 1.4 millinewtons of push-back, and 20 kilojoules ' +
    'per mole stored. Push a third on and the push is bigger, 3.1 millinewtons, with 50 kilojoules per mole ' +
    'stored. Let go and the end phosphate drops into the water, taking 30 kilojoules per mole out of the chain. ' +
    'Turn the water off and the same fall gives out only 16, because the freed phosphate has nothing to grip it.';

  static CONTROLS = [
    { type: 'button', id: 'push', label: 'Push the next one on' },
    { type: 'button', id: 'water', label: 'Water (the Crowd): ON' },
    { type: 'button', id: 'go', label: 'Let go' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new TailRig();
    this._found = -1;      // age of the discovery, for its pop-in
    this._pop = -1;        // age of the last fall's pop-in
    this._outKJ = -1;      // what the last fall gave, held for the panel
    this._outWater = true;
    this._pushed = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill(); },
        text: 'charges marked, not to scale', sub: 'a phosphate is 0.3 nm wide' },
      { icon: (g, x, y) => { g.beginPath(); g.moveTo(x - 17, y); g.lineTo(x + 17, y); g.strokeStyle = c.s6; g.lineWidth = 4; g.lineCap = 'round'; g.stroke(); g.beginPath(); g.moveTo(x - 17, y - 9); g.lineTo(x - 17, y + 9); g.moveTo(x + 17, y - 9); g.lineTo(x + 17, y + 9); g.stroke(); },
        text: 'the force: repulsion, x1000', sub: 'you would not feel this' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.s7; g.fill(); rr(g, x - 20, y - 6, 9, 12, 4); rr(g, x + 11, y - 6, 9, 12, 4); g.fillStyle = c.label; g.fill(); },
        text: 'water: the Crowd, on or off' },
      { icon: (g, x, y) => {
          g.beginPath(); g.moveTo(x - 16, y + 16); g.lineTo(x + 16, y + 16); g.lineTo(x + 16, y - 16);
          g.strokeStyle = c.stroke; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
          g.beginPath(); g.moveTo(x - 8, y + 8); g.lineTo(x + 8, y + 8); g.moveTo(x - 8, y - 3); g.lineTo(x + 8, y - 3);
          g.strokeStyle = c.s3; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
        },
        text: 'the energy ladder: a teaching scale', sub: 'real steps are nearer 30 kJ' },
    ];
  }

  enter(stage) {
    this._rig.reset();
    this._found = -1;
    this._pop = -1;
    this._outKJ = -1;
    this._pushed = 0;
    if (stage === S_SECOND) this._rig.n = 1;
    if (stage === S_THIRD) { this._rig.n = 2; this._rig.target = 2; this._pushed = 1; }
    if (stage === S_LETGO) { this._rig.n = 3; this._rig.target = 3; this._pushed = 2; }
    if (stage >= S_THIRD) this._rig.log = [];
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'push') return this.stage === S_LETGO ? false : this.stage < S_SECOND;
    if (id === 'go') return this.stage < S_LETGO;
    if (id === 'water') return this.stage < S_LETGO;
    return false;
  }

  isControlDisabled(id) {
    if (this._rig.busy) return true;
    if (id === 'push') return !this._rig.canPush;
    if (id === 'go') return !this._rig.canLetGo;
    return false;
  }

  getControlValue(id) {
    if (id === 'water') return this._rig.water ? 'on' : 'off';
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const r = this._rig;
    if (id === 'push') {
      r.target = 3;
      r.push();
    } else if (id === 'water') {
      r.water = !r.water;
      this._pop = -1;
    } else if (id === 'go') {
      r.letGo();
    }
    this.requestUiUpdate?.();
  }

  // -- Model -------------------------------------------------------------------------------------

  busy() {
    return this._rig.busy;
  }

  update(d) {
    const r = this._rig;
    r.step(d);
    if (r.justSettled) {
      r.justSettled = false;
      const kj = r.noteFall();
      this._outKJ = kj;
      this._outWater = r.water;
      this._pop = 0;
      // The discovery: both water settings measured, so the water's share is real.
      if (this._found < 0 && r.log.length >= 2) {
        this._found = this.age;
        this.celebrate(W / 2 - 40, 300, 30);
      }
      this.requestUiUpdate?.();
    }
    // Both ages are capped: a counter that grows for ever is a field the freeze
    // probe sees still moving when the loop parks.
    if (this._pop >= 0 && this._pop < 0.6) this._pop += d;
    if (this._found >= 0 && this._found < 0.6) this._found += d;
  }

  // -- Paint -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, LAY.shelfY);
    const r = this._rig;
    drawStand(ctx, c, t);
    drawBeaker(ctx, c, t, r.water, this.stage >= S_LETGO);

    // the chain on the stick
    const cs = LAY.centres[r.n];
    for (let i = 0; i < cs.length; i++) {
      const strained = r.phase === 'push' ? r.strain : 0;
      drawPhosphate(ctx, c, cs[i], LAY.rodY, t, {
        strain: strained,
        mood: strained > 0.45 ? 'strain' : 'flat',
      });
    }
    // the loose group: waiting above the rod, or flying in during a push
    if (r.n < 3) {
      const waiting = r.phase === 'idle';
      const x = waiting ? LAY.loose.x : r.looseX;
      const y = waiting ? LAY.loose.y : r.looseY;
      if (waiting) {
        ctx.save();
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = alpha(c.accent, 0.7);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y + 34);
        ctx.lineTo(LAY.centres[r.n + 1][r.n], LAY.rodY - 30);
        ctx.stroke();
        ctx.restore();
      }
      drawPhosphate(ctx, c, x, y, t, {
        strain: r.phase === 'push' ? r.strain : 0,
        mood: r.phase === 'push' && r.strain > 0.45 ? 'strain' : 'happy',
      });
    }
    // repulsion between joined groups
    if (r.n > 1) {
      const k = Math.min(1, r.force() / 3.1) * (0.55 + 0.45 * Math.max(r.strain, 0.2));
      for (let i = 0; i < r.n - 1; i++) repulsion(ctx, c, cs[i], cs[i + 1], LAY.rodY, k, t);
    }
    // the freed group and the water gripping it
    if (r.phase === 'fall' || r.phase === 'grip' || (r.landed && r.phase === 'idle')) {
      const x = r.phase === 'fall' ? r.fallX : LAY.land.x;
      const y = r.phase === 'fall' ? r.fallY : (r.water ? LAY.land.yOn : LAY.land.yOff);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r.phase === 'fall' ? r.fallRot : 0);
      ctx.translate(-x, -y);
      drawPhosphate(ctx, c, x, y, t, { mood: r.water ? 'happy' : 'strain' });
      ctx.restore();
      if (r.water && r.phase !== 'fall') gripLinks(ctx, c, x, y, O_R + O_D - 4, t);
    }

    this._drawPanel(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** The energy column: the Hill the chain sits on, and how far it fell. */
  _drawPanel(ctx, c, t) {
    const r = this._rig;
    const p = drawPanel(ctx, c, 'energy', { titleBg: c.s3 });
    const ax = LAY.axis.x;
    const half = p.x + p.w - 14;
    // the band the chain can occupy, opaque so the chips on it read
    const topY = kjY(TAIL.U[3]);
    ctx.save();
    rr(ctx, ax + 4, topY - 16, p.x + p.w - 22 - (ax + 4), LAY.axis.zero - topY + 22, 9);
    ctx.fillStyle = mix(c.bgSurface, c.s3, 0.15);
    ctx.fill();
    ctx.restore();
    // the axis
    ctx.beginPath();
    ctx.moveTo(ax, LAY.axis.top - 16);
    ctx.lineTo(ax, LAY.axis.zero + 8);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // just two labelled levels: the floor and the full chain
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
    // where the chain sits now, as a ledge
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
    // the ladder of what each length is worth, current one lit
    pill(ctx, c, `${fmtKJ(stored(r.n))} kJ stored`, p.x + p.w / 2, p.y + p.h - 18, { bg: c.s3, size: 15 });

    // the fall: from the full chain down to the level the pieces end at, so the
    // arrow is as long on the axis as the kJ it is labelled with
    if (this._outKJ >= 0) {
      fallArrow(ctx, c, half - 26, TAIL.U[3], afterFall(this._outWater));
      const pop = popAt(this._pop, 0.1) || {};
      pill(ctx, c, `-${this._outKJ} kJ`, p.x + p.w - 12, p.y + 20, { bg: c.good, size: 15, align: 'right', ...pop });
    }
  }

  /** Chips: what to do now, and the two falls side by side. */
  _drawChips(ctx, c, t) {
    const r = this._rig;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    const st = this.stage;
    if (st === S_SECOND && r.n < 2) {
      pill(ctx, c, 'push the second on', 240, 62, { bg: c.accent, size: 15, ...pulse });
    }
    if (st === S_THIRD) {
      if (r.n < 3) pill(ctx, c, 'and the third', 240, 62, { bg: c.accent, size: 15, ...pulse });
      else if (!r.landed) pill(ctx, c, 'three joined: let go', 240, 62, { bg: c.accent, size: 15, ...pulse });
    }
    if (st === S_LETGO) {
      if (r.n < 3) {
        pill(ctx, c, `push ${r.n < 2 ? 'the second' : 'the third'} on`, 240, 62, { bg: c.accent, size: 15, ...pulse });
      } else if (!r.landed) {
        pill(ctx, c, 'let go', 240, 62, { bg: c.accent, size: 15, ...pulse });
      }
    }
    // the run log: both falls, so they can be compared
    const rows = r.measured().map((m) => ({
      text: m.water ? 'water on' : 'water off',
      n: m.kj,
      col: m.water ? c.good : c.warning,
    }));
    if (rows.length) {
      const lg = LAY.log;
      const h = drawRunLog(ctx, c, lg.x, lg.y, lg.w, 'your falls', rows);
      if (r.log.length >= 2) {
        const diff = r.log.find((e) => e.water).kj - r.log.find((e) => !e.water).kj;
        const pop = this._found >= 0 ? popAt(this._found, 0.2) || {} : {};
        pill(ctx, c, `water: +${diff} kJ`, lg.x + lg.w / 2, lg.y + h + 26, { bg: c.good, size: 15, ...pop });
      }
    }
    if (this.stage === S_LENS) return;
    pill(ctx, c, `${r.n} on the stick`, 20, 30, { bg: c.accent, size: 14, align: 'left' });
    if (r.n >= 2) {
      pill(ctx, c, `push-back ${r.force().toFixed(1)} mN`, 250, 106, { bg: c.s6, size: 15 });
    }
    if (this._outKJ >= 0 && r.landed) {
      const pop = popAt(this._pop, 0) || {};
      pill(ctx, c, this._outWater ? 'the water grips it' : 'nothing grips it', 240, 482, {
        bg: this._outWater ? c.good : c.warning, size: 15, ...pop,
      });
    }
  }
}
