"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { conPostHog, isAnalyticsEnabled, posthogListo } from "@/lib/analytics";
import { cuandoTermineDeCargar } from "@/lib/carga-diferida";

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
 * - **El replay arranca con el primer gesto.** La grabadora (83 KB más el
 *   snapshot completo del DOM) era la tarea larga más pesada después de la
 *   carga: dos tercios del TBT de 200 ms que medía PageSpeed (21/12/2026). Se
 *   espera al primer scroll, toque, clic o tecla. Lo que se pierde son las
 *   visitas que se van sin tocar nada, cuyo replay era una pantalla quieta; el
 *   `$pageview` de esas visitas sigue llegando. El arranque va en un momento
 *   ocioso después del gesto, para no sumarle el snapshot a la respuesta del
 *   clic.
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
 * Gestos que cuentan como "la persona está usando la página". El scroll va
 * porque leer un caso es, sobre todo, scrollear; `touchstart` y `wheel` lo
 * adelantan un poco en celular y en escritorio.
 */
const GESTOS = ["scroll", "wheel", "touchstart", "pointerdown", "keydown"] as const;

/** Corre `fn` una sola vez, con el primer gesto. Devuelve la limpieza. */
function alPrimerGesto(fn: () => void): () => void {
  const quitar = () => {
    for (const gesto of GESTOS) window.removeEventListener(gesto, alGesto, { capture: true });
  };
  function alGesto() {
    quitar();
    fn();
  }
  for (const gesto of GESTOS) {
    window.addEventListener(gesto, alGesto, { capture: true, passive: true });
  }
  return quitar;
}

/** `requestIdleCallback` con techo de 1 s; en Safari, la tarea siguiente. */
function cuandoEsteOcioso(fn: () => void) {
  if ("requestIdleCallback" in window) window.requestIdleCallback(fn, { timeout: 1000 });
  else setTimeout(fn, 0);
}

/** Un solo `init` por carga, aunque el efecto corra dos veces (Strict Mode). */
let iniciado = false;

async function iniciarPostHog(key: string) {
  if (iniciado) return;
  iniciado = true;
  // Bundle "slim" con sólo las extensiones que este sitio usa. El completo trae
  // autocapture, encuestas, flags, experimentos, errores, logs y web vitals,
  // todo apagado más abajo o sin uso en el proyecto (la config remota dice
  // `hasFeatureFlags: false` y la grabación no tiene flag vinculado). Medido el
  // 21/12/2026 en el build: 117 KB por la red el completo contra 70 KB así, y
  // en Lighthouse su evaluación era una de las dos tareas largas que sumaban el
  // TBT de 200 ms en móvil (la otra es la grabadora de sesiones). Si algún día
  // se prende una función de la lista de arriba, hay que
  // sumar su paquete de `extension-bundles` en `lib/posthog-cliente.ts` o no va
  // a hacer nada.
  const { default: posthog, extensiones } = await import("@/lib/posthog-cliente");

  posthog.init(key, {
    extensionClasses: extensiones,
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
    // Apagado al iniciar: lo prende `alPrimerGesto` (ver arriba por qué).
    disable_session_recording: true,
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

    const cancelarCarga = cuandoTermineDeCargar(() => void iniciarPostHog(key));
    // Se escucha desde ya, no después del `init`: si el gesto llega antes de
    // que PostHog termine de cargar, `conPostHog` lo guarda hasta entonces.
    const cancelarGesto = alPrimerGesto(() =>
      conPostHog((posthog) => cuandoEsteOcioso(() => posthog.startSessionRecording())),
    );
    return () => {
      cancelarCarga();
      cancelarGesto();
    };
  }, []);

  // `useSearchParams` obliga a un límite de Suspense o toda la página se vuelve
  // dinámica en el build.
  return (
    <Suspense fallback={null}>
      <PostHogPageview />
    </Suspense>
  );
}
