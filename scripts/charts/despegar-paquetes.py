"""Gráficos del caso despegar-paquetes: el paquete contra el mismo vuelo y el mismo hotel comprados sueltos.

Regenerable = auditable. Ningún número está escrito a mano acá:

Emite los dos idiomas: `<nombre>.png` es el castellano y `<nombre>.en.png` el inglés.

- g1_paquete_vs_partes: por ruta, cuánto más barato (o más caro) salió el paquete que el mismo vuelo más el
  mismo hotel sueltos, antes del descuento por medio de pago (la base comparable). Los montos salen de
  `PAGOS` en `scripts/analysis/despegar-paquetes.py`, que los copia del "Detalle del pago" de cada captura
  y verifica que los renglones sumen el total. A la derecha, el renglón "Ahorro paquete" que mostraba el
  pago del paquete.
- g2_camino_del_vuelo: qué apareció de paquete u hotel en cada paso de la compra del vuelo solo, por ruta.
  Lee la codificación propia `data/despegar-paquetes/camino-vuelo.csv` (de las capturas y del texto de cada
  pantalla del campo del 2026-12-07).

Estilo de la serie: constantes de `scripts/charts/despegar-cross-selling.py` (FG #111111, GRAY #8a8a8a,
BG #f8f9fa, DejaVu Sans, título bold a la izquierda, footer de atribución abajo a la izquierda, 1495 x 887 px).

Correr desde la raíz del repo:  python3 scripts/charts/despegar-paquetes.py
"""

import csv
import importlib.util
import textwrap
from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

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
CASO = RAIZ / "data" / "despegar-paquetes"
OUT = RAIZ / "public" / "projects" / "despegar-paquetes"
OUT.mkdir(parents=True, exist_ok=True)

FIGSIZE = (14.95, 8.87)
DPI = 100

spec = importlib.util.spec_from_file_location("analisis", RAIZ / "scripts" / "analysis" / "despegar-paquetes.py")
analisis = importlib.util.module_from_spec(spec)
spec.loader.exec_module(analisis)
PAGOS = analisis.PAGOS

NOMBRES = {
    "es": {"R1": "Río de Janeiro", "R2": "Florianópolis", "R3": "Punta Cana, todo incluido", "R4": "Bariloche"},
    "en": {"R1": "Rio de Janeiro", "R2": "Florianópolis", "R3": "Punta Cana, all inclusive", "R4": "Bariloche"},
}

# Traducción de las celdas codificadas como "generico" en camino-vuelo.csv (las demás dicen "sin paquete con precio").
CELDAS_EN = {
    ("R3 Punta Cana", "Resultados"): 'paid ad "take advantage of our packages", no price',
    ("R4 Bariloche", "Tarifa"): 'the cart: "add your stay to the trip", no price',
}
PASOS = {"es": ["Resultados", "Tarifa", "Asistencia", "Pago"], "en": ["Results", "Fare", "Insurance", "Payment"]}


def footer(fig, texto: str) -> None:
    fig.text(0.02, 0.025, "\n".join(textwrap.wrap(texto, 150)), fontsize=13, color=GRAY,
             ha="left", va="bottom")


def titulo(fig, texto: str, size: float = 23) -> None:
    fig.text(0.02, 0.965, texto, fontsize=size, fontweight="bold", color=FG, ha="left", va="top")


def subtitulo(fig, texto: str) -> None:
    fig.text(0.02, 0.895, texto, fontsize=15, color=GRAY, ha="left", va="top")


def miles(n: float, lang: str = "es") -> str:
    return f"{n:,.0f}".replace(",", ".") if lang == "es" else f"{n:,.0f}"


def pct(x: float, lang: str = "es") -> str:
    s = f"{x:.1f}"
    return (s.replace(".", ",") if lang == "es" else s) + "%"


def monto(moneda: str, n: float, lang: str = "es") -> str:
    if moneda == "USD":
        return ("US$" if lang == "es" else "USD ") + miles(abs(n), lang)
    return ("$" if lang == "es" else "ARS ") + miles(abs(n), lang)


# ---------------------------------------------------------------------------------------------
# g1 · Paquete contra partes, base B (antes del descuento por medio de pago)
# ---------------------------------------------------------------------------------------------
filas = []
for ruta, d in PAGOS.items():
    PB, VB, HB = (d[k]["total"] + analisis.medio(d[k]) for k in "PVH")
    partes = VB + HB
    dif = partes - PB
    filas.append({
        "ruta": ruta, "moneda": d["moneda"], "dif": dif, "pct": 100 * dif / partes,
        "rotulo": -d["P"]["renglones"].get("ahorro_paquete", 0),
    })

