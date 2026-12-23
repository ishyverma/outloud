import type { ReactNode } from 'react';

const icon = (children: ReactNode) =>
  function Icon({ className = 'size-4' }: { className?: string }) {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    );
  };

export const Mic = icon(
  <>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" />
  </>,
);
export const Check = icon(<path d="M5 12.500l4.500 4.500L19 7.500" />);
export const Arrow = icon(<path d="M5 12h13M12.500 6l6 6-6 6" />);
export const Theme = icon(
  <>
    <circle cx="12" cy="12" r="8.500" />
    <path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor" />
  </>,
);
export const Sound = icon(
  <>
    <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" />
    <path d="M16 9a4.200 4.200 0 0 1 0 6M18.800 6a8.400 8.400 0 0 1 0 12" />
  </>,
);
export const Mute = icon(
  <>
    <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" />
    <path d="M16.500 9.500l5 5M21.500 9.500l-5 5" />
  </>,
);
export const File = icon(
  <path d="M13.500 3.500H7a1.500 1.500 0 0 0-1.500 1.500v14A1.500 1.500 0 0 0 7 20.500h10a1.500 1.500 0 0 0 1.500-1.500V8.500zM13.500 3.500v5h5" />,
);
export const Flame = icon(
  <path
    d="M12.500 2.500c.7 4.200 6.300 6.300 6.300 12.200a6.800 6.800 0 0 1-13.600 0c0-2.700 1.300-4.600 2.900-6 .1 1.900.8 3.100 2 3.700-.7-3.600.1-7.300 2.400-9.900z"
    fill="currentColor"
    stroke="none"
  />,
);
