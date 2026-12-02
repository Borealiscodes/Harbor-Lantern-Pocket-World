import { MicroCAField, POPCOUNT_8 } from "./ca_core_engine.mjs";

export function createCoastalFog() {
  return new MicroCAField(128, 68, 0x036c0, 0x05a30, { toroidal: true });
}

// 1-px low-lying harbor mist filaments driven by CA row popcount (preserves brick relief)
export function renderFogWithBeam(fb, fogCA, isInsideLightConeFn, camCellOffsetX = 0) {
  const px = fb.pixels, fbW = fb.width, fbH = fb.height;
  const viewCols = Math.min(fogCA.w, (fbW + 3) >> 2);
  for (let cy = 48; cy < 58; cy++) {
    const dstY = cy * 4;
    if (dstY >= fbH) break;
    const row = cy * fogCA.w, dstRow = dstY * fbW;
    for (let vx = 0; vx < viewCols; vx++) {
      const cx = (vx + camCellOffsetX) & (fogCA.w - 1);
      const pop = POPCOUNT_8[fogCA.history[row + cx]];
      if (pop < 4) continue;
      const x0 = vx * 4;
      const bank = isInsideLightConeFn(x0 + 2, dstY) ? 64 : 192; // Warm Amber in beam, Silver Mist outside
      const shade = Math.min(63, (pop << 2) + 8);
      for (let sx = 0; sx < 3 && x0 + sx < fbW; sx++) {
        if (((x0 + sx + cy) & 1) === 0) px[dstRow + x0 + sx] = bank + shade;
      }
    }
  }
}
