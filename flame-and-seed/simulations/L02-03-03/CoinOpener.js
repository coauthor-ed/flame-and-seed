// hand-tuned (P-105-02): the coin and the water dome that grows on it are drawn here
/**
 * CoinOpener - lesson 02-03-03 opener (motif: stack-drops). Drops pile onto a coin and make a tall, tight dome.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, drops, ring } from '../shared/OpenerKit.js';
const C = [672, 592];
const LAND = [1.75, 2.75, 3.75, 4.55];
const coin = { id: 'coin', kind: 'draw', at: C, draw(ctx, { t, tones }) {
  ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.3; ctx.beginPath(); ctx.ellipse(4, 2, 92, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.3;
  ctx.fillStyle = tones.seed; ctx.fillRect(-88, -10, 176, 10);
  ctx.beginPath(); ctx.ellipse(0, 0, 88, 16, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.ellipse(0, -10, 88, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -10, 66, 11, 0, 0, Math.PI * 2); ctx.stroke();
  // the dome: each drop that lands makes it taller, never wider than the coin
  const n = LAND.reduce((k, t0) => k + Math.min(1, Math.max(0, (t - t0) / 0.3)), 0);
  if (n <= 0) return;
  const hh = 13 * n + 4 * Math.min(1, n), ww = Math.min(82, 46 + 14 * n);
  const wob = Math.sin(t * 9) * Math.max(0, 1 - (t - LAND[Math.max(0, Math.ceil(n) - 1)]) * 2) * 3;
  ctx.fillStyle = tones.water; ctx.globalAlpha *= 0.85;
  ctx.beginPath(); ctx.moveTo(-ww, -10);
  ctx.bezierCurveTo(-ww, -10 - hh * 1.3 - wob, ww, -10 - hh * 1.3 - wob, ww, -10);
  ctx.ellipse(0, -10, ww, 10, 0, 0, Math.PI); ctx.fill();
  ctx.globalAlpha /= 0.85;
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.8;
  ctx.beginPath(); ctx.ellipse(-ww * 0.38, -10 - hh * 0.62, ww * 0.16, hh * 0.12 + 2, -0.4, 0, Math.PI * 2); ctx.fill();
} };

export class CoinOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A coin lies on a desk. Drops of water fall onto it one by one and pile '
    + 'up into a tall round dome that does not spill. Kabir looks through a lens. The '
    + 'question appears: Why do water drops hold together so tightly?';
  static OPEN = opener({
    backdrop: '../../media/L02-03-03/open-bg.jpg',
    question: 'Why do water drops hold together so tightly?',
    duration: 10,
    camera: [[0,672,384,1],[1,672,466,1.4],[6.5,672,470,1.4],[8,672,384,1]],
    night: [[0,0.1]],
    layers: [
      coin,
      ...drops([672, 560], {"times":[1.2,2.2,3.2,4.0],"xs":[-4,6,-2,4],"from":300,"tone":"water","r":15,"stay":false}),
      ...ring([672,560], {"t0":4.7,"r":110,"tone":"lite"}),
      ...cast("kabir-lens", "right", {"t":4.2,"h":0.42}),
    ],
  });
}
