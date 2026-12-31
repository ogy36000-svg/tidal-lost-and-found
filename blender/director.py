# Assemble original, fully editable Cycles sets and a slow camera move per set.
import bpy as b, math
from mathutils import Vector
from pathlib import Path
p=Path(__file__).resolve().parent
out=p/'output'
b.ops.wm.read_factory_settings(use_empty=True)
blank=b.context.scene
b.context.preferences.filepaths.save_version=0
scenes=[]
for i,f in enumerate(sorted(out.glob('0[1-5] *.blend'))):
 with b.data.libraries.load(str(f),link=False) as (avail,append):
  append.scenes=avail.scenes
 s=append.scenes[0]
 scenes.append(s)
 b.context.window.scene=s
 s.frame_start=1;s.frame_end=144;s.render.fps=24;s.render.resolution_x=1920;s.render.resolution_y=1080;s.cycles.samples=28
 s.render.filepath='//镜头输出/'+s.name+'/frame_'
 s.cycles.denoiser='OPTIX'
 cam=s.camera
 start=cam.location.copy()
 direction=cam.rotation_euler.to_matrix()@Vector((0,0,-1))
 length=[9,6,7,9,34][i]
 focus=start+direction*length
 travel=[3.2,2.1,2.6,2.15,6.6][i]
 base=cam.data.lens
 for fr,factor in [(1,-.42),(72,0),(144,.58)]:
  s.frame_set(fr)
  cam.location=start+Vector(([-.76,.45,-.68,-.48,-1.12][i]*factor,travel*factor,.16*factor))
  look=focus+Vector(([1.12,.58,-1.1,2.81,-3.22][i]*factor,0,[.92,.25,1.41,1.11,1.9][i]*factor))
  cam.rotation_euler=(look-cam.location).to_track_quat('-Z','Y').to_euler()
  cam.data.lens=base+factor*1.65
  cam.keyframe_insert('location',frame=fr);cam.keyframe_insert('rotation_euler',frame=fr);cam.data.keyframe_insert('lens',frame=fr)
  s.timeline_markers.new({1:'入场',72:'主构图',144:'落幅'}[fr],frame=fr)
 for j,o in enumerate(s.objects):
  if o.name.startswith(('纸飞机','折纸船','最后的纸船')):
   r=o.rotation_euler.copy();v=o.location.copy()
   for fr in [1,36,72,108,144]:
    a=(fr-72)/144*math.tau
    o.location=v+Vector((.10*math.sin(a),.12*math.sin(a),.125*math.sin(a)*(1 if j%2 else -1)))
    o.rotation_euler.y=r.y+.137*math.sin(a)
    o.rotation_euler.z=r.z+.17*math.sin(a*.7)
    o.keyframe_insert('location',frame=fr);o.keyframe_insert('rotation_euler',frame=fr)
 s.frame_set(72)
 print(s.name,len(s.objects),s.camera.name,flush=True)
assert len(scenes)==5
b.context.window.scene=scenes[0];b.data.scenes.remove(blank)
for screen in b.data.screens:
 for ar in screen.areas:
  if ar.type=='VIEW_3D':
   a=ar.spaces.active;a.region_3d.view_perspective='CAMERA';a.overlay.show_overlays=False;a.shading.color_type='MATERIAL';a.clip_end=500
b.data.texts.new('打开先看.txt').write('潮汐失物处 · 五景摄影工程\n右上角切换场景，每景 6 秒，空格预览。第 72 帧是主构图。按 F12 单帧渲染。\n默认实体模式预览。灯光、材质、体积雾和水面在 Cycles 渲染下可见。\n')
b.ops.wm.save_as_mainfile(filepath=str(out/'潮汐失物处_五景摄影.blend'),compress=True)
b.ops.wm.open_mainfile(filepath=str(out/'潮汐失物处_五景摄影.blend'))
for i,s in enumerate(sorted(b.data.scenes,key=lambda x:x.name)):
 b.context.window.scene=s
 assert s.camera.animation_data and len(s.objects)>300
 assert sum(o.type=='CAMERA' for o in s.objects)==4
 assert s.render.engine=='CYCLES'
 s.render.resolution_percentage=22;s.cycles.samples=4
 s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=90
 for fr in [1,144]:
  s.frame_set(fr);s.render.filepath=str(p/f'check{i}_{fr}.jpg')
  b.ops.render.render(write_still=True)
print('PASS: 5 scenes, 20 cameras, 10 motion tests')
