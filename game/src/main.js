// Turkey Run — Thanksgiving Escape: the game loop and wiring.
// Owns the canvas, the animation frame, the WebAudio bleeps, and what
// each keyboard / mouse action means in each mode. The world model
// (world.js) decides the rules; this file only drives it and draws it.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { createInput } from './input.js';
import { renderWorld } from './render.js';
import { applyShot } from './shots.js';
import {
  createWorld,
  dashTurkey,
  jumpTurkey,
  recordBest,
  slideTurkey,
  startRun,
  updateWorld,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const world = createWorld(seed);

let audio = null;
function beep(freq, seconds, kind, when) {
  if (world.muted) return;
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = kind || 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, audio.currentTime + (when || 0));
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + (when || 0) + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start(audio.currentTime + (when || 0));
    osc.stop(audio.currentTime + (when || 0) + seconds);
  } catch {
    // No audio device or autoplay block: the game plays on silently.
  }
}

function playEventSound(event) {
  if (event === 'jump') beep(420, 0.12, 'square');
  if (event === 'land') beep(180, 0.06, 'triangle');
  if (event === 'corn') {
    beep(880, 0.08, 'sine');
    beep(1320, 0.1, 'sine', 0.07);
  }
  if (event === 'feather') {
    beep(660, 0.1, 'sine');
    beep(990, 0.1, 'sine', 0.08);
    beep(1320, 0.14, 'sine', 0.16);
  }
  if (event === 'hit') beep(110, 0.3, 'sawtooth');
  if (event === 'knife-land') beep(220, 0.08, 'square');
  if (event === 'dash') {
    beep(520, 0.08, 'square');
    beep(780, 0.1, 'square', 0.05);
  }
  if (event === 'hide') {
    beep(740, 0.08, 'sine');
    beep(988, 0.12, 'sine', 0.07);
  }
  if (event === 'pie') {
    beep(784, 0.09, 'sine');
    beep(1047, 0.12, 'sine', 0.07);
  }
  if (event === 'stage') {
    beep(659, 0.12, 'square');
    beep(880, 0.16, 'square', 0.1);
  }
  if (event === 'lunge-warn') beep(196, 0.15, 'sawtooth');
  if (event === 'caught') {
    beep(392, 0.2, 'triangle');
    beep(311, 0.2, 'triangle', 0.18);
    beep(233, 0.4, 'triangle', 0.36);
  }
  if (event === 'escaped') {
    beep(523, 0.15, 'sine');
    beep(659, 0.15, 'sine', 0.13);
    beep(784, 0.15, 'sine', 0.26);
    beep(1047, 0.3, 'sine', 0.39);
  }
}

function handleAction(action) {
  if (typeof action === 'string') {
    if (action === 'mute') {
      world.muted = !world.muted;
      return;
    }
    if (action === 'start') {
      if (world.mode === 'title') startRun(world);
      return;
    }
    if (action === 'restart') {
      if (world.mode === 'caught' || world.mode === 'escaped') startRun(world);
      return;
    }
    if (action === 'pause') {
      if (world.mode === 'playing') world.mode = 'paused';
      else if (world.mode === 'paused') world.mode = 'playing';
      return;
    }
    if (action === 'jump') {
      if (world.mode === 'title') startRun(world);
      else jumpTurkey(world);
      return;
    }
    if (action === 'slide') {
      slideTurkey(world);
    }
    if (action === 'dash') {
      dashTurkey(world);
    }
    return;
  }
  // Mouse click.
  if (action.type !== 'click') return;
  const button = input.buttonAt(action.x, action.y);
  if (button === 'start' && world.mode === 'title') {
    startRun(world);
    return;
  }
  if (button === 'restart' && (world.mode === 'caught' || world.mode === 'escaped')) {
    startRun(world);
    return;
  }
  if (button === 'resume' && world.mode === 'paused') {
    world.mode = 'playing';
    return;
  }
  if (button === 'pause' && world.mode === 'playing') {
    world.mode = 'paused';
    return;
  }
  if (button === 'mute') {
    world.muted = !world.muted;
    return;
  }
  if (button === 'dash' && world.mode === 'playing') {
    dashTurkey(world);
    return;
  }
  if (world.mode === 'title') {
    startRun(world);
    return;
  }
  if (world.mode === 'playing') jumpTurkey(world);
}

const input = createInput(canvas, handleAction);

// Debug handle for headless play-testing (read-only inspection of the run
// state); it changes nothing about how the game plays.
window.__turkeyWorld = world;

const shot = params.get('shot');
if (shot) applyShot(world, shot, seed);

let last = performance.now();
let lastMode = world.mode;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateWorld(world, dt);
  // A run just ended: bank the best distance and score before the end
  // screen paints them.
  if (
    (world.mode === 'caught' || world.mode === 'escaped') &&
    lastMode === 'playing'
  ) {
    recordBest(world);
  }
  lastMode = world.mode;
  for (const event of world.events.splice(0)) playEventSound(event);
  renderWorld(ctx, world, input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
