import { MicroCAField, POPCOUNT_8 } from "./ca_core_engine.mjs";

export class LanternEmberPlume extends MicroCAField {
  constructor() {
    super(32, 48, 0x008c4, 0x01492, { toroidal: false });
  }
  stepPlume(rngUint32, windShiftX = 0) {
    this.field.copyWithin(0, this.w, this.cells);
    const bottomRow = (this.h - 1) * this.w;
    for (let x = 0; x < this.w; x++) {
      this.field[bottomRow + x] = (x >= 8 && x < 24 && ((rngUint32() >>> 28) === 0)) ? 1 : 0;
    }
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
    const px = fb.pixels, fbW = fb.width, fbH = fb.height;
    for (let y = 0; y < this.h; y++) {
      const py = screenY - this.h + y;
      if (py < 0 || py >= fbH) continue;
      const heightFade = ((y * 32) / this.h) | 0;
      const row = y * this.w;
      for (let x = 0; x < this.w; x++) {
        const pop = POPCOUNT_8[this.history[row + x]];
        if (pop === 0) continue;
        const pxX = screenX - (this.w >> 1) + x;
        if (pxX < 0 || pxX >= fbW) continue;
        const heat = (pop << 3) - (32 - heightFade);
        if (heat <= 0) continue;
        px[py * fbW + pxX] = (heat > 28 ? 64 : 128) + Math.min(63, heat);
      }
    }
  }
}
