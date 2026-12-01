// src/render/effect_embers.js
import { MicroCAField, POPCOUNT_8 } from "./ca_core_engine.js";

export class LanternEmberPlume extends MicroCAField {
  constructor() {
    super(32, 48, 0x008c4, 0x01492, { toroidal: false });
  }

  stepPlume(rngUint32, windShiftX = 0) {
    // Advect field upward by 1 cell for thermal buoyancy
    this.field.copyWithin(0, this.w, this.cells);
    const bottomRow = (this.h - 1) * this.w;

    for (let x = 0; x < this.w; x++) {
      const isChimney = x >= 8 && x < 24;
      this.field[bottomRow + x] = (isChimney && ((rngUint32() >>> 28) === 0)) ? 1 : 0;
    }

    // Optional integer horizontal wind bias (-1, 0, +1) synced with Verlet scarf
    if (windShiftX !== 0) {
      const dir = windShiftX > 0 ? 1 : -1;
      for (let y = 0; y < this.h - 1; y++) {
        const row = y * this.w;
        if (dir > 0) {
          this.field.copyWithin(row + 1, row, row + this.w - 1);
          this.field[row] = 0;
        } else {
          this.field.copyWithin(row, row + 1, row + this.w);
          this.field[row + this.w - 1] = 0;
        }
      }
    }

    this.field[this.cells] = 0;
    this.step();
  }

  render(fb, screenX, screenY) {
    const px = fb.pixels;
    const fbW = fb.width;
    const fbH = fb.height;

    for (let y = 0; y < this.h; y++) {
      const py = screenY - this.h + y;
      if (py < 0 || py >= fbH) continue;

      const heightFade = ((y * 16) / this.h) | 0;
      const row = y * this.w;

      for (let x = 0; x < this.w; x++) {
        const pop = POPCOUNT_8[this.history[row + x]];
        if (pop === 0) continue;

        const pxX = screenX - (this.w >> 1) + x;
        if (pxX < 0 || pxX >= fbW) continue;

        const heat = (pop << 2) - (16 - heightFade);
        if (heat <= 0) continue;

        // Hot core = Bank 5 Amber (160..191), cooling sparks = Bank 6 Crimson (192..223)
        const bank = heat > 14 ? 160 : 192;
        px[py * fbW + pxX] = bank + Math.min(31, heat);
      }
    }
  }
}
