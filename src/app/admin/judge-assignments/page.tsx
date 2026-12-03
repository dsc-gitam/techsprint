"use client";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { useAuthContext } from "@/context/AuthContext";
import {
  getDoc,
  doc,
  collection,
  getDocs,
  updateDoc,
  query,
  where,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { useRouter } from "next/navigation";
import { Gavel, PersonAdd, Close, CheckCircle } from "@mui/icons-material";
import type { Judge, JudgeTeam as Team } from "@/interfaces/admin";

export default function JudgeAssignments() {
  const user = useAuthContext();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [judges, setJudges] = useState<Judge[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedJudge, setSelectedJudge] = useState<string>("");
  const [selectedTeam, setSelectedTeam] = useState<string>("");

  useEffect(() => {
    if (user === null) {
      alert("Please login to access this page");
      router.push("/");
      return;
    }

    getDoc(doc(db, "registrations", user.uid)).then(async (document) => {
      const response = document.data();
      if (response?.role !== "admin") {
        alert("Access denied. Admin privileges required.");
        router.push("/");
      } else {
        await fetchData();
        setLoading(false);
      }
    });
  }, [user, router]);

  const fetchData = async () => {
    // Fetch all judges
    const judgesQuery = query(
      collection(db, "registrations"),
      where("role", "==", "judge")
    );
    const judgesSnapshot = await getDocs(judgesQuery);
    const judgesData: Judge[] = [];
    judgesSnapshot.forEach((doc) => {
      const data = doc.data();
      judgesData.push({
        uid: doc.id,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        assignedTeams: data.assignedTeams || [],
      });
    });
    setJudges(judgesData);

    // Fetch all teams
    const teamsSnapshot = await getDocs(collection(db, "teams"));
    const teamsData: Team[] = [];
    teamsSnapshot.forEach((doc) => {
      const data = doc.data();
      teamsData.push({
        teamCode: doc.id,
        teamName: data.teamName,
        assignedJudges: data.assignedJudges || [],
      });
    });
    setTeams(teamsData);
  };

  const assignTeamToJudge = async () => {
    if (!selectedJudge || !selectedTeam) {
      alert("Please select both judge and team");
      return;
    }

    try {
      // Add team to judge's assignedTeams
      await updateDoc(doc(db, "registrations", selectedJudge), {
        assignedTeams: arrayUnion(selectedTeam),
      });

      // Add judge to team's assignedJudges
      await updateDoc(doc(db, "teams", selectedTeam), {
        assignedJudges: arrayUnion(selectedJudge),
      });

      alert("✅ Team assigned to judge successfully!");
      await fetchData();
      setSelectedJudge("");
      setSelectedTeam("");
    } catch (error) {
      console.error("Error assigning team:", error);
      alert("Failed to assign team. Please try again.");
    }
  };

  const removeTeamFromJudge = async (judgeUid: string, teamCode: string) => {
    try {
      // Remove team from judge's assignedTeams
      await updateDoc(doc(db, "registrations", judgeUid), {
        assignedTeams: arrayRemove(teamCode),
      });

      // Remove judge from team's assignedJudges
      await updateDoc(doc(db, "teams", teamCode), {
        assignedJudges: arrayRemove(judgeUid),
      });

      alert("✅ Assignment removed successfully!");
      await fetchData();
    } catch (error) {
      console.error("Error removing assignment:", error);
      alert("Failed to remove assignment. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black/5 dark:bg-[#101010]">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-black/10 dark:border-white/15 border-t-[#2563eb]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black/5 dark:bg-[#101010] py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Gavel className="text-[#2563eb]" fontSize="large" />
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight text-black dark:text-white">
              Judge Team Assignments
            </h1>
          </div>
          <p className="text-black/60 dark:text-white/60">
            Assign teams to judges for milestone evaluation
          </p>
        </div>

        {/* Assignment Form */}
        <div className="bg-white dark:bg-[#141414] rounded-3xl p-6 md:p-8 border border-gray-100 dark:border-[#202020] mb-8">
          <h2 className="text-xl font-bold text-black dark:text-white mb-4">
            Create New Assignment
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-black/70 dark:text-white/70 mb-2">
                Select Judge
              </label>
              <select
                value={selectedJudge}
                onChange={(e) => setSelectedJudge(e.target.value)}
                className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white"
              >
                <option value="">-- Select Judge --</option>
                {judges.map((judge) => (
                  <option key={judge.uid} value={judge.uid}>
                    {judge.firstName} {judge.lastName} ({judge.assignedTeams.length} teams)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-black/70 dark:text-white/70 mb-2">
                Select Team
              </label>
              <select
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value)}
                className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white"
              >
                <option value="">-- Select Team --</option>
                {teams.map((team) => (
                  <option key={team.teamCode} value={team.teamCode}>
                    {team.teamName} ({team.assignedJudges.length} judges)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={assignTeamToJudge}
                className="w-full bg-[#2563eb] text-white py-2 px-4 rounded-full hover:shadow-lg transition-colors flex items-center justify-center gap-2 font-medium"
              >
                <PersonAdd />
                Assign
              </button>
            </div>
          </div>
        </div>

        {/* Judges List */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-black dark:text-white">
            Judge Assignments ({judges.length} judges)
          </h2>
          
          {judges.length === 0 && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-6 text-center">
              <p className="text-yellow-800 dark:text-yellow-300 font-medium mb-2">
                No judges found
              </p>
              <p className="text-yellow-700 dark:text-yellow-400 text-sm">
                To create judges, go to registrations and set role: "judge"
              </p>
            </div>
          )}

          {judges.map((judge) => (
            <div
              key={judge.uid}
              className="bg-white dark:bg-[#141414] rounded-3xl p-6 md:p-8 border border-gray-100 dark:border-[#202020]"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-black dark:text-white">
                    {judge.firstName} {judge.lastName}
                  </h3>
                  <p className="text-sm text-black/60 dark:text-white/60">{judge.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-[#2563eb] dark:text-blue-400">
                    {judge.assignedTeams.length}
                  </p>
                  <p className="text-xs text-black/60 dark:text-white/60">Teams Assigned</p>
                </div>
              </div>

              {judge.assignedTeams.length === 0 ? (
                <p className="text-black/50 dark:text-white/60 text-sm italic">
                  No teams assigned yet
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {judge.assignedTeams.map((teamCode) => {
                    const team = teams.find((t) => t.teamCode === teamCode);
                    return (
                      <div
                        key={teamCode}
                        className="bg-white dark:bg-[#1b1b1b] rounded-xl p-3 border border-gray-100 dark:border-[#202020] flex items-center justify-between"
                      >
                        <div>
                          <p className="font-medium text-black dark:text-white">
                            {team?.teamName || teamCode}
                          </p>
                          <p className="text-xs text-black/50 dark:text-white/60">
                            Code: {teamCode}
                          </p>
                        </div>
                        <button
                          onClick={() => removeTeamFromJudge(judge.uid, teamCode)}
                          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"
                          title="Remove assignment"
                        >
                          <Close fontSize="small" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Teams Overview */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-black dark:text-white mb-4">
            Teams Overview ({teams.length} teams)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((team) => (
              <div
                key={team.teamCode}
                className="bg-white dark:bg-[#141414] rounded-xl p-4 border border-gray-100 dark:border-[#202020]"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-bold text-black dark:text-white">
                      {team.teamName}
                    </h3>
                    <p className="text-xs text-black/50 dark:text-white/60">
                      {team.teamCode}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-[#2563eb] dark:text-blue-400">
                      {team.assignedJudges.length}
                    </p>
                    <p className="text-xs text-black/60 dark:text-white/60">Judges</p>
                  </div>
                </div>
                {team.assignedJudges.length === 0 ? (
                  <p className="text-xs text-black/50 dark:text-white/60 italic">
                    No judges assigned
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {team.assignedJudges.map((judgeUid) => {
                      const judge = judges.find((j) => j.uid === judgeUid);
                      return (
                        <span
                          key={judgeUid}
                          className="text-xs bg-black/5 dark:bg-[#1b1b1b] text-black/70 dark:text-white/70 px-2 py-1 rounded-full"
                        >
                          {judge?.firstName || "Unknown"}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
