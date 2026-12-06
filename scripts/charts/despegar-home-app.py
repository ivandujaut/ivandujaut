"""Gráficos del caso despegar-home-app: el circuito de regreso de la app de Despegar.

Regenerable = auditable. Ningún número está escrito a mano acá:

- g1_circuito: los seis pasos del circuito de regreso (búsqueda sin compra, alerta, permiso,
  aviso, vuelta, compra) y en qué estado los vi en mi prueba
  (`data/despegar-home-app/circuito.csv`, codificación propia de las capturas C1 a C29).
- g2_capturas: cuatro capturas propias, recortadas sin la barra de estado
  (`data/despegar-home-app/campo/`), en el orden en que se corta el circuito.
- g3_aperturas: mi cuenta de aperturas por cada tanda de avisos a 10.000 alertas, con los
  benchmarks de Airship 2025; las constantes y la fórmula se importan de
  `scripts/analysis/despegar-home-app.py`, que es la única copia.

Estilo de la serie: fondo claro, título bold a la izquierda, ejes grises, footer de
atribución abajo a la izquierda (constantes de `scripts/charts/pasajes-chatgpt.py`).
Emite los dos idiomas: `<nombre>.png` es el castellano y `<nombre>.en.png` el inglés. Las capturas
de g2 son de la app en castellano en los dos idiomas; cambian los rótulos, el título y el pie.

Correr desde la raíz del repo:  python3 scripts/charts/despegar-home-app.py
"""

import csv
import math
import importlib.util
import textwrap
from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch
from PIL import Image

FG = "#111111"
GRAY = "#8a8a8a"
LIGHT = "#d5d8dc"
BG = "#f8f9fa"
DARK = "#2f74dd"
AMBER = "#c2571a"

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "text.color": FG,
    "axes.labelcolor": FG,
    "xtick.color": FG,
    "ytick.color": FG,
    "figure.facecolor": BG,
    "axes.facecolor": BG,
    "svg.fonttype": "none",
})

RAIZ = Path(__file__).resolve().parents[2]
CASO = RAIZ / "data" / "despegar-home-app"
OUT = RAIZ / "public" / "projects" / "despegar-home-app"
OUT.mkdir(parents=True, exist_ok=True)

FIGSIZE = (14.95, 8.87)
DPI = 100


def footer(fig, texto: str) -> None:
    fig.text(0.02, 0.025, "\n".join(textwrap.wrap(texto, 150)), fontsize=13, color=GRAY,
             ha="left", va="bottom")


def titulo(fig, texto: str, size: float = 24) -> None:
    fig.text(0.02, 0.965, texto, fontsize=size, fontweight="bold", color=FG, ha="left", va="top")


def miles(n: float) -> str:
    return f"{n:,.0f}".replace(",", ".")


# ---------------------------------------------------------------------------------------------
# g1 · El circuito de regreso, paso por paso
# ---------------------------------------------------------------------------------------------
# Estado de cada pieza y de cada conexión. Colores de estado de la paleta de dataviz (fijos, nunca
# reusados para series): siempre con ícono y rótulo, nunca el color solo. El texto va en tinta.
GOOD, WARN, CRIT = "#0ca30c", "#fab219", "#d03b3b"
SURF, INK2, LINE = "#fcfcfb", "#52514e", "#c9c8c2"
ESTADO = {  # estado -> (color del distintivo, ícono, color del ícono)
    "hecho": (GOOD, "✓", "white"),
    "con fricción": (WARN, "!", FG),
    "desconectado": (CRIT, "✕", "white"),
    "sin dato": ("#a3a29c", "?", "white"),
}
ETIQUETA = {
    "es": {"hecho": "Funciona", "con fricción": "Funciona, con fricción", "desconectado": "No se conecta",
           "sin dato": "Sin dato desde afuera"},
    "en": {"hecho": "Works", "con fricción": "Works, with friction", "desconectado": "Not connected",
           "sin dato": "No data from outside"},
}
# Traducción de las columnas de texto de circuito.csv, por número de paso. El estado sale del CSV.
PASOS_EN = {
    "1": ("Search without a purchase", "\"Continúa tu búsqueda\" (continue your search) at the top of the home, signed in or not"),
    "2": ("Alert created", "SOFIA asks for a price cap and, after signing in, I had to ask again; the Mi Cuenta form starts empty"),
    "3": ("Visible permission", "Asked with a reason in the welcome screens; not asked when creating the alert, on either path"),
    "4": ("Notification seen", "Quiet permission: Notification Center only; 4 promotions arrived, none from the alert"),
    "5": ("Return with context", "The search card has no price and the alert is not on the home"),
    "6": ("Purchase", "Cannot be seen from outside: it is what the experiment measures"),
}

