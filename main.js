// Cuerpo de luz · prototipo WebXR (una persona) · three.js r170
// Sin build: se sirve tal cual. Pensado para el navegador de Meta Quest 1/2/3.
import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

/* ---------------------------------------------------------------- renderer */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.setClearColor(0x000000, 1);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(1);              // máxima foveación: ahorra relleno en Quest
renderer.xr.setFramebufferScaleFactor(0.85); // los brillos suaves no necesitan resolución nativa

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 60);

/* ----------------------------------------------------------------- estados */
const C = (h) => new THREE.Color(h);
const STATES = [
  { name: 'Calma azul',      pal: [C(0x22d3ff), C(0x3b6bff), C(0x6ff3ff)], mirrorDist: 1.5,  spread: 1.0,  handRate: 1.0, coreScale: 1.0, white: 0.00, dissolve: 0, dust: 1.0, alpha: 1.0, lag: 1.0 },
  { name: 'Fusión violeta',  pal: [C(0x9a4dff), C(0xff4fd8), C(0x35c8ff)], mirrorDist: 0.10, spread: 1.05, handRate: 1.3, coreScale: 1.25, white: 0.05, dissolve: 0, dust: 1.2, alpha: 1.1, lag: 0.8 },
  { name: 'Disolución',      pal: [C(0xff7ab8), C(0x9a4dff), C(0x35c8ff)], mirrorDist: 1.9,  spread: 1.0,  handRate: 1.7, coreScale: 0.9, white: 0.00, dissolve: 1, dust: 1.8, alpha: 1.4, lag: 0.6 },
  { name: 'Luz blanca',      pal: [C(0xffffff), C(0xcfe6ff), C(0xffe3fb)], mirrorDist: 0.10, spread: 0.85, handRate: 1.2, coreScale: 1.8, white: 0.55, dissolve: 0, dust: 1.4, alpha: 0.6, lag: 1.0 },
];
const cur = {
  mirrorDist: 1.5, spread: 1, handRate: 1, coreScale: 1, white: 0, dissolve: 0, dust: 1, alpha: 1, lag: 1,
  c0: new THREE.Color(0x22d3ff), c1: new THREE.Color(0x3b6bff), c2: new THREE.Color(0x6ff3ff),
};
let stateIdx = Math.max(0, Math.min(3, parseInt(params.get('state') || '0', 10) || 0));
const NUM_KEYS = ['mirrorDist', 'spread', 'handRate', 'coreScale', 'white', 'dissolve', 'dust', 'alpha', 'lag'];
function snapParams() {
  const s = STATES[stateIdx];
  for (const k of NUM_KEYS) cur[k] = s[k];
  cur.c0.copy(s.pal[0]); cur.c1.copy(s.pal[1]); cur.c2.copy(s.pal[2]);
}
function stepParams(dt) {
  const s = STATES[stateIdx];
  const k = 1 - Math.exp(-dt / 0.9);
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
    tw = 0.55 + 0.45*sin(uTime*(0.6 + aSeed*1.2) + aSeed*50.0);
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
  c = mix(c, vec3(1.0), clamp(max(aWhite, uWhite), 0.0, 1.0));
  vCol = c * uTint;
}`;
const FRAG = /* glsl */`
precision mediump float;
varying vec3 vCol; varying float vA;
void main(){
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d) * 2.0;
  if (r > 1.0) discard;
  float a = (1.0 - r); a *= a; a *= (1.0 - 0.35*r);
  gl_FragColor = vec4(vCol, a * vA);
}`;

const shared = {
  uH: { value: 1400 }, uTime: { value: 0 }, uWhite: { value: 0 },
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
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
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
  const spec = [[0.085, 1.00, 1.0, 0.0], [0.28, 0.80, 0.60, 0.3], [0.75, 0.28, 0.18, 0.55],
                [0.030, 1.00, 1.0, 0.0], [0.11, 0.42, 0.40, 0.8], [0.030, 1.00, 1.0, 0.0], [0.11, 0.42, 0.40, 0.2]];
  spec.forEach((s, i) => { A.aSize.array[i] = s[0]; A.aAge.array[i] = 1 - s[1]; A.aWhite.array[i] = s[2]; A.aMix.array[i] = s[3]; A.aSeed.array[i] = 0.5; });
}
const coreMat = makeMaterial({ alpha: 0.95, maxPx: 220 });
const corePts = makePoints(coreGeo, coreMat);
const coreMatM = makeMaterial({ alpha: 0.85, maxPx: 220 });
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

/* --------------------------------------------------- etiqueta de texto (VR) */
const labelCanvas = document.createElement('canvas');
labelCanvas.width = 1024; labelCanvas.height = 256;
const labelTex = new THREE.CanvasTexture(labelCanvas);
const labelMat = new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
const label = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.225), labelMat);
label.renderOrder = 20; label.frustumCulled = false; scene.add(label);
let labelUntil = 0;
function showLabel(title, sub, secs = 4) {
  const ctx = labelCanvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 256);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#8fb4ff'; ctx.shadowBlur = 22;
  ctx.font = '600 84px system-ui, sans-serif'; ctx.fillText(title, 512, 120);
  if (sub) { ctx.font = '400 44px system-ui, sans-serif'; ctx.globalAlpha = 0.75; ctx.fillText(sub, 512, 200); ctx.globalAlpha = 1; }
  labelTex.needsUpdate = true;
  labelUntil = clock.elapsedTime + secs;
}

/* ------------------------------------------------------- entrada / estados */
const clock = new THREE.Clock();
let lastSwitch = -10;
const dotsEl = $('dots');
STATES.forEach(() => { const d = document.createElement('div'); d.className = 'dot'; dotsEl.appendChild(d); });
function refreshHud() {
  [...dotsEl.children].forEach((d, i) => d.classList.toggle('on', i === stateIdx));
  $('state').textContent = STATES[stateIdx].name;
}
function setState(i, announce = true) {
  stateIdx = (i + STATES.length) % STATES.length;
  refreshHud();
  if (announce) showLabel(STATES[stateIdx].name, `${stateIdx + 1} / ${STATES.length}`, 3.5);
}
function switchState(dir) {
  const now = clock.elapsedTime;
  if (now - lastSwitch < 0.6) return; // antirrebote
  lastSwitch = now;
  setState(stateIdx + dir);
}
$('next').addEventListener('click', () => switchState(1));
$('prev').addEventListener('click', () => switchState(-1));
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

/* --------------------------------------------- cámara de vista previa (ratón) */
const orbit = { az: 1.15, el: 0.10, r: 2.0, target: new THREE.Vector3(0, 1.25, -0.75) };
let drag = null;
canvas.addEventListener('pointerdown', (e) => { if (renderer.xr.isPresenting) return; drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  orbit.az -= dx * 0.006; orbit.el = clamp(orbit.el + dy * 0.004, -0.5, 1.0);
});
canvas.addEventListener('pointerup', () => { if (drag && drag.moved < 6) switchState(1); drag = null; });
canvas.addEventListener('wheel', (e) => { orbit.r = clamp(orbit.r * (1 + Math.sign(e.deltaY) * 0.08), 1.2, 6); e.preventDefault(); }, { passive: false });
function placePreviewCamera() {
  const { az, el, r, target } = orbit;
  camera.position.set(target.x + Math.sin(az) * Math.cos(el) * r, target.y + Math.sin(el) * r, target.z + Math.cos(az) * Math.cos(el) * r);
  camera.lookAt(target);
  // desplaza la escena hacia arriba para que los controles de abajo no la tapen
  camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.13, innerWidth, innerHeight);
}
function onResize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', onResize);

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
    head.set(Math.sin(time * 0.31) * 0.03, 1.6 + Math.sin(time * 0.5) * 0.015, 0);
    yaw = 0;
    handP[0].set(-0.28 + 0.18 * Math.sin(time * 0.7), 1.12 + 0.22 * Math.sin(time * 0.5 + 1.0), -0.32 - 0.16 * Math.cos(time * 0.6));
    handP[1].set(0.28 + 0.18 * Math.sin(time * 0.62 + 2.0), 1.12 + 0.22 * Math.sin(time * 0.46 + 3.0), -0.32 - 0.16 * Math.cos(time * 0.55 + 1.0));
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
  const n = Math.floor(body.n * quality);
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
    const f1 = time * (0.5 + sd * 0.8) + sd * 40;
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
    vx += Math.sin(py * 4 + time * 1.1 + i) * 0.25 * dt; vy += Math.sin(pz * 4 + time * 1.3 + i * 0.7) * 0.25 * dt; vz += Math.sin(px * 4 + time * 0.9 + i * 1.3) * 0.25 * dt;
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
  const sc = cur.coreScale * pulse;
  coreMat.uniforms.uPulse.value = sc; coreMatM.uniforms.uPulse.value = sc;
  const al = clamp(0.8 + 0.2 * pulse, 0.6, 1.2);
  coreMat.uniforms.uAlpha.value = 0.95 * al; coreMatM.uniforms.uAlpha.value = 0.85 * al;
}

function updateMirror() {
  const nx = -Math.sin(mirrorYaw), nz = -Math.cos(mirrorYaw);
  const cx = head.x + nx * cur.mirrorDist * 0.5, cz = head.z + nz * cur.mirrorDist * 0.5;
  const d = nx * cx + nz * cz;
  const m = new THREE.Matrix4().set(
    1 - 2 * nx * nx, 0, -2 * nx * nz, 2 * d * nx,
    0, 1, 0, 0,
    -2 * nx * nz, 0, 1 - 2 * nz * nz, 2 * d * nz,
    0, 0, 0, 1);
  for (const o of [bodyPtsM, handPtsM, corePtsM]) { o.matrix.copy(m); o.matrixWorld.copy(m); o.matrixWorldNeedsUpdate = false; }
}

function updateLabel(time) {
  const rem = labelUntil - time;
  labelMat.opacity = clamp(rem, 0, 1);
  label.visible = rem > 0;
  if (!label.visible) return;
  const fx = -Math.sin(bodyYaw), fz = -Math.cos(bodyYaw);
  label.position.set(head.x + fx * 1.15, head.y - 0.32, head.z + fz * 1.15);
  label.lookAt(head.x, head.y - 0.32, head.z);
}

let lastBreathText = '';
function update(dt, time) {
  readPose(dt, time);
  stepParams(dt);
  const ex = cur.dissolve * (0.5 - 0.5 * Math.cos(time * Math.PI * 2 / 18)); // ciclo expandir/desvanecer ~18 s
  const pulse = 1 + 0.30 * Math.sin(time * Math.PI * 2 / 10);                 // 6 ciclos por minuto
  shared.uTime.value = time; shared.uWhite.value = cur.white;
  bodyMat.uniforms.uAlpha.value = bodyMatM.uniforms.uAlpha.value = 0.10 * cur.alpha * (1 - 0.7 * ex);
  handMat.uniforms.uAlpha.value = handMatM.uniforms.uAlpha.value = 0.5 * cur.alpha * (1 - 0.3 * ex);
  dustMat.uniforms.uAlpha.value = 0.55 * cur.dust;
  updateBody(dt, time, ex);
  updateHands(dt, time, ex);
  updateCores(dt, time, pulse);
  updateMirror();
  updateLabel(time);
  dustGeo.setDrawRange(0, Math.floor(DUST_N * (0.5 + 0.5 * quality)));
  const bt = Math.cos(time * Math.PI * 2 / 10) >= 0 ? 'inspira' : 'espira';
  if (bt !== lastBreathText) { lastBreathText = bt; $('breath').textContent = bt; }
}

/* ------------------------------------------------------------ bucle y calidad */
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  const presenting = renderer.xr.isPresenting;
  if (!presenting) placePreviewCamera(); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  let H = renderer.domElement.height || 1000;
  if (presenting) {
    try {
      const s = renderer.xr.getSession(); const bl = s && s.renderState && s.renderState.baseLayer;
      H = bl && bl.framebufferHeight ? bl.framebufferHeight : 1400;
    } catch (e) { H = 1400; }
  }
  shared.uH.value = H;
  update(dt, time);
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
const enterBtn = $('enter'), msg = $('msg');
let xrSupported = false, currentSession = null;
async function checkXR() {
  if (!window.isSecureContext) { msg.textContent = 'VR necesita HTTPS: abre la página con https://'; return; }
  if (!navigator.xr) { msg.textContent = 'Este navegador no ofrece WebXR. Ábrelo en el navegador de tus Quest.'; return; }
  try { xrSupported = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { xrSupported = false; }
  msg.textContent = xrSupported ? '' : 'Aquí no hay VR disponible: es la vista previa. En las Quest, abre esta URL en su navegador.';
}
enterBtn.addEventListener('click', async () => {
  if (currentSession) { currentSession.end(); return; }
  if (!xrSupported) { await checkXR(); if (!xrSupported) return; }
  try {
    let session;
    try {
      session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    } catch (e) { session = await navigator.xr.requestSession('immersive-vr'); }
    currentSession = session;
    session.addEventListener('end', () => { currentSession = null; enterBtn.textContent = 'Entrar en VR'; $('hud').style.display = ''; body.init = false; });
    try { await renderer.xr.setSession(session); }
    catch (e) { renderer.xr.setReferenceSpaceType('local'); await renderer.xr.setSession(session); }
    body.init = false; // recolocar el cuerpo de luz sobre la posición real
    enterBtn.textContent = 'Salir de VR';
    showLabel('Respira', 'Gatillo o pellizco: cambiar estado', 7);
  } catch (e) {
    msg.textContent = 'No se pudo iniciar VR: ' + (e && e.message ? e.message : e);
  }
});

/* -------------------------------------------------------------------- inicio */
refreshHud();
checkXR();
// precalentar la simulación 3 s para que la nube ya esté formada al abrir
{
  const t0 = clock.elapsedTime;
  for (let i = 0; i < 180; i++) update(1 / 60, t0 + i / 60);
  const warm = parseFloat(params.get('warm') || '0');
  for (let i = 0; i < warm * 60; i++) update(1 / 60, t0 + 3 + i / 60);
}
if (params.get('hud') === '0') $('hud').style.display = 'none';
renderer.setAnimationLoop(frame);
window.__cuerpoLuz = { setState, STATES, get quality() { return quality; } };
