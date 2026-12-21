import { edmontonDayKey } from "./study-day";

export function reviewedOnDay(
  results: Array<{ date: Date }>,
  today: string,
) {
  return results.some((result) => edmontonDayKey(result.date) === today);
}

export function studyReadyCount({
  done,
  newRemaining,
  olderRemaining,
  stacks,
}: {
  done: number;
  newRemaining: number;
  olderRemaining: number;
  stacks: Array<{
    newRemaining: number;
    olderRemaining: number;
    unreviewedNew: number;
    unreviewedOlder: number;
  }>;
}) {
  let stackNew = 0;
  let stackOlder = 0;
  for (const stack of stacks) {
    stackNew += Math.min(Math.max(0, stack.newRemaining), stack.unreviewedNew);
    stackOlder += Math.min(
      Math.max(0, stack.olderRemaining),
      stack.unreviewedOlder,
    );
  }
  const stillNew = Math.min(Math.max(0, newRemaining), stackNew);
  const stillOlder = Math.min(Math.max(0, olderRemaining), stackOlder);
  return done + stillNew + stillOlder;
}

export function formatStudyProgress(done: number, ready: number) {
  return `${done} / ${ready}`;
}
