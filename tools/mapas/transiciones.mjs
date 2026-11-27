/**
 * Transiciones entre escenas (o dentro de una): una región en cada extremo con el comportamiento nativo
 * `teleportToken` de v13, que lleva el token a la región del otro extremo. Escaleras, trampillas, portales…
 */
import { casillaALienzo, guardarEscena, leerEscena, manifest, nuevoId } from "./lib.mjs";

/**
 * @param {object} o
 * @param {string} o.escenaA, o.casillaA, o.escenaB, o.casillaB   extremos (casilla superior izquierda)
 * @param {string} o.nombre    nombre visible (p. ej. «Escalera al sótano»)
 * @param {number} o.ancho, o.alto   tamaño en casillas
 * @param {boolean} o.soloIda  el extremo B solo es destino (no lleva de vuelta)
 */
export function crearTransicion({ escenaA, casillaA, escenaB, casillaB, nombre, ancho, alto, soloIda }) {
  const misma = escenaA === escenaB;
  const a = leerEscena(escenaA);
  const b = misma ? a : leerEscena(escenaB);
  const clave = `transicion-${nuevoId().slice(0, 6).toLowerCase()}`;
  const regA = region(a, casillaA, ancho, alto, `${nombre} (ida)`, `${clave}-a`);
  const regB = region(
    b,
    casillaB,
    ancho,
    alto,
    soloIda ? `${nombre} (llegada)` : `${nombre} (vuelta)`,
    `${clave}-b`
  );
  regA.behaviors.push(teletransporte(b, regB));
  if (!soloIda) regB.behaviors.push(teletransporte(a, regA));
  a.regions = [...(a.regions ?? []), regA];
  b.regions = [...(b.regions ?? []), regB]; // si es la misma escena, b === a y se añaden las dos
  guardarEscena(escenaA, a);
  if (!misma) guardarEscena(escenaB, b);
  console.log(
    `  + ${regA._id.slice(0, 4)} ${escenaA} ${casillaA} → ${regB._id.slice(0, 4)} ${escenaB} ${casillaB}`
  );
}

function region(escena, casilla, ancho, alto, nombre, clave) {
  const { x, y } = casillaALienzo(escena, casilla);
  const g = escena.grid.size;
  return {
    _id: nuevoId(),
    name: nombre,
    color: "#7f7f7f",
    shapes: [{ type: "rectangle", x, y, width: ancho * g, height: alto * g, rotation: 0, hole: false }],
    elevation: { bottom: null, top: null },
    visibility: 0,
    locked: false,
    flags: { [manifest.id]: { clave, tipo: "transicion" } },
    behaviors: [],
  };
}

function teletransporte(escenaDestino, regionDestino) {
  return {
    _id: nuevoId(),
    name: "Teletransportar",
    type: "teleportToken",
    system: { destination: `Scene.${escenaDestino._id}.Region.${regionDestino._id}`, choice: false },
    disabled: false,
  };
}
