/**
 * Compila o extrae los compendios declarados en module.json.
 *
 *   npm run packs:build              -> src/packs/<name>/ => packs/<name> (LevelDB)
 *   npm run packs:extract            -> packs/<name> (LevelDB) => src/packs/<name>/
 *   npm run packs:build -- <name>    -> solo ese compendio
 *
 * Compendios de tipo Adventure (estructura «un fichero por documento»):
 *   src/packs/<name>/_aventura.yml       metadatos del Adventure (_id, name, img, caption, description…)
 *   src/packs/<name>/<carpeta>/**.yml    un documento por fichero; la carpeta indica la colección:
 *       carpetas → folders · actores → actors · objetos → items · diarios → journal · escenas → scenes
 *       tablas → tables · macros → macros · listas → playlists
 *   Al compilar se ensamblan en un único documento Adventure (en build/, ignorado por git).
 *
 * El resto de tipos se compila directamente desde YAML con fvtt-cli.
 *
 * IMPORTANTE: cierra el mundo de Foundry (o desactiva el módulo) antes de compilar;
 * Foundry bloquea los ficheros LevelDB mientras el compendio está abierto.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as YAML from "js-yaml";
import { compilePack, extractPack } from "@foundryvtt/foundryvtt-cli";

const root = path.resolve(import.meta.dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "module.json"), "utf8"));
const [mode, only] = process.argv.slice(2);

/** Subcarpeta de la fuente → colección del documento Adventure. */
export const COLECCIONES = {
  carpetas: "folders",
  actores: "actors",
  objetos: "items",
  diarios: "journal",
  escenas: "scenes",
  tablas: "tables",
  macros: "macros",
  listas: "playlists",
};
const ID_RE = /^[A-Za-z0-9]{16}$/;
const YAML_OPTS = { lineWidth: -1, noRefs: true, sortKeys: false };

if (!["build", "extract"].includes(mode)) {
  console.error("Uso: node tools/packs.mjs <build|extract> [nombre-del-pack]");
  process.exit(1);
}

const packs = (manifest.packs ?? []).filter((p) => !only || p.name === only);
if (!packs.length) {
  console.log(
    only ? `No hay ningún pack llamado «${only}» en module.json.` : "module.json no declara compendios."
  );
  process.exit(only ? 1 : 0);
}

for (const pack of packs) {
  const src = path.join(root, "src/packs", pack.name);
  const dest = path.join(root, pack.path);
  try {
    if (mode === "build") await build(pack, src, dest);
    else await extract(pack, src, dest);
  } catch (err) {
    if (err.code === "LEVEL_DATABASE_NOT_OPEN" || err.cause?.code === "LEVEL_LOCKED") {
      console.error(
        `✖ El compendio ${pack.name} está bloqueado: Foundry lo tiene abierto.\n` +
          "  Sal del mundo (Volver a configuración) y vuelve a ejecutar el comando."
      );
    } else {
      console.error(`✖ ${err.message}`);
    }
    process.exitCode = 1;
  }
}

/* -------------------------------------------- */
/*  Compilar                                    */
/* -------------------------------------------- */

async function build(pack, src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`⚠ Sin fuentes para ${pack.name} (${src}); se omite.`);
    return;
  }
  if (pack.type !== "Adventure") {
    await compilePack(src, dest, { yaml: true, recursive: true });
    console.log(`✔ Compilado ${pack.name}`);
    return;
  }

  const adventure = ensamblarAventura(src);
  const tmp = path.join(root, "build", pack.name);
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  fs.writeFileSync(path.join(tmp, "_aventura.json"), JSON.stringify(adventure));
  await compilePack(tmp, dest);
  const resumen = Object.values(COLECCIONES)
    .map((c) => `${c}: ${adventure[c].length}`)
    .join(", ");
  console.log(`✔ Compilado ${pack.name} (${resumen})`);
}

