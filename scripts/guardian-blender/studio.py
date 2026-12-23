"""Editable Blender source and photographic sheet from the actual game mesh.

Usage: blender -b -t 4 --python scripts/guardian-blender/studio.py -- model.json output-dir --render
Three's Y-up, Z-forward coordinates become Blender's Z-up, -Y-forward
with the same handedness. The hierarchy is a rigid-joint rig (not skinning).
Vertex colours are linear scene RGB and include the original authored palette.
"""
import argparse
import json
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector, Quaternion, Matrix

p = argparse.ArgumentParser()
p.add_argument("source", type=Path)
p.add_argument("output", type=Path)
p.add_argument("--render", action="store_true")
p.add_argument("--samples", type=int, default=96)
a = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
a.output.mkdir(parents=True, exist_ok=True)
payload = json.loads(a.source.read_text())
if payload["schema"] != 1:
    raise ValueError("Unsupported source schema")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
asset = bpy.data.collections.new("01 · Guardian | editable rigid joints")
studio = bpy.data.collections.new("02 · Presentation | studio")
scene.collection.children.link(asset)
scene.collection.children.link(studio)
conversion = Matrix.Rotation(math.pi / 2, 3, "X")
materials = {}

def vec(x):
    return conversion @ Vector(x)

def material(data):
    key = json.dumps(data, sort_keys=True)
    if key in materials:
        return materials[key]
    label = "Palette · vertex colour" if data["vertexColors"] else "Surface · " + str(data["color"])
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    m.diffuse_color = (*data["color"], 1)
    principled = m.node_tree.nodes.get("Principled BSDF")
    principled.inputs["Base Color"].default_value = (*data["color"], 1)
    principled.inputs["Roughness"].default_value = data["roughness"]
    principled.inputs["Metallic"].default_value = data["metalness"]
    principled.inputs["Emission Color"].default_value = (*data["emissive"], 1)
    principled.inputs["Emission Strength"].default_value = data["emissiveIntensity"]
    if data["vertexColors"]:
        n = m.node_tree.nodes.new("ShaderNodeVertexColor")
        n.layer_name = "GamePalette"
        n.location = (-350, 120)
        m.node_tree.links.new(n.outputs["Color"], principled.inputs["Base Color"])
    materials[key] = m
    return m

surfaces = []
removed_degenerate = 0
def make(data, parent=None, inherited=True):
    global removed_degenerate
    name = data["name"]
    visible = inherited and data["visible"]
    if "mesh" in data:
        d = data["mesh"]
        pos = d["positions"]; norm = d["normals"]; col = d["colors"]; uvs = d["uvs"]
        count = len(pos) // 3
        indices = d["indices"] if d["indices"] is not None else list(range(count))
        # Join exact duplicate position/normal/UV/colour tuples. Preserve hard
        # seams and painted detail as well as the original triangles/normals.
        vertices, remap, seen, original = [], [], {}, []
        for i in range(count):
            v = pos[3*i:3*i+3]
            key = tuple(v + (norm[3*i:3*i+3] if norm else []) +
                        (col[3*i:3*i+3] if col else []) +
                        (uvs[2*i:2*i+2] if uvs else []))
            j = seen.get(key)
            if j is None:
                j = len(vertices)
                vertices.append(vec(v)); original.append(i); seen[key] = j
            remap.append(j)
        faces, source_faces = [], []
        for start in range(0, len(indices), 3):
            corners = indices[start:start+3]
            f = tuple(remap[i] for i in corners)
            if len(set(f)) != 3:
                removed_degenerate += 1
                continue
            faces.append(f); source_faces.append(corners)
        name = f"{parent.name} · {name}" if parent else name
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        # Retain corner attributes using source indices, including seams.
        if uvs:
            uv_layer = mesh.uv_layers.new(name="GameUV")
            for poly, source in zip(mesh.polygons, source_faces):
                for loop, i in zip(poly.loop_indices, source):
                    uv_layer.data[loop].uv = uvs[2*i:2*i+2]
        if col:
            attr = mesh.color_attributes.new(name="GamePalette", type="FLOAT_COLOR", domain="CORNER")
            for poly, source in zip(mesh.polygons, source_faces):
                for loop, i in zip(poly.loop_indices, source):
                    attr.data[loop].color = (*col[3*i:3*i+3], 1)
        if not d["material"]["flatShading"]:
            for face in mesh.polygons:
                face.use_smooth = True
            if norm is not None:
                mesh.normals_split_custom_set([vec(norm[3*i:3*i+3]) for f in source_faces for i in f])
        o = bpy.data.objects.new(name, mesh)
        mesh.materials.append(material(d["material"]))
        surfaces.append(o)
    else:
        o = bpy.data.objects.new(name, None)
        o.empty_display_type = "PLAIN_AXES"
        o.empty_display_size = .035
        o["rig_mode"] = "Rigid joint – children follow transforms"
    asset.objects.link(o)
    o.parent = parent
    o.location = vec(data["position"])
    x, y, z, w = data["quaternion"]
    r = Quaternion((w, x, y, z)).to_matrix()
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = (conversion @ r @ conversion.inverted()).to_quaternion()
    sx, sy, sz = data["scale"]
    o.scale = (sx, sz, sy)
    o.hide_render = not visible
    if not visible:
        o.hide_set(True)
    for child in data["children"]:
        make(child, o, visible)
    return o

