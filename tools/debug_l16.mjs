import { doubleDutyLevel, solve, buildPrefix, exitWithoutCopies } from "./build_campaign.mjs";

const lv = doubleDutyLevel();
lv.rows.forEach((r, i) => console.log(i, r));
console.log("impasse", exitWithoutCopies(lv));
console.log("prefix", buildPrefix(lv)?.join(" ") || "FAIL");
console.log("solve", solve(lv)?.join(" ") || "FAIL");
