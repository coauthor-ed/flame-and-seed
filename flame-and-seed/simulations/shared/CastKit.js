/**
 * CastKit - the story's recurring people, drawn once for every scene that needs them.
 * Not a scene: no class export.
 *
 *   drawKabir(ctx, c, x, y, s, mood, t)  Kabir, 8: his head only; bottom of the neck at (x, y).
 *   drawKabirBody(ctx, c, x, y, h, pose, o)  Kabir whole, side-on, feet on (x, y) (KabirRig.js).
 *   repaintWhenCastLoads(scene)          a canvas scene repaints once when the art has decoded.
 *
 * Kabir is the owner's art (media/cast/kabir-*.png, Q-21 portraits; mood -> file per
 * media/cast/CAST-MAP.md). The images load once per page, from this module's own URL, into a
 * module-level cache. Until they have decoded, the old line drawing below is drawn instead
 * (colours from theme tokens only: mixes of --sim-flame / --sim-warning / --sim-waste); then
 * every canvas that drew the fallback gets a 'castkit-ready' event, and a scene listening for
 * it (StoryScene does; a plain CanvasSimulation calls repaintWhenCastLoads) repaints once,
 * so a scene at rest (CONTINUOUS = false) does not keep the old face.
 */
import { mix, lighten, darken } from './StoryKit.js';
// Kabir with a full body (cut-out puppet of the owner's side-on parts): see KabirRig.js.
export { drawKabirBody, kabirPose, blendPose, kabirBodyReady } from './KabirRig.js';

