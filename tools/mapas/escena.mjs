/**
 * Crea y ajusta escenas del compendio Adventure (src/packs/<pack>/escenas/<clave>.yml) sin tocar coordenadas a
 * mano. Las posiciones se dan en casillas (C5 = esquina superior izquierda de la casilla C5; o col,fila en
 * unidades de casilla, p. ej. 2.5,4). Las vistas de revisión se generan con tools/mapas/vista.py.
 *
 *   npm run -s escena -- info <clave>
 *   npm run -s escena -- nueva <clave> --imagen <fichero> [--nombre "…"] [--rejilla 70] [opciones de escena]
 *   npm run -s escena -- dd2vtt <clave> <fichero.dd2vtt> [--nombre "…"] [opciones de escena]
 *   npm run -s escena -- muros <clave> <muros.json> [--reemplazar]      (salida de detectar_muros.py)
 *   npm run -s escena -- muro <clave> añadir <punto> <punto> [<punto>…] [--tipo puerta]
 *   npm run -s escena -- muro <clave> tipo <ref>… --tipo <tipo>
 *   npm run -s escena -- muro <clave> borrar <ref>…
 *   npm run -s escena -- sueltos <clave> [--tol 4] [--max 0.3]    (extremos de muro que no tocan otro muro)
 *   npm run -s escena -- token <clave> <clave-actor> <casilla> [--oculto]
 *   npm run -s escena -- nota <clave> <clave-diario> <clave-página|-> <casilla> [--tipo sala] [--texto "…"]
 *   npm run -s escena -- transicion <escena> <casilla> <escena-destino> <casilla> [--nombre "…"] [--ancho 1]
 *                                   [--alto 1] [--solo-ida]
 *   npm run -s escena -- anillos                 (anillo dinámico y token circular en actores con retrato; antes: npm run -s tokens)
 *   npm run -s escena -- mover <clave> <ref> <casilla>
 *   npm run -s escena -- borrar <clave> <tokens|notes|lights> <ref>…
 *   npm run -s escena -- sincronizar <clave> <exportado-de-foundry.json>
 *
 * Opciones de escena: --distancia 5 --unidades pies --padding 0.25 --oscuridad 0 --destino assets/escenas
 * <ref> es un prefijo del _id (las vistas muestran los 4 primeros caracteres) o la clave del flag del módulo.
 * Tipos de muro: muro, puerta, secreta, ventana, borde, vacio. Tipos de nota y anillo: tools/mapas/config.json
 * (un tipo de nota nuevo se pregunta antes al usuario: no hay que llenar el mapa de iconos).
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { aplicarAnillos } from "./anillos.mjs";
import { convertirDd2vtt } from "./dd2vtt.mjs";
import { extremosSueltos } from "./sueltos.mjs";
import { crearTransicion } from "./transiciones.mjs";
import {
  TIPOS_MURO,
  buscarIncrustado,
  buscarPorClave,
  carpetaRaiz,
  casillaALienzo,
  config,
  crearMuro,
  guardarEscena,
  leerEscena,
  manifest,
  nuevoId,
  relleno,
  root,
  rutaEscena,
  rutaFoundry,
  tamanoImagen,
} from "./lib.mjs";

const { values: op, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    imagen: { type: "string" },
    nombre: { type: "string" },
    rejilla: { type: "string", default: "70" },
    distancia: { type: "string", default: "5" },
    unidades: { type: "string", default: "pies" },
    padding: { type: "string", default: "0.25" },
    oscuridad: { type: "string", default: "0" },
    destino: { type: "string", default: "assets/escenas" },
    tipo: { type: "string" },
    texto: { type: "string" },
    oculto: { type: "boolean", default: false },
    ancho: { type: "string", default: "1" },
    alto: { type: "string", default: "1" },
    "solo-ida": { type: "boolean", default: false },
    reemplazar: { type: "boolean", default: false },
    tol: { type: "string", default: "4" },
    max: { type: "string", default: "0.3" },
  },
});

const COMANDOS = {
  info,
  nueva,
  dd2vtt,
  muros,
  muro,
  sueltos: (clave) => extremosSueltos(clave, { tol: Number(op.tol), max: Number(op.max) }),
  token,
  nota,
  mover,
  borrar,
  sincronizar,
  transicion: (escenaA, casillaA, escenaB, casillaB) =>
    crearTransicion({
      escenaA,
      casillaA,
      escenaB,
      casillaB,
      nombre: op.nombre ?? "Transición",
      ancho: Number(op.ancho),
      alto: Number(op.alto),
      soloIda: op["solo-ida"],
    }),
  anillos: () => aplicarAnillos(),
};
const COLECCIONES = [
  "walls",
  "tokens",
  "notes",
  "lights",
  "sounds",
  "regions",
  "tiles",
  "drawings",
  "templates",
];

try {
  const [cmd, ...args] = positionals;
  if (!COMANDOS[cmd])
    throw new Error(`Comando desconocido «${cmd ?? ""}». Mira la cabecera de tools/mapas/escena.mjs`);
  COMANDOS[cmd](...args);
} catch (err) {
  console.error(`✖ ${err.message}`);
  process.exitCode = 1;
}

/* -------------------------------------------- */

