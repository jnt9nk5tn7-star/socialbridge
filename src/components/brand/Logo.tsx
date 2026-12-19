import { useId } from "react";

const ARCH =
  "M0 31.6176V12.9632C0 5.80374 5.80374 0 12.9632 0C20.1227 0 25.9265 5.80374 25.9265 12.9632V31.6176H19.2868V12.9632C19.2868 9.47075 16.4557 6.63971 12.9632 6.63971C9.47075 6.63971 6.63971 9.47075 6.63971 12.9632V31.6176H0Z";

/** "Most / dva propojené oblouky": terracotta and apricot arches with a brick overlap. */
export function LogoMark({ className }: { className?: string }) {
  const clipId = useId();
  return (
    <svg
      className={className}
      width="43"
      height="26"
      // The design clips the 31.6 px arches to a 26 px tall frame, so the legs end flat.
      viewBox="0 -0.17 43 26"
      overflow="hidden"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={ARCH} />
        </clipPath>
      </defs>
      <path d={ARCH} fill="#C54B2A" />
      <path d={ARCH} fill="#F49B5E" transform="translate(17.074 0)" />
      <g clipPath={`url(#${clipId})`}>
        <path d={ARCH} fill="#913B2B" transform="translate(17.074 0)" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex h-11 w-[174px] shrink-0 items-center gap-[9px]">
      <LogoMark />
      <span className="whitespace-nowrap text-[21px] leading-[30px] font-extrabold tracking-[-0.046em] text-ink">
        Social Bridge
      </span>
    </span>
  );
}
