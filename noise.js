// Общие утилиты генерации: RNG, wrap-around и органический контур

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function wrapOffsets(size) {
  return [-size, 0, size];
}

export function drawWrappedEllipse(ctx, size, x, y, rx, ry, rot, fillStyle) {
  ctx.fillStyle = fillStyle;
  const offsets = wrapOffsets(size);
  const pad = Math.max(rx, ry) + 8;
  for (const ox of offsets) {
    for (const oy of offsets) {
      const px = x + ox;
      const py = y + oy;
      if (px < -pad || px > size + pad || py < -pad || py > size + pad) continue;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawWrappedBlob(ctx, size, cx, cy, rx, ry, rot, seed, lobes, jitter, fillStyle) {
  const offsets = wrapOffsets(size);
  const pad = Math.max(rx, ry) * (1 + jitter) + 8;
  const steps = Math.max(16, lobes * 3);

  ctx.fillStyle = fillStyle;
  for (const ox of offsets) {
    for (const oy of offsets) {
      const x0 = cx + ox;
      const y0 = cy + oy;
      if (x0 < -pad || x0 > size + pad || y0 < -pad || y0 > size + pad) continue;

      ctx.save();
      ctx.translate(x0, y0);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const mod =
          1 +
          Math.sin(a * lobes + seed * 7.1) * jitter * 0.65 +
          Math.cos(a * (lobes + 2) - seed * 3.9) * jitter * 0.35;
        const px = Math.cos(a) * rx * mod;
        const py = Math.sin(a) * ry * mod;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

export function drawWrappedBlade(ctx, size, x, y, len, thickness, angle, curve, color, hiColor, loColor) {
  const offsets = wrapOffsets(size);
  const pad = len + thickness + 8;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const nx = -sin;
  const ny = cos;

  for (const ox of offsets) {
    for (const oy of offsets) {
      const x0 = x + ox;
      const y0 = y + oy;
      if (x0 < -pad || x0 > size + pad || y0 < -pad || y0 > size + pad) continue;

      const x1 = x0 + cos * len * 0.5 + nx * curve;
      const y1 = y0 + sin * len * 0.5 + ny * curve;
      const x2 = x0 + cos * len + nx * curve * 0.4;
      const y2 = y0 + sin * len + ny * curve * 0.4;

      if (loColor) {
        ctx.strokeStyle = loColor;
        ctx.lineWidth = thickness + 1.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0 + 0.9, y0 + 1.1);
        ctx.quadraticCurveTo(x1 + 0.9, y1 + 1.1, x2 + 0.9, y2 + 1.1);
        ctx.stroke();
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, x2, y2);
      ctx.stroke();

      if (hiColor) {
        ctx.strokeStyle = hiColor;
        ctx.lineWidth = Math.max(0.7, thickness * 0.36);
        ctx.beginPath();
        ctx.moveTo(x0 - 0.8, y0 - 0.9);
        ctx.quadraticCurveTo(x1 - 0.8, y1 - 0.9, x2 - 0.8, y2 - 0.9);
        ctx.stroke();
      }
    }
  }
}

export function organicPath(ctx, cx, cy, rx, ry, rot, seed, lobes, jitter) {
  const steps = Math.max(18, lobes * 4);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wave =
      Math.sin(a * lobes + seed * 11.3) * 0.65 +
      Math.cos(a * (lobes + 2) - seed * 5.7) * 0.35;
    const scale = 1 + wave * jitter;
    const px = Math.cos(a) * rx * scale;
    const py = Math.sin(a) * ry * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.restore();
}
