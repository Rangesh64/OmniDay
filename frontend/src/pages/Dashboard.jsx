import { useState, useEffect, useCallback, useMemo } from "react";
import { api, extractError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import Sidebar from "@/components/Sidebar";
import Timeline from "@/components/Timeline";
import HabitTracker from "@/components/HabitTracker";
import AIInput from "@/components/AIInput";
import EventModal from "@/components/EventModal";
import CalendarView from "@/components/CalendarView";
import NotificationBell from "@/components/NotificationBell";
import SettingsModal from "@/components/SettingsModal";
import { Plus, Bell, List, CalendarDays, Settings } from "lucide-react";

export default function Dashboard() {
    const { user } = useAuth();
    const [events, setEvents] = useState([]);
    const [filter, setFilter] = useState("all");
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [prefill, setPrefill] = useState(null);
    const [pushAsked, setPushAsked] = useState(false);
    const [view, setView] = useState("timeline"); // timeline | calendar
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [holidays, setHolidays] = useState([]);

    const load = useCallback(async () => {
        try {
            const { data } = await api.get("/events");
            setEvents(data);
        } catch (e) {
            toast.error(extractError(e));
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    // Browser notification scheduler (in-tab)
    useEffect(() => {
        if (!("Notification" in window) || pushAsked) return;
        if (Notification.permission === "default") {
            // Soft prompt — wait for user click
        }
        setPushAsked(true);
    }, [pushAsked]);

    // Reminder ticker — check every 30s for fires
    useEffect(() => {
        const fired = new Set(JSON.parse(localStorage.getItem("fired_reminders") || "[]"));
        const tick = () => {
            const now = Date.now();
            events.forEach((e) => {
                if (e.done) return;
                const when = new Date(e.starts_at).getTime();
                const remindAt = when - (e.remind_before_minutes || 0) * 60 * 1000;
                const key = `${e.id}:${when}`;
                if (now >= remindAt && now <= when + 60 * 1000 && !fired.has(key)) {
                    fired.add(key);
                    localStorage.setItem("fired_reminders", JSON.stringify([...fired]));
                    toast(`⏰ ${e.title}`, {
                        description: new Date(e.starts_at).toLocaleString(),
                    });
                    if (Notification.permission === "granted") {
                        try {
                            new Notification("OmniDay reminder", {
                                body: `${e.title} — ${new Date(e.starts_at).toLocaleString()}`,
                                icon: "/favicon.ico",
                            });
                        } catch (_) {
                            /* noop */
                        }
                    }
                }
            });
        };
        const id = setInterval(tick, 30000);
        tick();
        return () => clearInterval(id);
    }, [events]);

    const filtered = useMemo(() => {
        const all = [...events, ...holidays];
        if (filter === "all") return all;
        if (filter === "today") {
            const today = new Date().toDateString();
            return all.filter((e) => new Date(e.starts_at).toDateString() === today);
        }
        if (filter === "habits") return all.filter((e) => e.category === "habit");
        if (filter === "upcoming") return all.filter((e) => new Date(e.starts_at) >= new Date());
        if (filter === "holiday") return holidays;
        return all.filter((e) => e.category === filter);
    }, [events, holidays, filter]);

    const counts = useMemo(() => {
        const c = {};
        events.forEach((e) => {
            c[e.category] = (c[e.category] || 0) + 1;
        });
        return c;
    }, [events]);

    const habits = events.filter((e) => e.category === "habit" || e.recurrence === "daily");

    const handleCreate = async (payload) => {
        try {
            if (editing) {
                const { data } = await api.patch(`/events/${editing.id}`, payload);
                setEvents((prev) => prev.map((e) => (e.id === data.id ? data : e)));
                toast.success("Reminder updated");
            } else {
                const { data } = await api.post("/events", payload);
                setEvents((prev) => [...prev, data]);
                toast.success("Reminder scheduled");
            }
            setModalOpen(false);
            setEditing(null);
            setPrefill(null);
        } catch (e) {
            toast.error(extractError(e));
        }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/events/${id}`);
            setEvents((prev) => prev.filter((e) => e.id !== id));
            toast.success("Deleted");
        } catch (e) {
            toast.error(extractError(e));
        }
    };

    const handleToggle = async (id) => {
        try {
            const { data } = await api.post(`/events/${id}/complete`);
            setEvents((prev) => prev.map((e) => (e.id === id ? data : e)));
        } catch (e) {
            toast.error(extractError(e));
        }
    };

    const handleAIParsed = (parsed) => {
        setPrefill(parsed);
        setEditing(null);
        setModalOpen(true);
    };

    const enablePush = async () => {
        if (!("Notification" in window)) return toast.error("Notifications unsupported");
        const r = await Notification.requestPermission();
        if (r === "granted") toast.success("Browser reminders enabled");
        else toast.error("Permission denied");
    };

    const handleReschedule = async (id, newIso) => {
        try {
            const { data } = await api.patch(`/events/${id}`, { starts_at: newIso });
            setEvents((prev) => prev.map((e) => (e.id === id ? data : e)));
            toast.success("Rescheduled");
        } catch (e) {
            toast.error(extractError(e));
        }
    };

    return (
        <div className="min-h-screen bg-[#09090B] text-zinc-100 flex">
            <Sidebar
                user={user}
                filter={filter}
                setFilter={setFilter}
                counts={counts}
                onEnablePush={enablePush}
                onOpenSettings={() => setSettingsOpen(true)}
            />

            <main className="flex-1 min-w-0">
                {/* Top bar */}
                <div className="h-16 border-b border-zinc-900 flex items-center justify-between px-6 lg:px-10">
                    <div>
                        <p className="overline">
                            {filter === "all" ? "all reminders" : `filtered · ${filter}`}
                        </p>
                        <p className="font-display text-lg tracking-tight">
                            Hi {user?.name?.split(" ")[0]} —{" "}
                            <span className="text-zinc-500 font-mono text-sm">
                                {events.length} scheduled
                            </span>
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="hidden md:flex items-center border border-zinc-900 rounded-sm">
                            <button
                                onClick={() => setView("timeline")}
                                data-testid="view-timeline-button"
                                className={`px-3 py-2 text-xs font-mono inline-flex items-center gap-1.5 transition ${
                                    view === "timeline"
                                        ? "bg-zinc-900 text-zinc-100"
                                        : "text-zinc-500 hover:text-zinc-200"
                                }`}
                            >
                                <List className="w-3 h-3" /> timeline
                            </button>
                            <button
                                onClick={() => setView("calendar")}
                                data-testid="view-calendar-button"
                                className={`px-3 py-2 text-xs font-mono inline-flex items-center gap-1.5 transition ${
                                    view === "calendar"
                                        ? "bg-zinc-900 text-zinc-100"
                                        : "text-zinc-500 hover:text-zinc-200"
                                }`}
                            >
                                <CalendarDays className="w-3 h-3" /> calendar
                            </button>
                        </div>
                        <NotificationBell />
                        <button
                            onClick={() => setSettingsOpen(true)}
                            data-testid="open-settings-button"
                            className="text-xs text-zinc-500 hover:text-zinc-100 transition font-mono px-3 py-2 border border-zinc-900 rounded-sm flex items-center gap-2"
                        >
                            <Settings className="w-3 h-3" /> settings
                        </button>
                        <button
                            onClick={enablePush}
                            className="text-xs text-zinc-500 hover:text-zinc-100 transition font-mono px-3 py-2 border border-zinc-900 rounded-sm flex items-center gap-2"
                            data-testid="enable-push-button"
                        >
                            <Bell className="w-3 h-3" /> push
                        </button>
                        <button
                            onClick={() => {
                                setEditing(null);
                                setPrefill(null);
                                setModalOpen(true);
                            }}
                            className="btn-rust px-4 py-2 rounded-sm text-sm font-medium inline-flex items-center gap-2"
                            data-testid="new-reminder-button"
                        >
                            <Plus className="w-4 h-4" /> New
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-12 gap-px bg-zinc-900 min-h-[calc(100vh-4rem)]">
                    {/* Timeline column */}
                    <div className="col-span-12 lg:col-span-8 bg-[#09090B] p-6 lg:p-10">
                        {view === "timeline" ? (
                            <Timeline
                                events={filtered}
                                onEdit={(e) => {
                                    setEditing(e);
                                    setPrefill(null);
                                    setModalOpen(true);
                                }}
                                onDelete={handleDelete}
                                onToggle={handleToggle}
                            />
                        ) : (
                            <CalendarView
                                events={filtered}
                                onReschedule={handleReschedule}
                                onEdit={(e) => {
                                    setEditing(e);
                                    setPrefill(null);
                                    setModalOpen(true);
                                }}
                            />
                        )}
                    </div>
                    {/* Habits column */}
                    <div className="col-span-12 lg:col-span-4 bg-[#0a0a0c] p-6 lg:p-8">
                        <HabitTracker habits={habits} onToggle={handleToggle} />
                    </div>
                </div>

                <AIInput onParsed={handleAIParsed} />
            </main>

            <EventModal
                open={modalOpen}
                onClose={() => {
                    setModalOpen(false);
                    setEditing(null);
                    setPrefill(null);
                }}
                onSubmit={handleCreate}
                editing={editing}
                prefill={prefill}
            />
            <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        </div>
    );
}
