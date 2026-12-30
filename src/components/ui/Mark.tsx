/** The Axoraa "A", as a tile. */
export default function Mark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className}>
      <path fill="currentColor" d="M24 0h16l22 64H48l-4.8-14.4H20.8L16 64H2L24 0Zm8 14.4-8 24.9h16l-8-24.9Z" />
    </svg>
  );
}
