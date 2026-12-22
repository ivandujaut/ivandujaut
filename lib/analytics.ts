/**
 * Capa fina sobre PostHog. Existe para que ningún componente importe
 * `posthog-js` directamente: así el proveedor se puede cambiar tocando solo
 * este archivo, y los componentes siguen hablando de eventos de producto.
 *
 * Todo es no-op si falta `NEXT_PUBLIC_POSTHOG_KEY` (desarrollo local, previews
 * sin configurar). Medir de menos es preferible a romper la página por una
 * variable ausente.
 *
 * `posthog-js` no se importa acá: entra con `import()` desde `PostHogProvider`
 * cuando la página ya cargó (ver ahí por qué). Sólo se importa el tipo, que no
 * suma bytes al bundle. Sale del bundle "slim", que es el que se carga.
 */
import type { PostHog } from "posthog-js/dist/module.slim";

/**
 * El cliente ya inicializado, cuando llegue.
 *
 * Hasta el 21/12/2026 `posthog-js` se importaba estático y los eventos emitidos
 * antes del `init` se descartaban sin aviso (ver el comentario de
 * `PitchTracker`). Con la carga diferida esa ventana pasó a ser de segundos, así
 * que ahora todo lo que se emite antes queda esperando esta promesa y sale en el
 * mismo orden en que se pidió.
 */
let resolverCliente: (cliente: PostHog) => void = () => {};
const cliente = new Promise<PostHog>((resolve) => {
  resolverCliente = resolve;
});

/** Lo llama `PostHogProvider` una sola vez, después del `init`. */
export function posthogListo(instancia: PostHog): void {
  resolverCliente(instancia);
}

/** Corre `fn` con el cliente ya inicializado; si todavía no está, espera. */
export function conPostHog(fn: (cliente: PostHog) => void): void {
  void cliente.then(fn);
}

/**
 * Eventos del portfolio. La lista es cerrada a propósito: un string libre en
 * cada llamada termina en `demo_click`, `click_demo` y `demoClicked` midiendo
 * lo mismo, y el embudo deja de cerrar.
 */
