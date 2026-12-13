/** Three people, the middle one in front (as in the client's mockups). Line icon, lucide-style. */
export function PeopleIcon({
  stroke = "currentColor",
  strokeWidth = 1.5,
  className,
}: {
  stroke?: string;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="8.2" r="3.2" />
      <path d="M6.2 20.5v-1a5.8 5.8 0 0 1 11.6 0v1" />
      <circle cx="4.9" cy="9.6" r="2.2" />
      <path d="M1 18.6v-.5a3.9 3.9 0 0 1 4.5-3.85" />
      <circle cx="19.1" cy="9.6" r="2.2" />
      <path d="M23 18.6v-.5a3.9 3.9 0 0 0-4.5-3.85" />
    </svg>
  );
}
