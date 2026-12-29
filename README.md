# Meditación personalizada · Cuerpo de luz (prototipo WebXR, una persona)

Cuerpo de energía en realidad virtual para Meta Quest 1/2/3, hecho con three.js (sin build).

- Núcleo blanco en el pecho (0,35 m bajo el visor) que pulsa a 4 ciclos/min por defecto (respiración guiada, regulable de 4 a 8).
- Nubes de partículas luminosas (cian, violeta, rosa) que siguen con retraso: cuerpo, brazos y estelas de las manos.
- «Reflejo» de tu cuerpo de luz en espejo a 1,5 m delante de ti.
- 4 estados: Calma azul · Fusión violeta (el reflejo se funde contigo) · Disolución (se expande y se desvanece) · Luz blanca.
- Mandos o seguimiento de manos.
- En escritorio y móvil: pantalla completa, solo los efectos. Ritmo lento (~0,4×) por defecto. Cambia de estado sola cada 40 s, o fíjalo en el menú. Un toque o clic (fuera del menú) avanza al siguiente. En el móvil, el primer toque intenta el modo de pantalla completa.
- Icono discreto arriba a la derecha (distinto del de VR): abre un menú 2D para estado (Automático o uno de los 4 fijo), velocidad, brillo, pulso, espacio entre cuerpos, densidad de partículas y sonido (on/off y volumen). Al cerrarlo solo quedan los efectos y el icono. Las preferencias se guardan en el navegador. En VR el menú no aparece y los mandos siguen igual.
- Un tono grave (drone de ~61 Hz con armónicos suaves) sale del núcleo del pecho, con audio espacial HRTF: volumen y filtro respiran con el pulso. El volumen es bajo por defecto y entra en un fundido de unos 3,6 s. Arranca con el primer toque, clic o al entrar en VR (el navegador lo exige); no añade texto en pantalla.
- En Quest, un icono discreto (sin letras) inicia la sesión VR si el navegador lo permite.

Parámetros útiles en la URL: `?state=0..3` (estado inicial).

Prototipo de investigación inspirado en la estética «numadélica» descrita en la literatura del IRL (Glowacki et al.).
No es un producto clínico ni sustituye acompañamiento profesional.
three.js r170 (MIT) incluido en `vendor/`.

- En el iPhone, Safari no tiene pantalla completa: pulsa Compartir y «Añadir a pantalla de inicio». Al abrirla desde ahí se ve como una app, a toda la pantalla.

## Meditación personalizada: espacio, energía, color y tronco (menú)
Nada cambia solo: eliges y se queda fijo (el modo «Automático» de estados sigue en el menú 2D, pero ya no es el predeterminado). Todo se guarda en `localStorage` (`cuerpo-de-luz`).
- **Espacio** (fondo): Negro · Universo (estrellas en capas con parallax y titileo) · Blanco infinito (la luz pasa a «absorber» para verse sobre blanco) · Tonos suaves (azules/violetas que cambian muy despacio).
- **Energía**: Calma azul · Fusión violeta · Disolución · Luz blanca. **Color**: Del estilo, Azul, Violeta, Rosa, Dorado, Verde agua, Blanco (valen para cualquier estilo). **Tronco**: Energía sólida (volumen continuo, transparente, con ruido que asciende, fresnel suave y tono cambiante) o Solo partículas.
- **Menú en VR**: mira hacia abajo y aparece un orbe discreto abajo a la izquierda (también unos segundos al entrar). Tócalo con el dedo índice unos 0,3 s, apúntalo con el rayo y pellizca/gatillo, o pulsa A/B/X/Y de los mandos. Se abre un panel flotante con pestañas **Espacio** y **Energía**; se maneja con el rayo (pellizco o gatillo) o tocando con el dedo. Se cierra con la ×, volviendo a pulsar A/B/X/Y o solo a los 30 s sin usarlo.
- **Menú 2D** (escritorio/móvil): icono de arriba a la derecha, mismas secciones.
- Arriba del menú se elige el tipo: «Meditación personalizada» (todo lo anterior) o «Meditación guiada · Espacio de sanación» (ver abajo).
- URL de prueba (sí pueden guardarse en preferencias): `?scene=` o `?fondo=` (`negro|universo|blanco|tonos|expansion|abierto|atravesar`), `?lugar=plaza|naturaleza`, `?guia=sanacion|cosmico|reloj`, `?frases=1`, `?manos=1`, `?abierto=6.5` (minutos), `?fondo=orilla` y `?orilla=7` (minutos, 3–15), `?membrana=1`, `?color=...`, `?trunk=0`, `?med=guiada`.
- Calidad en VR: antialias, foveación 0, escala de framebuffer 1,2.

