"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { conPostHog, isAnalyticsEnabled, posthogListo } from "@/lib/analytics";

/**
 * Inicializa PostHog y emite los pageviews.
 *
 * Decisiones que conviene no revertir sin pensarlas:
 *
 * - **Sin cookies.** La persistencia va en `sessionStorage`, igual que ya hace
 *   `ReadTracker` para deduplicar. Sin cookies no hace falta cartel de
 *   consentimiento, que es lo que hoy permite que el sitio no tenga ninguno. El
 *   costo es no reconocer al mismo visitante entre sesiones distintas; el
 *   embudo dentro de una sesión, que es lo que se quiere medir, queda intacto.
 * - **Sin autocapture.** Captura cada clic del DOM con selectores genéricos y
 *   llena el proyecto de ruido en el que después hay que pescar. Los eventos de
 *   este sitio son explícitos y están tipados en `lib/analytics.ts`.
 * - **Session replay con todo el texto enmascarado.** Es la captura más invasiva
 *   de PostHog, así que se graba la forma y no el contenido: dónde se hace
 *   scroll, dónde se frena, qué se clickea y en qué orden se recorre un caso.
 *   El texto de la página, los inputs y los atributos van enmascarados, y no se
 *   captura ni red ni consola. Con eso la grabación no guarda datos personales
 *   y el sitio sigue sin necesitar cartel de consentimiento, que es la razón por
 *   la que tampoco usa cookies. Si alguna vez se quiere ver el texto real, eso
 *   ya es otra decisión y arrastra el cartel.
 * - **Pageview manual.** El automático solo dispara en la carga inicial: con el
 *   App Router, navegar entre casos no cuenta ninguno.
 * - **Carga diferida.** `posthog-js` entra con `import()` después del evento
 *   `load`, en un momento ocioso. Importado estático era el chunk más grande de
 *   la home (388 KB sin comprimir, 132 KB por la red) y bajaba junto con el resto
 *   del JavaScript, compitiendo con la portada, que es el LCP en celular. Encima
 *   el `init` disparaba la grabadora de sesiones (otros 78 KB). PageSpeed medía
 *   94 en móvil con un LCP de 3,0 s (12/12/2026) y anotaba los dos archivos como
 *   JavaScript sin usar. Lo que se emite antes del `init` no se pierde: espera
 *   en la cola de `conPostHog` (`lib/analytics.ts`).
 */
function PostHogPageview() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!isAnalyticsEnabled() || !pathname) return;
    // La URL se arma a mano porque PostHog toma `window.location` en el momento
    // del capture, y en una navegación del App Router puede ir una render atrás.
    // Con la carga diferida, además, el pageview de la primera página sale
    // cuando PostHog termina de cargar: la URL y la hora se fijan ahora.
    const query = searchParams?.toString();
    const $current_url = `${window.location.origin}${pathname}${query ? `?${query}` : ""}`;
    const timestamp = new Date();
    conPostHog((posthog) => posthog.capture("$pageview", { $current_url }, { timestamp }));
  }, [pathname, searchParams]);

  return null;
}

/**
 * Corre `fn` cuando la página terminó de cargar y el hilo principal está libre.
 * El `timeout` pone un techo: en un celular ocupado `requestIdleCallback` puede
 * tardar mucho, y la medición no puede esperar indefinidamente. Safari no tiene
 * `requestIdleCallback`; ahí alcanza con salir del evento `load`.
 */
function cuandoTermineDeCargar(fn: () => void): () => void {
  let idle: number | undefined;
  let timer: number | undefined;
  const programar = () => {
    if ("requestIdleCallback" in window) idle = window.requestIdleCallback(fn, { timeout: 3000 });
    else timer = setTimeout(fn, 0) as unknown as number;
  };
  if (document.readyState === "complete") programar();
  else window.addEventListener("load", programar, { once: true });
  return () => {
    window.removeEventListener("load", programar);
    if (idle !== undefined) window.cancelIdleCallback(idle);
    if (timer !== undefined) clearTimeout(timer);
  };
}

/** Un solo `init` por carga, aunque el efecto corra dos veces (Strict Mode). */
let iniciado = false;

