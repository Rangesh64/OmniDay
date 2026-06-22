import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
    LayoutGrid,
    Cake,
    Briefcase,
    Plane,
    Target,
    CheckSquare,
    Repeat,
    Sparkles,
    LogOut,
    Bell,
    Sunrise,
    Flag,
    Settings,
} from "lucide-react";

const FILTERS = [
    { id: "all", label: "All", icon: LayoutGrid },
    { id: "today", label: "Today", icon: Sunrise },
    { id: "upcoming", label: "Upcoming", icon: Bell },
    { id: "birthday", label: "Birthdays", icon: Cake },
    { id: "meeting", label: "Meetings", icon: Briefcase },
    { id: "travel", label: "Travel", icon: Plane },
    { id: "goal", label: "Goals", icon: Target },
    { id: "task", label: "Tasks", icon: CheckSquare },
    { id: "habit", label: "Habits", icon: Repeat },
    { id: "holiday", label: "Holidays (IN)", icon: Flag },
    { id: "custom", label: "Custom", icon: Sparkles },
];

export default function Sidebar({ filter, setFilter, counts, user, onOpenSettings }) {
    const { logout } = useAuth();
    return (
        <aside className="hidden lg:flex flex-col w-60 border-r border-zinc-900 bg-[#0a0a0c] min-h-screen sticky top-0">
            <Link
                to="/"
                className="h-16 px-6 flex items-center gap-2 border-b border-zinc-900"
                data-testid="sidebar-logo"
            >
                <div className="w-6 h-6 rounded-sm bg-rust grid place-items-center">
                    <span className="font-mono text-[10px] font-bold text-white">C</span>
                </div>
                <span className="font-display text-base font-semibold tracking-tight">
                    OmniDay
                </span>
            </Link>

            <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
                <p className="overline px-3 mb-3">filters</p>
                {FILTERS.map((f) => {
                    const I = f.icon;
                    const active = filter === f.id;
                    const count = ["all", "today", "upcoming"].includes(f.id) ? null : counts[f.id];
                    return (
                        <button
                            key={f.id}
                            onClick={() => setFilter(f.id)}
                            data-testid={`sidebar-filter-${f.id}`}
                            className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-sm text-sm transition group ${
                                active
                                    ? "bg-zinc-900 text-zinc-100"
                                    : "text-zinc-500 hover:text-zinc-100"
                            }`}
                        >
                            <span className="flex items-center gap-3">
                                <I
                                    className={`w-4 h-4 ${active ? "text-rust" : ""}`}
                                    strokeWidth={1.5}
                                />
                                {f.label}
                            </span>
                            {count != null && count > 0 && (
                                <span className="font-mono text-[10px] text-zinc-500">{count}</span>
                            )}
                        </button>
                    );
                })}
            </nav>

            <div className="border-t border-zinc-900 p-4">
                <button
                    onClick={onOpenSettings}
                    data-testid="sidebar-settings-button"
                    className="w-full text-xs text-zinc-400 hover:text-rust transition flex items-center gap-2 px-2 py-2 border border-zinc-900 rounded-sm font-mono mb-3"
                >
                    <Settings className="w-3 h-3" /> settings · feedback · invite
                </button>
                <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 grid place-items-center font-mono text-xs">
                        {user?.name?.[0]?.toUpperCase() || "U"}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm text-zinc-200 truncate">{user?.name}</p>
                        <p className="text-[11px] text-zinc-500 truncate font-mono">
                            {user?.email}
                        </p>
                    </div>
                </div>
                <button
                    onClick={logout}
                    data-testid="logout-button"
                    className="w-full text-xs text-zinc-500 hover:text-rust transition flex items-center gap-2 px-2 py-2 border border-zinc-900 rounded-sm font-mono"
                >
                    <LogOut className="w-3 h-3" /> sign out
                </button>
            </div>
        </aside>
    );
}
