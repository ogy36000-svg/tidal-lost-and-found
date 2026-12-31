import bpy as B, sys, pathlib, json, os, time
P=pathlib.Path(__file__).resolve().parent
exec((P/'studio.py').read_text(encoding='utf-8-sig'))
params=sys.argv[sys.argv.index('--')+1:]
i=int(params[0]);init(i)
pts,cam,look=globals()[['pool','hotel','summer','station','beacon'][i]]()
group('00 镜头')
def camera(n,p,target=None):
 d=B.data.cameras.new(n);d.lens=23 if i!=4 else 29;d.clip_end=500
 if not target:d.type='PANO';d.panorama_type='EQUIRECTANGULAR'
 if not target and hasattr(d,'panorama_type'):d.panorama_type='EQUIRECTANGULAR'
 return obj(n,d,p,rot=(Vector(target)-Vector(p)).to_track_quat('-Z','Y').to_euler() if target else (pi/2,0,0))
main=camera('主镜头 • F12',cam,look)
others=[camera('360° • '+str(k+1),p) for k,p in enumerate(pts)]
S.camera=main;S.render.resolution_x=2560;S.render.resolution_y=1440;S.cycles.samples=64
S.cycles.adaptive_threshold=.022
for screen in B.data.screens:
 for ar in screen.areas:
  if ar.type=='VIEW_3D':
   a=ar.spaces.active;a.region_3d.view_perspective='CAMERA';a.overlay.show_overlays=False;a.shading.color_type='MATERIAL';a.clip_end=500
S.render.filepath='//画册/'+S.name+'.png'
S.render.image_settings.compression=24
B.context.preferences.filepaths.save_version=0
if 'save' in params:B.ops.wm.save_as_mainfile(filepath=str(out/(S.name+'.blend')),compress=True)
(P/f'cam{i}.json').write_text(json.dumps(pts))
def render(camera,x,y,samples,name):
 S.camera=camera;S.render.resolution_x=x;S.render.resolution_y=y;S.cycles.samples=samples;S.render.filepath=str(name)+'.png'
 now=time.time();B.ops.render.render(write_still=True);print('完成',name,round(time.time()-now,2),flush=True)
if 'test' in params:render(main,1000,562,8,P/f'test{i}')
if 'proof' in params:render(others[0],1600,800,5,P/f'proof{i}')
if 'print' in params:render(main,2560,1440,36,out/'画册'/S.name)
if 'pano' in params:
 for j,o in enumerate(others):render(o,3584,1792,14,P/f'p{i}{j}')
