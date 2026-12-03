// Meditación guiada · Espacio de sanación — guion VISUAL (solo tiempos, regiones y parámetros).
// Sin audio, sin transcripción y sin frases de la guía. Tiempos en segundos desde el inicio (0:00).
//
// Eje del cuerpo (7 anclas, de arriba abajo): cabeza, garganta, pecho, abdomen, pelvis, piernas, pies.
//   g[7]  brillo de cada región (0..1)          h[7]  vaciado «hueco» de cada región (0..1)
//   n[8]  focos de luz: coronilla, entrecejo, garganta, pecho, abdomen, caderas, base de pelvis, pies
// Escalares: m maestro · br brillo · ta tronco · ha estelas de manos · ca núcleo · cpm respiraciones/min
//   amp amplitud de la respiración · hold retención (ciclo inspira-retén-suelta) · rad irradiación hacia fuera
//   smoke salida suave al espirar · ab absorción hacia dentro · sp/ss esfera (intensidad/radio m) · mu multicolor
//   melt fusión de cabeza y pies hacia el pecho · spr expansión · wh blanco · dust polvo · ag/ah brazos (brillo/hueco)
// Cada clave: {t: segundo en que empieza el cambio, d: segundos que dura, ...valores nuevos}. Lo que no se nombra se mantiene.
const O8 = [0, 0, 0, 0, 0, 0, 0, 0];
const a7 = (x) => [x, x, x, x, x, x, x];
const a8 = (x) => [x, x, x, x, x, x, x, x];
const one = (i, v) => { const a = [0, 0, 0, 0, 0, 0, 0, 0]; a[i] = v; return a; };

