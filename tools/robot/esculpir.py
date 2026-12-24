import json
import struct
from pathlib import Path

import fast_simplification
import numpy as np
from skimage.measure import marching_cubes

SALIDA = Path(__file__).resolve().parents[2] / "assets" / "androide.bin"


def v(*a):
    return np.array(a, dtype=np.float64)


def une(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def corta(a, b, k=0.012):
    return -une(-a, -b, k)


def elipse(p, c, r):
    q = p - v(*c)
    r = v(*r)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return np.where(k1 < 1e-9, -r.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-9))


def cono(p, a, b, r1, r2):
    a, b = v(*a), v(*b)
    ba = b - a
    l2 = ba @ ba
    rr = r1 - r2
    a2 = l2 - rr * rr
    il2 = 1 / l2
    pa = p - a
    y = pa @ ba
    z = y - l2
    x2 = ((pa * l2 - y[..., None] * ba) ** 2).sum(-1)
    y2 = y * y * l2
    z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    d1 = np.sqrt(x2 + z2) * il2 - r2
    d2 = np.sqrt(x2 + y2) * il2 - r1
    d3 = (np.sqrt(np.maximum(x2 * a2 * il2, 0)) + y * rr) * il2 - r1
    return np.where(np.sign(z) * a2 * z2 > k, d1, np.where(np.sign(y) * a2 * y2 < k, d2, d3))


def junta(p, lista):
    d = None
    for f, k in lista:
        d = f if d is None else une(d, f, k)
    return d


def espejo(p):
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    return q


TALLE = 0.15
PECHO_BAJO = 0.13
PELVIS_ALTA = -0.335


def talle(p):
    y = p[..., 1]
    largo = PECHO_BAJO - PELVIS_ALTA
    q = p.copy()
    medio = PECHO_BAJO + (y - PECHO_BAJO) * largo / (largo - TALLE)
    q[..., 1] = np.where(y > PECHO_BAJO, y, np.where(y < PELVIS_ALTA + TALLE, y - TALLE, medio))
    return q


def torso(p):
    p = talle(p)
    q = espejo(p)
    e = p * v(1, 1, 1.32)
    return junta(p, [
        (elipse(q, (0, 0.47, -0.012), (0.285, 0.36, 0.164)), 0.05),
        (cono(q, (0.05, 0.735, -0.02), (0.35, 0.69, -0.015), 0.09, 0.09), 0.10),
        (elipse(q, (0.132, 0.56, 0.075), (0.145, 0.108, 0.084)), 0.07),
        (elipse(q, (0.15, 0.5, -0.09), (0.12, 0.19, 0.07)), 0.08),
        (cono(q, (0.0, 0.9, -0.035), (0.29, 0.75, -0.03), 0.075, 0.062), 0.09),
        (cono(e, (0, 0.3, 0), (0, -0.14, 0.012), 0.21, 0.156), 0.12),
        (cono(e, (0, -0.14, 0.01), (0, -0.42, 0), 0.156, 0.208), 0.12),
        (elipse(q, (0.0, -0.5, -0.005), (0.232, 0.17, 0.15)), 0.09),
        (elipse(q, (0.098, -0.57, -0.075), (0.112, 0.125, 0.1)), 0.06),
        (cono(q, (0, 0.72, -0.035), (0, 1.08, 0.0), 0.112, 0.092), 0.09),
    ])


def pecho(p):
    x, y = np.abs(p[..., 0]), p[..., 1]
    abajo = (0.13 + 1.5 * x * x + 0.1 * np.clip(p[..., 2], -0.2, 0.2)) - y
    arriba = 0.142 - np.linalg.norm((p - v(0, 0.88, -0.02)) * v(1, 1, 0.75), axis=-1)
    axila = 0.1 - np.linalg.norm(espejo(p) - v(0.462, 0.665, 0), axis=-1)
    return corta(corta(corta(torso(p), abajo * 0.85), arriba), axila, 0.01)


