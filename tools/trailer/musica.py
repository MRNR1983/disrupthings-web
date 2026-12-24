import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
S = 48000; D = 30.0; n = int(S * D); T = np.arange(n) / S
R = np.random.default_rng(7)
m = np.zeros((n, 2)); hum = np.zeros((n, 2))
def pon(x, t, g=1, pan=0, a=0.0):
    i = int(t * S); x = x[:max(0, n - i)]
    e = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * g * 1.414
    m[i:i + len(x)] += e; hum[i:i + len(x)] += e * a
def filt(x, f, tipo="low", o=2): return sosfilt(butter(o, np.array(f) / (S / 2), tipo, output="sos"), x)
hz = lambda k: 440 * 2 ** ((k - 69) / 12)
def tambor(f0=95, f1=42, d=.9, ru=.25):
    t = np.arange(int(S * d)) / S
    f = f1 + (f0 - f1) * np.exp(-t * 26)
    x = np.sin(2 * np.pi * np.cumsum(f) / S) * np.exp(-t * 5.2 / d * .9)
    return x + filt(R.normal(0, 1, len(t)), 900) * np.exp(-t * 55) * ru * 3
def piedra(f=900):
    t = np.arange(int(S * .16)) / S
    return (np.sin(2 * np.pi * f * t) + .6 * np.sin(2 * np.pi * f * 2.71 * t)) * np.exp(-t * 48) + filt(R.normal(0, 1, len(t)), [1200, 6000], "band") * np.exp(-t * 90)