mas_baratas = [f for f in filas if f["dif"] > 0]
mas_caras = [f for f in filas if f["dif"] < 0]
lo, hi = min(f["pct"] for f in mas_baratas), max(f["pct"] for f in mas_baratas)
cara = mas_caras[0]["ruta"]

G1 = {
    "es": {
        "titulo": f"En {len(mas_baratas)} de {len(filas)} rutas el paquete salió más barato, por {pct(lo)} a {pct(hi)}; "
                  f"en {NOMBRES['es'][cara]}, más caro",
        "sub": "Paquete contra el mismo vuelo y el mismo hotel cotizados sueltos en Despegar, el mismo día. "
               "Dos adultos, 3 al 10 de febrero de 2027.",
        "barato": "más barato", "caro": "más caro", "dos": "para dos", "no": "no aparece",
        "eje_mas": "paquete más barato →", "eje_menos": "← paquete más caro",
        "rotulo": "El pago del paquete decía\n\"Ahorro paquete\"",
        "pie": "Campo propio en despegar.com.ar, 7 de diciembre de 2026, sin iniciar sesión, hasta la pantalla de pago. "
               "Diferencia: (vuelo + hotel sueltos) menos paquete, sobre vuelo + hotel, antes del descuento por medio de "
               "pago que el sitio trae marcado. Río, Florianópolis y Punta Cana en dólares (el pago se muestra así); "
               "Bariloche en pesos. Elaboración propia; cuentas en scripts/analysis/despegar-paquetes.py.",
    },
    "en": {
        "titulo": f"The package was cheaper on {len(mas_baratas)} of {len(filas)} routes, by {pct(lo, 'en')} to "
                  f"{pct(hi, 'en')}; in {NOMBRES['en'][cara]}, it cost more",
        "sub": "Package against the same flight and the same hotel priced separately on Despegar, the same day. "
               "Two adults, February 3 to 10, 2027.",
        "barato": "cheaper", "caro": "more expensive", "dos": "for two", "no": "not shown",
        "eje_mas": "package cheaper →", "eje_menos": "← package more expensive",
        "rotulo": "The package checkout said\n\"Ahorro paquete\" (package saving)",
        "pie": "My own field test on despegar.com.ar, December 7, 2026, not signed in, up to the payment screen. "
               "Difference: (flight + hotel separately) minus package, over flight + hotel, before the payment-method "
               "discount the site selects by default. Rio, Florianópolis and Punta Cana in US dollars (the checkout shows "
               "them that way); Bariloche in Argentine pesos. My own calculation; scripts/analysis/despegar-paquetes.py.",
    },
}

for lang, sufijo in (("es", ".png"), ("en", ".en.png")):
    T = G1[lang]
    fig = plt.figure(figsize=FIGSIZE, dpi=DPI)
    titulo(fig, T["titulo"], size=21)
    subtitulo(fig, T["sub"])

    ax = fig.add_axes([0.25, 0.2, 0.47, 0.56])
    ys = list(range(len(filas)))[::-1]
    for y, f in zip(ys, filas):
        color = DARK if f["dif"] > 0 else CRIT
        ax.barh(y, f["pct"], height=0.55, color=color)
        lado = T["barato"] if f["dif"] > 0 else T["caro"]
        txt = f"{pct(abs(f['pct']), lang)} {lado}\n{monto(f['moneda'], f['dif'], lang)} {T['dos']}"
        if f["dif"] > 0:
            ax.text(f["pct"] + 0.15, y, txt, va="center", ha="left", fontsize=14, color=FG)
        else:
            ax.text(f["pct"] - 0.15, y, txt, va="center", ha="right", fontsize=14, color=CRIT)
        fig.text(0.02, 0.2 + 0.56 * (y + 0.5) / len(filas), NOMBRES[lang][f["ruta"]], fontsize=16,
                 fontweight="bold", va="center", ha="left")
        rot = monto("USD", f["rotulo"], lang) if f["rotulo"] else T["no"]
        fig.text(0.86, 0.2 + 0.56 * (y + 0.5) / len(filas), rot, fontsize=16, va="center", ha="center",
                 color=AMBER if f["rotulo"] else GRAY)

    ax.axvline(0, color=FG, lw=1.2)
    ax.set_xlim(-10.5, 6)
    ax.set_ylim(-0.6, len(filas) - 0.4)
    ax.set_yticks([])
    ax.set_xticks([])
    for s in ax.spines.values():
        s.set_visible(False)
    ax.text(0.15, len(filas) - 0.45, T["eje_mas"], fontsize=12, color=GRAY, ha="left", va="bottom")
    ax.text(-0.15, len(filas) - 0.45, T["eje_menos"], fontsize=12, color=GRAY, ha="right", va="bottom")
    fig.text(0.86, 0.775, T["rotulo"], fontsize=13, color=GRAY, ha="center", va="bottom")

    footer(fig, T["pie"])
    fig.savefig(OUT / f"g1_paquete_vs_partes{sufijo}", dpi=DPI)
    plt.close(fig)

