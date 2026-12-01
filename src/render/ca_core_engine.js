// src/render/ca_core_engine.js

export const POPCOUNT_8 = Uint8Array.from({ length: 256 }, (_, i) => {
  let c = 0;
  let v = i;
  while (v) {
    v &= v - 1;
    c++;
  }
  return c;
});

export function deviationRule18(rule, bg, nextBg) {
  let t = rule & 0x3ffff;
  if (bg) {
    let rev = 0;
    for (let i = 0; i < 18; i++) {
      rev |= ((t >>> i) & 1) << (17 - i);
    }
    t = rev;
  }
  return nextBg ? (t ^ 0x3ffff) : t;
}

export class MicroCAField {
  constructor(w, h, ruleA, ruleB, { toroidal = true } = {}) {
    this.w = w | 0;
    this.h = h | 0;
    this.cells = this.w * this.h;
    this.toroidal = Boolean(toroidal);
    this.ruleA = ruleA & 0x3ffff;
    this.ruleB = ruleB & 0x3ffff;

    // +1 trailing sentinel cell (always 0) for non-toroidal boundary reads
    this.field = new Uint8Array(this.cells + 1);
    this.next = new Uint8Array(this.cells + 1);
    this.history = new Uint8Array(this.cells);
    this.bg = 0;
    this.tick = 0;

    // Audit Fix #1: Use Uint16Array when grid + sentinel fits in 16 bits
    const IndexArray = (this.cells + 1) <= 65536 ? Uint16Array : Uint32Array;
    this.nbrs = Array.from({ length: 8 }, () => new IndexArray(this.cells));
    const dead = this.cells;

    for (let y = 0; y < this.h; y++) {
      const ym = y > 0 ? y - 1 : (this.toroidal ? this.h - 1 : -1);
      const yp = y + 1 < this.h ? y + 1 : (this.toroidal ? 0 : -1);

      for (let x = 0; x < this.w; x++) {
        const xm = x > 0 ? x - 1 : (this.toroidal ? this.w - 1 : -1);
        const xp = x + 1 < this.w ? x + 1 : (this.toroidal ? 0 : -1);
        const i = y * this.w + x;

        this.nbrs[0][i] = (ym >= 0 && xm >= 0) ? ym * this.w + xm : dead;
        this.nbrs[1][i] = (ym >= 0)            ? ym * this.w + x  : dead;
        this.nbrs[2][i] = (ym >= 0 && xp >= 0) ? ym * this.w + xp : dead;
        this.nbrs[3][i] = (xm >= 0)            ? y * this.w + xm  : dead;
        this.nbrs[4][i] = (xp >= 0)            ? y * this.w + xp  : dead;
        this.nbrs[5][i] = (yp >= 0 && xm >= 0) ? yp * this.w + xm : dead;
        this.nbrs[6][i] = (yp >= 0)            ? yp * this.w + x  : dead;
        this.nbrs[7][i] = (yp >= 0 && xp >= 0) ? yp * this.w + xp : dead;
      }
    }
  }

  seedDeterministic(rngUint32, thresholdShift = 29) {
    for (let i = 0; i < this.cells; i++) {
      const bit = ((rngUint32() >>> thresholdShift) === 0) ? 1 : 0;
      this.field[i] = bit;
      this.history[i] = bit;
    }
    this.field[this.cells] = 0;
  }

  step() {
    this.tick++;
    const rule = (this.tick & 1) ? this.ruleA : this.ruleB;
    const nextBg = this.toroidal ? ((rule >>> (this.bg ? 17 : 0)) & 1) : 0;
    const dev = deviationRule18(rule, this.bg, nextBg);
    const [N0, N1, N2, N3, N4, N5, N6, N7] = this.nbrs;
    const f = this.field;
    const nxt = this.next;
    const hist = this.history;

    for (let i = 0; i < this.cells; i++) {
      const n =
        f[N0[i]] + f[N1[i]] + f[N2[i]] + f[N3[i]] +
        f[N4[i]] + f[N5[i]] + f[N6[i]] + f[N7[i]];
      const s = (dev >>> (n + 9 * f[i])) & 1;
      nxt[i] = s;
      hist[i] = ((hist[i] << 1) & 0xff) | s;
    }

    nxt[this.cells] = 0;
    this.bg = nextBg;
    [this.field, this.next] = [this.next, this.field];
  }
}
