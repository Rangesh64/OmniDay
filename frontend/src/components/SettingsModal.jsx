import { useEffect, useState } from "react";
import { api, extractError } from "@/lib/api";
import { toast } from "sonner";
import { X, Globe, MessageSquare, Send, Mail } from "lucide-react";

export default function SettingsModal({ open, onClose }) {
    const [tab, setTab] = useState("timezone");
    const [zones, setZones] = useState([]);
    const [tz, setTz] = useState("UTC");
    const [feedback, setFeedback] = useState("");
    const [inviteEmail, setInviteEmail] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        (async () => {
            try {
                const [zRes, tzRes] = await Promise.all([
                    api.get("/timezones"),
                    api.get("/users/me/timezone"),
                ]);
                setZones(zRes.data);
                setTz(tzRes.data.timezone);
            } catch (_) {
                /* noop */
            }
        })();
    }, [open]);

    if (!open) return null;

    const saveTz = async (newTz) => {
        setTz(newTz);
        try {
            await api.patch("/users/me/timezone", { timezone: newTz });
            toast.success("Timezone updated");
        } catch (e) {
            toast.error(extractError(e));
        }
    };

    const sendFeedback = async () => {
        if (!feedback.trim()) return;
        setBusy(true);
        try {
            const { data } = await api.post("/feedback", { message: feedback });
            if (data.delivered) toast.success("Thanks — feedback sent to the team");
            else toast("Feedback saved (email not delivered — Resend testing-mode limit)");
            setFeedback("");
        } catch (e) {
            toast.error(extractError(e));
        } finally {
            setBusy(false);
        }
    };

    const sendInvite = async () => {
        if (!inviteEmail.trim()) return;
        setBusy(true);
        try {
            const { data } = await api.post("/invite", { friend_email: inviteEmail });
            if (data.delivered) toast.success(`Invite sent to ${inviteEmail}`);
            else toast("Invite logged (Resend testing-mode limit — verify a domain to send to anyone)");
            setInviteEmail("");
        } catch (e) {
            toast.error(extractError(e));
        } finally {
            setBusy(false);
        }
    };

    const TABS = [
        { id: "timezone", icon: Globe, label: "Timezone" },
        { id: "feedback", icon: MessageSquare, label: "Feedback" },
        { id: "invite", icon: Mail, label: "Invite" },
    ];

    return (
        <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center px-4"
            onClick={onClose}
            data-testid="settings-modal"
        >
            <div
                className="bg-[#0d0d0f] border border-zinc-800 rounded-md w-full max-w-lg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-900">
                    <div>
                        <p className="overline">settings</p>
                        <h3 className="font-display text-lg tracking-tight">Preferences</h3>
                    </div>
                    <button onClick={onClose} className="text-zinc-500 hover:text-zinc-100">
                        <X className="w-4 h-4" />
                    </button>
                </header>

                <div className="flex border-b border-zinc-900">
                    {TABS.map((t) => {
                        const I = t.icon;
                        return (
                            <button
                                key={t.id}
                                onClick={() => setTab(t.id)}
                                data-testid={`settings-tab-${t.id}`}
                                className={`flex-1 px-4 py-3 text-xs font-mono uppercase tracking-wider transition flex items-center justify-center gap-2 ${
                                    tab === t.id
                                        ? "text-rust border-b border-rust"
                                        : "text-zinc-500 hover:text-zinc-200"
                                }`}
                            >
                                <I className="w-3 h-3" /> {t.label}
                            </button>
                        );
                    })}
                </div>

                <div className="p-6">
                    {tab === "timezone" && (
                        <div>
                            <label className="overline block mb-2">your timezone</label>
                            <select
                                value={tz}
                                onChange={(e) => saveTz(e.target.value)}
                                data-testid="settings-timezone-select"
                                className="w-full bg-zinc-900 border border-zinc-800 focus:border-rust/50 focus:ring-1 focus:ring-rust/30 rounded-sm px-3 py-2.5 outline-none text-sm"
                            >
                                {zones.map((z) => (
                                    <option key={z.id} value={z.id}>
                                        {z.label}
                                    </option>
                                ))}
                            </select>
                            <p className="font-mono text-[11px] text-zinc-500 mt-3">
                                Currently:{" "}
                                <span className="text-rust">
                                    {new Date().toLocaleString(undefined, { timeZone: tz })}
                                </span>
                            </p>
                        </div>
                    )}

                    {tab === "feedback" && (
                        <div>
                            <label className="overline block mb-2">tell us anything</label>
                            <textarea
                                value={feedback}
                                onChange={(e) => setFeedback(e.target.value)}
                                rows={5}
                                placeholder="Bugs, requests, complaints, love letters..."
                                data-testid="settings-feedback-textarea"
                                className="w-full bg-zinc-900 border border-zinc-800 focus:border-rust/50 focus:ring-1 focus:ring-rust/30 rounded-sm px-3 py-2.5 outline-none text-sm resize-none"
                            />
                            <button
                                onClick={sendFeedback}
                                disabled={busy || !feedback.trim()}
                                data-testid="settings-feedback-submit"
                                className="btn-rust mt-4 w-full py-2.5 rounded-sm text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                <Send className="w-3.5 h-3.5" /> Send feedback
                            </button>
                            <p className="font-mono text-[10px] text-zinc-600 mt-3">
                                delivers to the OmniDay team inbox
                            </p>
                        </div>
                    )}

                    {tab === "invite" && (
                        <div>
                            <label className="overline block mb-2">friend&apos;s email</label>
                            <input
                                type="email"
                                value={inviteEmail}
                                onChange={(e) => setInviteEmail(e.target.value)}
                                placeholder="friend@example.com"
                                data-testid="settings-invite-input"
                                className="w-full bg-zinc-900 border border-zinc-800 focus:border-rust/50 focus:ring-1 focus:ring-rust/30 rounded-sm px-3 py-2.5 outline-none text-sm"
                            />
                            <button
                                onClick={sendInvite}
                                disabled={busy || !inviteEmail.trim()}
                                data-testid="settings-invite-submit"
                                className="btn-rust mt-4 w-full py-2.5 rounded-sm text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                <Mail className="w-3.5 h-3.5" /> Send invite
                            </button>
                            <p className="font-mono text-[10px] text-zinc-600 mt-3">
                                they&apos;ll get a sleek invite email with a one-click signup link
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