export default {
  version: 1,
  duracion: 1500,
  fases: [
    [0, 'Inicio'], [76, 'Pecho'], [139, 'Luz'], [285, 'Cabeza'], [460, 'Cuello'], [578, 'Pecho y brazos'],
    [703, 'Abdomen'], [821, 'Pelvis'], [937, 'Piernas'], [1024, 'Recorrido'], [1119, 'Esfera'],
    [1189, 'Cuerpo de luz'], [1267, 'Irradiar'], [1395, 'Cierre azul'],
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
    { t: 0, d: 0, pal: 'neutro', g: a7(0.3), h: a7(0), n: O8, br: 0.8, ta: 0.6, ca: 0.6, cpm: 4.5, amp: 0.8, ag: 0.3 },
    { t: 8, d: 8, amp: 0.95, cpm: 4 },
    { t: 36, d: 10, br: 0.65, amp: 0.5, cpm: 5 },
    { t: 58, d: 8, cpm: 7, amp: 0.4, br: 0.8 },
    // Pecho
    { t: 76, d: 14, pal: 'rosa', g: [0.2, 0.25, 0.7, 0.25, 0.2, 0.2, 0.2], n: one(3, 0.35), ca: 1 },
    { t: 97, d: 10, g: [0.2, 0.25, 0.8, 0.25, 0.2, 0.2, 0.2], n: one(3, 0.5) },
    // Luz (entra al inspirar, sale al espirar)
    { t: 139, d: 10, pal: 'luz', g: [0.45, 0.45, 0.5, 0.5, 0.45, 0.4, 0.4], br: 0.95, ag: 0.45, n: [0.15, 0, 0, 0.2, 0, 0, 0, 0] },
    { t: 147, d: 10, br: 1.05, g: [0.6, 0.6, 0.65, 0.6, 0.55, 0.5, 0.5], n: [0.3, 0, 0, 0.25, 0, 0, 0, 0], amp: 0.7 },
    { t: 163, d: 12, g: [0.65, 0.65, 0.7, 0.7, 0.65, 0.6, 0.6], n: [0.3, 0, 0, 0.3, 0, 0, 0, 0] },
    { t: 199, d: 14, g: [0.8, 0.8, 0.85, 0.85, 0.8, 0.75, 0.75], br: 1.15, n: [0.3, 0, 0.2, 0.45, 0.25, 0, 0, 0], ta: 0.9, ca: 1.1 },
    { t: 211, d: 10, pal: 'luz2', n: [0.35, 0, 0.25, 0.5, 0.3, 0.1, 0, 0] },
    { t: 257, d: 6, smoke: 0.7, g: [0.7, 0.7, 0.75, 0.75, 0.7, 0.65, 0.65] },
    // Cabeza: foco arriba, se vacía
    { t: 285, d: 8, smoke: 0, pal: 'luz', g: [0.95, 0.35, 0.3, 0.25, 0.22, 0.2, 0.2], n: [0.85, 0.6, 0, 0, 0, 0, 0, 0], br: 1.05, ta: 0.7, ca: 0.8, ag: 0.2 },
    { t: 303, d: 22, h: [0.85, 0, 0, 0, 0, 0, 0], pal: 'frio' },
    { t: 322, d: 10, g: [0.75, 0.3, 0.3, 0.25, 0.22, 0.2, 0.2], n: [0.6, 0.35, 0, 0, 0, 0, 0, 0] },
    { t: 366, d: 4, hold: 1 },
    // Cuello y garganta
    { t: 460, d: 10, hold: 0, g: [0.65, 0.95, 0.3, 0.25, 0.22, 0.2, 0.2], n: [0.35, 0.2, 0.9, 0, 0, 0, 0, 0] },
    { t: 466, d: 26, h: [0.85, 0.85, 0, 0, 0, 0, 0] },
    { t: 527, d: 4, hold: 1 },
    // Pecho y brazos
    { t: 578, d: 10, hold: 0, g: [0.3, 0.4, 0.95, 0.4, 0.25, 0.2, 0.2], ag: 0.95, n: [0.15, 0.1, 0.35, 0.9, 0, 0, 0, 0], ca: 1.2 },
    { t: 589, d: 10, ag: 1, ha: 1.3 },
    { t: 600, d: 30, h: [0.85, 0.85, 0.8, 0, 0, 0, 0], ah: 0.4 },
    { t: 642, d: 4, hold: 1 },
    // Abdomen y caderas
    { t: 703, d: 10, hold: 0, g: [0.25, 0.25, 0.5, 0.95, 0.75, 0.22, 0.2], ag: 0.4, ha: 1, n: [0, 0, 0.1, 0.35, 0.9, 0.55, 0, 0] },
    { t: 715, d: 26, h: [0.85, 0.85, 0.85, 0.85, 0.35, 0, 0] },
    { t: 766, d: 4, hold: 1 },
    // Base de la pelvis
    { t: 821, d: 10, hold: 0, g: [0.2, 0.2, 0.3, 0.5, 0.95, 0.35, 0.2], n: [0, 0, 0, 0, 0.35, 0.75, 0.9, 0] },
    { t: 835, d: 26, h: [0.85, 0.85, 0.85, 0.85, 0.85, 0.1, 0] },
    { t: 877, d: 4, hold: 1 },
    // Piernas y pies; cuerpo entero hueco
    { t: 937, d: 10, hold: 0, g: [0.25, 0.25, 0.3, 0.35, 0.5, 0.95, 0.9], n: [0, 0, 0, 0, 0, 0.35, 0.5, 0.9] },
    { t: 945, d: 22, h: a7(0.85) },
    { t: 958, d: 12, g: a7(0.5), br: 0.85, n: a8(0.25), ag: 0.5, ah: 0.7, spr: 1.04 },
    { t: 970, d: 10, pal: 'calida', hold: 1 },
    // Recorrido: seis anclas (entrecejo, garganta, pulmones, caderas, pelvis, pies) y repetición
    { t: 1024, d: 6, n: O8, g: a7(0.3), br: 0.7 },
    { t: 1037, d: 2, n: one(1, 0.95) },
    { t: 1043, d: 2, n: one(2, 0.95) },
    { t: 1047, d: 2, n: one(3, 0.95) },
    { t: 1051, d: 2, n: one(5, 0.95) },
    { t: 1055, d: 2, n: one(6, 0.95) },
    { t: 1058, d: 2, n: one(7, 0.95) },
    { t: 1062, d: 6, n: a8(0.15), g: a7(0.28), h: a7(0.95), br: 0.55 },
    { t: 1070, d: 3, n: one(1, 0.7) },
    { t: 1079, d: 3, n: one(2, 0.7) },
    { t: 1088, d: 3, n: one(3, 0.7) },
    { t: 1097, d: 3, n: one(5, 0.7) },
    { t: 1106, d: 3, n: one(6, 0.7) },
    { t: 1114, d: 3, n: one(7, 0.7) },
    // Esfera multicolor (pecho)
    { t: 1119, d: 8, hold: 0, n: O8, g: a7(0.22), h: a7(0.9), br: 0.5, ta: 0.35, ca: 0.45, ag: 0.2, ah: 0.8, spr: 1.03, pal: 'frio' },
    { t: 1151, d: 7, sp: 1, ss: 0.07, mu: 1 },
    { t: 1167, d: 6, sp: 1, ss: 0.08 },
    { t: 1180, d: 8, ss: 0.09 },
    // Cuerpo de luz: la esfera irradia y reconstruye
    { t: 1189, d: 20, sp: 1, ss: 0.12, g: a7(0.9), br: 1.1, ta: 0.9, ca: 1, ag: 0.9, ah: 0, mu: 0.5, pal: 'calida' },
    { t: 1199, d: 30, h: a7(0), spr: 1, ta: 1 },
    { t: 1214, d: 8, n: [0, 0, 0, 0.55, 0.2, 0, 0, 0] },
    // Irradiación radial
    { t: 1267, d: 10, sp: 0.6, ss: 0.1, n: O8 },
    { t: 1282, d: 8, rad: 0.9, spr: 1.06, dust: 1.8, mu: 0.2 },
    { t: 1306, d: 12, spr: 1.1, rad: 1, ca: 1.25, dust: 2.1, br: 1.2 },
    { t: 1361, d: 10, rad: 0.55, spr: 1.12 },
    { t: 1388, d: 8, rad: 0.9 },
    // Cierre azul: lapislázuli, absorción, fusión cabeza+pies al pecho, punto, silencio
    { t: 1395, d: 17, pal: 'lapis', rad: 0, mu: 0, spr: 1.06, br: 1.15 },
    { t: 1418, d: 6, ab: 0.9, dust: 1.2 },
    { t: 1425, d: 20, spr: 0.97, g: a7(0.95), ta: 1.1, br: 1.25, sp: 0.7 },
    { t: 1446, d: 5, ab: 0 },
    { t: 1450, d: 12, ha: 0, ca: 0.5, dust: 0 },
    { t: 1451, d: 22, melt: 1, sp: 1, ss: 0.1 },
    { t: 1458, d: 14, ta: 0 },
    { t: 1470, d: 10, ss: 0.012, ca: 0.1, br: 0.5 },
    { t: 1482, d: 11, sp: 0 },
    { t: 1494, d: 6, m: 0 },
  ],
};
