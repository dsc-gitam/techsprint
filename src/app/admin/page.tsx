"use client"
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { useAuthContext } from "@/context/AuthContext";
import { getDoc, doc, setDoc, serverTimestamp } from "firebase/firestore";
import milestones from "@/data/milestones.json";


export default function Page() {

    const user = useAuthContext();
    const [loading, setLoadingState] = useState(true);
    const [isvolunteer, setVolunteerState] = useState(false);
    const [isstaff, setStaffState] = useState(false);
    const [leaderboardVisible, setLeaderboardVisible] = useState(true);
    const [togglingLeaderboard, setTogglingLeaderboard] = useState(false);
    useEffect(() => {
        if (user === null) {
            alert("Please login to register for TechSprint");
            window.location.href = "/";
            return;
        }
        getDoc(doc(db, "registrations", user!.uid)).then((document) => {
            const response = document.data();
            if (response == undefined) {
                alert("Please login to register for TechSprint");
                window.location.href = "/";
                return
            }
            if (response.role === "staff") {
                setLoadingState(false);
                setStaffState(true);
                getDoc(doc(db, "config", "leaderboard")).then((snap) => {
                    if (snap.exists()) {
                        setLeaderboardVisible(snap.data().visible ?? true);
                    }
                });
            } else {
                alert("Please login as admin");
                window.location.href = "/";
                return;
            }

        })
    }, [user]);
    const handleToggleLeaderboard = async () => {
        const next = !leaderboardVisible;
        setTogglingLeaderboard(true);
        try {
            await setDoc(
                doc(db, "config", "leaderboard"),
                { visible: next, updatedAt: serverTimestamp() },
                { merge: true }
            );
            setLeaderboardVisible(next);
        } catch (error) {
            console.error("Error updating leaderboard visibility:", error);
            alert("Failed to update leaderboard visibility.");
        } finally {
            setTogglingLeaderboard(false);
        }
    };

    const adminTools = [
        {
            href: "/admin/teams",
            title: "Team Management",
            description: "Create teams, assign classrooms, and manage payments.",
            accent: "#4285F4",
            badge: "Teams",
        },
        {
            href: "/staff/scanner",
            title: "QR Scanner",
            description: "Check-in, swag distribution, meals, and photobooth.",
            accent: "#34A853",
            badge: "Operations",
        },
        {
            href: "/staff/analytics",
            title: "Analytics",
            description: "View live attendance, check-ins, and event statistics.",
            accent: "#A142F4",
            badge: "Insights",
        },
        {
            href: "/leaderboard",
            title: "Leaderboard",
            description: "View live team rankings across all milestones.",
            accent: "#FBBC04",
            badge: "Rankings",
        },
        {
            href: "/admin/judging",
            title: "Judging",
            description: "Review milestone submissions and enter scores.",
            accent: "#EA4335",
            badge: "Milestones",
        },
        {
            href: "/photobooth",
            title: "Photobooth",
            description: "Browse captured photos and launch participant photo capture.",
            accent: "#00ACC1",
            badge: "Media",
        },
    ];

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black/5 dark:bg-[#101010]">
                <div className="animate-spin rounded-full h-12 w-12 border-2 border-black/10 dark:border-white/15 border-t-[#2563eb]" />
            </div>
        );
    }

    return (
        <>
            {isstaff && (
                <div className="min-h-screen bg-black/5 dark:bg-[#101010] text-(--foreground) py-10 md:py-14 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-7xl mx-auto space-y-10">
                        {/* Header */}
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                            <div>
                                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-black/10 dark:border-white/15 bg-white/60 dark:bg-[#141414] text-xs font-medium text-black/60 dark:text-white/60 mb-3">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#34a853]" />
                                    Admin Console
                                </span>
                                <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight text-black dark:text-white">
                                    Admin Panel
                                </h1>
                                <p className="mt-2 text-sm md:text-base text-black/60 dark:text-white/60">
                                    Manage teams, event operations, milestones, and leaderboard visibility.
                                </p>
                            </div>

                            {/* M3 Leaderboard Visibility Switch */}
                            <div className="flex items-center justify-between md:justify-start gap-4 px-5 py-3.5 rounded-2xl border dark:border-2 border-gray-100 dark:border-[#202020] bg-white dark:bg-[#141414]">
                                <div>
                                    <p className="text-sm font-semibold text-black dark:text-white">
                                        Leaderboard Visible
                                    </p>
                                    <p className="text-xs text-black/50 dark:text-white/50">
                                        {leaderboardVisible ? "Publicly visible to participants" : "Hidden between milestones"}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={leaderboardVisible}
                                    disabled={togglingLeaderboard}
                                    onClick={handleToggleLeaderboard}
                                    className={`relative inline-flex h-8 w-[52px] shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors duration-200 focus:outline-none disabled:opacity-50 ${leaderboardVisible
                                        ? "bg-[#2563eb] border-[#2563eb]"
                                        : "bg-gray-200 dark:bg-[#2a2a2a] border-gray-400 dark:border-gray-500"
                                        }`}
                                >
                                    <span
                                        className={`pointer-events-none inline-block rounded-full transition-all duration-200 ${leaderboardVisible
                                            ? "h-6 w-6 translate-x-[22px] bg-white"
                                            : "h-4 w-4 translate-x-1 bg-gray-600 dark:bg-gray-300"
                                            }`}
                                    />
                                </button>
                            </div>
                        </div>

                        {/* Quick Actions */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {adminTools.map((tool) => (
                                <a
                                    key={tool.href}
                                    href={tool.href}
                                    className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#141414] border dark:border-2 border-gray-100 dark:border-[#202020] p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
                                >
                                    <div
                                        className="absolute top-0 left-0 right-0 h-1"
                                        style={{ backgroundColor: tool.accent }}
                                    />
                                    <div>
                                        <span
                                            className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-3"
                                            style={{
                                                backgroundColor: `${tool.accent}1A`,
                                                color: tool.accent,
                                            }}
                                        >
                                            {tool.badge}
                                        </span>
                                        <h2 className="text-xl font-bold text-black dark:text-white group-hover:text-[#2563eb] transition-colors">
                                            {tool.title}
                                        </h2>
                                        <p className="mt-1.5 text-sm text-black/60 dark:text-white/60 leading-relaxed">
                                            {tool.description}
                                        </p>
                                    </div>
                                    <span className="mt-5 text-xs font-semibold text-black/50 dark:text-white/50 group-hover:text-[#2563eb] transition-colors">
                                        Open →
                                    </span>
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}