// Kabir's head, line art traced by the author in Inkscape from the story art (kabir1.svg,
// mm units). One path: hair, face outline, ear, brows, eyes, nose, smile, collar.
const KABIR_D = (
  'm 43.481996,175.73718 c -1.92048,-3.10739 -3.58184,-8.28063 -3.58184,-11.15333 0,-0.92464 -0.117' +
  '77,-1.35999 -0.39687,-1.46709 -0.21828,-0.0838 -0.39688,-0.33118 -0.39688,-0.54981 0,-0.29883 0.' +
  '21348,-0.36516 0.8599,-0.26717 0.47294,0.0717 1.87193,0.28353 3.10885,0.47076 1.23693,0.18722 2.' +
  '65608,0.34995 3.15367,0.36161 l 0.90471,0.0212 0.95965,-2.77812 c 0.5278,-1.52797 1.18086,-3.388' +
  '91 1.45124,-4.13542 0.47378,-1.30812 0.47456,-1.40879 0.0217,-2.77813 -0.25845,-0.78145 -0.54472' +
  ',-2.0066 -0.63615,-2.72255 -0.1604,-1.25598 -0.21664,-1.32775 -1.60045,-2.04238 -2.54293,-1.3132' +
  '1 -4.35601,-3.46943 -5.44738,-6.47831 -1.26679,-3.49253 -1.11626,-7.09023 0.43772,-10.46165 0.84' +
  '358,-1.83016 0.85085,-1.87974 0.54061,-3.68886 -0.4229,-2.46621 -0.39598,-5.98683 0.0659,-8.6110' +
  '9 0.49736,-2.82599 2.57506,-7.91853 3.76384,-9.22529 0.26733,-0.29386 1.17674,-1.33111 2.0209,-2' +
  '.30499 1.57287,-1.81455 4.27905,-3.81191 6.90602,-5.09717 0.81456,-0.39853 1.48062,-0.79992 1.48' +
  '015,-0.89198 -4.8e-4,-0.0921 -0.86368,-0.51691 -1.91823,-0.9441 -3.13086,-1.268298 -3.7675,-1.89' +
  '4418 -2.57512,-2.532568 1.01995,-0.54586 3.18098,0.14826 5.06145,1.625738 0.53027,0.41662 1.0687' +
  '4,0.75749 1.19661,0.75749 0.12787,0 0.38975,-0.68461 0.58195,-1.521348 0.50001,-2.17678 1.56071,' +
  '-3.97231 3.03577,-5.13886 2.08756,-1.65094 3.21885,-1.12068 2.03316,0.95299 -1.66721,2.91581 -2.' +
  '4017,4.38431 -2.19288,4.38431 0.12658,0 0.7001,-0.3424 1.27447,-0.76089 2.87152,-2.09218 7.22708' +
  ',-3.90625 11.23077,-4.67757 5.91646,-1.13981 13.36232,0.39682 19.53488,4.03147 1.06705,0.62832 1' +
  '.98331,1.1424 2.03614,1.1424 0.17078,0 6.304954,4.274408 7.533144,5.249238 7.09781,5.6336 13.104' +
  '59,11.27596 12.81306,12.03569 -0.18111,0.47196 -2.62827,0.77739 -4.37358,0.54587 -0.71265,-0.094' +
  '5 -1.29573,-0.0905 -1.29573,0.009 0,0.0995 0.48675,0.89767 1.08167,1.77372 2.3113,3.40354 2.9813' +
  '1,5.81579 3.00351,10.81355 0.0171,3.85192 -0.49417,7.36684 -1.10571,7.60151 -0.49392,0.18953 -1.' +
  '71619,-1.00835 -3.26944,-3.20421 -1.39363,-1.97021 -1.44463,-1.9549 -1.65649,0.4975 -0.14782,1.7' +
  '1105 -0.59588,3.20035 -4.8557,16.13958 -3.01579,9.16047 -3.94881,11.40243 -5.975924,14.35947 -3.' +
  '72922,5.43999 -11.7936,10.04754 -17.68275,10.10297 -0.75357,0.007 -1.35103,0.16413 -1.55375,0.40' +
  '839 -0.2724,0.32822 -1.2318,0.39688 -5.54615,0.39688 h -5.21676 l -0.90677,-0.99219 c -1.93956,-' +
  '2.12227 -3.41499,-4.50547 -4.8653,-7.85871 -0.37463,-0.86617 -1.13933,-2.17586 -1.69934,-2.91042' +
  ' -2.39833,-3.14584 -4.61102,-8.4054 -3.32922,-7.91353 0.21828,0.0838 0.39687,0.44459 0.39687,0.8' +
  '0183 0,1.18329 2.25336,5.37379 3.93663,7.32081 2.0445,2.36486 2.65004,2.97179 3.98989,3.99913 0.' +
  '80641,0.61831 2.36415,1.66774 3.46167,2.33209 6.87484,4.16144 11.76971,4.67472 18.11683,1.89977 ' +
  '0.43874,-0.19183 1.1033,-0.46495 1.47679,-0.60695 1.17446,-0.44653 4.36178,-2.62433 5.90483,-4.0' +
  '3459 1.58726,-1.45066 4.25563,-5.22429 5.280284,-7.46739 0.34443,-0.75399 1.25188,-3.27589 2.016' +
  '56,-5.60423 0.76468,-2.32833 1.48363,-4.47146 1.59766,-4.7625 0.18436,-0.47052 2.5792,-8.0105 3.' +
  '19341,-10.05416 0.13121,-0.43657 0.47654,-1.55756 0.76742,-2.4911 0.29088,-0.93354 0.52887,-1.84' +
  '422 0.52887,-2.02375 0,-0.17952 -1.39899,-1.43925 -3.10886,-2.7994 -1.70987,-1.36015 -4.83419,-4' +
  '.17017 -6.942934,-6.24448 -2.10874,-2.07432 -3.86491,-3.77148 -3.9026,-3.77148 -0.19509,0 -0.023' +
  '3,0.94706 0.30465,1.6798 0.61054,1.36402 2.00807,5.16075 2.00807,5.45541 0,0.15022 -0.18348,0.27' +
  '312 -0.40774,0.27312 -0.44033,0 -6.19489,-2.85626 -7.92664,-3.93437 -0.58208,-0.36238 -1.29794,-' +
  '0.78625 -1.59079,-0.94194 -3.02134,-1.60622 -7.0307,-4.48671 -8.58808,-6.17004 -0.97609,-1.05503' +
  ' -1.91879,-1.91823 -2.09491,-1.91823 -0.34268,0 -0.25458,1.64595 0.27204,5.08269 0.14962,0.97647' +
  ' 0.19553,1.8992 0.10201,2.05052 -0.48717,0.78825 -2.32163,-0.23345 -4.91479,-2.73726 -0.86465,-0' +
  '.83487 -1.6781,-1.45244 -1.80765,-1.37237 -0.12955,0.0801 -0.31861,0.58836 -0.42014,1.12955 -0.2' +
  '4513,1.30661 -1.53726,4.01646 -2.30914,4.8427 -0.67023,0.71743 -1.90582,1.75052 -2.84799,2.38125' +
  ' -2.60499,1.74388 -2.83161,2.03891 -4.23181,5.50913 -1.89945,4.70755 -2.07524,5.07052 -2.54239,5' +
  '.24978 -0.7728,0.29655 -1.00375,-0.42131 -1.2153,-3.77737 -0.26506,-4.20514 -0.84412,-5.44786 -3' +
  '.22803,-6.92773 -1.34679,-0.83605 -1.74423,-0.95237 -3.29781,-0.96523 -1.45537,-0.012 -1.97615,0' +
  '.10955 -2.95709,0.69046 -5.04689,2.98875 -6.26948,10.44901 -2.63944,16.10592 1.33307,2.07741 2.7' +
  '9587,3.19867 5.3196,4.07757 1.39475,0.48573 2.10331,0.51004 2.99705,0.10283 0.37126,-0.16916 0.7' +
  '3198,-0.25061 0.80159,-0.181 0.0696,0.0696 -0.41439,1.66652 -1.07556,3.5487 -0.66117,1.88218 -1.' +
  '38811,3.9574 -1.61544,4.61159 -0.22732,0.65419 -0.99398,2.66829 -1.70368,4.47577 -0.7097,1.80748' +
  ' -1.29037,3.63249 -1.29037,4.05557 0,2.03586 2.43946,7.49306 4.28857,9.59376 0.72648,0.82533 0.9' +
  '1898,1.19067 0.62736,1.19067 -1.21121,0 -4.56973,-6.1916 -5.20432,-9.59444 -0.16927,-0.9077 -0.3' +
  '4309,-1.78511 -0.38627,-1.94982 -0.0915,-0.34914 -1.93443,-0.79518 -4.28628,-1.03739 l -1.65365,' +
  '-0.17031 v 1.61834 c 0,2.58291 1.23428,6.78921 2.82058,9.61226 0.597,1.06247 0.74419,1.52136 0.4' +
  '8797,1.52136 -0.2018,0 -0.436,-0.11182 -0.52046,-0.24848 z m 72.485874,-0.41988 c 1.22777,-0.756' +
  '2 1.45521,-0.79793 1.45521,-0.26699 0,0.50372 -0.82752,0.93752 -1.76854,0.92709 -0.73458,-0.008 ' +
  '-0.73019,-0.0174 0.31333,-0.6601 z M 83.276256,159.97847 c -2.28822,-0.62809 -4.38184,-2.09851 -' +
  '5.17683,-3.63584 -0.40715,-0.78735 -0.26433,-1.44241 0.15746,-0.72223 1.41839,2.42178 3.90204,3.' +
  '96109 6.39113,3.96109 0.73478,0 1.02506,0.11239 1.02506,0.39688 0,0.46982 -0.6855,0.46985 -2.396' +
  '82,10e-5 z m 2.54234,-6.44339 c 0.13825,-0.12407 0.84667,-0.38297 1.57427,-0.57533 3.00924,-0.79' +
  '56 3.3038,-1.60328 1.35312,-3.71025 -0.90891,-0.98174 -1.51143,-1.91597 -1.7201,-2.66712 -0.2955' +
  '2,-1.06374 -0.26089,-1.30266 0.43343,-2.99068 0.41503,-1.00902 0.91534,-1.88817 1.1118,-1.95365 ' +
  '0.40872,-0.13624 0.36152,0.0794 -0.54622,2.496 -0.55977,1.49021 -0.57879,1.70621 -0.24049,2.7312' +
  '6 0.23643,0.71638 0.82146,1.52136 1.64155,2.25869 1.89132,1.70046 1.59909,2.97553 -0.94697,4.131' +
  '79 -1.08715,0.49372 -3.13938,0.70916 -2.66039,0.27929 z m 8.72482,-6.90503 c -0.69868,-1.3511 -0' +
  '.46967,-2.34842 0.86878,-3.78346 1.72043,-1.84458 3.50065,0.34361 2.27086,2.79127 -0.92435,1.839' +
  '74 -2.45175,2.32243 -3.13964,0.99219 z m -17.8869,-4.81439 c -0.42917,-0.80189 -0.15509,-2.67535' +
  ' 0.53269,-3.64125 1.03365,-1.45163 2.89813,-0.93849 2.91921,0.80342 0.0287,2.36943 -2.56252,4.49' +
  '967 -3.4519,2.83783 z m -23.81741,-0.93782 c -0.0141,-0.11773 -0.009,-0.63078 0.0108,-1.1401 0.0' +
  '498,-1.26571 -1.00322,-3.28279 -1.77061,-3.39178 -0.58082,-0.0825 -1.9709,0.71695 -2.66035,1.529' +
  '98 -0.18963,0.22363 -0.51865,0.79355 -0.73115,1.26649 -0.39391,0.87668 -0.90844,1.15586 -0.90844' +
  ',0.49292 0,-0.85419 1.7442,-2.92534 2.97657,-3.53452 0.69122,-0.34168 1.25677,-0.77441 1.25677,-' +
  '0.96161 0,-0.41743 -1.07937,-1.48251 -2.57969,-2.54556 -0.97984,-0.69426 -1.44243,-1.32259 -0.97' +
  '371,-1.32259 0.36786,0 2.49143,1.6458 3.27485,2.53807 1.67341,1.9059 3.26919,6.57908 2.4248,7.10' +
  '094 -0.16179,0.1 -0.30571,0.0855 -0.31981,-0.0322 z m 47.915224,-2.03785 c -0.50932,-0.33112 -1.' +
  '819014,-1.05985 -2.910414,-1.61939 -2.52739,-1.29576 -2.91042,-1.63026 -2.91042,-2.54164 0,-1.00' +
  '628 0.7243,-1.36894 2.11152,-1.05725 2.48247,0.55777 6.400924,4.20563 5.905224,5.49742 -0.20094,' +
  '0.52363 -1.14587,0.40351 -2.19591,-0.27914 z m -24.546674,-7.05166 c -1.34968,-0.1106 -2.6296,-0' +
  '.2685 -2.84427,-0.35087 -1.29055,-0.49523 0.79804,-1.86097 3.57388,-2.33697 2.20704,-0.37846 5.1' +
  '198,0.0245 5.91335,0.81803 0.46172,0.46172 0.48273,0.61357 0.18445,1.33368 -0.33638,0.81208 -0.3' +
  '3797,0.8126 -2.35502,0.77492 -1.11014,-0.0207 -3.12271,-0.1282 -4.47239,-0.23879 z'
);
// Skin under the line art, same units: the face (running up under the hair, round the ear,
// stopping at the jaw) and the neck, cut off where the drawing ends.
const KABIR_FACE = [
  [58, 114], [80, 106], [100, 115], [111, 126], [108, 137], [100, 161], [94, 169], [82, 175],
  [72, 177], [64, 170], [58, 158], [52.5, 152], [46, 151], [42, 146], [41.5, 140], [43, 133.5],
  [45, 129], [50, 126.5], [55, 127],
];
const KABIR_NECK = [[52.5, 150], [58, 158], [64, 170], [70, 177.5], [53.5, 177.5], [49, 165], [52.5, 152]];
const KABIR_K = 1.4;            // px per unit at s = 1
const KABIR_OX = 78, KABIR_OY = 177.5;  // unit point that lands on (x, y): neck bottom
let kabirPath = null;

