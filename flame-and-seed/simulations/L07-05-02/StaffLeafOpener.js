// hand-tuned (P-105-07): the lens and the five leaf layers that slide into place inside it are drawn here
/**
 * StaffLeafOpener - lesson 07-05-02 opener (motif: layers). Over the kitchen counter a big lens opens on
 * a leaf cut across. Inside it the layers slide into place one after another: a waxy skin, an upper skin,
 * tall green cells, a loose green layer with gaps and a vein, and a lower skin with three tiny mouths.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, hz } from '../shared/OpenerKit.js';

const C = [680, 446], LR = 170, X0 = C[0] - LR, X1 = C[0] + LR;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const slide = (t, k) => (1 - sm(cl((t - 1.0 - k * 0.5) / 0.5))) * -420;
const shown = (t, k) => cl((t - 1.0 - k * 0.5) / 0.15);
const MOUTHS = [C[0] - 110, C[0], C[0] + 110];

function band(ctx, tones, t, k, fn) {
  const a = shown(t, k);
  if (a <= 0) return;
  ctx.save(); ctx.translate(slide(t, k), 0); ctx.globalAlpha *= a; fn(); ctx.restore();
}

function boxes(ctx, tones, y0, y1, w, tone, skip = []) {
  for (let x = X0; x < X1; x += w) {
    if (skip.some((m) => Math.abs(x + w / 2 - m) < w)) continue;
    ctx.fillStyle = tones[tone]; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
    ctx.fillRect(x + 1, y0, w - 2, y1 - y0); ctx.strokeRect(x + 1, y0, w - 2, y1 - y0);
  }
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, open = sm(cl((t - 0.3) / 0.5));
  if (open <= 0) return;
  const r = LR * open;
  // the lens handle, toward Ajji
  ctx.globalAlpha = A * open; ctx.lineCap = 'round';
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(C[0] - r * 0.7, C[1] + r * 0.7); ctx.lineTo(C[0] - r * 1.3, C[1] + r * 1.3); ctx.stroke();
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 18; ctx.stroke();
  // inside the lens
  ctx.save(); ctx.beginPath(); ctx.arc(C[0], C[1], r, 0, Math.PI * 2); ctx.clip();
  ctx.globalAlpha = A * open * 0.92; ctx.fillStyle = tones.lite; ctx.fillRect(C[0] - r, C[1] - r, 2 * r, 2 * r);
  ctx.globalAlpha = A;
  band(ctx, tones, t, 0, () => { ctx.fillStyle = tones.gold; ctx.globalAlpha *= 0.6; ctx.fillRect(X0, 334, X1 - X0, 12); });
  band(ctx, tones, t, 1, () => boxes(ctx, tones, 348, 372, 30, 'lite'));
  band(ctx, tones, t, 2, () => {
    for (let x = X0; x < X1; x += 26) {
      ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x + 2, 375, 22, 66, 9); ctx.fill(); ctx.stroke();
    }
  });
  band(ctx, tones, t, 3, () => {
    for (let i = 0; i < 26; i++) {
      const x = X0 + 14 + (i % 13) * 27 + (hz(i, 1) - 0.5) * 8, y = 458 + Math.floor(i / 13) * 34 + (hz(i, 2) - 0.5) * 8;
      if (Math.hypot(x - (C[0] + 60), y - 476) < 40) continue;
      ctx.fillStyle = tones.leaf; ctx.globalAlpha = A * 0.7;
      ctx.beginPath(); ctx.ellipse(x, y, 11, 9, hz(i, 3) * 3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = A;
    }
    ctx.fillStyle = tones.water; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(C[0] + 60, 476, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
  band(ctx, tones, t, 4, () => {
    boxes(ctx, tones, 514, 538, 30, 'lite', MOUTHS);
    for (const m of MOUTHS) {
      ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(m + s * 9, 526, 7, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    }
  });
  ctx.restore();
  // the rim
  ctx.globalAlpha = A * open; ctx.strokeStyle = tones.dark; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(C[0], C[1], r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 9; ctx.stroke();
  ctx.globalAlpha = A;
} };

export class StaffLeafOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Over the kitchen counter a big lens opens on a leaf cut across. Inside '
    + 'it the layers slide into place one after another: a waxy skin, an upper skin, tall green cells, a '
    + 'loose green layer with gaps and a vein, and a lower skin with three tiny mouths. Ajji holds up a '
    + 'finger. The question appears: Which cell goes in which layer of a leaf?';
  static OPEN = opener({
    backdrop: '../../media/L01-04-03/open-bg.jpg',
    question: 'Which cell goes in which layer of a leaf?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 452, 1.25], [6.5, 690, 456, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring(C, { t0: 5.8, r: 230, tone: 'leaf' }),
      ...cast('ajji-hold-up', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
