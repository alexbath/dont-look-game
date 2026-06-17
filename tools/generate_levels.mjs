#!/usr/bin/env node
/** Generate + validate 20 button levels (south-exit stack pattern). */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const N = 0, S = 1, E = 2, W = 3;
const DIRS = { [N]: [0, -1], [S]: [0, 1], [E]: [1, 0], [W]: [-1, 0] };
const NAMES = { [N]: "N", [S]: "S", [E]: "E", [W]: "W" };
const TOK = { N, S, E, W };

function border(w) { return "#".repeat(w); }
function row(w, inner) {
  if (inner.length !== w - 2) throw new Error(`inner len ${inner.length} != ${w - 2}: "${inner}"`);
  return `#${inner}#`;
}
function set(s, pos, ch) { return s.slice(0, pos) + ch + s.slice(pos + 1); }
function setX(inner, x, ch) { return set(inner, x - 1, ch); }

/** Stack level-2-style sections: plate below door, ## blocks bypass, exit south of final door. */
function southChain(id, title, tutorial, nPlates) {
  const w = 11 + Math.max(0, nPlates - 1) * 4;
  const inner = () => ".".repeat(w - 2);
  const rows = [border(w)];
  const plates = [];

  for (let i = 0; i < nPlates; i++) {
    const doorX = 5 + i * 4;
    const plateX = doorX - 2;
    const doorY = rows.length;

    let r1 = inner();
    if (i === 0) r1 = setX(r1, 1, "P");
    r1 = setX(r1, doorX, "D");
    rows.push(row(w, r1));

    let r2 = inner();
    r2 = setX(r2, plateX, "+");
    r2 = setX(r2, doorX, "#");
    r2 = setX(r2, doorX + 1, "#");
    rows.push(row(w, r2));
    plates.push([plateX, doorY + 1, doorX, doorY]);

    let r3 = inner();
    r3 = setX(r3, doorX, "#");
    r3 = setX(r3, doorX + 1, "#");
    if (i === nPlates - 1) r3 = setX(r3, doorX + 2, "E");
    rows.push(row(w, r3));
  }
  rows.push(border(w));
  return { id, title, tutorial, rows, plates };
}

function twinGates() {
  return {
    id: 10, title: "Twin Gates", tutorial: "One plate opens TWO doors. REWIND once — both stay open.",
    rows: [border(16), row(16, "P..D....D....E"), row(16, "....+##..##..."), border(16)],
    plates: [[5, 2, 4, 1], [5, 2, 9, 1]],
  };
}

function doubleDuty() {
  return {
    id: 16, title: "Double Duty", tutorial: "Two plates must BOTH stay pressed before the final run.",
    rows: [border(16), row(16, "P..D....D....."), row(16, "..+##..+##...."), row(16, "...###########"), row(16, "........+..D.."), row(16, "........##..E."), border(16)],
    plates: [[3, 2, 4, 1], [7, 2, 9, 1], [8, 4, 11, 4]],
  };
}

const TITLES = [
  "Hold It", "Middle Button", "Two Buttons", "Deep Press", "Eyes On You",
  "Three Timelines", "Four Hold", "Plan Ahead", "Button Room", "Twin Gates",
  "The Chain", "Watch Your Step", "Inner Sanctum", "Six Pack", "The Labyrinth",
  "Double Duty", "Seven Hold", "The Gauntlet", "Master Sequence", "The Mechanism",
];
const HINTS = [
  "Drop to the plate below. REWIND — your copy holds it. Walk through the door.",
  "Reach the center plate below. REWIND. Return north and cross the open door.",
  "First plate → REWIND → second plate → REWIND → exit.",
  "Three plates stacked south. REWIND after each button.",
  "Four sections deep. Stay on the row above each copy's cone.",
  "Five plates. Plan every REWIND before you start.",
  "Six plates in one long chain.",
  "Seven plates — patience and order.",
  "Eight plates woven south.",
  "One plate opens TWO doors. REWIND once — both stay open.",
  "Three chained doors. One REWIND per plate.",
  "Four plates. Slip past copies on the row above.",
  "Five nested doors. Each plate opens the next.",
  "Six plates — every REWIND adds another copy.",
  "Five plates with extra wall columns.",
  "Two early plates must BOTH stay pressed.",
  "Seven plates in the longest chain.",
  "Six plates with staggered wall columns.",
  "Seven plates behind extra walls.",
  "Eight plates — the final button exam.",
];

const LEVELS = [];
for (let i = 1; i <= 20; i++) {
  if (i === 10) LEVELS.push(twinGates());
  else if (i === 16) LEVELS.push(doubleDuty());
  else {
    const n = i <= 9 ? i : i === 11 ? 3 : i === 12 ? 4 : i === 13 ? 5 : i === 14 ? 6 : i === 15 ? 5 : i === 17 ? 7 : i === 18 ? 6 : i === 19 ? 7 : 8;
    LEVELS.push(southChain(i, TITLES[i - 1], HINTS[i - 1], n));
  }
}

