---
name: nuevo-proyecto
description: Crea un módulo de Foundry nuevo a partir de este boilerplate con npm run init, preguntando primero la versión de Foundry y el sistema, y después los datos (ID, título, capas, idiomas, material original). Úsala cuando el usuario quiera empezar un módulo o una aventura nueva desde el boilerplate.
---

# Nuevo proyecto desde el boilerplate

Esta skill solo existe en el boilerplate. Lee antes `README.md` (capas, opciones de init y marcadores).

## 0. Plataforma: lo primero, antes de nada

Antes de cualquier otra pregunta o fichero, fija **para qué versión de Foundry y qué sistema** es el módulo, porque
de eso depende la API y el modelo de datos que se usan después:

1. Ejecuta `npm run -s plataforma -- --instalado` (versión de Foundry y sistemas instalados con sus versiones).
2. Pregunta con la herramienta de preguntas:
   - **Versión de Foundry**: la instalada (si es v13, recomendada: es la base de los MDs). Otra versión es posible,
     pero obliga a adaptar los MDs (ver «Otra versión de Foundry»).
   - **Sistema**: los instalados (con su versión) y «ninguno» (módulo genérico). Avisa si el sistema no declara
     soporte para esa versión de Foundry o si no está instalado.
3. Con `shadowdark` se activa la capa shadowdark; con otro sistema, `--sistema <id>`.

## 1. Reúne los datos

Pregunta con la herramienta de preguntas (como máximo 4 por tanda, con tu recomendación primero) lo que el
usuario no haya dicho ya:

1. **Carpeta de destino**: por defecto `../<Nombre legible>` (junto al boilerplate, en `ModulosCustom`). Debe no
   existir o estar vacía.
2. **ID** (`jt-…`, minúsculas y guiones) y **título** («JT - …»). Propón ambos a partir del nombre.
3. **Capas**: `aventura` (adaptar una aventura publicada) o ninguna. La capa `shadowdark` sale del paso 0.
4. **Idiomas**: solo español (recomendado) o español e inglés.
5. **Mundo de pruebas** (lista los de `C:\Users\tyrae\AppData\Local\FoundryVTT\Data\worlds`).
6. Con la capa aventura: **carpeta del material original** (fuera de git), **nombre del compendio** y
   **titular de los derechos** («© año autor»).

El prefijo i18n y la clase CSS se calculan solos a partir del ID (iniciales: `jt-la-cripta-roja` → `JTCR`);
enséñaselos y pregunta solo si el usuario quiere otros.

## 2. Ejecuta init

`init` no es interactivo desde Claude: pasa todas las opciones.
```bash
npm run init -- "<destino>" --id <id> --titulo "<título>" --descripcion "<descripción>" \
  --foundry <N> --capas <capas|ninguna> [--sistema <id>] --idiomas <es|es,en> --mundo <mundo> \
  [--material "<carpeta>" --pack <pack> --copyright "<©…>"]
```
Lee la salida entera. Si avisa de marcadores sin sustituir, investígalo antes de seguir.

## 3. Deja el proyecto listo

Con el OK del usuario (son cambios fuera del boilerplate):
```bash
cd "<destino>" && npm install && npm run link && npm run verify
```
- `npm run link` crea junctions en `Data/modules` y en el proyecto; si avisa de que algo ya existe, no lo toques
  y díselo al usuario.
- Con la capa shadowdark, comprueba que existe `../_referencia/shadowdark`.
- Comprueba `npm run -s plataforma` (debe decir «Coincide con lo instalado»).
- Con un sistema que no es Shadowdark, rellena `docs/sistema.md` leyendo `.<sistema>-src/` (tipos de actor y objeto,
  campos, tiradas, plantilla YAML mínima). Todo comprobado en el código; lo que no puedas confirmar, márcalo `❓` y
  pregunta. Si hay manual de reglas, ofrece procesarlo con `/procesar-manual`.
- Con la capa aventura, recuerda al usuario que copie el material original (PDF, mapas) a la carpeta indicada.

No hagas el primer commit sin preguntar. Termina con un resumen: ruta, capas, prefijo, resultado real de
`verify` y siguientes pasos (abrir la carpeta en VS Code, rellenar `docs/aventura.md`…).

## Otra versión de Foundry

Los MDs del boilerplate están escritos para **v13**. Si el usuario elige otra versión (al crear o más adelante, por la
regla 0 del proyecto), adáptalos **en ese momento** y solo en el proyecto, no en el boilerplate:

1. Con el proyecto enlazado (`.foundry-src` apunta al Foundry instalado, que debe ser esa versión), crea
   `docs/foundry-v<N>.md` a partir de `docs/foundry-v13.md`: comprueba cada API, patrón y error típico en el código
   real (`grep` en `.foundry-src/client` y `common`) y corrige lo que cambie. Nada de memoria: lo que no puedas
   confirmar, márcalo `❓`.
2. Borra `docs/foundry-v13.md` y actualiza todas las referencias a v13: `grep -rn "v13\|foundry-v13" CLAUDE.md
   README.md docs .claude scripts`. Incluye el agente `revisor-js-foundry` y las skills.
3. Revisa que el código de partida (`scripts/*.mjs`) y las herramientas de escenas (`tools/mapas/`) generan datos
   válidos en esa versión (esquemas de muros, regiones, notas y tokens).
4. Registra la decisión en `docs/decisiones.md` y, si sirve para otros módulos, en `docs/para-el-boilerplate.md`.
