import * as T from 'three'
import {PI,TAU,sin,cos,rnd,rng,clamp,damp} from './geometry.js'
import {floor,site,slide,pathX} from './map.js'

// The night flower. A pleated mantle, a ring of hollow porcelain petals,
// four trailing arms and a pair of weight-bearing, jointed legs.
function figure(scene,{batch,shade,glow}){
 const root=new T.Group(),body=new T.Group(),head=new T.Group()
 root.add(body);body.add(head);scene.add(root)
 head.position.y=2.54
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
 b=batch()
 b.ball(0,0,-.022,.166,.23,.171,0x050707,7)
 b.ball(0,.02,-.19,.029,.049,.026,0xfcdc84,9)
 for(let j=0;j<58;j++){
  let a=j*TAU/58,v=a+TAU/58
  b.rod(.51*cos(a),.51*sin(a),.12,.51*cos(v),.51*sin(v),.12,.009,brass,5)
  if(j%2===0){
   let r=rng(.53,.7)
   b.rod(.35*cos(a),.35*sin(a),.114,r*cos(a),r*sin(a),.139,.006,brass,5)
  }
 }
 b.finish(head)
 let petals=[]
 for(let i=0;i<16;i++){
  let a=i*TAU/16,r=i%2?.335:.48
  let b=batch()
  const point=(v,side)=>[side*.098*Math.pow(Math.max(.001,sin(v*PI)),.77),v*r,.22*v*v-.09*sin(v*PI)+.036*Math.abs(side)]
  for(let j=0;j<8;j++)for(let k of [-1,1]){
   let u=j/8,v=u+.125
   b.face([point(u,0),point(u,k),point(v,k),point(v,0)],i%2?0xad997c:wax,7)
  }
  let petal=b.finish(head,-.136*sin(a),.136*cos(a),-.18)
  petal.rotation.order='ZXY';petal.rotation.z=a;petals.push(petal)
 }
 glow(head,0,.025,-.263,.49,.49,0xffc774,.39)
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
 function pose(t,speed,dt,lunge){
  stride+=speed*dt*PI/1.05
  let bob=.046*cos(2*stride)+.025*sin(2.1*t)
  body.position.y=bob;body.rotation.z=.036*sin(stride)+.019*sin(t)
  body.rotation.x=.086+lunge*.12
  head.rotation.z=.36*sin(.91*t)+.51*lunge
  head.rotation.y=.21*cos(.81*t)
  petals.forEach((o,i)=>o.rotation.x=.1+.15*sin(1.76*t+i*.81)+lunge*.36)
  for(let {j,i,shoulder,elbow} of arms){
   shoulder.rotation.z=j*(i?1.72+.44*sin(1.6*t+j):.29+.23*cos(t*.7+j))
   shoulder.rotation.x=(i?.59:-.42)*j*sin(stride)+.16*sin(t)-lunge*.72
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
 return {root,pose}
}
export function visitor(scene,world,sound){
 let model,active=false,trail=[],round=0,delay=3.2,age=0,charge=0,caught=0,step=0,safe=0
 const npc={x:0,s:0}
 function dismiss(p){
  active=false;trail=[];if(model)model.root.visible=false
  p.panic=0;age=charge=caught=0;delay=p.level===4?5.8:p.level===2?3.4:8.2;safe=0
  sound.duck(1)
 }
 function update(t,p,dt){
  if(p.level<2||p.ended){if(active)dismiss(p);return}
  if(p.s>131){if(active)dismiss(p);return}
  if(!active){
   if(p.s<3)return
   delay-=dt
   if(delay>0)return
   model??=figure(scene,world.make)
   let ahead=p.level===2||round%2===0
   npc.s=clamp(p.s+(ahead?10:-8.7),.3,134)
   npc.x=pathX(npc.s);slide(npc,world.solids)
   active=true;model.root.visible=true;age=0;round++
   sound.play('creak',.42,.54,ahead?.34:-.45)
   sound.duck(.52)
  }
  age+=dt
  let dist=Math.hypot(npc.s-p.s,npc.x-p.x)
  let dot=((npc.s-p.s)*cos(p.yaw)-(npc.x-p.x)*sin(p.yaw))/Math.max(.01,dist)
  let clear=!world.solids.some(([l,b,w,h])=>{
   let dx=npc.x-p.x||1e-7,dz=npc.s-p.s||1e-7
   let a=(l-p.x)/dx,c=(w-p.x)/dx,e=(b-p.s)/dz,f=(h-p.s)/dz
   return Math.max(0,Math.min(a,c),Math.min(e,f))<=Math.min(1,Math.max(a,c),Math.max(e,f))
  })
  let lit=clear&&p.flash&&dot>.91&&Math.abs(p.pitch)<.64&&dist<12
  if(!trail.length||Math.hypot(trail.at(-1).s-p.s,trail.at(-1).x-p.x)>.47)trail.push({s:p.s,x:p.x})
  if(trail.length>70)trail.shift()
  let speed=0
  if(p.level===2){
   if(dist<5.7){dismiss(p);return}
   if(age>5||lit)safe+=dt*3.6
  }else if(!caught){
   charge=clamp(charge+(lit?dt:-dt*.55),0,1.6)
   if(charge>(p.level===3?.76:1.31)){
    sound.play('coat',.46,.48);safe+=dt*3.9
   }
   if(!safe){
    speed=(p.level===3?2.44:3.86)*clamp((age-.59)*1.65)*(lit?.34:1)
    let target=trail[0]
    while(trail.length>1&&Math.hypot(npc.s-target.s,npc.x-target.x)<.75){trail.shift();target=trail[0]}
    let X=target.x,Z=target.s
    if(Math.abs(Z-npc.s)>2.25)X=pathX(npc.s+Math.sign(Z-npc.s)*1.6)
    let dx=X-npc.x,dz=Z-npc.s,m=Math.max(.08,Math.hypot(dx,dz))
    npc.x+=dx*speed*dt/m;npc.s+=dz*speed*dt/m
    slide(npc,world.solids,.245)
    step+=dt*speed
    if(step>1.08){step=0;sound.play('wood',clamp(1.32/(.8+dist),.08,.45),.49+.025*rnd(),clamp((npc.x-p.x)/6,-.92,.92))}
    if(clear&&dist<1.31){caught=.01;sound.shock(round%3)}
   }
  }
  if(safe>0)safe+=dt*2.1
  if(safe>=1||age>23||dist>21){dismiss(p);return}
  if(caught){
   caught+=dt

   npc.x=damp(npc.x,p.x-.66*sin(p.yaw),24,dt);npc.s=damp(npc.s,p.s+.66*cos(p.yaw),24,dt)
   if(caught>.68){dismiss(p);return}
  }
  p.panic=p.level===2?0:clamp(1-dist/10)*.79+(caught?.28:0)
  let {root,pose}=model
  root.position.set(npc.x,floor(npc.s)-Math.min(1,caught*5)*.92,-npc.s)
  root.rotation.y=Math.atan2(p.x-npc.x,npc.s-p.s)
  root.scale.setScalar(Math.max(.001,Math.min(1,age*2.3,1-safe)))
  pose(t,speed,dt,clamp(caught*5))
 }
 return {dismiss,update,get active(){return active},get npc(){return active?npc:null}}
}
