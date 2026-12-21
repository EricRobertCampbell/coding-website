export function publicDisplayName({
  displayName,
  isMinor,
  audience,
}: {
  displayName: string;
  isMinor: boolean;
  audience: "public" | "class" | "self";
}) {
  if (!isMinor || audience !== "public") {
    return displayName;
  }
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0]?.toUpperCase() ?? "*";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0]?.toUpperCase() : "*";
  return `${first}. ${last}.`;
}
