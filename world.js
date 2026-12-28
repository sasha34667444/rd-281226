// Генерация мира чанками 16x16: первый заход ~17 сек (генерация), повторные ~2.5 сек (загрузка)

const STORAGE_KEY = 'hollow_preclassic_world_v2';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateRandomSeed() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return (buf[0] % 899999999) + 100000000;
  }
  return Math.floor(100000000 + Math.random() * 899999999);
}

const BOULDER_SHADES = [
  { light: '#a3aba7', mid: '#6f7875', dark: '#414947' },
  { light: '#999f9c', mid: '#656c6a', dark: '#393f3e' },
  { light: '#aba99f', mid: '#757268', dark: '#47453e' },
  { light: '#8f9b98', mid: '#5d6967', dark: '#353d3c' },
];

export class World {
  constructor(seed = null) {
    this.chunkSize = 16;
    this.chunksCount = 4; // 64x64 условных клетки
    this.tileSize = 36;
    this.width = this.chunkSize * this.chunksCount * this.tileSize;
    this.height = this.chunkSize * this.chunksCount * this.tileSize;

    this.savedData = this._loadSavedWorld();
    this.isReturning = Boolean(
      this.savedData &&
        Array.isArray(this.savedData.boulders) &&
        Array.isArray(this.savedData.caves)
    );
    this.seed = seed ?? (this.isReturning ? this.savedData.seed : generateRandomSeed());

    this.chunks = [];
    this.boulders = [];
    this.caves = [];
    this.spawn = { x: this.width * 0.5, y: this.height * 0.5 };
  }

  _loadSavedWorld() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.seed !== 'number') return null;
      if (!Array.isArray(parsed.boulders) || !Array.isArray(parsed.caves)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  _saveWorld() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          seed: this.seed,
          boulders: this.boulders,
          caves: this.caves,
        })
      );
    } catch {
      // Игнорируем переполнение или приватный режим
    }
  }

  async generate(onProgress) {
    const totalChunks = this.chunksCount * this.chunksCount;

    if (this.isReturning) {
      const loadDurationMs = 2600;
      const delay = Math.max(10, Math.round(loadDurationMs / totalChunks));
      const loadStages = [
        'Чтение сохранённого мира…',
        'Восстановление валунов…',
        'Восстановление входов в пещеры…',
        'Готово…',
      ];

      this.boulders = this.savedData.boulders;
      this.caves = this.savedData.caves;

      for (let i = 1; i <= totalChunks; i++) {
        const percent = Math.round((i / totalChunks) * 100);
        const stage =
          loadStages[Math.min(loadStages.length - 1, Math.floor((i - 1) / (totalChunks / loadStages.length)))];
        if (onProgress) onProgress(percent, stage, i, totalChunks, true);
        await new Promise((r) => setTimeout(r, delay));
      }
      return;
    }

    const genDurationMs = 17500;
    const perChunkDelay = Math.max(20, Math.round(genDurationMs / totalChunks));
    const genStages = [
      'Подготовка поверхности…',
      'Размещение валунов…',
      'Формирование входов в пещеры…',
      'Финальная проверка проходов…',
    ];

    let index = 0;

    for (let cy = 0; cy < this.chunksCount; cy++) {
      for (let cx = 0; cx < this.chunksCount; cx++) {
        this._generateChunk(cx, cy);
        index++;

        const percent = Math.round((index / totalChunks) * 100);
        const stage =
          genStages[Math.min(genStages.length - 1, Math.floor((index - 1) / (totalChunks / genStages.length)))];

        if (onProgress) {
          onProgress(percent, stage, index, totalChunks, false);
        }

        await new Promise((r) => setTimeout(r, perChunkDelay));
      }
    }

    this.boulders = this.boulders.filter(
      (b) => Math.hypot(b.x - this.spawn.x, b.y - this.spawn.y) > Math.max(b.rx, b.ry) + 120
    );
    this.caves = this.caves.filter(
      (c) => Math.hypot(c.x - this.spawn.x, c.y - this.spawn.y) > Math.max(c.rx, c.ry) + 140
    );

    this._saveWorld();
  }

  _generateChunk(cx, cy) {
    const chunkSeed = (this.seed + cx * 73856093 + cy * 19349663) >>> 0;
    const rng = mulberry32(chunkSeed);

    const originX = cx * this.chunkSize * this.tileSize;
    const originY = cy * this.chunkSize * this.tileSize;
    const chunkSpan = this.chunkSize * this.tileSize;

    const boulderCount = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < boulderCount; i++) {
      const baseR = 28 + rng() * 18;
      const rx = baseR * (0.95 + rng() * 0.22);
      const ry = baseR * (0.85 + rng() * 0.2);

      let x = originX + 64 + rng() * (chunkSpan - 128);
      let y = originY + 64 + rng() * (chunkSpan - 128);

      for (let attempt = 0; attempt < 8; attempt++) {
        const tooCloseToBoulder = this.boulders.some(
          (other) => Math.hypot(other.x - x, other.y - y) < Math.max(other.rx, other.ry) + Math.max(rx, ry) + 56
        );
        const tooCloseToCave = this.caves.some(
          (cave) => Math.hypot(cave.x - x, cave.y - y) < Math.max(cave.rx, cave.ry) + Math.max(rx, ry) + 70
        );
        if (!tooCloseToBoulder && !tooCloseToCave) break;
        x = originX + 64 + rng() * (chunkSpan - 128);
        y = originY + 64 + rng() * (chunkSpan - 128);
      }

      this.boulders.push({
        x,
        y,
        rx,
        ry,
        radius: (rx + ry) * 0.5,
        variant: Math.floor(rng() * 3),
        rot: (rng() - 0.5) * 0.6,
        shade: BOULDER_SHADES[Math.floor(rng() * BOULDER_SHADES.length)],
        seed: rng() * 100,
      });
    }

    if (rng() < 0.42) {
      const rx = 58 + rng() * 16;
      const ry = 38 + rng() * 10;

      let x = originX + 96 + rng() * (chunkSpan - 192);
      let y = originY + 96 + rng() * (chunkSpan - 192);

      for (let attempt = 0; attempt < 8; attempt++) {
        const overlaps =
          this.boulders.some((b) => Math.hypot(b.x - x, b.y - y) < Math.max(b.rx, b.ry) + rx + 75) ||
          this.caves.some((c) => Math.hypot(c.x - x, c.y - y) < Math.max(c.rx, c.ry) + rx + 110);
        if (!overlaps) break;
        x = originX + 96 + rng() * (chunkSpan - 192);
        y = originY + 96 + rng() * (chunkSpan - 192);
      }

      const depth = Math.round(18 + rng() * 36);

      this.caves.push({
        x,
        y,
        rx,
        ry,
        radius: Math.min(rx, ry),
        variant: Math.floor(rng() * 2),
        rot: (rng() - 0.5) * 0.12,
        depth,
        seed: rng() * 100,
      });
    }

    this.chunks.push({ cx, cy });
  }

  getCaveAt(x, y) {
    for (const cave of this.caves) {
      const dx = x - cave.x;
      const dy = y - cave.y;
      const cos = Math.cos(-cave.rot);
      const sin = Math.sin(-cave.rot);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;

      const norm = Math.hypot(lx / (cave.rx * 0.78), ly / (cave.ry * 0.72));
      if (norm < 1) {
        return cave;
      }
    }
    return null;
  }
}
