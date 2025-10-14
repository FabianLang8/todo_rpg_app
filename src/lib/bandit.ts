import type { BanditArm } from "./types";

/**
 * Epsilon-Greedy Bandit helpers.
 *
 * - arms: Record<tag, BanditArm>
 * - epsilon: probability to explore (choose a random arm)
 *
 * Note: BanditArm.reward is cumulative reward; average reward = reward / pulls (if pulls>0).
 */

export function ensureArm(arms: Record<string, BanditArm>, tag: string): void {
  if (!arms[tag]) arms[tag] = { pulls: 0, reward: 0 };
}

export function averageReward(arm: BanditArm): number {
  if (!arm || arm.pulls <= 0) return 0;
  return arm.reward / arm.pulls;
}

/** Returns list of tags from arms (incl. those with zero pulls). */
export function tagsFromArms(arms: Record<string, BanditArm>): string[] {
  return Object.keys(arms);
}

/** Choose an arm by epsilon-greedy.
 *  - if no arms exist, returns undefined
 */
export function chooseArmEpsilonGreedy(
  arms: Record<string, BanditArm>,
  epsilon = 0.2,
  rng = Math.random
): string | undefined {
  const tags = tagsFromArms(arms);
  if (tags.length === 0) return undefined;

  // Explore with prob epsilon
  if (rng() < epsilon) {
    // choose uniformly random tag
    return tags[Math.floor(rng() * tags.length)];
  }

  // Exploit: choose tag with highest average reward.
  let bestTag = tags[0];
  let bestVal = averageReward(arms[bestTag]);

  for (let i = 1; i < tags.length; i++) {
    const t = tags[i];
    const val = averageReward(arms[t]);
    if (val > bestVal) {
      bestVal = val;
      bestTag = t;
    }
  }

  return bestTag;
}

/** Update arm with observed reward (0..1) and increment pulls. Pure-ish: mutates provided arms object. */
export function recordArmResult(
  arms: Record<string, BanditArm>,
  tag: string,
  reward: number
): void {
  if (!arms[tag]) arms[tag] = { pulls: 0, reward: 0 };
  arms[tag].pulls += 1;
  arms[tag].reward += reward;
}

/** Return a sorted summary array for display (tag, pulls, avg) */
export function summary(arms: Record<string, BanditArm>) {
  return Object.entries(arms)
    .map(([tag, arm]) => ({
      tag,
      pulls: arm.pulls,
      avg: arm.pulls > 0 ? arm.reward / arm.pulls : 0,
    }))
    .sort((a, b) => b.avg - a.avg);
}
