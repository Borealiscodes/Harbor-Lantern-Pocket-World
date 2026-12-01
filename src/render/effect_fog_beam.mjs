import { MicroCAField, POPCOUNT_8 } from "./ca_core_engine.mjs";

const BAYER_4X4 = Uint8Array.from([
  0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5,
]);

export function createCoastalFog() {
  return new MicroCAField(128, 68, 0x036c0, 0x05a30, { toroidal: true });
}

export function renderFogWithBeam(fb, fogCA, isInsideLightConeFn, camCellOffsetX = 0) {
  const px = fb.pixels, fbW = fb.width, fbH = fb.height;
  const viewCols = Math.min(fogCA.w, (fbW + 3) >> 2);
  for (let cy = 34; cy < fogCA.h; cy++) {
    const y0 = cy * 4;
    if (y0 >= fbH) break;
    const row = cy * fogCA.w;
    for (let vx = 0; vx < viewCols; vx++) {
      const cx = (vx + camCellOffsetX) & (fogCA.w - 1);
      const pop = POPCOUNT_8[fogCA.history[row + cx]];
      if (pop < 5) continue;
      const x0 = vx * 4;
      const bankOffset = isInsideLightConeFn(x0 + 2, y0 + 2) ? 64 : 0;
      const baseShade = (pop << 3) - 8;
      for (let sy = 0; sy < 4 && y0 + sy < fbH; sy++) {
        const dstY = y0 + sy, dstRow = dstY * fbW;
        for (let sx = 0; sx < 4 && x0 + sx < fbW; sx++) {
          const dstX = x0 + sx; if (((dstX ^ dstY) & 1) !== 0) continue;
          const dither = BAYER_4X4[((dstY & 3) << 2) | (dstX & 3)] >> 1;
          px[dstRow + dstX] = bankOffset + Math.min(63, baseShade + dither);
        }
      }
    }
  }
}