// -- The owner's art --------------------------------------------------------------------
// Per file: ax = head centre x, ay = bottom of the neck (top of the collar), h = hair top to
// neck bottom, all in the 320 px portrait's pixels (measured, Q-22). Scaled so the head is as
// tall as the old drawing's (OLD_HEAD_H px at s = 1) and centred on x as the old one was.
const OLD_HEAD_H = 118;
const KABIR_ART = {
  default: { file: 'kabir-default.png', ax: 159, ay: 275, h: 251 },
  think: { file: 'kabir-think.png', ax: 156, ay: 276, h: 252 },
  // 'proud' takes the delighted head: CAST-MAP's kabir-proud.png is the arms-crossed pose cut
  // square at the elbows, a hard edge wherever the bust is not tucked behind something.
  proud: { file: 'kabir-grin.png', ax: 158.5, ay: 275, h: 251 },
  oops: { file: 'kabir-oops.png', ax: 158.5, ay: 275, h: 251 },
  surprised: { file: 'kabir-surprised.png', ax: 160, ay: 274, h: 250 },
};
const ART_SIZE = 320;
const READY_EVENT = 'castkit-ready';
const artCache = new Map();          // mood -> HTMLImageElement, only once decoded
const MOOD_ALIAS = { grin: 'proud' };
const waiting = new Set();           // canvases that drew the fallback, told once the art is in
let artState = 'idle';               // idle -> loading -> done

