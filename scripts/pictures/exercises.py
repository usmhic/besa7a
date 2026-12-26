"""Every exercise: the positions it goes through, its equipment and the camera."""

from scene import *
from mathutils import Matrix, Vector


def both(f):
    return dict(L=f(1), R=f(-1))


def pose(pelvis, tilt, arm, leg, **k):
    a = arm if isinstance(arm, dict) and "L" in arm else both(arm)
    l = leg if isinstance(leg, dict) and "L" in leg else both(leg)
    return dict(
        pelvis=pelvis if len(pelvis) == 3 else (pelvis[0], 0, pelvis[1]),
        tilt=tilt,
        armL=a["L"],
        armR=a["R"],
        legL=l["L"],
        legR=l["R"],
        **k,
    )


def A(x, y, z, elbow=(-1, 0.4, 0), fingers=None, palm=None, grip=14):
    def f(g):
        d = dict(at=(x, g * y, z), elbow=(elbow[0], g * elbow[1], elbow[2]), grip=grip)
        if fingers:
            d["fingers"] = (fingers[0], g * fingers[1], fingers[2])
            d["palm"] = (palm[0], g * palm[1], palm[2])
        return d

    return f


def G(x, y, z, pitch=0, yaw=8, knee=(1, 0.12, 0), toe=0):
    return lambda g: dict(
        at=(x, g * y, z), pitch=pitch, yaw=g * yaw, knee=(knee[0], g * knee[1], knee[2]), toe=toe
    )


def lr(l, r):
    return dict(L=l(1), R=r(-1))


def lerp(a, b, t):
    if isinstance(a, dict):
        zero = lambda v: v if isinstance(v, (dict, tuple, list)) else 0
        return {
            k: lerp(a[k] if k in a else zero(b[k]), b[k] if k in b else zero(a[k]), t)
            for k in {**a, **b}
        }
    if isinstance(a, (tuple, list)):
        return tuple(lerp(x, y, t) for x, y in zip(a, b))
    return a + (b - a) * t


AN = 0.076
SIDE = A(0.05, 0.31, 0.87, (-1, 0.5, 0), (0.12, 0, -1), (0, -1, 0))
STAND = lambda **k: pose((0, 0.968), 2, SIDE, G(0, 0.12, AN), **k)
# ---- equipment
mats = {}


def M(n):
    if n not in mats or mats[n].name not in bpy.data.materials:
        c = dict(
            steel=("#cfc8d8", 0.28, 0.9),
            dark=("#2c2138", 0.45, 0),
            pad=("#6b4a86", 0.6, 0),
            frame=("#a99bb8", 0.4, 0.55),
            white=("#f3eff7", 0.5, 0),
            lime=(LIME, 0.5, 0),
            wood=("#c79a6b", 0.55, 0),
            mat=("#7d5a99", 0.85, 0),
            wall=("#8a6da3", 0.9, 0),
            bag=("#7a52a0", 0.8, 0),
            strap=("#35224a", 0.8, 0),
        )[n]
        mats[n] = mat(n, c[0], c[1], metal=c[2])
    return mats[n]


def box(c, s, m, r=0.02, rot_=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=[math.radians(a) for a in rot_])
    o = bpy.context.object
    o.scale = s
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new("b", "BEVEL")
    b.width = min(r, min(s) * 0.49)
    b.segments = 4
    o.data.materials.append(M(m))
    o.data.shade_smooth()
    return o


def tube(a, b, r, m, v=24):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=1, vertices=v)
    o = bpy.context.object
    o.data.materials.append(M(m))
    o.data.shade_smooth()
    x = o.modifiers.new("b", "BEVEL")
    x.width = min(0.006, r * 0.3)
    x.segments = 2
    x.limit_method = "ANGLE"
    span(o, a, b)
    return o


def span(o, a, b):
    a, b = Vector(a), Vector(b)
    d = b - a
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = d.to_track_quat("Z", "Y")
    o.location = (a + b) / 2
    o.scale = (1, 1, d.length)


def joints(*p, r=0.022, m="frame"):
    for a, b in zip(p, p[1:]):
        tube(a, b, r, m)
    for a in p:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=a)
        bpy.context.object.data.materials.append(M(m))
        bpy.context.object.data.shade_smooth()


def group(parts):
    e = bpy.data.objects.new("g", None)
    bpy.context.collection.objects.link(e)
    for p in parts:
        p.parent = e
    return e


def place(e, at, axis, up=(0, 0, 1)):
    z = Vector(axis).normalized()
    x = Vector(up)
    x = (x - z * x.dot(z)).normalized()
    y = z.cross(x)
    e.matrix_world = Matrix.Translation(Vector(at)) @ Matrix((x, y, z)).transposed().to_4x4()


