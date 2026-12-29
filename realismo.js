/* ====================================================================
   Realismo: «Orilla realista (HDRI)», «Orilla · trazado de rayos»,
   «Cosmos real» y «Cosmos · trazado de rayos».
   Todo se carga solo cuando se elige el fondo. El visor nunca se mueve:
   se mueve el mundo, despacio.
   Imágenes (carpeta assets/): ver README, sección «Créditos de imágenes».
   ==================================================================== */
import * as THREE from 'three';

const GL_COMMON = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
vec2 eqUV(vec3 d){ d = normalize(d); return vec2(atan(d.x, -d.z) * 0.15915494 + 0.5, 0.5 + asin(clamp(d.y, -1.0, 1.0)) * 0.31830989); }
`;
// misma línea de orilla que la «Orilla de partículas» (las partículas nacen donde estaba el agua)
const GL_SHORE = `
float shoreZ(float x, float t){ return -1.9 + 0.32 * sin(x * 0.30 + t * 0.10) + 0.10 * sin(x * 1.1 - t * 0.17) + 0.22 * (0.5 + 0.5 * sin(t * 0.40 + x * 0.15)); }
`;
const GL_DISSOLVE_SKY = `
float skyCut(vec3 d, float fade, inout vec3 col){
  float n = vn(d.xz * 34.0 + d.y * 19.0) * 0.5 + vn(d.zy * 61.0 + d.x * 13.0) * 0.5;
  float cut = (1.0 - fade) * 1.15;
  col = mix(col, vec3(0.6, 0.88, 1.0), (1.0 - smoothstep(cut, cut + 0.07, n)) * 0.65 * step(0.001, 1.0 - fade));
  return n - cut;
}
float groundCut(vec2 q, float sea, float prog, inout vec3 col){
  float off = mix(0.10, 0.22, sea) + clamp(length(q) * 0.0012, 0.0, 0.1);
  float lt = clamp((prog - off) / 0.22, 0.0, 1.0);
  float n = vn(q * 2.3) * 0.55 + vn(q * 7.0) * 0.45;
  float cut = lt * 1.15;
  col = mix(col, vec3(0.6, 0.88, 1.0), (1.0 - smoothstep(cut, cut + 0.07, n)) * 0.65 * step(0.001, lt));
  return n - cut;
}
`;
const PREMUL = { transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false };

export const PAISAJES_16K = [
  { slug: 'secluded_beach',       name: 'Cala escondida',    cat: 'Playa',   dir: 'assets/playa16k/',                        prev: 'orilla_cielo_2k.jpg',                            sharedPrev: true },
  { slug: 'spiaggia_di_mondello', name: 'Playa de Mondello', cat: 'Playa',   dir: 'assets/paisajes16k/spiaggia_di_mondello/', prev: 'paisajes16k/spiaggia_di_mondello/prev.jpg' },
  { slug: 'simons_town_rocks',    name: 'Bahía de rocas',    cat: 'Costa',   dir: 'assets/paisajes16k/simons_town_rocks/',    prev: 'paisajes16k/simons_town_rocks/prev.jpg' },
  { slug: 'lakeside',             name: 'Lago luminoso',     cat: 'Lago',    dir: 'assets/paisajes16k/lakeside/',             prev: 'paisajes16k/lakeside/prev.jpg' },
  { slug: 'lakeside_sunrise',     name: 'Lago al alba',      cat: 'Lago',    dir: 'assets/paisajes16k/lakeside_sunrise/',     prev: 'paisajes16k/lakeside_sunrise/prev.jpg' },
  { slug: 'je_gray_02',           name: 'Bosque de rayos',   cat: 'Bosque',  dir: 'assets/paisajes16k/je_gray_02/',           prev: 'paisajes16k/je_gray_02/prev.jpg' },
  { slug: 'rainforest_trail',     name: 'Sendero tropical',  cat: 'Bosque',  dir: 'assets/paisajes16k/rainforest_trail/',     prev: 'paisajes16k/rainforest_trail/prev.jpg' },
  { slug: 'forest_slope',         name: 'Pinar soleado',     cat: 'Bosque',  dir: 'assets/paisajes16k/forest_slope/',         prev: 'paisajes16k/forest_slope/prev.jpg' },
  { slug: 'monks_forest',         name: 'Bosque verde',      cat: 'Bosque',  dir: 'assets/paisajes16k/monks_forest/',         prev: 'paisajes16k/monks_forest/prev.jpg' },
  { slug: 'blue_grotto',          name: 'Cascada secreta',   cat: 'Cascada', dir: 'assets/paisajes16k/blue_grotto/',          prev: 'paisajes16k/blue_grotto/prev.jpg' },
  { slug: 'alps_field',           name: 'Valle alpino',      cat: 'Montaña', dir: 'assets/paisajes16k/alps_field/',           prev: 'paisajes16k/alps_field/prev.jpg' },
  { slug: 'immenstadter_horn',    name: 'Cima de abetos',    cat: 'Montaña', dir: 'assets/paisajes16k/immenstadter_horn/',    prev: 'paisajes16k/immenstadter_horn/prev.jpg' },
  { slug: 'gamrig',               name: 'Mirador de pinos',  cat: 'Montaña', dir: 'assets/paisajes16k/gamrig/',               prev: 'paisajes16k/gamrig/prev.jpg' },
  { slug: 'rooitou_park',         name: 'Pradera esmeralda', cat: 'Pradera', dir: 'assets/paisajes16k/rooitou_park/',         prev: 'paisajes16k/rooitou_park/prev.jpg' },
  { slug: 'chinese_garden',       name: 'Estanque zen',      cat: 'Jardín',  dir: 'assets/paisajes16k/chinese_garden/',       prev: 'paisajes16k/chinese_garden/prev.jpg' },
  { slug: 'umhlanga_sunrise', name: 'Amanecer en la arena', cat: 'Playa', dir: 'assets/paisajes16k/umhlanga_sunrise/', prev: 'paisajes16k/umhlanga_sunrise/prev.jpg', aguaMask: 'assets/paisajes16k/umhlanga_sunrise/agua.jpg', agua: 'audio/agua/olas.mp3' },
  { slug: 'illovo_beach_balcony', name: 'Terraza sobre el mar', cat: 'Playa', dir: 'assets/paisajes16k/illovo_beach_balcony/', prev: 'paisajes16k/illovo_beach_balcony/prev.jpg', aguaMask: 'assets/paisajes16k/illovo_beach_balcony/agua.jpg', agua: 'audio/agua/brisa.mp3' },
  { slug: 'sundowner_overlook', name: 'Mirador del océano', cat: 'Costa', dir: 'assets/paisajes16k/sundowner_overlook/', prev: 'paisajes16k/sundowner_overlook/prev.jpg', aguaMask: 'assets/paisajes16k/sundowner_overlook/agua.jpg', agua: 'audio/agua/orilla.mp3' },
  { slug: 'witsand_beach', name: 'Playa infinita', cat: 'Playa', dir: 'assets/paisajes16k/witsand_beach/', prev: 'paisajes16k/witsand_beach/prev.jpg' },
  { slug: 'ingwe_beach_sunny', name: 'Dunas y nubes', cat: 'Playa', dir: 'assets/paisajes16k/ingwe_beach_sunny/', prev: 'paisajes16k/ingwe_beach_sunny/prev.jpg' },
  { slug: 'fransmanshoek_hill', name: 'Cabo del océano', cat: 'Costa', dir: 'assets/paisajes16k/fransmanshoek_hill/', prev: 'paisajes16k/fransmanshoek_hill/prev.jpg' },
  { slug: 'qwantani_sunset', name: 'Lago al atardecer', cat: 'Lago', dir: 'assets/paisajes16k/qwantani_sunset/', prev: 'paisajes16k/qwantani_sunset/prev.jpg' },
  { slug: 'bloem_field_sunrise', name: 'Llanura al alba', cat: 'Llanura', dir: 'assets/paisajes16k/bloem_field_sunrise/', prev: 'paisajes16k/bloem_field_sunrise/prev.jpg' },
  { slug: 'drakensberg_solitary_mountain', name: 'Meseta de montaña', cat: 'Montaña', dir: 'assets/paisajes16k/drakensberg_solitary_mountain/', prev: 'paisajes16k/drakensberg_solitary_mountain/prev.jpg' },
  { slug: 'aarfontein_broken_dam', name: 'Salar luminoso', cat: 'Salar', dir: 'assets/paisajes16k/aarfontein_broken_dam/', prev: 'paisajes16k/aarfontein_broken_dam/prev.jpg' },
  { slug: 'passendorf_snow', name: 'Llanura nevada', cat: 'Nieve', dir: 'assets/paisajes16k/passendorf_snow/', prev: 'paisajes16k/passendorf_snow/prev.jpg' },
];

export const VIDEOS_360 = [
  { slug: 'playa_turquesa', name: 'Playa turquesa', cat: 'Playa', src: 'assets/videos360/playa_turquesa.webm', prev: 'assets/videos360/playa_turquesa.jpg', res: '5760×2880', hasAudio: true,  desc: '5.7K · mar caribeño con sonido real' },
  { slug: 'costa_nordica',  name: 'Costa nórdica',  cat: 'Costa', src: 'assets/videos360/costa_nordica.mp4',   prev: 'assets/videos360/costa_nordica.jpg',  res: '3840×1920', hasAudio: true,  desc: '4K · orilla nórdica con sonido real' },
  { slug: 'playa_cielo',    name: 'Playa y cielo',  cat: 'Playa', src: 'assets/videos360/playa_cielo.mp4',     prev: 'assets/videos360/playa_cielo.jpg',    res: '3840×1920', hasAudio: false, desc: '4K · nubes y sol sobre la playa' },
  { slug: 'lago_bled',      name: 'Lago Bled',      cat: 'Lago',  src: 'assets/videos360/lago_bled.mp4',       prev: 'assets/videos360/lago_bled.jpg',      res: '3840×1920', hasAudio: false, desc: '4K · lago alpino en calma' },
];

export function initRealismo(ctx) {
  const { scene, renderer, prefs, head, ori, oriLocal, oriU, oriPlane, getYaw, uH } = ctx;
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1);
  const cache = {};
  function tex(name, kind, onReady) {
    if (cache[name]) { if (cache[name].ok) onReady && onReady(cache[name].t); else if (onReady) cache[name].cb.push(onReady); return cache[name].t; }
    const rec = { ok: false, cb: onReady ? [onReady] : [], t: null };
    cache[name] = rec;
    rec.t = loader.load('assets/' + name, (t) => { rec.ok = true; t.needsUpdate = true; rec.cb.forEach((f) => f(t)); rec.cb = []; },
      undefined, () => { console.warn('[realismo] no se pudo cargar', name); });
    const t = rec.t;
    if (kind === 'pano') { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; }
    else if (kind === 'pano-hi') { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = maxAniso; }
    else if (kind === 'tile') { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; }
    else if (kind === 'planet') { t.wrapS = THREE.RepeatWrapping; t.anisotropy = maxAniso; }
    else { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
    return t;
  }
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smo = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

  /* ------------------------------------------------ ORILLA (real y rayos) */
  const SUN = new THREE.Vector3(0.659, 0.530, -0.534).normalize();   // el sol de la foto HDRI (delante, a la derecha)
  const oriR = { ready: 0, need: 0, loaded: 0, anchorOn: false, lastT: 0 };
  const uSkyT = { value: null }, uSandC = { value: null }, uSandN = { value: null }, uWaterN = { value: null };
  const uInvM = { value: new THREE.Matrix4() }, uOff = { value: new THREE.Vector2() }, uReady = { value: 0 }, uSkyFade = { value: 1 };
  const uSun = { value: SUN };
  const anchor = new THREE.Vector2();
  const maxTexSize = (renderer.capabilities && renderer.capabilities.maxTextureSize) || 4096;
  function loadOri(rt) {
    if (oriR.requested) return; oriR.requested = true;
    const parts = ['orilla_cielo_2k.jpg', 'arena_color.jpg', 'arena_normal.jpg', 'agua_normal.jpg'];
    const done = () => { oriR.loaded++; };
    uSkyT.value = tex(parts[0], 'pano', done);
    uSandC.value = tex(parts[1], 'tile', done);
    uSandN.value = tex(parts[2], 'tile', done);
    uWaterN.value = tex(parts[3], 'tile', done);
    // Mejora progresiva a cielo 8K (8192x4096) si la GPU/visor lo soporta, o 4K en equipos con límite 4096
    const hiName = maxTexSize >= 8192 ? 'orilla_cielo_8k.jpg' : maxTexSize >= 4096 ? 'orilla_cielo_4k.jpg' : null;
    if (hiName) {
      tex(hiName, 'pano-hi', (tHi) => {
        uSkyT.value = tHi;
        oriR.skyRes = maxTexSize >= 8192 ? '8k' : '4k';
      });
    }
  }
  // cielo de la foto (solo «realista»; el de «rayos» va dentro del propio trazado)
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(170, 48, 24), new THREE.ShaderMaterial({
    uniforms: { uSky: uSkyT, uFade: uSkyFade, uAlpha: { value: 0 }, uReady },
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform sampler2D uSky; uniform float uFade, uAlpha, uReady;
${GL_COMMON}${GL_DISSOLVE_SKY}
void main(){
  vec3 d = normalize(vD);
  if (d.y < -0.013) discard;                       // bajo el horizonte solo está el suelo (que se disuelve)
  vec3 col = texture2D(uSky, eqUV(vec3(d.x, max(d.y, 0.003), d.z))).rgb;
  if (skyCut(d, uFade, col) < 0.0) discard;
  float a = uAlpha * uReady * smoothstep(0.0, 0.35, uFade); if (a < 0.01) discard;
  gl_FragColor = vec4(col * a, a);
}`,
    side: THREE.BackSide, depthTest: false, ...PREMUL,
  }));
  skyDome.renderOrder = -97; skyDome.frustumCulled = false; skyDome.visible = false; scene.add(skyDome);

  // arena PBR (color + normal) y agua con normales animadas, reflejo del cielo HDRI, Fresnel y absorción
  const realPlane = new THREE.Mesh(
    (() => { const g = new THREE.PlaneGeometry(280, 280, 1, 1); g.rotateX(-Math.PI / 2); return g; })(),
    new THREE.ShaderMaterial({
      uniforms: { uTime: oriU.uTime, uProg: oriU.uProg, uAlpha: oriU.uAlpha, uLocal: oriU.uLocal, uSky: uSkyT, uSandC, uSandN, uWaterN, uSun, uInvM, uOff, uReady },
      vertexShader: `varying vec3 vP, vMV; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vMV = mv.xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `precision highp float;
varying vec3 vP, vMV; uniform float uProg, uTime, uAlpha, uLocal, uReady;
uniform sampler2D uSky, uSandC, uSandN, uWaterN; uniform vec3 uSun; uniform mat4 uInvM; uniform vec2 uOff;
${GL_COMMON}${GL_SHORE}${GL_DISSOLVE_SKY}
vec3 skyC(vec3 d){ d.y = max(d.y, 0.004); return texture2D(uSky, eqUV(d)).rgb; }
void main(){
  vec2 q = vP.xz, w = q + uOff;
  float d = q.y - shoreZ(q.x, uTime);
  float sea = smoothstep(0.08, -0.08, d);
  vec3 camL = (uInvM * vec4(cameraPosition, 1.0)).xyz;
  vec3 toE = camL - vP; float dist = length(toE); vec3 V = toE / dist;
  vec2 suv = w * 0.5;
  float nearSand = smoothstep(26.0, 2.2, dist);
  float nearWater = smoothstep(38.0, 3.0, dist);
  vec3 sc = texture2D(uSandC, suv).rgb * 0.62 + texture2D(uSandC, suv * 0.173 + 0.37).rgb * 0.38;
  vec3 tn1 = texture2D(uSandN, suv).rgb * 2.0 - 1.0;
  vec3 tn2 = texture2D(uSandN, suv * 2.85 + vec2(0.41, -0.27)).rgb * 2.0 - 1.0;
  vec3 tn = mix(tn1, normalize(tn1 + tn2 * 0.55), nearSand);
  vec3 Ns = normalize(vec3(tn.x, tn.z * 1.4, -tn.y));
  float wet = smoothstep(1.65, 0.0, d);
  float wetFilm = smoothstep(0.85, 0.0, d);
  vec3 NsWet = normalize(mix(Ns, vec3(0.0, 1.0, 0.0), wetFilm * 0.65));
  float lam = max(dot(Ns, uSun), 0.0);
  vec3 H = normalize(uSun + V);
  vec3 sandCol = sc * (0.40 + 0.80 * lam) * mix(1.0, 0.56, wet);
  vec3 Rs = reflect(-V, NsWet); Rs.y = abs(Rs.y);
  float fresSand = (0.02 + 0.38 * pow(1.0 - max(dot(NsWet, V), 0.0), 4.0)) * wetFilm;
  sandCol = mix(sandCol, skyC(Rs), fresSand);
  sandCol += vec3(1.0, 0.95, 0.85) * pow(max(dot(NsWet, H), 0.0), 110.0) * wet * 0.52;
  float spark = pow(max(dot(Ns, H), 0.0), 150.0) * smoothstep(0.62, 0.95, vn(w * 24.0)) * nearSand * (1.0 - wet * 0.55);
  sandCol += vec3(1.0, 0.97, 0.90) * spark * 0.38;
  vec3 n1 = texture2D(uWaterN, w * 0.045 + vec2(uTime * 0.011, uTime * 0.007)).rgb * 2.0 - 1.0;
  vec3 n2 = texture2D(uWaterN, w * 0.13 + vec2(-uTime * 0.016, uTime * 0.010)).rgb * 2.0 - 1.0;
  vec3 n3 = texture2D(uWaterN, w * 0.41 + vec2(uTime * 0.024, -uTime * 0.019)).rgb * 2.0 - 1.0;
  vec3 nt = n1 + n2 * 0.72 + n3 * (0.34 * nearWater);
  float calm = mix(0.25, 1.0, smoothstep(0.0, 7.0, -d)) * mix(1.0, 0.45, smoothstep(30.0, 120.0, dist));
  vec3 Nw = normalize(vec3(nt.x * 0.56 * calm, nt.z + 1.55, -nt.y * 0.56 * calm));
  vec3 R = reflect(-V, Nw); R.y = abs(R.y);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(Nw, V), 0.0), 5.0);
  float depth = max(-d, 0.0);
  vec3 absorb = exp(-depth * vec3(0.38, 0.11, 0.08));
  vec3 bed = sc * 0.85 * (0.55 + 0.45 * lam);
  float ca = vn(w * 1.7 + uTime * 0.35) * vn(w * 2.3 - uTime * 0.27);
  bed *= 0.85 + 1.25 * pow(ca, 1.5) * smoothstep(8.0, 0.0, depth);
  vec3 body = bed * absorb + vec3(0.014, 0.105, 0.165) * (1.0 - absorb);
  float sd = max(dot(R, uSun), 0.0);
  float glintFade = mix(1.0, 0.45, smoothstep(25.0, 110.0, dist));
  vec3 water = mix(body, skyC(R), fres) + vec3(1.0, 0.94, 0.82) * (pow(sd, 750.0) * 4.8 * glintFade + pow(sd, 55.0) * 0.18);
  float foamTex = vn(w * 4.2 + vec2(uTime * 0.42, 0.0)) * 0.65 + vn(w * 11.5 - vec2(uTime * 0.25, uTime * 0.18)) * 0.35;
  float foamEdge = smoothstep(0.24, 0.0, abs(d + 0.04)) * smoothstep(0.24, 0.86, foamTex);
  float foamVeil = smoothstep(0.55, 0.0, abs(d + 0.22)) * 0.32 * vn(w * 6.5 + vec2(-uTime * 0.18, uTime * 0.22));
  float foamWave = smoothstep(0.85, 0.0, abs(d + 0.92 + 0.25 * sin(uTime * 0.4 + q.x * 0.3))) * 0.26 * vn(w * 5.2 - uTime * 0.3);
  float foam = clamp(foamEdge + foamVeil + foamWave, 0.0, 1.0);
  vec3 foamCol = mix(vec3(0.84, 0.90, 0.96), vec3(1.0, 0.98, 0.95), 0.55 + 0.45 * lam);
  vec3 col = mix(sandCol, water, sea) + foamCol * foam * 0.62;
  col = mix(col, skyC(vec3(-V.x, 0.008, -V.z)), smoothstep(42.0, 136.0, dist) * 0.88);
  if (groundCut(q, sea, uProg, col) < 0.0) discard;
  float a = uAlpha * uLocal * uReady; if (a < 0.02) discard;
  gl_FragColor = vec4(col * a, a);
}`,
      depthTest: true, ...PREMUL,
    }));
  realPlane.frustumCulled = false; realPlane.renderOrder = -30; realPlane.visible = false; oriLocal.add(realPlane);

  // trazado de rayos: cada píxel lanza un rayo contra el océano (campo de alturas, marcha + bisección),
  // rebota un rayo reflejado al cielo HDRI y un rayo refractado al fondo de arena (absorción + cáusticas)
  const rtDome = new THREE.Mesh(new THREE.SphereGeometry(150, 64, 32), new THREE.ShaderMaterial({
    uniforms: { uTime: oriU.uTime, uProg: oriU.uProg, uAlpha: oriU.uAlpha, uLocal: oriU.uLocal, uSky: uSkyT, uSandC, uSun, uInvM, uOff, uReady, uSkyFade },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float;
varying vec3 vP; uniform float uProg, uTime, uAlpha, uLocal, uReady, uSkyFade;
uniform sampler2D uSky, uSandC; uniform vec3 uSun; uniform mat4 uInvM; uniform vec2 uOff;
${GL_COMMON}${GL_SHORE}${GL_DISSOLVE_SKY}
vec3 skyC(vec3 d){ d.y = max(d.y, 0.004); return texture(uSky, eqUV(d)).rgb; }
float seaH(vec2 p, float amp, float det){
  float t = uTime; vec2 w = p + uOff;
  float h = 0.090 * sin(dot(w, vec2(0.04, 0.55)) + t * 0.95)
          + 0.055 * sin(dot(w, vec2(-0.29, 0.46)) + t * 1.15 + 1.7)
          + 0.035 * sin(dot(w, vec2(0.52, 0.80)) + t * 1.45 + 0.6)
          + 0.022 * sin(dot(w, vec2(-0.85, 1.10)) + t * 1.90 + 2.3);
  h += det * (0.045 * (vn(w * 0.85 + vec2(t * 0.30, t * 0.21)) - 0.5) + 0.022 * (vn(w * 2.1 - vec2(t * 0.42, -t * 0.17)) - 0.5));
  return h * amp;
}
float ampAt(vec2 p){ float d = p.y - shoreZ(p.x, uTime); return smoothstep(0.0, 6.0, -d) * 0.9 + 0.1; }
float surf(vec2 p){ float d = p.y - shoreZ(p.x, uTime); return d > 0.0 ? 0.012 * d : -0.02 + seaH(p, ampAt(p), 0.0); }
vec3 sandT(vec2 w, float lod){ return textureLod(uSandC, w * 0.5, lod).rgb * 0.62 + textureLod(uSandC, w * 0.0865 + 0.37, max(lod - 2.5, 0.0)).rgb * 0.38; }
void main(){
  vec3 ro = (uInvM * vec4(cameraPosition, 1.0)).xyz;
  vec3 rd = normalize(vP - ro);
  vec3 col; float sea = 0.0; vec2 qd = vec2(0.0); bool isSky = rd.y > -0.002;
  if (isSky) { col = skyC(rd); }
  else {
    float tTop = max((0.25 - ro.y) / rd.y, 0.0), tBot = min((-0.30 - ro.y) / rd.y, 400.0);
    float dt = (tBot - tTop) / 12.0, t = tTop, tPrev = tTop; bool hit = false;
    for (int i = 0; i < 12; i++) {
      t += dt; vec3 p = ro + rd * t;
      if (p.y - surf(p.xz) < 0.0) {
        float a = tPrev, b = t;
        for (int k = 0; k < 5; k++) { float m = 0.5 * (a + b); vec3 pm = ro + rd * m; if (pm.y - surf(pm.xz) < 0.0) b = m; else a = m; }
        t = 0.5 * (a + b); hit = true; break;
      }
      tPrev = t;
    }
    if (!hit) t = tBot;
    vec3 P = ro + rd * t; float dist = t; qd = P.xz;
    float d = P.z - shoreZ(P.x, uTime);
    sea = step(d, 0.0);
    vec2 w = P.xz + uOff;
    float lod = clamp(log2(max(1.0, dist * 0.55 / max(abs(rd.y), 0.04))), 0.0, 9.0);
    vec3 sc = sandT(w, lod);
    if (d > 0.0) {
      float wet = smoothstep(1.4, 0.0, d), film = smoothstep(0.35, 0.0, d);
      col = sc * (0.45 + 0.70 * max(uSun.y, 0.0)) * mix(1.0, 0.58, wet);
      vec3 R = reflect(rd, vec3(0.0, 1.0, 0.0));
      col = mix(col, skyC(R) * 0.7, film * 0.35);
      col += vec3(1.0, 0.95, 0.85) * pow(max(dot(R, uSun), 0.0), 120.0) * wet * 0.6;
    } else {
      float e = 0.05 + dist * 0.004, det = exp(-dist * 0.025), amp = ampAt(P.xz);
      float hC = seaH(P.xz, amp, det);
      vec3 N = normalize(vec3(hC - seaH(P.xz + vec2(e, 0.0), amp, det), e, hC - seaH(P.xz + vec2(0.0, e), amp, det)));
      vec3 R = reflect(rd, N); R.y = abs(R.y);
      float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, -rd), 0.0), 5.0);
      vec3 T = refract(rd, N, 0.75);
      float k = 0.085, a0 = -0.05 - k * 1.9;
      float s = clamp((a0 + k * P.z - P.y) / min(T.y - k * T.z, -0.02), 0.0, 60.0);
      vec3 B = P + T * s; vec2 wb = B.xz + uOff;
      vec3 bed = sandT(wb, lod) * 0.8;
      float ca = vn(wb * 1.6 + uTime * 0.33) * vn(wb * 2.2 - uTime * 0.27);
      bed *= 0.75 + 1.6 * pow(ca, 1.4) * exp(-s * 0.25);
      vec3 absorb = exp(-s * vec3(0.42, 0.12, 0.085));
      vec3 body = bed * absorb + vec3(0.012, 0.085, 0.15) * (1.0 - absorb);
      float sd = max(dot(R, uSun), 0.0);
      col = mix(body, skyC(R), fres) + vec3(1.0, 0.94, 0.82) * (pow(sd, 900.0) * 6.0 + pow(sd, 60.0) * 0.15);
      float foam = smoothstep(0.30, 0.0, abs(d + 0.06)) * (0.45 + 0.55 * vn(w * 3.5 + vec2(uTime * 0.5, 0.0)));
      foam += smoothstep(0.06, 0.12, hC) * 0.35 * vn(w * 4.0 - uTime * 0.2) * amp;
      col += vec3(0.92, 0.95, 1.0) * foam * 0.6;
    }
    col = mix(col, skyC(vec3(rd.x, 0.01, rd.z)), smoothstep(45.0, 160.0, dist) * 0.85);
  }
  float a = uAlpha * uLocal * uReady;
  if (isSky) { if (skyCut(rd, uSkyFade, col) < 0.0) discard; a = uAlpha * uReady * smoothstep(0.0, 0.35, uSkyFade); }
  else if (groundCut(qd, sea, uProg, col) < 0.0) discard;
  if (a < 0.02) discard;
  gl_FragColor = vec4(col * a, a);
}`,
    side: THREE.BackSide, depthTest: false, ...PREMUL,
  }));
  rtDome.renderOrder = -96; rtDome.frustumCulled = false; rtDome.visible = false; oriLocal.add(rtDome);

  function updateOrillaReal(dt, time) {
    const id = prefs.scene;
    if (id === 'orilla' || id === 'orilla-real' || id === 'orilla-rt') ori.variant = id;
    const v = ori.variant || 'orilla';
    const want = id === v && v !== 'orilla';
    const vis = ori.vis > 0.01 && v !== 'orilla';
    if (!vis) { skyDome.visible = realPlane.visible = rtDome.visible = false; oriR.anchorOn = false; return false; }
    loadOri();
    const allIn = oriR.loaded >= 4;
    uReady.value += ((allIn ? 1 : 0) - uReady.value) * (1 - Math.exp(-dt / 0.7));
    // anclar las texturas al suelo real (al inclinarte no se desliza la arena)
    if (want && (!oriR.anchorOn || ori.t < oriR.lastT - 0.5)) { anchor.set(head.x, head.z); oriR.anchorOn = true; }
    oriR.lastT = ori.t;
    const yaw = ori.yaw || 0, dx = head.x - anchor.x, dz = head.z - anchor.y;
    uOff.value.set(dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw));
    oriLocal.updateMatrixWorld(true);
    uInvM.value.copy(oriLocal.matrixWorld).invert();
    const p = ori.p, u = clamp((p - 0.30) / 0.42, 0, 1), q = 1 - u * u * (3 - 2 * u);
    uSkyFade.value = q;
    const rd = uReady.value > 0.98;
    if (oriPlane && rd) oriPlane.visible = false;           // la orilla estilizada solo mientras cargan las imágenes
    const local = oriU.uLocal.value > 0.02;
    skyDome.visible = v === 'orilla-real' && q > 0.002 && uReady.value > 0.01;
    skyDome.position.copy(head); skyDome.rotation.y = yaw;
    skyDome.material.uniforms.uAlpha.value = ori.vis;
    realPlane.visible = v === 'orilla-real' && local && p < 0.60 && uReady.value > 0.01;
    rtDome.visible = v === 'orilla-rt' && local && p < 0.72 && uReady.value > 0.01;
    return rtDome.visible;
  }

  /* ----------------------------------------------------- COSMOS (real y rayos) */
  const cos = { vis: 0, on: false, kind: 'cosmos-real', t: 0, yaw: 0, shift: 0, anchor: new THREE.Vector3(), stars: 0, loaded: {}, tiltX: -0.55, tiltY: 0, tiltZ: 0.35 };
  const uStars = { value: null }, uSkyRot = { value: new THREE.Matrix3() }, uStarGain = { value: 1 }, uStarA = { value: 0 };
  const cosSkyGrp = new THREE.Group(); cosSkyGrp.visible = false; scene.add(cosSkyGrp);
  const cosWorld = new THREE.Group(); cosWorld.visible = false; scene.add(cosWorld);
  const GL_STARS = `uniform sampler2D uStars; uniform mat3 uSkyRot; uniform float uStarGain;
vec3 starC(vec3 dW){ vec3 d = uSkyRot * dW; return texture(uStars, eqUV(d)).rgb * uStarGain; }`;
  const starSky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 24), new THREE.ShaderMaterial({
    uniforms: { uStars, uSkyRot, uStarGain, uA: uStarA },
    vertexShader: `varying vec3 vD; void main(){ vD = mat3(modelMatrix) * position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform float uA;
${GL_COMMON}${GL_STARS}
void main(){ vec3 c = starC(normalize(vD)); gl_FragColor = vec4(c * uA, uA); }`,
    side: THREE.BackSide, depthTest: false, ...PREMUL,
  }));
  starSky.renderOrder = -97; starSky.frustumCulled = false; cosSkyGrp.add(starSky);

  // nebulosas del Hubble (fotos reales), muy lejos, con borde suave
  function nebQuad(file, dir, size, aspect, gain) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size * aspect, size), new THREE.ShaderMaterial({
      uniforms: { uMap: { value: null }, uA: { value: 0 }, uGain: { value: gain } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `precision mediump float; varying vec2 vUv; uniform sampler2D uMap; uniform float uA, uGain;
void main(){ vec3 c = texture2D(uMap, vUv).rgb; c = max(c - 0.035, 0.0) * uGain;
  vec2 e = abs(vUv - 0.5) * 2.0; float m = (1.0 - smoothstep(0.55, 1.0, e.x)) * (1.0 - smoothstep(0.55, 1.0, e.y)) * (1.0 - smoothstep(0.75, 1.0, length(e) * 0.85));
  gl_FragColor = vec4(c * m * uA, 1.0); }`,
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    }));
    m.position.copy(dir.clone().normalize().multiplyScalar(175)); m.lookAt(0, 0, 0);
    m.renderOrder = -94; m.frustumCulled = false; m.userData.file = file;
    cosSkyGrp.add(m); return m;
  }
  const nebs = [
    nebQuad('neb_pilares.jpg', new THREE.Vector3(-0.62, 0.32, -0.72), 70, 1920 / 1799, 1.1),
    nebQuad('neb_carina.jpg', new THREE.Vector3(0.78, 0.20, -0.55), 72, 1920 / 1304, 1.05),
  ];
  // planetas con mapas reales y luz del sol
  const SUN_L = new THREE.Vector3(0.55, 0.30, 0.78).normalize();   // el sol queda detrás-derecha: caras iluminadas
  const uSunW = { value: new THREE.Vector3() };
  function planet(file, kind, r) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: null }, uL: uSunW, uKind: { value: kind }, uA: { value: 0 } },
      vertexShader: `varying vec3 vN, vW; varying vec2 vUv;
void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp float; varying vec3 vN, vW; varying vec2 vUv; uniform sampler2D uMap; uniform vec3 uL; uniform float uKind, uA;
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW); vec3 tx = texture2D(uMap, vUv).rgb;
  float ndl = dot(N, uL);
  vec3 col;
  if (uKind < 0.5) {
    col = tx * (0.012 + 1.15 * smoothstep(-0.06, 0.3, ndl) * (0.3 + 0.7 * max(ndl, 0.0)));
    float ocean = smoothstep(0.03, 0.15, tx.b - max(tx.r, tx.g));
    col += vec3(1.0, 0.95, 0.85) * pow(max(dot(N, normalize(uL + V)), 0.0), 50.0) * ocean * 0.55 * step(0.0, ndl);
    col += vec3(0.30, 0.55, 1.0) * pow(1.0 - max(dot(N, V), 0.0), 2.6) * smoothstep(-0.25, 0.45, ndl) * 0.85;
  } else if (uKind < 1.5) {
    col = tx * (0.008 + 1.2 * max(ndl, 0.0));
  } else {
    col = tx * (0.01 + 1.1 * smoothstep(-0.05, 0.35, ndl)) * (0.55 + 0.45 * pow(max(dot(N, V), 0.0), 0.45));
  }
  gl_FragColor = vec4(col * uA, uA);
}`,
      transparent: true, premultipliedAlpha: true, depthWrite: true, depthTest: true, toneMapped: false,
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), mat);
    m.scale.setScalar(r); m.renderOrder = -20; m.frustumCulled = false; m.userData.file = file;
    cosWorld.add(m); return m;
  }
  const earth = planet('tierra_2k.jpg', 0, 5.5), moon = planet('luna_2k.jpg', 1, 1.5), jup = planet('jupiter_1k.jpg', 2, 16);
  earth.rotation.z = 0.41;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(5.5 * 1.045, 48, 24), new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0 }, uL: uSunW },
    vertexShader: `varying vec3 vN, vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision mediump float; varying vec3 vN, vW; uniform float uA; uniform vec3 uL;
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float f = 1.0 - abs(dot(N, V));
  float a = pow(f, 4.0) * smoothstep(-0.3, 0.5, dot(N, uL)) * uA; gl_FragColor = vec4(vec3(0.35, 0.6, 1.0) * a, 1.0); }`,
    transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));
  halo.renderOrder = -19; halo.frustumCulled = false; cosWorld.add(halo);
  const PLAN = [
    { m: earth, x: -12, y: 1.4, z0: -70, lo: -150, hi: 50 },
    { m: moon, x: 7.5, y: 3.4, z0: -125, lo: -150, hi: 50 },
    { m: jup, x: 36, y: 10, z0: -150, lo: -230, hi: 80 },
  ];
  // polvo de viaje (paralaje real: está en el mundo y pasa a tu lado)
  const DUST_N = 900, DB = new THREE.Vector3(36, 20, 70);
  const dustG = new THREE.BufferGeometry();
  { const P = new Float32Array(DUST_N * 3), S = new Float32Array(DUST_N);
    for (let i = 0; i < DUST_N; i++) { P[i * 3] = (Math.random() - 0.5) * DB.x; P[i * 3 + 1] = (Math.random() - 0.5) * DB.y; P[i * 3 + 2] = (Math.random() - 0.5) * DB.z; S[i] = Math.random(); }
    dustG.setAttribute('position', new THREE.BufferAttribute(P, 3)); dustG.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
    dustG.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); }
  const dustMat = new THREE.ShaderMaterial({
    uniforms: { uH, uShift: { value: 0 }, uHeadL: { value: new THREE.Vector3() }, uB: { value: DB }, uA: { value: 0 } },
    vertexShader: `attribute float aSeed; uniform float uH, uShift, uA; uniform vec3 uHeadL, uB; varying float vA;
void main(){
  vec3 p = position; p.z += uShift;
  p = mod(p - uHeadL + uB * 0.5, uB) - uB * 0.5 + uHeadL;
  vec3 rel = p - uHeadL; vec3 e = abs(rel) / (uB * 0.5);
  float edge = 1.0 - smoothstep(0.7, 1.0, max(e.x, max(e.y, e.z)));
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  float dist = length(mv.xyz);
  vA = uA * edge * smoothstep(0.6, 1.6, dist) * (0.5 + 0.5 * aSeed);
  gl_PointSize = clamp((0.018 + 0.02 * aSeed) * projectionMatrix[1][1] * uH * 0.5 / max(gl_Position.w, 0.1), 1.3, 12.0);
}`,
    fragmentShader: `precision mediump float; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = exp(-r * r * 3.5); gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * a * vA, 1.0); }`,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
  });
  const dust = new THREE.Points(dustG, dustMat); dust.frustumCulled = false; dust.renderOrder = -10; cosWorld.add(dust);

  // agujero negro trazado por rayos: lente gravitatoria real sobre el mapa de estrellas + disco de acreción
  const BH_R = 12, BH_BOUND = 16;
  const uBHC = { value: new THREE.Vector3() }, uTilt = { value: new THREE.Matrix3() };
  const bh = new THREE.Mesh(new THREE.SphereGeometry(BH_R, 48, 24), new THREE.ShaderMaterial({
    uniforms: { uStars, uSkyRot, uStarGain, uC: uBHC, uTilt, uScale: { value: BH_R / BH_BOUND }, uTime: { value: 0 }, uA: { value: 0 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp float; varying vec3 vW; uniform vec3 uC; uniform mat3 uTilt; uniform float uScale, uTime, uA;
${GL_COMMON}${GL_STARS}
const float BOUND = ${BH_BOUND.toFixed(1)};
void main(){
  vec3 rdw = normalize(vW - cameraPosition);
  vec3 pos = uTilt * ((cameraPosition - uC) / uScale);
  vec3 dir = uTilt * rdw;
  float b = dot(pos, dir), c = dot(pos, pos) - BOUND * BOUND, disc = b * b - c;
  if (disc < 0.0) discard;
  pos += dir * max(-b - sqrt(disc), 0.0);
  vec3 vel = dir; vec3 hv = cross(pos, vel); float h2 = dot(hv, hv); float impact = sqrt(h2);
  vec3 col = vec3(0.0); float al = 0.0; bool cap = false;
  for (int i = 0; i < 90; i++) {
    float r2 = dot(pos, pos), r = sqrt(r2);
    if (r < 1.0) { cap = true; break; }
    float dt = clamp(0.11 * r, 0.035, 1.2);
    vec3 nvel = vel - 1.5 * h2 * pos / (r2 * r2 * r) * dt;
    vec3 npos = pos + nvel * dt;
    if (pos.y * npos.y < 0.0) {
      vec3 xc = mix(pos, npos, pos.y / (pos.y - npos.y));
      float rc = length(xc.xz);
      if (rc > 2.3 && rc < 9.5) {
        float phi = atan(xc.z, xc.x), om = 1.4 / pow(rc, 1.5), ph = phi - uTime * om;
        vec2 p2 = vec2(cos(ph), sin(ph)) * rc;
        float ring = vn(p2 * 1.5) * 0.55 + vn(p2 * 4.2 + 7.0) * 0.30 + 0.15 * sin(rc * 6.0 - uTime * 0.2);
        vec3 vorb = normalize(vec3(-xc.z, 0.0, xc.x));
        float beta = 0.5 / sqrt(rc);
        float g = 1.0 / (1.0 - beta * dot(vorb, -normalize(nvel)));
        float I = pow(2.6 / rc, 1.6) * (0.35 + 0.9 * ring) * smoothstep(2.3, 3.0, rc) * smoothstep(9.5, 6.0, rc) * clamp(g * g * g, 0.2, 4.0);
        vec3 tc = mix(vec3(1.0, 0.38, 0.10), vec3(1.0, 0.90, 0.72), smoothstep(8.0, 2.6, rc));
        tc = mix(tc, vec3(0.75, 0.85, 1.0), clamp(g - 1.0, 0.0, 0.6));
        float da = clamp(I * 0.85, 0.0, 1.0);
        col += (1.0 - al) * tc * I * 1.25; al += (1.0 - al) * da;
      }
    }
    pos = npos; vel = nvel;
    if (al > 0.98) break;
    if (r > BOUND + 0.5 && dot(pos, vel) > 0.0) break;
  }
  vec3 bg = vec3(0.0);
  if (!cap) {
    vec3 outD = normalize(normalize(vel) * uTilt);
    float e = smoothstep(0.38 * BOUND, 0.99 * BOUND, impact);
    bg = starC(normalize(mix(outD, rdw, e)));
  }
  col += (1.0 - al) * bg;
  gl_FragColor = vec4(col * uA, uA);
}`,
    depthTest: false, ...PREMUL,
  }));
  bh.renderOrder = -93; bh.frustumCulled = false; cosWorld.add(bh);

  // nebulosa volumétrica (raymarch dentro de su esfera)
  const NB_R = 18;
  const uNBC = { value: new THREE.Vector3() };
  const nebVol = new THREE.Mesh(new THREE.SphereGeometry(NB_R, 40, 20), new THREE.ShaderMaterial({
    uniforms: { uC: uNBC, uR: { value: NB_R }, uTime: { value: 0 }, uA: { value: 0 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp float; varying vec3 vW; uniform vec3 uC; uniform float uR, uTime, uA;
${GL_COMMON}
float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
const vec3 S = vec3(0.12, 0.05, 0.10);
void main(){
  vec3 ro = (cameraPosition - uC) / uR, rd = normalize(vW - cameraPosition);
  float b = dot(ro, rd), c = dot(ro, ro) - 1.0, disc = b * b - c;
  if (disc < 0.0) discard;
  float sq = sqrt(disc), t0 = max(-b - sq, 0.0), t1 = -b + sq;
  const int N = 18;
  float dt = (t1 - t0) / float(N);
  float t = t0 + h21(gl_FragCoord.xy) * dt;
  vec3 col = vec3(0.0); float T = 1.0;
  for (int i = 0; i < N; i++) {
    vec3 p = ro + rd * t; float r = length(p);
    vec3 q = p * 2.1 + vec3(0.0, uTime * 0.006, 0.0);
    float n1 = vn3(q), n2 = vn3(q * 2.4 + 3.1);
    float ridge = 1.0 - abs(n1 * 2.0 - 1.0); ridge *= ridge;
    float dn = max(ridge * 0.75 + n2 * 0.45 - 0.55, 0.0) * 4.2 * (1.0 - smoothstep(0.40, 1.0, r));
    if (dn > 0.001) {
      vec3 em = mix(vec3(1.0, 0.22, 0.32), vec3(0.12, 0.70, 0.90), smoothstep(0.2, 0.8, r + 0.3 * p.y + 0.25 * n2));
      em = mix(em, vec3(1.0, 0.75, 0.45), smoothstep(0.55, 0.9, n2) * 0.35);
      vec3 sp = p - S; float star = 0.35 / (0.05 + dot(sp, sp) * 9.0);
      em *= 0.45 + star;
      float a = 1.0 - exp(-dn * dt * uR * 0.32);
      col += T * em * a * 1.15; T *= 1.0 - a;
      if (T < 0.03) break;
    }
    t += dt;
  }
  vec3 sp0 = ro + rd * max(dot(S - ro, rd), 0.0) - S;
  col += T * vec3(1.0, 0.95, 0.9) * 0.0035 / (0.0004 + dot(sp0, sp0));   // estrella del centro
  float al = 1.0 - T;
  gl_FragColor = vec4(col * uA, al * uA);
}`,
    depthTest: false, ...PREMUL,
  }));
  nebVol.renderOrder = -92; nebVol.frustumCulled = false; cosWorld.add(nebVol);

  const _m4 = new THREE.Matrix4(), _m4b = new THREE.Matrix4(), _v = new THREE.Vector3(), _hl = new THREE.Vector3();
  const DISK = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.20, 0.0, 0.16, 'XYZ'));
  function needCosTex(kind) {
    if (!cos.loaded.stars) { cos.loaded.stars = 1; uStars.value = tex('cosmos_estrellas_4k.jpg', 'pano', () => { cos.stars = 1; }); }
    if (kind === 'cosmos-real' && !cos.loaded.real) {
      cos.loaded.real = 1;
      for (const P of PLAN) P.m.material.uniforms.uMap.value = tex(P.m.userData.file, 'planet', () => { P.m.userData.ok = 1; });
      for (const n of nebs) n.material.uniforms.uMap.value = tex(n.userData.file, 'clamp', () => { n.userData.ok = 1; });
    }
  }
  function updateCosmos(dt, time) {
    const id = prefs.scene;
    const want = id === 'cosmos-real' || id === 'cosmos-rt';
    if (want) cos.kind = id;
    cos.vis += ((want ? 1 : 0) - cos.vis) * (1 - Math.exp(-dt / 1.2));
    const vis = cos.vis > 0.01;
    cosSkyGrp.visible = cosWorld.visible = vis;
    if (!vis) { cos.on = false; return false; }
    if (want && (!cos.on || cos.kindOn !== id)) {
      cos.on = true; cos.kindOn = id; cos.t = 0; cos.shift = 0;
      if (id === 'cosmos-rt') { cos.tiltX = 0.3; cos.tiltY = 1.2; cos.tiltZ = 0.2; }     // la Vía Láctea pasa detrás del agujero negro
      else { cos.tiltX = -0.55; cos.tiltY = 0; cos.tiltZ = 0.35; }
      cos.yaw = getYaw(); cos.anchor.set(head.x, 0, head.z);
    }
    needCosTex(cos.kind);
    cos.t += dt;
    const real = cos.kind === 'cosmos-real';
    const speed = real ? 0.55 : 0.25;
    cos.shift += dt * speed;
    // cielo: mapa de estrellas de la NASA, inclinado y girando muy despacio
    cosSkyGrp.position.copy(head);
    cosSkyGrp.rotation.set(0, cos.yaw, 0);
    _m4.makeRotationY(cos.yaw).multiply(_m4b.makeRotationX(cos.tiltX)).multiply(_m4b.makeRotationZ(cos.tiltZ)).multiply(_m4b.makeRotationY(cos.tiltY + cos.t * 0.0012));
    uSkyRot.value.setFromMatrix4(_m4).transpose();
    uStarGain.value = real ? 1.0 : 0.95;
    uStarA.value = cos.vis * (cos.stars ? 1 : 0);
    starSky.visible = cos.stars === 1;
    // marco de viaje
    cosWorld.position.copy(cos.anchor); cosWorld.rotation.set(0, cos.yaw, 0);
    cosWorld.updateMatrixWorld(true);
    _hl.copy(head); cosWorld.worldToLocal(_hl);
    uSunW.value.copy(SUN_L).applyAxisAngle(_v.set(0, 1, 0), cos.yaw);
    for (const n of nebs) { n.visible = real && !!n.userData.ok; n.material.uniforms.uA.value = cos.vis; }
    for (const P of PLAN) {
      const span = P.hi - P.lo;
      let z = P.z0 + cos.t * speed; z = P.lo + ((((z - P.lo) % span) + span) % span);
      P.m.position.set(P.x, P.y, z);
      const fade = smo(P.lo, P.lo + 30, z) * (1 - smo(P.hi - 25, P.hi, z));
      P.m.visible = real && !!P.m.userData.ok && fade > 0.003;
      P.m.material.uniforms.uA.value = cos.vis * fade;
      P.m.rotation.y += dt * (P.m === jup ? 0.012 : 0.02);
      if (P.m === earth) { halo.position.copy(earth.position); halo.visible = earth.visible; halo.material.uniforms.uA.value = cos.vis * fade * 0.9; }
    }
    dust.visible = true;
    dustMat.uniforms.uShift.value = cos.shift; dustMat.uniforms.uHeadL.value.copy(_hl);
    dustMat.uniforms.uA.value = cos.vis * (real ? 0.75 : 0.55);
    // trazado de rayos
    const rt = !real;
    bh.visible = nebVol.visible = rt && cos.stars === 1;
    if (rt) {
      const zb = -62 + 30 * smo(0, 150, cos.t);           // se acerca despacio y se queda delante
      bh.position.set(2.0, 3.2, zb);
      nebVol.position.set(-30, 9, -64);
      bh.updateMatrixWorld(); nebVol.updateMatrixWorld();
      bh.getWorldPosition(uBHC.value); nebVol.getWorldPosition(uNBC.value);
      _m4.makeRotationY(cos.yaw).multiply(DISK);
      uTilt.value.setFromMatrix4(_m4).transpose();
      bh.material.uniforms.uTime.value = time; bh.material.uniforms.uA.value = cos.vis;
      nebVol.material.uniforms.uTime.value = time; nebVol.material.uniforms.uA.value = cos.vis;
    }
    return rt && bh.visible;
  }

  /* ------------------------------------------------ BANCO PAISAJES 16K + PLAYA 16K (foto 360° pura) */
  const onP16Ready = ctx.onP16Ready || null;
  const PAISAJES_BY_SLUG = Object.fromEntries(PAISAJES_16K.map((p) => [p.slug, p]));
  function getPaisajeEntry(sceneId) {
    if (sceneId === 'playa-16k') return PAISAJES_16K[0];
    if (typeof sceneId === 'string' && sceneId.startsWith('paisaje:')) {
      return PAISAJES_BY_SLUG[sceneId.slice(8)] || null;
    }
    return null;
  }

  const uAguaMask = { value: null };
  const uAguaOn = { value: 0 };
  const uAguaTime = { value: 0 };
  let aguaMaskTex = null;
  function disposeAguaMask() { if (aguaMaskTex) { try { aguaMaskTex.dispose(); } catch (_) {} } aguaMaskTex = null; uAguaMask.value = null; }

  const p16 = {
    vis: 0, requested: false, activeSlug: null, activeName: '',
    prev: 0, hi: 0, hiFade: 0, faceSize: 0,
    cubeTex: null, prevTex: null, prevOwned: false,
    mode: 'none', loadToken: 0, disposedCount: 0,
  };
  const uP16Prev = { value: null };
  const uP16Cube = { value: null };
  const uP16PrevOk = { value: 0 };
  const uP16HiFade = { value: 0 };
  const uP16Alpha = { value: 0 };
  const glCtx = renderer.getContext ? renderer.getContext() : null;
  const maxCubeSize = (glCtx && glCtx.getParameter) ? glCtx.getParameter(glCtx.MAX_CUBE_MAP_TEXTURE_SIZE) : 4096;

  function disposeP16Textures() {
    if (p16.cubeTex) {
      try { p16.cubeTex.dispose(); } catch (_) {}
      p16.cubeTex = null;
      p16.disposedCount++;
    }
    if (p16.prevTex && p16.prevOwned) {
      try { p16.prevTex.dispose(); } catch (_) {}
    }
    p16.prevTex = null;
    p16.prevOwned = false;
    uP16Cube.value = null;
    uP16Prev.value = null;
    uP16PrevOk.value = 0;
    uP16HiFade.value = 0;
    p16.prev = 0;
    p16.hi = 0;
    p16.hiFade = 0;
    p16.faceSize = 0;
    p16.mode = 'none';
  }

  function loadPaisaje16k(entry) {
    if (!entry) return;
    if (p16.activeSlug === entry.slug && p16.requested) return;
    const tok = ++p16.loadToken;
    disposeP16Textures();
    p16.requested = true;
    p16.activeSlug = entry.slug;
    p16.activeName = entry.name;

    // 1) Previo instantáneo 2K para que el paisaje aparezca al momento
    if (entry.sharedPrev) {
      p16.prevOwned = false;
      p16.prevTex = tex(entry.prev, 'pano', (t) => {
        if (tok !== p16.loadToken) return;
        uP16Prev.value = t;
        p16.prev = 1;
        uP16PrevOk.value = 1;
      });
      uP16Prev.value = p16.prevTex;
    } else {
      const prevLoader = new THREE.TextureLoader();
      const pt = prevLoader.load(
        'assets/' + entry.prev,
        (t) => {
          if (tok !== p16.loadToken) { try { t.dispose(); } catch (_) {} return; }
          t.needsUpdate = true;
          uP16Prev.value = t;
          p16.prevTex = t;
          p16.prevOwned = true;
          p16.prev = 1;
          uP16PrevOk.value = 1;
        },
        undefined,
        () => { console.warn('[realismo] no se pudo cargar previo', entry.prev); }
      );
      pt.generateMipmaps = false;
      pt.minFilter = THREE.LinearFilter;
      pt.magFilter = THREE.LinearFilter;
      pt.wrapS = THREE.RepeatWrapping;
      pt.wrapT = THREE.ClampToEdgeWrapping;
      p16.prevTex = pt;
      p16.prevOwned = true;
      uP16Prev.value = pt;
    }

    // 1b) Máscara del mar (solo escenas con agua animada)
    disposeAguaMask();
    if (entry.aguaMask) {
      const mt = new THREE.TextureLoader().load(''.concat(entry.aguaMask), (t) => {
        if (tok !== p16.loadToken) { try { t.dispose(); } catch (_) {} return; }
        t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
        uAguaMask.value = t; aguaMaskTex = t;
      });
    }
    // 2) Cubemap 6 x 4096x4096 (resolución nativa 16K en el horizonte, 100,7 Mpx, cero costuras WebGL2)
    if (maxCubeSize >= 4096) {
      const cubeLoader = new THREE.CubeTextureLoader();
      cubeLoader.setPath(entry.dir);
      cubeLoader.load(
        ['px.jpg', 'nx.jpg', 'py.jpg', 'ny.jpg', 'pz.jpg', 'nz.jpg'],
        (cube) => {
          if (tok !== p16.loadToken) {
            try { cube.dispose(); } catch (_) {}
            p16.disposedCount++;
            return;
          }
          cube.generateMipmaps = true;
          cube.minFilter = THREE.LinearMipmapLinearFilter;
          cube.magFilter = THREE.LinearFilter;
          cube.anisotropy = maxAniso;
          cube.needsUpdate = true;
          uP16Cube.value = cube;
          p16.cubeTex = cube;
          p16.faceSize = (cube.image && cube.image[0]) ? (cube.image[0].naturalWidth || cube.image[0].width || 4096) : 4096;
          p16.hi = 1;
          p16.mode = 'cubemap-6x4096';
          if (onP16Ready) onP16Ready();
        },
        undefined,
        () => { console.warn('[realismo] no se pudo cargar cubemap', entry.dir); }
      );
    } else if (entry.slug === 'secluded_beach' && maxTexSize >= 8192) {
      tex('orilla_cielo_8k.jpg', 'pano-hi', (t8) => {
        if (tok !== p16.loadToken) return;
        uP16Prev.value = t8;
        p16.prev = 1;
        uP16PrevOk.value = 1;
        p16.mode = 'equirect-8k-fallback';
      });
    }
  }

  const playaDome = new THREE.Mesh(new THREE.SphereGeometry(165, 64, 32), new THREE.ShaderMaterial({
    uniforms: {
      uPrev: uP16Prev,
      uCube: uP16Cube,
      uPrevOk: uP16PrevOk,
      uHiFade: uP16HiFade,
      uAlpha: uP16Alpha,
      uBright: { value: 1 },
      uAguaMask, uAguaOn, uAguaTime,
    },
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float;
varying vec3 vD;
uniform sampler2D uPrev;
uniform samplerCube uCube;
uniform float uPrevOk, uHiFade, uAlpha, uBright;
uniform sampler2D uAguaMask;
uniform float uAguaOn, uAguaTime;
${GL_COMMON}
void main(){
  vec3 d = normalize(vD);
  vec3 ds = d;
  float mA = 0.0, glow = 0.0;
  if (uAguaOn > 0.001) {
    vec2 auv = eqUV(d);
    mA = texture2D(uAguaMask, auv).r * uAguaOn;
    if (mA > 0.002) {
      float t = uAguaTime;
      // oleaje lentísimo: desplazamiento vertical de pocos píxeles, dos ondas desfasadas
      float w = sin(auv.x * 95.0 + t * 0.21 + 1.7 * sin(auv.x * 23.0 - t * 0.07)) * 0.6
              + sin(auv.x * 41.0 - t * 0.13 + auv.y * 60.0) * 0.4;
      float dist = smoothstep(0.0, 0.035, 0.5 - auv.y); // más calma junto al horizonte
      ds.y += w * 0.0010 * mA * (0.30 + 0.70 * dist);
      ds = normalize(ds);
      // brillo que se desplaza despacio
      float g = vn(vec2(auv.x * 140.0 - t * 0.05, auv.y * 420.0 + t * 0.03));
      g = smoothstep(0.60, 0.90, g);
      glow = g * mA * (0.5 + 0.5 * sin(t * 0.17 + auv.x * 30.0));
    }
  }
  vec3 cPrev = uPrevOk > 0.5 ? texture2D(uPrev, eqUV(ds)).rgb : vec3(0.0);
  vec3 cHi = uHiFade > 0.001 ? textureCube(uCube, ds).rgb : cPrev;
  vec3 col = mix(cPrev, cHi, uHiFade) * uBright;
  if (glow > 0.0) col = col + (vec3(1.0) - col) * glow * 0.13;
  float ready = max(uPrevOk, uHiFade);
  float a = uAlpha * ready;
  if (a < 0.01) discard;
  gl_FragColor = vec4(col * a, a);
}`,
    side: THREE.BackSide, depthTest: false, ...PREMUL,
  }));
  playaDome.renderOrder = -97; playaDome.frustumCulled = false; playaDome.visible = false; scene.add(playaDome);

  function updatePlaya16k(dt, time) {
    const entry = getPaisajeEntry(prefs.scene);
    const want = !!entry;
    if (want) loadPaisaje16k(entry);
    p16.vis += ((want ? 1 : 0) - p16.vis) * (1 - Math.exp(-dt / 0.85));
    if (p16.hi) p16.hiFade = Math.min(1, p16.hiFade + dt / 0.65);
    uP16HiFade.value = p16.hiFade * p16.hiFade * (3 - 2 * p16.hiFade);
    uP16Alpha.value = p16.vis;
    const aEntry = getPaisajeEntry(prefs.scene);
    uAguaOn.value = (aEntry && aEntry.aguaMask && aguaMaskTex) ? 1 : 0;
    uAguaTime.value = time || 0;
    playaDome.material.uniforms.uBright.value = Math.min(1.4, Math.max(0.4, Number.isFinite(prefs.brightness) ? prefs.brightness : 1));
    playaDome.visible = p16.vis > 0.01 && (p16.prev === 1 || p16.hi === 1);
    if (playaDome.visible) {
      playaDome.position.copy(head);
      playaDome.rotation.set(0, 0, 0);
    } else if (!want && p16.vis < 0.005 && (p16.cubeTex || p16.requested)) {
      // Libera VRAM de las 6 caras 4K al salir de los paisajes 16K
      p16.loadToken++;
      disposeP16Textures();
      p16.requested = false;
      p16.activeSlug = null;
      p16.activeName = '';
    }
  }

  /* ------------------------------------------------ BANCO VÍDEOS 360° (cámara fija, carga bajo demanda) */
  const VIDEOS_BY_SLUG = Object.fromEntries(VIDEOS_360.map((v) => [v.slug, v]));
  function getVideoEntry(sceneId) {
    if (typeof sceneId === 'string' && sceneId.startsWith('video:')) {
      return VIDEOS_BY_SLUG[sceneId.slice(6)] || null;
    }
    return null;
  }

  const vid360 = {
    vis: 0, requested: false, activeSlug: null, activeName: '', activeRes: '',
    prev: 0, ready: 0, playing: 0, fade: 0, mutedFallback: false,
    videoEl: null, videoTex: null, prevTex: null,
    loadToken: 0, disposedCount: 0,
  };
  const uV360Prev = { value: null };
  const uV360Vid = { value: null };
  const uV360PrevOk = { value: 0 };
  const uV360Fade = { value: 0 };
  const uV360Alpha = { value: 0 };

  function disposeVideo360() {
    if (vid360.videoEl) {
      try {
        vid360.videoEl.pause();
        vid360.videoEl.removeAttribute('src');
        vid360.videoEl.load();
      } catch (_) {}
      vid360.videoEl = null;
    }
    if (vid360.videoTex) {
      try { vid360.videoTex.dispose(); } catch (_) {}
      vid360.videoTex = null;
      vid360.disposedCount++;
    }
    if (vid360.prevTex) {
      try { vid360.prevTex.dispose(); } catch (_) {}
      vid360.prevTex = null;
    }
    uV360Vid.value = null;
    uV360Prev.value = null;
    uV360PrevOk.value = 0;
    uV360Fade.value = 0;
    vid360.prev = 0;
    vid360.ready = 0;
    vid360.playing = 0;
    vid360.fade = 0;
    vid360.mutedFallback = false;
  }

  function syncVideoAudio() {
    const v = vid360.videoEl;
    if (!v) return;
    const entry = getVideoEntry(prefs.scene);
    const wantAudio = !!(entry && entry.hasAudio && prefs.sound !== false);
    if (!wantAudio) {
      v.muted = true;
      v.volume = 0;
    } else if (!vid360.mutedFallback) {
      v.muted = false;
      v.volume = Math.min(1, Math.max(0, (Number.isFinite(prefs.volume) ? prefs.volume * 2.2 : 0.45) * vid360.vis));
    }
  }

  function tryUnmuteVideoOnGesture() {
    if (!vid360.videoEl || !vid360.mutedFallback) return;
    const entry = getVideoEntry(prefs.scene);
    if (!entry || !entry.hasAudio || prefs.sound === false) return;
    vid360.mutedFallback = false;
    syncVideoAudio();
    try { vid360.videoEl.play().catch(() => {}); } catch (_) {}
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', tryUnmuteVideoOnGesture, { passive: true });
    window.addEventListener('keydown', tryUnmuteVideoOnGesture, { passive: true });
  }

  function loadVideo360(entry) {
    if (!entry) return;
    if (vid360.activeSlug === entry.slug && vid360.requested) return;
    const tok = ++vid360.loadToken;
    disposeVideo360();
    vid360.requested = true;
    vid360.activeSlug = entry.slug;
    vid360.activeName = entry.name;
    vid360.activeRes = entry.res || '';

    if (entry.prev) {
      loader.load(entry.prev, (t) => {
        if (tok !== vid360.loadToken) { try { t.dispose(); } catch (_) {} return; }
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.ClampToEdgeWrapping;
        t.minFilter = THREE.LinearFilter;
        t.magFilter = THREE.LinearFilter;
        vid360.prevTex = t;
        uV360Prev.value = t;
        uV360PrevOk.value = 1;
        vid360.prev = 1;
      });
    }

    const v = document.createElement('video');
    v.crossOrigin = 'anonymous';
    v.loop = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.preload = 'auto';
    const wantAudio = !!(entry.hasAudio && prefs.sound !== false);
    v.muted = !wantAudio;
    v.volume = wantAudio ? Math.min(1, Math.max(0, Number.isFinite(prefs.volume) ? prefs.volume * 2.2 : 0.45)) : 0;
    v.src = entry.src;
    vid360.videoEl = v;

    const vtex = new THREE.VideoTexture(v);
    vtex.colorSpace = THREE.SRGBColorSpace;
    vtex.wrapS = THREE.RepeatWrapping;
    vtex.wrapT = THREE.ClampToEdgeWrapping;
    vtex.minFilter = THREE.LinearFilter;
    vtex.magFilter = THREE.LinearFilter;
    vtex.generateMipmaps = false;
    vid360.videoTex = vtex;
    uV360Vid.value = vtex;

    const markReady = () => {
      if (tok !== vid360.loadToken) return;
      vid360.ready = 1;
      if (onP16Ready) onP16Ready();
    };
    v.addEventListener('canplay', markReady, { once: true });
    v.addEventListener('playing', () => {
      if (tok !== vid360.loadToken) return;
      vid360.ready = 1;
      vid360.playing = 1;
      if (onP16Ready) onP16Ready();
    });
    v.addEventListener('error', () => {
      if (tok !== vid360.loadToken) return;
      console.warn('[realismo] error cargando vídeo 360', entry.src);
    });

    const p = v.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        if (tok !== vid360.loadToken) return;
        vid360.mutedFallback = true;
        v.muted = true;
        v.play().catch(() => {});
      });
    }
  }

  const videoDome = new THREE.Mesh(new THREE.SphereGeometry(165, 64, 32), new THREE.ShaderMaterial({
    uniforms: {
      uPrev: uV360Prev,
      uVid: uV360Vid,
      uPrevOk: uV360PrevOk,
      uFade: uV360Fade,
      uAlpha: uV360Alpha,
      uBright: { value: 1 },
    },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'precision highp float;\nvarying vec3 vD;\nuniform sampler2D uPrev;\nuniform sampler2D uVid;\nuniform float uPrevOk, uFade, uAlpha, uBright;\n' + GL_COMMON + '\nvoid main(){\n  vec2 uv = eqUV(normalize(vD));\n  vec3 cPrev = uPrevOk > 0.5 ? texture2D(uPrev, uv).rgb : vec3(0.0);\n  vec3 cVid = uFade > 0.001 ? texture2D(uVid, uv).rgb : cPrev;\n  vec3 col = mix(cPrev, cVid, uFade) * uBright;\n  float ready = max(uPrevOk, uFade);\n  float a = uAlpha * ready;\n  if (a < 0.01) discard;\n  gl_FragColor = vec4(col * a, a);\n}',
    side: THREE.BackSide, depthTest: false, ...PREMUL,
  }));
  videoDome.renderOrder = -97; videoDome.frustumCulled = false; videoDome.visible = false; scene.add(videoDome);

  function updateVideo360(dt) {
    const entry = getVideoEntry(prefs.scene);
    const want = !!entry;
    if (want) {
      loadVideo360(entry);
      syncVideoAudio();
    }
    vid360.vis += ((want ? 1 : 0) - vid360.vis) * (1 - Math.exp(-dt / 0.85));
    if (vid360.ready) vid360.fade = Math.min(1, vid360.fade + dt / 0.55);
    uV360Fade.value = vid360.fade * vid360.fade * (3 - 2 * vid360.fade);
    uV360Alpha.value = vid360.vis;
    videoDome.material.uniforms.uBright.value = Math.min(1.4, Math.max(0.4, Number.isFinite(prefs.brightness) ? prefs.brightness : 1));
    videoDome.visible = vid360.vis > 0.02 && (vid360.prev === 1 || vid360.ready === 1);
    if (videoDome.visible) {
      videoDome.position.copy(head);
      videoDome.rotation.set(0, 0, 0);
    } else if (!want && vid360.requested && vid360.vis <= 0.02) {
      vid360.loadToken++;
      disposeVideo360();
      vid360.requested = false;
      vid360.activeSlug = null;
      vid360.activeName = '';
      vid360.activeRes = '';
    }
  }

  let fov = -1;
  function update(dt, time) {
    const rtA = updateOrillaReal(dt, time);
    const rtB = updateCosmos(dt, time);
    updatePlaya16k(dt, time);
    updateVideo360(dt, time);
    // en los modos de rayos, foveación fija (alivia los bordes en el Quest); si no, como siempre (0)
    const want = (rtA || rtB) ? 1 : 0;
    if (renderer.xr.isPresenting && want !== fov) { renderer.xr.setFoveation(want); fov = want; }
    if (!renderer.xr.isPresenting) fov = -1;
  }
  return { update, cos, oriR, p16, vid360, uReady, parts: { skyDome, realPlane, rtDome, starSky, bh, nebVol, earth, moon, jup, dust, playaDome, videoDome } };
}
