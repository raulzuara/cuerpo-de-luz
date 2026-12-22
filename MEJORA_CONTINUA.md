# Mejora continua · Cuerpo de Luz VR

Cuaderno vivo del bucle de automejora de 10 horas (22-12-2026 16:00 CET → 23-12-2026 02:00 CET).
Repositorio: `raulzuara/cuerpo-de-luz` · Publicación en vivo: https://raulzuara.github.io/cuerpo-de-luz/

## Principios innegociables
- **Intocables**: las vistas existentes (especialmente «Universo», «Negro», «Cosmos real», etc.) nunca se rompen ni se alteran en su comportamiento.
- **Comodidad estéreo en Quest**: en «Espacio profundo» y nuevas vistas espaciales, ninguna partícula ni polvo queda encima de la cara (distancia mínima >= 4,2 m).
- **Fluidez VR**: mantener 72–90 fps en Meta Quest (shaders ligeros, bajo overdraw, cero popping periférico).
- **Ergonomía VR**: botón de menú abajo a la izquierda siempre fiable con dedo/pinch/mando, y menú 2D funcional.

---

## Ronda 1 · 2026-12-22 16:18 CET

### Decisión tomada
Dar un salto visual y de confort estéreo a la vista **«Espacio profundo»** sustituyendo los sprites nebulares (propensos a popping periférico en VR y a overdraw) por una **bóveda nebular y Vía Láctea volumétrica procedural en shader 3D**, eliminando por completo el polvo cercano a la cara (`T.dust = 0`), añadiendo cúmulos estelares lejanos, estrellas fugaces muy sutiles a ~41 m y conectando la vista a los controles de **Brillo**, **Densidad** y **Velocidad**.

### Cambios realizados (`main.js`)
1. **Bóveda galáctica procedural 3D (`profDome`)**: shader ligero (ruido de valor 3D + FBM 3/2 octavas) con banda de la Vía Láctea, grietas de polvo oscuro, velos nebulares en zafiro/índigo/ámbar cálido, respiración imperceptible y micro-dithering anti-banding. Cero saltos al girar la cabeza en Quest y menor overdraw que los 88 sprites grandes previos.
2. **Cero partículas cerca de la cara**: `T.dust = 0` en `sceneTargets('espacio-profundo')` (antes 0.22 dejaba entrar polvo genérico desde 1,4 m). Todas las 4.100 estrellas permanecen estrictamente a `>= 4,2 m`.
3. **3 cúmulos estelares lejanos (24–36 m)**: 240 estrellas finas agrupadas en tres cúmulos naturales (azulado tipo Pléyades, globular blanco-marfil y cúmulo abierto cálido) como puntos serenos donde descansar la mirada.
4. **Estrellas fugaces lejanas y meditativas (`profMeteor`)**: 1 trazo muy suave cada ~16–30 s a ~41 m sobre el horizonte, con entrada y salida suaves.
5. **Controles conectados**: `Espacio profundo` responde ahora con suavidad a **Brillo**, **Densidad** (filtrado suave por estrella sin perder capas de paralaje) y **Velocidad**.

### Verificación
- `node --check main.js`: sintaxis limpia (`SYNTAX_OK`).
- Chromium headless con WebGL (Playwright):
  - 0 `pageerror`, 0 `console.error`.
  - `profundoGrp.visible === true`, `starCount: 4100`, `minStarDist: 4.201 m`, `envDust: 0`.
  - Captura visual verificada: cielo negro profundo, velo galáctico orgánico, estrellas nítidas y manos/orbe intactos.
  - Menú 2D (`#gear` → `#panel.open`) y menú VR (`vrMenu.toggle()`) operativos.
  - Cambio limpio por las 12 escenas principales sin errores.

### Siguientes hipótesis de mayor valor (próximas rondas)
1. **Nueva vista aditiva «Cúpula cósmica · Respiración estelar»**: un cielo profundo con un halo respiratorio sutil sincronizable (ritmo 4-6 o 5-5 lento) en el horizonte cósmico lejano que guía la respiración sin texto ni distracción.
2. **Paisaje sonoro cósmico procedimental opcional (Web Audio API)**: drone espacial binaural/estéreo ultra-sutil (armónicos cálidos + brisa cósmica filtrada, 0 KB de descarga) específico para las vistas de espacio cuando el sonido está encendido, con transición suave al entrar/salir.
3. **Ergonomía VR avanzada y calibración fina de espacio**: acceso rápido en el menú VR a controles directos de distancia/brillo/densidad estelar y feedback visual/háptico aún más claro al tocar el botón inferior izquierdo con el dedo.

### Idea de herramienta/recurso externo útil
- **Mapas estelares HDR/EXR reales (p. ej. ESO/NASA Deep Star Map en formato KTX2/Basis Universal)**: permitiría cargar fondos astronómicos de altísima precisión en GPU con compresión nativa para Quest (mucho menos VRAM que JPG 4K), si más adelante queremos llevar «Cosmos real» a resolución de telescopio.
