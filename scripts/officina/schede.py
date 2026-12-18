import bpy,sys
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(parents=True,exist_ok=True)
s=bpy.context.scene
filtro=set(map(int,sys.argv[sys.argv.index("--")+2:]))
s.render.image_settings.file_format="WEBP"
s.render.image_settings.color_mode="RGBA"
s.render.image_settings.quality=92
s.cycles.samples=18
s.render.resolution_percentage=72
s.render.film_transparent=True
for i in sorted({m.frame for m in s.timeline_markers},key=lambda i:(i not in (75,31,20,25,38,55,56),-i)):
    if filtro and i not in filtro:continue
    p=out/f'{i}.webp'
    if p.is_file() and p.stat().st_size>800:continue
    s.frame_set(i)
    s.render.filepath=str(p)
    bpy.ops.render.render(write_still=True)
    assert p.is_file() and p.stat().st_size>800

