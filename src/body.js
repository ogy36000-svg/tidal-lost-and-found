import * as T from 'three'
import {clamp,cos,sin,PI} from './geometry.js'
import {floor} from './map.js'
// Local player model. The independent viewmodel pass keeps the lamp out of the wall.
export function playerBody(render,{batch,glow}){
 const {cam,scene,arms}=render
 let group=new T.Group();scene.add(group)
 const legs=[],indigo=0x243345,black=0x12181c,steel=0x63747b
 for(let j of [-1,1]){
  let b=batch()
  b.ball(0,.56,0,.109,.43,.114,indigo,7)
  b.rod(0,.53,0,0,.18,0,.086,indigo,7)
  b.rod(0,.23,0,0,.068,0,.092,black,7)
  b.ball(0,.1,.079,.104,.09,.187,0x382b24,7)
  b.ball(0,.041,.08,.112,.041,.199,black,7)
  for(let t=0;t<4;t++)b.rod(-.047,.179-.006*t,.072+t*.024,.047,.179-.006*t,.072+t*.024,.007,0xcebd8c,3)
  legs.push({j,mesh:b.finish(group,j*.134,0,0)})
 }
 let b=batch()
 // Ribbed diving torch held underhand by a neoprene glove.
 b.rod(0,0,0,0,0,.255,.04,black,5)
 for(let i=0;i<14;i++)b.rod(0,0,i*.013,0,0,i*.013+.006,.041,0x394144,5)
 b.rod(0,0,.19,0,0,.236,.051,0x996c3e,5)
 b.rod(0,0,.23,0,0,.348,.066,0x17282d,5)
 for(let s of [.238,.266,.307,.331])b.rod(0,0,s,0,0,s+.007,.068,steel,5)
 b.rod(0,0,.347,0,0,.36,.069,0xffebbc,8)
 b.rod(0,.039,.177,0,.05,.177,.016,0xbd532b,3)
 const floorTorch=b.finish(scene)
 floorTorch.visible=false
 const lens=glow(floorTorch,0,.013,.38,.89,.95,0xffec98,.87)
 b=batch()
 b.ball(.056,-.031,.093,.042,.067,.095,black,7,-.26,.1,.14)
 b.rod(.085,-.076,.035,.208,-.21,-.13,.072,indigo,7)
 b.rod(.068,-.061,.041,.103,-.098,.012,.079,0x15242f,7)
 b.rod(.09,-.085,.025,.1,-.095,.014,.082,0xe37b31,3)
 for(let i=0;i<4;i++){
  let s=.045+.031*i
  b.ball(.001,-.043,s,.063,.022,.019,0x1a2223,7,0,0,-.06)
  b.ball(-.045,-.024,s,.019,.029,.019,0x212628,7,0,0,.44)
 }
 b.ball(.035,.025,.105,.024,.031,.059,0x1e2726,7,-.18,-.46,-.05)
 let torch=b.finish(arms)
 const matte=new T.ShaderMaterial({vertexShader:render.material.vertexShader,fragmentShader:render.material.fragmentShader,side:T.DoubleSide})
 matte.uniforms=render.unis
 matte.fragmentShader=matte.fragmentShader.replace('float beam=flash*','float beam=.037*')
 torch.material=matte
 const barrel=new T.Mesh(floorTorch.geometry,matte)
 torch.add(barrel)
 const local=new T.Vector3()
 function pose(p,walk,speed,jumpY,power,lean,t){
  group.position.set(p.x,floor(p.s)+jumpY,-p.s)
  group.rotation.y=p.yaw
  group.visible=p.pitch<-.64
  let motion=clamp(speed*.42)
  for(let {j,mesh} of legs){
   mesh.position.z=-.126-j*sin(walk)*.22*motion
   mesh.position.y=Math.max(0,j*cos(walk))*.123*motion
   mesh.rotation.x=j*sin(walk)*.17*motion
  }
  floorTorch.visible=!!p.lost
  if(p.lost){
   const a=p.lost,k=clamp(a.age/.46),h=1.19*(1-k*k)+.084+Math.max(0,.15*sin((a.age-.46)*16))*clamp((.79-a.age)*4)*+(k>=1)
   floorTorch.position.set(a.X+(a.x-a.X)*k,floor(a.s)+h,-a.S-(a.s-a.S)*k)
   floorTorch.rotation.set((1-k)*PI,1.09*k-a.yaw,.56*k)
   lens.material.opacity=.61+.24*sin(6*t)
   render.unis.lostLamp.value.copy(floorTorch.position)
  }else render.unis.lostLamp.value.y=-99
  let scale=clamp(cam.aspect,.64,1)
  torch.visible=!p.lost&&!p.attack&&power>.018
  if(!torch.visible)return
  local.set(.25*scale+lean*.39,-.197-.4*(1-power)+cos(walk*2)*motion*.009+.003*sin(t*1.9),-.338)
  torch.position.copy(local.applyQuaternion(cam.quaternion)).add(cam.position)
  torch.quaternion.copy(cam.quaternion);torch.rotateY(.228+lean*.35);torch.rotateX(.085-.012*speed)
 }
 return pose
}
