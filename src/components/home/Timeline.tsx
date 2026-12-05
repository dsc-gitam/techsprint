const events = [
    {
        date: "December 12",
        title: "Registrations open",
        description: "Craft an innovative idea that brings a change in the world around us and submit it.",
        completed: false,
        color: "var(--google-blue)",
    },
    {
        date: "January 31",
        title: "Registration Deadline",
        description: "Last day to register and form teams.",
        completed: false,
        color: "var(--google-red)",
    },
    {
        date: "February 1-6",
        title: "Shortlisting & Payment",
        description: "Selected teams get announced and pay.",
        completed: false,
        color: "var(--google-yellow)",
    },
    {
        date: "February 6",
        title: "Pitch Deck Workshop",
        description: "Craft a winning pitch deck for your project.",
        completed: false,
        color: "var(--google-yellow)",
    },
    {
        date: "February 20-21",
        title: "Offline Hackathon",
        description: "The main event: 24 hours of building and innovation.",
        completed: false,
        color: "var(--google-green)",
    },
];

export default function Timeline() {
    return (
        <section id="timeline" className="py-10 md:py-14 bg-black/5 dark:bg-[#101010] text-(--foreground)">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="mb-6 md:mb-8 text-center md:text-left">
                    <span className="inline-block px-3 md:px-4 py-1.5 uppercase rounded-full border border-(--io-border) bg-white/50 dark:bg-[#121212]/50 backdrop-blur-sm text-xs md:text-sm font-medium text-gray-600 dark:text-white/50 mb-6">
                        Timeline
                    </span>
                    <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight text-(--foreground)/90">
                        Road to <span className="text-black dark:text-white">TechSprint</span>
                    </h2>
                    <p className="mt-1 text-sm md:text-base text-black/60 dark:text-white/60">
                        Key milestones leading up to the 24-hour hackathon.
                    </p>
                </div>

                <ol className="relative hidden md:grid md:grid-cols-4 gap-x-4 gap-y-8">

                    {events.map((event, i) => {
                        const isNext = i === events.findIndex((e) => !e.completed);
                        return (
                            <li key={event.title} className="relative md:pt-6">
                                {/* Horizontal rail segment per item (works across multiple rows) */}
                                <span
                                    className="hidden md:block absolute top-[7px] -left-2 -right-2 h-px bg-black/15 dark:bg-white/15"
                                    aria-hidden="true"
                                />
                                {/* Node (desktop) */}
                                {isNext && (
                                    <span
                                        className="hidden md:block absolute top-0 left-4 w-[15px] h-[15px] rounded-full animate-ping opacity-60"
                                        style={{ backgroundColor: event.color }}
                                        aria-hidden="true"
                                    />
                                )}
                                <span
                                    className="hidden md:block absolute top-0 left-4 w-[15px] h-[15px] rounded-full border-2 bg-(--background)"
                                    style={{
                                        borderColor: event.color,
                                        backgroundColor: event.completed || isNext ? event.color : undefined,
                                    }}
                                    aria-hidden="true"
                                />
                                <div
                                    className={`h-full p-3 md:p-4 bg-white dark:bg-[#141414] rounded-xl border transition-colors ${isNext
                                        ? "-translate-y-0.5 border-black/15 dark:border-white/20 bg-white dark:bg-[#1b1b1b] shadow-lg shadow-black/10 dark:shadow-black/50"
                                        : "border-transparent dark:border-[#202020] hover:border-black/10 dark:hover:border-white/15"
                                        }`}
                                >
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-black/50 dark:text-white/50">
                                            <span
                                                className="md:hidden w-2 h-2 rounded-full"
                                                style={{ backgroundColor: event.color }}
                                                aria-hidden="true"
                                            />
                                            {event.date}
                                        </span>
                                        <span
                                            className={`text-[11px] font-medium ${isNext
                                                ? "px-2 py-0.5 rounded-full font-semibold text-black"
                                                : event.completed
                                                    ? "text-emerald-600 dark:text-emerald-400"
                                                    : "text-black/50 dark:text-white/50"
                                                }`}
                                            style={isNext ? { backgroundColor: event.color } : undefined}
                                        >
                                            {event.completed ? "Completed" : isNext ? "Up next" : "Upcoming"}
                                        </span>
                                    </div>
                                    <h3 className="font-bold text-base md:text-lg leading-snug text-black dark:text-white">
                                        {event.title}
                                    </h3>
                                    <p className="mt-0.5 text-xs md:text-sm text-black/60 dark:text-white/60">
                                        {event.description}
                                    </p>
                                </div>
                            </li>
                        );
                    })}
                </ol>
                {/* Mobile: vertical rail */}
                <ol className="md:hidden relative">
                    {events.map((event, i) => {
                        const [month, day] = event.date.split(" ");
                        const nextIndex = events.findIndex((e) => !e.completed);
                        const isNext = i === nextIndex;
                        const isLast = i === events.length - 1;
                        return (
                            <li key={event.title} className="relative grid grid-cols-[44px_28px_1fr] gap-x-3">
                                {/* Date */}
                                <div className="pt-0.5 text-right leading-none">
                                    <div className="text-2xl font-bold text-black dark:text-white">{day}</div>
                                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-black/50 dark:text-white/50">{month}</div>
                                </div>

                                {/* Rail + node */}
                                <div className="relative flex justify-center">
                                    {!isLast && (
                                        <span
                                            className="absolute top-7 -bottom-1 w-0.5 rounded-full"
                                            style={{
                                                backgroundColor: event.completed ? event.color : undefined,
                                                opacity: event.completed ? 0.6 : 1,
                                            }}
                                            aria-hidden="true"
                                        >
                                            {!event.completed && <span className="block h-full w-full border-l-2 border-dashed border-black/15 dark:border-white/15" />}
                                        </span>
                                    )}
                                    <span
                                        className="relative z-10 mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 bg-(--background)"
                                        style={{
                                            borderColor: event.color,
                                            backgroundColor: event.completed ? event.color : undefined,
                                        }}
                                    >
                                        {event.completed ? (
                                            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-white" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
                                        ) : (
                                            <span className={`h-2 w-2 rounded-full ${isNext ? "animate-pulse" : "opacity-40"}`} style={{ backgroundColor: event.color }} />
                                        )}
                                    </span>
                                </div>

                                {/* Content */}
                                <div className={`pb-6 ${isLast ? "pb-0" : ""}`}>
                                    <div className={`rounded-xl px-3 py-2.5 ${isNext ? "bg-white dark:bg-[#141414] border border-black/10 dark:border-white/15" : ""}`}>
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-bold text-[15px] leading-snug text-black dark:text-white">{event.title}</h3>
                                        </div>
                                        <p className="mt-0.5 text-xs text-black/60 dark:text-white/60">{event.description}</p>
                                        <span
                                            className={`mt-1.5 inline-block text-[10px] font-semibold uppercase tracking-wider ${event.completed
                                                ? "text-emerald-600 dark:text-emerald-400"
                                                : isNext
                                                    ? "text-black dark:text-white"
                                                    : "text-black/40 dark:text-white/40"
                                                }`}
                                        >
                                            {event.completed ? "Completed" : isNext ? "Up next" : "Upcoming"}
                                        </span>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </section>
    );
}
