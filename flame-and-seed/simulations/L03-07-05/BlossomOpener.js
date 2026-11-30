// hand-tuned (P-105-03): two glasses under lemon halves, each with a sourness gauge
/**
 * BlossomOpener - lesson 03-07-05 opener (motif: hold-steady). Lemon drops fall, one by one, into a
 * glass of plain water and a glass of blood-red liquid. The plain water's sourness pointer drops a
 * step with every drop. The red one's pointer does not move.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, drops, kv, ring, vessel } from '../shared/OpenerKit.js';

const S = 524, PX = 540, BX = 830, W = 130, H = 170, LV = 0.6, T = [1.6, 2.6, 3.6];
const TOPL = S - 6 - (H - 18) * LV;
function gauge(x, keys) {
  return { id: 'gauge-' + x, kind: 'draw', at: [x + W / 2 + 34, S], draw(ctx, { t, tones }) {
    const h = 150, v = kv(keys, t);
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.fillRect(-9, -h - 10, 18, h); ctx.strokeRect(-9, -h - 10, 18, h);
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-9, -10 - h * i / 5); ctx.lineTo(0, -10 - h * i / 5); ctx.stroke(); }
    const y = -10 - h * v;
    ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.moveTo(-14, y); ctx.lineTo(-34, y - 12); ctx.lineTo(-34, y + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  } };
}
// a dropper of lemon juice over each glass: its bulb squeezes at each drop
function dropper(x) {
  return { id: 'dropper-' + x, kind: 'draw', at: [x, S - 268], draw(ctx, { t, tones }) {
    ctx.globalAlpha *= kv([[0.5, 0], [0.9, 1]], t);
    const sq = T.reduce((m, t0) => Math.max(m, 1 - Math.min(1, Math.abs(t - t0 + 0.1) / 0.18)), 0);
    ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-9, -70); ctx.lineTo(9, -70); ctx.lineTo(6, -8); ctx.lineTo(0, 0); ctx.lineTo(-6, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tones.gold; ctx.fillRect(-6, -40, 12, 30);
    ctx.fillStyle = tones.flame; ctx.beginPath(); ctx.ellipse(0, -92, 17 - 5 * sq, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } };
}
const fall = [[0, 0.8]];
T.forEach((t0, i) => { fall.push([t0 + 0.5, 0.8 - 0.2 * i], [t0 + 0.75, 0.6 - 0.2 * i]); });

export class BlossomOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a clinic desk stand a glass of plain water and a glass of blood-red '
    + 'liquid, each with a gauge beside it. Lemon juice drips into both from two droppers, one at a time. The plain '
    + 'water\'s pointer drops a step with every drop. The red glass\'s pointer does not move at all. '
    + 'Ajji watches. The question appears: Why is blood still safe after nimbu pani?';
  static OPEN = opener({
    backdrop: '../../media/L03-07-05/open-bg.jpg',
    question: 'Why is blood still safe after nimbu pani?',
    duration: 10,
    camera: [[0,672,384,1],[1,720,418,1.35],[6.5,720,418,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...vessel('plain', [PX, S], { w: W, h: H, level: LV, tone: 'water' }),
      ...vessel('blood', [BX, S], { w: W, h: H, level: LV, tone: 'flame' }),
      dropper(PX),
      dropper(BX),
      ...drops([PX, TOPL], { times: T, xs: [0, 0, 0], from: TOPL - (S - 272), r: 10, tone: 'gold', stay: false }).map((L) => ({ ...L, id: 'p' + L.id })),
      ...drops([BX, TOPL], { times: T, xs: [0, 0, 0], from: TOPL - (S - 272), r: 10, tone: 'gold', stay: false }).map((L) => ({ ...L, id: 'b' + L.id })),
      gauge(PX, fall),
      gauge(BX, 0.8),
      ...ring([BX + W / 2 + 34, S - 130], { t0: 4.3, r: 90, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.5, h: 0.44 }),
    ],
  });
}
