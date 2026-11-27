// Turkey Run — Thanksgiving Escape: deterministic screenshot states.
// ?shot=title|play|chase|end&seed=1 puts the game into a fixed, readable
// scene so screenshots are real renders of the game's own code and can be
// retaken byte-for-byte. Nothing here is used by normal play.

import { GROUND_Y, TURKEY_H } from './config.js';
import { spawnHazard, spawnPickup } from './world.js';

export function applyShot(world, shot, seed) {
  if (shot === 'title') {
    world.mode = 'title';
    world.time = 2;
    return;
  }
  // Freeze live spawning while a shot is staged: the capture waits a few
  // hundred ms for frames to render, and random spawns during that wait
  // would drift hazards across the frame and wreck the composition.
  world.nextSpawnX = 99999;
  if (shot === 'play') {
    world.mode = 'playing';
    world.time = 6;
    world.distancePx = 9200;
    world.score = 640;
    world.corn = 7;
    world.lives = 3;
    world.speed = 430;
    world.farmerGap = 150;
    world.runPhase = 2.4;
    // Oven sits clear of the barn (which spans ~440–680 at this scroll).
    world.hazards.push(spawnHazard(world, 1000, 'oven'));
    world.hazards.push(spawnHazard(world, 1150, 'bale'));
    world.pickups.push(spawnPickup(world, 760, 'corn'));
    world.pickups.push(spawnPickup(world, 822, 'corn'));
    world.pickups.push(spawnPickup(world, 980, 'feather'));
    world.dust.push({ x: 290, y: GROUND_Y - 6, vx: -70, vy: -20, life: 0.4, size: 8 });
    world.dust.push({ x: 320, y: GROUND_Y - 4, vx: -60, vy: -25, life: 0.3, size: 6 });
    return;
  }
  if (shot === 'chase') {
    world.mode = 'playing';
    world.time = 11;
    world.distancePx = 21400;
    world.score = 1480;
    world.corn = 12;
    world.lives = 2;
    world.speed = 560;
    world.farmerGap = 190;
    world.runPhase = 4.1;
    world.turkeyY = GROUND_Y - TURKEY_H - 120;
    world.onGround = false;
    world.turkeyVy = -300;
    // Knife warns just right of Tom, fence mid-frame, oven clear of both.
    world.hazards.push(spawnHazard(world, 760, 'knife'));
    world.hazards.push(spawnHazard(world, 920, 'fence'));
    world.hazards.push(spawnHazard(world, 1140, 'oven'));
    world.pickups.push(spawnPickup(world, 1080, 'corn'));
    world.pickups.push(spawnPickup(world, 1200, 'feather'));
    return;
  }
  if (shot === 'end') {
    world.mode = 'caught';
    world.message = 'THE FARMER GOT YOU';
    world.time = 4;
    world.distancePx = 27300;
    world.score = 1875;
    world.corn = 14;
    world.lives = 0;
    world.farmerGap = 30;
    world.turkeyY = GROUND_Y - TURKEY_H;
    return;
  }
  void seed;
}
