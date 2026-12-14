// Release-only smoke checks. Fresh isolated browser profiles and a generated U01 save.
// Only the prior release is served locally. Every U02 request goes to public Pages.
import {chromium} from 'playwright';
import {readFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const url='https://politik348.github.io/american-political-manager/';
assert.equal(process.env.APM_URL,url);
const hash=b=>createHash('sha256').update(b).digest('hex');
const client=await chromium.launch();
mkdirSync('u01-shots',{recursive:true});
const play=p=>{
 const el=s=>p.locator(s);
 const click=k=>el('[data-action="'+k+'"]').click();
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('apm-v18-protected-p1')));
 const shot=async name=>{
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
  await p.screenshot({path:'u01-shots/production-'+name+'.png'});
 };
 return {el,click,read,shot};
};
async function oldSave(){
 const c=await client.newContext({serviceWorkers:'block'});
 try{
  const p=await c.newPage(),{el,click,read}=play(p);
  await p.goto('http://127.0.0.1:8001/');
  await click('lobby:career');await el('#startform button[type=submit]').click();
  await el('.v18-work-focus').click();
  const old=await read();assert.equal(old.v18.actionPoints,1);assert.equal(old.arc,undefined);
  console.log('U01 career generated from 6359c5d',old.mode,old.year,old.quarter,old.v18.xp);
  return old;
 }finally{await c.close()}
}
async function walk(p,stop){
 const {el,click,read,shot}=play(p);
 let news=0,scenes=0,normal=0,fast=0;
 for(let i=0;i<160;i++){
   const s=await read(),d=s.v18,c=d.calendar;
   if(await el('[data-action="v18:calendar:ack"]').count()){
     if(!news)await shot('news-'+s.mode);
     await click('v18:calendar:ack');news++;
   }else if(c.pending?.answered)await click('v18:calendar:close');
   else if(c.pending){
     if(c.pending.kind==='scene'){
       assert.ok(await el('[data-v18-scene]').count());
       if(!scenes)await shot('history-'+s.mode);
       scenes++;
     }
     await el('[data-action^="v18:calendar:answer:"]:enabled').first().click();
   }else if(stop(s,{news,scenes,normal,fast})){
     console.log('Calendar',s.mode,c.date,{normal,fast,news,scenes});return s;
   }else if(d.actionPoints===2)await el('.v18-work-focus').click();
   else if(d.actionPoints===1)await click('v18:work:rest');
   else if(await el('[data-action="v18:election"]').count())await click('v18:election');
   else if(c.pace==='balanced'&&normal>0)await click('v18:calendar:pace:fast');
   else{
     await click('v18:next');if(c.pace==='balanced')normal++;else if(c.pace==='fast')fast++;
   }
 }
 throw Error('No expected milestone in 160 steps');
}
async function restore(){
 const old=await oldSave(),c=await client.newContext({serviceWorkers:'block',viewport:{width:1440,height:900}});
 const p=await c.newPage(),{el,click,read,shot}=play(p);const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 try{
   await p.goto(new URL('icon.svg',url).href);
   await p.evaluate(s=>localStorage.setItem('apm-v18-protected-p1',JSON.stringify(s)),old);
   await p.goto(url);assert.equal(p.url(),url);
   await click('lobby:load:p1');await el('#arc').waitFor();
   const fresh=await read();assert.equal(fresh.name,old.name);
   for(const key of ['xp','rank','actionPoints','log','done'])assert.deepEqual(fresh.v18[key],old.v18[key]);
   assert.equal(old.v18.calendar.date,fresh.v18.calendar.date);
   await shot('restored');
   await el('#language').click();assert.match(await el('#arc').innerText(),/Political desk/);
   await shot('english');await el('#language').click();assert.match(await el('#arc').innerText(),/정치 일지/);
   console.log('Live U01 save restored with rank, XP, date, actions and work log intact. KO/EN/KO passed.');
   const end=await walk(p,(s,x)=>x.news>0&&x.scenes>0&&x.normal>0&&x.fast>0);
   assert.equal(end.v18.calendar.pace,'fast');
   assert.deepEqual(errors,[]);
 }finally{await c.close()}
}
async function loss(){
 const c=await client.newContext({serviceWorkers:'block',viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const p=await c.newPage(),{el,click,read,shot}=play(p);
 try{
   await p.goto(url);await click('lobby:career');await el('#careermode').selectOption('state51');
   await el('#startdifficulty').selectOption('hard');await el('#startform button[type=submit]').click();
   await click('arc:do:pledge:0');assert.equal((await read()).arc.promise.area,0);
   const end=await walk(p,s=>s.v18.localElections.length>0&&s.quarter===1);
   assert.equal(end.arc.broken,1);assert.ok(end.arc.relationships['Nora Wells'].trust<0);
   assert.equal(end.v18.localElections[0].won,false);assert.equal(end.v18.rank,0);
   await click('arc:view:local');await click('arc:do:return');const after=await read();
   assert.equal(after.arc.recovery,3);assert.equal(after.energy,end.energy-12);
   assert.equal(await el('[data-action="arc:view:house"]').count(),0);
   await shot('comeback');console.log('390 live breach, trust decline, defeat and recovery passed',end.v18.localElections[0].score);
 }finally{await c.close()}
}
async function assets(){
 const c=await client.newContext();
 try{
   for(const name of ['index.html','i1-pilot-app.js','career-story.js','career-story-ui.js','state-house.js','sw.js','v18-calendar.js','v18-career.js','election-years.js']){
    const res=await c.request.get(url+name);assert.equal(res.status(),200,name);
    assert.equal(hash(await res.body()),hash(readFileSync(name)),name);
   }
   console.log('Nine deployed asset digests match production commit 616fc4d');
   const p=await c.newPage(),{click,el,shot}=play(p);
   await p.goto(url+'icon.svg');
   await p.evaluate(async()=>{
      await caches.open('apm-shell-v18-u01-r1');
      const cache=await caches.open('apm-portraits-v1');
      await cache.put('./retention-test',new Response('U01 portrait sentinel'));
   });
   const bad=[];p.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)bad.push([r.url(),r.status()])});
   await p.goto(url);await p.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:120000});
   const state=await p.evaluate(async()=>{
      const keys=await caches.keys(),cache=await caches.open('apm-portraits-v1');
      const ready=await (await caches.open('apm-shell-career-u02-r2')).match('./__apm_shell_ready__');
      return {keys,marker:ready&&await ready.json(),sentinel:await (await cache.match('./retention-test')).text()};
   });
   console.log('Live upgrade',JSON.stringify(state),bad.slice(0,5));
   assert.equal(state.sentinel,'U01 portrait sentinel');assert.equal(state.marker.packs,70);
   assert.deepEqual(state.keys.filter(x=>x.startsWith('apm-shell-')),['apm-shell-career-u02-r2']);
   await c.setOffline(true);await p.reload({waitUntil:'domcontentloaded'});
   await click('lobby:career');await el('#startform button[type=submit]').click();await el('#arc').waitFor();
   await shot('offline');console.log('Live shell offline reload and new desk passed');
 }finally{await c.close()}
}
try{
 const results=await Promise.allSettled([restore(),loss(),assets()]);
 for(const r of results)if(r.status==='rejected')console.error(r.reason);
 assert.ok(results.every(r=>r.status==='fulfilled'));
}finally{await client.close()}
