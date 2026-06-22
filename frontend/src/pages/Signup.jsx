import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ArrowUpRight } from "lucide-react";

export default function Signup() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [loading, setLoading] = useState(false);
    const { register, error } = useAuth();
    const nav = useNavigate();

    const submit = async (e) => {
        e.preventDefault();
        setLoading(true);
        const ok = await register(email, password, name);
        setLoading(false);
        if (ok) nav("/dashboard");
    };

    return (
        <div className="min-h-screen flex">
            <div className="flex-1 bg-[#0c0c0e] flex items-center justify-center px-6 py-12 order-2 lg:order-1">
                <div className="w-full max-w-sm">
                    <Link to="/" className="lg:hidden font-display text-2xl mb-12 inline-block">
                        Cadence<span className="text-rust">.</span>
                    </Link>
                    <p className="overline mb-3">005 · create account</p>
                    <h1 className="font-display text-3xl mb-8 tracking-tight">Start scheduling</h1>

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="overline block mb-2">your name</label>
                            <input
                                data-testid="signup-name-input"
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-800 focus:border-rust/50 focus:ring-1 focus:ring-rust/30 rounded-sm px-3 py-2.5 outline-none text-sm"
                                placeholder="Jane Doe"
                            />
                        </div>
                        <div>
                            <label className="overline block mb-2">email</label>
                            <input
                                data-testid="signup-email-input"
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-800 focus:border-rust/50 focus:ring-1 focus:ring-rust/30 rounded-sm px-3 py-2.5 outline-none text-sm"
                                placeholder="you@domain.com"
                            />
                        </div>
                        <div>
                            <label className="overline block mb-2">password</label>
                            <input
                                data-testid="signup-password-input"
                                type="password"
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-800 focus:border-rust/50 focus:ring-1 focus:ring-rust/30 rounded-sm px-3 py-2.5 outline-none text-sm"
                                placeholder="min 6 characters"
                            />
                        </div>
                        {error && (
                            <p
                                className="text-sm text-rust font-mono"
                                data-testid="signup-error-message"
                            >
                                {error}
                            </p>
                        )}
                        <button
                            type="submit"
                            disabled={loading}
                            data-testid="signup-submit-button"
                            className="btn-rust w-full py-2.5 rounded-sm text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            {loading ? "..." : "Create account"}
                            {!loading && <ArrowUpRight className="w-4 h-4" />}
                        </button>
                    </form>

                    <p className="text-zinc-500 text-sm mt-8">
                        Already have an account?{" "}
                        <Link
                            to="/login"
                            className="text-zinc-200 underline underline-offset-4 hover:text-rust"
                        >
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>

            <div className="hidden lg:flex flex-1 bg-[#09090B] grid-texture relative items-end p-12 order-1 lg:order-2">
                <div className="relative z-10">
                    <Link to="/" className="font-display text-2xl tracking-tight font-semibold">
                        Cadence<span className="text-rust">.</span>
                    </Link>
                    <p className="overline mt-12 mb-4">/begin</p>
                    <h2 className="font-display text-5xl tracking-tighter max-w-md">
                        Build a calendar that{" "}
                        <span className="text-rust italic">remembers for you</span>.
                    </h2>
                </div>
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background:
                            "radial-gradient(600px 400px at 70% 50%, rgba(217,72,37,0.18), transparent 60%)",
                    }}
                />
            </div>
        </div>
    );
}
