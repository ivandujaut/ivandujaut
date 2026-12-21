"use client";

import { useEffect, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { TranslateIcon } from "@hugeicons/core-free-icons";
import { useRouter, usePathname } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const PREFERENCE_COOKIE = "language-preference";

function setCookie(name: string, value: string, maxAgeSeconds: number) {
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAgeSeconds}; path=/; samesite=lax`;
}

/**
 * El selector completo, con Radix. Entra con `import()` desde
 * `language-switcher.tsx`, que pinta el botón mientras tanto.
 */
export function LanguageSwitcherMenu({
  defaultOpen = false,
  focusTrigger = false,
}: {
  defaultOpen?: boolean;
  focusTrigger?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const currentLocale = useLocale();
  const t = useTranslations("common.language");
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (focusTrigger) triggerRef.current?.focus();
  }, [focusTrigger]);

  function handleSelect(locale: "es" | "en") {
    if (locale === currentLocale) return;

    // Guardar preferencia para que el banner de sugerencia no aparezca más
    setCookie(PREFERENCE_COOKIE, locale, 60 * 60 * 24 * 365);

    // Navegar a la versión en el idioma elegido
    router.replace(pathname, { locale });
  }

  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <DropdownMenuTrigger asChild>
        <Button ref={triggerRef} variant="ghost" size="icon" aria-label={t("label")}>
          <HugeiconsIcon icon={TranslateIcon} size={18} strokeWidth={1.5} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleSelect("es")}>
          <span>{t("spanish")}</span>
          {currentLocale === "es" && (
            <span aria-hidden className="ml-auto text-xs text-muted-foreground">
              ✓
            </span>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleSelect("en")}>
          <span>{t("english")}</span>
          {currentLocale === "en" && (
            <span aria-hidden className="ml-auto text-xs text-muted-foreground">
              ✓
            </span>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
