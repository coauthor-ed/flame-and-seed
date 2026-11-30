// hand-tuned (P-105-03): the pan on its stand, the shrinking ice cube; thermometer from the kit
/**
 * IceStuckOpener - lesson 03-04-02 opener (motif: stuck-zero). A pan with an ice cube sits over a
 * flame. The ice shrinks to water, and the thermometer does not move until the last of it is gone.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, heat, kv, ring, thermo } from '../shared/OpenerKit.js';

const S = 480, X = 620, P = 420, MELT = [[1.5, 0], [4.4, 1]];
const pan = { id: 'pan', kind: 'draw', at: [X, P], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, m = kv(MELT, t);
  // the stand
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const x of [-110, 110]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x * 1.15, S - P); ctx.stroke(); }
  // water from the melt
  ctx.fillStyle = tones.water; ctx.globalAlpha = A * 0.8;
  const wl = 6 + 26 * m;
  ctx.fillRect(-120, -wl, 240, wl);
  // the ice cube: shrinks and sinks a little
  const s = 1 - m;
  if (s > 0.02) {
    const w = 90 * Math.sqrt(s), h = 70 * Math.sqrt(s);
    ctx.globalAlpha = A * 0.92; ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.water; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.rect(-30 - w / 2, -h - 4, w, h); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-30 - w / 2, -h - 4); ctx.lineTo(-30 - w / 2 + 12, -h - 14); ctx.lineTo(-30 + w / 2 + 12, -h - 14); ctx.lineTo(-30 + w / 2, -h - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // the pan
  ctx.globalAlpha = A; ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-130, -46); ctx.lineTo(-120, 0); ctx.lineTo(120, 0); ctx.lineTo(130, -46);
  ctx.lineTo(122, -46); ctx.lineTo(112, -8); ctx.lineTo(-112, -8); ctx.lineTo(-122, -46); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 8; ctx.strokeStyle = tones.dark; ctx.beginPath(); ctx.moveTo(130, -38); ctx.lineTo(230, -52); ctx.stroke();
} };

export class IceStuckOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A pan with an ice cube stands over a small flame, with a thermometer '
    + 'dipped in. The flame burns and the ice shrinks into water, but the thermometer stays on its '
    + 'gold mark the whole time. Only when the ice is gone does the red column start to climb. Ajji '
    + 'watches. The question appears: Where does the heat go while ice melts?';
  static OPEN = opener({
    backdrop: '../../media/L03-04-02/open-bg.jpg',
    question: 'Where does the heat go while ice melts?',
    duration: 10,
    camera: [[0,672,384,1],[1,660,368,1.35],[6.5,660,368,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...heat([X, S], { w: 140, t0: 1.0, h: 50, n: 6 }),
      pan,
      ...thermo([X + 50, P - 16], { h: 210, level: [[1.5, 0.12], [4.4, 0.12], [5.8, 0.4]], mark: 0.12 }),
      ...ring([X + 50, P - 120], { t0: 3.2, r: 110, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.5, h: 0.44 }),
    ],
  });
}
