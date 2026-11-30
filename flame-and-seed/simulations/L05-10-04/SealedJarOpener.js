// hand-tuned (P-105-05 part 2): the snail, the jar, the lid, the lamp and the loop of gas are drawn here
/**
 * SealedJarOpener - lesson 05-10-04 opener (motif: sealed-jar). A seedling and a snail sit side by
 * side on the low table. A glass jar comes down over both and its lid shuts. A lamp above switches
 * on. Inside, small gold bubbles drift from the plant to the snail, and grey ones drift back.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, seedling } from '../shared/OpenerKit.js';

const SY = 690, JX = 680, JW = 330, JH = 270, PX = 610, SX = 770;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const DOWN = 1.4, LID = 2.4, LAMP = 3.0, LOOP = 3.4;
const LAMPY = SY - JH - 140;

function snail(ctx, tones, x, y, t) {
  const k = Math.sin(t * 1.4) * 3;
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 46 + k, y); ctx.quadraticCurveTo(x - 50 + k, y - 24, x - 30 + k, y - 26);
  ctx.lineTo(x + 30, y - 12); ctx.quadraticCurveTo(x + 40, y, x + 30, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 38 + k, y - 24); ctx.lineTo(x - 46 + k, y - 44); ctx.moveTo(x - 30 + k, y - 25); ctx.lineTo(x - 30 + k, y - 46); ctx.stroke();
  ctx.fillStyle = tones.warm; ctx.beginPath(); ctx.arc(x + 4, y - 30, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 4, y - 30, 14, 0.5, Math.PI * 1.9); ctx.stroke();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  snail(ctx, tones, SX, SY, t);
  // the loop of gas inside the sealed jar: gold from the plant to the snail, grey back
  if (t > LOOP) {
    for (let i = 0; i < 10; i++) {
      const ph = ((t - LOOP) * 0.32 + i / 10) % 1, gold = ph < 0.5;
      const a = ph * Math.PI * 2, x = (PX + SX) / 2 - Math.cos(a) * 90, y = SY - 130 - Math.sin(a) * 60;
      ctx.globalAlpha = A * cl((t - LOOP - i * 0.12) / 0.4) * 0.9;
      ctx.fillStyle = gold ? tones.gold : tones.smoke;
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = A;
  }
  // the jar comes down over both, then the lid shuts
  const d = sm(cl((t - DOWN) / 0.8)), jy = SY - (1 - d) * 420;
  if (t > DOWN - 0.3) {
    ctx.globalAlpha = A * cl((t - DOWN + 0.3) / 0.3);
    ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.12; ctx.fillRect(JX - JW / 2, jy - JH, JW, JH); ctx.globalAlpha /= 0.12;
    ctx.strokeStyle = tones.glass; ctx.lineWidth = 7; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(JX - JW / 2 + 20, jy - JH); ctx.lineTo(JX - JW / 2, jy - JH + 30); ctx.lineTo(JX - JW / 2, jy); ctx.lineTo(JX + JW / 2, jy); ctx.lineTo(JX + JW / 2, jy - JH + 30); ctx.lineTo(JX + JW / 2 - 20, jy - JH); ctx.stroke();
    ctx.globalAlpha = A * 0.5; ctx.strokeStyle = tones.lite; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(JX - JW / 2 + 24, jy - JH + 50); ctx.lineTo(JX - JW / 2 + 24, jy - 40); ctx.stroke();
    const l = sm(cl((t - LID) / 0.5));
    ctx.globalAlpha = A * l; ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    const ly = jy - JH - 18 - (1 - l) * 80;
    ctx.fillRect(JX - JW / 2 + 10, ly, JW - 20, 20); ctx.strokeRect(JX - JW / 2 + 10, ly, JW - 20, 20);
    ctx.globalAlpha = A;
  }
  // the lamp above: a cord and a shade, lit at LAMP
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(JX, LAMPY - 200); ctx.lineTo(JX, LAMPY - 30); ctx.stroke();
  ctx.fillStyle = tones.smoke; ctx.beginPath(); ctx.moveTo(JX - 50, LAMPY); ctx.lineTo(JX - 22, LAMPY - 32); ctx.lineTo(JX + 22, LAMPY - 32); ctx.lineTo(JX + 50, LAMPY); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = A * cl((t - LAMP) / 0.2); ctx.fillStyle = tones.gold;
  ctx.beginPath(); ctx.arc(JX, LAMPY + 4, 14, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
} };

export class SealedJarOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A seedling and a snail sit side by side on the low table. A glass '
    + 'jar comes down over both, and its lid shuts. A lamp above switches on. Inside, small gold '
    + 'bubbles drift from the plant to the snail, and grey ones drift back, round and round. Ajji '
    + 'leans in. The question appears: Can a sealed jar keep two lives going?';
  static OPEN = opener({
    backdrop: '../../media/L01-02-02/open-bg.jpg',
    question: 'Can a sealed jar keep two lives going?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 680, 461, 1.25], [6.5, 680, 461, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.3], [LAMP, 0.3], [LAMP + 0.3, 0.15]],
    layers: [
      ...seedling([PX, SY], { h: 150, droop: 0 }),
      film,
      { id: 'lamp-light', kind: 'glow', front: true, at: [JX, LAMPY + 4], r: 90, tone: 'gold', alpha: [[LAMP, 0], [LAMP + 0.2, 1]], light: 420, lightAt: 0, h: 1 },
      ...ring([JX, SY - 130], { t0: 5.8, r: 190, tone: 'lite' }),
      ...cast('ajji-lean-in', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
