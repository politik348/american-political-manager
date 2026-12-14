import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../engine.js';
import {career18,localElection,task18,work18} from '../v18-career.js';
import {canLegislate,turn,division,trustOf,available,houseAction} from '../state-house.js';
import {currentStory,storyAction,changeTarget,quarterChanged,forecast,record,history,retireStory,resumeStory,afterHire} from '../career-story.js';
import {storyPanel,biography} from '../career-story-ui.js';
import {readCareer,saveCareer} from '../i1-career-saves.js';

const english=(ko,en)=>en;
const ctx={L:english,esc:String,button:(label,action)=>'['+action+']'+label};
const copy=structuredClone;
function start(rank=0,mode='state51',year=1960){
 const s=newGame('Alex Morgan',mode==='state51'?'X51':'CA','Democrat',year,mode);
 s.difficulty='normal';if(mode!=='alternate')career18(s).rank=rank;
 return s;
}
function tick(s,n=1){
 for(let i=0;i<n;i++){
   const was=turn(s);
   if(++s.quarter===5){s.quarter=1;s.year++}
   quarterChanged(s,was);
 }
}
function doTurn(s,cmd){assert.ok(storyAction(s,cmd),cmd);tick(s)}
test('state bills require state House or Senate seats in view and command handlers',()=>{
 for(const rank of [0,1,2,3,4,5]){
   const s=start(rank),allowed=[3,4].includes(rank);
   assert.equal(canLegislate(s),allowed);
   const html=storyPanel(s,ctx,'house');
   assert.equal(html.includes('arc:view:house'),allowed);
   assert.equal(html.includes('arc:do:file:0'),allowed);
   assert.equal(storyAction(s,'file:0'),allowed);
   assert.equal(forecast(s).issue===0&&!allowed,false);
   assert.deepEqual(s.legislation,[]);
 }
 for(const mode of ['staff','alternate']){
   const s=start(3,mode);
   assert.equal(canLegislate(s),false);
   assert.equal(storyAction(s,'file:0'),false);
 }
});
test('old ineligible save retains roll calls, cannot amend or vote, and lapses on advance',()=>{
 const s=start(3);doTurn(s,'file:0');doTurn(s,'deal:1');doTurn(s,'vote');
 s.v18.rank=2;const b=s.arc.bills[0],rolls=copy(b.rolls);
 for(const cmd of ['amend','vote','deal','file'])assert.equal(houseAction(s,s.arc,cmd,2,assert.fail),false);
 assert.doesNotMatch(storyPanel(s,ctx,'house'),/arc:do:vote/);
 tick(s);assert.equal(b.stage,4);assert.deepEqual(b.rolls,rolls);
});
test('breach withdraws a future vote only, blocks a new deal, then local visits rebuild trust',()=>{
 let s=start(3);doTurn(s,'file:0');doTurn(s,'deal:1');
 const b=s.arc.bills[0];assert.ok(division(s.arc,b)[1].yes);
 assert.ok(storyAction(s,'vote'));assert.equal(b.stage,1);
 const prior=copy(b.rolls);tick(s);
 assert.equal(b.friend,null);assert.equal(b.commitment,'withdrawn');
 assert.equal(division(s.arc,b)[1].yes,false);assert.equal(trustOf(s.arc,'Lou Park'),-3);
 assert.deepEqual(b.rolls,prior);s=copy(s);
 assert.ok(storyAction(s,'vote'));assert.equal(s.arc.bills[0].stage,3);
 assert.deepEqual(s.arc.bills[0].rolls[0],prior[0]);
 assert.equal(s.arc.bills[0].rolls[1].votes[1][1],false);
 tick(s);doTurn(s,'file:0');assert.equal(storyAction(s,'deal:1'),false);
 assert.equal(available(s.arc,'Lou Park',turn(s)),false);
 tick(s,6);assert.equal(available(s.arc,'Lou Park',turn(s)),false);
 doTurn(s,'visit:1');assert.equal(available(s.arc,'Lou Park',turn(s)),false);
 doTurn(s,'visit:1');assert.equal(trustOf(s.arc,'Lou Park'),-1);
 doTurn(s,'visit:1');assert.equal(available(s.arc,'Lou Park',turn(s)),true);
 doTurn(s,'file:0');assert.ok(storyAction(s,'deal:1'));
 assert.ok(history(s.arc).some(e=>e.key==='split'));
});
test('pledges give no free visits, use a per-person cooldown, and a breach can end an endorsement',()=>{
 const s=start();doTurn(s,'pledge:0');assert.deepEqual(s.arc.visits,[0,0,0]);
 doTurn(s,'visit:0');assert.equal(storyAction(s,'pledge:0'),false);
 assert.ok(available(s.arc,'Eli Brooks',turn(s)));
 doTurn(s,'ask:0');tick(s,5);doTurn(s,'pledge:0');tick(s);
 assert.equal(s.arc.endorsement,null);assert.equal(s.arc.broken,1);
 doTurn(s,'repair');assert.equal(storyAction(s,'repair'),false);
 assert.equal(available(s.arc,'Nora Wells',turn(s)),false);
});
test('amendment and pending deals can lose support across sessions. No reload reroll',()=>{
 const outcomes=new Set(),offers=new Set();
 for(let year=1960;year<1964;year++){
   const s=start(3,'state51',year);doTurn(s,'file:0');
   const alt=copy(s);doTurn(alt,'deal:1');
   offers.add(division(alt.arc,alt.arc.bills[0])[1].yes);
   doTurn(s,'amend');
   const other=copy(s);
   for(const x of [s,other]){doTurn(x,'vote');if(x.arc.bills[0].stage===1)doTurn(x,'vote')}
   assert.deepEqual(s,other);outcomes.add(s.arc.bills[0].stage);
 }
 assert.deepEqual([...outcomes].sort(),[2,3]);assert.equal(offers.size,2);
});
test('defense failure vacates office while losing a higher bid drains resources, and recovery costs time and energy',()=>{
 for(const defense of [true,false]){
   const s=start(3);s.quarter=4;s.v18.actionPoints=0;s.difficulty='hard';s.support=42;
   s.arc=currentStory(s);s.arc.allies=[2,2,2];s.arc.standing=-5;
   if(defense)assert.ok(changeTarget(s));
   assert.ok(localElection(s));const race=s.v18.localElections[0];
   assert.equal(race.defense,defense);assert.equal(race.won,false);
   assert.equal(s.v18.rank,defense?0:3);assert.equal(s.support,defense?42:30);
   s.energy=11;assert.equal(storyAction(s,'return'),false);
   s.energy=20;assert.ok(storyAction(s,'return'));assert.equal(s.energy,8);
   assert.equal(storyAction(s,'visit:0'),false);
   assert.equal(forecast(s).year,1962);
 }
});
test('regional lean, a shared calendar wave, opponent strength and neglected districts are explicit',()=>{
 const s=start(4);const f=forecast(s);const other=copy(s);other.party='Republican';
 assert.equal(f.wave+forecast(other).wave,0);
 assert.equal(f.areas[0].lean,-forecast(other).areas[0].lean);
 const samples=Array.from({length:20},(_,i)=>forecast(start(4,'state51',1960+2*i)));
 assert.ok(new Set(samples.map(x=>x.strength)).size>1);
 assert.ok(new Set(samples.map(x=>x.wave)).size>1);
 assert.equal(f.outreach,6);
 for(let i=0;i<3;i++)doTurn(s,'visit:'+i);
 assert.equal(forecast(s).outreach,0);
});
test('160-entry newspaper rolls over without erasing early career, alliances or retirement history',()=>{
 const s=start(0,'staff');assert.ok(work18(s,task18(s).focus,()=>.5));
 s.v18.officeNotice={type:'hired',name:'Test Office'};afterHire(s,'office');
 s.v18.rank=2;s.v18.promotionStatus={type:'promoted',turn:turn(s)};tick(s);
 for(const k of ['won','lost','pass','deal','split','broken'])record(s,s.arc,k,0,'Lou Park');
 const old=copy(s.arc.milestones);
 for(let i=0;i<225;i++){tick(s);record(s,s.arc,'visit',0,'Nora Wells')}
 assert.equal(s.arc.paper.length,160);assert.deepEqual(s.arc.milestones,old);
 assert.ok(retireStory(s));assert.equal(storyAction(s,'visit:0'),false);
 const reloaded=copy(s);assert.ok(resumeStory(reloaded));assert.equal(resumeStory(reloaded),false);
 const bio=biography(reloaded,english);
 for(const key of ['First political activity','Test Office','Promotion','Night transit','Lou Park','A career draws to a close','Returned to politics'])assert.ok(bio.includes(key),key);
 assert.deepEqual(history(reloaded.arc).slice(-2).map(e=>e.key),['retired','resumed']);
});
test('legacy protected slot loads without creating fictitious events and preserves the real newspaper on migration',()=>{
 const s=start(1);s.v18.log.push({key:'policy',year:1959,quarter:4});
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 assert.ok(saveCareer(storage,'p1',s));const loaded=readCareer(storage,'p1');assert.deepEqual(loaded,s);
 biography(loaded,english);assert.deepEqual(loaded,s);
 loaded.arc=currentStory(loaded);loaded.arc.paper=[{turn:7839,key:'won',id:1,name:'Morgan Vale'}];
 doTurn(loaded,'visit:0');assert.deepEqual(history(loaded.arc).map(n=>n.key),['won']);
 for(let i=0;i<170;i++)record(loaded,loaded.arc,'visit',0,'Nora Wells');
 assert.ok(saveCareer(storage,'p1',loaded));const again=readCareer(storage,'p1');
 assert.equal(again.arc.milestones[0].turn,7839);
 assert.doesNotMatch(biography(again,english),/First political activity/);
});

test('pre-polish broken promise cannot silently grant a floor vote on legacy load',()=>{
 const s=start(3);doTurn(s,'file:0');doTurn(s,'deal:1');doTurn(s,'vote');
 const a=s.arc,b=a.bills[0],prior=copy(b.rolls);
 b.friend=1;delete b.commitment;delete a.relationships;delete a.milestones;
 const saved=copy(s);
 assert.equal(division(a,b)[1].yes,false);assert.deepEqual(s,saved);
 assert.ok(storyAction(s,'vote'));assert.equal(b.stage,3);
 assert.equal(b.rolls[1].votes[1][1],false);assert.deepEqual(b.rolls[0],prior[0]);
 assert.ok(trustOf(a,'Lou Park')<0);
});
