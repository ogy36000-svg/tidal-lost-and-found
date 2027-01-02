import {clamp,damp,sin,cos} from './geometry.js'
import {items,site,clearLine,slide,checkpoints,pathX} from './map.js'

export function atmosphere(p,world,sound,ghost,tell){
 let remembered=new Set(),nextDrop=0,spent=0,returning=0,elapsed=0,calm=0
 function reset(){
  Object.assign(p,{signal:0,fault:0,flash:false,charge:1,lost:null,outage:false,attack:false,panic:0,stain:0,dark:0,
    omen:-1,effort:0,breathingRoom:0,scaredOff:0,rewind:false,blind:0,bite:0,itemPan:0,burning:0})
  remembered.clear();spent=returning=elapsed=calm=0;nextDrop=0;ghost.dismiss(p)
 }
 function turnOn(){
  if(p.attack)return
  if(p.lost){retrieve();return}
  if(p.outage){tell('电池正在恢复，先拉开距离',1.6);sound.play('latch',.29,.56);return}
  p.flash=!p.flash;sound.play('click',.37,p.flash?1.1:.84)
 }
 function drop(){
  const d={x:p.x-.83*sin(p.yaw)+.14*cos(p.yaw),s:p.s+.83*cos(p.yaw)+.14*sin(p.yaw),X:p.x,S:p.s,age:0,yaw:p.yaw}
  if(!clearLine(p,d,world.solids,.18)){d.x=p.x;d.s=p.s}
  slide(d,world.solids,.15)
  p.lost=d;p.flash=false;p.auto=false
  p.breathingRoom=1.76;nextDrop=elapsed+24
  sound.play('coat',.72,.65);sound.play('strike',.69,.87,.15,.44);sound.play('latch',.56,.85,.14,.62)
  p.fault=.63
 }
 function withinReach(){return !!p.lost&&Math.hypot(p.x-p.lost.x,p.s-p.lost.s)<2.38&&clearLine(p,p.lost,world.solids)}
 function retrieve(){
  if(!p.lost||p.attack)return
  if(!withinReach()){tell('回到落灯的光点旁',1.6);return}
  p.lost=null;p.flash=!p.outage;p.breathingRoom=.35
  sound.play('latch',.51,1.23);sound.play('click',.35,.93,0,.13)
  tell('手电已拾回',1.37)
 }
 function found(i){
  sound.item(i,p.level,p.itemPan)
  if(!p.level)return
  p.omen=i;p.fault=[0,.19,.61,.91,1][p.level]
  ghost.provoke(p)
  // A scripted fumble at the school. On Nightmare, a desperate sprint may also cause one.
  if(p.level>=3&&i===2&&!p.lost&&!p.outage)drop()
 }
 function update(t,dt,pace,near){
  elapsed+=dt
  p.breathingRoom=Math.max(0,p.breathingRoom-dt)
  p.effort=damp(p.effort,clamp((pace-2.27)/3.17),pace>3?1.48:.39,dt)
  if(!p.level){ghost.update(t,p,dt);return}
  let i=site(p.s),[x,,s]=items[i],d=Math.hypot(x-p.x,s-p.s)
  const close=!p.found.includes(i)&&d<6.8&&clearLine(p,{x,s},world.solids)
  p.itemPan=clamp(((x-p.x)*cos(p.yaw)+(s-p.s)*sin(p.yaw))/Math.max(.2,d),-.93,.93)
  const amount=[0,.11,.51,.84,1][p.level]
  p.signal=damp(p.signal,close?amount*clamp((6.8-d)/5.7):0,close?3.6:1.44,dt)
  p.fault=Math.max(0,p.fault-dt*(p.level===1?.26:.51))
  p.stain=Math.max(0,p.stain-dt*.18)
  if(close&&!remembered.has(i)){
   remembered.add(i);p.omen=i
   sound.play(['coat','tick','creak','bell','thud','latch'][i],.18+.25*amount,.63,p.itemPan)
   if(p.level>=2)sound.play('riser',.21+.19*amount,.74,p.itemPan,.13)
  }
  if(p.lost)p.lost.age+=dt
  if(p.level>=3&&!p.attack){
   if(p.flash){
    p.charge=clamp(p.charge-dt*(p.level===4?.088:.060)*(p.burning>.22?1.69:1))
    if(!p.charge){
     p.outage=true;spent=1.82;p.flash=false;p.fault=.93
     sound.play('latch',.62,.51);sound.play('gasp',.65,.81,-.19,.17)
     ghost.provoke(p)
    }
   }else if(spent>0)spent-=dt
   else{
    p.charge=clamp(p.charge+dt*(p.level===4?.064:.082))
    if(p.outage&&p.charge>=.24){p.outage=false;sound.play('click',.39,.94);tell('手电已恢复',1.6)}
   }
   if(p.level===4&&p.flash&&elapsed>nextDrop&&p.effort>.51&&p.panic>.49&&p.burning<.38)drop()
  }
  const darkZone=clamp((p.s-133)/16)
  p.dark=damp(p.dark,clamp(p.level*.055+p.panic*.44+p.fault*.33+darkZone*.21+(p.outage?.41:0)),4.9,dt)
  ghost.update(t,p,dt)
  if(p.rewind){
   let S=checkpoints[i]
   p.x=pathX(S);p.s=S;p.pitch=-.03;p.yaw=0;p.charge=Math.max(.53,p.charge)
   p.lost=null;p.outage=p.flash=false;p.stain=1;p.fault=.76;p.signal=0;p.blind=1
   p.breathingRoom=2;returning=1;spent=0;nextDrop=elapsed+11
   tell('信号恢复　·　你回到了这一段的入口。',3.3)
   sound.play('gasp',.57,.71)
  }
  if(returning>0){returning=Math.max(0,returning-1.33*dt);p.blind=returning}
  sound.dynamic(p)
 }
 function finish(){
  if(p.level>=3){p.fault=1;p.omen=5;ghost.provoke(p);sound.play('receiver',.43,.73)}
  else sound.play('chime',.34,1.06,.13,.76)
 }
 return {reset,turnOn,drop,withinReach,retrieve,found,update,finish}
}
