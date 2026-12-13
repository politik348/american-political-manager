import {alternateBonus,noteRace} from './career-story.js';
// Original fictional campaign constraints. The historical candidate pairs,
// winners and source URLs continue to come exclusively from challenges.json.
const themes=[
 [1900,'순회 열차','Whistle-stop train',2,'rally','organize',3,1],
 [1904,'개혁안과 당 조직','Reform or the machine',4,'policy','organize',2,3],
 [1912,'세 갈래의 경쟁','Three-way contest',5,'organize','media',4,1],
 [1916,'박빙의 서부 일정','A close western tour',6,'rally','fundraise',3,2],
 [1920,'현관 연설과 지역 방문','Front porch or local tour',3,'media','rally',1,4],
 [1928,'도시 조직의 압력','City organization',4,'organize','rally',4,2],
 [1932,'경제 위기 대응안','Crisis relief',3,'policy','organize',4,1],
 [1936,'개혁 연합 유지','Keeping a coalition',6,'organize','policy',2,4],
 [1940,'연속성과 교체 요구','Continuity or change',4,'policy','media',3,1],
 [1948,'막판 순회 유세','The final whistle-stop tour',7,'rally','media',4,3],
 [1952,'전국 방송과 지역 본부','Broadcasts or field offices',2,'media','organize',2,2],
 [1960,'TV 토론 리허설','Televised debate rehearsal',3,'media','policy',3,4],
 [1964,'정책 노선 논쟁','A platform dispute',4,'policy','rally',1,3],
 [1968,'분열된 전당대회','A divided convention',5,'organize','policy',3,3],
 [1976,'잃어버린 신뢰','Restoring credibility',2,'policy','rally',2,1],
 [1980,'경제 지표와 방송 대응','An economic address',6,'media','policy',4,2],
 [1984,'현직의 기록 검증','An incumbent’s record',3,'policy','media',1,2],
 [1992,'제3 후보의 등장','Third-candidate pressure',5,'rally','fundraise',2,4],
 [2000,'전국 지표와 접전 지역','National lead or close areas',7,'organize','media',4,2],
 [2016,'막판 언론 공방','A late media storm',7,'media','rally',3,3]
];
const moves={rally:['유세','Rally'],media:['언론','Media'],organize:['조직','Organize'],policy:['정책','Policy'],fundraise:['모금','Fundraising']};
export function yearPlan(r){
 if(!r.challenge||r.tutorial||r.challenge!=='c'+r.year)return null;
 const row=themes.find(x=>x[0]===r.year);
 if(!row)return null;
 const [,ko,en,week,first,second,risk,weight]=row;
 return {ko,en,week,first,second,risk,weight};
}
export function chooseRoute(r,n){
 const p=yearPlan(r);
 if(!p||r.finished||r.returns||r.week>p.week||r.route?.resolved||![0,1].includes(n))return false;
 r.route={choice:n};return true;
}
export function resolveRoute(r){
 const p=yearPlan(r);
 if(!p||r.week!==p.week||r.route?.resolved)return;
 const choice=r.route?.choice??0,key=choice?p.second:p.first;
 const d=r.dynamics,hit=d.moves.at(-1)?.key===key;
 const delta=hit?(choice?1+p.weight*.45:1+p.risk*.65):-(choice?.35:p.risk*.45);
 // Outreach concentrates its upside in the two weakest simulated reporting areas.
 const targets=[...d.arenas].sort((a,b)=>a.share-b.share).slice(0,2);
 for(const area of d.arenas){
   const local=choice===1||r.year===2000&&key==='organize';
   const gain=local&&hit?(targets.includes(area)?delta*1.85:0):delta;
   area.share=Math.max(15,Math.min(85,area.share+gain));
 }
 if(r.year===1960&&hit)r.prep+=3;
 if(r.year===1976)d.credibility+=hit?6:-4;
 if(r.year===1968&&hit)d.fatigue=Math.max(0,d.fatigue-3);
 if(r.year===1932&&hit)r.budget+=4;
 r.route={choice,resolved:true,key,hit,delta};
}
export function yearPanel(r,L,button){
 const p=yearPlan(r);if(!p)return '';
 const route=r.route||{choice:0};
 const result=route.resolved?L(route.hit?'계획 이행':'계획 차질',route.hit?'Plan delivered':'Plan missed'):L('계획 선택','Choose your plan');
 const heading='<div class="arc-line"><strong>'+L(p.ko,p.en)+'</strong><small>W'+p.week+' · '+result+'</small></div>';
 const explain=({1960:L('성공하면 토론 준비 +3','Success adds 3 debate preparation'),2000:L('조직 활동 성공 시 하위 두 가상 구역에 집중','Successful field work concentrates on the two weakest simulated areas'),1976:L('신뢰도에도 영향','Also affects credibility'),1968:L('성공 시 피로 감소','Success reduces fatigue'),1932:L('성공 시 예산 +4','Success adds 4 budget')})[r.year]||'';
 const controls=[p.first,p.second].map((k,i)=>{
   const local=i||r.year===2000&&k==='organize';
   const label=L(...moves[k])+' · '+(local?L('접전 2곳','Two weakest'):L('전국','National'));
   const bonus=(i?1+p.weight*.45:1+p.risk*.65)*(local?1.85:1),cost=i?.35:p.risk*.45;
   return button((route.choice===i?'✓ ':'')+label+' <small>+'+bonus.toFixed(2)+' / −'+cost.toFixed(2)+'</small>','v17:route:'+i,'aria-pressed="'+(route.choice===i)+'"');
 }).join('');
 const detail=route.resolved?L('판정 기준 활동','Target action')+' · '+L(...moves[route.key]):r.week>p.week||r.finished?'':L('해당 주에 고른 활동을 실행하세요. 성공 보너스는 표시 구역, 실패 비용은 전 구역에 적용됩니다.','Play the selected move that week. Bonuses apply to the marked areas, penalties to all.')+'<div class="arc-buttons">'+controls+'</div>';
 return '<section class="panel arc-year">'+heading+'<p>'+detail+'</p><small>'+L('가상 시나리오','Fictional scenario')+' · '+explain+'</small></section>';
}

// The original campaign engine also ships as an immutable 17.8 release.
// Apply effects only at validated V18 week boundaries.
export function campaignAction(s,key,dispatch){
 const before=s.politics?.active;
 if(key.startsWith('route:'))return !!before&&chooseRoute(before,Number(key.slice(6)));
 if(key==='week'&&before?.used&&!before.finished&&!before.returns){
   const msg=s.politics.inbox.find(m=>m.race===before.id&&m.week===before.week);
   if(msg?.choice!==null&&(![3,6].includes(before.week)||(before.debate?.week===before.week&&before.debate.step===3)))resolveRoute(before);
 }
 const ok=dispatch(key);
 if(!ok)return false;
 const r=s.politics?.active;
 if(key.startsWith('rival:')&&s.mode==='alternate'&&r&&r!==before&&!r.challenge&&!r.tutorial){
   const bonus=alternateBonus(s);
   r.teamBonus+=bonus;r.poll+=bonus;r.history[0].poll=Math.round(r.poll*10)/10;
   for(const area of r.dynamics.arenas)area.share+=bonus;
 }
 if(key==='reveal'&&r?.finished)noteRace(s,r);
 return true;
}