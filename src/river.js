import {sin,cos,PI,TAU,rng,clamp} from './geometry.js'

// A maintenance crossing inside a river that has swallowed a railway viaduct.
export function river({B,G,batch,glow,solid,arch,hooks,wall}){
 const {box,rod,ball,label}=B
 const cement=0x899e97,dark=0x233435,rail=0x906537,rust=0x6e4334,foam=0xc8fff6
 for(let j of [-1,1]){
  solid(j*2.46,147,.44,14.26)
  solid(j*4.6,163,.5,18.6)
  solid(j*3.32,182,.48,20.2)
  solid(j*5.23,197,.48,10.5)
  for(let [s,a,b] of [[154,2.21,4.56],[172,3.03,4.58],[192,3.06,5.1]])solid(j*(a+b)/2,s,b-a,.21)
 }
 solid(0,202,11,.52)
 for(let [s,w,d] of [[147,4.56,14.1],[163,8.78,18.1],[182,6.3,20.1],[197,10.1,10.1]]){
  box(0,-.18,s,w,.357,d,cement,11)
  for(let j of [-1,1]){
   box(j*(w/2-.08),.051,s,.16,.13,d,rust,5)
   box(j*(w/2-.24),.01,s,.064,.024,d,0xf6c157,7)
   for(let i=0;i<d-.4;i+=2){
    let x=j*(w/2-.12),z=s-d/2+i+.2
    box(x,.4,z,.089,1.02,.089,rail,5)
    if(i%6!==4){
     for(let h of [.44,.89])rod(x,h,z,x,h,z+1.99,.033,rail,5)
    }else{
     ball(x,.927,z,.064,.078,.064,0xff7739,9,0,0,0,true)
     glow(G,x,.98,z,1.56,1.77,0xff632a,.65)
    }
   }
  }
 }
 // A fork around a sealed lift shaft. Both sides lead back to the same bank.
 wall(0,4.92,164,2.28,10.5,2.82,cement,1)
 for(let j of [-1,1]){
  box(0,1.52,164+j*1.448,1.78,3.05,.095,dark,5)
  box(0,1.52,164+j*1.51,.041,3.05,.062,0x060c10)
  label(0,3.87,164+j*1.43,1.93,1.13,'− 32',0x351612,j>0?PI:0)
  box(0,3.18,164+j*1.57,.55,.084,.14,0xff5d29,9)
  glow(G,0,3.16,164+j*1.76,2.3,1.4,0xff4b1c,.54)
  box(j*2.16,7.19,142,.44,15.2,1.52,cement,1)
  for(let x of [4.2,12,23,39,58]){
   let X=x*j
   for(let z=147;z<245;z+=15){
    if(x===4.2&&z===162||j<0&&x<23&&z===177)continue
    let w=x>6?2.5:1.15
    box(X,10.3,z,w,24.4,2.7,0x91aba6,1)
    box(X,3.97,z,w+.46,.36,3.2,0x202b31,5)
    box(X,12.3,z,w+1.05,.76,3.4,cement,7)
    box(X,1.6,z,w+.27,4.77,2.92,0x556662,7)
    if(x<14){
     label(X,2.27,z-1.481,1.27,.88,String(99-(z-147)/15),0x162628)
     rod(X,j>0?5.4:6.8,z-1.55,X,8.82,z-1.55,.034,0xb7fcf3,9)
     glow(G,X,7.11,z-1.66,2.33,7.8,0x82ddee,.52)
    }
   }
   box(X,21.4,192,3.51,2.16,102,0x4b5958,7)
  }
  for(let z=147;z<=237;z+=15){
   box(j*30.5,21.23,z,60.7,3.34,3.32,0x8c968e,7)
   for(let r=0;r<6;r++){
    let x=j*(6.51+r*.34)
    rod(x,14.47,z-7.5,x,14.47,z+7.5,.13,r%2?rust:dark,5)
   }
  }
  for(let z=151;z<233;z+=17){
   for(let a=0;a<7;a++){
    let X=j*(17+6*a),y=rng(-.6,2.8)
    box(X,y,z+2*cos(X),3.4,5.5,.21,0x637371,3,j*.28,.13)
    for(let k of [-1,1])box(X+k*1.6,y,z+2*cos(X)+.2*j*k,.14,5.72,.37,dark,5)
   }
  }
 }
 arch(0,142,1.95,3.4,14.8,1.51)
 for(let s=147;s<237;s+=15){
  arch(0,s,3.63,11.04,20,2.6)
  box(0,10.85,s,2.9,.18,.33,foam,9)
  glow(G,0,10.62,s,8,4,0x9bfafa,.55)
 }
 // A curved, unsupported stair descends into the eye of the current.
 for(let i=0;i<132;i++){
  let a=i*.154+.27,x=-10.5+6.66*cos(a),s=174+6.66*sin(a),y=15.52-i*.145
  box(x,y,s,2.46,.167,1.12,cement,11,a)
  if(i%2===0){
   let X=-10.5+7.8*cos(a),Z=174+7.8*sin(a)
   rod(X,y,Z,X,y+1.06,Z,.035,rust,5)
   rod(X,y+1.06,Z,-10.5+7.8*cos(a+.308),y+.77,174+7.8*sin(a+.308),.047,rail,5)
  }
 }
 for(let i=0;i<11;i++){
  let x=rng(8,28),s=rng(146,212),h=rng(2,6)
  for(let j=0;j<12;j++)box(x,h+j*.17,s+j*.31,2.68,.21,.36,cement,1)
  box(x,h+2.27,s+4.4,2.69,.36,1.8,cement,1)
  box(x,h+3.91,s+4.41,1.67,3.05,.155,0xa65434,3)
  box(x,h+4.02,s+4.32,1.37,2.61,.038,dark,7)
  rod(x-.32,h+5.63,s+4.32,x+.32,h+5.63,s+4.32,.044,foam,9)
 }
 // Signage, isolated stairs and an impossible water gauge.
 wall(1.87,2.18,188,1.77,4.5,1.68,cement,1)
 box(1.87,1.99,187.12,1.47,.9,.21,0x233f37,5)
 label(1.87,1.99,186.99,1.42,.65,'水深  ∞',0xffefc8)
 for(let j of [-1,1]){
  for(let k=0;k<20;k++){
   let y=.29+k*.44
   box(3.46*j,y,198,1.52,.33,.11,0x1b2628,5)
   box(3.46*j,y,197.92,k%5?.52:1.39,.09,.06,k%5?0xdcb575:foam,k%5?7:9)
  }
 }
 // The sunken intake tunnel. Its aperture stays visible through mist.
 for(let j=0;j<11;j++){
  const r=8.5-j*.195,s=211+j*2.34
  for(let k=0;k<48;k++){
   const a=TAU*k/48,b=a+TAU/48
   rod(r*cos(a),5.28+r*sin(a),s,r*cos(b),5.28+r*sin(b),s,.25,j===0||j===6?0xb7e4da:dark,j===0||j===6?9:5)
  }
 }
 rod(0,5.28,237,0,5.28,237.23,8.9,0x030808,8)
 let voidLight=glow(G,0,5.5,210,20,21,0x95cde7,.35)
 hooks.push((t,p)=>voidLight.material.opacity=(.28+.04*sin(t))*(1-.8*p.panic))
 for(let i=0;i<6;i++){
  let b=batch(),x=i%2?-3:3
  b.rod(-.31,0,0,.31,0,0,.025,rail,5)
  b.rod(0,-.56,0,0,.22,0,.036,rail,5)
  b.rod(0,-.52,0,0,-.2,0,.136,0xff8855,9)
  let fixture=b.finish(G,x,3.28,145+i*10.1)
  glow(fixture,0,-.39,0,2.7,3.21,0xff7442,.73)
  rod(x,3.42,145+i*10.1,x,20.22,145+i*10.1,.021,dark,5)
  hooks.push(t=>{fixture.rotation.z=.33*cos(t*.94+i)})
 }
}