def pelvis(p):
    q = talle(p)
    x, y = np.abs(q[..., 0]), q[..., 1]
    arriba = y - (-0.335 - 1.1 * x * x)
    pierna = 0.112 - np.linalg.norm((espejo(q) - v(0.142, -0.66, 0)) * v(1, 0.72, 0.92), axis=-1)
    return corta(corta(torso(p), arriba * 0.8), pierna, 0.012)


def abdomen(p):
    q = talle(p)
    x, y = np.abs(q[..., 0]), q[..., 1]
    base = torso(p) - 0.002
    d = None
    for alto, bajo, ancho in ((0.08, 0.345, 0.122), (0.395, 0.64, 0.108), (0.69, 0.925, 0.112)):
        linea = lambda s: PECHO_BAJO - (PECHO_BAJO - PELVIS_ALTA) * s + (1.5 - 2.6 * s) * x * x
        f = corta(corta(corta(base, (y - linea(alto)) * 0.68, 0.01), (linea(bajo) - y) * 0.68, 0.01), x - ancho, 0.016)
        d = f if d is None else np.minimum(d, f)
    return d


def traje(p):
    return corta(torso(p) + 0.011, p[..., 1] - 1.06)


def muslo(p):
    return junta(p, [
        (cono(p, (0, -0.03, 0), (0, -0.92, 0.004), 0.112, 0.062), 0.05),
        (elipse(p, (0.006, -0.32, 0.028), (0.104, 0.33, 0.1)), 0.07),
        (elipse(p, (0, -0.24, -0.04), (0.094, 0.26, 0.085)), 0.07),
        (elipse(p, (0, -0.9, 0.022), (0.055, 0.075, 0.05)), 0.05),
    ])


def espinilla(p):
    return junta(p, [
        (cono(p, (0, -0.02, 0.004), (0, -0.86, -0.012), 0.064, 0.038), 0.04),
        (elipse(p, (0, -0.245, -0.042), (0.07, 0.2, 0.066)), 0.06),
        (elipse(p, (0, -0.3, 0.012), (0.056, 0.3, 0.05)), 0.05),
    ])


def brazo(p):
    return junta(p, [
        (cono(p, (0, -0.02, 0), (0, -0.64, 0), 0.078, 0.05), 0.04),
        (elipse(p, (0.0, -0.035, 0), (0.094, 0.13, 0.095)), 0.06),
        (elipse(p, (0, -0.33, 0.026), (0.068, 0.165, 0.066)), 0.05),
        (elipse(p, (0, -0.35, -0.028), (0.063, 0.18, 0.062)), 0.05),
    ])


def antebrazo(p):
    return junta(p, [
        (cono(p, (0, -0.01, 0), (0, -0.55, 0), 0.052, 0.031), 0.03),
        (elipse(p, (0, -0.15, 0.004), (0.067, 0.16, 0.063)), 0.05),
    ])


def franja(f, alto, bajo, curva=0.0, k=0.011):
    def g(p):
        y = p[..., 1] + curva * p[..., 2]
        return corta(corta(f(p), y - alto, k), bajo - y, k)
    return g


def hombro(p):
    y = p[..., 1]
    return corta(brazo(p), -0.186 - y, 0.011)


def adentro(f, m):
    return lambda p: f(p) + m


def pie(p):
    e = p * v(1, 1, 1)
    d = junta(p, [
        (cono(p, (0, 0.0, -0.01), (0, -0.075, -0.02), 0.038, 0.044), 0.03),
        (cono(e, (0, -0.088, -0.035), (0.004, -0.108, 0.17), 0.046, 0.03), 0.04),
        (elipse(p, (0.004, -0.112, 0.13), (0.052, 0.03, 0.085)), 0.03),
        (elipse(p, (0, -0.06, 0.035), (0.038, 0.05, 0.08)), 0.04),
    ])
    return corta(d, -0.136 - p[..., 1], 0.006)


def suela(p):
    return corta(pie(p) - 0.0025, p[..., 1] + 0.121, 0.003)


