/**
 * Anillo dinámico de v13 (token ring) para los actores con retrato propio del módulo: lo pone en el token
 * prototipo de cada actor y en los tokens ya colocados en las escenas, con la imagen circular que genera
 * tools/mapas/tokens.py (`<retrato>-token.webp`). El anillo NO recorta la imagen: con el retrato rectangular lo
 * taparía, así que sin el token circular el actor se salta con un aviso. La configuración (color, fondo, efectos)
 * está en tools/mapas/config.json → anillo. Es idempotente: se puede repetir tras añadir actores.
 */
import fs from "node:fs";
import path from "node:path";
import { config, escribirYaml, esRetrato, listarDocumentos, manifest, root } from "./lib.mjs";

const PREFIJO = `modules/${manifest.id}/`;

/** Ruta de Foundry del token circular de un retrato, o null si no se ha generado. */
function tokenCircular(img) {
  const token = img.replace(/\.[^./]+$/, "-token.webp");
  return fs.existsSync(path.join(root, token.slice(PREFIJO.length))) ? token : null;
}

export function aplicarAnillos() {
  const tokenDe = new Map();
  const sinToken = [];
  for (const { file, doc } of listarDocumentos("actores")) {
    if (!esRetrato(doc.img) || doc.img.endsWith(".svg")) continue;
    const token = tokenCircular(doc.img);
    if (!token) {
      sinToken.push(doc.name);
      continue;
    }
    const prototipo = doc.prototypeToken ?? {};
    doc.prototypeToken = {
      ...prototipo,
      texture: { ...prototipo.texture, src: token },
      ring: structuredClone(config.anillo),
    };
    escribirYaml(file, doc);
    tokenDe.set(doc._id, token);
  }
  let tokens = 0;
  for (const { file, doc } of listarDocumentos("escenas")) {
    let cambiada = false;
    for (const t of doc.tokens ?? []) {
      if (!tokenDe.has(t.actorId)) continue;
      t.texture = { ...t.texture, src: tokenDe.get(t.actorId) };
      t.ring = structuredClone(config.anillo);
      cambiada = true;
      tokens++;
    }
    if (cambiada) escribirYaml(file, doc);
  }
  console.log(`✔ Anillo en ${tokenDe.size} actores y ${tokens} tokens de escena`);
  if (sinToken.length)
    console.warn(`⚠ Sin token circular (ejecuta antes \`npm run -s tokens\`): ${sinToken.join(", ")}`);
}