function loadArt() {
  if (artState !== 'idle') return;
  if (typeof Image === 'undefined' || typeof URL === 'undefined') { artState = 'done'; return; }
  artState = 'loading';
  const jobs = Object.entries(KABIR_ART).map(([mood, a]) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = new URL(`../../media/cast/${a.file}`, import.meta.url).href;
    const ok = img.decode ? img.decode() : new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    return ok.then(() => { if (img.naturalWidth > 0) artCache.set(mood, img); });
  });
  Promise.allSettled(jobs).then(() => {
    artState = 'done';
    if (!artCache.size) { waiting.clear(); return; }
    const list = [...waiting];
    waiting.clear();
    list.forEach((cv) => { try { cv.dispatchEvent(new Event(READY_EVENT)); } catch (_) { /* no DOM */ } });
  });
}
loadArt();

/** A plain CanvasSimulation scene that draws Kabir calls this once from setup(): it repaints
 *  once (refreshTheme: the base classes' idempotent dt = 0 redraw) when the art arrives. */
export function repaintWhenCastLoads(scene) {
  const cv = scene && scene.canvas;
  if (cv && cv.addEventListener) cv.addEventListener(READY_EVENT, () => scene.refreshTheme?.());
}

function artFor(mood) {
  mood = MOOD_ALIAS[mood] || mood;
  return artCache.get(mood) ? mood : artCache.get('default') ? 'default' : null;
}