def dumbbell(L=0.15, r=0.062, h=0.075):
    p = [tube((0, 0, -L / 2), (0, 0, L / 2), 0.016, "steel")]
    for s in (1, -1):
        p.append(tube((0, 0, s * L / 2), (0, 0, s * (L / 2 + h)), r, "dark", 8))
        p.append(
            tube((0, 0, s * (L / 2 + h - 0.004)), (0, 0, s * (L / 2 + h + 0.004)), r * 0.6, "lime")
        )
    return group(p)


def hold(S, make):
    e = [None]

    def f(P):
        if e[0] is None:
            e[0] = make()
        c, ax, fi, pm = P.grip(S)
        place(e[0], c, ax, fi)

    return f


def weights():
    return [hold("L", dumbbell), hold("R", dumbbell)]


def backpack():
    p = [
        box((0, 0, 0), (0.19, 0.30, 0.40), "bag", 0.075),
        box((0.09, 0, -0.07), (0.09, 0.23, 0.19), "bag", 0.04),
        box((0.139, 0, -0.02), (0.008, 0.17, 0.012), "lime", 0.004),
    ]
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.05, minor_radius=0.011, location=(0, 0, 0.215), rotation=(0, math.pi / 2, 0)
    )
    o = bpy.context.object
    o.data.materials.append(M("strap"))
    p.append(o)
    for y in (-0.08, 0.08):
        p.append(box((-0.10, y, 0.02), (0.025, 0.045, 0.32), "strap", 0.012))
    return group(p)


def bag(dz):
    e = [None]

    def f(P):
        if e[0] is None:
            e[0] = backpack()
        c = (P.grip("L")[0] + P.grip("R")[0]) / 2
        e[0].location = (c[0], c[1], c[2] + dz)

    return f


def handle(S, m="dark", L=0.13, r=0.018):
    return hold(S, lambda: group([tube((0, 0, -L / 2), (0, 0, L / 2), r, m)]))


def rod(a, b, r=0.006, m="steel"):
    e = [None]

    def f(P):
        p, q = a(P) if callable(a) else a, b(P) if callable(b) else b
        if e[0] is None:
            e[0] = tube((0, 0, -0.5), (0, 0, 0.5), r, m)
        span(e[0], p, q)

    return f


mid = lambda P: tuple((P.grip("L")[0] + P.grip("R")[0]) / 2)
grip = lambda S: lambda P: tuple(P.grip(S)[0])


def mat_():
    box((0.0, 0, 0.006), (2.0, 0.74, 0.012), "mat", 0.006)


def chair():
    x = -0.42
    box((x, 0, 0.44), (0.42, 0.44, 0.045), "wood", 0.02)
    box((x - 0.20, 0, 0.78), (0.035, 0.42, 0.20), "wood", 0.015)
    for y in (-0.18, 0.18):
        joints((x - 0.19, y, 0.02), (x - 0.19, y, 0.44), (x - 0.20, y, 0.86), r=0.015, m="dark")
        joints((x + 0.18, y, 0.02), (x + 0.18, y, 0.44), r=0.015, m="dark")


def bench(x=-0.02, L=1.2, z=0.44):
    box((x, 0, z), (L, 0.30, 0.08), "pad", 0.035)
    for q in (-0.42, 0.42):
        joints((x + q, 0, z - 0.05), (x + q, 0, 0.03), r=0.028)
        joints((x + q, -0.24, 0.03), (x + q, 0.24, 0.03), r=0.028)


def press_scene():
    box((-0.42, 0, 0.60), (0.10, 0.40, 0.80), "pad", 0.045, (0, -45, 0))
    box((-0.06, 0, 0.30), (0.42, 0.40, 0.09), "pad", 0.04, (0, -12, 0))
    for y in (-0.30, 0.30):
        joints((-0.75, y, 0.03), (0.98, y, 0.03), (0.98, y, 1.05), r=0.026)
        joints((0.98, y * 0.8, 1.0), (0.02, y * 0.8, 0.20), r=0.02)
        joints((-0.55, y, 0.03), (-0.55, y, 0.62), r=0.022)
    joints((-0.75, -0.30, 0.03), (-0.75, 0.30, 0.03), r=0.028)
    joints((0.98, -0.30, 1.05), (0.98, 0.30, 1.05), r=0.028)
    for y in (-0.27, 0.27):
        tube((0.0, y, 0.34), (0.12, y, 0.42), 0.016, "dark")


def plate(P):
    b = P.b
    c = (b.P["foot.L"] + b.P["foot.R"]) / 2
    d = b.R["foot.R"] @ np.array([0, 0, -1.0])
    if not hasattr(P, "_pl"):
        P._pl = group(
            [box((0, 0, 0.03), (0.40, 0.56, 0.035), "steel", 0.012)]
            + [
                tube((0, s * 0.31, 0.13), (0, s * (0.31 + 0.05 * k) + 0, 0.13), 0.12, "dark", 40)
                for s in (1, -1)
                for k in (1,)
            ]
            + [tube((0, -0.38, 0.13), (0, 0.38, 0.13), 0.022, "steel")]
        )
    place(P._pl, c + d * (AN - 0.01) + b.R["foot.R"] @ np.array([0.05, 0, 0]), d, (0, 0, 1))


