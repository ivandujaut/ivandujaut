"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import type { CargaDiferida } from "@/lib/carga-diferida";
import { useCargaDiferida } from "@/hooks/use-carga-diferida";

/**
 * Un menú desplegable de Radix cuyo código entra después del `load`.
 *
 * Mientras el chunk no llegó, el componente pinta un botón igual al trigger
 * de Radix (`triggerProps` le pone los mismos atributos ARIA y el mismo
 * `data-state`). Cuando llega, lo reemplaza por el menú completo. Casi siempre
 * llega antes de que la persona lo toque, porque se pide en un momento ocioso.
 *
 * Si lo toca antes, el botón estático hace lo que haría el de Radix (abrir con
 * el clic principal o con Enter, Espacio o flecha abajo): pide el chunk y el
 * menú monta abierto (`defaultOpen`). Y si el reemplazo ocurre con el foco en
 * el botón, el trigger nuevo lo recibe (`focusTrigger`), así no se pierde la
 * posición de quien navega con teclado.
 */
export function useMenuDiferido<M>(carga: CargaDiferida<M>) {
  const modulo = useCargaDiferida(carga);
  const [abrirAlCargar, setAbrirAlCargar] = useState(false);
  const [conFoco, setConFoco] = useState(false);

  const pedir = () => void carga.cargar();
  const abrir = () => {
    setAbrirAlCargar(true);
    pedir();
  };

  const triggerProps = {
    type: "button" as const,
    "aria-haspopup": "menu" as const,
    "aria-expanded": false,
    "data-state": "closed",
    onMouseEnter: pedir,
    onFocus: () => {
      setConFoco(true);
      pedir();
    },
    onBlur: () => setConFoco(false),
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 || event.ctrlKey) return;
      // Igual que Radix: sin foco en el trigger al abrir, así el contenido
      // del menú lo recibe sin competencia.
      event.preventDefault();
      abrir();
    },
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      if (!["Enter", " ", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      abrir();
    },
  };

  return {
    modulo,
    triggerProps,
    defaultOpen: abrirAlCargar,
    // Abierto, el foco va al contenido del menú; enfocar el trigger se lo
    // sacaría.
    focusTrigger: conFoco && !abrirAlCargar,
  };
}
