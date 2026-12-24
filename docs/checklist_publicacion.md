# Checklist de publicación: disrupthings-web v1

Revisado el 13 de octubre de 2026, 21:30 CDMX, con Chromium (Playwright) a 390 px y 1280 px, modo claro y oscuro, en servidor local. No probado aún en el dominio real ni en un teléfono físico.

| # | Punto | Estado | Qué se hizo o por qué |
| --- | --- | --- | --- |
| 1 | Política de privacidad | Cumple con límite | `privacidad.html` según la LFPDPPP 2025. Falta el domicilio legal completo de DS y revisión de un abogado |
| 2 | Términos y condiciones | Cumple | `terminos.html` |
| 3 | API y secretos | Cumple | Sitio estático, sin llaves ni tokens |
| 4 | Forzar HTTPS | Pendiente del hosting | Activar "Enforce HTTPS" en GitHub Pages o "Always Use HTTPS" en Cloudflare |
| 5 | Banner de cookies | No aplica | Sin cookies ni analítica de terceros |
| 6 | Título y metadescripción | Cumple | En todas las páginas, ES y EN |
| 7 | Vista previa del enlace | Cumple | Open Graph y Twitter con `og.png` y `og-en.png` de 1200×630 |
| 8 | Favicon | Cumple | `favicon.svg` y `apple-touch-icon.png` |
| 9 | Sitemap y robots.txt | Cumple | Con hreflang ES/EN; `/docs/` fuera del índice |
| 10 | Texto ALT | Cumple | Sin imágenes de contenido; íconos con `aria-hidden`, conversación con `aria-label` |
| 11 | Comprimir imágenes | Cumple | PNG optimizados, 44 KB cada imagen social |
| 12 | Velocidad de carga | Cumple con límite | Página estática de ~30 KB, tipografías propias y foto de arranque de 15 KB. Medir con PageSpeed ya publicada |
| 13 | Contraste | Cumple | Texto secundario 7.0:1 (claro) y 8.2:1 (oscuro); etiqueta rosa 4.8:1 y 5.4:1; mínimo medido 4.65:1 |
| 14 | Móvil | Cumple | Sin scroll horizontal a 390 px en las 5 páginas; tabla de precios se apila en teléfono |
| 15 | Página 404 | Cumple | `404.html` con `noindex` |
| 16 | Enlaces rotos | Cumple con límite | Anclas internas y páginas OK. Externos: pilotolegal.disrupthings.com responde; Calendly responde, pero el evento se llama "Piloto Legal" |
| 17 | Validar formularios | No aplica | Sin formularios; contacto por correo y Calendly |
| 18 | Spam / fuerza bruta | No aplica | Sin formularios ni login |
| 19 | Analítica | Decisión: sin analítica por ahora | Propuesta: Cloudflare Web Analytics, que no usa cookies |
| 20 | CTA claro | Cumple | Un botón principal por pantalla: Ver productos, Agendar una llamada |

## Mejoras propuestas

| Mejora | Calificación | Estado |
| --- | --- | --- |
| Versión en inglés con hreflang, porque los programas de créditos revisan en inglés | 9 | Implementada (`/en/`) |
| Tabla de precios apilada en teléfono | 8 | Implementada |
| Analítica sin cookies (Cloudflare Web Analytics) | 7 | Propuesta; requiere la cuenta de Cloudflare |
| Evento de Calendly general de DS en lugar de "Piloto Legal" | 7 | Propuesta; requiere tu cuenta de Calendly |
| Fuentes alojadas en el propio sitio, sin Google Fonts | 6 | Hecho |
| Versión en ruso, como el sitio anterior | 5 | Propuesta |


# Revisión v2: páginas por proyecto

Revisado el 20 de octubre de 2026, 20:30 CDMX, con Chromium (Playwright) a 390 px y 1280 px en servidor local: 17 páginas (inicio ES/EN, legales, 404 y 12 páginas de proyecto).

