import * as T from 'three'
import {clamp,PI} from './geometry.js'

// All input is mapped into the same landscape coordinate system as the camera.
export function viewport(touch){
 const rig=document.getElementById('rig')
 let rotated=false,flip=false,w=0,h=0
 function resize(){
  const W=innerWidth,H=innerHeight
  rotated=touch&&H>W
  w=rotated?H:W;h=rotated?W:H
  rig.style.width=w+'px';rig.style.height=h+'px'
  rig.style.transform=rotated?(flip?'translateY('+H+'px) rotate(-90deg)':'translateX('+W+'px) rotate(90deg)'):''
  rig.classList.toggle('compact',h<565)
  rig.classList.toggle('small',h<355||w<708)
  rig.classList.toggle('rotated',rotated)
  rig.style.setProperty('--vh',h*.01+'px')
  rig.style.setProperty('--vw',w*.01+'px')
  document.getElementById('flip').hidden=!rotated
 }
 function point(e){
  let {clientX:x,clientY:y}=e
  if(rotated)return flip?[w-y,x]:[y,h-x]
  return [x,y]
 }
 async function wide(toggle=false){
  try{
   if(document.fullscreenElement&&toggle){await document.exitFullscreen();return}
   if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen({navigationUI:'hide'})
  }catch{}
  if(touch&&screen.orientation?.lock)try{await screen.orientation.lock('landscape')}catch{}
 }
 resize()
 return {point,resize,wide,get w(){return w},get h(){return h},reverse(){flip=!flip;resize()}}
}

// Use the outward direction of the device. Screen roll around that axis does
// not affect the view, even with portrait lock and a rotated play surface.
export function deviceAim(canRead,apply,report){
 const q=new T.Quaternion(),euler=new T.Euler(),forward=new T.Vector3()
 const optical=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-PI/2)
 let enabled=false,ready=false,oldYaw=0,oldPitch=0,valid=false,timer=0,serial=0
 let yawDelta=0,pitchDelta=0
 function rebase(){valid=false;yawDelta=pitchDelta=0}
 function sample(e){
  if(!enabled||![e.alpha,e.beta,e.gamma].every(Number.isFinite))return
  const d=PI/180
  q.setFromEuler(euler.set(e.beta*d,e.alpha*d,-e.gamma*d,'YXZ')).multiply(optical)
  forward.set(0,0,-1).applyQuaternion(q)
  const yaw=Math.atan2(-forward.x,-forward.z),pitch=Math.asin(clamp(forward.y,-1,1))
  if(!ready){ready=true;clearTimeout(timer);report('体感已开启　·　滑动可微调视角',true)}
  if(valid&&canRead()){
   let dy=Math.atan2(Math.sin(yaw-oldYaw),Math.cos(yaw-oldYaw))
   if(Math.abs(dy)<1.72&&Math.abs(pitch)<1.45)yawDelta+=dy
   if(Math.abs(pitch-oldPitch)<1.32)pitchDelta+=pitch-oldPitch
  }
  oldYaw=yaw;oldPitch=pitch;valid=true
 }
 function update(dt){
  if(!ready||!valid)return
  let t=1-Math.exp(-dt*30)
  const x=yawDelta*t,y=pitchDelta*t
  yawDelta-=x;pitchDelta-=y
  if(Math.abs(x)+Math.abs(y)>.00004)apply(x,y)
 }
 function close(){
  enabled=ready=false;rebase();serial++;clearTimeout(timer)
  removeEventListener('deviceorientation',sample,true)
 }
 async function toggle(){
  if(enabled){close();report('已切回滑动转头',false);return}
  let ticket=++serial
  try{
   if(!window.DeviceOrientationEvent||!window.isSecureContext)throw Error()
   if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error()
   if(ticket!==serial)return
   enabled=true;valid=false
   report('请转动手机进行校准',false)
   addEventListener('deviceorientation',sample,true)
   timer=setTimeout(()=>{if(!ready){close();report('未收到方向数据，仍可滑动转头',false)}},3300)
  }catch{close();report('体感未获准或不可用，请用右手滑动转头',false)}
 }
 return {toggle,update,rebase,close,get active(){return ready}}
}
