// hand-tuned (P-105-09): the diya burns; a folded page standing beside it opens to seven lines, a gold tick lands against each, and the flame flares
/**
 * TornPageOpener - lesson 09-01-03 opener (motif: unfold-page). On the evening ledge a small diya
 * burns. Beside it a folded page opens out to seven short lines, and a gold tick appears against
 * each, one after another. The flame flares as if it passed every test.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, flame } from '../shared/OpenerKit.js';

const SY = 630, PX = 760, PW = 220, PH = 270, PT = SY - PH, HALF = PW / 2;
const LINES = 7, L0 = PT + 52, LG = 30, OPEN = 1.4, TICK0 = 2.0, TICKS = 0.35;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.3) / 0.5)), u = sm(cl((t - OPEN) / 0.6));
  if (seen <= 0) return;
  const x0 = PX - HALF;
  ctx.globalAlpha = A * seen * 0.3; ctx.fillStyle = tones.dark;
  ctx.fillRect(x0 + 6, SY - 6, HALF + HALF * u, 6);
  ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  // the left half stays put
  ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.rect(x0, PT, HALF, PH); ctx.fill(); ctx.stroke();
  // the right half swings open about the crease (its back is warm while folded)
  const sx = -Math.cos(u * Math.PI), w = HALF * Math.abs(sx);
  const face = sx > 0;
  ctx.fillStyle = face ? tones.lite : tones.warm;
  ctx.beginPath(); ctx.rect(face ? PX : PX - w, PT, Math.max(1, w), PH); ctx.fill(); ctx.stroke();
  // a torn edge on the left side
  ctx.fillStyle = tones.glass;
  for (let k = 0; k < 9; k++) {
    const y = PT + 8 + k * (PH - 16) / 8;
    ctx.beginPath(); ctx.moveTo(x0, y - 8); ctx.lineTo(x0 + 7, y); ctx.lineTo(x0, y + 8); ctx.fill();
  }
  if (u < 1) { ctx.globalAlpha = A; return; }
  // seven lines write in, a gold tick lands against each
  ctx.lineCap = 'round';
  for (let i = 0; i < LINES; i++) {
    const y = L0 + i * LG, wr = sm(cl((t - TICK0 + 0.25 - i * TICKS) / 0.25));
    if (wr <= 0) continue;
    const len = (PW - 80) * (0.72 + 0.28 * ((i * 37) % 10) / 10);
    ctx.globalAlpha = A; ctx.strokeStyle = tones.glass; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x0 + 22, y); ctx.lineTo(x0 + 22 + len * wr, y); ctx.stroke();
    const k = sm(cl((t - TICK0 - i * TICKS) / 0.22));
    if (k <= 0) continue;
    const tx = PX + HALF - 30, s = 1 + 0.4 * (1 - k);
    ctx.strokeStyle = tones.gold; ctx.lineWidth = 6 * s;
    ctx.beginPath(); ctx.moveTo(tx - 9 * s, y - 2); ctx.lineTo(tx - 3 * s, y + 6 * s);
    ctx.lineTo(tx + 3 * s + 9 * s * k, y - 10 * s); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

// after the last tick the diya flares: a second, brighter glow fades in
const flare = { id: 'flare', kind: 'glow', front: true, at: [480, SY - 70], r: 260, tone: 'gold',
  alpha: [[4.3, 0], [4.7, 0.9], [5.6, 0.5]] };

export class TornPageOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the evening ledge a small diya burns. Beside it a folded page '
    + 'opens out to seven short lines, and a gold tick appears against each one, one after another. '
    + 'The flame flares. Ajji holds the page up. The question appears: Is a flame alive by the seven '
    + 'signs?';
  static OPEN = opener({
    backdrop: '../../media/L07-02-01/open-bg.jpg',
    question: 'Is a flame alive by the seven signs?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 440, 1.3], [6.5, 640, 444, 1.3], [8, 672, 384, 1]],
    night: [[0, 0.7], [0.4, 0.7], [1, 0.45]],
    layers: [
      ...flame([480, SY], { t0: 0.4, h: 110 }),
      flare,
      film,
      ...ring([PX, PT + PH / 2], { t0: 5.8, r: 190, tone: 'gold' }),
      ...cast('ajji-hold-up', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
