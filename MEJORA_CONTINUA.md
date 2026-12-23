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

## Ronda 3 · 2026-12-22 17:19 CET

### Decisión tomada
Añadir un **paisaje sonoro cósmico procedimental binaural/estéreo** (Web Audio API, 0 KB de descarga, cero leaks) opcional y apagado por defecto, integrado de forma aditiva con el motor de audio espacial existente, sincronizado en fase exacta con la curva respiratoria de «Respiración estelar» y con *ducking* automático al reproducir guiones con voz.

### Cambios realizados
- `main.js` (motor `audio`):
  - **Capa A (drone armónico binaural)**: 4 armónicos senoidales (fundamental 64 Hz, quinta 96 Hz, octava 128 Hz, quinta alta 192 Hz) con desafinación binaural L/R de ~1,6 Hz (`StereoPannerNode` en `-0,78 / +0,78`) para calma profunda en gafas Quest.
  - **Capa B (brisa cósmica)**: buffer procedural de 4 s de ruido rosa/marrón con fundido cruzado en extremos (bucle sin costura), filtrado paso-banda/paso-bajo y paneo estéreo lento.
  - **Capa C (destellos armónicos cristalinos)**: pool fijo de 2 osciladores persistentes (0 creación/destrucción de nodos, cero leaks) con notas pentatónicas/cósmicas muy espaciadas (7,5–13 s) y envolvente suave con `setTargetAtTime`.
  - **Sincronización con «Respiración estelar»**: cuando `respState.alpha > 0,01`, el filtro paso-bajo (`185 → 540 Hz`), la envolvente (`0,62 → 1,0`) y el paso-banda de la brisa (`210 → 430 Hz`) siguen en fase exacta `respState.breath` (curva fisiológica 40 % inhalación / 60 % exhalación), permitiendo seguir el ritmo incluso con los ojos cerrados.
  - **Adaptación por escena y respeto al sonido previo**: peso `1,0` en `espacio-profundo` y `respiracion-estelar` (suavizando el drone corporal mono a `0,35` para evitar embarramiento), `0,75` en vistas espaciales, `0,45` en neutras y `0,30` en `orilla*`, con rampas `setTargetAtTime` sin clics ni `NaN`.
  - **Ducking automático con voz**: al reproducirse `espacio-de-sanacion` o `viaje-cosmico`, atenúa suavemente a `22 %` (`0,22`) y recupera `100 %` al pausar, finalizar o volver a personalizada.
  - **Preferencia y controles**: `prefs.paisajeCosmico` apagado por defecto (`false`), control `Paisaje cósmico (binaural)` en menú 2D (`index.html`) y botón `Paisaje cósmico` en la fila `OPCIONES` del menú VR (con deduplicación de 260 ms intacta).
- `index.html`: añadido selector `#opt-paisaje` (Apagado / Encendido) dentro de `#sec-snd`.

