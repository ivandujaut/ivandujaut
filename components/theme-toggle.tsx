"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Sun03Icon } from "@hugeicons/core-free-icons";
import { StaticMoon, StaticSun } from "@/components/animate-ui/icons/static";
import { Button } from "@/components/ui/button";
import { crearCargaDiferida } from "@/lib/carga-diferida";
import { useMenuDiferido } from "@/hooks/use-menu-diferido";

/**
 * El menú (Radix) y los íconos animados (`motion`) entran después del `load`,
 * igual que el selector de idioma: ver `hooks/use-menu-diferido.ts`. Mientras
 * tanto el botón muestra el sol o la luna estáticos, el mismo dibujo en reposo.
 */
const menu = crearCargaDiferida(() => import("@/components/theme-toggle-menu"));

export function ThemeToggle() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const t = useTranslations("common.theme");
  const { modulo, triggerProps, defaultOpen, focusTrigger } = useMenuDiferido(menu);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) {
    // Antes de hidratar no sabemos el tema resuelto: usamos el icono estático
    // para no montar `motion` en el árbol crítico ni animar en el primer paint.
    return (
      <Button variant="ghost" size="icon" disabled aria-label={t("label")}>
        <HugeiconsIcon icon={Sun03Icon} size={18} strokeWidth={1.5} />
      </Button>
    );
  }

  if (modulo) {
    return <modulo.ThemeToggleMenu defaultOpen={defaultOpen} focusTrigger={focusTrigger} />;
  }

  const isDark = resolvedTheme === "dark";

  return (
    <Button variant="ghost" size="icon" aria-label={t("label")} {...triggerProps}>
      {isDark ? (
        <StaticMoon size={18} strokeWidth={1.5} />
      ) : (
        <StaticSun size={18} strokeWidth={1.5} />
      )}
    </Button>
  );
}