## Meditación guiada

Segundo tipo de meditación. Por defecto es **Espacio de sanación · con voz** (guion y voz originales). También están **Viaje cósmico · con voz** y la **versión anterior**, que sigue un guion visual y el audio lo pones tú en los auriculares. Detalles más abajo.

- **Empieza**: botón grande en la pestaña «Guía» del menú VR (gatillo o A/X con mando; pellizco o toque con manos) y en la página 2D (barra inferior). En los guiones con voz también arranca el audio de la app, que va a tiempo con los efectos.
- Reloj: tras Empieza hay `−5 s`, `Pausa/Seguir`, `+5 s` y `Reiniciar` (menú VR y barra 2D), y un lector discreto de tiempo junto al orbe. Teclado: `←/→` ±5 s, `Espacio` pausa/seguir (no interviene si escribes en un recuadro de texto).
- Si te sales de la guiada (o cambias a personalizada) el reloj queda en pausa y puedes volver.
- URL: `?med=guiada` fuerza el tipo; `?guia=sanacion|cosmico|reloj` elige el guion; `?gt=SEGUNDOS` arranca pausado en ese punto (pruebas).
- Limitaciones: el ciclo de respiración es libre (la guía no marca el ritmo del aliento); espejos y drone se desactivan en la guiada; el grupo de piernas/pies cuelga de la altura de pie del visor (sentado, los pies quedan «bajo el suelo»).

## Fondos y escenarios nuevos

- **Universo en expansión** es otro fondo: estrellas y una nebulosa tenue que se alejan muy despacio del centro, sin destellos. En el menú VR (pestaña Espacio) y en el panel 2D. URL: `?fondo=expansion`.
- **Universo que llega** es un tercer fondo de cielo (`?fondo=llega` o `?fondo=universo-llega`): las estrellas nacen lejos y fluyen hacia ti y a tu alrededor (nunca a la cara), con paralaje; al acercarse se hacen más grandes y brillantes. No sustituye a Universo ni a Universo en expansión.
- **Disolución en lo abierto**: un bosque con camino, niebla y unas figuras sencillas. Durante unos 6,5 minutos (ajustable, 3–12) el lugar se va vaciando: árboles y personas se disuelven en luz, la niebla se aclara, y al final quedas en un espacio abierto que se funde con el universo. Vuelve a pulsar el botón para empezar de nuevo. URL: `?fondo=abierto` o `?abierto=7`.
- **Atravesar y ser el lugar**: te acercas con un planeo muy suave (o andando de verdad) a una **plaza** o a un paraje de **naturaleza**. Conforme te acercas, tú (manos y cuerpo de luz) y lo que encuentras os disolvéis juntos en partículas; atraviesas todo sin nada sólido y el campo se ensancha como si el lugar y tú fuerais lo mismo. URL: `?fondo=atravesar` o `?lugar=plaza|naturaleza`.

## Frases de luz

Lista editable (una frase por línea) en el panel 2D, guardada en el navegador. Aparecen de una en una en el espacio, legibles, y se disuelven en luz (1–2 min). Se pueden encender o apagar en VR y en 2D. Por defecto van apagadas, con una lista de ejemplo. URL: `?frases=1`.

