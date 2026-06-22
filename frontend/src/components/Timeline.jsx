import { useMemo } from "react";
import { Trash2, Edit3, Check, CalendarDays, Cake, Briefcase, Plane, Target, Repeat, Sparkles, CheckSquare, Flag } from "lucide-react";
import ShareButtons from "@/components/ShareButtons";

const ICONS = {
    birthday: Cake,
    meeting: Briefcase,
    travel: Plane,
    goal: Target,
    task: CheckSquare,
    habit: Repeat,
    holiday: Flag,
    custom: Sparkles,
};

function groupByDate(events) {
    const groups = {};
    events.forEach((e) => {
        const d = new Date(e.starts_at);
        const key = d.toDateString();
        groups[key] = groups[key] || [];
        groups[key].push(e);
    });
    return Object.entries(groups).sort(
        (a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime(),
    );
}

function relativeLabel(dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const d = new Date(dateStr);
    d.setHours(0, 0, 0, 0);
    const diff = Math.round((d - today) / (1000 * 60 * 60 * 24));
    if (diff === 0) return "Today";
    if (diff === 1) return "Tomorrow";
    if (diff === -1) return "Yesterday";
    if (diff > 1 && diff < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
    return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

export default function Timeline({ events, onEdit, onDelete, onToggle }) {
    const grouped = useMemo(() => groupByDate(events), [events]);

    if (events.length === 0) {
        return (
            <div className="border border-dashed border-zinc-800 rounded-sm p-16 text-center">
                <CalendarDays className="w-8 h-8 mx-auto text-zinc-700 mb-4" strokeWidth={1.5} />
                <p className="overline mb-3">no reminders yet</p>
                <p className="text-zinc-500 text-sm max-w-sm mx-auto">
                    Use the AI command bar below or click <span className="text-rust">New</span> to
                    schedule something.
                </p>
            </div>
        );
    }

    const todayKey = new Date().toDateString();

    return (
        <div className="space-y-10 pb-32" data-testid="timeline-container">
            {grouped.map(([key, list]) => {
                const isToday = key === todayKey;
                return (
                    <section key={key} data-testid={`timeline-day-${key}`}>
                        <div className="flex items-baseline gap-3 mb-4">
                            <h3 className="font-display text-xl tracking-tight">
                                {relativeLabel(key)}
                            </h3>
                            <span className="font-mono text-[11px] text-zinc-600">
                                {new Date(key).toLocaleDateString(undefined, {
                                    month: "short",
                                    day: "2-digit",
                                    year: "numeric",
                                })}
                            </span>
                            {isToday && (
                                <span className="font-mono text-[10px] text-rust pulse-rust px-2 py-0.5 border border-rust/30 rounded-full">
                                    LIVE
                                </span>
                            )}
                        </div>

                        <div className="border-l border-zinc-900 pl-6 space-y-3">
                            {list.map((e) => {
                                const Icon = ICONS[e.category] || Sparkles;
                                const t = new Date(e.starts_at);
                                const past = t < new Date() && !e.done;
                                return (
                                    <article
                                        key={e.id}
                                        data-testid={`event-card-${e.id}`}
                                        className={`relative group bg-[#121214] border border-zinc-900 rounded-sm p-4 lift ${
                                            e.done ? "opacity-50" : ""
                                        }`}
                                    >
                                        <span
                                            className={`absolute -left-[33px] top-5 w-2.5 h-2.5 rounded-full border-2 ${
                                                e.done
                                                    ? "bg-zinc-700 border-zinc-700"
                                                    : "bg-[#09090B] border-rust"
                                            }`}
                                        />
                                        <div className="flex items-start gap-4">
                                            <button
                                                onClick={() => onToggle(e.id)}
                                                data-testid={`event-toggle-${e.id}`}
                                                className={`mt-0.5 w-5 h-5 rounded-sm border ${
                                                    e.done
                                                        ? "bg-rust border-rust"
                                                        : "border-zinc-700 hover:border-rust"
                                                } grid place-items-center transition`}
                                            >
                                                {e.done && (
                                                    <Check
                                                        className="w-3 h-3 text-white"
                                                        strokeWidth={3}
                                                    />
                                                )}
                                            </button>

                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <Icon
                                                        className="w-3.5 h-3.5 text-rust"
                                                        strokeWidth={1.8}
                                                    />
                                                    <span className="overline">{e.category}</span>
                                                    {e.recurrence !== "none" && (
                                                        <span className="font-mono text-[10px] text-zinc-600">
                                                            · {e.recurrence}
                                                        </span>
                                                    )}
                                                    {past && (
                                                        <span className="font-mono text-[10px] text-rust">
                                                            · overdue
                                                        </span>
                                                    )}
                                                </div>
                                                <h4
                                                    className={`text-zinc-100 font-medium text-sm ${
                                                        e.done ? "line-through" : ""
                                                    }`}
                                                >
                                                    {e.title}
                                                </h4>
                                                {e.description && (
                                                    <p className="text-zinc-500 text-xs mt-1 leading-relaxed">
                                                        {e.description}
                                                    </p>
                                                )}
                                                <div className="mt-2 font-mono text-[11px] text-zinc-500">
                                                    {t.toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                    {" · "}
                                                    <span className="text-zinc-600">
                                                        remind {e.remind_before_minutes}m before
                                                    </span>
                                                </div>
                                                {e.category === "birthday" && (
                                                    <ShareButtons event={e} />
                                                )}
                                            </div>

                                            <div className="opacity-0 group-hover:opacity-100 transition flex gap-1">
                                                <button
                                                    onClick={() => onEdit(e)}
                                                    data-testid={`event-edit-${e.id}`}
                                                    className="p-1.5 text-zinc-500 hover:text-zinc-100"
                                                    aria-label="edit"
                                                >
                                                    <Edit3 className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={() => onDelete(e.id)}
                                                    data-testid={`event-delete-${e.id}`}
                                                    className="p-1.5 text-zinc-500 hover:text-rust"
                                                    aria-label="delete"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}
