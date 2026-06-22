import { useState, useMemo } from "react";
import {
    ChevronLeft,
    ChevronRight,
    Cake,
    Briefcase,
    Plane,
    Target,
    CheckSquare,
    Repeat,
    Sparkles,
} from "lucide-react";

const ICONS = {
    birthday: Cake,
    meeting: Briefcase,
    travel: Plane,
    goal: Target,
    task: CheckSquare,
    habit: Repeat,
    custom: Sparkles,
};

function startOfMonth(d) {
    return new Date(d.getFullYear(), d.getMonth(), 1);
}
function addMonths(d, n) {
    return new Date(d.getFullYear(), d.getMonth() + n, 1);
}
function sameDay(a, b) {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

export default function CalendarView({ events, onReschedule, onEdit }) {
    const [cursor, setCursor] = useState(startOfMonth(new Date()));
    const [dragId, setDragId] = useState(null);

    const grid = useMemo(() => {
        const first = startOfMonth(cursor);
        const startDay = first.getDay(); // 0=Sun
        const start = new Date(first);
        start.setDate(start.getDate() - startDay);
        const cells = [];
        for (let i = 0; i < 42; i++) {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            cells.push(d);
        }
        return cells;
    }, [cursor]);

    const byDay = useMemo(() => {
        const m = {};
        events.forEach((e) => {
            const k = new Date(e.starts_at).toDateString();
            (m[k] = m[k] || []).push(e);
        });
        return m;
    }, [events]);

    const monthLabel = cursor.toLocaleString(undefined, { month: "long", year: "numeric" });
    const today = new Date();

    const handleDrop = (day) => {
        if (!dragId) return;
        const e = events.find((x) => x.id === dragId);
        if (!e) return;
        const orig = new Date(e.starts_at);
        const nd = new Date(day);
        nd.setHours(orig.getHours(), orig.getMinutes(), 0, 0);
        if (sameDay(orig, nd)) return;
        onReschedule(e.id, nd.toISOString());
        setDragId(null);
    };

    return (
        <div data-testid="calendar-view">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <p className="overline">calendar · month view</p>
                    <h3 className="font-display text-2xl tracking-tight mt-1">{monthLabel}</h3>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => setCursor(addMonths(cursor, -1))}
                        className="p-2 border border-zinc-900 rounded-sm hover:border-zinc-700 transition"
                        data-testid="calendar-prev"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setCursor(startOfMonth(new Date()))}
                        className="px-3 py-2 border border-zinc-900 rounded-sm hover:border-zinc-700 transition text-xs font-mono text-zinc-400"
                        data-testid="calendar-today"
                    >
                        today
                    </button>
                    <button
                        onClick={() => setCursor(addMonths(cursor, 1))}
                        className="p-2 border border-zinc-900 rounded-sm hover:border-zinc-700 transition"
                        data-testid="calendar-next"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-7 border border-zinc-900 rounded-sm overflow-hidden">
                {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
                    <div
                        key={d}
                        className="overline text-[10px] px-3 py-2 border-b border-zinc-900 bg-[#0d0d0f]"
                    >
                        {d}
                    </div>
                ))}
                {grid.map((day, i) => {
                    const inMonth = day.getMonth() === cursor.getMonth();
                    const items = byDay[day.toDateString()] || [];
                    const isToday = sameDay(day, today);
                    return (
                        <div
                            key={i}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDrop(day)}
                            data-testid={`calendar-cell-${day.toISOString().slice(0, 10)}`}
                            className={`min-h-[110px] border-b border-r border-zinc-900 p-2 ${
                                (i + 1) % 7 === 0 ? "border-r-0" : ""
                            } ${i >= 35 ? "border-b-0" : ""} ${
                                inMonth ? "bg-[#09090B]" : "bg-[#0a0a0c]"
                            } transition`}
                        >
                            <div
                                className={`font-mono text-xs mb-2 ${
                                    isToday
                                        ? "text-rust font-semibold"
                                        : inMonth
                                          ? "text-zinc-400"
                                          : "text-zinc-700"
                                }`}
                            >
                                {day.getDate()}
                                {isToday && (
                                    <span className="ml-1 text-[9px] tracking-wider">·NOW</span>
                                )}
                            </div>
                            <div className="space-y-1">
                                {items.slice(0, 3).map((e) => {
                                    const Icon = ICONS[e.category] || Sparkles;
                                    return (
                                        <button
                                            key={e.id}
                                            draggable
                                            onDragStart={() => setDragId(e.id)}
                                            onClick={() => onEdit(e)}
                                            data-testid={`calendar-event-${e.id}`}
                                            className="w-full text-left bg-[#121214] border border-zinc-900 hover:border-rust/50 rounded-sm px-2 py-1 flex items-center gap-1.5 cursor-grab active:cursor-grabbing transition"
                                        >
                                            <Icon
                                                className="w-3 h-3 text-rust shrink-0"
                                                strokeWidth={1.8}
                                            />
                                            <span className="text-[11px] text-zinc-200 truncate">
                                                {e.title}
                                            </span>
                                        </button>
                                    );
                                })}
                                {items.length > 3 && (
                                    <p className="font-mono text-[10px] text-zinc-600 px-1">
                                        +{items.length - 3} more
                                    </p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
            <p className="font-mono text-[11px] text-zinc-600 mt-3">
                drag an event onto another day to reschedule
            </p>
        </div>
    );
}
