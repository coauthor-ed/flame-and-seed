// hand-tuned (P-105-04): the cylinder, its valve wheel, the hose and the burner are drawn here
/**
 * CylinderOpener - lesson 04-02-01 opener (motif: valve). A red gas cylinder stands on the
 * kitchen counter. Its valve wheel turns, gas hisses along the hose, and a blue flame lights on
 * the burner.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, heat, steam, zip, kv } from '../shared/OpenerKit.js';

const S = 490, CX = 560, CW = 150, CH = 230, BX = 900;
const kit = { id: 'cylinder', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const top = S - CH;
  // the hose: from the valve down the counter to the burner
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(CX + 30, top - 20); ctx.bezierCurveTo(CX + 160, top - 30, CX + 140, S - 8, BX - 70, S - 14); ctx.lineTo(BX - 40, S - 14); ctx.stroke();
  // the body: a rounded red tank with a collar
  ctx.fillStyle = tones.flame; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(CX - CW / 2, S); ctx.lineTo(CX - CW / 2, top + 50);
  ctx.quadraticCurveTo(CX - CW / 2, top, CX, top); ctx.quadraticCurveTo(CX + CW / 2, top, CX + CW / 2, top + 50);
  ctx.lineTo(CX + CW / 2, S); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.35;
  ctx.fillRect(CX - CW / 2 + 16, top + 40, 14, CH - 60); ctx.globalAlpha /= 0.35;
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  for (const y of [top + 70, S - 40]) { ctx.beginPath(); ctx.moveTo(CX - CW / 2, y); ctx.lineTo(CX + CW / 2, y); ctx.stroke(); }
  // the valve and its wheel, turning while it opens
  ctx.fillStyle = tones.glass; ctx.fillRect(CX - 12, top - 30, 24, 32); ctx.strokeRect(CX - 12, top - 30, 24, 32);
  const a = kv([[1.2, 0], [2.0, Math.PI * 1.5]], t);
  ctx.save(); ctx.translate(CX, top - 38); ctx.scale(1, 0.38); ctx.rotate(a);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = tones.gold; ctx.lineWidth = 4; ctx.stroke();
  for (let k = 0; k < 3; k++) { const q = k * 2.094; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(q) * 30, Math.sin(q) * 30); ctx.stroke(); }
  ctx.restore();
  // the burner: a dark ring on three short legs
  ctx.fillStyle = tones.dark;
  ctx.fillRect(BX - 50, S - 18, 100, 10);
  for (const dx of [-40, 0, 40]) ctx.fillRect(BX + dx - 4, S - 10, 8, 10);
} };

export class CylinderOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A red gas cylinder stands on a kitchen counter, a hose running from it '
    + 'to a burner. The valve wheel on top turns. A wisp of gas runs along the hose, and a blue flame '
    + 'lights on the burner. Kabir peers at the cylinder. The question appears: What is inside the red '
    + 'gas cylinder?';
  static OPEN = opener({
    backdrop: '../../media/L04-02-01/open-bg.jpg',
    question: 'What is inside the red gas cylinder?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 730, 384, 1.3], [6.5, 730, 390, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      kit,
      ...steam([CX + 20, S - CH - 30], { t0: 2.0, t1: 3.2, n: 3, rise: 60, w: 30, a: 0.3 }),
      ...zip('gas', [CX + 40, S - CH - 22], [BX - 40, S - 20], { t0: 2.2, dur: 1.1, bend: -40, tone: 'lite' }),
      ...heat([BX, S - 18], { w: 90, n: 6, h: 45, t0: 3.4, tone: 'water', light: 160 }),
      ...ring([CX, S - CH / 2], { t0: 5.4, r: 170, tone: 'flame' }),
      ...cast('kabir-peer', 'left', { t: 4.5, h: 0.43 }),
    ],
  });
}
