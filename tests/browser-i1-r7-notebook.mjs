import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs';import {portraitUrls} from '../i1-pilot.js';import {connectedPortraitIndex} from '../p1-portrait-index.js';
const root=new URL('../data/',import.meta.url),read=p=>JSON.parse(fs.readFileSync(new URL(p,root),'utf8')),m=read('dialogue-packs/i1-index.json'),scenes=m.parts.flatMap(p=>read('dialogue-packs/'+p).scenes),contacts={};
const connected=connectedPortraitIndex(read('p1-connected.json'),read('p1-approved.json')),bundled=new Map(read('portraits.json').map(p=>[p.id,p]));
for(const p of m.notebookPhotos){const v=scenes.find(s=>s.cast.some(x=>x.id===p.id));assert.ok(v,'missing actual scene '+p.id);const x=v.cast.find(x=>x.id===p.id);contacts[p.id]={id:p.id,name:x.name,scenes:{[v.id]:v.date},appointments:{}}}
const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({serviceWorkers:'block'}),errors=[],http=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.request().resourceType()==='image')http.push({url:r.url(),status:r.status()})});
 // Disable external image downloads so the regression proves local rendering, not internet availability.
 await page.route('https://upload.wikimedia.org/**',route=>route.abort());
 const ready=()=>page.waitForFunction(()=>document.documentElement.dataset.p1PortraitsReady==='true'&&document.documentElement.dataset.bundledPortraitsReady==='true',{},{timeout:60000});
 await page.goto(new URL('index.html',process.env.APM_URL||'http://127.0.0.1:8000/').href);await ready();await page.locator('[data-action="lobby:career"]').click();await page.locator('#startyear').selectOption('2026');await page.locator('#startform select[name=mode]').selectOption('alternate');await page.locator('#startform button[type=submit]').click();
 await page.evaluate(contacts=>{const s=JSON.parse(localStorage.getItem('apm-save-v1'));s.i1Pilot={...(s.i1Pilot||{version:1,active:null,history:{},pack:'all',page:0}),archiveContacts:contacts};localStorage.setItem('apm-save-v1',JSON.stringify(s))},contacts);
 await page.reload();await ready();await page.locator('[data-action="lobby:career"]').click();await page.locator('#i1-notebook summary').click();const shown=[];
 for(const p of m.notebookPhotos){
  const figure=page.locator('[data-i1-notebook-person="'+p.id+'"]');await figure.waitFor();assert.ok((await figure.innerText()).includes('일반 인물 초상'));
  const old=bundled.get(p.id),local=connected.get(p.id),kind=old?'bundled':local?'p1':'remote',path=old?.file||local?.path,credit=old?.source||local?.commons||p.metadata;
  assert.equal(await figure.getAttribute('data-portrait-kind'),kind);assert.equal(await figure.locator('a[href="'+credit+'"]').count(),1,p.id+' actual source');
  const img=figure.locator('img');await figure.scrollIntoViewIfNeeded();await img.evaluate(i=>{i.loading='eager'});
  if(path){await img.evaluate(i=>i.decode());assert.ok((await img.getAttribute('src')).endsWith(path));assert.ok(await img.evaluate(i=>!i.hidden&&i.naturalWidth>0));assert.ok(http.some(r=>r.url===new URL(path,page.url()).href&&r.status===200),p.id+' local HTTP');shown.push({id:p.id,kind,path,displayed:true});}
  else{await figure.locator('img + span').waitFor({state:'visible',timeout:20000});shown.push({id:p.id,kind,displayed:false});}
 }
 const displayed=shown.filter(x=>x.displayed);assert.ok(displayed.length>=20,'fewer than 20 notebook portraits rendered with local HTTP 200');
 console.log('I1 R7 notebook local verification '+JSON.stringify({total:shown.length,displayed:displayed.length,rows:shown}));
 await page.locator('#language').click();await page.locator('#i1-notebook summary').click();assert.ok((await page.locator('[data-i1-notebook-person]').first().innerText()).includes('General portrait — not an event photograph'));
 const p=displayed[0];await page.route(new URL(p.path,page.url()).href,route=>route.abort());await page.reload();await ready();await page.locator('[data-action="lobby:career"]').click();await page.locator('#i1-notebook summary').click();const figure=page.locator('[data-i1-notebook-person="'+p.id+'"]');await figure.scrollIntoViewIfNeeded();await figure.locator('img + span').waitFor({state:'visible'});assert.deepEqual(errors,[]);console.log('I1 R7 notebook local fallback and actual source labels checked');
}finally{await browser.close()}
