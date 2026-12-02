"use client";
import "../register/style.css";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuthContext } from "@/context/AuthContext";
import { batchAddData } from "@/utils/addData";
import Loader from "@/components/loading-animation/page";
import { db } from "@/lib/firebase";
import { useRouter, useSearchParams } from "next/navigation";
import { isRegistrationOpen } from "@/utils/registration";
import {
  collection,
  doc,
  getCountFromServer,
  query,
  arrayUnion,
  where,
  getDoc,
  writeBatch,
} from "firebase/firestore";
import { ArrowForwardIos, EmojiEventsOutlined } from "@mui/icons-material";
import GetUserProgress from "@/utils/getUserProgress";
import Progress from "@/utils/progress";
import RegistrationFormState from "@/interfaces/registration_form_state";

const MyForm: React.FC = () => {
  const user = useAuthContext();
  const searchParams = useSearchParams();
  const [loading, setLoadingState] = useState(true);
  const [registered, setRegistrationStatus] = useState(false);
  const [popUp, setPopUp] = useState(false);
  const [isCompleteRegistration, setIsCompleteRegistration] = useState(false);

  useEffect(() => {
    if (user === null) {
      alert("Please login to register for Techsprint");
      window.location.href = "/";
      return;
    }
    GetUserProgress(user.uid).then((response) => {
      console.log(response);
      if (response === Progress.noApplication) {
        setLoadingState(false);
        setRegistrationStatus(false);
        setPopUp(false);
      }
      if (response === Progress.paymentPending) {
        //TODO: Payment flow disabled - redirect to confirmation
        window.location.href = "/confirmation";
        return;
      }
      if (response === Progress.incompleteRegistration) {
        window.location.href = "/confirmation";
        return;
      }
      if (response === Progress.notYetTeamMember) {
        setLoadingState(true);
        setRegistrationStatus(true);
        setPopUp(false);
      }
      if (
        response === Progress.completeRegistration ||
        response === Progress.completeRegistrationTeamLead
      ) {
        setLoadingState(true);
        setRegistrationStatus(true);
        setIsCompleteRegistration(true);
        setPopUp(false);
      }
    });
  }, [user]);

  const [formState, setFormState] = useState<RegistrationFormState>({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    socialProfile: "",
    gender: "",
    university: "",
    otherUniversity: "",
    coc: 0,
    terms: 0,
  });
  const [isTeamLead, setIsTeamLead] = useState<boolean | undefined>(undefined);
  const [referralCode, setReferralCode] = useState("");
  const [teamName, setTeamName] = useState("");
  const [copied, setCopied] = useState(false);
  const [generatedReferralCode, setGeneratedReferralCode] = useState("");
  const [teamCreated, setTeamCreated] = useState(false);
  const router = useRouter();

  // Auto-fill referral code from URL parameter
  useEffect(() => {
    const codeFromUrl = searchParams.get('code');
    if (codeFromUrl) {
      setReferralCode(codeFromUrl.toUpperCase());
      setIsTeamLead(false); // Automatically select "No, I'll join a team"
    }
  }, [searchParams]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setFormState((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;

    setFormState((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoadingState(true);
    console.log(formState);
    setFormState((prevState) => ({
      ...prevState,
      ["coc"]: 1,
      ["terms"]: 1,
    }));

    if (!user?.uid) {
      alert("User not authenticated");
      setLoadingState(false);
      return;
    }

    let teamInfo = null;
    let generatedCode = "";

    let batch = writeBatch(db);

    // If team lead, create the team
    if (isTeamLead) {
      if (!teamName) {
        alert("Team name is required");
        setLoadingState(false);
        return;
      }
      try {
        const teamsRef = collection(db, "teams");
        const teamQuery = query(teamsRef, where("teamName", "==", teamName));
        const count = (await getCountFromServer(teamQuery)).data().count;

        if (count > 0) {
          alert("Team name already exists. Please choose a different name.");
          setLoadingState(false);
          return;
        }

        // Generate referral code
        generatedCode = Math.random().toString(36).substring(2, 8).toUpperCase();

        // Create team document keyed by teamCode (generatedCode)
        batch.set(doc(db, "teams", generatedCode), {
          teamName: teamName,
          teamCode: generatedCode,
          referralCode: generatedCode,
          leaderId: user.uid,
          memberIds: [user.uid],
          participants: [user.uid],
          createdAt: new Date().toISOString(),
        });

        teamInfo = {
          teamName: teamName,
          isTeamMember: 1,
          referralCode: generatedCode,
        };
      } catch (error) {
        console.error("Error creating team:", error);
        alert("Failed to create team. Please try again.");
        setLoadingState(false);
        return;
      }
    } else {
      if (!referralCode) {
        alert("Referral code is required");
        setLoadingState(false);
        return;
      }
      try {
        const teamsRef = collection(db, "teams");
        const teamSnapshot = await getDoc(doc(teamsRef, referralCode));

        if (!teamSnapshot.exists()) {
          alert("Invalid referral code. Please check and try again.");
          setLoadingState(false);
          return;
        }

        const teamData = teamSnapshot.data();

        // Check if team is full (max 5 members)
        if (teamData.participants && teamData.participants.length >= 5) {
          alert("This team is full (maximum 5 members). Please use a different referral code.");
          setLoadingState(false);
          return;
        }

        // Check if user is already in this team
        if (teamData.participants && teamData.participants.includes(user.uid)) {
          alert("You are already in this team!");
          setLoadingState(false);
          return;
        }

        // Add user to team
        batch.update(doc(db, "teams", referralCode), {
          participants: arrayUnion(user.uid),
        });

        teamInfo = {
          teamName: teamData.teamName,
          referralCode: teamData.referralCode || referralCode.toUpperCase(),
        };
      } catch (error) {
        console.error("Error validating referral code:", error);
        alert("Failed to join team. Please try again.");
        setLoadingState(false);
        return;
      }
    }

    // Save registration data
    batchAddData("registrations", user.uid, batch, {
      ...formState,
      displayPicture: user?.photoURL ?? "",
      role: isTeamLead ? "leader" : teamInfo ? "member" : "",
      teamCode: teamInfo?.referralCode || "",
      teamName: teamInfo?.teamName || "",
      coc: 1,
      terms: 1,
    });

    await batch.commit();

    // If team lead, show referral code UI before redirecting
    if (isTeamLead && generatedCode) {
      setGeneratedReferralCode(generatedCode);
      setTeamCreated(true);
      setLoadingState(false);
      return;
    }

    // Redirect to dashboard
    window.location.href = "/dashboard";
  };

  useEffect(() => {
    const firstName = user?.displayName?.split(" ").at(0) ?? "";
    const lastName = user?.displayName?.replaceAll(firstName + " ", "") ?? "";

    setFormState((prevState) => ({
      ...prevState,
      ["firstName"]: firstName,
      ["lastName"]: lastName,
      ["email"]: user?.email ?? "",
    }));
  }, [user]);

  const registrationOpen = isRegistrationOpen();

  return (
    <div className="flex flex-col justify-center items-center md:py-15 md:px-[unset] bg-white dark:bg-[#0a0a0a] min-h-screen">
      <div className="flex flex-col justify-center items-center md:rounded-xl md:border-[1.5px] border-gray-500 dark:border-gray-700 md:w-4/5 bg-white dark:bg-[#141414]">
        <div className="w-full md:rounded-t-xl bg-gray-200 dark:bg-gray-800 flex flex-col md:flex-row p-5 pt-8 pb-0 border-gray-500 dark:border-gray-700 border-b-[1.5px]">
          <div className="md:grow md:pt-7.5 md:pl-10 pt-5 pb-10 md:pb-[unset]">
            <h1 className="text-3xl font-medium text-gray-900 dark:text-white">Register for TechSprint 2027</h1>

            <p className="opacity-60 mt-3 text-lg text-gray-700 dark:text-gray-300">20-21 February 2027</p>

            <p className="opacity-60 text-gray-700 dark:text-gray-300">Gandhi Institute of Technology and Management, Visakhapatnam</p>
          </div>
          <img
            src="gdsc_sc.webp"
            className="md:h-56 -scale-x-100 translate-y-1 md:translate-y-2"
          />
        </div>
        {!registrationOpen ? (
          <div className="p-10 text-center w-full">
            <h2 className="text-3xl font-bold text-red-500 mb-4">Registration Closed</h2>
            <p className="text-xl text-gray-700 dark:text-gray-300">
              Registration for TechSprint 2027 is now closed.
            </p>
            <Link href="/" className="mt-8 inline-block px-6 py-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors">
              Return Home
            </Link>
          </div>
        ) : (
          <>
            {teamCreated ? (
              <div className="p-8 md:p-12 text-center w-full max-w-xl mx-auto">
                <h2 className="text-2xl md:text-3xl font-bold text-green-600 dark:text-green-400 mb-3">
                  Team Created Successfully!
                </h2>
                <p className="text-sm md:text-base text-gray-600 dark:text-gray-300 mb-6">
                  Share this referral code with your team members so they can join your team.
                </p>
                <div className="flex items-center justify-center gap-3 p-4 rounded-xl bg-gray-100 dark:bg-[#0a0a0a] border border-gray-300 dark:border-gray-700 mb-6">
                  <span className="text-2xl font-mono font-bold tracking-widest text-gray-900 dark:text-white">
                    {generatedReferralCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(generatedReferralCode);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
                <Link
                  href="/profile"
                  className="inline-block px-6 py-3 rounded-full bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors"
                >
                  Go to Profile
                </Link>
              </div>
            ) : (
              <>
                <div className="md:w-4/5 md:mr-auto md:mt-10 p-5 pb-0 md:p-[unset] md:ml-auto bg-white dark:bg-[#141414]">
                  <h3 className="text-xl font-medium text-gray-900 dark:text-white">Create a developer profile</h3>
                  <p className="mt-2 max-w-120 md:text-base text-sm text-gray-700 dark:text-gray-300">
                    Create your developer profile to apply for a ticket to Google TechSprint 2027
                    Visakhapatnam so that you don't miss out on the fun and learning.
                    You can also use your profile to earn badges during the conference.
                  </p>

                </div>
                <form
                  onSubmit={handleSubmit}
                  className="px-5 md:px-[unset] md:w-4/5 bg-white dark:bg-[#141414]"
                >
                  <div className="mb-4 py-8 rounded-3xl w-full  flex flex-col space-y-4 md:space-y-8">
                    <div className="flex flex-col md:flex-row md:space-x-8 gap-y-4 md:gap-y-[unset]">
                      <input
                        type="text"
                        id="firstName"
                        name="firstName"
                        required
                        placeholder="First Name"
                        value={formState.firstName}
                        onChange={handleChange}
                        className="register-input grow"
                      />

                      <input
                        type="text"
                        id="lastName"
                        name="lastName"
                        required
                        placeholder="Last Name"
                        value={formState.lastName}
                        onChange={handleChange}
                        className="register-input grow"
                      />
                    </div>
                    <div className="flex  flex-col md:flex-row md:space-x-8  gap-y-4 md:gap-y-[unset]">
                      <input
                        type="email"
                        id="email"
                        name="email"
                        required
                        placeholder="Email Address"
                        value={formState.email}
                        onChange={handleChange}
                        className="register-input grow md:w-1/2 "
                      />
                      <select
                        name="gender"
                        className="register-input grow md:w-1/2 "
                        onChange={handleSelectChange}
                        required
                      >
                        <option className="dark:bg-black" value="">Pronouns (select)</option>
                        <option className="dark:bg-black">She/Her</option>
                        <option className="dark:bg-black">He/Him</option>
                        <option className="dark:bg-black">They/Them</option>
                      </select>
                    </div>
                    <div className="flex flex-col md:flex-row md:space-x-8 gap-y-4 md:gap-y-[unset]">
                      <input
                        type="tel"
                        id="phoneNumber"
                        name="phoneNumber"
                        required
                        placeholder="Phone Number"
                        value={formState.phoneNumber}
                        onChange={handleChange}
                        className="register-input grow md:w-1/2"
                      />
                      <input
                        type="url"
                        id="socialProfile"
                        name="socialProfile"
                        required
                        placeholder="LinkedIn / GitHub URL"
                        value={formState.socialProfile}
                        onChange={handleChange}
                        className="register-input grow md:w-1/2"
                      />
                    </div>
                    <div className="flex flex-col md:flex-row md:space-x-8 gap-y-4 md:gap-y-[unset]">

                      <div className="md:w-1/2 ">
                        <select
                          className="w-full register-input h-max"
                          required
                          onChange={handleSelectChange}
                          name="university"
                        >
                          <option className="dark:bg-black" value="">University (select)</option>
                          <option className="dark:bg-black">Gandhi Institute of Technology and Management</option>

                          <option className="dark:bg-black">Gayatri Vidya Parishad College of Engineering</option>
                          <option className="dark:bg-black">
                            Gayatri Vidya Parishad College of Engineering for Women
                          </option>
                          <option className="dark:bg-black">Andhra University College of Engineering</option>
                          <option className="dark:bg-black">Vignan's Institute of Information Technology</option>
                          <option className="dark:bg-black">Vignan Institute of Engineering Women</option>
                          <option className="dark:bg-black">Raghu Engineering College</option>
                          <option className="dark:bg-black">GMR Institute of Technology</option>
                          <option className="dark:bg-black">SVR Engineering College</option>
                          <option className="dark:bg-black">
                            G. Pullaiah College of Engineering and Technology
                          </option>
                          <option className="dark:bg-black">
                            Maharaj Vijayaram Gajapathi Raj College of Engineering
                          </option>
                          <option className="dark:bg-black">Sagi Ramakrishnam Raju Engineering College</option>
                          <option className="dark:bg-black">Pragati Engineering College</option>
                          <option className="dark:bg-black">
                            Geethanjali Institute of Science and Technology
                          </option>
                          <option className="dark:bg-black">Aditya Institute of Technology and Management</option>
                          <option className="dark:bg-black">Other</option>
                        </select>
                        {formState.university === "Other" && (
                          <input
                            type="text"
                            id="otherUniversity"
                            name="otherUniversity"
                            required
                            placeholder="Institution Name"
                            value={formState.otherUniversity}
                            onChange={handleChange}
                            className="register-input grow mt-4 w-full"
                          />
                        )}
                      </div>
                    </div>
                    {/* Accommodation section removed - deprecated field */}
                  </div>
                  <div>
                    <div className="flex space-x-3 items-center mb-3">
                      <input type="checkbox" name="terms" required />
                      <p className="text-gray-900 dark:text-gray-300">
                        I agree to the{" "}
                        <button
                          onClick={() => {
                            const tcWindow = window
                              .open(
                                "/faq#terms-conditions",
                                "Terms and Conditions | TechSprint 2027 Visakhapatnam",
                                "popup, location,status,scrollbars,resizable,width=600, height=600"
                              )
                              ?.focus();
                          }}
                          className="text-gray-900 dark:text-white"
                        >
                          <b>terms and conditions</b>
                        </button>
                        .
                      </p>
                    </div>
                    <div className="flex space-x-3 items-center">
                      <input type="checkbox" name="coc" required />
                      <p className="text-gray-900 dark:text-gray-300">
                        I agree to abide by the code of conduct{" "}
                        <a
                          href="/coc"
                          target="_blank"
                          className="text-[#1a73e8] font-medium"
                        >
                          here
                        </a>
                        .
                      </p>
                    </div>

                    {/* Team Registration Section */}
                    <div className="mt-6 p-4 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
                      <p className="font-bold text-lg text-gray-900 dark:text-white mb-3">Team Registration</p>
                      <p className="font-medium text-gray-900 dark:text-white mb-2">Are you a team lead?</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        Team leads create teams and get a referral code. Team members use the code to join.
                      </p>
                      <div className="flex items-center space-x-4 mb-4">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="radio"
                            name="isLead"
                            checked={isTeamLead === true}
                            onChange={() => {
                              setIsTeamLead(true);
                              setReferralCode("");
                            }}
                            required
                            className="w-4 h-4"
                          />
                          <span className="text-gray-900 dark:text-gray-300">Yes, I'll create a team</span>
                        </label>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="radio"
                            name="isLead"
                            checked={isTeamLead === false}
                            onChange={() => {
                              setIsTeamLead(false);
                              setTeamName("");
                            }}
                            required
                            className="w-4 h-4"
                          />
                          <span className="text-gray-900 dark:text-gray-300">No, I'll join a team</span>
                        </label>
                      </div>

                      {isTeamLead === true && (
                        <div className="mt-3">
                          <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                            Team Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={teamName}
                            onChange={(e) => setTeamName(e.target.value)}
                            placeholder="Enter your team name"
                            required={isTeamLead === true}
                            minLength={3}
                            maxLength={50}
                            className="register-input w-full"
                          />
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Choose a unique name for your team (3-50 characters)
                          </p>
                        </div>
                      )}

                      {isTeamLead === false && (
                        <div className="mt-3">
                          <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                            Team Referral Code (Optional)
                          </label>
                          <input
                            type="text"
                            value={referralCode}
                            onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                            placeholder="Enter code (e.g., ABC123)"
                            maxLength={6}
                            className="register-input w-full uppercase"
                          />
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Get this code from your team lead. You can also join a team later.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="w-full flex justify-center items-center">
                    <button
                      type="submit"
                      className="py-2 px-6 text-blue-500 dark:text-blue-400 rounded border-neutral-300 dark:border-gray-600 border text-sm mb-16 mt-8 hover:bg-blue-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      Next{" "}
                      <span>
                        <ArrowForwardIos
                          sx={{
                            fontSize: "10px",
                            fill: "#3b82f6 !important",
                          }}
                        />
                      </span>
                    </button>
                  </div>
                </form>
                {loading && (
                  <div className="absolute top-0 w-full h-full flex items-center justify-center z-10 bg-opacity-50 bg-black dark:bg-opacity-70 md:ml-20 text-center">
                    <div className="px-10 md:px-20 pb-10 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl mx-8 md:mx-[unset]">
                      {!popUp && <Loader></Loader>}
                      {!registered && !popUp && (
                        <p className="font-medium text-gray-900 dark:text-white">
                          Please wait while we process your registration
                        </p>
                      )}
                      {registered && !isCompleteRegistration && (
                        <>
                          <h2 className="text-2xl font-medium text-gray-900 dark:text-white">Application Recieved</h2>
                          <p className="text-sm mt-4 mb-8 max-w-105 text-gray-700 dark:text-gray-300">
                            You'll be notified of the status of your hackathon team
                            soon. If you're not into a team before the hackathon, we'll
                            try to get you a team at the venue. Otherwise, request your
                            team lead to add you to the team.
                            <br />
                            Make sure to keep an eye on your email.
                          </p>
                          <button
                            onClick={() => {
                              setLoadingState(false);
                              setRegistrationStatus(false);
                              window.location.href = "/";
                            }}
                            className="border-[1.5px] px-8 py-2 rounded-full border-gray-500 dark:border-gray-600 text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          >
                            Done
                          </button>
                        </>
                      )}
                      {registered && isCompleteRegistration && (
                        <>
                          <EmojiEventsOutlined fontSize="large" className="mt-8 text-gray-900 dark:text-white" />
                          <h2 className="text-2xl font-medium mt-4 text-gray-900 dark:text-white">You're in.</h2>
                          <p className="text-sm mt-4 mb-8 max-w-105 text-gray-700 dark:text-gray-300">
                            Excited to host you for TechSprint 2027.
                            <br />
                            Earn badges and have fun before the event.
                            <br />
                            <br />
                            Make sure to keep an eye on your email.
                          </p>
                          <button
                            onClick={() => {
                              setLoadingState(false);
                              setRegistrationStatus(false);
                              window.location.href = "/";
                            }}
                            className="border-[1.5px] px-8 py-2 rounded-full border-gray-500 dark:border-gray-600 text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          >
                            Done
                          </button>
                        </>
                      )}
                      {/* PAYMENT POPUP - TEMPORARILY DISABLED 
              {popUp && (
                <>
                  <h2 className="text-2xl font-medium mt-12 dark:text-white">
                    Confirm your payment
                  </h2>
                  <p className="mt-4 max-w-[480px] mx-auto dark:text-gray-300">
                    We're sold out on tickets. But, its not the end of the
                    world. We're amazed by your enthuasism, and we added more
                    tickets. Here's what your Rs. 200 ticket will unlock for
                    you:
                  </p>
                  <ul className="text-start list-disc list-inside my-4 dark:text-gray-300">
                    <li>Access to the 24 hour hackathon</li>
                    <li>Chance to win upto 9K cash prize pool</li>
                    <li>2 rounds of yummy itenary</li>
                    <li>Swags and goodies</li>
                    <li>Networking with industry experts</li>
                    <li>Certificate of participation</li>
                  </ul>
                  <button
                    onClick={async () => {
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
                                amount: 25000,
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
                          key: "rzp_live_4GKxrZC526axav",
                          amount: 25000,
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
                    className="border-[1.5px] px-8 py-2 rounded-full border-gray-500 dark:border-gray-700 bg-blue-500 dark:bg-blue-600 text-white hover:bg-blue-600 dark:hover:bg-blue-700 transition-colors disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-300 dark:disabled:text-gray-600 disabled:border-0"
                  >
                    Pay ₹250
                  </button>
                </>
              )}
              */}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default MyForm;