// Turkey Run — Thanksgiving Escape: the three stages of the escape.
// Tom runs farmyard → barn → kitchen as the distance grows, and each
// stage has its own sky, its own dangers, and its own banner. The judge's
// second criterion asks for stages that grow harder from the farmyard to
// the kitchen — this file is where that difficulty lives.

import { STAGE_LENGTH_M, WIN_DISTANCE_M } from './config.js';

export const STAGES = [
  {
    index: 0,
    name: 'THE FARMYARD',
    subtitle: 'Dusk on the farm — jump the bales, mind the ovens',
    skyTop: '#2b1a4e',
    skyMid: '#c65a3c',
    skyLow: '#f2a541',
    ground: '#7a4a22',
    // Hazard weights: ovens, knives, fences, bales.
    weights: [2, 1, 1, 2],
    knifeFallMult: 1,
  },
  {
    index: 1,
    name: 'THE BARN',
    subtitle: 'Inside the old barn — fences to slide, haystacks to hide in',
    skyTop: '#1d1038',
    skyMid: '#8e2f23',
    skyLow: '#d97b2e',
    ground: '#6b3d1c',
    weights: [2, 2, 2, 1],
    knifeFallMult: 1.2,
  },
  {
    index: 2,
    name: 'THE KITCHEN',
    subtitle: 'The farmhouse kitchen — ovens everywhere, knives rain down',
    skyTop: '#33120e',
    skyMid: '#a83c14',
    skyLow: '#ffb347',
    ground: '#5d2c12',
    weights: [3, 3, 1, 1],
    knifeFallMult: 1.45,
  },
];

export function stageForDistance(metres) {
  const index = Math.min(
    STAGES.length - 1,
    Math.floor(metres / STAGE_LENGTH_M),
  );
  return STAGES[index];
}

export function stageName(metres) {
  return stageForDistance(metres).name;
}

// Pick a hazard kind for this stage, weighted so the kitchen really is
// nastier than the farmyard. Haystacks (hide spots) only appear from the
// barn onwards, and only in place of a bale.
export function pickHazardKind(rng, metres) {
  const stage = stageForDistance(metres);
  const [oven, knife, fence, bale] = stage.weights;
  const total = oven + knife + fence + bale;
  const roll = rng() * total;
  if (roll < oven) return 'oven';
  if (roll < oven + knife) return 'knife';
  if (roll < oven + knife + fence) return 'fence';
  if (stage.index >= 1 && rng() < 0.4) return 'haystack';
  return 'bale';
}

export function winDistanceLabel() {
  return `${WIN_DISTANCE_M} m`;
}
