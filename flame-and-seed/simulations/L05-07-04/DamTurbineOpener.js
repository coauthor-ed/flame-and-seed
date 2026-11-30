// hand-tuned (P-105-05 part 2): the dam tank, the wheel and the water are drawn here
/**
 * DamTurbineOpener - lesson 05-07-04 opener (motif: dam-wheel). By the stream a thin trickle falls on
 * a water wheel and it turns lazily. Beside it a stream fills a tank behind a stone dam, higher and
 * higher. Then a pipe at the foot of the dam opens: a hard jet hits the wheel and it spins fast.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, pour, kv } from '../shared/OpenerKit.js';

const SY = 520;
const TX = 400, TW = 220, TH = 200;            // the tank behind the dam, on the left ledge
const WX = 670, WY = 620, WR = 66;             // the wheel, down in the stream
const OPEN = 3.6;
const spin = [[0.5, 0], [3.6, 2.2, 'linear'], [9.6, 42]];

const wheel = { id: 'wheel', kind: 'draw', at: [WX, WY], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, a = kv(spin, t);
  // the stand
  ctx.strokeStyle = tones.glass; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-50, 110); ctx.lineTo(0, 0); ctx.lineTo(50, 110); ctx.stroke();
  // paddles, rim, spokes
  for (let k = 0; k < 8; k++) {
    const b = a + k * Math.PI / 4, c = Math.cos(b), s = Math.sin(b);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(c * WR, s * WR); ctx.stroke();
    ctx.fillStyle = tones.warm;
    ctx.save(); ctx.translate(c * WR, s * WR); ctx.rotate(b); ctx.fillRect(-4, -14, 26, 28); ctx.restore();
  }
  ctx.strokeStyle = tones.flame; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(0, 0, WR, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  // spray where the jet hits
  const j = Math.min(1, Math.max(0, (t - OPEN - 0.3) / 0.3)) * (1 - Math.min(1, Math.max(0, (t - 9.6) / 0.6)));
  if (j > 0) {
    ctx.fillStyle = tones.lite;
    for (let i = 0; i < 9; i++) {
      const ph = (t * 3 + i / 9) % 1, ang = -2.6 + i * 0.12;
      ctx.globalAlpha = A * j * (1 - ph);
      ctx.beginPath(); ctx.arc(-WR * 0.3 + Math.cos(ang) * 50 * ph * 2, -WR + Math.sin(ang) * 50 * ph * 2 + 60 * ph * ph, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = A;
} };

const back = { id: 'back', kind: 'draw', at: [TX, SY], draw(ctx, { tones }) {
  // a pale back panel so the water reads against the sky
  ctx.fillStyle = tones.lite; ctx.fillRect(-TW / 2, -TH, TW, TH);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.strokeRect(-TW / 2 - 3, -TH, TW + 6, TH + 3);
} };

const jet = { id: 'jet', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  // the jet from the pipe: a thick white arc that grows out, then thins as the tank runs low
  const A = ctx.globalAlpha, on = Math.min(1, Math.max(0, (t - OPEN) / 0.35)), off = Math.min(1, Math.max(0, (t - 9.6) / 0.6));
  if (on <= 0 || off >= 1) return;
  const x0 = TX + TW / 2 + 84, y0 = SY - 23, x1 = WX - 30, y1 = WY - WR + 4;
  ctx.strokeStyle = tones.lite; ctx.lineCap = 'round'; ctx.lineWidth = 20 * (1 - off * 0.7);
  ctx.globalAlpha = A * 0.95;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  const n = 20;
  for (let i = 1; i <= n * on; i++) { const u = i / n; ctx.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u * u); }
  ctx.stroke();
  ctx.globalAlpha = A;
} };

const dam = { id: 'dam', kind: 'draw', at: [TX, SY], draw(ctx, { tones }) {
  // the dam: a stone wall on the tank's right side, with a pipe at its foot
  ctx.fillStyle = tones.smoke; ctx.fillRect(TW / 2 - 6, -TH - 10, 30, TH + 10);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.strokeRect(TW / 2 - 6, -TH - 10, 30, TH + 10);
  for (let y = -TH + 20; y < 0; y += 40) { ctx.beginPath(); ctx.moveTo(TW / 2 - 6, y); ctx.lineTo(TW / 2 + 24, y); ctx.stroke(); }
  ctx.fillStyle = tones.glass; ctx.fillRect(TW / 2 + 24, -34, 60, 22);
  ctx.strokeRect(TW / 2 + 24, -34, 60, 22);
} };

export class DamTurbineOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. By the stream a thin trickle falls on a water wheel, and it turns '
    + 'lazily. Beside it a stream pours into a tank behind a stone dam, and the water climbs higher '
    + 'and higher. Then a pipe at the foot of the dam opens: a hard jet of water hits the wheel and it '
    + 'spins fast. Ajji watches. The question appears: Why does the dam turn the wheel better?';
  static OPEN = opener({
    backdrop: '../../media/L05-07-04/open-bg.jpg',
    question: 'Why does the dam turn the wheel better?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 620, 440, 1.2], [6.5, 620, 444, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      back,
      ...vessel('tank', [TX, SY], { w: TW, h: TH, level: [[0.5, 0.15], [3.4, 0.95], [OPEN + 0.2, 0.95], [9.6, 0.35]], tone: 'water' }),
      dam,
      ...pour('in', [TX - 190, 200], [TX - 60, SY - TH + 10], { on: [[0.5, 3.4]], tone: 'lite', liquid: true }),
      ...pour('trickle', [WX - 30, 380], [WX - 20, WY - WR - 6], { on: [[0.4, 3.4]], tone: 'lite', liquid: true }),
      jet,
      wheel,
      ...ring([WX, WY], { t0: 6.0, r: 110, tone: 'water' }),
      ...cast('ajji-stand-watch', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
