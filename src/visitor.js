import {bloom,smoke} from './bloom.js'
import * as T from 'three'
import {PI,TAU,sin,cos,rnd,rng,clamp,damp} from './geometry.js'
import {floor,site,slide,pathX,clearLine,detour} from './map.js'

// The night flower. A pleated mantle, hinged jaws,
// four trailing arms and a pair of weight-bearing, jointed legs.
function figure(scene,{batch,shade,glow}){
 const root=new T.Group(),body=new T.Group(),head=new T.Group()
 root.add(body);body.add(head);scene.add(root)
 head.position.y=2.43;head.position.z=.11
 let wax=0xeee2ba,jet=0x0a1016,silk=0x19262b,brass=0xa2804b
 let b=batch()
 b.ball(0,1.97,0,.295,.473,.192,jet,7)
 b.ball(0,2.19,0,.526,.127,.173,silk,7)
 b.rod(0,2.1,0,0,2.53,-.043,.094,jet)
 for(let i=0;i<54;i++){
  let a=TAU*i/54,angle=a+TAU/54,last=rng(.06,.84)
  const pt=(u,v)=>{
   let r=.21+.31*v**3+.083*cos(v*7.4)+.06*sin(18*u+v*1.9)
   return [r*1.43*cos(u+.61*v),2.21-(2.21-last)*v,r*sin(u+.61*v)+v*v*.33]
  }
  for(let j=0;j<10;j++){
   let u=j/10,v=u+.1
   b.face([pt(a,u),pt(angle,u),pt(angle,v),pt(a,v)],i%6===0?0x304044:silk,15,[[a,0],[angle,0],[angle,v],[a,v]])
  }
 }
 for(let j of [-1,1])for(let i=0;i<11;i++){
  let x=j*rng(.27,.49)
  b.rod(0,1.7+i*.045,-.14,x,1.94+i*.034,0,.017,brass,5)
  let t=rng(.64,1.5)
  b.rod(x,2.18,0,x*t,1.91,i*.025,.027,jet)
 }
 b.finish(body)
 const openMouth=bloom(head,{batch,glow})
 const arms=[],legs=[]
 for(let j of [-1,1]){
  for(let i=0;i<2;i++){
   let b=batch(),length=i?.79:.88
   b.ball(0,-length/2,0,.066,length*.56,.075,silk,7)
   b.rod(0,0,0,0,-length,0,.046,jet)
   let shoulder=b.finish(body,j*(i?.24:.413),2.16,i?.186:-.065)
   let hand=batch()
   hand.ball(0,-.43,0,.059,.48,.056,jet)
   hand.rod(0,0,0,0,-.96,0,.031,silk)
   hand.ball(0,-.96,0,.076,.159,.048,silk)
   for(let k=-2;k<=2;k++){
    let end=-1.37+.043*Math.abs(k)
    hand.rod(k*.026,-1,0,k*.072,-1.23,-.075,.018,jet)
    hand.rod(k*.072,-1.23,-.075,k*.065,end,.021,.011,brass,5)
   }
   let elbow=hand.finish(shoulder,0,-length,0)
   arms.push({shoulder,elbow,j,i})
  }
  function segment(thickness){
   let b=batch()
   b.ball(0,.5,0,thickness,.54,thickness,jet)
   b.rod(0,0,0,0,1,0,.027,silk)
   return b.finish(root)
  }
  let foot=batch();foot.ball(0,.072,-.09,.094,.103,.23,jet)
  legs.push({j,upper:segment(.083),lower:segment(.057),foot:foot.finish(root)})
 }
 shade(root,0,.026,0,2.46,1.63,.97)
 let stride=0
 const up=new T.Vector3(0,1,0),v=new T.Vector3()
 function bone(o,x,y,z,X,Y,Z){
  o.position.set(x,y,z);v.set(X-x,Y-y,Z-z)
  o.scale.y=v.length();o.quaternion.setFromUnitVectors(up,v.normalize())
 }
 function pose(t,speed,dt,lunge,recoil=0,chew=0){
  stride+=speed*dt*PI/1.05
  let bob=.046*cos(2*stride)+.025*sin(2.1*t)
  body.position.y=bob;body.rotation.z=.036*sin(stride)+.019*sin(t)
  body.rotation.x=.09+.144*clamp(speed/4)+lunge*.23-.48*recoil
  body.position.y-=.199*clamp(speed/4)
  head.rotation.x=-body.rotation.x+.09*sin(t*2.2)
  head.position.y=2.36+.085*sin(t*2.64)-.2*lunge
  head.scale.setScalar(.81+.24*lunge)
  head.rotation.z=.27*sin(.91*t)+.23*lunge
  head.rotation.y=.21*cos(.81*t)
  openMouth(t,.31+.65*lunge+.1*sin(t*4.82),recoil,chew)
  for(let {j,i,shoulder,elbow} of arms){
   shoulder.rotation.z=j*(i?1.72+.44*sin(1.6*t+j):.29+.23*cos(t*.7+j))
   shoulder.rotation.x=(i?.59:-.62)*j*sin(stride)+.16*sin(t)-lunge*1.01+recoil*.74
   elbow.rotation.x=(i?-.35:-.52)+.27*sin(1.6*t+j)+.14*sin(stride)
   elbow.rotation.z=-j*(i?1.43+.47*cos(t*1.7):.49)
  }
  for(let {j,upper,lower,foot} of legs){
   let ph=(stride/TAU+(j<0?.5:0))%1,support=ph<.5
   let lift=support?0:sin(TAU*(ph-.5)),z=support?.525-ph*2.1:-.525*cos(TAU*(ph-.5))
   let x=j*.157,y=1.37+bob,h=.1+.24*lift
   let len=Math.hypot(y-h,z),k=Math.sqrt(Math.max(0,.736**2-len*len*.25))
   let ky=(y+h)/2+k*z/len,kz=z/2+k*(y-h)/len
   bone(upper,x,y,0,x,ky,kz);bone(lower,x,ky,kz,x,h,z)
   foot.position.set(x,h-.1,z);foot.rotation.x=.36*lift
  }
 }
 root.visible=false
 return {root,pose,head}
}

