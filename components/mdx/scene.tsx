import Image from "next/image";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";

/*
 * Los títulos internos van en <span> y no en <p>: el estilo de los casos
 * (`.case-study .prose-content :where(p, li)` en globals.css) fuerza la sans en
 * los párrafos y le gana a `font-serif`.
 *
 * Los globos (Beat, SketchNote) son <div> y no <p>: cuando el texto ocupa varias
 * líneas, MDX lo envuelve en <p>, y un <p> dentro de otro rompe la hidratación.
 */

/**
 * Escenas para contar un recorrido de producto pantalla por pantalla, con la
 * forma de los casos de Growth.Design (ver data/despegar-avisame-si-baja/
 * referencia-growth-design.md): una captura real grande, globos cortos en
 * primera persona, un principio con su fuente y lo que la escena le cuesta o
 * le da a la empresa. Una idea por escena.
 *
 * Reglas del sitio que el componente hace cumplir por forma:
 * - la captura nunca se retoca: las propuestas van aparte, como boceto
 *   rotulado (`SceneFix` + `Sketch`);
 * - sin emojis ni avatar: el narrador está en el texto;
 * - la línea de ánimo (`Journey`) siempre lleva su rótulo de lectura propia.
 *
 * @example
 * <Scene n={1} total={7} time="2 dic · 9:14" title="La bienvenida"
 *   verdict="Llega temprano" tone="bad" src="/projects/x/e1.jpg" alt="..."
 *   width={600} height={1304} caption="Captura propia, iPhone, 2 de diciembre de 2026.">
 *   <Beat>Abro la app por primera vez.</Beat>
 *   <Beat quote>"¿Querés que te avisemos?"</Beat>
 *   <Principle name="El momento del pedido">Texto. <Source>[Fogg](url)</Source></Principle>
 *   <ForBusiness label="Para Despegar">Lo que pierde o gana.</ForBusiness>
 * </Scene>
 */

type Tone = "good" | "bad" | "mixed";

const toneClass: Record<Tone, string> = {
  good: "border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300",
  bad: "border-red-800 text-red-800 dark:border-red-400 dark:text-red-300",
  mixed: "border-amber-700 text-amber-800 dark:border-amber-400 dark:text-amber-300",
};

interface SceneProps {
  n: number;
  total: number;
  /** Fecha y hora de la captura: es el reloj del caso. */
  time: string;
  title: string;
  verdict?: string;
  tone?: Tone;
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
  children: ReactNode;
}

export async function Scene({
  n,
  total,
  time,
  title,
  verdict,
  tone = "mixed",
  src,
  alt,
  width,
  height,
  caption,
  children,
}: SceneProps) {
  const t = await getTranslations("common.mdx");
  return (
    <section
      className="not-prose my-12 border-t border-border pt-8"
      aria-label={`${t("scene")} ${n}: ${title}`}
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
        <span>
          {t("scene")} {n} {t("of")} {total} · {title}
        </span>
        <span className="flex items-center gap-3">
          <time>{time}</time>
          {verdict ? (
            <span
              className={`rounded-full border px-2 py-0.5 normal-case tracking-normal ${toneClass[tone]}`}
            >
              {verdict}
            </span>
          ) : null}
        </span>
      </div>
      <div className="grid gap-6 sm:grid-cols-[13.5rem_1fr] sm:gap-8">
        <figure className="mx-auto w-full max-w-[15rem] sm:max-w-none">
          <div className="overflow-hidden rounded-[1.6rem] border border-border bg-background shadow-sm">
            <Image
              src={src}
              alt={alt}
              width={width}
              height={height}
              className="h-auto w-full"
              sizes="(max-width: 640px) 240px, 216px"
            />
          </div>
          <figcaption className="mt-2 text-xs leading-snug text-muted-foreground">
            {caption}
          </figcaption>
        </figure>
        <div className="flex flex-col gap-3">{children}</div>
      </div>
    </section>
  );
}

interface BeatProps {
  /** Texto de la app, citado tal cual. Sin `quote`, es lo que piensa el narrador. */
  quote?: boolean;
  children: ReactNode;
}

export function Beat({ quote = false, children }: BeatProps) {
  return quote ? (
    <div className="max-w-md self-start rounded-2xl rounded-br-sm bg-muted px-4 py-2.5 text-[0.95rem] italic leading-relaxed text-foreground [&_p]:m-0">
      {children}
    </div>
  ) : (
    <div className="max-w-md rounded-2xl rounded-bl-sm border border-border bg-background px-4 py-2.5 text-[0.95rem] leading-relaxed text-foreground [&_p]:m-0 [&_strong]:font-semibold">
      {children}
    </div>
  );
}

interface PrincipleProps {
  name: string;
  children: ReactNode;
}

export async function Principle({ name, children }: PrincipleProps) {
  const t = await getTranslations("common.mdx");
  return (
    <aside className="mt-2 rounded-lg border border-foreground/80 px-4 py-3.5">
      <p className="font-mono text-[0.7rem] uppercase tracking-widest text-amber-800 dark:text-amber-300">
        {t("principle")}
      </p>
      <span className="mt-0.5 block font-serif text-xl font-semibold leading-snug text-foreground">
        {name}
      </span>
      <div className="mt-1 text-[0.95rem] leading-relaxed text-foreground [&_a]:underline [&_a]:underline-offset-2">
        {children}
      </div>
    </aside>
  );
}