def mano(p):
    d = junta(p, [
        (cono(p, (0, 0.01, 0), (0, -0.03, 0), 0.027, 0.026), 0.02),
        (elipse(p, (0, -0.085, 0.0), (0.0195, 0.07, 0.044)), 0.03),
    ])
    for i in range(4):
        z = 0.032 - i * 0.0215
        l1 = (0.058, 0.066, 0.062, 0.048)[i]
        a = (0.002, -0.135 + abs(i - 1.3) * 0.004, z)
        b = (-0.006, a[1] - l1, z * 1.08)
        c = (-0.024, b[1] - l1 * 0.78, z * 1.1)
        d = une(d, cono(p, a, b, 0.0112, 0.0098), 0.01)
        d = une(d, cono(p, b, c, 0.0098, 0.0078), 0.004)
    d = une(d, cono(p, (0, -0.05, 0.03), (-0.012, -0.105, 0.068), 0.015, 0.0115), 0.018)
    return une(d, cono(p, (-0.012, -0.105, 0.068), (-0.022, -0.15, 0.072), 0.0115, 0.009), 0.004)


def cabeza_forma(p):
    q = espejo(p)
    return junta(p, [
        (elipse(q, (0, 0.265, -0.03), (0.166, 0.188, 0.2)), 0.05),
        (elipse(q, (0, 0.165, 0.03), (0.146, 0.2, 0.146)), 0.09),
        (elipse(q, (0, 0.03, 0.07), (0.092, 0.085, 0.085)), 0.09),
        (cono(q, (0.088, 0.08, -0.01), (0.03, 0.0, 0.07), 0.04, 0.04), 0.09),
    ])


def zona_cara(p, m=0.0):
    r = (np.abs(p[..., 0]) / 0.124) ** 2.5 + (np.abs(p[..., 1] - 0.168) / 0.152) ** 2.5
    return np.maximum((r ** 0.4 - 1) * 0.125 + m, 0.0 - p[..., 2])


def cabeza(p):
    d = corta(cabeza_forma(p), -zona_cara(p), 0.004)
    y = p[..., 1]
    cuello = np.linalg.norm(p[..., [0, 2]] - v(0, -0.028), axis=-1) - 0.098
    return corta(d, -np.maximum(cuello, y - 0.1), 0.012)


def ojos(p):
    return corta(cabeza_forma(p) + 0.001, zona_cara(p, 0.003), 0.004)


def luz_ojos(p):
    return np.maximum(cabeza_forma(p) - 0.0008, zona_cara(p, 0.009))


def oreja(p):
    q = espejo(p)
    r = np.linalg.norm(q[..., [1, 2]] - v(0.17, -0.035), axis=-1)
    return corta(np.maximum(cabeza_forma(p) - 0.003, r - 0.034), 0.05 - q[..., 0], 0.002)


