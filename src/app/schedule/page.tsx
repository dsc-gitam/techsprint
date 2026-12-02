"use client";
import React, { useMemo, useState } from "react";
import scheduleJSON from "@/data/schedule.json";
import sessionsJSON from "@/data/sessions.json";

interface EnrichedSlot {
  id: string;
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
  title: string;
  description: string;
  track: string;
  time: string;
  duration: string;
  pillClass: string;
  dotColor: string;
}

interface DaySchedule {
  day: string;
  date: string;
  slots: EnrichedSlot[];
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function format12Hour(hhmm: string): { time: string; period: string } {
  const [hRaw, mRaw] = hhmm.split(":").map(Number);
  const h = hRaw || 0;
  const m = mRaw || 0;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return {
    time: `${h12}:${String(m).padStart(2, "0")}`,
    period,
  };
}

function getEventStyle(title: string): { pillClass: string; dotColor: string } {
  const t = title.toLowerCase();
  if (t.includes("lunch") || t.includes("dinner") || t.includes("breakfast") || t.includes("snack") || t.includes("refreshment")) {
    return {
      pillClass: "bg-[#f28b82] text-[#202124]",
      dotColor: "#EA4335",
    };
  }
  if (t.includes("inauguration") || t.includes("ceremony") || t.includes("closing") || t.includes("valedictory")) {
    return {
      pillClass: "bg-[#34a853] text-white",
      dotColor: "#34A853",
    };
  }
  if (t.includes("pitch") || t.includes("judg") || t.includes("mentor") || t.includes("evaluation") || t.includes("keynote") || t.includes("milestone")) {
    return {
      pillClass: "bg-[#fbbc04] text-[#202124]",
      dotColor: "#FBBC04",
    };
  }
  return {
    pillClass: "bg-[#4285f4] text-white",
    dotColor: "#4285F4",
  };
}

function toGridColumn(minutes: number, startHour: number, totalSlots: number): number {
  const offset = Math.max(0, minutes - startHour * 60);
  return Math.min(totalSlots + 1, Math.floor(offset / 15) + 1);
}

export default function SchedulePage() {
  const [activeView, setActiveView] = useState<"overview" | "events">("overview");
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [selectedTrack, setSelectedTrack] = useState<string>("All");
  const [selectedSlot, setSelectedSlot] = useState<EnrichedSlot | null>(null);

  const days: DaySchedule[] = useMemo(() => {
    return scheduleJSON.map((day) => {
      const slots: EnrichedSlot[] = day.schedule.map((slot) => {
        const session = sessionsJSON.find((s) => s.id === slot.session.toString());
        const title = session?.title || "Event";
        const { pillClass, dotColor } = getEventStyle(title);
        const startMinutes = toMinutes(slot.startTime);
        const endMinutes = toMinutes(slot.endTime);
        return {
          id: `${day.day}-${slot.session}-${slot.startTime}`,
          startTime: slot.startTime,
          endTime: slot.endTime,
          startMinutes,
          endMinutes: endMinutes > startMinutes ? endMinutes : startMinutes + 45,
          title,
          description: session?.description || "",
          track: session?.track || "",
          time: session?.time || `${slot.startTime} - ${slot.endTime}`,
          duration: session?.timeDuration ? `${session.timeDuration} min` : "",
          pillClass,
          dotColor,
        };
      });
      return { day: day.day, date: day.date, slots };
    });
  }, []);

  const allTracks = useMemo(() => {
    const set = new Set<string>();
    days.forEach((d) =>
      d.slots.forEach((s) => {
        if (s.track) set.add(s.track);
      })
    );
    return ["All", ...Array.from(set)];
  }, [days]);

  const currentDay = days[activeDayIndex] || days[0];

  const groupedByTime = useMemo(() => {
    if (!currentDay) return [];
    const filtered =
      selectedTrack === "All"
        ? currentDay.slots
        : currentDay.slots.filter((s) => s.track === selectedTrack);

    const map = new Map<string, EnrichedSlot[]>();
    filtered.forEach((slot) => {
      const key = slot.startTime;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(slot);
    });
    return Array.from(map.entries());
  }, [currentDay, selectedTrack]);

  return (
    <div className="min-h-screen bg-(--background) text-(--foreground) transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        {/* Header */}
        <div className="max-w-3xl mb-10">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-4">
            Schedule
          </h1>
          <p className="text-base md:text-lg text-black/65 dark:text-white/65 leading-relaxed">
            The schedule can be updated up until the event, so check back often.
            All times are in IST (Indian Standard Time).
          </p>
        </div>

        {/* Overview / Events Tabs */}
        <div className="border-b border-black/10 dark:border-white/10 mb-10">
          <ul className="flex gap-8" role="tablist">
            <li role="presentation">
              <button
                role="tab"
                aria-selected={activeView === "overview"}
                onClick={() => setActiveView("overview")}
                className={`pb-4 text-sm md:text-base font-medium transition-colors relative cursor-pointer ${activeView === "overview"
                  ? "text-[#4285F4]"
                  : "text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white"
                  }`}
              >
                Overview
                {activeView === "overview" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#4285F4] rounded-t-full" />
                )}
              </button>
            </li>
            <li role="presentation">
              <button
                role="tab"
                aria-selected={activeView === "events"}
                onClick={() => setActiveView("events")}
                className={`pb-4 text-sm md:text-base font-medium transition-colors relative cursor-pointer ${activeView === "events"
                  ? "text-[#4285F4]"
                  : "text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white"
                  }`}
              >
                Events
                {activeView === "events" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#4285F4] rounded-t-full" />
                )}
              </button>
            </li>
          </ul>
        </div>