async function iniciarPostHog(key: string) {
  if (iniciado) return;
  iniciado = true;
  const { default: posthog } = await import("posthog-js");

  posthog.init(key, {
    // Proxy en el propio dominio (ver los rewrites de `next.config.ts`): sin
    // esto los bloqueadores se comen buena parte del tráfico técnico, que es
    // justamente el perfil que interesa medir.
    api_host: "/rl",
    // El host real, solo para que los links del toolbar apunten bien.
    ui_host: "https://us.posthog.com",
    persistence: "sessionStorage",
    person_profiles: "identified_only",
    autocapture: false,
    capture_pageview: false,
    disable_session_recording: false,
    session_recording: {
      // Enmascarado total del contenido. `maskTextSelector: "*"` alcanza a
      // todo el texto de la página, no solo a los inputs: la grabación queda
      // como una silueta del layout, que es lo que hace falta para ver
      // recorrido y atención sin guardar lo que la persona leyó ni escribió.
      maskTextSelector: "*",
      maskAllInputs: true,
      // Los atributos NO se enmascaran (desde el 11/09/2026). Con
      // `maskAllElementAttributes: true` se borraban también `class` y
      // `src`, y la grabación se reproducía sin CSS: links azules
      // subrayados, imágenes como cajas grises, todo apilado. La primera
      // lectura de replays del sitio diagnosticó "tres cajas de imagen
      // tapan los casos en móvil" sobre ese artefacto; el índice real no
      // tiene ninguna caja. En un sitio de contenido público los atributos
      // no llevan datos personales: lo personal es el texto, y ese sigue
      // enmascarado.
      maskAllElementAttributes: false,
      // Red y consola también están apagadas en el proyecto de PostHog. Van
      // fijadas acá por el mismo criterio que el resto de la config: el
      // cliente gana sobre el servidor y no queremos depender de un ajuste
      // del dashboard que nadie recuerda por qué está.
      recordHeaders: false,
      recordBody: false,
      recordCrossOriginIframes: false,
    },
    // Los de abajo vienen prendidos en la configuración REMOTA del
    // proyecto, heredada de un producto anterior, y por eso se descargaban sus
    // módulos en cada carga. Apagarlos acá gana sobre el servidor y evita
    // depender de un ajuste del dashboard que nadie recuerda por qué está.
    //
    // web vitals: se pisa con Speed Insights de Vercel, que ya mide lo mismo
    // mejor. En `posthog-js`, si el cliente manda un booleano, prevalece sobre
    // el flag del servidor (ver el getter `isEnabled` del módulo).
    capture_performance: false,
    // No hay ninguna encuesta y el motor pesa en cada carga.
    disable_surveys: true,
    // Manda un evento por cada clic que no produce efecto. Es ruido que nadie
    // pidió en un proyecto donde cada evento está porque alguien lo decidió.
    capture_dead_clicks: false,
    // Heatmaps SÍ se quiere: es la única forma de ver dónde interactúa la gente
    // dentro de un caso, que es una pregunta que los eventos no contestan.
    // Va explícito en `true` y no heredado del servidor: el resto de la config
    // de captura se decide acá, y este flag no debería ser la excepción que
    // depende de un ajuste del dashboard.
    //
    // Consecuencia conocida: con heatmaps activo, `dead-clicks-autocapture.js`
    // se descarga en cada carga aunque `capture_dead_clicks` esté en false,
    // porque el módulo de heatmaps instancia el suyo propio con el `isEnabled`
    // fijo en `true` (`new an(this.instance, nn, ...)`, con `nn = () => true`).
    // No implica eventos de más: el handler que le pasa (`this.ke(evento,
    // "deadclick")`) alimenta el mapa en vez de emitir `$dead_click`.
    capture_heatmaps: true,
  });
  posthogListo(posthog);
}

export function PostHogProvider() {
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    // `isAnalyticsEnabled` incluye el filtro de agentes que no son lectores (ver
    // `lib/analytics.ts`). Se corta acá, antes de `init`, para que esos agentes
    // no lleguen a cargar la librería ni a emitir el `$pageview`.
    if (!key || !isAnalyticsEnabled()) return;

    return cuandoTermineDeCargar(() => void iniciarPostHog(key));
  }, []);

  // `useSearchParams` obliga a un límite de Suspense o toda la página se vuelve
  // dinámica en el build.
  return (
    <Suspense fallback={null}>
      <PostHogPageview />
    </Suspense>
  );
}