with (CASO / "circuito.csv").open(encoding="utf-8") as f:
    pasos = list(csv.DictReader(f))
desconocidos = {p["estado"] for p in pasos} - set(ESTADO)
assert not desconocidos, f"estados sin estilo: {desconocidos}"
assert set(PASOS_EN) == {p["paso"] for p in pasos}, "falta traducir un paso de circuito.csv"
# Una conexión es la flecha entre un paso y el siguiente; toma el estado del paso al que llega.
conexiones = [pasos[i + 1]["estado"] for i in range(len(pasos) - 1)]
cortadas = sum(c == "desconectado" for c in conexiones)

G1 = {
    "es": {
        "titulo": "Las piezas para traer de vuelta a quien buscó ya están.\n"
                  f"En mi prueba, {cortadas} de las {len(conexiones)} conexiones entre ellas se cortan",
        "conexion": {"ok": "", "cortada": "se corta", "sin dato": "?"},
        "pie": "Relevamiento propio en un iPhone: app recién reinstalada el 2 de diciembre de 2026 (rechacé las "
               "notificaciones y el inicio de sesión en la bienvenida) y segunda prueba con sesión el 5 y 6 de "
               "diciembre. Una sola cuenta: no describe a todos los usuarios ni a Android. El estado de cada paso es "
               "mi lectura de las capturas, no una medición sobre usuarios.",
    },
    "en": {
        "titulo": "The parts that bring back people who searched are already built.\n"
                  f"In my test, {cortadas} of the {len(conexiones)} connections between them break",
        "conexion": {"ok": "", "cortada": "breaks", "sin dato": "?"},
        "pie": "My own test on an iPhone: app reinstalled on December 2, 2026 (I declined notifications and "
               "sign-in on the welcome screens) and a second test, signed in, on December 5 and 6. One account "
               "only: it does not describe all users or Android. Each step's status is my reading of the "
               "screenshots, not a measurement on users.",
    },
}


# Forma: un anillo, como los "growth loops" de Reforge (nodos numerados alrededor, rótulos afuera). Los
# nodos son los pasos (círculo de estado con ícono); los arcos, las conexiones: llenos donde un paso lleva
# al siguiente, cortados con una cruz donde se rompen, punteados donde no se ve desde afuera. Un arco claro
# cierra el circuito: quien compra vuelve a buscar.
CIERRE = {"es": "La línea punteada clara cierra el circuito: quien compra vuelve a buscar.",
          "en": "The light dotted line closes the loop: people who buy search again."}
CENTRO = {"es": "conexiones\nse cortan", "en": "connections\nbreak"}
ANGULOS = [120, 60, 0, -60, -120, -180]  # sentido horario, desde arriba a la izquierda
RADIO, HUECO = 1.12, 12  # radio del anillo y grados libres alrededor de cada nodo


def _pt(a, r=RADIO):
    return r * math.cos(math.radians(a)), r * math.sin(math.radians(a))


def _arco(ax, a0, a1, **kw):
    pts = [_pt(a0 + (a1 - a0) * t / 50) for t in range(51)]
    ax.plot(*zip(*pts), **kw)
    return pts


def _punta(ax, pts, color, escala=26, z=3):
    ax.add_patch(FancyArrowPatch(pts[-3], pts[-1], arrowstyle="-|>", mutation_scale=escala, color=color,
                                 linewidth=0, zorder=z))


