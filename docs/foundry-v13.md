# Foundry VTT v13: chuleta para módulos

Versión instalada: **13.346**. El código fuente real está enlazado en `.foundry-src/` (`client/`, `common/`).
**Ante cualquier duda de firma o de comportamiento, haz grep en `.foundry-src/client` antes de suponer.** La
documentación de los hooks está en `.foundry-src/client/hooks.mjs`, y los valores por defecto de `CONFIG` en
`.foundry-src/client/config.mjs`.

## Reglas de oro de v13

- **ApplicationV2 siempre**. ApplicationV1 (`Application`, `FormApplication`, `Dialog`) está obsoleta y se
  eliminará en v16.
- **Espacios de nombres**. Los globales antiguos dan avisos de obsolescencia:
  | Antes (global) | v13 |
  | --- | --- |
  | `renderTemplate`, `loadTemplates` | `foundry.applications.handlebars.renderTemplate/loadTemplates` |
  | `TextEditor.enrichHTML` | `foundry.applications.ux.TextEditor.implementation.enrichHTML` |
  | `Dialog.confirm` | `foundry.applications.api.DialogV2.confirm` |
  | `mergeObject`, `duplicate`, `randomID` | `foundry.utils.mergeObject/deepClone/randomID` |
  | `FilePicker` | `foundry.applications.apps.FilePicker.implementation` |
- **Sin jQuery**: los hooks de render de AppV2 reciben `HTMLElement`. Mensajes de chat:
  `Hooks.on("renderChatMessageHTML", (message, html) => …)`; `renderChatMessage` está obsoleto.
- **Controles de escena**: `getSceneControlButtons` recibe un **objeto** `Record<string, SceneControl>` (no un
  array), y sus `tools` también son un `Record`. Una herramienta tiene `{name, title, icon, order, button: true,
  onChange: (event, active) => …}` o `toggle: true`.

## ApplicationV2 con Handlebars

```js
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class PanelGM extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "__CSS__-panel",
    classes: ["__CSS__"],
    tag: "section",
    window: { title: "__PREFIJO__.Panel.Titulo", icon: "fa-solid fa-dice", resizable: true },
    position: { width: 360, height: "auto" },
    actions: {
      tirarDado: PanelGM.#onTirarDado, // data-action="tirarDado" en la plantilla
    },
  };

  static PARTS = {
    main: { template: "modules/__MODULE_ID__/templates/panel.hbs" },
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    return { ...context, contador: 0 };
  }

  /** `this` es la instancia; target es el elemento con data-action. */
  static async #onTirarDado(event, target) {
    /* … */
  }
}
// new PanelGM().render({ force: true });
```

- Para formularios: `tag: "form"` y `form: { handler: Clase.#onSubmit, submitOnChange: false, closeOnSubmit: true }`.
  El manejador recibe `(event, form, formData)`; los datos están en `formData.object`.
- Si el texto de `window.title` es una clave de i18n, se localiza solo.
- Para varios fragmentos: `static PARTS` con varias entradas y `render({ parts: ["main"] })`.

## Diálogos

```js
const { DialogV2 } = foundry.applications.api;
const ok = await DialogV2.confirm({
  window: { title: t("Importar.Titulo") },
  content: `<p>${t("Importar.Aviso")}</p>`,
  rejectClose: false,
});
const valor = await DialogV2.prompt({
  window: { title: "…" },
  content: `<input name="n" type="number">`,
  ok: { callback: (event, button) => button.form.elements.n.valueAsNumber },
});
```

## Ajustes, flags y estado compartido

```js
game.settings.register(MODULE_ID, "contador", {
  scope: "world", // "world" | "client" | "user" (nuevo en v13)
  config: false,
  type: Number,
  default: 0,
  onChange: (v) => foundry.applications.instances.get("__CSS__-panel")?.render(),
});
await game.settings.set(MODULE_ID, "contador", 4); // solo el GM puede escribir los ajustes "world"
await scene.setFlag(MODULE_ID, "estado", "activo");
scene.getFlag(MODULE_ID, "estado");
```

Para usar `type` con DataModel o con campos: `type: new foundry.data.fields.NumberField({ min: 0, max: 10, integer: true })`.

