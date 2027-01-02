import * as T from 'three'

// Four octaves of seamless value noise. R and G carry two scales of surface detail.
export function grain(){
 let seed=178,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let d=new Uint8Array(512*512*4)
 const layers=[8,16,32,64,128,256].map(n=>{
  const v=Float32Array.from({length:n*n},rand)
  return (x,y)=>{
   x=x*n/512;y=y*n/512
   let a=x|0,b=y|0,s=x-a,t=y-b,c=(a+1)%n,e=(b+1)%n
   s=s*s*(3-2*s);t=t*t*(3-2*t)
   return (v[b*n+a]*(1-s)+v[b*n+c]*s)*(1-t)+(v[e*n+a]*(1-s)+v[e*n+c]*s)*t
  }
 })
 for(let y=0,i=0;y<512;y++)for(let x=0;x<512;x++,i+=4){
  const [a,b,c,e,f,g]=layers.map(fn=>fn(x,y))
  d[i]=255*(a*.39+b*.24+c*.16+e*.11+f*.06+g*.04)
  d[i+1]=255*(c*.34+e*.27+f*.22+g*.17)
  d[i+2]=255*rand();d[i+3]=255
 }
 let tex=new T.DataTexture(d,512,512);tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
export const vertex=`
attribute vec3 tint;
attribute float kind;
varying vec3 P,N,C;
varying float K;
varying vec2 U;
uniform float clock;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 K=kind;C=tint;U=uv;N=normalize(mat3(modelMatrix)*normal);
 if(kind==10.0){
  float breeze=sin(1.7*w.z+2.*clock+sin(w.x*2.))+.48*sin(5.*clock+3.*w.x);
  w.x+=breeze*uv.y*.064;
  w.z+=.026*uv.y*sin(clock*2.7+w.z);
 }
 if(kind==15.0){
  w.x+=uv.y*(.11*sin(w.y*7.+w.z*6.+clock*3.)+.16*cos(w.y*2.+w.x+clock));
  w.y+=.035*sin(w.x*8.+clock*3.);
 }
 P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
}`
export const fragment=`
varying vec3 P,N,C;
varying float K;
varying vec2 U;
uniform float clock,dread,flash,burst,sunrise,voidMix,fault,omen,burn,darken,spasm;
uniform vec3 lostLamp;
uniform vec3 forward,eye;
uniform sampler2D grainMap,letters;
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
float ramp(float l,float h,float x){return smoothstep(l,h,x);}
float roundLight(vec3 d){return 1./(1.+dot(d,d));}
float cell(float v,float m){return mod(v+.5*m,m)-.5*m;}
float noise(vec2 v){return texture2D(grainMap,v).r;}
float hsh(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
 vec3 view=normalize(cameraPosition-P);
 float x=P.x,y=P.y,z=-P.z,h=y-1.2,ax=abs(x),d=distance(P,eye);
 vec2 uv=abs(n.y)>.65?P.xz:vec2(abs(n.x)>.65?z:x,y);
 vec3 noise3=texture2D(grainMap,uv*.32).rgb;
 float fine=texture2D(grainMap,uv*1.71).b-.5;
 float m=noise3.r-.5,r=noise3.g-.5;
 vec3 col=C;
 float gloss=.02,metal=0.;
 int k=int(K+.1);
 if(k==1){
  vec2 t=uv*4.5;
  vec2 edge=.5-abs(fract(t)-.5),aa=min(fwidth(t),vec2(.25));
  vec2 joint=smoothstep(.009-aa*.47,.038+aa*.47,edge);
  float grid=min(joint.x,joint.y);
  col*=mix(.38+.16*r,1.,grid)*(.965+.11*hsh(floor(t))+.08*m+.09*r+.04*fine);
  float dirt=(1.-ramp(.01,.76,y+m*1.1+r*.52))*(1.-step(24.,z));
  col*=mix(vec3(1.),vec3(.16,.24,.18),dirt*.86);
  if(abs(n.y)<.3&&z<22.1&&y>.78&&y<1.01)col*=vec3(.095,.39,.42);
  if(abs(n.y)<.3&&z<22.1&&y>1.15&&y<1.21)col*=vec3(.24,.47,.45);
  gloss=.34*grid+.02;
  n=normalize(n+vec3(r,m,fine*.2)*.048+vec3(joint.x-1.,1.-joint.y,0.)*.1);
 }else if(k==2){
  float weave=sin(uv.x*45.+3.*sin(uv.y*21.))*cos(uv.y*12.)+sin(uv.x*22.5)*sin(uv.y*20.);
  col*=.93+.09*r+.17*m+.06*fine-.17*smoothstep(.52,.63,weave)+.06*sin(uv.x*91.);
 }else if(k==3){
  vec2 v=uv*vec2(.68,6.);
  float line=sin(v.y*74.+8.*noise(v*.22)+4.*r);
  col*=.86+.16*m+.14*r+.07*fine+.065*line+.14*noise(v*.24);gloss=.15;
 }else if(k==4){
  col*=.85+.15*r+.15*fine+.065*cos(19.*uv.y)*cos(16.*uv.x);
  if(abs(abs(x)-1.37)<.09||abs(abs(x)-1.57)<.027)col=mix(col,vec3(.78,.54,.25),.74);
 }else if(k==5){
  col*=.83+.25*r+.12*m;gloss=.84;metal=1.;
 }else if(k==6){
  vec4 ink=texture2D(letters,U);
  if(ink.a<.33)discard;
  col*=ink.rgb;
 }else if(k==7){
  col*=.92+.22*m+.15*r+.06*fine;gloss=.13;
 }else if(k==10)col*=.34+.8*U.y;
 else if(k==11){
  vec2 v=vec2(uv.x*1.2,uv.y*1.7);
  float seam=min(.5-abs(fract(v.x)-.5),.5-abs(fract(v.y)-.5));
  col*=.68+.27*ramp(.002,.018,seam)+.21*m+.08*fine;gloss=.37;
 }else if(k==15){col*=.62+.36*abs(sin(U.x*51.+P.y*.8))+.21*r;}
 else col*=.982+.07*m+.06*r+.038*fine;
 vec3 L,light,fog,sp=vec3(0.);
 float haze,ao=1.,facing=.65+.35*n.y;
 if(z<22.06){
  vec3 to=vec3(-x,8.3-y,cell(z-6.,11.));
  if(z<2.)to=vec3(-x,3.6-y,cell(z,4.));
  L=normalize(to);
  float dist=length(to*vec3(1.,.64,1.));
  float key=1./(1.+sq(dist*.20));
  light=vec3(.105,.16,.175)*(.45+.43*facing)+vec3(.82,1.,1.02)*key*(.26+max(0.,dot(n,L))*1.16);
  light+=vec3(.23,.36,.38)*roundLight(vec3(ax-8.,y-2.,cell(z-6.,6.))*.64);
  light+=vec3(1.,.56,.21)*roundLight(vec3(x,y-2.,z-22.)*.64);
  if(z<2.)light*=.55+.34*ramp(-2.,2.,z);
  if(y<1.65)light+=vec3(.07,.18,.19)*(1.-y*.54)*(1.+.48*cos(y*19.+noise(uv*.28+clock*.036)*17.));
  ao*=.43+.57*ramp(-.13,1.2,y);
  fog=vec3(.31,.54,.56);haze=.026;
  sp=vec3(.69,.91,1.)*key*pow(max(0.,dot(n,normalize(view+L))),29.);
 }else if(z<47.99){
  vec3 to=vec3(sign(x)*3.46-x,2.42-h,cell(z-27.,4.8));
  L=normalize(to);
  float lamp=roundLight(to*vec3(.79,.94,.91));
  light=vec3(.34,.226,.214)*(.67+.39*facing)+vec3(1.44,.87,.38)*lamp*(.61+max(0.,dot(n,L)));
  light+=vec3(1.,.72,.45)*roundLight(vec3(x,4.2-h,cell(z-27.,4.8))*.55)*.83;
  light+=vec3(1.,.71,.35)*roundLight(vec3(x-1.65,h-1.,z-48.)*.3);
  light+=vec3(.15,.34,.39)*roundLight(vec3(x,y-1.,z-22.)*.4);
  sp=vec3(1.,.64,.23)*pow(max(0.,dot(n,normalize(view+L))),33.);
  ao*=.35+.65*ramp(-.27,.75,h);fog=vec3(.53,.29,.21);haze=.023;
 }else if(z<73.01){
  L=normalize(vec3(-1.,.56,.49));
  vec2 projected=vec2(z-(x+9.)*.49,h+(x+9.)*.56);
  float sun=(1.-ramp(1.6,1.76,abs(cell(projected.x-51.,4.))))*(1.-ramp(5.6,5.89,projected.y))*ramp(.56,.79,projected.y);
  sun*=ramp(.02,.12,abs(cell(projected.x-51.,1.96)))*ramp(.035,.125,abs(projected.y-3.3));
  sun*=ramp(48.,49.,projected.x)*(1.-ramp(72.,73.,projected.x));
  ao*=.5+.5*ramp(-.18,1.4,h);
  light=vec3(.6,.64,.62)*(.71+.35*facing)+vec3(.53,.37,.22)*ramp(8.,19.,10.-x);
  light+=vec3(1.,.84,.53)*sun*(.48+1.71*max(0.,dot(n,L)));
  light+=vec3(.27,.18,.045)*max(0.,n.y);
  fog=vec3(1.,.84,.56);haze=.03;sp=sun*vec3(1.,.93,.76)*pow(max(0.,dot(n,normalize(view+L))),18.);
 }else if(z<110.1){
  L=normalize(vec3(-5.-x,4.8-y,cell(z,6.)));
  light=vec3(.09,.16,.29)*(.75+.3*n.y)+vec3(.14,.58,.83)*(.76+.33*max(0.,dot(n,L)))*ramp(-6.,11.,-x);
  light+=vec3(.8,.42,.17)*roundLight(vec3(x-3.,y-3.,cell(z,4.))*.63);
  light+=vec3(.38,.8,1.)*roundLight(vec3(x,y-4.8,cell(z-1.,6.))*.53);
  light+=vec3(1.,.55,.42)*roundLight(vec3(x,y-2.,z-110.)*.22);
  light*=.96+.09*sin(x*2.+14.*noise(uv*.15+clock*.03)+clock*.51);
  ao*=.42+.58*ramp(-.28,1.,y);fog=vec3(.085,.31,.47);haze=.037;
  sp=vec3(.33,.8,1.)*pow(max(0.,dot(n,normalize(view+L))),22.);
 }else if(z>=140.){
  vec3 to=vec3(sign(x)*3.-x,2.9-y,cell(z-145.,10.1));
  L=normalize(to);
  float nearLight=roundLight(to*.59);
  float window=roundLight(vec3(ax-3.9,y-7.9,cell(z-147.,15.))*.21);
  light=vec3(.16,.28,.33)*(.83+.42*facing)+vec3(.42,.76,.76)*window+vec3(1.18,.5,.19)*nearLight;
  light+=vec3(.3,.52,.51)*ramp(7.,19.,y)*(.8+.36*m);
  fog=vec3(.32,.53,.58);haze=.026;
  sp=vec3(.9,.66,.23)*pow(max(0.,dot(n,normalize(view+L))),25.);
 }else{
  L=normalize(vec3(-.38,.22,-1.));
  light=vec3(.51,.43,.57)*(.66+.45*facing)+vec3(1.,.59,.29)*(.24+.96*max(0.,dot(n,L)));
  light+=vec3(1.,.48,.16)*roundLight(vec3(ax-2.1,y-1.1,cell(z-113.,6.)));
  fog=vec3(1.,.65,.63);haze=.011;
 }
 float cone=dot(normalize(P-eye),forward);
 float beam=flash*smoothstep(.824,.97,cone)*(.41+.65*smoothstep(.943,.97,cone)+.2*exp(-abs(cone-.93)*108.))*34./(9.+d*d);
 float affected=clamp(dread*.61+darken*.27,0.,.91);
 float extinction=1.-affected;
 if(dread>.22){
  float roll=smoothstep(.1,.83,.5+.5*sin(length(P-eye)*.63-clock*1.57));
  extinction*=1.-.46*roll*darken;
 }
 vec3 c=col*((light*ao+gloss*sp)*extinction+vec3(1.,.94,.79)*beam*(.46+.57*max(0.,dot(n,view))));
 if(metal>.5)c+=vec3(.27,.38,.42)*pow(1.-abs(dot(n,view)),2.)+.15*abs(n.y);
 if(k==8)c=C;
 if(k==9)c=C*(1.63+.04*sin(clock*5.));
 if(k==12)c=C*(.5+.45*pow(1.-abs(dot(n,view)),.55)+.12*sin(y*21.+clock));
 if(k==13)c=C*(.6+noise(vec2(U.x*3.,U.y*4.-clock*.7))*.43);
 if(k==14)c+=C*(.16+.34*pow(1.-abs(dot(n,view)),2.));
 if(k==15)c+=vec3(.13,.19,.21)*pow(1.-abs(dot(n,view)),2.);
 if(k==8||k==9||k==12||k==13){
   c*=clamp(1.-.44*dread-.44*darken,.075,1.);
   if(omen>.5&&omen<1.5&&z>22.&&z<48.)c*=vec3(1.,1.-fault*.93,1.-fault*.98);
 }
 if(k==16||k==17||k==18){
  float wet=pow(max(0.,dot(n,normalize(view+vec3(-.31,.59,.56)))),22.);
  float rim=pow(1.-abs(dot(view,n)),2.);
  vec3 flesh=C*(.82+.29*m+.16*sin(160.*uv.x+19.*m))+.14*rim;
  c=mix(c,flesh,.78)+vec3(.925,.69,.53)*wet*.57;
  if(k==17)c=C*(.84+.4*wet+.21*rim);
  if(k==18)c=C*(.9+.23*sin(clock*6.+uv.y*13.));
 }
 if(k==15||k==16||k==17||k==18){
  float scar=smoothstep(.38,.55,burn+m+.17*cos(P.y*13.+4.*clock));
  c=mix(c,c*.15+vec3(1.,.22,.035)*(.31+1.73*max(r,0.)),scar*burn);
 }
 if(lostLamp.y>-.5)c+=vec3(1.,.64,.23)*col*1.35*roundLight((P-lostLamp)*1.98);
 float f=1.-exp(-haze*max(0.,d-1.));
 c=mix(c,fog*(1.-.61*dread-.14*darken),min(1.,f*f*1.68));
 if(z>140.)c=mix(c,vec3(.17,.29,.31)*(1.-dread*.61),smoothstep(32.,80.,d)*.43);
 c+=vec3(1.,.7,.42)*burst*.064;
 gl_FragColor=vec4(c,1.);
}`
