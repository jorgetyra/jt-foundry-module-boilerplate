---
name: nuevo-proyecto
description: Crea un módulo de Foundry nuevo a partir de este boilerplate con npm run init, preguntando al usuario los datos (ID, título, capas, idiomas, sistema, material original). Úsala cuando el usuario quiera empezar un módulo o una aventura nueva desde el boilerplate.
---

# Nuevo proyecto desde el boilerplate

Esta skill solo existe en el boilerplate. Lee antes `README.md` (capas, opciones de init y marcadores).

## 1. Reúne los datos

Pregunta con la herramienta de preguntas (como máximo 4 por tanda, con tu recomendación primero) lo que el
usuario no haya dicho ya:

1. **Carpeta de destino**: por defecto `../<Nombre legible>` (junto al boilerplate, en `ModulosCustom`). Debe no
   existir o estar vacía.
2. **ID** (`jt-…`, minúsculas y guiones) y **título** («JT - …»). Propón ambos a partir del nombre.
3. **Capas**: `shadowdark` (implica el sistema shadowdark), `aventura` (adaptar una aventura publicada) o
   ninguna. Si no es Shadowdark pero hay sistema, pregunta su ID.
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
  --capas <capas|ninguna> [--sistema <id>] --idiomas <es|es,en> --mundo <mundo> \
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
- Con la capa aventura, recuerda al usuario que copie el material original (PDF, mapas) a la carpeta indicada.

No hagas el primer commit sin preguntar. Termina con un resumen: ruta, capas, prefijo, resultado real de
`verify` y siguientes pasos (abrir la carpeta en VS Code, rellenar `docs/aventura.md`…).
