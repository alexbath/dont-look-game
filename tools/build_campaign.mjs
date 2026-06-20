#!/usr/bin/env node
/**
 * Build campaign levels 1–20, validate, write AllLevels.gd + validate_levels.mjs data.
 * Run: node tools/build_campaign.mjs
 */
import { writeFileSync, readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath, pathToFileURL } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

const N = 0, S = 1, E = 2, W = 3;
const DIRS = { [N]: [0, -1], [S]: [0, 1], [E]: [1, 0], [W]: [-1, 0] };
const NAMES = { [N]: "N", [S]: "S", [E]: "E", [W]: "W" };
const TOK = { N, S, E, W };
const CHAR_TO_DIR = { N: 0, S: 1, E: 2, W: 3 };

// ── grid helpers ───────────────────────────────────────────────────────────────
function blank(w, h) {
  return Array.from({ length: h }, () => "#" + ".".repeat(w - 2) + "#");
}
function set(rows, x, y, ch) {
  rows[y] = rows[y].slice(0, x) + ch + rows[y].slice(x + 1);
}
function fillRect(rows, x, y, w, h, ch) {
  for (let dy = 0; dy < h; dy++)
    for (let dx = 0; dx < w; dx++) set(rows, x + dx, y + dy, ch);
}

/** Standard chamber: door on row y, plate below, ## blocks south bypass (L1/L3 pattern) */
function stampChamber(rows, doorX, plateX, y, { spawn = false, exit = false, exitX = 0 } = {}) {
  if (spawn) set(rows, 1, y, "P");
  set(rows, doorX, y, "D");
  set(rows, plateX, y + 1, "+");
  set(rows, doorX, y + 1, "#");
  set(rows, doorX + 1, y + 1, "#");
  set(rows, plateX, y + 2, "#");
  set(rows, doorX, y + 2, "#");
  set(rows, doorX + 1, y + 2, "#");
  if (exit) set(rows, exitX, y + 2, "E");
}

/** Fill walkable tiles east of limitX on rows y1..y2 — stops side bypass */
function sealEast(rows, y1, y2, limitX) {
  for (let y = y1; y <= y2; y++) {
    for (let x = limitX + 1; x < rows[y].length - 1; x++) {
      if (rows[y][x] === ".") set(rows, x, y, "#");
    }
  }
}

/** 1-tile-wide vertical shaft from y1..y2 at column x */
function verticalShaft(rows, x, y1, y2) {
  for (let y = y1; y <= y2; y++) set(rows, x, y, ".");
}

/** 1-tile-wide horizontal hall from x1..x2 at row y */
function horizontalHall(rows, y, x1, x2) {
  for (let x = x1; x <= x2; x++) set(rows, x, y, ".");
}

/** Wall line with single gap */
function wallRow(rows, y, x1, x2, gapX) {
  for (let x = x1; x <= x2; x++) set(rows, x, y, x === gapX ? "." : "#");
}

