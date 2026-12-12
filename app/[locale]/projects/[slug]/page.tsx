import { ViewTransition } from "react";
import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import { GithubIcon, FigmaIcon, ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { useMDXComponent } from "@/lib/mdx";
import {
  findProjectInAnyLocale,
  findTranslatedProjectInLocale,
  getAllProjects,
  getRelatedProjects,
  getProjectAnalysis,
  getProjectBySlug,
  getProjectTranslations,
} from "@/lib/content";
import { TranslationMissingPage } from "@/components/common/translation-missing-page";
import { buildContentAlternates, localePath, SITE_URL } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, projectArticleSchema } from "@/lib/jsonld";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ReadTracker } from "@/components/content/read-tracker";
import { StatusBadge } from "@/components/content/status-badge";
import { KindBadge } from "@/components/content/kind-badge";
import { ShareLinkButton } from "@/components/common/share-link-button";
import { CaseStudyClose } from "@/components/content/case-study-close";
import { CaseStudyNext, type NextProject } from "@/components/content/case-study-next";
import { AnalysisCta, ParentNote } from "@/components/content/analysis-layer";
import { CaseByline } from "@/components/content/case-author";
import { StackList } from "@/components/content/stack-list";
import { CaseSourceCode } from "@/components/content/case-source-code";
import { ReadingProgress } from "@/components/content/reading-progress";
import { PaperToc } from "@/components/mdx/paper-toc";
import { useMDXComponents } from "@/mdx-components";
import { buildCoverUrl, buildProjectOgUrl, projectCardTags } from "@/lib/og";
import { Eyebrow } from "@/components/ui/eyebrow";
import { PageShell } from "@/components/ui/page-shell";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export function generateStaticParams() {
  // Todos, listados o no: un análisis no aparece en el índice pero se
  // prerenderiza igual que su pitch.
  const allProjects = [...getAllProjects("es"), ...getAllProjects("en")];
  return allProjects.map((project) => ({
    locale: project.locale,
    slug: project.slug,
  }));
}

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const project = getProjectBySlug(locale as "es" | "en", slug);

  if (!project) return {};

  const tTopics = await getTranslations({
    locale: locale as "es" | "en",
    namespace: "projects.topics",
  });
  const ogImageUrl = buildProjectOgUrl({
    title: project.title,
    description: project.description,
    tags: projectCardTags({
      kind: project.kind,
      stack: project.stack,
      entityLabels: project.entityLabels,
      topicLabel: tTopics(project.topic),
    }),
    status: project.status,
    kind: project.kind,
    coverUrl: buildCoverUrl(project.cover?.src.src),
    locale: locale as "es" | "en",
  });

  const translations = getProjectTranslations(project);
  const typedLocale = locale as "es" | "en";
  const isEs = typedLocale === "es";
  const pageUrl = `${SITE_URL}${localePath(typedLocale, `/projects/${project.slug}`)}`;

  return {
    // Para el buscador, el título con palabras que se buscan; la tarjeta de
    // abajo (openGraph y twitter) conserva el editorial, que es el que funciona
    // como gancho en un posteo.
    title: project.seoTitle ?? project.title,
    description: project.seoDescription ?? project.description,
    // Un borrador queda fuera de listados, sitemap, RSS y home, pero la URL
    // directa igual responde: `getProjectBySlug` no filtra por `draft` a
    // propósito, para poder compartir una preview con alguien. Sin `noindex`
    // eso es "no listado", no "no publicado": basta que la URL aparezca en un
    // mail o un chat para que un buscador la tome.
    // Sólo si es borrador: un `robots: undefined` pisaría el del layout, que
    // es el que habilita la imagen grande en Google.
    ...(project.draft ? { robots: { index: false, follow: false } } : {}),
    alternates: buildContentAlternates({
      current: { locale: typedLocale, slug: project.slug },
      translations: translations.map((t) => ({ locale: t.locale, slug: t.slug })),
      basePath: "/projects",
    }),
    openGraph: {
      title: project.title,
      description: project.description,
      type: "article",
      url: pageUrl,
      locale: isEs ? "es_AR" : "en_US",
      alternateLocale: isEs ? ["en_US"] : ["es_AR"],
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: project.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: project.title,
      description: project.description,
      images: [ogImageUrl],
    },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const typedLocale = locale as "es" | "en";
  const project = getProjectBySlug(typedLocale, slug);

  if (!project) {
    const cross = findProjectInAnyLocale(slug);
    if (!cross) notFound();

    const translated = findTranslatedProjectInLocale(cross.translationKey, typedLocale);
    if (translated) {
      redirect(localePath(typedLocale, `/projects/${translated.slug}`));
    }

    return (
      <TranslationMissingPage
        requestedLocale={typedLocale}
        availableLocale={cross.locale as "es" | "en"}
        availableHref={`/projects/${cross.slug}`}
        backHref="/projects"
      />
    );
  }

  const t = await getTranslations({ locale: typedLocale, namespace: "common.navigation" });
  const tA11y = await getTranslations({ locale: typedLocale, namespace: "common.a11y" });
  const tProjects = await getTranslations({ locale: typedLocale, namespace: "projects" });
  const tTopics = await getTranslations({ locale: typedLocale, namespace: "projects.topics" });
  const tReading = await getTranslations({ locale: typedLocale, namespace: "common.reading" });
  const newTabLabel = tA11y("opensInNewTab");
  const demoLabel = tProjects("links.demo");
  const repoLabel = tProjects("links.repo");
  const figmaLabel = tProjects("links.figma");
  const stackLabel = tProjects("sections.stack");
  const homePath = localePath(typedLocale, "/");
  const projectsIndexPath = localePath(typedLocale, "/projects");
  const projectPath = localePath(typedLocale, `/projects/${project.slug}`);

  const breadcrumbItems = [
    { label: t("home"), href: homePath },
    { label: t("projects"), href: projectsIndexPath },
    { label: project.title },
  ];

  // La misma imagen que anuncia el `og:image` de la página, para que el dato
  // estructurado y la tarjeta que se comparte no muestren cosas distintas.
  const articleImage = buildProjectOgUrl({
    title: project.title,
    description: project.description,
    tags: projectCardTags({
      kind: project.kind,
      stack: project.stack,
      entityLabels: project.entityLabels,
      topicLabel: tTopics(project.topic),
    }),
    status: project.status,
    kind: project.kind,
    coverUrl: buildCoverUrl(project.cover?.src.src),
    locale: typedLocale,
  });

  const jsonLd = [
    projectArticleSchema({
      title: project.title,
      seoTitle: project.seoTitle,
      description: project.description,
      slug: project.slug,
      locale: typedLocale,
      datePublished: project.date,
      topic: project.topic,
      kind: project.kind,
      entities: project.entities,
      sources: project.sources,
      image: articleImage,
      coverImage: project.cover
        ? {
            url: buildCoverUrl(project.cover.src.src)!,
            width: project.cover.src.width,
            height: project.cover.src.height,
          }
        : undefined,
      wordCount: project.metadata?.wordCount,
      readingTimeMinutes: project.metadata?.readingTime,
    }),
    breadcrumbSchema([
      { name: t("home"), path: homePath },
      { name: t("projects"), path: projectsIndexPath },
      { name: project.title, path: projectPath },
    ]),
  ];
  // Un análisis no está en los listados, así que sus siguientes casos son los
  // de su pitch; sin esto `getRelatedProjects` no lo encuentra y devuelve nada.
  const related = getRelatedProjects(typedLocale, project.parent ?? slug);
  const nextProjects: NextProject[] = related.map(({ project: p, sameTopic }) => ({
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    date: p.date,
    kind: p.kind,
    status: p.status,
    stack: p.stack,
    readingMinutes: p.metadata?.readingTime,
    sameTopic,
    cover: p.cover
      ? {
          src: p.cover.src.src,
          alt: p.cover.alt,
          width: p.cover.src.width,
          height: p.cover.src.height,
          blurDataURL: p.cover.src.blurDataURL,
        }
      : undefined,
  }));
  const parent = project.parent ? getProjectBySlug(typedLocale, project.parent) : undefined;
  const analysis = project.parent ? undefined : getProjectAnalysis(typedLocale, project.slug);

  return (
    <main id="main">
      <ReadingProgress targetSelector="#case-study-article" label={tReading("progress")} />
      <ReadTracker
        kind="projects"
        locale={typedLocale}
        slug={slug}
        targetSelector="#case-study-article"
        readingMinutes={project.metadata?.readingTime}
        // `parent` sólo lo tiene un análisis, y `analysis` sólo aparece cuando
        // este caso tiene una segunda capa colgando. Un caso de una sola pieza
        // no cumple ninguna de las dos y queda como `single`.
        layer={project.parent ? "analysis" : analysis ? "pitch" : "single"}
        family={project.parent ?? slug}
      />
      <PaperToc
        containerSelector="#case-study-content"
        label={tReading("contents")}
        numbered={false}
      />
      <PageShell as="article" id="case-study-article" className="case-study relative">
        <JsonLd data={jsonLd} />
        <Breadcrumbs items={breadcrumbItems} className="mb-6" />
        <header className="mb-12">
          <ViewTransition name={`project-title-${project.slug}`} share="morph">
            <h1 className="text-4xl font-semibold tracking-tight">{project.title}</h1>
          </ViewTransition>
          <p className="mt-3 text-lg text-muted-foreground">{project.tagline}</p>
          <CaseByline locale={typedLocale} slug={project.slug} />

          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-sm text-muted-foreground">
            {/* Mes y año, el mismo formato que la tarjeta del listado: los dos
                extremos del morph tienen que decir lo mismo, y el año solo no
                distinguía dieciséis piezas publicadas en 2026. */}
            <ViewTransition name={`project-year-${project.slug}`} share="morph">
              <time dateTime={project.date}>
                {new Date(project.date).toLocaleDateString(typedLocale, {
                  month: "short",
                  year: "numeric",
                })}
              </time>
            </ViewTransition>
            <span aria-hidden>·</span>
            <KindBadge kind={project.kind} />
            {(project.kind === "build" || project.status !== "concept") && (
              <StatusBadge status={project.status} />
            )}
            {/* Separador y tiempo en el mismo span: sueltos, el `·` se quedaba
                solo al final de la línea anterior cuando la fila envuelve. */}
            {project.metadata && (
              <span className="inline-flex items-center gap-x-3 whitespace-nowrap">
                <span aria-hidden>·</span>
                <span>{tReading("minutes", { count: project.metadata.readingTime })}</span>
              </span>
            )}
            <ShareLinkButton
              surface="case-header"
              url={`${SITE_URL}${projectPath}`}
              title={project.title}
              className="ml-auto"
            />
          </div>

          {parent && (
            <ParentNote
              locale={typedLocale}
              from={project.slug}
              parent={{
                slug: parent.slug,
                title: parent.title,
                readingMinutes: parent.metadata.readingTime,
              }}
            />
          )}

          {(project.repo || project.demo || project.figma) && (
            <div className="mt-6 flex flex-wrap gap-3">
              {project.demo && (
                <a
                  href={project.demo}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-ph="proof_click"
                  data-ph-kind="demo"
                  data-ph-slug={project.slug}
                  data-ph-locale={locale}
                  aria-label={`${demoLabel} (${newTabLabel})`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm transition-colors hover:bg-muted"
                >
                  <span>{demoLabel}</span>
                  <HugeiconsIcon
                    icon={ArrowUpRight01Icon}
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </a>
              )}
              {project.repo && (
                <a
                  href={project.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-ph="proof_click"
                  data-ph-kind="repo"
                  data-ph-slug={project.slug}
                  data-ph-locale={locale}
                  aria-label={`${repoLabel} (${newTabLabel})`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm transition-colors hover:bg-muted"
                >
                  <HugeiconsIcon icon={GithubIcon} size={14} strokeWidth={1.5} aria-hidden />
                  <span>{repoLabel}</span>
                </a>
              )}
              {project.figma && (
                <a
                  href={project.figma}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-ph="proof_click"
                  data-ph-kind="figma"
                  data-ph-slug={project.slug}
                  data-ph-locale={locale}
                  aria-label={`${figmaLabel} (${newTabLabel})`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm transition-colors hover:bg-muted"
                >
                  <HugeiconsIcon icon={FigmaIcon} size={14} strokeWidth={1.5} aria-hidden />
                  <span>{figmaLabel}</span>
                </a>
              )}
            </div>
          )}
        </header>

        <hr className="mb-12 border-border" />

        <div id="case-study-content" className="prose-content">
          <MDXContent code={project.content} />
        </div>

        {/* El final del caso, en este orden (23/11/2026). Antes eran siete
            bloques en unas dos pantallas, con la pregunta al lector dos veces,
            dos zonas de "seguir leyendo" y la ficha técnica en el medio.

            1. Tarjeta del análisis completo, si lo hay: pegada al cuerpo
               porque es la prueba de dos capas y se mide en ese lugar.
            2. "Tu turno": la pregunta del caso y un solo botón para
               contestarla (ver case-study-close.tsx). Hasta el 08/12/2026
               eran cuatro botones, más una tarjeta "Quién escribe" con otros
               dos; quién escribe queda en la firma bajo el subtítulo.
            3. Seguir leyendo: las tarjetas de otros casos y "Ver todos". Ya no
               van pegadas al cuerpo (94 contra 45 en `acceso-parte-d` las había
               subido): ahora quedan después de dos bloques cortos que piden
               una acción, y se mide si eso les quita los pocos clics que
               tenían (`data/metricas/2026-11-23-medicion-bloque-autor.md`).
            4. Cómo está hecho: stack y código, al fondo. */}
        {analysis && (
          <AnalysisCta
            locale={typedLocale}
            from={project.slug}
            analysis={{
              slug: analysis.slug,
              title: analysis.title,
              readingMinutes: analysis.metadata?.readingTime,
            }}
          />
        )}

        <CaseStudyClose
          locale={typedLocale}
          hasAnalysis={Boolean(analysis)}
          question={project.question}
        />

        <CaseStudyNext locale={typedLocale} projects={nextProjects} />

        {/* Ficha técnica al pie y no en el encabezado. Arriba, el stack y las
            métricas empujaban el primer párrafo a 1,24 pantallas: son datos
            sobre cómo está hecho el caso, no razones para leerlo. Desde el
            23/11/2026 las tarjetas de métricas no se muestran acá: repetían
            números que el lector acababa de leer en el cuerpo. */}
        <section className="mt-16 space-y-8 border-t border-border pt-8">
          <div>
            <Eyebrow as="h2" className="mb-2">
              {stackLabel}
            </Eyebrow>
            <StackList items={project.stack} />
          </div>

          <CaseSourceCode locale={typedLocale} slug={project.slug} code={project.code} />
        </section>
      </PageShell>
    </main>
  );
}

function MDXContent({ code }: { code: string }) {
  const Component = useMDXComponent(code);
  const components = useMDXComponents({});
  // Server Component: corre una vez por request, no hay re-render que pueda
  // reiniciar estado del componente compilado por Velite.
  // eslint-disable-next-line react-hooks/static-components
  return <Component components={components} />;
}
