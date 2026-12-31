import * as T from 'three'
import {data} from './media.js'
const V=T.Vector3,PI=Math.PI,clamp=T.MathUtils.clamp
export const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const frag=`
uniform sampler2D pano;
uniform vec3 eye;uniform float t,night,pressure,fade,water,flash,chaos,film,glow;
varying vec3 dir;
float rnd(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
 vec3 d=normalize(dir);
 vec2 p=vec2(.5+atan(d.x,-d.z)/6.2831853,.5+asin(clamp(d.y,-1.,1.))/3.14159265);
 vec2 q=gl_FragCoord.xy/res-.5;
 float r=dot(q,q),l=length(q);
 vec2 ground=eye.xy+vec2(d.x,-d.z)*eye.z/max(-d.y,.001);
 float span=(1.-smoothstep(2.8,3.1,abs(ground.x)))*(1.-smoothstep(11.35,12.,abs(ground.y)));
 if(water<.8)span=smoothstep(1.6,2.7,abs(ground.x));
 float veil=water*span*smoothstep(.056,.26,-d.y);
 p.y+=veil*.00054*(sin(p.x*250.+p.y*170.+t*2.)+.49*sin(p.x*154.+p.y*372.-t*3.));
 p.x+=veil*.00038*sin(t*1.1+p.y*490.)*sin(140.*p.x+t);
 p.x+=chaos*(.003*sin(p.y*60.+t*5.)+.014*(rnd(vec2(floor(p.y*86.),floor(t*12.)))-.5));
 vec2 dev=q*(.00062*film+.006*chaos);
 vec3 a=texture2D(pano,p).rgb;
 a.r=texture2D(pano,p+dev).r;a.b=texture2D(pano,p-dev).b;
 float grey=dot(a,vec3(.299,.587,.114));
 a=mix(a,(a-.5)*1.055+.5,film);
 a+=.025*film*vec3(-.16,.3,.45);
 a=mix(a,mix(a,vec3(grey),.37)*vec3(.51,.65,.72),night);
 float cone=smoothstep(.44,.09,l);
 a*=1.-.59*pressure*(1.-.73*cone);
 a+=pressure*vec3(.183,.012,.015)*r*2.;
 a*=1.-r*(.62*film+.52*night);
 a+=flash*(.2+cone*.95)*vec3(.84,.92,1.);
 a+=glow*vec3(.12,.068,.025);
 float grain=rnd(gl_FragCoord.xy+mod(t,5.));
 a+=(grain-.5)*(.032*film+.11*chaos);
 gl_FragColor=vec4(mix(a,vec3(.025,.065,.07),fade),1.);
}`
function visitor(){
 const root=new T.Group(),head=new T.Group();root.add(head)
 const basic=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide})
 const dark=basic(0x07080b),ink=basic(0x010206),red=basic(0xf24b2d),light=basic(0xffe4a7)
 function add(parent,g,m,x,y,z){const o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);return o}
 function ell(parent,m,p,s){const o=add(parent,new T.SphereGeometry(1,32,24),m,...p);o.scale.set(...s);return o}
 function cord(par,pts,r,m){const c=new T.CatmullRomCurve3(pts.map(a=>new V(...a)));return add(par,new T.TubeGeometry(c,24,r,5,false),m,0,0,0)}
 const base=new T.MeshStandardMaterial({color:0xd4c9ad,roughness:.64,metalness:.08,vertexColors:true})
 const alab=new T.SphereGeometry(1,96,64),xyz=alab.attributes.position
 for(let k=0;k<xyz.count;k++){
  let x=xyz.getX(k),y=xyz.getY(k),z=xyz.getZ(k)
  let eye=Math.exp(-((Math.abs(x)-.36)**2*29+(y-.09)**2*44)),nose=Math.exp(-(x*x*76+(y+.08)**2*21))
  xyz.setXYZ(k,x*(.84+.18*y),y,z*(.76-eye*.14+nose*.21)+.006*Math.sin(y*95+6*x)*Math.cos(68*x))
 }
 const colors=[]
 for(let k=0;k<xyz.count;k++){
  const x=xyz.getX(k),y=xyz.getY(k)
  const noise=.91+.055*Math.sin(314*x+17*y)*Math.sin(231*y)+.08*Math.sin(91*x)*Math.cos(76*y)
  const patina=noise*(1-.62*Math.exp(-((Math.abs(x)-.33)**2*26+(y-.095)**2*18)))*(1-.58*Math.exp(-(x*x*27+(y+.52)**2*30)))
  colors.push(patina,patina*.98,patina*.92)
 }
 alab.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 alab.computeVertexNormals()
 const mask=add(head,alab,base,0,0,0);mask.scale.set(.247,.319,.233)
 ell(head,dark,[0,.014,-.087],[.261,.374,.224])
 for(let s of [-1,1]){
  ell(head,ink,[s*.077,.027,.146],[.061,.048,.036]).rotation.z=s*.2
  ell(head,red,[s*.072,.028,.182],[.012,.012,.008])
  ell(head,light,[s*.072,.028,.189],[.005,.005,.002])
  for(let j=0;j<5;j++){
   let x=s*(.059+j*.011),a=-.057-j*.019
   cord(head,[[x,.02,.156],[x-.002*s,-.025,.171-j*.004],[x+.004*s,a,.159-j*.006],[x-.01*s,a-.069,.126-j*.008]],.0017,ink)
  }
  cord(head,[[s*.163,.168,.102],[s*.123,.145,.134],[s*.115,.128,.14],[s*.109,.128,.145],[s*.098,.075,.159]],.0016,ink)
 }
 ell(head,ink,[0,-.153,.143],[.042,.081,.024])
 ell(head,dark,[0,-.206,.119],[.032,.051,.02])
 const veil=new T.Group(),crown=new T.Group();head.add(veil,crown)
 const rust=new T.MeshStandardMaterial({color:0x63211d,roughness:.88,side:T.DoubleSide})
 for(let i=0;i<13;i++){
  const y=(i-5)*.011
  cord(veil,[[-.215,y+.046,.035],[-.143,y+.026,.151],[0,y,.213],[.143,y-.021,.157],[.224,y-.036,.033]],.0084,i%4===0?dark:rust)
 }
 for(let s of [-1,1]){
  for(let j=0;j<4;j++){
   let x=(.13+j*.039)*s
   cord(crown,[[x*.86,.14,.034],[x,.32,.064],[x*1.34,.43+j*.071,-.03],[x*1.15,.57+.078*j,-.08]],.013,dark)
   cord(crown,[[x*1.34,.43+j*.071,-.03],[x*1.88,.52+.055*j,-.014],[x*2.03,.61+.061*j,-.014]],.006,ink)
  }
  for(let j=0;j<4;j++)cord(veil,[[s*(.014+j*.011),-.19+j*.025,.167],[s*(.081+j*.007),-.16+j*.022,.154],[s*.112,-.114+j*.013,.124]],.003,ink)
 }
 for(let j=0;j<7;j++){
  const x=(j-3)*.017
  cord(crown,[[x,-.091,.185],[x-.013,-.146,.181],[x+.014,-.204,.156],[x,-.221,.131]],.0036,rust)
 }
 const cloth=new T.MeshStandardMaterial({color:0x0a0b0e,side:T.DoubleSide,roughness:.91})
 ell(root,cloth,[0,-.52,-.125],[.38,.32,.215])
 const threads=[]
 for(let i=0;i<36;i++){
  const a=i*2.4,x=.255*Math.cos(a),z=.155*Math.sin(a)-.06,l=1.29+.63*Math.abs(Math.sin(i*8))
  let o=cord(root,[[x*.49,-.16,z],[x*1.23,-.52,z-.09],[x*1.2+.08*Math.sin(i),-.98,z-.16],[x*1.53,-l,z-.36],[x*1.85,-l-.14,z-.6]],.018+.018*(i%3),cloth);threads.push(o)
 }
 for(let s of [-1,1]){
  cord(root,[[.22*s,-.42,0],[.56*s,-.68,-.1],[.62*s,-.93,.13],[.4*s,-.69,.54]],.046,cloth)
  ell(root,dark,[s*.39,-.63,.57],[.073,.127,.059])
  for(let j=0;j<5;j++){let x=s*(.321+j*.032);cord(root,[[x,-.6,.57],[x+s*.017,-.52,.63],[x+s*(j-1)*.024,-.455-.028*Math.abs(j-2),.71],[x-s*.012,-.45,.76]],.009,ink)}
 }
 const key=new T.PointLight(0xb1d8ce,1.55,2);key.position.set(-.36,.42,.59);root.add(key)
 const rim=new T.PointLight(0xb92318,1.16,1.5);rim.position.set(.47,.05,-.03);root.add(rim)
 root.userData.animate=(time,kind,amt)=>{
  veil.visible=kind===1;crown.visible=kind===2
  base.color.setHex(kind===2?0xaabed5:kind===1?0xcab09c:0xd4c9ad)
  const lean=kind===1?.72:kind===2?-.63:.05
  head.position.y=kind===2?.035*Math.sin(time*6):0;head.rotation.set(-.13+.1*Math.sin(time*4),.15*Math.sin(time*5),lean+.065*Math.sin(time*9)+.026*amt*Math.cos(time*43))
  for(let j=0;j<threads.length;j++)threads[j].rotation.z=.074*Math.sin(j*5+time*3)
 }
 return root
}
export function createScene(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
 const cam=new T.PerspectiveCamera(68,1,.024,120);cam.rotation.order='YXZ'
 const scene=new T.Scene();scene.add(cam)
 const u={eye:{value:new V()},res:{value:new T.Vector2()},pano:{value:null}}
 for(const k of 't night pressure fade water flash chaos film glow'.split(' '))u[k]={value:0}
 const sky=new T.Mesh(new T.SphereGeometry(55,80,44),new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec2 res;\n'+frag.replace('smoothstep(.44,.09,l)','(1.-smoothstep(.09,.44,l))')}))
 sky.renderOrder=-10;scene.add(sky)
 const ghost=visitor();cam.add(ghost);ghost.visible=false
 const specks=new T.BufferGeometry(),dots=[]
 for(let i=0;i<1380;i++)dots.push((Math.random()-.5)*22,(Math.random()-.5)*13,(Math.random()-.5)*22)
 specks.setAttribute('position',new T.Float32BufferAttribute(dots,3))
 const dust=new T.Points(specks,new T.PointsMaterial({size:.014,color:0xfff8dc,transparent:true,opacity:.29,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(dust)
 let limit=1,loader=new T.TextureLoader(),picture=null
 function resize(){
  let w=innerWidth,h=innerHeight;cam.aspect=w/h
  renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(limit*2000000/(w*h)),2));renderer.setSize(w,h,false)
  renderer.getDrawingBufferSize(u.res.value)
 }
 resize();window.addEventListener('resize',resize)
 function frame(state){
  const {yaw,pitch,chapter,time,fade,panic,light,level,attack,kind,film,zoom,progress,motion}=state
  const wave=motion?1:0, ph=time*1.1,stress=progress*wave
  cam.rotation.set(pitch+.003*Math.sin(ph)*wave+.017*stress*Math.sin(14*ph),-yaw+.009*stress*Math.cos(25*ph),.004*Math.sin(ph*.7)*wave+.018*stress*Math.sin(13*ph),'YXZ')
  cam.fov=(cam.aspect<.85?79:cam.aspect>2.3?61:68)-zoom*wave-attack*10+(panic>.6?2.5*stress*Math.cos(7*ph):0)
  cam.updateProjectionMatrix()
  u.eye.value.fromArray(state.position||[0,0,1.5]);u.t.value=time;u.night.value=[0,.37,.62,.8,.97][level]
  u.pressure.value=panic;u.fade.value=fade;u.water.value=chapter===0?1:chapter===4?.5:0;u.flash.value=light
  u.chaos.value=attack*.95+progress*.18;u.film.value=film?1:0;u.glow.value=chapter===2?.14+.12*Math.sin(time*.56):0
  dust.rotation.y=time*.013;dust.position.y=.22*Math.sin(time*.72);dust.material.opacity=chapter===2?.49:.21
  ghost.visible=level>=2&&(progress>0||attack>0)
  if(ghost.visible){
   const near=.73/Math.tan(cam.fov*PI/360)*.52
   const z=attack>0?T.MathUtils.lerp(2.5,near+.07,attack):Math.max(1.31,9.5-8.19*progress)
   const shift=kind===1?-1:kind===2?1:0
   ghost.position.set(shift*(.11+(attack>0?(1-attack)*1.52:z*.19*Math.min(1,cam.aspect)))+.022*Math.sin(ph*4),attack>0?.048:Math.sin(ph*3)*.05+.13,-z)
   ghost.rotation.z=attack>0?shift*.25:shift*.12
   ghost.userData.animate(time,kind,attack)
  }
  renderer.render(scene,cam)
 }
 return {frame,async load(id){
  const tex=await loader.loadAsync(data[id]||data.p00);tex.wrapS=T.RepeatWrapping;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
  picture?.dispose();picture=u.pano.value=tex
 },project(yaw,pitch){
  const p=new V(Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),-Math.cos(pitch)*Math.cos(yaw)).multiplyScalar(10).project(cam)
  return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2,p.z<1&&p.z>-1]
 },quality(low){limit=low?.4:1;resize()},dispose(){picture?.dispose();renderer.dispose()}}
}