## Manos que se deshacen

Opción aparte, con su interruptor (VR y 2D). Las manos pierden solidez poco a poco (~2 min) y se quedan translúcidas; sueltan partículas que flotan un instante (0,5–1,5 s) y luego caen con una gravedad suave. No sustituye a la estela habitual de las manos. URL: `?manos=1`.

## Meditación guiada con voz

En la pestaña Guía (y en el panel 2D) hay tres guiones:

- **Espacio de sanación · con voz** (predeterminado): recorre el arco (lugar sólido, disolución por zonas, vacío como posibilidad, esfera, cuerpo de luz, irradiación, cierre azul). Guion y voz **originales** (voz de Raúl Zuara). Unos 27 min, con pausas largas. Empieza lanza el audio y los efectos van con él. `?guia=sanacion`
- **Viaje cósmico · con voz**: vuelo lento entre estrellas y nebulosas, un planeta que se disuelve, un agujero negro (horizonte y anillo de acrecimiento, de coste bajo), la Tierra con luces y presencias, y el paso a través de ella hasta ser el espacio. Guion y voz originales, misma voz, unos 16 min. `?guia=cosmico`
- **Versión anterior · tu audio**: el guion visual anterior, sin voz en la app (pones tú el audio en los auriculares). `?guia=reloj`

## Orbe del menú en VR

El botón pequeño del menú queda casi invisible y **solo aparece cuando giras las palmas hacia la cara** (detección con las manos; con mandos, el dorso o la parte de abajo hacia la cara). Fundido corto y un poco de histéresis para que no parpadee. Pellizco o gatillo lo abre como antes. Los botones A/B/X/Y siguen abriendo el menú, para no quedarte sin acceso.

## Orilla de partículas

Un mar en calma delante de ti, con una orilla de arena y la espuma que va y viene (el cielo es un crepúsculo suave). A lo largo de unos 7 minutos (ajustable 3–15):

1. la arena y luego el agua se deshacen en partículas de luz (como en el resto de escenas, de sólido a puntos),
2. el mar sube hasta rodearte y tu cuerpo de luz y tus manos se funden en él (sueltan partículas que se reparten por la superficie),
3. el mar se extiende hasta el horizonte y más allá: el visor «se retira» despacio (se mueve el mundo, nunca tu cabeza) y ves el planeta entero cubierto de mar, con tus partículas repartidas por todo él, sobre un cielo de estrellas.

Dónde: menú VR → pestaña Espacio → **Orilla de partículas**; en 2D, panel → Espacio (aparece un control de duración). Volver a pulsarlo reinicia el arco. URL: `?fondo=orilla`, `?orilla=7` (minutos; también selecciona el fondo). Cuesta poco: ~3.200 puntos locales + ~9.500 del planeta + un plano, sin texturas. Funciona en personalizada y en guiada; el resto de escenas no cambian.

## La membrana

Una burbuja de luz que nace de la esfera del pecho y te envuelve. Se adelgaza y se vuelve transparente cuando abres las manos (distancia entre manos, o entre mandos si no hay manos) y se cierra más densa al juntarlas. Opción aparte: menú VR → Espacio → «La membrana» (fila de opciones), panel 2D → «La membrana», o `?membrana=1`. Se guarda en las preferencias. Pensada para fondos oscuros (en «Blanco infinito» apenas se ve). En el escritorio las manos son simuladas, así que la burbuja respira sola.

## Universo (profundidad) y Universo que llega

