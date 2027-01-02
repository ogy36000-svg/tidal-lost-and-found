import {createRenderer} from './render.js'
import {playerBody} from './body.js'
import {mixer} from './audio.js'
import {world} from './scene.js'
import {visitor} from './visitor.js'
import {site,sites,floor,items,pathX,slide,detour,closeText} from './map.js'
import {cos,sin,clamp,damp,PI} from './geometry.js'
import {viewport,deviceAim} from './controls.js'
import {atmosphere} from './fear.js'
import {data} from './media.js'
const $=id=>document.getElementById(id),canvas=$('view'),sound=mixer()
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&!matchMedia('(any-pointer:fine)').matches
const layout=viewport(touch)
const saveKey='tidal.undertow.3'
const names=['纯浏览','微凉','疑影','追逐','梦魇']
const notes=['没有怪物、追逐和突脸。随时可以回头。','冷光与低频异响。没有怪物。','靠近失物时画面失真，远处有异影。不会突脸。','追逐、咬合突脸、断讯。用手电照退它。','更黑、更快。强烈突脸、尖叫、掉灯与断电。']
const fresh=()=>({x:0,s:-1.22,yaw:0,pitch:-.046,found:[],ended:0})
const p={...fresh(),level:0,panic:0,burst:0,flash:false,auto:false}
// The explicitly labelled Nightmare URL still waits for a click on the title screen.
if(new URLSearchParams(location.search).get('fear')==='4')p.level=4
let body,saved,r,world3,ghost,fear
try{
 const v=JSON.parse(localStorage.getItem(saveKey))
 if(v&&Array.isArray(v.found)&&[v.x,v.s,v.yaw,v.pitch].every(Number.isFinite)&&v.s>=-5&&v.s<202&&Math.abs(v.x)<12)saved=v
}catch{}
let state='title',fromTitle=false,time=0,elapsed=0,nextStep=0,walk=0,travel=0,pace=0,vx=0,vs=0,vy=0,jumpY=0,eyeHeight=1.59
let flashPower=0,setting=0,sway=!matchMedia('(prefers-reduced-motion)').matches,comfort=!sway,sensitivity=1,quality=1,near=-1,captionTime=-1,chapter=0,viewAngle=78
let alternate=[],reroute=0,keys=new Set(),joy=[0,0],finger=null,origin=[0,0],drag=null,lookTimer=0,locked=false,crouch=false,autoLost=0,frameCount=0,frameTime=0,previous=0,side=1,storeTime=0,gateDelay=0
let dragMode=false,firstMotion=false,started=false,lockStamp=0,prevLamp=false,prevPause=0
const show=(id,flag)=>$(id).hidden=!flag
const gyro=deviceAim(()=>state==='play'&&!p.attack,(x,y)=>{
 p.yaw+=x;p.pitch=clamp(p.pitch+y,-1.385,1.39)
},(txt,on)=>{$('gyro').classList.toggle('on',on);$('gyro').textContent=on?'体感开':'体感';tell(txt,2.7)})
function tell(str,seconds=3.3){
 $('caption').textContent=str;$('caption').style.opacity='1';captionTime=elapsed+seconds
}
function sync(){
 $('levelName').textContent=names[p.level]
 $('note').textContent=notes[p.level]
 ;[...$('pips').children].forEach((o,i)=>o.classList.toggle('lit',p.level>=i))
 $('begin').textContent=saved?'继续梦境':'走入梦境'
 show('new',!!saved)
 show('front',state==='title');show('options',state==='pause');show('hud',state==='play')
 $('progress').textContent=String(p.found.length).padStart(2,'0')+' / 06'
 $('sway').textContent='行走晃动　'+(sway?'开':'关')
 $('quality').textContent='画质　'+['自动','流畅','高清'][setting]
 $('mouse').textContent='鼠标　'+(dragMode?'拖动':'锁定')
 $('comfort').textContent='减弱失真　'+(comfort?'开':'关')
 $('torch').classList.toggle('on',p.flash);$('follow').classList.toggle('on',p.auto)
 show('safe',p.level>0);show('easy',p.level>0);show('power',p.level>=3)
 $('optTitle').textContent=fromTitle?'操作与设置':sites[site(p.s)]+'　/　'+names[p.level]
 $('resume').textContent=fromTitle?'返回':touch?'继续行走':'继续行走　↵'
 $('home').textContent=touch?'返回标题':'返回标题　R'
 show('home',!fromTitle)
}
function save(){
 if(!started||state==='title'||fromTitle||p.attack)return
 const {x,s,yaw,pitch,found,ended}=p
 saved={x,s,yaw,pitch,found:[...found],ended}
 try{localStorage.setItem(saveKey,JSON.stringify(saved))}catch{}
}
function capture(){
 if(state!=='play')return
 canvas.focus({preventScroll:true})
 if(!touch&&!dragMode&&!document.pointerLockElement&&canvas.requestPointerLock){
  const n=++lockStamp
  const standard=()=>{
   if(n!==lockStamp||state!=='play')return
   try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
  }
  try{canvas.requestPointerLock({unadjustedMovement:true})?.catch(standard)}catch{standard()}
 }
}
function resetStick(){
 finger=null;joy=[0,0]
 $('nub').style.transform='';$('stick').classList.remove('active')
 $('stick').style.cssText=''
}
function clearInput(){
 keys.clear();drag=null;resetStick();gyro.rebase()
 vx=vs=0;crouch=false
}
function release(){
 lockStamp++;clearInput();locked=false
 if(document.pointerLockElement)document.exitPointerLock()
}
function title(){
 save();release();state='title';fromTitle=false;sound.stop()
 gyro.close();$('gyro').classList.remove('on');$('gyro').textContent='体感'
 Object.assign(p,fresh(),{auto:false,burst:0});fear.reset()
 $('hud').className='';$('warning').textContent='';sync()
}
function start(resume){
 state='play';started=true;fromTitle=false;clearInput()
 Object.assign(p,resume&&saved?saved:fresh(),{auto:false,burst:0})
 p.found=[...p.found];chapter=site(p.s)
 nextStep=travel=walk=jumpY=vy=vs=vx=elapsed=pace=gateDelay=storeTime=0
 previous=0;eyeHeight=floor(p.s)+1.59;near=-1;fear.reset()
 for(let [i,k] of world3.keeps.entries())k.f=p.found.includes(i)?1:0
 for(let g of world3.gates){g.active=Math.hypot(g.x-p.x,g.s-p.s)<4;g.f=+g.active}
 sound.scene(chapter,p.level);sound.quiet(false)
 $('help').textContent=touch?'左手推行　右手转头　双箭头自动走　体感可选':'WASD 移动　 鼠标转头　 Shift 跑　 E 拾取　 F 手电　 G 自动走　 Esc 暂停'
 $('object').textContent='';$('warning').textContent=''
 show('act',false);sync();capture();save()
 if(touch)layout.wide()
 tell(p.level>=3?'照住花口，关灯回电。'+(touch?'点安心可停止追逐。':'按 Q 可停止追逐。'):resume&&p.s>1?sites[chapter]:'沿着灯光走。红色的东西，都是你落下的。',4.5)
}
function pause(){
 if(state==='pause')return
 fromTitle=state==='title';save();state='pause';prevPause=performance.now()
 release();sound.quiet(true);sync();$('prefs').scrollTop=0
}
function resume(){
 if(state!=='pause')return
 state=fromTitle?'title':'play'
 clearInput();fromTitle=false;previous=0;sync()
 if(state==='play'){sound.init();sound.quiet(false);capture()}
}
function safe(){
 p.level=0;fear.reset();$('warning').textContent='';$('bearing').style.opacity='0'
 if(state!=='title'&&!fromTitle){sound.stop();sound.scene(site(p.s),0);tell('纯浏览　·　可以慢慢走了')}
 sync()
}
function lamp(){fear.turnOn();sync()}
function jump(){if(!p.attack&&jumpY<.0001&&vy===0&&!crouch){vy=4.54;sound.play('coat',.19,1.11)}}
function collect(){
 if(p.attack)return
 if(p.lost&&fear.withinReach()){fear.retrieve();sync();return}
 if(near<0||p.found.includes(near))return
 p.found.push(near)
 tell(p.level>=2?closeText[near]:items[near][4],3.48)
 fear.found(near);near=-1;save();sync()
}
function follow(){
 if(p.attack)return
 p.auto=!p.auto;lookTimer=0;autoLost=0;alternate=[];reroute=0
 tell(p.auto?'自动行走　·　手动移动即可接管':'已停下',1.88);sync()
}
function turn(dx,dy,byFinger=false){
 if(p.attack)return
 const k=(byFinger?2.02/clamp(layout.h,355,670):.00121)*sensitivity
 if(!byFinger&&(Math.abs(dx)>Math.max(480,layout.w*.47)||Math.abs(dy)>Math.max(310,layout.h*.55)))return
 p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k*(byFinger?.89:.84),-1.385,1.39)
 lookTimer=2.65
}
function touches(e){
 let [x,y]=layout.point(e),dx=x-origin[0],dy=y-origin[1]
 const rad=43,m=Math.max(rad,Math.hypot(dx,dy)),a=dx/m,b=dy/m
 joy=Math.hypot(dx,dy)<5?[0,0]:[a,-b]
 $('nub').style.transform='translate('+a*rad+'px,'+b*rad+'px)'
}
function down(e){
 if(state!=='play'||e.target.closest('button,a,input'))return
 const [x,y]=layout.point(e)
 if(e.pointerType==='touch'&&finger===null&&(e.target.closest('#stick')||x<layout.w*.43&&y>layout.h*.34)){
  finger=e.pointerId
  let stick=$('stick'),a=stick.getBoundingClientRect()
  origin=e.target.closest('#stick')?layout.point({clientX:a.left+a.width/2,clientY:a.top+a.height/2}):[x,y]
  stick.style.left=(origin[0]-58)+'px';stick.style.top=(origin[1]-58)+'px';stick.classList.add('active');touches(e)
 }else if(!drag){
  if(e.pointerType==='mouse'){
   if(locked){if(e.button===0)collect();return}
   capture()
  }
  drag={id:e.pointerId,x,y,travel:0}
 }
 try{e.target.setPointerCapture(e.pointerId)}catch{}
}
function up(e){
 if(e.pointerId===finger)resetStick()
 if(e.pointerId===drag?.id){if(drag.travel<8&&e.type==='pointerup')collect();drag=null}
}
function input(){
 document.body.classList.toggle('touch',touch);show('pad',touch);show('gyro',touch);show('mouse',!touch)
 $('controls').textContent=touch?'左拇指推到头奔跑。右手滑动转头，靠近后轻点拾取。点「体感」可跟着手机朝向看。双箭头自动走，手电照退追逐者，掉落后按手形图标捡回。':'WASD 移动，鼠标或方向键转头。Shift 跑，空格跳，C 蹲。E 或左键拾取，F 手电，G 自动走，H 隐藏界面，Q 纯浏览。Esc 或 P 暂停，Enter 继续，R 返回标题。'
 $('begin').onclick=()=>start(true);$('new').onclick=()=>start(false)
 $('next').onclick=$('levelName').onclick=()=>{p.level=(p.level+1)%5;sync()}
 $('prev').onclick=()=>{p.level=(p.level+4)%5;sync()}
 $('config').onclick=$('pause').onclick=pause;$('resume').onclick=resume;$('home').onclick=title
 $('safe').onclick=$('easy').onclick=safe
 $('wide').onclick=$('screen').onclick=()=>layout.wide(true)
 const full=!!document.documentElement.requestFullscreen
 show('screen',full);show('wide',full)
 $('gyro').onclick=gyro.toggle;$('flip').onclick=()=>{layout.reverse();resize()}
 $('sway').onclick=()=>{sway=!sway;sync()}
 $('comfort').onclick=()=>{comfort=!comfort;sync()}
 $('mouse').onclick=()=>{dragMode=!dragMode;sync()}
 $('quality').onclick=()=>{setting=(setting+1)%3;quality=[1,.62,1.15][setting];r.resize(quality);sync()}
 $('volume').oninput=e=>sound.volumeTo(+e.target.value*.01)
 $('sensitivity').oninput=e=>sensitivity=+e.target.value*.01
 $('angle').oninput=e=>viewAngle=+e.target.value
 $('act').onclick=collect;$('torch').onclick=lamp;$('jump').onclick=jump;$('follow').onclick=follow
 window.addEventListener('pointerdown',down)
 window.addEventListener('pointermove',e=>{
  if(state!=='play'||locked)return
  if(e.pointerId===finger)touches(e)
  if(e.pointerId===drag?.id){
   const [x,y]=layout.point(e),dx=x-drag.x,dy=y-drag.y
   drag.travel+=Math.hypot(dx,dy);turn(dx,dy,e.pointerType==='touch');drag.x=x;drag.y=y
  }
 })
 window.addEventListener('mousemove',e=>{
  if(locked&&state==='play'){
   if(firstMotion){firstMotion=false;if(Math.hypot(e.movementX,e.movementY)>100)return}
   turn(e.movementX,e.movementY)
  }
 })
 document.addEventListener('pointerlockchange',()=>{
  const had=locked;locked=document.pointerLockElement===canvas
  if(locked&&state!=='play'){release();return}
  if(locked){drag=null;firstMotion=true}
  if(had&&!locked&&state==='play')pause()
 })
 for(let name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,up)
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey)return
  let k=e.code||e.key,enter=k==='Enter'||k==='NumpadEnter'
  if(e.ctrlKey&&k!=='ControlLeft')return
  if(state==='pause'){
   if([enter,k==='Escape',k==='KeyR',k==='KeyP'].some(Boolean)){
    e.preventDefault();if(e.repeat)return
    if(k==='KeyR')title()
    else if(enter&&document.activeElement===$('home'))title()
    else if(k!=='Escape'||performance.now()-prevPause>180)resume()
   }
   return
  }
  if(state==='title'){
   if(e.repeat)return
   if(enter&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();start(true)}
   if(k==='ArrowLeft')$('prev').click()
   if(k==='ArrowRight')$('next').click()
   return
  }
  if(k==='Tab'){e.preventDefault();pause();return}
  if(enter||k==='Space'||k.startsWith('Arrow'))e.preventDefault()
  keys.add(k)
  if(!e.repeat)({KeyQ:safe,KeyG:follow,KeyE:collect,KeyF:lamp,Space:jump,KeyH:()=>$('hud').classList.toggle('hide'),KeyP:pause,Escape:pause})[k]?.()
 },true)
 window.addEventListener('keyup',e=>keys.delete(e.code||e.key),true)
 function blur(){if(state==='play')pause();else clearInput()}
 window.addEventListener('blur',blur)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();else clearInput()})
 window.addEventListener('pagehide',save)
 function resize(){layout.resize();clearInput();r.resize(quality)}
 window.addEventListener('resize',resize);window.addEventListener('orientationchange',resize)
 document.addEventListener('fullscreenchange',resize)
 window.addEventListener('contextmenu',e=>e.preventDefault())
}
const held=k=>keys.has(k)?1:0
function move(dt){
 let x=held('KeyD')-held('KeyA')+joy[0],f=held('KeyW')-held('KeyS')+joy[1]
 let mag=Math.hypot(x,f),y=held('ArrowLeft')-held('ArrowRight'),z=held('ArrowUp')-held('ArrowDown')
 if(mag>.14&&p.auto){p.auto=false;sync()}
 if(y||z){turn(-y*dt*1350,-z*dt*1090)}
 crouch=keys.has('KeyC')
 let run=held('ShiftLeft')||held('ShiftRight')||Math.hypot(...joy)>.868
 let speed=(crouch?1.36:run?5.78:3.05)*(p.s<22?.754:1)
 let dx=(x*cos(p.yaw)-f*sin(p.yaw))/Math.max(1,mag),dz=(f*cos(p.yaw)+x*sin(p.yaw))/Math.max(1,mag)
 if(p.auto){
  let offset=pathX(p.s+1.27)-p.x
  let aim=-Math.atan2(offset,1.27)
  while(alternate.length&&Math.hypot(alternate[0][0]-p.x,alternate[0][1]-p.s)<.29)alternate.shift()
  if(alternate.length){
   let [X,S]=alternate[Math.min(1,alternate.length-1)]
   aim=-Math.atan2(X-p.x,S-p.s)
  }
  dx=-sin(aim);dz=cos(aim);speed=p.s<22?2.11:2.58
  if(lookTimer<0&&!gyro.active&&!p.danger){
   p.yaw+=Math.atan2(sin(aim-p.yaw),cos(aim-p.yaw))*(1-Math.exp(-dt*3.2))
   p.pitch=damp(p.pitch,p.s>20&&p.s<26?.155:-.055,2.4,dt)
  }
  if(p.s>=199.2){p.auto=false;sync()}
 }
 let X=p.x,S=p.s
 vx=damp(vx,dx*speed,mag||p.auto?17:26,dt);vs=damp(vs,dz*speed,mag||p.auto?13:18,dt)
 p.x+=vx*dt;p.s+=vs*dt
 slide(p,world3.solids)
 let delta=Math.hypot(p.s-S,p.x-X)
 if(p.auto)autoLost=delta<dt*.14?autoLost+dt:0
 if(p.auto&&autoLost>.12&&reroute<2){
  const goal=Math.min(199.4,p.s+5)
  alternate=detour(p,world3.solids,pathX(goal),goal)
  reroute++;autoLost=0
 }else if(delta>.01)reroute=0
 if(p.auto&&autoLost>1.05){p.auto=false;tell('前面有障碍，绕开后再自动走');sync()}
 pace=damp(pace,delta/dt,9,dt)
 if(vy||jumpY>0){
  vy-=12.2*dt;jumpY+=vy*dt
  if(jumpY<=0){jumpY=vy=0;sound.step(1,1.16)}
 }
 eyeHeight=damp(eyeHeight,floor(p.s)+(crouch?1.02:1.59),13,dt)
 travel+=delta
 if(jumpY===0){
  walk+=delta*(run?2.91:3.97);nextStep-=delta
  if(nextStep<=0&&delta>.00075){
   side*=-1;nextStep=run?1.06:.77
   sound.step(side,crouch?.46:run?1:.82)
   r.unis.lastRing.value.copy(r.unis.stepRing.value)
   r.unis.stepRing.value.set(p.x+.13*side,-p.s,time)
  }
 }
}

