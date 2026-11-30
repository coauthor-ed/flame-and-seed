// hand-tuned (P-105-04): the lamp on its stand and the wire to the tank are drawn here
/**
 * RechargeOpener - lesson 04-06-03 opener (motif: drain-refill). A tall tank of gold energy is
 * wired to a small lamp. The tank runs down and the lamp dims. A thin stream fills the tank
 * again and the lamp shines bright.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, pour, kv } from '../shared/OpenerKit.js';

const S = 430, TX = 620, TW = 150, TH = 210, LX = 860, LY = S - 170;
const LEVEL = [[1, 0.9], [2.4, 0.9], [3.6, 0.12], [4.4, 0.12], [5.8, 0.9]];
const LIT = [[0, 1], [2.4, 1], [3.6, 0.12], [4.4, 0.12], [5.8, 1]];

const lamp = { id: 'lamp', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, lit = kv(LIT, t, 1);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // the wire: from the foot of the tank along the bench to the lamp's foot
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(TX + TW / 2, S - 24); ctx.lineTo(TX + TW / 2 + 30, S - 6);
  ctx.lineTo(LX - 40, S - 6); ctx.lineTo(LX - 10, S - 14); ctx.stroke();
  // energy running along the wire while the lamp burns
  ctx.globalAlpha = A * lit; ctx.fillStyle = tones.gold;
  for (let i = 0; i < 4; i++) {
    const u = ((t * 0.9 + i / 4) % 1);
    ctx.beginPath(); ctx.arc(TX + TW / 2 + 30 + u * (LX - 70 - TX - TW / 2), S - 6, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
  // the stand: a foot and a pole
  ctx.fillStyle = tones.glass;
  ctx.beginPath(); ctx.ellipse(LX, S - 6, 44, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(LX, S - 8); ctx.lineTo(LX, LY + 30); ctx.stroke();
  // the bulb: dark when out, gold when lit
  ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.arc(LX, LY, 28, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * (0.2 + 0.8 * lit); ctx.fillStyle = tones.gold;
  ctx.beginPath(); ctx.arc(LX, LY, 24, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * 0.7 * lit; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.arc(LX - 7, LY - 7, 8, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  ctx.fillStyle = tones.glass; ctx.fillRect(LX - 12, LY + 22, 24, 14);
} };

export class RechargeOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A tall tank of gold energy is wired to a small lamp. The tank runs down '
    + 'and the lamp dims. A thin stream fills the tank again and the lamp shines bright. Kabir folds his '
    + 'arms. The question appears: How does the seed\'s battery charge itself again?';
  static OPEN = opener({
    backdrop: '../../media/L04-06-03/open-bg.jpg',
    question: 'How does the seed\'s battery charge itself again?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 730, 310, 1.25], [6.5, 730, 316, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.4]],
    layers: [
      ...vessel('tank', [TX, S], { w: TW, h: TH, level: LEVEL, tone: 'gold' }),
      lamp,
      { id: 'lamp-glow', kind: 'glow', front: true, at: [LX, LY], r: 170, tone: 'gold',
        alpha: LIT.map(([k, v]) => [k, v * 0.9]) },
      ...pour('refill', [TX, 40], [TX, S - 30], { on: [[4.4, 5.8]], tone: 'gold', liquid: true }),
      ...ring([(TX + LX) / 2, S - 110], { t0: 6.2, r: 200, tone: 'gold' }),
      ...cast('kabir-arms-crossed', 'left', { t: 5.5, h: 0.43 }),
    ],
  });
}
