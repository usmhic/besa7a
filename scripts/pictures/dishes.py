"""Thirty dishes, modelled from the ingredients in their names. One unit is 10 cm."""

from scene import *
import random, mathutils
from mathutils import noise as nz

R = random.Random(1)
pi = math.pi


def fm(
    name,
    c1,
    c2=None,
    scale=4,
    rough=0.45,
    bump=0.25,
    bscale=None,
    sss=0.25,
    coat=0,
    stretch=(1, 1, 1),
    trans=0,
    sharp=0.5,
    vor=0,
):
    """Food: two colours mixed by noise, a little rough skin, light that enters it."""
    m = bpy.data.materials.new(name)
    n = m.node_tree.nodes
    l = m.node_tree.links
    p = n["Principled BSDF"]
    tc = n.new("ShaderNodeTexCoord")
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    l.new(tc.outputs["Object"], mp.inputs[0])
    no = n.new("ShaderNodeTexNoise")
    no.inputs["Scale"].default_value = scale
    no.inputs["Detail"].default_value = 5
    l.new(mp.outputs[0], no.inputs["Vector"])
    rp = n.new("ShaderNodeMapRange")
    rp.inputs[1].default_value = 0.5 - sharp * 0.4
    rp.inputs[2].default_value = 0.5 + sharp * 0.4
    l.new(no.outputs[0], rp.inputs[0])
    at = n.new("ShaderNodeAttribute")
    at.attribute_name = "v"
    ad = n.new("ShaderNodeMath")
    ad.operation = "ADD"
    ad.use_clamp = True
    l.new(rp.outputs[0], ad.inputs[0])
    l.new(at.outputs["Fac"], ad.inputs[1])
    mx = n.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.inputs[6].default_value = hexc(c1)
    mx.inputs[7].default_value = hexc(c2 or c1)
    l.new(ad.outputs[0], mx.inputs[0])
    l.new(mx.outputs[2], p.inputs["Base Color"])
    b = n.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = bump
    b.inputs["Distance"].default_value = 0.03
    if vor:
        q = n.new("ShaderNodeTexVoronoi")
        q.inputs["Scale"].default_value = vor
        l.new(mp.outputs[0], q.inputs["Vector"])
        l.new(q.outputs["Distance"], b.inputs["Height"])
    else:
        q = n.new("ShaderNodeTexNoise")
        q.inputs["Scale"].default_value = bscale or scale * 3
        q.inputs["Detail"].default_value = 4
        l.new(mp.outputs[0], q.inputs["Vector"])
        l.new(q.outputs[0], b.inputs["Height"])
    l.new(b.outputs[0], p.inputs["Normal"])
    p.inputs["Roughness"].default_value = rough
    p.inputs["Subsurface Weight"].default_value = sss
    p.inputs["Subsurface Radius"].default_value = (0.10, 0.05, 0.03)
    p.inputs["Subsurface Scale"].default_value = 0.5
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.12
    p.inputs["Transmission Weight"].default_value = trans
    return m


MT = dict(
    white=dict(c1="#f7f4f0", rough=0.18, bump=0, coat=0.6, sss=0),
    blue=dict(c1="#2f5fa8", c2="#3f74c4", scale=9, rough=0.2, bump=0, coat=0.6, sss=0),
    lilac=dict(c1="#d9c6e6", rough=0.35, bump=0, coat=0.3, sss=0),
    clay=dict(c1="#a8492a", c2="#c4623c", scale=3, rough=0.4, bump=0.05, coat=0.35, sss=0),
    clayin=dict(c1="#7e3219", c2="#8f3d20", rough=0.35, bump=0.05, coat=0.4, sss=0),
    wood=dict(c1="#a87443", c2="#c9955f", scale=2, stretch=(1, 9, 1), rough=0.6, bump=0.1, sss=0),
    eggw=dict(c1="#fffdf8", rough=0.3, bump=0.04, sss=0.5, coat=0.2),
    yolk=dict(c1="#f59a0c", c2="#ffb01f", scale=2, rough=0.2, bump=0.03, sss=0.5, coat=0.7),
    yolkb=dict(c1="#f2a93a", c2="#f8c15a", scale=10, rough=0.6, bump=0.2, sss=0.4),
    tom=dict(c1="#c81f12", c2="#e23a22", scale=2, rough=0.18, bump=0.03, coat=0.6, sss=0.3),
    tomin=dict(c1="#e8553c", c2="#f38a62", scale=9, rough=0.25, bump=0.15, coat=0.5, sss=0.4),
    tsauce=dict(
        c1="#b3200d", c2="#dc4a22", scale=6, rough=0.25, bump=0.7, bscale=11, coat=0.6, sss=0.3
    ),
    crust=dict(c1="#b06a26", c2="#dda258", scale=2.5, rough=0.7, bump=0.25, bscale=14, sss=0.1),
    crumb=dict(c1="#ead0a0", c2="#d9b47c", scale=9, rough=0.9, bump=0.9, bscale=22, sss=0.3),
    pea=dict(c1="#8d9a36", c2="#b0b955", scale=2.5, rough=0.3, bump=0.15, coat=0.4, sss=0.3),
    oil=dict(c1="#c9a50f", c2="#dcbc22", rough=0.05, bump=0, coat=1, sss=0.3),
    milk=dict(c1="#fbf5ea", rough=0.25, bump=0.03, sss=0.6, coat=0.4),
    yog=dict(c1="#fffdf6", rough=0.5, bump=0.05, sss=0.3),
    oat=dict(c1="#d8b27a", c2="#efd7a8", scale=5, rough=0.7, bump=0.4, sss=0.3),
    bana=dict(c1="#f7e6a6", c2="#efd684", scale=5, rough=0.45, bump=0.15, sss=0.6),
    banaskin=dict(c1="#e9cf72", rough=0.5, sss=0.5),
    dark=dict(c1="#4c2c18", rough=0.6),
    straw=dict(
        c1="#c5121b", c2="#e3303a", scale=2, rough=0.2, bump=0.55, vor=13, coat=0.5, sss=0.3
    ),
    leaf=dict(c1="#3c7a24", c2="#69a83c", scale=4, rough=0.45, bump=0.3, sss=0.2, coat=0.15),
    leaf2=dict(c1="#6fae3a", c2="#a9d267", scale=3, rough=0.4, bump=0.35, sss=0.4, coat=0.2),
    berry=dict(c1="#26315f", c2="#48588f", scale=4, rough=0.5, bump=0.08, sss=0.1),
    alm=dict(
        c1="#8a4a20",
        c2="#b87440",
        scale=5,
        stretch=(1, 8, 8),
        rough=0.65,
        bump=0.6,
        bscale=10,
        sss=0.1,
    ),
    bag=dict(c1="#d9983e", c2="#f2cd80", scale=3, rough=0.6, bump=1, vor=9, sss=0.35),
    honey=dict(c1="#d07a06", c2="#e8960f", rough=0.05, bump=0, coat=1, sss=0.5),
    cheese=dict(c1="#fffdf7", c2="#f7f1e6", scale=7, rough=0.5, bump=0.35, bscale=9, sss=0.6),
    chick=dict(c1="#c98f3a", c2="#ebc67c", scale=3, rough=0.4, bump=0.2, sss=0.35, coat=0.25),
    roast=dict(c1="#9a5a1c", c2="#dba04a", scale=4, rough=0.6, bump=0.5, sss=0.15),
    pot=dict(c1="#e6bd55", c2="#f4dc95", scale=4, rough=0.5, bump=0.3, sss=0.5, coat=0.15),
    onion=dict(c1="#8f2f6c", c2="#d79ac4", scale=4, rough=0.25, bump=0.05, sss=0.5, coat=0.4),
    chik=dict(
        c1="#8a420f", c2="#dd9434", scale=2.6, rough=0.32, bump=0.55, bscale=9, sss=0.25, coat=0.5
    ),
    bone=dict(c1="#efe3cd", rough=0.5, sss=0.4),
    chikin=dict(
        c1="#f0dcbc", c2="#e2c295", scale=5, stretch=(1, 4, 1), rough=0.55, bump=0.5, sss=0.4
    ),
    tsa=dict(
        c1="#b8640f", c2="#dd9328", scale=3, rough=0.18, bump=0.35, bscale=5, coat=0.8, sss=0.4
    ),
    olive=dict(c1="#5f7320", c2="#93a13b", scale=3, rough=0.22, bump=0.06, coat=0.6, sss=0.2),
    oliveb=dict(c1="#2b1a26", c2="#4a2c40", rough=0.22, bump=0.05, coat=0.6, sss=0.1),
    hole=dict(c1="#2c3208", rough=0.6),
    lemr=dict(c1="#efc013", c2="#f8d53a", rough=0.35, bump=0.25, bscale=30, coat=0.3, sss=0.3),
    lemi=dict(c1="#fff3b8", c2="#f7e173", scale=5, rough=0.2, bump=0.2, sss=0.6, coat=0.5),
    pith=dict(c1="#ffe9bd", rough=0.6, sss=0.5),
    orar=dict(c1="#ec7408", c2="#f88f1c", rough=0.35, bump=0.3, bscale=30, coat=0.3, sss=0.3),
    orai=dict(
        c1="#f98a12",
        c2="#ffb04a",
        scale=6,
        stretch=(1, 1, 1),
        rough=0.18,
        bump=0.3,
        sss=0.6,
        coat=0.6,
    ),
    fish=dict(
        c1="#50616e", c2="#c9d6dd", scale=3, rough=0.25, bump=0.35, vor=22, coat=0.4, sss=0.1
    ),
    char=dict(c1="#2a1d18", c2="#5a4335", rough=0.7, bump=0.3),
    eye=dict(c1="#101418", rough=0.1, coat=1),
    fil=dict(
        c1="#e3c79c",
        c2="#f7ead0",
        scale=3,
        stretch=(1, 3, 1),
        rough=0.45,
        bump=0.6,
        sss=0.4,
        coat=0.2,
    ),
    cherm=dict(c1="#5d7a1c", c2="#a58a28", scale=9, rough=0.5, bump=1, bscale=14, coat=0.4),
    rice=dict(c1="#fffef9", c2="#fbf3e2", scale=2, rough=0.6, bump=0, sss=0),
    cous=dict(c1="#efc765", c2="#fdeab0", scale=2, rough=0.7, bump=0, sss=0),
    lent=dict(c1="#55331a", c2="#9a6a38", scale=3, rough=0.4, bump=0.08, coat=0.3, sss=0.15),
    lsa=dict(c1="#5a3216", c2="#7d4a22", scale=4, rough=0.2, bump=0.4, coat=0.6, sss=0.2),
    carr=dict(c1="#e2650a", c2="#fb9433", scale=3, rough=0.3, bump=0.12, coat=0.35, sss=0.4),
    zuc=dict(c1="#2f6b22", c2="#5c9a38", scale=5, rough=0.3, bump=0.08, coat=0.3),
    zin=dict(c1="#e0eeb4", c2="#c6dd8c", scale=5, rough=0.4, bump=0.1, sss=0.5, coat=0.2),
    turn=dict(c1="#f7efdc", c2="#e6d6b4", scale=3, rough=0.4, bump=0.1, sss=0.5, coat=0.2),
    pump=dict(c1="#e08a12", c2="#f6b53e", scale=4, rough=0.4, bump=0.2, sss=0.4, coat=0.2),
    kef=dict(c1="#4a2110", c2="#8a4a28", scale=5, rough=0.4, bump=1, bscale=11, coat=0.4, sss=0.1),
    bsa=dict(c1="#c2411a", c2="#e06a30", scale=4, rough=0.2, bump=0.35, coat=0.7, sss=0.35),
    bean=dict(c1="#f8ecd2", c2="#e6cfa2", scale=2, rough=0.3, bump=0.05, coat=0.35, sss=0.45),
    tuna=dict(
        c1="#c08a72", c2="#ecc7b0", scale=6, stretch=(1, 3, 1), rough=0.55, bump=0.8, sss=0.35
    ),
    omel=dict(c1="#e09a16", c2="#fbd45c", scale=2.4, rough=0.4, bump=0.35, sss=0.4, coat=0.25),
    pep=dict(c1="#c21a14", c2="#e5402c", rough=0.2, bump=0.04, coat=0.5, sss=0.3),
    zaal=dict(c1="#6e2c12", c2="#b5552a", scale=6, rough=0.3, bump=1, bscale=9, coat=0.6, sss=0.2),
    lsoup=dict(c1="#a4581a", c2="#c67a2c", scale=3, rough=0.2, bump=0.2, coat=0.7, sss=0.4),
    spin=dict(c1="#1f4a16", c2="#3f7a2a", scale=5, rough=0.3, bump=0.6, coat=0.4, sss=0.1),
    whole=dict(c1="#7c4a1f", c2="#b0763a", scale=4, rough=0.75, bump=0.35, bscale=16),
    wcr=dict(c1="#b98a52", c2="#d9b27a", scale=10, rough=0.9, bump=0.9, bscale=22, sss=0.2),
    turk=dict(c1="#efc6ac", c2="#f8ddca", scale=4, rough=0.35, bump=0.15, sss=0.5, coat=0.2),
    seed=dict(c1="#ecd9ae", rough=0.6),
    har=dict(c1="#b23a12", c2="#d4602a", scale=3.5, rough=0.18, bump=0.3, coat=0.8, sss=0.4),
    csoup=dict(c1="#d49a28", c2="#ebbd55", scale=3, rough=0.12, bump=0.15, coat=0.9, sss=0.5),
    date=dict(
        c1="#3a1509",
        c2="#7a3717",
        scale=3,
        stretch=(0.6, 5, 5),
        rough=0.25,
        bump=0.9,
        bscale=5,
        coat=0.6,
        sss=0.2,
    ),
    hum=dict(c1="#dcbd84", c2="#edd7a8", scale=4, rough=0.45, bump=0.12, sss=0.4),
    pap=dict(c1="#a8280c", c2="#cf4a1a", rough=0.8),
    cuc=dict(c1="#24601f", c2="#3f8430", scale=6, rough=0.3, bump=0.1, coat=0.4),
    cin=dict(c1="#d8ecb0", c2="#bfdc8c", scale=6, rough=0.3, bump=0.1, sss=0.6, coat=0.4),
    cumin=dict(c1="#6b4520", rough=0.8),
)
cache = {}


