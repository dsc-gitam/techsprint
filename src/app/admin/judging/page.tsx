"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import milestones from "@/data/milestones.json";
import rubrics from "@/data/judging-rubrics.json";
import { collection, getDoc, getDocs, query, doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthContext } from "@/context/AuthContext";
import { ArrowBack } from "@mui/icons-material";

const SCORE_FIELDS: Record<string, string> = {
  "1": "milestone_one_score",
  "2": "milestone_two_score",
  "3": "milestone_three_score",
  "4": "milestone_four_score",
  "5": "milestone_five_score",
  "6": "milestone_six_score",
  "7": "milestone_seven_score",
  "8": "milestone_eight_score",
  "9": "milestone_nine_score",
  "10": "milestone_ten_score",
};

export default function JudgingPage() {
  const user = useAuthContext();
  const [selectedId, setSelectedId] = useState<string>(milestones[0]?.id ?? "");
  const [userResponses, setUserResponses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string>("");
  const [assignedTeams, setAssignedTeams] = useState<string[]>([]);
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [rubricScores, setRubricScores] = useState<Record<string, number>>({});
  const [savingScore, setSavingScore] = useState(false);

  const selectedMilestone = milestones.find((m) => m.id === selectedId);
  const currentRubrics =
    (rubrics as Record<string, { id: string; name: string; description: string; maxScore: number; weight: number }[]>)[selectedId] || [];
  const scoreField = SCORE_FIELDS[selectedId] || `milestone_${selectedId}_score`;
  const maxTotal = 10;

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "registrations", user.uid)).then((userDoc) => {
      const userData = userDoc.data();
      setUserRole(userData?.role || "");
      setAssignedTeams(userData?.assignedTeams || []);
    });
  }, [user]);

  useEffect(() => {
    if (!user || !selectedId) return;
    setLoading(true);
    setExpandedTeamId(null);
    const fetchResponses = async () => {
      try {
        const snapshot = await getDocs(query(collection(db, "teams")));
        const teams = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as any[];

        const filtered =
          userRole === "judge" && assignedTeams.length > 0
            ? teams.filter((t) => assignedTeams.includes(t.teamCode || t.id))
            : teams;

        setUserResponses(filtered);
      } catch (error) {
        console.error("Error fetching teams for judging:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchResponses();
  }, [user, selectedId, userRole, assignedTeams]);

  const toggleTeam = (team: any) => {
    if (expandedTeamId === team.id) {
      setExpandedTeamId(null);
      return;
    }
    setExpandedTeamId(team.id);
    const initial: Record<string, number> = {};
    currentRubrics.forEach((r) => {
      initial[r.id] = 0;
    });
    setRubricScores(initial);
  };

  const totalScore = Number(
    currentRubrics
      .reduce((sum, r) => sum + (Number(rubricScores[r.id]) || 0) * r.weight, 0)
      .toFixed(2)
  );

  const handleSaveScore = async (e: React.FormEvent, team: any) => {
    e.preventDefault();
    setSavingScore(true);
    try {
      await setDoc(
        doc(db, "teams", team.id),
        { [scoreField]: totalScore },
        { merge: true }
      );
      setUserResponses((prev) =>
        prev.map((t) =>
          t.id === team.id ? { ...t, [scoreField]: totalScore } : t
        )
      );
      setExpandedTeamId(null);
    } catch (error) {
      console.error("Error saving score:", error);
      alert("Failed to save score.");
    } finally {
      setSavingScore(false);
    }
  };

  return (
    <div className="min-h-screen bg-black/5 dark:bg-[#101010] text-(--foreground) py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-black/60 dark:text-white/60 hover:text-[#2563eb] mb-3"
          >
            <ArrowBack fontSize="small" />
            Back to Admin Panel
          </Link>
          <h1 className="text-3xl sm:text-4xl font-bold text-black dark:text-white">
            Judging
          </h1>
          <p className="text-sm md:text-base text-black/60 dark:text-white/60 mt-1">
            Select a milestone tab, then expand a team to score by rubric.
          </p>
        </div>

        {/* Milestone Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {milestones.map((m, idx) => {
            const active = m.id === selectedId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-[#2563eb] text-white"
                    : "bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#252525] text-black/70 dark:text-white/70 hover:bg-black/5 dark:hover:bg-white/5"
                }`}
              >
                {String(idx + 1).padStart(2, "0")} · {m.title.replace(/^Milestone\s*(?:#\d+:\s*)?/i, "")}
              </button>
            );
          })}
        </div>

        {/* Selected Milestone Content */}
        {selectedMilestone && (
          <div className="rounded-3xl bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#202020] p-6 md:p-8">
            <div className="mb-6 pb-4 border-b border-black/10 dark:border-white/10">
              <h2 className="text-2xl font-bold text-black dark:text-white">
                {selectedMilestone.title}
              </h2>
              <p className="text-sm text-black/60 dark:text-white/60 mt-0.5">
                {userResponses.length} team{userResponses.length === 1 ? "" : "s"}
              </p>
            </div>

            {loading ? (
              <div className="py-12 flex justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-black/10 dark:border-white/15 border-t-[#2563eb]" />
              </div>
            ) : userResponses.length === 0 ? (
              <p className="text-sm text-black/50 dark:text-white/50 py-8 text-center">
                No teams found for this milestone.
              </p>
            ) : (
              <div className="space-y-3">
                {userResponses.map((team) => {
                  const isExpanded = expandedTeamId === team.id;
                  return (
                    <div
                      key={team.id}
                      className="rounded-2xl border border-gray-200 dark:border-[#252525] bg-black/[0.02] dark:bg-[#1a1a1a] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTeam(team)}
                        className="w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
                      >
                        <div>
                          <p className="font-bold text-black dark:text-white">
                            {team.teamName || team.id}
                          </p>
                          <p className="text-xs text-black/50 dark:text-white/50 mt-0.5">
                            Code: {team.teamCode || team.id}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-black/5 dark:bg-white/10 text-black dark:text-white">
                            {team[scoreField] ?? "—"} / {maxTotal} pts
                          </span>
                          <span className="text-xs text-black/40 dark:text-white/40">
                            {isExpanded ? "▲" : "▼"}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <form
                          onSubmit={(e) => handleSaveScore(e, team)}
                          className="p-4 pt-2 border-t border-black/10 dark:border-white/10 space-y-4 bg-white dark:bg-[#141414]"
                        >
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {currentRubrics.map((r) => (
                              <div
                                key={r.id}
                                className="p-3 rounded-xl border border-black/10 dark:border-white/10 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-black dark:text-white">
                                    {r.name}
                                  </p>
                                  <p className="text-xs text-black/55 dark:text-white/55 line-clamp-2">
                                    {r.description}
                                  </p>
                                </div>
                                <input
                                  type="number"
                                  min={0}
                                  max={r.maxScore}
                                  step={1}
                                  required
                                  value={rubricScores[r.id] ?? 0}
                                  onChange={(e) =>
                                    setRubricScores((prev) => ({
                                      ...prev,
                                      [r.id]: Math.min(
                                        r.maxScore,
                                        Math.max(0, Number(e.target.value) || 0)
                                      ),
                                    }))
                                  }
                                  className="w-16 shrink-0 px-2.5 py-1.5 rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-black dark:text-white text-sm text-center focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                                />
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center justify-between pt-2">
                            <span className="text-sm font-semibold text-black dark:text-white">
                              Total: {totalScore} / {maxTotal}
                            </span>
                            <button
                              type="submit"
                              disabled={savingScore}
                              className="px-5 py-2 rounded-full bg-[#2563eb] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            >
                              {savingScore ? "Saving..." : "Save Marks"}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
