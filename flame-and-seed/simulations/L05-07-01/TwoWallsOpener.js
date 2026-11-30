// hand-tuned (P-105-05 part 2): the bean, its folded inner wall and the gold dots are drawn here
/**
 * TwoWallsOpener - lesson 05-07-01 opener (motif: fold-wall). A bean-shaped bag lies in the
 * courtyard. A second wall draws itself inside it, folded into fingers. Gold dots inside are pushed
 * out across the inner wall and crowd into the thin gap between the two walls; then a few rush back
 * in through one gate, where a small wheel spins.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, kv } from '../shared/OpenerKit.js';

const SY = 640, CX = 720, CY = SY - 112, RX = 230, RY = 100, GAP = 26;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const hz = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const IRX = RX - GAP, IRY = RY - GAP;
const FOLD0 = 1.6, FOLD = 1.8;                // the inner wall draws itself
const PUMP0 = 3.8, NDOT = 14;                 // dots pushed out into the gap
const BACK = 5.6, GATE = [CX + 40, CY + IRY]; // a few rush back in through the gate at the bottom

// the inner wall: an ellipse with fingers folded in from the top and the bottom
const INNER = (() => {
  const pts = [], n = 240;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI * 2;
    let x = Math.cos(a) * IRX, y = Math.sin(a) * IRY;
    const top = y < 0, k = Math.sin((x / IRX) * Math.PI * 2.5 + (top ? 0 : Math.PI));
    const finger = Math.pow(Math.max(0, k), 6) * IRY * 0.95 * (1 - Math.pow(x / IRX, 4));
    y += top ? finger : -finger;
    pts.push([x, y]);
  }
  return pts;
})();
const gapAt = (i) => { const a = (i / NDOT) * Math.PI * 2 + 0.3; return [Math.cos(a) * (RX - GAP / 2), Math.sin(a) * (RY - GAP / 2)]; };
const inAt = (i) => [(hz(i, 1) - 0.5) * IRX * 1.2, (hz(i, 2) - 0.5) * IRY * 0.6];

const film = { id: 'film', kind: 'draw', at: [CX, CY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const g = sm(cl((t - 0.3) / 0.7));
  if (g <= 0) return;
  ctx.save(); ctx.scale(g, g);
  // shadow, body, outer wall
  ctx.globalAlpha = A * 0.3; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(0, RY + 8, RX * 0.85, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * 0.55; ctx.fillStyle = tones.warm;
  ctx.beginPath(); ctx.ellipse(0, 0, RX, RY, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.strokeStyle = tones.flame; ctx.lineWidth = 7; ctx.stroke();
  // the inner wall, drawn point by point, then filled pale inside
  const f = sm(cl((t - FOLD0) / FOLD)), m = Math.floor(f * (INNER.length - 1));
  if (m > 1) {
    const fill = cl((t - FOLD0 - FOLD) / 0.5);
    if (fill > 0) {
      ctx.globalAlpha = A * 0.5 * fill; ctx.fillStyle = tones.lite;
      ctx.beginPath(); INNER.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.fill();
    }
    ctx.globalAlpha = A; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.beginPath(); for (let i = 0; i <= m; i++) { const [x, y] = INNER[i]; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  }
  // the gate and its wheel on the inner wall at the bottom
  const gx = GATE[0] - CX, gy = GATE[1] - CY - 4;
  const spin = kv([[BACK, 0], [BACK + 1.6, 9]], t);
  ctx.globalAlpha = A * cl((t - FOLD0 - FOLD) / 0.4);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(gx, gy, 14, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 3; k++) { const a = spin + k * Math.PI / 1.5; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(a) * 14, gy + Math.sin(a) * 14); ctx.stroke(); }
  // the dots: inside, then pushed out one by one into the gap; three rush back through the gate
  ctx.globalAlpha = A;
  for (let i = 0; i < NDOT; i++) {
    const appear = cl((t - FOLD0 - FOLD - 0.1) / 0.4);
    if (appear <= 0) break;
    const t0 = PUMP0 + i * 0.1, u = sm(cl((t - t0) / 0.5));
    const [ax, ay] = inAt(i), [bx, by] = gapAt(i);
    let x = ax + (bx - ax) * u, y = ay + (by - ay) * u;
    if (i < 3) {
      const v = cl((t - BACK - i * 0.35) / 0.55);
      if (v > 0) {
        const w = v < 0.5 ? sm(v * 2) : 1, z = v < 0.5 ? 0 : sm((v - 0.5) * 2);
        x = bx + (gx - bx) * w + (-40 + i * 30 - gx) * z; y = by + (gy + 14 - by) * w + (0 - gy) * z * 0.9;
      }
    }
    ball(ctx, tones, x, y, 7, 'gold', appear);
  }
  ctx.restore();
  ctx.globalAlpha = A;
} };

export class TwoWallsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A bean-shaped bag lies in the courtyard. A second, green wall '
    + 'draws itself inside it, folded into fingers. Gold dots inside are pushed out across the inner '
    + 'wall and crowd into the thin gap between the two walls. Then a few rush back in through one '
    + 'gate, and a small wheel there spins. Kabir kneels to look. The question appears: Why would a power plant need two walls?';
  static OPEN = opener({
    backdrop: '../../media/L03-05-03/open-bg.jpg',
    question: 'Why would a power plant need two walls?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 461, 1.25], [6.5, 720, 461, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring(GATE, { t0: 6.2, r: 70, tone: 'gold' }),
      ...cast('kabir-kneel-look', 'left', { t: 4.6, h: 0.42 }),
    ],
  });
}
