import { Simulator, solve, buildPrefix, findExit, exitWithoutCopies } from "./build_campaign.mjs";

const variants = [
  {
    name: "doors 4,9",
    rows: ["################", "#P..D....D....E#", "#....+##..##...#", "################"],
    plates: [[5, 2, 4, 1], [5, 2, 9, 1]],
  },
  {
    name: "doors 5,10",
    rows: ["################", "#P..D....D....E#", "#....+##..##...#", "################"],
    plates: [[5, 2, 5, 1], [5, 2, 10, 1]],
  },
  {
    name: "single plate entry both",
    rows: ["################", "#P..D....D....E#", "#....+##..##...#", "################"],
    plates: [[5, 2, 5, 1], [5, 2, 10, 1]],
  },
];

for (const lv of variants) {
  console.log("\n===", lv.name, "===");
  console.log("impasse", exitWithoutCopies(lv));
  const pre = buildPrefix(lv);
  console.log("prefix", pre?.join(" ") || "FAIL");
  const sol = pre ? findExit(lv, pre) : solve(lv);
  console.log("solve", sol ? sol.join(" ") : "FAIL");
}
