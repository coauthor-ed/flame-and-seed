// hand-tuned (P-105-02): the copper strip, the hammer and its two dents are drawn here; the loop fades in after
/**
 * CopperOpener - lesson 02-01-04 opener (motif: dent-glow). The dented copper strip still makes the LED shine.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ledCircuit, ring } from '../shared/OpenerKit.js';
const TOP = 376, X0 = 650, X1 = 900;
const DENTS = [[1.35, 745], [2.55, 815]];
const strip = { id: 'strip', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const dip = (x) => DENTS.reduce((d, [t0, dx]) => d + (t >= t0 ? 8 * Math.max(0, 1 - Math.abs(x - dx) / 22) : 0), 0);
  ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.3; ctx.fillRect(X0 + 4, TOP - 2, X1 - X0, 6); ctx.globalAlpha /= 0.3;
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(X0, TOP);
  for (let x = X0; x <= X1; x += 4) ctx.lineTo(x, TOP - 16 + dip(x));
  ctx.lineTo(X1, TOP); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = tones.lite; ctx.globalAlpha *= 0.5; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(X0 + 10, TOP - 12); ctx.lineTo(X0 + 80, TOP - 12); ctx.stroke();
} };
const hammer = { id: 'hammer', kind: 'draw', at: [0, 0],
  alpha: [[0.2, 0], [0.5, 1], [3.0, 1], [3.4, 0]], draw(ctx, { t, tones }) {
  const hx = kv([[0.5, 745], [1.35, 745], [1.9, 815], [2.55, 815], [3.4, 950]], t);
  const hy = kv([[0.5, 270], [1.1, 270], [1.35, TOP - 36, 'in'], [1.6, 275], [2.3, 270], [2.55, TOP - 36, 'in'], [2.8, 275], [3.4, 200]], t);
  const rot = kv([[0.5, -0.35], [1.1, -0.45], [1.35, 0], [1.7, -0.4], [2.3, -0.45], [2.55, 0], [2.9, -0.4]], t);
  ctx.translate(hx, hy); ctx.rotate(rot);
  ctx.lineCap = 'round';
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(150, -120); ctx.stroke();
  ctx.strokeStyle = tones.seed; ctx.lineWidth = 14; ctx.stroke();
  ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.rect(-42, -18, 84, 38); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.globalAlpha *= 0.5; ctx.fillRect(-36, -13, 60, 7);
} };
const hits = DENTS.map(([t0, x]) => ring([x, TOP - 12], { t0, r: 50, tone: 'gold' })[0]);
const fadeIn = (L) => (L.id === 'led-glow' || L.id === 'led-rays' ? L : { ...L, alpha: [[3.1, 0], [3.5, 1]] });

export class CopperOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A flat copper strip lies on a workbench and a hammer dents it twice. '
    + 'Then the strip is wired into a loop with a small battery, and the LED glows bright. '
    + 'Kabir stands with his hands on his hips. The question appears: Hammered copper still '
    + 'lights the LED. How?';
  static OPEN = opener({
    backdrop: '../../media/L02-01-04/open-bg.jpg',
    question: 'Hammered copper still lights the LED. How?',
    duration: 10,
    camera: [[0,672,384,1],[0.8,680,400,1.5],[6.5,680,410,1.5],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      strip,
      hammer,
      ...hits,
      ...ledCircuit([500,316], [500,347], {"batW":210,"probes":[[664,TOP - 18],[886,TOP - 18]],"lit":[[3.9,0],[4.25,1]]}).map(fadeIn),
      ...ring([500,246], {"t0":4.2,"r":80,"tone":"flame"}),
      ...cast("kabir-hands-hips", "right", {"t":4.8,"h":0.42}),
    ],
  });
}