def chest_scene():
    box((-0.21, 0, 0.86), (0.09, 0.34, 0.74), "pad", 0.04, (0, -8, 0))
    box((0.04, 0, 0.40), (0.46, 0.38, 0.09), "pad", 0.04)
    joints((-0.36, 0, 0.03), (-0.36, 0, 1.62), r=0.034)
    joints((-0.45, 0, 0.03), (0.30, 0, 0.03), r=0.034)
    joints((0.05, 0, 0.36), (0.05, 0, 0.03), r=0.03)
    joints((-0.45, -0.3, 0.03), (-0.45, 0.3, 0.03), r=0.03)
    joints((-0.36, -0.40, 1.58), (-0.36, 0.40, 1.58), r=0.028)
    box((-0.52, 0, 0.62), (0.16, 0.34, 0.9), "dark", 0.02)


def row_scene():
    box((-0.16, 0, 0.36), (0.62, 0.30, 0.08), "pad", 0.035)
    joints((-0.40, 0, 0.33), (-0.40, 0, 0.03), r=0.03)
    joints((-0.45, 0, 0.03), (1.12, 0, 0.03), r=0.034)
    joints((-0.45, -0.24, 0.03), (-0.45, 0.24, 0.03), r=0.03)
    joints((0.56, -0.26, 0.40), (0.56, 0.26, 0.40), r=0.02)
    joints((0.56, 0, 0.40), (0.56, 0, 0.03), r=0.026)
    for y in (-0.14, 0.14):
        box((0.565, y, 0.42), (0.03, 0.15, 0.30), "dark", 0.012, (0, -18, 0))
    stack(1.12, 1.12)


def stack(x, h=1.5):
    for y in (-0.16, 0.16):
        joints((x, y, 0.03), (x, y, h), r=0.026)
    joints((x, -0.16, h), (x, 0.16, h), r=0.026)
    joints((x - 0.12, -0.3, 0.03), (x - 0.12, 0.3, 0.03), r=0.026)
    for i in range(9):
        box((x, 0, 0.12 + i * 0.055), (0.12, 0.25, 0.048), "dark", 0.006)
    tube((x, 0, 0.1), (x, 0, h), 0.008, "steel")


def pull_scene():
    box((0.03, 0, 0.42), (0.42, 0.34, 0.08), "pad", 0.035)
    joints((0.03, 0, 0.40), (0.03, 0, 0.03), r=0.03)
    joints((-0.2, 0, 0.03), (0.82, 0, 0.03), r=0.034)
    stack(0.82, 2.12)
    joints((0.82, 0, 2.12), (0.13, 0, 2.12), r=0.03)
    tube((0.36, -0.24, 0.675), (0.36, 0.24, 0.675), 0.055, "pad")
    joints((0.36, 0, 0.675), (0.62, 0, 0.60), (0.80, 0, 0.60), r=0.02)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.05,
        minor_radius=0.014,
        location=(0.13, 0, 2.08),
        rotation=(math.pi / 2, 0, 0),
    )
    bpy.context.object.data.materials.append(M("dark"))


def bar(P):
    a, b = P.grip("L")[0], P.grip("R")[0]
    d = norm(a - b)
    if not hasattr(P, "_b"):
        P._b = group(
            [
                tube((0, 0, -0.5), (0, 0, 0.5), 0.016, "steel"),
                tube((0, 0, -0.52), (0, 0, -0.30), 0.021, "dark"),
                tube((0, 0, 0.30), (0, 0, 0.52), 0.021, "dark"),
            ]
        )
    place(P._b, (a + b) / 2, d)


def arms_of_machine(P):
    if not hasattr(P, "_a"):
        P._a = [tube((0, 0, -0.5), (0, 0, 0.5), 0.02, "steel") for _ in range(2)]
    for o, S, g in zip(P._a, "LR", (1, -1)):
        c = P.grip(S)[0]
        span(o, (-0.36, g * 0.40, 1.58), (c[0] + 0.01, g * (abs(c[1]) + 0.07), c[2]))


def wall_():
    box((0.665, 0, 1.05), (0.10, 1.5, 2.1), "wall", 0.01)


def step():
    box((0.42, 0, 0.145), (0.60, 0.62, 0.29), "pad", 0.03)
    box((0.42, 0, 0.305), (0.62, 0.64, 0.03), "dark", 0.012)


# ---- movements: keys, equipment, camera (at, distance, side angle, height)
lie = dict(nod=8)
flat = A(-0.10, 0.27, 0.045, (0, 1, 0), (1, 0.1, 0), (0, 0, -1), 4)
bent = G(0.40, 0.13, AN, knee=(0.2, 0.1, 1))


