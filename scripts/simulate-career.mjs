// node scripts/simulate-career.mjs > career.csv
// To replay just the old protocol against the pre-polish checkout, set
// APM_MODEL to the absolute path to that checkout and use --reference.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=process.env.APM_MODEL?pathToFileURL(resolve(process.env.APM_MODEL)+'/'):new URL('../',import.meta.url);
const {newGame}=await import(new URL('engine.js',root));
const {career18,task18,work18,canLocalElection,localElection,next18}=await import(new URL('v18-career.js',root));
const {quarterChanged,storyAction,changeTarget,forecast}=await import(new URL('career-story.js',root));
const {turn}=await import(new URL('state-house.js',root));
const reference=process.argv.includes('--reference');
const strategies=['passive','visits','mixed','fallback','adapt','defend'];
function plan(s,start,mode){
 const a=s.arc,d=s.v18,y=s.year,q=s.quarter;
 const act=cmd=>storyAction(s,cmd);
 const visit=i=>act('visit:'+i),rotate=()=>visit((q+y)%3);
 if(mode==='passive')return;
 if(mode==='fallback')return plan(s,start,'mixed')||rotate();
 if(mode==='visits'||y===start)return rotate();
 const b=a.bills.find(x=>x.stage<2);
 if(a.promise)return visit(a.promise.area);
 if(a.losses&&!a.recovery)return act('return');
 // Frozen U02 protocol, including unsuccessful attempts, to isolate the rule change.
 if(mode==='mixed'){
   if(b)return act(b.stage===0&&!b.amended?'amend':'vote');
   if(d.rank>=1&&y%2===1&&q===1)return act('file:'+Math.floor((y-start-1)/2)%4);
   if(q===1||q===3)return act('pledge:'+((y+q)%3));
   return visit(0);
 }
 const f=forecast(s);
 if(b)return act(b.stage===0&&!b.amended?'amend':'vote');
 if([3,4].includes(d.rank)&&y%2&&q===1&&act('file:'+f.issueArea))return;
 if(f.issue===1&&!f.answered&&a.endorsement===null&&a.allies[f.issueArea]>=2&&act('ask:'+f.issueArea))return;
 if(f.delivered<2&&(y%2||q<4)){
   for(let i=0;i<3;i++)if(act('pledge:'+((f.issueArea+i)%3)))return;
 }
 if(!f.answered&&[1,4].includes(f.issue)&&a.visits[f.issueArea]<3)return visit(f.issueArea);
 if(f.issue!==1&&a.endorsement===null&&act('ask:'+f.areas.findIndex(v=>v.weight===Math.max(...f.areas.map(x=>x.weight)))))return;
 return visit(a.visits.indexOf(Math.min(...a.visits)));
}
function run(start,party,difficulty,mode,i){
 const s=newGame('Test '+i,'X51',party,start,'state51');s.difficulty=difficulty;
 const d=career18(s);
 for(;;){
   plan(s,start,mode);
   assert(work18(s,task18(s).focus));assert(work18(s,'rest'));
   if(canLocalElection(s)){
     if(mode==='defend'&&d.rank>0&&d.rank<5&&forecast(s).score<=49)assert(changeTarget(s));
     assert(localElection(s));
     if(d.localElections.length===9)break;
   }
   const was=turn(s);assert(next18(s));quarterChanged(s,was);
 }
 return {r:d.localElections,end:d.rank,start};
}
function summarize(group){
 const races=group.flatMap(x=>x.r);
 const wins=r=>r.filter(e=>e.won).length;
 const years=(r,start,rank)=>r.find(x=>x.rank===rank&&x.won)?.year-start+1;
 const mean=arr=>{const xs=arr.filter(Number.isFinite);return xs.length?(xs.reduce((a,b)=>a+b)/xs.length).toFixed(2):''};
 const counts=fn=>group.filter(({r,end})=>fn(r,end)).length;
 const bins=(n,arr)=>Array.from({length:n},(_,i)=>arr.filter(x=>x===i).length);
 const streak=(r,win)=>{let best=0,k=0;for(const e of r){k=e.won===win?k+1:0;best=Math.max(best,k)}return best};
 const after=(r,seat)=>{const i=r.slice(0,-1).findIndex(e=>!e.won&&(!seat||e.defense));return i>=0?r.slice(i+1).some(e=>e.won):null};
 const defense=races.filter(e=>e.defense);
 const ranks=[1,2,3,4,5];
 const reach=ranks.map(rank=>counts(r=>r.some(e=>e.rank===rank&&e.won)));
 const top=bins(6,group.map(({r})=>Math.max(0,...r.filter(x=>x.won).map(x=>x.rank))));
 const hist=win=>bins(10,group.map(({r})=>streak(r,win)));
 const winHist=hist(true),lossHist=hist(false);
 assert.equal(reach[4],top[5]);assert.equal(reach[0]+top[0],group.length);
 return [group.length,races.length,wins(races),mean(group.map(x=>years(x.r,x.start,1))),...reach,
  mean(group.map(x=>years(x.r,x.start,5))),counts((r,end)=>end===5),...top,...winHist,...lossHist,
  defense.length,wins(defense),...[false,true].flatMap(seat=>[counts(r=>after(r,seat)!==null),counts(r=>after(r,seat))]),
  ...ranks.flatMap(k=>{const a=races.filter(e=>e.rank===k);return [a.length,wins(a)]}),
  ...Array.from({length:9},(_,i)=>counts(r=>r[i].won))];
}
const keys=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+i);
console.log(['start','party','difficulty','strategy','careers','races','wins','firstYears','council','mayor','house','senate','governor','governorYears','endGovernor',
 ...keys('highest',6),...keys('winStreak',10),...keys('lossStreak',10),'defenses','held','defeated','recovered','unseated','returned',
 ...[1,2,3,4,5].flatMap(k=>['races'+k,'wins'+k]),...keys('winCycle',9)].join(','));
for(const start of reference?[1960]:[1900,1960,1984,2010])
 for(const party of reference?['Democrat']:['Democrat','Republican','Independent'])
 for(const diff of reference?['normal']:['easy','normal','hard'])
 for(const mode of reference?strategies.slice(0,3):strategies){
   const group=Array.from({length:100},(_,i)=>run(start,party,diff,mode,i));
   console.log([start,party,diff,mode,...summarize(group)].join(','));
 }
