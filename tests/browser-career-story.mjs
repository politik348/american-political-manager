// Run against a static server, or compare two local trees with U01_BASE_DIR and U01_EDIT_DIR.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const {U01_BASE_DIR:base,U01_EDIT_DIR:edit,U01_CHANNEL:channel,U01_OUT:out='u01-shots',APM_URL:url='http://127.0.0.1:8000/'}=process.env;
const browser=await chromium.launch({headless:true,channel});
fs.mkdirSync(out,{recursive:true});
async function inspect(width,height){
 const viewport={width,height}, mobile=width<800;
 const context=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],consoleErrors=[],missing=new Set();
 const current=true, data={};
 page.setDefaultTimeout(9000);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 data.networkErrors=0;
 page.on('console',msg=>{
  if(msg.type()!=='error')return;
  if(msg.text().startsWith('Failed to load resource:'))data.networkErrors++;
  else consoleErrors.push(msg.text().slice(0,120));
 });
 if(base){
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==new URL(url).origin)return route.abort();
   const rel=u.pathname.slice(1)||'index.html';
   const file=current&&edit&&fs.existsSync(path.join(edit,rel))?path.join(edit,rel):path.join(base,rel);
   if(!fs.existsSync(file)){missing.add(rel);return route.fulfill({status:404})}
   return route.fulfill({path:file});
  });
 }
 const el=s=>page.locator(s),click=key=>el('[data-action="'+key+'"]').click();
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('apm-v18-protected-p1')));
 const shot=async key=>{
  await page.evaluate(()=>document.fonts.ready);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' overflow');
  await page.screenshot({path:path.join(out,'career-'+width+'-'+key+'.png')});
 };
 const view=key=>click('arc:view:'+key),act=key=>click('arc:do:'+key);
 const nextQuarter=async()=>{
  const start=(await read()).quarter;
  for(let i=0;i<160;i++){
    const d=(await read()).v18,c=d.calendar;
    if((await read()).quarter!==start&&!c.pending&&await el('#arc').count())return;
    if(await el('[data-action="v18:calendar:ack"]').count())await click('v18:calendar:ack');
    else if(c.pending?.answered)await click('v18:calendar:close');
    else if(c.pending)await el('[data-action^="v18:calendar:answer:"]:enabled').first().click();
    else if(d.actionPoints===2)await el('.v18-work-focus').click();
    else if(d.actionPoints===1)await click('v18:work:rest');
    else if(await el('[data-action="v18:election"]').count())await click('v18:election');
    else await click('v18:next');
  }
  throw Error('Calendar stalled');
 };
 try{
   await page.goto(new URL('index.html',url).href);await click('lobby:career');
   await el('#careermode').selectOption('state51');await el('#startdifficulty').selectOption('normal');
   await el('#startform button[type=submit]').click();await click('v18:calendar:pace:fast');
   await el('[data-action="arc:do:visit:0"]').waitFor();
   for(let i=0;i<20;i++){
     const state=await read();
     if(state.v18.rank<3)assert.equal(await el('[data-action="arc:view:house"]').count(),0);
     await act('visit:'+((state.year+state.quarter)%3));await nextQuarter();
     if([3,11,19].includes(i))assert.equal((await read()).v18.rank,i===3?1:i===11?2:3);
   }
   await view('race');await shot('race');await view('house');await act('file:0');await shot('file');
   await nextQuarter();await act('deal:1');await shot('deal');await page.reload();await click('lobby:load:p1');
   assert.equal((await read()).arc.promise.by,'Lou Park');
   await nextQuarter();await act('visit:1');assert.equal((await read()).arc.kept,1);
   await nextQuarter();await view('house');await act('vote');
   assert.equal((await read()).arc.bills[0].stage,1);
   await nextQuarter();await act('vote');await shot('passed');
   assert.equal((await read()).arc.bills[0].stage,2);
   await view('paper');await shot('news');await view('life');
   const download=page.waitForEvent('download');await click('arc:download');
   const file=await download;assert.match(fs.readFileSync(await file.path(),'utf8'),/Alex Morgan/);
   page.once('dialog',x=>x.accept());await click('arc:retire');await shot('life');
   await page.reload();await click('lobby:load:p1');await click('arc:resume');
   const saved=await read();
   assert.deepEqual(saved.arc.milestones.slice(-2).map(n=>n.key),['retired','resumed']);
   assert.equal(saved.arc.bills[0].rolls.length,2);
   await el('#sidebar [data-action="lobby:back"]').click();
   await click('lobby:challenges');await click('v17:challenge:c1960');
   await click('v17:route:1');await el('.arc-year').scrollIntoViewIfNeeded();await shot('year');
   assert.equal(await el('[data-action="v17:route:1"]').getAttribute('aria-pressed'),'true');
   await el('#sidebar [data-action="lobby:back"]').click();
   await click('lobby:new:career');await el('#startform button[type=submit]').click();
   await act('case:0');await shot('case');
   assert.deepEqual(errors,[]);assert.deepEqual(consoleErrors,[]);
   console.log(width,'passed · local election, legislative deal/reload, roll calls, news, retirement, scenario, staff');
 }finally{await context.close()}
}
try{for(const [w,h] of [[1440,900],[390,844]])await inspect(w,h)}finally{await browser.close()}
