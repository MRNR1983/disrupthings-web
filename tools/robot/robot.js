import {
  ACESFilmicToneMapping, AmbientLight, AdditiveBlending, Box3, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, EquirectangularReflectionMapping,
  Group, ExtrudeGeometry, InstancedMesh, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PCFShadowMap, Object3D, RepeatWrapping, Path, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Quaternion, Matrix4, Scene, Shape,
  SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const host = document.querySelector("[data-robot]");
function respaldo(motivo) {
  document.documentElement.classList.add("sin-robot");
  if (host) host.classList.add("sin-robot");
  console.error("robot", motivo);
}
function otraVez(motivo) {
  let antes = Date.now();
  try {
    antes = Number(sessionStorage.getItem("robot") || 0);
    sessionStorage.setItem("robot", String(Date.now()));
  } catch (e) { antes = Date.now(); }
  if (Date.now() - antes > 30000) location.reload();
  else respaldo(motivo);
}
const espera = (ms) => new Promise((r) => { setTimeout(r, ms); });
async function traer(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      return url.includes(".json") ? Uint8Array.from(atob(await r.json()), (c) => c.charCodeAt(0)).buffer : await r.arrayBuffer();
    } catch (e) {
      if (i === 2) throw e;
      await espera(700 * (i + 1));
    }
  }
}
if (host) if (document.querySelector("[data-pose]") || innerWidth > 1139) traer(host.dataset.robot).then((d) => iniciar(host, d)).catch((e) => respaldo(e.message));

function leerCuerpo(d) {
  const largo = new DataView(d).getUint32(0, true);
  const indice = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, largo)));
  const base = 4 + largo;
  const salida = {};
  Object.keys(indice).forEach((k) => {
    const e = indice[k];
    const q = new Uint16Array(d, base + e.p, e.n * 3);
    const p = new Float32Array(e.n * 3);
    for (let i = 0; i < p.length; i++) p[i] = e.lo[i % 3] + (q[i] / 65535) * (e.hi[i % 3] - e.lo[i % 3]);
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(p, 3));
    g.setAttribute("normal", new BufferAttribute(new Int8Array(d, base + e.m, e.n * 3), 3, true));
    const lados = [0, 1, 2].map((i) => e.hi[i] - e.lo[i]);
    const gota = new Float32Array(e.n * 4);
    const radio = Math.cbrt(lados[0] * lados[1] * lados[2]) * 0.46;
    for (let i = 0; i < e.n; i++) gota.set([(e.hi[0] + e.lo[0]) / 2, (e.hi[1] + e.lo[1]) / 2, (e.hi[2] + e.lo[2]) / 2, radio], i * 4);
    g.setAttribute("gota", new BufferAttribute(gota, 4));
    g.setIndex(new BufferAttribute(new Uint16Array(d, base + e.i, e.c), 1));
    salida[k] = g;
  });
  return salida;
}