PARTES = {
    "traje": (traje, (-0.46, -0.74, -0.26), (0.46, 1.2, 0.26), 0.0105, 5200),
    "pecho": (pecho, (-0.46, 0.02, -0.26), (0.46, 0.95, 0.26), 0.0072, 7000),
    "abdomen": (abdomen, (-0.2, -0.26, -0.24), (0.2, 0.2, 0.24), 0.0052, 3600),
    "pelvis": (pelvis, (-0.32, -0.74 + TALLE, -0.24), (0.32, -0.15 + TALLE, 0.22), 0.0062, 4200),
    "muslo": (franja(muslo, 0.2, -0.86, 0.25), (-0.17, -1.02, -0.18), (0.17, 0.14, 0.18), 0.0068, 3000),
    "musloin": (adentro(muslo, 0.009), (-0.15, -1.02, -0.16), (0.15, 0.14, 0.16), 0.0095, 1400),
    "espinilla": (franja(espinilla, -0.06, -0.8, -0.3), (-0.12, -0.95, -0.15), (0.12, 0.1, 0.12), 0.0055, 2600),
    "espinillain": (adentro(espinilla, 0.007), (-0.11, -0.95, -0.14), (0.11, 0.1, 0.11), 0.0085, 1100),
    "pie": (pie, (-0.09, -0.16, -0.12), (0.09, 0.07, 0.25), 0.0042, 1900),
    "suela": (suela, (-0.09, -0.16, -0.12), (0.09, -0.1, 0.25), 0.003, 900),
    "hombro": (hombro, (-0.14, -0.24, -0.14), (0.14, 0.15, 0.14), 0.0048, 1900),
    "brazo": (franja(brazo, -0.193, -0.6, 0.0), (-0.11, -0.72, -0.12), (0.11, -0.12, 0.12), 0.0048, 1700),
    "brazoin": (adentro(brazo, 0.007), (-0.12, -0.72, -0.12), (0.12, 0.13, 0.12), 0.0075, 1100),
    "antebrazo": (franja(antebrazo, -0.04, -0.505, 0.0), (-0.09, -0.62, -0.09), (0.09, 0.05, 0.09), 0.0042, 1700),
    "antebrazoin": (adentro(antebrazo, 0.006), (-0.08, -0.62, -0.08), (0.08, 0.06, 0.08), 0.0065, 800),
    "mano": (mano, (-0.06, -0.3, -0.075), (0.045, 0.06, 0.1), 0.0026, 3600),
    "cabeza": (cabeza, (-0.2, -0.08, -0.26), (0.2, 0.48, 0.24), 0.0046, 11000),
    "ojos": (ojos, (-0.19, -0.02, -0.03), (0.19, 0.36, 0.24), 0.0042, 3600),
    "luz": (luz_ojos, (-0.19, -0.02, -0.03), (0.19, 0.36, 0.24), 0.0042, 3000),
    "oreja": (oreja, (-0.2, 0.1, -0.1), (0.2, 0.24, 0.04), 0.0032, 1000),
}


def normales(f, p, e=0.0012):
    g = np.stack([f(p + v(*(e if i == j else 0 for j in range(3)))) - f(p - v(*(e if i == j else 0 for j in range(3)))) for i in range(3)], -1)
    return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)


def main():
    indice, datos = {}, bytearray()
    for nombre, (f, a, b, paso, meta) in PARTES.items():
        ejes = [np.arange(a[i], b[i] + paso, paso) for i in range(3)]
        rejilla = np.stack(np.meshgrid(*ejes, indexing="ij"), -1)
        campo = np.concatenate([f(rejilla[i:i + 16]) for i in range(0, rejilla.shape[0], 16)])
        pts, caras, _, _ = marching_cubes(campo, 0, spacing=(paso,) * 3)
        pts = pts + v(*a)
        if len(caras) > meta:
            pts, caras = fast_simplification.simplify(pts.astype(np.float32), caras.astype(np.uint32), target_reduction=1 - meta / len(caras), agg=3)
        pts = pts.astype(np.float64)
        n = normales(f, pts)
        t = pts[caras]
        giro = np.einsum("ij,ij->i", np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), n[caras].mean(1))
        if (giro > 0).mean() < 0.5:
            caras = caras[:, ::-1]
        lo, hi = pts.min(0), pts.max(0)
        q = np.round((pts - lo) / (hi - lo) * 65535).astype("<u2")
        nn = np.round(n * 127).astype("i1")
        while len(datos) % 4:
            datos.append(0)
        ini = len(datos)
        datos += q.tobytes()
        nini = len(datos)
        datos += nn.tobytes()
        while len(datos) % 2:
            datos.append(0)
        cini = len(datos)
        datos += caras.astype("<u2").tobytes()
        indice[nombre] = {"n": len(pts), "c": int(caras.size), "p": ini, "m": nini, "i": cini, "lo": [round(x, 5) for x in lo], "hi": [round(x, 5) for x in hi]}
        print(nombre, len(pts), len(caras), round(float((giro > 0).mean()), 3))
    cab = json.dumps(indice, separators=(",", ":")).encode()
    cab += b" " * (-(4 + len(cab)) % 4)
    SALIDA.write_bytes(struct.pack("<I", len(cab)) + cab + bytes(datos))
    print(SALIDA.stat().st_size)


if __name__ == "__main__":
    main()
