#!/usr/bin/env node
import {
  buildLevels,
  solve,
  buildPrefix,
  findExit,
  Simulator,
  exitWithoutCopies,
} from "./build_campaign.mjs";

const id = parseInt(process.argv[2] || "4", 10);
const lv = buildLevels().find((l) => l.id === id);
if (!lv) {
  console.error("No level", id);
  process.exit(1);
}

console.log("=== Level", id, lv.title, "===");
lv.rows.forEach((r, i) => console.log(String(i).padStart(2), r));
console.log("plates:", JSON.stringify(lv.plates));
console.log("impasse (exit w/o copies):", exitWithoutCopies(lv));

const prefix = buildPrefix(lv);
console.log("buildPrefix:", prefix ? prefix.join(" ") : "FAILED");

if (prefix) {
  const sol = findExit(lv, prefix);
  console.log("findExit:", sol ? `${sol.length} moves` : "FAILED");
  if (sol) {
    const sim = new Simulator(lv);
    console.log("run ok:", sim.run(sol));
    console.log("solution:", sol.join(" "));
  }
}
