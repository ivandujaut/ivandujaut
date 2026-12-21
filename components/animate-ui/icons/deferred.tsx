"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { crearCargaDiferida } from "@/lib/carga-diferida";
import { useCargaDiferida } from "@/hooks/use-carga-diferida";
import {
  StaticArrowRight,
  StaticDownload,
  StaticMenu,
  type StaticIconProps,
} from "@/components/animate-ui/icons/static";

/**
 * Íconos animados sin `motion` en la carga inicial.
 *
 * `motion` pesa unos 90 KB sin comprimir y en la home solo sirve para que la
 * flecha y la descarga del hero se muevan al pasar el mouse, y para que el
 * menú móvil se haga cruz al tocarlo. Con `AnimateIcon` importado directo,
 * esos 90 KB bajaban antes que la portada. Acá el ícono se pinta estático
 * (`static.tsx`) y la versión animada entra después del `load`; la animación
 * es la misma de antes porque es el mismo componente de `animate-ui`.
 *
 * `DeferredAnimateIcon` hace lo que hacía `AnimateIcon` como contenedor
 * (escuchar hover o toque), pero sin `motion`: solo guarda si está activo, y
 * cada ícono de adentro lo lee para animarse.
 */

const iconosAnimados = crearCargaDiferida(
  () => import("@/components/animate-ui/icons/deferred-animated"),
);

type Activacion = { active: boolean; completeOnStop: boolean };

const ActivacionContext = createContext<Activacion | null>(null);

type Disparadores = {
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onPointerDown: () => void;
  onPointerUp: () => void;
  onFocus: () => void;
};

/**
 * Los mismos disparadores que `AnimateIcon`: hover prende y salir apaga; el
 * toque prende al apoyar y apaga al levantar (o al salir). Además, cualquier
 * señal de intención pide el chunk, por si todavía no llegó.
 */
export function useIconTrigger({
  animateOnHover = false,
  animateOnTap = false,
}: {
  animateOnHover?: boolean;
  animateOnTap?: boolean;
}): { active: boolean; handlers: Disparadores } {
  const [active, setActive] = useState(false);
  const pedir = useCallback(() => void iconosAnimados.cargar(), []);

  const handlers = useMemo<Disparadores>(
    () => ({
      onMouseEnter: () => {
        pedir();
        if (animateOnHover) setActive(true);
      },
      onMouseLeave: () => {
        if (animateOnHover || animateOnTap) setActive(false);
      },
      onPointerDown: () => {
        pedir();
        if (animateOnTap) setActive(true);
      },
      onPointerUp: () => {
        if (animateOnTap) setActive(false);
      },
      onFocus: pedir,
    }),
    [animateOnHover, animateOnTap, pedir],
  );

  return { active, handlers };
}

export function IconActivation({
  active,
  completeOnStop = false,
  children,
}: {
  active: boolean;
  completeOnStop?: boolean;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ active, completeOnStop }), [active, completeOnStop]);
  return <ActivacionContext.Provider value={value}>{children}</ActivacionContext.Provider>;
}

/**
 * Reemplaza a `<AnimateIcon animateOnHover className="...">` en su variante
 * con wrapper (un `span`), que es la que se puede usar desde un Server
 * Component (ver el comentario en `components/home/hero.tsx`).
 */
export function DeferredAnimateIcon({
  animateOnHover,
  animateOnTap,
  completeOnStop,
  className,
  children,
}: {
  animateOnHover?: boolean;
  animateOnTap?: boolean;
  completeOnStop?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const { active, handlers } = useIconTrigger({ animateOnHover, animateOnTap });
  return (
    <IconActivation active={active} completeOnStop={completeOnStop}>
      <span className={className} {...handlers}>
        {children}
      </span>
    </IconActivation>
  );
}

type NombreIcono = "ArrowRight" | "Download" | "Menu";

/** Lo que se usa de estos íconos; el resto de las props de SVG no hace falta. */
type DeferredIconProps = Pick<
  StaticIconProps,
  "size" | "strokeWidth" | "className" | "aria-hidden"
>;

function crearIconoDiferido(nombre: NombreIcono, Estatico: ComponentType<StaticIconProps>) {
  function IconoDiferido(props: DeferredIconProps) {
    const modulo = useCargaDiferida(iconosAnimados);
    const activacion = useContext(ActivacionContext);
    if (!modulo) return <Estatico {...props} />;
    const Animado = modulo[nombre];
    return (
      <Animado
        {...props}
        animate={activacion?.active ?? false}
        completeOnStop={activacion?.completeOnStop ?? false}
      />
    );
  }
  IconoDiferido.displayName = `Deferred${nombre}`;
  return IconoDiferido;
}

export const DeferredArrowRight = crearIconoDiferido("ArrowRight", StaticArrowRight);
export const DeferredDownload = crearIconoDiferido("Download", StaticDownload);
export const DeferredMenu = crearIconoDiferido("Menu", StaticMenu);
