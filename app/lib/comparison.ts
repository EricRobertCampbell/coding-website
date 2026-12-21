import { publicDisplayName } from "./anonymize";

export function rankLearners(
  learners: Array<{
    userId: string;
    displayName: string;
    isMinor: boolean;
    latentScores: number[];
  }>,
  audience: "public" | "class",
) {
  return learners
    .map((learner) => ({
      userId: learner.userId,
      name: publicDisplayName({
        displayName: learner.displayName,
        isMinor: learner.isMinor,
        audience,
      }),
      score: mean(learner.latentScores),
    }))
    .sort((left, right) => right.score - left.score)
    .map((learner, index) => ({ ...learner, rank: index + 1 }));
}

export function rankingPercents(own: number, group: number) {
  return `${Math.round(own * 100)}% / ${Math.round(group * 100)}%`;
}

function mean(values: number[]) {
  if (values.length === 0) {
    return 0.5;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