def walk(stride, lift, swing, tilt, n=12):
    out = []
    for i in range(n):
        ph = i / n

        def leg(g):
            u = (ph + (0 if g == 1 else 0.5)) % 1
            if u < 0.55:
                t = u / 0.55
                x = stride * (1 - 2 * t)
                r = max(0, (t - 0.62) / 0.38)
                pitch = -16 * max(0, 1 - t / 0.14) + 38 * r**1.3
                z = AN + 0.075 * r**1.2 + 0.012 * max(0, 1 - t / 0.14)
            else:
                t = (u - 0.55) / 0.45
                s = t * t * (3 - 2 * t)
                x = -stride + 2 * stride * s
                pitch = 38 * (1 - t) ** 1.2 - 16 * t**2
                z = AN + 0.075 * (1 - t) ** 2 + lift * np.sin(np.pi * t) + 0.012 * t
            return dict(
                at=(x, g * 0.085, z),
                pitch=pitch,
                yaw=g * 5,
                knee=(1, g * 0.05, 0),
                toe=-pitch * 0.7 if u < 0.55 and pitch > 0 else 0,
            )

        def arm(g):
            c = -np.cos(2 * np.pi * (ph + (0 if g == 1 else 0.5)) - 0.0)
            a = c * swing
            return dict(
                at=(
                    0.02 + 0.36 * a + 0.10,
                    g * (0.27 - 0.05 * max(0, a)),
                    0.93 + 0.10 * abs(a) + 0.10 * max(0, a),
                ),
                elbow=(-1, g * 0.35, -0.2),
                grip=45,
            )

        dz = 0.925 + (0.022 if stride < 0.3 else 0) + 0.018 * np.cos(4 * np.pi * (ph - 0.30))
        out.append(pose((0, dz), tilt, both(arm), both(leg), twist=8 * np.cos(2 * np.pi * ph) * 1))
    return out