assert len(pasos) == len(ANGULOS), "el anillo está pensado para seis pasos"
for lang, sufijo in (("es", ".png"), ("en", ".en.png")):
    fig = plt.figure(figsize=FIGSIZE, dpi=DPI, facecolor=SURF)
    ax = fig.add_axes([0.0, 0.11, 1.0, 0.76])
    ax.set_xlim(-3.7, 3.7)
    ax.set_ylim(-1.62, 1.62)
    ax.set_aspect("equal")
    ax.axis("off")
    ax.add_patch(Circle((0, 0), RADIO * 0.72, facecolor="#f3f2ee", edgecolor="none", zorder=0))
    n = len(pasos)
    for i in range(n):
        a0 = ANGULOS[i] - HUECO
        a1 = (ANGULOS[i + 1] if i < n - 1 else ANGULOS[0] - 360) + HUECO
        estado = conexiones[i] if i < n - 1 else "cierre"
        if estado in ("hecho", "con fricción"):
            _punta(ax, _arco(ax, a0, a1, color=INK2, lw=5, solid_capstyle="round", zorder=2), INK2)
        elif estado == "desconectado":
            am = (a0 + a1) / 2
            _arco(ax, a0, am + 8, color=CRIT, lw=5, solid_capstyle="round", zorder=2)
            _punta(ax, _arco(ax, am - 8, a1, color=CRIT, lw=5, solid_capstyle="round", zorder=2), CRIT)
            x, y = _pt(am)
            ax.add_patch(Circle((x, y), 0.09, facecolor=SURF, edgecolor=CRIT, linewidth=2.5, zorder=4))
            ax.text(x, y - 0.005, "✕", ha="center", va="center", color=CRIT, fontsize=15, fontweight="bold", zorder=5)
        elif estado == "sin dato":
            _punta(ax, _arco(ax, a0, a1, color="#a3a29c", lw=3.5, linestyle=(0, (2, 2.5)), zorder=2), "#a3a29c", 22)
        else:
            _punta(ax, _arco(ax, a0, a1, color="#d9d8d2", lw=3, linestyle=(0, (2, 2.5)), zorder=1), "#d9d8d2", 20, 1)
    for i, p in enumerate(pasos):
        color, icono, tinta = ESTADO[p["estado"]]
        pieza, que_se_vio = (p["pieza"], p["que_se_vio"]) if lang == "es" else PASOS_EN[p["paso"]]
        x, y = _pt(ANGULOS[i])
        ax.add_patch(Circle((x, y), 0.16, facecolor=color, edgecolor=SURF, linewidth=4, zorder=6))
        ax.text(x, y - 0.01, icono, ha="center", va="center", color=tinta, fontsize=21, fontweight="bold", zorder=7)
        cos = math.cos(math.radians(ANGULOS[i]))
        ha = "left" if cos > 0.1 else "right" if cos < -0.1 else "center"
        lx, ly = _pt(ANGULOS[i], RADIO + 0.34)
        if ANGULOS[i] in (0, -180):
            ly = y
        ax.text(lx, ly + 0.17, f"{p['paso']} · {pieza}", ha=ha, va="bottom", fontsize=16.5, fontweight="bold", color=FG)
        ax.text(lx, ly + 0.12, ETIQUETA[lang][p["estado"]], ha=ha, va="top", fontsize=12.5, fontweight="bold", color=INK2)
        ax.text(lx, ly - 0.03, "\n".join(textwrap.wrap(que_se_vio, 34)), ha=ha, va="top", fontsize=11.5,
                color=INK2, linespacing=1.3)
    ax.text(0, 0.14, f"{cortadas} / {len(conexiones)}", ha="center", va="center", fontsize=50, fontweight="bold",
            color=CRIT, zorder=3)
    ax.text(0, -0.24, CENTRO[lang], ha="center", va="center", fontsize=15.5, color=FG, linespacing=1.2, zorder=3)
    titulo(fig, G1[lang]["titulo"], size=22.5)
    footer(fig, G1[lang]["pie"] + " " + CIERRE[lang])
    fig.savefig(OUT / f"g1_circuito{sufijo}", facecolor=SURF)
    plt.close(fig)

