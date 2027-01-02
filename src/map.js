export const sites=['退潮游泳馆','昨天旅社','暑假延长','海底末班车','归航灯塔','无底河']
export const thresholds=[22,48,73,110,140]
export const site=s=>s<22?0:s<48?1:s<73?2:s<110?3:s<140?4:5
export function floor(s){
 if(s<22)return 0
 if(s<26)return (s-22)*.3
 if(s<74)return 1.2
 if(s<78)return (78-s)*.3
 return 0
}
export const items=[
 [1.55,1.6,12.4,'气球','水面上，倒映着一个还没开始的暑假。'],
 [-2.17,2.64,31.7,'闹钟','昨晚十二点，时针又退了一格。'],
 [1.1,2.32,59,'纸飞机','背面写着，七月三十二日，晴。'],
 [-1.45,1.34,94,'听筒','电话那头有人说，末班车要开了。'],
 [.08,1.08,133,'纸船','纸上有盐。你想起了回家的路。'],
 [0,1.31,196,'磁带','潮汐台最后一次播报，八月一日，晴。']
]
// Autowalk uses the same swept body and collision checks as manual input.
export const route=[[0,-4],[0,4],[1.42,12],[0,20],[0,26],[-1.02,31.8],[-1.16,33.65],[-1.86,36],[-1.9,38],[1.95,45],[1.95,50],[1.15,59],[1.25,63],[-1.6,70],[-1.6,75],[0,79],[0,84],[-1.41,94],[0,100],[0,113],[0,133],[0,137.5],[0,145],[0,155],[2.15,161],[2.15,167],[0,172],[0,181],[-1.42,186],[-1.42,190],[0,196],[0,204]]
export function pathX(s){
 for(let i=1;i<route.length;i++){
  let [x,z]=route[i-1],[X,Z]=route[i]
  if(s<=Z)return x+(X-x)*(s-z)/(Z-z)
 }
 return 0
}
export function slide(p,solids,r=.31){
 for(let k=0;k<3;k++)for(const [l,b,w,h] of solids){
  if(p.s<b-r||p.s>h+r||p.x<l-r||p.x>w+r)continue
  let dx=p.x-Math.max(l,Math.min(w,p.x)),dz=p.s-Math.max(b,Math.min(h,p.s))
  let d=Math.hypot(dx,dz)
  if(d>0&&d<r){
   p.x+=dx*(r/d-1);p.s+=dz*(r/d-1)
  }
 }
}

// Breadth-first search on a floor grid only for a blocked detour. The normal path is smooth.
export function detour(p,solids,goalX,goalS,r=.34){
 const step=.25,W=99,H=101,startZ=Math.round(Math.min(p.s,goalS)/step)*step-5
 const id=(x,s)=>Math.round((s-startZ)/step)*W+Math.round(x/step)+49
 const xs=i=>(i%W-49)*step,zs=i=>(i/W|0)*step+startZ
 const parent=new Int32Array(W*H).fill(-1)
 for(const [l,b,w,h] of solids){
  if(h<startZ-r||b>startZ+step*H+r)continue
  for(let z=Math.max(0,Math.ceil((b-r-startZ)/step));z<H&&zs(z*W)<=h+r;z++)
   for(let x=Math.max(0,49+Math.ceil((l-r)/step));x<W&&xs(x)<=w+r;x++)parent[z*W+x]=-2
 }
 let start=id(p.x,p.s),end=id(goalX,goalS),q=[start],closest=start,cost=Infinity
 parent[start]=start
 for(let j=0;j<q.length;j++){
  let i=q[j],dist=(xs(i)-goalX)**2+(zs(i)-goalS)**2
  if(dist<cost){closest=i;cost=dist}
  if(i===end)break
  for(let delta of [W,1,-1,-W]){
   let v=i+delta
   if(parent[v]!==-1||Math.abs(xs(v)-xs(i))>.3)continue
   parent[v]=i;q.push(v)
  }
 }
 let path=[]
 for(let i=closest;i!==start;i=parent[i])path.push([xs(i),zs(i)])
 return path.reverse()
}
// In the X / forward plane, each slab clips the visible segment.
export function clearLine(a,b,solids,r=0){
 const dx=b.x-a.x||1e-8,ds=b.s-a.s||1e-8
 return !solids.some(([l,z,x,h])=>{
  let p=(l-r-a.x)/dx,q=(x+r-a.x)/dx,u=(z-r-a.s)/ds,v=(h+r-a.s)/ds
  return Math.max(0,Math.min(p,q),Math.min(u,v))<=Math.min(1,Math.max(p,q),Math.max(u,v))
 })
}
export const checkpoints=[-1.22,26.8,50,81.5,112,144]
export const closeText=[
 '气球爆了。水下的线还在往下拽。',
 '指针在倒转。门后的脚步也在倒着走。',
 '纸上写着你的座位号。全班都转了过来。',
 '电话已挂断。站台另一头还在接听。',
 '纸船逆流了。别往水里看。',
 '磁带里，录着你刚才的呼吸。'
]