def m(n):
    if n not in cache:
        cache[n] = fm(n, **MT[n])
    return cache[n]


# ---- shapes: (V, F)
def ico(sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1)
    o = bpy.context.object
    V = np.array([v.co[:] for v in o.data.vertices])
    F = [list(p.vertices) for p in o.data.polygons]
    bpy.data.objects.remove(o)
    return V, F


def lathe(prof, n=64, a0=0, a1=360, close=True):
    full = abs(a1 - a0) >= 360
    k = n if full else n + 1
    V = []
    F = []
    for i in range(k):
        a = math.radians(a0 + (a1 - a0) * i / n)
        V += [[r * math.cos(a), r * math.sin(a), z] for r, z in prof]
    q = len(prof)
    for i in range(n):
        for j in range(q - 1):
            F.append([i * q + j, ((i + 1) % k) * q + j, ((i + 1) % k) * q + j + 1, i * q + j + 1])
    return np.array(V, float), F


def bumpy(V, amp, sc, seed=0):
    N = V / (np.linalg.norm(V, axis=1, keepdims=True) + 1e-9)
    return (
        V
        + N
        * np.array(
            [
                amp
                * nz.noise(
                    mathutils.Vector(v * sc) + mathutils.Vector((seed * 7.3, seed * 3.1, seed))
                )
                for v in V
            ]
        )[:, None]
    )


def add_(V, F, mt, at=(0, 0, 0), rot_=(0, 0, 0), s=1, sub=0, name="x", smooth=True, v=None):
    A = mathutils.Euler([math.radians(a) for a in rot_]).to_matrix()
    A = np.array(A)
    s = np.array(s if isinstance(s, (tuple, list)) else (s,) * 3, float)
    return mesh(
        name,
        (np.asarray(V) * s) @ A.T + np.array(at, float),
        F,
        m(mt),
        sub,
        smooth=smooth,
        at=dict(v=np.full(len(V), v)) if v is not None else None,
    )


def scatter(proto, T, mt, sub=0):
    """Many copies as one mesh. T: (position, euler degrees, scale)."""
    V, F = proto
    F = np.array(F, dtype=object)
    out = []
    fs = []
    vv = []
    for i, (p, r, s) in enumerate(T):
        A = np.array(mathutils.Euler([math.radians(a) for a in r]).to_matrix())
        s = np.array(s if isinstance(s, (tuple, list)) else (s,) * 3, float)
        out.append((V * s) @ A.T + np.array(p))
        vv.append(np.full(len(V), R.uniform(-0.45, 0.45)))
        o = i * len(V)
        fs += [[int(a) + o for a in f] for f in F]
    return mesh("s", np.concatenate(out), fs, m(mt), sub, at=dict(v=np.concatenate(vv)))


def pts(n, c, r, gap=0, tries=60):
    """Points in a disc that keep their distance."""
    P = []
    for _ in range(n):
        for _ in range(tries):
            a = R.uniform(0, 2 * pi)
            d = r * math.sqrt(R.random())
            p = (c[0] + d * math.cos(a), c[1] + d * math.sin(a))
            if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > gap * gap for q in P):
                P.append(p)
                break
    return P


