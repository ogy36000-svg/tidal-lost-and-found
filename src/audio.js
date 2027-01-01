import {data} from './media.js'
// Each source is an existing recording. No synthesized events.
export function mixer(){
 let ctx,out,space,dyn,echo,low,volume=.36,off=false,token=0,chapter=-1
 let cache={},amb=[],effects=[]
 function init(){
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    out=ctx.createGain();out.gain.value=off?0:volume;out.connect(ctx.destination)
    dyn=ctx.createDynamicsCompressor();dyn.threshold.value=-17;dyn.knee.value=12;dyn.ratio.value=6;dyn.attack.value=.01;dyn.release.value=.32;dyn.connect(out)
    space=ctx.createDelay(.7);echo=ctx.createGain();low=ctx.createBiquadFilter();low.frequency.value=1800
    space.connect(low).connect(echo);echo.connect(space);echo.connect(dyn)
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch(e){return false}return true
 }
 function decode(n){
  if(!cache[n]){
   cache[n]=fetch(data[n]).then(r=>{
    if(!r.ok)throw new Error('HTTP '+r.status)
    return r.arrayBuffer()
   }).then(buffer=>ctx.decodeAudioData(buffer)).catch(err=>{
    delete cache[n]
    throw err
   })
  }
  return cache[n]
 }
 async function play(n,v=.5,rate=1,pan=0,delay=0,loop=false){
  if(!ctx||!data[n])return
  const id=token
  try{
   let buf=await decode(n)
   if(id!==token)return
   let src=ctx.createBufferSource(),g=ctx.createGain(),pos=ctx.createStereoPanner(),now=ctx.currentTime+delay
   src.buffer=buf;src.playbackRate.value=rate;src.loop=loop;pos.pan.value=pan;g.gain.value=loop?0:v
   src.connect(g).connect(pos).connect(dyn)
   if(!loop)pos.connect(space)
   const handle={src,g,v}
   if(loop){amb.push(handle);g.gain.setTargetAtTime(v,now,.45)}
   else{effects.push(handle);src.onended=()=>effects=effects.filter(e=>e!==handle)}
   src.start(now)
  }catch(e){console.warn('录音解码失败',n,e)}
 }
 function stop(fade=.037){
  token++
  if(!ctx)return
  const now=ctx.currentTime
  for(const {src,g} of [...amb,...effects]){
   g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(0,now,fade)
   try{src.stop(now+fade*5)}catch{}
  }
  amb=[];effects=[]
 }
 function scene(i,level){
  if(!init())return
  stop(.45);chapter=i
  space.delayTime.setTargetAtTime([.18,.095,.052,.24,.071][i],ctx.currentTime,.16)
  echo.gain.setTargetAtTime([.37,.21,.12,.34,.08][i],ctx.currentTime,.15)
  const bg=(n,v,r=1)=>play(n,v,r,0,0,true)
  if(i===0)bg('tide',.58,.79)
  if(i===1)bg('train',.18,.57)
  if(i===2)bg('lark',.44)
  if(i===3){bg('train',.56);bg('tide',.2,.7)}
  if(i===4){bg('tide',.54,.95);bg('lark',.16,.88)}
  if(level===0||i===2||i===4)bg('song',i===2||i===4?.51:.22,1)
  if(level>0)bg('train',.095+level*.04,.34)
 }
 return {play,scene,stop,init,get on(){return !off},get volume(){return volume},
 toggle(){init();off=!off;if(out)out.gain.setTargetAtTime(off?0:volume,ctx.currentTime,.03)},
 volumeTo(v){volume=v;off=v===0;if(out)out.gain.setTargetAtTime(v,ctx.currentTime,.06)},
 duck(v){if(ctx)for(const a of amb)a.g.gain.setTargetAtTime(a.v*v,ctx.currentTime,.16)},
 step(side,v=1){
  play(['step','soft','grass','step','wood'][chapter],v*.31,.82+.23*Math.random(),side*.13)
  if(chapter===0)play('coat',v*.13,1.14+.21*Math.random(),side*.23)
 },
 cross(i,dir){
  // Staggered cloth rush, low train resonance and the incoming room's tone.
  play('coat',.47,.48,dir*-.48)
  play('page',.36,.41,dir*.42,.085)
  play('chime',.24,[.83,.71,1.11,.59,.94][i],.04,.23)
  if(i===3||i===0)play('bell',.11,.57,0,.15)
 },
 shock(kind){play(['strike','shut','hit'][kind],.8,.77);play('bell',.38,.47,0,.06);play('coat',.63,.62)},
 quiet(v){if(ctx)out.gain.setTargetAtTime(v||off?0:volume,ctx.currentTime,.025)}}
}