        {/* OVERVIEW VIEW */}
        {activeView === "overview" && (
          <section aria-label="Overview agenda" className="space-y-12">
            {days.map((day) => {
              const minStart = Math.min(...day.slots.map((s) => s.startMinutes));
              const maxEnd = Math.max(...day.slots.map((s) => s.endMinutes));
              const dayStartHour = Math.floor(minStart / 60);
              const dayEndHour = Math.max(dayStartHour + 1, Math.ceil(maxEnd / 60));
              const dayTotalSlots = (dayEndHour - dayStartHour) * 4;
              const dayHours = Array.from(
                { length: dayEndHour - dayStartHour + 1 },
                (_, i) => dayStartHour + i
              );
              const venues = Array.from(
                new Set(day.slots.map((s) => s.track || "General"))
              );
              const firstSession = sessionsJSON.find(
                (s) => s.id === day.slots[0]?.id.split("-")[1]
              );
              const parsedDate = firstSession?.date ? new Date(firstSession.date) : null;
              const weekday =
                parsedDate && !Number.isNaN(parsedDate.getTime())
                  ? parsedDate.toLocaleDateString("en-US", { weekday: "short" })
                  : `Day ${day.day}`;

              return (
                <div key={day.day}>
                  {/* Mobile Stacked Overview */}
                  <div className="md:hidden space-y-2">
                    <h3 className="text-2xl font-normal mb-3">
                      {weekday}. {day.date.split(" ")[0]}
                    </h3>
                    {day.slots.map((slot) => (
                      <div
                        key={slot.id}
                        className={`px-4 py-3 flex flex-col gap-0.5 ${slot.pillClass}`}
                      >
                        <span className="text-sm font-medium">{slot.title}</span>
                        <span className="text-xs opacity-80">{slot.time}</span>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Horizontal Time-Grid Overview */}
                  <div className="hidden md:block overflow-x-auto pb-4">
                    <div className="min-w-[900px]">
                      {/* Per-day Time Header */}
                      <div
                        className="grid border-b border-black/10 dark:border-white/10 pb-3 mb-4 text-xs font-medium text-black/50 dark:text-white/50"
                        style={{
                          gridTemplateColumns: `80px repeat(${dayTotalSlots}, minmax(0, 1fr))`,
                        }}
                      >
                        <div />
                        {dayHours.slice(0, -1).map((h) => {
                          const label =
                            h === 12
                              ? "12 PM"
                              : h > 12
                                ? `${h - 12}`
                                : h === dayStartHour
                                  ? `${h} AM`
                                  : `${h}`;
                          return (
                            <div
                              key={h}
                              className="col-span-4 border-l border-black/5 dark:border-white/5 pl-1.5"
                            >
                              {label}
                            </div>
                          );
                        })}
                      </div>

                      {/* Day Row */}
                      <div
                        className="grid gap-y-2 items-start"
                        style={{
                          gridTemplateColumns: `80px repeat(${dayTotalSlots}, minmax(0, 1fr))`,
                        }}
                      >
                        <div className="pr-4 pt-1">
                          <div className="text-xs uppercase tracking-wider text-black/50 dark:text-white/50">
                            {weekday}
                          </div>
                          <div className="text-2xl font-bold">{day.date.split(" ")[0]}</div>
                        </div>

                        <div
                          className="relative col-span-full col-start-2 grid grid-flow-dense gap-y-2"
                          style={{
                            gridTemplateColumns: `repeat(${dayTotalSlots}, minmax(0, 1fr))`,
                          }}
                        >
                          {/* Vertical Hour Guide Lines */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 grid"
                            style={{
                              gridTemplateColumns: `repeat(${dayTotalSlots}, minmax(0, 1fr))`,
                            }}
                          >
                            {dayHours.slice(0, -1).map((h) => (
                              <div
                                key={h}
                                className="col-span-4 border-l border-black/5 dark:border-white/5 h-full"
                              />
                            ))}
                          </div>

                          {day.slots.map((slot) => {
                            const startCol = toGridColumn(
                              slot.startMinutes,
                              dayStartHour,
                              dayTotalSlots
                            );
                            const endCol = Math.max(
                              startCol + 2,
                              toGridColumn(slot.endMinutes, dayStartHour, dayTotalSlots)
                            );
                            const venueRow =
                              venues.indexOf(slot.track || "General") + 1;
                            return (
                              <div
                                key={slot.id}
                                style={{
                                  gridRowStart: venueRow,
                                  gridColumnStart: startCol,
                                  gridColumnEnd: endCol,
                                }}
                                className={`text-center px-3.5 py-2 rounded-full text-xs font-medium truncate flex items-center justify-center gap-2 ${slot.pillClass}`}
                              >
                                <span className="font-semibold truncate">{slot.title}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* EVENTS VIEW */}
        {activeView === "events" && currentDay && (
          <section aria-label="Events list">
            {/* Day Tabs + Track Filter */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
              <div className="flex gap-2">
                {days.map((day, idx) => (
                  <button
                    key={day.day}
                    onClick={() => {
                      setActiveDayIndex(idx);
                      document
                        .getElementById(`day-${day.day}`)
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors cursor-pointer ${activeDayIndex === idx
                      ? "bg-[#4285F4] text-white border-[#4285F4]"
                      : "border-black/15 dark:border-white/15 text-black/70 dark:text-white/70 hover:bg-black/5 dark:hover:bg-white/5"
                      }`}
                  >
                    {day.date}
                  </button>
                ))}
              </div>

              {/* Track Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {allTracks.map((track) => (
                  <button
                    key={track}
                    onClick={() => setSelectedTrack(track)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${selectedTrack === track
                      ? "bg-black text-white dark:bg-white dark:text-black border-transparent"
                      : "border-black/15 dark:border-white/15 text-black/65 dark:text-white/65 hover:bg-black/5 dark:hover:bg-white/5"
                      }`}
                  >
                    {track}
                  </button>
                ))}
              </div>
            </div>

            {/* Time-Grouped Sessions (All Days) */}
            <div className="space-y-12">
              {days.map((day) => {
                const filtered =
                  selectedTrack === "All"
                    ? day.slots
                    : day.slots.filter((s) => s.track === selectedTrack);

                const map = new Map<string, EnrichedSlot[]>();
                filtered.forEach((slot) => {
                  const key = slot.startTime;
                  if (!map.has(key)) map.set(key, []);
                  map.get(key)!.push(slot);
                });
                const dayGroups = Array.from(map.entries());

                const firstSession = sessionsJSON.find(
                  (s) => s.id === day.slots[0]?.id.split("-")[1]
                );
                const parsedDate = firstSession?.date ? new Date(firstSession.date) : null;
                const fullHeading =
                  parsedDate && !Number.isNaN(parsedDate.getTime())
                    ? parsedDate.toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                    })
                    : day.date;

                return (
                  <section key={day.day} id={`day-${day.day}`} className="mb-6 scroll-mt-24 border-b border-black/10 dark:border-white/10 last:border-b-0">
                    <h2 className="text-2xl md:text-3xl font-normal mb-6 text-(--foreground)">
                      {fullHeading}
                    </h2>

                    {dayGroups.length === 0 ? (
                      <p className="text-black/50 dark:text-white/50 py-6">
                        No events match the selected filter.
                      </p>
                    ) : (
                      <div>
                        {dayGroups.map(([startTime, slots]) => {
                          const { time, period } = format12Hour(startTime);
                          return (
                            <div
                              key={startTime}
                              className="grid grid-cols-1 md:grid-cols-[120px_1fr] border-t border-black/10 dark:border-white/10"
                            >
                              <div className="py-5 md:py-6 flex md:flex-col items-baseline md:items-center justify-start gap-2 md:gap-0.5 text-black/80 dark:text-white/80">
                                <span className="text-2xl font-normal">{time}</span>
                                <span className="text-xs font-medium uppercase tracking-wider text-black/55 dark:text-white/55">
                                  {period}
                                </span>
                              </div>

                              <div className="divide-y divide-black/10 dark:divide-white/10 md:border-l md:border-black/10 md:dark:border-white/10">
                                {slots.map((slot) => (
                                  <button
                                    key={slot.id}
                                    type="button"
                                    onClick={() => setSelectedSlot(slot)}
                                    className="w-full text-left py-4 px-2 md:pl-8 md:pr-2 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors cursor-pointer flex flex-col gap-1"
                                  >
                                    <h3 className="text-base md:text-lg font-medium text-(--foreground)">
                                      {slot.title}
                                    </h3>
                                    <div className="flex flex-wrap items-center gap-4 text-xs text-black/60 dark:text-white/60">
                                      {slot.track && <span>{slot.track}</span>}
                                      <span className="inline-flex items-center gap-1.5">
                                        <span
                                          className="w-2.5 h-2.5 rounded-full"
                                          style={{ backgroundColor: slot.dotColor }}
                                        />
                                        {slot.time}
                                      </span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Session Details Modal */}
      {
        selectedSlot && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={() => setSelectedSlot(null)}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1a1a1a] border border-black/10 dark:border-white/15 p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-black/60 dark:text-white/60 mb-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: selectedSlot.dotColor }}
                    />
                    <span>{selectedSlot.time}</span>
                    {selectedSlot.duration && <span>· {selectedSlot.duration}</span>}
                  </div>
                  <h2 className="text-2xl font-bold text-(--foreground)">
                    {selectedSlot.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSlot(null)}
                  aria-label="Close modal"
                  className="p-1.5 rounded-full text-black/50 dark:text-white/50 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {selectedSlot.track && (
                <p className="text-sm font-medium text-black/70 dark:text-white/70 mb-3">
                  Venue: {selectedSlot.track}
                </p>
              )}

              {selectedSlot.description ? (
                <p className="text-sm md:text-base text-black/75 dark:text-white/75 leading-relaxed">
                  {selectedSlot.description}
                </p>
              ) : (
                <p className="text-sm text-black/50 dark:text-white/50 italic">
                  No additional details available.
                </p>
              )}
            </div>
          </div>
        )
      }
    </div >
  );
}
