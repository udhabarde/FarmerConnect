
const PATHS = {
  leaf: (
    <>
      <path d="M12 21V9" />
      <path d="M12 14c-4 0-6.5-2.3-6.5-6 4 0 6.5 2.3 6.5 6Z" />
      <path d="M12 11c4 0 6.5-2.3 6.5-6-4 0-6.5 2.3-6.5 6Z" />
    </>
  ),

  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),

  box: (
    <>
      <path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z" />
      <path d="M4 8l8 4 8-4" />
      <path d="M12 12v8" />
    </>
  ),

  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),

  key: (
    <>
      <circle cx="8" cy="12" r="3.5" />
      <path d="M11.5 12H20M17 12v3" />
    </>
  ),

  logout: (
    <>
      <path d="M10 5H5v14h5" />
      <path d="M14 8l4 4-4 4M18 12H9" />
    </>
  ),

  cart: (
    <>
      <path d="M3 4h2.5l2 11h10l2-8H7" />
      <circle cx="9" cy="19" r="1.4" />
      <circle cx="17" cy="19" r="1.4" />
    </>
  ),

  receipt: (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M9 8h6M9 12h6" />
    </>
  ),

  plus: <path d="M12 5v14M5 12h14" />,

  image: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="M5 17l5-4 3 2.5 3-3 3 3.5" />
    </>
  ),

  userPlus: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.5-5.5 6.5-5.5" />
      <path d="M19 8v8M15 12h8" />
    </>
  ),

  package: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="M3 8v9l9 5 9-5V8" />
      <path d="M12 13v9" />
    </>
  ),

  handshake: (
    <>
      <path d="m3 12 4-4 4 1 3-1 7 4" />
      <path d="m3 12 6 6 3-2 2 1 7-7" />
      <path d="m7 8 3-3 5 1 3 2" />
      <path d="m9 18 2 2M12 16l2 2" />
    </>
  ),
};

const Icon = ({ name, size = 20, className = "" }) => {
  const icon = PATHS[name];

  if (!icon) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {icon}
    </svg>
  );
};

export default Icon;
