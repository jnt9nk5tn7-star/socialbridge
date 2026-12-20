import type { ReactNode, SVGProps } from "react";

/**
 * Icons of the settings, accounts and workspace screens, traced from the Figma "Ikona / …"
 * components at their native size. Like src/components/icons.tsx they stroke with currentColor.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function make(viewBox: number, strokeWidth: number, body: ReactNode) {
  return function Icon({ size = viewBox, ...props }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${viewBox} ${viewBox}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        {body}
      </svg>
    );
  };
}

export const BackIcon = make(17, 1.34583, <path d="M13.4589 8.50015H3.54225M8.50058 3.54181L3.54225 8.50015L8.50058 13.4585" />);
export const RightIcon = make(17, 1.31042, <path d="M3.54236 8.50017H13.459M8.50069 13.4585L13.459 8.50017L8.50069 3.54184" />);
export const ChevronRightIcon = make(20, 1.58333, <path d="M7.5 15L12.5 10L7.5 5" />);
export const CompareIcon = make(
  17,
  1.34583,
  <path d="M2.125 4.25H14.875L12.0417 1.41667M14.875 12.75H2.125L4.95833 15.5833M4.95833 7.08333V9.91667M12.0417 7.08333V9.91667" />,
);
export const LayersIcon = make(
  22,
  1.74167,
  <path d="M1.83333 11L11 15.5833L20.1667 11M1.83333 15.5833L11 20.1667L20.1667 15.5833M11 1.83333L20.1667 6.41667L11 11L1.83333 6.41667L11 1.83333Z" />,
);
export const ChatIcon = make(
  17,
  1.275,
  <path d="M14.875 8.14585C14.8774 9.08076 14.659 10.003 14.2375 10.8375C13.7377 11.8375 12.9694 12.6786 12.0186 13.2666C11.0678 13.8546 9.97209 14.1663 8.85417 14.1667C7.91926 14.1691 6.997 13.9507 6.1625 13.5292L2.125 14.875L3.47083 10.8375C3.04933 10.003 2.8309 9.08076 2.83333 8.14585C2.83377 7.02793 3.14543 5.93221 3.73343 4.98141C4.32142 4.03061 5.16251 3.2623 6.1625 2.76252C6.997 2.34101 7.91926 2.12258 8.85417 2.12502H9.20833C10.6847 2.20647 12.0792 2.82964 13.1248 3.87521C14.1704 4.92078 14.7935 6.31527 14.875 7.79169V8.14585Z" />,
);
export const FileIcon = make(
  17,
  1.59375,
  <path d="M14.1667 5.66667L9.91667 1.41667H4.25C3.87428 1.41667 3.51394 1.56592 3.24827 1.8316C2.98259 2.09728 2.83333 2.45761 2.83333 2.83333V14.1667C2.83333 14.5424 2.98259 14.9027 3.24827 15.1684C3.51394 15.4341 3.87428 15.5833 4.25 15.5833H12.75C13.1257 15.5833 13.4861 15.4341 13.7517 15.1684C14.0174 14.9027 14.1667 14.5424 14.1667 14.1667V5.66667ZM9.91667 1.41667V5.66667H14.1667M5.66667 9.20833H11.3333M5.66667 12.0417H9.20833" />,
);
export const InfoIcon = make(
  23,
  1.77292,
  <>
    <path d="M21.0833 11.5C21.0833 16.7927 16.7927 21.0833 11.5 21.0833C6.20727 21.0833 1.91667 16.7927 1.91667 11.5C1.91667 6.20727 6.20727 1.91667 11.5 1.91667C16.7927 1.91667 21.0833 6.20727 21.0833 11.5Z" />
    <path d="M11.5 15.3333V11.5M11.5 7.66667H11.5096" />
  </>,
);
export const SendIcon = make(19, 1.78125, <path d="M8.70833 10.2917L1.58333 7.125L17.4167 1.58333L11.875 17.4167L8.70833 10.2917ZM17.4167 1.58333L8.70833 10.2917" />);
