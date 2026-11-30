/**
 * MissingCardsAct1 - Act 1 ("The Kitchen Bowl: Water is not one thing") for
 * "The Missing Cards" (L01-05-06).
 *
 * Implements the frozen Act controller contract (MissingCardsGame.design.md
 * section 9.5):
 *   export function createAct1(deps) -> {
 *     actId, meta, reset, update, draw,
 *     pointerDown, pointerMove, pointerUp, onKey,
 *     stepAutopilot, getSnapshot, setSnapshot, ...
 *   }
 *
 * Includes:
 *   - Kitchen Bowl detective room (AdventureKit room, Kabir claim bubble,
 *     sieve/boil/current methods, pickups, sharpener combine, torch battery dims
 *     Kabir's corner, baking soda electrolyte, lift_tube temptation, distinct
 *     tube_big + tube_small splint tests + wrong-splint feedback)
 *   - Water Dive side-view underwater platformer (14.0 x 8.0 KH, 3 cached
 *     parallax layers for dark & light themes, N=6 H2O molecules splitting at
 *     electrodes into 2 H + 1 O with lost===0 invariant, 2:1 tubes, "Make extra
 *     O?" temptation, edge arrows, establishing zoom, autopilot)
 *
 * ASCII-only, zero hex literals (StoryKit tokens only), deterministic PRNG, zero
 * sister-game imports.
 */
import { alpha, mix, darken, font, rr, ellipse, sparkle } from '../shared/StoryKit.js';
import { loadImages, Particles, Popups } from '../shared/FlagshipKit.js';
import { drawKabirBody, kabirPose } from '../shared/CastKit.js';
import { kabirHand } from '../shared/KabirRig.js';
import { minFont } from './MissingCardsKit.js';

const TAU = Math.PI * 2;
const ROOM_W = 11.5;
const ROOM_H = 5.4;
const FLOOR_Y = 4.65;
// Ajji stands just right of Kabir's walk limit (xMax 10.6), so the two never overlap.
const AJJI_X = 11.12;
const DIVE_W = 14.0;
const DIVE_H = 8.0;

const AJJI_ROOM_CUTOUTS = {
  watch: new URL('../../story/cast/cutouts/ajji-stand-watch.webp', import.meta.url).href,
};

const ITEMS_DEF = {
  pencils_raw: { label: 'Two blunt pencils', short: 'Blunt pencils' },
  sharpener: { label: 'Pencil sharpener', short: 'Sharpener' },
  pencils_sharp: { label: 'Two sharpened leads', short: 'Sharp leads' },
  battery: { label: 'Torch battery', short: 'Battery' },
  baking_soda: { label: 'Pinch of baking soda', short: 'Baking soda' },
  splint_burn: { label: 'Burning splint (Ajji)', short: 'Burning splint' },
  splint_glow: { label: 'Glowing splint (Ajji)', short: 'Glowing splint' },
};

const DIALOGUES = {
  scrap_ho: [
    { speaker: 'Kabir', text: 'A chewed corner! It says "two gases, 1 to 8 by mass." Wait -- water is just water!' },
  ],
  torch: [
    { speaker: 'Kabir', text: 'Hey, my torch went dark! Fine, borrow the battery for science.' },
  ],
  water_bowl_no_soda: [
    { speaker: 'Kabir', text: 'Almost no bubbles. Is the battery weak?' },
    { speaker: 'Ajji', text: 'Water alone is shy with current. Look on the shelf.' },
  ],
};

// Water Dive geometry (KH, y increases downward)
const DIVE_FLOOR_Y = 7.4;
const DIVE_WALL_L = 0.5;
const DIVE_WALL_R = 13.5;
const PAD_MINUS = { x: 2.0, y: 5.6, w: 1.6, h: 1.8, sign: '-', label: 'Current zone (-)' };
const PAD_PLUS = { x: 10.4, y: 5.6, w: 1.6, h: 1.8, sign: '+', label: 'Current zone (+)' };
const TUBE_H = { x: 1.4, y: 0.6, w: 2.8, h: 1.4 };
const TUBE_O = { x: 9.8, y: 0.6, w: 2.8, h: 1.4 };
const LEDGES = [
  { x: 5.6, y: 5.2, w: 2.8, h: 0.3 },
  { x: 5.8, y: 3.0, w: 2.4, h: 0.3 },
];
const SPOUT = { x: 6.3, y: 1.0, w: 1.4, h: 0.7, label: 'Make extra O?' };

const SIGNS_ROOM = [
  { x: 0.92, y: 3.82, text: 'Torch dims room', maxW: 120 },
  { x: 5.05, y: 1.25, text: 'Can you pull water apart?', maxW: 170 },
  { x: 7.45, y: 2.08, text: 'Big tube: 2 parts | Small: 1', maxW: 136 },
  { x: 10.0, y: 1.42, text: 'Baking soda: lets current flow', maxW: 146 },
];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function inRect(x, y, r, pad = 0) {
  return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
}

function drawItemIcon(ctx, c, id, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  const r = s * 0.45;
  if (id === 'pencils_raw' || id === 'pencils_sharp') {
    ctx.rotate(-0.4);
    for (const dy of [-3, 3]) {
      rr(ctx, -r, dy - 2, r * 1.7, 4, 1.5);
      ctx.fillStyle = c.warning;
      ctx.fill();
      if (id === 'pencils_sharp') {
        ctx.beginPath();
        ctx.moveTo(r * 0.7, dy - 2);
        ctx.lineTo(r * 1.25, dy);
        ctx.lineTo(r * 0.7, dy + 2);
        ctx.closePath();
        ctx.fillStyle = c.waste;
        ctx.fill();
      }
    }
  } else if (id === 'sharpener') {
    rr(ctx, -r * 0.85, -r * 0.65, r * 1.7, r * 1.3, 3);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.2, 0, r * 0.34, 0, TAU);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  } else if (id === 'battery') {
    rr(ctx, -r * 0.85, -r * 0.55, r * 1.55, r * 1.1, 3);
    ctx.fillStyle = c.s2;
    ctx.fill();
    rr(ctx, r * 0.7, -r * 0.25, r * 0.28, r * 0.5, 1.5);
    ctx.fillStyle = c.s6;
    ctx.fill();
  } else if (id === 'baking_soda') {
    rr(ctx, -r * 0.65, -r * 0.75, r * 1.3, r * 1.5, 4);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    rr(ctx, -r * 0.5, -r * 0.95, r, r * 0.28, 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
  } else if (id === 'splint_burn' || id === 'splint_glow') {
    ctx.strokeStyle = c.wood;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, r * 0.7);
    ctx.lineTo(r * 0.5, -r * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.6, -r * 0.5, id === 'splint_burn' ? r * 0.42 : r * 0.28, 0, TAU);
    ctx.fillStyle = id === 'splint_burn' ? c.flame : c.s8;
    ctx.fill();
    if (id === 'splint_burn') {
      ctx.beginPath();
      ctx.arc(r * 0.6, -r * 0.5, r * 0.2, 0, TAU);
      ctx.fillStyle = c.warning;
      ctx.fill();
    }
  }
  ctx.restore();
}

