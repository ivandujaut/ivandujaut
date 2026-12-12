"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Share08Icon, LinkedinIcon, Mail01Icon, NewTwitterIcon } from "@hugeicons/core-free-icons";
import { AnimateIcon } from "@/components/animate-ui/icons/icon";
import { Check } from "@/components/animate-ui/icons/check";
import { Copy } from "@/components/animate-ui/icons/copy";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";

/**
 * Agrega las UTM a un link que sale del sitio por el menú de compartir, para que
 * la visita que vuelve por ahí no caiga en "directo" en PostHog.
 *
 * Mismo formato que los links cortos de `next.config.ts`
 * (`utm_source=linkedin&utm_medium=social&utm_campaign=<slug>`), con
 * `utm_content=share-<surface>` para separar lo que comparte un lector de los
 * posts propios (`post-NN`). La campaña es el último tramo de la ruta: el slug
 * del caso o del post, o `about`.
 *
 * Solo se etiquetan los destinos conocidos (X, LinkedIn, email). El "copiar
 * enlace" y el share sheet nativo quedan limpios: no se sabe adónde va el link y
 * el lector lo ve entero, y un link con `utm_` colgando se lee como campaña.
 */
function conUtm(rawUrl: string, source: string, medium: string, surface?: string): string {
  try {
    const url = new URL(rawUrl);
    const campaign = url.pathname.split("/").filter(Boolean).pop() ?? "home";
    url.searchParams.set("utm_source", source);
    url.searchParams.set("utm_medium", medium);
    url.searchParams.set("utm_campaign", campaign);
    url.searchParams.set("utm_content", surface ? `share-${surface}` : "share");
    return url.toString();
  } catch {
    // URL relativa o vacía (render en servidor sin `url`): mejor compartir el
    // link sin UTM que romper el botón.
    return rawUrl;
  }
}

interface ShareLinkButtonProps {
  url?: string;
  title?: string;
  className?: string;
  /** Clases extra para el botón, no para el contenedor (p. ej. otro padding). */
  triggerClassName?: string;
  /**
   * Si es `true`, el label se muestra en todos los breakpoints.
   * Por defecto el label se oculta en mobile (`< sm:`) y aparece desde `sm:`.
   */
  alwaysShowLabel?: boolean;
  /**
   * Desde dónde se comparte, para el evento `share_click`: cada pieza tiene
   * este botón dos veces (en el encabezado y en el cierre) y sin esto no se
   * puede saber cuál de los dos usa la gente.
   */
  surface?: string;
}

/**
 * Botón de compartir híbrido:
 * - Si el browser soporta `navigator.share` (mobile + algunos desktop), usa
 *   el share sheet nativo del sistema.
 * - Si no, abre un popover con X, LinkedIn, Email y "copiar enlace".
 *
 * El estado de "copiado" sigue mostrándose con un checkmark verde para feedback
 * inmediato cuando el usuario elige "copiar enlace" desde el popover o cuando
 * el navegador no permite share nativo y caemos al copy directo.
 */
