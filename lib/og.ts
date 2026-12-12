/**
 * Helpers para construir URLs del endpoint /api/og.
 *
 * Centraliza la lógica de construcción de URLs OG para que cada página
 * solo tenga que llamar al helper correspondiente con los datos del contenido.
 *
 * El endpoint /api/og acepta el parámetro `template` que determina qué layout
 * usar (post, project, default) y otros parámetros específicos del contenido.
 */

import { appendSignature } from "@/lib/og-sign";
import { getProjects } from "@/lib/content";

export function getBaseUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/**
 * Construye URL OG para un blog post.
 */
export function buildPostOgUrl(params: {
  title: string;
  description?: string;
  date?: string;
  readingTime?: number | string;
  tags?: string[];
  coverUrl?: string;
  locale: "es" | "en";
  theme?: "light" | "dark";
}): string {
  const baseUrl = getBaseUrl();
  const searchParams = new URLSearchParams({
    template: "post",
    title: params.title,
    locale: params.locale,
  });

  if (params.theme) {
    searchParams.set("theme", params.theme);
  }

  if (params.description) {
    searchParams.set("description", params.description);
  }
  if (params.date) {
    searchParams.set("date", params.date);
  }
  if (params.readingTime !== undefined) {
    const rt =
      typeof params.readingTime === "number" ? `${params.readingTime} min` : params.readingTime;
    searchParams.set("readingTime", rt);
  }
  if (params.tags && params.tags.length > 0) {
    searchParams.set("tags", params.tags.join(","));
  }
  if (params.coverUrl) {
    searchParams.set("coverUrl", params.coverUrl);
  }

  return `${baseUrl}/api/og?${appendSignature(searchParams).toString()}`;
}

/**
 * Construye URL OG para un project.
 */
/**
 * Qué píldoras lleva la tarjeta que se comparte de un caso.
 *
 * En un caso de estudio el stack no aporta: nadie abre un análisis de Medicare
 * porque esté hecho con matplotlib. Lo que dice algo es el nicho y las cosas
 * que el caso analiza, que es lo que un lector que contrata producto o
 * estrategia está buscando. Es la misma regla que el listado del sitio aplica
 * desde el 19/09/2026 (ver `project-list-item.tsx`), que hasta ahora la
 * tarjeta no seguía: el listado sacó el stack de los casos y la tarjeta lo
 * siguió mostrando.
 *
 * En lo que se construyó el stack sí es parte de lo que se muestra, así que
 * ahí queda.
 */
export function projectCardTags(params: {
  kind?: "build" | "case-study" | "design";
  stack?: string[];
  entityLabels?: string[];
  topicLabel?: string;
}): string[] {
  if (params.kind !== "case-study") return params.stack ?? [];
  return [params.topicLabel, ...(params.entityLabels ?? [])].filter((tag): tag is string =>
    Boolean(tag),
  );
}

export function buildProjectOgUrl(params: {
  title: string;
  description?: string;
  tags?: string[];
  status?: "shipped" | "in-progress" | "archived" | "concept";
  kind?: "build" | "case-study" | "design";
  coverUrl?: string;
  locale: "es" | "en";
  theme?: "light" | "dark";
}): string {
  const baseUrl = getBaseUrl();
  const searchParams = new URLSearchParams({
    template: "project",
    title: params.title,
    locale: params.locale,
  });

  if (params.theme) {
    searchParams.set("theme", params.theme);
  }

  if (params.description) {
    searchParams.set("description", params.description);
  }
  if (params.tags && params.tags.length > 0) {
    searchParams.set("tags", params.tags.join(","));
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.kind) {
    searchParams.set("kind", params.kind);
  }
  if (params.coverUrl) {
    searchParams.set("coverUrl", params.coverUrl);
  }

  return `${baseUrl}/api/og?${appendSignature(searchParams).toString()}`;
}

/**
 * Construye URL OG default (home, about, list pages, 404, etc).
 */
export function buildDefaultOgUrl(params: {
  title?: string;
  description?: string;
  locale: "es" | "en";
  theme?: "light" | "dark";
}): string {
  const baseUrl = getBaseUrl();
  const searchParams = new URLSearchParams({
    template: "default",
    locale: params.locale,
  });

  if (params.theme) {
    searchParams.set("theme", params.theme);
  }
  if (params.title) {
    searchParams.set("title", params.title);
  }
  if (params.description) {
    searchParams.set("description", params.description);
  }

  return `${baseUrl}/api/og?${appendSignature(searchParams).toString()}`;
}

/**
 * Las portadas de la tarjeta de perfil (home y /about): el caso más reciente de
 * cada tema y, en el último lugar, lo último construido. Tres análisis y un
 * producto, que es la frase del hero ("analizo el negocio y construyo el
 * producto") dicha con la obra. Salen ordenadas por fecha, la más nueva
 * primero.
 *
 * No son las cuatro más recientes a propósito: suelen ser de una misma serie
 * (en diciembre de 2026 eran las cuatro de Despegar) y la grilla se leía como
 * un solo tema.
 */
const PROFILE_COVERS = 4;

export function profileCardCovers(locale: "es" | "en"): string[] {
  const conPortada = getProjects(locale).filter((p) => p.cover);
  const construida = conPortada.find((p) => p.kind === "build");
  const temas = new Set<string>();
  const analizadas = conPortada.filter((p) => {
    if (p.kind === "build" || temas.has(p.topic)) return false;
    temas.add(p.topic);
    return true;
  });
  const cupo = construida ? PROFILE_COVERS - 1 : PROFILE_COVERS;
  return [...analizadas.slice(0, cupo), ...(construida ? [construida] : [])]
    .map((p) => buildCoverUrl(p.cover?.src.src))
    .filter((url): url is string => Boolean(url));
}

/**
 * Construye URL OG de perfil, para la home y /about: las portadas de
 * `profileCardCovers` y cuántas piezas hay publicadas. El resto del texto sale
 * de los mensajes del hero. `page` sólo cambia el rótulo de arriba, y se manda
 * únicamente para la home: así la URL de /about no cambió al sumarse.
 */
export function buildProfileOgUrl(params: {
  locale: "es" | "en";
  page?: "home" | "about";
  theme?: "light" | "dark";
}): string {
  const baseUrl = getBaseUrl();
  const covers = profileCardCovers(params.locale);
  const searchParams = new URLSearchParams({
    template: "profile",
    locale: params.locale,
    count: String(getProjects(params.locale).length),
  });
  if (params.page === "home") {
    searchParams.set("page", "home");
  }
  if (params.theme) {
    searchParams.set("theme", params.theme);
  }
  if (covers.length > 0) {
    searchParams.set("covers", covers.join(","));
  }

  return `${baseUrl}/api/og?${appendSignature(searchParams).toString()}`;
}

/**
 * Formatea una fecha según locale para mostrar en OG y metadata.
 */
export function formatOgDate(date: string | Date, locale: "es" | "en"): string {
  return new Date(date).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Construye URL absoluta para el cover de un post.
 * El cover viene de Velite como path relativo (/static/...), lo convertimos
 * a URL absoluta usando el dominio configurado.
 */
export function buildCoverUrl(coverSrc: string | undefined): string | undefined {
  if (!coverSrc) return undefined;
  const baseUrl = getBaseUrl();
  // Si ya es absoluta, devolverla tal cual
  if (coverSrc.startsWith("http")) return coverSrc;
  return `${baseUrl}${coverSrc}`;
}
