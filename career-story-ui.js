import {contacts,currentStory,forecast,dateText,rivals,alternateBonus,history} from './career-story.js';
import {stages,delegates,regions,agendas,turn,division,activeBill,canLegislate,trustOf,nextPact,available} from './state-house.js';
import {staffRanks,stateRanks} from './v18-career.js';

function title(s,id,L){
 const federal={rep:['연방 하원','US House'],sen:['연방 상원','US Senate'],prez:['대통령','President'],gov:['주지사','Governor'],local:['지역 정치','Local office']};
 const label=s.mode==='alternate'?federal[id]:(s.mode==='staff'?staffRanks:stateRanks)[id];
 return Array.isArray(label)?L(...label):String(id??'');
}
function headline(s,n,L){
 const id=n.id,person=n.name,office=title(s,id,L);
 const district=regions[id]?L(...regions[id]):'',bill=agendas[id]?L(...agendas[id].title):'';
 const items={
  first:['첫 정치 활동','First political activity'],
  split:[person+'와 협력 종료','Alliance with '+person+' ended'],
  resumed:['정계 복귀','Returned to politics'],
  hearing:[person+'에게 마지막 공청회 발언권을 배정',person+' takes the last hearing slot'],
  brief:['서면 접수 대신 의원 브리핑 참석','Took the briefing instead of filing testimony'],
  bus:[person+(id?'의 단축 노선안 채택, 외곽 정류장 제외':'의 주말 막차 시범 운행안 채택'),person+(id?' backs a shorter route without outer stops':' wins a weekend night bus pilot')],
  visit:[person+'와 '+district+' 현장 간담회 개최','Local meeting with '+person+' · '+district],
  pledge:[person+'에게 '+district+' 방문 약속','Promised '+person+' a visit to '+district],
  kept:[person+'와의 약속 이행, '+district+' 협력 확대','Promise to '+person+' kept in '+district],
  broken:[district+' 일정 무산, '+person+'의 신뢰 하락','Missed '+district+' commitment to '+person],
  repair:['공개 설명회를 열어 평판 일부 회복','Public hearing helps rebuild credibility'],
  endorse:[person+'의 공개 지지 확보',person+' endorses the campaign'],
  referral:[person+'의 소개로 다음 의원실 지원에 추천서 확보',person+' supplies a reference for the next office application'],
  office:[(person?person+' · ':'')+'의원실 채용 확정','Hired by an office'+(person?' · '+person:'')],rejected:['채용 경쟁에서 탈락','Job application declined'],
  camp:[(person?person+' · ':'')+'신인 후보 캠프 합류','Joined a challenger team'+(person?' · '+person:'')],contract:['선거 캠프 계약 종료','Campaign contract ended'],
  promoted:[office+' 승진','Promotion · '+office],
  rival:[person+', '+district+'에서 조직 확대',person+' expands in '+district],
  return:['낙선 뒤 재도전 조직 결성','A comeback team forms after defeat'],
  file:[bill+' 발의','Filed · '+bill],amend:[bill+' 절충안 채택','Compromise adopted · '+bill],
  deal:[person+'와 '+bill+' 표결 합의','Vote agreement with '+person+' · '+bill],
  floor:[bill+' 위원회 통과','Committee approves '+bill],pass:[bill+' 본회의 가결',bill+' passes the chamber'],
  lapse:[bill+' 심사 기한 만료',bill+' lapses'],defeat:[bill+' 부결',bill+' defeated'],
  held:[office+' 재선','Reelected · '+office],won:[office+' 당선','Elected · '+office],lost:[office+' 낙선','Defeat · '+office],
  retired:['공직 생활을 마치다','A career draws to a close']
 };
 return L(...(items[n.key]||['기록','Record']))+(typeof n.number==='number'?' · '+n.number+' · '+L('상대','vs')+' '+person:'');
}
export function biography(s,L){
 const a=currentStory(s),d=s.v18,events=s.mode==='state51'?d.localElections:s.elections.slice(s.generationStart||0);
 const wins=events.filter(x=>x.won).length,losses=events.length-wins;
 const name=s.name,dates=dateText(a.started)+' – '+dateText(a.retired||turn(s)),jobs=d?.awards?.filter(x=>x.type==='hire').length||0;
 const lines=[L('가상 정치인 전기','Fictional political biography')+'   /   '+name,'',dates+' · '+s.state+' · '+s.party,
 L('마지막 직위','Last role')+' · '+title(s,d?.rank??s.office,L), ''];
 const ally=a.allies.indexOf(Math.max(...a.allies));
 if(d&&s.mode==='staff'){
   lines.push(L('의원실 채용 '+jobs+'회. 최고 직급은 '+title(s,d.bestRank,L)+'였다.',jobs+' office appointments. Highest rank · '+title(s,d.bestRank,L)+'.'));
 }else{
   lines.push(L('선거 '+events.length+'회에 도전해 '+wins+'번 이기고 '+losses+'번 졌다.',wins+' wins and '+losses+' defeats in '+events.length+' races.'));
   const closest=[...events].filter(x=>x.areas).sort((x,y)=>Math.abs(x.score-50)-Math.abs(y.score-50))[0];
   if(closest)lines.push(L('가장 치열했던 승부','Closest race')+' · '+closest.year+' · '+closest.rival+' · '+closest.score+'%');
   const defeat=events.findIndex(x=>!x.won),back=defeat>=0&&events.slice(defeat+1).find(x=>x.won);
   if(back)lines.push(L('낙선 후 '+back.year+'년에 다시 당선됐다.','Returned to office in '+back.year+' after defeat.'));
 }
 const span=(a.retired||turn(s))-a.started+1;
 lines.push(L('기록된 활동 기간','Recorded career')+' · '+span+L('분기',' quarters'));
 if(d?.awards?.length)for(const item of d.awards.filter(x=>['hire','promotion'].includes(x.type)))lines.push(item.year+' Q'+item.quarter+' · '+title(s,item.rank,L));
 if(a.allies[ally])lines.push(L('가장 강한 지역 기반','Strongest local tie')+' · '+L(...regions[ally])+' / '+contacts[ally]);
 lines.push(L('약속 이행','Kept')+' '+a.kept+' · '+L('불이행','Missed')+' '+a.broken+' · '+L('가상 주 법안 가결','State bills passed')+' '+a.passed);
 for(const b of a.bills)lines.push(b.year+' · '+L(...agendas[b.topic].title)+' / '+L(...stages[b.stage]));
 for(const b of s.legislature?.bills||[])lines.push(b.year+' · '+b.agenda+' / '+(b.result||b.stage));
 for(const e of events)lines.push(e.year+' · '+title(s,e.rank??e.office,L)+' · '+(e.won?L('당선','Won'):L('낙선','Lost'))+' · '+e.score);
 const milestones=history(a);
 if(milestones.length)lines.push('',L('주요 경력 연표','Career milestones'));
 for(const n of milestones)lines.push(dateText(n.turn)+'   '+headline(s,n,L));
 return lines.join('\n');
}
export function storyPanel(s,ctx,view){
 const {L,esc,button}=ctx,a=currentStory(s),state=s.mode==='state51',staff=s.mode==='staff',now=turn(s);
 const frozen=a.retired||s.development?.retired,spent=a.last===now||frozen||s.politics?.active&&!s.politics.active.finished;
 const call=(str,key,off=false)=>button(esc(str),'arc:'+key,off?'disabled':'');
 const action=(str,key,off=false)=>call(str,'do:'+key,spent||off);
 const rows=html=>'<div class="arc-buttons">'+html+'</div>';
 const line=(h,b)=>'<div class="arc-line"><b>'+esc(h)+'</b><span>'+esc(b)+'</span></div>';
 const note=t=>'<p>'+esc(t)+'</p>';
 const tabs=[['local','인맥과 약속','Network'],...(state?[['race','선거','Race']]:[]),...(canLegislate(s)?[['house','입법','Bills']]:[]),['paper','개인 뉴스','News'],['life','전기','Life']];
 const active=frozen?'life':tabs.some(row=>row[0]===view)?view:'local';
 const ribbon='<div class="arc-tabs">'+tabs.map(([k,ko,en])=>button(L(ko,en),'arc:view:'+k,'aria-pressed="'+(k===active)+'"'+(frozen&&k!=='life'?' disabled':''))).join('')+'</div>';
 const p=a.promise;
 const alert=p?'<div class="arc-alert">'+esc(p.by)+' · '+L(...regions[p.area])+' '+L('현장 방문 약속','visit promised')+' · '+dateText(p.due)+' '+L('마감','deadline')+'</div>':'';
 const info=spent?L('이번 분기 추가 일정 종료','No more civic actions this quarter'):L('분기별 추가 일정 1회','1 civic action this quarter');
 const latest=a.paper[0];
 const news=n=>dateText(n.turn)+' · '+headline(s,n,L);
 const pactHint=name=>{
   const until=nextPact(a,name),trust=trustOf(a,name);
   if(trust<0)return L('신뢰 ','Trust ')+trust+' · '+dateText(until)+L('부터 해당 지역 방문으로 회복',' onwards, visit this area to rebuild');
   return until>now?L('다음 약속 ','Next pact ')+dateText(until):L('신뢰 ','Trust ')+trust;
 };
 function casework(){
   if(s.mode==='alternate')return '';
   const cw=a.casework;
   if(cw?.phase===3||(!cw&&(a.promise||now>8106)))return '';
   let content='';
   if(!cw)content=note(L('폐지 위기의 심야 버스. 공청회 발언권이 하나 남았습니다. 나머지 사람의 자료는 다음 분기에 직접 제출하기로 약속합니다.','A night bus may be cut. Give one witness the last hearing slot and promise to file the other’s statement next quarter.'))+
      rows(action('Nora · '+L('야간 근무자','Night workers'),'case:0',!available(a,contacts[1],now))+action('Eli · '+L('배차 담당자','Dispatcher'),'case:1',!available(a,contacts[0],now)));
   else if(cw.phase===1&&now===cw.due)content=note(L('제출 마감과 의원 브리핑이 겹칩니다. 한 곳만 갈 수 있습니다.','The filing deadline conflicts with the office briefing. Choose one.'))+
     rows(action(L('자료 제출 · 약속 이행','File · keep promise'),'visit:'+(1-cw.witness))+action(staff?L('브리핑 · 추천서','Briefing · reference'):L('브리핑 · 농촌 활동 +3','Briefing · rural reach +3'),'brief'));
   else if(cw.phase===2&&now>cw.due)content=note(L('시범 노선 하나가 승인됩니다. 약속을 어긴 상대는 협조하지 않습니다. 선택한 지역 인맥 +2.','Choose one pilot. A witness you let down will decline. Gain 2 local ties.'))+
     rows([0,1].map(i=>action((i?'Eli · ':'Nora · ')+(i?L('매일 단축 노선','Daily short route'):L('주말 막차','Weekend night bus')),'route:'+i,!cw.kept&&i!==cw.witness)).join(''));
   else content=note(L('다음 분기에 후속 결정이 열립니다.','The next decision opens next quarter.'));
   return '<section class="arc-result"><b>'+L('지역구 사건 · 막차를 기다리는 사람들','District case · The last bus')+'</b>'+content+'</section>';
 }
 function network(){
   return line(L('지역 기반과 평판','Local ties and standing'),L('평판 ','Standing ')+a.standing+' · '+L('이행 ','Kept ')+a.kept+' / '+L('불이행 ','Missed ')+a.broken)+
   note(L('방문하면 인맥이 쌓입니다. 약속한 지역을 다음 분기까지 방문해야 평판이 오릅니다. 같은 인물과 다음 약속까지 8분기가 필요합니다. 위반하면 평판 −3, 협상 중단 후 해당 지역을 다시 방문해야 합니다.','Visits build ties. Keep a pledge by next quarter to earn standing. Wait 8 quarters between pledges to the same person. A breach costs 3 standing. After the freeze, revisit the area to repair trust.'))+
   (state?note([L('지역 조직과 현장 활동','Organize locally'),L('시의회 · 지역 활동','City council · district work'),L('시정 · 주민 소통','Mayor · community outreach'),L('주 하원 · 입법 가능','State House · legislative access'),L('주 상원 · 입법 가능','State Senate · legislative access'),L('주정부 · 주민 소통','Governor · public outreach')][s.v18.rank]):'')+
   casework()+(staff&&a.portfolio?note(L('지원 자료 준비 완료 · 의원실 지원 +5%p','Portfolio ready · next application +5 pp')):'')+(staff?note(a.referral?L('추천서 보유 · 다음 의원실 지원 확률 +12%p (최대 82%)','Reference ready · next office application +12 pp (cap 82%)'):L('인맥 2점을 사용해 의원실 지원 추천서를 받을 수 있습니다.','Spend 2 ties for a reference on the next application.')):state?note(L('선거 탭에서 지역별 예상 득표율과 경쟁자를 확인하세요.','Check regional projections and your challenger under Race.')):note(L('다음 가상 선거의 출발점 보정','Next campaign starting adjustment')+' '+alternateBonus(s)))+
   '<div class="arc-grid">'+contacts.map((who,i)=>'<section>'+line(who,L(...regions[i]))+
   note(L('인맥 ','Ties ')+a.allies[i]+' / 5 · '+L('활동 ','Reach ')+a.visits[i]+' / 4 · '+pactHint(who))+
   rows(action(p?.area===i?L('약속 이행','Keep promise'):L('방문','Visit'),'visit:'+i)+
   action(L('방문 약속','Pledge'),'pledge:'+i,!available(a,who,now))+action(staff?L('추천서','Reference'):L('지지 요청','Endorsement'),'ask:'+i,trustOf(a,who)<0||a.allies[i]<2||a.endorsement!==null||a.referral))+'</section>').join('')+'</div>'+
   rows((a.broken>(a.hearings||0)&&a.standing<2?action(L('공개 설명회 · 평판 +2','Public hearing · standing +2'),'repair'):'')+
   (a.losses?action(a.recovery?L('재도전 준비 완료','Comeback ready'):state?L('재도전 조직 · 체력 −12','Comeback · −12 energy'):L('재도전 조직 · 다음 선거 +3','Comeback team · next race +3'),'return',!!a.recovery||state&&s.energy<12):''));
 }
 function race(){
   const f=forecast(s),rank=s.v18.rank,last=s.v18.localElections.at(-1);
   const sign=x=>(x>0?'+':'')+x;
   return line(f.year+' · '+title(s,f.target,L)+' · '+(rank===f.target?L('재선','Defense'):L('도전','Challenge')),L('모의 예상 ','Projection ')+f.score+'%')+
    note(L('짝수 해 4분기 말에 개표합니다. 지역별 득표율에 가중치를 적용해 50%를 넘어야 합니다. 예상치에는 최대 ±4%p의 개표 변동이 남습니다.','Count at the end of Q4 in even years. Win above 50% weighted support. Each area may shift up to 4 pp.'))+
    note(f.name+' · '+L(...regions[f.zone])+' '+L('조직 강화','field push')+' · '+L('경쟁 강도 ','Pressure ')+a.pressure+' / 4 · '+L('당내 부담 ','Party penalty ')+f.vetting)+
    note(L('가상 선거 환경 ','Simulated climate ')+sign(f.wave)+'%p · '+L('상대 역량에 따른 조정 ','Opponent effect ')+sign(-f.strength)+'%p · '+L('재도전 효과 ','Recovery ')+sign(f.comeback)+'%p')+
    (f.target>1?note(L('이번 선거의 요구 · ','Voter priority · ')+[
      L(...regions[f.issueArea])+L(' 관련 법안 1건 가결 (최근 8분기)',' bill passed in 8 quarters'),
      contacts[f.issueArea]+L(' 지지 확보',' endorsement'),L('세 지역 모두 활동 2회씩','Reach 2 in each region'),L('최근 8분기 두 사람과 약속 이행','Keep promises to two people in 8 quarters'),L(...regions[f.issueArea])+L(' 활동 3회',' reach of 3')
    ][f.issue]+' · '+(f.answered?L('충족 +2','Met +2'):L('미달 ','Not met ')+f.mandate.toFixed(1))+'%p'+(f.incumbentCost?L(' · 장기 재임 부담 −',' · Incumbency cost −')+f.incumbentCost+'%p':'')):'')+
    note(L('최근 8분기 실적 ','Record over 8 quarters ')+f.recordScore+' / '+f.hurdle+' · '+L('약속 이행 인물당 1점(최대 2점) · ','1 per person helped (max 2) · ')+(canLegislate(s)?L('법안 통과 2점','Passed bill +2'):L('두 번째와 세 번째 방문 지역 각 1점','+1 for each additional region visited'))+L(' · 미달 감점 ',' · Shortfall ')+f.scrutiny.toFixed(1)+'%p')+
    '<div class="arc-grid">'+f.areas.map((v,i)=>'<section>'+line(L(...regions[i]),v.forecast+'%')+'<progress aria-label="'+L(...regions[i])+'" max="100" value="'+v.forecast+'"></progress>'+note(L('비중 ','Weight ')+v.weight+'% · '+L('활동 ','Reach ')+v.visits+' · '+L('정당 기반 ','Party base ')+sign(v.lean)+'%p'+(v.counter?L(' · 반복 경로 견제 −2%p',' · Repeated route −2 pp'):''))+action(L('이 지역 방문','Visit area'),'visit:'+i)+'</section>').join('')+'</div>'+
    (f.target>=4?note(L('8분기 내 방문하지 않은 지역에 따른 감점 ','Unvisited regions in 8 quarters cost ')+f.outreach+'%p'):'')+
    note(L('방어 실패 시 낙선합니다. 상위직 도전에 실패하면 현직을 유지하지만 지지 기반 12점과 지역별 인맥 1점까지 잃습니다. 선거 중 방문하지 않은 지역은 인맥이 1점 더 줄어듭니다. 재도전은 체력 12와 일정 1회를 쓰며 방문 범위에 따라 최대 +3%p입니다.','Lose a defense and leave office. A failed promotion retains your seat but costs up to 12 support and 1 tie per region. Unvisited regions lose another tie. Recovery costs 12 energy and one civic action, adding up to 3 pp with broader fieldwork.'))+
    rows((rank>0&&rank<5?call(a.defend?L('상위직 도전','Run higher'):L('현직 방어','Defend seat'),'target'):'')+(a.losses?action(L('재도전 조직 · 체력 −12','Comeback · −12 energy'),'return',!!a.recovery||s.energy<12):''))+
    (last?'<section class="arc-result">'+line(last.year+' · '+title(s,last.rank,L),last.won?L('당선','Won'):L('낙선','Lost'))+
    (last.areas?note(s.name+' '+last.score+'%  /  '+last.rival+' '+(100-last.score).toFixed(1)+'%')+
    note(last.areas.map((x,i)=>L(...regions[i])+' '+x.share+'%').join(' · ')):note(L('이전 버전 평가 점수 ','Legacy score ')+last.score))+'</section>':'');
 }
 function house(){
   if(!canLegislate(s))return '';
   const b=activeBill(a);
   const heading=note(L('가상 주 의회 · 위원회 2표, 본회의 4표가 필요합니다. 모든 입법 활동은 분기 일정을 1회 사용합니다.','Simulated chamber · 2 committee votes and 4 floor votes required. Each step uses this quarter’s civic action.'));
   const list=agendas.map((x,i)=>'<section>'+line(L(...x.title),L(...x.panel))+note(L(...x.body)+' · '+L(...regions[x.area]))+action(L('법안 발의','Introduce'),'file:'+i,a.bills.some(v=>v.topic===i&&v.year===s.year))+'</section>').join('');
   const rolls=v=>v.rolls.map(r=>'<p>'+dateText(r.turn)+' · '+L(...stages[r.stage])+' · '+r.yes+'/'+r.votes.length+'<br>'+r.votes.map(([i,ok])=>delegates[i]+(ok?L(' 찬성',' Yes'):L(' 반대',' No'))).join(' · ')+'</p>').join('');
   let current='';
   if(b){
     const t=agendas[b.topic],people=division(a,b).filter(m=>b.stage||m.member),support=people.filter(m=>m.yes).length;
     current=line('#'+b.id+' '+L(...t.title),L(...stages[b.stage])+' · '+L('기한 ','Due ')+dateText(b.due))+
     note(L(...t.body)+' · '+L(...t.panel))+
     note((b.amended?L('수정안 채택','Amended'):L('수정안','Amendment'))+' · '+L(...t.change))+
     note(L('표결 합의는 한 명까지 가능합니다. 방문 전에는 지지가 유동적입니다. 약속 위반 시 남은 합의가 취소됩니다. 수정안은 지역 반발에 따라 효과가 다릅니다.','One agreement per bill. Support is conditional until you visit. Breaches revoke future support. Local opposition can weaken amendments.'))+
     '<div class="arc-grid">'+people.map(m=>'<section>'+line(m.name,m.yes?L('찬성','Yes'):L('반대','No'))+note(L(...regions[m.home])+' · '+L(...m.reason)+' · '+pactHint(m.name))+(!m.yes&&b.friend===null?action(L('방문 약속으로 합의','Offer visit for support'),'deal:'+m.id,!available(a,m.name,now)||now>=b.due):'')+'</section>').join('')+'</div>'+
     rows((b.stage===0&&!b.amended?action(L('수정안 채택','Adopt amendment'),'amend'):'')+
      action(L('표결 진행 · 찬성 ','Vote · yes ')+support+'/'+people.length,'vote'))+rolls(b);
   }
   return heading+(b?current:'<div class="arc-grid">'+list+'</div>')+
    a.bills.slice().reverse().filter(v=>v.stage>=2).map(v=>'<details><summary>#'+v.id+' · '+L(...agendas[v.topic].title)+' · '+L(...stages[v.stage])+'</summary>'+note(L(...agendas[v.topic].body))+(v.amended?note(L(...agendas[v.topic].change)):'')+rolls(v)+'</details>').join('');
 }
 function wire(){
   return line(L('가상 정치면','Simulated politics'),s.name)+(a.paper.length?a.paper.map(n=>'<div class="arc-item"><small>'+dateText(n.turn)+'</small><b>'+esc(headline(s,n,L))+'</b></div>').join(''):note(L('방문, 채용, 선거와 입법 결과가 여기에 실립니다.','Local visits, appointments, races and bills will appear here.')));
 }
 function life(){
   return '<div class="arc-bio">'+esc(biography(s,L))+'</div>'+
    rows(call(L('전기 내려받기','Download biography'),'download')+(staff||state?(a.retired?call(L('정계 복귀','Resume career'),'resume'):call(L('은퇴하고 전기 보기','Retire and review'),'retire')):'')+
    (a.retired?button(L('메인 메뉴','Main menu'),'lobby:back')+button(L('저장 내보내기','Export save'),'export'):''))+
    (s.lineage||[]).map(x=>'<details><summary>'+esc(x.name)+'</summary><div class="arc-bio">'+esc(L(x.ko,x.en))+'</div></details>').join('');
 }
 return '<section id="arc" class="panel arc" tabindex="-1"><div class="arc-line"><strong>'+L('정치 일지','Political desk')+'</strong><small>'+L('가상 기록','Simulation')+' · '+(frozen?L('은퇴','Retired'):info)+'</small></div>'+ribbon+alert+
 (latest&&active!=='paper'&&active!=='life'?'<p class="arc-flash" role="status">'+esc(news(latest))+'</p>':'')+
 ({local:network,house,race,paper:wire,life})[active]()+'</section>';
}