dome = lambda c, r, h, z0=0: lambda p: z0 + h * max(
    0, 1 - ((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2) / r**2
)
anyrot = lambda: (R.uniform(0, 360), R.uniform(0, 360), R.uniform(0, 360))


def flatrot(t=14):
    return (R.uniform(-t, t), R.uniform(-t, t), R.uniform(0, 360))


# ---- tableware; returns the height of the food
def plate(z=0, r=1.36, mt="white"):
    add_(
        *lathe(
            [
                (0, 0.05),
                (0.88 * r / 1.36, 0.05),
                (1.0 * r / 1.36, 0.075),
                (1.28 * r / 1.36, 0.16),
                (r, 0.17),
                (r, 0.145),
                (1.25 * r / 1.36, 0.12),
                (0.92 * r / 1.36, 0.0),
                (0, 0),
            ],
            96,
        ),
        mt,
        sub=1,
    )
    return 0.055


def bowl(food=None, at=(0, 0, 0), r=1.22, h=0.62, level=0.47, rim="blue", body="white", bump=True):
    k = r / 1.22
    P = [
        (0, 0.07),
        (0.45 * k, 0.075),
        (0.80 * k, 0.16),
        (1.05 * k, 0.36 * h / 0.62),
        (1.16 * k, h - 0.02),
        (1.19 * k, h),
        (r, h - 0.01),
        (1.10 * k, 0.34 * h / 0.62),
        (0.82 * k, 0.10),
        (0.50 * k, 0.03),
        (0.48 * k, 0),
        (0, 0),
    ]
    add_(*lathe(P, 96), body, at, sub=1)
    add_(
        *lathe(
            [
                (1.163 * k, h - 0.03),
                (1.188 * k, h + 0.006),
                (1.212 * k, h + 0.003),
                (1.216 * k, h - 0.05),
            ],
            96,
        ),
        rim,
        at,
        sub=1,
    )
    if body == "white":
        add_(
            *lathe([(1.165 * k, 0.47 * h / 0.62 + 0.03), (1.178 * k, 0.50 * h / 0.62 + 0.03)], 96),
            rim,
            at,
        )
    lv = level * h / 0.62
    rr = np.interp(level, [0.3, 0.36, 0.60], [0.98, 1.05, 1.155]) * k
    if food:
        pool(food, (at[0], at[1], at[2] + lv), rr)
    return at[2] + lv, rr


def pool(mt, at, r, w=0.012, sc=2.2, seed=3):
    """The surface of a soup or sauce."""
    V = [[0, 0, 0]]
    F = []
    n = 72
    k = 26
    for i in range(1, k + 1):
        for j in range(n):
            a = 2 * pi * j / n
            V.append([r * i / k * math.cos(a), r * i / k * math.sin(a), 0])
    for j in range(n):
        F.append([0, 1 + j, 1 + (j + 1) % n])
    for i in range(k - 1):
        for j in range(n):
            F.append(
                [
                    1 + i * n + j,
                    1 + (i + 1) * n + j,
                    1 + (i + 1) * n + (j + 1) % n,
                    1 + i * n + (j + 1) % n,
                ]
            )
    V = np.array(V)
    V[:, 2] = [
        w * nz.noise(mathutils.Vector((v[0] * sc, v[1] * sc, seed)))
        - 0.0
        + 0.02 * max(0, (math.hypot(v[0], v[1]) / r - 0.93) / 0.07) ** 2
        for v in V
    ]
    return add_(V, F, mt, at)


def tagine(food, level=0.30):
    P = [
        (0, 0.08),
        (0.95, 0.08),
        (1.12, 0.14),
        (1.19, 0.34),
        (1.22, 0.40),
        (1.32, 0.42),
        (1.36, 0.40),
        (1.35, 0.33),
        (1.26, 0.10),
        (1.05, 0.0),
        (0, 0),
    ]
    add_(*lathe(P, 96), "clay", sub=1)
    add_(*lathe([(1.225, 0.402), (1.27, 0.418), (1.31, 0.417)], 96), "clayin", (0, 0, 0.004))
    pool(food, (0, 0, level), 1.175, 0.03)
    return level, 1.13


# ---- ingredients
def blob(mt, at, s, amp=0.18, sc=1.4, seed=None, sub=3, rot_=(0, 0, 0)):
    V, F = ico(sub)
    return add_(bumpy(V, amp, sc, R.random() * 50 if seed is None else seed), F, mt, at, rot_, s, 1)


def boiled(at, a=0, s=0.27, tilt=0):
    prof = [
        (0, 0),
        (0.62, 0),
        (0.9, -0.02),
        (1, -0.12),
        (0.93, -0.45),
        (0.6, -0.80),
        (0.25, -0.94),
        (0, -0.96),
    ]
    V, F = lathe(prof, 40)
    V[:, 0] = V[:, 0] * 1.28 + np.where(V[:, 0] > 0, V[:, 0] * 0.10, 0)
    r = (tilt, 0, a)
    add_(V, F, "eggw", (at[0], at[1], at[2] + s * 0.80), r, s * 0.92, 1)
    V, F = lathe([(0, 0.10), (0.25, 0.09), (0.45, 0.05), (0.54, -0.02), (0.54, -0.06)], 32)
    add_(V, F, "yolkb", (at[0] - 0.02, at[1], at[2] + s * 0.80 + 0.002), r, s, 1)


def fried(at, s=0.36, seed=1):
    V, F = lathe(
        [(0, 0.10), (0.4, 0.10), (0.68, 0.075), (0.90, 0.05), (1, 0.02), (0.97, -0.02), (0, -0.03)],
        56,
    )
    ang = np.arctan2(V[:, 1], V[:, 0])
    rr = np.hypot(V[:, 0], V[:, 1])
    w = (
        1
        + 0.13 * np.sin(3 * ang + seed) * rr
        + 0.09 * np.sin(5 * ang + 2 * seed) * rr
        + 0.05 * np.sin(9 * ang + seed * 3) * rr
    )
    V[:, :2] *= w[:, None]
    V[:, 2] += 0.02 * np.sin(7 * ang + seed) * rr
    add_(V, F, "eggw", at, (0, 0, 0), s, 1)
    V, F = lathe([(0, 0.30), (0.18, 0.28), (0.33, 0.20), (0.41, 0.08), (0.42, 0.02)], 36)
    add_(V, F, "yolk", (at[0] + 0.02, at[1], at[2] + s * 0.05), (0, 0, 0), s, 1)


def khobz(at, a, r=0.85, wedge=95):
    P = [
        (0, 0.20),
        (r * 0.55, 0.20),
        (r * 0.85, 0.165),
        (r * 0.97, 0.10),
        (r, 0.05),
        (r * 0.95, 0.01),
        (0, 0),
    ]
    V, F = lathe(P, 30, 0, wedge)
    add_(V, F, "crust", at, (0, 0, a), 1)
    q = len(P)
    for e in (0, 30):
        W = np.array(V[e * q : (e + 1) * q])
        W = np.concatenate([W, [[0, 0, 0.1]]])
        c = W.mean(0)
        n = (
            np.array(
                [math.sin(math.radians(wedge * e / 30)), -math.cos(math.radians(wedge * e / 30)), 0]
            )
            * (1 if e == 0 else -1)
            * 0.002
        )
        add_(
            W + n,
            [list(range(q)) if e == 0 else list(range(q))[::-1]],
            "crumb",
            at,
            (0, 0, a),
            1,
            smooth=False,
        )


def cherry(at, s=0.13, half=True, rz=None):
    if half:
        V, F = lathe(
            [(0, 0), (0.88, 0), (0.98, -0.05), (1, -0.15), (0.9, -0.55), (0.55, -0.88), (0, -1)], 28
        )
        r = (R.uniform(-16, 16), R.uniform(-16, 16), R.uniform(0, 360))
        p = (at[0], at[1], at[2] + s * 0.8)
        add_(V, F, "tom", p, r, s, 1)
        V, F = lathe([(0, 0.02), (0.6, 0.02), (0.86, 0.01)], 28)
        add_(V, F, "tomin", p, r, s)
        A = np.array(mathutils.Euler([math.radians(a) for a in r]).to_matrix())
        scatter(
            ico(1),
            [
                (
                    np.array(p)
                    + A @ np.array([0.52 * s * math.cos(a), 0.52 * s * math.sin(a), 0.03 * s]),
                    (0, 0, math.degrees(a)),
                    (0.17 * s, 0.08 * s, 0.05 * s),
                )
                for a in np.arange(0, 6.2, 0.785)
            ],
            "lemi",
        )
    else:
        blob("tom", (at[0], at[1], at[2] + s * 0.9), (s, s, s * 0.92), 0.03)


def cucumber(at, s=0.24, rot_=None):
    r = rot_ or flatrot(10)
    h = 0.055 / s
    V, F = lathe(
        [(0, h), (0.86, h), (0.97, h * 0.9), (1, h * 0.6), (1, -h * 0.6), (0.95, -h), (0, -h)], 40
    )
    add_(V, F, "cuc", at, r, s)
    V, F = lathe([(0, h * 1.03), (0.6, h * 1.05), (0.92, h * 1.03)], 40)
    add_(V, F, "cin", at, r, s)
    A = np.array(mathutils.Euler([math.radians(a) for a in r]).to_matrix())
    scatter(
        ico(1),
        [
            (
                np.array(at)
                + A @ np.array([0.45 * s * math.cos(a), 0.45 * s * math.sin(a), h * s * 1.05]),
                (r[0], r[1], r[2] + math.degrees(a)),
                (0.13 * s, 0.05 * s, 0.03 * s),
            )
            for a in np.arange(0, 6.2, 0.523)
        ],
        "yog",
    )


def lettuce(at, s=0.5, mt="leaf2", a=None):
    n = 22
    V = []
    F = []
    sd = R.random() * 30
    for i in range(n + 1):
        for j in range(n + 1):
            u, v = i / n * 2 - 1, j / n
            w = (math.sin(pi * min(1, v * 0.93 + 0.07)) ** 0.6) * 0.62
            e = abs(u) ** 2
            x = u * w * (1 + 0.10 * math.sin(v * 22 + sd))
            z = (
                0.30 * u * u * w
                + 0.24 * v * v * 0.6
                + e * 0.09 * math.sin(v * 24 + sd + u * 3)
                + 0.05 * v * math.sin(u * 14 + sd)
                + 0.02
            )
            V.append([x, v - 0.45, z])
    for i in range(n):
        for j in range(n):
            F.append(
                [
                    i * (n + 1) + j,
                    (i + 1) * (n + 1) + j,
                    (i + 1) * (n + 1) + j + 1,
                    i * (n + 1) + j + 1,
                ]
            )
    o = add_(
        V,
        F,
        mt,
        at,
        (R.uniform(-12, 8), R.uniform(-12, 12), R.uniform(0, 360) if a is None else a),
        s,
        1,
        v=R.uniform(-0.4, 0.4),
    )
    x = o.modifiers.new("t", "SOLIDIFY")
    x.thickness = 0.008


def onion(at, s=0.14):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=s,
        minor_radius=s * 0.12,
        location=at,
        rotation=[math.radians(a) for a in flatrot(22)],
    )
    o = bpy.context.object
    o.scale = (1, R.uniform(0.7, 1), 0.9)
    o.data.materials.append(m("onion"))
    o.data.shade_smooth()


