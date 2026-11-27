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
    const oven = spawnHazard(world, 780);
    oven.kind = 'oven';
    oven.y = GROUND_Y - 86;
    oven.w = 96;
    oven.h = 86;
    world.hazards.push(oven);
    const bale = spawnHazard(world, 1080);
    bale.kind = 'bale';
    bale.y = GROUND_Y - 78;
    bale.w = 84;
    bale.h = 78;
    world.hazards.push(bale);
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
    const knife = spawnHazard(world, 640);
    knife.kind = 'knife';
    knife.warn = 0.9;
    knife.falling = false;
    knife.y = -90;
    world.hazards.push(knife);
    const oven = spawnHazard(world, 1020);
    oven.kind = 'oven';
    oven.y = GROUND_Y - 86;
    oven.w = 96;
    oven.h = 86;
    world.hazards.push(oven);
    const fence = spawnHazard(world, 780);
    fence.kind = 'fence';
    fence.y = GROUND_Y - 118;
    fence.w = 46;
    fence.h = 118;
    world.hazards.push(fence);
    world.pickups.push(spawnPickup(world, 880, 'corn'));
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
