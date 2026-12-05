"use client";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { useAuthContext } from "@/context/AuthContext";
import {
  getDoc,
  doc,
  collection,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  serverTimestamp,
  arrayRemove,
} from "firebase/firestore";
import { useRouter } from "next/navigation";
import { PeopleOutline, QrCode2, CheckCircle, Close, EditOutlined, DeleteOutline } from "@mui/icons-material";
import Image from "next/image";
import classrooms from "@/data/classrooms.json";
import { arrayUnion } from "firebase/firestore";
import type { AdminTeam as Team, Participant } from "@/interfaces/admin";

export default function AdminTeams() {
  const user = useAuthContext();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [allRegistrations, setAllRegistrations] = useState<Participant[]>([]);
  const [classroomList, setClassroomList] = useState<{ id: string; name: string; building?: string; capacity?: number }[]>(classrooms);
  const [newClassroomName, setNewClassroomName] = useState("");
  const [editingClassroomId, setEditingClassroomId] = useState<string | null>(null);
  const [editingClassroomName, setEditingClassroomName] = useState("");
  const [editingMember, setEditingMember] = useState<Participant | null>(null);
  const [savingMember, setSavingMember] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [teamName, setTeamName] = useState("");
  const [teamLeader, setTeamLeader] = useState("");
  const [allottedClassroom, setAllottedClassroom] = useState("");
  const [creating, setCreating] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [selectedForPayment, setSelectedForPayment] = useState<string | null>(null);
  const [showCreateParticipant, setShowCreateParticipant] = useState(false);
  const [newParticipant, setNewParticipant] = useState({
    uid: "",
    firstName: "",
    lastName: "",
    email: "",
    gender: "He/Him",
    university: "GITAM Visakhapatnam",
    displayPicture: "https://ui-avatars.com/api/?name=User",
    payment_status: "pending",
    teamCode: "" as string,
    isLeader: false,
  });

  useEffect(() => {
    if (user === null) {
      alert("Please login to access admin panel");
      router.push("/");
      return;
    }

    getDoc(doc(db, "registrations", user.uid)).then(async (document) => {
      const response = document.data();
      if (response?.role === "admin" || response?.role === "staff") {
        setIsAdmin(true);
        // Fetch all participants without team
        const registrationsRef = collection(db, "registrations");
        const snapshot = await getDocs(registrationsRef);
        const participantsList: Participant[] = [];
        const allRegsList: Participant[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          const item: Participant = {
            uid: doc.id,
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            university: data.university === "Other" ? data.otherUniversity : data.university,
            gender: data.gender,
            displayPicture: data.displayPicture,
            payment_status: data.payment_status || "pending",
          };
          allRegsList.push(item);
          if (!data.teamCode) {
            participantsList.push(item);
          }
        });
        setParticipants(participantsList);
        setAllRegistrations(allRegsList);

        // Fetch all teams
        const teamsSnapshot = await getDocs(collection(db, "teams"));
        const teamsList: Team[] = [];
        teamsSnapshot.forEach((doc) => {
          const data = doc.data();
          teamsList.push({
            teamCode: doc.id,
            teamName: data.teamName,
            leaderId: data.leaderId,
            memberIds: data.memberIds || [],
          });
        });
        setTeams(teamsList);

        setLoading(false);
      } else {
        alert("Access denied. Admin privileges required.");
        router.push("/");
      }
    });
  }, [user, router]);

  const generateTeamCode = () => {
    return 'TEAM' + Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const handleCreateTeam = async () => {
    if (!teamName || selectedParticipants.length === 0 || !teamLeader) {
      alert("Please provide team name, select participants, and assign a team leader.");
      return;
    }

    if (!selectedParticipants.includes(teamLeader)) {
      alert("Team leader must be one of the selected participants.");
      return;
    }

    setCreating(true);
    try {
      const teamCode = generateTeamCode();

      // Create team document
      await setDoc(doc(db, "teams", teamCode), {
        teamCode,
        teamName,
        leaderId: teamLeader,
        memberIds: selectedParticipants,
        allottedClassroom: allottedClassroom || "",
        problemStatement: "",
        solution: "",
        techStack: "",
        createdAt: serverTimestamp(),
      });

      // Update all participants
      for (const uid of selectedParticipants) {
        await updateDoc(doc(db, "registrations", uid), {
          teamCode,
          role: uid === teamLeader ? "leader" : "participant",
          updatedAt: serverTimestamp(),
        });
      }

      alert(`Team "${teamName}" created successfully with code: ${teamCode}`);

      // Reset form
      setTeamName("");
      setSelectedParticipants([]);
      setTeamLeader("");
      setAllottedClassroom("");

      // Refresh participants list
      const registrationsRef = collection(db, "registrations");
      const q = query(registrationsRef, where("teamCode", "==", null));
      const snapshot = await getDocs(q);
      const participantsList: Participant[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        participantsList.push({
          uid: doc.id,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          university: data.university === "Other" ? data.otherUniversity : data.university,
          gender: data.gender,
          displayPicture: data.displayPicture,
          payment_status: data.payment_status || "pending",
        });
      });
      setParticipants(participantsList);
    } catch (error) {
      console.error("Error creating team:", error);
      alert("Failed to create team. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleToggleParticipant = (uid: string) => {
    setSelectedParticipants((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleCreateParticipant = async () => {
    if (!newParticipant.uid || !newParticipant.firstName || !newParticipant.lastName || !newParticipant.email) {
      alert("Please fill in all required fields (Firebase Auth UID, First Name, Last Name, Email)");
      return;
    }

    setCreating(true);
    try {
      const uid = newParticipant.uid.trim();

      // Check if registration already exists
      const existingDoc = await getDoc(doc(db, "registrations", uid));
      if (existingDoc.exists()) {
        alert(`⚠️ Registration already exists for UID: ${uid}`);
        setCreating(false);
        return;
      }

      // If team is selected and user is marked as leader, check if team already has a leader
      if (newParticipant.teamCode && newParticipant.isLeader) {
        const selectedTeam = teams.find(t => t.teamCode === newParticipant.teamCode);
        if (selectedTeam && selectedTeam.leaderId) {
          const confirmChange = confirm(
            `⚠️ Team "${selectedTeam.teamName}" already has a leader. Do you want to change the team leader to this participant?`
          );
          if (!confirmChange) {
            setCreating(false);
            return;
          }
        }
      }

      const teamCode = newParticipant.teamCode || null;
      const role = newParticipant.isLeader ? "leader" : "participant";

      // Create registration document with provided UID
      await setDoc(doc(db, "registrations", uid), {
        uid,
        firstName: newParticipant.firstName,
        lastName: newParticipant.lastName,
        email: newParticipant.email,
        gender: newParticipant.gender,
        university: newParticipant.university,
        displayPicture: newParticipant.displayPicture,
        payment_status: newParticipant.payment_status,
        teamCode,
        role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // If team is assigned, update team document
      if (teamCode) {
        const teamRef = doc(db, "teams", teamCode);
        const updateData: any = {
          memberIds: arrayUnion(uid),
        };

        // If this person is the leader, update leaderId
        if (newParticipant.isLeader) {
          updateData.leaderId = uid;
        }

        await updateDoc(teamRef, updateData);
      }

      alert(`✅ Participant "${newParticipant.firstName} ${newParticipant.lastName}" created successfully!${teamCode ? ` Assigned to team.` : ""}`);

      // Reset form
      setNewParticipant({
        uid: "",
        firstName: "",
        lastName: "",
        email: "",
        gender: "He/Him",
        university: "GITAM Visakhapatnam",
        displayPicture: "https://ui-avatars.com/api/?name=User",
        payment_status: "pending",
        teamCode: "",
        isLeader: false,
      });
      setShowCreateParticipant(false);

      // Refresh participants list
      const registrationsRef = collection(db, "registrations");
      const q = query(registrationsRef, where("teamCode", "==", null));
      const snapshot = await getDocs(q);
      const participantsList: Participant[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        participantsList.push({
          uid: doc.id,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          university: data.university === "Other" ? data.otherUniversity : data.university,
          gender: data.gender,
          displayPicture: data.displayPicture,
          payment_status: data.payment_status || "pending",
        });
      });
      setParticipants(participantsList);
    } catch (error) {
      console.error("Error creating participant:", error);
      alert("Failed to create participant. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmPayment = async (uid: string) => {
    try {
      await updateDoc(doc(db, "registrations", uid), {
        payment_status: "captured",
        updatedAt: serverTimestamp(),
      });

      // Update local state
      setParticipants((prev) =>
        prev.map((p) =>
          p.uid === uid ? { ...p, payment_status: "captured" } : p
        )
      );
      setAllRegistrations((prev) =>
        prev.map((p) =>
          p.uid === uid ? { ...p, payment_status: "captured" } : p
        )
      );

      setShowQR(false);
      setSelectedForPayment(null);
      alert("Payment confirmed successfully!");
    } catch (error) {
      console.error("Error confirming payment:", error);
      alert("Failed to confirm payment. Please try again.");
    }
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newClassroomName.trim();
    if (!name) return;
    try {
      const ref = await addDoc(collection(db, "classrooms"), { name });
      setClassroomList((prev) => [...prev, { id: ref.id, name }]);
      setNewClassroomName("");
    } catch (error) {
      console.error("Error creating classroom:", error);
      alert("Failed to create classroom");
    }
  };

  const handleDeleteClassroom = async (id: string) => {
    try {
      await deleteDoc(doc(db, "classrooms", id)).catch(() => {});
      setClassroomList((prev) => prev.filter((c) => c.id !== id));
    } catch (error) {
      console.error("Error deleting classroom:", error);
    }
  };

  const handleUpdateClassroom = async (id: string) => {
    const name = editingClassroomName.trim();
    if (!name) return;
    try {
      await setDoc(doc(db, "classrooms", id), { name }, { merge: true });
      setClassroomList((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)));
      setEditingClassroomId(null);
      setEditingClassroomName("");
    } catch (error) {
      console.error("Error updating classroom:", error);
      alert("Failed to update classroom");
    }
  };

  const handleRemoveFromTeam = async (teamCode: string, uid: string) => {
    try {
      await updateDoc(doc(db, "teams", teamCode), {
        memberIds: arrayRemove(uid),
        participants: arrayRemove(uid),
      });
      await updateDoc(doc(db, "registrations", uid), {
        teamCode: "",
        role: "",
      });
      setTeams((prev) =>
        prev.map((t) =>
          t.teamCode === teamCode
            ? { ...t, memberIds: t.memberIds.filter((id) => id !== uid) }
            : t
        )
      );
      const removed = allRegistrations.find((r) => r.uid === uid);
      if (removed) {
        setParticipants((prev) => [...prev, removed]);
      }
    } catch (error) {
      console.error("Error removing member from team:", error);
      alert("Failed to remove member");
    }
  };

  const handleDeleteTeam = async (teamCode: string, memberIds: string[]) => {
    if (!confirm(`Delete team ${teamCode}?`)) return;
    try {
      await deleteDoc(doc(db, "teams", teamCode));
      await Promise.all(
        memberIds.map((uid) =>
          updateDoc(doc(db, "registrations", uid), { teamCode: "", role: "" }).catch(() => {})
        )
      );
      setTeams((prev) => prev.filter((t) => t.teamCode !== teamCode));
      const freed = allRegistrations.filter((r) => memberIds.includes(r.uid));
      setParticipants((prev) => [...prev, ...freed]);
    } catch (error) {
      console.error("Error deleting team:", error);
      alert("Failed to delete team");
    }
  };

  const handleDeleteParticipant = async (uid: string) => {
    if (!confirm("Delete this participant permanently?")) return;
    try {
      await deleteDoc(doc(db, "registrations", uid));
      setParticipants((prev) => prev.filter((p) => p.uid !== uid));
      setAllRegistrations((prev) => prev.filter((p) => p.uid !== uid));
    } catch (error) {
      console.error("Error deleting participant:", error);
      alert("Failed to delete participant");
    }
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSavingMember(true);
    try {
      await updateDoc(doc(db, "registrations", editingMember.uid), {
        firstName: editingMember.firstName,
        lastName: editingMember.lastName,
        email: editingMember.email,
        university: editingMember.university,
        gender: editingMember.gender,
      });
      setAllRegistrations((prev) =>
        prev.map((p) => (p.uid === editingMember.uid ? editingMember : p))
      );
      setParticipants((prev) =>
        prev.map((p) => (p.uid === editingMember.uid ? editingMember : p))
      );
      setEditingMember(null);
    } catch (error) {
      console.error("Error updating member:", error);
      alert("Failed to update member");
    } finally {
      setSavingMember(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black/5 dark:bg-[#101010]">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-black/10 dark:border-white/15 border-t-[#2563eb]" />
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-black/5 dark:bg-[#101010] py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-tight text-black dark:text-white mb-2">Team Management</h1>
              <p className="text-black/60 dark:text-white/60">Create participants, teams, and manage payments</p>
            </div>
            <button
              onClick={() => setShowCreateParticipant(!showCreateParticipant)}
              className="px-6 py-3 bg-green-500 text-white rounded-full font-medium hover:shadow-lg transition-colors flex items-center gap-2"
            >
              <PeopleOutline />
              {showCreateParticipant ? "Hide Form" : "Add Participant"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Create Participant Form */}
          {showCreateParticipant && (
            <div className="lg:col-span-2 bg-black/5 dark:bg-[#1b1b1b] rounded-3xl p-6 md:p-8 border border-transparent dark:border-transparent mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-black dark:text-white flex items-center gap-2">
                  <PeopleOutline /> Create New Participant
                </h2>
                <button
                  onClick={() => setShowCreateParticipant(false)}
                  className="text-black/50 hover:text-black dark:text-white/60 dark:hover:text-white"
                >
                  <Close />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Firebase Auth UID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newParticipant.uid}
                    onChange={(e) => setNewParticipant({ ...newParticipant, uid: e.target.value })}
                    placeholder="Copy from Firebase Console or user's profile"
                    className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white font-mono text-sm"
                  />
                  <p className="text-xs text-black/50 dark:text-white/60 mt-1">
                    User must have signed in with Google. Get UID from Firebase Console → Authentication
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newParticipant.firstName}
                    onChange={(e) => setNewParticipant({ ...newParticipant, firstName: e.target.value })}
                    className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newParticipant.lastName}
                    onChange={(e) => setNewParticipant({ ...newParticipant, lastName: e.target.value })}
                    className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={newParticipant.email}
                    onChange={(e) => setNewParticipant({ ...newParticipant, email: e.target.value })}
                    className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Gender
                  </label>
                  <select
                    value={newParticipant.gender}
                    onChange={(e) => setNewParticipant({ ...newParticipant, gender: e.target.value })}
                    className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white"
                  >
                    <option value="He/Him">He/Him</option>
                    <option value="She/Her">She/Her</option>
                    <option value="They/Them">They/Them</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    University
                  </label>
                  <input
                    type="text"
                    value={newParticipant.university}
                    onChange={(e) => setNewParticipant({ ...newParticipant, university: e.target.value })}
                    className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Payment Status
                  </label>
                  <select
                    value={newParticipant.payment_status}
                    onChange={(e) => setNewParticipant({ ...newParticipant, payment_status: e.target.value })}
                    className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="captured">Captured</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Assign to Team (Optional)
                  </label>
                  <select
                    value={newParticipant.teamCode}
                    onChange={(e) => setNewParticipant({ ...newParticipant, teamCode: e.target.value })}
                    className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white"
                  >
                    <option value="">No Team (Assign Later)</option>
                    {teams.map((team) => (
                      <option key={team.teamCode} value={team.teamCode}>
                        {team.teamCode} - {team.teamName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Team Leader
                  </label>
                  <div className="flex items-center gap-2 mt-3">
                    <input
                      type="checkbox"
                      checked={newParticipant.isLeader}
                      onChange={(e) => setNewParticipant({ ...newParticipant, isLeader: e.target.checked })}
                      disabled={!newParticipant.teamCode}
                      className="w-5 h-5 rounded border-black/10 text-[#2563eb] focus:ring-[#2563eb]"
                    />
                    <span className={`text-sm ${!newParticipant.teamCode ? 'text-black/40' : 'text-black dark:text-white'}`}>
                      Make this participant the team leader
                    </span>
                  </div>
                  {!newParticipant.teamCode && (
                    <p className="text-xs text-black/50 dark:text-white/60 mt-1">
                      Select a team first to enable leader option
                    </p>
                  )}
                </div>
              </div>

              <button
                onClick={handleCreateParticipant}
                disabled={creating}
                className="mt-4 w-full py-3 bg-[#2563eb] text-white rounded-full font-medium hover:shadow-lg disabled:bg-gray-400 transition-colors"
              >
                {creating ? "Creating..." : "Create Participant"}
              </button>
            </div>
          )}

          {/* Create Team Form */}
          <div className="bg-white dark:bg-[#141414] rounded-3xl p-6 md:p-8 border border-gray-100 dark:border-[#202020]">
            <h2 className="text-xl font-bold text-black dark:text-white mb-4 flex items-center gap-2">
              <PeopleOutline /> Create New Team
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-black dark:text-white mb-2">
                  Team Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Enter team name"
                  className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white focus:ring-2 focus:ring-[#2563eb] focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-black dark:text-white mb-2">
                  Team Leader <span className="text-red-500">*</span>
                </label>
                <select
                  value={teamLeader}
                  onChange={(e) => setTeamLeader(e.target.value)}
                  className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white focus:ring-2 focus:ring-[#2563eb] focus:border-transparent"
                  disabled={selectedParticipants.length === 0}
                >
                  <option value="">Select team leader</option>
                  {selectedParticipants.map((uid) => {
                    const participant = participants.find((p) => p.uid === uid);
                    return (
                      <option key={uid} value={uid}>
                        {participant?.firstName} {participant?.lastName}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-black dark:text-white mb-2">
                  Allotted Classroom
                </label>
                <select
                  value={allottedClassroom}
                  onChange={(e) => setAllottedClassroom(e.target.value)}
                  className="w-full px-4 py-2 border border-black/10 dark:border-white/15 rounded-xl bg-white dark:bg-[#1b1b1b] text-black dark:text-white focus:ring-2 focus:ring-[#2563eb] focus:border-transparent"
                >
                  <option value="">No classroom assigned</option>
                  {classroomList.map((classroom) => (
                    <option key={classroom.id} value={classroom.name}>
                      {classroom.name}{classroom.building ? ` - ${classroom.building}` : ""}{classroom.capacity ? ` (Capacity: ${classroom.capacity})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-sm font-medium text-black dark:text-white mb-2">
                  Selected: {selectedParticipants.length} participant(s)
                </p>
              </div>

              <button
                onClick={handleCreateTeam}
                disabled={creating || selectedParticipants.length === 0 || !teamName || !teamLeader}
                className="w-full py-3 bg-[#2563eb] text-white rounded-full font-medium hover:shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {creating ? "Creating..." : "Create Team"}
              </button>
            </div>
          </div>

          {/* Participants List */}
          <div className="bg-white dark:bg-[#141414] rounded-3xl p-6 md:p-8 border border-gray-100 dark:border-[#202020]">
            <h2 className="text-xl font-bold text-black dark:text-white mb-4">
              Available Participants ({participants.length})
            </h2>

            <div className="space-y-3 max-h-150 overflow-y-auto">
              {participants.map((participant) => (
                <div
                  key={participant.uid}
                  className={`p-4 rounded-xl border transition-all ${selectedParticipants.includes(participant.uid)
                    ? "border-[#2563eb] bg-black/5 dark:bg-[#1b1b1b]"
                    : "border-gray-100 dark:border-[#202020] bg-white dark:bg-[#0a0a0a]"
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selectedParticipants.includes(participant.uid)}
                      onChange={() => handleToggleParticipant(participant.uid)}
                      className="mt-1"
                    />
                    <img
                      src={participant.displayPicture}
                      className="w-12 h-12 rounded-full"
                      alt={participant.firstName}
                    />
                    <div className="flex-1">
                      <p className="font-medium text-black dark:text-white">
                        {participant.firstName} {participant.lastName}
                      </p>
                      <p className="text-sm text-black/60 dark:text-white/60">{participant.university}</p>
                      <p className="text-xs text-black/50 dark:text-white/50 mt-1">{participant.email}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span
                        className={`text-xs px-2 py-1 rounded ${participant.gender === "He/Him"
                          ? "bg-black/5 text-black/70 dark:bg-[#1b1b1b] dark:text-blue-400"
                          : "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400"
                          }`}
                      >
                        {participant.gender}
                      </span>
                      {participant.payment_status === "captured" ? (
                        <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 flex items-center gap-1">
                          <CheckCircle fontSize="small" /> Paid
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedForPayment(participant.uid);
                            setShowQR(true);
                          }}
                          className="text-xs px-2 py-1 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors flex items-center gap-1"
                        >
                          <QrCode2 fontSize="small" /> Show QR
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {participants.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-black/50 dark:text-white/60">No participants available</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Existing Teams & Member Payments */}
        <div className="mt-8 bg-white dark:bg-[#141414] rounded-3xl p-6 border dark:border-2 border-gray-100 dark:border-[#202020]">
          <h2 className="text-xl font-bold text-black dark:text-white mb-4">
            Teams & Member Payments ({teams.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teams.map((team) => {
              const members = team.memberIds
                .map((uid) => allRegistrations.find((r) => r.uid === uid))
                .filter(Boolean) as Participant[];
              return (
                <div
                  key={team.teamCode}
                  className="p-4 rounded-2xl border border-gray-200 dark:border-[#252525] bg-black/[0.02] dark:bg-[#1a1a1a] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-black dark:text-white">{team.teamName}</h3>
                      <p className="text-xs text-black/50 dark:text-white/50">Code: {team.teamCode}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-black/60 dark:text-white/60">
                        {members.length} member{members.length === 1 ? "" : "s"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteTeam(team.teamCode, team.memberIds)}
                        className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                      >
                        Delete Team
                      </button>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {members.map((member) => (
                      <div
                        key={member.uid}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-[#141414] border border-black/5 dark:border-white/10"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-semibold text-black dark:text-white truncate">
                            {member.firstName} {member.lastName}
                          </p>
                          <p className="text-xs text-black/50 dark:text-white/50 truncate">
                            {member.email}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {member.payment_status === "captured" ? (
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                              Paid
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedForPayment(member.uid);
                                  setShowQR(true);
                                }}
                                className="px-2.5 py-1 rounded-full text-xs font-semibold border border-black/15 dark:border-white/15 text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                              >
                                Show QR
                              </button>
                              <button
                                type="button"
                                onClick={() => handleConfirmPayment(member.uid)}
                                className="px-3 py-1 rounded-full text-xs font-semibold bg-[#2563eb] text-white hover:opacity-90 cursor-pointer"
                              >
                                Confirm Payment
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveFromTeam(team.teamCode, member.uid)}
                            className="px-2.5 py-1 rounded-full text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
                          >
                            Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMember(member)}
                            title="Edit member"
                            aria-label="Edit member"
                            className="p-1.5 rounded-full text-[#2563eb] hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer"
                          >
                            <EditOutlined fontSize="small" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteParticipant(member.uid)}
                            title="Delete member"
                            aria-label="Delete member"
                            className="p-1.5 rounded-full text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
                          >
                            <DeleteOutline fontSize="small" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Manage Classrooms */}
        <div className="mt-8 bg-white dark:bg-[#141414] rounded-3xl p-6 border dark:border-2 border-gray-100 dark:border-[#202020]">
          <h2 className="text-xl font-bold text-black dark:text-white mb-4">
            Manage Classrooms ({classroomList.length})
          </h2>
          <form onSubmit={handleCreateClassroom} className="flex gap-3 mb-4">
            <input
              type="text"
              value={newClassroomName}
              onChange={(e) => setNewClassroomName(e.target.value)}
              placeholder="New classroom name (e.g. ICT 401)"
              required
              className="flex-1 px-4 py-2 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-black dark:text-white text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#2563eb] text-white text-sm font-medium hover:opacity-90 cursor-pointer"
            >
              Add Classroom
            </button>
          </form>
          <div className="flex flex-wrap gap-2">
            {classroomList.map((c) => (
              <div
                key={c.id}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-black/10 dark:border-white/15 bg-black/[0.02] dark:bg-[#1a1a1a] text-sm"
              >
                {editingClassroomId === c.id ? (
                  <>
                    <input
                      type="text"
                      value={editingClassroomName}
                      onChange={(e) => setEditingClassroomName(e.target.value)}
                      className="w-28 px-2 py-0.5 rounded border border-black/15 dark:border-white/15 bg-white dark:bg-[#141414] text-black dark:text-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdateClassroom(c.id)}
                      className="text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingClassroomId(null)}
                      className="text-xs text-black/50 dark:text-white/50 hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-black dark:text-white font-medium">{c.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingClassroomId(c.id);
                        setEditingClassroomName(c.name);
                      }}
                      className="text-xs text-[#2563eb] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteClassroom(c.id)}
                      className="text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      ✕
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Edit Member Modal */}
      {editingMember && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setEditingMember(null)}
        >
          <form
            onSubmit={handleSaveMember}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#252525] rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-black dark:text-white">Edit Member Details</h3>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="First Name"
                value={editingMember.firstName}
                onChange={(e) => setEditingMember({ ...editingMember, firstName: e.target.value })}
                className="px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-black dark:text-white text-sm"
              />
              <input
                type="text"
                required
                placeholder="Last Name"
                value={editingMember.lastName}
                onChange={(e) => setEditingMember({ ...editingMember, lastName: e.target.value })}
                className="px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-black dark:text-white text-sm"
              />
            </div>
            <input
              type="email"
              required
              placeholder="Email"
              value={editingMember.email}
              onChange={(e) => setEditingMember({ ...editingMember, email: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-black dark:text-white text-sm"
            />
            <input
              type="text"
              placeholder="University"
              value={editingMember.university}
              onChange={(e) => setEditingMember({ ...editingMember, university: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-black dark:text-white text-sm"
            />
            <select
              value={editingMember.gender}
              onChange={(e) => setEditingMember({ ...editingMember, gender: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-black dark:text-white text-sm"
            >
              <option value="">Pronouns</option>
              <option value="He/Him">He/Him</option>
              <option value="She/Her">She/Her</option>
              <option value="They/Them">They/Them</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="px-4 py-2 rounded-full text-sm text-black/60 dark:text-white/60 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMember}
                className="px-5 py-2 rounded-full bg-[#2563eb] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {savingMember ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Payment QR Modal */}
      {showQR && selectedForPayment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#141414] rounded-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-black dark:text-white">Payment QR Code</h3>
              <button
                onClick={() => {
                  setShowQR(false);
                  setSelectedForPayment(null);
                }}
                className="text-black/50 hover:text-black dark:text-white/60 dark:hover:text-white"
              >
                <Close />
              </button>
            </div>

            <div className="mb-4">
              {(() => {
                const participant = participants.find((p) => p.uid === selectedForPayment);
                return (
                  <div className="text-center mb-4">
                    <p className="text-sm text-black/60 dark:text-white/60">
                      Payment for: <span className="font-medium text-black dark:text-white">
                        {participant?.firstName} {participant?.lastName}
                      </span>
                    </p>
                  </div>
                );
              })()}
            </div>

            <div className="flex justify-center mb-6">
              <img
                src="/images/payment-QR.png"
                alt="Payment QR Code"
                className="w-64 h-64 object-contain border border-gray-100 dark:border-[#202020] rounded-xl"
              />
            </div>

            <button
              onClick={() => handleConfirmPayment(selectedForPayment)}
              className="w-full py-3 bg-green-500 text-white rounded-full font-medium hover:shadow-lg transition-colors"
            >
              Confirm Payment Received
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
