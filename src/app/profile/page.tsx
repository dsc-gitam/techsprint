"use client";
import { getDoc, doc, query, collection, where, getDocs, documentId, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuthContext } from "@/context/AuthContext";
import QRCode from "react-qr-code";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ContentCopy, PeopleOutline } from "@mui/icons-material";
import { useRouter } from "next/navigation";
import GetUserProgress from "@/utils/getUserProgress";
import Progress from "@/utils/progress";
import { isEditingAllowed as checkEditingAllowed } from "@/lib/registration";
import type { ProfileTeamMember as TeamMember } from "@/interfaces/profile";
import TeamManager from "@/components/team/TeamManager";

export default function Profile() {
  const user = useAuthContext();
  const router = useRouter();
  const [userData, setUserData] = useState<any>(undefined);
  const [teamData, setTeamData] = useState<any>(undefined);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [userProgress, setUserProgress] = useState<Progress | null>(null);
  const [showQRDialog, setShowQRDialog] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const [popUp, setPopUp] = useState(false);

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

  // Check if editing is allowed based on NEXT_PUBLIC_EDIT_DEADLINE
  const isEditingAllowed = checkEditingAllowed();

  const [timeLeftForShortlist, setTimeLeftForShortlist] = useState<string>("00:00:00");

  const countdownForShortlist = () => {
    const deadline = new Date(process.env.NEXT_PUBLIC_SHORTLIST_DEADLINE as string).getTime();
    const now = new Date().getTime();
    const distance = deadline - now;
    if (distance < 0) {
      setTimeLeftForShortlist("00:00:00");
      return;
    }
    const hours = Math.floor((distance / (1000 * 60 * 60)));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);
    setTimeLeftForShortlist(`${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
  };

  useEffect(() => {
    countdownForShortlist();
    const interval = setInterval(countdownForShortlist, 1000);
    return () => clearInterval(interval);
  }, []);

  const loadProfileData = async () => {
    if (user == null || user === undefined) {
      return;
    }
    const document = await getDoc(doc(db, "registrations", user.uid));
    const response = document.data();
    setUserData(response);
    const progress = await GetUserProgress(user.uid);
    setUserProgress(progress);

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

  const handleLeaveTeam = async () => {
    if (!user?.uid || !userData?.teamCode) return;

    if (userData?.role === "leader") {
      alert("Team leaders cannot leave the team.");
      return;
    }

    setJoining(true);
    try {
      await updateDoc(doc(db, "teams", userData.teamCode), {
        memberIds: arrayRemove(user.uid),
        participants: arrayRemove(user.uid),
      });
      await updateDoc(doc(db, "registrations", user.uid), {
        teamCode: "",
        role: "",
      });
      await loadProfileData();
    } catch (error) {
      console.error("Error leaving team:", error);
      alert("Failed to leave team. Please try again.");
    } finally {
      setJoining(false);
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
    <div className="min-h-screen bg-black/5 dark:bg-[#101010] text-(--foreground) py-8 md:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight mb-6 md:mb-8 text-(--foreground)/90">
          Your <span className="text-black dark:text-white">profile</span>
        </h1>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* LEFT SIDE - Profile Info & QR Code */}
          <div className="flex flex-col items-center space-y-6">
            {user !== null && user.photoURL !== null && userData != undefined && (
              <>
                <div className="w-full flex flex-col items-center bg-white dark:bg-[#141414] rounded-3xl p-6 md:p-8 border dark:border-2 border-gray-100 dark:border-[#202020]">
                  <img
                    src={user.photoURL}
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 rounded-full ring-1 ring-black/10 dark:ring-white/15 object-cover"
                  />
                  <p className="text-xl mt-3 font-bold text-black dark:text-white">
                    {userData.firstName} {userData.lastName}
                  </p>
                  <p className="text-base text-black/60 dark:text-white/60">{userData.university}</p>
                  <p
                    className="mt-2 inline-block px-3 md:px-4 py-1 text-sm text-black/50 dark:text-white/50 border-black/50 dark:border-white/50 border bg-white/50 dark:bg-[#121212]/50 backdrop-blur-sm font-medium rounded-full"
                  >
                    {userData.gender}
                  </p>

                  {/* Team Referral Code Section for Team Leads */}

                </div>

                {/* QR Code / Shortlist Status Section */}
                {userProgress === Progress.shortlistPending ? (
                  <div className="w-full bg-white dark:bg-[#141414] rounded-3xl p-6 md:p-8 border dark:border-2 border-gray-100 dark:border-[#202020] text-center">
                    <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 mb-1">
                      {timeLeftForShortlist.split(":")[0]}<span className="font-medium text-2xl text-foreground ml-0.5">H</span> : {timeLeftForShortlist.split(":")[1]}<span className="font-medium text-2xl text-foreground ml-0.5">M</span> : {timeLeftForShortlist.split(":")[2]}<span className="font-medium text-2xl text-foreground ml-0.5">S</span>
                    </p>

                    <p className="text-lg font-bold text-amber-600 dark:text-amber-400 mb-1">
                      Shortlist in progress
                    </p>
                    <p className="text-sm text-black/60 dark:text-white/60">
                      Reviewing application. You can still view or edit your team while your application is under review.
                    </p>
                  </div>
                ) : userProgress === Progress.notShortlisted ? (
                  <div className="w-full bg-white dark:bg-[#141414] rounded-3xl p-6 md:p-8 border dark:border-2 border-gray-100 dark:border-[#202020] text-center">
                    <p className="text-lg font-bold text-red-600 dark:text-red-400 mb-1">
                      Application Not Shortlisted
                    </p>
                    <p className="text-sm text-black/60 dark:text-white/60">
                      Unfortunately your team was not shortlisted this time. Thank you for applying — please try again next year!
                    </p>
                  </div>
                ) : userProgress === Progress.paymentPending ? (
                  <div className="w-full bg-white dark:bg-[#141414] rounded-3xl overflow-clip border dark:border-2 border-gray-100 dark:border-[#202020] text-center">
                    <div className="h-54 w-full bg-neutral-300 flex justify-end items-end pr-8">
                      <img className="h-48" src="https://paartha.theananta.in/home/char_2_course.webp" />
                    </div>
                    <div className="p-6 md:p-8">
                      <p className="text-xl font-bold text-amber-600 dark:text-amber-400 mb-1">
                        Congratulations!!
                      </p>
                      <p className="text-sm text-black/60 dark:text-white/60">
                        Your team has been shortlisted to compete in the grand finale!<br />Complete the payment to confirm your spot.
                      </p>
                      <button onClick={
                        () => {
                          setPopUp(true);
                        }
                      } className="mt-4 px-4 py-2 cursor-pointer rounded-full bg-amber-600 text-white font-bold">
                        Pay Now
                      </button>
                    </div>
                  </div>
                ) : userProgress === Progress.notYetTeamMember || userProgress === Progress.noApplication ? <div></div> : (
                  <button
                    type="button"
                    onClick={() => setShowQRDialog(true)}
                    className="w-full py-3 px-6 rounded-full bg-[#2563eb] text-white font-medium hover:shadow-lg transition-all cursor-pointer"
                  >
                    Show QR
                  </button>
                )}

                <Link
                  href="?signout"
                  className="group w-full flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-white dark:bg-[#141414] border border-black/10 dark:border-white/15 text-black/70 dark:text-white/70 font-medium transition-colors hover:border-red-500/40 hover:bg-red-500/5 hover:text-red-600 dark:hover:text-red-400 focus-visible:outline-2 focus-visible:outline-red-500"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="M16 17l5-5-5-5" />
                    <path d="M21 12H9" />
                  </svg>
                  Sign out
                </Link>
              </>
            )}
          </div>

          {/* RIGHT SIDE - Problem Statement & Team View */}
          <div className="flex flex-col space-y-6">

            {/* Problem Statement Form */}
            <div className="bg-white dark:bg-[#141414] rounded-3xl p-6 md:p-8 border dark:border-2 border-gray-100 dark:border-[#202020]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl md:text-2xl font-bold text-black dark:text-white">Problem Statement</h2>
                {hasProblemStatement && !isEditingProblem && isEditingAllowed && userData?.role === "leader" && (
                  <button
                    onClick={() => setIsEditingProblem(true)}
                    className="px-5 py-2 text-sm bg-[#2563eb] text-white rounded-full font-medium hover:shadow-lg hover:scale-105 transition-all duration-300"
                  >
                    Edit
                  </button>
                )}
              </div>

              {userData?.role === "leader" && (!hasProblemStatement || isEditingProblem) ? (
                // Edit Mode
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-black dark:text-white mb-2">
                      Problem Statement Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={problemStatement}
                      onChange={(e) => setProblemStatement(e.target.value)}
                      placeholder="Describe the problem you're solving"
                      rows={3}
                      className="w-full px-4 py-2.5 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white placeholder:text-black/40 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#2563eb] resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-black dark:text-white mb-2">
                      Solution Description
                    </label>
                    <textarea
                      value={solution}
                      onChange={(e) => setSolution(e.target.value)}
                      placeholder="Describe your solution (optional)"
                      rows={4}
                      className="w-full px-4 py-2.5 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white placeholder:text-black/40 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#2563eb] resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-black dark:text-white mb-2">
                      Tech Stack
                    </label>
                    <input
                      type="text"
                      value={techStack}
                      onChange={(e) => setTechStack(e.target.value)}
                      placeholder="e.g., React, Node.js, Firebase (optional)"
                      className="w-full px-4 py-2.5 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white placeholder:text-black/40 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={handleSaveProblemStatement}
                      disabled={saving || !problemStatement}
                      className="flex-1 py-3 bg-[#2563eb] text-white dark:disabled:text-white/50 rounded-full font-medium hover:shadow-lg disabled:bg-neutral-400 disabled:dark:bg-neutral-700 disabled:hover:shadow-none disabled:cursor-not-allowed transition-all duration-300"
                    >
                      {saving ? "Saving..." : "Save Problem Statement"}
                    </button>
                    {isEditingProblem && (
                      <button
                        onClick={() => setIsEditingProblem(false)}
                        className="px-6 py-3 bg-(--background) text-(--foreground) border border-(--io-border) rounded-full font-medium hover:bg-gray-50 dark:hover:bg-[#1b1b1b] transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  {!isEditingAllowed && (
                    <p className="text-sm text-amber-600 dark:text-amber-400 mt-2">
                      Editing is no longer allowed after January 31st, 2027
                    </p>
                  )}
                </div>
              ) : (
                // View Mode
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-black/50 dark:text-white/50 mb-1">
                      Problem Statement Description
                    </label>
                    <p className="text-sm md:text-base text-black/70 dark:text-white/70 whitespace-pre-wrap">
                      {problemStatement || "Not set"}
                    </p>
                  </div>

                  {solution && (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-black/50 dark:text-white/50 mb-1">
                        Solution Description
                      </label>
                      <p className="text-sm md:text-base text-black/70 dark:text-white/70 whitespace-pre-wrap">
                        {solution}
                      </p>
                    </div>
                  )}

                  {techStack && (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-black/50 dark:text-white/50 mb-1">
                        Tech Stack
                      </label>
                      <p className="text-sm md:text-base text-black/70 dark:text-white/70">
                        {techStack}
                      </p>
                    </div>
                  )}

                  {!isEditingAllowed && (
                    <div className="mt-4 p-3 bg-black/5 dark:bg-[#1b1b1b] rounded-xl">
                      <p className="text-sm text-black/60 dark:text-white/60">
                        Problem statement editing closed on January 31st, 2027
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Join Team Section - Removed, team assignment is now handled by admin */}
            {/* Team View Section */}
            {userData?.teamCode && teamData && (
              <div className="bg-white dark:bg-[#141414] rounded-3xl p-6 md:p-8 border dark:border-2 border-gray-100 dark:border-[#202020]">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex-1">
                    <h2 className="text-xl md:text-2xl font-bold text-black dark:text-white">Your Team</h2>
                    {isEditingTeamName ? (
                      <form onSubmit={handleUpdateTeamName} className="flex items-center gap-2 mt-6">
                        <input
                          type="text"
                          value={teamNameInput}
                          onChange={(e) => setTeamNameInput(e.target.value)}
                          className="px-3 py-1.5 text-sm rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563eb] p-3.5!"
                          required
                        />
                        <button
                          type="submit"
                          disabled={updatingTeamName}
                          className="px-4 py-1.5 text-xs font-medium rounded-full bg-[#2563eb] text-white hover:shadow-lg disabled:opacity-50 cursor-pointer"
                        >
                          {updatingTeamName ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingTeamName(false);
                            setTeamNameInput(teamData.teamName || "");
                          }}
                          className="px-2 py-1 text-xs text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-2">
                        <p className="text-sm text-black/60 dark:text-white/60">
                          {teamData.teamName} (Code: {teamData.teamCode})
                        </p>
                        {isEditingAllowed && userProgress !== Progress.notShortlisted && userData?.role === "leader" && (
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
                        Classroom: {teamData.allottedClassroom}
                      </p>
                    )}
                  </div>
                  <PeopleOutline className="text-black/30 dark:text-white/30" fontSize="large" />
                </div>

                <div className="space-y-3">
                  {teamMembers.map((member, index) => (
                    <div
                      key={member.userId}
                      className="p-3 md:p-4 bg-black/5 dark:bg-[#1b1b1b] rounded-xl"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={member.image}
                          className="w-12 h-12 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15"
                          alt={member.label}
                        />
                        <div className="flex-1">
                          <p className="font-bold text-black dark:text-white">
                            {member.label} {member.lastName}
                          </p>
                          <p className="text-sm text-black/60 dark:text-white/60">{member.profession}</p>
                          <p className="text-xs text-black/50 dark:text-white/50 mt-1">{member.email}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <span
                            className="text-xs px-2.5 py-0.5 rounded-full border border-black/10 dark:border-white/15 text-black/60 dark:text-white/60"
                          >
                            {member.gender}
                          </span>
                          {isEditingAllowed && userProgress !== Progress.notShortlisted && userData?.role === "leader" && member.userId !== user?.uid && (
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

                {isEditingAllowed && userProgress !== Progress.notShortlisted && (
                  <button
                    onClick={handleLeaveTeam}
                    className="mt-4 px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-medium hover:shadow-lg disabled:opacity-50 cursor-pointer transition-all duration-300"
                  >
                    {joining ? "Leaving..." : "Leave Team"}
                  </button>
                )}
              </div>
            )}

            {/* No Team Message */}
            {!userData?.teamCode && isEditingAllowed && (
              <div className="bg-white dark:bg-[#141414] rounded-3xl p-6 md:p-8 border dark:border-2 border-gray-100 dark:border-[#202020]">
                <h2 className="text-xl md:text-2xl font-bold text-black dark:text-white mb-4">Join a team</h2>

                <form onSubmit={handleJoinTeam} className="flex flex-col sm:flex-row gap-3 mt-4">
                  <input
                    type="text"
                    value={joinTeamCode}
                    onChange={(e) => setJoinTeamCode(e.target.value)}
                    placeholder="Enter Team Code"
                    required
                    className="flex-1 px-4 py-2.5 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-black dark:text-white placeholder:text-black/40 dark:placeholder:text-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                  />
                  <button
                    type="submit"
                    disabled={joining}
                    className="px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-medium hover:shadow-lg disabled:opacity-50 cursor-pointer transition-all duration-300"
                  >
                    {joining ? "Joining..." : "Join Team"}
                  </button>
                </form>
              </div>
            )}

          </div>

        </div>
      </div>
      {popUp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setPopUp(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#141414] border border-gray-200 dark:border-gray-700 p-6 md:p-8 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPopUp(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 p-1.5 rounded-full text-black/50 dark:text-white/50 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              ✕
            </button>
            <h2 className="text-2xl font-medium dark:text-white">
              Confirm your payment
            </h2>
            <p className="mt-4 max-w-120 mx-auto dark:text-gray-300">
              Your idea has stood out among 2000+ applications! We're amazed by your enthusiasm!<br /><br /><b>Here's what your Rs. 300 ticket will unlock for you:</b>
            </p>
            <ul className="text-start list-disc list-inside my-4 dark:text-gray-300">
              <li>Access to the ~24 hour hackathon</li>
              <li>Chance to win upto 10K cash prize pool</li>
              <li>2 rounds of yummy food</li>
              <li>Swags and goodies</li>
              <li>Networking with industry experts</li>
              <li>Certificate of participation</li>
            </ul>
            <button
              onClick={async () => {
                console.log(user);
                console.log(userData);
                console.log(auth.currentUser);
                const createOrderId = async () => {
                  try {
                    console.log(user?.uid);
                    const response = await fetch(
                      "https://us-central1-techsprint-gitam.cloudfunctions.net/createOrder",
                      {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                          userId: user?.uid,
                          amount: 30000,
                        }),
                      }
                    );

                    if (!response.ok) {
                      throw new Error("Network response was not ok");
                    }
                    const data = await response.json();
                    console.log(data);
                    return data["id"];
                  } catch (error) {
                    console.error(
                      "There was a problem with your fetch operation:",
                      error
                    );
                  }
                };
                try {
                  const createOrderIdValue = await createOrderId();
                  console.log(createOrderIdValue);
                  const options = {
                    key: "rzp_live_SbkqFEvYj1Q9wH",
                    amount: 30000,
                    currency: "INR",
                    name: "TechSprint 2027 Visakhapatnam",
                    description: "Your ticket receipt for TechSprint 2027 Visakhapatnam",
                    order_id: createOrderIdValue,
                    handler: function (response: any) {
                      router.push("/processing-ticket");
                    },
                    prefill: {
                      name: auth.currentUser?.displayName,
                      email: auth.currentUser?.email,
                      contact: userData?.phoneNumber
                    },
                    theme: {
                      color: "#3399cc",
                    },
                    retry: {
                      enabled: false,
                    },
                    timeout: 300,
                  };
                  if (typeof window !== undefined) {
                    const paymentObject = new (window as any).Razorpay(
                      options
                    );
                    paymentObject.on(
                      "payment.failed",
                      function (response: any) {
                        router.push("/processing-ticket");
                        paymentObject.close();
                      }
                    );
                    paymentObject.open();
                  }
                } catch (error) {
                  console.log(error);
                }
              }}
              style={{ fontFamily: "'Funnel Display', sans-serif" }}
              className="font-bold border-[1.5px] px-8 py-2 rounded-full border-gray-500 dark:border-gray-700 bg-blue-600 dark:bg-blue-700 text-white hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-300 dark:disabled:text-gray-600 disabled:border-0"
            >
              Pay ₹300
            </button>
          </div>
        </div>
      )}

      {/* QR Code Dialog */}
      {showQRDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setShowQRDialog(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#252525] p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowQRDialog(false)}
              aria-label="Close QR dialog"
              className="absolute top-4 right-4 p-1.5 rounded-full text-black/50 dark:text-white/50 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              ✕
            </button>
            <p className="text-lg font-bold text-black dark:text-white mb-4 text-center">
              Your QR Code
            </p>
            <div className="flex justify-center bg-white p-4 rounded-2xl">
              <QRCode
                size={220}
                style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                value={user?.uid ?? ""}
                viewBox="0 0 256 256"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
