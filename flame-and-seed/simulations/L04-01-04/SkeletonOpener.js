// hand-tuned (P-105-04): the chalk zigzag and its corner dots are drawn here
/**
 * SkeletonOpener - lesson 04-01-04 opener (motif: zigzag). A chalk zigzag is drawn across the
 * blackboard; then a gold dot lights at each end and corner, one by one (six carbons).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const P = [[330, 330], [466, 250], [602, 330], [738, 250], [874, 330], [1010, 250]];
const T0 = 0.8, T1 = 3.2, DOT = 3.4, STEP = 0.3;
const board = { id: 'zigzag', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const u = Math.max(0, Math.min(1, (t - T0) / (T1 - T0))) * (P.length - 1);
  if (u > 0) {
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length; i++) {
      const f = Math.min(1, u - (i - 1));
      if (f <= 0) break;
      ctx.lineTo(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f);
    }
    ctx.stroke();
  }
  P.forEach(([x, y], i) => {
    const a = Math.max(0, Math.min(1, (t - DOT - i * STEP) / 0.2));
    if (a <= 0) return;
    const A = ctx.globalAlpha;
    ctx.globalAlpha = A * a * 0.35; ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * a; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 15 * (0.5 + 0.5 * a), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = A;
  });
} };

export class SkeletonOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A chalk zigzag is drawn from left to right across a blackboard. Then '
    + 'a gold dot lights at each end and at each corner of the zigzag, one by one, six in all. Ajji '
    + 'points at it. The question appears: How many carbons hide in this zigzag?';
  static OPEN = opener({
    backdrop: '../../media/L04-01-04/open-bg.jpg',
    question: 'How many carbons hide in this zigzag?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 330, 1.25], [6.5, 690, 336, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      board,
      ...ring([1010, 250], { t0: 5.6, r: 90, tone: 'gold' }),
      ...cast('ajji-point-explain', 'left', { t: 5.0, h: 0.43 }),
    ],
  });
}
