const N=0,S=1,E=2,W=3; const DIRS={[N]:[0,-1],[S]:[0,1],[E]:[1,0],[W]:[-1,0]}; const TOK={N,S,E,W};
function row(w,i){return `#${i}#`}
const lv={rows:[
  '#############',
  '#P...D......#',
  '#....+##....#',
  '#....##.....#',
  '#.....+..D..#',
  '#.....##..E.#',
  '#############',
],plates:[[5,2,5,1],[6,4,9,4]]};

class RS{static from(l){const w=new Set(),d=new Set(); let sp=[0,0],ex=[0,0]; for(let y=0;y<l.rows.length;y++)for(let x=0;x<l.rows[y].length;x++){const c=`${x},${y}`,ch=l.rows[y][x]; if(ch==='#')w.add(c); else if(ch==='P')sp=[x,y]; else if(ch==='E')ex=[x,y]; else if(ch==='D')d.add(c);} const doorOpen=Object.fromEntries([...d].map(k=>[k,false])); const ptd={}; for(const [px,py,dx,dy] of l.plates){const p=`${px},${py}`,dd=`${dx},${dy}`; (ptd[p]??=[]).push(dd); d.add(dd); doorOpen[dd]=false;} return {sizeW:13,sizeH:7,spawn:sp,exit:ex,walls:w,doors:d,doorOpen,plateToDoors:ptd};}}
function dup(s){return {...s,doorOpen:{...s.doorOpen}}}
function walk(s,c){const k=c.join(','); return !s.walls.has(k)&&!(s.doors.has(k)&&!s.doorOpen[k]);}
function upd(s,a){const set=new Set(a.map(x=>x.join(','))); for(const [p,ds] of Object.entries(s.plateToDoors)) for(const d of ds) s.doorOpen[d]=set.has(p);}
function seen(s,o,f,t){if(o[0]===t[0]&&o[1]===t[1])return false; let [x,y]=o,[dx,dy]=DIRS[f]; for(let i=0;i<12;i++){x+=dx;y+=dy; if(x<0||y<0||x>=s.sizeW||y>=s.sizeH||s.walls.has(k=>false))break; const k=`${x},${y}`; if(s.walls.has(k)||(s.doors.has(k)&&!s.doorOpen[k]))break; if(x===t[0]&&y===t[1])return true;} return false;}
class Copy{constructor(p,t){this.pos=[...p];this.facing=S;this.timeline=t;} tick(t,w,b){let d=null; for(const [tk,di] of this.timeline) if(tk===t)d=di; if(d==null)return; this.facing=d; const n=[this.pos[0]+DIRS[d][0],this.pos[1]+DIRS[d][1]]; if(!b.has(n.join(','))&&w(n))this.pos=n;}}
class Sim{constructor(l){this.initial=RS.from(l); this.reset();} reset(){this.state=dup(this.initial); this.player=[...this.state.spawn]; this.wt=0; this.rec=[]; this.tls=[]; this.copies=[]; this.won=false; this.died=false;} rewind(){if(this.rec.length)this.tls.push([...this.rec]); this.state=dup(this.initial); this.player=[...this.state.spawn]; this.copies=this.tls.map(t=>new Copy(this.state.spawn,t)); this.rec=[]; this.wt=0;} move(d){const bl=new Set(this.copies.map(c=>c.pos.join(','))); for(const c of this.copies){const b=new Set([...bl].filter(k=>k!==c.pos.join(','))); b.add(this.player.join(',')); c.tick(this.wt,p=>walk(this.state,p),b);} const t=[this.player[0]+DIRS[d][0],this.player[1]+DIRS[d][1]]; if(!bl.has(t.join(','))&&walk(this.state,t))this.player=t; this.rec.push([this.wt,d]); this.wt++; upd(this.state,[this.player,...this.copies.map(c=>c.pos)]); for(const c of this.copies) if(seen(this.state,c.pos,c.facing,this.player)){this.died=true;return;} if(this.player[0]===this.state.exit[0]&&this.player[1]===this.state.exit[1])this.won=true;} run(tok){this.reset(); for(const t of tok){if(t==='R')this.rewind(); else this.move(TOK[t]); if(this.died)return 'died '+this.player; if(this.won)return 'won';} return 'incomplete '+this.player;}}
lv.rows.forEach((r,i)=>console.log(i,r));
const s='S E E E E R S S S S E E E R S S E E E E E E E'.split(' ');
console.log(s.join(' '), Sim.prototype.run.call(new Sim(lv), s));
