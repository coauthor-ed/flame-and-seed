/**
 * WhisperOpener - Book VII, The Whisper. Sunrise over the fields: one bright messenger drifts down
 * and lands on a single plant. A ripple goes out, and two plants light; then four; then eight,
 * right across the field. One whisper, passed on and grown. Kabir watches from the edge.
 * Config for shared/ColdOpenScene.js (format: shared/ColdOpenScene.md); world 1344 x 768.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';

const ART = '../../media/cold-open/';
const LAND = [664, 446], TL = 3.0;
// Each wave doubles: 1, 2, 4, 8 plants, each one passing it to the next two.
const WAVES = [
  [LAND],
  [[540, 470], [800, 466]],
  [[430, 492], [610, 500], [760, 498], [930, 486]],
  [[150, 520], [290, 528], [450, 536], [600, 540], [760, 540], [920, 532], [1080, 520], [1230, 510]],
];
const cl = (v) => Math.max(0, Math.min(1, v));

function messages(ctx, { t, tones }) {
  // the messenger, drifting down from the sky to the first plant
  const m = cl(t / TL);
  if (m < 1) {
    const x = LAND[0] - 420 * (1 - m) + Math.sin(m * 9) * 30 * (1 - m), y = LAND[1] - 330 * (1 - m * m);
    ctx.fillStyle = tones.gold;
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  }
  WAVES.forEach((wave, w) => {
    const t0 = TL + w * 1.15;
    wave.forEach(([x, y], i) => {
      // the thread from its parent in the last wave
      if (w > 0) {
        const [px, py] = WAVES[w - 1][Math.floor(i / 2)];
        const u = cl((t - t0 + 0.5) / 0.5);
        if (u > 0) {
          ctx.strokeStyle = tones.gold; ctx.lineWidth = 3; ctx.globalAlpha = 0.7;
          ctx.setLineDash([6, 8]);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (x - px) * u, py + (y - py) * u); ctx.stroke();
          ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
      }
      const u = (t - t0) / 0.9;
      if (u < 0) return;
      if (u < 1) {
        ctx.strokeStyle = tones.lite; ctx.globalAlpha = 1 - u; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(x, y, 20 + 70 * u, 8 + 26 * u, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      const k = cl(u * 2);
      ctx.fillStyle = tones.dark;
      ctx.beginPath(); ctx.arc(x, y, 16 * k, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = tones.gold;
      ctx.beginPath(); ctx.arc(x, y, 12 * k, 0, Math.PI * 2); ctx.fill();
    });
  });
}

export class WhisperOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film for Book VII. At sunrise over the fields one bright messenger drifts '
    + 'down and lands on a single plant. A ripple spreads and two plants light up, then four, then eight, '
    + 'right across the field. Kabir watches. The title appears: Book VII, The Whisper.';
  static OPEN = {
    world: [1344, 768],
    backdrop: '../../media/part-07/opener-bg.jpg',
    duration: 11.5,
    tail: 5,
    camera: [
      [0, 560, 330, 1.35], [3.0, 664, 440, 1.7, 'inOut'], [4.2, 664, 446, 1.65],
      [7.4, 672, 430, 1.0, 'inOut'],
    ],
    layers: [
      { id: 'breeze', kind: 'wind', at: [560, 330], t0: 0.6, dur: 1.8, span: 900, spread: 200, n: 4 },
      { id: 'breeze2', kind: 'wind', at: [672, 480], t0: 6.6, dur: 1.8, span: 1200, spread: 160, n: 5 },
      { id: 'kabir', src: ART + 'kabir-stand-watch.webp', at: [1210, 770], anchor: [0.5, 1], h: 250,
        x: [[5.8, 300], [6.8, 0, 'out']] },
      { id: 'msg', kind: 'draw', at: [0, 0], draw: messages },
    ],
    letters: {
      at: [0.5, 0.16], size: 44, t0: 9.0, per: 0.16,
      lines: [[['Book', 'gold'], ['VII', 'gold']], [['The'], ['Whisper']]],
    },
  };
}
