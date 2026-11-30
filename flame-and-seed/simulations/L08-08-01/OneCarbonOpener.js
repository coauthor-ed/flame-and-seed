// hand-tuned (P-105-08): one gold atom rises from the lamp flame and visits a leaf, a grain and a cloud before coming back
/**
 * OneCarbonOpener - lesson 08-08-01 opener (motif: atom-journey). At dusk a lamp flame burns on the
 * ground. One gold atom rises out of the flame on a thread of smoke. It drifts to a faint leaf, which
 * turns green round it; then to a faint grain of rice, which fills in; then up to a faint cloud; and
 * then it drifts back down toward the flame.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, flame } from '../shared/OpenerKit.js';

const SY = 655, F = [672, SY - 30], STOP = [[460, SY - 300], [672, SY - 410], [884, SY - 300]];
const T = [1.4, 2.4, 3.4, 4.4, 5.4];   // leave flame, reach leaf, grain, cloud, back toward flame
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function ghost(ctx, tones, k, x, y, on) {
  ctx.lineWidth = 4; ctx.strokeStyle = tones.lite; ctx.globalAlpha *= 0.4 + 0.6 * on;
  if (k === 0) { ctx.fillStyle = tones.leaf; ctx.beginPath(); ctx.ellipse(x, y, 58, 28, -0.4, 0, Math.PI * 2); if (on > 0) { ctx.save(); ctx.globalAlpha *= on; ctx.fill(); ctx.restore(); } ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 50, y + 22); ctx.lineTo(x + 50, y - 22); ctx.stroke(); }
  if (k === 1) { ctx.fillStyle = tones.seed; ctx.beginPath(); ctx.ellipse(x, y, 22, 44, 0.3, 0, Math.PI * 2); if (on > 0) { ctx.save(); ctx.globalAlpha *= on; ctx.fill(); ctx.restore(); } ctx.stroke(); }
  if (k === 2) { ctx.fillStyle = tones.lite; ctx.beginPath(); for (const [dx, dy, r] of [[-44, 8, 30], [0, -10, 40], [44, 8, 30]]) { ctx.moveTo(x + dx + r, y + dy); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); } if (on > 0) { ctx.save(); ctx.globalAlpha *= on * 0.8; ctx.fill(); ctx.restore(); } ctx.stroke(); }
  ctx.globalAlpha /= 0.4 + 0.6 * on;
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.6) / 0.6));
  STOP.forEach(([x, y], k) => { ctx.globalAlpha = A * seen; ghost(ctx, tones, k, x, y, sm(cl((t - T[k + 1] + 0.2) / 0.4))); });
  // the atom: hop from stop to stop
  const pts = [F, ...STOP, [F[0] + 40, F[1] - 120]];
  let p = pts[0];
  for (let k = 0; k < 4; k++) { const u = sm(cl((t - T[k]) / (T[k + 1] - T[k] - 0.2))); if (t >= T[k]) p = [lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u) - Math.sin(Math.PI * u) * 40]; }
  const a = cl((t - 1.0) / 0.4);
  if (a > 0) {
    ctx.globalAlpha = A * a * 0.35; ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(p[0], p[1], 30, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * a; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p[0], p[1], 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class OneCarbonOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At dusk a small flame burns on the ground. One gold atom rises out of '
    + 'the flame. It drifts to a faint leaf, which turns green round it; then to a faint grain of rice, '
    + 'which fills in; then up to a faint cloud, which fills in too; then it drifts back down toward the '
    + 'flame. Ajji watches. The question appears: Where has this carbon atom been before?';
  static OPEN = opener({
    backdrop: '../../media/L01-03-01/open-bg.jpg',
    question: 'Where has this carbon atom been before?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 420, 1.15], [6.5, 672, 420, 1.15], [8, 672, 384, 1]],
    night: [[0, 0.55]],
    layers: [
      ...flame([672, SY], { t0: 0.4, h: 85 }),
      film,
      ...ring([672, SY - 330], { t0: 6.0, r: 280, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