# ---------------------------------------------------------------------------------------------
# g2 · Cuatro capturas, en el orden en que se corta el circuito
# ---------------------------------------------------------------------------------------------
AUD = CASO / "campo" / "2026-12-02-ios-auditoria"
K1 = CASO / "campo" / "2026-12-05-ios-k1"
# (archivo, recorte en fracción de alto (desde, hasta), título del panel por idioma). El recorte saca
# la barra de estado y deja la parte de la pantalla que se comenta.
CAPTURAS = [
    (AUD / "02-onboarding-2-pedido-notificaciones.png", (0.11, 0.54),
     {"es": "1 · Bienvenida, 2-dic:\npide los avisos con motivo",
      "en": "1 · Welcome, Dec 2:\nasks for notifications with a reason"}),
    (K1 / "25-alerta-creada-sin-pedir-permiso.webp", (0.07, 0.99),
     {"es": "2 · Alerta creada, 6-dic:\n\"¡Listo!\", sin pedir el permiso",
      "en": "2 · Alert created, Dec 6:\n\"Done!\", no permission asked"}),
    (K1 / "05-ajustes-despegar-solo-centro-de-notificaciones.webp", (0.07, 0.62),
     {"es": "3 · Ajustes de iOS:\nsólo Centro de notificaciones",
      "en": "3 · iOS settings:\nNotification Center only"}),
    (K1 / "06-centro-de-notificaciones-4-avisos-jueves.webp", (0.57, 0.83),
     {"es": "4 · Lo que llegó: 4 avisos\nsin texto visible",
      "en": "4 · What arrived: 4 notifications\nwith no visible text"}),
]
G2 = {
    "es": {
        "titulo": "En mi prueba, la bienvenida prometía avisar si bajaba el precio; la alerta\n"
                  "se creó sin pedir el permiso, y lo que llegó fueron promociones, en silencio",
        "pie": "Capturas propias en un iPhone, recortadas: bienvenida del 2 de diciembre de 2026 y alerta, ajustes y "
               "Centro de notificaciones del 5 y 6 de diciembre. Los cuatro avisos del panel 4 son del 2 y 3 de "
               "diciembre: promociones de destinos, bancos y Black Despegar; ninguno nombra la ruta de la alerta. "
               "Una sola cuenta.",
    },
    "en": {
        "titulo": "In my test, the welcome screen promised a price alert; the alert was created\n"
                  "without asking for permission, and what arrived were promotions, quietly",
        "pie": "My own iPhone screenshots, cropped, app in Spanish: welcome screen on December 2, 2026, and alert, "
               "settings and Notification Center on December 5 and 6. The four notifications in panel 4 are from "
               "December 2 and 3: promotions for destinations, banks and Black Despegar; none names the route of "
               "the alert. One account only.",
    },
}

imagenes = []
for ruta, (y0, y1), _ in CAPTURAS:
    img = Image.open(ruta).convert("RGB")
    w, h = img.size
    imagenes.append(img.crop((0, int(h * y0), w, int(h * y1))))

for lang, sufijo in (("es", ".png"), ("en", ".en.png")):
    fig = plt.figure(figsize=FIGSIZE, dpi=DPI)
    ancho = 0.225
    for i, (img, (_, _, rotulo)) in enumerate(zip(imagenes, CAPTURAS)):
        axi = fig.add_axes([0.02 + i * (ancho + 0.018), 0.2, ancho, 0.57])
        axi.imshow(img)
        axi.set_anchor("N")
        axi.set_xticks([])
        axi.set_yticks([])
        for lado in axi.spines.values():
            lado.set_color(LIGHT)
        fig.text(0.02 + i * (ancho + 0.018), 0.8, rotulo[lang], fontsize=14.5, fontweight="bold",
                 color=AMBER if i else DARK, ha="left", va="bottom")
    titulo(fig, G2[lang]["titulo"], size=23)
    footer(fig, G2[lang]["pie"])
    fig.savefig(OUT / f"g2_capturas{sufijo}", facecolor=BG)
    plt.close(fig)

# ---------------------------------------------------------------------------------------------
# g3 · Aperturas brutas por cada aviso a 10.000 personas con alerta (mi cuenta, benchmarks de Airship)
# ---------------------------------------------------------------------------------------------
spec = importlib.util.spec_from_file_location("cuentas", RAIZ / "scripts" / "analysis" / "despegar-home-app.py")
cuentas = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cuentas)
ACEP, APER, N = cuentas.ACEPTACION, cuentas.APERTURA, cuentas.ALERTAS