def herb(P, zf, s=0.10, mt="leaf"):
    """Parsley and coriander: small leaves with three lobes."""
    L = [
        (0, -0.9),
        (0.18, -0.5),
        (0.62, -0.55),
        (0.95, -0.1),
        (0.62, 0.05),
        (0.66, 0.5),
        (0.30, 0.42),
        (0, 1),
        (-0.30, 0.42),
        (-0.66, 0.5),
        (-0.62, 0.05),
        (-0.95, -0.1),
        (-0.62, -0.55),
        (-0.18, -0.5),
    ]
    V = np.array([[0, 0, 0.0]] + [[x, y, 0.16 * abs(x) + 0.10 * abs(y)] for x, y in L])
    F = [[0, 1 + i, 1 + (i + 1) % 14] for i in range(14)]
    T = []
    for p in P:
        for k in range(R.choice([1, 2, 2, 3])):
            T.append(
                (
                    (
                        p[0] + R.uniform(-0.06, 0.06),
                        p[1] + R.uniform(-0.06, 0.06),
                        zf(p) + 0.02 + 0.012 * k,
                    ),
                    flatrot(26),
                    s * R.uniform(0.55, 1.1),
                )
            )
    scatter((V, F), T, mt, 1)


def chickproto():
    V, F = ico(2)
    V = bumpy(V, 0.10, 1.5, 4)
    i = V[:, 0] > 0.75
    V[i, 0] += 0.18
    V[:, 1] *= 1 - 0.10 * np.exp(-((V[:, 1] / 0.18) ** 2))
    return V, F


def beanproto():
    V, F = ico(2)
    V = V * [1.45, 0.78, 0.72]
    V[:, 1] += 0.28 * V[:, 0] ** 2 - 0.25
    return V, F


def almproto():
    V, F = ico(2)
    t = (V[:, 0] + 1) / 2
    V = V * np.stack([np.full(len(V), 1.5), 0.95 - 0.45 * t**2, (0.62 - 0.25 * t)], 1)
    return V, F


def pile(proto, mt, n, c, r, h, z0, s, gap=0.6, sub=0, flat=False, layers=1):
    f = dome(c, r * 1.08, h, z0)
    T = []
    for l in range(layers):
        T += [
            (
                (p[0], p[1], f(p) - l * s * 1.1 + R.uniform(0, 0.25 * s)),
                flatrot(28) if flat else anyrot(),
                s * R.uniform(0.88, 1.12),
            )
            for p in pts(n, c, r, s * gap)
        ]
    return scatter(proto, T, mt, sub), f


def grains(mt, c, r, h, z0, n, s, long=True):
    f = dome(c, r * 1.04, h, z0)
    V, F = lathe(
        [(0, 0)] + [(x, h * (1 - (x / (r * 1.04)) ** 2)) for x in np.linspace(r, 0, 14)], 40
    )
    add_(V, F, mt, (c[0], c[1], z0 - 0.01))
    T = [
        (
            (p[0], p[1], f(p) + R.uniform(-0.01, 0.018)),
            (R.uniform(-28, 28), R.uniform(-28, 28), R.uniform(0, 360)) if long else (0, 0, 0),
            (s * 2.9, s * 0.8, s * 0.8) if long else s * R.uniform(0.7, 1.25),
        )
        for p in pts(n, c, r, 0, 1)
    ]
    scatter(ico(1), T, mt, 1 if long else 0)
    return f


def stick(mt, at, a, L=0.9, w=0.13, skin=None, tilt=0):
    V, F = ico(3)
    p = 4
    V = np.sign(V) * np.abs(V) ** 0.45
    V = V / np.max(np.abs(V))
    V[:, 1:] *= 1 - 0.18 * (V[:, :1] + 1) / 2
    add_(
        bumpy(V, 0.05, 2, R.random() * 9),
        F,
        mt,
        at,
        (R.uniform(-15, 15), tilt, a),
        (L / 2, w, w),
        1,
    )
    if skin:
        q = V.copy()
        k = q[:, 2] < -0.2
        q[:, 2] = np.where(k, q[:, 2] * 1.04, q[:, 2])
        q = V * [1.004, 1.03, 1]
        q[:, 2] = np.minimum(q[:, 2], -0.35) * 1.05
        add_(q, F, skin, at, (R.uniform(-1, 1) + 168, tilt, a), (L / 2, w, w), 1)


def coin(mt, at, s=0.15, h=0.05, t=16):
    k = h / s
    V, F = lathe([(0, k), (0.88, k), (1, k * 0.6), (1, -k * 0.6), (0.88, -k), (0, -k)], 28)
    add_(V, F, mt, at, flatrot(t), s)


def citrus(at, s, rind, inside, rot_=None, h=0.05):
    r = rot_ or flatrot(8)
    k = h / s
    V, F = lathe([(0.93, k * 0.98), (0.99, k * 0.8), (1, -k * 0.8), (0.93, -k), (0, -k)], 44)
    add_(V, F, rind, at, r, s)
    V, F = lathe([(0, k * 0.9), (0.90, k * 0.95), (0.94, k * 0.98)], 44)
    add_(V, F, "pith", at, r, s)
    n = 10
    U = [(0.07, 0), (0.80, 0.243), (0.885, 0.13), (0.90, 0), (0.885, -0.13), (0.80, -0.243)]
    V = np.array(
        [[0.45, 0, k * 1.35]]
        + [[x, y, k * 1.0] for x, y in U]
        + [[x * 0.97 + 0.012, y * 0.88, k * 1.25] for x, y in U]
    )
    F = [[0, 7 + i, 7 + (i + 1) % 6] for i in range(6)] + [
        [7 + i, 1 + i, 1 + (i + 1) % 6, 7 + (i + 1) % 6] for i in range(6)
    ]
    A = mathutils.Euler([math.radians(a) for a in r]).to_matrix()
    T = []
    allV = []
    allF = []
    for i in range(n):
        B = np.array(mathutils.Euler((0, 0, 2 * pi * i / n)).to_matrix())
        allF += [[a + len(allV) * len(V) for a in f] for f in F]
        allV.append(V @ B.T)
    add_(np.concatenate(allV), allF, inside, at, r, s, 1)


def banana(at, s=0.17):
    r = flatrot(14)
    k = 0.35
    V, F = lathe([(0, k), (0.9, k), (1, k * 0.8), (1, -k), (0, -k)], 28)
    add_(V, F, "bana", at, r, s, 1)
    A = np.array(mathutils.Euler([math.radians(a) for a in r]).to_matrix())
    scatter(
        ico(1),
        [
            (
                np.array(at)
                + A @ np.array([d * s * math.cos(a), d * s * math.sin(a), k * s * 1.0]),
                r,
                (0.07 * s, 0.045 * s, 0.03 * s),
            )
            for d, q in ((0.22, 6),)
            for a in np.arange(0, 6.2, 2 * pi / q)
        ],
        "dark",
    )


def strawberry(at, s=0.2, rot_=None):
    V, F = lathe(
        [
            (0, 0.72),
            (0.35, 0.72),
            (0.72, 0.60),
            (0.85, 0.30),
            (0.74, -0.15),
            (0.48, -0.62),
            (0.20, -0.92),
            (0, -1),
        ],
        28,
    )
    r = rot_ or (R.uniform(70, 115), 0, R.uniform(0, 360))
    add_(V, F, "straw", at, r, s, 1)
    A = np.array(mathutils.Euler([math.radians(a) for a in r]).to_matrix())
    L = [
        (
            np.array([[0, 0, 0.74], [0.16, 0.3, 0.80], [0, 0.78, 0.72], [-0.16, 0.3, 0.80]])
            @ np.array(mathutils.Euler((0, 0, a)).to_matrix()).T
        )
        for a in np.arange(0, 6.2, 2 * pi / 7)
    ]
    add_(
        np.concatenate(L),
        [[i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3] for i in range(7)],
        "leaf",
        at,
        r,
        s,
        1,
    )


def halfberry(at, s=0.2):
    V, F = lathe([(0, 0.02), (0.4, 0.02), (0.72, 0), (0.82, -0.1), (0.72, -0.5), (0, -0.7)], 28)
    V[:, 0] *= 1.15
    V[:, 1] *= np.interp(V[:, 0], [-0.9, 0.9], [1, 0.55])
    r = flatrot(16)
    p = (at[0], at[1], at[2] + s * 0.6)
    add_(V, F, "straw", p, r, s, 1)
    V, F = lathe([(0, 0.045), (0.35, 0.04), (0.62, 0.02)], 28)
    V[:, 0] *= 1.15
    V[:, 1] *= np.interp(V[:, 0], [-0.9, 0.9], [1, 0.5])
    add_(V, F, "tomin", p, r, s, v=0.5)


def blue(P, z, s=0.085):
    V, F = lathe(
        [
            (0, 0.80),
            (0.16, 0.80),
            (0.30, 1.02),
            (0.40, 0.96),
            (0.72, 0.68),
            (0.98, 0.15),
            (0.95, -0.35),
            (0.6, -0.8),
            (0, -1),
        ],
        20,
    )
    scatter(
        (V, F),
        [((p[0], p[1], z + s * 0.8), flatrot(50), s * R.uniform(0.85, 1.1)) for p in P],
        "berry",
        1,
    )


def dates(L, z):
    V, F = ico(3)
    V = bumpy(V, 0.07, 2.5, 3) * [1.75, 0.86, 0.82]
    for x, y, a in L:
        add_(V, F, "date", (x, y, z + 0.15), (R.uniform(-20, 20), R.uniform(-6, 6), a), 0.18, 1)
        c = math.radians(a)
        add_(
            *ico(1),
            "cumin",
            (x + 0.31 * math.cos(c), y + 0.31 * math.sin(c), z + 0.15),
            (0, 0, a),
            (0.02, 0.04, 0.04),
        )


