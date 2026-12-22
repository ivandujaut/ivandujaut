import { ViewTransition } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Link } from "@/i18n/navigation";
import { ProjectListItem } from "@/components/content/project-list-item";
import { KindBadge } from "@/components/content/kind-badge";
import { getProjects, getPublishingCadence } from "@/lib/content";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ListRow } from "@/components/ui/list-row";

interface PublishedWorkProps {
  locale: "es" | "en";
}

/**
 * Cuántas piezas entran: la más nueva como tarjeta con imagen y dos más como
 * filas. Arriba de eso la home deja de leerse y empieza a scrollearse.
 */
const HOME_LIMIT = 3;

/**
 * El trabajo publicado en la home.
 *
 * Reemplaza a `FeaturedProjects`, que elegía por el flag `featured` del
 * frontmatter. El flag se desactualizó solo: al 18/09/2026 había seis piezas
 * marcadas, la home mostraba las tres más nuevas de ésas, y las cuatro piezas
 * más recientes del sitio (las tres de Medicare y el pitch de Leqembi) no
 * estaban marcadas, así que la home mostraba trabajo del 8 de septiembre para
 * atrás. Acá la curaduría es la fecha: no hay nada que mantener y la home
 * nunca queda vieja.
 *
 * La primera pieza va con imagen porque la home no tenía ninguna evidencia de
 * que acá se publica algo.
 *
 * Manda la portada y el gráfico queda de reserva. Decisión de Iván el
 * 19/09/2026: la portada es la cara que él le dibuja a cada caso, y es lo que
 * quiere ver anunciando el último publicado.
 *
 * Las dos entran exactas igual, porque las dos traen ancho, alto y blur desde
 * Velite: la portada siempre los tuvo y el `preview` los declara desde el
 * 19/09. Antes el gráfico llegaba como una ruta suelta sin medidas, había que
 * meterlo en una caja de proporción fija y aparecían bandas vacías al costado.
 */
export async function PublishedWork({ locale }: PublishedWorkProps) {
  const projects = getProjects(locale).slice(0, HOME_LIMIT);
  if (projects.length === 0) return null;

  const [lead, ...rest] = projects;
  const t = await getTranslations({ locale, namespace: "home.work" });
  const tReading = await getTranslations({ locale, namespace: "common.reading" });
  const cadence = getPublishingCadence(locale);

  // La portada trae ancho, alto y blur desde Velite, así que se dibuja con su
  // propia proporción y llena la caja exacto. Sin portada no va imagen: un
  // `preview` es una ruta suelta sin medidas y habría que meterlo en una caja
  // de proporción fija, que es lo que producía las bandas vacías al costado.
  const imagen = lead.cover ? { ...lead.cover.src, alt: lead.cover.alt } : null;

  return (
    // Los `id` son hitos de `SectionTracker` (ver la home): renombrarlos corta
    // la serie de `section_seen`.
    <section id="home-trabajo">
      <div className="mb-4 flex items-baseline justify-between">
        <Eyebrow as="h2">{t("title")}</Eyebrow>
        <Link
          href="/projects"
          className="font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          {t("viewAll")}
        </Link>
      </div>

      <ListRow
        // Sube al cargar, como la tarjeta grande de moatseek.com. Va con CSS y
        // no con el observador porque tiene la imagen del LCP.
        className="rise-in"
        href={`/projects/${lead.slug}`}
        data-ph="card_click"
        data-ph-slug={lead.slug}
        data-ph-surface="home-lead"
      >
        {/* En celular la portada va después del texto. Arriba del texto
            ocupaba 364x204px a la vista del teléfono de Lighthouse, el doble
            que el titular de la home, y era el LCP: llegaba en 1,8 a 2,3 s
            porque compite por la red con las fuentes y el JS. Abajo queda casi
            entera bajo el pliegue y el LCP pasa a ser texto, que pinta con el
            FCP. En pantallas anchas la portada sigue primero. */}
        <article className="flex flex-col">
          {imagen && (
            <Image
              src={imagen.src}
              alt={imagen.alt}
              width={imagen.width}
              height={imagen.height}
              // El ancho real: la columna es `max-w-2xl` (672px) con `px-6` a
              // cada lado, así que hasta 720px de pantalla la imagen ocupa el
              // ancho menos 48px. Con `100vw` el celular de Lighthouse (412px
              // a 1,75x) pedía la variante de 750 para mostrar 364px.
              sizes="(max-width: 720px) calc(100vw - 48px), 672px"
              // Es el LCP de la home en escritorio. `priority` está deprecado
              // en Next 16: para una imagen que ya está en el HTML inicial, la
              // recomendación es cargarla sin esperar al viewport y pedirla con
              // prioridad alta.
              loading="eager"
              fetchPriority="high"
              {...(imagen.blurDataURL
                ? { placeholder: "blur" as const, blurDataURL: imagen.blurDataURL }
                : {})}
              className="order-last mt-3 h-auto w-full rounded-lg border border-border sm:order-first sm:mt-0 sm:mb-3"
            />
          )}

          <span className="mb-2 inline-flex flex-wrap gap-1.5 self-start">
            <KindBadge kind={lead.kind} />
          </span>
          <ViewTransition name={`project-title-${lead.slug}`} share="morph">
            <h3 className="text-xl font-medium leading-snug">{lead.title}</h3>
          </ViewTransition>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{lead.tagline}</p>
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            <time dateTime={lead.date}>
              {new Date(lead.date).toLocaleDateString(locale, {
                month: "short",
                year: "numeric",
              })}
            </time>
            {lead.metadata && (
              <>
                {" · "}
                {tReading("minutes", { count: lead.metadata.readingTime })}
              </>
            )}
          </p>
        </article>
      </ListRow>

      <div id="home-lista" className="mt-2 space-y-1">
        {rest.map((project) => (
          <div key={project.slug} className="reveal">
            <ProjectListItem
              slug={project.slug}
              title={project.title}
              tagline={project.tagline}
              date={project.date}
              stack={project.stack}
              readingTime={
                project.metadata
                  ? tReading("minutes", { count: project.metadata.readingTime })
                  : undefined
              }
              status={project.status}
              kind={project.kind}
              locale={locale}
              surface="home"
            />
          </div>
        ))}
      </div>

      {cadence && (
        <p className="mt-5 text-sm text-muted-foreground">
          {t.rich("cadence", {
            // El total rueda al aparecer, como los contadores de moatseek.com.
            n: (chunks) => <RollingNumber value={String(chunks)} />,
            count: cadence.count,
            days: cadence.everyDays,
            since: new Date(cadence.since).toLocaleDateString(locale, {
              month: "long",
              year: "numeric",
            }),
          })}
        </p>
      )}
    </section>
  );
}
