import { buildLevels, Simulator, buildPrefix } from "./build_campaign.mjs";

const lv = buildLevels().find((l) => l.id === 10);
const pre = buildPrefix(lv);
console.log("prefix", pre?.join(" "));
const sim = new Simulator(lv);
for (const t of pre) {
  if (t === "R") sim.rewind();
  else sim.move({ N: 0, S: 1, E: 2, W: 3 }[t]);
}
console.log("after prefix player", sim.player, "copy", sim.copies[0]?.pos, "facing", sim.copies[0]?.facing);
for (let i = 0; i < 14; i++) {
  sim.move(2);
  if (sim.died) {
    console.log("died at", i, sim.player);
    break;
  }
  if (sim.won) {
    console.log("won at", i, sim.player);
    break;
  }
}
console.log("final", { won: sim.won, died: sim.died, pos: sim.player });
