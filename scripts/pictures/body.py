"""An anatomical body that can be posed: shape, skeleton, skinning. Shape and skeleton come from
MakeHuman, whose assets are public domain (CC0)."""

import json, os
import numpy as np

D = os.path.join(os.environ["MAKEHUMAN"], "makehuman/data/")
T = D + "targets/macrodetails/"
norm = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-12)


def target(p, n):
    out = np.zeros((n, 3))
    for l in open(p):
        if l[0] == "#" or not l.strip():
            continue
        i, x, y, z = l.split()
        out[int(i)] = [float(x), float(y), float(z)]
    return out


def rot(axis, deg):
    a = np.radians(deg)
    x, y, z = norm(axis)
    c, s = np.cos(a), np.sin(a)
    C = 1 - c
    return np.array(
        [
            [c + x * x * C, x * y * C - z * s, x * z * C + y * s],
            [y * x * C + z * s, c + y * y * C, y * z * C - x * s],
            [z * x * C - y * s, z * y * C + x * s, c + z * z * C],
        ]
    )


def frame(d, n):
    d = norm(d)
    n = norm(n - np.dot(n, d) * d)
    return np.stack([d, n, np.cross(d, n)], 1)


def slerp(R, t):
    ang = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))
    if ang < 1e-6:
        return np.eye(3)
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    return rot(ax, np.degrees(ang) * t)