function info(clave) {
  const e = leerEscena(clave);
  const pad = relleno(e);
  const g = e.grid.size;
  console.log(
    `${e.name} (${clave}) · imagen ${e.width}×${e.height} px · rejilla ${g} px = ${e.grid.distance} ${e.grid.units}`
  );
  console.log(
    `Casillas: ${Math.ceil(e.width / g)}×${Math.ceil(e.height / g)} · relleno ${pad.x},${pad.y} px`
  );
  for (const c of COLECCIONES) if (e[c]?.length) console.log(`  ${c}: ${e[c].length}`);
}

function escenaBase(clave, src, width, height, rejilla) {
  return {
    _id: nuevoId(),
    name: op.nombre ?? clave,
    navigation: false,
    folder: carpetaRaiz("escenas"),
    sort: 0,
    ownership: { default: 0 },
    thumb: src,
    background: { src },
    width,
    height,
    padding: Number(op.padding),
    backgroundColor: "#000000",
    initial: null,
    grid: { type: 1, size: rejilla, distance: Number(op.distancia), units: op.unidades },
    tokenVision: true,
    fog: { exploration: true },
    environment: { darknessLevel: Number(op.oscuridad) },
    walls: [],
    tokens: [],
    notes: [],
    lights: [],
    flags: { [manifest.id]: { clave } },
  };
}