export function ShareLinkButton({
  url,
  title,
  className,
  triggerClassName,
  alwaysShowLabel = false,
  surface,
}: ShareLinkButtonProps) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const firstItemRef = useRef<HTMLAnchorElement>(null);
  const t = useTranslations("common.share");

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (menuOpen) firstItemRef.current?.focus();
  }, [menuOpen]);

  const resolveUrl = useCallback(
    () => url ?? (typeof window !== "undefined" ? window.location.href : ""),
    [url],
  );

  /**
   * Hasta el 18/11/2026 este botón no emitía nada: `share_click` estaba
   * declarado en `lib/analytics.ts` y habilitado en el `ClickTracker`, pero
   * acá no había ni `data-ph` ni llamada a `track`, así que el cero de
   * compartidos de PostHog no era un cero sino un "no se sabe".
   *
   * Se mide con `track` y no con `data-ph` porque el botón principal abre un
   * menú: un atributo en él contaría como compartida cada vez que alguien
   * mira las opciones y se arrepiente. Lo que cuenta es la acción que termina
   * en un link afuera, en el portapapeles o en el share sheet del sistema.
   */
  const medirCompartido = useCallback(
    (kind: "native" | "x" | "linkedin" | "email" | "copy") => {
      track("share_click", { kind, surface, url: resolveUrl() });
    },
    [surface, resolveUrl],
  );

  const copyToClipboard = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(resolveUrl());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      return true;
    } catch (error) {
      console.error("Failed to copy share link:", error);
      return false;
    }
  }, [resolveUrl]);

  async function handleTriggerClick() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ url: resolveUrl(), title, text: title });
        medirCompartido("native");
        return;
      } catch (error) {
        if ((error as DOMException)?.name === "AbortError") return;
        // Si falla por motivo distinto a cancelación, caemos al popover.
      }
    }
    setMenuOpen((open) => !open);
  }

  const shareUrl = resolveUrl();
  const triggerLabel = copied ? t("copied") : t("label");
  const encodedTitle = encodeURIComponent(title ?? "");
  const encodedSubject = encodeURIComponent(title ?? t("emailSubject"));

  const xHref = `https://twitter.com/intent/tweet?url=${encodeURIComponent(
    conUtm(shareUrl, "x", "social", surface),
  )}${title ? `&text=${encodedTitle}` : ""}`;
  const linkedinHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
    conUtm(shareUrl, "linkedin", "social", surface),
  )}`;
  const mailtoHref = `mailto:?subject=${encodedSubject}&body=${encodeURIComponent(
    conUtm(shareUrl, "email", "email", surface),
  )}`;

  return (
    <div ref={containerRef} className={`relative inline-block ${className ?? ""}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleTriggerClick}
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm transition-colors hover:bg-muted",
          triggerClassName,
        )}
      >
        {copied ? (
          <Check
            size={14}
            strokeWidth={1.5}
            animate
            aria-hidden
            className="text-emerald-600 dark:text-emerald-400"
          />
        ) : (
          <HugeiconsIcon icon={Share08Icon} size={14} strokeWidth={1.5} aria-hidden />
        )}
        <span className={alwaysShowLabel ? "inline" : "hidden sm:inline"}>{triggerLabel}</span>
      </button>

      {menuOpen && (
        <div
          role="menu"
          aria-label={t("menuLabel")}
          className="absolute right-0 z-20 mt-2 min-w-48 overflow-hidden rounded-md border border-border bg-background shadow-md"
        >
          <a
            ref={firstItemRef}
            role="menuitem"
            href={xHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              medirCompartido("x");
              setMenuOpen(false);
            }}
            className="flex items-center gap-2 px-3 py-2 text-sm transition-colors hover:bg-muted focus:bg-muted focus:outline-none"
          >
            <HugeiconsIcon icon={NewTwitterIcon} size={14} strokeWidth={1.5} aria-hidden />
            <span>{t("shareOnX")}</span>
          </a>
          <a
            role="menuitem"
            href={linkedinHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              medirCompartido("linkedin");
              setMenuOpen(false);
            }}
            className="flex items-center gap-2 px-3 py-2 text-sm transition-colors hover:bg-muted focus:bg-muted focus:outline-none"
          >
            <HugeiconsIcon icon={LinkedinIcon} size={14} strokeWidth={1.5} aria-hidden />
            <span>{t("shareOnLinkedIn")}</span>
          </a>
          <a
            role="menuitem"
            href={mailtoHref}
            onClick={() => {
              medirCompartido("email");
              setMenuOpen(false);
            }}
            className="flex items-center gap-2 px-3 py-2 text-sm transition-colors hover:bg-muted focus:bg-muted focus:outline-none"
          >
            <HugeiconsIcon icon={Mail01Icon} size={14} strokeWidth={1.5} aria-hidden />
            <span>{t("shareByEmail")}</span>
          </a>
          <AnimateIcon animateOnHover asChild>
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                // Sólo cuenta si el portapapeles aceptó: si el navegador lo
                // bloquea, el lector no se llevó ningún link.
                if (await copyToClipboard()) medirCompartido("copy");
                setMenuOpen(false);
              }}
              className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus:bg-muted focus:outline-none"
            >
              <Copy size={14} strokeWidth={1.5} aria-hidden />
              <span>{t("copyLink")}</span>
            </button>
          </AnimateIcon>
        </div>
      )}
    </div>
  );
}
