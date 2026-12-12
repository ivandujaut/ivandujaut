import { setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Hero } from "@/components/home/hero";
import { Currently } from "@/components/home/currently";
import { PublishedWork } from "@/components/home/published-work";
import { buildProfileOgUrl } from "@/lib/og";
import { buildStaticAlternates, localePath, SITE_URL } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { personSchema } from "@/lib/jsonld";
import { PageShell } from "@/components/ui/page-shell";
import { SectionTracker } from "@/components/analytics/section-tracker";
import { PROFILE_DESCRIPTION } from "@/lib/profile";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  // Mismo motivo que abajo, y mismo patrón que `app/[locale]/layout.tsx`: sin
  // esto una sonda con punto genera la metadata de la home para su propio 404.
  if (!hasLocale(routing.locales, locale)) return {};

  const isEs = locale === "es";
  const typedLocale = locale as "es" | "en";

  const ogTitle = "Iván Dujaut";
  // El título es lo que filtra una búsqueda de reclutador. Hasta el 18/09/2026
  // decía "Product Engineer", que es el puesto actual y ninguno de los roles
  // que Iván busca; el puesto sigue nombrado donde es cierto, en /about.
  //
  // Del 18 al 20/09/2026 dijo "Product Strategy y Decision Analytics". El 19 se
  // relevaron los avisos y esa etiqueta no existe en el mercado: cero de treinta
  // puestos usan "Product Strategy" y "Decision Analytics" tenía un aviso abierto
  // en el país. El hero y el titular de LinkedIn pasaron a "Product Manager" ese
  // día y este título había quedado atrás, que es lo que muestra Google cuando
  // alguien busca el nombre.
  //
  // El 14/10/2026 pasó a "AI Product Manager", el encabezado del CV nuevo. Lo
  // sostienen dos productos con IA generativa en producción, Parcialito y el bot
  // de seguros, los dos con caso publicado. Los cargos de /about no cambian.
  const seoTitle = "Iván Dujaut · AI Product Manager";
  // El remate anterior era "y escribo el código", y era la última frase del
  // resultado de búsqueda para quien busca el nombre. El código es la palanca,
  // no el oficio: lo que distingue el perfil son los análisis publicados.
  const description = PROFILE_DESCRIPTION[typedLocale];

  // La misma tarjeta de perfil que /about (el hero al lado de la obra), con
  // el rótulo del hero de la home en lugar de "Acerca de". Antes era la
  // plantilla default: el nombre a 96px y la bajada, sin imagen.
  const ogImageUrl = buildProfileOgUrl({ locale: typedLocale, page: "home" });

  const pageUrl = `${SITE_URL}${localePath(typedLocale, "/")}`;

  return {
    title: { absolute: seoTitle },
    description,
    alternates: buildStaticAlternates(typedLocale, "/"),
    openGraph: {
      title: ogTitle,
      description,
      type: "website",
      url: pageUrl,
      locale: isEs ? "es_AR" : "en_US",
      alternateLocale: isEs ? ["en_US"] : ["es_AR"],
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: ogTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function Home({ params }: Props) {
  const { locale } = await params;

  // El layout ya valida el locale, pero su `notFound()` no frena a esta página:
  // layout y page renderizan en paralelo. Una URL de un solo segmento que el
  // proxy no reescribe (`/foo.php` y demás sondas de bots, excluidas del matcher
  // por tener punto) entra acá con `locale = "foo.php"`, y `StatsGrid` explota
  // buscando sus etiquetas en un idioma que no existe. La respuesta ya era 404,
  // pero cada sonda dejaba una excepción en los logs.
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);

  return (
    // El padding extra de arriba (`pt-28 lg:pt-40`) existía para que el
    // abanico del badge no se metiera abajo del navbar sticky. Sin badge, ese
    // aire es un hueco.
    <PageShell id="main">
      <JsonLd data={personSchema(locale as "es" | "en")} />
      {/* Hasta dónde baja el que entra a la home. Se sumó el 23/11/2026 para
          medir los cambios de UX de esa semana (ver
          `data/metricas/2026-11-23-medicion-cambios-ux.md`). "home-trabajo"
          ya está a la vista al cargar, en escritorio y en celular: cuenta
          visitas, no scroll. Los hitos que piden bajar son la lista y
          "Actualmente". */}
      <SectionTracker page="home" sections="home-trabajo,home-lista,home-actualmente" />
      <Hero />

      {/* La obra antes que la biografía. Hasta el 18/09/2026 el orden era
          "Actualmente" (dónde trabajo hoy) y después los casos, o sea el CV
          primero y la prueba después; es el mismo orden que /about ya había
          dado vuelta. Y detrás de los casos venían dos bloques que jugaban en
          contra: las estadísticas, donde un tercio del espacio eran commits y
          repos de GitHub (ruido para un perfil de producto y análisis), y
          "Escritos recientes", tres posts de mayo sobre el propio proceso,
          que era lo último que leía el que llegaba al final. El blog sigue en
          el nav; lo que se saca es su lugar de cierre de la home. */}
      <div className="mt-16 space-y-16">
        <PublishedWork locale={locale as "es" | "en"} />

        <Currently />
      </div>
    </PageShell>
  );
}
