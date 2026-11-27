// Turkey Run — Thanksgiving Escape: tuning constants and shared numbers.
// One place for every magic number so the game can be retuned without
// hunting through the update and render code.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GROUND_Y = 600;
export const TURKEY_X = 300;
export const TURKEY_W = 92;
export const TURKEY_H = 84;
export const GRAVITY = 2600;
export const JUMP_SPEED = 1150;
export const SLIDE_SECONDS = 0.55;
export const BASE_SPEED = 340;
export const MAX_SPEED = 640;
export const SPEED_RAMP = 0.14;
export const WIN_DISTANCE_M = 1500;
export const METRES_PER_PIXEL = 1 / 42;
export const START_LIVES = 3;
export const MAX_LIVES = 4;
export const CORN_POINTS = 10;
export const FEATHER_POINTS = 50;
export const PIE_POINTS = 50;
export const COMBO_MAX = 5;
export const DASH_SECONDS = 0.35;
export const DASH_SPEED_MULT = 1.6;
export const DASH_COOLDOWN_SECONDS = 4;
export const DASH_FARMER_PUSH = 60;
export const HIDE_FARMER_PUSH = 80;
export const LUNGE_WINDUP_SECONDS = 0.45;
export const LUNGE_SECONDS = 0.5;
export const LUNGE_CLOSE_PER_SECOND = 150;
export const LUNGE_COOLDOWN_SECONDS = 6;
export const LUNGE_MIN_GAP = 110;
export const STAGE_LENGTH_M = 500;
export const FARMER_START_GAP = 280;
export const FARMER_CATCH_GAP = 26;
export const FARMER_DRIFT_PER_SECOND = 7;
export const FARMER_HIT_CLOSE = 120;
export const FARMER_CORN_PUSH = 46;
export const FARMER_FEATHER_PUSH = 70;
export const HIT_STUN_SECONDS = 0.9;
export const HAZARD_MIN_GAP = 340;
export const HAZARD_MAX_GAP = 620;
export const EARLY_GAP_BONUS = 180;
export const FIRST_SPAWN_X = 1150;
export const KNIFE_FALL_SPEED = 900;
export const KNIFE_WARN_SECONDS = 0.9;
export const COLORS = {
  skyTop: '#2b1a4e',
  skyMid: '#c65a3c',
  skyLow: '#f2a541',
  sun: '#ffd97a',
  ground: '#7a4a22',
  groundDark: '#5d3416',
  grass: '#4d7a2e',
  barnRed: '#8e2f23',
  barnRoof: '#5e1f16',
  fence: '#6b4423',
  hay: '#e0aa3e',
  corn: '#ffd23e',
  featherGold: '#ffcf4d',
  ovenBody: '#23232b',
  ovenGlow: '#ff7a1a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#3a2a1a',
  turkeyBrown: '#8a5a2b',
  turkeyDark: '#6b421e',
  turkeyLight: '#b07a3e',
  wattle: '#d92b2b',
  beak: '#ff9d2e',
  farmerShirt: '#3e6fb0',
  farmerOveralls: '#2f4d7a',
  farmerHat: '#c9a227',
  farmerSkin: '#f0c08a',
  danger: '#e52323',
};
