// hand-tuned (P-105-02): the clay pot and the beads that seep out of its skin and dry away are drawn here
/**
 * MatkaOpener - lesson 02-04-03 opener (motif: seep). A clay pot sweats from every pore and its water stays cool.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, kv, ring, steam } from '../shared/OpenerKit.js';
const P = [820, 507], R = 118;
const body = (ctx) => {
  ctx.beginPath();
  ctx.moveTo(-40, -2 * R - 18);
  ctx.bezierCurveTo(-40, -2 * R + 10, -R * 1.05, -R * 1.55, -R, -R * 0.95);
  ctx.bezierCurveTo(-R * 0.95, -R * 0.2, -R * 0.45, 0, 0, 0);
  ctx.bezierCurveTo(R * 0.45, 0, R * 0.95, -R * 0.2, R, -R * 0.95);
  ctx.bezierCurveTo(R * 1.05, -R * 1.55, 40, -2 * R + 10, 40, -2 * R - 18);
  ctx.closePath();
};
const matka = { id: 'matka', kind: 'draw', at: P, draw(ctx, { t, tones }) {
  ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.25; ctx.beginPath(); ctx.ellipse(8, 0, R * 0.8, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.25;
  ctx.fillStyle = tones.warm; body(ctx); ctx.fill();
  // the skin turns cool as the water leaves it
  const cool = kv([[2.0, 0], [6.5, 0.18]], t, 0);
  const A = ctx.globalAlpha;
  ctx.fillStyle = tones.water; ctx.globalAlpha = A * cool; body(ctx); ctx.fill(); ctx.globalAlpha = A;
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; body(ctx); ctx.stroke();
  ctx.strokeStyle = tones.seed; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, -R * 1.35, R * 0.9, 12, 0, 0.1, Math.PI - 0.1); ctx.stroke();
  ctx.fillStyle = tones.seed; ctx.beginPath(); ctx.ellipse(0, -2 * R - 18, 48, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // beads: each seeps out, slides a little, and dries away
  for (let i = 0; i < 10; i++) {
    const t0 = 1.2 + i * 0.35, age = t - t0;
    if (age < 0 || age > 3.2) continue;
    const a = (hz(i, 41) - 0.5) * 2.2, rr = R * (0.55 + 0.35 * hz(i, 42));
    const x = Math.sin(a) * rr, y = -R * 0.95 + (hz(i, 43) - 0.3) * R * 0.9 + 22 * Math.min(1, age / 2);
    const g = Math.min(1, age / 0.4) * Math.min(1, (3.2 - age) / 1.2), r = 12 * g + 3;
    ctx.fillStyle = tones.water; ctx.globalAlpha = A * 0.9 * g;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = tones.lite; ctx.globalAlpha = A * 0.8 * g;
    ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.35, r * 0.25, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class MatkaOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A clay pot sits on a low stand in a cool hallway. Beads of water seep '
    + 'out of its skin, one after another, slide a little and dry away into the air. Kabir '
    + 'cups his hands toward it. The question appears: How does a leaking pot cool its water?';
  static OPEN = opener({
    backdrop: '../../media/L02-04-03/open-bg.jpg',
    question: 'How does a leaking pot cool its water?',
    duration: 10,
    camera: [[0,672,384,1],[1,800,400,1.35],[6.5,800,406,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      matka,
      ...steam([820,400], {"t0":2.4,"t1":6.4,"n":5,"rise":110,"w":220,"a":0.3}),
      ...ring([820,390], {"t0":3.2,"r":130,"tone":"water"}),
      ...cast("kabir-hands-cupped", "left", {"t":4.5,"h":0.4}),
    ],
  });
}
