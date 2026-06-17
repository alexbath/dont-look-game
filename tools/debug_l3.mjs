// Quick sim test for level 3
const N=0,S=1,E=2,W=3; const DIRS={[N]:[0,-1],[S]:[0,1],[E]:[1,0],[W]:[-1,0]}; const NAMES={[N]:"N",[S]:"S",[E]:"E",[W]:"W"}; const TOK={N,S,E,W};
function border(w){return '#'.repeat(w)}; function row(w,i){return `#${i}#`}; function set(s,p,c){return s.slice(0,p)+c+s.slice(p+1)}; function setX(i,x,c){return set(i,x-1,c)}
function chainLevel(n){const w=14+(n-1)*3; const inner=()=>'.'.repeat(w-2); const rows=[border(w)]; const plates=[[3,2,4,1]]; let r1=inner(); r1=setX(r1,1,'P'); r1=setX(r1,4,'D'); rows.push(row(w,r1)); let r2=inner(); r2=setX(r2,3,'+'); r2=setX(r2,4,'#'); r2=setX(r2,5,'#'); rows.push(row(w,r2)); for(let k=1;k<n;k++){const px=3+k*3,dx=6+k*3,gap=dx-3; let sep=inner(); for(let x=1;x<=w-2;x++) sep=setX(sep,x,'#'); sep=setX(sep,gap,'.'); rows.push(row(w,sep)); const doorY=rows.length; let rd=inner(); rd=setX(rd,dx,'D'); rows.push(row(w,rd)); let rb=inner(); rb=setX(rb,dx,'#'); rb=setX(rb,dx+1,'#'); rows.push(row(w,rb)); const plateY=rows.length; let rp=inner(); rp=setX(rp,px,'+'); rows.push(row(w,rp)); plates.push([px,plateY,dx,doorY]); if(k===n-1){let re=inner(); re=setX(re,dx,'#'); re=setX(re,dx+1,'#'); re=setX(re,Math.min(w-3,dx+2),'E'); rows.push(row(w,re));}} rows.push(border(w)); return {rows,plates};}

class RS{static from(l){const w=new Set(),d=new Set(),p=new Set(); let sp=[0,0],ex=[0,0]; for(let y=0;y<l.rows.length;y++)for(let x=0;x<l.rows[y].length;x++){const c=`${x},${y}`,ch=l.rows[y][x]; if(ch==='#')w.add(c); else if(ch==='P')sp=[x,y]; else if(ch==='E')ex=[x,y]; else if(ch==='D')d.add(c); else if(ch==='+')p.add(c);} const doorOpen=Object.fromEntries([...d].map(k=>[k,false])); const ptd={}; for(const [px,py,dx,dy] of l.plates){const pp=`${px},${py}`,dd=`${dx},${dy}`; p.add(pp); d.add(dd); doorOpen[dd]=false; (ptd[pp]??=[]).push(dd);} return {sizeW:Math.max(...l.rows.map(r=>r.length)),sizeH:l.rows.length,spawn:sp,exit:ex,walls:w,doors:d,doorOpen,plateToDoors:ptd};}}
function dup(s){return {...s,spawn:[...s.spawn],exit:[...s.exit],doorOpen:{...s.doorOpen}}}
function walk(s,c){const k=c.join(','); return c[0]>=0&&c[1]>=0&&c[0]<s.sizeW&&c[1]<s.sizeH&&!s.walls.has(k)&&!(s.doors.has(k)&&!s.doorOpen[k]);}
function transp(s,c){const k=c.join(','); return c[0]>=0&&c[1]>=0&&c[0]<s.sizeW&&c[1]<s.sizeH&&!s.walls.has(k)&&!(s.doors.has(k)&&!s.doorOpen[k]);}
function updPl(s,a){const set=new Set(a.map(x=>x.join(','))); for(const [p,ds] of Object.entries(s.plateToDoors)) for(const d of ds) s.doorOpen[d]=set.has(p);}
function seen(s,o,f,t){if(o[0]===t[0]&&o[1]===t[1])return false; let [x,y]=o,[dx,dy]=DIRS[f]; for(let i=0;i<12;i++){x+=dx;y+=dy; if(!transp(s,[x,y]))break; if(x===t[0]&&y===t[1])return true;} return false;}
class Copy{constructor(p,t){this.pos=[...p];this.facing=S;this.timeline=t;} tick(t,w,b){let d=null; for(const [tk,di] of this.timeline) if(tk===t)d=di; if(d==null)return; this.facing=d; const n=[this.pos[0]+DIRS[d][0],this.pos[1]+DIRS[d][1]]; if(!b.has(n.join(','))&&w(n))this.pos=n;}}
class Sim{constructor(l){this.initial=RS.from(l); this.reset();} reset(){this.state=dup(this.initial); this.player=[...this.state.spawn]; this.wt=0; this.rec=[]; this.tls=[]; this.copies=[]; this.won=false; this.died=false;} rewind(){if(this.rec.length)this.tls.push([...this.rec]); this.state=dup(this.initial); this.player=[...this.state.spawn]; this.copies=this.tls.map(t=>new Copy(this.state.spawn,t)); this.rec=[]; this.wt=0;} move(d){const bl=new Set(this.copies.map(c=>c.pos.join(','))); for(const c of this.copies){const b=new Set([...bl].filter(k=>k!==c.pos.join(','))); b.add(this.player.join(',')); c.tick(this.wt,p=>walk(this.state,p),b);} const t=[this.player[0]+DIRS[d][0],this.player[1]+DIRS[d][1]]; const all=new Set([...bl,this.player.join(',')]); if(!all.has(t.join(','))&&walk(this.state,t))this.player=t; this.rec.push([this.wt,d]); this.wt++; updPl(this.state,[this.player,...this.copies.map(c=>c.pos)]); for(const c of this.copies) if(seen(this.state,c.pos,c.facing,this.player)){this.died=true; return;} if(this.player[0]===this.state.exit[0]&&this.player[1]===this.state.exit[1])this.won=true;} run(tok){this.reset(); for(const t of tok){if(t==='R')this.rewind(); else this.move(TOK[t]); if(this.died)return 'died'; if(this.won)return 'won';} return this.won?'won':'incomplete';}}

const lv=chainLevel(2);
const scripts = [
  'S E E R E E E E E S S S S S R E E E E E E E E E E S S S S S N',
];
for (const s of scripts) {
  const sim = new Sim(lv);
  const r = sim.run(s.split(' '));
  console.log(s, '->', r, 'pos', sim.player, 'exit', sim.state.exit);
}