# ---------------------------------------------------------------------------------------------
# g2 · Qué ofrece cada paso de la compra del vuelo solo
# ---------------------------------------------------------------------------------------------
with open(CASO / "camino-vuelo.csv", newline="", encoding="utf-8") as fh:
    cod = list(csv.DictReader(fh))

rutas = list(dict.fromkeys(c["ruta"] for c in cod))
celda = {(c["ruta"], c["paso"]): c for c in cod}
con_precio = sum(1 for c in cod if c["codigo"] == "paquete_con_precio")
genericos = sum(1 for c in cod if c["codigo"] == "generico")
assert all((c["ruta"], c["paso"]) in CELDAS_EN for c in cod if c["codigo"] == "generico"), "falta traducir una celda"

G2 = {
    "es": {
        "titulo": ("Comprando sólo el vuelo, el paquete con su precio no apareció en ningún paso"
                   if con_precio == 0 else
                   f"Comprando sólo el vuelo, el paquete con su precio apareció en {con_precio} de {len(cod)} pasos"),
        "sub": f"Recorrí {len(cod)} pasos en cuatro rutas, de los resultados al pago. "
               f"Lo más cercano fueron {genericos} menciones sin precio.",
        "nada": "sin paquete con precio",
        "pie": "Campo propio en despegar.com.ar, 7 de diciembre de 2026, sin iniciar sesión. Codificación propia de las "
               "capturas y del texto de cada pantalla (data/despegar-paquetes/camino-vuelo.csv). En Bariloche, el paso "
               "de tarifa lleva al carrito; en Punta Cana, el aviso lleva el logo de República Dominicana. "
               "El pago de Río, Florianópolis y Punta Cana ofrecía un cupón de hasta 30% en productos seleccionados.",
    },
    "en": {
        "titulo": ("Buying only the flight, the package with its price did not appear at any step"
                   if con_precio == 0 else
                   f"Buying only the flight, the package with its price appeared at {con_precio} of {len(cod)} steps"),
        "sub": f"I went through {len(cod)} steps on four routes, from the results to the payment. "
               f"The closest things were {genericos} mentions with no price.",
        "nada": "no package with a price",
        "pie": "My own field test on despegar.com.ar, December 7, 2026, not signed in. My own coding of the screenshots "
               "and of the text on each screen (data/despegar-paquetes/camino-vuelo.csv). In Bariloche, the fare step "
               "leads to the cart; in Punta Cana, the ad carries the Dominican Republic logo. The checkout in Rio, "
               "Florianópolis and Punta Cana offered a coupon of up to 30% off selected products. Site texts translated.",
    },
}

for lang, sufijo in (("es", ".png"), ("en", ".en.png")):
    T = G2[lang]
    fig = plt.figure(figsize=FIGSIZE, dpi=DPI)
    titulo(fig, T["titulo"], size=21)
    subtitulo(fig, T["sub"])

    x0, y0, w, h = 0.25, 0.17, 0.73, 0.64
    cw, rh = w / len(PASOS["es"]), h / len(rutas)
    for j, p in enumerate(PASOS[lang]):
        fig.text(x0 + cw * (j + 0.5), y0 + h + 0.02, p, fontsize=16, fontweight="bold", ha="center", va="bottom")
    for i, r in enumerate(rutas):
        yc = y0 + h - rh * (i + 0.5)
        fig.text(0.02, yc, NOMBRES[lang][r.split()[0]], fontsize=15, fontweight="bold", va="center", ha="left")
        for j, p in enumerate(PASOS["es"]):
            c = celda[(r, p)]
            gen = c["codigo"] == "generico"
            box = FancyBboxPatch((x0 + cw * j + 0.006, y0 + h - rh * (i + 1) + 0.008), cw - 0.012, rh - 0.016,
                                 boxstyle="round,pad=0,rounding_size=0.008", transform=fig.transFigure,
                                 facecolor="#fbe9dd" if gen else "#eceef0", edgecolor=AMBER if gen else LIGHT, lw=1.2)
            fig.add_artist(box)
            if gen:
                t = c["texto"] if lang == "es" else CELDAS_EN[(r, p)]
            else:
                t = T["nada"]
            fig.text(x0 + cw * (j + 0.5), yc, "\n".join(textwrap.wrap(t, 24)), fontsize=12.5,
                     color=AMBER if gen else GRAY, ha="center", va="center")

    footer(fig, T["pie"])
    fig.savefig(OUT / f"g2_camino_del_vuelo{sufijo}", dpi=DPI)
    plt.close(fig)

print("ok:", sorted(p.name for p in OUT.glob("*.png")))
