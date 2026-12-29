'use strict';
// IDs follow the printable shapes and the optional legacy marker set.
const tiles = [
 ['At birth','baby'], ['6 weeks','calendar'], ['6 months','clock'],
 ['Yes','yes'], ['No','no'], ['A clinician','doctor'], ['A travel agent','plane'],
 ...['A','B','C','W','Y'].map(letter=>[letter,''])
];
// Editable rehearsal questions. Each answer lists the printed tile IDs in order.
// 0 At birth, 1 6 weeks, 2 6 months, 3 Yes, 4 No, 5 A clinician,
// 6 A travel agent, 7 A, 8 B, 9 C, 10 W, 11 Y.
const placeholders = [
 {prompt:'How long is 42 days in weeks?', answer:[1]},
 {prompt:'Is a week made up of seven days?', answer:[3]},
 {prompt:'Does every month have 31 days?', answer:[4]},
 {prompt:'Who would you visit for a medical checkup?', answer:[5]},
 {prompt:'What are the 1st, 3rd, 23rd and 25th letters of the alphabet?', answer:[7,9,10,11]}
];
// Keep the original event drafts available for review with ?event.
const eventDrafts = [
 {prompt:'Under the EU label, when can MenQuadfi vaccination begin?', answer:[1]},
 {prompt:'Did MenQuadfi studies include adults aged 65 and over?', answer:[3]},
 {prompt:'Do seven years of antibody data guarantee seven years of protection?', answer:[4]},
 {prompt:'Before Umrah, who can review your vaccination history with you?', answer:[5]},
 {prompt:'Which four serogroups does MenQuadfi target?', answer:[7,9,10,11]}
];
const rounds = typeof location!=='undefined' && new URLSearchParams(location.search).has('event') ? eventDrafts : placeholders;
const describe=ids=>ids.map(id=>tiles[id]?.[0]||'?').join(' ');
const same=(a,b)=>a.length===b.length && a.every((id,j)=>id===b[j]);

class Race {
 constructor(){this.reset()}
 reset(){
  this.index=0;this.scores=[0,0];this.prepare();
 }
 prepare(){
  this.phase='ready'; this.winner=null;this.times=[null,null];
  this.readings=[[],[]];this.candidates=[null,null];this.last=-Infinity;
 }
 start(now){this.prepare();this.phase='running';this.startTime=now}
 get question(){return rounds[this.index]}
 get answer(){return this.question.answer}
 next(){
  if(this.phase!=='result')return;
  if(this.winner!==-1)this.index++;
  if(this.index===rounds.length){this.phase='finished';return}
  this.prepare();
 }
 // All positions are normalized to the camera's answer area. Use the first
 // sighting in a stable run, never the order in which detectors finish.
 sample(pair,now,manual=false){
  if(this.phase!=='running'||now<this.startTime||now<=this.last)return;
  if(now-this.last>450)this.candidates=[null,null];
  this.last=now;
  this.readings=pair.map(board=>board.map(m=>m.id));
  for(let i=0;i<2;i++){
   if(!same(this.readings[i],this.answer)){this.candidates[i]=null;continue}
   let hit=this.candidates[i];
   if(!hit||pair[i].some((m,j)=>Math.hypot(m.x-hit.pos[j].x,m.y-hit.pos[j].y)>.024)){
    hit=this.candidates[i]={at:now,pos:pair[i],frames:0};
   }
   hit.frames++;
   if(manual||(hit.frames>=3 && now-hit.at>=140))this.times[i]=hit.at-this.startTime;
  }
  const [a,b]=this.times;
  if(a===null&&b===null)return;
  this.phase='result';
  this.winner=a===b?-1:b===null||(a!==null&&a<b)?0:1;
  if(this.winner>=0)this.scores[this.winner]++;
 }
}
if(typeof module!=='undefined')module.exports={Race,tiles,rounds,describe};
