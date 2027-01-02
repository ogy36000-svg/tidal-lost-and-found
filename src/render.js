import * as T from 'three'
import {grain,vertex,fragment} from './light.js'
const passVertex=`varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`
const passFragment=`
varying vec2 v;uniform sampler2D frame;uniform vec2 pixel;uniform float clock,dread,burst,panic,signal,fault,blind,bite,voidMix,steady,omen,stain;
float hash(vec2 co){return fract(52.982*fract(dot(co,vec2(.06711056,.00583715))+fract(clock)));}
void main(){
 vec2 q=v-.5;float r=dot(q,q);
 float amp=clamp(.79*signal+.91*fault+.38*bite,0.,1.);
 float crawl=hash(vec2(floor(v.y*95.),floor(clock*11.)));
 float streak=exp(-abs(fract(v.y+clock*.48)-.61)*46.);
 float tear=amp*(1.-.78*steady)*(.014*(crawl-.5)*step(.764,crawl)+.038*streak);
 vec2 u=.5+q*(.977+.046*r+(.022*burst+.069*bite+.016*amp)*sin(14.*r-clock*.4)*(1.-steady));
 u.x+=tear;
 u=clamp(u,.001,.999);
 vec2 fringe=q*(.001+.021*panic+.008*burst+.016*amp);
 vec3 c=texture2D(frame,u).rgb;
 c.r=texture2D(frame,u+fringe).r;c.b=texture2D(frame,u-fringe).b;
 vec3 b=vec3(0.);
 for(int j=0;j<8;j++){
  float a=float(j)*2.4;vec2 dir=vec2(cos(a),sin(a));
  vec3 h=texture2D(frame,u+dir*pixel*(2.+float(j)*1.7),1.8).rgb;
  b+=max(h-.64,0.);
 }
 c+=b*.091;
 c*=1.07;c=pow(max(vec3(.0),c),vec3(1.051));
 c*=1.-(.6+.24*dread)*r;
 c+=vec3(.009,.014,.019)+.024*(hash(gl_FragCoord.xy)-.5);
 float grey=dot(c,vec3(.25,.66,.09));
 float soot=dread*(1.-.7*amp);
 c=mix(c,vec3(grey)*vec3(.61,.84,.98),soot*.33);
 c=mix(c,c*vec3(.78,.94,1.),voidMix*.42);
 c*=1.-(panic*.99+.1*dread)*r;
 c+=vec3(.32,.012,.008)*panic*r;
 if(amp>.001){
  float snow=hash(floor(gl_FragCoord.xy*.51));
  float line=cos(gl_FragCoord.y*2.18+clock*2.8);
  float bw=clamp((grey-.22)*(1.+amp*.67)+.215,0.,1.);
  bw+=.11*(snow-.5)+.034*line+.08*streak;
  vec3 tape=vec3(bw)*vec3(.93,1.,.985);
  if(omen>0.5&&omen<1.5)tape=mix(tape,vec3(.89-bw),fault*.56*(1.-steady));
  if(omen>2.5&&omen<3.5)tape+=vec3(.09,.005,.036)*streak;
  c=mix(c,tape,clamp(amp*1.71,0.,.995));
  c+=vec3(step(.994,crawl))*.08*amp;
 }
 c+=vec3(.28,.052,.022)*bite*pow(2.*r,1.13);
 c*=1.-.25*stain;
 c=mix(c,vec3(.005,.008,.009),blind);
 gl_FragColor=vec4(c,1.);
}`
export function createRenderer(canvas,mobile){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),arms=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.035,380),mirror=cam.clone()
 const frame=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipMapLinearFilter,generateMipmaps:true})
 const reflection=new T.WebGLRenderTarget(1,1)
 let W=0,H=0,ratio=1
 const unis={};const add=(name,value)=>unis[name]={value}
 for(let name of ['clock','dread','burst','panic','flash','sunrise','voidMix','signal','fault','blind','bite','steady','omen','stain','burn','darken','spasm'])add(name,0)
 add('lostLamp',new T.Vector3(0,-99,0));add('eye',cam.position);add('forward',new T.Vector3());add('frame',frame.texture)
 add('grainMap',grain());add('pixel',new T.Vector2());add('reflected',reflection.texture);add('letters',null)
 add('stepRing',new T.Vector3(0,0,-8));add('lastRing',new T.Vector3(0,0,-8))
 const material=new T.ShaderMaterial({uniforms:unis,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:unis,vertexShader:passVertex,fragmentShader:passFragment,depthTest:false,depthWrite:false}))
 quad.frustumCulled=false
 const sky=new T.Mesh(new T.SphereGeometry(288,48,24),new T.ShaderMaterial({
 side:T.BackSide,uniforms:unis,
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`varying vec3 ray;uniform sampler2D grainMap;uniform float clock,voidMix,dread,darken;
 void main(){
  vec3 p=normalize(ray);
  float y=max(0.,p.y);vec2 uv=p.xz/(.11+y)*.084+clock*.00071;
  float cloud=texture2D(grainMap,uv).r;
  float sun=length(p-vec3(-.355,.127,-.927));
  vec3 sky=mix(vec3(1.14,.67,.47),vec3(.37,.35,.67),pow(y,.54));
  sky=mix(sky,vec3(1.,.76,.69),smoothstep(.48,.76,cloud)*.76);
  sky+=vec3(.32,.21,.065)*exp(-sun*4.)+vec3(1.,.96,.75)*(1.-smoothstep(.072,.075,sun));
  vec3 storm=mix(vec3(.29,.48,.51),vec3(.038,.077,.13),pow(y,.38));
  storm+=.21*smoothstep(.33,.82,cloud);
  float eclipse=length(p-normalize(vec3(-.34,.42,-1.)));
  storm+=vec3(.88,.75,.43)*exp(-abs(eclipse-.149)*32.);
  storm=mix(storm,vec3(.026,.044,.058),1.-smoothstep(.137,.146,eclipse));
  sky=mix(sky,storm,max(voidMix,.76*dread));
  sky*=1.-.45*dread-.18*darken;
  gl_FragColor=vec4(sky,1.);
 }`}))
 sky.frustumCulled=false;scene.add(sky)
 const water=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
 uniforms:unis,vertexShader:`varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:`uniform sampler2D reflected,grainMap;uniform vec2 pixel;uniform float clock,dread,flash,voidMix,darken;uniform vec3 eye,forward,stepRing,lastRing;
 varying vec3 P;
 float ripple(vec3 center){
  float a=clock-center.z;float r=length(P.xz-center.xy);
  return exp(-abs(r-1.5*a)*7.)*sin(53.*r-69.*a)*max(0.,1.-a*.65);
 }
 void main(){
  vec2 uv=gl_FragCoord.xy*pixel;uv.y=1.-uv.y;
  bool pool=P.z>-55.;
  float t=clock*(pool?.027:.012);
  vec2 delta=vec2(P.x+10.5,-P.z-174.);
  float rr=length(delta),theta=atan(delta.y,delta.x);
  float river=smoothstep(139.,151.,-P.z);
  vec2 st=P.xz*(pool?1.:.42);
  st.x+=river*clock*.22;
  st+=river*vec2(sin(3.*theta+.92*rr-clock),cos(3.*theta+rr-clock))*.48*exp(-rr*.057);
  vec3 view=normalize(eye-P);
  vec2 w1=texture2D(grainMap,st*vec2(.14,.23)+vec2(t,-t)).rg-.5;
  vec2 w2=texture2D(grainMap,st*vec2(.33,.48)+vec2(-t*1.2,t)).gr-.5;
  vec2 w3=texture2D(grainMap,st*vec2(.029,.08)-vec2(t,t)).gr-.5;
  float rings=ripple(stepRing)+ripple(lastRing);
  vec2 n=.39*w1+.17*w2+.44*w3+.3*rings;
  vec2 offset=(n+vec2(.12*w1.x,.25*w2.y))*vec2(.069,.16)*(pool?1.:1.54);
  vec3 mirror=texture2D(reflected,clamp(uv+offset,.001,.999)).rgb;
  vec3 normal=normalize(vec3(n.x,1.,n.y));
  float fres=pow(1.-max(0.,dot(normal,view)),2.);
  vec3 deep;
  if(pool){
   vec2 c=fract((P.xz+.19*n-.19*view.xz/(view.y+.23))*3.);
   float grout=smoothstep(.005,.029,min(.5-abs(.5-c.x),.5-abs(.5-c.y)));
   float poolLight=1./(1.+.078*(P.x*P.x+pow(abs(mod(-P.z-.5,11.)-5.5),2.)));
   deep=vec3(.065,.277,.265)*(.68+.3*grout+.72*n.x)*(.42+poolLight);
   deep*=1.-.36*dread;
  }else deep=vec3(.154,.195,.34)+.28*n.x;
  float lit=flash*2.5/(1.+distance(P,eye))*smoothstep(.89,1.,dot(-view,forward));
  vec3 col=mix(deep,mirror,clamp(.25+.61*fres+(.39*mirror.g),.15,.96));
  col+=.1*rings+.23*lit+max(0.,n.y-.10)*mirror;
  if(!pool){
   float spiral=sin(9.*theta+rr*3.72-clock*2.45+2.*w3.y);
   float edge=rr+.24*spiral+w2.x*1.16;
   vec3 throat=mix(vec3(.003,.012,.014),vec3(.073,.197,.182),.85*smoothstep(1.3,5.7,edge));
   col=mix(col,throat,1.-smoothstep(4.5,6.7,edge));
   col+=vec3(.46,.85,.83)*exp(-abs(edge-5.47)*2.48)*(.64+.36*spiral);
   col*=1.-.47*river;
  }
  col*=1.-.39*dread-.24*darken;
  gl_FragColor=vec4(col,1.);
 }`}))
 water.rotation.x=-Math.PI*.5;scene.add(water)
 function resize(q=ratio){
  ratio=q
  const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight
  const a=width/height,target=(mobile?1120:1920)*ratio
  W=Math.max(2,Math.round(Math.min(devicePixelRatio*width,target*Math.min(a,1))))
  H=Math.max(2,Math.round(W/a))
  renderer.setSize(W,H,false);cam.aspect=a;cam.updateProjectionMatrix()
  frame.setSize(W,H);reflection.setSize(Math.round(W*.63),Math.round(H*.63))
  unis.pixel.value.set(1/W,1/H)
 }
 function render(){
  const y=cam.position.y,s=-cam.position.z
  cam.getWorldDirection(unis.forward.value)
  water.visible=false
  if(s<31||s>96){
   let pool=s<31,plane=pool?0:-.58
   water.scale.set(pool?25:370,pool?27.1:278,1)
   water.position.set(0,plane,pool?-8.5:-239)
   mirror.copy(cam)
   mirror.position.y=2*plane-y;mirror.rotation.x=-cam.rotation.x;mirror.rotation.z=-cam.rotation.z
   renderer.setRenderTarget(reflection);renderer.render(scene,mirror)
   water.visible=true
  }
  renderer.setRenderTarget(frame);renderer.render(scene,cam)
  if(arms.children.some(o=>o.visible)){renderer.autoClear=false;renderer.clearDepth();renderer.render(arms,cam);renderer.autoClear=true}
  renderer.setRenderTarget(null);renderer.render(quad,cam)
 }
 resize()
 return {cam,scene,arms,material,unis,render,resize,renderer}
}
