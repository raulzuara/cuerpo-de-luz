# Cuerpo de luz · prototipo WebXR (paso 1, una persona)

Cuerpo de energía en realidad virtual para Meta Quest 1/2/3, hecho con three.js (sin build).

- Núcleo blanco en el pecho (0,35 m bajo el visor) que pulsa a 6 ciclos/min (respiración guiada).
- Nubes de partículas luminosas (cian, violeta, rosa) que siguen con retraso: cuerpo, brazos y estelas de las manos.
- «Reflejo» de tu cuerpo de luz en espejo a 1,5 m delante de ti.
- 4 estados: Calma azul · Fusión violeta (el reflejo se funde contigo) · Disolución (se expande y se desvanece) · Luz blanca.
- Mandos o seguimiento de manos. Gatillo o pellizco: siguiente estado · botón lateral (agarre): anterior.
- En escritorio y móvil: pantalla completa, solo los efectos. Cambia de estado sola cada 24 s; un toque o clic avanza al siguiente. En el móvil, el primer toque intenta el modo de pantalla completa.
- En Quest, un icono discreto (sin letras) inicia la sesión VR si el navegador lo permite.

Parámetros útiles en la URL: `?state=0..3` (estado inicial).

Prototipo de investigación inspirado en la estética «numadélica» descrita en la literatura del IRL (Glowacki et al.).
No es un producto clínico ni sustituye acompañamiento profesional.
three.js r170 (MIT) incluido en `vendor/`.

- En el iPhone, Safari no tiene pantalla completa: pulsa Compartir y «Añadir a pantalla de inicio». Al abrirla desde ahí se ve como una app, a toda la pantalla.
