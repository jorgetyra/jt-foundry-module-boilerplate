"""
Detecta muros en la imagen de un mapa (sin .dd2vtt) y los guarda como segmentos en píxeles de la imagen:

    python tools/mapas/detectar_muros.py <imagen> --rejilla 70 [--subdiv 2] [--umbral 90] [--relleno 0.6]
                                         [--salida build/mapas/<nombre>-muros.json]

Después: npm run -s escena -- muros <clave> <json>   y revisión con tools/mapas/vista.py.

Cómo funciona: los mapas de mazmorra suelen dibujar los muros oscuros y alineados con la rejilla. Se recorre cada
línea de la rejilla (o de la subrejilla, con --subdiv 2 cada media casilla) y, tramo a tramo, se mide qué fracción
de una franja estrecha alrededor de la línea es oscura (más oscura que --umbral, de 0 a 255). Los tramos que
superan --relleno se unen en segmentos. NO detecta muros diagonales ni curvos, puertas, ventanas ni muros claros:
eso se corrige en la revisión. Es un punto de partida, no un resultado final.

Requiere: pip install -r tools/requirements.txt
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image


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


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("imagen", type=Path)
    p.add_argument("--rejilla", type=int, required=True, help="píxeles por casilla")
    p.add_argument("--subdiv", type=int, default=2, help="divisiones por casilla (2 = cada media casilla)")
    p.add_argument("--umbral", type=int, default=90, help="gris por debajo del cual un píxel es «muro» (0-255)")
    p.add_argument("--relleno", type=float, default=0.6, help="fracción oscura mínima de un tramo (0-1)")
    p.add_argument("--salida", type=Path)
    args = p.parse_args()

    if not args.imagen.exists():
        print(f"No encuentro la imagen: {args.imagen}")
        return 1
    gris = np.asarray(Image.open(args.imagen).convert("L"), dtype=np.uint8)
    oscuro = gris < args.umbral
    paso = max(1, round(args.rejilla / args.subdiv))
    banda = max(2, paso // 8)
    segmentos = detectar(oscuro, paso, banda, args.relleno)

    salida = args.salida or Path("build/mapas") / f"{args.imagen.stem}-muros.json"
    salida.parent.mkdir(parents=True, exist_ok=True)
    datos = {
        "imagen": str(args.imagen),
        "ancho": int(gris.shape[1]),
        "alto": int(gris.shape[0]),
        "rejilla": args.rejilla,
        "parametros": {"subdiv": args.subdiv, "umbral": args.umbral, "relleno": args.relleno},
        "segmentos": [{"c": s, "tipo": "muro"} for s in segmentos],
    }
    salida.write_text(json.dumps(datos, indent=1), encoding="utf-8")
    print(f"OK {salida}: {len(segmentos)} segmentos (oscuro: {oscuro.mean():.1%} de la imagen)")
    if oscuro.mean() > 0.5:
        print("AVISO: más de la mitad de la imagen es «oscura»: baja --umbral o el mapa tiene fondo oscuro.")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # tildes en la consola de Windows
    sys.exit(main())
