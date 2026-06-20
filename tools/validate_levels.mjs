#!/usr/bin/env node
/** Fast playtest validator for all 20 button levels. */

const N = 0, S = 1, E = 2, W = 3;
const DIRS = { [N]: [0, -1], [S]: [0, 1], [E]: [1, 0], [W]: [-1, 0] };
const NAMES = { [N]: "N", [S]: "S", [E]: "E", [W]: "W" };
const TOK = { N, S, E, W };

class RoomState {
  static fromLevel(level) {
    const walls = new Set(), doors = new Set(), plates = new Set(), darkness = new Set(), windows = new Set();
    let spawn = [0, 0], exitCell = [0, 0];
    for (let y = 0; y < level.rows.length; y++) {
      for (let x = 0; x < level.rows[y].length; x++) {
        const c = `${x},${y}`;
        const ch = level.rows[y][x];
        if (ch === "#") walls.add(c);
        else if (ch === "P") spawn = [x, y];
        else if (ch === "E") exitCell = [x, y];
        else if (ch === "D") doors.add(c);
        else if (ch === "+") plates.add(c);
        else if (ch === "@") darkness.add(c);
        else if (ch === "O") windows.add(c);
      }
    }
    const doorOpen = Object.fromEntries([...doors].map((d) => [d, false]));
    const plateToDoors = {};
    for (const [px, py, dx, dy] of level.plates) {
      const p = `${px},${py}`, d = `${dx},${dy}`;
      plates.add(p);
      doors.add(d);
      doorOpen[d] = false;
      (plateToDoors[p] ??= []).push(d);
    }
    return new RoomState(
      Math.max(...level.rows.map((r) => r.length)),
      level.rows.length,
      spawn,
      exitCell,
      walls,
      doors,
      doorOpen,
      plates,
      plateToDoors,
      darkness,
      windows
    );
  }
  constructor(sizeW, sizeH, spawn, exitCell, walls, doors, doorOpen, plates, plateToDoors, darkness, windows) {
    Object.assign(this, { sizeW, sizeH, spawn, exit: exitCell, walls, doors, doorOpen: { ...doorOpen }, plates, plateToDoors, darkness, windows });
  }
  dup() {
    return new RoomState(this.sizeW, this.sizeH, [...this.spawn], [...this.exit], this.walls, this.doors, { ...this.doorOpen }, this.plates, this.plateToDoors, this.darkness, this.windows);
  }
  inBounds([x, y]) {
    return x >= 0 && y >= 0 && x < this.sizeW && y < this.sizeH;
  }
  walkable(cell) {
    const c = cell.join(",");
    if (!this.inBounds(cell) || this.walls.has(c) || this.windows.has(c)) return false;
    if (this.doors.has(c) && !this.doorOpen[c]) return false;
    return true;
  }
  transparent(cell) {
    const c = cell.join(",");
    if (!this.inBounds(cell) || this.walls.has(c) || this.darkness.has(c)) return false;
    if (this.doors.has(c) && !this.doorOpen[c]) return false;
    return true;
  }
  updatePlates(actors) {
    const s = new Set(actors.map((a) => a.join(",")));
    for (const [plate, linked] of Object.entries(this.plateToDoors)) {
      for (const door of linked) this.doorOpen[door] = s.has(plate);
    }
  }
}

function coneCells(state, origin, facing) {
  const cells = new Set();
  let [cx, cy] = origin;
  let [dx, dy] = DIRS[facing];
  for (let i = 0; i < 12; i++) {
    cx += dx;
    cy += dy;
    if (!state.inBounds([cx, cy]) || !state.transparent([cx, cy])) break;
    cells.add(`${cx},${cy}`);
  }
  return cells;
}

function isSeen(state, origin, facing, target) {
  if (origin[0] === target[0] && origin[1] === target[1]) return false;
  if (state.darkness.has(target.join(","))) return false;
  return coneCells(state, origin, facing).has(target.join(","));
}

class Copy {
  constructor(pos, timeline) {
    this.pos = [...pos];
    this.facing = S;
    this.timeline = timeline;
  }
  tick(t, walkable, blocked) {
    let dir = null;
    for (const [tick, d] of this.timeline) if (tick === t) dir = d;
    if (dir == null) return;
    this.facing = dir;
    const nxt = [this.pos[0] + DIRS[dir][0], this.pos[1] + DIRS[dir][1]];
    if (!blocked.has(nxt.join(",")) && walkable(nxt)) this.pos = nxt;
  }
}

