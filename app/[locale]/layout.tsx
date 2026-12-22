import "../globals.css";
import { Alegreya, Archivo, Chivo_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ClickTracker } from "@/components/analytics/click-tracker";
import { PostHogProvider } from "@/components/analytics/posthog-provider";
import { Footer } from "@/components/layout/footer";
import { LanguageSuggestionBanner } from "@/components/i18n/language-suggestion-banner";
import { Navbar } from "@/components/layout/navbar";
import { SkipToContent } from "@/components/layout/skip-to-content";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { REVEAL_BOOT } from "@/lib/reveal-boot";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getMessages, setRequestLocale } from "next-intl/server";
import { mensajesDeCliente } from "@/i18n/client-messages";
import { SITE_URL, localePath } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { PROFILE_DESCRIPTION } from "@/lib/profile";
import { buildDefaultOgUrl } from "@/lib/og";

/**
 * Layout raíz del sitio: el que renderiza `<html>` y `<body>`.
 *
 * Hasta el 18/09/2026 había un `app/layout.tsx` arriba de éste que hacía
 * `await getLocale()` para el `lang`. Ese layout corre antes que el
 * `setRequestLocale` de acá abajo, así que next-intl no tenía locale cacheado y
 * lo resolvía leyendo `headers()`. Con esa API dinámica en el árbol, **todas**
 * las páginas del sitio se renderizaban en cada visita: un caso salía de
 * producción con `cache-control: private, no-cache, no-store` y
 * `x-vercel-cache: MISS`, contra el `PRERENDER` de /llms.txt.
 *
 * Con el `<html>` acá adentro el locale sale de `params` y no hay nada que leer
 * del request. La otra mitad del arreglo son los tres `not-found.tsx` del
 * segmento, que pasaron a componentes de cliente por el mismo motivo.
 *
 * Las ramas que no cuelgan de `[locale]` (`/stats`, `/pitch/[company]`) tienen
 * su propio layout raíz, que es lo que Next permite mientras no haya un
 * `app/layout.tsx` arriba de todo.
 */

/*
 * Las tres familias son de fundiciones argentinas: Archivo y Chivo Mono de
 * Omnibus-Type, Alegreya de Huerta Tipográfica (pensada para texto largo, que
 * es lo que son los casos). Las tres son variables: `font-semibold` (600) sale
 * del archivo, no de un bold sintetizado.
 */
const archivo = Archivo({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const chivoMono = Chivo_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

const alegreya = Alegreya({
  variable: "--font-serif",
  subsets: ["latin"],
  display: "swap",
  style: "normal",
});

/*
 * La cursiva va en otra llamada para que no se precargue. Con las dos en la
 * misma, Next metía los dos archivos en `<link rel="preload">` con prioridad
 * alta, y la cursiva (44 KB) bajaba en celular compitiendo con la portada, que
 * es el LCP, aunque arriba del pliegue no hay nada en cursiva. Las dos llamadas
 * declaran la misma familia ("Alegreya"), así que el navegador las une en una
 * sola: `font-style: italic` encuentra su archivo y lo pide cuando lo necesita.
 * Su `variable` no la lee nadie; está para que la llamada no quede sin uso.
 */
const alegreyaItalica = Alegreya({
  variable: "--font-serif-italic",
  subsets: ["latin"],
  display: "swap",
  style: "italic",
  preload: false,
});

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export function generateStaticParams() {
  // Genera las rutas estáticas para cada locale en build time
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  // La imagen que heredan las páginas que no declaran la suya (el listado de
  // casos, por ejemplo). Tiene que salir firmada como todas: /api/og responde
  // 403 a una URL sin `sig`. Hasta el 14/12/2026 era una URL armada a mano y
  // sin firma, y Search Console la informó como "Bloqueada por acceso
  // prohibido (403)" en cuanto Google empezó a bajar las imágenes de /api/og.
  const ogLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const defaultOgImage = buildDefaultOgUrl({ title: "Iván Dujaut", locale: ogLocale });

  // La metadata de marca vivía en el layout de arriba. Baja acá entera porque
  // este archivo pasó a ser la raíz; cada página la pisa con la suya.
  const base: Metadata = {
    metadataBase: new URL(baseUrl),
    title: {
      default: "Iván Dujaut",
      template: "%s · Iván Dujaut",
    },
    description: PROFILE_DESCRIPTION[locale as "es" | "en"],
    authors: [{ name: "Iván Dujaut", url: baseUrl }],
    creator: "Iván Dujaut",
    // Permiso explícito para que Google muestre la imagen grande (la portada o
    // la tarjeta del caso) junto al resultado y en Discover. Una página que
    // declara su propio `robots` (los borradores, con noindex) lo reemplaza.
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" },
    },
    openGraph: {
      title: "Iván Dujaut",
      description: PROFILE_DESCRIPTION[locale as "es" | "en"],
      url: baseUrl,
      siteName: "Iván Dujaut",
      images: [
        {
          url: defaultOgImage,
          width: 1200,
          height: 630,
          alt: "Iván Dujaut",
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "Iván Dujaut",
      images: [defaultOgImage],
    },
  };

  if (!hasLocale(routing.locales, locale)) return base;

  // Red de contención para páginas que no definan `alternates`. Hoy no hay
  // ninguna: las 8 lo definen y Next reemplaza el objeto completo, así que el
  // feed llega al `<head>` por `buildStaticAlternates` /
  // `buildContentAlternates` en `lib/seo.ts`, no por acá.
  return {
    ...base,
    alternates: {
      types: {
        "application/rss+xml": `${SITE_URL}${localePath(locale, "/rss.xml")}`,
      },
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf9f4" },
    { media: "(prefers-color-scheme: dark)", color: "#14110c" },
  ],
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  // En Next 15, params es async (Promise)
  const { locale } = await params;

  // Un locale inválido no se frena acá con `notFound()`, y es deliberado: este
  // layout es la raíz, y si tira no queda ningún boundary arriba donde
  // renderizar el 404. El 404 lo tiran las páginas, que ya validan el locale
  // (`/algo.php` entra como locale porque el matcher del proxy deja pasar las
  // rutas con punto), y ahí sí lo atrapa `app/[locale]/not-found.tsx` adentro
  // de este layout. Acá sólo se elige un idioma razonable para el documento.
  const idioma = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;

  // Habilitar renderizado estático con el locale activo
  setRequestLocale(idioma);
  const mensajes = await getMessages();

  return (
    <html lang={idioma} suppressHydrationWarning>
      <head>
        {/* Esconde las tarjetas que aparecen al scrollear antes del primer
            pintado. Ver `lib/reveal-boot.ts` y `RevealObserver`. */}
        <script dangerouslySetInnerHTML={{ __html: REVEAL_BOOT }} />
      </head>
      <body
        suppressHydrationWarning
        className={`${archivo.variable} ${chivoMono.variable} ${alegreya.variable} ${alegreyaItalica.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NextIntlClientProvider messages={mensajesDeCliente(mensajes)}>
            <SkipToContent />
            <LanguageSuggestionBanner />
            <Navbar />
            <div className="min-h-screen">{children}</div>
            <Footer />
          </NextIntlClientProvider>
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
        <PostHogProvider />
        <ClickTracker />
        <RevealObserver />
      </body>
    </html>
  );
}
