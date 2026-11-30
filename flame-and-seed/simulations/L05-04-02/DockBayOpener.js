// hand-tuned (P-105-05): the folded protein, its pocket and the three pieces are drawn here
/**
 * DockBayOpener - lesson 05-04-02 opener (motif: fit-and-cut). A big folded blob sits on the pier
 * with a pocket in its top. A round piece and a square piece drift in and bounce out. A two-bead
 * piece fits the pocket; the pocket closes on it, a spark, and the two beads part.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod, kv } from '../shared/OpenerKit.js';

const SY = 610, BX = 720;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

const scene = { id: 'enzyme', kind: 'draw', at: [BX, SY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, close = sm(cl((t - 3.6) / 0.4)) * (1 - sm(cl((t - 4.4) / 0.5)));
  const pw = 46 - 16 * close;   // pocket half-width
  // the blob: a lumpy body with a pocket at the top middle
  ctx.globalAlpha = A * 0.25; ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(0, -4, 170, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.fillStyle = tones.leaf;
  ctx.beginPath();
  ctx.moveTo(-pw, -230);
  ctx.bezierCurveTo(-120, -260, -200, -190, -175, -110);
  ctx.bezierCurveTo(-200, -40, -150, 0, -60, 0);
  ctx.lineTo(60, 0);
  ctx.bezierCurveTo(150, 0, 205, -50, 180, -120);
  ctx.bezierCurveTo(200, -200, 120, -255, pw, -230);
  ctx.lineTo(pw * 0.7, -160); ctx.quadraticCurveTo(0, -140, -pw * 0.7, -160); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.globalAlpha = A * 0.35; ctx.lineWidth = 5; ctx.stroke();
  // folds drawn on the body
  ctx.strokeStyle = tones.lite; ctx.globalAlpha = A * 0.35; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [x, y, w] of [[-100, -120, 50], [90, -90, 60], [-40, -60, 70]]) {
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x, y - 20, x + w / 2, y); ctx.stroke();
  }
  ctx.globalAlpha = A;
  // the round piece and the square piece: in, knock, out
  const rx = kv([[1.0, -330], [1.8, -40], [2.6, -360]], t), ry = kv([[1.0, -360], [1.8, -260], [2.6, -380]], t);
  if (t > 0.8 && t < 2.8) ball(ctx, tones, rx, ry, 30, 'water', cl((t - 0.8) / 0.3) * (1 - cl((t - 2.5) / 0.3)));
  const qx = kv([[1.8, 330], [2.5, 30], [3.2, 360]], t), qy = kv([[1.8, -360], [2.5, -265], [3.2, -380]], t);
  if (t > 1.6 && t < 3.4) {
    ctx.globalAlpha = A * cl((t - 1.6) / 0.3) * (1 - cl((t - 3.1) / 0.3)); ctx.fillStyle = tones.warm;
    ctx.save(); ctx.translate(qx, qy); ctx.rotate(t * 0.8); ctx.fillRect(-26, -26, 52, 52); ctx.restore();
    ctx.globalAlpha = A;
  }
  // the right piece: two gold beads that settle in the pocket, then part
  const part = sm(cl((t - 4.3) / 0.9));
  const py = kv([[2.8, -400], [3.5, -185]], t) - part * 90;
  const px = kv([[2.8, 140], [3.5, 0]], t);
  if (t > 2.6) {
    const a = cl((t - 2.6) / 0.3), d = 22 + part * 90;
    rod(ctx, tones, px - d, py, px + d, py, 7, 'lite', a * (1 - cl((t - 4.0) / 0.2)));
    ball(ctx, tones, px - d, py, 20, 'gold', a);
    ball(ctx, tones, px + d, py, 20, 'gold', a);
  }
  // the spark
  const sp = cl((t - 3.95) / 0.15) * (1 - cl((t - 4.15) / 0.35));
  if (sp > 0) {
    ctx.globalAlpha = A * sp; ctx.strokeStyle = tones.gold; ctx.lineWidth = 5;
    for (let k = 0; k < 8; k++) { const a = k * 0.785; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14, -185 + Math.sin(a) * 14); ctx.lineTo(Math.cos(a) * 40, -185 + Math.sin(a) * 40); ctx.stroke(); }
  }
  ctx.globalAlpha = A;
} };

export class DockBayOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A big green folded blob sits on the pier with a pocket in its top. '
    + 'A round blue piece and a square warm piece drift in, knock on it and bounce away. A piece '
    + 'of two gold beads drifts in and fits the pocket. The pocket closes on it, a spark, and the '
    + 'two beads come apart. Ajji points. The question appears: What is a protein with a pocket called?';
  static OPEN = opener({
    backdrop: '../../media/L05-04-02/open-bg.jpg',
    question: 'What is a protein with a pocket called?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 410, 1.2], [6.5, 720, 414, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      scene,
      ...ring([BX, SY - 230], { t0: 5.6, r: 120, tone: 'gold' }),
      ...cast('ajji-point-explain', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
