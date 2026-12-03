"use client";
import { db } from "@/lib/firebase";
import { collection, getDocs, onSnapshot, doc } from "firebase/firestore";
import { useEffect, useState } from "react";
import type { TeamScore } from "@/interfaces/leaderboard";

export default function Leaderboard() {
  const [teams, setTeams] = useState<TeamScore[]>([]);
  const [filteredTeams, setFilteredTeams] = useState<TeamScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMilestone, setFilterMilestone] = useState<string>("all");
  const [filterClassroom, setFilterClassroom] = useState<string>("all");
  const [classrooms, setClassrooms] = useState<string[]>([]);
  const [isLeaderboardVisible, setIsLeaderboardVisible] = useState(true);

  // Listen to leaderboard visibility config
  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, "config", "leaderboard"), (docSnap) => {
      if (docSnap.exists()) {
        setIsLeaderboardVisible(docSnap.data().visible ?? true);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Real-time listener for leaderboard updates
    const unsubscribe = onSnapshot(collection(db, "teams"), (snapshot) => {
      const teamsData: TeamScore[] = [];
      const classroomSet = new Set<string>();

      snapshot.forEach((doc) => {
        const data = doc.data();
        
        // Calculate scores for each milestone
        const calculateMilestoneScore = (milestoneData: any) => {
          if (!milestoneData || typeof milestoneData !== 'object') return 0;
          
          let totalScore = 0;
          Object.values(milestoneData).forEach((judgeScores: any) => {
            if (Array.isArray(judgeScores)) {
              // Sum all scores from this judge (includes time bonus at end)
              totalScore += judgeScores.reduce((sum, score) => sum + (Number(score) || 0), 0);
            }
          });
          return totalScore;
        };

        const m1Score = calculateMilestoneScore(data.milestone_one_score);
        const m2Score = calculateMilestoneScore(data.milestone_two_score);
        const m3Score = calculateMilestoneScore(data.milestone_three_score);
        const m4Score = calculateMilestoneScore(data.milestone_four_score);
        const m5Score = calculateMilestoneScore(data.milestone_five_score);
        const m6Score = calculateMilestoneScore(data.milestone_six_score);
        const m7Score = calculateMilestoneScore(data.milestone_seven_score);
        const m8Score = calculateMilestoneScore(data.milestone_eight_score);
        const m9Score = calculateMilestoneScore(data.milestone_nine_score);
        const m10Score = calculateMilestoneScore(data.milestone_ten_score);

        const team: TeamScore = {
          teamCode: data.teamCode || doc.id,
          teamName: data.teamName || "Unknown Team",
          classroom: data.allotedClassrooms || "Not Assigned",
          milestone1: m1Score,
          milestone2: m2Score,
          milestone3: m3Score,
          milestone4: m4Score,
          milestone5: m5Score,
          milestone6: m6Score,
          milestone7: m7Score,
          milestone8: m8Score,
          milestone9: m9Score,
          milestone10: m10Score,
          totalScore: m1Score + m2Score + m3Score + m4Score + m5Score + m6Score + m7Score + m8Score + m9Score + m10Score,
          rank: 0,
        };

        teamsData.push(team);
        if (team.classroom !== "Not Assigned") {
          classroomSet.add(team.classroom);
        }
      });

      // Sort by total score and assign ranks
      teamsData.sort((a, b) => b.totalScore - a.totalScore);
      teamsData.forEach((team, index) => {
        team.rank = index + 1;
      });

      setTeams(teamsData);
      setFilteredTeams(teamsData);
      setClassrooms(Array.from(classroomSet).sort());
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let filtered = [...teams];

    // Filter by milestone
    if (filterMilestone !== "all") {
      const milestoneKey = `milestone${filterMilestone}` as keyof TeamScore;
      filtered.sort((a, b) => (b[milestoneKey] as number) - (a[milestoneKey] as number));
    }

    // Filter by classroom
    if (filterClassroom !== "all") {
      filtered = filtered.filter((team) => team.classroom === filterClassroom);
    }

    setFilteredTeams(filtered);
  }, [filterMilestone, filterClassroom, teams]);

  const isOverall = filterMilestone === "all" && filterClassroom === "all";
  const milestoneKeys = Array.from({ length: 10 }, (_, i) => `milestone${i + 1}` as keyof TeamScore);
  const selectClass =
    "w-full px-4 py-2.5 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]";
  const cardClass =
    "bg-white dark:bg-[#141414] border dark:border-2 border-gray-100 dark:border-[#202020]";
  const medal: Record<number, { bg: string; label: string }> = {
    1: { bg: "bg-[#fbbc04] text-black", label: "1st" },
    2: { bg: "bg-[#9aa0a6] text-black", label: "2nd" },
    3: { bg: "bg-[#cd7f32] text-white", label: "3rd" },
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black/5 dark:bg-[#101010]">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-black/10 dark:border-white/15 border-t-[#2563eb]"></div>
      </div>
    );
  }

  const podium = filteredTeams.length >= 3 && isOverall ? [filteredTeams[1], filteredTeams[0], filteredTeams[2]] : null;
  const stats = [
    { label: "Teams", value: teams.length },
    { label: "Classrooms", value: classrooms.length },
    { label: "Avg score", value: teams.length > 0 ? Math.round(teams.reduce((sum, t) => sum + t.totalScore, 0) / teams.length) : 0 },
    { label: "Top score", value: teams.length > 0 ? teams[0].totalScore : 0 },
  ];

  return (
    <div className="min-h-screen bg-black/5 dark:bg-[#101010] text-(--foreground) py-8 md:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <span className="inline-flex items-center gap-2 px-3 md:px-4 py-1.5 rounded-full border border-(--io-border) bg-white/50 dark:bg-[#121212]/50 backdrop-blur-sm text-xs md:text-sm font-medium text-gray-600 dark:text-white/50 mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34a853] animate-pulse" aria-hidden="true" />
            Live rankings
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight text-(--foreground)/90">
            <span className="text-black dark:text-white">Leaderboard</span>
          </h1>
          <p className="mt-2 text-base md:text-lg text-black/60 dark:text-white/60">
            Team rankings across all milestones, updated in real time.
          </p>
        </div>

        {/* Stats */}
        {isLeaderboardVisible && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
            {stats.map((st) => (
              <div key={st.label} className="p-3 md:p-4 bg-white dark:bg-[#141414] rounded-xl">
                <h4 className="font-bold text-lg md:text-2xl mb-0.5 text-black dark:text-white">{st.value}</h4>
                <p className="text-xs md:text-sm text-black/60 dark:text-white/60">{st.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className={`grid grid-cols-1 ${isLeaderboardVisible ? "sm:grid-cols-2" : ""} gap-3 md:gap-4 mb-6`}>
          {isLeaderboardVisible && (
            <label className="block">
              <span className="block text-xs font-semibold uppercase tracking-wider text-black/50 dark:text-white/50 mb-1.5">
                View by milestone
              </span>
              <select value={filterMilestone} onChange={(e) => setFilterMilestone(e.target.value)} className={selectClass}>
                <option value="all">All milestones (total score)</option>
                {milestoneKeys.map((_, i) => (
                  <option key={i} value={String(i + 1)}>Milestone {i + 1}</option>
                ))}
              </select>
            </label>
          )}
          <label className="block">
            <span className="block text-xs font-semibold uppercase tracking-wider text-black/50 dark:text-white/50 mb-1.5">
              Filter by classroom
            </span>
            <select value={filterClassroom} onChange={(e) => setFilterClassroom(e.target.value)} className={selectClass}>
              <option value="all">All classrooms</option>
              {classrooms.map((classroom) => (
                <option key={classroom} value={classroom}>{classroom}</option>
              ))}
            </select>
          </label>
        </div>

        {/* Podium */}
        {podium && (
          <div className="mb-6 grid grid-cols-3 gap-2 md:gap-4 items-end">
            {podium.map((team) => {
              const m = medal[team.rank];
              const first = team.rank === 1;
              return (
                <div
                  key={team.teamCode}
                  className={`${cardClass} rounded-3xl p-4 md:p-6 flex flex-col items-center text-center ${first ? "md:pb-10 md:pt-8 ring-1 ring-black/10 dark:ring-white/20" : ""}`}
                >
                  <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${m.bg}`}>{m.label}</span>
                  <h3 className={`mt-3 font-bold text-black dark:text-white leading-snug ${first ? "text-base md:text-2xl" : "text-sm md:text-lg"}`}>
                    {team.teamName}
                  </h3>
                  <p className="mt-0.5 text-xs md:text-sm text-black/50 dark:text-white/50">{team.classroom}</p>
                  <div className={`mt-3 font-bold text-black dark:text-white ${first ? "text-2xl md:text-4xl" : "text-xl md:text-3xl"}`}>
                    {team.totalScore}
                    <span className="ml-1 text-xs md:text-sm font-medium text-black/50 dark:text-white/50">pts</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Table */}
        <div className={`${cardClass} rounded-3xl overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-black/10 dark:border-white/10 text-xs font-semibold uppercase tracking-wider text-black/50 dark:text-white/50">
                  <th className="px-4 md:px-6 py-4 text-left">Rank</th>
                  <th className="px-4 md:px-6 py-4 text-left">Team</th>
                  <th className="px-4 md:px-6 py-4 text-left">Classroom</th>
                  {isLeaderboardVisible && milestoneKeys.map((_, i) => (
                    <th key={i} className="px-2 py-4 text-center">M{i + 1}</th>
                  ))}
                  <th className="px-4 md:px-6 py-4 text-center">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {filteredTeams.map((team) => {
                  const m = isOverall ? medal[team.rank] : undefined;
                  return (
                    <tr key={team.teamCode} className="hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors">
                      <td className="px-4 md:px-6 py-3">
                        <span
                          className={`inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-full text-sm font-bold ${
                            m ? m.bg : "text-black/70 dark:text-white/70"
                          }`}
                        >
                          {team.rank}
                        </span>
                      </td>
                      <td className="px-4 md:px-6 py-3">
                        <p className="font-bold text-black dark:text-white whitespace-nowrap">{team.teamName}</p>
                        <p className="text-xs text-black/50 dark:text-white/50">{team.teamCode}</p>
                      </td>
                      <td className="px-4 md:px-6 py-3 text-sm text-black/60 dark:text-white/60 whitespace-nowrap">
                        {team.classroom}
                      </td>
                      {isLeaderboardVisible && milestoneKeys.map((key) => {
                        const v = team[key] as number;
                        return (
                          <td
                            key={key}
                            className={`px-2 py-3 text-center text-sm ${
                              filterMilestone === String(milestoneKeys.indexOf(key) + 1)
                                ? "font-bold text-black dark:text-white"
                                : v
                                ? "text-black/70 dark:text-white/70"
                                : "text-black/25 dark:text-white/25"
                            }`}
                          >
                            {v}
                          </td>
                        );
                      })}
                      <td className="px-4 md:px-6 py-3 text-center">
                        <span className="inline-block px-3.5 py-1 rounded-full text-base font-bold bg-black text-white dark:bg-white dark:text-black">
                          {team.totalScore}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredTeams.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-black/60 dark:text-white/60">No teams found with the selected filters</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