def almonds(P, z):
    scatter(
        almproto(),
        [
            (
                (p[0], p[1], (z(p) if callable(z) else z) + 0.05),
                flatrot(24),
                0.105 * R.uniform(0.92, 1.1),
            )
            for p in P
        ],
        "alm",
        1,
    )


def olives(P, z, mt="olive"):
    for p in P:
        r = (R.uniform(50, 120), 0, R.uniform(0, 360))
        V, F = lathe(
            [
                (0.0, 0.9),
                (0.22, 0.92),
                (0.30, 1.1),
                (0.62, 0.9),
                (0.86, 0.3),
                (0.84, -0.4),
                (0.5, -0.98),
                (0, -1.12),
            ],
            24,
        )
        add_(V, F, mt, (p[0], p[1], z + 0.08), r, 0.105, 1)
        V, F = lathe([(0, 1.02), (0.24, 1.03)], 16)
        add_(V, F, "hole", (p[0], p[1], z + 0.08), r, 0.105)


def drum(at, a, s=0.62, tilt=0):
    P = [
        (0, -1),
        (0.35, -0.95),
        (0.60, -0.70),
        (0.68, -0.35),
        (0.62, 0),
        (0.45, 0.35),
        (0.28, 0.62),
        (0.20, 0.78),
        (0.12, 0.82),
        (0, 0.82),
    ]
    V, F = lathe([(r * 0.72, z) for r, z in P], 36)
    V = bumpy(V, 0.10, 2.2, R.random() * 9)
    r = (90 + tilt, 0, a)
    add_(V, F, "chik", at, r, s, 1)
    V, F = lathe(
        [(0, 0.7), (0.08, 0.7), (0.075, 1.02), (0.13, 1.10), (0.13, 1.18), (0.06, 1.24), (0, 1.24)],
        20,
    )
    add_(V, F, "bone", at, r, s, 1)


def salad(c, r, z, tom=3, cuc=2, on=2):
    for p in pts(max(4, int(r * 13)), c, r * 0.62, r * 0.3):
        lettuce(
            (p[0], p[1], z + R.uniform(0, 0.05)),
            r * R.uniform(0.75, 1.0),
            R.choice(["leaf2", "leaf2", "leaf"]),
        )
    q = pts(tom + cuc + on, c, r * 0.68, r * 0.42)
    for i, p in enumerate(q):
        if i < tom:
            cherry((p[0], p[1], z + 0.20), 0.115)
        elif i < tom + cuc:
            cucumber((p[0], p[1], z + 0.25), 0.16, flatrot(24))
        else:
            onion((p[0], p[1], z + 0.27), 0.11)


