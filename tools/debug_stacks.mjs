import {
  makeScrollingStack,
  makeWindowScrollStack,
  exitWithoutCopies,
  solve,
} from "./build_campaign.mjs";

for (const fn of [
  () => makeScrollingStack(21, 3),
  () => makeScrollingStack(25, 4),
  () => makeWindowScrollStack(17, 2, 8),
  () => makeWindowScrollStack(29, 4, 10),
]) {
  const { rows, plates } = fn();
  const lv = { rows, plates };
  console.log(rows[1], "impasse", exitWithoutCopies(lv), "solve", solve(lv) ? "OK" : "FAIL");
}
