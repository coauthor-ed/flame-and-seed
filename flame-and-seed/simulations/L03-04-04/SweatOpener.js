// hand-tuned (P-105-03): the sun-hot stone and its glow, cooled a step by each drop, is drawn here
/**
 * SweatOpener - lesson 03-04-04 opener (motif: cool-drop). A stone bakes in the sun and glows hot.
 * Three drops of water land on it; each hisses away as steam, and the stone's glow drops a step.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, drops, kv, ring, steam, sun } from '../shared/OpenerKit.js';

const S = 600, X = 700, TIMES = [1.5, 2.5, 3.5];
const HOT = [[0, 0.35], [1.2, 1], [1.75, 1], [1.95, 0.7], [2.75, 0.7], [2.95, 0.42], [3.75, 0.42], [3.95, 0.16]];
const stone = { id: 'stone', kind: 'draw', at: [X, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, h = kv(HOT, t);
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.3; ctx.beginPath(); ctx.ellipse(0, 4, 150, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.fillStyle = tones.smoke; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-140, 0); ctx.quadraticCurveTo(-150, -44, -70, -52); ctx.quadraticCurveTo(30, -62, 120, -44);
  ctx.quadraticCurveTo(156, -30, 140, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  // the heat in it: a warm glow on its face, brighter when hotter
  ctx.fillStyle = tones.flame; ctx.globalAlpha = A * 0.75 * h;
  ctx.beginPath(); ctx.ellipse(0, -30, 110 * (0.5 + 0.5 * h), 18 + 6 * h, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.gold; ctx.globalAlpha = A * 0.8 * h * h;
  ctx.beginPath(); ctx.ellipse(0, -32, 60 * h, 9 * h, 0, 0, Math.PI * 2); ctx.fill();
  // heat shimmer above while it is hot
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 3; ctx.globalAlpha = A * 0.5 * h;
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    for (let y = 0; y < 70; y += 6) ctx.lineTo(k * 60 + Math.sin(y * 0.15 + t * 6 + k) * 6, -70 - y);
    ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class SweatOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A stone lies on a lawn under a hot orange sun and glows hot. A drop of '
    + 'water lands on it and hisses away as steam, and the glow dims a step. A second and a third '
    + 'drop do the same, until the stone is almost cool. Kabir stands in the sun, hands on hips. '
    + 'The question appears: Why are we not cooked by our own heat?';
  static OPEN = opener({
    backdrop: '../../media/L03-04-04/open-bg.jpg',
    question: 'Why are we not cooked by our own heat?',
    duration: 10,
    camera: [[0,672,384,1],[1,720,470,1.35],[6.5,720,470,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...sun([[0, 420, 140], [8, 520, 120]], { r: 260, tone: 'gold', alpha: 0.6 }),
      stone,
      ...drops([X, S - 50], { times: TIMES, xs: [-50, 10, 60], from: 260, tone: 'water', r: 14, stay: false }),
      ...TIMES.flatMap((t0, i) => steam([X + [-50, 10, 60][i], S - 56], { t0: t0 + 0.4, t1: t0 + 1.2, n: 3, rise: 110, w: 50, a: 0.55 })
        .map((L) => ({ ...L, id: L.id + '-' + i }))),
      ...ring([X, S - 40], { t0: 4.1, r: 140, tone: 'water' }),
      ...cast('kabir-hands-hips', 'left', { t: 4.0, h: 0.42 }),
    ],
  });
}