// --- simulator ---
class RS {
  static from(l) {
    const walls = new Set(), doors = new Set();
    let spawn = [0, 0], exit = [0, 0];
    for (let y = 0; y < l.rows.length; y++)
      for (let x = 0; x < l.rows[y].length; x++) {
        const c = `${x},${y}`, ch = l.rows[y][x];
        if (ch === "#") walls.add(c);
        else if (ch === "P") spawn = [x, y];
        else if (ch === "E") exit = [x, y];
        else if (ch === "D") doors.add(c);
      }
    const doorOpen = Object.fromEntries([...doors].map((d) => [d, false]));
    const ptd = {};
    for (const [px, py, dx, dy] of l.plates) {
      const p = `${px},${py}`, d = `${dx},${dy}`;
      (ptd[p] ??= []).push(d);
      doors.add(d);
      doorOpen[d] = false;
    }
    return { sizeW: Math.max(...l.rows.map((r) => r.length)), sizeH: l.rows.length, spawn, exit, walls, doors, doorOpen, plateToDoors: ptd };
  }
}
function dup(s) { return { ...s, spawn: [...s.spawn], exit: [...s.exit], doorOpen: { ...s.doorOpen } }; }
function walk(s, c) { const k = c.join(","); return c[0] >= 0 && c[1] >= 0 && c[0] < s.sizeW && c[1] < s.sizeH && !s.walls.has(k) && !(s.doors.has(k) && !s.doorOpen[k]); }
function transp(s, c) { const k = c.join(","); return c[0] >= 0 && c[1] >= 0 && c[0] < s.sizeW && c[1] < s.sizeH && !s.walls.has(k) && !(s.doors.has(k) && !s.doorOpen[k]); }
function upd(s, a) { const set = new Set(a.map((x) => x.join(","))); for (const [p, ds] of Object.entries(s.plateToDoors)) for (const d of ds) s.doorOpen[d] = set.has(p); }
function seen(s, o, f, t) {
  if (o[0] === t[0] && o[1] === t[1]) return false;
  let [x, y] = o, [dx, dy] = DIRS[f];
  for (let i = 0; i < 12; i++) { x += dx; y += dy; if (!transp(s, [x, y])) break; if (x === t[0] && y === t[1]) return true; }
  return false;
}
class Copy { constructor(p, tl) { this.pos = [...p]; this.facing = S; this.timeline = tl; } tick(t, w, b) { let d = null; for (const [tk, di] of this.timeline) if (tk === t) d = di; if (d == null) return; this.facing = d; const n = [this.pos[0] + DIRS[d][0], this.pos[1] + DIRS[d][1]]; if (!b.has(n.join(",")) && w(n)) this.pos = n; } }
class Sim {
  constructor(l) { this.initial = RS.from(l); this.reset(); }
  reset() { this.state = dup(this.initial); this.player = [...this.state.spawn]; this.wt = 0; this.rec = []; this.tls = []; this.copies = []; this.won = false; this.died = false; }
  rewind() { if (this.rec.length) this.tls.push([...this.rec]); this.state = dup(this.initial); this.player = [...this.state.spawn]; this.copies = this.tls.map((t) => new Copy(this.state.spawn, t)); this.rec = []; this.wt = 0; }
  move(d) {
    const bl = new Set(this.copies.map((c) => c.pos.join(",")));
    for (const c of this.copies) { const b = new Set([...bl].filter((k) => k !== c.pos.join(","))); b.add(this.player.join(",")); c.tick(this.wt, (p) => walk(this.state, p), b); }
    const t = [this.player[0] + DIRS[d][0], this.player[1] + DIRS[d][1]];
    if (!bl.has(t.join(",")) && walk(this.state, t)) this.player = t;
    this.rec.push([this.wt, d]); this.wt++;
    upd(this.state, [this.player, ...this.copies.map((c) => c.pos)]);
    for (const c of this.copies) if (seen(this.state, c.pos, c.facing, this.player)) { this.died = true; return; }
    if (this.player[0] === this.state.exit[0] && this.player[1] === this.state.exit[1]) this.won = true;
  }
  run(tok) { this.reset(); for (const t of tok) { if (t === "R") this.rewind(); else this.move(TOK[t]); if (this.died) return false; if (this.won) return true; } return this.won; }
}
function bfs(w, s, g) { const q = [[s, []]]; const vis = new Set([s.join(",")]); while (q.length) { const [p, path] = q.shift(); if (p[0] === g[0] && p[1] === g[1]) return path; for (const d of [N, S, E, W]) { const n = [p[0] + DIRS[d][0], p[1] + DIRS[d][1]]; const k = n.join(","); if (!vis.has(k) && w(n)) { vis.add(k); q.push([n, [...path, d]]); } } } return null; }
function plateOrder(l) { const o = [], s = new Set(); for (const [x, y] of l.plates.map((p) => [p[0], p[1]])) { const k = `${x},${y}`; if (!s.has(k)) { o.push([x, y]); s.add(k); } } return o; }
function noImpasse(l) { const s = RS.from(l); const q = [[...s.spawn]]; const vis = new Set([s.spawn.join(",")]); while (q.length) { const c = q.shift(); if (c[0] === s.exit[0] && c[1] === s.exit[1]) return true; for (const d of [N, S, E, W]) { const n = [c[0] + DIRS[d][0], c[1] + DIRS[d][1]]; const k = n.join(","); if (!vis.has(k) && walk(s, n)) { vis.add(k); q.push(n); } } } return false; }
function buildPrefix(l, pl) { const sim = new Sim(l); const tok = []; for (const p of pl) { const path = bfs((x) => walk(sim.state, x), sim.player, p); if (!path) return null; for (const d of path) { tok.push(NAMES[d]); sim.move(d); if (sim.died) return null; } tok.push("R"); sim.rewind(); } return tok; }
function findExit(l, pre) { const q = [[]]; const vis = new Set(); while (q.length) { const suf = q.shift(); if (suf.length > 80) continue; const tok = [...pre, ...suf]; const sim = new Sim(l); let ok = true; for (const t of tok) { if (t === "R") sim.rewind(); else sim.move(TOK[t]); if (sim.died) { ok = false; break; } if (sim.won) return tok; } if (!ok) continue; const key = sim.player.join(",") + "|" + suf.length; if (vis.has(key)) continue; vis.add(key); for (const t of ["N", "S", "E", "W"]) q.push([...suf, t]); } return null; }
function solve(l) { const pre = buildPrefix(l, plateOrder(l)); return pre ? findExit(l, pre) : null; }

