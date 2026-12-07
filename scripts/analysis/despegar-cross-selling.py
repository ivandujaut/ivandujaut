"""Cuentas del caso despegar-cross-selling. Única copia de los cálculos propios de la hoja de hechos.

- K1: ingreso por transacción de 2024, aéreo contra no aéreo, desde el 6-K del cuarto trimestre de 2024
  (https://www.sec.gov/Archives/edgar/data/1703141/000110465925040374/tm2513219d1_6k.htm), tablas de
  transacciones ("Air ... 4.6", "Packages, Hotels & Other Travel Products ... 5.0", año 2024) y de ingreso por
  segmento ("Air Segment $ 262.5", "Packages, Hotels & Other Travel Products Segment $ 494.0"). Valores en
  millones de transacciones y millones de USD.
- Peso de cada oferta en el ticket del cliente (no es ingreso de Despegar): montos de pantalla del campo propio
  (C5, C13, C24 de `data/despegar-cross-selling/facts.md`).

Correr desde la raíz del repo:  python3 scripts/analysis/despegar-cross-selling.py
"""

# --- K1 (6-K 4T24, año 2024) ---
TRANSACCIONES_M = {"aereo": 4.6, "no_aereo": 5.0}
INGRESO_USD_M = {"aereo": 262.5, "no_aereo": 494.0}

por_tx = {k: INGRESO_USD_M[k] / TRANSACCIONES_M[k] for k in TRANSACCIONES_M}
razon = por_tx["no_aereo"] / por_tx["aereo"]

# --- Peso en el ticket (pesos argentinos, 2 personas) ---
# C5: app, 26-nov-2026, camino clásico, total $1.306.114
C5_TOTAL, C5_EQUIPAJE, C5_PLATA, C5_ORO = 1_306_114, 209_664, 174_474, 221_570
# C13: web, 6-dic-2026, el mismo vuelo que eligió SOFIA por el clásico, total $1.443.671
C13_TOTAL, C13_PLATA, C13_ORO = 1_443_671, 193_722, 246_174
# C24: app, 6-dic-2026, recorrido B, Club "Ahorrá $50.053" sobre el total de $1.435.518
C24_TOTAL, C24_CLUB = 1_435_518, 50_053


def pct(a: float, b: float) -> float:
    return 100 * a / b


if __name__ == "__main__":
    print(f"K1 ingreso por transacción 2024: aéreo USD {por_tx['aereo']:.1f}, "
          f"no aéreo USD {por_tx['no_aereo']:.1f}, razón {razon:.2f}")
    print(f"C5  equipaje de mano {pct(C5_EQUIPAJE, C5_TOTAL):.1f}%, Plata {pct(C5_PLATA, C5_TOTAL):.1f}%, "
          f"Oro {pct(C5_ORO, C5_TOTAL):.1f}%")
    print(f"C13 Plata {pct(C13_PLATA, C13_TOTAL):.1f}%, Oro {pct(C13_ORO, C13_TOTAL):.1f}%")
    print(f"C24 Club {pct(C24_CLUB, C24_TOTAL):.1f}%")
