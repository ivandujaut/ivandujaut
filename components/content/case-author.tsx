import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/**
 * Quién escribe un caso: una firma bajo el subtítulo. Hasta el 08/12/2026
 * había además un bloque apenas terminaba el cuerpo.
 *
 * Existe desde el 23/11/2026. En los dos meses anteriores, de 224 sesiones que
 * entraron a un caso desde un buscador, 83 lo leyeron entero y ninguna fue a
 * /about ni al CV. El caso no decía quién lo había escrito, y el único bloque
 * con contacto (`CaseStudyClose`) quedaba al fondo, después de la ficha
 * técnica, preguntando qué haría distinto el lector: le habla al que trabaja en
 * la industria, no al que quiere saber quién es el autor. Una visita de Francia
 * que llegó al análisis de Leqembi desde un documento de Word salió a /about a
 * los cinco segundos: tuvo que irse de la página para averiguarlo.
 *
 * Se mide con `author_click` (`surface: "case-byline"`) hacia /about, con el
 * `slug` del caso.
 *
 * El bloque de abajo se sacó el 08/12/2026: en quince días no tuvo un clic
 * ajeno (`author_click` nunca llegó a registrarse), y la firma de arriba ya
 * lleva a /about, que tiene el CV. Ver `CaseStudyClose`.
 */
export async function CaseByline({ locale, slug }: { locale: "es" | "en"; slug: string }) {
  const t = await getTranslations({ locale, namespace: "projects.author" });

  return (
    <p className="mt-4 text-sm text-muted-foreground">
      {t.rich("byline", {
        link: (chunks) => (
          <Link
            href="/about"
            data-ph="author_click"
            data-ph-surface="case-byline"
            data-ph-slug={slug}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {chunks}
          </Link>
        ),
      })}
    </p>
  );
}
