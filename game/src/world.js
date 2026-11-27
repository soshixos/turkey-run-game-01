// Turkey Run — Thanksgiving Escape: the world model.
// Holds the whole run state and advances it one frame at a time:
// turkey physics, hazard and pickup spawning, collisions, the farmer
// closing in, scoring, and the caught / escaped endings. No drawing here.

import {
  BASE_SPEED,
  CANVAS_WIDTH,
  COMBO_MAX,
  CORN_POINTS,
  DASH_COOLDOWN_SECONDS,
  DASH_FARMER_PUSH,
  DASH_SECONDS,
  DASH_SPEED_MULT,
  EARLY_GAP_BONUS,
  FARMER_CATCH_GAP,
  FARMER_CORN_PUSH,
  FARMER_DRIFT_PER_SECOND,
  FARMER_FEATHER_PUSH,
  FARMER_HIT_CLOSE,
  FARMER_START_GAP,
  FIRST_SPAWN_X,
  FEATHER_POINTS,
  GRAVITY,
  GROUND_Y,
  HAZARD_MAX_GAP,
  HAZARD_MIN_GAP,
  HIDE_FARMER_PUSH,
  HIT_STUN_SECONDS,
  JUMP_SPEED,
  KNIFE_FALL_SPEED,
  KNIFE_WARN_SECONDS,
  LUNGE_CLOSE_PER_SECOND,
  LUNGE_COOLDOWN_SECONDS,
  LUNGE_MIN_GAP,
  LUNGE_SECONDS,
  LUNGE_WINDUP_SECONDS,
  MAX_LIVES,
  MAX_SPEED,
  METRES_PER_PIXEL,
  PIE_POINTS,
  SLIDE_SECONDS,
  SPEED_RAMP,
  START_LIVES,
  TURKEY_H,
  TURKEY_W,
  TURKEY_X,
  WIN_DISTANCE_M,
} from './config.js';
import { chance, makeRng, range } from './random.js';
import { pickHazardKind, stageForDistance } from './stages.js';