/** Lee _aventura.yml y todas las subcarpetas y devuelve el documento Adventure completo, validado. */
export function ensamblarAventura(src) {
  const metaFile = path.join(src, "_aventura.yml");
  if (!fs.existsSync(metaFile)) throw new Error(`Falta ${metaFile}`);
  const adventure = YAML.load(fs.readFileSync(metaFile, "utf8"));
  const errores = [];
  const ids = new Map();
  const registrarId = (id, donde) => {
    if (!ID_RE.test(id ?? "")) errores.push(`${donde}: _id inválido «${id}» (16 caracteres [A-Za-z0-9])`);
    else if (ids.has(id)) errores.push(`${donde}: _id repetido ${id} (ya en ${ids.get(id)})`);
    else ids.set(id, donde);
  };

  registrarId(adventure._id, "_aventura.yml");
  adventure._key = `!adventures!${adventure._id}`;

  for (const [carpeta, coleccion] of Object.entries(COLECCIONES)) {
    adventure[coleccion] = [];
    for (const file of listarYaml(path.join(src, carpeta))) {
      const rel = path.relative(src, file).replaceAll("\\", "/");
      let doc;
      try {
        doc = YAML.load(fs.readFileSync(file, "utf8"));
      } catch (err) {
        errores.push(`${rel}: YAML inválido (${err.message})`);
        continue;
      }
      registrarId(doc?._id, rel);
      for (const [campo, hijos] of Object.entries(doc ?? {})) {
        if (
          !Array.isArray(hijos) ||
          ![
            "items",
            "pages",
            "results",
            "effects",
            "notes",
            "tokens",
            "walls",
            "lights",
            "regions",
            "drawings",
            "tiles",
            "sounds",
            "templates",
          ].includes(campo)
        )
          continue;
        for (const hijo of hijos) registrarId(hijo?._id, `${rel} → ${campo}`);
      }
      adventure[coleccion].push(doc);
    }
  }

  // Las referencias a carpetas deben existir dentro de la aventura
  const carpetas = new Set(adventure.folders.map((f) => f._id));
  for (const coleccion of Object.values(COLECCIONES)) {
    for (const doc of adventure[coleccion]) {
      if (doc.folder && !carpetas.has(doc.folder))
        errores.push(`${doc.name}: carpeta inexistente ${doc.folder}`);
    }
  }

  // v13: Macro.author no admite null; sin él, Foundry descarta la macro en silencio al cargar el compendio
  for (const macro of adventure.macros) {
    if (!ID_RE.test(macro.author ?? "")) errores.push(`${macro.name}: la macro necesita «author» (un _id)`);
  }

  if (errores.length) throw new Error(`Errores en las fuentes:\n  - ${errores.join("\n  - ")}`);
  return adventure;
}

function listarYaml(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? listarYaml(path.join(dir, e.name)) : [path.join(dir, e.name)]))
    .filter((f) => /\.ya?ml$/.test(f))
    .sort();
}

/* -------------------------------------------- */
/*  Extraer                                     */
/* -------------------------------------------- */

async function extract(pack, src, dest) {
  if (!fs.existsSync(dest)) {
    console.warn(`⚠ No existe el compendio compilado ${dest}; se omite.`);
    return;
  }
  if (pack.type !== "Adventure") {
    await extractPack(dest, src, { yaml: true, clean: true });
    console.log(`✔ Extraído ${pack.name}`);
    return;
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `${manifest.id}-${pack.name}-`));
  await extractPack(dest, tmp, { yaml: false });
  const ficheros = fs.readdirSync(tmp).filter((f) => f.endsWith(".json"));
  for (const f of ficheros) {
    const adventure = JSON.parse(fs.readFileSync(path.join(tmp, f), "utf8"));
    delete adventure._key;
    for (const vacia of ["cards", "combats"]) if (!adventure[vacia]?.length) delete adventure[vacia];
    for (const [carpeta, coleccion] of Object.entries(COLECCIONES)) {
      const dir = path.join(src, carpeta);
      fs.rmSync(dir, { recursive: true, force: true });
      const usados = new Set();
      for (const doc of adventure[coleccion] ?? []) {
        fs.mkdirSync(dir, { recursive: true });
        let nombre = nombreFichero(doc);
        if (usados.has(nombre)) nombre = `${nombre}-${doc._id}`;
        usados.add(nombre);
        fs.writeFileSync(path.join(dir, `${nombre}.yml`), YAML.dump(doc, YAML_OPTS));
      }
      delete adventure[coleccion];
    }
    fs.writeFileSync(path.join(src, "_aventura.yml"), YAML.dump(adventure, YAML_OPTS));
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`✔ Extraído ${pack.name} en ${path.relative(root, src)}`);
}

/** Nombre legible y estable: flags.<módulo>.clave o el nombre del documento en kebab-case. */
function nombreFichero(doc) {
  const clave = doc.flags?.[manifest.id]?.clave;
  const base = clave ?? doc.name ?? doc._id;
  const slug = base
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || doc._id;
}