/**
 * Kabir, 8: his head, bottom of the neck at (x, y) (tuck it behind a counter). The owner's
 * art once decoded, else the old drawing. mood: 'proud' (delighted; little bob),
 * 'oops' (puzzled; head jolts back), 'think' (hand on chin; tilt, dots), 'grin', 'surprised',
 * anything else the curious face.
 */
export function drawKabir(ctx, c, x, y, s, mood, t) {
  const key = artFor(mood);
  if (key) {
    drawKabirArt(ctx, c, x, y, s, mood, t, key);
    return;
  }
  if (artState !== 'done' && ctx && ctx.canvas) waiting.add(ctx.canvas);
  drawKabirLines(ctx, c, x, y, s, mood, t);
}

/** The owner's art: head centred on x, bottom of the neck on y, the old drawing's head height.
 *  Motion kept from the old drawing because it works on a bitmap: a bob ('proud'), a tilt
 *  about the neck ('oops' jolts, 'think' leans), and the thinking dots beside the head. The
 *  old sweat drop is dropped: it sat on the face, and the art is used as is. */
function drawKabirArt(ctx, c, x, y, s, mood, t, key) {
  const a = KABIR_ART[key];
  const img = artCache.get(key);
  const k = (OLD_HEAD_H * s) / a.h;
  const tilt = mood === 'oops' ? -0.07 + Math.sin(t * 9) * 0.012 : mood === 'think' ? 0.06 : 0;
  const bob = mood === 'proud' ? Math.sin(t * 2.4) * 1.5 : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(tilt);
  ctx.drawImage(img, -a.ax * k, -a.ay * k, ART_SIZE * k, ART_SIZE * k);
  ctx.restore();
  if (mood === 'think') {
    // The old dots, same place: unit (116 + 7i, 104 - 7i) with the neck at unit (78, 177.5).
    const u = KABIR_K * s;
    [0, 1, 2].forEach((i) => {
      ctx.beginPath();
      ctx.arc(x + (116 + i * 7 - KABIR_OX) * u, y + (104 - i * 7 - KABIR_OY) * u,
        (1.6 + i * 0.8 + 0.3 * Math.sin(t * 3 + i)) * u, 0, Math.PI * 2);
      ctx.fillStyle = c.labelMuted;
      ctx.fill();
    });
  }
}

