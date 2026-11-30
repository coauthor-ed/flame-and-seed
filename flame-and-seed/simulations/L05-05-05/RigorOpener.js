// hand-tuned (P-105-05): the two rods and the stepping feet are drawn here
/**
 * RigorOpener - lesson 05-05-05 opener (motif: stuck-feet). On the courtyard floor a thick warm bar
 * lies on two blocks with a row of small feet; a pale rod rests on the feet. Coins drop on the
 * feet: each time they grab, pull and let go, and the rod slides along. The coins stop: the
 * feet grab once more and stay locked; a tug on the rod only makes it shake.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip } from '../shared/OpenerKit.js';

const SY = 672, MX = 820, BAR = SY - 70, ROD = BAR - 62, STROKES = [0.9, 1.5, 2.1], LOCK = 2.8;
const FEET = [-180, -100, -20, 60, 140];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

const scene = { id: 'rods', kind: 'draw', at: [MX, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // each stroke: grab (lean back -> touch), pull (lean forward), let go
  let pull = 0, lean = -0.35, touch = 0;
  for (const s of STROKES) {
    const u = (t - s) / 0.55;
    pull += 24 * sm(cl((u - 0.25) / 0.6));
    if (u >= 0 && u <= 1) { lean = -0.35 + 0.7 * sm(cl((u - 0.25) / 0.6)); touch = u < 0.9 ? 1 : 0; }
  }
  const lk = cl((t - LOCK) / 0.3);
  if (t > STROKES[2] + 0.55) { lean = -0.35 + 0.15 * lk; touch = lk; }
  const shake = t > 4.0 && t < 5.4 ? Math.sin(t * 40) * 4 * Math.sin((t - 4.0) / 1.4 * Math.PI) : 0;
  // blocks and the bar
  ctx.fillStyle = tones.glass;
  for (const x of [-230, 210]) ctx.fillRect(x - 26, BAR + 14, 52, SY - BAR - 14);
  ctx.fillStyle = tones.warm; ctx.fillRect(-270, BAR - 8, 520, 22);
  // the feet
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 14; ctx.lineCap = 'round';
  for (const x of FEET) {
    const len = touch > 0.5 ? 54 : 40, tx = x + Math.sin(lean) * len, ty = BAR - 8 - Math.cos(lean) * len;
    ctx.beginPath(); ctx.moveTo(x, BAR - 6); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = touch > 0.5 && t > LOCK ? tones.flame : tones.warm;
    ctx.beginPath(); ctx.ellipse(tx, ty, 17, 10, lean, 0, Math.PI * 2); ctx.fill();
  }
  // the pale rod, carried along by the pulls
  const rx = -60 + pull + shake;
  ctx.fillStyle = tones.lite; ctx.fillRect(rx - 260, ROD - 10, 520, 16);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.globalAlpha = A * 0.5; ctx.strokeRect(rx - 260, ROD - 10, 520, 16);
  // tug marks on the shake
  if (shake) {
    ctx.globalAlpha = A * 0.7; ctx.strokeStyle = tones.lite; ctx.lineWidth = 4;
    for (const d of [0, 14]) { ctx.beginPath(); ctx.moveTo(rx + 280 + d, ROD - 12); ctx.lineTo(rx + 294 + d, ROD - 2); ctx.lineTo(rx + 280 + d, ROD + 8); ctx.stroke(); }
  }
  ctx.globalAlpha = A;
} };

export class RigorOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the courtyard floor a thick warm bar lies on two blocks, with a '
    + 'row of small feet; a pale rod rests on the feet. Gold coins drop onto the feet: each time '
    + 'they grab the rod, pull and let go, and the rod slides along. Then the coins stop. The feet '
    + 'grab once more and stay locked, and a tug on the rod only makes it shake. Kabir looks glum. '
    + 'The question appears: What happens to muscle when the coins run out?';
  static OPEN = opener({
    backdrop: '../../media/L01-01-04/open-bg.jpg',
    question: 'What happens to muscle when the coins run out?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 800, 470, 1.35], [6.5, 800, 474, 1.35], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      scene,
      ...STROKES.map((s, k) => zip('coin' + k, [MX + FEET[k + 1], BAR - 300], [MX + FEET[k + 1], BAR - 20], { t0: s - 0.35, dur: 0.3, tone: 'gold', bend: 0 })).flat(),
      ...ring([MX, ROD], { t0: 5.6, r: 170, tone: 'warm' }),
      ...cast('kabir-glum', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
