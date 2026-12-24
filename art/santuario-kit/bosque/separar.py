"""Split the complete studio kit into six independently openable metric asset files."""
import bpy, json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
source=ROOT/'Bosque-Santuario.blend'
assets={
 'Carvalho adulto':'Carvalho.blend',
 'Bétula dupla':'Betula.blend',
 'Abeto adulto':'Abeto.blend',
 'Macieira do pomar':'Macieira.blend',
 'Sub-bosque florido':'Sub-bosque.blend',
 'Rochas musgosas e raízes':'Rochas-musgosas.blend',
}
bpy.context.preferences.filepaths.save_version=0
for n,fn in assets.items():
 bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False)
 s=bpy.context.scene;s.camera=None
 for coll in list(s.collection.children):
  if not coll.name.endswith('/ '+n):
   for ob in list(coll.objects):bpy.data.objects.remove(ob,do_unlink=True)
   bpy.data.collections.remove(coll)
  else:
   for ob in coll.objects:ob.location=(0,0,0)
 # Keep the near version visible by default; the medium and far ones remain editable in Outliner.
 bpy.data.orphans_purge(do_recursive=True)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/fn),compress=True)
 # verify reload and true mesh geometry/metric scale
 bpy.ops.wm.open_mainfile(filepath=str(ROOT/fn),load_ui=False)
 s=bpy.context.scene
 assert s.unit_settings.system=='METRIC'
 assert len(s.collection.children)==3
 assert all(ob.type=='MESH' for c in s.collection.children for ob in c.objects)
 assert all(ob.location.length<1e-6 for c in s.collection.children for ob in c.objects)
 print('SEPARADO',fn, (ROOT/fn).stat().st_size)