// Physical pursuit and the bite use the very same articulated model. During a
// catch the controller stops. The head stays in front of the lens until signal loss.
export function visitor(render,world,sound){
 const {scene,arms,cam}=render,steam=smoke(scene,world.make.soft)
 const npc={x:0,s:0}
 let model,phase='idle',delay=0,age=0,run=0,round=0,step=0,route=[],nextPlan=0
 let retreat=0,scorch=0,targetYaw=0,eventPending=false,catchTime=0,shout=false
 const mark=new T.Vector3(),target=new T.Vector3()
 function clear(p){
  if(model){
   if(model.root.parent!==scene)scene.add(model.root)
   model.root.visible=false
  }
  p.panic=p.pan=p.burning=p.hunter=p.bite=p.blind=0
  p.attack=false;p.hint='';p.danger=false
  steam(0,p,npc);phase='idle';scorch=catchTime=retreat=0
 }
 function dismiss(p){
  clear(p);round=0;eventPending=false
  delay=[99,99,4.3,5.1,3.1][p.level]
 }
 function leave(p){
  clear(p)
  delay=p.level===4?rng(4.2,7.1):rng(8.5,12.4)
  if(eventPending){delay=1;eventPending=false}
 }
 function provoke(p){
  if(p.level<2||p.attack)return
  if(phase==='idle')delay=Math.min(delay,p.level===2?.9:.37)
  else if(phase==='retreat')eventPending=true
  else if(phase==='chase')age=Math.max(age,.92)
 }
 function spawn(p){
  const far=p.level===2,dist=far?10.8:p.level===4?7.8:9.4
  const dir=round===0||far?0:[0,PI,1.27,-1.27,PI*.92][round%5]
  let best=null,score=-Infinity
  for(let i=0;i<32;i++){
   const a=p.yaw+dir+i*2.399963
   const d=dist*(1-.38*(i%4)/3)
   let x=p.x-d*sin(a),s=p.s+d*cos(a)
   if(i>=24){s=p.s+(i%2?1:-1)*d;x=pathX(s)}
   if(s<.4||s>200.4)continue
   const width=s<2?1.7:s<22?11.2:s<48?3.1:s<73?8.35:s<80?3.4:s<110?3.26:s<154?1.8:s<172?3.8:s<192?2.76:4.39
   if(Math.abs(x)>width||p.s<22&&s>22&&Math.abs(x)>1.6)continue
   const v={x,s};if(!clearLine(v,v,world.solids,.46))continue
   let visible=clearLine(p,v,world.solids,.13)
   if(far&&!visible)continue
   const heading=Math.atan2(p.x-x,s-p.s)
   const goal=3.7*cos(heading-p.yaw-dir)+(visible?6:0)-Math.abs(d-dist)*.34
   if(goal>score){score=goal;best=v}
  }
  if(!best){delay=.72;return}
  model??=figure(scene,world.make)
  Object.assign(npc,best);model.root.visible=true
  age=step=nextPlan=scorch=0;route=[];shout=false;phase=far?'glimpse':'chase';round++
  const pan=relative(p).pan
  sound.play(far?'gasp':'riser',far?.33:.48,far?.74:1.18,pan)
  if(!far)sound.play('creak',.38,.44,pan,.21)
 }
 function relative(p){
  const dx=npc.x-p.x,dz=npc.s-p.s,d=Math.max(.0001,Math.hypot(dx,dz))
  return {d,dot:(dz*cos(p.yaw)-dx*sin(p.yaw))/d,pan:clamp((dx*cos(p.yaw)+dz*sin(p.yaw))/d,-1,1)}
 }
 function catchPlayer(p){
  phase='grab';catchTime=0;targetYaw=Math.atan2(p.x-npc.x,npc.s-p.s)
  p.attack=true;p.auto=false;p.flash=false;p.hint='';p.panic=1;p.hunter=0;p.burning=0
  sound.play('gasp',.83,.8)
 }
 function grasp(t,p,dt){
  catchTime+=dt;let a=catchTime
  p.yaw+=Math.atan2(sin(targetYaw-p.yaw),cos(targetYaw-p.yaw))*(1-Math.exp(-dt*28))
  p.pitch=damp(p.pitch,0,16,dt)
  if(a>=.19&&model.root.parent!==arms){
   arms.add(model.root);sound.shock(round%3)
  }
  p.bite=clamp((a-.14)*4)*(1-clamp((a-1.08)*4))
  p.blind=clamp((a-1.04)*6)
  model.pose(t,0,dt,1,0,clamp((a-.87)*7))
  if(a>=1.51){leave(p);p.rewind=true;delay=p.level===4?6.2:8}
 }
 function lockToLens(p){
  if(phase!=='grab'||!model||model.root.parent!==arms)return
  let a=catchTime,k=clamp((a-.19)/.32),bite=clamp((a-.86)/.22)
  const depth=2.23-1.13*(1-(1-k)**3)-.37*bite+.034*sin(22*a)
  let root=model.root
  root.quaternion.copy(cam.quaternion);root.rotateZ(.088*sin(a*10))
  root.position.set(0,0,0);model.head.getWorldPosition(mark)
  target.set(.024*cos(a*17),-.018*sin(a*14),-depth).applyQuaternion(cam.quaternion).add(cam.position)
  root.position.copy(target.sub(mark));root.updateMatrixWorld()
 }
 function update(t,p,dt){
  p.hint='';p.danger=false
  if(p.level<2){if(phase!=='idle')dismiss(p);return}
  if(phase==='grab'){grasp(t,p,dt);return}
  if(phase==='idle'){
   // Allow a short grace period for learning the controls at the entrance.
   delay-=dt*(p.s<1.5&&round===0&&!p.outage&&p.fault<=0?.38:1)
   if(delay<=0)spawn(p)
   if(phase==='idle')return
  }
  const {d,pan,dot}=relative(p)
  let sight=clearLine(npc,p,world.solids)
  let lit=sight&&p.flash&&p.charge>0&&dot>.868&&Math.abs(p.pitch-Math.atan2(floor(npc.s)-floor(p.s)+.31,d))<.63&&d<13.6
  let side=dot<-.55?'身后':pan<-.39?'左边':pan>.39?'右边':'前方'
  let speed=0,chew=0,rush=.15
  p.pan=pan;age+=dt;nextPlan-=dt
  if(phase==='glimpse'){
   if(age>4.1||d<5.6||lit&&age>.61){leave(p);return}
   p.panic=.17;p.hunter=.16
  }else if(phase==='retreat'){
   retreat+=dt
   let v=3.81*(1-clamp(retreat/1.6))
   npc.s+=(npc.s-p.s)/d*v*dt;npc.x+=(npc.x-p.x)/d*v*dt;slide(npc,world.solids,.36)
   p.burning=clamp(1.17-retreat*.7);p.hunter*=Math.exp(-dt*5);p.panic*=Math.exp(-dt*2)
   if(retreat>1.6){leave(p);return}
  }else{
   p.danger=true;p.hunter=(sight?1:.49)*clamp(1.3-d/16,.19,.94)
   p.panic=clamp(.22+.75*(1-d/10)+(p.outage?.085:0),.1,.98)
   if(!shout&&age>.82){sound.play('snarl',.64,p.level===4?.94:.79,pan);shout=true}
   scorch=clamp(scorch+dt*(lit?1:-.71),0,2)
   p.burning=damp(p.burning,lit?1:0,lit?7:4,dt)
   if(lit&&scorch<=dt+.001)sound.play('hiss',.69,1.31,pan)
   const required=p.level===4?1.04:.64
   p.hint=lit?'继续照住它':side+'　·　'+(p.lost?'捡起手电':p.outage?'快跑':p.flash?'对准花口':'开手电')
   if(scorch>=required){
    phase='retreat';retreat=0;p.panic*=.78;p.scaredOff++;p.hint=''
    sound.play('hiss',.96,.84,pan);sound.play('snarl',.41,1.27,pan,.08)
   }else{
    let pace=(p.level===4?4.18:2.88)+(p.outage?.94:0)
    let pause=p.lost&&p.lost.age<1.46||p.breathingRoom>0
    speed=pace*clamp((age-.69)*2.25)*(lit?-.16:pause?0:1)
    if(!sight&&nextPlan<=0){
     route=detour(npc,world.solids,p.x,p.s,.34);nextPlan=.51
    }
    while(route.length&&Math.hypot(route[0][0]-npc.x,route[0][1]-npc.s)<.36)route.shift()
    const [X,S]=!sight&&route.length?route[0]:[p.x,p.s]
    let dx=X-npc.x,dz=S-npc.s,l=Math.max(.1,Math.hypot(dx,dz))
    if(d<1.49&&sight&&!lit&&!pause){
     if(age>.66){catchPlayer(p);steam(0,p,npc);return}
     speed=0
    }
    const amount=Math.min(dt*speed,Math.max(0,d-1.14))
    npc.x+=amount*dx/l;npc.s+=amount*dz/l
    slide(npc,world.solids,.32)
    step+=Math.abs(amount)
    if(step>.91){
     step=0;sound.play('wood',clamp(2.11/d,.16,.62),.49+.083*rnd(),pan)
     sound.play('thud',.37,.49,pan,.047)
    }
    rush=clamp(.29+Math.abs(speed)*.088+(1-d/9)*.34)
   }
  }
  if(age>24||d>20.6){leave(p);return}
  const {root,pose}=model
  root.position.set(npc.x,floor(npc.s),-npc.s)
  root.rotation.set(0,Math.atan2(p.x-npc.x,npc.s-p.s),0)
  root.scale.setScalar(Math.max(.01,Math.min(1,age*3.8,phase==='retreat'?clamp((1.6-retreat)*2):1)))
  pose(t,Math.abs(speed),dt,rush,p.burning,chew)
  steam(t,p,root)
 }
 return {dismiss,provoke,update,lockToLens,get active(){return phase!=='idle'},get phase(){return phase},get npc(){return phase!=='idle'?npc:null},get model(){return model?.root}}
}
