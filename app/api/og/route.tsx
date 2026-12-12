import { ImageResponse } from "next/og";
import { loadFonts } from "./_components/fonts";
import { PostTemplate } from "./_components/post-template";
import { ProjectTemplate } from "./_components/project-template";
import { DefaultTemplate } from "./_components/default-template";
import { ProfileTemplate } from "./_components/profile-template";
import { verifyOgQuery } from "@/lib/og-sign";

export const runtime = "nodejs";

/**
 * GET /api/og?template=...&[params]
 *
 * Genera una imagen OG dinámica (1200x630) según el template solicitado.
 *
 * Templates disponibles:
 *   - post:    para blog posts (title, description, date, readingTime, tags, coverUrl)
 *   - project: para projects (title, description, stack, status, coverUrl)
 *   - profile: home y /about (covers, count, page)
 *   - default: genérico (title, description, label, coverUrl)
 *
 * Si no se pasa template o es desconocido, usa "default".
 *
 * Ejemplos:
 *   /api/og?template=post&title=Hola&date=Mayo+11&readingTime=5+min
 *   /api/og?template=project&title=FIJI&status=live&stack=Next.js,TypeScript
 *   /api/og?title=Iván+Dujaut&description=Product+Engineer
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const providedSig = searchParams.get("sig");
    searchParams.delete("sig");
    const queryWithoutSig = searchParams.toString();
    if (!verifyOgQuery(queryWithoutSig, providedSig)) {
      return new Response("Forbidden", { status: 403 });
    }

    // Sin límite por IP. Lo había (20 por minuto), pero los que piden estas
    // imágenes en ráfaga son los crawlers (Googlebot, LinkedIn, WhatsApp), que
    // salen de pocas IP: un 429 a Googlebot es una página que queda sin
    // miniatura en Google. El abuso ya lo frena la firma: sólo se generan las
    // URLs que el propio sitio firmó, y la caché de abajo hace que repetirlas
    // no vuelva a ejecutar esta función.

    const template = searchParams.get("template") ?? "default";

    // Cargar fuentes (Archivo + Chivo Mono, las del sitio)
    const fonts = await loadFonts(new URL(request.url).origin);

    // Renderizar el template correspondiente
    const element = renderTemplate(template, searchParams);

    return new ImageResponse(element, {
      width: 1200,
      height: 630,
      fonts,
      // Next manda por defecto `max-age=0, must-revalidate`, así que la CDN no
      // guardaba nada y cada pedido volvía a dibujar la tarjeta (1,5 a 2,5 s).
      // La URL ya identifica el contenido (título, bajada, portada y firma):
      // si algo cambia, cambia la URL. Por eso la CDN la guarda un año, y el
      // navegador un día por si cambia el diseño de la plantilla. Un deploy
      // nuevo vacía la caché de la CDN igual.
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("OG image generation failed:", error);
    return new Response("Failed to generate image", { status: 500 });
  }
}

/**
 * Selecciona y renderiza el template correcto según el param `template`.
 *
 * Cada template recibe sus propios parámetros desde searchParams.
 * Si template es desconocido, cae al default.
 */
function renderTemplate(template: string, params: URLSearchParams) {
  switch (template) {
    case "post":
      return (
        <PostTemplate
          title={params.get("title") ?? "Untitled"}
          description={params.get("description") ?? undefined}
          date={params.get("date") ?? undefined}
          readingTime={params.get("readingTime") ?? undefined}
          tags={parseList(params.get("tags"))}
          coverUrl={params.get("coverUrl") ?? undefined}
          locale={parseLocale(params.get("locale"))}
          theme={parseTheme(params.get("theme"))}
        />
      );

    case "project":
      return (
        <ProjectTemplate
          title={params.get("title") ?? "Untitled"}
          description={params.get("description") ?? undefined}
          tags={parseList(params.get("tags"))}
          status={parseStatus(params.get("status"))}
          kind={parseKind(params.get("kind"))}
          coverUrl={params.get("coverUrl") ?? undefined}
          locale={parseLocale(params.get("locale"))}
          theme={parseTheme(params.get("theme"))}
        />
      );

    case "profile":
      return (
        <ProfileTemplate
          covers={parseList(params.get("covers"))}
          count={parseCount(params.get("count"))}
          page={params.get("page") === "home" ? "home" : "about"}
          locale={parseLocale(params.get("locale"))}
          theme={parseTheme(params.get("theme"))}
        />
      );

    case "default":
    default:
      return (
        <DefaultTemplate
          title={params.get("title") ?? "Iván Dujaut"}
          description={params.get("description") ?? undefined}
          locale={parseLocale(params.get("locale"))}
          theme={parseTheme(params.get("theme"))}
        />
      );
  }
}

/** Un entero positivo, o nada. */
function parseCount(value: string | null): number | undefined {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

/**
 * Parsea un valor coma-separado en array.
 *
 * "react,nextjs,typescript" → ["react", "nextjs", "typescript"]
 * null → []
 */
function parseList(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Valida y parsea el status del project.
 *
 * Solo acepta los valores definidos en ProjectTemplate.
 * Cualquier otro valor retorna undefined.
 */
function parseStatus(
  value: string | null,
): "shipped" | "in-progress" | "archived" | "concept" | undefined {
  if (
    value === "shipped" ||
    value === "in-progress" ||
    value === "archived" ||
    value === "concept"
  ) {
    return value;
  }
  return undefined;
}

function parseKind(value: string | null): "build" | "case-study" | "design" | undefined {
  if (value === "build" || value === "case-study" || value === "design") {
    return value;
  }
  return undefined;
}

/**
 * Valida y parsea el locale.
 *
 * Solo acepta "es" o "en". Default es "es".
 */
function parseLocale(value: string | null): "es" | "en" {
  return value === "en" ? "en" : "es";
}

/**
 * Valida y parsea el theme.
 *
 * Solo acepta "light" o "dark". Default es "light".
 */
function parseTheme(value: string | null): "light" | "dark" {
  return value === "dark" ? "dark" : "light";
}
