export function LogoMark({ className = 'h-8 w-8' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="6" fill="#0F2A4A" />
      <rect x="6" y="23.5" width="20" height="2.5" rx="1" fill="#D97706" />
      <path d="M16 6L6 11V13H26V11L16 6Z" fill="#FFFFFF" />
      <rect x="8.5" y="14.5" width="2.5" height="7.5" fill="#FFFFFF" />
      <rect x="14.75" y="14.5" width="2.5" height="7.5" fill="#FFFFFF" />
      <rect x="21" y="14.5" width="2.5" height="7.5" fill="#FFFFFF" />
    </svg>
  );
}
