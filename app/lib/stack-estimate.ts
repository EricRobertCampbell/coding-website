export function leastLikelyFirst<T extends { latent: number; title: string }>(
  items: T[],
) {
  return [...items].sort(
    (left, right) =>
      left.latent - right.latent || left.title.localeCompare(right.title),
  );
}

export function stackStudyPath(stackId: string, cardCount: number) {
  return cardCount === 0 ? `/stacks/${stackId}` : `/study/${stackId}`;
}

export function stackEstimateDisplay(reviewCount: number, latent: number) {
  if (reviewCount <= 0) {
    return { kind: "incomplete" as const };
  }
  return {
    kind: "bar" as const,
    percent: Math.round(latent * 100),
  };
}
