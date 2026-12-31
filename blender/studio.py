# Blender 4.2 | Tide / original architectural sets. Units are metres. Y forward, Z up.
import bpy as B, math, os, sys, random as R, time, json, pathlib
from mathutils import Vector, Euler
from math import sin,cos,pi,tau,radians as rad
P=pathlib.Path(__file__).resolve().parent
out=P/'output'
out.mkdir(exist_ok=True)
(out/'画册').mkdir(exist_ok=True)
U=R.uniform
def rgb(h):
 if type(h)!=str:return h
 return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1.,)
def new(t,k,x=0,y=0):
 n=t.nodes.new('ShaderNode'+k);n.location=(x,y);return n
def mat(name,c,r=.5,m=0,e=0,noise=0,scale=3,tile=0,axis='z',trans=0,bump=.04):
 a=B.data.materials.new(name);a.diffuse_color=rgb(c);a.use_nodes=True;t=a.node_tree;b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED');b.location=(140,100)
 def val(k,v):b.inputs[k].default_value=v
 val('Base Color',rgb(c));val('Roughness',r);val('Metallic',m)
 if e:val('Emission Color',rgb(c));val('Emission Strength',e)
 if trans:val('Transmission Weight',trans);val('IOR',1.333)
 if noise or tile:
  def link(n,k,w,l):t.links.new(n.outputs[k],w.inputs[l])
  pos=new(t,'NewGeometry',-1200,0)
  n=new(t,'TexNoise',-935,350);link(pos,'Position',n,'Vector');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=5;n.inputs['Roughness'].default_value=.69
  ramp=new(t,'ValToRGB',-640,440);link(n,0,ramp,0)
  for stop,amt,loc in zip(ramp.color_ramp.elements,[1-noise,1+noise],[.24,.74]):stop.position=loc;stop.color=tuple(v*amt for v in rgb(c)[:3])+(1,)
  link(ramp,0,b,'Base Color')
  bp=new(t,'Bump',-155,-180);bp.inputs['Distance'].default_value=bump;bp.inputs['Strength'].default_value=.36;link(n,0,bp,'Height');link(bp,0,b,'Normal')
  if tile:
   f=new(t,'TexBrick',-610,-110);f.offset=0
   if axis in 'xy':
    s=new(t,'SeparateXYZ',-1000,-50);v=new(t,'CombineXYZ',-825,-65);link(pos,'Position',s,0);link(s,0 if axis=='y' else 1,v,0);link(s,2,v,1);link(v,0,f,'Vector')
   else:link(pos,'Position',f,'Vector')
   for key,num in [('Scale',1/tile),('Mortar Size',.009),('Mortar Smooth',.008),('Brick Width',1),('Row Height',1),('Color1',(1,1,1,1)),('Color2',(.68,.74,.75,1)),('Mortar',(.24,.26,.23,1))]:f.inputs[key].default_value=num
   mult=new(t,'MixRGB',-200,350);mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1;link(ramp,0,mult,1);link(f,0,mult,2);link(mult,0,b,'Base Color')
   tiny=new(t,'Bump',-380,-450);tiny.inputs['Distance'].default_value=.006;tiny.inputs['Strength'].default_value=.48;link(f,0,tiny,'Height');link(tiny,0,bp,'Normal')
 return a
def group(n):
 global cl
 cl=B.data.collections.new(n);S.collection.children.link(cl)
def obj(n,data,loc=(0,0,0),a=None,rot=None):
 o=B.data.objects.new(n,data);cl.objects.link(o);o.location=loc
 if rot is not None:o.rotation_euler=rot
 if a:data.materials.append(a)
 return o
def mesh(n,vs,fs,a,p=(0,0,0),rot=None):
 d=B.data.meshes.new(n);d.from_pydata(vs,[],fs);d.update();return obj(n,d,p,a,rot)
def bevel(o,b):
 if b:
  mod=o.modifiers.new('磨圆边缘','BEVEL');mod.width=b;mod.segments=3;mod.harden_normals=True
 return o
def box(p,d,a,b=.0,rot=None,n=None):
 x,y,z=[q/2 for q in d]
 return bevel(mesh(n or a.name,[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],a,p,rot),b)
def ell(p,d,a,q=24,rot=None):
 k=q//2;vs=[(d[0]*sin(i*pi/k)*cos(j*tau/q),d[1]*sin(i*pi/k)*sin(j*tau/q),d[2]*cos(i*pi/k)) for i in range(k+1) for j in range(q)]
 fs=[(i*q+j,(i+1)*q+j,(i+1)*q+(j+1)%q,i*q+(j+1)%q) for i in range(k) for j in range(q)]
 o=mesh(a.name,vs,fs,a,p,rot)
 for f in o.data.polygons:f.use_smooth=True
 return o
def rod(p,v,r,a,q=16,r2=None,b=0):
 u=Vector(v)-Vector(p);r2=r if r2==None else r2
 vs=[(rr*cos(i*tau/q),rr*sin(i*tau/q),z) for z,rr in [(0,r),(u.length,r2)] for i in range(q)]
 fs=[(i,(i+1)%q,q+(i+1)%q,q+i) for i in range(q)]+[tuple(reversed(range(q))),tuple(range(q,q*2))]
 o=mesh(a.name,vs,fs,a,p,u.to_track_quat('Z','Y').to_euler())
 for f in list(o.data.polygons)[:-2]:f.use_smooth=True
 return bevel(o,b)
