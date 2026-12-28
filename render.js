// Рендер сцен с чётким DPR и модульными текстурами

import {
  createPlayerSprite,
  createTurfTile,
  createRockSprites,
  createCaveHoleSprites,
  createCaveExitSprite,
  createLightRadialMask,
} from './textures/index.js';
import {
  drawBoulder,
  drawCave,
  drawCaveWall,
  drawCaveExit,
} from './entities.js';

export class Renderer {
  constructor(canvas, isMobile) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.isMobile = isMobile;

    this.tiltY = 0.84;
    this.zoom = isMobile ? 0.78 : 1.0;

    this.camX = 0;
    this.camY = 0;
    this.camInitialized = false;

    this.playerSprite = createPlayerSprite();
    this.turfTile = createTurfTile(281226);
    this.turfPattern = this.ctx.createPattern(this.turfTile, 'repeat');
    this.turfPatternScale = 0.5;
    if (this.turfPattern && typeof DOMMatrix !== 'undefined') {
      this.turfPattern.setTransform(
        new DOMMatrix().scale(this.turfPatternScale, this.turfPatternScale)
      );
    }

    this.rockSprites = createRockSprites(281226);
    this.caveHoleSprites = createCaveHoleSprites(281226);
    this.exitSprite = createCaveExitSprite();
    this.lightMask = createLightRadialMask();

    this.caveFloorCache = new WeakMap();
    this.caveWallCache = new WeakMap();

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
  }

  resetCamera(x, y) {
    this.camX = x;
    this.camY = y;
    this.camInitialized = true;
  }

  updateCamera(targetX, targetY, dt) {
    if (!this.camInitialized) {
      this.resetCamera(targetX, targetY);
      return;
    }
    const lerp = 1 - Math.exp(-7.5 * dt);
    this.camX += (targetX - this.camX) * lerp;
    this.camY += (targetY - this.camY) * lerp;
  }

  render(scene, world, caveScene, player, timeSec) {
    if (scene === 'cave' && caveScene) {
      this._renderCave(caveScene, player, timeSec);
    } else {
      this._renderSurface(world, player);
    }
  }

  _drawPlayerSprite(ctx, player) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.scale(1, this.tiltY);
    ctx.drawImage(this.playerSprite, -24, -24);
    ctx.restore();
  }

  _renderSurface(world, player) {
    const ctx = this.ctx;

    ctx.fillStyle = '#1A1A1A';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    ctx.beginPath();
    ctx.roundRect(0, 0, world.width, world.height, 48);
    ctx.fillStyle = this.turfPattern || '#5B7A3A';
    ctx.fill();

    ctx.strokeStyle = '#3A3A3A';
    ctx.lineWidth = 6;
    ctx.stroke();

    const viewHalfW = (this.width / 2) / this.zoom + 160;
    const viewHalfH = (this.height / 2) / this.zoom + 160;

    for (const cave of world.caves) {
      if (
        Math.abs(cave.x - this.camX) > viewHalfW + cave.rx ||
        Math.abs(cave.y - this.camY) > viewHalfH + cave.ry
      ) continue;
      drawCave(ctx, cave, this.tiltY, this.caveHoleSprites);
    }

    const drawables = [];
    for (const b of world.boulders) {
      if (
        Math.abs(b.x - this.camX) > viewHalfW + b.rx ||
        Math.abs(b.y - this.camY) > viewHalfH + b.ry
      ) continue;
      drawables.push({
        y: b.y,
        draw: () => drawBoulder(ctx, b, this.tiltY, this.rockSprites),
      });
    }
    drawables.push({ y: player.y, draw: () => this._drawPlayerSprite(ctx, player) });
    drawables.sort((a, b) => a.y - b.y);

    for (const item of drawables) item.draw();

    ctx.restore();

    this._drawVignette(ctx);
  }

  _renderCave(caveScene, player, timeSec) {
    const ctx = this.ctx;

    ctx.fillStyle = '#0A0A0A';
    ctx.fillRect(0, 0, this.width, this.height);

    let floorPattern = this.caveFloorCache.get(caveScene);
    if (!floorPattern && caveScene.floorTile) {
      floorPattern = ctx.createPattern(caveScene.floorTile, 'repeat');
      this.caveFloorCache.set(caveScene, floorPattern);
    }

    let wallPattern = this.caveWallCache.get(caveScene);
    if (!wallPattern && caveScene.wallTile) {
      wallPattern = ctx.createPattern(caveScene.wallTile, 'repeat');
      this.caveWallCache.set(caveScene, wallPattern);
    }

    ctx.save();
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    ctx.beginPath();
    ctx.ellipse(
      caveScene.width * 0.5,
      caveScene.height * 0.5,
      caveScene.width * 0.46,
      caveScene.height * 0.45 * this.tiltY,
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = floorPattern || '#2E2E2E';
    ctx.fill();

    drawCaveExit(ctx, caveScene.exitPortal, this.tiltY, timeSec, this.exitSprite);

    const drawables = caveScene.walls.map((w) => ({
      y: w.y,
      draw: () => drawCaveWall(ctx, w, this.tiltY, wallPattern),
    }));
    drawables.push({ y: player.y, draw: () => this._drawPlayerSprite(ctx, player) });
    drawables.sort((a, b) => a.y - b.y);

    for (const item of drawables) item.draw();

    ctx.restore();

    this._drawCaveLightMask(ctx, player);
  }

  _drawVignette(ctx) {
    const cx = this.width / 2;
    const cy = this.height / 2;
    const r = Math.max(this.width, this.height) * 0.72;
    const grad = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, r);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.70)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  _drawCaveLightMask(ctx, player) {
    const screenX = (player.x - this.camX) * this.zoom + this.width / 2;
    const screenY = (player.y - this.camY) * this.zoom + this.height / 2;
    const size = this.isMobile ? 430 : 560;

    if (!this._darkCanvas) {
      this._darkCanvas = document.createElement('canvas');
      this._darkCtx = this._darkCanvas.getContext('2d');
    }
    if (this._darkCanvas.width !== this.canvas.width || this._darkCanvas.height !== this.canvas.height) {
      this._darkCanvas.width = this.canvas.width;
      this._darkCanvas.height = this.canvas.height;
    }

    const dpr = this.canvas.width / Math.max(1, this.width);
    const dctx = this._darkCtx;
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, this.width, this.height);
    dctx.fillStyle = '#0A0A0A';
    dctx.fillRect(0, 0, this.width, this.height);

    dctx.globalCompositeOperation = 'destination-out';
    dctx.drawImage(this.lightMask, screenX - size / 2, screenY - size / 2, size, size);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this._darkCanvas, 0, 0);
    ctx.restore();
  }
}
