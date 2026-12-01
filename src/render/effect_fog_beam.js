// src/render/effect_fog_beam.js
import { MicroCAField, POPCOUNT_8 } from "./ca_core_engine.js";

const BAYER_4X4 = Uint8Array.from([
  0,  8,  2, 10,
  12, 4, 14,  6,
  3, 11,  1,  9,
  15, 7, 13,  5
]);

export function createCoastalFog() {
  // 128 x 68 gives exact 8-column alignment across 16 spatial hash buckets
  return new MicroCAField(128, 68, 0x01a48, 0x02d10, { toroidal: true });
}

export function renderFogWithBeam(fb, fogCA, isInsideLightConeFn, camCellOffsetX = 0) {
  const px = fb.pixels;
  const fbW = fb.width;
  const fbH = fb.height;
  const viewCols = Math.min(fogCA.w, (fbW + 3) >> 2);

  for (let cy = 0; cy < fogCA.h; cy++) {
    const y0 = cy * 4;
    if (y0 >= fbH) break;
    const row = cy * fogCA.w;

    for (let vx = 0; vx < viewCols; vx++) {
      const cx = (vx + camCellOffsetX) & (fogCA.w - 1);
      const pop = POPCOUNT_8[fogCA.history[row + cx]];
      if (pop < 2) continue;

      const x0 = vx * 4;
      const lit = isInsideLightConeFn(x0 + 2, y0 + 2);
      const bankOffset = lit ? 160 : 32; // Bank 5 (Amber) vs Bank 1 (Atlantic Teal)
      const baseShade = (pop << 2) - 4;  // 4..28

      for (let sy = 0; sy < 4 && y0 + sy < fbH; sy++) {
        const dstY = y0 + sy;
        const dstRow = dstY * fbW;
        for (let sx = 0; sx < 4 && x0 + sx < fbW; sx++) {
          const dstX = x0 + sx;
          const dither = BAYER_4X4[((dstY & 3) << 2) | (dstX & 3)] >> 2;
          const shade = Math.min(31, baseShade + dither);
          px[dstRow + dstX] = bankOffset + shade;
        }
      }
    }
  }
}
