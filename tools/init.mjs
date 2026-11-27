/**
 * Crea un proyecto nuevo a partir de este boilerplate: copia los ficheros a <destino>, aplica las capas elegidas,
 * sustituye los marcadores __X__ y deja el proyecto listo para `npm install`. El boilerplate no se modifica.
 *
 *   npm run init -- "<destino>" [opciones]          (pregunta lo que falte si la consola es interactiva)
 *
 * Opciones:
 *   --id jt-mi-modulo          ID del módulo (minúsculas, números y guiones)
 *   --titulo "JT - Mi módulo"  Título visible
 *   --descripcion "…"          Descripción del manifiesto
 *   --autor "Nombre"           Autor (por defecto, Jorge Villalonga)
 *   --prefijo JTMM             Prefijo de las claves i18n (por defecto, las iniciales del ID)
 *   --css jtmm                 Clase CSS raíz (por defecto, el prefijo en minúsculas)
 *   --foundry 13               Versión (generación) de Foundry. Por defecto 13: los MDs están escritos para v13; con
 *                              otra, init avisa y hay que adaptarlos (skill nuevo-proyecto)
 *   --sistema shadowdark       ID del sistema de juego, o «ninguno» (lo instalado: npm run -s plataforma -- --instalado)
 *   --capas shadowdark,aventura   Capas opcionales (shadowdark implica --sistema shadowdark)
 *   --idiomas es | es,en       Solo español (es.json sirve también para «en») o dos ficheros
 *   --mundo mi-mundo           Mundo de pruebas de Foundry
 *   --material "Carpeta"       (aventura) carpeta local con el material original, fuera de git
 *   --pack mi-aventura         (aventura) nombre del compendio Adventure
 *   --copyright "© 2021 …"     (aventura) titular de los derechos de la obra original
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { parseArgs } from "node:util";
import { nuevoId } from "./nuevo-id.mjs";
import { sistemasInstalados } from "./plataforma.mjs";

const boilerplate = path.resolve(import.meta.dirname, "..");

/** Ficheros y carpetas que solo existen si la capa está activa. */
const FICHEROS_DE_CAPA = {
  shadowdark: ["docs/shadowdark.md", ".claude/skills/convertir-criatura", "tools/hoja_tokens.py"],
  aventura: [
    "docs/aventura.md",
    "docs/glosario.md",
    ".claude/skills/traducir",
    ".claude/skills/crear-sala",
    ".claude/skills/crear-escena",
    ".claude/skills/importar-notion",
    ".claude/skills/migrar-aventura",
    ".claude/skills/crear-ayuda",
    "tools/cobertura.mjs",
    "docs/progreso.md",
    "tools/extraer_recursos.py",
    "tools/mapas",
  ],
};
/** Versión de Foundry para la que están escritos los MDs (docs/foundry-v13.md, CLAUDE.md, revisor). */
const FOUNDRY_BASE = "13";
/** Plantillas que sustituyen a los ficheros del mismo nombre de la raíz (los de la raíz describen el boilerplate). */
const PLANTILLAS = { "tools/plantillas/CLAUDE.md": "CLAUDE.md", "tools/plantillas/README.md": "README.md" };
/** Ficheros que solo sirven en el boilerplate. */
const SOLO_BOILERPLATE = ["tools/init.mjs", "tools/plantillas", ".claude/skills/nuevo-proyecto"];
/** Lo que nunca se copia. */
const EXCLUIR = /^(\.git|node_modules|packs|build|referencia|\.[\w-]+-src)(\/|$)/;
const BINARIOS = /\.(png|jpe?g|webp|gif|svg|ico|ogg|mp3|wav|webm|mp4|pdf|woff2?|ttf|otf|db|ldb)$/i;
const CARPETAS_ADVENTURE = {
  carpetas: null,
  actores: "Actor",
  objetos: "Item",
  diarios: "JournalEntry",
  escenas: "Scene",
  tablas: "RollTable",
  macros: "Macro",
};

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries(
    [
      "id",
      "titulo",
      "descripcion",
      "autor",
      "prefijo",
      "css",
      "foundry",
      "sistema",
      "capas",
      "idiomas",
      "mundo",
      "material",
      "pack",
      "copyright",
    ].map((k) => [k, { type: "string" }])
  ),
});

try {
  await main();
} catch (err) {
  console.error(`✖ ${err.message}`);
  process.exitCode = 1;
}

