"""Re-export art from the *open* editable .blend without generating new meshes."""
import base64,json,struct,tempfile,sys
from pathlib import Path
import bpy
def sheets(plate,first,second,output):
    """In Blender, render each tile's emission in linear/raw space; no real-time baking."""
    previous=[(c.hide_render,c.hide_viewport) for c in (first,second)];old_path=plate.render.filepath
    try:
        with tempfile.TemporaryDirectory() as tmp:
            def image_values(enable,disable):
                enable.hide_render=False;enable.hide_viewport=False;disable.hide_render=True;disable.hide_viewport=True
                file=Path(tmp)/'plate.png';plate.render.filepath=str(file);bpy.ops.render.render(scene=plate.name,write_still=True)
                img=bpy.data.images.load(str(file));img.colorspace_settings.name='Non-Color';vals=list(img.pixels);bpy.data.images.remove(img);return vals
            a=image_values(first,second);b=image_values(second,first)
        values=[v for i in range(0,len(a),4) for v in (a[i],b[i],a[i+2],1)]
        im=bpy.data.images.get('Matriz · relva/saibro/palha') or bpy.data.images.new('Matriz · relva/saibro/palha',width=256,height=256)
        im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(values);im.filepath_raw=str(output);im.file_format='PNG';im.save()
        if im.packed_file:im.unpack(method='REMOVE')
        im.pack();im.filepath='//../../src/render/three/assets/underfoot/ground-plates.png';return im
    finally:
        plate.render.filepath=old_path
        for c,(r,v) in zip((first,second),previous):c.hide_render=r;c.hide_viewport=v
def export_meshes(output):
    levels=[]
    for t in range(3):
        variants=[]
        for lod in ('near','far'):
            matches=[o for o in bpy.data.objects if o.get('ground_type')==t and o.get('ground_lod')==lod]
            if len(matches)!=1:raise ValueError(f'Expected one plant for {t}/{lod}')
            m=matches[0].data;m.calc_loop_triangles();pigment=m.color_attributes['Pigmento']
            if pigment.domain!='POINT' or len(m.vertices)>255 or len(m.loop_triangles)>(40 if lod=='near' else 9):
                raise ValueError(f'Formato ou orçamento inválido para {m.name}')
            raw=bytearray()
            for j,p in enumerate(m.vertices):
                x,y,z=p.co;col=[round(q*255) for q in pigment.data[j].color_srgb[:3]]
                raw.extend(struct.pack('<hhhBBB',round(x*1000),round(z*1000),round(-y*1000),*col))
            for tri in m.loop_triangles:raw.extend(bytes(tri.vertices))
            variants.append([len(m.vertices),len(m.loop_triangles),base64.b64encode(raw).decode()])
        levels.append(variants)
    output.write_text('// Generated from ChaoDoVale.blend. Coordinates: signed millimetres, Y-up; pigment: sRGB.\nexport const herbarium='+json.dumps(levels,separators=(',',':'))+';\n')
if __name__=='__main__':
    out=Path(sys.argv[sys.argv.index('--')+1]).resolve()/'src/render/three/assets/underfoot'
    sheets(bpy.data.scenes['02 · Impressão das matrizes (2 m)'],bpy.data.collections['A · Filigrana, folhas e palha'],bpy.data.collections['B · Saibro e lascas de xisto'],out/'ground-plates.png')
    export_meshes(out/'herbarium.js')
