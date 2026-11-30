// hand-tuned (P-105-03): water wheel under the tap, a thread over a pulley, the paperclip rising
/**
 * WheelOpener - lesson 03-08-04 opener (motif: wheel-lift). Water from a garden tap falls on the
 * vanes of a small wheel on a stand over the sink. The wheel turns, winds a thread over a pulley,
 * and a paperclip on the thread rises.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, pour, ring } from '../shared/OpenerKit.js';

const S = 590, CX = 704, CY = 432, R = 74, PX = 880, PY = 380, SPIN = [[1.5, 0], [4.6, 1]];
const rig = { id: 'rig', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const s = kv(SPIN, t), ang = -s * Math.PI * 8, clipY = 560 - 150 * s;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // stand and pulley post
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(CX - 70, S); ctx.lineTo(CX, CY); ctx.lineTo(CX + 70, S); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(PX, S); ctx.lineTo(PX, PY); ctx.stroke();
  // the thread: drum -> pulley -> clip
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(CX, CY - 14); ctx.lineTo(PX, PY - 14); ctx.arc(PX, PY, 14, -Math.PI / 2, 0); ctx.lineTo(PX + 14, clipY - 18); ctx.stroke();
  // the clip
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(PX + 4, clipY - 18, 20, 52, 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(PX + 9, clipY - 6); ctx.lineTo(PX + 9, clipY + 26); ctx.stroke();
  // the wheel: hub, rim, vanes
  ctx.save(); ctx.translate(CX, CY); ctx.rotate(ang);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 5; ctx.fillStyle = tones.gold;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.save(); ctx.rotate(a); ctx.fillRect(R - 6, -7, 30, 14); ctx.strokeRect(R - 6, -7, 30, 14); ctx.restore();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(PX, PY, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
} };

export class WheelOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Water from a garden tap falls on the vanes of a small wheel on a stand '
    + 'over the sink. The wheel turns and winds a thread that runs over a pulley, and a paperclip on '
    + 'the thread rises. When the tap stops, the wheel stops and the clip hangs high. Kabir kneels to '
    + 'look. The question appears: How can falling water lift a weight?';
  static OPEN = opener({
    backdrop: '../../media/L03-08-04/open-bg.jpg',
    question: 'How can falling water lift a weight?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,440,1.35],[6.5,700,440,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...pour('tap', [656, 288], [656, CY - R + 8], { on: [[1.2, 4.5]], tone: 'water', liquid: true }),
      rig,
      ...pour('spill', [CX - R - 10, CY + 10], [CX - R - 20, S], { on: [[1.6, 4.7]], tone: 'water', liquid: true }),
      ...ring([PX + 14, 410], { t0: 4.4, r: 70, tone: 'gold' }),
      ...cast('kabir-kneel-look', 'left', { t: 4.5, h: 0.4 }),
    ],
  });
}
