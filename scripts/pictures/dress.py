"""Muscle map, clothes, shoes and hair, all made from the body itself."""

import numpy as np
from body import *

S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def normals(V, F):
    N = np.zeros_like(V)
    f = np.array(F)
    a = np.cross(V[f[:, 2]] - V[f[:, 0]], V[f[:, 3]] - V[f[:, 1]])
    for i in range(4):
        np.add.at(N, f[:, i], a)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)


def muscles(b):
    """How much each point belongs to each muscle, 0 to 1, in the rest position."""
    V = b.V
    H = b.head
    N = normals(V, b.F)
    out = {}
    wt = lambda *n: sum(b.W[:, b.names.index(x + s)] for x in n for s in (".L", ".R"))
    wc = lambda *n: sum(b.W[:, b.names.index(x)] for x in n)
    zero = np.zeros(len(V))

    def along(a, c, side):
        A, C = H[a + side], H[c + side]
        d = C - A
        return ((V - A) @ d) / (d @ d), A, d / np.linalg.norm(d)

    side = np.where(V[:, 1] > 0, 1, -1)

    def limb(a, c, fn, mask):
        o = zero.copy()
        for s, sg in ((".L", 1), (".R", -1)):
            t, A, d = along(a, c, s)
            sel = side == sg
            r = V - A - np.outer((V - A) @ d, d)
            r /= np.linalg.norm(r, axis=1, keepdims=True) + 1e-9
            o = np.where(sel, fn(t, r, d, sg), o)
        return o * mask

    leg = S(wt("upperleg01", "upperleg02", "lowerleg01"), 0.35, 0.65)
    band = lambda t, a, b, f=0.06: S(t, a - f, a + f) * (1 - S(t, b - f, b + f))
    out["thighs"] = limb(
        "upperleg01",
        "lowerleg01",
        lambda t, r, d, g: band(t, 0.10 + 0.12 * np.clip(-r[:, 1] * g, 0, 1), 0.90)
        * S(r[:, 0] + 0.35 * np.clip(r[:, 1] * g, 0, 1), 0.02, 0.30),
        leg,
    )
    out["hamstrings"] = limb(
        "upperleg01",
        "lowerleg01",
        lambda t, r, d, g: band(t, 0.26, 0.93) * S(-r[:, 0], 0.12, 0.42),
        leg,
    )
    hip = H["upperleg01.L"]
    z = V[:, 2]
    y = np.abs(V[:, 1])
    x = V[:, 0]
    low = S(wc("root", "spine05", "spine04") + wt("pelvis.L"[:-2], "upperleg01"), 0.4, 0.6)
    k = hip[2] / 0.96
    out["glutes"] = (
        low
        * S(-N[:, 0], -0.05, 0.3)
        * S(z, hip[2] - 0.125 * k, hip[2] - 0.085 * k)
        * (1 - S(z + 0.35 * (y - 0.09), hip[2] + 0.075 * k, hip[2] + 0.115 * k))
        * S(-x, -0.02, 0.02)
    )
    sh = H["upperarm01.L"]
    torso = S(
        wc("spine01", "spine02", "spine03", "spine04", "spine05", "neck01")
        + wt("clavicle", "breast", "shoulder01", "pelvis"),
        0.45,
        0.7,
    )
    cz = sh[2]
    out["chest"] = (
        torso
        * S(N[:, 0], 0.05, 0.35)
        * S(z, cz - 0.195 * k + 0.05 * S(y, 0.08, 0.16), cz - 0.15 * k + 0.05 * S(y, 0.08, 0.16))
        * (1 - S(z, cz - 0.02 * k, cz + 0.02 * k))
        * S(x, 0, 0.02)
        * (1 - S(y, sh[1] * 0.86, sh[1] * 1.0))
    )
    back = S(-N[:, 0] + 0.25 * np.abs(N[:, 1]) * S(cz - 0.12 - z, 0, 0.05), 0.05, 0.35)
    out["back"] = (
        torso
        * back
        * S(
            z,
            H["spine04"][2] + 0.02 + 0.35 * np.clip(y - 0.03, 0, 1),
            H["spine04"][2] + 0.08 + 0.35 * np.clip(y - 0.03, 0, 1),
        )
        * (1 - S(z, cz + 0.045 * k, cz + 0.075 * k))
    )
    out["core"] = (
        torso
        * S(N[:, 0], 0.15, 0.5)
        * S(z, hip[2] + 0.03 * k, hip[2] + 0.07 * k)
        * (1 - S(z, cz - 0.235 * k, cz - 0.205 * k))
        * (1 - S(y, 0.085, 0.12))
    )
    arm = S(wt("upperarm01", "upperarm02", "shoulder01", "lowerarm01", "clavicle"), 0.3, 0.6)
    out["shoulders"] = limb(
        "upperarm01",
        "lowerarm01",
        lambda t, r, d, g: S(t, -0.22, -0.10)
        * (1 - S(t + 0.10 * np.abs(r[:, 0]), 0.40, 0.52))
        * S(r @ np.array([0, g * 0.8, 0.6]), -0.25, 0.15),
        S(wt("upperarm01", "upperarm02", "shoulder01"), 0.25, 0.5),
    )
    up = limb(
        "upperarm01",
        "lowerarm01",
        lambda t, r, d, g: band(t, 0.42, 0.93, 0.05) * S(r[:, 0], 0.0, 0.25),
        arm,
    )
    tri = limb(
        "upperarm01",
        "lowerarm01",
        lambda t, r, d, g: band(t, 0.24, 0.93, 0.05) * S(-r[:, 0], 0.0, 0.25),
        arm,
    )
    out["biceps"] = up
    out["triceps"] = tri
    out["hips"] = (
        S(N[:, 0], 0.05, 0.35)
        * S(y, 0.03, 0.06)
        * (1 - S(np.abs((z - hip[2]) + 0.55 * (y - 0.1)), 0.045 * k, 0.075 * k))
        * S(leg + low, 0.4, 0.6)
    )
    out["calves"] = limb(
        "lowerleg01",
        "foot",
        lambda t, r, d, g: band(t, 0.08, 0.52) * S(-r[:, 0], -0.1, 0.2),
        S(wt("lowerleg01", "lowerleg02"), 0.4, 0.6),
    )
    return out, N


