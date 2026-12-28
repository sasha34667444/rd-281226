// Игрок: серый кружок, точные коллизии с валунами и вход в пещеры

const TILT_Y = 0.84;

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 15;
    this.speed = 210; // px/sec
    this.locked = false;
  }

  _resolveBoulderCollision(b) {
    const dx = this.x - b.x;
    const dy = this.y - b.y;

    const cos = Math.cos(-b.rot);
    const sin = Math.sin(-b.rot);
    const lx = dx * cos - dy * sin;
    const ly = (dx * sin + dy * cos) / TILT_Y;

    const rx = b.rx * 0.92;
    const ry = b.ry * 0.92;
    const r = this.radius;

    const dist = Math.hypot(lx, ly);
    if (dist < 0.0001) {
      this.x += r;
      return;
    }

    const nx = lx / dist;
    const ny = ly / dist;
    const surfaceR = Math.hypot(nx * rx, ny * ry);
    const minDist = surfaceR + r * 0.85;

    if (dist < minDist) {
      const push = minDist - dist;
      const pushLx = nx * push;
      const pushLy = ny * push * TILT_Y;

      const uCos = Math.cos(b.rot);
      const uSin = Math.sin(b.rot);
      this.x += pushLx * uCos - pushLy * uSin;
      this.y += pushLx * uSin + pushLy * uCos;
    }
  }

  updateSurface(dt, inputVector, world, onEnterCave) {
    if (this.locked) return;

    const len = Math.hypot(inputVector.x, inputVector.y);
    let vx = 0;
    let vy = 0;
    if (len > 0.001) {
      const clamped = Math.min(1, len);
      vx = (inputVector.x / len) * this.speed * clamped;
      vy = (inputVector.y / len) * this.speed * clamped;
    }

    this.x += vx * dt;
    this.y += vy * dt;

    this.x = Math.max(this.radius, Math.min(world.width - this.radius, this.x));
    this.y = Math.max(this.radius, Math.min(world.height - this.radius, this.y));

    for (const b of world.boulders) {
      this._resolveBoulderCollision(b);
    }

    const cave = world.getCaveAt(this.x, this.y);
    if (cave && onEnterCave) {
      onEnterCave(cave);
    }
  }

  updateCave(dt, inputVector, caveScene, onExitCave) {
    if (this.locked) return;

    const len = Math.hypot(inputVector.x, inputVector.y);
    let vx = 0;
    let vy = 0;
    if (len > 0.001) {
      const clamped = Math.min(1, len);
      vx = (inputVector.x / len) * this.speed * clamped;
      vy = (inputVector.y / len) * this.speed * clamped;
    }

    this.x += vx * dt;
    this.y += vy * dt;

    caveScene.resolvePlayerCollisions(this);

    if (onExitCave && caveScene.isNearExit(this.x, this.y, this.radius)) {
      onExitCave();
    }
  }

  draw(ctx, tiltY) {
    const r = this.radius;

    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(2, r * 0.65 * tiltY, r * 1.05, r * 0.55 * tiltY, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r * 1.1);
    grad.addColorStop(0, '#cfd6d2');
    grad.addColorStop(0.6, '#8d9692');
    grad.addColorStop(1, '#58605d');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(20, 25, 23, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }
}
