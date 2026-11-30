// hand-tuned (P-105-03): a drawn battery, a bare wire across it glowing, the idle fan motor
/**
 * ShortOpener - lesson 03-09-05 opener (motif: work-or-heat). A battery on a hostel desk at night,
 * wired to a small fan motor. A bare wire also joins its two ends. The wire glows orange and hot
 * and shimmers, while the motor's fan does not turn at all.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring, steam } from '../shared/OpenerKit.js';

const S = 600, BX = 640, MX = 1000, HOT = [[2.0, 0], [3.6, 1]];
const loopPath = (ctx) => { ctx.beginPath(); ctx.moveTo(BX + 92, S - 34); ctx.bezierCurveTo(BX + 200, S - 40, BX + 260, S - 4, BX + 180, S - 4); ctx.lineTo(BX - 80, S - 4); ctx.bezierCurveTo(BX - 130, S - 4, BX - 120, S - 34, BX - 86, S - 34); };
const kit = { id: 'kit', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, h = kv(HOT, t);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // the leads to the motor (insulated)
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(BX + 180, S - 4); ctx.quadraticCurveTo(MX - 120, S + 10, MX - 50, S - 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(BX + 92, S - 34); ctx.quadraticCurveTo(MX - 140, S - 90, MX - 50, S - 50); ctx.stroke();
  // the battery
  ctx.fillStyle = tones.water; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(BX - 86, S - 66, 172, 62, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.gold; ctx.fillRect(BX + 30, S - 62, 44, 54);
  ctx.fillStyle = tones.glass; ctx.fillRect(BX + 86, S - 46, 10, 22);
  // the bare wire: steel, then glowing
  loopPath(ctx); ctx.strokeStyle = tones.glass; ctx.lineWidth = 6; ctx.stroke();
  ctx.globalAlpha = A * h; ctx.strokeStyle = tones.flame; ctx.lineWidth = 7; ctx.stroke();
  ctx.globalAlpha = A * h * 0.6; ctx.strokeStyle = tones.gold; ctx.lineWidth = 3; ctx.stroke();
  ctx.globalAlpha = A;
  // the motor and its still fan
  ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(MX - 50, S - 80, 90, 76, 10); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(MX - 5, S - 80); ctx.lineTo(MX - 5, S - 120); ctx.stroke();
  ctx.fillStyle = tones.water;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(MX - 5 + s * 46, S - 124, 44, 12, s * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
} };

export class ShortOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At night on a hostel desk a battery is wired to a small fan motor. A bare '
    + 'wire also runs from one end of the battery to the other. The bare wire glows orange and hot and '
    + 'the air above it shimmers, while the motor\'s fan does not turn at all. Kabir works with his '
    + 'hands. The question appears: Where does a battery\'s fall go if nothing works?';
  static OPEN = opener({
    backdrop: '../../media/L03-09-05/open-bg.jpg',
    question: 'Where does a battery\'s fall go if nothing works?',
    duration: 10,
    camera: [[0,672,384,1],[1,780,470,1.35],[6.5,780,470,1.35],[8,672,384,1]],
    night: [[0,0.55]],
    layers: [
      kit,
      { id: 'wire-glow', kind: 'glow', front: true, at: [BX + 60, S - 10], r: 220, tone: 'flame', alpha: [[2.0, 0], [3.6, 0.8]] },
      ...steam([BX + 60, S - 14], { t0: 3.0, t1: 9.5, n: 6, w: 240, rise: 110, a: 0.3 }),
      ...ring([MX - 5, S - 100], { t0: 4.4, r: 100, tone: 'gold' }),
      ...cast('kabir-hands-busy', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
