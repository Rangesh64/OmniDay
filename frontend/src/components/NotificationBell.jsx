import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Bell, Check } from "lucide-react";

export default function NotificationBell() {
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState([]);

    const load = useCallback(async () => {
        try {
            const { data } = await api.get("/notifications");
            setItems(data);
        } catch (_) {
            /* noop */
        }
    }, []);

    useEffect(() => {
        load();
        const id = setInterval(load, 30000);
        return () => clearInterval(id);
    }, [load]);

    const unread = items.filter((i) => !i.read).length;

    const markAll = async () => {
        try {
            await api.post("/notifications/read-all");
            setItems((prev) => prev.map((i) => ({ ...i, read: true })));
        } catch (_) {
            /* noop */
        }
    };

    const markOne = async (id) => {
        try {
            await api.post(`/notifications/${id}/read`);
            setItems((prev) => prev.map((i) => (i.id === id ? { ...i, read: true } : i)));
        } catch (_) {
            /* noop */
        }
    };

    return (
        <div className="relative">
            <button
                onClick={() => setOpen((v) => !v)}
                data-testid="notification-bell"
                className="relative px-3 py-2 border border-zinc-900 rounded-sm hover:border-zinc-700 transition text-zinc-300 hover:text-white"
            >
                <Bell className="w-4 h-4" strokeWidth={1.5} />
                {unread > 0 && (
                    <span
                        className="absolute -top-1 -right-1 bg-rust text-white font-mono text-[10px] rounded-full w-4 h-4 grid place-items-center"
                        data-testid="notification-count"
                    >
                        {unread > 9 ? "9+" : unread}
                    </span>
                )}
            </button>

            {open && (
                <>
                    <div
                        className="fixed inset-0 z-30"
                        onClick={() => setOpen(false)}
                        aria-hidden="true"
                    />
                    <div
                        className="absolute right-0 top-12 z-40 w-80 glass rounded-md shadow-2xl"
                        data-testid="notification-panel"
                    >
                        <div className="flex items-center justify-between p-3 border-b border-white/5">
                            <p className="overline">notifications</p>
                            {unread > 0 && (
                                <button
                                    onClick={markAll}
                                    className="text-[11px] font-mono text-zinc-400 hover:text-rust transition"
                                    data-testid="notifications-mark-all-read"
                                >
                                    mark all read
                                </button>
                            )}
                        </div>
                        <div className="max-h-96 overflow-y-auto">
                            {items.length === 0 ? (
                                <p className="p-6 text-center text-xs text-zinc-500 font-mono">
                                    no reminders fired yet
                                </p>
                            ) : (
                                items.map((n) => (
                                    <button
                                        key={n.id}
                                        onClick={() => markOne(n.id)}
                                        data-testid={`notification-item-${n.id}`}
                                        className={`w-full text-left p-3 border-b border-white/5 hover:bg-white/5 transition ${
                                            n.read ? "opacity-50" : ""
                                        }`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <span
                                                className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${
                                                    n.read ? "bg-zinc-700" : "bg-rust pulse-rust"
                                                }`}
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm text-zinc-100 truncate">
                                                    {n.title}
                                                </p>
                                                {n.body && (
                                                    <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-2">
                                                        {n.body}
                                                    </p>
                                                )}
                                                <p className="font-mono text-[10px] text-zinc-600 mt-1">
                                                    {new Date(n.fire_at).toLocaleString()}
                                                </p>
                                            </div>
                                            {n.read && (
                                                <Check className="w-3 h-3 text-zinc-600 shrink-0" />
                                            )}
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