- **Universo** mantiene su aspecto (puntos blancos/azulados, vía láctea tenue, destello suave), pero ahora tiene **tres capas de verdad**: lejos (el cielo), media (8–18 m) y cerca (0,85–4 m, más densas, más grandes y más brillantes). Están fijas en el mundo, así que al mover la cabeza o el cuerpo hay paralaje claro. Un desplazamiento muy lento da la sensación de un espacio infinito en movimiento. En este fondo no se pinta la silueta de torso y brazos (las manos sí).
- **Universo que llega** es un fondo distinto (`?fondo=llega` o `?fondo=universo-llega`). Las partículas nacen en un volumen profundo, se acercan, te rodean (pasan a ~0,7–1,5 m de la cabeza, no entran en la cara) y se desvanecen detrás. Las cercanas se hacen más grandes y brillantes; la velocidad varía un poco, como una respiración. El visor no se mueve. En el menú VR, pestaña Espacio.

## Orilla realista, Orilla con trazado de rayos, Cosmos real y Cosmos con trazado de rayos

Todos están en el menú VR, pestaña **Espacio**: botón **Orilla** (debajo salen *Partículas · Realista (HDRI) · Rayos (exp.)*) y botón **Cosmos** (debajo salen *Fotos reales (NASA) · Trazado de rayos (exp.)*). También están en el panel 2D. Las imágenes se cargan solo al elegir el fondo (carpeta `assets/`, ~4,7 MB en total).

- **Orilla realista (HDRI)** `?fondo=orilla-real`: el mismo recorrido que la Orilla de partículas (playa → partículas → el mar rodea el planeta), pero empieza en una playa de verdad: cielo 360° de un HDRI de Poly Haven, arena fotográfica (color + relieve) iluminada por el sol de la foto y agua con olas en normal map, reflejo del cielo, Fresnel, absorción (turquesa en lo poco profundo) y espuma. Las texturas quedan ancladas al suelo, así que al inclinarte la arena no se desliza.
- **Orilla · trazado de rayos (experimental)** `?fondo=orilla-rt`: cada píxel lanza un rayo contra el océano (campo de alturas animado: marcha + bisección), rebota un rayo reflejado al cielo HDRI y otro refractado hasta el fondo de arena, con absorción y cáusticas. Se calcula a resolución completa (en WebXR no hay una forma sencilla de reducirla por ojo); para aliviar el Quest se usa foveación fija mientras está activo y, si entras en VR con este fondo ya elegido, 100 % de resolución en vez de 120 %.
- **Cosmos real** `?fondo=cosmos-real`: mapa de estrellas real de la NASA, nebulosas del Hubble muy lejos, y la Tierra, la Luna y Júpiter con sus mapas reales, iluminados por el sol. Viajas hacia delante: los planetas se acercan y pasan a tu lado (el visor no se mueve; se mueve el mundo, despacio) y un polvo fino da paralaje. Tu cuerpo de partículas se mantiene. Es distinto del Viaje cósmico guiado.
- **Cosmos · trazado de rayos (experimental)** `?fondo=cosmos-rt`: un agujero negro con lente gravitatoria de verdad (se trazan los rayos de luz curvados en Schwarzschild sobre el mismo mapa de estrellas, con sombra, anillo de fotones y disco de acreción con brillo Doppler) y una nebulosa volumétrica (raymarch). Solo ocupan una parte del campo de visión.

Alias de URL: `orilla-hdri`, `orilla-realista`, `orilla-rayos`, `cosmos`, `cosmos-rayos`, `agujero-negro`.

### Créditos de imágenes

- Playas nuevas (Paisajes 16K): «Umhlanga Sunrise» (`?fondo=paisaje:umhlanga_sunrise`, Amanecer en la arena), «Illovo Beach Balcony» (`?fondo=paisaje:illovo_beach_balcony`, Terraza sobre el mar) y «Sundowner Overlook» (`?fondo=paisaje:sundowner_overlook`, Mirador del océano), todas de Poly Haven (polyhaven.com), licencia CC0, convertidas a cubemap 6×4096 con realce de nitidez suave.
- Sonidos de agua (`audio/agua/olas.mp3`, `orilla.mp3`, `brisa.mp3`): generados con ElevenLabs Sound Effects para este proyecto.
- Cielo de la orilla: HDRI «Secluded Beach», Poly Haven (CC0), convertido a JPG 2k.
- Arena: «Coast Sand 01», Poly Haven (CC0). Normales del agua: `waternormals.jpg` de los ejemplos de three.js (MIT).
- Estrellas: NASA/Goddard Space Flight Center Scientific Visualization Studio, *Deep Star Maps 2020* (dominio público).
- Tierra: NASA Visible Earth, *Blue Marble* (dominio público).
- Luna: NASA SVS, *CGI Moon Kit* (datos LRO; dominio público).
- Júpiter: NASA/JPL/Space Science Institute, mapa de Cassini PIA07782 (dominio público).
- Nebulosas: «Pilares de la Creación» y «Mystic Mountain» (Carina), NASA, ESA y Hubble Heritage Team / Hubble 20th Anniversary Team (STScI/AURA).