export function Source({ children }: { children: ReactNode }) {
  return (
    <span className="mt-1.5 block text-xs leading-snug text-muted-foreground [&_a]:underline [&_a]:underline-offset-2">
      {children}
    </span>
  );
}

export function ForBusiness({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-1 border-l-[3px] border-amber-700 py-1 pl-3 text-[0.95rem] leading-relaxed text-foreground dark:border-amber-400">
      <span className="block font-mono text-[0.7rem] uppercase tracking-widest text-amber-800 dark:text-amber-300">
        {label}
      </span>
      {children}
    </div>
  );
}

/** Contenedor de una propuesta: el boceto a la izquierda y la lista de cambios a la derecha. */
export function SceneFix({ children }: { children: ReactNode }) {
  return (
    <section className="not-prose -mt-4 mb-12 grid gap-6 sm:grid-cols-[13.5rem_1fr] sm:gap-8">
      {children}
    </section>
  );
}

/** Boceto dibujado en HTML, nunca una captura retocada. `label` dice que no es la app. */
export function Sketch({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="mx-auto flex w-full max-w-[15rem] flex-col gap-3 rounded-[1.6rem] border-[1.5px] border-dashed border-foreground/70 bg-background px-4 py-5 text-sm sm:max-w-none"
    >
      <p className="text-center font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  );
}

export function SketchCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border-[1.5px] border-foreground/80 px-3 py-2.5 leading-snug">
      {children}
    </div>
  );
}

export function SketchButton({
  primary = false,
  children,
}: {
  primary?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`rounded-full border-[1.5px] border-foreground/80 px-3 py-2 text-center font-semibold ${
        primary ? "bg-foreground text-background" : "text-foreground"
      }`}
    >
      {children}
    </div>
  );
}

export function SketchNote({ children }: { children: ReactNode }) {
  return (
    <div className="text-center text-xs leading-snug text-muted-foreground [&_p]:m-0">
      {children}
    </div>
  );
}

export function FixList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="text-[0.95rem] leading-relaxed text-foreground [&_li]:mb-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:font-semibold">
      <span className="mb-2 block font-serif text-lg font-semibold">{title}</span>
      {children}
    </div>
  );
}

/** Los dos lados del caso: lo que quiere quien usa el producto y lo que gana la empresa. */
export function Sides({ children }: { children: ReactNode }) {
  return <div className="not-prose my-8 grid gap-4 sm:grid-cols-2">{children}</div>;
}

export function Side({
  label,
  user = false,
  children,
}: {
  label: string;
  user?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-background px-4 py-3.5">
      <p className="font-mono text-[0.7rem] uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
      <div
        className={`mt-1.5 leading-relaxed text-foreground [&_a]:underline [&_a]:underline-offset-2 ${
          user ? "font-serif text-lg italic [&_p]:font-serif!" : "text-[0.95rem]"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

interface JourneyPoint {
  label: string;
  /** 0 a 100: lectura propia de cuánta paciencia deja la escena. */
  value: number;
  note?: string;
}

interface JourneyProps {
  points: JourneyPoint[];
  /** Rótulo obligatorio: dice que es una lectura propia, no una medición. */
  caption: string;
  alt: string;
}

export function Journey({ points, caption, alt }: JourneyProps) {
  const w = 720;
  const h = 200;
  const padX = 40;
  const top = 24;
  const bottom = 150;
  const step = points.length > 1 ? (w - padX * 2) / (points.length - 1) : 0;
  const xy = points.map((p, i) => ({
    x: padX + i * step,
    y: bottom - (Math.max(0, Math.min(100, p.value)) / 100) * (bottom - top),
    ...p,
  }));
  return (
    <figure className="not-prose my-10">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-auto w-full text-foreground"
        role="img"
        aria-label={alt}
      >
        <line
          x1={padX / 2}
          x2={w - padX / 2}
          y1={(top + bottom) / 2}
          y2={(top + bottom) / 2}
          className="stroke-border"
          strokeDasharray="4 4"
        />
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          points={xy.map((p) => `${p.x},${p.y}`).join(" ")}
        />
        {xy.map((p, i) => (
          <g key={p.label}>
            <circle
              cx={p.x}
              cy={p.y}
              r={7}
              className="fill-background"
              stroke="currentColor"
              strokeWidth={2}
            />
            <text
              x={p.x}
              y={185}
              textAnchor="middle"
              className="fill-foreground font-mono"
              fontSize={15}
            >
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
      <ol className="mt-2 grid gap-x-6 gap-y-1 text-sm text-foreground sm:grid-cols-2">
        {points.map((p, i) => (
          <li key={p.label} className="flex gap-2">
            <span className="font-mono text-muted-foreground">{i + 1}</span>
            <span>
              {p.label}
              {p.note ? <span className="text-muted-foreground">: {p.note}</span> : null}
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="mt-3 text-xs leading-snug text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

export function ExperimentCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="not-prose my-10 rounded-xl border border-foreground/80 px-5 py-5 sm:px-6">
      <span className="block font-serif text-2xl font-semibold">{title}</span>
      <dl className="mt-4 grid gap-x-5 gap-y-2.5 text-[0.95rem] leading-relaxed sm:grid-cols-[11rem_1fr]">
        {children}
      </dl>
    </section>
  );
}

export function ExperimentRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="pt-0.5 font-mono text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd className="text-foreground">{children}</dd>
    </>
  );
}
