import * as T from 'three'
export const {PI,sin,cos,abs,sqrt}=Math
export const TAU=PI*2
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const mix=(a,b,t)=>a+(b-a)*t
export const damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt))
let seed=3156
export function rnd(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
export const rng=(a,b)=>mix(a,b,rnd())
const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,22,14),low=new T.SphereGeometry(1,9,6)
const line=new T.CylinderGeometry(1,1,1,9)
const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),a=new T.Vector3(),n=new T.Vector3(),up=new T.Vector3(0,1,0)
const cCache=new Map()
function rgb(c){
 if(!cCache.has(c))cCache.set(c,[(c>>16)/255,((c>>8)&255)/255,(c&255)/255])
 return cCache.get(c)
}
// Convention in the map: east, height, distance along the tracks. Local Z points back to the entrance.
export function builder({material,unis}){
 let atlas=document.createElement('canvas');atlas.width=2048;atlas.height=1024
 let ctx=atlas.getContext('2d'),indices=new Map()
 unis.letters.value=new T.CanvasTexture(atlas)
 const spriteCanvas=document.createElement('canvas');spriteCanvas.width=spriteCanvas.height=128
 let g=spriteCanvas.getContext('2d'),rad=g.createRadialGradient(64,64,0,64,64,64)
 for(const [a,b] of [[0,.9],[.09,.6],[.24,.255],[.55,.072],[1,0]])rad.addColorStop(a,'rgba(255,255,255,'+b+')')
 g.fillStyle=rad;g.fillRect(0,0,128,128)
 const soft=new T.CanvasTexture(spriteCanvas)
 function glow(parent,x,y,s,width,height,col,alpha,shadow=false){
  const a=new T.Sprite(new T.SpriteMaterial({map:soft,color:col,opacity:alpha,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  a.scale.set(width,height,1);a.position.set(x,y,-s);parent.add(a);return a
 }
 function shade(parent,x,y,s,w,d,alpha=.9){
  const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:soft,transparent:true,opacity:alpha,color:0x050200,depthWrite:false}))
  o.rotation.x=-Math.PI*.5;o.position.set(x,y,-s);parent.add(o);return o
 }
 function batch(){
  let pos=[],norm=[],tint=[],uv=[],kind=[],idx=[]
  function vertex(x,y,z,i,j,k,u,v,c,t){pos.push(x,y,z);norm.push(i,j,k);tint.push(...rgb(c));kind.push(t);uv.push(u,v)}
  function geo(geom,x,y,s,w,h,d,c,t=0,rx=0,ry=0,rz=0,orient){
   let cursor=kind.length
   let {position:v,normal:b,uv:f}=geom.attributes
   const rot=orient||q.setFromEuler(e.set(rx,ry,rz,'YXZ'))
   m.compose(a.set(x,y,-s),rot,n.set(w,h,d))
   for(let i=0;i<v.count;i++){
    a.fromBufferAttribute(v,i).applyMatrix4(m)
    n.fromBufferAttribute(b,i);n.set(n.x/w,n.y/h,n.z/d).normalize().applyQuaternion(rot)
    vertex(a.x,a.y,a.z,n.x,n.y,n.z,f.getX(i),f.getY(i),c,t)
   }
   if(geom.index)for(let i of geom.index.array)idx.push(cursor+i)
   else for(let i=0;i<v.count;i++)idx.push(cursor+i)
  }
  function box(x,y,s,w,h,d,c,t=0,ry=0,rx=0,rz=0){geo(cube,x,y,s,w,h,d,c,t,rx,ry,rz)}
  function ball(x,y,s,w,h,d,c,t=0,rx=0,ry=0,rz=0,fast=false){geo(fast?low:orb,x,y,s,w,h,d,c,t,rx,ry,rz)}
  function rod(x,y,s,X,Y,S,r,c,t=0){
   let length=a.set(X-x,Y-y,s-S).length()
   if(length<.0001)return
   q.setFromUnitVectors(up,a.normalize())
   geo(line,(x+X)*.5,(y+Y)*.5,(s+S)*.5,r,length,r,c,t,0,0,0,q)
  }
  function face(pts,c,t=0,tex=[[0,0],[1,0],[1,1],[0,1]],normal){
   let start=kind.length
   const [A,B,C]=pts
   if(normal)n.set(...normal)
   else n.set(B[0]-A[0],B[1]-A[1],A[2]-B[2]).cross(a.set(C[0]-A[0],C[1]-A[1],A[2]-C[2])).normalize()
   for(let i=0;i<pts.length;i++){
    let [x,y,s]=pts[i];vertex(x,y,-s,n.x,n.y,n.z,tex[i][0],tex[i][1],c,t)
   }
   idx.push(start,start+1,start+2);if(pts.length===4)idx.push(start,start+2,start+3)
  }
  function label(x,y,s,w,h,str,color,rot=0,font='bold 88px Arial, Microsoft YaHei, sans-serif'){
   let key=str+font
   if(!indices.has(key)){
    let i=indices.size
    if(i>=64)throw Error('label atlas full')
    indices.set(key,i)
    ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=font
    ctx.fillText(str,(i%8)*256+128,Math.floor(i/8)*128+66,248)
   }
   let i=indices.get(key),u=(i%8)/8,v=1-Math.floor(i/8)/8
   let a=cos(rot)*w/2,b=sin(rot)*w/2
   face([[x-a,y-h/2,s-b],[x+a,y-h/2,s+b],[x+a,y+h/2,s+b],[x-a,y+h/2,s-b]],color,6,[[u,v-.125],[u+.125,v-.125],[u+.125,v],[u,v]])
  }
  function finish(parent,x=0,y=0,s=0,mat=material){
   let geom=new T.BufferGeometry()
   for(let [name,buf,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['tint',tint,3],['kind',kind,1]])geom.setAttribute(name,new T.Float32BufferAttribute(buf,size))
   geom.setIndex(idx)
   let mesh=new T.Mesh(geom,mat)
   mesh.position.set(x,y,-s);parent.add(mesh)
   pos=[];norm=[];tint=[];uv=[];kind=[];idx=[]
   return mesh
  }
  return {box,ball,rod,geo,face,label,finish}
 }
 return {batch,glow,shade,soft}
}
