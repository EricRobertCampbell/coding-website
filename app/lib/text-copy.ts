export type CopyPlace = "front" | "back";
export type CopySide = "front" | "back" | "both";

export function parseCopyPlace(value: string): CopyPlace {
  return value === "back" ? "back" : "front";
}

export function parseCopySide(value: string): CopySide {
  if (value === "back" || value === "both") return value;
  return "front";
}

export function applyTextCopy(
  text: string,
  copy: string,
  place: CopyPlace,
): string {
  if (!copy) return text;
  return place === "front" ? `${copy}${text}` : `${text}${copy}`;
}

export function applyCardCopy({
  frontText,
  backText,
  copyText,
  copyPlace,
  copySide,
}: {
  frontText: string;
  backText: string;
  copyText: string;
  copyPlace: CopyPlace;
  copySide: CopySide;
}): { frontText: string; backText: string } {
  return {
    frontText:
      copySide === "back"
        ? frontText
        : applyTextCopy(frontText, copyText, copyPlace),
    backText:
      copySide === "front"
        ? backText
        : applyTextCopy(backText, copyText, copyPlace),
  };
}
