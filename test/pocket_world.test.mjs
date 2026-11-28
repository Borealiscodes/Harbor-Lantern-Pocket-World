import test from "node:test";
import assert from "node:assert/strict";
import { Q16, DeterministicWorldClock, Clues, ClueQuarantineGate, TownshipSpatialSheaf } from "../src/pocket_world_core.mjs";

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
