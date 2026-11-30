// hand-tuned (P-105-03): the burning peanut on its pin, the cup on a stand; a second peanut is eaten
/**
 * PeanutOpener - lesson 03-09-06 opener (motif: burn-peanut). A peanut on a pin burns under a cup of
 * water on a stand, and the thermometer in the cup climbs. A second peanut on the bench slides off
 * toward Kabir and is gone: eaten.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring, thermo, vessel } from '../shared/OpenerKit.js';

const S = 600, X = 680, CUP = S - 150, P2 = 960;
function nut(ctx, tones, x, y, burn) {
  ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(x - 9, y, 13, 10, 0, 0, Math.PI * 2); ctx.ellipse(x + 9, y, 13, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (burn > 0) { ctx.globalAlpha *= burn; ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.ellipse(x, y, 18, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= burn; }
}
const rig = { id: 'rig', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the stand: two legs and a ring
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X - 100, S); ctx.lineTo(X - 76, CUP); ctx.lineTo(X + 76, CUP); ctx.lineTo(X + 100, S); ctx.stroke();
  // the pin in its cork, the peanut, its flame
  ctx.fillStyle = tones.seed; ctx.fillRect(X - 16, S - 22, 32, 22);
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, S - 22); ctx.lineTo(X, S - 52); ctx.stroke();
  nut(ctx, tones, X, S - 58, kv([[2.0, 0], [5.5, 0.7]], t));
  const fl = kv([[1.4, 0], [1.8, 1], [5.4, 1], [6.0, 0]], t);
  if (fl > 0) {
    const fh = (44 + Math.sin(t * 13) * 6 + Math.sin(t * 7.3) * 4) * fl;
    ctx.fillStyle = tones.flame; ctx.beginPath(); ctx.moveTo(X - 15, S - 64); ctx.quadraticCurveTo(X - 18, S - 64 - fh * 0.6, X + Math.sin(t * 9) * 4, S - 64 - fh); ctx.quadraticCurveTo(X + 18, S - 64 - fh * 0.6, X + 15, S - 64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.ellipse(X, S - 72, 7, 14 * fl, 0, 0, Math.PI * 2); ctx.fill();
  }
  // the second peanut: on the bench, then off toward Kabir
  const a = kv([[5.0, 1], [5.8, 0]], t);
  if (a > 0) { ctx.globalAlpha = A * a; nut(ctx, tones, kv([[4.8, P2], [5.8, P2 - 420]], t), kv([[4.8, S - 12], [5.3, S - 120], [5.8, S - 60]], t), 0); ctx.globalAlpha = A; }
} };

export class PeanutOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a canteen bench a peanut on a pin is set alight under a cup of water on '
    + 'a stand. It burns with a small flame and the thermometer in the cup climbs. Then a second peanut '
    + 'on the bench flies off toward Kabir and is gone: he has eaten it. Kabir holds his hands out. '
    + 'The question appears: What did you just do with that peanut?';
  static OPEN = opener({
    backdrop: '../../media/L03-09-06/open-bg.jpg',
    question: 'What did you just do with that peanut?',
    duration: 10,
    camera: [[0,672,384,1],[1,720,440,1.35],[6.5,720,440,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...vessel('cup', [X, CUP], { w: 140, h: 120, level: 0.7, tone: 'water' }),
      ...thermo([X + 30, CUP - 12], { h: 200, level: [[2.0, 0.15], [5.4, 0.65]], mark: 0.15 }),
      rig,
      { id: 'nut-glow', kind: 'glow', front: true, at: [X, S - 80], r: 160, tone: 'warm', alpha: [[1.4, 0], [1.8, 0.8], [5.4, 0.8], [6.0, 0]] },
      ...ring([X + 30, CUP - 150], { t0: 3.8, r: 90, tone: 'warm' }),
      ...cast('kabir-hands-cupped', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
