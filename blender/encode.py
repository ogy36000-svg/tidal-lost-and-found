# Transcode the rendered panos. No external requests at runtime.
import imageio_ffmpeg, pathlib, subprocess as sp, sys
p=pathlib.Path(__file__).resolve().parent
def convert(src,dest,width,quality):
 if dest.exists() and dest.stat().st_mtime>src.stat().st_mtime:return
 sp.run([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-i',str(src),'-vf',f'scale={width}:-2:flags=lanczos','-frames:v','1','-c:v','libwebp','-quality',str(quality),str(dest)],check=True)
for f in sorted(p.glob('p??.png')):convert(f,f.with_suffix('.webp'),3584,90)
for i,f in enumerate(sorted((p/'output'/'画册').glob('*.png'))):
 convert(f,p/f'a{i}.webp',1680 if i==0 else 700,91)
 convert(f,p/f'v{i}.webp',1000,91)