/** The old code-drawn head: the fallback until the art has decoded (and where no Image exists). */
function drawKabirLines(ctx, c, x, y, s, mood, t) {
  if (!kabirPath && typeof Path2D !== 'undefined') kabirPath = new Path2D(KABIR_D);
  const sk = lighten(mix(c.flame, c.warning, 0.4), 0.3);
  const ink = darken(mix(c.flame, c.waste, 0.5), 0.72);
  const k = KABIR_K * s;
  const tilt = mood === 'oops' ? -0.07 + Math.sin(t * 9) * 0.012 : mood === 'think' ? 0.06 : 0;
  const bob = mood === 'proud' ? Math.sin(t * 2.4) * 1.5 : 0;
  const poly = (pts) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-KABIR_OX, -KABIR_OY);
  // Head (skin, then line art), tilting about the neck.
  ctx.save();
  ctx.translate(66, 178 + bob / k);
  ctx.rotate(tilt);
  ctx.translate(-66, -178);
  poly(KABIR_NECK);
  ctx.fillStyle = sk;
  ctx.fill();
  poly(KABIR_FACE);
  ctx.fillStyle = sk;
  ctx.fill();
  if (kabirPath) {
    ctx.fillStyle = ink;
    ctx.fill(kabirPath);
  }
  ctx.restore();
  // Mood extras.
  if (mood === 'oops') {
    ctx.beginPath();
    ctx.moveTo(118, 118);
    ctx.quadraticCurveTo(124, 128, 121, 132);
    ctx.quadraticCurveTo(116, 134, 115, 129);
    ctx.quadraticCurveTo(115, 124, 118, 118);
    ctx.fillStyle = lighten(c.s1, 0.35);
    ctx.fill();
  } else if (mood === 'think') {
    [0, 1, 2].forEach((i) => {
      ctx.beginPath();
      ctx.arc(116 + i * 7, 104 - i * 7, 1.6 + i * 0.8 + 0.3 * Math.sin(t * 3 + i), 0, Math.PI * 2);
      ctx.fillStyle = c.labelMuted;
      ctx.fill();
    });
  }
  ctx.restore();
}