function loadBest(key) {
  try {
    const value = Number(window.localStorage.getItem(key) || '0');
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

export function recordBest(world) {
  const metres = distanceMetres(world);
  try {
    if (metres > world.bestDistance) {
      window.localStorage.setItem('turkeyRunBestDistance', String(metres));
      world.bestDistance = metres;
    }
    const score = Math.floor(world.score);
    if (score > world.bestScore) {
      window.localStorage.setItem('turkeyRunBestScore', String(score));
      world.bestScore = score;
    }
  } catch {
    // Storage unavailable (private mode, file quirks): bests just don't persist.
  }
}

export function createWorld(seed) {
  return {
    seed,
    rng: makeRng(seed),
    mode: 'title',
    time: 0,
    distancePx: 0,
    score: 0,
    lives: START_LIVES,
    corn: 0,
    speed: BASE_SPEED,
    farmerGap: FARMER_START_GAP,
    turkeyY: GROUND_Y - TURKEY_H,
    turkeyVy: 0,
    onGround: true,
    slideTimer: 0,
    stunTimer: 0,
    flashTimer: 0,
    combo: 0,
    dashTimer: 0,
    dashCooldown: 0,
    lungePhase: 'idle',
    lungeTimer: 0,
    lungeCooldown: 0,
    stageIndex: 0,
    stageBannerTimer: 0,
    bestDistance: loadBest('turkeyRunBestDistance'),
    bestScore: loadBest('turkeyRunBestScore'),
    runPhase: 0,
    dust: [],
    popups: [],
    hazards: [],
    pickups: [],
    nextSpawnX: FIRST_SPAWN_X,
    muted: false,
    message: '',
    events: [],
  };
}

export function distanceMetres(world) {
  return Math.floor(world.distancePx * METRES_PER_PIXEL);
}

export function speedKmh(world) {
  return Math.round(world.speed * 0.12);
}

function turkeyBox(world) {
  const sliding = world.slideTimer > 0;
  const height = sliding ? TURKEY_H * 0.52 : TURKEY_H;
  return {
    x: TURKEY_X,
    y: world.turkeyY + (TURKEY_H - height),
    w: TURKEY_W,
    h: height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function spawnHazard(world, x, forceKind) {
  const kind =
    forceKind || pickHazardKind(world.rng, distanceMetres(world));
  const base = { kind, x, passed: false, hit: false };
  if (kind === 'oven') return { ...base, y: GROUND_Y - 86, w: 88, h: 86 };
  if (kind === 'bale') return { ...base, y: GROUND_Y - 78, w: 72, h: 78 };
  if (kind === 'haystack') return { ...base, y: GROUND_Y - 112, w: 92, h: 112 };
  if (kind === 'fence') return { ...base, y: GROUND_Y - 118, w: 46, h: 118 };
  // Knife: falls from the sky after a short warning; y starts above view.
  // It falls faster in later stages — the kitchen really does rain knives.
  return {
    ...base,
    y: -90,
    w: 34,
    h: 96,
    warn: KNIFE_WARN_SECONDS,
    falling: false,
    landed: false,
    groundY: GROUND_Y - 96,
    fallSpeed: KNIFE_FALL_SPEED * stageForDistance(distanceMetres(world)).knifeFallMult,
  };
}

export function spawnPickup(world, x, kind) {
  if (kind === 'feather') {
    return { kind, x, y: GROUND_Y - 190, w: 44, h: 44, bob: 0 };
  }
  if (kind === 'pie') {
    return { kind, x, y: GROUND_Y - 120, w: 46, h: 40, bob: 0 };
  }
  return { kind: 'corn', x, y: GROUND_Y - 120, w: 40, h: 44, bob: 0 };
}

function maybeSpawn(world) {
  const far = CANVAS_WIDTH + 120;
  if (world.nextSpawnX > far) return;
  const roll = world.rng();
  if (roll < 0.62) {
    // The first hazard of a run is always a hay bale: the easiest jump,
    // so a new player learns the timing before anything nastier shows up.
    const first = distanceMetres(world) < 80;
    world.hazards.push(
      spawnHazard(world, world.nextSpawnX, first ? 'bale' : undefined),
    );
    if (chance(world.rng, 0.5)) {
      world.pickups.push(spawnPickup(world, world.nextSpawnX + 170, 'corn'));
    }
  } else if (roll < 0.9) {
    // A little corn trail, low for a jump or high for a slide-through.
    const low = chance(world.rng, 0.5);
    for (let i = 0; i < 3; i++) {
      world.pickups.push(
        spawnPickup(world, world.nextSpawnX + i * 62, 'corn'),
      );
      const p = world.pickups[world.pickups.length - 1];
      p.y = low ? GROUND_Y - 70 : GROUND_Y - 190;
    }
  } else {
    // Rare bonus: a golden feather (+1 life), or in the kitchen a slice
    // of pumpkin pie (+50) — the chef's own dessert, stolen mid-escape.
    const stage = stageForDistance(distanceMetres(world));
    const kind = stage.index >= 2 && chance(world.rng, 0.5) ? 'pie' : 'feather';
    world.pickups.push(spawnPickup(world, world.nextSpawnX, kind));
  }
  const density = Math.min(1, distanceMetres(world) / WIN_DISTANCE_M);
  // Early on the gaps are roomier (about 1.5 s between hazards at start
  // speed); they tighten to the base values as the run gets faster.
  const gap = range(
    world.rng,
    HAZARD_MIN_GAP + (1 - density) * EARLY_GAP_BONUS,
    HAZARD_MAX_GAP - density * 150,
  );
  world.nextSpawnX += gap;
}

export function startRun(world) {
  const fresh = createWorld(world.seed);
  fresh.mode = 'playing';
  fresh.muted = world.muted;
  Object.assign(world, fresh);
  world.events.push('start');
}

export function jumpTurkey(world) {
  if (world.mode !== 'playing' || !world.onGround) return false;
  world.turkeyVy = -JUMP_SPEED;
  world.onGround = false;
  world.slideTimer = 0;
  world.events.push('jump');
  return true;
}

export function slideTurkey(world) {
  if (world.mode !== 'playing' || !world.onGround) return false;
  world.slideTimer = SLIDE_SECONDS;
  world.events.push('slide');
  return true;
}

// Dash: a short burst of speed that shoves the farmer back. Costs nothing
// but a cooldown, so the choice is when — a lunge, a knife rain, or a
// long empty stretch where the metres matter more than the gap.
export function dashTurkey(world) {
  if (world.mode !== 'playing' || world.dashCooldown > 0) return false;
  world.dashTimer = DASH_SECONDS;
  world.dashCooldown = DASH_COOLDOWN_SECONDS;
  world.farmerGap = Math.min(420, world.farmerGap + DASH_FARMER_PUSH);
  world.events.push('dash');
  return true;
}

function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 1 });
}

function hitTurkey(world, hazard) {
  if (world.stunTimer > 0 || hazard.hit) return;
  hazard.hit = true;
  world.lives -= 1;
  world.combo = 0;
  world.farmerGap -= FARMER_HIT_CLOSE;
  world.stunTimer = HIT_STUN_SECONDS;
  world.flashTimer = 0.35;
  world.events.push('hit');
  addPopup(world, TURKEY_X + 40, world.turkeyY - 10, '-1 LIFE!', '#ff5a4d');
  if (world.lives <= 0) {
    world.mode = 'caught';
    world.message = 'OUT OF LIVES';
    world.events.push('caught');
  }
}

function collectPickup(world, pickup) {
  pickup.taken = true;
  if (pickup.kind === 'corn') {
    // Corn chains into a combo: each kernel without a hit in between is
    // worth more, up to x5 — the reason to risk a tight line of corn.
    world.combo = Math.min(COMBO_MAX, world.combo + 1);
    const points = CORN_POINTS * world.combo;
    world.corn += 1;
    world.score += points;
    world.farmerGap = Math.min(420, world.farmerGap + FARMER_CORN_PUSH);
    world.events.push('corn');
    addPopup(
      world,
      pickup.x,
      pickup.y - 14,
      world.combo > 1 ? `+${points}  x${world.combo}` : `+${points}`,
      '#ffd23e',
    );
  } else if (pickup.kind === 'pie') {
    world.score += PIE_POINTS;
    world.farmerGap = Math.min(420, world.farmerGap + FARMER_CORN_PUSH);
    world.events.push('pie');
    addPopup(world, pickup.x, pickup.y - 14, `+${PIE_POINTS} PIE!`, '#ff9d2e');
  } else {
    world.lives = Math.min(MAX_LIVES, world.lives + 1);
    world.score += FEATHER_POINTS;
    world.farmerGap = Math.min(420, world.farmerGap + FARMER_FEATHER_PUSH);
    world.events.push('feather');
    addPopup(world, pickup.x, pickup.y - 14, '+1 LIFE!', '#ffcf4d');
  }
}

export function updateWorld(world, dt) {
  world.time += dt;
  if (world.mode !== 'playing') {
    // Idle animation on the title screen keeps the turkey alive.
    world.runPhase += dt * 6;
    for (const p of world.popups) p.life -= dt * 1.4;
    world.popups = world.popups.filter((p) => p.life > 0);
    return;
  }

  world.speed = Math.min(
    MAX_SPEED,
    BASE_SPEED + distanceMetres(world) * SPEED_RAMP,
  );
  // A dash is a burst on top of the run speed, not a new base speed.
  const move = world.speed * dt * (world.dashTimer > 0 ? DASH_SPEED_MULT : 1);
  world.distancePx += move;
  world.score += move * 0.06;
  world.runPhase += dt * (6 + world.speed / 90);

  // New stage? The banner announces it and the world gets harder.
  const stage = stageForDistance(distanceMetres(world));
  if (stage.index !== world.stageIndex) {
    world.stageIndex = stage.index;
    world.stageBannerTimer = 2.2;
    world.events.push('stage');
  }

  // Turkey vertical physics.
  if (!world.onGround) {
    world.turkeyVy += GRAVITY * dt;
    world.turkeyY += world.turkeyVy * dt;
    if (world.turkeyY >= GROUND_Y - TURKEY_H) {
      world.turkeyY = GROUND_Y - TURKEY_H;
      world.turkeyVy = 0;
      world.onGround = true;
      world.events.push('land');
      for (let i = 0; i < 6; i++) {
        world.dust.push({
          x: TURKEY_X + 20 + world.rng() * 60,
          y: GROUND_Y - 4,
          vx: -40 - world.rng() * 60,
          vy: -20 - world.rng() * 30,
          life: 0.5,
          size: 5 + world.rng() * 7,
        });
      }
    }
  }
  if (world.slideTimer > 0) world.slideTimer -= dt;
  if (world.stunTimer > 0) world.stunTimer -= dt;
  if (world.flashTimer > 0) world.flashTimer -= dt;
  if (world.dashTimer > 0) world.dashTimer -= dt;
  if (world.dashCooldown > 0) world.dashCooldown -= dt;
  if (world.stageBannerTimer > 0) world.stageBannerTimer -= dt;

  // The farmer never stops: he drifts closer unless corn pushes him back.
  world.farmerGap -= FARMER_DRIFT_PER_SECOND * dt;
  if (world.farmerGap <= FARMER_CATCH_GAP) {
    world.mode = 'caught';
    world.message = 'THE FARMER GOT YOU';
    world.events.push('caught');
    return;
  }

  // Cornered: when he gets close the farmer winds up and lunges. The
  // windup is the tell — dash away or grab corn before he springs.
  if (world.lungeCooldown > 0) world.lungeCooldown -= dt;
  if (world.lungePhase === 'idle') {
    if (
      world.farmerGap < LUNGE_MIN_GAP + 40 &&
      world.farmerGap > FARMER_CATCH_GAP + 12 &&
      world.lungeCooldown <= 0
    ) {
      world.lungePhase = 'windup';
      world.lungeTimer = LUNGE_WINDUP_SECONDS;
      world.events.push('lunge-warn');
    }
  } else if (world.lungePhase === 'windup') {
    world.lungeTimer -= dt;
    if (world.lungeTimer <= 0) {
      world.lungePhase = 'lunging';
      world.lungeTimer = LUNGE_SECONDS;
    }
  } else {
    world.lungeTimer -= dt;
    world.farmerGap -= LUNGE_CLOSE_PER_SECOND * dt;
    if (world.lungeTimer <= 0) {
      world.lungePhase = 'idle';
      world.lungeCooldown = LUNGE_COOLDOWN_SECONDS;
    }
    if (world.farmerGap <= FARMER_CATCH_GAP) {
      world.mode = 'caught';
      world.message = 'THE FARMER GOT YOU';
      world.events.push('caught');
      return;
    }
  }

  // Spawn ahead, scroll everything left.
  world.nextSpawnX -= move;
  maybeSpawn(world);
  for (const h of world.hazards) {
    h.x -= move;
    if (h.kind === 'knife') {
      if (!h.falling) {
        h.warn -= dt;
        if (h.warn <= 0) h.falling = true;
      } else if (!h.landed) {
        h.y += (h.fallSpeed || KNIFE_FALL_SPEED) * dt;
        if (h.y >= h.groundY) {
          h.y = h.groundY;
          h.landed = true;
          world.events.push('knife-land');
        }
      }
    }
  }
  for (const p of world.pickups) {
    p.x -= move;
    p.bob += dt * 5;
  }
  world.hazards = world.hazards.filter((h) => h.x > -220);
  world.pickups = world.pickups.filter((p) => p.x > -120 && !p.taken);

  // Dust puffs while running on the ground.
  if (world.onGround && chance(world.rng, 0.35)) {
    world.dust.push({
      x: TURKEY_X + 8,
      y: GROUND_Y - 6,
      vx: -60 - world.rng() * 50,
      vy: -15 - world.rng() * 25,
      life: 0.45,
      size: 4 + world.rng() * 6,
    });
  }
  for (const d of world.dust) {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.life -= dt;
  }
  world.dust = world.dust.filter((d) => d.life > 0);
  for (const p of world.popups) {
    p.y -= 34 * dt;
    p.life -= dt * 1.2;
  }
  world.popups = world.popups.filter((p) => p.life > 0);

  // Collisions.
  const box = turkeyBox(world);
  for (const h of world.hazards) {
    if (h.hit || h.x > TURKEY_X + TURKEY_W + 10 || h.x + h.w < TURKEY_X - 10) continue;
    if (h.kind === 'knife' && !h.landed) continue;
    if (h.kind === 'fence') {
      // A fence is only safe while sliding low under its rails.
      if (world.slideTimer > 0) continue;
      if (boxesOverlap(box, { x: h.x, y: h.y, w: h.w, h: 46 })) hitTurkey(world, h);
      continue;
    }
    if (h.kind === 'haystack') {
      // A haystack is a choice, not just a wall: slide into it and Tom
      // hides — the farmer loses the trail and falls back. Run into it
      // standing up and it hurts like a bale.
      if (!boxesOverlap(box, h)) continue;
      if (world.slideTimer > 0) {
        h.hit = true;
        world.farmerGap = Math.min(420, world.farmerGap + HIDE_FARMER_PUSH);
        world.events.push('hide');
        addPopup(world, TURKEY_X + 40, world.turkeyY - 10, 'HIDDEN!', '#7ed957');
      } else {
        hitTurkey(world, h);
      }
      continue;
    }
    if (boxesOverlap(box, h)) hitTurkey(world, h);
  }
  for (const p of world.pickups) {
    if (p.taken) continue;
    const bobY = p.y + Math.sin(p.bob) * 6;
    if (boxesOverlap(box, { x: p.x, y: bobY, w: p.w, h: p.h })) {
      collectPickup(world, p);
    }
  }

  // Win: reach the forest at the end of the farm.
  if (distanceMetres(world) >= WIN_DISTANCE_M) {
    world.mode = 'escaped';
    world.message = 'YOU MADE IT TO THE FOREST';
    world.score += 500;
    world.events.push('escaped');
  }
}
