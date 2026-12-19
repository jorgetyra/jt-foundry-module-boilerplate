"""
Detecta muros en la imagen de un mapa (sin .dd2vtt) y los guarda como segmentos en píxeles de la imagen:

    python tools/mapas/detectar_muros.py <imagen> --rejilla 70 [--modo rejilla|centro] [opciones del modo]
                                         [--salida build/mapas/<nombre>-<modo>.json]

Después: npm run -s escena -- muros <clave> <json>, npm run -s escena -- sueltos <clave> y revisión con
tools/mapas/vista.py.

Modo «rejilla» (por defecto; --subdiv 2 --umbral 90 --relleno 0.6): para muros oscuros y finos alineados con la
rejilla. Se recorre cada línea de la rejilla (o de la subrejilla, con --subdiv 2 cada media casilla) y, tramo a
tramo, se mide qué fracción de una franja estrecha alrededor de la línea es oscura (más oscura que --umbral, de 0 a
255). Los tramos que superan --relleno se unen en segmentos. NO detecta muros diagonales ni curvos, puertas,
ventanas ni muros claros.

Modo «centro» (--min 40 --tol 22 --hueco-puerta 25,200 --excluir "x0,y0,x1,y1;…"): para muros GRUESOS dibujados
con borde negro y relleno gris. Pone cada muro en su posición real, sobre la línea central del muro dibujado, SIN
ajustarlo a la rejilla (ajustado a la rejilla se ve desplazado):
  1. Píxeles de «centro de muro»: gris con borde oscuro a ambos lados en perpendicular (horizontal y vertical).
  2. Por filas (columnas) se agrupan los tramos de centro en muros: posición = media, extensión = unión.
  3. Los extremos se llevan al muro perpendicular más cercano (esquinas en L y en T, a menos de --tol px).
  4. Se quitan los tramos paralelos cortos pegados a un muro largo (estanterías, muebles).
  5. Huecos entre muros colineales: si tienen contorno y relleno gris es muro no detectado; los huecos de
     --hueco-puerta px son puertas (los pasos abiertos que no lo sean se borran después en la revisión).
Con --excluir se ignoran cajas de mobiliario (escalones, literas, trono) que no deben llevar muro. Solo muros
horizontales y verticales.

En los dos modos es un punto de partida, no un resultado final: se corrige en la revisión.

Requiere: pip install -r tools/requirements.txt
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OSCURO = 90  # gris por debajo del cual un píxel es borde de muro (modo centro)
GRIS = (110, 225)  # relleno de un muro grueso (modo centro)


# ---------------------------------------------------------------- modo rejilla


def tramos_a_segmentos(activos, fijo, paso, horizontal):
    """Une tramos consecutivos activos de una línea en segmentos [x1, y1, x2, y2]."""
    segmentos = []
    inicio = None
    for i, activo in enumerate(list(activos) + [False]):
        if activo and inicio is None:
            inicio = i
        elif not activo and inicio is not None:
            a, b = inicio * paso, i * paso
            segmentos.append([a, fijo, b, fijo] if horizontal else [fijo, a, fijo, b])
            inicio = None
    return segmentos


def detectar(oscuro, paso, banda, relleno):
    alto, ancho = oscuro.shape
    segmentos = []
    for y in range(0, alto + 1, paso):
        franja = oscuro[max(0, y - banda) : min(alto, y + banda + 1), :]
        if franja.size == 0:
            continue
        n = ancho // paso
        fracciones = [franja[:, i * paso : (i + 1) * paso].mean() for i in range(n)]
        segmentos += tramos_a_segmentos([f >= relleno for f in fracciones], y, paso, True)
    for x in range(0, ancho + 1, paso):
        franja = oscuro[:, max(0, x - banda) : min(ancho, x + banda + 1)]
        if franja.size == 0:
            continue
        n = alto // paso
        fracciones = [franja[i * paso : (i + 1) * paso, :].mean() for i in range(n)]
        segmentos += tramos_a_segmentos([f >= relleno for f in fracciones], x, paso, False)
    return segmentos


def modo_rejilla(gris, args):
    oscuro = gris < args.umbral
    paso = max(1, round(args.rejilla / args.subdiv))
    banda = max(2, paso // 8)
    segmentos = [{"c": s, "tipo": "muro"} for s in detectar(oscuro, paso, banda, args.relleno)]
    if oscuro.mean() > 0.5:
        print("AVISO: más de la mitad de la imagen es «oscura»: baja --umbral o el mapa tiene fondo oscuro.")
    parametros = {"modo": "rejilla", "subdiv": args.subdiv, "umbral": args.umbral, "relleno": args.relleno}
    return segmentos, parametros


# ---------------------------------------------------------------- modo centro


def centro_de_muro(oscuro, gris):
    """Píxeles grises con borde oscuro arriba y abajo (a 3-14 px): centro de un muro horizontal."""
    arriba = np.zeros_like(oscuro)
    abajo = np.zeros_like(oscuro)
    for k in range(3, 15):
        arriba[k:] |= oscuro[:-k]
        abajo[:-k] |= oscuro[k:]
    return gris & arriba & abajo


def tramos_de_fila(fila, minimo):
    """Tramos [ini, fin] de una fila, con huecos de hasta 6 px, de al menos `minimo` px."""
    xs = np.flatnonzero(fila)
    if not len(xs):
        return []
    tramos = []
    ini = prev = xs[0]
    for x in xs[1:]:
        if x - prev > 6:
            tramos.append((ini, prev))
            ini = x
        prev = x
    tramos.append((ini, prev))
    return [t for t in tramos if t[1] - t[0] >= minimo]


def agrupar_muros(mascara, minimo):
    """Agrupa los tramos de filas consecutivas en muros horizontales: lista de [pos, ini, fin]."""
    activos, hechos = [], []
    for y in range(mascara.shape[0]):
        nuevos = []
        for t0, t1 in tramos_de_fila(mascara[y], minimo):
            for m in activos:
                if m["ultimo"] >= y - 2 and min(m["fin"], t1) - max(m["ini"], t0) > 0.5 * (t1 - t0):
                    m["ys"].append(y)
                    m["ini"], m["fin"], m["ultimo"] = min(m["ini"], t0), max(m["fin"], t1), y
                    break
            else:
                nuevos.append({"ys": [y], "ini": t0, "fin": t1, "ultimo": y})
        for m in activos:
            (hechos if m["ultimo"] < y - 2 else nuevos).append(m)
        activos = nuevos
    hechos += activos
    return [
        [float(np.mean(m["ys"])), float(m["ini"]), float(m["fin"])]
        for m in hechos
        if len(m["ys"]) >= 4 and m["fin"] - m["ini"] >= minimo
    ]


def unir_esquinas(segs, tol):
    """Lleva cada extremo a la línea del muro perpendicular más cercano que lo cubre (y alarga ese muro si no llega)."""
    for _ in range(2):
        for s in segs:
            for lado in (2, 3):
                cerca = [
                    o
                    for o in segs
                    if o[0] != s[0] and abs(o[1] - s[lado]) <= tol and o[2] - tol <= s[1] <= o[3] + tol
                ]
                if not cerca:
                    continue
                o = min(cerca, key=lambda o: abs(o[1] - s[lado]))
                s[lado] = o[1]
                o[2], o[3] = min(o[2], s[1]), max(o[3], s[1])


def quitar_paralelos(segs):
    """Quita tramos cortos paralelos a menos de 25 px de un muro el doble de largo que los cubre (muebles)."""

    def tapado(s, o):
        return (
            o is not s
            and o[0] == s[0]
            and 0 < abs(o[1] - s[1]) <= 25
            and (o[3] - o[2]) > 2 * (s[3] - s[2])
            and min(s[3], o[3]) - max(s[2], o[2]) > 0.6 * (s[3] - s[2])
        )

    return [s for s in segs if not any(tapado(s, o) for o in segs)]


def siguiente_colineal(s, lista, dist_pos, minimo_ini):
    cands = [t for t in lista if t is not s and abs(t[1] - s[1]) <= dist_pos and t[2] > minimo_ini]
    return min(cands, key=lambda t: t[2]) if cands else None


def muros_en_huecos(segs, im):
    """En los huecos entre muros colineales, los tramos de ≥12 px con contorno y relleno gris son muro no detectado."""

    def gris_entre_bordes(o, pos, x):
        pos = int(round(pos))
        col = im[pos - 14 : pos + 15, x] if o == "h" else im[x, pos - 14 : pos + 15]
        if len(col) < 29:
            return False
        d = col < OSCURO
        return bool(d[0:11].any() and d[18:29].any() and col[11:18].mean() < 215)

    extra = []
    for o in ("h", "v"):
        lista = [s for s in segs if s[0] == o]
        for s in lista:
            t = siguiente_colineal(s, lista, 8, s[3])
            if t is None or t[2] - s[3] > 420:
                continue
            pos = (s[1] + t[1]) / 2
            ini = s[3] + 1
            marcas = [gris_entre_bordes(o, pos, x) for x in range(int(ini), int(t[2]))] + [False]
            inicio = None
            for i, m in enumerate(marcas):
                if m and inicio is None:
                    inicio = i
                elif not m and inicio is not None:
                    if i - inicio >= 12:
                        extra.append([o, pos, ini + inicio, ini + i])
                    inicio = None
    return extra


def puertas_en_huecos(segs, hueco_min, hueco_max):
    """El hueco entero entre dos tramos colineales consecutivos, si mide de hueco_min a hueco_max px."""
    puertas = []
    for o in ("h", "v"):
        lista = [s for s in segs if s[0] == o]
        for s in lista:
            t = siguiente_colineal(s, lista, 10, s[3] - 2)
            if t is not None and hueco_min <= t[2] - s[3] <= hueco_max:
                puertas.append([o, (s[1] + t[1]) / 2, s[3], t[2]])
    return puertas


def modo_centro(gris, args):
    im = gris.astype(int)
    oscuro = im < OSCURO
    relleno = (im > GRIS[0]) & (im < GRIS[1])
    excluido = np.zeros_like(oscuro)
    for caja in filter(None, args.excluir.split(";")):
        x0, y0, x1, y1 = map(int, caja.split(","))
        excluido[y0:y1, x0:x1] = True

    hor = agrupar_muros(centro_de_muro(oscuro, relleno) & ~excluido, args.min)
    ver = agrupar_muros((centro_de_muro(oscuro.T, relleno.T).T & ~excluido).T, args.min)
    print(f"{len(hor)} tramos horizontales y {len(ver)} verticales")

    # segmento: [orientación, posición, inicio, fin]
    segs = [["h", *m] for m in hor] + [["v", *m] for m in ver]
    unir_esquinas(segs, args.tol)
    segs = quitar_paralelos(segs)
    segs += muros_en_huecos(segs, im)
    hueco_min, hueco_max = map(int, args.hueco_puerta.split(","))
    puertas = puertas_en_huecos(segs, hueco_min, hueco_max)

    def coords(o, pos, i, f):
        return [round(v) for v in ([i, pos, f, pos] if o == "h" else [pos, i, pos, f])]

    segmentos = [{"c": coords(*s), "tipo": "muro"} for s in segs]
    segmentos += [{"c": coords(*p), "tipo": "puerta"} for p in puertas]
    print(f"{len(segs)} muros y {len(puertas)} puertas")
    parametros = {"modo": "centro", "min": args.min, "tol": args.tol, "hueco-puerta": args.hueco_puerta}
    return segmentos, parametros


# ----------------------------------------------------------------


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("imagen", type=Path)
    p.add_argument("--rejilla", type=int, required=True, help="píxeles por casilla")
    p.add_argument("--modo", choices=("rejilla", "centro"), default="rejilla")
    p.add_argument("--salida", type=Path)
    g = p.add_argument_group("modo rejilla")
    g.add_argument("--subdiv", type=int, default=2, help="divisiones por casilla (2 = cada media casilla)")
    g.add_argument("--umbral", type=int, default=90, help="gris por debajo del cual un píxel es «muro» (0-255)")
    g.add_argument("--relleno", type=float, default=0.6, help="fracción oscura mínima de un tramo (0-1)")
    g = p.add_argument_group("modo centro")
    g.add_argument("--min", type=int, default=40, help="longitud mínima de un muro (px)")
    g.add_argument("--tol", type=int, default=22, help="distancia máxima para unir esquinas (px)")
    g.add_argument("--hueco-puerta", default="25,200", help="longitud mínima,máxima de un hueco que es puerta (px)")
    g.add_argument("--excluir", default="", help="cajas x0,y0,x1,y1;… donde no buscar muros (mobiliario)")
    args = p.parse_args()

    if not args.imagen.exists():
        print(f"No encuentro la imagen: {args.imagen}")
        return 1
    gris = np.asarray(Image.open(args.imagen).convert("L"), dtype=np.uint8)
    segmentos, parametros = (modo_centro if args.modo == "centro" else modo_rejilla)(gris, args)

    sufijo = "centro" if args.modo == "centro" else "muros"
    salida = args.salida or Path("build/mapas") / f"{args.imagen.stem}-{sufijo}.json"
    salida.parent.mkdir(parents=True, exist_ok=True)
    datos = {
        "imagen": str(args.imagen),
        "ancho": int(gris.shape[1]),
        "alto": int(gris.shape[0]),
        "rejilla": args.rejilla,
        "parametros": parametros,
        "segmentos": segmentos,
    }
    salida.write_text(json.dumps(datos, indent=1), encoding="utf-8")
    print(f"OK {salida}: {len(segmentos)} segmentos")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # tildes en la consola de Windows
    sys.exit(main())
