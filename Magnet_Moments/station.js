'use strict';
const $=id=>document.getElementById(id);
const race=new Race(), settings=$('settings'), stage=document.querySelector('main');
let live=false, streams=[], generation=0, emptySince=null, seen=[false,false], lastFrame=0;
const boards=[0,1];
let waiting=false, startupTimer, busy=false, blocked=[false,false], accepted=null, resumedAt=0;
const tests=[null,null];
function busyState(value){
 busy=value;
 for(const id of ['connect','find','cam0','cam1'])$(id).disabled=value;
 $('cancelPreview').hidden=!value;
}
$('cameras').innerHTML=boards.map(i=>`<article><strong>Player ${i+1}</strong>
<select id="cam${i}" aria-label="Camera ${i+1}"></select>
<div class="lens"><video id="v${i}" muted playsinline autoplay></video><div class="guide" id="g${i}"></div></div>
<label>Area <input type="range" min="35" max="100" value="90" id="crop${i}"></label>
<label>Horizontal <input type="range" min="0" max="100" value="50" id="x${i}"></label>
<label>Vertical <input type="range" min="0" max="100" value="50" id="y${i}"></label>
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
 const cameras=boards.map(i=>({id:$('cam'+i).value,crop:$('crop'+i).value,flip:$('flip'+i).checked,
  x:$('x'+i).value,y:$('y'+i).value}));
 accepted={reader:$('reader').value,cameras};
 try{localStorage.setItem(storageKey,JSON.stringify(accepted))}catch{}
}
function restoreFields(saved){
 $('reader').value=saved.reader;$('reader').onchange();
 saved.cameras.forEach(({id,crop,flip,x,y},i)=>{
  const select=$('cam'+i);
  if(!Array.from(select.options).some(o=>o.value===id))select.add(new Option('Saved camera '+(i+1),id));
  select.value=id;
  $('crop'+i).value=crop;$('flip'+i).checked=flip;
  $('x'+i).value=x??50;$('y'+i).value=y??50;
  guide(i);
 });
}
function cleared(){
 // Require real, consecutive empty samples from both feeds, not elapsed wall time during a stall.
 return emptySince!==null && lastFrame-emptySince>=450 && performance.now()-lastFrame<350;
}
function update(){
 if(!live||settings.open||race.phase!=='ready'||!$('start'))return;
 if(waiting&&cleared()){waiting=false;race.start(performance.now());render();return}
 const clear=cleared(),which=blocked.every(Boolean)?'both boards':blocked[0]?'Player 1’s board':'Player 2’s board';
 const message=clear?'Both boards are clear.':performance.now()-lastFrame>=350?'Waiting for fresh camera frames…':
  blocked.some(Boolean)?'Clear '+which+'. Check the camera guides if already empty.':'Checking both boards…';
 const label=waiting?'Cancel automatic start':clear?'Start round':'Start when clear';
 if($('status').textContent!==message)$('status').textContent=message;
 if($('start').textContent!==label)$('start').textContent=label;
}
function render(){
 const {phase,index,winner,scores}=race;
 if(phase==='running'){
  stage.replaceChildren(document.createElement('h1'));
  stage.firstChild.textContent=race.question.prompt;
  return;
 }
 const finished=phase==='finished',result=phase==='result';
 if(!live&&!demo&&!result&&!finished){
  stage.innerHTML='<h1>Magnet Moments</h1><p></p><div class="actions"><button id="setup" class="go">Set up cameras</button><button id="demo">Try demo</button></div>';
  stage.querySelector('p').textContent=restoring?'Reconnecting to saved cameras…':problem||'Set up once before playing. Press S to adjust cameras or F for full screen.';
  if(accepted&&!restoring){
   const retry=document.createElement('button');
   retry.id='retry';retry.textContent='Reconnect cameras';
   retry.onclick=()=>{restoreFields(accepted);reconnect()};
   $('setup').before(retry);
  }
  $('setup').onclick=openSettings;
  $('demo').onclick=startDemo;
  return;
 }
 let title='Round '+(index+1),action='Start round',detail='';
 if(finished){
  title=scores[0]===scores[1]?'Draw':'Player '+(scores[0]>scores[1]?1:2)+' wins the match!';
  detail='Final score';action='New match';
 }else if(result){
  title=winner===-1?'Too close to call!':'Player '+(winner+1)+' wins!';
  detail=winner===-1?'Both players tied. Replay for the point.':'Correct answer · '+describe(race.answer);
  action=winner===-1?'Replay round':index===rounds.length-1?'Final score':'Next round →';
 }else if(demo)detail='Demo · Tap the left or right half to simulate a win for Player 1 or 2.';
 stage.innerHTML='<h1></h1><p id="status"></p>'+
  (result||finished?'<div class="score">Player 1 &nbsp; <b>'+scores[0]+'</b> &nbsp; – &nbsp; <b>'+scores[1]+'</b> &nbsp; Player 2</div>':'')+
  '<div class="actions"><button class="go" id="start">'+action+'</button>'+
  (live&&phase==='ready'?'<button id="setup">Check cameras</button>':'')+'</div>';
 stage.querySelector('h1').textContent=title;
 $('status').textContent=detail;
 if($('setup'))$('setup').onclick=openSettings;
 $('start').onclick=()=>{
  if(settings.open)return;
  if(finished)race.reset();
  else if(result)race.next();
  else if(demo||cleared()){waiting=false;race.start(performance.now())}
  else{waiting=!waiting;update();return}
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
 if(restoring)stop();
 waiting=false;
 if(race.phase==='running')race.prepare();
 render();
 settings.showModal();
 boards.forEach(guide);
 if(!streams.length)$('message').textContent=problem||'Select Find cameras and allow access on this computer.';
 else $('message').textContent='Checking both feeds…';
}
async function fullscreen(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{if(settings.open)$('message').textContent='Use the browser’s full screen control.'}
}
$('full').onclick=fullscreen;
document.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||settings.open)return;
 if(e.key.toLowerCase()==='s')openSettings();
 if(e.key.toLowerCase()==='f')fullscreen();
 if(e.key==='1'||e.key==='2')demoWin(Number(e.key)-1);
 if((e.key===' '||e.key==='Enter')&&!e.target.closest('button')){e.preventDefault();$('start')?.click()}
});
let hold;
stage.addEventListener('pointerdown',e=>{
 if(!e.target.closest('button'))hold=setTimeout(openSettings,1800);
});
for(const event of ['pointerup','pointercancel','pointerleave'])stage.addEventListener(event,()=>clearTimeout(hold));
function closeSetup(){
 // Cancel is always possible. Never commit a partial setup or close onto a dead start button.
 settings.close();
 if(live && accepted){
  const sameStreams=streams.length===2&&accepted.cameras.every((c,i)=>c.id===$('cam'+i).value)&&lastFrame>0;
  restoreFields(accepted);
  if(sameStreams){seen=[true,true];render();return}
  reconnect();
 }else{stop();render()}
}
$('close').onclick=closeSetup;
settings.oncancel=e=>{e.preventDefault();closeSetup()};
$('cancelPreview').onclick=()=>{stop();$('message').textContent='Cancelled. Choose Find cameras or Preview both.'};
$('try').onclick=startDemo;
$('live').onclick=()=>{
 if(streams.length!==2||!seen.every(Boolean)||performance.now()-lastFrame>350){
  $('message').textContent='Waiting for two tested feeds. Select Preview both to retry.';return;
 }
 if(demo)race.reset();
 remember();problem='';demo=false;live=true;settings.close();
 for(const i of boards){$('g'+i).replaceChildren();$('read'+i).textContent=''}
 render();
};
function stop(){
 clearTimeout(startupTimer);busyState(false);restoring=false;waiting=false;
 tests.fill(null);blocked.fill(false);
 generation++;streams.forEach(s=>s.getTracks().forEach(t=>t.stop()));
 streams=[];emptySince=null;lastFrame=0;seen=[false,false];
 $('live').disabled=true;
 for(const i of boards){$('v'+i).srcObject=null;$('read'+i).textContent='No camera';$('g'+i).replaceChildren()}
}
function fail(error){
 stop();
 const reasons={
  NotAllowedError:'Camera permission was denied. Allow camera access in the browser and try Find cameras.',
  NotReadableError:'A camera is busy. Close other apps using it and preview again.',
  NotFoundError:'Camera missing. Reconnect both devices and choose Find cameras.',
  OverconstrainedError:'A saved camera is unavailable. Choose Find cameras and select both devices again.'
 };
 problem=reasons[error.name]||error.message+' Check both feeds and preview again.';
 restoring=false;live=false;
 if(race.phase==='running')race.prepare();
 if(settings.open)$('message').textContent=problem;
 render();
}
$('find').onclick=async()=>{
 stop();busyState(true);const token=generation;const saved=accepted||preferences();$('message').textContent='Requesting camera permission…';
 startupTimer=setTimeout(()=>{if(token===generation)fail(Error('No response. Check the browser permission prompt.'))},30000);
 try{
  if(!navigator.mediaDevices)throw Error('Open the HTTPS page in Chrome or Edge.');
  const permission=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
  permission.getTracks().forEach(t=>t.stop());
  if(token!==generation)return;
  const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');
  if(token!==generation)return;
  for(const i of boards){
   const select=$('cam'+i);select.replaceChildren();
   devices.forEach((d,j)=>select.add(new Option(d.label||'Camera '+(j+1),d.deviceId)));
   select.selectedIndex=i;
   if(saved&&devices.some(d=>d.deviceId===saved.cameras[i].id))select.value=saved.cameras[i].id;
  }
  clearTimeout(startupTimer);busyState(false);
  if(devices.length>1&&$('cam0').value===$('cam1').value)$('cam1').selectedIndex=$('cam0').selectedIndex?0:1;
  $('message').textContent=devices.length<2?'Two separate cameras are required.':'Choose different cameras and select Preview both.';
 }catch(err){if(token===generation)fail(err)}
};
function bounds(i){
 const v=$('v'+i),w=v.videoWidth,h=v.videoHeight,zoom=+$('crop'+i).value/100;
 const cw=Math.min(w,2*h)*zoom,ch=cw/2;
 const x=+$('x'+i).value/100,y=+$('y'+i).value/100;
 const flip=$('flip'+i).checked;
 return [(w-cw)*(flip?1-x:x),(h-ch)*(flip?1-y:y),cw,ch];
}
function guide(i){
 const v=$('v'+i),g=$('g'+i),[, ,w,h]=bounds(i);
 if(!v.videoWidth||!v.videoHeight)return;
 const scale=Math.min(v.clientWidth/v.videoWidth,v.clientHeight/v.videoHeight);
 g.style.left=(v.clientWidth/2+(v.videoWidth-w)*scale*(+$('x'+i).value/100-.5))+'px';
 g.style.top=(v.clientHeight/2+(v.videoHeight-h)*scale*(+$('y'+i).value/100-.5))+'px';
 g.style.width=w*scale+'px';g.style.height=h*scale+'px';
 v.style.transform=$('flip'+i).checked?'rotate(180deg)':'';
}
for(const i of boards){
 $('cam'+i).onchange=()=>{stop();$('message').textContent='Select Preview both to test the new pairing.'};
 $('x'+i).oninput=$('y'+i).oninput=$('crop'+i).oninput=$('flip'+i).onchange=()=>{guide(i);tests[i]=null;seen[i]=false;emptySince=null;$('live').disabled=true};
}
window.addEventListener('resize',()=>boards.forEach(guide));
function reconnect(){
 live=false;
 connect(true);
 render();
}
$('connect').onclick=()=>connect(false);
async function connect(auto){
 stop();restoring=auto;const token=generation;
 const ids=boards.map(i=>$('cam'+i).value);
 if(!ids.every(Boolean)||ids[0]===ids[1]){$('message').textContent='Choose two different cameras first.';return}
 busyState(true);
 startupTimer=setTimeout(()=>{if(token===generation)fail(Error('Camera startup timed out.'))},15000);
 $('message').textContent='Starting both cameras…';
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Open the HTTPS page in Chrome or Edge.');
  for(const i of boards){
   const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:{exact:ids[i]},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}});
   if(token!==generation){stream.getTracks().forEach(t=>t.stop());return}
   const track=stream.getVideoTracks()[0];
   if(!track){stream.getTracks().forEach(t=>t.stop());throw Error('No video track for Player '+(i+1)+'.')}
   track.addEventListener('ended',()=>{if(token===generation)fail(Error('Player '+(i+1)+' camera disconnected.'))},{once:true});
   streams.push(stream);
   const v=$('v'+i);v.srcObject=stream;await v.play();if(token!==generation)return;guide(i);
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
 tests.fill(null);seen=[false,false];emptySince=null;$('live').disabled=true;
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
   if(document.hidden)continue;
   if(fresh<resumedAt)fresh=resumedAt;
   if(streams.some(s=>!s.active)||now-fresh>2000)throw Error('Camera feed interrupted.');
   if(now-fresh>350){
    emptySince=null;tests.fill(null);race.candidates=[null,null];
    if(settings.open){$('live').disabled=true;$('message').textContent='Waiting for both cameras…'}
    else update();
   }
   if(streams.some(s=>s.getVideoTracks()[0]?.muted))continue;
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
   if(busy){clearTimeout(startupTimer);busyState(false)}
   lastFrame=now;blocked=pair.map(items=>items.length>0);
   emptySince=pair.every(p=>!p.length)?emptySince??now:null;
   if(settings.open){
    pair.forEach((p,i)=>{
     const ids=p.map(m=>m.id);
     annotate(i,p);
     if(!ids.length||ids.some(id=>!tiles[id]))tests[i]=null;
     else{
      const test=tests[i];
      if(!test||!same(test.ids,ids))tests[i]={ids,at:now,frames:1};
      else if(++test.frames>=3&&now-test.at>=140)seen[i]=true;
     }
     $('read'+i).textContent=label(ids)+(seen[i]?' · Tested':' · Show a tile');
    });
    $('live').disabled=!seen.every(Boolean);
    const pending=boards.filter(i=>!seen[i]).map(i=>'Player '+(i+1)).join(' and ');
    const message=pending?'Hold a printed tile still inside the guide for '+pending+'.':'Both cameras tested. Choose Use cameras, then clear both boards.';
    if($('message').textContent!==message)$('message').textContent=message;
   }else if(restoring){
    restoring=false;live=true;problem='';seen=[true,true];render();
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
 if(saved){accepted=saved;restoreFields(saved)}
 if(params.has('demo')){startDemo();return}
 if(saved&&!params.has('setup')){
  reconnect();
 }else{
  render();
  if(params.has('setup'))openSettings();
 }
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){resumedAt=performance.now();return}
 waiting=false;emptySince=null;tests.fill(null);
 if(race.phase==='running'&&live){race.prepare();render()}
});
window.addEventListener('pagehide',stop);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
boot();
