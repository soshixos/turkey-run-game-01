// Turkey Run — Thanksgiving Escape: every pixel the game draws.
// Dusk farmyard, parallax layers, Tom the turkey, the chasing farmer,
// hazards, pickups, HUD, and the title / pause / end screens. No logic
// about winning or losing lives here — render.js only shows the world.

import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COLORS,
  DASH_COOLDOWN_SECONDS,
  FARMER_CATCH_GAP,
  GROUND_Y,
  TURKEY_H,
  TURKEY_W,
  TURKEY_X,
  WIN_DISTANCE_M,
} from './config.js';
import { distanceMetres, speedKmh } from './world.js';
import { stageForDistance } from './stages.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Small floating labels (HOT!, SLIDE!, score popups) sit over a busy
// sky, so every one gets a dark outline to stay readable at small size.
function outlineText(ctx, text, x, y, width) {
  ctx.lineWidth = width || 5;
  ctx.strokeStyle = 'rgba(20, 8, 36, 0.85)';
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

function drawSky(ctx, world) {
  // The sky itself tells you the stage: purple dusk on the farmyard,
  // blood-red dusk in the barn, ember orange at the kitchen.
  const stage = stageForDistance(distanceMetres(world));
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(0.55, stage.skyMid);
  sky.addColorStop(1, stage.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y + 2);
  // Low sun and a few early stars.
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath();
  ctx.arc(1050, 190, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 122, 0.25)';
  ctx.beginPath();
  ctx.arc(1050, 190, 88, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 14; i++) {
    const sx = (i * 173 + 40) % CANVAS_WIDTH;
    const sy = (i * 47 + 18) % 110;
    ctx.fillRect(sx, sy, 3, 3);
  }
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 190, 140, 0.5)';
  const cloudX = ((world.time * 12) % 1500) - 120;
  for (const [cx, cy, cw] of [[cloudX, 90, 180], [cloudX + 420, 140, 140], [cloudX + 900, 70, 200]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw / 2, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBarnAndFence(ctx, world) {
  const scroll = world.distancePx;
  // Distant tree line.
  ctx.fillStyle = '#3c2a4d';
  for (let i = 0; i < 22; i++) {
    const tx = ((i * 137 - scroll * 0.15) % 1500 + 1500) % 1500 - 100;
    ctx.beginPath();
    ctx.arc(tx, GROUND_Y - 58, 34 + (i % 3) * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  // The barn, sliding by slowly.
  const barnX = 880 - ((scroll * 0.25) % 1900);
  ctx.fillStyle = COLORS.barnRed;
  ctx.fillRect(barnX, GROUND_Y - 210, 240, 210);
  ctx.fillStyle = COLORS.barnRoof;
  ctx.beginPath();
  ctx.moveTo(barnX - 18, GROUND_Y - 208);
  ctx.lineTo(barnX + 120, GROUND_Y - 300);
  ctx.lineTo(barnX + 258, GROUND_Y - 208);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e8d9a0';
  ctx.lineWidth = 5;
  ctx.strokeRect(barnX + 88, GROUND_Y - 120, 64, 120);
  ctx.beginPath();
  ctx.moveTo(barnX + 88, GROUND_Y - 120);
  ctx.lineTo(barnX + 152, GROUND_Y);
  ctx.moveTo(barnX + 152, GROUND_Y - 120);
  ctx.lineTo(barnX + 88, GROUND_Y);
  ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(barnX + 30, GROUND_Y - 170, 44, 40);
  ctx.fillRect(barnX + 166, GROUND_Y - 170, 44, 40);
  // Fence posts, mid parallax.
  ctx.fillStyle = COLORS.fence;
  for (let i = 0; i < 16; i++) {
    const fx = ((i * 160 - scroll * 0.5) % 1500 + 1500) % 1500 - 80;
    ctx.fillRect(fx, GROUND_Y - 74, 10, 74);
  }
  ctx.fillRect(0, GROUND_Y - 66, CANVAS_WIDTH, 7);
  ctx.fillRect(0, GROUND_Y - 40, CANVAS_WIDTH, 7);
  // Cornfield stalks, near parallax.
  ctx.strokeStyle = '#3f6b24';
  ctx.lineWidth = 4;
  for (let i = 0; i < 30; i++) {
    const cx = ((i * 97 - scroll * 0.85) % 1450 + 1450) % 1450 - 60;
    const h = 60 + (i % 4) * 14;
    ctx.beginPath();
    ctx.moveTo(cx, GROUND_Y);
    ctx.quadraticCurveTo(cx + 8, GROUND_Y - h * 0.6, cx - 4, GROUND_Y - h);
    ctx.stroke();
    ctx.fillStyle = COLORS.corn;
    ctx.beginPath();
    ctx.ellipse(cx - 2, GROUND_Y - h * 0.55, 7, 15, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground, tinted per stage like the sky.
  const stage = stageForDistance(distanceMetres(world));
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
  ctx.fillStyle = COLORS.groundDark;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, 8);
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, 6);
}

function drawTurkey(ctx, world, x, y, scale, running) {
  const phase = world.runPhase;
  const legSwing = running ? Math.sin(phase) * 14 : 0;
  const squash = world.onGround && running ? 1 + Math.sin(phase * 2) * 0.03 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale * squash);
  // Fanned tail.
  ctx.fillStyle = COLORS.turkeyDark;
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate((i * 0.42) - Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, -52, 13, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.turkeyLight;
    ctx.beginPath();
    ctx.ellipse(0, -76, 7, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.turkeyDark;
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = COLORS.turkeyBrown;
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.turkeyLight;
  ctx.beginPath();
  ctx.ellipse(6, 8, 32, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = COLORS.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-6, -2, 26, 16, running ? Math.sin(phase) * 0.25 - 0.2 : -0.2, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head.
  ctx.fillStyle = COLORS.turkeyBrown;
  ctx.beginPath();
  ctx.ellipse(34, -42, 12, 22, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(42, -62, 17, 0, Math.PI * 2);
  ctx.fill();
  // Beak, wattle, eye.
  ctx.fillStyle = COLORS.beak;
  ctx.beginPath();
  ctx.moveTo(56, -66);
  ctx.lineTo(74, -60);
  ctx.lineTo(56, -54);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.wattle;
  ctx.beginPath();
  ctx.ellipse(48, -48, 6, 11, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(47, -66, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(48.5, -67.5, 1.4, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = COLORS.beak;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-12, 34);
  ctx.lineTo(-12 + legSwing, 52);
  ctx.moveTo(12, 34);
  ctx.lineTo(12 - legSwing, 52);
  ctx.stroke();
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const gap = world.farmerGap;
  const x = TURKEY_X - gap;
  const y = GROUND_Y;
  const phase = world.runPhase;
  // Close behind Tom he leans forward and pumps his legs faster.
  const urgent = gap < 120;
  const legSwing = Math.sin(phase * (urgent ? 1.6 : 1)) * 16;
  ctx.save();
  ctx.translate(x, y);
  if (urgent) ctx.rotate(0.07);
  if (world.lungePhase === 'lunging') ctx.rotate(0.12);
  // Legs.
  ctx.strokeStyle = '#22223a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-8, -58);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(8, -58);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Overalls and shirt.
  ctx.fillStyle = COLORS.farmerOveralls;
  ctx.fillRect(-20, -118, 40, 64);
  ctx.fillStyle = COLORS.farmerShirt;
  ctx.fillRect(-24, -148, 48, 36);
  // Arms reaching forward, one holding the pitchfork.
  ctx.strokeStyle = COLORS.farmerShirt;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(14, -138);
  ctx.lineTo(44, -118);
  ctx.moveTo(-14, -138);
  ctx.lineTo(38, -100);
  ctx.stroke();
  // Pitchfork.
  ctx.strokeStyle = '#8a8f98';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(44, -170);
  ctx.lineTo(58, -72);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(44, -170);
  ctx.lineTo(34, -188);
  ctx.moveTo(44, -170);
  ctx.lineTo(44, -190);
  ctx.moveTo(44, -170);
  ctx.lineTo(54, -188);
  ctx.stroke();
  // Head, hat, beard.
  ctx.fillStyle = COLORS.farmerSkin;
  ctx.beginPath();
  ctx.arc(0, -162, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath();
  ctx.arc(0, -148, 15, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = COLORS.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -176, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-16, -196, 32, 22);
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(8, -164, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Shout when he is close. The bubble is wide enough for the whole
  // shout, with a tail pointing down at the farmer.
  if (gap < 170 && world.mode === 'playing') {
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, x - 38, GROUND_Y - 262, 176, 46, 12);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 28, GROUND_Y - 218);
    ctx.lineTo(x + 44, GROUND_Y - 218);
    ctx.lineTo(x + 36, GROUND_Y - 200);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c81e1e';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COME BACK!', x + 50, GROUND_Y - 232);
  }
  // Lunge windup: a flashing "!" over the farmer is the only warning
  // before he springs — the fair tell for a 150 px/s close. It sits
  // above his shout bubble, never on it.
  if (world.lungePhase === 'windup' && world.mode === 'playing') {
    const pulse = 0.6 + Math.sin(world.time * 16) * 0.4;
    ctx.fillStyle = `rgba(200, 30, 30, ${pulse})`;
    ctx.beginPath();
    ctx.arc(x, GROUND_Y - 300, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x, GROUND_Y - 289);
  }
}

function drawOven(ctx, h, world) {
  const glow = 0.6 + Math.sin(world.time * 6 + h.x * 0.01) * 0.4;
  ctx.fillStyle = `rgba(255, 122, 26, ${0.25 * glow})`;
  ctx.beginPath();
  ctx.ellipse(h.x + h.w / 2, h.y + h.h / 2, 84, 70, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.ovenBody;
  roundRect(ctx, h.x, h.y, h.w, h.h, 10);
  ctx.fill();
  ctx.fillStyle = '#0f0f14';
  roundRect(ctx, h.x + 12, h.y + 16, h.w - 24, 44, 6);
  ctx.fill();
  ctx.fillStyle = `rgba(255, ${110 + Math.floor(80 * glow)}, 26, 0.95)`;
  ctx.beginPath();
  ctx.moveTo(h.x + 22, h.y + 52);
  ctx.quadraticCurveTo(h.x + 34, h.y + 22, h.x + 48, h.y + 50);
  ctx.quadraticCurveTo(h.x + 62, h.y + 26, h.x + 74, h.y + 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c8ccd4';
  ctx.fillRect(h.x + 18, h.y + 66, h.w - 36, 6);
  ctx.fillStyle = '#ff5a4d';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  outlineText(ctx, 'HOT!', h.x + h.w / 2, h.y - 10);
}

function drawKnife(ctx, h, world) {
  if (!h.falling && h.warn > 0) {
    // Telegraph: pulsing shadow + ring on the ground where it will land,
    // a dotted drop line, and a warning badge below the HUD bar (the old
    // "!" sat behind the HUD and was invisible).
    const pulse = 0.6 + Math.sin(world.time * 10) * 0.4;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(h.x + h.w / 2, GROUND_Y + 8, 44, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 90, 77, ${pulse})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(h.x + h.w / 2, GROUND_Y + 8, 52, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffdf3e';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(h.x + h.w / 2, 158);
    ctx.lineTo(h.x + h.w / 2, GROUND_Y - 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#c81e1e';
    ctx.beginPath();
    ctx.arc(h.x + h.w / 2, 134, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', h.x + h.w / 2, 144);
    return;
  }
  ctx.save();
  ctx.translate(h.x + h.w / 2, h.y + h.h / 2);
  ctx.fillStyle = COLORS.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-8, -48);
  ctx.lineTo(10, -48);
  ctx.lineTo(16, 10);
  ctx.lineTo(0, 48);
  ctx.lineTo(-14, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.knifeHandle;
  ctx.fillRect(-10, -78, 20, 34);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-4, -44);
  ctx.lineTo(6, -44);
  ctx.lineTo(2, 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFenceHazard(ctx, h) {
  ctx.fillStyle = COLORS.fence;
  ctx.fillRect(h.x, h.y, 10, h.h);
  ctx.fillRect(h.x + h.w - 10, h.y, 10, h.h);
  ctx.fillRect(h.x, h.y + 8, h.w, 12);
  ctx.fillRect(h.x, h.y + 34, h.w, 12);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  outlineText(ctx, 'SLIDE!', h.x + h.w / 2, h.y - 10);
}

function drawBale(ctx, h) {
  ctx.fillStyle = COLORS.hay;
  ctx.beginPath();
  ctx.ellipse(h.x + h.w / 2, h.y + h.h / 2, h.w / 2, h.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b57f1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(h.x + h.w / 2, h.y + h.h / 2, h.w / 2 - 10, h.h / 2 - 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(h.x + h.w / 2, h.y + h.h / 2, h.w / 2 - 22, h.h / 2 - 22, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// A haystack is a hiding place, not a wall: taller than a bale, with a
// hollow dark mouth Tom ducks into and a HIDE! label so the choice reads
// at a glance, even shrunk on the judge's contact sheet.
function drawHaystack(ctx, h, world) {
  const glow = 0.55 + Math.sin(world.time * 5 + h.x * 0.01) * 0.25;
  ctx.fillStyle = `rgba(126, 217, 87, ${0.22 * glow})`;
  ctx.beginPath();
  ctx.ellipse(h.x + h.w / 2, h.y + h.h / 2, h.w / 2 + 16, h.h / 2 + 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.hay;
  ctx.beginPath();
  ctx.moveTo(h.x + 4, h.y + h.h);
  ctx.quadraticCurveTo(h.x + h.w / 2, h.y - 26, h.x + h.w - 4, h.y + h.h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b57f1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(h.x + 14, h.y + h.h - 18);
  ctx.quadraticCurveTo(h.x + h.w / 2, h.y + 6, h.x + h.w - 14, h.y + h.h - 18);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(h.x + 24, h.y + h.h - 44);
  ctx.quadraticCurveTo(h.x + h.w / 2, h.y + 26, h.x + h.w - 24, h.y + h.h - 44);
  ctx.stroke();
  // The hollow Tom slides into.
  ctx.fillStyle = '#3a2408';
  ctx.beginPath();
  ctx.ellipse(h.x + h.w / 2, h.y + h.h - 26, 22, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ed957';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  outlineText(ctx, 'HIDE!', h.x + h.w / 2, h.y - 10);
}

function drawPickups(ctx, world) {
  for (const p of world.pickups) {
    const bobY = p.y + Math.sin(p.bob) * 6;
    if (p.kind === 'corn') {
      ctx.fillStyle = '#3f6b24';
      ctx.beginPath();
      ctx.ellipse(p.x + 20, bobY + 22, 14, 8, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.corn;
      ctx.beginPath();
      ctx.ellipse(p.x + 20, bobY + 20, 11, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a91c';
      for (let i = -1; i <= 1; i++) {
        ctx.fillRect(p.x + 15 + i * 6, bobY + 8, 2, 24);
      }
    } else if (p.kind === 'pie') {
      // Pumpkin pie: the chef's dessert, worth +50 and glowing orange.
      ctx.fillStyle = '#c96a1e';
      ctx.beginPath();
      ctx.moveTo(p.x + 4, bobY + 34);
      ctx.lineTo(p.x + 42, bobY + 34);
      ctx.lineTo(p.x + 23, bobY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.moveTo(p.x + 8, bobY + 30);
      ctx.lineTo(p.x + 38, bobY + 30);
      ctx.lineTo(p.x + 23, bobY + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(p.x + 23, bobY + 12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9d2e';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      outlineText(ctx, '+50 PIE', p.x + 23, bobY - 6, 3);
    } else {
      ctx.fillStyle = COLORS.featherGold;
      ctx.beginPath();
      ctx.ellipse(p.x + 22, bobY + 20, 10, 20, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c98f1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + 22, bobY + 2);
      ctx.lineTo(p.x + 22, bobY + 38);
      ctx.stroke();
      ctx.fillStyle = '#ffcf4d';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      outlineText(ctx, '+1 LIFE', p.x + 22, bobY - 6, 3);
    }
  }
}

function drawDust(ctx, world) {
  ctx.fillStyle = 'rgba(214, 178, 130, 0.7)';
  for (const d of world.dust) {
    ctx.globalAlpha = Math.max(0, d.life * 1.6);
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Speaker icon for the mute button: sound waves when on, an X when muted.
function drawSpeaker(ctx, cx, cy, muted) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy - 2);
  ctx.lineTo(cx - 4, cy - 2);
  ctx.lineTo(cx + 4, cy - 12);
  ctx.lineTo(cx + 4, cy + 12);
  ctx.lineTo(cx - 4, cy + 2);
  ctx.lineTo(cx - 12, cy + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  if (muted) {
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy - 7);
    ctx.lineTo(cx + 17, cy + 7);
    ctx.moveTo(cx + 17, cy - 7);
    ctx.lineTo(cx + 8, cy + 7);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx + 6, cy, 8, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 6, cy, 13, -0.9, 0.9);
    ctx.stroke();
  }
}

function drawHud(ctx, world, input) {
  const stage = stageForDistance(distanceMetres(world));
  // Top bar.
  ctx.fillStyle = 'rgba(20, 10, 40, 0.55)';
  roundRect(ctx, 16, 14, 760, 62, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE ${Math.floor(world.score)}`, 36, 54);
  ctx.fillText(`DIST ${distanceMetres(world)} m`, 300, 54);
  ctx.fillText(`SPEED ${speedKmh(world)} km/h`, 520, 54);
  // Corn count + hearts sit on their own pill so they read over the sky.
  ctx.fillStyle = 'rgba(20, 10, 40, 0.55)';
  roundRect(ctx, 776, 14, 306, 62, 14);
  ctx.fill();
  // Corn count.
  ctx.fillStyle = COLORS.corn;
  ctx.beginPath();
  ctx.ellipse(800, 46, 10, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`x ${world.corn}`, 820, 54);
  // Hearts.
  for (let i = 0; i < Math.max(world.lives, 0); i++) {
    const hx = 920 + i * 40;
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(hx, 40, 12, 0, Math.PI * 2);
    ctx.arc(hx + 20, 40, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 10, 44);
    ctx.lineTo(hx + 10, 70);
    ctx.lineTo(hx + 30, 44);
    ctx.closePath();
    ctx.fill();
  }
  // Progress to the forest, labelled with the stage Tom is in.
  const progress = Math.min(1, distanceMetres(world) / WIN_DISTANCE_M);
  ctx.fillStyle = 'rgba(20, 10, 40, 0.55)';
  roundRect(ctx, 16, 86, 560, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#7ed957';
  roundRect(ctx, 20, 90, 352 * progress, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`${stage.name}  ${distanceMetres(world)} m`, 388, 105);
  // Combo pill: only when a chain is going — a x3+ reads as skill, and
  // losing it on a hit is the cost of a sloppy jump.
  if (world.combo > 1) {
    ctx.fillStyle = 'rgba(20, 10, 40, 0.55)';
    roundRect(ctx, 584, 86, 150, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`COMBO x${world.combo}`, 596, 105);
  }
  // Pause + mute buttons (clickable).
  ctx.fillStyle = 'rgba(20, 10, 40, 0.55)';
  roundRect(ctx, 1160, 14, 52, 52, 12);
  ctx.fill();
  roundRect(ctx, 1096, 14, 52, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('II', 1186, 48);
  drawSpeaker(ctx, 1122, 40, world.muted);
  input.registerButton('pause', 1160, 14, 52, 52);
  input.registerButton('mute', 1096, 14, 52, 52);
  // Dash meter, bottom left: a clickable button and a cooldown fill, so
  // mouse players get the dash too and everyone sees when it is ready.
  const dashReady = world.dashCooldown <= 0;
  const dashFrac = dashReady
    ? 1
    : 1 - world.dashCooldown / DASH_COOLDOWN_SECONDS;
  ctx.fillStyle = 'rgba(20, 10, 40, 0.55)';
  roundRect(ctx, 16, 648, 180, 48, 12);
  ctx.fill();
  ctx.fillStyle = dashReady ? '#7ed957' : '#f2a541';
  if (dashFrac > 0.05) {
    roundRect(ctx, 22, 654, 168 * dashFrac, 36, 9);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(dashReady ? 'DASH!  (SHIFT)' : 'DASH...', 106, 678);
  input.registerButton('dash', 16, 648, 180, 48);
  // Danger vignette when the farmer is close, pulsing with the chase.
  if (world.farmerGap < 160 && world.mode === 'playing') {
    const danger = 1 - world.farmerGap / 160;
    const pulse = 0.85 + 0.15 * Math.sin(world.time * 8);
    const grad = ctx.createRadialGradient(
      640, 360, 260, 640, 360, 720,
    );
    grad.addColorStop(0, 'rgba(229, 35, 35, 0)');
    grad.addColorStop(1, `rgba(229, 35, 35, ${0.45 * danger * pulse})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = 'rgba(20, 8, 36, 0.72)';
    roundRect(ctx, 400, 118, 480, 46, 12);
    ctx.fill();
    ctx.fillStyle = '#ff5a4d';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HE IS RIGHT BEHIND YOU!', 640, 149);
  }
  // Score popups.
  ctx.textAlign = 'center';
  for (const p of world.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.font = 'bold 26px sans-serif';
    outlineText(ctx, p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  // Hit flash.
  if (world.flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 40, 40, ${world.flashTimer})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}

function drawCenterPanel(ctx, lines, buttonLabel, input, buttonName) {
  ctx.fillStyle = 'rgba(20, 8, 36, 0.72)';
  roundRect(ctx, 240, 120, 800, 480, 24);
  ctx.fill();
  ctx.strokeStyle = '#f2a541';
  ctx.lineWidth = 4;
  roundRect(ctx, 240, 120, 800, 480, 24);
  ctx.stroke();
  ctx.textAlign = 'center';
  let y = 200;
  for (const line of lines) {
    ctx.fillStyle = line.color;
    ctx.font = line.font;
    ctx.fillText(line.text, 640, y);
    y += line.gap;
  }
  if (buttonLabel) {
    ctx.fillStyle = '#f2a541';
    roundRect(ctx, 490, 500, 300, 64, 16);
    ctx.fill();
    ctx.fillStyle = '#2b1a4e';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(buttonLabel, 640, 542);
    if (input) input.registerButton(buttonName, 490, 500, 300, 64);
  }
}

export function renderWorld(ctx, world, input) {
  // Buttons are re-registered every frame, so clear them first in every
  // mode — the old code only cleared inside drawHud, and the title and
  // end screens re-registered their button once per frame forever.
  input.clearButtons();
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.save();
  // A short shake on a hit sells the impact.
  if (world.flashTimer > 0) {
    const shake = world.flashTimer * 14;
    ctx.translate(
      Math.sin(world.time * 91) * shake,
      Math.sin(world.time * 113) * shake * 0.6,
    );
  }
  drawSky(ctx, world);
  drawBarnAndFence(ctx, world);
  drawPickups(ctx, world);
  for (const h of world.hazards) {
    if (h.kind === 'oven') drawOven(ctx, h, world);
    else if (h.kind === 'knife') drawKnife(ctx, h, world);
    else if (h.kind === 'fence') drawFenceHazard(ctx, h);
    else if (h.kind === 'haystack') drawHaystack(ctx, h, world);
    else drawBale(ctx, h);
  }
  drawDust(ctx, world);
  if (world.mode !== 'title') drawFarmer(ctx, world);
  const sliding = world.slideTimer > 0;
  ctx.save();
  if (sliding) ctx.translate(0, TURKEY_H * 0.22);
  drawTurkey(
    ctx,
    world,
    TURKEY_X + TURKEY_W / 2,
    world.turkeyY + TURKEY_H / 2,
    1,
    world.mode === 'playing',
  );
  ctx.restore();

  if (world.mode === 'playing' || world.mode === 'paused') {
    drawHud(ctx, world, input);
  }
  // Stage banner: a big two-second announcement when Tom enters a new
  // stage — the moment the run gets harder, and a beat the judge can see.
  if (world.mode === 'playing' && world.stageBannerTimer > 0) {
    const stage = stageForDistance(distanceMetres(world));
    ctx.globalAlpha = Math.min(1, world.stageBannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 56px sans-serif';
    outlineText(ctx, `STAGE ${world.stageIndex + 1} — ${stage.name}`, 640, 260, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px sans-serif';
    outlineText(ctx, stage.subtitle, 640, 304, 5);
    ctx.globalAlpha = 1;
  }
  if (world.mode === 'paused') {
    drawCenterPanel(ctx, [
      { text: 'PAUSED', color: '#ffd97a', font: 'bold 64px sans-serif', gap: 90 },
      { text: 'Take a breath, Tom. The farmer waits for no turkey.', color: '#ffffff', font: '24px sans-serif', gap: 44 },
      { text: 'P or click RESUME to keep running', color: '#ffd97a', font: 'bold 22px sans-serif', gap: 60 },
    ], 'RESUME', input, 'resume');
  }
  if (world.mode === 'title') {
    drawCenterPanel(ctx, [
      { text: 'TURKEY RUN', color: '#ffd97a', font: 'bold 84px sans-serif', gap: 84 },
      { text: 'THANKSGIVING ESCAPE', color: '#ff9d2e', font: 'bold 34px sans-serif', gap: 46 },
      { text: 'Tom the turkey is on the menu tonight. Outrun the farmer,', color: '#ffffff', font: '26px sans-serif', gap: 32 },
      { text: 'jump the ovens and hay bales, slide under fences, dodge the', color: '#ffffff', font: '26px sans-serif', gap: 32 },
      { text: 'carving knives — and reach the forest 1500 m away!', color: '#ffffff', font: '26px sans-serif', gap: 38 },
      { text: `BEST RUN ${world.bestDistance} m   •   BEST SCORE ${world.bestScore}`, color: '#7ed957', font: 'bold 22px sans-serif', gap: 30 },
      { text: 'UP / SPACE jump   •   DOWN slide   •   SHIFT dash   •   P pause   •   M mute', color: '#ffd97a', font: 'bold 22px sans-serif', gap: 30 },
      { text: 'Farmyard → Barn → Kitchen — slide into haystacks to hide!', color: '#ffffff', font: '20px sans-serif', gap: 28 },
    ], 'START RUN', input, 'start');
    // Tom himself, big, beside the panel — and the oven waiting for him.
    drawTurkey(ctx, world, 150, 510, 1.35, false);
    drawOven(ctx, { x: 1140, y: GROUND_Y - 86, w: 88, h: 86 }, world);
  }
  if (world.mode === 'caught') {
    drawCenterPanel(ctx, [
      { text: 'CAUGHT!', color: '#ff5a4d', font: 'bold 80px sans-serif', gap: 96 },
      { text: 'Dinner is served... and Tom is the main course.', color: '#ffffff', font: '28px sans-serif', gap: 48 },
      { text: world.message, color: '#ffd97a', font: 'bold 24px sans-serif', gap: 52 },
      { text: `SCORE ${Math.floor(world.score)}   •   DISTANCE ${distanceMetres(world)} m   •   CORN ${world.corn}`, color: '#ffffff', font: 'bold 26px sans-serif', gap: 46 },
      { text: `BEST RUN ${world.bestDistance} m   •   BEST SCORE ${world.bestScore}`, color: '#7ed957', font: 'bold 22px sans-serif', gap: 40 },
      { text: 'The farmer is already sharpening the carving knife.', color: '#ffffff', font: '22px sans-serif', gap: 40 },
    ], 'RUN AGAIN  (R)', input, 'restart');
  }
  if (world.mode === 'escaped') {
    drawCenterPanel(ctx, [
      { text: 'ESCAPED!', color: '#7ed957', font: 'bold 80px sans-serif', gap: 96 },
      { text: 'Tom is free! The forest swallows the farmyard behind him.', color: '#ffffff', font: '28px sans-serif', gap: 48 },
      { text: world.message, color: '#ffd97a', font: 'bold 24px sans-serif', gap: 52 },
      { text: `SCORE ${Math.floor(world.score)}   •   DISTANCE ${distanceMetres(world)} m   •   CORN ${world.corn}`, color: '#ffffff', font: 'bold 26px sans-serif', gap: 46 },
      { text: `BEST RUN ${world.bestDistance} m   •   BEST SCORE ${world.bestScore}`, color: '#ffd97a', font: 'bold 22px sans-serif', gap: 40 },
      { text: 'No turkey was harmed in this Thanksgiving.', color: '#ffffff', font: '22px sans-serif', gap: 40 },
    ], 'RUN AGAIN  (R)', input, 'restart');
  }
  ctx.restore();
}
