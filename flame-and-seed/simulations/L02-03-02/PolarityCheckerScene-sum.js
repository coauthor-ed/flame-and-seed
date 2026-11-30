/**
 * PolarityCheckerScene (preset: sum) - blk-l02-03-02-s02 (observe). Build a
 * molecule on Ajji's bench, show one dipole arrow per bond, then add the
 * arrows tip to tail and read what is left over.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens   - arrows are a way of adding pulls, not real; 3D shapes drawn flat.
 *   1 Carbon dioxide - show the two arrows, add them: nothing is left.
 *   2 Water   - show the two arrows, add them: one net arrow at the oxygen,
 *               a negative corner and two positive ones.
 *   3 Your turn - methane, ammonia, hydrogen chloride and chloroform off the
 *                 shelf, each one predicted before the arrows are added.
 *
 * Canvas: the arrows flying into a tip-to-tail chain and the net arrow drawing
 * are the model itself; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, rr, leader, drawWall } from '../shared/StoryKit.js';
import {
  BENCH, REC, THUMB, SPECS, BUILDABLE, drawBench, drawRecord, drawMolecule, drawThumb,
  molecule, netOfMol, dipoles, chainAt, drawEnds,
} from './PolarityKit.js';

const S_LENS = 0, S_CO2 = 1, S_WATER = 2, S_PLAY = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_CO2, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_PLAY, dwellMs: null }],
];

const SUM_S = 2.5;            // the whole show-then-add sequence, seconds
const GROW_S = 0.6;           // the bond arrows growing in place
const FLY_AT = 0.15, FLY_S = 0.8;
const NET_AT = 0.95;          // when the net arrow has drawn
const PRED = { cancels: 'cancels', net: 'net arrow' };
const PICK = { x: 20, y: 392, w: 100, h: 104, gap: 6 };
const PANEL = { x: 436, y: 300, w: 224, h: 80 };

export class PolarityCheckerSceneSum extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Ajji\'s polarity bench. Carbon dioxide is straight: its two polar oxygen bonds pull in opposite ' +
    'directions, so the arrows cancel to nothing and the molecule has no negative end. Water is bent, so ' +
    'its two bonds lean the same way: they add to one net arrow pointing at the oxygen, which makes the ' +
    'oxygen corner slightly negative and the two hydrogens slightly positive. Methane\'s four weak bonds ' +
    'cancel to nothing; ammonia, chloroform and hydrogen chloride each keep a net arrow.';

  static CONTROLS = [
    { type: 'select', id: 'mol', label: 'Build:', options: BUILDABLE.map((id) => ({ value: id, label: SPECS[id].name })) },
    { type: 'button', id: 'arrows', label: 'Show the arrows' },
    { type: 'button', id: 'add', label: 'Add the arrows' },
    { type: 'button', id: 'reset', label: 'Clear the record' },
  ];

  constructor(container, config) {
    super(container, config);
    this._id = 'co2';
    this._shown = false;
    this._added = false;
    this._sumT = 0;
    this._pred = null;
    this._rec = {};
    this._marks = {};
    this._won = false;
    this._nudgeAt = -9;
    this._m = molecule('co2', BENCH.cx, BENCH.cy, BENCH.target);
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 18, y); g.lineTo(x + 10, y); g.lineTo(x + 18, y - 6); g.lineTo(x + 10, y - 12);
          g.closePath(); g.fillStyle = c.warning; g.fill();
        },
        text: 'arrows are not real', sub: 'a way of adding pulls',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 17, y - 5); g.lineTo(x + 8, y - 5); g.lineTo(x + 17, y - 11); g.lineTo(x + 17, y + 1);
          g.closePath(); g.fillStyle = c.accent; g.fill();
        },
        text: 'length: the pull difference', sub: 'from the real pull scores',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 9, y - 7, 7, 0, Math.PI * 2); g.fillStyle = c.s4; g.fill();
          g.beginPath(); g.arc(x + 9, y + 7, 7, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
        },
        text: '3D shapes drawn flat', sub: 'a tetrahedron as a cross',
      },
    ];
  }

  // -- Model ---------------------------------------------------------------------

  enter(stage) {
    // The bench carries the molecule this beat names, so a beat resumed straight
    // onto the shelf shows the same one a learner who walked here would find.
    this._sumT = 0;
    this._won = false;
    this._nudgeAt = -9;
    this._pred = null;
    this._shown = false;
    this._added = false;
    if (stage === S_LENS || stage === S_CO2) this._id = 'co2';
    else this._id = 'water';                   // water, then the shelf the learner builds from
    if (stage === S_WATER || stage === S_PLAY) this._rec.co2 = this._verdictOf('co2');
    if (stage === S_PLAY) this._rec.water = this._verdictOf('water');
    this._m = molecule(this._id, BENCH.cx, BENCH.cy, BENCH.target);
  }

  _verdictOf(id) {
    return netOfMol(molecule(id, BENCH.cx, BENCH.cy, BENCH.target)).cancels ? PRED.cancels : PRED.net;
  }

  _pick(id) {
    if (!id || id === this._id) return;
    this._id = id;
    this._won = false;
    this._shown = false;
    this._added = false;
    this._sumT = 0;
    this._pred = null;
    this._m = molecule(id, BENCH.cx, BENCH.cy, BENCH.target);
    this.requestUiUpdate?.();
  }

  /** What the sum actually came to, from the arrows that were drawn. */
  _net() { return netOfMol(this._m); }

  // -- Controls --------------------------------------------------------------------

  isControlHidden(id) { return id === 'mol' ? this.stage < S_PLAY : this.stage < S_CO2; }
  isControlDisabled(id) {
    if (id === 'arrows') return this._shown;
    if (id === 'add') return !this._shown || this._added;
    if (id === 'reset') return !Object.keys(this._rec).length;
    return false;
  }
  getControlValue(id) { return id === 'mol' ? this._id : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'mol') this._pick(value);
    else if (id === 'arrows') { this._shown = true; this._added = false; this._sumT = 0; }
    else if (id === 'add') {
      if (this.stage === S_PLAY && !this._pred && !this._rec[this._id]) { this._nudgeAt = this.age; this.requestUiUpdate?.(); return; }
      this._added = true;
      this._sumT = 0;
    } else if (id === 'reset') {
      this._rec = {}; this._marks = {}; this._shown = false; this._added = false; this._sumT = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer -----------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_PLAY) return;
    for (let i = 0; i < BUILDABLE.length; i++) {
      const r = this._pickRect(i);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { this._pick(BUILDABLE[i]); return; }
    }
    if (this._added || this._rec[this._id]) return;
    for (let i = 0; i < 2; i++) {
      const r = this._predRect(i);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        this._pred = i === 0 ? PRED.cancels : PRED.net;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  _pickRect(i) { return { x: PICK.x + i * (PICK.w + PICK.gap), y: PICK.y, w: PICK.w, h: PICK.h }; }
  _predRect(i) {
    const w = i === 0 ? 86 : 102;
    return { x: i === 0 ? PANEL.x + 12 : PANEL.x + 110, y: PANEL.y + 40, w, h: 30 };
  }

  // -- Frame ---------------------------------------------------------------------------

  update(d) {
    if (this._advancing()) this._sumT = Math.min(SUM_S, this._sumT + d);
    if (!this._added || this._sumT < NET_AT || this._rec[this._id] || this._won) return;
    const v = this._net().cancels ? PRED.cancels : PRED.net;
    this._rec[this._id] = v;
    if (this._pred) this._marks[this._id] = this._pred === v;
    this._won = true;
    if (this._id === 'water' || Object.keys(this._rec).length === BUILDABLE.length) {
      const n = this._net();
      this.celebrate(BENCH.chain[0] + n.x, BENCH.chain[1] + n.y, 26);
    }
    this.requestUiUpdate?.();
  }

  /** The clock runs for the arrows growing, and on for the sum once it is asked for. */
  _advancing() {
    return this._shown && this._sumT < SUM_S && (this._added || this._sumT < GROW_S + 0.15);
  }

  busy() { return this._advancing(); }

  // -- Draw -----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, { title: 'the bench', title2: 'the sum' });
    if (this.stage === S_LENS) { this._drawRecord(ctx, c); return; }

    const m = this._m;
    const chain = chainAt(dipoles(m), BENCH.chain[0], BENCH.chain[1]);
    const out = drawMolecule(ctx, c, m, {
      arrows: this._shown ? Math.min(1, this._sumT / GROW_S) : 0,
      chain: this._added ? Math.max(0, Math.min(1, (this._sumT - FLY_AT) / FLY_S)) : 0,
      net: this._added ? Math.max(0, (this._sumT - NET_AT) / 0.6) : 0,
      origin: [chain.x, chain.y],
    });
    if (this._sumT > NET_AT + 0.3) {
      pill(ctx, c, out.net.cancels ? 'nothing left' : 'one net arrow', BENCH.chain[0], 292,
        { bg: out.net.cancels ? c.labelMuted : c.accent, size: 15 });
    }
    if (this._added && !out.net.cancels && this._sumT > NET_AT + 0.4) drawEnds(ctx, c, m, out.net, { box: BENCH });

    this._drawRecord(ctx, c);
    if (this.stage === S_PLAY) this._drawShelf(ctx, c);
    else this._drawLegend(ctx, c);
    this._drawPanel(ctx, c, t);
  }

  _drawRecord(ctx, c) {
    const done = Object.keys(this._rec).length;
    const rows = BUILDABLE.map((id) => ({
      tag: SPECS[id].tag,
      done: !!this._rec[id],
      verdict: this._rec[id],
      mark: this._marks[id] != null,
      markOk: this._marks[id] === true,
    }));
    drawRecord(ctx, c, rows, { box: REC, title: 'your record', badge: `${done} of 6` });
  }

  /** The shelf of six molecules the learner builds from on the last beat. */
  _drawShelf(ctx, c) {
    BUILDABLE.forEach((id, i) => {
      const r = this._pickRect(i);
      const on = id === this._id;
      const done = !!this._rec[id];
      rr(ctx, r.x, r.y + 4, r.w, r.h, 10);
      ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4);
      ctx.fill();
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fillStyle = on ? mix(c.bgSurface, c.accent, 0.24) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = done ? c.good : on ? c.accent : mix(c.bgSurface, c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      drawThumb(ctx, c, id, r.x + r.w / 2, r.y + 36, THUMB, { dim: !on });
      pill(ctx, c, SPECS[id].tag, r.x + r.w / 2, r.y + 86, { bg: done ? c.good : on ? c.accent : c.labelMuted, size: 14 });
    });
  }

  /** What an arrow means, while the learner is still on the first two beats. */
  _drawLegend(ctx, c) {
    const y = 440;
    pill(ctx, c, 'arrow: to the negative end', 220, y, { bg: c.warning, size: 15 });
    pill(ctx, c, 'length: pull difference', 500, y, { bg: c.accent, size: 15 });
  }

  _drawPanel(ctx, c, t) {
    const cx = PANEL.x + PANEL.w / 2;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this.stage !== S_PLAY) {
      if (!this._shown) pill(ctx, c, 'show the arrows', cx, PANEL.y + 30, { bg: c.accent, size: 15, scale: pulse });
      else if (!this._added) pill(ctx, c, 'now add them', cx, PANEL.y + 30, { bg: c.accent, size: 15, scale: pulse });
      else {
        const v = this._net().cancels ? PRED.cancels : PRED.net;
        pill(ctx, c, `${SPECS[this._id].tag}: ${v}`, cx, PANEL.y + 28, { bg: v === PRED.cancels ? c.labelMuted : c.accent, size: 15 });
        if (SPECS[this._id].lone.length) {
          pill(ctx, c, `${SPECS[this._id].lone.length} lone pairs`, cx, PANEL.y + 66, { bg: c.s4, size: 14 });
        }
      }
      return;
    }
    // Last beat: predict, then add.
    if (this._added || this._rec[this._id]) {
      const v = this._rec[this._id];
      if (v) pill(ctx, c, `${SPECS[this._id].tag}: ${v}`, cx, PANEL.y + 34, { bg: v === PRED.cancels ? c.labelMuted : c.accent, size: 15 });
      const mark = this._marks[this._id];
      if (mark != null) {
        pill(ctx, c, mark ? 'you said it right' : 'the other way round!', cx, PANEL.y + 66,
          { bg: mark ? c.good : c.bad, size: 14 });
      }
      return;
    }
    const p = popAt(this.age, 0.25);
    pill(ctx, c, 'predict first', cx, PANEL.y + 16, { bg: c.warning, size: 15, ...(p ?? { scale: pulse }) });
    const labels = [PRED.cancels, PRED.net];
    for (let i = 0; i < 2; i++) {
      const r = this._predRect(i);
      const on = this._pred === labels[i];
      rr(ctx, r.x, r.y + 3, r.w, r.h, 12);
      ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.45);
      ctx.fill();
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fillStyle = on ? c.accent : c.labelMuted;
      ctx.fill();
      pill(ctx, c, labels[i], r.x + r.w / 2, r.y + r.h / 2, { bg: on ? c.accent : c.labelMuted, size: 14, scale: on ? 1.06 : 1 });
    }
    const since = this.age - this._nudgeAt;
    if (since >= 0 && since < 0.8) {
      const q = popAt(since, 0);
      if (q) pill(ctx, c, 'predict, then add', cx, PANEL.y + 66, { bg: c.bad, size: 14, ...q });
    }
  }
}