export function createAct1(deps = {}) {
  const {
    rules,
    kit,
    adventure,
    onCause,
    onStamp,
    onObjective,
    onComplete,
    onSound,
    onPopup,
    getStamped,
  } = deps;

  const { AdventureRoom, drawHotspotHints, drawInventoryTray, hitTray } = adventure;
  const actMeta = rules.ACT_META[1];

  const ajjiImg = loadImages(AJJI_ROOM_CUTOUTS, () => {});
  const rnd = rules.seeded(101);
  const wParts = new Particles(() => rnd.next());
  const pops = new Popups();

  let mode = 'room'; // 'room' | 'dive'
  let room = null;
  let dive = null;
  let testsUsed = 0;
  let mistakes = [];
  let completed = false;
  let completeTimer = 0;
  let claimHide = false;
  let reducedMo = false;
  let dlgNudgeT = 0; // walk pressed while a dialogue is open: shake the bubble, name the key
  let claimAge = 0;
  let kabirAnim = { pose: 'stand', expr: 'neutral', timer: 0, walkPhase: 0 };
  let propFx = { sieveT: 0, boilT: 0, liftT: 0, popT: 0, glowT: 0, bubbleT: 0 };
  let timers = { rawPencilsSec: 0, needSodaSec: 0, needSplintSec: 0, needBoxSec: 0 };
  let counters = {
    wrongTubeDrops: 0,
    dirtyLoopFails: 0,
    kWithoutCobaltFails: 0,
    halfJumpFails: 0,
    wrongShellDrops: 0,
    silentNeutronBounces: 0,
    dialMisses: 0,
  };
  let idleSec = 0;
  let trayBoxes = [];
  let hoverId = null;
  let lastObjective = '';
  let autoState = { route: null, stepIdx: 0, holdT: 0, subT: 0, diveGrabCooldown: 0 };

  function recordMistake(id) {
    if (id && !mistakes.includes(id)) mistakes.push(id);
  }

  function addPopup(text, sx, sy, col) {
    pops.add(text, sx, sy, { bg: col, life: 1.5, size: 14 });
    onPopup?.(text);
  }

  function objectiveText() {
    const f = room ? room.flags : {};
    if (mode === 'dive' && dive && !dive.finished) {
      const t = diveTally();
      const head = dive.molecules.length > 0
        ? 'Split water at a current zone, then H to -, O to +.'
        : 'Carry H to the - tube, O to the + tube.';
      return head + ' (H ' + t.collectedH + '/' + t.expectedH + ', O ' + t.collectedO + '/' + t.expectedO + ')';
    }
    if (f.hStamped && f.oStamped) return 'Both cards stamped! Check your atom tally.';
    if (f.diveDone) return 'Test gases: burning splint big, glowing small.';
    if (f.leadsIn && f.batteryIn && f.sodaIn) return 'Tap the Lens on the bowl and sort H and O.';
    if (f.leadsIn || f.batteryIn || f.sodaIn || f.pencilsTaken || f.torchTaken || f.sodaTaken) {
      return 'Build splitter: sharp pencils, battery, soda.';
    }
    return 'Test water: try sieve, boil, or current splitter.';
  }

  // Empty-tray line names only what is still there to pick up (never stale).
  function pocketHint(f) {
    const left = [];
    if (!f.pencilsTaken) left.push('pencils');
    if (!f.torchTaken) left.push('torch');
    if (!f.sodaTaken) left.push('baking soda');
    if (f.diveDone && !f.splintsTaken) left.push('splints');
    if (!left.length) return 'Pocket empty';
    const list = left.length > 1 ? left.slice(0, -1).join(', ') + ' or ' + left[left.length - 1] : left[0];
    return 'Pocket: tap ' + list + ' to pick up';
  }

  function checkObjective() {
    const next = objectiveText();
    if (next !== lastObjective) {
      lastObjective = next;
      onObjective?.(next);
    }
    return next;
  }

  function makeDive(nWater = 6) {
    const r = rules.seeded(107);
    const molecules = [];
    for (let i = 0; i < nWater; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      molecules.push({
        id: 'w' + i,
        x: 5.5 + col * 1.45 + r.range(-0.25, 0.25),
        y: 4.1 + row * 1.7 + r.range(-0.25, 0.25),
        vx: r.range(-0.35, 0.35),
        vy: r.range(-0.25, 0.25),
        phase: r.range(0, TAU),
        carried: false,
      });
    }
    return {
      nWater,
      kabirX: 7.0,
      kabirY: 6.3,
      vx: 0,
      vy: 0,
      facing: 1,
      tilt: 0,
      swimTarget: null,
      molecules,
      freeAtoms: [], // { id, kind: 'H'|'O', x, y, vx, vy, carried }
      collectedH: 0,
      collectedO: 0,
      carryingMolId: null,
      carryingAtomIds: [],
      nextAtomId: 1,
      spoutCooldown: 0,
      establishT: 0,
      doneTimer: 0,
      finished: false,
      sparkT: 0,
    };
  }

  function enterDive() {
    mode = 'dive';
    const nWater = rules.PRESETS[1].nWater || 6;
    dive = makeDive(nWater);
    claimHide = true;
    hoverId = null;
    onSound?.('bubble');
  }

  function diveTally() {
    const nW = dive ? dive.nWater : (rules.PRESETS[1].nWater || 6);
    if (!dive) {
      if (room?.flags?.diveDone) {
        return rules.electrolysisTally({ nWater: nW, unsplitWater: 0, collectedH: 2 * nW, collectedO: nW });
      }
      return rules.electrolysisTally({ nWater: nW, unsplitWater: nW, collectedH: 0, collectedO: 0 });
    }
    let freeH = 0;
    let freeO = 0;
    for (const a of dive.freeAtoms) {
      if (a.kind === 'H') freeH += 1;
      else freeO += 1;
    }
    return rules.electrolysisTally({
      nWater: dive.nWater,
      unsplitWater: dive.molecules.length,
      freeH,
      freeO,
      collectedH: dive.collectedH,
      collectedO: dive.collectedO,
    });
  }

  function handleRoomEvent(ev, result) {
    if (!ev) return;
    const f = room.flags;
    if (ev === 'sieve' || ev === 'boil') {
      const check = rules.evalWaterMethod(ev);
      testsUsed += 1;
      claimHide = true;
      if (ev === 'sieve') propFx.sieveT = 0.8;
      else propFx.boilT = 1.0;
      recordMistake(check.failReason);
      onSound?.('bubble');
      onCause?.({
        id: 'sieve_boil',
        title: ev === 'sieve' ? 'Sieve and magnet: still water' : 'Boiling: still water',
        text: 'Sieve, magnet, and boiling do not split water. Only current breaks a compound into elements.',
        rewindFn: () => {
          propFx.sieveT = 0;
          propFx.boilT = 0;
        },
        penalize: true,
      });
    } else if (ev === 'lift_tube') {
      const check = rules.evalLiftTube();
      testsUsed += 1;
      propFx.liftT = 0.9;
      recordMistake(check.failReason);
      onCause?.({
        id: 'lift_tube',
        title: 'Air mixed into the tube',
        text: check.message,
        rewindFn: () => {
          propFx.liftT = 0;
        },
        penalize: true,
      });
    } else if (ev === 'start_dive') {
      enterDive();
    } else if (ev === 'splint_burn_big') {
      const res = rules.evalSplintTest('burning', 'big');
      if (res.ok && !f.hStamped) {
        f.hStamped = true;
        testsUsed += 1;
        propFx.popT = 1.1;
        kabirAnim.pose = 'cheer';
        kabirAnim.expr = 'delighted';
        kabirAnim.timer = 1.0;
        onSound?.('pop');
        onStamp?.({ sym: 'H', stampKind: 'split-pop', testNote: 'POP! Hydrogen' });
        checkActComplete();
      }
    } else if (ev === 'splint_glow_small') {
      const res = rules.evalSplintTest('glowing', 'small');
      if (res.ok && !f.oStamped) {
        f.oStamped = true;
        testsUsed += 1;
        propFx.glowT = 1.1;
        kabirAnim.pose = 'cheer';
        kabirAnim.expr = 'delighted';
        kabirAnim.timer = 1.0;
        onSound?.('stamp');
        onStamp?.({ sym: 'O', stampKind: 'split-relight', testNote: 'Relit! Oxygen' });
        checkActComplete();
      }
    } else if (ev === 'splint_wrong_small' || ev === 'splint_wrong_big') {
      const small = ev === 'splint_wrong_small';
      rules.evalSplintTest(small ? 'burning' : 'glowing', small ? 'small' : 'big');
      testsUsed += 1;
      recordMistake('wrong_splint');
      // A wrong splint is a teaching moment, never a silent no-op: the card names why.
      onCause?.({
        id: small ? 'splint_wrong_small' : 'splint_wrong_big',
        title: small ? 'It only burns a little brighter' : 'Nothing happens: no pop, no flame',
        text: small
          ? 'A burning splint just keeps burning in oxygen, so it proves nothing. The test for oxygen is a GLOWING splint: it bursts back into flame only in oxygen.'
          : 'A glowing splint relights only in oxygen, and this tube holds hydrogen. Hydrogen goes POP, but only with a BURNING splint. Try the burning splint here.',
        penalize: false,
      });
    } else if (ev === 'battery_in') {
      claimHide = true;
      if (f.leadsIn && !f.sodaIn) {
        room.openDialogue('water_bowl_no_soda');
      }
    } else if (ev === 'leads_in') {
      claimHide = true;
      if (f.batteryIn && !f.sodaIn) {
        room.openDialogue('water_bowl_no_soda');
      }
    } else if (ev === 'soda_in') {
      claimHide = true;
      onSound?.('bubble');
    } else if (ev === 'pickup_torch') {
      claimHide = true;
    } else if (ev === 'pickup_pencils' || ev === 'pickup_soda' || ev === 'pickup_splints') {
      claimHide = true;
    }
  }

  function checkActComplete() {
    if (completed) return;
    if (room.flags.hStamped && room.flags.oStamped) {
      completed = true;
      completeTimer = 0.85;
    }
  }

  let lensCaps = []; // screen rects of the LENS / Lift tube words when drawn above

  function buildRoom(preset) {
    const hotspots = [
      {
        id: 'torch',
        x: 1.9, y: 3.6, w: 0.8, h: 0.7, walkX: 2.3,
        visibleWhen: (f) => !f.torchTaken,
        pickup: {
          flag: 'torchTaken',
          item: 'battery',
          scienceLine: 'Torch battery taken: ready to push current.',
          dialogueId: 'torch',
          triggerEvent: 'pickup_torch',
        },
        label: 'Battery inside: source of electric current',
      },
      {
        id: 'sieve_magnet',
        x: 3.3, y: 3.3, w: 1.0, h: 0.8, walkX: 3.8,
        label: 'Sort mixtures only; cannot split a compound',
      },
      {
        id: 'boil_pot',
        x: 4.4, y: 3.1, w: 1.0, h: 0.9, walkX: 4.9,
        label: 'Boiling changes state, not the molecule',
      },
      {
        id: 'water_bowl',
        x: 5.6, y: 3.3, w: 1.7, h: 0.9, walkX: 6.4,
        label: 'Electrolysis bowl: current splits water',
      },
      {
        id: 'lift_tube',
        x: 6.5, y: 2.6, w: 0.9, h: 0.6, walkX: 6.7, z: 2,
        visibleWhen: (f) => f.leadsIn && f.batteryIn && f.sodaIn && !f.diveDone,
        label: 'Lifting the tube lets room air mix in',
      },
      {
        id: 'lens_dive_btn',
        x: 5.5, y: 2.5, w: 1.0, h: 0.6, walkX: 6.0, z: 3,
        visibleWhen: (f) => f.leadsIn && f.batteryIn && f.sodaIn && !f.diveDone,
        label: 'Lens dive: watch water molecules split',
      },
      {
        id: 'tube_big',
        x: 5.6, y: 2.7, w: 0.8, h: 1.0, walkX: 6.0, z: 2,
        visibleWhen: (f) => !!f.diveDone,
        label: 'Bigger tube (2 parts gas): test with splint',
      },
      {
        id: 'tube_small',
        x: 6.5, y: 2.8, w: 0.8, h: 0.9, walkX: 6.8, z: 2,
        visibleWhen: (f) => !!f.diveDone,
        label: 'Smaller tube (1 part gas): test with splint',
      },
      {
        id: 'pencils_box',
        x: 7.7, y: 3.4, w: 0.9, h: 0.7, walkX: 8.1,
        visibleWhen: (f) => !f.pencilsTaken,
        pickup: {
          flag: 'pencilsTaken',
          addItems: ['pencils_raw', 'sharpener'],
          scienceLine: 'Picked up two blunt pencils and a sharpener.',
          triggerEvent: 'pickup_pencils',
        },
        label: 'Graphite leads carry current into water',
      },
      {
        id: 'shelf_soda',
        x: 9.2, y: 2.5, w: 1.2, h: 0.9, walkX: 9.6,
        visibleWhen: (f) => !f.sodaTaken,
        pickup: {
          flag: 'sodaTaken',
          item: 'baking_soda',
          scienceLine: 'Baking soda: adds ions to water.',
          triggerEvent: 'pickup_soda',
        },
        label: 'Electrolyte: ions let current flow',
      },
      {
        id: 'splint_tray',
        x: 10.1, y: 3.4, w: 0.9, h: 0.7, walkX: 10.1,
        visibleWhen: (f) => !!f.diveDone && !f.splintsTaken,
        pickup: {
          flag: 'splintsTaken',
          addItems: ['splint_burn', 'splint_glow'],
          scienceLine: 'Ajji holds the splints ready for your gas tests.',
          triggerEvent: 'pickup_splints',
        },
        label: 'Gas tests: POP = hydrogen, relight = oxygen',
      },
      {
        id: 'scrap_ho',
        x: 6.6, y: 4.3, w: 0.6, h: 0.4, walkX: 6.8, z: 2,
        label: 'Clue scrap: 1:8 mass, two gases',
      },
    ];

    const useRules = [
      // Combine blunt pencils + sharpener in tray
      {
        combine: true,
        item: 'pencils_raw',
        target: 'sharpener',
        removeItems: ['pencils_raw', 'sharpener'],
        resultItem: 'pencils_sharp',
        selectResult: true,
        scienceLine: 'Exposed graphite leads conduct current.',
      },
      // Sieve & boil methods (temptations / Kabir claim)
      {
        item: 'none',
        target: 'sieve_magnet',
        flagsDelta: { triedSieve: true },
        scienceLine: 'Sieve and magnet only separate mixtures.',
        triggerEvent: 'sieve',
      },
      {
        item: 'none',
        target: 'boil_pot',
        flagsDelta: { triedBoil: true },
        scienceLine: 'Steam is still water; boiling does not break molecules.',
        triggerEvent: 'boil',
      },
      // Blunt pencils directly on bowl -> clear feedback
      {
        item: 'pencils_raw',
        target: 'water_bowl',
        clearSelected: false,
        scienceLine: 'Sharpen both pencils first so graphite tips stick out.',
      },
      // Build electrolysis splitter on water_bowl
      {
        item: 'pencils_sharp',
        target: 'water_bowl',
        consumeItem: true,
        flagsDelta: { leadsIn: true },
        scienceLine: 'Two graphite leads ready under the tubes.',
        triggerEvent: 'leads_in',
      },
      {
        item: 'battery',
        target: 'water_bowl',
        consumeItem: true,
        flagsDelta: { batteryIn: true },
        scienceLine: 'Battery wired up. Plain water barely conducts without an electrolyte.',
        triggerEvent: 'battery_in',
      },
      {
        item: 'baking_soda',
        target: 'water_bowl',
        consumeItem: true,
        flagsDelta: { sodaIn: true },
        scienceLine: 'Baking soda adds ions so current flows strongly.',
        triggerEvent: 'soda_in',
      },
      // Lift tube temptation
      {
        item: 'none',
        target: 'lift_tube',
        scienceLine: 'Keep the tube mouth under water.',
        triggerEvent: 'lift_tube',
      },
      // Launch Water Dive via Lens ring OR clicking bowl when ready
      {
        item: 'none',
        target: 'lens_dive_btn',
        when: (f) => f.leadsIn && f.batteryIn && f.sodaIn && !f.diveDone,
        scienceLine: 'Diving through the Lens into the bowl...',
        triggerEvent: 'start_dive',
      },
      {
        item: 'none',
        target: 'water_bowl',
        when: (f) => f.leadsIn && f.batteryIn && f.sodaIn && !f.diveDone,
        scienceLine: 'Diving through the Lens into the bowl...',
        triggerEvent: 'start_dive',
      },
      // Clicking bowl when partially built
      {
        item: 'none',
        target: 'water_bowl',
        when: (f) => f.batteryIn && f.leadsIn && !f.sodaIn,
        dialogueId: 'water_bowl_no_soda',
        scienceLine: 'Plain water barely conducts. Add baking soda from the shelf.',
      },
      // Splint tests on distinct tube_big and tube_small
      {
        item: 'splint_burn',
        target: 'tube_big',
        when: (f) => !!f.diveDone && !f.hStamped,
        consumeItem: true,
        scienceLine: 'POP! Hydrogen gas confirmed.',
        triggerEvent: 'splint_burn_big',
      },
      {
        item: 'splint_glow',
        target: 'tube_small',
        when: (f) => !!f.diveDone && !f.oStamped,
        consumeItem: true,
        scienceLine: 'Relit! Oxygen gas confirmed.',
        triggerEvent: 'splint_glow_small',
      },
      {
        item: 'splint_burn',
        target: 'tube_small',
        when: (f) => !!f.diveDone,
        clearSelected: false,
        scienceLine: 'No pop! Try the glowing splint on the smaller tube.',
        triggerEvent: 'splint_wrong_small',
      },
      {
        item: 'splint_glow',
        target: 'tube_big',
        when: (f) => !!f.diveDone,
        clearSelected: false,
        scienceLine: 'Not oxygen! Try the burning splint on the bigger tube.',
        triggerEvent: 'splint_wrong_big',
      },
      // Clicking tubes without selecting a splint
      {
        item: 'none',
        targets: ['tube_big', 'tube_small'],
        when: (f) => !!f.diveDone,
        run: ({ flags }) => ({
          scienceLine: flags.splintsTaken
            ? 'Select a splint in your tray, then tap the tube to test it.'
            : 'Pick up the splints on the right counter first.',
        }),
      },
    ];

    return new AdventureRoom({
      width: ROOM_W,
      height: ROOM_H,
      walkBounds: { xMin: 0.9, xMax: 10.6, floorY: FLOOR_Y },
      hotspots,
      items: ITEMS_DEF,
      useRules,
      dialogues: DIALOGUES,
      walkSpeed: 3.4,
      arriveDist: 1.15,
      presetState: {
        kabirX: preset.kabirX ?? 2.0,
        kabirY: FLOOR_Y,
        facing: 1,
        inventory: [...(preset.inventory || [])],
        flags: { ...(preset.flags || {}) },
      },
    });
  }

  function reset(preset) {
    const p = preset || rules.PRESETS[1];
    mode = 'room';
    room = buildRoom(p);
    dive = null;
    testsUsed = p.testsUsed || 0;
    mistakes = [...(p.mistakes || [])];
    completed = false;
    completeTimer = 0;
    claimHide = false;
    claimAge = 0;
    kabirAnim = { pose: 'stand', expr: 'neutral', timer: 0, walkPhase: 0 };
    propFx = { sieveT: 0, boilT: 0, liftT: 0, popT: 0, glowT: 0, bubbleT: 0 };
    timers = { rawPencilsSec: 0, needSodaSec: 0, needSplintSec: 0, needBoxSec: 0 };
    counters = {
      wrongTubeDrops: 0,
      dirtyLoopFails: 0,
      kWithoutCobaltFails: 0,
      halfJumpFails: 0,
      wrongShellDrops: 0,
      silentNeutronBounces: 0,
      dialMisses: 0,
    };
    idleSec = 0;
    trayBoxes = [];
    hoverId = null;
    lastObjective = '';
    autoState = { route: null, stepIdx: 0, holdT: 0, subT: 0, diveGrabCooldown: 0 };
    wParts.clear();
    checkObjective();
  }

  // -- Water Dive Simulation --------------------------------------------------

  function splitMolecule(molIdx) {
    const m = dive.molecules[molIdx];
    if (!m) return;
    if (dive.carryingMolId === m.id) dive.carryingMolId = null;
    dive.molecules.splice(molIdx, 1);
    const idBase = dive.nextAtomId;
    dive.nextAtomId += 3;
    // Split strictly into 2 H + 1 O -> zero atoms lost!
    dive.freeAtoms.push(
      { id: 'a' + idBase, kind: 'H', x: m.x - 0.34, y: m.y - 0.25, vx: -0.9, vy: -0.9, carried: false },
      { id: 'a' + (idBase + 1), kind: 'H', x: m.x + 0.14, y: m.y - 0.36, vx: -0.4, vy: -1.1, carried: false },
      { id: 'a' + (idBase + 2), kind: 'O', x: m.x + 0.38, y: m.y - 0.15, vx: 0.9, vy: -0.7, carried: false }
    );
    dive.sparkT = 0.45;
    onSound?.('spark');
  }

  function updateDive(dt, input, ctxInfo) {
    const d = dive;
    if (!d) return false;
    const red = !!ctxInfo?.reducedMotion;
    const estDur = red ? 0.4 : 1.2;
    if (d.establishT < estDur) d.establishT = Math.min(estDur, d.establishT + dt);
    if (d.spoutCooldown > 0) d.spoutCooldown = Math.max(0, d.spoutCooldown - dt);
    if (d.sparkT > 0) d.sparkT = Math.max(0, d.sparkT - dt);

    if (d.finished) {
      d.doneTimer -= dt;
      if (d.doneTimer <= 0) {
        mode = 'room';
        room.flags.diveDone = true;
        testsUsed += 1;
        dive = null;
        checkObjective();
      }
      return true;
    }

    // Swimming input (keyboard + touch pad + tap-to-swim waypoint)
    let ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let ay = (input.down ? 1 : 0) - ((input.up || input.jump) ? 1 : 0);
    if (ax !== 0 || ay !== 0) {
      d.swimTarget = null;
    } else if (d.swimTarget) {
      const dx = d.swimTarget.x - d.kabirX;
      const dy = d.swimTarget.y - d.kabirY;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.28) {
        d.swimTarget = null;
      } else {
        ax = dx / dist;
        ay = dy / dist;
      }
    }

    const drag = Math.pow(0.88, dt * 60);
    d.vx = d.vx * drag + ax * 3.6 * (1 - drag) * 1.4;
    d.vy = d.vy * drag + ay * 3.2 * (1 - drag) * 1.4;
    // Clamp max swim speed
    const sp = Math.hypot(d.vx, d.vy);
    if (sp > 4.2) {
      d.vx = (d.vx / sp) * 4.2;
      d.vy = (d.vy / sp) * 4.2;
    }

    d.kabirX = clamp(d.kabirX + d.vx * dt, DIVE_WALL_L + 0.42, DIVE_WALL_R - 0.42);
    d.kabirY = clamp(d.kabirY + d.vy * dt, 1.0, DIVE_FLOOR_Y - 0.46);
    if (Math.abs(d.vx) > 0.15) d.facing = d.vx >= 0 ? 1 : -1;
    const targetTilt = red ? 0 : clamp(d.vx * 0.06, -0.22, 0.22);
    d.tilt += (targetTilt - d.tilt) * Math.min(1, dt * 8);

    // Temptation spout ("Make extra O?"): triggered by E/Hand near spout OR tapping the spout directly
    if (d.spoutCooldown <= 0) {
      const nearSpout = inRect(d.kabirX, d.kabirY, SPOUT, 0.5);
      const tappedSpout = !!(d.swimTarget?.isSpout && inRect(d.kabirX, d.kabirY, SPOUT, 0.45));
      if ((nearSpout && input.actPressed) || tappedSpout) {
        d.spoutCooldown = 2.6;
        d.swimTarget = null;
        recordMistake('extra_o');
        onCause?.({
          id: 'extra_o',
          title: 'Atoms are never made',
          text: 'Atoms are never made. Only regrouped. The 2:1 ratio is water\'s fixed recipe.',
          rewindFn: () => {
            if (dive) {
              dive.kabirY = Math.max(dive.kabirY, 2.6);
              dive.vy = 0.6;
              dive.swimTarget = null;
            }
          },
          penalize: true,
        });
      }
    }

    // Update unsplit H2O molecules
    for (let i = d.molecules.length - 1; i >= 0; i--) {
      const m = d.molecules[i];
      m.phase += dt * 1.8;
      if (d.carryingMolId === m.id) {
        m.x = d.kabirX + d.facing * 0.55;
        m.y = d.kabirY - 0.1;
        m.vx = d.vx;
        m.vy = d.vy;
      } else {
        m.x += (m.vx + Math.sin(m.phase) * 0.22) * dt;
        m.y += (m.vy + Math.cos(m.phase * 0.8) * 0.18) * dt;
        if (m.x < DIVE_WALL_L + 0.6) { m.x = DIVE_WALL_L + 0.6; m.vx = Math.abs(m.vx) + 0.15; }
        if (m.x > DIVE_WALL_R - 0.6) { m.x = DIVE_WALL_R - 0.6; m.vx = -Math.abs(m.vx) - 0.15; }
        if (m.y < 2.2) { m.y = 2.2; m.vy = Math.abs(m.vy) + 0.15; }
        if (m.y > DIVE_FLOOR_Y - 0.6) { m.y = DIVE_FLOOR_Y - 0.6; m.vy = -Math.abs(m.vy) - 0.15; }
        // Auto-grab H2O when Kabir swims into it with empty hands
        if (!d.carryingMolId && d.carryingAtomIds.length === 0) {
          const dist = Math.hypot(m.x - d.kabirX, m.y - d.kabirY);
          if (dist < 0.78) {
            d.carryingMolId = m.id;
            m.carried = true;
          }
        }
      }
      // Split when inside either electrode pad!
      if (inRect(m.x, m.y, PAD_MINUS, 0.22) || inRect(m.x, m.y, PAD_PLUS, 0.22)) {
        splitMolecule(i);
      }
    }

    // Update free H / O atoms & delivery into 2:1 tubes
    for (let i = d.freeAtoms.length - 1; i >= 0; i--) {
      const a = d.freeAtoms[i];
      const cIdx = d.carryingAtomIds.indexOf(a.id);
      if (cIdx >= 0) {
        a.x = d.kabirX + d.facing * (0.48 + cIdx * 0.26);
        a.y = d.kabirY - 0.18 - cIdx * 0.16;
        a.vx = d.vx;
        a.vy = d.vy;
      } else {
        a.vx *= Math.pow(0.95, dt * 60);
        a.vy *= Math.pow(0.95, dt * 60);
        // Gentle buoyant upward drift
        a.vy -= 0.12 * dt;
        a.x = clamp(a.x + a.vx * dt, DIVE_WALL_L + 0.4, DIVE_WALL_R - 0.4);
        a.y = clamp(a.y + a.vy * dt, 2.25, DIVE_FLOOR_Y - 0.4);
        // Auto-pickup matching atoms: up to 2 H or 1 O (only when not holding H2O)
        if (!d.carryingMolId) {
          const dist = Math.hypot(a.x - d.kabirX, a.y - d.kabirY);
          if (dist < 0.72) {
            const held = d.freeAtoms.filter((q) => d.carryingAtomIds.includes(q.id));
            const heldKind = held.length ? held[0].kind : null;
            const cap = a.kind === 'H' ? 2 : 1;
            if ((!heldKind || heldKind === a.kind) && held.length < cap) {
              d.carryingAtomIds.push(a.id);
              a.carried = true;
            }
          }
        }
      }

      // Check delivery to Hydrogen tube (left) or Oxygen tube (right)
      const inH = inRect(a.x, a.y, TUBE_H, 0.18);
      const inO = inRect(a.x, a.y, TUBE_O, 0.18);
      if (inH) {
        if (a.kind === 'H') {
          d.collectedH += 1;
          d.carryingAtomIds = d.carryingAtomIds.filter((id) => id !== a.id);
          d.freeAtoms.splice(i, 1);
          onSound?.('bubble');
        } else {
          // Wrong tube: bounce gently back into water, zero atoms lost!
          d.carryingAtomIds = d.carryingAtomIds.filter((id) => id !== a.id);
          a.carried = false;
          a.y = TUBE_H.y + TUBE_H.h + 0.65;
          a.vy = 1.8;
          a.vx = 1.4;
          counters.wrongTubeDrops += 1;
          onPopup?.('Wrong tube: match the gas!');
        }
      } else if (inO) {
        if (a.kind === 'O') {
          d.collectedO += 1;
          d.carryingAtomIds = d.carryingAtomIds.filter((id) => id !== a.id);
          d.freeAtoms.splice(i, 1);
          onSound?.('bubble');
        } else {
          d.carryingAtomIds = d.carryingAtomIds.filter((id) => id !== a.id);
          a.carried = false;
          a.y = TUBE_O.y + TUBE_O.h + 0.65;
          a.vy = 1.8;
          a.vx = -1.4;
          counters.wrongTubeDrops += 1;
          onPopup?.('Wrong tube: match the gas!');
        }
      }
    }

    // Check dive completion using rules.electrolysisTally
    const tally = diveTally();
    if (tally.complete) {
      d.finished = true;
      d.doneTimer = 0.75;
      onSound?.('stamp');
      onPopup?.('2:1 tubes full! ' + tally.collectedH + ' H and ' + tally.collectedO + ' O, ' + (tally.lost === 0 ? 'zero' : tally.lost) + ' lost.');
    }

    return true;
  }

  // -- Update (Room or Dive) --------------------------------------------------

  function update(dt, input = {}, ctxInfo = {}) {
    reducedMo = !!ctxInfo.reducedMotion;
    const anyInput = !!(
      input.left || input.right || input.up || input.down ||
      input.jump || input.jumpPressed || input.actPressed || input.pointerDown
    );
    if (anyInput) idleSec = 0;
    else idleSec += dt;

    wParts.update(dt);
    pops.update(dt);
    propFx.bubbleT += dt;
    if (propFx.sieveT > 0) propFx.sieveT = Math.max(0, propFx.sieveT - dt);
    if (propFx.boilT > 0) propFx.boilT = Math.max(0, propFx.boilT - dt);
    if (propFx.liftT > 0) propFx.liftT = Math.max(0, propFx.liftT - dt);
    if (propFx.popT > 0) propFx.popT = Math.max(0, propFx.popT - dt);
    if (propFx.glowT > 0) propFx.glowT = Math.max(0, propFx.glowT - dt);
    if (kabirAnim.timer > 0) kabirAnim.timer = Math.max(0, kabirAnim.timer - dt);
    claimAge += dt;

    // Track real hint timers
    const f = room.flags;
    if (room.hasItem('pencils_raw')) timers.rawPencilsSec += dt;
    else timers.rawPencilsSec = 0;
    if (f.batteryIn && f.leadsIn && !f.sodaIn) timers.needSodaSec += dt;
    else timers.needSodaSec = 0;
    if (f.diveDone && (!f.hStamped || !f.oStamped)) timers.needSplintSec += dt;
    else timers.needSplintSec = 0;

    let busy = wParts.count > 0 || pops.count > 0 ||
      propFx.sieveT > 0 || propFx.boilT > 0 || propFx.liftT > 0 || propFx.popT > 0 || propFx.glowT > 0;

    if (mode === 'dive') {
      busy = updateDive(dt, input, ctxInfo) || busy;
    } else {
      // Room update
      if (completed) {
        completeTimer -= dt;
        busy = true;
        if (completeTimer <= 0) {
          completed = false;
          const summary = diveTally();
          onComplete?.({
            actId: 1,
            testsUsed,
            mistakes: [...mistakes],
            summary,
          });
        }
      } else {
        const keyDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (keyDir && room.activeDialogue) {
          if (dlgNudgeT <= 0) dlgNudgeT = 0.6;
          busy = true;
        }
        if (dlgNudgeT > 0) { dlgNudgeT -= dt; busy = true; }
        if (input.actPressed) {
          if (room.activeDialogue) {
            room.advanceDialogue();
          } else {
            const res = room.interactNear();
            if (res.result?.triggerEvent) handleRoomEvent(res.result.triggerEvent, res.result);
            else if (res.result?.scienceLine) onPopup?.(res.result.scienceLine);
          }
          busy = true;
        }
        const stepRes = room.step(dt, keyDir);
        if (stepRes.moved) {
          kabirAnim.walkPhase += dt * 7;
          busy = true;
        }
        if (stepRes.arrivedAction?.result) {
          const r = stepRes.arrivedAction.result;
          if (r.triggerEvent) handleRoomEvent(r.triggerEvent, r);
          else if (r.scienceLine) onPopup?.(r.scienceLine);
          busy = true;
        }
        if (room.pendingAction || Math.abs(room.targetX - room.kabirX) > 0.05) busy = true;
        if (f.leadsIn && f.batteryIn) busy = true; // bubbling animation
      }
    }

    const obj = checkObjective();
    const tally = diveTally();

    // Offscreen targets for dive edge arrows
    const offscreenTargets = [];
    if (mode === 'dive' && dive) {
      if (dive.carryingMolId) {
        const dL = Math.abs(dive.kabirX - (PAD_MINUS.x + PAD_MINUS.w / 2));
        const dR = Math.abs(dive.kabirX - (PAD_PLUS.x + PAD_PLUS.w / 2));
        const pad = dL <= dR ? PAD_MINUS : PAD_PLUS;
        offscreenTargets.push({ x: pad.x + pad.w / 2, y: pad.y + 0.5, label: 'Split' });
      } else if (dive.carryingAtomIds.length > 0) {
        const first = dive.freeAtoms.find((a) => a.id === dive.carryingAtomIds[0]);
        if (first?.kind === 'H') offscreenTargets.push({ x: TUBE_H.x + TUBE_H.w / 2, y: TUBE_H.y + 0.8, label: 'H tube' });
        else if (first?.kind === 'O') offscreenTargets.push({ x: TUBE_O.x + TUBE_O.w / 2, y: TUBE_O.y + 0.8, label: 'O tube' });
      } else if (dive.freeAtoms.length > 0) {
        const a = dive.freeAtoms[0];
        offscreenTargets.push({ x: a.x, y: a.y, label: a.kind });
      } else if (dive.molecules.length > 0) {
        const m = dive.molecules[0];
        offscreenTargets.push({ x: m.x, y: m.y, label: 'H2O' });
      }
    }

    const poseName = mode === 'dive'
      ? ((dive?.carryingMolId || dive?.carryingAtomIds?.length) ? 'carry' : (dive?.vy < -0.2 ? 'jump' : 'fall'))
      : (kabirAnim.timer > 0 ? kabirAnim.pose : (Math.abs(room.targetX - room.kabirX) > 0.05 ? (room.selectedItem ? 'carry' : 'run') : (room.selectedItem ? 'carry' : 'stand')));

    const kabirPoseInfo = mode === 'dive' && dive
      ? { x: dive.kabirX, y: dive.kabirY, pose: poseName, expr: 'determined', facing: dive.facing, prop: null }
      : { x: room.kabirX, y: room.kabirY, pose: poseName, expr: kabirAnim.timer > 0 ? kabirAnim.expr : 'neutral', facing: room.facing, prop: room.selectedItem };

    const cameraTarget = mode === 'dive' && dive
      ? {
          worldW: DIVE_W,
          worldH: DIVE_H,
          // Wide screens frame the whole dive world, so Kabir and the molecule he
          // carries are never cut at either wall; tubes and zones stay whole (P-139 R2).
          fitW: DIVE_W,
          fitCX: DIVE_W / 2,
          focusX: dive.kabirX,
          focusY: dive.kabirY,
          facing: dive.facing,
          mode: 'dive',
          establishT: dive.establishT,
        }
      : {
          worldW: ROOM_W,
          worldH: ROOM_H,
          focusX: room.kabirX,
          focusY: ROOM_H * 0.52,
          facing: room.facing,
          mode: 'room',
          establishT: 99,
        };

    const hintState = {
      act: 1,
      mode,
      modalOpen: !!room.activeDialogue,
      idleSec,
      flags: {
        ...room.flags,
        hasRawPencils: room.hasItem('pencils_raw'),
      },
      counters: { ...counters },
      timers: { ...timers },
    };

    return {
      busy,
      mode,
      causeGaugeData: tally,
      objectiveText: obj,
      kabirPoseInfo,
      cameraTarget,
      offscreenTargets,
      hintState,
    };
  }

  // -- Drawing: 3-Layer Parallax Caches ---------------------------------------

  function getRoomParallax(c, W, H) {
    const bp = kit.backdropPalette(c);
    const themeKey = bp.lt ? 'light' : 'dark';
    return kit.makeParallaxCache('mc-a1-room', W, H, themeKey, ({ far, mid, near, tileW }) => {
      // Far: monsoon dusk sky + coconut palm silhouettes + subtle rain
      const g = far.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, bp.sky0);
      g.addColorStop(1, bp.sky1);
      far.fillStyle = g;
      far.fillRect(0, 0, tileW, H);
      far.fillStyle = alpha(bp.far, 0.7);
      for (let i = 0; i < 6; i++) {
        const px = 80 + i * (tileW / 5);
        far.fillRect(px - 6, H * 0.34, 12, H * 0.45);
        for (let a = -2; a <= 2; a++) {
          far.beginPath();
          far.ellipse(px + a * 26, H * 0.34 + Math.abs(a) * 7, 30, 8, a * 0.28, 0, TAU);
          far.fill();
        }
      }
      far.strokeStyle = alpha(c.glass, bp.lt ? 0.25 : 0.16);
      far.lineWidth = 1.2;
      for (let i = 0; i < 48; i++) {
        const rx = (i * 53) % tileW;
        const ry = (i * 37) % H;
        far.beginPath();
        far.moveTo(rx, ry);
        far.lineTo(rx - 8, ry + 26);
        far.stroke();
      }

      // Mid: veranda roof eave + upper shelf jars + hanging brass ladles
      mid.fillStyle = alpha(bp.mid, 0.55);
      mid.fillRect(0, 0, tileW, H * 0.16);
      for (let x = 0; x < tileW; x += 44) {
        mid.beginPath();
        mid.arc(x + 22, H * 0.16, 18, 0, Math.PI);
        mid.fill();
      }
      for (let i = 0; i < 7; i++) {
        const jx = 60 + i * (tileW / 7);
        rr(mid, jx, H * 0.24, 24, 34, 6);
        mid.fillStyle = alpha(bp.mid, 0.45);
        mid.fill();
      }

      // Near: faint window mullion shadow & warm stove glow wisp
      near.fillStyle = alpha(bp.near, 0.1);
      for (let i = 0; i < 4; i++) {
        near.fillRect(110 + i * (tileW / 4), 0, 10, H);
      }
    });
  }

  function getDiveParallax(c, W, H) {
    const bp = kit.backdropPalette(c);
    const themeKey = bp.lt ? 'light' : 'dark';
    return kit.makeParallaxCache('mc-a1-dive', W, H, themeKey, ({ far, mid, near, tileW }) => {
      // Far: deep water gradient + soft caustic bands
      const g = far.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, bp.water0);
      g.addColorStop(1, bp.water1);
      far.fillStyle = g;
      far.fillRect(0, 0, tileW, H);
      far.fillStyle = alpha(c.glass, bp.lt ? 0.14 : 0.08);
      for (let i = 0; i < 8; i++) {
        const cx = i * (tileW / 7);
        far.beginPath();
        far.moveTo(cx, 0);
        far.lineTo(cx + 54, 0);
        far.lineTo(cx - 26, H);
        far.lineTo(cx - 80, H);
        far.closePath();
        far.fill();
      }

      // Mid: curved glass bowl wall refractions & faint pencil silhouettes
      mid.strokeStyle = alpha(c.glass, bp.lt ? 0.28 : 0.16);
      mid.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        mid.beginPath();
        mid.arc(140 + i * (tileW / 4), H * 0.5, H * 0.42, -0.5, 0.5);
        mid.stroke();
      }
      mid.fillStyle = alpha(bp.mid, 0.24);
      mid.fillRect(tileW * 0.18, H * 0.52, 20, H * 0.48);
      mid.fillRect(tileW * 0.78, H * 0.52, 20, H * 0.48);

      // Near: rising micro-bubbles & ripple arcs
      near.strokeStyle = alpha(c.glass, bp.lt ? 0.26 : 0.18);
      near.lineWidth = 1.5;
      for (let i = 0; i < 24; i++) {
        const bx = (i * 67) % tileW;
        const by = (i * 43) % H;
        near.beginPath();
        near.arc(bx, by, 3 + (i % 4), 0, TAU);
        near.stroke();
      }
    });
  }

  // -- Draw Room --------------------------------------------------------------

  function drawRoom(ctx, c, layout, cam, t) {
    const bp = kit.backdropPalette(c);
    const cache = getRoomParallax(c, layout.W, layout.H);
    kit.drawParallax(ctx, cache, cam.camX, { W: layout.W, pxPerUnit: cam.S });

    const X = cam.X;
    const Y = cam.Y;
    const S = cam.S;
    const f = room.flags;

    // Kitchen interior walls, window, counter, floor
    ctx.save();
    ctx.fillStyle = alpha(bp.wall, 0.78);
    ctx.fillRect(X(0), Y(0), ROOM_W * S, FLOOR_Y * S);

    // Rain window behind counter left-centre
    const wx0 = X(3.6), wy0 = Y(0.75), ww = 2.8 * S, wh = 1.85 * S;
    rr(ctx, wx0, wy0, ww, wh, 8);
    ctx.fillStyle = alpha(bp.sky0, 0.85);
    ctx.fill();
    // Rain streaks + a muted wooden frame and sill, so the window reads as a
    // window and never as a second gold table gauge beside the HUD (P-139 R8).
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = alpha(c.labelMuted, 0.28);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 14; i++) {
      const rx = wx0 + ((i * 0.381 + 0.07) % 1) * ww;
      const ry = wy0 + ((i * 0.617 + 0.11) % 1) * wh;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 0.06 * S, ry + 0.22 * S);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = alpha(mix(c.wood, bp.wall, 0.45), 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx0 + ww / 2, wy0);
    ctx.lineTo(wx0 + ww / 2, wy0 + wh);
    ctx.moveTo(wx0, wy0 + wh / 2);
    ctx.lineTo(wx0 + ww, wy0 + wh / 2);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    rr(ctx, wx0 - 0.08 * S, wy0 + wh - 2, ww + 0.16 * S, 0.1 * S, 3);
    ctx.fillStyle = alpha(mix(c.wood, bp.wall, 0.35), 0.9);
    ctx.fill();

    // Kitchen floor
    ctx.fillStyle = bp.floor;
    ctx.fillRect(X(0), Y(FLOOR_Y), ROOM_W * S, (ROOM_H - FLOOR_Y + 2) * S);
    ctx.strokeStyle = darken(bp.floor, 0.25);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(FLOOR_Y));
    ctx.lineTo(X(ROOM_W), Y(FLOOR_Y));
    ctx.stroke();

    // Wooden kitchen counter (x 2.9..11.1, y 3.92..4.65)
    rr(ctx, X(2.9), Y(3.92), 8.2 * S, 0.73 * S, 6);
    ctx.fillStyle = mix(c.bgSurface, c.wood, 0.45);
    ctx.fill();
    ctx.strokeStyle = darken(c.wood, 0.25);
    ctx.lineWidth = 2;
    ctx.stroke();
    rr(ctx, X(2.85), Y(3.86), 8.3 * S, 0.14 * S, 4);
    ctx.fillStyle = c.wood;
    ctx.fill();

    // Upper kitchen shelf for baking soda (x 8.8..10.7, y 3.32)
    rr(ctx, X(8.8), Y(3.32), 1.9 * S, 0.14 * S, 4);
    ctx.fillStyle = c.wood;
    ctx.fill();

    // Wall periodic table frame (hotspot table_frame: 1.1, 1.35, 2.2, 1.28)
    // (No wall table frame here: the HUD 'Stamped' strip is the one table gauge.)

    // Stool + Kabir's torch (1.9, 3.6, 0.8, 0.7)
    rr(ctx, X(1.92), Y(4.15), 0.76 * S, 0.5 * S, 4);
    ctx.fillStyle = mix(c.wood, c.bgSurface, 0.35);
    ctx.fill();
    if (!f.torchTaken) {
      rr(ctx, X(2.05), Y(3.88), 0.5 * S, 0.22 * S, 5);
      ctx.fillStyle = c.s2;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(X(2.55), Y(3.99), 0.12 * S, 0, TAU);
      ctx.fillStyle = c.warning;
      ctx.fill();
      // Warm torch beam
      ctx.fillStyle = alpha(c.warning, 0.16);
      ctx.beginPath();
      ctx.moveTo(X(2.6), Y(3.92));
      ctx.lineTo(X(3.5), Y(3.45));
      ctx.lineTo(X(3.5), Y(4.45));
      ctx.closePath();
      ctx.fill();
    } else {
      // Empty torch shell + dimmed Kabir corner
      rr(ctx, X(2.05), Y(3.92), 0.48 * S, 0.18 * S, 4);
      ctx.fillStyle = alpha(c.waste, 0.7);
      ctx.fill();
    }

    // Sieve & Magnet (3.3, 3.3, 1.0, 0.8)
    const svShake = propFx.sieveT > 0 ? Math.sin(t * 45) * 4 : 0;
    ctx.save();
    ctx.translate(svShake, 0);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(X(3.62), Y(3.65), 0.22 * S, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = alpha(c.wood, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(X(3.84), Y(3.68));
    ctx.lineTo(X(4.12), Y(3.84));
    ctx.stroke();
    // Bar magnet beside sieve
    rr(ctx, X(3.88), Y(3.5), 0.34 * S, 0.14 * S, 3);
    ctx.fillStyle = c.bad;
    ctx.fill();
    rr(ctx, X(4.05), Y(3.5), 0.17 * S, 0.14 * S, 3);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.restore();

    // Boil pot on stove ring (4.4, 3.1, 1.0, 0.9)
    ellipse(ctx, X(4.9), Y(3.86), 0.34 * S, 0.08 * S);
    ctx.fillStyle = alpha(c.flame, 0.75);
    ctx.fill();
    rr(ctx, X(4.56), Y(3.44), 0.68 * S, 0.42 * S, 6);
    ctx.fillStyle = mix(c.stroke, c.raised, 0.45);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Rising steam wisps
    const steamN = propFx.boilT > 0 ? 5 : 2;
    ctx.strokeStyle = alpha(c.glass, propFx.boilT > 0 ? 0.7 : 0.32);
    ctx.lineWidth = 2;
    for (let i = 0; i < steamN; i++) {
      const sy = Y(3.4) - ((t * 28 + i * 16) % 34);
      const sx = X(4.74 + (i % 3) * 0.16) + Math.sin(t * 4 + i) * 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, TAU);
      ctx.stroke();
    }

    // Water bowl & inverted 2:1 gas tubes (5.6, 3.3, 1.7, 0.9)
    kit.drawGlassVessel(ctx, c, X(6.45), Y(3.92), 1.6 * S, 0.72 * S, { fill: c.water, level: 0.72 });

    // Inverted tubes inside bowl: big left (tube_big), small right (tube_small)
    const liftOff = propFx.liftT > 0 ? -0.42 * S * Math.sin((propFx.liftT / 0.9) * Math.PI) : 0;
    const hFill = f.diveDone ? 0.78 : (f.leadsIn && f.batteryIn && f.sodaIn ? 0.14 : 0.03);
    const oFill = f.diveDone ? 0.39 : (f.leadsIn && f.batteryIn && f.sodaIn ? 0.07 : 0.02);

    // Big left tube (Hydrogen, 2 parts)
    const tbX = X(5.85), tbY = Y(2.75), tbW = 0.42 * S, tbH = 0.98 * S;
    rr(ctx, tbX, tbY, tbW, tbH, 8);
    ctx.fillStyle = alpha(c.glass, 0.22);
    ctx.fill();
    rr(ctx, tbX + 2, tbY + 2, tbW - 4, tbH * hFill, 6);
    ctx.fillStyle = alpha(c.s1, f.hStamped ? 0.72 : 0.48);
    ctx.fill();
    ctx.strokeStyle = f.hStamped ? c.good : c.glass;
    ctx.lineWidth = f.hStamped ? 2.4 : 1.8;
    rr(ctx, tbX, tbY, tbW, tbH, 8);
    ctx.stroke();

    // Small right tube (Oxygen, 1 part)
    const tsX = X(6.62), tsY = Y(2.85) + liftOff, tsW = 0.42 * S, tsH = 0.88 * S;
    rr(ctx, tsX, tsY, tsW, tsH, 8);
    ctx.fillStyle = alpha(c.glass, 0.22);
    ctx.fill();
    rr(ctx, tsX + 2, tsY + 2, tsW - 4, tsH * oFill, 6);
    ctx.fillStyle = alpha(c.s6, f.oStamped ? 0.72 : 0.48);
    ctx.fill();
    ctx.strokeStyle = f.oStamped ? c.good : c.glass;
    ctx.lineWidth = f.oStamped ? 2.4 : 1.8;
    rr(ctx, tsX, tsY, tsW, tsH, 8);
    ctx.stroke();

    if (f.diveDone) {
      ctx.font = font(c, 800, minFont(11), true);
      ctx.textAlign = 'center';
      ctx.fillStyle = c.label;
      ctx.fillText(f.hStamped ? 'H OK' : '2x', tbX + tbW / 2, tbY - 6);
      ctx.fillText(f.oStamped ? 'O OK' : '1x', tsX + tsW / 2, tsY - 6);
    }

    // Pencil leads in bowl
    if (f.leadsIn) {
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(X(5.75), Y(3.98));
      ctx.lineTo(X(6.02), Y(3.62));
      ctx.moveTo(X(7.15), Y(3.98));
      ctx.lineTo(X(6.85), Y(3.62));
      ctx.stroke();
      ctx.strokeStyle = c.waste;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(X(6.02), Y(3.62));
      ctx.lineTo(X(6.06), Y(3.52));
      ctx.moveTo(X(6.85), Y(3.62));
      ctx.lineTo(X(6.81), Y(3.52));
      ctx.stroke();
    }

    // Battery beside bowl
    if (f.batteryIn) {
      rr(ctx, X(5.15), Y(3.62), 0.38 * S, 0.28 * S, 4);
      ctx.fillStyle = c.s2;
      ctx.fill();
      ctx.strokeStyle = c.s6;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(X(5.53), Y(3.72));
      ctx.lineTo(X(5.78), Y(3.92));
      ctx.stroke();
    }

    // Bubbles in bowl when wired
    if (f.leadsIn && f.batteryIn) {
      const nBub = f.sodaIn ? 10 : 2;
      ctx.fillStyle = alpha(c.glass, 0.75);
      for (let i = 0; i < nBub; i++) {
        const u = (propFx.bubbleT * (f.sodaIn ? 1.4 : 0.45) + i * 0.19) % 1;
        const bx = i % 3 === 0 ? X(6.82) : X(6.06);
        const by = Y(3.62) - u * 0.55 * S;
        ctx.beginPath();
        ctx.arc(bx + Math.sin(t * 6 + i) * 2.5, by, f.sodaIn ? 3 : 2, 0, TAU);
        ctx.fill();
      }
    }

    // Lens dive glowing ring & Lift tube temptation tab (when ready)
    if (f.leadsIn && f.batteryIn && f.sodaIn && !f.diveDone) {
      const pulse = 0.65 + 0.35 * Math.sin(t * 5);
      const lx = X(6.0), ly = Y(2.75);
      ctx.beginPath();
      ctx.arc(lx, ly, 0.28 * S, 0, TAU);
      ctx.fillStyle = alpha(c.accent, 0.22 * pulse);
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, minFont(11), true);
      ctx.textBaseline = 'middle';
      const lensW = ctx.measureText('LENS').width;
      const tabX = X(6.54), tabW = 0.84 * S;
      ctx.font = font(c, 800, minFont(10), true);
      const liftW = ctx.measureText('Lift tube?').width;
      // At the 13 CSS px floor on small rooms the words no longer fit inside the
      // ring and the tab; then both sit just above them, side by side.
      const inside = lensW <= 0.5 * S && liftW <= tabW - 8;
      const capY = Y(2.5) - minFont(11) / 2 - 4;
      ctx.font = font(c, 800, minFont(11), true);
      ctx.textAlign = inside ? 'center' : 'right';
      ctx.fillText('LENS', inside ? lx : lx + 0.2 * S, inside ? ly : capY);

      // Temptation tab on right tube
      rr(ctx, tabX, Y(2.62), tabW, 0.36 * S, 8);
      ctx.fillStyle = alpha(c.warning, 0.85);
      ctx.fill();
      ctx.font = font(c, 800, minFont(10), true);
      if (inside) {
        ctx.fillStyle = c.bgDeep;
        ctx.textAlign = 'center';
        ctx.fillText('Lift tube?', X(6.96), Y(2.8));
        lensCaps = [];
      } else {
        const lh = minFont(11) + 6;
        rr(ctx, tabX - 2, capY - lh / 2, liftW + 10, lh, 6);
        ctx.fillStyle = alpha(c.warning, 0.9);
        ctx.fill();
        ctx.fillStyle = c.bgDeep;
        ctx.textAlign = 'left';
        ctx.fillText('Lift tube?', tabX + 3, capY);
        lensCaps = [
          { x: lx + 0.2 * S - lensW - 3, y: capY - lh / 2, w: lensW + 6, h: lh },
          { x: tabX - 2, y: capY - lh / 2, w: liftW + 10, h: lh },
        ];
      }
    } else {
      lensCaps = [];
    }

    // Splint POP / Relight bursts
    if (propFx.popT > 0) {
      sparkle(ctx, tbX + tbW / 2, tbY + tbH * 0.5, 22 * (propFx.popT / 1.1), c.flame);
      ctx.fillStyle = c.warning;
      ctx.font = font(c, 900, minFont(16), true);
      ctx.textAlign = 'center';
      ctx.fillText('POP!', tbX + tbW / 2, tbY - 16);
    }
    if (propFx.glowT > 0) {
      sparkle(ctx, tsX + tsW / 2, tsY + tsH * 0.5, 22 * (propFx.glowT / 1.1), c.good);
      ctx.fillStyle = c.good;
      ctx.font = font(c, 900, minFont(15), true);
      ctx.textAlign = 'center';
      ctx.fillText('RELIT!', tsX + tsW / 2, tsY - 16);
    }

    // Pencils box (7.7, 3.4, 0.9, 0.7)
    if (!f.pencilsTaken) {
      rr(ctx, X(7.78), Y(3.64), 0.72 * S, 0.26 * S, 4);
      ctx.fillStyle = c.s4;
      ctx.fill();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(X(7.84), Y(3.6));
      ctx.lineTo(X(8.42), Y(3.52));
      ctx.moveTo(X(7.86), Y(3.68));
      ctx.lineTo(X(8.44), Y(3.6));
      ctx.stroke();
    }

    // Baking soda jar on shelf (9.2, 2.5, 1.2, 0.9)
    if (!f.sodaTaken) {
      rr(ctx, X(9.5), Y(2.74), 0.54 * S, 0.58 * S, 6);
      ctx.fillStyle = c.raised;
      ctx.fill();
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      rr(ctx, X(9.56), Y(2.64), 0.42 * S, 0.12 * S, 3);
      ctx.fillStyle = c.s1;
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, minFont(10), true);
      ctx.textAlign = 'center';
      ctx.fillText('SODA', X(9.77), Y(3.06));
    }

    // Splint tray (10.1, 3.4, 0.9, 0.7)
    if (f.diveDone && !f.splintsTaken) {
      rr(ctx, X(10.12), Y(3.7), 0.76 * S, 0.22 * S, 4);
      ctx.fillStyle = c.raised;
      ctx.fill();
      ctx.strokeStyle = c.wood;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(X(10.22), Y(3.75));
      ctx.lineTo(X(10.75), Y(3.55));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(X(10.76), Y(3.54), 5, 0, TAU);
      ctx.fillStyle = c.flame;
      ctx.fill();
    }

    // Chewed clue scrap (6.6, 4.3, 0.6, 0.4)
    rr(ctx, X(6.65), Y(4.35), 0.46 * S, 0.28 * S, 3);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(9), true);
    ctx.textAlign = 'center';
    ctx.fillText('1:8', X(6.88), Y(4.52));

    // Dimming veil over Kabir's corner once torch battery is removed
    if (f.torchTaken) {
      const vg = ctx.createLinearGradient(X(0), 0, X(4.4), 0);
      vg.addColorStop(0, alpha(c.bgDeep, 0.24));
      vg.addColorStop(1, alpha(c.bgDeep, 0));
      ctx.fillStyle = vg;
      ctx.fillRect(X(0), Y(0), 4.4 * S, ROOM_H * S);
    }

    // 4 Room Signs (Act 1 only)
    const signRects = [];
    for (const s of SIGNS_ROOM) {
      const sr = kit.drawSignPost(ctx, c, X(s.x), Y(s.y), s.text, {
        avoid: signRects.concat(lensCaps),
        size: layout.shape === 'short' ? 10 : 11,
        maxW: layout.shape === 'short' ? Math.min(124, s.maxW || 140) : (s.maxW || 156),
      });
      if (sr) signRects.push(sr);
    }

    // Ajji standing by right counter (verified cutout)
    // One standing cutout at one scale all act (the lean-in-bowl bust read as a size jump).
    const aImg = ajjiImg('watch');
    if (aImg) {
      const ah = 1.32 * S;
      const aw = ah * (aImg.naturalWidth / Math.max(1, aImg.naturalHeight));
      ctx.drawImage(aImg, X(AJJI_X) - aw * 0.5, Y(FLOOR_Y) - ah + 4, aw, ah);
    }

    // Hotspot rings under Kabir, so a dashed box never hides him (labels stay on top, below)
    {
      const nearR = room.nearestHotspot(1.2);
      drawHotspotHints(ctx, c, room.visibleHotspots(), (wx, wy) => ({ x: X(wx), y: Y(wy) }), hoverId, room.selectedItem, {
        t, nearId: hoverId ? null : nearR?.id, layer: 'rings',
      });
    }

    // Kabir full-body puppet
    const moving = Math.abs(room.targetX - room.kabirX) > 0.05;
    const poseName = kabirAnim.timer > 0
      ? kabirAnim.pose
      : moving
        ? (room.selectedItem ? 'carry' : 'run')
        : (room.selectedItem ? 'carry' : 'stand');
    const pose = kabirPose(poseName, moving ? kabirAnim.walkPhase : t);
    const kx = X(room.kabirX);
    const ky = Y(room.kabirY);
    drawKabirBody(ctx, c, kx, ky, 1.0 * S, pose, {
      face: room.facing,
      expr: kabirAnim.timer > 0 ? kabirAnim.expr : 'neutral',
      t,
      blink: true,
    });

    // If holding a selected item, draw small prop icon in Kabir's hand
    if (room.selectedItem) {
      const hand = kabirHand(pose, 1.0 * S, { face: room.facing });
      drawItemIcon(ctx, c, room.selectedItem, kx + hand.x, ky + hand.y, 24);
    }

    // Kabir's opening claim bubble (translucent glass 0.78, clear of wall table frame and HUD)
    let claimRect = null;
    if (!claimHide && !f.leadsIn && !f.batteryIn && !f.sodaIn && !f.diveDone && !room.activeDialogue) {
      const bw = Math.min(244, layout.W - 24);
      const bh = layout.shape === 'short' ? 46 : 50;
      const frameBot = Y(1.35 + 1.28);
      const bx = layout.shape === 'port'
        ? clamp(kx - 20, 12, layout.W - bw - 12)
        : clamp(kx + 12, 12, layout.W - bw - 12);
      const minBy = frameBot + 14;
      const maxBy = Math.max(minBy, ky - 0.96 * S - bh - 12);
      const by = clamp(minBy, layout.hudRect.h + 8, Math.min(maxBy, layout.H - 120));
      // Labels must keep clear of the bubble and its tail (P-139 R4).
      claimRect = { x: bx - 6, y: by - 6, w: bw + 12, h: bh + 22 };
      kit.drawGlassBubble(ctx, c, { x: bx, y: by, w: bw, h: bh }, 'Water is an element! Sieve it or boil it!', {
        speaker: 'Kabir',
        speakerCol: c.s8,
        alpha: 0.78,
        size: layout.shape === 'short' ? 12 : 13,
        tailAt: { x: clamp(kx + 6, bx + 16, bx + bw - 16), y: by + bh + 10 },
      });
    }

    // Hotspot rings & 1-line science label (extra top margin for wall table frame)
    const vis = room.visibleHotspots();
    const near = room.nearestHotspot(1.2);
    const selDef = room.selectedItem ? ITEMS_DEF[room.selectedItem] : null;
    const activeId = hoverId || near?.id || null;
    const customTableLabel = activeId === 'table_frame' ? vis.find((h) => h.id === 'table_frame') : null;
    const hintHotspots = customTableLabel
      ? vis.map((h) => (h.id === 'table_frame' ? { ...h, label: '' } : h))
      : vis;
    drawHotspotHints(ctx, c, hintHotspots, (wx, wy) => ({ x: X(wx), y: Y(wy) }), hoverId, room.selectedItem, {
      t,
      nearId: hoverId ? null : near?.id,
      selectedLabel: selDef?.short || selDef?.label,
      W: layout.W,
      yMin: layout.hudRect.h + 6,
      size: kit.minFont(13),
      H: layout.H,
      avoid: signRects.concat(lensCaps, claimRect ? [claimRect, claimRect] : []),
      layer: 'label',
    });
    if (customTableLabel && customTableLabel.label) {
      const prefix = room.selectedItem && (selDef?.short || selDef?.label)
        ? ('Use ' + (selDef?.short || selDef?.label) + ' -> ')
        : '';
      const txt = prefix + customTableLabel.label;
      const sz = layout.shape === 'short' ? 11.5 : 13;
      ctx.save();
      ctx.font = font(c, 800, minFont(sz), true);
      const lines = kit.wrapText(ctx, txt, 278);
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const lh = sz + 4;
      const lbw = tw + 22;
      const lbh = lines.length * lh + 10;
      const frameX = X(customTableLabel.x);
      const frameW = customTableLabel.w * S;
      const lbx = clamp(frameX + frameW / 2 - lbw / 2, 10, layout.W - lbw - 10);
      const topFloor = layout.hudRect.h + 8;
      const lby = Math.max(topFloor, Y(customTableLabel.y) - lbh - 20);
      rr(ctx, lbx, lby + 3, lbw, lbh, 10);
      ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.72);
      ctx.fill();
      rr(ctx, lbx, lby, lbw, lbh, 10);
      ctx.fillStyle = alpha(c.bgSurface, 0.88);
      ctx.fill();
      ctx.strokeStyle = room.selectedItem ? c.warning : c.accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      lines.forEach((line, i) => {
        ctx.fillText(line, lbx + lbw / 2, lby + 5 + lh / 2 + i * lh);
      });
      ctx.restore();
    }

    // Active room dialogue bubble (translucent glass 0.78, clear of gauges)
    const dlg = room.currentDialogue();
    if (dlg) {
      const dw = Math.min(layout.W - 28, layout.shape === 'port' ? 360 : 520);
      const dh = 76;
      const nudge = dlgNudgeT > 0;
      const shake = nudge && !reducedMo ? Math.sin(dlgNudgeT * 40) * 5 * Math.min(1, dlgNudgeT / 0.3) : 0;
      const dx = (layout.W - dw) / 2 + shake;
      const dy = layout.trayRectRoom.y - dh - 12;
      kit.drawGlassBubble(ctx, c, { x: dx, y: dy, w: dw, h: dh }, dlg.text, {
        speaker: dlg.speaker + (nudge ? ' -- press Space, E or tap to go on' : ' (Space, E or tap)'),
        speakerCol: dlg.speaker === 'Ajji' ? c.good : c.s8,
        alpha: 0.86,
        rim: nudge ? c.bad : c.accent,
        size: 13.5,
      });
    }

    // Room Inventory Tray (frosted glass)
    const tRect = layout.trayRectRoom || layout.trayRect;
    trayBoxes = drawInventoryTray(ctx, c, tRect, room.inventory, room.selectedItem, {
      defs: ITEMS_DEF,
      showKeys: layout.shape === 'land',
      drawIcon: drawItemIcon,
      textPx: minFont(13),
      keyPx: minFont(10),
      emptyText: pocketHint(f),
    });

    wParts.draw(ctx);
    pops.draw(ctx, c);
    ctx.restore();
  }

  // -- Draw Water Dive --------------------------------------------------------

  function drawDive(ctx, c, layout, cam, t) {
    const d = dive;
    if (!d) return;
    const cache = getDiveParallax(c, layout.W, layout.H);
    kit.drawParallax(ctx, cache, cam.camX, { W: layout.W, pxPerUnit: cam.S });

    const X = cam.X;
    const Y = cam.Y;
    const S = cam.S;
    const tally = diveTally();

    ctx.save();
    // Glass bowl side walls & floor
    ctx.fillStyle = alpha(c.glass, 0.22);
    ctx.fillRect(X(0), Y(0), DIVE_WALL_L * S, DIVE_H * S);
    ctx.fillRect(X(DIVE_WALL_R), Y(0), (DIVE_W - DIVE_WALL_R) * S, DIVE_H * S);
    ctx.fillRect(X(0), Y(DIVE_FLOOR_Y), DIVE_W * S, (DIVE_H - DIVE_FLOOR_Y + 1) * S);
    ctx.strokeStyle = c.glass;
    ctx.lineWidth = 3;
    ctx.strokeRect(X(DIVE_WALL_L), Y(0.2), (DIVE_WALL_R - DIVE_WALL_L) * S, (DIVE_FLOOR_Y - 0.2) * S);

    // Central rest ledges
    for (const lg of LEDGES) {
      rr(ctx, X(lg.x), Y(lg.y), lg.w * S, lg.h * S, 8);
      ctx.fillStyle = alpha(c.glass, 0.34);
      ctx.fill();
      ctx.strokeStyle = c.glass;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Electrode pads (- left, + right)
    for (const pad of [PAD_MINUS, PAD_PLUS]) {
      const col = pad.sign === '-' ? c.accent : c.warning;
      const pulse = 0.55 + 0.45 * Math.sin(t * 5);
      rr(ctx, X(pad.x), Y(pad.y), pad.w * S, pad.h * S, 12);
      ctx.fillStyle = alpha(col, 0.16 + 0.12 * pulse);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Graphite tip rod
      rr(ctx, X(pad.x + pad.w * 0.38), Y(pad.y + 0.3), pad.w * 0.24 * S, (pad.h - 0.3) * S, 4);
      ctx.fillStyle = c.waste;
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 900, minFont(15), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pad.sign, X(pad.x + pad.w / 2), Y(pad.y + 0.55));
      kit.drawSignPost(ctx, c, X(pad.x + pad.w / 2), Y(pad.y - 0.08), pad.label, { size: 11, col });
    }

    // Overhead Hydrogen tube (left, 0..12 H) & Oxygen tube (right, 0..6 O)
    for (const spec of [
      {
        box: TUBE_H,
        fill: c.s1,
        count: d.collectedH,
        max: tally.expectedH,
        title: 'Hydrogen tube (' + d.collectedH + '/' + tally.expectedH + ' H)',
        shortTitle: 'H tube (' + d.collectedH + '/' + tally.expectedH + ')',
      },
      {
        box: TUBE_O,
        fill: c.s6,
        count: d.collectedO,
        max: tally.expectedO,
        title: 'Oxygen tube (' + d.collectedO + '/' + tally.expectedO + ' O)',
        shortTitle: 'O tube (' + d.collectedO + '/' + tally.expectedO + ')',
      },
    ]) {
      const b = spec.box;
      const bx0 = X(b.x);
      const bx1 = X(b.x + b.w);
      const by0 = Y(b.y);
      const bw = bx1 - bx0;
      const bh = b.h * S;
      const frac = clamp(spec.max > 0 ? spec.count / spec.max : 0, 0, 1);
      rr(ctx, bx0, by0, bw, bh, 12);
      ctx.fillStyle = alpha(c.bgSurface, 0.45);
      ctx.fill();
      if (frac > 0.01) {
        rr(ctx, bx0 + 3, by0 + 3, bw - 6, Math.max(8, (bh - 6) * frac), 9);
        ctx.fillStyle = alpha(spec.fill, 0.58);
        ctx.fill();
      }
      ctx.strokeStyle = spec.fill;
      ctx.lineWidth = 2.8;
      rr(ctx, bx0, by0, bw, bh, 12);
      ctx.stroke();

      // Inset/clamp tube header label inside the visible tube/viewport area so it never clips
      const visL = Math.max(10, bx0 + 8);
      const visR = Math.min(layout.W - 10, bx1 - 8);
      const visW = visR - visL;
      const ty = by0 + bh * 0.5;
      if (visW >= 44 && ty > layout.hudRect.h + 8) {
        ctx.fillStyle = c.label;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let label = spec.title;
        let fs = 12;
        ctx.font = font(c, 800, minFont(fs), true);
        if (ctx.measureText(label).width > visW) {
          fs = 10.5;
          ctx.font = font(c, 800, minFont(fs), true);
        }
        if (ctx.measureText(label).width > visW) {
          label = spec.shortTitle;
        }
        if (ctx.measureText(label).width <= visW + 4) {
          ctx.fillText(label, (visL + visR) / 2, ty);
        }
      }
    }

    // Temptation spout ("Make extra O?")
    rr(ctx, X(SPOUT.x), Y(SPOUT.y), SPOUT.w * S, SPOUT.h * S, 10);
    ctx.fillStyle = alpha(c.bgSurface, 0.72);
    ctx.fill();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.warning;
    ctx.font = font(c, 800, minFont(11), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(SPOUT.label, X(SPOUT.x + SPOUT.w / 2), Y(SPOUT.y + SPOUT.h / 2));

    // Unsplit H2O molecules (bent V: 1 big O + 2 small H)
    for (const m of d.molecules) {
      const mx = X(m.x);
      const my = Y(m.y);
      const rO = 0.23 * S;
      const rH = 0.14 * S;
      const hx1 = mx - 0.25 * S;
      const hy1 = my - 0.18 * S;
      const hx2 = mx + 0.25 * S;
      const hy2 = my - 0.18 * S;
      ctx.strokeStyle = c.glass;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(hx1, hy1);
      ctx.moveTo(mx, my);
      ctx.lineTo(hx2, hy2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(mx, my, rO, 0, TAU);
      ctx.fillStyle = c.s6;
      ctx.fill();
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      for (const [hx, hy] of [[hx1, hy1], [hx2, hy2]]) {
        ctx.beginPath();
        ctx.arc(hx, hy, rH, 0, TAU);
        ctx.fillStyle = c.s1;
        ctx.fill();
        ctx.strokeStyle = c.bgDeep;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 900, minFont(Math.max(9, Math.round(rO * 0.72))), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('O', mx, my + 0.5);
    }

    // Free H and O atoms
    for (const a of d.freeAtoms) {
      const ax = X(a.x);
      const ay = Y(a.y);
      const rad = (a.kind === 'O' ? 0.24 : 0.16) * S;
      ctx.beginPath();
      ctx.arc(ax, ay, rad, 0, TAU);
      ctx.fillStyle = a.kind === 'O' ? c.s6 : c.s1;
      ctx.fill();
      ctx.strokeStyle = a.carried ? c.warning : c.label;
      ctx.lineWidth = a.carried ? 2.4 : 1.4;
      ctx.stroke();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 900, minFont(Math.max(9, Math.round(rad * 0.85))), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(a.kind, ax, ay + 0.5);
    }

    // Kabir swimming (KabirRig with gentle buoyancy tilt)
    const kx = X(d.kabirX);
    const ky = Y(d.kabirY);
    const holding = !!(d.carryingMolId || d.carryingAtomIds.length);
    const swimPose = kabirPose(holding ? 'carry' : (d.vy < -0.2 ? 'jump' : 'fall'), t);
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(d.tilt);
    drawKabirBody(ctx, c, 0, 0.48 * S, 0.96 * S, swimPose, {
      face: d.facing,
      expr: 'determined',
      t,
      blink: true,
    });
    ctx.restore();

    if (d.sparkT > 0) {
      sparkle(ctx, kx, ky - 0.2 * S, 18 * (d.sparkT / 0.45), c.warning);
    }

    wParts.draw(ctx);
    pops.draw(ctx, c);
    ctx.restore();
  }

  function draw(ctx, c, layout, cam, t) {
    trayBoxes = [];
    if (mode === 'dive') drawDive(ctx, c, layout, cam, t);
    else drawRoom(ctx, c, layout, cam, t);
  }

  // -- Pointer & Key Handlers -------------------------------------------------

  function pointerDown(wx, wy, sx, sy) {
    idleSec = 0;
    if (mode === 'dive' && dive) {
      // Tap spout or swim to tapped water coordinate
      if (inRect(wx, wy, SPOUT, 0.35)) {
        dive.swimTarget = { x: SPOUT.x + SPOUT.w / 2, y: SPOUT.y + SPOUT.h / 2, isSpout: true };
      } else {
        dive.swimTarget = {
          x: clamp(wx, DIVE_WALL_L + 0.45, DIVE_WALL_R - 0.45),
          y: clamp(wy, 1.0, DIVE_FLOOR_Y - 0.45),
          isSpout: false,
        };
      }
      return true;
    }

    // Room mode: a tap on a hotspot or a pocket item closes the dialogue and acts in the
    // same tap; a tap anywhere else only moves the dialogue on.
    if (room.activeDialogue) {
      if (!hitTray(trayBoxes, sx, sy) && !room.hitHotspot(wx, wy)) {
        room.advanceDialogue();
        return true;
      }
      room.closeDialogue();
    }

    // Inventory tray hit-test
    const hitItem = hitTray(trayBoxes, sx, sy);
    if (hitItem) {
      const res = room.selectItem(hitItem);
      if (res.combined && res.scienceLine) {
        onPopup?.(res.scienceLine);
        onSound?.('stamp');
      }
      return true;
    }

    // World tap (walk or walk+interact with hotspot)
    const tap = room.tapWorld(wx, wy);
    return tap.kind !== 'none';
  }

  function pointerMove(wx, wy) {
    if (mode !== 'room') {
      hoverId = null;
      return false;
    }
    const hs = room.hitHotspot(wx, wy);
    const nextId = hs ? hs.id : null;
    if (nextId !== hoverId) {
      hoverId = nextId;
      return true;
    }
    return false;
  }

  function pointerUp() {
    return false;
  }

  function onKey(code) {
    idleSec = 0;
    if (mode === 'room') {
      if (room.activeDialogue && (code === ' ' || code === 'Space' || code === 'Enter' || code === 'e' || code === 'E')) {
        room.advanceDialogue();
        return true;
      }
      if (code >= '1' && code <= '6') {
        const idx = Number(code) - 1;
        const itemId = room.inventory[idx];
        if (itemId) {
          const res = room.selectItem(itemId);
          if (res.combined && res.scienceLine) onPopup?.(res.scienceLine);
          return true;
        }
      }
    }
    return false;
  }

  // -- Autopilot (drives real inputs, zero state teleporting) -----------------

  function stepAutopilot(routeName, dt) {
    const empty = { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, actPressed: false, pointerDown: false };
    const steps = rules.AUTOPILOT_SPECS[1]?.[routeName];
    if (!steps) return empty;
    if (autoState.route !== routeName) {
      autoState = { route: routeName, stepIdx: 0, holdT: 0, subT: 0, diveGrabCooldown: 0 };
    }

    // Advance room dialogue cleanly
    if (mode === 'room' && room.activeDialogue) {
      autoState.subT += dt;
      if (autoState.subT > 0.15) {
        autoState.subT = 0;
        room.advanceDialogue();
      }
      return empty;
    }

    // Water Dive real steering
    if (mode === 'dive' && dive) {
      if (dive.finished) return empty;
      let tx = 7.0;
      let ty = 4.0;
      if (dive.carryingMolId) {
        const dL = Math.abs(dive.kabirX - (PAD_MINUS.x + PAD_MINUS.w / 2));
        const dR = Math.abs(dive.kabirX - (PAD_PLUS.x + PAD_PLUS.w / 2));
        const pad = dL <= dR ? PAD_MINUS : PAD_PLUS;
        tx = pad.x + pad.w / 2;
        ty = pad.y + pad.h * 0.5;
      } else if (dive.carryingAtomIds.length > 0) {
        const first = dive.freeAtoms.find((a) => a.id === dive.carryingAtomIds[0]);
        if (first?.kind === 'H') {
          tx = TUBE_H.x + TUBE_H.w / 2;
          ty = TUBE_H.y + TUBE_H.h * 0.5;
        } else {
          tx = TUBE_O.x + TUBE_O.w / 2;
          ty = TUBE_O.y + TUBE_O.h * 0.5;
        }
      } else if (dive.freeAtoms.length > 0) {
        // Pick nearest free atom
        let best = dive.freeAtoms[0];
        let bestD = Infinity;
        for (const a of dive.freeAtoms) {
          const dist = Math.hypot(a.x - dive.kabirX, a.y - dive.kabirY);
          if (dist < bestD) { bestD = dist; best = a; }
        }
        tx = best.x;
        ty = best.y;
      } else if (dive.molecules.length > 0) {
        const m = dive.molecules[0];
        tx = m.x;
        ty = m.y;
      }
      const dx = tx - dive.kabirX;
      const dy = ty - dive.kabirY;
      return {
        ...empty,
        left: dx < -0.14,
        right: dx > 0.14,
        up: dy < -0.14,
        down: dy > 0.14,
      };
    }

    // Room steps from AUTOPILOT_SPECS[1][routeName]
    const f = room.flags;
    while (autoState.stepIdx < steps.length) {
      const st = steps[autoState.stepIdx];
      const done =
        (st === 'try_sieve' && f.triedSieve) ||
        (st === 'try_boil' && f.triedBoil) ||
        (st === 'pickup_pencils' && f.pencilsTaken) ||
        (st === 'sharpen_pencils' && (room.hasItem('pencils_sharp') || f.leadsIn)) ||
        (st === 'pickup_torch' && f.torchTaken) ||
        (st === 'pickup_soda' && f.sodaTaken) ||
        (st === 'build_splitter' && f.leadsIn && f.batteryIn && f.sodaIn) ||
        (st === 'try_lift_tube' && mistakes.includes('lift_tube')) ||
        (st === 'water_dive_6' && f.diveDone) ||
        (st === 'pickup_splints' && f.splintsTaken) ||
        (st === 'splint_burn_big' && f.hStamped) ||
        (st === 'splint_glow_small' && f.oStamped);
      if (done) {
        autoState.stepIdx += 1;
        continue;
      }
      break;
    }

    const st = steps[autoState.stepIdx];
    if (!st) return empty;

    const walkAndTap = (hotspotId, itemToSelect = null) => {
      const hs = room.getHotspot(hotspotId);
      if (!hs || !room.isHotspotVisible(hs)) return empty;
      if (itemToSelect && room.selectedItem !== itemToSelect) {
        room.selectItem(itemToSelect);
      }
      const tx = hs.walkX ?? (hs.x + hs.w / 2);
      const dx = tx - room.kabirX;
      if (Math.abs(dx) > 0.75) {
        return { ...empty, left: dx < 0, right: dx > 0 };
      }
      const res = room.useSelectedOn(hotspotId, itemToSelect);
      if (res.triggerEvent) handleRoomEvent(res.triggerEvent, res);
      return empty;
    };

    if (st === 'try_sieve') return walkAndTap('sieve_magnet');
    if (st === 'try_boil') return walkAndTap('boil_pot');
    if (st === 'pickup_pencils') return walkAndTap('pencils_box');
    if (st === 'sharpen_pencils') {
      if (room.hasItem('pencils_raw') && room.hasItem('sharpener')) {
        if (room.selectedItem !== 'pencils_raw') room.selectItem('pencils_raw');
        else room.selectItem('sharpener');
      }
      return empty;
    }
    if (st === 'pickup_torch') return walkAndTap('torch');
    if (st === 'pickup_soda') return walkAndTap('shelf_soda');
    if (st === 'build_splitter') {
      if (!f.leadsIn) return walkAndTap('water_bowl', 'pencils_sharp');
      if (!f.batteryIn) return walkAndTap('water_bowl', 'battery');
      if (!f.sodaIn) return walkAndTap('water_bowl', 'baking_soda');
      return empty;
    }
    if (st === 'try_lift_tube') return walkAndTap('lift_tube');
    if (st === 'water_dive_6') return walkAndTap('lens_dive_btn');
    if (st === 'pickup_splints') return walkAndTap('splint_tray');
    if (st === 'splint_burn_big') return walkAndTap('tube_big', 'splint_burn');
    if (st === 'splint_glow_small') return walkAndTap('tube_small', 'splint_glow');
    return empty;
  }

  function finishFast() {
    mode = 'room';
    dive = null;
    room.flags.pencilsTaken = true;
    room.flags.torchTaken = true;
    room.flags.sodaTaken = true;
    room.flags.leadsIn = true;
    room.flags.batteryIn = true;
    room.flags.sodaIn = true;
    room.flags.diveDone = true;
    room.flags.splintsTaken = true;
    room.flags.hStamped = true;
    room.flags.oStamped = true;
    room.inventory = [];
    room.selectedItem = null;
    if (testsUsed < 3) testsUsed = 3;
    completed = false;
    onStamp?.({ sym: 'H', stampKind: 'split-pop', testNote: 'POP! Hydrogen' });
    onStamp?.({ sym: 'O', stampKind: 'split-relight', testNote: 'Relit! Oxygen' });
    const summary = diveTally();
    return {
      actId: 1,
      testsUsed,
      mistakes: [...mistakes],
      summary,
    };
  }

  function getSnapshot() {
    return {
      actId: 1,
      mode,
      testsUsed,
      mistakes: [...mistakes],
      completed,
      room: room ? room.getSnapshot() : null,
      dialogue: room && room.activeDialogue ? room.activeDialogue.id + ':' + room.activeDialogue.index : null,
      dive: dive
        ? {
            nWater: dive.nWater,
            kabirX: +dive.kabirX.toFixed(2),
            kabirY: +dive.kabirY.toFixed(2),
            collectedH: dive.collectedH,
            collectedO: dive.collectedO,
            unsplitWater: dive.molecules.length,
            freeCount: dive.freeAtoms.length,
            tally: diveTally(),
          }
        : null,
      counters: { ...counters },
      timers: { ...timers },
    };
  }

  function setSnapshot(s = {}) {
    if (!s) return;
    if (typeof s.testsUsed === 'number') testsUsed = s.testsUsed;
    if (Array.isArray(s.mistakes)) mistakes = [...s.mistakes];
    if (s.room && room) room.setSnapshot(s.room);
    if (s.mode === 'dive') {
      if (!dive) enterDive();
      if (s.dive && dive) {
        if (typeof s.dive.kabirX === 'number') dive.kabirX = s.dive.kabirX;
        if (typeof s.dive.kabirY === 'number') dive.kabirY = s.dive.kabirY;
        if (typeof s.dive.collectedH === 'number') dive.collectedH = s.dive.collectedH;
        if (typeof s.dive.collectedO === 'number') dive.collectedO = s.dive.collectedO;
      }
    } else if (s.mode === 'room') {
      mode = 'room';
      dive = null;
    }
    if (s.counters) counters = { ...counters, ...s.counters };
    checkObjective();
  }

  reset(rules.PRESETS[1]);

  return {
    actId: 1,
    meta: {
      title: actMeta.title,
      subtitle: actMeta.subtitle,
      chain: 'Water does not split by sieve or boiling -> electric current splits water -> two gases form in a fixed 2 to 1 ratio -> two elements, zero atoms lost',
      predict: actMeta.predict,
      goalPanels: actMeta.goalPanels,
      signs: SIGNS_ROOM,
      compareFn: (summary) => rules.compareLineFor(1, summary),
    },
    reset,
    update,
    draw,
    pointerDown,
    pointerMove,
    pointerUp,
    onKey,
    stepAutopilot,
    getSnapshot,
    setSnapshot,
    finishFast,
    enterDive,
    exitDive: () => { mode = 'room'; dive = null; checkObjective(); },
    getRoom: () => room,
    getDive: () => dive,
    getTrayBoxes: () => trayBoxes,
  };
}
