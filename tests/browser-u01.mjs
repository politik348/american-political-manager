// Run against a static server, or compare two local trees with U01_BASE_DIR and U01_EDIT_DIR.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const {U01_BASE_DIR:base,U01_EDIT_DIR:edit,U01_CHANNEL:channel,U01_OUT:out='u01-shots',APM_URL:url='http://127.0.0.1:8000/'}=process.env;
const browser=await chromium.launch({headless:true,channel});
const results=[],failures=[];
fs.mkdirSync(out,{recursive:true});
const sizes=[[1440,900],[390,844],[768,1024],[1280,800],[1920,1080]];
const write=(name,data)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(data,null,2));
async function inspect(width,height,variant,legacy){
 const viewport={width,height}, mobile=width<800;
 const context=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],consoleErrors=[],missing=new Set();
 const current=variant==='after', data={width,height,variant,views:{},errors,consoleErrors};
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
 const shot=async(name,save=true)=>{
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const view=await page.evaluate(()=>{
   const rect=s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().top+scrollY):null};
   const active=[...document.querySelectorAll('button,input,select,summary')].filter(x=>x.checkVisibility()&&!x.disabled);
   return {width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,
    next:rect('[data-action="v18:next"]'),search:rect('#search'),action:rect('.v18-work-focus'),
    unnamed:active.filter(e=>!e.labels?.length&&!e.innerText&&!e.ariaLabel&&!e.title).map(e=>e.id||e.tagName),
    smallButtons:active.filter(e=>e.tagName==='BUTTON'&&e.offsetHeight<44).length};
  });
  data.views[name]=view;
  if(current&&view.unnamed.length)failures.push([width,name,view.unnamed]);
  if(current&&view.width>width+1)failures.push([width,name,view.width]);
  if(save)await page.screenshot({path:path.join(out,variant+'-'+width+'-'+name+'.png'),animations:'disabled'});
 };
 try{
  const start=Date.now();
  await page.goto(new URL('index.html',url).href);
  await el('[data-action="lobby:career"]').waitFor();
  data.startMs=Date.now()-start;
  await page.waitForFunction(()=>document.documentElement.dataset.p1PortraitsReady==='true');
  await shot('lobby');
  if(process.env.U01_EXTRA==='1'){
   const group=g=>el('[data-group="'+g+'"]').click();
   const tab=t=>el('[data-tab="'+t+'"]').click();
   const menu=()=>el('#sidebar [data-action="lobby:back"]').click();
   await click('lobby:quiz');await el('#study-form').waitFor();await shot('study');
   await click('lobby:back');await click('lobby:challenges');await shot('challenges');await menu();
   await click('lobby:career');await el('#careermode').selectOption('alternate');
   await el('#startyear').selectOption('2026');await el('#startform button[type=submit]').click();
   await el('#i1-notebook').waitFor({state:'attached'});await page.waitForFunction(()=>document.querySelector('#i1-pilot'));await shot('alternate');
   await click('ui:notebook');await el('#u-book input').fill('P01');await el('#u-book button').click();await shot('book');
   await group('home');await tab('inbox');await shot('inbox');await tab('events');await shot('events');
   await group('career');await shot('development');await tab('relations');await shot('relations');
   await group('campaign');await shot('warroom');await tab('elections');await shot('elections');
   await group('government');assert.ok(await el('.notice').count());
   await group('collection');await tab('states');await shot('states');await tab('history');await shot('history');
   await tab('cards');await shot('cards');await group('settings');await shot('settings');await menu();
   await click('lobby:new:career');await el('#careermode').selectOption('state51');await el('#startform button[type=submit]').click();await shot('state51');await menu();await shot('saved');
   await el('#language').click();await shot('english');await click('lobby:career');await shot('english-office');
   assert.deepEqual(errors,[]);
 
   assert.deepEqual(consoleErrors,[]);
   return;
  }
  if(current){
   await page.keyboard.press('Tab');
   data.firstTab=await page.evaluate(()=>document.activeElement.className||document.activeElement.id);
   assert.equal(data.firstTab,'u-skip');
   await page.keyboard.press('Enter');await page.keyboard.press('Tab');
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'lobby:career');
  }
  if(current)await page.keyboard.press('Enter');else await click('lobby:career');
  await page.evaluate(()=>scrollTo(0,0));await shot('setup');
  await el('#startform button[type="submit"]').click();
  await el('.v18-desk').waitFor();
  await el('[data-action="v18:next"]:enabled').waitFor();
  await page.evaluate(()=>scrollTo(0,0));await shot('office');
  if(current){
    await click('ui:time');assert.ok(await el('.v18-next').evaluate(e=>e.getBoundingClientRect().top<innerHeight));
    await click('ui:home');assert.equal(await page.evaluate(()=>scrollY),0);
  }
  const slot='apm-v18-protected-p1';
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot);
  const original=await read();
  assert.equal(original.v18.calendar.date,'1960-01-01');
  if(current&&legacy)assert.deepEqual(original,legacy);
  await el('.v18-work-focus').click();
  assert.equal((await read()).v18.actionPoints,1);
  await click('v18:work:rest');
  assert.equal((await read()).v18.actionPoints,0);
  await click('v18:calendar:pace:fast');
  for(let i=0;i<42;i++){
   const answer=el('[data-action^="v18:calendar:answer:"]:enabled');
   if(await answer.count()){
    if(!data.views.dialogue||(!data.views.scene&&await el('[data-v18-scene]').count())){
     await page.evaluate(()=>scrollTo(0,0));
     if(current&&await el('[data-v18-scene]').count()){
      const img=el('.u-cast img').first();
      if(await img.count()){
       await img.evaluate(i=>i.decode());data.dialoguePhoto=await img.getAttribute('src');
       assert.match(data.dialoguePhoto,/p1-portraits/);
      }
     }
     await shot(await el('[data-v18-scene]').count()?'scene':'dialogue');
    }
    await answer.first().click();
    await el('.v18-feedback').waitFor();await click('v18:calendar:close');
   }else if(await el('[data-action="v18:calendar:ack"]').count()){
    await page.evaluate(()=>scrollTo(0,0));
    if(!data.views.edition)await shot('edition');
    await click('v18:calendar:ack');
   }else if(await el('[data-action="v18:next"]:enabled').count())await click('v18:next');
   else break;
   if(data.views.scene&&data.views.edition&&await el('.v18-mission').count())break;
  }
  if(current)await click('ui:news');
  else await el('.v18-news-center').evaluate(x=>x.scrollIntoView());
  await shot('news');
  const readBtn=el('.v18-news-center > .v18-news-row button:enabled').first();
  if(await readBtn.count()){
   await readBtn.click();await el('.v18-news-detail').waitFor();await click('v18:news:close');
  }
  if(current){
   const filter=el('[data-v18-news-filter]');
   if(!await filter.isVisible())await el('.v18-news-center details summary').click();
   await filter.locator('[name=query]').fill('unlikely-match-u01');
   await filter.locator('[type=submit]').click();
   assert.equal(await el('.v18-news-center details [data-news-id]').count(),0);
   await el('[data-clear-news]').click();
   assert.equal(await filter.locator('[name=query]').inputValue(),'');
   await click('ui:journal');assert.ok(await el('#u-journal').evaluate(e=>e.open));
   if(await el('#u-contacts').count()){
    await el('#u-contacts input').fill('D000587');await el('#u-contacts button').click();
    assert.equal(await el('.u-contact').count(),1);
   }
  }
  const saved=await read();
  await el('#sidebar [data-action="lobby:back"]').click();
  await page.reload();await click('lobby:load:p1');
  assert.deepEqual((await read()).v18.calendar,saved.v18.calendar);
  await el('#sidebar [data-action="lobby:back"]').click();
  await click('lobby:tutorial');await el('.guided-step').waitFor();
  await page.evaluate(()=>scrollTo(0,0));await shot('campaign');
  await el('#sidebar [data-action="lobby:back"]').click();
  await click('lobby:collection');
  await el('#search').waitFor();
  await page.waitForFunction(()=>document.documentElement.dataset.p1PortraitsReady==='true'&&!document.querySelector('#screen').textContent.includes('불러오는 중'));
  await page.evaluate(()=>scrollTo(0,0));await shot('people');
  if(current){
   await el('#u-sort').selectOption('name');
   await el('#u-photo-only').check();
  }
  await el('#search').fill('hist:alton-b-parker');await el('#search').press('Enter');
  const card=el('[data-person-open="hist:alton-b-parker"]');
  await card.click();const photo=el('.profile img[data-person]').first();
  await photo.evaluate(i=>i.decode());
  assert.match(await photo.getAttribute('src'),/Q443866-4f5e63595e6e2937.webp$/);
  await el('.profile .p1-photo-credit').first().waitFor();
  await page.evaluate(()=>scrollTo(0,0));await shot('profile');
  await click('closeprofile');
  if(current){
   assert.equal(await card.evaluate(e=>e===document.activeElement),true);
   await click('ui:clear');
   await click('lobby:back');
   await el('#language').click();await shot('english',false);
   if(legacy){
    await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[slot,legacy]);
    await page.reload();await click('lobby:load:p1');
    assert.deepEqual((await read()).v18,legacy.v18);
    data.restoredFromBase=true;
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(consoleErrors,[]);
  return original;
 }finally{
  data.missing=Array.from(missing);results.push(data);write('metrics',results);
  console.log(width,variant,data.startMs,Object.keys(data.views).join(','),'overflow',JSON.stringify(failures),'errors',errors.length);
  await context.close();
 }
}
try{
 for(const [w,h] of sizes){
  const old=base&&edit&&process.env.U01_EXTRA!=='1'?await inspect(w,h,'before'):null;
  await inspect(w,h,'after',old);
 }
 assert.deepEqual(failures,[]);
}finally{await browser.close()}
