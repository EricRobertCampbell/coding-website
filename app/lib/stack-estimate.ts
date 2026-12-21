export function stackEstimateDisplay(reviewCount: number, latent: number) {
  if (reviewCount <= 0) {
    return { kind: "incomplete" as const };
  }
  return {
    kind: "bar" as const,
    percent: Math.round(latent * 100),
  };
}
