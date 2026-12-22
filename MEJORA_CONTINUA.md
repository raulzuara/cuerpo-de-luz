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

---

## Ronda 2 · 2026-12-22 16:44 CET

### Decisión tomada
Crear la nueva vista aditiva **«Respiración estelar»** (`respiracion-estelar`): cielo negro profundo con guía respiratoria cósmica sin texto. No se toca ninguna vista existente (Espacio profundo, Universo, etc. conservan su código y comportamiento).

### Cambios realizados
1. `main.js`: nuevo grupo `respGrp` independiente con bóveda (esfera 44 m, ruido de valor 3D ligero, dithering anti-banding), 3.400 estrellas 3D (60 % a 26–42 m, 40 % a 4,6–26 m; mínimo real 4,62 m) con temperatura de color física ámbar→blanco→azul, y halo-aurora anular abierto a 32 m en el horizonte (índigo-zafiro al inhalar, ámbar-turquesa al exhalar, aditivo, una sola capa).
2. Curva respiratoria fisiológica continua (inhalar 40 % / exhalar 60 %, cosenos suaves): las estrellas lejanas crecen y brillan suavemente al inhalar y se recogen al exhalar.
3. Controles: Brillo → cielo, estrellas y halo; Densidad → filtrado suave por estrella (umbral smoothstep, sin popping); Velocidad → periodo 10,8 s (lento, por defecto) · 9,6 s (medio) · 8 s (rápido), con transición de ritmo muy lenta.
4. `sceneTargets('respiracion-estelar')`: `dust = 0`, sin torso (manos intactas). Fundido de entrada/salida suave (alpha exponencial) y `respGrp.visible=false` fuera de la vista.
5. Menús: botón en `#opt-scene` de `index.html`; en el menú VR, la fila de y=370 pasa a 4 botones de 184 px (Espacio profundo · Respiración estelar · Universo que llega · Cosmos) sin solapes. URL `?fondo=respiracion`.

### Verificación
- `node --check main.js`: OK.
- Playwright + Chromium (SwiftShader WebGL): 0 pageerror, 0 console.error, `gl.getError() = 0`.
- `respGrp.visible = true`, 3.400 estrellas, distancia mínima 4,621 m, `env.dust → 0`.
- Ciclo: muestreo 12 s → breath 0,70→0,996→0,003→0,04, sin NaN, periodo 10,4→10,75 s convergiendo.
- `#gear` → `#panel.open` con el nuevo botón (0 solapes); `vrMenu.toggle()` abre (`isOpen = true`).
- Recorrido de 12 vistas (negro, universo, espacio-profundo, blanco, tonos, expansion, llega, abierto, atravesar, orilla, cosmos-real, respiración): 0 errores; el grupo nuevo se apaga en las demás.

### Siguientes hipótesis de mayor valor
1. Paisaje sonoro Web Audio sincronizado con la respiración (drone suave que sube al inhalar), solo con sonido activado.
2. Patrones respiratorios seleccionables en VR (4-6, 5-5 coherencia, 4-7-8) con retenciones suaves.
3. Háptica muy suave del mando al inicio de cada inhalación (opcional) para cerrar los ojos.

### Idea de herramienta/recurso externo
- Meta Quest Developer Hub / OVR Metrics Tool para medir fps y GPU reales en las gafas en lugar de SwiftShader.

---

## Feedback directo de Raúl en gafas VR · 2026-12-22 16:42 CET (aplicado inmediatamente)

### Lo que reportó Raúl tras probar en Meta Quest
1. **Botón inferior del menú VR atascado (no se podía desactivar):** al pellizcar los botones toggle inferiores («Frases de luz», «Manos que se deshacen», «La membrana»), se quedaban encendidos y no se podían quitar.
   - **Causa raíz:** Meta Quest dispara `selectstart` (controller) y `pinchstart` (hand) en el mismo gesto (~1 ms de diferencia); `vrMenu.toggle()` tenía deduplicación pero `vrMenu.press(i)` no, ejecutando el toggle dos veces seguidas.
   - **Arreglo:** deduplicación de `260 ms` por botón directamente en `vrMenu.press(i)`.
2. **Frases de luz sin difuminar del todo en el cielo:** las letras quedaban parcialmente visibles al final de su ciclo en vez de desaparecer por completo, y conviene que aparezcan hacia donde miras.
   - **Causa raíz:** `fpGlow.material.opacity` mantenía un piso `0.2` en `AdditiveBlending` hasta `u = 1.0`, y el shader `flMat` dejaba ~65 % de partículas sin llegar a `alpha = 0` antes del salto a la frase siguiente.
   - **Arreglo:** curva `smoothstep` a `0.0` exacto para letras y halo en `u = 0.50`, disolución completa del 100 % de partículas en `u = 0.88` con `visible = false` al bajar de `0.002`, y posicionamiento inicial (`frases.place()`) orientado hacia `camera.getWorldDirection`.
3. **«Un alrededor» en «Espacio profundo»:** Raúl valoró muy bien el espacio negro con las estrellas a distancia, pero notó un leve halo alrededor.
   - **Causa raíz doble:** (a) «La membrana» podía quedar activada sin poder quitarse por el bug #1; (b) la bruma ambiental `deepCloud` de `profDomeMat` iluminaba sutilmente todo el cielo de 360°.
   - **Arreglo:** eliminada la bruma global `deepCloud`, ceñida la Vía Láctea (`galHalo`) y suavizada un ~40 % la intensidad para conservar negro espacial puro fuera de la banda galáctica.
4. **Idea de Raúl — Playa en 8K real («Orilla realista»):** pidió llevar la foto HDRI de la playa a 8K porque en 2K aún se veía blanda en gafas.
   - **Implementado:** descargado el panorama master CC0 nativo `8192 × 4096` de «Secluded Beach» (Poly Haven) como `assets/orilla_cielo_8k.jpg` (con respaldo `assets/orilla_cielo_4k.jpg`) e integrada carga progresiva instantánea en `realismo.js`: muestra `2k` al instante y actualiza automáticamente a `8k` (con mipmaps + anisotropía) si `maxTextureSize >= 8192` (Quest 2/3/Pro), o `4k` si el límite es `4096`.
   - **Nota para siguientes rondas del bucle:** vigilar nitidez de la arena/agua frente al cielo 8K en `orilla-real` y priorizar siempre negro puro y limpieza visual en «Espacio profundo».