class Simulator {
  constructor(level) {
    this.level = level;
    this.initial = RoomState.fromLevel(level);
    this.reset();
  }
  reset() {
    this.state = this.initial.dup();
    this.player = [...this.state.spawn];
    this.worldTick = 0;
    this.recording = [];
    this.timelines = [];
    this.copies = [];
    this.won = false;
    this.died = false;
  }
  rewind() {
    if (this.won || this.died) return;
    if (this.recording.length) this.timelines.push([...this.recording]);
    this.state = this.initial.dup();
    this.player = [...this.state.spawn];
    this.copies = this.timelines.map((tl) => new Copy(this.state.spawn, tl));
    this.recording = [];
    this.worldTick = 0;
  }
  move(direction) {
    if (this.won || this.died) return;
    const blocked = new Set(this.copies.map((c) => c.pos.join(",")));
    for (const c of this.copies) {
      const b = new Set([...blocked].filter((k) => k !== c.pos.join(",")));
      b.add(this.player.join(","));
      c.tick(this.worldTick, (p) => this.state.walkable(p), b);
    }
    const target = [this.player[0] + DIRS[direction][0], this.player[1] + DIRS[direction][1]];
    const allBlocked = new Set([...blocked, this.player.join(",")]);
    if (!allBlocked.has(target.join(",")) && this.state.walkable(target)) this.player = target;
    this.recording.push([this.worldTick, direction]);
    this.worldTick++;
    this.state.updatePlates([this.player, ...this.copies.map((c) => c.pos)]);
    for (const c of this.copies) {
      if (isSeen(this.state, c.pos, c.facing, this.player)) {
        this.died = true;
        return;
      }
    }
    if (this.player[0] === this.state.exit[0] && this.player[1] === this.state.exit[1]) this.won = true;
  }
  run(tokens) {
    this.reset();
    for (const t of tokens) {
      if (t === "R") this.rewind();
      else this.move(TOK[t]);
      if (this.died) return false;
      if (this.won) return true;
    }
    return this.won;
  }
}

function bfs(walkable, start, goal) {
  const q = [[start, []]];
  const seen = new Set([start.join(",")]);
  while (q.length) {
    const [pos, path] = q.shift();
    if (pos[0] === goal[0] && pos[1] === goal[1]) return path;
    for (const d of [N, S, E, W]) {
      const nxt = [pos[0] + DIRS[d][0], pos[1] + DIRS[d][1]];
      const k = nxt.join(",");
      if (seen.has(k) || !walkable(nxt)) continue;
      seen.add(k);
      q.push([nxt, [...path, d]]);
    }
  }
  return null;
}

function plateOrder(level) {
  const order = [], seen = new Set();
  for (const [px, py] of level.plates.map((p) => [p[0], p[1]])) {
    const k = `${px},${py}`;
    if (!seen.has(k)) {
      order.push([px, py]);
      seen.add(k);
    }
  }
  return order;
}

function exitWithoutCopies(level) {
  const state = RoomState.fromLevel(level);
  const q = [[...state.spawn]];
  const seen = new Set([state.spawn.join(",")]);
  while (q.length) {
    const cell = q.shift();
    if (cell[0] === state.exit[0] && cell[1] === state.exit[1]) return true;
    for (const d of [N, S, E, W]) {
      const nxt = [cell[0] + DIRS[d][0], cell[1] + DIRS[d][1]];
      const k = nxt.join(",");
      if (!seen.has(k) && state.walkable(nxt)) {
        seen.add(k);
        q.push(nxt);
      }
    }
  }
  return false;
}

function buildPrefix(level, plates) {
  const sim = new Simulator(level);
  const tokens = [];
  for (const plate of plates) {
    const path = bfs((p) => sim.state.walkable(p), sim.player, plate);
    if (!path) return null;
    for (const d of path) {
      tokens.push(NAMES[d]);
      sim.move(d);
      if (sim.died) return null;
    }
    tokens.push("R");
    sim.rewind();
  }
  return tokens;
}

function findExit(level, prefix) {
  const q = [[]];
  const visited = new Set();
  const maxLen = 60;
  while (q.length) {
    const suffix = q.shift();
    if (suffix.length > maxLen) continue;
    const tokens = [...prefix, ...suffix];
    const sim = new Simulator(level);
    let ok = true;
    for (const t of tokens) {
      if (t === "R") sim.rewind();
      else sim.move(TOK[t]);
      if (sim.died) {
        ok = false;
        break;
      }
      if (sim.won) return tokens;
    }
    if (!ok) continue;
    const key = `${sim.player.join(",")}|${suffix.length}`;
    if (visited.has(key)) continue;
    visited.add(key);
    for (const t of ["N", "S", "E", "W"]) q.push([...suffix, t]);
  }
  return null;
}

function solve(level) {
  const plates = plateOrder(level);
  const prefix = buildPrefix(level, plates);
  if (!prefix) return null;
  return findExit(level, prefix);
}

