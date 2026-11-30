// hand-tuned (P-105-02): the five pans and their liquids boiling dry one by one are drawn here
/**
 * BoilRaceOpener - lesson 02-04-02 opener (motif: race-boil). Five pans on a fire empty one after another, in a surprising order.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, heat, kv, ring, steam } from '../shared/OpenerKit.js';
const Y = 572;
// [x, liquid tone, the time it is dry (null: still full)]
const PANS = [[402, 'lite', 2.0], [552, 'gold', 3.0], [692, 'leaf', 3.0], [832, 'water', 4.2], [982, 'seed', null]];
const pans = { id: 'pans', kind: 'draw', at: [0, Y], draw(ctx, { t, tones }) {
  for (const [x, tone, dry] of PANS) {
    const f = dry == null ? 0.85 : kv([[0.6, 0.85], [dry, 0]], t, 0.85);
    ctx.save(); ctx.translate(x, 0); ctx.scale(1.2, 1.2);
    ctx.fillStyle = tones.dark; ctx.fillRect(50, -50, 12, 9);
    ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-54, -58); ctx.lineTo(-48, -6); ctx.quadraticCurveTo(-46, 0, -38, 0); ctx.lineTo(38, 0);
    ctx.quadraticCurveTo(46, 0, 48, -6); ctx.lineTo(54, -58); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (f > 0.01) {
      ctx.fillStyle = tones[tone]; ctx.globalAlpha *= 0.9;
      ctx.beginPath(); ctx.ellipse(0, -8 - 46 * f, 50 - 6 * (1 - f), 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha /= 0.9;
    } else {
      ctx.fillStyle = tones.smoke; ctx.globalAlpha *= 0.6;
      ctx.beginPath(); ctx.ellipse(0, -8, 40, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.6;
    }
    ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.35;
    ctx.beginPath(); ctx.ellipse(0, -58, 54, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.35;
    ctx.restore();
  }
} };
const vapour = PANS.filter((p) => p[2]).map(([x, , dry], i) => steam([x, Y - 70], { t0: 0.6 + i * 0.15, t1: dry - 0.2, n: 3, rise: 110, w: 60, a: 0.45 })[0]);

export class BoilRaceOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Five small pans stand in a row over the same fire. One by one they boil '
    + 'dry, the nearest first and the last one very late. Kabir watches. The question '
    + 'appears: Which needs the hottest flame to boil?';
  static OPEN = opener({
    backdrop: '../../media/L02-04-02/open-bg.jpg',
    question: 'Which needs the hottest flame to boil?',
    duration: 10,
    camera: [[0,672,384,1],[0.8,672,420,1.15],[6.5,672,430,1.15],[8,672,384,1]],
    night: [[0,0.5]],
    layers: [
      pans,
      ...vapour,
      ...heat([692,604], {"w":700,"t0":0.3,"h":74,"n":18,"light":300}),
      ...ring([982, Y - 50], { t0: 5.6, r: 110, tone: 'gold' }),
      ...cast("kabir-stand-watch", "left", {"t":4.5,"h":0.4}),
    ],
  });
}
