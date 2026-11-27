"""
Hoja de contactos de tokens candidatos para una criatura genérica (para enseñarlos al usuario antes de elegir):

    python tools/hoja_tokens.py <patrón> [<patrón>…] [--carpeta <dir>] [--salida build/tokens/<nombre>.png]

Los patrones son globs sobre los nombres de fichero (p. ej. "skeleton_*" "undead_*"). Cada token sale numerado
con su nombre. La carpeta por defecto es la colección de tokens de Shadowdark de Jorge (variable de entorno
TOKENS_DIR para cambiarla). Son material de terceros: se copian a assets/tokens/ (fuera de git) solo los elegidos.

Requiere: pip install -r tools/requirements.txt
"""
import argparse
import os
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

CARPETA = Path(os.environ.get("TOKENS_DIR", r"C:\Users\tyrae\Desktop\Rol\Shadowdark\tokens"))
LADO = 220
COLUMNAS = 4


def fuente(tam):
    for nombre in ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(nombre, tam)
        except OSError:
            continue
    return ImageFont.load_default()


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("patrones", nargs="+")
    p.add_argument("--carpeta", type=Path, default=CARPETA)
    p.add_argument("--salida", type=Path)
    args = p.parse_args()

    if not args.carpeta.exists():
        print(f"No encuentro la carpeta de tokens: {args.carpeta}")
        return 1
    ficheros = sorted(
        {f for patron in args.patrones for f in args.carpeta.rglob(patron) if f.suffix.lower() in (".png", ".webp", ".jpg")},
        key=lambda f: f.name,
    )
    if not ficheros:
        print(f"Ningún token coincide con {args.patrones} en {args.carpeta}")
        return 1
    filas = (len(ficheros) + COLUMNAS - 1) // COLUMNAS
    hoja = Image.new("RGB", (COLUMNAS * LADO, filas * (LADO + 26)), (40, 40, 40))
    d = ImageDraw.Draw(hoja)
    f = fuente(15)
    for i, fichero in enumerate(ficheros):
        im = Image.open(fichero).convert("RGBA")
        im.thumbnail((LADO - 10, LADO - 10))
        x, y = (i % COLUMNAS) * LADO, (i // COLUMNAS) * (LADO + 26)
        fondo = Image.new("RGBA", (LADO, LADO), (70, 70, 70, 255))
        fondo.alpha_composite(im, ((LADO - im.width) // 2, (LADO - im.height) // 2))
        hoja.paste(fondo.convert("RGB"), (x, y))
        d.text((x + 6, y + LADO + 3), f"{i + 1}. {fichero.stem}", fill=(255, 255, 255), font=f)
    salida = args.salida or Path("build/tokens") / f"{args.patrones[0].strip('*_')}.png"
    salida.parent.mkdir(parents=True, exist_ok=True)
    hoja.save(salida)
    print(f"OK {salida}")
    for i, fichero in enumerate(ficheros, start=1):
        print(f"  {i}. {fichero.relative_to(args.carpeta)}")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # tildes en la consola de Windows
    sys.exit(main())