export type AnalyticsEvent =
  /** Alguien abrió una pieza. Equivale al contador `views`. */
  | "content_viewed"
  /**
   * Alguien la leyó de verdad: 75% del artículo recorrido MÁS el piso de tiempo
   * con la pestaña visible. La definición vive en `ReadTracker`, no acá, y es
   * deliberadamente más exigente que un pageview.
   */
  | "content_read"
  /** Terminó una segunda pieza en la misma sesión. Se acredita a la primera. */
  | "content_continued"
  /**
   * Cruzó un hito de profundidad (25/50/75/100). Existe porque `content_read`
   * es binario: sin estos hitos, el que se va en el título y el que se va en el
   * 70% son el mismo dato, y son problemas de copy opuestos.
   */
  | "content_progress"
  /**
   * Pasó el `<Abstract>` y entró al cuerpo. Aísla la pregunta del gancho (el
   * resumen) de la del desarrollo: sin esto, un abandono temprano no dice cuál
   * de los dos falló.
   */
  | "content_abstract_passed"
  /**
   * Se fue sin terminar, con la profundidad máxima alcanzada. Es lo único que
   * ve al que abandona antes del primer hito, que es justo el grupo invisible.
   */
  | "content_exit"
  /** Clic a una prueba: la demo desplegada, el repo, el Figma. */
  | "proof_click"
  /**
   * Clic a una vía de contacto: mail revelado, Calendly, LinkedIn. También el
   * CV, que es el paso previo a escribir, en dos tiempos: `kind: "cv"` es el
   * botón que abre la vista previa en `/cv`, y `kind: "cv-download"` es la
   * descarga desde ahí. El `href` dice en qué idioma.
   */
  | "contact_click"
  /** Compartió una pieza. */
  | "share_click"
  /**
   * Clic en la tarjeta de una pieza (`slug`) desde una superficie (`surface`):
   * `home`, `index` o `next` (las vecinas al pie de un caso) para los casos,
   * `blog-index` para los posts. El `href` que agrega el `ClickTracker` dice de
   * qué sección es, así que el slug no necesita prefijo. Existe porque el
   * índice era la fuga principal del sitio (10/09/2026: 3 de 21 sesiones que
   * aterrizaban ahí abrían un caso, y los replays mostraban gente recorriendo
   * la lista entera sin clickear) y un pageview no dice qué tarjeta se eligió
   * ni desde dónde.
   */
  | "card_click"
  /**
   * Clic al ícono del feed en el footer (`surface: "footer"`). Sin cookies ni
   * lista de correo, el feed es el único modo de volver al sitio que no pasa
   * por LinkedIn, y la pregunta que contesta es si alguien lo usa.
   *
   * El 19/09/2026 dejó de medirse en el índice, el blog y el cierre del caso:
   * ahí había una línea que explicaba cómo suscribirse, y se sacó porque le
   * hablaba a una minoría con vocabulario que el resto no tiene por qué
   * conocer ("pegá la dirección en tu lector"). Quien usa RSS busca el ícono.
   */
  | "feed_click"
  /**
   * Uso del filtro por mercado del índice (`action: "market"`, con el mercado
   * elegido en `facet`) y del "ver todo" que despliega el resto
   * (`action: "expand"`).
   *
   * Existe desde el 18/11/2026, con el filtro. La pregunta que contesta es si
   * alguien lo toca: si el visitante se queda siempre en el mercado con el que
   * abre la página, el filtro no está eligiendo nada y lo que importa es sólo
   * cuál es el primero.
   */
  | "filter_click"
  /**
   * Clic hacia quién escribe un caso: la firma del encabezado
   * (`surface: "case-byline"`) o el bloque de autor al terminar el cuerpo
   * (`surface: "case-author"`), los dos hacia /about, con el `slug` del caso.
   *
   * Existe desde el 23/11/2026. En los dos meses anteriores, de 224 sesiones
   * que entraron a un caso desde un buscador, 83 lo leyeron entero y ninguna
   * fue a /about ni al CV: el caso no decía quién lo escribió. La medición y el
   * corte están en `data/metricas/2026-11-23-medicion-bloque-autor.md`.
   */
  | "author_click"
  /**
   * Hasta dónde llegó el lector en una página que no es un artículo
   * (`page`, `section`). Lo emite `SectionTracker` por hitos con nombre, no
   * por porcentaje del alto, para que la serie siga siendo comparable cuando
   * la página se reescribe.
   *
   * Existe desde el 18/11/2026, con la reestructuración de /about en "lo que
   * hice, lo que hago, lo que quiero". La línea de base que quiere mover es
   * dura: en 120 días la página tuvo 37 visitas y cero `contact_click`, con
   * el hero de la home haciendo 6 en el mismo período. Sin esto no se puede
   * saber si el problema es que no llegan al final o que llegan y no les
   * interesa, que son arreglos opuestos.
   */
  | "section_seen"
  /**
   * Lectura de las páginas de pitch (`/pitch/*` y sus alias cortos), medida por
   * `PitchTracker`. Llevan `company` y `page` en vez de `slug` y `locale`: no son
   * piezas del sitio sino páginas privadas por empresa, y mezclarlas con los
   * eventos `content_*` ensuciaría el embudo de los casos.
   *
   * - `pitch_viewed`: abrió la página.
   * - `pitch_progress`: cruzó 25/50/75/100% del alto (`depth`).
   * - `pitch_section`: llegó a una sección (`section`, `position`).
   * - `pitch_exit`: se fue (`depth_max`, `seconds_visible`, `last_section`).
   */
  | "pitch_viewed"
  | "pitch_progress"
  | "pitch_section"
  | "pitch_exit";

