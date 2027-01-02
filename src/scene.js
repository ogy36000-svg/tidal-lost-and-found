import {river} from './river.js'
import * as T from 'three'
import {builder,PI,TAU,cos,sin,abs,rng,rnd,clamp,damp} from './geometry.js'
import {items,site,floor} from './map.js'
export function world(render,mobile){
 const {scene,unis}=render
 const make=builder(render),{batch,glow,shade}=make
 const rooms=[],hooks=[],solids=[],gates=[],keeps=[],response=[0,0,0,0,0,0]
 let G,B,box,ball,rod,label,face
 const tile=0xcde1d9,ink=0x154449,chrome=0xbae1d8,gold=0xffbd6b,walnut=0x733b28,linen=0xffe6b9,blue=0x407378
 const solid=(x,s,w,d)=>solids.push([x-w*.5,s-d*.5,x+w*.5,s+d*.5])
 function wall(x,y,s,w,h,d,col,k){box(x,y,s,w,h,d,col,k);solid(x,s,w,d)}
 function room(){G=new T.Group();rooms.push(G);scene.add(G);B=batch();({box,ball,rod,label,face}=B)}
 function end(){B.finish(G)}
 function partition(s,width,X,r,y,h,top,color,k,th=.32){
  for(let dir of [-1,1]){
   const w=width-dir*X-r
   if(w>0)wall(X+dir*(r+w/2),y+h/2,s,w,h,th,color,k)
  }
  box(X,y+(top+h)/2,s,2*r,h-top,th,color,k)
 }
 function arch(x,s,r,sill,top,depth){
  for(let i=0;i<28;i++){
   let a=PI*i/28,b=PI*(i+1)/28
   let x1=x+cos(a)*r,x2=x+cos(b)*r,y1=sill+sin(a)*r,y2=sill+sin(b)*r
   for(let t of [s-depth*.5,s+depth*.5]){
    face([[x1,y1,t],[x1,top,t],[x2,top,t],[x2,y2,t]],tile,1)
    rod(x1,y1,t,x2,y2,t,.048,0x73978f,5)
   }
   face([[x1,y1,s-depth/2],[x2,y2,s-depth/2],[x2,y2,s+depth/2],[x1,y1,s+depth/2]],0x94b4ae,1)
  }
 }
 function lamp(x,y,s,w,d){
  box(x,y+.045,s,w+.12,.13,d+.12,0x353e3d,5)
  box(x,y-.04,s,w,.033,d,0xd3fffa,9)
  glow(G,x,y-.14,s,w*1.46+1,.99,0xb1fffb,.44)
 }
 function door(x,s,r,base,sliding=false){
  let parts=[]
  for(let j of [-1,1]){
   let part=batch()
   let c=sliding?0x586e7e:0x577975
   part.box(-j*r*.5,1.55,0,r,3.1,.114,c,sliding?5:3)
   for(let side of [-1,1]){
    for(let y of [.78,2.23]){
     part.box(-j*r*.5,y,side*.067,r*.76,1.23,.055,sliding?0x304353:0x77938a,sliding?5:3)
     part.box(-j*r*.5,y,side*.099,r*.68,1.12,.026,sliding?0x143051:0x425e59,sliding?5:7)
    }
    part.box(-j*(r-.12),1.4,side*.085,.13,.32,.055,0x8a5628,5)
    part.ball(-j*(r-.12),1.42,side*.174,.087,.087,.09,gold,5)
   }
   box(x+j*(r+.052),base+1.57,s,.128,3.21,.39,sliding?chrome:walnut,sliding?5:3)
   let leaf=part.finish(G,x+j*r,base,s)
   parts.push({leaf,j})
  }
  box(x,base+3.16,s,r*2+.25,.15,.42,sliding?chrome:walnut,sliding?5:3)
  let gate={s,x,r,f:0,sliding,parts,active:false};gates.push(gate)
 }
 function stair(start,base,end,width){
  for(let i=0;i<10;i++){
   let y=base+(i+.5)*(end-base)*.1
   box(0,y-.108,start+.2+i*.4,width,.22,.407,0x9b9984,11)
   box(0,y,start+.021+i*.4,width,.026,.042,gold,5)
  }
 }
 // Pool. A narrow, piped entrance opens into a triple arcade.
 room()
 for(let j of [-1,1]){
  wall(2.21*j,1.6,-1.47,.4,4,7.34,tile,1)
  for(let y of [2.78,2.98])rod(j*1.83,y,-5,j*1.83,y,2,.073,0x4a645e,5)
  for(let s=-4.4;s<2;s+=1.6)box(j*1.87,2.86,s,.31,.42,.06,chrome,5)
 }
 wall(0,1.64,-5.1,4.45,4,.29,tile,1);box(0,3.5,-1.55,4.5,.21,7.1,0x9eb3a7,7)
 for(let s of [-3.7,.3])lamp(0,3.32,s,1.55,.24)
 partition(2,12,0,2,-.3,8.8,3.7,tile,1,.38)
 for(let j of [-1,1]){
  wall(12*j,3.9,12,.48,9,20,tile,1)
  for(let y of [6.8,7.1,7.4])rod(11.54*j,y,2,11.54*j,y,22,.12,chrome,5)
 }
 box(0,8.55,12,24.5,.4,20.5,0x8faba5,7)
 for(let s of [6.5,17]){
  box(0,8.28,s,6,.22,5.2,ink,5);box(0,8.14,s,5.78,.1,4.96,0xbef2ef,9)
  for(let x=-2;x<3;x++)box(x,8.07,s,.067,.07,5,0x618783,5)
  for(let t=-2;t<3;t++)box(0,8.068,s+t,5.82,.07,.064,0x618783,5)
  glow(G,0,7.91,s,13,9,0xbefffe,.48)
  for(let j of [-1,1])lamp(j*8,8.25,s,3,.4)
 }
 let id=1
 for(let s of [6.5,13.2,19.8]){
  for(let x of [-8.8,-3.55,3.55,8.8]){
   wall(x,4,s,1.45,8.8,1.46,tile,1)
   box(x,.12,s,1.52,.24,1.52,ink,1)
   box(x,5.55,s,1.76,.18,1.76,0x71918c,1)
   for(let j of [-1,1])label(x,2.4,s+j*.743,1.36,.89,String(id).padStart(2,'0'),0x133e3f)
   id++
  }
  arch(0,s,2.82,3.22,8.42,1.43)
  for(let j of [-1,1])arch(6.18*j,s,1.91,2.71,8.42,1.42)
 }
 for(let [x,s] of [[-2.36,5.2],[5.35,10.3],[-7.3,16.4],[2.2,18.6]]){
  for(let j of [-1,1]){
   let X=x+.33*j
   rod(X,-.2,s,X,1.04,s,.034,chrome,5)
   rod(X,-.2,s+.55,X,1.04,s+.55,.034,chrome,5)
   for(let i=0;i<10;i++){
    let a=PI*i*.1,b=a+PI*.1
    rod(X,1.04+sin(a)*.275,s+.275+cos(a)*.275,X,1.04+sin(b)*.275,s+.275+cos(b)*.275,.034,chrome,5)
   }
  }
  solid(x,s+.26,.75,.61)
 }
 partition(22,12,0,2,-.21,8.7,4.46,tile,1)
 box(0,4,21.81,3.3,.67,.12,ink,7);label(0,4.01,21.73,2.87,.61,'出口  ↑  EXIT',0xffecb9)
 for(let side of [-1,1])glow(G,1.55*side,2.5,21.88,3,4,0xffb970,.36)
 end()
 // Yesterday Inn. Recessed panels, handrails, brass fittings, lost luggage.
 room()
 stair(22,0,1.2,7.7)
 box(0,1.09,37,7.6,.218,22,0x603426,3)
 box(0,1.204,37,3.35,.013,22,0xaa493d,4)
 box(0,5.57,35,7.75,.3,26,0xd8b988,7)
 for(let j of [-1,1]){
  let x=j*3.79
  wall(x,2.77,35,.28,5.58,26,0xf9ce97,2)
  box(j*3.59,1.26,35,.15,2.48,26,walnut,3)
  for(let y of [1.27,2.42,2.54,5.19,5.34])box(3.5*j,y,35,.14,.09,26,y===2.54?gold:walnut,3)
  for(let s=22;s<48;s+=1.2)box(3.49*j,1.83,s,.06,1.12,.085,0xa76443,3)
  rod(j*1.96,1.06,22,j*1.96,2.29,26,.06,gold,5)
  for(let i=0;i<5;i++)rod(j*1.96,.3*i,22+i,j*1.96,1.04+.3*i,22+i,.028,gold,5)
  for(let i=0;i<5;i++){
   let s=27+i*4.8
   box(3.49*j,3.52,s,.31,.53,.19,walnut,5)
   ball(3.27*j,3.7,s,.144,.31,.144,linen,9)
   for(let y of [3.42,3.97])ball(3.27*j,y,s,.154,.06,.154,gold,5,0,0,0,true)
   glow(G,3.13*j,3.71,s,2.24,2.72,0xffae5e,.76)
   let Z=s+2.32
   if(Z>47.7)continue
   box(3.44*j,2.84,Z,.22,3.32,1.94,walnut,3)
   for(let y of [2,3.54]){
    box(3.31*j,y,Z,.09,1.33,1.61,0x9d5434,3)
    box(3.25*j,y,Z,.036,1.16,1.47,walnut,3)
   }
   ball(3.14*j,2.59,Z-.66,.087,.087,.087,gold,5)
   box(3.19*j,3.46,Z,.053,.27,.52,gold,5)
   label(3.154*j,3.46,Z,.59,.275,'3'+(10+i*2+(j+1)/2),0x351813,-j*PI*.5)
   solid(3.46*j,Z,.45,1.94)
  }
 }
 for(let s=27;s<48;s+=4.8){
  rod(0,5.45,s,0,4.88,s,.03,gold,5)
  ball(0,4.76,s,.32,.18,.32,linen,9)
  glow(G,0,4.59,s,3.22,2.81,0xffbe75,.65)
  box(0,5.29,s-1.14,7.35,.34,.23,walnut,3)
 }
 partition(36,3.8,-1.88,1.14,1.2,4.4,3.28,0xf1c69d,2,.38)
 for(let j of [-1,1])box(-1.88+j*1.18,2.86,36,.14,3.4,.59,walnut,3)
 box(-1.88,4.49,36,2.55,.16,.58,walnut,3)
 for(let i=0;i<5;i++){
  let x=.08+i*.53,s=34.91+(i%2)*.23,h=1.12-i*.098
  wall(x,1.22+h/2,s,.45,h,.76,i%2?0xa15924:0x652920,3)
  for(let t of [-.22,.22])box(x,1.22+h/2,s+t,.468,h+.025,.06,gold,5)
  rod(x,1.32+h,s-.11,x,1.32+h,s+.11,.044,walnut,3)
  shade(G,x,1.216,s,1.44,2.36)
 }
 box(.92,3.55,35.72,2.4,1.17,.16,walnut,3)
 box(.92,3.55,35.62,2.27,1.05,.055,0x213c36,7)
 label(.92,3.6,35.582,2.05,.64,'←  3 3 2',linen)
 partition(48,9,1.95,1.31,1.18,7.31,3.15,0xebd9b7,2,.34)
 door(1.95,48,1.31,1.2)
 end()
 // School. Grass and suspended desks share the same geometry as the rest of the world.
 room()
 box(0,1.08,60.5,18,.23,25,0x657329,7)
 box(0,8.32,60.5,18.3,.28,25,0xffeabc,7)
 wall(9,4.61,60.5,.27,7.3,25,linen,7)
 wall(-9.24,4.67,60.5,.31,7.3,25,0xffebad,9)
 for(let i=0;i<6;i++){
  let s=51+i*4
  for(let y of [1.56,8.03])box(-9,y,s,.34,1.16,4.1,linen,7)
  for(let t of [-1.9,0,1.9])box(-8.88,4.8,s+t,.33,6.4,t===0?.105:.37,0xdcc499,3)
  box(-8.84,4.45,s,.24,.15,3.8,0xe4c499,3)
  box(-8.81,1.92,s,.61,.14,4,0xdfceac,7)
  box(0,7.9,s+1.95,18,.65,.3,0xe2c49d,7)
  glow(G,-8.35,4.92,s,8,9,0xffdfa1,.46)
 }
 box(-8.91,4.64,48.57,.35,7.2,1.33,linen,7)
 for(let x of [-4,4])for(let s of [53,61,69]){
  for(let i of [-1,1])rod(x+i*1.06,8.1,s,x+i*1.06,6.78,s,.017,ink,5)
  box(x,6.74,s,2.44,.12,.38,0xcbb590,5)
  rod(x-1.15,6.62,s,x+1.15,6.62,s,.053,linen,8)
 }
 partition(73,9,-1.6,1.24,1.16,7.2,3.17,0xf7ddb3,7)
 door(-1.6,73,1.24,1.2)
 box(3.86,3.73,72.68,6.65,2.91,.26,walnut,3)
 box(3.86,3.73,72.518,6.41,2.72,.102,0x1f4640,7)
 label(3.86,4.02,72.43,3.88,1.13,'JULY    32',0xf3e5bc,0,'italic 78px Georgia')
 label(3.86,3.19,72.43,3.11,.53,'剩 余 暑 假    ∞',0xeaddae)
 function seat(b,x,y,s){
  b.box(x,y+.49,s,.51,.064,.49,0xc37943,3)
  for(let j of [-1,1]){
   b.rod(x+j*.204,y,s+.23,x+j*.204,y+.5,s+.19,.024,0x515448,5)
   b.rod(x+j*.215,y,s-.232,x+j*.215,y+1.06,s-.24,.024,0x515448,5)
  }
  b.box(x,y+.92,s-.237,.54,.227,.061,0xe4a162,3)
 }
 for(let x of [-5.58,-3.32,3.64,6.06])for(let s of [53,56,59.8,63.2,67.1]){
  if(rnd()<.13)continue
  box(x,2.01,s,1.41,.102,.69,0xe4a86a,3)
  box(x,1.87,s,1.25,.2,.55,0xb5824a,3)
  for(let j of [-1,1])for(let u of [-1,1])rod(x+j*.57,1.2,s+u*.245,x+j*.57,1.95,s+u*.245,.036,0x617575,5)
  seat(B,x,1.2,s-.69)
  solid(x,s-.35,1.45,1.49);shade(G,x,1.203,s,3.55,3.66)
  if(rnd()<.6)box(x,2.072,s,.44,.028,.32,0xffeed4,0,rng(-.6,.6))
 }
 for(let i=0;i<13;i++){
  let b=batch();seat(b,0,0,0)
  let x=rng(-6.7,6.4),s=rng(54,70.1),y=rng(4.4,6.4)
  let mesh=b.finish(G,x,y,s)
  mesh.rotation.z=rng(-1.7,1.7);mesh.rotation.x=rng(-1.1,1.1)
  hooks.push((t,p)=>{mesh.position.y=y+.29*sin(.62*t+i)+.38*p.burst;mesh.rotation.y=i+t*.146+PI*response[2];mesh.position.z=-s-3.9*(1-clamp((p.s-44)/7));mesh.position.x=x*(1-.26*response[2]);mesh.position.y+=.57*response[2]*sin(i*3.7)})
 }
 // An analogue monitor on a wheeled stand, showing the date that never existed.
 wall(-1.75,1.7,56.52,1.39,.95,.69,walnut,3)
 box(-1.75,2.58,56.52,1.26,.91,.75,0xe5a653,3)
 box(-1.845,2.58,56.115,.91,.71,.133,0x47413b,5)
 ball(-1.845,2.58,56.04,.407,.306,.083,0xc2e7dc,13)
 for(let j of [-1,1]){
  rod(-1.7,2.977,56.52,-1.7+.49*j,3.64,56.52,.011,chrome,5)
  rod(-1.25,2.6+.14*j,56.03,-1.25,2.6+.14*j,56.145,.067,walnut,5)
 }
 glow(G,-1.83,2.58,55.88,1.9,1.65,0xc4ffe7,.37)
 // Individual wind-bent blades and flower heads.
 const grass=batch()
 for(let i=0;i<(mobile?17200:33500);i++){
  let x=rng(-8.88,8.84),s=rng(48.2,72.92)
  let track=clamp(.4*abs(x-1.65*cos((s-48)*.116)),.2,1)
  let h=rng(.13,.48)*track,w=rng(.015,.06),a=rng(0,PI)
  let c=[0x719132,0x9da844,0x4a741f,0x829d38,0x47621e,0xb0b646][i%6]
  grass.face([[x-cos(a)*w,1.19,s-sin(a)*w],[x+cos(a)*w,1.19,s+sin(a)*w],[x+sin(a)*h*.56,1.2+h,s+.05]],c,10,[[0,0],[1,0],[.5,1]],[0,1,0])
 }
 for(let i=0;i<(mobile?470:830);i++){
  let x=rng(-8.72,8.76),s=rng(48.6,72.76),h=1.21+rng(.18,.55),w=rng(.036,.072),c=i%6===0?0xf67125:0xfff7d3
  for(let t=0;t<5;t++){
   let a=t*TAU/5
   grass.face([[x,h,s],[x+w*cos(a-.48),h+w*.54,s+w*sin(a-.48)],[x+w*cos(a+.48),h+w*.55,s+w*sin(a+.48)]],c,10,[[0,1],[1,1],[1,1]],[0,1,0])
  }
  grass.face([[x-.012,1.2,s],[x+.012,1.2,s],[x,h,s]],0x729733,10,[[0,0],[1,0],[.5,1]])
 }
 grass.finish(G)
 end()
 // The flooded line. A long platform beside a train and an aquarium.
 room()
 box(0,5.24,91.5,14,.33,37,0x425963,7)
 for(let j of [-1,1]){
  wall(j*3.96,2.42,76.5,.34,5.6,7.6,0x6eacaa,1)
  rod(3.63*j,2.21,74,3.63*j,1,78,.061,walnut,3)
 }
 box(0,1.1,73.5,7.88,.2,1,0x949485,11)
 stair(74,1.2,0,7.93)
 box(0,-.117,94,14,.233,32,0x6d8690,11)
 partition(80,7,0,2.12,-.2,5.41,4.22,0x8dadb0,1)
 for(let s of [75,79,85,91,97,103,108])lamp(0,4.94,s,2.43,.26)
 wall(-6.17,2.37,95,.38,5.38,30,0x123c5c,13)
 solid(-3.96,95,.16,30)
 for(let i=0;i<=6;i++){
  let s=80+5*i
  box(-3.91,2.48,s,.36,5.32,.28,0x213238,5)
  if(i===6)continue
  box(-3.99,.16,s+2.5,.42,.32,5,0x364748,5)
  box(-3.99,4.93,s+2.5,.44,.42,5,0x364748,5)
  if(i%2===0){
   solid(-2.9,s+2.5,.88,2.84)
   for(let z of [s+1.47,s+3.53]){
    box(-2.91,.3,z,.09,.61,.091,chrome,5)
    box(-2.91,.05,z,.72,.1,.14,chrome,5)
   }
   box(-2.91,.43,s+2.5,.41,.13,2.76,0x163641,5)
   for(let j=-1;j<2;j++){
    box(-2.82,.59,s+2.5+j*.91,.9,.17,.869,0xe08031,3)
    box(-3.16,1.04,s+2.5+j*.91,.17,.84,.869,0xf18b39,3)
   }
  }
 }
 wall(4.77,2.34,95,1.5,4.9,30,0x253e56,5)
 for(let y of [.67,.89,3.23])box(3.981,y,95,.052,.126,30,0xf36427,7)
 box(2.92,.005,95,.34,.018,30,0xf8b133,7)
 let train=batch();train.box(4.03,2.34,95,.08,4.9,30,0xa3bbc1,5)
 let trainGlows=[]
 for(let i=0;i<15;i++){
  let s=81+2*i
  train.box(3.97,2.084,s,.12,1.69,1.63,0x1b272e,5)
  train.box(3.9,2.084,s,.07,1.481,1.432,0xe79755,13)
  train.box(3.845,2.084,s,.055,1.481,.052,0x2c3f46,5)
  trainGlows.push(glow(G,3.71,2.02,s,3.6,2.97,0xff964f,.25))
  if(i%4===2){
   train.box(3.75,1.85,s,.25,3.7,2.26,0x697986,5)
   for(let j of [-1,1])train.box(3.6,2.24,s+j*.57,.06,1.614,.812,0x172433,5)
   train.box(3.59,1.87,s,.035,3.72,.064,ink,5)
  }
 }
 let trainBody=train.finish(G)
 const trainMaterial=new T.ShaderMaterial({vertexShader:render.material.vertexShader,fragmentShader:render.material.fragmentShader,side:T.DoubleSide})
 trainMaterial.uniforms=unis
 trainMaterial.fragmentShader=trainMaterial.fragmentShader.replace('void main(){','void main(){ if(P.z < -109.96) discard;')
 trainBody.material=trainMaterial
 hooks.push(t=>{
  let f=response[3]
  trainBody.position.z=-31*f*f
  trainGlows.forEach((a,i)=>{a.position.z=-81-2*i-31*f*f;a.visible=a.position.z>-109.9})
 })
  for(let s of [83,99,106]){
  box(0,3.69,s,3.32,.72,.18,0x162732,5)
  for(let x of [-1,1])rod(x,3.8,s,x,5.22,s,.045,chrome,5)
  label(0,3.68,s-.101,2.92,.72,'04    归 航   ↑',0xffce83)
 }
 for(let i=0;i<12;i++){
  let b=batch(),s=rng(80.85,109),y=rng(1.49,3.7),w=rng(.29,.76),x=i%4===0?rng(-2.3,1.72):-5.21
  if(x>-4)y=3.62
  const c=i%3===0?0xcbbfff:0x79dffa
  let dome=new T.SphereGeometry(w,28,12,0,TAU,0,1.68)
  b.geo(dome,0,0,0,1,.83,1,c,12)
  for(let j=0;j<16;j++){
   let a=TAU*j/16,ox=w*.82*cos(a),oz=w*.82*sin(a)
   b.ball(ox,0,oz,w*.15,.118,w*.15,c,12,0,0,0,true)
   let len=rng(.89,2.14)*w
   for(let k=0;k<9;k++){
    let p=k/9,q=(k+1)/9
    b.rod(ox+.08*sin(a+8*p),-len*p,oz,ox+.08*sin(a+8*q),-len*q,oz,.012*(1.-p*.6),c,12)
   }
  }
  let bell=b.finish(G,x,y,s)
  glow(bell,0,.02,0,5*w,4*w,c,.42)
  hooks.push(t=>{bell.position.y=y+.24*sin(1.29*t+i);bell.rotation.z=.19*sin(.57*t+i);bell.scale.setScalar(1+.054*sin(t*2.6+i))})
 }
 partition(110,7,0,1.86,-.12,5.5,3.24,blue,11)
 door(0,110,1.86,0,true)
 end()
 // Evening pier
 room()
 for(let j of [-1,1]){
  solid(j*2.51,125, .53,30.6)
  for(let i=0;i<=10;i++){
   let s=110+3*i
   box(2.27*j,.16,s,.216,1.77,.23,walnut,3)
   if(i%2===1){
    box(2.27*j,1.14,s,.188,.29,.184,0xffbb5e,9)
    glow(G,2.27*j,1.18,s,2,1.86,0xff9952,.78)
   }
   if(i===10)continue
   for(let k=0;k<10;k++)rod(2.26*j,.872-.26*sin(k*PI*.1),s+k*.3,2.26*j,.872-.26*sin((k+1)*PI*.1),s+(k+1)*.3,.024,0xcda77f,3)
  }
 }
 for(let i=0;i<100;i++){
  box(0,-.093,110.15+.3*i,4.53,.175,.29,[0xb58168,0xa17862,0xb1886e][i%3],3)
  for(let j of [-1,1])ball(2.01*j,-.002,110.15+.3*i,.024,.01,.024,ink,5,0,0,0,true)
 }
 // The concrete bridge continues at the end of the pier.
 for(let j=0;j<23;j++){
  let a=PI*(.008+.984*j/22),r=rng(151,178)
  ball(r*cos(a),-7,143+r*sin(a),rng(12,36),rng(8,20),rng(12,33),0x56476d,7,0,0,0,true)
 }
 for(let i=0;i<60;i++){
  let x=i%2?rng(8,16):rng(-22,-18),s=rng(139,150)
  ball(x,-1.13,s,rng(2,5),rng(1.33,3.1),rng(2,5),0x443746,7,0,0,0,true)
 }
 const lx=10.71,lz=148
 for(let k=0;k<6;k++)B.geo(new T.CylinderGeometry(2.69-.223*k,2.914-.223*k,2.7,32),lx,2.59+k*2.7,lz,1,1,1,k%2?0xe25139:0xfadbb6,7)
 for(let y of [17.51,20.55])rod(lx,y-.19,lz,lx,y+.19,lz,2.42,0x322c35,5)
 for(let i=0;i<12;i++){
  let x=lx+1.46*cos(i*PI/6),s=lz+1.46*sin(i*PI/6)
  rod(x,17.4,s,x,20.6,s,.094,ink,5)
 }
 B.geo(new T.ConeGeometry(2.32,2.23,32),lx,21.69,lz,1,1,1,0x742e30,3)
 ball(lx,19,lz,.78,.93,.78,0xffd19a,9)
 glow(G,lx,19,lz-1.41,12,11,0xffd59c,.89)
 let beacon=glow(G,lx,19,lz-1.47,38,1.82,0xffdd9c,.67)
 hooks.push(t=>beacon.material.opacity=.17+.49*response[4]+.7*Math.pow(.5+.5*cos(t*1.29),9))
 for(let i=0;i<44;i++){
  let b=batch(),x=(i%2?1:-1)*rng(3,31),s=rng(116,160),y=rng(.23,14)
  fold(b,0,0,0,i%4?0xffeaca:0xffae92,true)
  const boat=b.finish(G,x,y,s);boat.rotation.y=i;boat.scale.setScalar(rng(1,3))
  hooks.push(t=>{boat.position.y=y+.36*sin(t*.76+i);boat.rotation.z=.17*sin(t*.66+i);boat.rotation.y=i+t*.12+response[4]*PI;boat.position.z=-s-response[4]*19;boat.position.x=x*(1-response[4]*.57)})
 }
 end()
 room()
 river({B,G,batch,glow,solid,arch,hooks,wall})
 end()
 // Landmarks and recoverable objects
 function fold(b,x,y,s,c,boat=false){
  for(let j of [-1,1]){
   if(boat){
    b.face([[-.46,0,0],[.46,0,0],[.27,-.17,j*.134],[-.27,-.17,j*.134]],c,7)
    b.face([[0,.26,0],[.287,-.145,j*.118],[-.287,-.145,j*.118]],c,7)
   }else{
    b.face([[0,0,.48],[.06*j,-.17,-.286],[0,0,-.19]],c,7)
    b.face([[0,0,.48],[.36*j,.052,-.26],[.06*j,-.17,-.286]],c,7)
   }
  }
 }
 for(let i=0;i<items.length;i++){
  let b=batch(),[x,y,s]=items[i],g=rooms[i],red=0xff3920
  if(i===0){
   b.ball(0,0,0,.34,.45,.337,0xff260f,14)
   b.ball(0,-.457,0,.036,.059,.042,red,7)
   b.ball(-.14,.2,-.249,.047,.085,.022,0xffd7b1,8,0,-.48,.4)
   for(let k=0;k<16;k++)b.rod(.064*sin(k*.5),-.49-.069*k,0,.064*sin((k+1)*.5),-.559-.069*k,0,.007,linen,7)
  }
  if(i===1){
   let table=batch()
   table.box(0,-.886,0,.73,1.12,.74,walnut,3)
   table.box(0,-.31,0,.88,.085,.85,linen,3)
   table.finish(g,x,y,s);solid(x,s,.77,.75)
   b.rod(0,0,-.096,0,0,.096,.267,red,7)
   b.rod(0,0,-.11,0,0,-.095,.224,linen,7)
   for(let j of [-1,1]){
    b.ball(j*.166,.216,0,.121,.083,.106,gold,5)
    b.rod(j*.16,-.161,0,j*.22,-.29,0,.025,gold,5)
   }
   for(let j=0;j<12;j++)b.rod(.171*sin(j*PI/6),.171*cos(j*PI/6),-.126,.202*sin(j*PI/6),.202*cos(j*PI/6),-.126,.009,ink)
   b.rod(0,0,-.13,0,.156,-.13,.014,ink);b.rod(0,0,-.133,.123,-.027,-.133,.013,ink)
  }
  if(i===2)fold(b,0,0,0,red)
  if(i===3){
   b.rod(-.31,.05,0,.31,.05,0,.054,red,7)
   for(let j of [-1,1]){
    b.rod(j*.27,.05,0,j*.34,-.083,0,.088,red,7)
    b.ball(j*.348,-.117,0,.121,.078,.127,red,7)
   }
  }
  if(i===4)fold(b,0,0,0,red,true)
  if(i===5){
   b.box(0,0,0,.74,.47,.12,0xe32715,7)
   b.box(0,.04,-.066,.68,.27,.026,linen,7)
   b.box(0,.045,-.086,.52,.132,.02,ink,7)
   for(let j of [-1,1]){
    b.rod(.18*j,.051,-.094,.18*j,.051,-.11,.061,linen,7)
    b.rod(.18*j,.051,-.11,.18*j,.051,-.119,.034,ink,5)
   }
  }
  const mesh=b.finish(g,x,y,s)
  const shine=glow(g,x,y,s-.14,1.74,1.92,0xff7e39,.37)
  keeps.push({mesh,shine,f:0})
 }
 // Only the player who chooses a fear level can see the following anomalies.
 const omens=[]
 function omen(n,b,x,y,s,index){
  let o=b.finish(rooms[n],x,y,s);o.visible=false
  omens.push({o,n,x,y,s,index})
 }
 // A shoal of wet tethers drawn up from the tile bed.
 for(let i=0;i<17;i++){
  let b=batch(),x=rng(-6.7,6.7),s=rng(13.4,20.6)
  b.ball(0,0,0,.28,.37,.28,0x400607,14)
  for(let k=0;k<9;k++)b.rod(.16*sin(k),k*-.32,0,.16*sin(k+1),(k+1)*-.32,0,.016,0x201011,7)
  omen(0,b,x,0,s,i)
 }
 for(let i=0;i<9;i++){
  let b=batch()
  b.rod(0,0,0,0,.87,0,.031,0x200502,5);b.ball(0,.88,0,.046,.061,.051,0xff5126,9)
  b.rod(0,0,0,.56,.08,0,.048,0x28110f,5)
  omen(1,b,(i%3-1)*1.77,3.42,33.75+(i/3|0)*3.1,i)
 }
 // Still, empty uniforms above the seats and in passing train windows.
 for(let n of [2,3])for(let i=0;i<12;i++){
  let b=batch()
  b.ball(0,0,0,.149,.223,.161,0x030408,8,0,0,.17)
  b.ball(0,-.46,0,.332,.402,.161,0x050807,8)
  for(let j of [-1,1])b.ball(.058*j,.002,-.15,.018,.009,.017,0xffbb79,9)
  omen(n,b,n===2?[-5.58,-3.32,3.64,6.06][i%4]:3.71,n===2?2.56:2.26,n===2?[59.1,62.5,66.4][i/4|0]:85+i*2,i)
 }
 // Channel markers rise from the water like ribs.
 for(let i=0;i<18;i++){
  let b=batch(),side=i%2?1:-1
  for(let k=0;k<9;k++)b.rod(-side*k*k*.041,k*1.34,0,-side*(k+1)**2*.041,(k+1)*1.34,0,.23-.019*k,0x242a28,7)
  omen(4,b,side*(5.7+.14*i),0,125+i*1.36,i)
 }
 let dust=new T.BufferGeometry(),dots=[]
 for(let i=0;i<(mobile?1300:3500);i++)dots.push(rng(-8,8),rng(.1,7.6),-rng(0,138))
 dust.setAttribute('position',new T.Float32BufferAttribute(dots,3))
 let motes=new T.Points(dust,new T.PointsMaterial({map:make.soft,color:0xfdfaca,size:.066,transparent:true,depthWrite:false,opacity:.69,blending:T.AdditiveBlending}))
 scene.add(motes)
 function update(t,p,dt,trigger){
  motes.position.set(.4*sin(t*.31),.32*cos(t*.29),.22*sin(t*.4))
  let i=site(p.s)
  rooms.forEach((g,n)=>{g.visible=abs(i-n)<=1 || n===5&&p.s>99})
  for(let n=0;n<6;n++)response[n]=p.found.includes(n)?Math.min(1,response[n]+dt/[1,1,2.8,6,5,2.6][n]):0
  hooks.forEach(fn=>fn(t,p))
  for(let {o,n,x,y,s,index:k} of omens){
   let awake=p.level>=2&&p.found.includes(n)&&Math.abs(p.s-s)<26
   o.visible=awake
   if(!awake)continue
   let u=response[n]
   if(n===0)o.position.y=-1.1+(2.12+k*.173)*u+.28*sin(t+k)
   if(n===1){o.rotation.z=10*u+t*(2+k*.56);o.scale.setScalar(Math.min(u*3,1))}
   if(n===2)o.position.y=y-1.43+1.43*clamp(u*3.6-k*.19)
   if(n===3){o.position.z=-s-31*u*u;o.rotation.y=-PI/2;o.visible=o.position.z>-109.9}
   if(n===4)o.position.y=-14+13.56*clamp(u*2-k*.058)
  }
  for(let g of gates){
   let d=Math.hypot(g.s-p.s,g.x-p.x),should=d<(g.active?5.6:4.6)
   if(should!==g.active){if(should)trigger(g);g.active=should}
   g.f=damp(g.f,should?1:0,should?5:2,dt)
   for(let {leaf,j} of g.parts){
    if(g.sliding)leaf.position.x=g.x+j*g.r*(1+g.f)
    else leaf.rotation.y=-j*g.f*1.54
   }
  }
  keeps.forEach((item,i)=>{
   const {mesh,shine}=item,[x,y,s]=items[i]
   const found=p.found.includes(i)
   item.f=found?clamp(item.f+dt*2.3):0
   let f=item.f
   mesh.visible=shine.visible=f<1
   if(f>=1)return
   const Y=y+.084*sin(t*1.5+i)+f*.57
   mesh.position.set(x+(p.x-x)*f*.75,Y,-s+(s-p.s)*f*.75)
   mesh.rotation.y=(i===1?.28*sin(t):.63*sin(t*.72+i))+f*5
   mesh.rotation.z=.12*sin(t*.99+i)
   mesh.scale.setScalar(1-f*f)
   shine.position.y=Y;shine.material.opacity=(1-f)*(.31+.15*sin(t*2.22))
  })
 }
 return {solids,update,make,rooms,keeps,gates}
}
