// Cuerpo de luz · prototipo WebXR (una persona) · three.js r170
// Sin build: se sirve tal cual. Pensado para el navegador de Meta Quest 1/2/3.
import * as THREE from 'three';

const params = new URLSearchParams(location.search);

const STORE = 'cuerpo-de-luz';
const SPEED = { lento: 0.4, medio: 1, rapido: 1.8 };
const SCENES = ['negro', 'universo', 'blanco', 'tonos'];
const SCENE_NAMES = { negro: 'Negro', universo: 'Universo', blanco: 'Blanco infinito', tonos: 'Tonos suaves' };
const COLOR_IDS = ['estilo', 'azul', 'violeta', 'rosa', 'dorado', 'agua', 'blanco'];
const COLOR_NAMES = { estilo: 'Del estilo', azul: 'Azul', violeta: 'Violeta', rosa: 'Rosa', dorado: 'Dorado', agua: 'Verde agua', blanco: 'Blanco' };
const prefs = { ver: 2, meditation: 'personalizada', mode: '0', scene: 'negro', color: 'estilo', trunk: true, speed: 'lento', brightness: 1, pulse: 4, space: 1, density: 1, sound: true, volume: 0.2 };
try {
  const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
  if (raw && typeof raw === 'object') { Object.assign(prefs, raw); if (raw.ver !== 2 && prefs.mode === 'auto') prefs.mode = '0'; }  // nada rota solo por defecto
} catch (e) {}
prefs.ver = 2;
prefs.meditation = 'personalizada';
if (!SCENES.includes(prefs.scene)) prefs.scene = 'negro';
if (!COLOR_IDS.includes(prefs.color)) prefs.color = 'estilo';
prefs.trunk = prefs.trunk !== false && prefs.trunk !== 'off' && prefs.trunk !== 0;
if (SCENES.includes(params.get('scene'))) prefs.scene = params.get('scene');
if (COLOR_IDS.includes(params.get('color'))) prefs.color = params.get('color');
if (params.get('trunk') === '0') prefs.trunk = false;
prefs.speed = SPEED[prefs.speed] ? prefs.speed : 'lento';
prefs.pulse = Math.min(8, Math.max(4, +prefs.pulse || 4));
prefs.brightness = Math.min(1.4, Math.max(0.4, +prefs.brightness || 1));
prefs.space = Math.min(1.8, Math.max(0.6, +prefs.space || 1));
prefs.density = Math.min(1.2, Math.max(0.5, +prefs.density || 1));
prefs.volume = Math.min(1, Math.max(0, prefs.volume == null ? 0.2 : +prefs.volume));
if (Number.isNaN(prefs.volume)) prefs.volume = 0.2;
prefs.sound = prefs.sound !== false && prefs.sound !== 0 && prefs.sound !== 'off';
if (prefs.mode !== 'auto') prefs.mode = String(Math.max(0, Math.min(3, parseInt(prefs.mode, 10) || 0)));
function savePrefs() { try { localStorage.setItem(STORE, JSON.stringify(prefs)); } catch (e) {} }
function motion() { return SPEED[prefs.speed] || 0.4; }
function mt(t) { return t * motion(); }

/* ---------------------------------------------------------------- renderer */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.setClearColor(0x000000, 1);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(0);              // sin foveación: laterales nítidos
renderer.xr.setFramebufferScaleFactor(1.2);  // 120 % de la nativa (supermuestreo)

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 60);

/* ----------------------------------------------------------------- estados */
const C = (h) => new THREE.Color(h);
const STATES = [
  { name: 'Calma azul',      pal: [C(0x22d3ff), C(0x3b6bff), C(0x6ff3ff)], mirrorDist: 1.5,  spread: 1.0,  handRate: 1.0, coreScale: 1.0, white: 0.00, dissolve: 0, dust: 1.0, alpha: 1.0, lag: 1.0 },
  { name: 'Fusión violeta',  pal: [C(0x9a4dff), C(0xff4fd8), C(0x35c8ff)], mirrorDist: 0.10, spread: 1.05, handRate: 1.3, coreScale: 1.05, white: 0.02, dissolve: 0, dust: 1.0, alpha: 0.95, lag: 0.8 },
  { name: 'Disolución',      pal: [C(0xff7ab8), C(0x9a4dff), C(0x35c8ff)], mirrorDist: 1.9,  spread: 1.0,  handRate: 1.7, coreScale: 0.85, white: 0.00, dissolve: 1, dust: 1.4, alpha: 1.0, lag: 0.6 },
  { name: 'Luz blanca',      pal: [C(0xffffff), C(0xcfe6ff), C(0xffe3fb)], mirrorDist: 0.10, spread: 0.85, handRate: 1.2, coreScale: 1.0, white: 0.14, dissolve: 0, dust: 1.0, alpha: 0.5, lag: 1.0 },
];
const cur = {
  mirrorDist: 1.5, spread: 1, handRate: 1, coreScale: 1, white: 0, dissolve: 0, dust: 1, alpha: 1, lag: 1,
  c0: new THREE.Color(0x22d3ff), c1: new THREE.Color(0x3b6bff), c2: new THREE.Color(0x6ff3ff),
};
let stateIdx = Math.max(0, Math.min(3, parseInt(params.get('state') || (prefs.mode === 'auto' ? '0' : prefs.mode), 10) || 0));
const NUM_KEYS = ['mirrorDist', 'spread', 'handRate', 'coreScale', 'white', 'dissolve', 'dust', 'alpha', 'lag'];
const PALETTES = {
  azul:    [C(0x22d3ff), C(0x3b6bff), C(0x6ff3ff)],
  violeta: [C(0x9a4dff), C(0x6a3dff), C(0xd29bff)],
  rosa:    [C(0xff4fb0), C(0xff7ab8), C(0xffb3e0)],
  dorado:  [C(0xffb62e), C(0xff8a1f), C(0xffe27a)],
  agua:    [C(0x2de2c0), C(0x1fb8a8), C(0x8ff7e0)],
  blanco:  [C(0xffffff), C(0xcfe6ff), C(0xffe3fb)],
};
function targetPal() { return (prefs.color !== 'estilo' && PALETTES[prefs.color]) || STATES[stateIdx].pal; }
function snapParams() {
  const s = STATES[stateIdx], pal = targetPal();
  for (const k of NUM_KEYS) cur[k] = s[k];
  cur.c0.copy(pal[0]); cur.c1.copy(pal[1]); cur.c2.copy(pal[2]);
}
function stepParams(dt) {
  const s = STATES[stateIdx], pal = targetPal();
  const k = 1 - Math.exp(-dt / 2.0);
  for (const key of NUM_KEYS) cur[key] += (s[key] - cur[key]) * k;
  cur.c0.lerp(pal[0], k); cur.c1.lerp(pal[1], k); cur.c2.lerp(pal[2], k);
}
snapParams();

/* ------------------------------------------------------ shaders (sencillos) */
const VERT = /* glsl */`
attribute float aMix; attribute float aSize; attribute float aAge; attribute float aSeed; attribute float aWhite;
uniform float uH, uTime, uAlpha, uLifePow, uGrow, uAnimate, uPulse, uMaxPx, uWhite;
uniform mediump float uInv;
uniform vec3 uC0, uC1, uC2, uTint;
varying vec3 vCol; varying float vA;
void main(){
  vec3 p = position; float tw = 1.0;
  if (uAnimate > 0.5) {
    p += vec3(sin(uTime*0.11 + aSeed*6.283), sin(uTime*0.09 + aSeed*17.0), cos(uTime*0.10 + aSeed*11.0)) * 0.25;
    tw = 0.7 + 0.3*sin(uTime*(0.6 + aSeed*1.2) + aSeed*50.0);
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.05);
  float life = clamp(1.0 - aAge, 0.0, 1.0);
  float fade = smoothstep(0.14, 0.55, w);
  vA = uAlpha * pow(life, uLifePow) * fade * tw;
  float sz = aSize * uPulse * (1.0 + aAge*uGrow) * projectionMatrix[1][1] * uH * 0.5 / w;
  gl_PointSize = clamp(sz, 1.0, uMaxPx);
  vec3 c = aMix < 0.5 ? mix(uC0, uC1, aMix*2.0) : mix(uC1, uC2, aMix*2.0 - 1.0);
  c = mix(c, vec3(1.0), clamp(max(aWhite, uWhite), 0.0, 1.0) * 0.7 * (1.0 - uInv));
  vCol = c * uTint;
}`;
const FRAG = /* glsl */`
precision mediump float;
uniform float uSoft, uInv;
varying vec3 vCol; varying float vA;
void main(){
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d) * 2.0;
  if (r > 1.0) discard;
  float a = (1.0 - r); a *= a; a *= (1.0 - 0.35*r);
  a *= vA;
  vec3 c = vCol * a;
  if (uInv > 0.5) c = max(vec3(1.0) - vCol * 0.8, vec3(0.2, 0.22, 0.3)) * a * 2.2; // fondo blanco: la luz "absorbe"
  c = c / (vec3(1.0) + c * uSoft);
  gl_FragColor = vec4(c, 1.0);
}`;

