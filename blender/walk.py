"""Rebuild the connected, editable 3D map from capture.cjs. Blender 4.2 LTS."""
import bpy, sys, json, base64
import numpy as np
from pathlib import Path
from mathutils import Vector
from math import radians
src=Path(sys.argv[sys.argv.index('--')+1]).resolve()
dst=src.parent/'潮汐失物处_暗潮六境.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=32
scene.cycles.use_denoising=True
scene.render.resolution_x=1920
scene.render.resolution_y=1080
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.world=bpy.data.worlds.new('海面余晖')
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.39,.43,.55,1)
bg.inputs[1].default_value=.32
groups=[]
for name in ['01 退潮游泳馆','02 昨天旅社','03 暑假延长','04 海底末班车','05 归航灯塔','06 无底河','07 夜花 · 单独启用','08 摄影机与灯光']:
    g=bpy.data.collections.new(name);scene.collection.children.link(g);groups.append(g)
atlas=bpy.data.images.load(str(src/'letters.png'))
atlas.filepath_raw='//letters.png'
atlas_data=(src/'letters.png').read_bytes()
atlas.pack(data=atlas_data,data_len=len(atlas_data))
assert all(f.filepath=='//letters.png' for f in atlas.packed_files)
mats={}
def material(i):
    if i in mats:return mats[i]
    name=['哑光','方砖','墙纸','木材','编织','金属','标牌','旧漆','灯芯','灯箱','草甸','地砖','水母','荧幕','气球','褶衣','花萼','釉牙','口腔'][i]
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    nodes=mat.node_tree.nodes;link=mat.node_tree.links.new
    bs=nodes.get('Principled BSDF')
    attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='色彩';attr.location=(-420,360)
    link(attr.outputs[0],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value={1:.21,5:.27,11:.28,14:.18}.get(i,.61)
    if i==5:bs.inputs['Metallic'].default_value=.76
    if i in (8,9,12,13):
        link(attr.outputs[0],bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value={8:1.2,9:6.2,12:1.6,13:1.31}[i]
    if i==6:
        tex=nodes.new('ShaderNodeTexImage');tex.image=atlas;tex.location=(-550,-220)
        link(tex.outputs['Alpha'],bs.inputs['Alpha'])
    if i in (1,2,3,7,11):
        uv=nodes.new('ShaderNodeTexCoord');uv.location=(-980,-130)
        n=nodes.new('ShaderNodeTexNoise');n.location=(-700,-80)
        n.inputs['Scale'].default_value=22 if i!=3 else 49
        link(uv.outputs['Object'],n.inputs['Vector'])
        b=nodes.new('ShaderNodeBump');b.location=(-250,-73)
        b.inputs['Strength'].default_value=.19;b.inputs['Distance'].default_value=.013
        link(n.outputs['Fac'],b.inputs['Height']);link(b.outputs[0],bs.inputs['Normal'])
    if i in (1,11):
        brick=nodes.new('ShaderNodeTexBrick');brick.offset=0;brick.location=(-700,640)
        brick.inputs['Scale'].default_value=2.25 if i==1 else .76
        brick.inputs['Mortar Size'].default_value=.012
        brick.inputs['Brick Width'].default_value=.5;brick.inputs['Row Height'].default_value=.5
        brick.inputs['Color1'].default_value=(1,1,1,1);brick.inputs['Color2'].default_value=(.87,.92,.92,1)
        brick.inputs['Mortar'].default_value=(.07,.093,.084,1)
        geo=nodes.new('ShaderNodeNewGeometry');geo.location=(-1750,650)
        split=nodes.new('ShaderNodeSeparateXYZ');split.location=(-1500,770)
        link(geo.outputs['Normal'],split.inputs[0])
        # Dominant axis projection on vertical or horizontal faces.
        pos=nodes.new('ShaderNodeSeparateXYZ');pos.location=(-1500,440);link(geo.outputs['Position'],pos.inputs[0])
        combine=nodes.new('ShaderNodeCombineXYZ');combine.location=(-900,530)
        for axis,component,other in [(0,0,1),(1,2,1)]:
            k=nodes.new('ShaderNodeMath');k.operation='ABSOLUTE';k.location=(-1330,820-axis*260)
            link(split.outputs[component],k.inputs[0])
            mix=nodes.new('ShaderNodeMixRGB');mix.location=(-1090,820-axis*260)
            link(k.outputs[0],mix.inputs[0]);link(pos.outputs[component],mix.inputs[1]);link(pos.outputs[other],mix.inputs[2])
            link(mix.outputs[0],combine.inputs[axis])
        link(combine.outputs[0],brick.inputs[0])
        blend=nodes.new('ShaderNodeMixRGB');blend.blend_type='MULTIPLY';blend.inputs[0].default_value=1.;blend.location=(-220,570)
        link(attr.outputs[0],blend.inputs[1]);link(brick.outputs[0],blend.inputs[2]);link(blend.outputs[0],bs.inputs['Base Color'])
    mats[i]=mat
    return mat
def array(s,n,dtype='<f4'):
    return np.frombuffer(base64.b64decode(s),dtype=dtype).reshape(-1,n)
for i,obj in enumerate(json.loads((src/'map.json').read_text(encoding='utf8'))):
    area=obj['area'];g=groups[area]
    p=array(obj['p'],3)
    matrix=np.array(obj['mat']).reshape(4,4).T
    v=p@matrix[:3,:3].T+matrix[:3,3]
    v=v[:,[0,2,1]].copy();v[:,1]*=-1
    f=array(obj['f'],3,'<u4')
    center=(v.min(0)+v.max(0))*.5
    mesh=bpy.data.meshes.new(g.name[:2]+' · '+str(i))
    mesh.from_pydata((v-center).tolist(),[],f.tolist());mesh.update()
    color=mesh.color_attributes.new(name='色彩',type='BYTE_COLOR',domain='POINT')
    col=np.ones((len(p),4),dtype=np.float32);col[:,:3]=array(obj['c'],3)
    color.data.foreach_set('color_srgb',col.reshape(-1))
    uv=mesh.uv_layers.new()
    uv.data.foreach_set('uv',array(obj['uv'],2)[f.ravel()].ravel())
    kind=array(obj['k'],1).flatten().astype(int)[f[:,0]]
    unique=np.unique(kind)
    for m in unique:mesh.materials.append(material(int(m)))
    mesh.polygons.foreach_set('material_index',np.searchsorted(unique,kind).astype(np.int32))
    o=bpy.data.objects.new(g.name[3:]+' · %03d'%i,mesh);o.location=center;g.objects.link(o)
groups[6].hide_render=True;groups[6].hide_viewport=True
for idx,y,z,w,d in [(0,8.5,-.004,24.2,27),(4,214,-.58,330,220)]:
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,y,z))
    plane=bpy.context.object;plane.name='水面'
    for g in list(plane.users_collection):g.objects.unlink(plane)
    groups[idx].objects.link(plane)
    plane.dimensions=(w,d,0)
    m=bpy.data.materials.new('涟漪');m.use_nodes=True;nodes=m.node_tree.nodes;link=m.node_tree.links.new;b=nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(.014,.086,.091,1);b.inputs['Roughness'].default_value=.123;b.inputs['Metallic'].default_value=.53
    n=nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=77;n.location=(-600,30)
    bump=nodes.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.069;bump.inputs['Strength'].default_value=.23;bump.location=(-270,50)
    link(n.outputs['Fac'],bump.inputs['Height']);link(bump.outputs[0],b.inputs['Normal']);plane.data.materials.append(m)