root = make(payload["root"])
root["source"] = "Survivors – exact assembled runtime guardian mesh"
root["edition"] = str(payload["source"])
root["axes"] = "Z-up, -Y-forward"
root["note"] = "Editable rigid-joint groups; no armature or skeletal skinning."
bpy.context.view_layer.update()
bounds = [o.matrix_world @ Vector(v) for o in surfaces if not o.hide_render for v in o.bound_box]
bot = min(v.z for v in bounds)
top = max(v.z for v in bounds)
height = top - bot
middle = (bot + top) * .5

def to_studio(o):
    for c in list(o.users_collection):
        c.objects.unlink(o)
    studio.objects.link(o)

def aim(o, point):
    o.rotation_euler = (Vector(point) - o.location).to_track_quat("-Z", "Y").to_euler()

bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, bot - .002))
floor = bpy.context.object
floor.name = "Backdrop"
to_studio(floor)
mat = bpy.data.materials.new("Warm stone · backdrop")
mat.use_nodes = True
shader = mat.node_tree.nodes.get("Principled BSDF")
shader.inputs["Base Color"].default_value = (.23, .18, .15, 1)
shader.inputs["Roughness"].default_value = .9
# Gentle emission prevents the far extent of the backdrop going black; the
# bright areas around the character still receive real studio illumination.
shader.inputs["Emission Color"].default_value = (.23, .18, .15, 1)
shader.inputs["Emission Strength"].default_value = .25
floor.data.materials.append(mat)

def area(name, pos, target, energy, color, size):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy; data.color = color; data.shape = "DISK"; data.size = size
    o = bpy.data.objects.new(name, data); studio.objects.link(o)
    o.location = pos; aim(o, target)

target = (0, 0, middle)
area("Key · warm softbox", (-3, -4, 6), target, 690, (1, .89, .78), 4.0)
area("Fill · bounced daylight", (3, -3, 3.4), target, 380, (.85, .91, 1), 3.5)
area("Rim · upper silhouette", (2.5, 3, 4.8), target, 760, (1, .85, .69), 3)
scene.world = bpy.data.worlds.new("Studio ambient")
scene.world.use_nodes = True
scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (.36, .38, .43, 1)
scene.world.node_tree.nodes.get("Background").inputs[1].default_value = .35
# Keep natural ambient lighting independent of the warm grey camera backdrop.
nodes, links = scene.world.node_tree.nodes, scene.world.node_tree.links
ambient = nodes.get("Background")
background = nodes.new("ShaderNodeBackground")
background.inputs[0].default_value = (.29, .22, .18, 1)
background.inputs[1].default_value = .75
rays = nodes.new("ShaderNodeLightPath")
mix = nodes.new("ShaderNodeMixShader")
links.new(rays.outputs["Is Camera Ray"], mix.inputs[0])
links.new(ambient.outputs[0], mix.inputs[1])
links.new(background.outputs[0], mix.inputs[2])
links.new(mix.outputs[0], nodes.get("World Output").inputs["Surface"])

def camera(name, angle, center, scale, lens=False):
    d = bpy.data.cameras.new(name); o = bpy.data.objects.new(name, d); studio.objects.link(o)
    rad = math.radians(angle)
    o.location = (math.sin(rad)*6.5, -math.cos(rad)*6.5, center + (.1 if lens else .35))
    aim(o, (0, 0, center))
    d.type = "ORTHO"
    d.ortho_scale = scale
    return o
front = camera("Front", 0, middle, height*1.13)
side = camera("Profile", 90, middle, height*1.13)
back = camera("Back", 180, middle, height*1.13)
hero = camera("Three-quarter", 26, middle, height*1.13)
portrait = camera("Portrait · three-quarter", 18, top-height*.195, height*.49, True)

scene.render.engine = "CYCLES"
scene.cycles.samples = max(1, a.samples)
scene.cycles.use_denoising = False  # Debian build may lack OpenImageDenoise
scene.render.resolution_x = 720
scene.render.resolution_y = 960
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.camera = hero
# A usable opening view: asset selected, studio camera framing in rendered or
# material-preview mode, but background render can remain off in the editor.
bpy.ops.object.select_all(action="DESELECT")
root.select_set(True)
bpy.context.view_layer.objects.active = root
for screen in bpy.data.screens:
    for area_ in screen.areas:
        if area_.type == "VIEW_3D":
            space = area_.spaces.active
            space.region_3d.view_perspective = "CAMERA"
            space.shading.type = "SOLID"
            space.shading.color_type = "VERTEX"
            space.overlay.show_extras = False
scene.render.filepath = str(a.output / "guardian-hero.png")
bpy.ops.wm.save_as_mainfile(filepath=str((a.output/"guardian.blend").resolve()))
tri = sum(len(o.data.polygons) for o in surfaces)
print(f"GUARDIAN_RESULT {len(surfaces)} meshes, {tri} triangles, {height:.3f} m; {removed_degenerate} zero-area repeated-index triangles omitted")
if a.render:
    for name, cam in [("front", front), ("profile", side), ("back", back), ("hero", hero), ("portrait", portrait)]:
        scene.camera = cam
        if name == "portrait":
            scene.render.resolution_x = 900
            # The far floor horizon would bisect a close portrait. It still
            # contributes bounce lighting but is hidden from camera rays.
            floor.visible_camera = False
        scene.render.filepath = str((a.output/f"guardian-{name}.png").resolve())
        bpy.ops.render.render(write_still=True)