filas = list(ACEP.items())
cols = list(APER.items())
matriz = [[N * a * o for _, o in cols] for _, a in filas]
vals = [v for fila in matriz for v in fila]
lo, mid, hi = min(vals), matriz[1][1], max(vals)

def pct(x: float, lang: str = "es") -> str:
    texto = f"{x * 100:.1f}"
    return (texto.replace(".", ",") if lang == "es" else texto) + "%"


def num(n: float, lang: str) -> str:
    return miles(n) if lang == "es" else f"{n:,.0f}"


NIVEL_EN = {"bajo": "low", "medio": "middle", "alto": "high", "baja": "low", "media": "middle", "alta": "high"}
G3 = {
    "es": {
        "xlabel": "Apertura de cada aviso (viajes, iOS)",
        "ylabel": "Aceptación del permiso (viajes, iOS)",
        "titulo": f"Mi modelo proyecta: si la app pide el permiso al crear la alerta, cada aviso a\n"
                  f"{miles(N)} personas con alerta traería de {miles(lo)} a {miles(hi)} aperturas, con {miles(mid)} en el centro",
        "pie": "Elaboración propia: alertas × aceptación × apertura. Las dos tasas son de apps de viajes y transporte "
               "en iOS, percentiles 10, 50 y 90 (Airship, informe 2025 con datos de 2024); la aceptación es mi lectura de "
               "su gráfico, y de la apertura el 12,2% es rótulo y el 3,7% y el 1,2% son lectura. Son aperturas brutas, "
               "no incrementales, de avisos de todo tipo. Falta la conversión a compra: no es pública.",
    },
    "en": {
        "xlabel": "Open rate of each notification (travel, iOS)",
        "ylabel": "Permission opt-in (travel, iOS)",
        "titulo": f"My model projects: if the app asks for permission with the alert, each notification to\n"
                  f"{N:,} people with an alert would bring {lo:,.0f} to {hi:,.0f} opens ({mid:,.0f} in the middle)",
        "pie": "Author's calculation: alerts × opt-in × open rate. Both rates are for travel and transportation apps "
               "on iOS, 10th, 50th and 90th percentiles (Airship, 2025 report with 2024 data); opt-in is my reading of "
               "their chart, and for the open rate 12.2% is a label while 3.7% and 1.2% are my reading. These are gross "
               "opens, not incremental ones, from notifications of every kind. The conversion to a purchase is "
               "missing: it is not public.",
    },
}

for lang, sufijo in (("es", ".png"), ("en", ".en.png")):
    def rotulo(k: str) -> str:
        nivel = k.split(" ")[0]
        return nivel if lang == "es" else NIVEL_EN[nivel]

    fig, ax = plt.subplots(figsize=FIGSIZE, dpi=DPI)
    ax.imshow(matriz, cmap="Oranges", vmin=0, vmax=hi * 1.15, aspect="auto")
    for r, fila in enumerate(matriz):
        for c, v in enumerate(fila):
            ax.text(c, r, num(v, lang), ha="center", va="center", fontsize=26, fontweight="bold",
                    color="white" if v > hi * 0.55 else FG)
    ax.set_xticks(range(len(cols)))
    ax.set_xticklabels([f"{rotulo(k)}\n{pct(v, lang)}" for k, v in cols], fontsize=14)
    ax.set_yticks(range(len(filas)))
    ax.set_yticklabels([f"{rotulo(k)}: ≈{v * 100:.0f}%" for k, v in filas], fontsize=14)  # lectura de gráfico
    ax.set_xlabel(G3[lang]["xlabel"], fontsize=14, color=GRAY, labelpad=12)
    ax.set_ylabel(G3[lang]["ylabel"], fontsize=14, color=GRAY, labelpad=12)
    ax.xaxis.set_label_position("top")
    ax.xaxis.tick_top()
    ax.tick_params(length=0)
    for lado in ax.spines.values():
        lado.set_visible(False)
    titulo(fig, G3[lang]["titulo"], size=23)
    footer(fig, G3[lang]["pie"])
    fig.subplots_adjust(left=0.2, right=0.95, top=0.72, bottom=0.2)
    fig.savefig(OUT / f"g3_aperturas{sufijo}", facecolor=BG)
    plt.close(fig)

print("ok:", ", ".join(sorted(p.name for p in OUT.glob("*.png"))))
