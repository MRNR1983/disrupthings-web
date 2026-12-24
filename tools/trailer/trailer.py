import ctypes, sys, subprocess, time, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
W, H, FPS, DUR = 1080, 1350, 30, 30.0
N = 10000
L = ctypes.CDLL("/home/claude/video/s.so")
F = np.ctypeslib.ndpointer(np.float32, flags="C")
L.splat.argtypes = [F, ctypes.c_int, ctypes.c_int, ctypes.c_int, F, F, F, F]
R = np.random.default_rng(2027)
ROSA = np.array([182, 108, 255], np.float32)
PHI = math.pi * (3 - math.sqrt(5))
sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
io = lambda x: np.where(np.clip(x, 0, 1) < .5, 4 * np.clip(x, 0, 1) ** 3, 1 - (-2 * np.clip(x, 0, 1) + 2) ** 3 / 2)

def ciudad():
    k = 1
    a = np.zeros((H, W, 4), np.float32)
    luz = []
    for capa, (base, tono, ancho) in enumerate(((1010, 30, (46, 110)), (1080, 22, (60, 130)), (1165, 13, (80, 170)))):
        x = -20
        while x < W + 20:
            w = int(R.integers(*ancho))
            alto = base + int(R.normal(0, 46)) - (90 if R.random() < .12 else 0)
            a[max(alto, 0):, max(x, 0):x + w] = (tono * 1.25, tono * 1.02, tono, 255)
            if R.random() < .25:
                cx = x + w // 2
                a[alto - 60:alto, max(cx - 1, 0):cx + 2] = (tono * 1.25, tono * 1.02, tono, 255)
            paso = 13 + capa * 3
            for yy in range(alto + 14, H, paso + 5):
                for xx in range(x + 9, x + w - 9, paso):
                    if 0 <= xx < W - 5 and R.random() < (.42, .36, .27)[capa]:
                        c = np.array([150, 205, 255]) if R.random() < .55 else np.array([255, 232, 214])
                        v = R.uniform(.25, .95) * (.55, .75, .9)[capa]
                        a[yy:yy + 5 + capa, xx:xx + 3 + capa, :3] = c * v
                        luz.append((xx, yy))
            x += w + int(R.integers(0, 5))
    return a, np.array(luz, np.float32)

CIU, LUZ = ciudad()
CA = CIU[..., 3:] / 255
CC = CIU[..., :3]
cv = np.linspace(0, 1, H)[:, None]
CIELO = np.concatenate([10 + 34 * cv ** 2.4, 7 + 17 * cv ** 2.6, 8 + 19 * cv ** 2.2], 1)[:, None].astype(np.float32) * np.ones((1, W, 1), np.float32)

def llena(sdf, n, caja):
    x0, y0, x1, y1 = caja
    lo, hi = 1.0, 40.0
    for _ in range(26):
        p = (lo + hi) / 2
        f = np.arange(y0, y1, p * .866)
        g = [(np.arange(x0 + (i % 2) * p / 2, x1, p), y) for i, y in enumerate(f)]
        q = np.concatenate([np.stack([a, np.full_like(a, y)], 1) for a, y in g])
        m = q[sdf(q) < 0]
        if len(m) > n: lo = p
        else: hi = p
    f = np.arange(y0, y1, lo * .866)
    q = np.concatenate([np.stack([np.arange(x0 + (i % 2) * lo / 2, x1, lo)] + [np.full(len(np.arange(x0 + (i % 2) * lo / 2, x1, lo)), y)], 1) for i, y in enumerate(f)])
    m = q[sdf(q) < 0]
    m = m[R.permutation(len(m))[:n]]
    return m + R.normal(0, lo * .06, m.shape), lo

def capsula(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-6), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)

