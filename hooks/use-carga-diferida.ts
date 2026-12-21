"use client";

import { useEffect, useSyncExternalStore } from "react";
import { cuandoTermineDeCargar, type CargaDiferida } from "@/lib/carga-diferida";

const enElServidor = () => undefined;

/**
 * Devuelve el módulo de `carga` cuando llegó, y mientras tanto `undefined`.
 * Lo pide solo, después del `load` y en un momento ocioso, para que esté listo
 * antes de que la persona lo use.
 *
 * En el servidor y durante la hidratación siempre da `undefined`, así que el
 * HTML y el primer render del cliente coinciden: el componente pinta su
 * versión estática y cambia a la completa cuando llega el chunk. En una
 * navegación del cliente, con el módulo ya bajado, entra directo la completa.
 */
export function useCargaDiferida<M>(carga: CargaDiferida<M>): M | undefined {
  useEffect(() => cuandoTermineDeCargar(() => void carga.cargar()), [carga]);
  return useSyncExternalStore(carga.suscribir, carga.leer, enElServidor);
}
