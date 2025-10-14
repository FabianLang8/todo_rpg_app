// src/lib/storage.ts
import { STORE_VERSION, type Store, type UserState } from "./types";

const KEY = "todorpg.store.v1";

function defaultUser(): UserState {
  return {
    xp: 0,
    level: 1,
    streak: 0,
    bandit: {},
    badges: [],
  };
}

function defaultStore(): Store {
  return {
    version: STORE_VERSION,
    tasks: [],
    user: defaultUser(),
  };
}

/** Robust laden: validiert grob und fängt korrupten JSON ab. */
export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultStore();

    const data = JSON.parse(raw) as Partial<Store>;

    // Mini-Validierung + Migration-Stub
    if (!data || typeof data !== "object") return defaultStore();

    const version = typeof data.version === "number" ? data.version : 0;

    let store: Store;
    if (version === STORE_VERSION) {
      store = {
        version: STORE_VERSION,
        tasks: Array.isArray(data.tasks) ? data.tasks : [],
        user: {
          xp: data.user?.xp ?? 0,
          level: data.user?.level ?? 1,
          streak: data.user?.streak ?? 0,
          lastActiveDay: data.user?.lastActiveDay,
          bandit: data.user?.bandit ?? {},
          badges: data.user?.badges ?? [],
        },
      };
    } else {
      // Beispiel-Migrationspfad (derzeit identisch zu defaults)
      store = defaultStore();
    }

    return store;
  } catch {
    return defaultStore();
  }
}

export function saveStore(s: Store): void {
  const safe: Store = {
    version: STORE_VERSION,
    tasks: s.tasks ?? [],
    user: s.user ?? defaultUser(),
  };
  localStorage.setItem(KEY, JSON.stringify(safe));
}

/** Convenience: mutiere via Callback und speichere atomar. */
export function updateStore(mutator: (draft: Store) => void): Store {
  const current = loadStore();
  const draft: Store = JSON.parse(JSON.stringify(current)); // simple deep-copy
  mutator(draft);
  saveStore(draft);
  return draft;
}
