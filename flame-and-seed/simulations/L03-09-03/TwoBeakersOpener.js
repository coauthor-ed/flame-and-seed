// hand-tuned (P-105-03): wire first (lamp stays dark), then the salt bridge, then the current
/**
 * TwoBeakersOpener - lesson 03-09-03 opener (motif: two-beakers). Two beakers on a museum shelf: a
 * grey strip in clear liquid, a copper strip in blue. A wire with a small lamp joins the strips, but
 * the lamp stays dark. Only when a bent tube of wet salt joins the two liquids does a signal run and
 * the lamp light.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring, vessel, zip } from '../shared/OpenerKit.js';

const S = 600, LX = 470, RX = 730, W = 150, H = 190, LV = 0.7, LAMP = [600, S - 410];
const TOPL = S - 6 - (H - 18) * LV;
const rig = { id: 'rig', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  ctx.lineCap = 'round';
  for (const [x, tone] of [[LX + 30, 'glass'], [RX - 30, 'gold']]) {
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(x, S - 30); ctx.lineTo(x, S - H - 40); ctx.stroke();
    ctx.strokeStyle = tones[tone]; ctx.lineWidth = 10; ctx.stroke();
  }
  const w = kv([[1.1, 0], [1.5, 1]], t);
  ctx.globalAlpha *= w; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(LX + 30, S - H - 40); ctx.quadraticCurveTo(LX + 30, LAMP[1], LAMP[0] - 16, LAMP[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(LAMP[0] + 16, LAMP[1]); ctx.quadraticCurveTo(RX - 30, LAMP[1], RX - 30, S - H - 40); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(LAMP[0], LAMP[1] - 6, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.gold; ctx.globalAlpha *= kv([[3.4, 0], [3.8, 1]], t);
  ctx.beginPath(); ctx.arc(LAMP[0], LAMP[1] - 6, 14, 0, Math.PI * 2); ctx.fill();
} };
const bridge = { id: 'bridge', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const a = kv([[2.2, 0], [2.4, 1]], t), dy = kv([[2.4, -120], [3.0, 0]], t);
  if (a <= 0) return;
  ctx.globalAlpha *= a; ctx.lineCap = 'butt';
  const path = () => { ctx.beginPath(); ctx.moveTo(LX - 20, TOPL + 50 + dy); ctx.lineTo(LX - 20, S - H - 70 + dy); ctx.quadraticCurveTo(LX - 20, S - H - 150 + dy, (LX + RX) / 2, S - H - 150 + dy); ctx.quadraticCurveTo(RX + 20, S - H - 150 + dy, RX + 20, S - H - 70 + dy); ctx.lineTo(RX + 20, TOPL + 50 + dy); };
  path(); ctx.strokeStyle = tones.dark; ctx.lineWidth = 24; ctx.stroke();
  path(); ctx.strokeStyle = tones.lite; ctx.lineWidth = 17; ctx.stroke();
} };

export class TwoBeakersOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two beakers stand on a museum shelf: a grey strip in clear liquid and a '
    + 'copper strip in blue liquid. A wire with a small lamp joins the two strips, but the lamp stays '
    + 'dark. A bent tube of wet salt is lowered into both beakers, joining the liquids. Now a signal '
    + 'runs along the wire and the lamp lights. Ajji points. The question appears: Why did Daniell '
    + 'need two beakers?';
  static OPEN = opener({
    backdrop: '../../media/L03-09-03/open-bg.jpg',
    question: 'Why did Daniell need two beakers?',
    duration: 10,
    camera: [[0,672,384,1],[1,620,440,1.35],[6.5,620,440,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...vessel('left', [LX, S], { w: W, h: H, level: LV, tone: 'lite' }),
      ...vessel('right', [RX, S], { w: W, h: H, level: LV, tone: 'water' }),
      bridge,
      rig,
      ...zip('signal', [LX + 30, S - H - 40], [LAMP[0] - 16, LAMP[1]], { t0: 3.1, dur: 0.5, bend: -40, tone: 'gold' }),
      { id: 'lamp-glow', kind: 'glow', front: true, at: [LAMP[0], LAMP[1] - 6], r: 150, tone: 'gold', alpha: [[3.4, 0], [3.8, 0.9]] },
      ...ring([(LX + RX) / 2, S - H - 150], { t0: 3.0, r: 80, tone: 'gold' }),
      ...cast('ajji-point-explain', 'left', { t: 4.5, h: 0.44 }),
    ],
  });
}