class Figura:
    def __init__(s, huesos, reposo, n):
        s.h = huesos
        J = s.pose(reposo)
        def sdf(p):
            d = np.full(len(p), 1e9)
            for k, (_, _, _, ra, rb) in huesos.items():
                e = capsula(p, J[k][0], J[k][1], ra, rb)
                h = np.clip(.5 + .5 * (d - e) / 14, 0, 1)
                d = np.where(d > 1e8, e, d * (1 - h) + e * h - 14 * h * (1 - h))
            return d
        t = np.concatenate([np.array(J[k]) for k in huesos])
        s.p, s.paso = llena(sdf, n, (*(t.min(0) - 120), *(t.max(0) + 120)))
        s.borde = np.clip(-sdf(s.p) / 34, 0, 1)
        D = np.stack([np.maximum(capsula(s.p, J[k][0], J[k][1], h[3], h[4]) + 24, 1) for k, h in huesos.items()], 1)
        s.w = 1 / D ** 5
        s.w /= s.w.sum(1, keepdims=True)
        s.J0 = J
    def pose(s, ang):
        J = {}
        for k, (padre, largo, desde, _, _) in s.h.items():
            if padre is None: o = np.array(ang.get("_o", (0, 0)), float)
            else:
                a, b = J[padre]
                o = a + (b - a) * desde
            t = math.radians(ang[k])
            J[k] = (o, o + largo * np.array([math.cos(t), math.sin(t)]))
        return J
    def en(s, ang):
        J = s.pose(ang)
        r = np.zeros_like(s.p)
        for i, k in enumerate(s.h):
            a0, b0 = s.J0[k]; a1, b1 = J[k]
            t = math.atan2(*(b1 - a1)[::-1]) - math.atan2(*(b0 - a0)[::-1])
            c, z = math.cos(t), math.sin(t)
            r += s.w[:, i:i + 1] * ((s.p - a0) @ np.array([[c, z], [-z, c]]) + a1)
        return r, J

HM = {"bl1": ("torso", 136, .9, 42, 33, 1), "bl2": ("bl1", 138, 1, 33, 24, 1), "ml": ("bl2", 32, 1, 25, 20, 1),
  "pl1": ("cad", 88, 0, 54, 40, 1), "pl2": ("pl1", 84, 1, 36, 25, 1), "fl": ("pl2", 58, 1, 21, 17, 1),
  "torso": ("cad", 168, 0, 72, 92, 2), "cuello": ("torso", 74, 1, 62, 54, 2),
  "pr1": ("cad", 88, 0, 58, 42, 3), "pr2": ("pr1", 84, 1, 38, 26, 3), "fr": ("pr2", 58, 1, 22, 17, 3),
  "br1": ("torso", 136, .93, 46, 35, 4), "br2": ("br1", 138, 1, 35, 25, 4), "mr": ("br2", 32, 1, 26, 21, 4)}
CARA = {}
def cara(k, a, b, ra, rb, capa):
    d = math.hypot(*a); CARA["_" + k] = math.degrees(math.atan2(a[1], a[0])); HM["_" + k] = ("cabeza", d, 0, .01, .01, capa)
    CARA[k] = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); HM[k] = ("_" + k, math.dist(a, b), 1, ra, rb, capa)
