#!/usr/bin/env node
import { Simulator, checkUnreachableExit, N, S, E, W } from "./validate_levels.mjs";

const LEVELS = [
  {
    id: 1,
    title: "First Hold",
    rows: ["##########", "#P..D...E#", "#..+.....#", "##########"],
    plates: [[3, 2, 4, 1]],
  },
  {
    id: 2,
    title: "Side Step",
    rows: ["###########", "#P...D....E#", "#...+......#", "###########"],
    plates: [[4, 2, 5, 1]],
  },
  {
    id: 3,
    title: "Middle Button",
    rows: ["###########", "#P....D...#", "#....+....#", "#.......E.#", "###########"],
    plates: [[5, 2, 5, 1]],
  },
  {
    id: 4,
    title: "Two Buttons",
    rows: ["#############", "#P.+D.......#", "#...........#", "#.....+..D.E#", "#############"],
    plates: [
      [2, 1, 4, 1],
      [6, 3, 9, 3],
    ],
  },
  {
    id: 5,
    title: "Deep Press",
    rows: ["#############", "#P.+D.......#", "#...####....#", "#.....+..D.E#", "#############"],
    plates: [
      [2, 1, 4, 1],
      [6, 3, 9, 3],
    ],
  },
  {
    id: 6,
    title: "Eyes On You",
    rows: [
      "#############",
      "#P.+D.......#",
      "#...........#",
      "#....+..D...#",
      "#.........E.#",
      "#############",
    ],
    plates: [
      [2, 1, 4, 1],
      [5, 3, 8, 3],
    ],
  },
  {
    id: 7,
    title: "Three Timelines",
    rows: [
      "#############",
      "#P.+D.......#",
      "#...........#",
      "#....+..D...#",
      "#........+..#",
      "#.........DE#",
      "#############",
    ],
    plates: [
      [2, 1, 4, 1],
      [5, 3, 8, 3],
      [9, 4, 10, 5],
    ],
  },
  {
    id: 8,
    title: "Four Hold",
    rows: [
      "###############",
      "#P.+D.........#",
      "#.............#",
      "#....+..D.....#",
      "#.............#",
      "#........+..D.#",
      "#.............#",
      "#.........+..D#",
      "#............E#",
      "###############",
    ],
    plates: [
      [2, 1, 4, 1],
      [5, 3, 8, 3],
      [9, 5, 12, 5],
      [10, 7, 13, 7],
    ],
  },
  {
    id: 9,
    title: "Plan Ahead",
    rows: [
      "###############",
      "#P.+D.........#",
      "#...####......#",
      "#.......+..D..#",
      "#...####......#",
      "#.......+..D..#",
      "#............E#",
      "###############",
    ],
    plates: [
      [2, 1, 4, 1],
      [8, 3, 11, 3],
      [8, 5, 11, 5],
    ],
  },
  {
    id: 10,
    title: "Button Room",
    rows: [
      "#################",
      "#P.+D...........#",
      "#................#",
      "#....+..D........#",
      "#................#",
      "#........+..D....#",
      "#................#",
      "#..........+..D..#",
      "#................#",
      "#..............+D#",
      "#...............E#",
      "#################",
    ],
    plates: [
      [2, 1, 4, 1],
      [5, 3, 8, 3],
      [9, 5, 12, 5],
      [11, 7, 14, 7],
      [14, 9, 15, 9],
    ],
  },
  {
    id: 11,
    title: "Twin Gates",
    rows: ["#############", "#P..D...D..E#", "#...+........#", "#############"],
    plates: [
      [4, 2, 4, 1],
      [4, 2, 8, 1],
    ],
  },
  {
    id: 12,
    title: "Long Hold",
    rows: ["################", "#P..D..........E#", "#................#", "#...+............#", "################"],
    plates: [[4, 3, 4, 1]],
  },
  {
    id: 13,
    title: "Dual Lock",
    rows: ["###############", "#P....D....D.E#", "#..+.....+...#", "###############"],
    plates: [
      [3, 2, 5, 1],
      [8, 2, 9, 1],
    ],
  },
  {
    id: 14,
    title: "The Triangle",
    rows: [
      "#############",
      "#P....D.....#",
      "#...+.......#",
      "#......+..D.#",
      "#.........E.#",
      "#############",
    ],
    plates: [
      [4, 2, 5, 1],
      [7, 3, 8, 3],
    ],
  },
  {
    id: 15,
    title: "Inner Sanctum",
    rows: [
      "###############",
      "#P.+D.........#",
      "#...#####.....#",
      "#...#...+D....#",
      "#...#.....+..D#",
      "#...#........E#",
      "###############",
    ],
    plates: [
      [2, 1, 4, 1],
      [8, 3, 10, 3],
      [10, 4, 12, 4],
    ],
  },
  {
    id: 16,
    title: "Button Maze",
    rows: [
      "#################",
      "#P.+D...........#",
      "#.####..........#",
      "#.....+..D......#",
      "#.####..........#",
      "#.......+..D....#",
      "#.####..........#",
      "#...........+..D#",
      "#..............E#",
      "#################",
    ],
    plates: [
      [2, 1, 4, 1],
      [6, 3, 9, 3],
      [8, 5, 12, 5],
      [12, 7, 15, 7],
    ],
  },
  {
    id: 17,
    title: "Six Timelines",
    rows: [
      "#################",
      "#P.+D...........#",
      "#................#",
      "#....+..D........#",
      "#................#",
      "#........+..D....#",
      "#................#",
      "#..........+..D..#",
      "#................#",
      "#............+..D#",
      "#...............E#",
      "#################",
    ],
    plates: [
      [2, 1, 4, 1],
      [5, 3, 8, 3],
      [9, 5, 12, 5],
      [11, 7, 14, 7],
      [13, 9, 15, 9],
    ],
  },
  {
    id: 18,
    title: "Weaving Hall",
    rows: [
      "#################",
      "#P.+D...........#",
      "#................#",
      "#....+..D........#",
      "#...####.........#",
      "#.......+..D.....#",
      "#...####.........#",
      "#...........+..D.#",
      "#...............E#",
      "#################",
    ],
    plates: [
      [2, 1, 4, 1],
      [5, 3, 8, 3],
      [8, 5, 12, 5],
      [12, 7, 15, 7],
    ],
  },
  {
    id: 19,
    title: "Seven Keys",
    rows: [
      "###################",
      "#P.+D.............#",
      "#..................#",
      "#....+..D..........#",
      "#..................#",
      "#........+..D......#",
      "#..................#",
      "#..........+..D....#",
      "#..................#",
      "#............+..D..#",
      "#..................#",
      "#..............+..D#",
      "#.................E#",
      "###################",
    ],
    plates: [
      [2, 1, 4, 1],
      [5, 3, 8, 3],
      [9, 5, 12, 5],
      [11, 7, 14, 7],
      [13, 9, 16, 9],
      [15, 11, 17, 11],
    ],
  },
  {
    id: 20,
    title: "Grand Mechanism",
    rows: [
      "#####################",
      "#P.+D...............#",
      "#....................#",
      "#....+..D............#",
      "#....................#",
      "#........+..D........#",
      "#....................#",
      "#..........+..D......#",
      "#....................#",
      "#............+..D....#",
      "#....................#",
      "#..............+..D..#",
      "#....................#",
      "#................+..D#",
      "#...................E#",
      "#####################",
    ],
    plates: [
      [2, 1, 4, 1],
      [5, 3, 8, 3],
      [9, 5, 12, 5],
      [11, 7, 14, 7],
      [13, 9, 16, 9],
      [15, 11, 18, 11],
      [17, 13, 19, 13],
    ],
  },
];

