"use client";
import { getDoc, doc, query, collection, where, getDocs, documentId, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthContext } from "@/context/AuthContext";
import QRCode from "react-qr-code";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ContentCopy, PeopleOutline } from "@mui/icons-material";
import { useRouter } from "next/navigation";
import type { ProfileTeamMember as TeamMember } from "@/interfaces/profile";
import TeamManager from "@/components/team/TeamManager";

export default function Profile() {
  const user = useAuthContext();
  const router = useRouter();
  const [userData, setUserData] = useState<any>(undefined);
  const [teamData, setTeamData] = useState<any>(undefined);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [tabIndex, setTabIndex] = useState(0);

  // Problem statement states
  const [problemStatement, setProblemStatement] = useState("");
  const [solution, setSolution] = useState("");
  const [techStack, setTechStack] = useState("");
  const [saving, setSaving] = useState(false);
  const [isEditingProblem, setIsEditingProblem] = useState(false);
  const [hasProblemStatement, setHasProblemStatement] = useState(false);
  const [joinTeamCode, setJoinTeamCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [isEditingTeamName, setIsEditingTeamName] = useState(false);
  const [teamNameInput, setTeamNameInput] = useState("");
  const [updatingTeamName, setUpdatingTeamName] = useState(false);
  const [removingUid, setRemovingUid] = useState<string | null>(null);

  // Check if editing is allowed (until Jan 31st 2027, 11:59PM)
  const isEditingAllowed = new Date() < new Date('2027-01-31T11:59:00+05:30');

  const loadProfileData = async () => {
    if (user == null || user === undefined) {
      return;
    }
    const document = await getDoc(doc(db, "registrations", user.uid));
    const response = document.data();
    setUserData(response);

    // If user has a team code, fetch team data
    if (response?.teamCode) {
      const teamDoc = await getDoc(doc(db, "teams", response.teamCode));
      if (teamDoc.exists()) {
        const teamInfo = teamDoc.data();
        setTeamData(teamInfo);
        setTeamNameInput(teamInfo.teamName || "");

        // Load problem statement from team
        if (teamInfo.problemStatement) {
          setProblemStatement(teamInfo.problemStatement);
          setSolution(teamInfo.solution || "");
          setTechStack(teamInfo.techStack || "");
          setHasProblemStatement(true);
        }

        // Fetch all team members
        const membersData = await Promise.all(
          teamInfo.memberIds.map(async (uid: string) => {
            const memberDoc = await getDoc(doc(db, "registrations", uid));
            if (memberDoc.exists()) {
              const r = memberDoc.data();
              return {
                label: r.firstName,
                lastName: r.lastName,
                userId: memberDoc.id,
                image: r.displayPicture,
                profession: r.university === "Other" ? r.otherUniversity : r.university,
                email: r.email,
                gender: r.gender,
              } as TeamMember;
            }
            return null;
          })
        );
        setTeamMembers(membersData.filter((m) => m !== null) as TeamMember[]);
      }
    } else {
      setTeamData(undefined);
      setTeamMembers([]);
    }
  };

  useEffect(() => {
    loadProfileData();
  }, [user]);

  const handleJoinTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinTeamCode.trim();
    if (!code || !user?.uid) return;

    setJoining(true);
    try {
      const teamRef = doc(db, "teams", code);
      const teamSnap = await getDoc(teamRef);
      if (!teamSnap.exists()) {
        alert("Invalid team code. Please check and try again.");
        return;
      }

      const teamInfo = teamSnap.data();
      const memberIds: string[] = teamInfo.memberIds || [];
      if (memberIds.length >= 4) {
        alert("This team is already full (maximum 4 members).");
        return;
      }

      await updateDoc(teamRef, {
        memberIds: arrayUnion(user.uid),
      });
      await updateDoc(doc(db, "registrations", user.uid), {
        teamCode: code,
        role: "member",
      });

      setJoinTeamCode("");
      await loadProfileData();
      alert("Successfully joined the team!");
    } catch (error) {
      console.error("Error joining team:", error);
      alert("Failed to join team. Please try again.");
    } finally {
      setJoining(false);
    }
  };

  const handleUpdateTeamName = async (e: React.FormEvent) => {
    e.preventDefault();
    const newName = teamNameInput.trim();
    if (!newName || !userData?.teamCode || userData?.role !== "leader") return;

    setUpdatingTeamName(true);
    try {
      await updateDoc(doc(db, "teams", userData.teamCode), {
        teamName: newName,
      });
      setTeamData((prev: any) => (prev ? { ...prev, teamName: newName } : prev));
      setIsEditingTeamName(false);
    } catch (error) {
      console.error("Error updating team name:", error);
      alert("Failed to update team name. Please try again.");
    } finally {
      setUpdatingTeamName(false);
    }
  };

  const handleRemoveMember = async (memberUid: string) => {
    if (!userData?.teamCode || userData?.role !== "leader" || memberUid === user?.uid) return;

    setRemovingUid(memberUid);
    try {
      await updateDoc(doc(db, "teams", userData.teamCode), {
        memberIds: arrayRemove(memberUid),
      });
      await updateDoc(doc(db, "registrations", memberUid), {
        teamCode: "",
        role: "",
      });
      setTeamMembers((prev) => prev.filter((m) => m.userId !== memberUid));
    } catch (error) {
      console.error("Error removing member:", error);
      alert("Failed to remove member. Please try again.");
    } finally {
      setRemovingUid(null);
    }
  };

  const handleSaveProblemStatement = async () => {
    if (!user?.uid) return;

    // Only leader can edit
    if (userData?.role !== "leader") {
      alert("Only team leaders can edit the problem statement.");
      return;
    }

    setSaving(true);
    try {
      // Save to team document
      if (userData?.teamCode) {
        await updateDoc(doc(db, "teams", userData.teamCode), {
          problemStatement,
          solution,
          techStack,
        });
      }

      setHasProblemStatement(true);
      setIsEditingProblem(false);
      alert("Problem statement saved successfully!");
    } catch (error) {
      console.error("Error saving problem statement:", error);
      alert("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0a0a] py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* LEFT SIDE - Profile Info & QR Code */}
          <div className="flex flex-col items-center space-y-6">
            {user !== null && user.photoURL !== null && userData != undefined && (
              <>
                <div className="w-full flex flex-col items-center bg-gray-50 dark:bg-[#141414] rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                  <img
                    src={user.photoURL}
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 rounded-full"
                  />
                  <p className="text-xl mt-3 font-medium text-gray-900 dark:text-white">
                    {userData.firstName} {userData.lastName}
                  </p>
                  <p className="text-base text-gray-600 dark:text-gray-400">{userData.university}</p>
                  <p
                    className={`text-sm mt-1 ${userData.gender === "He/Him" ? "text-blue-500" : "text-pink-500"
                      }`}
                  >
                    {userData.gender}
                  </p>

                  {/* Team Referral Code Section for Team Leads */}

                </div>

                {/* QR Code Section */}
                <div className="w-full bg-gray-50 dark:bg-[#141414] rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                  <p className="text-lg font-medium text-gray-900 dark:text-white mb-4 text-center">Your QR Code</p>
                  <div className="flex justify-center">
                    <QRCode
                      size={256}
                      style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                      value={user?.uid ?? ""}
                      viewBox={`0 0 256 256`}
                    />
                  </div>
                </div>

                <Link href="?signout" className="w-full">
                  <div className="w-full text-center border-2 border-red-300 dark:border-red-500 rounded-xl text-red-500 px-4 py-3 font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                    Sign Out
                  </div>
                </Link>
              </>
            )}
          </div>

          {/* RIGHT SIDE - Problem Statement & Team View */}
          <div className="flex flex-col space-y-6">

            {/* Problem Statement Form */}
            <div className="bg-gray-50 dark:bg-[#141414] rounded-xl p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Problem Statement</h2>
                {hasProblemStatement && !isEditingProblem && isEditingAllowed && userData?.role === "leader" && (
                  <button
                    onClick={() => setIsEditingProblem(true)}
                    className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
                  >
                    Edit
                  </button>
                )}
              </div>

              {userData?.role === "leader" && (!hasProblemStatement || isEditingProblem) ? (
                // Edit Mode
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                      Problem Statement Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={problemStatement}
                      onChange={(e) => setProblemStatement(e.target.value)}
                      placeholder="Describe the problem you're solving"
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                      Solution Description
                    </label>
                    <textarea
                      value={solution}
                      onChange={(e) => setSolution(e.target.value)}
                      placeholder="Describe your solution (optional)"
                      rows={4}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                      Tech Stack
                    </label>
                    <input
                      type="text"
                      value={techStack}
                      onChange={(e) => setTechStack(e.target.value)}
                      placeholder="e.g., React, Node.js, Firebase (optional)"
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={handleSaveProblemStatement}
                      disabled={saving || !problemStatement}
                      className="flex-1 py-3 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                    >
                      {saving ? "Saving..." : "Save Problem Statement"}
                    </button>
                    {isEditingProblem && (
                      <button
                        onClick={() => setIsEditingProblem(false)}
                        className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  {!isEditingAllowed && (
                    <p className="text-sm text-amber-600 dark:text-amber-400 mt-2">
                      ⚠️ Editing is no longer allowed after January 31st, 2027
                    </p>
                  )}
                </div>
              ) : (
                // View Mode
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                      Problem Statement Description
                    </label>
                    <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">
                      {problemStatement || "Not set"}
                    </p>
                  </div>

                  {solution && (
                    <div>
                      <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                        Solution Description
                      </label>
                      <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">
                        {solution}
                      </p>
                    </div>
                  )}

                  {techStack && (
                    <div>
                      <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                        Tech Stack
                      </label>
                      <p className="text-sm text-gray-900 dark:text-white">
                        {techStack}
                      </p>
                    </div>
                  )}

                  {!isEditingAllowed && (
                    <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                      <p className="text-sm text-amber-800 dark:text-amber-200">
                        ℹ️ Problem statement editing closed on January 31st, 2027
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Join Team Section - Removed, team assignment is now handled by admin */}
            {/* Team View Section */}
            {userData?.teamCode && teamData && (
              <div className="bg-gray-50 dark:bg-[#141414] rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Your Team</h2>
                    {isEditingTeamName ? (
                      <form onSubmit={handleUpdateTeamName} className="flex items-center gap-2 mt-1">
                        <input
                          type="text"
                          value={teamNameInput}
                          onChange={(e) => setTeamNameInput(e.target.value)}
                          className="px-2.5 py-1 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-white"
                          required
                        />
                        <button
                          type="submit"
                          disabled={updatingTeamName}
                          className="px-3 py-1 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                        >
                          {updatingTeamName ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingTeamName(false);
                            setTeamNameInput(teamData.teamName || "");
                          }}
                          className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-2">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {teamData.teamName} (Code: {teamData.teamCode})
                        </p>
                        {userData?.role === "leader" && (
                          <button
                            type="button"
                            onClick={() => setIsEditingTeamName(true)}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            Edit Name
                          </button>
                        )}
                      </div>
                    )}
                    {teamData.allottedClassroom && (
                      <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mt-1">
                        📍 Classroom: {teamData.allottedClassroom}
                      </p>
                    )}
                  </div>
                  <PeopleOutline className="text-gray-400" fontSize="large" />
                </div>

                <div className="space-y-3">
                  {teamMembers.map((member, index) => (
                    <div
                      key={member.userId}
                      className="p-4 bg-white dark:bg-[#0a0a0a] rounded-lg border border-gray-200 dark:border-gray-700"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={member.image}
                          className="w-12 h-12 rounded-full"
                          alt={member.label}
                        />
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 dark:text-white">
                            {member.label} {member.lastName}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{member.profession}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">{member.email}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <span
                            className={`text-xs px-2 py-1 rounded ${member.gender === "He/Him"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                              : "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400"
                              }`}
                          >
                            {member.gender}
                          </span>
                          {userData?.role === "leader" && member.userId !== user?.uid && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(member.userId)}
                              disabled={removingUid === member.userId}
                              className="text-xs text-red-600 dark:text-red-400 hover:underline disabled:opacity-50 cursor-pointer"
                            >
                              {removingUid === member.userId ? "Removing..." : "Remove"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleJoinTeam} className="flex flex-col sm:flex-row gap-3 mt-4">
                  <input
                    type="text"
                    value={joinTeamCode}
                    onChange={(e) => setJoinTeamCode(e.target.value)}
                    placeholder="Enter Team Code"
                    required
                    className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-white text-sm"
                  />
                  <button
                    type="submit"
                    disabled={joining}
                    className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                  >
                    {joining ? "Joining..." : "Join Team"}
                  </button>
                </form>
              </div>
            )}

            {/* No Team Message */}
            {!userData?.teamCode && (
              <div className="bg-gray-50 dark:bg-[#141414] rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Team Status</h2>
                <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg mb-4">
                  <p className="text-center font-medium text-amber-800 dark:text-amber-200">
                    ℹ️ You are not assigned to a team yet. Contact admin for team assignment.
                  </p>
                </div>
                <form onSubmit={handleJoinTeam} className="flex flex-col sm:flex-row gap-3 mt-4">
                  <input
                    type="text"
                    value={joinTeamCode}
                    onChange={(e) => setJoinTeamCode(e.target.value)}
                    placeholder="Enter Team Code"
                    required
                    className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-white text-sm"
                  />
                  <button
                    type="submit"
                    disabled={joining}
                    className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                  >
                    {joining ? "Joining..." : "Join Team"}
                  </button>
                </form>
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}
