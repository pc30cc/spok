import { siWordpress } from "simple-icons";

/** WordPress's mark, in the text's colour. */
export function WordPressGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d={siWordpress.path} />
    </svg>
  );
}
