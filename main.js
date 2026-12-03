// Cuerpo de luz · prototipo WebXR (una persona) · three.js r170
// Sin build: se sirve tal cual. Pensado para el navegador de Meta Quest 1/2/3.
import * as THREE from 'three';

const params = new URLSearchParams(location.search);

const STORE = 'cuerpo-de-luz';
const SPEED = { lento: 0.4, medio: 1, rapido: 1.8 };
const prefs = { mode: 'auto', speed: 'lento', brightness: 1, pulse: 4, space: 1, density: 1, sound: true, volume: 0.2 };
try {
  const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
  if (raw && typeof raw === 'object') Object.assign(prefs, raw);
} catch (e) {}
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
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.setClearColor(0x000000, 1);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(0.5);            // foveación media: laterales menos borrosos
renderer.xr.setFramebufferScaleFactor(0.85); // los brillos suaves no necesitan resolución nativa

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
function snapParams() {
  const s = STATES[stateIdx];
  for (const k of NUM_KEYS) cur[k] = s[k];
  cur.c0.copy(s.pal[0]); cur.c1.copy(s.pal[1]); cur.c2.copy(s.pal[2]);
}
function stepParams(dt) {
  const s = STATES[stateIdx];
  const k = 1 - Math.exp(-dt / 2.0);
  for (const key of NUM_KEYS) cur[key] += (s[key] - cur[key]) * k;
  cur.c0.lerp(s.pal[0], k); cur.c1.lerp(s.pal[1], k); cur.c2.lerp(s.pal[2], k);
}
snapParams();

/* ------------------------------------------------------ shaders (sencillos) */
const VERT = /* glsl */`
attribute float aMix; attribute float aSize; attribute float aAge; attribute float aSeed; attribute float aWhite;
uniform float uH, uTime, uAlpha, uLifePow, uGrow, uAnimate, uPulse, uMaxPx, uWhite;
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
  c = mix(c, vec3(1.0), clamp(max(aWhite, uWhite), 0.0, 1.0) * 0.7);
  vCol = c * uTint;
}`;
const FRAG = /* glsl */`
precision mediump float;
uniform float uSoft;
varying vec3 vCol; varying float vA;
void main(){
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d) * 2.0;
  if (r > 1.0) discard;
  float a = (1.0 - r); a *= a; a *= (1.0 - 0.35*r);
  a *= vA;
  vec3 c = vCol * a;
  c = c / (vec3(1.0) + c * uSoft);
  gl_FragColor = vec4(c, 1.0);
}`;

const shared = {
  uH: { value: 1400 }, uTime: { value: 0 }, uWhite: { value: 0 }, uSoft: { value: 1.3 },
  uC0: { value: cur.c0 }, uC1: { value: cur.c1 }, uC2: { value: cur.c2 },
};
function makeMaterial(o = {}) {
  return new THREE.ShaderMaterial({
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
  ctrl.addEventListener('selectstart', () => switchState(1));   // gatillo o pellizco
  ctrl.addEventListener('squeezestart', () => switchState(-1)); // botón lateral (agarre)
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
let quality = 1, frameAcc = 0, frameCnt = 0, lastQ = 0;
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
  coreMat.uniforms.uAlpha.value = 0.7 * al; coreMatM.uniforms.uAlpha.value = 0.6 * al;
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
}

function update(dt, time) {
  readPose(dt, time);
  stepParams(dt);
  const ex = cur.dissolve * (0.5 - 0.5 * Math.cos(mt(time) * Math.PI * 2 / 18));
  const pulse = 1 + 0.22 * Math.sin(time * Math.PI * 2 * (prefs.pulse / 60));
  shared.uTime.value = mt(time); shared.uWhite.value = cur.white;
  shared.uSoft.value = 1.3 + 3.0 * cur.white;
  const br = prefs.brightness;
  bodyMat.uniforms.uAlpha.value = bodyMatM.uniforms.uAlpha.value = 0.09 * cur.alpha * br * (1 - 0.7 * ex);
  handMat.uniforms.uAlpha.value = handMatM.uniforms.uAlpha.value = 0.38 * cur.alpha * br * (1 - 0.3 * ex);
  dustMat.uniforms.uAlpha.value = 0.42 * cur.dust * br;
  updateBody(dt, time, ex);
  updateHands(dt, time, ex);
  updateCores(dt, time, pulse);
  updateMirror();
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
    setOpen,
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
  for (let i = 0; i < 180; i++) update(1 / 60, t0 + i / 60);
  const warm = parseFloat(params.get('warm') || '0');
  for (let i = 0; i < warm * 60; i++) update(1 / 60, t0 + 3 + i / 60);
  nextAuto = clock.elapsedTime + AUTO_SECS;
}
renderer.setAnimationLoop(frame);
window.__cuerpoLuz = { setState, STATES, prefs, ui, audio, clock, renderer, camera, get quality() { return quality; } };