// ── simulator (matches game: windows block walk, pass sight) ─────────────────
class RoomState {
  static fromLevel(level) {
    const walls = new Set(), doors = new Set(), windows = new Set(), darkness = new Set();
    let spawn = [0, 0], exitCell = [0, 0];
    for (let y = 0; y < level.rows.length; y++) {
      for (let x = 0; x < level.rows[y].length; x++) {
        const c = `${x},${y}`, ch = level.rows[y][x];
        if (ch === "#") walls.add(c);
        else if (ch === "P") spawn = [x, y];
        else if (ch === "E") exitCell = [x, y];
        else if (ch === "D") doors.add(c);
        else if (ch === "O") windows.add(c);
        else if (ch === "@") darkness.add(c);
      }
    }
    const doorOpen = Object.fromEntries([...doors].map((d) => [d, false]));
    const plateToDoors = {};
    for (const [px, py, dx, dy] of level.plates) {
      const p = `${px},${py}`, d = `${dx},${dy}`;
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
      plateToDoors,
      darkness,
      windows
    );
  }
  constructor(sizeW, sizeH, spawn, exitCell, walls, doors, doorOpen, plateToDoors, darkness, windows) {
    Object.assign(this, { sizeW, sizeH, spawn, exit: exitCell, walls, doors, doorOpen: { ...doorOpen }, plateToDoors, darkness, windows });
  }
  dup() {
    return new RoomState(this.sizeW, this.sizeH, [...this.spawn], [...this.exit], this.walls, this.doors, { ...this.doorOpen }, this.plateToDoors, this.darkness, this.windows);
  }
  walkable(cell) {
    const c = cell.join(",");
    if (cell[0] < 0 || cell[1] < 0 || cell[0] >= this.sizeW || cell[1] >= this.sizeH) return false;
    if (this.walls.has(c) || this.windows.has(c)) return false;
    if (this.doors.has(c) && !this.doorOpen[c]) return false;
    return true;
  }
  transparent(cell) {
    const c = cell.join(",");
    if (cell[0] < 0 || cell[1] < 0 || cell[0] >= this.sizeW || cell[1] >= this.sizeH) return false;
    if (this.walls.has(c) || this.darkness.has(c)) return false;
    if (this.windows.has(c)) return true;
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
    if (cx < 0 || cy < 0 || cx >= state.sizeW || cy >= state.sizeH || !state.transparent([cx, cy])) break;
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
  cloneState() {
    return {
      level: this.level,
      state: this.state.dup(),
      player: [...this.player],
      worldTick: this.worldTick,
      recording: [...this.recording],
      timelines: this.timelines.map((t) => [...t]),
      copies: this.copies.map((c) => ({ pos: [...c.pos], facing: c.facing, timeline: [...c.timeline] })),
      won: this.won,
      died: this.died,
    };
  }
  restoreState(s) {
    this.level = s.level;
    this.state = s.state;
    this.player = [...s.player];
    this.worldTick = s.worldTick;
    this.recording = [...s.recording];
    this.timelines = s.timelines.map((t) => [...t]);
    this.copies = s.copies.map((c) => {
      const cp = new Copy(c.pos, c.timeline);
      cp.facing = c.facing;
      return cp;
    });
    this.won = s.won;
    this.died = s.died;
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

/** BFS move suffix from current sim state to goal without dying */
function findSafeMoves(sim, goal, maxLen = 60) {
  const base = sim.cloneState();
  const q = [[]];
  const visited = new Set();
  while (q.length) {
    const suffix = q.shift();
    if (suffix.length > maxLen) continue;
    const s = new Simulator(sim.level);
    s.restoreState(base);
    let ok = true;
    for (const t of suffix) {
      s.move(t);
      if (s.died) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (s.player[0] === goal[0] && s.player[1] === goal[1]) return suffix.map((d) => NAMES[d]);
    const key = `${s.player.join(",")}|${s.worldTick}|${suffix.length}`;
    if (visited.has(key)) continue;
    visited.add(key);
    for (const d of [N, S, E, W]) q.push([...suffix, d]);
  }
  return null;
}

function buildPrefix(level) {
  const sim = new Simulator(level);
  const tokens = [];
  for (const plate of plateOrder(level)) {
    const path = findSafeMoves(sim, plate, 80);
    if (!path) return null;
    for (const t of path) {
      tokens.push(t);
      sim.move(CHAR_TO_DIR[t]);
    }
    tokens.push("R");
    sim.rewind();
  }
  return tokens;
}

function findExit(level, prefix) {
  const q = [[]];
  const visited = new Set();
  const maxLen = 280;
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
    const key = `${sim.player.join(",")}|${sim.worldTick}|${suffix.length}`;
    if (visited.has(key)) continue;
    visited.add(key);
    for (const t of ["N", "S", "E", "W"]) q.push([...suffix, t]);
  }
  return null;
}

function solve(level) {
  const prefix = buildPrefix(level);
  if (!prefix) return null;
  return findExit(level, prefix);
}

function validateRows(level) {
  const w = Math.max(...level.rows.map((r) => r.length));
  return level.rows.flatMap((row, i) => (row.length !== w ? [`row ${i}: ${row.length} != ${w}`] : []));
}

// ── level definitions ──────────────────────────────────────────────────────────
function mkLevel(id, title, tutorial, rows, plates) {
  return { id, title, tutorial, rows, plates };
}

/** Seal south bypass on chamber ## row (L3 pattern) */
function sealChamberBypass(rows, doorX, y, width, isLast, exitX) {
  for (let x = doorX + 2; x < width - 1; x++) {
    if (isLast && x === exitX) continue;
    if (rows[y + 2] && rows[y + 2][x] === ".") set(rows, x, y + 2, "#");
  }
  if (isLast) {
    for (let x = 1; x < width - 1; x++) {
      if (x === exitX || x === doorX || x === doorX + 1) continue;
      set(rows, x, y + 2, "#");
    }
  }
}

/** Build impassable vertical stack; east scroll corridor on each door row */
function makeScrollingStack(width, count) {
  const doorX = 4;
  const plateX = 3;
  const exitX = width - 3;
  const height = 2 + count * 3;
  const rows = blank(width, height);
  const plates = [];
  verticalShaft(rows, 1, 1, height - 2);
  verticalShaft(rows, 2, 1, height - 2);
  for (let i = 0; i < count; i++) {
    const y = 1 + i * 3;
    const last = i === count - 1;
    const sectionDoorX = doorX + i * 2;
    const sectionPlateX = sectionDoorX - 1;
    stampChamber(rows, sectionDoorX, sectionPlateX, y, { spawn: i === 0, exit: last, exitX });
    plates.push([sectionPlateX, y + 1, sectionDoorX, y]);
    horizontalHall(rows, y, sectionDoorX + 1, width - 2);
    sealChamberBypass(rows, sectionDoorX, y, width, last, exitX);
  }
  return { rows, plates };
}

/** Stack with window halls between every chamber after the first */
function makeWindowScrollStack(width, count, winX) {
  const doorX = 4;
  const plateX = 3;
  const exitX = width - 3;
  const hallEnd = width - 5;
  const height = 2 + count * 3 + (count - 1) * 2;
  const rows = blank(width, height);
  const plates = [];
  verticalShaft(rows, 1, 1, height - 2);
  verticalShaft(rows, 2, 1, height - 2);
  let y = 1;
  for (let i = 0; i < count; i++) {
    const last = i === count - 1;
    const sectionDoorX = doorX + i * 2;
    const sectionPlateX = sectionDoorX - 1;
    stampChamber(rows, sectionDoorX, sectionPlateX, y, { spawn: i === 0, exit: last, exitX });
    plates.push([sectionPlateX, y + 1, sectionDoorX, y]);
    if (i === 0) horizontalHall(rows, y, sectionDoorX + 1, width - 2);
    else {
      for (let x = sectionDoorX + 1; x < width - 1; x++) set(rows, x, y, "#");
      horizontalHall(rows, y, sectionDoorX + 1, width - 2);
    }
    sealChamberBypass(rows, sectionDoorX, y, width, last, exitX);
    y += 3;
    if (!last) {
      const nextDoorX = doorX + (i + 1) * 2;
      dualLaneHall(rows, y, 5, hallEnd, winX);
      for (let x = hallEnd + 1; x < width - 1; x++) set(rows, x, y + 1, "#");
      for (let x = nextDoorX + 1; x < width - 1; x++) set(rows, x, y + 1, "#");
      const nextDoorRow = y + 2;
      verticalShaft(rows, nextDoorX, y, nextDoorRow);
      y += 2;
    }
  }
  return { rows, plates };
}

/** Two chambers with dual-lane window hall between (L3-style impassable core) */
function twoWindowChamber(w, hallEnd, winX, exitX) {
  const doorX = 4;
  const plateX = 3;
  const d2 = hallEnd - 1;
  const p2 = hallEnd - 2;
  const rows = blank(w, 11);
  verticalShaft(rows, 1, 1, 8);
  verticalShaft(rows, 2, 1, 8);
  stampChamber(rows, doorX, plateX, 1, { spawn: true });
  horizontalHall(rows, 1, doorX + 1, w - 2);
  sealChamberBypass(rows, doorX, 1, w, false, exitX);
  dualLaneHall(rows, 4, 5, hallEnd, winX);
  verticalShaft(rows, hallEnd, 4, 5);
  for (let x = 3; x < w - 1; x++) {
    if (x === hallEnd || x === hallEnd - 1) continue;
    set(rows, x, 6, "#");
  }
  verticalShaft(rows, 1, 4, 6);
  verticalShaft(rows, hallEnd, 4, 6);
  stampChamber(rows, d2, p2, 7, { exit: true, exitX });
  for (let x = 3; x < d2; x++) set(rows, x, 7, "#");
  horizontalHall(rows, 7, d2 + 1, w - 2);
  sealChamberBypass(rows, d2, 7, w, true, exitX);
  for (let x = 3; x < w - 1; x++) {
    if (x === d2 || x === exitX) continue;
    if (rows[8][x] === ".") set(rows, x, 8, "#");
  }
  verticalShaft(rows, d2, 4, 7);
  return {
    rows,
    plates: [[plateX, 2, doorX, 1], [p2, 8, d2, 7]],
  };
}

/** Two-lane hall: row y = safe upper, row y+1 = copy lane with window */
function dualLaneHall(rows, y, x1, x2, windowX) {
  for (let x = x1; x <= x2; x++) {
    set(rows, x, y, ".");
    set(rows, x, y + 1, x === windowX ? "O" : ".");
  }
}

/** Open east-west corridor on row y (does not wall other tiles) */
function openHall(rows, y, x1, x2) {
  for (let x = x1; x <= x2; x++) set(rows, x, y, ".");
}

function twinGatesLevel() {
  const rows = ["################", "#P..D....D....E#", "#....+##..##...#", "################"];
  return mkLevel(
    10,
    "Twin Gates",
    "One plate opens both doors. REWIND once, then cross both doors on the row above your copy.",
    rows,
    [[5, 2, 4, 1], [5, 2, 9, 1]]
  );
}

function doubleDutyLevel() {
  const s = makeScrollingStack(18, 3);
  return mkLevel(
    16,
    "Double Duty",
    "Three plates in a tight stack — plan both early rewinds before the long east run.",
    s.rows,
    s.plates
  );
}

function buildLevels() {
  const levels = [];

  levels.push(mkLevel(1, "Hold It", "Drop to the plate below. REWIND — your copy holds it. Walk through the door to the exit.",
    ["##########", "#P..D...E#", "#..+##...#", "##########"], [[3, 2, 4, 1]]));
  levels.push(mkLevel(2, "Middle Button", "Reach the center plate below. REWIND. Return north and cross the open door.",
    ["###########", "#P...D....#", "#....+##..#", "#....##..E#", "###########"], [[5, 2, 5, 1]]));
  levels.push(mkLevel(3, "Two Buttons", "Drop to the first plate — REWIND. Pass the open door, reach the second plate deeper in — REWIND again. Dodge both copies on the row above each button.",
    ["#############", "#P..D.......#", "#..+##......#", "#..##.......#", "#....D......#", "#....+##....#", "#....##....E#", "#############"], [[3, 2, 4, 1], [5, 5, 5, 4]]));

  // 4–7 — two-chamber window scroll (progressively wider)
  {
    const s = makeWindowScrollStack(17, 2, 8);
    levels.push(mkLevel(4, "Glass Hall", "Press the plate, REWIND. Take the upper hall east — the window exposes the lower lane to your copy.",
      s.rows, s.plates));
  }
  {
    const s = makeWindowScrollStack(21, 2, 10);
    levels.push(mkLevel(5, "Long Look", "A longer forced hall. Stay on the top lane past the glass on your final run.",
      s.rows, s.plates));
  }
  {
    const s = makeWindowScrollStack(25, 2, 11);
    levels.push(mkLevel(6, "Two Timelines", "Two plates and a wide glass hall. The window punishes shortcuts.",
      s.rows, s.plates));
  }
  {
    const s = makeWindowScrollStack(29, 2, 12);
    levels.push(mkLevel(7, "Corner Watch", "The hall keeps going. Read the window before you commit to a lane.",
      s.rows, s.plates));
  }

  // 8–9 — three/four plate scrolling stacks
  {
    const s = makeScrollingStack(21, 3);
    levels.push(mkLevel(8, "Plan Ahead", "Three doors in one column. Scroll east on each door row after every rewind.",
      s.rows, s.plates));
  }
  {
    const s = makeScrollingStack(25, 4);
    levels.push(mkLevel(9, "Button Room", "Four chained chambers across a wide room.",
      s.rows, s.plates));
  }

  levels.push(twinGatesLevel());

  // 11–12 — window scroll stacks (wide rooms)
  {
    const s = makeWindowScrollStack(29, 4, 10);
    levels.push(mkLevel(11, "The Chain", "Four plates with glass halls between. Stay on the upper lane every time.",
      s.rows, s.plates));
  }
  {
    const s = makeWindowScrollStack(31, 5, 11);
    levels.push(mkLevel(12, "Watch Your Step", "Five plates across a scrolling corridor. Never walk the lower lane on the final pass.",
      s.rows, s.plates));
  }

  // 13 — five chambers (scroll)
  {
    const s = makeScrollingStack(33, 5);
    levels.push(mkLevel(13, "Inner Sanctum", "Five nested doors — wide room, scroll to see it all.",
      s.rows, s.plates));
  }

  // 14 — six chambers (scroll)
  {
    const s = makeScrollingStack(35, 6);
    levels.push(mkLevel(14, "Six Pack", "Six plates across a scrolling vault. Patience and order.",
      s.rows, s.plates));
  }

  // 15 — zigzag window stack
  {
    const s = makeWindowScrollStack(33, 5, 12);
    levels.push(mkLevel(15, "The Labyrinth", "Five plates with window halls. Plan the full route before you move.",
      s.rows, s.plates));
  }

  levels.push(doubleDutyLevel());

  // 17 — seven plates (scroll)
  {
    const s = makeScrollingStack(35, 7);
    levels.push(mkLevel(17, "Seven Hold", "Seven plates in the longest chain yet. Scroll to plan ahead.",
      s.rows, s.plates));
  }

  // 18 — six chambers with windows
  {
    const s = makeWindowScrollStack(35, 6, 13);
    levels.push(mkLevel(18, "The Gauntlet", "Six window halls, six rewinds. Stay high through the whole scrolling run.",
      s.rows, s.plates));
  }

  // 19 — seven chambers wide
  {
    const s = makeScrollingStack(37, 7);
    levels.push(mkLevel(19, "Master Sequence", "Seven doors behind a wide scroll. Penultimate test.",
      s.rows, s.plates));
  }

  // 20 — eight chambers final (scroll stack; window variant is too slow to auto-validate)
  {
    const s = makeScrollingStack(39, 8);
    levels.push(mkLevel(20, "The Mechanism", "Eight plates across the widest room. Scroll east on every door row — one final endurance test.",
      s.rows, s.plates));
  }

  return levels;
}

// ── emit GDScript ──────────────────────────────────────────────────────────────
function emitAllLevels(levels) {
  let out = `class_name AllLevels
extends RefCounted

const E := Direction.Type.EAST
const S := Direction.Type.SOUTH
const W := Direction.Type.WEST
const N := Direction.Type.NORTH


static func get_all() -> Array[LevelData]:
\tvar levels: Array[LevelData] = []
\tfor level in _raw_levels():
\t\tlevels.append(level)
\treturn levels


static func get_by_id(id: int) -> LevelData:
\tfor level in get_all():
\t\tif level.id == id:
\t\t\treturn level
\treturn get_all()[0]


static func count() -> int:
\treturn _raw_levels().size()


static func _raw_levels() -> Array:
\treturn [
\t\t# ── 20 CAMPAIGN LEVELS (validated: hallways + windows + plates) ────────

`;
  for (const lv of levels) {
    out += `\t\tLevelData.make(\n\t\t\t${lv.id}, "${lv.title}",\n\t\t\t"${lv.tutorial.replace(/"/g, '\\"')}",\n\t\t\t[\n`;
    for (const r of lv.rows) out += `\t\t\t\t"${r}",\n`;
    out += `\t\t\t],\n\t\t\t{"plates": [`;
    out += lv.plates.map((p) => `[${p.join(", ")}]`).join(", ");
    out += `]},\n\n`;
  }
  out += `\t]\n`;
  return out;
}

function emitValidatorLevels(levels) {
  let out = "const LEVELS = [\n";
  for (const lv of levels) {
    out += `  { id: ${lv.id}, title: "${lv.title}", rows: [`;
    out += lv.rows.map((r) => `"${r}"`).join(", ");
    out += `], plates: [`;
    out += lv.plates.map((p) => `[${p.join(", ")}]`).join(", ");
    out += `] },\n`;
  }
  out += "];\n";
  return out;
}

export {
  buildLevels,
  solve,
  buildPrefix,
  findExit,
  findSafeMoves,
  Simulator,
  exitWithoutCopies,
  twoWindowChamber,
  makeScrollingStack,
  makeWindowScrollStack,
  twinGatesLevel,
  doubleDutyLevel,
};

// ── main ─────────────────────────────────────────────────────────────────────
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (!isMain) {
  // imported as module
} else {
const levels = buildLevels();
let failures = 0;
const solutions = {};

for (const lv of levels) {
  process.stdout.write(`L${String(lv.id).padStart(2, "0")} ${lv.title} ... `);
  const rowErrs = validateRows(lv);
  if (rowErrs.length) {
    console.log("ROW", rowErrs[0]);
    failures++;
    continue;
  }
  if (exitWithoutCopies(lv)) {
    console.log("NO IMPASSE");
    failures++;
    continue;
  }
  const script = solve(lv);
  if (!script || !new Simulator(lv).run(script)) {
    console.log("UNSOLVABLE");
    failures++;
    continue;
  }
  solutions[lv.id] = script.join(" ");
  console.log(`OK (${script.length})`);
}

console.log(`\n${levels.length - failures}/${levels.length} passed`);
if (failures > 0) process.exit(1);

writeFileSync(join(ROOT, "scripts/levels/AllLevels.gd"), emitAllLevels(levels));
const valPath = join(ROOT, "tools/validate_levels.mjs");
const valSrc = readFileSync(valPath, "utf8");
const start = valSrc.indexOf("const LEVELS = [");
const end = valSrc.indexOf("];\n\nlet failures", start);
writeFileSync(valPath, valSrc.slice(0, start) + emitValidatorLevels(levels) + valSrc.slice(end + 2));
console.log("Wrote AllLevels.gd and validate_levels.mjs");
}