def pipe(pts,r,a,closed=False,smooth=False):
 d=B.data.curves.new(a.name,'CURVE');d.dimensions='3D';d.resolution_u=8;d.bevel_depth=r;d.bevel_resolution=3
 sp=d.splines.new('BEZIER' if smooth else 'POLY');sp.use_cyclic_u=closed
 if smooth:
  sp.bezier_points.add(len(pts)-1)
  for k,v in zip(sp.bezier_points,pts):k.co=v;k.handle_left_type='AUTO';k.handle_right_type='AUTO'
 else:
  sp.points.add(len(pts)-1)
  for k,v in zip(sp.points,pts):k.co=(*v,1)
 return obj(a.name,d,a=a)
def ring(p,r,w,a,axis='y'):
 x,y,z=p;return pipe([(x+r*cos(i*tau/64),y+(0 if axis=='y' else r*sin(i*tau/64)),z+(r*sin(i*tau/64) if axis=='y' else 0)) for i in range(64)],w,a,True)
def label(txt,p,h,a,rot=(pi/2,0,0),depth=.004):
 d=B.data.curves.new('标记','FONT');d.body=txt;d.align_x='CENTER';d.align_y='CENTER';d.size=h;d.extrude=depth;d.bevel_depth=.001
 return obj(txt,d,p,a,rot)
def light(p,c,w,size=1,target=None,kind='AREA',sy=None):
 l=B.data.lights.new('光 • '+c,kind);l.color=rgb(c)[:3];l.energy=w
 if kind=='AREA':
  l.shape='RECTANGLE' if sy else 'DISK';l.size=size
  if sy:l.size_y=sy
 elif kind=='POINT':l.shadow_soft_size=size
 elif kind=='SUN':l.angle=size
 return obj(l.name,l,p,rot=(Vector(target)-Vector(p)).to_track_quat('-Z','Y').to_euler() if target else None)
def point(p,c,w,s=.3):light(p,c,w,s,kind='POINT')
def fog(p,d,amount,c='d3e3ef',an=.27):
 a=B.data.materials.new('浮尘');a.use_nodes=True;t=a.node_tree;t.nodes.clear();f=new(t,'VolumeScatter',-250,0);f.inputs[0].default_value=rgb(c);f.inputs[1].default_value=amount;f.inputs[2].default_value=an
 t.links.new(f.outputs[0],new(t,'OutputMaterial').inputs['Volume']);o=box(p,d,a);o.display_type='WIRE'
def sky(c,power=1):
 w=B.data.worlds.new('天光');S.world=w;w.use_nodes=True;b=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND');b.inputs[0].default_value=rgb(c);b.inputs[1].default_value=power
 return b
def init(i):
 global S,cream,black,metal,brass,oak,red,ink,bulb,cold,ruby,paper,plaster,timber
 B.ops.wm.read_factory_settings(use_empty=True);S=B.context.scene;S.name=['01 退潮游泳馆','02 昨天旅社','03 暑假延长','04 海底末班车','05 归航灯塔'][i];R.seed(451+i)
 S.render.engine='CYCLES';S.cycles.device='GPU'
 c=B.context.preferences.addons['cycles'].preferences;c.compute_device_type='OPTIX';c.get_devices()
 for d in c.devices:d.use=(d.type=='OPTIX')
 if not any(d.use for d in c.devices):S.cycles.device='CPU'
 S.cycles.use_denoising=True;S.cycles.denoiser='OPTIX' if S.cycles.device=='GPU' else 'OPENIMAGEDENOISE';S.cycles.use_auto_tile=False;S.cycles.max_bounces=6;S.cycles.diffuse_bounces=3;S.cycles.glossy_bounces=3;S.cycles.volume_bounces=1;S.cycles.sample_clamp_indirect=5;S.cycles.use_light_tree=True
 S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
 S.render.resolution_percentage=100;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGB'
 S.use_nodes=True;t=S.node_tree;t.nodes.clear();rs=t.nodes.new('CompositorNodeRLayers');rs.location=(-400,0)
 g=t.nodes.new('CompositorNodeGlare');g.glare_type='FOG_GLOW';g.quality='HIGH';g.size=8;g.threshold=1.5;g.mix=-.55;g.location=(-120,0)
 final=t.nodes.new('CompositorNodeComposite');final.location=(150,0);t.links.new(rs.outputs[0],g.inputs[0]);t.links.new(g.outputs[0],final.inputs[0])
 group('01 建筑')
 cream=mat('乳白烤漆','ede2c9',.32,noise=.15);black=mat('炭黑','151a21',.36,.26);metal=mat('不锈钢','bcc7ce',.20,.86,noise=.18,scale=25,bump=.001)
 brass=mat('旧黄铜','d8a462',.26,.78,noise=.23,scale=8,bump=.002);oak=mat('胡桃木','633120',.34,noise=.49,scale=8,bump=.006)
 timber=mat('蜂蜜色木纹','b77041',.4,noise=.41,scale=9,bump=.004);red=mat('朱漆','b82415',.28,.05,noise=.13);ink=mat('孔雀蓝','124352',.26,.1,noise=.19)
 bulb=mat('暖色发光玻璃','ffcf87',.26,e=6);cold=mat('白昼灯管','d0f9ff',.29,e=5);ruby=mat('信号红','ff2107',.25,e=5);paper=mat('信纸','fff5d5',.64);plaster=mat('斑驳灰泥','cfccba',.74,noise=.36,scale=1.5,bump=.028)
def water(z,h,c,sz=65,m=.24):
 a=mat('水面 • 波纹',c,.082,m,noise=.18,scale=2.6,trans=.62,bump=h)
 box((0,3,z-.05),(sz,sz,.10),a)
