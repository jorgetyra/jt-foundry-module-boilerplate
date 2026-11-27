/**
 * Anillo dinámico de v13 (token ring) para los actores con retrato propio del módulo: lo pone en el token
 * prototipo de cada actor y en los tokens ya colocados en las escenas. La configuración (color, fondo, efectos)
 * está en tools/mapas/config.json → anillo. Es idempotente: se puede repetir tras añadir actores.
 */
import { config, escribirYaml, esRetrato, listarDocumentos } from "./lib.mjs";

/** @param {{todos?: boolean}} o  todos: también los actores con icono genérico */
export function aplicarAnillos({ todos = false } = {}) {
  const conAnillo = new Set();
  let actores = 0;
  for (const { file, doc } of listarDocumentos("actores")) {
    const src = doc.prototypeToken?.texture?.src ?? doc.img;
    if (!todos && !esRetrato(src)) continue;
    doc.prototypeToken = { ...doc.prototypeToken, ring: structuredClone(config.anillo) };
    escribirYaml(file, doc);
    conAnillo.add(doc._id);
    actores++;
  }
  let tokens = 0;
  for (const { file, doc } of listarDocumentos("escenas")) {
    let cambiada = false;
    for (const t of doc.tokens ?? []) {
      if (!conAnillo.has(t.actorId)) continue;
      t.ring = structuredClone(config.anillo);
      cambiada = true;
      tokens++;
    }
    if (cambiada) escribirYaml(file, doc);
  }
  console.log(`✔ Anillo en ${actores} actores y ${tokens} tokens de escena`);
}
