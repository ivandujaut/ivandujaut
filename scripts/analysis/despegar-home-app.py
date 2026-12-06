"""despegar-home-app: cuentas del business case (circuito de regreso: alerta, permiso, vuelta).

Todas las entradas salen de data/despegar-home-app/facts.md (ids entre corchetes). No hay datos
internos de Despegar: donde falta uno, el script no lo inventa, deja la cuenta por unidad para que
quien tenga el dato la multiplique.
"""

# --- Macro: cuánto vale una compra y cuánto vale 1% de los pedidos ---------------------------------
REVENUE_FY26_USD_M = 804          # [D6] Prosus, KPI datasheet FY26 (sin cambio en la reexpresión)
PEDIDOS_FY26_MIL = 10_421         # [D6] pedidos FY26 reexpresados sin Koin
REV_POR_PEDIDO = (74.4, 77.2)     # [D6] las dos bases sin Koin: H1 FY27 (507 / 6.815) y FY26 reexpresado (804 / 10.421)
CAC_TECHO_USD = 107               # [D7] S&M 2024 / clientes nuevos 2024, techo
CLIENTES_2024_M = 4.8             # [D3]
PCT_CON_COMPRA_PREVIA = 0.514     # [D3]


def macro():
    print("== Macro ==")
    rev_pedido_fy26 = REVENUE_FY26_USD_M * 1e6 / (PEDIDOS_FY26_MIL * 1e3)
    print(f"Revenue por pedido FY26 (reexpresado): USD {rev_pedido_fy26:.1f}")
    un_pct = PEDIDOS_FY26_MIL * 1e3 * 0.01
    print(f"1% de los pedidos FY26: {un_pct:,.0f} pedidos ≈ USD {REVENUE_FY26_USD_M * 0.01:.2f} M de revenue")
    lo, hi = REV_POR_PEDIDO
    print(f"Cada 1.000 compras de vuelta: USD {lo * 1000:,.0f} a {hi * 1000:,.0f} de revenue")
    nuevos = CLIENTES_2024_M * (1 - PCT_CON_COMPRA_PREVIA)
    print(f"Clientes sin compra previa 2024: {nuevos:.2f} M")
    print(f"Costo de traer un cliente nuevo (techo): USD {CAC_TECHO_USD}; "
          f"equivale a {CAC_TECHO_USD / hi:.2f} a {CAC_TECHO_USD / lo:.2f} pedidos de revenue")


# --- Micro: cuántos avisos visibles se abren por cada 10.000 alertas --------------------------------
# Aceptación del permiso: opt-in iOS de Airship 2024, todas las apps, percentiles 10, 50 y 90 [D9].
# Es la proporción de la base con permiso, no la aceptación de un pedido puntual: se usa como rango.
ACEPTACION = {"bajo (p10)": 0.271, "medio (p50)": 0.494, "alto (p90)": 0.741}
# Apertura directa de un push en iOS, Travel & Transportation, Airship 2024 [D10]. p90 = 12,2% (rótulo
# del gráfico); p50 y p10 leídos del gráfico (≈3,7% y ≈1,2%), declarados como lectura aproximada.
APERTURA = {"baja (p10)": 0.012, "media (p50)": 0.037, "alta (p90)": 0.122}
ALERTAS = 10_000


def micro():
    print("\n== Micro: aperturas por cada aviso enviado, por cada 10.000 alertas creadas sin permiso visible ==")
    print("Hoy, con permiso silencioso (C21): el aviso no suena ni aparece en la pantalla bloqueada.")
    print("No hay benchmark de apertura para avisos silenciosos: no se estima.\n")
    print(f"{'aceptación \\ apertura':24}" + "".join(f"{k:>14}" for k in APERTURA))
    for ka, a in ACEPTACION.items():
        fila = "".join(f"{ALERTAS * a * o:>14,.0f}" for o in APERTURA.values())
        print(f"{ka:24}{fila}")
    print("\nLectura: cuántas personas vuelven a la app por cada tanda de avisos de 10.000 alertas, si se")
    print("pide el permiso al crear la alerta. Falta la conversión de esa vuelta a compra: es el dato que")
    print("Despegar tiene y que el experimento mide. Ojo: la apertura de Airship es de todos los avisos de una")
    print("app, no sólo los de precio; un aviso de precio sobre un viaje que la persona buscó debería")
    print("abrirse más, pero no hay dato público que lo diga.")


if __name__ == "__main__":
    macro()
    micro()
