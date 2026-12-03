import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import Progress from "./progress";

export default async function GetUserProgress(uid: string): Promise<Progress> {
  try {
    const registrationRef = doc(db, "registrations", uid);
    const registrationSnap = await getDoc(registrationRef);

    if (!registrationSnap.exists()) {
      return Progress.noApplication;
    }

    const userData = registrationSnap.data();

    // Check if user is in a team
    const teamCode = userData.teamCode;
    if (!teamCode) {
      return Progress.notYetTeamMember;
    }

    // Check team's shortlist status
    const teamSnap = await getDoc(doc(db, "teams", teamCode));
    const teamData = teamSnap.exists() ? teamSnap.data() : null;
    const shortlist = teamData?.shortlist;

    if (shortlist === "rejected" || shortlist === "notShortlisted" || shortlist === false) {
      return Progress.notShortlisted;
    }

    if (!shortlist || shortlist === "pending") {
      return Progress.shortlistPending;
    }

    // Shortlisted: check payment status
    if (!userData.payment_status || userData.payment_status !== "captured") {
      return Progress.paymentPending;
    }

    // Shortlisted and paid
    if (userData.role === "leader" || userData.isTeamLead === 1) {
      return Progress.completeRegistrationTeamLead;
    }

    return Progress.completeRegistration;
  } catch (error) {
    console.error("Error getting user progress:", error);
    return Progress.noApplication;
  }
}