def quat(R):
    n = np
    t = n.trace(R)
    if t > 0:
        s = n.sqrt(t + 1) * 2
        q = [s / 4, (R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s]
    else:
        i = int(n.argmax(n.diag(R)))
        j, k = (i + 1) % 3, (i + 2) % 3
        s = n.sqrt(max(1e-12, 1 + R[i, i] - R[j, j] - R[k, k])) * 2
        q = [0, 0, 0, 0]
        q[0] = (R[k, j] - R[j, k]) / s
        q[1 + i] = s / 4
        q[1 + j] = (R[j, i] + R[i, j]) / s
        q[1 + k] = (R[k, i] + R[i, k]) / s
    return n.array(q)


def qmul(a, b):
    w, x, y, z = a
    W, X, Y, Z = b
    return np.array(
        [
            w * W - x * X - y * Y - z * Z,
            w * X + x * W + y * Z - z * Y,
            w * Y - x * Z + y * W + z * X,
            w * Z + x * Y - y * X + z * W,
        ]
    )


class Body:
    def __init__(s, sex="male", muscle=0.6):
        s.sex = sex
        V = []
        F = []
        G = []
        g = None
        for l in open(D + "3dobjs/base.obj"):
            if l[:2] == "v ":
                V.append([float(x) for x in l.split()[1:4]])
            elif l[:2] == "g ":
                g = l.split()[1]
            elif l[:2] == "f ":
                F.append([int(x.split("/")[0]) - 1 for x in l.split()[1:]])
                G.append(g)
        V = np.array(V)
        n = len(V)
        u = f"universal-{sex}-young-"
        V += (
            target(T + u + "averagemuscle-averageweight.target", n) * (1 - muscle)
            + target(T + u + "maxmuscle-averageweight.target", n) * muscle
        )
        for r in ["african", "asian", "caucasian"]:
            V += target(T + f"{r}-{sex}-young.target", n) / 3
        p = T + f"proportions/{sex}-young-averagemuscle-averageweight-idealproportions.target"
        if os.path.exists(p):
            V += target(p, n)
        if sex == "female":
            q = (
                D
                + "targets/breast/female-young-averagemuscle-averageweight-mincup-averagefirmness.target"
            )
            if os.path.exists(q):
                V += target(q, n)
        V = V[:, [2, 0, 1]] / 10  # forward x, left y, up z, metres
        k = json.load(open(D + "rigs/default.mhskel"))
        J = {a: V[b].mean(0) for a, b in k["joints"].items()}
        s.bones = k["bones"]
        s.names = list(s.bones)
        # normalise height and put the feet on the floor
        body = [f for f, g in zip(F, G) if g == "body"]
        ids = np.unique(np.concatenate(body))
        z0 = V[ids][:, 2].min()
        h = V[ids][:, 2].max() - z0
        sc = {"male": 1.78, "female": 1.76}[sex] / h
        off = np.array([0, 0, z0])
        V = (V - off) * sc
        s.head = {b: (J[v["head"]] - off) * sc for b, v in s.bones.items()}
        s.tail = {b: (J[v["tail"]] - off) * sc for b, v in s.bones.items()}
        keep = {"body", "helper-l-eye", "helper-r-eye"}
        fs = [(f, g) for f, g in zip(F, G) if g in keep]
        used = np.unique(np.concatenate([f for f, _ in fs]))
        re = -np.ones(n, int)
        re[used] = np.arange(len(used))
        s.V = V[used]
        s.F = [[int(re[i]) for i in f] for f, _ in fs]
        s.G = [g for _, g in fs]
        w = json.load(open(D + "rigs/default_weights.mhw"))["weights"]
        W = np.zeros((n, len(s.names)))
        for b, l in w.items():
            for i, x in l:
                W[i, s.names.index(b)] = x
        W = W[used]
        tot = W.sum(1, keepdims=True)
        h = s.names.index("head")
        W[tot[:, 0] < 1e-6, h] = 1
        s.W = W / W.sum(1, keepdims=True)
        s.modest()
        s.subdivide()
        H = s.head
        s.L = dict(
            ua=np.linalg.norm(H["lowerarm01.L"] - H["upperarm01.L"]),
            fa=np.linalg.norm(H["wrist.L"] - H["lowerarm01.L"]),
            th=np.linalg.norm(H["lowerleg01.L"] - H["upperleg01.L"]),
            sh=np.linalg.norm(H["foot.L"] - H["lowerleg01.L"]),
        )
        s.children = {b: [] for b in s.names}
        for b, v in s.bones.items():
            if v["parent"]:
                s.children[v["parent"]].append(b)

    def modest(s):
        """Sportswear is one smooth surface: no folds of skin show through."""
        V = s.V
        H = s.head
        h = H["upperleg01.L"]
        E = set()
        for f in s.F:
            for i in range(len(f)):
                a, b = f[i], f[i - 1]
                E.add((min(a, b), max(a, b)))
        E = np.array(list(E))
        deg = np.bincount(E.ravel(), minlength=len(V))[:, None]
        c = H["breast.L"][2] if "breast.L" in H else 1.25
        ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
        y = np.abs(V[:, 1])
        z = V[:, 2]
        low = (
            (1 - ss(y, 0.06, 0.13))
            * ss(z, h[2] - 0.17, h[2] - 0.12)
            * (1 - ss(z, h[2] + 0.06, h[2] + 0.12))
        )
        top = (
            (1 - ss(y, 0.13, 0.17))
            * ss(z, c - 0.13, c - 0.08)
            * (1 - ss(z, c + 0.05, c + 0.10))
            * (V[:, 0] > 0)
            * (0.9 if s.sex == "female" else 0.35)
        )
        for q in (1, -1):
            i = np.argmax(
                np.where((np.abs(V[:, 1] * q - 0.10) < 0.05) & (np.abs(z - c) < 0.08), V[:, 0], -9)
            )
            top = np.maximum(top, 1 - ss(np.linalg.norm(V - V[i], axis=1), 0.02, 0.045))
        m = np.maximum(low, top)[:, None]
        for _ in range(60):
            A = np.zeros_like(V)
            np.add.at(A, E[:, 0], V[E[:, 1]])
            np.add.at(A, E[:, 1], V[E[:, 0]])
            V = V + m * 0.6 * (A / deg - V)
        s.V = V

    def subdivide(s):
        """One Catmull-Clark step, so that edges of clothes and muscles are fine."""
        F = np.array([f if len(f) == 4 else f + [f[-1]] for f in s.F])
        n = len(s.V)
        e = np.sort(np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2), 1)
        key = e[:, 0] * n + e[:, 1]
        u, first, inv = np.unique(key, return_index=True, return_inverse=True)
        E = e[first]
        inv = inv.reshape(-1, 4)
        cnt = np.bincount(inv.ravel())
        fc = s.V[F].mean(1)
        fs = np.zeros((len(E), 3))
        np.add.at(fs, inv.ravel(), np.repeat(fc, 4, 0))
        mid = s.V[E].mean(1)
        ep = np.where((cnt == 2)[:, None], (s.V[E].sum(1) + fs) / 4, mid)
        val = np.bincount(F.ravel(), minlength=n)[:, None]
        Q = np.zeros((n, 3))
        np.add.at(Q, F.ravel(), np.repeat(fc, 4, 0))
        Rm = np.zeros((n, 3))
        np.add.at(Rm, E[:, 0], mid)
        np.add.at(Rm, E[:, 1], mid)
        ev = np.bincount(E.ravel(), minlength=n)[:, None]
        bd = np.zeros(n, bool)
        bd[E[cnt != 2].ravel()] = True
        k = np.maximum(val, 1)
        vp = (Q / k + 2 * Rm / np.maximum(ev, 1) + (k - 3) * s.V) / k
        vp[bd] = s.V[bd]
        s.V = np.concatenate([vp, ep, fc])
        s.W = np.concatenate([s.W, s.W[E].mean(1), s.W[F].mean(1)])
        G = []
        N = []
        o = n + len(E)
        for i, f in enumerate(F.tolist()):
            for j in range(4):
                N.append([f[j], n + int(inv[i, j]), o + i, n + int(inv[i, j - 1])])
                G.append(s.G[i])
        s.F = N
        s.G = G

    # ---- posing: a rotation for each bone, heads follow
    def solve(s, p):
        """p: pelvis (x,y,z), tilt (pelvis pitch forward), bend (spine flexion added up the back), side, turn,
        nod (neck), hands/feet/knees/elbows per side."""
        H = s.head
        R = {}
        P = {}
        Y = np.array([0, 1.0, 0])
        base = (
            rot([0, 0, 1], p.get("turn", 0)) @ rot(Y, p["tilt"]) @ rot([1, 0, 0], p.get("roll", 0))
        )
        hip0 = (H["upperleg01.L"] + H["upperleg01.R"]) / 2

        def put(b, r, pos=None):
            R[b] = r
            par = s.bones[b]["parent"]
            P[b] = pos if pos is not None else P[par] + R[par] @ (H[b] - H[par])

        put("root", base, np.array(p["pelvis"], float) + base @ (H["root"] - hip0))
        for b in ("pelvis.L", "pelvis.R"):
            put(b, base)
        bend = p.get("bend", 0)
        cur = base
        for b, f in (
            ("spine05", 0.1),
            ("spine04", 0.25),
            ("spine03", 0.3),
            ("spine02", 0.2),
            ("spine01", 0.15),
        ):
            cur = cur @ rot(Y, bend * f) @ rot([0, 0, 1], p.get("twist", 0) * f)
            put(b, cur)
        for b in ("breast.L", "breast.R"):
            put(b, R["spine02"])
        nod = p.get("nod", 0)
        cur = R["spine01"]
        for b, f in (("neck01", 0.25), ("neck02", 0.25), ("neck03", 0.2), ("head", 0.3)):
            cur = cur @ rot(Y, nod * f) @ rot([0, 0, 1], p.get("look", 0) * f)
            put(b, cur)
        chest = R["spine01"]
        for S, sg in (("L", 1), ("R", -1)):
            a = p["arm" + S]
            wrist = np.array(a["at"], float)
            # shoulder blade follows a raised arm
            put("clavicle." + S, chest)
            put("shoulder01." + S, chest)
            sh = P["shoulder01." + S] + chest @ (H["upperarm01." + S] - H["shoulder01." + S])
            d = chest.T @ norm(wrist - sh)
            up = np.clip((d[2] + 0.25) / 1.25, 0, 1)
            fw = np.clip(d[0], -0.6, 1)
            c = (
                chest
                @ rot([1, 0, 0], sg * (26 * up + a.get("shrug", 0)))
                @ rot([0, 0, 1], -sg * (12 * fw * (1 - up * 0.6) + a.get("reach", 0)))
            )
            put("clavicle." + S, c)
            put("shoulder01." + S, chest @ slerp(chest.T @ c, 1.25))
            put("upperarm01." + S, c)
            sh = P["upperarm01." + S]
            el, wr = s.ik(sh, wrist, s.L["ua"], s.L["fa"], np.array(a["elbow"], float))
            h0 = norm(
                np.cross(
                    H["lowerarm01." + S] - H["upperarm01." + S],
                    H["wrist." + S] - H["lowerarm01." + S],
                )
            )
            h1 = np.cross(el - sh, wr - el)
            if np.linalg.norm(h1) < 1e-4:
                h1 = np.cross(el - sh, -np.array(a["elbow"], float))
            RU = frame(el - sh, h1) @ frame(H["lowerarm01." + S] - H["upperarm01." + S], h0).T
            RF = frame(wr - el, h1) @ frame(H["wrist." + S] - H["lowerarm01." + S], h0).T
            # less twist close to the shoulder
            u0 = norm(H["lowerarm01." + S] - H["upperarm01." + S])
            d1 = norm(el - sh)
            cc = R["shoulder01." + S]
            d0 = cc @ u0
            mn = (
                rot(np.cross(d0, d1), np.degrees(np.arccos(np.clip(d0 @ d1, -1, 1))))
                if np.linalg.norm(np.cross(d0, d1)) > 1e-6
                else np.eye(3)
            ) @ cc
            tw = slerp(mn.T @ RU, 0.5)
            R["upperarm01." + S] = mn @ tw
            put("upperarm02." + S, RU)
            put("lowerarm01." + S, RF, el)
            R["upperarm02." + S] = RU
            # hand
            f0 = norm(H["finger3-1." + S] - H["wrist." + S])
            across = norm(H["finger2-1." + S] - H["finger5-1." + S])
            p0 = norm(np.cross(across, f0) * sg)  # palm side
            if "fingers" in a:
                RH = (
                    frame(np.array(a["fingers"], float), np.array(a["palm"], float))
                    @ frame(f0, p0).T
                )
            else:
                RH = RF
            q = RF.T @ RH
            ax = norm(H["wrist." + S] - H["lowerarm01." + S])
            Q = quat(q)
            tws = 2 * np.degrees(np.arctan2(Q[1:] @ ax, Q[0]))
            tws = (tws + 180) % 360 - 180
            R["lowerarm01." + S] = RF @ rot(ax, tws * 0.2)
            put(
                "lowerarm02." + S,
                RF @ rot(ax, tws * 0.7),
                P["lowerarm01." + S] + RF @ (H["lowerarm02." + S] - H["lowerarm01." + S]),
            )
            put("wrist." + S, RH, wr)
            grip = a.get("grip", 12)
            for i in range(1, 5):
                put(f"metacarpal{i}." + S, RH)
            for i in range(2, 6):
                cur = RH
                axis = norm(np.cross(f0, p0))
                for j, f in ((1, 0.95), (2, 1.1), (3, 0.7)):
                    cur = cur @ rot(axis, grip * f)
                    put(f"finger{i}-{j}." + S, cur)
            cur = RH
            tax = norm(H["finger1-3." + S] - H["finger1-1." + S])
            bend_ax = norm(np.cross(tax, norm(p0 + (-across) * 0.6)))
            for j, f in ((1, 0.25), (2, 0.5), (3, 0.6)):
                cur = cur @ rot(bend_ax, grip * f)
                put(f"finger1-{j}." + S, cur)
            # legs
            l = p["leg" + S]
            an = np.array(l["at"], float)
            put("upperleg01." + S, base)
            hp = P["upperleg01." + S]
            kn, ak = s.ik(
                hp, an, s.L["th"], s.L["sh"], np.array(l.get("knee", [1, sg * 0.12, 0]), float)
            )
            up0 = H["lowerleg01." + S] - H["upperleg01." + S]
            lo0 = H["foot." + S] - H["lowerleg01." + S]
            hinge = np.cross(l.get("knee", [1, sg * 0.12, 0]), ak - hp) * 1.0
            x0 = np.array([0, 1.0, 0])  # knees bend around the left axis
            hinge = -norm(hinge) if norm(hinge) @ (base @ x0) < 0 else norm(hinge)
            RT = frame(kn - hp, hinge) @ frame(up0, x0).T
            RS = frame(ak - kn, hinge) @ frame(lo0, x0).T
            put("upperleg01." + S, base @ slerp(base.T @ RT, 0.8))
            put("upperleg02." + S, RT, hp + RT @ (H["upperleg02." + S] - H["upperleg01." + S]))
            put("lowerleg01." + S, RS, kn)
            put("lowerleg02." + S, RS)
            RFo = rot([0, 0, 1], l.get("yaw", sg * 8)) @ rot(Y, l.get("pitch", 0))
            if "foot" in l:
                RFo = np.array(l["foot"])
            put("foot." + S, RFo, ak)
            toe = RFo @ rot(Y, l.get("toe", 0))
            s._toe = toe
            for b in s.names:
                if b.endswith("." + S) and b.startswith("toe"):
                    put(b, toe, None) if s.bones[b]["parent"] in P else None

        def rest(b):
            for c in s.children[b]:
                if c not in R:
                    put(c, R[b])
                rest(c)

        rest("root")
        s.R, s.P = R, P
        return R, P

    @staticmethod
    def ik(a, b, l1, l2, pole):
        d = b - a
        L = np.linalg.norm(d)
        u = d / L
        if L > (l1 + l2) * 0.9985:
            L = (l1 + l2) * 0.9985
            b = a + u * L
        c = (l1 * l1 - l2 * l2 + L * L) / (2 * L)
        h = np.sqrt(max(0, l1 * l1 - c * c))
        n = norm(pole - np.dot(pole, u) * u)
        return a + u * c + n * h, b

    def skin(s, V=None, W=None):
        V = s.V if V is None else V
        W = s.W if W is None else W
        q0 = np.zeros((len(s.names), 4))
        qd = np.zeros_like(q0)
        L = np.zeros((len(V), 3))
        for i, b in enumerate(s.names):
            q = quat(s.R[b])
            t = s.P[b] - s.R[b] @ s.head[b]
            q0[i] = q
            qd[i] = 0.5 * qmul(np.r_[0, t], q)
            L += W[:, i : i + 1] * (V @ s.R[b].T + t)
        # signs along the chain
        order = []
        st = ["root"]
        while st:
            b = st.pop()
            order.append(b)
            st += s.children[b]
        for b in order:
            par = s.bones[b]["parent"]
            if par:
                i, j = s.names.index(b), s.names.index(par)
                if q0[i] @ q0[j] < 0:
                    q0[i] *= -1
                    qd[i] *= -1
        A = W @ q0
        B = W @ qd
        n = np.linalg.norm(A, axis=1, keepdims=True)
        A /= n
        B /= n
        w, v = A[:, :1], A[:, 1:]
        dw, dv = B[:, :1], B[:, 1:]
        out = V + 2 * np.cross(v, np.cross(v, V) + w * V) + 2 * (w * dv - dw * v + np.cross(v, dv))
        return out * 0.65 + L * 0.35
