// Fictional unicameral legislature for the simulated state only.
// Each roll call is a snapshot of the same delegates shown on the floor.
export const agendas=[
 {title:['심야 교통 보장법','Night transit guarantee'],body:['야간 근무지와 주거지를 잇는 막차를 지원한다.','Fund late buses between workplaces and housing.'],panel:['교통위','Transit'],area:0,change:['외곽 환승을 포함하고 운행일 축소','Include rural connections but reduce service days']},
 {title:['지역 보건소법','Community clinics'],body:['교외 보건소의 주말 진료 시간을 늘린다.','Extend weekend hours at suburban clinics.'],panel:['보건위','Health'],area:1,change:['진료소 수를 줄이고 이동 진료 추가','Cover fewer sites and add mobile clinics']},
 {title:['농촌 학교 지원법','Rural school grant'],body:['소규모 학교의 공동 교육과정을 지원한다.','Support shared courses for small schools.'],panel:['교육위','Education'],area:2,change:['시설비 대신 공동 교사 채용 지원','Fund shared teachers instead of capital costs']},
 {title:['저렴한 임대주택법','Affordable rentals'],body:['일자리 근처에 공공 임대주택을 공급한다.','Build rental housing near employers.'],panel:['주택위','Housing'],area:0,change:['시범지로 한정하고 지역 심사권 보장','Limit the pilot and allow local review']}
];
export const regions=[['도심','City'],['교외','Suburbs'],['농촌','Rural']];
export const delegates=['Alex Reed','Lou Park','Theo Lane','Sam Fields','Ivy Hayes','Kim Ellis','Robin Bell'];
export const stages=[['위원회 심사','Committee'],['본회의','Floor'],['가결','Passed'],['부결','Defeated'],['기한 만료','Lapsed']];
export function activeBill(a){return a.bills.find(b=>b.stage<2)}
export function division(a,b){
 const area=agendas[b.topic].area;
 return delegates.map((name,id)=>{
   const seat=(id+7-b.topic)%7;
   const bloc=seat%3;
   const home=(area+bloc)%3;
   const base=seat===0||seat===3||seat===4;
   const amended=b.amended&&(seat===1||seat===5);
   const supporter=b.friend===id;
   const network=seat===6&&a.allies[home]>=2;
   const yes=(base&&!(b.amended&&seat===3))||amended||supporter||network;
   return {id,name,home,member:seat<3,yes,reason:supporter?['합의','Deal']:network?['지역 연대','Alliance']:amended?['수정안','Amendment']:yes?['원안 지지','Original']:['비용 우려','Cost']};
 });
}
export const turn=s=>s.year*4+s.quarter;
export function houseAction(s,a,cmd,arg,report){
 if(s.mode!=='state51'||s.v18.rank<1)return false;
 const b=activeBill(a),now=turn(s);
 if(cmd==='file'){
  if(b||!Number.isInteger(arg)||!agendas[arg]||a.bills.some(x=>x.topic===arg&&x.year===s.year))return false;
  const bill={id:a.serial++,year:s.year,topic:arg,stage:0,due:now+3,amended:false,friend:null,rolls:[],opened:now};
  a.bills.push(bill);report('file',arg);return true;
 }
 if(!b||now>b.due)return false;
 if(cmd==='amend'&&!b.amended&&b.stage===0){
   b.amended=true;report('amend',b.topic);return true;
 }
 const members=division(a,b);
 if(cmd==='deal'&&b.friend===null&&!a.promise){
   const m=members.find(x=>x.id===arg&&!x.yes&&(b.stage||x.member));
   if(!m)return false;
   b.friend=m.id;
   a.promise={area:m.home,by:m.name,due:now+1,kind:'vote',bill:b.id};
   report('deal',b.topic,m.name);return true;
 }
 if(cmd!=='vote')return false;
 const panel=members.filter(x=>b.stage||x.member);
 const yes=panel.filter(x=>x.yes).length,pass=yes>panel.length/2;
 b.rolls.push({stage:b.stage,turn:now,yes,votes:panel.map(x=>[x.id,x.yes])});
 if(!pass){b.stage=3;a.standing--;report('defeat',b.topic);return true}
 if(b.stage===0){b.stage=1;b.due=now+2;report('floor',b.topic);return true}
 b.stage=2;a.passed++;a.standing+=b.amended?1:2;
 const area=agendas[b.topic].area;
 a.allies[area]=Math.min(5,a.allies[area]+1);report('pass',b.topic);return true;
}
export function expireBill(s,a,report){
 const b=activeBill(a);
 if(b&&turn(s)>b.due){b.stage=4;report('lapse',b.topic)}
}
