import * as T from 'three'
import {grain,vertex,fragment} from './light.js'
const passVertex=`varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`
const passFragment=`
varying vec2 v;uniform sampler2D frame;uniform vec2 pixel;uniform float clock,dread,burst,panic;
float hash(vec2 co){return fract(52.982*fract(dot(co,vec2(.06711056,.00583715))+fract(clock)));}
void main(){
 vec2 q=v-.5;float r=dot(q,q);
 vec2 u=.5+q*(.977+.046*r+.026*burst*sin(14.*r));
 vec2 fringe=q*(.001+.015*panic+.008*burst);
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
 c*=1.-panic*r*1.38;c+=vec3(.21,.013,.0)*panic*r;
 gl_FragColor=vec4(c,1.);
}`
export function createRenderer(canvas,mobile){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),arms=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.035,380),mirror=cam.clone()
 const frame=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipMapLinearFilter,generateMipmaps:true})
 const reflection=new T.WebGLRenderTarget(1,1)
 let W=0,H=0,ratio=1
 const unis={};const add=(name,value)=>unis[name]={value}
 for(let name of ['clock','dread','burst','panic','flash','sunrise'])add(name,0)
 add('eye',cam.position);add('forward',new T.Vector3());add('frame',frame.texture)
 add('grainMap',grain());add('pixel',new T.Vector2());add('reflected',reflection.texture);add('letters',null)
 add('stepRing',new T.Vector3(0,0,-8));add('lastRing',new T.Vector3(0,0,-8))
 const material=new T.ShaderMaterial({uniforms:unis,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:unis,vertexShader:passVertex,fragmentShader:passFragment,depthTest:false,depthWrite:false}))
 quad.frustumCulled=false
 const sky=new T.Mesh(new T.SphereGeometry(288,48,24),new T.ShaderMaterial({
 side:T.BackSide,uniforms:unis,
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`varying vec3 ray;uniform sampler2D grainMap;uniform float clock;
 void main(){
  vec3 p=normalize(ray);
  float y=max(0.,p.y);vec2 uv=p.xz/(.11+y)*.084+clock*.00071;
  float cloud=texture2D(grainMap,uv).r;
  float sun=length(p-vec3(-.355,.127,-.927));
  vec3 sky=mix(vec3(1.14,.67,.47),vec3(.37,.35,.67),pow(y,.54));
  sky=mix(sky,vec3(1.,.76,.69),smoothstep(.48,.76,cloud)*.76);
  sky+=vec3(.32,.21,.065)*exp(-sun*4.)+vec3(1.,.96,.75)*(1.-smoothstep(.072,.075,sun));
  gl_FragColor=vec4(sky,1.);
 }`}))
 sky.frustumCulled=false;scene.add(sky)
 const water=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
 uniforms:unis,vertexShader:`varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:`uniform sampler2D reflected,grainMap;uniform vec2 pixel;uniform float clock,dread,flash;uniform vec3 eye,forward,stepRing,lastRing;
 varying vec3 P;
 float ripple(vec3 center){
  float a=clock-center.z;float r=length(P.xz-center.xy);
  return exp(-abs(r-1.5*a)*7.)*sin(53.*r-69.*a)*max(0.,1.-a*.65);
 }
 void main(){
  vec2 uv=gl_FragCoord.xy*pixel;uv.y=1.-uv.y;
  bool pool=P.z>-55.;
  float t=clock*(pool?.027:.012);
  vec2 st=P.xz*(pool?1.:.42);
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
  gl_FragColor=vec4(col,1.);
 }`}))
 water.rotation.x=-Math.PI*.5;scene.add(water)
 function resize(q=ratio){
  ratio=q
  const a=innerWidth/innerHeight,target=(mobile?960:1536)*ratio
  W=Math.max(2,Math.round(Math.min(devicePixelRatio*innerWidth,target*Math.min(a,1))))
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
   water.scale.set(pool?25:370,pool?27.1:235,1)
   water.position.set(0,plane,pool?-8.5:-219)
   mirror.copy(cam)
   mirror.position.y=2*plane-y;mirror.rotation.x=-cam.rotation.x;mirror.rotation.z=-cam.rotation.z
   renderer.setRenderTarget(reflection);renderer.render(scene,mirror)
   water.visible=true
  }
  renderer.setRenderTarget(frame);renderer.render(scene,cam)
  if(arms.children[0]?.visible){renderer.autoClear=false;renderer.clearDepth();renderer.render(arms,cam);renderer.autoClear=true}
  renderer.setRenderTarget(null);renderer.render(quad,cam)
 }
 resize()
 return {cam,scene,arms,material,unis,render,resize,renderer}
}
