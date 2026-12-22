import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { RESEARCH_ENABLED } from "./lib/features";

const withNextIntl = createNextIntlPlugin({
  requestConfig: "./i18n/request.ts",
  experimental: {
    // Los mensajes se compilan en el build y el navegador recibe el formateador
    // sin el parser de ICU (`intl-messageformat` y `@formatjs/*`), que era el
    // código propio más pesado de la carga inicial después del framework. Los
    // textos planos quedan como texto, así que los que leen el JSON directo
    // (RSS, imágenes OG, el 404 global) siguen igual.
    messages: { path: "./messages", format: "json", locales: "infer", precompile: true },
  },
});

class VeliteWebpackPlugin {
  static started = false;

  apply(compiler: {
    hooks: {
      beforeCompile: { tap: (name: string, callback: () => void) => void };
    };
  }) {
    compiler.hooks.beforeCompile.tap("VeliteWebpackPlugin", () => {
      void this.run();
    });
  }

  async run() {
    if (VeliteWebpackPlugin.started) return;
    VeliteWebpackPlugin.started = true;

    const dev = process.env.NODE_ENV === "development";
    const { build } = await import("velite");
    await build({ watch: dev, clean: !dev });
  }
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

// Links cortos de la serie de LinkedIn: `/r/1` … `/r/14` llevan al caso con su
// UTM puesto. En el primer comentario se pega un link corto del dominio propio y
// la medición se conserva igual, porque los parámetros viajan en el destino.
// El número es el mismo `post-NN` del calendario (social/campana-linkedin-insurtech).
const SERIE_LINKEDIN: Record<number, string> = {
  1: "/projects",
  2: "/projects/cobranza-seguros",
  3: "/projects/canal-digital-seguros",
  4: "/projects/primo-cobranza",
  5: "/projects/nubank-seguros-argentina",
  6: "/projects/cobranza-seguros",
  7: "/projects/canal-digital-seguros",
  8: "/projects/insurance-advisor-bot",
  9: "/projects/nubank-seguros-argentina",
  10: "/projects/canal-digital-seguros",
  11: "/projects/primo-cobranza",
  12: "/projects/insurance-advisor-bot",
  13: "/projects/cobranza-seguros",
  14: "/projects",
};

// Links cortos de los posts por caso, posteriores a la serie insurtech. La serie
// vieja quedó clavada en `utm_campaign=serie` porque medía la campaña entera; desde
// `glp1-quien-receta` cada caso es su propia campaña (`utm_campaign=<slug>`), así que
// necesita su propio mapa en vez de una entrada más en `SERIE_LINKEDIN`.
//
// La clave es corta a propósito: en el primer comentario de LinkedIn se pega
// `ivandujaut.com/r/uhc1` y no una URL con tres parámetros a la vista. El lector no
// tiene por qué leer el instrumental de medición, y un link largo con `utm_` colgando
// se lee como campaña antes que como fuente.
//
// La clave abrevia el CASO, no el tema: hay dos casos de GLP-1 y una clave `glp1`
// sería ambigua el día que el segundo necesite la suya.
const POSTS_DE_CASO: Record<string, { slug: string; post: number }> = {
  uhc1: { slug: "denegaciones-unitedhealth", post: 1 },
  uhc2: { slug: "denegaciones-unitedhealth", post: 2 },
  gqr1: { slug: "glp1-quien-receta", post: 1 },
  gqr2: { slug: "glp1-quien-receta", post: 2 },
  gop1: { slug: "glp1-open-payments", post: 1 },
  gop2: { slug: "glp1-open-payments", post: 2 },
  sh1: { slug: "seguro-hogar-argentina", post: 1 },
  sh2: { slug: "seguro-hogar-argentina", post: 2 },
  xsv1: { slug: "xarelto-sin-visita", post: 1 },
  xsv2: { slug: "xarelto-sin-visita", post: 2 },
  apd1: { slug: "acceso-parte-d", post: 1 },
  apd2: { slug: "acceso-parte-d", post: 2 },
  lk1: { slug: "leqembi-kisunla", post: 1 },
  lk2: { slug: "leqembi-kisunla", post: 2 },
  pb1: { slug: "pix-brasil", post: 1 },
  pb2: { slug: "pix-brasil", post: 2 },
  pc1: { slug: "pasajes-chatgpt", post: 1 },
  pc2: { slug: "pasajes-chatgpt", post: 2 },
  ioz1: { slug: "influencers-ozempic", post: 1 },
  ioz2: { slug: "influencers-ozempic", post: 2 },
  dab1: { slug: "despegar-avisame-si-baja", post: 1 },
  dab2: { slug: "despegar-avisame-si-baja", post: 2 },
  dpq1: { slug: "despegar-paquetes", post: 1 },
  dpq2: { slug: "despegar-paquetes", post: 2 },
  dcs1: { slug: "despegar-cross-selling", post: 1 },
  dcs2: { slug: "despegar-cross-selling", post: 2 },
  // Casos de la serie insurtech: sus links `/r/2` … `/r/13` miden la campaña
  // `serie`. Estas claves son para posts nuevos sobre esos casos, medidos por caso.
  cbs1: { slug: "cobranza-seguros", post: 1 },
  cbs2: { slug: "cobranza-seguros", post: 2 },
  cds1: { slug: "canal-digital-seguros", post: 1 },
  cds2: { slug: "canal-digital-seguros", post: 2 },
  prc1: { slug: "primo-cobranza", post: 1 },
  prc2: { slug: "primo-cobranza", post: 2 },
  nsa1: { slug: "nubank-seguros-argentina", post: 1 },
  nsa2: { slug: "nubank-seguros-argentina", post: 2 },
  iab1: { slug: "insurance-advisor-bot", post: 1 },
  iab2: { slug: "insurance-advisor-bot", post: 2 },
  inv1: { slug: "investor-mode", post: 1 },
  inv2: { slug: "investor-mode", post: 2 },
  par1: { slug: "parcialito", post: 1 },
  par2: { slug: "parcialito", post: 2 },
};

const nextConfig: NextConfig = {
  experimental: {
    // El 404 de las URLs que no matchean ninguna ruta vive en
    // `app/global-not-found.tsx`. Hay que declararlo porque el sitio tiene más
    // de un layout raíz (`[locale]`, `/stats`, `/pitch`) y entonces no existe
    // un layout con el que componer ese 404.
    globalNotFound: true,
  },
  // Hasta 16.2 las view transitions pedían `experimental.viewTransition: true`.
  // En 16.3 la opción dejó de existir (el typecheck la rechaza) porque el App
  // Router las soporta sin configuración: el `<ViewTransition>` de React sigue
  // funcionando igual en las tarjetas de casos y en la cabecera de cada uno.
  // La API de ingestión de PostHog usa barra final (`/e/`). Sin esto Next.js la
  // redirige y los eventos se pierden en silencio.
  skipTrailingSlashRedirect: true,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  // Proxy inverso de PostHog sobre el propio dominio. Los bloqueadores filtran
  // por dominio y por patrones conocidos (`posthog`, `ingest`, `analytics`,
  // `telemetry`), y se comen entre el 10% y el 30% del tráfico técnico, que es
  // justo el perfil que interesa medir. Por eso la ruta es corta y no dice qué
  // es. Va excluida del matcher de `proxy.ts`, como `/stats`: si no, next-intl
  // la reescribe a `/es/rl/...` y no llega nada.
  async rewrites() {
    return [
      // Piezas privadas por empresa (`pitches/`): la URL corta que se comparte
      // sirve la ruta genérica sin cambiar de dirección. Excluidas del proxy
      // de next-intl en `proxy.ts`.
      { source: "/lebane", destination: "/pitch/lebane" },
      { source: "/cromodata", destination: "/pitch/cromodata" },
      // Brinta no sale de `pitches/`: es una página hecha a medida en
      // `app/pitch/brinta`, pero se comparte igual por la URL corta.
      { source: "/brinta", destination: "/pitch/brinta" },
      // Zubale, igual que Brinta: página a medida en `app/pitch/zubale`.
      { source: "/zubale", destination: "/pitch/zubale" },
      // La Caja, igual: página a medida en `app/pitch/lacaja`.
      { source: "/lacaja", destination: "/pitch/lacaja" },
      // Despegar, igual: página a medida en `app/pitch/despegar`.
      { source: "/despegar", destination: "/pitch/despegar" },
      // Respaldo de la pieza de La Caja: la maqueta del alta, corrida.
      { source: "/lacaja/prueba", destination: "/pitch/lacaja/prueba" },
      // Otro respaldo: qué deja cada línea según el balance en la SSN.
      { source: "/lacaja/lineas", destination: "/pitch/lacaja/lineas" },
      {
        source: "/rl/static/:path*",
        destination: "https://us-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/rl/array/:path*",
        destination: "https://us-assets.i.posthog.com/array/:path*",
      },
      {
        source: "/rl/:path*",
        destination: "https://us.i.posthog.com/:path*",
      },
    ];
  },
  // Todos los links cortos llevan `utm_medium`, para que la columna "medio" del
  // readout de PostHog separe las tres señales de LinkedIn: `social` para los
  // posts (serie y por caso), `profile` para el link del perfil y `dm` para los
  // mensajes directos. Hasta el 12/12/2026 los posts salían sin medio y se
  // mezclaban con el resto en "—".
  //
  // Van como 307 y no como 308: un permanente queda cacheado en el browser para
  // siempre, así que un destino equivocado sería incorregible para quien ya lo
  // visitó. Corren antes que el proxy de next-intl, que si no reescribiría
  // `/r/1` a `/es/r/1`.
  async redirects() {
    return [
      ...Object.entries(SERIE_LINKEDIN).map(([n, destino]) => ({
        source: `/r/${n}`,
        destination: `${destino}?utm_source=linkedin&utm_medium=social&utm_campaign=serie&utm_content=post-${n.padStart(2, "0")}`,
        permanent: false,
      })),
      ...Object.entries(POSTS_DE_CASO).map(([clave, { slug, post }]) => ({
        source: `/r/${clave}`,
        destination: `/projects/${slug}?utm_source=linkedin&utm_medium=social&utm_campaign=${slug}&utm_content=post-${String(post).padStart(2, "0")}`,
        permanent: false,
      })),
      // Mensajes directos. Van aparte de `POSTS_DE_CASO` porque miden otra
      // cosa: no el alcance de un posteo sino si alguien a quien le escribí
      // abrió el caso. `utm_medium=dm` los separa de la serie y del perfil.
      {
        source: "/r/dm1",
        destination:
          "/projects/leqembi-kisunla?utm_source=linkedin&utm_medium=dm&utm_campaign=zs-directo",
        permanent: false,
      },
      // Bio de TikTok: la plataforma permite un solo link en el perfil y se
      // muestra como texto, así que va lo más corto y legible posible. El UTM
      // separa esta señal de la serie de LinkedIn en el panel de analytics.
      {
        source: "/tt",
        destination: "/projects?utm_source=tiktok&utm_content=bio",
        permanent: false,
      },
      // Link del perfil de LinkedIn, mismo criterio que la bio de TikTok.
      //
      // Existe por un hallazgo del 18/08: el post de las 10:00 apuntaba a un
      // caso vía `/r/5`, y las dos sesiones que llegaron de LinkedIn esa mañana
      // entraron a OTROS dos casos, sin UTM. O sea que la gente llega por el
      // perfil y no por el link del primer comentario, y todo el esquema de
      // `utm_content` mide cero por diseño, no por falla.
      //
      // `utm_medium=profile` distingue esta señal permanente de la serie
      // (`utm_campaign=serie`), que es temporal: sin eso, el tráfico del perfil
      // se sumaría a los posts y les inflaría el crédito.
      // despegar-home-app se fundió con despegar-avisame-si-baja el 2026-12-08: las
      // dos versiones cortas contaban la misma prueba de la alerta de precio. El
      // análisis completo sigue en despegar-home-app-analisis, ahora colgado de
      // avisame. Va como permanente, a diferencia de los links cortos de arriba:
      // el destino no cambia y es la señal que Google necesita para pasar la
      // página vieja a la nueva.
      ...["", "/es", "/en"].map((prefijo) => ({
        source: `${prefijo}/projects/despegar-home-app`,
        destination: `${prefijo === "/en" ? "/en" : ""}/projects/despegar-avisame-si-baja`,
        permanent: true,
      })),
      // `/research` está apagada desde mayo (`RESEARCH_ENABLED` en
      // `lib/features.ts`) y respondía 404. Google la encontró igual y la
      // informó en Search Console como "No se ha encontrado (404)" (10/12/2026).
      // Mientras la sección siga apagada, la URL lleva a los casos, que es lo más
      // parecido que hay publicado.
      //
      // Va atada al mismo interruptor: el día que se prenda `RESEARCH_ENABLED`,
      // la redirección desaparece sola y la ruta real vuelve a responder, sin
      // tocar este archivo. Por eso es 307 y no 308: un permanente quedaría
      // cacheado en el browser de quien ya la visitó y le taparía la sección
      // real para siempre.
      ...(RESEARCH_ENABLED
        ? []
        : ["", "/es", "/en"].map((prefijo) => ({
            // `:slug*` acepta cero o más segmentos: cubre `/research` y
            // también `/research/<slug>`.
            source: `${prefijo}/research/:slug*`,
            destination: `${prefijo === "/en" ? "/en" : ""}/projects`,
            permanent: false,
          }))),
      {
        source: "/li",
        destination: "/projects?utm_source=linkedin&utm_medium=profile",
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
      },
      {
        protocol: "https",
        hostname: "ivandujaut.vercel.app",
      },
      {
        protocol: "https",
        hostname: "ivandujaut.com",
      },
    ],
  },
  webpack(config) {
    config.plugins.push(new VeliteWebpackPlugin());
    return config;
  },
};

export default withNextIntl(nextConfig);
