import {data} from './media.js'
// All sources are recordings. The chase bus survives room boundaries.
// A separate send allows the safety key to silence the tail of a scare too.
export function mixer(){
 let ctx,out,space,dyn,echo,low,send,volume=.38,muted=false,chapter=-1,level=0,token=0,rooms=0
 let cache={},amb=[],effects=new Set(),stems={},duck=1,wasQuiet=false
 function init(){
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    out=ctx.createGain();out.gain.value=muted?0:volume;out.connect(ctx.destination)
    dyn=ctx.createDynamicsCompressor();dyn.threshold.value=-17;dyn.knee.value=10;dyn.ratio.value=9;dyn.attack.value=.004;dyn.release.value=.26;dyn.connect(out)
    space=ctx.createDelay(.7);echo=ctx.createGain();low=ctx.createBiquadFilter();low.frequency.value=1800
    send=ctx.createGain();space.connect(low).connect(echo);echo.connect(space);echo.connect(send).connect(dyn)
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{return false}
  return true
 }
 function decode(n){
  return cache[n]??=fetch(data[n]).then(r=>{
   if(!r.ok)throw Error(n+' '+r.status)
   return r.arrayBuffer()
  }).then(b=>ctx.decodeAudioData(b)).catch(err=>{delete cache[n];console.warn('录音解码失败',n,err)})
 }
 async function play(n,v=.5,rate=1,pan=0,delay=0,loop=false){
  if(!ctx||!data[n])return
  const id=token,room=rooms,when=ctx.currentTime+delay,buf=await decode(n)
  if(!buf||id!==token||loop===true&&room!==rooms)return
  const src=ctx.createBufferSource(),g=ctx.createGain(),pos=ctx.createStereoPanner(),now=Math.max(ctx.currentTime,when)
  src.buffer=buf;src.playbackRate.value=rate;src.loop=!!loop;pos.pan.value=pan;g.gain.value=loop?0:v
  src.connect(g).connect(pos).connect(dyn)
  const handle={src,g,pos,v}
  if(loop===true){amb.push(handle);g.gain.setTargetAtTime(v*duck,now,.55)}
  else if(loop)stems[n]=handle
  else{pos.connect(space);effects.add(handle);src.onended=()=>effects.delete(handle)}
  src.start(now)
 }
 function fade(list,sec){
  if(!ctx)return
  let now=ctx.currentTime
  for(const {src,g} of list){
   g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(0,now,sec)
   try{src.stop(now+sec*5)}catch{}
  }
 }
 function stop(){
  token++;rooms++;duck=1;level=0
  fade([...amb,...effects,...Object.values(stems)],.014)
  if(ctx){send.gain.cancelScheduledValues(ctx.currentTime);send.gain.value=0;echo.gain.cancelScheduledValues(ctx.currentTime);echo.gain.value=0}
  amb=[];effects.clear();stems={}
 }
 function scene(i,k){
  if(!init())return
  if(level!==k||chapter<0){
   stop();level=k
   if(k>0){
    for(let n of ['pant','heart','undertow','static',...(k>=2?['hunt','hiss']:[])])play(n,0,1,0,0,'stem')
    if(k>=2)for(let n of ['snarl','gasp','riser','bite','snap','receiver'])decode(n)
   }
  }
  fade(amb,.32);amb=[];rooms++;chapter=i
  send.gain.setTargetAtTime(1,ctx.currentTime+.28,.3)
  space.delayTime.setTargetAtTime([.18,.095,.052,.24,.071,.32][i],ctx.currentTime,.16)
  echo.gain.setTargetAtTime([.34,.2,.1,.29,.08,.39][i],ctx.currentTime,.15)
  const bg=(n,v,r=1)=>play(n,v,r,0,0,true)
  if(i===0)bg('tide',.58,.79)
  if(i===1)bg('train',.2,.57)
  if(i===2)bg('lark',k>=2?.21:.44)
  if(i===3){bg('train',.52);bg('tide',.2,.7)}
  if(i===4){bg('tide',.54,.95);if(k<2)bg('lark',.16,.88)}
  if(i===5){bg('tide',.72,.6);bg('train',.16,.33)}
  if(k===0||k===1&&i===2)bg('song',i===2||i===4?.49:.21,1)
 }
 function setDuck(v){
  if(!ctx||Math.abs(v-duck)<.013)return
  duck=v
  for(const a of amb)a.g.gain.setTargetAtTime(a.v*v,ctx.currentTime,.135)
 }
 function dynamic(p){
  if(!ctx||!level)return
  const now=ctx.currentTime
  function layer(n,g,r,pan=0){
   let a=stems[n];if(!a)return
   a.g.gain.setTargetAtTime(g,now,.066);a.src.playbackRate.setTargetAtTime(r,now,.11);a.pos.pan.setTargetAtTime(pan,now,.052)
  }
  let f=p.panic,w=p.signal,e=p.effort,b=p.burning||0
  let suspense=Math.min(1,.79*f+.36*w+e*.27)
  layer('pant',Math.min(.74,e*.56+f*.62),.84+e*.28+f*.13)
  layer('heart',suspense*.72,.92+.91*suspense)
  layer('undertow',.033+.035*level+.15*w+.19*f,chapter===5?.68:.91)
  layer('static',w*.22+.17*p.fault,.63+.66*w,p.itemPan*.67)
  layer('hunt',p.hunter*(.43+.67*f),.71+f*.51,p.pan)
  layer('hiss',b*.99,1.26+.3*b,p.pan)
  setDuck(Math.max(.07,1-.8*f-.64*w))
 }
 function item(i,k,pan){
  play('page',.26,.8,pan)
  if(!k){play('chime',.41,.78+i*.061);return}
  let vol=k===1?.18:.47
  play(['shut','bell','coat','receiver','creak','latch'][i],vol,[.61,.56,.41,.91,.45,.54][i],pan)
  if(k>=2){
   play(['gasp','tick','static','bell','undertow','static'][i],i===4?.16:.37,[.62,.48,1.23,.45,1.04,.68][i],-pan,.19)
   for(let j=0;j<(i===1?7:1);j++)play(i===1?'tick':i===0?'thud':'latch',.31,.63+j*.085,j%2?.55:-.55,.36+j*(.265-.021*j))
   if(k>=3)play(i===3?'gasp':'snap',.51,.71+i*.044,pan,.83)
  }
 }
 return {play,scene,stop,init,dynamic,item,duck:setDuck,
  volumeTo(v){volume=v;muted=v===0;if(out&&!wasQuiet)out.gain.setTargetAtTime(v,ctx.currentTime,.035)},
  step(side,v=1){
   play(['step','soft','grass','step','wood','step'][chapter],v*.35,.82+.23*Math.random(),side*.13)
   if(chapter===0||chapter===5)play('coat',v*.16,1.14+.21*Math.random(),side*.23)
  },
  cross(i,dir){
   play('coat',.47,.48,dir*-.48);play('page',.36,.41,dir*.42,.085)
   play(level>1?'creak':'chime',.28,[.83,.71,1.11,.59,.94,.52][i],.04,.23)
   if(i===3||i===0||i===5)play('bell',.22,.57,0,.15)
  },
  shock(kind){play('bite',.95,.91+kind*.06);play('thud',.78,.46);play('static',.29,1.31,.21,.46)},
  quiet(v){wasQuiet=v;if(ctx)out.gain.setTargetAtTime(v||muted?0:volume,ctx.currentTime,.018)}
 }
}