def arch(x,y,r,base,top,depth,a,trim):
 for side in [-1,1]:
  vs=[];fs=[]
  for j in range(33):
   t=pi*j/64;xx=x+side*r*cos(t);z=base+r*sin(t)
   vs.extend([(xx,y+s*depth/2,zz) for s,zz in [(-1,z),(1,z),(1,top),(-1,top)]])
   if j:
    k=j*4;fs.extend([(k-4+i,k-4+(i+1)%4,k+(i+1)%4,k+i) for i in range(4)])
  bevel(mesh('拱顶',vs,fs,a),.006)
 for s in [-1,1]:pipe([(x-r,y+s*depth/2,0)]+[(x-r*cos(i*pi/64),y+s*depth/2,base+r*sin(i*pi/64)) for i in range(65)]+[(x+r,y+s*depth/2,0)],.035,trim)
def clock(x,y,z,r):
 rod((x,y+.07,z),(x,y-.05,z),r,brass,64,b=.018);rod((x,y-.052,z),(x,y-.06,z),r*.91,paper,64)
 for i in range(12):
  t=tau*i/12;box((x+sin(t)*r*.76,y-.066,z+cos(t)*r*.76),(.04*r,.015,.15*r),ink,rot=(0,t,0))
 for t,ll in [(pi*.33,.58),(4.5,.79)]:pipe([(x,y-.09,z),(x+r*ll*sin(t),y-.09,z+r*ll*cos(t))],.036*r,black)
 ell((x,y-.102,z),(.06*r,.024,.06*r),red)
def balloon(p,r):
 x,y,z=p;latex=mat('猩红气球','f3140a',.19,.14,e=.16)
 ell(p,(r,r,1.24*r),latex,48);rod((x,y,z-1.2*r),(x,y,z-1.37*r),.013,latex,12,.048)
 pipe([(x,y,z-1.33*r),(x-.09,y+.06,z*.53),(x+.15,y+.04,z*.28),(x+.02,y+.07,.04)],.006,cream,smooth=True)
