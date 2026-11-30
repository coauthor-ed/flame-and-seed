// hand-tuned (P-105-03): three lemon cells, each with its own pair of strips and a dial
/**
 * MeterOpener - lesson 03-09-02 opener (motif: read-meter). Three cups of lemon juice on a garage
 * bench, each with a different pair of metal strips wired to a little dial. One by one the dials
 * wake up, and each needle stops at a different place.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring, vessel } from '../shared/OpenerKit.js';

const S = 650, ST = [[420, 'glass', 'gold', 1.5, 0.35], [640, 'glass', 'flame', 2.5, 0.85], [860, 'gold', 'lite', 3.5, 0.55]];
function station([x, a, b, t0, v]) {
  return { id: 'meter-' + x, kind: 'draw', at: [x, S], draw(ctx, { t, tones }) {
    const DY = -250, R = 54;
    ctx.lineCap = 'round';
    // strips, wires, the dial on its post
    for (const [dx, tone] of [[-18, a], [18, b]]) {
      ctx.strokeStyle = tones.dark; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(dx, -14); ctx.lineTo(dx, -118); ctx.stroke();
      ctx.strokeStyle = tones[tone]; ctx.lineWidth = 8; ctx.stroke();
      ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(dx, -118); ctx.quadraticCurveTo(dx * 3, -150, dx * 1.6, DY + R - 4); ctx.stroke();
    }
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, DY, R, Math.PI, 0); ctx.lineTo(R, DY + 18); ctx.lineTo(-R, DY + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2.5;
    for (let i = 0; i <= 6; i++) { const g = Math.PI + Math.PI * i / 6; ctx.beginPath(); ctx.moveTo(Math.cos(g) * R * 0.78, DY + Math.sin(g) * R * 0.78); ctx.lineTo(Math.cos(g) * R * 0.92, DY + Math.sin(g) * R * 0.92); ctx.stroke(); }
    const n = kv([[t0, 0], [t0 + 0.7, v * 1.1], [t0 + 1.0, v]], t), g = Math.PI + Math.PI * n;
    ctx.strokeStyle = tones.flame; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, DY + 6); ctx.lineTo(Math.cos(g) * R * 0.8, DY + 6 + Math.sin(g) * R * 0.8); ctx.stroke();
    ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(0, DY + 6, 6, 0, Math.PI * 2); ctx.fill();
  } };
}

export class MeterOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Three cups of lemon juice stand on a garage bench. Each holds a different '
    + 'pair of metal strips, wired to its own little dial. One by one the dials wake up, and each needle '
    + 'swings to a different place: low, high, in between. Kabir counts on his fingers. The question '
    + 'appears: Why does each pair read a different number?';
  static OPEN = opener({
    backdrop: '../../media/L03-09-02/open-bg.jpg',
    question: 'Why does each pair read a different number?',
    duration: 10,
    camera: [[0,672,384,1],[1,660,470,1.35],[6.5,660,470,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...ST.flatMap((s) => vessel('cup-' + s[0], [s[0], S], { w: 100, h: 90, level: 0.7, tone: 'gold' })),
      ...ST.map(station),
      ...ring([640, S - 250], { t0: 4.6, r: 90, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'right', { t: 4.5, h: 0.42 }),
    ],
  });
}
