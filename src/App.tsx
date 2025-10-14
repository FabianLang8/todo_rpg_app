import React, { useEffect, useState } from "react";
import { loadStore, updateStore } from "./lib/storage";
import { uid } from "./lib/types";
import { addXpToUser, updateStreak } from "./lib/xp";
import type { Store, Task } from "./lib/types";
import { chooseArmEpsilonGreedy, summary as banditSummary } from "./lib/bandit";

type Difficulty = "easy" | "medium" | "hard";

/** Kleines Formular-Component zum Anlegen von Tasks */
function TaskForm({ onAdd }: { onAdd: (title: string, tag: string, difficulty: Difficulty) => void }) {
  const [title, setTitle] = React.useState("");
  const [tag, setTag] = React.useState("");
  const [difficulty, setDifficulty] = React.useState<Difficulty>("easy");

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!title.trim()) return;
    onAdd(title.trim(), tag.trim() || "general", difficulty);
    setTitle("");
    setTag("");
    setDifficulty("easy");
  };

  return (
    <form onSubmit={submit} className="flex gap-2 items-center">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Aufgabe"
        className="px-3 py-2 rounded-md border flex-1"
      />
      <input
        value={tag}
        onChange={(e) => setTag(e.target.value)}
        placeholder="Tag (z. B. study)"
        className="px-3 py-2 rounded-md border w-36"
      />
      <select
        value={difficulty}
        onChange={(e) => setDifficulty(e.target.value as Difficulty)}
        className="px-3 py-2 rounded-md border"
      >
        <option value="easy">easy</option>
        <option value="medium">medium</option>
        <option value="hard">hard</option>
      </select>
      <button type="submit" className="px-3 py-2 rounded-md border">
        Add
      </button>
    </form>
  );
}


