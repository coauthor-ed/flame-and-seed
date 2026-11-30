/**
 * MissingCardsAct3 - Act 3 ("The Loft: Proton count, not weight + The Empty Card")
 * for "The Missing Cards" (L01-05-06).
 *
 * Implements the frozen Act controller contract (MissingCardsGame.design.md
 * section 9.5):
 *   export function createAct3(deps) -> {
 *     actId, meta, reset, update, draw,
 *     pointerDown, pointerMove, pointerUp, onKey,
 *     stepAutopilot, getSnapshot, setSnapshot, finishFast,
 *     enterDive, exitDive, getRoom, getDive, getTrayBoxes
 *   }
 *
 * Includes:
 *   - Loft Sort Room (11.5 x 5.4 KH, 3 cached parallax layers dark & light,
 *     wall table board with distinct slot_col5 / slot_col6 / slot_gap clear of
 *     <=4 staggered wall signs and Kabir bubbles, mouse's nest, Ajji's lab box)
 *   - Mass vs Proton sort: placing I (126.9) in col 5 and Te (127.6) in col 6
 *     triggers clash + mass_sort cause card + saves massSortedSnapshot for the
 *     Finale ghost replay. Placing Te/I before counting both nuclei triggers
 *     Ajji's zero-penalty refusal line. After both dives, placing Te (52) in
 *     col 5 and I (53) in col 6 stamps both cards.
 *   - Proton Dive (14.0 x 7.5 KH, floor y=6.8, spawn x=1.0 y=5.8, ~5 KH camera
 *     + edge arrows, 3 cached parallax layers dark & light): glowing +10/+1
 *     proton bounce pads with once-per-pad counted guard reaching exact Z=52 Te
 *     and Z=53 I, silent neutron pads (mass only), and Te Isotope Alcove
 *     (<=1.6 KH reach, non-penalizing onIsotopeCard for Te-126 vs Te-128).
 *   - Empty "?" Card & Gallium: 1871 neighbours sheet (Al 27, In 115, Zn 65,
 *     As 75 past eka-Si gap -- NEVER Ge), 3-dial modal (modalOpen=true, full
 *     keyboard + tap/click controls), Ajji lab box eka-aluminium test (shine,
 *     density, melt at 29.76 C), stamps Ga!
 *
 * ASCII-only, zero hex literals (StoryKit tokens only), deterministic PRNG,
 * zero sister-game imports.
 */
import { alpha, mix, darken, lighten, font, rr, ellipse, sparkle } from '../shared/StoryKit.js';
import { loadImages, Particles, Popups, chip } from '../shared/FlagshipKit.js';
import { drawKabirBody, kabirPose } from '../shared/CastKit.js';
import { kabirHand } from '../shared/KabirRig.js';
import { minFont, fitLabel } from './MissingCardsKit.js';

const TAU = Math.PI * 2;
const ROOM_W = 11.5;
const ROOM_H = 5.4;
const FLOOR_Y = 4.65;

const DIVE_W = 14.0;
const DIVE_H = 7.5;
const DIVE_FLOOR_Y = 6.8;
const DIVE_WALL_L = 0.35;
const DIVE_WALL_R = 13.65;

const GRAV = 18.0;
const RUN_SPEED = 4.2;
const JUMP_VY = -7.6;
const BOUNCE_VY = -8.4;
const MAX_FALL = 11.0;
const COYOTE_S = 0.10;
const BUFFER_S = 0.12;

const OXIDE_OPTS = ['XO', 'X2O3', 'XO2'];
const MASS_MIN = 55;
const MASS_MAX = 80;

const AJJI_ROOM_CUTOUTS = {
  watch: new URL('../../story/cast/cutouts/ajji-stand-watch.webp', import.meta.url).href,
  explain: new URL('../../story/cast/cutouts/ajji-point-explain.webp', import.meta.url).href,
};

const ITEMS_DEF = {
  card_te: { label: 'Te card (127.6)', short: 'Te (127.6)' },
  card_i: { label: 'I card (126.9)', short: 'I (126.9)' },
  ga_card: { label: 'Predicted "?" card', short: '? card' },
};

const DIALOGUES = {
  mouse_nest: [
    { speaker: 'Kabir', text: 'Look! The mouse built a soft nest from the torn edges. Here are tellurium and iodine.' },
  ],
  ajji_refuse_uncounted: [
    { speaker: 'Ajji', text: 'Good guess -- but an idea is not yet evidence! Dive into both nuclei to prove their proton counts first.' },
  ],
  ajji_box_locked: [
    { speaker: 'Ajji', text: 'Not yet! Write your prediction on the blank card first -- just like Mendeleev did in 1871.' },
  ],
  ajji_box_unlocked: [
    { speaker: 'Ajji', text: 'Mendeleev named it eka-aluminium in 1871. Watch closely -- I will hold it on my warm spoon.' },
    { speaker: 'Kabir', text: 'Whoa! It is turning into a shiny puddle right on Ajji\'s spoon!' },
  ],
};

// One wall sign; the board and two LENS labels make the room's 4 signs. The
// proton/neutron rule lives in the objective line once the lenses matter (P-139 R5).
const SIGNS_ROOM = [
  { x: 5.85, y: 0.84, text: 'Families share traits down a column', maxW: 196 },
];

// Proton Dive exact pad layouts (Section 4.2, all steps <= 1.4 KH)
const NEUTRON_BASE = [
  { x: 3.3, y: 5.8, w: 1.0, h: 0.32, val: 12 },
  { x: 5.5, y: 5.2, w: 1.0, h: 0.32, val: 12 },
  { x: 7.7, y: 4.6, w: 1.0, h: 0.32, val: 12 },
  { x: 9.7, y: 5.0, w: 1.0, h: 0.32, val: 12 },
  { x: 11.2, y: 5.6, w: 1.0, h: 0.32, val: 12 },
  { x: 12.4, y: 4.8, w: 1.0, h: 0.32, val: 14 },
];

const PROTON_TE = [
  { id: 'p0', x: 2.2, y: 5.6, w: 1.1, h: 0.35, val: 10 },
  { id: 'p1', x: 4.4, y: 4.8, w: 1.1, h: 0.35, val: 10 },
  { id: 'p2', x: 6.6, y: 4.0, w: 1.1, h: 0.35, val: 10 },
  { id: 'p3', x: 8.8, y: 3.4, w: 1.1, h: 0.35, val: 10 },
  { id: 'p4', x: 10.6, y: 4.4, w: 1.1, h: 0.35, val: 10 },
  { id: 'p5', x: 11.8, y: 3.6, w: 0.9, h: 0.35, val: 1 },
  { id: 'p6', x: 12.6, y: 2.8, w: 0.9, h: 0.35, val: 1 },
];

const PROTON_I = [
  { id: 'p0', x: 2.2, y: 5.6, w: 1.1, h: 0.35, val: 10 },
  { id: 'p1', x: 4.4, y: 4.8, w: 1.1, h: 0.35, val: 10 },
  { id: 'p2', x: 6.6, y: 4.0, w: 1.1, h: 0.35, val: 10 },
  { id: 'p3', x: 8.8, y: 3.4, w: 1.1, h: 0.35, val: 10 },
  { id: 'p4', x: 10.6, y: 4.4, w: 1.1, h: 0.35, val: 10 },
  { id: 'p5', x: 11.6, y: 3.6, w: 0.9, h: 0.35, val: 1 },
  { id: 'p6', x: 12.4, y: 2.8, w: 0.9, h: 0.35, val: 1 },
  { id: 'p7', x: 10.0, y: 2.2, w: 0.9, h: 0.35, val: 1 },
];

// Isotope Side Alcove (Te dive only, 1.2 KH above P6 at y=2.8 -> <= 1.6 KH reach)
const ISOTOPE_LEDGE = { x: 11.4, y: 1.6, w: 2.2, h: 0.26 };
const ISOTOPE_PAD = { x: 12.0, y: 1.32, w: 1.0, h: 0.28, val: 2 };

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function hitBox(b, x, y, pad = 4) {
  return !!b && x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
}

function saveAct3Companion(storageKey, data) {
  try {
    const key = storageKey + ':a3';
    const prevRaw = globalThis.sessionStorage?.getItem(key);
    const prev = prevRaw ? JSON.parse(prevRaw) : {};
    globalThis.sessionStorage?.setItem(key, JSON.stringify({ ...prev, ...data }));
  } catch (_) {
    /* non-browser or blocked storage */
  }
}

function drawItemIcon(ctx, c, id, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = s * 0.84;
  const h = s * 1.0;
  const col = id === 'card_te' ? c.s6 : id === 'card_i' ? c.s7 : c.accent;
  const sym = id === 'card_te' ? 'Te' : id === 'card_i' ? 'I' : '?';
  rr(ctx, -w / 2, -h / 2, w, h, 4);
  ctx.fillStyle = mix(c.bgSurface, col, 0.28);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 900, minFont(Math.max(9, Math.round(s * 0.52))), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sym, 0, 0.5);
  ctx.restore();
}

