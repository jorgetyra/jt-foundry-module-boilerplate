# Sistema __SISTEMA__: modelo de datos en Foundry

> **Por generar.** Al crear el proyecto (skill `nuevo-proyecto`), Claude rellena este fichero leyendo el código del
> sistema instalado en `.__SISTEMA__-src/` (tras `npm run link`). Cada dato se comprueba en el código: si algo no
> se puede confirmar, se marca `❓` y se pregunta. Si el sistema se actualiza (`npm run -s plataforma` avisa),
> revisa este fichero antes de tocar fichas o compendios.

Versión del sistema con la que se escribió: (ver `module.json` → `relationships.systems[].compatibility.verified`).

## Dónde mirar en `.__SISTEMA__-src/`

- `system.json`: tipos de documento (`documentTypes`), compendios, idiomas, ESM de entrada.
- Modelos de datos (`TypeDataModel`) o `template.json` (sistemas antiguos): campos de cada tipo.
- Hojas de personaje y plantillas: qué campos usa la interfaz.
- `lang/*.json`: nombres oficiales de las estadísticas y de los conceptos (útiles para el glosario).

## Tipos de actor

| Tipo | Uso | Campos principales (`system.*`) |
| --- | --- | --- |
| | | |

## Tipos de objeto

| Tipo | Uso | Campos principales (`system.*`) |
| --- | --- | --- |
| | | |

## Tiradas y pruebas

Cómo expresa el sistema una prueba o una tirada en el texto (enlaces, botones, sintaxis de inline rolls) y cómo se
llaman sus atributos.

## Plantilla YAML mínima

Un actor y un objeto de ejemplo con los campos obligatorios, comprobados contra el modelo de datos.

## Reglas de conversión

Conversiones de otros sistemas confirmadas por __AUTOR__ (con fecha). Si una no está aquí, pregunta.