def pool():
 sky('88d1fa',.78)
 tile=lambda axis:mat('釉面砖 • '+axis,'deeee5',.24,noise=.27,scale=2.2,tile=.205,axis=axis,bump=.002)
 tx,ty,tz=map(tile,'xyz')
 blue=mat('池底','29a7ab',.29,noise=.22,tile=.14,bump=.003)
 box((0,2,-.74),(24,36,.26),blue)
 for s in [-1,1]:
  box((s*8,2,.04),(4,30,.38),tz,.036)
  box((s*6,2,-.21),(.18,30,.85),ink,.032)
  for z,h in [(1.55,3.1),(7.4,2.1)]:box((s*10,2,z),(.4,30,h),tx,.02)
  for y in range(-13,18,3):
   box((s*10,y,4.65),(.6,.30,3.5),cream,.032)
   for dy in [.8,1.6,2.4]:box((s*10,y+dy,4.65),(.13,.048,3.5),ink)
  for z in [3.05,4.52,6.35]:box((s*10,2,z),(.54,30,.105),ink)
  for y in [-9,-3,3,9,15]:
   box((s*4.65,y,3.8),(1.23,1.23,8.8),ty,.042)
   for z,h in [(.45,.42),(.87,.08),(6.45,.13),(7.5,.4)]:box((s*4.65,y,z),(1.26,1.26,h),ink,.015)
   label('%02d'%((y+9)//3+(1 if s<0 else 2)),(s*4.65,y-.624,2.48),.72,ink)
   box((s*4.65,y,7.86),(1.8,1.8,.7),cream,.08)
   for z in [5.7,6.0]:rod((s*5.44,y-3,z),(s*5.44,y+3,z),.092,metal)
   box((0,y,8.18),(20,.53,.5),plaster,.05)
 box((0,2,8.54),(21,31,.32),plaster)
 for y in range(-10,17,4):
  for x in [-2.8,2.8]:
   box((x,y,8.1),(.24,2.5,.13),metal,.03);box((x,y,8),(.18,2.4,.09),cold,.02)
 for y in [-12,14]:
  for j in [-1,1]:
   box((j*6.7,y,3.9),(7.4,.62,9),ty,.017);box((j*6.7,y-.32,.84),(7.4,.045,.18),ink)
  arch(0,y,3,3.5,8.4,.62,ty,ink)
 for y in [-9,-5]:
  for s in [-1,1]:box((s*6.1,y,4),(7.8,.65,8.75),ty,.02)
  arch(0,y,2.2,2.6,8.4,.65,ty,ink)
 group('02 反射与深水')
 water(.095,.065,'53cbcb',68,.14)
 for x in [-3.05,3.05]:
  pipe([(x,-11,.106),(x,14,.106)],.017,metal)
  for i in range(71):
   y=-11+.35*i;rod((x,y,.113),(x,y+.24,.113),.078,red if i%6<2 else cream,12,b=.012)
 for s,y in [(-1,1),(1,6),(-1,11)]:
  for j in [-.38,.38]:pipe([(s*6.68,y+j,.23),(s*6.64,y+j,.85),(s*6.19,y+j,1.06),(s*5.68,y+j,.84),(s*5.64,y+j,-.5)],.046,metal,smooth=True)
  for z in [.01,.29,.54]:rod((s*5.64,y-.38,z),(s*5.64,y+.38,z),.038,metal)
 for i in range(12):box((0,12.1+i*.5,.02+i*.18),(5.8,.53,.2),tz,.022)
 box((0,17.15,3.55),(1.88,.22,3.2),ink,.05);box((0,17.01,3.55),(1.6,.1,3.02),bulb,.018)
 for x in [-3.8,3.8]:
  for y in [-1,6,11]:point((x,y,-.25),'5dfffc',105,.24)
 group('03 失物与天光')
 balloon((1.68,6,1.94),.43)
 light((-15,-6,6.4),'ffe6bc',9,.046,(0,0,0),'SUN')
 light((0,16,5.3),'ffe6cb',1060,4.4,(0,4,1))
 light((-9,1,5),'acf8ff',320,9,(2,5,0),sy=2.8)
 fog((0,2,4.5),(23,33,8.7),.014,'c1e4e6')
 return [(0,-7.8,1.45),(0,-.55,1.52),(-.4,5.2,1.46)],(-.8,-2.55,1.17),(.25,7,2.48)

def hotel():
 sky('353242',.4);S.view_settings.exposure=-1.38
 rose=mat('褪色的墙纸','d58d75',.71,noise=.34,scale=3)
 floor=mat('拼花地面','342629',.21,noise=.51,scale=3.5,tile=.46,bump=.004)
 rug=mat('丝绒','842022',.85,noise=.63,scale=31,bump=.011)
 mint=mat('青绿漆','20535a',.32,noise=.32,scale=5,bump=.003)
 alab=mat('灯罩','ffe2a2',.32,e=4)
 box((0,6,-.14),(8,58,.28),floor);box((0,6,3.79),(8,58,.3),plaster)
 box((0,6,.015),(1.68,56,.03),rug,.01)
 for i in range(-22,33):
  for s in [-1,1]:
   for w in [.74,.79]:box((w*s,i+.5,.033),(.013,1,.004),brass)
   pipe([(s*x,i+y,.035) for x,y in [(.57,0),(.38,.18),(.55,.34),(.64,.24),(.22,.12),(0,.5),(.22,.88),(.64,.76),(.55,.66),(.38,.82),(.57,1)]],.007,timber)
 for s in [-1,1]:
  box((s*2.12,6,1.88),(.24,58,3.76),rose)
  for x,z,w,h,a in [(2,.55,.13,1.1,mint),(1.92,.12,.12,.22,oak),(1.93,1.09,.13,.096,brass),(1.93,1.02,.08,.051,oak),(1.91,3.52,.24,.22,cream),(1.82,3.45,.085,.06,brass)]:
   box((s*x,6,z),(w,58,h),a,.018)
  for j in range(-39,69):
   if abs(j%10-5)<1.6:continue
   box((s*1.92,j*.5,.59),(.06,.042,.84),oak,.01)
   box((s*1.999,j*.5,2.23),(.012,.012,2.24),timber)
 group('02 拱门 • 壁灯')
 for i in range(-4,7):
  y=i*5
  arch(0,y,1.51,1.89,3.66,.38,rose,brass)
  for s in [-1,1]:
   box((1.77*s,y,1.83),(.52,.38,3.66),rose,.025)
   for z,h,a in [(.14,.28,oak),(1.06,.12,brass),(1.91,.13,cream),(2.02,.042,brass)]:box((s*1.77,y,z),(.61,.47,h),a,.02)
   for k in [-1,1]:
    box((s*1.72,y+.23*k,2.51),(.15,.09,.72),brass,.03)
    rod((1.72*s,y+.32*k,2.26),(1.72*s,y+.32*k,2.8),.109,alab,24)
    for h in [2.24,2.82]:rod((s*1.72,y+.32*k,h-.03),(s*1.72,y+.32*k,h+.03),.14,brass,24,b=.012)
    if abs(y)<17: point((s*1.57,y+.58*k,2.56),'ffd292',42 if i!=1 else 7,.28)
   u=y+2.5
   box((s*1.907,u,1.32),(.12,1.38,2.64),oak,.026)
   for k in [-1,1]:box((s*1.8,u+.635*k,1.31),(.145,.135,2.62),brass,.022)
   for z,h,a in [(2.64,.16,oak),(2.57,.046,brass),(2.42,.23,brass)]:box((s*1.81,u,z),(.13,1.47 if z>2.5 else .43,h),a,.012)
   label('3%02d'%((i+4)*2+(1 if s<0 else 2)),(s*1.736,u,2.42),.158,black,(pi/2,0,-s*pi/2))
   for z,h in [(.54,.77),(1.66,1.13)]:
    box((s*1.832,u,z),(.063,.93,h),timber,.021);box((s*1.80,u,z),(.037,.865,h-.067),oak,.013)
   ell((1.752*s,u-.42,1.02),(.094,.074,.074),brass)
  if i%2==0:
   rod((0,y+2.5,3.22),(0,y+2.5,3.64),.022,brass);ell((0,y+2.5,3.18),(.31,.31,.21),alab);ring((0,y+2.5,3.15),.31,.022,brass,'z')
   light((0,y+2.5,2.9),'ffe1ad',56,1.2)
 group('03 钟与黄铜行李车')
 x=-1.06;y=6.31
 box((x,y,.28),(1.06,.73,.12),brass,.045)
 for dx in [-.42,.42]:
  for dy in [-.25,.25]:ell((x+dx,y+dy,.145),(.085,.11,.12),black)
 for dy in [-.34,.34]:
  pipe([(x+dx,y+dy,h) for dx,h in [(-.49,.32),(-.49,1.65),(-.32,1.91),(0,2),(.32,1.91),(.49,1.65),(.49,.32)]],.034,brass,smooth=True)
 for j,a in enumerate([oak,red,ink]):
  box((x,y,.49+j*.3),(.95-j*.09,.54,.29),a,.046)
  for s in [-1,1]:box((x+s*.26,y,.49+j*.3),(.038,.558,.31),brass,.012)
  box((x,y-.29,.49+j*.3),(.2,.065,.052),brass,.014)
 clock(x,y-.38,1.62,.36)
 point((-.73,5.16,2),'fff1c7',22)
 for i in range(16):
  y=U(9,26);x=U(-1.3,1.3)
  box((x,y,U(.7,2.8)),(.3,.012,.45),paper,.005,(U(-1,1),U(-1,1),U(-1,1)))
 box((0,31,1.86),(4.2,.17,3.72),cold);light((0,29,2),'4ae2ff',320,3,(0,0,1.2));light((0,13,3.43),'6cf4ff',94,2.2)
 fog((0,5,1.8),(4.5,58,3.8),.023,'f6dfd6')
 return [(0,-6.6,1.53),(.2,.79,1.56),(.58,6.37,1.49)],(.46,1.02,1.42),(-.49,7,1.62)

def meadow(w,l,count,z=0):
 grass=[mat('草叶'+str(i),h,.76,noise=.14,scale=4) for i,h in enumerate(['50681d','92a83e','395525','b5b33a'])]
 box((0,0,z-.045),(w,l,.092),grass[2])
 white=mat('雏菊','fffbeb',.6,e=.16);orange=mat('花蕊','ff9b19',.43,e=.15)
 for a in grass:
  vs=[];fs=[]
  for _ in range(count):
   x=U(-w/2,w/2);y=U(-l/2,l/2);h=U(.05,.27)*(.33 if abs(x)<.93 else 1);t=U(0,tau);dx=cos(t)*.018;dy=sin(t)*.018;u=sin(t)*h*.4;v=-cos(t)*h*.4
   j=len(vs);vs.extend([(x-dx,y-dy,z),(x+dx,y+dy,z),(x+dx*.55+u*.45,y+dy*.55+v*.45,z+h*.65),(x-dx*.55+u*.45,y-dy*.55+v*.45,z+h*.65),(x+u,y+v,z+h)])
   fs.extend([(j,j+1,j+2,j+3),(j+3,j+2,j+4)])
  mesh('草丛',vs,fs,a)
 sets=[[[],[]] for _ in range(4)]
 def face(i,points):
  vs,fs=sets[i];fs.append(tuple(range(len(vs),len(vs)+len(points))));vs.extend(points)
 for _ in range(count//30):
  x=U(-w/2,w/2);y=U(-l/2,l/2);h=U(.17,.48);r=U(.032,.079)
  if abs(x)<.83:continue
  face(0,[(x-.009,y,z),(x+.009,y,z),(x+.007,y,z+h),(x-.007,y,z+h)])
  t=U(.1,1);u=U(-.56,.56)
  def pet(a,k,d=0):
   return (x+cos(a)*r*k,y+sin(a)*r*k*cos(t),z+h+sin(a)*r*k*sin(t)+d+cos(a)*r*k*u)
  face(1,[pet(j*tau/10,.33,.005) for j in range(10)])
  m=2 if R.random()>.19 else 3
  for j in range(8):
   a=j*pi/4;face(m,[pet(a,.15),pet(a-.31,.85,.01),pet(a,1,.018),pet(a+.31,.85,.01)])
 for (vs,fs),a in zip(sets,[grass[0],orange,white,red]):mesh(a.name,vs,fs,a)
def summer():
 sky('b7deff',1.09);S.view_settings.exposure=-.23
 wall=mat('象牙墙纸','e4c889',.81,noise=.21,scale=1.68)
 sea=mat('湖绿','449080',.46,noise=.34,scale=4)
 chalk=mat('墨绿黑板','244738',.87,noise=.38,scale=6)
 sheer=mat('纱帘','fff2cf',.65,trans=.42)
 box((0,0,6.66),(14,19,.32),cream)
 for s in [-1,1]:
  box((0,s*9,3.25),(14,.3,6.55),wall)
  box((0,s*8.8,.79),(14,.19,1.6),sea);box((0,s*8.67,1.57),(14,.11,.13),oak,.018)
  for z,h in [(.5,1),(6.12,.84)]:
   box((6.94*s,0,z),(.4,18,h),wall)
  for y in [-9,-6,-3,0,3,6,9]:
   box((6.89*s,y,3.36),(.56,.28,4.8),cream,.02)
   box((0,y,6.37),(14,.32,.36),plaster,.025)
   for j in [1,2]:box((6.8*s,y+j,3.36),(.16,.066,4.8),cream)
  for z in [1.02,2.43,4.56,5.73]:box((6.77*s,0,z),(.25,18,.098),cream,.018)
  for y in [-6,-3,0,3,6]:
   vs=[];fs=[]
   for j in range(31):
    for i in range(19):
     f=j/30;t=i/18
     vs.append((s*(6.54-.13*sin(t*23+f)-f*f*(.45+.34*sin(f*6+y)+.23*cos(4*t))),y+(t-.52)*(.78+f*.36)+.42*f*sin(y),5.91-f*5.28+.09*sin(t*17)*f))
     k=j*19+i
     if i*j:fs.append((k-20,k-19,k,k-1))
   mesh('随风的白纱',vs,fs,sheer)
 box((0,8.71,2.59),(7.5,.22,2.72),oak,.05);box((0,8.556,2.59),(7.29,.14,2.51),chalk,.023)
 label('J U L Y    3 2',(0,8.46,2.78),.58,paper)
 label('1 9 9 8     /     S U M M E R',(0,8.458,2.18),.18,paper)
 for x in [-5.2,5.2]:
  box((x,8.56,1.58),(1.66,.27,3.16),oak,.052);box((x,8.39,1.56),(1.49,.11,3),sea,.03)
  box((x,8.31,2.12),(1.18,.04,1.12),bulb,.015);ell((x+.58,8.26,1.16),(.088,.09,.09),brass)
 for x in [-3,3]:
  for y in [-5,0,5]:
   for dx in [-.69,.69]:rod((x+dx,y,5.27),(x+dx,y,6.55),.012,metal)
   box((x,y,5.26),(1.85,.25,.16),cream,.025);box((x,y,5.17),(1.74,.18,.05),cold)
 group('02 夏日草坡');meadow(13.77,17.92,26600)
 group('03 课桌和钢琴')
 def desk(x,y,z,r):
  def part(dx,dy,dz,d,a,b=.012):
   v=Euler(r).to_matrix()@Vector((dx,dy,dz));box((x+v.x,y+v.y,z+v.z),d,a,b,r)
  part(0,0,.81,(1.05,.62,.075),timber,.026);part(0,0,.68,(.94,.54,.19),oak)
  part(0,-.69,.49,(.55,.49,.074),timber);part(0,-.91,.86,(.57,.075,.27),timber)
  for i in [-1,1]:
   for j in [-1,1]:
    part(i*.44,j*.205,.32,(.054,.054,.66),sea);part(i*.22,-.69+j*.19,.25 if j>0 else .48,(.04,.04,.5 if j>0 else .86),sea)
 for i in [-2,-1,1,2]:
  for j in range(5):
   floating=(i,j) in [(-2,2),(1,4),(2,1)]
   desk(i*2.04,-5.83+j*2.39,U(2.15,3.46) if floating else .02,(.31,.45,U(-1,1)) if floating else (0,0,U(-.09,.09)))
 x=0;y=5.9
 box((x,y,1),(2.35,.56,1.94),oak,.052);box((x,y-.29,1.47),(2.17,.058,.67),timber,.02)
 for z in [1.94,1.08,.82,.22]:box((x,y-.09,z),(2.44,.68 if z==1.08 else .94,.074),oak,.02)
 for dx in [-1.075,1.075]:rod((dx,y-.53,.05),(dx,y-.53,.88),.074,oak,16,.096,b=.012)
 for j in range(52):
  xx=x-1.019+j*.04
  box((xx,y-.54,.905),(.038,.32,.068),cream,.003)
  if j%7 in [0,2,3,5,6]:box((xx+.02,y-.473,.964),(.021,.17,.054),black,.004)
 for dx in [-.11,0,.11]:box((x+dx,y-.47,.17),(.06,.25,.035),brass,.013)
 label('T I D E',(x,y-.338,1.21),.076,brass)
 box((0,4.6,.51),(1.21,.48,.14),red,.05)
 for s in [-1,1]:
  for k in [-1,1]:box((.5*s,4.6+.17*k,.26),(.068,.068,.52),oak)
 def plane(x,y,z,sz,r,a):
  rot=Euler(r).to_matrix();vs=[rot@(Vector(p)*sz) for p in [(0,.77,0),(-.54,-.47,.06),(-.08,-.31,.03),(0,-.43,-.18),(.08,-.31,.03),(.54,-.47,.06)]]
  mesh('纸飞机',vs,[(0,1,2),(0,2,3),(0,3,4),(0,4,5)],a,(x,y,z))
 for i in range(35):
  plane(U(-5.6,5.6),U(-7,7),U(2.8,5.8),U(.21,.69),(U(-.72,.73),U(-.92,.97),U(-2.5,1.7)),paper)
 plane(-1.13,3.91,1.77,.92,(.34,.26,-1.03),red)
 light((-10,5,5.56),'ffe5a7',13,.07,(0,0,0),'SUN');light((-6.52,2,3.51),'ffecc8',840,10,(0,1,1),sy=4)
 fog((0,0,3.3),(14.6,18.2,7),.022,'ffedca',.36)
 return [(0,-7.24,1.47),(.2,-.37,1.51),(-.02,3.48,1.38)],(1.13,-2.74,1.45),(-.78,5,2.14)

def station():
 sky('134369',.26);S.view_settings.exposure=.12
 tile=mat('湿站台','4c666f',.18,.22,noise=.49,scale=2.3,tile=.54,bump=.005)
 yellow=mat('警示黄','ffb11b',.44,noise=.24)
 train=mat('夜车铝板','9aadb0',.23,.68,noise=.28,scale=12,bump=.002)
 orange=mat('夕阳橙','e4591d',.26,.24)
 glass=mat('灯窗','ffbd75',.22,.15,e=2)
 aqua=mat('水母 • 透光膜','69ecff',.18,.18,e=1.13,trans=.56)
 fiber=mat('触须','64d6ff',.28,.15,e=1.2)
 box((0,0,-.53),(6.6,74,1.06),tile,.046)
 for s in [-1,1]:
  box((s*3,0,.014),(.25,74,.028),yellow);box((s*2.64,0,.011),(.062,74,.023),cream)
  for i in range(-135,135):box((s*2.97,i*.24,.036),(.19,.046,.013),yellow)
 for y in range(-27,31,6):
  x=-2.03
  box((x,y,4.1),(.58,.62,8.2),ink,.04)
  for z,h,a,w in [(1.03,.58,orange,.61),(1.43,.055,cream,.64),(.19,.38,metal,.74),(7.1,1,black,.78)]:
   box((x,y,z),(w,w+.03,h),a,.019)
  label('04',(x,y-.32,2.04),.33,paper)
  box((0,y,7.64),(18,.4,.68),black,.06)
  for xx in [-1.78,1.78]:
   box((xx,y+2.9,6.92),(.17,5.66,.14),metal);box((xx,y+2.9,6.82),(.13,5.59,.08),cold)
  if y%12==0:
   box((0,y,4.35),(3.8,.29,.93),black,.08)
   for dx in [-1.61,1.61]:rod((dx,y,4.7),(dx,y,7.45),.036,metal)
   label('04    /    LOW  TIDE     >',(0,y-.16,4.41),.276,cold)
   box((0,y-.16,4.07),(3.52,.02,.064),orange)
   light((0,y-.3,6.56),'76f6ff',490,4.6)
 box((0,0,8.25),(23,75,.46),black)
 group('02 末班车')
 for i in range(-4,6):
  y=6*i
  box((-5.17,y,1.42),(3.24,5.93,3.43),train,.23);box((-3.538,y,.58),(.063,5.86,.4),orange,.028)
  for z in [2.83,2.96,.19,.31,.84]:box((-3.524,y,z),(.06,5.86,.052),ink,.014)
  for a in [-.49,.49]:
   box((-3.512,y+a,1.32),(.085,.955,2.56),black,.03)
   box((-3.46,y+a,1.32),(.042,.89,2.49),train,.038)
   box((-3.43,y+a,1.79),(.039,.63,1.19),glass,.017)
  for a in [-1.96,1.96]:
   box((-3.521,y+a,1.83),(.11,1.69,1.29),black,.045);box((-3.461,y+a,1.83),(.048,1.56,1.16),glass,.02)
   box((-3.42,y+a,2.11),(.04,1.54,.046),metal)
   box((-3.42,y+a,1.29),(.041,1.55,.092),oak)
  light((-3.28,y,1.68),'ff9147',141,4.6,(.5,y,1),sy=1.4)
 for y in [-8,2,9,15]:
  for x in [-1.24,-.5,.24]:
   box((x,y,.49),(.68,.61,.11),orange,.05);box((x,y+.28,.87),(.68,.102,.76),orange,.042,(-.11,0,0))
   rod((x,y,0),(x,y,.46),.064,metal)
 group('03 通话亭')
 x=1.89;y=4.1
 box((x,y,.67),(.55,.46,1.34),ink,.035);box((x,y,1.72),(.94,.66,1.45),red,.082)
 box((x,y-.345,1.68),(.78,.07,1.13),black,.034);box((x,y-.39,2.11),(.61,.05,.176),cold,.022)
 label('PHONE',(x,y-.423,2.11),.129,ink)
 for i in range(12):box((x+.025+i%3*.093,y-.42,1.77-i//3*.094),(.076,.04,.075),metal,.01)
 pipe([(x-.22,y-.49,1.98),(x-.256,y-.48,1.64),(x-.215,y-.49,1.34)],.062,red,smooth=True)
 for z in [1.93,1.37]:rod((x-.206,y-.51,z),(x-.206,y-.63,z),.076,red,24,.118)
 pipe([(x-.19,y-.52,1.33),(x-.25,y-.51,.82),(x+.1,y-.48,.79),(x+.22,y-.45,1.22)],.017,black,smooth=True)
 point((1.63,3.24,2.35),'ff6253',34)
 group('04 倒悬之海');water(-.65,.038,'144871',160,.54)
 for i in range(19):
  x=U(6,21);y=U(-21,26);z=U(2,10);r=U(.42,2.6)
  if i==0:x,y,z,r=7.46,6.84,4.75,2.15
  vs=[];fs=[]
  for k in range(14):
   for j in range(48):
    a=tau*j/48;t=k*.139;w=r*sin(t)*(1+.039*sin(a*12))
    vs.append((x+w*cos(a),y+w*sin(a),z+r*(cos(t)*.72+.058*cos(a*12)*sin(t))))
    v=k*48+j
    if k:fs.append((v-48,v-48+(1 if j<47 else -47),v+(1 if j<47 else -47),v))
  o=mesh('月水母',vs,fs,aqua)
  for f in o.data.polygons:f.use_smooth=True
  for h in range(21):
   a=h*2.4;w=r*U(.2,.92);l=U(.77,1.84);pts=[]
   for j in range(10):
    k=j/9;pts.append((x+w*cos(a)+r*.17*sin(k*7+a),y+w*sin(a)+k*r*.35,z+r*(.19-k*l)))
   pipe(pts,r*U(.003,.012),fiber,smooth=True)
  if i<7:point((x,y,z-.3),'33ccff',84*r,.9)
 fog((0,0,4.6),(50,79,13),.043,'6bcbea')
 return [(.4,-5.14,1.55),(.65,.85,1.62),(.64,5.81,1.55)],(.57,-4.58,1.47),(1.43,5.2,2.45)

def beacon():
 b=sky('ffbb91',1.18);t=S.world.node_tree
 geo=new(t,'TexCoord',-980,0);s=new(t,'SeparateXYZ',-760,0);r=new(t,'ValToRGB',-360,0);k=new(t,'Math',-570,0);k.operation='MULTIPLY';k.inputs[1].default_value=1
 t.links.new(geo.outputs['Generated'],s.inputs[0]);t.links.new(s.outputs[2],k.inputs[0]);t.links.new(k.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],b.inputs[0])
 rc=r.color_ramp;rc.elements[0].color=rgb('ffd5a1');rc.elements[1].color=rgb('192f69')
 for h,c in [(.09,'ff9574'),(.196,'d57095'),(.38,'6b5da0'),(.71,'3c4f8b')]:rc.elements.new(h).color=rgb(c)
 water(-.17,.022,'193c62',460,.72)
 sunset=mat('日落','ffca80',.26,e=4.6)
 ell((-34,94,11),(14,14,14),sunset,96)
 light((-42,99,21),'ff9674',3.3,.14,(0,0,0),'SUN')
 deck=mat('风化的栈道','60404a',.32,noise=.72,scale=7,bump=.018)
 for j in range(135):
  y=-20+j*.36
  box((0,y,U(-.014,.014)),(U(2.86,3.04),.349,.168),deck,.018,(0,U(-.012,.012),U(-.003,.003)))
  for x in [-1.25,1.25]:rod((x,y,.052),(x,y,.092),.023,metal,8)
 for s in [-1,1]:
  for y in range(-20,26,3):
   x=1.53*s
   rod((x,y,-.86),(x,y,.86),.11,oak,16,b=.016);rod((x,y,.77),(x,y,.88),.12,brass)
   if y%2==0:
    ell((x,y,.99),(.116,.116,.149),bulb)
    point((x,y,1.11),'ff9f4f',18,.12)
   pipe([(x,y,.71),(x,y+1.5,.37),(x,y+3,.71)],.029,timber,smooth=True)
 for i,y in enumerate(range(-38,101,9)):
  x=5.6+1.8*sin(y*.13)
  def post(y):return 5.6+1.8*sin(y*.13)
  rod((x,y,-1),(x,y,6.8),.124,oak,16,.082)
  for z in [5.65,6.2]:
   box((x,y,z),(2.18,.125,.15),oak)
   for dx in [-.95,-.48,.48,.95]:
    rod((x+dx,y,z),(x+dx,y,z+.29),.057,ink)
    pipe([(x+dx,y,z+.28),((x+post(y+9))*.5+dx,y+4.5,z-U(.38,1.28)),(post(y+9)+dx,y+9,z+.28)],.016,black,smooth=True)
 group('02 灯塔 • 归航')
 for j in range(95):
  a=U(0,tau);w=U(3,9)
  ell((w*cos(a),26+w*sin(a),-.12),(U(.54,1.46),U(.6,1.37),U(.31,1.05)),deck,10,(U(0,1.3),U(0,1.3),a))
 rod((0,26,-1),(0,26,1.04),5.2,plaster,48,b=.1)
 for i in range(6):
  z=1+i*1.96;rod((0,26,z),(0,26,z+1.96),3-i*.23,red if i%2 else plaster,48,3-(i+1)*.23,b=.02)
  x=.82*sin(i*3.5)
  if i>0:
   box((x,26-(3-i*.23)+.107,z+1.04),(.59,.36,1.06),ink,.082)
   box((x,26-(3-i*.23)-.08,z+1.04),(.39,.05,.89),bulb,.02)
 for z,r1,r2,a in [(12.75,1.68,2.14,ink),(13.15,2.4,2.4,black),(13.47,1.57,1.54,brass),(15.91,2.04,.18,ink)]:rod((0,26,z),(0,26,z+(.38 if z<15 else 1.64)),r1,a,48,r2)
 rod((0,26,13.71),(0,26,15.89),1.35,bulb,48)
 for i in range(24):
  a=i*pi/12
  if i%3==0:rod((1.45*cos(a),26+1.45*sin(a),13.52),(1.45*cos(a),26+1.45*sin(a),16),.086,black)
  rod((2.28*cos(a),26+2.28*sin(a),13.48),(2.28*cos(a),26+2.28*sin(a),14.42),.031,metal)
 for z in [14.42,13.88]:ring((0,26,z),2.28,.05,black,'z')
 rod((0,26,17.45),(0,26,19.4),.06,black);ell((0,26,17.75),(.27,.27,.31),brass)
 point((0,24.28,14.91),'ff9f4b',880,1.1)
 for i in range(6):box((0,18+i*.49,.09+i*.16),(3.6,.52,.29),plaster,.016)
 box((0,21.89,.82),(3.61,2.93,.4),plaster);box((0,22.94,2.61),(1.94,.26,3.46),ink,.06);box((0,22.77,2.58),(1.69,.12,3.17),bulb,.038)
 group('03 纸船与回声')
 vs=[(-.82,0,.41),(-.46,-.23,0),(.46,-.23,0),(.82,0,.41),(.46,.23,0),(-.46,.23,0),(0,0,.21),(0,0,.86),(-.4,0,.31),(.4,0,.31)]
 fs=[(0,1,2,3,6),(0,6,3,4,5),(1,5,4,2),(8,9,7),(8,7,6),(9,6,7)]
 for i in range(48):
  x,y,z=U(-23,24),U(-5,50),U(1.2,13)
  if abs(x)<3:continue
  mesh('折纸船',vs,fs,paper,(x,y,z),(U(-.42,.6),U(-.38,.38),U(-2,2)))
 mesh('最后的纸船',vs,fs,red,(-1.05,10.59,1.36),(.036,-.14,-.25))
 point((-1.31,9.74,2.26),'ffbc8e',45)
 for j in range(70):
  a=U(0,tau);x=U(-34,29);y=U(23,70);z=U(6,23);w=U(.11,.56)
  pipe([(x-w,y,z+.21*sin(a)),(x-.2,y,z+.1),(x,y,z),(x+.17,y,z+.11),(x+w,y,z+.19*sin(a))],.02,black,smooth=True)
 fog((0,17,7.1),(90,127,15),.0026,'ffb2ac')
 return [(0,-3,1.55),(.15,5.9,1.52),(0,12.03,1.52)],(.81,-10.3,1.31),(-1.61,24,7.05)
