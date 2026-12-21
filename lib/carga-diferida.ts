/**
 * Código que la página necesita, pero no para pintarse.
 *
 * El LCP simulado de Lighthouse suma todo lo que empieza a bajar antes de que
 * se pinte la imagen de portada, y los scripts de Next salen todos desde el
 * `<head>`. Cada chunk que se queda en la carga inicial compite con la
 * portada. Lo que solo hace falta al interactuar (los menús con Radix, las
 * animaciones de íconos con `motion`) entra con `import()` después del `load`,
 * en un momento ocioso, o antes si la persona toca el control.
 */

/**
 * Corre `fn` cuando la página terminó de cargar y el hilo principal está libre.
 * El `timeout` pone un techo: en un celular ocupado `requestIdleCallback` puede
 * tardar mucho, y la medición no puede esperar indefinidamente. Safari no tiene
 * `requestIdleCallback`; ahí alcanza con salir del evento `load`.
 */
export function cuandoTermineDeCargar(fn: () => void): () => void {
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

export type CargaDiferida<M> = {
  /** Pide el módulo. Llamarla varias veces baja una sola vez. */
  cargar: () => Promise<M | undefined>;
  /** El módulo si ya llegó; `undefined` si no. */
  leer: () => M | undefined;
  suscribir: (oyente: () => void) => () => void;
};

/**
 * Envuelve un `import()` para que varios componentes lo compartan: lo piden
 * cuando quieren (ocio, hover, foco, toque) y todos se enteran cuando llega.
 * Se declara a nivel de módulo, con la ruta escrita, para que el bundler
 * arme el chunk aparte.
 */
export function crearCargaDiferida<M>(loader: () => Promise<M>): CargaDiferida<M> {
  let modulo: M | undefined;
  let pedido: Promise<M | undefined> | undefined;
  const oyentes = new Set<() => void>();

  return {
    cargar() {
      pedido ??= loader().then(
        (m) => {
          modulo = m;
          oyentes.forEach((oyente) => oyente());
          return m;
        },
        () => {
          // Un chunk que no bajó (red caída, deploy nuevo) no puede dejar el
          // control muerto para siempre: el próximo pedido vuelve a intentar.
          pedido = undefined;
          return undefined;
        },
      );
      return pedido;
    },
    leer: () => modulo,
    suscribir(oyente) {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
  };
}
