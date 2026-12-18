import bpy,sys
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(parents=True,exist_ok=True)
s=bpy.context.scene
s.render.image_settings.file_format="WEBP"
s.render.image_settings.color_mode="RGBA"
s.render.image_settings.quality=92
s.cycles.samples=12
s.render.resolution_percentage=45
s.render.film_transparent=True
for i in sorted({m.frame for m in s.timeline_markers}):
    p=out/f'{i}.webp'
    if p.is_file() and p.stat().st_size>800:continue
    s.frame_set(i)
    s.render.filepath=str(p)
    bpy.ops.render.render(write_still=True)
    assert p.is_file() and p.stat().st_size>800

