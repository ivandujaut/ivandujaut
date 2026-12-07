"""Gráficos del caso despegar-cross-selling: el mismo vuelo comprado por SOFIA y por el camino clásico.

Regenerable = auditable. Ningún número está escrito a mano acá:

- g1_mismo_vuelo: las cuatro pantallas entre elegir el vuelo y pagar (Club, tarifa con equipaje,
  asistencia al viajero, pago), por los dos caminos de la app. Lee la codificación propia
  `data/despegar-cross-selling/mismo-vuelo.csv` (qué paso aparece en cada camino, qué captura lo
  muestra, cómo se recorta y el total del pago) y las capturas de la corrida 2
  (`data/despegar-cross-selling/campo/2026-12-06-ios-corrida-2/`). El título cuenta las ofertas de
  cada camino y compara los totales desde el CSV.
- g2_fechas_flexibles: dos capturas del recorrido B que muestran que en la app las fechas flexibles
  vienen con SOFIA y que el buscador clásico invita a prenderla.

Las capturas se recortan para que no quede el nombre, la foto ni el mail de la cuenta.

Emite los dos idiomas: `<nombre>.png` es el castellano y `<nombre>.en.png` el inglés. Las capturas son de la
app en castellano en los dos; cambian los rótulos, el título y el pie.

Estilo de la serie: constantes de `scripts/charts/nubank-seguros-argentina.py` y
`scripts/charts/despegar-home-app.py` (FG #111111, GRAY #8a8a8a, BG #f8f9fa, DejaVu Sans, título bold a la
izquierda, footer de atribución abajo a la izquierda, 1495 x 887 px).

Correr desde la raíz del repo:  python3 scripts/charts/despegar-cross-selling.py
"""

import csv
import textwrap
from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch
from PIL import Image

FG = "#111111"
GRAY = "#8a8a8a"
LIGHT = "#d5d8dc"
BG = "#f8f9fa"
DARK = "#2f74dd"
AMBER = "#c2571a"
CRIT = "#d03b3b"

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "text.color": FG,
    "figure.facecolor": BG,
    "axes.facecolor": BG,
    "svg.fonttype": "none",
})

RAIZ = Path(__file__).resolve().parents[2]
CASO = RAIZ / "data" / "despegar-cross-selling"
CAMPO = CASO / "campo" / "2026-12-06-ios-corrida-2"
OUT = RAIZ / "public" / "projects" / "despegar-cross-selling"
OUT.mkdir(parents=True, exist_ok=True)

FIGSIZE = (14.95, 8.87)
DPI = 100


def footer(fig, texto: str) -> None:
    fig.text(0.02, 0.025, "\n".join(textwrap.wrap(texto, 150)), fontsize=13, color=GRAY,
             ha="left", va="bottom")


def titulo(fig, texto: str, size: float = 23) -> None:
    fig.text(0.02, 0.965, texto, fontsize=size, fontweight="bold", color=FG, ha="left", va="top")


def miles(n: float, lang: str = "es") -> str:
    return f"{n:,.0f}".replace(",", ".") if lang == "es" else f"{n:,.0f}"


def recorte(archivo: str, desde: float, hasta: float) -> Image.Image:
    img = Image.open(CAMPO / archivo).convert("RGB")
    w, h = img.size
    return img.crop((0, int(h * desde), w, int(h * hasta)))


# ---------------------------------------------------------------------------------------------
# g1 · El mismo vuelo por los dos caminos
# ---------------------------------------------------------------------------------------------
with open(CASO / "mismo-vuelo.csv", newline="", encoding="utf-8") as f:
    filas = list(csv.DictReader(f))

pasos = list(dict.fromkeys(r["paso"] for r in filas))
PASO_EN = {"Club": "Club", "Tarifa con equipaje": "Fare with baggage",
           "Asistencia al viajero": "Travel insurance", "Pago": "Payment"}
assert set(pasos) <= set(PASO_EN), "falta traducir un paso del CSV"
COLORES = {"clasico": DARK, "sofia": AMBER}
ROTULOS = {
    "es": {"clasico": "Camino\nclásico\n(SOFIA\napagada)", "sofia": "Por SOFIA\n(la asistente\nde IA)"},
    "en": {"clasico": "Classic\npath\n(SOFIA\noff)", "sofia": "Through\nSOFIA\n(the AI\nassistant)"},
}
NO_APARECE = {"es": "no aparece", "en": "not shown"}
ofertas = {c: sum(1 for r in filas if r["camino"] == c and r["paso"] != "Pago" and r["aparece"] == "si")
           for c in COLORES}
totales = {r["camino"]: int(r["total"]) for r in filas if r["total"]}
assert totales["sofia"] == totales["clasico"], "los totales del pago no coinciden"
total = totales["sofia"]
G1 = {
    "es": {
        "titulo": f"El mismo vuelo, con el mismo total (${miles(total)}): por el camino clásico,\n"
                  f"{ofertas['clasico']} ofertas antes de pagar; por SOFIA, {ofertas['sofia']}",
        "pie": "Capturas propias en la app de Despegar para iPhone, 6 de diciembre de 2026, con sesión iniciada: "
               "Buenos Aires a Río de Janeiro, 3 al 12 de febrero de 2027, 2 personas, el mismo vuelo. Por SOFIA de "
               "21:33 a 21:40; por el camino clásico de 22:02 a 22:11. Recortadas, sin datos de la cuenta. Qué "
               "aparece en cada camino es codificación propia: una ruta, una cuenta, un día. No se pagó.",
    },
    "en": {
        "titulo": f"The same flight, with the same total (ARS {miles(total, 'en')}): on the classic path,\n"
                  f"{ofertas['clasico']} offers before paying; through SOFIA, {ofertas['sofia']}",
        "pie": "My own screenshots in the Despegar iPhone app (in Spanish), December 6, 2026, signed in: Buenos "
               "Aires to Rio de Janeiro, February 3 to 12, 2027, 2 people, the same flight. Through SOFIA from "
               "9:33 to 9:40 pm; on the classic path from 10:02 to 10:11 pm. Cropped, no account data. What "
               "shows on each path is my own coding: one route, one account, one day. Nothing was paid.",
    },
}

