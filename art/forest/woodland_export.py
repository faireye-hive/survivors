"""Export the current .blend's artist meshes, not a regeneration of the design."""
import base64
import json
import struct
import sys
from pathlib import Path
import bpy

def hex_color(mat):
    if not mat:raise ValueError('A face has no material')
    node=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if mat.use_nodes else None
    rgba=node.inputs['Base Color'].default_value if node else mat.diffuse_color
    def srgb(x):
        x=max(0,min(1,x))
        return round(255*(12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055))
    return ''.join(f'{srgb(c):02x}' for c in rgba[:3])

def export(path):
    keys=('cedar','fir','oak','birch')
    palette=[]; rows=[]
    for key in keys:
        levels=[]
        for lod in ('near','far'):
            matches=[o for o in bpy.data.objects if o.get('survivors_species')==key and o.get('survivors_lod')==lod]
            if len(matches)!=1:raise ValueError(f'Expected one {key} {lod} mesh, got {len(matches)}')
            obj=matches[0];mesh=obj.data
            # Local origin is the planted trunk. Studio offsets and lighting never ship.
            if obj.type!='MESH' or len(mesh.vertices)>65535:raise ValueError(f'Unsupported mesh: {obj.name}')
            mesh.calc_loop_triangles();raw=bytearray()
            for vertex in mesh.vertices:
                x,y,z=vertex.co
                nx,ny,nz=vertex.normal
                raw+=struct.pack('<hhhbbb',round(x*1000),round(z*1000),round(-y*1000),round(nx*127),round(nz*127),round(-ny*127))
            for tri in mesh.loop_triangles:
                rgb=hex_color(mesh.materials[tri.material_index])
                if rgb not in palette:palette.append(rgb)
                if len(palette)>128:raise ValueError('Use no more than 128 swatches')
                shade=128 if mesh.polygons[tri.polygon_index].use_smooth else 0
                raw+=struct.pack('<HHHB',*tri.vertices,palette.index(rgb)|shade)
            levels.append([len(mesh.vertices),base64.b64encode(raw).decode('ascii')])
        rows.append([key,*levels])
    compact=lambda v:json.dumps(v,separators=(',',':'))
    Path(path).write_text('// Generated from the editable Blender woodland. X right, Y up, metres.\nexport const swatches='+compact(palette)+';\nexport const woodland='+compact(rows)+';\n')

if __name__=='__main__':
    export(sys.argv[sys.argv.index('--')+1])
