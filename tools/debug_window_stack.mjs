import { makeWindowScrollStack, exitWithoutCopies, buildPrefix, solve } from "./build_campaign.mjs";

for (const [w, n, wx] of [
  [17, 2, 8],
  [19, 2, 9],
  [21, 2, 10],
  [23, 2, 11],
]) {
  const { rows, plates } = makeWindowScrollStack(w, n, wx);
  const lv = { id: 0, rows, plates };
  console.log("\n===", w, n, "===");
  rows.forEach((r, i) => console.log(String(i).padStart(2), r));
  console.log("impasse", exitWithoutCopies(lv));
  console.log("prefix", buildPrefix(lv) ? "OK" : "FAIL");
  console.log("solve", solve(lv) ? "OK" : "FAIL");
}
