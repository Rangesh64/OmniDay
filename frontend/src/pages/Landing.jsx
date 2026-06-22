import { Link } from "react-router-dom";
import { ArrowUpRight, Sparkles, Calendar, Bell, Repeat, Zap } from "lucide-react";

const CATEGORIES = [
    "BIRTHDAYS",
    "MEETINGS",
    "TRAVEL",
    "GOALS",
    "TASKS",
    "HABITS",
    "WATER",
    "STEPS",
    "SAVINGS",
    "CUSTOM",
];

export default function Landing() {
    return (
        <div className="min-h-screen bg-[#09090B] text-zinc-100 overflow-hidden">
            {/* NAV */}
            <header className="relative z-20 border-b border-zinc-900">
                <div className="max-w-[1400px] mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2" data-testid="nav-home-link">
                        <div className="w-6 h-6 rounded-sm bg-rust grid place-items-center">
                            <span className="font-mono text-[10px] font-bold text-white">C</span>
                        </div>
                        <span className="font-display text-base tracking-tight font-semibold">
                            Cadence
                        </span>
                    </Link>
                    <nav className="hidden md:flex items-center gap-8 text-sm text-zinc-400 font-body">
                        <a href="#features" className="hover:text-zinc-100 transition">
                            Features
                        </a>
                        <a href="#categories" className="hover:text-zinc-100 transition">
                            Categories
                        </a>
                        <a href="#ai" className="hover:text-zinc-100 transition">
                            AI Engine
                        </a>
                    </nav>
                    <div className="flex items-center gap-3">
                        <Link
                            to="/login"
                            className="text-sm text-zinc-300 hover:text-white transition"
                            data-testid="nav-login-link"
                        >
                            Sign in
                        </Link>
                        <Link
                            to="/signup"
                            className="btn-rust px-4 py-2 rounded-sm text-sm font-medium inline-flex items-center gap-2"
                            data-testid="nav-signup-link"
                        >
                            Get started <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>
            </header>

            {/* HERO */}
            <section className="relative">
                {/* Hero background texture */}
                <div
                    className="absolute inset-0 grid-texture opacity-60"
                    aria-hidden="true"
                />
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background:
                            "radial-gradient(800px 400px at 70% 20%, rgba(217,72,37,0.15), transparent 60%)",
                    }}
                />
                <div
                    className="absolute inset-0 pointer-events-none mix-blend-screen opacity-15"
                    style={{
                        backgroundImage:
                            "url('https://images.pexels.com/photos/9665187/pexels-photo-9665187.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940')",
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                    }}
                />

                <div className="relative max-w-[1400px] mx-auto px-6 lg:px-12 pt-20 pb-32 lg:pt-32 lg:pb-44">
                    <div className="grid grid-cols-12 gap-6 items-end">
                        <div className="col-span-12 lg:col-span-8">
                            <p className="overline mb-8 reveal">
                                <span className="text-rust">●</span> &nbsp; The reminder operating system
                            </p>
                            <h1
                                className="font-display text-5xl sm:text-7xl lg:text-[112px] leading-[0.92] tracking-tighter font-medium reveal"
                                style={{ animationDelay: "60ms" }}
                            >
                                Never forget
                                <br />
                                what matters.{" "}
                                <span className="text-rust italic font-display">
                                    Schedule the rest.
                                </span>
                            </h1>
                        </div>
                        <div
                            className="col-span-12 lg:col-span-4 lg:pl-8 reveal"
                            style={{ animationDelay: "180ms" }}
                        >
                            <p className="text-zinc-400 font-body text-base leading-relaxed mb-6">
                                Cadence is a precision-engineered reminder system for birthdays,
                                meetings, travel, goals and daily habits — all parsed from plain
                                English by a sharp AI.
                            </p>
                            <div className="flex flex-col gap-2">
                                <Link
                                    to="/signup"
                                    className="btn-rust px-5 py-3 rounded-sm font-medium text-sm inline-flex items-center justify-between"
                                    data-testid="hero-cta-signup"
                                >
                                    Start scheduling free
                                    <ArrowUpRight className="w-4 h-4" />
                                </Link>
                                <p className="font-mono text-[11px] text-zinc-600 tracking-wider">
                                    NO CREDIT CARD · INSTANT ACCESS
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Hero stat bar */}
                    <div
                        className="mt-24 grid grid-cols-2 md:grid-cols-4 border-t border-zinc-900 reveal"
                        style={{ animationDelay: "300ms" }}
                    >
                        {[
                            ["00", "missed birthdays"],
                            ["AI", "natural language"],
                            ["∞", "recurring habits"],
                            ["1ms", "in-app reminders"],
                        ].map(([k, v], i) => (
                            <div
                                key={i}
                                className={`p-6 ${i < 3 ? "md:border-r border-zinc-900" : ""} ${i % 2 === 0 ? "border-r border-zinc-900 md:border-r" : ""}`}
                            >
                                <div className="font-mono text-3xl text-zinc-100 mb-2">{k}</div>
                                <div className="overline">{v}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CATEGORIES MARQUEE */}
            <section
                id="categories"
                className="border-y border-zinc-900 bg-zinc-950 overflow-hidden py-6"
            >
                <div className="flex marquee-track gap-12 whitespace-nowrap">
                    {[...CATEGORIES, ...CATEGORIES, ...CATEGORIES].map((c, i) => (
                        <span
                            key={i}
                            className="font-mono text-xs tracking-[0.25em] text-zinc-600"
                        >
                            {c} <span className="text-rust mx-6">×</span>
                        </span>
                    ))}
                </div>
            </section>

            {/* FEATURES */}
            <section id="features" className="max-w-[1400px] mx-auto px-6 lg:px-12 py-24">
                <div className="grid grid-cols-12 gap-6 mb-16">
                    <div className="col-span-12 md:col-span-5">
                        <p className="overline mb-4">001 · Capabilities</p>
                        <h2 className="font-display text-4xl lg:text-5xl tracking-tighter">
                            A system that thinks in time, not lists.
                        </h2>
                    </div>
                    <div className="col-span-12 md:col-span-7 md:pl-12">
                        <p className="text-zinc-400 text-base leading-relaxed">
                            Built for people whose calendars are a wreck — Cadence collapses
                            scheduling, recurring habits and last-minute reminders into one
                            terminal-precise interface.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-zinc-900">
                    {[
                        {
                            icon: Sparkles,
                            t: "AI Capture",
                            d: "Type \"remind me about mom's birthday march 5\" — Cadence parses date, category, and recurrence instantly.",
                        },
                        {
                            icon: Repeat,
                            t: "Recurring Habits",
                            d: "Drink 4L water. 10k steps. Save $200. Whatever your loop, Cadence tracks streaks like a coach.",
                        },
                        {
                            icon: Bell,
                            t: "Native Push",
                            d: "In-app + browser notifications fire on the dot. Email reminders ship with your Resend key.",
                        },
                        {
                            icon: Calendar,
                            t: "Timeline View",
                            d: "Days unroll vertically with a glowing live indicator — like a control room, not a spreadsheet.",
                        },
                        {
                            icon: Zap,
                            t: "Categories",
                            d: "Birthdays · Meetings · Travel · Goals · Tasks · Habits · Custom. Each with its own color signal.",
                        },
                        {
                            icon: ArrowUpRight,
                            t: "Private by default",
                            d: "Your reminders never train a model. JWT auth, encrypted at rest, yours alone.",
                        },
                    ].map((f, i) => {
                        const I = f.icon;
                        return (
                            <div
                                key={i}
                                className="bg-[#0d0d0f] p-8 lift border border-transparent"
                            >
                                <I className="w-5 h-5 text-rust mb-6" strokeWidth={1.5} />
                                <h3 className="font-display text-xl mb-3 tracking-tight">{f.t}</h3>
                                <p className="text-zinc-500 text-sm leading-relaxed">{f.d}</p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* AI SECTION */}
            <section
                id="ai"
                className="max-w-[1400px] mx-auto px-6 lg:px-12 py-24 grid grid-cols-12 gap-8 items-center"
            >
                <div className="col-span-12 lg:col-span-6">
                    <p className="overline mb-4">002 · AI Engine</p>
                    <h2 className="font-display text-4xl lg:text-5xl tracking-tighter mb-6">
                        Talk to it like a person. <br />
                        <span className="text-rust">It schedules like a machine.</span>
                    </h2>
                    <p className="text-zinc-400 mb-8 leading-relaxed">
                        Cadence runs Claude Sonnet 4.5 under the hood. Drop a sentence, it
                        extracts the date, picks the right category, and sets recurrence —
                        instantly.
                    </p>
                    <div className="space-y-3">
                        {[
                            "remind me about mom's birthday on march 5",
                            "drink 4L of water every day at 9am",
                            "flight to tokyo april 12 at 6pm",
                        ].map((q, i) => (
                            <div
                                key={i}
                                className="border border-zinc-900 bg-zinc-950 rounded-sm p-4 flex items-center gap-4"
                            >
                                <span className="text-rust font-mono text-xs">›</span>
                                <span className="text-zinc-300 font-mono text-sm">{q}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="col-span-12 lg:col-span-6 lg:pl-12">
                    <div className="glass rounded-md p-6 lg:p-8">
                        <div className="flex items-center justify-between mb-6">
                            <span className="overline">parsed_output.json</span>
                            <span className="font-mono text-[10px] text-rust">● live</span>
                        </div>
                        <pre className="font-mono text-xs text-zinc-300 leading-relaxed">
                            <code>{`{
  "title":        "Mom's Birthday",
  "category":     "birthday",
  "starts_at":    "2026-03-05T09:00",
  "recurrence":   "yearly",
  "remind_before": 1440
}`}</code>
                        </pre>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="border-t border-zinc-900 py-24">
                <div className="max-w-[1400px] mx-auto px-6 lg:px-12 text-center">
                    <p className="overline mb-6">003 · Begin</p>
                    <h2 className="font-display text-5xl lg:text-7xl tracking-tighter mb-8">
                        Forget less. <span className="text-rust italic">Live more.</span>
                    </h2>
                    <Link
                        to="/signup"
                        className="btn-rust inline-flex items-center gap-2 px-6 py-3 rounded-sm text-sm font-medium"
                        data-testid="footer-cta-signup"
                    >
                        Create your account
                        <ArrowUpRight className="w-4 h-4" />
                    </Link>
                </div>
            </section>

            <footer className="border-t border-zinc-900 py-8">
                <div className="max-w-[1400px] mx-auto px-6 lg:px-12 flex justify-between items-center text-xs text-zinc-600 font-mono">
                    <span>© 2026 CADENCE</span>
                    <span>BUILT FOR THE FORGETFUL</span>
                </div>
            </footer>
        </div>
    );
}
