---
name: importar-notion
description: Importa a fuentes/notion/ el contenido de la aventura escrito en Notion (página raíz y subpáginas, o una base de datos) como Markdown con metadatos, detecta qué ha cambiado desde la última importación y descarga los mapas e imágenes adjuntos a fuentes/mapas/. Úsala al empezar una migración, cuando el usuario diga que ha actualizado Notion, o cuando haya que consultar el texto fuente.
---

# Importar desde Notion

Se usa el conector de Notion de Claude (herramientas `notion-fetch`, `notion-search`, `notion-query-data-sources`,
`notion-get-file-download-urls`). Solo **lectura**: nunca escribas en Notion sin que el usuario lo pida.

## Dónde queda

```
fuentes/notion/
  _indice.md               árbol de páginas: título, fichero, id, última edición en Notion, estado
  <ruta-en-kebab>.md       una página por fichero (subpáginas en subcarpetas)
fuentes/mapas/             imágenes y .dd2vtt adjuntos (fuera de git; las escenas usan copias en assets/)
```

Cada `.md` empieza con:
```markdown
---
notion_id: <id>
notion_url: <url>
titulo: <título>
editado: <fecha de última edición que da Notion>
importado: <AAAA-MM-DD>
---
```
y sigue con el contenido **tal cual** lo devuelve Notion (Notion-flavored Markdown). No resumas, no corrijas y
no traduzcas aquí: es la fuente. `fuentes/notion/` se versiona, así que `git diff` muestra qué ha cambiado entre
importaciones.

## Pasos

1. **Raíz**: si `docs/progreso.md` ya tiene la URL de la página raíz o de la base de datos, úsala; si no,
   pregúntala (o busca con `notion-search` y pide confirmación) y guárdala en `docs/progreso.md`.
2. **Recorre el árbol** con `notion-fetch`: la raíz y cada subpágina enlazada (`<page url=…>`), en profundidad.
   Si es una base de datos, obtén su `collection://` y lista las filas con `notion-query-data-sources` (modo
   `rows`); cada fila es una página. Comprueba `truncated` y `unknown_block_ids`: si falta contenido, vuelve a
   pedir esos bloques y, si no se puede, anótalo en el índice como ⚠.
3. **Cambios**: compara el `editado` de cada página con el del fichero existente. Escribe solo las nuevas o
   cambiadas; las que ya no existan en Notion **no se borran**: márcalas «⚠ eliminada en Notion» en el índice y
   pregunta.
4. **Adjuntos**: para las imágenes y ficheros de las páginas de mapas (`.dd2vtt`, `.png`, `.jpg`, `.webp`),
   pide las URL firmadas con `notion-get-file-download-urls` y descárgalas a `fuentes/mapas/<página>/` con
   `curl -L -o`. Anota en el `.md` de la página qué fichero local corresponde a cada imagen.
5. **Resumen**: `git diff --stat fuentes/notion` y una lista de páginas nuevas, cambiadas y eliminadas, con lo
   que afecta a lo ya migrado (mira en `docs/progreso.md` qué salas, PNJ o escenas salieron de cada página) para
   proponer qué hay que rehacer.

## Convenciones de lectura (para las demás skills)

- Las páginas de Notion son la **fuente de verdad** del contenido propio. Si algo del módulo contradice a
  Notion, manda Notion; si Notion es ambiguo o contradictorio, pregunta.
- Las notas del autor para sí mismo (comentarios, «TODO», texto tachado, bloques marcados como notas del GM) se
  conservan en la copia, pero se preguntan antes de pasarlas al módulo.
- Las referencias a reglas que haga el texto se comprueban contra `referencia/` (skill `procesar-manual`).
