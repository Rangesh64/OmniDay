import { useEffect, useState } from "react";
import { X } from "lucide-react";

const CATEGORIES = ["birthday", "meeting", "travel", "goal", "task", "habit", "custom"];
const RECURRENCES = ["none", "daily", "weekly", "monthly", "yearly"];

function toLocalInput(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EventModal({ open, onClose, onSubmit, editing, prefill }) {
    const [form, setForm] = useState({
        title: "",
        description: "",
        category: "task",
        starts_at: "",
        recurrence: "none",
        remind_before_minutes: 60,
        contact: "",
    });

    useEffect(() => {
        if (!open) return;
        if (editing) {
            setForm({
                title: editing.title || "",
                description: editing.description || "",
                category: editing.category || "task",
                starts_at: toLocalInput(editing.starts_at),
                recurrence: editing.recurrence || "none",
                remind_before_minutes: editing.remind_before_minutes ?? 60,
                contact: editing.contact || "",
            });
        } else if (prefill) {
            setForm({
                title: prefill.title || "",
                description: prefill.description || "",
                category: prefill.category || "task",
                starts_at: toLocalInput(prefill.starts_at) || toLocalInput(new Date().toISOString()),
                recurrence: prefill.recurrence || "none",
                remind_before_minutes: prefill.remind_before_minutes ?? 60,
                contact: prefill.contact || "",
            });
        } else {
            const d = new Date();
            d.setMinutes(0, 0, 0);
            d.setHours(d.getHours() + 1);
            setForm({
                title: "",
                description: "",
                category: "task",
                starts_at: toLocalInput(d.toISOString()),
                recurrence: "none",
                remind_before_minutes: 60,
                contact: "",
            });
        }
    }, [open, editing, prefill]);

    if (!open) return null;

    const submit = (e) => {
        e.preventDefault();
        if (!form.title.trim() || !form.starts_at) return;
        const iso = new Date(form.starts_at).toISOString();
        onSubmit({
            title: form.title.trim(),
            description: form.description.trim(),
            category: form.category,
            starts_at: iso,
            recurrence: form.recurrence,
            remind_before_minutes: parseInt(form.remind_before_minutes, 10) || 0,
            contact: (form.contact || "").trim(),
        });
    };

    return (
        <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center px-4"
            onClick={onClose}
            data-testid="event-modal"
        >
            <div
                className="bg-[#0d0d0f] border border-zinc-800 rounded-md w-full max-w-md shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-900">
                    <div>
                        <p className="overline">
                            {editing ? "edit reminder" : prefill ? "ai parsed · review" : "new reminder"}
                        </p>
                        <h3 className="font-display text-lg tracking-tight">
                            {editing ? "Edit" : "Schedule"} reminder
                        </h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-zinc-500 hover:text-zinc-100"
                        data-testid="modal-close-button"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </header>

                <form onSubmit={submit} className="p-6 space-y-4">
                    <div>
                        <label className="overline block mb-2">title</label>
                        <input
                            data-testid="modal-title-input"
                            required
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.target.value })}
                            className="w-full bg-zinc-900 border border-zinc-800 focus:border-rust/50 focus:ring-1 focus:ring-rust/30 rounded-sm px-3 py-2 outline-none text-sm"
                            placeholder="Mom's birthday"
                        />
                    </div>

                    <div>
                        <label className="overline block mb-2">when</label>
                        <input
                            data-testid="modal-datetime-input"
                            type="datetime-local"
                            required
                            value={form.starts_at}
                            onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
                            className="w-full bg-zinc-900 border border-zinc-800 focus:border-rust/50 focus:ring-1 focus:ring-rust/30 rounded-sm px-3 py-2 outline-none text-sm font-mono"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="overline block mb-2">category</label>
                            <select
                                data-testid="modal-category-select"
                                value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                                className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 outline-none text-sm"
                            >
                                {CATEGORIES.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="overline block mb-2">recurrence</label>
                            <select
                                data-testid="modal-recurrence-select"
                                value={form.recurrence}
                                onChange={(e) => setForm({ ...form, recurrence: e.target.value })}
                                className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 outline-none text-sm"
                            >
                                {RECURRENCES.map((r) => (
                                    <option key={r} value={r}>
                                        {r}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="overline block mb-2">remind · minutes before</label>
                        <input
                            data-testid="modal-remind-input"
                            type="number"
                            min={0}
                            value={form.remind_before_minutes}
                            onChange={(e) =>
                                setForm({ ...form, remind_before_minutes: e.target.value })
                            }
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 outline-none text-sm font-mono"
                        />
                    </div>

                    <div>
                        <label className="overline block mb-2">contact · phone (for WhatsApp/Call)</label>
                        <input
                            data-testid="modal-contact-input"
                            type="tel"
                            value={form.contact}
                            onChange={(e) => setForm({ ...form, contact: e.target.value })}
                            placeholder="+91 98765 43210"
                            className="w-full bg-zinc-900 border border-zinc-800 focus:border-rust/50 focus:ring-1 focus:ring-rust/30 rounded-sm px-3 py-2 outline-none text-sm font-mono"
                        />
                    </div>

                    <div>
                        <label className="overline block mb-2">note (optional)</label>
                        <textarea
                            data-testid="modal-description-input"
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            rows={2}
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 outline-none text-sm resize-none"
                            placeholder="anything else..."
                        />
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-2.5 border border-zinc-800 rounded-sm text-sm text-zinc-300 hover:text-white hover:border-zinc-600 transition"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            data-testid="modal-submit-button"
                            className="btn-rust flex-1 py-2.5 rounded-sm text-sm font-medium"
                        >
                            {editing ? "Save changes" : "Schedule"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
