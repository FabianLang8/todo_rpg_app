export type Difficulty = "easy" | "medium" | "hard";
export type Tag = string;

export interface Task {
  id: string;
  title: string;
  tag?: Tag;
  difficulty: Difficulty;
  createdAt: number;   //ms
  completedAt?: number;
  done: boolean;
}

export interface BanditArm {
  pulls: number;   // wie oft empfohlen/gewählt
  reward: number;  // aufsummierte Belohnung (0..1 normiert)
}

export interface UserState {
  xp: number;
  level: number;
  streak: number;
  lastActiveDay?: string; //
  bandit: Record<Tag, BanditArm>;
  badges: string[];
}

export interface Store {
  version: number;
  tasks: Task[];
  user: UserState;
}

export const STORE_VERSION = 1;

// Für Ids
export function uid(prefix = "t"): string {
  return (
    prefix +
    "-" +
    Math.random().toString(36).slice(2, 8) +
    "-" +
    Date.now().toString(36)
  );
}
