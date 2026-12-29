import fs from 'node:fs/promises';
import sharp from 'sharp';

/**
 * Returns a 40x40 array of shade indices (0..6).
 * 0 = empty background square, 1..6 = face shading levels.
 */
export async function loadAvatarGrid(avatarPath) {
  try {
    await fs.access(avatarPath);
  } catch {
    return generateFallbackPortrait();
  }

  const { data, info } = await sharp(avatarPath)
    .resize(40, 40, { fit: 'cover', position: 'attention' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const grid = [];
  for (let y = 0; y < info.height; y++) {
    const row = [];
    for (let x = 0; x < info.width; x++) {
      const idx = (y * info.width + x) * 3;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Treat plain light background OR blue studio backdrop (outside center chest) as empty square
      const isBlueBackdrop = b - r > 32 && b > 125 && (y < 28 || x < 11 || x > 28);
      if (lum > 232 || isBlueBackdrop) {
        row.push(0);
      } else {
        const level = Math.max(1, Math.min(6, Math.ceil(((232 - lum) / 232) * 6)));
        row.push(level);
      }
    }
    grid.push(row);
  }
  return grid;
}

function generateFallbackPortrait() {
  const grid = Array.from({ length: 40 }, () => Array(40).fill(0));
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const dx = (x - 19.5) / 10;
      const dy = (y - 14.5) / 11.5;
      const headDist = dx * dx + dy * dy;
      const sdx = (x - 19.5) / 16;
      const sdy = (y - 39) / 12;
      const shoulderDist = sdx * sdx + sdy * sdy;

      if (headDist <= 1.0) {
        if (y < 9 || (y < 13 && Math.abs(x - 19.5) > 6.5)) {
          grid[y][x] = 6;
        } else if ((y === 14 || y === 15) && (Math.abs(x - 15.5) < 1.6 || Math.abs(x - 23.5) < 1.6)) {
          grid[y][x] = 6;
        } else if (y === 20 && Math.abs(x - 19.5) < 3.5) {
          grid[y][x] = 4;
        } else {
          grid[y][x] = Math.max(1, Math.min(4, Math.round(2 + (x - 19.5) / 8 + headDist * 1.4)));
        }
      } else if (shoulderDist <= 1.0 && y >= 27) {
        grid[y][x] = 5;
      }
    }
  }
  return grid;
}