HM["cabeza"] = ("cuello", 6, 1, 70, 70, 6)
cara("oreja1", (-74, -2), (-76, 4), 29, 27, 5); cara("oreja2", (76, -2), (78, 4), 25, 23, 5)
cara("ojos", (-12, -14), (36, -14), 27, 27, 7); cara("hocico", (-4, 27), (30, 27), 36, 36, 7)
class Mono:
    def __init__(s, n):
        s.n = list(HM)
        def lleno(p):
            o = []
            for k, (_, l, _, ra, rb, _) in HM.items():
                g = [(np.arange(-ra + (i % 2) * p / 2, l + rb, p), y) for i, y in enumerate(np.arange(-max(ra, rb), max(ra, rb), p * .866))]
                g = np.concatenate([np.stack([a, np.full_like(a, y)], 1) for a, y in g])
                g = g[capsula(g, (0, 0), (l, 0), ra, rb) < 0]
                o.append(np.concatenate([g, np.full((len(g), 1), s.n.index(k))], 1))
            return np.concatenate(o)
        lo, hi = 3., 30.
        for _ in range(24):
            p = (lo + hi) / 2
            if len(lleno(p)) > n: lo = p
            else: hi = p
        a = lleno(hi); s.q = a[:, :2] + R.normal(0, hi * .06, (len(a), 2)); s.i = a[:, 2].astype(int)
        s.capa = np.array([HM[k][5] for k in s.n]); s.f = s.capa[s.i]
    def en(s, ang, suelo):
        ang = dict(ang); ang.update({k: ang["cabeza"] + v for k, v in CARA.items()})
        J = {"cad": (np.zeros(2), np.zeros(2))}; T = {}
        falta = list(s.n)
        while falta:
            for k in list(falta):
                pa, l, de = HM[k][:3]
                if pa not in J: continue
                a, b = J[pa]; o = a + (b - a) * de; t = math.radians(ang[k]); T[k] = t
                J[k] = (o, o + l * np.array([math.cos(t), math.sin(t)])); falta.remove(k)
        y = suelo - max(J[f][z][1] for f in ("fr", "fl") for z in (0, 1)) - 17
        J = {k: (v[0] + [0, y], v[1] + [0, y]) for k, v in J.items()}
        c = np.array([math.cos(T[k]) for k in s.n])[s.i]; z = np.array([math.sin(T[k]) for k in s.n])[s.i]
        o = np.stack([J[k][0] for k in s.n])[s.i]
        P = np.stack([s.q[:, 0] * c - s.q[:, 1] * z, s.q[:, 0] * z + s.q[:, 1] * c], 1) + o
        D = np.stack([capsula(P, J[k][0], J[k][1], HM[k][3], HM[k][4]) for k in s.n], 1)
        tapa = np.where(np.arange(len(s.n)) > s.i[:, None], D, 99).min(1)
        ver = np.clip((tapa + 3) / 5, 0, 1)
        prop = np.where(s.capa[None] == s.f[:, None], D, 99).min(1)
        borde = np.exp(-np.clip(-prop, 0, 99) / 7)
        m = np.isin(s.i, [s.n.index(k) for k in ('bl1', 'bl2', 'ml')]); A = np.where(m, .5, np.where(s.f < 2, .40, .62)) + borde * np.where(m, .7, np.where(s.f < 2, .5, .95))
        A *= np.where(s.f == 6, .62, 1); A += np.where(s.f == 7, .45, 0) + np.where(s.f == 5, .2, 0)
        t = math.radians(ang["cabeza"]); u = np.array([math.cos(t), math.sin(t)]); d = P - J["cabeza"][0]
        x, y_ = d @ u, d @ np.array([-u[1], u[0]]); en = s.f == 7
        for ex, ey, er in ((-10, -13, 9), (34, -13, 9), (6, 13, 4.5), (20, 13, 4.5)): A = np.where(en, A * np.clip((np.hypot(x - ex, y_ - ey) - er) / 3, 0, 1), A)
        boca = np.maximum(np.abs(y_ - 38 + ((x - 13) / 26) ** 2 * 6) - 2.5, np.abs(x - 13) - 27); A = np.where(en, A * np.clip(boca / 3, 0, 1), A)
        return P, A * ver, J
def cola(t, k): return {}
C4 = C2 = ()
AGA = dict(torso=-36, cuello=-34, cabeza=4, br1=108, br2=78, mr=40, bl1=76, bl2=96, ml=40, pl1=38, pl2=122, fl=4, pr1=60, pr2=118, fr=4)
MIRA = dict(AGA, cuello=-46, cabeza=-9)
COGE = dict(AGA, torso=-20, cuello=-14, cabeza=22, bl1=58, bl2=54, ml=60, br1=104, br2=76)
ALZ = dict(torso=-76, cuello=-74, cabeza=-8, br1=134, br2=96, mr=80, bl1=-14, bl2=-62, ml=-70, pl1=42, pl2=104, fl=4, pr1=94, pr2=104, fr=4)
LAN = dict(ALZ, torso=-62, cuello=-52, cabeza=6, bl1=-4, bl2=-6, ml=4, br1=126, br2=92)
MONO = Mono(7600)
HH = {"torso": (None, 120, 0, 34, 40), "cuello": ("torso", 34, 1, 18, 17), "cabeza": ("cuello", 30, 1, 34, 33),
      "br1": ("torso", 74, .9, 19, 16), "br2": ("br1", 74, 1, 15, 11), "bl1": ("torso", 74, .84, 19, 16), "bl2": ("bl1", 72, 1, 15, 11),
      "pr1": ("torso", 98, 0, 27, 21), "pr2": ("pr1", 100, 1, 19, 14), "fr": ("pr2", 38, 1, 13, 10)}