function iniciar(host, datos) {
  const FORMA = leerCuerpo(datos);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const parado = () => quieto.matches;
  const oscuro = matchMedia("(prefers-color-scheme: dark)");
  let render;
  try { render = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); }
  catch (e) { respaldo("sin 3D"); return; }
  render.toneMapping = ACESFilmicToneMapping;
  render.shadowMap.enabled = true;
  render.shadowMap.type = PCFShadowMap;
  render.setClearColor(0, 0);
  host.appendChild(render.domElement);
  let saliendo = false;
  render.domElement.addEventListener("webglcontextlost", () => {
    if (saliendo) return;
    const vuelve = () => { if (!document.hidden) { document.removeEventListener("visibilitychange", vuelve); otraVez("3D interrumpido"); } };
    if (document.hidden) document.addEventListener("visibilitychange", vuelve);
    else setTimeout(vuelve, 300);
  });
  addEventListener("pagehide", () => { saliendo = true; render.forceContextLoss(); });
  addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });

  const escena = new Scene();
  const pm = new PMREMGenerator(render);
  const cielo = document.createElement("canvas");
  cielo.width = 1024;
  cielo.height = 512;
  const pincel = cielo.getContext("2d");
  const fondoCielo = pincel.createLinearGradient(0, 0, 0, 512);
  [[0, "#ffffff"], [0.3, "#e9edf2"], [0.45, "#aeb6c0"], [0.505, "#23262b"], [0.56, "#4d535b"], [0.72, "#a4abb4"], [1, "#e4e7eb"]].forEach(([p, c]) => fondoCielo.addColorStop(p, c));
  pincel.fillStyle = fondoCielo;
  pincel.fillRect(0, 0, 1024, 512);
  pincel.filter = "blur(9px)";
  [[70, 60, 74, 210, "#fff"], [330, 40, 40, 250, "#fff"], [560, 70, 120, 150, "#fff"], [830, 50, 54, 230, "#fff"], [200, 90, 60, 220, "#30343a"], [450, 110, 46, 200, "#3a3f46"], [730, 80, 52, 230, "#2a2d32"], [950, 100, 40, 200, "#3a3f46"]].forEach(([x, y, a, b, c]) => { pincel.fillStyle = c; pincel.fillRect(x, y, a, b); });
  const lamina = new CanvasTexture(cielo);
  lamina.mapping = EquirectangularReflectionMapping;
  lamina.colorSpace = SRGBColorSpace;
  escena.environment = pm.fromEquirectangular(lamina).texture;
  const camara = new PerspectiveCamera(24, 1, 0.5, 220);
  const llave = new DirectionalLight(0xffffff, 2.1);
  llave.position.set(-3.2, 5, 4.5);
  llave.castShadow = true;
  llave.shadow.mapSize.set(1024, 1024);
  llave.shadow.radius = 6;
  llave.shadow.bias = -0.0006;
  llave.shadow.normalBias = 0.014;
  Object.assign(llave.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3.4, near: 1, far: 14 });
  const contra = new DirectionalLight(0xffffff, 1.3);
  contra.position.set(4, 3, -3);
  escena.add(llave, contra, new AmbientLight(0xffffff, 0.12));

  const fluido = { uT: { value: 0 }, uGota: { value: 0 }, uOla: { value: 0 } };
  const entero = { value: 0 };
  const gotaCabeza = { value: 0 };
  const mercurio = (color, roughness, uGota = fluido.uGota, uLado = entero, uCorte = entero) => {
    const m = new MeshStandardMaterial({ color, roughness, metalness: 1 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, fluido, { uGota, uLado, uCorte });
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec4 gota; uniform float uT, uGota; varying vec3 vCuerpo, vBase;\nvec3 rumboGota; float bola;")
        .replace("#include <beginnormal_vertex>", "vec3 desde = position - gota.xyz; rumboGota = desde / max(length(desde), 0.0001);\nvec3 objectNormal = normalize(mix(normal, rumboGota, uGota) + 0.0001);")
        .replace("#include <begin_vertex>", "bola = gota.w * (1.0 + 0.06 * sin(rumboGota.x * 4.0 + uT * 7.0) * sin(rumboGota.y * 3.0 - uT * 5.0));\nvec3 transformed = mix(position, gota.xyz + rumboGota * bola, uGota);\nvBase = position; vCuerpo = (modelMatrix * vec4(position, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uT, uOla, uLado, uCorte; varying vec3 vCuerpo, vBase;")
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (uCorte > 0.0 && (vBase.x - abs(fract(vBase.y * 4.6) * 2.0 - 1.0) * 0.075 + 0.0375) * uLado < 0.0) discard;")
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nvec3 c = vCuerpo * 5.2; float t = uT * 0.55;\nvec3 ola = vec3(sin(c.y * 1.7 + t + sin(c.x * 1.9 - t)), sin(c.x * 1.5 - t * 1.2 + sin(c.y * 1.3 + c.z)), sin(c.z * 2.1 + t));\nola += uOla * 2.2 * vec3(sin(c.y * 4.0 - uT * 9.0), sin(c.y * 3.0 - uT * 8.0), 0.0);\nnormal = normalize(normal + ola * 0.085);");
    };
    return m;
  };
  const casco = mercurio(0xe3e6ea, 0.09);
  const rostroPiel = mercurio(0xe3e6ea, 0.09, gotaCabeza);
  const grieta = { value: 0 };
  const pechos = [-1, 1].map((l) => mercurio(0xe3e6ea, 0.09, fluido.uGota, { value: l }, grieta));
  const casco2 = mercurio(0xd2d6dc, 0.12);
  const piel = mercurio(0x7d828a, 0.16);
  const plastico = new MeshPhysicalMaterial({ color: 0xc4c4c8, roughness: 0.5, metalness: 0.1, clearcoat: 0.2, clearcoatRoughness: 0.5 });
  const hule = new MeshStandardMaterial({ color: 0x1d1d20, roughness: 0.62, metalness: 0.25 });
  const metal = new MeshStandardMaterial({ color: 0x77777c, roughness: 0.3, metalness: 0.9 });
  const vidrio = new MeshPhysicalMaterial({ color: 0x08080a, roughness: 0.1, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  const rosa = new MeshStandardMaterial({ color: 0xff2f92, emissive: 0xff2f92, emissiveIntensity: 1.4, roughness: 0.4 });

  const ALTO = 4.06;
  const TALLE = 0.15;
  const TOPE = 1.493 + TALLE;
  const PISO = -2.556;
  const quicio = new Group();
  quicio.position.y = PISO;
  escena.add(quicio);
  const cuerpo = new Group();
  cuerpo.position.y = -PISO - TALLE;
  quicio.add(cuerpo);
  const cabeza = new Group();
  cabeza.position.set(0, 1.04, 0.012);
  cuerpo.add(cabeza);

  function malla(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  const trozos = [];
  function pieza(padre, hijos) {
    const g = new Group();
    hijos.forEach((h) => g.add(h));
    padre.add(g);
    trozos.push(g);
    return g;
  }
  const parte = (nombre, mat, l = 1) => {
    const m = malla(FORMA[nombre], mat);
    m.scale.x = l;
    return m;
  };
  const cinta = document.createElement("canvas");
  cinta.width = 480;
  cinta.height = 576;
  const tinta = cinta.getContext("2d");
  const imagen = new CanvasTexture(cinta);
  imagen.colorSpace = SRGBColorSpace;
  const franjaOjos = FORMA.luz.attributes.position;
  const uv = new Float32Array(franjaOjos.count * 2);
  for (let i = 0; i < franjaOjos.count; i++) {
    uv[i * 2] = (franjaOjos.getX(i) + 0.13) / 0.26;
    uv[i * 2 + 1] = (franjaOjos.getY(i) - 0.012) / 0.312;
  }
  FORMA.luz.setAttribute("uv", new BufferAttribute(uv, 2));
  const pantalla = parte("luz", new MeshBasicMaterial({ map: imagen, transparent: true, depthWrite: false, toneMapped: false }));
  const visor = parte("ojos", vidrio);
  pantalla.castShadow = pantalla.receiveShadow = visor.castShadow = false;
  pieza(cabeza, [parte("cabeza", rostroPiel), visor, pantalla, parte("oreja", rostroPiel)]);
  pieza(cuerpo, [parte("traje", piel)]);
  const HOMBRO = 0.424;
  const QUIEBRE = 0.14;
  const lados = [-1, 1].map((l, i) => {
    const g = new Group();
    g.position.y = QUIEBRE;
    const m = parte("pecho", pechos[i]);
    m.position.y = -QUIEBRE;
    g.add(m);
    return g;
  });
  pieza(cuerpo, lados);

  const CORAZON = 0.545;
  const RADIO = 0.158;
  const luz = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf4ff, emissiveIntensity: 1.6, roughness: 0.4 });
  const acero = new MeshStandardMaterial({ color: 0xe9edf2, roughness: 0.22, metalness: 0.85, emissive: 0xdfeeff, emissiveIntensity: 0.18 });
  const halo = (dentro, fuera) => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    d.addColorStop(0, `rgba(235,245,255,${dentro})`);
    d.addColorStop(0.34, `rgba(205,226,255,${fuera})`);
    d.addColorStop(1, "rgba(190,215,255,0)");
    g.fillStyle = d;
    g.fillRect(0, 0, 256, 256);
    return new CanvasTexture(c);
  };
  function engrane(radio, dientes, brazos, grueso) {
    const f = new Shape();
    const n = dientes * 4;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2;
      const q = radio * (i % 4 < 2 ? 1 : 0.88);
      f[i ? "lineTo" : "moveTo"](Math.cos(t) * q, Math.sin(t) * q);
    }
    for (let i = 0; i < brazos; i++) {
      const a = (i / brazos) * Math.PI * 2 + 0.16;
      const b = ((i + 1) / brazos) * Math.PI * 2 - 0.16;
      const h = new Path();
      h.absarc(0, 0, radio * 0.72, a, b, false);
      h.absarc(0, 0, radio * 0.26, b, a, true);
      h.closePath();
      f.holes.push(h);
    }
    const m = malla(new ExtrudeGeometry(f, { depth: grueso, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 1, curveSegments: 20 }), acero);
    m.castShadow = false;
    return m;
  }
  const ventana = new Group();
  ventana.position.set(0, CORAZON, 0.166);
  ventana.rotation.x = -0.02;
  ventana.scale.setScalar(0.36);
  cuerpo.add(ventana);
  const cazo = malla(new CylinderGeometry(RADIO, RADIO * 1.06, 0.07, 96, 1, true), hule, 0, 0, 0, Math.PI / 2);
  const bisel = malla(new TorusGeometry(RADIO + 0.006, 0.0125, 24, 120), metal, 0, 0, 0.034);
  const borde = malla(new TorusGeometry(RADIO + 0.025, 0.007, 20, 120), hule, 0, 0, 0.026);
  const fondo = malla(new CircleGeometry(RADIO, 96), vidrio, 0, 0, -0.004);
  const brillo = new Mesh(new CircleGeometry(RADIO * 0.98, 96), new MeshBasicMaterial({ map: halo(0.5, 0.3), transparent: true, depthWrite: false, blending: AdditiveBlending }));
  brillo.position.z = 0.0005;
  ventana.add(cazo, bisel, borde, fondo, brillo);
  const MARCAS = 48;
  const marcas = new InstancedMesh(new BoxGeometry(0.0034, 0.0125, 0.003), new MeshBasicMaterial({ color: 0xffffff }), MARCAS);
  const molde = new Object3D();
  for (let i = 0; i < MARCAS; i++) {
    const t = Math.PI / 2 - (i / MARCAS) * Math.PI * 2;
    molde.position.set(Math.cos(t) * RADIO * 0.9, Math.sin(t) * RADIO * 0.9, 0.012);
    molde.rotation.z = t - Math.PI / 2;
    molde.updateMatrix();
    marcas.setMatrixAt(i, molde.matrix);
    marcas.setColorAt(i, new Color(0x222226));
  }
  ventana.add(marcas);
  const ruedaA = engrane(0.066, 26, 5, 0.004);
  ruedaA.position.set(-0.052, -0.05, 0.006);
  const ruedaB = engrane(0.043, 17, 4, 0.004);
  ruedaB.position.set(0.053, -0.026, 0.006);
  const ruedaC = engrane(0.05, 20, 5, 0.004);
  ruedaC.position.set(0.02, 0.064, 0.005);
  const volante = new Group();
  volante.position.z = 0.02;
  const aroV = malla(new TorusGeometry(0.106, 0.0052, 18, 110), acero);
  volante.add(aroV);
  for (let i = 0; i < 3; i++) {
    const rayo = malla(new RoundedBoxGeometry(0.0075, 0.1, 0.005, 3, 0.002), acero);
    const t = (i / 3) * Math.PI * 2;
    rayo.position.set(Math.sin(t) * 0.055, Math.cos(t) * 0.055, 0);
    rayo.rotation.z = -t;
    volante.add(rayo);
  }
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    volante.add(malla(new CylinderGeometry(0.0034, 0.0034, 0.01, 14), metal, Math.cos(t) * 0.113, Math.sin(t) * 0.113, 0, 0, 0, t - Math.PI / 2));
  }
  volante.children.forEach((m) => { m.castShadow = false; });
  const vuelta = [];
  for (let i = 0; i <= 420; i++) {
    const t = (i / 420) * Math.PI * 2 * 5.5;
    const q = 0.017 + (0.05 * i) / 420;
    vuelta.push(new Vector3(Math.cos(t) * q, Math.sin(t) * q, 0));
  }
  const espiral = new Mesh(new TubeGeometry(new CatmullRomCurve3(vuelta), 520, 0.0011, 5), luz);
  espiral.position.z = 0.026;
  const eje = malla(new CylinderGeometry(0.0145, 0.0165, 0.02, 40), acero, 0, 0, 0.028, Math.PI / 2);
  const rubi = malla(new SphereGeometry(0.0085, 24, 16), rosa, 0, 0, 0.038);
  const cristal = malla(new SphereGeometry(0.36, 64, 24, 0, Math.PI * 2, 0, 0.455), new MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0.25, depthWrite: false }), 0, 0, -0.283, Math.PI / 2);
  [eje, rubi, cristal].forEach((m) => { m.castShadow = false; });
  ventana.add(ruedaA, ruedaB, ruedaC, volante, espiral, eje, rubi, cristal);
  const aura = new Sprite(new SpriteMaterial({ map: halo(0.2, 0.12), transparent: true, depthWrite: false, blending: AdditiveBlending }));
  aura.position.z = 0.09;
  aura.scale.setScalar(0.95);
  const foco = new PointLight(0xe6f1ff, 0.6, 1.7, 1.6);
  foco.position.z = 0.24;
  ventana.add(aura, foco);

  const TEMPORADAS = [["navidad", 1201, 1231], ["navidad", 101, 106], ["cumple", 201, 201], ["primavera", 320, 620]];
  const hoy = new Date();
  const dia = (hoy.getMonth() + 1) * 100 + hoy.getDate();
  const pedida = new URLSearchParams(location.search).get("temporada");
  const temporada = pedida || (TEMPORADAS.find((t) => dia >= t[1] && dia <= t[2]) || [""])[0];
  const rayas = (a, b, giros, inclina) => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    g.fillStyle = a;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = b;
    if (inclina) for (let i = -64; i < 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 14, 0); g.lineTo(i + 78, 64); g.lineTo(i + 64, 64); g.fill(); }
    else g.fillRect(0, 0, 26, 64);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...giros);
    return t;
  };
  const vahos = [];
  if (temporada === "navidad") {
    const lana = (n) => new MeshStandardMaterial({ map: rayas("#c8006e", "#a8005c", [n, 1]), roughness: 0.96, metalness: 0, envMapIntensity: 0.35 });
    const vuelta1 = malla(new TorusGeometry(0.128, 0.05, 20, 72), lana(26), 0, 0.925, -0.005, Math.PI / 2 + 0.16);
    const vuelta2 = malla(new TorusGeometry(0.142, 0.046, 20, 72), lana(28), 0.004, 0.865, 0.006, Math.PI / 2 + 0.24, 0.07);
    const nudo = malla(new SphereGeometry(0.06, 24, 18), lana(6), 0.085, 0.858, 0.15);
    nudo.scale.set(1, 1.05, 0.75);
    const cae = new Group();
    cae.scale.z = 0.36;
    const hilo = (xs) => new TubeGeometry(new CatmullRomCurve3(xs.map((q) => new Vector3(q[0], q[1], q[2] / 0.36))), 40, 0.055, 16);
    cae.add(malla(hilo([[0.09, 0.86, 0.165], [0.135, 0.76, 0.186], [0.165, 0.62, 0.2], [0.172, 0.47, 0.196], [0.168, 0.36, 0.182]]), lana(16)));
    cae.add(malla(hilo([[0.08, 0.86, 0.17], [0.09, 0.78, 0.205], [0.112, 0.7, 0.216], [0.122, 0.62, 0.214]]), lana(10)));
    cuerpo.add(vuelta1, vuelta2, nudo, cae);
    const santa = new Group();
    santa.position.set(0, 0.352, -0.032);
    santa.rotation.set(-0.1, 0, -0.07);
    santa.scale.z = 1.18;
    const tela = new ConeGeometry(0.158, 0.36, 56, 22, true).translate(0, 0.18, 0);
    const pt = tela.attributes.position;
    for (let i = 0; i < pt.count; i++) {
      const u = pt.getY(i) / 0.36;
      pt.setXYZ(i, pt.getX(i) * (1 + 0.3 * u) + u * u * 0.17, pt.getY(i) - u * u * u * 0.15, pt.getZ(i) * (1 + 0.3 * u));
    }
    tela.computeVertexNormals();
    const felpa = new MeshStandardMaterial({ color: 0xf6f6f8, roughness: 1, metalness: 0 });
    const manta = new MeshStandardMaterial({ color: 0xc8006e, roughness: 0.92, metalness: 0, envMapIntensity: 0.4, side: 2 });
    santa.add(malla(tela, manta), malla(new TorusGeometry(0.157, 0.032, 18, 64), felpa, 0, 0.004, 0, Math.PI / 2), malla(new SphereGeometry(0.044, 24, 18), felpa, 0.178, 0.205, 0));
    cabeza.add(santa);
    for (let i = 0; i < 4; i++) {
      const v = new Sprite(new SpriteMaterial({ map: halo(0.5, 0.22), color: 0xdfe6ee, transparent: true, depthWrite: false, opacity: 0 }));
      v.userData.fase = i / 4;
      cabeza.add(v);
      vahos.push(v);
    }
  } else if (temporada === "cumple") {
    const gorro = new Group();
    gorro.position.set(0.028, 0.42, -0.03);
    gorro.rotation.z = -0.16;
    gorro.add(malla(new ConeGeometry(0.105, 0.27, 48, 1, true), new MeshStandardMaterial({ map: rayas("#f4f4f6", "#c8006e", [3, 1.4], true), roughness: 0.7, side: 2 }), 0, 0.135, 0));
    gorro.add(malla(new SphereGeometry(0.03, 24, 16), new MeshStandardMaterial({ color: 0xc8006e, roughness: 0.95 }), 0, 0.275, 0));
    cabeza.add(gorro);
  } else if (temporada === "primavera") {
    const flor = new Group();
    flor.position.set(0.15, 0.3, 0.05);
    flor.rotation.set(-0.1, 0.75, 0);
    const petalo = new MeshStandardMaterial({ color: 0xf2a6cd, roughness: 0.75, metalness: 0 });
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * Math.PI * 2;
      const p = malla(new SphereGeometry(0.03, 20, 14), petalo, Math.cos(t) * 0.04, Math.sin(t) * 0.04, 0, 0, 0, t);
      p.scale.set(1.1, 0.72, 0.35);
      flor.add(p);
    }
    flor.add(malla(new SphereGeometry(0.02, 20, 14), new MeshStandardMaterial({ color: 0xf5c542, roughness: 0.8 }), 0, 0, 0.008));
    cabeza.add(flor);
  }
  pieza(cuerpo, [parte("pelvis", casco), parte("abdomen", casco)]);
  const piernas = [-1, 1].map((l) => {
    const cadera = new Group();
    cadera.position.set(l * 0.138, -0.64 + TALLE, 0);
    cuerpo.add(cadera);
    pieza(cadera, [parte("muslo", casco, l), parte("musloin", piel, l)]);
    const rodilla = new Group();
    rodilla.position.y = -0.92;
    cadera.add(rodilla);
    pieza(rodilla, [parte("espinilla", casco, l), parte("espinillain", piel, l)]);
    const tobillo = new Group();
    tobillo.position.y = -0.86;
    rodilla.add(tobillo);
    pieza(tobillo, [parte("pie", casco2, l), parte("suela", piel, l)]);
    return { cadera, rodilla, tobillo, l };
  });

  const brazos = [-1, 1].map((l) => {
    const hombro = new Group();
    hombro.position.set(l * HOMBRO, 0.675, -0.008);
    cuerpo.add(hombro);
    pieza(hombro, [parte("hombro", casco, l)]);
    pieza(hombro, [parte("brazo", casco, l), parte("brazoin", piel, l)]);
    const codo = new Group();
    codo.position.y = -0.64;
    hombro.add(codo);
    pieza(codo, [parte("antebrazo", casco, l), parte("antebrazoin", piel, l)]);
    const mano = new Group();
    mano.position.y = -0.55;
    mano.rotation.y = l * -0.35;
    codo.add(mano);
    pieza(mano, [parte("mano", casco2, l)]);
    const punta = new Object3D();
    punta.position.y = -0.27;
    mano.add(punta);
    return { hombro, codo, mano, punta, l };
  });

  function pantallita(ancho, alto) {
    const c = document.createElement("canvas");
    c.width = ancho;
    c.height = alto;
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return { c, g: c.getContext("2d"), t };
  }
  const compu = new Group();
  compu.position.set(0, 0.02, 0.62);
  compu.scale.setScalar(0.82);
  cuerpo.add(compu);
  const codigo = pantallita(320, 210);
  const tapa = new Group();
  tapa.position.set(0, 0.012, 0.19);
  const respaldo = malla(new RoundedBoxGeometry(0.6, 0.4, 0.014, 4, 0.006), plastico, 0, 0.2, 0);
  const vista = new Mesh(new PlaneGeometry(0.565, 0.365), new MeshBasicMaterial({ map: codigo.t, toneMapped: false }));
  vista.position.set(0, 0.2, -0.0085);
  vista.rotation.y = Math.PI;
  const sello = new Mesh(new CircleGeometry(0.02, 32), luz);
  sello.position.set(0, 0.21, 0.0085);
  tapa.add(respaldo, vista, sello);
  compu.add(malla(new RoundedBoxGeometry(0.6, 0.018, 0.38, 4, 0.008), plastico), malla(new RoundedBoxGeometry(0.52, 0.004, 0.17, 2, 0.002), hule, 0, 0.011, 0.05), tapa);
  const fono = new Group();
  const llamada = pantallita(150, 310);
  const cristalF = new Mesh(new PlaneGeometry(0.168, 0.352), new MeshBasicMaterial({ map: llamada.t, toneMapped: false }));
  cristalF.position.z = 0.0105;
  fono.add(malla(new RoundedBoxGeometry(0.185, 0.37, 0.018, 6, 0.008), hule), cristalF);
  brazos[1].codo.add(fono);
  fono.position.set(0, -0.69, -0.09);
  const sombra = new Mesh(new CircleGeometry(0.85, 48), new MeshBasicMaterial({ map: halo(0.9, 0.35), color: 0x000000, transparent: true, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = PISO + 0.004;
  escena.add(sombra);
  let trazada = -1;
  function dibujos(s) {
    const n = Math.floor(s * 7);
    const clave = n + (actual.ext > 0.02 ? 0.25 : 0) + (actual.tel > 0.02 ? 0.5 : 0);
    if (clave === trazada) return;
    trazada = clave;
    if (actual.ext > 0.02) {
      const { g, t } = codigo;
      g.fillStyle = "#0d0e11";
      g.fillRect(0, 0, 320, 210);
      for (let i = 0; i < 9; i++) {
        const f = i + Math.floor(n / 9);
        const largo = 60 + (Math.abs(Math.sin(f * 12.9)) * 190);
        const hecho = i === 8 ? largo * ((n % 9) / 9) : largo;
        g.fillStyle = f % 11 === 3 ? "#ff4f9f" : f % 3 ? "#8d95a3" : "#eef3fa";
        g.fillRect(18 + (f % 4) * 14, 18 + i * 20, hecho, 7);
      }
      t.needsUpdate = true;
    }
    if (actual.tel > 0.02) {
      const { g, t } = llamada;
      g.fillStyle = "#0d0e11";
      g.fillRect(0, 0, 150, 310);
      const o = (n % 10) / 10;
      g.strokeStyle = `rgba(238,243,250,${1 - o})`;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(75, 120, 26 + o * 34, 0, 6.2832);
      g.stroke();
      g.fillStyle = "#eef3fa";
      g.beginPath();
      g.arc(75, 120, 25, 0, 6.2832);
      g.fill();
      g.fillStyle = "#0d0e11";
      g.beginPath();
      g.arc(75, 120, 7, 0, 6.2832);
      g.fill();
      g.fillStyle = "#ff4f9f";
      g.beginPath();
      g.roundRect(35, 232, 80, 34, 17);
      g.fill();
      t.needsUpdate = true;
    }
  }

  escena.updateMatrixWorld(true);
  const centro = new Vector3(0, CORAZON, 0.1);
  const mitad = new Vector3();
  const trizas = trozos.map((g, i) => {
    new Box3().setFromObject(g).getCenter(mitad).sub(centro);
    mitad.y = Math.max(-1.9, mitad.y);
    const n = Math.abs(Math.sin((i + 1) * 78.233) * 43758.5453) % 1;
    const m = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;
    const rumbo = new Vector3(mitad.x * 1.5 + (n - 0.5) * 0.9, mitad.y * 1.25 + (m - 0.5) * 0.7, (n * m - 0.2) * 1.8);
    return { g, rumbo, gx: (n - 0.5) * 5, gy: (m - 0.5) * 6, gz: (n - m) * 4 };
  });
  const CHISPAS = 130;
  const chispas = new InstancedMesh(new SphereGeometry(0.03, 18, 14), new MeshStandardMaterial({ color: 0xffffff, roughness: 0.09, metalness: 1 }), CHISPAS);
  const vuelos = [];
  for (let i = 0; i < CHISPAS; i++) {
    const a = Math.abs(Math.sin((i + 1) * 91.7) * 9973) % 1;
    const b = Math.abs(Math.sin((i + 1) * 47.3) * 7919) % 1;
    const t = a * Math.PI * 2;
    vuelos.push({ x: Math.cos(t) * (0.5 + b * 2.4), y: Math.sin(t) * (0.5 + b * 2), z: (a - 0.3) * 1.8, e: 0.35 + b * 1.1, g: a * 12 });
    chispas.setColorAt(i, new Color(i === 7 ? 0xff2f92 : 0xe3e6ea));
  }
  chispas.frustumCulled = false;
  chispas.visible = false;
  cuerpo.add(chispas);

  const CARAS = {
    neutro: { izq: 1, w: 2.6, g: 3, c: -0.5, t: 0.15, y: 0, mw: 2, mc: 0, mg: 0.1, r: 226, v: 240, a: 255 },
    feliz: { izq: 1, w: 3.4, g: 2.8, c: -3, t: 0.2, y: 0, mw: 5, mc: 2.6, mg: 1.7, r: 240, v: 248, a: 255 },
    triste: { izq: 1, w: 2.8, g: 1.6, c: 0, t: -0.4, y: 1.4, mw: 2, mc: 0, mg: 0.1, r: 150, v: 176, a: 214 },
    enojado: { izq: 1, w: 3, g: 2.8, c: 0, t: 2.3, y: 0, mw: 4, mc: -1.3, mg: 1.7, r: 255, v: 79, a: 159 },
    sorpresa: { izq: 1, w: 1.2, g: 4.8, c: 0, t: 0, y: -0.4, mw: 1.5, mc: 0, mg: 2.4, r: 240, v: 248, a: 255 },
    guino: { izq: 1, w: 2.9, g: 2.9, c: 0, t: 0.4, y: 0, mw: 4.4, mc: 2, mg: 1.7, r: 240, v: 248, a: 255 },
    roto: { izq: 1, w: 2.4, g: 1.2, c: 0, t: 0, y: 0, mw: 2, mc: 0, mg: 0.1, r: 226, v: 240, a: 255 },
    monje: { izq: 1, w: 3, g: 1.7, c: 3, t: 0, y: 0.6, mw: 2.4, mc: 1, mg: 1.2, r: 236, v: 244, a: 255 },
    atento: { izq: 1, w: 2.8, g: 3, c: 0, t: 0.3, y: 0, mw: 2, mc: 0, mg: 0.1, r: 226, v: 240, a: 255 }
  };
  const COLS = 30;
  const FILAS = 36;
  const LED = 16;
  const PENA = [".XX...XX.", "XXXX.XXXX", "XXX.XXXXX", "XXXX.XXXX", ".XX.XXXX.", "..XX.XX..", "...X.X...", "....X...."];
  const boceto = document.createElement("canvas");
  boceto.width = COLS;
  boceto.height = FILAS;
  const lapiz = boceto.getContext("2d", { willReadFrequently: true });
  const cara = Object.assign({}, CARAS.neutro);
  const peso = { feliz: 0, triste: 0, enojado: 0, sorpresa: 0, guino: 0, atento: 0 };
  let apunta = null, dedo = 0, ladoDedo = -1, anguloDedo = 0, caida = 0, ladoCaida = 1, paso = 0, marchaK = 0, antesX = null, manoX = 0, manoY = 0, manoF = 0, inicio = 0, pulso = 0, humor = "", arrebato = "", hasta = 0, pintada = "", estallo = 0;
  const ESPERA = 12000;
  let vida = performance.now(), medita = false, zen = 0, soplo = 0;
  const loto = (l) => {
    const muslo = new Vector3(l * 0.8, -0.16, 0.62).normalize();
    const pierna = new Vector3(-l * 0.95, l > 0 ? -0.02 : -0.2, l > 0 ? 0.2 : -0.08).normalize();
    const y = muslo.clone().negate();
    const z = pierna.clone().addScaledVector(muslo, -pierna.dot(muslo)).normalize().negate();
    const x = new Vector3().crossVectors(y, z);
    return { giro: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z)), dobla: Math.acos(muslo.dot(pierna)) };
  };
  const LOTO = { "-1": loto(-1), 1: loto(1) };
  function despierta() {
    vida = performance.now();
    if (!medita) return;
    medita = false;
    suya = 0;
    if (frase === (voces.monje || [])[0]) frase = "";
    sentir("sorpresa", 900);
  }
  function sentir(cual, dura = 2300) {
    if (!cual) return;
    arrebato = cual;
    hasta = performance.now() + dura;
    pulso = Math.max(pulso, 0.6);
    mover();
  }
  const voces = JSON.parse(host.dataset.voz || "{}");
  if (temporada === "navidad" && voces.fiesta) voces.contacto = [voces.fiesta];
  const globo = document.createElement("p");
  globo.className = "voz";
  const quien = document.createElement("b");
  const dicho = document.createElement("span");
  quien.textContent = voces.nombre || "";
  globo.append(quien, dicho);
  host.appendChild(globo);
  const turno = {};
  const dichas = new Set();
  let escrita = "", frase = "", desde = 0, seccion = "", estable = 0, fija = "", letrero = null, bajada = 0, sitio = 0, medido = 0, textos = [];
  function decir(cual) {
    const lista = voces[cual];
    if (!lista) return;
    turno[cual] = turno[cual] === undefined ? 0 : (turno[cual] + 1) % lista.length;
    frase = lista[turno[cual]];
    bajada = scrollY;
    desde = performance.now();
    mover();
  }
  const habla = (navigator.language || "").slice(0, 2).toLowerCase();
  let oferta = (voces.ofrece || {})[habla];
  try { if (localStorage.getItem("ofrecido")) oferta = null; } catch (e) { oferta = null; }
  const cine = document.querySelector(".revista .ver-trailer");
  let invita = Boolean(cine && voces.trailer);
  try { if (localStorage.getItem("invitado")) invita = false; } catch (e) { invita = Boolean(invita); }
  function invitado() {
    invita = false;
    try { localStorage.setItem("invitado", "1"); } catch (e) { invita = false; }
  }
  if (cine) cine.addEventListener("click", invitado);
  const OPCIONES = 14000;
  const deTemporada = (voces.temporada || {})[temporada];
  if (deTemporada && voces.cosquillas) voces.cosquillas = [...voces.cosquillas, deTemporada];
  const opciones = () => frase === (voces.cabeza || [])[0];
  let suya = 0, risa = 0, risaK = 0, faltas = 0, falta = 0, fuga = 0, fuera = 0, regresa = false, baile = 0, compas = -1, bailaK = 0;
  const PULSO = 460;
  const COREO = [
    [[-0.2, 2.5, -0.2, 0.2], [0.3, 0.72, -0.3, -1.7]],
    [[0.3, 0.72, -0.3, -1.7], [-0.2, 2.5, -0.2, 0.2]],
    [[0.3, 0.72, -0.3, -1.7], [0.3, 0.72, -0.3, -1.7]],
    [[0.3, 0.72, -0.3, -1.7], [0.3, 0.72, -0.3, -1.7]],
    [[-0.9, 0.2, -1.5, 0], [0.5, 0.2, -1.5, 0]],
    [[0.5, 0.2, -1.5, 0], [-0.9, 0.2, -1.5, 0]],
    [[-0.2, 1.5, -0.1, 1.4], [-0.2, 1.5, -0.1, 1.4]],
    [[-0.2, 2.5, -0.2, 0.3], [-0.2, 2.5, -0.2, 0.3]]
  ];
  function aparte(cual) {
    decir(cual);
    suya = performance.now() + 4200;
  }
  function pronuncia(texto) {
    if (!texto) return;
    frase = texto;
    bajada = scrollY;
    desde = performance.now();
    mover();
  }
  const LEIBLE = "h1 .atras, h1 .frente, h2 .atras, h2 .frente, h2, h3, p, li a, dt, dd, summary, .label, .btn, .actions a, .lado a, .guia, .top, .pasos li";
  function leerTextos(ahora) {
    if (ahora - medido < 160) return;
    medido = ahora;
    textos = [];
    const r = document.createRange();
    document.querySelectorAll(LEIBLE).forEach((e) => {
      if (host.contains(e) || (!chico && e.closest("details") && !e.matches("summary"))) return;
      const q = e.getBoundingClientRect();
      if (q.bottom < 0 || q.top > h || !q.width) return;
      if (e.matches(".btn, .guia, .top, .pasos li")) { textos.push(q); return; }
      r.selectNodeContents(e);
      Array.from(r.getClientRects()).forEach((c) => {
        const m = c.height > 60 ? c.height * 0.15 : 0;
        textos.push({ left: c.left, right: c.right, top: c.top + m, bottom: c.bottom - m });
      });
    });
  }
  function libre(x, y) {
    const a = globo.offsetWidth, b = globo.offsetHeight;
    return x >= 8 && y >= 8 && x + a <= w - 8 && y + b <= h - 8 && !textos.some((q) => q.left < x + a + 8 && q.right > x - 8 && q.top < y + b + 6 && q.bottom > y - 6);
  }
  const SINGULAR = 6200;
  let singular = 0, vacio = 0, hubo = false, pozo = false, consuma = false, sostiene = 0, espera = 0, flotaba = 0, contada = null;
  function singularidad() {
    if (singular || quieto.matches) return;
    singular = performance.now();
    hubo = true;
    arrebato = "";
    apunta = null;
  }
  let sinSitio = 0;
  const abierta = () => (chico || interno ? null : document.querySelector(".faq details[open]"));
  function hablar(ahora, clave) {
    const duda = clave === "dos" ? abierta() : null;
    const responde = duda ? duda.querySelector("summary").dataset.dice : "";
    if (clave !== seccion) {
      seccion = clave;
      estable = ahora;
      if (!chico && !interno) frase = "";
      const q = paginas.find((p) => p.clave === clave);
      letrero = q && clave !== "portada" ? q.s.querySelector(".atras") : null;
    }
    if (chico && clave && clave !== "portada" && dichas.has(clave) && fija !== clave) { fija = clave; frase = voces[clave][0]; desde = ahora; }
    if (clave && (chico || clave !== "como") && !dichas.has(clave) && ahora - estable > (chico ? 120 : 650) && ahora - inicio > 2500) {
      dichas.add(clave);
      fija = clave;
      if (clave === "portada") acto = ahora;
      if (oferta && (!paginas.length || clave === paginas[0].clave)) {
        pronuncia(oferta[0]);
        try { localStorage.setItem("ofrecido", "1"); } catch (e) { oferta = oferta || null; }
      } else decir(clave === "portada" && chico ? "movil" : clave);
    }
    if (!chico && !interno && clave !== "como" && Math.abs(scrollY - bajada) > (clave === "portada" ? 60 : h * 0.32)) frase = "";
    if (clave === "como" && !chico && ahora - estable > 450) {
      const r = metodo.s.getBoundingClientRect();
      const n = Math.max(0, Math.min(pasos.length - 1, Math.floor((-r.top / Math.max(1, r.height - h)) * pasos.length)));
      if (n !== etapa || (frase !== pasos[n].dataset.paso && ahora > suya)) {
        etapa = n;
        pasos.forEach((p, i) => { p.classList.toggle("activa", i === n); p.classList.toggle("hecho", i < n); });
        pronuncia(pasos[n].dataset.paso);
      }
    }
    if (invita && clave === "portada" && dichas.has(clave) && !medita && ahora > suya && ahora - desde > 3400 + frase.length * 70 + (frase.includes("[[") ? 3900 : 0)) {
      invitado();
      vida = ahora;
      pronuncia(voces.trailer[0]);
    }
    if (globo.matches(":hover")) desde = Math.max(desde, ahora - 1200);
    if (clave && (chico ? clave !== "portada" && fija === clave : clave === "contacto") && dichas.has(clave) && frase !== voces[clave][0] && ahora - desde > (opciones() ? OPCIONES : frase.includes("[[") ? 8000 : 5000)) pronuncia(voces[clave][0]);
    if (responde && frase !== responde && (!frase || ahora - desde > (opciones() ? OPCIONES : 2600 + frase.length * 70))) pronuncia(responde);
    const lleva = ahora - desde;
    const llegando = clave === "como" && !chico && metodo.s.getBoundingClientRect().top > h * 0.24;
    const vive = frase && fuera < 0.02 && !llegando && !(duda && duda.classList.contains("junto") && frase === responde) && ((responde && frase === responde) || ((clave === "como" || clave === "contacto") && !chico) || (chico && clave !== "portada" ? Boolean(clave) && fija === clave : lleva < (opciones() ? OPCIONES : frase.includes("[[") ? 6500 : 2600) + frase.length * 70));
    host.toggleAttribute("data-metodo", clave === "como" && !chico);
    host.toggleAttribute("data-dos", clave === "dos" && !chico);
    if (chico) host.toggleAttribute("data-hero", clave === "portada");
    else host.removeAttribute("data-hero");
    if (chico || interno || !vive || actual.op <= 0.8) globo.classList.toggle("dice", Boolean(vive && actual.op > 0.8));
    if (!vive) return;
    if (escrita !== frase) {
      escrita = frase;
      globo.classList.toggle("opciones", opciones());
      dicho.replaceChildren(...frase.slice(frase.indexOf("|") + 1).split(/\[\[|\]\]/).map((t, i) => {
        if (i % 2 === 0) return document.createTextNode(t);
        const a = document.createElement("a");
        if (oferta && frase === oferta[0]) { a.href = oferta[1]; a.className = "idioma"; }
        else { a.href = voces.agendar; a.target = "_blank"; }
        a.rel = "noopener";
        a.tabIndex = -1;
        const [nombre, salida] = t.split("#");
        if (salida === "trailer") {
          a.href = cine.href;
          a.removeAttribute("target");
          a.className = "idioma";
          a.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); cine.click(); });
        } else if (salida) { a.href = voces.salidas[salida]; a.removeAttribute("target"); a.className = "idioma"; }
        a.textContent = nombre;
        return a;
      }));
    }
    const lado = actual.px < w * 0.4 ? 1 : -1;
    const lejos = actual.pa * (flotaba * 0.11 + entre(0.145, 0.075, actual.foc)) + (chico ? 2 : 12) + (chico && clave === "contacto" && lado > 0 ? actual.pa * 0.12 * (1 - zen) : 0) + (chico ? actual.pa * 0.09 * zen : 0);
    const x = interno ? Math.min(w - 12 - globo.offsetWidth, actual.px - globo.offsetWidth / 2) : lado > 0 ? actual.px + lejos : Math.max(10, actual.px - lejos - globo.offsetWidth);
    let y = interno ? actual.py - globo.offsetHeight - 12 : actual.py + actual.pa * entre(chico || clave === "portada" ? 0.16 : 0, 0.05, actual.foc);
    const t = letrero && !chico && letrero.getBoundingClientRect();
    if (t && x < t.right + 12 && x + globo.offsetWidth > t.left && y < t.bottom + 8) y = t.bottom + 8;
    const abajo = clave === "dos" && !chico;
    const xd = actual.px + actual.pa * 0.09 + 8;
    if (chico && opciones()) y = Math.min(y, actual.py + actual.pa + 6 - globo.offsetHeight);
    let gx = abajo ? xd : x;
    let gy = abajo ? actual.py + actual.pa * 0.03 - globo.offsetHeight : y;
    if (!chico && !interno) {
      leerTextos(ahora);
      const lados = [gx, abajo ? actual.px + 20 : actual.px + lejos, actual.px - lejos - globo.offsetWidth];
      const pruebas = [];
      (abajo ? [0, 12, -12, 24, -24, 36, -36, 50, -50, 66, -66, 84, -84, 104, -104, 130, -130, -160, -190] : [0, 14, 28, 44, 64, 90, 120, 160, 210, 270, -30]).forEach((d) => lados.forEach((u) => pruebas.push([u, gy + d])));
      let cual = pruebas[sitio] && libre(...pruebas[sitio]) ? sitio : pruebas.findIndex((p) => libre(...p));
      if (sitio && libre(...pruebas[0])) cual = 0;
      globo.classList.toggle("dice", cual >= 0 && actual.op > 0.8);
      if (cual >= 0) sinSitio = 0;
      else if (!sinSitio) sinSitio = ahora;
      else if (duda && frase === responde && ahora - sinSitio > 350) duda.classList.add("junto");
      if (cual < 0) return;
      sitio = cual;
      [gx, gy] = pruebas[cual];
    }
    globo.style.transform = `translate(${gx.toFixed(1)}px, ${(gy - oy).toFixed(1)}px)`;
  }
  function rostro(cual, dt, s) {
    const meta = CARAS[cual] || CARAS.neutro;
    const k = parado() ? 1 : 1 - Math.exp(-dt / 70);
    Object.keys(cara).forEach((c) => { cara[c] += (meta[c] - cara[c]) * k; });
    const fase = s % 4.6;
    const parpado = parado() || fase > 0.16 ? 1 : Math.abs(fase / 0.08 - 1);
    const firma = Object.values(cara).map((v) => v.toFixed(1)).join() + parpado.toFixed(1) + cual + vacio.toFixed(2);
    if (firma === pintada) return;
    pintada = firma;
    lapiz.clearRect(0, 0, COLS, FILAS);
    lapiz.strokeStyle = lapiz.fillStyle = "#fff";
    lapiz.lineCap = "round";
    if (vacio) {
      const abre = curva(limite((vacio - 0.16) / 0.5));
      const cierra = limite((vacio - 0.86) / 0.1);
      if (vacio > 0.96) lapiz.fillRect(0, 0, COLS, FILAS);
      else {
        lapiz.lineWidth = 1.3;
        lapiz.beginPath();
        lapiz.arc(15, 18, Math.max(0.6, 10.5 * abre * (1 - cierra)), s * 2.4, s * 2.4 + 5.2 + abre);
        lapiz.stroke();
        lapiz.fillRect(14, 17, 2, 2);
      }
    } else [-1, 1].forEach((l) => {
      if (cual === "roto") {
        PENA.forEach((linea, y) => linea.split("").forEach((p, x) => { if (p === "X") lapiz.fillRect(15 + l * 6.5 - 4.5 + x, 11 + y, 1, 1); }));
        return;
      }
      const redondo = cual === "guino" && l > 0;
      const ancho = redondo ? 1.2 : cara.w;
      lapiz.lineWidth = (redondo ? 3.6 : cara.g) * Math.max(0.35, parpado);
      const x = 15 + l * 6;
      const y = 14.5 + cara.y;
      lapiz.beginPath();
      lapiz.moveTo(x - ancho, y + l * cara.t);
      lapiz.quadraticCurveTo(x, y + cara.c, x + ancho, y - l * cara.t);
      lapiz.stroke();
    });
    if (!vacio && cara.mg > 0.35) {
    lapiz.lineWidth = cara.mg;
    lapiz.beginPath();
    lapiz.moveTo(15 - cara.mw, 24.5 - cara.mc * 0.3);
    lapiz.quadraticCurveTo(15, 24.5 + cara.mc, 15 + cara.mw, 24.5 - cara.mc * 0.3);
    lapiz.stroke();
    }
    const puntos = lapiz.getImageData(0, 0, COLS, FILAS).data;
    tinta.clearRect(0, 0, cinta.width, cinta.height);
    const color = `rgb(${cara.r | 0},${cara.v | 0},${cara.a | 0})`;
    tinta.fillStyle = color;
    for (let i = 0; i < COLS * FILAS; i++) {
      const brillo = puntos[i * 4 + 3] / 255;
      const vivo = brillo > 0.3;
      tinta.globalAlpha = vivo ? Math.min(1, 0.45 + brillo * 0.7) : 0.07;
      if (vivo) {
        tinta.globalAlpha *= 0.4;
        tinta.fillRect((i % COLS) * LED, Math.floor(i / COLS) * LED, LED, LED);
        tinta.globalAlpha = 1;
      }
      tinta.beginPath();
      tinta.arc(((i % COLS) + 0.5) * LED, (Math.floor(i / COLS) + 0.5) * LED, vivo ? 7.6 : 3.4, 0, 6.2832);
      tinta.fill();
    }
    tinta.globalAlpha = 1;
    imagen.needsUpdate = true;
  }

  const POSES = {
    portada: { x: 0.5, alto: 0.66, yaw: -0.3, cab: 0.14, pit: 0.02, ext: 0, tel: 0, fin: 0, foc: 0, izq: [0.04, -0.12, -0.2, 0.04], der: [-0.02, 0.12, -0.26, -0.04] },
    dos: { x: 0.5, alto: 0.56, yaw: -0.12, cab: 0.02, pit: 0.04, ext: 0, tel: 0, fin: 0.15, foc: 0, izq: [0.04, -0.12, -0.2, 0.04], der: [-0.02, 0.12, -0.26, -0.04] },
    laboratorio: { x: 0.86, alto: 0.6, yaw: -0.28, cab: -0.16, pit: 0.08, ext: 0, tel: 0, fin: 0.3, foc: 0, izq: [0.04, -0.12, -0.2, 0.04], der: [-0.02, 0.12, -0.26, -0.04] },
    automatizaciones: { x: 0.17, alto: 0.64, yaw: 0.62, cab: -0.1, pit: 0.26, ext: 0.6, tel: 0, fin: 0.6, foc: 0, izq: [-0.3, -0.06, -1.2, 0.22], der: [-0.3, 0.06, -1.2, -0.22] },
    como: { x: 0.84, alto: 0.64, yaw: -0.4, cab: 0.1, pit: 0.02, ext: 0, tel: 0, fin: 0.8, foc: 0, izq: [0.04, -0.12, -0.2, 0.04], der: [-0.02, 0.12, -0.26, -0.04] },
    contacto: { x: 0.83, alto: 0.64, yaw: -0.3, cab: 0.06, pit: 0.02, ext: 0, tel: 1, fin: 1, foc: 0, izq: [0.04, -0.14, -0.2, 0.04], der: [-0.5, 0.12, -1.75, -0.1] }
  };
  Object.values(POSES).forEach((p) => { p.suelo = 0.82; });
  const AVANCE = {
    automatizaciones: Object.assign({}, POSES.automatizaciones, { ext: 1 }),
    como: Object.assign({}, POSES.como, { alto: 1.12, x: 0.85, yaw: -0.1, foc: 1 })
  };
  const raiz = document.documentElement;
  const espejo = (s, p) => (p && s.classList.contains("derecha") && s.dataset.pose !== "automatizaciones" ? Object.assign({}, p, { x: 1 - p.x, yaw: -p.yaw, cab: -p.cab }, s.dataset.pose === "como" ? { foc: 0, suelo: 0.62, alto: Math.min(p.alto, 0.95) } : {}) : p);
  const paginas = Array.from(document.querySelectorAll("[data-pose]")).map((s) => ({ s, h: s.querySelector(".hueco"), pose: espejo(s, POSES[s.dataset.pose]), fin: espejo(s, AVANCE[s.dataset.pose]), clave: s.dataset.pose, partes: Array.from(s.querySelectorAll(".destacado, .cols > div, .lado")) })).filter((q) => q.pose);
  const metodo = paginas.find((q) => q.clave === "como");
  const pasos = metodo ? Array.from(metodo.s.querySelectorAll("[data-paso]")) : [];
  let etapa = -1;
  const interno = !paginas.length;
  const directo = document.documentElement.dataset.paso === "1" || Boolean(document.querySelector(".foto"));
  let cercana = "";
  const lienzo = render.domElement;
  const actual = {};
  const tono = new Color();
  const ira = new Color(1, 0.12, 0.42);
  const lugar = new Vector3();
  const encendida = new Color(0xffffff);
  const apagada = new Color(0x2a2a30);
  const limite = (v) => Math.max(0, Math.min(1, v));
  const curva = (v) => v * v * (3 - 2 * v);
  const entre = (a, b, k) => a + (b - a) * k;
  let viva = false, previo = 0, gesto = 0, mirax = 0, miray = 0, giro = 0, impulso = 0, toma = null, suelto = 0, acto = 0, consumido = 0, senal = 0, activa = null, sobre = null, senalado = null, metax = 0, metay = 0, w = 0, h = 0, chico = false, oy = 0, techo = 0, puesto = null, brilla = 1, encendidas = -1;

  function mezclar(a, b, k) {
    const o = {};
    Object.keys(a).forEach((c) => { o[c] = Array.isArray(a[c]) ? a[c].map((v, i) => entre(v, b[c][i], k)) : entre(a[c], b[c], k); });
    return o;
  }
  function escapa(m, ahora) {
    if (!fuga) return;
    const t = ahora - fuga;
    fuera = t < 1900 ? 0 : t < 3900 ? curva((t - 1900) / 2000) : t < 11500 ? 1 : 1 - curva(limite((t - 11500) / 2000));
    m.px = entre(m.px, w + m.pa * 0.4, fuera);
    if (t >= 13500) {
      fuga = 0;
      fuera = 0;
      faltas = 1;
      aparte("vuelta");
      sentir("atento", 1800);
    }
  }
  function meta() {
    if (interno) {
      const margen = (w - 880) / 2;
      const alto = Math.min(330, h * 0.46);
      return Object.assign({}, POSES.portada, { px: w - margen / 2, pa: alto, py: h - alto - 26, corte: h + 80, op: margen >= 130 ? 1 : 0 });
    }
    if (chico) {
      let mejor = paginas[0];
      let min = Infinity;
      paginas.forEach((q) => {
        const r = q.h.getBoundingClientRect();
        const d = Math.abs((r.top + r.bottom) / 2 - h / 2);
        if (d < min) { min = d; mejor = q; }
      });
      const r = mejor.h.getBoundingClientRect();
      const fondo = document.body.getBoundingClientRect().bottom - h;
      const quiere = Math.min((r.top + r.bottom - h) / 2, fondo);
      oy = host.getBoundingClientRect().top;
      if (Math.abs(quiere - oy) > 1) {
        techo += quiere - oy;
        host.style.top = techo.toFixed(1) + "px";
        oy = host.getBoundingClientRect().top;
      }
      if (puesto !== mejor) {
        puesto = mejor;
        actual.listo = false;
        antesX = null;
      }
      const m = Object.assign({}, mejor.pose);
      if (mejor.clave === "automatizaciones") m.ext = 1;
      const heroe = mejor.clave === "portada";
      cercana = r.top < h * 0.8 && r.bottom > h * 0.22 ? mejor.clave : "";
      m.px = r.left + r.width * (heroe ? 0.5 : mejor.clave === "dos" ? 0.66 : mejor.clave !== "automatizaciones" && mejor.s.classList.contains("derecha") ? 0.2 : 0.78);
      m.pa = r.height * 0.97;
      m.py = r.top + 4;
      m.corte = h + 80;
      m.op = r.bottom > -h * 0.4 && r.top < h * 1.4 ? 1 : 0;
      return m;
    }
    let m = paginas[0].pose;
    for (let i = 1; i < paginas.length; i++) {
      const t = paginas[i].s.getBoundingClientRect().top / h;
      const k = curva(limite(paginas[i].clave === "como" ? (0.74 - t) / 0.5 : (1 - t) / 0.62));
      if (k > 0) m = mezclar(m, paginas[i].pose, k);
      if (paginas[i].fin && t <= 0) {
        const alto = paginas[i].s.offsetHeight / h - 1;
        m = mezclar(m, paginas[i].fin, curva(limite(-t / Math.max(0.2, alto))));
      }
    }
    m = zen && m.alto > 0.66 ? mezclar(m, Object.assign({}, m, { alto: 0.66, suelo: 0.82, foc: 0 }), zen) : Object.assign({}, m);
    m.px = m.x * w;
    const base = Math.min(h, w * 0.72);
    m.pa = base * m.alto;
    m.py = entre(h * 0.965 - base * Math.min(m.alto, m.suelo), h * 0.5 - ((TOPE - CORAZON) * m.pa) / ALTO, m.foc);
    m.corte = h + 80;
    m.op = 1;
    return m;
  }
  function marco(e) {
    const q = e.getBoundingClientRect();
    return { x: q.left > actual.px ? q.left + 10 : q.right - Math.min(60, q.width * 0.2), y: (q.top + q.bottom) / 2 };
  }
  function cae(lado) {
    if (performance.now() - caida < 3400) return;
    caida = performance.now();
    ladoCaida = lado || (actual.px > w / 2 ? -1 : 1);
    impulso = 0;
    sentir("sorpresa", 1500);
    setTimeout(() => { sentir("guino", 1700); }, 2500);
  }
  function leer() {
    const q = paginas.reduce((a, b) => (b.s.getBoundingClientRect().top < h * 0.55 ? b : a), paginas[0]);
    let nueva = null;
    if (sobre && q.partes.includes(sobre)) nueva = sobre;
    else if (q.clave === "laboratorio") {
      let min = Infinity;
      q.partes.forEach((e) => {
        const c = e.getBoundingClientRect();
        const d = Math.abs((c.top + c.bottom) / 2 - h * 0.48) + (c.left - q.partes[0].getBoundingClientRect().left) * 0.12;
        if (d < min) { min = d; nueva = e; }
      });
    }
    if (nueva !== activa) {
      if (activa) activa.classList.remove("activa");
      if (nueva) nueva.classList.add("activa");
      activa = nueva;
    }
    senal = 0;
    if (activa && q.clave === "laboratorio") {
      const c = activa.getBoundingClientRect();
      senal = limite(((c.top + c.bottom) / 2 / h - 0.12) / 0.76);
    } 
    return q.clave;
  }
  function tema() {
    const o = oscuro.matches && document.documentElement.dataset.theme !== "light";
    render.toneMappingExposure = o ? 0.9 : 1;
    escena.environmentIntensity = o ? 0.85 : 1.15;
    llave.intensity = o ? 0.8 : 1.1;
    contra.intensity = o ? 1.6 : 0.8;
    brilla = o ? 1 : 0.42;
    [rostroPiel, ...pechos].forEach((c) => c.color.setHex(o ? 0xb9bec6 : 0xe3e6ea));
    casco.color.setHex(o ? 0xb9bec6 : 0xe3e6ea);
    casco2.color.setHex(o ? 0xa3a8b0 : 0xd2d6dc);
    piel.color.setHex(o ? 0x565a62 : 0x7d828a);
    sombra.material.opacity = o ? 0.75 : 0.3;
    hule.color.setHex(o ? 0x1b1b1f : 0x1d1d20);
  }
  function medir() {
    const alto = host.clientHeight;
    if (chico && w === host.clientWidth && actual.listo !== undefined && Math.abs(alto - h) < 130) return;
    w = host.clientWidth;
    h = alto;
    if (!w || !h) return;
    chico = raiz.clientWidth < 1001;
    if (!chico) {
      oy = techo = 0;
      puesto = null;
      host.style.top = "";
    }
    render.setPixelRatio(Math.min(devicePixelRatio || 1, chico ? 2 : 1.6));
    render.setSize(w, h, false);
    lienzo.style.height = chico ? h + "px" : "";
    camara.aspect = w / h;
    actual.listo = false;
    pedir();
  }
  function cuadro(ahora) {
    if (document.hidden) { viva = false; return; }
    if (!parado()) requestAnimationFrame(cuadro);
    const quieta = ahora - gesto > 700 && ahora - inicio > 2500;
    if (previo && ahora - previo < (quieta ? 30 : 12)) return;
    const dt = previo ? Math.min(60, ahora - previo) : 16;
    previo = ahora;
    if (!inicio) inicio = ahora - (directo ? 2300 : 0);
    const nace = parado() ? 1 : limite((ahora - inicio) / 2300);
    const pena = nace >= 1 && estallo ? limite((ahora - estallo) / 3600) : 1;
    const vuelo = nace < 1 ? nace : 1;
    const abre = nace >= 1 || vuelo >= 1 ? 0 : vuelo < 0.3 ? 1 - Math.pow(1 - vuelo / 0.3, 3) : 1 - curva(limite((vuelo - 0.36) / 0.64));
    const cuaja = nace < 1 ? limite(nace / 0.16) : 1;
    const ocio = !parado() && !toma && !singular && !baile && !fuga && nace >= 1 && ahora > hasta && ahora - caida > 3400;
    if (!medita && ocio && ahora - Math.max(vida, inicio + 2300) > ESPERA) {
      medita = true;
      soplo = ahora + 2600;
      if (voces.monje) {
        pronuncia(voces.monje[0]);
        suya = ahora + 7000;
      }
    }
    zen += ((medita ? 1 : 0) - zen) * (1 - Math.exp(-dt / (medita ? 620 : 210)));
    if (!medita && zen < 0.002) zen = 0;
    const m = meta();
    m.ext *= 1 - zen;
    m.tel *= 1 - zen;
    escapa(m, ahora);
    const clave = chico || interno ? "" : leer();
    actual.op = m.op;
    hablar(ahora, interno ? "interna" : chico ? cercana : clave);
    const q = parado() || !actual.listo ? 1 : 1 - Math.exp(-dt / 130);
    ["yaw", "cab", "pit", "ext", "tel", "fin", "foc"].forEach((c) => { actual[c] = actual.listo ? entre(actual[c], m[c], q) : m[c]; });
    ["izq", "der"].forEach((c) => { actual[c] = actual.listo ? actual[c].map((v, i) => entre(v, m[c][i], q)) : m[c].slice(); });
    const lento = parado() || !actual.listo ? 1 : chico ? 1 : q;
    ["px", "py", "pa"].forEach((c) => { actual[c] = actual.listo ? entre(actual[c], m[c], lento) : m[c]; });
    actual.listo = true;
    if (antesX === null) antesX = actual.px;
    const avance = actual.px - antesX;
    antesX = actual.px;
    lienzo.style.opacity = m.op.toFixed(3);
    host.style.setProperty("--corte", m.corte.toFixed(0) + "px");
    const cy = actual.py + ((TOPE - CORAZON) * actual.pa) / ALTO;
    host.centro = m.op > 0 && cy > 0 && cy < h ? { x: actual.px, y: cy } : null;
    if (m.op <= 0) return;

    const u = actual.pa / ALTO;
    const d = h / u / 2 / Math.tan((camara.fov * Math.PI) / 360);
    camara.position.set(0, -0.05, d);
    camara.lookAt(0, -0.3, 0);
    camara.near = Math.max(0.5, d - 4);
    camara.far = d + 9;
    if (!toma) {
      giro += impulso * dt;
      impulso *= Math.exp(-dt / 420);
      if (ahora - suelto > (Math.cos(actual.yaw + giro) < -0.2 && !baile ? 3200 : 900)) {
        const casa = Math.round(giro / (Math.PI * 2)) * Math.PI * 2;
        giro += (casa - giro) * (1 - Math.exp(-dt / 380));
      }
    }
    pulso *= Math.exp(-dt / 420);
    const hace = acto ? limite((ahora - acto) / 2000) : 1;
    const gestoK = hace < 1 ? Math.sin(Math.PI * Math.pow(hace, 0.7)) : 0;
    camara.setViewOffset(w, h, w / 2 - actual.px, h / 2 - 1.87 * u - actual.py + oy, w, h);

    trizas.forEach((t) => {
      t.g.position.set(t.rumbo.x * abre, t.rumbo.y * abre, t.rumbo.z * abre);
      t.g.rotation.set(t.gx * abre, t.gy * abre, t.gz * abre);
      t.g.scale.setScalar(Math.max(0.001, cuaja));
    });
    fluido.uT.value = parado() ? 1 : ahora / 1000;
    gotaCabeza.value = curva(limite(abre * 1.5));
    fluido.uGota.value = gotaCabeza.value;
    if (singular && ahora - singular >= SINGULAR) singular = 0;
    vacio = singular ? Math.max(0.001, (ahora - singular) / SINGULAR) : 0;
    const flota = singular ? curva(limite(vacio / 0.22)) * (1 - curva(limite((vacio - 0.88) / 0.1))) : 0;
    if (singular) {
      pozo = true;
      document.dispatchEvent(new CustomEvent("puntos:pozo", { detail: { x: actual.px, y: actual.py + ((TOPE - CORAZON) * actual.pa) / ALTO, k: flota } }));
      if (vacio > 0.9 && !consuma) {
        consuma = true;
        document.dispatchEvent(new CustomEvent("puntos:pozo", { detail: null }));
        document.dispatchEvent(new CustomEvent("puntos:onda", { detail: { x: actual.px, y: actual.py + ((TOPE - CORAZON) * actual.pa) / ALTO } }));
      }
    } else if (pozo) {
      pozo = consuma = false;
      document.dispatchEvent(new CustomEvent("puntos:pozo", { detail: null }));
    }
    const abierto = pena < 1 ? curva(limite((pena - 0.13) / 0.2)) * (1 - curva(limite((pena - 0.66) / 0.26))) : 0;
    const separa = (l) => ({ x: l * 0.012 * abierto, z: l * -0.105 * abierto + (abierto ? Math.sin(ahora / 47) * 0.004 * abierto : 0) });
    grieta.value = abierto;
    lados[1].visible = abierto > 0;
    [-1, 1].forEach((l, i) => {
      const e = separa(l);
      lados[i].position.x = e.x;
      lados[i].rotation.z = e.z;
      const hx = l * HOMBRO;
      const hy = 0.675 - QUIEBRE;
      brazos[i].hombro.position.x = e.x + hx * Math.cos(e.z) - hy * Math.sin(e.z);
      brazos[i].hombro.position.y = QUIEBRE + hx * Math.sin(e.z) + hy * Math.cos(e.z);
    });
    const giraReloj = separa(-1);
    ventana.position.x = giraReloj.x - (CORAZON - QUIEBRE) * Math.sin(giraReloj.z);
    ventana.position.y = QUIEBRE + (CORAZON - QUIEBRE) * Math.cos(giraReloj.z);
    ventana.rotation.z = giraReloj.z;
    fluido.uOla.value = Math.min(1, pulso + flotaba);
    llave.castShadow = abre < 0.02;
    chispas.visible = vuelo < 0.75 || (pena > 0.16 && pena < 0.95);
    if (chispas.visible && vuelo >= 1) {
      vuelos.forEach((c, i) => {
        const p = i < 15 ? limite((pena - 0.2 - i * 0.021) / 0.36) : 0;
        const y0 = 0.3 + ((i * 7) % 15) * 0.026;
        molde.position.set(c.x * 0.012 + c.x * 0.03 * p, y0 - p * p * 2.7, 0.17 + p * 0.06);
        molde.rotation.set(0, 0, 0);
        molde.scale.setScalar(p > 0 && p < 1 ? 0.45 + c.e * 0.35 : 0.0001);
        molde.scale.y *= 1 + p * 0.9;
        molde.updateMatrix();
        chispas.setMatrixAt(i, molde.matrix);
      });
      chispas.instanceMatrix.needsUpdate = true;
    } else if (chispas.visible) {
      const lejos = 1 - Math.pow(1 - vuelo / 0.75, 3);
      const queda = 1 - vuelo / 0.75;
      vuelos.forEach((c, i) => {
        molde.position.set(c.x * lejos, CORAZON + c.y * lejos - vuelo * vuelo * 0.9, 0.3 + c.z * lejos);
        molde.rotation.set(c.g * vuelo, c.g * vuelo * 1.3, 0);
        molde.scale.setScalar(Math.max(0.0001, c.e * queda));
        molde.updateMatrix();
        chispas.setMatrixAt(i, molde.matrix);
      });
      chispas.instanceMatrix.needsUpdate = true;
    }
    const destello = vuelo < 0.4 ? 1 - vuelo / 0.4 : 0;
    const gesticula = frase.includes("|") && globo.classList.contains("dice") ? frase.split("|")[0] : "";
    const siente = ahora < hasta ? arrebato : medita ? "monje" : gesticula || humor;
    const empuje = ahora < hasta ? 1 : 0.38;
    Object.keys(peso).forEach((c) => { peso[c] += ((c === siente ? empuje : siente === "roto" && c === "triste" ? 0.8 : 0) - peso[c]) * (parado() ? 1 : 1 - Math.exp(-dt / 130)); });
    const pleno = (c) => limite((peso[c] - 0.4) / 0.6);
    rostro(siente === "roto" ? (pena > 0.3 && pena < 0.68 ? "roto" : "triste") : siente || "neutro", dt, parado() ? 1 : ahora / 1000);

    const veloz = limite((Math.abs(avance) / dt) * 5.5) * (parado() ? 0 : 1) * (1 - actual.foc);
    marchaK += (veloz - marchaK) * (1 - Math.exp(-dt / 110));
    paso += (Math.abs(avance) / u) * 2.6;
    const rumbo = avance < 0 ? -1 : 1;
    const tCae = caida ? limite((ahora - caida) / 3400) : 1;
    let tira = 0;
    if (tCae < 1) {
      if (tCae < 0.17) tira = Math.pow(tCae / 0.17, 2);
      else if (tCae < 0.3) tira = 1 - Math.sin(((tCae - 0.17) / 0.13) * Math.PI) * 0.09;
      else if (tCae < 0.6) tira = 1;
      else tira = 1 - curva((tCae - 0.6) / 0.4);
    }
    const levanta = tCae > 0.6 && tCae < 1 ? Math.sin(((tCae - 0.6) / 0.4) * Math.PI) : 0;
    quicio.rotation.z = -ladoCaida * tira * 1.5;
    quicio.rotation.x = -tira * 0.12;
    quicio.position.y = PISO + tira * 0.24;
    sombra.scale.set((1 + tira * 1.7) * (1 - zen * 0.3), 0.42 * (1 - zen * 0.3), 1);
    sombra.position.x = ladoCaida * tira * 1.7;

    const g = 1 - Math.exp(-dt / 160);
    const curioso = ocio && !medita && ahora - vida > 4500 ? Math.sin(((ahora - vida - 4500) / 3750) * Math.PI) * 0.8 : 0;
    mirax += ((metax + curioso) * (1 - zen) - mirax) * g;
    miray += (metay * (1 - zen) - miray) * g;
    const s = parado() ? 0.4 : ahora / 1000;
    cabeza.rotation.y = actual.cab + mirax * (chico ? 0.42 : 0.27) + (clave === "laboratorio" ? -0.12 : 0);
    cabeza.rotation.x = actual.pit + miray * (chico ? 0.3 : 0.26) + (clave === "laboratorio" && activa ? (senal - 0.35) * 0.3 : 0) - gestoK * 0.1 + Math.sin(s * 0.9) * 0.014;
    cabeza.rotation.x += peso.triste * 0.26 + peso.enojado * 0.16 - peso.feliz * 0.12 - peso.sorpresa * 0.14 + peso.atento * 0.12;
    cabeza.rotation.y += pleno("enojado") * Math.sin(s * 27) * 0.09;
    if (vahos.length) {
      vahos.forEach((v) => {
        const f = (s / 3.4 + v.userData.fase * 0.32) % 1;
        const u = limite(f / 0.55);
        v.position.set(0.015 + u * 0.05, 0.03 + u * 0.07, 0.17 + u * 0.24);
        v.scale.setScalar(0.05 + u * 0.24);
        v.material.opacity = f < 0.55 && !flota ? Math.sin(u * Math.PI) * 0.5 : 0;
      });
      const tirita = s % 8 < 1.1 ? Math.sin((s % 8) / 1.1 * Math.PI) : 0;
      cuerpo.rotation.y += tirita * Math.sin(s * 46) * 0.012;
      cabeza.rotation.y += tirita * Math.sin(s * 46 + 1) * 0.02;
    }
    cabeza.rotation.z = peso.triste * 0.13 + peso.guino * 0.2 - peso.atento * 0.1;
    cuerpo.rotation.x = peso.triste * 0.08 - peso.sorpresa * 0.08;
    cuerpo.rotation.y = actual.yaw + mirax * (chico ? 0.14 : 0.12) + giro + pleno("enojado") * Math.sin(s * 34) * 0.018;
    const tb = baile ? (ahora - baile) / PULSO : -1;
    if (tb >= 17) baile = 0;
    const golpe = tb >= 1 && tb < 17 ? Math.floor(tb - 1) : -1;
    if (golpe !== compas) {
      compas = golpe;
      if (golpe >= 0 && golpe % 2 === 0) document.dispatchEvent(new CustomEvent("puntos:onda", { detail: { x: actual.px, y: actual.py + actual.pa } }));
    }
    bailaK += ((golpe >= 0 ? 1 : 0) - bailaK) * (1 - Math.exp(-dt / 120));
    const ritmo = ((tb - 1) * Math.PI);
    risaK += ((ahora < risa ? 1 : 0) - risaK) * (1 - Math.exp(-dt / 110));
    cuerpo.rotation.z = risaK * Math.sin(s * 21) * 0.045 + bailaK * Math.sin(ritmo) * 0.09;
    cuerpo.rotation.y += bailaK * Math.sin(ritmo) * 0.32 + (tb >= 15 && tb < 17 ? curva((tb - 15) / 2) * Math.PI * 2 : 0);
    cabeza.rotation.z -= bailaK * Math.sin(ritmo) * 0.16;
    cuerpo.rotation.x += risaK * (0.13 + Math.sin(s * 25) * 0.03);
    cabeza.rotation.z += risaK * Math.sin(s * 17) * 0.09;
    cuerpo.rotation.y += marchaK * (rumbo * 1.15 - actual.yaw);
    cuerpo.position.y = -PISO - TALLE - Math.abs(Math.sin(paso)) * 0.03 * marchaK - levanta * 0.42 + flota * (0.15 + Math.sin(s * 1.6) * 0.02) - peso.triste * 0.03;
    cuerpo.position.y -= bailaK * (0.05 + 0.05 * Math.cos(ritmo * 2));
    flotaba = flota;
    if (zen) {
      const aire = Math.sin(s * 1.15);
      cuerpo.position.y += zen * (-0.62 + aire * 0.07);
      cuerpo.rotation.y = entre(cuerpo.rotation.y, giro + Math.sin(s * 0.42) * 0.22, zen);
      cuerpo.rotation.x *= 1 - zen;
      cabeza.rotation.x = entre(cabeza.rotation.x, 0.1 + aire * 0.02, zen);
      cabeza.rotation.y *= 1 - zen;
      cabeza.rotation.z *= 1 - zen;
      if (medita && ahora > soplo) {
        soplo = ahora + 5460;
        document.dispatchEvent(new CustomEvent("puntos:onda", { detail: { x: actual.px, y: actual.py + ((TOPE - CORAZON + 0.62) * actual.pa) / ALTO } }));
      }
    }
    if (flota) {
      cabeza.rotation.y = entre(cabeza.rotation.y, -cuerpo.rotation.y, flota);
      cabeza.rotation.x = entre(cabeza.rotation.x, -0.04, flota);
      cabeza.rotation.z *= 1 - flota;
    }
    const pagina = limite(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    const enciende = limite(nace * 3 - 1.6);
    rosa.emissiveIntensity = 1.4 * enciende;
    piernas.forEach((k) => {
      const fase = paso + (k.l > 0 ? Math.PI : 0);
      const adelante = Math.sin(fase) * 0.55 * marchaK;
      const dobla = Math.max(0, Math.cos(fase)) * 0.85 * marchaK;
      const pose = k.l < 0 ? [-0.05, 0.07] : [0.03, 0.05];
      const patea = tira * (k.l > 0 ? 0.55 : 0.15) + Math.sin(ahora / 90) * 0.18 * (tCae < 0.17 ? 1 : 0);
      const flexion = levanta * 0.95 + peso.triste * 0.1 + bailaK * (0.2 + 0.2 * Math.cos(ritmo * 2)) + bailaK * Math.max(0, Math.sin(ritmo) * k.l) * 0.25;
      k.cadera.rotation.set(-(pose[0] + adelante) - patea - flexion, k.l * 0.14, k.l * (0.07 + tira * 0.12 + pleno("enojado") * 0.08));
      k.rodilla.rotation.x = pose[1] + dobla + patea * 1.2 + flexion * 1.9;
      k.tobillo.rotation.x = -(k.cadera.rotation.x + k.rodilla.rotation.x) * (1 - tira * 0.6);
      if (zen) {
        k.cadera.quaternion.slerp(LOTO[k.l].giro, zen);
        k.rodilla.rotation.x = entre(k.rodilla.rotation.x, LOTO[k.l].dobla, zen);
        k.tobillo.rotation.x = entre(k.tobillo.rotation.x, 0.75, zen);
      }
    });
    const blanco = apunta && ahora < apunta.hasta ? apunta : (clave === "laboratorio" || clave === "dos") && activa ? marco(activa) : clave === "portada" && senalado ? marco(senalado) : null;
    if (blanco && tira < 0.05 && actual.foc < 0.2 && marchaK < 0.5) {
      const nuevoLado = blanco.x < actual.px ? -1 : 1;
      if (dedo < 0.15) ladoDedo = nuevoLado;
      const hx = actual.px + ladoDedo * HOMBRO * u;
      const hy = actual.py + (TOPE - 0.675) * u;
      const ang = Math.max(-2.5, Math.min(2.5, Math.atan2(blanco.x - hx, blanco.y - hy)));
      anguloDedo = dedo < 0.05 ? ang : entre(anguloDedo, ang, 1 - Math.exp(-dt / 110));
      dedo = nuevoLado === ladoDedo ? entre(dedo, 1, parado() ? 1 : 1 - Math.exp(-dt / 130)) : entre(dedo, 0, 1 - Math.exp(-dt / 70));
    } else dedo = entre(dedo, 0, parado() ? 1 : 1 - Math.exp(-dt / 150));
    compu.scale.setScalar(Math.max(0.001, limite(actual.ext * 2.4) * 0.82));
    compu.visible = actual.ext > 0.01 && tira < 0.4;
    tapa.rotation.x = 1.52 - limite(actual.ext * 1.6 - 0.35) * 1.24;
    fono.visible = actual.tel > 0.05;
    fono.scale.setScalar(Math.max(0.001, actual.tel * 0.86));
    dibujos(s);
    brazos.forEach((b, i) => {
      const l = b.l;
      const v = (l < 0 ? actual.izq : actual.der).slice();
      if (l > 0 && !chico) [-0.1, 1.0, -0.15, 1.85 + Math.sin(s * 5) * 0.05].forEach((x, n) => { v[n] = entre(v[n], x, Math.min(1, gestoK * 1.5)); });
      {
        const lleva = (k, x) => { if (k > 0) x.forEach((y, n) => { v[n] = entre(v[n], n % 2 ? y * l : y, k); }); };
        const teclea = actual.ext * (1 - dedo);
        v[2] += Math.sin(s * 15 + l * 1.7) * 0.05 * teclea * (Math.sin(s * 1.9) > -0.6 ? 1 : 0);
        v[0] += Math.sin(paso + (l > 0 ? 0 : Math.PI)) * 0.42 * marchaK * (1 - actual.ext);
        lleva(pleno("feliz"), [-0.04, 0.42, -0.42, -0.22]);
        lleva(pleno("enojado"), [0.3, 0.72, -0.3, -1.7]);
        lleva(pleno("triste"), [-0.06, 0.02, -0.12, -0.02]);
        lleva(pleno("sorpresa"), [-0.12, 0.5, -0.55, 0.1]);
        if (bailaK > 0.01) lleva(bailaK, COREO[Math.max(0, golpe) % 8][l < 0 ? 0 : 1]);
        lleva(risaK, [-0.38, 0.3, -1.5 + Math.sin(s * 24 + l) * 0.07, -0.75]);
        lleva(flota, [-0.16, 0.62 + Math.sin(s * 1.6) * 0.03, -0.2, 0.12]);
        if (l > 0) lleva(pleno("atento") * (1 - actual.ext), [-0.35, 0.02, -2.2, -0.35]);
        lleva(zen, [-0.5, 0.42, -0.42, -0.02]);
      }
      if (l === ladoDedo && dedo > 0.001) [-0.12, anguloDedo * 0.94, -0.12, anguloDedo * 0.06].forEach((x, n) => { v[n] = entre(v[n], x, dedo); });
      if (tira > 0) [-0.4 * (tCae < 0.17 ? 1 : 0.2), l * (1.1 + (tCae < 0.17 ? Math.sin(ahora / 60 + l) * 0.7 : 0.4)), -0.3, l * 0.3].forEach((x, n) => { v[n] = entre(v[n], x, tira); });
      const onda = Math.sin(s * 1.1 + l) * 0.02;
      b.hombro.rotation.set(v[0] + onda, 0, v[1]);
      b.codo.rotation.set(v[2], 0, v[3]);
      b.mano.rotation.y = l * (-0.35 + 1.8 * limite(actual.ext * 1.6) - (l > 0 ? 1.2 * actual.tel : 0));
      if (l > 0) fono.rotation.x = -(v[0] + v[2]) - 0.12;
    });
    const f = dedo > 0.5 && !chico ? 1 : 0;
    if (f || manoF) {
      brazos[ladoDedo < 0 ? 0 : 1].punta.getWorldPosition(lugar).project(camara);
      const x = (lugar.x * 0.5 + 0.5) * w + Math.sin(anguloDedo) * 34;
      const y = (0.5 - lugar.y * 0.5) * h + Math.cos(anguloDedo) * 34;
      if (f !== manoF || Math.hypot(x - manoX, y - manoY) > 1.5) {
        manoX = x;
        manoY = y;
        manoF = f;
        document.dispatchEvent(new CustomEvent("puntos:mano", { detail: f ? { x, y } : null }));
      }
    }
    const v = s / 3.2;
    const latido = 0.5 + 0.5 * Math.sin(v * Math.PI * 4);
    const fuerza = enciende * (0.62 + actual.fin * 0.38 + latido * 0.12 + pulso * 1.3 + destello * 3.2 + flota * 2.4) * (1 - abierto * 0.85) * (1 + peso.feliz * 0.4 - peso.triste * 0.75 + peso.enojado * (0.3 + 0.4 * Math.sin(s * 30)));
    tono.setRGB(0.92, 0.96, 1).lerp(ira, Math.min(1, peso.enojado * 1.2));
    luz.emissive.copy(tono);
    brillo.material.color.copy(tono);
    aura.material.color.copy(tono);
    foco.color.copy(tono);
    volante.rotation.z = Math.sin(v * Math.PI * 2) * 1.9 + pagina * 6;
    espiral.rotation.z = volante.rotation.z * 0.45;
    espiral.scale.setScalar(1 + Math.sin(v * Math.PI * 2) * 0.05);
    const marcha = s * 0.32 + pagina * 9 + giro * 0.5;
    ruedaA.rotation.z = marcha;
    ruedaB.rotation.z = -marcha * (26 / 17) + 0.1;
    ruedaC.rotation.z = marcha * (26 / 20);
    luz.emissiveIntensity = 0.3 + fuerza * 0.9;
    acero.emissiveIntensity = 0.07 + fuerza * 0.2;
    brillo.material.opacity = Math.min(1, fuerza * (0.1 + brilla * 0.4));
    aura.material.opacity = Math.min(1, fuerza * brilla * 0.85);
    aura.scale.setScalar(0.85 + pulso * 0.7 + destello * 2.6 + latido * 0.04);
    foco.intensity = fuerza * (0.05 + brilla * 0.16);
    const llenas = Math.round(enciende * Math.max(1, pagina * MARCAS));
    if (llenas !== encendidas) {
      for (let i = 0; i < MARCAS; i++) marcas.setColorAt(i, i < llenas ? encendida : apagada);
      marcas.instanceColor.needsUpdate = true;
      encendidas = llenas;
    }
    render.render(escena, camara);
    host.classList.add("lista");
    raiz.classList.add("con-robot");
    if (parado()) viva = false;
  }
  function pedir() {
    if (viva) return;
    viva = true;
    previo = 0;
    requestAnimationFrame(cuadro);
  }
  function mover() { gesto = performance.now(); pedir(); }

  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || quieto.matches) return;
    metax = Math.max(-1, Math.min(1, (e.clientX - actual.px) / (innerWidth / 2)));
    metay = Math.max(-1, Math.min(1, (e.clientY - actual.py - actual.pa * 0.15) / (innerHeight / 2)));
    mover();
  }, { passive: true });
  let nivel = null;
  addEventListener("pointerdown", (e) => {
    if (!chico || nivel || e.pointerType === "mouse" || quieto.matches) return;
    metax = Math.max(-1, Math.min(1, (e.clientX - actual.px) / (innerWidth * 0.4)));
    metay = Math.max(-1, Math.min(1, (e.clientY - actual.py - actual.pa * 0.15) / (innerHeight / 2)));
    mover();
  }, { passive: true });
  addEventListener("deviceorientation", (e) => {
    if (!chico || quieto.matches || e.beta === null || e.gamma === null) return;
    const girado = (screen.orientation && screen.orientation.angle) || 0;
    if (girado) return;
    if (!nivel) nivel = { b: e.beta, g: e.gamma };
    nivel.b += (e.beta - nivel.b) * 0.006;
    nivel.g += (e.gamma - nivel.g) * 0.006;
    const x = Math.max(-1, Math.min(1, (nivel.g - e.gamma) / 16));
    const y = Math.max(-1, Math.min(1, (nivel.b - e.beta) / 16));
    if (Math.abs(x - metax) + Math.abs(y - metay) < 0.03) return;
    metax = x;
    metay = y;
    mover();
  });
  function zona(e) {
    const u = actual.pa / ALTO;
    ventana.getWorldPosition(lugar);
    const y = TOPE - (e.clientY - actual.py) / u;
    const x = (e.clientX - actual.px) / u;
    if (Math.hypot(x - lugar.x, y - lugar.y) < Math.max(0.21, 16 / u)) return "reactor";
    if (y > 1) return "cabeza";
    const fino = u > 100;
    if (y > -0.95 && y < (fino ? -0.52 : -0.64) && Math.abs(x) < (fino ? 0.2 : 0.17)) return "intimo";
    return y >= (fino ? -0.4 : -0.52) && y < (fino ? 0.24 : 0.16) && Math.abs(x) < (fino ? 0.3 : 0.42) ? "panza" : "cuerpo";
  }
  function espalda(e) {
    const u = actual.pa / ALTO;
    const y = TOPE - (e.clientY - actual.py) / u;
    return Math.cos(actual.yaw + giro) < -0.2 && y > -1 && y < -0.3 && Math.abs(e.clientX - actual.px) / u < 0.34;
  }
  function irPaso(n) {
    const r = metodo.s.getBoundingClientRect();
    scrollTo({ top: r.top + scrollY + ((Math.min(n, pasos.length - 1) + 0.5) / pasos.length) * (r.height - h), behavior: "instant" });
    mover();
  }
  document.addEventListener("disruptor:dice", (e) => { if (e.detail) pronuncia(e.detail); else frase = ""; });
  document.querySelectorAll(".faq details").forEach((d) => d.addEventListener("toggle", () => {
    if (d.open) return;
    d.classList.remove("junto");
    if (!chico && frase === d.querySelector("summary").dataset.dice) frase = "";
  }));
  if (metodo) metodo.s.addEventListener("click", (e) => {
    const n = chico ? -1 : pasos.indexOf(e.target.closest("[data-paso]"));
    if (n >= 0) irPaso(n);
  });
  function tocado(e) {
    const t = performance.now();
    const z = zona(e);
    if (singular || fuga) return;
    if (baile) return;
    if (espalda(e)) {
      baile = t;
      compas = -1;
      sentir("feliz", PULSO * 17);
      aparte("baile");
      return;
    }
    if (z === "intimo") {
      risa = 0;
      if (t - falta > 90000) faltas = 0;
      falta = t;
      faltas = Math.min(faltas + 1, voces.intimo.length);
      sentir("enojado", 3400);
      pronuncia(voces.intimo[faltas - 1]);
      suya = t + 4200;
      if (faltas === voces.intimo.length) fuga = t;
      return;
    }
    if (z === "reactor") {
      estallo = t;
      pulso = 1;
      sentir("roto", 3500);
      aparte("roto");
    } else if (z === "panza") {
      risa = t + 1700;
      sentir("feliz", 2200);
      aparte("cosquillas");
    } else if (z === "cabeza") {
      sentir("atento", 1600);
      aparte("cabeza");
      suya = t + OPCIONES;
    } else {
      sentir("guino", 2000);
      aparte("cuerpo");
      suya = t + 7000;
    }
  }
  const LIBRE = "a, button, summary, input, select, textarea, label, nav, form";
  function enlace(e) {
    if (!chico || !globo.classList.contains("dice")) return null;
    const m = globo.classList.contains("opciones") ? 0 : 10;
    return Array.from(dicho.querySelectorAll("a")).find((a) => Array.from(a.getClientRects()).some((r) => e.clientX > r.left - 8 && e.clientX < r.right + 8 && e.clientY > r.top - m && e.clientY < r.bottom + m)) || null;
  }
  addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest(LIBRE)) return;
    const a = enlace(e);
    if (a) { e.stopImmediatePropagation(); a.click(); }
  }, true);
  function toca(e) {
    if (enlace(e) || fuera > 0.02) return false;
    if (e.target.closest && e.target.closest(LIBRE)) return false;
    const u = actual.pa / ALTO;
    const y = TOPE - (e.clientY - actual.py) / u;
    if (!(y < TOPE + 0.05 && y > -2.6)) return false;
    return Math.abs(e.clientX - actual.px) < Math.max(24, u * (y > 1 ? 0.3 : 0.72));
  }
  addEventListener("pointerdown", (e) => {
    if (quieto.matches || e.button || !toca(e)) return;
    toma = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now(), t0: performance.now() };
    impulso = 0;
    clearTimeout(sostiene);
    if (zona(e) === "reactor") sostiene = setTimeout(() => {
      if (!toma || Math.abs(toma.x - toma.x0) > 7) return;
      toma.larga = true;
      singularidad();
    }, 700);
    if (e.pointerType === "mouse") e.preventDefault();
    raiz.classList.add("girando");
    mover();
  });
  addEventListener("mousedown", (e) => { if (toma) e.preventDefault(); });
  addEventListener("pointermove", (e) => {
    if (toma && e.pointerId === toma.id) {
      const t = performance.now();
      const d = ((e.clientX - toma.x) / Math.max(180, actual.pa * 0.32)) * 1.4;
      giro += d;
      impulso = d / Math.max(8, t - toma.t);
      toma.x = e.clientX;
      toma.t = t;
      mover();
    } else if (e.pointerType === "mouse") raiz.classList.toggle("agarra", toca(e));
    const parte = e.pointerType === "mouse" && e.target.closest ? e.target.closest(".destacado, .pagina .cols > div, .lado") : null;
    const cuenta = e.pointerType === "mouse" && e.target.closest ? e.target.closest("[data-dice]") : null;
    if (cuenta !== contada) {
      contada = cuenta;
      clearTimeout(espera);
      if (cuenta && !singular) espera = setTimeout(() => pronuncia(cuenta.dataset.dice), 380);
    }
    if (parte !== sobre) { sobre = parte; mover(); }
    const emo = e.pointerType === "mouse" && e.target.closest ? e.target.closest("[data-emo]") : null;
    const nuevo = emo ? emo.dataset.emo : "";
    if (nuevo !== humor || emo !== senalado) { humor = nuevo; senalado = emo; mover(); }
  }, { passive: true });
  function suelta(e) {
    if (!toma || e.pointerId !== toma.id) return;
    clearTimeout(sostiene);
    if (e.type === "pointerup" && !toma.larga && performance.now() - toma.t0 > 700 && Math.abs(e.clientX - toma.x0) < 8 && zona(e) === "reactor") {
      toma.larga = true;
      singularidad();
    }
    if (toma.larga) consumido = performance.now();
    else if (e.type === "pointerup" && Math.abs(e.clientX - toma.x0) + Math.abs(e.clientY - toma.y0) < 7) {
      tocado(e);
      consumido = performance.now();
    }
    if (!toma.larga && e.type === "pointerup" && Math.abs(impulso) > 0.011) { cae(Math.sign(impulso)); aparte("caida"); }
    suelto = performance.now();
    toma = null;
    raiz.classList.remove("girando");
    raiz.classList.add("jugado");
    mover();
  }
  addEventListener("click", (e) => {
    if (performance.now() - consumido < 400 || quieto.matches) return;
    apunta = { x: e.clientX, y: e.clientY, hasta: performance.now() + 1700 };
    const cuenta = e.target.closest && e.target.closest("[data-dice]");
    if (cuenta && !(chico && cuenta.matches("summary"))) pronuncia(cuenta.dataset.dice);
    const emo = e.target.closest && e.target.closest("[data-emo]");
    if (emo) { sentir(emo.dataset.emo); return; }
    if (e.target.closest && e.target.closest(LIBRE)) { sentir("atento", 1300); return; }
    document.dispatchEvent(new CustomEvent("puntos:onda", { detail: { x: e.clientX, y: e.clientY } }));
    sentir("atento", 900);
  });
  ["pointermove", "pointerdown", "wheel", "scroll", "keydown", "touchmove"].forEach((c) => addEventListener(c, despierta, { passive: true }));
  addEventListener("pointerup", suelta);
  addEventListener("pointercancel", suelta);
  oscuro.addEventListener("change", () => { tema(); pedir(); });
  document.addEventListener("visibilitychange", pedir);
  new ResizeObserver(medir).observe(host);
  addEventListener("scroll", mover, { passive: true });
  addEventListener("pageshow", pedir);
  tema();
  medir();
}
