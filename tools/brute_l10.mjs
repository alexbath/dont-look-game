import { buildLevels, Simulator } from "./build_campaign.mjs";

const lv = buildLevels().find((l) => l.id === 10);
const prefix = "S E E E E R".split(" ");
const TOK = { N: 0, S: 1, E: 2, W: 3 };

function run(tokens) {
  const sim = new Simulator(lv);
  for (const t of tokens) {
    if (t === "R") sim.rewind();
    else sim.move(TOK[t]);
    if (sim.died) return "died";
    if (sim.won) return "won";
  }
  return "open";
}

function* seqs(n, chars = "NSEW") {
  if (n === 0) {
    yield [];
    return;
  }
  for (const c of chars) {
    for (const rest of seqs(n - 1, chars)) yield [c, ...rest];
  }
}

for (let n = 1; n <= 16; n++) {
  for (const suf of seqs(n)) {
    const r = run([...prefix, ...suf]);
    if (r === "won") {
      console.log("FOUND", n, [...prefix, ...suf].join(" "));
      process.exit(0);
    }
  }
}
console.log("none found up to 16");
