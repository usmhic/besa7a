"""The studio: light, camera, materials and the person."""

import bpy, sys, os, math
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *
from dress import *

hexc = lambda h: tuple(
    (lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)(
        int(h[i : i + 2], 16) / 255
    )
    for i in (1, 3, 5)
) + (1,)
LIME = "#b7e010"


def mat(name, color, rough=0.55, sub=0, metal=0, coat=0, layers=()):
    """layers: (attribute, colour, softness, roughness) painted on top, where the attribute is above 0."""
    m = bpy.data.materials.new(name)
    n = m.node_tree.nodes
    l = m.node_tree.links
    p = n["Principled BSDF"]
    p.inputs["Base Color"].default_value = hexc(color)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["Coat Weight"].default_value = coat
    if sub:
        p.inputs["Subsurface Weight"].default_value = sub
        p.inputs["Subsurface Radius"].default_value = (0.03, 0.012, 0.008)
        p.inputs["Subsurface Scale"].default_value = 0.5
    prev = None
    for at, col, soft, amount in layers:
        a = n.new("ShaderNodeAttribute")
        a.attribute_name = at
        r = n.new("ShaderNodeMapRange")
        r.interpolation_type = "SMOOTHSTEP"
        r.inputs[1].default_value = -soft
        r.inputs[2].default_value = soft
        r.inputs[4].default_value = amount
        mx = n.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.inputs[6].default_value = hexc(color)
        mx.inputs[7].default_value = hexc(col)
        l.new(a.outputs["Fac"], r.inputs[0])
        l.new(r.outputs[0], mx.inputs[0])
        if prev:
            l.new(prev, mx.inputs[6])
        prev = mx.outputs[2]
    if prev:
        l.new(prev, p.inputs["Base Color"])
    return m


def mesh(name, V, F, material, sub=0, solid=0, smooth=True, at=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in V], [], F)
    me.update()
    if smooth:
        me.shade_smooth()
    for k, v in (at or {}).items():
        a = me.attributes.new(k, "FLOAT", "POINT")
        a.data.foreach_set("value", np.asarray(v, dtype=np.float32))
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(material)
    if solid:
        x = o.modifiers.new("s", "SOLIDIFY")
        x.thickness = solid
        x.offset = 1
    if sub:
        x = o.modifiers.new("d", "SUBSURF")
        x.levels = x.render_levels = sub
    return o


def move(o, V):
    o.data.vertices.foreach_set("co", np.asarray(V, dtype=np.float32).ravel())
    o.data.update()


