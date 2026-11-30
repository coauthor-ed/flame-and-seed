// hand-tuned (P-105-00): a brass lens opens over the sprout's root tip and zooms in three steps (tip, hairs, bricks), then the glass goes dark
/**
 * BrassLensOpener - lesson 00-01-04 opener (motif: lens-zoom). At dusk on the old desk a sprouting
 * moong seed lies by itself. A round lens opens above it, joined to the root tip. Inside the glass the
 * root tip jumps closer, then its fine hairs fill the view, then a wall of tiny bricks, and then the
 * glass goes dark: the lens can go no further.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, prop, lens } from '../shared/OpenerKit.js';

const SY = 562, SX = 700, TIP = [SX - 38, SY - 4], LC = [SX + 40, SY - 250], R = 140;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function inner(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const a1 = 1 - sm(cl((t - 2.3) / 0.4)), a2 = sm(cl((t - 2.3) / 0.4)) * (1 - sm(cl((t - 3.6) / 0.4)));
  const a3 = sm(cl((t - 3.6) / 0.4)), dark = sm(cl((t - 5.0) / 0.9));
  ctx.lineCap = 'round';
  if (a1 > 0) {   // the root tip, big
    ctx.globalAlpha = A * a1; ctx.strokeStyle = tones.dark; ctx.lineWidth = 46;
    ctx.beginPath(); ctx.moveTo(120, -150); ctx.quadraticCurveTo(20, -20, -30, 60); ctx.stroke();
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 38; ctx.stroke();
  }
  if (a2 > 0) {   // a root with fine hairs
    ctx.globalAlpha = A * a2; ctx.strokeStyle = tones.lite; ctx.lineWidth = 60;
    ctx.beginPath(); ctx.moveTo(-160, 20); ctx.lineTo(160, -20); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = tones.lite;
    for (let k = 0; k < 22; k++) {
      const x = -150 + k * 14, y = 20 - (x + 150) * 0.125;
      const s = k % 2 ? 1 : -1, l = 34 + (k * 7) % 20;
      ctx.beginPath(); ctx.moveTo(x, y + s * 26); ctx.lineTo(x + 6, y + s * (26 + l)); ctx.stroke();
    }
  }
  if (a3 > 0) {   // tiny bricks: cells in rows
    ctx.globalAlpha = A * a3; ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    for (let row = -4; row <= 4; row++) {
      for (let c = -5; c <= 5; c++) {
        const x = c * 38 + (row % 2 ? 19 : 0), y = row * 30;
        ctx.beginPath(); ctx.roundRect(x - 17, y - 13, 34, 26, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = tones.leaf;
      }
    }
  }
  if (dark > 0) { ctx.globalAlpha = A * dark; ctx.fillStyle = tones.dark; ctx.fillRect(-R, -R, R * 2, R * 2); }
  ctx.globalAlpha = A;
}

export class BrassLensOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At dusk on the old desk lies a sprouting seed. A round lens opens '
    + 'above it. Inside the glass the root tip jumps closer, then its fine hairs, then a wall of tiny '
    + 'bricks, and then the glass goes dark. Kabir peers through his lens. The question appears: How '
    + 'far down can the lens go?';
  static OPEN = opener({
    backdrop: '../../media/L00-01-04/open-bg.jpg',
    question: 'How far down can the lens go?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 420, 1.25], [6.5, 700, 425, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.2]],
    layers: [
      ...prop('prop-moong-sprout', [SX, SY], { h: 110 }),
      ...lens(LC, { r: R, from: TIP, t0: 1.0, tone: 'lite', inner }),
      ...ring(LC, { t0: 5.8, r: 190, tone: 'gold' }),
      ...cast('kabir-lens', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
