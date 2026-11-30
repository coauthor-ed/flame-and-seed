// hand-tuned (P-105-04): the bead helix, the screen and the X-shaped shadow are drawn here
/**
 * PhotoOpener - lesson 04-08-01 opener (motif: shadow-x). On a dark table a diya is lit. Its light
 * passes a small coil of beads (a double helix) standing on a stand, and on a pale screen beyond
 * it a shadow in the shape of an X forms, with a bar above and below the cross.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, flame } from '../shared/OpenerKit.js';

const S = 440, FX = 600, HX = 770, HH = 170, SX0 = 930, SX1 = 1150, SY0 = S - 230, SY1 = S - 26;
const SCX = (SX0 + SX1) / 2, SCY = (SY0 + SY1) / 2;
const cl = (v) => Math.max(0, Math.min(1, v));

const helix = { id: 'helix', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the stand
  ctx.fillStyle = tones.glass;
  ctx.beginPath(); ctx.ellipse(HX, S - 6, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(HX - 4, S - 26, 8, 22);
  // two strands of beads winding round each other; the coil turns slowly
  const n = 16, ph = t * 0.6;
  const pts = [];
  for (let s = 0; s < 2; s++) {
    for (let i = 0; i < n; i++) {
      const a = ph + i * 0.75 + s * Math.PI;
      pts.push({ x: HX + Math.sin(a) * 30, y: S - 30 - i * (HH / n), z: Math.cos(a), s });
    }
  }
  pts.sort((p, q) => p.z - q.z);
  for (const p of pts) {
    ctx.globalAlpha = A * (0.55 + 0.45 * (p.z + 1) / 2);
    ctx.fillStyle = p.s ? tones.water : tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 6 + 2 * (p.z + 1) / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

const screen = { id: 'screen', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the beam: a pale wedge from the flame, past the coil, opening onto the screen
  const b = cl((t - 1.6) / 0.8);
  if (b > 0) {
    ctx.globalAlpha = A * 0.16 * b; ctx.fillStyle = tones.lite;
    ctx.beginPath(); ctx.moveTo(FX, S - 70); ctx.lineTo(SX0 + 6, SY0 + 16); ctx.lineTo(SX0 + 6, SY1 - 16); ctx.closePath(); ctx.fill();
  }
  // the screen on two feet
  ctx.globalAlpha = A; ctx.strokeStyle = tones.dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(SX0 + 30, SY1); ctx.lineTo(SX0 + 20, S); ctx.moveTo(SX1 - 30, SY1); ctx.lineTo(SX1 - 20, S); ctx.stroke();
  ctx.globalAlpha = A * 0.85; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.rect(SX0, SY0, SX1 - SX0, SY1 - SY0); ctx.fill();
  ctx.globalAlpha = A; ctx.lineWidth = 4; ctx.stroke();
  // the shadow: an X with layer bars along its arms, and a dark bar above and below the cross
  const u = cl((t - 2.5) / 2.0);
  if (u <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(SX0, SY0, SX1 - SX0, SY1 - SY0); ctx.clip();
  ctx.globalAlpha = A * 0.75 * u; ctx.fillStyle = tones.dark;
  const ax = 62, ay = 72;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (let k = 1; k <= 4; k++) {
        const f = k / 4.6;
        ctx.fillRect(SCX + sx * ax * f - 9, SCY + sy * ay * f - 3, 18, 6);
      }
    }
  }
  ctx.fillRect(SCX - 40, SY0 + 10, 80, 10);
  ctx.fillRect(SCX - 40, SY1 - 20, 80, 10);
  ctx.globalAlpha = A * 0.45 * u; ctx.strokeStyle = tones.dark; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(SCX - ax, SCY - ay); ctx.lineTo(SCX + ax, SCY + ay);
  ctx.moveTo(SCX + ax, SCY - ay); ctx.lineTo(SCX - ax, SCY + ay); ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = A;
} };

export class PhotoOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a table at night a diya is lit. Its light passes a small coil of beads '
    + 'standing on a stand. On a pale screen beyond it a shadow forms in the shape of an X, with a bar above '
    + 'and below the cross. Ajji folds her arms. The question appears: What can a shadow tell us about a molecule?';
  static OPEN = opener({
    backdrop: '../../media/L04-08-01/open-bg.jpg',
    question: 'What can a shadow tell us about a molecule?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 790, 330, 1.2], [6.5, 790, 336, 1.2], [8, 672, 384, 1]],
    night: [[0, 0.55]],
    layers: [
      ...flame([FX, S], { t0: 0.5, h: 90, light: 420 }),
      screen,
      helix,
      ...ring([SCX, SCY], { t0: 5.6, r: 150, tone: 'gold' }),
      ...cast('ajji-arms-folded', 'left', { t: 5.0, h: 0.43 }),
    ],
  });
}
