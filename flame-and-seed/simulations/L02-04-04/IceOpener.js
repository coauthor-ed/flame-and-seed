// hand-tuned (P-105-02): the ice cube drops in, bobs and floats with a part above the water
/**
 * IceOpener - lesson 02-04-04 opener (motif: float). A cube of ice bobs high in a glass of water.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring, vessel } from '../shared/OpenerKit.js';
const G = [672, 680], S = 60;
const SURF = G[1] - 6 - (230 - 18) * 0.81;   // the water line after the cube is in
const cube = { id: 'ice', kind: 'draw', at: [G[0], 0], draw(ctx, { t, tones }) {
  if (t < 1.5) return;
  const fall = Math.min(1, (t - 1.5) / 0.45);
  const rest = SURF - S * 0.12;                // the top tenth stays above the water
  const after = Math.max(0, t - 1.95);
  const y = t < 1.95 ? lerpY(300, rest + 26, fall * fall) : rest + 26 * Math.exp(-after * 2.2) * Math.cos(after * 7);
  const rot = 0.25 * Math.exp(-after * 1.5) * Math.cos(after * 5);
  const A = ctx.globalAlpha;
  ctx.translate(-4, y + S / 2); ctx.rotate(rot);
  ctx.fillStyle = tones.lite; ctx.globalAlpha = A * 0.85;
  ctx.beginPath(); ctx.roundRect(-S / 2, -S / 2, S, S, 8); ctx.fill();
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 4; ctx.globalAlpha = A; ctx.stroke();
  ctx.strokeStyle = tones.lite; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-S / 2 + 10, -S / 2 + 12); ctx.lineTo(-S / 2 + 26, -S / 2 + 12); ctx.stroke();
} };
const lerpY = (a, b, u) => a + (b - a) * u;
// the water drawn again over the cube's lower part, so nine tenths of it sits under the surface
const over = { id: 'water-over', kind: 'draw', at: [G[0], 0], draw(ctx, { t, tones }) {
  if (t < 1.9) return;
  const lvl = G[1] - 6 - (230 - 18) * kv([[1.95, 0.75], [2.3, 0.81]], t);
  ctx.fillStyle = tones.water; ctx.globalAlpha *= 0.55;
  ctx.fillRect(-100 + 6, lvl, 200 - 12, G[1] - 6 - lvl);
} };

export class IceOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. An ice cube drops into a glass of water. It bobs and floats with part of '
    + 'it above the surface. Kabir peers at it. The question appears: Why does ice float on '
    + 'water?';
  static OPEN = opener({
    backdrop: '../../media/L02-04-04/open-bg.jpg',
    question: 'Why does ice float on water?',
    duration: 10,
    camera: [[0,672,384,1],[1,672,450,1.4],[6.5,672,456,1.4],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...vessel("glass", [672,680], {"w":200,"h":230,"level":[[1.95,0.75],[2.3,0.81]],"tone":"water"}),
      cube,
      over,
      ...ring([668,502], {"t0":1.95,"r":90,"tone":"lite"}),
      ...cast("kabir-peer", "right", {"t":4,"h":0.42}),
    ],
  });
}
