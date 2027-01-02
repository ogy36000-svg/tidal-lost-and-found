import * as T from 'three'
import {PI,TAU,sin,cos,rng,clamp} from './geometry.js'

// The fleshy side of every hinged lobe faces the optical axis when opening.
export function bloom(head,{batch,glow}){
 const red=0x7d1821,marrow=0xb25040,ivory=0xeccc94,black=0x080204
 const lobes=[],rings=[]
 function fang(b,x,y,z,X,Y,Z,size,c){
  let v=new T.Vector3(X-x,Y-y,z-Z)
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize())
  b.geo(tooth,(x+X)/2,(y+Y)/2,(z+Z)/2,size,v.length(),size,c,17,0,0,0,q)
 }
 const tooth=new T.ConeGeometry(1,1,6)
 let b=batch()
 b.ball(0,0,.09,.384,.383,.276,black,18)
 b.ball(0,0,-.177,.113,.131,.025,0x250608,18)
 b.ball(0,0,-.204,.072,.086,.008,0x030102,18)
 b.finish(head)
 // A throat with nested, independently contracting rows of hooked teeth.
 for(let row=0;row<3;row++){
  let b=batch(),radius=.142+row*.085,total=18+row*7
  b.geo(new T.TorusGeometry(radius,.036,8,44),0,0,0,1,1,1,row===2?red:0x4c0c11,16)
  for(let i=0;i<total;i++){
   let a=i*TAU/total,r=radius-.01,L=rng(.045,.13)
   fang(b,r*cos(a),r*sin(a),-.024,(r-L*.61)*cos(a+.14),(r-L*.61)*sin(a+.14),-L,rng(.012,.027),row===0?0xbc8058:ivory)
  }
  rings.push(b.finish(head,0,0,-.208-row*.045))
 }
 for(let i=0;i<7;i++){
  let b=batch(),a=TAU*i/7,len=i%3===0?.556:.466
  const pt=(u,v,skin=0)=>{
   const width=(.139+.138*sin(v*PI))*(1-.95*v**4)
   return [u*width,v*len,-.094*sin(v*PI)+.099*v*v+.071*u*u+skin+.009*sin(14.*v+3.*u+i)]
  }
  for(let k=0;k<10;k++){
   const v=k*.1,V=v+.1
   for(let j=-4;j<4;j++){
    let u=j/4,U=u+.25
    b.face([pt(u,v),pt(U,v),pt(U,V),pt(u,V)],j===-1||j===0?0x621019:j%2?0xa03831:0x912127,16)
    b.face([pt(u,v,.052),pt(U,v,.052),pt(U,V,.052),pt(u,V,.052)],0x282d25,15)
   }
   for(let sign of [-1,1]){
    b.face([pt(sign,v),pt(sign,V),pt(sign,V,.052),pt(sign,v,.052)],marrow,16)
    b.rod(...pt(sign,v,-.008),...pt(sign,V,-.008),.016,0xe78864,16)
    let [x,y,z]=pt(sign*.885,v,-.018)
    fang(b,x,y,z,x*.61,y-rng(.014,.068),z-rng(.038,.108),.017,ivory)
    if(k%2===0){
     b.rod(...pt(sign*.13,v,-.016),...pt(sign*.74,V,-.016),.006,0xca6350,16)
     b.ball(...pt(sign*.63,v,-.014),.016,.031,.019,0xd87b55,16,0,0,0,true)
    }
   }
   b.rod(...pt(0,v,.052),...pt(0,V,.052),.025,0x21271e,16)
  }
  fang(b,0,len,.099,0,len+.12,-.014,.041,ivory)
  const petal=b.finish(head,-.308*sin(a),.308*cos(a),-.278)
  petal.rotation.order='ZXY';petal.rotation.z=a
  lobes.push(petal)
 }
 tooth.dispose()
 const throat=glow(head,0,0,-.244,.56,.56,0xe0341b,.29)
 return (t,open,recoil,chew)=>{
  for(let [i,o] of lobes.entries()){
   o.rotation.x=1.03-1.38*open+.096*sin(3*t+i)+.31*recoil+.46*chew
   o.rotation.y=.099*sin(t*4.1+i)
  }
  rings.forEach((o,i)=>{
   o.rotation.z=.18*sin(3.46*t+i)+open*(i-1)*.44
   o.scale.setScalar((.82+.24*open+.045*sin(6*t+i))*(1-.28*chew))
  })
  throat.material.opacity=.16+.24*open
 }
}

export function smoke(scene,soft){
 const group=new T.Group();scene.add(group)
 const steam=[]
 for(let j=0;j<42;j++){
  const spark=j<15
  let o=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,color:spark?0xff8837:0xdadad3,blending:spark?T.AdditiveBlending:T.NormalBlending}))
  group.add(o);steam.push({o,spark,offset:rng(0,1),speed:rng(.8,1.41),a:rng(0,TAU),h:rng(.8,2.31)})
 }
 group.visible=false
 return (t,p,npc)=>{
  group.visible=p.burning>.018
  if(!group.visible)return
  group.position.copy(npc.position)
  for(let {o,a,spark,speed,offset,h} of steam){
   let u=(t*speed+offset)%1,rad=.39+u*.47
   o.position.set(rad*sin(a+u),h+u*(spark?1.25:2.42),rad*cos(a-u))
   o.material.opacity=p.burning*sin(PI*u)*(spark?1:.42)
   o.material.rotation=t*speed+a
   if(spark)o.scale.set(.052,.189,1)
   else o.scale.setScalar(.27+u*1.45)
  }
 }
}
