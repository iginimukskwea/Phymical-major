export function Logo({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M17.6 3.2c-.9 4.6-1.7 10.4-2.2 15.6-.4 4.6-.6 8-.5 9.9"
        stroke="currentColor"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
      <path
        d="M16.2 9.6c3.9-.5 7.4 1.6 7.8 5.5.4 4.3-3 7.9-7.4 7.9-4.2 0-7.2-3.2-6.9-7.1.3-3.5 2.9-5.9 6.5-6.3"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span className="font-semibold tracking-tight text-ink">Phymical</span>
      <span className="font-semibold tracking-tight text-ink-faint">-major</span>
    </span>
  );
}