function simStateKey(level, script) {
  const sim = new Simulator(level);
  const tokens = script.trim() ? script.trim().split(/\s+/) : [];
  for (const token of tokens) {
    if (token === "R") sim.rewind();
    else sim.move({ N, S, E, W }[token]);
  }
  if (sim.died || sim.won) return null;
  const copyPos = sim.copies.map((c) => `${c.pos[0]},${c.pos[1]},${c.facing}`).join("|");
  return `${sim.player[0]},${sim.player[1]}|${sim.timelines.length}|${copyPos}|${sim.recording.length}|${sim.worldTick}`;
}

function solveLevel(level, maxSteps = 100, maxRewinds = 8) {
  const queue = [""];
  const seen = new Set([simStateKey(level, "")]);

  while (queue.length) {
    const script = queue.shift();
    const tokens = script.trim() ? script.trim().split(/\s+/) : [];
    const rewinds = tokens.filter((t) => t === "R").length;
    if (tokens.length > maxSteps) continue;

    const sim = new Simulator(level);
    let alive = true;
    for (const token of tokens) {
      if (token === "R") sim.rewind();
      else {
        const r = sim.move({ N, S, E, W }[token]);
        if (r.died) {
          alive = false;
          break;
        }
      }
    }
    if (!alive) continue;

    const actions = ["N", "S", "E", "W"];
    if (sim.recording.length > 0 && rewinds < maxRewinds) actions.push("R");

    for (const name of actions) {
      const nextScript = script ? `${script} ${name}` : name;
      const trial = new Simulator(level).runScript(nextScript);
      if (trial.died) continue;
      if (trial.won) return { script: nextScript, rewinds: (nextScript.match(/\bR\b/g) || []).length };
      const key = simStateKey(level, nextScript);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      queue.push(nextScript);
    }
  }
  return null;
}

function main() {
  const solve = process.argv.includes("--solve");
  const failed = [];

  for (const level of LEVELS) {
    const impasse = checkUnreachableExit(level);
    if (impasse) {
      failed.push({ id: level.id, msg: impasse });
      continue;
    }

    if (solve) {
      process.stdout.write(`Solving ${level.id} ${level.title}... `);
      const result = solveLevel(level, level.id <= 10 ? 80 : 120, level.id <= 10 ? 6 : 10);
      if (!result) {
        failed.push({ id: level.id, msg: "no solution found" });
        console.log("FAIL");
      } else {
        const check = new Simulator(level).runScript(result.script);
        if (check.won) {
          const rCount = (result.script.match(/\bR\b/g) || []).length;
          console.log(`OK (${check.tick} ticks, ${rCount} rewinds)`);
          console.log(`  ${result.script}`);
        } else {
          failed.push({ id: level.id, msg: `solver returned invalid: ${check.message}` });
          console.log("INVALID");
        }
      }
    }
  }

  if (failed.length) {
    console.log("\nFAILURES:");
    for (const f of failed) console.log(`  Level ${f.id}: ${f.msg}`);
    process.exit(1);
  }
  if (solve) console.log(`\nAll ${LEVELS.length} levels solvable.`);
}

main();
