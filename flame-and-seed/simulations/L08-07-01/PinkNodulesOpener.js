// hand-tuned (P-105-08): a young plant with its roots seen in the soil bank; pink lumps form; sugar runs down, nitrogen runs up
/**
 * PinkNodulesOpener - lesson 08-07-01 opener (motif: pink-lumps). At the field edge a young plant
 * stands on the bank, its roots seen in the cut soil below. Pink lumps swell on the roots. Gold sugar
 * runs down the stem into the lumps; blue nitrogen runs back up from them, and the plant grows new leaves.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, zip } from '../shared/OpenerKit.js';

const SY = 615, PX = 640;
const ROOTS = [[[PX, SY], [PX - 6, SY + 120]], [[PX - 3, SY + 30], [PX - 80, SY + 90]], [[PX - 4, SY + 60], [PX + 70, SY + 110]], [[PX - 2, SY + 20], [PX + 60, SY + 50]]];
const LUMPS = [[PX - 50, SY + 71], [PX + 42, SY + 89], [PX - 5, SY + 100], [PX + 40, SY + 38]];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

function leafAt(ctx, tones, x, y, a, s) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(30, 0, 30, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.5));
  ctx.globalAlpha = A * seen; ctx.lineCap = 'round';
  // roots in the cut bank
  ctx.strokeStyle = tones.lite;
  ROOTS.forEach(([a, b], i) => { ctx.lineWidth = i ? 4 : 6; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2 + 8, (a[1] + b[1]) / 2 + 10, b[0], b[1]); ctx.stroke(); });
  // stem and leaves (two more open once the nitrogen arrives)
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(PX, SY); ctx.quadraticCurveTo(PX - 10, SY - 100, PX, SY - 200); ctx.stroke();
  ctx.strokeStyle = tones.leaf; ctx.lineWidth = 8; ctx.stroke();
  leafAt(ctx, tones, PX, SY - 196, -2.5, 1); leafAt(ctx, tones, PX, SY - 196, -0.6, 1);
  leafAt(ctx, tones, PX - 4, SY - 120, -2.9, 0.9); leafAt(ctx, tones, PX - 4, SY - 120, -0.25, 0.9);
  const grow = sm(cl((t - 4.1) / 0.8));
  leafAt(ctx, tones, PX - 6, SY - 60, -3.0, grow * 1.1); leafAt(ctx, tones, PX - 6, SY - 60, -0.15, grow * 1.1);
  leafAt(ctx, tones, PX, SY - 158, -2.2, grow); leafAt(ctx, tones, PX, SY - 158, -0.9, grow);
  // the pink lumps
  LUMPS.forEach(([x, y], i) => {
    const g = sm(cl((t - 1.2 - i * 0.2) / 0.5));
    if (g <= 0) return;
    ctx.globalAlpha = A * seen; ctx.fillStyle = tones.lite; ctx.beginPath(); ctx.arc(x, y, 15 * g, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A * seen * 0.55; ctx.fillStyle = tones.flame; ctx.fill();
    ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5; ctx.stroke();
  });
  ctx.globalAlpha = A;
} };

export class PinkNodulesOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. At the field edge a young plant stands on the bank, its roots seen in '
    + 'the cut soil below. Pink lumps swell on the roots. Gold sugar runs down the stem into the lumps, '
    + 'and blue nitrogen runs back up from them. The plant opens new leaves. Ajji leans in. The question '
    + 'appears: What deal does the plant make with bacteria?';
  static OPEN = opener({
    backdrop: '../../media/L08-07-01/open-bg.jpg',
    question: 'What deal does the plant make with bacteria?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 460, 1.25], [6.5, 660, 460, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...zip('sugar1', [PX, SY - 190], LUMPS[0], { t0: 2.0, dur: 0.9, tone: 'gold', bend: 30 }),
      ...zip('sugar2', [PX, SY - 190], LUMPS[1], { t0: 2.3, dur: 0.9, tone: 'gold', bend: 30 }),
      ...zip('nitro1', LUMPS[2], [PX, SY - 190], { t0: 3.1, dur: 0.9, tone: 'water', bend: -30 }),
      ...zip('nitro2', LUMPS[3], [PX, SY - 190], { t0: 3.4, dur: 0.9, tone: 'water', bend: -30 }),
      ...ring([PX, SY + 70], { t0: 5.8, r: 170, tone: 'flame' }),
      ...cast('ajji-lean-in', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