async function main() {
  const destinoArg = positionals[0];
  if (!destinoArg) throw new Error('Uso: npm run init -- "<carpeta de destino>" [opciones]');
  const destino = path.resolve(process.cwd(), destinoArg);
  if (fs.existsSync(destino) && fs.readdirSync(destino).length)
    throw new Error(`${destino} ya existe y no está vacía`);

  const cfg = await pedirConfiguracion();
  console.log(`\nCreando ${cfg.titulo} en ${destino}`);
  console.log(`Capas: ${[...cfg.capas].join(", ") || "ninguna"}\n`);

  copiar(destino);
  for (const [origen, dest] of Object.entries(PLANTILLAS))
    fs.copyFileSync(path.join(destino, origen), path.join(destino, dest));
  for (const [capa, rutas] of Object.entries(FICHEROS_DE_CAPA)) {
    if (!cfg.capas.has(capa)) for (const rel of rutas) borrar(destino, rel);
  }
  for (const rel of SOLO_BOILERPLATE) borrar(destino, rel);
  // docs/sistema.md: solo para sistemas sin doc propio (Shadowdark tiene docs/shadowdark.md)
  if (!cfg.sistema || cfg.capas.has("shadowdark")) borrar(destino, "docs/sistema.md");

  const marcadores = {
    __MODULE_ID__: cfg.id,
    __MODULE_TITLE__: cfg.titulo,
    __DESCRIPCION__: cfg.descripcion,
    __AUTOR__: cfg.autor,
    __PREFIJO__: cfg.prefijo,
    __CSS__: cfg.css,
    __FOUNDRY__: cfg.foundry,
    __SISTEMA__: cfg.sistema ?? "",
    __MUNDO_PRUEBAS__: cfg.mundo,
    __MATERIAL__: cfg.material ?? "",
    __PACK__: cfg.pack ?? "",
    __COPYRIGHT__: cfg.copyright ?? "",
    __FECHA__: new Date().toISOString().slice(0, 10),
  };
  for (const file of listar(destino)) procesarTexto(path.join(destino, file), cfg.capas, marcadores);

  ajustarJson(destino, cfg);
  if (cfg.capas.has("aventura")) crearAventura(destino, cfg);
  formatear(destino);

  const pendientes = listar(destino).filter((f) =>
    /__[A-Z_]+__/.test(leerTexto(path.join(destino, f)) ?? "")
  );
  if (pendientes.length) console.warn(`⚠ Quedan marcadores sin sustituir en: ${pendientes.join(", ")}`);
  if (cfg.foundry !== FOUNDRY_BASE)
    console.warn(
      `⚠ Foundry v${cfg.foundry}: los MDs están escritos para v${FOUNDRY_BASE}. Adáptalos antes de escribir código ` +
        "(skill nuevo-proyecto, «Otra versión de Foundry»)."
    );

  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: destino, stdio: "inherit" });
  console.log(`✔ Proyecto creado. Siguientes pasos:
  cd "${destino}"
  npm install
  npm run link      # enlaza el módulo en Foundry y las referencias de package.json (../_referencia/<nombre>)
  npm run verify
  git add -A && git commit -m "Estructura inicial desde foundry-module-boilerplate"`);
}

/* -------------------------------------------- */
/*  Configuración                               */
/* -------------------------------------------- */

async function pedirConfiguracion() {
  const interactivo = process.stdin.isTTY;
  const rl = interactivo ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
  const pedir = async (clave, pregunta, porDefecto) => {
    if (values[clave] !== undefined) return values[clave].trim();
    if (!rl) {
      if (porDefecto !== undefined) return porDefecto;
      throw new Error(`Falta --${clave} (consola no interactiva)`);
    }
    const r = (await rl.question(`${pregunta}${porDefecto ? ` [${porDefecto}]` : ""}: `)).trim();
    return r || porDefecto || pedir(clave, pregunta, porDefecto);
  };

  try {
    const id = await pedir("id", "ID del módulo (p. ej. jt-mi-aventura)");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
      throw new Error(`ID inválido «${id}»: minúsculas, números y guiones`);
    const titulo = await pedir("titulo", "Título");
    const descripcion = await pedir("descripcion", "Descripción", titulo);
    const autor = await pedir("autor", "Autor", "Jorge Villalonga");
    const prefijo = await pedir("prefijo", "Prefijo i18n", prefijoPorDefecto(id));
    if (!/^[A-Z][A-Za-z0-9]*$/.test(prefijo)) throw new Error(`Prefijo inválido «${prefijo}»`);
    const css = await pedir("css", "Clase CSS raíz", prefijo.toLowerCase());
    if (!/^[a-z][a-z0-9-]*$/.test(css)) throw new Error(`Clase CSS inválida «${css}»`);
    const foundry = await pedir("foundry", "Versión de Foundry (generación)", FOUNDRY_BASE);
    if (!/^\d+$/.test(foundry)) throw new Error(`Versión de Foundry inválida «${foundry}» (p. ej. 13)`);
    const capas = new Set(
      (await pedir("capas", "Capas (shadowdark, aventura; separadas por comas, o «ninguna»)", "ninguna"))
        .split(",")
        .map((c) => c.trim())
        .filter((c) => c && c !== "ninguna")
    );
    for (const c of capas)
      if (!(c in FICHEROS_DE_CAPA))
        throw new Error(`Capa desconocida «${c}» (válidas: shadowdark, aventura)`);
    let sistema = capas.has("shadowdark")
      ? "shadowdark"
      : await pedir("sistema", "ID del sistema de juego (o «ninguno»)", "ninguno");
    if (sistema === "ninguno") sistema = null;
    if (sistema) capas.add("sistema");
    const idiomas = await pedir("idiomas", "Idiomas (es | es,en)", "es");
    if (!["es", "es,en"].includes(idiomas)) throw new Error(`Idiomas inválidos «${idiomas}» (es | es,en)`);
    if (idiomas === "es,en") capas.add("en");
    const mundo = await pedir("mundo", "Mundo de pruebas de Foundry", "(sin definir)");
    const cfg = { id, titulo, descripcion, autor, prefijo, css, foundry, sistema, capas, mundo };
    if (capas.has("aventura")) {
      cfg.material = await pedir(
        "material",
        "Carpeta local del material original (fuera de git)",
        "original"
      );
      cfg.pack = await pedir("pack", "Nombre del compendio Adventure", id.replace(/^jt-/, ""));
      cfg.copyright = await pedir("copyright", "Derechos de la obra original (p. ej. © 2021 Ben Milton)");
    }
    return cfg;
  } finally {
    rl?.close();
  }
}

