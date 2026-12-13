import {turn,houseAction,expireBill,agendas} from './state-house.js';

export const contacts=['Nora Wells','Eli Brooks','June Carter-Lin'];
export const rivals=['Morgan Vale','Casey Quinn','Drew Harper'];
const cap=(n,min,max)=>Math.min(max,Math.max(min,n));
const hash=value=>{let x=2166136261;for(const c of value)x=Math.imul(x^c.charCodeAt(0),16777619);return x>>>0};
const salt=s=>hash([s.name,s.party,s.state].join('|'));
export const dateText=t=>Math.floor((t-1)/4)+' Q'+((t-1)%4+1);
const modes=['staff','state51','alternate'];
export function currentStory(s){
 if(s.arc?.version===1)return s.arc;
 const past=s.mode==='state51'?s.v18?.localElections||[]:s.elections||[];
 return {version:1,started:s.v18?.startedTurn??turn(s),last:0,serial:1,standing:0,visits:[0,0,0],allies:[0,0,0],promise:null,
    kept:0,broken:0,passed:0,bills:[],paper:[],rival:salt(s)%3,pressure:0,losses:0,
    recovery:0,endorsement:null,defend:false,legacy:[],previous:past.length,referral:0};
}
export function record(s,a,key,id=null,name='',number=null){
 a.paper.unshift({turn:turn(s),key,id,name,number});
 if(a.paper.length>160)a.paper.pop();
 a.standing=cap(a.standing,-5,7);
}
function pactOpen(a,now){return a.promise?.kind==='bus'&&now===a.promise.due}
function settlePromise(s,a,area){
 const p=a.promise;if(!p||area!==p.area)return;
 if(p.kind==='bus'){a.casework.phase=2;a.casework.kept=true}
 a.kept++;a.allies[area]=Math.min(5,a.allies[area]+1);a.standing+=2;
 a.promise=null;record(s,a,'kept',area,p.by);
}
export function storyAction(s,command){
 if(!modes.includes(s.mode)||s.development?.retired||s.politics?.active&&!s.politics.active.finished)return false;
 if(s.v18?.calendar?.pending)return false;
 const a=currentStory(s),now=turn(s);
 if(a.last===now||a.retired)return false;
 const [cmd,str]=command.split(':'),id=/^[0-9]$/.test(str)?Number(str):-1;
 const region=id>=0&&id<3&&str!==undefined;
 const log=(...args)=>record(s,a,...args);
 if(cmd==='case'&&[0,1].includes(id)&&s.mode!=='alternate'&&!a.promise&&!a.casework&&now<=8106){
   a.casework={witness:id,phase:1,due:now+1};
   a.promise={kind:'bus',area:1-id,by:contacts[1-id],due:now+1};
   a.visits[id]=Math.min(4,a.visits[id]+1);
   log('hearing',id,contacts[id]);
 }else if(cmd==='brief'&&a.casework?.phase===1&&pactOpen(a,now)){
   a.casework.phase=2;a.casework.kept=false;
   if(s.mode==='staff')a.referral=1;
   else a.visits[2]=Math.min(4,a.visits[2]+3);
   log('brief');
 }else if(cmd==='route'&&a.casework?.phase===2&&now>a.casework.due&&[0,1].includes(id)){
   if(!a.casework.kept&&id!==a.casework.witness)return false;
   a.casework.phase=3;a.casework.route=id;
   a.allies[id]=Math.min(5,a.allies[id]+2);log('bus',id,contacts[id]);
 }else if(cmd==='visit'&&region){
   a.visits[id]=Math.min(4,a.visits[id]+1);
   a.allies[id]=Math.min(5,a.allies[id]+1);
   log('visit',id,contacts[id]);settlePromise(s,a,id);
 }else if(cmd==='pledge'&&region&&!a.promise&&now<2026*4+4){
   a.promise={kind:'field',by:contacts[id],area:id,due:now+1};
   a.visits[id]=Math.min(4,a.visits[id]+2);log('pledge',id,contacts[id]);
 }else if(cmd==='ask'&&region&&a.allies[id]>=2&&a.endorsement===null){
   a.allies[id]-=2;a.endorsement=id;
   if(s.mode==='staff'){a.referral=1;log('referral',id,contacts[id])}
   else log('endorse',id,contacts[id]);
 }else if(cmd==='return'&&a.losses>0&&!a.recovery){
   a.recovery=3;log('return',null,rivals[a.rival]);
 }else if(cmd==='repair'&&a.broken>0&&a.standing<2){
   a.standing+=2;log('repair');
 }else if(!houseAction(s,a,cmd,id,log))return false;
 a.last=now;s.arc=a;return true;
}
export function quarterChanged(s,was){
 if(!modes.includes(s.mode)||was===turn(s))return;
 const a=currentStory(s);if(!s.arc)a.started=Math.min(a.started,was);s.arc=a;const log=(...args)=>record(s,a,...args);
 if(a.promise&&turn(s)>a.promise.due){
   const p=a.promise;if(p.kind==='bus'){a.casework.phase=2;a.casework.kept=false}
   a.promise=null;a.broken++;a.standing-=3;
   a.allies[p.area]=Math.max(0,a.allies[p.area]-2);log('broken',p.area,p.by);
 }
 expireBill(s,a,log);
 if(s.mode==='staff'){
   const d=s.v18;
   if(d.officeNotice?.type==='campaignEnded'&&a.ended!==d.officeNotice.name+':'+d.officeNotice.year&&d.officeNotice.year===s.year-1){
     a.ended=d.officeNotice.name+':'+d.officeNotice.year;
     if(d.log.filter(x=>x.year===s.year-1&&x.key!=='rest').length>=3||a.kept){
       a.referral=1;log('referral',1,contacts[1]);
     }else log('contract');
   }
   if(d.promotionStatus?.type==='promoted'&&d.promotionStatus.turn===was)log('promoted',d.rank);
 }
 if(s.quarter===1&&s.mode!=='staff'){
   a.pressure=cap(a.pressure+1,0,4);
   // The opponent tracks the strongest field operation from the previous year.
   a.watch=a.visits.some(Boolean)?a.visits.indexOf(Math.max(...a.visits)):(s.year+a.rival+a.pressure)%3;
   log('rival',rivalZone(s,a),rivals[a.rival]);
 }
}
// Learning and networking are distinct, once per quarter and never auto-awarded.
export function routineChoice(s,choice){
 if(s.mode!=='staff'||choice==='defer')return '';
 const a=currentStory(s),now=turn(s);
 if(a.routineAt===now)return '';
 a.routineAt=now;s.arc=a;
 if(choice==='research'){
   a.portfolio=true;return 'portfolio';
 }
 const area=(now+a.rival)%3;
 a.allies[area]=Math.min(5,a.allies[area]+1);
 return 'tie'+area;
}
export function afterHire(s,role){
 const a=currentStory(s);s.arc=a;
 if(role==='office'){a.portfolio=false;a.referral=0;a.endorsement=null}
 record(s,a,s.v18.officeNotice.type==='rejected'?'rejected':role);
}
const rivalZone=(s,a)=>a.watch??(s.year+a.rival+a.pressure)%3;
export function targetOffice(s){
 const a=currentStory(s),rank=s.v18.rank;
 return rank>0&&(a.defend||rank===5)?rank:rank+1;
}
export function changeTarget(s){
 const d=s.v18,a=currentStory(s);
 if(s.mode!=='state51'||d.rank<1||d.rank===5||d.localElections.some(e=>e.year===s.year)||a.retired)return false;
 a.defend=!a.defend;s.arc=a;return true;
}
export function forecast(s){
 const a=currentStory(s),d=s.v18,target=targetOffice(s),zone=rivalZone(s,a);
 const cycle=d.log.filter(x=>x.year>=s.year-(s.year%2?0:1)&&x.key!=='rest');
 const variety=new Set(cycle.map(x=>x.key)).size;
 const work=Math.min(5,cycle.length*.38+variety*.55);
 const edge=target===d.rank?2:0;
 const weighting=[[0,0,0],[60,25,15],[35,50,15],[45,20,35],[25,30,45],[34,33,33]][target];
 const penalty=({easy:-3,hard:3})[s.difficulty]||0;
 const vetting=s.party==='Independent'?0:Math.min(2,Math.max(0,1-a.standing));
 const recent=a.paper.filter(n=>n.turn>=turn(s)-7);
 const delivered=recent.filter(n=>n.key==='kept').length;
 const laws=recent.filter(n=>n.key==='pass').length;
 const hurdle=[0,0,1,2,3,4][target];
 const recordScore=Math.min(hurdle,Math.min(2,delivered)+2*Math.min(1,laws));
 const scrutiny=2*(hurdle-recordScore);
 // A two-year public priority is visible before voters decide. It changes
 // across cycles, and rewards responding to the actual rival and local need.
 const year=s.year+s.year%2;
 const issue=hash(['mandate',salt(s),year].join('/'))%4;
 const issueArea=hash(['district',salt(s),year].join('/'))%3;
 const localBill=recent.some(n=>n.key==='pass'&&agendas[n.id]?.area===issueArea);
 const answered=[localBill,a.endorsement===issueArea,a.visits.every(v=>v>=2),delivered>=2][issue];
 const mandate=target<2?0:answered?2:-Math.min(8,target*1.6);
 const incumbentCost=target===5&&edge?Math.min(4,d.localElections.slice(-3).filter(r=>r.rank===5&&r.won).length*2):0;
 const comebackFloor=target===1&&a.losses>0?Math.min(4,a.losses*1.5):0;
 const base=40.8+work+comebackFloor+Math.min(4,(s.support-25)*.06)+Math.min(1.5,(d.trust-20)*.07)
   +a.standing*.65+a.recovery+edge+mandate-incumbentCost-(target-1)*1.45-penalty-a.pressure*.55-vetting-scrutiny;
 const areas=a.visits.map((count,i)=>({
   weight:weighting[i],visits:count,forecast:cap(Math.round(base+Math.min(2,count)*3+Math.max(0,count-2)*1.25+a.allies[i]*.65+(a.endorsement===i?6:0)-(zone===i?3:0)),12,88)
 }));
 return {areas,target,zone,delivered,laws,hurdle,recordScore,scrutiny,issue,issueArea,answered,mandate,incumbentCost,name:rivals[a.rival],vetting,score:weighted(areas,'forecast')};
}
function weighted(rows,key){return Math.round(rows.reduce((n,r)=>n+r.weight*r[key],0)/10)/10}
export function settleLocal(s){
 const a=currentStory(s),d=s.v18,f=forecast(s),before=d.rank;
 // Fixed, private-to-save draw. Reloading a count cannot reroll an election.
 const areas=f.areas.map((r,i)=>({...r,share:cap(r.forecast+hash([salt(s),s.year,i].join('/'))%9-4,1,99)}));
 const score=weighted(areas,'share'),won=score>50,defense=before===f.target;
 const result={year:s.year,rank:f.target,score,won,fictional:true,areas,rival:f.name,defense,zone:f.zone,projected:f.score};
 d.localElections.push(result);
 if(won){
   d.rank=f.target;d.awards.push({type:'election',rank:d.rank,year:s.year,quarter:s.quarter});
   s.support=Math.max(25,s.support-15);a.losses=0;
 }else{
   a.losses++;if(defense)d.rank=0;
 }
 a.standing+=won?1:-1;
 record(s,a,won?(defense?'held':'won'):'lost',f.target,f.name,score);
 a.pressure=cap(a.pressure+(won?1:-1),0,4);
 a.defend=false;a.recovery=0;a.endorsement=null;a.visits=[0,0,0];
 d.feedback={election:result};s.arc=a;return true;
}
export function alternateBonus(s){
 const a=currentStory(s);
 return cap(a.recovery+(a.endorsement!==null?2:0)+Math.round(a.standing/2)-Math.floor(a.pressure/2),-4,7);
}
export function noteRace(s,r){
 const a=currentStory(s);
 if(r.finished&&!r.abandoned&&!r.challenge&&!r.tutorial&&s.mode==='alternate'){
   a.losses=r.won?0:a.losses+1;a.recovery=0;a.endorsement=null;a.visits=[0,0,0];
   record(s,a,r.won?'won':'lost',r.office,r.opponent.name,r.returns.at(-1).share);
   s.arc=a;
 }
}
export function retireStory(s){
 const a=currentStory(s);
 if(!modes.includes(s.mode)||a.retired||s.v18?.calendar?.pending||s.politics?.active&&!s.politics.active.finished)return false;
 a.retired=turn(s);s.arc=a;record(s,a,'retired');return true;
}