def sierra(k, d, corte0, corte1, voces=5):
    t = np.arange(int(S * d)) / S; x = np.zeros(len(t))
    for v in range(voces):
        f = hz(k) * (1 + (v - voces // 2) * .0032)
        ph = (t * f + R.random()) % 1; x += 2 * ph - 1
    x /= voces; b = np.zeros(len(t)); N = 24
    for q in range(N):
        a0, a1 = len(t) * q // N, len(t) * (q + 1) // N
        pass
    lo = filt(x, corte0, "low", 2); hi = filt(x, corte1, "low", 2); w = np.linspace(0, 1, len(t)) ** 1.2
    return lo * (1 - w) + hi * w
def env(x, at, re):
    e = np.ones(len(x)); a = int(at * S); r = int(re * S)
    e[:a] = np.linspace(0, 1, a) ** 1.4; e[-r:] *= np.linspace(1, 0, r) ** 1.6
    return x * e
dr = sum(np.sin(2 * np.pi * hz(k) * T + p) * g for k, g, p in ((26, .5, 0), (38, .4, 1), (45, .16, 2)))
aire = filt(R.normal(0, 1, n), [180, 700], "band") * (.35 + .25 * np.sin(2 * np.pi * T / 7.3))
g = np.interp(T, [0, 2.5, 12, 16.4, 17.05, 17.1, 20, 30], [0, .30, .34, .42, .36, 0, 0, 0])
pon(dr * g, 0, .8, 0, .2); pon(aire * g, 0, .10, 0, .5)
for t, a in ((1.0, .35), (2.6, .6), (3.35, .45), (4.2, 1.0), (4.85, .5), (5.45, 1.0)): pon(tambor(), t, .62 * a, 0, .35)
for t, p, f in ((1.9, -.4, 700), (2.25, .3, 900), (3.0, -.2, 760), (3.7, .4, 980), (3.95, .1, 820), (4.55, -.5, 700), (5.1, .3, 1100), (5.28, .3, 1240)): pon(piedra(f), t, .16, p, .8)
t = np.arange(int(S * .8)) / S; pon(env(filt(R.normal(0, 1, len(t)), [500, 3800], "band") * np.sin(np.pi * t / .8) ** 2, .2, .2), 5.45, .22, .2, .6)
be = .5
for q in range(10):
    t = 7.0 + q * be
    pon(tambor(80, 44, .5), t, .42, 0, .1)
    pon(piedra(520 if q % 2 else 640), t + be / 2, .13, .35, .5)
    if t >= 9: 
        for z in range(4): pon(piedra(1500 + 300 * (z % 2)), t + z * be / 4, .07, -.5 + z * .3, .4)
bajo = [38, 38, 41, 41, 43, 43, 45, 45, 46, 46]
for q, k in enumerate(bajo):
    pon(env(sierra(k, .46, 260, 520), .01, .12), 7.0 + q * be, .30, 0, .1)
    pon(env(sierra(k + 12, .23, 500, 1100), .01, .1), 7.0 + q * be + be / 2, .14, -.25, .3)
u = 12.1; paso = .24
while u < 16.9:
    z = R.uniform(.7, 1); t = np.arange(int(S * .035)) / S
    pon(filt(R.normal(0, 1, len(t)), [1800, 7500], "band") * np.exp(-t * 130), u, .34 * z, R.uniform(-.7, .7), .25)
    u += paso * R.uniform(.7, 1.2); paso = max(.055, paso * .957)
for k, p in ((50, -.4), (51, .4), (56, 0), (57, .2)): pon(env(sierra(k, 5.0, 220, 2400), 2.4, .06), 12.05, .11, p, .3)
for q in range(20):
    t = 12.1 + sum(.42 * .945 ** z for z in range(q))
    if t < 16.95: pon(tambor(70, 46, .3, .1), t, .30 + .012 * q, 0, .05)
t = np.arange(int(S * 1.3)) / S; pon(np.sin(2 * np.pi * hz(86) * t) * np.exp(-t * 3.4), 17.35, .10, 0, 1.6)
for a, v in ((18.0, .3), (18.22, .2), (19.0, .42), (19.22, .3)): pon(tambor(62, 40, .4, .05), a, v, 0, .1)
t = np.arange(int(S * 2.0)) / S; x = R.normal(0, 1, len(t)); w = (t / 2) ** 2.6
pon((filt(x, [300, 1500], "band") * (1 - w) + filt(x, [2000, 9000], "band") * w) * w, 17.95, .34, 0, .3)
pon(env(sierra(50, 2.0, 200, 3200) * (t / 2) ** 2, .1, .02), 17.95, .20, 0, .2)
t = np.arange(int(S * 3.2)) / S; f = 34 + 70 * np.exp(-t * 9)
pon(np.tanh(np.sin(2 * np.pi * np.cumsum(f) / S) * 2) * np.exp(-t * 1.5), 20.0, .72, 0, .1)
pon(filt(R.normal(0, 1, len(t)), [2500, 12000], "band") * np.exp(-t * 2.4), 20.0, .16, 0, .9); pon(tambor(150, 40, 1.4, .8), 20.0, .7, 0, .5)
AC = [(20.0, 2.0, (38, 50, 57, 62, 65, 69)), (22.0, 2.0, (34, 46, 53, 58, 62, 65)), (24.0, 1.25, (41, 53, 57, 60, 65, 69)), (25.25, 4.7, (38, 50, 57, 62, 66, 69, 74))]
for a, d, ks in AC:
    for q, k in enumerate(ks):
        fin = d > 3
        pon(env(sierra(k, d + (.0 if fin else .25), 1500 if not fin else 2600, 1500 if not fin else 420), .02, .3 if not fin else 3.2), a, .115 if q else .24, (q % 3 - 1) * .55, .4)
for q in range(8):
    a = 20.5 + q * .5
    if a < 24.9: pon(tambor(110, 46, .6), a, .46 if q % 2 else .30, 0, .3); pon(piedra(1700), a + .25, .08, .5 * (-1) ** q, .6)
for q, k in enumerate((74, 77, 81, 86, 84, 81, 77, 81)):
    t = np.arange(int(S * 1.1)) / S; pon((np.sin(2 * np.pi * hz(k) * t) + .3 * np.sin(4 * np.pi * hz(k) * t)) * np.exp(-t * 4.5), 20.5 + q * .5, .085, .4 * (-1) ** q, 1.1)
pon(tambor(120, 38, 1.6, .5), 25.25, .7, 0, .6)
t = np.arange(int(S * 3)) / S
for k, g_ in ((86, .15), (93, .08), (98, .05)): pon(np.sin(2 * np.pi * hz(k) * t) * np.exp(-t * 1.9), 25.27, g_, 0, 1.5)
L = int(S * 2.6); t = np.arange(L) / S
ir = np.stack([filt(R.normal(0, 1, L), [200, 5200], "band") * np.exp(-t * 2.5) for _ in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
w = np.stack([fftconvolve(hum[:, c], ir[:, c])[:n] for c in (0, 1)], 1)
c = np.ones(n); i0, i1 = int(17.02 * S), int(17.3 * S); c[i0:i1] = np.linspace(1, .12, i1 - i0); c[i1:int(17.34 * S)] = .12
x = m + w * .55; x[:int(17.34 * S)] *= c[:int(17.34 * S), None]
x = np.stack([filt(x[:, q], 28, "high") for q in (0, 1)], 1)
x = np.tanh(x * 1.5); x *= .86 / np.abs(x).max(); x[-int(.6 * S):] *= np.linspace(1, 0, int(.6 * S))[:, None]
wavfile.write("musica.wav", S, (x * 32767).astype(np.int16))
r = lambda a, b: round(20 * np.log10(np.sqrt((x[int(a * S):int(b * S)] ** 2).mean()) + 1e-9), 1)
print("nivel por tramo dB", [(a, r(a, b)) for a, b in ((0, 2), (2, 6), (7, 12), (12, 15), (15, 17), (17.4, 18), (18, 20), (20, 21), (21, 25), (25.3, 28), (28, 30))])
