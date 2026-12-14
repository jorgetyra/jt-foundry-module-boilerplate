/**
 * Comprueba la traducción de Babele (lang/babele/<idioma>/<módulo>.<pack>.json) contra la fuente de los compendios
 * (src/packs/<pack>/*.yml):
 *  - hay un fichero por compendio y una entrada (clave = _id) con `name` para cada documento;
 *  - no sobran entradas, resultados de tabla (clave «a-b»), objetos incrustados, efectos ni páginas;
 *  - cada texto traducido conserva los mismos enlaces @UUID[…] y tiradas en línea [[…]] que el original;
 *  - se traducen las descripciones, notas y páginas que tienen texto en inglés.
 *
 *   node tools/check-babele.mjs            → todos los idiomas de lang/babele/
 *   node tools/check-babele.mjs --resumen  → además, cuenta de entradas por fichero
 */
import fs from "node:fs";
import path from "node:path";
import * as YAML from "js-yaml";

const root = path.resolve(import.meta.dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "module.json"), "utf8"));
const resumen = process.argv.includes("--resumen");
const errores = [];
const base = path.join(root, "lang/babele");
const idiomas = fs.existsSync(base)
  ? fs.readdirSync(base).filter((d) => fs.statSync(path.join(base, d)).isDirectory())
  : [];

/** Enlaces y tiradas de un texto, ordenados, para comparar original y traducción. */
const marcas = (texto = "") => {
  const enlaces = [...texto.matchAll(/@UUID\[([^\]]+)\]/g)].map((m) => m[1]);
  const tiradas = [...texto.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]);
  return [...enlaces, ...tiradas].sort().join(" | ");
};

/** Compara un campo de texto del original con su traducción. */
function campo(donde, original, traducido) {
  if (!original) return;
  if (traducido === undefined) return errores.push(`${donde}: falta la traducción`);
  if (marcas(original) !== marcas(traducido))
    errores.push(`${donde}: los enlaces o tiradas no coinciden con el original`);
}

/** Comprueba que una colección traducida no tenga claves que no existen en el original. */
function sobrantes(donde, traducidas = {}, validas) {
  for (const k of Object.keys(traducidas))
    if (!validas.has(k)) errores.push(`${donde}: «${k}» no existe en el original`);
}

/** Objeto (de un compendio o incrustado en un actor). */
function objeto(donde, doc, tr) {
  if (!tr?.name) errores.push(`${donde}: falta name`);
  campo(`${donde} description`, doc.system?.description, tr?.description);
  const efectos = new Set((doc.effects ?? []).map((e) => e.name));
  sobrantes(`${donde} effects`, tr?.effects, efectos);
}

for (const idioma of idiomas) {
  for (const pack of manifest.packs ?? []) {
    const rel = `lang/babele/${idioma}/${manifest.id}.${pack.name}.json`;
    const fichero = path.join(root, rel);
    if (!fs.existsSync(fichero)) {
      errores.push(`${rel}: no existe (compendio sin traducir)`);
      continue;
    }
    let tr;
    try {
      tr = JSON.parse(fs.readFileSync(fichero, "utf8"));
    } catch (err) {
      errores.push(`${rel}: JSON inválido (${err.message})`);
      continue;
    }
    if (!tr.label) errores.push(`${rel}: falta label`);
    const dir = path.join(root, "src/packs", pack.name);
    const docs = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".yml"))
      .map((f) => YAML.load(fs.readFileSync(path.join(dir, f), "utf8")));
    const entradas = tr.entries ?? {};
    sobrantes(rel, entradas, new Set(docs.map((d) => d._id)));
    for (const doc of docs) {
      const e = entradas[doc._id];
      const donde = `${rel} ${doc._id} (${doc.name})`;
      if (!e) {
        errores.push(`${donde}: sin entrada`);
        continue;
      }
      if (pack.type === "Item") objeto(donde, doc, e);
      else if (pack.type === "Actor") {
        if (!e.name) errores.push(`${donde}: falta name`);
        campo(`${donde} notes`, doc.system?.notes, e.notes);
        const items = new Map((doc.items ?? []).map((i) => [i.name, i]));
        sobrantes(`${donde} items`, e.items, new Set(items.keys()));
        for (const [nombre, item] of items) objeto(`${donde} > ${nombre}`, item, e.items?.[nombre]);
      } else if (pack.type === "RollTable") {
        if (!e.name) errores.push(`${donde}: falta name`);
        campo(`${donde} description`, doc.description, e.description);
        // Resultados por _id (Babele busca primero por _id; así no se mezclan los que comparten rango) o por rango «a-b»
        const claves = new Set(doc.results.flatMap((r) => [r._id, `${r.range[0]}-${r.range[1]}`]));
        sobrantes(`${donde} results`, e.results, claves);
        const porRango = new Map();
        for (const r of doc.results)
          porRango.set(`${r.range[0]}-${r.range[1]}`, (porRango.get(`${r.range[0]}-${r.range[1]}`) ?? 0) + 1);
        for (const r of doc.results) {
          const k = `${r.range[0]}-${r.range[1]}`;
          if (e.results?.[r._id] && e.results?.[k])
            errores.push(
              `${donde} resultado ${k}: traducido por _id y por rango a la vez (el de rango no se usa)`
            );
          if (porRango.get(k) > 1 && e.results?.[k])
            errores.push(`${donde} resultado ${k}: varios resultados comparten rango; tradúcelo por _id`);
          if (r.type === "document") continue;
          const t = e.results?.[r._id] ?? e.results?.[k];
          campo(`${donde} resultado ${k}`, r.description, t?.description);
          campo(`${donde} resultado ${k} name`, r.name, t?.name);
        }
      } else if (pack.type === "Macro") {
        if (!e.name) errores.push(`${donde}: falta name`);
      } else if (pack.type === "JournalEntry") {
        if (!e.name) errores.push(`${donde}: falta name`);
        const pags = new Map((doc.pages ?? []).map((p) => [p.name, p]));
        sobrantes(`${donde} pages`, e.pages, new Set(pags.keys()));
        for (const [nombre, p] of pags) {
          if (!e.pages?.[nombre]?.name) errores.push(`${donde} > ${nombre}: falta name`);
          campo(`${donde} > ${nombre} text`, p.text?.content, e.pages?.[nombre]?.text);
        }
      }
    }
    if (resumen) console.log(`${rel}: ${Object.keys(entradas).length}/${docs.length}`);
  }
}

if (errores.length) {
  console.error(`✘ Traducciones de Babele: ${errores.length} problemas`);
  for (const e of errores.slice(0, 60)) console.error(`  - ${e}`);
  if (errores.length > 60) console.error(`  … y ${errores.length - 60} más`);
  process.exit(1);
}
console.log(`✔ Traducciones de Babele completas (${idiomas.join(", ") || "ninguna"})`);
