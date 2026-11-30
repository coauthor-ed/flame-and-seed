// hand-tuned (P-105-02): the roti and the ghee (block -> gold puddle -> white again) are drawn here
/**
 * MeltOpener - lesson 02-04-01 opener (motif: melt-set). Solid white ghee melts to gold on a hot roti, then sets white again as it cools.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, gust, kv, ring, steam } from '../shared/OpenerKit.js';
const roti = { id: 'roti', kind: 'draw', at: [720, 420], draw(ctx, { t, tones }) {
  // the roti on the counter, with a few brown spots
  ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.25; ctx.beginPath(); ctx.ellipse(6, 4, 170, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha /= 0.25;
  ctx.fillStyle = tones.warm; ctx.beginPath(); ctx.ellipse(0, -8, 165, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = tones.seed; ctx.globalAlpha *= 0.55;
  for (const [x, y, r] of [[-110, -10, 9], [-60, 4, 6], [90, -14, 8], [120, 2, 6], [40, 8, 5]]) { ctx.beginPath(); ctx.ellipse(x, y, r * 1.6, r * 0.6, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha /= 0.55;
  // the ghee: a white block melts into a gold puddle, then the puddle sets white again
  const melt = kv([[1.5, 0], [3.2, 1]], t, 0);
  const set = kv([[4.0, 0], [5.6, 1]], t, 0);
  const pw = 22 + 78 * melt, ph = 5 + 11 * melt;
  ctx.fillStyle = tones.gold; ctx.globalAlpha *= melt * (1 - set);
  ctx.beginPath(); ctx.ellipse(0, -10, pw, ph, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  if (set > 0) {
    ctx.fillStyle = tones.lite; ctx.globalAlpha = set;
    ctx.beginPath(); ctx.ellipse(0, -10, pw, ph, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = tones.smoke; ctx.lineWidth = 2; ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const bh = 46 * (1 - melt), bw = 64 * (1 - melt * 0.5);
  if (bh > 1) {
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.smoke; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.rect(-bw / 2, -10 - bh, bw, bh); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.moveTo(-bw / 2, -10 - bh); ctx.lineTo(-bw / 2 + 14, -10 - bh - 10); ctx.lineTo(bw / 2 + 14, -10 - bh - 10); ctx.lineTo(bw / 2, -10 - bh); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
} };

export class MeltOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A white block of ghee sits on a hot roti on the kitchen counter. It '
    + 'melts into a golden puddle. A breeze passes, and the puddle sets white again. Ajji '
    + 'holds her hand up. The question appears: What did warming change in the ghee?';
  static OPEN = opener({
    backdrop: '../../media/L02-03-01/open-bg.jpg',
    question: 'What did warming change in the ghee?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,420,1.4],[6.5,700,426,1.4],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      roti,
      ...steam([720,400], {"t0":1.5,"t1":3.4,"n":4,"rise":110,"w":120,"a":0.4}),
      ...gust([720,400], {"t0":3.6,"dur":1.5,"span":520,"spread":120,"n":5}),
      ...ring([720,410], {"t0":5.3,"r":100,"tone":"warm"}),
      ...cast("ajji-hold-up", "left", {"t":4.5,"h":0.44}),
    ],
  });
}
