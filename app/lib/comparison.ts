import { publicDisplayName } from "./anonymize";

export function rankLearners(
  learners: Array<{
    userId: string;
    displayName: string;
    email: string;
    isMinor: boolean;
    latentScores: number[];
  }>,
  audience: "public" | "class",
) {
  return learners
    .map((learner) => ({
      userId: learner.userId,
      name: comparisonLabel(learner, audience),
      score: mean(learner.latentScores),
    }))
    .sort((left, right) => right.score - left.score)
    .map((learner, index) => ({ ...learner, rank: index + 1 }));
}

function comparisonLabel(
  learner: {
    displayName: string;
    email: string;
    isMinor: boolean;
  },
  audience: "public" | "class",
) {
  if (learner.isMinor && audience === "public") {
    return publicDisplayName({
      displayName: learner.displayName,
      isMinor: learner.isMinor,
      audience,
    });
  }
  return learner.email;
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
