"""
Extrae del PDF original de la aventura las imágenes que usa el módulo y las copia a assets/aventura/.
Esa carpeta NO se versiona (copyright); se regenera con:

    python tools/extraer_recursos.py

Requiere: pip install pymupdf pillow
(pypdf no sirve: las ilustraciones suelen ser de 16 bits con perfil ICC y salen lavadas).

Para saber qué imágenes hay en cada página:
    python -c "import pymupdf; d=pymupdf.open('__MATERIAL__/<pdf>'); [print(i+1, len(p.get_images())) for i,p in enumerate(d)]"
"""
import shutil
import sys
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "__MATERIAL__"
PDF = SRC / "aventura.pdf"  # nombre del PDF original
OUT = ROOT / "assets" / "aventura"

# (página del PDF, índice de imagen en la página) -> ruta de destino relativa a OUT
MAPA = {
    # (1, 0): "portada.png",
    # (12, 0): "retratos/nombre.png",
    # (18, 0): "mapas/gm/planta-baja.png",
}

# Ficheros sueltos que vienen con la aventura (mapas en alta resolución…) -> ruta relativa a OUT
COPIAS = {
    # "Mapa_Sin_Rejilla.png": "mapas/sin-rejilla.png",
}

# Fondos de escena recortados de un mapa grande (opcional), alineados a la rejilla y con un margen exterior de
# MARGEN casillas. Las coordenadas de muros, notas y regiones de las escenas dependen de estos valores: una vez
# creadas las escenas, NO los cambies.
REJILLA = 70
MARGEN = 0
MAPA_ESCENAS = "mapas/sin-rejilla.png"
ESCENAS = {
    # "planta-baja": (x0, y0, x1, y1),
}


def main() -> int:
    if not PDF.exists():
        print(f"No encuentro el PDF: {PDF}")
        return 1
    doc = pymupdf.open(PDF)
    for (page, idx), rel in MAPA.items():
        images = doc[page - 1].get_images(full=True)
        if idx >= len(images):
            print(f"AVISO: La página {page} no tiene imagen {idx}")
            continue
        xref, smask = images[idx][0], images[idx][1]
        pix = pymupdf.Pixmap(doc, xref)
        if smask:  # transparencia: combinar la máscara como canal alfa
            pix = pymupdf.Pixmap(pix, pymupdf.Pixmap(doc, smask))
        if pix.colorspace and pix.colorspace.n not in (1, 3):  # CMYK u otros -> RGB
            pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
        dest = OUT / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        pix.save(dest)
        print(f"OK {rel}")
    for name, rel in COPIAS.items():
        dest = OUT / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(SRC / name, dest)
        print(f"OK {rel}")
    if ESCENAS:
        fondos_de_escena()
    return 0


def fondos_de_escena():
    from PIL import Image

    mapa = Image.open(OUT / MAPA_ESCENAS).convert("RGB")
    m = REJILLA * MARGEN
    for nombre, (x0, y0, x1, y1) in ESCENAS.items():
        recorte = mapa.crop((x0, y0, x1, y1))
        fondo = Image.new("RGB", (x1 - x0 + 2 * m, y1 - y0 + 2 * m), "white")
        fondo.paste(recorte, (m, m))
        dest = OUT / "escenas" / f"{nombre}.webp"
        dest.parent.mkdir(parents=True, exist_ok=True)
        fondo.save(dest, quality=90)
        print(f"OK escenas/{nombre}.webp ({fondo.size[0]}×{fondo.size[1]})")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # tildes en la consola de Windows
    sys.exit(main())
