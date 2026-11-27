---
name: traducir
description: Traduce al español un fragmento de la aventura (sala, PNJ, tabla, objeto) aplicando docs/glosario.md y preguntando al usuario cualquier duda de traducción. Úsala siempre que haya que pasar texto de la aventura del inglés al español.
---

# Traducir contenido de la aventura

## Antes de empezar
1. Lee `docs/glosario.md` completo.
2. Localiza el texto original en `__MATERIAL__/` (texto extraído del PDF; busca las marcas de página). Si viene
   de un PDF a dos columnas, reordena las frases partidas y comprueba que no mezclas columnas. Si algo es
   ambiguo, consulta el PDF.

## Al traducir
- Castellano de España, con el tono del original (si es conciso y en viñetas, mantenlo).
- Respeta la estructura del original (descripción, viñetas, variantes por estado…).
<!-- capa:shadowdark -->
- Términos de reglas: los del sistema Shadowdark en español (`.shadowdark-src/i18n/es.json`) y los fijados en el
  glosario.
- Conversiones de reglas (save, distancias, HP, tesoro…): aplica solo las reglas ✅ de `docs/shadowdark.md`; para
  las 🔁 o ❓, deja una marca `[[CONVERSIÓN?: …]]` y pregunta.
- Para conocer la regla de Shadowdark que corresponde, consulta `referencia/shadowdark/reglas/` (índice en `00-indice.md`) antes de proponer nada.
<!-- /capa:shadowdark -->
- Juegos de palabras, nombres con significado, títulos de libros y términos inventados son **dudas**: no los
  decidas tú.

## Dudas
Junta todas las dudas del fragmento y pregúntalas **en una sola tanda** (herramienta de preguntas, como máximo
4 por tanda), cada una con 2 o 3 propuestas y tu recomendación primero. Tras la respuesta:
- añade o actualiza el término en `docs/glosario.md` con ✅;
- aplica la elección en todo el fragmento (y búscala en el contenido ya traducido: `grep -rn` en `src/packs`).

## Entrega
Devuelve el texto traducido en el formato que pida la tarea (HTML del diario, YAML del pack…) y la lista de
términos nuevos que se han añadido al glosario.
