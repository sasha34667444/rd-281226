// Точка входа, игровой цикл и переключение сцен Hollow: Pre-classic (rd-281226)

import { World } from './world.js';
import { CaveScene } from './cave.js';
import { Player } from './player.js';
import { InputController } from './input.js';
import { Renderer } from './render.js';
import { createJoystickBaseSprite, createJoystickKnobSprite } from './textures/index.js';

const canvas = document.getElementById('gameCanvas');
const hudEl = document.getElementById('hud');
const statusTextEl = document.getElementById('statusText');
const loadingScreenEl = document.getElementById('loadingScreen');
const loadingTextEl = document.getElementById('loadingText');
const progressBarEl = document.getElementById('progressBar');
const loadingStageEl = document.getElementById('loadingStage');
const touchControlsEl = document.getElementById('touchControls');
const joystickBaseEl = document.getElementById('joystickBase');
const joystickKnobEl = document.getElementById('joystickKnob');

const fadeEl = document.createElement('div');
fadeEl.className = 'fade-overlay';
document.body.appendChild(fadeEl);

const input = new InputController(joystickBaseEl, joystickKnobEl);
if (input.isTouchDevice) {
  touchControlsEl.classList.remove('hidden');
  joystickBaseEl.style.background = `url(${createJoystickBaseSprite().toDataURL()}) center/contain no-repeat`;
  joystickKnobEl.style.background = `url(${createJoystickKnobSprite().toDataURL()}) center/contain no-repeat`;
}

const world = new World(null);
const player = new Player(world.spawn.x, world.spawn.y);
const renderer = new Renderer(canvas, input.isTouchDevice);

let scene = 'surface';
let activeCaveMeta = null;
let activeCaveScene = null;
const caveSceneCache = new Map();

let surfaceReturnPoint = null;
let exitCooldown = 0;
let caveEntryCooldown = 0;
let transitioning = false;
let lastTime = 0;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fadeTransition(midAction) {
  if (transitioning) return;
  transitioning = true;
  player.locked = true;

  fadeEl.style.transition = 'opacity 0.38s ease';
  fadeEl.style.opacity = '1';
  await sleep(380);

  midAction();

  await sleep(60);
  fadeEl.style.transition = 'opacity 0.38s ease';
  fadeEl.style.opacity = '0';
  await sleep(380);

  player.locked = false;
  transitioning = false;
}

function getOrCreateCaveScene(caveMeta) {
  const key = `${Math.round(caveMeta.x)}_${Math.round(caveMeta.y)}`;
  if (!caveSceneCache.has(key)) {
    caveSceneCache.set(key, new CaveScene(caveMeta, world.seed));
  }
  return caveSceneCache.get(key);
}

function enterCave(caveMeta) {
  surfaceReturnPoint = { x: caveMeta.x, y: caveMeta.y, radius: Math.max(caveMeta.rx, caveMeta.ry) };
  activeCaveMeta = caveMeta;
  activeCaveScene = getOrCreateCaveScene(caveMeta);
  activeCaveScene.resetEntryState();

  fadeTransition(() => {
    scene = 'cave';
    caveEntryCooldown = 1.0;
    player.x = activeCaveScene.spawn.x;
    player.y = activeCaveScene.spawn.y;
    renderer.resetCamera(player.x, player.y);
    statusTextEl.textContent = 'Пещера';
  });
}

function exitCave() {
  fadeTransition(() => {
    scene = 'surface';
    const ret = surfaceReturnPoint || world.spawn;
    player.x = ret.x;
    player.y = ret.y + (ret.radius || 36) + player.radius + 14;
    exitCooldown = 1.0;
    activeCaveMeta = null;
    activeCaveScene = null;
    renderer.resetCamera(player.x, player.y);
    statusTextEl.textContent = 'Поверхность';
  });
}

async function start() {
  await world.generate((percent, stage, _idx, _total, isReturning) => {
    const label = isReturning ? 'Загрузка мира' : 'Генерируется мир';
    loadingTextEl.textContent = `${label}… ${percent}%`;
    progressBarEl.style.width = `${percent}%`;
    loadingStageEl.textContent = stage;
  });

  loadingScreenEl.classList.add('hidden');
  hudEl.classList.remove('hidden');

  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (exitCooldown > 0) exitCooldown = Math.max(0, exitCooldown - dt);
  if (caveEntryCooldown > 0) caveEntryCooldown = Math.max(0, caveEntryCooldown - dt);

  const vec = input.getVector();

  if (scene === 'cave' && activeCaveScene) {
    player.updateCave(dt, vec, activeCaveScene, () => {
      if (caveEntryCooldown <= 0) exitCave();
    });
    statusTextEl.textContent = 'Пещера';
  } else {
    player.updateSurface(dt, vec, world, (caveMeta) => {
      if (exitCooldown <= 0) enterCave(caveMeta);
    });
    const nearCave = world.getCaveAt(player.x, player.y);
    statusTextEl.textContent = nearCave ? 'Вход в пещеру' : 'Поверхность';
  }

  renderer.updateCamera(player.x, player.y, dt);
  renderer.render(scene, world, activeCaveScene, player, now / 1000);

  requestAnimationFrame(loop);
}

start();