/** jt-waking-of-willowby-hall → JTWWH: el primer segmento corto entero y las iniciales del resto. */
function prefijoPorDefecto(id) {
  const vacias = new Set(["of", "the", "and", "a", "de", "del", "la", "el", "los", "las", "y"]);
  const [primero, ...resto] = id.split("-");
  const cabeza = primero.length <= 3 ? primero : primero[0];
  return (
    cabeza +
    resto
      .filter((s) => !vacias.has(s))
      .map((s) => s[0])
      .join("")
  ).toUpperCase();
}

/* -------------------------------------------- */
/*  Ficheros                                    */
/* -------------------------------------------- */

function listarBoilerplate() {
  try {
    const out = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
      cwd: boilerplate,
      encoding: "utf8",
    });
    return out
      .split("\0")
      .filter(Boolean)
      .filter((f) => fs.existsSync(path.join(boilerplate, f)));
  } catch (err) {
    console.warn(`⚠ git ls-files no disponible (${err.message}); se recorre la carpeta.`);
    return listar(boilerplate);
  }
}

function copiar(destino) {
  for (const rel of listarBoilerplate()) {
    if (EXCLUIR.test(rel)) continue;
    const dest = path.join(destino, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(boilerplate, rel), dest);
  }
}

/** Al quitar bloques y escribir JSON cambia el formato: se pasa el Prettier del boilerplate con la config del destino. */
function formatear(destino) {
  const prettier = path.join(boilerplate, "node_modules/prettier/bin/prettier.cjs");
  if (!fs.existsSync(prettier)) {
    console.warn("⚠ El boilerplate no tiene node_modules: ejecuta `npm run format` en el proyecto nuevo.");
    return;
  }
  execFileSync(process.execPath, [prettier, "--write", "--log-level", "warn", "."], {
    cwd: destino,
    stdio: "inherit",
  });
}

function borrar(destino, rel) {
  fs.rmSync(path.join(destino, rel), { recursive: true, force: true });
}

function listar(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const abs = path.join(dir, e.name);
    const rel = path.relative(base, abs).replaceAll("\\", "/");
    if (EXCLUIR.test(rel)) return [];
    return e.isDirectory() ? listar(abs, base) : [rel];
  });
}

function leerTexto(file) {
  return BINARIOS.test(file) ? null : fs.readFileSync(file, "utf8");
}

/**
 * Aplica los bloques de capa y sustituye los marcadores. Un bloque empieza en una línea con «capa:NOMBRE» y termina
 * en otra con «/capa:NOMBRE» (en cualquier sintaxis de comentario). Se conserva si la capa está activa; los bloques
 * «sin-NOMBRE» se conservan si NO lo está. Las líneas de los marcadores siempre se eliminan.
 */