export function createAct3(deps = {}) {
  const {
    rules,
    kit,
    adventure,
    getStamped,
    onCause,
    onIsotopeCard,
    onStamp,
    onObjective,
    onComplete,
    onSound,
    onPopup,
  } = deps;

  const { AdventureRoom, drawHotspotHints, drawInventoryTray, hitTray } = adventure;
  const actMeta = rules.ACT_META[3];

  const ajjiImg = loadImages(AJJI_ROOM_CUTOUTS, () => {});
  const rnd = rules.seeded(303);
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
  let claimAge = 0;
  let kabirAnim = { pose: 'stand', expr: 'neutral', timer: 0, walkPhase: 0 };

  // Loft wall board slot state (distinct targets slot_col5 & slot_col6)
  let boardSlots = { col5: null, col6: null };
  let boardClash = false;
  let massSortedSnapshot = null;
  let userDials = null;

  // 3-Dial Prediction Sheet state (modalOpen = true while open)
  let dialSheet = {
    open: false,
    mass: 60,
    metal: false,
    oxide: 'XO',
    focusRow: 0,
    feedback: '',
    fieldErrs: { mass: false, metal: false, oxide: false },
    hadMiss: false,
    draggingSlider: false,
    boxes: {},
  };

  // Gallium lab-box interactive bench test (shine, density, melt)
  let gaBench = {
    active: false,
    t: 0,
    done: false,
  };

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
  let autoState = { route: null, stepIdx: 0, subT: 0, badDialsDone: false, diveRetryT: 0 };

  function recordMistake(id) {
    if (id && !mistakes.includes(id)) mistakes.push(id);
  }

  function refreshCardLabels() {
    const f = room ? room.flags : {};
    ITEMS_DEF.card_te.short = f.teCounted ? 'Te (Z=52)' : 'Te (127.6)';
    ITEMS_DEF.card_te.label = f.teCounted ? 'Te card (Z=52, 127.6)' : 'Te card (127.6)';
    ITEMS_DEF.card_i.short = f.iCounted ? 'I (Z=53)' : 'I (126.9)';
    ITEMS_DEF.card_i.label = f.iCounted ? 'I card (Z=53, 126.9)' : 'I card (126.9)';
  }

  function objectiveText() {
    const f = room ? room.flags : {};
    if (mode === 'dive' && dive) {
      if (dive.finished && dive.el === 'Te' && !dive.isotopeBonusDone) {
        return 'All 52 protons counted! Bonus: jump onto the +2n pad, or drop down to go back.';
      }
      return 'Bounce the glowing proton pads: count ' + dive.el + '\'s protons (' + dive.countedZ + ' so far).';
    }
    if (f.gaStamped) return 'All nine cards stamped! Ready for the Finale.';
    if (f.dialsDone) return 'Open Ajji\'s box and watch Ajji test eka-aluminium.';
    if (f.teStamped && f.iStamped) return 'Set 3 dials on the "?" card using its neighbours.';
    if (f.teCounted && f.iCounted) return 'Order Te (52) before I (53) so families line up.';
    if (f.teCounted && !f.iCounted) return 'Te has 52 protons. Now tap the I lens and count iodine.';
    if (f.iCounted && !f.teCounted) return 'I has 53 protons. Now tap the Te lens and count tellurium.';
    if (f.massTried) return 'Families clash! Tap a lens: protons ding, neutrons only add weight.';
    return 'Place Te and I on the table, or check their scraps.';
  }

  function checkObjective() {
    const next = objectiveText();
    if (next !== lastObjective) {
      lastObjective = next;
      onObjective?.(next);
    }
    return next;
  }

  function buildSummary() {
    const d = userDials || { mass: rules.GALLIUM_DATA.predMass, metal: true, oxide: rules.GALLIUM_DATA.predOxide };
    return {
      userDials: { ...d },
      uMass: d.mass,
      uMetal: d.metal === false || d.metal === 'non-metal' ? 'non-metal' : 'metal',
      uOxide: d.oxide,
      massSortedSnapshot: massSortedSnapshot ? { ...massSortedSnapshot } : null,
      isotopeSeen: !!room?.flags?.isotopeSeen,
    };
  }

  function checkActComplete() {
    if (completed) return;
    if (room.flags.teStamped && room.flags.iStamped && room.flags.gaStamped) {
      completed = true;
      completeTimer = 0.85;
    }
  }

  // -- Proton Dive Construction & Physics -------------------------------------

  function makeDive(elSym = 'Te') {
    const isTe = elSym !== 'I';
    const src = isTe ? PROTON_TE : PROTON_I;
    const targetZ = isTe ? 52 : 53;
    return {
      el: isTe ? 'Te' : 'I',
      elName: isTe ? 'Tellurium' : 'Iodine',
      targetZ,
      countedZ: 0,
      neutronsN: 74,
      massA: targetZ + 74,
      isotopeBonusDone: false,
      kabirX: 1.0,
      kabirY: 5.8, // top of 1.0 KH sprite -> feet at 6.8 (DIVE_FLOOR_Y)
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyoteT: COYOTE_S,
      bufferT: 0,
      dropThroughT: 0,
      dropFromY: null,
      walkPhase: 0,
      tapTarget: null,
      protonPads: src.map((p) => ({ ...p, counted: false, flashT: 0 })),
      neutronPads: NEUTRON_BASE.map((p, i) => ({ ...p, id: 'n' + i, pulseT: 0 })),
      isotopePad: isTe ? { ...ISOTOPE_PAD, triggered: false, pulseT: 0 } : null,
      lastLandPadId: null,
      establishT: 0,
      doneTimer: 0,
      finished: false,
      ringT: 0,
    };
  }

  function enterDive(which = 'Te') {
    const el = which === 'I' || which === 'iodine' ? 'I' : 'Te';
    mode = 'dive';
    dive = makeDive(el);
    claimHide = true;
    hoverId = null;
    dialSheet.open = false;
    onSound?.('spark');
    checkObjective();
  }

  function exitDive() {
    mode = 'room';
    dive = null;
    checkObjective();
  }

  function finishDive() {
    if (!dive) return;
    const isTe = dive.el === 'Te';
    if (isTe) {
      room.flags.teCounted = true;
      if (!room.flags.teTaken && !room.flags.teStamped) {
        room.flags.teTaken = true;
        room.addItem('card_te');
      }
      onPopup?.('52 protons! Torn number restored on Te card.');
    } else {
      room.flags.iCounted = true;
      if (!room.flags.iTaken && !room.flags.iStamped) {
        room.flags.iTaken = true;
        room.addItem('card_i');
      }
      onPopup?.('53 protons! Torn number restored on I card.');
    }
    refreshCardLabels();
    counters.silentNeutronBounces = 0;
    mode = 'room';
    dive = null;
    onSound?.('stamp');
    checkObjective();
  }

  function updateDive(dt, input, ctxInfo) {
    const d = dive;
    if (!d) return false;
    const red = !!ctxInfo?.reducedMotion;
    const estDur = red ? 0.4 : 1.2;
    if (d.establishT < estDur) d.establishT = Math.min(estDur, d.establishT + dt);

    for (const p of d.protonPads) {
      if (p.flashT > 0) p.flashT = Math.max(0, p.flashT - dt);
    }
    for (const n of d.neutronPads) {
      if (n.pulseT > 0) n.pulseT = Math.max(0, n.pulseT - dt);
    }
    if (d.isotopePad && d.isotopePad.pulseT > 0) {
      d.isotopePad.pulseT = Math.max(0, d.isotopePad.pulseT - dt);
    }

    if (d.finished) {
      d.ringT += dt;
      // If in Tellurium dive and learner climbed into the Isotope Alcove, let them explore
      if (d.el === 'Te' && !d.isotopeBonusDone && d.kabirY < 2.2) {
        // Keep physics active so they can bounce the +2n isotope pad
      } else {
        d.doneTimer -= dt;
        if (d.doneTimer <= 0) {
          finishDive();
          return true;
        }
      }
    }

    // Horizontal input (keyboard / touch pad / tap waypoint)
    let moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let wantJump = !!(input.jumpPressed || input.up);
    if (moveDir !== 0 || input.jumpPressed || input.down) {
      d.tapTarget = null;
    } else if (d.tapTarget) {
      const dx = d.tapTarget.x - d.kabirX;
      if (Math.abs(dx) > 0.25) moveDir = dx > 0 ? 1 : -1;
      if (d.tapTarget.y < d.kabirY - 0.35 && d.grounded && Math.abs(dx) < 1.6) {
        wantJump = true;
      }
      if (Math.abs(dx) <= 0.3 && Math.abs(d.tapTarget.y - d.kabirY) <= 0.8) {
        d.tapTarget = null;
      }
    }

    if (moveDir !== 0) {
      d.vx = moveDir * RUN_SPEED;
      d.facing = moveDir;
      d.walkPhase += dt * 9;
    } else {
      d.vx *= Math.pow(0.75, dt * 60);
      if (Math.abs(d.vx) < 0.05) d.vx = 0;
    }

    // Down (or jump+Down) on a ledge pad drops through it. Only the surface
    // Kabir stood on (and one stacked just under it, like the alcove ledge
    // under the +2n pad) is skipped, so the very next pad below still catches
    // him however long Down is held (P-139 R1: a timed window fell past p6).
    if (input.down && d.grounded && d.lastLandPadId !== 'floor') {
      d.dropFromY = d.kabirY + 1.0;
      d.dropThroughT = 1;
      d.vy = Math.max(d.vy, 2.0);
      d.grounded = false;
      d.coyoteT = 0;
      d.bufferT = 0;
    }

    if (wantJump) d.bufferT = BUFFER_S;
    else if (d.bufferT > 0) d.bufferT = Math.max(0, d.bufferT - dt);

    if (d.grounded) d.coyoteT = COYOTE_S;
    else if (d.coyoteT > 0) d.coyoteT = Math.max(0, d.coyoteT - dt);

    if (d.bufferT > 0 && d.coyoteT > 0 && !input.down) {
      d.vy = JUMP_VY;
      d.grounded = false;
      d.coyoteT = 0;
      d.bufferT = 0;
      d.lastLandPadId = null;
    }

    // Gravity & integration
    const prevFeetY = d.kabirY + 1.0;
    d.vy = Math.min(MAX_FALL, d.vy + GRAV * dt);
    d.kabirX = clamp(d.kabirX + d.vx * dt, DIVE_WALL_L + 0.32, DIVE_WALL_R - 0.32);
    d.kabirY += d.vy * dt;
    if (d.kabirY < 0.15) {
      d.kabirY = 0.15;
      if (d.vy < 0) d.vy = 0;
    }
    let feetY = d.kabirY + 1.0;
    d.grounded = false;
    if (d.dropFromY != null && feetY > d.dropFromY + 0.45) {
      d.dropFromY = null;
      d.dropThroughT = 0;
    }

    // Feet must really pass the top from above: a bounce whose feet stop just
    // under a ledge no longer snaps up onto it (P-139 R1/R7: the alcove ledge
    // used to catch every p5 bounce and act as a lid over p5 and p6).
    const footSpan = 0.28;
    const landsOn = (rect) =>
      d.vy >= 0 &&
      !(d.dropFromY != null && rect.y <= d.dropFromY + 0.4) &&
      d.kabirX + footSpan >= rect.x &&
      d.kabirX - footSpan <= rect.x + rect.w &&
      prevFeetY <= rect.y + 0.03 &&
      feetY >= rect.y;

    // 1. Proton bounce pads (+10 / +1, glowing c.s6, once-per-pad counted guard)
    let bouncedProton = false;
    {
      for (const pad of d.protonPads) {
        if (landsOn(pad)) {
          d.kabirY = pad.y - 1.0;
          feetY = pad.y;
          d.vy = BOUNCE_VY;
          d.grounded = false;
          d.coyoteT = 0;
          pad.flashT = 0.55;
          bouncedProton = true;
          d.lastLandPadId = pad.id;

          if (!pad.counted) {
            pad.counted = true;
            d.countedZ += pad.val;
            counters.silentNeutronBounces = 0;
            onSound?.('ding');
            onPopup?.('DING! +' + pad.val + ' p+ (Z = ' + d.countedZ + ')');
          } else {
            onSound?.('bubble');
          }
          break;
        }
      }
    }

    // 2. Isotope Side Alcove (Te dive only, non-penalizing bonus check)
    if (!bouncedProton && d.el === 'Te') {
      if (d.isotopePad && landsOn(d.isotopePad)) {
        d.kabirY = d.isotopePad.y - 1.0;
        feetY = d.isotopePad.y;
        d.vy = 0;
        d.grounded = true;
        d.lastLandPadId = 'iso';
        d.isotopePad.pulseT = 0.7;
        if (!d.isotopePad.triggered) {
          d.isotopePad.triggered = true;
          d.isotopeBonusDone = true;
          d.neutronsN = 76;
          d.massA = d.targetZ + d.neutronsN; // 52 + 76 = 128
          room.flags.isotopeSeen = true;
          saveAct3Companion(rules.STORAGE_KEY, { isotopeSeen: true });
          const iso = rules.evalIsotope(52, 74, 76);
          onIsotopeCard?.({
            title: iso.el + '-' + iso.mass1 + ' vs ' + iso.el + '-' + iso.mass2 + ' (Isotope)',
            text:
              'Te-' + iso.mass1 + ' vs Te-' + iso.mass2 +
              ': same 52 protons, 2 extra neutrons. Still tellurium -- an isotope changes mass, not the element.',
          });
        }
      } else if (landsOn(ISOTOPE_LEDGE)) {
        d.kabirY = ISOTOPE_LEDGE.y - 1.0;
        feetY = ISOTOPE_LEDGE.y;
        d.vy = 0;
        d.grounded = true;
        d.lastLandPadId = 'ledge';
      }
    }

    // 3. Silent neutron pads (c.waste, mass only, no ding, no Z change)
    if (!bouncedProton && !d.grounded) {
      for (const np of d.neutronPads) {
        if (landsOn(np)) {
          d.kabirY = np.y - 1.0;
          feetY = np.y;
          d.vy = 0;
          d.grounded = true;
          np.pulseT = 0.45;
          if (d.lastLandPadId !== np.id) {
            d.lastLandPadId = np.id;
            counters.silentNeutronBounces += 1;
          }
          break;
        }
      }
    }

    // 4. Solid core floor (y = 6.8, no death!)
    if (!bouncedProton && feetY >= DIVE_FLOOR_Y) {
      d.kabirY = DIVE_FLOOR_Y - 1.0;
      d.vy = 0;
      d.grounded = true;
      d.lastLandPadId = 'floor';
    }

    // Check completion: exact Z=52 (Te) or Z=53 (I)
    if (!d.finished && d.countedZ >= d.targetZ && d.protonPads.every((p) => p.counted)) {
      d.finished = true;
      d.doneTimer = 0.85;
      onSound?.('stamp');
      onPopup?.(d.el + ': Z = ' + d.targetZ + ' protons counted!');
      checkObjective();
    }

    return true;
  }

  // -- 3-Dial Prediction Sheet Actions ----------------------------------------

  function openDialSheet() {
    if (room.flags.dialsDone) return;
    dialSheet.open = true;
    dialSheet.feedback = '';
    dialSheet.fieldErrs = { mass: false, metal: false, oxide: false };
    dialSheet.draggingSlider = false;
    claimHide = true;
    hoverId = null;
  }

  function closeDialSheet() {
    if (!dialSheet.open) return;
    dialSheet.open = false;
    dialSheet.draggingSlider = false;
    if (dialSheet.hadMiss && !room.flags.dialsDone) {
      onCause?.({
        id: 'dials_off',
        title: 'Check the 1871 neighbours',
        text: 'Check the 1871 neighbours: Al (27, metal, Al2O3) above, In (115) below, Zn (65) left, As (75) past the next gap.',
        rewindFn: null,
        penalize: true,
      });
    }
  }

  function submitDials() {
    const res = rules.evalGalliumDials({
      mass: dialSheet.mass,
      metal: dialSheet.metal,
      oxide: dialSheet.oxide,
    });
    testsUsed += 1;
    if (!res.ok) {
      counters.dialMisses += 1;
      dialSheet.hadMiss = true;
      dialSheet.feedback = res.feedback;
      dialSheet.fieldErrs = {
        mass: !res.massOk,
        metal: !res.metalOk,
        oxide: !res.oxideOk,
      };
      recordMistake('dials_off');
      onSound?.('bubble');
      return res;
    }

    userDials = {
      mass: dialSheet.mass,
      metal: dialSheet.metal,
      oxide: dialSheet.oxide,
    };
    saveAct3Companion(rules.STORAGE_KEY, { userDials });
    room.flags.dialsDone = true;
    room.addItem('ga_card');
    dialSheet.open = false;
    dialSheet.feedback = '';
    dialSheet.fieldErrs = { mass: false, metal: false, oxide: false };
    kabirAnim.pose = 'cheer';
    kabirAnim.expr = 'delighted';
    kabirAnim.timer = 0.8;
    onSound?.('stamp');
    onPopup?.('Prediction locked! Now test Ajji\'s real sample.');
    checkObjective();
    return res;
  }

  // -- Room Placement & Event Handling ----------------------------------------

  function returnPlacedCardsToInventory() {
    if (boardSlots.col5 === 'Te' && !room.flags.teStamped) room.addItem('card_te');
    if (boardSlots.col5 === 'I' && !room.flags.iStamped) room.addItem('card_i');
    if (boardSlots.col6 === 'Te' && !room.flags.teStamped) room.addItem('card_te');
    if (boardSlots.col6 === 'I' && !room.flags.iStamped) room.addItem('card_i');
    boardSlots = { col5: null, col6: null };
    boardClash = false;
  }

  function placeCardInSlot(cardId, slotKey) {
    const f = room.flags;
    if (f.teStamped && f.iStamped) return;
    const sym = cardId === 'card_te' ? 'Te' : 'I';
    claimHide = true;

    // Proton-order slot check before counting both nuclei -> Ajji refusal (zero penalty)
    const isProtonSlot = (sym === 'Te' && slotKey === 'col5') || (sym === 'I' && slotKey === 'col6');
    if (isProtonSlot && (!f.teCounted || !f.iCounted)) {
      room.openDialogue('ajji_refuse_uncounted');
      onPopup?.('Count protons in both nuclei before stamping.');
      return;
    }

    // If another card is already sitting in this slot, return it to inventory
    if (boardSlots[slotKey] && boardSlots[slotKey] !== sym) {
      room.addItem(boardSlots[slotKey] === 'Te' ? 'card_te' : 'card_i');
    }
    // Remove sym from the other slot if it was there
    const otherKey = slotKey === 'col5' ? 'col6' : 'col5';
    if (boardSlots[otherKey] === sym) boardSlots[otherKey] = null;

    boardSlots[slotKey] = sym;
    room.removeItem(cardId);

    // Check if BOTH slots are filled
    if (boardSlots.col5 && boardSlots.col6) {
      const order = [boardSlots.col5, boardSlots.col6];
      const sortRes = rules.evalTeISort(order);

      if (!sortRes.familiesAlign) {
        // Mass-order clash: ['I', 'Te'] -> Cause card + save ghost snapshot for Finale!
        boardClash = true;
        f.massTried = true;
        testsUsed += 1;
        recordMistake('mass_sort');
        massSortedSnapshot = {
          order: [...order],
          col5: boardSlots.col5,
          col6: boardSlots.col6,
          massCol5: 126.9,
          massCol6: 127.6,
          clash: true,
        };
        saveAct3Companion(rules.STORAGE_KEY, { massSortedSnapshot });
        onSound?.('bubble');
        onCause?.({
          id: 'mass_sort',
          title: 'Families clash!',
          text: 'Mass put iodine under oxygen and tellurium under chlorine. Sort by protons, not by weight.',
          rewindFn: () => {
            returnPlacedCardsToInventory();
          },
          penalize: true,
        });
        checkObjective();
        return;
      }

      // Proton order ['Te', 'I'] with both nuclei counted -> Stamp Te & I!
      boardClash = false;
      f.teStamped = true;
      f.iStamped = true;
      testsUsed += 1;
      kabirAnim.pose = 'cheer';
      kabirAnim.expr = 'delighted';
      kabirAnim.timer = 1.0;
      onSound?.('stamp');
      onStamp?.({ sym: 'Te', stampKind: 'dings-52', testNote: 'Te (52 p+)' });
      onStamp?.({ sym: 'I', stampKind: 'dings-53', testNote: 'I (53 p+)' });
      onPopup?.('52 before 53: both families line up!');
      checkObjective();
      return;
    }

    // Single card placed
    if (!isProtonSlot) {
      boardClash = true;
      onPopup?.(
        sym === 'I'
          ? 'Iodine has violet vapour like chlorine -- clash under oxygen! Place Te too to test.'
          : 'Tellurium acts like selenium -- clash under chlorine! Place I too to test.'
      );
    } else {
      boardClash = false;
      onPopup?.(
        sym === 'Te'
          ? 'Te (52) fits the oxygen family! Now place I (53) in the Group VII (chlorine family) slot.'
          : 'I (53) fits the chlorine family! Now place Te (52) in the Group VI (oxygen family) slot.'
      );
    }
    checkObjective();
  }

  function startGalliumTest() {
    if (room.flags.gaStamped || gaBench.active) return;
    claimHide = true;
    gaBench = { active: true, t: 0, done: false };
    kabirAnim.pose = 'watch';
    kabirAnim.expr = 'gasp';
    kabirAnim.timer = 2.0;
    onSound?.('melt');
  }

  function finishGalliumTest() {
    if (room.flags.gaStamped) return;
    gaBench.active = false;
    gaBench.done = true;
    room.flags.gaStamped = true;
    room.removeItem('ga_card');
    testsUsed += 1;
    kabirAnim.pose = 'cheer';
    kabirAnim.expr = 'delighted';
    kabirAnim.timer = 1.0;
    onSound?.('stamp');
    onStamp?.({ sym: 'Ga', stampKind: 'table-melt', testNote: 'Ga (29.76 C melt!)' });
    onPopup?.('Predicted by the table, 1871: mass about 68, density 5.9. Measured, 1875: 69.72, 5.91.');
    checkObjective();
    checkActComplete();
  }

  function handleRoomEvent(ev, result) {
    if (!ev) return;
    if (ev === 'pickup_te' || ev === 'pickup_i') {
      claimHide = true;
      refreshCardLabels();
      onSound?.('bubble');
    } else if (ev === 'place_col5_te') {
      placeCardInSlot('card_te', 'col5');
    } else if (ev === 'place_col5_i') {
      placeCardInSlot('card_i', 'col5');
    } else if (ev === 'place_col6_te') {
      placeCardInSlot('card_te', 'col6');
    } else if (ev === 'place_col6_i') {
      placeCardInSlot('card_i', 'col6');
    } else if (ev === 'lift_col5') {
      if (boardSlots.col5 && !room.flags.teStamped) {
        room.addItem(boardSlots.col5 === 'Te' ? 'card_te' : 'card_i');
        boardSlots.col5 = null;
        boardClash = false;
      }
    } else if (ev === 'lift_col6') {
      if (boardSlots.col6 && !room.flags.iStamped) {
        room.addItem(boardSlots.col6 === 'Te' ? 'card_te' : 'card_i');
        boardSlots.col6 = null;
        boardClash = false;
      }
    } else if (ev === 'dive_te') {
      enterDive('Te');
    } else if (ev === 'dive_i') {
      enterDive('I');
    } else if (ev === 'open_dials') {
      openDialSheet();
    } else if (ev === 'open_ajji_box') {
      if (!room.flags.dialsDone) {
        room.openDialogue('ajji_box_locked');
      } else if (!room.flags.gaStamped) {
        startGalliumTest();
      }
    } else if (result?.scienceLine) {
      onPopup?.(result.scienceLine);
    }
  }

  // -- Room Construction (Section 4.1) ----------------------------------------

  function buildRoom(preset) {
    const hotspots = [
      {
        id: 'slot_col5',
        x: 5.5, y: 2.5, w: 0.7, h: 0.6, walkX: 5.85, z: 2,
        label: 'Group VI: oxygen family (O, S, Se)',
      },
      {
        id: 'slot_col6',
        x: 6.3, y: 2.5, w: 0.7, h: 0.6, walkX: 6.65, z: 2,
        label: 'Group VII: chlorine family (F, Cl, Br)',
      },
      {
        id: 'slot_gap',
        x: 4.7, y: 2.1, w: 0.7, h: 0.6, walkX: 5.75, z: 3, pad: 0.12,
        visibleWhen: (f) => !!(f.teStamped && f.iStamped),
        label: 'Empty "?" gap under aluminium -- tap to predict',
      },
      {
        id: 'mouse_nest',
        x: 1.5, y: 3.8, w: 1.3, h: 0.9, walkX: 2.15,
        label: 'Scraps: Te (127.6, like Se) and I (126.9, like Cl)',
      },
      {
        id: 'card_te',
        x: 2.9, y: 3.7, w: 0.8, h: 0.88, walkX: 3.3,
        visibleWhen: (f) => !f.teTaken,
        pickup: {
          flag: 'teTaken',
          item: 'card_te',
          scienceLine: 'Tellurium card: mass 127.6, atomic number chewed off.',
          triggerEvent: 'pickup_te',
        },
        label: 'Tellurium: mass 127.6, proton count torn off',
      },
      {
        id: 'card_i',
        x: 3.8, y: 3.7, w: 0.8, h: 0.88, walkX: 4.2,
        visibleWhen: (f) => !f.iTaken,
        pickup: {
          flag: 'iTaken',
          item: 'card_i',
          scienceLine: 'Iodine card: mass 126.9, atomic number chewed off.',
          triggerEvent: 'pickup_i',
        },
        label: 'Iodine: mass 126.9, proton count torn off',
      },
      {
        id: 'lens_te',
        x: 6.7, y: 3.22, w: 0.9, h: 0.98, walkX: 7.15,
        label: 'Dive into Tellurium\'s nucleus (count protons)',
      },
      {
        id: 'lens_i',
        x: 7.8, y: 3.22, w: 0.9, h: 0.98, walkX: 8.25,
        label: 'Dive into Iodine\'s nucleus (count protons)',
      },
      {
        id: 'blank_card',
        x: 4.45, y: 3.45, w: 1.0, h: 0.9, walkX: 5.75, z: 3, pad: 0.14,
        visibleWhen: (f) => !!(f.teStamped && f.iStamped && !f.dialsDone),
        label: 'Predict the missing element under aluminium',
      },
      {
        id: 'ajji_box',
        x: 9.5, y: 3.3, w: 1.2, h: 0.9, walkX: 9.8,
        label: 'Ajji\'s sample: check its shine, density and melting point',
      },
    ];

    // Hit rect = drawn ring: the ring is the hotspot rect grown 3 px, so pad every
    // hotspot by at least that much in world units (worst case S ~ 38 px/unit).
    for (const h of hotspots) h.pad = Math.max(h.pad ?? 0, 0.08);

    const useRules = [
      // Place Te / I on slot_col5 and slot_col6
      { item: 'card_te', target: 'slot_col5', clearSelected: true, triggerEvent: 'place_col5_te' },
      { item: 'card_i', target: 'slot_col5', clearSelected: true, triggerEvent: 'place_col5_i' },
      { item: 'card_te', target: 'slot_col6', clearSelected: true, triggerEvent: 'place_col6_te' },
      { item: 'card_i', target: 'slot_col6', clearSelected: true, triggerEvent: 'place_col6_i' },
      // Tap slot with nothing selected: lift placed card or give guidance
      {
        item: 'none',
        target: 'slot_col5',
        run: ({ flags }) => {
          if (flags.teStamped) return { scienceLine: 'Te (52) stamped in the oxygen family (Group VI).' };
          if (boardSlots.col5) return { triggerEvent: 'lift_col5', scienceLine: 'Lifted the card off the Group VI slot.' };
          return { scienceLine: 'Pick Te or I in your pocket, then tap this Group VI (oxygen family) slot.' };
        },
      },
      {
        item: 'none',
        target: 'slot_col6',
        run: ({ flags }) => {
          if (flags.iStamped) return { scienceLine: 'I (53) stamped in the chlorine family (Group VII).' };
          if (boardSlots.col6) return { triggerEvent: 'lift_col6', scienceLine: 'Lifted the card off the Group VII slot.' };
          return { scienceLine: 'Pick Te or I in your pocket, then tap this Group VII (chlorine family) slot.' };
        },
      },
      // Lens cradles -> Proton Dives
      { item: 'none', target: 'lens_te', triggerEvent: 'dive_te', scienceLine: 'Diving into Tellurium\'s nucleus...' },
      { item: 'card_te', target: 'lens_te', clearSelected: false, triggerEvent: 'dive_te', scienceLine: 'Diving into Tellurium\'s nucleus...' },
      { item: 'none', target: 'lens_i', triggerEvent: 'dive_i', scienceLine: 'Diving into Iodine\'s nucleus...' },
      { item: 'card_i', target: 'lens_i', clearSelected: false, triggerEvent: 'dive_i', scienceLine: 'Diving into Iodine\'s nucleus...' },
      // Empty "?" card & slot_gap -> 3-dial prediction sheet (works with or without item selected)
      {
        item: 'none',
        targets: ['blank_card', 'slot_gap'],
        when: (f) => !!(f.teStamped && f.iStamped && !f.dialsDone),
        triggerEvent: 'open_dials',
        scienceLine: 'Predict eka-aluminium using its 1871 neighbours.',
      },
      {
        item: '*',
        targets: ['blank_card', 'slot_gap'],
        when: (f) => !!(f.teStamped && f.iStamped && !f.dialsDone),
        clearSelected: true,
        triggerEvent: 'open_dials',
        scienceLine: 'Predict eka-aluminium using its 1871 neighbours.',
      },
      {
        item: 'none',
        target: 'slot_gap',
        when: (f) => !!f.dialsDone,
        scienceLine: 'Prediction locked! Open Ajji\'s lab box to test the real sample.',
      },
      // Ajji's brass lab box (works with no item OR ga_card selected)
      { item: 'none', target: 'ajji_box', triggerEvent: 'open_ajji_box' },
      { item: 'ga_card', target: 'ajji_box', clearSelected: true, triggerEvent: 'open_ajji_box' },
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
      arriveDist: 1.25,
      presetState: {
        kabirX: preset.kabirX ?? 2.2,
        kabirY: FLOOR_Y,
        facing: 1,
        inventory: [...(preset.inventory || [])],
        flags: { ...(preset.flags || {}) },
      },
    });
  }

  function reset(preset) {
    const p = preset || rules.PRESETS[3];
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
    boardSlots = { col5: null, col6: null };
    boardClash = false;
    massSortedSnapshot = null;
    userDials = null;
    dialSheet = {
      open: false,
      mass: 60,
      metal: false,
      oxide: 'XO',
      focusRow: 0,
      feedback: '',
      fieldErrs: { mass: false, metal: false, oxide: false },
      hadMiss: false,
      draggingSlider: false,
      boxes: {},
    };
    gaBench = { active: false, t: 0, done: false };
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
    autoState = { route: null, stepIdx: 0, subT: 0, badDialsDone: false, diveRetryT: 0 };
    wParts.clear();
    refreshCardLabels();
    checkObjective();
  }

  // -- Update Loop ------------------------------------------------------------

  function update(dt, input = {}, ctxInfo = {}) {
    const anyInput = !!(
      input.left || input.right || input.up || input.down ||
      input.jump || input.jumpPressed || input.actPressed || input.pointerDown
    );
    if (anyInput) idleSec = 0;
    else idleSec += dt;

    wParts.update(dt);
    pops.update(dt);
    if (kabirAnim.timer > 0) kabirAnim.timer = Math.max(0, kabirAnim.timer - dt);
    claimAge += dt;

    const f = room.flags;
    if (f.dialsDone && !f.gaStamped && !gaBench.active) timers.needBoxSec += dt;
    else timers.needBoxSec = 0;

    let busy = wParts.count > 0 || pops.count > 0 || kabirAnim.timer > 0;

    if (mode === 'dive') {
      busy = updateDive(dt, input, ctxInfo) || busy;
    } else if (dialSheet.open) {
      busy = true;
    } else if (gaBench.active) {
      gaBench.t += dt;
      busy = true;
      const dur = ctxInfo?.reducedMotion ? 0.6 : 1.75;
      if (gaBench.t >= dur) {
        finishGalliumTest();
      }
    } else if (completed) {
      completeTimer -= dt;
      busy = true;
      if (completeTimer <= 0) {
        completed = false;
        onComplete?.({
          actId: 3,
          testsUsed,
          mistakes: [...mistakes],
          summary: buildSummary(),
        });
      }
    } else {
      const keyDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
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
    }

    const obj = checkObjective();

    // Cause gauge data (Section 4 + MissingCardsKit.drawCauseGauge)
    let causeGaugeData;
    if (mode === 'dive' && dive) {
      causeGaugeData = {
        phase: 'sort',
        z: dive.countedZ + '/' + dive.targetZ,
        mass: (dive.el === 'I' ? '126.9' : '127.6') + ' avg (' + dive.el + '-' + dive.massA + ')',
        clash: false,
        aligned: dive.countedZ === dive.targetZ,
      };
    } else if (f.teStamped && f.iStamped) {
      causeGaugeData = { phase: 'dials' };
    } else {
      const zLabel =
        f.teCounted && f.iCounted ? '52, 53' :
        f.teCounted ? '52, ?' :
        f.iCounted ? '?, 53' : '?';
      causeGaugeData = {
        phase: 'sort',
        z: zLabel,
        mass: '127.6 / 126.9',
        clash: boardClash,
        aligned: !!(f.teStamped && f.iStamped),
      };
    }

    // Off-screen targets in Proton Dive
    const offscreenTargets = [];
    if (mode === 'dive' && dive) {
      const nextPad = dive.protonPads.find((p) => !p.counted);
      if (nextPad) {
        offscreenTargets.push({
          x: nextPad.x + nextPad.w / 2,
          y: nextPad.y,
          label: '+' + nextPad.val + ' p+',
        });
      }
    }

    const divePose = mode === 'dive' && dive
      ? (dive.grounded ? (Math.abs(dive.vx) > 0.2 ? 'run' : 'stand') : (dive.vy < 0 ? 'jump' : 'fall'))
      : null;
    const roomPose = kabirAnim.timer > 0
      ? kabirAnim.pose
      : Math.abs(room.targetX - room.kabirX) > 0.05
        ? (room.selectedItem ? 'carry' : 'run')
        : (room.selectedItem ? 'carry' : 'stand');

    const kabirPoseInfo = mode === 'dive' && dive
      ? { x: dive.kabirX, y: dive.kabirY, pose: divePose, expr: 'determined', facing: dive.facing, prop: null }
      : { x: room.kabirX, y: room.kabirY, pose: roomPose, expr: kabirAnim.timer > 0 ? kabirAnim.expr : 'neutral', facing: room.facing, prop: room.selectedItem };

    const cameraTarget = mode === 'dive' && dive
      ? {
          worldW: DIVE_W,
          // Frame stops just under the floor line, so the high alcove clears the
          // HUD bar when the camera rests on the floor (P-139 R3).
          worldH: DIVE_FLOOR_Y + 0.2,
          focusX: dive.kabirX,
          focusY: dive.kabirY + 0.35,
          facing: dive.facing,
          mode: 'dive',
          establishT: dive.establishT,
          // Frame the whole nucleus on wide screens: pads sit at both walls (P-139 21b).
          fitW: DIVE_W,
          fitCX: DIVE_W / 2,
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
      act: 3,
      mode,
      modalOpen: !!(room.activeDialogue || dialSheet.open || gaBench.active),
      idleSec,
      flags: { ...room.flags },
      counters: { ...counters },
      timers: { ...timers },
    };

    return {
      busy,
      mode,
      causeGaugeData,
      objectiveText: obj,
      kabirPoseInfo,
      cameraTarget,
      offscreenTargets,
      hintState,
    };
  }

  // -- 3-Layer Cached Parallax Backdrops (Dark & Light) -----------------------

  function getRoomParallax(c, W, H) {
    const bp = kit.backdropPalette(c);
    const themeKey = bp.lt ? 'light' : 'dark';
    return kit.makeParallaxCache('mc-a3-room', W, H, themeKey, ({ far, mid, near, tileW }) => {
      // Far: deep dusk sky through loft gable vent + rain slant
      const g = far.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, bp.sky0);
      g.addColorStop(1, bp.sky1);
      far.fillStyle = g;
      far.fillRect(0, 0, tileW, H);
      far.strokeStyle = alpha(c.glass, bp.lt ? 0.22 : 0.14);
      far.lineWidth = 1.2;
      for (let i = 0; i < 42; i++) {
        const rx = (i * 59) % tileW;
        const ry = (i * 41) % H;
        far.beginPath();
        far.moveTo(rx, ry);
        far.lineTo(rx - 9, ry + 26);
        far.stroke();
      }

      // Mid: timber rafters, stacked tin trunks, old rope coil
      mid.fillStyle = alpha(bp.mid, 0.58);
      mid.fillRect(0, 0, tileW, H * 0.14);
      for (let x = 0; x < tileW; x += 120) {
        mid.beginPath();
        mid.moveTo(x, H * 0.14);
        mid.lineTo(x + 28, 0);
        mid.lineTo(x + 42, 0);
        mid.lineTo(x + 14, H * 0.14);
        mid.closePath();
        mid.fill();
      }
      for (let i = 0; i < 4; i++) {
        const tx = 70 + i * (tileW / 4);
        rr(mid, tx, H * 0.62, 74, 42, 5);
        mid.fillStyle = alpha(bp.mid, 0.36);
        mid.fill();
        rr(mid, tx + 8, H * 0.50, 56, 32, 4);
        mid.fillStyle = alpha(bp.far, 0.32);
        mid.fill();
      }
      // Hanging rope coil silhouette
      mid.strokeStyle = alpha(bp.mid, 0.45);
      mid.lineWidth = 4;
      for (let r = 10; r <= 20; r += 5) {
        mid.beginPath();
        mid.arc(tileW * 0.64, H * 0.34, r, 0, TAU);
        mid.stroke();
      }

      // Near: warm brass lamp dust motes & corner beam silhouette
      near.fillStyle = alpha(c.warning, bp.lt ? 0.10 : 0.08);
      for (let i = 0; i < 18; i++) {
        const mx = (i * 71) % tileW;
        const my = (i * 47) % H;
        near.beginPath();
        near.arc(mx, my, 2 + (i % 3), 0, TAU);
        near.fill();
      }
      near.fillStyle = alpha(bp.near, 0.12);
      near.fillRect(0, 0, 14, H);
    });
  }

  function getDiveParallax(c, W, H) {
    const bp = kit.backdropPalette(c);
    const themeKey = bp.lt ? 'light' : 'dark';
    return kit.makeParallaxCache('mc-a3-dive', W, H, themeKey, ({ far, mid, near, tileW }) => {
      // Far: warm deep core glow + radial field arcs
      const g = far.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, bp.core0);
      g.addColorStop(1, bp.core1);
      far.fillStyle = g;
      far.fillRect(0, 0, tileW, H);
      far.strokeStyle = alpha(c.s6, bp.lt ? 0.18 : 0.12);
      far.lineWidth = 2;
      for (let r = 80; r < tileW * 0.65; r += 85) {
        far.beginPath();
        far.arc(tileW * 0.5, H * 0.62, r, Math.PI, TAU);
        far.stroke();
      }

      // Mid: distant nucleon cluster silhouettes & faint concentric rings
      mid.fillStyle = alpha(bp.mid, bp.lt ? 0.22 : 0.28);
      for (let i = 0; i < 7; i++) {
        const cx = 80 + i * (tileW / 7);
        const cy = H * (0.28 + (i % 3) * 0.18);
        for (let k = 0; k < 4; k++) {
          mid.beginPath();
          mid.arc(cx + Math.cos(k * 1.6) * 14, cy + Math.sin(k * 1.6) * 11, 12, 0, TAU);
          mid.fill();
        }
      }

      // Near: sparse floating charge-ring glints
      near.strokeStyle = alpha(c.warning, bp.lt ? 0.22 : 0.16);
      near.lineWidth = 1.6;
      for (let i = 0; i < 18; i++) {
        const rx = (i * 79) % tileW;
        const ry = (i * 53) % H;
        near.beginPath();
        near.arc(rx, ry, 5 + (i % 4), 0, TAU);
        near.stroke();
      }
    });
  }

  // -- Drawing: Loft Room -----------------------------------------------------

  function drawLoftWallBoard(ctx, c, X, Y, S, t) {
    const f = room.flags;
    const bx = X(4.48);
    const by = Y(1.06);
    const bw = 2.74 * S;
    const bh = 2.18 * S;

    ctx.save();
    // Wooden wall table frame backing
    rr(ctx, bx, by + 3, bw, bh, 10);
    ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.72);
    ctx.fill();
    rr(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = alpha(c.bgSurface, 0.94);
    ctx.fill();
    ctx.strokeStyle = c.wood;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Header bar
    const stamped = getStamped ? getStamped() : new Set();
    let count = 0;
    for (const m of rules.MISSING_NINE) if (stamped.has(m.sym)) count += 1;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(Math.max(9.5, Math.round(0.145 * S))), true);
    const cntW = ctx.measureText('9/9').width + 12;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(fitLabel(ctx, c, 800, Math.max(9.5, Math.round(0.145 * S)), ['PERIODIC TABLE BOARD', 'TABLE BOARD', 'TABLE'], bw - 16 - cntW), bx + 8, by + 0.13 * S);
    ctx.textAlign = 'right';
    ctx.fillStyle = c.good;
    ctx.fillText(count + '/9', bx + bw - 8, by + 0.13 * S);

    // 3 family columns aligned exactly over slot_gap (4.7), slot_col5 (5.5), slot_col6 (6.3)
    const cols = [
      { x: 4.7, head: 'Al fam', above: [{ sym: 'B', y: 1.46 }, { sym: 'Al', y: 1.76 }], col: c.s3 },
      { x: 5.5, head: 'O fam', above: [{ sym: 'O', y: 1.46 }, { sym: 'S', y: 1.78 }, { sym: 'Se', y: 2.12 }], col: c.s6 },
      { x: 6.3, head: 'Cl fam', above: [{ sym: 'F', y: 1.46 }, { sym: 'Cl', y: 1.78 }, { sym: 'Br', y: 2.12 }], col: c.s7 },
    ];
    for (const col of cols) {
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.fillText(fitLabel(ctx, c, 800, Math.max(8.5, Math.round(0.13 * S)), [col.head, col.head.split(' ')[0]], 0.76 * S), X(col.x + 0.35), Y(1.36));
      for (const item of col.above) {
        rr(ctx, X(col.x + 0.04), Y(item.y), 0.62 * S, 0.28 * S, 4);
        ctx.fillStyle = alpha(col.col, 0.38);
        ctx.fill();
        ctx.strokeStyle = alpha(col.col, 0.78);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, minFont(Math.max(9, Math.round(0.15 * S))), true);
        ctx.fillText(item.sym, X(col.x + 0.35), Y(item.y + 0.145));
      }
    }

    const pulse = 0.5 + 0.5 * Math.sin(t * 4);

    // slot_gap (4.7, 2.1, 0.7, 0.6) -> Ga / "?" under Al
    const gx = X(4.7), gy = Y(2.1), gw = 0.7 * S, gh = 0.6 * S;
    if (f.gaStamped) {
      kit.drawMiniCard(ctx, c, gx + 2, gy + 2, gw - 4, gh - 4, { sym: 'Ga', col: c.s3 }, { tested: true });
    } else if (f.teStamped && f.iStamped) {
      if (!f.dialsDone) {
        rr(ctx, gx - 2, gy - 2, gw + 4, gh + 4, 8);
        ctx.fillStyle = alpha(c.accent, 0.14 + 0.18 * pulse);
        ctx.fill();
      }
      rr(ctx, gx + 2, gy + 2, gw - 4, gh - 4, 6);
      ctx.fillStyle = alpha(c.accent, 0.18 + 0.2 * pulse);
      ctx.fill();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = f.dialsDone ? c.warning : c.accent;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = f.dialsDone ? c.warning : c.accent;
      ctx.font = font(c, 900, minFont(Math.max(12, Math.round(0.26 * S))), true);
      ctx.textAlign = 'center';
      ctx.fillText(f.dialsDone ? '68?' : '?', gx + gw / 2, gy + gh / 2);
    } else {
      rr(ctx, gx + 2, gy + 2, gw - 4, gh - 4, 6);
      ctx.fillStyle = alpha(c.stroke, 0.22);
      ctx.fill();
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, minFont(Math.max(10, Math.round(0.18 * S))), true);
      ctx.textAlign = 'center';
      ctx.fillText('?', gx + gw / 2, gy + gh / 2);
    }

    // slot_col5 (5.5, 2.5, 0.7, 0.6) and slot_col6 (6.3, 2.5, 0.7, 0.6)
    const slotDefs = [
      { key: 'col5', x: 5.5, y: 2.5, expected: 'Te', col: c.s6, stamped: f.teStamped },
      { key: 'col6', x: 6.3, y: 2.5, expected: 'I', col: c.s7, stamped: f.iStamped },
    ];
    for (const sd of slotDefs) {
      const sx = X(sd.x), sy = Y(sd.y), sw = 0.7 * S, sh = 0.6 * S;
      const placed = sd.stamped ? sd.expected : boardSlots[sd.key];
      if (placed) {
        const wrong = placed !== sd.expected;
        const cardCol = placed === 'Te' ? c.s6 : c.s7;
        kit.drawMiniCard(ctx, c, sx + 2, sy + 2, sw - 4, sh - 4, { sym: placed, col: cardCol }, {
          tested: sd.stamped,
          clash: wrong,
        });
      } else {
        rr(ctx, sx + 2, sy + 2, sw - 4, sh - 4, 6);
        ctx.fillStyle = alpha(sd.col, 0.1 + 0.12 * pulse);
        ctx.fill();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = sd.col;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.fillText(fitLabel(ctx, c, 800, Math.max(9, Math.round(0.14 * S)), sd.key === 'col5' ? ['Grp VI', 'VI'] : ['Grp VII', 'VII'], sw - 4), sx + sw / 2, sy + sh / 2);
      }
    }
    ctx.restore();
  }

  function drawRoom(ctx, c, layout, cam, t) {
    const bp = kit.backdropPalette(c);
    const cache = getRoomParallax(c, layout.W, layout.H);
    kit.drawParallax(ctx, cache, cam.camX, { W: layout.W, pxPerUnit: cam.S });

    const X = cam.X;
    const Y = cam.Y;
    const S = cam.S;
    const f = room.flags;

    ctx.save();
    // Loft interior back wall
    ctx.fillStyle = alpha(bp.wall, 0.78);
    ctx.fillRect(X(0), Y(0), ROOM_W * S, FLOOR_Y * S);

    // Rain gable window behind rafters (left-centre)
    const wx0 = X(0.95), wy0 = Y(1.75), ww = 2.05 * S, wh = 1.35 * S;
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

    // Warm brass lamp cone (above loft workbench right-centre)
    const lg = ctx.createRadialGradient(X(8.4), Y(1.2), 6, X(8.4), Y(3.1), 2.9 * S);
    lg.addColorStop(0, alpha(c.warning, bp.lt ? 0.22 : 0.16));
    lg.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(X(8.4), Y(2.7), 2.9 * S, 0, TAU);
    ctx.fill();

    // Loft plank floor
    ctx.fillStyle = bp.floor;
    ctx.fillRect(X(0), Y(FLOOR_Y), ROOM_W * S, (ROOM_H - FLOOR_Y + 2) * S);
    ctx.strokeStyle = darken(bp.floor, 0.25);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(FLOOR_Y));
    ctx.lineTo(X(ROOM_W), Y(FLOOR_Y));
    ctx.stroke();

    // Loft workbench (x 6.4..10.9, y 3.92..4.65)
    rr(ctx, X(6.4), Y(3.92), 4.5 * S, 0.73 * S, 6);
    ctx.fillStyle = mix(c.bgSurface, c.wood, 0.45);
    ctx.fill();
    ctx.strokeStyle = darken(c.wood, 0.25);
    ctx.lineWidth = 2;
    ctx.stroke();
    rr(ctx, X(6.35), Y(3.86), 4.6 * S, 0.14 * S, 4);
    ctx.fillStyle = c.wood;
    ctx.fill();

    // Wall periodic table sort board (slots col5, col6, gap)
    drawLoftWallBoard(ctx, c, X, Y, S, t);

    // Mouse's nest (1.5, 3.8, 1.3, 0.9)
    ellipse(ctx, X(2.15), Y(4.46), 0.62 * S, 0.26 * S);
    ctx.fillStyle = mix(c.wood, c.broth, 0.45);
    ctx.fill();
    ctx.strokeStyle = c.wood;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Shredded paper scraps inside nest
    for (let i = 0; i < 5; i++) {
      rr(ctx, X(1.72 + i * 0.18), Y(4.26 + (i % 2) * 0.08), 0.16 * S, 0.12 * S, 2);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
    }
    // Cute tiny mouse silhouette sitting in nest
    ellipse(ctx, X(2.05), Y(4.18), 0.16 * S, 0.11 * S);
    ctx.fillStyle = c.waste;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(X(1.94), Y(4.08), 0.07 * S, 0, TAU);
    ctx.fillStyle = c.s4;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(X(2.14), Y(4.14), 0.025 * S, 0, TAU);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();

    // Chewed Tellurium & Iodine cards on floor planks
    if (!f.teTaken) {
      kit.drawMiniCard(ctx, c, X(2.98), Y(3.84), 0.64 * S, 0.56 * S, { sym: 'Te', col: c.s6 }, {});
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, minFont(9.5), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('127.6', X(3.30), Y(4.40) + minFont(9.5) / 2 + 3);
    }
    if (!f.iTaken) {
      kit.drawMiniCard(ctx, c, X(3.88), Y(3.84), 0.64 * S, 0.56 * S, { sym: 'I', col: c.s7 }, {});
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, minFont(9.5), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('126.9', X(4.20), Y(4.40) + minFont(9.5) / 2 + 3);
    }

    // (Blank "?" card drawn in foreground after Kabir so Kabir never covers it.)

    // Lens cradles: lens_te (6.7, 3.4, 0.9, 0.8) & lens_i (7.8, 3.4, 0.9, 0.8)
    for (const cradle of [
      { x: 6.7, sym: 'Te', z: 52, col: c.s6, done: f.teCounted },
      { x: 7.8, sym: 'I', z: 53, col: c.s7, done: f.iCounted },
    ]) {
      const cx = X(cradle.x + 0.45);
      const cy = Y(3.74);
      // Cradle base
      rr(ctx, X(cradle.x + 0.14), Y(3.78), 0.62 * S, 0.14 * S, 4);
      ctx.fillStyle = c.stroke;
      ctx.fill();
      // Sample bead / vial
      ctx.beginPath();
      ctx.arc(cx, cy - 0.08 * S, 0.16 * S, 0, TAU);
      ctx.fillStyle = cradle.col;
      ctx.fill();
      // Lens ring above sample
      ctx.beginPath();
      ctx.arc(cx, cy - 0.16 * S, 0.26 * S, 0, TAU);
      ctx.strokeStyle = cradle.done ? c.good : c.accent;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const cradleTxt = cradle.done ? [cradle.sym + ' Z=' + cradle.z, 'Z=' + cradle.z] : ['LENS ' + cradle.sym, cradle.sym];
      ctx.fillText(fitLabel(ctx, c, 800, 10, cradleTxt, 1.0 * S), cx, Y(3.38));
    }

    // Ajji's brass-clasp lab box (9.5, 3.3, 1.2, 0.9)
    const boxOpen = f.gaStamped || gaBench.active;
    rr(ctx, X(9.58), Y(3.48), 1.04 * S, 0.44 * S, 6);
    ctx.fillStyle = mix(c.wood, c.warning, f.dialsDone ? 0.35 : 0.15);
    ctx.fill();
    ctx.strokeStyle = f.dialsDone ? c.warning : c.stroke;
    ctx.lineWidth = f.dialsDone ? 2.4 : 1.8;
    ctx.stroke();
    // Lid
    if (boxOpen) {
      rr(ctx, X(9.58), Y(3.26), 1.04 * S, 0.22 * S, 5);
      ctx.fillStyle = mix(c.wood, c.bgSurface, 0.3);
      ctx.fill();
      ctx.strokeStyle = c.warning;
      ctx.stroke();
      // Shimmering molten gallium droplet inside / above box
      ellipse(ctx, X(10.1), Y(3.46), 0.24 * S, 0.09 * S);
      ctx.fillStyle = lighten(mix(c.glass, c.stroke, 0.3), 0.35);
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      // Brass clasp padlock
      rr(ctx, X(10.02), Y(3.60), 0.16 * S, 0.16 * S, 3);
      ctx.fillStyle = f.dialsDone ? c.good : c.warning;
      ctx.fill();
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(9.5), true);
    ctx.textAlign = 'center';
    // No 'LOCKED' label before the box matters: one sign fewer (P-139 R5).
    if (f.gaStamped || f.dialsDone) ctx.fillText(f.gaStamped ? 'Ga 29.76 C' : 'OPEN BOX', X(10.1), Y(3.20));

    // 4 Staggered Wall Signs (Act 3 only)
    const signRects = [];
    for (const s of SIGNS_ROOM) {
      const sr = kit.drawSignPost(ctx, c, X(s.x), Y(s.y), s.text, {
        avoid: signRects,
        size: layout.shape === 'short' ? 10 : 11,
        maxW: layout.shape === 'short' ? (s.maxW >= 190 ? s.maxW : Math.min(134, s.maxW)) : s.maxW,
      });
      if (sr) signRects.push(sr);
    }

    // Ajji standing beside loft workbench
    const aImg = ajjiImg(f.dialsDone ? 'explain' : 'watch');
    if (aImg) {
      const ah = 1.32 * S;
      const aw = ah * (aImg.naturalWidth / Math.max(1, aImg.naturalHeight));
      ctx.drawImage(aImg, X(10.75) - aw * 0.5, Y(FLOOR_Y) - ah + 4, aw, ah);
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
    kit.setBubbleAvoid([{ x: kx - 0.45 * S, y: ky - 1.15 * S, w: 0.9 * S, h: 1.2 * S }]);

    if (room.selectedItem) {
      const hand = kabirHand(pose, 1.0 * S, { face: room.facing });
      drawItemIcon(ctx, c, room.selectedItem, kx + hand.x, ky + hand.y, 24);
    }

    // Blank "?" prediction card under the Al column (drawn after Kabir, clear of slot_col5/col6)
    if (f.teStamped && f.iStamped && !f.dialsDone) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);
      const bx0 = X(4.48);
      const by0 = Y(3.48);
      const bw0 = 0.94 * S;
      const bh0 = 0.84 * S;
      // Glowing outer aura
      rr(ctx, bx0 - 5, by0 - 5, bw0 + 10, bh0 + 10, 12);
      ctx.fillStyle = alpha(c.accent, 0.16 + 0.18 * pulse);
      ctx.fill();
      // Card body
      rr(ctx, bx0, by0 + 3, bw0, bh0, 9);
      ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.65);
      ctx.fill();
      rr(ctx, bx0, by0, bw0, bh0, 9);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      // Big "?" glyph
      ctx.fillStyle = c.accent;
      ctx.font = font(c, 900, minFont(Math.max(18, Math.round(0.36 * S))), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', bx0 + bw0 / 2, by0 + bh0 * 0.42);
      // Clear action pill label on the card
      const tagH = Math.max(minFont(9.5) + 5, Math.round(0.22 * S));
      rr(ctx, bx0 + 5, by0 + bh0 - tagH - 4, bw0 - 10, tagH, 5);
      ctx.fillStyle = c.accent;
      ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.fillText(fitLabel(ctx, c, 900, Math.max(9.5, Math.round(0.14 * S)), ['PREDICT', 'GUESS', '?'], bw0 - 14), bx0 + bw0 / 2, by0 + bh0 - tagH / 2 - 3.5);
    }

    // Kabir's opening bubble (translucent glass 0.78, computed height for full 2 lines, clear of signs & board)
    let claimRect = null;
    if (!claimHide && !f.massTried && !f.teCounted && !f.iCounted && !room.activeDialogue && !dialSheet.open) {
      const bText = 'Iodine is lighter (126.9) -- sort by weight!';
      const bSize = layout.shape === 'short' ? 11.5 : 12.5;
      const bw = Math.min(242, layout.W - 24);
      ctx.font = font(c, 700, minFont(bSize), true);
      const bLines = kit.wrapText(ctx, bText, bw - 24);
      const bh = Math.max(layout.shape === 'short' ? 60 : 66, 22 + bLines.length * (bSize + 4) + 10);
      const bx = clamp(kx - 24, 12, Math.max(12, Math.min(X(4.35) - bw, layout.W - bw - 12)));
      const byTop = Math.max(layout.hudRect.h + 10, Y(1.78));
      const byMax = Math.max(byTop, Math.min(ky - 0.98 * S - bh - 8, layout.H - 120));
      const by = clamp(Y(2.26), byTop, byMax);
      claimRect = kit.drawGlassBubble(ctx, c, { x: bx, y: by, w: bw, h: bh }, bText, {
        speaker: 'Kabir',
        speakerCol: c.s8,
        alpha: 0.78,
        size: bSize,
        tailAt: { x: clamp(kx + 4, bx + 16, bx + bw - 16), y: by + bh + 10 },
      });
    }

    // Hotspot rings & 1-line science label (placed clear of Kabir's opening bubble)
    if (!dialSheet.open && !gaBench.active) {
      const vis = room.visibleHotspots();
      const near = room.nearestHotspot(1.2);
      const selDef = room.selectedItem ? ITEMS_DEF[room.selectedItem] : null;
      const activeId = hoverId || near?.id || null;
      const activeHs = activeId ? vis.find((h) => h.id === activeId) : null;
      let placeClearOfBubble = false;
      if (claimRect && activeHs && activeHs.label) {
        const hx0 = X(activeHs.x);
        const hx1 = X(activeHs.x + activeHs.w);
        const hy0 = Y(activeHs.y);
        const defaultTop = hy0 - 54;
        const horizOverlap = hx0 < claimRect.x + claimRect.w + 30 && hx1 > claimRect.x - 30;
        const vertOverlap = defaultTop < claimRect.y + claimRect.h + 12 && hy0 > claimRect.y - 12;
        if (horizOverlap && vertOverlap) placeClearOfBubble = true;
      }

      drawHotspotHints(ctx, c, vis, (wx, wy) => ({ x: X(wx), y: Y(wy) }), placeClearOfBubble ? null : hoverId, room.selectedItem, {
        t,
        nearId: placeClearOfBubble ? null : (hoverId ? null : near?.id),
        selectedLabel: selDef?.short || selDef?.label,
        W: layout.W,
        yMin: layout.hudRect.h + 6,
        size: kit.minFont(13),
        H: layout.H,
        avoid: signRects,
      });

      if (placeClearOfBubble && activeHs) {
        const tRect = layout.trayRectRoom || layout.trayRect;
        const prefix = room.selectedItem && (selDef?.short || selDef?.label)
          ? ('Use ' + (selDef.short || selDef.label) + ' -> ')
          : '';
        const hText = prefix + activeHs.label;
        const hSize = layout.shape === 'short' ? 11.5 : 12.5;
        ctx.save();
        ctx.font = font(c, 800, minFont(hSize), true);
        const hMaxW = Math.min(280, layout.W - 24);
        const hLines = kit.wrapText(ctx, hText, hMaxW - 20);
        const hTw = Math.min(hMaxW - 20, Math.max(...hLines.map((l) => ctx.measureText(l).width)));
        const hLh = hSize + 4;
        const hBw = hTw + 20;
        const hBh = hLines.length * hLh + 10;
        const hBot = Y(activeHs.y + activeHs.h);
        let hBx = clamp(X(activeHs.x + activeHs.w / 2) - hBw / 2, 10, layout.W - hBw - 10);
        let hBy = hBot + 8;
        if (hBy + hBh > tRect.y - 6) {
          hBx = clamp(Math.max(claimRect.x + claimRect.w + 10, X(activeHs.x + activeHs.w) + 10), 10, layout.W - hBw - 10);
          hBy = clamp(Y(activeHs.y + activeHs.h * 0.5) - hBh / 2, layout.hudRect.h + 8, tRect.y - hBh - 6);
        }
        rr(ctx, hBx, hBy + 3, hBw, hBh, 10);
        ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.72);
        ctx.fill();
        rr(ctx, hBx, hBy, hBw, hBh, 10);
        ctx.fillStyle = alpha(c.bgSurface, 0.88);
        ctx.fill();
        ctx.strokeStyle = room.selectedItem ? c.warning : c.accent;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = c.label;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        hLines.forEach((line, i) => {
          ctx.fillText(line, hBx + hBw / 2, hBy + 5 + hLh / 2 + i * hLh);
        });
        ctx.restore();
      }
    }

    // Active room dialogue bubble (0.86 glass, clear of gauges)
    const dlg = room.currentDialogue();
    if (dlg) {
      const dw = Math.min(layout.W - 28, layout.shape === 'port' ? 360 : 520);
      const dh = 76;
      const dx = (layout.W - dw) / 2;
      const dy = layout.trayRectRoom.y - dh - 12;
      kit.drawGlassBubble(ctx, c, { x: dx, y: dy, w: dw, h: dh }, dlg.text, {
        speaker: dlg.speaker + ' (tap or Space)',
        speakerCol: dlg.speaker === 'Ajji' ? c.good : c.s8,
        alpha: 0.86,
        rim: c.accent,
        size: 13.5,
      });
    }

    // Inventory tray
    const tRect = layout.trayRectRoom || layout.trayRect;
    trayBoxes = drawInventoryTray(ctx, c, tRect, room.inventory, room.selectedItem, {
      defs: ITEMS_DEF,
      showKeys: layout.shape === 'land',
      drawIcon: drawItemIcon,
      textPx: minFont(13),
      keyPx: minFont(10),
      emptyText: f.gaStamped
        ? 'All 9 cards stamped!'
        : f.dialsDone
          ? 'Tap Ajji\'s lab box on the right bench to test eka-aluminium'
          : (f.teStamped && f.iStamped)
            ? 'Tap the glowing "?" card under Al (or on the board), then open Ajji\'s box'
            : 'Pocket: pick up Te & I cards, or dive their Lens cradles',
    });

    // Draw room particles/popups beneath modal overlays so they never obscure 3-Dial Sheet or Lab Box
    wParts.draw(ctx);
    pops.draw(ctx, c);

    // Gallium Lab-Box live test overlay (shine, density, warm-spoon melt at 29.76 C)
    if (gaBench.active) {
      drawGalliumBenchOverlay(ctx, c, layout);
    }

    // 3-Dial Prediction Sheet modal (renders on top of room, modalOpen=true)
    if (dialSheet.open) {
      drawDialSheet(ctx, c, layout);
    }

    ctx.restore();
  }

  function drawGalliumBenchOverlay(ctx, c, layout) {
    const W = layout.W;
    const H = layout.H;
    const port = layout.shape === 'port';
    const cw = Math.min(W - 28, port ? 356 : 520);
    const ch = port ? 240 : 210;
    const cx = (W - cw) / 2;
    const cy = Math.max(layout.hudRect.h + 14, (H - ch) / 2);
    const u = clamp(gaBench.t / 1.5, 0, 1);

    ctx.save();
    ctx.fillStyle = alpha(c.bgDeep, 0.56);
    ctx.fillRect(0, 0, W, H);
    rr(ctx, cx, cy, cw, ch, 16);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(port ? 15 : 17), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Ajji\'s Lab Box: Eka-aluminium (Gallium)', W / 2, cy + 26);

    const checks = [
      { label: 'Metal shine', at: 0.15 },
      { label: 'Density 5.91', at: 0.42 },
      { label: 'Melts 29.76 C', at: 0.7 },
    ];
    const rowY = cy + 68;
    const stepW = (cw - 32) / checks.length;
    checks.forEach((ck, i) => {
      const bx = cx + 16 + i * stepW + stepW / 2;
      const on = u >= ck.at;
      ctx.beginPath();
      ctx.arc(bx, rowY, 15, 0, TAU);
      ctx.fillStyle = on ? alpha(c.good, 0.25) : c.raised;
      ctx.fill();
      ctx.strokeStyle = on ? c.good : c.stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (on) kit.drawGlyph(ctx, c, 'tick', bx, rowY, 8, c.good);
      ctx.fillStyle = on ? c.label : c.labelMuted;
      ctx.font = font(c, 800, minFont(port ? 10.5 : 12), true);
      ctx.fillText(ck.label, bx, rowY + 26);
    });

    // Melting bar -> shiny puddle on Ajji's warm spoon
    const meltU = clamp((u - 0.65) / 0.35, 0, 1);
    const barW = 70 + meltU * 46;
    const barH = 18 - meltU * 10;
    ellipse(ctx, W / 2, cy + 128, barW / 2, barH / 2);
    ctx.fillStyle = lighten(mix(c.glass, c.stroke, 0.3), 0.32);
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const d = userDials || { mass: 68, metal: true, oxide: 'X2O3' };
    const cmp =
      'Predicted by the table, 1871: mass about 68, density 5.9. Measured, 1875: 69.72, 5.91. Your dials: ' +
      d.mass + ', ' + (d.metal ? 'metal' : 'non-metal') + ', ' + d.oxide + '.';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, minFont(port ? 11.5 : 12.5), true);
    const lines = kit.wrapText(ctx, cmp, cw - 32);
    lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, cy + 158 + i * 16);
    });
    ctx.restore();
  }

  // -- Drawing: 3-Dial Prediction Sheet (1871 Neighbours, NEVER Ge) -----------

  function drawDialSheet(ctx, c, layout) {
    const W = layout.W;
    const H = layout.H;
    const port = layout.shape === 'port';
    const short = layout.shape === 'short';

    const cw = Math.min(W - 20, port ? 366 : 640);
    // Never over the HUD gauges (P-139 38b); short screens keep a 4 px gap.
    const minTop = layout.hudRect.h + (short ? 4 : 8);
    const ch = Math.min(H - minTop - 8, port ? 524 : short ? 340 : 454);
    const cx = (W - cw) / 2;
    const cy = Math.max(minTop, (H - ch) / 2);
    const boxes = {
      close: null,
      massMinus: null,
      massPlus: null,
      massTrack: null,
      metalOpts: [],
      oxideOpts: [],
      submit: null,
    };

    ctx.save();
    ctx.fillStyle = alpha(c.bgDeep, 0.72);
    ctx.fillRect(0, 0, W, H);

    // Card frame
    rr(ctx, cx, cy + 4, cw, ch, 16);
    ctx.fillStyle = darken(c.bgSurface, 0.38);
    ctx.fill();
    rr(ctx, cx, cy, cw, ch, 16);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Header + Close X
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(short ? 14 : port ? 15 : 17), true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Predict the "?" Card (1871 Neighbours)', cx + 16, cy + (short ? 20 : 24));

    const closeBtn = { x: cx + cw - 42, y: cy + 6, w: 34, h: 34 };
    rr(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    kit.drawGlyph(ctx, c, 'cross', closeBtn.x + 17, closeBtn.y + 17, 7, c.label);
    boxes.close = closeBtn;

    // 1871 Neighbours reference strip (Al above, Zn left, eka-Si ? gap, As right, In below -- NEVER Ge!)
    const refY = cy + (short ? 38 : 46);
    const refH = short ? 76 : port ? 116 : 104;
    rr(ctx, cx + 14, refY, cw - 28, refH, 10);
    ctx.fillStyle = alpha(c.raised, 0.7);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const refW = cw - 40;
    const rx0 = cx + 20;
    const cellW = Math.min(126, (refW - 18) / 4);
    const cellH = short ? 22 : port ? 32 : 30;
    const gapX = Math.max(4, (refW - cellW * 4) / 3);
    const midY = refY + refH / 2 - cellH / 2;

    const drawRefCard = (rx, ry, title, sub, rim, highlight = false) => {
      rr(ctx, rx, ry, cellW, cellH, 6);
      ctx.fillStyle = highlight ? alpha(c.accent, 0.22) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = highlight ? 2 : 1.3;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const titleFs = short ? 10 : port ? 10.5 : 11;
      const subFs = short ? 9 : port ? 9.5 : 10;
      const oneLine = title + (sub ? ' ' + sub : '');
      ctx.font = font(c, 800, minFont(titleFs), true);
      const fitsOne = !sub || (short && ctx.measureText(oneLine).width <= cellW - 6) || (!port && ctx.measureText(oneLine).width <= cellW - 8);
      if (fitsOne) {
        ctx.fillStyle = c.label;
        ctx.fillText(oneLine, rx + cellW / 2, ry + cellH / 2 + 0.5);
      } else {
        ctx.fillStyle = c.label;
        ctx.font = font(c, 800, minFont(titleFs), true);
        ctx.fillText(title, rx + cellW / 2, ry + cellH * 0.32);
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 700, minFont(subFs), true);
        ctx.fillText(sub, rx + cellW / 2, ry + cellH * 0.72);
      }
    };

    const colGapX = rx0 + cellW + gapX;
    drawRefCard(colGapX, refY + 4, 'Al 27', short || port ? 'Al2O3' : 'metal Al2O3', c.s3);
    drawRefCard(rx0, midY, 'Zn 65', 'metal', c.s2);
    drawRefCard(colGapX, midY, '? ' + dialSheet.mass, dialSheet.oxide, c.accent, true);
    drawRefCard(rx0 + (cellW + gapX) * 2, midY, port ? '? gap' : '? eka-Si', port ? 'eka-Si' : '(gap)', c.stroke);
    drawRefCard(rx0 + (cellW + gapX) * 3, midY, 'As 75', '', c.s5);
    drawRefCard(colGapX, refY + refH - cellH - 4, 'In 115', short || port ? 'In2O3' : 'metal In2O3', c.s3);

    // 3 Interactive Dials
    const dialTop = refY + refH + (short ? 6 : 14);
    // Short: compact rows so the sheet fits under the HUD with a full-size Lock button.
    const rowH = short ? 36 : port ? 58 : 54;
    const rowGap = short ? 4 : 10;

    // Row 0: Mass (55..80)
    const r0y = dialTop;
    const r0Focus = dialSheet.focusRow === 0;
    const r0Err = dialSheet.fieldErrs.mass;
    rr(ctx, cx + 14, r0y, cw - 28, rowH, 10);
    ctx.fillStyle = alpha(c.raised, r0Focus ? 0.95 : 0.6);
    ctx.fill();
    ctx.strokeStyle = r0Err ? c.bad : r0Focus ? c.accent : c.stroke;
    ctx.lineWidth = r0Focus || r0Err ? 2.2 : 1.2;
    ctx.stroke();

    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(short ? 12 : 13.5), true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('1. Mass: ' + dialSheet.mass, cx + 24, r0y + rowH / 2);

    const btnSz = short ? 32 : 38;
    const minusX = cx + (port ? 114 : 148);
    const plusX = cx + cw - 24 - btnSz;
    const btnY = r0y + (rowH - btnSz) / 2;
    for (const [bx, txt, key] of [[minusX, '-', 'massMinus'], [plusX, '+', 'massPlus']]) {
      rr(ctx, bx, btnY, btnSz, btnSz, 8);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 900, minFont(17), true);
      ctx.textAlign = 'center';
      ctx.fillText(txt, bx + btnSz / 2, btnY + btnSz / 2 + 0.5);
      boxes[key] = { x: bx, y: btnY, w: btnSz, h: btnSz };
    }
    const trX = minusX + btnSz + 10;
    const trW = Math.max(50, plusX - 10 - trX);
    const trY = r0y + rowH / 2;
    rr(ctx, trX, trY - 4, trW, 8, 4);
    ctx.fillStyle = alpha(c.stroke, 0.55);
    ctx.fill();
    const uMass = (dialSheet.mass - MASS_MIN) / (MASS_MAX - MASS_MIN);
    const knobX = trX + uMass * trW;
    ctx.beginPath();
    ctx.arc(knobX, trY, short ? 9 : 11, 0, TAU);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.strokeStyle = c.bgSurface;
    ctx.lineWidth = 2;
    ctx.stroke();
    boxes.massTrack = { x: trX, y: r0y + 4, w: trW, h: rowH - 8 };

    // Row 1: Kind (Metal / Non-metal)
    const r1y = r0y + rowH + rowGap;
    const r1Focus = dialSheet.focusRow === 1;
    const r1Err = dialSheet.fieldErrs.metal;
    rr(ctx, cx + 14, r1y, cw - 28, rowH, 10);
    ctx.fillStyle = alpha(c.raised, r1Focus ? 0.95 : 0.6);
    ctx.fill();
    ctx.strokeStyle = r1Err ? c.bad : r1Focus ? c.accent : c.stroke;
    ctx.lineWidth = r1Focus || r1Err ? 2.2 : 1.2;
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(short ? 12 : 13.5), true);
    ctx.textAlign = 'left';
    ctx.fillText('2. Kind:', cx + 24, r1y + rowH / 2);
    const kindStartX = cx + (port ? 104 : 148);
    const kindW = (cx + cw - 24 - kindStartX - 8) / 2;
    const segH = short ? 30 : 38;
    const segY1 = r1y + (rowH - segH) / 2;
    [
      { id: true, label: 'Metal' },
      { id: false, label: 'Non-metal' },
    ].forEach((opt, i) => {
      const ox = kindStartX + i * (kindW + 8);
      const on = dialSheet.metal === opt.id;
      rr(ctx, ox, segY1, kindW, segH, 8);
      ctx.fillStyle = on ? c.accent : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = on ? c.accent : c.stroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = on ? c.bgDeep : c.label;
      ctx.font = font(c, 800, minFont(short ? 12 : 13), true);
      ctx.textAlign = 'center';
      ctx.fillText(opt.label, ox + kindW / 2, segY1 + segH / 2 + 0.5);
      boxes.metalOpts.push({ id: opt.id, x: ox, y: segY1, w: kindW, h: segH });
    });

    // Row 2: Oxide formula (XO / X2O3 / XO2)
    const r2y = r1y + rowH + rowGap;
    const r2Focus = dialSheet.focusRow === 2;
    const r2Err = dialSheet.fieldErrs.oxide;
    rr(ctx, cx + 14, r2y, cw - 28, rowH, 10);
    ctx.fillStyle = alpha(c.raised, r2Focus ? 0.95 : 0.6);
    ctx.fill();
    ctx.strokeStyle = r2Err ? c.bad : r2Focus ? c.accent : c.stroke;
    ctx.lineWidth = r2Focus || r2Err ? 2.2 : 1.2;
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, minFont(short ? 12 : 13.5), true);
    ctx.textAlign = 'left';
    ctx.fillText('3. Oxide:', cx + 24, r2y + rowH / 2);
    const oxStartX = cx + (port ? 104 : 148);
    const oxW = (cx + cw - 24 - oxStartX - 16) / 3;
    const segY2 = r2y + (rowH - segH) / 2;
    OXIDE_OPTS.forEach((opt, i) => {
      const ox = oxStartX + i * (oxW + 8);
      const on = dialSheet.oxide === opt;
      rr(ctx, ox, segY2, oxW, segH, 8);
      ctx.fillStyle = on ? c.accent : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = on ? c.accent : c.stroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = on ? c.bgDeep : c.label;
      ctx.font = font(c, 800, minFont(short ? 12 : 13), true);
      ctx.textAlign = 'center';
      ctx.fillText(opt, ox + oxW / 2, segY2 + segH / 2 + 0.5);
      boxes.oxideOpts.push({ id: opt, x: ox, y: segY2, w: oxW, h: segH });
    });

    // Inline feedback line if a dial missed
    const fbY = r2y + rowH + (short ? 14 : 20);
    if (dialSheet.feedback) {
      ctx.fillStyle = c.bad;
      ctx.font = font(c, 800, kit.minFont(short ? 11 : 12.5), true);
      // Short screens: feedback sits left of the Lock button (they overlapped).
      ctx.textAlign = short ? 'left' : 'center';
      const fl = kit.wrapText(ctx, dialSheet.feedback, short ? cw - 210 : cw - 36).slice(0, 2);
      fl.forEach((line, i) => ctx.fillText(line, short ? cx + 18 : W / 2, fbY + i * 15));
    } else if (!short) {
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, minFont(short ? 10.5 : 12), true);
      ctx.textAlign = 'center';
      ctx.fillText('Arrows adjust dials | Enter locks prediction | Esc closes', W / 2, fbY);
    }

    // Lock Prediction CTA button
    const subY = cy + ch - Math.max(short ? 22 : 28, kit.tapH() / 2 + 6);
    const b = chip(ctx, c, 'Lock Prediction', short ? cx + cw - 16 : W / 2, subY, {
      bg: dialSheet.focusRow === 3 ? c.warning : c.good,
      size: short ? 13 : 15,
      minH: kit.tapH(),
      align: short ? 'right' : undefined,
    });
    boxes.submit = { x: b.x0, y: b.y0, w: b.w, h: b.h };
    dialSheet.boxes = boxes;
    ctx.restore();
  }

  // -- Drawing: Proton Dive ---------------------------------------------------

  function drawDive(ctx, c, layout, cam, t) {
    const d = dive;
    if (!d) return;
    const cache = getDiveParallax(c, layout.W, layout.H);
    kit.drawParallax(ctx, cache, cam.camX, { W: layout.W, pxPerUnit: cam.S });

    const X = cam.X;
    const Y = cam.Y;
    const S = cam.S;

    ctx.save();
    // Solid nucleus core floor (y = 6.8) and gentle boundary walls
    ctx.fillStyle = alpha(c.bgSurface, 0.72);
    ctx.fillRect(X(0), Y(DIVE_FLOOR_Y), DIVE_W * S, (DIVE_H - DIVE_FLOOR_Y + 1) * S);
    ctx.strokeStyle = c.s6;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(X(DIVE_WALL_L), Y(DIVE_FLOOR_Y));
    ctx.lineTo(X(DIVE_WALL_R), Y(DIVE_FLOOR_Y));
    ctx.stroke();

    // Nucleus header sign at left spawn
    kit.drawSignPost(
      ctx,
      c,
      X(1.6),
      Y(5.35),
      d.elName + ' nucleus: bounce glowing + pads',
      { size: 11, col: c.s6, maxW: 170 }
    );

    // Silent neutron pads (c.waste fill, c.stroke outline, no glow, mass only)
    for (const np of d.neutronPads) {
      const px = X(np.x);
      const py = Y(np.y);
      const pw = np.w * S;
      const ph = np.h * S;
      rr(ctx, px, py, pw, ph, 7);
      // Light theme: deeper grey pad + dark ink (the pale pad sank into the pink core).
      const nLt = kit.isLight(c);
      const nFill = nLt ? mix(c.waste, c.label, 0.28) : c.waste;
      ctx.fillStyle = np.pulseT > 0 ? mix(nFill, c.raised, 0.35) : nFill;
      ctx.fill();
      ctx.strokeStyle = nLt ? mix(c.stroke, c.label, 0.45) : c.stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = nLt ? c.bgSurface : c.labelMuted;
      ctx.font = font(c, 800, kit.minFont(Math.max(9.5, Math.round(0.16 * S))), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+' + np.val + 'n', px + pw / 2, py + ph / 2);
    }

    // Isotope Side Alcove (Tellurium dive only)
    if (d.el === 'Te') {
      const lx = X(ISOTOPE_LEDGE.x);
      const ly = Y(ISOTOPE_LEDGE.y);
      const lw = ISOTOPE_LEDGE.w * S;
      const lh = ISOTOPE_LEDGE.h * S;
      rr(ctx, lx, ly, lw, lh, 6);
      ctx.fillStyle = alpha(c.bgSurface, 0.85);
      ctx.fill();
      ctx.strokeStyle = c.good;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const ip = d.isotopePad;
      if (ip) {
        const ix = X(ip.x);
        const iy = Y(ip.y);
        const iw = ip.w * S;
        const ih = ip.h * S;
        rr(ctx, ix, iy, iw, ih, 7);
        ctx.fillStyle = ip.triggered ? mix(c.waste, c.good, 0.35) : c.waste;
        ctx.fill();
        ctx.strokeStyle = ip.triggered ? c.good : c.stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = c.label;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fitLabel(ctx, c, 800, Math.max(9.5, Math.round(0.15 * S)), ['+2n (Isotope)', '+2n'], iw - 6), ix + iw / 2, iy + ih / 2);
      }
      // Label to the left of the ledge (empty wall there), not above the pad,
      // where it sat under the HUD bar on wide screens (P-139 R3).
      ctx.fillStyle = c.good;
      ctx.font = font(c, 800, minFont(10), true);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('Bonus Alcove: Te-128', lx - 0.12 * S, ly + lh / 2);
    }

    // Glowing proton cluster bounce pads (c.s6 + c.warning glow -> c.good when counted)
    const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    for (const pad of d.protonPads) {
      const px = X(pad.x);
      const py = Y(pad.y);
      const pw = pad.w * S;
      const ph = pad.h * S;
      if (!pad.counted) {
        rr(ctx, px - 4, py - 4, pw + 8, ph + 8, 11);
        ctx.fillStyle = alpha(c.warning, 0.16 + 0.16 * pulse);
        ctx.fill();
      }
      rr(ctx, px, py, pw, ph, 8);
      ctx.fillStyle = pad.counted ? mix(c.s6, c.good, 0.45) : c.s6;
      ctx.fill();
      ctx.strokeStyle = pad.counted ? c.good : c.warning;
      ctx.lineWidth = pad.counted ? 2.6 : 2.2;
      ctx.stroke();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 900, minFont(Math.max(10, Math.round(0.18 * S))), true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pad.counted ? ('+' + pad.val + ' OK') : ('+' + pad.val + ' p+'), px + pw / 2, py + ph / 2);
      if (pad.flashT > 0) {
        sparkle(ctx, px + pw / 2, py, 18 * (pad.flashT / 0.55), c.warning);
      }
    }

    // Resonant completion ring
    if (d.finished) {
      const rad = (0.6 + d.ringT * 3.0) * S;
      ctx.beginPath();
      ctx.arc(X(d.kabirX), Y(d.kabirY + 0.4), rad, 0, TAU);
      ctx.strokeStyle = alpha(c.good, Math.max(0, 1 - d.ringT));
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Kabir platformer puppet (feet at kabirY + 1.0)
    const poseName = d.grounded ? (Math.abs(d.vx) > 0.2 ? 'run' : 'stand') : (d.vy < 0 ? 'jump' : 'fall');
    const pose = kabirPose(poseName, d.grounded ? d.walkPhase : t);
    drawKabirBody(ctx, c, X(d.kabirX), Y(d.kabirY + 1.0), 1.0 * S, pose, {
      face: d.facing,
      expr: d.finished ? 'delighted' : 'determined',
      t,
      blink: true,
    });
    // The Ajji hint bubble keeps clear of Kabir.
    kit.setBubbleAvoid([{ x: X(d.kabirX) - 0.45 * S, y: Y(d.kabirY) - 0.15 * S, w: 0.9 * S, h: 1.2 * S }]);

    wParts.draw(ctx);
    pops.draw(ctx, c);
    ctx.restore();
  }

  function draw(ctx, c, layout, cam, t) {
    trayBoxes = [];
    if (mode === 'dive') drawDive(ctx, c, layout, cam, t);
    else drawRoom(ctx, c, layout, cam, t);
  }

  // -- Pointer & Keyboard Input -----------------------------------------------

  function setMassFromSliderX(sx) {
    const tr = dialSheet.boxes.massTrack;
    if (!tr || tr.w <= 0) return;
    const u = clamp((sx - tr.x) / tr.w, 0, 1);
    dialSheet.mass = Math.round(MASS_MIN + u * (MASS_MAX - MASS_MIN));
    dialSheet.focusRow = 0;
    dialSheet.fieldErrs.mass = false;
  }

  function pointerDown(wx, wy, sx, sy) {
    idleSec = 0;

    // 1. 3-Dial Prediction Sheet modal
    if (dialSheet.open) {
      const b = dialSheet.boxes || {};
      if (hitBox(b.close, sx, sy, 8)) {
        closeDialSheet();
        return true;
      }
      if (hitBox(b.massMinus, sx, sy, 6)) {
        dialSheet.mass = clamp(dialSheet.mass - 1, MASS_MIN, MASS_MAX);
        dialSheet.focusRow = 0;
        dialSheet.fieldErrs.mass = false;
        return true;
      }
      if (hitBox(b.massPlus, sx, sy, 6)) {
        dialSheet.mass = clamp(dialSheet.mass + 1, MASS_MIN, MASS_MAX);
        dialSheet.focusRow = 0;
        dialSheet.fieldErrs.mass = false;
        return true;
      }
      if (hitBox(b.massTrack, sx, sy, 6)) {
        dialSheet.draggingSlider = true;
        setMassFromSliderX(sx);
        return true;
      }
      for (const opt of (b.metalOpts || [])) {
        if (hitBox(opt, sx, sy, 4)) {
          dialSheet.metal = opt.id;
          dialSheet.focusRow = 1;
          dialSheet.fieldErrs.metal = false;
          return true;
        }
      }
      for (const opt of (b.oxideOpts || [])) {
        if (hitBox(opt, sx, sy, 4)) {
          dialSheet.oxide = opt.id;
          dialSheet.focusRow = 2;
          dialSheet.fieldErrs.oxide = false;
          return true;
        }
      }
      if (hitBox(b.submit, sx, sy, 10)) {
        submitDials();
        return true;
      }
      return true;
    }

    // 2. Gallium bench overlay tap -> finish cleanly once mostly shown
    if (gaBench.active) {
      if (gaBench.t >= 0.35) finishGalliumTest();
      return true;
    }

    // 3. Proton Dive tap-to-move/jump
    if (mode === 'dive' && dive) {
      dive.tapTarget = {
        x: clamp(wx, DIVE_WALL_L + 0.4, DIVE_WALL_R - 0.4),
        y: clamp(wy, 0.5, DIVE_FLOOR_Y),
      };
      return true;
    }

    // 4. Room dialogue advance
    if (room.activeDialogue) {
      room.advanceDialogue();
      return true;
    }

    // 5. Room inventory tray
    const hitItem = hitTray(trayBoxes, sx, sy);
    if (hitItem) {
      room.selectItem(hitItem);
      return true;
    }

    // 6. Room world tap
    const tap = room.tapWorld(wx, wy);
    return tap.kind !== 'none';
  }

  function pointerMove(wx, wy, sx) {
    if (dialSheet.open && dialSheet.draggingSlider) {
      setMassFromSliderX(sx);
      return true;
    }
    if (mode !== 'room' || dialSheet.open) {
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
    dialSheet.draggingSlider = false;
    return false;
  }

  function onKey(code) {
    idleSec = 0;

    // 3-Dial Prediction Sheet keyboard controls
    if (dialSheet.open) {
      if (code === 'Escape' || code === 'Esc') {
        closeDialSheet();
        return true;
      }
      if (code === 'ArrowUp' || code === 'w' || code === 'W') {
        dialSheet.focusRow = (dialSheet.focusRow + 3) % 4;
        return true;
      }
      if (code === 'ArrowDown' || code === 's' || code === 'S' || code === 'Tab') {
        dialSheet.focusRow = (dialSheet.focusRow + 1) % 4;
        return true;
      }
      if (code === 'ArrowLeft' || code === 'a' || code === 'A') {
        if (dialSheet.focusRow === 0) dialSheet.mass = clamp(dialSheet.mass - 1, MASS_MIN, MASS_MAX);
        else if (dialSheet.focusRow === 1) dialSheet.metal = !dialSheet.metal;
        else if (dialSheet.focusRow === 2) {
          const i = OXIDE_OPTS.indexOf(dialSheet.oxide);
          dialSheet.oxide = OXIDE_OPTS[(i + OXIDE_OPTS.length - 1) % OXIDE_OPTS.length];
        }
        return true;
      }
      if (code === 'ArrowRight' || code === 'd' || code === 'D') {
        if (dialSheet.focusRow === 0) dialSheet.mass = clamp(dialSheet.mass + 1, MASS_MIN, MASS_MAX);
        else if (dialSheet.focusRow === 1) dialSheet.metal = !dialSheet.metal;
        else if (dialSheet.focusRow === 2) {
          const i = OXIDE_OPTS.indexOf(dialSheet.oxide);
          dialSheet.oxide = OXIDE_OPTS[(i + 1) % OXIDE_OPTS.length];
        }
        return true;
      }
      if (code === 'Enter' || code === ' ' || code === 'Space' || code === 'Spacebar') {
        submitDials();
        return true;
      }
      return true;
    }

    if (mode === 'room') {
      if (room.activeDialogue && (code === ' ' || code === 'Space' || code === 'Enter' || code === 'e' || code === 'E')) {
        room.advanceDialogue();
        return true;
      }
      if (code >= '1' && code <= '6') {
        const idx = Number(code) - 1;
        const itemId = room.inventory[idx];
        if (itemId) {
          room.selectItem(itemId);
          return true;
        }
      }
    }
    return false;
  }

  // -- Autopilot (main, tempt, fail -- drives real inputs) --------------------

  function stepAutopilot(routeName, dt) {
    const empty = { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, actPressed: false, pointerDown: false };
    const steps = rules.AUTOPILOT_SPECS[3]?.[routeName];
    if (!steps) return empty;
    if (autoState.route !== routeName) {
      autoState = { route: routeName, stepIdx: 0, subT: 0, badDialsDone: false, diveRetryT: 0 };
    }

    if (mode === 'room' && room.activeDialogue) {
      autoState.subT += dt;
      if (autoState.subT > 0.12) {
        autoState.subT = 0;
        room.advanceDialogue();
      }
      return empty;
    }

    if (gaBench.active) return empty;

    // 3-Dial sheet steering during autopilot
    if (dialSheet.open) {
      const cur = steps[autoState.stepIdx];
      if (cur === 'set_dials_bad') {
        dialSheet.mass = 56;
        dialSheet.metal = false;
        dialSheet.oxide = 'XO';
        submitDials();
        autoState.badDialsDone = true;
        closeDialSheet();
      } else {
        dialSheet.mass = 68;
        dialSheet.metal = true;
        dialSheet.oxide = 'X2O3';
        submitDials();
      }
      return empty;
    }

    // Proton Dive real platformer steering
    if (mode === 'dive' && dive) {
      if (dive.finished) {
        // Landed in the Te alcove after the last pad: walk off its left end so
        // the dive can close (the +2n bonus is the learner's own choice).
        if (dive.isotopeBonusDone || dive.kabirY >= 2.2) return empty;
        if (!dive.grounded) return { ...empty, right: dive.vy < 0 || dive.kabirX > 12.6 };
        return { ...empty, left: dive.kabirX > ISOTOPE_LEDGE.x - 0.5 };
      }
      const target = dive.protonPads.find((p) => !p.counted);
      if (!target) return empty;
      const feetY = dive.kabirY + 1.0;

      // If grounded far below target, pick a reachable stepping-stone proton pad first
      let aim = target;
      if (dive.grounded && feetY - target.y > 1.5) {
        const reachable = dive.protonPads
          .filter((p) => feetY - p.y <= 1.55 && feetY - p.y >= 0.2)
          .sort((a, b) => Math.abs((a.x + a.w / 2) - target.x) - Math.abs((b.x + b.w / 2) - target.x));
        if (reachable.length) aim = reachable[0];
      }

      const tx = aim.x + aim.w / 2;
      const dx = tx - dive.kabirX;
      // A lower target under the edge of a higher pad needs a finer line up.
      const dz = aim.y > feetY + 0.35 ? 0.05 : 0.12;
      const wantLeft = dx < -dz;
      const wantRight = dx > dz;
      const needDrop = dive.grounded && aim.y > feetY + 0.35 && Math.abs(dx) < 0.45;
      const shouldJump = dive.grounded && !needDrop && Math.abs(dx) < 1.35;
      return {
        ...empty,
        left: wantLeft,
        right: wantRight,
        down: needDrop,
        jump: shouldJump,
        jumpPressed: shouldJump,
      };
    }

    // Room steps from AUTOPILOT_SPECS[3][routeName]
    const f = room.flags;
    while (autoState.stepIdx < steps.length) {
      const st = steps[autoState.stepIdx];
      const done =
        (st === 'pickup_te_i' && f.teTaken && f.iTaken) ||
        (st === 'place_mass_order' && f.massTried) ||
        (st === 'dive_te' && f.teCounted) ||
        (st === 'dive_i' && f.iCounted) ||
        (st === 'place_proton_order' && f.teStamped && f.iStamped) ||
        (st === 'set_dials_bad' && autoState.badDialsDone) ||
        (st === 'set_dials_valid' && f.dialsDone) ||
        (st === 'open_ajji_box' && f.gaStamped);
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
      if (Math.abs(dx) > 0.85) {
        return { ...empty, left: dx < 0, right: dx > 0 };
      }
      const res = room.useSelectedOn(hotspotId, itemToSelect);
      if (res.triggerEvent) handleRoomEvent(res.triggerEvent, res);
      return empty;
    };

    if (st === 'pickup_te_i') {
      if (!f.teTaken) return walkAndTap('card_te');
      if (!f.iTaken) return walkAndTap('card_i');
      return empty;
    }
    if (st === 'place_mass_order') {
      if (boardSlots.col5 !== 'I') return walkAndTap('slot_col5', 'card_i');
      if (boardSlots.col6 !== 'Te') return walkAndTap('slot_col6', 'card_te');
      return empty;
    }
    if (st === 'dive_te') return walkAndTap('lens_te');
    if (st === 'dive_i') return walkAndTap('lens_i');
    if (st === 'place_proton_order') {
      if (boardSlots.col5 !== 'Te') return walkAndTap('slot_col5', 'card_te');
      if (boardSlots.col6 !== 'I') return walkAndTap('slot_col6', 'card_i');
      return empty;
    }
    if (st === 'set_dials_bad' || st === 'set_dials_valid') {
      return walkAndTap('blank_card');
    }
    if (st === 'open_ajji_box') {
      return walkAndTap('ajji_box');
    }
    return empty;
  }

  // -- Fast Finish & Snapshots ------------------------------------------------

  function finishFast() {
    mode = 'room';
    dive = null;
    dialSheet.open = false;
    gaBench = { active: false, t: 0, done: true };
    room.flags.teTaken = true;
    room.flags.iTaken = true;
    room.flags.teCounted = true;
    room.flags.iCounted = true;
    room.flags.teStamped = true;
    room.flags.iStamped = true;
    room.flags.dialsDone = true;
    room.flags.gaStamped = true;
    room.inventory = [];
    room.selectedItem = null;
    boardSlots = { col5: 'Te', col6: 'I' };
    boardClash = false;
    if (!userDials) userDials = { mass: 68, metal: true, oxide: 'X2O3' };
    saveAct3Companion(rules.STORAGE_KEY, { userDials, massSortedSnapshot, isotopeSeen: !!room.flags.isotopeSeen });
    if (testsUsed < 3) testsUsed = 3;
    completed = false;
    onStamp?.({ sym: 'Te', stampKind: 'dings-52', testNote: 'Te (52 p+)' });
    onStamp?.({ sym: 'I', stampKind: 'dings-53', testNote: 'I (53 p+)' });
    onStamp?.({ sym: 'Ga', stampKind: 'table-melt', testNote: 'Ga (29.76 C melt!)' });
    return {
      actId: 3,
      testsUsed,
      mistakes: [...mistakes],
      summary: buildSummary(),
    };
  }

  function getSnapshot() {
    return {
      actId: 3,
      mode,
      testsUsed,
      mistakes: [...mistakes],
      completed,
      boardSlots: { ...boardSlots },
      boardClash,
      massSortedSnapshot: massSortedSnapshot ? { ...massSortedSnapshot } : null,
      userDials: userDials ? { ...userDials } : null,
      isotopeSeen: !!room?.flags?.isotopeSeen,
      dialSheet: {
        open: dialSheet.open,
        mass: dialSheet.mass,
        metal: dialSheet.metal,
        oxide: dialSheet.oxide,
        focusRow: dialSheet.focusRow,
      },
      room: room ? room.getSnapshot() : null,
      dive: dive
        ? {
            el: dive.el,
            targetZ: dive.targetZ,
            countedZ: dive.countedZ,
            neutronsN: dive.neutronsN,
            massA: dive.massA,
            isotopeBonusDone: dive.isotopeBonusDone,
            kabirX: +dive.kabirX.toFixed(2),
            kabirY: +dive.kabirY.toFixed(2),
            padsCounted: dive.protonPads.filter((p) => p.counted).length,
            padsTotal: dive.protonPads.length,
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
    if (s.boardSlots) boardSlots = { ...boardSlots, ...s.boardSlots };
    if (typeof s.boardClash === 'boolean') boardClash = s.boardClash;
    if (s.massSortedSnapshot) massSortedSnapshot = { ...s.massSortedSnapshot };
    if (s.userDials) userDials = { ...s.userDials };
    if (s.room && room) room.setSnapshot(s.room);
    if (s.dialSheet && typeof s.dialSheet === 'object') {
      dialSheet.open = !!s.dialSheet.open;
      if (typeof s.dialSheet.mass === 'number') dialSheet.mass = clamp(s.dialSheet.mass, MASS_MIN, MASS_MAX);
      if (typeof s.dialSheet.metal === 'boolean') dialSheet.metal = s.dialSheet.metal;
      if (OXIDE_OPTS.includes(s.dialSheet.oxide)) dialSheet.oxide = s.dialSheet.oxide;
    }
    if (s.mode === 'dive') {
      const el = s.dive?.el || 'Te';
      if (!dive || dive.el !== el) enterDive(el);
      if (s.dive && dive) {
        if (typeof s.dive.kabirX === 'number') dive.kabirX = s.dive.kabirX;
        if (typeof s.dive.kabirY === 'number') dive.kabirY = s.dive.kabirY;
        if (typeof s.dive.countedZ === 'number') dive.countedZ = s.dive.countedZ;
      }
    } else if (s.mode === 'room') {
      mode = 'room';
      dive = null;
    }
    if (s.counters) counters = { ...counters, ...s.counters };
    refreshCardLabels();
    checkObjective();
  }

  reset(rules.PRESETS[3]);

  return {
    actId: 3,
    meta: {
      title: actMeta.title,
      subtitle: actMeta.subtitle,
      chain: 'Sort by mass -> tellurium and iodine land in the wrong families -> count protons (not neutrons) -> families line up -> a gap predicts an unseen metal',
      predict: actMeta.predict,
      goalPanels: actMeta.goalPanels,
      signs: SIGNS_ROOM,
      compareFn: (summary) => rules.compareLineFor(3, summary),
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
    exitDive,
    getRoom: () => room,
    getDive: () => dive,
    getTrayBoxes: () => trayBoxes,
  };
}
