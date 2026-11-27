---
name: crear-sala
description: Crea el diario (JournalEntry) de una sala o localización de la aventura en YAML para src/packs, traducido, con sus variantes, tesoros, enlaces a PNJ, objetos y tablas, y pruebas de reglas. Úsala al montar el contenido localización a localización.
---

# Crear el diario de una sala

## Antes de empezar
Comprueba en `docs/decisiones.md` cómo se organizan los diarios en este proyecto (por ejemplo, un JournalEntry
por planta o zona con una página por sala, solo para el GM, con nota de mapa en la escena). **Si no está
decidido, pregúntalo antes de crear el primero** y regístralo.

## Pasos
1. Busca la localización en `docs/aventura.md` (página y zona) y lee el texto completo en `__MATERIAL__/`,
   incluidos los mapas anotados, que a veces añaden detalles.
2. Traduce con la skill `traducir` (glosario y dudas en una sola tanda).
3. Estructura de la página (salvo que `docs/decisiones.md` diga otra cosa): *Descripción* (viñetas del
   original) → *Tesoro* → variantes por estado o tiempo, si la aventura las tiene → *Conexiones*. Sin texto para
   leer en voz alta si el original no lo trae.
4. Formato HTML de la página (`text.content`):
   - Clases bajo `.__CSS__` (por ejemplo `<section class="__CSS__-variante">`) para darles estilo en
     `styles/modulo.css`.
   - PNJ, objetos, tablas y otras salas con enlaces **al documento del mundo**: `@UUID[Actor.<id>]{Nombre}`,
     `@UUID[Item.<id>]`, `@UUID[RollTable.<id>]`, `@UUID[JournalEntry.<id>.JournalEntryPage.<pageId>]{Sala}`.
     **No uses `Compendium.…`**: dentro de un Adventure los documentos no se pueden enlazar sueltos, pero
     `Adventure#import` conserva los `_id` (`keepId: true`), así que los enlaces funcionan tras importar. Si el
     documento enlazado aún no existe, deja `[[ENLACE?: nombre]]` y anótalo en la entrega.
<!-- capa:shadowdark -->
   - Pruebas: `[[check 12 dex]]` (enriquecedor de Shadowdark), solo con conversiones ✅.
<!-- /capa:shadowdark -->
   - Tiradas: `[[/r 2d6]]`.
5. `flags.__MODULE_ID__`: `{ clave: "<sala-en-kebab>" }` (y la zona, si hace falta) para que la automatización
   pueda encontrar la sala.
6. Fichero: `src/packs/__PACK__/diarios/<zona>.yml`; cada sala es una entrada de `pages`. `_id` con
   `npm run -s id` para el diario y cada página; `folder:` = `_id` de `carpetas/raiz-diarios.yml`. Ownership
   `default: 0` si es solo para el GM. Nunca cambies un `_id` existente.
7. Si la escena existe, añade la nota de mapa (`Note`) en el centro de la sala, con `entryId` y `pageId`. Si no,
   anota las coordenadas en la entrega.
8. Ejecuta la skill `verificar`.

## Entrega
Ruta del YAML, enlaces pendientes `[[ENLACE?]]`, conversiones pendientes `[[CONVERSIÓN?]]` y términos añadidos
al glosario.
