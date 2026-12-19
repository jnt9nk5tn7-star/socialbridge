import type { SVGProps } from "react";

/**
 * Icons traced from the Figma prototype ("Ikona / …" components).
 * Every icon strokes with currentColor so it follows the text colour and theme.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function make(viewBox: number, strokeWidth: number, body: React.ReactNode) {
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

// 18 px navigation icons
export const CalendarIcon = make(
  18,
  1.425,
  <>
    <path d="M3.75 3H14.25C15.0784 3 15.75 3.67157 15.75 4.5V14.25C15.75 15.0784 15.0784 15.75 14.25 15.75H3.75C2.92157 15.75 2.25 15.0784 2.25 14.25V4.5C2.25 3.67157 2.92157 3 3.75 3Z" />
    <path d="M6 1.5V4.5M12 1.5V4.5M2.25 7.5H15.75M6 10.5H6.0075M9 10.5H9.0075M12 10.5H12.0075M6 13.5H6.0075M9 13.5H9.0075" />
  </>,
);

export const TickCircleIcon = make(
  18,
  1.425,
  <>
    <path d="M16.5 9C16.5 13.1421 13.1421 16.5 9 16.5C4.85786 16.5 1.5 13.1421 1.5 9C1.5 4.85786 4.85786 1.5 9 1.5C13.1421 1.5 16.5 4.85786 16.5 9Z" />
    <path d="M6 9L8.25 11.25L12 6.75" />
  </>,
);

export const ImageIcon = make(
  18,
  1.425,
  <>
    <path d="M3.75 3H14.25C15.0784 3 15.75 3.67157 15.75 4.5V14.25C15.75 15.0784 15.0784 15.75 14.25 15.75H3.75C2.92157 15.75 2.25 15.0784 2.25 14.25V4.5C2.25 3.67157 2.92157 3 3.75 3Z" />
    <path d="M7.5 6.75C7.5 7.37132 6.99632 7.875 6.375 7.875C5.75368 7.875 5.25 7.37132 5.25 6.75C5.25 6.12868 5.75368 5.625 6.375 5.625C6.99632 5.625 7.5 6.12868 7.5 6.75Z" />
    <path d="M15.75 11.25L12 7.5L3.75 15.75" />
  </>,
);

export const ChartIcon = make(
  18,
  1.425,
  <path d="M2.25 2.25V15.75H15.75M6.75 12.75V6.75M10.5 12.75V3.75M14.25 12.75V8.25" />,
);

export const SlidersIcon = make(
  18,
  1.425,
  <path d="M3 15.75V10.5M3 7.5V2.25M9 15.75V9M9 6V2.25M15 15.75V12M15 9V2.25M0.75 10.5H5.25M6.75 6H11.25M12.75 12H17.25" />,
);

export const PlusIcon = make(18, 1.6875, <path d="M3.75 9H14.25M9 3.75V14.25" />);

// 19 px period arrows
export const PrevIcon = make(19, 1.50417, <path d="M11.875 14.25L7.125 9.5L11.875 4.75" />);
export const NextIcon = make(19, 1.50417, <path d="M7.125 14.25L11.875 9.5L7.125 4.75" />);

// 13 px chevron used by the workspace switcher (rotated 90° in the design)
export const ChevronDownIcon = make(13, 1.02917, <path d="M3.25 4.875L6.5 8.125L9.75 4.875" />);

// 20 px workspace mark
export const MountainIcon = make(20, 1.875, <path d="M6.66667 2.5L10 9.16667L14.1667 5L18.3333 17.5H1.66667L6.66667 2.5Z" />);

// 14 px state icons
export const ClockIcon = make(
  14,
  1.16667,
  <>
    <path d="M12.8333 7C12.8333 10.2217 10.2217 12.8333 7 12.8333C3.77834 12.8333 1.16667 10.2217 1.16667 7C1.16667 3.77834 3.77834 1.16667 7 1.16667C10.2217 1.16667 12.8333 3.77834 12.8333 7Z" />
    <path d="M7 3.5V7L9.33333 8.16667" />
  </>,
);

export const SmallTickIcon = make(
  14,
  1.16667,
  <>
    <path d="M12.8333 7C12.8333 10.2217 10.2217 12.8333 7 12.8333C3.77834 12.8333 1.16667 10.2217 1.16667 7C1.16667 3.77834 3.77834 1.16667 7 1.16667C10.2217 1.16667 12.8333 3.77834 12.8333 7Z" />
    <path d="M4.66667 7L6.41667 8.75L9.33333 5.25" />
  </>,
);

export const PencilIcon = make(
  14,
  1.16667,
  <path d="M8.75 2.91667L11.0833 5.25M9.91667 1.75C10.2365 1.50062 10.6364 1.37674 11.0412 1.40169C11.446 1.42664 11.8278 1.5987 12.1145 1.88547C12.4013 2.17225 12.5734 2.55397 12.5983 2.95876C12.6233 3.36356 12.4994 3.76351 12.25 4.08334L4.375 11.9583L1.16667 12.8333L2.04167 9.625L9.91667 1.75Z" />,
);

export const ChatIcon = make(
  14,
  1.16667,
  <path d="M12.25 6.70833C12.252 7.47826 12.0721 8.23777 11.725 8.925C11.3134 9.74852 10.6807 10.4412 9.89768 10.9254C9.11467 11.4096 8.21231 11.6663 7.29167 11.6667C6.52174 11.6687 5.76223 11.4888 5.075 11.1417L1.75 12.25L2.85833 8.925C2.51121 8.23777 2.33133 7.47826 2.33333 6.70833C2.33369 5.78769 2.59036 4.88533 3.07459 4.10232C3.55882 3.31931 4.25148 2.68658 5.075 2.275C5.76223 1.92788 6.52174 1.74799 7.29167 1.75H7.58333C8.7992 1.81708 9.94761 2.33028 10.8087 3.19133C11.6697 4.05239 12.1829 5.2008 12.25 6.41667V6.70833Z" />,
);

export const AlertIcon = make(
  14,
  1.16667,
  <>
    <path d="M12.8333 7C12.8333 10.2217 10.2217 12.8333 7 12.8333C3.77834 12.8333 1.16667 10.2217 1.16667 7C1.16667 3.77834 3.77834 1.16667 7 1.16667C10.2217 1.16667 12.8333 3.77834 12.8333 7Z" />
    <path d="M7 4.66667V7M7 9.33333H7.00583" />
  </>,
);

// 18 px library filter icon ("Ikona / layers")
export const LayersIcon = make(
  18,
  1.425,
  <path d="M1.5 9L9 12.75L16.5 9M1.5 12.75L9 16.5L16.5 12.75M9 1.5L16.5 5.25L9 9L1.5 5.25L9 1.5Z" />,
);

// 19 px "open" arrow on library cards ("Ikona / up")
export const ArrowUpRightIcon = make(19, 1.46458, <path d="M5.54167 13.4583L13.4583 5.54167M13.4583 13.4583V5.54167H5.54167" />);

// 28 px tip icon ("Ikona / bookmark")
export const BookmarkIcon = make(
  28,
  2.15833,
  <path d="M22.1667 24.5L14 19.8333L5.83333 24.5V5.83333C5.83333 5.21449 6.07917 4.621 6.51675 4.18342C6.95434 3.74583 7.54783 3.5 8.16667 3.5H19.8333C20.4522 3.5 21.0457 3.74583 21.4832 4.18342C21.9208 4.621 22.1667 5.21449 22.1667 5.83333V24.5Z" />,
);
