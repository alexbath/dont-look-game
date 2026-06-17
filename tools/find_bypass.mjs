import { buildLevels } from "./build_campaign.mjs";

const lv = buildLevels().find((l) => l.id === 4);
lv.rows.forEach((r, i) => console.log(i, r));

const DIRS = [[0, -1], [0, 1], [1, 0], [-1, 0]];
const walls = new Set();
const doors = new Set();
const windows = new Set();
let spawn = [0, 0];
let exit = [0, 0];
for (let y = 0; y < lv.rows.length; y++) {
  for (let x = 0; x < lv.rows[y].length; x++) {
    const c = lv.rows[y][x];
    const k = `${x},${y}`;
    if (c === "#") walls.add(k);
    else if (c === "P") spawn = [x, y];
    else if (c === "E") exit = [x, y];
    else if (c === "D") doors.add(k);
    else if (c === "O") windows.add(k);
  }
}
const doorOpen = Object.fromEntries([...doors].map((d) => [d, false]));
for (const [px, py, dx, dy] of lv.plates) {
  doors.add(`${dx},${dy}`);
  doorOpen[`${dx},${dy}`] = false;
}
const walk = ([x, y]) => {
  const k = `${x},${y}`;
  if (y < 0 || x < 0 || y >= lv.rows.length || x >= lv.rows[y].length) return false;
  if (walls.has(k) || windows.has(k)) return false;
  if (doors.has(k) && !doorOpen[k]) return false;
  return true;
};
const q = [[spawn, ""]];
const vis = new Set([spawn.join(",")]);
while (q.length) {
  const [p, path] = q.shift();
  if (p[0] === exit[0] && p[1] === exit[1]) {
    console.log("BYPASS len", path.length, path);
    process.exit(0);
  }
  for (let d = 0; d < 4; d++) {
    const n = [p[0] + DIRS[d][0], p[1] + DIRS[d][1]];
    const k = n.join(",");
    if (!vis.has(k) && walk(n)) {
      vis.add(k);
      q.push([n, path + "NSEW"[d]]);
    }
  }
}
console.log("no bypass");
