// hand-tuned (P-105-03): the cloth, the turmeric stain, the soap bar, the water mug
/**
 * TurmericOpener - lesson 03-07-01 opener (motif: colour-flip). A cloth with a yellow turmeric stain
 * lies on a washing stone. A bar of soap rubs it and the stain turns red. A splash of water and it
 * turns yellow again.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, foam, kv, pour, ring } from '../shared/OpenerKit.js';

const S = 430, X = 640, RED = [[1.9, 0], [2.5, 1], [3.9, 1], [4.6, 0]];
const cloth = { id: 'cloth', kind: 'draw', at: [X, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.glass; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-170, 0); ctx.lineTo(160, -4); ctx.lineTo(130, -62); ctx.lineTo(-136, -58); ctx.closePath(); ctx.fill(); ctx.stroke();
  // the wet patch after the water
  ctx.fillStyle = tones.water; ctx.globalAlpha = A * 0.18 * kv([[3.8, 0], [4.3, 1]], t);
  ctx.beginPath(); ctx.ellipse(0, -30, 90, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  // the stain: yellow, with red over it as the soap acts
  const blot = () => { ctx.beginPath(); ctx.ellipse(-6, -30, 58, 17, -0.05, 0, Math.PI * 2); ctx.ellipse(30, -26, 26, 10, 0.2, 0, Math.PI * 2); ctx.fill(); };
  ctx.fillStyle = tones.gold; ctx.globalAlpha = A * 0.9; blot();
  ctx.fillStyle = tones.flame; ctx.globalAlpha = A * 0.95 * kv(RED, t); blot();
  ctx.globalAlpha = A;
} };
const soap = { id: 'soap', kind: 'draw', at: [X, S], draw(ctx, { t, tones }) {
  const x = kv([[1.0, 330], [1.7, 10], [2.5, 10], [3.1, 330]], t) + (t > 1.7 && t < 2.5 ? Math.sin(t * 22) * 16 : 0);
  const a = kv([[0.9, 0], [1.1, 1], [3.0, 1], [3.2, 0]], t);
  if (a <= 0) return;
  ctx.globalAlpha *= a; ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x - 40, -66, 80, 34, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.5; ctx.fillRect(x - 28, -60, 40, 6);
} };
const mug = { id: 'mug', kind: 'draw', at: [X + 70, S - 250], draw(ctx, { t, tones }) {
  const a = kv([[3.0, 0], [3.3, 1], [4.4, 1], [4.8, 0]], t);
  if (a <= 0) return;
  ctx.globalAlpha *= a; ctx.rotate(kv([[3.3, 0], [3.6, -1.9], [4.2, -1.9], [4.5, 0]], t));
  ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-34, -40); ctx.lineTo(34, -40); ctx.lineTo(28, 36); ctx.lineTo(-28, 36); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(40, 0, 18, -1.3, 1.3); ctx.stroke();
} };

export class TurmericOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A white cloth with a yellow turmeric stain lies on a washing stone. A '
    + 'bar of soap rubs the stain and it turns bright red. A mug of plain water splashes over it and '
    + 'the stain turns yellow again. Kabir shrugs. The question appears: Why did the yellow stain '
    + 'turn red?';
  static OPEN = opener({
    backdrop: '../../media/L03-07-01/open-bg.jpg',
    question: 'Why did the yellow stain turn red?',
    duration: 10,
    camera: [[0,672,384,1],[1,690,318,1.35],[6.5,690,318,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      cloth,
      ...foam([X - 6, S - 34], { t0: 1.9, grow: 0.6, w: 90, up: 12, n: 12, fade: 3.5 }),
      soap,
      ...pour('water', [X + 32, S - 232], [X, S - 34], { on: [[3.6, 4.2]], tone: 'water', liquid: true }),
      mug,
      ...ring([X - 6, S - 30], { t0: 2.6, r: 110, tone: 'flame' }),
      ...cast('kabir-shrug', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
