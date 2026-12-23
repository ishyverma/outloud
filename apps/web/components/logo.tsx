/** Pip from far away: a woolly head, two listening ears and big eyes. */
export function Logo({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <path
        d="M6 17C2 9 4 2 10 2.500 15 3 17 7 17 11zM34 17c4-8 2-15-4-14.500C25 3 23 7 23 11z"
        fill="#6f9aff"
      />
      <path
        d="M20 7.500c9.500 0 16 6.500 16 15S29.500 38 20 38 4 31.500 4 22.500s6.500-15 16-15z"
        fill="#2f62ff"
      />
      <path
        d="M20 14.500c2.500 0 3.500-2 7-2 4.500 0 7 3.800 7 8.500 0 6-6.500 9.500-14 9.500S6 27 6 21c0-4.700 2.500-8.500 7-8.500 3.500 0 4.500 2 7 2z"
        fill="#cfdeff"
      />
      <circle cx="13.500" cy="21" r="5.400" fill="#fff" />
      <circle cx="26.500" cy="21" r="5.400" fill="#fff" />
      <circle cx="14.200" cy="21.300" r="3.700" fill="#0b1140" />
      <circle cx="25.800" cy="21.300" r="3.700" fill="#0b1140" />
      <circle cx="13" cy="19.900" r="1.200" fill="#fff" />
      <circle cx="24.600" cy="19.900" r="1.200" fill="#fff" />
    </svg>
  );
}