# Carry the shader's rotating current into the still project as a curved surface.
from math import sin,cos,tau,exp
verts=[];faces=[]
for i in range(84):
    radius=.27+i*.138
    for j in range(144):
        a=j*tau/144
        z=-.58-2.65*exp(-radius*.89)+.096*sin(9*a+radius*3.72)*exp(-radius*.115)
        verts.append((-10.5+radius*cos(a),174+radius*sin(a),z))
        if i>0:
            k=i*144+j;h=i*144+(j+1)%144
            faces.append((k-144,k,h,h-144))
mesh=bpy.data.meshes.new('引水口')
mesh.from_pydata(verts,[],faces);mesh.update()
for face in mesh.polygons:face.use_smooth=True
whirl=bpy.data.objects.new('逆流',mesh);groups[5].objects.link(whirl);mesh.materials.append(m)
# Match the outer vertices exactly, leaving a real opening over the throat.
rim=verts[-144:]
edge=[]
for x,y,z in rim:
    dx=x+10.5;dy=y-174
    scale=min((165+10.5 if dx>0 else 165-10.5)/max(abs(dx),1e-6),
              (324-174 if dy>0 else 174-104)/max(abs(dy),1e-6))
    edge.append((-10.5+dx*scale,174+dy*scale,-.58))
sea=bpy.data.meshes.new('远海')
sea.from_pydata(rim+edge,[],[(j,j+144,(j+1)%144+144,(j+1)%144) for j in range(144)])
sea.update();sea.materials.append(m)
plane.data=sea;plane.location=(0,0,0);plane.scale=(1,1,1)
def aim(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def area(x,y,z,power,color,r=4,target=None):
    l=bpy.data.lights.new('区域光','AREA');l.energy=power;l.color=color;l.shape='DISK';l.size=r
    o=bpy.data.objects.new(l.name,l);groups[7].objects.link(o);o.location=(x,y,z)
    if target:aim(o,target)
for s in (6.5,17):area(0,s,7.86,670,(.67,.97,1),5)
for s in (27,31.8,36.6,41.4,46.2):area(0,s,4.42,165,(1,.58,.285),2.5)
for s in (52,59,66):area(-8.43,s,5.5,800,(1,.85,.55),4,(1,s+3,1.2))
for s in (81,88,95,102,108):area(0,s,4.63,240,(.34,.73,1),3)
area(-6,125,17,5500,(1,.49,.28),16,(1,140,5))
for s in range(147,220,15):area(0,s,9.8,880,(.47,.87,.97),4)
area(-10.5,174,15,2100,(.35,.83,1.),9)
for j,(x,y,z,a,b,h) in enumerate([(.45,2.45,1.55,0,15,2.1),(-.2,25,2.9,-1,34,2.84),(2,50,2.75,-1,62,2.86),(1.2,81,1.61,-1,94,1.93),(0,111,1.63,0,148,5.45),(0,145,1.54,-1,163,4.3)]):
    camera=bpy.data.cameras.new(groups[j].name);camera.lens=17
    o=bpy.data.objects.new(camera.name,camera);groups[7].objects.link(o);o.location=(x,y,z);aim(o,(a,b,h))
    if j==0:scene.camera=o
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            a.spaces.active.region_3d.view_perspective='CAMERA'
            a.spaces.active.shading.color_type='VERTEX'
scene['使用说明']='六个梦境沿 Y 轴连续排列。第七组为夜花，默认关闭。摄影机见第八组。实时光照、程序动作和交互请在游戏运行。'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dst),compress=True,relative_remap=False)
print('SAVED',dst,len(bpy.data.objects))
