export const Q16 = Object.freeze({
  SHIFT: 16,
  ONE: 1 << 16,
  HALF: 1 << 15,
  fromFloat(f) { return (f * 65536) | 0; },
  toFloat(q) { return q / 65536; },
  add(a, b) { return (a + b) | 0; },
  sub(a, b) { return (a - b) | 0; },
  mul(a, b) { return Number((BigInt(a) * BigInt(b)) >> 16n) | 0; },
  div(a, b) {
    if (b === 0) throw new Error("Q16.16 Division by zero");
    return Number((BigInt(a) << 16n) / BigInt(b)) | 0;
  },
  clamp(val, min, max) { return val < min ? min : val > max ? max : val; },
});

export class DeterministicWorldClock {
  constructor(framesPerDay = 21600) {
    this.frame = 0;
    this.framesPerDay = framesPerDay;
  }
  tick() { this.frame = (this.frame + 1) | 0; }
  getDayFractionQ16() {
    const dayFrame = this.frame % this.framesPerDay;
    return Q16.div(dayFrame << 16, this.framesPerDay << 16);
  }
  getPhase() {
    const frac = this.getDayFractionQ16();
    if (frac < Q16.fromFloat(0.35)) return "DUSK";
    if (frac < Q16.fromFloat(0.75)) return "FOG_RISE";
    return "MIDNIGHT";
  }
}

export const Clues = Object.freeze({
  NONE: 0,
  LIGHTHOUSE_LOG: 1 << 0,
  BELFRY_CHIME: 1 << 1,
  MANOR_DEED: 1 << 2,
  SMUGGLER_LEDGER: 1 << 3,
  HARBOR_MANIFEST: 1 << 4,
});

export class ClueQuarantineGate {
  constructor(initialMask = Clues.NONE) { this.mask = initialMask & 0xffff; }
  unlock(clueBit) { this.mask = (this.mask | clueBit) & 0xffff; }
  hasClues(requiredMask) { return (this.mask & requiredMask) === requiredMask; }
  filterLoreContext(loreEntries) {
    return loreEntries.map((entry) => {
      if (this.hasClues(entry.requiredMask)) {
        return { id: entry.id, status: "ESTABLISHED", fact: entry.fact };
      }
      return { id: entry.id, status: "UNESTABLISHED", fact: "[REFUSE:UNESTABLISHED — DO NOT INTERPOLATE]" };
    });
  }
}

export class TownshipSpatialSheaf {
  constructor() {
    this.stalks = new Map();
    this.edges = [];
  }
  addNode(id, faction, initialRep = 0, bucket = 0) {
    this.stalks.set(id, {
      faction,
      rep: initialRep | 0,
      alertLevel: 0,
      bucket: Q16.clamp(bucket | 0, 0, 15),
    });
  }
  addEdge(u, v, couplingFloat = 0.5) {
    const wQ16 = Q16.fromFloat(couplingFloat);
    this.edges.push(Array.of(u, v, wQ16));
    this.edges.push(Array.of(v, u, wQ16));
  }
  applyAction(nodeId, deltaRep, hops = 2, dreadMultiplierQ16 = Q16.ONE) {
    const origin = this.stalks.get(nodeId);
    if (!origin) return;
    origin.rep = Q16.clamp(origin.rep + deltaRep, -100, 100);
    if (deltaRep <= -25) origin.alertLevel = Math.min(3, origin.alertLevel + 1);
    let frontier = new Map(Array.of(Array.of(nodeId, Q16.fromFloat(deltaRep))));
    for (let step = 0; step < hops; step++) {
      const nextFrontier = new Map();
      for (const pair of frontier.entries()) {
        const currId = pair.at(0);
        const signalQ16 = pair.at(1);
        for (const edge of this.edges) {
          if (edge.at(0) !== currId) continue;
          const v = edge.at(1);
          const coupledWeightQ16 = Q16.mul(edge.at(2), dreadMultiplierQ16);
          const propagatedQ16 = Q16.mul(signalQ16, coupledWeightQ16);
          const intDelta = Q16.toFloat(propagatedQ16) | 0;
          if (intDelta !== 0) {
            const target = this.stalks.get(v);
            target.rep = Q16.clamp(target.rep + intDelta, -100, 100);
            nextFrontier.set(v, (nextFrontier.get(v) || 0) + propagatedQ16);
          }
        }
      }
      frontier = nextFrontier;
    }
  }
  getPriceMultiplierQ16(nodeId) {
    const stalk = this.stalks.get(nodeId);
    if (!stalk) return Q16.ONE;
    if (stalk.rep < 0) return Q16.ONE + (((-stalk.rep * Q16.HALF) / 100) | 0);
    return Q16.ONE - (((stalk.rep * (Q16.ONE >> 2)) / 100) | 0);
  }
}

export class ReplayTape {
  constructor(seed = 0x19421943) {
    this.seed = seed >>> 0;
    this.frames = [];
  }
  recordFrame(inputMask) { this.frames.push(inputMask & 0xffff); }
  serialize() { return Uint16Array.from(this.frames); }
}
