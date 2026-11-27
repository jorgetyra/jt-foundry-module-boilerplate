---
name: migrar-aventura
description: Dirige la migración completa de una aventura de texto (Notion o PDF) y sus mapas a un módulo de Foundry, de forma autónoma y retomable - importa las fuentes, planifica, crea diarios, criaturas, objetos, tablas y escenas en orden, agrupa las dudas en tandas y para solo en los puntos de confirmación. Úsala cuando el usuario diga «migra la aventura», «sigue con la migración» o similar, o al empezar un proyecto con la capa aventura.
---

# Migrar una aventura a módulo

Estado en `docs/progreso.md`: **léelo siempre al empezar** y actualízalo al terminar cada elemento, para poder
retomar en otra sesión sin repetir trabajo. Trabaja de forma autónoma: no preguntes lo que ya esté decidido
(`docs/decisiones.md`, `docs/glosario.md`, `docs/shadowdark.md`, `docs/estilo.md`) ni lo que sea trivial y
reversible.

## Cuándo parar

- **Dudas**: acumúlalas mientras avanzas con lo demás y pregúntalas **en tandas** (como máximo 4 preguntas por
  tanda, con opciones y tu recomendación). Mientras tanto, deja marcas `[[DUDA?: …]]` en el contenido y sigue con
  lo que no dependa de ellas.
- **Puntos de confirmación** (obligatorios): plan de migración (fase 1), estilo (si no hay `docs/estilo.md`),
  qué ayudas para jugadores se crean (skill `crear-ayuda`), muros, notas, transiciones y tokens de cada escena
  (skill `crear-escena`), tipos de nota distintos de «sala» y revisión final en Foundry.
- **Antes de** compilar packs (el mundo debe estar cerrado), cambiar `module.json`, instalar dependencias o
  cualquier decisión comprometida de `CLAUDE.md`.
- Si fallan tres intentos de lo mismo, para y aplica `depuracion-sistematica`.

## Fases

### 1. Fuentes y plan
1. Importa las fuentes: Notion con `importar-notion`; PDF con `tools/extraer_texto_pdf.py` a `__MATERIAL__/`.
2. Rellena `docs/aventura.md`: premisa, mecánicas, localizaciones, PNJ y criaturas, tablas, objetos y mapas, con
   referencia a la página fuente (fichero de `fuentes/notion/` o página del PDF).
3. Escribe el **inventario** en `docs/progreso.md` (todas las filas en ⬜) y el orden de trabajo.
4. Detecta lo que habrá que decidir y pregúntalo en tandas: organización de diarios, qué se automatiza,
   conversiones de reglas nuevas, nombres. Regístralo en `docs/decisiones.md`.
5. **Confirmación**: enseña el inventario y el plan, y espera el OK.

### 2. Estilo
Si no existe `docs/estilo.md`, ejecuta `definir-estilo` antes de escribir HTML de diarios.

### 3. Contenido (en este orden, por dependencias)
1. **Criaturas y PNJ** (`convertir-criatura`): los enlaces de los diarios necesitan sus `_id`.
2. **Objetos** y **tablas aleatorias**.
3. **Diarios** de cada localización (`crear-sala`), con enlaces a lo anterior. Al terminar, busca las marcas
   `[[ENLACE?` pendientes y resuélvelas.
4. **Ayudas para jugadores** (`crear-ayuda`): propón la lista y crea **solo las que apruebe el usuario**.
5. **Escenas** (`crear-escena`), con sus puntos de confirmación de muros, notas, transiciones y tokens. Al
   terminar los actores con retrato, `npm run -s tokens` (revisión de los recortes con el usuario) y
   `npm run -s escena -- anillos`.
6. **Diario de introducción** (trasfondo, ganchos, cómo usar el módulo) y la portada del Adventure
   (`_aventura.yml`: `img`, `caption`, `description`).

Después de cada elemento: `npm run -s verify` (comprueba también todos los enlaces y referencias de los
compendios) y actualiza `docs/progreso.md` (⬜ → ✅, con la fecha y el fichero).
Cada 5-10 elementos, o al terminar una fase, propón un commit (no lo hagas sin OK).

### 4. Cierre
1. `/verificar` completo y `revision-seguridad` si hay código nuevo.
2. `npm run -s cobertura -- --estricto`: todo lo del inventario existe, cada sala tiene su nota de mapa, cada
   escena tiene muros, y cuántas marcas `[[DUDA?]]`, `[[ENLACE?]]` y `[[CONVERSIÓN?]]` quedan (deben ser 0).
3. Pide cerrar el mundo, `npm run packs:build` y pasos de prueba en Foundry: importar la aventura en el mundo de
   pruebas, recorrer cada escena y abrir diarios, fichas y tablas.
4. Recoge los ajustes que pida el usuario (por chat o exportados de Foundry) y repite hasta el OK final.
5. Resumen en `docs/progreso.md` y propuestas para el boilerplate en `docs/para-el-boilerplate.md`.

## Al retomar

Lee `docs/progreso.md`, `git log -5 --oneline`, `git status` y `npm run -s cobertura`. Si hay importación de Notion anterior, comprueba
si ha cambiado algo (`importar-notion`, paso 3) antes de seguir, y rehaz lo afectado. Di en una línea en qué
punto estás y sigue.
