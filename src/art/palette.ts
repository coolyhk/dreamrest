export const PALETTE = {
  // Warm Bistro Wood & Brick Ramps (shadow -> base -> mid -> highlight)
  walnut: ['#241410', '#4A2B1F', '#704330', '#966149'],
  oak: ['#593924', '#855838', '#B37E52', '#D4A476'],
  brick: ['#4E231D', '#80382C', '#AA4F3D', '#C96F56'],
  cream: ['#A89280', '#D4C2AE', '#EFE2D1', '#FFF8EE'],
  crimson: ['#4F111A', '#871E2A', '#BA2B38', '#E05259'],
  gold: ['#6E4D1F', '#A87B32', '#D4A64A', '#F5D882'],
  emerald: ['#143B2E', '#1F5C45', '#328261', '#5AB088'],
  slate: ['#1F202B', '#37394A', '#56596E', '#7F8399'],
  steel: ['#424752', '#6C7380', '#9EA6B3', '#D4DBE6'],
  burgundy: ['#3A121C', '#631D2E', '#8F2D42', '#B54B60'],
  peachCloth: ['#B58677', '#D9A796', '#F0C7B6', '#FCE3D8'],
  outlineUmber: [36, 20, 16] as const,
};

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Selective 1px dark-umber outline post-pass on a sprite cell canvas.
 * Elevates procedural pixel art to crisp studio-quality JRPG sprites without harsh #000 outlines.
 */
export function applySelectiveOutline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const img = ctx.getImageData(x, y, w, h);
  const src = img.data;
  const out = new Uint8ClampedArray(src);
  const [or, og, ob] = PALETTE.outlineUmber;

  const isOpaque = (px: number, py: number): boolean => {
    if (px < 0 || px >= w || py < 0 || py >= h) return false;
    return src[(py * w + px) * 4 + 3] > 180;
  };

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const idx = (py * w + px) * 4;
      if (src[idx + 3] > 128) continue;

      let nr = 0;
      let ng = 0;
      let nb = 0;
      let count = 0;

      const neighbors: Array<[number, number]> = [
        [px - 1, py],
        [px + 1, py],
        [px, py - 1],
        [px, py + 1],
      ];
      for (const [nx, ny] of neighbors) {
        if (isOpaque(nx, ny)) {
          const nIdx = (ny * w + nx) * 4;
          nr += src[nIdx];
          ng += src[nIdx + 1];
          nb += src[nIdx + 2];
          count += 1;
        }
      }
      if (count > 0) {
        // Blend darkened neighbor with warm dark umber
        const ar = nr / count;
        const ag = ng / count;
        const ab = nb / count;
        out[idx] = Math.round(ar * 0.25 + or * 0.75);
        out[idx + 1] = Math.round(ag * 0.25 + og * 0.75);
        out[idx + 2] = Math.round(ab * 0.25 + ob * 0.75);
        out[idx + 3] = 255;
      }
    }
  }

  img.data.set(out);
  ctx.putImageData(img, x, y);
}
