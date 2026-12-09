"""Build a clay-style 3D set from CC0 Poly Haven props and render a 9:16 plate + depth.

    blender -b -P tools/blender_set.py -- assets/sets/workshop.json [--samples 64] [--preview]

Writes assets/backgrounds/<name>.png (plate) and assets/backgrounds/depth/<name>.png (white = near),
ready for the 2.5D camera in studio/. Every prop keeps its shape but gets a clay material: one
colour per material (the average of its original texture, saturated a little), soft roughness,
a fine fingerprint bump and slightly rounded light, so the set matches the clay characters.
"""
import bpy, json, math, os, sys

argv = sys.argv[sys.argv.index("--") + 1:]
SPEC = json.load(open(argv[0]))
SAMPLES = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 64
PREVIEW = "--preview" in argv
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PH = os.path.join(ROOT, "assets", "3d", "polyhaven")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------- clay material ----------------------------------------------------------------------
def clay(name, rgb, rough=0.55, bump=0.12, scale=40.0, image=None, keep=0.5, stains=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    col_out = None
    if image is not None:     # keep part of the original texture detail under the clay colour
        ti = nt.nodes.new("ShaderNodeTexImage"); ti.image = image
        mx = nt.nodes.new("ShaderNodeMixRGB"); mx.inputs["Fac"].default_value = keep
        mx.inputs["Color1"].default_value = (*rgb, 1)
        nt.links.new(ti.outputs["Color"], mx.inputs["Color2"])
        col_out = mx.outputs["Color"]
    if stains > 0:            # soft colour variation: handmade, slightly uneven paint
        tcs = nt.nodes.new("ShaderNodeTexCoord")
        ns = nt.nodes.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = 1.6; ns.inputs["Detail"].default_value = 3
        nt.links.new(tcs.outputs["Object"], ns.inputs["Vector"])
        dark = nt.nodes.new("ShaderNodeMixRGB"); dark.blend_type = "MULTIPLY"; dark.inputs["Fac"].default_value = stains
        if col_out is not None:
            nt.links.new(col_out, dark.inputs["Color1"])
        else:
            dark.inputs["Color1"].default_value = (*rgb, 1)
        nt.links.new(ns.outputs["Color"], dark.inputs["Color2"])
        col_out = dark.outputs["Color"]
    if col_out is not None:
        nt.links.new(col_out, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    for key in ("Subsurface Weight", "Subsurface"):
        if key in bsdf.inputs:
            bsdf.inputs[key].default_value = 0.08
            break
    if "Subsurface Radius" in bsdf.inputs:
        bsdf.inputs["Subsurface Radius"].default_value = (0.05, 0.03, 0.02)
    # handmade surface: big soft lumps + fine fingerprint grain
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n1 = nt.nodes.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = scale * 0.08; n1.inputs["Detail"].default_value = 2
    n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = scale; n2.inputs["Detail"].default_value = 6
    mix = nt.nodes.new("ShaderNodeMath"); mix.operation = "ADD"
    nt.links.new(tc.outputs["Object"], n1.inputs["Vector"]); nt.links.new(tc.outputs["Object"], n2.inputs["Vector"])
    nt.links.new(n1.outputs["Fac"], mix.inputs[0]); nt.links.new(n2.outputs["Fac"], mix.inputs[1])
    b = nt.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump; b.inputs["Distance"].default_value = 0.02
    nt.links.new(mix.outputs["Value"], b.inputs["Height"]); nt.links.new(b.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def tex_image(mat):
    if not mat or not mat.use_nodes:
        return None
    for n in mat.node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image and any(l.to_socket.name == "Base Color" for o in n.outputs for l in o.links):
            return n.image
    return None


def tex_average(mat):
    """Average colour of a material's base-colour texture (or its flat colour)."""
    if not mat or not mat.use_nodes:
        return (0.6, 0.6, 0.6)
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not bsdf:
        return (0.6, 0.6, 0.6)
    inp = bsdf.inputs["Base Color"]
    if inp.is_linked:
        node = inp.links[0].from_node
        while node.type != "TEX_IMAGE" and node.inputs and any(i.is_linked for i in node.inputs):
            node = next(i for i in node.inputs if i.is_linked).links[0].from_node
        if node.type == "TEX_IMAGE" and node.image:
            img = node.image
            px = img.pixels[:]
            ch = img.channels
            step = ch * 37
            vals = [[], [], []]
            for i in range(0, len(px) - ch, step):
                for k in range(3):
                    vals[k].append(px[i + k])
            return tuple(sorted(v)[len(v) // 2] for v in vals)
    c = inp.default_value
    return (c[0], c[1], c[2])


def claymate(rgb, sat=1.25, lift=0.04):
    r, g, b = rgb
    l = 0.3 * r + 0.59 * g + 0.11 * b
    out = [min(1, max(0, l + (c - l) * sat + lift)) for c in (r, g, b)]
    return tuple(out)


def clayify(objs, tint=None):
    cache = {}
    for o in objs:
        if o.type != "MESH":
            continue
        for slot in o.material_slots:
            src = slot.material
            key = src.name if src else "none"
            if key not in cache:
                rgb = claymate(tex_average(src))
                if tint:
                    rgb = tuple(min(1, c * t) for c, t in zip(rgb, tint))
                cache[key] = clay(f"clay_{key}", rgb, image=tex_image(src), keep=SPEC.get("texture_keep", 0.45))
            slot.material = cache[key]
        # soften hard CG edges a touch
        if not any(m.type == "BEVEL" for m in o.modifiers):
            bev = o.modifiers.new("soft", "BEVEL"); bev.width = SPEC.get("bevel", 0.012); bev.segments = 3; bev.limit_method = "ANGLE"
        for p in o.data.polygons:
            p.use_smooth = True


# ---------- props ---------------------------------------------------------------------------
def pallet(prop):
    """Built-in wooden pallet (1.2 x 0.8 m) made of clay slats."""
    root = bpy.data.objects.new("pallet_root", None)
    scene.collection.objects.link(root)
    wood = (0.62, 0.45, 0.28)
    parts = []
    for i in range(5):
        parts.append(box(f"pal_top{i}", (1.2, 0.13, 0.022), (0, -0.33 + i * 0.165, 0.133), wood, 0.7, 0.2, 25))
    for j in (-0.5, 0, 0.5):
        parts.append(box(f"pal_blk{j}", (0.12, 0.8, 0.1), (j * 1.0, 0, 0.07), (0.55, 0.39, 0.24), 0.7, 0.2, 25))
    for i in range(3):
        parts.append(box(f"pal_bot{i}", (1.2, 0.1, 0.02), (0, -0.35 + i * 0.35, 0.01), wood, 0.7, 0.2, 25))
    for o in parts:
        o.parent = root
    root.location = prop.get("loc", (0, 0, 0))
    root.rotation_euler = [math.radians(a) for a in prop.get("rot", (0, 0, 0))]
    return root


def place(prop):
    pid = prop["id"]
    if pid == "@pallet":
        return pallet(prop)
    folder = os.path.join(PH, pid)
    gl = next(f for f in os.listdir(folder) if f.endswith(".gltf"))
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(folder, gl))
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(f"{pid}_root", None)
    scene.collection.objects.link(root)
    for o in new:
        if o.parent is None:
            o.parent = root
    root.location = prop.get("loc", (0, 0, 0))
    root.rotation_euler = [math.radians(a) for a in prop.get("rot", (0, 0, 0))]
    s = prop.get("scale", 1.0)
    root.scale = (s, s, s)
    clayify(new, prop.get("tint"))
    return root


def box(name, size, loc, rgb, rough=0.6, bump=0.1, scale=30.0, stains=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    o.data.materials.append(clay(f"clay_{name}", rgb, rough, bump, scale, stains=stains))
    bev = o.modifiers.new("soft", "BEVEL"); bev.width = 0.02; bev.segments = 3
    return o


# ---------- room ----------------------------------------------------------------------------
R = SPEC["room"]
W, Hh = R["width"], R["height"]
Y0 = R.get("front", -6.0)          # floor starts behind the camera
BY = R.get("back", 6.0)            # back wall position
box("floor", (W, BY - Y0, 0.2), (0, (BY + Y0) / 2, -0.1), R["floor"], 0.7, 0.15, 12, stains=0.35)
box("back_wall", (W, 0.3, Hh), (0, BY, Hh / 2), R["wall"], 0.75, 0.2, 6, stains=0.3)
if R.get("ceiling"):
    box("ceiling", (W, BY - Y0, 0.2), (0, (BY + Y0) / 2, Hh), R["ceiling"], 0.8, 0.1, 6)
    for i, by in enumerate(R.get("beams", [])):
        box(f"beam{i}", (W, 0.25, 0.45), (0, by, Hh - 0.6), R.get("beam", (0.35, 0.33, 0.32)), 0.6, 0.1, 10)
if R.get("left_wall"):
    box("left_wall", (0.3, BY - Y0, Hh), (-W / 2, (BY + Y0) / 2, Hh / 2), R["wall"], 0.75, 0.2, 6)
if R.get("right_wall"):
    box("right_wall", (0.3, BY - Y0, Hh), (W / 2, (BY + Y0) / 2, Hh / 2), R["wall_side"] if "wall_side" in R else R["wall"], 0.75, 0.2, 6)
# wainscot band and floor safety lines (clay strips)
if R.get("band"):
    box("band", (W, 0.32, 1.1), (0, BY - 0.02, 0.55), R["band"], 0.7, 0.15, 8)
for i, ln in enumerate(R.get("lines", [])):
    box(f"line{i}", (ln["w"], ln["l"], 0.012), (ln["x"], ln["y"], 0.006), (0.95, 0.72, 0.08), 0.5, 0.05, 20).rotation_euler[2] = math.radians(ln.get("rot", 0))

def bbox(root):
    from mathutils import Vector
    pts = []
    for o in root.children_recursive:
        if o.type == "MESH":
            pts += [o.matrix_world @ Vector(c) for c in o.bound_box]
    xs, ys, zs = [p.x for p in pts], [p.y for p in pts], [p.z for p in pts]
    return (min(xs), min(ys), min(zs)), (max(xs), max(ys), max(zs))


placed = []
for p in SPEC["props"]:
    # "on": index of an earlier prop -> sit on its top; "shelf": [index, 0..1] -> at that height of it
    if "on" in p or "shelf" in p:
        bpy.context.view_layer.update()
        idx = p["on"] if "on" in p else p["shelf"][0]
        lo, hi = bbox(placed[idx])
        z = hi[2] if "on" in p else lo[2] + (hi[2] - lo[2]) * p["shelf"][1]
        loc = list(p.get("loc", (0, 0, 0)))
        if p.get("rel", True):
            loc[0] += (lo[0] + hi[0]) / 2; loc[1] += (lo[1] + hi[1]) / 2
        loc[2] = z + loc[2]
        p = dict(p, loc=loc)
    placed.append(place(p))
bpy.context.view_layer.update()
for i, r in enumerate(placed):
    lo, hi = bbox(r)
    print(f"PROP {i:2d} {SPEC['props'][i]['id']:32s} size {hi[0]-lo[0]:.2f} x {hi[1]-lo[1]:.2f} x {hi[2]-lo[2]:.2f}")

# ---------- light -------------------------------------------------------------------------
L = SPEC.get("light", {})
sun = bpy.data.lights.new("key", "SUN"); sun.energy = L.get("key", 3.2); sun.angle = math.radians(12); sun.color = (1.0, 0.92, 0.82)
so = bpy.data.objects.new("key", sun); scene.collection.objects.link(so)
so.rotation_euler = [math.radians(a) for a in L.get("key_rot", (48, 0, -35))]
fill = bpy.data.lights.new("fill", "AREA"); fill.energy = L.get("fill", 600); fill.size = 6; fill.color = (0.82, 0.9, 1.0)
fo = bpy.data.objects.new("fill", fill); scene.collection.objects.link(fo)
fo.location = (3.5, -3.0, 4.0); fo.rotation_euler = (math.radians(55), 0, math.radians(40))
for i, lp in enumerate(L.get("practicals", [])):   # warm lamp glows
    pl = bpy.data.lights.new(f"prac{i}", "POINT"); pl.energy = lp.get("w", 150); pl.color = (1.0, 0.8, 0.55); pl.shadow_soft_size = 0.3
    po = bpy.data.objects.new(f"prac{i}", pl); scene.collection.objects.link(po); po.location = lp["loc"]

world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]
hdr_dir = os.path.join(PH, SPEC.get("hdri", "studio_small_09"))
hdr = next((f for f in os.listdir(hdr_dir) if f.endswith(".hdr")), None) if os.path.isdir(hdr_dir) else None
if hdr:
    env = world.node_tree.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(os.path.join(hdr_dir, hdr))
    world.node_tree.links.new(env.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = L.get("ambient", 0.5)

# ---------- camera ------------------------------------------------------------------------
C = SPEC["camera"]
cam = bpy.data.cameras.new("cam"); cam.lens = C.get("lens", 26); cam.sensor_fit = "VERTICAL"; cam.sensor_height = 36
co = bpy.data.objects.new("cam", cam); scene.collection.objects.link(co); scene.camera = co
co.location = C["loc"]
tgt = bpy.data.objects.new("target", None); scene.collection.objects.link(tgt); tgt.location = C["look_at"]
tc = co.constraints.new("TRACK_TO"); tc.target = tgt; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"

# ---------- render ------------------------------------------------------------------------
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 48 if PREVIEW else SAMPLES
scene.cycles.use_denoising = False          # this Blender build has no OIDN; noise is cleaned after render
scene.cycles.use_adaptive_sampling = True
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 2
scene.cycles.transmission_bounces = 2
scene.cycles.sample_clamp_indirect = 3.0
scene.cycles.blur_glossy = 1.0
scene.render.resolution_x, scene.render.resolution_y = (540, 960) if PREVIEW else (1080, 1920)
scene.render.resolution_percentage = 100
vts = [v.identifier for v in type(scene.view_settings).bl_rna.properties["view_transform"].enum_items]
scene.view_settings.view_transform = "AgX" if "AgX" in vts else ("Filmic" if "Filmic" in vts else "Standard")
try:
    scene.view_settings.look = SPEC.get("look", "AgX - Punchy" if "AgX" in vts else "None")
except Exception:
    scene.view_settings.look = "None"
scene.view_settings.exposure = SPEC.get("exposure", 0.0)
vl = scene.view_layers[0]
name = SPEC["name"]
out_plate = os.path.join(ROOT, "assets", "backgrounds", f"{name}.png")
out_depth = os.path.join(ROOT, "assets", "backgrounds", "depth", f"{name}.png")
os.makedirs(os.path.dirname(out_depth), exist_ok=True)


def write_depth():
    """Exact depth by ray casting from the camera (headless-safe), near = white."""
    from mathutils import Vector
    import numpy as np
    dg = bpy.context.evaluated_depsgraph_get()
    cam_ob = scene.camera
    mw = cam_ob.matrix_world
    origin = mw.translation
    frame = [mw @ v for v in cam_ob.data.view_frame(scene=scene)]   # tr, br, bl, tl
    tr, br, bl, tl = frame
    gw, gh = 270, 480
    fwd = (mw.to_quaternion() @ Vector((0, 0, -1))).normalized()
    near, far = C.get("near", 1.5), C.get("far", 14.0)
    out = np.zeros((gh, gw), np.float32)
    for j in range(gh):
        v = (j + 0.5) / gh
        left = tl.lerp(bl, v); right = tr.lerp(br, v)
        for i in range(gw):
            p = left.lerp(right, (i + 0.5) / gw)
            d = (p - origin).normalized()
            hit, loc, *_ = scene.ray_cast(dg, origin, d)
            z = (loc - origin).dot(fwd) if hit else far
            out[j, i] = min(1.0, max(0.0, (far - z) / (far - near)))
    img = bpy.data.images.new("depth_tmp", gw, gh, alpha=False, float_buffer=True)
    rgba = np.repeat(out[::-1].reshape(-1, 1), 4, axis=1); rgba[:, 3] = 1
    img.pixels = rgba.ravel().tolist()
    img.filepath_raw = out_depth; img.file_format = "PNG"
    img.save()


scene.render.filepath = out_plate
scene.render.image_settings.file_format = "PNG"
scene.frame_set(1)
bpy.ops.render.render(write_still=True)
write_depth()
print("PLATE", out_plate, "DEPTH", out_depth)
