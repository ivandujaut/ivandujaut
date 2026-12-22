import type { Messages } from "next-intl";

// Los namespaces que leen los componentes de cliente (`"use client"` con
// `useTranslations`). Sólo esos viajan al navegador: el resto se usa en el
// servidor y ya llega renderizado en el HTML.
//
// Antes el provider mandaba el JSON entero (~16 KB por idioma, repetido en el
// payload de RSC de cada página). Si un componente de cliente nuevo usa otro
// namespace, va acá; si falta, next-intl muestra la clave en vez del texto.
const NAMESPACES_DE_CLIENTE = [
  "common.navigation",
  "common.a11y",
  "common.share",
  "common.notFound",
  "common.language",
  "common.theme",
  "common.mdx",
  "projects.index",
] as const;

type Arbol = { [clave: string]: unknown };

export function mensajesDeCliente(mensajes: Messages): Arbol {
  const salida: Arbol = {};
  for (const ruta of NAMESPACES_DE_CLIENTE) {
    const partes = ruta.split(".");
    let origen: unknown = mensajes;
    for (const parte of partes) origen = (origen as Arbol | undefined)?.[parte];
    if (origen === undefined) continue;
    let destino = salida;
    for (const parte of partes.slice(0, -1)) destino = (destino[parte] ??= {}) as Arbol;
    destino[partes.at(-1)!] = origen;
  }
  return salida;
}
