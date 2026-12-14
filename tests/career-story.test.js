import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newGame} from '../engine.js';
import {career18,work18,localElection,task18,canLocalElection} from '../v18-career.js';
import {turn,division} from '../state-house.js';
import {currentStory,forecast,storyAction,quarterChanged,retireStory,changeTarget} from '../career-story.js';
import {biography} from '../career-story-ui.js';
import {campaignAction,yearPlan,chooseRoute} from '../election-years.js';
import {startRace,reply,raceMove,debateAnswer,advanceWeek,allDilemmas} from '../v17.js';
import {advanceDesk,calendar18,currentEvent,ackNews,answerCalendar,closeCalendar,setPace} from '../v18-calendar.js';
import {loadCatalog} from '../i1-pilot.js';
import {loadNewsRegistry} from '../v18-news.js';
const make=(mode='state51')=>{
 const s=newGame('Alex Morgan',mode==='state51'?'X51':'CA','Democrat',1960,mode);
 if(mode!=='alternate'){career18(s);calendar18(s)}
 return s;
};
const copy=x=>JSON.parse(JSON.stringify(x));
function tick(s){
 const old=turn(s);
 if(++s.quarter>4){s.year++;s.quarter=1}
 quarterChanged(s,old);
}
const fetcher=async path=>new Response(fs.readFileSync(new URL('../'+path,import.meta.url)));
test('balanced and fast desk preserve 1960 scene IDs and news, budget under 100 actions',async()=>{
 const news=await loadNewsRegistry(fetcher),catalog=await loadCatalog(fetcher);
 const run=(pace,year=1960)=>{
   const s=newGame('Alex Morgan','CA','Democrat',year,'staff'),c=calendar18(s),d=s.v18;
   setPace(s,pace);
   let clicks=0;
   while(s.year===year){
     assert.ok(++clicks<500);
     const p=currentEvent(s,news);
     if(p?.kind==='news')assert.ok(ackNews(s,news));
     else if(p?.answered)assert.ok(closeCalendar(s));
     else if(p)assert.ok(answerCalendar(s,p.kind==='scene'?catalog.scenes.find(x=>x.id===p.id).response.choices[0].id:s.energy>=3?'collaborate':'defer',catalog));
     else if(d.actionPoints)assert.ok(work18(s,d.actionPoints===2?task18(s).focus:'rest',()=>.5));
     else assert.ok(advanceDesk(s,news,catalog));
   }
   return {clicks,scenes:c.conversations.filter(x=>x.kind==='scene').map(x=>x.id),news:c.seenNews};
 };
 const regular=run('balanced'),fast=run('fast'),full=run('immersive');
 assert.equal(regular.scenes.length,9);assert.ok(regular.clicks<100&&fast.clicks<regular.clicks);
 assert.deepEqual(regular.scenes,full.scenes);assert.deepEqual(fast.scenes,regular.scenes);
 assert.deepEqual(regular.news,full.news);assert.deepEqual(fast.news,full.news);
 for(const year of [1932,2024])assert.deepEqual(run('fast',year).scenes,run('balanced',year).scenes);
 console.log('1960 interactive desk',regular.clicks,fast.clicks,regular.scenes.length);
});
test('legacy save remains unchanged on read. One extra action and a delayed favor survive reload',()=>{
 let s=make('staff');const saved=copy(s);
 currentStory(s);biography(s,(ko,en)=>en);assert.deepEqual(s,saved);
 assert.ok(storyAction(s,'case:0'));assert.equal(storyAction(s,'visit:1'),false);
 tick(s);s=copy(s);const missed=copy(s);
 assert.ok(storyAction(s,'visit:1'));tick(s);assert.ok(storyAction(s,'route:1'));
 assert.equal(s.arc.kept,1);
 assert.ok(storyAction(missed,'brief'));tick(missed);assert.equal(missed.arc.referral,1);
 assert.equal(missed.arc.broken,1);assert.equal(storyAction(missed,'route:1'),false);
 assert.ok(storyAction(missed,'route:0'));assert.equal(missed.v18.actionPoints,2);
});
test('state committee deal, fulfilled visit, reported votes and floor passage are isolated',()=>{
 let s=make();assert.equal(storyAction(s,'file:0'),false);s.v18.rank=3;
 assert.ok(storyAction(s,'file:0'));tick(s);
 assert.ok(storyAction(s,'deal:1'));assert.equal(s.arc.promise.by,'Lou Park');tick(s);
 s=copy(s);assert.ok(storyAction(s,'visit:1'));tick(s);
 for(let i=0;i<2;i++){
   const members=division(s.arc,s.arc.bills[0]).filter(m=>i||m.member);
   assert.ok(storyAction(s,'vote'));const roll=s.arc.bills[0].rolls[i];
   assert.equal(roll.yes,members.filter(m=>m.yes).length);assert.equal(roll.votes.length,i?7:3);tick(s)
 }
 assert.equal(s.arc.bills[0].stage,2);assert.equal(s.arc.passed,1);assert.deepEqual(s.legislation,[]);
 assert.ok(retireStory(s));assert.equal(storyAction(s,'visit:0'),false);
 assert.match(biography(copy(s),(ko,en)=>en),/Night transit/);
});
test('bill can fail, pass with a compromise or lapse, and staff cannot vote',()=>{
 let s=make();s.v18.rank=4;
 assert.ok(storyAction(s,'file:2'));tick(s);
 const abandoned=copy(s),compromise=copy(s);
 assert.ok(storyAction(s,'vote'));assert.equal(s.arc.bills[0].stage,3);
 for(let i=0;i<4;i++)tick(abandoned);assert.equal(abandoned.arc.bills[0].stage,4);
 for(const action of ['amend','vote','vote']){assert.ok(storyAction(compromise,action));tick(compromise)}
 assert.equal(compromise.arc.bills[0].stage,2);
 assert.equal(storyAction(make('staff'),'file:0'),false);
});
test('a competitive election uses regional support, cannot be rerolled, and offers recovery',()=>{
 const s=make();s.quarter=4;s.v18.actionPoints=0;
 const easy=copy(s),hard=copy(s);easy.difficulty='easy';hard.difficulty='hard';
 assert.ok(forecast(easy).score>forecast(hard).score);
 const saved=copy(s);assert.ok(localElection(s));assert.ok(localElection(saved));
 assert.deepEqual(saved,s);assert.equal(localElection(s),false);assert.equal(s.v18.localElections[0].won,false);
 tick(s);assert.ok(storyAction(s,'return'));assert.equal(s.arc.recovery,3);
 assert.deepEqual(s.elections,[]);assert.equal(s.office,'local');
 const incumbent=make();incumbent.v18.rank=1;assert.ok(changeTarget(incumbent));assert.equal(forecast(incumbent).target,1);
 incumbent.v18.rank=5;incumbent.quarter=4;incumbent.v18.actionPoints=0;assert.ok(canLocalElection(incumbent));
});
test('20 election years have distinct plans with real effects even for matching starts',()=>{
 const list=JSON.parse(fs.readFileSync(new URL('../data/challenges.json',import.meta.url))).challenges;
 const outputs={};
 for(const q of list){
  const s=make('alternate');s.difficulty='normal';
  assert.ok(startRace(s,{name:q.opponent},{...q,challenge:q.id,seed:3988}));
  const r=s.politics.active,p=yearPlan(r);assert.ok(p);assert.ok(chooseRoute(r,0));
  for(let week=1;week<=8;week++){
   const msg=s.politics.inbox[0];
   assert.ok(allDilemmas.find(d=>d.id===msg.template).choices.some((_,j)=>reply(s,msg.id,j)));
   if(!raceMove(s,'policy'))assert.ok(raceMove(s,'rest'));
   if([3,6].includes(week))for(const i of [0,0,1])assert.ok(debateAnswer(s,i));
   assert.ok(campaignAction(s,'week',()=>advanceWeek(s)));
  }
  assert.equal(r.route.resolved,true);outputs[q.year]=r.history.map(x=>x.poll);
 }
 assert.equal(Object.keys(outputs).length,20);
 for(const [a,b] of [[1960,2000],[1916,1976],[1940,2016]])assert.notDeepEqual(outputs[a],outputs[b]);
});
test('higher offices expose their mandate before counting and reward it without a reroll',()=>{
 const s=make();s.v18.rank=3;s.arc=currentStory(s);const f=forecast(s);
 const area=f.issueArea;
 if(f.issue===0)s.arc.paper.push({key:'pass',turn:turn(s),id:area});
 if(f.issue===1)s.arc.endorsement=area;
 if(f.issue===2)s.arc.visits=[2,2,2];
 if(f.issue===3)for(let i=0;i<2;i++)s.arc.paper.push({key:'kept',turn:turn(s)-i});
 const met=forecast(copy(s));assert.equal(met.issue,f.issue);assert.equal(met.answered,true);
 assert.ok(met.score>f.score);assert.equal(met.mandate,2);
});