const shared = {
  uH: { value: 1400 }, uTime: { value: 0 }, uWhite: { value: 0 }, uSoft: { value: 1.3 }, uInv: { value: 0 },
  uC0: { value: cur.c0 }, uC1: { value: cur.c1 }, uC2: { value: cur.c2 },
};
const allMats = [];
function makeMaterial(o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uAlpha: { value: o.alpha ?? 1 }, uTint: { value: new THREE.Color(1, 1, 1) },
      uLifePow: { value: o.lifePow ?? 1 }, uGrow: { value: o.grow ?? 0 },
      uAnimate: { value: o.animate ?? 0 }, uPulse: { value: 1 }, uMaxPx: { value: o.maxPx ?? 120 },
    },
    vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
  });
  allMats.push(m);
  return m;
}
function makeGeometry(n) {
  const g = new THREE.BufferGeometry();
  const dyn = (arr, sz) => new THREE.BufferAttribute(arr, sz).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', dyn(new Float32Array(n * 3), 3));
  g.setAttribute('aMix', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aAge', dyn(new Float32Array(n), 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aWhite', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  return g;
}
function makePoints(geo, mat) { const p = new THREE.Points(geo, mat); p.frustumCulled = false; scene.add(p); return p; }
const rnd = Math.random;
function randn() { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ------------------------------------------------- cuerpo (nube ~1000 part.) */
// grupos: 0 torso/pelvis/cabeza (fijos al visor), 1 brazo izquierdo, 2 brazo derecho
const BODY_N = 1030;
const bodyGeo = makeGeometry(BODY_N);
const body = {
  n: BODY_N, g: new Uint8Array(BODY_N), t: new Float32Array(BODY_N), base: new Float32Array(BODY_N * 3),
  lag: new Float32Array(BODY_N), seed: new Float32Array(BODY_N), init: false,
};
{
  let i = 0;
  const A = bodyGeo.attributes;
  const add = (count, group, cx, cy, cz, rx, ry, rz, smin, smax, white = 0) => {
    for (let k = 0; k < count; k++, i++) {
      body.g[i] = group;
      if (group === 0) {
        body.base[i * 3] = cx + clamp(randn(), -2, 2) * rx;
        body.base[i * 3 + 1] = cy + clamp(randn(), -2, 2) * ry;
        body.base[i * 3 + 2] = cz + clamp(randn(), -2, 2) * rz;
      } else {
        body.t[i] = rnd();
        body.base[i * 3] = clamp(randn(), -2, 2) * 0.035;
        body.base[i * 3 + 1] = clamp(randn(), -2, 2) * 0.035;
        body.base[i * 3 + 2] = clamp(randn(), -2, 2) * 0.035;
      }
      body.lag[i] = 1.6 + rnd() * 4.2;
      body.seed[i] = rnd();
      A.aSeed.array[i] = body.seed[i];
      A.aSize.array[i] = smin + rnd() * (smax - smin);
      A.aMix.array[i] = rnd();
      A.aWhite.array[i] = white;
      A.aAge.array[i] = 0;
    }
  };
  add(380, 0, 0, -0.55, 0.0, 0.17, 0.25, 0.10, 0.15, 0.27);       // torso
  add(150, 0, 0, -0.95, 0.04, 0.20, 0.20, 0.14, 0.17, 0.30);       // pelvis / parte baja
  add(100, 0, 0, -0.10, 0.0, 0.085, 0.10, 0.085, 0.10, 0.18, 0.1); // cabeza
  add(200, 1, 0, 0, 0, 0, 0, 0, 0.09, 0.16);                       // brazo izq.
  add(200, 2, 0, 0, 0, 0, 0, 0, 0.09, 0.16);                       // brazo dcho.
}
const bodyMat = makeMaterial({ alpha: 0.10, maxPx: 105 });
const bodyPts = makePoints(bodyGeo, bodyMat);
const bodyMatM = makeMaterial({ alpha: 0.10, maxPx: 105 });
bodyMatM.uniforms.uTint.value.setRGB(0.88, 0.92, 1.0);
const bodyPtsM = makePoints(bodyGeo, bodyMatM); // el reflejo reutiliza la misma geometría
bodyPtsM.matrixAutoUpdate = false;

/* ----------------------------------------------- manos: estela (~1000 part.) */
const HN = 500;
const handGeo = makeGeometry(HN * 2);
const hands = {
  vel: new Float32Array(HN * 2 * 3), life: new Float32Array(HN * 2).fill(1), ptr: [0, 0], acc: [0, 0],
};
{
  const A = handGeo.attributes;
  for (let i = 0; i < HN * 2; i++) { A.aAge.array[i] = 1; A.aSeed.array[i] = rnd(); A.aWhite.array[i] = 0; A.aSize.array[i] = 0.06; }
}
const handMat = makeMaterial({ alpha: 0.5, lifePow: 1.4, grow: 0.8, maxPx: 90 });
const handPts = makePoints(handGeo, handMat);
const handMatM = makeMaterial({ alpha: 0.5, lifePow: 1.4, grow: 0.8, maxPx: 90 });
handMatM.uniforms.uTint.value.setRGB(0.88, 0.92, 1.0);
const handPtsM = makePoints(handGeo, handMatM);
handPtsM.matrixAutoUpdate = false;

/* -------------------------------- núcleos: luz del corazón + luces de manos */
const CORE_N = 7;
const coreGeo = makeGeometry(CORE_N);
{
  const A = coreGeo.attributes;
  //          tamaño(m)  alfa  blancura  mix
  const spec = [[0.072, 0.90, 0.70, 0.0], [0.22, 0.62, 0.32, 0.3], [0.52, 0.20, 0.08, 0.5],
                [0.028, 0.88, 0.65, 0.0], [0.09, 0.32, 0.20, 0.8], [0.028, 0.88, 0.65, 0.0], [0.09, 0.32, 0.20, 0.2]];
  spec.forEach((s, i) => { A.aSize.array[i] = s[0]; A.aAge.array[i] = 1 - s[1]; A.aWhite.array[i] = s[2]; A.aMix.array[i] = s[3]; A.aSeed.array[i] = 0.5; });
}
const coreMat = makeMaterial({ alpha: 0.7, maxPx: 160 });
const corePts = makePoints(coreGeo, coreMat);
const coreMatM = makeMaterial({ alpha: 0.6, maxPx: 160 });
coreMatM.uniforms.uTint.value.setRGB(0.9, 0.94, 1.0);
const corePtsM = makePoints(coreGeo, coreMatM);
corePtsM.matrixAutoUpdate = false;

/* ------------------------------------------------------ polvo de estrellas */
const DUST_N = 450;
const dustGeo = makeGeometry(DUST_N);
{
  const A = dustGeo.attributes, P = A.position.array;
  for (let i = 0; i < DUST_N; i++) {
    const r = 1.4 + rnd() * 6, th = rnd() * Math.PI * 2, y = -1 + rnd() * 5;
    P[i * 3] = Math.cos(th) * r; P[i * 3 + 1] = y; P[i * 3 + 2] = Math.sin(th) * r - 0.8;
    A.aSize.array[i] = 0.012 + rnd() * 0.022; A.aSeed.array[i] = rnd(); A.aMix.array[i] = rnd(); A.aWhite.array[i] = 0.55;
  }
}
const dustMat = makeMaterial({ alpha: 0.55, animate: 1, maxPx: 12 });
const dustPts = makePoints(dustGeo, dustMat);


/* ------------------------------------------------ espacio: cielo y estrellas */
const env = {
  top: new THREE.Color(0, 0, 0), mid: new THREE.Color(0, 0, 0), bot: new THREE.Color(0, 0, 0), acc: new THREE.Color(0, 0, 0),
  star: 0, light: 0, dust: 1,
};
const envT = { top: new THREE.Color(), mid: new THREE.Color(), bot: new THREE.Color(), acc: new THREE.Color(), star: 0, light: 0, dust: 1 };
function sceneTargets(id, time) {
  const T = envT;
  T.acc.setRGB(0, 0, 0);
  if (id === 'universo') {
    T.top.setRGB(0.004, 0.006, 0.022); T.mid.setRGB(0.010, 0.010, 0.034); T.bot.setRGB(0.002, 0.002, 0.012);
    T.acc.setRGB(0.006, 0.003, 0.012); T.star = 1; T.light = 0; T.dust = 0.35;
  } else if (id === 'blanco') {
    T.top.setRGB(1, 1, 1); T.mid.setRGB(0.985, 0.988, 1); T.bot.setRGB(0.925, 0.935, 0.965);
    T.star = 0; T.light = 1; T.dust = 0.3;
  } else if (id === 'tonos') {
    const t = time; // tiempo real: cambia muy despacio (~2 min por ciclo)
    T.top.setHSL(0.64 + 0.07 * Math.sin(t * 0.052), 0.62, 0.20 + 0.03 * Math.sin(t * 0.04));
    T.mid.setHSL(0.72 + 0.06 * Math.sin(t * 0.043 + 1.3), 0.55, 0.15);
    T.bot.setHSL(0.60 + 0.08 * Math.sin(t * 0.037 + 2.4), 0.65, 0.07);
    T.acc.setHSL(0.78 + 0.05 * Math.sin(t * 0.03), 0.6, 0.04);
    T.star = 0; T.light = 0; T.dust = 1;
  } else {
    T.top.setRGB(0, 0, 0); T.mid.setRGB(0, 0, 0); T.bot.setRGB(0, 0, 0); T.star = 0; T.light = 0; T.dust = 1;
  }
}
function stepEnv(dt, time, snap) {
  sceneTargets(prefs.scene, time);
  const k = snap ? 1 : 1 - Math.exp(-dt / 1.1), T = envT;
  env.top.lerp(T.top, k); env.mid.lerp(T.mid, k); env.bot.lerp(T.bot, k); env.acc.lerp(T.acc, k);
  env.star += (T.star - env.star) * k; env.light += (T.light - env.light) * k; env.dust += (T.dust - env.dust) * k;
}
const skyMat = new THREE.ShaderMaterial({
  uniforms: { uTop: { value: env.top }, uMid: { value: env.mid }, uBot: { value: env.bot }, uAcc: { value: env.acc }, uT: { value: 0 } },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `precision mediump float;
varying vec3 vDir; uniform vec3 uTop, uMid, uBot, uAcc; uniform float uT;
void main(){
  vec3 d = normalize(vDir); float y = d.y;
  vec3 c = y > 0.0 ? mix(uMid, uTop, smoothstep(0.0, 0.9, y)) : mix(uMid, uBot, smoothstep(0.0, 0.9, -y));
  c += uAcc * (0.5 + 0.5 * sin(atan(d.z, d.x) * 2.0 + uT * 0.05 + y * 2.5));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`,
  side: THREE.BackSide, depthTest: false, depthWrite: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(45, 24, 14), skyMat);
sky.renderOrder = -100; sky.frustumCulled = false; scene.add(sky);

const STAR_N = 1700;
const starGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(STAR_N * 3), Z = new Float32Array(STAR_N), S = new Float32Array(STAR_N), Cc = new Float32Array(STAR_N * 3);
  const band = new THREE.Vector3(0.35, 0.8, 0.5).normalize();           // plano de una "vía láctea" tenue
  const u1 = new THREE.Vector3().crossVectors(band, new THREE.Vector3(0, 0, 1)).normalize(), u2 = new THREE.Vector3().crossVectors(band, u1);
  for (let i = 0; i < STAR_N; i++) {
    let d = new THREE.Vector3();
    if (rnd() < 0.38) { const a = rnd() * Math.PI * 2; d.copy(u1).multiplyScalar(Math.cos(a)).addScaledVector(u2, Math.sin(a)).addScaledVector(band, randn() * 0.14); }
    else d.set(randn(), randn(), randn());
    d.normalize();
    const q = rnd(), dist = q < 0.7 ? 26 + rnd() * 16 : q < 0.92 ? 10 + rnd() * 16 : 2.8 + rnd() * 7;  // capas de profundidad
    P[i * 3] = d.x * dist; P[i * 3 + 1] = d.y * dist; P[i * 3 + 2] = d.z * dist;
    const ang = (0.0022 + Math.pow(rnd(), 3) * 0.0070) * (dist < 10 ? 0.8 : 1);       // tamaño angular
    Z[i] = ang * dist; S[i] = rnd();
    const tk = rnd(), br = (0.6 + rnd() * 0.7) * (dist < 10 ? 0.7 : 1);
    const col = tk < 0.5 ? [0.75, 0.85, 1] : tk < 0.8 ? [1, 1, 1] : [1, 0.86, 0.7];
    Cc[i * 3] = col[0] * br; Cc[i * 3 + 1] = col[1] * br; Cc[i * 3 + 2] = col[2] * br;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  starGeo.setAttribute('aCol', new THREE.BufferAttribute(Cc, 3));
  starGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const starMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uTime: { value: 0 }, uAlpha: { value: 0 } },
  vertexShader: `attribute float aSize, aSeed; attribute vec3 aCol; uniform float uH, uTime, uAlpha; varying vec3 vC; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.1);
  float tw = 0.74 + 0.26 * sin(uTime * (0.5 + aSeed * 1.6) + aSeed * 60.0);
  gl_PointSize = clamp(aSize * projectionMatrix[1][1] * uH * 0.5 / w, 2.2, 15.0);
  vA = uAlpha * tw * smoothstep(0.1, 0.7, w); vC = aCol;
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = (1.0 - r); a *= a; gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const stars = new THREE.Points(starGeo, starMat);
stars.renderOrder = -90; stars.frustumCulled = false; stars.visible = false; scene.add(stars);

/* --------------------------------------- tronco de energía (volumen continuo) */
const TORSO_VERT = `uniform float uTime; varying vec3 vP, vN, vV; varying float vD;
void main(){
  vec3 p = position; float h = p.y;
  p.x += sin(h * 6.0 - uTime * 0.9) * 0.010 + sin(h * 3.3 + uTime * 0.55 + 1.7) * 0.008;
  p.z += sin(h * 5.0 - uTime * 0.7 + 2.0) * 0.007;
  p.xz *= 1.0 + 0.025 * sin(uTime * 0.6 + h * 4.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vD = -mv.z; vP = p;
  gl_Position = projectionMatrix * mv;
}`;
const TORSO_FRAG = `precision highp float;
uniform float uTime, uAlpha, uSoft, uInv; uniform vec3 uC0, uC1, uC2, uTint;
varying vec3 vP, vN, vV; varying float vD;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
void main(){
  vec3 q = vec3(vP.x * 13.0, vP.y * 8.0 - uTime * 0.55, vP.z * 13.0);   // el ruido asciende despacio
  float n = vn(q) * 0.6 + vn(q * 2.1 + vec3(7.3, -uTime * 0.3, 3.1)) * 0.4;
  float ndv = abs(dot(normalize(vN), normalize(vV)));
  float fr = pow(1.0 - ndv, 2.2) * smoothstep(0.0, 0.3, ndv);   // borde suave: sin contorno duro
  float hf = smoothstep(-1.24, -1.0, vP.y) * (1.0 - 0.5 * smoothstep(-0.36, -0.2, vP.y));
  float flow = 0.5 + 0.5 * sin(vP.y * 7.0 - uTime * 0.8 + n * 3.0);
  float dens = 0.62 * pow(ndv, 2.0) + 0.5 * fr;                  // más denso en el centro (volumen) + halo fresnel
  float a = dens * (0.22 + 1.25 * n * n + 0.3 * n) * (0.7 + 0.3 * flow) * hf * smoothstep(0.08, 0.35, vD) * uAlpha;
  float ph = 0.5 + 0.5 * sin(uTime * 0.25 + vP.y * 2.2 + n * 1.5);
  vec3 col = mix(mix(uC0, uC1, ph), uC2, 0.5 + 0.35 * sin(uTime * 0.12 + 1.0)) * uTint;
  vec3 c;
  if (uInv > 0.5) c = max(vec3(1.0) - col * 0.8, vec3(0.2, 0.22, 0.3)) * a * 2.2;
  else { col = mix(col, vec3(1.0), 0.16 * fr); c = col * a; }
  c = c / (vec3(1.0) + c * uSoft);
  gl_FragColor = vec4(c, 1.0);
}`;
function makeTorsoMat(tint) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...shared, uAlpha: { value: 0.4 }, uTint: { value: new THREE.Color(tint[0], tint[1], tint[2]) } },
    vertexShader: TORSO_VERT, fragmentShader: TORSO_FRAG,
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
  });
  allMats.push(m);
  return m;
}
const torsoGeo = (() => {
  const prof = [[0.001, -1.25], [0.10, -1.18], [0.17, -1.05], [0.168, -0.92], [0.135, -0.76], [0.135, -0.62], [0.17, -0.47],
    [0.197, -0.37], [0.16, -0.29], [0.075, -0.235], [0.001, -0.20]].map((a) => new THREE.Vector2(a[0], a[1]));
  const pts = new THREE.SplineCurve(prof).getPoints(56).map((v) => new THREE.Vector2(Math.max(0.001, v.x), v.y));
  return new THREE.LatheGeometry(pts, 32);
})();
const torsoMat = makeTorsoMat([1, 1, 1]);
const torsoMatM = makeTorsoMat([0.88, 0.92, 1.0]);
const torso = new THREE.Mesh(torsoGeo, torsoMat);
const torsoM = new THREE.Mesh(torsoGeo, torsoMatM);
for (const o of [torso, torsoM]) { o.frustumCulled = false; o.renderOrder = 1; scene.add(o); }
torsoM.matrixAutoUpdate = false;
const _tm = new THREE.Matrix4();
function updateTorso(ex, pf, br) {
  torso.visible = torsoM.visible = prefs.trunk;
  if (!prefs.trunk) return;
  const sc = cur.spread * (1 + 1.2 * ex);
  torso.position.set(head.x, head.y, head.z);
  torso.rotation.y = bodyYaw;
  torso.scale.set(sc, 1, 0.62 * sc);
  torso.updateMatrix(); torso.matrixWorld.copy(torso.matrix);
  torsoM.userData.src = torso.matrix;
  const al = 0.42 * cur.alpha * br * pf * (1 - 0.85 * ex);
  torsoMat.uniforms.uAlpha.value = al; torsoMatM.uniforms.uAlpha.value = al;
}

/* ------------------------------------------------------- entrada / estados */
const clock = new THREE.Clock();
const AUTO_SECS = 40;
let lastSwitch = -10, nextAuto = AUTO_SECS;
function setState(i) {
  stateIdx = (i + STATES.length) % STATES.length;
  nextAuto = clock.elapsedTime + AUTO_SECS;
}
function switchState(dir) {
  if (prefs.mode !== 'auto' && !renderer.xr.isPresenting) return;
  const now = clock.elapsedTime;
  if (now - lastSwitch < 0.6) return;
  lastSwitch = now;
  setState(stateIdx + dir);
}
addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '4') setState(parseInt(e.key, 10) - 1);
  else if (e.key === 'ArrowRight' || e.key === ' ') switchState(1);
  else if (e.key === 'ArrowLeft') switchState(-1);
});
for (let i = 0; i < 2; i++) {
  const ctrl = renderer.xr.getController(i);
  ctrl.addEventListener('selectstart', () => { if (typeof vrMenu !== 'undefined') vrMenu.select(i); }); // gatillo o pellizco: solo usa el menú
  scene.add(ctrl);
  scene.add(renderer.xr.getControllerGrip(i));
  scene.add(renderer.xr.getHand(i));
}

/* --------------------------------------------- cámara de vista previa */
const orbit = { az: 1.12, el: 0.10, r: 2.4, target: new THREE.Vector3(0, 1.22, -0.75), zoom: 1 };
let drag = null, askedFullscreen = false;
function tryFullscreen() {
  if (askedFullscreen || renderer.xr.isPresenting) return;
  askedFullscreen = true;
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen || el.webkitRequestFullScreen;
  if (!req || document.fullscreenElement || document.webkitFullscreenElement) return;
  try { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* iOS u otros no lo permiten */ }
}
canvas.addEventListener('pointerdown', (e) => {
  if (renderer.xr.isPresenting) return;
  if (ui && ui.open) { ui.setOpen(false); drag = { x: e.clientX, y: e.clientY, moved: 0, ignore: true }; return; }
  if (e.pointerType === 'touch' || (window.matchMedia && matchMedia('(hover: none)').matches)) tryFullscreen();
  drag = { x: e.clientX, y: e.clientY, moved: 0 };
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  orbit.az -= dx * 0.005; orbit.el = clamp(orbit.el + dy * 0.0035, -0.35, 0.7);
});
canvas.addEventListener('pointerup', () => { if (drag && !drag.ignore && drag.moved < 8) switchState(1); drag = null; });
canvas.addEventListener('pointercancel', () => { drag = null; });
canvas.addEventListener('wheel', (e) => { orbit.zoom = clamp(orbit.zoom * (1 + Math.sign(e.deltaY) * 0.08), 0.7, 1.6); e.preventDefault(); }, { passive: false });
function viewportSize() {
  const vv = window.visualViewport;
  return { w: Math.max(1, Math.round((vv && vv.width) || innerWidth)), h: Math.max(1, Math.round((vv && vv.height) || innerHeight)) };
}
function placePreviewCamera() {
  const time = clock.elapsedTime;
  const mid = cur.mirrorDist * 0.5 * prefs.space;
  const want = new THREE.Vector3(0, 1.20, -mid);
  orbit.target.lerp(want, 0.08);
  const aspect = Math.max(camera.aspect || 1, 0.28);
  const portrait = aspect < 0.86;
  const az0 = portrait ? 0.62 : 1.12;
  const tm = mt(time);
  const az = az0 + (orbit.az - 1.12) + Math.sin(tm * 0.06) * 0.18;
  const el = orbit.el + (portrait ? 0.06 : 0) + Math.sin(tm * 0.045 + 1.1) * 0.06;
  const halfW = mid * Math.abs(Math.sin(az)) + 0.62;
  const halfH = 1.02;
  const vFov = camera.fov * Math.PI / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const fitH = halfH / Math.tan(vFov / 2);
  const fitW = halfW / Math.tan(hFov / 2);
  const contain = Math.max(fitH, fitW), cover = Math.min(fitH, fitW);
  const mix = portrait ? 0.40 : 0.22;
  const fit = (contain * (1 - mix) + cover * mix) * (portrait ? 0.92 : 1.00) * orbit.zoom;
  orbit.r += (fit - orbit.r) * 0.08;
  const r = orbit.r, t = orbit.target;
  camera.position.set(t.x + Math.sin(az) * Math.cos(el) * r, t.y + Math.sin(el) * r, t.z + Math.cos(az) * Math.cos(el) * r);
  camera.lookAt(t);
  if (camera.view && camera.view.enabled) camera.clearViewOffset();
}
function onResize() {
  const { w, h } = viewportSize();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', onResize);
addEventListener('orientationchange', () => setTimeout(onResize, 80));
if (window.visualViewport) {
  visualViewport.addEventListener('resize', onResize);
  visualViewport.addEventListener('scroll', onResize);
}
onResize();

/* ------------------------------------------------ pose: cabeza y manos (VR) */
const head = new THREE.Vector3(0, 1.6, 0), headRaw = new THREE.Vector3(0, 1.6, 0);
const chestSmooth = new THREE.Vector3(0, 1.25, 0);
let bodyYaw = 0, mirrorYaw = 0;
const handP = [new THREE.Vector3(-0.3, 1.1, -0.3), new THREE.Vector3(0.3, 1.1, -0.3)];
const handV = [new THREE.Vector3(), new THREE.Vector3()];
const handOn = [false, false];
const handPrev = [new THREE.Vector3(), new THREE.Vector3()];
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
function angLerp(a, b, k) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; }

function readHand(i, out) {
  try {
    const hand = renderer.xr.getHand(i);
    const w = hand && hand.joints && hand.joints['wrist'];
    if (w && w.visible && w.position.lengthSq() > 1e-5) {
      out.copy(w.position);
      const m = hand.joints['middle-finger-metacarpal'];
      if (m && m.visible && m.position.lengthSq() > 1e-5) out.lerp(m.position, 0.6);
      return true;
    }
    const grip = renderer.xr.getControllerGrip(i);
    if (grip && grip.visible && grip.position.lengthSq() > 1e-5) { out.copy(grip.position); return true; }
  } catch (e) { /* un fallo de lectura no debe parar el bucle */ }
  return false;
}

function readPose(dt, time) {
  const presenting = renderer.xr.isPresenting;
  let yaw;
  if (presenting) {
    camera.updateMatrixWorld(true);
    headRaw.setFromMatrixPosition(camera.matrixWorld);
    _q.setFromRotationMatrix(camera.matrixWorld);
    _v.set(1, 0, 0).applyQuaternion(_q);       // vector "derecha" del visor: estable al mirar arriba/abajo
    yaw = Math.atan2(-_v.z, _v.x);
    head.lerp(headRaw, 1 - Math.exp(-dt / 0.04));
    const raw = [new THREE.Vector3(), new THREE.Vector3()];
    const ok = [readHand(0, raw[0]), readHand(1, raw[1])];
    // asignar izquierda/derecha por posición lateral respecto al visor
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const lat = (p) => (p.x - head.x) * rx + (p.z - head.z) * rz;
    let order = [0, 1];
    if (ok[0] && ok[1] && lat(raw[0]) > lat(raw[1])) order = [1, 0];
    else if (ok[0] && !ok[1] && lat(raw[0]) > 0) order = [1, 0];
    else if (!ok[0] && ok[1] && lat(raw[1]) < 0) order = [1, 0];
    for (let s = 0; s < 2; s++) {
      const src = order[s];
      handOn[s] = ok[src];
      const target = ok[src] ? raw[src] : null;
      if (target) handP[s].lerp(target, 1 - Math.exp(-dt / 0.03));
      else { // mano no detectada: reposo junto al cuerpo
        const sx = s === 0 ? -0.22 : 0.22;
        _v.set(head.x + rx * sx - Math.sin(yaw) * 0.0, head.y - 0.75, head.z + rz * sx);
        handP[s].lerp(_v, 1 - Math.exp(-dt / 0.3));
      }
    }
  } else {
    // vista previa de escritorio: persona simulada que respira y mueve las manos
    const t = mt(time);
    head.set(Math.sin(t * 0.31) * 0.03, 1.6 + Math.sin(t * 0.5) * 0.015, 0);
    yaw = 0;
    handP[0].set(-0.28 + 0.18 * Math.sin(t * 0.7), 1.12 + 0.22 * Math.sin(t * 0.5 + 1.0), -0.32 - 0.16 * Math.cos(t * 0.6));
    handP[1].set(0.28 + 0.18 * Math.sin(t * 0.62 + 2.0), 1.12 + 0.22 * Math.sin(t * 0.46 + 3.0), -0.32 - 0.16 * Math.cos(t * 0.55 + 1.0));
    handOn[0] = handOn[1] = true;
  }
  for (let s = 0; s < 2; s++) {
    handV[s].subVectors(handP[s], handPrev[s]).multiplyScalar(1 / Math.max(dt, 1e-3));
    handPrev[s].copy(handP[s]);
  }
  bodyYaw = angLerp(bodyYaw, yaw, 1 - Math.exp(-dt / 0.45));
  mirrorYaw = angLerp(mirrorYaw, yaw, 1 - Math.exp(-dt / 1.6));
}

/* ----------------------------------------------------------- actualización */
let quality = 1, frameAcc = 0, frameCnt = 0, lastQ = 0, invMode = false, corePf = 1;
const worldT = new THREE.Vector3();
function updateBody(dt, time, ex) {
  const A = bodyGeo.attributes.position.array;
  const fx = -Math.sin(bodyYaw), fz = -Math.cos(bodyYaw), rx = Math.cos(bodyYaw), rz = -Math.sin(bodyYaw);
  const cx = head.x, cy = head.y - 0.55, cz = head.z; // centro del pecho para expandir
  const S = cur.spread * (1 + 5.0 * ex);
  const amp = 0.02 + 0.11 * ex;
  const lagBase = cur.lag;
  const n = Math.floor(body.n * quality * Math.min(1, prefs.density));
  for (let i = 0; i < n; i++) {
    const g = body.g[i], b = i * 3, sd = body.seed[i];
    let tx, ty, tz;
    if (g === 0) {
      const ox = body.base[b], oy = body.base[b + 1], oz = body.base[b + 2];
      tx = head.x + rx * ox + fx * oz; ty = head.y + oy; tz = head.z + rz * ox + fz * oz;
    } else {
      const side = g === 1 ? -0.19 : 0.19, h = handP[g - 1], t = body.t[i];
      const shx = head.x + rx * side, shy = head.y - 0.27, shz = head.z + rz * side;
      tx = shx + (h.x - shx) * t + body.base[b]; ty = shy + (h.y - shy) * t + body.base[b + 1]; tz = shz + (h.z - shz) * t + body.base[b + 2];
    }
    tx = cx + (tx - cx) * S; ty = cy + (ty - cy) * S; tz = cz + (tz - cz) * S;
    const f1 = mt(time) * (0.5 + sd * 0.8) + sd * 40;
    tx += Math.sin(f1) * amp; ty += Math.sin(f1 * 1.3 + 1.7) * amp; tz += Math.sin(f1 * 0.9 + 3.1) * amp;
    if (!body.init) { A[b] = tx; A[b + 1] = ty; A[b + 2] = tz; }
    else {
      const k = 1 - Math.exp(-dt * body.lag[i] * lagBase);
      A[b] += (tx - A[b]) * k; A[b + 1] += (ty - A[b + 1]) * k; A[b + 2] += (tz - A[b + 2]) * k;
    }
  }
  body.init = true;
  bodyGeo.attributes.position.needsUpdate = true;
  bodyGeo.setDrawRange(0, n);
}

function emitHand(h, n, ex) {
  const P = handGeo.attributes.position.array, A = handGeo.attributes.aAge.array, M = handGeo.attributes.aMix.array, Z = handGeo.attributes.aSize.array;
  const p = handP[h], v = handV[h];
  for (let k = 0; k < n; k++) {
    const i = h * HN + hands.ptr[h]; hands.ptr[h] = (hands.ptr[h] + 1) % HN;
    const sp = (0.05 + 0.12 * rnd()) * (1 + 2.5 * ex);
    let dx = randn(), dy = randn(), dz = randn(); const m = Math.hypot(dx, dy, dz) || 1; dx /= m; dy /= m; dz /= m;
    P[i * 3] = p.x + dx * 0.025; P[i * 3 + 1] = p.y + dy * 0.025; P[i * 3 + 2] = p.z + dz * 0.025;
    hands.vel[i * 3] = dx * sp + v.x * 0.12; hands.vel[i * 3 + 1] = dy * sp + v.y * 0.12 + 0.03; hands.vel[i * 3 + 2] = dz * sp + v.z * 0.12;
    A[i] = 0; hands.life[i] = 1.4 + rnd() * 1.8; M[i] = rnd(); Z[i] = 0.05 + rnd() * 0.06;
  }
  handGeo.attributes.aMix.needsUpdate = true; handGeo.attributes.aSize.needsUpdate = true;
}
function updateHands(dt, time, ex) {
  const P = handGeo.attributes.position.array, A = handGeo.attributes.aAge.array;
  for (let h = 0; h < 2; h++) {
    if (!handOn[h]) continue;
    const speed = Math.min(handV[h].length(), 1.6);
    hands.acc[h] += (90 + 150 * speed) * cur.handRate * quality * dt;
    const n = Math.floor(hands.acc[h]); hands.acc[h] -= n;
    if (n > 0) emitHand(h, Math.min(n, 40), ex);
  }
  const dmp = Math.exp(-0.9 * dt), ccx = head.x, ccy = head.y - 0.55, ccz = head.z;
  for (let i = 0; i < HN * 2; i++) {
    if (A[i] >= 1) continue;
    A[i] += dt / hands.life[i];
    if (A[i] >= 1) { A[i] = 1; continue; }
    const b = i * 3;
    const px = P[b], py = P[b + 1], pz = P[b + 2];
    let vx = hands.vel[b], vy = hands.vel[b + 1], vz = hands.vel[b + 2];
    const tw = mt(time);
    vx += Math.sin(py * 4 + tw * 1.1 + i) * 0.25 * dt; vy += Math.sin(pz * 4 + tw * 1.3 + i * 0.7) * 0.25 * dt; vz += Math.sin(px * 4 + tw * 0.9 + i * 1.3) * 0.25 * dt;
    if (ex > 0.001) { vx += (px - ccx) * 0.5 * ex * dt; vy += (py - ccy) * 0.5 * ex * dt; vz += (pz - ccz) * 0.5 * ex * dt; }
    vx *= dmp; vy *= dmp; vz *= dmp;
    hands.vel[b] = vx; hands.vel[b + 1] = vy; hands.vel[b + 2] = vz;
    P[b] = px + vx * dt; P[b + 1] = py + vy * dt; P[b + 2] = pz + vz * dt;
  }
  handGeo.attributes.position.needsUpdate = true; handGeo.attributes.aAge.needsUpdate = true;
}

function updateCores(dt, time, pulse) {
  const P = coreGeo.attributes.position.array;
  const k = 1 - Math.exp(-dt / 0.12);
  chestSmooth.x += (head.x - chestSmooth.x) * k;
  chestSmooth.y += (head.y - 0.35 - chestSmooth.y) * k;  // núcleo del pecho: 0,35 m bajo la cabeza
  chestSmooth.z += (head.z - chestSmooth.z) * k;
  for (let i = 0; i < 3; i++) { P[i * 3] = chestSmooth.x; P[i * 3 + 1] = chestSmooth.y; P[i * 3 + 2] = chestSmooth.z; }
  for (let h = 0; h < 2; h++) for (let j = 0; j < 2; j++) {
    const i = 3 + h * 2 + j; P[i * 3] = handP[h].x; P[i * 3 + 1] = handP[h].y; P[i * 3 + 2] = handP[h].z;
  }
  coreGeo.attributes.position.needsUpdate = true;
  const sc = cur.coreScale * pulse * (0.85 + 0.15 * prefs.brightness);
  coreMat.uniforms.uPulse.value = sc; coreMatM.uniforms.uPulse.value = sc;
  const al = clamp(0.7 + 0.12 * pulse, 0.6, 0.95) * prefs.brightness;
  coreMat.uniforms.uAlpha.value = 0.7 * al * corePf; coreMatM.uniforms.uAlpha.value = 0.6 * al * corePf;
}

function updateMirror() {
  const nx = -Math.sin(mirrorYaw), nz = -Math.cos(mirrorYaw);
  const cx = head.x + nx * cur.mirrorDist * 0.5 * prefs.space, cz = head.z + nz * cur.mirrorDist * 0.5 * prefs.space;
  const d = nx * cx + nz * cz;
  const m = new THREE.Matrix4().set(
    1 - 2 * nx * nx, 0, -2 * nx * nz, 2 * d * nx,
    0, 1, 0, 0,
    -2 * nx * nz, 0, 1 - 2 * nz * nz, 2 * d * nz,
    0, 0, 0, 1);
  for (const o of [bodyPtsM, handPtsM, corePtsM]) { o.matrix.copy(m); o.matrixWorld.copy(m); o.matrixWorldNeedsUpdate = false; }
  if (prefs.trunk) { _tm.multiplyMatrices(m, torso.matrix); torsoM.matrix.copy(_tm); torsoM.matrixWorld.copy(_tm); torsoM.matrixWorldNeedsUpdate = false; }
}

function update(dt, time) {
  readPose(dt, time);
  stepParams(dt);
  const ex = cur.dissolve * (0.5 - 0.5 * Math.cos(mt(time) * Math.PI * 2 / 18));
  const pulse = 1 + 0.22 * Math.sin(time * Math.PI * 2 * (prefs.pulse / 60));
  shared.uTime.value = mt(time); shared.uWhite.value = cur.white;
  shared.uSoft.value = 1.3 + 3.0 * cur.white;
  const br = prefs.brightness;
  stepEnv(dt, time, false);
  const inv = env.light > 0.5;
  if (inv !== invMode) {
    invMode = inv; shared.uInv.value = inv ? 1 : 0;
    for (const m of allMats) m.blendSrc = inv ? THREE.ZeroFactor : THREE.OneFactor;
  }
  const pf = clamp(Math.abs(env.light - 0.5) * 5, 0, 1);   // al pasar de oscuro a blanco, la luz se apaga un instante y vuelve
  sky.position.copy(head); skyMat.uniforms.uT.value = time;
  stars.visible = env.star > 0.01; starMat.uniforms.uAlpha.value = env.star * 1.0; starMat.uniforms.uTime.value = time;
  stars.rotation.y = time * 0.0025;
  bodyMat.uniforms.uAlpha.value = bodyMatM.uniforms.uAlpha.value = 0.09 * cur.alpha * br * (1 - 0.7 * ex) * pf;
  handMat.uniforms.uAlpha.value = handMatM.uniforms.uAlpha.value = 0.38 * cur.alpha * br * (1 - 0.3 * ex) * pf;
  dustMat.uniforms.uAlpha.value = 0.42 * cur.dust * env.dust * br * pf;
  updateTorso(ex, pf, br);
  corePf = pf;
  updateBody(dt, time, ex);
  updateHands(dt, time, ex);
  updateCores(dt, time, pulse);
  updateMirror();
  vrMenu.update(dt, time);
  const dens = prefs.density * quality;
  bodyGeo.setDrawRange(0, Math.floor(BODY_N * Math.min(1, dens)));
  dustGeo.setDrawRange(0, Math.floor(DUST_N * Math.min(1, 0.5 + 0.5 * dens)));
  if (prefs.mode === 'auto' && time >= nextAuto) switchState(1);
}

/* ------------------------------------------------------------ bucle y calidad */
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  const presenting = renderer.xr.isPresenting;
  if (!presenting) placePreviewCamera();
  else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  if (ui) ui.setPresenting(presenting);
  let H = renderer.domElement.height || 1000;
  if (presenting) {
    try {
      const s = renderer.xr.getSession(); const bl = s && s.renderState && s.renderState.baseLayer;
      H = bl && bl.framebufferHeight ? bl.framebufferHeight : 1400;
    } catch (e) { H = 1400; }
  }
  shared.uH.value = H;
  update(dt, time);
  audio.update(time);
  renderer.render(scene, camera);
  // calidad adaptativa en VR: si baja de ~65 fps, reduce partículas hasta un 50 %
  if (presenting) {
    frameAcc += dt; frameCnt++;
    if (time - lastQ > 3 && frameCnt > 120) {
      const avg = frameAcc / frameCnt;
      if (avg > 0.0155 && quality > 0.5) quality = Math.max(0.5, quality - 0.15);
      else if (avg < 0.0142 && quality < 1 && time - lastQ > 12) quality = Math.min(1, quality + 0.1);
      frameAcc = 0; frameCnt = 0; lastQ = time;
    }
  }
}

/* ------------------------------------------------------------------ WebXR */
const vrBtn = document.getElementById('vr');
let xrSupported = false, currentSession = null;
function showVrBtn(on) {
  if (!vrBtn) return;
  vrBtn.hidden = !on;
  vrBtn.style.display = on ? 'block' : 'none';
}
async function checkXR() {
  if (!window.isSecureContext || !navigator.xr) { showVrBtn(false); return; }
  try { xrSupported = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { xrSupported = false; }
  showVrBtn(xrSupported && !currentSession);
}
async function enterVR() {
  unlockAudio();
  if (currentSession) { currentSession.end(); return; }
  if (!xrSupported) { await checkXR(); if (!xrSupported) return; }
  try {
    let session;
    try {
      session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    } catch (e) { session = await navigator.xr.requestSession('immersive-vr'); }
    currentSession = session;
    showVrBtn(false);
    session.addEventListener('end', () => { currentSession = null; body.init = false; showVrBtn(xrSupported); });
    try { await renderer.xr.setSession(session); }
    catch (e) { renderer.xr.setReferenceSpaceType('local'); await renderer.xr.setSession(session); }
    body.init = false;
  } catch (e) { showVrBtn(xrSupported); }
}
if (vrBtn) {
  vrBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); enterVR(); });
  vrBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
}


/* ----------------------------------------------------------- audio espacial */
const audio = (() => {
  const FADE = 3.6;
  const MASTER = 0.16;
  let ctx, panner, filter, fadeGain, breathGain, master, started = false, failed = false;

  function ok() { return !!(window.AudioContext || window.webkitAudioContext); }

  function setP(param, v, t) {
    if (!param || !ctx) return;
    const now = ctx.currentTime;
    try {
      param.cancelScheduledValues(now);
      param.setValueAtTime(Number.isFinite(param.value) ? param.value : v, now);
      if (t > 0) param.linearRampToValueAtTime(v, now + t);
    } catch (e) { try { param.value = v; } catch (err) {} }
  }

  function write3(ax, ay, az, x, y, z) {
    try { ax.value = x; ay.value = y; az.value = z; } catch (e) {}
  }
  function setListener() {
    if (!ctx || !panner) return;
    let cam = camera;
    try { if (renderer.xr.isPresenting) cam = renderer.xr.getCamera(camera); } catch (e) {}
    try { cam.updateMatrixWorld(true); } catch (e) {}
    const e = cam.matrixWorld.elements;
    const lx = e[12], ly = e[13], lz = e[14];
    const fx = -e[8], fy = -e[9], fz = -e[10];
    const ux = e[4], uy = e[5], uz = e[6];
    const L = ctx.listener;
    try {
      if (L.positionX) write3(L.positionX, L.positionY, L.positionZ, lx, ly, lz);
      if (L.forwardX) { write3(L.forwardX, L.forwardY, L.forwardZ, fx, fy, fz); write3(L.upX, L.upY, L.upZ, ux, uy, uz); }
      if (L.setPosition) L.setPosition(lx, ly, lz);
      if (L.setOrientation) L.setOrientation(fx, fy, fz, ux, uy, uz);
    } catch (err) {}
    try {
      const x = chestSmooth.x, y = chestSmooth.y, z = chestSmooth.z;
      if (panner.positionX) write3(panner.positionX, panner.positionY, panner.positionZ, x, y, z);
      if (panner.setPosition) panner.setPosition(x, y, z);
    } catch (err) {}
  }

  function applyMute(sec) {
    if (!master) return;
    const on = prefs.sound !== false && prefs.volume > 0;
    setP(master.gain, on ? MASTER * prefs.volume : 0, sec);
  }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    const sum = ctx.createGain(); sum.gain.value = 1;
    // Drone grave (sines, 55–80 Hz + armónicos suaves). Evita diente/cuadrada (zumbido).
    const specs = [
      { f: 61.2, g: 1.00 },
      { f: 122.4, g: 0.18 },
      { f: 183.6, g: 0.055 },
      { f: 91.8, g: 0.035 },
    ];
    for (const s of specs) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = s.f;
      const g = ctx.createGain();
      g.gain.value = s.g;
      o.connect(g); g.connect(sum);
      o.start();
    }
    const hip = ctx.createBiquadFilter();
    hip.type = 'highpass'; hip.frequency.value = 32; hip.Q.value = 0.5;
    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 200; filter.Q.value = 0.62;
    const air = ctx.createBiquadFilter();
    air.type = 'lowpass'; air.frequency.value = 620; air.Q.value = 0.45;
    breathGain = ctx.createGain(); breathGain.gain.value = 0.7;
    fadeGain = ctx.createGain(); fadeGain.gain.value = 0;
    master = ctx.createGain(); master.gain.value = 0;
    panner = ctx.createPanner();
    try { panner.panningModel = 'HRTF'; } catch (e) { panner.panningModel = 'equalpower'; }
    panner.distanceModel = 'inverse';
    panner.refDistance = 0.4;
    panner.maxDistance = 12;
    panner.rolloffFactor = 0.85;
    panner.coneInnerAngle = 360;
    panner.coneOuterAngle = 360;
    sum.connect(hip); hip.connect(filter); filter.connect(air);
    air.connect(breathGain); breathGain.connect(fadeGain); fadeGain.connect(master);
    master.connect(panner); panner.connect(ctx.destination);
  }

  function arm() {
    if (failed) return;
    if (started) {
      if (ctx && ctx.state === 'suspended') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      return;
    }
    if (!ok()) { failed = true; return; }
    try {
      build();
      started = true;
      const p = ctx.resume(); if (p && p.catch) p.catch(() => {});
      const now = ctx.currentTime;
      fadeGain.gain.cancelScheduledValues(now);
      fadeGain.gain.setValueAtTime(0, now);
      fadeGain.gain.linearRampToValueAtTime(1, now + FADE);
      applyMute(0.02);
    } catch (e) { failed = true; ctx = null; }
  }

  let lastTime = 0;
  function update(time) {
    lastTime = time;
    if (!started || failed || !ctx) return;
    try {
      const breath = 0.5 + 0.5 * Math.sin(time * Math.PI * 2 * (prefs.pulse / 60));
      breathGain.gain.value = 0.52 + 0.48 * breath;
      filter.frequency.value = 145 + 255 * breath;
      setListener();
    } catch (e) {}
  }

  return {
    arm, update,
    applyPrefs() { try { applyMute(0.18); } catch (e) {} },
    get started() { return started; },
    get failed() { return failed; },
    get state() { return ctx ? ctx.state : (failed ? 'failed' : 'idle'); },
    get panningModel() { return panner ? panner.panningModel : ''; },
    get filterHz() { return filter ? filter.frequency.value : 0; },
    get breath() { return breathGain ? breathGain.gain.value : 0; },
    get fade() { return fadeGain ? fadeGain.gain.value : 0; },
    get master() { return master ? master.gain.value : 0; },
    get time() { return lastTime; },
    get pannerPos() {
      return panner && panner.positionX ? [panner.positionX.value, panner.positionY.value, panner.positionZ.value] : null;
    },
    get listenerPos() {
      const L = ctx && ctx.listener;
      return L && L.positionX ? [L.positionX.value, L.positionY.value, L.positionZ.value] : null;
    },
  };
})();
function unlockAudio() { try { audio.arm(); } catch (e) {} }
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });
window.addEventListener('keydown', unlockAudio, { capture: true });


/* ------------------------------------------------- elecciones (menú VR y 2D) */
function chooseMode(mode) { ui.applyMode(String(mode)); }
function chooseScene(id) { if (!SCENES.includes(id)) return; prefs.scene = id; savePrefs(); ui.sync(); vrMenu.dirty(); }
function chooseColor(id) { if (!COLOR_IDS.includes(id)) return; prefs.color = id; savePrefs(); ui.sync(); vrMenu.dirty(); }
function chooseTrunk(on) { prefs.trunk = !!on; savePrefs(); ui.sync(); vrMenu.dirty(); }

/* ------------------------------------------------------------- menú en VR */
// Orbe discreto abajo a la izquierda (aparece al mirar hacia abajo) · botón B/Y de los mandos · panel flotante con rayo, pellizco o toque con el dedo.
const vrMenu = (() => {
  const W = 820, H = 580, PW = 0.64, PH = PW * H / W;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
  panel.renderOrder = 50; panel.visible = false; scene.add(panel);
  // orbe
  const oc = document.createElement('canvas'); oc.width = oc.height = 128;
  { const o = oc.getContext('2d');
    let gr = o.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = gr; o.fillRect(0, 0, 128, 128);
    gr = o.createRadialGradient(64, 64, 0, 64, 64, 34); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0.12)');
    o.fillStyle = gr; o.beginPath(); o.arc(64, 64, 34, 0, 7); o.fill();
    o.strokeStyle = 'rgba(255,255,255,0.95)'; o.lineWidth = 3.5; o.beginPath(); o.arc(64, 64, 34, 0, 7); o.stroke(); }
  const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(oc), transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
  orb.scale.set(0.11, 0.11, 1); orb.renderOrder = 55; orb.visible = false; scene.add(orb);
  const cursors = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.0065, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, toneMapped: false, transparent: true, opacity: 0.9 }));
    m.renderOrder = 60; m.visible = false; scene.add(m); return m;
  });

  let open = false, tab = 'espacio', btns = [], need = true, fade = 0, idle = 0, wasP = false, t0 = 0, orbA = 0, orbHot = 0;
  let hover = [-1, -1], prevHover = '';
  const pokeZ = [1, 1], pokeDwell = [0, 0], prevBtn = {};
  const orbPos = new THREE.Vector3(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), _h = new THREE.Vector3(), _l = new THREE.Vector3();
  const force = params.has('menu3d'), WHITE = new THREE.Color(1, 1, 1);

  /* --- dibujo --- */
  function rr(x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function text(t, x, y, font, color, align) { g.font = font; g.fillStyle = color; g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.fillText(t, x, y); }
  function isHover(i) { return hover[0] === i || hover[1] === i; }
  function button(x, y, w, h, label, o) {
    const i = btns.length; btns.push({ x, y, w, h, act: o.act, disabled: o.disabled });
    const hv = !o.disabled && isHover(i);
    rr(x, y, w, h, Math.min(24, h / 2)); 
    g.fillStyle = o.sel ? 'rgba(150,185,255,0.34)' : hv ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.07)'; g.fill();
    g.lineWidth = o.sel ? 3 : 2; g.strokeStyle = o.sel ? 'rgba(210,225,255,0.9)' : hv ? 'rgba(255,255,255,0.7)' : 'rgba(180,200,255,0.25)';
    if (o.disabled) g.setLineDash([8, 8]); g.stroke(); g.setLineDash([]);
    const tx = o.icon ? x + w / 2 + 22 : x + w / 2;
    text(label, tx, y + h / 2 + 1, (o.small ? '500 23px' : '600 28px') + ' system-ui, -apple-system, sans-serif', o.disabled ? 'rgba(230,238,255,0.4)' : '#eef3ff', 'center');
    if (o.icon) icon(o.icon, x + 54, y + h / 2);
    return i;
  }
  function icon(kind, cx, cy) {
    const r = 24; g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
    if (kind === 'negro') { g.fillStyle = '#000'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
    else if (kind === 'universo') { g.fillStyle = '#050818'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); g.fillStyle = '#fff';
      for (const [a, b, z] of [[-12, -8, 2.2], [8, -14, 1.6], [14, 6, 2], [-6, 10, 1.5], [0, 0, 1.2], [-16, 4, 1.2]]) { g.beginPath(); g.arc(cx + a, cy + b, z, 0, 7); g.fill(); } }
    else if (kind === 'blanco') { g.fillStyle = '#fff'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
    else { const gr = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gr.addColorStop(0, '#2a62d9'); gr.addColorStop(1, '#8a4ae0'); g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
    g.restore(); g.lineWidth = 2; g.strokeStyle = 'rgba(200,215,255,0.5)'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
  }
  const SW = { azul: '#22d3ff', violeta: '#9a4dff', rosa: '#ff4fb0', dorado: '#ffb62e', agua: '#2de2c0', blanco: '#ffffff' };
  function swatch(cx, cy, id) {
    const r = 33, i = btns.length; btns.push({ x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, act: () => chooseColor(id) });
    const sel = prefs.color === id;
    g.beginPath(); g.arc(cx, cy, r - 5, 0, 7);
    if (id === 'estilo') { const gr = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gr.addColorStop(0, '#22d3ff'); gr.addColorStop(0.5, '#9a4dff'); gr.addColorStop(1, '#ff7ab8'); g.fillStyle = gr; }
    else g.fillStyle = SW[id];
    g.fill();
    g.lineWidth = sel ? 4 : isHover(i) ? 3 : 1.5; g.strokeStyle = sel ? '#fff' : isHover(i) ? 'rgba(255,255,255,0.8)' : 'rgba(200,215,255,0.35)';
    g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    text(COLOR_NAMES[id], cx, cy + r + 18, '500 17px system-ui, sans-serif', sel ? '#fff' : 'rgba(220,230,255,0.65)', 'center');
  }
  function draw() {
    btns = [];
    g.clearRect(0, 0, W, H);
    rr(2, 2, W - 4, H - 4, 34); g.fillStyle = 'rgba(9,12,26,0.92)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(180,200,255,0.3)'; g.stroke();
    text('TIPO DE MEDITACIÓN', 38, 34, '600 18px system-ui, sans-serif', 'rgba(200,215,255,0.6)');
    button(36, 52, 346, 50, 'Meditación personalizada', { sel: true, small: true, act: null });
    button(394, 52, 346, 50, 'Otra · próximamente', { disabled: true, small: true });
    button(752, 48, 58, 58, '×', { act: () => close() });
    button(36, 122, 376, 54, 'Espacio', { sel: tab === 'espacio', act: () => { tab = 'espacio'; need = true; } });
    button(408 + 4, 122, 372, 54, 'Energía', { sel: tab === 'energia', act: () => { tab = 'energia'; need = true; } });
    if (tab === 'espacio') {
      SCENES.forEach((id, k) => {
        const x = 36 + (k % 2) * 396, y = 204 + Math.floor(k / 2) * 126;
        button(x, y, 376, 108, SCENE_NAMES[id], { sel: prefs.scene === id, icon: id, act: () => chooseScene(id) });
      });
      text('Elige un espacio: se queda fijo hasta que lo cambies.', W / 2, 500, '500 21px system-ui, sans-serif', 'rgba(210,222,255,0.55)', 'center');
    } else {
      text('ESTILO DE ENERGÍA', 38, 210, '600 18px system-ui, sans-serif', 'rgba(200,215,255,0.6)');
      STATES.forEach((st, k) => {
        const on = prefs.mode !== 'auto' && stateIdx === k;
        button(36 + k * 190, 226, 178, 66, st.name, { sel: on, small: true, act: () => chooseMode(k) });
      });
      text('COLOR', 38, 322, '600 18px system-ui, sans-serif', 'rgba(200,215,255,0.6)');
      COLOR_IDS.forEach((id, k) => swatch(36 + 55 + k * 109, 372, id));
      text('TRONCO', 38, 452, '600 18px system-ui, sans-serif', 'rgba(200,215,255,0.6)');
      button(36, 470, 376, 66, 'Energía sólida', { sel: prefs.trunk, small: true, act: () => chooseTrunk(true) });
      button(408 + 4, 470, 372, 66, 'Solo partículas', { sel: !prefs.trunk, small: true, act: () => chooseTrunk(false) });
    }
    tex.needsUpdate = true; need = false;
  }

  /* --- apertura --- */
  function place() {
    const e = camera.matrixWorld.elements;
    let fx = -e[8], fz = -e[10];
    if (!renderer.xr.isPresenting || Math.hypot(fx, fz) < 0.35) { fx = -Math.sin(bodyYaw); fz = -Math.cos(bodyYaw); }
    const l = Math.hypot(fx, fz) || 1;
    panel.position.set(head.x + fx / l * 0.74, head.y - 0.10, head.z + fz / l * 0.74);
    panel.lookAt(head.x, panel.position.y, head.z);
    panel.updateMatrixWorld(true);
  }
  function setOpen(v) {
    if (v === open) return;
    open = v; idle = 0; need = true; hover = [-1, -1];
    if (open) { place(); panel.visible = true; }
  }
  function close() { setOpen(false); }
  function toggle() { setOpen(!open); }
  function press(i) {
    const b = btns[i]; if (!b || b.disabled || !b.act) return;
    idle = 0; b.act(); need = true;
    try { for (const src of renderer.xr.getSession().inputSources) { const h = src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0]; if (h && h.pulse) h.pulse(0.25, 30); } } catch (e) {}
  }
  function btnAt(px, py) {
    for (let i = 0; i < btns.length; i++) { const b = btns[i]; if (b.act && !b.disabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return i; }
    return -1;
  }
  function rayOf(i) {
    const c = renderer.xr.getController(i);
    if (!c.visible) return false;
    c.updateMatrixWorld(true);
    _o.setFromMatrixPosition(c.matrixWorld); _d.set(0, 0, -1).transformDirection(c.matrixWorld);
    return true;
  }
  // devuelve {k:'panel', i, p} | {k:'orb'} | null para el rayo i (usa _o/_d)
  const hit = { k: '', i: -1, p: new THREE.Vector3() };
  function pick(i) {
    if (!rayOf(i)) return null;
    if (open && fade > 0.5) {
      _l.set(0, 0, 1).transformDirection(panel.matrixWorld);
      const den = _d.dot(_l);
      if (Math.abs(den) > 1e-4) {
        const t = _h.copy(panel.position).sub(_o).dot(_l) / den;
        if (t > 0.05 && t < 4) {
          hit.p.copy(_o).addScaledVector(_d, t);
          const lp = panel.worldToLocal(_h.copy(hit.p));
          if (Math.abs(lp.x) < PW / 2 && Math.abs(lp.y) < PH / 2) {
            hit.k = 'panel'; hit.i = btnAt((lp.x / PW + 0.5) * W, (0.5 - lp.y / PH) * H); return hit;
          }
        }
      }
    }
    if (orb.visible && orbA > 0.15) {
      _h.copy(orbPos).sub(_o); const t = _h.dot(_d);
      if (t > 0.05 && _h.addScaledVector(_d, -t).length() < 0.075) { hit.k = 'orb'; return hit; }
    }
    return null;
  }
  function select(i) {
    if (!renderer.xr.isPresenting) return;
    const h = pick(i); if (!h) return;
    if (h.k === 'panel') { if (h.i >= 0) press(h.i); } else if (h.k === 'orb') toggle();
  }

  function update(dt, time) {
    const presenting = renderer.xr.isPresenting;
    if (!presenting && !force) {
      panel.visible = orb.visible = false; cursors.forEach((c) => (c.visible = false));
      if (wasP) { wasP = false; open = false; fade = 0; }
      return;
    }
    if (!wasP) { wasP = true; t0 = time; need = true; }
    camera.updateMatrixWorld(true);
    const e = camera.matrixWorld.elements, fy = -e[9];
    // posición del orbe: abajo a la izquierda, junto a la cadera
    const rx = Math.cos(bodyYaw), rz = -Math.sin(bodyYaw), fx = -Math.sin(bodyYaw), fz = -Math.cos(bodyYaw);
    _l.set(head.x - rx * 0.30 + fx * 0.36, head.y - 0.62, head.z - rz * 0.30 + fz * 0.36);
    orbPos.lerp(_l, orb.visible ? 1 - Math.exp(-dt / 0.25) : 1);
    orb.position.copy(orbPos);
    const hover2 = [-1, -1]; let orbTouched = false, any = false;
    cursors.forEach((c) => (c.visible = false));
    if (presenting) {
      // rayos (mandos o mano)
      for (let i = 0; i < 2; i++) {
        const h = pick(i); if (!h) continue;
        if (h.k === 'panel') { hover2[i] = h.i; any = true; cursors[i].visible = true; cursors[i].position.copy(h.p).addScaledVector(_l.set(0, 0, 1).transformDirection(panel.matrixWorld), 0.004); cursors[i].quaternion.copy(panel.quaternion); }
        else if (h.k === 'orb') orbTouched = true;
      }
      // toque con el dedo índice
      for (let i = 0; i < 2; i++) {
        let tip = null;
        try { const hd = renderer.xr.getHand(i); const j = hd && hd.joints && hd.joints['index-finger-tip']; if (j && j.visible && j.position.lengthSq() > 1e-5) tip = j.position; } catch (err) {}
        if (!tip) { pokeZ[i] = 1; pokeDwell[i] = 0; continue; }
        if (open && fade > 0.5) {
          const lp = panel.worldToLocal(_h.copy(tip));
          if (Math.abs(lp.x) < PW / 2 && Math.abs(lp.y) < PH / 2 && lp.z < 0.12 && lp.z > -0.08) {
            const bi = btnAt((lp.x / PW + 0.5) * W, (0.5 - lp.y / PH) * H);
            if (bi >= 0) { hover2[i] = bi; any = true; if (pokeZ[i] > 0.014 && lp.z <= 0.014 && lp.z > -0.06) press(bi); }
            pokeZ[i] = lp.z;
          } else pokeZ[i] = 1;
        }
        if (orb.visible && orbA > 0.15) {
          const dd = tip.distanceTo(orbPos);
          if (dd < 0.055) { orbTouched = true; if (pokeDwell[i] >= 0) { pokeDwell[i] += dt; if (pokeDwell[i] > 0.35) { toggle(); pokeDwell[i] = -1; } } }
          else if (dd > 0.12) pokeDwell[i] = 0;
        }
      }
      // botones A/B/X/Y de los mandos: abren/cierran
      try {
        const ss = renderer.xr.getSession();
        if (ss) for (const src of ss.inputSources) {
          const gp = src.gamepad; if (!gp || src.hand) continue;
          const pr = !!((gp.buttons[4] && gp.buttons[4].pressed) || (gp.buttons[5] && gp.buttons[5].pressed));
          const key = src.handedness || 'x';
          if (pr && !prevBtn[key]) toggle();
          prevBtn[key] = pr;
        }
      } catch (err) {}
    }
    const hs = hover2.join(',');
    if (hs !== prevHover) { prevHover = hs; hover = hover2; need = true; }
    if (open) { idle = (any || orbTouched) ? 0 : idle + dt; if (idle > 30) close(); }
    fade += ((open ? 1 : 0) - fade) * Math.min(1, dt * 9);
    if (open && need) draw();
    panel.material.opacity = fade; panel.visible = fade > 0.01;
    // orbe: visible al mirar hacia abajo, y unos segundos al entrar en VR
    const look = clamp((-fy - 0.28) / 0.25, 0, 1);
    const intro = clamp((22 - (time - t0)) / 4, 0, 1) * (0.55 + 0.25 * Math.sin(time * 2.2));
    let ta = Math.max(look * 0.85, intro); if (open) ta *= 0.25; if (orbTouched) ta = 1;
    orbA += (ta - orbA) * Math.min(1, dt * 6);
    orb.visible = orbA > 0.02; orb.material.opacity = orbA;
    orb.material.color.copy(cur.c2).lerp(WHITE, 0.45);
    orb.scale.setScalar(0.10 * (1 + 0.1 * Math.sin(time * 2.0)) * (orbTouched ? 1.25 : 1));
  }
  return { update, select, toggle, open: () => setOpen(true), close, dirty() { need = true; }, get isOpen() { return open; },
    get state() { return { open, tab, fade, orbA, btns: btns.length }; }, setTab(t) { tab = t; need = true; }, press, get btns() { return btns; } };
})();

/* ------------------------------------------------------------------ menú 2D */
const ui = (() => {
  const gear = document.getElementById('gear');
  const panel = document.getElementById('panel');
  const br = document.getElementById('p-brillo');
  const pu = document.getElementById('p-pulso');
  const es = document.getElementById('p-espacio');
  const de = document.getElementById('p-densidad');
  const vo = document.getElementById('p-volumen');
  let open = false, presenting = false;
  function setPressed(root, attr, val) {
    root.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.getAttribute(attr) === val ? 'true' : 'false'));
  }
  function label() {
    document.getElementById('v-brillo').textContent = prefs.brightness.toFixed(2).replace('.', ',');
    document.getElementById('v-pulso').textContent = prefs.pulse.toFixed(1).replace('.', ',') + ' / min';
    document.getElementById('v-espacio').textContent = prefs.space.toFixed(2).replace('.', ',');
    document.getElementById('v-densidad').textContent = prefs.density.toFixed(2).replace('.', ',');
    document.getElementById('v-volumen').textContent = prefs.volume.toFixed(2).replace('.', ',');
  }
  function sync() {
    setPressed(document.getElementById('opt-mode'), 'data-mode', String(prefs.mode));
    setPressed(document.getElementById('opt-scene'), 'data-scene', prefs.scene);
    setPressed(document.getElementById('opt-color'), 'data-color', prefs.color);
    setPressed(document.getElementById('opt-trunk'), 'data-trunk', prefs.trunk ? 'on' : 'off');
    setPressed(document.getElementById('opt-speed'), 'data-speed', prefs.speed);
    setPressed(document.getElementById('opt-sound'), 'data-sound', prefs.sound ? 'on' : 'off');
    br.value = prefs.brightness; pu.value = prefs.pulse; es.value = prefs.space; de.value = prefs.density;
    vo.value = prefs.volume;
    label();
  }
  function setOpen(v) {
    open = !!v;
    panel.hidden = !open;
    panel.classList.toggle('open', open);
    gear.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function applyMode(mode) {
    prefs.mode = mode;
    if (mode !== 'auto') { setState(parseInt(mode, 10)); snapParams(); }
    else nextAuto = clock.elapsedTime + AUTO_SECS;
    savePrefs(); sync();
  }
  gear.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); });
  gear.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (!presenting) setOpen(!open); });
  panel.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
  panel.addEventListener('click', (e) => { e.stopPropagation(); });
  panel.addEventListener('pointerup', (e) => { e.stopPropagation(); });
  document.getElementById('opt-mode').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mode]'); if (b) applyMode(b.getAttribute('data-mode'));
  });
  document.getElementById('opt-scene').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-scene]'); if (b) chooseScene(b.getAttribute('data-scene'));
  });
  document.getElementById('opt-color').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-color]'); if (b) chooseColor(b.getAttribute('data-color'));
  });
  document.getElementById('opt-trunk').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-trunk]'); if (b) chooseTrunk(b.getAttribute('data-trunk') === 'on');
  });
  document.getElementById('opt-speed').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-speed]'); if (!b) return;
    prefs.speed = b.getAttribute('data-speed'); savePrefs(); sync();
  });
  const slide = (el, key, fn) => {
    const go = () => { prefs[key] = parseFloat(el.value); fn && fn(); savePrefs(); label(); };
    el.addEventListener('input', go); el.addEventListener('change', go);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
  };
  slide(br, 'brightness'); slide(pu, 'pulse'); slide(es, 'space'); slide(de, 'density');
  slide(vo, 'volume', () => audio.applyPrefs());
  document.getElementById('opt-sound').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-sound]'); if (!b) return;
    prefs.sound = b.getAttribute('data-sound') !== 'off';
    unlockAudio(); audio.applyPrefs(); savePrefs(); sync();
  });
  sync();
  if (prefs.mode !== 'auto') { setState(parseInt(prefs.mode, 10)); snapParams(); }
  return {
    get open() { return open; },
    setOpen, sync, applyMode,
    setPresenting(v) {
      const now = !!v;
      if (presenting && !now && prefs.mode !== 'auto') { setState(parseInt(prefs.mode, 10)); snapParams(); }
      presenting = now;
      gear.style.display = presenting ? 'none' : 'block';
      if (presenting) setOpen(false);
    },
  };
})();

/* -------------------------------------------------------------------- inicio */
checkXR();
{
  const t0 = clock.elapsedTime;
  stepEnv(0, t0, true);
  for (let i = 0; i < 180; i++) update(1 / 60, t0 + i / 60);
  const warm = parseFloat(params.get('warm') || '0');
  for (let i = 0; i < warm * 60; i++) update(1 / 60, t0 + 3 + i / 60);
  nextAuto = clock.elapsedTime + AUTO_SECS;
}
renderer.setAnimationLoop(frame);
window.__cuerpoLuz = { setState, scene, vrMenu, env, orbit, chooseScene, chooseColor, chooseTrunk, chooseMode, params, STATES, prefs, ui, audio, clock, renderer, camera, get quality() { return quality; } };