let failures = 0;
const solutions = {};
for (const lv of LEVELS) {
  process.stdout.write(`L${String(lv.id).padStart(2, "0")} ... `);
  try {
    if (new Set(lv.rows.map((r) => r.length)).size > 1) { console.log("WIDTH"); failures++; continue; }
    if (noImpasse(lv)) { console.log("NO IMPASSE"); failures++; continue; }
    const sc = solve(lv);
    if (!sc || !new Sim(lv).run(sc)) { console.log("UNSOLVABLE"); failures++; continue; }
    solutions[lv.id] = sc.join(" ");
    console.log(`OK (${sc.length})`);
  } catch (e) { console.log("ERR", e.message); failures++; }
}
console.log(`\n${LEVELS.length - failures}/${LEVELS.length} passed`);
if (!failures) {
  let gd = `class_name AllLevels\nextends RefCounted\n\nconst E := Direction.Type.EAST\nconst S := Direction.Type.SOUTH\nconst W := Direction.Type.WEST\nconst N := Direction.Type.NORTH\n\nstatic func get_all() -> Array[LevelData]:\n\tvar levels: Array[LevelData] = []\n\tfor level in _raw_levels():\n\t\tlevels.append(level)\n\treturn levels\n\nstatic func get_by_id(id: int) -> LevelData:\n\tfor level in get_all():\n\t\tif level.id == id:\n\t\t\treturn level\n\treturn get_all()[0]\n\nstatic func count() -> int:\n\treturn _raw_levels().size()\n\nstatic func _raw_levels() -> Array:\n\treturn [\n`;
  for (const lv of LEVELS) {
    gd += `\t\tLevelData.make(\n\t\t\t${lv.id}, "${lv.title}",\n\t\t\t"${lv.tutorial}",\n\t\t\t[\n`;
    for (const r of lv.rows) gd += `\t\t\t\t"${r}",\n`;
    gd += `\t\t\t],\n\t\t\t{"plates": [` + lv.plates.map((p) => `[${p.join(", ")}]`).join(", ") + `]},\n\n`;
  }
  gd += `\t]\n`;
  fs.writeFileSync(path.join(__dirname, "../scripts/levels/AllLevels.gd"), gd);
  fs.writeFileSync(path.join(__dirname, "../docs/LEVEL_SOLUTIONS.md"), `# Level Solutions — Button Pack (Levels 1–20)\n\nValidated by \`tools/generate_levels.mjs\`. **R** = REWIND.\n\n| Level | Title | Rewinds | Solution |\n|-------|-------|---------|----------|\n` + LEVELS.map((lv) => `| ${lv.id} | ${lv.title} | ${(solutions[lv.id].match(/R/g) || []).length} | \`${solutions[lv.id]}\` |`).join("\n") + "\n");
  console.log("Wrote AllLevels.gd + docs/LEVEL_SOLUTIONS.md");
}
process.exit(failures ? 1 : 0);
