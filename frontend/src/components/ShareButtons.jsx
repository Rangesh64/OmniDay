import { Phone, MessageCircle, Instagram, Facebook } from "lucide-react";

export default function ShareButtons({ event }) {
    const name = (event.title || "").replace(/['']s\s+(birthday|bday).*$/i, "").trim() || "you";
    const message = `Hey ${name}! Wishing you a very happy birthday — sent via OmniDay 🎉`;
    const encoded = encodeURIComponent(message);
    const phone = (event.contact || "").replace(/[^\d+]/g, "");

    const links = [
        {
            id: "whatsapp",
            label: "WhatsApp",
            icon: MessageCircle,
            href: phone
                ? `https://wa.me/${phone.replace(/^\+/, "")}?text=${encoded}`
                : `https://api.whatsapp.com/send?text=${encoded}`,
            color: "#25D366",
        },
        {
            id: "call",
            label: "Call",
            icon: Phone,
            href: phone ? `tel:${phone}` : null,
            color: "#D94825",
            disabled: !phone,
        },
        {
            id: "instagram",
            label: "Instagram",
            icon: Instagram,
            href: "https://www.instagram.com/direct/inbox/",
            color: "#E4405F",
        },
        {
            id: "facebook",
            label: "Facebook",
            icon: Facebook,
            href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent("https://omniday.app")}&quote=${encoded}`,
            color: "#1877F2",
        },
    ];

    return (
        <div className="flex flex-wrap gap-2 mt-3" data-testid={`share-buttons-${event.id}`}>
            {links.map((l) => {
                const I = l.icon;
                if (l.disabled) {
                    return (
                        <span
                            key={l.id}
                            data-testid={`share-${l.id}-${event.id}-disabled`}
                            className="px-2.5 py-1 rounded-sm border border-zinc-900 text-zinc-700 font-mono text-[10px] inline-flex items-center gap-1.5 cursor-not-allowed"
                            title="Add contact number to enable"
                        >
                            <I className="w-3 h-3" /> {l.label}
                        </span>
                    );
                }
                return (
                    <a
                        key={l.id}
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`share-${l.id}-${event.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="px-2.5 py-1 rounded-sm border border-zinc-800 hover:border-zinc-600 text-zinc-300 hover:text-white font-mono text-[10px] inline-flex items-center gap-1.5 transition"
                        style={{ "--c": l.color }}
                    >
                        <I className="w-3 h-3" style={{ color: l.color }} /> {l.label}
                    </a>
                );
            })}
        </div>
    );
}
