# Guía para DEV

Sitio estático de Disrupthings en español, inglés, portugués y ruso. Rama de trabajo: `turnos-46`. `main` tiene la versión anterior.

## Reglas

- DEV construye y prueba. Rumbo, precios y textos de venta los define el CEO; Mauricio aprueba.
- Nada se publica en disrupthings.com sin el "dale" de Mauricio.
- La vista previa es siempre https://mrnr1983.github.io/disrupthings-web/ y se actualiza con `sh tools/pruebas/publicar_pages.sh`. No se crean enlaces nuevos.
- Este repositorio es público: aquí no van llaves, datos de clientes, estrategia ni pendientes de seguridad.
- Código sin comentarios. Todo cambio pasa las pruebas antes de avisar.

## Dónde está cada cosa

- `content/`: todos los textos. `portada.json` (inicio, menú, método, contacto), `disruptor.json` (lo que dice Disruptor), `automatizaciones.json` (Consultoría), `proyectos.json` (Laboratorio y proyectos).
- `tools/build.py`: genera todas las páginas. El HTML no se edita a mano, salvo aviso, términos y 404. Al cambiar algo de `assets/` se sube `CSS_V`.
- `tools/robot/robot.js`: Disruptor. Se compila a `assets/automata.js` con `tools/robot/build.sh`.
- `tools/robot/esculpir.py`: cuerpo de Disruptor, genera `assets/androide.bin`.
- `assets/puntos.js`: puntos del fondo en espiral de phi. `assets/portada.js`: ajuste de títulos y menú. `assets/site.js`: idiomas y transición entre páginas.
- En `disruptor.json`, el texto entre `[[ ]]` abre la agenda.
- Cada frase de Disruptor lleva su cara antes de `|`: `feliz` (amable), `guino` (chiste), `atento` (dato serio), `sorpresa`, `enojado` y `roto`.

## Decisiones de diseño

- Consultoría va primero en todo. La portada es la entrada general; Laboratorio es la entrada desde redes.
- Color DS (`--dot`): voz de Disruptor, puntos ortográficos y detalles de temporada. Nada más.
- Disruptor cruza texto sólo mientras se mueve. Su globo nunca tapa letras ni botones; si no cabe, no sale.
- Primero explica y luego el chiste, en frases cortas que se entiendan sin contexto. Nunca suena grosero ni presume actitud.
- Un detalle por temporada, por fecha. Se prueba con `?temporada=navidad`, `cumple` o `primavera`.
- Los puntos del fondo casi no se ven.
- Menús fijos: en computadora uno arriba con todo; en celular, logo e idioma arriba y secciones abajo.
- La vista previa abre directo por idioma o sección con `#en`, `#pt`, `#ru`, `#lab`, `#consultoria` y `#turnos` al final del enlace.

## Trabajar

```
python3 tools/build.py
sh tools/robot/build.sh
python3 -m http.server 8123
python3 tools/pruebas/ver.py
python3 tools/pruebas/fijo.py
python3 tools/pruebas/fallas.py
python3 tools/pruebas/vista_previa.py /tmp/ds/vista
```

Las pruebas usan Playwright con Google Chrome. `ver.py` revisa todas las páginas a 390 y 1280 px, claro y oscuro; `fijo.py`, que los títulos fijos no se encimen; `fallas.py`, que Disruptor aparezca aunque falle el 3D o la red. `vista_previa.py` prepara la carpeta para el artefacto.

## Primera tarea: Laboratorio como entrada desde redes

1. Enlace corto `/lab`.
2. Imagen propia al compartir Laboratorio, en los cuatro idiomas.
3. Salida clara a Consultoría: "¿Tienes esto en tu empresa? Lo resolvemos."
4. Marcar el origen en los enlaces de agenda, para saber de dónde llega cada llamada.

## Pendientes

- Probar en un teléfono real, incluida la mirada por inclinación.
- Revisión de portugués y ruso por una persona nativa.

## Lados

Disruptor alterna de lado para balancear. `lados` en `pagina_viva` (tools/build.py) dice qué secciones lo llevan a la izquierda.

## Arranque y toques

- La foto de Disruptor (`assets/pose/`) se ve mientras carga el 3D y se queda si falla. Si cambia el robot: borrar las fotos y correr `python3 tools/pruebas/fotos.py`.
- Toques: panza da cosquillas; la zona íntima lleva dos avisos y al tercero se va y regresa. Se prueba con `python3 tools/pruebas/toques.py`. Frases en `content/disruptor.json`.

## Idiomas

No se usa la IP. En EN, PT y RU los turnos de 46 horas van al final del Laboratorio. Si el navegador está en otro idioma, Disruptor ofrece cambiar una sola vez (`ofrece` en portada.json). Prueba: `tools/pruebas/idioma.py`. Baile: `tools/pruebas/baile.py`.

## Botones de Disruptor

Cabeza: menú con Consultoría, Laboratorio y Agendar. Cuerpo: agendar. Corazón, panza, espalda y zona íntima: juego. Arrastrar: gira, y si se avienta se cae. Prueba: `tools/pruebas/botones.py`.

## Quieto

A los 12 segundos sin actividad Disruptor medita (`monje` en `disruptor.json`). En la portada invita una sola vez a ver el tráiler (`trailer`). En celular su lienzo va anclado a la página, no a la pantalla.

## Tráiler

- Videos: `assets/trailer/{es,en,pt,ru}.mp4` y su portada `.webp`. Sólo se descargan al abrir "Ver tráiler" en la portada o el Laboratorio.
- Fuentes: `tools/trailer/`. `robot.py` graba los cuadros de Disruptor con `film.js`, `trailer.py` dibuja los 10,000 puntos, `musica.py` compone el sonido y `web.sh` comprime. Las rutas apuntan a la carpeta de trabajo original: ajústalas antes de correrlos.
- `LG=ru python3 trailer.py ver 4.8 28` saca una muestra; `graba` hace el video completo.
- Prueba: `python3 tools/pruebas/trailer.py`.

## Origen de las visitas

Los enlaces con `utm_source`, `utm_medium` o `utm_campaign` se recuerdan durante la visita y pasan a Calendly al agendar. Ahí se ve de qué publicación llegó cada cita. No usa cookies. La imagen al compartir el Laboratorio es `assets/og-lab*.jpg` y se genera con `tools/trailer/portadas_lab.py`.