class Person:
    def __init__(s, sex="male", works=()):
        b = s.b = Body(sex, 0.75 if sex == "male" else 0.55)
        M, N = muscles(b)
        s.M = M
        s.N = N
        V = b.V
        W = b.W
        H = b.head
        ix = b.names.index
        sh = H["upperarm01.L"]
        x, y, z = V[:, 0], np.abs(V[:, 1]), V[:, 2]
        m = np.zeros(len(V))
        for w in works:
            m = np.maximum(m, M[w])
        arm = sum(
            W[:, ix(n + q)]
            for n in ("upperarm01.", "upperarm02.", "lowerarm01.", "lowerarm02.", "wrist.")
            for q in "LR"
        ) + sum(W[:, i] for i, n in enumerate(b.names) if "finger" in n or "metac" in n)
        knee = H["lowerleg01.L"][2]
        an = H["foot.L"][2]
        low = knee + 0.10 if sex == "male" else an + 0.13
        # signed distances: above 0 is cloth
        neck = np.where(
            x > 0.03,
            np.hypot(y * 0.95, z - (sh[2] + 0.085)) - 0.105,
            np.hypot(y, z - (sh[2] + 0.075)) - 0.075,
        )
        side = np.hypot(np.maximum(0, y - sh[1] * 0.55) * 1.0, 0)
        hole = (sh[1] * 0.80 - 0.02) - y + np.clip(sh[2] - 0.10 - z, 0, 0.2) * 0.55
        top = np.minimum.reduce(
            [hole, neck, (sh[2] + 0.075) - z, z - (H["spine04"][2] - 0.02), (0.5 - arm) * 0.2]
        )
        cloth = np.minimum(z - low, (H["spine04"][2] - 0.02) - z)
        cloth = np.where(arm > 0.3, -0.1, cloth)
        hem = np.maximum(
            -np.abs(z - low - 0.008) + 0.008, -np.abs(z - (H["spine04"][2] - 0.02)) + 0.004
        )
        hem = np.where(arm > 0.3, -0.1, hem)
        lift = S(cloth, 0, 0.006) * 0.005 + S(top, 0, 0.006) * 0.004
        V = V + N * lift[:, None]
        b.V = V
        s.skin = mat(
            "skin",
            "#a9745f" if sex == "male" else "#b98670",
            0.48,
            0.15,
            layers=[
                ("cloth", "#241833", 0.0015, 1),
                ("top", "#5b3a78", 0.0015, 1),
                ("hem", "#8f6bb0", 0.0015, 1),
                ("m", LIME, 0.30, 0.94),
            ],
        )
        s.parts = [
            (
                mesh("body", V, b.F, s.skin, 1, at=dict(m=m - 0.5, cloth=cloth, top=top, hem=hem)),
                V,
                W,
            )
        ]

        def shellp(pick, out, name, mt, solid):
            p = shell(b, N, pick, 0, name)
            i = p["ids"]
            q = V[i] + N[i] * (out(i)[:, None] if callable(out) else out)
            s.parts.append((mesh(name, q, p["F"], mt, 1, solid), q, p["W"]))

        shellp(
            lambda V: (V[:, 2] < an + 0.075) & (V[:, 2] > 0.05),
            0.004,
            "sock",
            mat("sock", "#ffffff", 0.9),
            0.004,
        )
        sm = {"shoe": mat("shoe", "#e9e2f0", 0.5), "sole": mat("sole", "#ffffff", 0.55)}
        for p in shoes(b):
            s.parts.append((mesh(p["name"], p["V"], p["F"], sm[p["name"]], 1), p["V"], p["W"]))
        hd = H["head"]
        tp = V[:, 2].max()
        ear = hd[0]
        line = (
            tp
            - 0.090
            + 0.055 * S(V[:, 0], ear + 0.02, ear + 0.085)
            - 0.078 * S(-V[:, 0], -ear, -ear + 0.05)
        )
        hm = mat("hair", "#24152c", 0.55)
        shellp(
            lambda V: (V[:, 2] > line) & (V[:, 2] > hd[2]),
            lambda i: 0.003 + 0.018 * S(V[i, 2] - line[i], 0, 0.05),
            "hair",
            hm,
            0.004,
        )
        if sex == "female":
            n = 16
            c = np.array([V[W[:, ix("head")] > 0.9, 0].min() - 0.022, 0, tp - 0.06])
            g = []
            for a in range(n):
                for q in range(9):
                    th = np.pi * (q + 0.5) / 9
                    ph = 2 * np.pi * a / n
                    g.append(
                        c
                        + 0.043
                        * np.array(
                            [np.sin(th) * np.cos(ph) * 0.9, np.sin(th) * np.sin(ph), np.cos(th)]
                        )
                    )
            g = np.array(g)
            F = [
                [a * 9 + q, a * 9 + q + 1, ((a + 1) % n) * 9 + q + 1, ((a + 1) % n) * 9 + q]
                for a in range(n)
                for q in range(8)
            ] + [[a * 9 for a in range(n)], [a * 9 + 8 for a in range(n)][::-1]]
            w = np.zeros((len(g), len(b.names)))
            w[:, ix("head")] = 1
            s.parts.append((mesh("bun", g, F, hm, 1), g, w))
        s.belly = (
            S(V[:, 2], H["spine05"][2] - 0.02, H["spine04"][2] + 0.03)
            * (1 - S(V[:, 2], sh[2] - 0.30, sh[2] - 0.16))
            * S(N[:, 0], -0.1, 0.5)
            * (arm < 0.2)
        )[:, None] * N

    def pose(s, p):
        s.b.solve(p)
        for i, (o, V, W) in enumerate(s.parts):
            move(o, s.b.skin(V + s.belly * p.get("breath", 0) if i == 0 else V, W))

    def grip(s, S):
        """Where a hand holds something: the middle of the fist and the direction of the bar."""
        b = s.b
        R = b.R["wrist." + S]
        H = b.head
        sg = 1 if S == "L" else -1
        f = norm(H["finger3-1." + S] - H["wrist." + S])
        ac = norm(H["finger2-1." + S] - H["finger5-1." + S])
        pm = norm(np.cross(ac, f) * sg)
        return b.P["wrist." + S] + R @ (f * 0.085 + pm * 0.032), R @ ac, R @ f, R @ pm


def light(kind, loc, at, e, size, color=(1, 1, 1)):
    d = bpy.data.lights.new("l", kind)
    d.energy = e
    d.color = color
    if kind == "AREA":
        d.size = size
    o = bpy.data.objects.new("l", d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    aim(o, at)
    return o


def aim(o, at):
    from mathutils import Vector

    o.rotation_euler = (Vector(at) - o.location).to_track_quat("-Z", "Y").to_euler()


def studio(w=640, h=508, samples=24, floor=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    r = sc.render
    r.engine = "CYCLES"
    c = sc.cycles
    c.device = "CPU"
    c.samples = samples
    c.use_denoising = True
    c.max_bounces = 5
    c.adaptive_threshold = 0.03
    r.resolution_x = w
    r.resolution_y = h
    r.film_transparent = True
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.use_persistent_data = True
    r.threads_mode = "FIXED"
    r.threads = int(os.environ.get("T", "4"))
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    wd = bpy.data.worlds.new("w")
    sc.world = wd
    bg = wd.node_tree.nodes.get("Background") or wd.node_tree.nodes.new("ShaderNodeBackground")
    bg.inputs[0].default_value = (0.62, 0.55, 0.75, 1)
    bg.inputs[1].default_value = 0.42
    light("AREA", (1.6, -2.6, 3.4), (0, 0, 0.7), 190, 1.8, (1, 0.97, 0.93))
    light("AREA", (3.2, 1.2, 1.8), (0, 0, 0.9), 45, 2, (0.9, 0.85, 1))
    light("AREA", (-2.6, 1.9, 2.6), (0, 0, 1), 150, 1.2, (0.86, 0.8, 1))
    if floor:
        bpy.ops.mesh.primitive_plane_add(size=30)
        p = bpy.context.object
        p.is_shadow_catcher = True
    cam = bpy.data.cameras.new("c")
    co = bpy.data.objects.new("c", cam)
    bpy.context.collection.objects.link(co)
    sc.camera = co
    return sc, co


def shot(co, at, dist, az=35, el=9, lens=70):
    """az: 0 is a pure side view, + goes to the front of the person."""
    a, e = math.radians(az), math.radians(el)
    co.data.lens = lens
    co.location = (
        at[0] + dist * math.cos(e) * math.sin(a),
        at[1] - dist * math.cos(e) * math.cos(a),
        at[2] + dist * math.sin(e),
    )
    aim(co, at)


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
