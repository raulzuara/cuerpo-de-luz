// Meditación guiada · Espacio de sanación (con voz)
// Guion VISUAL sincronizado con audio/espacio-de-sanacion.mp3 (texto original nuestro).
// Solo tiempos, regiones y parámetros. Sin material de terceros.
const O8 = [0, 0, 0, 0, 0, 0, 0, 0];
const a7 = (x) => [x, x, x, x, x, x, x];
const a8 = (x) => [x, x, x, x, x, x, x, x];
const one = (i, v) => { const a = a8(0); a[i] = v; return a; };

export default {
  version: 1,
  duracion: 1657,
  audio: 'audio/espacio-de-sanacion.mp3',
  fases: [
    [0, 'Inicio'], [185, 'Cabeza'], [319, 'Cuello'], [416, 'Pecho y brazos'],
    [557, 'Abdomen'], [662, 'Pelvis'], [758, 'Piernas'], [886, 'Espacio'],
    [1020, 'Esfera'], [1135, 'Cuerpo de luz'], [1328, 'Irradiar'], [1413, 'Cierre azul'],
  ],
  paletas: {
    neutro: ['#cfdcff', '#9db6ff', '#ffffff'],
    rosa:   ['#ffc4e4', '#ff9ccf', '#ffffff'],
    luz:    ['#ffe6a8', '#fff4d6', '#ffffff'],
    luz2:   ['#ffe0a0', '#d9c4ff', '#ffffff'],
    frio:   ['#bfe3ff', '#8fb8ff', '#ffffff'],
    calida: ['#fff0d0', '#ffd0e8', '#ffffff'],
    lapis:  ['#1e3a8a', '#2d5bd6', '#7aa2ff'],
  },
  claves: [
    { t: 0, d: 8, m: 1, br: 0.95, ta: 1, ha: 0.75, ca: 0.55, cpm: 6, amp: 0.5, hold: 0,
      g: a7(1), h: a7(0), n: O8, pal: 'neutro', spr: 1, ag: 1, ah: 0, sp: 0, ss: 0.05, mu: 0, melt: 0, rad: 0, ab: 0, smoke: 0 },
    { t: 68, d: 14, br: 1.05, ca: 0.8, ta: 1 },
    { t: 143, d: 20, br: 1, g: a7(1), h: a7(0) },
    { t: 185, d: 12, n: one(0, 0.55), br: 1 },
    { t: 232, d: 42, h: [1, 0, 0, 0, 0, 0, 0], g: [0.16, 1, 1, 1, 1, 1, 1], n: one(0, 0.2) },
    { t: 287, d: 18, g: [0.08, 1, 1, 1, 1, 1, 1] },
    { t: 319, d: 10, n: one(2, 0.45) },
    { t: 341, d: 38, h: [1, 1, 0, 0, 0, 0, 0], g: [0.08, 0.16, 1, 1, 1, 1, 1] },
    { t: 387, d: 16, g: [0.08, 0.12, 1, 1, 1, 1, 1] },
    { t: 416, d: 12, n: one(3, 0.6) },
    { t: 463, d: 48, h: [1, 1, 1, 0.1, 0, 0, 0], g: [0.08, 0.12, 0.2, 1, 1, 1, 1], ah: 0.9, ag: 0.22 },
    { t: 522, d: 20, ag: 0.15 },
    { t: 557, d: 12, n: one(4, 0.5) },
    { t: 584, d: 42, h: [1, 1, 1, 1, 0.15, 0, 0], g: [0.08, 0.1, 0.15, 0.18, 1, 1, 1] },
    { t: 662, d: 10, n: one(5, 0.45) },
    { t: 686, d: 40, h: [1, 1, 1, 1, 1, 0.12, 0], g: [0.08, 0.1, 0.12, 0.15, 0.18, 1, 1] },
    { t: 758, d: 14, n: one(7, 0.4) },
    { t: 790, d: 48, h: a7(1), g: [0.08, 0.1, 0.12, 0.14, 0.16, 0.2, 0.25] },
    { t: 848, d: 30, g: a7(0.1), h: a7(1), ta: 0.35 },
    { t: 886, d: 22, ta: 0.2, ca: 0.12, ag: 0.08, br: 0.5, pal: 'frio', smoke: 0.15 },
    { t: 964, d: 36, ta: 0.12, br: 0.4, ca: 0.08 },
    { t: 1020, d: 14, ca: 0.28, smoke: 0 },
    { t: 1057, d: 14, sp: 1, ss: 0.075, mu: 1, ca: 0.85 },
    { t: 1104, d: 16, sp: 1, ss: 0.085, mu: 1 },
    { t: 1135, d: 14, sp: 1, ss: 0.1, mu: 0.7, pal: 'calida', br: 1.0 },
    { t: 1160, d: 32, h: [0.15, 0.15, 0.1, 1, 1, 1, 1], g: [0.9, 0.9, 0.98, 0.2, 0.2, 0.2, 0.2], ta: 0.75, mu: 0.4, ag: 0.4 },
    { t: 1199, d: 22, ag: 1, ah: 0, g: [0.92, 0.92, 0.98, 0.28, 0.25, 0.2, 0.2] },
    { t: 1228, d: 24, g: [0.92, 0.92, 0.98, 0.92, 0.88, 0.25, 0.2], h: [0, 0, 0, 0.12, 0.2, 1, 1] },
    { t: 1257, d: 32, g: a7(0.96), h: a7(0), ta: 1, ca: 1, br: 1.15, pal: 'luz2', spr: 1.04, ag: 1 },
    { t: 1328, d: 16, rad: 1, spr: 1.18, mu: 0.15, n: O8 },
    { t: 1375, d: 22, rad: 1, spr: 1.28, br: 1.22 },
    { t: 1413, d: 18, pal: 'lapis', rad: 0.35, mu: 0, br: 1.15 },
    { t: 1452, d: 22, ab: 1, rad: 0.1, br: 1.2 },
    { t: 1485, d: 30, melt: 1, sp: 1, ss: 0.11, ab: 0.4, pal: 'lapis' },
    { t: 1528, d: 20, ss: 0.014, ca: 0.12, ta: 0.06, br: 0.45, g: a7(0.12), rad: 0, ab: 0 },
    { t: 1558, d: 24, sp: 0, ss: 0.006, m: 0.12, melt: 1 },
    { t: 1604, d: 28, m: 0, br: 0.15, ta: 0, ca: 0, ag: 0 },
  ],
};