## Jugador → GM: queries (nuevo en v13)

```js
// init (en todos los clientes)
CONFIG.queries[`${MODULE_ID}.pedirAccion`] = async (data, { timeout }) => {
  /* se ejecuta en el cliente que recibe la consulta (el GM); NO recibe quién la envía:
     si hace falta, inclúyelo en data (game.user.id) y valídalo */
  return { ok: true };
};
// jugador
const gm = game.users.activeGM;
const res = await gm?.query(`${MODULE_ID}.pedirAccion`, { n: 1 }, { timeout: 10_000 });
```

Alternativa clásica: `"socket": true` en `module.json` y `game.socket.emit/on("module.<id>", …)`.

## Escenas y Regions (para salas y disparadores)

- **Regions** + **RegionBehaviors** (v12+) sirven para detectar que un token entra en una sala. Comportamientos
  útiles: `executeScript` (script en el propio comportamiento), `executeMacro`, `toggleBehavior`,
  `displayScrollingText`, `pauseGame`, `teleportToken`. Un módulo puede registrar sus propios tipos de
  comportamiento con `CONFIG.RegionBehavior.dataModels` y `documentTypes` en `module.json`.
- Las **luces** y **sonidos ambientales** se pueden activar o desactivar por código (`hidden`) para los
  cambios de estado (antorchas que se encienden).
- **Anillo dinámico** (`ring.enabled`): el anillo **no recorta** la imagen del token; el shader pinta el sujeto
  encima del anillo. Un retrato rectangular lo tapa: el token necesita una imagen circular con el borde transparente
  y el dibujo dentro del interior del anillo (≈ 0,74 del lado con el anillo por defecto: grosor 0,127 por lado).
  Ver `tools/mapas/tokens.py`.
- v13 **no tiene niveles nativos** (llegan en v14): o una escena por planta, o todas en una. Ver
  `docs/decisiones.md`.

## Contenido: Adventure y compendios

- Un compendio de tipo `Adventure` empaqueta escenas, actores, diarios, objetos, tablas, macros, playlists y
  carpetas. Se importa con `await adventure.import({ dialog: false, preImport: [fn] })` (o mostrando el diálogo).
- Los compendios se declaran en `module.json → packs` (`name`, `label`, `path`, `type`, `system: "<id del sistema>"`,
  `ownership`). La fuente YAML está en `src/packs/<name>` y se compila con `npm run packs:build`.
- **IDs estables**: cada documento lleva un `_id` fijo de 16 caracteres alfanuméricos (`npm run -s id`). No los
  regeneres nunca.
- **Enlaces dentro de la aventura**: `@UUID[Actor.<id>]`, `@UUID[JournalEntry.<id>.JournalEntryPage.<id>]`…
  (documentos del mundo), **no** `Compendium.…`. Los documentos de un Adventure no existen sueltos en el
  compendio, pero `Adventure#import` los crea con `keepId: true` (comprobado en
  `.foundry-src/client/documents/adventure.mjs`).
- Las claves `_key` de LevelDB las pone `fvtt-cli` (`!actors!<id>`, `!journal.pages!<journalId>.<pageId>`…).
- Diarios: `JournalEntry` con páginas `text` (`text.content` HTML, `title.show`), `image` y `pdf`.
  Enlaces: `@UUID[...]{etiqueta}`. Tiradas en línea: `[[/r 1d6]]`. Tablas: `@UUID[...RollTable...]`.

## Errores típicos

- Escribir documentos desde un cliente jugador sin permisos: compruébalo con `game.user.isGM` o usa queries.
- Ejecutar lógica en todos los clientes que solo debe ejecutarse una vez: usa `game.users.activeGM?.isSelf`.
- `Hooks.on` no espera a las promesas: no dependas del orden de ejecución entre módulos.
- Guardar arrays u objetos en ajustes y mutarlos sin `deepClone`: los cambios no se persisten.
- Rutas de plantillas y recursos: siempre `modules/__MODULE_ID__/...`, sin barra inicial.
- Compilar los packs con Foundry abierto en el mundo: LevelDB está bloqueado y la compilación falla o no se ve.