function procesarTexto(file, capas, marcadores) {
  const texto = leerTexto(file);
  if (texto === null) return;
  const activa = (n) => (n.startsWith("sin-") ? !capas.has(n.slice(4)) : capas.has(n));
  const pila = [];
  const salida = [];
  for (const linea of texto.split("\n")) {
    const fin = linea.match(/\/capa:([a-z-]+)/);
    const inicio = !fin && linea.match(/(?<![\w/])capa:([a-z-]+)/);
    if (fin) {
      if (pila.pop() !== fin[1]) throw new Error(`${file}: cierre de capa ${fin[1]} sin abrir`);
    } else if (inicio) {
      pila.push(inicio[1]);
    } else if (pila.every(activa)) {
      salida.push(linea);
    }
  }
  if (pila.length) throw new Error(`${file}: capa ${pila.at(-1)} sin cerrar`);
  let resultado = salida.join("\n").replace(/\n{3,}/g, "\n\n");
  for (const [marca, valor] of Object.entries(marcadores)) resultado = resultado.replaceAll(marca, valor);
  if (resultado !== texto) fs.writeFileSync(file, resultado);
}

/* -------------------------------------------- */
/*  JSON y compendio                            */
/* -------------------------------------------- */

function leerJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function escribirJson(file, obj) {
  fs.writeFileSync(file, `${JSON.stringify(obj, null, 2)}\n`);
}

function ajustarJson(destino, cfg) {
  const pkgFile = path.join(destino, "package.json");
  const pkg = leerJson(pkgFile);
  pkg.name = cfg.id;
  pkg.description = cfg.descripcion;
  delete pkg.scripts.init;
  pkg.referencias = cfg.capas.has("shadowdark") ? ["shadowdark"] : [];
  if (!cfg.capas.has("aventura")) {
    delete pkg.scripts.escena;
    delete pkg.scripts.vista;
    delete pkg.scripts.tokens;
    delete pkg.scripts.cobertura;
  }
  escribirJson(pkgFile, pkg);

  const manFile = path.join(destino, "module.json");
  const man = leerJson(manFile);
  man.compatibility = { minimum: cfg.foundry, verified: cfg.foundry };
  if (cfg.sistema) {
    const instalado = sistemasInstalados().get(cfg.sistema);
    if (!instalado) console.warn(`⚠ El sistema ${cfg.sistema} no está instalado en Foundry.`);
    const compatibility = instalado ? { verified: instalado.version } : {};
    man.relationships.systems = [{ id: cfg.sistema, type: "system", compatibility }];
  }
  if (cfg.capas.has("en")) man.languages.find((l) => l.lang === "en").path = "lang/en.json";
  if (cfg.capas.has("aventura")) {
    man.packs = [
      {
        name: cfg.pack,
        label: cfg.titulo,
        path: `packs/${cfg.pack}`,
        type: "Adventure",
        ...(cfg.sistema ? { system: cfg.sistema } : {}),
        ownership: { PLAYER: "NONE", ASSISTANT: "OWNER" },
      },
    ];
  }
  escribirJson(manFile, man);

  const esFile = path.join(destino, "lang/es.json");
  const es = leerJson(esFile);
  if (!cfg.sistema) delete es[cfg.prefijo].Avisos.SistemaIncorrecto;
  if (!Object.keys(es[cfg.prefijo].Avisos).length) delete es[cfg.prefijo].Avisos;
  escribirJson(esFile, es);
  if (cfg.capas.has("en")) escribirJson(path.join(destino, "lang/en.json"), es);

  const ajustesFile = path.join(destino, ".claude/settings.json");
  const ajustes = leerJson(ajustesFile);
  if (cfg.capas.has("aventura"))
    ajustes.permissions.deny.push(`Edit(./${cfg.material}/**)`, `Write(./${cfg.material}/**)`);
  escribirJson(ajustesFile, ajustes);
}

/** Esqueleto del compendio Adventure: metadatos y una carpeta raíz por tipo de documento, con _id nuevos. */
function crearAventura(destino, cfg) {
  const src = path.join(destino, "src/packs", cfg.pack);
  const flag = (clave) => `flags:\n  ${cfg.id}:\n    clave: ${clave}\n`;
  fs.mkdirSync(src, { recursive: true });
  fs.writeFileSync(
    path.join(src, "_aventura.yml"),
    `_id: ${nuevoId()}\nname: ${JSON.stringify(cfg.titulo)}\nimg: null\ncaption: ""\ndescription: ""\nsort: 0\nfolder: null\n${flag("aventura")}`
  );
  for (const [carpeta, tipo] of Object.entries(CARPETAS_ADVENTURE)) {
    fs.mkdirSync(path.join(src, carpeta), { recursive: true });
    if (!tipo) continue;
    fs.writeFileSync(
      path.join(src, "carpetas", `raiz-${carpeta}.yml`),
      `_id: ${nuevoId()}\nname: ${JSON.stringify(cfg.titulo)}\ntype: ${tipo}\nfolder: null\nsorting: m\nsort: 0\ncolor: null\n${flag(`raiz-${carpeta}`)}`
    );
    fs.writeFileSync(path.join(src, carpeta, ".gitkeep"), "");
  }
}
