import {encounterDate,encounterSlot} from './encounters.js';
import {pilotBook,eligible,startPilot,answerPilot,chainIntro,approvedPhoto,suggestPilot,startSuggested,archiveDate,portraitUrls} from './i1-pilot.js';
export function makePilotUI(ctx,c,loadError){
 const {T,L,esc,button,safeUrl}=ctx,S=()=>ctx.state(),B=(ko,en,a)=>button(L(ko,en),'meet:pilot:'+a);
 const bi=x=>esc(L(x.ko,x.en));
 const personLabel=x=>{const ko=x.ko||ctx.people().find(p=>p.id===x.id)?.ko;return ko&&ko!==x.name?T(ko,x.name):x.name};
 const factLabel=x=>{const ko=x.ko,en=x.en;if(ko&&en&&ko!==en&&/^(?:연방 |미국 |주 )?(?:하원의원|상원의원|주지사|대통령|부통령|의원|대법관|보좌관|민주당|공화당|무소속|하원|상원)(?:$|\s)/.test(ko))return T(ko,en);const p=ctx.people().find(p=>p.name===en||p.ko===ko&&p.ko);return p?personLabel(p):L(ko,en)};
 function render(place='career'){
  const s=S(),mode=ctx.mode();if(!s||mode==='collection'||mode==='challenges'&&!s.politics?.active||s.development?.retired&&!s.politics?.active)return '';
  const title=L('역사 대화 기록실','Historical dialogue archive');
  if(loadError||!c)return '<section class="panel"><h2>'+title+'</h2><p>'+(loadError==='loading'?L('작성형 자료를 불러오는 중입니다. 기존 만남은 이용할 수 있습니다.','Loading authored records. Generated encounters remain available.'):L('작성형 자료를 불러오지 못했습니다. 기존 만남은 유지됩니다.','Authored data unavailable. Generated encounters remain available.'))+'</p></section>';
  const b=pilotBook(s),liveDate=encounterDate(s),date=archiveDate(s,liveDate,c.archiveHorizon),v=c.scenes.find(x=>x.id===b.active?.id&&x.date<=date);
  const proposal=suggestPilot(s,c,ctx.people(),liveDate,encounterSlot(s),place);
  let out='<section class="panel v18-readable-encounter" id="i1-pilot"><h2>'+title+'</h2><p>'+L('가상 재현 · 실제 발언 또는 현재 재임을 뜻하지 않음 · 역사 검증 진행 중','Fictional reconstruction, not actual quotations or current office; historical audit ongoing')+'</p><p>'+L('자료 등록 / 구조 통과 / 현재 날짜 접근 가능','Registered / structurally valid / date-accessible')+': '+c.registered+' / '+c.scenes.length+' / '+eligible(c,date).length+'</p>';
  if(!v){if(date!==liveDate)out+='<p class="muted">'+L('최종 분기 기록실 자료 기준일','Final-quarter archive cutoff')+': '+esc(date)+'</p>';if(proposal)out+='<aside class="notice" data-i1-appointment><strong>'+L('오늘 일정 관련 역사 기록','Historical record related to this appointment')+'</strong><p>'+L('현재 재임 기록과 날짜가 일치하는 가상 재현입니다. 실제 현직자 만남과 별개입니다.','Dated fictional reconstruction with matching service records; separate from the generated live encounter.')+'</p>'+B('관련 역사 대화 열기','Open related historical dialogue','suggest:'+place+':'+proposal.id)+'</aside>';const all=eligible(c,date,b.pack),pages=Math.max(1,Math.ceil(all.length/10)),page=Math.min(Math.max(0,b.page||0),pages-1);return out+'<div class="toolbar">'+B('전체','All','pack:all')+B('하원','House','pack:P01')+B('상원','Senate','pack:P02')+'</div><form class="toolbar" id="i1-search"><label for="i1-jump">'+L('장면 ID','Scene ID')+'</label><input id="i1-jump" name="sceneId" autocomplete="off" placeholder="P01-1830" maxlength="9" value="'+esc(b.query||'')+'">'+'<button type="submit">'+L('열기','Open')+'</button></form>'+(b.searchError?'<p role="alert" data-i1-search-error>'+ (b.searchError==='future'?L('현재 게임 날짜보다 이후의 장면입니다.','Scene is later than the game date.'):L('등록되지 않았거나 검증 보류 중인 장면입니다.','Scene is missing or held for verification.'))+'</p>':'')+all.slice(page*10,page*10+10).map(x=>'<p>'+button(esc(x.id+' · '+x.date+' · '+L(x.venue.ko,x.venue.en)),'meet:pilot:start:'+x.id)+(b.history[x.id]?' ✓':'')+'</p>').join('')+'<div class="toolbar">'+B('이전','Previous','prev')+' '+(page+1)+' / '+pages+' '+B('다음','Next','next')+'</div></section>'}
  const answered=b.active.selected!==null,correct=v.response.choices.find(x=>x.id===v.response.correct),names=v.cast.map((x,i)=>!answered&&[correct.ko,correct.en].some(z=>[x.name,x.ko].includes(z))?L('인물','Person')+' '+(i+1):personLabel(x));
  const speaker=t=>t.speaker.startsWith('npc:')?names[+t.speaker.slice(4)]:({player:L('나','You'),aide:L('보좌관','Aide'),host:L('진행자','Host')}[t.speaker]||t.speaker);
  const turns=xs=>xs.map(t=>'<div class="encounter-speech encounter-npc"><small>'+esc(speaker(t))+'</small><p>'+bi(t)+'</p></div>').join('');
  const intro=chainIntro(s,c,v,date);out+='<div class="eyebrow">'+esc(v.id+' · '+v.date)+'</div><h3>'+bi(v.venue)+'</h3><p>'+bi(v.context)+'</p>'+(intro?'<p class="notice" data-i1-chain>'+bi(intro)+'</p>':'');
  out+=v.cast.map((x,i)=>{const p=approvedPhoto(c,v,i),local=!p&&answered&&ctx.p1Photo?.(x.id),urls=p?portraitUrls(p):[];return '<figure class="encounter-person">'+(local?'<img class="portrait" src="./'+esc(local.path)+'" alt="'+esc(names[i])+'" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>'+L('사진 없음','Portrait unavailable')+'</span>':p&&answered?'<img class="portrait" src="'+(/^\.\/assets\/i1-approved-portraits\/[A-Z][0-9]{6}-[a-f0-9]{16}\.(jpg|png)$/.test(urls[0])?esc(urls[0]):safeUrl(urls[0]))+'" data-i1-alternates="'+esc(JSON.stringify(urls.slice(1)))+'" alt="'+esc(names[i])+'" onerror="const a=JSON.parse(this.dataset.i1Alternates||\'[]\');if(a.length){this.dataset.i1Alternates=JSON.stringify(a.slice(1));this.src=a[0]}else{this.hidden=true;this.nextElementSibling.hidden=false}"><span hidden>'+L('사진 없음','Portrait unavailable')+'</span>':'<span>'+L('사진 없음','Portrait unavailable')+'</span>')+'<figcaption>' +esc(names[i])+(local?ctx.p1Credit(local):p&&answered?'<small> · '+L('일반 초상/역사 자료 · 사건 사진 아님','Portrait / historical artifact, not event photograph')+' · '+esc(p.date)+' · '+esc(p.credit)+' · '+esc(p.rights)+' · <a href="'+safeUrl(p.metadata)+'" target="_blank" rel="noopener">'+L('출처','Source')+'</a></small>':'')+'</figcaption></figure>'}).join('');
  out+=turns(v.opening)+'<div class="encounter-speech encounter-question"><p>'+esc(L(v.response.ko,v.response.en).replace('{{blank}}',answered?L(v.response.choices.find(x=>x.id===b.active.selected).ko,v.response.choices.find(x=>x.id===b.active.selected).en) :'_____'))+'</p></div>';
  if(!answered)out+='<div class="encounter-options">'+v.response.choices.map(x=>button(esc(factLabel(x)),'meet:pilot:answer:'+x.id)).join('')+'</div>';
  else out+='<div role="status" class="encounter-result '+(b.active.correct?'is-correct':'is-review')+'" data-i1-result="'+(b.active.correct?'correct':'incorrect')+'"><small>'+(b.active.correct?L('정답','Correct'):L('정답 확인','Review answer'))+'</small><strong>'+esc(factLabel(correct))+'</strong></div>'+turns(v.followup[b.active.correct?'correct':'incorrect'])+'<details><summary>'+L('역사 근거 문서','Historical evidence')+'</summary>'+v.evidence.map(e=>'<p><a href="'+safeUrl(e.url)+'" target="_blank" rel="noopener">'+esc(e.claim||e.url)+'</a> · '+esc(e.asOf)+'</p>').join('')+'</details>';
  return out+B('기록실 목록','Back to archive','close')+'</section>';
 }
 function handle(a){const s=S();if(!s||loadError||!c)return false;const b=pilotBook(s),liveDate=encounterDate(s),date=archiveDate(s,liveDate,c.archiveHorizon);if(a.startsWith('jump:')){const id=a.slice(5).trim().toUpperCase();b.query=id;const ok=startPilot(s,c,id,date);b.searchError=ok?'':(!c.scenes.some(x=>x.id===id)?'missing':'future');return ok;}if(a.startsWith('suggest:')){const [,place,id]=a.split(':');return startSuggested(s,c,ctx.people(),liveDate,encounterSlot(s),place,id)}if(a.startsWith('start:'))return startPilot(s,c,a.slice(6),date);if(a.startsWith('answer:'))return answerPilot(s,c,a.slice(7),date);if(a==='close'){b.active=null;return true}if(a==='prev'||a==='next'){const pages=Math.max(1,Math.ceil(eligible(c,date,b.pack).length/10));b.page=Math.max(0,Math.min(pages-1,(b.page||0)+(a==='next'?1:-1)));return true}if(['pack:all','pack:P01','pack:P02'].includes(a)){b.pack=a.slice(5);b.page=0;return true}return false}
 let bookState=null;
 function journal(){
  const s=S();if(!s||!c)return '';
  const b=pilotBook(s),contacts=Object.values(b.archiveContacts||{}),docs=Object.entries(b.documents||{});
  if(bookState?.save!==s)bookState={save:s,query:'',sort:'recent',page:0};
  const term=bookState.query.toLowerCase().trim();
  const records=contacts.filter(x=>[x.name,x.id,...Object.keys(x.scenes||{})].join(' ').toLowerCase().includes(term));
  if(bookState.sort==='name')records.sort((a,b)=>a.name.localeCompare(b.name));
  else records.reverse();
  const pages=Math.max(1,Math.ceil(records.length/32));
  bookState.page=Math.max(0,Math.min(bookState.page,pages-1));
  const controls='<form id="u-book" class="toolbar"><input type="search" name="lookup" aria-label="'+L('수첩 검색','Find a contact')+'" placeholder="'+L('이름, 인물·장면 ID','Name, person or scene ID')+'" value="'+esc(bookState.query)+'"><select name="order" aria-label="'+L('수첩 정렬','Contact order')+'"><option value="recent">'+L('최근 등록순','Last added')+'</option><option value="name" '+(bookState.sort==='name'?'selected':'')+'>'+L('이름순','By name')+'</option></select><button type="submit">'+L('찾기','Find')+'</button></form>'+
    '<p role="status">'+records.length+' · '+(bookState.page+1)+' / '+pages+'</p>'+
    (pages>1?button(L('이전','Previous'),'ui:book-prev',bookState.page?'':'disabled')+button(L('다음','Next'),'ui:book-next',bookState.page+1<pages?'':'disabled'):'');
  const disclaimer=L('일반 인물 초상 — 사건 당시 사진 아님','General portrait — not an event photograph');
  const figure=(x,kind,src,credit,alternates=[])=>'<figure class="encounter-person" data-i1-notebook-person="'+esc(x.id)+'" data-portrait-kind="'+kind+'"><img class="portrait" loading="lazy" src="'+src+'" data-i1-alternates="'+esc(JSON.stringify(alternates))+'" alt="'+esc(x.name)+'" onerror="const a=JSON.parse(this.dataset.i1Alternates||\'[]\');if(a.length){this.dataset.i1Alternates=JSON.stringify(a.slice(1));this.src=a[0]}else{this.hidden=true;this.nextElementSibling.hidden=false}"><span hidden>'+L('사진 없음','Portrait unavailable')+'</span><figcaption><p>'+esc(x.name)+' · '+L('기록','Records')+' '+Object.keys(x.scenes||{}).length+'</p><small>'+disclaimer+'</small>'+credit+'</figcaption></figure>';
  return '<details class="panel encounter-journal" id="i1-notebook"><summary>'+L('역사 대화 인물·문서 수첩','Historical dialogue people and documents')+' · '+contacts.length+' / '+docs.length+'</summary><p>'+L('기록실 학습 이력이며 실제 현직자 인맥 수치와 구분됩니다.','Archive learning history, separate from live political contacts.')+'</p>'+controls+'<div class="u-book-cards">'+records.slice(bookState.page*32,bookState.page*32+32).map(x=>{
   const bundled=ctx.bundledPhoto?.(x.id),local=ctx.p1Photo?.(x.id);
   if(bundled)return figure(x,'bundled','./'+esc(bundled.file),'<small>'+esc(bundled.rights||'')+' · <a href="'+safeUrl(bundled.source)+'" target="_blank" rel="noopener">'+L('사진 출처','Photo source')+'</a></small>');
   if(local)return figure(x,'p1','./'+esc(local.path),ctx.p1Credit(local));
   const p=/^[A-Z][0-9]{6}$/.test(x.id||'')?(c.notebookPhotos||[]).find(y=>y.id===x.id&&y.classification==='notebook_general_remote'&&/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//.test(y.url)&&/^https:\/\//.test(y.metadata)):null;
   if(!p)return '<p>'+esc(x.name)+' · '+L('기록','Records')+' '+Object.keys(x.scenes||{}).length+'</p>';
   const urls=portraitUrls(p);
   return figure(x,'remote',safeUrl(urls[0]),'<small>'+esc(p.date)+' · '+esc(p.credit)+' · '+esc(p.rights)+' · <a href="'+safeUrl(p.metadata)+'" target="_blank" rel="noopener">'+L('출처','Source')+'</a></small>',urls.slice(1));
  }).join('')+'</div>'+docs.slice(-50).map(([id,x])=>'<p>'+esc(id+' · '+x.sceneDate+' · '+x.key)+'</p>').join('')+'</details>';
 }

 function updateBook(form,delta=0){
   if(!bookState)return;
   if(form){bookState.query=form.elements.lookup.value;bookState.sort=form.elements.order.value;bookState.page=0}
   else bookState.page+=delta;
  }
  return {render,handle,journal,updateBook};
}
