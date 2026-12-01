// src/core/effect_sheaf_dread.js

export function computeBucketDreadQ16(fogCA, bucketCount = 16) {
  const dreadQ16 = new Int32Array(bucketCount);
  const seen = new Uint8Array(256);

  for (let b = 0; b < bucketCount; b++) {
    seen.fill(0);
    let unique = 0;
    const xStart = ((b * fogCA.w) / bucketCount) | 0;
    const xEnd = (((b + 1) * fogCA.w) / bucketCount) | 0;

    for (let y = 0; y < fogCA.h; y++) {
      const row = y * fogCA.w;
      for (let x = xStart; x < xEnd; x++) {
        const sig = fogCA.history[row + x];
        if (sig !== 0 && seen[sig] === 0) {
          seen[sig] = 1;
          unique++;
        }
      }
    }

    // Maps 0..255 unique micro-histories -> 1.0 (65536) .. 1.5 (98304) in Q16.16
    dreadQ16[b] = 65536 + (((unique << 15) / 255) | 0);
  }

  return dreadQ16;
}