K = {
    "chairSquat": (
        "female",
        ["thighs", "glutes"],
        [
            STAND(),
            pose(
                (-0.37, 0.555),
                30,
                A(0.42, 0.17, 1.05, (0, 0.6, -1), (1, 0, 0.1), (0, 0, -1)),
                G(0, 0.15, AN, yaw=10, knee=(1, 0.3, 0)),
                bend=6,
                nod=-20,
            ),
        ],
        chair,
        [],
        ((-0.12, 0, 0.89), 5.3, 38, 9),
    ),
    "squat": (
        "male",
        ["thighs", "glutes"],
        [
            STAND(),
            pose(
                (-0.27, 0.47),
                28,
                A(0.52, 0.17, 1.02, (0, 0.6, -1), (1, 0, 0.1), (0, 0, -1)),
                G(0, 0.17, AN, yaw=14, knee=(1, 0.35, 0)),
                bend=8,
                nod=-22,
            ),
        ],
        None,
        [],
        ((0, 0, 0.89), 5.3, 38, 9),
    ),
    "splitSquat": (
        "female",
        ["thighs", "glutes"],
        [
            pose(
                (0, 0.86),
                3,
                A(0.03, 0.20, 1.0, (-1, 0.9, 0), (0.4, -0.6, -0.6), (0, -1, 0), 20),
                lr(G(-0.46, 0.10, 0.155, 48, 2, toe=-48), G(0.38, 0.10, AN, 0, 3)),
            ),
            pose(
                (-0.02, 0.535),
                5,
                A(0.02, 0.20, 0.67, (-1, 0.9, 0), (0.4, -0.6, -0.6), (0, -1, 0), 20),
                lr(G(-0.46, 0.10, 0.18, 64, 2, toe=-62), G(0.38, 0.10, AN, 0, 3)),
            ),
        ],
        None,
        [],
        ((-0.03, 0, 0.84), 5.5, 32, 9),
    ),
    "legPress": (
        "male",
        ["thighs", "glutes"],
        [
            pose(
                (-0.10, 0.42),
                -48,
                A(0.05, 0.27, 0.44, (-1, 0.6, -0.3), (0.5, 0, 0.3), (0, -1, 0), 70),
                G(0.33, 0.13, 0.73, -132, 6, (-0.4, 0.35, 1)),
                nod=22,
            ),
            pose(
                (-0.10, 0.42),
                -48,
                A(0.05, 0.27, 0.44, (-1, 0.6, -0.3), (0.5, 0, 0.3), (0, -1, 0), 70),
                G(0.51, 0.13, 0.92, -132, 6, (-0.4, 0.35, 1)),
                nod=22,
            ),
        ],
        press_scene,
        [plate],
        ((0.12, 0, 0.60), 4.6, 14, 14),
    ),
    "gobletSquat": (
        "female",
        ["thighs", "glutes"],
        [
            pose(
                (0, 0.968),
                2,
                A(0.17, 0.055, 1.24, (0.1, 0.8, -1), (0.35, 0, 0.9), (0.1, -1, 0), 50),
                G(0, 0.15, AN, yaw=14),
            ),
            pose(
                (-0.24, 0.47),
                20,
                A(0.14, 0.055, 0.76, (0.1, 0.8, -1), (0.35, 0, 0.9), (0.1, -1, 0), 50),
                G(0, 0.18, AN, yaw=18, knee=(1, 0.45, 0)),
                bend=4,
                nod=-12,
            ),
        ],
        None,
        ["goblet"],
        ((0, 0, 0.89), 5.3, 38, 9),
    ),
    "wallPushup": (
        "male",
        ["chest", "triceps", "shoulders"],
        [
            pose(
                (-0.10, 0.935),
                11,
                A(0.51, 0.24, 1.30, (-0.3, 1, -0.8), (0, 0, 1), (1, 0, 0), 2),
                G(-0.28, 0.11, AN, 0, 3),
                nod=-4,
            ),
            pose(
                (0.075, 0.875),
                23,
                A(0.51, 0.24, 1.30, (-0.3, 1, -0.8), (0, 0, 1), (1, 0, 0), 2),
                G(-0.28, 0.11, 0.105, 16, 3, toe=-16),
                nod=-10,
            ),
        ],
        wall_,
        [],
        ((0.12, 0, 0.90), 5.0, -28, 9),
    ),
    "kneePushup": (
        "female",
        ["chest", "triceps", "shoulders"],
        [
            pose(
                (-0.17, 0.335),
                58,
                A(0.24, 0.25, 0.05, (-0.8, 1, 0), (1, 0, 0), (0, 0, -1), 3),
                G(-0.86, 0.09, 0.27, 125, 0, (0.4, 0.05, -1)),
                nod=-18,
            ),
            pose(
                (-0.12, 0.165),
                80,
                A(0.24, 0.25, 0.05, (-0.8, 1, 0.1), (1, 0, 0), (0, 0, -1), 3),
                G(-0.90, 0.09, 0.25, 125, 0, (0.4, 0.05, -1)),
                nod=-22,
            ),
        ],
        mat_,
        [],
        ((-0.12, 0, 0.36), 3.7, 32, 12),
    ),
    "pushup": (
        "male",
        ["chest", "triceps", "shoulders"],
        [
            pose(
                (0.08, 0.43),
                72.5,
                A(0.52, 0.26, 0.05, (-0.8, 1, 0), (1, 0, 0), (0, 0, -1), 3),
                G(-0.76, 0.09, 0.175, 75, 0, (0.2, 0.05, -1), toe=-55),
                nod=-18,
            ),
            pose(
                (0.12, 0.205),
                87,
                A(0.52, 0.26, 0.05, (-0.8, 1, 0.1), (1, 0, 0), (0, 0, -1), 3),
                G(-0.76, 0.09, 0.165, 82, 0, (0.2, 0.05, -1), toe=-60),
                nod=-20,
            ),
        ],
        mat_,
        [],
        ((-0.02, 0, 0.36), 4.2, 32, 12),
    ),
    "chestPress": (
        "female",
        ["chest", "triceps", "shoulders"],
        [
            pose(
                (0, 0.53),
                -8,
                A(0.09, 0.28, 0.93, (-1, 0.7, -0.25), (1, 0, 0), (0, 0, -1), 80),
                G(0.43, 0.16, AN),
            ),
            pose(
                (0, 0.53),
                -8,
                A(0.40, 0.22, 0.97, (-1, 0.9, -0.3), (1, 0, 0), (0, 0, -1), 80),
                G(0.43, 0.16, AN),
            ),
        ],
        chest_scene,
        [handle("L"), handle("R"), arms_of_machine],
        ((-0.02, 0, 0.78), 5.2, 36, 10),
    ),
    "dumbbellBench": (
        "male",
        ["chest", "triceps", "shoulders"],
        [
            pose(
                (0.24, 0.575),
                -90,
                A(-0.16, 0.36, 0.70, (0.15, 0.9, -1), (0, 0, 1), (1, 0, 0), 80),
                G(0.70, 0.20, AN, yaw=10, knee=(0.3, 0.2, 1)),
            ),
            pose(
                (0.24, 0.575),
                -90,
                A(-0.19, 0.17, 1.07, (0.15, 1, -0.5), (0, 0, 1), (1, 0, 0), 80),
                G(0.70, 0.20, AN, yaw=10, knee=(0.3, 0.2, 1)),
            ),
        ],
        bench,
        "w",
        ((0.08, 0, 0.55), 4.5, 30, 14),
    ),
    "backpackRow": (
        "female",
        ["back", "biceps"],
        [
            pose(
                (-0.17, 0.86),
                62,
                A(0.25, 0.075, 0.56, (-1, 0.5, 0.6), (0, 0, -1), (0, -1, 0), 75),
                G(0, 0.13, AN, yaw=6),
                nod=-14,
            ),
            pose(
                (-0.17, 0.86),
                62,
                A(0.07, 0.075, 0.80, (-1, 0.6, 0.8), (0.15, 0, -1), (0, -1, 0), 75),
                G(0, 0.13, AN, yaw=6),
                nod=-14,
            ),
        ],
        None,
        [bag(-0.25)],
        ((0.03, 0, 0.70), 4.4, 34, 10),
    ),
    "seatedRow": (
        "male",
        ["back", "biceps"],
        [
            pose(
                (-0.16, 0.50),
                14,
                A(0.35, 0.05, 0.80, (-1, 0.5, -0.5), (1, 0, 0), (0, -1, 0), 78),
                G(0.47, 0.14, 0.43, -68, 2, (0, 0.15, 1)),
                bend=8,
            ),
            pose(
                (-0.18, 0.50),
                -6,
                A(0.03, 0.07, 0.74, (-1, 0.45, -0.35), (1, 0, 0), (0, -1, 0), 78),
                G(0.47, 0.14, 0.43, -68, 2, (0, 0.15, 1)),
            ),
        ],
        row_scene,
        [handle("L"), handle("R"), rod(mid, (1.12, 0, 0.80))],
        ((0.24, 0, 0.68), 4.8, -32, 10),
    ),
    "latPulldown": (
        "female",
        ["back", "biceps"],
        [
            pose(
                (0.02, 0.55),
                -4,
                A(0.10, 0.36, 1.46, (-0.2, 1, -1), (0.1, 0, 1), (1, 0, 0), 80),
                G(0.40, 0.14, AN),
                nod=-12,
            ),
            pose(
                (0.02, 0.55),
                -14,
                A(0.13, 0.37, 1.09, (-0.3, 0.9, -1), (0.1, 0, 1), (1, 0, 0), 80),
                G(0.40, 0.14, AN),
                nod=-4,
            ),
        ],
        pull_scene,
        [bar, rod(mid, (0.13, 0, 2.05))],
        ((0.18, 0, 1.06), 6.2, -140, 8),
    ),
    "gluteBridge": (
        "female",
        ["glutes", "hamstrings"],
        [pose((0.0, 0.105), -90, flat, bent, **lie), pose((-0.07, 0.36), -122, flat, bent, nod=36)],
        mat_,
        [],
        ((-0.05, 0, 0.34), 3.6, 24, 12),
    ),
    "singleLegBridge": (
        "male",
        ["glutes", "hamstrings"],
        [
            pose(
                (0.0, 0.105),
                -90,
                flat,
                lr(
                    G(0.68, 0.10, 0.55, -50, 0, (-0.5, 0.1, 1)),
                    G(0.40, 0.13, AN, knee=(0.2, 0.1, 1)),
                ),
                **lie,
            ),
            pose(
                (-0.07, 0.36),
                -122,
                flat,
                lr(
                    G(0.66, 0.10, 0.80, -50, 0, (-0.5, 0.1, 1)),
                    G(0.40, 0.13, AN, knee=(0.2, 0.1, 1)),
                ),
                nod=36,
            ),
        ],
        mat_,
        [],
        ((-0.02, 0, 0.42), 3.8, 24, 12),
    ),
    "romanianDeadlift": (
        "male",
        ["hamstrings", "glutes", "back"],
        [
            pose(
                (0, 0.968),
                2,
                A(0.13, 0.20, 0.86, (-1, 0.5, 0), (0.05, 0, -1), (-1, 0, 0), 80),
                G(0, 0.12, AN),
            ),
            pose(
                (-0.24, 0.90),
                74,
                A(0.13, 0.19, 0.50, (-1, 0.5, 0.2), (0.05, 0, -1), (-1, 0, 0), 80),
                G(0, 0.12, AN),
                nod=-24,
            ),
        ],
        None,
        "w",
        ((-0.02, 0, 0.89), 5.2, -128, 9),
    ),
    "backpackPress": (
        "female",
        ["shoulders", "triceps"],
        [
            pose(
                (0, 0.968),
                2,
                A(0.24, 0.16, 1.34, (0.3, 0.5, -1), (0.1, 0, 1), (0, -1, 0), 25),
                G(0, 0.13, AN),
            ),
            pose(
                (0, 0.968),
                2,
                A(0.31, 0.16, 1.58, (0.3, 0.7, -1), (0.1, 0, 1), (0, -1, 0), 25),
                G(0, 0.13, AN),
            ),
            pose(
                (0, 0.968),
                0,
                A(0.10, 0.16, 1.83, (0.5, 0.8, -0.5), (0, 0, 1), (0, -1, 0), 25),
                G(0, 0.13, AN),
            ),
        ],
        None,
        [bag(0.06)],
        ((0.03, 0, 1.08), 6.4, 38, 7),
    ),
    "shoulderPress": (
        "male",
        ["shoulders", "triceps"],
        [
            pose(
                (0, 0.968),
                0,
                A(0.08, 0.34, 1.50, (0.3, 0.8, -1), (0, 0, 1), (1, 0, 0), 80),
                G(0, 0.13, AN),
            ),
            pose(
                (0, 0.968),
                0,
                A(0.04, 0.19, 1.88, (0.4, 1, -0.6), (0, 0, 1), (1, 0, 0), 80),
                G(0, 0.13, AN),
            ),
        ],
        None,
        "w",
        ((0, 0, 1.04), 6.0, 48, 7),
    ),
    "stepUp": (
        "female",
        ["thighs", "glutes"],
        [
            pose(
                (0.04, 0.93),
                14,
                lr(
                    A(0.26, 0.24, 1.08, (-1, 0.5, -0.5), grip=40),
                    A(-0.06, 0.30, 0.94, (-1, 0.5, 0), grip=40),
                ),
                lr(G(-0.06, 0.10, AN), G(0.34, 0.10, 0.32 + AN, 0, 4)),
            ),
            pose(
                (0.20, 1.06),
                14,
                lr(
                    A(0.16, 0.26, 1.1, (-1, 0.5, -0.3), grip=40),
                    A(0.10, 0.29, 1.06, (-1, 0.5, 0), grip=40),
                ),
                lr(G(0.02, 0.10, 0.52, 35, 2), G(0.34, 0.10, 0.32 + AN, 0, 4)),
            ),
            pose(
                (0.33, 1.272),
                2,
                A(0.38, 0.31, 1.19, (-1, 0.5, 0), grip=20),
                lr(G(0.34, 0.10, 0.32 + AN), G(0.34, 0.10, 0.32 + AN, 0, 4)),
            ),
        ],
        step,
        [],
        ((0.18, 0, 1.02), 6.5, 30, 9),
    ),
    "reverseLunge": (
        "male",
        ["thighs", "glutes"],
        [
            STAND(),
            pose(
                (-0.13, 0.86),
                5,
                A(-0.02, 0.24, 0.98, (-1, 0.9, 0), (0.3, -0.5, -0.8), (0, -1, 0), 20),
                lr(G(-0.36, 0.11, 0.22, 35, 2), G(0, 0.11, AN, 0, 4)),
            ),
            pose(
                (-0.36, 0.545),
                6,
                A(-0.32, 0.21, 0.68, (-1, 0.9, 0), (0.4, -0.6, -0.6), (0, -1, 0), 20),
                lr(G(-0.82, 0.11, 0.18, 64, 2, toe=-62), G(0, 0.11, AN, 0, 4)),
            ),
        ],
        None,
        [],
        ((-0.25, 0, 0.89), 5.3, 32, 9),
    ),
    "deadBug": (
        "female",
        ["core"],
        [
            pose(
                (0.05, 0.105),
                -90,
                A(-0.38, 0.16, 0.62, (0.3, 1, 0), (0, 0, 1), (0, -1, 0), 6),
                G(0.50, 0.10, 0.52, -10, 2, (-0.2, 0.1, 1)),
                **lie,
            ),
            pose(
                (0.05, 0.105),
                -90,
                lr(
                    A(-0.90, 0.17, 0.26, (0, 1, 0.4), (-1, 0, 0.15), (0, 0, 1), 6),
                    A(-0.38, 0.16, 0.62, (0.3, 1, 0), (0, 0, 1), (0, -1, 0), 6),
                ),
                lr(
                    G(0.50, 0.10, 0.52, -10, 2, (-0.2, 0.1, 1)),
                    G(0.86, 0.10, 0.21, -40, 2, (-0.2, 0.1, 1)),
                ),
                **lie,
            ),
        ],
        mat_,
        [],
        ((0.03, 0, 0.36), 4.5, 24, 14),
    ),
    "plank": (
        "male",
        ["core", "shoulders"],
        [
            pose(
                (0.12, 0.295),
                81,
                A(0.80, 0.13, 0.055, (-1, 0.1, -0.3), (1, -0.15, 0), (0, -1, 0), 85),
                G(-0.76, 0.09, 0.165, 78, 0, (0.2, 0.05, -1), toe=-58),
                nod=-10,
            ),
            pose(
                (0.12, 0.30),
                81,
                A(0.80, 0.13, 0.055, (-1, 0.1, -0.3), (1, -0.15, 0), (0, -1, 0), 85),
                G(-0.76, 0.09, 0.165, 78, 0, (0.2, 0.05, -1), toe=-58),
                nod=-10,
                breath=0.012,
            ),
        ],
        mat_,
        [],
        ((0.02, 0, 0.32), 4.2, 30, 12),
    ),
    "briskWalk": (
        "female",
        ["thighs", "glutes"],
        walk(0.33, 0.05, 1.0, 6),
        None,
        [],
        ((0, 0, 0.89), 5.2, 34, 8),
    ),
    "easyWalk": (
        "male",
        ["thighs", "glutes"],
        walk(0.24, 0.035, 0.45, 2),
        None,
        [],
        ((0, 0, 0.89), 5.2, 34, 8),
    ),
    "catCow": (
        "female",
        ["back", "core"],
        [
            pose(
                (-0.27, 0.475),
                50,
                A(0.20, 0.17, 0.05, (-1, 0.3, 0), (1, 0, 0), (0, 0, -1), 3),
                G(-0.66, 0.10, 0.07, 172, 0, (0.4, 0.05, -1)),
                bend=68,
                nod=38,
            ),
            pose(
                (-0.26, 0.47),
                98,
                A(0.20, 0.17, 0.05, (-1, 0.3, 0), (1, 0, 0), (0, 0, -1), 3),
                G(-0.66, 0.10, 0.07, 172, 0, (0.4, 0.05, -1)),
                bend=-30,
                nod=-46,
            ),
        ],
        mat_,
        [],
        ((-0.10, 0, 0.38), 3.6, 20, 10),
    ),
    "hipStretch": (
        "male",
        ["hips", "thighs"],
        [
            pose(
                (-0.10, 0.50),
                4,
                A(0.26, 0.09, 0.58, (-1, 0.9, 0), (0.8, -0.3, -0.4), (0, -0.2, -1), 18),
                lr(G(0.44, 0.11, AN, 0, 3), G(-0.55, 0.10, 0.07, 172, 0, (0.3, 0.02, -1))),
            ),
            pose(
                (0.10, 0.42),
                -4,
                A(0.40, 0.09, 0.52, (-1, 0.9, 0), (0.8, -0.3, -0.4), (0, -0.2, -1), 18),
                lr(G(0.44, 0.11, AN, 0, 3), G(-0.55, 0.10, 0.07, 172, 0, (0.3, 0.02, -1))),
            ),
        ],
        mat_,
        [],
        ((-0.02, 0, 0.58), 4.6, 38, 10),
    ),
    "calmBreathing": (
        "female",
        ["core"],
        [
            pose(
                (0.05, 0.105),
                -90,
                A(-0.12, 0.09, 0.215, (0.3, 1, -0.2), (0.2, -1, -0.1), (0, 0, -1), 10),
                G(0.45, 0.13, AN, knee=(0.2, 0.1, 1)),
                nod=10,
            ),
            pose(
                (0.05, 0.105),
                -90,
                A(-0.12, 0.09, 0.24, (0.3, 1, -0.2), (0.2, -1, -0.05), (0, 0, -1), 10),
                G(0.45, 0.13, AN, knee=(0.2, 0.1, 1)),
                nod=10,
                breath=0.03,
            ),
        ],
        mat_,
        [],
        ((-0.02, 0, 0.30), 3.4, 32, 16),
    ),
}


