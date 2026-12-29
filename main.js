// Cuerpo de luz · prototipo WebXR (una persona) · three.js r170
// Sin build: se sirve tal cual. Pensado para el navegador de Meta Quest 1/2/3.
import * as THREE from 'three';
import GUION_RELOJ from './guion-visual.js';
import GUION_SANACION from './guion-sanacion.js';
import GUION_COSICO from './guion-cosmico.js';
import { initRealismo, PAISAJES_16K, VIDEOS_360 } from './realismo.js';

const params = new URLSearchParams(location.search);

const STORE = 'cuerpo-de-luz';
const SPEED = { lento: 0.4, medio: 1, rapido: 1.8 };
const SCENES = ['negro', 'universo', 'espacio-profundo', 'respiracion-estelar', 'horizonte-nocturno', 'aurora-cosmica', 'nebulosa-lejana', 'blanco', 'tonos', 'expansion', 'llega', 'abierto', 'atravesar', 'orilla', 'orilla-real', 'orilla-rt', 'playa-16k', 'cosmos-real', 'cosmos-rt'];
for (const _p of PAISAJES_16K) SCENES.push('paisaje:' + _p.slug);
for (const _v of VIDEOS_360) SCENES.push('video:' + _v.slug);
const isPaisaje16k = (id) => id === 'playa-16k' || (typeof id === 'string' && id.startsWith('paisaje:'));
const isVideo360 = (id) => typeof id === 'string' && id.startsWith('video:');
const ORI_IDS = ['orilla', 'orilla-real', 'orilla-rt'], COS_IDS = ['cosmos-real', 'cosmos-rt'];
const isOri = (id) => ORI_IDS.includes(id), isCos = (id) => COS_IDS.includes(id);
const SCENE_NAMES = { negro: 'Negro', universo: 'Universo', 'espacio-profundo': 'Espacio profundo', 'respiracion-estelar': 'Respiración estelar', 'horizonte-nocturno': 'Horizonte nocturno', 'aurora-cosmica': 'Aurora cósmica', 'nebulosa-lejana': 'Nebulosa lejana', blanco: 'Blanco infinito', tonos: 'Tonos suaves', expansion: 'Universo en expansión', llega: 'Universo que llega', abierto: 'Disolución en lo abierto', atravesar: 'Atravesar y ser el lugar', orilla: 'Orilla de partículas', 'orilla-real': 'Orilla realista (HDRI)', 'orilla-rt': 'Orilla · trazado de rayos (experimental)', 'playa-16k': 'Playa 16K', 'cosmos-real': 'Cosmos real', 'cosmos-rt': 'Cosmos · trazado de rayos (experimental)' };
for (const _p of PAISAJES_16K) SCENE_NAMES['paisaje:' + _p.slug] = _p.name;
for (const _v of VIDEOS_360) SCENE_NAMES['video:' + _v.slug] = _v.name;
const FRASES_DEFAULT = 'Soy luz\nRespiro en calma\nEl cuerpo se abre\nEstoy presente\nLa luz me recorre\nTodo se suaviza\nInspiro y suelto\nHay espacio en mí\nLa mente se calla\nBrillo en silencio\nEl aire me sostiene\nMe disuelvo en la calma';
function parseFrases(txt) { return String(txt || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean); }
const COLOR_IDS = ['estilo', 'azul', 'violeta', 'rosa', 'dorado', 'agua', 'blanco'];
const COLOR_NAMES = { estilo: 'Del estilo', azul: 'Azul', violeta: 'Violeta', rosa: 'Rosa', dorado: 'Dorado', agua: 'Verde agua', blanco: 'Blanco' };
const RESP_RHYTHMS = {
  '4-6': { id: '4-6', label: '4-6 · Relajante', inhale: 4, hold: 0, exhale: 6, period: 10 },
  '5-5': { id: '5-5', label: '5-5 · Coherencia', inhale: 5, hold: 0, exhale: 5, period: 10 },
  '4-7-8': { id: '4-7-8', label: '4-7-8 · Descanso', inhale: 4, hold: 7, exhale: 8, period: 19 },
};
const RESP_RHYTHM_IDS = ['4-6', '5-5', '4-7-8'];
const COSMIC_SPEEDS = {
  quieto: { id: 'quieto', label: 'Quieto', mult: 0.0 },
  lento: { id: 'lento', label: 'Lento', mult: 0.35 },
  suave: { id: 'suave', label: 'Suave', mult: 1.0 },
};
const COSMIC_SPEED_IDS = ['quieto', 'lento', 'suave'];
const COSMIC_SPEED_SCENES = ['espacio-profundo', 'respiracion-estelar', 'horizonte-nocturno', 'aurora-cosmica', 'nebulosa-lejana'];
const prefs = { ver: 2, meditation: 'personalizada', mode: '0', scene: 'negro', color: 'estilo', trunk: true, speed: 'lento', cosmicSpeed: 'suave', brightness: 1, pulse: 4, space: 1, density: 1, sound: true, volume: 0.2, paisajeCosmico: false, respRitmo: '4-6', respHaptica: true, auroraResp: false, nebulosaResp: false, frasesOn: false, frasesTexto: FRASES_DEFAULT, abiertoMin: 6.5, guia: 'sanacion', manosDeshacer: false, atravesarVar: 'plaza', orillaMin: 7, membrana: false, finalDissolve: false };
try {
  const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
  if (raw && typeof raw === 'object') { Object.assign(prefs, raw); if (raw.ver !== 2 && prefs.mode === 'auto') prefs.mode = '0'; }  // nada rota solo por defecto
} catch (e) {}
prefs.ver = 2;
prefs.meditation = prefs.meditation === 'guiada' ? 'guiada' : 'personalizada';
if (params.get('med') === 'guiada' || params.get('med') === 'personalizada') prefs.meditation = params.get('med');
let gOn = prefs.meditation === 'guiada';           // meditación guiada seleccionada
let gw = gOn ? 1 : 0, gPw = gOn ? 0 : 1;            // pesos visuales guiada / personalizada (se suavizan)
let gHm = 1, gCm = 1, gDm = 1;                      // multiplicadores guiados de manos, núcleo y polvo
if (typeof prefs.frasesTexto !== 'string') prefs.frasesTexto = FRASES_DEFAULT;
prefs.frasesOn = prefs.frasesOn === true || prefs.frasesOn === 'on' || prefs.frasesOn === 1;
if (!SCENES.includes(prefs.scene)) prefs.scene = 'negro';
if (!COLOR_IDS.includes(prefs.color)) prefs.color = 'estilo';
prefs.trunk = prefs.trunk !== false && prefs.trunk !== 'off' && prefs.trunk !== 0;
const fondo = params.get('fondo') || params.get('scene');
if (fondo === 'expansion' || fondo === 'expansión') prefs.scene = 'expansion';
else if (fondo === 'respiracion-estelar' || fondo === 'respiracion') prefs.scene = 'respiracion-estelar';
else if (fondo === 'horizonte-nocturno' || fondo === 'horizonte' || fondo === 'espejo-estelar' || fondo === 'salar') prefs.scene = 'horizonte-nocturno';
else if (fondo === 'aurora-cosmica' || fondo === 'aurora' || fondo === 'aurora-boreal') prefs.scene = 'aurora-cosmica';
else if (fondo === 'nebulosa-lejana' || fondo === 'nebulosa' || fondo === 'polvo-galactico') prefs.scene = 'nebulosa-lejana';
else if (fondo === 'espacio-profundo' || fondo === 'profundo' || fondo === 'universo-profundo') prefs.scene = 'espacio-profundo';
else if (fondo === 'llega' || fondo === 'universo-llega' || fondo === 'llegando') prefs.scene = 'llega';
else if (fondo === 'abierto' || fondo === 'disolucion' || fondo === 'disolución') prefs.scene = 'abierto';
else if (fondo === 'orilla-realista' || fondo === 'orilla-hdri' || fondo === 'mar-real') prefs.scene = 'orilla-real';
else if (fondo === 'playa-16k' || fondo === 'playa16k' || fondo === 'playa-real' || fondo === 'playa') prefs.scene = 'playa-16k';
else if (fondo && fondo.startsWith('paisaje:') && SCENES.includes(fondo)) prefs.scene = fondo;
else if (fondo && SCENES.includes('paisaje:' + fondo)) prefs.scene = 'paisaje:' + fondo;
else if (fondo && fondo.startsWith('video:') && SCENES.includes(fondo)) prefs.scene = fondo;
else if (fondo && SCENES.includes('video:' + fondo)) prefs.scene = 'video:' + fondo;
else if (fondo === 'orilla-rayos' || fondo === 'mar-rt') prefs.scene = 'orilla-rt';
else if (fondo === 'cosmos' || fondo === 'cosmos-realista') prefs.scene = 'cosmos-real';
else if (fondo === 'cosmos-rayos' || fondo === 'agujero-negro') prefs.scene = 'cosmos-rt';
else if (SCENES.includes(fondo)) prefs.scene = fondo;
const abiertoParam = parseFloat(params.get('abierto') || params.get('disol') || '');
if (abiertoParam >= 3 && abiertoParam <= 12) prefs.abiertoMin = abiertoParam;
prefs.abiertoMin = Math.min(12, Math.max(3, +prefs.abiertoMin || 6.5));
if (fondo === 'orilla' || fondo === 'mar') prefs.scene = 'orilla';
const orillaParam = parseFloat(params.get('orilla') || params.get('mar') || '');
if (orillaParam >= 3 && orillaParam <= 15) { prefs.orillaMin = orillaParam; if (!isOri(prefs.scene)) prefs.scene = 'orilla'; }
prefs.orillaMin = Math.min(15, Math.max(3, +prefs.orillaMin || 7));
prefs.membrana = prefs.membrana === true || prefs.membrana === 'on' || prefs.membrana === 1;
{ const mp = params.get('membrana'); if (mp === '1' || mp === 'on') prefs.membrana = true; if (mp === '0' || mp === 'off') prefs.membrana = false; }
if (!RESP_RHYTHM_IDS.includes(prefs.respRitmo)) prefs.respRitmo = '4-6';
{ const rp = params.get('ritmo'); if (RESP_RHYTHM_IDS.includes(rp)) prefs.respRitmo = rp; }
prefs.respHaptica = prefs.respHaptica !== false && prefs.respHaptica !== 'off' && prefs.respHaptica !== 0;
{ const hp = params.get('haptica'); if (hp === '0' || hp === 'off') prefs.respHaptica = false; if (hp === '1' || hp === 'on') prefs.respHaptica = true; }
prefs.auroraResp = prefs.auroraResp === true || prefs.auroraResp === 'on' || prefs.auroraResp === 1;
prefs.nebulosaResp = prefs.nebulosaResp === true || prefs.nebulosaResp === 'on' || prefs.nebulosaResp === 1;
prefs.finalDissolve = prefs.finalDissolve === true;
{ const fdp = (params.get('disolucion') || '').toLowerCase(); if (fdp === '0' || fdp === 'off') prefs.finalDissolve = false; if (fdp === '1' || fdp === 'on') prefs.finalDissolve = true; }
{ const arp = params.get('auroraResp') || params.get('aurora_resp'); if (arp === '0' || arp === 'off') prefs.auroraResp = false; if (arp === '1' || arp === 'on') prefs.auroraResp = true; }
{ const nrp = params.get('nebulosaResp') || params.get('nebulosa_resp'); if (nrp === '0' || nrp === 'off') prefs.nebulosaResp = false; if (nrp === '1' || nrp === 'on') prefs.nebulosaResp = true; }
prefs.cosmicSpeed = COSMIC_SPEED_IDS.includes(prefs.cosmicSpeed) ? prefs.cosmicSpeed : 'suave';
{ const vp = (params.get('velocidad') || params.get('vel') || '').trim().toLowerCase(); if (COSMIC_SPEED_IDS.includes(vp)) prefs.cosmicSpeed = vp; }
function cosmicDriftDissolveMul() {
  if (typeof finalDissolveMul !== 'function') return 1;
  const v = finalDissolveMul();
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
}
const cosmicDrift = {
  time: 0,
  speed: (COSMIC_SPEEDS[prefs.cosmicSpeed] || COSMIC_SPEEDS.suave).mult,
  target: (COSMIC_SPEEDS[prefs.cosmicSpeed] || COSMIC_SPEEDS.suave).mult,
  baseTarget: (COSMIC_SPEEDS[prefs.cosmicSpeed] || COSMIC_SPEEDS.suave).mult,
  dissolveMul: 1,
  tau: 1.0,
};
function updateCosmicDrift(dt) {
  const cfg = COSMIC_SPEEDS[prefs.cosmicSpeed] || COSMIC_SPEEDS.suave;
  const dMul = cosmicDriftDissolveMul();
  cosmicDrift.baseTarget = cfg.mult;
  cosmicDrift.dissolveMul = dMul;
  cosmicDrift.target = cfg.mult * dMul;
  const stepDt = Math.max(0, Math.min(dt || 0, 0.1));
  const k = 1 - Math.exp(-stepDt / cosmicDrift.tau);
  cosmicDrift.speed += (cosmicDrift.target - cosmicDrift.speed) * k;
  if (Math.abs(cosmicDrift.speed - cosmicDrift.target) < 0.0005) cosmicDrift.speed = cosmicDrift.target;
  if (cosmicDrift.speed < 0) cosmicDrift.speed = 0;
  cosmicDrift.time += stepDt * cosmicDrift.speed;
  return cosmicDrift.time;
}
const cosmicSpeedInfo = {
  get mode() { return prefs.cosmicSpeed; },
  get label() { return (COSMIC_SPEEDS[prefs.cosmicSpeed] || COSMIC_SPEEDS.suave).label; },
  get baseTarget() { return (COSMIC_SPEEDS[prefs.cosmicSpeed] || COSMIC_SPEEDS.suave).mult; },
  get dissolveMul() { return cosmicDriftDissolveMul(); },
  get dissolving() { return cosmicDriftDissolveMul() < 0.999 && (COSMIC_SPEEDS[prefs.cosmicSpeed] || COSMIC_SPEEDS.suave).mult > 0; },
  get target() { return cosmicDrift.target; },
  get speed() { return cosmicDrift.speed; },
  get driftTime() { return cosmicDrift.time; },
  get activeInScene() { return COSMIC_SPEED_SCENES.includes(prefs.scene); },
};
if (COLOR_IDS.includes(params.get('color'))) prefs.color = params.get('color');
if (params.get('trunk') === '0') prefs.trunk = false;
if (params.get('frases') === '0' || params.get('frases') === 'off') prefs.frasesOn = false;
if (params.get('frases') === '1' || params.get('frases') === 'on') prefs.frasesOn = true;
prefs.guia = (prefs.guia === 'reloj' || prefs.guia === 'cosmico') ? prefs.guia : 'sanacion';
const guiaP = params.get('guia') || params.get('guion');
if (guiaP === 'reloj' || guiaP === 'anterior' || guiaP === 'audio') prefs.guia = 'reloj';
if (guiaP === 'sanacion' || guiaP === 'voz') prefs.guia = 'sanacion';
if (guiaP === 'cosmico' || guiaP === 'viaje') prefs.guia = 'cosmico';
prefs.manosDeshacer = prefs.manosDeshacer === true || prefs.manosDeshacer === 'on' || prefs.manosDeshacer === 1;
if (params.get('manos') === '1' || params.get('manos') === 'on' || params.get('manos') === 'deshacen') prefs.manosDeshacer = true;
if (params.get('manos') === '0' || params.get('manos') === 'off') prefs.manosDeshacer = false;
prefs.atravesarVar = prefs.atravesarVar === 'naturaleza' ? 'naturaleza' : 'plaza';
const lugarP = params.get('lugar') || params.get('atravesar');
if (lugarP === 'plaza' || lugarP === 'naturaleza') { prefs.atravesarVar = lugarP; prefs.scene = 'atravesar'; }
if (fondo === 'atravesar' || fondo === 'lugar') prefs.scene = 'atravesar';
prefs.speed = SPEED[prefs.speed] ? prefs.speed : 'lento';
prefs.pulse = Math.min(8, Math.max(4, +prefs.pulse || 4));
const BRIGHTNESS_MIN = 0.4, BRIGHTNESS_MAX = 1.4, BRIGHTNESS_STEP = 0.1;
const DENSITY_MIN = 0.5, DENSITY_MAX = 1.2, DENSITY_STEP = 0.1;
const VOLUME_MIN = 0, VOLUME_MAX = 1, VOLUME_STEP = 0.1;
prefs.brightness = Math.min(BRIGHTNESS_MAX, Math.max(BRIGHTNESS_MIN, +prefs.brightness || 1));
const brParam = params.get('brillo') || params.get('brightness');
if (brParam !== null && brParam !== '') {
  let bv = parseFloat(brParam);
  if (Number.isFinite(bv)) {
    if (bv > 2) bv = bv / 100;
    prefs.brightness = Math.round(Math.min(BRIGHTNESS_MAX, Math.max(BRIGHTNESS_MIN, bv)) * 100) / 100;
  }
}
prefs.space = Math.min(1.8, Math.max(0.6, +prefs.space || 1));
prefs.density = Math.round(Math.min(DENSITY_MAX, Math.max(DENSITY_MIN, +prefs.density || 1)) * 100) / 100;
const denParam = params.get('densidad') || params.get('density');
if (denParam !== null && denParam !== '') {
  let dv = parseFloat(denParam);
  if (Number.isFinite(dv)) {
    if (dv > 2) dv = dv / 100;
    prefs.density = Math.round(Math.min(DENSITY_MAX, Math.max(DENSITY_MIN, dv)) * 100) / 100;
  }
}
prefs.volume = Math.min(VOLUME_MAX, Math.max(VOLUME_MIN, prefs.volume == null ? 0.2 : +prefs.volume));
if (Number.isNaN(prefs.volume)) prefs.volume = 0.2;
const volParam = params.get('volumen') || params.get('volume');
if (volParam !== null && volParam !== '') {
  let vv = parseFloat(volParam);
  if (Number.isFinite(vv)) {
    if (vv > 1) vv = vv / 100;
    prefs.volume = Math.round(Math.min(VOLUME_MAX, Math.max(VOLUME_MIN, vv)) * 100) / 100;
  }
}
prefs.sound = prefs.sound !== false && prefs.sound !== 0 && prefs.sound !== 'off';
prefs.paisajeCosmico = prefs.paisajeCosmico === true || prefs.paisajeCosmico === 1 || prefs.paisajeCosmico === 'on';
if (params.get('paisaje') === '1' || params.get('paisaje') === 'on') prefs.paisajeCosmico = true;
if (params.get('paisaje') === '0' || params.get('paisaje') === 'off') prefs.paisajeCosmico = false;
const SESSION_TIMER_MINS = [0, 5, 10, 15, 20];
const initialTimerMin = (() => {
  const tp = (params.get('timer') || params.get('temporizador') || '').trim().toLowerCase();
  if (!tp || tp === '0' || tp === 'off' || tp === 'no') return 0;
  const n = parseInt(tp, 10);
  return SESSION_TIMER_MINS.includes(n) ? n : 0;
})();
const SESSION_PRESETS = {
  'espacio-10': { id: 'espacio-10', label: 'Espacio · 10 min', vrTitle: "Espacio · 10'", vrSub: 'Profundo · Entorno', scene: 'espacio-profundo', presencia: 'entorno', paisajeCosmico: true, timer: 10 },
  'coherencia-5': { id: 'coherencia-5', label: 'Coherencia · 5 min', vrTitle: "Coherencia · 5'", vrSub: 'Resp. 5-5 · Sutil', scene: 'respiracion-estelar', respRitmo: '5-5', presencia: 'sutil', paisajeCosmico: true, timer: 5 },
  'dormir-15': { id: 'dormir-15', label: 'Dormir · 15 min', vrTitle: "Dormir · 15'", vrSub: 'Horizonte · 4-7-8', scene: 'horizonte-nocturno', respRitmo: '4-7-8', presencia: 'entorno', paisajeCosmico: true, timer: 15, finalDissolve: true },
  'pausa-5': { id: 'pausa-5', label: 'Playa · 5 min', vrTitle: "Playa · 5'", vrSub: '16K · Solo entorno', scene: 'playa-16k', presencia: 'entorno', paisajeCosmico: false, timer: 5 },
};
const SESSION_PRESET_IDS = ['espacio-10', 'coherencia-5', 'dormir-15', 'pausa-5'];
const FAV_STORE = 'cuerpo-de-luz-favorito';
const FAVORITE_PRESET_ID = 'mi-favorito';
const PRESENCIA_IDS = ['plena', 'sutil', 'entorno'];
function sanitizeFavorite(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const sc = typeof raw.scene === 'string' && SCENES.includes(raw.scene) ? raw.scene : null;
  if (!sc) return null;
  const pr = PRESENCIA_IDS.includes(raw.presencia) ? raw.presencia : 'plena';
  const rr = RESP_RHYTHM_IDS.includes(raw.respRitmo) ? raw.respRitmo : '4-6';
  const rh = raw.respHaptica !== false;
  const ar = raw.auroraResp === true;
  const nr = raw.nebulosaResp === true; // retrocompatible: favoritos antiguos sin el campo → apagado
  const cs = COSMIC_SPEED_IDS.includes(raw.cosmicSpeed) ? raw.cosmicSpeed : 'suave'; // retrocompatible: favoritos antiguos sin el campo → suave
  const fd = raw.finalDissolve === true;
  const pc = !!raw.paisajeCosmico;
  const sn = pc ? true : (raw.sound !== false);
  const brRaw = Number.isFinite(+raw.brightness) ? +raw.brightness : 1;
  const br = Math.round(Math.min(BRIGHTNESS_MAX, Math.max(BRIGHTNESS_MIN, brRaw)) * 100) / 100;
  const denRaw = Number.isFinite(+raw.density) ? +raw.density : 1;
  const den = Math.round(Math.min(DENSITY_MAX, Math.max(DENSITY_MIN, denRaw)) * 100) / 100;
  const volRaw = Number.isFinite(+raw.volume) ? +raw.volume : 0.2;
  const vol = Math.round(Math.min(VOLUME_MAX, Math.max(VOLUME_MIN, volRaw)) * 100) / 100;
  const tmRaw = parseInt(raw.timer, 10);
  const tm = SESSION_TIMER_MINS.includes(tmRaw) ? tmRaw : 0;
  const savedAt = typeof raw.savedAt === 'string' ? raw.savedAt : null;
  return { id: FAVORITE_PRESET_ID, scene: sc, presencia: pr, respRitmo: rr, respHaptica: rh, auroraResp: ar, nebulosaResp: nr, cosmicSpeed: cs, finalDissolve: fd, paisajeCosmico: pc, sound: sn, brightness: br, density: den, volume: vol, timer: tm, savedAt };
}
function loadFavoritePreset() {
  try { return sanitizeFavorite(JSON.parse(localStorage.getItem(FAV_STORE) || 'null')); } catch (e) { return null; }
}
let favoritePreset = loadFavoritePreset();
let favSavedUntil = 0;
let _favFlashTimer = null;
const FAV_SCENE_SHORT = {
  'espacio-profundo': 'Espacio',
  'respiracion-estelar': 'Resp.',
  'horizonte-nocturno': 'Horizonte',
  'aurora-cosmica': 'Aurora',
  'nebulosa-lejana': 'Nebulosa',
  'playa-16k': 'Playa 16K',
  'orilla-real': 'Orilla',
  'cosmos-real': 'Cosmos',
  'blanco': 'Blanco',
  'tonos': 'Tonos',
  'expansion': 'Expansión',
  'llega': 'Universo',
  'abierto': 'Abierto',
  'atravesar': 'Lugar',
};
function formatFavoriteShort(fav) {
  if (!fav) return 'Sin guardar';
  const base = FAV_SCENE_SHORT[fav.scene] || (SCENE_NAMES[fav.scene] || fav.scene);
  const sc = base.length > 10 ? base.slice(0, 9) + '…' : base;
  if (fav.timer > 0) return sc + " · " + fav.timer + "'";
  const pShort = fav.presencia === 'entorno' ? 'Ent.' : fav.presencia === 'sutil' ? 'Sutil' : 'Plena';
  return sc + ' · ' + pShort;
}
function formatFavoriteSummary(fav) {
  if (!fav) return '';
  const scName = SCENE_NAMES[fav.scene] || fav.scene;
  const presLabel = fav.presencia === 'entorno' ? 'Solo entorno' : fav.presencia === 'sutil' ? 'Sutil' : 'Plena';
  const parts = [scName, presLabel];
  if (COSMIC_SPEED_SCENES.includes(fav.scene) && fav.cosmicSpeed && COSMIC_SPEEDS[fav.cosmicSpeed]) parts.push(COSMIC_SPEEDS[fav.cosmicSpeed].label);
  if (fav.timer > 0) parts.push(fav.timer + ' min');
  parts.push(Math.round(fav.brightness * 100) + '%');
  return parts.join(' · ');
}
function getPresetDef(id) {
  const k = String(id || '').trim().toLowerCase();
  if (k === FAVORITE_PRESET_ID || k === 'favorito') return favoritePreset;
  return SESSION_PRESETS[k] || null;
}
const initialPresetId = (() => {
  const pp = (params.get('preset') || '').trim().toLowerCase();
  if (pp === FAVORITE_PRESET_ID || pp === 'favorito') return FAVORITE_PRESET_ID;
  return SESSION_PRESET_IDS.includes(pp) ? pp : null;
})();
let activePreset = null;
let _applyingPreset = false;
let _skipSavePrefs = false;
let syncPresetsUI = null;
function clearActivePreset() {
  if (_applyingPreset || activePreset === null) return;
  activePreset = null;
  if (typeof syncPresetsUI === 'function') syncPresetsUI();
  if (typeof vrMenu !== 'undefined' && vrMenu && vrMenu.dirty) vrMenu.dirty();
}
if (prefs.mode !== 'auto') prefs.mode = String(Math.max(0, Math.min(3, parseInt(prefs.mode, 10) || 0)));
function savePrefs() { if (_skipSavePrefs) return; try { localStorage.setItem(STORE, JSON.stringify(prefs)); } catch (e) {} }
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
renderer.xr.setFramebufferScaleFactor(1.2);  // 120 % de la nativa (supermuestreo); en los modos de rayos, 100 % (ver enterVR)

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.08, 240);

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
const gPal = [C(0xcfdcff), C(0x9db6ff), C(0xffffff)];   // paleta objetivo de la guiada (la mueve el guion)
const GT = { mirrorDist: 1.5, spread: 1, handRate: 1, coreScale: 1, white: 0, dissolve: 0, dust: 1, alpha: 1, lag: 1 };
function targetPal() { if (gOn) return gPal; return (prefs.color !== 'estilo' && PALETTES[prefs.color]) || STATES[stateIdx].pal; }
function snapParams() {
  const s = gOn ? GT : STATES[stateIdx], pal = targetPal();
  for (const k of NUM_KEYS) cur[k] = s[k];
  cur.c0.copy(pal[0]); cur.c1.copy(pal[1]); cur.c2.copy(pal[2]);
}
function stepParams(dt) {
  const s = gOn ? GT : STATES[stateIdx], pal = targetPal();
  const k = 1 - Math.exp(-dt / (gOn ? 0.4 : 2.0));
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
  star: 0, light: 0, dust: 1, expand: 0, abierto: 0,
};
const abierto = { p: 0, vis: 0, t: 0, dur: 390, t0: null, reset() {}, seek() {}, setMin() {} };
const ori = { p: 0, s: 0, vis: 0, t: 0, dur: 420, t0: null, yaw: 0, yawSet: false, body: 1, bodyT: 1, reset() {}, seek() {}, setMin() {} };
const mem = { w: 0, open: 0.4, op: 1, R: 0.7, force: null };
const envT = { top: new THREE.Color(), mid: new THREE.Color(), bot: new THREE.Color(), acc: new THREE.Color(), star: 0, light: 0, dust: 1, expand: 0, abierto: 0 };
function sceneTargets(id, time) {
  const T = envT;
  T.acc.setRGB(0, 0, 0); T.expand = 0; T.abierto = 0;
  if (id === 'universo') {
    T.top.setRGB(0.004, 0.006, 0.022); T.mid.setRGB(0.010, 0.010, 0.034); T.bot.setRGB(0.002, 0.002, 0.012);
    T.acc.setRGB(0.006, 0.003, 0.012); T.star = 1; T.light = 0; T.dust = 0.35;
  } else if (id === 'espacio-profundo') {
    T.top.setRGB(0.0015, 0.0022, 0.0085); T.mid.setRGB(0.0038, 0.0046, 0.014); T.bot.setRGB(0.0008, 0.0010, 0.0045);
    T.acc.setRGB(0.002, 0.0015, 0.005); T.star = 0; T.light = 0; T.dust = 0.0;
  } else if (id === 'respiracion-estelar') {
    T.top.setRGB(0.0012, 0.0016, 0.0070); T.mid.setRGB(0.0030, 0.0036, 0.0110); T.bot.setRGB(0.0006, 0.0008, 0.0035);
    T.acc.setRGB(0.0015, 0.0012, 0.004); T.star = 0; T.light = 0; T.dust = 0.0;
  } else if (id === 'horizonte-nocturno') {
    T.top.setRGB(0.0004, 0.0006, 0.0022); T.mid.setRGB(0.0012, 0.0018, 0.0055); T.bot.setRGB(0.0002, 0.0003, 0.0012);
    T.acc.setRGB(0.0008, 0.0012, 0.0032); T.star = 0; T.light = 0; T.dust = 0.0;
  } else if (id === 'nebulosa-lejana') {
    T.top.setRGB(0, 0, 0); T.mid.setRGB(0, 0, 0); T.bot.setRGB(0, 0, 0);
    T.acc.setRGB(0, 0, 0); T.star = 0; T.light = 0; T.dust = 0.0;
  } else if (id === 'aurora-cosmica') {
    T.top.setRGB(0.0003, 0.0005, 0.0018); T.mid.setRGB(0.0010, 0.0016, 0.0046); T.bot.setRGB(0.0002, 0.0003, 0.0010);
    T.acc.setRGB(0.0006, 0.0012, 0.0024); T.star = 0; T.light = 0; T.dust = 0.0;
  } else if (id === 'llega') {
    T.top.setRGB(0.003, 0.004, 0.016); T.mid.setRGB(0.007, 0.008, 0.026); T.bot.setRGB(0.002, 0.002, 0.010);
    T.acc.setRGB(0.005, 0.002, 0.010); T.star = 0; T.light = 0; T.dust = 0.12;
  } else if (id === 'expansion') {
    T.top.setRGB(0.005, 0.006, 0.028); T.mid.setRGB(0.012, 0.010, 0.040); T.bot.setRGB(0.002, 0.002, 0.014);
    T.acc.setRGB(0.010, 0.004, 0.018); T.star = 0; T.light = 0; T.dust = 0.28; T.expand = 1;
  } else if (id === 'abierto') {
    const p = abierto.p, q = 1 - p;
    T.top.setRGB(0.28 * q + 0.004 * p, 0.32 * q + 0.006 * p, 0.34 * q + 0.022 * p);
    T.mid.setRGB(0.22 * q + 0.010 * p, 0.26 * q + 0.010 * p, 0.27 * q + 0.034 * p);
    T.bot.setRGB(0.10 * q + 0.002 * p, 0.12 * q + 0.002 * p, 0.10 * q + 0.012 * p);
    T.acc.setRGB(0.02 * q + 0.006 * p, 0.03 * q + 0.003 * p, 0.02 * q + 0.012 * p);
    T.star = p * p; T.light = 0; T.dust = 0.22 * q; T.expand = 0; T.abierto = 1;
  } else if (id === 'atravesar') {
    const p = (typeof atr !== 'undefined') ? atr.p : 0, q = 1 - p;
    const nature = prefs.atravesarVar === 'naturaleza';
    T.top.setRGB((nature ? 0.20 : 0.30) * q + 0.01 * p, (nature ? 0.28 : 0.28) * q + 0.012 * p, (nature ? 0.22 : 0.32) * q + 0.03 * p);
    T.mid.setRGB((nature ? 0.16 : 0.24) * q + 0.01 * p, (nature ? 0.22 : 0.22) * q + 0.01 * p, (nature ? 0.16 : 0.26) * q + 0.03 * p);
    T.bot.setRGB((nature ? 0.08 : 0.12) * q, (nature ? 0.10 : 0.10) * q, (nature ? 0.06 : 0.12) * q);
    T.acc.setRGB(0.03 * q + 0.01 * p, 0.03 * q + 0.008 * p, 0.04 * q + 0.02 * p);
    T.star = p * p * 0.7; T.light = 0; T.dust = 0.3 * q; T.expand = 0;
  } else if (isCos(id)) {
    T.top.setRGB(0.002, 0.002, 0.008); T.mid.setRGB(0.003, 0.003, 0.010); T.bot.setRGB(0.001, 0.001, 0.005);
    T.acc.setRGB(0, 0, 0); T.star = 0; T.light = 0; T.dust = 0.10;
  } else if (isOri(id)) {
    const p = ori.p, u = clamp((p - 0.30) / 0.42, 0, 1), q = 1 - u * u * (3 - 2 * u), r = 1 - q;
    T.top.setRGB(0.045 * q + 0.004 * r, 0.085 * q + 0.006 * r, 0.19 * q + 0.022 * r);
    T.mid.setRGB(0.20 * q + 0.010 * r, 0.22 * q + 0.010 * r, 0.36 * q + 0.034 * r);
    T.bot.setRGB(0.36 * q + 0.002 * r, 0.30 * q + 0.002 * r, 0.36 * q + 0.012 * r);
    T.acc.setRGB(0.03 * q + 0.006 * r, 0.025 * q + 0.003 * r, 0.04 * q + 0.012 * r);
    const w = clamp((p - 0.35) / 0.55, 0, 1);
    T.star = w * w * (3 - 2 * w); T.light = 0; T.dust = 0.22 * q; T.expand = 0;
  } else if (isPaisaje16k(id) || isVideo360(id)) {
    T.top.setRGB(0.08, 0.16, 0.28); T.mid.setRGB(0.20, 0.26, 0.34); T.bot.setRGB(0.18, 0.16, 0.14);
    T.acc.setRGB(0, 0, 0); T.star = 0; T.light = 0; T.dust = 0; T.expand = 0;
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
  env.star += (T.star - env.star) * k; env.light += (T.light - env.light) * k; env.dust += (T.dust - env.dust) * k; env.expand += (T.expand - env.expand) * k; env.abierto += (T.abierto - env.abierto) * k;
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

const STAR_N = 1850; // lejos 1000 · medio 400 · cerca 450 (paralaje real al mover la cabeza)
const starGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(STAR_N * 3), Z = new Float32Array(STAR_N), S = new Float32Array(STAR_N), Cc = new Float32Array(STAR_N * 3), LY = new Float32Array(STAR_N);
  const band = new THREE.Vector3(0.35, 0.8, 0.5).normalize();           // plano de una "vía láctea" tenue
  const u1 = new THREE.Vector3().crossVectors(band, new THREE.Vector3(0, 0, 1)).normalize(), u2 = new THREE.Vector3().crossVectors(band, u1);
  const hx = 0, hy = 1.55, hz = 0;                                      // alrededor de la altura de pie; no siguen la cabeza (paralaje)
  for (let i = 0; i < STAR_N; i++) {
    let layer, dist;
    if (i < 1000) { layer = 0; dist = 26 + rnd() * 16; }                 // lejos: el cielo de siempre
    else if (i < 1400) { layer = 1; dist = 8 + rnd() * 10; }             // medio
    else { layer = 2; const r0 = 0.85, r1 = 4.0; dist = Math.cbrt(r0 * r0 * r0 + rnd() * (r1 * r1 * r1 - r0 * r0 * r0)); }
    let d = new THREE.Vector3();
    const useBand = layer < 2 && rnd() < (layer === 0 ? 0.38 : 0.22);
    if (useBand) { const a = rnd() * Math.PI * 2; d.copy(u1).multiplyScalar(Math.cos(a)).addScaledVector(u2, Math.sin(a)).addScaledVector(band, randn() * 0.14); }
    else d.set(randn(), randn(), randn());
    d.normalize();
    const ox = layer ? hx : 0, oy = layer ? hy : 0, oz = layer ? hz : 0;
    P[i * 3] = ox + d.x * dist; P[i * 3 + 1] = oy + d.y * dist; P[i * 3 + 2] = oz + d.z * dist;
    LY[i] = layer === 2 ? 1 : layer === 1 ? 0.45 : 0;
    if (layer === 2) Z[i] = 0.012 + rnd() * 0.028;                       // tamaño en metros: al acercarte crecen de verdad
    else if (layer === 1) Z[i] = (0.0020 + Math.pow(rnd(), 3) * 0.006) * dist * 1.15;
    else Z[i] = (0.0020 + Math.pow(rnd(), 3) * 0.0065) * dist;            // lejos: tamaño angular estable (como antes)
    S[i] = rnd();
    const tk = rnd(), br = (0.6 + rnd() * 0.7) * (layer === 2 ? 1.25 : layer === 1 ? 1.05 : 1);
    const col = tk < 0.5 ? [0.75, 0.85, 1] : tk < 0.8 ? [1, 1, 1] : [1, 0.86, 0.7];
    Cc[i * 3] = col[0] * br; Cc[i * 3 + 1] = col[1] * br; Cc[i * 3 + 2] = col[2] * br;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  starGeo.setAttribute('aCol', new THREE.BufferAttribute(Cc, 3));
  starGeo.setAttribute('aNear', new THREE.BufferAttribute(LY, 1));
  starGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const starMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uTime: { value: 0 }, uAlpha: { value: 0 } },
  vertexShader: `attribute float aSize, aSeed, aNear; attribute vec3 aCol; uniform float uH, uTime, uAlpha; varying vec3 vC; varying float vA;
void main(){
  float near = aNear;
  float ang = uTime * 0.0025 * mix(1.0, 0.10, near);
  float ca = cos(ang), sa = sin(ang);
  vec3 c = vec3(0.0, 1.55, 0.0);
  vec3 q = position - c;
  q = vec3(q.x * ca - q.z * sa, q.y, q.x * sa + q.z * ca);
  vec3 p = q + c;
  float breathe = 0.85 + 0.15 * sin(uTime * 0.13);
  p += vec3(sin(uTime * 0.017 + aSeed * 40.0), sin(uTime * 0.014 + aSeed * 27.0), cos(uTime * 0.016 + aSeed * 33.0)) * mix(0.40, 0.18, near) * breathe;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.1);
  float tw = 0.74 + 0.26 * sin(uTime * (0.5 + aSeed * 1.6) + aSeed * 60.0);
  float pxMin = mix(1.25, 2.6, near), pxMax = mix(7.0, 22.0, near);
  gl_PointSize = clamp(aSize * projectionMatrix[1][1] * uH * 0.5 / w, pxMin, pxMax);
  vA = uAlpha * tw * smoothstep(0.28, 0.80, w);
  vC = aCol * mix(1.0, 1.2, near);
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = (1.0 - r); a *= a; gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const stars = new THREE.Points(starGeo, starMat);
stars.renderOrder = -90; stars.frustumCulled = false; stars.visible = false; scene.add(stars);
/* Espacio profundo: vista nueva independiente de «Universo» (sin tocarla).
   Elimina todos los puntos cercanos a la cara (estrellas >= 4,2 m y sin polvo cercano),
   añade una bóveda nebular procedural 3D sin saltos periféricos en VR (Vía Láctea con
   bandas de polvo oscuro y nebulosas suaves), cúmulos estelares lejanos, estrellas fugaces
   muy sutiles a 40 m y respuesta fina a Brillo, Densidad y Velocidad. */
const profundoGrp = new THREE.Group();
profundoGrp.visible = false;
scene.add(profundoGrp);

// Bóveda galáctica y nebulosa volumétrica procedural (cero popping periférico en Quest)
const profDomeMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 }, uBright: { value: 1 }, uSpeed: { value: 1 } },
  vertexShader: `varying vec3 vDir;
void main(){
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
  fragmentShader: `precision mediump float;
varying vec3 vDir;
uniform float uTime, uAlpha, uBright, uSpeed;

float h3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h3(i + vec3(0,0,0)), h3(i + vec3(1,0,0)), f.x),
        mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x),
        mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}
float fbm3(vec3 p) {
  float v = 0.0, a = 0.5;
  v += a * vnoise(p); p = p * 2.04 + vec3(13.1, 7.7, 5.3); a *= 0.5;
  v += a * vnoise(p); p = p * 2.03 + vec3(3.7, 11.3, 9.1); a *= 0.5;
  v += a * vnoise(p);
  return v;
}
float fbm2(vec3 p) {
  return 0.65 * vnoise(p) + 0.35 * vnoise(p * 2.15 + vec3(6.2, 4.1, 8.7));
}
void main() {
  float ang = uTime * 0.0012 * uSpeed;
  float ca = cos(ang), sa = sin(ang);
  vec3 d = normalize(vDir);
  d = vec3(d.x * ca - d.z * sa, d.y, d.x * sa + d.z * ca);

  vec3 band = normalize(vec3(0.35, 0.80, 0.50));
  float lat = dot(d, band);
  float galCore = exp(-lat * lat * 18.0);
  float galHalo = exp(-lat * lat * 7.2);

  float drift = uTime * 0.0016 * uSpeed;
  float nBroad = fbm3(d * 2.9 + vec3(drift, -drift * 0.6, 0.0));
  float nFine = fbm2(d * 6.8 + vec3(2.4, -1.7, 3.1));
  float rift = smoothstep(0.42, 0.74, fbm2(d * 5.6 + vec3(4.3, -2.1, 1.9))) * exp(-lat * lat * 46.0);

  float mw = galCore * smoothstep(0.30, 0.88, nBroad * 0.75 + nFine * 0.35) * (1.0 - rift * 0.76);
  float neb = galHalo * smoothstep(0.54, 0.92, nBroad) * (0.50 + 0.50 * nFine);

  vec3 cSapphire = vec3(0.032, 0.056, 0.135);
  vec3 cIndigo   = vec3(0.062, 0.038, 0.118);
  vec3 cWarmCore = vec3(0.115, 0.086, 0.062);

  float warmMask = smoothstep(0.54, 0.86, nFine) * exp(-lat * lat * 32.0);
  vec3 col = cSapphire * (mw * 0.78)
           + cIndigo * (neb * 0.46)
           + cWarmCore * (mw * warmMask * 0.55);

  float breathe = 0.92 + 0.08 * sin(uTime * 0.085);
  col *= breathe * uAlpha * uBright;
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`,
  side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const profDome = new THREE.Mesh(new THREE.SphereGeometry(43, 32, 20), profDomeMat);
profDome.renderOrder = -94; profDome.frustumCulled = false; profundoGrp.add(profDome);

// Campo estelar profundo: 4 capas con paralaje real (>= 4,2 m) + 3 cúmulos estelares lejanos
const PROF_N = 4100;
const profGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(PROF_N * 3), Z = new Float32Array(PROF_N), S = new Float32Array(PROF_N), Cc = new Float32Array(PROF_N * 3), LY = new Float32Array(PROF_N), HR = new Float32Array(PROF_N), RK = new Float32Array(PROF_N);
  const band = new THREE.Vector3(0.35, 0.8, 0.5).normalize();
  const u1 = new THREE.Vector3().crossVectors(band, new THREE.Vector3(0, 0, 1)).normalize(), u2 = new THREE.Vector3().crossVectors(band, u1);
  const hx = 0, hy = 1.55, hz = 0;
  // 3 cúmulos estelares lejanos con carácter propio (Pléyades azulado, cúmulo globular blanco-marfil, cúmulo abierto cálido)
  const clusters = [
    { dir: new THREE.Vector3().copy(u1).multiplyScalar(0.86).addScaledVector(u2, 0.44).addScaledVector(band, 0.14).normalize(), dist: 28, spread: 0.055, tint: [0.76, 0.88, 1.00] },
    { dir: new THREE.Vector3().copy(u1).multiplyScalar(-0.55).addScaledVector(u2, 0.81).addScaledVector(band, -0.09).normalize(), dist: 36, spread: 0.038, tint: [0.98, 0.96, 0.90] },
    { dir: new THREE.Vector3().copy(u1).multiplyScalar(0.18).addScaledVector(u2, -0.96).addScaledVector(band, 0.18).normalize(), dist: 24, spread: 0.062, tint: [1.00, 0.88, 0.72] },
  ];
  for (let i = 0; i < PROF_N; i++) {
    let layer, dist, d = new THREE.Vector3(), clusterTint = null;
    if (i < 1550) { layer = 0; dist = 32 + rnd() * 20; }                  // ultra-lejos: bóveda nítida infinita
    else if (i < 2750) { layer = 1; dist = 18 + rnd() * 14; }            // lejos: profundidad estelar
    else if (i < 3500) { layer = 2; dist = 8.5 + rnd() * 9.5; }          // medio: perspectiva clara
    else if (i < 3860) { layer = 3; const r0 = 4.2, r1 = 8.5; dist = Math.cbrt(r0 * r0 * r0 + rnd() * (r1 * r1 * r1 - r0 * r0 * r0)); } // medio-cerca cómodo (>= 4,2 m, nunca encima)
    else {
      layer = 4;
      const cl = clusters[(i - 3860) % clusters.length];
      dist = cl.dist + randn() * 2.2;
      d.copy(cl.dir).addScaledVector(new THREE.Vector3(randn(), randn(), randn()), cl.spread).normalize();
      clusterTint = cl.tint;
    }
    if (layer < 4) {
      const bandProb = layer === 0 ? 0.44 : layer === 1 ? 0.34 : layer === 2 ? 0.22 : 0.10;
      if (rnd() < bandProb) {
        const a = rnd() * Math.PI * 2;
        const spread = layer === 0 ? 0.11 : 0.16;
        d.copy(u1).multiplyScalar(Math.cos(a)).addScaledVector(u2, Math.sin(a)).addScaledVector(band, randn() * spread);
      } else {
        d.set(randn(), randn(), randn());
      }
      d.normalize();
    }
    const ox = (layer === 2 || layer === 3) ? hx : 0, oy = (layer === 2 || layer === 3) ? hy : 0, oz = (layer === 2 || layer === 3) ? hz : 0;
    P[i * 3] = ox + d.x * dist; P[i * 3 + 1] = oy + d.y * dist; P[i * 3 + 2] = oz + d.z * dist;
    LY[i] = layer === 3 ? 0.72 : layer === 2 ? 0.44 : layer === 1 ? 0.18 : 0.0;
    const mag = Math.pow(rnd(), layer === 4 ? 2.8 : 3.6);                // distribución natural de magnitudes
    const hero = mag > 0.76 ? (mag - 0.76) / 0.24 : 0;
    HR[i] = hero;
    if (layer === 3) Z[i] = (0.0021 + mag * 0.0044) * dist;              // tamaño delicado y bien proporcionado
    else if (layer === 2) Z[i] = (0.0020 + mag * 0.0054) * dist;
    else if (layer === 1) Z[i] = (0.0018 + mag * 0.0058) * dist;
    else if (layer === 4) Z[i] = (0.0014 + mag * 0.0046) * dist;         // cúmulos: alfileres finos y brillantes
    else Z[i] = (0.0015 + mag * 0.0052) * dist;
    S[i] = rnd();
    RK[i] = rnd();                                                       // rango 0..1 para filtrar Densidad sin perder capas
    const tk = rnd();
    const col = clusterTint
      ? [clusterTint[0] * (0.92 + rnd() * 0.08), clusterTint[1] * (0.92 + rnd() * 0.08), clusterTint[2] * (0.92 + rnd() * 0.08)]
      : tk < 0.26 ? [0.72, 0.84, 1.00]                                   // azul estelar (O/B)
      : tk < 0.60 ? [0.94, 0.97, 1.00]                                   // blanco puro (A/F)
      : tk < 0.86 ? [1.00, 0.95, 0.86]                                   // marfil cálido (G)
      : [1.00, 0.82, 0.64];                                              // ámbar suave (K)
    const br = (0.48 + mag * 0.90 + rnd() * 0.22) * (layer === 3 ? 1.06 : layer === 2 ? 1.02 : layer === 4 ? 1.08 : layer === 1 ? 0.98 : 0.88);
    Cc[i * 3] = col[0] * br; Cc[i * 3 + 1] = col[1] * br; Cc[i * 3 + 2] = col[2] * br;
  }
  profGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  profGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  profGeo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  profGeo.setAttribute('aCol', new THREE.BufferAttribute(Cc, 3));
  profGeo.setAttribute('aNear', new THREE.BufferAttribute(LY, 1));
  profGeo.setAttribute('aHero', new THREE.BufferAttribute(HR, 1));
  profGeo.setAttribute('aRank', new THREE.BufferAttribute(RK, 1));
  profGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const profMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uTime: { value: 0 }, uAlpha: { value: 0 }, uBright: { value: 1 }, uDens: { value: 1 }, uSpeed: { value: 1 } },
  vertexShader: `attribute float aSize, aSeed, aNear, aHero, aRank; attribute vec3 aCol;
uniform float uH, uTime, uAlpha, uBright, uDens, uSpeed;
varying vec3 vC; varying float vA; varying float vHero;
void main(){
  float keep = smoothstep(aRank - 0.04, aRank + 0.04, uDens);
  if (keep < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; vC = vec3(0.0); vHero = 0.0; return; }
  float near = aNear;
  float tS = uTime * uSpeed;
  float ang = tS * 0.0012 * mix(1.0, 0.15, near);
  float ca = cos(ang), sa = sin(ang);
  vec3 c = vec3(0.0, 1.55, 0.0);
  vec3 q = position - c;
  q = vec3(q.x * ca - q.z * sa, q.y, q.x * sa + q.z * ca);
  vec3 p = q + c;
  float breathe = 0.88 + 0.12 * sin(uTime * 0.11);
  p += vec3(sin(tS * 0.011 + aSeed * 40.0), sin(tS * 0.009 + aSeed * 27.0), cos(tS * 0.010 + aSeed * 33.0)) * mix(0.14, 0.05, near) * breathe;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.1);
  float tw = 0.86 + 0.14 * sin(uTime * (0.35 + aSeed * 1.1) + aSeed * 62.0);
  float boost = 1.0 + max(0.0, uDens - 1.0) * 0.35;
  float pxMin = mix(1.35, 2.2, near), pxMax = mix(9.5, 14.5, near) + aHero * 4.5;
  gl_PointSize = clamp(aSize * boost * projectionMatrix[1][1] * uH * 0.5 / w, pxMin, pxMax);
  vA = uAlpha * uBright * keep * boost * tw * smoothstep(2.6, 4.2, w);
  vC = aCol;
  vHero = aHero;
}`,
  fragmentShader: `precision mediump float;
varying vec3 vC; varying float vA; varying float vHero;
void main(){
  vec2 u = (gl_PointCoord - 0.5) * 2.0;
  float r2 = dot(u, u);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  float edge = smoothstep(1.0, 0.82, r);
  float core = exp(-r2 * 26.0);
  float halo = exp(-r2 * 4.6) * 0.58;
  float bloom = exp(-r2 * 1.7) * 0.12;
  float crossG = vHero * 0.16 * (exp(-abs(u.x) * 14.0) * exp(-abs(u.y) * 3.0) + exp(-abs(u.y) * 14.0) * exp(-abs(u.x) * 3.0));
  vec3 col = mix(vC, vec3(1.0), core * 0.62);
  float lum = (core + halo + bloom + crossG) * edge * vA;
  gl_FragColor = vec4(col * lum, 1.0);
}`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const profStars = new THREE.Points(profGeo, profMat);
profStars.renderOrder = -90; profStars.frustumCulled = false; profundoGrp.add(profStars);

// Estrellas fugaces lejanas y serenas (1 trazo muy suave cada ~18–28 s a ~41 m)
const profMeteorGeo = new THREE.BufferGeometry();
const profMeteorPos = new Float32Array(2 * 3);
const profMeteorProg = new Float32Array([0, 1]);
profMeteorGeo.setAttribute('position', new THREE.BufferAttribute(profMeteorPos, 3));
profMeteorGeo.setAttribute('aProg', new THREE.BufferAttribute(profMeteorProg, 1));
profMeteorGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
const profMeteorMat = new THREE.ShaderMaterial({
  uniforms: { uAlpha: { value: 0 } },
  vertexShader: `attribute float aProg; varying float vP;
void main(){ vP = aProg; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `precision mediump float; uniform float uAlpha; varying float vP;
void main(){
  float a = pow(vP, 2.2) * uAlpha;
  vec3 c = mix(vec3(0.55, 0.72, 1.0), vec3(0.98, 0.99, 1.0), vP * vP);
  gl_FragColor = vec4(c * a, 1.0);
}`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const profMeteor = new THREE.Line(profMeteorGeo, profMeteorMat);
profMeteor.renderOrder = -89; profMeteor.frustumCulled = false; profMeteor.visible = false; profundoGrp.add(profMeteor);
const profMeteorSt = { active: false, t: 0, dur: 1.8, next: 9, p0: new THREE.Vector3(), dir: new THREE.Vector3(), len: 3.4, span: 11.5 };
function spawnProfMeteor() {
  const th = rnd() * Math.PI * 2;
  const el = 0.14 + rnd() * 0.95; // por encima del horizonte, nunca molesta
  const dist = 39 + rnd() * 6;
  const n = new THREE.Vector3(Math.cos(th) * Math.cos(el), Math.sin(el), Math.sin(th) * Math.cos(el)).normalize();
  const up = Math.abs(n.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const t1 = new THREE.Vector3().crossVectors(up, n).normalize();
  const t2 = new THREE.Vector3().crossVectors(n, t1).normalize();
  const a = rnd() * Math.PI * 2;
  profMeteorSt.p0.copy(n).multiplyScalar(dist);
  profMeteorSt.dir.copy(t1).multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)).normalize();
  profMeteorSt.dur = 1.6 + rnd() * 0.9;
  profMeteorSt.span = 9.5 + rnd() * 5.0;
  profMeteorSt.len = 2.6 + rnd() * 1.8;
  profMeteorSt.t = 0;
  profMeteorSt.active = true;
}


// ───────── Respiración estelar (vista aditiva, Ronda 2) ─────────
// Cielo negro profundo + bóveda sutil + campo estelar 3D (>= 4,5 m, sin polvo) + halo respiratorio lejano (~32 m).
const respGrp = new THREE.Group(); respGrp.visible = false; scene.add(respGrp);
const respU = { uTime: { value: 0 }, uAlpha: { value: 0 }, uBright: { value: 1 }, uBreath: { value: 0 }, uDens: { value: 1 }, uPx: { value: 1 } };
const respDomeMat = new THREE.ShaderMaterial({
  uniforms: respU, side: THREE.BackSide, depthWrite: false, depthTest: false, transparent: true,
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: [
    'uniform float uTime, uAlpha, uBright, uBreath; varying vec3 vD;',
    'float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }',
    'float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);',
    ' return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),',
    '  mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }',
    'void main(){ vec3 d = normalize(vD);',
    ' float n = n3(d*2.3 + vec3(0.0, uTime*0.004, 0.0))*0.6 + n3(d*5.1)*0.4;',
    ' vec3 base = mix(vec3(0.0010,0.0013,0.0050), vec3(0.0030,0.0034,0.0110), smoothstep(-0.4,0.8,d.y));',
    ' vec3 veil = mix(vec3(0.010,0.012,0.034), vec3(0.008,0.020,0.022), uBreath) * smoothstep(0.45,0.95,n);',
    ' vec3 c = (base + veil*(0.75+0.25*uBreath)) * uBright;',
    ' c += (h(d*913.0+uTime)-0.5)/255.0;',
    ' gl_FragColor = vec4(max(c,0.0), uAlpha); }'].join('\n'),
});
const respDome = new THREE.Mesh(new THREE.SphereGeometry(44, 32, 20), respDomeMat);
respDome.renderOrder = -96; respDome.frustumCulled = false; respGrp.add(respDome);

const RESP_N = 3400, RESP_MIN = 4.6;
const respStarGeo = (() => {
  let s = 917; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const P = new Float32Array(RESP_N * 3), C = new Float32Array(RESP_N * 3), Z = new Float32Array(RESP_N), R = new Float32Array(RESP_N), F = new Float32Array(RESP_N);
  const tcol = (k) => { // temperatura física aproximada (M→O): ámbar → blanco → azul
    const stops = [[1.0, 0.72, 0.45], [1.0, 0.86, 0.68], [1.0, 0.97, 0.92], [0.90, 0.94, 1.0], [0.70, 0.80, 1.0]];
    const x = k * 4, i = Math.min(3, Math.floor(x)), f = x - i, a = stops[i], b = stops[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
  for (let i = 0; i < RESP_N; i++) {
    let x, y, z, l; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; l = Math.hypot(x, y, z); } while (l > 1 || l < 0.05);
    const far = i < RESP_N * 0.6;
    const dist = far ? 26 + rnd() * 16 : RESP_MIN + Math.pow(rnd(), 0.8) * 21;
    P[i * 3] = x / l * dist; P[i * 3 + 1] = y / l * dist; P[i * 3 + 2] = z / l * dist;
    const c = tcol(Math.pow(rnd(), 0.9)); C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2];
    const mag = Math.pow(rnd(), 3.2);
    Z[i] = 1.1 + mag * 3.2; R[i] = rnd(); F[i] = far ? 1 : 0;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(Z, 1)); g.setAttribute('aRnd', new THREE.BufferAttribute(R, 1)); g.setAttribute('aFar', new THREE.BufferAttribute(F, 1));
  g.userData.minDist = RESP_MIN;
  return g;
})();
const respStarMat = new THREE.ShaderMaterial({
  uniforms: respU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexColors: true,
  vertexShader: [
    'uniform float uBreath, uDens, uPx, uTime; attribute float aSize, aRnd, aFar; varying vec3 vC; varying float vA;',
    'void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0);',
    ' float keep = smoothstep(aRnd - 0.08, aRnd + 0.08, uDens);',
    ' float beat = aFar * uBreath * (0.6 + 0.4*sin(aRnd*40.0));',
    ' float tw = 0.9 + 0.1*sin(uTime*(0.3+aRnd*0.5) + aRnd*60.0);',
    ' vC = color; vA = keep * tw * (0.62 + 0.38*beat);',
    ' gl_PointSize = clamp(aSize * (1.0 + 0.22*beat) * uPx, 1.0, 6.0);',
    ' gl_Position = projectionMatrix * mv; }'].join('\n'),
  fragmentShader: [
    'uniform float uAlpha, uBright; varying vec3 vC; varying float vA;',
    'void main(){ vec2 q = gl_PointCoord*2.0-1.0; float r2 = dot(q,q); if (r2 > 1.0) discard;',
    ' float a = exp(-r2*4.0) * vA * uAlpha * uBright; gl_FragColor = vec4(vC*a, a); }'].join('\n'),
});
const respStars = new THREE.Points(respStarGeo, respStarMat);
respStars.renderOrder = -92; respStars.frustumCulled = false; respGrp.add(respStars);

// Halo respiratorio: banda-aurora anular abierta en el horizonte lejano (radio 32 m).
const respHaloMat = new THREE.ShaderMaterial({
  uniforms: respU, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: [
    'uniform float uTime, uAlpha, uBright, uBreath; varying vec2 vUv; varying vec3 vP;',
    'void main(){ float ang = atan(vP.z, vP.x);',
    ' float wav = 0.04*sin(ang*3.0 + uTime*0.05) + 0.03*sin(ang*7.0 - uTime*0.03);',
    ' float c = 0.42 + 0.10*uBreath + wav; float w = 0.07 + 0.11*uBreath;',
    ' float band = exp(-pow((vUv.y - c)/w, 2.0));',
    ' float rays = 0.75 + 0.25*sin(ang*23.0 + vUv.y*6.0 + uTime*0.04);',
    ' vec3 inh = mix(vec3(0.20,0.22,0.70), vec3(0.12,0.35,0.85), vUv.y);',  // índigo-zafiro
    ' vec3 exh = mix(vec3(0.85,0.55,0.25), vec3(0.20,0.70,0.68), vUv.y);',  // ámbar cálido-turquesa
    ' vec3 col = mix(exh, inh, uBreath);',
    ' float a = band * rays * (0.035 + 0.045*uBreath) * uAlpha * uBright;',
    ' gl_FragColor = vec4(col*a, a); }'].join('\n'),
});
const respHalo = new THREE.Mesh(new THREE.CylinderGeometry(32, 32, 16, 96, 1, true), respHaloMat);
respHalo.renderOrder = -91; respHalo.frustumCulled = false; respGrp.add(respHalo);

const respState = {
  alpha: 0, phase: 0, breath: 0, period: RESP_RHYTHMS[prefs.respRitmo].period,
  rhythm: prefs.respRitmo, stage: 'inhale', minDist: RESP_MIN,
  hapticsEnabled: !!prefs.respHaptica, hapticCount: 0, lastHaptic: null,
  _prevStage: null, _transBlend: 0, _fromBreath: 0,
};
// Curva fisiológica C¹ por ritmo (4-6, 5-5, 4-7-8): coseno suave al inhalar, meseta estable en retención, coseno suave al exhalar.
function respEval(ph, rhythmId) {
  const r = RESP_RHYTHMS[rhythmId] || RESP_RHYTHMS['4-6'];
  const p = ((ph % 1) + 1) % 1;
  const ri = r.inhale / r.period;
  const rh = r.hold / r.period;
  const re = r.exhale / r.period;
  if (p < ri) return { stage: 'inhale', breath: 0.5 - 0.5 * Math.cos(Math.PI * (p / ri)) };
  if (rh > 0 && p < ri + rh) return { stage: 'hold', breath: 1.0 };
  const exP = (p - ri - rh) / re;
  return { stage: 'exhale', breath: 0.5 + 0.5 * Math.cos(Math.PI * exP) };
}
function respCurve(ph, rhythmId = respState.rhythm) { return respEval(ph, rhythmId).breath; }
function respRemapPhase(oldPh, oldId, newId) {
  const oldR = RESP_RHYTHMS[oldId] || RESP_RHYTHMS['4-6'];
  const newR = RESP_RHYTHMS[newId] || RESP_RHYTHMS['4-6'];
  const p = ((oldPh % 1) + 1) % 1;
  const oRi = oldR.inhale / oldR.period, oRh = oldR.hold / oldR.period, oRe = oldR.exhale / oldR.period;
  const nRi = newR.inhale / newR.period, nRh = newR.hold / newR.period, nRe = newR.exhale / newR.period;
  if (p < oRi) return (p / oRi) * nRi;
  if (oRh > 0 && p < oRi + oRh) {
    const f = (p - oRi) / oRh;
    return nRh > 0 ? nRi + f * nRh : nRi;
  }
  const exF = (p - oRi - oRh) / oRe;
  return nRi + nRh + exF * nRe;
}
function pulseRespHaptics(stage, time) {
  const inResp = prefs.scene === 'respiracion-estelar' && respState.alpha >= 0.5;
  const inAur = prefs.scene === 'aurora-cosmica' && prefs.auroraResp && typeof aurState !== 'undefined' && aurState.alpha >= 0.5 && aurState.breathMix >= 0.35;
  const inNeb = prefs.scene === 'nebulosa-lejana' && prefs.nebulosaResp && typeof nebState !== 'undefined' && nebState.alpha >= 0.5 && nebState.breathMix >= 0.35;
  if (!prefs.respHaptica || (!inResp && !inAur && !inNeb)) return;
  const hk = (!inResp && !inAur && inNeb) ? 0.75 : 1; // Nebulosa: aún más sutil
  const cfg = stage === 'inhale' ? { intensity: 0.16, duration: 90 }
    : stage === 'exhale' ? { intensity: 0.08, duration: 65 }
    : stage === 'hold' ? { intensity: 0.05, duration: 40 } : null;
  if (!cfg) return;
  cfg.intensity *= hk;
  try {
    const sess = renderer && renderer.xr && renderer.xr.isPresenting && renderer.xr.getSession ? renderer.xr.getSession() : null;
    if (!sess || !sess.inputSources) return;
    let pulsed = false;
    for (const src of sess.inputSources) {
      if (!src || src.hand || !src.gamepad) continue;
      const acts = src.gamepad.hapticActuators;
      if (acts && acts[0] && typeof acts[0].pulse === 'function') {
        acts[0].pulse(cfg.intensity, cfg.duration);
        pulsed = true;
      } else if (src.gamepad.vibrationActuator && typeof src.gamepad.vibrationActuator.playEffect === 'function') {
        src.gamepad.vibrationActuator.playEffect('dual-rumble', { duration: cfg.duration, strongMagnitude: cfg.intensity * 0.5, weakMagnitude: cfg.intensity });
        pulsed = true;
      }
    }
    if (pulsed) {
      respState.hapticCount++;
      respState.lastHaptic = { stage, intensity: cfg.intensity, duration: cfg.duration, time };
    }
  } catch (e) {}
}
function updateRespiracion(dt, time) {
  const want = prefs.scene === 'respiracion-estelar' ? 1 : 0;
  const auroraBreathOn = (prefs.scene === 'aurora-cosmica' && prefs.auroraResp) || (prefs.scene === 'nebulosa-lejana' && prefs.nebulosaResp);
  respState.alpha += (want - respState.alpha) * Math.min(1, dt * 1.6);
  if (respState.alpha < 0.002 && !want) { respState.alpha = 0; if (!auroraBreathOn) respState._prevStage = null; }
  respState.hapticsEnabled = !!prefs.respHaptica;
  respGrp.visible = respState.alpha > 0.01;
  if (!respGrp.visible && !auroraBreathOn) return;
  const r = RESP_RHYTHMS[prefs.respRitmo] || RESP_RHYTHMS['4-6'];
  respState.rhythm = r.id;
  respState.period = r.period;
  const stepDt = Math.max(0, Math.min(dt, 0.1));
  respState.phase = (respState.phase + stepDt / respState.period) % 1;
  const ev = respEval(respState.phase, r.id);
  respState.stage = ev.stage;
  if (respState._transBlend > 0) {
    respState._transBlend = Math.max(0, respState._transBlend - stepDt * 1.8);
    const k = respState._transBlend * respState._transBlend;
    respState.breath = ev.breath * (1 - k) + respState._fromBreath * k;
  } else {
    respState.breath = ev.breath;
  }
  if (respState._prevStage !== null && respState._prevStage !== ev.stage) {
    pulseRespHaptics(ev.stage, time);
  }
  respState._prevStage = ev.stage;
  if (!respGrp.visible) return;
  respGrp.position.copy(head);
  respHalo.position.set(0, -1.5, 0);
  respU.uTime.value = cosmicDrift.time; respU.uAlpha.value = respState.alpha; respU.uBreath.value = respState.breath;
  respU.uBright.value = 0.55 + 0.55 * (prefs.brightness ?? 1);
  respU.uDens.value = clamp(0.35 + 0.6 * (prefs.density ?? 1) * quality, 0.3, 1.05);
  respU.uPx.value = Math.min(2, renderer.getPixelRatio ? renderer.getPixelRatio() : 1);
}

/* --- Horizonte nocturno (Ronda 5): cielo negro estrellado >= 5 m + espejo infinito de agua calma con paralaje estereoscópico real --- */
const horGrp = new THREE.Group(); horGrp.visible = false; scene.add(horGrp);
const HOR_N = 3600, HOR_MIN = 5.0, HOR_WATER_Y = -1.55;
const horU = {
  uTime: { value: 0 }, uAlpha: { value: 0 }, uBright: { value: 1 },
  uDens: { value: 1 }, uSpeed: { value: 0.4 }, uPx: { value: 1 }, uWaterY: { value: HOR_WATER_Y },
};
const horDomeMat = new THREE.ShaderMaterial({
  uniforms: horU, side: THREE.BackSide, depthWrite: false, depthTest: false, transparent: true,
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: [
    'uniform float uTime, uAlpha, uBright; varying vec3 vD;',
    'float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }',
    'float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);',
    ' return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),',
    '  mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }',
    'void main(){ vec3 d = normalize(vD);',
    ' vec3 sky = mix(vec3(0.0014,0.0022,0.0068), vec3(0.0003,0.0005,0.0018), smoothstep(0.0, 0.55, d.y));',
    ' float mwAxis = abs(dot(d, normalize(vec3(0.36, 0.46, -0.81))));',
    ' float mw = exp(-mwAxis*mwAxis*18.0) * smoothstep(0.02, 0.25, d.y);',
    ' float mn = n3(d*3.2 + vec3(0.0, uTime*0.002, 0.0))*0.6 + n3(d*7.4)*0.4;',
    ' sky += vec3(0.006, 0.009, 0.018) * mw * smoothstep(0.38, 0.88, mn);',
    ' vec3 deepWater = mix(vec3(0.0026,0.0046,0.0105), vec3(0.0002,0.0004,0.0014), smoothstep(0.0, -0.45, d.y));',
    ' vec3 col = d.y >= 0.0 ? sky : deepWater;',
    ' float glow = exp(-abs(d.y) * 28.0);',
    ' col += vec3(0.016, 0.028, 0.056) * glow;',
    ' col = col * uBright + (h(d*913.0 + uTime) - 0.5) / 255.0;',
    ' gl_FragColor = vec4(max(col, 0.0), uAlpha); }',
  ].join('\n'),
});
const horDome = new THREE.Mesh(new THREE.SphereGeometry(48, 32, 24), horDomeMat);
horDome.renderOrder = -96; horDome.frustumCulled = false; horGrp.add(horDome);

const horStarGeo = (() => {
  let s = 1337; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const P = new Float32Array(HOR_N * 3), C = new Float32Array(HOR_N * 3);
  const Z = new Float32Array(HOR_N), R = new Float32Array(HOR_N), S = new Float32Array(HOR_N);
  const tcol = (k) => {
    const stops = [[1.0, 0.72, 0.46], [1.0, 0.87, 0.70], [1.0, 0.97, 0.93], [0.91, 0.95, 1.0], [0.68, 0.80, 1.0]];
    const x = k * 4, i = Math.min(3, Math.floor(x)), f = x - i, a = stops[i], b = stops[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
  for (let i = 0; i < HOR_N; i++) {
    let x, y, z, l;
    do { x = rnd() * 2 - 1; y = rnd(); z = rnd() * 2 - 1; l = Math.hypot(x, y, z); } while (l > 1 || l < 0.05 || y / l < 0.018);
    const far = i < HOR_N * 0.65;
    const dist = far ? 26 + rnd() * 18 : HOR_MIN + Math.pow(rnd(), 0.85) * 21;
    P[i * 3] = x / l * dist; P[i * 3 + 1] = y / l * dist; P[i * 3 + 2] = z / l * dist;
    const c = tcol(Math.pow(rnd(), 0.92)); C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2];
    const mag = Math.pow(rnd(), 3.1);
    Z[i] = 1.05 + mag * 3.5; R[i] = rnd(); S[i] = y / l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  g.setAttribute('aRnd', new THREE.BufferAttribute(R, 1));
  g.setAttribute('aElev', new THREE.BufferAttribute(S, 1));
  g.userData.minDist = HOR_MIN;
  return g;
})();

const horStarMat = new THREE.ShaderMaterial({
  uniforms: horU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexColors: true,
  vertexShader: [
    'uniform float uDens, uPx, uTime; attribute float aSize, aRnd, aElev; varying vec3 vC; varying float vA;',
    'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    ' float keep = smoothstep(aRnd - 0.07, aRnd + 0.07, uDens);',
    ' float tw = 0.88 + 0.12 * sin(uTime * (0.35 + aRnd * 0.7) + aRnd * 62.83);',
    ' float ext = smoothstep(0.015, 0.10, aElev);',
    ' vC = color; vA = keep * tw * (0.45 + 0.55 * ext);',
    ' gl_PointSize = clamp(aSize * uPx, 1.0, 6.5);',
    ' gl_Position = projectionMatrix * mv; }',
  ].join('\n'),
  fragmentShader: [
    'uniform float uAlpha, uBright; varying vec3 vC; varying float vA;',
    'void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;',
    ' float core = exp(-r2 * 4.4) + 0.35 * exp(-r2 * 16.0);',
    ' float a = core * vA * uAlpha * uBright; gl_FragColor = vec4(vC * a, a); }',
  ].join('\n'),
});
const horStars = new THREE.Points(horStarGeo, horStarMat);
horStars.renderOrder = -91; horStars.frustumCulled = false; horGrp.add(horStars);

// Reflejo estereoscópico real en 3D: cada estrella proyectada exactamente bajo el plano de agua (y = 2*uWaterY - starY) con Fresnel y micro-rizos.
const horReflMat = new THREE.ShaderMaterial({
  uniforms: horU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexColors: true,
  vertexShader: [
    'uniform float uDens, uPx, uTime, uSpeed, uWaterY; attribute float aSize, aRnd, aElev;',
    'varying vec3 vC; varying float vA; varying float vStretch;',
    'void main(){',
    ' float grazing = clamp(1.0 - aElev, 0.0, 1.0);',
    ' float t = uTime * (0.35 + 0.45 * uSpeed);',
    ' float w1 = sin(position.x * 0.45 + position.z * 0.31 + t * 0.9 + aRnd * 12.0);',
    ' float w2 = cos(position.x * 0.27 - position.z * 0.52 - t * 0.7 + aRnd * 25.0);',
    ' float shim = (0.014 + 0.052 * grazing * grazing);',
    ' vec3 rp = vec3(position.x + w1 * shim, 2.0 * uWaterY - position.y, position.z + w2 * shim);',
    ' vec4 mv = modelViewMatrix * vec4(rp, 1.0);',
    ' float keep = smoothstep(aRnd - 0.07, aRnd + 0.07, uDens);',
    ' float fresnel = 0.24 + 0.68 * pow(grazing, 2.8);',
    ' float shimmer = 0.80 + 0.20 * sin(t * (1.2 + aRnd * 1.4) + aRnd * 50.0);',
    ' vC = mix(color, color * vec3(0.84, 0.92, 1.0), 0.25);',
    ' vA = keep * fresnel * shimmer * (0.55 + 0.45 * smoothstep(0.015, 0.09, aElev));',
    ' vStretch = 1.0 + 1.15 * pow(grazing, 2.2);',
    ' gl_PointSize = clamp(aSize * (1.05 + 0.45 * grazing) * uPx, 1.1, 8.0);',
    ' gl_Position = projectionMatrix * mv; }',
  ].join('\n'),
  fragmentShader: [
    'uniform float uAlpha, uBright; varying vec3 vC; varying float vA; varying float vStretch;',
    'void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; q.x *= vStretch; float r2 = dot(q, q); if (r2 > 1.0) discard;',
    ' float core = exp(-r2 * 3.6) + 0.22 * exp(-r2 * 11.0);',
    ' float a = core * vA * uAlpha * uBright * 0.82; gl_FragColor = vec4(vC * a, a); }',
  ].join('\n'),
});
const horReflStars = new THREE.Points(horStarGeo, horReflMat);
horReflStars.renderOrder = -93; horReflStars.frustumCulled = false; horGrp.add(horReflStars);

// Espejo de agua calma infinita bajo los pies (brillo rasante sutil + ondas concéntricas lentísimas).
const horWaterMat = new THREE.ShaderMaterial({
  uniforms: horU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'uniform float uTime, uAlpha, uBright, uSpeed; varying vec3 vW;',
    'void main(){',
    ' vec2 xz = vW.xz; float r = length(xz); if (r > 68.0) discard;',
    ' float t = uTime * (0.28 + 0.35 * uSpeed);',
    ' float w = sin(xz.x * 0.65 + xz.y * 0.42 + t * 0.85) * 0.5 + sin(xz.x * 0.38 - xz.y * 0.78 - t * 0.62) * 0.35 + cos(xz.x * 1.15 + xz.y * 0.95 + t * 0.48) * 0.15;',
    ' float sheen = pow(max(0.0, w * 0.5 + 0.5), 4.0);',
    ' float ring = pow(max(0.0, sin(r * 1.25 - t * 0.95)), 6.0) * smoothstep(1.8, 3.6, r) * smoothstep(22.0, 7.0, r);',
    ' float farFade = smoothstep(68.0, 14.0, r);',
    ' float nearFade = smoothstep(0.9, 3.0, r);',
    ' float grazing = smoothstep(2.0, 26.0, r);',
    ' vec3 col = mix(vec3(0.09, 0.16, 0.30), vec3(0.18, 0.28, 0.48), grazing);',
    ' float a = (sheen * 0.036 * grazing * nearFade + ring * 0.028) * farFade * uAlpha * uBright;',
    ' gl_FragColor = vec4(col * a, a); }',
  ].join('\n'),
});
const horWaterGeo = new THREE.CircleGeometry(68, 72);
horWaterGeo.rotateX(-Math.PI / 2);
const horWater = new THREE.Mesh(horWaterGeo, horWaterMat);
horWater.position.set(0, HOR_WATER_Y, 0);
horWater.renderOrder = -92; horWater.frustumCulled = false; horGrp.add(horWater);

// Estrella fugaz lejana sincronizada con su reflejo en el espejo de agua.
function makeHorMeteor(isRefl) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  geo.setAttribute('aEnd', new THREE.BufferAttribute(new Float32Array([0, 1]), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uAlpha: { value: 0 }, uColor: { value: new THREE.Color(isRefl ? 0x9ec4ff : 0xddeaff) } },
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aEnd; varying float vE; void main(){ vE = aEnd; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float uAlpha; uniform vec3 uColor; varying float vE; void main(){ float a = pow(vE, 2.2) * uAlpha; gl_FragColor = vec4(uColor * a, a); }',
  });
  const line = new THREE.Line(geo, mat);
  line.visible = false; line.frustumCulled = false; line.renderOrder = isRefl ? -92 : -90;
  horGrp.add(line);
  return { line, geo, mat };
}
const horMetTop = makeHorMeteor(false), horMetRef = makeHorMeteor(true);
const horMetSt = { active: false, t: 0, dur: 1.4, next: 9 + Math.random() * 8, p0: new THREE.Vector3(), dir: new THREE.Vector3(), len: 3.4 };
function spawnHorMeteor() {
  const az = Math.random() * Math.PI * 2, el = 0.22 + Math.random() * 0.55, R = 34;
  horMetSt.p0.set(Math.cos(az) * Math.cos(el) * R, Math.sin(el) * R, Math.sin(az) * Math.cos(el) * R);
  const tAz = az + (Math.random() < 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.45);
  horMetSt.dir.set(Math.cos(tAz) * 10, -2.2 - Math.random() * 2.5, Math.sin(tAz) * 10).normalize();
  horMetSt.t = 0; horMetSt.dur = 1.2 + Math.random() * 0.6; horMetSt.len = 2.8 + Math.random() * 2.2;
  horMetSt.active = true; horMetTop.line.visible = horMetRef.line.visible = true;
}
// ───────── Ronda 11 · Aurora cósmica (vista aditiva) ─────────
const aurGrp = new THREE.Group(); aurGrp.visible = false; scene.add(aurGrp);
const AUR_N = 2600, AUR_MIN = 6.0, AUR_MAX = 110;
const aurU = { uTime: { value: 0 }, uAlpha: { value: 0 }, uBright: { value: 1 }, uDens: { value: 1 }, uPx: { value: 1 }, uBreath: { value: 0.5 }, uBreathMix: { value: 0 } };
const aurDome = new THREE.Mesh(new THREE.SphereGeometry(130, 32, 20), new THREE.ShaderMaterial({
  uniforms: aurU, side: THREE.BackSide, depthWrite: false, depthTest: false, transparent: true,
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: [
    'uniform float uTime, uAlpha, uBright, uBreath, uBreathMix; varying vec3 vD;',
    'float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }',
    'void main(){ vec3 d = normalize(vD);',
    ' float b = (uBreath - 0.5) * 2.0 * uBreathMix;',
    ' vec3 col = mix(vec3(0.0010,0.0016,0.0046), vec3(0.0002,0.0003,0.0012), smoothstep(0.0, 0.6, d.y));',
    ' col = mix(col, vec3(0.0003,0.0004,0.0010), smoothstep(0.0, -0.3, d.y));',
    ' col += vec3(0.0020,0.0060,0.0055) * smoothstep(0.55, 0.0, abs(d.y - 0.35)) * 0.6 * (1.0 + 0.30 * b);', // resplandor verdoso difuso que respira si se activa
    ' col += vec3(0.010,0.016,0.030) * exp(-abs(d.y) * 22.0);', // neblina del horizonte lejana
    ' col = col * uBright + (h(d*913.0 + uTime) - 0.5) / 255.0;',
    ' gl_FragColor = vec4(max(col, 0.0), uAlpha); }',
  ].join('\n'),
}));
aurDome.renderOrder = -96; aurDome.frustumCulled = false; aurGrp.add(aurDome);

const aurStarGeo = (() => {
  let s = 1103; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pos = new Float32Array(AUR_N * 3), col = new Float32Array(AUR_N * 3), siz = new Float32Array(AUR_N), ph = new Float32Array(AUR_N);
  let minD = Infinity;
  for (let i = 0; i < AUR_N; i++) {
    const u = rnd() * 2 - 1, y = -0.08 + Math.abs(u) * 1.08, az = rnd() * Math.PI * 2, rr = Math.sqrt(Math.max(0, 1 - y * y));
    const dist = AUR_MIN + Math.pow(rnd(), 0.6) * (AUR_MAX - AUR_MIN);
    pos[i * 3] = Math.cos(az) * rr * dist; pos[i * 3 + 1] = y * dist; pos[i * 3 + 2] = Math.sin(az) * rr * dist;
    minD = Math.min(minD, Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
    const t = rnd();
    const c = t < 0.38 ? [0.72, 0.82, 1.0] : t < 0.8 ? [1.0, 0.95, 0.86] : [1.0, 0.86, 0.62]; // azul-blanco · blanco cálido · dorado pálido
    col.set(c, i * 3);
    const m = Math.pow(rnd(), 3.2); siz[i] = 1.4 + m * 3.6; ph[i] = rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(siz, 1)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  g.userData.minDist = minD; return g;
})();
const aurStarMat = new THREE.ShaderMaterial({
  uniforms: aurU, depthWrite: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending,
  vertexShader: [
    'uniform float uTime, uPx, uDens; attribute vec3 aCol; attribute float aSize, aPh; varying vec3 vC; varying float vT;',
    'void main(){ float keep = smoothstep(aPh * 0.94 - 0.04, aPh * 0.94 + 0.04, uDens);',
    ' if (keep < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vT = 0.0; vC = vec3(0.0); return; }',
    ' vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;',
    ' float boost = 1.0 + max(0.0, uDens - 1.0) * 0.35;',
    ' vT = (0.82 + 0.18 * sin(uTime * (0.12 + aPh * 0.22) + aPh * 6.2832)) * keep * boost;', // parpadeo muy lento + densidad
    ' vC = aCol; gl_PointSize = clamp(aSize * boost * uPx * (0.85 + 6.0 / max(-mv.z, 6.0)), 1.0, 9.5); }',
  ].join('\n'),
  fragmentShader: [
    'uniform float uAlpha, uBright; varying vec3 vC; varying float vT;',
    'void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;',
    ' float a = exp(-d*d*12.0) + 0.22 * exp(-d*3.6);', // núcleo + halo físico suave
    ' a *= smoothstep(1.0, 0.7, d) * vT * uAlpha * uBright * 0.85;',
    ' gl_FragColor = vec4(vC, a); }',
  ].join('\n'),
});
const aurStars = new THREE.Points(aurStarGeo, aurStarMat);
aurStars.renderOrder = -91; aurStars.frustumCulled = false; aurGrp.add(aurStars);

// Cortinas: 4 profundidades (paralaje estéreo real), arcos abiertos en la bóveda
const AUR_LAYERS = [
  { r: 18, y: 4.0, h: 8, t0: -0.35, tl: 1.9, seed: 1.3, gain: 0.85 },
  { r: 28, y: 7.5, h: 11, t0: 1.9, tl: 2.3, seed: 4.7, gain: 0.95 },
  { r: 40, y: 11, h: 14, t0: 3.6, tl: 2.6, seed: 8.1, gain: 1.0 },
  { r: 55, y: 14, h: 12, t0: 5.0, tl: 2.4, seed: 12.9, gain: 0.8 },
];
const aurCurtainVS = [
  'uniform float uTime, uSeed, uR, uBreath, uBreathMix; varying vec2 vUv;',
  'void main(){ vUv = uv; vec3 p = position; float an = atan(p.z, p.x);',
  ' float b = (uBreath - 0.5) * 2.0 * uBreathMix;',
  ' float w = (sin(an*3.0 + uTime*0.035 + uSeed)*0.07 + sin(an*7.0 - uTime*0.05 + uSeed*1.7)*0.025) * (1.0 + 0.18 * b);', // ondulación orgánica ultra lenta (+ pulso respiratorio suave)
  ' p.y += uv.y * b * 1.15;', // ligera elevación al inhalar, descenso sereno al exhalar
  ' p.xz *= 1.0 + w - 0.018 * b * uv.y; p.xz += vec2(cos(an), sin(an)) * uv.y * uR * 0.12;', // ligera inclinación hacia fuera arriba
  ' gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }',
].join('\n');
const aurCurtainFS = [
  'uniform float uTime, uAlpha, uBright, uSeed, uGain, uBreath, uBreathMix; varying vec2 vUv;',
  'float h1(float x){ return fract(sin(x*127.1)*43758.5453); }',
  'float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f); return mix(h1(i), h1(i+1.0), f); }',
  'void main(){ float x = vUv.x, y = vUv.y;',
  ' float b = (uBreath - 0.5) * 2.0 * uBreathMix;',
  ' float rays = n1(x*70.0 + uSeed*11.0 + uTime*0.012)*0.6 + n1(x*190.0 - uTime*0.018 + uSeed)*0.4;',
  ' rays = 0.35 + 0.65 * rays * rays;', // estriaciones verticales suaves
  ' float fold = 0.45 + 0.55 * n1(x*7.0 + uTime*0.008 + uSeed*3.0);',
  ' float vert = smoothstep(0.0, 0.10, y) * exp(-y*1.9) * (1.0 - smoothstep(0.72, 1.0, y));',
  ' float edge = smoothstep(0.0, 0.16, x) * smoothstep(1.0, 0.84, x);',
  ' vec3 c = mix(vec3(0.10,0.85,0.52), vec3(0.08,0.62,0.68), smoothstep(0.04, 0.32, y));', // esmeralda → turquesa
  ' c = mix(c, vec3(0.30,0.22,0.78), smoothstep(0.35, 0.95, y));', // → índigo / violeta etéreo
  ' c = mix(c, c * vec3(0.95, 1.12, 1.14) + vec3(0.02, 0.07, 0.06), max(0.0, b) * 0.45);', // matiz luminoso suave en apogeo de inhalación
  ' float bLum = 1.0 + 0.28 * b;', // modulación respiratoria orgánica (0.72..1.28; 1.0 si apagado)
  ' float a = vert * edge * rays * fold * uGain * uAlpha * uBright * bLum * 0.20;',
  ' gl_FragColor = vec4(c, a); }',
].join('\n');
const aurCurtains = AUR_LAYERS.map((L) => {
  const geo = new THREE.CylinderGeometry(L.r, L.r, L.h, 120, 1, true, L.t0, L.tl);
  geo.translate(0, L.y + L.h / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: aurU.uTime, uAlpha: aurU.uAlpha, uBright: aurU.uBright, uBreath: aurU.uBreath, uBreathMix: aurU.uBreathMix, uSeed: { value: L.seed }, uGain: { value: L.gain }, uR: { value: L.r } },
    vertexShader: aurCurtainVS, fragmentShader: aurCurtainFS,
    side: THREE.DoubleSide, depthWrite: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = -94; m.frustumCulled = false; aurGrp.add(m); return m;
});
// Anillo de neblina muy tenue y lejana en el horizonte
const aurRing = new THREE.Mesh(new THREE.CylinderGeometry(95, 95, 10, 96, 1, true), new THREE.ShaderMaterial({
  uniforms: aurU, side: THREE.BackSide, depthWrite: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform float uAlpha, uBright, uBreath, uBreathMix; varying vec2 vUv; void main(){ float b = (uBreath - 0.5) * 2.0 * uBreathMix; float a = exp(-abs(vUv.y - 0.38) * 7.0) * 0.05 * (1.0 + 0.22 * b) * uAlpha * uBright; gl_FragColor = vec4(0.30, 0.42, 0.62, a); }',
}));
aurRing.position.y = 1.5; aurRing.renderOrder = -95; aurRing.frustumCulled = false; aurGrp.add(aurRing);
const aurState = { alpha: 0, breathMix: 0, breath: 0.5 };
const auroraInfo = {
  starCount: AUR_N, minStarDist: aurStarGeo.userData.minDist, curtainCount: aurCurtains.length,
  minCurtainRadius: Math.min(...AUR_LAYERS.map(l => l.r)), curtainRadii: AUR_LAYERS.map(l => l.r),
  get uBright() { return aurU.uBright.value; }, get uDens() { return aurU.uDens.value; }, get alpha() { return aurState.alpha; }, get visible() { return aurGrp.visible; },
  get breathEnabled() { return !!prefs.auroraResp; }, get breathMix() { return aurState.breathMix; }, get breath() { return aurState.breath; },
  get rhythm() { return respState.rhythm; }, get stage() { return respState.stage; },
};
function updateAurora(dt, time) {
  const want = prefs.scene === 'aurora-cosmica' ? 1 : 0;
  aurState.alpha += (want - aurState.alpha) * (1 - Math.exp(-dt / 0.65));
  if (aurState.alpha < 0.002 && !want) aurState.alpha = 0;
  const wantB = (prefs.scene === 'aurora-cosmica' && prefs.auroraResp) ? 1 : 0;
  aurState.breathMix += (wantB - aurState.breathMix) * (1 - Math.exp(-dt / 1.1));
  if (aurState.breathMix < 0.002 && !wantB) aurState.breathMix = 0;
  if (aurState.breathMix > 0.998 && wantB) aurState.breathMix = 1;
  aurState.breath = (typeof respState !== 'undefined' && respState) ? respState.breath : 0.5;
  aurGrp.visible = aurState.alpha > 0.01;
  if (!aurGrp.visible) return;
  aurGrp.position.copy(head);
  aurU.uTime.value = cosmicDrift.time; aurU.uAlpha.value = aurState.alpha;
  aurU.uBright.value = prefs.brightness ?? 1;
  aurU.uDens.value = starDensValue();
  aurU.uBreath.value = aurState.breath;
  aurU.uBreathMix.value = aurState.breathMix;
  aurU.uPx.value = renderer.getPixelRatio();
}

// ── Nebulosa lejana (Ronda 14): 3 capas esféricas concéntricas de polvo interestelar (20 / 44 / 82 m),
// ruido 3D sobre la dirección (cero costuras UV), fondo #000 puro y campo estelar ≥ 6,5 m.
const nebGrp = new THREE.Group(); nebGrp.visible = false; scene.add(nebGrp);
const NBL_N = 2600, NBL_MIN = 6.5, NBL_MAX = 110;
const nebU = { uTime: { value: 0 }, uAlpha: { value: 0 }, uBright: { value: 1 }, uDens: { value: 1 }, uPx: { value: 1 }, uBreathMix: { value: 0 } };
const NBL_LAG = [0, 0.045, 0.09]; // Ronda 17: oleada serena de la capa cercana hacia las lejanas (fracción de ciclo)
const NBL_LAYERS = [
  { r: 20, seed: 1.7, gain: 0.55, sc: 1.6 },
  { r: 44, seed: 5.3, gain: 0.80, sc: 2.3 },
  { r: 82, seed: 9.1, gain: 1.00, sc: 3.1 },
];
const nebVS = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const nebFS = [
  'uniform float uTime, uAlpha, uBright, uSeed, uGain, uSc, uBreathL, uBreathMix; varying vec3 vDir;',
  'float hh(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }',
  'float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);',
  ' return mix(mix(mix(hh(i), hh(i+vec3(1,0,0)), f.x), mix(hh(i+vec3(0,1,0)), hh(i+vec3(1,1,0)), f.x), f.y),',
  '            mix(mix(hh(i+vec3(0,0,1)), hh(i+vec3(1,0,1)), f.x), mix(hh(i+vec3(0,1,1)), hh(i+vec3(1,1,1)), f.x), f.y), f.z); }',
  'float fbm(vec3 p){ return 0.5*n3(p) + 0.3*n3(p*2.03+3.1) + 0.2*n3(p*4.11+7.7); }', // 3 octavas
  'void main(){ vec3 d = normalize(vDir); float t = uTime * 0.006;',
  ' float b = (uBreathL - 0.5) * 2.0 * uBreathMix;', // Ronda 17: 0 exacto con la opción apagada
  ' vec3 p = d * uSc * (1.0 - 0.018 * b) + vec3(uSeed, uSeed*0.7, -uSeed) + vec3(t, t*0.6, -t*0.4);',
  ' vec3 w = vec3(n3(p*1.3+11.0), n3(p*1.3+23.0), n3(p*1.3+37.0)) - 0.5;', // domain warping ligero
  ' float f = fbm(p + w * 0.9);',
  ' float fil = smoothstep(0.42 - 0.035 * b, 0.78 - 0.02 * b, f);',
  ' float band = 0.35 + 0.65 * exp(-pow(dot(d, normalize(vec3(0.3, 0.55, 0.78))), 2.0) * 3.0);', // banda galáctica difusa
  ' float dens = fil * fil * band;',
  ' vec3 c = mix(vec3(0.10,0.08,0.38), vec3(0.32,0.18,0.62), smoothstep(0.45, 0.70, f));', // índigo → violeta-zafiro
  ' c = mix(c, vec3(0.12,0.46,0.60), smoothstep(0.55, 0.95, w.x + 0.5) * 0.25);', // gas ionizado cian sutil
  ' c = mix(c, vec3(0.85,0.55,0.48), smoothstep(0.70, 0.86, f) * 0.45);', // trazas doradas/rosadas en lo más denso
  ' c = mix(c, c * vec3(1.10, 0.98, 0.88), max(b, 0.0) * 0.55);',
  ' c = mix(c, c * vec3(0.90, 0.98, 1.10), max(-b, 0.0) * 0.55);',
  ' float a = dens * uGain * uAlpha * uBright * 0.16 * (1.0 + 0.16 * b);',
  ' gl_FragColor = vec4(c * a, 1.0); }',
].join('\n');
const nebLayers = NBL_LAYERS.map((L) => {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: nebU.uTime, uAlpha: nebU.uAlpha, uBright: nebU.uBright, uSeed: { value: L.seed }, uGain: { value: L.gain }, uSc: { value: L.sc }, uBreathL: { value: 0.5 }, uBreathMix: nebU.uBreathMix },
    vertexShader: nebVS, fragmentShader: nebFS,
    side: THREE.BackSide, depthWrite: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(L.r, 48, 32), mat);
  m.renderOrder = -97 + NBL_LAYERS.indexOf(L) * 0; m.frustumCulled = false; m.userData.radius = L.r; nebGrp.add(m); return m;
});
nebLayers.forEach((m, k) => { m.renderOrder = -97 + (2 - k); }); // lejana primero
const nebStarGeo = (() => {
  let s = 1409; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pos = new Float32Array(NBL_N * 3), col = new Float32Array(NBL_N * 3), siz = new Float32Array(NBL_N), ph = new Float32Array(NBL_N);
  let minD = Infinity;
  for (let i = 0; i < NBL_N; i++) {
    const y = rnd() * 2 - 1, az = rnd() * Math.PI * 2, rr = Math.sqrt(Math.max(0, 1 - y * y));
    const dist = Math.max(NBL_MIN, 8 + Math.pow(rnd(), 0.6) * (NBL_MAX - 8));
    pos[i * 3] = Math.cos(az) * rr * dist; pos[i * 3 + 1] = y * dist; pos[i * 3 + 2] = Math.sin(az) * rr * dist;
    minD = Math.min(minD, Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
    const t = rnd();
    const c = t < 0.34 ? [0.70, 0.80, 1.0] : t < 0.78 ? [1.0, 0.98, 0.95] : [1.0, 0.84, 0.58]; // azul-blanco · blanco · dorado cálido
    col.set(c, i * 3);
    const m = Math.pow(rnd(), 3.2); siz[i] = 1.3 + m * 3.4; ph[i] = rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(siz, 1)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  g.userData.minDist = minD; return g;
})();
const nebStars = new THREE.Points(nebStarGeo, new THREE.ShaderMaterial({
  uniforms: nebU, vertexShader: aurStarMat.vertexShader, fragmentShader: aurStarMat.fragmentShader,
  depthWrite: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending,
}));
nebStars.renderOrder = -93; nebStars.frustumCulled = false; nebGrp.add(nebStars);
const nebState = { alpha: 0, breathMix: 0, layerBreath: [0.5, 0.5, 0.5] };
const nebulosaInfo = {
  starCount: NBL_N, minStarDist: nebStarGeo.userData.minDist, layerCount: nebLayers.length, layerRadii: NBL_LAYERS.map(l => l.r),
  minLayerRadius: Math.min(...NBL_LAYERS.map(l => l.r)),
  get uBright() { return nebU.uBright.value; }, get uDens() { return nebU.uDens.value; }, get alpha() { return nebState.alpha; }, get visible() { return nebGrp.visible; },
  get breathEnabled() { return !!prefs.nebulosaResp; }, get breathMix() { return nebState.breathMix; }, get layerBreath() { return nebLayers.map(m => m.material.uniforms.uBreathL.value); }, layerLag: NBL_LAG,
};
function updateNebulosa(dt, time) {
  const want = prefs.scene === 'nebulosa-lejana' ? 1 : 0;
  nebState.alpha += (want - nebState.alpha) * (1 - Math.exp(-dt / 0.65));
  if (nebState.alpha < 0.002 && !want) nebState.alpha = 0;
  nebGrp.visible = nebState.alpha > 0.01;
  if (!nebGrp.visible) return;
  nebGrp.position.copy(head);
  nebU.uTime.value = cosmicDrift.time; nebU.uAlpha.value = nebState.alpha;
  nebU.uBright.value = prefs.brightness ?? 1;
  nebU.uDens.value = starDensValue();
  nebU.uPx.value = renderer.getPixelRatio();
  // Ronda 17 · Nebulosa que respira (motor C¹ compartido de la Ronda 13)
  const wantB = (prefs.scene === 'nebulosa-lejana' && prefs.nebulosaResp) ? 1 : 0;
  nebState.breathMix += (wantB - nebState.breathMix) * (1 - Math.exp(-dt / 1.1));
  if (nebState.breathMix < 0.002 && !wantB) nebState.breathMix = 0;
  if (nebState.breathMix > 0.998 && wantB) nebState.breathMix = 1;
  nebU.uBreathMix.value = nebState.breathMix;
  const rs = (typeof respState !== 'undefined' && respState) ? respState : null;
  const k = rs && rs._transBlend > 0 ? rs._transBlend * rs._transBlend : 0;
  for (let i = 0; i < nebLayers.length; i++) {
    let bv = 0.5;
    if (rs && nebState.breathMix > 0) bv = i === 0 ? rs.breath : respCurve(((rs.phase - NBL_LAG[i]) % 1 + 1) % 1) * (1 - k) + rs._fromBreath * k;
    nebState.layerBreath[i] = bv; nebLayers[i].material.uniforms.uBreathL.value = bv;
  }
}


function starDensValue() {
  const d = (prefs.density ?? 1) * quality;
  return clamp(((d - 0.5) / 0.5) * 0.62 + 0.38, 0.35, 1.2);
}
const horState = { alpha: 0, minDist: HOR_MIN, waterY: HOR_WATER_Y, starCount: HOR_N };
function updateHorizonte(dt, time) {
  const want = prefs.scene === 'horizonte-nocturno' ? 1 : 0;
  horState.alpha += (want - horState.alpha) * (1 - Math.exp(-dt / 0.65));
  if (horState.alpha < 0.002 && !want) horState.alpha = 0;
  horGrp.visible = horState.alpha > 0.01;
  if (!horGrp.visible) { horMetTop.line.visible = horMetRef.line.visible = false; return; }
  const br = 0.55 + 0.55 * (prefs.brightness ?? 1);
  const dens = starDensValue();
  const spd = SPEED[prefs.speed] ?? 0.4;
  horGrp.position.copy(head);
  horU.uTime.value = cosmicDrift.time; horU.uAlpha.value = horState.alpha; horU.uBright.value = br;
  horU.uDens.value = dens; horU.uSpeed.value = spd;
  horU.uPx.value = Math.min(2, renderer.getPixelRatio ? renderer.getPixelRatio() : 1);
  if (!horMetSt.active) {
    horMetSt.next -= dt * cosmicDrift.speed;
    if (horMetSt.next <= 0 && cosmicDrift.speed > 0.001) spawnHorMeteor();
  } else {
    horMetSt.t += dt * Math.max(0.25, cosmicDrift.speed);
    const u = horMetSt.t / horMetSt.dur;
    if (u >= 1) {
      horMetSt.active = false; horMetTop.line.visible = horMetRef.line.visible = false;
      horMetSt.next = 11 + Math.random() * 10;
    } else {
      const dist = u * 11.5;
      const hx = horMetSt.p0.x + horMetSt.dir.x * dist, hy = horMetSt.p0.y + horMetSt.dir.y * dist, hz = horMetSt.p0.z + horMetSt.dir.z * dist;
      const tx = hx - horMetSt.dir.x * horMetSt.len, ty = hy - horMetSt.dir.y * horMetSt.len, tz = hz - horMetSt.dir.z * horMetSt.len;
      const aTop = horMetTop.geo.attributes.position.array;
      aTop[0] = tx; aTop[1] = ty; aTop[2] = tz; aTop[3] = hx; aTop[4] = hy; aTop[5] = hz;
      horMetTop.geo.attributes.position.needsUpdate = true;
      const aRef = horMetRef.geo.attributes.position.array;
      aRef[0] = tx; aRef[1] = 2 * HOR_WATER_Y - ty; aRef[2] = tz; aRef[3] = hx; aRef[4] = 2 * HOR_WATER_Y - hy; aRef[5] = hz;
      horMetRef.geo.attributes.position.needsUpdate = true;
      const envA = Math.sin(u * Math.PI) * horState.alpha * br;
      horMetTop.mat.uniforms.uAlpha.value = envA * 0.65;
      horMetRef.mat.uniforms.uAlpha.value = envA * 0.42;
    }
  }
}

let profAlpha = 0;
function updateProfundo(dt, time) {
  const want = prefs.scene === 'espacio-profundo' ? 1 : 0;
  profAlpha += (want - profAlpha) * (1 - Math.exp(-dt / 0.6));
  profundoGrp.visible = profAlpha > 0.01;
  if (!profundoGrp.visible) { profMeteor.visible = false; return; }
  const br = 0.55 + 0.55 * (prefs.brightness ?? 1);
  const dens = starDensValue();
  const spd = SPEED[prefs.speed] ?? 1;
  profDome.position.copy(head);
  profDomeMat.uniforms.uTime.value = cosmicDrift.time;
  profDomeMat.uniforms.uAlpha.value = profAlpha;
  profDomeMat.uniforms.uBright.value = br;
  profDomeMat.uniforms.uSpeed.value = spd;
  profMat.uniforms.uTime.value = cosmicDrift.time;
  profMat.uniforms.uAlpha.value = profAlpha;
  profMat.uniforms.uBright.value = br;
  profMat.uniforms.uDens.value = dens;
  profMat.uniforms.uSpeed.value = spd;
  // Estrellas fugaces sutiles
  if (!profMeteorSt.active) {
    profMeteorSt.next -= dt * cosmicDrift.speed;
    if (profMeteorSt.next <= 0 && cosmicDrift.speed > 0.001) spawnProfMeteor();
    profMeteor.visible = false;
  } else {
    profMeteorSt.t += dt * Math.max(0.25, cosmicDrift.speed);
    const u = profMeteorSt.t / profMeteorSt.dur;
    if (u >= 1) {
      profMeteorSt.active = false;
      profMeteorSt.next = 16 + rnd() * 14;
      profMeteor.visible = false;
    } else {
      const envM = Math.sin(u * Math.PI);
      const headDist = u * profMeteorSt.span;
      const tailDist = Math.max(0, headDist - profMeteorSt.len * (0.45 + 0.55 * envM));
      const p0 = profMeteorSt.p0, dr = profMeteorSt.dir;
      profMeteorPos[0] = head.x + p0.x + dr.x * tailDist;
      profMeteorPos[1] = head.y + p0.y + dr.y * tailDist;
      profMeteorPos[2] = head.z + p0.z + dr.z * tailDist;
      profMeteorPos[3] = head.x + p0.x + dr.x * headDist;
      profMeteorPos[4] = head.y + p0.y + dr.y * headDist;
      profMeteorPos[5] = head.z + p0.z + dr.z * headDist;
      profMeteorGeo.attributes.position.needsUpdate = true;
      profMeteorMat.uniforms.uAlpha.value = profAlpha * br * envM * 0.68;
      profMeteor.visible = true;
    }
  }
}


/* Universo que llega: las partículas nacen lejos, en un volumen profundo, y fluyen
   hacia y alrededor del usuario (no a la cara). Paralaje real: el campo es del mundo
   (el centro sigue la cabeza con retardo). No se toca Universo ni Universo en expansión. */
const LLEGA_N = 1600;
const llegaGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(LLEGA_N * 3), Z = new Float32Array(LLEGA_N), S = new Float32Array(LLEGA_N), Cc = new Float32Array(LLEGA_N * 3), MS = new Float32Array(LLEGA_N);
  for (let i = 0; i < LLEGA_N; i++) {
    const d = new THREE.Vector3(randn(), randn(), randn()).normalize();
    P[i * 3] = d.x; P[i * 3 + 1] = d.y; P[i * 3 + 2] = d.z;
    S[i] = rnd();
    Z[i] = 0.022 + rnd() * 0.040;
    MS[i] = 0.70 + rnd() * 0.85;                                       // distancia mínima al pasar (m): rodean la cabeza
    const tk = rnd(), br = 0.72 + rnd() * 0.55;
    const col = tk < 0.52 ? [0.82, 0.90, 1] : tk < 0.82 ? [1, 1, 1] : [1, 0.90, 0.78];
    Cc[i * 3] = col[0] * br; Cc[i * 3 + 1] = col[1] * br; Cc[i * 3 + 2] = col[2] * br;
  }
  llegaGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  llegaGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  llegaGeo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  llegaGeo.setAttribute('aCol', new THREE.BufferAttribute(Cc, 3));
  llegaGeo.setAttribute('aMiss', new THREE.BufferAttribute(MS, 1));
  llegaGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const llegaMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uTime: { value: 0 }, uAlpha: { value: 0 }, uCenter: { value: new THREE.Vector3(0, 1.55, 0) } },
  vertexShader: `attribute float aSize, aSeed, aMiss; attribute vec3 aCol; uniform float uH, uTime, uAlpha; uniform vec3 uCenter;
varying vec3 vC; varying float vA;
void main(){
  float breathe = 0.82 + 0.18 * sin(uTime * 0.22);
  float cyc = 16.0 + aSeed * 20.0;
  float life = fract(aSeed * 0.97 + uTime * breathe / cyc);
  float rFar = 38.0 + aSeed * 16.0, rBack = -10.0;
  float r = mix(rFar, rBack, life);
  vec3 dir = position;
  vec3 up = abs(dir.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 side = normalize(cross(dir, up));
  vec3 p = uCenter + dir * r + side * aMiss;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.1);
  float dist = length(mv.xyz);
  float fadeIn = smoothstep(0.0, 0.12, life);
  float fadeOut = 1.0 - smoothstep(0.84, 1.0, life);
  float close = smoothstep(0.50, 1.20, dist);
  float prox = smoothstep(rFar * 0.85, 2.2, dist);
  float tw = 0.84 + 0.16 * sin(uTime * (0.35 + aSeed * 1.1) + aSeed * 50.0);
  vA = uAlpha * fadeIn * fadeOut * close * tw * mix(0.32, 1.15, prox);
  vC = aCol * mix(0.70, 1.22, prox);
  float sz = aSize * mix(0.70, 2.35, prox);
  gl_PointSize = clamp(sz * projectionMatrix[1][1] * uH * 0.5 / w, 1.8, 36.0);
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){
  vec2 u = (gl_PointCoord - 0.5) * 2.0;
  float r = length(u);
  if (r > 1.0) discard;
  float a = exp(-r * r * 3.6);
  float core = exp(-r * r * 18.0);
  gl_FragColor = vec4(vC * (a + core) * vA, 1.0);
}`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const llegaPts = new THREE.Points(llegaGeo, llegaMat);
llegaPts.renderOrder = -89; llegaPts.frustumCulled = false; llegaPts.visible = false; scene.add(llegaPts);
const llegaCtr = new THREE.Vector3(0, 1.55, 0);
function updateLlega(dt, time) {
  const want = prefs.scene === 'llega' ? 1 : 0;
  const u = llegaMat.uniforms;
  const curA = u.uAlpha.value;
  u.uAlpha.value = curA + (want - curA) * (1 - Math.exp(-dt / 0.6));
  llegaPts.visible = u.uAlpha.value > 0.01;
  if (!llegaPts.visible) return;
  u.uTime.value = time;
  // el centro sigue la cabeza con retardo (~4 s): al asomarte hay paralaje; al andar, el campo acaba recentrándose
  llegaCtr.lerp(head, 1 - Math.exp(-dt / 4.0));
  u.uCenter.value.copy(llegaCtr);
}

/* Universo en expansión: capa propia. El fondo «Universo» no se toca. Todo el movimiento va en el shader (barato en Quest). */
const EXP_N = 1100, NEB_N = 48;
const expGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(EXP_N * 3), Z = new Float32Array(EXP_N), S = new Float32Array(EXP_N), Cc = new Float32Array(EXP_N * 3);
  for (let i = 0; i < EXP_N; i++) {
    const d = new THREE.Vector3(randn(), randn(), randn()).normalize();
    P[i * 3] = d.x; P[i * 3 + 1] = d.y; P[i * 3 + 2] = d.z;
    Z[i] = 0.045 + Math.pow(rnd(), 3) * 0.11;
    S[i] = rnd();
    const tk = rnd(), br = 0.42 + rnd() * 0.5;
    const col = tk < 0.55 ? [0.72, 0.84, 1] : tk < 0.82 ? [1, 1, 1] : [1, 0.88, 0.75];
    Cc[i * 3] = col[0] * br; Cc[i * 3 + 1] = col[1] * br; Cc[i * 3 + 2] = col[2] * br;
  }
  expGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  expGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  expGeo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  expGeo.setAttribute('aCol', new THREE.BufferAttribute(Cc, 3));
  expGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const expMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uTime: { value: 0 }, uAlpha: { value: 0 } },
  vertexShader: `attribute float aSize, aSeed; attribute vec3 aCol; uniform float uH, uTime, uAlpha; varying vec3 vC; varying float vA;
void main(){
  float cyc = 100.0 + aSeed * 60.0;
  float life = fract(aSeed * 0.97 + uTime / cyc);
  float u = life * life * (3.0 - 2.0 * life);
  float r = mix(7.5, 44.0, u);
  vec3 p = position * r;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.1);
  gl_PointSize = clamp(aSize * projectionMatrix[1][1] * uH * 0.5 / w, 1.5, 10.0);
  float fade = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.72, 1.0, life));
  vA = uAlpha * fade * 0.82; vC = aCol;
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = (1.0 - r); a *= a; gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const expStars = new THREE.Points(expGeo, expMat);
expStars.renderOrder = -91; expStars.frustumCulled = false; expStars.visible = false; scene.add(expStars);

const nebGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(NEB_N * 3), Z = new Float32Array(NEB_N), S = new Float32Array(NEB_N), Cc = new Float32Array(NEB_N * 3);
  for (let i = 0; i < NEB_N; i++) {
    const d = new THREE.Vector3(randn(), randn() * 0.7, randn()).normalize();
    P[i * 3] = d.x; P[i * 3 + 1] = d.y; P[i * 3 + 2] = d.z;
    Z[i] = 1.6 + rnd() * 2.8;
    S[i] = rnd();
    const tk = rnd(), br = 0.10 + rnd() * 0.12;
    const col = tk < 0.4 ? [0.25, 0.32, 0.75] : tk < 0.75 ? [0.45, 0.22, 0.70] : [0.55, 0.30, 0.42];
    Cc[i * 3] = col[0] * br; Cc[i * 3 + 1] = col[1] * br; Cc[i * 3 + 2] = col[2] * br;
  }
  nebGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  nebGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  nebGeo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  nebGeo.setAttribute('aCol', new THREE.BufferAttribute(Cc, 3));
  nebGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const nebMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uTime: { value: 0 }, uAlpha: { value: 0 } },
  vertexShader: `attribute float aSize, aSeed; attribute vec3 aCol; uniform float uH, uTime, uAlpha; varying vec3 vC; varying float vA;
void main(){
  float cyc = 150.0 + aSeed * 70.0;
  float life = fract(aSeed * 0.93 + uTime / cyc);
  float u = life * life * (3.0 - 2.0 * life);
  float r = mix(10.0, 38.0, u);
  vec3 p = position * r;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.1);
  gl_PointSize = clamp(aSize * projectionMatrix[1][1] * uH * 0.5 / w, 12.0, 90.0);
  float fade = smoothstep(0.0, 0.16, life) * (1.0 - smoothstep(0.68, 1.0, life));
  vA = uAlpha * fade; vC = aCol;
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = 1.0 - r; a = a * a * (3.0 - 2.0 * a); gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const expNeb = new THREE.Points(nebGeo, nebMat);
expNeb.renderOrder = -92; expNeb.frustumCulled = false; expNeb.visible = false; scene.add(expNeb);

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
function makeTorsoMat(tint, frag = TORSO_FRAG) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...shared, uAlpha: { value: 0.4 }, uTint: { value: new THREE.Color(tint[0], tint[1], tint[2]) } },
    vertexShader: TORSO_VERT, fragmentShader: frag,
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
  torso.visible = torsoM.visible = prefs.trunk && gPw > 0.01;
  if (!prefs.trunk || gPw <= 0.01) return;
  const sc = cur.spread * (1 + 1.2 * ex);
  torso.position.set(head.x, head.y, head.z);
  torso.rotation.y = bodyYaw;
  torso.scale.set(sc, 1, 0.62 * sc);
  torso.updateMatrix(); torso.matrixWorld.copy(torso.matrix);
  torsoM.userData.src = torso.matrix;
  const al = 0.42 * cur.alpha * br * pf * (1 - 0.85 * ex) * gPw;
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
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'TEXTAREA' || tag === 'INPUT' || (e.target && e.target.isContentEditable)) return;
  if (gOn) {
    if (e.key === 'ArrowRight') { guided.nudge(5); return; }
    if (e.key === 'ArrowLeft') { guided.nudge(-5); return; }
    if (e.key === 'p' || e.key === 'P' || e.key === ' ') { if (guided.state === 'idle') guided.start(); else guided.toggle(); e.preventDefault(); return; }
  }
  if (e.key >= '1' && e.key <= '4') setState(parseInt(e.key, 10) - 1);
  else if (e.key === 'ArrowRight' || e.key === ' ') switchState(1);
  else if (e.key === 'ArrowLeft') switchState(-1);
});
for (let i = 0; i < 2; i++) {
  const ctrl = renderer.xr.getController(i);
  ctrl.addEventListener('selectstart', () => { if (typeof vrMenu !== 'undefined') vrMenu.select(i, false); }); // gatillo o pellizco: solo usa el menú
  scene.add(ctrl);
  scene.add(renderer.xr.getControllerGrip(i));
  const hand = renderer.xr.getHand(i);
  hand.addEventListener('pinchstart', () => { if (typeof vrMenu !== 'undefined') vrMenu.select(i, true); });
  scene.add(hand);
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
  // en la guiada no hay espejos: el visor encuadra el cuerpo entero (de pies a cabeza)
  const mid = cur.mirrorDist * 0.5 * prefs.space * (1 - 0.85 * gw);
  const want = new THREE.Vector3(0, 1.20 - 0.36 * gw, -mid);
  const aspect = Math.max(camera.aspect || 1, 0.28);
  const portrait = aspect < 0.86;
  let az0 = portrait ? 0.62 : 1.12;
  let halfW = mid * 0.62 + (prefs.membrana ? 0.75 * mem.w : 0), halfH = 1.02 + 0.22 * gw + (prefs.membrana ? 0.55 * mem.w : 0);
  const cosm = typeof gOn !== 'undefined' && gOn && prefs.guia === 'cosmico' && gw > 0.15;
  if (cosm) {
    // Vista tipo visor (2D): la cámara queda junto a la cabeza y mira al frente.
    orbit.target.set(0, 1.45, -18);
    camera.position.set(0.15, 1.7, 2.4);
    camera.lookAt(orbit.target);
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    return;
  } else if (prefs.scene === 'llega') {
    orbit.target.set(0, 1.55, -12);
    camera.position.set(0.08, 1.62, 0.2);
    camera.lookAt(orbit.target);
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    return;
  } else if (isCos(prefs.scene)) {
    orbit.target.set(0, 1.9, -20);
    camera.position.set(0.1, 1.65, 0.3);
    camera.lookAt(orbit.target);
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    return;
  } else if (isOri(prefs.scene)) {
    // vista de escritorio: detrás del cuerpo, mirando al mar; al final el planeta de mar
    const S = ori.s || 0, tw = mt(time);
    orbit.target.set(Math.sin(tw * 0.05) * 0.4 * (1 - S), 1.2 + (-33.4 - 1.2) * S, -3 + (-55 + 3) * S);
    camera.position.set(0.9 * (1 - S) + Math.sin(tw * 0.04) * 0.3, 1.9 + 0.6 * S, 2.6 + 0.8 * S);
    camera.lookAt(orbit.target);
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    return;
  } else if (prefs.scene === 'abierto' || prefs.scene === 'atravesar') {
    want.set(0, 1.45, prefs.scene === 'atravesar' ? -5.5 : -7);
    az0 = 0.22;
    halfW = 7; halfH = 2.6;
  }
  orbit.target.lerp(want, 0.12);
  const tm = mt(time);
  const az = az0 + (orbit.az - 1.12) * (cosm ? 0.15 : 1) + Math.sin(tm * 0.06) * (cosm ? 0.04 : 0.18);
  const el = (cosm || prefs.scene === 'abierto' || prefs.scene === 'atravesar' ? 0.04 : 0) + orbit.el + (portrait ? 0.06 : 0) + Math.sin(tm * 0.045 + 1.1) * (cosm ? 0.02 : 0.06);
  halfW = halfW * Math.max(Math.abs(Math.sin(az)), 0.35) + (cosm ? 2 : 0.62);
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
  const bpFactor = (typeof bodyPresence !== 'undefined' && bodyPresence) ? (bodyPresence.hidden ? 0 : clamp(bodyPresence.factor, 0, 1)) : 1;
  hands.emitScale = bpFactor;
  for (let h = 0; h < 2; h++) {
    if (!handOn[h]) continue;
    if (bpFactor <= 0.004) { hands.acc[h] = 0; continue; }
    const speed = Math.min(handV[h].length(), 1.6);
    hands.acc[h] += (90 + 150 * speed) * cur.handRate * quality * bpFactor * dt;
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
  coreMat.uniforms.uAlpha.value = 0.7 * al * corePf * gCm; coreMatM.uniforms.uAlpha.value = 0.6 * al * corePf * gPw;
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

/* ======================================================================
   MEDITACIÓN GUIADA · motor visual
   Un reloj propio (0:00 = «Empieza») recorre las claves de guion-visual.js.
   No oye ni lleva audio: el audio lo pone Raúl por sus auriculares.
   ====================================================================== */
let GUION = GUION_SANACION;
let GD = GUION.duracion;
const AX_Y = [-0.10, -0.28, -0.48, -0.70, -0.95, -1.35, -1.65];     // anclas del eje: cabeza, garganta, pecho, abdomen, pelvis, piernas, pies
const SC = ['m', 'br', 'ta', 'ha', 'ca', 'cs', 'cpm', 'amp', 'hold', 'rad', 'smoke', 'ab', 'sp', 'ss', 'mu', 'melt', 'spr', 'wh', 'dust', 'ag', 'ah'];
const SC0 = [1, 1, 1, 1, 1, 1, 6, 0.5, 0, 0, 0, 0, 0, 0.05, 0, 0, 1, 0, 1, 0.3, 0];
const CH = {}, CH0 = [];
function addCh(name, def) { CH[name] = CH0.length; CH0.push(def); }
SC.forEach((n, i) => addCh(n, SC0[i]));
for (let i = 0; i < 7; i++) addCh('g' + i, 0.3);
for (let i = 0; i < 7; i++) addCh('h' + i, 0);
for (let i = 0; i < 8; i++) addCh('n' + i, 0);
{ const c = [new THREE.Color(0xcfdcff), new THREE.Color(0x9db6ff), new THREE.Color(0xffffff)];
  for (let i = 0; i < 9; i++) addCh('p' + i, [c[(i / 3) | 0].r, c[(i / 3) | 0].g, c[(i / 3) | 0].b][i % 3]); }
const NCH = CH0.length;
const EV = CH0.map(() => []);
function evalCh(c, t) {
  const ev = EV[c]; let lo = 0, hi = ev.length - 1, k = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (ev[mid].s <= t) { k = mid; lo = mid + 1; } else hi = mid - 1; }
  if (k < 0) return CH0[c];
  const e = ev[k];
  if (t >= e.e) return e.v;
  const u = (t - e.s) / (e.e - e.s);
  return e.f + (e.v - e.f) * (u * u * u * (u * (u * 6 - 15) + 10));
}
function pushEv(c, s, d, v) { EV[c].push({ s, e: s + d, v, f: evalCh(c, s) }); }
function loadGuion(g) {
  GUION = g; GD = g.duracion;
  for (let i = 0; i < NCH; i++) EV[i].length = 0;
  for (const key of GUION.claves) {
    const d = key.d == null ? 8 : key.d;
    for (const k in key) {
      if (k === 't' || k === 'd') continue;
      const v = key[k];
      if (k === 'pal') GUION.paletas[v].forEach((hex, ci) => { const col = new THREE.Color(hex); pushEv(CH.p0 + ci * 3, key.t, d, col.r); pushEv(CH.p0 + ci * 3 + 1, key.t, d, col.g); pushEv(CH.p0 + ci * 3 + 2, key.t, d, col.b); });
      else if (Array.isArray(v)) v.forEach((x, i) => pushEv(CH[k + i], key.t, d, x));
      else pushEv(CH[k], key.t, d, v);
    }
  }
  if (GS) for (let i = 0; i < NCH; i++) GTG[i] = GS[i] = evalCh(i, 0);
}
const GS = new Float32Array(NCH);     // valores suavizados que se usan
const GTG = new Float32Array(NCH);    // objetivo en el instante actual del reloj
loadGuion(prefs.guia === 'cosmico' ? GUION_COSICO : prefs.guia === 'reloj' ? GUION_RELOJ : GUION_SANACION);
const mmss = (t) => { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
function phaseLabel(t) { let l = GUION.fases[0][1]; for (const f of GUION.fases) if (f[0] <= t) l = f[1]; return l; }

// reloj: idle (aún no pulsado «Empieza») · run · pause · end
const guiaAud = new Audio(); guiaAud.preload = 'auto'; guiaAud.crossOrigin = 'anonymous';
function guiaSrc() {
  if (prefs.guia === 'sanacion') return './audio/espacio-de-sanacion.mp3';
  if (prefs.guia === 'cosmico') return './audio/viaje-cosmico.mp3';
  return '';
}
function syncGuiaAudio(forceSeek) {
  const srcWant = guiaSrc();
  if (!srcWant || !gOn) { if (!guiaAud.paused) try { guiaAud.pause(); } catch (e) {} return; }
  const curSrc = guiaAud.getAttribute('src') || '';
  if (!curSrc.endsWith(srcWant.replace('./', '')) && curSrc !== srcWant) {
    guiaAud.src = srcWant; try { guiaAud.load(); } catch (e) {}
  }
  guiaAud.volume = 0.86;
  if (guided.state === 'idle') { if (!guiaAud.paused) try { guiaAud.pause(); } catch (e) {} return; }
  if (forceSeek || Math.abs((guiaAud.currentTime || 0) - guided.t) > 0.4) {
    try { guiaAud.currentTime = Math.max(0, guided.t); } catch (e) {}
  }
  if (guided.state === 'run') { if (guiaAud.paused) guiaAud.play().catch(() => {}); }
  else if (!guiaAud.paused) try { guiaAud.pause(); } catch (e) {}
  if (typeof audio !== 'undefined' && audio && audio.applyPrefs) audio.applyPrefs();
}
const guided = {
  state: 'idle', t: 0, last: 0, rev: 0,
  start() { this.t = 0; this.state = 'run'; this.last = performance.now(); this.rev++; syncGuiaAudio(true); },
  toggle() {
    if (this.state === 'run') { this.state = 'pause'; this.rev++; }
    else if (this.state === 'pause') { this.state = 'run'; this.last = performance.now(); this.rev++; }
    else if (this.state === 'end') { this.restart(); return; }
    syncGuiaAudio(true);
  },
  nudge(s) {
    if (this.state === 'idle') return;
    this.t = clamp(this.t + s, 0, GD);
    if (this.state === 'end' && this.t < GD) { this.state = 'run'; this.last = performance.now(); }
    this.rev++; syncGuiaAudio(true);
  },
  restart() { this.t = 0; this.state = 'run'; this.last = performance.now(); this.rev++; syncGuiaAudio(true); },
  seek(t, snap = true, run = false) {
    this.t = clamp(t, 0, GD); this.state = run ? 'run' : 'pause'; this.last = performance.now(); this.rev++;
    if (snap) { guidedSample(this.t); GS.set(GTG); gSnap = true; }
    syncGuiaAudio(true);
  },
  pauseIfRunning() { if (this.state === 'run') { this.state = 'pause'; this.rev++; syncGuiaAudio(false); } },
  tick() {
    if (this.state !== 'run') return;
    const now = performance.now();
    this.t += Math.min(5, (now - this.last) / 1000); this.last = now;
    if (this.t >= GD) { this.t = GD; this.state = 'end'; this.rev++; }
    syncGuiaAudio(false);
  },
  get label() { return this.state === 'idle' ? '' : phaseLabel(this.t); },
};
let gSnap = false, bph = 0, gB = 0, gAmp = 0;
function guidedSample(t) { for (let i = 0; i < NCH; i++) GTG[i] = evalCh(i, t); }

// partículas del cuerpo guiado (cabeza, tronco, pelvis, piernas y brazos)
const GBN = 1250;
const gbGeo = makeGeometry(GBN);
const gb = {
  n: GBN, init: false, g: new Uint8Array(GBN), t: new Float32Array(GBN), base: new Float32Array(GBN * 3), cc: new Float32Array(GBN * 2),
  rx: new Float32Array(GBN), rz: new Float32Array(GBN), ang: new Float32Array(GBN), r: new Float32Array(GBN),
  si: new Uint8Array(GBN), sf: new Float32Array(GBN), lag: new Float32Array(GBN), seed: new Float32Array(GBN),
};
{
  const list = [];
  const mk = (cnt, cx, cy, cz, rx, ry, rz, smin, smax, white = 0) => {
    for (let k = 0; k < cnt; k++) {
      const zx = clamp(randn(), -2, 2), zy = clamp(randn(), -2, 2), zz = clamp(randn(), -2, 2);
      list.push({ g: 0, x: cx + zx * rx, y: cy + zy * ry, z: cz + zz * rz, cx, cz, rx, rz, r: Math.hypot(zx, zz), ang: Math.atan2(zz, zx), sz: smin + rnd() * (smax - smin), white });
    }
  };
  mk(100, 0, -0.10, 0, 0.085, 0.10, 0.085, 0.10, 0.18, 0.1);          // cabeza
  mk(380, 0, -0.55, 0, 0.17, 0.25, 0.10, 0.15, 0.27);                  // tronco
  mk(150, 0, -0.95, 0.04, 0.20, 0.20, 0.14, 0.17, 0.30);               // pelvis
  mk(110, -0.09, -1.42, 0, 0.05, 0.20, 0.05, 0.13, 0.24);              // pierna izq.
  mk(110, 0.09, -1.42, 0, 0.05, 0.20, 0.05, 0.13, 0.24);               // pierna dcha.
  for (const grp of [1, 2]) for (let k = 0; k < 200; k++) list.push({ g: grp, t: rnd(), x: clamp(randn(), -2, 2) * 0.035, y: clamp(randn(), -2, 2) * 0.035, z: clamp(randn(), -2, 2) * 0.035, cx: 0, cz: 0, rx: 0, rz: 0, r: 0, ang: 0, sz: 0.09 + rnd() * 0.07, white: 0 });
  for (let i = list.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const tmp = list[i]; list[i] = list[j]; list[j] = tmp; }   // mezcla: cualquier prefijo es una muestra uniforme
  const A = gbGeo.attributes;
  list.forEach((p, i) => {
    gb.g[i] = p.g; gb.t[i] = p.t || 0;
    gb.base[i * 3] = p.x; gb.base[i * 3 + 1] = p.y; gb.base[i * 3 + 2] = p.z;
    gb.cc[i * 2] = p.cx; gb.cc[i * 2 + 1] = p.cz; gb.rx[i] = p.rx; gb.rz[i] = p.rz; gb.ang[i] = p.ang; gb.r[i] = p.r;
    let si = 0, sf = 0;
    if (p.g === 0) {
      if (p.y <= AX_Y[6]) { si = 5; sf = 1; }
      else if (p.y > AX_Y[0]) { si = 0; sf = 0; }
      else for (let k = 0; k < 6; k++) if (p.y <= AX_Y[k] && p.y > AX_Y[k + 1]) { si = k; sf = (AX_Y[k] - p.y) / (AX_Y[k] - AX_Y[k + 1]); break; }
    }
    gb.si[i] = si; gb.sf[i] = sf;
    gb.lag[i] = 1.6 + rnd() * 4.2; gb.seed[i] = rnd();
    A.aSeed.array[i] = gb.seed[i]; A.aSize.array[i] = p.sz; A.aMix.array[i] = rnd(); A.aWhite.array[i] = p.white; A.aAge.array[i] = 1;
  });
}
const gbMat = makeMaterial({ alpha: 0.16, maxPx: 105 });
const gbPts = makePoints(gbGeo, gbMat);
gbPts.visible = false;

// tronco de energía guiado: mismo volumen, con brillo y vaciado por altura
const TORSO_G_FRAG = TORSO_FRAG
  .replace('uniform float uTime, uAlpha, uSoft, uInv;', 'uniform float uTime, uAlpha, uSoft, uInv; uniform vec4 uGa, uHa; uniform vec3 uGb, uHb;')
  .replace('void main(){', `float axisV(float y, vec4 a, vec3 b){
  if (y >= -0.10) return a.x;
  if (y >= -0.28) return mix(a.y, a.x, (y + 0.28) / 0.18);
  if (y >= -0.48) return mix(a.z, a.y, (y + 0.48) / 0.20);
  if (y >= -0.70) return mix(a.w, a.z, (y + 0.70) / 0.22);
  if (y >= -0.95) return mix(b.x, a.w, (y + 0.95) / 0.25);
  if (y >= -1.35) return mix(b.y, b.x, (y + 1.35) / 0.40);
  if (y >= -1.65) return mix(b.z, b.y, (y + 1.65) / 0.30);
  return b.z;
}
void main(){`)
  .replace('float dens = 0.62 * pow(ndv, 2.0) + 0.5 * fr;', 'float rg = axisV(vP.y, uGa, uGb), hl = axisV(vP.y, uHa, uHb); float dens = 0.62 * pow(ndv, 2.0) * (1.0 - 0.9 * hl) + 0.5 * fr * (1.0 - 0.45 * hl);')
  .replace('* hf * smoothstep(0.08, 0.35, vD) * uAlpha;', '* hf * smoothstep(0.08, 0.35, vD) * uAlpha * (0.2 + 0.8 * rg);');
const gTorsoMat = makeTorsoMat([1, 1, 1], TORSO_G_FRAG);
gTorsoMat.uniforms.uGa = { value: new THREE.Vector4(0.3, 0.3, 0.3, 0.3) }; gTorsoMat.uniforms.uGb = { value: new THREE.Vector3(0.3, 0.3, 0.3) };
gTorsoMat.uniforms.uHa = { value: new THREE.Vector4() }; gTorsoMat.uniforms.uHb = { value: new THREE.Vector3() };
const gTorso = new THREE.Mesh(torsoGeo, gTorsoMat);
gTorso.frustumCulled = false; gTorso.renderOrder = 1; gTorso.visible = false; scene.add(gTorso);

// focos de luz por región + esfera multicolor del centro
const ANC = [[0, -0.02, 0, 0.30], [0, -0.10, -0.09, 0.20], [0, -0.27, -0.05, 0.24], [0, -0.47, -0.07, 0.34], [0, -0.70, -0.07, 0.34],
  [0, -0.92, -0.03, 0.32], [0, -1.07, 0, 0.28], [-0.10, -1.64, -0.05, 0.22], [0.10, -1.64, -0.05, 0.22]];
const GLN = ANC.length + 6;     // 9 focos + 6 puntos de la esfera
const glGeo = makeGeometry(GLN);
for (const k of ['aSize', 'aAge', 'aMix']) glGeo.attributes[k].setUsage(THREE.DynamicDrawUsage);
{
  const A = glGeo.attributes;
  for (let i = 0; i < ANC.length; i++) { A.aMix.array[i] = 0.5; A.aWhite.array[i] = 0.55; A.aSize.array[i] = ANC[i][3]; A.aAge.array[i] = 1; }
  const mix = [0.5, 0.5, 0.0, 0.3, 0.65, 1.0], wh = [0.9, 0.5, 0.12, 0.12, 0.12, 0.12];
  for (let j = 0; j < 6; j++) { const i = ANC.length + j; A.aMix.array[i] = mix[j]; A.aWhite.array[i] = wh[j]; A.aSize.array[i] = 0.1; A.aAge.array[i] = 1; }
}
const glMat = makeMaterial({ alpha: 1, maxPx: 320 });
const gC = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
glMat.uniforms.uC0 = { value: gC[0] }; glMat.uniforms.uC1 = { value: gC[1] }; glMat.uniforms.uC2 = { value: gC[2] };
const glPts = makePoints(glGeo, glMat);
glPts.visible = false; glPts.renderOrder = 2;
const MULTI = [new THREE.Color(0x22d3ff), new THREE.Color(0x9a4dff), new THREE.Color(0xff7ab8)];

// irradiación hacia fuera / absorción hacia dentro / salida suave al espirar
const RN = 520;
const grGeo = makeGeometry(RN);
grGeo.attributes.aAge.setUsage(THREE.DynamicDrawUsage);
const gr = { vel: new Float32Array(RN * 3), age: new Float32Array(RN).fill(1), life: new Float32Array(RN).fill(1), mode: new Uint8Array(RN), ptr: 0, acc: [0, 0, 0] };
{ const A = grGeo.attributes; for (let i = 0; i < RN; i++) { A.aAge.array[i] = 1; A.aSeed.array[i] = rnd(); A.aSize.array[i] = 0.05 + rnd() * 0.06; A.aMix.array[i] = rnd(); A.aWhite.array[i] = 0.25; } }
const grMat = makeMaterial({ alpha: 0.5, maxPx: 56, grow: 0.5 });
const grPts = makePoints(grGeo, grMat);
grPts.visible = false;
const _gd = new THREE.Vector3();
function emitGr(mode) {
  const P = grGeo.attributes.position.array;
  const i = gr.ptr; gr.ptr = (gr.ptr + 1) % RN;
  const fx = -Math.sin(bodyYaw), fz = -Math.cos(bodyYaw), rx = Math.cos(bodyYaw), rz = -Math.sin(bodyYaw);
  const cx = head.x, cy = head.y - 0.55, cz = head.z;
  gr.mode[i] = mode; gr.age[i] = 0;
  let dx, dy, dz, px, py, pz, sp, life;
  if (mode === 1) {          // entra desde lejos hacia el pecho
    dx = randn(); dy = randn() * 0.7; dz = randn(); const m = Math.hypot(dx, dy, dz) || 1; dx /= m; dy /= m; dz /= m;
    const R = 1.3 + rnd() * 1.2; life = 2.4 + rnd() * 1.0;
    px = cx + dx * R; py = cy + dy * R; pz = cz + dz * R; sp = -R * 0.9 / life;
  } else {
    const u = rnd();            // delante, detrás, derecha, izquierda, arriba, abajo
    if (mode === 2) { dx = randn(); dy = randn() * 0.2; dz = randn(); }
    else if (u < 0.16) { dx = fx; dy = 0; dz = fz; } else if (u < 0.32) { dx = -fx; dy = 0; dz = -fz; }
    else if (u < 0.48) { dx = rx; dy = 0; dz = rz; } else if (u < 0.64) { dx = -rx; dy = 0; dz = -rz; }
    else if (u < 0.82) { dx = 0; dy = 1; dz = 0; } else { dx = 0; dy = -1; dz = 0; }
    dx += randn() * 0.22; dy += randn() * 0.22; dz += randn() * 0.22;
    const m = Math.hypot(dx, dy, dz) || 1; dx /= m; dy /= m; dz /= m;
    const sy = (rnd() - 0.5) * 1.1;
    px = cx + dx * 0.16 + (rnd() - 0.5) * 0.2; py = cy + (dy > 0.7 ? 0.45 : dy < -0.7 ? -0.55 : sy); pz = cz + dz * 0.16 + (rnd() - 0.5) * 0.2;
    sp = mode === 2 ? 0.12 + rnd() * 0.16 : 0.3 + rnd() * 0.4; life = mode === 2 ? 2.6 + rnd() : 3 + rnd() * 2;
  }
  P[i * 3] = px; P[i * 3 + 1] = py; P[i * 3 + 2] = pz;
  gr.vel[i * 3] = dx * sp; gr.vel[i * 3 + 1] = dy * sp; gr.vel[i * 3 + 2] = dz * sp; gr.life[i] = life;
}

// parámetros por fotograma (antes de stepParams): reloj, muestreo, suavizado, pesos
function guidedParams(dt) {
  const gk = 1 - Math.exp(-dt / 0.5);
  gw += ((gOn ? 1 : 0) - gw) * gk; gPw = 1 - gw;
  if (gw < 0.002 && !gOn) { gw = 0; gPw = 1; }
  if (!gOn && gw === 0) { gHm = gCm = gDm = 1; return; }
  guided.tick();
  guidedSample(guided.state === 'idle' ? 0 : guided.t);
  if (gSnap) { GS.set(GTG); gSnap = false; }
  const k = 1 - Math.exp(-dt / 0.25);
  for (let i = 0; i < NCH; i++) GS[i] += (GTG[i] - GS[i]) * k;
  GT.coreScale = GS[CH.cs]; GT.white = GS[CH.wh];
  for (let i = 0; i < 3; i++) gPal[i].setRGB(GS[CH.p0 + i * 3], GS[CH.p0 + i * 3 + 1], GS[CH.p0 + i * 3 + 2]);
  gHm = 1 + gw * (GS[CH.ha] * GS[CH.m] - 1);
  gCm = 1 + gw * (GS[CH.ca] * GS[CH.m] - 1);
  gDm = 1 + gw * (GS[CH.dust] * GS[CH.m] - 1);
  // respiración: ciclo libre (no sabemos el ritmo de la guía) o ciclo inspira-retén-suelta
  bph += dt * GS[CH.cpm] / 60;
  const nat = 0.5 - 0.5 * Math.cos(bph * Math.PI * 2);
  const hold = GS[CH.hold];
  let pat = 0;
  { const u = (bph * 60 / GS[CH.cpm]) % 14; const e = (x) => x * x * (3 - 2 * x); pat = u < 4 ? e(u / 4) : u < 9 ? 1 : 1 - e((u - 9) / 5); }
  gB = nat + (pat - nat) * hold;
  gAmp = Math.max(GS[CH.amp], hold * 0.9);
}

const _gc = new THREE.Vector3();
function updateGuidedBody(dt, time, pf, br) {
  const vis = gw > 0.01;
  gbPts.visible = gTorso.visible = glPts.visible = grPts.visible = vis;
  if (!vis) return;
  const m = GS[CH.m], B = gB, ampE = gAmp;
  const fx = -Math.sin(bodyYaw), fz = -Math.cos(bodyYaw), rx = Math.cos(bodyYaw), rz = -Math.sin(bodyYaw);
  const brE = GS[CH.br] * prefs.brightness * (1 + 0.35 * ampE * (2 * B - 1));
  const gv = [], hv = [];
  for (let i = 0; i < 7; i++) { gv.push(GS[CH.g0 + i]); hv.push(GS[CH.h0 + i]); }
  const melt = GS[CH.melt], spr = GS[CH.spr] * (1 + 0.05 * ampE * (2 * B - 1));
  const ag = GS[CH.ag], ah = GS[CH.ah];
  const cX = chestSmooth.x, cY = chestSmooth.y - 0.05, cZ = chestSmooth.z;

  /* partículas del cuerpo */
  const P = gbGeo.attributes.position.array, AG = gbGeo.attributes.aAge.array;
  const nn = Math.floor(gb.n * quality * Math.min(1, prefs.density + 0.2));
  const tm = mt(time);
  for (let i = 0; i < gb.n; i++) {
    if (i >= nn) { AG[i] = 1; continue; }
    const b = i * 3, sd = gb.seed[i], g = gb.g[i];
    let tx, ty, tz, a, hh = 0, dm;
    if (g === 0) {
      const si = gb.si[i], sf = gb.sf[i];
      const gg = gv[si] + (gv[si + 1] - gv[si]) * sf; hh = hv[si] + (hv[si + 1] - hv[si]) * sf;
      let ox = gb.base[b], oy = gb.base[b + 1], oz = gb.base[b + 2];
      if (hh > 0.002) {       // se vacía hacia una cáscara
        const r = gb.r[i], rt = (r + (Math.max(r, 1.35) - r) * hh * 0.9) * (1 + 0.2 * hh);
        ox = gb.cc[i * 2] + rt * gb.rx[i] * Math.cos(gb.ang[i]); oz = gb.cc[i * 2 + 1] + rt * gb.rz[i] * Math.sin(gb.ang[i]);
      }
      tx = head.x + rx * ox + fx * oz; ty = head.y + oy; tz = head.z + rz * ox + fz * oz;
      a = gg * (1 - 0.55 * hh); dm = Math.min(1, Math.abs(oy + 0.48) / 1.2);
    } else {
      const side = g === 1 ? -0.19 : 0.19, h = handP[g - 1], t = gb.t[i];
      const shx = head.x + rx * side, shy = head.y - 0.27, shz = head.z + rz * side;
      tx = shx + (h.x - shx) * t + gb.base[b]; ty = shy + (h.y - shy) * t + gb.base[b + 1]; tz = shz + (h.z - shz) * t + gb.base[b + 2];
      a = ag * (1 - 0.6 * ah); dm = 0.3 + 0.7 * t; hh = ah * 0.5;
    }
    tx = cX + (tx - cX) * spr; ty = cY + (ty - cY) * spr; tz = cZ + (tz - cZ) * spr;
    let c = 0;
    if (melt > 0.001) { c = clamp(melt * 1.5 - 0.5 * (1 - dm), 0, 1); c = c * c * (3 - 2 * c); }
    const amp = (0.02 + 0.04 * hh) * (1 - c);
    const f1 = tm * (0.5 + sd * 0.8) + sd * 40;
    tx += Math.sin(f1) * amp; ty += Math.sin(f1 * 1.3 + 1.7) * amp; tz += Math.sin(f1 * 0.9 + 3.1) * amp;
    if (c > 0) { tx += (cX - tx) * c; ty += (cY - ty) * c; tz += (cZ - tz) * c; }
    if (!gb.init) { P[b] = tx; P[b + 1] = ty; P[b + 2] = tz; }
    else {
      const k = 1 - Math.exp(-dt * gb.lag[i]);
      P[b] += (tx - P[b]) * k; P[b + 1] += (ty - P[b + 1]) * k; P[b + 2] += (tz - P[b + 2]) * k;
    }
    AG[i] = 1 - clamp(a, 0, 1);
  }
  gb.init = true;
  gbGeo.attributes.position.needsUpdate = true; gbGeo.attributes.aAge.needsUpdate = true;
  gbMat.uniforms.uAlpha.value = 0.17 * brE * m * gw * pf;

  /* tronco */
  gTorso.visible = vis && prefs.trunk;
  {
    const sc = spr * (1 + 0.5 * (spr - 1));
    gTorso.position.set(head.x, head.y, head.z); gTorso.rotation.y = bodyYaw; gTorso.scale.set(sc, 1, 0.62 * sc);
    const U = gTorsoMat.uniforms;
    U.uGa.value.set(gv[0], gv[1], gv[2], gv[3]); U.uGb.value.set(gv[4], gv[5], gv[6]);
    U.uHa.value.set(hv[0], hv[1], hv[2], hv[3]); U.uHb.value.set(hv[4], hv[5], hv[6]);
    U.uAlpha.value = 0.46 * GS[CH.ta] * brE * m * gw * pf;
  }

  /* focos y esfera */
  {
    const A = glGeo.attributes, P2 = A.position.array, AA = A.aAge.array, SZ = A.aSize.array;
    const cm = clamp(melt * 1.5, 0, 1), mod = 1 + ampE * 0.6 * (2 * B - 1);
    for (let k = 0; k < ANC.length; k++) {
      const an = ANC[k], nv = GS[CH.n0 + Math.min(k, 7)];
      let ox = an[0], oy = an[1], oz = an[2];
      let x = head.x + rx * ox + fx * oz, y = head.y + oy, z = head.z + rz * ox + fz * oz;
      x += (cX - x) * cm; y += (cY - y) * cm; z += (cZ - z) * cm;
      P2[k * 3] = x; P2[k * 3 + 1] = y; P2[k * 3 + 2] = z;
      AA[k] = 1 - clamp(nv * mod * 0.8, 0, 1) * m;
      SZ[k] = an[3] * (0.9 + 0.1 * B);
    }
    const sp = GS[CH.sp], ss = GS[CH.ss], mu = GS[CH.mu], pul = 1 + 0.06 * Math.sin(time * 1.7) + 0.05 * (B - 0.5);
    const base = ANC.length;
    const sizes = [ss * 3.0, ss * 8, ss * 3.4, ss * 3.4, ss * 3.4, ss * 3.4], al = [1, 0.4, 0.8, 0.8, 0.8, 0.8];
    for (let j = 0; j < 6; j++) {
      const i = base + j; let ox = 0, oy = 0, oz = 0;
      if (j >= 2) { const an = time * 0.45 + (j - 2) * Math.PI / 2; ox = Math.cos(an) * ss * 0.55; oy = Math.sin(an * 1.3) * ss * 0.45; oz = Math.sin(an) * ss * 0.55; }
      P2[i * 3] = cX + ox; P2[i * 3 + 1] = cY + oy; P2[i * 3 + 2] = cZ + oz;
      SZ[i] = sizes[j] * pul;
      const vis2 = j >= 2 ? (0.25 + 0.75 * mu) : 1;
      AA[i] = 1 - clamp(sp * al[j] * vis2, 0, 1) * m;
    }
    A.position.needsUpdate = true; A.aAge.needsUpdate = true; A.aSize.needsUpdate = true;
    gC[0].copy(cur.c0).lerp(MULTI[0], mu); gC[1].copy(cur.c1).lerp(MULTI[1], mu); gC[2].copy(cur.c2).lerp(MULTI[2], mu);
    glMat.uniforms.uAlpha.value = 0.62 * gw * pf;
  }

  /* irradiación · absorción · salida al espirar */
  {
    const rate = [GS[CH.rad] * m * 70, GS[CH.ab] * m * 90, GS[CH.smoke] * m * 34 * Math.pow(1 - B, 1.5)];
    const modes = [0, 1, 2];
    for (let q = 0; q < 3; q++) {
      gr.acc[q] += rate[q] * dt * quality;
      const n = Math.min(14, Math.floor(gr.acc[q])); gr.acc[q] -= Math.floor(gr.acc[q]);
      for (let j = 0; j < n; j++) emitGr(modes[q]);
    }
    const P3 = grGeo.attributes.position.array, AG3 = grGeo.attributes.aAge.array;
    for (let i = 0; i < RN; i++) {
      if (gr.age[i] >= 1) { AG3[i] = 1; continue; }
      gr.age[i] += dt / gr.life[i];
      const a = gr.age[i];
      if (a >= 1) { AG3[i] = 1; continue; }
      const b = i * 3;
      P3[b] += gr.vel[b] * dt; P3[b + 1] += gr.vel[b + 1] * dt; P3[b + 2] += gr.vel[b + 2] * dt;
      const sm = (x0, x1, x) => { const u = clamp((x - x0) / (x1 - x0), 0, 1); return u * u * (3 - 2 * u); };
      const L = gr.mode[i] === 1 ? sm(0, 0.3, a) * (1 - sm(0.82, 1, a)) : (1 - a) * sm(0, 0.08, a);
      AG3[i] = 1 - L;
    }
    grGeo.attributes.position.needsUpdate = true; grGeo.attributes.aAge.needsUpdate = true;
    grMat.uniforms.uAlpha.value = 0.55 * brE * gw * pf;
  }
}
/* --------------------------------------------- Frases de luz */
const FP_MAX = 1600;
const fpCan = document.createElement('canvas'); fpCan.width = 1024; fpCan.height = 256;
const fpCtx = fpCan.getContext('2d');
const fpTex = new THREE.CanvasTexture(fpCan);
fpTex.colorSpace = THREE.SRGBColorSpace; fpTex.minFilter = THREE.LinearFilter; fpTex.magFilter = THREE.LinearFilter; fpTex.needsUpdate = true;
const fpGeo = new THREE.PlaneGeometry(1, 0.25);
const fpMat = new THREE.MeshBasicMaterial({ map: fpTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0, side: THREE.DoubleSide });
const fpMesh = new THREE.Mesh(fpGeo, fpMat); fpMesh.renderOrder = -20; fpMesh.frustumCulled = false;
const fpGlow = new THREE.Mesh(fpGeo, new THREE.MeshBasicMaterial({ map: fpTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
fpGlow.scale.set(1.08, 1.25, 1); fpGlow.renderOrder = -21; fpGlow.frustumCulled = false;
const flGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(FP_MAX * 3), Z = new Float32Array(FP_MAX), S = new Float32Array(FP_MAX), C = new Float32Array(FP_MAX * 3), AG = new Float32Array(FP_MAX);
  for (let i = 0; i < FP_MAX; i++) { S[i] = Math.random(); AG[i] = 1; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = 1; Z[i] = 0.028; }
  flGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  flGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  flGeo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  flGeo.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  flGeo.setAttribute('aAge', new THREE.BufferAttribute(AG, 1));
  flGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const flMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uPhase: { value: 0 }, uAlpha: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } },
  vertexShader: `attribute float aSize, aSeed, aAge; attribute vec3 aCol; uniform float uH, uPhase, uAlpha; uniform vec3 uTint; varying vec3 vC; varying float vA;
void main(){
  float hold = 0.18;
  float startD = hold * (0.25 + 0.55 * aSeed);
  float d = clamp((uPhase - startD) / max(0.001, 0.86 - startD), 0.0, 1.0);
  d = d * d * (3.0 - 2.0 * d);
  vec3 p = position;
  vec3 dir = vec3(position.x, position.y, 0.03) + vec3(sin(aSeed * 40.0), cos(aSeed * 31.0), sin(aSeed * 17.0) * 0.45) * 0.16;
  p += dir * d * 1.35;
  p.y += d * 0.08 * sin(aSeed * 8.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.1);
  gl_PointSize = clamp(aSize * (1.0 + d * 1.8) * projectionMatrix[1][1] * uH * 0.5 / w, 1.4, 26.0);
  float tail = 1.0 - smoothstep(0.74, 0.88, uPhase);
  float fade = (1.0 - aAge) * (1.0 - smoothstep(0.45, 0.96, d)) * smoothstep(0.0, 0.06, uPhase) * tail;
  vA = uAlpha * fade; vC = aCol * uTint;
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = 1.0 - r; a *= a; gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const flPts = new THREE.Points(flGeo, flMat); flPts.renderOrder = -19; flPts.frustumCulled = false;
const fraseGrp = new THREE.Group(); fraseGrp.add(fpGlow, fpMesh, flPts); fraseGrp.visible = false; scene.add(fraseGrp);

const frases = {
  list: parseFrases(prefs.frasesTexto),
  idx: 0, t: 0, fade: 0, armed: false, text: '',
  dur: (function () { const v = parseFloat(params.get('fdur')); return v > 2 && v < 240 ? v : 90; })(),
  setText(s) {
    prefs.frasesTexto = String(s ?? '');
    this.list = parseFrases(prefs.frasesTexto);
    if (this.idx >= this.list.length) this.idx = 0;
    savePrefs();
  },
  bake(text) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const lines = []; let cur = '';
    for (const w of words) {
      const next = cur ? cur + ' ' + w : w;
      if (next.length > 36 && cur) { lines.push(cur); cur = w; } else cur = next;
    }
    if (cur) lines.push(cur);
    const use = lines.slice(0, 3);
    fpCtx.clearRect(0, 0, 1024, 256);
    fpCtx.fillStyle = '#fff'; fpCtx.textAlign = 'center'; fpCtx.textBaseline = 'middle';
    const n = Math.max(1, use.length);
    const fs = n > 2 ? 64 : n > 1 ? 72 : 88;
    fpCtx.font = '600 ' + fs + 'px system-ui, "Segoe UI", sans-serif';
    const step = fs * 1.15, y0 = 128 - (n - 1) * step / 2;
    use.forEach((ln, i) => fpCtx.fillText(ln, 512, y0 + i * step, 980));
    fpTex.needsUpdate = true;
    const img = fpCtx.getImageData(0, 0, 1024, 256).data;
    const raw = [];
    for (let y = 0; y < 256; y += 3) {
      for (let x = 0; x < 1024; x += 3) {
        const v = img[(y * 1024 + x) * 4];
        if (v > 40) raw.push(x, y, v);
      }
    }
    const stride = Math.max(1, Math.ceil(raw.length / 3 / FP_MAX));
    const P = flGeo.attributes.position.array, Z = flGeo.attributes.aSize.array, AG = flGeo.attributes.aAge.array, C = flGeo.attributes.aCol.array;
    let nPts = 0;
    for (let i = 0; i < raw.length / 3 && nPts < FP_MAX; i += stride, nPts++) {
      const x = raw[i * 3], y = raw[i * 3 + 1], v = raw[i * 3 + 2] / 255;
      P[nPts * 3] = (x / 1024 - 0.5);
      P[nPts * 3 + 1] = -(y / 256 - 0.5) * 0.25;
      P[nPts * 3 + 2] = 0;
      Z[nPts] = 0.022 + v * 0.012;
      AG[nPts] = 0;
      const w = 0.85 + 0.15 * v;
      C[nPts * 3] = w; C[nPts * 3 + 1] = w; C[nPts * 3 + 2] = 1;
    }
    for (let i = nPts; i < FP_MAX; i++) AG[i] = 1;
    flGeo.attributes.position.needsUpdate = true; flGeo.attributes.aSize.needsUpdate = true;
    flGeo.attributes.aAge.needsUpdate = true; flGeo.attributes.aCol.needsUpdate = true;
    this.text = text; this.nPts = nPts;
  },
  place() {
    const dist = 4.6;
    const look = new THREE.Vector3();
    camera.getWorldDirection(look);
    if (look.lengthSq() < 1e-4) look.set(-Math.sin(bodyYaw), 0, -Math.cos(bodyYaw));
    look.y = clamp(look.y, -0.35, 0.45);
    look.normalize();
    fraseGrp.position.set(head.x + look.x * dist, head.y + 0.22 + look.y * dist, head.z + look.z * dist);
    fraseGrp.scale.setScalar(2.8);
  },
  startCurrent() {
    this.list = parseFrases(prefs.frasesTexto);
    if (!this.list.length) { this.t = 0; this.text = ''; return; }
    this.idx = ((this.idx % this.list.length) + this.list.length) % this.list.length;
    this.t = 0;
    this.bake(this.list[this.idx]);
    this.place();
  },
  show(i, t) { // pruebas: frase i, segundos transcurridos
    this.list = parseFrases(prefs.frasesTexto);
    if (!this.list.length) return;
    this.idx = ((i % this.list.length) + this.list.length) % this.list.length;
    this.bake(this.list[this.idx]);
    this.place();
    this.t = Math.max(0, t);
    this.armed = true; this.fade = 1;
  },
};

function updateFrases(dt, time) {
  const want = (prefs.frasesOn && frases.list.length > 0) || (prefs.frasesOn && parseFrases(prefs.frasesTexto).length > 0) ? 1 : 0;
  if (want && !frases.list.length) frases.list = parseFrases(prefs.frasesTexto);
  frases.fade += (want - frases.fade) * (1 - Math.exp(-dt / 0.45));
  const vis = frases.fade > 0.01;
  fraseGrp.visible = vis;
  if (!vis) { frases.armed = false; return; }
  if (!frases.armed) { frases.startCurrent(); frases.armed = true; }
  if (!frases.list.length) return;
  frases.t += dt;
  if (frases.t >= frases.dur) {
    frases.idx = (frases.idx + 1) % Math.max(1, frases.list.length);
    frases.startCurrent();
  }
  const u = clamp(frases.t / frases.dur, 0, 1);
  const sCurve = (x) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c); };
  let pa = 0;
  if (u < 0.06) pa = sCurve(u / 0.06);
  else if (u < 0.22) pa = 1;
  else if (u < 0.50) pa = 1 - sCurve((u - 0.22) / 0.28);
  const partEnv = 1 - sCurve((u - 0.76) / 0.12);
  const light = env.light > 0.5;
  flMat.uniforms.uTint.value.set(light ? 0x2a3870 : 0xffffff);
  fpMat.color.set(light ? 0x2a3870 : 0xffffff);
  fpMat.opacity = pa * frases.fade * (light ? 0.88 : 0.94);
  fpGlow.material.opacity = 0.30 * pa * pa * frases.fade * (light ? 0.35 : 1);
  fpMesh.visible = fpMat.opacity > 0.002;
  fpGlow.visible = fpGlow.material.opacity > 0.002;
  flMat.uniforms.uPhase.value = u;
  const flA = frases.fade * partEnv * (light ? 0.65 : 1);
  flMat.uniforms.uAlpha.value = flA;
  flPts.visible = flA > 0.002 && u < 0.89;
  fraseGrp.quaternion.copy(camera.quaternion);
}

/* ------------------------- Disolución en lo abierto (bosque · camino · niebla) */
const AB_DEF_MIN = 6.5;
abierto.dur = (prefs.abiertoMin || AB_DEF_MIN) * 60;
abierto.t0 = null;
abierto.reset = function (at) {
  this.t = at || 0;
  this.t0 = null;
  this.p = clamp(this.t / this.dur, 0, 1);
};
abierto.seek = function (sec) { this.reset(sec); this.t0 = performance.now() / 1000 - this.t; };
abierto.setMin = function (m) {
  prefs.abiertoMin = Math.min(12, Math.max(3, +m || AB_DEF_MIN));
  this.dur = prefs.abiertoMin * 60;
  savePrefs();
};

const TREE_N = 32, FIG_N = 5, FOG_N = 40, ABP_N = 360;
const trunkGeo = new THREE.CylinderGeometry(0.11, 0.18, 1.35, 5, 1);
trunkGeo.translate(0, 0.675, 0);
const crownGeo = new THREE.IcosahedronGeometry(1, 0);
const abVert = `attribute float aOff; varying vec3 vW; varying float vOff;
void main(){
  vOff = aOff;
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const abFrag = `precision mediump float;
uniform vec3 uFogC; uniform float uFog, uProg, uTime, uAlpha;
uniform vec3 uCol;
varying vec3 vW; varying float vOff;
void main(){
  float d = smoothstep(0.0, 0.22, uProg - vOff);
  float n = fract(sin(dot(vW.xz, vec2(12.9898, 78.233)) + vOff * 17.0) * 43758.5453);
  float cut = d * 1.2;
  if (n < cut) discard;
  float edge = smoothstep(cut, cut + 0.12, n);
  vec3 col = mix(uCol, vec3(0.85, 0.92, 1.0) * 1.35, 1.0 - edge);
  float dist = length(vW - cameraPosition);
  float fog = 1.0 - exp(-uFog * dist);
  col = mix(col, uFogC, clamp(fog, 0.0, 0.85) * (1.0 - uProg * 0.75));
  float a = uAlpha * mix(1.0, 0.0, smoothstep(0.85, 1.0, d));
  if (a < 0.03) discard;
  gl_FragColor = vec4(col * a, a);
}`;
function makeAbMat(col) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uCol: { value: new THREE.Color(col) },
      uFogC: { value: new THREE.Color(0.22, 0.26, 0.27) },
      uFog: { value: 0.085 }, uProg: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 1 },
    },
    vertexShader: abVert, fragmentShader: abFrag,
    transparent: true, depthTest: true, depthWrite: true, toneMapped: false,
  });
}
const trunkMat = makeAbMat(0x3a2a1c), crownMat = makeAbMat(0x1e3a22);
const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, TREE_N);
const crowns = new THREE.InstancedMesh(crownGeo, crownMat, TREE_N * 2);
const tOff = new Float32Array(TREE_N), cOff = new Float32Array(TREE_N * 2);
const tCol = new Float32Array(TREE_N * 3), cColA = new Float32Array(TREE_N * 2 * 3);
const treePos = [];
{
  const dummy = new THREE.Object3D();
  let k = 0;
  for (let i = 0; i < TREE_N; i++) {
    const side = i % 2 ? 1 : -1;
    let z = -20 + Math.floor(i / 2) * 2.55 + (rnd() - 0.5) * 0.8;
    let x = side * (2.15 + rnd() * 4.2);
    if (Math.hypot(x, z) < 1.8) x += side * 1.4;
    const s = 0.75 + rnd() * 0.7, rot = rnd() * 6.28, off = 0.16 + rnd() * 0.58;
    treePos.push(x, z, s, off);
    tOff[i] = off;
    dummy.position.set(x, 0, z); dummy.rotation.set(0, rot, (rnd() - 0.5) * 0.08); dummy.scale.set(s, s * (0.9 + rnd() * 0.35), s); dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    for (let c = 0; c < 2; c++, k++) {
      cOff[k] = off;
      const cy = 1.15 * s + c * 0.55 * s + rnd() * 0.1;
      dummy.position.set(x + (rnd() - 0.5) * 0.25 * s, cy, z + (rnd() - 0.5) * 0.25 * s);
      dummy.rotation.set(rnd() * 0.4, rot + c, rnd() * 0.4);
      const cs = (0.55 + rnd() * 0.4) * s * (c === 0 ? 1.05 : 0.8);
      dummy.scale.set(cs * (0.9 + rnd() * 0.25), cs, cs * (0.9 + rnd() * 0.25)); dummy.updateMatrix();
      crowns.setMatrixAt(k, dummy.matrix);
    }
  }
  trunkGeo.setAttribute('aOff', new THREE.InstancedBufferAttribute(tOff, 1));
  crownGeo.setAttribute('aOff', new THREE.InstancedBufferAttribute(cOff, 1));
}
trunks.frustumCulled = false; crowns.frustumCulled = false; trunks.renderOrder = 0; crowns.renderOrder = 0;
trunks.visible = crowns.visible = false; scene.add(trunks, crowns);

const figBody = new THREE.CylinderGeometry(0.11, 0.14, 0.62, 6, 1); figBody.translate(0, 0.46, 0);
const figHead = new THREE.SphereGeometry(0.12, 6, 5); figHead.translate(0, 0.88, 0);
const figMat = makeAbMat(0x4a4038);
const figBodies = new THREE.InstancedMesh(figBody, figMat, FIG_N);
const figHeads = new THREE.InstancedMesh(figHead, figMat, FIG_N);
{
  const dummy = new THREE.Object3D();
  const spots = [[0.5, -6.2, 0.12], [-0.7, -9.5, 0.20], [0.3, -13.0, 0.28], [-0.55, 5.5, 0.18], [0.7, 8.8, 0.34]];
  const fOff = new Float32Array(FIG_N);
  for (let i = 0; i < FIG_N; i++) {
    const [x, z, off] = spots[i]; fOff[i] = off;
    dummy.position.set(x, 0, z); dummy.rotation.y = (i * 1.7) % 6.28; dummy.scale.setScalar(0.92 + rnd() * 0.18); dummy.updateMatrix();
    figBodies.setMatrixAt(i, dummy.matrix); figHeads.setMatrixAt(i, dummy.matrix);
  }
  figBody.setAttribute('aOff', new THREE.InstancedBufferAttribute(fOff, 1));
  figHead.setAttribute('aOff', new THREE.InstancedBufferAttribute(fOff, 1));
}
figBodies.frustumCulled = false; figHeads.frustumCulled = false; figBodies.visible = figHeads.visible = false;
scene.add(figBodies, figHeads);

const groundGeo = new THREE.CircleGeometry(32, 32);
groundGeo.rotateX(-Math.PI / 2);
const groundMat = new THREE.ShaderMaterial({
  uniforms: { uProg: { value: 0 }, uAlpha: { value: 1 }, uFogC: { value: new THREE.Color(0.22, 0.26, 0.27) }, uFog: { value: 0.085 } },
  vertexShader: `varying vec3 vW; varying vec2 vXz; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW=w.xyz; vXz=position.xz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision mediump float; varying vec3 vW; varying vec2 vXz; uniform float uProg, uAlpha, uFog; uniform vec3 uFogC;
void main(){
  float r = length(vXz);
  float path = smoothstep(1.35, 0.7, abs(vXz.x)) * (1.0 - smoothstep(24.0, 30.0, abs(vXz.y)));
  vec3 dirt = vec3(0.11, 0.13, 0.09), track = vec3(0.20, 0.17, 0.12);
  vec3 col = mix(dirt, track, path);
  float d = smoothstep(0.55, 1.0, uProg);
  float n = fract(sin(dot(vXz, vec2(19.1, 7.3))) * 43758.5453);
  if (n < d * 1.15) discard;
  float edge = smoothstep(d * 1.15, d * 1.15 + 0.1, n);
  col = mix(col, vec3(0.8, 0.88, 1.0), (1.0 - edge) * 0.8);
  float fog = 1.0 - exp(-uFog * length(vW - cameraPosition));
  col = mix(col, uFogC, clamp(fog, 0.0, 0.8) * (1.0 - uProg * 0.7));
  float rim = 1.0 - smoothstep(26.0, 32.0, r);
  float a = uAlpha * rim * (1.0 - smoothstep(0.8, 1.0, d));
  if (a < 0.03) discard;
  gl_FragColor = vec4(col * a, a);
}`,
  transparent: true, depthTest: true, depthWrite: true, toneMapped: false,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.frustumCulled = false; ground.renderOrder = -1; ground.visible = false; scene.add(ground);

const fogGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(FOG_N * 3), Z = new Float32Array(FOG_N), S = new Float32Array(FOG_N), C = new Float32Array(FOG_N * 3);
  for (let i = 0; i < FOG_N; i++) {
    P[i * 3] = (rnd() - 0.5) * 28; P[i * 3 + 1] = 0.4 + rnd() * 2.8; P[i * 3 + 2] = (rnd() - 0.5) * 28;
    Z[i] = 2.4 + rnd() * 3.5; S[i] = rnd();
    const br = 0.12 + rnd() * 0.10;
    C[i * 3] = 0.55 * br; C[i * 3 + 1] = 0.62 * br; C[i * 3 + 2] = 0.64 * br;
  }
  fogGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  fogGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  fogGeo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  fogGeo.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  fogGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const fogMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uTime: { value: 0 }, uAlpha: { value: 0 } },
  vertexShader: `attribute float aSize, aSeed; attribute vec3 aCol; uniform float uH, uTime, uAlpha; varying vec3 vC; varying float vA;
void main(){
  vec3 p = position;
  p.x += sin(uTime * 0.04 + aSeed * 8.0) * 0.35;
  p.z += cos(uTime * 0.03 + aSeed * 5.0) * 0.35;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.1);
  gl_PointSize = clamp(aSize * projectionMatrix[1][1] * uH * 0.5 / w, 16.0, 120.0);
  vA = uAlpha * (0.7 + 0.3 * sin(uTime * 0.15 + aSeed * 10.0)); vC = aCol;
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = 1.0 - r; a = a * a * (3.0 - 2.0 * a); gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const fogPts = new THREE.Points(fogGeo, fogMat);
fogPts.renderOrder = -5; fogPts.frustumCulled = false; fogPts.visible = false; scene.add(fogPts);

const abpGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(ABP_N * 3), AG = new Float32Array(ABP_N), Z = new Float32Array(ABP_N), S = new Float32Array(ABP_N), C = new Float32Array(ABP_N * 3);
  for (let i = 0; i < ABP_N; i++) { AG[i] = 1; Z[i] = 0.05; S[i] = rnd(); C[i * 3] = 0.85; C[i * 3 + 1] = 0.92; C[i * 3 + 2] = 1; }
  abpGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  abpGeo.setAttribute('aAge', new THREE.BufferAttribute(AG, 1));
  abpGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  abpGeo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  abpGeo.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  abpGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const abpMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uAlpha: { value: 0.8 } },
  vertexShader: `attribute float aSize, aSeed, aAge; attribute vec3 aCol; uniform float uH, uAlpha; varying vec3 vC; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.1);
  gl_PointSize = clamp(aSize * (1.0 + aAge * 1.4) * projectionMatrix[1][1] * uH * 0.5 / w, 1.5, 18.0);
  vA = uAlpha * (1.0 - aAge); vC = aCol;
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = 1.0 - r; a *= a; gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const abpPts = new THREE.Points(abpGeo, abpMat);
abpPts.renderOrder = 2; abpPts.frustumCulled = false; abpPts.visible = false; scene.add(abpPts);
const abp = { age: new Float32Array(ABP_N), vel: new Float32Array(ABP_N * 3), next: 0, acc: 0 };
for (let i = 0; i < ABP_N; i++) abp.age[i] = 1;

function emitAbp(x, y, z) {
  const i = abp.next; abp.next = (abp.next + 1) % ABP_N;
  const P = abpGeo.attributes.position.array;
  P[i * 3] = x + (rnd() - 0.5) * 0.5; P[i * 3 + 1] = y + rnd() * 0.8; P[i * 3 + 2] = z + (rnd() - 0.5) * 0.5;
  abp.vel[i * 3] = (rnd() - 0.5) * 0.12; abp.vel[i * 3 + 1] = 0.08 + rnd() * 0.18; abp.vel[i * 3 + 2] = (rnd() - 0.5) * 0.12;
  abp.age[i] = 0;
  abpGeo.attributes.aAge.array[i] = 0;
}

function updateAbierto(dt, time) {
  const want = prefs.scene === 'abierto' ? 1 : 0;
  abierto.vis += (want - (abierto.vis || 0)) * (1 - Math.exp(-dt / 0.7));
  if (abierto.vis == null) abierto.vis = want;
  const vis = abierto.vis > 0.01;
  trunks.visible = crowns.visible = figBodies.visible = figHeads.visible = ground.visible = fogPts.visible = abpPts.visible = vis;
  if (!vis) return;
  if (want) {
    if (abierto.t0 == null) abierto.t0 = performance.now() / 1000 - abierto.t;
    abierto.t = Math.min(abierto.dur, performance.now() / 1000 - abierto.t0);
  }
  abierto.p = clamp(abierto.t / abierto.dur, 0, 1);
  const p = abierto.p, a = abierto.vis;
  const fogAmt = 0.09 * (1 - p * 0.92);
  const fogC = new THREE.Color().setRGB(0.22 * (1 - p) + 0.01 * p, 0.26 * (1 - p) + 0.01 * p, 0.27 * (1 - p) + 0.034 * p);
  for (const m of [trunkMat, crownMat, figMat, groundMat]) {
    m.uniforms.uProg.value = p; m.uniforms.uAlpha.value = a;
    if (m.uniforms.uFog) m.uniforms.uFog.value = fogAmt;
    if (m.uniforms.uFogC) m.uniforms.uFogC.value.copy(fogC);
    if (m.uniforms.uTime) m.uniforms.uTime.value = time;
  }
  fogMat.uniforms.uTime.value = time;
  fogMat.uniforms.uAlpha.value = a * (1 - p) * 0.95;
  // partículas de disolución: se emiten de los árboles cuyo umbral acaba de cruzarse
  abp.acc += dt * (8 + 70 * p * (1 - p) * 4) * a;
  const nEm = Math.min(8, Math.floor(abp.acc)); abp.acc -= nEm;
  for (let k = 0; k < nEm; k++) {
    const i = Math.floor(rnd() * TREE_N);
    const off = tOff[i];
    if (p > off && p < off + 0.22) emitAbp(treePos[i * 4], 1.1 * treePos[i * 4 + 2], treePos[i * 4 + 1]);
  }
  const P = abpGeo.attributes.position.array, AG = abpGeo.attributes.aAge.array;
  for (let i = 0; i < ABP_N; i++) {
    if (abp.age[i] >= 1) { AG[i] = 1; continue; }
    abp.age[i] += dt / 3.2;
    if (abp.age[i] >= 1) { AG[i] = 1; continue; }
    const b = i * 3;
    P[b] += abp.vel[b] * dt; P[b + 1] += abp.vel[b + 1] * dt; P[b + 2] += abp.vel[b + 2] * dt;
    AG[i] = abp.age[i];
  }
  abpGeo.attributes.position.needsUpdate = true; abpGeo.attributes.aAge.needsUpdate = true;
  abpMat.uniforms.uAlpha.value = 0.75 * a;
}


/* -------------------- Manos que se deshacen (piscina propia; no toca emitHand/updateHands) */
const MD_N = 280, MD_DUR = 120;
const mdGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(MD_N * 3), AG = new Float32Array(MD_N), Z = new Float32Array(MD_N), S = new Float32Array(MD_N), C = new Float32Array(MD_N * 3);
  for (let i = 0; i < MD_N; i++) { AG[i] = 1; Z[i] = 0.035; S[i] = rnd(); C[i * 3] = 0.9; C[i * 3 + 1] = 0.95; C[i * 3 + 2] = 1; }
  mdGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  mdGeo.setAttribute('aAge', new THREE.BufferAttribute(AG, 1));
  mdGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  mdGeo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  mdGeo.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  mdGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const mdMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uAlpha: { value: 0.7 } },
  vertexShader: `attribute float aSize, aSeed, aAge; attribute vec3 aCol; uniform float uH, uAlpha; varying vec3 vC; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  float w = max(gl_Position.w, 0.1);
  gl_PointSize = clamp(aSize * (1.0 + aAge * 0.8) * projectionMatrix[1][1] * uH * 0.5 / w, 1.4, 16.0);
  float hold = 0.45 + aSeed * 0.25;
  float fall = smoothstep(hold, 1.0, aAge);
  vA = uAlpha * (1.0 - smoothstep(0.7, 1.0, aAge)); vC = aCol;
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = 1.0 - r; a *= a; gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const mdPts = new THREE.Points(mdGeo, mdMat);
mdPts.frustumCulled = false; mdPts.renderOrder = 3; mdPts.visible = false; scene.add(mdPts);
const md = { t: 0, w: 0, solid: 1, age: new Float32Array(MD_N), vel: new Float32Array(MD_N * 3), hold: new Float32Array(MD_N), next: 0, acc: 0 };
for (let i = 0; i < MD_N; i++) md.age[i] = 1;
function emitMd(x, y, z) {
  const i = md.next; md.next = (md.next + 1) % MD_N;
  const P = mdGeo.attributes.position.array;
  P[i * 3] = x + (rnd() - 0.5) * 0.04; P[i * 3 + 1] = y + (rnd() - 0.5) * 0.04; P[i * 3 + 2] = z + (rnd() - 0.5) * 0.04;
  md.vel[i * 3] = (rnd() - 0.5) * 0.03; md.vel[i * 3 + 1] = (rnd() - 0.5) * 0.02; md.vel[i * 3 + 2] = (rnd() - 0.5) * 0.03;
  md.age[i] = 0; md.hold[i] = 0.5 + rnd() * 1.0; // 0.5–1.5 s casi quietas
  mdGeo.attributes.aAge.array[i] = 0;
}
function updateManosDeshacen(dt) {
  const want = prefs.manosDeshacer ? 1 : 0;
  md.w += (want - md.w) * (1 - Math.exp(-dt / 0.5));
  if (prefs.manosDeshacer) md.t += dt; else md.t = Math.max(0, md.t - dt * 2);
  const u = clamp(md.t / MD_DUR, 0, 1);
  md.solid = 1 - u * 0.78; // hasta 0.22, luego se mantiene
  const vis = md.w > 0.01;
  mdPts.visible = vis;
  if (!vis) return;
  const bpFactor = (typeof bodyPresence !== 'undefined' && bodyPresence) ? (bodyPresence.hidden ? 0 : clamp(bodyPresence.factor, 0, 1)) : 1;
  md.emitScale = bpFactor;
  if (bpFactor <= 0.004) md.acc = 0;
  else md.acc += dt * (4 + 22 * u) * md.w * bpFactor;
  const nEm = Math.min(8, Math.floor(md.acc)); md.acc -= nEm;
  if (nEm > 0 && typeof handGeo !== 'undefined') {
    const P = handGeo.attributes.position.array, A = handGeo.attributes.aAge.array;
    const tot = A.length;
    for (let k = 0; k < nEm; k++) {
      let i = Math.floor(rnd() * tot), guard = 0;
      while (A[i] >= 0.95 && guard++ < 8) i = Math.floor(rnd() * tot);
      if (A[i] < 0.95) emitMd(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      else emitMd(handP[k % 2].x, handP[k % 2].y, handP[k % 2].z);
    }
  }
  const P = mdGeo.attributes.position.array, AG = mdGeo.attributes.aAge.array;
  for (let i = 0; i < MD_N; i++) {
    if (md.age[i] >= 1) { AG[i] = 1; continue; }
    const life = md.hold[i] + 2.2;
    md.age[i] += dt / life;
    if (md.age[i] >= 1) { AG[i] = 1; continue; }
    const a = md.age[i], b = i * 3;
    const falling = a * life > md.hold[i];
    if (falling) { md.vel[b + 1] -= 0.55 * dt; md.vel[b] *= 0.99; md.vel[b + 2] *= 0.99; }
    P[b] += md.vel[b] * dt; P[b + 1] += md.vel[b + 1] * dt; P[b + 2] += md.vel[b + 2] * dt;
    AG[i] = a;
  }
  mdGeo.attributes.position.needsUpdate = true; mdGeo.attributes.aAge.needsUpdate = true;
  mdMat.uniforms.uAlpha.value = 0.75 * md.w;
}

/* -------------------- Atravesar y ser el lugar */
const atr = { p: 0, t: 0, vis: 0, dur: 150, t0: null, body: 1, spread: 1 };
atr.reset = function () { this.t = 0; this.t0 = null; this.p = 0; };
atr.seek = function (sec) { this.reset(); this.t = sec; this.t0 = performance.now() / 1000 - sec; this.p = clamp(this.t / this.dur, 0, 1); };

const atrGrp = new THREE.Group(); atrGrp.visible = false; scene.add(atrGrp);
const atrPlaza = new THREE.Group(), atrNat = new THREE.Group();
atrGrp.add(atrPlaza, atrNat);

(function buildAtravesar() {
  const floor = (col, r) => {
    const g = new THREE.CircleGeometry(r, 24); g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(g, m); mesh.position.y = 0.01; return mesh;
  };
  atrPlaza.add(floor(0x2a2a32, 18));
  // edificios bajos
  for (let i = 0; i < 8; i++) {
    const w = 1.4 + rnd() * 1.8, h = 2.2 + rnd() * 3.5, d = 1.2 + rnd() * 1.4;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: 0x3a3d48, transparent: true, opacity: 0.95, toneMapped: false }));
    const ang = (i / 8) * Math.PI * 2 + 0.2;
    box.position.set(Math.cos(ang) * 6.5, h / 2, Math.sin(ang) * 6.5 - 4);
    box.rotation.y = -ang + Math.PI / 2;
    atrPlaza.add(box);
  }
  // figuras en la plaza
  const body = new THREE.CylinderGeometry(0.12, 0.15, 0.62, 5); body.translate(0, 0.46, 0);
  const headG = new THREE.SphereGeometry(0.12, 6, 5); headG.translate(0, 0.88, 0);
  const figM = new THREE.MeshBasicMaterial({ color: 0x5a534c, transparent: true, opacity: 0.95, toneMapped: false });
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(body, figM), new THREE.Mesh(headG, figM));
    const a = rnd() * Math.PI * 2;
    const r = 1.4 + rnd() * 3.2;
    g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 3.5);
    g.rotation.y = rnd() * 6.28;
    atrPlaza.add(g);
  }
  atrNat.add(floor(0x1a2418, 18));
  // unos árboles y rocas (geometrías ligeras propias, distintas del bosque de disolución)
  const tr = new THREE.CylinderGeometry(0.1, 0.16, 1.5, 5); tr.translate(0, 0.75, 0);
  const cr = new THREE.ConeGeometry(0.7, 1.4, 5); cr.translate(0, 1.7, 0);
  const tm = new THREE.MeshBasicMaterial({ color: 0x3a2a1c, transparent: true, toneMapped: false });
  const cm = new THREE.MeshBasicMaterial({ color: 0x1d3a22, transparent: true, toneMapped: false });
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(tr, tm), new THREE.Mesh(cr, cm));
    const a = (i / 14) * Math.PI * 2 + 0.4, r = 3.2 + (i % 3) * 1.8;
    g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 5);
    g.scale.setScalar(0.8 + rnd() * 0.6);
    atrNat.add(g);
  }
})();

const ATRP_N = 520;
const atrpGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(ATRP_N * 3), AG = new Float32Array(ATRP_N), Z = new Float32Array(ATRP_N), C = new Float32Array(ATRP_N * 3);
  for (let i = 0; i < ATRP_N; i++) { AG[i] = 1; Z[i] = 0.06; C[i * 3] = 0.85; C[i * 3 + 1] = 0.92; C[i * 3 + 2] = 1; }
  atrpGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  atrpGeo.setAttribute('aAge', new THREE.BufferAttribute(AG, 1));
  atrpGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  atrpGeo.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  atrpGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const atrpMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uAlpha: { value: 0.7 } },
  vertexShader: `attribute float aSize, aAge; attribute vec3 aCol; uniform float uH, uAlpha; varying vec3 vC; varying float vA;
void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; float w = max(gl_Position.w,0.1);
  gl_PointSize = clamp(aSize * projectionMatrix[1][1] * uH * 0.5 / w, 1.5, 22.0); vA = uAlpha * (1.0 - aAge); vC = aCol; }`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord-0.5)*2.0; if(r>1.0) discard; float a=1.0-r; a*=a; gl_FragColor=vec4(vC*a*vA,1.0); }`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const atrpPts = new THREE.Points(atrpGeo, atrpMat);
atrpPts.frustumCulled = false; atrpPts.renderOrder = 2; atrpPts.visible = false; scene.add(atrpPts);
const atrp = { age: new Float32Array(ATRP_N), vel: new Float32Array(ATRP_N * 3), next: 0, acc: 0, home: new Float32Array(ATRP_N * 3) };
for (let i = 0; i < ATRP_N; i++) atrp.age[i] = 1;

function emitAtrp(x, y, z) {
  const i = atrp.next; atrp.next = (atrp.next + 1) % ATRP_N;
  const P = atrpGeo.attributes.position.array;
  P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
  atrp.home[i * 3] = x; atrp.home[i * 3 + 1] = y; atrp.home[i * 3 + 2] = z;
  atrp.vel[i * 3] = (rnd() - 0.5) * 0.08; atrp.vel[i * 3 + 1] = 0.04 + rnd() * 0.1; atrp.vel[i * 3 + 2] = (rnd() - 0.5) * 0.08;
  atrp.age[i] = 0; atrpGeo.attributes.aAge.array[i] = 0;
}

function updateAtravesar(dt, time) {
  const want = prefs.scene === 'atravesar' ? 1 : 0;
  atr.vis += (want - atr.vis) * (1 - Math.exp(-dt / 0.7));
  const vis = atr.vis > 0.01;
  atrGrp.visible = atrpPts.visible = vis;
  if (!vis) { atr.body = 1; atr.spread = 1; return; }
  if (want) {
    if (atr.t0 == null) atr.t0 = performance.now() / 1000 - atr.t;
    atr.t = Math.min(atr.dur, performance.now() / 1000 - atr.t0);
  }
  atr.p = clamp(atr.t / atr.dur, 0, 1);
  const p = atr.p, a = atr.vis;
  atrPlaza.visible = prefs.atravesarVar !== 'naturaleza';
  atrNat.visible = !atrPlaza.visible;
  // planeo suave del lugar hacia/alrededor del usuario (no se mueve la cámara)
  const z0 = -7.5, z1 = 1.2;
  const ease = p * p * (3 - 2 * p);
  atrGrp.position.set(head.x, 0, head.z + z0 + (z1 - z0) * ease);
  atrGrp.rotation.y = bodyYaw;
  // disolución conjunta: meshes se hacen luz, aparecen partículas
  const diss = clamp((p - 0.18) / 0.45, 0, 1);
  atrGrp.traverse((o) => {
    if (o.material && o.material.opacity != null) {
      o.material.opacity = a * (1 - diss * 0.92) * 0.95;
      /* color se queda; la opacidad basta para la disolución */
    }
  });
  // cuerpo del usuario también se suaviza y se ensancha
  atr.body = 1 - diss * 0.55;
  atr.spread = 1 + diss * 0.7 + clamp((p - 0.55) / 0.45, 0, 1) * 0.6;
  // emitir partículas del lugar y, al final, ensanchar el campo desde la cabeza
  atrp.acc += dt * (8 + 70 * diss) * a;
  const nEm = Math.min(10, Math.floor(atrp.acc)); atrp.acc -= nEm;
  for (let k = 0; k < nEm; k++) {
    const ang = rnd() * Math.PI * 2, r = 0.6 + rnd() * 5.5;
    emitAtrp(atrGrp.position.x + Math.cos(ang) * r, 0.3 + rnd() * 2.8, atrGrp.position.z + Math.sin(ang) * r);
  }
  const exp = clamp((p - 0.55) / 0.45, 0, 1);
  const P = atrpGeo.attributes.position.array, AG = atrpGeo.attributes.aAge.array;
  for (let i = 0; i < ATRP_N; i++) {
    if (atrp.age[i] >= 1) { AG[i] = 1; continue; }
    atrp.age[i] += dt / (2.8 + (1 - exp) * 1.2);
    if (atrp.age[i] >= 1) { AG[i] = 1; continue; }
    const b = i * 3;
    P[b] += atrp.vel[b] * dt; P[b + 1] += atrp.vel[b + 1] * dt; P[b + 2] += atrp.vel[b + 2] * dt;
    if (exp > 0) {
      const hx = head.x, hy = head.y, hz = head.z, s = 1 + exp * 1.6;
      P[b] = hx + (P[b] - hx) * (1 + exp * 0.4 * dt * 4);
      P[b + 1] = hy + (P[b + 1] - hy) * (1 + exp * 0.3 * dt * 4);
      P[b + 2] = hz + (P[b + 2] - hz) * (1 + exp * 0.4 * dt * 4);
    }
    AG[i] = atrp.age[i] * (1 - exp * 0.35);
  }
  atrpGeo.attributes.position.needsUpdate = true; atrpGeo.attributes.aAge.needsUpdate = true;
  atrpMat.uniforms.uAlpha.value = (0.35 + 0.55 * diss) * a;
}

/* ====================================================================
   Orilla de partículas: una orilla en calma; la arena y el agua se hacen
   un solo campo de partículas, el cuerpo de luz se funde en el mar y el
   mar se extiende hasta el horizonte y rodea todo el planeta.
   Nada mueve el visor: se mueve el mundo, muy despacio.
   ==================================================================== */
const ORI_RG = 30, ORI_NL = 3200, ORI_NG = 9500, ORI_NP = 480;
const _smo = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const oriLocal = new THREE.Group(); oriLocal.visible = false; scene.add(oriLocal);
const oriGlobe = new THREE.Group(); oriGlobe.visible = false; scene.add(oriGlobe);
const oriU = {
  uTime: { value: 0 }, uProg: { value: 0 }, uAlpha: { value: 0 }, uLocal: { value: 1 },
  uMerge: { value: 0 }, uWrap: { value: 0 }, uCurve: { value: 0 }, uRmax: { value: 120 }, uRg: { value: ORI_RG },
  uSpread: { value: -1 }, uFogC: { value: new THREE.Color(0.2, 0.22, 0.36) },
};
const ORI_BLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor };
// superficie: arena + agua (se disuelve con ruido, como el resto de escenas)
const oriPlane = new THREE.Mesh(
  (() => { const g = new THREE.PlaneGeometry(280, 280, 1, 1); g.rotateX(-Math.PI / 2); return g; })(),
  new THREE.ShaderMaterial({
    uniforms: oriU,
    vertexShader: `varying vec3 vP, vMV; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vMV = mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `precision mediump float;
varying vec3 vP, vMV; uniform float uProg, uTime, uAlpha, uLocal; uniform vec3 uFogC;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec2 q = vP.xz;
  float shore = -1.9 + 0.32 * sin(q.x * 0.30 + uTime * 0.10) + 0.10 * sin(q.x * 1.1 - uTime * 0.17);
  float swash = 0.22 * (0.5 + 0.5 * sin(uTime * 0.40 + q.x * 0.15));
  float d = q.y - (shore + swash);
  float sea = smoothstep(0.10, -0.10, d);
  float depth = clamp(-d / 45.0, 0.0, 1.0);
  vec3 sand = mix(vec3(0.46, 0.40, 0.34), vec3(0.20, 0.19, 0.22), smoothstep(0.9, 0.0, d));
  vec3 water = mix(vec3(0.14, 0.52, 0.58), vec3(0.04, 0.19, 0.40), smoothstep(0.0, 0.5, depth));
  water *= 0.88 + 0.16 * sin(q.y * 0.55 - uTime * 0.55 + vn(q * 0.4) * 5.0);
  water += vec3(0.85, 0.55, 0.50) * exp(-abs(q.x) * 0.09) * smoothstep(-6.0, -55.0, d) * 0.14;
  float g = vn(q * vec2(2.2, 0.9) + vec2(0.0, uTime * 0.35));
  float glint = pow(max(g - 0.62, 0.0) * 2.6, 2.0) * exp(-abs(q.x) * 0.05) * smoothstep(-2.0, -25.0, d);
  water += vec3(0.55, 0.65, 0.8) * glint * 0.8;
  float foam = smoothstep(0.30, 0.0, abs(d + 0.05)) * (0.55 + 0.45 * vn(q * 3.0 + uTime * 0.5));
  vec3 col = mix(sand, water, sea) + vec3(0.9, 0.95, 1.0) * foam * 0.55;
  float vDist = length(vMV);
  col = mix(col, uFogC, smoothstep(40.0, 170.0, vDist) * 0.75);
  float off = mix(0.10, 0.22, sea) + clamp(length(q) * 0.0012, 0.0, 0.1);
  float lt = clamp((uProg - off) / 0.22, 0.0, 1.0);
  float n = vn(q * 2.3) * 0.55 + vn(q * 7.0) * 0.45;
  float cut = lt * 1.15;
  if (n < cut) discard;
  float edge = smoothstep(cut, cut + 0.07, n);
  col = mix(col, vec3(0.6, 0.88, 1.0), (1.0 - edge) * 0.65 * step(0.001, lt));
  float a = uAlpha * uLocal;
  if (a < 0.02) discard;
  gl_FragColor = vec4(col * a, a);
}`,
    transparent: true, depthWrite: false, depthTest: true, toneMapped: false,
  }));
oriPlane.frustumCulled = false; oriPlane.renderOrder = -30; oriLocal.add(oriPlane);
// campo de partículas local (la superficie hecha luz)
const oriPtsG = new THREE.BufferGeometry();
{
  const P = new Float32Array(ORI_NL * 3), S = new Float32Array(ORI_NL);
  for (let i = 0; i < ORI_NL; i++) {
    const u = (i + rnd()) / ORI_NL, r = 0.9 + 118 * Math.pow(u, 1.9), a = rnd() * Math.PI * 2;
    P[i * 3] = Math.cos(a) * r; P[i * 3 + 1] = 0; P[i * 3 + 2] = Math.sin(a) * r; S[i] = rnd();
  }
  oriPtsG.setAttribute('position', new THREE.BufferAttribute(P, 3));
  oriPtsG.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  oriPtsG.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const oriPts = new THREE.Points(oriPtsG, new THREE.ShaderMaterial({
  uniforms: { ...oriU, uH: shared.uH },
  vertexShader: `attribute float aSeed; uniform float uH, uTime, uProg, uMerge, uWrap, uCurve, uLocal, uAlpha, uRmax, uRg; varying vec3 vC; varying float vA;
void main(){
  vec3 p = position; float r = length(p.xz);
  float sea = step(p.z, -1.9);
  float w = 0.07 * sin(0.5 * p.z + 0.6 * uTime + aSeed) + 0.05 * sin(0.35 * p.x - 0.4 * uTime + 1.3);
  w *= (0.35 + 0.65 * max(sea, uMerge)) * (1.0 + 0.8 * uMerge);
  p.y += w;
  float rc = min(r, uRg * 0.98);
  p.y -= uCurve * (uRg - sqrt(uRg * uRg - rc * rc));
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  float off = mix(0.10, 0.22, sea) + r * 0.0015;
  float vis = smoothstep(0.0, 0.16, uProg - off + aSeed * 0.07);
  vis *= mix(1.0, uWrap, step(7.0, p.z));
  float far = 1.0 - smoothstep(0.55, 1.0, r / uRmax);
  float tw = 0.65 + 0.35 * sin(uTime * (0.8 + aSeed * 1.6) + aSeed * 40.0);
  vA = uAlpha * vis * far * uLocal * tw;
  vec3 sandC = vec3(0.85, 0.72, 0.52);
  vec3 seaC = mix(vec3(0.20, 0.62, 0.78), vec3(0.45, 0.80, 1.0), aSeed);
  vC = mix(mix(sandC, seaC, max(sea, uMerge)), vec3(0.70, 0.92, 1.0), uProg * 0.5);
  float sz = (0.06 + aSeed * 0.05) * (1.0 + r * 0.035);
  gl_PointSize = clamp(sz * projectionMatrix[1][1] * uH * 0.5 / max(gl_Position.w, 0.1), 1.6, 18.0);
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = 1.0 - r; a *= a; gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  ...ORI_BLEND, depthTest: false,
}));
oriPts.frustumCulled = false; oriPts.renderOrder = 1; oriLocal.add(oriPts);
// el planeta de mar: esfera de puntos con un oclusor invisible y un halo
const oriGG = new THREE.BufferGeometry();
{
  const P = new Float32Array(ORI_NG * 3), S = new Float32Array(ORI_NG), ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < ORI_NG; i++) {
    const y = 1 - 2 * rnd(), rr = Math.sqrt(1 - y * y), th = rnd() * Math.PI * 2;
    P[i * 3] = Math.cos(th) * rr * ORI_RG; P[i * 3 + 1] = y * ORI_RG; P[i * 3 + 2] = Math.sin(th) * rr * ORI_RG; S[i] = rnd();
  }
  oriGG.setAttribute('position', new THREE.BufferAttribute(P, 3));
  oriGG.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  oriGG.boundingSphere = new THREE.Sphere(new THREE.Vector3(), ORI_RG * 1.2);
}
const oriGPts = new THREE.Points(oriGG, new THREE.ShaderMaterial({
  uniforms: { ...oriU, uH: shared.uH, uAlpha: { value: 0 } },
  vertexShader: `attribute float aSeed; uniform float uH, uTime, uAlpha, uSpread; varying vec3 vC; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  vec3 n = normalize(position); float th = acos(clamp(n.y, -1.0, 1.0));
  float lit = 1.0 - smoothstep(uSpread - 0.6, uSpread, th);
  float wave = 0.5 + 0.5 * sin(th * 14.0 - uTime * 0.7 + aSeed * 3.0);
  float tw = 0.6 + 0.4 * sin(uTime * (0.7 + aSeed * 1.5) + aSeed * 50.0);
  vec3 base = mix(vec3(0.06, 0.28, 0.55), vec3(0.15, 0.50, 0.75), aSeed);
  vC = mix(base, vec3(0.65, 0.92, 1.0), lit * (0.55 + 0.45 * wave));
  float dist = length(mv.xyz);
  vA = uAlpha * (0.40 + 0.60 * lit) * tw * smoothstep(8.0, 26.0, dist);
  float sz = 0.60 + aSeed * 0.25 + lit * 0.25;
  gl_PointSize = clamp(sz * projectionMatrix[1][1] * uH * 0.5 / max(gl_Position.w, 0.1), 1.8, 14.0);
}`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = 1.0 - r; a *= a; gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  ...ORI_BLEND, depthTest: true,
}));
oriGPts.frustumCulled = false; oriGPts.renderOrder = 2; oriGlobe.add(oriGPts);
const oriOcc = new THREE.Mesh(new THREE.SphereGeometry(ORI_RG * 0.99, 32, 20), new THREE.ShaderMaterial({
  uniforms: { uOp: { value: 0 } },
  vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `precision mediump float; varying vec3 vN; uniform float uOp;
void main(){ float d = max(dot(normalize(vN), normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
  vec3 c = vec3(0.010, 0.035, 0.09) * (0.5 + 1.2 * d) + vec3(0.02, 0.10, 0.20) * d * d;
  gl_FragColor = vec4(c * uOp, uOp); }`,
  transparent: true, depthWrite: true, toneMapped: false }));
oriOcc.frustumCulled = false; oriOcc.renderOrder = -25; oriGlobe.add(oriOcc);
const oriHaloMat = new THREE.ShaderMaterial({
  uniforms: { uAlpha: { value: 0 } },
  vertexShader: `varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `precision mediump float; varying vec3 vN, vV; uniform float uAlpha;
void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 3.2) * uAlpha; gl_FragColor = vec4(vec3(0.25, 0.55, 1.0) * a, 1.0); }`,
  ...ORI_BLEND, depthTest: true,
});
const oriHalo = new THREE.Mesh(new THREE.SphereGeometry(ORI_RG * 1.07, 40, 24), oriHaloMat);
oriHalo.frustumCulled = false; oriHalo.renderOrder = 3; oriGlobe.add(oriHalo);
// partículas del cuerpo que se funden en el mar (piscina propia)
const oriPG = new THREE.BufferGeometry();
{
  const P = new Float32Array(ORI_NP * 3), AG = new Float32Array(ORI_NP), Z = new Float32Array(ORI_NP), C = new Float32Array(ORI_NP * 3);
  for (let i = 0; i < ORI_NP; i++) { AG[i] = 1; Z[i] = 0.05; C[i * 3] = 0.75; C[i * 3 + 1] = 0.93; C[i * 3 + 2] = 1; }
  oriPG.setAttribute('position', new THREE.BufferAttribute(P, 3));
  oriPG.setAttribute('aAge', new THREE.BufferAttribute(AG, 1));
  oriPG.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  oriPG.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  oriPG.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const oriPMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uAlpha: { value: 0.8 } },
  vertexShader: `attribute float aSize, aAge; attribute vec3 aCol; uniform float uH, uAlpha; varying vec3 vC; varying float vA;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float w = max(gl_Position.w, 0.1);
  gl_PointSize = clamp(aSize * projectionMatrix[1][1] * uH * 0.5 / w, 1.5, 20.0); vA = uAlpha * (1.0 - aAge) * smoothstep(0.0, 0.12, aAge + 0.05); vC = aCol; }`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = 1.0 - r; a *= a; gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  ...ORI_BLEND, depthTest: false,
});
const oriParts = new THREE.Points(oriPG, oriPMat);
oriParts.frustumCulled = false; oriParts.renderOrder = 4; oriParts.visible = false; scene.add(oriParts);
const orp = { age: new Float32Array(ORI_NP), vel: new Float32Array(ORI_NP * 3), next: 0, acc: 0 };
for (let i = 0; i < ORI_NP; i++) orp.age[i] = 1;

const realismo = initRealismo({ scene, renderer, prefs, head, ori, oriLocal, oriU, oriPlane, getYaw: () => bodyYaw, uH: shared.uH, onP16Ready: () => { if (typeof vrMenu !== 'undefined' && vrMenu && vrMenu.dirty) vrMenu.dirty(); } });
ori.dur = (prefs.orillaMin || 7) * 60;
ori.reset = function (at) { this.t = at || 0; this.t0 = null; this.yawSet = false; this.p = clamp(this.t / this.dur, 0, 1); };
ori.seek = function (sec) { this.reset(sec); this.t0 = performance.now() / 1000 - this.t; this.yaw = bodyYaw; this.yawSet = true; };
ori.setMin = function (m) {
  prefs.orillaMin = Math.min(15, Math.max(3, +m || 7));
  const p = this.dur > 0 ? this.t / this.dur : 0;
  this.dur = prefs.orillaMin * 60;
  this.t = p * this.dur; if (this.t0 != null) this.t0 = performance.now() / 1000 - this.t;
  savePrefs();
};
const _oUp = new THREE.Vector3(0, 1, 0), _oDir = new THREE.Vector3(), _oQ = new THREE.Quaternion();
function emitOrp(x, y, z, vx, vy, vz) {
  const i = orp.next; orp.next = (orp.next + 1) % ORI_NP;
  const P = oriPG.attributes.position.array;
  P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
  orp.vel[i * 3] = vx; orp.vel[i * 3 + 1] = vy; orp.vel[i * 3 + 2] = vz;
  orp.age[i] = 0; oriPG.attributes.aAge.array[i] = 0;
}
function updateOrilla(dt, time) {
  const want = isOri(prefs.scene) ? 1 : 0;
  ori.vis += (want - ori.vis) * (1 - Math.exp(-dt / 0.8));
  ori.body += ((want ? ori.bodyT : 1) - ori.body) * (1 - Math.exp(-dt / 1.0));
  const vis = ori.vis > 0.01;
  oriLocal.visible = oriGlobe.visible = oriParts.visible = vis;
  if (!vis) return;
  if (want) {
    if (!ori.yawSet) { ori.yaw = bodyYaw; ori.yawSet = true; }
    if (ori.t0 == null) ori.t0 = performance.now() / 1000 - ori.t;
    ori.t = Math.min(ori.dur, performance.now() / 1000 - ori.t0);
  }
  const p = ori.p = clamp(ori.t / ori.dur, 0, 1), a = ori.vis;
  const s = clamp((p - 0.60) / 0.40, 0, 1), S = s * s * (3 - 2 * s);
  ori.s = S;
  ori.bodyT = 1 - _smo(0.40, 0.62, p);
  const lift = _smo(0.34, 0.56, p);
  const yaw = ori.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  // el globo se aleja hacia delante y abajo (el visor no se mueve); la superficie local lo acompaña
  const cx = head.x + fx * 55 * S, cy = (lift - ORI_RG) + (-33.4 - (lift - ORI_RG)) * S, cz = head.z + fz * 55 * S;
  oriGlobe.position.set(cx, cy, cz);
  _oDir.set(head.x - cx, head.y - cy, head.z - cz).normalize();
  oriLocal.quaternion.setFromUnitVectors(_oUp, _oDir);
  oriLocal.quaternion.multiply(_oQ.setFromAxisAngle(_oUp, yaw));
  oriLocal.position.set(cx + _oDir.x * ORI_RG, cy + _oDir.y * ORI_RG, cz + _oDir.z * ORI_RG);
  oriOcc.visible = s > 0.01; oriOcc.material.uniforms.uOp.value = 0.0001 + 0.95 * _smo(0.1, 0.5, s) * a;
  const U = oriU;
  U.uTime.value = time; U.uProg.value = p; U.uAlpha.value = a;
  U.uMerge.value = _smo(0.36, 0.62, p); U.uWrap.value = _smo(0.40, 0.56, p);
  U.uCurve.value = _smo(0, 0.5, s); U.uLocal.value = 1 - _smo(0.12, 0.6, s);
  U.uRmax.value = 120 + (34 - 120) * U.uCurve.value;
  U.uSpread.value = -0.6 + _smo(0.58, 0.99, p) * (Math.PI + 1.4);
  U.uFogC.value.copy(env.mid);
  const gA = _smo(0, 0.25, s) * a;
  oriGPts.material.uniforms.uAlpha.value = gA;
  oriHaloMat.uniforms.uAlpha.value = gA * 0.55;
  oriGPts.visible = oriHalo.visible = gA > 0.01;
  oriPlane.visible = U.uLocal.value > 0.02 && p < 0.60;
  oriPts.visible = U.uLocal.value > 0.02;
  // partículas del cuerpo que bajan y se reparten por la superficie del mar
  const em = _smo(0.38, 0.46, p) * (1 - _smo(0.60, 0.68, p));
  orp.acc += dt * 95 * em * a;
  const nEm = Math.min(8, Math.floor(orp.acc)); orp.acc -= nEm;
  for (let k = 0; k < nEm; k++) {
    let x, y, z;
    if (rnd() < 0.3) { const h = handP[rnd() < 0.5 ? 0 : 1]; x = h.x + (rnd() - 0.5) * 0.15; y = h.y + (rnd() - 0.5) * 0.15; z = h.z + (rnd() - 0.5) * 0.15; }
    else { x = chestSmooth.x + (rnd() - 0.5) * 0.5; y = chestSmooth.y + (rnd() - 0.5) * 1.5; z = chestSmooth.z + (rnd() - 0.5) * 0.35; }
    emitOrp(x, y, z, (rnd() - 0.5) * 0.12, -0.10 - rnd() * 0.18, (rnd() - 0.5) * 0.12);
  }
  const P = oriPG.attributes.position.array, AG = oriPG.attributes.aAge.array;
  for (let i = 0; i < ORI_NP; i++) {
    if (orp.age[i] >= 1) { AG[i] = 1; continue; }
    orp.age[i] += dt / 5.5;
    if (orp.age[i] >= 1) { AG[i] = 1; continue; }
    const b = i * 3;
    if (P[b + 1] < lift + 0.03) { // en el agua: se reparten hacia fuera, despacio
      P[b + 1] = lift + 0.03; orp.vel[b + 1] = 0;
      const dx = P[b] - head.x, dz = P[b + 2] - head.z, l = Math.hypot(dx, dz) || 1;
      orp.vel[b] += dx / l * 0.5 * dt; orp.vel[b + 2] += dz / l * 0.5 * dt;
    }
    P[b] += orp.vel[b] * dt; P[b + 1] += orp.vel[b + 1] * dt; P[b + 2] += orp.vel[b + 2] * dt;
    AG[i] = orp.age[i];
  }
  oriPG.attributes.position.needsUpdate = true; oriPG.attributes.aAge.needsUpdate = true;
  oriPMat.uniforms.uAlpha.value = 0.85 * a;
}

/* ====================================================================
   La membrana: una burbuja de luz que nace de la esfera del pecho,
   envuelve el cuerpo y se vuelve transparente cuando las manos se abren
   (distancia entre manos o entre mandos).
   ==================================================================== */
const memMat = new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uOp: { value: 0 } },
  vertexShader: `varying vec3 vN, vV, vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; vP = position; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `precision mediump float; varying vec3 vN, vV, vP; uniform float uT, uOp;
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main(){
  float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  float fr = f * f;
  vec3 irid = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + fr * 0.9 + vP.y * 0.35 + uT * 0.02));
  vec3 base = mix(vec3(0.60, 0.82, 1.0), irid, 0.32);
  float sp = step(0.9965, h3(floor(vP * 46.0) + floor(uT * 0.7)));
  float rip = 0.5 + 0.5 * sin(vP.y * 14.0 + vP.x * 6.0 + uT * 0.6);
  float a = (0.05 + 0.85 * fr + 0.05 * rip + sp * 0.35) * uOp;
  gl_FragColor = vec4(base, clamp(a, 0.0, 1.0));
}`,
  transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, toneMapped: false,
});
const memMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), memMat);
memMesh.frustumCulled = false; memMesh.renderOrder = 6; memMesh.visible = false; scene.add(memMesh);
function updateMembrana(dt, time) {
  const want = prefs.membrana ? 1 : 0;
  mem.w += (want - mem.w) * (1 - Math.exp(-dt / (want ? 2.6 : 0.9)));
  memMesh.visible = mem.w > 0.01;
  if (!memMesh.visible) return;
  // apertura: distancia entre manos (o mandos). Sin manos detectadas, se queda en una apertura suave.
  let d = 0.5;
  if (handOn[0] && handOn[1]) d = handP[0].distanceTo(handP[1]);
  let tgt = (handOn[0] && handOn[1]) ? _smo(0.30, 1.15, d) : 0.25;
  if (mem.force != null) tgt = mem.force; // solo para pruebas
  mem.open += (tgt - mem.open) * (1 - Math.exp(-dt / 0.35));
  const op = 1 - mem.open * 0.93;
  mem.op += (op - mem.op) * (1 - Math.exp(-dt / 0.3));
  const R = 0.66 + 0.46 * mem.open;
  mem.R += (R - mem.R) * (1 - Math.exp(-dt / 0.5));
  const e = 1 - Math.pow(1 - clamp(mem.w, 0, 1), 3);
  const cy = chestSmooth.y - 0.30 * e;
  memMesh.position.set(chestSmooth.x, cy, chestSmooth.z);
  const rr = Math.max(0.03, mem.R * e);
  memMesh.scale.set(rr, rr * 1.35, rr);
  memMat.uniforms.uT.value = time;
  memMat.uniforms.uOp.value = mem.op * 0.55 * Math.min(1, mem.w * 2);
}

/* -------------------- Viaje cósmico (mundo de la guiada) */
const cosmoGrp = new THREE.Group(); cosmoGrp.visible = false; scene.add(cosmoGrp);
const COS_STAR = 900, COS_NEB = 36, COS_CITY = 180;
(function buildCosmo() {
  const sg = new THREE.BufferGeometry();
  const P = new Float32Array(COS_STAR * 3), Z = new Float32Array(COS_STAR), S = new Float32Array(COS_STAR), C = new Float32Array(COS_STAR * 3);
  for (let i = 0; i < COS_STAR; i++) {
    const d = new THREE.Vector3(randn(), randn(), randn()).normalize();
    const r = 8 + rnd() * 60;
    P[i * 3] = d.x * r; P[i * 3 + 1] = d.y * r; P[i * 3 + 2] = d.z * r - 20;
    Z[i] = 0.04 + Math.pow(rnd(), 3) * 0.1; S[i] = rnd();
    const br = 0.45 + rnd() * 0.55, tk = rnd();
    const col = tk < 0.55 ? [0.75, 0.85, 1] : tk < 0.8 ? [1, 1, 1] : [1, 0.88, 0.75];
    C[i * 3] = col[0] * br; C[i * 3 + 1] = col[1] * br; C[i * 3 + 2] = col[2] * br;
  }
  sg.setAttribute('position', new THREE.BufferAttribute(P, 3));
  sg.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  sg.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  sg.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  sg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  const sm = new THREE.ShaderMaterial({
    uniforms: { uH: shared.uH, uAlpha: { value: 0.9 }, uTime: { value: 0 } },
    vertexShader: `attribute float aSize,aSeed; attribute vec3 aCol; uniform float uH,uAlpha,uTime; varying vec3 vC; varying float vA;
void main(){ vec3 p=position; p.z += mod(uTime*0.08, 40.0); vec4 mv=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*mv;
  float w=max(gl_Position.w,0.1); gl_PointSize=clamp(aSize*projectionMatrix[1][1]*uH*0.5/w,1.4,10.0);
  vA=uAlpha*0.85; vC=aCol; }`,
    fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0)discard; float a=(1.0-r); a*=a; gl_FragColor=vec4(vC*a*vA,1.0); }`,
    transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
  });
  const starsC = new THREE.Points(sg, sm); starsC.frustumCulled = false; starsC.renderOrder = -80; cosmoGrp.add(starsC); cosmoGrp.userData.starsMat = sm;

  const ng = new THREE.BufferGeometry();
  const nP = new Float32Array(COS_NEB * 3), nZ = new Float32Array(COS_NEB), nS = new Float32Array(COS_NEB), nC = new Float32Array(COS_NEB * 3);
  for (let i = 0; i < COS_NEB; i++) {
    nP[i * 3] = (rnd() - 0.5) * 30; nP[i * 3 + 1] = (rnd() - 0.5) * 12; nP[i * 3 + 2] = -8 - rnd() * 70;
    nZ[i] = 2.5 + rnd() * 4; nS[i] = rnd();
    const tk = rnd(), br = 0.08 + rnd() * 0.1;
    const col = tk < 0.4 ? [0.4, 0.25, 0.8] : tk < 0.7 ? [0.2, 0.45, 0.8] : [0.7, 0.3, 0.5];
    nC[i * 3] = col[0] * br; nC[i * 3 + 1] = col[1] * br; nC[i * 3 + 2] = col[2] * br;
  }
  ng.setAttribute('position', new THREE.BufferAttribute(nP, 3));
  ng.setAttribute('aSize', new THREE.BufferAttribute(nZ, 1));
  ng.setAttribute('aSeed', new THREE.BufferAttribute(nS, 1));
  ng.setAttribute('aCol', new THREE.BufferAttribute(nC, 3));
  ng.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  const nm = new THREE.ShaderMaterial({
    uniforms: { uH: shared.uH, uAlpha: { value: 0.85 }, uTime: { value: 0 } },
    vertexShader: `attribute float aSize,aSeed; attribute vec3 aCol; uniform float uH,uAlpha,uTime; varying vec3 vC; varying float vA;
void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; float w=max(gl_Position.w,0.1);
  gl_PointSize=clamp(aSize*projectionMatrix[1][1]*uH*0.5/w,18.0,140.0); vA=uAlpha; vC=aCol; }`,
    fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0)discard; float a=1.0-r; a=a*a*(3.0-2.0*a); gl_FragColor=vec4(vC*a*vA,1.0); }`,
    transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
  });
  const neb = new THREE.Points(ng, nm); neb.frustumCulled = false; neb.renderOrder = -81; cosmoGrp.add(neb); cosmoGrp.userData.nebMat = nm;

  const planetMat = (c1, c2) => new THREE.ShaderMaterial({
    uniforms: { uA: { value: new THREE.Color(c1) }, uB: { value: new THREE.Color(c2) }, uDiss: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: `varying vec3 vN,vP; void main(){ vN=normalize(normalMatrix*normal); vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `precision mediump float; varying vec3 vN,vP; uniform vec3 uA,uB; uniform float uDiss,uAlpha;
float hash(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float vnoise(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  float n000=hash(i), n100=hash(i+vec3(1.0,0.0,0.0)), n010=hash(i+vec3(0.0,1.0,0.0)), n110=hash(i+vec3(1.0,1.0,0.0));
  float n001=hash(i+vec3(0.0,0.0,1.0)), n101=hash(i+vec3(1.0,0.0,1.0)), n011=hash(i+vec3(0.0,1.0,1.0)), n111=hash(i+vec3(1.0,1.0,1.0));
  float x00=mix(n000,n100,f.x), x10=mix(n010,n110,f.x), x01=mix(n001,n101,f.x), x11=mix(n011,n111,f.x);
  return mix(mix(x00,x10,f.y), mix(x01,x11,f.y), f.z);
}
void main(){
  float n=vnoise(vP*2.4)*0.65 + vnoise(vP*5.2)*0.35;
  float cut=uDiss*1.15; if(n<cut) discard;
  float edge=smoothstep(cut,cut+0.14,n);
  vec3 col=mix(uA,uB,0.5+0.5*vN.y);
  float lit=pow(max(0.0, dot(normalize(vN), normalize(vec3(0.35,0.5,1.0)))), 1.1);
  col*=0.55+0.7*lit;
  if(uDiss>0.01) col=mix(col,vec3(0.85,0.92,1.0)*1.35,1.0-edge);
  float a=uAlpha*(1.0-smoothstep(0.82,1.0,uDiss));
  if(a<0.03) discard; gl_FragColor=vec4(col*a,a);
}`,
    transparent: true, depthWrite: true, toneMapped: false, side: THREE.DoubleSide,
  });
  const p1 = new THREE.Mesh(new THREE.SphereGeometry(2.0, 24, 16), planetMat(0xc47a3a, 0xe8b07a));
  p1.position.set(0.6, 0.2, -52); cosmoGrp.add(p1); cosmoGrp.userData.planet = p1;

  // agujero negro barato: horizonte + anillo de acrecimiento
  const bh = new THREE.Group();
  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 14), new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 2.1, 48), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.75, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  ring.rotation.x = Math.PI / 2.3; ring.rotation.z = 0.25;
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.7, 32), new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0.45, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  ring2.rotation.x = Math.PI / 2.3; ring2.rotation.z = 0.25;
  bh.add(hole, ring, ring2); bh.position.set(2.6, 0.4, -76); cosmoGrp.add(bh); cosmoGrp.userData.bh = bh; cosmoGrp.userData.bhRing = ring;

  const earth = new THREE.Mesh(new THREE.SphereGeometry(6.2, 32, 20), planetMat(0x1c6eaa, 0x2f8a3a));
  earth.position.set(0, 0, -113); cosmoGrp.add(earth); cosmoGrp.userData.earth = earth;
  // luces de ciudad
  const cg = new THREE.BufferGeometry();
  const cP = new Float32Array(COS_CITY * 3), cZ = new Float32Array(COS_CITY), cC = new Float32Array(COS_CITY * 3), cA = new Float32Array(COS_CITY);
  for (let i = 0; i < COS_CITY; i++) {
    const la = (rnd() - 0.5) * Math.PI * 0.85, lo = rnd() * Math.PI * 2, r = 6.24;
    cP[i * 3] = Math.cos(la) * Math.cos(lo) * r; cP[i * 3 + 1] = Math.sin(la) * r; cP[i * 3 + 2] = Math.cos(la) * Math.sin(lo) * r;
    cZ[i] = 0.03 + rnd() * 0.04; cA[i] = 0; cC[i * 3] = 1; cC[i * 3 + 1] = 0.9; cC[i * 3 + 2] = 0.55;
  }
  cg.setAttribute('position', new THREE.BufferAttribute(cP, 3));
  cg.setAttribute('aSize', new THREE.BufferAttribute(cZ, 1));
  cg.setAttribute('aCol', new THREE.BufferAttribute(cC, 3));
  cg.setAttribute('aAge', new THREE.BufferAttribute(cA, 1));
  const cMat = new THREE.ShaderMaterial({
    uniforms: { uH: shared.uH, uAlpha: { value: 0.9 } },
    vertexShader: `attribute float aSize,aAge; attribute vec3 aCol; uniform float uH,uAlpha; varying vec3 vC; varying float vA;
void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; float w=max(gl_Position.w,0.1);
  gl_PointSize=clamp(aSize*projectionMatrix[1][1]*uH*0.5/w,1.4,14.0); vA=uAlpha*(1.0-aAge); vC=aCol; }`,
    fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0)discard; gl_FragColor=vec4(vC*(1.0-r)*(1.0-r)*vA,1.0); }`,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const cities = new THREE.Points(cg, cMat); cities.frustumCulled = false; earth.add(cities); cosmoGrp.userData.cities = cities; cosmoGrp.userData.citiesGeo = cg;

  // figuras-partícula en la Tierra (pocas, baratas)
  const FIG = 16;
  const fg = new THREE.BufferGeometry();
  const fP = new Float32Array(FIG * 3), fZ = new Float32Array(FIG), fC = new Float32Array(FIG * 3), fA = new Float32Array(FIG);
  for (let i = 0; i < FIG; i++) {
    const la = (rnd() - 0.3) * 0.8, lo = rnd() * 6.28, r = 6.28;
    fP[i * 3] = Math.cos(la) * Math.cos(lo) * r; fP[i * 3 + 1] = Math.sin(la) * r; fP[i * 3 + 2] = Math.cos(la) * Math.sin(lo) * r;
    fZ[i] = 0.07; fA[i] = 0; fC[i * 3] = 1; fC[i * 3 + 1] = 0.95; fC[i * 3 + 2] = 0.85;
  }
  fg.setAttribute('position', new THREE.BufferAttribute(fP, 3));
  fg.setAttribute('aSize', new THREE.BufferAttribute(fZ, 1));
  fg.setAttribute('aCol', new THREE.BufferAttribute(fC, 3));
  fg.setAttribute('aAge', new THREE.BufferAttribute(fA, 1));
  const figs = new THREE.Points(fg, cMat); figs.frustumCulled = false; earth.add(figs); cosmoGrp.userData.figs = figs;
})();

const COS_PN = 400;
const cospGeo = new THREE.BufferGeometry();
{
  const P = new Float32Array(COS_PN * 3), AG = new Float32Array(COS_PN), Z = new Float32Array(COS_PN), C = new Float32Array(COS_PN * 3);
  for (let i = 0; i < COS_PN; i++) { AG[i] = 1; Z[i] = 0.05; C[i * 3] = 0.9; C[i * 3 + 1] = 0.95; C[i * 3 + 2] = 1; }
  cospGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  cospGeo.setAttribute('aAge', new THREE.BufferAttribute(AG, 1));
  cospGeo.setAttribute('aSize', new THREE.BufferAttribute(Z, 1));
  cospGeo.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  cospGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
}
const cospMat = new THREE.ShaderMaterial({
  uniforms: { uH: shared.uH, uAlpha: { value: 0.7 } },
  vertexShader: `attribute float aSize,aAge; attribute vec3 aCol; uniform float uH,uAlpha; varying vec3 vC; varying float vA;
void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; float w=max(gl_Position.w,0.1);
  gl_PointSize=clamp(aSize*projectionMatrix[1][1]*uH*0.5/w,1.4,18.0); vA=uAlpha*(1.0-aAge); vC=aCol; }`,
  fragmentShader: `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0)discard; float a=1.0-r; a*=a; gl_FragColor=vec4(vC*a*vA,1.0); }`,
  transparent: true, depthTest: false, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
});
const cospPts = new THREE.Points(cospGeo, cospMat);
cospPts.frustumCulled = false; cospPts.renderOrder = 2; cospPts.visible = false; scene.add(cospPts);
const cosp = { age: new Float32Array(COS_PN), vel: new Float32Array(COS_PN * 3), next: 0, acc: 0 };
for (let i = 0; i < COS_PN; i++) cosp.age[i] = 1;
function emitCosp(x, y, z) {
  const i = cosp.next; cosp.next = (cosp.next + 1) % COS_PN;
  const P = cospGeo.attributes.position.array;
  P[i * 3] = x + (rnd() - 0.5) * 0.3; P[i * 3 + 1] = y + (rnd() - 0.5) * 0.3; P[i * 3 + 2] = z + (rnd() - 0.5) * 0.3;
  cosp.vel[i * 3] = (rnd() - 0.5) * 0.12; cosp.vel[i * 3 + 1] = (rnd() - 0.5) * 0.1; cosp.vel[i * 3 + 2] = (rnd() - 0.5) * 0.12;
  cosp.age[i] = 0; cospGeo.attributes.aAge.array[i] = 0;
}

function updateCosmo(dt, time) {
  const want = (gOn && prefs.guia === 'cosmico' && gw > 0.05) ? 1 : 0;
  if (cosmoGrp.userData.vis == null) cosmoGrp.userData.vis = 0;
  cosmoGrp.userData.vis += (want - cosmoGrp.userData.vis) * (1 - Math.exp(-dt / 0.8));
  const vis = cosmoGrp.userData.vis > 0.01;
  cosmoGrp.visible = cospPts.visible = vis;
  if (!vis) return;
  const t = guided.state === 'idle' ? 0 : guided.t;
  // avance suave (el mundo se acerca; la cámara no se mueve)
  const tFly = Math.max(0, t - 72);
  const v = 0.20; // m/s, constante y baja
  const z = tFly * v;
  cosmoGrp.position.set(head.x, head.y - 0.2, head.z + z);
  const U = cosmoGrp.userData;
  if (U.starsMat) U.starsMat.uniforms.uTime.value = time;
  if (U.nebMat) U.nebMat.uniforms.uTime.value = time;
  if (U.bhRing) U.bhRing.rotation.z = time * 0.08;
  if (U.bh) U.bh.children[2].rotation.z = time * 0.11;
  // disolución del primer planeta y de la Tierra según el reloj
  const pDiss = clamp((t - 299) / 50, 0, 1);
  const eDiss = clamp((t - 637) / 55, 0, 1);
  if (U.planet && U.planet.material.uniforms) { U.planet.material.uniforms.uDiss.value = pDiss; U.planet.material.uniforms.uAlpha.value = cosmoGrp.userData.vis; }
  if (U.earth && U.earth.material.uniforms) { U.earth.material.uniforms.uDiss.value = eDiss; U.earth.material.uniforms.uAlpha.value = cosmoGrp.userData.vis; }
  if (U.cities && U.citiesGeo) {
    const A = U.citiesGeo.attributes.aAge.array;
    for (let i = 0; i < A.length; i++) A[i] = eDiss;
    U.citiesGeo.attributes.aAge.needsUpdate = true;
  }
  // emitir partículas en las disoluciones
  const rate = (pDiss > 0 && pDiss < 1 ? 18 : 0) + (eDiss > 0 && eDiss < 1 ? 28 : 0) + (t > 734 && t < 900 ? 10 : 0);
  cosp.acc += rate * dt * cosmoGrp.userData.vis;
  const nEm = Math.min(10, Math.floor(cosp.acc)); cosp.acc -= nEm;
  for (let k = 0; k < nEm; k++) {
    if (eDiss > 0 && eDiss < 1 && U.earth) {
      const q = U.earth.getWorldPosition(new THREE.Vector3());
      emitCosp(q.x + (rnd() - 0.5) * 2, q.y + (rnd() - 0.5) * 2, q.z + (rnd() - 0.5) * 2);
    } else if (pDiss > 0 && pDiss < 1 && U.planet) {
      const q = U.planet.getWorldPosition(new THREE.Vector3());
      emitCosp(q.x + (rnd() - 0.5) * 1.4, q.y + (rnd() - 0.5) * 1.4, q.z + (rnd() - 0.5) * 1.4);
    } else emitCosp(head.x + (rnd() - 0.5) * 4, head.y + (rnd() - 0.5) * 3, head.z + (rnd() - 0.5) * 4);
  }
  const P = cospGeo.attributes.position.array, AG = cospGeo.attributes.aAge.array;
  const widen = clamp((t - 815) / 40, 0, 1);
  for (let i = 0; i < COS_PN; i++) {
    if (cosp.age[i] >= 1) { AG[i] = 1; continue; }
    cosp.age[i] += dt / 3.0;
    if (cosp.age[i] >= 1) { AG[i] = 1; continue; }
    const b = i * 3;
    P[b] += cosp.vel[b] * dt; P[b + 1] += cosp.vel[b + 1] * dt; P[b + 2] += cosp.vel[b + 2] * dt;
    if (widen > 0) {
      P[b] = head.x + (P[b] - head.x) * (1 + widen * dt * 1.2);
      P[b + 1] = head.y + (P[b + 1] - head.y) * (1 + widen * dt * 1.0);
      P[b + 2] = head.z + (P[b + 2] - head.z) * (1 + widen * dt * 1.2);
    }
    AG[i] = cosp.age[i];
  }
  cospGeo.attributes.position.needsUpdate = true; cospGeo.attributes.aAge.needsUpdate = true;
  cospMat.uniforms.uAlpha.value = 0.7 * cosmoGrp.userData.vis;
}


function simulate(sec) { const t0 = clock.elapsedTime; for (let i = 0; i < sec * 60; i++) update(1 / 60, t0 + i / 60); }

function update(dt, time) {
  readPose(dt, time);
  guidedParams(dt);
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
  const expOn = env.expand > 0.01;
  expStars.visible = expNeb.visible = expOn;
  updateCosmicDrift(dt);
  if (typeof updateProfundo === 'function') updateProfundo(dt, time);
  if (typeof updateRespiracion === 'function') updateRespiracion(dt, time);
  if (typeof updateHorizonte === 'function') updateHorizonte(dt, time);
  if (typeof updateAurora === 'function') updateAurora(dt, time);
  if (typeof updateNebulosa === 'function') updateNebulosa(dt, time);
  if (typeof updateLlega === 'function') updateLlega(dt, time);
  if (expOn) {
    expStars.position.copy(head); expNeb.position.copy(head);
    expMat.uniforms.uTime.value = time; nebMat.uniforms.uTime.value = time;
    expMat.uniforms.uAlpha.value = env.expand * 0.95;
    nebMat.uniforms.uAlpha.value = env.expand * 0.85;
  }
  if (typeof updateFrases === 'function') updateFrases(dt, time);
  if (typeof updateAbierto === 'function') updateAbierto(dt, time);
  if (typeof updateManosDeshacen === 'function') updateManosDeshacen(dt);
  if (typeof updateAtravesar === 'function') updateAtravesar(dt, time);
  if (typeof updateCosmo === 'function') updateCosmo(dt, time);
  if (typeof updateOrilla === 'function') updateOrilla(dt, time);
  if (realismo) realismo.update(dt, time);
  if (typeof updateMembrana === 'function') updateMembrana(dt, time);
  const atA2 = ((typeof atr !== 'undefined' && prefs.scene === 'atravesar') ? atr.body : 1) * ori.body;
  bodyMat.uniforms.uAlpha.value = bodyMatM.uniforms.uAlpha.value = 0.09 * cur.alpha * br * (1 - 0.7 * ex) * pf * gPw * atA2;
  bodyPts.visible = bodyPtsM.visible = handPtsM.visible = corePtsM.visible = gPw > 0.01;
  { const mdA = (typeof md !== 'undefined') ? (1 - md.w + md.w * md.solid) : 1;
    const atA = ((typeof atr !== 'undefined' && prefs.scene === 'atravesar') ? atr.body : 1) * ori.body;
    const hA = 0.38 * cur.alpha * br * (1 - 0.3 * ex) * pf;
    handMat.uniforms.uAlpha.value = hA * gHm * mdA * atA; handMatM.uniforms.uAlpha.value = hA * gPw * mdA * atA; }
  dustMat.uniforms.uAlpha.value = 0.42 * cur.dust * env.dust * br * pf * gDm;
  updateTorso(ex, pf * ori.body, br);
  const isPlayaPure = isPaisaje16k(prefs.scene) || isVideo360(prefs.scene);
  handPts.visible = corePts.visible = dustPts.visible = !isPlayaPure;
  if (prefs.scene === 'universo' || prefs.scene === 'espacio-profundo' || prefs.scene === 'respiracion-estelar' || prefs.scene === 'horizonte-nocturno' || prefs.scene === 'aurora-cosmica' || prefs.scene === 'nebulosa-lejana') { bodyPts.visible = bodyPtsM.visible = false; torso.visible = torsoM.visible = false; } // Universo / Espacio profundo: sin silueta de torso y brazos (las manos se mantienen)
  if (isPlayaPure) { bodyPts.visible = bodyPtsM.visible = torso.visible = torsoM.visible = handPts.visible = handPtsM.visible = corePts.visible = corePtsM.visible = dustPts.visible = false; }
  corePf = pf * ori.body;
  updateBody(dt, time, ex);
  updateHands(dt, time, ex);
  updateCores(dt, time, pulse);
  updateGuidedBody(dt, time, pf, br);
  updateMirror();
  if (typeof sessionTimer !== 'undefined') sessionTimer.update(dt);
  vrMenu.update(dt, time);
  if (typeof ui !== 'undefined' && ui) ui.tickGuide();
  const dens = prefs.density * quality;
  bodyGeo.setDrawRange(0, Math.floor(BODY_N * Math.min(1, dens)));
  dustGeo.setDrawRange(0, Math.floor(DUST_N * Math.min(1, 0.5 + 0.5 * dens)));
  if (prefs.mode === 'auto' && time >= nextAuto) switchState(1);
}

/* ------------------------------------------------------------ bucle y calidad */
// ── Ronda 8 · Presencia del cuerpo de luz (plena 100 % · sutil 35 % · solo entorno 0 %) ──
const BODY_PRESENCE_MODES = { plena: { id: 'plena', label: 'Plena · 100%', factor: 1 }, sutil: { id: 'sutil', label: 'Sutil · 35%', factor: 0.35 }, entorno: { id: 'entorno', label: 'Solo entorno', factor: 0 } };
const BODY_PRESENCE_IDS = ['plena', 'sutil', 'entorno'];
if (!BODY_PRESENCE_IDS.includes(prefs.presencia)) prefs.presencia = 'plena';
{ const pp = (params.get('presencia') || '').toLowerCase(); if (BODY_PRESENCE_IDS.includes(pp)) prefs.presencia = pp; }
/* Ronda 15 · Disolución final: atenuación multiplicativa de la presencia al final del temporizador */
let finalDissolveHold = false; // tras 'completed' con disolución: queda disuelto hasta acción del usuario
function finalDissolveInfo() {
  const t = typeof sessionTimer !== 'undefined' ? sessionTimer : null;
  if (!prefs.finalDissolve || !t || t.durationSec <= 0) return { active: false, mul: 1, progress: 0, window: 0 };
  const win = Math.min(180, Math.max(30, t.durationSec * 0.25));
  if (t.phase === 'completed') return finalDissolveHold ? { active: true, mul: 0, progress: 1, window: win } : { active: false, mul: 1, progress: 0, window: win };
  if (t.phase !== 'running' && t.phase !== 'fading') return { active: false, mul: 1, progress: 0, window: win };
  const rem = t.remainingSec;
  if (rem > win) return { active: false, mul: 1, progress: 0, window: win };
  const p = clamp(1 - rem / win, 0, 1);
  return { active: true, mul: 0.5 * (1 + Math.cos(Math.PI * p)), progress: p, window: win };
}
function finalDissolveMul() { return finalDissolveInfo().mul; }
function chooseFinalDissolve(on) {
  prefs.finalDissolve = !!on;
  if (!prefs.finalDissolve) finalDissolveHold = false;
  else if (typeof sessionTimer !== 'undefined' && sessionTimer.phase === 'completed') finalDissolveHold = false;
  const ap = typeof activePreset !== 'undefined' && activePreset ? (activePreset === FAVORITE_PRESET_ID ? favoritePreset : SESSION_PRESETS[activePreset]) : null;
  if (!_applyingPreset && ap && !!ap.finalDissolve !== prefs.finalDissolve) clearActivePreset();
  savePrefs();
  if (typeof ui !== 'undefined' && ui && ui.sync) ui.sync();
  if (typeof vrMenu !== 'undefined' && vrMenu && vrMenu.dirty) vrMenu.dirty();
}
const bodyPresence = (() => {
  // solo objetos del cuerpo de luz: nunca menú VR, orbe del botón, rayos ni cursores
  const objs = [bodyPts, bodyPtsM, handPts, handPtsM, corePts, corePtsM, dustPts, torso, torsoM, gbPts, gTorso, glPts, grPts, memMesh, mdPts];
  const st = { mode: prefs.presencia, target: BODY_PRESENCE_MODES[prefs.presencia].factor, factor: BODY_PRESENCE_MODES[prefs.presencia].factor, hidden: false, dissolve: 1 };
  const saved = [];
  function uni(m) { const u = m && m.uniforms; return u ? (u.uAlpha || u.uOp || null) : null; }
  function set(mode, snap) { if (!BODY_PRESENCE_IDS.includes(mode)) mode = 'plena'; st.mode = mode; st.target = BODY_PRESENCE_MODES[mode].factor; if (snap) { st.factor = st.target; st.hidden = st.factor < 0.004; } prefs.presencia = mode; savePrefs(); }
  function apply(dt) {
    const dm = typeof finalDissolveMul === 'function' ? finalDissolveMul() : 1;
    st.dissolve = dm;
    const tgt = st.target * dm;
    const d = tgt - st.factor;
    st.factor = Math.abs(d) < 0.0005 ? tgt : st.factor + d * (1 - Math.exp(-3.2 * (dt > 0 && dt < 1 ? dt : 0.016)));
    if (!Number.isFinite(st.factor)) st.factor = tgt;
    saved.length = 0;
    if (st.factor >= 0.9995) { st.hidden = false; return; }   // plena: cero coste, comportamiento intacto
    st.hidden = st.factor < 0.004;
    for (const o of objs) {
      if (!o) continue;
      const u = uni(o.material);
      saved.push(o, o.visible, u, u ? u.value : 0);
      if (st.hidden) o.visible = false;
      else if (u && typeof u.value === 'number') u.value *= st.factor;
    }
  }
  function restore() {
    for (let i = 0; i < saved.length; i += 4) { saved[i].visible = saved[i + 1]; if (saved[i + 2]) saved[i + 2].value = saved[i + 3]; }
    saved.length = 0;
  }
  return { st, set, apply, restore, get mode() { return st.mode; }, get factor() { return st.factor; }, get dissolve() { return st.dissolve; }, get hidden() { return st.hidden; } };
})();
function setBodyPresence(mode, snap) { bodyPresence.set(mode, snap); finalDissolveHold = false; clearActivePreset(); if (typeof vrMenu !== "undefined") vrMenu.dirty(); if (typeof syncPresenceUI === 'function') syncPresenceUI(); }
let syncPresenceUI = null;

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
  bodyPresence.apply(dt);
  renderer.render(scene, camera);
  bodyPresence.restore();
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
      renderer.xr.setFramebufferScaleFactor(/-rt$/.test(prefs.scene) ? 1.0 : 1.2);
      session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    } catch (e) { session = await navigator.xr.requestSession('immersive-vr'); }
    currentSession = session;
    showVrBtn(false);
    session.addEventListener('end', () => { currentSession = null; body.init = false; gb.init = false; showVrBtn(xrSupported); });
    try { await renderer.xr.setSession(session); }
    catch (e) { renderer.xr.setReferenceSpaceType('local'); await renderer.xr.setSession(session); }
    body.init = false; gb.init = false;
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
  const COSMIC_MASTER = 0.19;
  const DUCK_LEVEL = 0.22;
  const CHIME_NOTES = [256, 320, 384, 512, 576, 640, 768];
  let ctx, panner, filter, fadeGain, breathGain, bodyMix, master, started = false, failed = false;

  // Paisaje sonoro cósmico procedimental (binaural/estéreo, 0 KB, sin leaks)
  let cosmicHp, cosmicBreathFilter, cosmicBreathGain, cosmicSceneGain, cosmicDuckGain, cosmicMaster;
  let breezeBp, breezeLp, breezeGain, breezePan;
  let chimeOsc = [], chimeGain = [], chimePan = [];
  let nextChimeTime = 3.5, chimeIdx = 0, chimeCount = 0;
  const cState = {
    enabled: false, active: false, sceneWeight: 0, duck: 1, breath: 0,
    filterHz: 240, gain: 0.85, breezePan: 0, master: 0,
  };
  const bellState = {
    count: 0, lastAt: null, playing: false,
    partials: [216, 217.5, 432, 648.6, 864.8],
  };
  const bState = { dissolve: 1, target: 0, filterHz: 200 };
  function timerAtten() {
    return (typeof sessionTimer !== 'undefined' && sessionTimer)
      ? clamp(finite(sessionTimer.audioAtten, 1), 0, 1)
      : 1;
  }
  function bodyDissolveAtten() {
    return (typeof finalDissolveMul === 'function')
      ? clamp(finite(finalDissolveMul(), 1), 0, 1)
      : 1;
  }

  function ok() { return !!(window.AudioContext || window.webkitAudioContext); }

  function finite(v, fb) { return Number.isFinite(v) ? v : fb; }

  function setP(param, v, t) {
    if (!param || !ctx) return;
    const val = finite(v, 0);
    const now = ctx.currentTime;
    try {
      param.cancelScheduledValues(now);
      param.setValueAtTime(Number.isFinite(param.value) ? param.value : val, now);
      if (t > 0) param.linearRampToValueAtTime(val, now + t);
      else param.setValueAtTime(val, now);
    } catch (e) { try { param.value = val; } catch (err) {} }
  }

  function smooth(param, v, tau) {
    if (!param || !ctx) return;
    const val = finite(v, 0);
    const tc = Math.max(0.015, finite(tau, 0.2));
    try { param.setTargetAtTime(val, ctx.currentTime, tc); }
    catch (e) { try { param.value = val; } catch (err) {} }
  }

  function sceneCosmicWeight(sc) {
    if (sc === 'espacio-profundo' || sc === 'respiracion-estelar' || sc === 'horizonte-nocturno' || sc === 'aurora-cosmica' || sc === 'nebulosa-lejana') return 1.0;
    if (sc === 'universo' || sc === 'expansion' || sc === 'llega' || sc === 'cosmos-real' || sc === 'cosmos-rt') return 0.75;
    if (sc === 'orilla' || sc === 'orilla-real' || sc === 'orilla-rt') return 0.30;
    return 0.45;
  }

  function isVoiceActive() {
    const hasVoice = prefs.guia === 'sanacion' || prefs.guia === 'cosmico';
    if (!hasVoice) return false;
    if (gOn && guided.state === 'run') return true;
    try { if (guiaAud && !guiaAud.paused && !guiaAud.ended) return true; } catch (e) {}
    return false;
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
    const vol = clamp(finite(prefs.volume, 0.2), 0, 1);
    const soundOn = prefs.sound !== false && vol > 0;
    const bodyOn = soundOn && !gOn;   // en la guiada el zumbido corporal no suena
    const cosmicOn = prefs.paisajeCosmico === true && soundOn;
    const sw = sceneCosmicWeight(prefs.scene);
    const duck = isVoiceActive() ? DUCK_LEVEL : 1.0;

    cState.enabled = prefs.paisajeCosmico === true;
    cState.active = cosmicOn;
    cState.sceneWeight = sw;
    cState.duck = duck;
    const tAtt = timerAtten();
    const dAtt = bodyDissolveAtten();
    bState.dissolve = dAtt;
    bState.target = bodyOn ? MASTER * vol * tAtt * dAtt : 0;
    cState.master = cosmicOn ? COSMIC_MASTER * vol * tAtt : 0;

    if (!ctx) return;
    const tau = Math.max(0.08, finite(sec, 0.25));
    if (master) smooth(master.gain, bState.target, (tAtt < 0.99 || dAtt < 0.99) ? Math.max(tau, 0.35) : tau);
    if (bodyMix) {
      const soften = cosmicOn && (prefs.scene === 'espacio-profundo' || prefs.scene === 'respiracion-estelar' || prefs.scene === 'horizonte-nocturno' || prefs.scene === 'aurora-cosmica' || prefs.scene === 'nebulosa-lejana') ? 0.35 : 1.0;
      smooth(bodyMix.gain, soften, 0.65);
    }
    if (cosmicMaster) smooth(cosmicMaster.gain, cState.master, cosmicOn ? 0.45 : 0.32);
    if (cosmicSceneGain) smooth(cosmicSceneGain.gain, sw, 0.85);
    if (cosmicDuckGain) smooth(cosmicDuckGain.gain, duck, duck < 1 ? 0.35 : 0.75);
  }

  function makePinkBrownBuffer(ac) {
    const len = Math.max(ac.sampleRate * 4, 44100);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, brown = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
      b6 = w * 0.115926;
      brown = (brown + 0.02 * w) / 1.02;
      d[i] = clamp(pink * 0.65 + brown * 0.55, -0.9, 0.9);
    }
    // Fundido cruzado en los extremos para bucle completamente sin costura
    const xf = Math.min(2048, len >> 3);
    for (let i = 0; i < xf; i++) {
      const a = i / xf;
      d[i] = d[i] * a + d[len - xf + i] * (1 - a);
    }
    return buf;
  }

  function buildCosmic(ac) {
    const cosmicSum = ac.createGain(); cosmicSum.gain.value = 1;
    const makePan = (val) => {
      if (ac.createStereoPanner) {
        const p = ac.createStereoPanner();
        p.pan.value = val;
        return p;
      }
      return ac.createGain();
    };

    // Capa A: Drone armónico binaural (quinta + octava, desafinación L/R ~1,6 Hz para calma profunda)
    const panL = makePan(-0.78), panR = makePan(0.78);
    panL.connect(cosmicSum); panR.connect(cosmicSum);
    const leftSpecs = [
      { f: 64.0, g: 0.42 },
      { f: 96.0, g: 0.16 },
      { f: 128.0, g: 0.11 },
      { f: 192.0, g: 0.04 },
    ];
    const rightSpecs = [
      { f: 65.6, g: 0.42 },
      { f: 97.6, g: 0.16 },
      { f: 128.8, g: 0.11 },
      { f: 193.2, g: 0.04 },
    ];
    for (const s of leftSpecs) {
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = s.f;
      const g = ac.createGain(); g.gain.value = s.g;
      o.connect(g); g.connect(panL); o.start();
    }
    for (const s of rightSpecs) {
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = s.f;
      const g = ac.createGain(); g.gain.value = s.g;
      o.connect(g); g.connect(panR); o.start();
    }

    // Capa B: Brisa cósmica (ruido rosa/marrón ultra-filtrado con paneo estéreo lento)
    const noise = ac.createBufferSource();
    noise.buffer = makePinkBrownBuffer(ac);
    noise.loop = true;
    breezeBp = ac.createBiquadFilter();
    breezeBp.type = 'bandpass'; breezeBp.frequency.value = 260; breezeBp.Q.value = 0.72;
    breezeLp = ac.createBiquadFilter();
    breezeLp.type = 'lowpass'; breezeLp.frequency.value = 920; breezeLp.Q.value = 0.5;
    breezeGain = ac.createGain(); breezeGain.gain.value = 0.15;
    breezePan = makePan(0);
    noise.connect(breezeBp); breezeBp.connect(breezeLp); breezeLp.connect(breezeGain);
    breezeGain.connect(breezePan); breezePan.connect(cosmicSum);
    noise.start();

    // Capa C: 2 osciladores persistentes para destellos armónicos cristalinos (0 leaks de nodos)
    chimeOsc = []; chimeGain = []; chimePan = [];
    for (let i = 0; i < 2; i++) {
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = CHIME_NOTES[i];
      const g = ac.createGain(); g.gain.value = 0;
      const p = makePan(i === 0 ? -0.45 : 0.45);
      o.connect(g); g.connect(p); p.connect(cosmicSum);
      o.start();
      chimeOsc.push(o); chimeGain.push(g); chimePan.push(p);
    }

    // Bus maestro cósmico (estéreo/binaural directo a destino, sin pasar por panner mono HRTF)
    cosmicHp = ac.createBiquadFilter();
    cosmicHp.type = 'highpass'; cosmicHp.frequency.value = 30; cosmicHp.Q.value = 0.5;
    cosmicBreathFilter = ac.createBiquadFilter();
    cosmicBreathFilter.type = 'lowpass'; cosmicBreathFilter.frequency.value = 240; cosmicBreathFilter.Q.value = 0.58;
    cosmicBreathGain = ac.createGain(); cosmicBreathGain.gain.value = 0.85;
    cosmicSceneGain = ac.createGain(); cosmicSceneGain.gain.value = sceneCosmicWeight(prefs.scene);
    cosmicDuckGain = ac.createGain(); cosmicDuckGain.gain.value = isVoiceActive() ? DUCK_LEVEL : 1.0;
    cosmicMaster = ac.createGain(); cosmicMaster.gain.value = 0;

    cosmicSum.connect(cosmicHp);
    cosmicHp.connect(cosmicBreathFilter);
    cosmicBreathFilter.connect(cosmicBreathGain);
    cosmicBreathGain.connect(cosmicSceneGain);
    cosmicSceneGain.connect(cosmicDuckGain);
    cosmicDuckGain.connect(cosmicMaster);
    cosmicMaster.connect(ac.destination);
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
    bodyMix = ctx.createGain(); bodyMix.gain.value = 1;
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
    air.connect(breathGain); breathGain.connect(fadeGain); fadeGain.connect(bodyMix); bodyMix.connect(master);
    master.connect(panner); panner.connect(ctx.destination);
    buildCosmic(ctx);
  }

  function arm() {
    if (failed) return;
    if (started) {
      if (ctx && ctx.state === 'suspended') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      applyMute(0.18);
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
      applyMute(0.25);
    } catch (e) { failed = true; ctx = null; }
  }

  function triggerChime(t) {
    if (!ctx || chimeOsc.length === 0) return;
    const idx = chimeIdx % chimeOsc.length;
    chimeIdx++;
    chimeCount++;
    const freq = CHIME_NOTES[(chimeCount * 3 + Math.floor(t)) % CHIME_NOTES.length];
    const panVal = Math.sin(t * 0.73 + idx * 2.1) * 0.62;
    const now = ctx.currentTime;
    try {
      chimeOsc[idx].frequency.setTargetAtTime(freq, now, 0.03);
      if (chimePan[idx].pan) chimePan[idx].pan.setTargetAtTime(panVal, now, 0.08);
      chimeGain[idx].gain.cancelScheduledValues(now);
      chimeGain[idx].gain.setTargetAtTime(0.032, now, 0.45);
      chimeGain[idx].gain.setTargetAtTime(0, now + 1.85, 1.45);
    } catch (e) {}
  }

  let lastTime = 0;
  function update(time) {
    const t = finite(time, 0);
    lastTime = t;
    if (!started || failed || !ctx) return;
    try {
      const breath = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * (prefs.pulse / 60));
      const dAtt = bodyDissolveAtten();
      const bodyFilterHz = (145 + 255 * breath) * (0.45 + 0.55 * dAtt);
      breathGain.gain.value = 0.52 + 0.48 * breath;
      filter.frequency.value = bodyFilterHz;
      bState.dissolve = dAtt;
      bState.filterHz = bodyFilterHz;
      setListener();

      // Actualización continua del paisaje cósmico (sin clics ni NaN)
      const vol = clamp(finite(prefs.volume, 0.2), 0, 1);
      const soundOn = prefs.sound !== false && vol > 0;
      const cosmicOn = prefs.paisajeCosmico === true && soundOn;
      const sw = sceneCosmicWeight(prefs.scene);
      const duck = isVoiceActive() ? DUCK_LEVEL : 1.0;

      // Sincronización exacta con la curva respiratoria fisiológica en «Respiración estelar»
      const amb = 0.5 + 0.5 * Math.sin(t * 0.24);
      const respRw = (typeof respState !== 'undefined' && respState) ? clamp(finite(respState.alpha, 0), 0, 1) : 0;
      const aurRw = (typeof aurState !== 'undefined' && aurState) ? clamp(finite(aurState.alpha * aurState.breathMix, 0), 0, 1) : 0;
      const nebRw = (typeof nebState !== 'undefined' && nebState) ? clamp(finite(nebState.alpha * nebState.breathMix, 0), 0, 1) : 0;
      const rw = Math.max(respRw, aurRw, nebRw);
      const rb = (typeof respState !== 'undefined' && respState) ? clamp(finite(respState.breath, 0), 0, 1) : amb;

      const holdShim = (typeof respState !== 'undefined' && respState && respState.stage === 'hold') ? Math.sin(t * 0.85) : 0;
      const fAmb = 210 + 140 * amb;
      const fResp = 185 + 355 * rb + 14 * holdShim;
      const fHz = fAmb * (1 - rw) + fResp * rw;

      const gAmb = 0.82 + 0.14 * amb;
      const gResp = 0.62 + 0.38 * rb;
      const bGain = gAmb * (1 - rw) + gResp * rw;

      const bpAmb = 240 + 80 * amb;
      const bpResp = 210 + 220 * rb + 10 * holdShim;
      const bpHz = bpAmb * (1 - rw) + bpResp * rw;

      const panVal = Math.sin(t * 0.11) * 0.65;

      cState.enabled = prefs.paisajeCosmico === true;
      cState.active = cosmicOn;
      cState.sceneWeight = sw;
      cState.duck = duck;
      cState.breath = rw > 0.01 ? rb : amb;
      cState.filterHz = fHz;
      cState.gain = bGain;
      const tAtt = timerAtten();
      const bodyOn = soundOn && !gOn;
      const bodyTarget = bodyOn ? MASTER * vol * tAtt * dAtt : 0;
      bState.target = bodyTarget;
      cState.breezePan = panVal;
      cState.master = cosmicOn ? COSMIC_MASTER * vol * tAtt : 0;

      if (master) smooth(master.gain, bodyTarget, (tAtt < 0.99 || dAtt < 0.99) ? 0.35 : 0.25);
      smooth(cosmicBreathFilter.frequency, fHz, 0.12);
      smooth(cosmicBreathGain.gain, bGain, 0.12);
      smooth(breezeBp.frequency, bpHz, 0.16);
      if (breezePan && breezePan.pan) smooth(breezePan.pan, panVal, 0.2);
      smooth(cosmicSceneGain.gain, sw, 0.85);
      smooth(cosmicDuckGain.gain, duck, duck < 1 ? 0.35 : 0.75);
      smooth(cosmicMaster.gain, cState.master, tAtt < 0.99 ? 0.35 : (cosmicOn ? 0.45 : 0.32));

      // Destellos armónicos cristalinos espaciados (solo cuando el paisaje cósmico está activo y no atenuado por voz ni cierre)
      if (cosmicOn && sw >= 0.7 && duck > 0.5 && tAtt > 0.25 && t >= nextChimeTime) {
        triggerChime(t);
        nextChimeTime = t + 7.5 + ((chimeCount * 2.3) % 5.5);
      }
    } catch (e) {}
  }

  function playClosingBell() {
    const vol = clamp(finite(prefs.volume, 0.2), 0, 1);
    if (prefs.sound === false || vol <= 0) return false;
    if (!started) arm();
    if (!ctx || failed) return false;
    try {
      if (ctx.state === 'suspended') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      const now = ctx.currentTime;
      const peak = clamp(0.08 + 0.14 * vol, 0.05, 0.22);
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(1.0, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, now);
      lp.frequency.exponentialRampToValueAtTime(520, now + 6.5);
      lp.Q.value = 0.55;
      bus.connect(lp);
      lp.connect(ctx.destination);

      // Cuenco armónico cálido binaural (216/217.5 Hz + armónicos 2x, 3x, 4x)
      const partials = [
        { f: 216.0, a: 0.48, dec: 7.4, pan: -0.35 },
        { f: 217.5, a: 0.44, dec: 7.2, pan: 0.35 },
        { f: 432.0, a: 0.20, dec: 5.4, pan: -0.18 },
        { f: 648.6, a: 0.09, dec: 3.9, pan: 0.22 },
        { f: 864.8, a: 0.04, dec: 2.5, pan: 0.0 },
      ];
      const maxDur = 8.4;
      for (const pt of partials) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(pt.f, now);
        const g = ctx.createGain();
        const amp = Math.max(0.0002, peak * pt.a);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(amp, now + 0.18);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18 + pt.dec);
        let dest = bus;
        if (ctx.createStereoPanner) {
          const sp = ctx.createStereoPanner();
          sp.pan.setValueAtTime(pt.pan, now);
          sp.connect(bus);
          dest = sp;
        }
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + maxDur);
      }
      bellState.count++;
      bellState.lastAt = performance.now();
      bellState.playing = true;
      setTimeout(() => {
        bellState.playing = false;
        try { bus.disconnect(); lp.disconnect(); } catch (e) {}
      }, Math.round(maxDur * 1000) + 120);
      return true;
    } catch (e) { return false; }
  }

  return {
    arm, update, playClosingBell,
    get bell() { return { count: bellState.count, lastAt: bellState.lastAt, playing: bellState.playing, partials: bellState.partials }; },
    applyPrefs() { try { applyMute(0.22); } catch (e) {} },
    get started() { return started; },
    get failed() { return failed; },
    get state() { return ctx ? ctx.state : (failed ? 'failed' : 'idle'); },
    get panningModel() { return panner ? panner.panningModel : ''; },
    get filterHz() { return filter ? filter.frequency.value : 0; },
    get breath() { return breathGain ? breathGain.gain.value : 0; },
    get fade() { return fadeGain ? fadeGain.gain.value : 0; },
    get master() { return master ? master.gain.value : 0; },
    get bodyDissolve() { return bState.dissolve; },
    get bodyTarget() { return bState.target; },
    get time() { return lastTime; },
    get pannerPos() {
      return panner && panner.positionX ? [panner.positionX.value, panner.positionY.value, panner.positionZ.value] : null;
    },
    get listenerPos() {
      const L = ctx && ctx.listener;
      return L && L.positionX ? [L.positionX.value, L.positionY.value, L.positionZ.value] : null;
    },
    get cosmic() {
      return {
        enabled: cState.enabled,
        active: cState.active,
        sceneWeight: cState.sceneWeight,
        duck: cState.duck,
        breath: cState.breath,
        filterHz: cState.filterHz,
        gain: cState.gain,
        breezePan: cState.breezePan,
        master: cState.master,
        nodeFilterHz: cosmicBreathFilter ? finite(cosmicBreathFilter.frequency.value, 0) : 0,
        nodeGain: cosmicBreathGain ? finite(cosmicBreathGain.gain.value, 0) : 0,
        nodeSceneGain: cosmicSceneGain ? finite(cosmicSceneGain.gain.value, 0) : 0,
        nodeDuckGain: cosmicDuckGain ? finite(cosmicDuckGain.gain.value, 1) : 1,
        nodeMaster: cosmicMaster ? finite(cosmicMaster.gain.value, 0) : 0,
        rhythm: (typeof respState !== 'undefined' && respState) ? respState.rhythm : prefs.respRitmo,
        stage: (typeof respState !== 'undefined' && respState) ? respState.stage : 'inhale',
        chimes: chimeCount,
        binauralHz: [64.0, 65.6],
      };
    },
  };
})();
function unlockAudio() { try { audio.arm(); } catch (e) {} try { syncAgua(); } catch (e) {} }
/* Sonido de agua de las playas nuevas (Ronda 3): Web Audio con AudioBufferSourceNode en bucle,
   sin el hueco que deja el elemento <audio> al repetir un MP3. Sigue sonido/volumen globales. */
const agua = { ctx: null, gain: null, buffers: {}, loading: {}, src: null, cur: '', vol: 0, want: '' };
function aguaCtx() {
  if (agua.ctx) return agua.ctx;
  try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; agua.ctx = new AC(); agua.gain = agua.ctx.createGain(); agua.gain.gain.value = 0; agua.gain.connect(agua.ctx.destination); } catch (e) { agua.ctx = null; }
  return agua.ctx;
}
function aguaLoad(url) {
  if (agua.buffers[url] || agua.loading[url]) return;
  const ctx = aguaCtx(); if (!ctx) return;
  agua.loading[url] = fetch(url).then((r) => r.arrayBuffer()).then((ab) => new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }))
    .then((buf) => { agua.buffers[url] = buf; agua.loading[url] = null; aguaApply(); })
    .catch(() => { agua.loading[url] = null; });
}
function aguaStop() { if (agua.src) { try { agua.src.stop(); } catch (e) {} try { agua.src.disconnect(); } catch (e) {} agua.src = null; } agua.cur = ''; }
function aguaApply() {
  const ctx = agua.ctx; if (!ctx) return;
  const buf = agua.want ? agua.buffers[agua.want] : null;
  if (agua.want && !buf) { aguaLoad(agua.want); }
  if (buf && agua.cur !== agua.want) {
    aguaStop();
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = 0; s.loopEnd = buf.duration;
    s.connect(agua.gain); s.start(0); agua.src = s; agua.cur = agua.want;
  }
  const target = agua.want && buf ? agua.vol : 0;
  const now = ctx.currentTime;
  try { agua.gain.gain.cancelScheduledValues(now); agua.gain.gain.setTargetAtTime(target, now, target > 0 ? 1.2 : 0.8); } catch (e) { agua.gain.gain.value = target; }
  if (!agua.want && agua.src) { const s = agua.src; setTimeout(() => { if (!agua.want && agua.src === s) aguaStop(); }, 4000); }
}
function syncAgua() {
  const p = (typeof prefs.scene === 'string' && prefs.scene.startsWith('paisaje:')) ? PAISAJES_16K.find((q) => 'paisaje:' + q.slug === prefs.scene) : null;
  agua.want = p && p.agua && prefs.sound ? p.agua : '';
  agua.vol = Math.min(1, 0.25 + (prefs.volume || 0.2) * 1.6) * 0.7;
  if (!agua.want && !agua.ctx) return;
  const ctx = aguaCtx(); if (!ctx) return;
  if (ctx.state === 'suspended') { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); }
  aguaApply();
}
setInterval(() => { try { syncAgua(); } catch (e) {} }, 500);
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });
window.addEventListener('keydown', unlockAudio, { capture: true });

/* ------------------------------------------- temporizador suave de sesión */
const sessionTimer = (() => {
  const FADE_WINDOW = 14;      // últimos 14 s: atenuación progresiva del paisaje sonoro y preludio visual
  const MAX_DIM = 0.72;        // velo sereno (~28 % de brillo residual, nunca destello blanco)
  const veilMat = new THREE.MeshBasicMaterial({
    color: 0x02040a, side: THREE.BackSide, transparent: true, opacity: 0,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const veilMesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), veilMat);
  veilMesh.renderOrder = 40;
  veilMesh.frustumCulled = false;
  veilMesh.visible = false;
  scene.add(veilMesh);
  const _camPos = new THREE.Vector3();

  let minutes = 0;
  let lastMinutes = 10;
  let durationSec = 0;
  let elapsedSec = 0;
  let remainingSec = 0;
  let phase = 'idle';          // 'idle' | 'running' | 'fading' | 'completed'
  let audioAtten = 1;
  let visualDim = 0;
  let targetDim = 0;
  let veilDismissed = false;
  let bellTriggered = false;
  let bellCount = 0;
  let hapticTriggered = false;
  let hapticCount = 0;
  let lastHaptic = null;
  let lastShownSec = -1;

  function formatMMSS(sec) {
    const s = Math.max(0, Math.ceil(Number.isFinite(sec) ? sec : 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function pulseTimerHaptics() {
    let pulsed = false;
    try {
      const sess = renderer.xr && renderer.xr.getSession && renderer.xr.getSession();
      if (!sess || !sess.inputSources) return false;
      for (const src of sess.inputSources) {
        const gp = src && src.gamepad;
        if (!gp) continue;
        const ha = gp.hapticActuators && gp.hapticActuators[0];
        if (ha && typeof ha.pulse === 'function') {
          ha.pulse(0.14, 120);
          pulsed = true;
        } else if (gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
          gp.vibrationActuator.playEffect('dual-rumble', { duration: 120, weakMagnitude: 0.14, strongMagnitude: 0.08 });
          pulsed = true;
        }
      }
      if (pulsed) {
        hapticCount++;
        lastHaptic = { intensity: 0.14, duration: 120, at: performance.now() };
        setTimeout(() => {
          try {
            const s2 = renderer.xr && renderer.xr.getSession && renderer.xr.getSession();
            if (!s2 || !s2.inputSources) return;
            for (const src of s2.inputSources) {
              const ha = src && src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0];
              if (ha && typeof ha.pulse === 'function') ha.pulse(0.07, 80);
            }
          } catch (e) {}
        }, 380);
      }
    } catch (e) {}
    return pulsed;
  }

  function notify() {
    if (typeof ui !== 'undefined' && ui && ui.sync) ui.sync();
    if (typeof vrMenu !== 'undefined' && vrMenu && vrMenu.dirty) vrMenu.dirty();
  }

  function cancel() {
    minutes = 0;
    durationSec = 0;
    elapsedSec = 0;
    remainingSec = 0;
    phase = 'idle';
    finalDissolveHold = false;
    targetDim = 0;
    veilDismissed = false;
    bellTriggered = false;
    hapticTriggered = false;
    lastShownSec = -1;
    clearActivePreset();
    audio.applyPrefs();
    notify();
  }

  function start(mins, opts) {
    const m = Math.max(0, Number(mins) || 0);
    const customSec = opts && Number(opts.seconds) > 0 ? Number(opts.seconds) : 0;
    if (m <= 0 && customSec <= 0) { cancel(); return; }
    minutes = m > 0 ? m : Math.max(1, Math.round(customSec / 60));
    lastMinutes = minutes;
    durationSec = customSec > 0 ? customSec : minutes * 60;
    elapsedSec = 0;
    remainingSec = durationSec;
    phase = 'running';
    finalDissolveHold = false;
    audioAtten = 1;
    targetDim = 0;
    veilDismissed = false;
    bellTriggered = false;
    hapticTriggered = false;
    lastShownSec = Math.ceil(remainingSec);
    unlockAudio();
    audio.applyPrefs();
    notify();
  }

  function restart() {
    start(lastMinutes > 0 ? lastMinutes : 5);
  }

  function liftVeil() {
    if (phase === 'completed' && !veilDismissed) {
      veilDismissed = true;
      targetDim = 0;
    }
  }

  function dismissCompletion() {
    if (phase !== 'completed') return;
    minutes = 0;
    durationSec = 0;
    elapsedSec = 0;
    remainingSec = 0;
    phase = 'idle';
    finalDissolveHold = false;
    veilDismissed = true;
    targetDim = 0;
    lastShownSec = -1;
    clearActivePreset();
    audio.applyPrefs();
    notify();
  }

  function update(dt) {
    const d = Math.max(0, Math.min(Number.isFinite(dt) ? dt : 0, 0.25));
    if (phase === 'running' || phase === 'fading') {
      elapsedSec += d;
      remainingSec = Math.max(0, durationSec - elapsedSec);
      const fw = Math.min(FADE_WINDOW, durationSec * 0.45);
      if (remainingSec <= 0) {
        remainingSec = 0;
        phase = 'completed';
        finalDissolveHold = !!prefs.finalDissolve;
        audioAtten = 0;
        targetDim = veilDismissed ? 0 : MAX_DIM;
        if (!bellTriggered) {
          bellTriggered = true;
          if (audio.playClosingBell()) bellCount++;
        }
        if (!hapticTriggered) {
          hapticTriggered = true;
          pulseTimerHaptics();
        }
        audio.applyPrefs();
        notify();
      } else if (remainingSec <= fw) {
        phase = 'fading';
        const u = clamp(remainingSec / Math.max(0.001, fw), 0, 1);
        audioAtten = 0.5 - 0.5 * Math.cos(Math.PI * u);
        const vu = clamp(1 - remainingSec / Math.max(0.001, fw * 0.6), 0, 1);
        targetDim = 0.22 * (vu * vu * (3 - 2 * vu));
      } else {
        phase = 'running';
        audioAtten = 1;
        targetDim = 0;
      }
      const shown = Math.ceil(remainingSec);
      if (shown !== lastShownSec) {
        lastShownSec = shown;
        if (typeof vrMenu !== 'undefined' && vrMenu && vrMenu.isOpen) vrMenu.dirty();
      }
    } else if (phase === 'idle') {
      audioAtten += (1 - audioAtten) * (1 - Math.exp(-d / 0.75));
      if (Math.abs(1 - audioAtten) < 0.002) audioAtten = 1;
      targetDim = 0;
    } else if (phase === 'completed') {
      audioAtten = 0;
      targetDim = veilDismissed ? 0 : MAX_DIM;
    }

    const dimTau = targetDim > visualDim ? 1.8 : 0.45;
    visualDim += (targetDim - visualDim) * (1 - Math.exp(-d / dimTau));
    if (visualDim < 0.0015 && targetDim === 0) visualDim = 0;
    veilMat.opacity = clamp(visualDim, 0, MAX_DIM);
    veilMesh.visible = visualDim > 0.002;
    if (veilMesh.visible) {
      camera.getWorldPosition(_camPos);
      veilMesh.position.copy(_camPos);
    }
  }

  return {
    start, cancel, restart, liftVeil, dismissCompletion, update, pulseTimerHaptics,
    get minutes() { return minutes; },
    get lastMinutes() { return lastMinutes; },
    get durationSec() { return durationSec; },
    get elapsedSec() { return elapsedSec; },
    get remainingSec() { return remainingSec; },
    get phase() { return phase; },
    get audioAtten() { return audioAtten; },
    get visualDim() { return visualDim; },
    get veilVisible() { return veilMesh.visible; },
    get bellTriggered() { return bellTriggered; },
    get bellCount() { return bellCount; },
    get hapticTriggered() { return hapticTriggered; },
    get hapticCount() { return hapticCount; },
    get lastHaptic() { return lastHaptic; },
    get formatted() { return formatMMSS(remainingSec); },
    get state() {
      return {
        minutes, lastMinutes, durationSec, elapsedSec, remainingSec, phase,
        audioAtten, visualDim, veilVisible: veilMesh.visible,
        bellTriggered, bellCount, hapticTriggered, hapticCount, lastHaptic,
        formatted: formatMMSS(remainingSec),
      };
    },
  };
})();
function setSessionTimer(mins, opts) { sessionTimer.start(mins, opts); }
function saveFavoritePreset() {
  const snap = sanitizeFavorite({
    scene: prefs.scene,
    presencia: typeof bodyPresence !== 'undefined' && bodyPresence ? bodyPresence.mode : 'plena',
    respRitmo: prefs.respRitmo,
    respHaptica: prefs.respHaptica,
    auroraResp: prefs.auroraResp,
    nebulosaResp: !!prefs.nebulosaResp,
    cosmicSpeed: prefs.cosmicSpeed,
    finalDissolve: !!prefs.finalDissolve,
    paisajeCosmico: prefs.paisajeCosmico,
    sound: prefs.sound,
    brightness: prefs.brightness,
    density: prefs.density,
    volume: prefs.volume,
    timer: (typeof sessionTimer !== 'undefined' && sessionTimer && sessionTimer.phase !== 'idle') ? sessionTimer.minutes : 0,
    savedAt: new Date().toISOString(),
  });
  if (!snap) return null;
  favoritePreset = snap;
  try { localStorage.setItem(FAV_STORE, JSON.stringify(snap)); } catch (e) {}
  activePreset = FAVORITE_PRESET_ID;
  favSavedUntil = performance.now() + 2200;
  if (_favFlashTimer) clearTimeout(_favFlashTimer);
  _favFlashTimer = setTimeout(() => {
    _favFlashTimer = null;
    if (typeof syncPresetsUI === 'function') syncPresetsUI();
    if (typeof vrMenu !== 'undefined' && vrMenu && vrMenu.dirty) vrMenu.dirty();
  }, 2300);
  if (typeof syncPresetsUI === 'function') syncPresetsUI();
  if (typeof vrMenu !== 'undefined' && vrMenu && vrMenu.dirty) vrMenu.dirty();
  return snap;
}
function clearFavoritePreset() {
  favoritePreset = null;
  favSavedUntil = 0;
  if (_favFlashTimer) { clearTimeout(_favFlashTimer); _favFlashTimer = null; }
  try { localStorage.removeItem(FAV_STORE); } catch (e) {}
  if (activePreset === FAVORITE_PRESET_ID) activePreset = null;
  if (typeof syncPresetsUI === 'function') syncPresetsUI();
  if (typeof vrMenu !== 'undefined' && vrMenu && vrMenu.dirty) vrMenu.dirty();
  return true;
}
function applySessionPreset(id, opts) {
  const p = getPresetDef(id);
  if (!p) return false;
  const fromUrl = !!(opts && opts.fromUrl);
  _applyingPreset = true;
  if (fromUrl) _skipSavePrefs = true;
  try {
    activePreset = p.id;
    if (p.respRitmo) chooseRespRitmo(p.respRitmo);
    if (typeof p.respHaptica === 'boolean') chooseRespHaptica(p.respHaptica);
    if (typeof p.auroraResp === 'boolean') chooseAuroraResp(p.auroraResp);
    if (p.id === FAVORITE_PRESET_ID || typeof p.nebulosaResp === 'boolean') chooseNebulosaResp(p.nebulosaResp === true);
    if (p.id === FAVORITE_PRESET_ID || COSMIC_SPEED_IDS.includes(p.cosmicSpeed)) chooseCosmicSpeed(COSMIC_SPEED_IDS.includes(p.cosmicSpeed) ? p.cosmicSpeed : 'suave', fromUrl);
    chooseFinalDissolve(p.finalDissolve === true);
    chooseScene(p.scene);
    setBodyPresence(p.presencia, fromUrl);
    if (typeof p.brightness === 'number') {
      prefs.brightness = Math.round(Math.min(BRIGHTNESS_MAX, Math.max(BRIGHTNESS_MIN, p.brightness)) * 100) / 100;
    }
    if (typeof p.density === 'number') {
      prefs.density = Math.round(Math.min(DENSITY_MAX, Math.max(DENSITY_MIN, p.density)) * 100) / 100;
    }
    if (typeof p.volume === 'number') {
      prefs.volume = Math.round(Math.min(VOLUME_MAX, Math.max(VOLUME_MIN, p.volume)) * 100) / 100;
    }
    prefs.paisajeCosmico = !!p.paisajeCosmico;
    if (typeof p.sound === 'boolean') {
      prefs.sound = prefs.paisajeCosmico ? true : p.sound;
    } else if (prefs.paisajeCosmico && !prefs.sound) {
      prefs.sound = true;
    }
    if (!fromUrl) {
      if (prefs.sound || prefs.paisajeCosmico) unlockAudio();
      savePrefs();
    }
    audio.applyPrefs();
    setSessionTimer(p.timer > 0 ? p.timer : 0);
  } finally {
    _applyingPreset = false;
    _skipSavePrefs = false;
  }
  if (typeof ui !== 'undefined' && ui && ui.sync) ui.sync();
  if (typeof syncPresetsUI === 'function') syncPresetsUI();
  if (typeof vrMenu !== 'undefined' && vrMenu && vrMenu.dirty) vrMenu.dirty();
  return true;
}


/* ------------------------------------------------- elecciones (menú VR y 2D) */
function chooseMode(mode) { ui.applyMode(String(mode)); }
function chooseScene(id) { if (!SCENES.includes(id)) return; clearActivePreset(); if (typeof sessionTimer !== 'undefined' && sessionTimer.phase === 'completed') sessionTimer.dismissCompletion(); prefs.scene = id; if (id === 'abierto') abierto.reset(); if (id === 'atravesar' && typeof atr !== 'undefined' && atr.reset) atr.reset(); if (isOri(id)) { ori.reset(); prefs.oriLast = id; } if (isCos(id)) prefs.cosLast = id; savePrefs(); ui.sync(); vrMenu.dirty(); audio.applyPrefs(); }
function chooseSound(on) { prefs.sound = !!on; unlockAudio(); audio.applyPrefs(); savePrefs(); ui.sync(); vrMenu.dirty(); }
function setBrightness(v) {
  const n = Number.isFinite(+v) ? +v : 1;
  prefs.brightness = Math.round(Math.min(BRIGHTNESS_MAX, Math.max(BRIGHTNESS_MIN, n)) * 100) / 100;
  savePrefs(); ui.sync(); vrMenu.dirty();
  return prefs.brightness;
}
function nudgeBrightness(delta) {
  return setBrightness((Number.isFinite(prefs.brightness) ? prefs.brightness : 1) + (+delta || 0));
}
function setDensity(v) {
  const n = Number.isFinite(+v) ? +v : 1;
  prefs.density = Math.round(Math.min(DENSITY_MAX, Math.max(DENSITY_MIN, n)) * 100) / 100;
  savePrefs(); ui.sync(); vrMenu.dirty();
  return prefs.density;
}
function nudgeDensity(delta) {
  return setDensity((Number.isFinite(prefs.density) ? prefs.density : 1) + (+delta || 0));
}
function setVolume(v) {
  const n = Number.isFinite(+v) ? +v : 0.2;
  prefs.volume = Math.round(Math.min(VOLUME_MAX, Math.max(VOLUME_MIN, n)) * 100) / 100;
  if (prefs.volume > 0 && !prefs.sound) prefs.sound = true;
  unlockAudio(); audio.applyPrefs(); savePrefs(); ui.sync(); vrMenu.dirty();
  return prefs.volume;
}
function nudgeVolume(delta) {
  const cur = prefs.sound ? (Number.isFinite(prefs.volume) ? prefs.volume : 0.2) : 0;
  const d = +delta || 0;
  if (d > 0 && !prefs.sound) {
    prefs.sound = true;
    const base = prefs.volume > 0.001 ? prefs.volume : 0;
    return setVolume(base + d);
  }
  return setVolume(cur + d);
}
function choosePaisaje(on) { prefs.paisajeCosmico = !!on; if (prefs.paisajeCosmico && !prefs.sound) prefs.sound = true; const ap = activePreset ? getPresetDef(activePreset) : null; if (ap && !!ap.paisajeCosmico !== prefs.paisajeCosmico) clearActivePreset(); unlockAudio(); audio.applyPrefs(); savePrefs(); ui.sync(); vrMenu.dirty(); }
function chooseRespRitmo(id) {
  if (!RESP_RHYTHM_IDS.includes(id)) return;
  const prev = prefs.respRitmo;
  prefs.respRitmo = id;
  if (typeof respState !== 'undefined' && respState) {
    if (prev !== id) {
      respState._fromBreath = respState.breath;
      respState._transBlend = 1;
      respState.phase = respRemapPhase(respState.phase, prev, id);
    }
    respState.rhythm = id;
    respState.period = RESP_RHYTHMS[id].period;
    const ev = respEval(respState.phase, id);
    respState.stage = ev.stage;
    respState._prevStage = ev.stage;
  }
  const ap = activePreset ? getPresetDef(activePreset) : null;
  if (ap && ap.respRitmo && ap.respRitmo !== id) clearActivePreset();
  savePrefs(); ui.sync(); vrMenu.dirty();
}
function chooseRespHaptica(on) {
  prefs.respHaptica = !!on;
  if (typeof respState !== 'undefined' && respState) respState.hapticsEnabled = prefs.respHaptica;
  savePrefs(); ui.sync(); vrMenu.dirty();
}
function chooseAuroraResp(on) {
  prefs.auroraResp = !!on;
  const ap = activePreset ? getPresetDef(activePreset) : null;
  if (ap && typeof ap.auroraResp === 'boolean' && ap.auroraResp !== prefs.auroraResp) clearActivePreset();
  savePrefs(); ui.sync(); vrMenu.dirty();
}
function chooseNebulosaResp(on) {
  prefs.nebulosaResp = !!on;
  const ap = activePreset ? getPresetDef(activePreset) : null;
  if (ap && typeof ap.nebulosaResp === 'boolean' && ap.nebulosaResp !== prefs.nebulosaResp) clearActivePreset();
  savePrefs(); ui.sync(); vrMenu.dirty();
}
function chooseCosmicSpeed(id, snap) {
  const key = String(id || '').trim().toLowerCase();
  if (!COSMIC_SPEED_IDS.includes(key)) return prefs.cosmicSpeed;
  prefs.cosmicSpeed = key;
  if (!snap && typeof finalDissolveHold !== 'undefined' && finalDissolveHold && typeof sessionTimer !== 'undefined' && sessionTimer.phase === 'completed') {
    finalDissolveHold = false;
  }
  const base = COSMIC_SPEEDS[key].mult;
  const dMul = cosmicDriftDissolveMul();
  cosmicDrift.baseTarget = base;
  cosmicDrift.dissolveMul = dMul;
  cosmicDrift.target = base * dMul;
  if (snap) cosmicDrift.speed = cosmicDrift.target;
  clearActivePreset();
  savePrefs();
  if (typeof ui !== 'undefined' && ui && ui.sync) ui.sync();
  if (typeof vrMenu !== 'undefined' && vrMenu && vrMenu.dirty) vrMenu.dirty();
  return prefs.cosmicSpeed;
}
function chooseMembrana(on) { prefs.membrana = !!on; savePrefs(); ui.sync(); vrMenu.dirty(); }
function chooseFrases(on) { prefs.frasesOn = !!on; savePrefs(); ui.sync(); vrMenu.dirty(); }
function chooseManos(on) { prefs.manosDeshacer = !!on; if (on && typeof md !== 'undefined') md.t = 0; savePrefs(); ui.sync(); vrMenu.dirty(); }
function chooseGuia(id) {
  if (id !== 'sanacion' && id !== 'reloj' && id !== 'cosmico') return;
  const was = prefs.guia;
  prefs.guia = id;
  if (was !== id) {
    guided.pauseIfRunning();
    loadGuion(id === 'cosmico' ? GUION_COSICO : id === 'reloj' ? GUION_RELOJ : GUION_SANACION);
    try { guiaAud.pause(); guiaAud.removeAttribute('src'); } catch (e) {}
  }
  savePrefs(); ui.sync(); vrMenu.dirty();
}
function chooseAtravesarVar(v) { if (v !== 'plaza' && v !== 'naturaleza') return; prefs.atravesarVar = v; if (prefs.scene !== 'atravesar') chooseScene('atravesar'); else { if (typeof atr !== 'undefined' && atr.reset) atr.reset(); savePrefs(); ui.sync(); vrMenu.dirty(); } }
function chooseColor(id) { if (!COLOR_IDS.includes(id)) return; prefs.color = id; savePrefs(); ui.sync(); vrMenu.dirty(); }
function chooseMeditation(id) {
  if (id !== 'personalizada' && id !== 'guiada') return;
  const was = gOn;
  prefs.meditation = id; gOn = id === 'guiada';
  if (was && !gOn) guided.pauseIfRunning();
  if (!was && gOn) { guided.rev++; }
  if (!gOn && prefs.mode !== 'auto') setState(parseInt(prefs.mode, 10));
  savePrefs(); ui.sync(); vrMenu.dirty(); vrMenu.setTab(gOn ? 'guia' : 'espacio'); audio.applyPrefs();
}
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

  // lector discreto de tiempo (junto al orbe): visible cuando el orbe lo está
  const tc = document.createElement('canvas'); tc.width = 256; tc.height = 64;
  const tg = tc.getContext('2d'); const ttex = new THREE.CanvasTexture(tc); ttex.colorSpace = THREE.SRGBColorSpace;
  const tspr = new THREE.Sprite(new THREE.SpriteMaterial({ map: ttex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
  tspr.scale.set(0.16, 0.04, 1); tspr.renderOrder = 56; tspr.visible = false; scene.add(tspr);
  let tLabel = '', lastSec = -1, lastRev = -1;
  function drawTime() {
    const l = (guided.state === 'pause' ? '‖ ' : guided.state === 'end' ? '· ' : '') + mmss(guided.t);
    if (l === tLabel) return; tLabel = l;
    tg.clearRect(0, 0, 256, 64); tg.font = '600 40px system-ui, sans-serif'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
    tg.fillStyle = 'rgba(0,0,0,0.35)'; tg.fillText(l, 129, 34); tg.fillStyle = 'rgba(255,255,255,0.92)'; tg.fillText(l, 128, 32);
    ttex.needsUpdate = true;
  }
  let open = false, tab = gOn ? 'guia' : 'espacio', btns = [], need = true, fade = 0, idle = 0, wasP = false, t0 = 0, orbA = 0, orbHot = 0, palmOn = false, orbHold = 0, lastToggleMs = 0, lastPressMs = 0, lastPressIdx = -1;
  let hover = [-1, -1], prevHover = '';
  const pokeZ = [1, 1], pokeDwell = [0, 0], pokeArmed = [true, true], panelCd = [0, 0], prevBtn = {};
  const orbPos = new THREE.Vector3(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), _h = new THREE.Vector3(), _l = new THREE.Vector3(), _tip = new THREE.Vector3();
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
    if (o.sub) {
      text(label, tx, y + h * 0.36, (o.fs ? '600 ' + o.fs + 'px' : '600 16px') + ' system-ui, -apple-system, sans-serif', o.disabled ? 'rgba(230,238,255,0.4)' : '#eef3ff', 'center');
      text(o.sub, tx, y + h * 0.72, '500 ' + (o.subFs || 12) + 'px system-ui, -apple-system, sans-serif', o.sel ? 'rgba(235,245,255,0.88)' : 'rgba(195,212,248,0.68)', 'center');
    } else {
      text(label, tx, y + h / 2 + 1, (o.fs ? '600 ' + o.fs + 'px' : o.small ? '500 23px' : '600 28px') + ' system-ui, -apple-system, sans-serif', o.disabled ? 'rgba(230,238,255,0.4)' : '#eef3ff', 'center');
    }
    if (o.icon) icon(o.icon, x + 54, y + h / 2);
    return i;
  }
  function icon(kind, cx, cy) {
    const r = 24; g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
    if (kind === 'negro') { g.fillStyle = '#000'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
    else if (kind === 'universo') { g.fillStyle = '#050818'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); g.fillStyle = '#fff';
      for (const [a, b, z] of [[-12, -8, 2.2], [8, -14, 1.6], [14, 6, 2], [-6, 10, 1.5], [0, 0, 1.2], [-16, 4, 1.2]]) { g.beginPath(); g.arc(cx + a, cy + b, z, 0, 7); g.fill(); } }
    else if (kind === 'espacio-profundo') {
      g.fillStyle = '#02040d'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      const gr = g.createLinearGradient(cx - r, cy + r, cx + r, cy - r); gr.addColorStop(0, 'rgba(30,50,110,0)'); gr.addColorStop(0.5, 'rgba(70,95,175,0.28)'); gr.addColorStop(1, 'rgba(30,50,110,0)');
      g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      for (const [a, b, z, c] of [[-13, -7, 1.5, '#cfe0ff'], [9, -12, 1.3, '#fff6e6'], [13, 5, 1.7, '#ffffff'], [-5, 11, 1.1, '#bdd6ff'], [2, -1, 2.0, '#ffffff'], [-15, 6, 0.9, '#ffdcb8'], [6, 12, 0.9, '#dce8ff'], [-2, -14, 1.0, '#ffffff']]) {
        g.fillStyle = c; g.beginPath(); g.arc(cx + a, cy + b, z, 0, 7); g.fill();
      }
    }
    else if (kind === 'expansion') {
      g.fillStyle = '#05061a'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      g.fillStyle = 'rgba(160,140,220,0.35)'; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill();
      g.fillStyle = '#e8eeff';
      for (const [a, b, z] of [[-6, -5, 1.3], [7, -8, 1.1], [11, 3, 1.4], [-10, 8, 1.15], [0, 12, 1.0], [14, -4, 0.9], [-14, -2, 1.0], [4, 6, 1.2]]) {
        g.beginPath(); g.arc(cx + a, cy + b, z, 0, 7); g.fill();
      }
    }
    else if (kind === 'abierto') {
      const gr = g.createLinearGradient(cx - r, cy + r, cx + r, cy - r); gr.addColorStop(0, '#1a241c'); gr.addColorStop(1, '#6d7c82');
      g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      g.fillStyle = '#0e1a12';
      g.beginPath(); g.moveTo(cx - 14, cy + 10); g.lineTo(cx - 8, cy - 8); g.lineTo(cx - 2, cy + 10); g.fill();
      g.beginPath(); g.moveTo(cx + 2, cy + 12); g.lineTo(cx + 9, cy - 6); g.lineTo(cx + 15, cy + 12); g.fill();
    }
    else if (kind === 'atravesar') {
      const gr = g.createLinearGradient(cx - r, cy + r, cx + r, cy - r); gr.addColorStop(0, '#2a2030'); gr.addColorStop(1, '#9bb6ff');
      g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      g.fillStyle = 'rgba(255,255,255,0.7)';
      for (const [a, b, z] of [[-8, 4, 2], [0, -2, 2.4], [8, 6, 1.8]]) { g.beginPath(); g.arc(cx + a, cy + b, z, 0, 7); g.fill(); }
    }
    else if (kind === 'orilla') {
      const gr = g.createLinearGradient(cx, cy - r, cx, cy + r); gr.addColorStop(0, '#2a3a66'); gr.addColorStop(0.5, '#2f7fa0'); gr.addColorStop(1, '#0b2a52');
      g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      g.fillStyle = '#b79c78'; g.beginPath(); g.moveTo(cx - r, cy + 14); g.quadraticCurveTo(cx, cy + 6, cx + r, cy + 15); g.lineTo(cx + r, cy + r); g.lineTo(cx - r, cy + r); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - 18, cy + 4); g.quadraticCurveTo(cx, cy - 2, cx + 18, cy + 4); g.stroke();
    }
    else if (kind === 'llega') {
      g.fillStyle = '#050818'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      g.fillStyle = '#e8eeff';
      const rays = [[0, 14, 2.4], [-8, 8, 1.7], [9, 9, 1.8], [-4, 2, 1.2], [5, 3, 1.1], [0, -4, 0.8], [-11, -2, 0.9], [12, -1, 0.85]];
      for (const [a, b, z] of rays) { g.beginPath(); g.arc(cx + a, cy + b - 2, z, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(220,230,255,0.45)'; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(cx, cy + 16); g.lineTo(cx, cy + 4); g.moveTo(cx - 7, cy + 12); g.lineTo(cx - 3, cy + 4); g.moveTo(cx + 7, cy + 12); g.lineTo(cx + 3, cy + 4); g.stroke();
    }
    else if (kind === 'cosmos') {
      g.fillStyle = '#03040c'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      g.fillStyle = '#fff'; for (const [a, b, z] of [[-14, -12, 1.1], [12, -15, 0.9], [15, 10, 1.0], [-16, 12, 0.8]]) { g.beginPath(); g.arc(cx + a, cy + b, z, 0, 7); g.fill(); }
      const gr = g.createRadialGradient(cx - 4, cy - 4, 1, cx, cy, 10); gr.addColorStop(0, '#9cc8ff'); gr.addColorStop(0.6, '#2b62b8'); gr.addColorStop(1, '#0a1838');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,210,150,0.8)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(cx, cy, 17, 5, -0.35, 0, 7); g.stroke();
    }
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
    button(36, 52, 300, 50, 'Meditación personalizada', { sel: !gOn, small: true, fs: 20, act: () => chooseMeditation('personalizada') });
    button(346, 52, 394, 50, 'Guiada · Espacio de sanación', { sel: gOn, small: true, fs: 20, act: () => chooseMeditation('guiada') });
    button(752, 48, 58, 58, '×', { act: () => close() });
    if (gOn && tab === 'energia') tab = 'guia';
    if (!gOn && tab === 'guia') tab = 'espacio';
    const sesLabel = sessionTimer.phase === 'running' || sessionTimer.phase === 'fading'
      ? ('Sesión · ' + sessionTimer.formatted)
      : sessionTimer.phase === 'completed' ? '✓ Sesión' : 'Sesión';
    if (gOn) {
      button(36, 122, 144, 54, 'Guía', { sel: tab === 'guia', fs: 18, act: () => { tab = 'guia'; need = true; } });
      button(187, 122, 144, 54, 'Espacio', { sel: tab === 'espacio', fs: 18, act: () => { tab = 'espacio'; need = true; } });
      button(338, 122, 144, 54, 'Paisajes 16K', { sel: tab === 'paisajes', fs: 16, act: () => { tab = 'paisajes'; need = true; } });
      button(489, 122, 144, 54, 'Vídeos', { sel: tab === 'videos', fs: 18, act: () => { tab = 'videos'; need = true; } });
      button(640, 122, 144, 54, sesLabel, { sel: tab === 'sesion', fs: 16, act: () => { tab = 'sesion'; need = true; } });
    } else {
      button(36, 122, 144, 54, 'Espacio', { sel: tab === 'espacio', fs: 18, act: () => { tab = 'espacio'; need = true; } });
      button(187, 122, 144, 54, 'Energía', { sel: tab === 'energia', fs: 18, act: () => { tab = 'energia'; need = true; } });
      button(338, 122, 144, 54, 'Paisajes 16K', { sel: tab === 'paisajes', fs: 16, act: () => { tab = 'paisajes'; need = true; } });
      button(489, 122, 144, 54, 'Vídeos', { sel: tab === 'videos', fs: 18, act: () => { tab = 'videos'; need = true; } });
      button(640, 122, 144, 54, sesLabel, { sel: tab === 'sesion', fs: 16, act: () => { tab = 'sesion'; need = true; } });
    }
    if (tab === 'guia') {
      const st = guided.state;
      button(36, 196, 372, 58, 'Espacio de sanación · voz', { sel: prefs.guia === 'sanacion', small: true, fs: 18, act: () => chooseGuia('sanacion') });
      button(416, 196, 368, 58, 'Viaje cósmico · voz', { sel: prefs.guia === 'cosmico', small: true, fs: 18, act: () => chooseGuia('cosmico') });
      button(36, 260, 748, 48, 'Versión anterior · tu audio', { sel: prefs.guia === 'reloj', small: true, fs: 18, act: () => chooseGuia('reloj') });
      if (st === 'idle') {
        button(36, 328, 748, 150, 'Empieza', { fs: 64, act: () => { guided.start(); close(); } });
        const hint = prefs.guia === 'reloj'
          ? 'Púlsalo a la vez que empiezas tu audio. Los efectos siguen el reloj.'
          : 'Suena la guía (voz original). Puedes ajustar luego ±5 s.';
        text(hint, W / 2, 512, '500 20px system-ui, sans-serif', 'rgba(210,222,255,0.6)', 'center');
      } else {
        text(mmss(guided.t), W / 2, 348, '700 72px system-ui, sans-serif', st === 'run' ? '#ffffff' : 'rgba(255,255,255,0.65)', 'center');
        text('de ' + mmss(GD) + (st === 'pause' ? '  ·  en pausa' : st === 'end' ? '  ·  terminado' : '') + '  ·  ' + phaseLabel(guided.t), W / 2, 400, '500 20px system-ui, sans-serif', 'rgba(210,222,255,0.7)', 'center');
        rr(36, 414, 748, 8, 4); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill();
        rr(36, 414, Math.max(10, 748 * guided.t / GD), 8, 4); g.fillStyle = 'rgba(190,215,255,0.85)'; g.fill();
        button(36, 432, 180, 64, '−5 s', { act: () => guided.nudge(-5) });
        button(224, 432, 372, 64, st === 'run' ? 'Pausa' : st === 'end' ? 'Otra vez' : 'Seguir', { sel: st === 'run', act: () => guided.toggle() });
        button(604, 432, 180, 64, '+5 s', { act: () => guided.nudge(5) });
        button(36, 504, 748, 52, 'Reiniciar desde 0:00', { small: true, act: () => guided.restart() });
      }
    } else if (tab === 'espacio') {
      const six = ['negro', 'universo', 'blanco', 'tonos', 'expansion', 'abierto'];
      six.forEach((id, k) => {
        const x = 36 + (k % 3) * 256, y = 186 + Math.floor(k / 3) * 62;
        button(x, y, 248, 56, SCENE_NAMES[id], { sel: prefs.scene === id, small: true, fs: 16, icon: id, act: () => chooseScene(id) });
      });
      button(36, 314, 184, 50, 'Atravesar lugar', { sel: prefs.scene === 'atravesar', small: true, fs: 14, icon: 'atravesar', act: () => chooseScene('atravesar') });
      button(224, 314, 184, 50, 'Orilla', { sel: isOri(prefs.scene), small: true, fs: 16, icon: 'orilla', act: () => chooseScene(isOri(prefs.oriLast) ? prefs.oriLast : 'orilla') });
      button(412, 314, 184, 50, 'Playa 16K', { sel: prefs.scene === 'playa-16k', small: true, fs: 15, icon: 'orilla', act: () => chooseScene('playa-16k') });
      button(600, 314, 184, 50, 'Cosmos', { sel: isCos(prefs.scene), small: true, fs: 16, act: () => chooseScene(isCos(prefs.cosLast) ? prefs.cosLast : 'cosmos-real') });
      [['espacio-profundo', 'Espacio profundo'], ['respiracion-estelar', 'Resp. estelar'], ['horizonte-nocturno', 'Horizonte'], ['aurora-cosmica', 'Aurora cósmica'], ['nebulosa-lejana', 'Nebulosa lejana'], ['llega', 'Universo llega']].forEach(([id, lb], k) => {
        button(36 + k * 125, 370, 120, 50, lb, { sel: prefs.scene === id, small: true, fs: 13, act: () => chooseScene(id) });
      });
      let yb = 428;
      if (prefs.scene === 'atravesar') {
        button(36, 428, 376, 46, 'Plaza', { sel: prefs.atravesarVar === 'plaza', small: true, act: () => chooseAtravesarVar('plaza') });
        button(416, 428, 368, 46, 'Naturaleza', { sel: prefs.atravesarVar === 'naturaleza', small: true, act: () => chooseAtravesarVar('naturaleza') });
        yb = 480;
      } else if (isOri(prefs.scene)) {
        button(36, 428, 244, 46, 'Partículas', { sel: prefs.scene === 'orilla', small: true, fs: 18, act: () => chooseScene('orilla') });
        button(288, 428, 244, 46, 'Realista (HDRI)', { sel: prefs.scene === 'orilla-real', small: true, fs: 18, act: () => chooseScene('orilla-real') });
        button(540, 428, 244, 46, 'Rayos (exp.)', { sel: prefs.scene === 'orilla-rt', small: true, fs: 18, act: () => chooseScene('orilla-rt') });
        yb = 480;
      } else if (isCos(prefs.scene)) {
        button(36, 428, 376, 46, 'Fotos reales (NASA)', { sel: prefs.scene === 'cosmos-real', small: true, fs: 18, act: () => chooseScene('cosmos-real') });
        button(416, 428, 368, 46, 'Trazado de rayos (exp.)', { sel: prefs.scene === 'cosmos-rt', small: true, fs: 18, act: () => chooseScene('cosmos-rt') });
        text('Imágenes: NASA · NASA SVS · NASA/ESA Hubble (STScI)', 410, 571, '500 13px system-ui, sans-serif', 'rgba(200,215,255,0.55)', 'center');
        yb = 480;
      } else if (prefs.scene === 'respiracion-estelar') {
        button(36, 426, 181, 40, '4-6 · Relajante', { sel: prefs.respRitmo === '4-6', small: true, fs: 15, act: () => chooseRespRitmo('4-6') });
        button(225, 426, 181, 40, '5-5 · Coherencia', { sel: prefs.respRitmo === '5-5', small: true, fs: 15, act: () => chooseRespRitmo('5-5') });
        button(414, 426, 181, 40, '4-7-8 · Descanso', { sel: prefs.respRitmo === '4-7-8', small: true, fs: 15, act: () => chooseRespRitmo('4-7-8') });
        button(603, 426, 181, 40, (prefs.respHaptica ? '✓ ' : '') + 'Háptica VR', { sel: prefs.respHaptica, small: true, fs: 15, act: () => chooseRespHaptica(!prefs.respHaptica) });
        text('VELOCIDAD CÓSMICA', 38, 496, '600 13px system-ui, sans-serif', 'rgba(200,215,255,0.65)');
        button(225, 472, 181, 38, 'Quieto', { sel: prefs.cosmicSpeed === 'quieto', small: true, fs: 15, act: () => chooseCosmicSpeed('quieto') });
        button(414, 472, 181, 38, 'Lento', { sel: prefs.cosmicSpeed === 'lento', small: true, fs: 15, act: () => chooseCosmicSpeed('lento') });
        button(603, 472, 181, 38, 'Suave', { sel: prefs.cosmicSpeed === 'suave', small: true, fs: 15, act: () => chooseCosmicSpeed('suave') });
        yb = -1;
      } else if (prefs.scene === 'aurora-cosmica') {
        button(36, 426, 181, 40, (prefs.auroraResp ? '✓ ' : '') + 'Respira', { sel: prefs.auroraResp, small: true, fs: 15, act: () => chooseAuroraResp(!prefs.auroraResp) });
        button(225, 426, 181, 40, '4-6 · Relajante', { sel: prefs.auroraResp && prefs.respRitmo === '4-6', small: true, fs: 14, act: () => { if (!prefs.auroraResp) chooseAuroraResp(true); chooseRespRitmo('4-6'); } });
        button(414, 426, 181, 40, '5-5 · Coherencia', { sel: prefs.auroraResp && prefs.respRitmo === '5-5', small: true, fs: 14, act: () => { if (!prefs.auroraResp) chooseAuroraResp(true); chooseRespRitmo('5-5'); } });
        button(603, 426, 181, 40, '4-7-8 · Descanso', { sel: prefs.auroraResp && prefs.respRitmo === '4-7-8', small: true, fs: 14, act: () => { if (!prefs.auroraResp) chooseAuroraResp(true); chooseRespRitmo('4-7-8'); } });
        text('VELOCIDAD CÓSMICA', 38, 496, '600 13px system-ui, sans-serif', 'rgba(200,215,255,0.65)');
        button(225, 472, 181, 38, 'Quieto', { sel: prefs.cosmicSpeed === 'quieto', small: true, fs: 15, act: () => chooseCosmicSpeed('quieto') });
        button(414, 472, 181, 38, 'Lento', { sel: prefs.cosmicSpeed === 'lento', small: true, fs: 15, act: () => chooseCosmicSpeed('lento') });
        button(603, 472, 181, 38, 'Suave', { sel: prefs.cosmicSpeed === 'suave', small: true, fs: 15, act: () => chooseCosmicSpeed('suave') });
        yb = -1;
      } else if (prefs.scene === 'nebulosa-lejana') {
        const denPct = Math.round(prefs.density * 100);
        const denDef = Math.abs(prefs.density - 1) < 0.005;
        const nr = !!prefs.nebulosaResp;
        button(36, 426, 56, 40, '−', { small: true, fs: 18, disabled: prefs.density <= DENSITY_MIN + 0.001, act: () => nudgeDensity(-DENSITY_STEP) });
        button(100, 426, 150, 40, 'Densidad ' + denPct + '%', { sel: !denDef, small: true, fs: 14, act: () => setDensity(1) });
        button(258, 426, 56, 40, '+', { small: true, fs: 18, disabled: prefs.density >= DENSITY_MAX - 0.001, act: () => nudgeDensity(DENSITY_STEP) });
        button(322, 426, 126, 40, (nr ? '✓ ' : '') + 'Respira', { sel: nr, small: true, fs: 15, act: () => chooseNebulosaResp(!nr) });
        button(456, 426, 104, 40, '4-6', { sel: nr && prefs.respRitmo === '4-6', small: true, fs: 15, act: () => { if (!prefs.nebulosaResp) chooseNebulosaResp(true); chooseRespRitmo('4-6'); } });
        button(568, 426, 104, 40, '5-5', { sel: nr && prefs.respRitmo === '5-5', small: true, fs: 15, act: () => { if (!prefs.nebulosaResp) chooseNebulosaResp(true); chooseRespRitmo('5-5'); } });
        button(680, 426, 104, 40, '4-7-8', { sel: nr && prefs.respRitmo === '4-7-8', small: true, fs: 15, act: () => { if (!prefs.nebulosaResp) chooseNebulosaResp(true); chooseRespRitmo('4-7-8'); } });
        text('VELOCIDAD CÓSMICA', 38, 496, '600 13px system-ui, sans-serif', 'rgba(200,215,255,0.65)');
        button(225, 472, 181, 38, 'Quieto', { sel: prefs.cosmicSpeed === 'quieto', small: true, fs: 15, act: () => chooseCosmicSpeed('quieto') });
        button(414, 472, 181, 38, 'Lento', { sel: prefs.cosmicSpeed === 'lento', small: true, fs: 15, act: () => chooseCosmicSpeed('lento') });
        button(603, 472, 181, 38, 'Suave', { sel: prefs.cosmicSpeed === 'suave', small: true, fs: 15, act: () => chooseCosmicSpeed('suave') });
        yb = -1;
      } else if (prefs.scene === 'espacio-profundo' || prefs.scene === 'horizonte-nocturno') {
        const denPct = Math.round(prefs.density * 100);
        const denDef = Math.abs(prefs.density - 1) < 0.005;
        button(36, 428, 56, 46, '−', { small: true, fs: 18, disabled: prefs.density <= DENSITY_MIN + 0.001, act: () => nudgeDensity(-DENSITY_STEP) });
        button(100, 428, 186, 46, 'Densidad ' + denPct + '%', { sel: !denDef, small: true, fs: 14, act: () => setDensity(1) });
        button(294, 428, 56, 46, '+', { small: true, fs: 18, disabled: prefs.density >= DENSITY_MAX - 0.001, act: () => nudgeDensity(DENSITY_STEP) });
        button(366, 428, 134, 46, 'Quieto', { sel: prefs.cosmicSpeed === 'quieto', small: true, fs: 15, act: () => chooseCosmicSpeed('quieto') });
        button(508, 428, 134, 46, 'Lento', { sel: prefs.cosmicSpeed === 'lento', small: true, fs: 15, act: () => chooseCosmicSpeed('lento') });
        button(650, 428, 134, 46, 'Suave', { sel: prefs.cosmicSpeed === 'suave', small: true, fs: 15, act: () => chooseCosmicSpeed('suave') });
        yb = 480;
      }
      const optY = yb < 0 ? 518 : (yb + 22);
      const optH = yb < 0 ? 48 : 60;
      if (yb >= 0) text('OPCIONES · toca para encender o apagar', 38, yb + 8, '600 16px system-ui, sans-serif', 'rgba(200,215,255,0.6)');
      button(36, optY, 181, optH, (prefs.frasesOn ? '✓ ' : '') + 'Frases de luz', { sel: prefs.frasesOn, small: true, fs: 15, act: () => chooseFrases(!prefs.frasesOn) });
      button(225, optY, 181, optH, (prefs.manosDeshacer ? '✓ ' : '') + 'Deshacer manos', { sel: prefs.manosDeshacer, small: true, fs: 14, act: () => chooseManos(!prefs.manosDeshacer) });
      button(414, optY, 181, optH, (prefs.membrana ? '✓ ' : '') + 'La membrana', { sel: prefs.membrana, small: true, fs: 15, act: () => chooseMembrana(!prefs.membrana) });
      button(603, optY, 181, optH, (prefs.paisajeCosmico ? '✓ ' : '') + 'Paisaje cósmico', { sel: prefs.paisajeCosmico, small: true, fs: 14, act: () => choosePaisaje(!prefs.paisajeCosmico) });
    } else if (tab === 'paisajes') {
      const PER_PAGE = 15;
      const pages = Math.max(1, Math.ceil(PAISAJES_16K.length / PER_PAGE));
      if (typeof draw.pPage !== 'number') {
        const activeIdx = PAISAJES_16K.findIndex((p) => prefs.scene === 'paisaje:' + p.slug || (p.slug === 'secluded_beach' && prefs.scene === 'playa-16k'));
        draw.pPage = activeIdx >= 0 ? Math.floor(activeIdx / PER_PAGE) : 0;
      }
      draw.pPage = Math.max(0, Math.min(pages - 1, draw.pPage));
      const slice = PAISAJES_16K.slice(draw.pPage * PER_PAGE, (draw.pPage + 1) * PER_PAGE);
      slice.forEach((p, k) => {
        const col = k % 3, row = Math.floor(k / 3);
        const x = 36 + col * 252, y = 186 + row * 54;
        const active = prefs.scene === 'paisaje:' + p.slug || (p.slug === 'secluded_beach' && prefs.scene === 'playa-16k');
        button(x, y, 244, 48, (active ? '✓ ' : '') + p.name, { sel: active, small: true, fs: 15, act: () => chooseScene('paisaje:' + p.slug) });
      });
      const p16St = realismo && realismo.p16;
      const stLabel = (p16St && p16St.activeSlug)
        ? (p16St.hi ? ('Activo: ' + p16St.activeName + ' · 16K listo') : ('Cargando ' + p16St.activeName + ' en 16K…'))
        : PAISAJES_16K.length + ' paisajes soleados en 16K reales (foto 360° pura)';
      text(stLabel, 38, 484, '600 15px system-ui, sans-serif', 'rgba(220,235,255,0.82)');
      text('Toca cualquiera para entrar · Poly Haven CC0', 38, 506, '500 13px system-ui, sans-serif', 'rgba(180,200,240,0.58)');
      if (pages > 1) {
        button(36, 518, 128, 46, '◀ Anterior', { small: true, fs: 15, act: () => { draw.pPage = (draw.pPage - 1 + pages) % pages; need = true; } });
        text('Página ' + (draw.pPage + 1) + ' / ' + pages, 232, 546, '600 15px system-ui, sans-serif', 'rgba(220,235,255,0.8)', 'center');
        button(300, 518, 128, 46, 'Siguiente ▶', { small: true, fs: 15, act: () => { draw.pPage = (draw.pPage + 1) % pages; need = true; } });
      }
      button(603, 508, 181, 56, (prefs.paisajeCosmico ? '✓ ' : '') + 'Paisaje cósmico', { sel: prefs.paisajeCosmico, small: true, fs: 14, act: () => choosePaisaje(!prefs.paisajeCosmico) });
    } else if (tab === 'videos') {
      text('VÍDEOS 360° DE NATURALEZA · CÁMARA FIJA', 38, 200, '600 13px system-ui, sans-serif', 'rgba(200,215,255,0.65)');
      VIDEOS_360.forEach((v, k) => {
        const col = k % 2, row = Math.floor(k / 2);
        const x = 36 + col * 378, y = 216 + row * 116;
        const active = prefs.scene === 'video:' + v.slug;
        button(x, y, 370, 104, (active ? '✓ ' : '') + v.name, { sel: active, fs: 21, sub: v.desc, subFs: 13, act: () => chooseScene('video:' + v.slug) });
      });
      const vSt = realismo && realismo.vid360;
      const vLabel = (vSt && vSt.activeSlug)
        ? (vSt.playing ? ('Reproduciendo: ' + vSt.activeName + ' · ' + vSt.activeRes) : ('Cargando vídeo: ' + vSt.activeName + '…'))
        : VIDEOS_360.length + ' vídeos 360° reales en bucle suave · sin movimiento de cámara';
      text(vLabel, 38, 488, '600 16px system-ui, sans-serif', 'rgba(220,235,255,0.85)');
      text('Toca cualquiera para entrar · Licencias CC BY 3.0', 38, 514, '500 13px system-ui, sans-serif', 'rgba(180,200,240,0.58)');
    } else if (tab === 'sesion') {
      const st = sessionTimer.phase;
      text('SESIONES RÁPIDAS · 1 TOQUE', 38, 186, '600 13px system-ui, sans-serif', 'rgba(200,215,255,0.62)');
      SESSION_PRESET_IDS.forEach((pid, k) => {
        const pr = SESSION_PRESETS[pid];
        const sel = activePreset === pid;
        const x = 36 + k * 138;
        button(x, 196, 132, 54, (sel ? '✓ ' : '') + pr.vrTitle, { sel, fs: 13, sub: pr.vrSub, subFs: 10, act: () => applySessionPreset(pid) });
      });
      const favFlash = performance.now() < favSavedUntil;
      if (!favoritePreset) {
        button(588, 196, 196, 54, '★ Guardar favorito', { fs: 14, sub: 'Memoriza tu ajuste actual', subFs: 10, act: () => saveFavoritePreset() });
      } else {
        const favSel = activePreset === FAVORITE_PRESET_ID;
        button(588, 196, 128, 54, (favSel ? '✓ ' : '★ ') + 'Favorito', { sel: favSel, fs: 13, sub: favFlash ? 'Guardado ✓' : formatFavoriteShort(favoritePreset), subFs: 10, act: () => applySessionPreset(FAVORITE_PRESET_ID) });
        button(722, 196, 62, 54, favFlash ? '✓' : '★+', { sel: favFlash, fs: 14, sub: favFlash ? 'Hecho' : 'Guardar', subFs: 9, act: () => saveFavoritePreset() });
      }
      rr(36, 258, 748, 56, 15);
      g.fillStyle = st === 'completed' ? 'rgba(130,175,255,0.16)' : 'rgba(255,255,255,0.05)';
      g.fill();
      g.lineWidth = 1.8;
      g.strokeStyle = st === 'completed' ? 'rgba(195,220,255,0.52)' : 'rgba(180,200,255,0.20)';
      g.stroke();
      if (st === 'idle') {
        text('Sin límite', W / 2, 278, '700 23px system-ui, sans-serif', '#eef4ff', 'center');
        text('Temporizador suave · cierre armónico y atenuación gradual', W / 2, 300, '500 13px system-ui, sans-serif', 'rgba(200,215,255,0.65)', 'center');
      } else if (st === 'running' || st === 'fading') {
        text(sessionTimer.formatted, W / 2, 275, '700 26px system-ui, sans-serif', '#ffffff', 'center');
        const fdi = finalDissolveInfo();
        const driftSlowing = COSMIC_SPEED_SCENES.includes(prefs.scene) && (COSMIC_SPEEDS[prefs.cosmicSpeed] || COSMIC_SPEEDS.suave).mult > 0;
        const dissDetail = bodyPresence.st.target > 0
          ? (driftSlowing ? 'cuerpo, sonido y cielo hacia quietud' : 'cuerpo, manos y sonido fundiéndose')
          : (driftSlowing ? 'sonido corporal y cielo hacia quietud' : 'sonido corporal fundiéndose');
        const sub = fdi.active ? ('Disolviendo… ' + Math.round(fdi.progress * 100) + '% · ' + dissDetail) : st === 'fading' ? 'Atenuando suavemente…' : ('En curso · ' + sessionTimer.minutes + ' min · cierre armónico al llegar a 00:00');
        text(sub, W / 2, 295, '500 12px system-ui, sans-serif', 'rgba(205,222,255,0.72)', 'center');
        const frac = sessionTimer.durationSec > 0 ? clamp(1 - sessionTimer.remainingSec / sessionTimer.durationSec, 0, 1) : 0;
        rr(64, 305, 692, 4, 2); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill();
        rr(64, 305, Math.max(8, 692 * frac), 4, 2); g.fillStyle = 'rgba(190,215,255,0.85)'; g.fill();
      } else {
        text('Sesión completada', W / 2, 278, '700 23px system-ui, sans-serif', '#ffffff', 'center');
        text('Cierre armónico finalizado · respira sin prisa', W / 2, 300, '500 13px system-ui, sans-serif', 'rgba(205,222,255,0.74)', 'center');
      }
      const durs = [
        { m: 0, label: 'Off', x: 36, w: 142 },
        { m: 5, label: '5 min', x: 188, w: 142 },
        { m: 10, label: '10 min', x: 340, w: 142 },
        { m: 15, label: '15 min', x: 492, w: 142 },
        { m: 20, label: '20 min', x: 644, w: 140 },
      ];
      for (const d of durs) {
        const sel = d.m === 0 ? (st === 'idle') : (st !== 'idle' && sessionTimer.minutes === d.m);
        button(d.x, 322, d.w, 42, d.label, { sel, small: true, fs: 17, act: () => setSessionTimer(d.m) });
      }
      if (st === 'completed') {
        button(36, 372, 368, 42, 'Continuar', { sel: true, small: true, fs: 17, act: () => sessionTimer.dismissCompletion() });
        button(416, 372, 368, 42, 'Reiniciar (' + sessionTimer.lastMinutes + ' min)', { small: true, fs: 17, act: () => sessionTimer.restart() });
      } else if (st === 'running' || st === 'fading') {
        button(36, 372, 368, 42, 'Reiniciar', { small: true, fs: 17, act: () => sessionTimer.restart() });
        button(416, 372, 368, 42, 'Cancelar temporizador', { small: true, fs: 17, act: () => sessionTimer.cancel() });
      } else {
        button(36, 372, 368, 42, (prefs.paisajeCosmico ? '✓ ' : '') + 'Paisaje cósmico', { sel: prefs.paisajeCosmico, small: true, fs: 16, act: () => choosePaisaje(!prefs.paisajeCosmico) });
        button(416, 372, 368, 42, (prefs.sound ? '✓ ' : '') + 'Sonido', { sel: prefs.sound, small: true, fs: 16, act: () => chooseSound(!prefs.sound) });
      }
      text('PRESENCIA DEL CUERPO DE LUZ', 38, 425, '600 13px system-ui, sans-serif', 'rgba(200,215,255,0.62)');
      const pres = [{ id: 'plena', x: 36, w: 181 }, { id: 'sutil', x: 225, w: 181 }, { id: 'entorno', x: 414, w: 181 }];
      for (const pm of pres) button(pm.x, 434, pm.w, 42, BODY_PRESENCE_MODES[pm.id].label, { sel: bodyPresence.mode === pm.id, small: true, fs: 15, act: () => setBodyPresence(pm.id) });
      button(603, 434, 181, 42, 'Disolución · ' + (prefs.finalDissolve ? 'Activa' : 'No'), { sel: prefs.finalDissolve, small: true, fs: 14, act: () => chooseFinalDissolve(!prefs.finalDissolve) });
      text('CALIBRACIÓN VR · BRILLO, DENSIDAD Y VOLUMEN', 38, 487, '600 13px system-ui, sans-serif', 'rgba(200,215,255,0.62)');
      const brPct = Math.round(prefs.brightness * 100);
      const brDefault = Math.abs(prefs.brightness - 1) < 0.005;
      button(36, 496, 44, 50, '−', { fs: 26, disabled: prefs.brightness <= BRIGHTNESS_MIN + 0.001, act: () => nudgeBrightness(-BRIGHTNESS_STEP) });
      button(84, 496, 146, 50, 'Brillo · ' + brPct + '%', { sel: !brDefault, fs: 14, sub: brDefault ? 'Normal' : 'Toca → 100%', subFs: 10, act: () => setBrightness(1) });
      button(234, 496, 44, 50, '+', { fs: 26, disabled: prefs.brightness >= BRIGHTNESS_MAX - 0.001, act: () => nudgeBrightness(BRIGHTNESS_STEP) });
      const denPct = Math.round(prefs.density * 100);
      const denDefault = Math.abs(prefs.density - 1) < 0.005;
      button(289, 496, 44, 50, '−', { fs: 26, disabled: prefs.density <= DENSITY_MIN + 0.001, act: () => nudgeDensity(-DENSITY_STEP) });
      button(337, 496, 146, 50, 'Densidad · ' + denPct + '%', { sel: !denDefault, fs: 13, sub: denDefault ? 'Estrellas 100%' : 'Toca → 100%', subFs: 10, act: () => setDensity(1) });
      button(487, 496, 44, 50, '+', { fs: 26, disabled: prefs.density >= DENSITY_MAX - 0.001, act: () => nudgeDensity(DENSITY_STEP) });
      const volMuted = !prefs.sound || prefs.volume <= 0.001;
      const volPct = Math.round(prefs.volume * 100);
      button(542, 496, 44, 50, '−', { fs: 26, disabled: volMuted, act: () => nudgeVolume(-VOLUME_STEP) });
      button(590, 496, 146, 50, volMuted ? 'Silencio' : ('Vol · ' + volPct + '%'), { sel: !volMuted, fs: 14, sub: volMuted ? 'Toca → activar' : 'Toca → silenciar', subFs: 10, act: () => { if (!prefs.sound && prefs.volume <= 0.001) setVolume(0.2); else if (prefs.sound && prefs.volume <= 0.001) setVolume(0.2); else chooseSound(!prefs.sound); } });
      button(740, 496, 44, 50, '+', { fs: 26, disabled: prefs.sound && prefs.volume >= VOLUME_MAX - 0.001, act: () => nudgeVolume(VOLUME_STEP) });
      text('Últimos 14 s: atenuación suave y cuenco · Brillo, densidad y volumen guardados.', W / 2, 562, '500 12px system-ui, sans-serif', 'rgba(195,212,248,0.58)', 'center');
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
    if (open) {
      if (typeof sessionTimer !== 'undefined' && sessionTimer.phase === 'completed') sessionTimer.liftVeil();
      place(); panel.visible = true;
    }
  }
  function close() { setOpen(false); }
  function pulseHaptics(intensity = 0.25, duration = 30) {
    try { for (const src of renderer.xr.getSession().inputSources) { const h = src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0]; if (h && h.pulse) h.pulse(intensity, duration); } } catch (e) {}
  }
  function toggle(minGapMs = 0) {
    const now = performance.now();
    if (minGapMs > 0 && now - lastToggleMs < minGapMs) return false;
    lastToggleMs = now;
    setOpen(!open);
    pulseHaptics(0.28, 35);
    return true;
  }
  function press(i, minGapMs = 260) {
    const b = btns[i]; if (!b || b.disabled || !b.act) return false;
    const now = performance.now();
    if (minGapMs > 0 && i === lastPressIdx && now - lastPressMs < minGapMs) return false;
    lastPressMs = now; lastPressIdx = i;
    idle = 0; b.act(); need = true;
    pulseHaptics(0.25, 30);
    return true;
  }
  function btnAt(px, py) {
    for (let i = 0; i < btns.length; i++) { const b = btns[i]; if (b.act && !b.disabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return i; }
    return -1;
  }
  function getFingerTip(i, out) {
    try {
      const hd = renderer.xr.getHand(i);
      const joints = hd && hd.joints;
      if (joints) {
        const j = joints['index-finger-tip'] || joints['index-finger-phalanx-distal'] || joints['thumb-tip'];
        if (j && j.position && j.position.lengthSq() > 1e-6) {
          j.updateWorldMatrix(true, false);
          out.setFromMatrixPosition(j.matrixWorld);
          if (out.lengthSq() > 1e-6) return true;
        }
      }
    } catch (err) {}
    return false;
  }
  function rayOf(i) {
    const c = renderer.xr.getController(i);
    if (!c) return false;
    c.updateMatrixWorld(true);
    _o.setFromMatrixPosition(c.matrixWorld);
    if (!c.visible && _o.lengthSq() < 1e-6) return false;
    _d.set(0, 0, -1).transformDirection(c.matrixWorld);
    return _d.lengthSq() > 0.5;
  }
  // devuelve {k:'panel', i, p} | {k:'orb', p} | null para el rayo i (usa _o/_d)
  const hit = { k: '', i: -1, p: new THREE.Vector3() };
  function pick(i, orbRadius = 0.115) {
    if (!rayOf(i)) return null;
    if (open && fade > 0.4) {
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
    if (orb.visible && orbA > 0.02) {
      _h.copy(orbPos).sub(_o); const t = _h.dot(_d);
      if (t > 0.03 && t < 2.5 && _h.addScaledVector(_d, -t).length() < orbRadius) {
        hit.k = 'orb'; hit.p.copy(orbPos); return hit;
      }
    }
    return null;
  }
  function select(i, fromPinch = false) {
    if (!renderer.xr.isPresenting && !force) return;
    const h = pick(i, fromPinch ? 0.135 : 0.115);
    if (h) {
      if (h.k === 'panel') { if (h.i >= 0) press(h.i); return; }
      if (h.k === 'orb') { toggle(220); return; }
    }
    // Reserva para pellizco con mano cerca del orbe (cuando el rayo se desvía al pellizcar)
    if (orb.visible && orbA > 0.02 && getFingerTip(i, _tip) && _tip.distanceTo(orbPos) < 0.16) {
      toggle(220);
    }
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
    const hover2 = [-1, -1]; let orbTouched = false, orbNear = false, any = false;
    cursors.forEach((c) => (c.visible = false));
    if (presenting) {
      // rayos (mandos o mano)
      for (let i = 0; i < 2; i++) {
        const h = pick(i); if (!h) continue;
        if (h.k === 'panel') {
          hover2[i] = h.i; any = true;
          cursors[i].visible = true;
          cursors[i].position.copy(h.p).addScaledVector(_l.set(0, 0, 1).transformDirection(panel.matrixWorld), 0.004);
          cursors[i].quaternion.copy(panel.quaternion);
        } else if (h.k === 'orb') {
          orbTouched = true; orbNear = true;
          cursors[i].visible = true;
          cursors[i].position.copy(orbPos).lerp(head, 0.06);
          cursors[i].lookAt(head);
        }
      }
      // toque directo con el dedo índice (y respaldo con punta del mando)
      for (let i = 0; i < 2; i++) {
        panelCd[i] = Math.max(0, panelCd[i] - dt);
        let hasTip = getFingerTip(i, _tip);
        if (!hasTip) {
          try {
            const ctrl = renderer.xr.getController(i);
            if (ctrl && ctrl.visible) {
              ctrl.updateMatrixWorld(true);
              _tip.setFromMatrixPosition(ctrl.matrixWorld);
              if (_tip.lengthSq() > 1e-6) hasTip = true;
            }
          } catch (err) {}
        }
        if (!hasTip) { pokeZ[i] = 1; pokeDwell[i] = 0; pokeArmed[i] = true; continue; }
        if (open && fade > 0.45) {
          const lp = panel.worldToLocal(_h.copy(_tip));
          if (Math.abs(lp.x) < PW / 2 && Math.abs(lp.y) < PH / 2 && lp.z < 0.14 && lp.z > -0.09) {
            const bi = btnAt((lp.x / PW + 0.5) * W, (0.5 - lp.y / PH) * H);
            if (bi >= 0) {
              hover2[i] = bi; any = true;
              if (panelCd[i] <= 0 && pokeZ[i] > 0.022 && lp.z <= 0.022 && lp.z > -0.08) {
                press(bi); panelCd[i] = 0.35;
              }
            }
            pokeZ[i] = lp.z;
          } else pokeZ[i] = 1;
        }
        if (orb.visible && orbA > 0.02) {
          const dd = _tip.distanceTo(orbPos);
          if (dd < 0.24) orbNear = true;
          if (dd < 0.092) {
            orbTouched = true;
            if (pokeArmed[i]) {
              pokeDwell[i] += dt;
              if (pokeDwell[i] >= 0.04) {
                if (toggle(650)) { pokeArmed[i] = false; pokeDwell[i] = 0; }
              }
            }
          } else {
            pokeDwell[i] = 0;
            if (dd > 0.135) pokeArmed[i] = true;
          }
        }
      }
      // botones A/B/X/Y de los mandos: abren/cierran
      try {
        const ss = renderer.xr.getSession();
        if (ss) for (const src of ss.inputSources) {
          const gp = src.gamepad; if (!gp || src.hand) continue;
          const pr = !!((gp.buttons[4] && gp.buttons[4].pressed) || (gp.buttons[5] && gp.buttons[5].pressed));
          const key = src.handedness || 'x';
          if (pr && !prevBtn[key]) toggle(220);
          prevBtn[key] = pr;
        }
      } catch (err) {}
    }
    // posición del orbe: abajo a la izquierda, junto a la cadera (se queda quieto al acercar el dedo para que no se escape)
    const rx = Math.cos(bodyYaw), rz = -Math.sin(bodyYaw), fx = -Math.sin(bodyYaw), fz = -Math.cos(bodyYaw);
    _l.set(head.x - rx * 0.30 + fx * 0.36, head.y - 0.62, head.z - rz * 0.30 + fz * 0.36);
    if (!orb.visible) orbPos.copy(_l);
    else if (!orbNear && !orbTouched) orbPos.lerp(_l, 1 - Math.exp(-dt / 0.32));
    orb.position.copy(orbPos);
    const hs = hover2.join(',');
    if (hs !== prevHover) { prevHover = hs; hover = hover2; need = true; }
    if (open) { idle = (any || orbTouched) ? 0 : idle + dt; if (idle > 30) close(); }
    fade += ((open ? 1 : 0) - fade) * Math.min(1, dt * 9);
    if (open && gOn && (guided.rev !== lastRev || Math.floor(guided.t) !== lastSec)) { lastRev = guided.rev; lastSec = Math.floor(guided.t); need = true; }
    if (open && need) draw();
    panel.material.opacity = fade; panel.visible = fade > 0.01;
    // orbe: casi imperceptible y solo cuando la palma (o el dorso del mando) mira a la cara
    {
      const _pn = orb.userData._pn || (orb.userData._pn = new THREE.Vector3());
      const _pa = orb.userData._pa || (orb.userData._pa = new THREE.Vector3());
      const _pb = orb.userData._pb || (orb.userData._pb = new THREE.Vector3());
      const _pc = orb.userData._pc || (orb.userData._pc = new THREE.Vector3());
      let best = -1, sawHand = false, sawCtrl = false;
      try {
        const sess = renderer.xr.getSession && renderer.xr.getSession();
        const sources = sess ? [...sess.inputSources] : [];
        for (let i = 0; i < 2; i++) {
          const hd = renderer.xr.getHand(i);
          const wr = hd && hd.joints && hd.joints['wrist'];
          const ix = hd && hd.joints && hd.joints['index-finger-metacarpal'];
          const px = hd && hd.joints && hd.joints['pinky-finger-metacarpal'];
          if (wr && ix && px && wr.visible && ix.visible && px.visible && wr.position.lengthSq() > 1e-6) {
            sawHand = true;
            _pa.copy(ix.position).sub(wr.position);
            _pb.copy(px.position).sub(wr.position);
            _pn.crossVectors(_pa, _pb).normalize();
            let handed = 'right';
            const src = sources.find((x) => x.hand && x.handedness && (x.handedness === 'left' || x.handedness === 'right') && hd === renderer.xr.getHand(i)) || sources[i];
            if (src && src.handedness) handed = src.handedness;
            else if (i === 0 && sources[0] && sources[0].handedness) handed = sources[0].handedness;
            if (handed === 'left') _pn.negate();
            _pc.copy(head).sub(wr.position).normalize();
            best = Math.max(best, _pn.dot(_pc));
          }
        }
        if (!sawHand) {
          for (let i = 0; i < 2; i++) {
            const grip = renderer.xr.getControllerGrip(i);
            const ctrl = renderer.xr.getController(i);
            const obj = (grip && grip.position && grip.position.lengthSq() > 1e-6) ? grip : ctrl;
            if (!obj || !obj.visible) continue;
            sawCtrl = true;
            _pn.set(0, -1, 0).applyQuaternion(obj.quaternion).normalize();
            _pc.copy(head).sub(obj.position).normalize();
            best = Math.max(best, _pn.dot(_pc));
          }
        }
      } catch (err) {}
      const enter = 0.78, leave = 0.62;
      if (!sawHand && !sawCtrl) palmOn = true; // reserva: sin manos ni mandos (p. ej. previa 2D) no te quedas sin menú
      else if (palmOn) palmOn = best >= leave;
      else palmOn = best >= enter;
    }
    if (palmOn) orbHold = 4.5;
    else if (orbNear || orbTouched) orbHold = Math.max(orbHold, 2.5);
    else orbHold = Math.max(0, orbHold - dt);
    const orbActive = palmOn || orbHold > 0 || open;
    let ta = orbActive ? 0.24 : 0; // semitransparente discreto, pero estable mientras acercas el dedo
    if (orbNear && orbActive) ta = 0.42;
    if (orbTouched && orbActive) ta = 0.68;
    if (open && orbActive && !orbTouched) ta = 0.20;
    const fadeK = 1 - Math.exp(-dt / (ta > orbA ? 0.22 : 0.45));
    orbA += (ta - orbA) * fadeK;
    orb.visible = orbA > 0.02; orb.material.opacity = orbA;
    orb.material.color.setRGB(orbTouched ? 0.85 : 0.58, orbTouched ? 0.92 : 0.66, orbTouched ? 1.0 : 0.80);
    orb.scale.setScalar(0.062 * (1 + 0.05 * Math.sin(time * 1.4)) * (orbTouched ? 1.22 : orbNear ? 1.1 : 1));
    const showT = gOn && guided.state !== 'idle' && orb.visible;
    tspr.visible = showT;
    if (showT) { drawTime(); tspr.position.set(orbPos.x, orbPos.y - 0.085, orbPos.z); tspr.material.opacity = Math.min(1, orbA * 1.1); }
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
  const $ = (id) => document.getElementById(id);
  function showEl(id, on) { const e = $(id); if (e) { e.hidden = !on; e.style.display = on ? '' : 'none'; } }
  function sync() {
    setPressed($('opt-med'), 'data-med', gOn ? 'guiada' : 'personalizada');
    showEl('sec-pers', !gOn); showEl('sec-pers2', !gOn); showEl('sec-snd', !gOn);
    const gn = $('sec-gnote'); if (gn) { gn.hidden = !gOn; gn.style.display = gOn ? 'block' : 'none'; }
    guideBar();
    setPressed(document.getElementById('opt-mode'), 'data-mode', String(prefs.mode));
    setPressed(document.getElementById('opt-scene'), 'data-scene', prefs.scene);
    const optP = document.getElementById('opt-paisajes');
    if (optP) setPressed(optP, 'data-scene', prefs.scene === 'playa-16k' ? 'paisaje:secluded_beach' : prefs.scene);
    const optV = document.getElementById('opt-videos');
    if (optV) setPressed(optV, 'data-scene', prefs.scene);
    setPressed(document.getElementById('opt-frases'), 'data-frases', prefs.frasesOn ? 'on' : 'off');
    setPressed($('opt-manos'), 'data-manos', prefs.manosDeshacer ? 'on' : 'off');
    setPressed($('opt-guia'), 'data-guia', prefs.guia);
    setPressed($('opt-lugar'), 'data-lugar', prefs.atravesarVar);
    showEl('sec-guia', gOn);
    showEl('sec-aurora', prefs.scene === 'aurora-cosmica');
    { const oar = $('opt-aurora-resp'); if (oar) setPressed(oar, 'data-aurora-resp', prefs.auroraResp ? 'on' : 'off'); }
    showEl('sec-nebulosa', prefs.scene === 'nebulosa-lejana');
    { const onr = $('opt-nebulosa-resp'); if (onr) setPressed(onr, 'data-nebulosa-resp', prefs.nebulosaResp ? 'on' : 'off'); }
    showEl('sec-resp', prefs.scene === 'respiracion-estelar' || (prefs.scene === 'aurora-cosmica' && prefs.auroraResp) || (prefs.scene === 'nebulosa-lejana' && prefs.nebulosaResp));
    showEl('sec-velocidad', COSMIC_SPEED_SCENES.includes(prefs.scene));
    { const ov = $('opt-velocidad'); if (ov) setPressed(ov, 'data-velocidad', prefs.cosmicSpeed); }
    { const vv = $('v-velocidad'); if (vv) vv.textContent = formatCosmicSpeedLabel(); }
    { const orr = $('opt-resp-ritmo'); if (orr) setPressed(orr, 'data-ritmo', prefs.respRitmo); }
    { const orh = $('opt-resp-haptica'); if (orh) setPressed(orh, 'data-haptica', prefs.respHaptica ? 'on' : 'off'); }
    showEl('sec-atrav', prefs.scene === 'atravesar');
    showEl('sec-abierto', prefs.scene === 'abierto');
    showEl('sec-orilla', isOri(prefs.scene));
    showEl('sec-cosmos', isCos(prefs.scene));
    setPressed($('opt-membrana'), 'data-membrana', prefs.membrana ? 'on' : 'off');
    { const vo = $('v-orilla'); if (vo) vo.textContent = String(prefs.orillaMin).replace('.', ',') + ' min';
      const po = $('p-orilla'); if (po && po !== document.activeElement) po.value = prefs.orillaMin; }
    const va = $('v-abierto'); if (va) va.textContent = String(prefs.abiertoMin).replace('.', ',') + ' min';
    const pa = $('p-abierto'); if (pa && pa !== document.activeElement) pa.value = prefs.abiertoMin;
    const ta = $('p-frases');
    if (ta && ta !== document.activeElement && ta.value !== prefs.frasesTexto) ta.value = prefs.frasesTexto;
    setPressed(document.getElementById('opt-color'), 'data-color', prefs.color);
    setPressed(document.getElementById('opt-trunk'), 'data-trunk', prefs.trunk ? 'on' : 'off');
    setPressed(document.getElementById('opt-speed'), 'data-speed', prefs.speed);
    setPressed(document.getElementById('opt-sound'), 'data-sound', prefs.sound ? 'on' : 'off');
    setPressed(document.getElementById('opt-paisaje'), 'data-paisaje', prefs.paisajeCosmico ? 'on' : 'off');
    syncTimerUI();
    br.value = prefs.brightness; pu.value = prefs.pulse; es.value = prefs.space; de.value = prefs.density;
    vo.value = prefs.volume;
    label();
  }
  // barra de la guiada (2D): «Empieza» o reloj + controles
  let gRev = -1, gSec = -1;
  function guideBar() {
    const bar = $('guia'); if (!bar) return;
    const on = gOn && !presenting;
    bar.classList.toggle('on', on); bar.hidden = !on;
    const idle = guided.state === 'idle';
    $('g-start').style.display = idle ? '' : 'none';
    $('g-run').hidden = idle; $('g-run').style.display = idle ? 'none' : '';
    $('g-time').textContent = mmss(guided.t) + ' / ' + mmss(GD);
    $('g-ph').textContent = guided.state === 'pause' ? 'en pausa' : guided.state === 'end' ? 'terminado' : phaseLabel(guided.t);
    $('g-pp').textContent = guided.state === 'run' ? 'Pausa' : guided.state === 'end' ? 'Otra vez' : 'Seguir';
    gRev = guided.rev; gSec = Math.floor(guided.t);
  }
  let tShown = '';
  function formatCosmicSpeedLabel() {
    const cfg = COSMIC_SPEEDS[prefs.cosmicSpeed] || COSMIC_SPEEDS.suave;
    if (cfg.mult > 0 && typeof finalDissolveInfo === 'function') {
      const fi = finalDissolveInfo();
      if (fi.active) return fi.mul <= 0.001 ? (cfg.label + ' → Quieto') : (cfg.label + ' → Quietud ' + Math.round((1 - fi.mul) * 100) + '%');
    }
    return cfg.label;
  }
  function syncTimerUI() {
    const ot = $('opt-timer');
    if (ot && typeof sessionTimer !== 'undefined') {
      const selVal = sessionTimer.phase === 'idle' ? '0' : String(sessionTimer.minutes);
      setPressed(ot, 'data-timer', selVal);
    }
    const vt = $('v-timer');
    if (vt && typeof sessionTimer !== 'undefined') {
      const ph = sessionTimer.phase;
      const txt = ph === 'idle' ? 'Sin límite'
        : ph === 'completed' ? 'Sesión completada'
        : ph === 'fading' ? (sessionTimer.formatted + ' · atenuando')
        : sessionTimer.formatted;
      vt.textContent = txt;
      tShown = txt;
    }
    showEl('opt-timer-act', typeof sessionTimer !== 'undefined' && sessionTimer.phase === 'completed');
    { const ofd = $('opt-disolucion'); if (ofd) setPressed(ofd, 'data-disolucion', prefs.finalDissolve ? 'on' : 'off'); }
    { const vfd = $('v-disolucion'); if (vfd) { const fi = finalDissolveInfo(); vfd.textContent = !prefs.finalDissolve ? 'No' : (fi.active ? ('Disolviendo… ' + Math.round(fi.progress * 100) + '%') : 'Activa'); } }
    { const vv = $('v-velocidad'); if (vv) vv.textContent = formatCosmicSpeedLabel(); }
  }
  function tickGuide() {
    if (guided.rev !== gRev || (gOn && Math.floor(guided.t) !== gSec)) guideBar();
    if (open && typeof sessionTimer !== 'undefined') {
      const ph = sessionTimer.phase;
      const txt = ph === 'idle' ? 'Sin límite'
        : ph === 'completed' ? 'Sesión completada'
        : ph === 'fading' ? (sessionTimer.formatted + ' · atenuando')
        : sessionTimer.formatted;
      if (txt !== tShown) syncTimerUI();
    }
  }
  for (const id of ['g-start', 'g-m5', 'g-pp', 'g-p5', 'g-rs', 'guia']) {
    const e = $(id); if (!e) continue;
    e.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    e.addEventListener('pointerup', (ev) => ev.stopPropagation());
  }
  $('g-start').addEventListener('click', (e) => { e.stopPropagation(); unlockAudio(); guided.start(); guideBar(); });
  $('g-m5').addEventListener('click', (e) => { e.stopPropagation(); guided.nudge(-5); guideBar(); });
  $('g-p5').addEventListener('click', (e) => { e.stopPropagation(); guided.nudge(5); guideBar(); });
  $('g-pp').addEventListener('click', (e) => { e.stopPropagation(); guided.toggle(); guideBar(); });
  $('g-rs').addEventListener('click', (e) => { e.stopPropagation(); guided.restart(); guideBar(); });
  $('opt-med').addEventListener('click', (e) => { const b = e.target.closest('button[data-med]'); if (b && !b.disabled) chooseMeditation(b.getAttribute('data-med')); });
  function setOpen(v) {
    open = !!v;
    panel.hidden = !open;
    panel.classList.toggle('open', open);
    gear.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && typeof sessionTimer !== 'undefined') {
      if (sessionTimer.phase === 'completed') sessionTimer.liftVeil();
      syncTimerUI();
    }
  }
  function applyMode(mode) {
    prefs.mode = mode;
    if (mode !== 'auto') { setState(parseInt(mode, 10)); snapParams(); }
    else nextAuto = clock.elapsedTime + AUTO_SECS;
    savePrefs(); sync();
  }
  gear.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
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
  const optPaisajesEl = document.getElementById('opt-paisajes');
  if (optPaisajesEl) optPaisajesEl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-scene]'); if (b) chooseScene(b.getAttribute('data-scene'));
  });
  const optVideosEl = document.getElementById('opt-videos');
  if (optVideosEl) optVideosEl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-scene]'); if (b) chooseScene(b.getAttribute('data-scene'));
  });
  document.getElementById('opt-frases').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-frases]'); if (b) chooseFrases(b.getAttribute('data-frases') === 'on');
  });
  const om = $('opt-manos'); if (om) om.addEventListener('click', (e) => { const b = e.target.closest('button[data-manos]'); if (b) chooseManos(b.getAttribute('data-manos') === 'on'); });
  const og = $('opt-guia'); if (og) og.addEventListener('click', (e) => { const b = e.target.closest('button[data-guia]'); if (b) chooseGuia(b.getAttribute('data-guia')); });
  { const ofd = $('opt-disolucion'); if (ofd) ofd.addEventListener('click', (e) => { const b = e.target.closest('button[data-disolucion]'); if (b) chooseFinalDissolve(b.getAttribute('data-disolucion') === 'on'); }); }
  { const ov = $('opt-velocidad'); if (ov) ov.addEventListener('click', (e) => { const b = e.target.closest('button[data-velocidad]'); if (b) chooseCosmicSpeed(b.getAttribute('data-velocidad')); }); }
  const onr = $('opt-nebulosa-resp'); if (onr) onr.addEventListener('click', (e) => { const b = e.target.closest('button[data-nebulosa-resp]'); if (b) chooseNebulosaResp(b.getAttribute('data-nebulosa-resp') === 'on'); });
  const oar = $('opt-aurora-resp'); if (oar) oar.addEventListener('click', (e) => { const b = e.target.closest('button[data-aurora-resp]'); if (b) chooseAuroraResp(b.getAttribute('data-aurora-resp') === 'on'); });
  const orr = $('opt-resp-ritmo'); if (orr) orr.addEventListener('click', (e) => { const b = e.target.closest('button[data-ritmo]'); if (b) chooseRespRitmo(b.getAttribute('data-ritmo')); });
  const orh = $('opt-resp-haptica'); if (orh) orh.addEventListener('click', (e) => { const b = e.target.closest('button[data-haptica]'); if (b) chooseRespHaptica(b.getAttribute('data-haptica') === 'on'); });
  const ol = $('opt-lugar'); if (ol) ol.addEventListener('click', (e) => { const b = e.target.closest('button[data-lugar]'); if (b) chooseAtravesarVar(b.getAttribute('data-lugar')); });
  const omb = $('opt-membrana'); if (omb) omb.addEventListener('click', (e) => { const b = e.target.closest('button[data-membrana]'); if (b) chooseMembrana(b.getAttribute('data-membrana') === 'on'); });
  const po2 = $('p-orilla');
  if (po2) {
    const go2 = () => { ori.setMin(po2.value); const vo = $('v-orilla'); if (vo) vo.textContent = String(prefs.orillaMin).replace('.', ',') + ' min'; };
    po2.addEventListener('input', go2); po2.addEventListener('change', go2);
    po2.addEventListener('pointerdown', (e) => e.stopPropagation());
  }
  const pa = $('p-abierto');
  if (pa) {
    const go = () => { if (typeof abierto !== 'undefined' && abierto.setMin) abierto.setMin(pa.value); else { prefs.abiertoMin = Math.min(12, Math.max(3, +pa.value || 6.5)); savePrefs(); } const va = $('v-abierto'); if (va) va.textContent = String(prefs.abiertoMin).replace('.', ',') + ' min'; };
    pa.addEventListener('input', go); pa.addEventListener('change', go);
    pa.addEventListener('pointerdown', (e) => e.stopPropagation());
  }
  {
    const ta = $('p-frases');
    if (ta) {
      ta.value = prefs.frasesTexto;
      const commit = () => { if (typeof frases !== 'undefined') frases.setText(ta.value); else { prefs.frasesTexto = ta.value; savePrefs(); } };
      ta.addEventListener('input', commit);
      ta.addEventListener('change', commit);
      ta.addEventListener('pointerdown', (e) => e.stopPropagation());
      ta.addEventListener('keydown', (e) => e.stopPropagation());
    }
  }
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
  slide(br, 'brightness', () => vrMenu.dirty()); slide(pu, 'pulse'); slide(es, 'space'); slide(de, 'density', () => vrMenu.dirty());
  slide(vo, 'volume', () => { audio.applyPrefs(); vrMenu.dirty(); });
  document.getElementById('opt-sound').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-sound]'); if (!b) return;
    chooseSound(b.getAttribute('data-sound') !== 'off');
  });
  const optPaisaje = document.getElementById('opt-paisaje');
  if (optPaisaje) optPaisaje.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-paisaje]'); if (!b) return;
    choosePaisaje(b.getAttribute('data-paisaje') === 'on');
  });
  const optPresets = $('opt-presets');
  const btnFavApply = $('btn-fav-apply');
  const btnFavSave = $('btn-fav-save');
  syncPresetsUI = () => {
    if (optPresets) setPressed(optPresets, 'data-preset', activePreset || '');
    const favFlash = performance.now() < favSavedUntil;
    if (btnFavApply) {
      btnFavApply.disabled = !favoritePreset;
      btnFavApply.textContent = favoritePreset ? ('★ Mi favorito · ' + formatFavoriteShort(favoritePreset)) : '★ Mi favorito (sin guardar)';
      btnFavApply.title = favoritePreset ? formatFavoriteSummary(favoritePreset) : 'Guarda primero tu combinación actual';
    }
    if (btnFavSave) {
      btnFavSave.textContent = favFlash ? '✓ Guardado en ★' : (favoritePreset ? 'Actualizar ★' : 'Guardar actual como ★');
    }
    const vpr = $('v-preset');
    if (vpr) {
      if (activePreset === FAVORITE_PRESET_ID && favoritePreset) vpr.textContent = formatFavoriteSummary(favoritePreset);
      else vpr.textContent = activePreset && SESSION_PRESETS[activePreset] ? SESSION_PRESETS[activePreset].vrSub : '';
    }
  };
  if (optPresets) optPresets.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-preset]'); if (!b || b.disabled) return;
    applySessionPreset(b.getAttribute('data-preset'));
  });
  if (btnFavSave) btnFavSave.addEventListener('click', () => saveFavoritePreset());
  syncPresetsUI();
  const optPres = $('opt-presencia');
  syncPresenceUI = () => { if (optPres) setPressed(optPres, 'data-presencia', bodyPresence.mode); const vp = $('v-presencia'); if (vp) vp.textContent = BODY_PRESENCE_MODES[bodyPresence.mode].label; };
  if (optPres) optPres.addEventListener('click', (e) => { const b = e.target.closest('button[data-presencia]'); if (!b) return; setBodyPresence(b.getAttribute('data-presencia')); });
  syncPresenceUI();
  const optTimer = $('opt-timer');
  if (optTimer) optTimer.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-timer]'); if (!b) return;
    setSessionTimer(parseInt(b.getAttribute('data-timer'), 10) || 0);
  });
  const btnTCont = $('btn-timer-cont');
  if (btnTCont) btnTCont.addEventListener('click', () => sessionTimer.dismissCompletion());
  const btnTReset = $('btn-timer-reset');
  if (btnTReset) btnTReset.addEventListener('click', () => sessionTimer.restart());
  sync();
  if (prefs.mode !== 'auto') { setState(parseInt(prefs.mode, 10)); snapParams(); }
  return {
    get open() { return open; },
    setOpen, sync, applyMode, tickGuide,
    setPresenting(v) {
      const now = !!v;
      if (presenting && !now && prefs.mode !== 'auto') { setState(parseInt(prefs.mode, 10)); snapParams(); }
      presenting = now;
      gear.style.display = presenting ? 'none' : 'block';
      guideBar();
      if (presenting) setOpen(false);
    },
  };
})();

/* -------------------------------------------------------------------- inicio */
checkXR();
{
  if (initialPresetId) applySessionPreset(initialPresetId, { fromUrl: true });
  const t0 = clock.elapsedTime;
  stepEnv(0, t0, true);
  for (let i = 0; i < 180; i++) update(1 / 60, t0 + i / 60);
  const warm = parseFloat(params.get('warm') || '0');
  for (let i = 0; i < warm * 60; i++) update(1 / 60, t0 + 3 + i / 60);
  nextAuto = clock.elapsedTime + AUTO_SECS;
  const gt = parseFloat(params.get('gt'));   // ?gt=SEGUNDOS: arranca la guiada en pausa en ese punto (pruebas)
  if (gOn && gt >= 0) { guided.start(); guided.seek(gt, true, false); simulate(6); ui.sync(); }
  if (initialTimerMin > 0) setSessionTimer(initialTimerMin);
}
renderer.setAnimationLoop(frame);

window.__cuerpoLuz = { VIDEOS_360, PAISAJES_16K, realismo, COSMIC_SPEEDS, COSMIC_SPEED_IDS, COSMIC_SPEED_SCENES, chooseCosmicSpeed, cosmicDrift, cosmicSpeedInfo, chooseFinalDissolve, finalDissolveInfo, setBrightness, nudgeBrightness, setDensity, nudgeDensity, DENSITY_MIN, DENSITY_MAX, DENSITY_STEP, starDensValue, profMat, horU, setVolume, nudgeVolume, SESSION_PRESETS, FAVORITE_PRESET_ID, saveFavoritePreset, clearFavoritePreset, get favoritePreset() { return favoritePreset; }, applySessionPreset, get activePreset() { return activePreset; }, setBodyPresence, bodyPresence, BODY_PRESENCE_MODES, CH, gb, head, handP, chestSmooth, guided, GS, GUION, simulate, chooseMeditation, mmss, update, setState, scene, vrMenu, env, orbit, chooseScene, chooseSound, choosePaisaje, chooseRespRitmo, chooseRespHaptica, chooseAuroraResp, chooseNebulosaResp, RESP_RHYTHMS, setSessionTimer, sessionTimer, SESSION_TIMER_MINS, chooseFrases, chooseColor, chooseTrunk, chooseMode, get frases() { return frases; }, abierto, atr, md, mdPts, mdMat, hands, cosmoGrp, respGrp, respState, respStarGeo, horGrp, horState, horStarGeo, aurGrp, aurState, aurStarGeo, aurCurtains, auroraInfo, updateAurora, nebGrp, nebState, nebStarGeo, nebLayers, nebulosaInfo, updateNebulosa, chooseGuia, chooseManos, chooseAtravesarVar, chooseMembrana, ori, mem, llegaPts, profundoGrp, realismo, loadGuion, params, STATES, prefs, ui, audio, clock, renderer, camera, get quality() { return quality; } };
