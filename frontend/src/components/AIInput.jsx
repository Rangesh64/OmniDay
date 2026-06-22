import { useState } from "react";
import { api, extractError } from "@/lib/api";
import { toast } from "sonner";
import { Sparkles, CornerDownLeft } from "lucide-react";

const EXAMPLES = [
    "remind me about mom's birthday on march 5",
    "drink 4L of water every day at 9am",
    "team meeting next monday at 3pm",
    "flight to tokyo april 12 6pm",
];

export default function AIInput({ onParsed }) {
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async () => {
        if (!text.trim()) return;
        setLoading(true);
        try {
            const { data } = await api.post("/ai/parse", { text });
            onParsed(data);
            setText("");
            toast.success("AI parsed your reminder");
        } catch (e) {
            toast.error(extractError(e));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 w-[min(720px,calc(100%-3rem))]">
            <div className="glass rounded-md p-3 shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
                <div className="flex items-center gap-3 px-2">
                    <Sparkles className="w-4 h-4 text-rust shrink-0" strokeWidth={1.8} />
                    <input
                        data-testid="ai-input"
                        type="text"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !loading && submit()}
                        placeholder="remind me about… (e.g. mom's birthday march 5)"
                        className="flex-1 bg-transparent outline-none text-sm text-zinc-100 placeholder:text-zinc-600 py-2 font-body"
                    />
                    <button
                        onClick={submit}
                        disabled={loading || !text.trim()}
                        data-testid="ai-submit-button"
                        className="btn-rust px-3 py-2 rounded-sm text-xs font-mono inline-flex items-center gap-1.5 disabled:opacity-40"
                    >
                        {loading ? "parsing..." : "parse"}
                        <CornerDownLeft className="w-3 h-3" />
                    </button>
                </div>
                <div className="flex flex-wrap gap-1.5 px-2 mt-2">
                    {EXAMPLES.map((ex, i) => (
                        <button
                            key={i}
                            onClick={() => setText(ex)}
                            className="text-[11px] font-mono text-zinc-500 hover:text-rust transition px-2 py-0.5 border border-zinc-800 rounded-full"
                        >
                            {ex}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