### Verificación
- `node --check main.js && node --check realismo.js`: exit 0 sin errores.
- Playwright + Chromium Headless + WebGL:
  - 0 `pageerror`, 0 `console.error`, `gl.getError() === 0`.
  - Estado por defecto confirmado: `prefs.paisajeCosmico === false`, `audio.cosmic.master === 0`.
  - Menú 2D (`#gear` → `#panel.open`) y activación/desactivación vía `#opt-paisaje`: `AudioContext` pasa a `running`, todos los parámetros finitos (0 `NaN`).
  - `espacio-profundo`: `sceneWeight = 1`, destellos y paneo activos sin errores.
  - `respiracion-estelar`: seguimiento exacto de `respState.breath` (valle `185 Hz / 0,62` → pico `540 Hz / 1,0` → exhalación `236,9 Hz / 0,676`).
  - Ducking con voz: `espacio-de-sanacion` y `viaje-cosmico` bajan a `0,22` al reproducir y vuelven a `1,0` al pausar o salir.
  - Menú VR: `vrMenu.toggle()` y `vrMenu.press()` verificados con deduplicación de 260 ms sobre el botón `Paisaje cósmico`.
  - Recorrido completo de 12 escenas principales (`negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `orilla-real`, `cosmos-real`, `blanco`, `tonos`, `expansion`, `llega`, `abierto`, `atravesar`) con 0 errores WebGL.

### Hipótesis de mayor valor para la Ronda 4
1. **Nitidez de arena y agua en «Orilla realista» frente al cielo 8K**: mejorar micro-relieve normal/especular del agua y detalle de la orilla para que estén a la altura del panorama 8K recién añadido en Quest 3.
2. **Estelas gravitatorias ultra-sutiles al mover las manos en «Espacio profundo» / «Respiración estelar»**: respuesta muy delicada de las manos de luz en vistas espaciales (sin acercar nunca partículas a la cara, respetando `min >= 4,2 m` y negro puro).
3. **Selector de ritmo respiratorio en «Respiración estelar»** (4-6 relajante vs. 5-5 coherencia cardíaca) desde el menú VR sin añadir ruido visual.

### Idea de herramienta / recurso externo útil
- **Resonance Audio (Web Audio SDK, open source de Google)** o impulsos IR sintéticos cortos de cámara reverberante (convolver de <1 s generado por código) si en futuras rondas se quisiera añadir cola espacial binaural a las voces guiadas sin subir peso de descarga.
---

## Ronda 4 · 2026-12-22 17:50 CET

### Decisión tomada
Elevar la **nitidez y el realismo de la arena y el agua en «Orilla realista»** (`realismo.js`) para ponerlos a la altura del cielo 8K recién incorporado a petición de Raúl, manteniendo un presupuesto GPU ligero (72–90 fps en Quest) y sin tocar ninguna de las vistas espaciales ni el menú VR.

### Cambios realizados (`realismo.js`)
1. **Anisotropía hasta 8× (`maxAniso`)**: subida del tope de `4` a `8` en texturas con mipmaps (`arena_color`, `arena_normal`, `agua_normal`, `orilla_cielo_8k` y planetas) para evitar el desenfoque en ángulos rasantes sobre la arena y el agua en Meta Quest.
2. **Arena PBR de doble frecuencia + película húmeda reflectante**:
   - Segundo muestreo rotado de `uSandN` a alta frecuencia (`suv * 2.85`) desvanecido con la distancia (`nearSand`) para grano táctil cercano sin aliasing lejano.
   - Película húmeda en la franja de marea (`wetFilm`) con normal suavizada y reflejo Fresnel del cielo 8K sobre la arena mojada, más micro-destellos sutiles de cuarzo en la arena cercana.
3. **Agua de 3 octavas (rizos capilares) y espuma orgánica en capas**:
   - Tercera octava de normales capilares (`w * 0.41`) con atenuación por distancia (`nearWater`) para nitidez de primer plano sin centelleo en el horizonte.
   - Atenuación de brillo solar lejano (`glintFade`) para mayor limpieza estereoscópica en VR, espuma de rompiente en tres capas (borde encajado + velo de reflujo + línea de ola) con tinte iluminado por el sol y fusión atmosférica más suave hacia el horizonte 8K.

### Verificación
- `node --check realismo.js && node --check main.js`: `SYNTAX_OK`.
- Google Chrome headless con WebGL (Playwright):
  - `0` `pageerror`, `0` `console.error`.
  - `orilla-real`: `loaded: 4`, `skyRes: "8k"`, `maxTex: 8192`, `realPlaneVis: true`, `skyDomeVis: true`, `uReady: 0.983`. Captura visual a brillo completo verificada: grano de arena nítido, reflejo húmedo en la orilla, rizos capilares definidos y horizonte integrado con el cielo 8K.
  - Menú 2D (`#gear` → `#panel.open === true`) y menú VR (`vrMenu.toggle()`) operativos.
  - Barrido completo de 13 escenas (`negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `orilla-real`, `orilla-rt`, `cosmos-real`, `blanco`, `tonos`, `expansion`, `llega`, `abierto`, `atravesar`) sin errores y con `espacio-profundo` intacto.

### Hipótesis de mayor valor para la Ronda 5
1. **Selector de ritmo respiratorio + háptica suave opcional en «Respiración estelar»**: elegir patrón 4-6 relajante, 5-5 coherencia cardíaca o 4-7-8 descanso desde el menú 2D/VR (sincronizado con el paisaje sonoro cósmico) y pulso háptico muy suave al iniciar cada inhalación para poder cerrar los ojos en Quest.
2. **Nueva vista aditiva «Horizonte infinito nocturno»**: cielo negro puro con estrellas a distancia (>= 4,5 m) reflejadas en un espejo de agua calma infinita bajo los pies, dando sensación de calma y profundidad estereoscópica sin nada cerca de la cara.
3. **Estelas gravitatorias ultra-sutiles en manos de luz para vistas espaciales**: respuesta orgánica muy delicada al mover las manos en «Espacio profundo» / «Respiración estelar» respetando negro puro y distancia mínima >= 4,2 m.

### Idea de herramienta / recurso externo útil
- **KTX2 / Basis Universal (`KTX2Loader` de Three.js + `toktx`)**: comprimir `orilla_cielo_8k` y texturas 4K en GPU-compressed ASTC/ETC1S reduciría a ~1/4 la VRAM y los tiempos de subida en Meta Quest sin perder nitidez 8K.

---

## Extra · 2026-12-22 18:15 CET · Vista dedicada «Playa 16K» (foto 360° pura)

### Decisión tomada
A petición directa de Raúl, añadir una vista dedicada **«Playa 16K»** (`playa-16k`, alias `?fondo=playa-16k`, `?fondo=playa16k`) de fotografía 360° real pura y dura a la máxima resolución real soportada en Meta Quest, sin partículas de cuerpo, sin polvo, sin estrellas y sin capa procedural de agua/arena.

### Técnica elegida
- **Fuente real 16K (`16384 × 8192`)**: `secluded_beach_16k.hdr` (Poly Haven, CC0), decodificado en float32 sin recorte (`max = 97.280`) y tonemappeado con Reinhard por luminancia (`exp = 3.3`, `wp = 8.0`) + curva sRGB exacta calibrada contra `secluded_beach.jpg` para preservar azules naturales del cielo, arena cálida y nubes sin quemar.
- **Cubemap 6 × `4096 × 4096` (100,7 Mpx efectivos)**: supera limpiamente el límite WebGL de `8192 px` por textura manteniendo el 100 % de la nitidez horizontal nativa de 16K (`4096 px` por cada 90° en el horizonte), con densidad uniforme sin distorsión polar y **cero costuras** gracias al filtrado hardware `TEXTURE_CUBE_MAP` de WebGL2 con mipmaps y anisotropía máxima.
- **Carga progresiva bajo demanda**: los 6 JPEG progresivos en `assets/playa16k/` (**14,27 MB** en total) solo se descargan al entrar en «Playa 16K», nunca en el arranque. Al seleccionar la vista aparece al instante `orilla_cielo_2k.jpg` y en cuanto cargan las 6 caras 4K hace una transición suave (`fade`) a la fotografía 16K pura.
- **Integración limpia**: sin tocar ninguna vista existente; disponible en el menú VR (pestaña Espacio → «Playa 16K») y en el panel 2D.

---

## Ronda 5 · 2026-12-22 18:22 CET · Nueva vista aditiva «Horizonte nocturno» (espejo infinito de agua negra + paralaje estéreo real)

### Decisión tomada
Añadir una nueva vista espacial aditiva, **«Horizonte nocturno»** (`horizonte-nocturno`, alias `?fondo=horizonte-nocturno`, `?fondo=horizonte`, `?fondo=espejo-estelar`, `?fondo=salar`), pensada para multiplicar la sensación de calma y profundidad estereoscópica en Meta Quest manteniendo intactas todas las vistas anteriores (`Espacio profundo`, `Respiración estelar`, `Universo`, `Orilla`, `Playa 16K`, etc.).

### Qué se ha cambiado
- **`main.js`**:
  - **Cielo negro puro con 3.600 estrellas a distancia segura (`>= 5,0 m`)**: hemisferio superior con temperaturas de color físicas (ámbar → blanco → azul), brillo gaussiano de núcleo nítido, parpadeo sutil, arco galáctico lejano ultradiscreto y tramado (*dithering*) 8-bit sin bandas. `dust: 0` y sin silueta de torso/brazos (manos de luz intactas).
  - **Reflejo estereoscópico real en 3D (`horReflStars`)**: en lugar de una textura plana en el suelo, las 3.600 estrellas se reflejan ópticamente en espacio 3D bajo el plano de agua (`y = 2 * waterY - starY`, con `waterY = -1,55 m`), aplicando Fresnel físico (reflejo intenso en ángulo rasante cerca del horizonte y suave bajo los pies), elongación vertical sutil y micro-rizos de agua, generando **paralaje binocular real** en VR (sensación tipo Salar de Uyuni nocturno).
  - **Espejo de agua calma infinita (`horWater`) + fugaces sincronizadas**: plano de agua obsidiana de 3 octavas analíticas muy lentas con ondas concéntricas suaves que se alejan bajo el usuario, y estrellas fugaces lejanas sincronizadas con su reflejo sobre el agua.
  - **Audio y menús**: integrado con peso `1.0` y atenuación de dron (`0.35`) en el paisaje sonoro cósmico binaural; añadido en el menú 2D (`index.html`) y en el menú VR (pestaña Espacio, reorganizando filas 3 y 4 en rejilla limpia de 4×2 botones cómodos de 184×50 px).
- **`index.html`**: nuevo botón `Horizonte nocturno` junto a `Respiración estelar`.

### Verificación
- `node --check main.js && node --check realismo.js`: `SYNTAX_OK`.
- Google Chrome headless con WebGL (Playwright):
  - `0` `pageerror`, `0` `console.error`.
  - `horizonte-nocturno`: `horVis: true`, `horAlpha: 1`, `starCount: 3600`, `minDist: 5.009 m`, `minStarY: 0.175`, `dust: 0`. Captura visual verificada: cielo negro puro estrellado, horizonte sutil infinito y reflejo 3D sobre el espejo de agua.
  - Menú 2D (`#gear` → `#panel.open === true`) y menú VR (`vrMenu.toggle()` abrir/cerrar) operativos.
  - Barrido completo de las 15 escenas (`negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `playa-16k`, `orilla-real`, `orilla-rt`, `cosmos-real`, `blanco`, `tonos`, `expansion`, `llega`, `abierto`, `atravesar`) sin errores y con `espacio-profundo` intacto.

### Hipótesis de mayor valor para la Ronda 6
1. **Selector de ritmo respiratorio + háptica suave opcional en «Respiración estelar»**: elegir patrón 4-6 relajante, 5-5 coherencia cardíaca o 4-7-8 descanso desde el menú 2D/VR (sincronizado con el paisaje sonoro cósmico) y pulso háptico muy suave al iniciar cada inhalación para poder cerrar los ojos en Quest.
2. **Estelas gravitatorias ultra-sutiles en manos de luz para vistas espaciales**: respuesta orgánica muy delicada al mover las manos en «Espacio profundo» / «Horizonte nocturno» / «Respiración estelar» respetando negro puro y distancia mínima `>= 4,5 m`.
3. **Ajuste fino de altura/distancia del horizonte y brillo estelar desde el menú VR**: controles rápidos de densidad/brillo también accesibles en VR sin salir de las gafas.

---

## Banco de 15 Paisajes 16K · 2026-12-22 18:45 CET

### Decisión tomada
Crear una nueva pestaña dedicada **«Paisajes 16K»** en el menú VR (y su sección homónima en el panel 2D) con **15 paisajes naturales soleados y luminosos en 16K reales** (fotografía 360° pura de Poly Haven CC0, sin partículas ni efectos encima), manteniendo 100 % intactas todas las vistas existentes.

### Curación y pipeline 16K
- Revisión visual por hojas de contactos de 68 HDRIs exteriores ≥16K de Poly Haven, descartando entornos grises, urbanos o secos.
- Selección final de 15 paisajes muy luminosos: **Cala escondida** (reutilizando `assets/playa16k/`), **Playa de Mondello**, **Bahía de rocas**, **Lago luminoso**, **Lago al alba**, **Bosque de rayos**, **Sendero tropical**, **Pinar soleado**, **Bosque verde**, **Cascada secreta**, **Valle alpino**, **Cima de abetos**, **Mirador de pinos**, **Pradera esmeralda** y **Estanque zen**.
- Decodificación HDR float32 (`16384×8192`) + tonemapping Reinhard por luminancia calibrado contra la referencia tonemapped de Poly Haven + sRGB exacto + proyección bilineal a cubemap **6 × 4096 × 4096** (JPEG progresivo q=78) + previo instantáneo `2048×1024` (`prev.jpg`).
- **Carga 100 % bajo demanda y gestión de VRAM**: cero descargas al arrancar; al cambiar de paisaje 16K o salir a otra vista, se invoca `.dispose()` sobre las 6 texturas cubemap previas y el previo anterior, con control de token asíncrono para evitar fugas de memoria en Meta Quest.
- Soporte de URL directa `?fondo=paisaje:<slug>` (manteniendo `?fondo=playa-16k` sin cambios).

---

## Ronda 6 · 2026-12-22 18:51 CET

### Decisión tomada
Implementar la hipótesis #1 de mayor valor experiencial en **«Respiración estelar»**: **selector de ritmo respiratorio (4-6 Relajante, 5-5 Coherencia, 4-7-8 Descanso) + Háptica suave opcional en mandos VR**, completamente sincronizado con la bóveda/halo luminoso y el paisaje sonoro cósmico procedimental, accesible tanto desde el menú 2D como desde el menú VR sin recargar la interfaz ni tocar ninguna otra vista.

### Cambios realizados
- **Ritmos fisiológicos C¹ y transición sin saltos (`main.js`)**:
  - Definido `RESP_RHYTHMS` con tres ritmos: `4-6` (4 s inhalar, 0 s mantener, 6 s exhalar · ciclo 10 s, defecto retrocompatible), `5-5` (5 s inhalar, 0 s mantener, 5 s exhalar · coherencia cardíaca 10 s) y `4-7-8` (4 s inhalar, 7 s meseta luminosa estable en apogeo `breath = 1.0`, 8 s exhalar · descanso profundo 19 s).
  - Al cambiar de ritmo se remapea la fase equivalente (`respRemapPhase`) y se interpola suavemente el brillo/amplitud (`_transBlend`) para eliminar saltos bruscos (delta de transición medido: `0.0001`).
  - Soportados parámetros opcionales de URL `?ritmo=4-6|5-5|4-7-8` y `?haptica=on|off` además de persistencia en `localStorage`.
- **Sincronización con paisaje sonoro cósmico (`main.js`)**:
  - `audio.update` sigue exactamente `respState.breath` en los tres ritmos y añade un sutil trémolo armónico durante la retención (`stage === 'hold'`) de 4-7-8 (filtro pasa-bajos abriendo hasta ~551 Hz en apogeo y bajando a ~202 Hz al final de la exhalación).
- **Háptica suave en mandos VR (`main.js`)**:
  - Toggle `prefs.respHaptica` (encendido por defecto, conmutable con 1 toque).
  - `pulseRespHaptics` solo dispara en `respiracion-estelar` con sesión XR activa y mandos con `hapticActuators` (o `vibrationActuator`): inhalación `0.16 / 90 ms`, retención `0.05 / 40 ms`, exhalación `0.08 / 65 ms`, siempre bajo `try/catch` silencioso para 0 errores en hand tracking o navegador 2D.
- **UI 2D y Menú VR (`index.html`, `main.js`)**:
  - Añadido bloque contextual `#sec-resp` en `#panel` (visible al elegir *Respiración estelar*) con selector de ritmo y toggle de háptica.
  - Integrada fila contextual en la pestaña *Espacio* de `vrMenu` (`y=428`) con 4 botones ergonómicos (`4-6 · Relajante`, `5-5 · Coherencia`, `4-7-8 · Descanso`, `Háptica VR`), sin solapar ningún botón (28 botones, 0 solapes).
  - Expuestos `chooseRespRitmo`, `chooseRespHaptica`, `RESP_RHYTHMS` y los campos de inspección (`rhythm`, `stage`, `period`, `hapticsEnabled`, `hapticCount`) en `window.__cuerpoLuz`.

### Verificación
- `node --check main.js && node --check realismo.js`: OK.
- **Playwright + Chromium headless WebGL**:
  - `0 pageerror` y `0 console.error`.
  - Menú 2D (`#gear` → `#panel.open`, `#sec-resp` visible, clics de ritmo y háptica) y Menú VR (`vrMenu.toggle()`, 28 botones con `0` solapes, pulsación directa de `4-7-8`, `5-5` y `Háptica VR`): OK.
  - Curvas medidas: `4-6` (4 s / 0 s / 6 s, periodo 10 s), `5-5` (5 s / 0 s / 5 s, periodo 10 s), `4-7-8` (4 s / 7 s meseta estable `[1, 1]` / 8 s, periodo 19 s); distancia mínima de estrellas preservada en `4.6 m`.
  - Háptica verificada con sesión XR simulada: dispara `0.16/90 ms`, `0.05/40 ms`, `0.08/65 ms` cuando está ON y `0` pulsos cuando está OFF.
  - Paisaje sonoro cósmico sincronizado (`audioState: running`, `551 Hz` en retención vs `202.1 Hz` en exhalación).
  - Barrido sin errores por `espacio-profundo`, `horizonte-nocturno`, `respiracion-estelar`, `playa-16k` y `paisaje:lakeside`.

### Hipótesis de mayor valor para la Ronda 7
1. **Temporizador suave de sesión en VR (5 / 10 / 15 / 20 min) con cierre armónico**: permite elegir duración desde el menú VR y cierra la práctica con una campana armónica y atenuación gradual, ideal para usar «Respiración estelar» o «Horizonte nocturno» antes de dormir sin mirar el reloj.
2. **Modo «Cielo puro sin UI» / atenuación progresiva del cuerpo de luz desde el menú VR**: control rápido de presencia del cuerpo de luz (100 % / sutil / solo entorno) para alternar entre meditación corporal y contemplación pura en *Espacio profundo*, *Horizonte nocturno* o *Paisajes 16K*.
3. **Ajuste fino en VR de brillo estelar y densidad del cielo**: controles rápidos (+ / −) en el menú VR para calibrar la intensidad en Quest 2 vs Quest 3 sin volver al menú 2D.
---

## Ronda 7 · 2026-12-22 19:20 CET

### Decisión tomada
Implementar la hipótesis #1 de mayor valor experiencial de `MEJORA_CONTINUA.md`: **Temporizador suave de sesión en VR y 2D (Sin límite / 5 / 10 / 15 / 20 min) con cierre armónico binaural, atenuación gradual y aviso háptico sutil**, manteniendo intactas al 100 % todas las vistas existentes cuando está apagado (valor por defecto: `Sin límite / 0`) y sin añadir ningún HUD flotante sobre el cielo inmersivo.

### Cambios realizados
- **Controlador `sessionTimer` y velo visual sereno (`main.js`)**:
  - Duraciones de 1 toque: `Off` (Sin límite), `5 min`, `10 min`, `15 min`, `20 min`, más parámetro opcional de URL `?timer=5|10|15|20` (defecto `0`).
  - En los últimos **14 s** (`phase = 'fading'`), aplica atenuación C¹ en coseno (`audioAtten: 1 → 0`) al paisaje sonoro cósmico y al drone corporal (sin cortes ni clics) y silencia los destellos cristalinos finales.
  - Al llegar a `00:00` (`phase = 'completed'`): dispara el cuenco armónico binaural, emite un pulso háptico muy suave en mandos VR (`0.14 / 120 ms` + eco `0.07 / 80 ms` bajo `try/catch` silencioso) y despliega un velo oscuro progresivo estereoscópico (`renderOrder = 40`, opacidad máx. `0.72`, ~28 % de brillo residual en calma; nunca destello blanco).
  - El velo se deshace con suavidad automática al abrir el menú (2D o VR), al cambiar de escena o al pulsar «Continuar / Reiniciar».
- **Cuenco armónico binaural procedimental (`main.js`)**:
  - Nuevo método `audio.playClosingBell()` 100 % Web Audio API (cero dependencias): fundamentales binaurales cálidas `216 Hz` / `217.5 Hz` (paneo ±0,35) + armónicos `432 Hz`, `648.6 Hz` y `864.8 Hz` filtrados por pasa-bajos suave (`1400 → 520 Hz`), ataque de `0.18 s` y decay exponencial de `7.4 s` con desconexión limpia automática.
- **Menú VR (`main.js`) y Menú 2D (`index.html`, `main.js`)**:
  - Añadida nueva pestaña **«Sesión»** en la barra superior de `vrMenu` (4 pestañas equilibradas de `181 px` con `8 px` de separación en modo Personalizada y Guiada), mostrando cuenta atrás `MM:SS` + barra de progreso cuando está activo y estado **«Sesión completada»** con botones **«Continuar»** y **«Reiniciar»** al finalizar.
  - Añadido bloque `#sec-timer` en `#panel` (2D) con cuenta atrás en vivo `#v-timer` y acciones contextuales `#opt-timer-act`.
  - Expuestos `setSessionTimer`, `sessionTimer` y `SESSION_TIMER_MINS` en `window.__cuerpoLuz`.

### Verificación
- `node --check main.js && node --check realismo.js`: exit `0`.
- **Playwright + Google Chrome headless WebGL**:
  - `0 pageerror`, `0 console.error`, `gl.getError() === 0`.
  - Estado por defecto: `phase: "idle"`, `minutes: 0`, `audioAtten: 1`, `visualDim: 0`, `veilVisible: false`.
  - Parámetro de URL `?timer=15`: arranca directamente en `running` (`15:00`, `900 s`).
  - Menú 2D: `#gear` abre `#panel.open`, selección `5 min` muestra cuenta atrás `05:00` y `Sin límite` cancela limpio.
  - Menú VR (`?menu3d=1`): `vrMenu.toggle()` abre y cierra limpio; **0 solapes** en las **14 configuraciones de pestañas y submodos** (`espacio` ×5, `energia`, `paisajes`, `sesion` ×3 estados, `guiada` ×4 pestañas); pulsación directa `vrMenu.press()` verificada en `10 min`, `Continuar`, `5 min` y `Off`.
  - Ciclo completo verificado: `running` (`audioAtten: 1`, `cosmicMaster: 0.038`) → `fading` (`audioAtten: 0.587`, `cosmicMaster: 0.0223`, `nanCheck: true`) → `completed` (`audioAtten: 0`, `bellCount: 1`, `hapticCount: 1` con `0.14 / 120 ms`, `visualDim: 0.608`, `veilVisible: true`, `nanCheck: true`) → apertura de menú levanta el velo (`visualDim: 0.0023`) mostrando `Sesión completada` → «Continuar» restaura `idle`, `audioAtten: 0.991 → 1.0` y `veilVisible: false`.
  - Barrido completo de vistas existentes (`negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `playa-16k`, `orilla-real`, `cosmos-real`, `blanco`, `tonos`): `glError === 0` y `espacio-profundo` intacto (`4100` estrellas visibles).

### Hipótesis de mayor valor para la Ronda 8
1. **Presencia del cuerpo de luz desde el menú VR (100 % / Sutil / Solo entorno)**: selector de 1 toque en la pestaña *Sesión* o *Energía* para atenuar o esconder el cuerpo de luz y alternar instantáneamente entre meditación corporal y contemplación pura en *Espacio profundo*, *Horizonte nocturno* o *Paisajes 16K*.
2. **Calibración rápida en VR de brillo y volumen/paisaje sonoro (+ / −)**: controles directos en el menú VR para ajustar comodidad nocturna entre Quest 2 (LCD) y Quest 3 sin salir al panel 2D.
3. **Presets de sesión en 1 toque («Dormir 15 min», «Coherencia 5 min», «Pausa 10 min»)**: combinaciones rápidas de vista + ritmo respiratorio + paisaje sonoro + temporizador suave desde la pestaña *Sesión* para entrar en práctica con un único gesto.

---

## Ronda 8 · 2026-12-22 20:05 CET

### Decisión tomada
Implementar la hipótesis #1 de la Ronda 7: **control de Presencia del cuerpo de luz** («Plena · 100%» · «Sutil · 35%» · «Solo entorno») desde el menú VR (pestaña *Sesión*) y el panel 2D, con defecto `plena` 100 % idéntico al comportamiento anterior.

### Cambios realizados
- **Controlador `bodyPresence` (`main.js`)**: modos `plena` (1.0), `sutil` (0.35), `entorno` (0.0); transición exponencial (`k = 3.2 s⁻¹`, guarda anti-NaN, snap a < 0.0005). Se aplica justo antes de `renderer.render` multiplicando `uAlpha`/`uOp` de los objetos del cuerpo (cuerpo, manos, núcleo/orbe, polvo corporal, torso y reflejos, cuerpo guiado, membrana) y se restaura justo después, sin tocar la lógica existente. En `plena` no hace nada (cero coste). Por debajo de `0.004` oculta las mallas (`visible = false`) para ahorrar GPU en Quest. El menú VR, su orbe inferior izquierdo, rayos y cursores **no** están en la lista y nunca se tocan.
- **Persistencia** en `prefs.presencia` (localStorage) + URL `?presencia=plena|sutil|entorno` (defecto `plena`).
- **Menú VR**: fila de 3 botones (y=486, 242 px, separación 11 px) en la pestaña *Sesión*, con el bloque temporizador compactado (duraciones a y=334/56 px, acciones a y=402/50 px, nota a 13 px en y=561).
- **Panel 2D**: sección `#sec-presencia` (`#opt-presencia`, `#v-presencia`) sincronizada bidireccionalmente con el menú VR.
- **Hooks**: `setBodyPresence`, `bodyPresence` (mode/factor/hidden), `BODY_PRESENCE_MODES` en `window.__cuerpoLuz`.

### Verificación
- `node --check main.js && node --check realismo.js`: exit 0.
- Playwright-core + Google Chrome headless (WebGL SwiftShader) contra servidor HTTP local (puerto efímero, cerrado al terminar): **0 pageerror, 0 console.error, gl.getError() = 0**.
- Defecto: `mode: plena, factor: 1, hidden: false`.
- URL: `?presencia=sutil` → 0.35; `?presencia=entorno` → 0, `hidden: true`.
- Panel 2D (`#gear` → `#panel.open`): Sutil → 0.381 (2,5 s), Solo entorno → 0.015, Plena → 0.945, convergencia monótona sin NaN; `aria-pressed` sincronizado.
- Menú VR (`?menu3d=1`): **0 solapes** y todos los botones dentro del lienzo 820×580 en 10 configuraciones (espacio 25, energía 20, paisajes 23, sesión idle/running 17, guiada guía 11/espacio 25/paisajes 23/sesión 17). `vrMenu.press()` en Sutil (0.387), Solo entorno (0.022) y Plena (0.980), sin NaN. En `entorno` el menú se cierra y el orbe inferior izquierdo sigue visible (`orbA 0.22`) y reabre el menú.
- Barrido en modo `entorno`: negro, universo, espacio-profundo, respiracion-estelar, horizonte-nocturno, playa-16k, orilla-real, cosmos-real, paisaje:lakeside → gl 0, sin errores; espacio-profundo **4100 estrellas**, `T.dust = 0` intacto.

### Hipótesis de mayor valor para la Ronda 9
1. **Calibración rápida en VR de brillo y volumen (+ / −)** para Quest 2 vs Quest 3 sin pasar al panel 2D.
2. **Presets de sesión en 1 toque** («Dormir 15 min» = Horizonte nocturno + Solo entorno + 4-7-8 + temporizador 15; «Coherencia 5 min»; «Pausa 10 min»).
3. **Presencia automática ligada al temporizador**: bajar suavemente a «Sutil» en los últimos minutos y a «Solo entorno» al cierre armónico.
---

## Ronda 9 · 2026-12-22 20:18 CET

### Decisión tomada
Implementar **Presets de sesión en 1 toque («Sesiones rápidas»)** en el menú VR (pestaña *Sesión*), el panel 2D (`#panel`) y por URL (`?preset=...`), permitiendo lanzar las 4 prácticas clave de Raúl en un solo gesto sin alterar el arranque por defecto ni romper ninguna vista ni control existente.

### Cambios realizados
- **Presets definidos (`SESSION_PRESETS` en `main.js`)**:
  1. `espacio-10` (*Espacio · 10 min*): `espacio-profundo` + presencia `entorno` (Solo entorno) + sonido cósmico ON + temporizador `10` min.
  2. `coherencia-5` (*Coherencia · 5 min*): `respiracion-estelar` + ritmo `5-5` + presencia `sutil` (35 %) + sonido cósmico ON + temporizador `5` min.
  3. `dormir-15` (*Dormir · 15 min*): `horizonte-nocturno` + ritmo `4-7-8` + presencia `entorno` + sonido cósmico ON + temporizador `15` min.
  4. `pausa-5` (*Playa · 5 min*): `playa-16k` + presencia `entorno` + sonido cósmico OFF (contemplación natural pura, manteniendo el cuenco de cierre si el sonido general está activo) + temporizador `5` min.
- **Lógica de estado y URL (`main.js`)**:
  - `applySessionPreset(id, opts)` coordina escena, ritmo respiratorio (cuando aplica), presencia del cuerpo de luz, paisaje sonoro cósmico y temporizador de forma atómica.
  - Desmarca automáticamente `activePreset = null` si el usuario cambia manualmente de escena, presencia, ritmo/paisaje incompatible o apaga/cancela el temporizador, para que la UI nunca mienta.
  - Soporte seguro de `?preset=espacio-10|coherencia-5|dormir-15|pausa-5` en la URL sin errores de autoplay y sin sobrescribir `localStorage`; aplica `snap` inmediato de presencia para evitar destellos al arrancar en modo `entorno`.
  - Compatible con modo Guiada sin interrumpir `guided` ni alterar el modo de meditación activo.
- **Menú VR (`vrMenu`, lienzo 820×580)**:
  - Añadido soporte de subtítulo opcional (`o.sub`) en `button()` para mostrar título + resumen de cada preset con buena legibilidad en Quest.
  - Reorganizada la pestaña *Sesión* con una fila superior de 4 botones ergonómicos de sesiones rápidas (`y=206..268`), tarjeta de temporizador (`y=280..346`), duraciones (`y=356..402`), acciones/sonido (`y=412..456`) y presencia (`y=488..536`), logrando **0 solapes** y todos los botones dentro de 820×580.
- **Panel 2D (`index.html`, `main.js`) y hooks**:
  - Añadida sección `#sec-presets` (`#opt-presets`, `#v-preset`) en la parte superior de `#panel`, sincronizada bidireccionalmente con `vrMenu` vía `aria-pressed`.
  - Expuestos `SESSION_PRESETS`, `applySessionPreset` y getter `activePreset` en `window.__cuerpoLuz`.

### Verificación
- `node --check main.js && node --check realismo.js`: exit 0.
- **Playwright-core + Google Chrome headless (WebGL SwiftShader)** contra servidor HTTP local en puerto efímero (cerrado al terminar): **0 pageerror, 0 console.error, gl.getError() = 0**.
- **Arranque por defecto**: `activePreset: null`, `scene: negro`, `presencia: plena` (`factor: 1`), `timerPhase: idle`.
- **URL `?preset=dormir-15`**: `activePreset: dormir-15`, `scene: horizonte-nocturno`, `presencia: entorno` (`factor: 0`, `hidden: true`), `respRitmo: 4-7-8`, `paisajeCosmico: true`, `timer: 15 min running`, 0 errores.
- **Panel 2D**: `#gear` abre `#panel.open`; clics en los 4 presets verificados uno a uno con `aria-pressed="true"`; cambio manual de escena, presencia o apagado de temporizador limpia `activePreset` a `null`.
- **Menú VR (`?menu3d=1`)**: `vrMenu.toggle()` abre/cierra limpio; **0 solapes** y 0 botones fuera de 820×580 en las 14 configuraciones probadas (Personalizada: espacio 25, espacio-resp 29, energía 20, paisajes 23, sesión idle/running/completed 21; Guiada: guía idle 11/run 14, espacio 29, paisajes 23, sesión idle/running/completed 21). `vrMenu.press()` en los 4 presets OK; en modo Guiada mantiene `guided.state === 'run'`; en modo `entorno` el orbe inferior izquierdo sigue visible (`orbA: 0.226`) y reabre el menú.
- **Barrido de regresión**: `negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `playa-16k`, `orilla-real`, `cosmos-real`, `paisaje:lakeside` → `gl.getError() = 0`, 0 errores; `espacio-profundo` intacto (**4100 estrellas**, `T.dust = 0.0`) y `respiracion-estelar` con distancia mínima de estrellas `4.621 m >= 4.6 m`.

### Hipótesis de mayor valor para la Ronda 10
1. **Calibración rápida en VR de brillo y volumen (+ / −)** en la pestaña *Sesión* o *Energía* para ajustar al instante Quest 2 vs Quest 3 sin salir al panel 2D.
2. **Transición automática de presencia al final del temporizador**: opción suave para bajar de *Plena* a *Sutil* en los últimos 2 minutos y a *Solo entorno* en el cierre armónico, profundizando la disolución final.
3. **Preset personalizable «Mi favorito» guardado en `localStorage`**: botón de 1 toque para memorizar la combinación actual de escena, ritmo, sonido, presencia y duración del usuario.

---

## Ronda 10 · 2026-12-22 20:45 CET

### Decisión tomada
Implementar la hipótesis #1 de la Ronda 9: **Calibración rápida en VR de Brillo y Volumen (− / +)** dentro de la pestaña *Sesión* del menú VR (disponible tanto en modo *Personalizada* como en *Guiada*), sincronizada bidireccionalmente con los deslizadores del panel 2D y extendida también a **Playa 16K y los 15 Paisajes 16K**, para ajustar comodidad nocturna/diurna entre Quest 2 (LCD) y Quest 3 sin quitarse las gafas ni salir de inmersivo.

### Cambios realizados
- **Controles VR de Brillo y Volumen (`main.js`, pestaña *Sesión*, lienzo 820×580)**:
  - Reorganizado el ritmo vertical de la pestaña *Sesión* (sin solapes, botones táctiles de 42–54 px) para incorporar la franja **CALIBRACIÓN VR · BRILLO Y VOLUMEN** en `y=496..546`:
    - **Brillo** (`40 % – 140 %`, paso `10 %`): botones `−` y `+` (se deshabilitan al llegar al mínimo/máximo) y píldora central con porcentaje en vivo que devuelve al `100 %` en 1 toque.
    - **Volumen** (`0 % – 100 %`, paso `10 %`): botones `−` y `+` y píldora central para silenciar/activar sonido al instante; pulsar `+` estando en silencio reactiva automáticamente el audio.
  - Helpers `setBrightness`, `nudgeBrightness`, `setVolume` y `nudgeVolume` expuestos en `window.__cuerpoLuz`, persistiendo en `localStorage` sin desactivar el preset activo.
  - Sincronización bidireccional con los deslizadores 2D `#p-brillo` y `#p-volumen` (`vrMenu.dirty()` al moverlos).
  - Soporte opcional de parámetros URL `?brillo=0.6&volumen=50` (acepta formato decimal o porcentaje, acotado de forma segura).
- **Extensión de brillo a Paisajes 16K y Playa 16K (`realismo.js`)**:
  - Añadido uniforme `uBright` (defecto `1.0`) al shader de `playaDome` para que atenuar el brillo en VR suavice también las playas y bosques soleados 16K en sesiones nocturnas; al `100 %` es 100 % idéntico a la versión anterior.

### Verificación
- `node --check main.js && node --check realismo.js`: exit `0`.
- **Playwright-core + Google Chrome headless (WebGL SwiftShader)** contra servidor HTTP local efímero (cerrado al terminar): **0 pageerror, 0 console.error, gl.getError() = 0**.
- **Arranque por defecto**: `brightness: 1`, `volume: 0.2`, `sound: true`, `glErr: 0`.
- **URL `?brillo=0.6&volumen=50`**: arranca en `brightness: 0.6`, `volume: 0.5`, 0 errores.
- **Menú VR (`?menu3d=1`)**: `vrMenu.toggle()` abre, cierra y reabre limpio; **0 solapes y 0 botones fuera de 820×580** en las 10 configuraciones probadas (*Personalizada*: espacio 25, espacio-resp 29, energía 20, paisajes 23, sesión idle 27, sesión running 27; *Guiada*: guía 11, espacio 29, paisajes 23, sesión idle 27).
- **Pulsación VR (`vrMenu.press`)**:
  - Brillo: `1.0 → 0.9 → 0.8` (sincronizado con `#p-brillo = 0.8`), reset central → `1.0`, `+` → `1.1`, botones `−`/`+` deshabilitados en límites `0.4` y `1.4`, deslizador 2D → `0.75` reflejado al instante.
  - Volumen: `0.2 → 0.3` (sincronizado con `#p-volumen = 0.3`), toque central → silencia (`sound: false`), `+` desde silencio → reactiva sonido (`sound: true`, `0.4`).
- **Playa 16K / Paisajes 16K**: `playaDome.material.uniforms.uBright` sigue exactamente `0.6` y `1.0`.
- **Barrido de regresión**: `negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `playa-16k`, `orilla-real`, `cosmos-real` → `gl.getError() = 0`; `espacio-profundo` intacto (**4100 estrellas**).

### Hipótesis de mayor valor para la Ronda 11
1. **Preset personalizable «Mi favorito» guardado en `localStorage`**: botón de 1 toque en la pestaña *Sesión* (y panel 2D) para memorizar y relanzar la combinación personal exacta de Raúl (escena, ritmo respiratorio, sonido, presencia, temporizador, brillo y volumen).
2. **Transición automática de presencia en los últimos minutos del temporizador**: opción suave para bajar de *Plena* a *Sutil* y a *Solo entorno* al acercarse el cierre armónico, profundizando la disolución final.
3. **Nueva vista aditiva «Cúpula de aurora serena» o «Polvo de galaxia lejano»**: cielo nocturno estereoscópico con cintas de luz ultra lentas en el cenit y estrellas a > 5 m (cero partículas cerca de la cara), ampliando el catálogo espacial que más valor da a Raúl.

---

## Ronda 11 · 2026-12-22 21:21 CET

### Decisión tomada
Implementar la hipótesis #3 de la Ronda 10 como nueva vista espacial **100 % aditiva «Aurora cósmica» (`aurora-cosmica`)**: cielo negro profundo con estrellas de halo físico y cortinas de aurora estereoscópicas en la bóveda, sin tocar ninguna vista existente.

### Cambios realizados
- **Escena nueva (`main.js`, grupo `aurGrp` anclado a `head`, fundido de entrada/salida 0,65 s)**:
  - Cúpula negra profunda (R 130 m) con resplandor verdoso difuso casi imperceptible bajo las cortinas, neblina de horizonte lejana y dithering anti-banding.
  - **2600 estrellas** a **6–110 m** (mínimo medido 6,83 m; cero partículas cerca de la cara) con temperatura de color realista (azul-blanco 38 %, blanco cálido 42 %, dorado pálido 20 %), núcleo gaussiano + halo suave y parpadeo muy lento (0,12–0,34 rad/s) calculado en GPU.
  - **4 cortinas de aurora** (`CylinderGeometry` abierta en arco) a radios **18 / 28 / 40 / 55 m** y alturas **+4 m a +26 m** → paralaje estéreo real en Quest. Shader GLSL propio y ligero (ruido 1D de valor, sin raymarching): estriaciones verticales (rayos de cortina), pliegues lentos, ondulación orgánica en el vértice ultra lenta, gradiente de altitud esmeralda → turquesa → índigo/violeta, bordes difuminados por los 4 lados, blending aditivo calibrado oscuro (×0,20).
  - Anillo de neblina de horizonte muy tenue a 95 m.
  - Todos los shaders con `uBright` (= `prefs.brightness`); cero asignaciones por frame en `updateAurora`.
- **Integración**: `SCENES`/`SCENE_NAMES`, tema de fondo, URL `?fondo=aurora-cosmica` (alias `aurora`, `aurora-boreal`), silueta de torso oculta como en las demás vistas espaciales (las manos y presencia Plena/Sutil/Solo entorno siguen funcionando), paisaje sonoro cósmico con peso 1,0 y suavizado 0,35 igual que Horizonte nocturno, compatible con `sessionTimer`.
- **Menú VR (pestaña Espacio)**: la fila `y=370` pasa de 4 a 5 botones de 144 px (Espacio profundo · Resp. estelar · Horizonte · **Aurora cósmica** · Universo llega).
- **Panel 2D**: botón `data-scene="aurora-cosmica"` tras *Horizonte nocturno*.
- **Hooks**: `window.__cuerpoLuz.auroraInfo` (`starCount`, `minStarDist`, `curtainCount`, `minCurtainRadius`, `curtainRadii`, `uBright`, `alpha`, `visible`), más `aurGrp`, `aurState`, `aurStarGeo`, `aurCurtains`, `updateAurora`.

### Verificación
- `node --check main.js && node --check realismo.js`: exit 0.
- **Playwright-core 1.59.1 + Google Chrome headless (SwiftShader)**, servidor local efímero (cerrado): **0 pageerror, 0 console.error, gl.getError() = 0** en todas las cargas.
- Panel 2D: `#gear` → `#panel.open`; clic en *Aurora cósmica* → escena activa, `aria-pressed="true"`, grupo visible.
- `?fondo=aurora-cosmica`: `starCount 2600`, **`minStarDist 6.831 m`**, `curtainCount 4`, `minCurtainRadius 18`, alpha 0,999.
- Brillo 0,6 / 1,2 → `uBright` de cortinas y estrellas 0,6 / 1,2.
- Menú VR (`?menu3d=1`): **0 solapes y 0 botones fuera de 820×580** en 20 configuraciones (Personalizada y Guiada; pestañas guía/espacio/energía/paisajes/sesión; subestados respiración estelar, orilla, cosmos, atravesar, aurora; temporizador parado y en marcha). `vrMenu.press()` en *Aurora cósmica* cambia la escena; `toggle()` cierra y reabre.
- Regresión: negro, universo, espacio-profundo, respiracion-estelar, horizonte-nocturno, playa-16k, orilla-real, cosmos-real → `gl.getError() = 0`, aurora oculta; `espacio-profundo` intacto (**4100 estrellas**).

### Hipótesis de mayor valor para la Ronda 12
1. **Preset «Mi favorito»** en `localStorage` (escena, ritmo, sonido, presencia, temporizador, brillo, volumen) en 1 toque.
2. **Aurora que respira**: modular de forma casi imperceptible la intensidad de las cortinas con el ritmo respiratorio elegido (4-6 / 5-5 / 4-7-8), reutilizando la lógica de Respiración estelar.
3. **Transición de presencia al final del temporizador** (Plena → Sutil → Solo entorno) para profundizar la disolución final.
---

## Ronda 12 · 2026-12-22 21:48 CET

### Decisión tomada
Implementar la hipótesis #1 de la Ronda 11: **Preset personalizable «Mi favorito» en 1 toque guardado en `localStorage`**, accesible tanto desde el menú VR (pestaña *Sesión*) como desde el panel 2D (`#sec-presets`) y por URL (`?preset=mi-favorito`), para que Raúl pueda memorizar y relanzar su combinación exacta (escena, presencia del cuerpo de luz, ritmo y háptica respiratoria, paisaje cósmico/sonido, brillo, volumen y temporizador) sin repetir ajustes al ponerse las Quest.

### Cambios realizados
- **Persistencia y saneado (`main.js`)**:
  - Nueva clave dedicada `FAV_STORE = 'cuerpo-de-luz-favorito'` con `sanitizeFavorite(raw)` y `loadFavoritePreset()` para validar de forma defensiva escena (`SCENES`), presencia (`plena` / `sutil` / `entorno`), ritmo respiratorio (`4-6` / `5-5` / `4-7-8`), háptica, paisaje cósmico, sonido (respetando favoritos guardados en silencio), brillo, volumen y temporizador (`0 / 5 / 10 / 15 / 20`).
  - Helpers `saveFavoritePreset()`, `clearFavoritePreset()`, `getPresetDef(id)`, `formatFavoriteShort(fav)` y `formatFavoriteSummary(fav)`, integrados en `applySessionPreset`, `choosePaisaje`, `chooseRespRitmo` y `?preset=mi-favorito` (alias `favorito`).
  - Expuestos `FAVORITE_PRESET_ID`, `saveFavoritePreset`, `clearFavoritePreset` y getter `favoritePreset` en `window.__cuerpoLuz`.
- **Menú VR (`vrMenu`, pestaña *Sesión*, lienzo 820×580)**:
  - Reorganizada la fila superior (`y=196, h=54`) para alojar los 4 presets fijos (`w=132`) junto al bloque de favorito (`x=588..784`):
    - Sin favorito guardado: botón amplio `★ Guardar favorito` (`196×54`) que memoriza el ajuste actual en 1 toque.
    - Con favorito guardado: botón `★ Favorito` (`128×54`, con resumen corto de escena + duración/presencia y marca `✓` cuando está activo) + botón `★+ Guardar` (`62×54`) para sobrescribirlo con confirmación visual breve (`✓ Guardado`).
  - **0 solapes** y todos los botones dentro de 820×580 sin mover ninguna otra fila de la pestaña *Sesión*.
- **Panel 2D (`index.html`, `main.js`)**:
  - Añadidos `#btn-fav-apply` (`data-preset="mi-favorito"`, deshabilitado hasta guardar el primero) y `#btn-fav-save` (`Guardar actual como ★` / `Actualizar ★`) en `#opt-presets`, sincronizados bidireccionalmente con `vrMenu` y mostrando el resumen completo en `#v-preset`.

### Verificación
- `node --check main.js && node --check realismo.js`: exit `0`.
- **Playwright-core + Google Chrome headless (WebGL SwiftShader)** contra servidor HTTP local efímero (cerrado al terminar): **0 pageerror, 0 console.error, gl.getError() = 0**.
- **Panel 2D**: `#gear` → `#panel.open`; guardado y restauración verificados campo a campo (`aurora-cosmica`, `entorno`, `4-7-8`, `respHaptica: false`, `paisajeCosmico: true`, `brillo: 0.7`, `volumen: 0.4`, `timer: 15 min`); cambio manual desmarca `activePreset`; favorito en silencio (`sound: false`) conserva el silencio al restaurar.
- **Persistencia y URL**: recarga con `?preset=mi-favorito` restaura el favorito guardado desde `localStorage` con `glErr: 0`; JSON corrupto en `localStorage` degrada limpiamente a `null`.
- **Menú VR (`?menu3d=1`)**: **0 solapes y 0 botones fuera de 820×580** en las 5 configuraciones de *Sesión* probadas (con/sin favorito, idle/running, Personalizada y Guiada: 28–29 botones); pulsación VR de `★ Guardar favorito`, `★ Favorito` y `★+ Guardar` verificadas; `toggle()` cierra y reabre limpio.
- **Barrido de regresión**: `negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `aurora-cosmica`, `playa-16k`, `orilla-real`, `cosmos-real` → `gl.getError() = 0`; `espacio-profundo` intacto (**4100 estrellas**) y `aurora-cosmica` intacta (**2600 estrellas**, distancia mínima **6,83 m**).

### Hipótesis de mayor valor para la Ronda 13
1. **Aurora que respira**: modular de forma muy suave y orgánica la luminosidad y ondulación de las cortinas de *Aurora cósmica* con el ritmo respiratorio activo (`4-6` / `5-5` / `4-7-8`), con botón opcional para activarlo sin alterar la versión serena por defecto.
2. **Transición automática de presencia al final del temporizador**: opción suave para bajar de *Plena* → *Sutil* en los últimos minutos y a *Solo entorno* en el cierre armónico, profundizando la disolución final.
3. **Nueva vista aditiva «Nebulosa lejana» o «Cúpula de polvo galáctico»**: nube volumétrica muy sutil con paralaje estéreo a 15–90 m y estrellas lejanas (> 6 m) para ampliar las vistas negras profundas.

---

## Ronda 13 · 2026-12-22 22:20 CET

### Decisión tomada
Implementar la hipótesis #1 de mayor valor experiencial para la vista *Aurora cósmica*: **«Aurora que respira»** — modulación orgánica, estereoscópica y opcional de las 4 cortinas de aurora, el halo cenital, el horizonte y el paisaje sonoro cósmico al compás del ritmo respiratorio fisiológico activo (`4-6`, `5-5` o `4-7-8`), con **háptica VR suave opcional** y persistencia completa en `localStorage`, URL y **Mi favorito**, manteniendo al 100 % intacta la versión serena por defecto (`auroraResp: false`).

### Cambios realizados
- **Shaders orgánicos de Aurora (`main.js`)**:
  - Añadidos uniforms `uBreath` y `uBreathMix` a `aurU`, `aurCurtains` (4 profundidades a 18–55 m), `aurDome` y `aurRing`.
  - Cuando `auroraResp` está apagado, `uBreathMix === 0` y la vista es bit a bit idéntica a la Ronda 11.
  - Al activarse, `aurState.breathMix` interpola con suavidad exponencial (`~1,1 s`, sin saltos): las cortinas se elevan ligeramente en apogeo de inhalación (`+1,15 m` en la cresta, siempre a `18–55 m` de radio), modulan su luminosidad (`0,72×–1,28×`) y enriquecen suavemente el matiz esmeralda/turquesa al inhalar, mientras las 2600 estrellas permanecen serenas a `≥ 6,83 m`.
- **Motor respiratorio, sonido cósmico y háptica VR compartidos (`main.js`)**:
  - `updateRespiracion` avanza la curva fisiológica C¹ y dispara `pulseRespHaptics` también cuando `aurora-cosmica` tiene `auroraResp` activo, manteniendo `respGrp.visible === false` (sin mezclar nunca la geometría de *Respiración estelar*).
  - `audio.update` sincroniza el filtro y ganancia del *Paisaje cósmico* con `Math.max(respState.alpha, aurState.alpha * aurState.breathMix)`.
- **Menú VR, Panel 2D, URL y Mi favorito (`main.js`, `index.html`)**:
  - Nueva fila contextual en la pestaña *Espacio* de `vrMenu` para `aurora-cosmica` (`y = 428`, 4 botones: `Respira`, `4-6 · Relajante`, `5-5 · Coherencia`, `4-7-8 · Descanso`): tocar cualquier ritmo activa `Respira` y selecciona el compás en 1 toque.
  - Nuevo bloque contextual `#sec-aurora` (*Serena* / *Sincronizada*) en el panel 2D; al activar *Sincronizada* se muestra `#sec-resp` para elegir ritmo y háptica.
  - Soportados `?auroraResp=on|off`, persistencia en `localStorage` y guardado/restauración en **Mi favorito** (`favoritePreset.auroraResp`).
  - Expuestos `chooseAuroraResp` y `auroraInfo.{breathEnabled, breathMix, breath, rhythm, stage}` en `window.__cuerpoLuz`.

### Verificación
- `node --check main.js && node --check realismo.js`: OK.
- **Playwright + Google Chrome headless WebGL**:
  - `0 pageerror`, `0 console.error`, `gl.getError() === 0`.
  - Estado por defecto (`?fondo=aurora-cosmica`): `auroraResp: false`, `breathMix: 0`, **2600 estrellas** (`minStarDist: 6,83 m`), **4 cortinas** (`minCurtainRadius: 18 m`), `respGrpVisible: false`.
  - Panel 2D: `#gear` abre `#panel.open`, `#sec-aurora` visible; al elegir *Sincronizada*, se revela `#sec-resp`, `breathMix` sube suavemente a `1`, `breath` oscila `0..1` en ritmo `5-5` sin fugas de `respGrp`.
  - Menú VR (`?menu3d=1`): **30 botones, 0 solapes y 0 fuera de 820×580** tanto en modo *Serena* como *Respira*; pulsación directa `vrMenu.press()` verificada en `5-5 · Coherencia` y `Respira`; cierre limpio.
  - Háptica VR simulada en `4-7-8`: dispara los 3 pulsos fisiológicos (`0,16 / 90 ms`, `0,05 / 40 ms`, `0,08 / 65 ms`) en un ciclo completo.
  - Persistencia: **Mi favorito** guarda y restaura `auroraResp: true` + `4-7-8`; URL `?fondo=aurora-cosmica&auroraResp=on&ritmo=4-7-8` arranca directamente sincronizada.
  - Barrido de regresión (`negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `aurora-cosmica`, `playa-16k`): `gl.getError() === 0` en todas.

### Hipótesis de mayor valor para la Ronda 14
1. **Nueva vista aditiva «Nebulosa lejana» / «Cúpula de polvo galáctico»**: nube volumétrica de polvo interestelar en 3 capas estereoscópicas lejanas (18–85 m) sobre cielo negro profundo con estrellas ≥ 6,5 m, ampliando las vistas nocturnas contemplativas.
2. **Transición automática de presencia al final del temporizador**: opción suave para bajar de *Plena* → *Sutil* en los últimos 2 minutos y a *Solo entorno* en el cierre armónico, profundizando la disolución final.
3. **Ajuste rápido de densidad estelar (− / +) en VR**: permitir afinar la densidad del cielo desde las gafas junto a brillo y volumen para equilibrar pureza visual y calma en *Espacio profundo*, *Horizonte nocturno* y *Aurora cósmica*.

---

## Ronda 14 · 2026-12-22 22:51 CET

### Decisión tomada
Implementar la hipótesis #1 de la Ronda 13 como nueva vista espacial **100 % aditiva «Nebulosa lejana» (`nebulosa-lejana`)**: fondo negro puro con polvo interestelar volumétrico en 3 profundidades estereoscópicas y campo estelar lejano, sin tocar ninguna vista existente.

### Cambios realizados
- **`nebGrp` (`main.js`)**: 3 esferas concéntricas `BackSide` + `AdditiveBlending` + `depthWrite:false` a **20 / 44 / 82 m** (escala de ruido 1,6 / 2,3 / 3,1 y semillas distintas → paralaje binocular real). Shader GLSL ligero: ruido de valor 3D, **fBM de 3 octavas con domain warping suave sobre `normalize(vDir)`** (cero costuras UV, sin raymarching), banda galáctica difusa, paleta índigo → violeta-zafiro, toque cian ionizado y trazas dorado-rosadas en lo más denso; deriva muy lenta (`uTime·0,006`). Respeta `uBrillo` (`prefs.brightness`) y fundido de entrada/salida (`nebState.alpha`, τ 0,65 s).
- **Campo estelar**: 2600 estrellas, distancia **8–110 m (mín. real 9,63 m, límite duro ≥ 6,5 m)**, temperaturas azul-blanco / blanco / dorado cálido, halo físico y centelleo lento (mismo shader probado de Aurora).
- **Integración**: `SCENES`/`SCENE_NAMES`, tema de fondo `#000`, URL `?fondo=nebulosa-lejana` (alias `nebulosa`, `polvo-galactico`), torso oculto como en las vistas espaciales (presencia de manos/modos intacta), paisaje sonoro cósmico peso 1,0 y suavizado 0,35, temporizador compatible, etiqueta corta `Nebulosa` en Mi favorito, `nebulosaInfo` expuesto en `window.__cuerpoLuz`.
- **Menú VR**: la fila espacial de la pestaña *Espacio* pasa de 5×144 px a 6×120 px (x 36…781, y 370) para incluir *Nebulosa lejana*.
- **Panel 2D**: botón `data-scene="nebulosa-lejana"` tras *Aurora cósmica*.

### Verificación (Playwright + Google Chrome headless, SwiftShader WebGL)
- `node --check main.js && node --check realismo.js`: OK.
- `0 pageerror`, `0 console.error`, `gl.getError() === 0` en todas las pruebas.
- `?fondo=nebulosa-lejana`: grupo visible, 3 capas radios [20, 44, 82] (mín. 20 m), 2600 estrellas, **minStarDist 9,63 m**, sin aurora/horizonte/respiración visibles; brillo 0,5 → `uBright 0,5`.
- Panel 2D: `#gear` abre `#panel.open`; botón Nebulosa → `prefs.scene` y `aria-pressed=true`, grupo visible.
- Menú VR (`?menu3d=1`): 27 botones, **0 solapes, 0 fuera de 820×580** antes y después; `vrMenu.press()` en *Nebulosa lejana* cambia la vista y muestra el grupo.
- Mi favorito: guarda `nebulosa-lejana`, se restaura tras cambiar a Universo y persiste tras recargar.
- Regresión (`negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `aurora-cosmica`, `playa-16k`, en barrido y carga directa): `gl.getError() === 0`, cada vista sólo con su grupo propio visible tras el fundido, `nebGrp` nunca fugado.

### Hipótesis de mayor valor para la Ronda 15
1. **Transición automática de presencia al final del temporizador** (Plena → Sutil → Solo entorno en el cierre).
2. **Ajuste rápido de densidad estelar (− / +) en VR** para Espacio profundo, Horizonte, Aurora y Nebulosa.
3. **«Nebulosa que respira»**: modulación opcional muy suave de la densidad de las 3 capas con el ritmo respiratorio, reutilizando el motor de la Ronda 13.

---

## Ronda 15 · 2026-12-22 23:13 CET

### Decisión tomada
Implementar la hipótesis #1 de la Ronda 14: **«Disolución final»**, transición automática y orgánica de la presencia del cuerpo de luz al final del temporizador, 100 % aditiva (desactivada por defecto).

### Cambios realizados
- **`prefs.finalDissolve`** (por defecto `false`), URL `?disolucion=1|0` (también `on|off`).
- **`finalDissolveInfo()`**: ventana `min(180, max(30, total·0,25))` s; dentro de ella `factor = 0,5·(1+cos(π·progress))`, aplicado de forma **multiplicativa** al objetivo de `bodyPresence` sin tocar `prefs.presencia`; el lerp existente (τ≈0,31 s) evita saltos.
- Al terminar (`completed`) con disolución: queda en Solo entorno (`finalDissolveHold`) hasta Continuar/Reiniciar/Cancelar, cambio manual de presencia o desactivar la disolución → vuelve suave a la presencia elegida.
- **Dormir 15'** lleva `finalDissolve: true`; el resto de sesiones rápidas `false`. **Mi favorito** guarda/restaura `finalDissolve` (favoritos antiguos → `false`).
- **Menú VR · Sesión**: fila de presencia 3×242 → 4×181 px con el nuevo toggle «Disolución · Activa/No» (x 603, y 434); línea de estado muestra `Disolviendo… XX%`.
- **Panel 2D**: «Disolución final» (Activa / No) en el bloque del temporizador, con estado `Disolviendo… XX%`; sincronizado en ambos sentidos con VR.

### Verificación (Playwright + Google Chrome headless, SwiftShader WebGL)
- `node --check main.js && node --check realismo.js`: OK.
- **0 pageerror, 0 console.error, gl.getError() === 0** en todas las pruebas.
- Arranque por defecto `finalDissolve: false`; `?disolucion=1` → `true`.
- `#gear` → `#panel.open === true`; toggle 2D → prefs `true`/«Activa»; cambio desde VR → botón 2D «No» `aria-pressed=true`.
- Matemática en vivo (10 min, Plena): ventana 150 s; al 50 % `mul 0,5` y factor efectivo 0,512; al final `completed` factor 0,012 → 0 con `prefs.presencia` intacta en `plena`; Reiniciar → factor 0,98 → 1. 5 min Sutil: ventana 75 s, `mul 0,5` al 50 %.
- Dormir 15' → `finalDissolve true`; Espacio 10' → `false`. Mi favorito guarda `true` y lo restaura tras recargar; favorito antiguo sin el campo → `false`.
- Menú VR (`?menu3d=1`): **0 solapes, 0 fuera de 820×580** en Personalizada y Guiada × pestañas Sesión (idle, running, disolviendo: 29 botones), Espacio (27), Energía, Color; `toggle()` cierra y reabre limpio.
- Regresión `negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `aurora-cosmica`, `nebulosa-lejana`, `playa-16k`: `gl.getError() === 0`; `profundoGrp` visible en Espacio profundo.

### Hipótesis de mayor valor para la Ronda 16
1. **Ajuste rápido de densidad estelar (− / +) en VR** para Espacio profundo, Horizonte, Aurora y Nebulosa.
2. **«Nebulosa que respira»**: modulación suave de las 3 capas con el ritmo respiratorio (motor de la Ronda 13).
3. **Disolución también del sonido del cuerpo/destellos de manos** sincronizada con la curva coseno para un cierre aún más unitario.

---

## Ronda 16 · 2026-12-22 23:47 CET

### Decisión tomada
Implementar la hipótesis #1 de mayor valor para la experiencia estelar en gafas VR: **calibración rápida de densidad estelar (− / +) en el menú VR y respuesta real en GPU en todas las vistas estelares** (*Espacio profundo*, *Horizonte nocturno*, *Aurora cósmica*, *Nebulosa lejana* y *Respiración estelar*), con persistencia en `localStorage`, parámetro URL (`?densidad=`) y **Mi favorito**, manteniendo 100 % intacto el aspecto por defecto (`100%`).

### Cambios realizados
- **Motor GPU sin asignaciones (`main.js`)**:
  - Añadidas constantes `DENSITY_MIN = 0.5`, `DENSITY_MAX = 1.2`, `DENSITY_STEP = 0.1`, helpers `setDensity` / `nudgeDensity` y mapeo continuo `starDensValue()` (`0,5 → 0,38` cielo minimalista sereno; `1,0 → 1,00` idéntico al 100 % por defecto; `1,2 → 1,20` cielo enriquecido con realce suave sin acercar estrellas).
  - Incorporado uniform `uDens` al shader estelar compartido de *Aurora cósmica* y *Nebulosa lejana* (con desvanecimiento `smoothstep` suave sin saltos y distancias mínimas intactas: `≥6,83 m` y `≥9,63 m`), y ampliado el rango de respuesta en *Espacio profundo* (`profMat`) y *Horizonte nocturno* (`horU`).
- **Ergonomía VR (`vrMenu`, lienzo 820×580)**:
  - **Pestaña *Espacio***: fila contextual en `y=428` al estar en *Espacio profundo*, *Horizonte nocturno* o *Nebulosa lejana* con `− Menos`, `Densidad estelar · XX%` (tocar vuelve a 100 %) y `+ Más`.
  - **Pestaña *Sesión***: fila inferior de calibración VR ampliada a 3 bloques equilibrados (**Brillo**, **Densidad** y **Volumen**, `x=36..784`) accesibles desde cualquier escena.
- **Panel 2D, URL y Mi favorito**:
  - El deslizador 2D `#p-densidad` sincroniza `vrMenu` al instante; soporte de URL `?densidad=70` / `?densidad=0.7`; `Mi favorito` guarda y restaura `density` con retrocompatibilidad (`1,0` en favoritos antiguos).

### Verificación (Playwright + Chromium headless, SwiftShader WebGL)
- `node --check main.js && node --check realismo.js`: OK.
- **0 pageerror, 0 console.error, gl.getError() === 0** en todas las pruebas.
- Uniforms GPU verificados en `0,5` (`uDens = 0,38`), `1,0` (`uDens = 1,0`) y `1,2` (`uDens = 1,2`) en las 5 vistas estelares; distancias mínimas preservadas (`aurora 6,83 m`, `nebulosa 9,63 m`, `horizonte 5 m`).
- Menú 2D (`#gear` → `#panel.open === true`, deslizador `0,60`) y Menú VR (`?menu3d=1`): **0 solapes y 0 botones fuera de 820×580** en las 10 configuraciones probadas (*Espacio* × 6 escenas y *Sesión* en idle, con favorito, en curso y guiada; 27–33 botones); `toggle()` cierra y reabre limpio.
- URL `?densidad=70` → `0,7`; **Mi favorito** guarda y restaura `0,7` tras recargar con `?preset=mi-favorito`; favorito antiguo sin `density` → `1`.
- Barrido de regresión en `negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `aurora-cosmica`, `nebulosa-lejana` y `playa-16k`: `gl.getError() === 0`.

### Hipótesis de mayor valor para la Ronda 17
1. **«Nebulosa que respira»**: modulación orgánica opcional de las 3 capas volumétricas de *Nebulosa lejana* con el ritmo respiratorio activo (4-6 / 5-5 / 4-7-8), sonido y háptica VR (reutilizando el motor C¹ de la Ronda 13).
2. **Disolución final también del sonido del cuerpo y destellos de manos**: sincronizar la curva coseno de la Ronda 15 con el audio corporal para un cierre completamente unitario.
3. **Control rápido de velocidad cósmica (Quieto / Lento / Suave) en VR** dentro de *Espacio profundo* y *Nebulosa lejana* para elegir entre cielo casi inmóvil o deriva muy lenta sin salir de las gafas.

---

## Ronda 17 · 2026-12-23 00:18 CET

### Decisión tomada
Implementar la hipótesis #1: **«Nebulosa que respira»**, opción aditiva (apagada por defecto) que acopla las 3 capas volumétricas de *Nebulosa lejana* (20 / 44 / 82 m) al motor respiratorio C¹ de la Ronda 13, siguiendo el patrón de «Aurora que respira».

### Cambios realizados
- **Estado y persistencia**: `prefs.nebulosaResp = false`; URL `?nebulosaResp=1|0` (alias `nebulosa_resp`, `on/off`); `Mi favorito` guarda `nebulosaResp` y lo restaura; favoritos antiguos sin el campo → apagado. `chooseNebulosaResp()` expuesto en `window.__cuerpoLuz`.
- **Motor C¹ reutilizado**: `updateRespiracion` avanza la fase también con la nebulosa activa; cada capa recibe `uBreathL` = `respCurve(fase − lag)` con `NBL_LAG = [0, 0,045, 0,09]` (oleada lenta de cerca a lejos), respetando el fundido de cambio de ritmo (`_transBlend`). `uBreathMix` compartido sube/baja con constante 1,1 s.
- **Shader GPU de capas**: `b = (uBreathL−0,5)·2·uBreathMix` (exactamente 0 con la opción apagada → vista base idéntica). Modula expansión (escala de ruido −1,8 %), densidad (umbral del filamento −0,035/−0,02), luminosidad (+16 %) y matiz (cálido al inhalar, frío al exhalar, 55 %).
- **Sonido y háptica**: el sonido cósmico respiratorio usa `nebState.alpha·breathMix`; háptica VR al cambiar de fase, al 75 % de la intensidad de Aurora (más sutil).
- **Menú VR (820×580)**: en *Nebulosa lejana*, fila y=428 compactada: `−` · `Densidad XX%` · `+` · `Respira` · `4-6` · `5-5` · `4-7-8` (x=36..784, separación 8 px).
- **Panel 2D**: nueva sección `#sec-nebulosa` (Serena / Sincronizada); con la opción activa aparece `#sec-resp` (ritmo y háptica).

### Verificación (Playwright + Chromium headless, SwiftShader)
- `node --check main.js && node --check realismo.js`: OK.
- **0 pageerror, 0 console.error, gl.getError() === 0** en todo el barrido.
- OFF: `breathMix = 0`, `uBreathL = [0,5, 0,5, 0,5]` (neutro). ON desde el menú VR: `breathMix → 1`; a lo largo del ciclo las 3 capas recorren ~0→1 en 4-6 (periodo 10 s), 5-5 (10 s) y 4-7-8 (19 s), con desfase entre la capa cercana y la lejana de hasta 0,28–0,62.
- 2D: `#gear` → panel abierto, `#sec-nebulosa` visible, Serena/Sincronizada funcionan.
- Menú VR: **0 solapes, 0 fuera de límites** en *Espacio* × 8 escenas + nebulosa ON, cada ritmo, y *Sesión* (27–34 botones); `toggle()` cierra y reabre limpio.
- URL `nebulosaResp=1/0` OK; `Mi favorito` (nebulosa + ON + 5-5) restaurado con `?preset=mi-favorito`; favorito antiguo sin campo → OFF.
- Distancias mínimas intactas: nebulosa 9,63 m, aurora 6,83 m.
- Regresión en negro, universo, espacio-profundo, respiracion-estelar, horizonte-nocturno, aurora-cosmica, nebulosa-lejana y playa-16k: `gl.getError() === 0`.

### Hipótesis de mayor valor para la Ronda 18
1. **Disolución final también del sonido del cuerpo y destellos de manos** sincronizada con la curva coseno de la Ronda 15.
2. **Velocidad cósmica rápida (Quieto / Lento / Suave) en VR** en *Espacio profundo* y *Nebulosa lejana*.
3. **Sentido de la oleada elegible** (cerca→lejos / lejos→cerca) o intensidad «sutil / plena» de la respiración de la nebulosa, si Raúl la quiere más o menos presente.

---

## Ronda 18 · 2026-12-23 00:46 CET
**Decisión**: Completar **Disolución final** sincronizando el sonido espacial del cuerpo, su filtro de calidez acústica y la emisión de destellos de manos (incluyendo *Manos que se deshacen*) con la curva coseno de la Ronda 15, manteniendo el *Paisaje cósmico* intacto hasta el cierre armónico de los últimos 14 s.

### Qué se ha cambiado (`main.js`)
- **Audio corporal acoplado a Disolución final**: en `audio.applyMute` y `audio.update`, la ganancia del zumbido espacial del pecho (`master.gain`) se multiplica por `bodyDissolveAtten()` (`finalDissolveMul()`), y su filtro paso-bajo (`filter.frequency`) se cierra suavemente (`0,45 + 0,55 · dAtt`) para alejarse con calidez mientras el cuerpo se disuelve. El *Paisaje cósmico* (`cosmicMaster`) permanece sereno al 100 % hasta los últimos 14 s y el cuenco armónico. Cuando Disolución final está desactivada, `dAtt = 1` (comportamiento intacto).
- **Destellos de manos y *Manos que se deshacen***: `updateHands` y `updateManosDeshacen` escalan su tasa de emisión por `bodyPresence.factor` (0 cuando `bodyPresence.hidden`, ahorrando CPU en Quest), y `mdPts` pasa a formar parte de `bodyPresence.objs` para desvanecerse y ocultarse limpiamente tanto en *Solo entorno* como en *Disolución final*.
- **Subtítulo del menú VR**: en curso durante la disolución indica «cuerpo, manos y sonido fundiéndose» (o «sonido corporal fundiéndose» en *Solo entorno*, p. ej. *Dormir 15'*).
- **Telemetría**: expuestos `audio.bodyDissolve`, `audio.bodyTarget`, `hands.emitScale`, `md.emitScale` y `mdPts` en `window.__cuerpoLuz`.

### Verificación (Playwright + Chromium headless, SwiftShader)
- `node --check main.js && node --check realismo.js`: OK.
- **0 pageerror, 0 console.error, gl.getError() === 0** en barrido de 8 vistas (`negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `aurora-cosmica`, `nebulosa-lejana`, `playa-16k`).
- Disolución final OFF: `bodyDissolve = 1`, `handEmitScale = 1`, sin cambios respecto a rondas anteriores.
- Disolución final ON (temporizador 5 min, ventana 75 s):
  - Antes de la ventana (`rem = 150 s`): `bodyDissolve = 1`, `bodyTargetRatio = 1`, `handEmitScale = 1`, `mdEmitScale = 1`.
  - Mitad de ventana (`rem = 37,5 s`): `bodyDissolve = 0,499`, `bodyTargetRatio = 0,499`, `cosmicRatio = 1`, `filterRatio = 0,7244`, `handEmitScale = 0,4993`, `mdEmitScale = 0,4993`.
  - Completada (`phase = completed`): `bodyDissolve = 0`, `bodyTarget = 0`, `bodyHidden = true`, `handEmitScale = 0`, `mdEmitScale = 0`, `mdPts.visible = false`.
- Preset `Dormir 15'` a mitad de disolución (`rem = 90 s`): `bodyDissolve = 0,4999` con `cosmicActive = true` al 100 %.
- Menú 2D (`#gear`) y menú VR (`vrMenu.toggle()`) abren y cierran limpios.

### Hipótesis de mayor valor para la Ronda 19
1. **Velocidad cósmica rápida (Quieto / Lento / Suave) en VR** en *Espacio profundo* y *Nebulosa lejana* (y persistida en *Mi favorito*).
2. **Sentido de la oleada elegible** (cerca→lejos / lejos→cerca) o intensidad «sutil / plena» en *Nebulosa que respira*.
3. **Micro-ajuste de temperatura de color estelar** (Neutro / Cálido / Profundo) en *Espacio profundo* para sesiones nocturnas de descanso visual.

---

## Ronda 19 · 2026-12-23 01:20 CET
**Decisión**: Implementar **Velocidad cósmica (Quieto / Lento / Suave)** en VR, menú 2D, parámetros URL y *Mi favorito*, aplicada mediante un reloj de deriva integrado sin saltos de fase a las 5 vistas espaciales nuevas (`espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `aurora-cosmica`, `nebulosa-lejana`), manteniendo 100 % intactas todas las vistas originales y con `'suave'` (1,0×) como valor por defecto.

### Qué se ha cambiado (`main.js`, `index.html`)
- **Integrador de deriva cósmica sin saltos de fase (`cosmicDrift`)**:
  - Tres modos en `COSMIC_SPEEDS`: `'quieto'` (0,0×), `'lento'` (0,35×) y `'suave'` (1,0×, por defecto).
  - `updateCosmicDrift(dt)` suaviza exponencialmente `cosmicDrift.speed` hacia el objetivo con τ = 1,0 s e integra `cosmicDrift.time += stepDt * cosmicDrift.speed`, garantizando monotonicidad estricta (`Δ ≥ 0`, cero saltos ni retrocesos visuales al cambiar de velocidad en VR) y detención exacta (`speed = 0`, `Δ = 0`) al estabilizarse en *Quieto*.
  - En las 5 vistas espaciales (`updateProfundo`, `updateRespiracion`, `updateHorizonte`, `updateAurora`, `updateNebulosa`), `uTime` lee `cosmicDrift.time` (y el ritmo de estrellas fugaces en *Espacio profundo* y *Horizonte nocturno* se acopla a `cosmicDrift.speed`). El motor respiratorio C¹ (`respState`, háptica VR y modulación de *Respiración estelar*, *Aurora que respira* y *Nebulosa que respira*) sigue en su propio reloj para continuar respirando con normalidad incluso en *Quieto*.
  - Las vistas originales (`negro`, `universo`, `blanco`, `tonos`, `expansion`, `llega`, `abierto`, `atravesar`, `orilla*`, `playa-16k`, `cosmos*`) permanecen intactas.
- **UI (Menú VR 820×580 + Panel 2D) + URL + Mi favorito + Telemetría**:
  - **Menú VR**: en *Espacio profundo* y *Horizonte nocturno* comparte fila con Densidad (`− · Densidad XX% · + · Quieto · Lento · Suave`, y=428); en *Respiración estelar*, *Aurora cósmica* y *Nebulosa lejana* añade fila propia `VELOCIDAD CÓSMICA · Quieto · Lento · Suave` (y=472, h=38) con pie de opciones compactado (y=518, h=48).
  - **Panel 2D (`index.html` + `ui.sync`)**: nueva sección contextual `#sec-velocidad` (visible en las 5 vistas espaciales, oculta en el resto) junto a Densidad.
  - **URL y Mi favorito**: soporta `?velocidad=quieto|lento|suave` (alias `?vel=...`); `FAV_STORE` guarda, restaura y muestra la velocidad en `formatFavoriteSummary()` (retrocompatible: favoritos antiguos sin `cosmicSpeed` cargan como `'suave'`).
  - **Telemetría**: expuestos `COSMIC_SPEEDS`, `COSMIC_SPEED_IDS`, `COSMIC_SPEED_SCENES`, `chooseCosmicSpeed`, `cosmicDrift` y `cosmicSpeedInfo` en `window.__cuerpoLuz`.

### Verificación (Playwright + Google Chrome headless, SwiftShader WebGL)
- `node --check main.js && node --check realismo.js`: OK.
- **0 `pageerror`, 0 `console.error`, `gl.getError() === 0`** en el barrido de las 8 vistas clave (`negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `aurora-cosmica`, `nebulosa-lejana`, `playa-16k`).
- **Menú 2D (`#gear`) y Menú VR (`vrMenu.toggle()`)**: abren y cierran sin errores; **0 solapes y 0 botones fuera de 820×580** en las 7 configuraciones probadas (27–37 botones); pulsación verificada en 2D y VR (`vrMenu.press`).
- **Transición `suave → lento → quieto`**: estrictamente monótona (`minDelta ≥ 0`), `cosmicDrift.speed → 0` y `Δ = 0` exacto al estabilizarse en *Quieto* en *Respiración estelar*, *Aurora* y *Nebulosa*, mientras el motor respiratorio continúa activo (`respPhaseDelta = +0,30` en 3 s; `respBreaths`, `aurBreaths` y `nebBreaths` oscilando).
- **URL y Mi favorito**: `?velocidad=quieto` arranca en `speed = 0, driftTime = 0`; `?vel=lento` en `0,35`; *Mi favorito* guarda y restaura `'quieto'` tras recargar con `?preset=mi-favorito`; favorito antiguo sin `cosmicSpeed` sanea a `'suave'`.

### Hipótesis de mayor valor para la Ronda 20
1. **Selector de paleta cromática nocturna en vistas espaciales (Índigo / Esmeralda / Dorado tenue / Noche pura)**: permitir adaptar la temperatura de color de *Aurora cósmica*, *Nebulosa lejana* y *Horizonte nocturno* desde VR (por ejemplo, tonos más cálidos/bajo azul antes de dormir).
2. **Transición de velocidad automática en *Disolución final***: al entrar en la ventana de disolución del temporizador, frenar suavemente la velocidad cósmica hacia *Quieto* junto con el cuerpo y el sonido para un silencio visual absoluto en el cierre.
3. **Respiración guiada por voz suave opcional o tono de cuenco al cambio de fase** (inhalar / exhalar) en *Respiración estelar*, *Aurora* y *Nebulosa*, complementando la háptica VR cuando se practica con ojos semiabiertos o sin mandos.
---

## Ronda 20 · 2026-12-23 01:48 CET
**Decisión**: Completar el arco de **Disolución final** acoplando la **deriva cósmica a quietud automática** en las 5 vistas espaciales nuevas (`espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `aurora-cosmica`, `nebulosa-lejana`): al entrar en la ventana de disolución del temporizador (incluyendo *Dormir 15'*), la velocidad del cielo frena suavemente con la misma curva coseno hasta alcanzar **quietud visual absoluta (`0,0×`)** al llegar a `00:00`, sin alterar la preferencia elegida por el usuario ni interrumpir el motor respiratorio.

### Qué se ha cambiado (`main.js`)
- **Acoplamiento multiplicativo sin saltos de fase (`cosmicDriftDissolveMul`, `updateCosmicDrift`)**:
  - En cada frame, `cosmicDrift.target = cfg.mult * cosmicDriftDissolveMul()`, manteniendo el suavizado exponencial (`τ = 1,0 s`) y la integración estrictamente monótona (`Δ ≥ 0`). Las estrellas fugaces en *Espacio profundo* y *Horizonte nocturno* cesan de forma natural al acercarse a `0`.
  - `prefs.cosmicSpeed` permanece intacto: al pulsar *Continuar*, *Reiniciar*, *Cancelar*, desactivar *Disolución final* o elegir manualmente una velocidad tras finalizar, el cielo retoma suavemente la velocidad configurada.
  - Con *Disolución final* desactivada o con velocidad base *Quieto*, el comportamiento es 100 % idéntico a la Ronda 19.
- **Feedback en VR y panel 2D**:
  - En el menú VR (pestaña *Sesión*), el subtítulo durante la disolución en vistas espaciales refleja el cierre unificado (*«cuerpo, sonido y cielo hacia quietud»* / *«sonido corporal y cielo hacia quietud»* en *Solo entorno*).
  - En el panel 2D (`#v-velocidad`), se muestra en vivo la transición (*«Suave → Quietud XX%»* y *«Suave → Quieto»* al completar).
- **Telemetría**: añadidos `baseTarget`, `dissolveMul` y `dissolving` a `window.__cuerpoLuz.cosmicSpeedInfo`.

### Verificación (Playwright + Google Chrome headless, SwiftShader WebGL)
- `node --check main.js && node --check realismo.js`: `SYNTAX_OK`.
- **0 `pageerror`, 0 `console.error`, `gl.getError() === 0`** en el barrido de las 8 vistas clave (`negro`, `universo`, `espacio-profundo`, `respiracion-estelar`, `horizonte-nocturno`, `aurora-cosmica`, `nebulosa-lejana`, `playa-16k`).
- **Disolución OFF**: `dissolveMul = 1`, `dissolving = false`, `target = 1`, `speed = 1`.
- **Disolución ON (5 min, ventana 75 s, *Espacio profundo*)**:
  - Antes de la ventana (`rem = 149,5 s`): `dissolveMul = 1`, `speed = 1`.
  - Dentro de la ventana (`rem = 28,95 s`): `dissolveMul = 0,3247`, `speed = 0,3453`, `minDelta = +0,017314` (estrictamente monótona), `#v-velocidad = "Suave → Quietud 68%"`, `prefs.cosmicSpeed` intacto (`'suave'`).
  - Al completar (`phase = completed`): `dissolveMul = 0`, `target = 0`, `speed = 0`, `driftDeltaWhenFrozen = 0` exacto, `#v-velocidad = "Suave → Quieto"`.
  - Al reiniciar: `dissolveMul = 1`, `speed → 1,0` con `prefs.cosmicSpeed` intacto.
- **Preset *Dormir 15'*** (`rem = 82 s`, `entorno`): `dissolveMul = 0,4304`, `speed = 0,4395`.
- ***Respiración estelar* al completar**: `driftDelta = 0`, `speed = 0` mientras el ciclo respiratorio continúa vivo (`breath: 0,958 → 0,847 → 0,682 → 0,490`).
- Menú 2D (`#gear` → `#panel.open = true`) y menú VR (`vrMenu.toggle()`) operativos.

### Hipótesis de mayor valor para futuras iteraciones (tras el cierre de las 10 h)
1. **Tono nocturno / temperatura cromática** (*Natural / Cálido bajo azul / Noche pura*) en las 5 vistas espaciales para descanso visual antes de dormir en Quest.
2. **Toque de cuenco ultra-suave opcional** en el cambio de fase (inhalar / exhalar) en *Respiración estelar*, *Aurora* y *Nebulosa*.
3. **Mapas estelares HDR/KTX2 comprimidos en GPU** (ESO/NASA Deep Star Map) para llevar *Cosmos real* a nitidez de telescopio con mínima VRAM en Quest.

## Playas nuevas (23-12-2026, bucle hasta las 02:00)
Petición de Raúl: tres playas tropicales tipo Caribe, mejora de calidad, movimiento suave del agua y sonido de agua.
- Búsqueda: Poly Haven, Openhdri, Mixos, 3DTexel y Wikimedia Commons no tienen panorámicas 360 CC0 de playas caribeñas (palmeras + turquesa). Elegidas las tres costas soleadas CC0 más tropicales de Poly Haven que no estaban: umhlanga_sunrise, illovo_beach_balcony, sundowner_overlook (Durban / Sudáfrica). Pendiente: si Raúl quiere Caribe de verdad, hace falta banco de pago (360Cities) o foto propia.
### Ronda 1
- Conversión desde el JPG tonemapped 16K de Poly Haven a cubemap 6×4096 (misma orientación verificada contra lakeside, correlación ≥0,977), UnsharpMask suave (r 1,2, 45 %, umbral 3) sin halos, JPEG progresivo q80, prev 2048×1024.
- Tres sonidos de agua en bucle generados con ElevenLabs (olas, orilla, brisa), reproducidos con fundido y ligados a sonido/volumen globales.
- Menú VR: rejilla de paisajes compactada (6 filas) para 18 botones.
### Siguiente ronda (2)
- Shader de brillo/oleaje lento sobre la zona de mar: máscara del agua por debajo del horizonte en las caras del cubemap + capa esférica aditiva con ruido lento (amplitud muy baja).
- Revisar volumen real del agua en el Quest y bucle sin corte.

### Ronda 2 (23-12-2026)
- **Movimiento del agua**: shader en el domo de paisajes 16K con máscara del mar por escena (`agua.jpg`, 2048×1024, polígono del mar × detección de color azul/espuma, bordes suavizados). Oleaje vertical lentísimo (±0,0011 en dirección, ~2 px) con dos ondas desfasadas, más calmado junto al horizonte, y brillo suave que se desplaza (máx. +16 % hacia blanco). Solo en las tres escenas nuevas.
- Verificación: Chrome headless (SwiftShader) + Playwright; la cámara deriva sola unos 2 px/s, así que se alinearon fotogramas separados 14 s con ECC (homografía). Diferencia concentrada en el mar; con amplitud exagerada (×27) se confirmó que el efecto queda solo en el agua. Sin errores de página ni de shader. Sin costuras visibles en el cubemap.
- **Mirador del océano**: de 17,5 MB a 9,2 MB (6 caras + previo). Recompresión desde el original con la misma nitidez (q36) y tramado suave solo en zonas lisas (cielo) para evitar bandas. Detalle ≥98,5 % del original.
- **Sonido**: la primera versión de bucle empezaba con el fundido de entrada de ElevenLabs (bajón al repetir, sobre todo en orilla). Rehecho: fundido cruzado de 1,5 s de la cola sobre el inicio, nivel igualado a −24 dB RMS y picos < 0,96. Sin saltos en el empalme (paso máximo en el bucle ≤ al del resto). Volumen de reproducción subido un 27 % (×0,7). Sigue siendo un elemento HTML Audio: en el Quest real conviene escucharlo.
- Búsqueda de Caribe real: Wikimedia (búsqueda + categoría de equirectangulares), Poly Haven, Flickr (resultados cargados por JS, sin lista), 360Cities e iStock (no libres). Sin equirectangular libre con arena blanca, palmeras y turquesa. No se añade cuarta escena.
### Siguiente ronda (3)
- Ajuste fino de amplitud/velocidad del oleaje y del brillo si Raúl lo ve en las gafas; probar máscara más precisa en la orilla de Amanecer en la arena.
- Opción Web Audio con AudioBufferSourceNode para bucle sin hueco garantizado.
- Seguir buscando la 360 caribeña libre.

### Ronda 3 (23-12-2026)
- **Máscara de Amanecer en la arena**: rehecha con el contorno real de la orilla (polígono trazado sobre la foto), incluye el reflejo del sol y la espuma y llega a los dos extremos del mar; la arena queda fuera (exclusión por color pardo). Antes dejaba fuera el reflejo del sol y parte de la orilla.
- **Mirador y Terraza**: la máscara apenas tocaba algunos arbustos (máx. 0,86 y 0,46). Se excluye la vegetación dilatada: máx. 0,21 y 0,02. Los bordes de árboles y edificios que marcaba la diferencia entre fotogramas vienen de la deriva lenta de la cámara y del error residual de alineación, no de la máscara.
- **Oleaje y brillo**: ajuste fino a la baja: amplitud 0,0011 → 0,0010, más calma junto al horizonte, brillo máx. 0,16 → 0,13 y destellos algo más escasos.
- **Audio**: pasa a Web Audio (AudioBufferSourceNode con loop=true, loopStart 0, loopEnd = duración), con fundidos exponenciales. Comprobado en Chrome headless: contexto en marcha, buffer de 20,5 s, bucle activo en las tres escenas, salto en el empalme ≤ paso medio entre muestras, sin errores.
- **Búsqueda Caribe**: Openverse (índice de Flickr CC0/CC-BY). Candidatas «The Secret Paradise 360°» (Stig Nygaard, CC BY: charca en selva con gente, no playa) y «Mirissa Beach» (fotósfera con bandas negras, turistas, < 1024 de ancho útil). Ninguna válida.
### Siguiente ronda (4)
- Esperar la opinión de Raúl en las gafas sobre oleaje, brillo y volumen.
- Caribe real: banco de pago (360Cities) o foto propia.

### Ronda 4 (23-12-2026)
- **Calidad de imagen**: las tres playas se regeneran desde el HDR 16K original de Poly Haven (antes, el JPG tonemapped), con tonemapping ajustado por canal al color del JPG publicado (medias de color iguales, diferencia media ≈1 nivel) y recuperación de detalle fino. Mismo cubemap 6×4096 y misma orientación.
- Detalle fino (varianza del laplaciano en las caras): ×3,2–3,9 en Amanecer en la arena, ×2,1–2,3 en Terraza sobre el mar, ×2,4–2,8 en Mirador del océano. Sin halos visibles; cielos sin bandas (en el Mirador, tramado suave en zonas lisas).
- Compresión elegida para limitar el peso: q74 (Amanecer, Terraza) y q32 + tramado (Mirador). Peso 6 caras + previo: Amanecer 8,0 → 9,1 MB; Terraza 9,2 → 9,9 MB; Mirador 9,2 → 10,8 MB. La resolución no cambia, así que la memoria de textura en el Quest es la misma; solo sube algo la descarga.
- **Movimiento del agua**: sin cambios; se mantienen el oleaje (amplitud 0,0010) y el brillo (máx. 0,13) suaves de la ronda 3, porque Raúl aún no lo ha visto en las gafas. Máscaras sin cambios.
- **Sonido**: sin cambios; bucle Web Audio de la ronda 3. Revisado el empalme de los tres bucles: salto en la unión por debajo del paso habitual entre muestras.
- Verificación: capturas en Chrome headless antes/después (/workspace/vr-cuerpo-luz-work/caps4/: cmp_antes_despues.jpg, zoom2.jpg, desp_*.png) y revisión de las seis caras de cada cubemap (caras_r4.jpg): sin artefactos ni costuras visibles. Copia de la ronda 3 en /workspace/vr-cuerpo-luz-work/backup_r3/.
- Interrumpida a mitad y terminada a las 23:18.
### Siguiente ronda (5)
- Opinión de Raúl en las gafas sobre nitidez, oleaje, brillo y volumen.
- Si el peso del Mirador molesta en el Quest, probar calidad algo menor manteniendo el detalle.

### Ronda 5 (24-12-2026)
- **Peso**: las seis caras de cada playa se recodifican con MozJPEG (progresivo, optimización trellis) desde las mismas caras sin comprimir de la ronda 4 (HDR 16K tonemapeado + detalle), así que el contenido no cambia, solo la codificación. Amanecer en la arena y Terraza sobre el mar: MozJPEG q78. Mirador del océano: MozJPEG q45 (mantiene su tramado suave en el cielo). El previo 2048×1024 no cambia.
- Peso 6 caras + previo: Amanecer 9,07 → 7,84 MB (−13,6 %); Terraza 9,88 → 8,77 MB (−11,3 %); Mirador 10,79 → 10,26 MB (−4,9 %).
- Fidelidad frente a la cara sin comprimir (PSNR): Terraza y Mirador igual o algo mejor que en la ronda 4; Amanecer ≈0,2–0,3 dB por debajo, sin diferencia visible. Comparativas con zoom a 1× y 2× y cielos con contraste forzado: mismo detalle fino, sin bloques nuevos ni bandas. Resolución igual, memoria de textura en el Quest igual.
- **Movimiento del agua y volumen**: sin cambios (Raúl aún no lo ha visto en las gafas).
- **Sonido**: sin cambios. Revisados los tres bucles: empalme sin salto apreciable; «brisa» tiene algo de grave por debajo de 100 Hz (18 % de la energía), pero no se ecualiza hasta que Raúl lo escuche.
- Verificación: capturas en Chrome headless antes/después en /workspace/vr-cuerpo-luz-work/caps5/ (cmp_render.jpg, zoom_render.jpg, zoom2x_render.jpg). Copia de la ronda 4 en /workspace/vr-cuerpo-luz-work/backup_r4/.
### Siguiente ronda (6)
- Opinión de Raúl en las gafas sobre nitidez, oleaje, brillo y volumen.
- Caribe real: banco de pago (360Cities) o foto propia.
