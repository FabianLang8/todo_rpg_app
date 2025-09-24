import { useState } from "react";

export default function App() {
  // Kleines State-Beispiel zum Testen des Toolings
  const [xp, setXp] = useState(0);
  const level = Math.floor(1 + xp / 100);

  return (
    <div className="min-h-screen max-w-2xl mx-auto p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">TodoRPG</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm">Level: <b>{level}</b></span>
          <span className="text-sm">XP: <b>{xp}</b></span>
        </div>
      </header>

      <section className="rounded-2xl border p-4">
        <h2 className="font-semibold mb-2">Schnelltest</h2>
        <p className="text-sm opacity-80 mb-3">
          Klicke, um +10 XP zu bekommen. (Test)
        </p>
        <button
          className="px-4 py-2 rounded-xl border hover:bg-zinc-100 dark:hover:bg-zinc-800"
          onClick={() => setXp((x) => x + 10)}
        >
          +10 XP
        </button>
      </section>

      <footer className="text-xs opacity-70">
        React + TypeScript + Tailwind – MVP-Skeleton
      </footer>
    </div>
  );
}
