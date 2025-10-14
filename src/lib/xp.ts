import { type Difficulty, type UserState } from "./types";

/** XP-Punkte pro Difficulty */
export const XP_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 10,
  medium: 25,
  hard: 50,
};

/** Gesamte XP, die benötigt werden, um Level n zu erreichen (n >= 1). */
export function totalXpForLevel(n: number): number {
  if (n <= 1) return 0;
  // 100 * n*(n-1)/2
  return Math.floor((100 * n * (n - 1)) / 2);
}

/** Bestimme Level aus totaler XP */
export function levelFromXp(xp: number): number {
  // einfache inverse search (n is small in practice)
  let n = 1;
  while (totalXpForLevel(n + 1) <= xp) n++;
  return n;
}

/** XP bis zum nächsten Level (0 wenn bereits max auf current formula) */
export function xpToNextLevel(xp: number): { currentLevel: number; xpThisLevel: number; xpForNextLevel: number; remaining: number } {
  const currentLevel = levelFromXp(xp);
  const forNext = totalXpForLevel(currentLevel + 1);
  const xpThisLevel = xp - totalXpForLevel(currentLevel);
  const remaining = Math.max(0, forNext - xp);
  return { currentLevel, xpThisLevel, xpForNextLevel: forNext - totalXpForLevel(currentLevel), remaining };
}

/** Addiere XP basierend auf difficulty und gib neues UserState zurück (pure). */
export function addXpToUser(user: UserState, difficulty: Difficulty, bonus = 0): UserState {
  const gain = (XP_BY_DIFFICULTY[difficulty] || 0) + bonus;
  const newXp = user.xp + gain;
  const newLevel = levelFromXp(newXp);
  const leveledUp = newLevel > user.level;

  const next: UserState = {
    ...user,
    xp: newXp,
    level: newLevel,
  };

  // Option: add badge on level up (example)
  if (leveledUp) {
    next.badges = Array.from(new Set([...next.badges, `level-${newLevel}`]));
  }

  return next;
}

/** Helfer: YYYY-MM-DD lokal */
export function ymdFromDate(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Update streak: returns updated user state */
export function updateStreak(user: UserState, today = new Date()): UserState {
  const todayYMD = ymdFromDate(today);
  const last = user.lastActiveDay;
  if (last === todayYMD) return user; // already counted today

  // compute yesterday in local time
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayYMD = ymdFromDate(yesterday);

  const next: UserState = { ...user };

  if (last === yesterdayYMD) {
    next.streak = (next.streak || 0) + 1;
  } else {
    next.streak = 1;
  }

  next.lastActiveDay = todayYMD;

  // simple badge rule
  if (next.streak === 3) next.badges = Array.from(new Set([...next.badges, "streak-3"]));
  if (next.streak === 7) next.badges = Array.from(new Set([...next.badges, "streak-7"]));

  return next;
}
