/**
 * Crea (o elimina con --remove) los enlaces de desarrollo:
 *  - <FoundryData>/Data/modules/<id>  -> este proyecto (Foundry carga el módulo en vivo)
 *  - .foundry-src                      -> código fuente de Foundry (autocompletado y consulta)
 *  - .<sistema>-src                    -> sistema de juego instalado, si module.json declara uno (consulta)
 *  - referencia/<nombre>               -> ../_referencia/<nombre>, por cada nombre de package.json → "referencias"
 *                                        (manuales divididos en apartados; carpeta compartida fuera de git)
 *
 * Rutas configurables con variables de entorno FOUNDRY_DATA, FOUNDRY_APP y REFERENCIAS_DIR (carpeta que contiene
 * las referencias; por defecto ../_referencia).
 * En Windows se usan junctions (no requieren permisos de administrador).
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const root = path.resolve(import.meta.dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "module.json"), "utf8"));

const dataRoot = process.env.FOUNDRY_DATA ?? path.join(os.homedir(), "AppData/Local/FoundryVTT");
const appRoot = process.env.FOUNDRY_APP ?? "C:/Program Files/Foundry Virtual Tabletop/resources/app";

const links = [
  { link: path.join(dataRoot, "Data/modules", manifest.id), target: root, label: "módulo en Foundry" },
  { link: path.join(root, ".foundry-src"), target: appRoot, label: "código de Foundry" },
];
for (const { id } of manifest.relationships?.systems ?? []) {
  links.push({
    link: path.join(root, `.${id}-src`),
    target: path.join(dataRoot, "Data/systems", id),
    label: `sistema ${id}`,
  });
}
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const referenciasDir = process.env.REFERENCIAS_DIR ?? path.resolve(root, "../_referencia");
for (const nombre of pkg.referencias ?? []) {
  fs.mkdirSync(path.join(root, "referencia"), { recursive: true });
  links.push({
    link: path.join(root, "referencia", nombre),
    target: path.join(referenciasDir, nombre),
    label: `referencia ${nombre} (fuera de git)`,
  });
}

const remove = process.argv.includes("--remove");

for (const { link, target, label } of links) {
  const exists = fs.existsSync(link) || isBrokenLink(link);
  if (remove) {
    if (exists && fs.lstatSync(link).isSymbolicLink()) {
      fs.unlinkSync(link);
      console.log(`✔ Eliminado enlace (${label}): ${link}`);
    } else if (exists) {
      console.warn(`⚠ ${link} no es un enlace; no se toca.`);
    }
    continue;
  }
  if (exists) {
    const real = safeRealpath(link);
    if (real && path.resolve(real) === path.resolve(fs.realpathSync(target))) {
      console.log(`· Ya existe (${label}): ${link}`);
    } else {
      console.warn(`⚠ ${link} ya existe y no apunta a ${target}; no se toca.`);
      process.exitCode = 1;
    }
    continue;
  }
  if (!fs.existsSync(target)) {
    console.warn(`⚠ No existe el destino (${label}): ${target}`);
    process.exitCode = 1;
    continue;
  }
  fs.symlinkSync(target, link, "junction");
  console.log(`✔ Enlace creado (${label}): ${link} -> ${target}`);
}

function isBrokenLink(p) {
  try {
    return fs.lstatSync(p).isSymbolicLink();
  } catch {
    return false;
  }
}

function safeRealpath(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return null;
  }
}