def drizzle(P, mt="oil", w=0.028):
    c = bpy.data.curves.new("c", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = w * 1.7
    c.bevel_resolution = 4
    s = c.splines.new("NURBS")
    s.points.add(len(P) - 1)
    s.order_u = 4
    s.use_endpoint_u = True
    for q, p in zip(s.points, P):
        q.co = (*p, 1)
    o = bpy.data.objects.new("c", c)
    bpy.context.collection.objects.link(o)
    c.materials.append(m(mt))
    o.scale = (1, 1, 0.28)
    o.location.z = sum(p[2] for p in P) / len(P) * 0.72


def droplets(mt, P, z, s=(0.02, 0.07)):
    scatter(
        ico(2),
        [
            (
                (p[0], p[1], z),
                (0, 0, 0),
                (lambda k: (k, k * R.uniform(0.8, 1), k * 0.25))(R.uniform(*s)),
            )
            for p in P
        ],
        mt,
    )


def specks(mt, n, c, r, zf, s=0.012):
    scatter(
        ico(1),
        [
            ((p[0], p[1], zf(p)), anyrot(), (s * R.uniform(0.7, 1.8), s, s * 0.6))
            for p in pts(n, c, r, 0, 1)
        ],
        mt,
    )


def swirl(mt, z, r, at=(0, 0), turns=2.6, h=0.05, deep=0.10):
    V = []
    F = []
    n = 96
    k = 40
    for i in range(k + 1):
        for j in range(n):
            a = 2 * pi * j / n
            d = i / k
            V.append(
                [
                    at[0] + r * d * math.cos(a),
                    at[1] + r * d * math.sin(a),
                    z
                    + h * math.sin(2 * pi * (d * turns) - a) * (1 - d**4) * min(1, d * 4)
                    - deep * (1 - d) ** 2
                    + 0.05 * d**2,
                ]
            )
    for i in range(k):
        for j in range(n):
            F.append([i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n])
    add_(V, F, mt)
    return lambda p: z - deep * (1 - min(1, math.hypot(p[0] - at[0], p[1] - at[1]) / r)) ** 2 + 0.02


def fish(at, a, s=0.72):
    n = 28
    q = 20
    V = []
    F = []
    for i in range(n + 1):
        t = i / n
        w = 0.17 * math.sin(pi * min(1, t * 1.02 + 0.02)) ** 0.75 * (1 - 0.45 * t) + 0.012
        h = w * 0.62
        if t > 0.86:
            u = (t - 0.86) / 0.14
            w = 0.05 + 0.20 * u
            h = 0.03 * (1 - u) + 0.008
        for j in range(q):
            b = 2 * pi * j / q
            V.append([t * 2 - 1, (w * math.cos(b)) * (1 if t <= 0.86 else 1), h * math.sin(b)])
    for i in range(n):
        for j in range(q):
            F.append([i * q + j, (i + 1) * q + j, (i + 1) * q + (j + 1) % q, i * q + (j + 1) % q])
    F += [list(range(q)), list(range(n * q, n * q + q))[::-1]]
    V = np.array(V)
    e = V[:, 0] > 0.8
    V[e, 0] -= 0.18 * (1 - np.abs(V[e, 1]) / 0.25) * ((V[e, 0] - 0.8) / 0.2)
    add_(V, F, "fish", at, (0, 0, a), s, 1)
    c = math.radians(a)
    B = lambda x, y: (
        at[0] + s * (x * math.cos(c) - y * math.sin(c)),
        at[1] + s * (x * math.sin(c) + y * math.cos(c)),
    )
    for x in (-0.35, -0.08, 0.19):
        p = B(x, 0)
        w = 0.115 * (1 - 0.3 * (x + 0.35))
        add_(
            *ico(2),
            "char",
            (p[0], p[1], at[2] + s * 0.098 * (1 - 0.32 * (x + 0.35))),
            (0, 0, a + 68),
            (s * w * 1.02, 0.018, 0.012),
        )
    p = B(-0.80, -0.035)
    add_(*ico(2), "eye", (p[0], p[1], at[2] + s * 0.062), (0, 0, 0), 0.022)


def skewer(at, a):
    c = math.radians(a)
    D = lambda x: (at[0] + x * math.cos(c), at[1] + x * math.sin(c), at[2])
    V, F = lathe([(0, -1), (0.018, -1), (0.018, 0.98), (0, 1.05)], 10)
    add_(V, F, "wood", at, (0, 90, a), (1, 1, 1.12))
    V, F = ico(3)
    V = np.sign(V) * np.abs(V) ** 0.6
    for i, x in enumerate(np.linspace(-0.72, 0.72, 5)):
        add_(
            bumpy(V, 0.22, 1.3, R.random() * 30),
            F,
            "chik",
            D(x),
            (R.uniform(0, 90), 0, a),
            (0.135, 0.155, 0.145),
            1,
        )
    for i, x in enumerate(np.linspace(-0.54, 0.54, 4)):
        add_(
            V,
            F,
            ["pep", "zuc", "onion", "pep"][i],
            D(x),
            (R.uniform(0, 90), 0, a),
            (0.032, 0.15, 0.15),
            1,
        )


def ftour(soup, body="har"):
    add_(
        *lathe([(0, 0.04), (1.30, 0.04), (1.42, 0.09), (1.45, 0.08), (1.33, 0.0), (0, 0)], 96),
        "lilac",
        sub=1,
    )
    z, r = bowl(soup, (-0.28, 0.24, 0.04), 0.92, 0.56, 0.47)
    dates([(0.86, -0.30, 65), (0.62, -0.80, 30), (0.98, 0.22, 100)], 0.05)
    return z, r, (-0.28, 0.24)


D = {}


def dish(f):
    D[f.__name__] = f
    return f


@dish
def eggsTomatoBread():
    z = plate()
    blob("tsauce", (-0.22, 0.12, z + 0.03), (0.92, 0.80, 0.10), 0.25, 1.5, 2)
    pile(ico(2), "tomin", 16, (-0.22, 0.12), 0.70, 0.05, z + 0.12, 0.07, 1.6)
    fried((-0.52, 0.20, z + 0.13), 0.40, 1)
    fried((0.12, 0.32, z + 0.13), 0.40, 4)
    fried((-0.12, -0.30, z + 0.13), 0.38, 8)
    herb(pts(9, (-0.2, 0.1), 0.65, 0.2), lambda p: z + 0.18)
    khobz((1.02, -0.98, z + 0.06), 88, 0.92)
    specks("cumin", 40, (-0.2, 0.1), 0.7, lambda p: z + 0.185, 0.008)


@dish
def bissara():
    z, r = bowl("pea")
    drizzle(
        [
            (-0.6, 0.1, z + 0.01),
            (-0.35, 0.45, z + 0.012),
            (0.05, 0.35, z + 0.012),
            (-0.05, -0.05, z + 0.012),
            (0.3, -0.35, z + 0.012),
            (0.62, -0.05, z + 0.012),
            (0.45, 0.3, z + 0.012),
        ],
        "oil",
        0.035,
    )
    droplets("oil", pts(14, (0, 0), 0.8, 0.15), z + 0.01)
    specks("pap", 90, (0.1, 0.0), 0.6, lambda p: z + 0.012, 0.012)
    specks("cumin", 70, (-0.1, 0.0), 0.7, lambda p: z + 0.012, 0.01)


@dish
def oatsBananaMilk():
    z, r = bowl("milk")
    V, F = ico(2)
    scatter(
        (V * [1, 0.75, 0.28], F),
        [
            ((p[0], p[1], z + R.uniform(0, 0.03)), flatrot(20), 0.075 * R.uniform(0.8, 1.2))
            for p in pts(330, (0, 0), r * 0.97, 0.04)
        ],
        "oat",
    )
    for i in range(7):
        a = math.radians(100 + i * 27)
        banana((-0.02 + 0.62 * math.cos(a), 0.62 * math.sin(a), z + 0.08), 0.19)
    for p in ((-0.18, 0.1), (0.12, 0.22)):
        banana((p[0], p[1], z + 0.09), 0.19)
    specks("cumin", 50, (0.2, -0.2), 0.5, lambda p: z + 0.05, 0.012)


@dish
def yogurtFruitAlmonds():
    z, r = bowl()
    f = swirl("yog", z, r)
    for p in ((-0.42, 0.35), (-0.10, 0.55), (-0.55, 0.0), (-0.12, 0.18)):
        halfberry((p[0], p[1], f(p) - 0.02), 0.21)
    strawberry((0.22, 0.42, f((0.2, 0.4)) + 0.13), 0.19)
    blue(pts(9, (0.45, 0.08), 0.28, 0.15), f((0.4, 0.1)))
    almonds(pts(8, (0.05, -0.45), 0.36, 0.2), lambda p: f(p) - 0.02)


@dish
def baghrirCheese():
    z = plate()
    for i in range(3):
        V, F = lathe([(0, 0.055), (0.80, 0.055), (0.93, 0.04), (0.96, 0.02), (0.90, 0), (0, 0)], 64)
        add_(V, F, "bag", (-0.12 + 0.03 * i, 0.08 - 0.02 * i, z + i * 0.056), (0, 0, i * 70), 1)
    h = z + 0.17
    P = pts(420, (-0.06, 0.04), 0.84, 0.035)
    scatter(
        ico(1),
        [
            ((p[0], p[1], h - 0.002), (0, 0, 0), (lambda k: (k, k, 0.006))(R.uniform(0.010, 0.026)))
            for p in P
        ],
        "crust",
    )
    drizzle(
        [
            (-0.70, 0.2, h + 0.01),
            (-0.4, 0.5, h + 0.012),
            (-0.1, 0.1, h + 0.012),
            (0.2, 0.55, h + 0.012),
            (0.45, 0.05, h + 0.012),
            (0.1, -0.3, h + 0.012),
            (-0.35, -0.25, h + 0.012),
            (-0.62, -0.1, h + 0.012),
        ],
        "honey",
        0.034,
    )
    droplets("honey", pts(6, (-0.1, 0.1), 0.7, 0.25), h + 0.01, (0.04, 0.09))
    for p, s in (((0.60, -0.62), 0.30), ((0.36, -0.76), 0.22), ((0.80, -0.42), 0.2)):
        blob("cheese", (p[0], p[1], h - 0.02), (s, s * 0.9, s * 0.62), 0.25, 1.8)
    herb([(0.6, -0.6)], lambda p: h + 0.17, 0.10)


@dish
def chickpeaPotatoSalad():
    z = plate()
    f = dome((0, 0), 1.05, 0.34, z)
    V, F = ico(3)
    V = np.sign(V) * np.abs(V) ** 0.55
    for p in pts(17, (0, 0), 0.80, 0.32):
        add_(
            bumpy(V, 0.10, 1.5, R.random() * 30),
            F,
            "pot",
            (p[0], p[1], f(p) + 0.04),
            anyrot(),
            (0.17, 0.15, 0.14),
            1,
        )
    pile(chickproto(), "chick", 95, (0, 0), 0.90, 0.36, z + 0.05, 0.088, 1.25, 1)
    [onion((p[0], p[1], f(p) + 0.16), 0.13) for p in pts(7, (0, 0), 0.7, 0.35)]
    herb(pts(15, (0, 0), 0.85, 0.2), lambda p: f(p) + 0.13)
    specks("cumin", 110, (0, 0), 0.85, lambda p: f(p) + 0.14, 0.012)


@dish
def chickenTagine():
    z, r = tagine("tsa")
    drum((-0.28, 0.18, z + 0.16), 130, 0.80)
    drum((0.26, 0.02, z + 0.17), -55, 0.78)
    drum((-0.18, -0.45, z + 0.14), 60, 0.70)
    for x, y in ((0.62, 0.48), (-0.78, -0.28), (0.55, -0.62)):
        citrus((x, y, z + 0.10), 0.22, "lemr", "lemi", (R.uniform(-25, 25), R.uniform(-25, 10), 0))
    olives(
        [
            (0.05, 0.62),
            (-0.75, 0.35),
            (0.80, 0.05),
            (0.15, -0.72),
            (-0.05, 0.80),
            (-0.55, -0.72),
            (0.86, -0.28),
        ],
        z,
    )
    herb(pts(13, (0, 0), 0.9, 0.25), lambda p: z + 0.05)
    [onion((p[0], p[1], z + 0.04), 0.16) for p in pts(4, (0, 0), 0.9, 0.5)]


@dish
def sardinesRiceSalad():
    z = plate()
    grains("rice", (-0.52, -0.38), 0.52, 0.24, z, 800, 0.018)
    salad((0.52, -0.42), 0.55, z)
    fish((-0.15, 0.48, z + 0.09), 188, 0.86)
    fish((0.02, 0.14, z + 0.10), 186, 0.86)
    fish((-0.02, 0.80, z + 0.08), 190, 0.76)
    citrus((0.86, 0.32, z + 0.10), 0.20, "lemr", "lemi", (18, -14, 0))
    herb([(-0.5, -0.35), (-0.3, -0.2)], lambda p: z + 0.23)


@dish
def lentilsCarrots():
    z, r = bowl("lsa")
    V, F = ico(2)
    scatter(
        (V * [1, 1, 0.42], F),
        [
            ((p[0], p[1], z + R.uniform(0, 0.035)), flatrot(30), 0.062 * R.uniform(0.85, 1.15))
            for p in pts(430, (0, 0), r * 0.97, 0.045)
        ],
        "lent",
    )
    [
        coin("carr", (p[0], p[1], z + 0.06), R.uniform(0.11, 0.15), 0.045)
        for p in pts(14, (0, 0), 0.88, 0.27)
    ]
    herb(pts(13, (0, 0), 0.85, 0.24), lambda p: z + 0.06)


@dish
def veggieCouscous():
    tagine("cous", 0.28)
    f = grains("cous", (0, 0), 1.12, 0.34, 0.27, 5200, 0.021, False)
    for i, (mt, sk) in enumerate(
        [
            ("carr", None),
            ("zin", "zuc"),
            ("turn", None),
            ("carr", None),
            ("pump", None),
            ("zin", "zuc"),
            ("carr", None),
            ("turn", None),
            ("pump", None),
        ]
    ):
        a = i * 40 + 10
        c = math.radians(a)
        stick(
            mt,
            (0.52 * math.cos(c), 0.52 * math.sin(c), 0.27 + 0.34 * 0.80 + 0.02),
            a,
            0.74,
            0.115,
            sk,
            12,
        )
    pile(chickproto(), "chick", 34, (0, 0), 0.36, 0.10, 0.62, 0.085, 1.2, 1)
    herb(pts(4, (0, 0), 0.3, 0.2), lambda p: 0.75)


@dish
def keftaEggTagine():
    z, r = tagine("tsauce")
    pile(ico(2), "tomin", 14, (0, 0), 0.95, 0.02, z, 0.07, 2.5)
    for i in range(8):
        a = 2 * pi * i / 8 + 0.3
        d = 0.76
        blob("kef", (d * math.cos(a), d * math.sin(a), z + 0.10), (0.19, 0.19, 0.17), 0.16, 2.2)
    fried((-0.20, 0.12, z + 0.05), 0.36, 2)
    fried((0.24, -0.10, z + 0.05), 0.36, 6)
    herb(pts(14, (0, 0), 0.95, 0.22), lambda p: z + 0.07)
    specks("cumin", 50, (0, 0), 0.5, lambda p: z + 0.10, 0.008)


@dish
def loubia():
    z, r = bowl("bsa")
    scatter(
        beanproto(),
        [
            ((p[0], p[1], z + R.uniform(0.0, 0.045)), flatrot(28), 0.082 * R.uniform(0.9, 1.1))
            for p in pts(120, (0, 0), r * 0.93, 0.145)
        ],
        "bean",
        1,
    )
    herb(pts(12, (0, 0), 0.85, 0.25), lambda p: z + 0.08)
    droplets("oil", pts(10, (0, 0), 0.85, 0.25), z + 0.02, (0.02, 0.05))


def slices(c, a, n, z, s=1):
    V, F = ico(3)
    V = np.sign(V) * np.abs(V) ** 0.62
    d = math.radians(a)
    for i in range(n):
        t = (i - (n - 1) / 2) * 0.17 * s
        p = (c[0] + t * math.cos(d), c[1] + t * math.sin(d), z + 0.16 * s)
        k = 1 - 0.08 * abs(i - (n - 1) / 2)
        r = (0, 52, a)
        add_(bumpy(V, 0.08, 1.5, i), F, "chik", p, r, (0.20 * s * k, 0.33 * s * k, 0.055 * s), 1)
        A = np.array(mathutils.Euler([math.radians(x) for x in r]).to_matrix())
        q = np.array(p) + A @ np.array([0, 0, 0.022 * s])
        add_(
            bumpy(V, 0.06, 1.5, i), F, "chikin", q, r, (0.175 * s * k, 0.305 * s * k, 0.045 * s), 1
        )


@dish
def chickenRiceSalad():
    z = plate()
    grains("rice", (-0.52, -0.36), 0.55, 0.27, z, 900, 0.018)
    salad((0.52, -0.42), 0.56, z)
    slices((-0.02, 0.50), 180, 7, z, 1.12)
    herb([(-0.5, -0.3), (-0.6, -0.5), (0, 0.5)], lambda p: z + 0.27)


@dish
def tunaPotatoEgg():
    z = plate()
    [lettuce((p[0], p[1], z), 0.62) for p in pts(10, (0, 0), 0.75, 0.34)]
    V, F = ico(3)
    V = np.sign(V) * np.abs(V) ** 0.55
    for p in ((-0.72, -0.1), (-0.45, 0.55), (0.12, -0.72), (0.72, 0.42), (0.62, -0.50)):
        add_(
            bumpy(V, 0.10, 1.5, R.random() * 30),
            F,
            "pot",
            (p[0], p[1], z + 0.24),
            anyrot(),
            (0.17, 0.15, 0.14),
            1,
        )
    [
        blob(
            "tuna",
            (p[0], p[1], z + 0.26 + R.uniform(0, 0.10)),
            (R.uniform(0.15, 0.22), R.uniform(0.10, 0.14), 0.09),
            0.35,
            1.6,
            rot_=flatrot(20),
        )
        for p in pts(12, (0.0, 0.0), 0.34, 0.13)
    ]
    boiled((0.18, 0.62, z + 0.16), 70, 0.24)
    boiled((-0.42, -0.52, z + 0.16), 215, 0.24)
    boiled((0.76, -0.05, z + 0.16), -10, 0.24)
    olives([(-0.75, 0.25), (0.45, 0.60), (-0.08, -0.42), (0.40, -0.72)], z + 0.22, "oliveb")
    [onion((p[0], p[1], z + 0.42), 0.12) for p in pts(3, (0, 0), 0.4, 0.3)]
    [cherry((p[0], p[1], z + 0.2), 0.11) for p in ((-0.12, 0.42), (-0.78, -0.42), (0.40, -0.38))]


@dish
def veggieOmelette():
    z = plate()
    V, F = ico(4)
    V = V.copy()
    V[:, 1] = np.where(V[:, 1] < 0, V[:, 1] * 0.30, V[:, 1])
    V = bumpy(V, 0.08, 2, 5)
    add_(V, F, "omel", (-0.10, 0.10, z + 0.13), (0, 0, -14), (1.0, 0.78, 0.17), 1)
    f = (
        lambda p: z
        + 0.13
        + 0.17 * math.sqrt(max(0, 1 - min(1, (p[0] + 0.1) ** 2 + ((p[1] - 0.1) / 0.8) ** 2)))
    )
    for mt, k in (("pep", 10), ("zuc", 9), ("onion", 5)):
        for p in pts(k, (-0.05, 0.38), 0.45, 0.16):
            blob(mt, (p[0], p[1], f(p) - 0.004), (0.055, 0.045, 0.03), 0.25, 2, sub=2)
    herb(pts(6, (-0.05, 0.4), 0.5, 0.25), lambda p: f(p), 0.08)
    salad((0.42, -0.62), 0.50, z)


@dish
def brochettesZaalouk():
    z = plate()
    skewer((-0.05, 0.55, z + 0.16), -6)
    skewer((0.02, 0.16, z + 0.16), -6)
    blob("zaal", (-0.45, -0.52, z + 0.04), (0.55, 0.42, 0.20), 0.30, 1.8, 3)
    pile(ico(2), "tsauce", 9, (-0.45, -0.52), 0.40, 0.10, z + 0.16, 0.07, 2)
    herb(pts(6, (-0.45, -0.52), 0.35, 0.2), lambda p: z + 0.26)
    [
        cherry((x, y, z), 0.15)
        for x, y in ((0.42, -0.42), (0.72, -0.60), (0.46, -0.80), (0.80, -0.25))
    ]
    citrus((0.98, 0.12, z + 0.12), 0.18, "lemr", "lemi", (20, -20, 0))


@dish
def chermoulaFish():
    z = plate()
    V, F = ico(4)
    V = V * np.stack([np.full(len(V), 1.0), 1 - 0.35 * V[:, 0], np.ones(len(V))], 1)
    V = bumpy(V, 0.10, 1.8, 3)
    add_(V, F, "fil", (-0.10, 0.38, z + 0.12), (0, 0, 8), (0.86, 0.42, 0.15), 1)
    W = V.copy()
    add_(
        bumpy(W, 0.10, 4, 8),
        F,
        "cherm",
        (-0.10, 0.39, z + 0.155),
        (0, 0, 8),
        (0.80, 0.37, 0.137),
        1,
    )
    [coin("carr", (p[0], p[1], z + 0.08), 0.15, 0.05) for p in pts(6, (-0.55, -0.45), 0.36, 0.24)]
    [
        stick("zin", (x, y, z + 0.10), a, 0.50, 0.10, "zuc")
        for x, y, a in ((0.10, -0.52, 40), (0.30, -0.72, 20), (0.42, -0.38, 65))
    ]
    [cherry((x, y, z), 0.14) for x, y in ((0.75, -0.45), (0.62, -0.80), (-0.12, -0.88))]
    V, F = ico(3)
    V = np.sign(V) * np.abs(V) ** 0.55
    [
        add_(V, F, "pot", (x, y, z + 0.13), anyrot(), (0.15, 0.13, 0.13), 1)
        for x, y in ((-0.80, -0.62), (-0.28, -0.60), (0.88, -0.15))
    ]
    citrus((0.80, 0.40, z + 0.10), 0.21, "lemr", "lemi", (16, -16, 0))
    citrus((0.62, 0.62, z + 0.09), 0.21, "lemr", "lemi", (10, -8, 0))
    herb(
        [(-0.45, 0.38), (-0.15, 0.45), (0.12, 0.36), (0.34, 0.42), (-0.02, 0.28)],
        lambda p: z + 0.29,
    )


@dish
def lentilSoup():
    z, r = bowl("lsoup")
    V, F = ico(2)
    scatter(
        (V * [1, 1, 0.42], F),
        [((p[0], p[1], z - 0.005), flatrot(20), 0.058) for p in pts(75, (0, 0), r * 0.9, 0.1)],
        "lent",
    )
    drizzle(
        [
            (-0.5, -0.1, z + 0.012),
            (-0.3, 0.35, z + 0.012),
            (0.1, 0.4, z + 0.012),
            (0.35, 0.1, z + 0.012),
            (0.05, -0.2, z + 0.012),
            (-0.2, -0.05, z + 0.012),
        ],
        "oil",
        0.03,
    )
    herb(pts(8, (0, 0), 0.55, 0.22), lambda p: z + 0.02)
    specks("pap", 50, (0, 0), 0.7, lambda p: z + 0.012)


@dish
def chickpeaSpinach():
    z, r = bowl("spin")
    [lettuce((p[0], p[1], z - 0.06), 0.44, "spin") for p in pts(34, (0, 0), 0.85, 0.16)]
    pile(chickproto(), "chick", 62, (0, 0), 0.90, 0.10, z + 0.06, 0.098, 1.9, 1)
    specks("pap", 50, (0, 0), 0.8, lambda p: z + 0.14)


@dish
def turkeySandwich():
    z = plate()

    def half(at, a):
        # a slice of bread, cut in a triangle
        S = [
            (-0.62, -0.32),
            (-0.66, -0.38),
            (0.66, -0.38),
            (0.62, -0.30),
            (0.06, 0.36),
            (-0.06, 0.36),
        ]

        def layer(mt, h0, h1, k=1, w=0, sub=2):
            n = len(S)
            V = [[x * k, y * k, h0] for x, y in S] + [[x * k, y * k, h1] for x, y in S]
            F = [list(range(n))[::-1], list(range(n, 2 * n))] + [
                [i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)
            ]
            c, sn = math.cos(math.radians(a)), math.sin(math.radians(a))
            me = mesh(
                "l",
                [[at[0] + c * x - sn * y, at[1] + sn * x + c * y, z + q] for x, y, q in V],
                F,
                m(mt),
                smooth=False,
            )
            b = me.modifiers.new("b", "BEVEL")
            b.width = 0.03
            b.segments = 4
            return me

        layer("wcr", 0, 0.14)
        layer("whole", -0.0, 0.10, 1.012)
        layer("turk", 0.19, 0.235, 1.05)
        layer("turk", 0.245, 0.285, 1.02)
        c, sn = math.cos(math.radians(a)), math.sin(math.radians(a))
        g = lambda x, y: (at[0] + c * x - sn * y, at[1] + sn * x + c * y)
        for i, x in enumerate(np.linspace(-0.5, 0.5, 6)):
            p = g(x, -0.33 + 0.0 * i)
            lettuce((*p, z + 0.13), 0.40, "leaf2", a + 180 + R.uniform(-20, 20))
        for x in (-0.38, -0.02, 0.34):
            p = g(x, -0.24)
            coin("tom", (*p, z + 0.345), 0.17, 0.03, 3)
        layer("wcr", 0.385, 0.52)
        layer("whole", 0.42, 0.53, 1.012)

    half((-0.16, 0.36), 12)
    half((0.20, -0.44), -8)
    [cherry((x, y, z), 0.13) for x, y in ((-0.82, -0.35), (-0.70, -0.62), (-0.98, -0.10))]


@dish
def hariraDatesEgg():
    z, r, c = ftour("har")
    pile(chickproto(), "chick", 17, c, r * 0.82, 0, z + 0.0, 0.075, 2.6, 1)
    V, F = ico(2)
    scatter(
        (V * [1, 1, 0.42], F),
        [((p[0], p[1], z), flatrot(20), 0.05) for p in pts(34, c, r * 0.88, 0.1)],
        "lent",
    )
    herb(pts(9, c, r * 0.7, 0.2), lambda p: z + 0.02)
    boiled((-0.42, -1.0, 0.06), 15, 0.27)
    boiled((0.10, -0.98, 0.06), -25, 0.27)


@dish
def chickenSoupDates():
    z, r, c = ftour("csoup")
    [
        blob("chikin", (p[0], p[1], z + 0.02), (0.15, 0.09, 0.06), 0.3, 1.6, rot_=flatrot(15))
        for p in pts(8, c, r * 0.65, 0.27)
    ]
    [coin("carr", (p[0], p[1], z + 0.015), 0.09, 0.03, 8) for p in pts(9, c, r * 0.8, 0.2)]
    [coin("zin", (p[0], p[1], z + 0.012), 0.08, 0.03, 8) for p in pts(5, c, r * 0.8, 0.25)]
    herb(pts(9, c, r * 0.75, 0.18), lambda p: z + 0.03)
    salad((-0.30, -1.0), 0.34, 0.05, 2, 1, 1)


@dish
def lentilHariraDates():
    z, r, c = ftour("lsoup")
    V, F = ico(2)
    scatter(
        (V * [1, 1, 0.42], F),
        [((p[0], p[1], z + 0.005), flatrot(24), 0.055) for p in pts(110, c, r * 0.92, 0.07)],
        "lent",
    )
    pile(chickproto(), "chick", 18, c, r * 0.82, 0, z + 0.02, 0.078, 2.6, 1)
    herb(pts(8, c, r * 0.7, 0.22), lambda p: z + 0.04)
    citrus((-0.42, -1.0, 0.16), 0.21, "lemr", "lemi", (16, 0, 0))
    citrus((-0.05, -1.10, 0.12), 0.21, "lemr", "lemi", (8, 4, 0))


@dish
def bissaraDatesFruit():
    z, r, c = ftour("pea")
    drizzle(
        [
            (c[0] - 0.45, c[1], z + 0.012),
            (c[0] - 0.2, c[1] + 0.35, z + 0.012),
            (c[0] + 0.1, c[1], z + 0.012),
            (c[0] + 0.4, c[1] + 0.2, z + 0.012),
            (c[0] + 0.35, c[1] - 0.25, z + 0.012),
        ],
        "oil",
        0.03,
    )
    specks("pap", 60, c, 0.5, lambda p: z + 0.012)
    citrus((-0.50, -0.98, 0.18), 0.26, "orar", "orai", (18, 0, 0))
    citrus((-0.05, -1.06, 0.12), 0.26, "orar", "orai", (6, 6, 0))


@dish
def datesAlmonds():
    z = plate(r=1.36)
    dates(
        [
            (-0.62, 0.30, 20),
            (-0.25, 0.62, 75),
            (-0.30, 0.05, -30),
            (-0.72, -0.22, 95),
            (-0.42, -0.58, 15),
        ],
        z,
    )
    dates([(-0.45, 0.25, 50)], z + 0.20)
    P = pts(24, (0.50, -0.12), 0.50, 0.19)
    almonds(P, z)
    almonds(pts(9, (0.50, -0.12), 0.30, 0.2), z + 0.09)


@dish
def yogurtFruit():
    z, r = bowl()
    f = swirl("yog", z, r)
    [
        banana((x, y, f((x, y)) + 0.05), 0.18)
        for x, y in ((-0.62, 0.18), (-0.42, 0.42), (-0.12, 0.56))
    ]
    [
        halfberry((x, y, f((x, y)) - 0.02), 0.21)
        for x, y in ((-0.35, 0.05), (-0.02, 0.24), (0.30, 0.50))
    ]
    blue(pts(10, (0.45, 0.05), 0.30, 0.15), f((0.4, 0.1)))
    citrus((-0.05, -0.45, f((0, -0.4)) + 0.06), 0.24, "orar", "orai", (8, 0, 0))
    citrus((0.32, -0.42, f((0.3, -0.4)) + 0.09), 0.22, "orar", "orai", (10, -12, 0))


@dish
def boiledEggsOrange():
    z = plate()
    boiled((-0.55, 0.42, z), 25, 0.33)
    boiled((-0.05, 0.62, z), 70, 0.33)
    boiled((-0.70, -0.18, z), -20, 0.33)
    boiled((-0.22, -0.02, z), 40, 0.33)
    [
        citrus((x, y, z + h), 0.36, "orar", "orai", (a, b, 0), 0.06)
        for x, y, h, a, b in (
            (0.62, 0.10, 0.16, 14, -10),
            (0.35, -0.46, 0.14, 12, -4),
            (-0.15, -0.74, 0.10, 6, 0),
        )
    ]
    specks("cumin", 50, (-0.35, 0.2), 0.6, lambda p: z + 0.29, 0.008)


@dish
def roastedChickpeas():
    z, r = bowl("roast", level=0.40)
    pile(chickproto(), "roast", 150, (0, 0), r * 0.95, 0.20, z + 0.03, 0.10, 1.45, 1, layers=2)
    f = dome((0, 0), r, 0.2, z + 0.1)
    specks("pap", 160, (0, 0), 0.9, lambda p: f(p) + 0.03, 0.012)
    herb(pts(3, (0, 0), 0.5, 0.4), lambda p: f(p) + 0.05, 0.08)


@dish
def hummusVeg():
    z0 = plate()
    c = (-0.30, 0.18)
    z, r = bowl(None, (c[0], c[1], z0), 0.86, 0.46, 0.50)
    f = swirl("hum", z - 0.01, r, c, 2.2, 0.045, 0.10)
    droplets("oil", pts(7, c, 0.24, 0.1), z - 0.05, (0.07, 0.13))
    specks("pap", 90, c, 0.55, lambda p: f(p) + 0.035, 0.012)
    pile(chickproto(), "chick", 5, c, 0.14, 0.02, z - 0.03, 0.075, 1.6, 1)
    herb([c], lambda p: z + 0.05, 0.09)
    L = [
        ("carr", None),
        ("carr", None),
        ("zin", "zuc"),
        ("zin", "zuc"),
        ("pep", None),
        ("pep", None),
        ("carr", None),
        ("zin", "zuc"),
    ]
    for i, (mt, sk) in enumerate(L):
        a = -112 + i * 21
        q = math.radians(a)
        d = 0.98
        stick(
            mt,
            (c[0] * 0.45 + d * math.cos(q), c[1] * 0.3 + d * math.sin(q), z0 + 0.10),
            a + R.uniform(-8, 8),
            0.66,
            0.085,
            sk,
        )


@dish
def jbenCucumber():
    z = plate()
    V, F = lathe(
        [(0, 0.36), (0.50, 0.36), (0.60, 0.34), (0.64, 0.26), (0.65, 0.10), (0.62, 0.0), (0, 0)], 72
    )
    a = np.arctan2(V[:, 1], V[:, 0])
    k = np.hypot(V[:, 0], V[:, 1]) > 0.55
    V[k, :2] *= (1 + 0.022 * np.sin(a[k] * 24))[:, None]
    add_(V, F, "cheese", (-0.32, 0.22, z), (0, 0, 0), 1, 1)
    for y in np.linspace(-0.42, 0.42, 7):
        w = math.sqrt(max(0, 0.54**2 - y * y))
        add_(*ico(2), "cheese", (-0.32, 0.22 + y, z + 0.362), (0, 0, 0), (w, 0.035, 0.016))
    herb([(-0.32, 0.22), (-0.2, 0.3)], lambda p: z + 0.38)
    drizzle(
        [
            (-0.6, 0.2, z + 0.385),
            (-0.4, 0.42, z + 0.385),
            (-0.15, 0.1, z + 0.385),
            (0.05, 0.3, z + 0.385),
        ],
        "oil",
        0.02,
    )
    for i in range(9):
        q = math.radians(-150 + i * 24)
        cucumber(
            (-0.10 + 0.92 * math.cos(q), -0.02 + 0.86 * math.sin(q), z + 0.12),
            0.25,
            (16 * math.sin(q) + 6, -18 * math.cos(q), 0),
        )


def cook(id, path, w=360, sm=24):
    cache.clear()
    R.seed(sum(map(ord, id)))
    sc, co = studio(w, w, sm)
    sc.cycles.max_bounces = 6
    for o in list(bpy.data.objects):
        if o.type == "LIGHT":
            bpy.data.objects.remove(o)
    bg = sc.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (1, 0.95, 0.93, 1)
    bg.inputs[1].default_value = 0.36
    light("AREA", (-3.2, 3.4, 4.2), (0, 0, 0), 310, 2.4, (1, 0.95, 0.88))
    light("AREA", (3.6, -1.5, 3.2), (0, 0, 0), 55, 3, (0.95, 0.95, 1))
    light("AREA", (0.5, 4.5, 1.6), (0, 0, 0.2), 60, 2)
    D[id]()
    shot(co, (0, 0.0, 0.16), 9.2, 0, 54, 100)
    co.data.sensor_width = 36
    co.data.lens = 108
    render(path)


if __name__ == "__main__":
    out, w, s = os.path.join(sys.argv[1], "dishes"), 480, 40
    os.makedirs(out, exist_ok=True)
    for id in sys.argv[2:] or D:
        cook(id, f"{out}/{id}.png", w, s)
        print(id, flush=True)
