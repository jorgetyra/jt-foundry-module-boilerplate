# Traducir compendios con Babele

Guía para traducir el contenido de los compendios (propios o de otro paquete, p. ej. el sistema) con el módulo
**Babele** (2.9+). Babele no toca los datos: aplica la traducción al vuelo cuando Foundry está en ese idioma.
Comprobado en `jt-cursed-scrolls` y `jt-shadowdark-es` contra el código de Babele 2.9.1.

## Registro

Babele lanza `babele.init` **dentro de su propio `init`**, así que hay que escucharlo al cargar el script, no dentro
de `Hooks.once("init")`. Lo que dependa de Babele va aislado en `scripts/integraciones/babele.mjs`:

```js
import { MODULE_ID, t } from "../constants.mjs";

export function registrarBabele() {
  let fallo = null;
  Hooks.once("babele.init", (babele) => {
    try {
      babele.register({ module: MODULE_ID, lang: "es", dir: "lang/babele/es" });
      // Opcional: convertidores propios para campos que el mapeo estándar no cubre
      // babele.registerConverters({ miConvertidor: (valor, traduccion) => … });
    } catch (err) {
      fallo = err;
      console.error(`${MODULE_ID} | No se pudo registrar la traducción en Babele.`, err);
    }
  });
  Hooks.once("ready", () => { if (fallo) ui.notifications.error(t("Avisos.BabeleFallo")); });
}
```

En `module.json`: `relationships.recommends` (si el contenido funciona sin traducir) o `requires` (si el módulo solo
es la traducción), con `compatibility.minimum: "2.9"`.

## Ficheros

`lang/babele/<idioma>/<paquete>.<pack>.json`, uno por compendio. El nombre del fichero es el id de la colección:
`jt-mi-modulo.items` o, para traducir el sistema, `shadowdark.spells`.

```json
{
  "label": "Conjuros",
  "mapping": { "description": "system.description" },
  "entries": {
    "<_id del documento>": {
      "name": "Bola de fuego",
      "description": "<p>…</p>",
      "items": { "<nombre EN del objeto incrustado>": { "name": "…", "description": "…" } },
      "effects": { "<nombre EN del efecto>": { "name": "…" } },
      "results": { "<_id del resultado>": { "description": "…" }, "<_id de un resultado de documento>": { "name": "…" } },
      "pages": { "<nombre EN de la página>": { "name": "…", "text": "…" } }
    }
  }
}
```

- **Claves de `entries` por `_id`**, no por nombre: hay nombres repetidos y los nombres cambian.
- **`mapping` en cada fichero** para los campos del sistema que no son los estándar (Shadowdark: la descripción de
  los objetos está en `system.description`, no en `system.description.value`; las notas de los actores en
  `system.notes`). Así no se depende del mapeo global de otro módulo.
- **Resultados de tabla por `_id` del resultado.** Babele busca primero por `_id` y después por rango «a-b». Por
  rango, un texto se copia a todos los resultados de ese rango, también a los de documento («Elige 1» debajo de cada
  opción de una tabla de talentos). Los resultados de documento llevan `name` con el nombre traducido del documento.
- Objetos incrustados de los actores: por **nombre inglés** del objeto.
- Convertidores propios para campos que no son texto (p. ej. `system.titles` de las clases de Shadowdark, una lista
  de tramos): `"mapping": { "titles": { "path": "system.titles", "converter": "miConvertidor" } }`. Firma:
  `(valor, traduccion, datos, …) => nuevoValor`. Copia solo los campos de texto; nunca sobrescribas datos técnicos.

## Qué conservar al traducir

- Las marcas de Foundry: enlaces `@UUID[…]{etiqueta}` (se traduce la etiqueta, no el destino) y tiradas en línea
  `[[/r 1d6]]`, `[[check 15 con]]`. Colócalas donde va su texto en español; si el original las pone en un párrafo
  final (enlaces a efectos), déjalas ahí.
- Los datos técnicos (estadísticas, fórmulas, flags) no se traducen: Babele solo toca los campos del mapeo.

## Lo que cambia al traducir

- **Babele traduce también el índice** de los compendios: `pack.index.find(o => o.name === "Rumors")` deja de
  funcionar en español. El código y las macros buscan por `_id` o por una clave en `flags.<módulo>.clave`.
- El texto de los resultados de tabla llega traducido: el código no debe interpretar texto (usa flags en los
  resultados).
- Lo que se importa al mundo se copia ya traducido; si luego se cambia de idioma, esa copia no cambia.

## Comprobación

`npm run check:babele` (incluido en `verify`): cada documento de `src/packs` tiene su entrada, no sobran claves y
cada texto conserva los mismos `@UUID` y `[[…]]` que el original. Para traducir compendios de **otro paquete**
(el sistema) hace falta una versión que lea sus packs: ver `tools/check-babele.mjs` de `jt-shadowdark-es` (extrae una
copia de `.shadowdark-src/packs` a una carpeta temporal, porque con Foundry abierto la base está bloqueada).

## Fuente del texto traducido

Si hay manual oficial traducido, los nombres y textos salen de él, no de una traducción propia: procésalo con la
skill `procesar-manual` (carpeta `contenido/`). Glosario de términos en `docs/glosario.md`.
