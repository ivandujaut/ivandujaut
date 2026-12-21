import type { SVGProps } from "react";

/**
 * Los íconos animados en reposo, dibujados sin `motion`. Es el mismo SVG que
 * pinta cada `IconComponent` en su estado `initial`, así que el cambio a la
 * versión animada (ver `deferred.tsx`) no se ve. Si se toca el trazo de un
 * ícono animado hay que tocarlo también acá.
 */
export type StaticIconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & { size?: number };

function Svg({ size = 28, children, ...props }: StaticIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  );
}

export function StaticArrowRight(props: StaticIconProps) {
  return (
    <Svg {...props}>
      <g>
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </g>
    </Svg>
  );
}

export function StaticDownload(props: StaticIconProps) {
  return (
    <Svg {...props}>
      <g>
        <path d="M12 15V3" />
        <path d="m7 10 5 5 5-5" />
      </g>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    </Svg>
  );
}

export function StaticMenu(props: StaticIconProps) {
  return (
    <Svg {...props}>
      <line x1={4} y1={6} x2={20} y2={6} />
      <line x1={4} y1={12} x2={20} y2={12} />
      <line x1={4} y1={18} x2={20} y2={18} />
    </Svg>
  );
}

export function StaticSun(props: StaticIconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="4" />
      <line x1="12" y1="4" x2="12" y2="2" />
      <line x1="17.7" y1="6.3" x2="19.1" y2="4.9" />
      <line x1="20" y1="12" x2="22" y2="12" />
      <line x1="17.7" y1="17.7" x2="19.1" y2="19.1" />
      <line x1="12" y1="20" x2="12" y2="22" />
      <line x1="6.3" y1="17.7" x2="4.9" y2="19.1" />
      <line x1="4" y1="12" x2="2" y2="12" />
      <line x1="6.3" y1="6.3" x2="4.9" y2="4.9" />
    </Svg>
  );
}

export function StaticMoon(props: StaticIconProps) {
  return (
    <Svg {...props}>
      <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
    </Svg>
  );
}
