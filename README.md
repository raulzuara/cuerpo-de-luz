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
- En el menú queda sitio para otro tipo de meditación («Otra · próximamente»).
- URL de prueba (no se guardan): `?scene=negro|universo|blanco|tonos`, `?color=azul|violeta|rosa|dorado|agua|blanco`, `?trunk=0`.
- Calidad en VR: antialias, foveación 0, escala de framebuffer 1,2.
