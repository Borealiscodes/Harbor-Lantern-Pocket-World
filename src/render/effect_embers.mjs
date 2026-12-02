import { MicroCAField, POPCOUNT_8 } from "./ca_core_engine.mjs";

// Crisp 3-px flickering lantern flame + 6 delicate 1x1 drifting sparks (no square CA box)
export class LanternEmberPlume extends MicroCAField {
  constructor() {
    super(16, 24, 0x008c4, 0x01492, { toroidal: false });
    this.sparks = Array.from({ length: 6 }, (_, i) => ({ dx: 0, dy: -i * 3, life: i * 5 }));
  }
  stepPlume(rngUint32, windShiftX = 0) {
    this.field[(this.h - 1) * this.w + 8] = 1;
    this.step();
    for (const sp of this.sparks) {
      sp.life++;
      sp.dy -= 1;
      sp.dx += windShiftX + (((rngUint32() >>> 30) - 1));
      if (sp.life > 18 || sp.dy < -20) {
        sp.dx = ((rngUint32() >>> 30) - 1);
        sp.dy = -2;
        sp.life = 0;
      }
    }
  }
  render(fb, screenX, screenY) {
    const px = fb.pixels, w = fb.width, h = fb.height;
    const set = (x, y, c) => { if (x >= 0 && x < w && y >= 0 && y < h) px[y * w + x] = c & 0xff; };
    set(screenX, screenY, 127);
    set(screenX, screenY - 1, 118);
    set(screenX + ((this.tick & 2) ? 1 : -1), screenY, 108);
    for (const sp of this.sparks) {
      const col = sp.life < 10 ? (122 - sp.life * 2) : (184 - (sp.life - 10) * 4);
      set(screenX + sp.dx, screenY + sp.dy, col);
    }
  }
}
