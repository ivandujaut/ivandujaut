"use client";

import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import { NavLink } from "@/components/layout/nav-link";
import { NAV_LINKS } from "@/components/layout/nav-links";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

/**
 * La hoja del menú móvil, con Radix (`Dialog`). Entra con `import()` desde
 * `mobile-nav.tsx`, que es dueño del botón y del estado abierto/cerrado.
 *
 * Sin `SheetTrigger`, Radix no sabe a dónde devolver el foco al cerrar: lo
 * hacemos a mano con `onCloseAutoFocus`, hacia el botón de `mobile-nav.tsx`.
 */
export function MobileNavSheet({
  open,
  onOpenChange,
  triggerRef,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const t = useTranslations("common.navigation");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
        }}
        className="w-[280px] data-[state=open]:duration-500 data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in data-[state=closed]:fade-out data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right"
      >
        <SheetHeader>
          <SheetTitle className="text-left font-mono text-sm">ivandujaut</SheetTitle>
        </SheetHeader>

        <nav className="mt-6 flex flex-col gap-1 px-4">
          {NAV_LINKS.map((link, index) => (
            <NavLink
              key={link.href}
              href={link.href}
              onSelect={() => onOpenChange(false)}
              style={{ animationDelay: `${index * 50}ms` }}
              activeClassName="bg-muted text-foreground"
              className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors animate-in fade-in slide-in-from-right-2 duration-300 fill-mode-both"
            >
              {t(link.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-6 left-4 right-4 flex items-center justify-end border-t border-border pt-4 animate-in fade-in duration-500">
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
