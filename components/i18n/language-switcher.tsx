"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { TranslateIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { crearCargaDiferida } from "@/lib/carga-diferida";
import { useMenuDiferido } from "@/hooks/use-menu-diferido";

/**
 * Radix (el `DropdownMenu`) pesa unos 118 KB sin comprimir y está en el navbar
 * de todas las páginas. Importado directo bajaba antes que la portada de la
 * home, que es el LCP en celular. El botón se pinta acá, sin Radix, y el menú
 * entra después del `load` (ver `hooks/use-menu-diferido.ts`).
 */
const menu = crearCargaDiferida(() => import("@/components/i18n/language-switcher-menu"));

export function LanguageSwitcher() {
  const t = useTranslations("common.language");
  const { modulo, triggerProps, defaultOpen, focusTrigger } = useMenuDiferido(menu);

  if (modulo) {
    return <modulo.LanguageSwitcherMenu defaultOpen={defaultOpen} focusTrigger={focusTrigger} />;
  }

  return (
    <Button variant="ghost" size="icon" aria-label={t("label")} {...triggerProps}>
      <HugeiconsIcon icon={TranslateIcon} size={18} strokeWidth={1.5} />
    </Button>
  );
}
