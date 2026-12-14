// Presentation only. Every destination and action comes from the current game view.
import {modeLabel} from './v18-career.js';

const symbols = {
  career:'M3 9 12 3l9 6H3Zm2 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
  tutorial:'M2 8 12 3l10 5-10 5L2 8Zm4 3v6l6 3 6-3v-6m4-2v8',
  challenges:'M4 21V4m0 1c6-5 10 5 16 0v10c-6 5-10-5-16 0',
  collection:'M4 4h16v16H4zM8 4v16m4-10a2 2 0 1 0 4 0 2 2 0 1 0-4 0M11 16q3-4 6 0',
  quiz:'M3 9a9 9 0 1 1 1 8M3 3v6h6m3-2v6l4 2',
  home:'M3 11 12 3l9 8v10h-7v-7h-4v7H3z',
  campaign:'M3 20h18M5 16v-5h3v5m3 0V7h3v9m3 0V3h3v13',
  news:'M4 4h14v16H4zm14 4h3v10q0 2-3 2M8 8h6m-6 4h6m-6 4h4',
  journal:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  settings:'M3 7h6m4 0h8M3 17h11m4 0h3M9 4h4v6H9zm5 10h4v6h-4z',
  save:'M4 4h14l3 3v13H4zM8 4v6h8V4m-8 16v-6h9v6'
};
export const icon = key => '<svg aria-hidden="true" class="u-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+(symbols[key]||symbols.career)+'"/></svg>';

export function startDesk(ctx,names,descriptions){
  const {L,esc,button}=ctx, saves=ctx.careers(), current=ctx.saved('career');
  const studyRecord=ctx.study?.()??ctx.saved('collection');
  const due=studyRecord?.reviews?.filter(r=>r.due<=Date.now()).length||0;
  const primary=(label,key,extra='')=>button(label,'lobby:'+key,'class="primary" '+extra);
  const full=!ctx.freeCareer();
  const play=current?primary(L('이어서 하기','Continue')+'  →','career'):'';
  const create=button('+  '+L('새 커리어','New career'),current?'lobby:new:career':'lobby:career',
    (current?'':'class="primary" ')+(full?'disabled':''));
  const date=s=>esc(s.v18?.calendar?.date||s.year+' Q'+s.quarter);
  const hero='<section class="u-hero" data-lobby-mode="career">'+
    '<div class="eyebrow">★ &nbsp; UNITED STATES &nbsp; / &nbsp; 1900 – 2026</div>'+
    '<h1>American<br>Political Manager</h1>'+
    '<p>'+(current?'<strong>'+esc(current.name)+'</strong> &nbsp; · &nbsp; '+date(current)+' &nbsp; · &nbsp; '+esc(current.state):
      L('보좌관으로 역사를 경험하거나, 직접 선거에 도전하세요.','Work inside a congressional office or run your own campaign.'))+'</p>'+
    '<div class="toolbar">'+play+create+'</div>'+
    (full?'<small>'+L('저장 공간이 가득 찼습니다. 기존 커리어를 열어 저장을 관리하세요.','All slots are full. Open a career to manage saves.')+'</small>':'')+'</section>';
  const list=saves.length?'<section class="u-saves"><h2>'+icon('save')+L('저장된 커리어','Saved careers')+' · '+saves.length+'/5</h2>'+
    saves.map(({id,save:s})=>button('<b>'+esc(s.name)+'</b><small>'+date(s)+' · '+esc(s.state)+' · '+esc(s.party)+' · '+
      (modeLabel[s.mode]?L(...modeLabel[s.mode]):esc(s.mode))+'</small>','lobby:load:'+id)).join('')+'</section>':'';
  const cards=['tutorial','challenges','collection','quiz'].map(k=>{
    const study=k==='quiz', saved=study?studyRecord?.reviews?.length:ctx.saved(k);
    const meta=study?L('복습 예정','Due for review')+' '+due:k==='tutorial'?L('첫 플레이 추천','Start here'):k==='challenges'?L('역사 선거','Historical races'):L('기록실','Archive');
    const enter={tutorial:['연습 시작','Try tutorial'],challenges:['선거 선택','Pick a race'],collection:['도감 열기','Browse'],quiz:['학습 시작','Practice']};
    const title=study?L('반복 학습','Spaced practice'):L(...names[k]);
    const desc=study?L('얼굴, 이름, 소속 정당과 지역구를 짧은 퀴즈로 익힙니다.','Review faces, offices, parties and districts in short quizzes.'):L(...descriptions[k]);
    return '<article class="u-mode '+(study?'apm-study-entry':'')+'" data-lobby-mode="'+k+'"><div>'+icon(k)+'<small>'+meta+'</small></div>'+
      '<h2>'+title+'</h2><p>'+desc+'</p>'+button((saved?L('이어서 하기','Continue'):L(...enter[k]))+'  →','lobby:'+k)+
      (saved&&k==='tutorial'?button(L('처음부터 다시','Restart tutorial'),'lobby:new:tutorial'):'')+'</article>';
  }).join('');
  return hero+list+'<div class="u-modes">'+cards+'</div>';
}

export function deskNav({L,button},staff,blocked){
  const links=[['home','집무실','Office'],['news','정치 뉴스','News'],['journal','인연 기록','Journal']];
  if(!blocked){
    links.splice(1,0,['time','진행','Advance']);
    if(staff)links.push(['career','채용','Jobs']);
    links.push(['save','저장 관리','Saves']);
  }
  return '<div class="nav-groups u-dock">'+links.map(([k,ko,en])=>button(icon(k)+L(ko,en),'ui:'+k,'data-jump="'+k+'"')).join('')+
    button(icon('settings')+L('메인 메뉴','Menu'),'lobby:back')+'</div>';
}