def goblet(P):
    if not hasattr(P, "_g"):
        P._g = group(
            [tube((0, 0, -0.09), (0, 0, 0.09), 0.018, "steel")]
            + [tube((0, 0, s * 0.08), (0, 0, s * 0.165), 0.085, "dark", 8) for s in (1, -1)]
            + [tube((0, 0, 0.16), (0, 0, 0.169), 0.05, "lime")]
        )
    c = np.array(mid(P))
    place(P._g, c + np.array([0.02, 0, 0]), (0.12, 0, 1), (1, 0, 0))


def build(id, w=480, h=381, samples=16):
    sex, works, keys, scene, props, cam = K[id]
    mats.clear()
    sc, co = studio(w, h, samples)
    if scene:
        scene()
    P = Person(sex, works)
    props = weights() if props == "w" else [goblet if p == "goblet" else p for p in props]
    at, dist, az, el = cam
    shot(co, at, dist, az, el, 72)

    def at_(t):
        """t from 0 to 1 through the keys, at an even pace."""
        n = len(keys) - 1
        i = min(int(t * n), n - 1)
        u = t * n - i
        p = lerp(keys[i], keys[i + 1], u)
        P.pose(p)
        [f(P) for f in props]

    return P, at_, keys


FRAMES = {"plank": 8, "calmBreathing": 12, "briskWalk": 16, "easyWalk": 16}
K["briskWalk"] = K["briskWalk"][:2] + (walk(0.33, 0.05, 1.0, 6, 16),) + K["briskWalk"][3:]
K["easyWalk"] = K["easyWalk"][:2] + (walk(0.24, 0.035, 0.45, 2, 16),) + K["easyWalk"][3:]
if __name__ == "__main__":
    # every exercise goes from the start to the end position; the app plays it there and back
    out = os.path.join(sys.argv[1], "exercises")
    os.makedirs(out, exist_ok=True)
    for id in sys.argv[2:] or K:
        n = FRAMES.get(id, 20)
        todo = [i for i in range(n) if not os.path.exists(f"{out}/{id}-{i:02}.png")]
        if not todo:
            continue
        P, at, keys = build(id, 480, 381, 12)
        for i in todo:
            at(i / (n - 1))
            render(f"{out}/{id}-{i:02}.png")
        print(id, flush=True)
