export function stackOutcomeIds({
  stackOutcomeIds,
  cardSetOutcomeIds,
  cardOutcomeIds,
}: {
  stackOutcomeIds: string[];
  cardSetOutcomeIds: string[];
  cardOutcomeIds: string[];
}) {
  return [...new Set([...stackOutcomeIds, ...cardSetOutcomeIds, ...cardOutcomeIds])];
}
