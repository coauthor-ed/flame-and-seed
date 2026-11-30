// hand-tuned (P-105-03): the jug, the ink drop and its random-walk spread are drawn here
/**
 * DriftOpener - lesson 03-05-03 opener (motif: drift). One ink drop falls into a still jug of clear
 * water. With no stirring its specks wander, each on its own zigzag, until the jug is evenly pale.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, kv, ring } from '../shared/OpenerKit.js';

const S = 640, X = 672, W = 210, H = 270, LVL = S - H + 40, DROP = 1.2, IN = 1.75;
// a speck's place at time t: a fixed zigzag of up to 24 steps, folded at the jug walls
function walk(i, t) {
  let x = 0, y = 0;
  const steps = Math.max(0, Math.min(24, (t - IN) * 7));
  for (let k = 0; k < Math.floor(steps); k++) { x += (hz(i, k) - 0.5) * 34; y += (hz(i, k + 50) - 0.5) * 34; }
  const f = steps - Math.floor(steps), k = Math.floor(steps);
  x += (hz(i, k) - 0.5) * 34 * f; y += (hz(i, k + 50) - 0.5) * 34 * f;
  // stay inside the water (fold at the walls)
  const hw = W / 2 - 16, top = -H + 94, bot = 30;
  const fold = (v, a, b) => { const span = b - a; let u = ((v - a) % (2 * span) + 2 * span) % (2 * span); return a + (u > span ? 2 * span - u : u); };
  return [fold(x, -hw, hw), fold(-H + 104 + y, top, bot)];
}
const jug = { id: 'jug', kind: 'draw', at: [X, S - 40], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the water: faint at first, evenly pale blue at the end
  ctx.fillStyle = tones.water; ctx.globalAlpha = A * kv([[2.5, 0.12], [6.0, 0.42]], t);
  ctx.fillRect(-W / 2 + 6, LVL - (S - 40), W - 12, S - 40 - LVL + 34);
  // the specks: tight at the entry point, wandering out
  if (t > IN) {
    ctx.fillStyle = tones.water;
    for (let i = 0; i < 70; i++) {
      const [x, y] = walk(i, t);
      ctx.globalAlpha = A * kv([[IN, 0.95], [6.0, 0.35]], t);
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    }
  }
  // the falling drop
  if (t > DROP && t < IN) {
    ctx.globalAlpha = A; ctx.fillStyle = tones.water;
    const y = kv([[DROP, -H - 80], [IN, LVL - (S - 40) + 6, 'in']], t);
    ctx.beginPath(); ctx.arc(0, y, 13, 0, Math.PI * 2); ctx.fill();
  }
  // the jug: a glass body with a spout and handle
  ctx.globalAlpha = A; ctx.strokeStyle = tones.glass; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-W / 2 - 22, -H + 40); ctx.lineTo(-W / 2, -H + 64); ctx.lineTo(-W / 2, 28); ctx.quadraticCurveTo(-W / 2, 40, -W / 2 + 12, 40);
  ctx.lineTo(W / 2 - 12, 40); ctx.quadraticCurveTo(W / 2, 40, W / 2, 28); ctx.lineTo(W / 2, -H + 40); ctx.stroke();
  ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(W / 2, -H + 80); ctx.bezierCurveTo(W / 2 + 70, -H + 80, W / 2 + 70, -60, W / 2, -40); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha = A * 0.3; ctx.fillRect(-W / 2 + 16, -H + 80, 12, H - 100);
  ctx.globalAlpha = A;
} };

export class DriftOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A glass jug of clear, still water stands in a sunny courtyard. One drop '
    + 'of blue ink falls in. Nobody stirs, yet its specks wander out in zigzags, one by one, until '
    + 'the whole jug is evenly pale blue. Kabir watches. The question appears: What carried the '
    + 'smell across the room?';
  static OPEN = opener({
    backdrop: '../../media/L03-05-03/open-bg.jpg',
    question: 'What carried the smell across the room?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,470,1.4],[6.5,700,470,1.4],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      jug,
      ...ring([X, S - 150], { t0: 5.0, r: 170, tone: 'gold' }),
      ...cast('kabir-stand-watch', 'left', { t: 4.5, h: 0.42 }),
    ],
  });
}
