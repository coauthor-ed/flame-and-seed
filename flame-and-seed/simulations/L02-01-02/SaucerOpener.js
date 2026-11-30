// hand-tuned (P-105-02): the saucer, its water thinning away, and the salt cubes are drawn here
/**
 * SaucerOpener - lesson 02-01-02 opener (motif: evaporate). The water in the saucer thins away and tiny cubes are left behind.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, kv, ring, steam, sun } from '../shared/OpenerKit.js';
const CUBES = [[3.0, -52, 0], [3.4, 18, 4], [3.8, -14, -6], [4.2, 46, -2], [4.6, -34, 6], [5.0, 4, -12]];
const saucer = { id: 'saucer', kind: 'draw', at: [740, 490], draw(ctx, { t, tones }) {
  // the saucer: a shallow dish seen a little from above
  ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.25;
  ctx.beginPath(); ctx.ellipse(0, 4, 150, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha /= 0.25;
  ctx.fillStyle = tones.glass;
  ctx.beginPath(); ctx.ellipse(0, -10, 146, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(0, -14, 118, 20, 0, 0, Math.PI * 2); ctx.fill();
  // the salty water: it thins away while the wisps rise
  const f = kv([[1.8, 1], [5.4, 0]], t, 1);
  if (f > 0.01) {
    ctx.fillStyle = tones.water; ctx.globalAlpha *= 0.75 * Math.min(1, f * 2.5);
    ctx.beginPath(); ctx.ellipse(0, -14, 110 * (0.35 + 0.65 * f), 17 * (0.35 + 0.65 * f), 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha /= 0.75 * Math.min(1, f * 2.5);
  }
  // the cubes, one by one: a top face and a side face each
  CUBES.forEach(([t0, x, y], i) => {
    const g = kv([[t0, 0], [t0 + 0.5, 1]], t, 0);
    if (g <= 0.01) return;
    const s = (10 + 4 * hz(i, 5)) * g, cx = x, cy = -14 + y;
    ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.45;
    ctx.fillRect(cx - s + 3, cy - s + 3, s * 2, s * 2);
    ctx.globalAlpha /= 0.45;
    ctx.fillStyle = tones.lite; ctx.fillRect(cx - s, cy - s, s * 2, s * 2);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 2; ctx.strokeRect(cx - s, cy - s, s * 2, s * 2);
    ctx.beginPath(); ctx.moveTo(cx - s, cy - s); ctx.lineTo(cx - s * 0.5, cy - s * 1.5); ctx.lineTo(cx + s * 1.5, cy - s * 1.5);
    ctx.lineTo(cx + s * 1.5, cy + s * 0.5); ctx.lineTo(cx + s, cy + s); ctx.moveTo(cx + s, cy - s); ctx.lineTo(cx + s * 1.5, cy - s * 1.5); ctx.stroke();
  });
} };

export class SaucerOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A saucer of salty water sits on a sunny windowsill. Wisps of water rise, '
    + 'the water shrinks away, and small white cubes appear in the saucer, one by one. Kabir '
    + 'kneels and looks closely. The question appears: Why does salt grow into little cubes?';
  static OPEN = opener({
    backdrop: '../../media/L02-01-02/open-bg.jpg',
    question: 'Why does salt grow into little cubes?',
    duration: 10,
    camera: [[0,672,384,1],[1,740,420,1.35],[6.5,740,430,1.4],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      saucer,
      ...sun([[0.5,520,330],[7.5,820,350]], {"r":240,"alpha":0.5}),
      ...steam([740,470], {"t0":1.8,"t1":5.2,"n":6,"rise":130,"w":220,"a":0.45}),
      ...ring([740,474], {"t0":5.2,"r":110,"tone":"gold"}),
      ...cast("kabir-kneel-look", "left", {"t":5.5,"h":0.4}),
    ],
  });
}
