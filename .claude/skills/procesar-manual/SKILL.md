---
name: procesar-manual
description: "Convierte un manual de reglas (PDF) en una referencia consultable en ../_referencia/<nombre>/: texto íntegro con páginas para hacer grep y apartados en Markdown, fieles al manual y con cada dato citado y verificado. Úsala cuando el usuario quiera añadir un manual, suplemento o bestiario de referencia, o ampliar o corregir uno existente."
---

# Procesar un manual de referencia

Objetivo: que Claude consulte reglas leyendo **un apartado corto** en vez del manual entero, sin perder
fiabilidad: **todo dato del resumen sale del manual, lleva su página y se ha comprobado contra el texto**.

## Estructura (carpeta compartida, fuera de git, para todos los proyectos)

```
../_referencia/<nombre>/            (desde un proyecto: referencia/<nombre>/, tras npm run link)
  texto/<fichero>.txt               texto íntegro con `===== PAGE n =====` (y la página impresa si difiere)
  reglas/00-indice.md               qué hay en cada apartado, fuentes, desfase de páginas, terminología
  reglas/NN-<tema>.md               un apartado por tema (30-80 líneas), con páginas
  reglas/VERIFICACION.md            qué se ha verificado, cuándo y contra qué
  contenido/                        (opcional) el contenido de juego del manual por partes, para traducir compendios
```

**`contenido/`** (cuando el manual se va a usar para traducir los compendios de un sistema o módulo, p. ej. con
Babele): a diferencia de `reglas/` (resúmenes), lleva el **texto del manual tal cual**, por partes (clases, conjuros,
equipo, bestiario, objetos mágicos, tablas…), con el nombre del documento del compendio entre paréntesis
(`### Bola de fuego (Fireball) · p. 56`). Los pares se casan **por el contenido**, no por el nombre (CA/PG/NV en
monstruos; círculo, duración y alcance en conjuros); lo que el manual no nombra se marca *(propuesta)*. Cierra con
`99-correspondencia.md` y `.json` (nombre original → traducido por compendio) y su `00-indice.md` y `VERIFICACION.md`.
Los scripts que generan las partes se guardan en `contenido/generador/` para poder regenerarlas. Guía de Babele en
`docs/babele.md`.

`<nombre>` en kebab-case (`shadowdark`, `cursed-scroll-3`, `dcc`…). Si el manual amplía una referencia que ya
existe (un suplemento del mismo sistema), pregunta si va en la misma carpeta o en otra.

## Pasos

1. **Pregunta** (en una tanda): ruta del PDF, nombre de la referencia, idioma, si hay versión en otro idioma
   para contrastar términos, y qué partes interesan (todo, solo reglas, bestiario, tablas…). Si la carpeta ya
   existe, lee su índice y pregunta si se amplía o se rehace.
2. **Extrae el texto** (no hace falta pedir permiso: escribe fuera del proyecto en una carpeta nueva):
   ```bash
   python tools/extraer_texto_pdf.py "<pdf>" "../_referencia/<nombre>/texto/<fichero>.txt" [--desfase N]
   ```
   Calcula el desfase buscando una página con número impreso visible. Revisa una muestra del texto: si sale
   vacío o ilegible, el PDF es escaneado; dilo y pregunta antes de seguir (haría falta OCR).
3. **Propón el plan de apartados** a partir del índice del libro (busca «Índice», «Contents» o los títulos de
   capítulo con grep): lista de ficheros `NN-<tema>.md` con las páginas que cubre cada uno. Espera el OK.
4. **Escribe cada apartado** leyendo solo sus páginas del `.txt`:
   - Título con fuente y páginas: `# Combate (manual ES, libro pp. 88-89)`.
   - Reglas en viñetas concisas, en el idioma del manual, con la terminología del manual.
   - **Cada número, CD, dado, distancia, duración o tabla se copia tal cual** y lleva su página `(p. 88)` si el
     apartado abarca varias. Las tablas se copian completas en Markdown.
   - Nada de reglas de memoria ni de otros juegos. Si algo no está claro en el texto, escribe
     `⚠ ambiguo (p. n): …` en lugar de interpretarlo.
   - Aparte, marcadas como *(nota)*, las aclaraciones de la FAQ oficial o las diferencias entre ediciones o
     idiomas, con su fuente.
5. **Verifica cada apartado** antes de darlo por bueno (aplica `verificar-antes-de-terminar`): para cada dato
   numérico o término clave, `grep -n` en el `.txt` y comprueba que la cita y la página coinciden. Corrige lo que
   no cuadre. Anota en `reglas/VERIFICACION.md`: fecha, apartado, nº de datos comprobados, discrepancias
   corregidas y lo que queda `⚠`.
6. **Índice** `reglas/00-indice.md`: tabla de apartados (fichero → contenido), textos íntegros y desfase de
   páginas, ruta del PDF original y tabla de terminología (manual / sistema de Foundry / módulo) si procede.
7. **Enlaza** la referencia en el proyecto: añade `<nombre>` a `"referencias"` de `package.json` (pregunta
   antes: es un cambio de configuración) y ejecuta `npm run link`. Añade al `CLAUDE.md` del proyecto una línea en
   «Documentación de contexto» que diga cuándo consultarla.

## Al consultar una referencia (en cualquier tarea)

1. Abre `referencia/<nombre>/reglas/00-indice.md` y el apartado que toque, no el texto íntegro.
2. Si el apartado no cubre la duda o tiene `⚠`, busca en el texto íntegro con `grep -n` y lee solo esas páginas.
3. Cita siempre la página en lo que decidas o propongas («prueba de SAB CD 15 (p. 89)»).
4. Si encuentras un hueco o un error en el apartado, corrígelo (con su verificación) y anótalo en
   `VERIFICACION.md`: la referencia mejora con el uso. Edita siempre por la ruta real
   `../_referencia/<nombre>/…`: `referencia/` está protegida contra escritura en los permisos del proyecto.

## Derechos

Los manuales tienen copyright: la carpeta `_referencia` es de uso personal, está fuera de git y no se copia a
los proyectos (solo se enlaza). No pegues fragmentos largos del manual en ficheros versionados.