/**
 * Agentes que no son lectores.
 *
 * - `Claude/`: el navegador embebido de la app de escritorio de Claude. Dispara
 *   cada vez que se abre un link del sitio desde una conversación, que en un
 *   repo donde el sitio se trabaja con un agente es todo el tiempo.
 * - `Shap-User`: un crawler.
 *
 * El 18/08/2026, entre los dos generaron el 43% de los eventos del día (22 de
 * 51). El problema no es solo el volumen: la única sesión de todo ese día que
 * llegó con el `utm_content` de la serie de LinkedIn puesto era la app de
 * Claude, no un lector. Sin este filtro, el primer dato de atribución de la
 * campaña era tráfico propio.
 *
 * Va acá y no en los `test_account_filters` del proyecto porque esos solo se
 * aplican a los insights que tienen el toggle prendido: no limpian el explorador
 * de eventos ni las consultas HogQL, que es donde se hace el análisis. Filtrar
 * en origen además no gasta cuota ni deja los eventos en la base.
 */
const AGENTES_NO_LECTORES = [/Claude\//, /Shap-User/];

function esAgenteLector(): boolean {
  // Durante el render en servidor no hay `navigator`. Devolver `false` es lo
  // correcto igual: todo lo que emite eventos corre en el cliente.
  if (typeof navigator === "undefined") return false;
  // Chrome automatizado (Playwright, Puppeteer, escáneres de links) se declara
  // con `webdriver`. En la primera lectura de PostHog (10/09/2026), 11 de 154
  // sesiones venían de un mismo datacenter en Virginia con UA de Chrome normal,
  // una página cada una y cero segundos: ese tráfico no lo corta el UA, lo
  // corta esto.
  if (navigator.webdriver) return false;
  return !AGENTES_NO_LECTORES.some((agente) => agente.test(navigator.userAgent));
}

/**
 * Marca en `localStorage` que este navegador es del autor.
 *
 * El filtro de agentes de arriba corta la app de escritorio, pero no el Chrome
 * ni el teléfono con los que se trabaja sobre el sitio. En los primeros 24 días
 * de medición (18/08 al 10/09/2026), 82 de 154 sesiones salían de la ciudad del
 * autor y dos escritorios solos sumaban 42: cualquier número del dashboard
 * estaba inflado al doble.
 *
 * Va en `localStorage` y no en una cookie para no arrastrar el cartel de
 * consentimiento que el sitio hoy no necesita. Se pone al visitar `/stats` con
 * la clave correcta, que es algo que solo hace el autor, así que no hay que
 * acordarse de ningún paso manual: el primer vistazo a las estadísticas desde
 * un dispositivo nuevo lo excluye para siempre.
 */
export const CLAVE_TRAFICO_PROPIO = "trafico-propio";

export function esTraficoPropio(): boolean {
  try {
    return localStorage.getItem(CLAVE_TRAFICO_PROPIO) === "1";
  } catch {
    // `localStorage` puede tirar en modo privado o con almacenamiento
    // bloqueado. Sin marca legible, se mide: preferible a perder lectores.
    return false;
  }
}

/** Excluye este navegador de la medición. Idempotente. */
export function marcarTraficoPropio(): boolean {
  try {
    localStorage.setItem(CLAVE_TRAFICO_PROPIO, "1");
    return true;
  } catch {
    return false;
  }
}

export function isAnalyticsEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY) && esAgenteLector() && !esTraficoPropio();
}

interface TrackOptions {
  /**
   * `sendBeacon` para lo que se emite mientras la página se está yendo: una
   * request normal se cancela al descargar el documento y el evento se pierde,
   * que es exactamente el caso de `content_exit`.
   */
  transport?: "XHR" | "sendBeacon";
}

/** Emite un evento. Silencioso si PostHog no está configurado. */
export function track(
  event: AnalyticsEvent,
  properties?: Record<string, unknown>,
  options?: TrackOptions,
): void {
  if (!isAnalyticsEnabled()) return;
  // La URL y la hora se toman ahora y no cuando sale el evento: si espera en la
  // cola de `conPostHog`, PostHog las leería segundos después, quizá con el
  // lector ya en otra página.
  const $current_url = window.location.href;
  const timestamp = new Date();
  conPostHog((posthog) =>
    posthog.capture(event, { $current_url, ...properties }, { ...options, timestamp }),
  );
}
