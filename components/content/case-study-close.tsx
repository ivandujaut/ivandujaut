import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import { LinkedinIcon, Mail01Icon } from "@hugeicons/core-free-icons";
import { ObfuscatedEmailTrigger } from "@/components/common/obfuscated-email-trigger";
import { Eyebrow } from "@/components/ui/eyebrow";

interface CaseStudyCloseProps {
  locale: "es" | "en";
  /**
   * Si arriba está la tarjeta del análisis completo. En ese caso el botón
   * lleno de la pantalla es "Ver el análisis completo" y el de contestar baja
   * a secundario: un solo primario por pantalla.
   */
  hasAnalysis?: boolean;
  /** La pregunta propia del caso (`question` en el frontmatter). */
  question?: string;
  /**
   * Si el caso es un producto propio (`subject: "own"`). El texto de abajo de la
   * pregunta dice "lo armo desde afuera de la industria", que en Parcialito o el
   * bot es falso: ahí el autor es el que estuvo adentro.
   */
  own?: boolean;
}

const PRINCIPAL =
  "inline-flex items-center gap-1.5 rounded-md border border-transparent bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90";
// Relleno suave y no sólo borde: debajo de la tarjeta del análisis, con su
// botón oscuro, uno con borde fino se percibía más bajo aunque mida lo mismo.
const SECUNDARIO =
  "inline-flex items-center gap-1.5 rounded-md border border-foreground/15 bg-foreground/7 px-4 py-2 text-sm transition-colors hover:bg-foreground/12";

/**
 * La pregunta del caso trae, por regla, una oración que plantea la tensión y
 * después la pregunta abierta ("Parcialito deja que la IA corrija... ¿Hasta
 * dónde...?"). Como título entero son cuatro renglones; se muestran separadas:
 * el contexto en gris y la pregunta como título. Si no hay oración previa, va
 * todo como título.
 */
function partirPregunta(texto: string): { contexto?: string; pregunta: string } {
  const m = texto.match(/^([\s\S]*[.!])\s+([^.!]+\?)$/);
  return m ? { contexto: m[1], pregunta: m[2] } : { pregunta: texto };
}

/**
 * Por dónde se contesta, según el idioma de la página.
 *
 * En castellano, LinkedIn: se decidió el 11/09/2026 sobre PostHog, cuando en
 * 24 días el mail no recibió un solo clic en ninguna de sus cinco superficies,
 * Calendly tampoco, y lo único que alguien clickeó para contactar fue LinkedIn.
 *
 * En inglés, el mail, porque la cuenta de LinkedIn publica en castellano. El
 * 18/11/2026, de las 253 personas que habían abierto `acceso-parte-d` en 120
 * días, 242 entraron por `/en/`: son lectores de Estados Unidos que llegan por
 * Google, y a ellos LinkedIn les ofrece un feed que no van a entender. El mail
 * es además la vía que no exige hablar en vivo, que importa cuando el inglés
 * propio es de lectura y escritura antes que de conversación.
 */
const VIA = { es: "linkedin", en: "email" } as const;

/**
 * Cierre de un caso de estudio: "Tu turno".
 *
 * Un caso son entre 2.500 y 6.000 palabras: quien llega al final ya invirtió
 * varios minutos y es el lector más calificado que va a tener la página. El
 * encabezado es la pregunta propia del caso cuando la tiene (antes vivía en el
 * MDX como `## ¿Qué harías vos?`), y el botón dice cómo contestarla
 * ("Contestame en LinkedIn", "Reply by email"), no "Seguime".
 *
 * Desde el 08/12/2026 es un solo botón. Antes eran cuatro (LinkedIn, mail,
 * call y compartir; en inglés mail, LinkedIn, RSS y compartir) y abajo había
 * una tarjeta "Quién escribe" con dos más: en un caso con análisis completo,
 * siete botones y tres llenos en poco más de una pantalla. Entre el 23/11 y el
 * 08/12, de 11 sesiones ajenas que leyeron un caso entero, 2 clickearon el
 * análisis completo y ninguna tocó los otros seis. Ninguno de los once sitios
 * del benchmark pone más de un botón lleno al final.
 *
 * Qué se fue y dónde queda: el mail, LinkedIn y el RSS siguen en el pie de
 * todas las páginas (`components/layout/footer.tsx`); compartir, en la cabecera
 * del caso; quién escribe, en la firma bajo el subtítulo (`CaseByline`), que
 * lleva a /about y de ahí al CV. La call no queda en ningún lado de la página:
 * nadie la usó. Benchmark y datos en
 * `data/metricas/2026-12-08-cierre-de-casos-ctas.md`.
 *
 * Se mide con `contact_click` (`surface: "case-close"`), el mismo nombre de
 * antes para no cortar la serie. Si en inglés el mail no gana, se invierte.
 */
export async function CaseStudyClose({
  locale,
  hasAnalysis = false,
  question,
  own = false,
}: CaseStudyCloseProps) {
  const t = await getTranslations({ locale, namespace: "projects.close" });
  const { contexto, pregunta } = partirPregunta(question ?? t("title"));
  const className = hasAnalysis ? SECUNDARIO : PRINCIPAL;

  const boton =
    VIA[locale] === "email" ? (
      <ObfuscatedEmailTrigger
        surface="case-close"
        userReversed="navituajud"
        domainReversed="moc.liamg"
        label={t("ctas.email")}
        className={className}
      >
        <HugeiconsIcon icon={Mail01Icon} size={16} strokeWidth={1.5} aria-hidden />
        <span>{t("ctas.email")}</span>
      </ObfuscatedEmailTrigger>
    ) : (
      <a
        href="https://www.linkedin.com/in/ivan-dujaut/"
        data-ph="contact_click"
        data-ph-kind="linkedin"
        data-ph-surface="case-close"
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        <HugeiconsIcon icon={LinkedinIcon} size={16} strokeWidth={1.5} aria-hidden />
        <span>{t("ctas.linkedin")}</span>
      </a>
    );

  return (
    <section className="mt-16 border-t border-border pt-10">
      <Eyebrow>{t("eyebrow")}</Eyebrow>
      {contexto && (
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">{contexto}</p>
      )}
      <h2 className="mt-2 text-xl font-semibold tracking-tight">{pregunta}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {t(own ? "bodyOwn" : "body")}
      </p>
      {/* El botón lleva su texto también en celular, contra la regla de dejar
          sólo el ícono: es el único del bloque, y un ícono de LinkedIn suelto
          no dice "contestame". */}
      <div className="mt-5">{boton}</div>
    </section>
  );
}
