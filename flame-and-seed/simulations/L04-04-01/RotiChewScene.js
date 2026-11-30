/**
 * RotiChewScene - blk-l04-04-01-s03 (observe). Chew a plain roti in a cartoon
 * mouth: the chain of glucose hangs on the tongue, a small grey cutter snips
 * pairs of it off the end, and each pair that reaches the taste buds lights one
 * of the ten buds on the scale. Saliva on, saliva off, warmth, then a zoom on
 * one freed pair.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens card  - the mouth is a cartoon; the cut-away is at 100 million times;
 *                  the chain is beads on a string; the cutter is not named.
 *   1 On         - saliva on, a chew session runs, the buds light one by one.
 *   2 Off        - saliva off: the chain stays whole and nothing is lit.
 *   3 Warmth     - the same chew at cold, mouth and warm temperatures.
 *   4 Zoom       - one freed pair, big; drag or tap to turn it over.
 *
 * Canvas: a snipping cutter, sugars in flight and buds lighting are all
 * continuous motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, mix, sparkle, drawWall } from '../shared/StoryKit.js';
import {
  Chew, BEADS, PAIR, ROTI_UNITS, WARMTH, oxyCol,
  drawBead, drawString, drawCutter, drawBuds, drawMouth, drawSugar, drawRecord,
} from './RotiChewKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_ON = 1, S_OFF = 2, S_TEMP = 3, S_ZOOM = 4;

const CARD = { x: 436, y: 6, w: 224 };
const BUD = { x: 396, y: 390, gap: 24 };

export class RotiChewScene extends StoryScene {
  static CONTINUOUS = false;     // a chew session is 24 s; then busy() is false
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;       // the zoom beat is turned with a finger
  static ARIA_LABEL =
    'Chew a plain roti in a cartoon mouth. With saliva on, a small grey cutter in the saliva snips pairs of ' +
    'glucose beads off the end of the long chain and the taste buds on the tongue light up one by one as the ' +
    'sweetness rises. With saliva off nothing is cut and nothing lights up. Warm saliva works much faster than ' +
    'cold. Zoom in on one freed pair, two glucose rings joined, and turn it over.';

  static CONTROLS = [
    { type: 'button', id: 'saliva-off', label: 'Saliva: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'saliva-on', label: 'Saliva: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'chew', label: 'Chew' },
    { type: 'button', id: 'pause', label: 'Stop chewing' },
    { type: 'select', id: 'warmth', label: 'Warmth:', options: [
      { value: 'cold', label: 'cold 4 \u00b0C' },
      { value: 'mouth', label: 'mouth 32 \u00b0C' },
      { value: 'warm', label: 'warm 40 \u00b0C' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._chew = new Chew();
    this.mode = 'saliva-on';
    this._wait = 0;
    this._spin = 0;          // seconds of turning left on the zoom beat
    this._spinFrom = 0;
    this._drag = null;
    this._rot = 0;
    this._sweetAge = -1;
    this._snipped = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath();
        g.moveTo(x - 13, y - 7);
        g.quadraticCurveTo(x, y + 12, x + 13, y - 7);
        g.closePath();
        g.fillStyle = mix(c.bgDeep, c.s4, 0.5);
        g.fill();
      }, text: 'the mouth is a cartoon', sub: 'the cut-away is 100 million times bigger' },
      { icon: (g, x, y) => {
        g.strokeStyle = c.labelMuted;
        g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.stroke();
        g.fillStyle = c.s2;
        for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(x + i * 9, y, 4.5, 0, Math.PI * 2); g.fill(); }
      }, text: 'the chain is beads on a string', sub: 'one bead: one glucose' },
      { icon: (g, x, y) => {
        g.fillStyle = c.s2;
        for (const dx of [-6, 6]) { g.beginPath(); g.arc(x + dx, y, 6, 0, Math.PI * 2); g.fill(); }
        g.strokeStyle = c.labelMuted;
        g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x + 1, y); g.stroke();
      }, text: 'a snip frees a pair', sub: 'two beads: one maltose' },
      { icon: (g, x, y) => {
        g.fillStyle = mix(c.labelMuted, c.bgDeep, 0.45);
        g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fill();
        g.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
        g.beginPath(); g.arc(x - 1, y - 1, 7, 0, Math.PI * 2); g.fill();
      }, text: 'the cutter is not named yet' },
    ];
  }

  enter(stage) {
    const k = this._chew;
    k.reset();
    this._wait = 0;
    this._sweetAge = -1;
    this._snipped = 0;
    this._rot = 0;
    this._drag = null;
    if (stage === S_ON) { k.saliva = true; k.temp = 'mouth'; this._wait = 0.8; }
    if (stage === S_OFF) { k.saliva = false; k.temp = 'mouth'; k.chewing = true; k.start(); k.saliva = false; }
    if (stage === S_TEMP) { k.saliva = true; k.temp = 'mouth'; k.start(); }
    if (stage === S_ZOOM) { k.snips = 6; k.cut = BEADS - 6 * PAIR; }
    this.mode = k.saliva ? 'saliva-on' : 'saliva-off';
  }

  isControlHidden(id) {
    if (this.stage === S_LENS || this.stage === S_ZOOM) return true;
    if (id === 'chew') return this._chew.chewing;
    if (id === 'pause') return !this._chew.chewing;
    return false;
  }

  isControlDisabled() { return false; }

  getControlValue(id) {
    if (id === 'warmth') return this._chew.temp;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const k = this._chew;
    if (id === 'saliva-on' || id === 'saliva-off') {
      k.saliva = id === 'saliva-on';
      this.mode = id;
    } else if (id === 'chew') k.start();
    else if (id === 'pause') { k.chewing = false; k.over = true; }
    else if (id === 'warmth' && WARMTH[value]) k.temp = value;
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (this.stage !== S_ZOOM) return;
    this._drag = { x: p.x, rot: this._rot };
  }

  pointerMove(p) {
    if (!this._drag) return false;
    this._rot = this._drag.rot + (p.x - this._drag.x) * 0.012;
    return true;
  }

  pointerUp() {
    if (this.stage === S_ZOOM && this._drag) this._spin = 1.5;
    this._drag = null;
  }

  update(d) {
    if (this._spin > 0) this._spin = Math.max(0, this._spin - d);
    const k = this._chew;
    if (this._wait > 0) {
      this._wait -= d;
      if (this._wait <= 0) k.start();
    }
    k.step(d);
    if (k.snips > this._snipped) this._snipped = k.snips;
    if (this._sweetAge < 0 && k.snips >= 6 && this.stage !== S_LENS) {
      this._sweetAge = 0;
      this.celebrate(BUD.x + 2 * BUD.gap, BUD.y, 28);
    }
    if (this._sweetAge >= 0) this._sweetAge += d;
  }

  busy() {
    if (this._wait > 0 || this._spin > 0 || this._drag) return true;
    return this._chew.busy || this._chew.free.length > 0;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage, k = this._chew;
    drawMouth(ctx, c, t, { saliva: k.saliva, happy: Math.min(1, k.sweet / 7) });
    if (st === S_ZOOM) { this._drawZoom(ctx, c, t); return; }
    this._drawChain(ctx, c, t, k);
    this._drawChips(ctx, c, t, st, k);
  }

  // -- the chain, the cutter, the sugars in flight -------------------------------------------

  _drawChain(ctx, c, t, k) {
    // The string is only as long as the chain that is left.
    const pts = [];
    for (let i = 0; i < Math.max(2, k.cut); i++) pts.push({ x: Chew.beadX(i), y: Chew.beadY(i) });
    drawString(ctx, c, pts, mix(c.label, c.stroke, 0.5));
    for (let i = 0; i < k.cut; i++) {
      const x = Chew.beadX(i), y = Chew.beadY(i);
      const wob = Math.sin(t * 2 + i * 0.5) * (k.chewing ? 1.6 : 0.5);
      drawBead(ctx, c, x, y + wob, 11, { live: i >= k.cut - 3 ? 0.5 : 0 });
    }
    // The cutter rides at the live end of the string - and only while there is
    // saliva to carry it, which is the whole point of the saliva-off beat.
    // The cutter rides the live end of the string, so it walks left as it eats.
    const last = Math.max(0, k.cut - 1);
    const cx = k.cut > 0 ? Chew.beadX(k.cut) - 16 : Chew.beadX(0) + 34;
    const cy = Chew.beadY(last) - 2;
    if (k.saliva) {
      drawCutter(ctx, c, cx, cy, 0.45 + 0.55 * k.jaw, t, {});
      if (k.chewing && k.cut > 0) pill(ctx, c, 'cutting', cx + 6, cy - 42, { bg: c.s5, size: 14 });
    }
    // Sugars in flight, from the cutter down to a taste bud. What comes off is
    // a PAIR of the chain's beads, so two go over together.
    for (const f of k.free) {
      const u = Math.min(1, f.age / 1.05);
      const x0 = cx + 14, y0 = cy + 6;
      const x1 = BUD.x + ((f.seed - 1) % 10) * BUD.gap, y1 = BUD.y;
      const x = x0 + (x1 - x0) * u;
      const y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 18;
      const a = u > 0.8 ? (1 - u) * 5 : 1;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, a);
      ctx.strokeStyle = mix(c.label, c.stroke, 0.5);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x + 10, y);
      ctx.stroke();
      ctx.restore();
      drawBead(ctx, c, x - 10, y, 9, { alpha: a, live: 1 - u * 0.4 });
      drawBead(ctx, c, x + 10, y, 9, { alpha: a, live: 1 - u * 0.4 });
      if (u > 0.82) sparkle(ctx, x, y, 10 * (u - 0.82) * 4, alpha(c.good, 1 - u));
    }
    drawBuds(ctx, c, BUD.x, BUD.y, BUD.gap, k.buds, t);
  }

  // -- chips and the record ----------------------------------------------------------------

  _drawChips(ctx, c, t, st, k) {
    pill(ctx, c, k.saliva ? 'saliva: ON' : 'saliva: OFF', 20, 40,
      { bg: k.saliva ? c.good : c.labelMuted, size: 15, align: 'left' });
    if (st === S_ON) pill(ctx, c, '2 min \u2192 24 s', 262, 40, { bg: c.s5, size: 14 });

    const sPer = k.sPer;
    drawRecord(ctx, c, CARD, 'the record', [
      { label: 'free maltose', text: String(k.snips), col: k.snips ? c.good : c.label },
      { label: 'on the tongue', text: k.sweet.toFixed(1), col: k.snips >= 6 ? c.good : c.label },
      { label: 'still chained', text: String(k.cut) },
      { label: 'one roti', text: ROTI_UNITS },
    ]);

    const w = WARMTH[k.temp];
    pill(ctx, c, w.label, 20, 476, { bg: c[w.col], size: 15, align: 'left' });
    if (st === S_TEMP) {
      pill(ctx, c, 'turn the warmth dial', 348, 476, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, Number.isFinite(sPer) ? `1 pair per ${sPer.toFixed(1)} s` : 'no cutting', 660, 476,
        { bg: Number.isFinite(sPer) ? c.s5 : c.bad, size: 15, align: 'right' });
    } else if (st === S_OFF) {
      pill(ctx, c, 'nothing is cut', 660, 476, { bg: c.bad, size: 15, align: 'right' });
    } else if (k.over && k.snips < BEADS / PAIR) {
      pill(ctx, c, 'swallowed', 660, 476, { bg: c.labelMuted, size: 15, align: 'right' });
    }
    const p = this._sweetAge >= 0 ? popAt(this._sweetAge, 0) : null;
    if (p) pill(ctx, c, 'sweet', BUD.x + 5 * BUD.gap, BUD.y - 38, { bg: c.good, size: 15, ...p });
  }

  // -- the zoom beat ---------------------------------------------------------------------------

  _drawZoom(ctx, c, t) {
    const k = this._chew;
    let rot = this._rot;
    if (this._spin > 0) rot += (1.5 - this._spin) * 2.4;
    drawBuds(ctx, c, BUD.x, BUD.y, BUD.gap, k.buds, t);
    // What the cutter freed: two glucose rings, the second turned round so the
    // two anomeric carbons face each other across the middle.
    const mx = 340, my = 288;
    const a = drawSugar(ctx, c, { cx: mx - 78, cy: my, s: 1.3, rot, ring: 1, kind: 'glucose' });
    const b = drawSugar(ctx, c, { cx: mx + 78, cy: my, s: 1.3, rot: rot + Math.PI, ring: 1, kind: 'glucose' });
    // The one atom that holds the two halves together, mid-way between them.
    ctx.save();
    ctx.strokeStyle = mix(c.label, c.stroke, 0.4);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.carbons[0].x, a.carbons[0].y);
    ctx.lineTo(b.carbons[0].x, b.carbons[0].y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx, my, 6, 0, Math.PI * 2);
    ctx.fillStyle = oxyCol(c);
    ctx.fill();
    ctx.restore();
    pill(ctx, c, 'two glucoses joined', 340, 476, { bg: c.s2, size: 16 });
    pill(ctx, c, 'maltose  C12H22O11', 20, 476, { bg: c.s6, size: 15, align: 'left' });
    pill(ctx, c, 'drag to turn it', 660, 476, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    drawRecord(ctx, c, CARD, 'the record', [
      { label: 'free maltose', text: String(k.snips), col: c.good },
      { label: 'on the tongue', text: k.sweet.toFixed(1), col: c.good },
    ]);
  }
}
