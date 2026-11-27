---
name: crear-ayuda
description: Propone y, solo con la aprobación del usuario, crea ayudas para jugadores (cartas, notas, mapas del jugador, ilustraciones para enseñar) como diarios ocultos en la carpeta «Ayudas para jugadores», enlazados desde la sala donde aparecen. Úsala al terminar los diarios de la aventura o cuando el usuario pida una ayuda; nunca crees una ayuda sin preguntar.
---

# Ayudas para jugadores

Decisión del boilerplate: **un diario por ayuda**, en la carpeta «Ayudas para jugadores» (dentro de la carpeta
raíz de diarios), **oculto** (`ownership: { default: 0 }`) hasta que el GM lo muestre en la mesa (*Show Players*
o dándoles permiso de observador). Cada ayuda se comparte por separado.

## 1. Detecta candidatas (sin crear nada)

Busca en las fuentes (`fuentes/notion/`, `__MATERIAL__/`, `docs/aventura.md`) lo que los personajes pueden **ver o
leer tal cual**: cartas, diarios, inscripciones, carteles, pergaminos, mapas para los jugadores, ilustraciones
pensadas para enseñar, acertijos. Para cada una anota: clave, título, tipo (texto o imagen), fuente (página o
fichero), sala o escena donde aparece y si el texto da información secreta que el GM quizá no quiera revelar
entera.

## 2. Pregunta (obligatorio)

Enseña la lista y pregunta con la herramienta de preguntas, con selección múltiple, **cuáles se crean**. Si hay
más de 4, agrupa por zonas en varias preguntas. Para cada aprobada, si hay dudas, pregunta también:
- texto literal o adaptado (y si se traduce, con la skill `traducir`);
- para las imágenes: de dónde sale (PDF, Notion, generar una a partir de una descripción **no**: solo imágenes
  existentes) y si hay que recortarla o quitar las anotaciones del GM.
Anota las rechazadas en `docs/progreso.md` (⏸) para no volver a proponerlas.

## 3. Crea las aprobadas

1. Carpeta: si no existe `carpetas/ayudas.yml`, créala (`type: JournalEntry`, `folder:` = `_id` de
   `carpetas/raiz-diarios.yml`, nombre «Ayudas para jugadores», `flags.__MODULE_ID__.clave: ayudas`).
2. Imagen, si la hay: cópiala a `assets/ayudas/<clave>.webp|png` (o a `assets/aventura/ayudas/` si tiene
   copyright, fuera de git).
3. Diario `src/packs/__PACK__/diarios/ayuda-<clave>.yml`: `_id` con `npm run -s id`, `folder:` la carpeta de
   ayudas, `ownership: { default: 0 }`, `flags.__MODULE_ID__: { clave: ayuda-<clave>, ayuda: true }` y una
   página:
   - de imagen: `type: image`, `src: modules/__MODULE_ID__/assets/…`, `image.caption` si hace falta;
   - de texto: `type: text`, con las clases de `docs/estilo.md` (por ejemplo `.__CSS__-ayuda`; si no existe,
     propón añadirla con `definir-estilo`).
   El nombre del diario es el que verán los jugadores: sin spoilers.
4. En la página de la sala donde aparece, añade el enlace para el GM:
   `<p class="__CSS__-gm">Ayuda para jugadores: @UUID[JournalEntry.<id>]{título}</p>`.
5. Añade la fila en «Ayudas para jugadores» de `docs/progreso.md` (clave `ayuda-<clave>`) y ejecuta `npm run -s verify` (comprueba los
   enlaces) y `npm run -s cobertura`.

## Pendiente de probar en Foundry

Tras compilar e importar: abrir la ayuda desde la sala, *Show Players* y comprobar en una sesión de jugador
(o con *Ver como jugador*) que se ve y que el resto de diarios siguen ocultos.