| # | Punto | Estado | Qué se hizo o por qué |
| --- | --- | --- | --- |
| 6 | Título y metadescripción | Cumple | Las 12 páginas de proyecto las generan `tools/build.py` desde `content/proyectos.json` |
| 7 | Vista previa del enlace | Cumple | Open Graph en inicio y proyectos; legales y 404 sin imagen social a propósito |
| 9 | Sitemap | Cumple | `sitemap.xml` regenerado con las 12 páginas y alternates ES/EN |
| 13 | Contraste | Cumple | Las páginas nuevas usan los mismos tokens (texto secundario 7.0:1 claro, 8.2:1 oscuro) |
| 14 | Móvil | Cumple | Sin scroll horizontal a 390 px en las 17 páginas |
| 16 | Enlaces rotos | Cumple | Internos OK. Calendly gratis permite un solo evento: todos los botones van a `diagnostico` con el proyecto prellenado (`?a1=`); verificado en vivo el 20 oct 2026, 20:30 |
| 20 | CTA claro | Cumple | Un botón por página de proyecto (agendar demo); Acompañamiento sin botón, solo aviso |

# Revisión v3: turnos de 46 horas

Revisado el 23 de diciembre de 2026, 12:45 CDMX, con Chrome a 390 px y 1280 px, claro y oscuro, en servidor local. No probado en el dominio ni en un teléfono físico.

| # | Punto | Estado | Qué se hizo o por qué |
| --- | --- | --- | --- |
| 7 | Vista previa del enlace | Cumple | `og.png`, `og-en.png` y `og-turnos.png` nuevas |
| 9 | Sitemap | Cumple | Sólo inicio, turnos y legales; escuelas queda con `noindex` |
| 14 | Móvil | Cumple | Sin scroll horizontal en 8 páginas |
| 16 | Enlaces rotos | Cumple con límite | Internos OK; Calendly y DOF no se abrieron en esta prueba |
| 17 | Validar formularios | Cumple | La calculadora pide datos si falta alguno y no guarda nada |
| 20 | CTA claro | Cumple | Calcular mis turnos en inicio; Agendar una llamada en turnos |

# Revisión v4: Disruptor, laboratorio y consultoría

Revisado el 23 de diciembre de 2026, 20:05 CDMX, con Chrome automatizado a 360, 390, 412, 1280, 1470 y 1920 px, claro y oscuro, en servidor local. No probado en el dominio ni en un teléfono físico.

| # | Punto | Estado | Qué se hizo o por qué |
| --- | --- | --- | --- |
| 3 | API y secretos | Cumple con límite | Búsqueda de llaves en los archivos actuales sin resultados. |
| 4 | Forzar HTTPS | Se revisa al publicar | Depende del hosting |
| 7 | Vista previa del enlace | Cumple | `og.png` y `og-en.png` con Disruptor |
| 12 | Velocidad de carga | Cumple con límite | El robot pesa cerca de 640 KB comprimido; el texto se lee antes de que cargue. Medir en el dominio |
| 13 | Contraste | Cumple | Texto secundario 5.4:1 (claro) y 6.9:1 (oscuro) |
| 14 | Móvil | Cumple con límite | Sin scroll horizontal; botones y enlaces de 44 px o más, salvo uno en el texto legal. Falta un teléfono real |
| 16 | Enlaces rotos | Cumple con límite | Internos OK; Calendly y DOF no se abrieron en esta prueba |
| 20 | CTA claro | Cumple | Agendar una llamada como principal; Calcular mi costo de 46 horas como secundario |

# Revisión v5: cuatro idiomas, dos páginas y método en 3 semanas

Revisado el 23 de diciembre de 2026 con Chrome automatizado a 390, 1280, 1470 y 1920 px, claro y oscuro, en servidor local. No probado en el dominio ni en un teléfono físico.

| # | Punto | Estado | Qué se hizo o por qué |
| --- | --- | --- | --- |
| 7 | Vista previa del enlace | Cumple | `og.png`, `og-en.png`, `og-pt.png` y `og-ru.png` con la frase nueva |
| 9 | Sitemap | Cumple | Consultoría, Laboratorio y proyectos en ES, EN, PT y RU |
| 14 | Móvil | Cumple con límite | Sin scroll horizontal a 390 px. Falta un teléfono real |
| 16 | Enlaces rotos | Cumple con límite | Internos OK; Calendly y DOF no se abrieron en esta prueba |
| 20 | CTA claro | Cumple | Agendar una llamada en inicio, Consultoría y Contacto |

Pendiente: revisión de PT y RU por una persona nativa.
