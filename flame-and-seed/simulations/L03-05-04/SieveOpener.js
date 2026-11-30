// hand-tuned (P-105-03): the cucumber slice (shrinks, weeps) and the raisin (swells) are drawn here
/**
 * SieveOpener - lesson 03-05-04 opener (motif: limp-fat). Two dishes: a cucumber slice in salty
 * water goes small and limp, beads of water leaving it; a raisin in plain water swells up smooth.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, kv, ring } from '../shared/OpenerKit.js';

const S = 575, LX = 610, RX = 850, CH = [[1.8, 0], [4.6, 1]];
const dish = (ctx, tones, tone, a) => {
  ctx.fillStyle = tones.dark; ctx.globalAlpha = a * 0.25; ctx.beginPath(); ctx.ellipse(0, 2, 110, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = a; ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-105, -46); ctx.quadraticCurveTo(-96, 0, -60, 0); ctx.lineTo(60, 0); ctx.quadraticCurveTo(96, 0, 105, -46); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones[tone]; ctx.globalAlpha = a * 0.75; ctx.beginPath(); ctx.ellipse(0, -40, 98, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = a;
};
const left = { id: 'cucumber', kind: 'draw', at: [LX, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, c = kv(CH, t);
  dish(ctx, tones, 'lite', A);
  // salt grains on the water surface
  ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.smoke; ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) { const x = (hz(i, 1) - 0.5) * 160, y = -40 + (hz(i, 2) - 0.5) * 14; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.strokeRect(x - 3, y - 3, 6, 6); }
  // the slice: round and firm, then smaller and wrinkled (drooping edge)
  const r = 58 * (1 - 0.3 * c), sag = 14 * c;
  ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2, w = 1 + 0.08 * c * Math.sin(a * 7); ctx.lineTo(Math.cos(a) * r * w, -40 - 4 + Math.sin(a) * r * 0.32 * w + (Math.cos(a) > 0.3 ? sag * Math.cos(a) : 0)); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha = A * (0.9 - 0.4 * c);
  ctx.beginPath(); ctx.ellipse(0, -44, r * 0.78, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.fillStyle = tones.leaf;
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.42, -44 + Math.sin(a) * r * 0.13, 5, 3, 0, 0, Math.PI * 2); ctx.fill(); }
  // beads of water leave the slice and sink into the brine
  ctx.fillStyle = tones.water;
  for (let i = 0; i < 8; i++) {
    const tb = 2.0 + i * 0.3, u = (t - tb) / 0.9;
    if (u < 0 || u > 1) continue;
    const a = hz(i, 5) * Math.PI * 2;
    ctx.globalAlpha = A * (1 - u);
    ctx.beginPath(); ctx.arc(Math.cos(a) * (r + 10 + 30 * u), -44 + Math.sin(a) * 14 + 10 * u, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };
const right = { id: 'raisin', kind: 'draw', at: [RX, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, c = kv(CH, t);
  dish(ctx, tones, 'water', A);
  // the raisin: small and wrinkled, then plump and smooth (beads of water go in)
  const rx = 22 + 24 * c, ry = 16 + 16 * c;
  ctx.fillStyle = tones.seed; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -44 - ry * 0.4, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = tones.dark; ctx.globalAlpha = A * 0.6 * (1 - c); ctx.lineWidth = 2;
  for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 8 - 6, -44 - ry * 0.4 - ry * 0.6); ctx.quadraticCurveTo(k * 8 + 4, -44 - ry * 0.4, k * 8 - 4, -44 - ry * 0.4 + ry * 0.6); ctx.stroke(); }
  ctx.fillStyle = tones.lite; ctx.globalAlpha = A * 0.55 * c; ctx.beginPath(); ctx.ellipse(-rx * 0.35, -44 - ry * 0.8, rx * 0.22, ry * 0.18, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.water;
  for (let i = 0; i < 8; i++) {
    const tb = 2.0 + i * 0.3, u = (t - tb) / 0.9;
    if (u < 0 || u > 1) continue;
    const a = hz(i, 6) * Math.PI * 2, d = 80 - 50 * u;
    ctx.globalAlpha = A * Math.min(1, (1 - u) * 2);
    ctx.beginPath(); ctx.arc(Math.cos(a) * d, -44 + Math.sin(a) * 10, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = A;
} };

export class SieveOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two dishes stand on a stone bench. In the left, salty water and a firm '
    + 'cucumber slice; in the right, plain water and a wrinkled raisin. Beads of water leave the '
    + 'cucumber and it shrinks and goes limp, while beads go into the raisin and it swells up '
    + 'smooth. Kabir kneels to look. The question appears: Why does salt make a cucumber go limp?';
  static OPEN = opener({
    backdrop: '../../media/L03-05-04/open-bg.jpg',
    question: 'Why does salt make a cucumber go limp?',
    duration: 10,
    camera: [[0,672,384,1],[1,730,520,1.7],[6.5,730,520,1.7],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      left,
      right,
      ...ring([LX, S - 50], { t0: 4.6, r: 110, tone: 'gold' }),
      ...cast('kabir-kneel-look', 'left', { t: 4.5, h: 0.36 }),
    ],
  });
}
