"use client";

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { auth, db } from '@/lib/firebase';
import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import GetUserProgress from '@/utils/getUserProgress';
import Progress from '@/utils/progress';
import { useRouter } from 'next/navigation';

export default function Navbar() {
    const [user, setUser] = useState<User | null>(null);
    const [userProgress, setUserProgress] = useState<Progress | null>(null);
    const [userRole, setUserRole] = useState<string>("");
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setUser(currentUser);
            if (currentUser) {
                const [progress, regSnap] = await Promise.all([
                    GetUserProgress(currentUser.uid),
                    getDoc(doc(db, 'registrations', currentUser.uid)),
                ]);
                setUserProgress(progress);
                setUserRole(regSnap.data()?.role || "");
            } else {
                setUserProgress(null);
                setUserRole("");
            }
        });
        return () => unsubscribe();
    }, []);

    const handleSignIn = async () => {
        const provider = new GoogleAuthProvider();
        try {
            const result = await signInWithPopup(auth, provider);
            const progress = await GetUserProgress(result.user.uid);
            router.push(progress === Progress.noApplication ? '/register' : '/profile');
        } catch (error) {
            console.error("Error signing in", error);
        }
    };

    const handleSignOut = async () => {
        try {
            await signOut(auth);
            setMobileMenuOpen(false);
            router.push('/');
        } catch (error) {
            console.error("Error signing out", error);
        }
    };

    return (
        <>
            <nav className="bg-(--background) sticky top-0 z-50 border-b border-gray-200 dark:border-gray-800">
                <div className="mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16 md:h-20">
                        <div className="flex items-center">
                            <Link href="/" className="flex items-center gap-2"><svg className='w-8 h-6 md:w-10 md:h-8' viewBox="175 155 250 140" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <g>
                                    <g>
                                        <rect fill="#E94436" x="179" y="182.6" width="114.4" height="49.4" rx="24.7" ry="24.7" transform="translate(-76.6 176.8) rotate(-35.7)" />
                                        <path fill="#000000" d="M209.9,252.9c-1.4,0-2.9-.1-4.3-.4-7-1.1-13.1-5-17.3-10.7-4.1-5.8-5.8-12.8-4.6-19.8,1.1-7,5-13.1,10.7-17.3l52.8-37.9c5.8-4.1,12.8-5.8,19.8-4.6,7,1.1,13.1,5,17.3,10.7h0c4.1,5.8,5.8,12.8,4.6,19.8-1.1,7-5,13.1-10.7,17.3l-52.8,37.9c-4.6,3.3-9.9,5-15.4,5ZM262.6,165.5c-4.7,0-9.4,1.5-13.3,4.3l-52.8,37.9c-5,3.6-8.2,8.8-9.2,14.9-1,6,.4,12.1,4,17,3.6,5,8.8,8.2,14.9,9.2,6,1,12.1-.4,17-4l52.8-37.9c5-3.6,8.2-8.8,9.2-14.9,1-6-.4-12.1-4-17h0c-3.6-5-8.8-8.2-14.9-9.2-1.2-.2-2.5-.3-3.7-.3Z" />
                                    </g>
                                    <g>
                                        <rect fill="#4385F3" x="211.5" y="188.1" width="49.4" height="114.4" rx="24.7" ry="24.7" transform="translate(-100.8 294) rotate(-54.3)" />
                                        <path fill="#000000" d="M262.6,290.8c-5.5,0-10.9-1.7-15.4-5l-52.8-37.9c-11.9-8.5-14.6-25.2-6.1-37.1h0c4.1-5.8,10.3-9.6,17.3-10.7,7-1.1,14,.5,19.8,4.6l52.8,37.9c11.9,8.5,14.6,25.2,6.1,37.1-4.1,5.8-10.3,9.6-17.3,10.7-1.5.2-2.9.4-4.3.4ZM209.9,203.5c-1.2,0-2.5.1-3.7.3-6,1-11.3,4.3-14.9,9.2h0c-3.6,5-5,11-4,17,1,6,4.3,11.3,9.2,14.9l52.8,37.9c5,3.6,11,5,17,4,6-1,11.3-4.3,14.9-9.2,3.6-5,5-11,4-17-1-6-4.3-11.3-9.2-14.9l-52.8-37.9c-3.9-2.8-8.5-4.3-13.3-4.3Z" />
                                    </g>
                                    <g>
                                        <rect fill="#FABC05" x="306.6" y="220.6" width="114.4" height="49.4" rx="24.7" ry="24.7" transform="translate(-74.8 258.4) rotate(-35.7)" />
                                        <path fill="#000000" d="M337.4,290.8c-8.3,0-16.4-3.8-21.6-11-8.5-11.9-5.8-28.5,6.1-37.1l52.8-37.9c5.8-4.1,12.8-5.8,19.8-4.6,7,1.1,13.1,5,17.3,10.7,8.5,11.9,5.8,28.5-6.1,37.1l-52.8,37.9c-4.7,3.4-10.1,5-15.5,5ZM390.1,203.5c-4.7,0-9.4,1.5-13.3,4.3l-52.8,37.9c-10.2,7.4-12.6,21.7-5.2,31.9,7.4,10.2,21.7,12.6,31.9,5.2l52.8-37.9c10.2-7.4,12.6-21.7,5.2-31.9-3.6-5-8.8-8.2-14.9-9.2-1.2-.2-2.5-.3-3.7-.3Z" />
                                    </g>
                                    <g>
                                        <rect fill="#109D58" x="339.1" y="150.1" width="49.4" height="114.4" rx="24.7" ry="24.7" transform="translate(-16.9 381.7) rotate(-54.3)" />
                                        <path fill="#000000" d="M390.1,252.9c-5.5,0-10.9-1.7-15.4-5l-52.8-37.9c-11.9-8.5-14.6-25.2-6.1-37.1h0c8.5-11.9,25.2-14.6,37.1-6.1l52.8,37.9c11.9,8.5,14.6,25.2,6.1,37.1-4.1,5.8-10.3,9.6-17.3,10.7-1.5.2-2.9.4-4.3.4ZM318.8,175c-3.6,5-5,11-4,17,1,6,4.3,11.3,9.2,14.9l52.8,37.9c5,3.6,11,5,17,4,6-1,11.3-4.3,14.9-9.2,3.6-5,5-11,4-17-1-6-4.3-11.3-9.2-14.9l-52.8-37.9c-10.2-7.4-24.5-5-31.9,5.2h0Z" />
                                    </g>
                                </g>
                            </svg>

                                <span className="text-lg md:text-xl font-bold text-(--foreground) relative">
                                    TechSprint
                                </span>
                            </Link>
                        </div>

                        {/* Mobile menu button */}
                        <div className="md:hidden">
                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white p-2"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    {mobileMenuOpen ? (
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    ) : (
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                    )}
                                </svg>
                            </button>
                        </div>

                        {/* Desktop menu */}
                        <div className="hidden md:flex items-center space-x-8">
                            <Link href="/#about" className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors">
                                About
                            </Link>
                            <Link href="/schedule" className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors">
                                Schedule
                            </Link>
                            <Link href="/leaderboard" className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors">
                                Leaderboard
                            </Link>
                            <Link href="/resources/pitch-deck" className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors">
                                Resources
                            </Link>
                            <Link href="/team" className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors">
                                Team
                            </Link>
                            <Link href="/faq" className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors">
                                FAQ
                            </Link>

                            {user ? (
                                <div className="flex items-center gap-4">
                                    {userProgress === Progress.noApplication ? (
                                        <>
                                            <Link
                                                href="/register"
                                                className="px-4 py-2 rounded-full bg-(--google-blue) text-white text-sm font-medium hover:opacity-90 transition-opacity"
                                            >
                                                Finish Registration
                                            </Link>
                                            <button
                                                onClick={handleSignOut}
                                                className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors text-sm"
                                            >
                                                Logout
                                            </button>
                                        </>
                                    ) : (
                                        user.photoURL && (userRole === "staff" || userRole === "admin" ? (
                                            <div className="relative">
                                                <button
                                                    type="button"
                                                    onClick={() => setProfileMenuOpen((o) => !o)}
                                                    className="cursor-pointer flex items-center"
                                                >
                                                    <img
                                                        src={user.photoURL}
                                                        alt="Profile"
                                                        referrerPolicy='no-referrer'
                                                        className="size-8 rounded-full hover:ring-2 hover:ring-blue-500 transition-all"
                                                    />
                                                </button>
                                                {profileMenuOpen && (
                                                    <div className="absolute right-0 mt-2 w-44 rounded-2xl bg-white dark:bg-[#141414] border border-black/10 dark:border-white/15 shadow-xl py-1.5 z-50">
                                                        <Link
                                                            href="/profile"
                                                            onClick={() => setProfileMenuOpen(false)}
                                                            className="block px-4 py-2 text-sm text-black/80 dark:text-white/80 hover:bg-black/5 dark:hover:bg-white/5"
                                                        >
                                                            Profile
                                                        </Link>
                                                        <Link
                                                            href="/admin"
                                                            onClick={() => setProfileMenuOpen(false)}
                                                            className="block px-4 py-2 text-sm text-black/80 dark:text-white/80 hover:bg-black/5 dark:hover:bg-white/5"
                                                        >
                                                            Admin Panel
                                                        </Link>
                                                        <Link
                                                            href="/staff"
                                                            onClick={() => setProfileMenuOpen(false)}
                                                            className="block px-4 py-2 text-sm text-black/80 dark:text-white/80 hover:bg-black/5 dark:hover:bg-white/5"
                                                        >
                                                            Staff Panel
                                                        </Link>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <Link href={"/profile"}><img
                                                src={user.photoURL}
                                                alt="Profile"
                                                referrerPolicy='no-referrer'
                                                className="size-8 rounded-full hover:ring-2 hover:ring-blue-500 transition-all"
                                            /></Link>
                                        ))
                                    )}

                                </div>
                            ) : (
                                <button
                                    onClick={handleSignIn}
                                    className="bg-[#2563eb] text-white px-6 py-2 rounded-full font-medium hover:shadow-lg transition-all"
                                >
                                    Sign in
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Mobile menu */}
                    {mobileMenuOpen && (
                        <div className="md:hidden pb-4 pt-2 border-t border-gray-200 dark:border-gray-800">
                            <div className="flex flex-col space-y-3">
                                <Link href="/#about" onClick={() => setMobileMenuOpen(false)} className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors px-2 py-2">
                                    About
                                </Link>
                                <Link href="/schedule" onClick={() => setMobileMenuOpen(false)} className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors px-2 py-2">
                                    Schedule
                                </Link>
                                <Link href="/leaderboard" onClick={() => setMobileMenuOpen(false)} className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors px-2 py-2">
                                    Leaderboard
                                </Link>
                                <Link href="/resources/pitch-deck" onClick={() => setMobileMenuOpen(false)} className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors px-2 py-2">
                                    Resources
                                </Link>
                                <Link href="/team" onClick={() => setMobileMenuOpen(false)} className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors px-2 py-2">
                                    Team
                                </Link>
                                <Link href="/faq" onClick={() => setMobileMenuOpen(false)} className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors px-2 py-2">
                                    FAQ
                                </Link>

                                {user ? (
                                    <>
                                        {userProgress === Progress.noApplication ? (
                                            <>
                                                <Link
                                                    href="/register"
                                                    onClick={() => setMobileMenuOpen(false)}
                                                    className="mx-2 my-1 px-4 py-2 rounded-full bg-(--google-blue) text-white text-sm font-medium text-center hover:opacity-90 transition-opacity"
                                                >
                                                    Finish Registration
                                                </Link>
                                                <button
                                                    onClick={handleSignOut}
                                                    className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors px-2 py-2 text-left w-full"
                                                >
                                                    Logout
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <Link href="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-2 py-2">
                                                    {user.photoURL && (
                                                        <img
                                                            src={user.photoURL}
                                                            alt="Profile"
                                                            referrerPolicy='no-referrer'
                                                            className="size-8 rounded-full"
                                                        />
                                                    )}
                                                    <span className="text-black/60 dark:text-white/70 font-medium">Profile</span>
                                                </Link>
                                                {(userRole === "staff" || userRole === "admin") && (
                                                    <>
                                                        <Link href="/admin" onClick={() => setMobileMenuOpen(false)} className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors px-2 py-2">
                                                            Admin Panel
                                                        </Link>
                                                        <Link href="/staff" onClick={() => setMobileMenuOpen(false)} className="text-black/60 dark:text-white/70 hover:text-(--google-blue) font-medium transition-colors px-2 py-2">
                                                            Staff Panel
                                                        </Link>
                                                    </>
                                                )}
                                            </>
                                        )}
                                    </>
                                ) : (
                                    <button
                                        onClick={() => {
                                            setMobileMenuOpen(false);
                                            handleSignIn();
                                        }}
                                        className="bg-[#2563eb] text-white px-6 py-2 rounded-full font-medium hover:shadow-lg transition-all text-center"
                                    >
                                        Sign in
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </nav>
        </>
    );
}
