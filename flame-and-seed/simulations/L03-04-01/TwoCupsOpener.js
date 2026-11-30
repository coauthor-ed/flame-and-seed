// hand-tuned (P-105-03): the grill over one long flame, and a thermometer in each cup (kit thermo)
/**
 * TwoCupsOpener - lesson 03-04-01 opener (motif: two-cups). A cup of water and a cup of oil sit on
 * one grill over one flame. Same flame, same time; the oil's thermometer races, the water's crawls.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, heat, ring, thermo, vessel } from '../shared/OpenerKit.js';

const S = 655, G = 585, WX = 540, OX = 830;
const grill = { id: 'grill', kind: 'draw', at: [672, S], draw(ctx, { tones }) {
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const x of [-240, 240]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, G - S); ctx.stroke(); }
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-250, G - S); ctx.lineTo(250, G - S); ctx.stroke();
  ctx.lineWidth = 3;
  for (let x = -230; x <= 230; x += 46) { ctx.beginPath(); ctx.moveTo(x, G - S - 2); ctx.lineTo(x + 8, G - S + 6); ctx.stroke(); }
} };

export class TwoCupsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At night on a kitchen counter a cup of water and a cup of oil sit side by '
    + 'side on one grill over one long flame. Each has a thermometer. Both start at the same mark; '
    + 'the oil thermometer climbs fast to near the top while the water one has barely moved. Kabir '
    + 'looks glum. The question appears: Same flame, same time. Why is oil hotter?';
  static OPEN = opener({
    backdrop: '../../media/L01-03-01/open-bg.jpg',
    question: 'Same flame, same time. Why is oil hotter?',
    duration: 10,
    camera: [[0,672,384,1],[1,690,484,1.35],[6.5,690,484,1.35],[8,672,384,1]],
    night: [[0,0.55]],
    layers: [
      ...heat([672, S], { w: 440, t0: 1.2, h: 46, n: 12 }),
      grill,
      ...vessel('water', [WX, G], { w: 150, h: 140, level: 0.75, tone: 'water' }),
      ...vessel('oil', [OX, G], { w: 150, h: 140, level: 0.75, tone: 'gold' }),
      ...thermo([WX + 30, G - 20], { h: 230, level: [[1.5, 0.15], [6.0, 0.32]], mark: 0.15, id: 'thermo-w' }),
      ...thermo([OX + 30, G - 20], { h: 230, level: [[1.5, 0.15], [4.6, 0.88]], mark: 0.15, id: 'thermo-o' }),
      ...ring([OX + 30, G - 200], { t0: 4.0, r: 90, tone: 'flame' }),
      ...cast('kabir-glum', 'left', { t: 4.5, h: 0.4 }),
    ],
  });
}
