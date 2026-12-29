'use strict';
const $=id=>document.getElementById(id);
const race=new Race(), settings=$('settings'), stage=document.querySelector('main');
let live=false, streams=[], generation=0, emptySince=null, seen=[false,false], lastFrame=0;
const boards=[0,1];
$('cameras').innerHTML=boards.map(i=>`<article><strong>Player ${i+1}</strong>
<select id="cam${i}" aria-label="Camera ${i+1}"></select>
<div class="lens"><video id="v${i}" muted playsinline autoplay></video><div class="guide" id="g${i}"></div></div>
<label>Area <input type="range" min="35" max="100" value="90" id="crop${i}"></label>
<label><input type="checkbox" id="flip${i}"> Rotate 180°</label>
<output id="read${i}">No camera</output></article>`).join('');
function label(ids){
 if(ids.some(id=>!tiles[id]))return 'Unclear tile · separate and straighten';
 if(ids.length>5)return 'Remove extra tiles';
 return describe(ids)||'Board clear';
}
const storageKey='magnet-moments:'+location.pathname.replace(/index\.html$/,'');
const params=new URLSearchParams(location.search);
let demo=false, problem='', restoring=false;
function preferences(){
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey));
  if(saved?.cameras?.length===2 && saved.cameras.every(c=>c?.id) &&
     saved.cameras[0].id!==saved.cameras[1] && ['shape','code'].includes(saved.reader))return saved;
 }catch{}
}
function remember(){
 const cameras=boards.map(i=>({id:$('cam'+i).value,crop:$('crop'+i).value,flip:$('flip'+i).checked}));
 try{localStorage.setItem(storageKey,JSON.stringify({reader:$('reader').value,cameras}))}catch{}
}
function cleared(){
 const now=performance.now();
 return emptySince!==null && now-emptySince>=450 && now-lastFrame<500;
}
function update(){
 const start=$('start');
 if(live && start && race.phase==='ready')start.disabled=!cleared();
}
function render(){
 const {phase,index,winner,scores}=race;
 if(phase==='running'){
  stage.replaceChildren(document.createElement('h1'));
  stage.firstChild.textContent=race.question.prompt;
  return;
 }
 if(!live&&!demo){
  stage.innerHTML='<h1>Magnet Moments</h1><p></p><div class="actions"><button id="setup" class="go">Set up cameras</button><button id="demo">Try demo</button></div>';
  stage.querySelector('p').textContent=problem||'Set up once before playing. Press S to adjust cameras or F for full screen.';
  $('setup').onclick=openSettings;
  $('demo').onclick=startDemo;
  return;
 }
 const finished=phase==='finished', result=phase==='result';
 let title='Round '+(index+1),action='Start round',detail='';
 if(finished){
  title=scores[0]===scores[1]?'Draw':'Player '+(scores[0]>scores[1]?1:2)+' wins the match!';
  detail='Final score';
  action='New match';
 }else if(result){
  title=winner===-1?'Too close to call!':'Player '+(winner+1)+' wins!';
  detail=winner===-1?'Both players tied. Replay for the point.':'Correct answer · '+describe(race.answer);
  action=winner===-1?'Replay round':index===rounds.length-1?'Final score':'Next round →';
 }else if(demo){
  detail='Demo · Tap the left or right half to simulate a win for Player 1 or 2.';
 }
 stage.innerHTML='<h1></h1>'+(detail?'<p></p>':'')+
  (result||finished?'<div class="score">Player 1 &nbsp; <b>'+scores[0]+'</b> &nbsp; – &nbsp; <b>'+scores[1]+'</b> &nbsp; Player 2</div>':'')+
  '<button class="go" id="start">'+action+'</button>';
 stage.querySelector('h1').textContent=title;
 if(detail)stage.querySelector('p').textContent=detail;
 $('start').onclick=()=>{
  if(finished)race.reset();
  else if(result)race.next();
  else if(demo||(live&&cleared()))race.start(performance.now());
  render();
 };
 update();
}
function startDemo(){
 stop();live=false;demo=true;problem='';settings.close();race.reset();render();
}
function demoWin(player){
 if(!demo||race.phase!=='running'||settings.open)return;
 const pair=[[],[]];
 pair[player]=race.answer.map(id=>({id}));
 race.sample(pair,performance.now(),true);
 render();
}
stage.addEventListener('click',e=>{
 if(!e.target.closest('button'))demoWin(e.clientX<innerWidth/2?0:1);
});
function openSettings(){
 if(settings.open)return;
 if(race.phase==='running')race.prepare();
 restoring=false;
 settings.showModal();
 boards.forEach(guide);
 if(!streams.length)$('message').textContent=problem||'Select Find cameras and allow access on this computer.';
}
async function fullscreen(){
 if(document.fullscreenElement)await document.exitFullscreen();
 else await document.documentElement.requestFullscreen();
}
$('full').onclick=fullscreen;
document.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||settings.open)return;
 if(e.key.toLowerCase()==='s')openSettings();
 if(e.key.toLowerCase()==='f')fullscreen();
 if(e.key==='1'||e.key==='2')demoWin(Number(e.key)-1);
 if(e.key===' '||e.key==='Enter'){e.preventDefault();$('start')?.click()}
});
let hold;
stage.addEventListener('pointerdown',e=>{
 if(!e.target.closest('button'))hold=setTimeout(openSettings,1800);
});
for(const event of ['pointerup','pointercancel','pointerleave'])stage.addEventListener(event,()=>clearTimeout(hold));
$('close').onclick=()=>settings.requestClose();
settings.oncancel=e=>{
 if(live){
  e.preventDefault();
  if(!$('live').disabled)$('live').click();
  else $('message').textContent='Test both cameras or select Use demo.';
 }else{stop();render()}
};
$('try').onclick=startDemo;
$('live').onclick=()=>{
 if(streams.length!==2||!seen.every(Boolean)||performance.now()-lastFrame>500)return;
 if(demo)race.reset();
 remember();problem='';demo=false;live=true;settings.close();
 for(const i of boards){$('g'+i).replaceChildren();$('read'+i).textContent=''}
 render();
};
function stop(){
 generation++;streams.forEach(s=>s.getTracks().forEach(t=>t.stop()));
 streams=[];emptySince=null;lastFrame=0;seen=[false,false];
 $('live').disabled=true;
 for(const i of boards){$('v'+i).srcObject=null;$('read'+i).textContent='No camera'}
}
function fail(error){
 stop();
 problem=error.message+' Check both feeds and preview again.';
 restoring=false;live=false;
 if(race.phase==='running')race.prepare();
 if(settings.open)$('message').textContent=problem;
 else render();
}
$('find').onclick=async()=>{
 stop();const token=generation;const saved=preferences();$('message').textContent='Requesting camera permission…';
 try{
  if(!navigator.mediaDevices)throw Error('Open the HTTPS page in Chrome or Edge.');
  const permission=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
  permission.getTracks().forEach(t=>t.stop());
  const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');
  if(token!==generation)return;
  for(const i of boards){
   const select=$('cam'+i);select.replaceChildren();
   devices.forEach((d,j)=>select.add(new Option(d.label||'Camera '+(j+1),d.deviceId)));
   select.selectedIndex=i;
   if(saved&&devices.some(d=>d.deviceId===saved.cameras[i].id))select.value=saved.cameras[i].id;
  }
  $('message').textContent=devices.length<2?'Two separate cameras are required.':'Choose different cameras and select Preview both.';
 }catch(err){if(token===generation)fail(err)}
};
function bounds(i){
 const v=$('v'+i),w=v.videoWidth,h=v.videoHeight,zoom=+$('crop'+i).value/100;
 const cw=Math.min(w,2*h)*zoom,ch=cw/2;
 return [(w-cw)/2,(h-ch)/2,cw,ch];
}
function guide(i){
 const v=$('v'+i),g=$('g'+i),[, ,w,h]=bounds(i);
 if(!v.videoWidth||!v.videoHeight)return;
 const scale=Math.min(v.clientWidth/v.videoWidth,v.clientHeight/v.videoHeight);
 g.style.width=w*scale+'px';g.style.height=h*scale+'px';
 v.style.transform=$('flip'+i).checked?'rotate(180deg)':'';
}
for(const i of boards){
 $('cam'+i).onchange=stop;
 $('crop'+i).oninput=$('flip'+i).onchange=()=>{guide(i);seen[i]=false;emptySince=null;$('live').disabled=true};
}
window.addEventListener('resize',()=>boards.forEach(guide));
$('connect').onclick=async()=>{
 stop();const token=generation;
 const ids=boards.map(i=>$('cam'+i).value);
 if(!ids.every(Boolean)||ids[0]===ids[1]){$('message').textContent='Choose two different cameras first.';return}
 $('message').textContent='Starting both cameras…';
 try{
  for(const i of boards){
   const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:{exact:ids[i]},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}});
   if(token!==generation){stream.getTracks().forEach(t=>t.stop());return}
   streams.push(stream);
   const v=$('v'+i);v.srcObject=stream;await v.play();guide(i);
  }
  if(token===generation)scan(token);
 }catch(err){if(token===generation)fail(err)}
};
const canvas=document.createElement('canvas');canvas.width=canvas.height=800;
const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
// The same 4x4 payloads drive the print sheet and the exact-match reader.
AR.DICTIONARIES.MOMENTS={
 nBits:16,tau:1,codeList:markers.map(bits=>parseInt([7,13,19,25].map(k=>bits.slice(k,k+4)).join(''),2))
};
const detector=new AR.Detector({dictionaryName:'MOMENTS'});
const shapeHelp=$('instructions').textContent;
$('reader').onchange=()=>{
 const shape=$('reader').value==='shape';
 $('print').href=shape?'print.html':'print.html?codes';
 $('instructions').textContent=shape?shapeHelp:'Place each coded magnet fully inside the guide with its code visible. Test a magnet on each board.';
 seen=[false,false];emptySince=null;$('live').disabled=true;
 for(const i of boards)$('g'+i).replaceChildren();
};
function annotate(i,items){
 const guide=$('g'+i);
 guide.replaceChildren();
 for(const m of items){
  if(!m.box)continue;
  const [x,y,w,h]=m.box,d=document.createElement('div');
  d.className='detection';d.style.cssText='left:'+100*x+'%;top:'+100*y+'%;width:'+100*w+'%;height:'+100*h+'%;border-color:'+(m.id<0?'#f18338':'#08a67f');
  const badge=document.createElement('span');
  badge.textContent=m.id<0?'?':tiles[m.id][0]+' '+Math.round(m.confidence*100)+'%';
  d.appendChild(badge);guide.appendChild(d);
 }
}
function detectBoard(i){
 const image=ctx.getImageData(0,i*400,800,400);
 if($('reader').value==='shape')return detectShapes(image);
 return detector.detect(image).filter(m=>m.hammingDistance===0).map(m=>({
  id:m.id,x:m.corners.reduce((v,p)=>v+p.x,0)/3200,y:m.corners.reduce((v,p)=>v+p.y,0)/1600
 })).sort((a,b)=>a.x-b.x);
}
async function scan(token){
 const previous=[-1,-1];
 let fresh=performance.now();
 try{
  while(token===generation){
   await new Promise(r=>requestAnimationFrame(r));
   if(token!==generation)return;
   const now=performance.now();
   const frames=boards.map(i=>$('v'+i).getVideoPlaybackQuality().totalVideoFrames);
   if(streams.some(s=>!s.active)||now-fresh>1250)throw Error('Camera feed interrupted. Round stopped.');
   if(frames.some((n,i)=>n===previous[i]||$('v'+i).readyState<2)||now-fresh<45)continue;
   fresh=now;
   for(const i of boards){
    previous[i]=frames[i];
    ctx.save();ctx.translate(400,i*400+200);
    if($('flip'+i).checked)ctx.rotate(Math.PI);
    ctx.drawImage($('v'+i),...bounds(i),-400,-200,800,400);ctx.restore();
   }
   const pair=boards.map(detectBoard);
   if(token!==generation)return;
   if(performance.now()-now>450)throw Error('Board reader is too slow for a fair race.');
   lastFrame=now;
   emptySince=pair.every(p=>!p.length)?emptySince??now:null;
   if(settings.open){
    pair.forEach((p,i)=>{
     const ids=p.map(m=>m.id);
     annotate(i,p);
     if(ids.length&&ids.every(id=>tiles[id]))seen[i]=true;
     $('read'+i).textContent=label(ids)+(seen[i]?' · Tested':' · Show a tile');
    });
    $('live').disabled=!seen.every(Boolean);
    $('message').textContent=$('live').disabled?'Test one printed tile on each board. Check the player labels.':'Both cameras read tiles. Clear the boards before starting.';
   }else if(restoring){
    restoring=false;live=true;seen=[true,true];render();
   }else if(live){
    if(race.phase==='running'){
     race.sample(pair,now);
     if(race.phase==='result')render();
    }
    update();
   }
  }
 }catch(e){if(token===generation)fail(e)}
}
function boot(){
 const saved=preferences();
 if(saved){
  $('reader').value=saved.reader;$('reader').onchange();
  saved.cameras.forEach(({id,crop,flip},i)=>{
   $('cam'+i).replaceChildren(new Option('Saved camera '+(i+1),id));
   $('crop'+i).value=crop;$('flip'+i).checked=flip;
  });
 }
 if(params.has('demo')){startDemo();return}
 if(saved&&!params.has('setup')){
  restoring=true;stage.innerHTML='<h1>Magnet Moments</h1>';
  $('connect').onclick();
 }else{
  render();
  if(params.has('setup'))openSettings();
 }
}
window.addEventListener('pagehide',stop);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
boot();
