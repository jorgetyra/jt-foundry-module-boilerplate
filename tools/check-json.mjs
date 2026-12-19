/**
 * Validaciones rápidas sin Foundry:
 *  - module.json, package.json y los ficheros de idioma se parsean.
 *  - Los idiomas de module.json apuntan a ficheros que existen. Si hay varios ficheros distintos (es + en),
 *    todos tienen las mismas claves.
 *  - Toda clave i18n usada en scripts/ y templates/ (con el prefijo de scripts/constants.mjs) existe en todos los
 *    ficheros de idioma.
 *  - Los esmodules/styles/packs declarados en module.json existen en disco.
 *  - Las referencias apuntan a _id que existen en src/packs: @UUID de los ficheros de idioma y, dentro de los
 *    compendios, @UUID del HTML, destination (teletransporte), documentUuid (tablas) y entryId/pageId/actorId
 *    (notas y tokens). Los compendios de otros paquetes (Compendium.<otro>…) no se comprueban.
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const errors = [];
const read = (rel) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, rel), "utf8"));
  } catch (err) {
    errors.push(`${rel}: JSON inválido o inexistente (${err.message})`);
    return null;
  }
};

const manifest = read("module.json") ?? {};
read("package.json");

const constants = fs.readFileSync(path.join(root, "scripts/constants.mjs"), "utf8");
const prefijo = constants.match(/export const I18N = "([^"]+)"/)?.[1];
if (!prefijo) errors.push('scripts/constants.mjs: no encuentro `export const I18N = "…"`');

const flat = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? flat(v, `${prefix}${k}.`) : [`${prefix}${k}`]
  );

// Ficheros de idioma distintos declarados en el manifiesto
const idiomas = new Map();
for (const { lang, path: rel } of manifest.languages ?? []) {
  if (!rel) {
    errors.push(`module.json: el idioma ${lang} no tiene path`);
    continue;
  }
  if (!idiomas.has(rel)) idiomas.set(rel, read(rel) ?? {});
}
if (!idiomas.size) errors.push("module.json: no declara ningún idioma");
const claves = new Map([...idiomas].map(([rel, obj]) => [rel, new Set(flat(obj))]));

if (claves.size > 1) {
  const [[base, baseKeys], ...resto] = [...claves];
  for (const [rel, keys] of resto) {
    for (const k of baseKeys) if (!keys.has(k)) errors.push(`${rel}: falta la clave ${k} (está en ${base})`);
    for (const k of keys) if (!baseKeys.has(k)) errors.push(`${base}: falta la clave ${k} (está en ${rel})`);
  }
}

const walk = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
    : [];

if (prefijo) {
  const escapado = prefijo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const usedRe = new RegExp(`["'\`](${escapado}\\.[A-Za-z0-9_.-]+)["'\`]`, "g");
  for (const file of [...walk(path.join(root, "scripts")), ...walk(path.join(root, "templates"))]) {
    if (!/\.(mjs|js|hbs|html)$/.test(file)) continue;
    for (const [, key] of fs.readFileSync(file, "utf8").matchAll(usedRe)) {
      for (const [rel, keys] of claves) {
        if (!keys.has(key))
          errors.push(`${path.relative(root, file)}: clave i18n ${key} inexistente en ${rel}`);
      }
    }
  }
}

const ficherosDePacks = walk(path.join(root, "src/packs")).filter((f) => f.endsWith(".yml"));
const textoDePacks = new Map(ficherosDePacks.map((f) => [f, fs.readFileSync(f, "utf8")]));
const idsDePacks = new Set();
// Un _id repetido (documentos o documentos incrustados) hace que la compilación del compendio pise datos.
const ficheroDeId = new Map();
for (const [file, texto] of textoDePacks) {
  for (const [, id] of texto.matchAll(/\b_id: '?([A-Za-z0-9]{16})\b/g)) {
    const rel = path.relative(root, file).replaceAll("\\", "/");
    if (idsDePacks.has(id)) errors.push(`${rel}: _id repetido ${id} (también en ${ficheroDeId.get(id)})`);
    idsDePacks.add(id);
    ficheroDeId.set(id, rel);
  }
}

/**
 * _id de documento de un UUID de Foundry: «Actor.<id>», «JournalEntry.<id>.JournalEntryPage.<id>»,
 * «Scene.<id>.Region.<id>». Los de compendios de otros paquetes (sistema…) no se comprueban: devuelve [].
 */
function idsDeUuid(uuid) {
  let partes = uuid.split(".");
  if (partes[0] === "Compendium") {
    if (partes[1] !== manifest.id) return [];
    partes = partes.slice(3);
  }
  return partes.filter((_, i) => i % 2 === 1);
}

function comprobarUuid(donde, uuid, etiqueta) {
  if (uuid.includes("<")) return; // ejemplo de documentación: @UUID[Actor.<id>]
  for (const id of idsDeUuid(uuid))
    if (!idsDePacks.has(id)) errors.push(`${donde}: ${etiqueta} apunta a un _id inexistente (${id})`);
}

for (const [rel, obj] of idiomas) {
  for (const [, uuid] of JSON.stringify(obj).matchAll(/@UUID\[([^\]]+)\]/g))
    comprobarUuid(rel, uuid, `@UUID[${uuid}]`);
}

// Referencias dentro de los compendios: enlaces del HTML, destinos de teletransporte, resultados de tablas que
// apuntan a documentos, y diarios, páginas y actores de notas y tokens.
for (const [file, texto] of textoDePacks) {
  const rel = path.relative(root, file).replaceAll("\\", "/");
  for (const [, uuid] of texto.matchAll(/@UUID\[([^\]]+)\]/g)) comprobarUuid(rel, uuid, `@UUID[${uuid}]`);
  for (const [, campo, uuid] of texto.matchAll(/\b(destination|documentUuid): '?([A-Za-z]+\.[A-Za-z0-9.]+)/g))
    comprobarUuid(rel, uuid, `${campo} ${uuid}`);
  for (const [, campo, id] of texto.matchAll(/\b(entryId|pageId|actorId): '?([A-Za-z0-9]{16})\b/g))
    if (!idsDePacks.has(id)) errors.push(`${rel}: ${campo} apunta a un _id inexistente (${id})`);
}

for (const rel of [...(manifest.esmodules ?? []), ...(manifest.styles ?? [])]) {
  if (!fs.existsSync(path.join(root, rel))) errors.push(`module.json: no existe ${rel}`);
}
for (const pack of manifest.packs ?? []) {
  if (!fs.existsSync(path.join(root, "src/packs", pack.name))) {
    errors.push(`module.json: el pack ${pack.name} no tiene fuentes en src/packs/${pack.name}`);
  }
}

if (errors.length) {
  console.error(`✖ ${errors.length} problema(s):\n  - ${errors.join("\n  - ")}`);
  process.exit(1);
}
console.log("✔ JSON, i18n y manifiesto correctos");
