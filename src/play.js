import {createRenderer} from './render.js'
import {playerBody} from './body.js'
import {mixer} from './audio.js'
import {world} from './scene.js'
import {visitor} from './visitor.js'
import {site,sites,floor,items,pathX,slide,detour} from './map.js'
import {cos,sin,clamp,damp,PI} from './geometry.js'
import {data} from './media.js'
const $=id=>document.getElementById(id),canvas=$('view'),sound=mixer()
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1100
const saveKey='tidal.walk.2'
const names=['纯浏览','微凉','疑影','追逐','梦魇']
const notes=['没有怪物、追逐和突脸。随时可以回头。','光线变冷，偶尔听见异响。没有怪物。','夜花偶尔在远处现身。不会追你。','含追逐和突脸。用手电照住夜花，或跑开。','频繁追逐和强烈突脸。要持续照射才安全。']
const fresh=()=>({x:0,s:-1.22,yaw:0,pitch:-.046,found:[],ended:false})
const p={...fresh(),level:0,panic:0,burst:0,flash:false,auto:false}
let body,saved
try{
 let v=JSON.parse(localStorage.getItem(saveKey))
 if(v&&Array.isArray(v.found)&&[v.x,v.s,v.yaw,v.pitch].every(Number.isFinite)&&v.s>=-5&&v.s<140)saved=v
}catch{}
let state='title',fromTitle=false,world3,r,ghost,time=0,elapsed=0,nextStep=0,walk=0,travel=0,pace=0,vx=0,vs=0,vy=0,jumpY=0,eyeHeight=1.59
let flashPower=0,setting=0,sway=!matchMedia('(prefers-reduced-motion)').matches,sensitivity=1,quality=1,near=-1,captionTime=-1,chapter=0
let alternate=[],reroute=0,keys=new Set(),joy=[0,0],finger=null,drag=null,lookTimer=0,locked=false,crouch=false,headstart=0,started=false,autoLost=0,frameCount=0,frameTime=0,previous=0,side=1,storeTime=0,gateDelay=0
const show=(id,flag)=>$(id).hidden=!flag
function tell(str,seconds=3.3){
 $('caption').textContent=str;$('caption').style.opacity='1';captionTime=elapsed+seconds
}
function sync(){
 $('levelName').textContent=names[p.level]
 $('note').textContent=notes[p.level]
 $('begin').textContent=saved?'继续梦境':'走入梦境'
 show('new',!!saved)
 show('front',state==='title');show('options',state==='pause');show('hud',state==='play')
 $('progress').textContent=String(p.found.length).padStart(2,'0')+' / 05'
 $('sway').textContent='行走晃动　'+(sway?'开':'关')
 $('quality').textContent='画质　'+['自动','流畅','高清'][setting]
 $('torch').classList.toggle('on',p.flash);$('follow').classList.toggle('on',p.auto)
 show('safe',p.level>0);show('easy',p.level>0)
 $('optTitle').textContent=fromTitle?'操作与设置':sites[site(p.s)]+'　/　'+names[p.level]
 $('resume').textContent=fromTitle?'返回':'继续行走'
 show('home',!fromTitle)
}
function save(){
 if(!started||state==='title')return
 const {x,s,yaw,pitch,found,ended}=p
 saved={x,s,yaw,pitch,found:[...found],ended}
 try{localStorage.setItem(saveKey,JSON.stringify(saved))}catch{}
}
function capture(){
 if(!touch&&!document.pointerLockElement&&canvas.requestPointerLock){
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
}
function release(){
 keys.clear();finger=null;drag=null;joy=[0,0];$('nub').style.transform=''
 vx=vs=0;locked=false
 if(document.pointerLockElement)document.exitPointerLock()
}
function title(){
 save();release();state='title';fromTitle=false;ghost.dismiss(p);sound.stop()
 Object.assign(p,fresh(),{flash:false,auto:false,burst:0})
 $('hud').className='';$('warning').textContent='';sync()
}
function start(resume){
 state='play';started=true
 Object.assign(p,resume&&saved?saved:fresh(),{flash:false,auto:false,burst:0})
 p.found=[...p.found];chapter=site(p.s)
 nextStep=travel=walk=jumpY=vy=vs=vx=elapsed=pace=headstart=gateDelay=0
 previous=0;eyeHeight=floor(p.s)+1.59;near=-1;ghost.dismiss(p)
 for(let [i,k] of world3.keeps.entries())k.f=p.found.includes(i)?1:0
 for(let g of world3.gates){g.active=Math.hypot(g.x-p.x,g.s-p.s)<4;g.f=+g.active}
 sound.scene(chapter,p.level);sound.quiet(false)
 $('help').textContent=touch?'左侧摇杆移动 · 右侧滑动看向四周 · 双箭头自动走':'W A S D 移动　 鼠标转头　 Shift 跑　 E 拾取　 G 自动走　 Esc 暂停'
 $('object').textContent='';$('warning').textContent=''
 show('act',false);sync();capture();save()
 tell(resume&&saved&&p.s>1?sites[chapter]:'沿着灯光走。红色的东西，都是你落下的。',4.7)
}
function pause(){
 if(state==='pause')return
 fromTitle=state==='title';save();state='pause';release();sound.quiet(true);sync()
}
function resume(){
 state=fromTitle?'title':'play'
 if(!fromTitle){sound.quiet(false);capture()}
 fromTitle=false;previous=0;sync()
}
function safe(){
 p.level=0;ghost.dismiss(p);$('warning').textContent=''
 if(state!=='title'&&!fromTitle){sound.scene(site(p.s),0);tell('纯浏览　·　可以慢慢走了')}
 sync()
}
function lamp(){p.flash=!p.flash;sound.play('click',.29,p.flash?1.1:.84);sync()}
function jump(){if(jumpY<.0001&&vy===0&&!crouch){vy=4.54;sound.play('coat',.17,1.11)}}
function collect(){
 if(near<0||p.found.includes(near))return
 p.found.push(near)
 if(near===1)sound.play('tick',.3,.7,0,.12)
 if(near===2)sound.play('coat',.39,.4,.38,.25)
 if(near===3)sound.play('bell',.25,.8,-.27,.35)
 if(near===4)sound.play('lark',.13,.9,.1,.43)
 tell(items[near][4],4.3)
 sound.play('chime',.45,.78+near*.074);sound.play('page',.24,.82,0,.13)
 near=-1;save();sync()
}
function follow(){
 p.auto=!p.auto;lookTimer=0;autoLost=0;alternate=[];reroute=0
 tell(p.auto?'沿灯光自动走　·　手动移动即可接管':'已停下',2.45);sync()
}
function turn(dx,dy){
 let k=(touch?2.65/Math.min(690,Math.max(380,innerHeight)):.00245)*sensitivity
 p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.385,1.39)
 lookTimer=2.65
}
function touches(e){
 let a=$('stick').getBoundingClientRect(),dx=e.clientX-a.left-a.width/2,dy=e.clientY-a.top-a.height/2
 const rad=a.width*.355,m=Math.max(rad,Math.hypot(dx,dy)),x=dx/m,y=dy/m
 joy=[x,-y];$('nub').style.transform='translate('+x*rad+'px,'+y*rad+'px)'
}
function down(e){
 if(state!=='play'||e.target.closest('button'))return
 if(touch&&finger===null&&(e.target.closest('#stick')||e.clientX<innerWidth*.4&&e.clientY>innerHeight*.45)){
  finger=e.pointerId;touches(e)
 }else if(!drag){
  if(!touch){if(locked){if(e.button===0)collect();return}capture()}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0}
 }
 try{e.target.setPointerCapture(e.pointerId)}catch{}
}
function up(e){
 if(e.pointerId===finger){finger=null;joy=[0,0];$('nub').style.transform=''}
 if(e.pointerId===drag?.id){if(drag.travel<8&&e.type!=='pointercancel')collect();drag=null}
}
function input(){
 document.body.classList.toggle('touch',touch);show('pad',touch)
 $('controls').textContent=touch?'左手推摇杆，推到底奔跑。右手滑动转头，轻点拾取。双箭头自动走，右下角可跳跃或开手电。横屏视野更宽。':'WASD 移动，鼠标或方向键转头。Shift 跑，空格跳，C 蹲，E 或左键拾取，F 手电。G 自动走，H 隐藏界面，Q 退回纯浏览，Esc 暂停。鼠标未锁定时可以拖动。'
 $('begin').onclick=()=>start(true);$('new').onclick=()=>start(false)
 $('next').onclick=$('levelName').onclick=()=>{p.level=(p.level+1)%5;sync()}
 $('prev').onclick=()=>{p.level=(p.level+4)%5;sync()}
 $('config').onclick=$('pause').onclick=pause;$('resume').onclick=resume;$('home').onclick=title
 $('safe').onclick=$('easy').onclick=safe
 $('screen').onclick=()=>{try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>{})}catch{}}
 show('screen',!!document.documentElement.requestFullscreen)
 $('sway').onclick=()=>{sway=!sway;sync()}
 $('quality').onclick=()=>{setting=(setting+1)%3;quality=[1,.62,1.2][setting];r.resize(quality);sync()}
 $('volume').oninput=e=>sound.volumeTo(+e.target.value*.01)
 $('sensitivity').oninput=e=>sensitivity=+e.target.value*.01
 $('act').onclick=collect;$('torch').onclick=lamp;$('jump').onclick=jump;$('follow').onclick=follow
 window.addEventListener('pointerdown',down)
 window.addEventListener('pointermove',e=>{
  if(state!=='play'||locked)return
  if(e.pointerId===finger)touches(e)
  if(e.pointerId===drag?.id){
   let dx=e.clientX-drag.x,dy=e.clientY-drag.y
   drag.travel+=Math.hypot(dx,dy);turn(dx,dy);drag.x=e.clientX;drag.y=e.clientY
  }
 })
 window.addEventListener('mousemove',e=>{if(locked&&state==='play')turn(e.movementX,e.movementY)})
 document.addEventListener('pointerlockchange',()=>{
  const had=locked;locked=document.pointerLockElement===canvas
  if(locked)drag=null
  if(had&&!locked&&state==='play')pause()
 })
 for(let name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,up)
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  let k=e.code
  if(k==='Escape'){if(!e.repeat){if(state==='pause')resume();else if(state==='play')pause()}return}
  if(state!=='play')return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
  keys.add(k)
  if(!e.repeat)({KeyQ:safe,KeyG:follow,KeyE:collect,KeyF:lamp,Space:jump,KeyH:()=>$('hud').classList.toggle('hide'),KeyP:pause})[k]?.()
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',()=>{if(state==='play')pause()})
 window.addEventListener('pagehide',save)
 window.addEventListener('resize',()=>r.resize(quality))
 window.addEventListener('contextmenu',e=>e.preventDefault())
}
const held=k=>keys.has(k)?1:0
function move(dt){
 let x=held('KeyD')-held('KeyA')+joy[0],f=held('KeyW')-held('KeyS')+joy[1]
 let mag=Math.hypot(x,f),y=held('ArrowLeft')-held('ArrowRight'),z=held('ArrowUp')-held('ArrowDown')
 if(mag>.14&&p.auto){p.auto=false;sync()}
 if(y||z){turn(-y*dt*714,-z*dt*539)}
 crouch=keys.has('KeyC')
 let run=held('ShiftLeft')||held('ShiftRight')||Math.hypot(...joy)>.868
 let speed=(crouch?1.36:run?5.48:2.98)*(p.s<22?.754:1)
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
  if(lookTimer<0){
   p.yaw+=Math.atan2(sin(aim-p.yaw),cos(aim-p.yaw))*(1-Math.exp(-dt*3.2))
   p.pitch=damp(p.pitch,p.s>20&&p.s<26?.155:-.055,2.4,dt)
  }
  if(p.s>=137.65){p.auto=false;sync()}
 }
 let X=p.x,S=p.s
 vx=damp(vx,dx*speed,mag||p.auto?13:18,dt);vs=damp(vs,dz*speed,mag||p.auto?13:18,dt)
 p.x+=vx*dt;p.s+=vs*dt
 slide(p,world3.solids)
 let delta=Math.hypot(p.s-S,p.x-X)
 if(p.auto)autoLost=delta<dt*.14?autoLost+dt:0
 if(p.auto&&autoLost>.12&&reroute<2){
  const goal=Math.min(137.7,p.s+5)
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
  if(nextStep<=0&&delta>.004){
   side*=-1;nextStep=run?1.06:.77
   sound.step(side,crouch?.46:run?1:.82)
   r.unis.lastRing.value.copy(r.unis.stepRing.value)
   r.unis.stepRing.value.set(p.x+.13*side,-p.s,time)
  }
 }
}
function play(dt){
 elapsed+=dt;lookTimer-=dt;gateDelay-=dt;storeTime-=dt
 for(let k=Math.ceil(dt*96);k>0;k--)move(dt/Math.ceil(dt*96))
 if(storeTime<=0){save();storeTime=1.5}
 let next=site(p.s)
 p.burst=Math.max(0,p.burst-dt*.98)
 if(next!==chapter){
  let dir=Math.sign(next-chapter)
  chapter=next;sound.scene(chapter,p.level)
  if(gateDelay<0){sound.cross(next,dir);p.burst=1;tell(sites[next],2.38);gateDelay=1.5}
 }
 if(p.s>=136.1&&(!p.ended||p.ended===1&&p.found.length===5)){
  p.ended=p.found.length===5?2:1
  tell(p.ended===2?'八月一日　·　夏天终于又往前走了一天。':'潮水退了。你还可以回头，找齐五件失物。',9)
  sound.play('bell',.33,.88);sound.play('chime',.34,1.06,.13,.76);save()
 }
 let [x,h,s,name]=items[next],d=Math.hypot(x-p.x,s-p.s)
 near=!p.found.includes(next)&&d<2.34&&(d<1.41||((s-p.s)*cos(p.yaw)-(x-p.x)*sin(p.yaw))>.38*d)?next:-1
 $('object').textContent=near<0?'':(touch?'':'E　')+'拾取'+name
 show('act',near>=0);$('dot').classList.toggle('ready',near>=0)
 if(elapsed>captionTime)$('caption').style.opacity='0'
 show('help',elapsed<9&&travel<4&&near<0)
 ghost.update(time,p,dt)
 $('warning').textContent=p.panic>.25?(touch?'手电照住它，或跑开':'按 F 用手电照住它，或按住 Shift 跑开'):''
 let intensity=sway?Math.min(1,pace/3)*.029:0
 let swayX=sin(walk)*intensity,tilt=intensity*.28*cos(walk)
 r.cam.position.set(p.x+cos(p.yaw)*swayX,eyeHeight+jumpY+intensity*.83*sin(walk*2)+.002*cos(time*1.7),-p.s-sin(p.yaw)*swayX)
 r.cam.rotation.set(p.pitch+tilt*.3,p.yaw,-tilt,'YXZ')
}
function tick(now){
 requestAnimationFrame(tick)
 let raw=(now-previous)*.001,dt=clamp(raw,.001,.085)
 previous=now
 if(state==='pause'||document.hidden)return
 time+=dt
 if(state==='play')play(dt)
 else{
  r.cam.position.set(-1.36+sin(time*.144)*.18,1.43+.039*sin(time*.64),-3.45)
  r.cam.rotation.set(.068,-.256+.068*sin(time*.135),0,'YXZ')
 }
 world3.update(time,p,dt,g=>{
  if(state==='play')sound.play(g.sliding?'latch':'door',.39,g.sliding?.77:.82)
 })
 let u=r.unis
 u.flash.value=flashPower=damp(flashPower,+p.flash,18,dt)
 u.dread.value=state==='play'?Math.min(1,p.level*.239+p.panic*.21):0
 u.burst.value=p.burst;u.panic.value=p.panic;u.clock.value=time
 let fov=(innerWidth/innerHeight<1?82:state==='title'?63:70)+(sway?pace*1.07+p.burst*4:0)
 r.cam.fov=damp(r.cam.fov,fov,6,dt);r.cam.updateProjectionMatrix()
 body(p,walk,pace,jumpY,flashPower,sway?sin(walk)*.03:0,time)
 r.render()
 if(!setting&&raw<.23){
  frameTime+=raw;frameCount++
  if(frameCount>55){
   let fps=frameCount/frameTime
   if(fps<34&&quality>.58){quality=Math.max(.56,quality-.14);r.resize(quality)}
   if(fps>56&&quality<.95){quality=Math.min(1,quality+.07);r.resize(quality)}
   frameTime=frameCount=0
  }
 }
}
try{
 r=createRenderer(canvas,touch);world3=world(r,touch);ghost=visitor(r.scene,world3,sound);body=playerBody(r,world3.make)
 input();sync();show('loading',false);tick(performance.now())
 if(location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).has('check'))window.tide={p,r,world3,ghost,play,move,start,collect,sound,get state(){return state},get joy(){return joy},get t(){return elapsed},get near(){return near},get quality(){return quality}}
 window.threeLicense=data.license
}catch(err){
 show('loading',true);$('loading').textContent='无法启动 3D。请用开启硬件加速的 Edge、Chrome 或 Safari 打开。'
 console.error(err)
}
