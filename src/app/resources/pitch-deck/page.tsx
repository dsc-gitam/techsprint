import Link from "next/link";

const slides = [
  { title: "Title Slide", desc: "Team name, project name, tagline" },
  { title: "Problem", desc: "What problem are you solving?" },
  { title: "Solution", desc: "Your innovative solution" },
  { title: "How It Works", desc: "Technical implementation overview" },
  { title: "Demo", desc: "Screenshots or video walkthrough" },
  { title: "Market / Impact", desc: "Who benefits and how?" },
  { title: "Technology Stack", desc: "Tools and frameworks used" },
  { title: "Challenges", desc: "Obstacles overcome" },
  { title: "Future Plans", desc: "Next steps and scalability" },
  { title: "Team", desc: "Meet the team members" },
  { title: "Thank You", desc: "Contact information and Q&A" },
];

const dos = [
  "Keep it concise: 10-15 slides maximum",
  "Use clear, large fonts (minimum 24pt)",
  "Include visuals: charts, screenshots, mockups",
  "Tell a story: problem, solution, impact",
  "Highlight your unique value proposition",
  "Show a working demo or prototype",
];

const donts = [
  "Overcrowd slides with too much text",
  "Use small, unreadable fonts",
  "Include irrelevant information or filler",
  "Make it too technical for a general audience",
  "Forget to proofread for typos",
  "Use distracting animations or transitions",
];

const tips = [
  {
    title: "Design",
    color: "var(--google-blue)",
    items: ["2-3 colors max, used consistently", "High contrast for readability", "Professional fonts (avoid Comic Sans!)", "White space is your friend"],
  },
  {
    title: "Content",
    color: "var(--google-red)",
    items: ["One main idea per slide", "Bullet points, not paragraphs", "Data visualization over raw numbers", "Show, don't just tell"],
  },
  {
    title: "Delivery",
    color: "var(--google-yellow)",
    items: ["Practice your timing (5-7 minutes)", "Prepare for technical difficulties", "Keep a backup plan (PDF version)", "Rehearse transitions between speakers"],
  },
  {
    title: "Impact",
    color: "var(--google-green)",
    items: ["Start strong with a hook", "End with a clear call-to-action", "Tell a compelling story", "Show passion and enthusiasm"],
  },
];

const Check = () => (
  <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 10.5l4 4 8-9" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
    <path d="M5 5l10 10M15 5L5 15" />
  </svg>
);

