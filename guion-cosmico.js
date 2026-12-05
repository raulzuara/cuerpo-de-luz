// Meditación guiada · Viaje cósmico (con voz)
// Guion VISUAL sincronizado con audio/viaje-cosmico.mp3 (texto original nuestro).
const O8 = [0, 0, 0, 0, 0, 0, 0, 0];
const a7 = (x) => [x, x, x, x, x, x, x];
const a8 = (x) => [x, x, x, x, x, x, x, x];

export default {
  version: 1,
  duracion: 969,
  audio: 'audio/viaje-cosmico.mp3',
  fases: [
    [0, 'Inicio'], [72, 'Vuelo'], [272, 'Planeta'], [389, 'Anillo'], [511, 'Tierra'], [734, 'Espacio'],
  ],
  paletas: {
    neutro: ['#cfdcff', '#9db6ff', '#ffffff'],
    rosa:   ['#ffc4e4', '#ff9ccf', '#ffffff'],
    luz:    ['#ffe6a8', '#fff4d6', '#ffffff'],
    luz2:   ['#ffe0a0', '#d9c4ff', '#ffffff'],
    frio:   ['#bfe3ff', '#8fb8ff', '#ffffff'],
    calida: ['#ffd7a8', '#ffe8d0', '#ffffff'],
    lapis:  ['#1e3a8a', '#2d5bd6', '#7aa2ff'],
    cosmos: ['#c9b8ff', '#8ec5ff', '#ffffff'],
  },
  claves: [
    { t: 0, d: 10, m: 1, br: 1, ta: 0.3, ha: 0.85, ca: 0.45, g: a7(0.85), h: a7(0.2), n: O8, pal: 'cosmos', spr: 1.06, ag: 0.9, ah: 0.12, sp: 0, rad: 0, melt: 0, smoke: 0 },
    { t: 72, d: 20, spr: 1.1, br: 1.05, pal: 'frio' },
    { t: 163, d: 22, smoke: 0.12, spr: 1.14 },
    { t: 272, d: 16, ca: 0.7, br: 1.08 },
    { t: 299, d: 30, h: a7(0.4), ta: 0.18, pal: 'luz2', spr: 1.18 },
    { t: 333, d: 24, h: a7(0.55), g: a7(0.7), smoke: 0.2 },
    { t: 389, d: 20, ca: 0.6, pal: 'cosmos' },
    { t: 453, d: 24, br: 1.12, ca: 0.8 },
    { t: 511, d: 18, pal: 'frio', ca: 0.95, br: 1.15, ta: 0.25 },
    { t: 637, d: 36, h: a7(0.75), g: a7(0.45), spr: 1.35, ta: 0.08, smoke: 0.25, pal: 'luz' },
    { t: 684, d: 28, h: a7(0.3), g: a7(0.9), spr: 1.42 },
    { t: 734, d: 24, h: a7(0.15), g: a7(0.98), spr: 1.5, pal: 'luz', br: 1.22, rad: 0.55, smoke: 0 },
    { t: 815, d: 30, rad: 0.7, spr: 1.55, br: 1.18 },
    { t: 848, d: 40, rad: 0.25, spr: 1.25, br: 0.75 },
    { t: 911, d: 30, m: 0.2, br: 0.35, ta: 0, rad: 0, spr: 1.1 },
    { t: 948, d: 18, m: 0, br: 0.15 },
  ],
};