export default function App() {
  // initial load from localStorage
  const [store, setStore] = useState<Store>(() => loadStore());

  // state für aktuelle Empfehlung
  const [recommendedTag, setRecommendedTag] = useState<string | undefined>(undefined);

  // Recommend-Handler: wählt mit epsilon eine Tag-Empfehlung aus vorhandenen arms.
  // fallback: wenn es Tasks ohne Tag gibt, empfehle "general" oder das erste Tag.
  const recommendNext = (epsilon = 0.2) => {
    const arms = store.user.bandit ?? {};
    const chosen = chooseArmEpsilonGreedy(arms, epsilon);
    if (chosen) {
      setRecommendedTag(chosen);
      return chosen;
    }

    // fallback: choose tag from open tasks
    const openTags = Array.from(new Set(store.tasks.filter(t => !t.done).map(t => t.tag ?? "general")));
    const fallback = openTags.length > 0 ? openTags[0] : undefined;
    setRecommendedTag(fallback);
    return fallback;
  };


  // listen to storage events (z. B. anderer Tab) und reload
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key.startsWith("todorpg.store")) {
        setStore(loadStore());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // --- Actions ---

  const addTask = (title: string, tag: string, difficulty: Difficulty) => {
    const next = updateStore((draft) => {
      draft.tasks.push({
        id: uid(),
        title,
        difficulty,
        tag,
        done: false,
        createdAt: Date.now(),
      } as Task);
    });
    setStore(next);
  };


  const completeTask = (taskId: string) => {
    const next = updateStore((draft) => {
      const t = draft.tasks.find((x) => x.id === taskId);
      if (!t || t.done) return;

      // mark done
      t.done = true;
      t.completedAt = Date.now();

      // update streak
      draft.user = updateStreak(draft.user, new Date());

      // add xp
      draft.user = addXpToUser(draft.user, t.difficulty);

      // simple bandit bookkeeping: ensure arm exists & count pull + reward
      const tag = t.tag ?? "none";
      draft.user.bandit[tag] = draft.user.bandit[tag] ?? { pulls: 0, reward: 0 };
      draft.user.bandit[tag].pulls += 1;
      draft.user.bandit[tag].reward += 1.0; // we'll normalize/interpret later
    });
    setStore(next);
  };

  const completeFirstOpen = () => {
    const first = store.tasks.find((t) => !t.done);
    if (first) completeTask(first.id);
  };

  const resetStore = () => {
    // für Entwicklung: löscht alles
    localStorage.removeItem("todorpg.store.v1");
    const fresh = loadStore();
    setStore(fresh);
  };

  // --- UI helpers ---
  const openCount = store.tasks.filter((t) => !t.done).length;
  const doneCount = store.tasks.filter((t) => t.done).length;

  return (
    <div className="min-h-screen max-w-2xl mx-auto p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">TodoRPG</h1>
        <div className="flex flex-col items-end text-sm">
          <div>
            Level <b>{store.user.level}</b> · XP <b>{store.user.xp}</b>
          </div>
          <div>Streak: <b>{store.user.streak}</b></div>
        </div>
      </header>

      <section className="rounded-2xl border p-4 space-y-4">
        <div className="flex flex-col gap-3">
          <TaskForm onAdd={addTask} />
          <div className="flex gap-3">
            <button
              className="px-4 py-2 rounded-xl border hover:bg-zinc-100 dark:hover:bg-zinc-800"
              onClick={() => {
                // optional: einfacher Dummy mit random tag
                const tags = ["study", "sport", "work", "general"];
                const t = tags[Math.floor(Math.random() * tags.length)];
                addTask("Quick-Quest", t, "easy");
              }}
            >
              Quick Dummy (random tag)
            </button>

            <button
              className="px-4 py-2 rounded-xl border hover:bg-zinc-100 dark:hover:bg-zinc-800"
              onClick={completeFirstOpen}
              disabled={openCount === 0}
            >
              Erste offene Aufgabe abschließen (Demo)
            </button>

            <button
              className="px-3 py-2 rounded-xl border text-xs opacity-70"
              onClick={resetStore}
            >
              Reset (Dev)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <h3 className="font-semibold mb-2">Offene Aufgaben ({openCount})</h3>
            <ul className="space-y-2">
              {store.tasks.filter((t) => !t.done).length === 0 && (
                <li className="text-sm opacity-70">Keine offenen Aufgaben</li>
              )}
              {store.tasks
                .filter((t) => !t.done)
                .map((t) => (
                  <li key={t.id} className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{t.title}</div>
                      <div className="text-xs opacity-70">
                        {t.difficulty} · {t.tag ?? "—"}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="px-3 py-1 rounded-md border text-sm"
                        onClick={() => completeTask(t.id)}
                      >
                        Erledigen
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Erledigt ({doneCount})</h3>
            <ul className="space-y-2">
              {store.tasks.filter((t) => t.done).length === 0 && (
                <li className="text-sm opacity-70">Noch nichts erledigt</li>
              )}
              {store.tasks
                .filter((t) => t.done)
                .map((t) => (
                  <li key={t.id}>
                    <div className="font-medium">{t.title}</div>
                    <div className="text-xs opacity-70">
                      {t.difficulty} · {t.tag ?? "—"} ·{" "}
                      {t.completedAt ? new Date(t.completedAt).toLocaleString() : ""}
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </section>
      <button
        className="px-4 py-2 rounded-xl border hover:bg-zinc-100 dark:hover:bg-zinc-800"
        onClick={() => recommendNext(0.2)}
      >
        Nächste Quest empfehlen
      </button>
      {recommendedTag && (
        <div className="mt-3 p-3 rounded-md bg-amber-50 dark:bg-amber-900/20 border">
          <div className="text-sm">Empfohlener Tag: <b>{recommendedTag}</b></div>
          <div className="text-xs opacity-80">Klicke auf eine Aufgabe aus diesem Tag, um Exploit zu nutzen.</div>
        </div>
      )}
      <section className="rounded-2xl border p-4">
        <h3 className="font-semibold mb-2">Badges</h3>
        <div className="flex gap-2 flex-wrap">
          {store.user.badges.length === 0 && <div className="text-sm opacity-70">Keine Badges</div>}
          {store.user.badges.map((b) => (
            <div key={b} className="px-3 py-1 rounded-full border text-sm">
              {b}
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-2xl border p-4">
        <h3 className="font-semibold mb-2">Bandit-Statistiken</h3>
        <div className="text-xs opacity-80 mb-2">Tag · Pulls · Avg-Reward</div>
        <div className="flex gap-2 flex-wrap">
          {banditSummary(store.user.bandit).length === 0 && (
            <div className="text-sm opacity-70">Keine Bandit-Daten</div>
          )}
          {banditSummary(store.user.bandit).map((s) => (
            <div key={s.tag} className="px-3 py-1 rounded-full border text-sm">
              {s.tag} · {s.pulls} · {s.avg.toFixed(2)}
            </div>
          ))}
        </div>
      </section>


      <footer className="text-xs opacity-70">
        React + TypeScript + Tailwind – persistiert in localStorage.
      </footer>
    </div>
  );
}