for lang, sufijo in (("es", ".png"), ("en", ".en.png")):
    fig = plt.figure(figsize=FIGSIZE, dpi=DPI)
    titulo(fig, G1[lang]["titulo"])

    x0, ancho_rot, ancho, sep = 0.02, 0.15, 0.19, 0.012
    alto, y_fila = 0.29, {"clasico": 0.475, "sofia": 0.165}
    for j, paso in enumerate(pasos):
        x = x0 + ancho_rot + j * (ancho + sep)
        fig.text(x + ancho / 2, 0.79, paso if lang == "es" else PASO_EN[paso], fontsize=15, fontweight="bold",
                 color=FG, ha="center", va="bottom")

    for camino, color in COLORES.items():
        y = y_fila[camino]
        fig.text(x0, y + alto / 2, ROTULOS[lang][camino], fontsize=15.5, fontweight="bold", color=color,
                 ha="left", va="center", linespacing=1.3)
        for j, paso in enumerate(pasos):
            r = next(r for r in filas if r["camino"] == camino and r["paso"] == paso)
            x = x0 + ancho_rot + j * (ancho + sep)
            ax = fig.add_axes([x, y, ancho, alto])
            ax.set_xticks([])
            ax.set_yticks([])
            if r["aparece"] == "si":
                ax.imshow(recorte(r["archivo"], float(r["desde"]), float(r["hasta"])))
                ax.set_anchor("C")
                for lado in ax.spines.values():
                    lado.set_color(color)
                    lado.set_linewidth(2)
            else:
                ax.set_xlim(0, 1)
                ax.set_ylim(0, 1)
                for lado in ax.spines.values():
                    lado.set_visible(False)
                ax.add_patch(FancyBboxPatch((0.03, 0.06), 0.94, 0.88, boxstyle="round,pad=0,rounding_size=0.04",
                                            facecolor="white", edgecolor=LIGHT, linewidth=1.5, linestyle="--"))
                ax.text(0.5, 0.58, "✕", fontsize=30, color=CRIT, ha="center", va="center")
                ax.text(0.5, 0.33, NO_APARECE[lang], fontsize=15, color=GRAY, ha="center", va="center")

    footer(fig, G1[lang]["pie"])
    fig.savefig(OUT / f"g1_mismo_vuelo{sufijo}", facecolor=BG)
    plt.close(fig)

# ---------------------------------------------------------------------------------------------
# g2 · En la app, las fechas flexibles vienen con SOFIA
# ---------------------------------------------------------------------------------------------
CAPTURAS = [("B/01.webp", (0.795, 0.99)), ("B/02.webp", (0.37, 0.99))]
G2 = {
    "es": {
        "titulo": "En la app, buscar con fechas flexibles es buscar con SOFIA: al apagarla,\n"
                  "las fechas vuelven a ser exactas",
        "rotulos": ["1 · Calendario: las fechas flexibles\nse llaman \"Fechas flexibles con SOFIA\"",
                    "2 · Buscador con SOFIA apagada: las fechas\nvuelven a ser exactas y aparece una invitación"],
        "pie": "Capturas propias en la app de Despegar para iPhone, 6 de diciembre de 2026, 10:02 y 10:03 de la "
               "noche, con sesión iniciada, recortadas. Elegir ±1 noche en el calendario prende SOFIA; apagarla "
               "deja las fechas exactas. Una cuenta, un día.",
    },
    "en": {
        "titulo": "In the app, searching with flexible dates means searching with SOFIA:\n"
                  "turn it off and the dates go back to exact",
        "rotulos": ["1 · Calendar: flexible dates are called\n\"Fechas flexibles con SOFIA\" (flexible dates with SOFIA)",
                    "2 · Search with SOFIA off: the dates go back\nto exact, and an invitation to turn it on shows up"],
        "pie": "My own screenshots in the Despegar iPhone app (in Spanish), December 6, 2026, 10:02 and 10:03 pm, "
               "signed in, cropped. Choosing ±1 night in the calendar turns SOFIA on; turning it off leaves exact "
               "dates. One account, one day.",
    },
}
for lang, sufijo in (("es", ".png"), ("en", ".en.png")):
    fig = plt.figure(figsize=FIGSIZE, dpi=DPI)
    titulo(fig, G2[lang]["titulo"])
    ancho = 0.455
    for i, ((archivo, (y0, y1)), rotulo) in enumerate(zip(CAPTURAS, G2[lang]["rotulos"])):
        x = 0.02 + i * (ancho + 0.03)
        ax = fig.add_axes([x, 0.17, ancho, 0.56])
        ax.imshow(recorte(archivo, y0, y1))
        ax.set_anchor("N")
        ax.set_xticks([])
        ax.set_yticks([])
        for lado in ax.spines.values():
            lado.set_color(LIGHT)
        fig.text(x, 0.75, rotulo, fontsize=15, fontweight="bold", color=AMBER, ha="left", va="bottom",
                 linespacing=1.3)
    footer(fig, G2[lang]["pie"])
    fig.savefig(OUT / f"g2_fechas_flexibles{sufijo}", facecolor=BG)
    plt.close(fig)

print("ok", ofertas, total)