SEN = dict(_o=(0, 0), torso=-68, cuello=-46, cabeza=-24, br1=52, br2=-6, bl1=40, bl2=2, pr1=4, pr2=92, fr=4)
CLK = Figura(HH, SEN, 1900)
mezcla = lambda a, b, k: {q: (a[q] + (b[q] - a[q]) * k if q != "_o" else tuple(np.array(a[q]) + (np.array(b[q]) - np.array(a[q])) * k)) for q in a}
_a = mezcla(ALZ, LAN, float(io(.25 / .35))); _a.update(cola(5.5, C2)); LANZA = MONO.en(_a, 1000)[2]["ml"][1] * .98 + np.array([442, 918 - 980 - 20])

def piedra(n):
    p, _ = llena(lambda q: np.linalg.norm(q * [1, 1.18], axis=1) - 58 + 7 * np.sin(3 * np.arctan2(q[:, 1], q[:, 0])), n, (-80, -80, 80, 80))
    return p
PIE = piedra(420)
def rueda(n):
    def f(q):
        r = np.linalg.norm(q, axis=1); a = np.arctan2(q[:, 1], q[:, 0])
        d = np.abs(r - 268) - 36
        d = np.minimum(d, r - 62)
        s = np.abs(((a / (math.pi / 4) + .5) % 1 - .5) * math.pi / 4) * r - 15
        return np.minimum(d, np.maximum(s, r - 268))
    return llena(f, n, (-320, -320, 320, 320))[0]
def engrane(n, r0, dientes):
    def f(q):
        r = np.linalg.norm(q, axis=1); a = np.arctan2(q[:, 1], q[:, 0])
        g = np.clip(np.cos(a * dientes) * 2.4, -1, 1)
        d = np.maximum(r - (r0 + r0 * .11 * g), r0 * .66 - r)
        d = np.minimum(d, r - r0 * .23)
        s = np.abs(((a / (math.pi / 3) + .5) % 1 - .5) * math.pi / 3) * r - r0 * .055
        return np.minimum(d, np.maximum(s, r - r0 * .7))
    return llena(f, n, (-r0 * 1.2, -r0 * 1.2, r0 * 1.2, r0 * 1.2))[0]
