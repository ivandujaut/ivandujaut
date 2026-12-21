"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  DeferredMenu,
  IconActivation,
  useIconTrigger,
} from "@/components/animate-ui/icons/deferred";
import { Button } from "@/components/ui/button";
import { crearCargaDiferida } from "@/lib/carga-diferida";
import { useCargaDiferida } from "@/hooks/use-carga-diferida";

/**
 * La hoja (Radix `Dialog`) y la animación del ícono (`motion`) entran después
 * del `load`. Importados directo bajaban antes que la portada de la home, que
 * es el LCP en celular, y este botón está en todas las páginas.
 *
 * El botón no se reemplaza nunca: es el mismo antes y después de que llegue la
 * hoja, y el estado abierto vive acá. Si se toca antes de que llegue, queda
 * `open` en true y la hoja monta abierta apenas baja.
 */
const hoja = crearCargaDiferida(() => import("@/components/layout/mobile-nav-sheet"));

export function MobileNav() {
  const t = useTranslations("common.navigation");
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const modulo = useCargaDiferida(hoja);
  // En mobile no hay hover: animamos al tocar, y `completeOnStop` deja que el
  // trazo termine aunque el dedo se levante antes.
  const { active, handlers } = useIconTrigger({ animateOnTap: true });

  return (
    <>
      <IconActivation active={active} completeOnStop>
        <Button
          ref={triggerRef}
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label={t("openMenu")}
          aria-haspopup="dialog"
          aria-expanded={open}
          data-state={open ? "open" : "closed"}
          {...handlers}
          onFocus={() => {
            handlers.onFocus();
            void hoja.cargar();
          }}
          onPointerDown={() => {
            handlers.onPointerDown();
            void hoja.cargar();
          }}
          onClick={() => {
            void hoja.cargar();
            setOpen(true);
          }}
        >
          <DeferredMenu size={20} strokeWidth={1.5} />
        </Button>
      </IconActivation>
      {modulo && (
        <modulo.MobileNavSheet open={open} onOpenChange={setOpen} triggerRef={triggerRef} />
      )}
    </>
  );
}