### Nuevos paisajes 16K de espaciosidad (Poly Haven · CC0)
Convertidos desde HDR 16K reales (fuentes 24K–30K) a cubemap 6×4096 + vista previa:
- **Playa infinita** (`?fondo=paisaje:witsand_beach`) — *Witsand Beach*, Poly Haven (CC0).
- **Dunas y nubes** (`?fondo=paisaje:ingwe_beach_sunny`) — *Ingwe Beach Sunny*, Poly Haven (CC0).
- **Cabo del océano** (`?fondo=paisaje:fransmanshoek_hill`) — *Fransmanshoek Hill*, Poly Haven (CC0).
- **Lago al atardecer** (`?fondo=paisaje:qwantani_sunset`) — *Qwantani Sunset*, Poly Haven (CC0).
- **Llanura al alba** (`?fondo=paisaje:bloem_field_sunrise`) — *Bloem Field Sunrise*, Poly Haven (CC0).
- **Meseta de montaña** (`?fondo=paisaje:drakensberg_solitary_mountain`) — *Drakensberg Solitary Mountain*, Poly Haven (CC0).
- **Salar luminoso** (`?fondo=paisaje:aarfontein_broken_dam`) — *Aarfontein Broken Dam*, Poly Haven (CC0).
- **Llanura nevada** (`?fondo=paisaje:passendorf_snow`) — *Passendorf Snow*, Poly Haven (CC0).

### Vídeos 360° de espaciosidad con cámara fija (CC BY 3.0)
Todos en bucle continuo con fundido suave en la costura, cargados bajo demanda y liberados al cambiar:
- **Playa turquesa** (`?fondo=video:playa_turquesa`, 5760×2880 VP9 + sonido real de mar) — *Turks and Caicos in VR ~ COMO Parrot Cay Moment of Zen ~ ASMR in 8k 360º Virtual Reality* por Luxury Travel VR (https://www.youtube.com/watch?v=IRO6oqGrq8Y), licencia CC BY 3.0.
- **Costa nórdica** (`?fondo=video:costa_nordica`, 3840×1920 H.264 + sonido real de costa) — *VR Nature, Sounds of Nature - Scandinavia 1 - 360º 4K* por DiVa.Scenes (https://www.youtube.com/watch?v=CPJ7eiB9eFk), licencia CC BY 3.0.
- **Playa y cielo** (`?fondo=video:playa_cielo`, 3840×1920 H.264, timelapse silencioso) — *3D 360 4K Motion TIme-lapse - Oceanside Beach* por 2FILMZ Studios, Wikimedia Commons (https://commons.wikimedia.org/wiki/File:3D_360_4K_Motion_TIme-lapse_-_Oceanside_Beach.webm), licencia CC BY 3.0.
- **Lago Bled** (`?fondo=video:lago_bled`, 3840×1920 H.264, timelapse ralentizado silencioso) — *Video 360°. Timelapse. Bled Lake in Slovenia.* por Fabio Casati, Wikimedia Commons (https://commons.wikimedia.org/wiki/File:Video_360%C2%B0._Timelapse._Bled_Lake_in_Slovenia..webm), licencia CC BY 3.0.
