# foundry-module-boilerplate: guía para Claude

Este repositorio es la **plantilla** de los módulos de Foundry VTT v13 de Jorge Villalonga, no un módulo. Lee
`README.md` (capas, marcadores, bloques de capa, flujos y decisiones) antes de cambiar nada.

## Reglas de trabajo (OBLIGATORIAS)

1. **Pregunta antes de cualquier decisión comprometida** (herramienta de preguntas, con opciones y una
   recomendación): estructura, nombres de ficheros o de skills, marcadores, capas, dependencias (npm, pip),
   permisos de `.claude/settings.json`, y cualquier cambio que afecte a todos los proyectos futuros.
2. **Lo genérico aquí, lo concreto en los proyectos**: nada de nombres, reglas o decisiones de una aventura
   concreta. Lo que dependa de una capa va entre bloques `capa:<nombre>` o en `FICHEROS_DE_CAPA` de
   `tools/init.mjs`.
3. **Documentación viva**: cada preferencia o mejora que te pida el usuario se escribe en el fichero donde se va a
   leer (la plantilla `tools/plantillas/CLAUDE.md`, la `SKILL.md` correspondiente, `docs/*.md`) y, si cambia el
   funcionamiento del boilerplate, en `README.md` (y en su lista de decisiones, con fecha).
4. Todo en **español** (comentarios, documentación, commits).
5. **Nada se da por terminado sin pruebas** (skill `verificar-antes-de-terminar`):
   - `npm run verify` en el boilerplate;
   - `node tools/init.mjs` en una carpeta temporal del scratchpad con, al menos, estas combinaciones:
     `--capas shadowdark,aventura --idiomas es,en`, `--capas ninguna --idiomas es` y
     `--capas ninguna --sistema dnd5e --foundry 12`; dentro de cada una, enlaza `node_modules` del boilerplate (junction) y
     ejecuta `npm run verify`; comprueba que no quedan marcadores (`__X__`) ni líneas `capa:`;
   - si tocas `tools/mapas/`, prueba los comandos con un mapa sintético y **mira las vistas** generadas.

## Mapa

| Ruta | Qué es |
| --- | --- |
| `README.md`, `CLAUDE.md` | Del boilerplate (no se copian a los proyectos) |
| `tools/plantillas/` | `CLAUDE.md` y `README.md` de los proyectos (con marcadores y bloques de capa) |
| `tools/init.mjs` | Crea un proyecto: copia, capas, marcadores, JSON, compendio, Prettier, `git init` |
| `.claude/skills/nuevo-proyecto/` | Solo del boilerplate: crea un proyecto preguntando los datos |
| Todo lo demás | Lo que reciben los proyectos (ver la tabla de capas del README) |

## Al añadir algo

- **Skill nueva**: `.claude/skills/<nombre>/SKILL.md` con `name` y una `description` que diga qué hace y cuándo
  usarla. Si es de una capa, añádela a `FICHEROS_DE_CAPA`; lístala en la tabla de skills del README (no en
  `CLAUDE.md`: Claude ya ve el nombre y la descripción de cada skill).
- **Skill de terceros**: léela entera (y sus scripts), cópiala con su licencia en `LICENCIA-ORIGINAL.txt`, el
  origen y el commit en `metadata.adaptado-de`, y añádela a la tabla de licencias del README.
- **Herramienta**: en `tools/`, con su uso en la cabecera, en la tabla de herramientas del README y en los
  comandos de la plantilla de `CLAUDE.md`. Dependencias de Python en `tools/requirements.txt`.
- **Fichero de capa nuevo**: en `FICHEROS_DE_CAPA`.