def shell(b, N, pick, out, name):
    """A piece of clothing: the skin where `pick` is true, moved outwards."""
    ok = pick(b.V)
    F = [f for f, g in zip(b.F, b.G) if g == "body" and all(ok[i] for i in f)]
    ids = np.unique(np.concatenate(F))
    re = {i: j for j, i in enumerate(ids)}
    return dict(
        name=name, V=b.V[ids] + N[ids] * out, W=b.W[ids], F=[[re[i] for i in f] for f in F], ids=ids
    )


def shoes(b):
    parts = []
    for s, sg in ((".L", 1), (".R", -1)):
        w = sum(
            b.W[:, i]
            for i, n in enumerate(b.names)
            if n.endswith(s) and (n.startswith("toe") or n.startswith("foot"))
        )
        f = b.V[(w > 0.5)]
        f = f[f[:, 2] < 0.11]
        x0, x1 = f[:, 0].min() - 0.012, f[:, 0].max() + 0.014
        L = x1 - x0
        n = 22
        m = 28

        def loft(prof, ybot):
            V = []
            for i in range(n + 1):
                t = i / n
                x = x0 + L * t
                sl = f[np.abs(f[:, 0] - np.clip(x, x0 + 0.03, x1 - 0.035)) < 0.016]
                c = (sl[:, 1].max() + sl[:, 1].min()) / 2
                hw = (sl[:, 1].max() - sl[:, 1].min()) / 2 + 0.006
                cap = (
                    np.sqrt(max(0, 1 - (1 - min(t, 1 - t) / (0.13 if t < 0.5 else 0.2)) ** 2))
                    if min(t, 1 - t) < (0.13 if t < 0.5 else 0.2)
                    else 1
                )
                V += prof(t, x, c, hw * max(cap, 0.02), cap, sl)
            F = [
                [i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j]
                for i in range(n)
                for j in range(m)
            ]
            F += [list(range(m))[::-1], [n * m + j for j in range(m)]]
            return np.array(V), F

        toph = lambda t: np.interp(
            t,
            [0, 0.08, 0.2, 0.34, 0.5, 0.7, 0.88, 1],
            [0.055, 0.095, 0.108, 0.100, 0.080, 0.062, 0.050, 0.028],
        )

        def upper(t, x, c, hw, cap, sl):
            h = toph(t) * (0.35 + 0.65 * cap)
            r = []
            for j in range(m):
                a = 2 * np.pi * j / m
                ca, sa = np.cos(a), np.sin(a)
                e = 0.72
                yy = (
                    hw
                    * np.sign(ca)
                    * abs(ca) ** e
                    * (1 - 0.28 * max(0, sa) * np.interp(t, [0, 0.2, 0.5, 1], [0.9, 1, 1, 0.4]))
                )
                zz = 0.018 + (h - 0.018) * max(0, sa) ** 0.8 if sa > 0 else 0.018 - 0.006 * abs(sa)
                r.append([x, c + yy, zz])
            return r

        def sole(t, x, c, hw, cap, sl):
            r = []
            h = np.interp(t, [0, 0.3, 0.7, 1], [0.034, 0.030, 0.024, 0.026])
            lift = np.interp(t, [0, 0.06, 0.75, 1], [0.006, 0, 0, 0.012])
            for j in range(m):
                a = 2 * np.pi * j / m
                ca, sa = np.cos(a), np.sin(a)
                q = lambda v: np.sign(v) * abs(v) ** 0.35
                r.append(
                    [
                        x + (t - 0.5) * 0.012,
                        c + (hw + 0.006 * cap) * q(ca),
                        lift + (h - lift) * (q(sa) + 1) / 2,
                    ]
                )
            return r

        for nm, pr in (("shoe", upper), ("sole", sole)):
            V, F = loft(pr, 0)
            W = np.zeros((len(V), len(b.names)))
            ball = b.head["toe3-1" + s][0]
            k = S(V[:, 0], ball - 0.03, ball + 0.03)
            W[:, b.names.index("foot" + s)] = 1 - k
            W[:, b.names.index("toe3-1" + s)] = k
            parts.append(dict(name=nm, V=V, W=W, F=F))
    return parts