export default function PitchDeckResources() {
  return (
    <div className="min-h-screen bg-(--background) text-(--foreground)">
      {/* Header */}
      <section className="px-4 sm:px-6 lg:px-8 pt-12 md:pt-20 pb-10 md:pb-14">
        <div className="max-w-5xl mx-auto text-center">
          <span className="inline-block px-3 md:px-4 py-1.5 rounded-full border border-(--io-border) bg-white/50 dark:bg-[#121212]/50 backdrop-blur-sm text-xs md:text-sm font-medium text-gray-600 dark:text-white/50 mb-6">
            Resources
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-medium tracking-tight leading-tight mb-4">
            Pitch Deck <span className="text-black dark:text-white">Resources</span>
          </h1>
          <p className="text-base md:text-xl text-black/70 dark:text-white/70 max-w-2xl mx-auto mb-8">
            Templates, examples and best practices for creating a pitch deck that gets your idea noticed.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center items-center">
            <a
              href="/resources/pitch-deck-template.pptx"
              download
              className="w-full sm:w-auto px-6 md:px-8 py-3 md:py-4 bg-[#2563eb] text-white rounded-full text-base md:text-lg font-medium hover:shadow-xl hover:scale-105 transition-all duration-300"
            >
              Download Template (PPTX)
            </a>
            <Link
              href="/hackathon/pitch-deck"
              className="w-full sm:w-auto px-6 md:px-8 py-3 md:py-4 bg-(--background) text-(--foreground) border border-(--io-border) rounded-full text-base md:text-lg font-medium hover:bg-gray-50 dark:hover:bg-[#141414] transition-colors"
            >
              Submit Your Pitch Deck
            </Link>
          </div>
        </div>
      </section>

      {/* Slide structure */}
      <section className="py-12 md:py-20 bg-black/5 dark:bg-[#101010]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 md:mb-10">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight text-(--foreground)/90">
              Recommended <span className="text-black dark:text-white">slide structure</span>
            </h2>
            <p className="mt-3 text-base md:text-lg text-black/60 dark:text-white/60">
              Eleven slides that take judges from problem to impact.
            </p>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
            {slides.map((slide, i) => (
              <li key={slide.title} className="flex items-start gap-3 p-3 md:p-4 bg-white dark:bg-[#141414] rounded-xl">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center text-sm font-bold mt-0.5">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-bold text-lg text-black dark:text-white leading-snug">{slide.title}</h3>
                  <p className="text-xs md:text-sm text-black/60 dark:text-white/60">{slide.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Example deck */}
      <section className="py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 md:mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight text-(--foreground)/90">
                Example <span className="text-black dark:text-white">pitch deck</span>
              </h2>
              <p className="mt-3 text-base md:text-lg text-black/60 dark:text-white/60">
                Study a winning deck to see what makes a great presentation.
              </p>
            </div>
            <a
              href="/resources/example-pitch-deck.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="self-start md:self-auto px-5 py-2.5 bg-(--background) text-(--foreground) border border-(--io-border) rounded-full text-sm md:text-base font-medium hover:bg-gray-50 dark:hover:bg-[#141414] transition-colors"
            >
              Open in new tab
            </a>
          </div>
          <div className="bg-white dark:bg-[#141414] p-2 md:p-3 rounded-3xl border dark:border-2 border-gray-100 dark:border-[#202020]">
            <iframe
              src="/resources/example-pitch-deck.pdf"
              className="w-full h-[420px] md:h-[600px] rounded-2xl"
              title="Example Pitch Deck"
            />
          </div>
        </div>
      </section>

      {/* Do's and Don'ts */}
      <section className="py-12 md:py-20 bg-black/5 dark:bg-[#101010]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { title: "Do's", items: dos, icon: <Check />, badge: "bg-[#34a853]" },
            { title: "Don'ts", items: donts, icon: <Cross />, badge: "bg-[#ea4335]" },
          ].map((group) => (
            <div key={group.title} className="bg-white dark:bg-[#141414] p-6 md:p-8 rounded-3xl border dark:border-2 border-gray-100 dark:border-[#202020]">
              <h3 className="text-xl md:text-2xl font-bold mb-4">{group.title}</h3>
              <ul className="space-y-3 md:space-y-4">
                {group.items.map((item) => (
                  <li key={item} className="flex items-start">
                    <span className={`flex-shrink-0 w-6 h-6 rounded-full ${group.badge} flex items-center justify-center text-white mt-0.5`}>
                      {group.icon}
                    </span>
                    <p className="ml-3 md:ml-4 text-sm md:text-base text-black/60 dark:text-white/60">{item}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Pro tips */}
      <section className="py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="mb-6 md:mb-10 text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight text-(--foreground)/90">
            Pro <span className="text-black dark:text-white">tips</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {tips.map((tip) => (
              <div key={tip.title} className="p-4 md:p-5 bg-black/5 dark:bg-[#141414] rounded-xl">
                <h3 className="flex items-center gap-2 font-bold text-lg md:text-xl mb-3 text-black dark:text-white">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tip.color }} aria-hidden="true" />
                  {tip.title}
                </h3>
                <ul className="space-y-1.5 text-xs md:text-sm text-black/60 dark:text-white/60">
                  {tip.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-16 md:pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl md:text-4xl font-semibold mb-3">Ready to submit?</h2>
          <p className="text-black/60 dark:text-white/60 mb-6">When your deck is polished, head to the submission page.</p>
          <Link
            href="/hackathon/pitch-deck"
            className="inline-block px-6 md:px-8 py-3 md:py-4 bg-[#2563eb] text-white rounded-full text-base md:text-lg font-medium hover:shadow-xl hover:scale-105 transition-all duration-300"
          >
            Submit Your Pitch Deck
          </Link>
        </div>
      </section>
    </div>
  );
}
