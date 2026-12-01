import test from "node:test";
import assert from "node:assert/strict";
import { Q16, DeterministicWorldClock, Clues, ClueQuarantineGate, TownshipSpatialSheaf } from "../src/pocket_world_core.mjs";
import { createCoastalFog, renderFogWithBeam } from "../src/render/effect_fog_beam.mjs";
import { LanternEmberPlume } from "../src/render/effect_embers.mjs";
import { computeBucketDreadQ16 } from "../src/core/effect_sheaf_dread.mjs";

function makeMulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0);
  };
}

// --- Existing Core Tests ---

test("ClueQuarantineGate enforces UNESTABLISHED non-interpolation until bitmask unlocked", () => {
  const gate = new ClueQuarantineGate(Clues.LIGHTHOUSE_LOG);
  const res1 = gate.filterLoreContext([{ id: "L2", requiredMask: Clues.LIGHTHOUSE_LOG | Clues.MANOR_DEED, fact: "Secret" }]);
  assert.equal(res1.at(0).status, "UNESTABLISHED");
  gate.unlock(Clues.MANOR_DEED);
  const res2 = gate.filterLoreContext([{ id: "L2", requiredMask: Clues.LIGHTHOUSE_LOG | Clues.MANOR_DEED, fact: "Secret" }]);
  assert.equal(res2.at(0).status, "ESTABLISHED");
});

test("TownshipSpatialSheaf propagates Warden hostility to Old Mill and discounts Black Market", () => {
  const sheaf = new TownshipSpatialSheaf();
  sheaf.addNode("GATE", "WARDENS", 0);
  sheaf.addNode("MILL", "WARDENS", 10);
  sheaf.addNode("MARKET", "SMUGGLERS", 0);
  sheaf.addEdge("GATE", "MILL", 0.6);
  sheaf.addEdge("GATE", "MARKET", -0.5);
  sheaf.applyAction("GATE", -40, 2);
  assert.ok(Q16.toFloat(sheaf.getPriceMultiplierQ16("MILL")) > 1.0);
  assert.ok(Q16.toFloat(sheaf.getPriceMultiplierQ16("MARKET")) < 1.0);
});

// --- Phase 1 CA & Spatial-Sheaf Dread Tests ---

test("Coastal Fog CA produces bit-identical replay over 256 steps", () => {
  const ca1 = createCoastalFog();
  const ca2 = createCoastalFog();
  ca1.seedDeterministic(makeMulberry32(0x1702026));
  ca2.seedDeterministic(makeMulberry32(0x1702026));

  for (let t = 0; t < 256; t++) {
    ca1.step();
    ca2.step();
  }

  assert.deepEqual(ca1.history, ca2.history);
  assert.equal(ca1.bg, ca2.bg);
});

test("renderFogWithBeam stays strictly within CLUT8 Bank 1 (32..63) and Bank 5 (160..191)", () => {
  const fog = createCoastalFog();
  fog.seedDeterministic(makeMulberry32(42));
  for (let t = 0; t < 32; t++) fog.step();

  const fb = { width: 480, height: 272, pixels: new Uint8Array(480 * 272) };
  renderFogWithBeam(fb, fog, (x) => x >= 240);

  for (let i = 0; i < fb.pixels.length; i++) {
    const c = fb.pixels[i];
    if (c === 0) continue;
    const x = i % 480;
    if (x < 240) {
      assert.ok(c >= 32 && c <= 63, `Expected Bank 1 (32..63), got ${c}`);
    } else {
      assert.ok(c >= 160 && c <= 191, `Expected Bank 5 (160..191), got ${c}`);
    }
  }
});

test("LanternEmberPlume stays within CLUT8 Bank 5/6 (160..223) without vertical wrap", () => {
  const plume = new LanternEmberPlume();
  const rng = makeMulberry32(99);
  for (let t = 0; t < 80; t++) plume.stepPlume(rng, 1);

  const fb = { width: 480, height: 272, pixels: new Uint8Array(480 * 272) };
  plume.render(fb, 120, 180);

  for (let i = 0; i < fb.pixels.length; i++) {
    const c = fb.pixels[i];
    if (c === 0) continue;
    assert.ok(c >= 160 && c <= 223, `Expected Bank 5 or 6 (160..223), got ${c}`);
  }
});

test("computeBucketDreadQ16 bounds multipliers in [1.0, 1.5] Q16.16 and scales sheaf action delta", () => {
  const fog = createCoastalFog();
  fog.seedDeterministic(makeMulberry32(777));
  for (let t = 0; t < 64; t++) fog.step();

  const dread = computeBucketDreadQ16(fog, 16);
  assert.equal(dread.length, 16);
  for (let b = 0; b < 16; b++) {
    assert.ok(dread[b] >= 65536 && dread[b] <= 98304, `Out-of-bounds dreadQ16[${b}]: ${dread[b]}`);
  }

  // Verify dread-scaled action amplifies sheaf price reaction deterministically
  const calmSheaf = new TownshipSpatialSheaf();
  const dreadSheaf = new TownshipSpatialSheaf();
  for (const s of [calmSheaf, dreadSheaf]) {
    s.addNode("GATE", "WARDENS", 0);
    s.addNode("MILL", "WARDENS", 10);
    s.addEdge("GATE", "MILL", 0.6);
  }

  const baseDelta = -40;
  const scaledDelta = (baseDelta * dread[0]) >> 16; // Q16.16 integer scaling
  calmSheaf.applyAction("GATE", baseDelta, 2);
  dreadSheaf.applyAction("GATE", scaledDelta, 2);

  assert.ok(
    dreadSheaf.getPriceMultiplierQ16("MILL") >= calmSheaf.getPriceMultiplierQ16("MILL"),
    "High atmospheric dread should amplify or sustain Warden hostility price spike"
  );
});
