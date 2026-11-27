/** Constantes compartidas del módulo. */
export const MODULE_ID = "__MODULE_ID__";

/** Prefijo de las claves de traducción en lang/*.json. */
export const I18N = "__PREFIJO__";

/** Localiza una clave relativa al prefijo del módulo: t("Avisos.SistemaIncorrecto"). */
export const t = (key, data) =>
  data ? game.i18n.format(`${I18N}.${key}`, data) : game.i18n.localize(`${I18N}.${key}`);

/** Log con prefijo del módulo. */
export const log = (...args) => console.log(`${MODULE_ID} |`, ...args);