RUE, ENG, EN2 = rueda(6200), engrane(5000, 235, 14), engrane(2100, 134, 8)
X0, X1, Y0, Y1 = 372, 1024, 270, 960
FIL, COL = 14, 6
def hoja():
    p, t = [], []
    for c in range(COL + 1):
        n = 190; y = np.linspace(0, 1, n); p.append(np.stack([np.full(n, c / COL), y], 1)); t.append(np.zeros(n))
    for f in range(FIL):
        n = 190; x = np.linspace(0, 1, n); p.append(np.stack([x, np.full(n, f / FIL)], 1)); t.append(np.ones(n))
    for f in range(FIL):
        for c in range(COL):
            n = 14; w = R.uniform(.35, .8); q = np.stack([(c + .14 + np.linspace(0, w, n // 2).repeat(2) * .9) / COL, (f + .42 + np.tile([0, .2], n // 2)) / FIL], 1); p.append(q); t.append(np.full(n, 2.0))
    return np.concatenate(p), np.concatenate(t)
HOJ, HT = hoja()

i = np.arange(N)
FONDO = np.stack([W / 2 + 13.2 * np.sqrt(i) * np.cos(i * PHI), 520 + 13.2 * np.sqrt(i) * np.sin(i * PHI)], 1)
PERM = R.permutation(N)
FONDO = FONDO[PERM]
VEN = LUZ[R.integers(0, len(LUZ), N)] + R.normal(0, 3, (N, 2))

rob0 = np.array(Image.open("robot2/002.png").convert("RGBA")).astype(np.float32)
def disruptor(n):
    a = rob0[..., 3] / 255; l = rob0[..., :3].mean(2) / 255 * a
    b = cv2.Canny((np.clip(rob0[..., :3].mean(2), 0, 255)).astype(np.uint8), 50, 130) / 255 * a
    p = a * .12 + l ** 1.2 * 1.1 + b * .5
    p[1240:] = 0
    q = R.choice(W * H, n, replace=False, p=(p / p.sum()).ravel())
    y, x = np.divmod(q, W)
    return np.stack([x, y], 1) + R.random((n, 2)), .35 + .65 * np.clip(l.ravel()[q] * 1.5, 0, 1)
DIS, DB = disruptor(8600)
g = rob0[..., 3] > 200
ys = np.where(g.any(1))[0]
CORAZON = np.array([float(x) for x in open("corazon.txt").read().split()])

def escena(t, k):
    P = np.zeros((N, 2)); A = np.full(N, .16); rs = np.full(N, 1.25)
    P[:] = FONDO + np.stack([7 * np.sin(t * .5 + i * .37), 6 * np.cos(t * .43 + i * .61)], 1)
    rosa = None
    if k == "ciudad":
        P[:] = VEN; A[:] = .5; rosa = VEN[0]
    elif k == "mono":
        K = [(0, AGA, C4), (2.0, AGA, C4), (2.45, MIRA, C4), (2.95, MIRA, C4), (3.35, COGE, C4), (3.5, COGE, C4), (4.3, ALZ, C2), (5.25, ALZ, C2), (5.6, LAN, C2), (9, LAN, C2)]
        for (ta, pa, ca), (tb, pb, cb_) in zip(K, K[1:]):
            if ta <= t < tb:
                z = float(io((t - ta) / (tb - ta))); a = mezcla(pa, pb, z); cc = [x + (y - x) * z for x, y in zip(ca, cb_)]
        a.update(cola(t, cc)); a["torso"] += 1.2 * math.sin(t * 3.1); a["cabeza"] += 2.5 * math.sin(t * 2.3 + 1)
        q, al, J = MONO.en(a, 1000)
        e_ = .98; o = np.array([430, 918 - 1000 * e_]); q = q * e_ + o; n = len(q)
        P[1:1 + n] = q; A[1:1 + n] = al; rs[1:1 + n] = 1.7
        mano = J["ml"][1] * e_ + o + np.array([12, 0]); z = sm((t - 3.5) / .8)
        cj = dict(COGE); cj.update(cola(0, C4)); G = MONO.en(cj, 1000)[2]["ml"][1] * e_ + o + np.array([12, 14])
        m = G if t < 3.5 else mano + np.array([0, 14]) * (1 - z) + np.array([0, -20]) * z
        if t > 5.5: s = t - 5.5; m = LANZA + np.array([260 * s, -420 * s + 420 * s * s])
        u = 1 + n; c = 0 if t < 5.5 else (t - 5.5) * 5
        P[u:u + len(PIE)] = .62 * PIE @ np.array([[math.cos(c), math.sin(c)], [-math.sin(c), math.cos(c)]]) + m; A[u:u + len(PIE)] = .6; rs[u:u + len(PIE)] = 1.4
        rosa = m
    elif k == "rueda":
        c = (t - 6) * 1.5; n = len(RUE); o = np.array([540, 610])
        P[1:1 + n] = RUE @ np.array([[math.cos(c), math.sin(c)], [-math.sin(c), math.cos(c)]]) + o; A[1:1 + n] = 1.0; rs[1:1 + n] = 1.75; rosa = o
    elif k == "engrane":
        c = (t - 9) * .95; o = np.array([452, 660]); n = len(ENG)
        P[1:1 + n] = ENG @ np.array([[math.cos(c), math.sin(c)], [-math.sin(c), math.cos(c)]]) + o; A[1:1 + n] = 1.0; rs[1:1 + n] = 1.75
        c2 = -c * 14 / 8 + .39 / 2; m = len(EN2); o2 = o + 377 * np.array([math.cos(-.62), math.sin(-.62)])
        P[1 + n:1 + n + m] = EN2 @ np.array([[math.cos(c2), math.sin(c2)], [-math.sin(c2), math.cos(c2)]]) + o2; A[1 + n:1 + n + m] = 1.0; rs[1 + n:1 + n + m] = 1.75; rosa = o
    elif k == "hoja":
        n = len(HOJ); q = HOJ.copy(); s = .06 * (t - 12) + .035 * max(t - 13.5, 0) ** 2.4
        q[:, 1] = np.where(HT > 0, (q[:, 1] - s) % 1, q[:, 1])
        P[1:1 + n] = np.stack([X0 + q[:, 0] * (X1 - X0), Y0 + q[:, 1] * (Y1 - Y0)], 1)
        A[1:1 + n] = np.where(HT == 2, .95, .36); rs[1:1 + n] = np.where(HT == 2, 1.9, 1.35)
        a = dict(SEN); h = float(sm((t - 13) / 3)); a["torso"] += 9 * h; a["cuello"] += 12 * h; a["cabeza"] += 14 * h
        a["br2"] += 7 * math.sin(t * 26); a["bl2"] += 7 * math.sin(t * 26 + 2)
        q, J = CLK.en(a); q = q * 1.2; m = len(q); o = np.array([120, 800])
        P[1 + n:1 + n + m] = q + o; A[1 + n:1 + n + m] = .4 + .55 * (1 - CLK.borde * .8); rs[1 + n:1 + n + m] = 1.65
        d = 420; u = 1 + n + m
        P[u:u + d] = np.stack([np.linspace(216, 356, d), 792 + R.random(d) * 7], 1); A[u:u + d] = .6
        cc = int((t - 12) * 7); f = (cc // COL) % FIL
        rosa = np.array([X0 + ((cc % COL) + .5) / COL * (X1 - X0), Y0 + ((f + .5) / FIL) * (Y1 - Y0) * .92])
    elif k == "suelta":
        ang = np.arctan2(FONDO[:, 1] - 560, FONDO[:, 0] - 540); P[:] = FONDO + np.stack([np.cos(ang), np.sin(ang)], 1) * 30; A[:] = .1; rosa = np.array([540., 600.])
    elif k in ("dis", "final"):
        n = len(DIS)
        if k == "dis": P[1:1 + n] = DIS; A[1:1 + n] = DB * .8; rs[1:1 + n] = 1.5
        else:
            m = 2600; w = np.arange(m); g_ = w * 2.399963 + (t - 20) * .05; d = 150 + 17.2 * np.sqrt(w) + 9 * np.sin((t - 20) * 1.6 - w * .012)
            P[1:1 + m] = np.stack([540 + d * np.cos(g_), 640 + d * np.sin(g_)], 1)
            A[:] = .1; A[1:1 + m] = 1.5 * (.62 + .38 * np.sin((t - 20) * 2.2 - d * .018)) * np.clip((P[1:1 + m, 1] - 330) / 130, .10, 1) * np.clip((1000 - d) / 350, .2, 1); rs[1:1 + m] = 2.5
        rosa = CORAZON
    P[0] = rosa
    return P, A, rs

TR = [(.7, 2.3, "ciudad", "mono"), (5.75, 7.1, "mono", "rueda"), (9.0, 10.1, "rueda", "engrane"), (11.9, 13.1, "engrane", "hoja"), (16.6, 17.3, "hoja", "suelta"), (17.7, 19.75, "suelta", "dis"), (20.0, 20.7, "dis", "final")]
RET = R.random(N) * .42
GIRO = R.normal(0, 1, N)
def puntos(t):
    act = "ciudad"
    for a, b, de, al in TR:
        if t >= b: act = al
        elif t >= a:
            P, A, r = escena(t, de); Q, B, s = escena(t, al)
            z = (t - a) / (b - a)
            k = io((z - RET) / .58); k[0] = io(z)
            v = Q - P
            m = (np.sin(k * math.pi) * GIRO * .16)[:, None]; m[0] = 0
            X = P + v * k[:, None] + np.stack([-v[:, 1], v[:, 0]], 1) * m
            return X, A + (B - A) * k + .25 * np.sin(k * math.pi), r + (s - r) * k
    return escena(t, act)

fu = lambda p, n: ImageFont.truetype(f"letras/b{p}.ttf", n)
def texto(lineas, peso, tam, y, color=(237, 237, 239)):
    im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(im); f = fu(peso, tam)
    if any(ord(c) > 1000 for l in lineas for c in l): f = ImageFont.truetype(f"letras/r{peso}.ttf", tam)
    for j, l in enumerate(lineas): d.text((W / 2, y + j * tam * 1.1), l, font=f, fill=(*color, 255), anchor="ma")
    a = np.array(im).astype(np.float32); return a[..., [2, 1, 0]], a[..., 3:] / 255
import os
LG = os.environ.get("LG", "es")
FR = {"es": (["Hace mucho inventamos", "la primera herramienta."], "Era para trabajar menos.", "Algo salió mal ;)", "Hora de corregirlo.", "Consultoría en IA y laboratorio"),
      "en": (["Long ago we invented", "the first tool."], "It was meant to save us work.", "Something went wrong ;)", "Time to fix it.", "AI consulting and lab"),
      "pt": (["Há muito tempo inventamos", "a primeira ferramenta."], "Era para trabalhar menos.", "Algo deu errado ;)", "Hora de corrigir.", "Consultoria em IA e laboratório"),
      "ru": (["Когда-то мы придумали", "первый инструмент."], "Чтобы работать меньше.", "Что-то пошло не так ;)", "Пора это исправить.", "Консалтинг и лаборатория ИИ")}[LG]
T1 = texto(FR[0], 600, 72 if LG != "ru" else 66, 74)
T2 = texto([FR[1]], 600, 76 if LG != "en" else 68, 104)
T3 = texto([FR[2]], 700, 96 if LG in ("es", "pt") else 82, 92)
T4 = texto([FR[3]], 700, 108 if LG != "ru" else 92, 110)
T5 = texto(["Disrupthings"], 700, 138, 120)
T6 = texto([FR[4]], 600, 57, 312)
T7 = texto(["disrupthings.com"], 600, 50, 1262)
f5 = fu(700, 138); x5 = W / 2 + f5.getlength("Disrupthings") / 2
PUNTO = np.array([x5 + 18, 120 + f5.getmetrics()[0] - 13.])
TX = [(T1, 1.9, 5.6), (T2, 7.0, 11.6), (T3, 13.4, 16.6), (T4, 20.3, 24.0), (T5, 24.5, 99), (T6, 25.7, 99), (T7, 26.5, 99)]
def pon(f, t, T, a, b):
    k = float(sm((t - a) / .45) * (1 - sm((t - b + .3) / .3)))
    if k <= 0: return f
    c, m = T
    dy = int(round((1 - float(sm((t - a) / .45))) * 26))
    if dy: c, m = np.roll(c, dy, 0), np.roll(m, dy, 0)
    y = np.where(m[..., 0].any(1))[0]; s = slice(y[0], y[-1] + 1)
    f[s] = f[s] * (1 - m[s] * k) + c[s] * m[s] * k
    return f

def cuadro(t):
    f = CIELO.copy()
    P, A, r = puntos(t)
    A = A * (.88 + .12 * np.sin(t * 7 + i * 2.1))
    tem = 0
    if 20 <= t < 20.9: tem = math.exp(-(t - 20) * 5) * 13
    rob = t >= 20
    if rob: A[1:] *= np.where(np.abs(P[1:, 0] - 540) < 1e9, 1, 1)
    b = np.zeros((H, W), np.float32)
    X, Y = P[1:, 0].astype(np.float32).copy(), P[1:, 1].astype(np.float32).copy()
    L.splat(b, W, H, N - 1, X, Y, r[1:].astype(np.float32).copy(), (A[1:] * 255).astype(np.float32).copy())
    q = cv2.GaussianBlur(cv2.resize(b, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 5)
    f += (b + cv2.resize(q, (W, H)) * .75)[..., None] * np.array([1.0, .95, .9], np.float32)
    if rob:
        j = min(int((t - 20) * FPS), 305)
        a = cv2.imread(f"robot2/{j:03d}.png", cv2.IMREAD_UNCHANGED).astype(np.float32)
        z = float(sm((t - 20) / .12)); m = a[..., 3:] / 255 * z
        f = f * (1 - m) + a[..., :3] * m
        halo = math.exp(-(t - 20) * 2.6)
        f += halo * 150 * HALO
    v = .35 + .65 * float(sm(t / 1.2))
    dy = int(120 * float(io((t - 17.3) / 2.6)))
    f[dy:] = f[dy:] * (1 - CA[:H - dy]) + CC[:H - dy] * v * CA[:H - dy]
    if t < 2.4:
        u = P[1:, 1] > 960
        b2 = np.zeros((H, W), np.float32); L.splat(b2, W, H, int(u.sum()), X[u].copy(), Y[u].copy(), r[1:][u].astype(np.float32).copy(), (A[1:][u] * 255).astype(np.float32).copy()); f += b2[..., None]
    f[1200:] *= np.linspace(1, .45 if t > 26 else .75, H - 1200)[:, None, None].astype(np.float32)
    for T, a, c in TX: f = pon(f, t, T, a, c)
    p = P[0]
    if t >= 24.3:
        k = float(io((t - 24.3) / .95)); p = CORAZON + (PUNTO - CORAZON) * k + np.array([math.sin(k * math.pi) * 210, 0])
    pul = 1 + .22 * math.sin(t * 5.2)
    rr = 7.5 + (1.5 * pul if t < 24.3 else 4.2 * float(sm((t - 24.6) / .6)))
    if 17.2 < t < 20: rr = 9 + 3 * math.sin(t * 9)
    d = np.zeros((H, W), np.float32); e = np.array([1.], np.float32)
    x_, y_ = np.array([p[0]], np.float32), np.array([p[1]], np.float32)
    L.splat(d, W, H, 1, x_, y_, e * rr * (5.5 if t < 24.6 else 5.5 - 2.3 * float(sm((t - 24.6) / .8))), e * (.32 if t < 24.6 else .32 - .2 * float(sm((t - 24.6) / .8))) * pul); L.splat(d, W, H, 1, x_, y_, e * rr * 1.15, e * 1.9)
    d = np.minimum(d, 1)[..., None]
    f = f * (1 - d) + ROSA * d
    if 17.2 < t < 17.9: pass
    if t < .5: f *= t / .5
    if tem: f = np.roll(f, (int(tem * math.sin(t * 90)), int(tem * math.cos(t * 77))), (0, 1))
    return np.clip(f, 0, 255).astype(np.uint8)
yy, xx = np.mgrid[0:H, 0:W]
HALO = np.exp(-(((xx - 540) / 420.) ** 2 + ((yy - 800) / 420.) ** 2)).astype(np.float32)[..., None] * np.array([1, .8, .9], np.float32)
HUECO = cv2.morphologyEx((CA[..., 0] > .5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((1, 13), np.uint8)).astype(np.float32)[..., None]
CA = np.maximum(CA, HUECO)
if __name__ == "__main__":
    if sys.argv[1] == "ver":
        ts = [float(x) for x in sys.argv[2:]]
        o = np.zeros((((len(ts) + 5) // 6) * 455, 6 * 364, 3), np.uint8)
        for j, t in enumerate(ts): o[j // 6 * 455:j // 6 * 455 + 450, j % 6 * 364:j % 6 * 364 + 360] = cv2.resize(cuadro(t), (360, 450), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f"tv_{LG}.png", o)
    else:
        e = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", f"tr_{LG}.mp4"], stdin=subprocess.PIPE)
        t0 = time.time()
        for n in range(int(DUR * FPS)):
            e.stdin.write(cuadro(n / FPS).tobytes())
            if n % 150 == 0: print(n, round(time.time() - t0), flush=True)
        e.stdin.close(); print("ffmpeg", e.wait())