function copiarImagen(clave, datos, ext) {
  const dest = path.join(root, op.destino, `${clave}.${ext}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, datos);
  console.log(`✔ Imagen ${path.relative(root, dest)}`);
  return dest;
}

function nueva(clave) {
  if (!clave || !op.imagen) throw new Error("Uso: nueva <clave> --imagen <fichero>");
  if (fs.existsSync(rutaEscena(clave))) throw new Error(`La escena ${clave} ya existe`);
  const ext = path.extname(op.imagen).slice(1).toLowerCase();
  const dest = copiarImagen(clave, fs.readFileSync(op.imagen), ext);
  const { width, height } = tamanoImagen(dest);
  guardarEscena(clave, escenaBase(clave, rutaFoundry(dest), width, height, Number(op.rejilla)));
}

function dd2vtt(clave, fichero) {
  if (!clave || !fichero) throw new Error("Uso: dd2vtt <clave> <fichero.dd2vtt>");
  const conv = convertirDd2vtt(
    JSON.parse(fs.readFileSync(fichero, "utf8")),
    Number(op.padding),
    Number(op.distancia)
  );
  const dest = copiarImagen(clave, conv.imagen.datos, conv.imagen.ext);
  const existe = fs.existsSync(rutaEscena(clave));
  const e = existe
    ? leerEscena(clave)
    : escenaBase(clave, rutaFoundry(dest), conv.width, conv.height, conv.ppg);
  if (existe) {
    // Se sustituye lo que vino de un .dd2vtt anterior; lo añadido a mano o desde Foundry se conserva.
    const deDd2vtt = (d) => d.flags?.[manifest.id]?.origen === "dd2vtt";
    Object.assign(e, { width: conv.width, height: conv.height, padding: Number(op.padding) });
    e.grid.size = conv.ppg;
    e.background.src = e.thumb = rutaFoundry(dest);
    e.walls = e.walls.filter((w) => !deDd2vtt(w));
    e.lights = (e.lights ?? []).filter((l) => !deDd2vtt(l));
  }
  e.walls.push(...conv.walls);
  e.lights = [...(e.lights ?? []), ...conv.lights];
  guardarEscena(clave, e);
  console.log(`  ${conv.walls.length} muros y puertas, ${conv.lights.length} luces`);
}

function muros(clave, fichero) {
  const e = leerEscena(clave);
  const det = JSON.parse(fs.readFileSync(fichero, "utf8"));
  const pad = relleno(e);
  if (op.reemplazar) e.walls = e.walls.filter((w) => w.flags?.[manifest.id]?.origen !== "deteccion");
  for (const s of det.segmentos ?? []) {
    const [x1, y1, x2, y2] = s.c;
    const muro = crearMuro([x1 + pad.x, y1 + pad.y, x2 + pad.x, y2 + pad.y], s.tipo ?? "muro");
    muro.flags[manifest.id].origen = "deteccion";
    e.walls.push(muro);
  }
  guardarEscena(clave, e);
  console.log(`  ${det.segmentos?.length ?? 0} muros detectados añadidos`);
}

function muro(clave, accion, ...refs) {
  const e = leerEscena(clave);
  if (accion === "añadir" || accion === "anadir") {
    if (refs.length < 2) throw new Error("Hacen falta al menos dos puntos");
    const puntos = refs.map((r) => casillaALienzo(e, r));
    for (let i = 0; i < puntos.length - 1; i++) {
      const nuevo = crearMuro(
        [puntos[i].x, puntos[i].y, puntos[i + 1].x, puntos[i + 1].y],
        op.tipo ?? "muro"
      );
      e.walls.push(nuevo);
      console.log(`  + ${nuevo._id.slice(0, 4)} ${refs[i]}→${refs[i + 1]} (${op.tipo ?? "muro"})`);
    }
  } else if (accion === "tipo") {
    if (!TIPOS_MURO[op.tipo]) throw new Error(`--tipo debe ser: ${Object.keys(TIPOS_MURO).join(", ")}`);
    for (const ref of refs) {
      const w = buscarIncrustado(e, "walls", ref);
      Object.assign(w, TIPOS_MURO[op.tipo]);
      w.flags = { ...w.flags, [manifest.id]: { ...w.flags?.[manifest.id], tipo: op.tipo } };
    }
  } else if (accion === "borrar") {
    const ids = new Set(refs.map((r) => buscarIncrustado(e, "walls", r)._id));
    e.walls = e.walls.filter((w) => !ids.has(w._id));
  } else {
    throw new Error("Acción de muro: añadir, tipo o borrar");
  }
  guardarEscena(clave, e);
}

function token(clave, claveActor, casilla) {
  const e = leerEscena(clave);
  const actor = buscarPorClave("actores", claveActor);
  if (!actor) throw new Error(`No encuentro el actor «${claveActor}» en actores/`);
  const proto = actor.prototypeToken ?? {};
  const { x, y } = casillaALienzo(e, casilla);
  const nuevo = {
    _id: nuevoId(),
    name: proto.name ?? actor.name,
    actorId: actor._id,
    actorLink: proto.actorLink ?? false,
    x,
    y,
    width: proto.width ?? 1,
    height: proto.height ?? 1,
    texture: proto.texture ?? { src: actor.img },
    disposition: proto.disposition ?? -1,
    ...(proto.ring ? { ring: structuredClone(proto.ring) } : {}),
    hidden: op.oculto,
    flags: { [manifest.id]: { clave: claveActor } },
  };
  e.tokens = [...(e.tokens ?? []), nuevo];
  guardarEscena(clave, e);
  console.log(`  + token ${nuevo._id.slice(0, 4)} ${nuevo.name} en ${casilla}`);
}

function nota(clave, claveDiario, clavePagina, casilla) {
  const e = leerEscena(clave);
  const diario = buscarPorClave("diarios", claveDiario);
  if (!diario) throw new Error(`No encuentro el diario «${claveDiario}» en diarios/`);
  const pagina =
    clavePagina === "-"
      ? null
      : diario.pages?.find(
          (p) => p.flags?.[manifest.id]?.clave === clavePagina || p._id.startsWith(clavePagina)
        );
  if (clavePagina !== "-" && !pagina)
    throw new Error(`No encuentro la página «${clavePagina}» en ${claveDiario}`);
  const tipo = op.tipo ?? "sala";
  const estilo = config.tiposNota[tipo];
  if (!estilo)
    throw new Error(
      `Tipo de nota «${tipo}» no configurado (${Object.keys(config.tiposNota).join(", ")}). ` +
        "Pregunta al usuario antes de añadirlo a tools/mapas/config.json."
    );
  const { x, y } = casillaALienzo(e, casilla);
  const g = e.grid.size;
  const nueva = {
    _id: nuevoId(),
    entryId: diario._id,
    pageId: pagina?._id ?? null,
    x: x + g / 2,
    y: y + g / 2,
    iconSize: 40,
    texture: { src: estilo.icono, tint: estilo.color },
    text: op.texto ?? pagina?.name ?? diario.name,
    fontSize: 24,
    textAnchor: 1,
    global: false,
    flags: { [manifest.id]: { clave: clavePagina === "-" ? claveDiario : clavePagina, tipo } },
  };
  e.notes = [...(e.notes ?? []), nueva];
  guardarEscena(clave, e);
  console.log(`  + nota ${nueva._id.slice(0, 4)} «${nueva.text}» en ${casilla}`);
}

function mover(clave, ref, casilla) {
  const e = leerEscena(clave);
  const { x, y } = casillaALienzo(e, casilla);
  const coleccion = ["tokens", "notes", "lights"].find((c) => {
    try {
      buscarIncrustado(e, c, ref);
      return true;
    } catch {
      return false; // no está en esta colección: se prueba la siguiente
    }
  });
  if (!coleccion) throw new Error(`No encuentro «${ref}» en tokens, notas ni luces`);
  const doc = buscarIncrustado(e, coleccion, ref);
  const centro = coleccion !== "tokens" ? e.grid.size / 2 : 0;
  Object.assign(doc, { x: x + centro, y: y + centro });
  guardarEscena(clave, e);
}

function borrar(clave, coleccion, ...refs) {
  if (!["tokens", "notes", "lights"].includes(coleccion))
    throw new Error("Colección: tokens, notes o lights");
  const e = leerEscena(clave);
  const ids = new Set(refs.map((r) => buscarIncrustado(e, coleccion, r)._id));
  e[coleccion] = e[coleccion].filter((d) => !ids.has(d._id));
  guardarEscena(clave, e);
}

/** Trae de una escena exportada en Foundry («Export Data») los documentos incrustados, conservando los _id. */
function sincronizar(clave, fichero) {
  const e = leerEscena(clave);
  const exp = JSON.parse(fs.readFileSync(fichero, "utf8"));
  if (exp._id !== e._id)
    console.warn(`⚠ El _id exportado (${exp._id}) no es el de la escena (${e._id}); se sigue.`);
  for (const c of COLECCIONES) {
    if (!Array.isArray(exp[c])) continue;
    const antes = new Map((e[c] ?? []).map((d) => [d._id, estable(d)]));
    const despues = exp[c].map(sinStats);
    const nuevos = despues.filter((d) => !antes.has(d._id)).length;
    const borrados = [...antes.keys()].filter((id) => !despues.some((d) => d._id === id)).length;
    const cambiados = despues.filter((d) => antes.has(d._id) && antes.get(d._id) !== estable(d)).length;
    if (nuevos + borrados + cambiados) console.log(`  ${c}: +${nuevos} −${borrados} ~${cambiados}`);
    if (despues.length || e[c]) e[c] = despues;
  }
  guardarEscena(clave, e);
}

/** JSON con las claves ordenadas, para comparar sin que importe el orden. */
function estable(v) {
  if (Array.isArray(v)) return `[${v.map(estable).join(",")}]`;
  if (!v || typeof v !== "object") return JSON.stringify(v);
  return `{${Object.keys(v)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${estable(v[k])}`)
    .join(",")}}`;
}

function sinStats(doc) {
  if (Array.isArray(doc)) return doc.map(sinStats);
  if (!doc || typeof doc !== "object") return doc;
  return Object.fromEntries(
    Object.entries(doc)
      .filter(([k]) => k !== "_stats")
      .map(([k, v]) => [k, sinStats(v)])
  );
}
