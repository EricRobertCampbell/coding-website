import { cardMarkup } from "~/lib/card-markup";

export function CardMarkup({
  text,
  empty,
  className = "",
}: {
  text: string;
  empty?: string;
  className?: string;
}) {
  const html = cardMarkup(text);
  if (!html) {
    return empty ? <p className={className}>{empty}</p> : null;
  }
  return (
    <div
      className={`card-markup ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