function validateRows(level) {
  const w = Math.max(...level.rows.map((r) => r.length));
  return level.rows.flatMap((row, i) => (row.length !== w ? [`row ${i}: ${row.length} != ${w}`] : []));
}

const LEVELS = [
  { id: 1, title: "Hold It", rows: ["##########", "#P..D...E#", "#..+##...#", "##########"], plates: [[3, 2, 4, 1]] },
  { id: 2, title: "Middle Button", rows: ["###########", "#P...D....#", "#....+##..#", "#....##..E#", "###########"], plates: [[5, 2, 5, 1]] },
  { id: 3, title: "Two Buttons", rows: ["#############", "#P..D.......#", "#..+##......#", "#..##.......#", "#....D......#", "#....+##....#", "#....##....E#", "#############"], plates: [[3, 2, 4, 1], [5, 5, 5, 4]] },
  { id: 4, title: "Glass Hall", rows: ["#...............#", "#P..D...........#", "#..+##..........#", "#..##############", "#...............#", "#......##########", "#.....D.........#", "#....+##........#", "##############E##", "#...............#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6]] },
  { id: 5, title: "Long Look", rows: ["#...................#", "#P..D...............#", "#..+##..............#", "#..##################", "#...................#", "#......##############", "#.....D.............#", "#....+##............#", "##################E##", "#...................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6]] },
  { id: 6, title: "Two Timelines", rows: ["#.......................#", "#P..D...................#", "#..+##..................#", "#..######################", "#.......................#", "#......##################", "#.....D.................#", "#....+##................#", "######################E##", "#.......................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6]] },
  { id: 7, title: "Corner Watch", rows: ["#...........................#", "#P..D.......................#", "#..+##......................#", "#..##########################", "#...........................#", "#......######################", "#.....D.....................#", "#....+##....................#", "##########################E##", "#...........................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6]] },
  { id: 8, title: "Plan Ahead", rows: ["#...................#", "#P..D...............#", "#..+##..............#", "#..##################", "#.....D.............#", "#....+##............#", "#....################", "#.......D...........#", "#......+##..........#", "##################E##", "#...................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7]] },
  { id: 9, title: "Button Room", rows: ["#.......................#", "#P..D...................#", "#..+##..................#", "#..######################", "#.....D.................#", "#....+##................#", "#....####################", "#.......D...............#", "#......+##..............#", "#......##################", "#.........D.............#", "#........+##............#", "######################E##", "#.......................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10]] },
  { id: 10, title: "Twin Gates", rows: ["################", "#P..D....D....E#", "#....+##..##...#", "################"], plates: [[5, 2, 4, 1], [5, 2, 9, 1]] },
  { id: 11, title: "The Chain", rows: ["#...........................#", "#P..D.......................#", "#..+##......................#", "#..##########################", "#...........................#", "#......######################", "#.....D.....................#", "#....+##....................#", "#....########################", "#...........................#", "#........####################", "#.......D...................#", "#......+##..................#", "#......######################", "#...........................#", "#..........##################", "#.........D.................#", "#........+##................#", "##########################E##", "#...........................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6], [7, 12, 8, 11], [9, 17, 10, 16]] },
  { id: 12, title: "Watch Your Step", rows: ["#.............................#", "#P..D.........................#", "#..+##........................#", "#..############################", "#.............................#", "#......########################", "#.....D.......................#", "#....+##......................#", "#....##########################", "#.............................#", "#........######################", "#.......D.....................#", "#......+##....................#", "#......########################", "#.............................#", "#..........####################", "#.........D...................#", "#........+##..................#", "#........######################", "#.............................#", "#..........O.##################", "#...........D.................#", "#..........+##................#", "############################E##", "#.............................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6], [7, 12, 8, 11], [9, 17, 10, 16], [11, 22, 12, 21]] },
  { id: 13, title: "Inner Sanctum", rows: ["#...............................#", "#P..D...........................#", "#..+##..........................#", "#..##############################", "#.....D.........................#", "#....+##........................#", "#....############################", "#.......D.......................#", "#......+##......................#", "#......##########################", "#.........D.....................#", "#........+##....................#", "#........########################", "#...........D...................#", "#..........+##..................#", "##############################E##", "#...............................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10], [11, 14, 12, 13]] },
  { id: 14, title: "Six Pack", rows: ["#.................................#", "#P..D.............................#", "#..+##............................#", "#..################################", "#.....D...........................#", "#....+##..........................#", "#....##############################", "#.......D.........................#", "#......+##........................#", "#......############################", "#.........D.......................#", "#........+##......................#", "#........##########################", "#...........D.....................#", "#..........+##....................#", "#..........########################", "#.............D...................#", "#............+##..................#", "################################E##", "#.................................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10], [11, 14, 12, 13], [13, 17, 14, 16]] },
  { id: 15, title: "The Labyrinth", rows: ["#...............................#", "#P..D...........................#", "#..+##..........................#", "#..##############################", "#...............................#", "#......##########################", "#.....D.........................#", "#....+##........................#", "#....############################", "#...............................#", "#........########################", "#.......D.......................#", "#......+##......................#", "#......##########################", "#...............................#", "#..........######################", "#.........D.....................#", "#........+##....................#", "#........########################", "#...............................#", "#............####################", "#...........D...................#", "#..........+##..................#", "##############################E##", "#...............................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6], [7, 12, 8, 11], [9, 17, 10, 16], [11, 22, 12, 21]] },
  { id: 16, title: "Double Duty", rows: ["#................#", "#P..D............#", "#..+##...........#", "#..###############", "#.....D..........#", "#....+##.........#", "#....#############", "#.......D........#", "#......+##.......#", "###############E##", "#................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7]] },
  { id: 17, title: "Seven Hold", rows: ["#.................................#", "#P..D.............................#", "#..+##............................#", "#..################################", "#.....D...........................#", "#....+##..........................#", "#....##############################", "#.......D.........................#", "#......+##........................#", "#......############################", "#.........D.......................#", "#........+##......................#", "#........##########################", "#...........D.....................#", "#..........+##....................#", "#..........########################", "#.............D...................#", "#............+##..................#", "#............######################", "#...............D.................#", "#..............+##................#", "################################E##", "#.................................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10], [11, 14, 12, 13], [13, 17, 14, 16], [15, 20, 16, 19]] },
  { id: 18, title: "The Gauntlet", rows: ["#.................................#", "#P..D.............................#", "#..+##............................#", "#..################################", "#.................................#", "#......############################", "#.....D...........................#", "#....+##..........................#", "#....##############################", "#.................................#", "#........##########################", "#.......D.........................#", "#......+##........................#", "#......############################", "#.................................#", "#..........########################", "#.........D.......................#", "#........+##......................#", "#........##########################", "#.................................#", "#............######################", "#...........D.....................#", "#..........+##....................#", "#..........########################", "#.................................#", "#............O.####################", "#.............D...................#", "#............+##..................#", "################################E##", "#.................................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6], [7, 12, 8, 11], [9, 17, 10, 16], [11, 22, 12, 21], [13, 27, 14, 26]] },
  { id: 19, title: "Master Sequence", rows: ["#...................................#", "#P..D...............................#", "#..+##..............................#", "#..##################################", "#.....D.............................#", "#....+##............................#", "#....################################", "#.......D...........................#", "#......+##..........................#", "#......##############################", "#.........D.........................#", "#........+##........................#", "#........############################", "#...........D.......................#", "#..........+##......................#", "#..........##########################", "#.............D.....................#", "#............+##....................#", "#............########################", "#...............D...................#", "#..............+##..................#", "##################################E##", "#...................................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10], [11, 14, 12, 13], [13, 17, 14, 16], [15, 20, 16, 19]] },
  { id: 20, title: "The Mechanism", rows: ["#.....................................#", "#P..D.................................#", "#..+##................................#", "#..####################################", "#.....D...............................#", "#....+##..............................#", "#....##################################", "#.......D.............................#", "#......+##............................#", "#......################################", "#.........D...........................#", "#........+##..........................#", "#........##############################", "#...........D.........................#", "#..........+##........................#", "#..........############################", "#.............D.......................#", "#............+##......................#", "#............##########################", "#...............D.....................#", "#..............+##....................#", "#..............########################", "#.................D...................#", "#................+##..................#", "####################################E##", "#.....................................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10], [11, 14, 12, 13], [13, 17, 14, 16], [15, 20, 16, 19], [17, 23, 18, 22]] },
];
!/usr/bin/env node
/** Fast playtest validator for all 20 button levels. */

const N = 0, S = 1, E = 2, W = 3;
const DIRS = { [N]: [0, -1], [S]: [0, 1], [E]: [1, 0], [W]: [-1, 0] };
const NAMES = { [N]: "N", [S]: "S", [E]: "E", [W]: "W" };
const TOK = { N, S, E, W };

class RoomState {
  static fromLevel(level) {
    const walls = new Set(), doors = new Set(), plates = new Set(), darkness = new Set(), windows = new Set();
    let spawn = [0, 0], exitCell = [0, 0];
    for (let y = 0; y < level.rows.length; y++) {
      for (let x = 0; x < level.rows[y].length; x++) {
        const c = `${x},${y}`;
        const ch = level.rows[y][x];
        if (ch === "#") walls.add(c);
        else if (ch === "P") spawn = [x, y];
        else if (ch === "E") exitCell = [x, y];
        else if (ch === "D") doors.add(c);
        else if (ch === "+") plates.add(c);
        else if (ch === "@") darkness.add(c);
        else if (ch === "O") windows.add(c);
      }
    }
    const doorOpen = Object.fromEntries([...doors].map((d) => [d, false]));
    const plateToDoors = {};
    for (const [px, py, dx, dy] of level.plates) {
      const p = `${px},${py}`, d = `${dx},${dy}`;
      plates.add(p);
      doors.add(d);
      doorOpen[d] = false;
      (plateToDoors[p] ??= []).push(d);
    }
    return new RoomState(
      Math.max(...level.rows.map((r) => r.length)),
      level.rows.length,
      spawn,
      exitCell,
      walls,
      doors,
      doorOpen,
      plates,
      plateToDoors,
      darkness,
      windows
    );
  }
  constructor(sizeW, sizeH, spawn, exitCell, walls, doors, doorOpen, plates, plateToDoors, darkness, windows) {
    Object.assign(this, { sizeW, sizeH, spawn, exit: exitCell, walls, doors, doorOpen: { ...doorOpen }, plates, plateToDoors, darkness, windows });
  }
  dup() {
    return new RoomState(this.sizeW, this.sizeH, [...this.spawn], [...this.exit], this.walls, this.doors, { ...this.doorOpen }, this.plates, this.plateToDoors, this.darkness, this.windows);
  }
  inBounds([x, y]) {
    return x >= 0 && y >= 0 && x < this.sizeW && y < this.sizeH;
  }
  walkable(cell) {
    const c = cell.join(",");
    if (!this.inBounds(cell) || this.walls.has(c) || this.windows.has(c)) return false;
    if (this.doors.has(c) && !this.doorOpen[c]) return false;
    return true;
  }
  transparent(cell) {
    const c = cell.join(",");
    if (!this.inBounds(cell) || this.walls.has(c) || this.darkness.has(c)) return false;
    if (this.doors.has(c) && !this.doorOpen[c]) return false;
    return true;
  }
  updatePlates(actors) {
    const s = new Set(actors.map((a) => a.join(",")));
    for (const [plate, linked] of Object.entries(this.plateToDoors)) {
      for (const door of linked) this.doorOpen[door] = s.has(plate);
    }
  }
}

function coneCells(state, origin, facing) {
  const cells = new Set();
  let [cx, cy] = origin;
  let [dx, dy] = DIRS[facing];
  for (let i = 0; i < 12; i++) {
    cx += dx;
    cy += dy;
    if (!state.inBounds([cx, cy]) || !state.transparent([cx, cy])) break;
    cells.add(`${cx},${cy}`);
  }
  return cells;
}

function isSeen(state, origin, facing, target) {
  if (origin[0] === target[0] && origin[1] === target[1]) return false;
  if (state.darkness.has(target.join(","))) return false;
  return coneCells(state, origin, facing).has(target.join(","));
}

class Copy {
  constructor(pos, timeline) {
    this.pos = [...pos];
    this.facing = S;
    this.timeline = timeline;
  }
  tick(t, walkable, blocked) {
    let dir = null;
    for (const [tick, d] of this.timeline) if (tick === t) dir = d;
    if (dir == null) return;
    this.facing = dir;
    const nxt = [this.pos[0] + DIRS[dir][0], this.pos[1] + DIRS[dir][1]];
    if (!blocked.has(nxt.join(",")) && walkable(nxt)) this.pos = nxt;
  }
}

class Simulator {
  constructor(level) {
    this.level = level;
    this.initial = RoomState.fromLevel(level);
    this.reset();
  }
  reset() {
    this.state = this.initial.dup();
    this.player = [...this.state.spawn];
    this.worldTick = 0;
    this.recording = [];
    this.timelines = [];
    this.copies = [];
    this.won = false;
    this.died = false;
  }
  rewind() {
    if (this.won || this.died) return;
    if (this.recording.length) this.timelines.push([...this.recording]);
    this.state = this.initial.dup();
    this.player = [...this.state.spawn];
    this.copies = this.timelines.map((tl) => new Copy(this.state.spawn, tl));
    this.recording = [];
    this.worldTick = 0;
  }
  move(direction) {
    if (this.won || this.died) return;
    const blocked = new Set(this.copies.map((c) => c.pos.join(",")));
    for (const c of this.copies) {
      const b = new Set([...blocked].filter((k) => k !== c.pos.join(",")));
      b.add(this.player.join(","));
      c.tick(this.worldTick, (p) => this.state.walkable(p), b);
    }
    const target = [this.player[0] + DIRS[direction][0], this.player[1] + DIRS[direction][1]];
    const allBlocked = new Set([...blocked, this.player.join(",")]);
    if (!allBlocked.has(target.join(",")) && this.state.walkable(target)) this.player = target;
    this.recording.push([this.worldTick, direction]);
    this.worldTick++;
    this.state.updatePlates([this.player, ...this.copies.map((c) => c.pos)]);
    for (const c of this.copies) {
      if (isSeen(this.state, c.pos, c.facing, this.player)) {
        this.died = true;
        return;
      }
    }
    if (this.player[0] === this.state.exit[0] && this.player[1] === this.state.exit[1]) this.won = true;
  }
  run(tokens) {
    this.reset();
    for (const t of tokens) {
      if (t === "R") this.rewind();
      else this.move(TOK[t]);
      if (this.died) return false;
      if (this.won) return true;
    }
    return this.won;
  }
}

function bfs(walkable, start, goal) {
  const q = [[start, []]];
  const seen = new Set([start.join(",")]);
  while (q.length) {
    const [pos, path] = q.shift();
    if (pos[0] === goal[0] && pos[1] === goal[1]) return path;
    for (const d of [N, S, E, W]) {
      const nxt = [pos[0] + DIRS[d][0], pos[1] + DIRS[d][1]];
      const k = nxt.join(",");
      if (seen.has(k) || !walkable(nxt)) continue;
      seen.add(k);
      q.push([nxt, [...path, d]]);
    }
  }
  return null;
}

function plateOrder(level) {
  const order = [], seen = new Set();
  for (const [px, py] of level.plates.map((p) => [p[0], p[1]])) {
    const k = `${px},${py}`;
    if (!seen.has(k)) {
      order.push([px, py]);
      seen.add(k);
    }
  }
  return order;
}

function exitWithoutCopies(level) {
  const state = RoomState.fromLevel(level);
  const q = [[...state.spawn]];
  const seen = new Set([state.spawn.join(",")]);
  while (q.length) {
    const cell = q.shift();
    if (cell[0] === state.exit[0] && cell[1] === state.exit[1]) return true;
    for (const d of [N, S, E, W]) {
      const nxt = [cell[0] + DIRS[d][0], cell[1] + DIRS[d][1]];
      const k = nxt.join(",");
      if (!seen.has(k) && state.walkable(nxt)) {
        seen.add(k);
        q.push(nxt);
      }
    }
  }
  return false;
}

function buildPrefix(level, plates) {
  const sim = new Simulator(level);
  const tokens = [];
  for (const plate of plates) {
    const path = bfs((p) => sim.state.walkable(p), sim.player, plate);
    if (!path) return null;
    for (const d of path) {
      tokens.push(NAMES[d]);
      sim.move(d);
      if (sim.died) return null;
    }
    tokens.push("R");
    sim.rewind();
  }
  return tokens;
}

function findExit(level, prefix) {
  const q = [[]];
  const visited = new Set();
  const maxLen = 60;
  while (q.length) {
    const suffix = q.shift();
    if (suffix.length > maxLen) continue;
    const tokens = [...prefix, ...suffix];
    const sim = new Simulator(level);
    let ok = true;
    for (const t of tokens) {
      if (t === "R") sim.rewind();
      else sim.move(TOK[t]);
      if (sim.died) {
        ok = false;
        break;
      }
      if (sim.won) return tokens;
    }
    if (!ok) continue;
    const key = `${sim.player.join(",")}|${suffix.length}`;
    if (visited.has(key)) continue;
    visited.add(key);
    for (const t of ["N", "S", "E", "W"]) q.push([...suffix, t]);
  }
  return null;
}

function solve(level) {
  const plates = plateOrder(level);
  const prefix = buildPrefix(level, plates);
  if (!prefix) return null;
  return findExit(level, prefix);
}

function validateRows(level) {
  const w = Math.max(...level.rows.map((r) => r.length));
  return level.rows.flatMap((row, i) => (row.length !== w ? [`row ${i}: ${row.length} != ${w}`] : []));
}

const LEVELS = [
  { id: 1, title: "Hold It", rows: ["##########", "#P..D...E#", "#..+##...#", "##########"], plates: [[3, 2, 4, 1]] },
  { id: 2, title: "Middle Button", rows: ["###########", "#P...D....#", "#....+##..#", "#....##..E#", "###########"], plates: [[5, 2, 5, 1]] },
  { id: 3, title: "Two Buttons", rows: ["#############", "#P..D.......#", "#..+##......#", "#..##.......#", "#....D......#", "#....+##....#", "#....##....E#", "#############"], plates: [[3, 2, 4, 1], [5, 5, 5, 4]] },
  { id: 4, title: "Glass Hall", rows: ["#...............#", "#P..D...........#", "#..+##..........#", "#..##############", "#...............#", "#......##########", "#.....D.........#", "#....+##........#", "##############E##", "#...............#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6]] },
  { id: 5, title: "Long Look", rows: ["#...................#", "#P..D...............#", "#..+##..............#", "#..##################", "#...................#", "#......##############", "#.....D.............#", "#....+##............#", "##################E##", "#...................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6]] },
  { id: 6, title: "Two Timelines", rows: ["#.......................#", "#P..D...................#", "#..+##..................#", "#..######################", "#.......................#", "#......##################", "#.....D.................#", "#....+##................#", "######################E##", "#.......................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6]] },
  { id: 7, title: "Corner Watch", rows: ["#...........................#", "#P..D.......................#", "#..+##......................#", "#..##########################", "#...........................#", "#......######################", "#.....D.....................#", "#....+##....................#", "##########################E##", "#...........................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6]] },
  { id: 8, title: "Plan Ahead", rows: ["#...................#", "#P..D...............#", "#..+##..............#", "#..##################", "#.....D.............#", "#....+##............#", "#....################", "#.......D...........#", "#......+##..........#", "##################E##", "#...................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7]] },
  { id: 9, title: "Button Room", rows: ["#.......................#", "#P..D...................#", "#..+##..................#", "#..######################", "#.....D.................#", "#....+##................#", "#....####################", "#.......D...............#", "#......+##..............#", "#......##################", "#.........D.............#", "#........+##............#", "######################E##", "#.......................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10]] },
  { id: 10, title: "Twin Gates", rows: ["################", "#P..D....D....E#", "#....+##..##...#", "################"], plates: [[5, 2, 4, 1], [5, 2, 9, 1]] },
  { id: 11, title: "The Chain", rows: ["#...........................#", "#P..D.......................#", "#..+##......................#", "#..##########################", "#...........................#", "#......######################", "#.....D.....................#", "#....+##....................#", "#....########################", "#...........................#", "#........####################", "#.......D...................#", "#......+##..................#", "#......######################", "#...........................#", "#..........##################", "#.........D.................#", "#........+##................#", "##########################E##", "#...........................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6], [7, 12, 8, 11], [9, 17, 10, 16]] },
  { id: 12, title: "Watch Your Step", rows: ["#.............................#", "#P..D.........................#", "#..+##........................#", "#..############################", "#.............................#", "#......########################", "#.....D.......................#", "#....+##......................#", "#....##########################", "#.............................#", "#........######################", "#.......D.....................#", "#......+##....................#", "#......########################", "#.............................#", "#..........####################", "#.........D...................#", "#........+##..................#", "#........######################", "#.............................#", "#..........O.##################", "#...........D.................#", "#..........+##................#", "############################E##", "#.............................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6], [7, 12, 8, 11], [9, 17, 10, 16], [11, 22, 12, 21]] },
  { id: 13, title: "Inner Sanctum", rows: ["#...............................#", "#P..D...........................#", "#..+##..........................#", "#..##############################", "#.....D.........................#", "#....+##........................#", "#....############################", "#.......D.......................#", "#......+##......................#", "#......##########################", "#.........D.....................#", "#........+##....................#", "#........########################", "#...........D...................#", "#..........+##..................#", "##############################E##", "#...............................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10], [11, 14, 12, 13]] },
  { id: 14, title: "Six Pack", rows: ["#.................................#", "#P..D.............................#", "#..+##............................#", "#..################################", "#.....D...........................#", "#....+##..........................#", "#....##############################", "#.......D.........................#", "#......+##........................#", "#......############################", "#.........D.......................#", "#........+##......................#", "#........##########################", "#...........D.....................#", "#..........+##....................#", "#..........########################", "#.............D...................#", "#............+##..................#", "################################E##", "#.................................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10], [11, 14, 12, 13], [13, 17, 14, 16]] },
  { id: 15, title: "The Labyrinth", rows: ["#...............................#", "#P..D...........................#", "#..+##..........................#", "#..##############################", "#...............................#", "#......##########################", "#.....D.........................#", "#....+##........................#", "#....############################", "#...............................#", "#........########################", "#.......D.......................#", "#......+##......................#", "#......##########################", "#...............................#", "#..........######################", "#.........D.....................#", "#........+##....................#", "#........########################", "#...............................#", "#............####################", "#...........D...................#", "#..........+##..................#", "##############################E##", "#...............................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6], [7, 12, 8, 11], [9, 17, 10, 16], [11, 22, 12, 21]] },
  { id: 16, title: "Double Duty", rows: ["#................#", "#P..D............#", "#..+##...........#", "#..###############", "#.....D..........#", "#....+##.........#", "#....#############", "#.......D........#", "#......+##.......#", "###############E##", "#................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7]] },
  { id: 17, title: "Seven Hold", rows: ["#.................................#", "#P..D.............................#", "#..+##............................#", "#..################################", "#.....D...........................#", "#....+##..........................#", "#....##############################", "#.......D.........................#", "#......+##........................#", "#......############################", "#.........D.......................#", "#........+##......................#", "#........##########################", "#...........D.....................#", "#..........+##....................#", "#..........########################", "#.............D...................#", "#............+##..................#", "#............######################", "#...............D.................#", "#..............+##................#", "################################E##", "#.................................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10], [11, 14, 12, 13], [13, 17, 14, 16], [15, 20, 16, 19]] },
  { id: 18, title: "The Gauntlet", rows: ["#.................................#", "#P..D.............................#", "#..+##............................#", "#..################################", "#.................................#", "#......############################", "#.....D...........................#", "#....+##..........................#", "#....##############################", "#.................................#", "#........##########################", "#.......D.........................#", "#......+##........................#", "#......############################", "#.................................#", "#..........########################", "#.........D.......................#", "#........+##......................#", "#........##########################", "#.................................#", "#............######################", "#...........D.....................#", "#..........+##....................#", "#..........########################", "#.................................#", "#............O.####################", "#.............D...................#", "#............+##..................#", "################################E##", "#.................................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6], [7, 12, 8, 11], [9, 17, 10, 16], [11, 22, 12, 21], [13, 27, 14, 26]] },
  { id: 19, title: "Master Sequence", rows: ["#...................................#", "#P..D...............................#", "#..+##..............................#", "#..##################################", "#.....D.............................#", "#....+##............................#", "#....################################", "#.......D...........................#", "#......+##..........................#", "#......##############################", "#.........D.........................#", "#........+##........................#", "#........############################", "#...........D.......................#", "#..........+##......................#", "#..........##########################", "#.............D.....................#", "#............+##....................#", "#............########################", "#...............D...................#", "#..............+##..................#", "##################################E##", "#...................................#"], plates: [[3, 2, 4, 1], [5, 5, 6, 4], [7, 8, 8, 7], [9, 11, 10, 10], [11, 14, 12, 13], [13, 17, 14, 16], [15, 20, 16, 19]] },
  { id: 20, title: "The Mechanism", rows: ["#.....................................#", "#P..D.................................#", "#..+##................................#", "#..####################################", "#.....................................#", "#......################################", "#.....D...............................#", "#....+##..............................#", "#....##################################", "#.....................................#", "#........##############################", "#.......D.............................#", "#......+##............................#", "#......################################", "#.....................................#", "#..........############################", "#.........D...........................#", "#........+##..........................#", "#........##############################", "#.....................................#", "#............##########################", "#...........D.........................#", "#..........+##........................#", "#..........############################", "#.....................................#", "#..............########################", "#.............D.......................#", "#............+##......................#", "#............##########################", "#.....................................#", "#.............O..######################", "#...............D.....................#", "#..............+##....................#", "#..............########################", "#.....................................#", "#.............O....####################", "#.................D...................#", "#................+##..................#", "####################################E##", "#.....................................#"], plates: [[3, 2, 4, 1], [5, 7, 6, 6], [7, 12, 8, 11], [9, 17, 10, 16], [11, 22, 12, 21], [13, 27, 14, 26], [15, 32, 16, 31], [17, 37, 18, 36]] },
];


let failures = 0;
const solutions = {};

for (const level of LEVELS) {
  process.stdout.write(`L${String(level.id).padStart(2, "0")} ${level.title} ... `);
  const rowErrs = validateRows(level);
  if (rowErrs.length) {
    console.log("ROW ERR", rowErrs[0]);
    failures++;
    continue;
  }
  if (exitWithoutCopies(level)) {
    console.log("NO IMPASSE");
    failures++;
    continue;
  }
  const script = solve(level);
  if (!script || !new Simulator(level).run(script)) {
    console.log("UNSOLVABLE");
    failures++;
    continue;
  }
  solutions[level.id] = script.join(" ");
  console.log(`OK (${script.length} moves)`);
}

console.log(`\n${LEVELS.length - failures}/${LEVELS.length} passed`);
if (failures === 0) {
  console.log("\n--- SOLUTIONS ---");
  for (const [id, sol] of Object.entries(solutions).sort((a, b) => a[0] - b[0])) {
    console.log(`L${String(id).padStart(2, "0")}: ${sol}`);
  }
}
process.exit(failures ? 1 : 0);
