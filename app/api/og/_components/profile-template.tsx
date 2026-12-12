/* eslint-disable @next/next/no-img-element */
import { Logo, Background, getTokens, type OgTheme } from "./shared";
import esMessages from "@/messages/es.json";
import enMessages from "@/messages/en.json";

/**
 * Nombre, rol, frase y credenciales salen del hero de la home, no de una copia
 * local: es la misma presentación, y si cambia allá tiene que cambiar acá.
 */
const HERO = {
  es: esMessages.home.hero,
  en: enMessages.home.hero,
} as const;

/** En /about, el rótulo de arriba es el de la navegación, por la misma razón. */
const ABOUT_LABEL = {
  es: esMessages.common.navigation.about,
  en: enMessages.common.navigation.about,
} as const;

/** Esta frase no existe en el sitio, así que vive acá. */
function countLabel(count: number, locale: "es" | "en") {
  return locale === "es"
    ? `${count} casos y proyectos publicados`
    : `${count} published cases and projects`;
}

/**
 * Verde del punto de "Disponible": el `emerald-500` del hero, que también es el
 * de "en vivo" en las tarjetas de los casos.
 */
const AVAILABLE_DOT = "#10b981";

interface ProfileTemplateProps {
  covers?: string[];
  count?: number;
  /** Sólo cambia el rótulo de arriba. */
  page?: "home" | "about";
  locale?: "es" | "en";
  theme?: OgTheme;
}

/**
 * Tarjeta de perfil, para la home y /about.
 *
 * Antes las dos usaban la plantilla default, que es sólo texto: el título a
 * 96px y la bajada abajo. Eran las únicas tarjetas del sitio sin imagen, y las
 * que más se comparten para presentarse.
 *
 * El lado visual no es una foto (no hay una en el sitio) sino la obra: cuatro
 * portadas elegidas en `profileCardCovers` (`lib/og.ts`). Es el orden de /about
 * desde el PR #206, el trabajo primero y el CV como respaldo, llevado a la
 * tarjeta.
 *
 * Lo único que distingue a las dos es el rótulo de arriba: en /about,
 * "Acerca de"; en la home, lo que el hero muestra al lado del nombre
 * ("Argentina", y "Disponible" con el punto verde). El bloque violeta desplazado detrás
 * es el mismo de las tarjetas de los casos, para que se lean como una familia.
 *
 * Con menos de cuatro portadas la grilla se arma con las que haya; sin
 * ninguna, el texto ocupa el ancho completo.
 */
export function ProfileTemplate({
  covers = [],
  count,
  page = "about",
  locale = "es",
  theme = "light",
}: ProfileTemplateProps) {
  const tokens = getTokens(theme);
  const hero = HERO[locale];
  const tiles = covers.slice(0, 4);
  const hasCovers = tiles.length > 0;

  return (
    <Background theme={theme}>
      <div style={{ display: "flex", width: "100%", height: "100%" }}>
        {/* Izquierda: quién es */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: hasCovers ? "52%" : "100%",
            padding: "56px 48px 56px 64px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Logo theme={theme} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                fontSize: 18,
                color: tokens.fgMuted,
                fontFamily: "ChivoMono",
                fontWeight: 500,
                letterSpacing: "0.04em",
              }}
            >
              {page === "home" ? (
                <div style={{ display: "flex", alignItems: "center" }}>
                  <span style={{ marginRight: 20 }}>{hero.location.toUpperCase()}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div
                      style={{
                        display: "flex",
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        background: AVAILABLE_DOT,
                      }}
                    />
                    <span>{hero.available.toUpperCase()}</span>
                  </div>
                </div>
              ) : (
                <span>{ABOUT_LABEL[locale].toUpperCase()}</span>
              )}
            </div>
          </div>

          <div style={{ display: "flex", flex: 1, minHeight: 24 }} />

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h1
              style={{
                fontSize: 76,
                fontWeight: 700,
                color: tokens.fg,
                lineHeight: 1,
                letterSpacing: "-0.045em",
                margin: 0,
                fontFamily: "Archivo",
              }}
            >
              {hero.name}
            </h1>
            <span
              style={{
                fontSize: 32,
                fontWeight: 600,
                color: tokens.accent,
                fontFamily: "Archivo",
                letterSpacing: "-0.02em",
              }}
            >
              {hero.role}
            </span>
            <p
              style={{
                fontSize: 26,
                fontWeight: 400,
                color: tokens.fgMuted,
                lineHeight: 1.35,
                margin: "8px 0 0 0",
                fontFamily: "Archivo",
              }}
            >
              {hero.tagline}
            </p>
            <span
              style={{
                fontSize: 18,
                color: tokens.fgMuted,
                fontFamily: "ChivoMono",
                fontWeight: 400,
                marginTop: 8,
              }}
            >
              {hero.credentials}
            </span>
          </div>

          <div style={{ display: "flex", flex: 1, minHeight: 24 }} />

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {count ? (
              <span
                style={{
                  fontSize: 22,
                  color: tokens.fg,
                  fontFamily: "Archivo",
                  fontWeight: 600,
                }}
              >
                {countLabel(count, locale)}
              </span>
            ) : null}
            <span
              style={{
                fontSize: 18,
                color: tokens.fgMuted,
                fontFamily: "Archivo",
                fontWeight: 400,
              }}
            >
              ivandujaut.com
            </span>
          </div>
        </div>

        {/* Derecha: la obra */}
        {hasCovers && (
          <div
            style={{
              display: "flex",
              width: "48%",
              height: "100%",
              padding: "56px 56px 56px 0",
            }}
          >
            <div
              style={{
                display: "flex",
                width: "100%",
                height: "100%",
                position: "relative",
              }}
            >
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  top: 16,
                  left: 16,
                  width: "100%",
                  height: "100%",
                  background: tokens.accent,
                  borderRadius: 12,
                }}
              />
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  width: "100%",
                  height: "100%",
                  gap: 8,
                  padding: 8,
                  background: tokens.bg,
                  borderRadius: 12,
                  border: `1px solid ${tokens.border}`,
                  position: "relative",
                }}
              >
                {tiles.map((src, i) => (
                  <img
                    key={`${src}-${i}`}
                    src={src}
                    alt=""
                    width={tiles.length === 1 ? 486 : 239}
                    height={tiles.length <= 2 ? 500 : 246}
                    style={{
                      width: tiles.length === 1 ? 486 : 239,
                      height: tiles.length <= 2 ? 500 : 246,
                      objectFit: "cover",
                      borderRadius: 8,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Background>
  );
}
