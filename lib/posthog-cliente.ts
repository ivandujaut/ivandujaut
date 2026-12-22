/**
 * El cliente de PostHog que carga `PostHogProvider`, armado con el bundle
 * "slim" y sólo las extensiones que el sitio usa.
 *
 * Es un módulo aparte para importar `extension-bundles` en forma estática. Con
 * un `import()` directo, el bundler tiene que conservar todos los paquetes del
 * archivo (no sabe cuáles se van a leer) y el chunk pesaba 66 KB comprimido, más
 * que lo que el bundle "slim" ahorraba. Importando sólo los nombres usados, el
 * resto se descarta en el build. Este módulo entra entero con `import()`.
 */
import posthog from "posthog-js/dist/module.slim";
import {
  AnalyticsExtensions,
  SessionReplayExtensions,
  ToolbarExtensions,
} from "posthog-js/dist/extension-bundles";

export const extensiones = {
  ...SessionReplayExtensions,
  // El toolbar es el que usa `ui_host`: sin esto, abrirlo desde PostHog no
  // carga nada en el sitio. Pesa menos de 1 KB.
  ...ToolbarExtensions,
  heatmaps: AnalyticsExtensions.heatmaps,
};

export default posthog;