const find=selector=>document.querySelector(selector);
function reveal(node){
  if(!node)return;
  if(node.matches('details'))node.open=true;
  if(!node.matches('button,input,select,a,summary'))node.tabIndex=-1;
  node.focus({preventScroll:true});
  node.scrollIntoView({block:'start'});
}
function top(){
  find('#screen').focus({preventScroll:true});
  window.scrollTo(0,0);
}
const targets={time:'.v18-next',home:'.v18-calendar',news:'.v18-news-center',journal:'#u-journal',career:'[data-staff-market]',save:'.v18-foot',
  work:'.v18-actions',results:'.election-night',notebook:'#i1-notebook',archive:'.v18-news-center details',actions:'.guided-step, #quarter-actions'};
export function jump(key){
  if(key==='home')top();
  else if(targets[key])reveal(find(targets[key]));
  document.querySelectorAll('.u-dock [data-jump]').forEach(b=>{
    b.classList.toggle('active',b.dataset.jump===key);
    if(b.dataset.jump===key)b.setAttribute('aria-current','location');
    else b.removeAttribute('aria-current');
  });
}

// Renders replace #screen. Keep keyboard context, open sections and unfinished searches.
function selector(el){
  if(!el)return '';
  if(el.id)return '#'+CSS.escape(el.id);
  for(const key of ['data-person-open','data-action','data-tab','data-group']){
    if(el.hasAttribute(key))return '['+key+'="'+CSS.escape(el.getAttribute(key))+'"]';
  }
  return '';
}
let previous='', origin='', article='';
export function beforeView(){
  const focused=document.activeElement;
  const read=focused?.closest('[data-news-id]');
  if(read)article=(read.closest('details')?'.v18-news-center details ':'.v18-news-center > ')+selector(read.querySelector('button'));
  const sections=Array.from(document.querySelectorAll('details[id], [data-staff-market] details, details[data-section]'));
  return {focus:selector(focused),action:focused?.dataset.action||'',open:sections.map(d=>[d.id||d.dataset.section||d.querySelector('summary')?.textContent,d.open]),
    search:find('#search')?.value, pos:focused?.selectionStart};
}
export function afterView(old,key,L){
  const screen=find('#screen'), first=!previous, changed=key!==previous;
  previous=key;
  if(!changed&&old.focus!=='#language'){
    for(const d of screen.querySelectorAll('details[id], [data-staff-market] details, details[data-section]')){
      const pair=old.open.find(([k])=>k===(d.id||d.dataset.section||d.querySelector('summary')?.textContent));
      if(pair)d.open=pair[1];
    }
  }
  for(const el of screen.querySelectorAll('progress:not([aria-label])')){
    const name=el.parentElement.querySelector('small,h2,strong')?.textContent||L('진행률','Progress');
    el.setAttribute('aria-label',name);
  }
  for(const el of document.querySelectorAll('#sidebar button.active'))el.setAttribute('aria-current','page');
  for(const el of screen.querySelectorAll(':scope > .notice'))el.setAttribute('role','alert');
  const form=find('#startform');
  if(form){
    const preview=()=>{const v=form.elements;
      find('#u-preview').textContent=[v.namedItem('name').value.trim()||'Alex Morgan',v.year.value,v.state.selectedOptions[0]?.text,v.party.selectedOptions[0]?.text].join('  ·  ');
      find('#u-level').textContent=v.mode.value==='staff'?L('보좌관 경력에는 선거 난이도가 적용되지 않습니다.','Election difficulty does not affect staff progression.'):v.mode.value==='state51'?L('가상 주의 지역별 선거 경쟁 강도에 적용됩니다.','Affects electoral competition in all three regions.'):
        L('선거 시작 점수, 자금과 상대 압박에 영향을 줍니다.','Affects starting score, funding and campaign pressure.');
    };
    form.addEventListener('input',preview);form.addEventListener('change',preview);preview();
  }
  const status=screen.querySelector(':scope > .notice');
  if(status){reveal(status);return}
  if(old.focus.startsWith('[data-person-open'))origin=old.focus;
  if(old.action==='closeprofile'&&origin&&find(origin)){reveal(find(origin));return}
  if(changed){if(!first)top();return}
  if(old.search!==undefined&&find('#search')&&old.action!=='ui:clear')find('#search').value=old.search;
  const action=old.action;
  if(action.startsWith('v18:news:read:'))return reveal(find('.v18-news-detail'));
  if(action==='v18:news:close')return reveal((article&&find(article))||find('.v18-news-center'));
  if(/^v18:news:(next|prev)$/.test(action))return reveal(find('.u-results'));
  if(action==='v18:election')return reveal(find('.v18-feedback'));
  if(action==='v18:next'||/^v18:calendar:(ack|close)$/.test(action))return top();
  if(action.startsWith('v18:calendar:answer:'))return reveal(find('.encounter-result,.v18-feedback'));
  if(action.startsWith('v18:work:')||action==='v18:election'){
    const info=find('.v18-feedback');
    if(info){info.tabIndex=-1;info.focus({preventScroll:true});info.scrollIntoView({block:'nearest'})}
    return;
  }
  if(/^v18:(apply|campaign):/.test(action))return reveal(find('[data-staff-market] [role=status]'));
  if(action==='v17:reveal')return reveal(find('.election-night'));
  if(['search','prev','more','ui:clear'].includes(action))return reveal(find('#u-directory-count'));
  const target=old.focus&&find(old.focus);
  if(target&&!target.disabled&&target!==document.activeElement){
    target.focus({preventScroll:true});
    if(target.id==='search'&&old.pos!=null)target.setSelectionRange(old.pos,old.pos);
  }
}