function play(dt){
 elapsed+=dt;lookTimer-=dt;gateDelay-=dt;storeTime-=dt
 if(!p.attack){
  gyro.update(dt)
  const steps=Math.ceil(dt*96)
  for(let k=0;k<steps;k++)move(dt/steps)
 }
 let next=site(p.s)
 p.burst=Math.max(0,p.burst-dt*.98)
 if(next!==chapter){
  let dir=Math.sign(next-chapter)
  chapter=next;sound.scene(chapter,p.level)
  if(gateDelay<0){sound.cross(next,dir);p.burst=1;tell(sites[next],2.38);gateDelay=1.5}
 }
 if(p.s>=198.4&&(!p.ended||p.ended===1&&p.found.length===items.length)){
  p.ended=p.found.length===items.length?2:1
  tell(p.ended===2?(p.level>=2?'八月一日。磁带里，你还在敲门。':'八月一日　·　夏天终于又往前走了一天。'):'到达无底河尽头。回头还能找齐六件失物。',7)
  sound.play('bell',.33,.88);fear.finish();save()
 }
 const [x,h,s,name]=items[next],d=Math.hypot(x-p.x,s-p.s)
 near=!p.found.includes(next)&&d<2.55&&(d<1.48||((s-p.s)*cos(p.yaw)-(x-p.x)*sin(p.yaw))>.25*d)?next:-1
 const was=p.attack
 fear.update(time,dt,pace,near)
 if(!was&&p.attack){clearInput();sync();$('caption').style.opacity='0'}
 if(p.rewind){
  p.rewind=false;clearInput();pace=jumpY=vy=nextStep=0;near=-1;eyeHeight=floor(p.s)+1.59
  sync();save()
 }
 if(storeTime<=0){save();storeTime=1.5}
 if(prevLamp!==p.flash){prevLamp=p.flash;sync()}
 let pick=fear.withinReach(),action=pick?'捡回手电':near>=0?'拾取'+name:''
 if(p.attack)action=''
 $('object').textContent=action?(touch?'':'E　')+action:''
 $('actName').textContent=pick?'捡回':'拾取'
 show('act',!!action);$('dot').classList.toggle('ready',!!action)
 if(elapsed>captionTime)$('caption').style.opacity='0'
 show('help',elapsed<7&&travel<4&&!action&&!p.danger&&!p.attack)
 let hint=p.hint
 if(p.outage)hint='手电断电　·　快跑'
 if(p.lost){
  const x=p.lost.x-p.x,s=p.lost.s-p.s
  const dir=(s*cos(p.yaw)-x*sin(p.yaw))<0?'身后':x*cos(p.yaw)+s*sin(p.yaw)<0?'左边':'右边'
  hint=pick?'手电掉了':dir+'　·　手电 '+Math.ceil(Math.hypot(x,s))+' m'
 }
 $('warning').textContent=p.attack?'':hint
 $('battery').textContent=p.lost?'掉落':Math.ceil(100*p.charge)+'%'
 $('power').classList.toggle('low',p.charge<.23||!!p.lost)
 const danger=p.danger&&ghost.npc&&!p.attack
 if(danger){
  let a=Math.atan2(ghost.npc.x-p.x,ghost.npc.s-p.s)+p.yaw
  $('bearing').style.transform='translate(-50%,-50%) rotate('+a+'rad)'
 }
 $('bearing').style.opacity=danger?String(.19+.51*p.panic):'0'
 const intensity=sway?Math.min(1,pace/3)*.026:0
 const swayX=sin(walk)*intensity,tilt=intensity*.27*cos(walk)
 r.cam.position.set(p.x+cos(p.yaw)*swayX,eyeHeight+jumpY+intensity*.83*sin(walk*2)+.002*cos(time*1.7),-p.s-sin(p.yaw)*swayX)
 r.cam.rotation.set(p.pitch+tilt*.3,p.yaw,-tilt,'YXZ')
 ghost.lockToLens(p)
}
function tick(now){
 requestAnimationFrame(tick)
 let raw=(now-previous)*.001,dt=clamp(raw,.001,.085)
 previous=now
 if(state==='pause'||document.hidden)return
 time+=dt
 if(state==='play')play(dt)
 else{
  r.cam.position.set(-1.22+sin(time*.144)*.17,1.38+.037*sin(time*.64),-3.52)
  r.cam.rotation.set(.083,.093+.047*sin(time*.135),0,'YXZ')
 }
 world3.update(time,p,dt,g=>{
  if(state==='play')sound.play(g.sliding?'latch':'door',.45,g.sliding?.77:.81)
 })
 let u=r.unis
 const playing=state==='play'
 u.flash.value=flashPower=damp(flashPower,p.flash?(p.charge<.21?.56+.27*sin(time*4):1):0,18,dt)
 u.dread.value=playing?Math.min(1,p.level*.217+p.panic*.17):0
 u.burst.value=p.burst;u.panic.value=p.panic;u.clock.value=time
 u.steady.value=+comfort
 u.voidMix.value=clamp((p.s-127)/23)
 u.signal.value=p.signal*(comfort?.38:1);u.fault.value=p.fault*(comfort?.49:1)
 u.omen.value=p.omen;u.darken.value=p.dark;u.bite.value=p.bite;u.burn.value=p.burning
 u.stain.value=p.stain;u.blind.value=p.blind
 let fov=(playing?viewAngle:62)+(sway?pace*.83+p.burst*2:0)-p.bite*(comfort?0:7)
 r.cam.fov=damp(r.cam.fov,fov,8,dt);r.cam.updateProjectionMatrix()
 body(p,walk,pace,jumpY,flashPower,sway?sin(walk)*.03:0,time)
 r.render()
 if(!setting&&raw<.23){
  frameTime+=raw;frameCount++
  if(frameCount>60){
   let fps=frameCount/frameTime
   if(fps<34&&quality>.55){quality=Math.max(.54,quality-.14);r.resize(quality)}
   if(fps>56&&quality<.95){quality=Math.min(1,quality+.07);r.resize(quality)}
   frameTime=frameCount=0
  }
 }
}
try{
 r=createRenderer(canvas,touch);world3=world(r,touch);ghost=visitor(r,world3,sound);body=playerBody(r,world3.make)
 fear=atmosphere(p,world3,sound,ghost,tell);fear.reset()
 input();sync();show('loading',false);tick(performance.now())
 if(location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).has('check'))window.tide={p,r,world3,ghost,play,move,start,collect,sound,gyro,layout,fear,get state(){return state},get joy(){return joy},get t(){return elapsed},get near(){return near},get quality(){return quality}}
 window.threeLicense=data.license
}catch(err){
 show('loading',true);$('loading').textContent='无法启动 3D。请用开启硬件加速的 Edge、Chrome 或 Safari 打开。'
 console.error(err)
}
