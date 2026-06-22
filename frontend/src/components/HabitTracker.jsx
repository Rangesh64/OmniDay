import { useMemo } from "react";
import { Flame, Check } from "lucide-react";

function lastNDays(n) {
    const out = [];
    const d = new Date();
    for (let i = n - 1; i >= 0; i--) {
        const x = new Date(d);
        x.setDate(d.getDate() - i);
        out.push(x.toISOString().slice(0, 10));
    }
    return out;
}

function streak(completions) {
    if (!completions || completions.length === 0) return 0;
    const set = new Set(completions);
    let s = 0;
    const d = new Date();
    while (set.has(d.toISOString().slice(0, 10))) {
        s += 1;
        d.setDate(d.getDate() - 1);
    }
    return s;
}

export default function HabitTracker({ habits, onToggle }) {
    const days = useMemo(() => lastNDays(28), []);
    const today = new Date().toISOString().slice(0, 10);

    if (habits.length === 0) {
        return (
            <div>
                <p className="overline mb-4">habits · streaks</p>
                <div className="border border-dashed border-zinc-800 rounded-sm p-8 text-center">
                    <Flame className="w-6 h-6 mx-auto text-zinc-700 mb-3" strokeWidth={1.5} />
                    <p className="text-zinc-500 text-sm">
                        No habits yet. Try{" "}
                        <span className="text-rust font-mono">&ldquo;drink 4L water every day&rdquo;</span>
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div>
            <p className="overline mb-4">habits · streaks</p>
            <div className="space-y-4" data-testid="habit-tracker">
                {habits.map((h) => {
                    const compl = new Set(h.completions || []);
                    const doneToday = compl.has(today);
                    const s = streak(h.completions || []);
                    return (
                        <div
                            key={h.id}
                            className="bg-[#121214] border border-zinc-900 rounded-sm p-4 lift"
                            data-testid={`habit-card-${h.id}`}
                        >
                            <div className="flex items-start justify-between mb-3 gap-3">
                                <div className="min-w-0">
                                    <h4 className="text-sm text-zinc-100 font-medium truncate">
                                        {h.title}
                                    </h4>
                                    <p className="font-mono text-[11px] text-zinc-500 mt-0.5">
                                        streak · <span className="text-rust">{s}</span> days
                                    </p>
                                </div>
                                <button
                                    onClick={() => onToggle(h.id)}
                                    data-testid={`habit-toggle-${h.id}`}
                                    className={`w-7 h-7 grid place-items-center rounded-sm border ${
                                        doneToday
                                            ? "bg-rust border-rust"
                                            : "border-zinc-700 hover:border-rust"
                                    } transition`}
                                    aria-label="toggle today"
                                >
                                    {doneToday && (
                                        <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                                    )}
                                </button>
                            </div>
                            <div className="grid grid-cols-14 gap-[3px]" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
                                {days.map((d) => {
                                    const on = compl.has(d);
                                    return (
                                        <div
                                            key={d}
                                            title={d}
                                            className="aspect-square rounded-[2px]"
                                            style={{
                                                backgroundColor: on
                                                    ? "rgba(217, 72, 37, 0.85)"
                                                    : "rgba(255, 255, 255, 0.04)",
                                            }}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
