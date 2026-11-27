/**
 * Punto de entrada de __MODULE_TITLE__.
 * Registra los ajustes y las consultas (queries) al GM en `init` y comprueba el entorno en `ready`.
 */
import { MODULE_ID, log } from "./constants.mjs";
// capa:sistema
import { t } from "./constants.mjs";
// /capa:sistema

Hooks.once("init", () => {
  log("Inicializando");
  // Consultas jugador → GM (ver docs/foundry-v13.md). Se registran en todos los clientes; solo las atiende el GM.
  // CONFIG.queries[`${MODULE_ID}.nombre`] = async (data) => { … };
});

Hooks.once("ready", () => {
  // capa:sistema
  if (game.system.id !== "__SISTEMA__") {
    ui.notifications.warn(t("Avisos.SistemaIncorrecto"));
    return;
  }
  // /capa:sistema
  log(`Listo (v${game.modules.get(MODULE_ID)?.version})`);
});
